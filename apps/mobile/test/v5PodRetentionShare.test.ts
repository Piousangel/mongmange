// M-S6 Retention & Share Pod Verification Suite
// Verifies:
// 1. Quiet hours (22:00 ~ 08:00) deferral + max 1/day local notification throttle
// 2. 0% guilt forbidden words & 0 obscure Hanja across all 4 warm rhythm templates
// 3. 0-punishment long-absence warm return & daily/weekly Hanok care rhythm
// 4. OfflineHanokJournalQueue 100% local durability & idempotent remote merge
// 5. 1-tap "오늘의 몽망이 엽서" share card (9:16 & 4:5 ratios, PII 0, offline 0-crash)

import { createRequire } from 'node:module';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('react-native', () => {
  const mk =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) =>
      React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-accessibility-label': rest.accessibilityLabel as string | undefined,
          style: Array.isArray(style)
            ? Object.assign({}, ...style.filter(Boolean))
            : (style as React.CSSProperties),
        },
        children as React.ReactNode,
      );
  return {
    View: mk('div'),
    Text: mk('span'),
    Pressable: mk('button'),
    StyleSheet: { create: <T,>(s: T) => s },
    Share: {
      dismissedAction: 'dismissedAction',
      share: vi.fn(async () => ({ action: 'sharedAction' })),
    },
  };
});

import { containsObscureHanja } from '../src/v5/lexicon';
import {
  DEFAULT_MORNING_RELEASE_HOUR,
  DEFAULT_MORNING_RELEASE_MINUTE,
  GENTLE_NOTIFICATION_TEMPLATE_LIST,
  GENTLE_NOTIFICATION_TEMPLATES,
  GUILT_FORBIDDEN_WORDS,
  MAX_NOTIFICATIONS_PER_DAY,
  OfflineHanokJournalQueue,
  QUIET_HOURS_END,
  QUIET_HOURS_START,
  WELCOME_BACK_WARMTH_COPY_KO,
  adjustOutOfQuietHours,
  assertZeroGuiltCopy,
  containsGuiltExpression,
  createInitialCareRhythmState,
  createMemoryStorageAdapter,
  findGuiltForbiddenWords,
  formatLocalDateKey,
  isQuietHour,
  isWithinQuietHours,
  mergeHanokSnapshotsIdempotently,
  planGentleNotification,
  recordCareRhythmAction,
  recordHanokVisit,
  scheduleGentleNotification,
  selectGentleNotificationKind,
  summarizeWeeklyCareRhythm,
  validateGentleNotificationCopy,
} from '../src/v5/retention-pod';
import {
  HANOK_POSTCARD_TOKENS,
  POSTCARD_ASPECT_SPECS,
  TodayMongmangShareCard,
  buildTodayPostcardSharePayload,
  containsPersonalIdentifier,
  formatDateSealText,
  resolvePostcardPreviewFrame,
  shareTodayMongmangPostcard,
  stripPersonalIdentifiers,
} from '../src/v5/share-pod';

