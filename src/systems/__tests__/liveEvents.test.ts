import { describe, expect, it } from 'vitest';
import { createDefaultProfile } from '../economy';
import { getActiveLiveEvent, recordLiveEventResult, syncLiveEventState } from '../liveEvents';

describe('Limited-Time Live Event Mode (Bomb Rain / 60s Sprint)', () => {
  it('rotates active live events by day and awards one-time milestone trophy + ability bonus', () => {
    const dayA = new Date('2026-12-03T12:00:00Z');
    const dayB = new Date('2026-12-04T12:00:00Z');
    const evA = getActiveLiveEvent(dayA);
    const evB = getActiveLiveEvent(dayB);
    expect(evA.id).not.toBe(evB.id);

    let profile = createDefaultProfile();
    const res1 = recordLiveEventResult(profile, evA.milestoneScore + 200, dayA);
    expect(res1.milestoneReachedNow).toBe(true);
    expect(res1.rewardTrophies).toBe(evA.rewardTrophies);
    profile = res1.nextProfile;

    // Second run same day does not double-claim milestone
    const res2 = recordLiveEventResult(profile, evA.milestoneScore + 400, dayA);
    expect(res2.milestoneReachedNow).toBe(false);
    expect(res2.rewardTrophies).toBe(0);

    // Next day resets milestone claim cleanly
    const syncedNext = syncLiveEventState(profile.liveEventState, dayB);
    expect(syncedNext.milestoneClaimed).toBe(false);
    expect(syncedNext.bestScore).toBe(0);
  });
});
