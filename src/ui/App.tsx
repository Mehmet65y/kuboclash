import React, { useEffect, useState } from 'react';
import { getLeagueForRating } from '../engine/scoring';
import { AbilityType, VsRewardResult } from '../engine/types';
import { sound } from '../render/audio';
import { evaluateAchievements, getCrownById } from '../systems/achievements';
import { billing, BillingProviderMode } from '../systems/billing';
import { ABILITY_CATALOG, loadProfile, normalizePlayerId, PlayerProfile, saveProfile } from '../systems/economy';
import {
  claimDailyAllQuestsChest,
  claimDailyQuestReward,
  claimLoginStreakReward,
  DAILY_ALL_QUESTS_CHEST,
  DailyGameplayEvent,
  recordDailyGameplayEvent,
} from '../systems/dailyQuests';
import {
  ADVENTURE_LEVELS,
  claimAdventureStarChest,
  getAdventureLevel,
  getLevelStars,
} from '../systems/levels';
import { haptics } from '../systems/haptics';
import { initMobilePlatform } from '../systems/mobilePlatform';
import { LiveFriendInfo, multiplayer, RoomInvitePayload } from '../systems/multiplayer';
import { claimRewardedAd, getRemainingRewardedAds, RewardedAdPlacement } from '../systems/rewardedAds';
import { StoreBundle, TL_STORE_BUNDLES } from '../systems/storeBundles';
import { BLOCK_SKINS, BlockSkinStyle, GAME_THEMES, getThemeById } from '../systems/themes';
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
import { DailyHubModal, DailyHubTab } from './DailyHubModal';
import { HomeScreen } from './HomeScreen';
import { LeaderboardScreen } from './LeaderboardScreen';
import { PlayArena } from './PlayArena';
import { ProfileModal, ProfileTab } from './ProfileModal';
import { RankRoadmapModal } from './RankRoadmapModal';
import { ActiveRoomSession, RoomWaitingModal } from './RoomWaitingModal';
import { ShopScreen, ShopTab } from './ShopScreen';
import { StylePreviewScene } from './StylePreviewScene';
import { VsLobbyScreen } from './VsLobbyScreen';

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