describe('M-S6 Retention Pod — 0%-Guilt Local Notification Scheduler', () => {
  it('blocks quiet hours (22:00 ~ 08:00) and defers notifications to 08:30', () => {
    expect(QUIET_HOURS_START).toBe(22);
    expect(QUIET_HOURS_END).toBe(8);

    // Every hour in [22, 23, 0, 1, 2, 3, 4, 5, 6, 7] is quiet
    for (const h of [22, 23, 0, 1, 2, 3, 4, 5, 6, 7]) {
      expect(isQuietHour(h), `hour ${h} should be quiet`).toBe(true);
    }
    // Every hour in [8..21] is allowed
    for (const h of [8, 9, 12, 15, 18, 21]) {
      expect(isQuietHour(h), `hour ${h} should be allowed`).toBe(false);
    }

    // Late night 22:15 -> deferred to next calendar day 08:30
    const lateNight = new Date(2027, 0, 2, 22, 15, 0);
    expect(isWithinQuietHours(lateNight)).toBe(true);
    const shiftedLate = adjustOutOfQuietHours(lateNight);
    expect(shiftedLate.deferredFromQuietHours).toBe(true);
    expect(formatLocalDateKey(shiftedLate.scheduledAt)).toBe('2027-01-03');
    expect(shiftedLate.scheduledAt.getHours()).toBe(DEFAULT_MORNING_RELEASE_HOUR);
    expect(shiftedLate.scheduledAt.getMinutes()).toBe(DEFAULT_MORNING_RELEASE_MINUTE);

    // Early dawn 03:45 -> deferred to same calendar day 08:30
    const earlyDawn = new Date(2027, 0, 3, 3, 45, 0);
    expect(isWithinQuietHours(earlyDawn)).toBe(true);
    const shiftedDawn = adjustOutOfQuietHours(earlyDawn);
    expect(shiftedDawn.deferredFromQuietHours).toBe(true);
    expect(formatLocalDateKey(shiftedDawn.scheduledAt)).toBe('2027-01-03');
    expect(shiftedDawn.scheduledAt.getHours()).toBe(8);
    expect(shiftedDawn.scheduledAt.getMinutes()).toBe(30);

    // Daytime 14:20 -> stays untouched
    const afternoon = new Date(2027, 0, 3, 14, 20, 0);
    const kept = adjustOutOfQuietHours(afternoon);
    expect(kept.deferredFromQuietHours).toBe(false);
    expect(kept.scheduledAt.getHours()).toBe(14);
    expect(kept.scheduledAt.getMinutes()).toBe(20);
  });

  it('enforces max 1 notification per day and supports opt-out gracefully', () => {
    expect(MAX_NOTIFICATIONS_PER_DAY).toBe(1);

    const morning = new Date(2027, 0, 2, 9, 10, 0);
    const first = planGentleNotification({
      now: morning,
      context: { timeOfDay: 'morning', weather: 'clear' },
      sentDateKeys: [],
    });
    expect(first.status).toBe('scheduled');
    if (first.status !== 'scheduled') return;
    expect(first.payload.kind).toBe('morning_sunlight');
    expect(first.payload.dateKey).toBe('2027-01-02');

    // Second attempt on the same day is throttled
    const second = planGentleNotification({
      now: new Date(2027, 0, 2, 17, 30, 0),
      context: { timeOfDay: 'evening', weather: 'rain' },
      sentDateKeys: [first.payload.dateKey],
    });
    expect(second.status).toBe('throttled');
    if (second.status === 'throttled') {
      expect(second.reason).toBe('daily_cap_reached');
      expect(second.dateKey).toBe('2027-01-02');
    }

    // Opted-out user never receives a notification
    const optedOut = planGentleNotification({
      now: morning,
      optedIn: false,
      sentDateKeys: [],
    });
    expect(optedOut.status).toBe('skipped');
  });

  it('guarantees 0 guilt forbidden words and 0 obscure Hanja across all 4 warm rhythm templates', () => {
    expect(GENTLE_NOTIFICATION_TEMPLATE_LIST).toHaveLength(4);
    expect(GUILT_FORBIDDEN_WORDS.length).toBeGreaterThanOrEqual(20);

    for (const template of GENTLE_NOTIFICATION_TEMPLATE_LIST) {
      const check = validateGentleNotificationCopy(template.titleKo, template.bodyKo);
      expect(check.ok, `${template.kind} violations: ${check.violations.join(',')}`).toBe(true);
      expect(containsGuiltExpression(template.titleKo)).toBe(false);
      expect(containsGuiltExpression(template.bodyKo)).toBe(false);
      expect(containsObscureHanja(template.titleKo)).toBe(false);
      expect(containsObscureHanja(template.bodyKo)).toBe(false);
      expect(() => assertZeroGuiltCopy(template.titleKo, template.bodyKo)).not.toThrow();
    }

    // Guilt/fear/streak copy is actively blocked
    expect(findGuiltForbiddenWords('안 오면 몽망이가 슬퍼요')).toEqual(
      expect.arrayContaining(['안 오면', '슬퍼요']),
    );
    expect(containsGuiltExpression('오늘 놓치면 스트릭이 끊겨요')).toBe(true);
    expect(containsGuiltExpression('밥 안 주면 죽어요')).toBe(true);
    expect(() =>
      assertZeroGuiltCopy('마지막 기회', '스트릭이 곧 초기화돼요'),
    ).toThrow(/zero-guilt policy/i);

    const rejected = planGentleNotification({
      now: new Date(2027, 0, 2, 11, 0, 0),
      customCopy: {
        titleKo: '스트릭 끊겨요',
        bodyKo: '안 오면 몽망이가 슬퍼요',
      },
    });
    expect(rejected.status).toBe('rejected_guilt_copy');
  });

  it('selects all 4 rhythm kinds contextually and falls back with 0 crashes when OS driver fails', async () => {
    expect(selectGentleNotificationKind({ daysSinceLastVisit: 5 })).toBe('warm_return');
    expect(selectGentleNotificationKind({ weather: 'rain', timeOfDay: 'afternoon' })).toBe(
      'rainy_eaves',
    );
    expect(selectGentleNotificationKind({ weather: 'clear', timeOfDay: 'morning' })).toBe(
      'morning_sunlight',
    );
    expect(selectGentleNotificationKind({ weather: 'clear', timeOfDay: 'evening' })).toBe(
      'honey_sirutteok_warmth',
    );

    const okDriver = { schedule: vi.fn(async () => undefined) };
    const delivered = await scheduleGentleNotification(
      {
        now: new Date(2027, 0, 2, 10, 0, 0),
        kind: GENTLE_NOTIFICATION_TEMPLATES.warm_return.kind,
      },
      okDriver,
    );
    expect(delivered.plan.status).toBe('scheduled');
    expect(delivered.deliveredToOs).toBe(true);
    expect(okDriver.schedule).toHaveBeenCalledTimes(1);

    const throwingDriver = {
      schedule: vi.fn(async () => {
        throw new Error('permission_denied');
      }),
    };
    const fallback = await scheduleGentleNotification(
      { now: new Date(2027, 0, 2, 10, 0, 0) },
      throwingDriver,
    );
    expect(fallback.plan.status).toBe('scheduled');
    expect(fallback.deliveredToOs).toBe(false);
    expect(fallback.fallbackReason).toBe('permission_denied');
  });
});

