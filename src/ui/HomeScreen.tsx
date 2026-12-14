import React, { useEffect, useState } from 'react';
import { resolveCuratedThemeId } from '../design/tokens';
import { getLeagueForRating } from '../engine/scoring';
import { formatCountdown, getWeeklyResetDate, PlayerProfile } from '../systems/economy';
import { getDailyResetDate } from '../systems/dailyTournament';
import { formatTRY, getBundleSavingsPct, getDailyFlashDealBundle, StoreBundle } from '../systems/storeBundles';
import { canFreeSpinWheel } from '../systems/luckyWheel';
import { getActivePotionBuffs, getTotalPotionCount } from '../systems/potions';
import { canBreakPiggyBank, syncPiggyBankState } from '../systems/piggyBank';
import { countClaimableDailyRewards } from '../systems/dailyQuests';
import {
  countClaimableKuboPassRewards,
  getKuboPassLevel,
  KUBO_PASS_MAX_TIER,
  syncKuboPassState,
} from '../systems/kuboPass';
import { isClubChestReady, syncClubState } from '../systems/clubSystem';
import { getActiveLiveEvent, syncLiveEventState } from '../systems/liveEvents';
import { ADVENTURE_LEVELS } from '../systems/levels';
import { AppLanguage, formatNumber, t } from '../systems/i18n';
import { getLocalizedBundleName, getLocalizedLeagueName, getLocalizedThemeName } from '../systems/locales/catalog';
import { getThemeById, getCuratedThemes } from '../systems/themes';
import {
  AwardMedalIcon,
  Backpack3DIcon,
  CalendarGiftIcon,
  ChevronRightIcon,
  ClassicInfiniteIcon,
  CrownTierIcon,
  FlameStreakIcon,
  KuboCrest,
  LeagueShieldArt,
  ShopBagGameIcon,
  SparkleMagicIcon,
  TimerClockIcon,
  TreasureChestIcon,
  UsersDuoIcon,
} from './GameIcons';

