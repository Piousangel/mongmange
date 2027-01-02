// M-S6 Retention Pod — 0-Punishment Hanok Care Rhythm & Offline Durable Journal Queue
// - Daily & weekly Hanok care rhythm: zero streak resets, zero deductions even after weeks away.
// - Returning after days away preserves all warmth and greets the user with cozy welcome copy.
// - OfflineHanokJournalQueue preserves diary notes, nickname, stamps, and weather cache 100% locally
//   while offline and performs strictly idempotent merge upon reconnection.

import type { HanokWeatherId } from './gentleLocalNotifications';

export type CareRhythmKind =
  | 'morning_greeting'
  | 'sirutteok_share'
  | 'weather_listen'
  | 'diary_note'
  | 'stamp_press'
  | 'friend_pat';

export type WeeklyBloomStage = 'seed' | 'sprout' | 'lantern' | 'hanok_glow';

export const CARE_RHYTHM_WARMTH_REWARD: Readonly<Record<CareRhythmKind, number>> = {
  morning_greeting: 1,
  sirutteok_share: 2,
  weather_listen: 1,
  diary_note: 2,
  stamp_press: 1,
  friend_pat: 1,
} as const;

export const CARE_RHYTHM_LABELS_KO: Readonly<Record<CareRhythmKind, string>> = {
  morning_greeting: '마루 아침 인사',
  sirutteok_share: '꿀시루떡 나눠 먹기',
  weather_listen: '처마 날씨 소리 듣기',
  diary_note: '오늘 한 줄 남기기',
  stamp_press: '기억 도장 찍기',
  friend_pat: '몽망이 쓰다듬기',
} as const;

export const WELCOME_BACK_WARMTH_COPY_KO = {
  shortBreak: '다시 와줘서 포근해요. 한옥 온기는 어제 모습 그대로 남아 있어요.',
  longBreak: '오랜만에 다시 와줘서 포근해요. 쉬고 온 날도 온기는 고스란히 쌓여 있어요.',
  dailyGreeting: '오늘도 편안한 속도로 한옥에 머물다 가요.',
} as const;

export interface HanokCareRhythmState {
  readonly totalWarmth: number;
  readonly totalVisitDays: number;
  readonly currentWeekKey: string | null;
  readonly activeDaysInCurrentWeek: readonly string[];
  readonly lastVisitDateKey: string | null;
  readonly todayDateKey: string | null;
  readonly todayCompletedKinds: readonly CareRhythmKind[];
  readonly welcomeBackBannerKo: string | null;
  readonly lastAwayDays: number;
}

export interface WeeklyCareRhythmSummary {
  readonly weekKey: string;
  readonly activeDaysCount: number;
  readonly totalWarmth: number;
  readonly totalVisitDays: number;
  readonly bloomStage: WeeklyBloomStage;
  readonly isReturningWarmly: boolean;
  readonly summaryKo: string;
}

export function createInitialCareRhythmState(): HanokCareRhythmState {
  return {
    totalWarmth: 0,
    totalVisitDays: 0,
    currentWeekKey: null,
    activeDaysInCurrentWeek: [],
    lastVisitDateKey: null,
    todayDateKey: null,
    todayCompletedKinds: [],
    welcomeBackBannerKo: null,
    lastAwayDays: 0,
  };
}

