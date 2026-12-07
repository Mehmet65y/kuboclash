import React from 'react';
import { sound } from '../render/audio';
import { formatVsSeasonLabel, getVsSeasonId, PlayerProfile } from '../systems/economy';
import { formatTRY, KUBO_PASS_GOLD_BUNDLE } from '../systems/storeBundles';
import {
  countClaimableKuboPassRewards,
  getKuboPassLevel,
  KUBO_PASS_GOLD_COST,
  KUBO_PASS_MAX_TIER,
  KUBO_PASS_TIERS,
  KUBO_PASS_XP_PER_TIER,
  KuboPassReward,
  syncKuboPassState,
} from '../systems/kuboPass';
import { GameButton } from './components/StudioUI';
import {
  AbilityIconArt,
  CheckTickIcon,
  CloseCrossIcon,
  CrownTierIcon,
  LockPadIcon,
  SparkleMagicIcon,
  TreasureChestIcon,
  TrophyArt,
} from './GameIcons';

interface KuboPassModalProps {
  profile: PlayerProfile;
  billingBusy?: boolean;
  onClose: () => void;
  onUnlockGold: () => void;
  onPurchaseGoldIap: () => void;
  onClaimTier: (tier: number, track: 'free' | 'gold') => void;
  onClaimAll?: () => void;
}

const renderRewardIcon = (reward: KuboPassReward, isGold: boolean) => {
  if (reward.kind === 'ability' && reward.ability) {
    return <AbilityIconArt type={reward.ability} size={26} />;
  }
  if (reward.kind === 'theme') {
    return <TreasureChestIcon size={28} />;
  }
  if (reward.kind === 'skin') {
    const swatch =
      reward.skinId === 'crystal'
        ? '#38BDF8'
        : reward.skinId === 'emerald'
          ? '#34D399'
          : '#FACC15';
    return (
      <span
        className="pass-skin-swatch"
        style={{ background: swatch }}
        aria-hidden="true"
      />
    );
  }
  return isGold ? <CrownTierIcon size={25} color="#FDE047" /> : <TrophyArt size={24} />;
};

