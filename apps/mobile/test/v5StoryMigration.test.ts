import { describe, expect, it } from 'vitest';
import { getEntitlementState } from '../src/v5/entitlements';
import { containsObscureHanja } from '../src/v5/lexicon';
import {
  createInitialV42JourneyState,
  createPhase1RaisingStore,
  saveNightRitualEntrySync,
  saveV42JourneyStateSync,
  type KeyValueStore,
} from '../src/raising';
import {
  OS_BACKUP_PROVIDERS,
  V5_PACKAGE_BUDGET_META,
  V5_STATE_STORAGE_KEY,
  createOsBackupAdapter,
  loadOrMigrateV5State,
  migrateV42ToV5,
  saveV5State,
} from '../src/v5/migration';
import { advanceStory } from '../src/v5/storyEngine';
import { STORY_BEATS_30D } from '../src/v5/storyContent30d';

function countKoreanSentences(text: string): number {
  return text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0).length;
}

describe('v5.0 Task 3 — Lossless v4.2c Migration & 30-Day Memory-Tag Story Engine', () => {
  it('migrates v4.2c fixture losslessly and idempotently (stamps, diaryNotes, affinity, dayCount, companion)', () => {
    const v42Fixture = {
      version: '4.2c',
      stamps: ['stamp_day1', 'stamp_yuja', 'stamp_gyeongju'],
      diaryNotes: [
        { dateKey: '2027-01-01', text: '따뜻한 유자차를 마셨어요.' },
        { dateKey: '2027-01-02', text: '처마 끝 빗소리가 포근했어요.' },
      ],
      affinity: { poksom: 4, jolgu: 7, ppogwin: 2, dotolryeong: 3 },
      dayCount: 5,
      companion: 'jolgu',
    };

    const migrated = migrateV42ToV5(v42Fixture);
    expect(migrated.schemaVersion).toBe(5);
    expect(migrated.stamps).toEqual(['stamp_day1', 'stamp_yuja', 'stamp_gyeongju']);
    expect(migrated.diaryNotes).toHaveLength(2);
    expect(migrated.diaryNotes[0]?.text).toBe('따뜻한 유자차를 마셨어요.');
    expect(migrated.affinity.jolgu).toBe(7);
    expect(migrated.affinity.poksom).toBe(4);
    expect(migrated.dayCount).toBe(5);
    expect(migrated.companion).toBe('jolgu');
    expect(migrated.storyTags.closestFriend).toBe('jolgu');

    // Idempotency: re-running migrateV42ToV5 produces identical state
    const migratedAgain = migrateV42ToV5(migrated);
    expect(migratedAgain).toEqual(migrated);
  });

  it('initializes clean Day 1 state safely on null, undefined, corrupt JSON, or malformed inputs', () => {
    const badInputs: unknown[] = [null, undefined, '', '{broken json', 12345, [], { dayCount: -99, stamps: 'bad' }];
    for (const bad of badInputs) {
      const state = migrateV42ToV5(bad);
      expect(state.schemaVersion).toBe(5);
      expect(state.dayCount).toBe(1);
      expect(state.stamps).toEqual([]);
      expect(state.diaryNotes).toEqual([]);
      expect(state.storyProgress.currentDay).toBe(1);
    }
  });

  it('separates Android Auto Backup & iOS iCloud backup abstraction and records <=110MB AAB/IPA budget metadata', () => {
    expect(OS_BACKUP_PROVIDERS.android.providerId).toBe('android_auto_backup');
    expect(OS_BACKUP_PROVIDERS.ios.providerId).toBe('ios_icloud');
    expect(OS_BACKUP_PROVIDERS.ios.mindLineLocalOnly).toBe(true);
    expect(OS_BACKUP_PROVIDERS.android.mindLineLocalOnly).toBe(true);

    const iosBackup = createOsBackupAdapter('ios');
    const androidBackup = createOsBackupAdapter('android');
    const state = migrateV42ToV5({
      dayCount: 3,
      stamps: ['s1'],
      diaryNotes: [{ dateKey: '2027-01-01', text: '비밀 마음 한 줄' }],
    });

    const iosPayload = iosBackup.serializeForOsBackup(state);
    const androidPayload = androidBackup.serializeForOsBackup(state);
    expect(iosPayload.providerId).toBe('ios_icloud');
    expect(androidPayload.providerId).toBe('android_auto_backup');
    // Private diary mind-lines stay local-only when stripped for OS sync
    expect(iosPayload.strippedPrivateDiaryCount).toBe(1);
    expect(iosPayload.snapshot.diaryNotes).toEqual([]);
    expect(iosPayload.snapshot.stamps).toEqual(['s1']);

    // <= 110 MB single-arch store download budget (AAB + IPA)
    expect(V5_PACKAGE_BUDGET_META.maxSingleArchDownloadMb).toBeLessThanOrEqual(110);
    expect(V5_PACKAGE_BUDGET_META.androidFormat).toBe('aab');
    expect(V5_PACKAGE_BUDGET_META.iosFormat).toBe('ipa');
    expect(V5_PACKAGE_BUDGET_META.minIosVersion).toBe('15.0');
    expect(V5_PACKAGE_BUDGET_META.minRamGb).toBe(4);
  });

  it('runs Act I (Day 1–7) free and gracefully serves warm Act I side-loops on Day 8+ without Hanok Key (zero hard lock)', () => {
    expect(STORY_BEATS_30D).toHaveLength(30);
    const freeEnt = getEntitlementState({ hanokKey: false });
    const baseMs = Date.UTC(2027, 0, 2, 10, 0, 0);

    let state = migrateV42ToV5({ dayCount: 1 });
    for (let day = 1; day <= 7; day++) {
      const res = advanceStory(state, baseMs + day * 86_400_000, freeEnt);
      expect(res.beat).not.toBeNull();
      expect(res.beat?.act).toBe(1);
      expect(res.beat?.isSideLoop).toBe(false);
      expect(containsObscureHanja(res.beat?.bodyKo ?? '')).toBe(false);
      expect(countKoreanSentences(res.beat?.bodyKo ?? '')).toBeLessThanOrEqual(2);
      state = res.nextState;
    }

    // Day 8 without key -> gentle Act I side loop rotates across loops (M-05), never hard-locks
    const day8Free1 = advanceStory(state, baseMs + 8 * 86_400_000, freeEnt);
    expect(day8Free1.beat).not.toBeNull();
    expect(day8Free1.beat?.act).toBe(1);
    expect(day8Free1.beat?.isSideLoop).toBe(true);
    expect(day8Free1.beat?.gatedAct).toBe(2);
    expect(containsObscureHanja(day8Free1.beat?.bodyKo ?? '')).toBe(false);

    const day8Free2 = advanceStory(day8Free1.nextState, baseMs + 9 * 86_400_000, freeEnt);
    expect(day8Free2.beat?.isSideLoop).toBe(true);
    expect(day8Free2.beat?.titleKo).not.toBe(day8Free1.beat?.titleKo);
  });

  it('losslessly migrates real v4.2c 3-key MMKV stores (raising + nightRitual + v42Journey) and persists v5 state (C-01)', () => {
    const map = new Map<string, string>();
    const kv: KeyValueStore = {
      getString: (k) => map.get(k),
      set: (k, v) => {
        map.set(k, v);
      },
      remove: (k) => {
        map.delete(k);
      },
    };

    const dayMs = 86_400_000;
    const t0 = Date.UTC(2027, 0, 1, 2, 0, 0);
    const store = createPhase1RaisingStore({ storage: kv, now: () => t0 });
    for (let d = 0; d < 4; d += 1) {
      store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: t0 + d * dayMs });
      store.dispatch({ type: 'gentleCare', careId: 'pat_head', nowMs: t0 + d * dayMs + 60_000 });
    }
    store.dispatch({ type: 'greetVisitor', friendId: 'jolgu', nowMs: t0 });
    store.dispatch({ type: 'greetVisitor', friendId: 'jolgu', nowMs: t0 + dayMs });
    store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: t0 + 2 * dayMs });
    store.dispatch({
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: t0 + 3 * dayMs,
    });

    saveNightRitualEntrySync(kv, {
      dateKey: '2027-01-01',
      stoneId: 'celadon',
      grindStrokes: 2,
      whisperText: '오늘 밤 처마 끝 빗소리가 잔잔했어요.',
      ambientId: 'eaves_rain',
      linkedFriendId: 'jolgu',
      linkedDestinationId: 'gyeongju',
      createdAtMs: t0 + 12 * 3_600_000,
    });

    saveV42JourneyStateSync(kv, {
      ...createInitialV42JourneyState('ko'),
      selectedCompanion: 'jolgu',
      collectedV42Destinations: ['gyeongju', 'jeonju'],
    });

    // Direct Phase1RaisingState migration preserves seals, days, intimacy, active outing
    const directMigrated = migrateV42ToV5(store.getState());
    expect(directMigrated.dayCount).toBe(4);
    expect(directMigrated.stamps.length).toBeGreaterThan(0);
    expect(directMigrated.affinity.jolgu).toBeGreaterThan(0);
    expect(directMigrated.trip.active).toBe(true);
    expect(directMigrated.trip.destination).toBe('gyeongju');

    // Full 3-key MMKV migration via loadOrMigrateV5State preserves ALL 3 stores
    const migrated = loadOrMigrateV5State(kv);
    expect(migrated.schemaVersion).toBe(5);
    expect(migrated.dayCount).toBe(4);
    expect(migrated.stamps.length).toBeGreaterThan(0);
    expect(migrated.diaryNotes).toHaveLength(1);
    expect(migrated.diaryNotes[0]?.text).toBe('오늘 밤 처마 끝 빗소리가 잔잔했어요.');
    expect(migrated.affinity.jolgu).toBeGreaterThan(0);
    expect(migrated.affinity.poksom).toBeGreaterThan(0);
    expect(migrated.companion).toBe('jolgu');
    expect(migrated.storyTags.completedTrips).toEqual(expect.arrayContaining(['gyeongju', 'jeonju']));
    expect(migrated.trip.active).toBe(true);
    expect(map.has(V5_STATE_STORAGE_KEY)).toBe(true);

    // Subsequent saveV5State + loadOrMigrateV5State reads persisted v5 state without reverting
    const updated = { ...migrated, dayCount: 9, stamps: [...migrated.stamps, 'v5_lantern_lit'] };
    saveV5State(kv, updated);
    const reloaded = loadOrMigrateV5State(kv);
    expect(reloaded.dayCount).toBe(9);
    expect(reloaded.stamps).toContain('v5_lantern_lit');
  });

  it('triggers Day 26 도톨령 letter fallback when 보부상 fog visit has not occurred', () => {
    const keyEnt = getEntitlementState({ hanokKey: true });
    const state = {
      ...migrateV42ToV5({ dayCount: 26 }),
      storyProgress: {
        currentDay: 26,
        completedBeatIds: [],
        seenBobusangVisit: false,
        lastAdvanceMs: 0,
      },
    };

    const res = advanceStory(state, Date.UTC(2027, 0, 28, 10, 0, 0), keyEnt);
    expect(res.beat).not.toBeNull();
    expect(res.beat?.day).toBe(26);
    expect(res.beat?.speaker).toBe('dotolryeong');
    expect(res.beat?.isFallbackRoute).toBe(true);
    expect(res.beat?.bodyKo).toContain('도톨령');
    expect(res.beat?.bodyKo).toContain('편지');
    expect(containsObscureHanja(res.beat?.bodyKo ?? '')).toBe(false);
  });

  it('visibly personalizes Day 10 and Day 30 finale text by closestFriend and favoriteSnack (<=2 sentences, easy Korean)', () => {
    const keyEnt = getEntitlementState({ hanokKey: true });

    const stateA = {
      ...migrateV42ToV5({ dayCount: 10, companion: 'poksom' }),
      storyTags: {
        ...migrateV42ToV5(null).storyTags,
        closestFriend: 'poksom' as const,
        favoriteSnack: 'honey_sirutteok' as const,
        favoriteWeather: 'rain' as const,
      },
      storyProgress: {
        currentDay: 10,
        completedBeatIds: [],
        seenBobusangVisit: true,
        lastAdvanceMs: 0,
      },
    };

    const stateB = {
      ...stateA,
      storyTags: {
        ...stateA.storyTags,
        closestFriend: 'jolgu' as const,
        favoriteSnack: 'yuja_tea' as const,
        favoriteWeather: 'snow' as const,
      },
    };

    const day10A = advanceStory(stateA, Date.UTC(2027, 0, 12, 10, 0, 0), keyEnt);
    const day10B = advanceStory(stateB, Date.UTC(2027, 0, 12, 10, 0, 0), keyEnt);
    expect(day10A.beat?.bodyKo).not.toBe(day10B.beat?.bodyKo);
    expect(day10A.beat?.bodyKo).toContain('폭솜');
    expect(day10A.beat?.bodyKo).toContain('꿀시루떡');
    expect(day10B.beat?.bodyKo).toContain('졸구');
    expect(day10B.beat?.bodyKo).toContain('유자차');
    expect(countKoreanSentences(day10A.beat?.bodyKo ?? '')).toBeLessThanOrEqual(2);
    expect(countKoreanSentences(day10B.beat?.bodyKo ?? '')).toBeLessThanOrEqual(2);

    const day30A = advanceStory(
      { ...stateA, dayCount: 30, storyProgress: { ...stateA.storyProgress, currentDay: 30 } },
      Date.UTC(2027, 1, 1, 20, 0, 0),
      keyEnt,
    );
    const day30B = advanceStory(
      { ...stateB, dayCount: 30, storyProgress: { ...stateB.storyProgress, currentDay: 30 } },
      Date.UTC(2027, 1, 1, 20, 0, 0),
      keyEnt,
    );
    expect(day30A.beat?.bodyKo).not.toBe(day30B.beat?.bodyKo);
    expect(day30A.beat?.bodyKo).toContain('폭솜');
    expect(day30B.beat?.bodyKo).toContain('졸구');
    expect(countKoreanSentences(day30A.beat?.bodyKo ?? '')).toBeLessThanOrEqual(2);
    expect(countKoreanSentences(day30B.beat?.bodyKo ?? '')).toBeLessThanOrEqual(2);
    expect(containsObscureHanja(day30A.beat?.bodyKo ?? '')).toBe(false);
    expect(containsObscureHanja(day30B.beat?.bodyKo ?? '')).toBe(false);
  });
});