describe('M-S6 Retention Pod — 0-Punishment Hanok Care Rhythm & Offline Queue', () => {
  it('preserves warmth with 0 penalty even after long absence (14 days and 45 days)', () => {
    let state = createInitialCareRhythmState();
    state = recordCareRhythmAction(state, '2027-01-01', 'morning_greeting');
    state = recordCareRhythmAction(state, '2027-01-01', 'sirutteok_share');
    // Same action repeated on same day is idempotent
    const afterDuplicate = recordCareRhythmAction(state, '2027-01-01', 'sirutteok_share');
    expect(afterDuplicate.totalWarmth).toBe(state.totalWarmth);

    const warmthBeforeAbsence = state.totalWarmth; // 1 (visit) + 1 + 2 = 4
    expect(warmthBeforeAbsence).toBe(4);
    expect(state.totalVisitDays).toBe(1);

    // Return after 14 days away -> ZERO deduction, ZERO reset, warm welcome!
    const afterTwoWeeks = recordHanokVisit(state, '2027-01-15');
    expect(afterTwoWeeks.totalWarmth).toBeGreaterThan(warmthBeforeAbsence);
    expect(afterTwoWeeks.totalVisitDays).toBe(2);
    expect(afterTwoWeeks.lastAwayDays).toBe(14);
    expect(afterTwoWeeks.welcomeBackBannerKo).toBe(WELCOME_BACK_WARMTH_COPY_KO.longBreak);
    expect(containsGuiltExpression(afterTwoWeeks.welcomeBackBannerKo ?? '')).toBe(false);
    expect(containsObscureHanja(afterTwoWeeks.welcomeBackBannerKo ?? '')).toBe(false);

    // Return after another 45 days away -> still monotonic, still warm!
    const after45Days = recordCareRhythmAction(afterTwoWeeks, '2027-03-01', 'diary_note');
    expect(after45Days.totalWarmth).toBe(afterTwoWeeks.totalWarmth + 1 + 2);
    expect(after45Days.totalVisitDays).toBe(3);

    const summary = summarizeWeeklyCareRhythm(after45Days, '2027-03-01');
    expect(summary.activeDaysCount).toBe(1);
    expect(summary.isReturningWarmly).toBe(true);
    expect(summary.bloomStage).toBe('sprout');
    expect(containsGuiltExpression(summary.summaryKo)).toBe(false);
    expect(containsObscureHanja(summary.summaryKo)).toBe(false);
  });

  it('persists diary, nickname, stamps, and weather cache 100% locally offline and merges idempotently on recovery', async () => {
    const storage = createMemoryStorageAdapter();
    const queue = new OfflineHanokJournalQueue(storage);

    // Enqueue all 4 kinds while completely offline
    expect(
      queue.enqueueDiaryNote({
        dateKey: '2027-01-02',
        text: '처마 아래서 유자차를 마시며 쉬었다',
        opId: 'op-diary-1',
        nowMs: 1_000,
      }),
    ).toBe(true);
    expect(
      queue.enqueueNickname({
        dateKey: '2027-01-02',
        nickname: '포근한몽망',
        opId: 'op-nick-1',
        nowMs: 1_100,
      }),
    ).toBe(true);
    expect(
      queue.enqueueStamp({
        dateKey: '2027-01-02',
        stampId: 'seal_13_hotteok_steam',
        opId: 'op-stamp-1',
        nowMs: 1_200,
      }),
    ).toBe(true);
    expect(
      queue.enqueueWeatherCache({
        dateKey: '2027-01-02',
        weather: 'rain',
        fetchedAtMs: 1_300,
        opId: 'op-weather-1',
        nowMs: 1_300,
      }),
    ).toBe(true);

    // Duplicate opId is ignored (strictly idempotent)
    expect(
      queue.enqueueStamp({
        dateKey: '2027-01-02',
        stampId: 'seal_13_hotteok_steam',
        opId: 'op-stamp-1',
        nowMs: 1_400,
      }),
    ).toBe(false);

    // Network failure keeps 100% of pending ops and local state intact
    const offlineAttempt = await queue.flushToRemote(async () => {
      throw new Error('network_offline');
    });
    expect(offlineAttempt.status).toBe('deferred_offline');
    expect(offlineAttempt.remainingCount).toBe(4);

    // App restart hydration from persistent storage recovers 100% of offline data
    const rehydrated = new OfflineHanokJournalQueue(storage);
    const beforeSync = rehydrated.getSnapshot();
    expect(beforeSync.diaryNotes).toHaveLength(1);
    expect(beforeSync.diaryNotes[0]?.text).toBe('처마 아래서 유자차를 마시며 쉬었다');
    expect(beforeSync.nickname).toBe('포근한몽망');
    expect(beforeSync.stamps).toEqual(['seal_13_hotteok_steam']);
    expect(beforeSync.weatherCache?.weather).toBe('rain');
    expect(rehydrated.getPendingCount()).toBe(4);

    // Network recovers -> remote acks all 4 ops and returns overlapping + new remote state
    const remoteState = {
      diaryNotes: [
        { dateKey: '2027-01-01', text: '새해 첫 마루 산책', updatedAtMs: 500 },
        // Stale remote version for 2027-01-02 must NOT overwrite newer local note
        { dateKey: '2027-01-02', text: '예전 메모', updatedAtMs: 900 },
      ],
      nickname: '예전별명',
      nicknameUpdatedAtMs: 800,
      stamps: ['seal_13_hotteok_steam', 'seal_14_yuja_steam'],
      weatherCache: { weather: 'snow' as const, dateKey: '2027-01-02', fetchedAtMs: 2_000 },
    };

    const synced = await rehydrated.flushToRemote(async (ops) => ({
      ackedOpIds: ops.map((op) => op.opId),
      remoteState,
    }));
    expect(synced.status).toBe('synced');
    expect(synced.syncedCount).toBe(4);
    expect(synced.remainingCount).toBe(0);

    const afterSync = rehydrated.getSnapshot();
    expect(afterSync.diaryNotes.map((n) => n.dateKey)).toEqual(['2027-01-01', '2027-01-02']);
    expect(afterSync.diaryNotes[1]?.text).toBe('처마 아래서 유자차를 마시며 쉬었다');
    expect(afterSync.nickname).toBe('포근한몽망'); // newer local timestamp won
    expect(afterSync.stamps).toEqual(['seal_13_hotteok_steam', 'seal_14_yuja_steam']);
    expect(afterSync.weatherCache?.weather).toBe('snow'); // newer remote timestamp won

    // Strict idempotency: merging remoteState again yields identical snapshot
    const mergedAgain = mergeHanokSnapshotsIdempotently(afterSync, remoteState);
    expect(mergedAgain).toEqual(afterSync);

    // Re-enqueuing an already-applied opId is rejected cleanly
    expect(
      rehydrated.enqueueDiaryNote({
        dateKey: '2027-01-02',
        text: '중복 재전송 시도',
        opId: 'op-diary-1',
        nowMs: 3_000,
      }),
    ).toBe(false);

    // Corrupted JSON storage falls back without throwing
    const brokenStorage = createMemoryStorageAdapter({
      'mongmang.v5.offline_journal_queue.v1': '{broken-json',
    });
    const recovered = new OfflineHanokJournalQueue(brokenStorage);
    expect(recovered.getPendingCount()).toBe(0);
  });
});