interface HomeScreenProps {
  profile: PlayerProfile;
  language?: AppLanguage;
  totalRuns?: number;
  onStartClassic: () => void;
  onStartAdventure: () => void;
  onOpenLeaderboard: () => void;
  onOpenRankRoadmap: () => void;
  onOpenShop: () => void;
  onOpenDailyHub: () => void;
  onOpenKuboPass: () => void;
  onOpenClub: () => void;
  onStartLiveEvent: () => void;
  onOpenFlashDeal?: (bundle: StoreBundle) => void;
  onOpenPiggyBank?: () => void;
  onOpenLuckyWheel?: () => void;
  onOpenInventory?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  language = 'en',
  totalRuns,
  onStartClassic,
  onStartAdventure,
  onOpenLeaderboard,
  onOpenRankRoadmap,
  onOpenShop,
  onOpenDailyHub,
  onOpenKuboPass,
  onOpenClub,
  onStartLiveEvent,
  onOpenFlashDeal,
  onOpenPiggyBank,
  onOpenLuckyWheel,
  onOpenInventory,
}) => {
  const [countdown, setCountdown] = useState(() =>
    formatCountdown(getWeeklyResetDate().getTime() - Date.now())
  );
  const [flashCountdown, setFlashCountdown] = useState(() =>
    formatCountdown(getDailyResetDate().getTime() - Date.now())
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setCountdown(formatCountdown(getWeeklyResetDate().getTime() - now));
      setFlashCountdown(formatCountdown(getDailyResetDate().getTime() - now));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const flashDeal = getDailyFlashDealBundle(profile.purchasedBundles);
  const flashSavingsPct = getBundleSavingsPct(flashDeal);
  const piggy = syncPiggyBankState(profile.piggyBank);
  const piggyReady = canBreakPiggyBank(piggy);
  const freeSpinReady = canFreeSpinWheel(profile.luckyWheel);
  const totalPotions = getTotalPotionCount(profile);
  const activeBuffCount = getActivePotionBuffs(profile).length;

  const league = getLeagueForRating(profile.vsRating);
  const curatedThemes = getCuratedThemes();
  const curatedThemeId = resolveCuratedThemeId(profile.activeTheme);
  const resolvedTheme = getThemeById(curatedThemeId);
  const activeTheme = resolvedTheme.imageUrl.endsWith('.webp') || resolvedTheme.imageUrl.endsWith('.jpg')
    ? resolvedTheme
    : curatedThemes[0] ?? resolvedTheme;

  const claimableDaily = countClaimableDailyRewards(profile);
  const kuboPass = syncKuboPassState(profile.kuboPass);
  const kuboPassLevel = getKuboPassLevel(kuboPass.xp);
  const claimablePass = countClaimableKuboPassRewards(profile);
  const club = syncClubState(profile.club, profile);
  const clubChestReady = isClubChestReady(club);
  const liveEvent = getActiveLiveEvent();
  const liveEventProg = syncLiveEventState(profile.liveEventState);

  const computedTotalRuns =
    totalRuns ??
    (profile.bestClassicScore > 0 ? 1 : 0) +
      profile.vsWins +
      profile.vsLosses +
      profile.completedLevels.length;
  const unlockDailyAndAdventure = computedTotalRuns >= 1 || profile.ftueCompleted;
  const unlockWheelAndPass = computedTotalRuns >= 2;
  const unlockVeteranFeatures = computedTotalRuns >= 3;

  return (
    <div className="home-stage">
      {/* Zone 1: Compact Header (Crest + Wordmark) */}
      <div className="home-logo-lockup">
        <div className="home-crest-stage">
          <span className="home-float-cube cube-sky" aria-hidden="true" />
          <span className="home-float-cube cube-amber" aria-hidden="true" />
          <span className="home-float-cube cube-rose" aria-hidden="true" />
          <span className="home-float-cube cube-emerald" aria-hidden="true" />
          <div className="home-crest-glow" aria-hidden="true" />
          <KuboCrest size={62} />
        </div>
        <h1 className="home-wordmark">
          <span className="kubo">KUBO</span>
          <span className="clash">CLASH</span>
        </h1>
      </div>

      {/* Zone 2: Center Showcase Framed by 54px Side Rails */}
      <div className="home-center-arena">
        {/* Left Rail (max 3 squircle tiles 52x52px) */}
        {unlockDailyAndAdventure && (
          <div className="home-side-rail home-side-rail--left">
            {unlockWheelAndPass && (
              <button
                type="button"
                className="home-rail-tile pass"
                onClick={onOpenKuboPass}
                aria-label={`${t(language, 'home_pass')} ${kuboPassLevel}/${KUBO_PASS_MAX_TIER}`}
                title={`${t(language, 'home_pass')} ${kuboPassLevel}/${KUBO_PASS_MAX_TIER}`}
              >
                {claimablePass > 0 && (
                  <span className="home-rail-badge tabular-nums">{claimablePass}</span>
                )}
                <CrownTierIcon size={22} color="#451A03" />
                <span className="home-rail-tag tabular-nums">
                  {kuboPassLevel}/{KUBO_PASS_MAX_TIER}
                </span>
              </button>
            )}

            <button
              type="button"
              className="home-rail-tile"
              onClick={onOpenDailyHub}
              aria-label={t(language, 'home_daily')}
              title={t(language, 'home_daily')}
            >
              {claimableDaily > 0 && (
                <span className="home-rail-badge tabular-nums">{claimableDaily}</span>
              )}
              <CalendarGiftIcon size={22} color="#38BDF8" />
              <span className="home-rail-tag">{t(language, 'home_daily')}</span>
            </button>

            {unlockVeteranFeatures && (
              <button
                type="button"
                className="home-rail-tile"
                onClick={onOpenClub}
                title={club ? club.name : t(language, 'home_club_action')}
                aria-label={
                  club
                    ? `${t(language, 'home_club')}: ${club.name}`
                    : `${t(language, 'home_club')} — ${t(language, 'home_club_action')}`
                }
              >
                {clubChestReady && <span className="home-rail-alert-dot" aria-hidden="true" />}
                <UsersDuoIcon size={22} color="#7DD3FC" />
                <span className="home-rail-tag">{t(language, 'home_club')}</span>
              </button>
            )}
          </div>
        )}

        {/* Center Showcase Pedestal */}
        <div className="arena-showcase-pedestal">
          <div className="arena-showcase-header">
            <button
              type="button"
              className="arena-league-pill arena-league-trigger"
              title="Lig & Rütbe Yolu"
              onClick={onOpenRankRoadmap}
            >
              <LeagueShieldArt size={15} color={league.color} />
              <span className="arena-league-text tabular-nums">
                {getLocalizedLeagueName(language, league.id, league.name)} • {profile.vsRating}
              </span>
            </button>

            {onOpenPiggyBank ? (
              <button
                type="button"
                className={`arena-swap-pill arena-swap-trigger arena-piggy-pill tabular-nums${piggyReady ? ' is-ready' : ''}`}
                onClick={onOpenPiggyBank}
                title={t(language, 'home_piggy_bank')}
                aria-label={`${t(language, 'home_piggy_bank')}: ${piggy.storedTrophies}`}
              >
                <TreasureChestIcon size={14} />
                <span>{piggy.storedTrophies}</span>
              </button>
            ) : (
              <button
                type="button"
                className="arena-swap-pill arena-swap-trigger arena-weekly-pill tabular-nums"
                onClick={onOpenLeaderboard}
                title={t(language, 'home_weekly')}
                aria-label={`${t(language, 'home_weekly')} • ${countdown}`}
              >
                <TimerClockIcon size={14} color="#F59E0B" />
                <span>{countdown}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            className="arena-showcase-window"
            style={{ backgroundImage: `url('${activeTheme.imageUrl}')` }}
            aria-label={`${t(language, 'home_themes')}: ${activeTheme.name}`}
            onClick={onOpenShop}
          >
            <div className="arena-showcase-bottom">
              <div className="arena-showcase-title font-display game-stroke">
                {getLocalizedThemeName(language, activeTheme.id, activeTheme.name)}
              </div>
              <span className="arena-themes-chip" aria-hidden="true">
                <span>{t(language, 'home_themes')}</span>
                <ChevronRightIcon size={12} color="#E0F2FE" />
              </span>
            </div>
          </button>

          <div className="home-stats-dock">
            <div className="home-stat-cell">
              <span className="home-stat-label">
                <AwardMedalIcon size={13} color="#FDE047" /> {t(language, 'home_best')}
              </span>
              <span className="home-stat-val tabular-nums" style={{ color: '#fde047' }}>
                {formatNumber(language, profile.bestClassicScore)}
              </span>
            </div>
            <button
              type="button"
              className="home-stat-cell home-stat-cell-btn"
              onClick={onOpenLeaderboard}
              title={`${t(language, 'home_weekly')} • ${countdown}`}
              aria-label={`${t(language, 'home_weekly')}: ${formatNumber(language, profile.weeklyBestScore)}`}
            >
              <span className="home-stat-label">
                <FlameStreakIcon size={13} color="#FB923C" /> {t(language, 'home_weekly')}
              </span>
              <span className="home-stat-val tabular-nums" style={{ color: '#7dd3fc' }}>
                {formatNumber(language, profile.weeklyBestScore)}
              </span>
            </button>
          </div>
        </div>

        {/* Right Rail (max 3 squircle tiles 52x52px) */}
        {unlockDailyAndAdventure && (
          <div className="home-side-rail home-side-rail--right">
            {unlockVeteranFeatures && (
              <button
                type="button"
                className="home-rail-tile event"
                onClick={onStartLiveEvent}
                title={`${liveEvent.badgeText} — ${liveEvent.title}`}
                aria-label={`${liveEvent.title}${!liveEventProg.milestoneClaimed ? ` (+${liveEvent.rewardTrophies})` : ''}`}
              >
                {!liveEventProg.milestoneClaimed && (
                  <span className="home-rail-pill gold tabular-nums">+{liveEvent.rewardTrophies}</span>
                )}
                <FlameStreakIcon size={22} color={liveEvent.accent} />
                <span className="home-rail-tag">{liveEvent.title}</span>
              </button>
            )}

            {unlockWheelAndPass && onOpenLuckyWheel && (
              <button
                type="button"
                className="home-rail-tile event"
                onClick={onOpenLuckyWheel}
                title={t(language, 'home_lucky_wheel')}
                aria-label={t(language, 'home_lucky_wheel')}
              >
                {freeSpinReady && (
                  <span className="home-rail-pill free">{t(language, 'home_free_tag')}</span>
                )}
                <SparkleMagicIcon size={22} color="#FDE047" />
                <span className="home-rail-tag">{t(language, 'home_lucky_wheel')}</span>
              </button>
            )}

            {unlockVeteranFeatures && onOpenFlashDeal && (
              <button
                type="button"
                className="home-rail-tile deal"
                onClick={() => onOpenFlashDeal(flashDeal)}
                aria-label={`${t(language, 'shop_daily_deal')}: ${getLocalizedBundleName(language, flashDeal.id, flashDeal.name)} • ${formatTRY(flashDeal.priceTRY)} • ${flashCountdown}`}
                title={`${t(language, 'shop_daily_deal')} • ${getLocalizedBundleName(language, flashDeal.id, flashDeal.name)} • ${flashCountdown}`}
              >
                <span className="home-rail-pill deal tabular-nums">
                  {flashSavingsPct > 0 ? `-%${flashSavingsPct}` : flashCountdown}
                </span>
                <ShopBagGameIcon size={22} color="#38BDF8" />
                <span className="home-rail-tag tabular-nums">{formatTRY(flashDeal.priceTRY)}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Zone 3: Thumb-Zone Play Deck */}
      <div className="home-action-deck">
        <button type="button" className="btn-game btn-play-hero btn-shine-sweep" onClick={onStartClassic}>
          <ClassicInfiniteIcon size={25} color="#FEF9C3" />
          {t(language, 'home_classic_play')}
        </button>

        {unlockDailyAndAdventure && (
          <div className="home-secondary-deck">
            <button
              type="button"
              className="mode-tile-adventure home-adventure-tile"
              onClick={onStartAdventure}
            >
              <span className="home-adventure-tile-left">
                <SparkleMagicIcon size={18} color="#FEF08A" />
                <span className="mode-tile-title">{t(language, 'home_adventure')}</span>
              </span>
              <span className="home-adventure-tile-right">
                <span className="mode-tile-sub tabular-nums">
                  {profile.completedLevels.length}/{ADVENTURE_LEVELS.length}
                </span>
                <ChevronRightIcon size={16} color="#E0F2FE" />
              </span>
            </button>

            {onOpenInventory && (
              <button
                type="button"
                className="home-inventory-squircle"
                onClick={onOpenInventory}
                aria-label={`Envanter: ${totalPotions} İksir${activeBuffCount > 0 ? ` • ${activeBuffCount} AKTİF` : ''}`}
                title={`${totalPotions} İksir${activeBuffCount > 0 ? ` • ${activeBuffCount} AKTİF` : ''}`}
              >
                {(activeBuffCount > 0 || totalPotions > 0) && (
                  <span className={`home-inventory-badge tabular-nums${activeBuffCount > 0 ? ' is-active' : ''}`}>
                    {activeBuffCount > 0 ? `${activeBuffCount} AKTİF` : `×${totalPotions}`}
                  </span>
                )}
                <Backpack3DIcon size={26} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