const MainGameApp: React.FC = () => {
  const [initialLoad] = useState(() => loadProfile());
  const [profile, setProfile] = useState<PlayerProfile>(() => {
    return evaluateAchievements(initialLoad.profile).nextProfile;
  });
  const [screen, setScreen] = useState<Screen>('home');
  const [shopTab, setShopTab] = useState<ShopTab>('bundles');
  const [trialThemeId, setTrialThemeId] = useState<string | null>(null);
  const [adventureLevelId, setAdventureLevelId] = useState<number>(1);
  const [vsMatchConfig, setVsMatchConfig] = useState<VsMatchConfig>(() => ({
    tier: getVsTierById('standard_1500'),
    mmrFilter: getMmrOptionById('same_league'),
  }));
  const [toast, setToast] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState<ProfileTab>('overview');
  const [rankModalOpen, setRankModalOpen] = useState(false);
  const [dailyModalOpen, setDailyModalOpen] = useState(false);
  const [dailyInitialTab, setDailyInitialTab] = useState<DailyHubTab>('quests');
  const [billingMode, setBillingMode] = useState<BillingProviderMode>(() => billing.getMode());
  const [billingBusy, setBillingBusy] = useState(false);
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

  const showToast = (msg: string) => setToast(msg);

  useEffect(() => {
    void billing.initialize(TL_STORE_BUNDLES).then((mode) => setBillingMode(mode));
    if (initialLoad.seasonBadgeAwarded) {
      const b = initialLoad.seasonBadgeAwarded;
      showToast(`Yeni VS Sezonu! ${b.seasonLabel} ${b.leagueName} Rozeti +${b.rewardTrophies} Kupa kazandın!`);
    }
  }, [initialLoad]);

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
  }, [theme]);

  useEffect(() => {
    sound.enabled = profile.soundEnabled;
    sound.setMusicEnabled(profile.musicEnabled ?? true);
    haptics.enabled = profile.soundEnabled;
    saveProfile(profile);
    multiplayer.connect(profile);
    if (profile.friends.length > 0 && multiplayer.connected) {
      multiplayer.syncFriends(profile.friends.map((f) => f.id));
    }
  }, [profile]);

  useEffect(() => {
    sound.setMusicMode(screen === 'vs' ? 'versus' : 'calm');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [screen]);

  // Android hardware Back button integration via Capacitor App plugin
  useEffect(() => {
    let cleanup = () => {};
    void initMobilePlatform(() => {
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
      if (screen === 'classic' || screen === 'adventure' || screen === 'vs' || screen === 'theme_trial') {
        window.dispatchEvent(new CustomEvent('kuboclash:hardware-back'));
        return;
      }
      if (screen !== 'home') {
        setScreen('home');
      }
    }).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup();
  }, [dailyModalOpen, rankModalOpen, profileModalOpen, screen]);

  const handleSessionProgress = (ev: DailyGameplayEvent) => {
    setProfile((prev) => {
      const { nextProfile, newlyCompletedQuests } = recordDailyGameplayEvent(prev, ev);
      if (newlyCompletedQuests.length > 0) {
        showToast(`Günlük Görev Tamamlandı: ${newlyCompletedQuests[0].title}!`);
      }
      return nextProfile;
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
    void multiplayer.submitClassicScore(profile, score);
    updateProfile(
      (prev) => ({
        ...prev,
        trophies: prev.trophies + earnedTrophies,
        bestClassicScore: Math.max(prev.bestClassicScore, score),
        weeklyBestScore: Math.max(prev.weeklyBestScore, score),
      }),
      true
    );
  };

  const handleAdventureWin = (levelId: number, rewardTrophies: number, stars: 1 | 2 | 3) => {
    updateProfile(
      (prev) => {
        const alreadyDone = prev.completedLevels.includes(levelId);
        const prevStars = getLevelStars(prev, levelId);
        const starBonus = stars === 3 ? 10 : stars === 2 ? 4 : 0;
        const improvedStars = Math.max(0, stars - prevStars);
        const payout = alreadyDone ? Math.max(2, improvedStars * 5) : rewardTrophies + starBonus;
        return {
          ...prev,
          trophies: prev.trophies + payout,
          completedLevels: alreadyDone ? prev.completedLevels : [...prev.completedLevels, levelId],
          adventureStars: {
            ...(prev.adventureStars ?? {}),
            [levelId]: Math.max(prevStars, stars),
          },
        };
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
        const nextRating = Math.max(0, prev.vsRating + reward.mmrDelta);
        return {
          ...prev,
          trophies: prev.trophies + reward.trophies,
          vsRating: nextRating,
          peakVsRating: Math.max(prev.peakVsRating || prev.vsRating, nextRating),
          vsWins: prev.vsWins + (reward.won ? 1 : 0),
          vsLosses: prev.vsLosses + (!reward.won && !reward.draw ? 1 : 0),
          vsWinStreak: reward.won ? prev.vsWinStreak + 1 : 0,
          vsLossStreak: !reward.won && !reward.draw ? (prev.vsLossStreak ?? 0) + 1 : 0,
          lightningWins: prev.lightningWins + (isLightningWin ? 1 : 0),
          highStakeWins: prev.highStakeWins + (isHighStakeWin ? 1 : 0),
        };
      },
      true
    );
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

  const applyBundleEntitlement = (bundle: StoreBundle) => {
    updateProfile(
      (prev) => {
        const nextThemes = Array.from(
          new Set([...prev.unlockedThemes, ...(bundle.contents.themes ?? [])])
        );
        const nextSkins = Array.from(
          new Set([...prev.unlockedBlockSkins, ...(bundle.contents.skins ?? [])])
        );
        const ab = bundle.contents.abilities ?? {};
        return {
          ...prev,
          trophies: prev.trophies + (bundle.contents.trophies ?? 0),
          unlockedThemes: nextThemes,
          activeTheme: bundle.contents.themes?.[0] ?? prev.activeTheme,
          unlockedBlockSkins: nextSkins,
          activeBlockSkin: bundle.contents.skins?.[0] ?? prev.activeBlockSkin,
          abilities: {
            rotate: prev.abilities.rotate + (ab.rotate ?? 0),
            hold: prev.abilities.hold + (ab.hold ?? 0),
            reroll: prev.abilities.reroll + (ab.reroll ?? 0),
            bomb: prev.abilities.bomb + (ab.bomb ?? 0),
          },
          purchasedBundles: bundle.oneTimeOnly
            ? Array.from(new Set([...prev.purchasedBundles, bundle.id]))
            : prev.purchasedBundles,
        };
      },
      true
    );
  };

  const handlePurchaseBundle = async (bundle: StoreBundle) => {
    if (billingBusy) return;
    if (bundle.oneTimeOnly && profile.purchasedBundles.includes(bundle.id)) return;
    setBillingBusy(true);
    try {
      const result = await billing.purchaseBundle(bundle, profile.id);
      if (result.status !== 'purchased') {
        showToast(result.errorMessage ?? 'Satın alma iptal edildi.');
        return;
      }
      sound.playUnlock();
      applyBundleEntitlement(bundle);
      showToast(
        result.mode === 'google_play'
          ? `${bundle.name} Google Play ile hesabına tanımlandı!`
          : `${bundle.name} (Test Mağazası) hesabına tanımlandı!`
      );
    } finally {
      setBillingBusy(false);
    }
  };

  const handleRestorePurchases = async () => {
    if (billingBusy) return;
    setBillingBusy(true);
    try {
      const res = await billing.restorePurchases(TL_STORE_BUNDLES);
      const missing = res.restoredBundleIds.filter((id) => !profile.purchasedBundles.includes(id));
      if (missing.length === 0) {
        showToast('Tüm satın alımların zaten güncel.');
        return;
      }
      for (const bundleId of missing) {
        const bundle = TL_STORE_BUNDLES.find((b) => b.id === bundleId);
        if (bundle) applyBundleEntitlement(bundle);
      }
      sound.playUnlock();
      showToast(`${missing.length} paket başarıyla geri yüklendi!`);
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

  return (
    <div className="app-backdrop">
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
          {toast && <div className="toast-banner">{toast}</div>}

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
                  className="btn-game btn-slate"
                  style={{ flex: 1, padding: '7px 10px', fontSize: 12 }}
                  onClick={() => setIncomingInvite(null)}
                >
                  Reddet
                </button>
                <button
                  className="btn-game btn-green"
                  style={{ flex: 1.4, padding: '7px 10px', fontSize: 13 }}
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
                  <div className="player-chip-league">{league.name}</div>
                </div>
              </button>

              <div className="pill-group">
                <button className="trophy-pill" onClick={() => setScreen('shop')} title="Mağaza">
                  <TrophyArt size={18} />
                  {profile.trophies.toLocaleString('tr-TR')}
                </button>
                <button
                  className={`circle-btn ${profile.musicEnabled ?? true ? '' : 'muted'}`}
                  onClick={() => updateProfile((p) => ({ ...p, musicEnabled: !(p.musicEnabled ?? true) }))}
                  aria-label="Müziği Aç/Kapat"
                  title={profile.musicEnabled ?? true ? 'Müzik Açık' : 'Müzik Kapalı'}
                >
                  <MusicNoteIcon size={18} color={profile.musicEnabled ?? true ? '#FDE047' : '#CBD5E1'} />
                </button>
                <button
                  className={`circle-btn ${profile.soundEnabled ? '' : 'muted'}`}
                  onClick={() => updateProfile((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
                  aria-label="Sesi Aç/Kapat"
                  title={profile.soundEnabled ? 'Ses Açık' : 'Ses Kapalı'}
                >
                  {profile.soundEnabled ? <SoundOnIcon size={18} /> : <SoundOffIcon size={18} />}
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
                    className="btn-game btn-gold"
                    style={{ padding: '6px 10px', fontSize: 11, borderRadius: 10 }}
                    onClick={handleStartLiveRoomMatch}
                  >
                    <PlayArrowIcon size={13} color="#451a03" /> Başlat
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-game btn-slate"
                    style={{ padding: '6px 9px', fontSize: 11, borderRadius: 10 }}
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
            <div key={screen} className="screen-stage">
              {screen === 'home' && (
                <HomeScreen
                  profile={profile}
                  onStartClassic={() => {
                    sound.playClick();
                    setScreen('classic');
                  }}
                  onStartVs={() => {
                    sound.playClick();
                    setScreen('vs_lobby');
                  }}
                  onStartLevel={(lvlId) => {
                    sound.playClick();
                    setAdventureLevelId(lvlId);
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
                  onClaimStarChest={handleClaimStarChest}
                />
              )}

              {screen === 'vs_lobby' && (
                <VsLobbyScreen
                  profile={profile}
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
                  onStartVs={() => {
                    sound.playClick();
                    setScreen('vs_lobby');
                  }}
                  onOpenRankRoadmap={() => {
                    sound.playClick();
                    setRankModalOpen(true);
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
                  initialTab={shopTab}
                  onTabChange={setShopTab}
                  onBuyOrEquipTheme={handleBuyOrEquipTheme}
                  onBuyOrEquipSkin={handleBuyOrEquipSkin}
                  onBuyAbility={handleBuyAbility}
                  onPurchaseBundle={handlePurchaseBundle}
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
                key={`${screen}-${adventureLevelId}-${trialThemeId ?? 'live'}-${vsMatchConfig.tier.id}-${vsMatchConfig.roomCode ?? 'q'}-${vsMatchConfig.liveMatch?.matchId ?? 'pending'}`}
                mode={screen === 'theme_trial' ? 'classic' : screen}
                levelId={adventureLevelId}
                vsConfig={screen === 'vs' ? vsMatchConfig : undefined}
                trialThemeId={screen === 'theme_trial' ? trialThemeId : null}
                profile={profile}
                onBack={() => {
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
                onSpendTrophiesForRevive={(cost) => {
                  if (profile.trophies < cost) return false;
                  updateProfile((prev) => ({
                    ...prev,
                    trophies: Math.max(0, prev.trophies - cost),
                  }));
                  return true;
                }}
                onWatchReviveAd={async () => {
                  const outcome = await claimRewardedAd('classic_revive');
                  setRemainingAds(outcome.remainingToday);
                  if (!outcome.granted) showToast(outcome.message);
                  return outcome.granted;
                }}
                onClassicFinish={handleClassicFinish}
                onAdventureWin={handleAdventureWin}
                onVsFinish={handleVsFinish}
                onSessionProgress={handleSessionProgress}
                onCompleteTutorial={() =>
                  updateProfile((prev) => ({ ...prev, tutorialCompleted: true }))
                }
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
              <span className="nav-label">Ana Menü</span>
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
              <span className="nav-label">1v1 VS</span>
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
              <span className="nav-label">Sıralama</span>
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
              <span className="nav-label">Mağaza</span>
            </button>
          </nav>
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
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  if (isStylePreviewRequested()) {
    return <StylePreviewScene />;
  }
  return <MainGameApp />;
};
