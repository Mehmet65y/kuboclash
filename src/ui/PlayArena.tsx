import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Capacitor } from '@capacitor/core';
import { Settings } from 'lucide-react';
import { AppLanguage, formatNumber, t } from '../systems/i18n';
import { ANIMATION_TOKENS, getPraiseForClear, getStreakTierVisual, SPACING_TOKENS, VFX_BUDGET_TOKENS } from '../design/tokens';
import {
  applyAbilityBomb,
  applyRoyalShockRevive,
  canAnyPieceFit,
  canPlacePiece,
  countRemainingIce,
  createEmptyGrid,
  decodeMiniBoard,
  encodeMiniBoard,
  placePieceAndResolve,
  previewClear,
} from '../engine/board';
import { generateTray, rotatePiece90 } from '../engine/pieces';
import { createRng, SeededRng } from '../engine/rng';
import {
  calculateClassicTrophies,
  calculateMoveScore,
  calculateVsReward,
  COMBO_GRACE_MOVES,
  getLeagueForRating,
  getStreakMultiplier,
} from '../engine/scoring';
import { AbilityType, Coord, GRID_SIZE, GameMode, Grid, Piece, VsRewardResult, VsRoomMode } from '../engine/types';
import { sound } from '../render/audio';
import { BoardCanvas, BoardEffectEvent } from '../render/BoardCanvas';
import { fitPieceCellSize, PieceMini } from '../render/PieceMini';
import { ABILITY_CATALOG, PlayerProfile } from '../systems/economy';
import { haptics } from '../systems/haptics';
import {
  ADVENTURE_LEVELS,
  AdventureLevel,
  calculateAdventureStars,
  getAdventureLevel,
} from '../systems/levels';
import { multiplayer } from '../systems/multiplayer';
import { shareOrDownloadScoreCard } from '../systems/shareScoreCard';
import { LiveEventSpec } from '../systems/liveEvents';
import { getBlockSkinById, getThemeById } from '../systems/themes';
import { matchOpponentForRating, VS_RESCUE_SCORE_PENALTY, VsBotRunner, VsOpponentProfile } from '../systems/vsBot';
import {
  getMmrOptionById,
  getVsEmoteById,
  getVsTierById,
  VS_EMOTES,
  VsEmoteId,
  VsMatchConfig,
} from '../systems/vsModes';
import { GameButton, RankTagPill, StudioModalHeader } from './components/StudioUI';
import {
  AbilityIconArt,
  ArrowBackIcon,
  CloseCrossIcon,
  CrownArt,
  CrownTierIcon,
  EmoteBubbleToggleIcon,
  FilmRewardIcon,
  FlameStreakIcon,
  HandGuideIcon,
  LeagueShieldArt,
  MusicNoteIcon,
  PauseBarsIcon,
  PlayArrowIcon,
  RefreshTrayIcon,
  ShareNodesIcon,
  ShieldProtectIcon,
  SoundOffIcon,
  SoundOnIcon,
  SparkleMagicIcon,
  StarRatingIcon,
  SwordsArt,
  TimerClockIcon,
  TrophyArt,
  VibrateIcon,
  VsEmoteArt,
} from './GameIcons';

interface PlayArenaProps {
  mode: GameMode;
  levelId?: number;
  vsConfig?: VsMatchConfig;
  /** When set, runs a live playable Test-Drive of a locked theme without recording leaderboard scores */
  trialThemeId?: string | null;
  liveEvent?: LiveEventSpec | null;
  profile: PlayerProfile;
  language?: AppLanguage;
  onOpenSettings?: () => void;
  onBack: () => void;
  onToggleSound?: () => void;
  onToggleMusic?: () => void;
  onUnlockTrialTheme?: (themeId: string) => void;
  onConsumeAbility: (type: AbilityType) => boolean;
  remainingAds?: number;
  onSpendTrophiesForRevive?: (cost: number) => boolean;
  onWatchReviveAd?: () => Promise<boolean>;
  onBuyAbility?: (ability: AbilityType) => void;
  onWatchAbilityAd?: (ability: AbilityType) => Promise<boolean>;
  onQuickBuyAbilityPack?: () => Promise<boolean | void> | boolean | void;
  billingBusy?: boolean;
  onClassicFinish: (score: number, earnedTrophies: number) => void;
  onAdventureWin: (levelId: number, rewardTrophies: number, stars: 1 | 2 | 3) => void;
  onVsFinish: (
    reward: VsRewardResult,
    meta: { targetScore: number; maxSpeedMultiplier: number; remainingSeconds: number; totalSeconds: number }
  ) => void;
  onSessionProgress?: (ev: {
    mode: 'classic' | 'adventure' | 'vs';
    score: number;
    linesCleared: number;
    maxStreak: number;
    won?: boolean;
  }) => void;
  onCompleteTutorial?: () => void;
  onEarnBonusTrophies?: (amount: number, reason: string) => void;
  onShowToast?: (msg: string) => void;
  onNextLevel?: (nextLevelId: number) => void;
}

interface DragState {
  pointerId: number;
  source: 'tray' | 'hold';
  trayIndex: number;
  piece: Piece;
  pointerX: number;
  pointerY: number;
  isTouch: boolean;
}

/**
 * Computes touch drag lift offset (~1.7x board cell size, minimum 62px)
 * so the dragged piece stays clearly visible above the player's finger.
 */
function getTouchLiftOffsetPx(cellSize: number): number {
  return Math.round(Math.max(SPACING_TOKENS.touchLiftOffsetPx, cellSize * 1.7));
}