export const KuboPassModal: React.FC<KuboPassModalProps> = ({
  profile,
  billingBusy = false,
  onClose,
  onUnlockGold,
  onPurchaseGoldIap,
  onClaimTier,
  onClaimAll,
}) => {
  const seasonId = getVsSeasonId();
  const pass = syncKuboPassState(profile.kuboPass, seasonId);
  const currentLevel = getKuboPassLevel(pass.xp);
  const xpInCurrentLevel = pass.xp % KUBO_PASS_XP_PER_TIER;
  const pct =
    currentLevel >= KUBO_PASS_MAX_TIER
      ? 100
      : Math.round((xpInCurrentLevel / KUBO_PASS_XP_PER_TIER) * 100);
  const claimableTotal = countClaimableKuboPassRewards(profile, seasonId);

  const handleClaimAll = () => {
    if (onClaimAll) {
      onClaimAll();
      return;
    }
    for (const spec of KUBO_PASS_TIERS) {
      if (pass.xp < spec.xpRequired) break;
      if (!pass.claimedFreeTiers.includes(spec.tier)) {
        onClaimTier(spec.tier, 'free');
      }
      if (pass.goldUnlocked && !pass.claimedGoldTiers.includes(spec.tier)) {
        onClaimTier(spec.tier, 'gold');
      }
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-enter vault-modal pass-vault-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* AAA Royal Vault Header */}
        <div className="vault-header">
          <div className="vault-title-cluster">
            <div className="vault-emblem-badge">
              <CrownTierIcon size={26} color="#FDE047" />
            </div>
            <div>
              <div className="vault-eyebrow">SEZON BİLETİ • {formatVsSeasonLabel(seasonId).toUpperCase()}</div>
              <h2 className="vault-title font-display">KUBO PASS</h2>
            </div>
          </div>
          <button type="button" className="vault-close-btn" onClick={onClose} aria-label="Kapat">
            <CloseCrossIcon size={18} />
          </button>
        </div>

        {/* Segmented Level Shield + Glossy XP Bar */}
        <div className="pass-xp-stage">
          <div className="pass-level-crest tabular-nums">
            <span className="pass-level-num">{currentLevel}</span>
            <span className="pass-level-cap">/{KUBO_PASS_MAX_TIER}</span>
          </div>
          <div className="pass-xp-bar-col">
            <div className="pass-xp-bar-labels">
              <span>{currentLevel >= KUBO_PASS_MAX_TIER ? 'SEZON TAMAMLANDI' : 'SONRAKİ ÖDÜL'}</span>
              <span className="tabular-nums">
                {currentLevel >= KUBO_PASS_MAX_TIER
                  ? `${pass.xp} XP`
                  : `${xpInCurrentLevel}/${KUBO_PASS_XP_PER_TIER} XP`}
              </span>
            </div>
            <div className="pass-xp-tube">
              <div className="pass-xp-tube-fill" style={{ width: `${Math.max(6, pct)}%` }} />
            </div>
          </div>
        </div>

        {/* Royal Gold Pass Dual-Purchase Upsell (Real Money TL + Trophies) */}
        {!pass.goldUnlocked ? (
          <div className="pass-gold-banner dual">
            <div className="pass-gold-banner-left">
              <TreasureChestIcon size={32} />
              <div>
                <div className="font-display" style={{ fontSize: 14.5, fontWeight: 700, color: '#451a03' }}>
                  ALTIN PASS KİLİDİNİ AÇ
                </div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#78350f' }}>
                  3 blok görünümü, Altın İmparatorluk &amp; +50 Anında Kupa!
                </div>
              </div>
            </div>
            <div className="pass-gold-buy-actions">
              <GameButton
                variant="green"
                disabled={billingBusy}
                style={{ padding: '8px 12px', fontSize: 12.5, flex: 1 }}
                onClick={() => {
                  sound.playClick();
                  onPurchaseGoldIap();
                }}
              >
                {billingBusy ? 'İşleniyor...' : `${formatTRY(KUBO_PASS_GOLD_BUNDLE.priceTRY)} Al`}
              </GameButton>
              <GameButton
                variant="blue"
                disabled={billingBusy || profile.trophies < KUBO_PASS_GOLD_COST}
                className="tabular-nums"
                style={{ padding: '8px 12px', fontSize: 12.5, flex: 1 }}
                onClick={() => {
                  sound.playClick();
                  onUnlockGold();
                }}
              >
                {KUBO_PASS_GOLD_COST} <TrophyArt size={13} /> Aç
              </GameButton>
            </div>
          </div>
        ) : (
          <div className="pass-gold-active-strip">
            <SparkleMagicIcon size={15} color="#451A03" />
            <span>ALTIN PASS AKTİF — ÇİFT ÖDÜL YOLU AÇIK</span>
          </div>
        )}

        {/* Track Column Headers */}
        <div className="pass-columns-head">
          <span className="pass-col-pill gold">ALTIN PASS</span>
          <span className="pass-col-spine-label">SEVİYE</span>
          <span className="pass-col-pill free">ÜCRETSİZ</span>
        </div>

        {/* 20-Tier Royal Timeline */}
        <div className="pass-timeline-scroll">
          {KUBO_PASS_TIERS.map((spec) => {
            const unlocked = pass.xp >= spec.xpRequired;
            const freeClaimed = pass.claimedFreeTiers.includes(spec.tier);
            const goldClaimed = pass.claimedGoldTiers.includes(spec.tier);
            const goldReady = unlocked && pass.goldUnlocked && !goldClaimed;
            const freeReady = unlocked && !freeClaimed;

            return (
              <div key={spec.tier} className={`pass-tier-row ${unlocked ? 'unlocked' : ''}`}>
                {/* Left: Gold Track Pedestal */}
                <button
                  type="button"
                  className={`pass-pedestal gold ${goldClaimed ? 'claimed' : goldReady ? 'ready' : 'locked'}`}
                  disabled={!goldReady}
                  onClick={() => {
                    sound.playClick();
                    onClaimTier(spec.tier, 'gold');
                  }}
                >
                  <div className="pass-pedestal-icon">
                    {renderRewardIcon(spec.goldReward, true)}
                  </div>
                  <div className="pass-pedestal-meta">
                    <span className="pass-pedestal-name">{spec.goldReward.label}</span>
                    <span className="pass-pedestal-action">
                      {goldClaimed ? (
                        <CheckTickIcon size={13} color="#16A34A" />
                      ) : goldReady ? (
                        <span className="pass-claim-pill">AL</span>
                      ) : (
                        <LockPadIcon size={12} color="#B45309" />
                      )}
                    </span>
                  </div>
                </button>

                {/* Center: Lit Vertical Spine & Tier Node */}
                <div className="pass-spine-col">
                  <div className={`pass-spine-line ${unlocked ? 'lit' : ''}`} />
                  <div className={`pass-tier-node tabular-nums ${unlocked ? 'lit' : ''}`}>
                    {spec.tier}
                  </div>
                </div>

                {/* Right: Free Track Pedestal */}
                <button
                  type="button"
                  className={`pass-pedestal free ${freeClaimed ? 'claimed' : freeReady ? 'ready' : 'locked'}`}
                  disabled={!freeReady}
                  onClick={() => {
                    sound.playClick();
                    onClaimTier(spec.tier, 'free');
                  }}
                >
                  <div className="pass-pedestal-icon">
                    {renderRewardIcon(spec.freeReward, false)}
                  </div>
                  <div className="pass-pedestal-meta">
                    <span className="pass-pedestal-name">{spec.freeReward.label}</span>
                    <span className="pass-pedestal-action">
                      {freeClaimed ? (
                        <CheckTickIcon size={13} color="#16A34A" />
                      ) : freeReady ? (
                        <span className="pass-claim-pill">AL</span>
                      ) : (
                        <LockPadIcon size={12} color="#475569" />
                      )}
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {claimableTotal > 0 && (
          <GameButton
            variant="green"
            style={{ width: '100%', padding: '12px 16px', fontSize: 15 }}
            onClick={() => {
              sound.playClick();
              handleClaimAll();
            }}
          >
            <TreasureChestIcon size={18} />
            Tüm Hazır Ödülleri Al ({claimableTotal})
          </GameButton>
        )}
      </div>
    </div>
  );
};
