import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Settings } from 'lucide-react';
import {
  AppLanguage,
  applyLanguageDocumentAttrs,
  formatNumber,
  loadLanguage,
  saveLanguage,
  t,
} from '../systems/i18n';
import { getLocalizedLeagueName } from '../systems/locales/catalog';
import {
  applyGraphicsQuality,
  clearAllSavedProgress,
  GraphicsQuality,
  loadGraphicsQuality,
  saveGraphicsQuality,
} from '../systems/preferences';
import { getLeagueForRating } from '../engine/scoring';
import { AbilityType, VsRewardResult } from '../engine/types';
import { sound } from '../render/audio';
import { evaluateAchievements, getCrownById } from '../systems/achievements';
import { billing, BillingProviderMode, finishNativePurchase, RestorePurchasesResult } from '../systems/billing';
import {
  claimClubChestReward,
  createCustomClub,
  joinPresetClub,
  kickClubMember,
  recordClubLines,
  updateCustomClubSettings,
} from '../systems/clubSystem';
import {
  getActiveLiveEvent,
  LiveEventSpec,
  recordLiveEventResult,
} from '../systems/liveEvents';
import {
  ABILITY_CATALOG,
  appendProcessedPurchaseToken,
  hasProcessedPurchaseToken,
  loadProfile,
  normalizePlayerId,
  PlayerProfile,
  saveProfile,
} from '../systems/economy';
import {
  claimDailyAllQuestsChest,
  claimDailyQuestReward,
  claimLoginStreakReward,
  DAILY_ALL_QUESTS_CHEST,
  DailyGameplayEvent,
  recordDailyGameplayEvent,
} from '../systems/dailyQuests';
import {
  claimDailyTournamentReward,
  recordTournamentScore,
} from '../systems/dailyTournament';
import {
  awardKuboPassXp,
  claimKuboPassTier,
  KUBO_PASS_GOLD_COST,
  KUBO_PASS_TIERS,
  syncKuboPassState,
  unlockKuboPassGold,
} from '../systems/kuboPass';
import {
  ADVENTURE_LEVELS,
  claimAdventureStarChest,
  getAdventureLevel,
  getLevelStars,
} from '../systems/levels';
import { haptics } from '../systems/haptics';
import { initMobilePlatform } from '../systems/mobilePlatform';
import { markReviewPromptShown, shouldPromptReview } from '../systems/reviewPrompt';
import { LiveFriendInfo, multiplayer, RoomInvitePayload } from '../systems/multiplayer';
import {
  claimRewardedAd,
  getRemainingRewardedAds,
  initializeAdMobAndConsent,
  RewardedAdPlacement,
} from '../systems/rewardedAds';
import {
  FIRST_PURCHASE_BONUS,
  KUBO_PASS_GOLD_BUNDLE,
  StoreBundle,
  TL_STORE_BUNDLES,
} from '../systems/storeBundles';
import {
  BLOCK_SKINS,
  BlockSkinStyle,
  GAME_THEMES,
  getBlockSkinById,
  getThemeById,
  preloadActiveTheme,
  prewarmShowcaseThemesIdle,
} from '../systems/themes';
import { getMmrOptionById, getVsTierById, VsMatchConfig } from '../systems/vsModes';
import {
  CloseCrossIcon,
  CrownArt,
  HomeGameIcon,
  LeagueShieldArt,
  MaximizeWindowIcon,
  MusicNoteIcon,
  PlayArrowIcon,
  ShopBagGameIcon,
  SoundOffIcon,
  SoundOnIcon,
  SwordsArt,
  TrophyArt,
} from './GameIcons';
import type { DailyHubTab } from './DailyHubModal';
import { HomeScreen } from './HomeScreen';
import {
  addPiggyBankTrophies,
  breakPiggyBank,
  KUBO_PIGGY_BANK_BUNDLE,
} from '../systems/piggyBank';
import { applyLuckyWheelSpin, WheelWedge } from '../systems/luckyWheel';
import {
  activatePotion,
  getActiveScoreMultiplier,
  getActiveTrophyMultiplier,
  PotionId,
} from '../systems/potions';
import type { RewardRevealItem, RewardRevealPayload } from './RewardRevealModal';
import { LeaderboardScreen } from './LeaderboardScreen';
import { PlayArena } from './PlayArena';
import type { ProfileTab } from './ProfileModal';
import type { ActiveRoomSession } from './RoomWaitingModal';
import { ShopScreen, ShopTab } from './ShopScreen';
import { StylePreviewScene } from './StylePreviewScene';
import { VsLobbyScreen } from './VsLobbyScreen';

const ClubModal = lazy(() => import('./ClubModal').then((m) => ({ default: m.ClubModal })));
const BundleInspectorModal = lazy(() =>
  import('./BundleInspectorModal').then((m) => ({ default: m.BundleInspectorModal }))
);
const DailyHubModal = lazy(() => import('./DailyHubModal').then((m) => ({ default: m.DailyHubModal })));
const KuboPassModal = lazy(() => import('./KuboPassModal').then((m) => ({ default: m.KuboPassModal })));
const PiggyBankModal = lazy(() => import('./PiggyBankModal').then((m) => ({ default: m.PiggyBankModal })));
const LuckyWheelModal = lazy(() => import('./LuckyWheelModal').then((m) => ({ default: m.LuckyWheelModal })));
const InventoryModal = lazy(() => import('./InventoryModal').then((m) => ({ default: m.InventoryModal })));
const RewardRevealModal = lazy(() => import('./RewardRevealModal').then((m) => ({ default: m.RewardRevealModal })));
const ProfileModal = lazy(() => import('./ProfileModal').then((m) => ({ default: m.ProfileModal })));
const RankRoadmapModal = lazy(() => import('./RankRoadmapModal').then((m) => ({ default: m.RankRoadmapModal })));
const RoomWaitingModal = lazy(() => import('./RoomWaitingModal').then((m) => ({ default: m.RoomWaitingModal })));
const ReviewPromptModal = lazy(() => import('./ReviewPromptModal').then((m) => ({ default: m.ReviewPromptModal })));
const SettingsModal = lazy(() => import('./SettingsModal').then((m) => ({ default: m.SettingsModal })));

const prefetchModals = () => {
  void import('./ClubModal');
  void import('./BundleInspectorModal');
  void import('./DailyHubModal');
  void import('./KuboPassModal');
  void import('./PiggyBankModal');
  void import('./LuckyWheelModal');
  void import('./RewardRevealModal');
  void import('./ProfileModal');
  void import('./RankRoadmapModal');
  void import('./RoomWaitingModal');
};

type Screen = 'home' | 'vs_lobby' | 'leaderboard' | 'shop' | 'classic' | 'adventure' | 'vs' | 'theme_trial';

const isStylePreviewRequested = (): boolean => {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('preview') === 'style' || window.location.hash === '#style-preview';
};