export const PlayArena: React.FC<PlayArenaProps> = ({
  mode,
  levelId = 1,
  vsConfig,
  trialThemeId = null,
  liveEvent = null,
  profile,
  language = 'en',
  onOpenSettings,
  onBack,
  onToggleSound,
  onToggleMusic,
  onUnlockTrialTheme,
  onConsumeAbility,
  remainingAds = 0,
  onSpendTrophiesForRevive,
  onWatchReviveAd,
  onBuyAbility,
  onWatchAbilityAd,
  onQuickBuyAbilityPack,
  billingBusy = false,
  onClassicFinish,
  onAdventureWin,
  onVsFinish,
  onSessionProgress,
  onCompleteTutorial,
  onEarnBonusTrophies,
  onShowToast,
  onNextLevel,
}) => {
  const activeVsTier = vsConfig?.tier ?? getVsTierById('standard_1500');
  const activeMmrFilter = vsConfig?.mmrFilter ?? getMmrOptionById('same_league');
  const vsTotalSeconds = activeVsTier.durationSeconds;
  const vsTargetScore = activeVsTier.targetScore;
  const isTrialMode = Boolean(trialThemeId);

  const level: AdventureLevel | null = mode === 'adventure' ? getAdventureLevel(levelId) : null;
  const theme = getThemeById(
    trialThemeId ?? (mode === 'adventure' && level ? level.themeId : profile.activeTheme)
  );
  const skin = getBlockSkinById(profile.activeBlockSkin);

  const boardRef = useRef<HTMLCanvasElement | null>(null);
  const boardWrapRef = useRef<HTMLDivElement | null>(null);
  const traySlotsRef = useRef<HTMLDivElement | null>(null);
  const holdSlotRef = useRef<HTMLDivElement | null>(null);
  const [traySlotInnerBox, setTraySlotInnerBox] = useState<{ w: number; h: number }>({ w: 68, h: 68 });
  const [holdSlotInnerBox, setHoldSlotInnerBox] = useState<{ w: number; h: number }>({ w: 48, h: 46 });
  const rngRef = useRef<SeededRng>(createRng(Date.now()));
  const effectSeqRef = useRef(0);

  const [grid, setGrid] = useState<Grid>(() => createEmptyGrid());
  const [tray, setTray] = useState<Array<Piece | null>>([null, null, null]);
  const [holdPiece, setHoldPiece] = useState<Piece | null>(null);
  const [score, setScore] = useState(0);
  const [displayScore, setDisplayScore] = useState(0);
  const displayScoreRef = useRef(0);
  const [scoreTickActive, setScoreTickActive] = useState(false);
  const scoreTickTimerRef = useRef<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [restockAbility, setRestockAbility] = useState<AbilityType | null>(null);
  const [restockAdBusy, setRestockAdBusy] = useState(false);
  const [streakGraceUsed, setStreakGraceUsed] = useState(0);
  const [phaseBanner, setPhaseBanner] = useState<{
    id: number;
    phase: number;
    name: string;
    tag: string;
    color: string;
  } | null>(null);
  const phaseTimerRef = useRef<number | null>(null);
  const [lastMoveGain, setLastMoveGain] = useState<{
    id: number;
    points: number;
    multiplier: number;
    streak: number;
  } | null>(null);
  const gainTimerRef = useRef<number | null>(null);
  const [linesTotal, setLinesTotal] = useState(0);
  const [iceBrokenTotal, setIceBrokenTotal] = useState(0);
  const [movesUsed, setMovesUsed] = useState(0);
  const [goldFeverTurns, setGoldFeverTurns] = useState(0);
  const [eventRemaining, setEventRemaining] = useState<number>(() => liveEvent?.durationSeconds ?? 0);
  const eventRemainingRef = useRef(eventRemaining);
  eventRemainingRef.current = eventRemaining;
  const eventEndTimeMsRef = useRef<number | null>(null);
  const [tutorialStep, setTutorialStep] = useState<0 | 1 | 2>(() =>
    mode === 'classic' && !trialThemeId && !profile.tutorialCompleted ? 1 : 0
  );
  const [shareBusy, setShareBusy] = useState(false);

  const [drag, setDrag] = useState<DragState | null>(null);
  const [hoverCoord, setHoverCoord] = useState<Coord | null>(null);
  const [effectEvent, setEffectEvent] = useState<BoardEffectEvent | null>(null);
  const [vfxResetSignal, setVfxResetSignal] = useState(0);

  const [activeAbility, setActiveAbility] = useState<'rotate' | 'hold' | 'bomb' | null>(null);
  const [bombHoverCoord, setBombHoverCoord] = useState<Coord | null>(null);

  // VS Mode state
  const [vsStage, setVsStage] = useState<'matching' | 'playing' | 'finished'>(
    mode === 'vs' ? 'matching' : 'playing'
  );
  const [vsOpponent, setVsOpponent] = useState<VsOpponentProfile | null>(null);
  const [vsRemaining, setVsRemaining] = useState<number>(vsTotalSeconds);
  const [oppScore, setOppScore] = useState<number>(0);
  const [oppGrid, setOppGrid] = useState<Grid>(() => createEmptyGrid());
  const [oppStuck, setOppStuck] = useState(false);
  const botRef = useRef<VsBotRunner | null>(null);
  const [isLiveHumanMatch, setIsLiveHumanMatch] = useState<boolean>(false);
  const isLiveHumanRef = useRef(false);
  isLiveHumanRef.current = isLiveHumanMatch;
  const [vsResult, setVsResult] = useState<VsRewardResult | null>(null);
  const [vsLeaveConfirmOpen, setVsLeaveConfirmOpen] = useState(false);
  const [vsRescuesLeft, setVsRescuesLeft] = useState(1);
  const [vsEliminated, setVsEliminated] = useState(false);
  const [vsRescueBanner, setVsRescueBanner] = useState<string | null>(null);
  const liveMatchIdRef = useRef<string | null>(vsConfig?.liveMatch?.matchId ?? null);
  const [emotesMuted, setEmotesMuted] = useState<boolean>(false);
  const emotesMutedRef = useRef(false);
  emotesMutedRef.current = emotesMuted;
  const [emoteCooldown, setEmoteCooldown] = useState<boolean>(false);
  const emoteCooldownTimerRef = useRef<number | null>(null);
  const [selfEmoteBubble, setSelfEmoteBubble] = useState<{ id: number; emoteId: VsEmoteId } | null>(null);
  const [oppEmoteBubble, setOppEmoteBubble] = useState<{ id: number; emoteId: VsEmoteId } | null>(null);
  const selfEmoteTimerRef = useRef<number | null>(null);
  const oppEmoteTimerRef = useRef<number | null>(null);
  const oppEmoteReplyTimerRef = useRef<number | null>(null);
  const [oppRadarAlert, setOppRadarAlert] = useState<{
    id: number;
    label: string;
    kind: 'combo' | 'rescue' | 'danger';
  } | null>(null);
  const oppRadarTimerRef = useRef<number | null>(null);
  const oppDangerAlertedRef = useRef(false);
  const [rematchState, setRematchState] = useState<'idle' | 'waiting' | 'offered' | 'declined'>('idle');
  const [rematchFromName, setRematchFromName] = useState<string>('Rakip');
  const [rematchMessage, setRematchMessage] = useState<string | null>(null);
  const rematchBotTimerRef = useRef<number | null>(null);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [hapticsEnabled, setHapticsEnabled] = useState(() => haptics.enabled);
  const [trayBatchSeq, setTrayBatchSeq] = useState(1);
  const [classicRevivesLeft, setClassicRevivesLeft] = useState(1);
  const [classicRevivePrompt, setClassicRevivePrompt] = useState(false);
  const [reviveBusy, setReviveBusy] = useState(false);
  const [recordLivePassed, setRecordLivePassed] = useState(false);
  const [recordBannerVisible, setRecordBannerVisible] = useState(false);
  const recordCelebratedRef = useRef(false);
  const recordTimerRef = useRef<number | null>(null);

  const [endState, setEndState] = useState<
    | null
    | { kind: 'classic_over'; earnedTrophies: number; isNewRecord: boolean }
    | { kind: 'adventure_win'; earnedTrophies: number; stars: 1 | 2 | 3 }
    | { kind: 'adventure_lose'; outOfMoves?: boolean }
  >(null);

  const scoreRef = useRef(score);
  scoreRef.current = score;
  const linesTotalRef = useRef(0);
  const maxStreakRef = useRef(0);
  const sessionReportedRef = useRef(false);
  const oppScoreRef = useRef(oppScore);
  oppScoreRef.current = oppScore;
  const vsRemainingRef = useRef(vsRemaining);
  vsRemainingRef.current = vsRemaining;
  const vsEndTimeMsRef = useRef<number | null>(null);
  const vsTimeoutSentRef = useRef(false);
  const vsRescuesLeftRef = useRef(vsRescuesLeft);
  vsRescuesLeftRef.current = vsRescuesLeft;
  const vsRatingRef = useRef(profile.vsRating);
  vsRatingRef.current = profile.vsRating;
  const previousBestRef = useRef(profile.bestClassicScore);
  const vsFinishedRef = useRef(false);
  const initialRoomMode: VsRoomMode =
    vsConfig?.roomMode ?? (vsConfig?.roomCode ? 'public_room' : 'ranked');
  const [activeRoomMode, setActiveRoomMode] = useState<VsRoomMode>(initialRoomMode);
  const activeRoomModeRef = useRef<VsRoomMode>(initialRoomMode);
  const vsBotRoomRef = useRef<boolean>(Boolean(vsConfig?.forcedOpponentName && !vsConfig?.liveMatch));

  useEffect(() => {
    const updateSlotBoxes = () => {
      const firstSlot = traySlotsRef.current?.querySelector('.tray-slot') as HTMLElement | null;
      if (firstSlot) {
        // Reserve 16px margin for border + inner padding + idle breathe scale(1.028)
        setTraySlotInnerBox({
          w: Math.max(46, firstSlot.clientWidth - 16),
          h: Math.max(46, firstSlot.clientHeight - 16),
        });
      }
      const holdEl = holdSlotRef.current;
      if (holdEl) {
        setHoldSlotInnerBox({
          w: Math.max(38, holdEl.clientWidth - 16),
          h: Math.max(36, holdEl.clientHeight - 30),
        });
      }
    };
    updateSlotBoxes();
    let throttleTimer: number | null = null;
    const scheduleUpdate = () => {
      if (throttleTimer !== null) return;
      throttleTimer = window.setTimeout(() => {
        throttleTimer = null;
        updateSlotBoxes();
      }, 60);
    };
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', scheduleUpdate);
      return () => {
        if (throttleTimer !== null) window.clearTimeout(throttleTimer);
        window.removeEventListener('resize', scheduleUpdate);
      };
    }
    const ro = new ResizeObserver(scheduleUpdate);
    if (traySlotsRef.current) ro.observe(traySlotsRef.current);
    if (holdSlotRef.current) ro.observe(holdSlotRef.current);
    return () => {
      if (throttleTimer !== null) window.clearTimeout(throttleTimer);
      ro.disconnect();
    };
  }, [mode]);

  // Dynamic board size calculation inside available flex height/width (360x640 -> 430x932, zero scroll)
  useEffect(() => {
    const wrapEl = boardWrapRef.current;
    if (!wrapEl) return;
    let lastSize = 0;
    let throttleTimer: number | null = null;

    const applyBoardSize = () => {
      const w = wrapEl.clientWidth;
      const h = wrapEl.clientHeight;
      if (w <= 0 || h <= 0) return;
      const maxCap = mode === 'vs' ? 372 : 408;
      const availableSize = Math.floor(Math.min(w - 16, h - 6));
      const minSize = Math.max(0, Math.min(240, availableSize));
      const nextSize = Math.max(minSize, Math.min(availableSize, maxCap));
      if (nextSize !== lastSize) {
        lastSize = nextSize;
        wrapEl.style.setProperty('--arena-board-size', `${nextSize}px`);
      }
    };

    applyBoardSize();
    const scheduleResize = () => {
      if (throttleTimer !== null) return;
      throttleTimer = window.setTimeout(() => {
        throttleTimer = null;
        applyBoardSize();
      }, 60);
    };

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', scheduleResize);
      return () => {
        if (throttleTimer !== null) window.clearTimeout(throttleTimer);
        window.removeEventListener('resize', scheduleResize);
      };
    }

    const ro = new ResizeObserver(scheduleResize);
    ro.observe(wrapEl);
    return () => {
      if (throttleTimer !== null) window.clearTimeout(throttleTimer);
      ro.disconnect();
    };
  }, [mode, vsStage]);

  useEffect(() => {
    if (!vsRescueBanner) return;
    const t = window.setTimeout(() => setVsRescueBanner(null), 2600);
    return () => clearTimeout(t);
  }, [vsRescueBanner]);

  const showOppEmote = useCallback((emoteId: VsEmoteId) => {
    if (emotesMutedRef.current) return;
    if (oppEmoteTimerRef.current) window.clearTimeout(oppEmoteTimerRef.current);
    setOppEmoteBubble({ id: Date.now() + Math.random(), emoteId });
    sound.playClick();
    oppEmoteTimerRef.current = window.setTimeout(() => setOppEmoteBubble(null), 2200);
  }, []);

  const triggerRadarAlert = useCallback((label: string, kind: 'combo' | 'rescue' | 'danger') => {
    if (oppRadarTimerRef.current) window.clearTimeout(oppRadarTimerRef.current);
    setOppRadarAlert({ id: Date.now() + Math.random(), label, kind });
    oppRadarTimerRef.current = window.setTimeout(() => setOppRadarAlert(null), 1500);
  }, []);

  const initSession = useCallback(
    (options: boolean | { rematchSameOpponent?: VsOpponentProfile } = false) => {
      const forceFreshQueue = options === true;
      const rematchOpp = typeof options === 'object' ? options.rematchSameOpponent : undefined;
      vsFinishedRef.current = false;
      vsEndTimeMsRef.current = null;
      vsTimeoutSentRef.current = false;
      sessionReportedRef.current = false;
      linesTotalRef.current = 0;
      maxStreakRef.current = 0;
      vsRescuesLeftRef.current = 1;
      oppDangerAlertedRef.current = false;
      previousBestRef.current = profile.bestClassicScore;
      if (oppEmoteReplyTimerRef.current) {
        window.clearTimeout(oppEmoteReplyTimerRef.current);
        oppEmoteReplyTimerRef.current = null;
      }
      setVsRescuesLeft(1);
      setVsEliminated(false);
      setVsRescueBanner(null);
      setSelfEmoteBubble(null);
      setOppEmoteBubble(null);
      setOppRadarAlert(null);
      setRematchState('idle');
      setRematchMessage(null);
      setPauseOpen(false);
      setClassicRevivesLeft(1);
      setClassicRevivePrompt(false);
      setReviveBusy(false);
      setRecordLivePassed(false);
      setRecordBannerVisible(false);
      recordCelebratedRef.current = false;
      setTrayBatchSeq((n) => n + 1);
      setEffectEvent(null);
      setVfxResetSignal((n) => n + 1);
      setEndState(null);
      setVsResult(null);
      setActiveAbility(null);
      setHoldPiece(null);
      setScore(0);
      setStreak(0);
      setStreakGraceUsed(0);
      setPhaseBanner(null);
      setLastMoveGain(null);
      setLinesTotal(0);
      setIceBrokenTotal(0);
      setMovesUsed(0);
      setGoldFeverTurns(0);
      const initialEventDuration = liveEvent?.durationSeconds ?? 0;
      eventRemainingRef.current = initialEventDuration;
      eventEndTimeMsRef.current = initialEventDuration > 0 ? Date.now() + initialEventDuration * 1000 : null;
      setEventRemaining(initialEventDuration);
      setDrag(null);
      setHoverCoord(null);

      if (mode === 'vs') {
        const live = forceFreshQueue || rematchOpp ? undefined : vsConfig?.liveMatch;
        liveMatchIdRef.current = live ? live.matchId : null;
        const resolvedRoomMode: VsRoomMode = forceFreshQueue
          ? 'ranked'
          : rematchOpp
            ? activeRoomModeRef.current
            : (vsConfig?.roomMode ?? (vsConfig?.roomCode ? 'public_room' : 'ranked'));
        activeRoomModeRef.current = resolvedRoomMode;
        setActiveRoomMode(resolvedRoomMode);
        vsBotRoomRef.current = Boolean(
          rematchOpp || (!forceFreshQueue && vsConfig?.forcedOpponentName && !live)
        );
        const seed = live
          ? live.seed
          : (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;

        const opp: VsOpponentProfile = live
          ? {
              name: live.opponentName,
              countryFlag: live.opponentCountry === 'TR' ? 'TR' : 'GLB',
              rating: live.opponentRating,
              leagueBadge: getLeagueForRating(live.opponentRating).badge,
              equippedCrown: live.opponentCrown,
              moveIntervalMs: 0,
            }
          : rematchOpp ??
            matchOpponentForRating(vsRatingRef.current, {
              mmrFilter: activeMmrFilter,
              forcedName: forceFreshQueue ? undefined : vsConfig?.forcedOpponentName,
              forcedRating: forceFreshQueue ? undefined : vsConfig?.forcedOpponentRating,
            });

        setIsLiveHumanMatch(Boolean(live));
        setVsOpponent(opp);
        setVsRemaining(vsTotalSeconds);
        setOppScore(0);
        setOppStuck(false);

        const initialGrid = createEmptyGrid();
        const playerRng = createRng(seed);
        rngRef.current = playerRng;
        const firstTray = generateTray(initialGrid, playerRng, { strictSeeded: true, allowSpecials: false });

        if (live) {
          botRef.current = null;
          setOppGrid(createEmptyGrid());
        } else {
          botRef.current = new VsBotRunner(seed);
          setOppGrid(botRef.current.grid);
        }
        setGrid(initialGrid);
        setTray(firstTray);
        setVsStage('matching');
        return;
      }

      const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
      const rng = createRng(seed);
      rngRef.current = rng;
      const initialGrid = level ? level.buildInitialGrid() : createEmptyGrid();
      const firstTray = generateTray(initialGrid, rng, {
        allowSpecials: liveEvent ? true : level ? level.allowSpecials : false,
        specialChance: liveEvent ? liveEvent.specialChance : 0.16,
        bombBias: liveEvent?.bombBias,
      });
      setGrid(initialGrid);
      setTray(firstTray);
      setVsStage('playing');
    },
    [mode, level, activeMmrFilter, vsConfig, vsTotalSeconds, liveEvent, profile.bestClassicScore]
  );

  // Run only once per PlayArena mount (App.tsx keys PlayArena by mode/level/room)
  // so finishing a VS match and updating profile.vsRating NEVER auto-restarts a new match!
  const didMountInitRef = useRef(false);
  useEffect(() => {
    if (didMountInitRef.current) return;
    didMountInitRef.current = true;
    initSession(false);
  }, [initSession]);

  useEffect(() => {
    if (mode !== 'vs' || vsStage !== 'matching') return;

    if (isLiveHumanRef.current || vsBotRoomRef.current || !multiplayer.connected) {
      const t = setTimeout(() => {
        sound.playWin();
        setVsStage('playing');
      }, 850);
      return () => clearTimeout(t);
    }

    // Try live WebSocket matchmaking for 3.5s, then fall back to deterministic-seed bot
    let matchedLive = false;
    multiplayer.joinQueue(activeVsTier.id, activeMmrFilter.id);

    const unsub = multiplayer.subscribe((ev) => {
      if (ev.type === 'vs:match_found' && !matchedLive) {
        matchedLive = true;
        liveMatchIdRef.current = ev.matchId;
        setIsLiveHumanMatch(true);
        botRef.current = null;
        setVsOpponent({
          name: ev.opponent.username,
          countryFlag: ev.opponent.country === 'TR' ? 'TR' : 'GLB',
          rating: ev.opponent.vsRating,
          leagueBadge: getLeagueForRating(ev.opponent.vsRating).badge,
          equippedCrown: ev.opponent.equippedCrown,
          moveIntervalMs: 0,
        });
        const initialGrid = createEmptyGrid();
        const playerRng = createRng(ev.seed);
        rngRef.current = playerRng;
        const firstTray = generateTray(initialGrid, playerRng, { strictSeeded: true, allowSpecials: false });
        setGrid(initialGrid);
        setTray(firstTray);
        setOppGrid(createEmptyGrid());
        sound.playWin();
        setVsStage('playing');
      }
    });

    const fallbackTimer = setTimeout(() => {
      if (!matchedLive) {
        multiplayer.leaveQueue();
        sound.playWin();
        setVsStage('playing');
      }
    }, 3500);

    return () => {
      clearTimeout(fallbackTimer);
      unsub();
      if (!matchedLive) {
        multiplayer.leaveQueue();
      }
    };
  }, [mode, vsStage, vsConfig?.liveMatch, activeVsTier.id, activeMmrFilter.id]);

  const reportSessionOnce = useCallback(
    (modeKey: 'classic' | 'adventure' | 'vs', finalScore: number, won?: boolean) => {
      if (isTrialMode || sessionReportedRef.current) return;
      sessionReportedRef.current = true;
      onSessionProgress?.({
        mode: modeKey,
        score: finalScore,
        linesCleared: linesTotalRef.current,
        maxStreak: maxStreakRef.current,
        won,
      });
    },
    [isTrialMode, onSessionProgress]
  );

  const finishVsMatch = useCallback(
    (won: boolean, draw: boolean, remainingOverride?: number) => {
      if (vsFinishedRef.current) return;
      vsFinishedRef.current = true;
      setVsStage('finished');
      const rem = remainingOverride ?? vsRemainingRef.current;
      const reward = calculateVsReward({
        won,
        draw,
        playerScore: scoreRef.current,
        targetScore: vsTargetScore,
        remainingSeconds: rem,
        totalSeconds: vsTotalSeconds,
        baseWinTrophies: activeVsTier.baseWinTrophies,
        maxConsolationTrophies: activeVsTier.maxConsolationTrophies,
        maxSpeedMultiplier: activeVsTier.maxSpeedMultiplier,
        challengeBonusMultiplier: activeMmrFilter.bonusMultiplier,
        mmrWinBase: activeVsTier.mmrWinBase,
        mmrLoss: activeVsTier.mmrLoss,
        currentRating: profile.vsRating,
        lossStreak: profile.vsLossStreak ?? 0,
        isPrivateRoom: activeRoomModeRef.current === 'private_room',
        roomMode: activeRoomModeRef.current,
      });
      setVsResult(reward);
      if (won) sound.playWin();
      else sound.playLose();
      reportSessionOnce('vs', scoreRef.current, won);
      onVsFinish(reward, {
        targetScore: vsTargetScore,
        maxSpeedMultiplier: activeVsTier.maxSpeedMultiplier,
        remainingSeconds: rem,
        totalSeconds: vsTotalSeconds,
      });
    },
    [onVsFinish, reportSessionOnce, vsTargetScore, vsTotalSeconds, activeVsTier, activeMmrFilter, profile.vsRating, profile.vsLossStreak]
  );

  useEffect(() => {
    if (mode !== 'vs' || vsStage !== 'playing' || !vsOpponent) return;

    if (vsEndTimeMsRef.current === null) {
      vsEndTimeMsRef.current = Date.now() + vsRemainingRef.current * 1000;
    }

    const syncVsRemaining = () => {
      if (vsFinishedRef.current || vsEndTimeMsRef.current === null) return;
      const nextRem = Math.max(0, Math.ceil((vsEndTimeMsRef.current - Date.now()) / 1000));
      setVsRemaining(nextRem);
      if (nextRem <= 0) {
        setDrag(null);
        setHoverCoord(null);
        if (isLiveHumanRef.current) {
          if (!vsTimeoutSentRef.current) {
            vsTimeoutSentRef.current = true;
            multiplayer.sendFinish(scoreRef.current, false);
          }
        } else {
          const pScore = scoreRef.current;
          const oScore = oppScoreRef.current;
          if (pScore > oScore) finishVsMatch(true, false, 0);
          else if (pScore < oScore) finishVsMatch(false, false, 0);
          else finishVsMatch(false, true, 0);
        }
      }
    };

    const timerId = window.setInterval(syncVsRemaining, 500);
    const onVisibility = () => {
      if (!document.hidden) {
        syncVsRemaining();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    if (isLiveHumanMatch) {
      const unsub = multiplayer.subscribe((ev) => {
        if (ev.type === 'vs:opponent_progress') {
          const prevOpp = oppScoreRef.current;
          setOppScore(ev.score);
          setOppStuck(ev.eliminated);
          if (ev.board) {
            const decoded = decodeMiniBoard(ev.board);
            if (decoded) setOppGrid(decoded);
          }
          if (ev.rescued) {
            triggerRadarAlert('KURTARMA!', 'rescue');
          } else if ((ev.linesCleared ?? 0) >= 2 || ev.score - prevOpp >= 120) {
            triggerRadarAlert('KOMBO!', 'combo');
          } else if (ev.score >= vsTargetScore * 0.8 && !oppDangerAlertedRef.current) {
            oppDangerAlertedRef.current = true;
            triggerRadarAlert('SON DÜZLÜK!', 'danger');
          }
        } else if (ev.type === 'vs:opponent_emote') {
          showOppEmote(ev.emoteId);
        } else if (ev.type === 'vs:result' && !vsFinishedRef.current) {
          vsFinishedRef.current = true;
          liveMatchIdRef.current = ev.matchId;
          setOppScore(ev.opponentScore);
          setVsStage('finished');
          setVsResult(ev.reward);
          if (ev.reward.won) sound.playWin();
          else sound.playLose();
          reportSessionOnce('vs', scoreRef.current, ev.reward.won);
          onVsFinish(ev.reward, {
            targetScore: vsTargetScore,
            maxSpeedMultiplier: activeVsTier.maxSpeedMultiplier,
            remainingSeconds: vsRemainingRef.current,
            totalSeconds: vsTotalSeconds,
          });
        }
      });
      return () => {
        clearInterval(timerId);
        document.removeEventListener('visibilitychange', onVisibility);
        unsub();
      };
    }

    const botInterval = window.setInterval(() => {
      if (!botRef.current || vsFinishedRef.current) return;
      const prevOpp = oppScoreRef.current;
      const stepRes = botRef.current.step();
      setOppScore(stepRes.score);
      setOppGrid(stepRes.grid);
      setOppStuck(stepRes.stuck);
      if (stepRes.rescued) {
        triggerRadarAlert('KURTARMA!', 'rescue');
      } else if (stepRes.linesCleared >= 2 || stepRes.score - prevOpp >= 120) {
        triggerRadarAlert('KOMBO!', 'combo');
        if (Math.random() < 0.42) {
          showOppEmote('fire');
        }
      } else if (stepRes.score >= vsTargetScore * 0.8 && !oppDangerAlertedRef.current) {
        oppDangerAlertedRef.current = true;
        triggerRadarAlert('SON DÜZLÜK!', 'danger');
      }
      if (stepRes.score >= vsTargetScore) {
        finishVsMatch(false, false, vsRemainingRef.current);
      }
    }, vsOpponent.moveIntervalMs);

    return () => {
      clearInterval(timerId);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(botInterval);
    };
  }, [
    mode,
    vsStage,
    vsOpponent,
    finishVsMatch,
    vsTargetScore,
    isLiveHumanMatch,
    onVsFinish,
    activeVsTier.maxSpeedMultiplier,
    vsTotalSeconds,
    showOppEmote,
    triggerRadarAlert,
  ]);

  useEffect(() => {
    if (mode !== 'vs' || vsStage !== 'finished' || !isLiveHumanMatch) return;
    const unsub = multiplayer.subscribe((ev) => {
      if (ev.type === 'vs:rematch_offered' && (!liveMatchIdRef.current || ev.matchId === liveMatchIdRef.current)) {
        setRematchFromName(ev.fromName);
        setRematchState('offered');
        sound.playClick();
      } else if (ev.type === 'vs:rematch_declined' && (!liveMatchIdRef.current || ev.matchId === liveMatchIdRef.current)) {
        setRematchState('declined');
        setRematchMessage(ev.message);
      }
    });
    return () => unsub();
  }, [mode, vsStage, isLiveHumanMatch]);

  useEffect(() => {
    return () => {
      if (emoteCooldownTimerRef.current) window.clearTimeout(emoteCooldownTimerRef.current);
      if (selfEmoteTimerRef.current) window.clearTimeout(selfEmoteTimerRef.current);
      if (oppEmoteTimerRef.current) window.clearTimeout(oppEmoteTimerRef.current);
      if (oppEmoteReplyTimerRef.current) window.clearTimeout(oppEmoteReplyTimerRef.current);
      if (oppRadarTimerRef.current) window.clearTimeout(oppRadarTimerRef.current);
      if (rematchBotTimerRef.current) window.clearTimeout(rematchBotTimerRef.current);
      if (phaseTimerRef.current) window.clearTimeout(phaseTimerRef.current);
      if (gainTimerRef.current) window.clearTimeout(gainTimerRef.current);
      if (recordTimerRef.current) window.clearTimeout(recordTimerRef.current);
      if (scoreTickTimerRef.current) window.clearTimeout(scoreTickTimerRef.current);
    };
  }, []);

  const handleSendEmote = useCallback(
    (emoteId: VsEmoteId) => {
      if (emoteCooldown || vsStage !== 'playing') return;
      setEmoteCooldown(true);
      if (emoteCooldownTimerRef.current) window.clearTimeout(emoteCooldownTimerRef.current);
      emoteCooldownTimerRef.current = window.setTimeout(() => setEmoteCooldown(false), 2000);

      if (selfEmoteTimerRef.current) window.clearTimeout(selfEmoteTimerRef.current);
      setSelfEmoteBubble({ id: Date.now() + Math.random(), emoteId });
      selfEmoteTimerRef.current = window.setTimeout(() => setSelfEmoteBubble(null), 2200);

      sound.playClick();
      void haptics.light();

      if (isLiveHumanRef.current) {
        multiplayer.sendEmote(emoteId);
      } else if (!emotesMutedRef.current) {
        if (emoteId === 'gg') {
          if (oppEmoteReplyTimerRef.current) window.clearTimeout(oppEmoteReplyTimerRef.current);
          oppEmoteReplyTimerRef.current = window.setTimeout(() => showOppEmote('gg'), 620);
        } else if (Math.random() < 0.36) {
          if (oppEmoteReplyTimerRef.current) window.clearTimeout(oppEmoteReplyTimerRef.current);
          oppEmoteReplyTimerRef.current = window.setTimeout(
            () => showOppEmote(emoteId === 'fire' ? 'applause' : 'fire'),
            740
          );
        }
      }
    },
    [emoteCooldown, vsStage, showOppEmote]
  );

  const handleRequestRematch = useCallback(() => {
    if (!vsOpponent || rematchState === 'waiting' || rematchState === 'declined') return;
    sound.playClick();
    void haptics.medium();

    if (isLiveHumanRef.current) {
      if (!liveMatchIdRef.current) {
        setRematchState('declined');
        setRematchMessage('Rövanş oturumu bulunamadı.');
        return;
      }
      setRematchState('waiting');
      multiplayer.requestRematch(liveMatchIdRef.current);
      return;
    }

    setRematchState('waiting');
    if (rematchBotTimerRef.current) window.clearTimeout(rematchBotTimerRef.current);
    rematchBotTimerRef.current = window.setTimeout(() => {
      const nextBotRating = Math.max(
        50,
        vsOpponent.rating + (vsResult?.won ? -10 : 12)
      );
      const nextOpponent: VsOpponentProfile = {
        ...vsOpponent,
        rating: nextBotRating,
        leagueBadge: getLeagueForRating(nextBotRating).badge,
      };
      initSession({ rematchSameOpponent: nextOpponent });
    }, 560);
  }, [vsOpponent, rematchState, vsResult, initSession]);

  const getDropCoord = useCallback((piece: Piece, clientX: number, clientY: number, isTouch: boolean): Coord | null => {
    const canvas = boardRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const pad = SPACING_TOKENS.boardPaddingPx;
    const cellSize = (rect.width - pad * 2) / GRID_SIZE;
    if (cellSize <= 0 || !Number.isFinite(cellSize)) return null;
    const liftY = isTouch ? getTouchLiftOffsetPx(cellSize) : 0;

    const piecePxW = piece.width * cellSize;
    const piecePxH = piece.height * cellSize;
    const topLeftX = clientX - piecePxW / 2;
    const topLeftY = clientY - liftY - piecePxH / 2;

    const col = Math.round((topLeftX - (rect.left + pad)) / cellSize);
    const row = Math.round((topLeftY - (rect.top + pad)) / cellSize);

    if (!Number.isInteger(row) || !Number.isInteger(col)) return null;
    if (row < -1 || col < -1 || row > GRID_SIZE || col > GRID_SIZE) return null;
    return { r: row, c: col };
  }, []);

  const clearPreview = useMemo(() => {
    if (!drag || !hoverCoord) return null;
    return previewClear(grid, drag.piece, hoverCoord.r, hoverCoord.c);
  }, [drag, hoverCoord, grid]);

  const checkAdventureVictory = useCallback(
    (newScore: number, newLines: number, newIceBroken: number, nextGrid: Grid, usedMoves: number): boolean => {
      if (mode !== 'adventure' || !level) return false;
      const scoreMet = newScore >= level.targetScore;
      const linesMet = newLines >= level.targetLines;
      const iceMet =
        level.targetIceBreak === 0 ||
        newIceBroken >= level.targetIceBreak ||
        countRemainingIce(nextGrid) === 0;
      if (scoreMet && linesMet && iceMet) {
        const stars = calculateAdventureStars(level, newScore, usedMoves);
        const bonus = stars === 3 ? 10 : stars === 2 ? 4 : 0;
        const totalReward = level.rewardTrophies + bonus;
        sound.playWin();
        setEndState({ kind: 'adventure_win', earnedTrophies: totalReward, stars });
        reportSessionOnce('adventure', newScore, true);
        onAdventureWin(level.id, level.rewardTrophies, stars);
        return true;
      }
      return false;
    },
    [mode, level, onAdventureWin, reportSessionOnce]
  );

  const handleDeadlockGameOver = useCallback(
    (currentScore: number) => {
      if (isTrialMode) {
        sound.playLose();
        initSession();
        return;
      }
      if (mode === 'classic') {
        if (classicRevivesLeft > 0) {
          sound.playClick();
          setClassicRevivePrompt(true);
        } else {
          sound.playLose();
          effectSeqRef.current += 1;
          setEffectEvent({
            id: effectSeqRef.current,
            clearedCoords: [],
            bombExplosions: [],
            prismChains: [],
            shake: true,
            gameOver: true,
          });
          const earnedTrophies = calculateClassicTrophies(currentScore);
          const isNewRecord = currentScore > previousBestRef.current && currentScore > 0;
          setEndState({ kind: 'classic_over', earnedTrophies, isNewRecord });
          reportSessionOnce('classic', currentScore);
          onClassicFinish(currentScore, earnedTrophies);
        }
      } else {
        sound.playLose();
        effectSeqRef.current += 1;
        setEffectEvent({
          id: effectSeqRef.current,
          clearedCoords: [],
          bombExplosions: [],
          prismChains: [],
          shake: true,
          gameOver: true,
        });
        reportSessionOnce('adventure', currentScore, false);
        setEndState({ kind: 'adventure_lose' });
      }
    },
    [isTrialMode, initSession, mode, classicRevivesLeft, reportSessionOnce, onClassicFinish]
  );

  const commitPlacement = useCallback(
    (piece: Piece, source: 'tray' | 'hold', trayIndex: number, coord: Coord) => {
      if (!canPlacePiece(grid, piece, coord.r, coord.c)) return false;

      const resolved = placePieceAndResolve(grid, piece, coord.r, coord.c, rngRef.current);
      const linesCleared = resolved.clearedRows.length + resolved.clearedCols.length;
      const isCrossClear = resolved.clearedRows.length > 0 && resolved.clearedCols.length > 0;
      const prevPhase = getStreakTierVisual(streak).tier;
      const breakdown = calculateMoveScore({
        placedCells: resolved.placedCells,
        linesCleared,
        currentStreak: streak,
        streakGraceUsed,
        bombCount: resolved.bombExplosions.length,
        prismCount: resolved.prismChains.length,
        allClear: resolved.allClear,
        isCrossClear,
      });

      const nextScore = score + breakdown.total;
      const nextLines = linesTotal + linesCleared;
      const nextIceBroken = iceBrokenTotal + resolved.iceBroken;
      const nextMoves = movesUsed + 1;
      linesTotalRef.current = nextLines;
      maxStreakRef.current = Math.max(maxStreakRef.current, breakdown.newStreak);

      setGrid(resolved.nextGrid);
      setScore(nextScore);
      setStreak(breakdown.newStreak);
      setStreakGraceUsed(breakdown.newGraceUsed);
      setLinesTotal(nextLines);
      setIceBrokenTotal(nextIceBroken);
      setMovesUsed(nextMoves);

      let nextFeverTurns = goldFeverTurns;
      if (mode !== 'vs' && !isTrialMode && breakdown.newStreak >= 4 && linesCleared > 0) {
        nextFeverTurns = 3;
        setGoldFeverTurns(3);
      }

      if (resolved.goldCubesCleared > 0 && !isTrialMode) {
        const bonusTrophies = resolved.goldCubesCleared * 2;
        onEarnBonusTrophies?.(bonusTrophies, 'Altın Ateş Küpü');
        sound.playUnlock();
      }

      if (tutorialStep === 1) {
        setTutorialStep(2);
      } else if (tutorialStep === 2 && (linesCleared > 0 || nextMoves >= 3)) {
        setTutorialStep(0);
        onCompleteTutorial?.();
      }

      const nextVisual = getStreakTierVisual(breakdown.newStreak);
      const crossedPhase = linesCleared > 0 && nextVisual.tier > prevPhase && nextVisual.tier >= 2;
      if (crossedPhase) {
        if (phaseTimerRef.current) window.clearTimeout(phaseTimerRef.current);
        setPhaseBanner({
          id: effectSeqRef.current + 1,
          phase: nextVisual.tier,
          name: nextVisual.phaseName,
          tag: nextVisual.phaseTag,
          color: nextVisual.primary,
        });
        phaseTimerRef.current = window.setTimeout(() => setPhaseBanner(null), 2400);
        sound.playStreakStep(nextVisual.tier);
      }

      if (linesCleared > 0 || resolved.bombExplosions.length > 0 || resolved.allClear || breakdown.total >= 60) {
        if (gainTimerRef.current) window.clearTimeout(gainTimerRef.current);
        setLastMoveGain({
          id: effectSeqRef.current + 1,
          points: breakdown.total,
          multiplier: breakdown.streakMultiplier,
          streak: breakdown.newStreak,
        });
        gainTimerRef.current = window.setTimeout(() => setLastMoveGain(null), 1500);
      }

      const crossedRecord =
        mode === 'classic' &&
        !isTrialMode &&
        previousBestRef.current > 0 &&
        nextScore > previousBestRef.current &&
        !recordCelebratedRef.current;

      if (crossedRecord) {
        recordCelebratedRef.current = true;
        setRecordLivePassed(true);
        setRecordBannerVisible(true);
        if (recordTimerRef.current) window.clearTimeout(recordTimerRef.current);
        recordTimerRef.current = window.setTimeout(() => setRecordBannerVisible(false), 3200);
        sound.playNewRecord();
        void haptics.heavy();
      }

      if (resolved.bombExplosions.length > 0) {
        sound.playBomb();
        void haptics.heavy();
      } else if (resolved.prismChains.length > 0) {
        sound.playPrism();
        void haptics.medium();
      } else if (linesCleared > 0) {
        sound.playClear(linesCleared, breakdown.newStreak);
        void (linesCleared > 1 || breakdown.newStreak >= 3 ? haptics.heavy() : haptics.medium());
      } else {
        sound.playPlace(skin.id);
        void haptics.light();
      }

      let floatingText: string | undefined;
      let floatingSubtitle: string | undefined;
      let floatingColor = theme.accentSecondary;
      if (resolved.goldCubesCleared > 0 && !isTrialMode) {
        floatingText = 'ALTIN KÜP!';
        floatingSubtitle = `+${resolved.goldCubesCleared * 2} KUPA • +${breakdown.total.toLocaleString('tr-TR')}`;
        floatingColor = '#fde047';
      } else if (linesCleared > 0 || resolved.bombExplosions.length > 0 || resolved.allClear) {
        const praise = getPraiseForClear(linesCleared, breakdown.newStreak, resolved.allClear);
        if (crossedPhase) {
          floatingText = `${nextVisual.phaseName}!`;
          floatingSubtitle = `SERİ ${breakdown.newStreak} • +${breakdown.total.toLocaleString('tr-TR')}`;
          floatingColor = nextVisual.secondary;
        } else if (resolved.allClear || linesCleared >= 2 || breakdown.newStreak >= 2 || isCrossClear) {
          floatingText = isCrossClear && !resolved.allClear && linesCleared === 2 ? 'ÇAPRAZ KIRILIM!' : praise.headline;
          floatingSubtitle =
            breakdown.newStreak >= 2
              ? `SERİ ${breakdown.newStreak} • +${breakdown.total.toLocaleString('tr-TR')}`
              : `+${breakdown.total.toLocaleString('tr-TR')} PUAN`;
          floatingColor = breakdown.newStreak >= 3 ? nextVisual.secondary : praise.fillBottom;
        } else if (resolved.bombExplosions.length > 0) {
          floatingText = 'BOMBA!';
          floatingSubtitle = `+${breakdown.total.toLocaleString('tr-TR')} PUAN`;
          floatingColor = '#fb923c';
        } else {
          floatingText = `+${breakdown.total}`;
          floatingColor = praise.fillBottom;
        }
      }

      effectSeqRef.current += 1;
      setEffectEvent({
        id: effectSeqRef.current,
        placedCoords: piece.cells.map((cell) => ({
          r: coord.r + cell.r,
          c: coord.c + cell.c,
        })),
        clearedCoords: resolved.clearedCoords,
        bombExplosions: resolved.bombExplosions,
        prismChains: resolved.prismChains,
        floatingText,
        floatingSubtitle,
        floatingColor,
        anchorCoord: {
          r: Math.min(7, coord.r + Math.floor(piece.height / 2)),
          c: Math.min(7, coord.c + Math.floor(piece.width / 2)),
        },
        shake:
          crossedRecord ||
          crossedPhase ||
          linesCleared >= 2 ||
          breakdown.newStreak >= 3 ||
          resolved.bombExplosions.length > 0 ||
          resolved.allClear,
        comboLevel: Math.max(linesCleared, breakdown.newStreak, resolved.allClear ? 3 : 1),
        streak: breakdown.newStreak,
        streakMultiplier: breakdown.streakMultiplier,
        isCrossClear,
        phaseShift: crossedPhase,
        recordCelebrate: crossedRecord,
      });

      let nextTray = [...tray];
      let nextHold = holdPiece;
      if (source === 'tray') {
        nextTray[trayIndex] = null;
      } else {
        nextHold = null;
        setHoldPiece(null);
      }

      if (nextTray.every((p) => p === null)) {
        const spawnGold = mode !== 'vs' && !isTrialMode && nextFeverTurns > 0;
        if (spawnGold) {
          setGoldFeverTurns(Math.max(0, nextFeverTurns - 1));
        }
        nextTray = generateTray(resolved.nextGrid, rngRef.current, {
          strictSeeded: mode === 'vs',
          allowSpecials:
            liveEvent
              ? true
              : mode === 'adventure'
                ? (level?.allowSpecials ?? true)
                : mode === 'classic' && nextScore >= 600,
          specialChance: liveEvent ? liveEvent.specialChance : mode === 'adventure' ? 0.18 : 0.12,
          bombBias: liveEvent?.bombBias,
          goldFeverActive: spawnGold,
        });
        setTrayBatchSeq((n) => n + 1);
      }
      setTray(nextTray);

      if (mode === 'vs') {
        const boardSnap = encodeMiniBoard(resolved.nextGrid);
        if (!isLiveHumanRef.current && linesCleared >= 3 && Math.random() < 0.55) {
          if (oppEmoteReplyTimerRef.current) window.clearTimeout(oppEmoteReplyTimerRef.current);
          oppEmoteReplyTimerRef.current = window.setTimeout(
            () => showOppEmote(linesCleared >= 4 ? 'sweat' : 'applause'),
            560
          );
        }
        if (nextScore >= vsTargetScore) {
          if (isLiveHumanRef.current) {
            multiplayer.sendProgress(nextScore, false, false, boardSnap, linesCleared);
          } else {
            finishVsMatch(true, false, vsRemainingRef.current);
          }
          return true;
        }

        const stuck = !canAnyPieceFit(resolved.nextGrid, nextTray);

        // 1st Deadlock: Automatic 1x Emergency Rescue (equal for both players, shared seed preserved!)
        if (stuck && vsRescuesLeftRef.current > 0) {
          vsRescuesLeftRef.current = 0;
          setVsRescuesLeft(0);
          const rescuedScore = Math.max(0, nextScore - VS_RESCUE_SCORE_PENALTY);
          const cleanGrid = createEmptyGrid();
          const rescuedTray = generateTray(cleanGrid, rngRef.current, {
            strictSeeded: true,
            allowSpecials: false,
          });
          setScore(rescuedScore);
          setStreak(0);
          setStreakGraceUsed(0);
          setGrid(cleanGrid);
          setTray(rescuedTray);
          sound.playBomb();
          haptics.heavy();
          setVsRescueBanner(`Acil Kurtarma! Tahta temizlendi (-${VS_RESCUE_SCORE_PENALTY} Puan • Son Şans)`);
          if (isLiveHumanRef.current) {
            multiplayer.sendProgress(rescuedScore, false, true, encodeMiniBoard(cleanGrid), 0);
          }
          return true;
        }

        // 2nd Deadlock: Knockout!
        if (isLiveHumanRef.current) {
          multiplayer.sendProgress(nextScore, stuck, false, boardSnap, linesCleared);
          if (stuck) {
            sound.playLose();
            haptics.heavy();
            setVsEliminated(true);
            effectSeqRef.current += 1;
            setEffectEvent({
              id: effectSeqRef.current,
              clearedCoords: [],
              bombExplosions: [],
              prismChains: [],
              shake: true,
              gameOver: true,
            });
            multiplayer.sendFinish(nextScore, true);
          }
          return true;
        }

        if (stuck) {
          const won = nextScore > oppScoreRef.current;
          const draw = nextScore === oppScoreRef.current;
          finishVsMatch(won, draw, vsRemainingRef.current);
        }
        return true;
      }

      if (checkAdventureVictory(nextScore, nextLines, nextIceBroken, resolved.nextGrid, nextMoves)) {
        return true;
      }

      if (mode === 'adventure' && level?.maxMoves && nextMoves >= level.maxMoves) {
        sound.playLose();
        effectSeqRef.current += 1;
        setEffectEvent({
          id: effectSeqRef.current,
          clearedCoords: [],
          bombExplosions: [],
          prismChains: [],
          shake: true,
          gameOver: true,
        });
        reportSessionOnce('adventure', nextScore, false);
        setEndState({ kind: 'adventure_lose', outOfMoves: true });
        return true;
      }

      const playablePieces = [...nextTray, nextHold];
      if (!canAnyPieceFit(resolved.nextGrid, playablePieces)) {
        handleDeadlockGameOver(nextScore);
      }

      return true;
    },
    [
      grid,
      streak,
      streakGraceUsed,
      score,
      linesTotal,
      iceBrokenTotal,
      movesUsed,
      goldFeverTurns,
      theme.accentSecondary,
      skin.id,
      tray,
      holdPiece,
      mode,
      isTrialMode,
      level,
      finishVsMatch,
      checkAdventureVictory,
      handleDeadlockGameOver,
      reportSessionOnce,
      tutorialStep,
      onCompleteTutorial,
      onEarnBonusTrophies,
      liveEvent,
      vsTargetScore,
      showOppEmote,
    ]
  );

  const lastSnapKeyRef = useRef<string | null>(null);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;
  const gridRef = useRef<Grid>(grid);
  gridRef.current = grid;
  const commitPlacementRef = useRef(commitPlacement);
  commitPlacementRef.current = commitPlacement;
  const isDragging = Boolean(drag);

  useEffect(() => {
    if (!isDragging) {
      lastSnapKeyRef.current = null;
      return;
    }

    const handleMove = (e: PointerEvent) => {
      const activeDrag = dragRef.current;
      if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
      if (e.cancelable) e.preventDefault();

      setDrag((prev) => (prev && prev.pointerId === e.pointerId ? { ...prev, pointerX: e.clientX, pointerY: e.clientY } : prev));
      const nextCoord = getDropCoord(activeDrag.piece, e.clientX, e.clientY, activeDrag.isTouch);
      setHoverCoord(nextCoord);

      // Subtle tactile haptic snap tick when sliding into a new valid grid slot on touch
      const key =
        nextCoord && canPlacePiece(gridRef.current, activeDrag.piece, nextCoord.r, nextCoord.c)
          ? `${nextCoord.r},${nextCoord.c}`
          : null;
      if (key && key !== lastSnapKeyRef.current) {
        void haptics.selectionTick();
      }
      lastSnapKeyRef.current = key;
    };

    const handleUp = (e: PointerEvent) => {
      const activeDrag = dragRef.current;
      if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
      if (e.type === 'pointerup') {
        const coord = getDropCoord(activeDrag.piece, e.clientX, e.clientY, activeDrag.isTouch);
        if (coord) {
          commitPlacementRef.current(activeDrag.piece, activeDrag.source, activeDrag.trayIndex, coord);
        }
      }
      setDrag(null);
      setHoverCoord(null);
    };

    const handleCancelAll = () => {
      setDrag(null);
      setHoverCoord(null);
    };

    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    window.addEventListener('lostpointercapture', handleCancelAll, true);
    window.addEventListener('blur', handleCancelAll);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      window.removeEventListener('lostpointercapture', handleCancelAll, true);
      window.removeEventListener('blur', handleCancelAll);
    };
  }, [isDragging, getDropCoord]);

  const handleTrayPointerDown = (e: React.PointerEvent, idx: number) => {
    sound.unlock();
    if (dragRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const piece = tray[idx];
    if (!piece || endState || vsStage !== 'playing') return;

    if (activeAbility === 'rotate') {
      if (onConsumeAbility('rotate')) {
        sound.playClick();
        const nextTray = tray.map((p, i) => (i === idx && p ? rotatePiece90(p) : p));
        setTray(nextTray);
        if (!canAnyPieceFit(grid, [...nextTray, holdPiece])) {
          handleDeadlockGameOver(score);
        }
      }
      setActiveAbility(null);
      return;
    }

    if (activeAbility === 'hold') {
      if (onConsumeAbility('hold')) {
        sound.playClick();
        const previousHold = holdPiece;
        setHoldPiece(piece);
        let nextTray = tray.map((p, i) => (i === idx ? previousHold : p));
        if (nextTray.every((p) => p === null)) {
          const spawnGold = mode !== 'vs' && !isTrialMode && goldFeverTurns > 0;
          if (spawnGold) {
            setGoldFeverTurns(Math.max(0, goldFeverTurns - 1));
          }
          nextTray = generateTray(grid, rngRef.current, {
            allowSpecials:
              liveEvent
                ? true
                : mode === 'adventure'
                  ? (level?.allowSpecials ?? true)
                  : score >= 600,
            specialChance: liveEvent ? liveEvent.specialChance : mode === 'adventure' ? 0.18 : 0.12,
            bombBias: liveEvent?.bombBias,
            goldFeverActive: spawnGold,
          });
          setTrayBatchSeq((s) => s + 1);
        }
        setTray(nextTray);
        if (!canAnyPieceFit(grid, [...nextTray, piece])) {
          handleDeadlockGameOver(score);
        }
      }
      setActiveAbility(null);
      return;
    }

    if (activeAbility === 'bomb') {
      setActiveAbility(null);
    }

    e.preventDefault();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic event
    }
    sound.playPick(skin.id);
    void haptics.light();
    const isTouch = e.pointerType === 'touch';
    setDrag({
      pointerId: e.pointerId,
      source: 'tray',
      trayIndex: idx,
      piece,
      pointerX: e.clientX,
      pointerY: e.clientY,
      isTouch,
    });
    setHoverCoord(getDropCoord(piece, e.clientX, e.clientY, isTouch));
  };

  const handleHoldPointerDown = (e: React.PointerEvent) => {
    sound.unlock();
    if (dragRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!holdPiece || endState || vsStage !== 'playing') return;
    if (activeAbility === 'rotate') {
      if (onConsumeAbility('rotate')) {
        sound.playClick();
        const nextHold = holdPiece ? rotatePiece90(holdPiece) : null;
        setHoldPiece(nextHold);
        if (!canAnyPieceFit(grid, [...tray, nextHold])) {
          handleDeadlockGameOver(score);
        }
      }
      setActiveAbility(null);
      return;
    }
    e.preventDefault();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic event
    }
    sound.playPick(skin.id);
    void haptics.light();
    const isTouch = e.pointerType === 'touch';
    setDrag({
      pointerId: e.pointerId,
      source: 'hold',
      trayIndex: -1,
      piece: holdPiece,
      pointerX: e.clientX,
      pointerY: e.clientY,
      isTouch,
    });
    setHoverCoord(getDropCoord(holdPiece, e.clientX, e.clientY, isTouch));
  };

  const handleAbilityClick = (type: AbilityType) => {
    if (mode === 'vs' || endState) return;
    if (profile.abilities[type] <= 0) return;

    if (type === 'reroll') {
      if (onConsumeAbility('reroll')) {
        sound.playClick();
        const spawnGold = !isTrialMode && goldFeverTurns > 0;
        if (spawnGold) {
          setGoldFeverTurns(Math.max(0, goldFeverTurns - 1));
        }
        const nextTray = generateTray(grid, rngRef.current, {
          allowSpecials:
            liveEvent
              ? true
              : mode === 'adventure'
                ? (level?.allowSpecials ?? true)
                : score >= 600,
          specialChance: liveEvent ? liveEvent.specialChance : mode === 'adventure' ? 0.18 : 0.12,
          bombBias: liveEvent?.bombBias,
          goldFeverActive: spawnGold,
        });
        setTray(nextTray);
        setTrayBatchSeq((s) => s + 1);
        setActiveAbility(null);
        if (!canAnyPieceFit(grid, [...nextTray, holdPiece])) {
          handleDeadlockGameOver(score);
        }
      }
      return;
    }

    sound.playClick();
    setActiveAbility((prev) => (prev === type ? null : type));
    setBombHoverCoord(null);
  };

  const handleBombCellClick = (coord: Coord) => {
    if (activeAbility !== 'bomb') return;
    if (!onConsumeAbility('bomb')) {
      setActiveAbility(null);
      return;
    }
    const res = applyAbilityBomb(grid, coord.r, coord.c);
    setGrid(res.nextGrid);
    const nextIce = iceBrokenTotal + res.iceBroken;
    setIceBrokenTotal(nextIce);
    sound.playBomb();
    void haptics.heavy();
    effectSeqRef.current += 1;
    setEffectEvent({
      id: effectSeqRef.current,
      clearedCoords: res.clearedCoords,
      bombExplosions: [coord],
      prismChains: [],
      floatingText: 'BOMBA!',
      floatingSubtitle: res.clearedCoords.length > 0 ? `${res.clearedCoords.length} KÜP` : undefined,
      floatingColor: '#fb923c',
      anchorCoord: coord,
      shake: true,
    });
    setActiveAbility(null);
    setBombHoverCoord(null);
    checkAdventureVictory(score, linesTotal, nextIce, res.nextGrid, movesUsed);
  };

  const boardCellEstimate = useMemo(() => {
    const w = boardRef.current?.clientWidth || 360;
    return Math.max(28, Math.round((w - SPACING_TOKENS.boardPaddingPx * 2) / GRID_SIZE));
  }, [drag]);

  const handleHeaderBack = useCallback(() => {
    if (mode === 'vs' && vsStage === 'playing') {
      sound.playClick();
      setVsLeaveConfirmOpen(true);
      return;
    }
    if (mode !== 'vs' && !endState) {
      sound.playClick();
      setPauseOpen((prev) => !prev);
      return;
    }
    onBack();
  }, [mode, vsStage, endState, onBack]);

  // Android hardware back button listener while inside PlayArena
  useEffect(() => {
    const onHwBack = () => handleHeaderBack();
    window.addEventListener('kuboclash:hardware-back', onHwBack);
    return () => window.removeEventListener('kuboclash:hardware-back', onHwBack);
  }, [handleHeaderBack]);

  // Auto-pause & cancel active drag when app/tab goes to background
  useEffect(() => {
    const handleBackground = () => {
      setDrag(null);
      setHoverCoord(null);
      if (mode !== 'vs' && !endState && !classicRevivePrompt) {
        setPauseOpen(true);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        handleBackground();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let appHandle: { remove: () => Promise<void> } | null = null;
    let cancelled = false;
    if (Capacitor.isNativePlatform()) {
      void import('@capacitor/app')
        .then(async ({ App }) => {
          const handle = await App.addListener('appStateChange', ({ isActive }) => {
            if (!isActive) {
              handleBackground();
            }
          });
          if (cancelled) {
            void handle.remove();
          } else {
            appHandle = handle;
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (appHandle) {
        void appHandle.remove();
      }
    };
  }, [mode, endState, classicRevivePrompt]);

  // Smooth easeOutCubic score roll-up (240-320ms) + scoreTick vertical pulse class trigger
  useEffect(() => {
    const startVal = displayScoreRef.current;
    if (startVal === score) return;
    if (score === 0) {
      displayScoreRef.current = 0;
      setDisplayScore(0);
      setScoreTickActive(false);
      return;
    }

    const delta = Math.abs(score - startVal);
    const duration = delta >= 220 ? 320 : ANIMATION_TOKENS.scoreTick.durationMs;
    const startTime = performance.now();
    let rafId = 0;

    setScoreTickActive(false);
    const tickPulseId = window.requestAnimationFrame(() => {
      setScoreTickActive(true);
    });
    if (scoreTickTimerRef.current) window.clearTimeout(scoreTickTimerRef.current);
    scoreTickTimerRef.current = window.setTimeout(() => {
      setScoreTickActive(false);
    }, ANIMATION_TOKENS.scoreTick.durationMs);

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const nextVal = Math.round(startVal + (score - startVal) * eased);
      displayScoreRef.current = nextVal;
      setDisplayScore(nextVal);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        displayScoreRef.current = score;
        setDisplayScore(score);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.cancelAnimationFrame(tickPulseId);
    };
  }, [score]);

  useEffect(() => {
    return () => {
      if (scoreTickTimerRef.current) window.clearTimeout(scoreTickTimerRef.current);
    };
  }, []);

  const trialOwned = trialThemeId ? profile.unlockedThemes.includes(trialThemeId) : false;
  const activePhase = getStreakTierVisual(streak);
  const graceTotal = COMBO_GRACE_MOVES + 1;
  const graceRemaining = streak > 0 ? Math.max(1, graceTotal - streakGraceUsed) : 0;
  const phaseSpan = Math.max(1, activePhase.nextThreshold - activePhase.prevThreshold);
  const phaseProgress =
    streak <= 0
      ? 0
      : Math.min(100, Math.round(((streak - activePhase.prevThreshold) / phaseSpan) * 100));

  const CLASSIC_REVIVE_COST = 25;

  const executeClassicRevive = () => {
    const revive = applyRoyalShockRevive(grid);
    const nextTray = generateTray(revive.nextGrid, rngRef.current, {
      strictSeeded: false,
      allowSpecials: score >= 600,
      specialChance: 0.12,
    });
    setGrid(revive.nextGrid);
    setTray(nextTray);
    setTrayBatchSeq((n) => n + 1);
    setClassicRevivesLeft(0);
    setClassicRevivePrompt(false);
    sound.playReviveShock();
    void haptics.heavy();
    effectSeqRef.current += 1;
    setEffectEvent({
      id: effectSeqRef.current,
      clearedCoords: revive.clearedCoords,
      bombExplosions: [{ r: 3, c: 3 }],
      prismChains: [],
      floatingText: 'ŞOK KURTARMA!',
      floatingSubtitle: 'MERKEZ TEMİZLENDİ',
      floatingColor: '#facc15',
      anchorCoord: { r: 3, c: 3 },
      shake: true,
      comboLevel: Math.max(3, streak),
      streak,
      streakMultiplier: getStreakMultiplier(streak),
      recordCelebrate: false,
    });
  };

  const declineClassicRevive = () => {
    setClassicRevivePrompt(false);
    setClassicRevivesLeft(0);
    sound.playLose();
    effectSeqRef.current += 1;
    setEffectEvent({
      id: effectSeqRef.current,
      clearedCoords: [],
      bombExplosions: [],
      prismChains: [],
      shake: true,
      gameOver: true,
    });
    const earnedTrophies = calculateClassicTrophies(score);
    const isNewRecord = score > previousBestRef.current && score > 0;
    setEndState({ kind: 'classic_over', earnedTrophies, isNewRecord });
    reportSessionOnce('classic', score);
    onClassicFinish(score, earnedTrophies);
  };

  useEffect(() => {
    if (!liveEvent?.durationSeconds || mode !== 'classic' || pauseOpen || endState || classicRevivePrompt) {
      return;
    }
    let finished = false;
    const endTimeMs = Date.now() + eventRemainingRef.current * 1000;
    eventEndTimeMsRef.current = endTimeMs;

    const syncEventRemaining = () => {
      if (finished) return;
      const nextRem = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
      setEventRemaining(nextRem);
      if (nextRem <= 0) {
        finished = true;
        setDrag(null);
        setHoverCoord(null);
        sound.playWin();
        const earnedTrophies = calculateClassicTrophies(scoreRef.current);
        const isNewRecord = scoreRef.current > previousBestRef.current && scoreRef.current > 0;
        setEndState({ kind: 'classic_over', earnedTrophies, isNewRecord });
        reportSessionOnce('classic', scoreRef.current);
        onClassicFinish(scoreRef.current, earnedTrophies);
      }
    };

    const id = window.setInterval(syncEventRemaining, 500);
    const onVisibility = () => {
      if (!document.hidden) {
        syncEventRemaining();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [liveEvent, mode, pauseOpen, endState, classicRevivePrompt, onClassicFinish, reportSessionOnce]);

  return (
    <div className={`play-arena-root ${mode === 'vs' ? 'mode-vs' : ''} arena-phase-${activePhase.tier}`}>
      {/* Streak Phase World-Shift Atmosphere ("başka bi yere geçiş" efekti) */}
      <div className={`arena-phase-atmosphere phase-${activePhase.tier}`} aria-hidden="true" />

      {/* Live New Record Crown Celebration Banner */}
      {recordBannerVisible && (
        <div className="phase-shift-banner record-live-banner">
          <CrownArt size={18} color="#facc15" />
          <strong className="phase-shift-title">REKOR KIRILDI!</strong>
        </div>
      )}

      {/* Cinematic Non-Blocking Phase Transition Banner */}
      {phaseBanner && !recordBannerVisible && (
        <div
          key={phaseBanner.id}
          className="phase-shift-banner"
          style={{ borderColor: phaseBanner.color }}
        >
          <span className="phase-shift-tag" style={{ background: phaseBanner.color }}>
            {phaseBanner.tag}
          </span>
          <strong className="phase-shift-title">{phaseBanner.name}!</strong>
        </div>
      )}

      {/* Theme Test-Drive Live Banner */}
      {isTrialMode && trialThemeId && (
        <div className="trial-banner">
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#fde047', textTransform: 'uppercase' }}>
              Canlı Tema Denemesi
            </div>
            <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>
              {theme.name}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {!trialOwned && !theme.exclusiveReward && onUnlockTrialTheme && (
              <button
                className="btn-game btn-gold"
                style={{ padding: '6px 11px', fontSize: 12 }}
                disabled={profile.trophies < theme.price}
                onClick={() => onUnlockTrialTheme(trialThemeId)}
              >
                <TrophyArt size={13} /> {theme.price} Al
              </button>
            )}
            <button
              className="btn-game btn-slate"
              style={{ padding: '6px 10px', fontSize: 12 }}
              onClick={onBack}
            >
              Mağazaya Dön
            </button>
          </div>
        </div>
      )}

      {/* Game Header */}
      <div className="game-header">
        <button className="circle-btn" onClick={handleHeaderBack} aria-label="Geri">
          <ArrowBackIcon size={20} />
        </button>

        <div className="score-stack">
          <div className="score-box">
            <div className="score-label">
              {isTrialMode
                ? 'DENEME SKORU'
                : mode === 'vs'
                  ? t(language, 'hud_score')
                  : mode === 'adventure'
                    ? t(language, 'pause_level_label', level?.id ?? 1)
                    : t(language, 'hud_score')}
            </div>
            <div className={`score-value tabular-nums ${scoreTickActive ? 'is-ticking' : ''}`}>
              {formatNumber(language, displayScore)}
            </div>
          </div>

          {mode === 'classic' && !isTrialMode && (
            <div className={`score-box ${recordLivePassed ? 'record-live-gold' : ''}`}>
              <div className="score-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                {recordLivePassed && <CrownTierIcon size={12} color="#facc15" />}
                {t(language, 'hud_record')}
              </div>
              <div
                className={`score-value score-value-record tabular-nums ${recordLivePassed && scoreTickActive ? 'is-ticking' : ''}`}
                style={{ color: recordLivePassed ? '#fef08a' : '#fde047' }}
              >
                {formatNumber(language, Math.max(profile.bestClassicScore, displayScore))}
              </div>
            </div>
          )}

          {streak >= 2 && (
            <div key={streak} className={`combo-chip ${getStreakTierVisual(streak).hudClass}`}>
              <span>SERİ {streak}</span>
              <span className="combo-mult-tag tabular-nums">×{getStreakMultiplier(streak)}</span>
            </div>
          )}
        </div>

        <div style={{ width: 44, display: 'flex', justifyContent: 'flex-end' }}>
          {mode !== 'vs' && (
            <button
              className="circle-btn"
              onClick={() => {
                sound.playClick();
                setPauseOpen(true);
              }}
              title={t(language, 'hud_pause')}
              aria-label={t(language, 'hud_pause')}
            >
              <PauseBarsIcon size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Live Event Banner */}
      {liveEvent && mode === 'classic' && (
        <div className="goal-strip tabular-nums" style={{ marginBottom: 4 }}>
          <span className="goal-pill" style={{ background: liveEvent.accent, color: '#451a03' }}>
            {liveEvent.title}
          </span>
          <span className={`goal-pill ${score >= liveEvent.milestoneScore ? 'met' : ''}`}>
            Hedef {Math.min(score, liveEvent.milestoneScore)}/{liveEvent.milestoneScore}
          </span>
          {liveEvent.durationSeconds && (
            <span className={`goal-pill ${eventRemaining <= 12 ? 'warn' : ''}`}>
              {eventRemaining}sn
            </span>
          )}
        </div>
      )}

      {/* Adventure Goals */}
      {mode === 'adventure' && level && (
        <div className="goal-strip tabular-nums">
          <span className={`goal-pill ${score >= level.targetScore ? 'met' : ''}`}>
            Skor {score}/{level.targetScore}
          </span>
          <span className={`goal-pill ${linesTotal >= level.targetLines ? 'met' : ''}`}>
            Satır {linesTotal}/{level.targetLines}
          </span>
          {level.targetIceBreak > 0 && (
            <span className={`goal-pill ${iceBrokenTotal >= level.targetIceBreak ? 'met' : ''}`}>
              Buz {iceBrokenTotal}/{level.targetIceBreak}
            </span>
          )}
          {level.maxMoves && (
            <span className={`goal-pill ${level.maxMoves - movesUsed <= 3 ? 'warn' : ''}`}>
              Hamle {Math.max(0, level.maxMoves - movesUsed)}
            </span>
          )}
        </div>
      )}

      {/* Arcade 1v1 VS HUD */}
      {mode === 'vs' && vsOpponent && (
        <div className="vs-hud">
          <div className="vs-top-row">
            <span className="vs-fair-pill">
              <ShieldProtectIcon size={14} />
              {activeRoomMode === 'private_room'
                ? 'Gizli Oda'
                : activeRoomMode === 'public_room'
                  ? 'Açık Oda'
                  : 'Adil Deste'}
            </span>
            <span className="vs-target-pill">
              Hedef {vsTargetScore.toLocaleString('tr-TR')}
            </span>
            {(vsEliminated || vsRescuesLeft === 0) && (
              <span className={`vs-rescue-pill ${vsEliminated ? 'ko' : 'used'}`}>
                {vsEliminated ? 'Nakavt' : 'Son Şans'}
              </span>
            )}
            <div className={`vs-timer-badge ${vsRemaining > 25 ? 'safe' : ''}`}>
              <TimerClockIcon size={14} />
              {vsRemaining}sn
            </div>
          </div>

          {vsRescueBanner && (
            <div className="vs-rescue-banner">{vsRescueBanner}</div>
          )}

          {vsEliminated && vsStage === 'playing' && (
            <div className="vs-knockout-banner">
              <strong>Hamle Kalmadı (Nakavt!)</strong> — Skorun ({score.toLocaleString('tr-TR')}) kilitlendi. Rakibin süresi izleniyor...
            </div>
          )}

          {(() => {
            const selfLeague = getLeagueForRating(profile.vsRating);
            const oppLeague = getLeagueForRating(vsOpponent.rating);
            const oppInDanger = oppScore >= vsTargetScore * 0.8 && !oppStuck;
            return (
              <div className="vs-bars">
                <div className="vs-player-col">
                  {selfEmoteBubble && (
                    <div key={selfEmoteBubble.id} className="vs-emote-bubble self">
                      <VsEmoteArt emoteId={selfEmoteBubble.emoteId} size={15} />
                      <span>{getVsEmoteById(selfEmoteBubble.emoteId).label}</span>
                    </div>
                  )}
                  <div className="vs-player-rank-row">
                    <LeagueShieldArt size={15} color={selfLeague.color} tierId={selfLeague.id} />
                    <RankTagPill league={selfLeague} crownId={profile.equippedCrown} compact />
                  </div>
                  <div className="vs-player-meta">
                    <span className="vs-player-name-ellipsis">{profile.username}</span>
                    <span className="vs-player-score tabular-nums" style={{ color: '#7dd3fc', flexShrink: 0 }}>
                      {displayScore.toLocaleString('tr-TR')}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, (score / vsTargetScore) * 100)}%`,
                        background: 'linear-gradient(90deg, #38bdf8, #4ade80)',
                      }}
                    />
                  </div>
                </div>

                <div className="mini-board-wrap">
                  <div
                    className={`mini-board ${oppRadarAlert?.kind === 'combo' ? 'combo-flash' : ''} ${oppInDanger ? 'danger-zone' : ''}`}
                    title={`${vsOpponent.name} canlı tahtası`}
                  >
                    {oppGrid.flatMap((row, r) =>
                      row.map((cell, c) => (
                        <div
                          key={`${r}-${c}`}
                          className="mini-cell"
                          style={
                            cell.filled
                              ? { background: skin.palette[cell.colorIndex % skin.palette.length] }
                              : undefined
                          }
                        />
                      ))
                    )}
                  </div>
                  {oppRadarAlert && (
                    <span key={oppRadarAlert.id} className={`mini-radar-alert kind-${oppRadarAlert.kind}`}>
                      {oppRadarAlert.label}
                    </span>
                  )}
                </div>

                <div className="vs-player-col">
                  {oppEmoteBubble && (
                    <div key={oppEmoteBubble.id} className="vs-emote-bubble opp">
                      <VsEmoteArt emoteId={oppEmoteBubble.emoteId} size={15} />
                      <span>{getVsEmoteById(oppEmoteBubble.emoteId).label}</span>
                    </div>
                  )}
                  <div className="vs-player-rank-row is-right">
                    <RankTagPill league={oppLeague} crownId={vsOpponent.equippedCrown} compact />
                    <LeagueShieldArt size={15} color={oppLeague.color} tierId={oppLeague.id} />
                  </div>
                  <div className="vs-player-meta">
                    <span className="vs-player-name-ellipsis">{vsOpponent.name}</span>
                    <span className="vs-player-score tabular-nums" style={{ color: '#fda4af', flexShrink: 0 }}>
                      {oppStuck ? 'ELENDİ' : oppScore.toLocaleString('tr-TR')}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, (oppScore / vsTargetScore) * 100)}%`,
                        background: 'linear-gradient(90deg, #fb923c, #ef4444)',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Compact Combo Tier & 3-Move Shield Bar */}
      {streak >= 1 && (
        <div className={`streak-meter-strip phase-${activePhase.tier}`}>
          <div className="streak-meter-left">
            <FlameStreakIcon size={15} color={activePhase.primary} />
            <span className="streak-phase-name">{activePhase.phaseName}</span>
          </div>

          <div className="streak-gauge-track">
            <div
              className="streak-gauge-fill"
              style={{
                width: `${Math.max(14, phaseProgress)}%`,
                background: `linear-gradient(90deg, ${activePhase.primary}, ${activePhase.secondary})`,
              }}
            />
          </div>

          <div
            className={`streak-shield-pill ${graceRemaining === 1 ? 'warn' : ''}`}
            title="Seri bozulmadan önce kalan hamle koruma hakkı"
          >
            <ShieldProtectIcon size={12} color={graceRemaining === 1 ? '#FB923C' : '#4ADE80'} />
            <span className="tabular-nums">{graceRemaining}/3</span>
          </div>
          {goldFeverTurns > 0 && mode !== 'vs' && !isTrialMode && (
            <span className="gold-fever-badge" title="Altın Ateş aktif: tepside kupa veren Altın Küp çıkar!">
              ALTIN ATEŞ
            </span>
          )}
        </div>
      )}

      {/* Active ability guidance */}
      {activeAbility && (
        <div className="ability-hint">
          <span>
            {activeAbility === 'rotate' && 'Döndürmek istediğin parçaya dokun'}
            {activeAbility === 'hold' && 'Yedeğe almak istediğin parçaya dokun'}
            {activeAbility === 'bomb' && 'Tahtada patlatılacak 3×3 merkeze dokun'}
          </span>
          <button
            className="btn-game btn-slate"
            style={{ padding: '4px 10px', fontSize: 11 }}
            onClick={() => setActiveAbility(null)}
          >
            İptal
          </button>
        </div>
      )}

      {/* First-Time Interactive 2-Step Onboarding Coach */}
      {tutorialStep > 0 && !endState && !pauseOpen && (
        <div className="tutorial-coach-strip" role="status">
          <div className="tutorial-coach-text">
            <span className="tutorial-step-pill">{tutorialStep}/2</span>
            <span>
              {tutorialStep === 1
                ? 'Alttaki bir parçayı sürükleyip 8×8 tahtaya bırak!'
                : 'Tam satır/sütun sil! 3 hamlelik Seri Kalkanı kombonu korur.'}
            </span>
          </div>
          <button
            type="button"
            className="btn-game btn-slate tutorial-dismiss-btn"
            onClick={() => {
              sound.playClick();
              setTutorialStep(0);
              onCompleteTutorial?.();
            }}
          >
            {tutorialStep === 1 ? 'Geç' : 'Tamam'}
          </button>
        </div>
      )}

      {/* 8x8 Canvas Board */}
      <div className="board-wrap" ref={boardWrapRef}>
        {tutorialStep === 1 && !drag && !endState && (
          <div className="tutorial-floating-hand" aria-hidden="true">
            <HandGuideIcon size={34} />
          </div>
        )}
        {lastMoveGain && (
          <div key={lastMoveGain.id} className="score-delta-pill">
            +{lastMoveGain.points.toLocaleString('tr-TR')} Puan
            {lastMoveGain.multiplier > 1 ? ` • ×${lastMoveGain.multiplier}` : ''}
          </div>
        )}
        <BoardCanvas
          grid={grid}
          theme={theme}
          skin={skin}
          hoverPiece={drag?.piece ?? null}
          hoverCoord={hoverCoord}
          clearPreview={clearPreview}
          bombTargetMode={activeAbility === 'bomb'}
          bombHoverCoord={bombHoverCoord}
          effectEvent={effectEvent}
          vfxResetSignal={vfxResetSignal}
          activeStreak={streak}
          boardRef={boardRef}
          onBombCellClick={handleBombCellClick}
          onBombHoverChange={setBombHoverCoord}
        />
      </div>

      {/* 3-Piece Tray + Hold Slot */}
      <div className="tray-section">
        <div className="tray-slots" ref={traySlotsRef}>
          {tray.map((piece, idx) => {
            const isBeingDragged = drag?.source === 'tray' && drag.trayIndex === idx;
            const selectable = (activeAbility === 'rotate' || activeAbility === 'hold') && Boolean(piece);
            const trayCellSize = piece
              ? fitPieceCellSize(piece, traySlotInnerBox.w, traySlotInnerBox.h, 19, 9)
              : 19;
            return (
              <div
                key={`${trayBatchSeq}-${piece?.id ?? `empty-${idx}`}`}
                className={`tray-slot ${!piece ? 'empty' : 'tray-piece-enter'} ${selectable ? 'selectable' : ''}`}
                style={{ animationDelay: `${idx * 60}ms` }}
                onPointerDown={(e) => handleTrayPointerDown(e, idx)}
              >
                {piece && !isBeingDragged && (
                  <div className="tray-piece-idle">
                    <PieceMini piece={piece} skin={skin} cellSize={trayCellSize} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {mode !== 'vs' && (
          <div className="hold-slot" ref={holdSlotRef} onPointerDown={handleHoldPointerDown} title="Yedek Yuva">
            <span className="hold-label">YEDEK</span>
            {holdPiece && drag?.source !== 'hold' ? (
              <div className="tray-piece-idle">
                <PieceMini
                  piece={holdPiece}
                  skin={skin}
                  cellSize={fitPieceCellSize(holdPiece, holdSlotInnerBox.w, holdSlotInnerBox.h, 14, 7)}
                />
              </div>
            ) : (
              <AbilityIconArt type="hold" size={24} />
            )}
          </div>
        )}
      </div>

      {/* Sculpted Vector Ability Bar (Classic & Adventure) */}
      {mode !== 'vs' && (
        <div className="ability-bar">
          {(
            [
              { id: 'rotate', label: t(language, 'ability_rotate') },
              { id: 'hold', label: t(language, 'ability_hold') },
              { id: 'reroll', label: t(language, 'ability_reroll') },
              { id: 'bomb', label: t(language, 'ability_bomb') },
            ] as const
          ).map((ab) => {
            const count = profile.abilities[ab.id];
            return (
              <button
                key={ab.id}
                className={`ability-btn ${activeAbility === ab.id ? 'active' : ''}`}
                onClick={() => {
                  if (count <= 0) {
                    sound.playClick();
                    setRestockAbility(ab.id);
                    return;
                  }
                  handleAbilityClick(ab.id);
                }}
              >
                {count > 0 ? (
                  <span className="ability-count tabular-nums">{count}</span>
                ) : (
                  <span className="ability-plus-badge" aria-label="Stok al">+</span>
                )}
                <AbilityIconArt type={ab.id} size={24} />
                <span className="ability-label">{ab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 1v1 VS Quick-Emote & Mute Bar */}
      {mode === 'vs' && vsStage === 'playing' && (
        <div className="vs-emote-bar" role="group" aria-label="Canlı İfadeler">
          {VS_EMOTES.map((emote) => (
            <button
              key={emote.id}
              type="button"
              className="vs-emote-btn"
              disabled={emoteCooldown}
              title={emote.label}
              onClick={() => handleSendEmote(emote.id)}
            >
              <VsEmoteArt emoteId={emote.id} size={20} />
              <span>{emote.shortLabel}</span>
            </button>
          ))}
          <button
            type="button"
            className={`vs-emote-mute-btn ${emotesMuted ? 'muted' : ''}`}
            title={emotesMuted ? 'Rakip ifadelerini aç' : 'Rakip ifadelerini sustur'}
            aria-label={emotesMuted ? 'Rakip ifadelerini aç' : 'Rakip ifadelerini sustur'}
            onClick={() => {
              sound.playClick();
              setEmotesMuted((m) => {
                const next = !m;
                if (next) setOppEmoteBubble(null);
                return next;
              });
            }}
          >
            <EmoteBubbleToggleIcon muted={emotesMuted} size={19} />
          </button>
        </div>
      )}

      {/* Floating Dragged Piece (Portal to body so arena-stage transform never shifts fixed coords) */}
      {drag && (() => {
        const halfW = (drag.piece.width * boardCellEstimate * VFX_BUDGET_TOKENS.dragScaleMultiplier) / 2;
        const vw = typeof window !== 'undefined' ? window.innerWidth : 440;
        const clampedX = Math.max(halfW + 6, Math.min(vw - halfW - 6, drag.pointerX));
        const dragY = drag.pointerY - (drag.isTouch ? getTouchLiftOffsetPx(boardCellEstimate) : 0);
        const overlay = (
          <div
            className="drag-overlay lifted"
            style={{
              left: 0,
              top: 0,
              transform: `translate3d(${clampedX}px, ${dragY}px, 0) translate(-50%, -50%) scale(${VFX_BUDGET_TOKENS.dragScaleMultiplier})`,
            }}
          >
            <PieceMini piece={drag.piece} skin={skin} cellSize={boardCellEstimate} />
          </div>
        );
        return typeof document !== 'undefined' ? createPortal(overlay, document.body) : overlay;
      })()}

      {/* Pause & Settings Modal (Classic / Adventure / Trial) */}
      {pauseOpen && mode !== 'vs' && !endState && (
        <div className="modal-backdrop" onClick={() => setPauseOpen(false)}>
          <div className="modal-card modal-enter" onClick={(e) => e.stopPropagation()}>
            <StudioModalHeader
              title={
                <>
                  <PauseBarsIcon size={18} /> {t(language, 'pause_title')}
                </>
              }
              onClose={() => setPauseOpen(false)}
            />

            <div className="modal-stats">
              <div className="modal-stat-box">
                <div className="score-label">{t(language, 'pause_current_score')}</div>
                <div className="font-display tabular-nums" style={{ fontSize: 22, marginTop: 2, color: '#1d4ed8' }}>
                  {formatNumber(language, score)}
                </div>
              </div>
              <div className="modal-stat-box">
                <div className="score-label">
                  {mode === 'adventure' ? t(language, 'pause_level_label', level?.id ?? 1) : t(language, 'hud_record')}
                </div>
                <div className="font-display tabular-nums" style={{ fontSize: 22, marginTop: 2, color: '#b45309' }}>
                  {mode === 'adventure'
                    ? t(language, 'pause_lines_progress', linesTotal, level?.targetLines ?? 0)
                    : formatNumber(language, Math.max(profile.bestClassicScore, score))}
                </div>
              </div>
            </div>

            <div className="pause-settings-grid">
              {onToggleSound && (
                <button
                  type="button"
                  className={`pause-toggle-btn ${profile.soundEnabled ? 'on' : 'off'}`}
                  onClick={() => {
                    sound.playClick();
                    onToggleSound();
                  }}
                >
                  <span className="pause-toggle-left">
                    {profile.soundEnabled ? <SoundOnIcon size={18} color="#1d4ed8" /> : <SoundOffIcon size={18} color="#94a3b8" />}
                    <span>{t(language, 'settings_sfx')}</span>
                  </span>
                  <span className={`pause-toggle-pill ${profile.soundEnabled ? 'on' : 'off'}`}>
                    {profile.soundEnabled ? t(language, 'common_on') : t(language, 'common_off')}
                  </span>
                </button>
              )}

              {onToggleMusic && (
                <button
                  type="button"
                  className={`pause-toggle-btn ${(profile.musicEnabled ?? true) ? 'on' : 'off'}`}
                  onClick={() => {
                    sound.playClick();
                    onToggleMusic();
                  }}
                >
                  <span className="pause-toggle-left">
                    <MusicNoteIcon size={18} color={(profile.musicEnabled ?? true) ? '#f59e0b' : '#94a3b8'} />
                    <span>{t(language, 'settings_music')}</span>
                  </span>
                  <span className={`pause-toggle-pill ${(profile.musicEnabled ?? true) ? 'on' : 'off'}`}>
                    {(profile.musicEnabled ?? true) ? t(language, 'common_on') : t(language, 'common_off')}
                  </span>
                </button>
              )}

              <button
                type="button"
                className={`pause-toggle-btn ${hapticsEnabled ? 'on' : 'off'}`}
                onClick={() => {
                  const next = !hapticsEnabled;
                  haptics.setEnabled(next);
                  setHapticsEnabled(next);
                  sound.playClick();
                  if (next) void haptics.light();
                }}
              >
                <span className="pause-toggle-left">
                  <VibrateIcon size={18} color={hapticsEnabled ? '#2563eb' : '#94a3b8'} />
                  <span>{t(language, 'settings_haptics')}</span>
                </span>
                <span className={`pause-toggle-pill ${hapticsEnabled ? 'on' : 'off'}`}>
                  {hapticsEnabled ? t(language, 'common_on') : t(language, 'common_off')}
                </span>
              </button>
            </div>

            {onOpenSettings && (
              <GameButton
                variant="slate"
                style={{ width: '100%', minHeight: 48, padding: '11px 16px', fontSize: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                onClick={() => {
                  sound.playClick();
                  onOpenSettings();
                }}
              >
                <Settings size={17} /> {t(language, 'hud_settings')}
              </GameButton>
            )}

            <GameButton
              variant="green"
              style={{ width: '100%', minHeight: 48, padding: '14px 18px', fontSize: 17 }}
              onClick={() => {
                sound.playClick();
                setPauseOpen(false);
              }}
            >
              <PlayArrowIcon size={19} color="#f8fafc" /> {t(language, 'pause_resume')}
            </GameButton>

            <div style={{ display: 'flex', gap: 10, width: '100%' }}>
              <GameButton
                variant="blue"
                style={{ flex: 1, minHeight: 48, fontSize: 13 }}
                onClick={() => {
                  sound.playClick();
                  initSession(false);
                }}
              >
                <RefreshTrayIcon size={16} /> {t(language, 'pause_restart')}
              </GameButton>
              <GameButton
                variant="slate"
                style={{ flex: 1, minHeight: 48, fontSize: 13 }}
                onClick={() => {
                  sound.playClick();
                  if (mode === 'classic' && scoreRef.current > 0) {
                    reportSessionOnce('classic', scoreRef.current);
                  }
                  setPauseOpen(false);
                  onBack();
                }}
              >
                {t(language, 'pause_main_menu')}
              </GameButton>
            </div>
          </div>
        </div>
      )}

      {/* VS Continue or Leave Confirmation Modal */}
      {mode === 'vs' && vsLeaveConfirmOpen && vsStage === 'playing' && (
        <div className="modal-backdrop">
          <div className="modal-card modal-enter">
            <SwordsArt size={44} />
            <h2 className="font-display" style={{ margin: 0, fontSize: 24 }}>
              {t(language, 'duel_leave_title')}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-mid)', fontWeight: 700, lineHeight: 1.45 }}>
              {t(language, 'duel_leave_msg')}
            </p>
            <div style={{ display: 'flex', gap: 10, width: '100%', marginTop: 4 }}>
              <GameButton
                variant="danger"
                style={{ flex: 1, minHeight: 48, fontSize: 14 }}
                onClick={() => {
                  if (isLiveHumanRef.current) {
                    multiplayer.sendForfeit();
                  }
                  setVsLeaveConfirmOpen(false);
                  onBack();
                }}
              >
                {t(language, 'common_exit')}
              </GameButton>
              <GameButton
                variant="green"
                style={{ flex: 1.3, minHeight: 48, padding: '12px 14px', fontSize: 15 }}
                onClick={() => {
                  sound.playClick();
                  setVsLeaveConfirmOpen(false);
                }}
              >
                {t(language, 'common_continue')}
              </GameButton>
            </div>
          </div>
        </div>
      )}

      {/* VS Matchmaking Face-Off Overlay */}
      {mode === 'vs' && vsStage === 'matching' && vsOpponent && (() => {
        const selfLeague = getLeagueForRating(profile.vsRating);
        const oppLeague = getLeagueForRating(vsOpponent.rating);
        const oppKnown = isLiveHumanMatch || vsBotRoomRef.current || !multiplayer.connected;
        return (
          <div className="modal-backdrop">
            <div className="modal-card modal-enter vault-modal">
              <div className="vault-header" style={{ width: '100%' }}>
                <div className="vault-title-cluster">
                  <div className={`vault-emblem-badge ${oppKnown ? 'gold' : 'blue'}`}>
                    <SwordsArt size={24} />
                  </div>
                  <div>
                    <div className="vault-eyebrow">1v1 VS DÜELLOSU</div>
                    <h2 className="vault-title font-display">
                      {oppKnown ? 'Rakip Bulundu!' : 'Rakip Aranıyor...'}
                    </h2>
                  </div>
                </div>
                {!oppKnown && (
                  <button
                    type="button"
                    className="vault-close-btn"
                    onClick={() => {
                      multiplayer.leaveQueue();
                      onBack();
                    }}
                    aria-label="Aramayı İptal Et"
                  >
                    <CloseCrossIcon size={18} />
                  </button>
                )}
              </div>

              <div className="vs-match-chips-row tabular-nums">
                <span className="vs-match-chip">
                  <ShieldProtectIcon size={12} /> Adil Deste
                </span>
                <span className="vs-match-chip">
                  <TimerClockIcon size={12} /> {vsTotalSeconds} sn
                </span>
                <span className="vs-match-chip">
                  <TrophyArt size={12} /> {vsTargetScore.toLocaleString('tr-TR')} Puan
                </span>
              </div>

              <div className="vs-faceoff-grid">
                <div className="vs-faceoff-card">
                  <div className="score-label" style={{ color: '#93c5fd' }}>SEN</div>
                  <LeagueShieldArt size={34} color={selfLeague.color} tierId={selfLeague.id} />
                  <RankTagPill league={selfLeague} crownId={profile.equippedCrown} compact />
                  <div className="font-display" style={{ fontSize: 14.5, fontWeight: 700, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {profile.username}
                  </div>
                  <span className="tabular-nums" style={{ fontSize: 11, color: '#bae6fd', fontWeight: 800 }}>
                    {profile.vsRating.toLocaleString('tr-TR')} MMR
                  </span>
                </div>

                <div className="vs-faceoff-vs-col">
                  <div className="vs-faceoff-vs-orb">VS</div>
                </div>

                <div className={`vs-faceoff-card ${oppKnown ? 'enemy' : 'searching'}`}>
                  <div className="score-label" style={{ color: oppKnown ? '#fed7aa' : '#7dd3fc' }}>RAKİP</div>
                  {oppKnown ? (
                    <>
                      <LeagueShieldArt size={34} color={oppLeague.color} tierId={oppLeague.id} />
                      <RankTagPill league={oppLeague} crownId={vsOpponent.equippedCrown} compact />
                      <div className="font-display" style={{ fontSize: 14.5, fontWeight: 700, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {vsOpponent.name}
                      </div>
                      <span className="tabular-nums" style={{ fontSize: 11, color: '#fde68a', fontWeight: 800 }}>
                        {vsOpponent.rating.toLocaleString('tr-TR')} MMR
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="vs-radar-orb">
                        <span className="vs-radar-ring" aria-hidden="true" />
                        <SwordsArt size={22} />
                      </div>
                      <span className="rank-tag-pill rank-tag-silver">TARANIYOR</span>
                      <div className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#e0f2fe' }}>
                        Eşleşiliyor...
                      </div>
                      <span className="tabular-nums" style={{ fontSize: 11, color: '#bae6fd', fontWeight: 800 }}>
                        Canlı Havuz
                      </span>
                    </>
                  )}
                </div>
              </div>

              {!oppKnown && (
                <div className="vs-launch-progress" aria-hidden="true">
                  <div className="vs-launch-progress-fill" />
                </div>
              )}

              <div className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#fde047' }}>
                {oppKnown ? 'Düello başlıyor! Hazır ol!' : 'Benzer MMR aralığında rakip aranıyor...'}
              </div>

              {!oppKnown && (
                <GameButton
                  variant="slate"
                  style={{ width: '100%', minHeight: 44, fontSize: 13.5 }}
                  onClick={() => {
                    sound.playClick();
                    multiplayer.leaveQueue();
                    onBack();
                  }}
                >
                  Aramayı İptal Et
                </GameButton>
              )}
            </div>
          </div>
        );
      })()}

      {/* VS Match Result Modal */}
      {mode === 'vs' && vsStage === 'finished' && vsResult && vsOpponent && (() => {
        const selfLeague = getLeagueForRating(profile.vsRating);
        const oppLeague = getLeagueForRating(vsOpponent.rating);
        return (
          <div className="modal-backdrop">
            <div className="modal-card modal-enter vault-modal">
              <div className="vault-header" style={{ width: '100%' }}>
                <div className="vault-title-cluster">
                  <div className={`vault-emblem-badge ${vsResult.won ? 'gold' : 'blue'}`}>
                    {vsResult.won ? <CrownArt size={26} color="#FACC15" /> : <SwordsArt size={24} />}
                  </div>
                  <div>
                    <div className="vault-eyebrow">
                      {vsResult.won ? '1v1 VS ZAFERİ' : vsResult.draw ? '1V1 BERABERLİK' : '1V1 DÜELLO SONUCU'}
                    </div>
                    <h2 className="vault-title font-display">
                      {vsResult.label.replace(/[^\w\sğüşöçıİĞÜŞÖÇ]/g, '').trim()}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  className="vault-close-btn"
                  onClick={onBack}
                  aria-label="Kapat"
                >
                  <CloseCrossIcon size={18} />
                </button>
              </div>

              <p className="tabular-nums" style={{ margin: 0, fontSize: 12.5, color: '#e0f2fe', fontWeight: 700 }}>
                {vsResult.won
                  ? `${vsRemaining} sn kala bitirdin • Hız Çarpanı ×${vsResult.multiplier}`
                  : `${score.toLocaleString('tr-TR')} puanına karşılık teselli kupası kazandın`}
              </p>

              {/* Dramatic Winner vs Runner-Up Score Comparison */}
              <div className="vs-faceoff-grid">
                <div
                  className="vs-faceoff-card"
                  style={vsResult.won ? { borderColor: '#fde047', boxShadow: '0 5px 0 #b45309' } : undefined}
                >
                  <div className="score-label" style={{ color: '#93c5fd' }}>
                    {vsResult.won ? 'KAZANAN • SEN' : 'SEN'}
                  </div>
                  <RankTagPill league={selfLeague} crownId={profile.equippedCrown} compact />
                  <div className="font-display vs-faceoff-name" style={{ fontSize: 13.5, fontWeight: 700 }}>
                    {profile.username}
                  </div>
                  <div className="font-display tabular-nums" style={{ fontSize: 20, fontWeight: 700, color: '#7dd3fc' }}>
                    {score.toLocaleString('tr-TR')}
                  </div>
                </div>

                <div className="vs-faceoff-vs-col">
                  <div className="vs-faceoff-vs-orb">VS</div>
                </div>

                <div
                  className="vs-faceoff-card enemy"
                  style={!vsResult.won && !vsResult.draw ? { borderColor: '#fde047', boxShadow: '0 5px 0 #b45309' } : undefined}
                >
                  <div className="score-label" style={{ color: '#fed7aa' }}>
                    {!vsResult.won && !vsResult.draw ? 'KAZANAN • RAKİP' : 'RAKİP'}
                  </div>
                  <RankTagPill league={oppLeague} crownId={vsOpponent.equippedCrown} compact />
                  <div className="font-display vs-faceoff-name" style={{ fontSize: 13.5, fontWeight: 700 }}>
                    {vsOpponent.name}
                  </div>
                  <div className="font-display tabular-nums" style={{ fontSize: 20, fontWeight: 700, color: '#fda4af' }}>
                    {oppScore.toLocaleString('tr-TR')}
                  </div>
                </div>
              </div>

              <div className="modal-stats">
                <div
                  className="modal-stat-box"
                  style={{
                    background: 'linear-gradient(180deg, #1e3a8a 0%, #172554 100%)',
                    borderColor: '#60a5fa',
                    boxShadow: '0 4px 0 #0c183e',
                  }}
                >
                  <div className="score-label" style={{ color: '#93c5fd' }}>KUPA ÖDÜLÜ</div>
                  <div
                    className="font-display tabular-nums"
                    style={{
                      fontSize: 26,
                      color: '#fde047',
                      marginTop: 4,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    +{vsResult.trophies} <TrophyArt size={22} />
                  </div>
                </div>
                <div
                  className="modal-stat-box"
                  style={{
                    background: 'linear-gradient(180deg, #1e3a8a 0%, #172554 100%)',
                    borderColor: '#60a5fa',
                    boxShadow: '0 4px 0 #0c183e',
                  }}
                >
                  <div className="score-label" style={{ color: '#93c5fd' }}>VS LİG PUANI</div>
                  <div
                    className="font-display tabular-nums"
                    style={{
                      fontSize: 26,
                      color: vsResult.mmrDelta >= 0 ? '#4ade80' : '#fca5a5',
                      marginTop: 4,
                    }}
                  >
                    {vsResult.mmrDelta >= 0 ? `+${vsResult.mmrDelta}` : vsResult.mmrDelta} MMR
                  </div>
                </div>
              </div>

            {rematchState === 'offered' && (
              <div className="vs-rematch-offer-banner">
                <SwordsArt size={16} />
                <span>
                  <strong>{rematchFromName}</strong> rövanş istiyor!
                </span>
              </div>
            )}

            {rematchState === 'declined' && rematchMessage && (
              <div className="vs-rematch-declined-note">{rematchMessage}</div>
            )}

            <GameButton
              variant={rematchState === 'offered' ? 'green' : 'gold'}
              disabled={rematchState === 'waiting' || rematchState === 'declined'}
              style={{ width: '100%', padding: '12px 16px', fontSize: 15.5 }}
              onClick={handleRequestRematch}
            >
              <RefreshTrayIcon size={18} />
              {rematchState === 'offered'
                ? 'Rövanşı Kabul Et!'
                : rematchState === 'waiting'
                  ? 'Rövanş Bekleniyor...'
                  : rematchState === 'declined'
                    ? 'Rövanş Kapatıldı'
                    : 'Rövanş İste'}
            </GameButton>

            <button
              type="button"
              className="btn-game btn-slate share-score-btn"
              disabled={shareBusy}
              onClick={async () => {
                if (shareBusy) return;
                sound.playClick();
                setShareBusy(true);
                try {
                  const res = await shareOrDownloadScoreCard({
                    kind: 'vs',
                    profile,
                    score,
                    vsOpponentName: vsOpponent.name,
                    vsOpponentScore: oppScore,
                    vsWon: vsResult.won,
                  });
                  onShowToast?.(res.message);
                } finally {
                  setShareBusy(false);
                }
              }}
            >
              <ShareNodesIcon size={16} color="#0284c7" />
              {shareBusy ? 'Kart Hazırlanıyor...' : 'Düello Kartını Paylaş'}
            </button>

            <div style={{ display: 'flex', gap: 10, width: '100%' }}>
              <button
                className="btn-game btn-slate"
                style={{ flex: 1 }}
                onClick={() => {
                  if (isLiveHumanRef.current && liveMatchIdRef.current && (rematchState === 'offered' || rematchState === 'waiting')) {
                    multiplayer.declineRematch(liveMatchIdRef.current);
                  }
                  onBack();
                }}
              >
                Ayrıl
              </button>
              <button
                className="btn-game btn-battle"
                style={{ flex: 1.35, padding: '12px 14px', fontSize: 15 }}
                onClick={() => {
                  if (isLiveHumanRef.current && liveMatchIdRef.current && (rematchState === 'offered' || rematchState === 'waiting')) {
                    multiplayer.declineRematch(liveMatchIdRef.current);
                  }
                  initSession(true);
                }}
              >
                <SwordsArt size={18} /> Yeni Rakip
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Classic 1x Royal Shock Revive Modal ("Altın Şok Kurtarma" - Near-Miss Rescue) */}
      {classicRevivePrompt && mode === 'classic' && !endState && (() => {
        const gapToRecord = Math.max(0, profile.bestClassicScore - score);
        const nearRecord = profile.bestClassicScore > 0 && gapToRecord > 0 && gapToRecord <= 500;
        const beatingRecord = profile.bestClassicScore > 0 && score >= profile.bestClassicScore;
        return (
          <div className="modal-backdrop">
            <div className="modal-card modal-enter vault-modal">
              <div className="vault-header" style={{ width: '100%' }}>
                <div className="vault-title-cluster">
                  <div className="vault-emblem-badge gold">
                    <CrownArt size={26} color="#FACC15" />
                  </div>
                  <div>
                    <div className="vault-eyebrow">
                      {beatingRecord ? 'YENİ REKOR YOLUNDA!' : nearRecord ? 'REKORA ÇOK YAKIN!' : 'SON ŞANS KURTARMA'}
                    </div>
                    <h2 className="vault-title font-display">
                      Altın Şok Kurtarma!
                    </h2>
                  </div>
                </div>
              </div>

              <div className="pass-gold-upsell-banner" style={{ padding: '9px 12px', textAlign: 'left' }}>
                <div className="tabular-nums" style={{ fontSize: 13, fontWeight: 800, color: '#fde047' }}>
                  Skor: {score.toLocaleString('tr-TR')} {streak >= 2 ? `• ${streak}× Seri Tehlikede!` : ''}
                </div>
                <div className="tabular-nums" style={{ fontSize: 11.5, fontWeight: 700, color: '#dbeafe', marginTop: 2 }}>
                  {nearRecord
                    ? `Rekoruna sadece ${gapToRecord.toLocaleString('tr-TR')} puan kaldı! Merkez 4×4 temizlenir.`
                    : 'Merkez 4×4 alan temizlenir ve taze 3’lü tepsi gelir.'}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, width: '100%' }}>
                {onWatchReviveAd && remainingAds > 0 && (
                  <GameButton
                    variant="green"
                    disabled={reviveBusy}
                    style={{ width: '100%', padding: '12px 16px', fontSize: 15 }}
                    onClick={async () => {
                      if (reviveBusy) return;
                      setReviveBusy(true);
                      try {
                        await new Promise((r) => window.setTimeout(r, 700));
                        const ok = await onWatchReviveAd();
                        if (ok) executeClassicRevive();
                      } finally {
                        setReviveBusy(false);
                      }
                    }}
                  >
                    <FilmRewardIcon size={17} />
                    {reviveBusy ? 'Hazırlanıyor...' : `Ücretsiz Kurtar (Video • ${remainingAds} Hak)`}
                  </GameButton>
                )}

                {onSpendTrophiesForRevive && (
                  <GameButton
                    variant="gold"
                    disabled={reviveBusy || profile.trophies < CLASSIC_REVIVE_COST}
                    style={{ width: '100%', padding: '11px 16px', fontSize: 14 }}
                    onClick={() => {
                      if (onSpendTrophiesForRevive(CLASSIC_REVIVE_COST)) {
                        executeClassicRevive();
                      }
                    }}
                  >
                    <SparkleMagicIcon size={16} />
                    {CLASSIC_REVIVE_COST} <TrophyArt size={15} /> ile Kurtar
                  </GameButton>
                )}

                {onQuickBuyAbilityPack && (
                  <GameButton
                    variant="battle"
                    disabled={reviveBusy || billingBusy}
                    style={{ width: '100%', padding: '11px 16px', fontSize: 13.5 }}
                    onClick={async () => {
                      if (reviveBusy || billingBusy) return;
                      setReviveBusy(true);
                      try {
                        const ok = await onQuickBuyAbilityPack();
                        if (ok === false) return;
                        executeClassicRevive();
                      } finally {
                        setReviveBusy(false);
                      }
                    }}
                  >
                    <SparkleMagicIcon size={16} color="#fef08a" />
                    Kurtar + 24 Yetenek &amp; 120 Kupa • ₺29,99
                  </GameButton>
                )}

                <GameButton
                  variant="slate"
                  disabled={reviveBusy}
                  style={{ width: '100%', fontSize: 13 }}
                  onClick={declineClassicRevive}
                >
                  Skoru Kaydet ve Bitir
                </GameButton>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Classic / Adventure End Modal */}
      {endState && (
        <div className="modal-backdrop">
          <div className="modal-card modal-enter">
            {endState.kind === 'classic_over' && endState.isNewRecord && (
              <div className="new-record-ribbon">
                <CrownTierIcon size={16} color="#451a03" /> YENİ REKOR!
              </div>
            )}
            {endState.kind === 'adventure_win' || (endState.kind === 'classic_over' && endState.isNewRecord) ? (
              <div className="end-hero-crest gold">
                <CrownTierIcon size={54} color="#FACC15" />
              </div>
            ) : (
              <div className="end-hero-crest">
                <TrophyArt size={48} />
              </div>
            )}
            {endState.kind === 'adventure_win' && (
              <div className="adventure-win-stars" aria-label={`${endState.stars} Yıldız`}>
                {[1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className="adventure-win-star-item"
                    style={{ animationDelay: `${100 + idx * 110}ms` }}
                  >
                    <StarRatingIcon
                      size={idx === 2 ? 34 : 28}
                      filled={idx <= endState.stars}
                    />
                  </span>
                ))}
              </div>
            )}
            <StudioModalHeader
              onClose={onBack}
              title={
                endState.kind === 'adventure_win'
                  ? `Bölüm ${level?.id} Tamamlandı!`
                  : endState.kind === 'adventure_lose' && endState.outOfMoves
                    ? 'Hamle Hakkı Bitti!'
                    : endState.kind === 'classic_over' && endState.isNewRecord
                      ? 'Yeni Rekor Kırdın!'
                      : 'Hamle Kalmadı!'
              }
            />
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-mid)', fontWeight: 700 }}>
              {endState.kind === 'classic_over'
                ? 'Skorun Haftalık ve Global sıralamalarına işlendi.'
                : endState.kind === 'adventure_win'
                  ? `${endState.stars}/3 Yıldız • Kupa ödülün cüzdanına eklendi.`
                  : endState.outOfMoves
                    ? 'Daha yüksek kombolarla daha az hamlede bitirmeyi dene!'
                    : 'Yeteneklerini kullanarak tekrar deneyebilirsin.'}
            </p>

            <div className="modal-stats">
              <div className="modal-stat-box">
                <div className="score-label">SKOR</div>
                <div className="font-display tabular-nums" style={{ fontSize: 24, marginTop: 4, color: '#1d4ed8' }}>
                  {score.toLocaleString('tr-TR')}
                </div>
              </div>
              <div className="modal-stat-box">
                <div className="score-label">
                  {endState.kind === 'classic_over' ? 'REKOR' : 'KUPA'}
                </div>
                {endState.kind === 'classic_over' ? (
                  <div className="font-display tabular-nums" style={{ fontSize: 24, marginTop: 4, color: '#b45309' }}>
                    {Math.max(profile.bestClassicScore, score).toLocaleString('tr-TR')}
                  </div>
                ) : (
                  <div
                    className="font-display tabular-nums"
                    style={{
                      fontSize: 24,
                      color: '#b45309',
                      marginTop: 4,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    +{endState.kind === 'adventure_lose' ? 0 : endState.earnedTrophies} <TrophyArt size={20} />
                  </div>
                )}
              </div>
            </div>

            {endState.kind === 'classic_over' && endState.earnedTrophies > 0 && (
              <div className="end-trophy-chip tabular-nums">
                <TrophyArt size={15} /> +{endState.earnedTrophies} Kupa Kazanıldı
              </div>
            )}

            {(endState.kind === 'classic_over' || endState.kind === 'adventure_win') && score > 0 && (
              <button
                type="button"
                className="btn-game btn-slate share-score-btn"
                disabled={shareBusy}
                onClick={async () => {
                  if (shareBusy) return;
                  sound.playClick();
                  setShareBusy(true);
                  try {
                    const res = await shareOrDownloadScoreCard(
                      endState.kind === 'adventure_win'
                        ? {
                            kind: 'adventure',
                            profile,
                            score,
                            adventureLevelId: level?.id ?? 1,
                            adventureStars: endState.stars,
                          }
                        : {
                            kind: 'classic',
                            profile,
                            score,
                            isNewRecord: endState.isNewRecord,
                          }
                    );
                    onShowToast?.(res.message);
                  } finally {
                    setShareBusy(false);
                  }
                }}
              >
                <ShareNodesIcon size={16} color="#0284c7" />
                {shareBusy ? 'Kart Hazırlanıyor...' : 'Skor Kartını Paylaş'}
              </button>
            )}

            <div style={{ display: 'flex', gap: 10, width: '100%' }}>
              <GameButton variant="slate" style={{ flex: 1 }} onClick={onBack}>
                Ana Menü
              </GameButton>
              {endState.kind === 'adventure_win' && level && level.id < ADVENTURE_LEVELS.length && onNextLevel ? (
                <GameButton
                  variant="green"
                  style={{ flex: 1.35, padding: '12px 14px', fontSize: 15 }}
                  onClick={() => onNextLevel(level.id + 1)}
                >
                  <PlayArrowIcon size={16} color="#f8fafc" /> Sonraki Bölüm
                </GameButton>
              ) : (
                <GameButton
                  variant={endState.kind === 'classic_over' && endState.isNewRecord ? 'gold' : 'green'}
                  style={{ flex: 1.35, padding: '12px 14px', fontSize: 16 }}
                  onClick={() => initSession(false)}
                >
                  <RefreshTrayIcon size={17} /> Tekrar Oyna
                </GameButton>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Quick Ability Restock Sheet (0-Stock Contextual Conversion) */}
      {restockAbility && mode !== 'vs' && (() => {
        const meta = ABILITY_CATALOG.find((a) => a.id === restockAbility);
        const canAfford = meta ? profile.trophies >= meta.price : false;
        return (
          <div className="modal-backdrop" onClick={() => setRestockAbility(null)}>
            <div className="modal-card modal-enter vault-modal" onClick={(e) => e.stopPropagation()}>
              <div className="vault-header" style={{ width: '100%' }}>
                <div className="vault-title-cluster">
                  <div className="vault-emblem-badge gold">
                    <AbilityIconArt type={restockAbility} size={26} />
                  </div>
                  <div>
                    <div className="vault-eyebrow">HIZLI TAKVİYE</div>
                    <h2 className="vault-title font-display">
                      {meta?.name ?? 'Yetenek'} Stoku Bitti
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  className="vault-close-btn"
                  onClick={() => setRestockAbility(null)}
                  aria-label="Kapat"
                >
                  <CloseCrossIcon size={18} />
                </button>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: '#bae6fd', fontWeight: 700 }}>
                {meta?.description ?? 'Oyuna ara vermeden hemen yetenek ekle!'}
              </p>
              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {onWatchAbilityAd && (
                  <button
                    type="button"
                    className="btn-game btn-gold tabular-nums"
                    style={{ width: '100%', minHeight: 46 }}
                    disabled={remainingAds <= 0 || restockAdBusy}
                    onClick={async () => {
                      setRestockAdBusy(true);
                      try {
                        const ok = await onWatchAbilityAd(restockAbility);
                        if (ok) setRestockAbility(null);
                      } finally {
                        setRestockAdBusy(false);
                      }
                    }}
                  >
                    <FilmRewardIcon size={17} />
                    {restockAdBusy
                      ? 'Ödül Hazırlanıyor...'
                      : remainingAds > 0
                        ? `Ücretsiz +1 Kazan (Reklam • ${remainingAds})`
                        : 'Günlük Ücretsiz Hak Doldu'}
                  </button>
                )}
                {onBuyAbility && meta && (
                  <button
                    type="button"
                    className="btn-game btn-slate tabular-nums"
                    style={{ width: '100%', minHeight: 46 }}
                    disabled={!canAfford}
                    onClick={() => {
                      onBuyAbility(restockAbility);
                      setRestockAbility(null);
                    }}
                  >
                    <TrophyArt size={16} />
                    {canAfford
                      ? `${meta.price} Kupa ile +1 Al`
                      : `Yetersiz Kupa (${meta.price} Gerekli)`}
                  </button>
                )}
                {onQuickBuyAbilityPack && (
                  <button
                    type="button"
                    className="btn-game btn-green tabular-nums"
                    style={{ width: '100%', minHeight: 48 }}
                    disabled={billingBusy}
                    onClick={async () => {
                      setRestockAbility(null);
                      await onQuickBuyAbilityPack();
                    }}
                  >
                    <SparkleMagicIcon size={17} color="#fef08a" />
                    {billingBusy ? 'İşleniyor...' : '24 Yetenek + 120 Kupa • ₺29,99'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
