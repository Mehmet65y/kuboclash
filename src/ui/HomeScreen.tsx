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
  onStartClassic: () => void;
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
  onStartClassic,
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

  return (
    <div className="home-stage">
      {/* Airy Royal Blue Top Lockup: Crest + Wordmark + Weekly & Daily Ribbons */}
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
        <div className="home-top-ribbons">
          <button type="button" className="weekly-ribbon" onClick={onOpenLeaderboard}>
            <TimerClockIcon size={14} color="#F59E0B" />
            <span>{t(language, 'home_weekly')}</span>
            <strong className="tabular-nums">{countdown}</strong>
          </button>
          <button type="button" className="daily-hub-ribbon" onClick={onOpenDailyHub}>
            <CalendarGiftIcon size={15} color="#38BDF8" />
            <span>{t(language, 'home_daily')}</span>
            {claimableDaily > 0 && <span className="daily-claim-badge tabular-nums">{claimableDaily}</span>}
          </button>
          <button type="button" className="kubo-pass-ribbon" onClick={onOpenKuboPass}>
            <CrownTierIcon size={15} color="#451A03" />
            <span className="tabular-nums">{t(language, 'home_pass')} {kuboPassLevel}/{KUBO_PASS_MAX_TIER}</span>
            {claimablePass > 0 && <span className="daily-claim-badge tabular-nums">{claimablePass}</span>}
          </button>
        </div>
      </div>

      {/* Unified 2-Region Center Hub: Sibling Showcase Controls + Curated .jpg Arena Window + Docked Stats */}
      <div className="arena-showcase-pedestal">
        <div className="arena-showcase-header">
          <button
            type="button"
            className="arena-league-pill arena-league-trigger"
            title="Lig & Rütbe Yolu"
            onClick={onOpenRankRoadmap}
          >
            <LeagueShieldArt size={16} color={league.color} />
            <span className="tabular-nums">{getLocalizedLeagueName(language, league.id, league.name)} • {profile.vsRating}</span>
          </button>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            {onOpenPiggyBank && (
              <button
                type="button"
                className="arena-swap-pill arena-swap-trigger tabular-nums"
                onClick={onOpenPiggyBank}
                title={t(language, 'home_piggy_bank')}
                style={{
                  background: piggyReady
                    ? 'linear-gradient(180deg, #fde047 0%, #f59e0b 100%)'
                    : 'rgba(15, 23, 42, 0.72)',
                  color: piggyReady ? '#451a03' : '#fde047',
                  borderColor: 'rgba(250, 204, 21, 0.5)',
                  padding: '0 9px',
                  gap: 4,
                }}
              >
                <TreasureChestIcon size={14} />
                <span>{piggy.storedTrophies}</span>
              </button>
            )}
            <button
              type="button"
              className="arena-swap-pill arena-swap-trigger"
              onClick={onOpenShop}
            >
              <span>{t(language, 'home_themes')}</span>
              <ChevronRightIcon size={13} color="#1d4ed8" />
            </button>
          </div>
        </div>

        <button
          type="button"
          className="arena-showcase-window"
          style={{ backgroundImage: `url('${activeTheme.imageUrl}')` }}
          aria-label={`Temalar: ${activeTheme.name}`}
          onClick={onOpenShop}
        >
          <div className="arena-showcase-bottom">
            <div className="font-display game-stroke" style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.08 }}>
              {getLocalizedThemeName(language, activeTheme.id, activeTheme.name)}
            </div>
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
          <div className="home-stat-cell home-stat-divider">
            <span className="home-stat-label">
              <FlameStreakIcon size={13} color="#FB923C" /> {t(language, 'home_weekly')}
            </span>
            <span className="home-stat-val tabular-nums" style={{ color: '#7dd3fc' }}>
              {formatNumber(language, profile.weeklyBestScore)}
            </span>
          </div>
          <div className="home-stat-cell">
            <span className="home-stat-label">
              <SparkleMagicIcon size={13} color="#34D399" /> {t(language, 'home_adventure')}
            </span>
            <span className="home-stat-val tabular-nums" style={{ color: '#6ee7b7' }}>
              {profile.completedLevels.length}/{ADVENTURE_LEVELS.length}
            </span>
          </div>
        </div>
      </div>

      {/* Compact Social Club & Limited-Time Live Event Strip */}
      <div className="home-live-strip">
        <button type="button" className="home-live-card club" onClick={onOpenClub}>
          {clubChestReady && <span className="mode-tile-alert-dot" aria-hidden="true" />}
          <div className="home-live-icon-box" aria-hidden="true">
            <UsersDuoIcon size={19} color="#7DD3FC" />
          </div>
          <div className="home-live-card-text">
            <span className="home-live-tag">{t(language, 'home_club')}</span>
            <strong>{club ? club.name : t(language, 'home_club_action')}</strong>
          </div>
        </button>

        <button type="button" className="home-live-card event" onClick={onStartLiveEvent}>
          <div className="home-live-icon-box" aria-hidden="true">
            <FlameStreakIcon size={19} color={liveEvent.accent} />
          </div>
          <div className="home-live-card-text">
            <span className="home-live-tag">{liveEvent.badgeText}</span>
            <strong>{liveEvent.title}</strong>
          </div>
          {!liveEventProg.milestoneClaimed && (
            <span className="home-event-prize tabular-nums">+{liveEvent.rewardTrophies}</span>
          )}
        </button>

        {onOpenLuckyWheel && (
          <button type="button" className="home-live-card event" onClick={onOpenLuckyWheel}>
            {freeSpinReady && <span className="mode-tile-alert-dot" aria-hidden="true" />}
            <div className="home-live-icon-box" aria-hidden="true">
              <SparkleMagicIcon size={19} color="#FDE047" />
            </div>
            <div className="home-live-card-text">
              <span className="home-live-tag">{freeSpinReady ? t(language, 'home_free_tag') : t(language, 'home_lucky_wheel')}</span>
              <strong>{t(language, 'home_lucky_wheel')}</strong>
            </div>
          </button>
        )}

        {onOpenInventory && (
          <button type="button" className="home-live-card club" onClick={onOpenInventory}>
            {(totalPotions > 0 || activeBuffCount > 0) && (
              <span className="mode-tile-alert-dot" aria-hidden="true" />
            )}
            <div className="home-live-icon-box" aria-hidden="true">
              <Backpack3DIcon size={20} />
            </div>
            <div className="home-live-card-text">
              <span className="home-live-tag">
                {activeBuffCount > 0 ? `${activeBuffCount} AKTİF` : 'ENVANTER'}
              </span>
              <strong className="tabular-nums">{totalPotions} İksir</strong>
            </div>
          </button>
        )}
      </div>

      {/* Flash Storefront Deal Strip (High-Converting 2026 Offer Banner) */}
      {onOpenFlashDeal && (
        <button type="button" className="home-flash-offer-bar" onClick={() => onOpenFlashDeal(flashDeal)}>
          <div className="home-flash-offer-icon">
            <ShopBagGameIcon size={18} />
          </div>
          <div className="home-flash-offer-text">
            <span className="home-flash-offer-tag tabular-nums">
              {t(language, 'shop_daily_deal')}{flashSavingsPct > 0 ? ` • -%${flashSavingsPct}` : ''} • {flashCountdown}
            </span>
            <strong>{getLocalizedBundleName(language, flashDeal.id, flashDeal.name)}</strong>
          </div>
          <span className="home-flash-offer-price tabular-nums">
            {formatTRY(flashDeal.priceTRY)}
          </span>
        </button>
      )}

      {/* Thumb-Zone Studio Play Deck: Dominant Royal Gold Hero CTA */}
      <div className="home-action-deck">
        <button type="button" className="btn-game btn-play-hero btn-shine-sweep" onClick={onStartClassic}>
          <ClassicInfiniteIcon size={25} color="#FEF9C3" />
          {t(language, 'home_classic_play')}
        </button>
      </div>
    </div>
  );
};