describe('M-S6 Share Pod — 1-Tap "오늘의 몽망이 엽서" Card & Zero-PII Bridge', () => {
  it('supports 9:16 Instagram Story and 4:5 Feed proportions accurately', () => {
    const story = resolvePostcardPreviewFrame('story_9_16');
    const feed = resolvePostcardPreviewFrame('feed_4_5');

    expect(story.exportWidth).toBe(1080);
    expect(story.exportHeight).toBe(1920);
    expect(story.aspectRatio).toBeCloseTo(9 / 16, 5);
    expect(story.labelKo).toBe('스토리 9:16');

    expect(feed.exportWidth).toBe(1080);
    expect(feed.exportHeight).toBe(1350);
    expect(feed.aspectRatio).toBeCloseTo(4 / 5, 5);
    expect(feed.labelKo).toBe('피드 4:5');

    expect(Object.keys(POSTCARD_ASPECT_SPECS)).toEqual(['story_9_16', 'feed_4_5']);
    expect(HANOK_POSTCARD_TOKENS.hanokWoodDeep).toBe('#4D372A');
    expect(HANOK_POSTCARD_TOKENS.hanjiPaper).toBe('#F6F0E4');
  });

  it('strips 100% of PII (phone numbers, emails, RRN, GPS, user IDs) and obscure Hanja from share text', () => {
    expect(containsPersonalIdentifier('연락처 010-1234-5678')).toBe(true);
    expect(containsPersonalIdentifier('집전화 02-987-6543')).toBe(true);
    expect(containsPersonalIdentifier('메일 test.user@hanok.kr')).toBe(true);
    expect(containsPersonalIdentifier('주민 900101-1234567')).toBe(true);
    expect(containsPersonalIdentifier('좌표 37.5665, 126.9780')).toBe(true);
    expect(containsPersonalIdentifier('uid:user_secret_99')).toBe(true);

    const payload = buildTodayPostcardSharePayload({
      dateKey: '2027-01-02',
      weather: 'rain',
      memoryStampTitleKo: '호떡 김 도장 낙관',
      memoryStampDay: 10,
      mongmangQuoteKo:
        '비 오는 마루가 포근해요 010-5555-7777 hello@mong.kr 37.5665, 126.9780 uid:abc123',
      zoneNameKo: '서실',
      companionId: 'mongmangi',
      aspectRatio: 'story_9_16',
    });

    expect(containsPersonalIdentifier(payload.message)).toBe(false);
    expect(containsPersonalIdentifier(payload.sanitizedQuoteKo)).toBe(false);
    expect(containsObscureHanja(payload.message)).toBe(false);
    expect(payload.message).not.toContain('010-5555-7777');
    expect(payload.message).not.toContain('hello@mong.kr');
    expect(payload.message).not.toContain('37.5665');
    expect(payload.message).not.toContain('uid:abc123');
    expect(payload.sanitizedZoneKo).toBe('사랑방'); // 서실 -> 사랑방 normalized
    expect(payload.dateSealText).toBe('2027.01.02');
    expect(formatDateSealText('2027-01-02').readableKo).toBe('2027년 1월 2일');
    expect(stripPersonalIdentifiers('010-1111-2222 따뜻한 차 한 잔')).toBe('따뜻한 차 한 잔');
  });

  it('calls native Share.share and handles offline / unsupported / throwing fallbacks with 0 crashes', async () => {
    const sampleData = {
      dateKey: '2027-01-02',
      weather: 'clear' as const,
      memoryStampTitleKo: '꿀시루떡 온기 도장',
      memoryStampDay: 3,
      mongmangQuoteKo: '햇살이 마루에 길게 내려앉았어요.',
      aspectRatio: 'feed_4_5' as const,
    };

    // 1. Successful share
    const shareFn = vi.fn(async () => ({ action: 'sharedAction' }));
    const ok = await shareTodayMongmangPostcard(sampleData, { shareFn });
    expect(ok.status).toBe('shared');
    expect(shareFn).toHaveBeenCalledTimes(1);
    expect(containsPersonalIdentifier(ok.payload.message)).toBe(false);

    // 2. Dismissed by user
    const dismissed = await shareTodayMongmangPostcard(sampleData, {
      shareFn: vi.fn(async () => ({ action: 'dismissedAction' })),
    });
    expect(dismissed.status).toBe('dismissed');

    // 3. Offline fallback (0 crash)
    const offline = await shareTodayMongmangPostcard(sampleData, { isOffline: true, shareFn });
    expect(offline.status).toBe('fallback_offline');

    // 4. Native bridge unavailable fallback (0 crash)
    const unavailable = await shareTodayMongmangPostcard(sampleData, { shareFn: null });
    expect(unavailable.status).toBe('fallback_unavailable');

    // 5. Native bridge throws error (0 crash)
    const errored = await shareTodayMongmangPostcard(sampleData, {
      shareFn: vi.fn(async () => {
        throw new Error('share_sheet_failed');
      }),
    });
    expect(errored.status).toBe('fallback_error');
  });

  it('renders TodayMongmangShareCard in both 9:16 and 4:5 ratios with weather, stamp, quote, date seal, and 0 PII', () => {
    const cardData = {
      dateKey: '2027-01-02',
      weather: 'snow' as const,
      memoryStampTitleKo: '눈송이 처마 도장',
      memoryStampDay: 14,
      mongmangQuoteKo: '눈 내리는 마당이 고요해요 010-9999-8888',
      zoneNameKo: '대청마루',
      companionId: 'mongmangi' as const,
    };

    const storyHtml = renderToStaticMarkup(
      React.createElement(TodayMongmangShareCard, {
        data: cardData,
        aspectRatio: 'story_9_16',
      }),
    );
    expect(storyHtml).toContain('오늘의 몽망이 엽서');
    expect(storyHtml).toContain('한옥 날씨 · 함박눈');
    expect(storyHtml).toContain('눈송이 처마 도장');
    expect(storyHtml).toContain('눈 내리는 마당이 고요해요');
    expect(storyHtml).toContain('2027.01.02');
    expect(storyHtml).toContain('width:270px');
    expect(storyHtml).toContain('height:480px');
    expect(containsPersonalIdentifier(storyHtml)).toBe(false);
    expect(containsObscureHanja(storyHtml)).toBe(false);

    const feedHtml = renderToStaticMarkup(
      React.createElement(TodayMongmangShareCard, {
        data: cardData,
        aspectRatio: 'feed_4_5',
      }),
    );
    expect(feedHtml).toContain('width:280px');
    expect(feedHtml).toContain('height:350px');
    expect(feedHtml).toContain('피드 4:5');
    expect(containsPersonalIdentifier(feedHtml)).toBe(false);
    expect(containsObscureHanja(feedHtml)).toBe(false);
  });
});
