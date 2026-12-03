import React, { useState } from 'react';
import { sound } from '../render/audio';
import {
  canClaimDailyAllQuestsChest,
  canClaimStreakToday,
  DAILY_ALL_QUESTS_CHEST,
  DAILY_STREAK_REWARDS,
  DailyQuestSpec,
  getNextStreakDayNumber,
  getQuestsForDay,
  syncDailyState,
} from '../systems/dailyQuests';
import { PlayerProfile } from '../systems/economy';
import { GameButton, StudioModalHeader } from './components/StudioUI';
import {
  AbilityIconArt,
  CalendarGiftIcon,
  CheckTickIcon,
  ChevronRightIcon,
  FlameStreakIcon,
  TreasureChestIcon,
  TrophyArt,
} from './GameIcons';

export type DailyHubTab = 'quests' | 'streak';

interface DailyHubModalProps {
  profile: PlayerProfile;
  initialTab?: DailyHubTab;
  onClose: () => void;
  onClaimStreak: () => void;
  onClaimQuest: (questId: string) => void;
  onClaimDailyChest: () => void;
  onJumpToAction: (target: DailyQuestSpec['actionTarget']) => void;
}

export const DailyHubModal: React.FC<DailyHubModalProps> = ({
  profile,
  initialTab = 'quests',
  onClose,
  onClaimStreak,
  onClaimQuest,
  onClaimDailyChest,
  onJumpToAction,
}) => {
  const [tab, setTab] = useState<DailyHubTab>(initialTab);
  const daily = syncDailyState(profile.dailyState);
  const quests = getQuestsForDay(daily.dayKey);
  const completedCount = quests.filter((q) => (daily.questProgress[q.id] ?? 0) >= q.target).length;
  const unclaimedQuestsCount = quests.filter(
    (q) => (daily.questProgress[q.id] ?? 0) >= q.target && !daily.claimedQuestIds.includes(q.id)
  ).length;
  const chestReady = canClaimDailyAllQuestsChest(daily);
  const streakReady = canClaimStreakToday(daily);
  const activeDayNumber = getNextStreakDayNumber(daily);
  const todayStreakReward = DAILY_STREAK_REWARDS[activeDayNumber - 1];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-enter daily-hub-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <StudioModalHeader
          title={
            <>
              <CalendarGiftIcon size={20} /> Günlük Görev & Sandık
            </>
          }
          onClose={onClose}
        />

        <div className="tab-bar" style={{ width: '100%' }}>
          <button
            type="button"
            className={`tab-btn ${tab === 'quests' ? 'active' : ''}`}
            onClick={() => {
              sound.playClick();
              setTab('quests');
            }}
          >
            Görevler ({completedCount}/3)
            {(unclaimedQuestsCount > 0 || chestReady) && (
              <span className="daily-inline-dot" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'streak' ? 'active' : ''}`}
            onClick={() => {
              sound.playClick();
              setTab('streak');
            }}
          >
            7 Günlük Seri
            {streakReady && <span className="daily-inline-dot" aria-hidden="true" />}
          </button>
        </div>

        <div key={tab} className="tab-stage" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tab === 'quests' ? (
            <>
              {/* 3/3 Daily Grand Chest Card */}
              <div className={`daily-chest-banner ${chestReady ? 'ready' : ''} ${daily.dailyChestClaimed ? 'claimed' : ''}`}>
                <div className="daily-chest-left">
                  <TreasureChestIcon size={34} opened={daily.dailyChestClaimed} />
                  <div style={{ minWidth: 0 }}>
                    <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#451a03' }}>
                      Günlük Büyük Sandık
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: '#78350f' }}>
                      3 görevi tamamla: +{DAILY_ALL_QUESTS_CHEST.trophies} Kupa & {DAILY_ALL_QUESTS_CHEST.abilityLabel}
                    </div>
                    <div className="daily-quest-bar-track" style={{ marginTop: 5 }}>
                      <div
                        className="daily-quest-bar-fill gold"
                        style={{ width: `${Math.round((completedCount / 3) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {daily.dailyChestClaimed ? (
                  <span className="daily-claimed-pill">
                    <CheckTickIcon size={13} color="#15803d" /> Alındı
                  </span>
                ) : (
                  <GameButton
                    variant={chestReady ? 'green' : 'slate'}
                    disabled={!chestReady}
                    style={{ padding: '8px 12px', fontSize: 12, flexShrink: 0 }}
                    onClick={onClaimDailyChest}
                  >
                    {chestReady ? 'Sandığı Aç' : `${completedCount}/3`}
                  </GameButton>
                )}
              </div>

              {/* 3 Rotating Daily Quests */}
              <div className="daily-quest-list">
                {quests.map((q) => {
                  const prog = Math.min(q.target, daily.questProgress[q.id] ?? 0);
                  const done = prog >= q.target;
                  const claimed = daily.claimedQuestIds.includes(q.id);
                  const pct = Math.min(100, Math.round((prog / q.target) * 100));

                  return (
                    <div key={q.id} className={`daily-quest-card ${done && !claimed ? 'ready' : ''}`}>
                      <div className="daily-quest-top">
                        <div style={{ minWidth: 0 }}>
                          <div className="font-display" style={{ fontSize: 14.5, fontWeight: 700 }}>
                            {q.title}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--ink-mid)', fontWeight: 700 }}>
                            {q.subtitle}
                          </div>
                        </div>

                        <div className="daily-quest-reward-tags">
                          <span className="daily-reward-chip">
                            +{q.rewardTrophies} <TrophyArt size={12} />
                          </span>
                          {q.rewardAbility && (
                            <span className="daily-reward-chip ability">
                              <AbilityIconArt type={q.rewardAbility} size={13} />
                              {q.rewardAbilityLabel}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="daily-quest-bottom">
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="daily-quest-bar-track">
                            <div
                              className="daily-quest-bar-fill"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="tabular-nums" style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--ink-mid)', marginTop: 3 }}>
                            {prog.toLocaleString('tr-TR')} / {q.target.toLocaleString('tr-TR')}
                          </div>
                        </div>

                        {claimed ? (
                          <span className="daily-claimed-pill">
                            <CheckTickIcon size={13} color="#15803d" /> Alındı
                          </span>
                        ) : done ? (
                          <GameButton
                            variant="green"
                            style={{ padding: '8px 13px', fontSize: 12.5, flexShrink: 0 }}
                            onClick={() => onClaimQuest(q.id)}
                          >
                            Ödülü Al
                          </GameButton>
                        ) : (
                          <button
                            type="button"
                            className="btn-game btn-slate daily-go-btn"
                            onClick={() => onJumpToAction(q.actionTarget)}
                          >
                            <span>Oyna</span>
                            <ChevronRightIcon size={12} color="#1d4ed8" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="daily-streak-header-strip">
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <FlameStreakIcon size={18} color="#F97316" />
                  <span className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>
                    Aktif Giriş Serisi: {daily.loginStreak}/7 Gün
                  </span>
                </div>
                <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--ink-mid)' }}>
                  Her gün gir, 7. gün kasayı aç!
                </span>
              </div>

              <div className="daily-streak-grid">
                {DAILY_STREAK_REWARDS.map((item) => {
                  const isClaimed =
                    streakReady
                      ? item.day < activeDayNumber
                      : item.day <= daily.loginStreak;
                  const isTodayTarget = streakReady && item.day === activeDayNumber;

                  return (
                    <div
                      key={item.day}
                      className={`daily-streak-tile ${item.isGrand ? 'grand' : ''} ${isClaimed ? 'claimed' : ''} ${isTodayTarget ? 'today' : ''}`}
                    >
                      <span className="daily-streak-day">{item.label}</span>
                      <div className="daily-streak-icon-row">
                        {isClaimed ? (
                          <CheckTickIcon size={20} color="#16A34A" />
                        ) : item.isGrand ? (
                          <TreasureChestIcon size={26} />
                        ) : (
                          <TrophyArt size={20} />
                        )}
                      </div>
                      <span className="daily-streak-val tabular-nums">+{item.trophies} Kupa</span>
                      {item.abilityLabel && (
                        <span className="daily-streak-ability">{item.abilityLabel}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <GameButton
                variant={streakReady ? 'gold' : 'slate'}
                disabled={!streakReady}
                style={{ width: '100%', padding: '13px 16px', fontSize: 15 }}
                onClick={onClaimStreak}
              >
                <CalendarGiftIcon size={18} />
                {streakReady
                  ? `${todayStreakReward.label} Ödülünü Al (+${todayStreakReward.trophies} Kupa)`
                  : 'Bugünün Giriş Ödülü Alındı'}
              </GameButton>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
