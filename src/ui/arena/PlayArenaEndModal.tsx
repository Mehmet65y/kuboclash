import React from 'react';
import { getLeagueForRating } from '../../engine/scoring';
import { GameMode, VsRewardResult } from '../../engine/types';
import { sound } from '../../render/audio';
import { PlayerProfile } from '../../systems/economy';
import { ADVENTURE_LEVELS, AdventureLevel } from '../../systems/levels';
import { prepareShareCardPreview, ShareCardPreview } from '../../systems/shareScoreCard';
import { VsOpponentProfile } from '../../systems/vsBot';
import { ShareCardModal } from '../ShareCardModal';
import { GameButton, RankTagPill, StudioModalHeader } from '../components/StudioUI';
import {
  CloseCrossIcon,
  CrownArt,
  CrownTierIcon,
  PlayArrowIcon,
  RefreshTrayIcon,
  ShareNodesIcon,
  StarRatingIcon,
  SwordsArt,
  TrophyArt,
} from '../GameIcons';

export type PlayArenaEndState =
  | { kind: 'classic_over'; earnedTrophies: number; isNewRecord: boolean }
  | { kind: 'adventure_win'; earnedTrophies: number; stars: 1 | 2 | 3 }
  | { kind: 'adventure_lose'; outOfMoves?: boolean };

export interface PlayArenaEndModalProps {
  mode: GameMode;
  vsStage: 'matching' | 'playing' | 'finished';
  vsResult: VsRewardResult | null;
  vsOpponent: VsOpponentProfile | null;
  isLiveHumanMatch: boolean;
  vsRemaining: number;
  score: number;
  oppScore: number;
  profile: PlayerProfile;
  level?: AdventureLevel | null;
  isLiveEvent?: boolean;
  endState: PlayArenaEndState | null;
  endModalCollapsed: boolean;
  onSetEndModalCollapsed: (collapsed: boolean) => void;
  rematchState: 'idle' | 'waiting' | 'offered' | 'declined';
  rematchFromName: string;
  rematchMessage: string | null;
  onRequestRematch: () => void;
  onVsLeave: () => void;
  onVsNewOpponent: () => void;
  onBack: () => void;
  onReplay: () => void;
  onNextLevel?: (nextLevelId: number) => void;
  shareBusy: boolean;
  onShareBusyChange: (busy: boolean) => void;
  sharePreview: ShareCardPreview | null;
  onSharePreviewChange: (preview: ShareCardPreview | null) => void;
  onShowToast?: (msg: string) => void;
}

