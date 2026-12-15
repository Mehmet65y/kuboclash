import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Globe,
  Mail,
  Settings,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { AppLanguage, SUPPORTED_LANGUAGES, t } from '../systems/i18n';
import { APP_VERSION, GraphicsQuality, SUPPORT_EMAIL } from '../systems/preferences';
import { openAdPrivacyOptions } from '../systems/rewardedAds';
import { CloseCrossIcon, MusicNoteIcon, SoundOffIcon, SoundOnIcon } from './GameIcons';

type SettingsTab = 'audio' | 'language' | 'account';

interface SettingsModalProps {
  musicEnabled: boolean;
  musicVolume: number;
  soundEnabled: boolean;
  sfxVolume: number;
  hapticsEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  language: AppLanguage;
  playerId: string;
  onToggleMusic: () => void;
  onChangeMusicVolume: (val: number) => void;
  onToggleSound: () => void;
  onChangeSfxVolume: (val: number) => void;
  onToggleHaptics: () => void;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  onSelectLanguage: (lang: AppLanguage) => void;
  onRateGame: () => void;
  onResetProgress: () => void;
  onToast: (msg: string, tone?: 'success' | 'error' | 'warning') => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  musicEnabled,
  musicVolume,
  soundEnabled,
  sfxVolume,
  hapticsEnabled,
  graphicsQuality,
  language,
  playerId,
  onToggleMusic,
  onChangeMusicVolume,
  onToggleSound,
  onChangeSfxVolume,
  onToggleHaptics,
  onChangeGraphicsQuality,
  onSelectLanguage,
  onRateGame,
  onResetProgress,
  onToast,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('audio');
  const [copiedId, setCopiedId] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (resetConfirmOpen) {
          setResetConfirmOpen(false);
        } else {
          onClose();
        }
      }
    };
    const onCloseLocalModal = (e: Event) => {
      if (resetConfirmOpen) {
        e.preventDefault();
        setResetConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('kuboclash:close-local-modal', onCloseLocalModal);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('kuboclash:close-local-modal', onCloseLocalModal);
    };
  }, [onClose, resetConfirmOpen]);

  const handleCopyId = () => {
    try {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(playerId);
      }
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleSupport = () => {
    try {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(SUPPORT_EMAIL);
      }
    } catch {
      // Ignore clipboard restriction
    }
    onToast(t(language, 'settings_support_copied', SUPPORT_EMAIL), 'success');
    if (typeof window !== 'undefined') {
      window.location.href = `mailto:${SUPPORT_EMAIL}?subject=KuboClash%20Support%20(${encodeURIComponent(playerId)})`;
    }
  };

  const handleAdPrivacy = async () => {
    const res = await openAdPrivacyOptions();
    if (res === 'unavailable') {
      onToast(t(language, 'settings_ad_preferences_unavailable'), 'warning');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-enter"
        style={{
          maxWidth: 440,
          padding: '18px 16px 18px',
          maxHeight: '88dvh',
          overflowY: 'auto',
          gap: 14,
          background: 'linear-gradient(180deg, #0b1638 0%, #112250 100%)',
          border: '1.5px solid rgba(96, 165, 250, 0.36)',
          boxShadow: '0 24px 60px rgba(2, 6, 23, 0.8), inset 0 1px 0 rgba(147, 197, 253, 0.2)',
          color: '#f8fafc',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 13,
                background: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 16px rgba(37, 99, 235, 0.45)',
              }}
            >
              <Settings size={21} color="#ffffff" />
            </div>
            <div>
              <h2 className="font-display" style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#f8fafc', letterSpacing: '0.01em' }}>
                {t(language, 'settings_title')}
              </h2>
              <div style={{ fontSize: 11.5, color: '#93c5fd', fontWeight: 700 }}>
                {t(language, 'settings_version', APP_VERSION)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t(language, 'common_close')}
            style={{
              minWidth: 48,
              minHeight: 48,
              borderRadius: 13,
              border: '1px solid rgba(148, 163, 184, 0.25)',
              background: 'rgba(15, 23, 42, 0.72)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <CloseCrossIcon size={18} color="#e2e8f0" />
          </button>
        </div>

        {/* Modern 3-Segment Navigation Bar */}
        <div
          role="tablist"
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 6,
            padding: 5,
            borderRadius: 15,
            background: 'rgba(7, 13, 34, 0.78)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
          }}
        >
          {(
            [
              { id: 'audio', icon: <Volume2 size={15} />, label: t(language, 'settings_tab_audio') },
              { id: 'language', icon: <Globe size={15} />, label: t(language, 'settings_tab_language') },
              { id: 'account', icon: <UserCheck size={15} />, label: t(language, 'settings_tab_account') },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  minHeight: 44,
                  padding: '6px 8px',
                  borderRadius: 11,
                  border: active ? '1px solid rgba(250, 204, 21, 0.55)' : '1px solid transparent',
                  background: active
                    ? 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)'
                    : 'transparent',
                  color: active ? '#ffffff' : '#94a3b8',
                  fontSize: 'clamp(11px, 2.8vw, 12.5px)',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: 'pointer',
                  boxShadow: active ? '0 4px 12px rgba(37, 99, 235, 0.35)' : 'none',
                  transition: 'all 140ms ease',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: AUDIO & GRAPHICS */}
        {activeTab === 'audio' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%' }}>
            <SettingSliderCard
              icon={<MusicNoteIcon size={18} color={musicEnabled ? '#fde047' : '#94a3b8'} />}
              title={t(language, 'settings_music')}
              subtitle={t(language, 'settings_music_desc')}
              enabled={musicEnabled}
              volume={musicVolume}
              accent="#facc15"
              volumeLabel={t(language, 'settings_volume')}
              onLabel={t(language, 'common_on')}
              offLabel={t(language, 'common_off')}
              onToggle={onToggleMusic}
              onChangeVolume={onChangeMusicVolume}
            />

            <SettingSliderCard
              icon={
                soundEnabled ? (
                  <SoundOnIcon size={18} color="#38bdf8" />
                ) : (
                  <SoundOffIcon size={18} color="#94a3b8" />
                )
              }
              title={t(language, 'settings_sfx')}
              subtitle={t(language, 'settings_sfx_desc')}
              enabled={soundEnabled}
              volume={sfxVolume}
              accent="#38bdf8"
              volumeLabel={t(language, 'settings_volume')}
              onLabel={t(language, 'common_on')}
              offLabel={t(language, 'common_off')}
              onToggle={onToggleSound}
              onChangeVolume={onChangeSfxVolume}
            />

            <button
              type="button"
              onClick={onToggleHaptics}
              aria-pressed={hapticsEnabled}
              style={glassRowStyle}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                <div style={iconBoxStyle}>
                  <Smartphone size={18} color={hapticsEnabled ? '#34d399' : '#94a3b8'} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#f8fafc' }}>
                    {t(language, 'settings_haptics')}
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>
                    {t(language, 'settings_haptics_desc')}
                  </div>
                </div>
              </div>
              <SwitchPill enabled={hapticsEnabled} label={hapticsEnabled ? t(language, 'common_on') : t(language, 'common_off')} />
            </button>

            <div style={{ ...glassRowStyle, cursor: 'default' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                <div style={iconBoxStyle}>
                  <Sparkles size={18} color="#a78bfa" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#f8fafc' }}>
                    {t(language, 'settings_graphics')}
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>
                    {t(language, 'settings_graphics_desc')}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                {(['high', 'eco'] as const).map((q) => {
                  const active = graphicsQuality === q;
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChangeGraphicsQuality(q)}
                      style={{
                        minHeight: 38,
                        minWidth: 58,
                        padding: '0 10px',
                        borderRadius: 10,
                        border: active ? '1.5px solid #a78bfa' : '1px solid rgba(148,163,184,0.22)',
                        background: active ? 'rgba(139, 92, 246, 0.34)' : 'rgba(30, 41, 59, 0.8)',
                        color: active ? '#f5f3ff' : '#cbd5e1',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {q === 'high'
                        ? t(language, 'settings_graphics_high')
                        : t(language, 'settings_graphics_eco')}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LANGUAGE PICKER (NO FLAGS) */}
        {activeTab === 'language' && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12, color: '#cbd5e1', fontWeight: 700, paddingInline: 2 }}>
              {t(language, 'settings_language_desc')}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 8,
              }}
            >
              {SUPPORTED_LANGUAGES.map((opt) => {
                const active = opt.code === language;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => onSelectLanguage(opt.code)}
                    dir={opt.rtl ? 'rtl' : 'ltr'}
                    style={{
                      minHeight: 48,
                      padding: '8px 12px',
                      borderRadius: 12,
                      border: active
                        ? '1.5px solid #facc15'
                        : '1px solid rgba(148, 163, 184, 0.2)',
                      background: active
                        ? 'linear-gradient(135deg, rgba(250, 204, 21, 0.22), rgba(234, 179, 8, 0.12))'
                        : 'rgba(15, 23, 42, 0.65)',
                      color: active ? '#fef08a' : '#e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      fontSize: 'clamp(12px, 3vw, 13.5px)',
                      fontWeight: active ? 800 : 700,
                      cursor: 'pointer',
                      boxShadow: active ? '0 0 14px rgba(250, 204, 21, 0.18)' : 'none',
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {opt.nativeName}
                    </span>
                    {active && <Check size={15} color="#facc15" style={{ flexShrink: 0 }} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: ACCOUNT, PRIVACY & SUPPORT */}
        {activeTab === 'account' && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              <button type="button" onClick={onRateGame} style={actionChipStyle}>
                <Star size={15} color="#facc15" />
                <span>{t(language, 'settings_rate_game')}</span>
              </button>
              <button type="button" onClick={handleSupport} style={actionChipStyle}>
                <Mail size={15} color="#38bdf8" />
                <span>{t(language, 'settings_support')}</span>
              </button>
              <button type="button" onClick={handleAdPrivacy} style={actionChipStyle}>
                <Sliders size={15} color="#a78bfa" />
                <span>{t(language, 'settings_ad_preferences')}</span>
              </button>
              <a
                href="/privacy.html"
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...actionChipStyle, textDecoration: 'none' }}
              >
                <ShieldCheck size={15} color="#34d399" />
                <span>{t(language, 'settings_privacy_policy')}</span>
              </a>
            </div>

            <button
              type="button"
              onClick={handleCopyId}
              style={{
                ...glassRowStyle,
                minHeight: 48,
                padding: '10px 14px',
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#cbd5e1' }}>
                {t(language, 'settings_player_id')}: <strong style={{ color: '#f8fafc' }}>{playerId}</strong>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 800, color: copiedId ? '#34d399' : '#93c5fd' }}>
                {copiedId ? <Check size={14} /> : <Copy size={14} />}
                {copiedId ? t(language, 'settings_copied') : 'ID'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              style={{
                minHeight: 48,
                width: '100%',
                padding: '10px 14px',
                borderRadius: 13,
                border: '1px solid rgba(248, 113, 113, 0.5)',
                background: 'linear-gradient(135deg, rgba(185, 28, 28, 0.85), rgba(153, 27, 27, 0.9))',
                color: '#fef2f2',
                fontSize: 13,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
              }}
            >
              <Trash2 size={15} />
              {t(language, 'settings_reset_progress')}
            </button>
          </div>
        )}
      </div>

      {/* Double Confirmation for Progress Reset (Opaque Dark Card + Darkened Backdrop) */}
      {resetConfirmOpen && (
        <div
          className="modal-backdrop"
          style={{
            zIndex: 140,
            background: 'rgba(2, 6, 23, 0.86)',
            backdropFilter: 'blur(8px)',
          }}
          onClick={(e) => {
            e.stopPropagation();
            setResetConfirmOpen(false);
          }}
        >
          <div
            className="modal-enter"
            style={{
              width: '100%',
              maxWidth: 356,
              padding: '22px 18px',
              borderRadius: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              backgroundColor: '#0f172a',
              background: 'linear-gradient(180deg, #0f172a 0%, #172554 100%)',
              border: '2px solid rgba(248, 113, 113, 0.65)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.85)',
              color: '#f8fafc',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
              <AlertTriangle size={22} color="#f87171" />
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: '#fef2f2' }}>
                {t(language, 'settings_reset_title')}
              </h3>
            </div>
            <p style={{ margin: 0, fontSize: 13, color: '#e2e8f0', fontWeight: 600, lineHeight: 1.5 }}>
              {t(language, 'settings_reset_confirm_msg')}
            </p>
            <div style={{ display: 'flex', gap: 8, width: '100%' }}>
              <button
                type="button"
                className="btn-game btn-slate"
                style={{ flex: 1, minHeight: 48 }}
                onClick={() => setResetConfirmOpen(false)}
              >
                {t(language, 'common_cancel')}
              </button>
              <button
                type="button"
                className="btn-game btn-danger"
                style={{ flex: 1, minHeight: 48 }}
                onClick={() => {
                  setResetConfirmOpen(false);
                  onResetProgress();
                }}
              >
                {t(language, 'settings_reset_confirm_btn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const glassRowStyle: React.CSSProperties = {
  minHeight: 58,
  width: '100%',
  padding: '10px 12px',
  borderRadius: 15,
  border: '1px solid rgba(148, 163, 184, 0.18)',
  background: 'rgba(15, 23, 42, 0.72)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 10,
  cursor: 'pointer',
  textAlign: 'start',
};

const iconBoxStyle: React.CSSProperties = {
  width: 38,
  height: 38,
  borderRadius: 11,
  background: 'rgba(30, 41, 59, 0.9)',
  border: '1px solid rgba(148, 163, 184, 0.14)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
};

const actionChipStyle: React.CSSProperties = {
  minHeight: 48,
  padding: '8px 10px',
  borderRadius: 12,
  border: '1px solid rgba(148, 163, 184, 0.22)',
  background: 'rgba(15, 23, 42, 0.72)',
  color: '#f1f5f9',
  fontSize: 'clamp(11.5px, 2.8vw, 12.5px)',
  fontWeight: 700,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  cursor: 'pointer',
  textAlign: 'center',
};

const SwitchPill: React.FC<{ enabled: boolean; label: string }> = ({ enabled, label }) => (
  <span
    style={{
      minWidth: 64,
      height: 32,
      borderRadius: 999,
      padding: '0 10px',
      background: enabled ? 'linear-gradient(135deg, #22c55e, #16a34a)' : 'rgba(51, 65, 85, 0.9)',
      border: enabled ? '1px solid rgba(134, 239, 172, 0.55)' : '1px solid rgba(148, 163, 184, 0.25)',
      color: '#ffffff',
      fontSize: 11.5,
      fontWeight: 800,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    {label}
  </span>
);

interface SettingSliderCardProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  enabled: boolean;
  volume: number;
  accent: string;
  volumeLabel: string;
  onLabel: string;
  offLabel: string;
  onToggle: () => void;
  onChangeVolume: (val: number) => void;
}

const SettingSliderCard: React.FC<SettingSliderCardProps> = ({
  icon,
  title,
  subtitle,
  enabled,
  volume,
  accent,
  volumeLabel,
  onLabel,
  offLabel,
  onToggle,
  onChangeVolume,
}) => {
  const safeVolume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0;
  const volumePercent = Math.round(safeVolume * 100);
  return (
    <div
      style={{
        width: '100%',
        padding: '11px 12px',
        borderRadius: 15,
        border: '1px solid rgba(148, 163, 184, 0.18)',
        background: 'rgba(15, 23, 42, 0.72)',
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
      }}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={enabled}
        style={{
          width: '100%',
          padding: 0,
          minHeight: 40,
          border: 'none',
          background: 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          cursor: 'pointer',
          textAlign: 'start',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
          <div style={iconBoxStyle}>{icon}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: '#f8fafc' }}>{title}</div>
            <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>{subtitle}</div>
          </div>
        </div>
        <SwitchPill enabled={enabled} label={enabled ? onLabel : offLabel} />
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingInlineStart: 4 }}>
        <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700, minWidth: 52 }}>
          {volumeLabel}
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={volumePercent}
          disabled={!enabled}
          aria-label={`${title} ${volumeLabel}`}
          onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
          style={{ flex: 1, accentColor: accent, cursor: enabled ? 'pointer' : 'not-allowed' }}
        />
        <span
          className="tabular-nums"
          style={{
            fontSize: 11.5,
            fontWeight: 800,
            color: enabled ? '#f8fafc' : '#64748b',
            minWidth: 36,
            textAlign: 'end',
          }}
        >
          {volumePercent}%
        </span>
      </div>
    </div>
  );
};
