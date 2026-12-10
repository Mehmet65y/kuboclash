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
} from 'lucide-react';
import { AppLanguage, SUPPORTED_LANGUAGES, t } from '../systems/i18n';
import { APP_VERSION, GraphicsQuality, SUPPORT_EMAIL } from '../systems/preferences';
import { openAdPrivacyOptions } from '../systems/rewardedAds';
import { CloseCrossIcon, MusicNoteIcon, SoundOffIcon, SoundOnIcon } from './GameIcons';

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
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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
          padding: '18px 16px 20px',
          maxHeight: '88dvh',
          overflowY: 'auto',
          gap: 12,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #38bdf8, #2563eb)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)',
              }}
            >
              <Settings size={20} color="#ffffff" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--ink-dark, #111e42)' }}>
                {t(language, 'settings_title')}
              </h2>
              <div style={{ fontSize: 11.5, color: 'var(--ink-mid, #243b6b)', fontWeight: 700 }}>
                {t(language, 'settings_audio_section')}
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
              border: '1px solid rgba(148,163,184,0.22)',
              background: 'rgba(15,23,42,0.75)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <CloseCrossIcon size={18} color="#cbd5e1" />
          </button>
        </div>

        {/* Audio & Volume Sliders */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, width: '100%' }}>
          <SettingSliderRow
            icon={<MusicNoteIcon size={18} color={musicEnabled ? '#fde047' : '#94a3b8'} />}
            title={t(language, 'settings_music')}
            subtitle={t(language, 'settings_music_desc')}
            enabled={musicEnabled}
            volume={musicVolume}
            volumeLabel={t(language, 'settings_volume')}
            onLabel={t(language, 'common_on')}
            offLabel={t(language, 'common_off')}
            onToggle={onToggleMusic}
            onChangeVolume={onChangeMusicVolume}
          />
          <SettingSliderRow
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
            volumeLabel={t(language, 'settings_volume')}
            onLabel={t(language, 'common_on')}
            offLabel={t(language, 'common_off')}
            onToggle={onToggleSound}
            onChangeVolume={onChangeSfxVolume}
          />

          {/* Haptics Toggle */}
          <button
            type="button"
            onClick={onToggleHaptics}
            aria-pressed={hapticsEnabled}
            style={rowCardStyle}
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
            <span style={pillStyle(hapticsEnabled)}>
              {hapticsEnabled ? t(language, 'common_on') : t(language, 'common_off')}
            </span>
          </button>

          {/* Graphics Quality Selector */}
          <div style={{ ...rowCardStyle, cursor: 'default' }}>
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
                      minHeight: 36,
                      minWidth: 56,
                      padding: '0 10px',
                      borderRadius: 10,
                      border: active ? '1.5px solid #a78bfa' : '1px solid rgba(148,163,184,0.2)',
                      background: active ? 'rgba(139, 92, 246, 0.28)' : 'rgba(30, 41, 59, 0.8)',
                      color: active ? '#ede9fe' : '#cbd5e1',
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

        {/* Language Picker (No Country Flags — Native Language Names Only) */}
        <div
          style={{
            width: '100%',
            background: 'rgba(15, 23, 42, 0.58)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            borderRadius: 16,
            padding: '12px 12px 13px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Globe size={16} color="#38bdf8" />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: '#f1f5f9' }}>
                {t(language, 'settings_language')}
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                {t(language, 'settings_language_desc')}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 7,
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
                    minHeight: 46,
                    padding: '6px 10px',
                    borderRadius: 11,
                    border: active
                      ? '1.5px solid #facc15'
                      : '1px solid rgba(148, 163, 184, 0.18)',
                    background: active
                      ? 'linear-gradient(135deg, rgba(250, 204, 21, 0.22), rgba(234, 179, 8, 0.12))'
                      : 'rgba(30, 41, 59, 0.72)',
                    color: active ? '#fef08a' : '#e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 'clamp(11.5px, 3vw, 13px)',
                    fontWeight: active ? 800 : 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {opt.nativeName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Support, Rate, Privacy, UMP Ad Choices & Reset */}
        <div
          style={{
            width: '100%',
            background: 'rgba(15, 23, 42, 0.58)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            borderRadius: 16,
            padding: '11px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 800, color: '#94a3b8' }}>
            {t(language, 'settings_privacy_section')}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 7 }}>
            <button type="button" onClick={onRateGame} style={actionChipStyle}>
              <Star size={14} color="#facc15" />
              <span>{t(language, 'settings_rate_game')}</span>
            </button>
            <button type="button" onClick={handleSupport} style={actionChipStyle}>
              <Mail size={14} color="#38bdf8" />
              <span>{t(language, 'settings_support')}</span>
            </button>
            <button type="button" onClick={handleAdPrivacy} style={actionChipStyle}>
              <Sliders size={14} color="#a78bfa" />
              <span>{t(language, 'settings_ad_preferences')}</span>
            </button>
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              style={{ ...actionChipStyle, textDecoration: 'none' }}
            >
              <ShieldCheck size={14} color="#34d399" />
              <span>{t(language, 'settings_privacy_policy')}</span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            style={{
              minHeight: 46,
              width: '100%',
              padding: '8px 12px',
              borderRadius: 11,
              border: '1px solid rgba(248, 113, 113, 0.45)',
              background: 'rgba(185, 28, 28, 0.85)',
              color: '#fef2f2',
              fontSize: 12.5,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              cursor: 'pointer',
            }}
          >
            <Trash2 size={14} />
            {t(language, 'settings_reset_progress')}
          </button>
        </div>

        {/* Footer: Player ID + Version */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
            paddingTop: 2,
          }}
        >
          <button
            type="button"
            onClick={handleCopyId}
            style={{
              minHeight: 40,
              padding: '6px 10px',
              borderRadius: 10,
              border: '1px solid rgba(148,163,184,0.18)',
              background: 'rgba(30,41,59,0.6)',
              color: '#cbd5e1',
              fontSize: 11,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              cursor: 'pointer',
            }}
          >
            {copiedId ? <Check size={13} color="#34d399" /> : <Copy size={13} color="#94a3b8" />}
            {t(language, 'settings_player_id')}: {copiedId ? t(language, 'settings_copied') : playerId}
          </button>

          <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>
            {t(language, 'settings_version', APP_VERSION)}
          </span>
        </div>
      </div>

      {/* Double Confirmation for Progress Reset */}
      {resetConfirmOpen && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 120 }}
          onClick={(e) => {
            e.stopPropagation();
            setResetConfirmOpen(false);
          }}
        >
          <div
            className="modal-card modal-enter"
            style={{
              maxWidth: 360,
              padding: '20px 18px',
              gap: 12,
              background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
              border: '1.5px solid rgba(248, 113, 113, 0.5)',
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
            <p style={{ margin: 0, fontSize: 13, color: '#e2e8f0', fontWeight: 600, lineHeight: 1.45 }}>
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

const rowCardStyle: React.CSSProperties = {
  minHeight: 58,
  width: '100%',
  padding: '10px 12px',
  borderRadius: 14,
  border: '1px solid rgba(148, 163, 184, 0.16)',
  background: 'rgba(15, 23, 42, 0.65)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 10,
  cursor: 'pointer',
  textAlign: 'start',
};

const iconBoxStyle: React.CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: 10,
  background: 'rgba(30, 41, 59, 0.85)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
};

const actionChipStyle: React.CSSProperties = {
  minHeight: 46,
  padding: '6px 10px',
  borderRadius: 11,
  border: '1px solid rgba(148, 163, 184, 0.2)',
  background: 'rgba(30, 41, 59, 0.78)',
  color: '#e2e8f0',
  fontSize: 'clamp(11px, 2.8vw, 12px)',
  fontWeight: 700,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  cursor: 'pointer',
  textAlign: 'center',
};

function pillStyle(enabled: boolean): React.CSSProperties {
  return {
    minWidth: 62,
    height: 32,
    borderRadius: 999,
    padding: '0 10px',
    background: enabled ? 'linear-gradient(135deg, #22c55e, #16a34a)' : 'rgba(51, 65, 85, 0.85)',
    border: enabled ? '1px solid rgba(134, 239, 172, 0.5)' : '1px solid rgba(148, 163, 184, 0.25)',
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: 800,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  };
}

interface SettingSliderRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  enabled: boolean;
  volume: number;
  volumeLabel: string;
  onLabel: string;
  offLabel: string;
  onToggle: () => void;
  onChangeVolume: (val: number) => void;
}

const SettingSliderRow: React.FC<SettingSliderRowProps> = ({
  icon,
  title,
  subtitle,
  enabled,
  volume,
  volumeLabel,
  onLabel,
  offLabel,
  onToggle,
  onChangeVolume,
}) => (
  <div
    style={{
      width: '100%',
      padding: '10px 12px',
      borderRadius: 14,
      border: '1px solid rgba(148, 163, 184, 0.16)',
      background: 'rgba(15, 23, 42, 0.65)',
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
      <span style={pillStyle(enabled)}>{enabled ? onLabel : offLabel}</span>
    </button>

    <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingInlineStart: 4 }}>
      <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700, minWidth: 52 }}>
        {volumeLabel}
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(volume * 100)}
        disabled={!enabled}
        aria-label={`${title} ${volumeLabel}`}
        onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
        style={{ flex: 1, accentColor: '#38bdf8', cursor: enabled ? 'pointer' : 'not-allowed' }}
      />
      <span
        className="tabular-nums"
        style={{ fontSize: 11.5, fontWeight: 800, color: enabled ? '#e2e8f0' : '#64748b', minWidth: 34, textAlign: 'end' }}
      >
        {Math.round(volume * 100)}%
      </span>
    </div>
  </div>
);