const AMBIENT_SEEDS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 19 + 7) % 94}%`,
  top: `${(i * 23 + 11) % 85}%`,
  size: 4 + (i % 4) * 2,
  delay: `${(i * 0.65).toFixed(2)}s`,
}));

const NAV_TAB_INDEX: Partial<Record<Screen, number>> = {
  home: 0,
  vs_lobby: 1,
  leaderboard: 2,
  shop: 3,
};

const MainGameApp: React.FC = () => {
  const [initialLoad] = useState(() => loadProfile());
  const [profile, setProfile] = useState<PlayerProfile>(() => {
    return evaluateAchievements(initialLoad.profile).nextProfile;
  });
  const [screen, setScreen] = useState<Screen>('home');
  const isLegacyVeteran =
    profile.club != null ||
    (profile.kuboPass?.xp ?? 0) >= 120 ||
    (Boolean(profile.ftueCompleted) &&
      profile.bestClassicScore >= 1000 &&
      profile.classicGamesPlayed === undefined);
  const classicCount =
    profile.classicGamesPlayed ?? (profile.bestClassicScore > 0 ? 1 : 0);
  const computedRuns =
    classicCount +
    profile.vsWins +
    profile.vsLosses +
    profile.completedLevels.length;
  const totalRuns = isLegacyVeteran ? Math.max(3, computedRuns) : computedRuns;
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [language, setLanguage] = useState<AppLanguage>(() => loadLanguage());
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => haptics.enabled);
  const [musicVolume, setMusicVolume] = useState<number>(() => sound.musicVolume);
  const [sfxVolume, setSfxVolume] = useState<number>(() => sound.sfxVolume);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() => loadGraphicsQuality());

  useEffect(() => {
    applyLanguageDocumentAttrs(language);
  }, [language]);

  useEffect(() => {
    applyGraphicsQuality(graphicsQuality);
  }, [graphicsQuality]);
  const prevScreenRef = useRef<Screen | null>(null);
  const screenTransitionClass = useMemo(() => {
    if (prevScreenRef.current === null) {
      return 'dir-instant';
    }
    const prevIdx = NAV_TAB_INDEX[prevScreenRef.current];
    const nextIdx = NAV_TAB_INDEX[screen];
    if (prevIdx !== undefined && nextIdx !== undefined && prevIdx !== nextIdx) {
      return nextIdx > prevIdx ? 'dir-right' : 'dir-left';
    }
    return 'dir-fade';
  }, [screen]);
  useEffect(() => {
    prevScreenRef.current = screen;
  }, [screen]);
  const [shopTab, setShopTab] = useState<ShopTab>('bundles');
  const [trialThemeId, setTrialThemeId] = useState<string | null>(null);
  const [adventureLevelId, setAdventureLevelId] = useState<number>(1);
  const [vsMatchConfig, setVsMatchConfig] = useState<VsMatchConfig>(() => ({
    tier: getVsTierById('standard_1500'),
    mmrFilter: getMmrOptionById('same_league'),
  }));
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' | 'warning' } | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState<ProfileTab>('overview');
  const [rankModalOpen, setRankModalOpen] = useState(false);
  const [dailyModalOpen, setDailyModalOpen] = useState(false);
  const [dailyInitialTab, setDailyInitialTab] = useState<DailyHubTab>('quests');
  const [kuboPassModalOpen, setKuboPassModalOpen] = useState(false);
  const [clubModalOpen, setClubModalOpen] = useState(false);
  const [piggyModalOpen, setPiggyModalOpen] = useState(false);
  const [wheelModalOpen, setWheelModalOpen] = useState(false);
  const [inventoryModalOpen, setInventoryModalOpen] = useState(false);
  const [activeLiveEvent, setActiveLiveEvent] = useState<LiveEventSpec | null>(null);
  const [rewardReveal, setRewardReveal] = useState<RewardRevealPayload | null>(null);
  const [trophyBump, setTrophyBump] = useState(false);
  const prevTrophiesRef = React.useRef(profile.trophies);

  useEffect(() => {
    if (profile.trophies > prevTrophiesRef.current) {
      setTrophyBump(true);
      const t = window.setTimeout(() => setTrophyBump(false), 380);
      prevTrophiesRef.current = profile.trophies;
      return () => clearTimeout(t);
    }
    prevTrophiesRef.current = profile.trophies;
  }, [profile.trophies]);
  const [billingMode, setBillingMode] = useState<BillingProviderMode>(() => billing.getMode());
  const [billingBusy, setBillingBusy] = useState(false);
  const [homeFlashBundle, setHomeFlashBundle] = useState<StoreBundle | null>(null);
  const [remainingAds, setRemainingAds] = useState<number>(() => getRemainingRewardedAds());
  const [onlinePlayerIds, setOnlinePlayerIds] = useState<string[]>(
    () => multiplayer.presence?.onlinePlayerIds ?? []
  );
  const [inMatchPlayerIds, setInMatchPlayerIds] = useState<string[]>(
    () => multiplayer.presence?.inMatchPlayerIds ?? []
  );
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<LiveFriendInfo[]>([]);
  const [incomingInvite, setIncomingInvite] = useState<RoomInvitePayload | null>(null);
  const [activeRoom, setActiveRoom] = useState<ActiveRoomSession | null>(null);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [invitedFriendIds, setInvitedFriendIds] = useState<string[]>([]);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const screenStageRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<PlayerProfile>(profile);
  profileRef.current = profile;
  const recoveryInFlightRef = useRef(false);
  const lastRecoveryAtRef = useRef(0);

  const showToast = (msg: string, explicitTone?: 'success' | 'error' | 'warning') => {
    const normalized = msg.toLocaleLowerCase('tr-TR');
    const isError =
      /(kilit|açılır|yetersiz|bulunamadı|geçerli|bağlan|hata|iptal|dolu|uyarı|gerekli|gerekiyor|olmaz|ekleyemezsin|olmalısın|en fazla)/.test(
        normalized
      );
    const tone: 'success' | 'error' | 'warning' = explicitTone ?? (isError ? 'error' : 'success');
    setToast({ message: msg, tone });
  };

  useEffect(() => {
    void billing.initialize(TL_STORE_BUNDLES).then((mode) => setBillingMode(mode));
    void initializeAdMobAndConsent();
    if (initialLoad.seasonBadgeAwarded) {
      const b = initialLoad.seasonBadgeAwarded;
      showToast(`Yeni VS Sezonu! ${b.seasonLabel} ${b.leagueName} Rozeti +${b.rewardTrophies} Kupa kazandın!`);
    }
  }, [initialLoad]);

  const runPendingPurchaseRecoveryRef = useRef<(force?: boolean) => Promise<void>>(async () => {});
  runPendingPurchaseRecoveryRef.current = async (force = false) => {
    if (!Capacitor.isNativePlatform()) return;
    if (recoveryInFlightRef.current) return;
    const now = Date.now();
    if (!force && now - lastRecoveryAtRef.current < 5000) return;

    recoveryInFlightRef.current = true;
    lastRecoveryAtRef.current = now;
    try {
      const res = await billing.restorePurchases([
        ...TL_STORE_BUNDLES,
        KUBO_PIGGY_BANK_BUNDLE,
        KUBO_PASS_GOLD_BUNDLE,
      ]);
      const { restoredOneTimeCount, restoredConsumableCount } = await deliverRestoredPurchases(
        res,
        profileRef.current.id
      );
      const total = restoredOneTimeCount + restoredConsumableCount;
      if (total > 0) {
        sound.playUnlock();
        showToast(`${total} bekleyen satın alma hesabına tanımlandı!`);
      }
    } catch {
      // Ignore transient recovery failures; next foreground/launch will retry
    } finally {
      recoveryInFlightRef.current = false;
    }
  };

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let disposed = false;
    let appListenerHandle: { remove: () => Promise<void> } | null = null;

    void runPendingPurchaseRecoveryRef.current(true);

    void import('@capacitor/app')
      .then(({ App: CapApp }) =>
        CapApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            void runPendingPurchaseRecoveryRef.current(false);
          }
        })
      )
      .then((handle) => {
        if (disposed) {
          void handle.remove();
        } else {
          appListenerHandle = handle;
        }
      })
      .catch(() => {
        // Ignore if @capacitor/app plugin is unavailable
      });

    return () => {
      disposed = true;
      if (appListenerHandle) {
        void appListenerHandle.remove();
      }
    };
  }, []);

  // Global real-time multiplayer listener for live match launches, friend updates & room invites
  useEffect(() => {
    const unsub = multiplayer.subscribe((ev) => {
      if (ev.type === 'connection') {
        if (ev.connected) {
          setProfile((prev) => {
            if (prev.friends.length > 0) {
              multiplayer.syncFriends(prev.friends.map((f) => f.id));
            }
            return prev;
          });
        }
      } else if (ev.type === 'presence') {
        setOnlinePlayerIds(ev.presence.onlinePlayerIds ?? []);
        setInMatchPlayerIds(ev.presence.inMatchPlayerIds ?? []);
      } else if (ev.type === 'vs:room_created') {
        setActiveRoom({ room: ev.room, role: 'host', guest: null });
        setInvitedFriendIds([]);
        setRoomModalOpen(true);
        showToast(ev.room.isFriend ? `Gizli Oda ${ev.room.code} oluşturuldu!` : `Açık Oda ${ev.room.code} oluşturuldu!`);
      } else if (ev.type === 'vs:room_joined') {
        setIncomingInvite(null);
        setActiveRoom({ room: ev.room, role: 'guest', guest: null });
        setRoomModalOpen(true);
        showToast(`Oda ${ev.room.code} giriş yapıldı • Kurucunun başlatması bekleniyor.`);
      } else if (ev.type === 'vs:room_guest_joined') {
        sound.playUnlock();
        setActiveRoom((prev) =>
          prev && prev.room.code === ev.code
            ? { ...prev, guest: ev.guest, room: { ...prev.room, players: 2 } }
            : prev
        );
        showToast(`${ev.guest.username} odana katıldı! Oyunu başlatabilirsin.`);
      } else if (ev.type === 'vs:room_guest_left') {
        setActiveRoom((prev) =>
          prev && prev.room.code === ev.code
            ? { ...prev, guest: null, room: { ...prev.room, players: 1 } }
            : prev
        );
        showToast(`${ev.guestName} odadan ayrıldı.`);
      } else if (ev.type === 'vs:room_closed') {
        setActiveRoom((prev) => (prev && prev.room.code === ev.code ? null : prev));
        setRoomModalOpen(false);
        showToast(ev.message);
      } else if (ev.type === 'vs:match_found') {
        setIncomingInvite(null);
        setProfileModalOpen(false);
        setActiveRoom(null);
        setRoomModalOpen(false);
        const tier = getVsTierById(ev.tierId);
        setVsMatchConfig({
          tier,
          mmrFilter: getMmrOptionById('same_league'),
          roomCode: ev.roomCode,
          roomMode: ev.roomMode ?? (ev.roomCode ? 'public_room' : 'ranked'),
          liveMatch: {
            matchId: ev.matchId,
            seed: ev.seed,
            opponentName: ev.opponent.username,
            opponentRating: ev.opponent.vsRating,
            opponentCountry: ev.opponent.country,
            opponentCrown: ev.opponent.equippedCrown,
          },
        });
        setScreen('vs');
      } else if (ev.type === 'vs:room_invite') {
        sound.playClick();
        setIncomingInvite(ev);
      } else if (ev.type === 'friends:added') {
        const added = ev.player;
        setIncomingFriendRequests((prev) => prev.filter((r) => r.id.toUpperCase() !== added.id.toUpperCase()));
        setProfile((prev) => {
          const exists = prev.friends.some((f) => f.id.toUpperCase() === added.id.toUpperCase());
          const nextFriends = exists
            ? prev.friends.map((f) =>
                f.id.toUpperCase() === added.id.toUpperCase()
                  ? { ...f, username: added.username, vsRating: added.vsRating, country: added.country }
                  : f
              )
            : [
                {
                  id: added.id,
                  username: added.username,
                  country: added.country,
                  vsRating: added.vsRating,
                  addedAt: Date.now(),
                },
                ...prev.friends,
              ];
          return { ...prev, friends: nextFriends };
        });
        sound.playUnlock();
        showToast(`${added.username} (${added.id}) arkadaş listene eklendi!`);
      } else if (ev.type === 'friends:added_you') {
        const sender = ev.from;
        setProfile((prev) => {
          const already = prev.friends.some((f) => f.id.toUpperCase() === sender.id.toUpperCase());
          if (!already) {
            setIncomingFriendRequests((reqs) =>
              reqs.some((r) => r.id.toUpperCase() === sender.id.toUpperCase()) ? reqs : [sender, ...reqs]
            );
          }
          return prev;
        });
        showToast(`${sender.username} (${sender.id}) seni arkadaş ekledi!`);
      } else if (ev.type === 'friends:statuses') {
        const map = new Map(ev.friends.map((f) => [f.id.toUpperCase(), f]));
        setProfile((prev) => {
          let changed = false;
          const next = prev.friends.map((f) => {
            const fresh = map.get(f.id.toUpperCase());
            if (!fresh) return f;
            if (fresh.username !== f.username || fresh.vsRating !== f.vsRating) {
              changed = true;
              return { ...f, username: fresh.username, vsRating: fresh.vsRating, country: fresh.country };
            }
            return f;
          });
          return changed ? { ...prev, friends: next } : prev;
        });
      } else if (ev.type === 'friends:error') {
        showToast(ev.message);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const theme = getThemeById(
    screen === 'theme_trial' && trialThemeId
      ? trialThemeId
      : screen === 'adventure'
        ? getAdventureLevel(adventureLevelId).themeId
        : profile.activeTheme
  );
  const league = getLeagueForRating(profile.vsRating);
  const equippedCrown = getCrownById(profile.equippedCrown);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--theme-image', `url('${theme.imageUrl}')`);
    root.style.setProperty('--scrim-top', theme.scrimTop);
    root.style.setProperty('--scrim-bottom', theme.scrimBottom);
    root.style.setProperty('--panel-bg', theme.panelBg);
    root.style.setProperty('--panel-border', theme.panelBorder);
    root.style.setProperty('--panel-shadow', theme.panelShadow);
    void preloadActiveTheme(theme.id);
  }, [theme]);

  useEffect(() => {
    prewarmShowcaseThemesIdle(profile.activeTheme, false);
  }, []);

  useEffect(() => {
    sound.enabled = profile.soundEnabled;
    sound.setMusicEnabled(profile.musicEnabled ?? true);
    saveProfile(profile);
    multiplayer.connect(profile);
    if (profile.friends.length > 0 && multiplayer.connected) {
      multiplayer.syncFriends(profile.friends.map((f) => f.id));
    }
  }, [profile]);

  useEffect(() => {
    sound.setMusicMode(screen === 'vs' ? 'versus' : 'calm');
    window.scrollTo({ top: 0, behavior: 'auto' });
    screenStageRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [screen]);

  // Idle-time prefetch of lazy-loaded modals so opening them has zero perceptible delay
  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => prefetchModals(), { timeout: 2200 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetchModals, 1400);
    return () => window.clearTimeout(timer);
  }, []);

  const hasAnyModalOpen = Boolean(
    rewardReveal ||
      homeFlashBundle ||
      (activeRoom && roomModalOpen) ||
      wheelModalOpen ||
      inventoryModalOpen ||
      piggyModalOpen ||
      clubModalOpen ||
      kuboPassModalOpen ||
      dailyModalOpen ||
      rankModalOpen ||
      profileModalOpen ||
      reviewModalOpen ||
      settingsModalOpen ||
      exitConfirmOpen
  );

  useEffect(() => {
    document.body.style.overflow = hasAnyModalOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [hasAnyModalOpen]);

  // Android hardware Back button & browser popstate integration
  const hardwareBackRef = useRef<() => void>(() => {});
  hardwareBackRef.current = () => {
    if (settingsModalOpen) {
      setSettingsModalOpen(false);
      return;
    }
    if (rewardReveal) {
      setRewardReveal(null);
      return;
    }
    if (reviewModalOpen) {
      setReviewModalOpen(false);
      return;
    }
    if (homeFlashBundle) {
      setHomeFlashBundle(null);
      return;
    }
    if (activeRoom && roomModalOpen) {
      setRoomModalOpen(false);
      return;
    }
    if (wheelModalOpen) {
      setWheelModalOpen(false);
      return;
    }
    if (inventoryModalOpen) {
      setInventoryModalOpen(false);
      return;
    }
    if (piggyModalOpen) {
      setPiggyModalOpen(false);
      return;
    }
    if (clubModalOpen) {
      setClubModalOpen(false);
      return;
    }
    if (kuboPassModalOpen) {
      setKuboPassModalOpen(false);
      return;
    }
    if (dailyModalOpen) {
      setDailyModalOpen(false);
      return;
    }
    if (rankModalOpen) {
      setRankModalOpen(false);
      return;
    }
    if (profileModalOpen) {
      setProfileModalOpen(false);
      return;
    }
    if (exitConfirmOpen) {
      setExitConfirmOpen(false);
      return;
    }
    if (screen === 'classic' || screen === 'adventure' || screen === 'vs' || screen === 'theme_trial') {
      window.dispatchEvent(new CustomEvent('kuboclash:hardware-back'));
      return;
    }
    const localBackEvent = new CustomEvent('kuboclash:close-local-modal', { cancelable: true });
    if (!window.dispatchEvent(localBackEvent)) {
      return;
    }
    if (screen !== 'home') {
      setScreen('home');
      return;
    }
    setExitConfirmOpen(true);
  };

  useEffect(() => {
    let cleanup = () => {};
    void initMobilePlatform(() => hardwareBackRef.current()).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup();
  }, []);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    if (hasAnyModalOpen || screen !== 'home') {
      window.history.pushState({ kcNav: true }, '');
    }
  }, [hasAnyModalOpen, screen]);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    const onPopState = () => {
      hardwareBackRef.current();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleSessionProgress = (ev: DailyGameplayEvent) => {
    setProfile((prev) => {
      const { nextProfile, newlyCompletedQuests } = recordDailyGameplayEvent(prev, ev);
      const passRes = awardKuboPassXp(nextProfile, ev);
      let finalProfile = passRes.nextProfile;
      const clubRes = recordClubLines(finalProfile, ev.linesCleared);
      finalProfile = clubRes.nextProfile;
      let tableMsg = '';
      let latestTableRank = 0;
      if (ev.mode === 'classic' && ev.score > 0) {
        const tbl = recordTournamentScore(finalProfile, ev.score);
        finalProfile = tbl.nextProfile;
        latestTableRank = tbl.newRank;
        if (tbl.improvedBest && tbl.newRank <= 3) {
          tableMsg = ` • Günün Masası #${tbl.newRank}!`;
        }
      }
      if (activeLiveEvent && ev.mode === 'classic') {
        const evRes = recordLiveEventResult(finalProfile, ev.score);
        finalProfile = evRes.nextProfile;
        if (evRes.milestoneReachedNow) {
          sound.playNewRecord();
          void haptics.heavy();
          showToast(
            `${activeLiveEvent.title} Ödülü: +${evRes.rewardTrophies} Kupa ${evRes.rewardAbilityLabel}!`
          );
          return finalProfile;
        }
      }
      if (clubRes.chestJustUnlocked) {
        showToast('Kulüp Ortak Sandığı Doldu! Kulüp ekranından açabilirsin!');
      } else if (newlyCompletedQuests.length > 0) {
        showToast(`Günlük Görev Tamamlandı: ${newlyCompletedQuests[0].title}!`);
      } else if (passRes.leveledUp) {
        showToast(`Kubo Pass Kademe ${passRes.newLevel} Açıldı (+${passRes.xpGained} XP)!${tableMsg}`);
      } else if (tableMsg && latestTableRank > 0) {
        showToast(`Günün Masası Sıran: #${latestTableRank}!`);
      }
      return finalProfile;
    });
  };

  const handleJoinClub = (clubId: string) => {
    setProfile((prev) => {
      const joined = joinPresetClub(prev, clubId);
      if (!joined) return prev;
      sound.playUnlock();
      showToast(`${joined.name} kulübüne katıldın!`);
      return { ...prev, club: joined };
    });
  };

  const handleCreateClub = (name: string) => {
    setProfile((prev) => {
      const created = createCustomClub(prev, name);
      if (!created) return prev;
      sound.playUnlock();
      showToast(`${created.name} kulübü kuruldu!`);
      return { ...prev, club: created };
    });
  };

  const handleLeaveClub = () => {
    setProfile((prev) => ({ ...prev, club: null }));
    showToast('Kulüpten ayrıldın.');
  };

  const handleUpdateClub = (patch: {
    name?: string;
    motto?: string;
    emblemColor?: string;
    minTrophies?: number;
    joinPolicy?: 'open' | 'approval';
  }) => {
    updateProfile((prev) => {
      const updated = updateCustomClubSettings(prev.club, prev.id, patch);
      if (!updated) return prev;
      sound.playClick();
      showToast('Kulüp ayarları güncellendi!');
      return { ...prev, club: updated };
    });
  };

  const handleKickClubMember = (memberId: string) => {
    updateProfile((prev) => {
      const updated = kickClubMember(prev.club, prev.id, memberId);
      if (!updated) return prev;
      sound.playClick();
      showToast('Üye kulüpten çıkarıldı.');
      return { ...prev, club: updated };
    });
  };

  const handleClaimClubChest = () => {
    const res = claimClubChestReward(profile);
    if (!res) return;
    setProfile(res.nextProfile);
    sound.playNewRecord();
    void haptics.heavy();
    setRewardReveal({
      title: 'Kulüp Sandığı Açıldı!',
      subtitle: `${profile.club?.name ?? 'Kulübün'} haftalık 140 satır hedefini tamamladı!`,
      items: [
        { kind: 'trophies', label: `+${res.trophies} Kupa` },
        { kind: 'ability', label: res.abilityLabel, ability: profile.club?.rewardAbility ?? 'bomb' },
      ],
    });
  };

  const handleClaimDailyTournament = () => {
    setProfile((prev) => {
      const res = claimDailyTournamentReward(prev);
      if (!res) return prev;
      sound.playUnlock();
      void haptics.medium();
      showToast(
        `Günün Masası #${res.claimed.rank} Ödülü: +${res.claimed.trophies} Kupa ${res.claimed.abilityLabel ?? ''}!`
      );
      return res.nextProfile;
    });
  };

  const handleUnlockKuboPassGold = () => {
    const unlocked = unlockKuboPassGold(profile);
    if (!unlocked) {
      showToast(`Altın Pass için ${KUBO_PASS_GOLD_COST} Kupa gerekiyor.`);
      return;
    }
    setProfile(unlocked);
    sound.playNewRecord();
    void haptics.heavy();
    setRewardReveal({
      title: 'Altın Pass Açıldı!',
      subtitle: 'Tüm sezon boyunca çift ödül yolu aktif edildi.',
      items: [{ kind: 'pass', label: 'Altın Pass Yolu Aktif' }],
    });
  };

  const handlePurchaseKuboPassGoldIap = async () => {
    if (billingBusy) return;
    setBillingBusy(true);
    try {
      const result = await billing.purchaseBundle(KUBO_PASS_GOLD_BUNDLE, profileRef.current.id);
      if (result.status !== 'purchased') {
        showToast(result.errorMessage ?? 'Satın alma iptal edildi.');
        return;
      }
      const tokenKey = result.receipt?.purchaseToken || result.receipt?.orderId;
      const prev = profileRef.current;
      if (!hasProcessedPurchaseToken(prev, tokenKey)) {
        const synced = syncKuboPassState(prev.kuboPass);
        const next = appendProcessedPurchaseToken(
          {
            ...prev,
            trophies: prev.trophies + 50,
            kuboPass: { ...synced, goldUnlocked: true },
          },
          tokenKey
        );
        saveProfile(next);
        profileRef.current = next;
        setProfile(next);
      }
      if (result.receipt) {
        void finishNativePurchase(result.receipt, !KUBO_PASS_GOLD_BUNDLE.oneTimeOnly);
      }
      sound.playNewRecord();
      void haptics.heavy();
      setRewardReveal({
        title: 'Altın Pass Açıldı!',
        subtitle:
          result.mode === 'google_play'
            ? 'Google Play ile Altın Yol ve +50 Kupa hesabına tanımlandı!'
            : 'Test Mağazası ile Altın Yol ve +50 Kupa hesabına tanımlandı!',
        items: [
          { kind: 'pass', label: 'Altın Pass Yolu' },
          { kind: 'trophies', label: '+50 Anında Kupa' },
        ],
      });
    } finally {
      setBillingBusy(false);
    }
  };

  const handleClaimKuboPassTier = (tier: number, track: 'free' | 'gold') => {
    const res = claimKuboPassTier(profile, tier, track);
    if (!res) return;
    setProfile(res.nextProfile);
    sound.playUnlock();
    void haptics.medium();
    setRewardReveal({
      title: `Kubo Pass • Kademe ${tier}`,
      subtitle: `${track === 'gold' ? 'Altın Yol' : 'Ücretsiz Yol'} ödülün hesabına eklendi!`,
      items: [
        {
          kind: res.reward.kind === 'crown' ? 'theme' : res.reward.kind,
          label: res.reward.label,
          ability: res.reward.ability,
          skinId: res.reward.skinId,
        },
      ],
    });
  };

  const handleClaimAllKuboPass = () => {
    let working = profile;
    const items: RewardRevealPayload['items'] = [];
    const synced = syncKuboPassState(working.kuboPass);
    for (const spec of KUBO_PASS_TIERS) {
      if (synced.xp < spec.xpRequired) break;
      if (!syncKuboPassState(working.kuboPass).claimedFreeTiers.includes(spec.tier)) {
        const f = claimKuboPassTier(working, spec.tier, 'free');
        if (f) {
          working = f.nextProfile;
          items.push({
            kind: f.reward.kind === 'crown' ? 'theme' : f.reward.kind,
            label: f.reward.label,
            ability: f.reward.ability,
            skinId: f.reward.skinId,
          });
        }
      }
      if (synced.goldUnlocked && !syncKuboPassState(working.kuboPass).claimedGoldTiers.includes(spec.tier)) {
        const g = claimKuboPassTier(working, spec.tier, 'gold');
        if (g) {
          working = g.nextProfile;
          items.push({
            kind: g.reward.kind === 'crown' ? 'theme' : g.reward.kind,
            label: g.reward.label,
            ability: g.reward.ability,
            skinId: g.reward.skinId,
          });
        }
      }
    }
    if (items.length === 0) return;
    setProfile(working);
    sound.playNewRecord();
    void haptics.heavy();
    setRewardReveal({
      title: `${items.length} Kubo Pass Ödülü!`,
      subtitle: 'Tüm hazır sezon ödüllerin tek seferde toplandı.',
      items,
    });
  };

  const handleClaimLoginStreak = () => {
    setProfile((prev) => {
      const claimed = claimLoginStreakReward(prev);
      if (!claimed) return prev;
      sound.playUnlock();
      void haptics.medium();
      const extra = claimed.reward.abilityLabel ? ` + ${claimed.reward.abilityLabel}` : '';
      showToast(`${claimed.reward.label} Giriş Ödülü: +${claimed.reward.trophies} Kupa${extra}!`);
      return claimed.nextProfile;
    });
  };

  const handleClaimDailyQuest = (questId: string) => {
    setProfile((prev) => {
      const claimed = claimDailyQuestReward(prev, questId);
      if (!claimed) return prev;
      sound.playUnlock();
      void haptics.medium();
      const extra = claimed.quest.rewardAbilityLabel ? ` ${claimed.quest.rewardAbilityLabel}` : '';
      showToast(`${claimed.quest.title}: +${claimed.quest.rewardTrophies} Kupa${extra}!`);
      return claimed.nextProfile;
    });
  };

  const handleClaimDailyAllQuestsChest = () => {
    setProfile((prev) => {
      const claimed = claimDailyAllQuestsChest(prev);
      if (!claimed) return prev;
      sound.playNewRecord();
      void haptics.heavy();
      showToast(
        `Günlük Büyük Sandık Açıldı: +${DAILY_ALL_QUESTS_CHEST.trophies} Kupa + ${DAILY_ALL_QUESTS_CHEST.abilityLabel}!`
      );
      return claimed.nextProfile;
    });
  };

  const updateProfile = (updater: (prev: PlayerProfile) => PlayerProfile, checkAch = false) => {
    setProfile((prev) => {
      const updated = updater(prev);
      if (!checkAch) return updated;
      const { nextProfile, newlyUnlocked } = evaluateAchievements(updated);
      if (newlyUnlocked.length > 0) {
        sound.playUnlock();
        showToast(`Başarım Açıldı: ${newlyUnlocked[0].title}!`);
      }
      return nextProfile;
    });
  };

  const handleConsumeAbility = (type: AbilityType): boolean => {
    if (profile.abilities[type] <= 0) return false;
    updateProfile((prev) => ({
      ...prev,
      abilities: {
        ...prev.abilities,
        [type]: Math.max(0, prev.abilities[type] - 1),
      },
    }));
    return true;
  };

  const handleClassicFinish = (score: number, earnedTrophies: number) => {
    const scoreMult = getActiveScoreMultiplier(profile);
    const boostedScore = Math.round(score * scoreMult);
    const isNewRecord = boostedScore > profile.bestClassicScore && boostedScore >= 300;
    const nextGames =
      (profile.classicGamesPlayed ?? (profile.bestClassicScore > 0 ? 1 : 0)) +
      profile.vsWins +
      profile.vsLosses +
      profile.completedLevels.length +
      1;
    void multiplayer.submitClassicScore(profile, boostedScore);
    updateProfile(
      (prev) => {
        const trophyMult = getActiveTrophyMultiplier(prev);
        const prevScoreMult = getActiveScoreMultiplier(prev);
        const boostedTrophies = Math.round(earnedTrophies * trophyMult);
        const finalBoostedScore = Math.round(score * prevScoreMult);
        const base = {
          ...prev,
          ftueCompleted: true,
          classicGamesPlayed: (prev.classicGamesPlayed ?? (prev.bestClassicScore > 0 ? 1 : 0)) + 1,
          trophies: prev.trophies + boostedTrophies,
          bestClassicScore: Math.max(prev.bestClassicScore, finalBoostedScore),
          weeklyBestScore: Math.max(prev.weeklyBestScore, finalBoostedScore),
        };
        return addPiggyBankTrophies(base, score >= 500 ? 18 : 10).nextProfile;
      },
      true
    );
    if (isNewRecord && nextGames >= 2 && shouldPromptReview({ totalGamesPlayed: nextGames, happyMoment: 'new_record' })) {
      markReviewPromptShown();
      window.setTimeout(() => setReviewModalOpen(true), 700);
    }
  };

  const handleAdventureWin = (levelId: number, rewardTrophies: number, stars: 1 | 2 | 3) => {
    updateProfile(
      (prev) => {
        const alreadyDone = prev.completedLevels.includes(levelId);
        const prevStars = getLevelStars(prev, levelId);
        const starBonus = stars === 3 ? 10 : stars === 2 ? 4 : 0;
        const improvedStars = Math.max(0, stars - prevStars);
        const trophyMult = getActiveTrophyMultiplier(prev);
        const payout = Math.round((alreadyDone ? Math.max(2, improvedStars * 5) : rewardTrophies + starBonus) * trophyMult);
        const base = {
          ...prev,
          trophies: prev.trophies + payout,
          completedLevels: alreadyDone ? prev.completedLevels : [...prev.completedLevels, levelId],
          adventureStars: {
            ...(prev.adventureStars ?? {}),
            [levelId]: Math.max(prevStars, stars),
          },
        };
        return addPiggyBankTrophies(base, 20).nextProfile;
      },
      true
    );
  };

  const handleClaimStarChest = (starsRequired: number) => {
    setProfile((prev) => {
      const claimed = claimAdventureStarChest(prev, starsRequired);
      if (!claimed) return prev;
      sound.playNewRecord();
      void haptics.heavy();
      showToast(
        `${claimed.chest.title}: +${claimed.chest.rewardTrophies} Kupa ${claimed.chest.rewardAbilityLabel}!`
      );
      return claimed.nextProfile;
    });
  };

  const handleVsFinish = (
    reward: VsRewardResult,
    meta: { targetScore: number; maxSpeedMultiplier: number; remainingSeconds: number; totalSeconds: number }
  ) => {
    const ratio = meta.totalSeconds > 0 ? meta.remainingSeconds / meta.totalSeconds : 0;
    const isLightningWin = reward.won && ratio >= 0.6;
    const isHighStakeWin = reward.won && meta.targetScore >= 2500;

    updateProfile(
      (prev) => {
        const trophyMult = getActiveTrophyMultiplier(prev);
        const boostedTrophies = Math.round(reward.trophies * trophyMult);
        const nextRating = Math.max(0, prev.vsRating + reward.mmrDelta);
        const base = {
          ...prev,
          trophies: prev.trophies + boostedTrophies,
          vsRating: nextRating,
          peakVsRating: Math.max(prev.peakVsRating || prev.vsRating, nextRating),
          vsWins: prev.vsWins + (reward.won ? 1 : 0),
          vsLosses: prev.vsLosses + (!reward.won && !reward.draw ? 1 : 0),
          vsWinStreak: reward.won ? prev.vsWinStreak + 1 : 0,
          vsLossStreak: !reward.won && !reward.draw ? (prev.vsLossStreak ?? 0) + 1 : 0,
          lightningWins: prev.lightningWins + (isLightningWin ? 1 : 0),
          highStakeWins: prev.highStakeWins + (isHighStakeWin ? 1 : 0),
        };
        return addPiggyBankTrophies(base, reward.won ? 25 : 10).nextProfile;
      },
      true
    );
    const nextVsGames =
      (profile.bestClassicScore > 0 ? 1 : 0) +
      profile.vsWins +
      profile.vsLosses +
      profile.completedLevels.length +
      1;
    if (
      reward.won &&
      nextVsGames >= 2 &&
      shouldPromptReview({
        totalGamesPlayed: nextVsGames,
        happyMoment: 'vs_win',
      })
    ) {
      markReviewPromptShown();
      window.setTimeout(() => setReviewModalOpen(true), 700);
    }
  };

  const handleBuyOrEquipTheme = (themeId: string) => {
    const item = GAME_THEMES.find((t) => t.id === themeId);
    if (!item) return;
    if (profile.unlockedThemes.includes(themeId)) {
      sound.playClick();
      updateProfile((prev) => ({ ...prev, activeTheme: themeId }));
      showToast(`${item.name} teması aktif!`);
      return;
    }
    if (item.exclusiveReward || profile.trophies < item.price) return;
    sound.playUnlock();
    updateProfile(
      (prev) => ({
        ...prev,
        trophies: prev.trophies - item.price,
        unlockedThemes: [...prev.unlockedThemes, themeId],
        activeTheme: themeId,
      }),
      true
    );
    showToast(`${item.name} paketi açıldı!`);
  };

  const handleBuyOrEquipSkin = (skinId: BlockSkinStyle) => {
    const item = BLOCK_SKINS.find((s) => s.id === skinId);
    if (!item) return;
    if (profile.unlockedBlockSkins.includes(skinId)) {
      sound.playClick();
      updateProfile((prev) => ({ ...prev, activeBlockSkin: skinId }));
      showToast(`${item.name} blokları kuşanıldı!`);
      return;
    }
    if (profile.trophies < item.price) return;
    sound.playUnlock();
    updateProfile((prev) => ({
      ...prev,
      trophies: prev.trophies - item.price,
      unlockedBlockSkins: [...prev.unlockedBlockSkins, skinId],
      activeBlockSkin: skinId,
    }));
    showToast(`${item.name} blokları açıldı!`);
  };

  const handleBuyAbility = (ability: AbilityType) => {
    const item = ABILITY_CATALOG.find((a) => a.id === ability);
    if (!item || profile.trophies < item.price) return;
    sound.playUnlock();
    updateProfile((prev) => ({
      ...prev,
      trophies: prev.trophies - item.price,
      abilities: {
        ...prev.abilities,
        [ability]: prev.abilities[ability] + 1,
      },
    }));
    showToast(`+1 ${item.name} eklendi!`);
  };

  const applyBundleEntitlement = (bundle: StoreBundle, grantFirstBonus = false, tokenKey?: string) => {
    const prev = profileRef.current;
    if (tokenKey && hasProcessedPurchaseToken(prev, tokenKey)) {
      return;
    }
    let updated: PlayerProfile;
    if (bundle.oneTimeOnly && prev.purchasedBundles.includes(bundle.id)) {
      updated = appendProcessedPurchaseToken(prev, tokenKey);
    } else {
      const nextThemes = Array.from(
        new Set([...prev.unlockedThemes, ...(bundle.contents.themes ?? [])])
      );
      const nextSkins = Array.from(
        new Set([...prev.unlockedBlockSkins, ...(bundle.contents.skins ?? [])])
      );
      const ab = bundle.contents.abilities ?? {};
      const isFirstBonus = grantFirstBonus && prev.purchasedBundles.length === 0;
      const bonusTrophies = isFirstBonus ? FIRST_PURCHASE_BONUS.trophies : 0;
      const bonusBombs = isFirstBonus ? FIRST_PURCHASE_BONUS.bomb : 0;
      const next: PlayerProfile = {
        ...prev,
        trophies: prev.trophies + (bundle.contents.trophies ?? 0) + bonusTrophies,
        unlockedThemes: nextThemes,
        activeTheme: bundle.contents.themes?.[0] ?? prev.activeTheme,
        unlockedBlockSkins: nextSkins,
        activeBlockSkin: bundle.contents.skins?.[0] ?? prev.activeBlockSkin,
        abilities: {
          rotate: prev.abilities.rotate + (ab.rotate ?? 0),
          hold: prev.abilities.hold + (ab.hold ?? 0),
          reroll: prev.abilities.reroll + (ab.reroll ?? 0),
          bomb: prev.abilities.bomb + (ab.bomb ?? 0) + bonusBombs,
        },
        purchasedBundles: Array.from(new Set([...prev.purchasedBundles, bundle.id])),
      };
      updated = appendProcessedPurchaseToken(next, tokenKey);
    }
    const { nextProfile, newlyUnlocked } = evaluateAchievements(updated);
    if (newlyUnlocked.length > 0) {
      sound.playUnlock();
      showToast(`Başarım Açıldı: ${newlyUnlocked[0].title}!`);
    }
    saveProfile(nextProfile);
    profileRef.current = nextProfile;
    setProfile(nextProfile);
  };

  const deliverRestoredPurchases = async (
    res: RestorePurchasesResult,
    playerId: string
  ): Promise<{ restoredOneTimeCount: number; restoredConsumableCount: number }> => {
    const missingOneTimeIds = res.restoredBundleIds.filter(
      (id) => !profileRef.current.purchasedBundles.includes(id)
    );
    for (const bundleId of missingOneTimeIds) {
      const bundle = TL_STORE_BUNDLES.find((b) => b.id === bundleId);
      if (bundle) applyBundleEntitlement(bundle);
    }

    for (const item of res.unacknowledgedOneTime) {
      const tokenKey = item.receipt.purchaseToken || item.receipt.orderId;
      const verification = await billing.verifyReceiptWithServer(item.receipt, playerId, {
        restoreCheck: true,
      });
      if (!verification.verified) continue;

      applyBundleEntitlement(item.bundle, false, tokenKey);
      saveProfile(profileRef.current);
      void finishNativePurchase(item.receipt, false);
    }

    let restoredConsumableCount = 0;
    for (const item of res.pendingConsumables) {
      const tokenKey = item.receipt.purchaseToken || item.receipt.orderId;
      if (hasProcessedPurchaseToken(profileRef.current, tokenKey)) {
        void finishNativePurchase(item.receipt, !item.bundle.oneTimeOnly);
        continue;
      }
      const verification = await billing.verifyReceiptWithServer(item.receipt, playerId, {
        restoreCheck: true,
      });
      if (!verification.verified) continue;

      if (item.bundle.id === KUBO_PIGGY_BANK_BUNDLE.id) {
        const prev = profileRef.current;
        if (!hasProcessedPurchaseToken(prev, tokenKey)) {
          const broken = breakPiggyBank(prev);
          const next = broken
            ? appendProcessedPurchaseToken(broken.nextProfile, tokenKey)
            : appendProcessedPurchaseToken(prev, tokenKey);
          saveProfile(next);
          profileRef.current = next;
          setProfile(next);
        }
      } else if (item.bundle.id === KUBO_PASS_GOLD_BUNDLE.id) {
        const prev = profileRef.current;
        if (!hasProcessedPurchaseToken(prev, tokenKey)) {
          const synced = syncKuboPassState(prev.kuboPass);
          const next = appendProcessedPurchaseToken(
            {
              ...prev,
              trophies: prev.trophies + 50,
              kuboPass: { ...synced, goldUnlocked: true },
            },
            tokenKey
          );
          saveProfile(next);
          profileRef.current = next;
          setProfile(next);
        }
      } else {
        applyBundleEntitlement(item.bundle, false, tokenKey);
      }

      restoredConsumableCount += 1;
      void finishNativePurchase(item.receipt, !item.bundle.oneTimeOnly);
    }

    return {
      restoredOneTimeCount: missingOneTimeIds.length,
      restoredConsumableCount,
    };
  };

  const handleBreakPiggyBank = async () => {
    if (billingBusy) return;
    setBillingBusy(true);
    try {
      const result = await billing.purchaseBundle(KUBO_PIGGY_BANK_BUNDLE, profileRef.current.id);
      if (result.status !== 'purchased') {
        showToast(result.errorMessage ?? 'Satın alma iptal edildi.');
        return;
      }
      const tokenKey = result.receipt?.purchaseToken || result.receipt?.orderId;
      const fallbackPayout = profileRef.current.piggyBank?.storedTrophies ?? 0;
      let payoutAmount = 0;
      const prev = profileRef.current;
      if (!hasProcessedPurchaseToken(prev, tokenKey)) {
        const broken = breakPiggyBank(prev);
        if (broken) {
          payoutAmount = broken.payout;
          const next = appendProcessedPurchaseToken(broken.nextProfile, tokenKey);
          saveProfile(next);
          profileRef.current = next;
          setProfile(next);
        }
      }
      if (result.receipt) {
        void finishNativePurchase(result.receipt, !KUBO_PIGGY_BANK_BUNDLE.oneTimeOnly);
      }
      const displayPayout = payoutAmount || fallbackPayout;
      setPiggyModalOpen(false);
      sound.playNewRecord();
      void haptics.heavy();
      setRewardReveal({
        title: 'Altın Kumbara Kırıldı!',
        subtitle: 'Biriktirdiğin tüm kupalar ana kasana aktarıldı!',
        items: [{ kind: 'trophies', label: `+${displayPayout.toLocaleString('tr-TR')} Kupa` }],
      });
    } finally {
      setBillingBusy(false);
    }
  };

  const handleSpinLuckyWheel = async (
    mode: 'free' | 'ad' | 'trophies'
  ): Promise<{ wedge: WheelWedge; wedgeIndex: number } | null> => {
    if (mode === 'ad') {
      const outcome = await claimRewardedAd('daily_trophies');
      setRemainingAds(outcome.remainingToday);
      if (!outcome.granted) {
        showToast(outcome.message);
        return null;
      }
    }
    const spun = applyLuckyWheelSpin(profileRef.current, mode);
    if (!spun) {
      showToast('Çevirme hakkı veya kupa yetersiz.');
      return null;
    }
    // Persist wheel spin reward immediately so closing during animation never loses it
    setProfile(spun.nextProfile);
    window.setTimeout(() => {
      setWheelModalOpen(false);
      sound.playNewRecord();
      void haptics.heavy();
      setRewardReveal({
        title: 'Şans Çarkı Ödülü!',
        subtitle: spun.wedge.potion
          ? 'İksir envanterine eklendi! Envanter ekranından istediğin zaman aktifleştir.'
          : 'Çarktan kazandığın ödül hesabına eklendi.',
        items: [
          spun.wedge.ability
            ? { kind: 'ability', label: spun.wedge.label, ability: spun.wedge.ability }
            : { kind: 'trophies', label: spun.wedge.label },
        ],
      });
    }, 2750);
    return { wedge: spun.wedge, wedgeIndex: spun.wedgeIndex };
  };

  const handleActivatePotion = (potionId: PotionId) => {
    setProfile((prev) => {
      const res = activatePotion(prev, potionId);
      if (!res) {
        showToast('Envanterinde bu iksirden kalmadı!', 'warning');
        return prev;
      }
      sound.playNewRecord();
      void haptics.medium();
      showToast(res.message, 'success');
      return res.nextProfile;
    });
  };

  const handlePurchaseBundle = async (bundle: StoreBundle): Promise<boolean> => {
    if (billingBusy) return false;
    if (bundle.oneTimeOnly && profileRef.current.purchasedBundles.includes(bundle.id)) return false;
    setBillingBusy(true);
    try {
      const result = await billing.purchaseBundle(bundle, profileRef.current.id);
      if (result.status !== 'purchased') {
        showToast(result.errorMessage ?? 'Satın alma iptal edildi.');
        return false;
      }
      const tokenKey = result.receipt?.purchaseToken || result.receipt?.orderId;
      const isFirstPurchase = profileRef.current.purchasedBundles.length === 0;
      sound.playNewRecord();
      void haptics.heavy();
      applyBundleEntitlement(bundle, true, tokenKey);
      if (result.receipt) {
        void finishNativePurchase(result.receipt, !bundle.oneTimeOnly);
      }
      const revealItems: RewardRevealItem[] = [];
      for (const tId of bundle.contents.themes ?? []) {
        revealItems.push({ kind: 'theme', label: `${getThemeById(tId).name} Teması` });
      }
      for (const sId of bundle.contents.skins ?? []) {
        revealItems.push({ kind: 'skin', label: `${getBlockSkinById(sId).name} Blokları`, skinId: sId });
      }
      if (bundle.contents.abilities) {
        for (const [abId, qty] of Object.entries(bundle.contents.abilities) as Array<[AbilityType, number]>) {
          if (qty > 0) {
            const label = ABILITY_CATALOG.find((a) => a.id === abId)?.name ?? abId;
            revealItems.push({ kind: 'ability', label: `+${qty} ${label}`, ability: abId });
          }
        }
      }
      if (bundle.contents.trophies) {
        revealItems.push({
          kind: 'trophies',
          label: `+${bundle.contents.trophies.toLocaleString('tr-TR')} Kupa`,
        });
      }
      if (isFirstPurchase) {
        revealItems.push({
          kind: 'trophies',
          label: `İlk Alışveriş Hediyesi: +${FIRST_PURCHASE_BONUS.trophies} Kupa`,
        });
        revealItems.push({
          kind: 'ability',
          label: `İlk Alışveriş: +${FIRST_PURCHASE_BONUS.bomb} Bomba`,
          ability: 'bomb',
        });
      }
      setRewardReveal({
        title: `${bundle.name} Açıldı!`,
        subtitle:
          result.mode === 'google_play'
            ? 'Google Play satın alımın hesabına tanımlandı.'
            : 'Test Mağazası paketin hesabına tanımlandı!',
        items: revealItems.length > 0 ? revealItems : [{ kind: 'trophies', label: bundle.name }],
      });
      return true;
    } catch {
      showToast('Satın alma sırasında bir hata oluştu.');
      return false;
    } finally {
      setBillingBusy(false);
    }
  };

  const handleRestorePurchases = async () => {
    if (billingBusy) return;
    setBillingBusy(true);
    try {
      const res = await billing.restorePurchases([
        ...TL_STORE_BUNDLES,
        KUBO_PIGGY_BANK_BUNDLE,
        KUBO_PASS_GOLD_BUNDLE,
      ]);
      const { restoredOneTimeCount, restoredConsumableCount } = await deliverRestoredPurchases(
        res,
        profileRef.current.id
      );
      const totalRestored = restoredOneTimeCount + restoredConsumableCount;
      if (totalRestored === 0) {
        showToast('Tüm satın alımların zaten güncel.');
        return;
      }
      sound.playUnlock();
      showToast(`${totalRestored} paket başarıyla geri yüklendi!`);
    } finally {
      setBillingBusy(false);
    }
  };

  const handleClaimRewardedAd = async (placement: RewardedAdPlacement) => {
    const outcome = await claimRewardedAd(placement);
    setRemainingAds(outcome.remainingToday);
    if (!outcome.granted) {
      showToast(outcome.message);
      return;
    }
    sound.playUnlock();
    updateProfile((prev) => ({
      ...prev,
      trophies: prev.trophies + outcome.trophiesAwarded,
      abilities: outcome.abilityAwarded
        ? {
            ...prev.abilities,
            [outcome.abilityAwarded]: prev.abilities[outcome.abilityAwarded] + 1,
          }
        : prev.abilities,
    }));
    if (outcome.abilityAwarded) {
      const abName = ABILITY_CATALOG.find((a) => a.id === outcome.abilityAwarded)?.name ?? 'Yetenek';
      showToast(`Video Ödülü: +1 ${abName} eklendi!`);
    } else {
      showToast(outcome.message);
    }
  };

  const handleEquipCrown = (crownId: string) => {
    if (!profile.unlockedCrowns.includes(crownId)) return;
    sound.playClick();
    updateProfile((prev) => ({ ...prev, equippedCrown: crownId }));
    const crown = getCrownById(crownId);
    if (crown) showToast(`${crown.name} profiline takıldı!`);
  };

  const handleToggleFeaturedAchievement = (achId: string) => {
    if (!profile.unlockedAchievements.includes(achId)) return;
    sound.playClick();
    updateProfile((prev) => {
      const exists = prev.featuredAchievements.includes(achId);
      if (exists) {
        return {
          ...prev,
          featuredAchievements: prev.featuredAchievements.filter((id) => id !== achId),
        };
      }
      if (prev.featuredAchievements.length >= 3) {
        showToast('Profil vitrinine en fazla 3 başarım eklenebilir');
        return prev;
      }
      return {
        ...prev,
        featuredAchievements: [...prev.featuredAchievements, achId],
      };
    });
  };

  const handleAddFriendById = (rawId: string) => {
    const normalized = normalizePlayerId(rawId);
    if (normalized.length < 5) {
      showToast('Geçerli bir Oyuncu ID gir (ör. KC-7F4A29)');
      return;
    }
    if (normalized === profile.id.toUpperCase()) {
      showToast('Kendi oyuncu ID\'ni arkadaş olarak ekleyemezsin.');
      return;
    }
    if (profile.friends.some((f) => f.id.toUpperCase() === normalized)) {
      showToast('Bu oyuncu zaten arkadaş listende.');
      return;
    }
    if (multiplayer.connected) {
      multiplayer.addFriend(normalized);
      return;
    }
    showToast('Arkadaş eklemek için canlı sunucu bağlantısı gerekiyor; lütfen tekrar dene.');
  };

  const handleAddLeaderboardFriend = (player: {
    id: string;
    username: string;
    country: string;
    vsRating: number;
  }) => {
    const upperId = player.id.trim().toUpperCase();
    if (!upperId || upperId === profile.id.toUpperCase()) return;
    if (profile.friends.some((f) => f.id.toUpperCase() === upperId)) {
      showToast(`${player.username} zaten arkadaş listende.`);
      return;
    }
    if (upperId.startsWith('KC-') && multiplayer.connected) {
      multiplayer.addFriend(upperId);
      return;
    }
    updateProfile((prev) => ({
      ...prev,
      friends: [
        ...prev.friends,
        {
          id: player.id,
          username: player.username,
          country: player.country || 'TR',
          vsRating: Math.max(0, Math.round(player.vsRating || 0)),
          status: 'offline',
          addedAt: Date.now(),
        },
      ],
    }));
    showToast(`${player.username} arkadaş listene eklendi!`);
  };

  const handleRemoveFriend = (friendId: string) => {
    updateProfile((prev) => ({
      ...prev,
      friends: prev.friends.filter((f) => f.id.toUpperCase() !== friendId.toUpperCase()),
    }));
    showToast('Arkadaş listenden çıkarıldı.');
  };

  const isInGame = screen === 'classic' || screen === 'adventure' || screen === 'vs' || screen === 'theme_trial';

  const handleCancelActiveRoom = () => {
    if (!activeRoom) return;
    if (multiplayer.connected) {
      multiplayer.leaveRoom();
    }
    setActiveRoom(null);
    setRoomModalOpen(false);
    setInvitedFriendIds([]);
  };

  const handleStartLiveRoomMatch = () => {
    if (!activeRoom || activeRoom.role !== 'host' || !activeRoom.guest) return;
    sound.playClick();
    multiplayer.startRoomMatch(activeRoom.room.code);
  };

  const handleInviteFriendToActiveRoom = (friendId: string) => {
    if (!activeRoom) return;
    if (!multiplayer.connected) {
      showToast('Canlı davet için çok oyunculu sunucuya bağlı olmalısın.');
      return;
    }
    multiplayer.inviteFriendToRoom(friendId, activeRoom.room.code);
    setInvitedFriendIds((prev) => (prev.includes(friendId) ? prev : [...prev, friendId]));
  };

  // Desktop mouse drag-to-scroll & backdrop wheel forwarding for .screen-stage
  const mouseScrollRef = useRef<{
    active: boolean;
    startY: number;
    startScrollTop: number;
    moved: boolean;
  }>({ active: false, startY: 0, startScrollTop: 0, moved: false });
  const suppressClickAfterDragRef = useRef(false);

  const handleStageMouseDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const stage = screenStageRef.current;
    if (!stage) return;
    mouseScrollRef.current = {
      active: true,
      startY: e.clientY,
      startScrollTop: stage.scrollTop,
      moved: false,
    };

    const onMove = (ev: PointerEvent) => {
      if (!mouseScrollRef.current.active) return;
      const dy = ev.clientY - mouseScrollRef.current.startY;
      if (!mouseScrollRef.current.moved && Math.abs(dy) > 6) {
        mouseScrollRef.current.moved = true;
      }
      if (mouseScrollRef.current.moved && screenStageRef.current) {
        screenStageRef.current.scrollTop = mouseScrollRef.current.startScrollTop - dy;
      }
    };

    const onUp = () => {
      if (mouseScrollRef.current.moved) {
        suppressClickAfterDragRef.current = true;
        window.setTimeout(() => {
          suppressClickAfterDragRef.current = false;
        }, 60);
      }
      mouseScrollRef.current.active = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleBackdropWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (isInGame) return;
    if (document.querySelector('.modal-backdrop')) return;
    const stage = screenStageRef.current;
    if (!stage) return;
    if (!stage.contains(e.target as Node)) {
      stage.scrollTop += e.deltaY;
    }
  };

  return (
    <div className="app-backdrop" onWheel={handleBackdropWheel}>
      <div className={`phone-shell ${isInGame ? 'in-game' : ''}`}>
        {isInGame && (
          <div className={`ambient-layer ${theme.ambientEffect}`} aria-hidden="true">
            {AMBIENT_SEEDS.map((dot, idx) => (
              <span
                key={idx}
                className="ambient-dot"
                style={{
                  left: dot.left,
                  top: theme.ambientEffect === 'sparkles' || theme.ambientEffect === 'dust' ? dot.top : 0,
                  width: dot.size,
                  height: dot.size,
                  animationDelay: dot.delay,
                }}
              />
            ))}
          </div>
        )}

        <div className="shell-content">
          {toast && (
            <div
              className={`toast-banner toast-banner--${toast.tone}`}
              role={toast.tone === 'error' || toast.tone === 'warning' ? 'alert' : 'status'}
              aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
            >
              {toast.message}
            </div>
          )}

          {incomingInvite && !isInGame && (
            <div className="invite-toast-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <SwordsArt size={24} />
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#fde047', textTransform: 'uppercase' }}>
                    {incomingInvite.isPrivate ? 'Gizli Oda Daveti' : '1v1 VS Oda Daveti'} • {incomingInvite.roomCode}
                  </div>
                  <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: 'var(--kc-ink-on-dark, #f8fafc)' }}>
                    {incomingInvite.from.username} seni düelloya çağırdı!
                  </div>
                  <div style={{ fontSize: 11, color: '#dbeafe', fontWeight: 700 }}>
                    Hedef: {getVsTierById(incomingInvite.tierId).targetScore.toLocaleString('tr-TR')} Puan • {incomingInvite.from.vsRating} MMR
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button
                  className="btn-game btn-slate btn-compact"
                  style={{ flex: 1 }}
                  onClick={() => setIncomingInvite(null)}
                >
                  Reddet
                </button>
                <button
                  className="btn-game btn-green btn-compact"
                  style={{ flex: 1.4, fontSize: 13 }}
                  onClick={() => {
                    const code = incomingInvite.roomCode;
                    setIncomingInvite(null);
                    multiplayer.joinRoom(code);
                  }}
                >
                  Katıl &amp; Bekle
                </button>
              </div>
            </div>
          )}

          {!isInGame && (
            <header className="top-bar">
              <button
                className="player-chip"
                onClick={() => {
                  setProfileInitialTab('overview');
                  setProfileModalOpen(true);
                }}
              >
                <LeagueShieldArt size={28} color={league.color} />
                <div>
                  <div className="player-chip-name" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    {profile.username}
                    {equippedCrown && <CrownArt size={14} color={equippedCrown.color} />}
                  </div>
                  <div className="player-chip-league">{getLocalizedLeagueName(language, league.id, league.name)}</div>
                </div>
              </button>

              <div className="pill-group">
                <button className={`trophy-pill tabular-nums ${trophyBump ? 'is-bumping' : ''}`} onClick={() => setScreen('shop')} title={t(language, 'nav_shop')}>
                  <TrophyArt size={18} />
                  {formatNumber(language, profile.trophies)}
                </button>
                <button
                  className={`circle-btn ${profile.soundEnabled ? '' : 'muted'}`}
                  onClick={() => updateProfile((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
                  aria-label="Sesi Aç/Kapat"
                  title={profile.soundEnabled ? 'Ses Açık' : 'Ses Kapalı'}
                >
                  {profile.soundEnabled ? <SoundOnIcon size={18} /> : <SoundOffIcon size={18} />}
                </button>
                <button
                  className="circle-btn"
                  onClick={() => {
                    sound.playClick();
                    setSettingsModalOpen(true);
                  }}
                  aria-label={t(language, 'settings_title')}
                  title={t(language, 'settings_title')}
                >
                  <Settings size={18} color="#e2e8f0" />
                </button>
              </div>
            </header>
          )}

          {!isInGame && activeRoom && !roomModalOpen && (
            <div className={`room-waiting-bar ${activeRoom.guest ? 'ready' : ''}`}>
              <button
                type="button"
                className="room-waiting-trigger"
                onClick={() => {
                  sound.playClick();
                  setRoomModalOpen(true);
                }}
              >
                <span className={`room-radar-dot ${activeRoom.guest ? 'ready' : ''}`} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="room-bar-title">
                    {activeRoom.role === 'host'
                      ? activeRoom.guest
                        ? `${activeRoom.guest.username} Odaya Katıldı!`
                        : `Oda ${activeRoom.room.code} • Oyuncu Bekleniyor`
                      : `Oda ${activeRoom.room.code} • Kurucu Bekleniyor`}
                  </div>
                  <div className="room-bar-sub">
                    {getVsTierById(activeRoom.room.tierId).targetScore.toLocaleString('tr-TR')} Puan •{' '}
                    {activeRoom.room.isFriend ? 'Gizli Oda' : 'Açık Oda'} •{' '}
                    {activeRoom.guest ? 'Başlatmaya hazır' : 'Açmak için dokun'}
                  </div>
                </div>
              </button>
              <div className="room-bar-actions">
                {activeRoom.role === 'host' && activeRoom.guest ? (
                  <button
                    type="button"
                    className="btn-game btn-gold btn-compact"
                    style={{ padding: '8px 12px', fontSize: 12 }}
                    onClick={handleStartLiveRoomMatch}
                  >
                    <PlayArrowIcon size={13} color="#451a03" /> Başlat
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-game btn-slate btn-compact"
                    style={{ padding: '8px 11px', fontSize: 12 }}
                    onClick={() => {
                      sound.playClick();
                      setRoomModalOpen(true);
                    }}
                  >
                    <MaximizeWindowIcon size={13} color="#111e42" /> Aç
                  </button>
                )}
                <button
                  type="button"
                  className="room-close-mini"
                  onClick={handleCancelActiveRoom}
                  title={activeRoom.role === 'host' ? 'Odayı İptal Et' : 'Odadan Ayrıl'}
                  aria-label="Odayı Kapat"
                >
                  <CloseCrossIcon size={14} />
                </button>
              </div>
            </div>
          )}

          {!isInGame && (
            <div
              ref={screenStageRef}
              key={screen}
              className={`screen-stage ${screenTransitionClass}`}
              onPointerDownCapture={handleStageMouseDown}
              onClickCapture={(e) => {
                if (suppressClickAfterDragRef.current) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
            >
              {screen === 'home' && (
                <HomeScreen
                  profile={profile}
                  language={language}
                  totalRuns={totalRuns}
                  onStartClassic={() => {
                    sound.playClick();
                    setActiveLiveEvent(null);
                    setScreen('classic');
                  }}
                  onStartAdventure={() => {
                    sound.playClick();
                    setActiveLiveEvent(null);
                    const nextLvl = Math.min(
                      ADVENTURE_LEVELS.length,
                      Math.max(1, ...profile.completedLevels.map((n) => n + 1))
                    );
                    setAdventureLevelId(nextLvl);
                    setScreen('adventure');
                  }}
                  onOpenLeaderboard={() => setScreen('leaderboard')}
                  onOpenRankRoadmap={() => {
                    sound.playClick();
                    setRankModalOpen(true);
                  }}
                  onOpenShop={() => {
                    setShopTab('themes');
                    setScreen('shop');
                  }}
                  onOpenDailyHub={() => {
                    sound.playClick();
                    setDailyInitialTab('quests');
                    setDailyModalOpen(true);
                  }}
                  onOpenKuboPass={() => {
                    sound.playClick();
                    setKuboPassModalOpen(true);
                  }}
                  onOpenClub={() => {
                    sound.playClick();
                    setClubModalOpen(true);
                  }}
                  onStartLiveEvent={() => {
                    sound.playClick();
                    setActiveLiveEvent(getActiveLiveEvent());
                    setScreen('classic');
                  }}
                  onOpenFlashDeal={(bundle) => {
                    sound.playClick();
                    setHomeFlashBundle(bundle);
                  }}
                  onOpenPiggyBank={() => {
                    sound.playClick();
                    setPiggyModalOpen(true);
                  }}
                  onOpenLuckyWheel={() => {
                    sound.playClick();
                    setWheelModalOpen(true);
                  }}
                  onOpenInventory={() => {
                    sound.playClick();
                    setInventoryModalOpen(true);
                  }}
                />
              )}

              {screen === 'vs_lobby' && (
                <VsLobbyScreen
                  profile={profile}
                  language={language}
                  activeRoom={activeRoom}
                  onOpenRoomModal={() => {
                    sound.playClick();
                    setRoomModalOpen(true);
                  }}
                  onCancelActiveRoom={handleCancelActiveRoom}
                  onStartMatch={(cfg) => {
                    sound.playClick();
                    setVsMatchConfig(cfg);
                    setScreen('vs');
                  }}
                  onOpenFriends={() => {
                    setProfileInitialTab('friends');
                    setProfileModalOpen(true);
                  }}
                  onOpenRankRoadmap={() => {
                    sound.playClick();
                    setRankModalOpen(true);
                  }}
                  onShowToast={showToast}
                />
              )}

              {screen === 'leaderboard' && (
                <LeaderboardScreen
                  profile={profile}
                  language={language}
                  onStartVs={() => {
                    sound.playClick();
                    setScreen('vs_lobby');
                  }}
                  onStartClassic={() => {
                    sound.playClick();
                    setActiveLiveEvent(null);
                    setScreen('classic');
                  }}
                  onClaimDailyTournament={handleClaimDailyTournament}
                  onOpenRankRoadmap={() => {
                    sound.playClick();
                    setRankModalOpen(true);
                  }}
                  onOpenClub={() => {
                    sound.playClick();
                    setClubModalOpen(true);
                  }}
                  onOpenProfileCrowns={() => {
                    setProfileInitialTab('crowns');
                    setProfileModalOpen(true);
                  }}
                  onOpenSelfProfile={() => {
                    sound.playClick();
                    setProfileInitialTab('overview');
                    setProfileModalOpen(true);
                  }}
                  onAddFriend={handleAddLeaderboardFriend}
                  onRemoveFriend={handleRemoveFriend}
                />
              )}

              {screen === 'shop' && (
                <ShopScreen
                  profile={profile}
                  language={language}
                  initialTab={shopTab}
                  onTabChange={setShopTab}
                  onBuyOrEquipTheme={handleBuyOrEquipTheme}
                  onBuyOrEquipSkin={handleBuyOrEquipSkin}
                  onBuyAbility={handleBuyAbility}
                  onPurchaseBundle={async (bundle) => {
                    await handlePurchaseBundle(bundle);
                  }}
                  onRestorePurchases={handleRestorePurchases}
                  onClaimRewardedAd={handleClaimRewardedAd}
                  billingMode={billingMode}
                  billingBusy={billingBusy}
                  remainingAds={remainingAds}
                  onTryTheme={(tId) => {
                    sound.playClick();
                    setTrialThemeId(tId);
                    setScreen('theme_trial');
                  }}
                />
              )}
            </div>
          )}

          {isInGame && (
            <div key={`${screen}-arena`} className="arena-stage">
              <PlayArena
                key={`${screen}-${adventureLevelId}-${trialThemeId ?? 'live'}-${activeLiveEvent?.id ?? 'std'}-${vsMatchConfig.tier.id}-${vsMatchConfig.roomCode ?? 'q'}-${vsMatchConfig.liveMatch?.matchId ?? 'pending'}`}
                mode={screen === 'theme_trial' ? 'classic' : screen}
                levelId={adventureLevelId}
                vsConfig={screen === 'vs' ? vsMatchConfig : undefined}
                trialThemeId={screen === 'theme_trial' ? trialThemeId : null}
                liveEvent={screen === 'classic' ? activeLiveEvent : null}
                profile={profile}
                language={language}
                onOpenSettings={() => {
                  sound.playClick();
                  setSettingsModalOpen(true);
                }}
                onBack={() => {
                  setActiveLiveEvent(null);
                  if (!profile.ftueCompleted) {
                    updateProfile((p) => ({ ...p, ftueCompleted: true }));
                  }
                  if (screen === 'theme_trial') {
                    setTrialThemeId(null);
                    setShopTab('themes');
                    setScreen('shop');
                  } else {
                    setScreen(screen === 'vs' ? 'vs_lobby' : 'home');
                  }
                }}
                onToggleSound={() => updateProfile((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
                onToggleMusic={() => updateProfile((p) => ({ ...p, musicEnabled: !(p.musicEnabled ?? true) }))}
                onUnlockTrialTheme={(tId) => {
                  handleBuyOrEquipTheme(tId);
                  setTrialThemeId(null);
                  setShopTab('themes');
                  setScreen('shop');
                }}
                onConsumeAbility={screen === 'theme_trial' ? () => true : handleConsumeAbility}
                remainingAds={remainingAds}
                onBuyAbility={handleBuyAbility}
                onWatchAbilityAd={async (ab) => {
                  const outcome = await claimRewardedAd('free_ability');
                  setRemainingAds(outcome.remainingToday);
                  if (outcome.granted) {
                    sound.playUnlock();
                    updateProfile((prev) => ({
                      ...prev,
                      abilities: {
                        ...prev.abilities,
                        [ab]: (prev.abilities[ab] ?? 0) + 1,
                      },
                    }));
                    showToast('+1 Yetenek hesabına eklendi!');
                  } else {
                    showToast(outcome.message);
                  }
                  return outcome.granted;
                }}
                onQuickBuyAbilityPack={async (): Promise<boolean> => {
                  const pack = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_ability_boost');
                  if (!pack) return false;
                  return handlePurchaseBundle(pack);
                }}
                billingBusy={billingBusy}
                onClassicFinish={handleClassicFinish}
                onAdventureWin={handleAdventureWin}
                onVsFinish={handleVsFinish}
                onSessionProgress={handleSessionProgress}
                onCompleteTutorial={() =>
                  updateProfile((prev) => ({ ...prev, tutorialCompleted: true }))
                }
                onEarnBonusTrophies={(amount, reason) => {
                  updateProfile((prev) => ({
                    ...prev,
                    trophies: prev.trophies + amount,
                  }));
                  showToast(`${reason}: +${amount} Kupa!`);
                }}
                onShowToast={showToast}
                onNextLevel={(nextId) => setAdventureLevelId(nextId)}
              />
            </div>
          )}
        </div>

        {!isInGame && (
          <nav className="bottom-nav">
            <button
              className={`nav-item ${screen === 'home' ? 'active' : ''}`}
              onClick={() => {
                sound.playClick();
                setScreen('home');
              }}
            >
              <span className="nav-icon-wrap">
                <HomeGameIcon size={22} color={screen === 'home' ? '#38BDF8' : '#93C5FD'} />
              </span>
              <span className="nav-label">{t(language, 'nav_home')}</span>
            </button>
            <button
              className={`nav-item ${screen === 'vs_lobby' ? 'active' : ''}`}
              onClick={() => {
                sound.playClick();
                setScreen('vs_lobby');
              }}
            >
              <span className="nav-icon-wrap">
                <SwordsArt size={22} />
              </span>
              <span className="nav-label">{t(language, 'nav_vs')}</span>
            </button>
            <button
              className={`nav-item ${screen === 'leaderboard' ? 'active' : ''}`}
              onClick={() => {
                sound.playClick();
                setScreen('leaderboard');
              }}
            >
              <span className="nav-icon-wrap">
                <TrophyArt size={22} />
              </span>
              <span className="nav-label">{t(language, 'nav_leaderboard')}</span>
            </button>
            <button
              className={`nav-item ${screen === 'shop' ? 'active' : ''}`}
              onClick={() => {
                sound.playClick();
                setShopTab('bundles');
                setScreen('shop');
              }}
            >
              <span className="nav-icon-wrap">
                <ShopBagGameIcon size={22} color={screen === 'shop' ? '#38BDF8' : '#93C5FD'} />
              </span>
              <span className="nav-label">{t(language, 'nav_shop')}</span>
            </button>
          </nav>
        )}

        <Suspense fallback={<ModalLoadingFallback />}>
        {clubModalOpen && (
          <ClubModal
            profile={profile}
            onClose={() => setClubModalOpen(false)}
            onJoinClub={handleJoinClub}
            onCreateClub={handleCreateClub}
            onLeaveClub={handleLeaveClub}
            onClaimChest={handleClaimClubChest}
            onUpdateClub={handleUpdateClub}
            onKickMember={handleKickClubMember}
          />
        )}

        {kuboPassModalOpen && (
          <KuboPassModal
            profile={profile}
            billingBusy={billingBusy}
            onClose={() => setKuboPassModalOpen(false)}
            onUnlockGold={handleUnlockKuboPassGold}
            onPurchaseGoldIap={() => void handlePurchaseKuboPassGoldIap()}
            onClaimTier={handleClaimKuboPassTier}
            onClaimAll={handleClaimAllKuboPass}
          />
        )}

        {rewardReveal && (
          <RewardRevealModal
            payload={rewardReveal}
            onClose={() => setRewardReveal(null)}
          />
        )}

        {piggyModalOpen && (
          <PiggyBankModal
            profile={profile}
            billingBusy={billingBusy}
            onClose={() => setPiggyModalOpen(false)}
            onBreakPiggyBank={handleBreakPiggyBank}
          />
        )}

        {wheelModalOpen && (
          <LuckyWheelModal
            profile={profile}
            remainingAds={remainingAds}
            onClose={() => setWheelModalOpen(false)}
            onSpin={handleSpinLuckyWheel}
            onOpenInventory={() => {
              sound.playClick();
              setWheelModalOpen(false);
              setInventoryModalOpen(true);
            }}
          />
        )}

        {inventoryModalOpen && (
          <InventoryModal
            profile={profile}
            onActivatePotion={handleActivatePotion}
            onOpenShop={() => {
              sound.playClick();
              setInventoryModalOpen(false);
              setScreen('shop');
            }}
            onClose={() => setInventoryModalOpen(false)}
          />
        )}

        {dailyModalOpen && (
          <DailyHubModal
            profile={profile}
            initialTab={dailyInitialTab}
            onClose={() => setDailyModalOpen(false)}
            onClaimStreak={handleClaimLoginStreak}
            onClaimQuest={handleClaimDailyQuest}
            onClaimDailyChest={handleClaimDailyAllQuestsChest}
            onJumpToAction={(target) => {
              sound.playClick();
              setDailyModalOpen(false);
              if (target === 'classic') {
                setScreen('classic');
              } else if (target === 'vs') {
                setScreen('vs_lobby');
              } else {
                const nextLvl = Math.min(
                  ADVENTURE_LEVELS.length,
                  Math.max(1, ...profile.completedLevels.map((n) => n + 1))
                );
                setAdventureLevelId(nextLvl);
                setScreen('adventure');
              }
            }}
          />
        )}

        {rankModalOpen && (
          <RankRoadmapModal
            profile={profile}
            onClose={() => setRankModalOpen(false)}
            onGoToVs={screen !== 'vs_lobby' ? () => setScreen('vs_lobby') : undefined}
          />
        )}

        <BundleInspectorModal
          bundle={homeFlashBundle}
          profile={profile}
          billingBusy={billingBusy}
          onClose={() => setHomeFlashBundle(null)}
          onPurchaseBundle={async (bundle) => {
            await handlePurchaseBundle(bundle);
          }}
        />

        {profileModalOpen && (
          <ProfileModal
            profile={profile}
            initialTab={profileInitialTab}
            onlinePlayerIds={onlinePlayerIds}
            inMatchPlayerIds={inMatchPlayerIds}
            incomingFriendRequests={incomingFriendRequests}
            onClose={() => setProfileModalOpen(false)}
            onSaveUsername={(name) => {
              updateProfile((p) => ({ ...p, username: name }));
              showToast(`Oyuncu adın "${name}" olarak kaydedildi!`);
            }}
            onEquipCrown={handleEquipCrown}
            onToggleFeaturedAchievement={handleToggleFeaturedAchievement}
            onAddFriendById={handleAddFriendById}
            onRemoveFriend={handleRemoveFriend}
            onShowToast={showToast}
          />
        )}

        {!isInGame && activeRoom && roomModalOpen && (
          <RoomWaitingModal
            session={activeRoom}
            profile={profile}
            liveConnected={multiplayer.connected}
            onlinePlayerIds={onlinePlayerIds}
            inMatchPlayerIds={inMatchPlayerIds}
            invitedFriendIds={invitedFriendIds}
            onMinimize={() => {
              sound.playClick();
              setRoomModalOpen(false);
            }}
            onCancelRoom={handleCancelActiveRoom}
            onStartLiveMatch={handleStartLiveRoomMatch}
            onInviteFriend={handleInviteFriendToActiveRoom}
            onOpenFriends={() => {
              setRoomModalOpen(false);
              setProfileInitialTab('friends');
              setProfileModalOpen(true);
            }}
            onShowToast={showToast}
          />
        )}
        {settingsModalOpen && (
          <SettingsModal
            musicEnabled={profile.musicEnabled ?? true}
            musicVolume={musicVolume}
            soundEnabled={profile.soundEnabled}
            sfxVolume={sfxVolume}
            hapticsEnabled={hapticsEnabled}
            graphicsQuality={graphicsQuality}
            language={language}
            playerId={profile.id}
            onToggleMusic={() => updateProfile((p) => ({ ...p, musicEnabled: !(p.musicEnabled ?? true) }))}
            onChangeMusicVolume={(val) => {
              sound.setMusicVolume(val);
              setMusicVolume(val);
            }}
            onToggleSound={() => updateProfile((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
            onChangeSfxVolume={(val) => {
              sound.setSfxVolume(val);
              setSfxVolume(val);
            }}
            onToggleHaptics={() => {
              const next = !hapticsEnabled;
              haptics.setEnabled(next);
              setHapticsEnabled(next);
              if (next) void haptics.light();
            }}
            onChangeGraphicsQuality={(q) => {
              saveGraphicsQuality(q);
              setGraphicsQuality(q);
              sound.playClick();
            }}
            onSelectLanguage={(lang) => {
              setLanguage(lang);
              saveLanguage(lang);
              sound.playClick();
            }}
            onRateGame={() => {
              sound.playClick();
              setSettingsModalOpen(false);
              setReviewModalOpen(true);
            }}
            onResetProgress={() => {
              clearAllSavedProgress();
              const fresh = loadProfile();
              setProfile(fresh.profile);
              setSettingsModalOpen(false);
              setScreen('home');
              showToast(t(language, 'settings_reset_done'), 'success');
            }}
            onToast={showToast}
            onClose={() => setSettingsModalOpen(false)}
          />
        )}

        </Suspense>

        {reviewModalOpen && (
          <Suspense fallback={<ModalLoadingFallback />}>
            <ReviewPromptModal onClose={() => setReviewModalOpen(false)} />
          </Suspense>
        )}

        {exitConfirmOpen && (
          <div className="modal-backdrop" onClick={() => setExitConfirmOpen(false)}>
            <div className="modal-card modal-enter" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header-row">
                <span className="font-display" style={{ fontSize: 18, fontWeight: 700 }}>
                  Uygulamadan Çık
                </span>
                <button
                  type="button"
                  className="modal-inline-close"
                  onClick={() => setExitConfirmOpen(false)}
                  aria-label="Kapat"
                >
                  <CloseCrossIcon size={18} />
                </button>
              </div>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--ink-mid)', lineHeight: 1.45 }}>
                {t(language, 'exit_confirm_msg')}
              </p>
              <div className="modal-actions" style={{ display: 'flex', gap: 10, width: '100%' }}>
                <button
                  type="button"
                  className="btn-game btn-slate"
                  style={{ flex: 1, minHeight: 46 }}
                  onClick={() => setExitConfirmOpen(false)}
                >
                  {t(language, 'common_continue')}
                </button>
                <button
                  type="button"
                  className="btn-game btn-danger"
                  style={{ flex: 1, minHeight: 46 }}
                  onClick={async () => {
                    setExitConfirmOpen(false);
                    if (Capacitor.isNativePlatform()) {
                      try {
                        const { App: CapApp } = await import('@capacitor/app');
                        await CapApp.exitApp();
                      } catch {
                        // Ignore if plugin unavailable
                      }
                    } else {
                      window.history.back();
                    }
                  }}
                >
                  {t(language, 'common_exit')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const ModalLoadingFallback: React.FC = () => (
  <div className="modal-backdrop" role="status" aria-live="polite">
    <div
      style={{
        background: 'linear-gradient(180deg, #132554 0%, #0b1636 100%)',
        border: '1.5px solid rgba(56, 189, 248, 0.38)',
        borderRadius: 16,
        padding: '16px 24px',
        color: '#e0f2fe',
        fontSize: 14,
        fontWeight: 800,
        letterSpacing: '0.02em',
        boxShadow: '0 14px 32px rgba(8, 17, 42, 0.5)',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: '#38bdf8',
          boxShadow: '0 0 10px rgba(56, 189, 248, 0.7)',
          animation: 'vsOrbPulse 1.2s ease-in-out infinite',
          flexShrink: 0,
        }}
      />
      <span>Yükleniyor...</span>
    </div>
  </div>
);

export const App: React.FC = () => {
  if (isStylePreviewRequested()) {
    return <StylePreviewScene />;
  }
  return <MainGameApp />;
};
