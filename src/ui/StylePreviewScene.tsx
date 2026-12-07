import React, { useState } from 'react';
import {
  ANIMATION_TOKENS,
  AnimationEventKey,
  BLOCK_PALETTE_TOKENS,
  CURATED_THEME_IDS,
  FEVER_PHASE_TOKENS,
  ICON_TOKENS,
  LIGHT_SOURCE,
  MicroEmblemKind,
  RADIUS_TOKENS,
  SPACING_TOKENS,
  THEME_MIGRATION_MAP,
  TYPOGRAPHY_TOKENS,
  TypeScaleKey,
} from '../design/tokens';
import '../design/stylePreview.css';
import { getThemeById, getThemeThumbnailUrl } from '../systems/themes';
import { CrownArt, KuboCrest, LeagueShieldArt, SwordsArt, TrophyArt } from './GameIcons';

const renderMicroEmblemSvg = (kind: MicroEmblemKind): React.ReactNode => {
  switch (kind) {
    case 'dot':
      return <circle cx="12" cy="12" r="5" fill="currentColor" />;
    case 'diamond':
      return <path d="M12 4L20 12L12 20L4 12Z" fill="currentColor" />;
    case 'bar':
      return <rect x="4" y="9" width="16" height="6" rx="3" fill="currentColor" />;
    case 'ring':
      return <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="3" fill="none" />;
    case 'cross':
      return (
        <path
          d="M12 5V19M5 12H19"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      );
    case 'chevron':
      return (
        <path
          d="M6 15L12 8L18 15"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'twin':
      return (
        <>
          <circle cx="8" cy="12" r="3" fill="currentColor" />
          <circle cx="16" cy="12" r="3" fill="currentColor" />
        </>
      );
  }
};

interface GridCellSample {
  id: string;
  kind: 'empty' | 'placed' | 'valid' | 'invalid' | 'preclear';
  blockIndex?: number;
}

const DEMO_GRID_CELLS: readonly GridCellSample[] = [
  { id: '0-0', kind: 'empty' },
  { id: '0-1', kind: 'placed', blockIndex: 0 },
  { id: '0-2', kind: 'placed', blockIndex: 0 },
  { id: '0-3', kind: 'empty' },
  { id: '0-4', kind: 'preclear' },
  { id: '0-5', kind: 'preclear' },
  { id: '1-0', kind: 'empty' },
  { id: '1-1', kind: 'placed', blockIndex: 2 },
  { id: '1-2', kind: 'valid' },
  { id: '1-3', kind: 'valid' },
  { id: '1-4', kind: 'placed', blockIndex: 3 },
  { id: '1-5', kind: 'empty' },
  { id: '2-0', kind: 'placed', blockIndex: 1 },
  { id: '2-1', kind: 'placed', blockIndex: 1 },
  { id: '2-2', kind: 'invalid' },
  { id: '2-3', kind: 'empty' },
  { id: '2-4', kind: 'placed', blockIndex: 6 },
  { id: '2-5', kind: 'empty' },
  { id: '3-0', kind: 'empty' },
  { id: '3-1', kind: 'placed', blockIndex: 4 },
  { id: '3-2', kind: 'placed', blockIndex: 5 },
  { id: '3-3', kind: 'empty' },
  { id: '3-4', kind: 'empty' },
  { id: '3-5', kind: 'empty' },
];

const FEVER_CHIPS = [
  { label: 'Seri 1 • Safir', bg: FEVER_PHASE_TOKENS.phase1.secondary },
  { label: 'Seri 2 • Amber', bg: FEVER_PHASE_TOKENS.phase2.primary },
  { label: 'Seri 3 • Altın', bg: FEVER_PHASE_TOKENS.phase3.primary },
  { label: 'Seri 4 • Kor', bg: FEVER_PHASE_TOKENS.phase4.primary },
  { label: 'Seri 5 • İmparator', bg: FEVER_PHASE_TOKENS.phase5.primary },
] as const;

const SPACING_ENTRIES = [
  ['s4', SPACING_TOKENS.s4],
  ['s8', SPACING_TOKENS.s8],
  ['s12', SPACING_TOKENS.s12],
  ['s16', SPACING_TOKENS.s16],
  ['s20', SPACING_TOKENS.s20],
  ['s24', SPACING_TOKENS.s24],
  ['s32', SPACING_TOKENS.s32],
  ['s40', SPACING_TOKENS.s40],
] as const;

const RADIUS_ENTRIES = Object.entries(RADIUS_TOKENS) as ReadonlyArray<
  readonly [keyof typeof RADIUS_TOKENS, number]
>;

const TYPE_KEYS: readonly TypeScaleKey[] = ['hero', '2xl', 'xl', 'lg', 'md', 'sm', 'xs'];

export const StylePreviewScene: React.FC = () => {
  const [activeAnim, setActiveAnim] = useState<AnimationEventKey>('placeSquash');
  const [animRunId, setAnimRunId] = useState<number>(1);
  const [demoScore, setDemoScore] = useState<number>(12480);

  const triggerAnimation = (key: AnimationEventKey) => {
    setActiveAnim(key);
    setAnimRunId((n) => n + 1);
    if (key === 'scoreTick') {
      setDemoScore((s) => s + 140);
    }
  };

  return (
    <main className="kc-preview-stage">
      <div className="kc-preview-shell">
        <header className="kc-preview-header">
          <div className="kc-preview-brand">
            <KuboCrest size={ICON_TOKENS.sizes.hero} />
            <div>
              <div className="kc-preview-kicker">
                GATE 2 • {LIGHT_SOURCE.angleDeg}° Sol-Üst Işık
              </div>
              <h1 className="kc-preview-title">Stil Önizleme Sahnesi</h1>
            </div>
          </div>
          <a className="kc-preview-back" href="?">
            Oyuna Dön
          </a>
        </header>

        {/* 1. Blok Paleti (7x4 Ton + Mikro-Amblem + Mat Seramik 3D Önizleme) */}
        <section className="kc-stone-card">
          <div className="kc-section-head">
            <h2 className="kc-section-title">1. Blok Paleti (7 × 4 Ton)</h2>
            <span className="kc-section-badge">Mat Seramik 3D</span>
          </div>
          <div className="kc-block-list">
            {BLOCK_PALETTE_TOKENS.map((block) => {
              const blockVars = {
                '--block-surface': `var(--kc-block-${block.id}-surface)`,
                '--block-highlight': `var(--kc-block-${block.id}-highlight)`,
                '--block-shadow': `var(--kc-block-${block.id}-shadow)`,
              } as React.CSSProperties;

              return (
                <div key={block.id} className="kc-block-row" style={blockVars}>
                  <div className="kc-ceramic-cube" aria-label={block.label}>
                    <svg className="kc-ceramic-emblem" viewBox="0 0 24 24" aria-hidden="true">
                      {renderMicroEmblemSvg(block.emblem)}
                    </svg>
                  </div>
                  <div className="kc-block-meta">
                    <span className="kc-block-name">{block.label}</span>
                    <span className="kc-block-sub">
                      {block.id} • amblem: {block.emblem}
                    </span>
                  </div>
                  <div className="kc-swatch-strip" title="surface / topHighlight / bottomShadow / clearGlow">
                    <span
                      className="kc-swatch-dot"
                      style={{ background: `var(--kc-block-${block.id}-surface)` }}
                    />
                    <span
                      className="kc-swatch-dot"
                      style={{ background: `var(--kc-block-${block.id}-highlight)` }}
                    />
                    <span
                      className="kc-swatch-dot"
                      style={{ background: `var(--kc-block-${block.id}-shadow)` }}
                    />
                    <span
                      className="kc-swatch-dot"
                      style={{ background: `var(--kc-block-${block.id}-glow)` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. Izgara & Derinlik Örneği */}
        <section className="kc-stone-card">
          <div className="kc-section-head">
            <h2 className="kc-section-title">2. Izgara &amp; Derinlik Örneği</h2>
            <span className="kc-section-badge">Oyulmuş 8×8 Tabla</span>
          </div>
          <div className="kc-board-bezel">
            <div className="kc-board-recess">
              {DEMO_GRID_CELLS.map((cell) => {
                if (cell.kind === 'placed' && cell.blockIndex !== undefined) {
                  const token = BLOCK_PALETTE_TOKENS[cell.blockIndex];
                  const tileVars = {
                    '--block-surface': `var(--kc-block-${token.id}-surface)`,
                    '--block-highlight': `var(--kc-block-${token.id}-highlight)`,
                    '--block-shadow': `var(--kc-block-${token.id}-shadow)`,
                  } as React.CSSProperties;
                  return (
                    <div key={cell.id} className="kc-grid-cell kc-grid-cell--placed" style={tileVars}>
                      <div className="kc-grid-tile" />
                    </div>
                  );
                }
                if (cell.kind === 'valid') {
                  return <div key={cell.id} className="kc-grid-cell kc-grid-cell--valid" />;
                }
                if (cell.kind === 'invalid') {
                  return <div key={cell.id} className="kc-grid-cell kc-grid-cell--invalid" />;
                }
                if (cell.kind === 'preclear') {
                  return <div key={cell.id} className="kc-grid-cell kc-grid-cell--preclear" />;
                }
                return (
                  <div key={cell.id} className="kc-grid-cell">
                    <div className="kc-grid-cell-inner" />
                  </div>
                );
              })}
            </div>
          </div>
          <div className="kc-grid-legend">
            <div className="kc-legend-item">
              <span
                className="kc-legend-chip"
                style={{ background: 'var(--kc-cell-empty)', border: '1px solid var(--kc-board-bezel-border)' }}
              />
              Oyuk Boş Hücre + %8 Kadran
            </div>
            <div className="kc-legend-item">
              <span
                className="kc-legend-chip"
                style={{
                  background: 'var(--kc-preview-valid-fill)',
                  border: '1px dashed var(--kc-preview-valid-stroke)',
                }}
              />
              Geçerli Hayalet Önizleme
            </div>
            <div className="kc-legend-item">
              <span
                className="kc-legend-chip"
                style={{
                  background: 'var(--kc-preview-invalid-fill)',
                  border: '1px solid var(--kc-preview-invalid-stroke)',
                }}
              />
              Geçersiz Mercan Uyarı
            </div>
            <div className="kc-legend-item">
              <span
                className="kc-legend-chip"
                style={{
                  background: 'var(--kc-preclear-glow)',
                  border: '1px solid var(--kc-preclear-stroke)',
                }}
              />
              Ön-Temizleme Vurgu Işını
            </div>
          </div>
        </section>

        {/* 3. Butonlar, Yüzeyler, İkonlar & Fever Enerji Tokenları */}
        <section className="kc-stone-card">
          <div className="kc-section-head">
            <h2 className="kc-section-title">3. Butonlar, İkonlar &amp; Fever</h2>
            <span className="kc-section-badge">Sıfır #000000 / Blur Yok</span>
          </div>
          <div className="kc-btn-grid">
            <button
              type="button"
              className="kc-btn-3d kc-btn-gold"
              onClick={() => triggerAnimation('buttonPress')}
            >
              <TrophyArt size={ICON_TOKENS.sizes.sm} />
              Altın CTA
            </button>
            <button
              type="button"
              className="kc-btn-3d kc-btn-royal"
              onClick={() => triggerAnimation('buttonPress')}
            >
              <SwordsArt size={ICON_TOKENS.sizes.sm} />
              Kraliyet VS
            </button>
            <button
              type="button"
              className="kc-btn-3d kc-btn-emerald"
              onClick={() => triggerAnimation('buttonPress')}
            >
              <LeagueShieldArt size={ICON_TOKENS.sizes.sm} color="var(--kc-gold-top)" />
              Zümrüt Onay
            </button>
            <button
              type="button"
              className="kc-btn-3d kc-btn-coral"
              onClick={() => triggerAnimation('buttonPress')}
            >
              <CrownArt size={ICON_TOKENS.sizes.sm} color="var(--kc-gold-top)" />
              Mercan Aksiyon
            </button>
          </div>

          <div className="kc-ergo-row">
            <div className="kc-touch-target-box" title="Tercih edilen 48px dokunma alanı">
              <LeagueShieldArt size={ICON_TOKENS.sizes.md} color="var(--kc-gold-top)" />
            </div>
            <div className="kc-touch-min-box" title="Minimum 44px dokunma alanı">
              {SPACING_TOKENS.touchMin}px
            </div>
            <div className="kc-block-meta">
              <span className="kc-block-name">
                Ergonomi &amp; 3D İkon Seti ({SPACING_TOKENS.touchMin}–{SPACING_TOKENS.touchPreferred}px)
              </span>
              <span className="kc-block-sub">
                Politika: {ICON_TOKENS.policy} • Stroke: {ICON_TOKENS.strokeWidths.outer}px
              </span>
            </div>
          </div>

          <div className="kc-fever-row">
            {FEVER_CHIPS.map((chip) => (
              <span key={chip.label} className="kc-fever-chip" style={{ background: chip.bg }}>
                {chip.label}
              </span>
            ))}
          </div>
        </section>

        {/* 4. Tipografi Ölçeği */}
        <section className="kc-stone-card">
          <div className="kc-section-head">
            <h2 className="kc-section-title">4. Tipografi (Baloo 2 + Nunito)</h2>
            <span className="kc-section-badge">{TYPOGRAPHY_TOKENS.numericVariant}</span>
          </div>

          <div className="kc-type-hero-banner">
            <div>
              <div className="kc-preview-kicker">Game Stroke Başlık</div>
              <div
                className="font-display game-stroke"
                style={{ fontSize: 'var(--kc-text-xl-size)', lineHeight: 'var(--kc-text-xl-lh)' }}
              >
                KUBO CLASH
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="kc-preview-kicker">Tabular Skor</div>
              <div className="kc-score-tabular">{demoScore.toLocaleString('tr-TR')}</div>
            </div>
          </div>

          <div className="kc-type-stack">
            {TYPE_KEYS.map((key) => {
              const spec = TYPOGRAPHY_TOKENS.scale[key];
              const isDisplay = spec.font === 'display';
              return (
                <div key={key} className="kc-type-specimen">
                  <span
                    style={{
                      fontFamily: isDisplay ? 'var(--kc-font-display)' : 'var(--kc-font-body)',
                      fontSize: `var(--kc-text-${key}-size)`,
                      lineHeight: `var(--kc-text-${key}-lh)`,
                      fontWeight: `var(--kc-text-${key}-weight)`,
                    }}
                  >
                    {isDisplay ? 'Baloo 2 Başlık' : 'Nunito Gövde Metni'}
                  </span>
                  <span className="kc-block-sub">
                    {key} • {spec.sizePx}px / {spec.lineHeight}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Animasyon (80-400ms), Spacing, Radius & Tema 3B Katalog */}
        <section className="kc-stone-card">
          <div className="kc-section-head">
            <h2 className="kc-section-title">5. Animasyon &amp; Ölçü Sistemi</h2>
            <span className="kc-section-badge">80–400ms Spring</span>
          </div>

          <div className="kc-anim-stage-box">
            <div>
              <div className="kc-preview-kicker">Canlı Mikro-Demo</div>
              <div
                className="font-display"
                style={{ fontSize: 'var(--kc-text-md-size)', color: 'var(--kc-ink-on-dark)' }}
              >
                {activeAnim} ({ANIMATION_TOKENS[activeAnim].durationMs}ms)
              </div>
              <div style={{ fontSize: 'var(--kc-text-xs-size)', color: 'var(--kc-ink-muted-on-dark)' }}>
                {ANIMATION_TOKENS[activeAnim].motionType}
              </div>
            </div>
            <div key={animRunId} className={`kc-anim-actor is-playing-${activeAnim}`}>
              3D
            </div>
          </div>

          <div className="kc-anim-list">
            {(Object.keys(ANIMATION_TOKENS) as AnimationEventKey[]).map((key) => {
              const spec = ANIMATION_TOKENS[key];
              return (
                <button
                  key={key}
                  type="button"
                  className="kc-anim-btn"
                  onClick={() => triggerAnimation(key)}
                >
                  <div>
                    <div className="kc-block-name">{key}</div>
                    <div className="kc-block-sub">{spec.trigger}</div>
                  </div>
                  <span className="kc-anim-pill">{spec.durationMs}ms</span>
                </button>
              );
            })}
          </div>

          <div className="kc-section-head">
            <span className="kc-block-name">Spacing (4/8px) &amp; Radius Hiyerarşisi</span>
          </div>
          <div className="kc-ref-chips">
            {SPACING_ENTRIES.map(([name, px]) => (
              <span key={name} className="kc-section-badge">
                {name}: {px}px
              </span>
            ))}
          </div>
          <div className="kc-ref-chips">
            {RADIUS_ENTRIES.map(([name, px]) => (
              <span
                key={name}
                className="kc-radius-chip"
                style={{ borderRadius: `var(--kc-radius-${name})` }}
              >
                {name}: {px}px
              </span>
            ))}
          </div>

          <div className="kc-section-head">
            <span className="kc-block-name">Tema 3B: 8 İmza JPG Vitrini</span>
            <span className="kc-section-badge">
              {Object.keys(THEME_MIGRATION_MAP).length} SVG Emekli
            </span>
          </div>
          <div className="kc-theme-grid">
            {CURATED_THEME_IDS.map((themeId) => {
              const theme = getThemeById(themeId);
              return (
                <div key={themeId} className="kc-theme-thumb">
                  <img src={getThemeThumbnailUrl(theme)} alt={theme.name} loading="lazy" decoding="async" />
                  <span>{theme.name}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
};