function parseDateKeyUtcMs(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    throw new Error(`Invalid dateKey format (expected YYYY-MM-DD): ${dateKey}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Date.UTC(year, month - 1, day);
}

export function diffDateKeysDays(prevKey: string, nextKey: string): number {
  const prevMs = parseDateKeyUtcMs(prevKey);
  const nextMs = parseDateKeyUtcMs(nextKey);
  return Math.round((nextMs - prevMs) / 86_400_000);
}

export function getIsoWeekKey(dateKey: string): string {
  const utcDate = new Date(parseDateKeyUtcMs(dateKey));
  const dayNum = utcDate.getUTCDay() || 7; // Mon=1 .. Sun=7
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utcDate.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utcDate.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function resolveWeeklyBloomStage(activeDaysCount: number): WeeklyBloomStage {
  if (activeDaysCount >= 5) return 'hanok_glow';
  if (activeDaysCount >= 3) return 'lantern';
  if (activeDaysCount >= 1) return 'sprout';
  return 'seed';
}

/**
 * Records a Hanok visit on `dateKey` with 0% punishment:
 * - Returning after 1, 7, or 90 days NEVER deducts or resets `totalWarmth` or `totalVisitDays`.
 * - Adds +1 gentle visit warmth once per unique calendar day.
 * - Sets a warm welcome-back banner when returning after 2+ days away.
 */
export function recordHanokVisit(
  state: HanokCareRhythmState,
  dateKey: string,
): HanokCareRhythmState {
  const weekKey = getIsoWeekKey(dateKey);
  const isSameDay = state.todayDateKey === dateKey;

  if (isSameDay) {
    return state;
  }

  const awayDays =
    state.lastVisitDateKey !== null ? Math.max(0, diffDateKeysDays(state.lastVisitDateKey, dateKey)) : 0;

  let welcomeBackBannerKo: string | null = WELCOME_BACK_WARMTH_COPY_KO.dailyGreeting;
  if (awayDays >= 7) {
    welcomeBackBannerKo = WELCOME_BACK_WARMTH_COPY_KO.longBreak;
  } else if (awayDays >= 2) {
    welcomeBackBannerKo = WELCOME_BACK_WARMTH_COPY_KO.shortBreak;
  }

  const nextWeekDays =
    state.currentWeekKey === weekKey
      ? state.activeDaysInCurrentWeek.includes(dateKey)
        ? state.activeDaysInCurrentWeek
        : [...state.activeDaysInCurrentWeek, dateKey].sort()
      : [dateKey];

  const isBackwardDate =
    state.lastVisitDateKey !== null && diffDateKeysDays(state.lastVisitDateKey, dateKey) < 0;

  return {
    totalWarmth: state.totalWarmth + 1,
    totalVisitDays: state.totalVisitDays + 1,
    currentWeekKey: weekKey,
    activeDaysInCurrentWeek: nextWeekDays,
    lastVisitDateKey: isBackwardDate ? state.lastVisitDateKey : dateKey,
    todayDateKey: dateKey,
    todayCompletedKinds: [],
    welcomeBackBannerKo,
    lastAwayDays: awayDays,
  };
}

/**
 * Records a daily care rhythm action. Strictly idempotent per (dateKey, kind):
 * repeating the same action on the same day never double-counts and never subtracts warmth.
 */
export function recordCareRhythmAction(
  state: HanokCareRhythmState,
  dateKey: string,
  kind: CareRhythmKind,
): HanokCareRhythmState {
  const visited = recordHanokVisit(state, dateKey);
  if (visited.todayCompletedKinds.includes(kind)) {
    return visited;
  }
  const warmthGain = CARE_RHYTHM_WARMTH_REWARD[kind];
  return {
    ...visited,
    totalWarmth: visited.totalWarmth + warmthGain,
    todayCompletedKinds: [...visited.todayCompletedKinds, kind],
  };
}

export function summarizeWeeklyCareRhythm(
  state: HanokCareRhythmState,
  referenceDateKey: string,
): WeeklyCareRhythmSummary {
  const weekKey = getIsoWeekKey(referenceDateKey);
  const activeDaysCount =
    state.currentWeekKey === weekKey ? state.activeDaysInCurrentWeek.length : 0;
  const bloomStage = resolveWeeklyBloomStage(activeDaysCount);
  const isReturningWarmly = state.lastAwayDays >= 2;

  let summaryKo: string;
  if (isReturningWarmly && state.welcomeBackBannerKo) {
    summaryKo = state.welcomeBackBannerKo;
  } else if (activeDaysCount === 0) {
    summaryKo = '이번 주도 편한 날에 들러 쉬어가요. 쌓아둔 온기는 그대로 남아 있어요.';
  } else {
    summaryKo = `이번 주 ${activeDaysCount}일 한옥에 머물렀어요. 누적 온기는 ${state.totalWarmth}점이에요.`;
  }

  return {
    weekKey,
    activeDaysCount,
    totalWarmth: state.totalWarmth,
    totalVisitDays: state.totalVisitDays,
    bloomStage,
    isReturningWarmly,
    summaryKo,
  };
}

// ============================================================================
// Offline Durability Storage Queue (OfflineHanokJournalQueue)
// ============================================================================

export interface KeyValueStorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export function createMemoryStorageAdapter(
  initial: Readonly<Record<string, string>> = {},
): KeyValueStorageAdapter {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string): string | null {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string): void {
      map.set(key, value);
    },
    removeItem(key: string): void {
      map.delete(key);
    },
  };
}

export interface OfflineDiaryEntry {
  readonly dateKey: string;
  readonly text: string;
  readonly updatedAtMs: number;
}

export interface OfflineWeatherCache {
  readonly weather: HanokWeatherId;
  readonly dateKey: string;
  readonly fetchedAtMs: number;
}

export type OfflineJournalOperation =
  | {
      readonly kind: 'diary_note';
      readonly opId: string;
      readonly dateKey: string;
      readonly text: string;
      readonly createdAtMs: number;
    }
  | {
      readonly kind: 'nickname_update';
      readonly opId: string;
      readonly dateKey: string;
      readonly nickname: string;
      readonly createdAtMs: number;
    }
  | {
      readonly kind: 'stamp_unlock';
      readonly opId: string;
      readonly dateKey: string;
      readonly stampId: string;
      readonly createdAtMs: number;
    }
  | {
      readonly kind: 'weather_cache';
      readonly opId: string;
      readonly dateKey: string;
      readonly weather: HanokWeatherId;
      readonly fetchedAtMs: number;
      readonly createdAtMs: number;
    };

export interface OfflineHanokSnapshot {
  readonly schemaVersion: 1;
  readonly diaryNotes: readonly OfflineDiaryEntry[];
  readonly nickname: string | null;
  readonly nicknameUpdatedAtMs: number;
  readonly stamps: readonly string[];
  readonly weatherCache: OfflineWeatherCache | null;
  readonly pendingOps: readonly OfflineJournalOperation[];
  readonly appliedOpIds: readonly string[];
}

export interface RemoteHanokMergeState {
  readonly diaryNotes?: readonly OfflineDiaryEntry[];
  readonly nickname?: string | null;
  readonly nicknameUpdatedAtMs?: number;
  readonly stamps?: readonly string[];
  readonly weatherCache?: OfflineWeatherCache | null;
}

export interface RemoteSyncAck {
  readonly ackedOpIds: readonly string[];
  readonly remoteState?: RemoteHanokMergeState;
}

export type RemoteSyncHandler = (
  ops: readonly OfflineJournalOperation[],
) => Promise<RemoteSyncAck>;

export interface OfflineFlushResult {
  readonly status: 'synced' | 'noop_empty' | 'deferred_offline';
  readonly syncedCount: number;
  readonly remainingCount: number;
  readonly errorReason?: string;
}

export const DEFAULT_OFFLINE_QUEUE_STORAGE_KEY = 'mongmang.v5.offline_journal_queue.v1' as const;

export function createEmptyOfflineSnapshot(): OfflineHanokSnapshot {
  return {
    schemaVersion: 1,
    diaryNotes: [],
    nickname: null,
    nicknameUpdatedAtMs: 0,
    stamps: [],
    weatherCache: null,
    pendingOps: [],
    appliedOpIds: [],
  };
}

function mergeDiaryNotesIdempotently(
  local: readonly OfflineDiaryEntry[],
  remote: readonly OfflineDiaryEntry[],
): readonly OfflineDiaryEntry[] {
  const byDate = new Map<string, OfflineDiaryEntry>();
  for (const entry of [...local, ...remote]) {
    const existing = byDate.get(entry.dateKey);
    if (!existing) {
      byDate.set(entry.dateKey, entry);
      continue;
    }
    if (entry.updatedAtMs > existing.updatedAtMs) {
      byDate.set(entry.dateKey, entry);
    } else if (
      entry.updatedAtMs === existing.updatedAtMs &&
      entry.text.length > existing.text.length
    ) {
      byDate.set(entry.dateKey, entry);
    }
  }
  return [...byDate.values()].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

function mergeStampsIdempotently(
  local: readonly string[],
  remote: readonly string[],
): readonly string[] {
  const set = new Set<string>();
  for (const stamp of local) {
    const trimmed = stamp.trim();
    if (trimmed) set.add(trimmed);
  }
  for (const stamp of remote) {
    const trimmed = stamp.trim();
    if (trimmed) set.add(trimmed);
  }
  return [...set].sort();
}

/**
 * Pure idempotent merge of local offline snapshot with remote server state:
 * - Diary notes: keyed by dateKey, latest updatedAtMs wins (0 duplicates).
 * - Nickname: latest nicknameUpdatedAtMs wins (never clobbers with null).
 * - Stamps: monotonic sorted set union (never loses unlocked stamps).
 * - Weather cache: latest fetchedAtMs wins.
 */
export function mergeHanokSnapshotsIdempotently(
  local: OfflineHanokSnapshot,
  remote: RemoteHanokMergeState | null | undefined,
): OfflineHanokSnapshot {
  if (!remote) return local;

  const diaryNotes = mergeDiaryNotesIdempotently(local.diaryNotes, remote.diaryNotes ?? []);
  const stamps = mergeStampsIdempotently(local.stamps, remote.stamps ?? []);

  let nickname = local.nickname;
  let nicknameUpdatedAtMs = local.nicknameUpdatedAtMs;
  if (
    typeof remote.nickname === 'string' &&
    remote.nickname.trim().length > 0 &&
    (remote.nicknameUpdatedAtMs ?? 0) > local.nicknameUpdatedAtMs
  ) {
    nickname = remote.nickname.trim();
    nicknameUpdatedAtMs = remote.nicknameUpdatedAtMs ?? local.nicknameUpdatedAtMs;
  }

  let weatherCache = local.weatherCache;
  if (remote.weatherCache) {
    if (!weatherCache || remote.weatherCache.fetchedAtMs > weatherCache.fetchedAtMs) {
      weatherCache = remote.weatherCache;
    }
  }

  return {
    ...local,
    diaryNotes,
    nickname,
    nicknameUpdatedAtMs,
    stamps,
    weatherCache,
  };
}

function applyOperationToSnapshot(
  snapshot: OfflineHanokSnapshot,
  op: OfflineJournalOperation,
): OfflineHanokSnapshot {
  switch (op.kind) {
    case 'diary_note':
      return {
        ...snapshot,
        diaryNotes: mergeDiaryNotesIdempotently(snapshot.diaryNotes, [
          { dateKey: op.dateKey, text: op.text, updatedAtMs: op.createdAtMs },
        ]),
      };
    case 'nickname_update': {
      const trimmed = op.nickname.trim();
      if (!trimmed || op.createdAtMs < snapshot.nicknameUpdatedAtMs) {
        return snapshot;
      }
      return {
        ...snapshot,
        nickname: trimmed,
        nicknameUpdatedAtMs: op.createdAtMs,
      };
    }
    case 'stamp_unlock':
      return {
        ...snapshot,
        stamps: mergeStampsIdempotently(snapshot.stamps, [op.stampId]),
      };
    case 'weather_cache':
      if (snapshot.weatherCache && op.fetchedAtMs < snapshot.weatherCache.fetchedAtMs) {
        return snapshot;
      }
      return {
        ...snapshot,
        weatherCache: {
          weather: op.weather,
          dateKey: op.dateKey,
          fetchedAtMs: op.fetchedAtMs,
        },
      };
  }
}

export class OfflineHanokJournalQueue {
  private readonly storage: KeyValueStorageAdapter;
  private readonly storageKey: string;
  private snapshot: OfflineHanokSnapshot;

  constructor(
    storage: KeyValueStorageAdapter = createMemoryStorageAdapter(),
    storageKey: string = DEFAULT_OFFLINE_QUEUE_STORAGE_KEY,
  ) {
    this.storage = storage;
    this.storageKey = storageKey;
    this.snapshot = this.hydrate();
  }

  private hydrate(): OfflineHanokSnapshot {
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return createEmptyOfflineSnapshot();
      const parsed = JSON.parse(raw) as Partial<OfflineHanokSnapshot> | null;
      if (!parsed || parsed.schemaVersion !== 1) {
        return createEmptyOfflineSnapshot();
      }
      return {
        schemaVersion: 1,
        diaryNotes: Array.isArray(parsed.diaryNotes) ? parsed.diaryNotes : [],
        nickname: typeof parsed.nickname === 'string' ? parsed.nickname : null,
        nicknameUpdatedAtMs:
          typeof parsed.nicknameUpdatedAtMs === 'number' ? parsed.nicknameUpdatedAtMs : 0,
        stamps: Array.isArray(parsed.stamps) ? parsed.stamps : [],
        weatherCache: parsed.weatherCache ?? null,
        pendingOps: Array.isArray(parsed.pendingOps) ? parsed.pendingOps : [],
        appliedOpIds: Array.isArray(parsed.appliedOpIds) ? parsed.appliedOpIds : [],
      };
    } catch {
      return createEmptyOfflineSnapshot();
    }
  }

  private persist(): void {
    this.storage.setItem(this.storageKey, JSON.stringify(this.snapshot));
  }

  private enqueueOperation(op: OfflineJournalOperation): boolean {
    const alreadyPending = this.snapshot.pendingOps.some((item) => item.opId === op.opId);
    const alreadyApplied = this.snapshot.appliedOpIds.includes(op.opId);
    if (alreadyPending || alreadyApplied) {
      return false;
    }

    const updated = applyOperationToSnapshot(this.snapshot, op);
    this.snapshot = {
      ...updated,
      pendingOps: [...updated.pendingOps, op],
    };
    this.persist();
    return true;
  }

  enqueueDiaryNote(input: {
    readonly dateKey: string;
    readonly text: string;
    readonly opId?: string;
    readonly nowMs?: number;
  }): boolean {
    const text = input.text.trim();
    if (!text) return false;
    const nowMs = input.nowMs ?? Date.now();
    const opId = input.opId ?? `diary:${input.dateKey}:${nowMs}`;
    return this.enqueueOperation({
      kind: 'diary_note',
      opId,
      dateKey: input.dateKey,
      text,
      createdAtMs: nowMs,
    });
  }

  enqueueNickname(input: {
    readonly dateKey: string;
    readonly nickname: string;
    readonly opId?: string;
    readonly nowMs?: number;
  }): boolean {
    const nickname = input.nickname.trim().slice(0, 16);
    if (!nickname) return false;
    const nowMs = input.nowMs ?? Date.now();
    const opId = input.opId ?? `nickname:${nickname}:${nowMs}`;
    return this.enqueueOperation({
      kind: 'nickname_update',
      opId,
      dateKey: input.dateKey,
      nickname,
      createdAtMs: nowMs,
    });
  }

  enqueueStamp(input: {
    readonly dateKey: string;
    readonly stampId: string;
    readonly opId?: string;
    readonly nowMs?: number;
  }): boolean {
    const stampId = input.stampId.trim();
    if (!stampId) return false;
    const nowMs = input.nowMs ?? Date.now();
    const opId = input.opId ?? `stamp:${stampId}`;
    return this.enqueueOperation({
      kind: 'stamp_unlock',
      opId,
      dateKey: input.dateKey,
      stampId,
      createdAtMs: nowMs,
    });
  }

  enqueueWeatherCache(input: {
    readonly dateKey: string;
    readonly weather: HanokWeatherId;
    readonly fetchedAtMs?: number;
    readonly opId?: string;
    readonly nowMs?: number;
  }): boolean {
    const nowMs = input.nowMs ?? Date.now();
    const fetchedAtMs = input.fetchedAtMs ?? nowMs;
    const opId = input.opId ?? `weather:${input.dateKey}:${input.weather}:${fetchedAtMs}`;
    return this.enqueueOperation({
      kind: 'weather_cache',
      opId,
      dateKey: input.dateKey,
      weather: input.weather,
      fetchedAtMs,
      createdAtMs: nowMs,
    });
  }

  getSnapshot(): OfflineHanokSnapshot {
    return this.snapshot;
  }

  getPendingCount(): number {
    return this.snapshot.pendingOps.length;
  }

  /**
   * Flushes pending offline operations to a remote sync handler.
   * - On network error/rejection: keeps 100% of local data and pendingOps intact.
   * - On success: acknowledges synced opIds and merges remoteState idempotently.
   */
  async flushToRemote(remoteSync: RemoteSyncHandler): Promise<OfflineFlushResult> {
    if (this.snapshot.pendingOps.length === 0) {
      return {
        status: 'noop_empty',
        syncedCount: 0,
        remainingCount: 0,
      };
    }

    const batch = [...this.snapshot.pendingOps];
    try {
      const ack = await remoteSync(batch);
      const ackedSet = new Set(ack.ackedOpIds);
      const remainingOps = this.snapshot.pendingOps.filter((op) => !ackedSet.has(op.opId));
      const nextApplied = [...new Set([...this.snapshot.appliedOpIds, ...ack.ackedOpIds])];

      let nextSnapshot: OfflineHanokSnapshot = {
        ...this.snapshot,
        pendingOps: remainingOps,
        appliedOpIds: nextApplied,
      };
      if (ack.remoteState) {
        nextSnapshot = mergeHanokSnapshotsIdempotently(nextSnapshot, ack.remoteState);
      }

      this.snapshot = nextSnapshot;
      this.persist();

      return {
        status: 'synced',
        syncedCount: batch.length - remainingOps.length,
        remainingCount: remainingOps.length,
      };
    } catch (err) {
      const errorReason = err instanceof Error ? err.message : 'network_unavailable';
      return {
        status: 'deferred_offline',
        syncedCount: 0,
        remainingCount: this.snapshot.pendingOps.length,
        errorReason,
      };
    }
  }
}
