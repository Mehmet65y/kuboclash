import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultProfile, ABILITY_CATALOG } from '../economy';
import { MultiplayerClient, MultiplayerEvent } from '../multiplayer';
import { BLOCK_SKINS, GAME_THEMES } from '../themes';
import {
  applyBuyAbility,
  applyBuyOrEquipSkin,
  applyBuyOrEquipTheme,
  applyClaimAllKuboPass,
  applyConsumeAbility,
} from '../../ui/App';
import { clampDragOverlayCoords } from '../../ui/PlayArena';

describe('State Safety: Atomic Functional Profile Updaters', () => {
  it('prevents double-spend negative trophies on rapid ability purchases', () => {
    const bombPrice = ABILITY_CATALOG.find((a) => a.id === 'bomb')!.price;
    const base = { ...createDefaultProfile(), trophies: bombPrice + 20 };

    // Simulate two rapid taps queued through functional updaters
    const first = applyBuyAbility(base, 'bomb');
    expect(first.outcome).toBe('purchased');
    expect(first.nextProfile.trophies).toBe(20);
    expect(first.nextProfile.abilities.bomb).toBe(base.abilities.bomb + 1);

    const second = applyBuyAbility(first.nextProfile, 'bomb');
    expect(second.outcome).toBe('insufficient');
    expect(second.nextProfile.trophies).toBe(20);
    expect(second.nextProfile.trophies).toBeGreaterThanOrEqual(0);
    expect(second.nextProfile.abilities.bomb).toBe(first.nextProfile.abilities.bomb);
  });

  it('prevents double-spend on theme and skin purchases and idempotently equips', () => {
    const purchasableTheme = GAME_THEMES.find((t) => !t.exclusiveReward && t.price > 0)!;
    const purchasableSkin = BLOCK_SKINS.find((s) => s.price > 0)!;

    const baseThemeProfile = {
      ...createDefaultProfile(),
      trophies: purchasableTheme.price + 10,
    };

    const themeTap1 = applyBuyOrEquipTheme(baseThemeProfile, purchasableTheme.id);
    expect(themeTap1.outcome).toBe('purchased');
    expect(themeTap1.nextProfile.trophies).toBe(10);
    expect(themeTap1.nextProfile.unlockedThemes).toContain(purchasableTheme.id);

    const themeTap2 = applyBuyOrEquipTheme(themeTap1.nextProfile, purchasableTheme.id);
    expect(themeTap2.outcome).toBe('already_equipped');
    expect(themeTap2.nextProfile.trophies).toBe(10);

    const baseSkinProfile = {
      ...createDefaultProfile(),
      trophies: purchasableSkin.price,
    };
    const skinTap1 = applyBuyOrEquipSkin(baseSkinProfile, purchasableSkin.id);
    expect(skinTap1.outcome).toBe('purchased');
    expect(skinTap1.nextProfile.trophies).toBe(0);

    const skinTap2 = applyBuyOrEquipSkin(skinTap1.nextProfile, purchasableSkin.id);
    expect(skinTap2.outcome).toBe('already_equipped');
    expect(skinTap2.nextProfile.trophies).toBe(0);
  });

  it('prevents negative ability stock on double-consume', () => {
    const raw = createDefaultProfile();
    const base = {
      ...raw,
      abilities: { ...raw.abilities, rotate: 1, reroll: 0, bomb: 0 },
    };
    const first = applyConsumeAbility(base, 'rotate');
    expect(first.consumed).toBe(true);
    expect(first.nextProfile.abilities.rotate).toBe(0);

    const second = applyConsumeAbility(first.nextProfile, 'rotate');
    expect(second.consumed).toBe(false);
    expect(second.nextProfile.abilities.rotate).toBe(0);
  });

  it('claims all eligible Kubo Pass rewards atomically without double-claiming', () => {
    const base = createDefaultProfile();
    const withXp = {
      ...base,
      kuboPass: {
        seasonId: base.vsSeasonId,
        xp: 500,
        goldUnlocked: true,
        claimedFreeTiers: [],
        claimedGoldTiers: [],
      },
    };

    const first = applyClaimAllKuboPass(withXp);
    expect(first.items.length).toBeGreaterThan(0);

    const second = applyClaimAllKuboPass(first.nextProfile);
    expect(second.items).toHaveLength(0);
    expect(second.nextProfile.trophies).toBe(first.nextProfile.trophies);
  });
});