export const PlayArenaEndModal: React.FC<PlayArenaEndModalProps> = ({
  mode,
  vsStage,
  vsResult,
  vsOpponent,
  isLiveHumanMatch,
  vsRemaining,
  score,
  oppScore,
  profile,
  level,
  isLiveEvent = false,
  endState,
  endModalCollapsed,
  onSetEndModalCollapsed,
  rematchState,
  rematchFromName,
  rematchMessage,
  onRequestRematch,
  onVsLeave,
  onVsNewOpponent,
  onBack,
  onReplay,
  onNextLevel,
  shareBusy,
  onShareBusyChange,
  sharePreview,
  onSharePreviewChange,
  onShowToast,
}) => {
  return (
    <>
      {/* VS Match Result Modal */}
      {mode === 'vs' && vsStage === 'finished' && vsResult && vsOpponent && (() => {
        const selfLeague = getLeagueForRating(profile.vsRating);
        const oppLeague = getLeagueForRating(vsOpponent.rating);
        const isBotOpponent = Boolean(vsOpponent.isBot || !isLiveHumanMatch);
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
                    {!vsResult.won && !vsResult.draw
                      ? isBotOpponent
                        ? 'KAZANAN • BOT RAKİP'
                        : 'KAZANAN • RAKİP'
                      : isBotOpponent
                        ? 'BOT RAKİP'
                        : 'RAKİP'}
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <RankTagPill league={oppLeague} crownId={vsOpponent.equippedCrown} compact />
                    {isBotOpponent && (
                      <span
                        className="rank-tag-pill"
                        style={{
                          background: 'rgba(245, 158, 11, 0.22)',
                          border: '1px solid rgba(251, 191, 36, 0.7)',
                          color: '#fde68a',
                          fontSize: 10,
                          fontWeight: 900,
                          padding: '2px 6px',
                        }}
                      >
                        BOT
                      </span>
                    )}
                  </div>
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
                onClick={onRequestRematch}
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
                  onShareBusyChange(true);
                  try {
                    const preview = await prepareShareCardPreview({
                      kind: 'vs',
                      profile,
                      score,
                      vsOpponentName: vsOpponent.name,
                      vsOpponentScore: oppScore,
                      vsWon: vsResult.won,
                    });
                    onSharePreviewChange(preview);
                  } finally {
                    onShareBusyChange(false);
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
                  onClick={onVsLeave}
                >
                  Ayrıl
                </button>
                <button
                  className="btn-game btn-battle"
                  style={{ flex: 1.35, padding: '12px 14px', fontSize: 15 }}
                  onClick={onVsNewOpponent}
                >
                  <SwordsArt size={18} /> Yeni Rakip
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Classic / Adventure End Modal */}
      {endState &&
        !((endState.kind === 'classic_over' || endState.kind === 'adventure_lose') && endModalCollapsed) && (
        <div className="modal-backdrop">
          <div className="modal-card modal-enter">
            {(endState.kind === 'classic_over' || endState.kind === 'adventure_lose') && (
              <button
                type="button"
                className="modal-collapse-board-btn"
                onClick={() => {
                  sound.playClick();
                  onSetEndModalCollapsed(true);
                }}
                title="Tahtayı Gör"
                aria-label="Tahtayı Gör"
              >
                <CloseCrossIcon size={18} />
              </button>
            )}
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
                      : 'Kaybettin!'
              }
            />
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-mid)', fontWeight: 700 }}>
              {endState.kind === 'classic_over'
                ? isLiveEvent
                  ? 'Etkinlik koşusu tamamlandı • Kazandığın kupalar cüzdanına eklendi.'
                  : 'Skorun Haftalık ve Global sıralamalarına işlendi.'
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
                  onShareBusyChange(true);
                  try {
                    const preview = await prepareShareCardPreview(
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
                    onSharePreviewChange(preview);
                  } finally {
                    onShareBusyChange(false);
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
                  onClick={onReplay}
                >
                  <RefreshTrayIcon size={17} /> Tekrar Oyna
                </GameButton>
              )}
            </div>
          </div>
        </div>
      )}

      {endState &&
        (endState.kind === 'classic_over' || endState.kind === 'adventure_lose') &&
        endModalCollapsed && (
          <div className="game-over-collapsed-dock" role="region" aria-label="Oyun Sonu Özeti">
            <div className="game-over-collapsed-summary">
              <span className="game-over-collapsed-title">
                {endState.kind === 'adventure_lose' && endState.outOfMoves
                  ? 'Hamle Hakkı Bitti'
                  : 'Hamle Kalmadı'}
              </span>
              <span className="game-over-collapsed-score tabular-nums">
                {score.toLocaleString('tr-TR')} Puan
              </span>
            </div>
            <div className="game-over-collapsed-actions">
              <GameButton
                variant={endState.kind === 'classic_over' && endState.isNewRecord ? 'gold' : 'green'}
                className="game-over-dock-btn"
                onClick={() => {
                  sound.playClick();
                  onReplay();
                }}
              >
                <RefreshTrayIcon size={15} /> Tekrar Oyna
              </GameButton>
              <GameButton
                variant="blue"
                className="game-over-dock-btn"
                onClick={() => {
                  sound.playClick();
                  onSetEndModalCollapsed(false);
                }}
              >
                Özeti Aç
              </GameButton>
              <GameButton
                variant="slate"
                className="game-over-dock-btn"
                onClick={() => {
                  sound.playClick();
                  onBack();
                }}
              >
                Ana Menü
              </GameButton>
            </div>
          </div>
        )}

      {sharePreview && (
        <ShareCardModal
          preview={sharePreview}
          onClose={() => onSharePreviewChange(null)}
          onShowToast={onShowToast}
        />
      )}
    </>
  );
};
