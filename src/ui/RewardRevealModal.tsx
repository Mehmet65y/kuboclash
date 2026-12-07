import React from 'react';
import { AbilityType } from '../engine/types';
import { sound } from '../render/audio';
import { GameButton } from './components/StudioUI';
import {
  AbilityIconArt,
  CrownTierIcon,
  SparkleMagicIcon,
  TreasureChestIcon,
  TrophyArt,
} from './GameIcons';

export interface RewardRevealItem {
  kind: 'trophies' | 'ability' | 'skin' | 'theme' | 'pass';
  label: string;
  ability?: AbilityType;
  skinId?: string;
}

export interface RewardRevealPayload {
  title: string;
  subtitle: string;
  items: RewardRevealItem[];
}

interface RewardRevealModalProps {
  payload: RewardRevealPayload;
  onClose: () => void;
}

const renderHeroIcon = (item: RewardRevealItem) => {
  if (item.kind === 'ability' && item.ability) {
    return <AbilityIconArt type={item.ability} size={52} />;
  }
  if (item.kind === 'theme' || item.kind === 'pass') {
    return <CrownTierIcon size={54} color="#FDE047" />;
  }
  if (item.kind === 'skin') {
    const swatch =
      item.skinId === 'crystal'
        ? '#38BDF8'
        : item.skinId === 'emerald'
          ? '#34D399'
          : '#FACC15';
    return (
      <span
        className="reward-reveal-skin-cube"
        style={{ background: swatch }}
        aria-hidden="true"
      />
    );
  }
  return <TrophyArt size={52} />;
};

export const RewardRevealModal: React.FC<RewardRevealModalProps> = ({ payload, onClose }) => {
  const lead = payload.items[0] ?? { kind: 'trophies' as const, label: 'Ödül' };
  const isMulti = payload.items.length > 1;

  return (
    <div className="modal-backdrop reward-reveal-backdrop" onClick={onClose}>
      <div
        className="modal-card reward-reveal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="reward-reveal-stage">
          <div className="reward-reveal-rays" aria-hidden="true" />
          <div className="reward-reveal-ring" aria-hidden="true" />
          <span className="reward-spark s1" aria-hidden="true" />
          <span className="reward-spark s2" aria-hidden="true" />
          <span className="reward-spark s3" aria-hidden="true" />
          <span className="reward-spark s4" aria-hidden="true" />
          <div className="reward-reveal-hero-icon">
            {isMulti ? <TreasureChestIcon size={56} opened /> : renderHeroIcon(lead)}
          </div>
        </div>

        <div className="reward-reveal-eyebrow">
          <SparkleMagicIcon size={14} color="#FDE047" />
          <span>ÖDÜL KAZANILDI!</span>
        </div>

        <h2 className="font-display reward-reveal-title">{payload.title}</h2>
        <p className="reward-reveal-subtitle">{payload.subtitle}</p>

        <div className="reward-reveal-chips">
          {payload.items.slice(0, 6).map((item, idx) => (
            <div
              key={`${item.label}-${idx}`}
              className="reward-reveal-chip"
              style={{ animationDelay: `${80 + idx * 55}ms` }}
            >
              {item.kind === 'ability' && item.ability ? (
                <AbilityIconArt type={item.ability} size={18} />
              ) : item.kind === 'skin' || item.kind === 'theme' || item.kind === 'pass' ? (
                <CrownTierIcon size={17} color="#FDE047" />
              ) : (
                <TrophyArt size={17} />
              )}
              <span>{item.label}</span>
            </div>
          ))}
          {payload.items.length > 6 && (
            <div className="reward-reveal-chip tabular-nums">
              +{payload.items.length - 6} Ödül Daha
            </div>
          )}
        </div>

        <div className="modal-sticky-footer slate">
          <GameButton
            variant="gold"
            style={{ width: '100%', minHeight: 48, padding: '13px 18px', fontSize: 16 }}
            onClick={() => {
              sound.playClick();
              onClose();
            }}
          >
            Harika! Topla
          </GameButton>
        </div>
      </div>
    </div>
  );
};
