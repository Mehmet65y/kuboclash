import React, { useState } from 'react';
import { Check, Copy, Globe, Settings, ShieldCheck, Smartphone } from 'lucide-react';
import { AppLanguage, SUPPORTED_LANGUAGES, t } from '../systems/i18n';
import { CloseCrossIcon, MusicNoteIcon, SoundOffIcon, SoundOnIcon } from './GameIcons';

interface SettingsModalProps {
  musicEnabled: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  language: AppLanguage;
  playerId: string;
  onToggleMusic: () => void;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onSelectLanguage: (lang: AppLanguage) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  musicEnabled,
  soundEnabled,
  hapticsEnabled,
  language,
  playerId,
  onToggleMusic,
  onToggleSound,
  onToggleHaptics,
  onSelectLanguage,
  onClose,
}) => {
  const [copiedId, setCopiedId] = useState(false);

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

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 420, padding: '18px 16px 20px', maxHeight: '88dvh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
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
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#f8fafc' }}>
                {t(language, 'settingsTitle')}
              </h2>
              <div style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 600 }}>
                {t(language, 'audioSection')}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t(language, 'close')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              border: '1px solid rgba(148,163,184,0.2)',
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

        {/* Audio & Haptics Toggles */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 16 }}>
          <SettingToggleRow
            icon={<MusicNoteIcon size={18} color={musicEnabled ? '#fde047' : '#94a3b8'} />}
            title={t(language, 'musicLabel')}
            subtitle={t(language, 'musicDesc')}
            enabled={musicEnabled}
            onLabel={t(language, 'on')}
            offLabel={t(language, 'off')}
            onToggle={onToggleMusic}
          />
          <SettingToggleRow
            icon={
              soundEnabled ? (
                <SoundOnIcon size={18} color="#38bdf8" />
              ) : (
                <SoundOffIcon size={18} color="#94a3b8" />
              )
            }
            title={t(language, 'sfxLabel')}
            subtitle={t(language, 'sfxDesc')}
            enabled={soundEnabled}
            onLabel={t(language, 'on')}
            offLabel={t(language, 'off')}
            onToggle={onToggleSound}
          />
          <SettingToggleRow
            icon={<Smartphone size={18} color={hapticsEnabled ? '#34d399' : '#94a3b8'} />}
            title={t(language, 'hapticsLabel')}
            subtitle={t(language, 'hapticsDesc')}
            enabled={hapticsEnabled}
            onLabel={t(language, 'on')}
            offLabel={t(language, 'off')}
            onToggle={onToggleHaptics}
          />
        </div>

        {/* Language Picker */}
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.58)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            borderRadius: 16,
            padding: '12px 12px 13px',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Globe size={16} color="#38bdf8" />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: '#f1f5f9' }}>
                {t(language, 'languageLabel')}
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>{t(language, 'languageDesc')}</div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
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
                  style={{
                    minHeight: 44,
                    padding: '6px 8px',
                    borderRadius: 11,
                    border: active
                      ? '1.5px solid #facc15'
                      : '1px solid rgba(148, 163, 184, 0.18)',
                    background: active
                      ? 'linear-gradient(135deg, rgba(250, 204, 21, 0.2), rgba(234, 179, 8, 0.12))'
                      : 'rgba(30, 41, 59, 0.72)',
                    color: active ? '#fef08a' : '#e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                    cursor: 'pointer',
                    transition: 'transform 120ms ease, border-color 120ms ease',
                  }}
                >
                  <span style={{ fontSize: 10, fontWeight: 800, opacity: active ? 1 : 0.65 }}>
                    {opt.shortCode}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: active ? 800 : 700,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}
                  >
                    {opt.nativeName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Account & Privacy Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
            paddingTop: 4,
          }}
        >
          <button
            type="button"
            onClick={handleCopyId}
            style={{
              minHeight: 40,
              padding: '6px 11px',
              borderRadius: 10,
              border: '1px solid rgba(148,163,184,0.18)',
              background: 'rgba(30,41,59,0.6)',
              color: '#cbd5e1',
              fontSize: 11.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              cursor: 'pointer',
            }}
          >
            {copiedId ? <Check size={13} color="#34d399" /> : <Copy size={13} color="#94a3b8" />}
            {t(language, 'playerId')}: {copiedId ? t(language, 'copied') : playerId}
          </button>

          <a
            href="/privacy.html"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              minHeight: 40,
              padding: '6px 11px',
              borderRadius: 10,
              border: '1px solid rgba(148,163,184,0.18)',
              background: 'rgba(30,41,59,0.6)',
              color: '#93c5fd',
              fontSize: 11.5,
              fontWeight: 700,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <ShieldCheck size={14} />
            {t(language, 'privacyPolicy')}
          </a>
        </div>
      </div>
    </div>
  );
};

interface SettingToggleRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  enabled: boolean;
  onLabel: string;
  offLabel: string;
  onToggle: () => void;
}

const SettingToggleRow: React.FC<SettingToggleRowProps> = ({
  icon,
  title,
  subtitle,
  enabled,
  onLabel,
  offLabel,
  onToggle,
}) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={enabled}
    style={{
      minHeight: 56,
      width: '100%',
      padding: '10px 12px',
      borderRadius: 14,
      border: '1px solid rgba(148, 163, 184, 0.16)',
      background: 'rgba(15, 23, 42, 0.65)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      cursor: 'pointer',
      textAlign: 'left',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          background: 'rgba(30, 41, 59, 0.85)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: '#f8fafc' }}>{title}</div>
        <div style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 600 }}>{subtitle}</div>
      </div>
    </div>

    <div
      style={{
        minWidth: 66,
        height: 32,
        borderRadius: 999,
        padding: '0 10px',
        background: enabled
          ? 'linear-gradient(135deg, #22c55e, #16a34a)'
          : 'rgba(51, 65, 85, 0.85)',
        border: enabled
          ? '1px solid rgba(134, 239, 172, 0.5)'
          : '1px solid rgba(148, 163, 184, 0.25)',
        color: '#ffffff',
        fontSize: 11.5,
        fontWeight: 800,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {enabled ? onLabel : offLabel}
    </div>
  </button>
);