describe('PlayArena Drag Overlay Bounds Clamping', () => {
  it('clamps both X and Y coordinates inside viewport bounds even with touch lift offset', () => {
    const topLeft = clampDragOverlayCoords({
      pointerX: -20,
      pointerY: 10,
      pieceWidth: 3,
      pieceHeight: 3,
      cellSize: 40,
      isTouch: true,
      viewportWidth: 390,
      viewportHeight: 844,
    });
    expect(topLeft.x).toBeGreaterThan(0);
    expect(topLeft.y).toBeGreaterThan(0);

    const bottomRight = clampDragOverlayCoords({
      pointerX: 500,
      pointerY: 950,
      pieceWidth: 3,
      pieceHeight: 3,
      cellSize: 40,
      isTouch: false,
      viewportWidth: 390,
      viewportHeight: 844,
    });
    expect(bottomRight.x).toBeLessThan(390);
    expect(bottomRight.y).toBeLessThan(844);
  });
});

describe('MultiplayerClient: Online Recovery, syncProfile & VS Resume Events', () => {
  type MockWsInstance = {
    url: string;
    readyState: number;
    sent: string[];
    onopen: (() => void) | null;
    onmessage: ((ev: { data: string }) => void) | null;
    onclose: (() => void) | null;
    onerror: (() => void) | null;
    send: (msg: string) => void;
    close: () => void;
  };

  let createdSockets: MockWsInstance[] = [];
  let windowListeners: Map<string, Set<EventListener>> = new Map();
  let dispatchMockWindowEvent: (type: string) => void;
  let origWindow: unknown;
  let origWebSocket: unknown;

  beforeEach(() => {
    vi.useFakeTimers();
    createdSockets = [];
    windowListeners = new Map();
    origWindow = (globalThis as Record<string, unknown>).window;
    origWebSocket = (globalThis as Record<string, unknown>).WebSocket;

    class MockWebSocket {
      static CONNECTING = 0;
      static OPEN = 1;
      static CLOSING = 2;
      static CLOSED = 3;

      url: string;
      readyState = MockWebSocket.CONNECTING;
      sent: string[] = [];
      onopen: (() => void) | null = null;
      onmessage: ((ev: { data: string }) => void) | null = null;
      onclose: (() => void) | null = null;
      onerror: (() => void) | null = null;

      constructor(url: string) {
        this.url = url;
        createdSockets.push(this);
      }

      send(msg: string) {
        this.sent.push(msg);
      }

      close() {
        this.readyState = MockWebSocket.CLOSED;
        this.onclose?.();
      }
    }

    const mockWindow = {
      location: { protocol: 'https:', host: 'kuboclash.test' },
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
      addEventListener: (type: string, fn: EventListener) => {
        if (!windowListeners.has(type)) windowListeners.set(type, new Set());
        windowListeners.get(type)!.add(fn);
      },
      removeEventListener: (type: string, fn: EventListener) => {
        windowListeners.get(type)?.delete(fn);
      },
      dispatchEvent: (ev: { type: string }) => {
        for (const fn of windowListeners.get(ev.type) ?? []) {
          fn(ev as unknown as Event);
        }
        return true;
      },
    };

    dispatchMockWindowEvent = (type: string) => {
      mockWindow.dispatchEvent({ type });
    };
    (globalThis as Record<string, unknown>).window = mockWindow;
    (globalThis as Record<string, unknown>).WebSocket = MockWebSocket;
  });

  afterEach(() => {
    vi.useRealTimers();
    (globalThis as Record<string, unknown>).window = origWindow;
    (globalThis as Record<string, unknown>).WebSocket = origWebSocket;
  });

  it('recovers from offline reconnect exhaustion when window online event fires and cleans up on disconnect', () => {
    const client = new MultiplayerClient();
    const profile = createDefaultProfile();

    client.connect(profile);
    expect(createdSockets).toHaveLength(1);

    // Exhaust all 10 reconnect attempts while offline
    for (let i = 0; i < 11; i++) {
      const latest = createdSockets[createdSockets.length - 1];
      latest.readyState = 3;
      latest.onclose?.();
      vi.advanceTimersByTime(20_000);
    }
    const exhaustedCount = createdSockets.length;
    expect(exhaustedCount).toBe(11);

    // No further timers fire automatically once exhausted
    vi.advanceTimersByTime(60_000);
    expect(createdSockets).toHaveLength(exhaustedCount);

    // Network comes back online -> resets reconnectAttempts and creates a new WebSocket
    dispatchMockWindowEvent('online');
    expect(createdSockets).toHaveLength(exhaustedCount + 1);

    // Cleanup via disconnect removes the online listener
    client.disconnect();
    expect(windowListeners.get('online')?.size ?? 0).toBe(0);
    dispatchMockWindowEvent('online');
    expect(createdSockets).toHaveLength(exhaustedCount + 1);
  });

  it('avoids hello storm on trophy-only profile updates via syncProfile', () => {
    const client = new MultiplayerClient();
    const profile = createDefaultProfile();
    client.connect(profile);

    const ws = createdSockets[0];
    ws.readyState = 1; // OPEN
    ws.onopen?.();
    expect(ws.sent).toHaveLength(1);
    expect(JSON.parse(ws.sent[0]).type).toBe('hello');

    // Trophy / score changes must NOT emit duplicate hello frames
    client.syncProfile({ ...profile, trophies: profile.trophies + 50, bestClassicScore: 2200 });
    expect(ws.sent).toHaveLength(1);

    // Identity / VS rating change DOES sync a lightweight hello update
    client.syncProfile({ ...profile, vsRating: profile.vsRating + 25 });
    expect(ws.sent).toHaveLength(2);
    expect(JSON.parse(ws.sent[1]).vsRating).toBe(profile.vsRating + 25);

    client.disconnect();
  });

  it('dispatches vs:match_resumed and vs:opponent_status events to subscribers', () => {
    const client = new MultiplayerClient();
    const events: MultiplayerEvent[] = [];
    const unsub = client.subscribe((ev) => events.push(ev));

    client.connect(createDefaultProfile());
    const ws = createdSockets[0];
    ws.readyState = 1;
    ws.onopen?.();

    ws.onmessage?.({
      data: JSON.stringify({
        type: 'vs:opponent_status',
        matchId: 'm_99',
        connected: false,
        graceMs: 12_000,
      }),
    });

    ws.onmessage?.({
      data: JSON.stringify({
        type: 'vs:match_resumed',
        matchId: 'm_99',
        remainingSec: 42,
        myScore: 310,
        opponentScore: 640,
        opponentEliminated: false,
        finished: false,
      }),
    });

    expect(events).toContainEqual({
      type: 'vs:opponent_status',
      matchId: 'm_99',
      status: 'disconnected',
      connected: false,
      graceSeconds: 12,
      message: undefined,
    });

    expect(events).toContainEqual({
      type: 'vs:match_resumed',
      matchId: 'm_99',
      seed: undefined,
      tierId: undefined,
      roomCode: undefined,
      roomMode: undefined,
      remainingSeconds: 42,
      yourScore: 310,
      opponentScore: 640,
      opponentEliminated: false,
      opponentBoard: undefined,
      opponent: undefined,
      finished: false,
    });

    unsub();
    client.disconnect();
  });

  it('submits classic scores through shared sessionClient with deviceSecret binding', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ token: 'tok.payload.sig' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ok: true }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const client = new MultiplayerClient();
    const profile = { ...createDefaultProfile(), id: `player_mp_${Date.now()}` };
    await client.submitClassicScore(profile, 1450);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [sessionUrl, sessionInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(sessionUrl).toContain('/api/session');
    const sessionBody = JSON.parse(String(sessionInit.body));
    expect(sessionBody.playerId).toBe(profile.id);
    expect(typeof sessionBody.deviceSecret).toBe('string');
    expect(sessionBody.deviceSecret.length).toBeGreaterThanOrEqual(24);

    const [submitUrl, submitInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(submitUrl).toContain('/api/leaderboard/submit');
    expect((submitInit.headers as Record<string, string>)['X-Kubo-Session']).toBe('tok.payload.sig');
  });
});
