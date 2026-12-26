// 낮 서실 3기둥 + 뭉실단 4친구 비침습 로컬 스토어(MMKV/localStorage 키: `mong.dayStudio.v1`).
// - packages/core의 State / V3Block 세이브 스키마를 0줄 변경하고 완전 격리한다.
// - R11 무추적 준수: 수면 시각·수면 시간·연속 스트릭·건강지표·사용자 원문 필드 0건.
// - unify-mungsil-world 정식 기본 ON (`visitors.enabled: true`).
import { useSyncExternalStore } from 'react';
import {
  MUNGSIL_FRIEND_IDS,
  STUDY_PROP_IDS,
  type MungsilFriendId,
  type StudyPropId,
} from '../assets/plushRegistry';
import {
  MOOD_ORDER,
  kstEpochDay,
  pickMoodBridgeById,
  type MongMoodId,
} from '../content/daytimeContent';
import { kv } from '../game/storage';

export const DAY_STUDIO_STORAGE_KEY = 'mong.dayStudio.v1';

export interface DayMoodSelection {
  readonly dayKey: number;
  readonly moodId: MongMoodId;
  readonly bridgeId: string;
}

export interface DayStudioState {
  readonly v: 1;
  /** 먹방울(간식·교감 재화, 차감/벌점 없음) */
  readonly inkDrops: number;
  /** 기둥 B: 3초 5색 기분 먹물 선택(밤·아침 한지 두루마리 연결용) */
  readonly moodInk: DayMoodSelection | null;
  /** 기둥 A: 오늘 완료한 작은 돌봄 루틴 ID 목록(dayKey 변경 시 조용히 초기화, 스트릭 0) */
  readonly careDayKey: number | null;
  readonly completedCareIds: readonly string[];
  /** 기둥 A: 30초 먹물 원 호흡을 오늘 마친 dayKey */
  readonly breathDayKey: number | null;
  /** 간식·쓰다듬기 16종 대사 순환용 단순 카운터 */
  readonly snackCount: number;
  readonly petCount: number;
  /** 기둥 C: 열어본 산책 편지 ID 도감 & 원목 선반 배치 소품(최대 3종) */
  readonly seenLetterIds: readonly string[];
  readonly shelfPropIds: readonly StudyPropId[];
  /** 기둥 C: 뭉실단 4친구 정식 기본 ON(unify-mungsil-world) */
  readonly visitors: {
    readonly enabled: boolean;
    readonly collectedSeals: readonly MungsilFriendId[];
    readonly exchangedDayKey: number | null;
    readonly chosenReplyByVisitId: Readonly<Record<string, string>>;
  };
  /** K3 위기 또는 애도 상태가 관측된 마지막 시각(epoch ms, 72시간 fail-closed 가드용 — R11 무추적 준수) */
  readonly lastCrisisOrMournAtMs: number | null;
}

export function createInitialDayStudioState(): DayStudioState {
  return {
    v: 1,
    inkDrops: 12,
    moodInk: null,
    careDayKey: null,
    completedCareIds: [],
    breathDayKey: null,
    snackCount: 0,
    petCount: 0,
    seenLetterIds: ['MWL-01'],
    shelfPropIds: ['prop-moon-lantern', 'snack-yuja-tea'],
    visitors: {
      enabled: true,
      collectedSeals: ['poksom'],
      exchangedDayKey: null,
      chosenReplyByVisitId: {},
    },
    lastCrisisOrMournAtMs: null,
  };
}

function sanitizeState(raw: unknown): DayStudioState {
  const base = createInitialDayStudioState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1) return base;

  const inkDrops =
    typeof obj.inkDrops === 'number' && Number.isFinite(obj.inkDrops) && obj.inkDrops >= 0
      ? Math.min(999, Math.floor(obj.inkDrops))
      : base.inkDrops;

  let moodInk: DayMoodSelection | null = null;
  if (obj.moodInk && typeof obj.moodInk === 'object') {
    const m = obj.moodInk as Record<string, unknown>;
    if (
      typeof m.dayKey === 'number' &&
      typeof m.moodId === 'string' &&
      (MOOD_ORDER as readonly string[]).includes(m.moodId) &&
      typeof m.bridgeId === 'string'
    ) {
      moodInk = { dayKey: m.dayKey, moodId: m.moodId as MongMoodId, bridgeId: m.bridgeId };
    }
  }

  const careDayKey = typeof obj.careDayKey === 'number' ? obj.careDayKey : null;
  const completedCareIds = Array.isArray(obj.completedCareIds)
    ? obj.completedCareIds.filter((x): x is string => typeof x === 'string')
    : [];
  const breathDayKey = typeof obj.breathDayKey === 'number' ? obj.breathDayKey : null;
  const snackCount = typeof obj.snackCount === 'number' && obj.snackCount >= 0 ? Math.floor(obj.snackCount) : 0;
  const petCount = typeof obj.petCount === 'number' && obj.petCount >= 0 ? Math.floor(obj.petCount) : 0;

  const seenLetterIds = Array.isArray(obj.seenLetterIds)
    ? obj.seenLetterIds.filter((x): x is string => typeof x === 'string')
    : base.seenLetterIds;

  const shelfPropIds = Array.isArray(obj.shelfPropIds)
    ? obj.shelfPropIds
        .filter((x): x is StudyPropId => typeof x === 'string' && (STUDY_PROP_IDS as readonly string[]).includes(x))
        .slice(0, 3)
    : base.shelfPropIds;

  const visRaw = obj.visitors && typeof obj.visitors === 'object' ? (obj.visitors as Record<string, unknown>) : {};
  const collectedSeals = Array.isArray(visRaw.collectedSeals)
    ? visRaw.collectedSeals.filter(
        (x): x is MungsilFriendId => typeof x === 'string' && (MUNGSIL_FRIEND_IDS as readonly string[]).includes(x),
      )
    : base.visitors.collectedSeals;
  const chosenReplyByVisitId: Record<string, string> = {};
  if (visRaw.chosenReplyByVisitId && typeof visRaw.chosenReplyByVisitId === 'object') {
    for (const [k, v] of Object.entries(visRaw.chosenReplyByVisitId as Record<string, unknown>)) {
      if (typeof v === 'string') chosenReplyByVisitId[k] = v;
    }
  }

  const lastCrisisOrMournAtMs =
    typeof obj.lastCrisisOrMournAtMs === 'number' && Number.isFinite(obj.lastCrisisOrMournAtMs) && obj.lastCrisisOrMournAtMs >= 0
      ? obj.lastCrisisOrMournAtMs
      : null;

  return {
    v: 1,
    inkDrops,
    moodInk,
    careDayKey,
    completedCareIds,
    breathDayKey,
    snackCount,
    petCount,
    seenLetterIds,
    shelfPropIds: shelfPropIds.length > 0 ? shelfPropIds : base.shelfPropIds,
    visitors: {
      enabled: typeof visRaw.enabled === 'boolean' ? visRaw.enabled : true,
      collectedSeals,
      exchangedDayKey: typeof visRaw.exchangedDayKey === 'number' ? visRaw.exchangedDayKey : null,
      chosenReplyByVisitId,
    },
    lastCrisisOrMournAtMs,
  };
}

let current: DayStudioState | null = null;
const listeners = new Set<() => void>();

function loadOnce(): DayStudioState {
  if (current) return current;
  try {
    const raw = kv.getString(DAY_STUDIO_STORAGE_KEY);
    current = raw ? sanitizeState(JSON.parse(raw)) : createInitialDayStudioState();
  } catch {
    current = createInitialDayStudioState();
  }
  return current;
}

function commit(next: DayStudioState): DayStudioState {
  current = next;
  try {
    kv.set(DAY_STUDIO_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* 저장 실패 시에도 메모리 상태 유지 */
  }
  listeners.forEach((fn) => fn());
  return next;
}

export function getDayStudioState(): DayStudioState {
  return loadOnce();
}

export function resetDayStudioState(): DayStudioState {
  try {
    kv.remove(DAY_STUDIO_STORAGE_KEY);
  } catch {
    /* 무시 */
  }
  return commit(createInitialDayStudioState());
}

export function recordDayPet(): DayStudioState {
  const prev = loadOnce();
  return commit({
    ...prev,
    petCount: prev.petCount + 1,
    inkDrops: Math.min(999, prev.inkDrops + 1),
  });
}

export function giveDaySnack(cost = 0): { state: DayStudioState; ok: boolean } {
  const prev = loadOnce();
  const spend = Math.max(0, Math.min(cost, prev.inkDrops));
  const next = commit({
    ...prev,
    inkDrops: Math.max(0, prev.inkDrops - spend),
    snackCount: prev.snackCount + 1,
  });
  return { state: next, ok: true };
}

export function completeDayCareRoutine(routineId: string, nowMs: number, reward = 2): DayStudioState {
  const prev = loadOnce();
  const dayKey = kstEpochDay(nowMs);
  const existing = prev.careDayKey === dayKey ? prev.completedCareIds : [];
  if (existing.includes(routineId)) return prev;
  return commit({
    ...prev,
    careDayKey: dayKey,
    completedCareIds: [...existing, routineId],
    inkDrops: Math.min(999, prev.inkDrops + reward),
  });
}

export function completeDayBreath(nowMs: number): DayStudioState {
  const prev = loadOnce();
  const dayKey = kstEpochDay(nowMs);
  const reward = prev.breathDayKey === dayKey ? 0 : 3;
  return commit({
    ...prev,
    breathDayKey: dayKey,
    inkDrops: Math.min(999, prev.inkDrops + reward),
  });
}

export function selectDayMoodInk(moodId: MongMoodId, nowMs: number): DayStudioState {
  const prev = loadOnce();
  const dayKey = kstEpochDay(nowMs);
  const bridge = pickMoodBridgeById(moodId, nowMs);
  const firstToday = prev.moodInk?.dayKey !== dayKey;
  return commit({
    ...prev,
    moodInk: { dayKey, moodId, bridgeId: bridge.id },
    inkDrops: Math.min(999, prev.inkDrops + (firstToday ? 2 : 0)),
  });
}

export function markWalkLetterSeen(letterId: string): DayStudioState {
  const prev = loadOnce();
  if (prev.seenLetterIds.includes(letterId)) return prev;
  return commit({
    ...prev,
    seenLetterIds: [...prev.seenLetterIds, letterId],
  });
}

export function toggleStudyShelfProp(propId: StudyPropId): DayStudioState {
  const prev = loadOnce();
  const has = prev.shelfPropIds.includes(propId);
  let nextProps: StudyPropId[];
  if (has) {
    nextProps = prev.shelfPropIds.filter((id) => id !== propId);
    if (nextProps.length === 0) nextProps = [propId];
  } else {
    nextProps = [...prev.shelfPropIds.slice(-2), propId];
  }
  return commit({ ...prev, shelfPropIds: nextProps });
}

export function exchangeMungsilGift(friendId: MungsilFriendId, nowMs: number): DayStudioState {
  const prev = loadOnce();
  const dayKey = kstEpochDay(nowMs);
  const seals = prev.visitors.collectedSeals.includes(friendId)
    ? prev.visitors.collectedSeals
    : [...prev.visitors.collectedSeals, friendId];
  const alreadyToday = prev.visitors.exchangedDayKey === dayKey;
  return commit({
    ...prev,
    inkDrops: Math.min(999, prev.inkDrops + (alreadyToday ? 0 : 2)),
    visitors: {
      ...prev.visitors,
      collectedSeals: seals,
      exchangedDayKey: dayKey,
    },
  });
}

export function chooseMungsilReply(visitId: string, choiceId: string, friendId: MungsilFriendId): DayStudioState {
  const prev = loadOnce();
  const seals = prev.visitors.collectedSeals.includes(friendId)
    ? prev.visitors.collectedSeals
    : [...prev.visitors.collectedSeals, friendId];
  return commit({
    ...prev,
    visitors: {
      ...prev.visitors,
      collectedSeals: seals,
      chosenReplyByVisitId: {
        ...prev.visitors.chosenReplyByVisitId,
        [visitId]: choiceId,
      },
    },
  });
}

export function setMungsilVisitorsEnabled(enabled: boolean): DayStudioState {
  const prev = loadOnce();
  return commit({
    ...prev,
    visitors: {
      ...prev.visitors,
      enabled,
    },
  });
}

/** K3 위기 또는 애도 상태가 관측된 시각을 로컬 스토어에 기록(72시간 fail-closed 보호) */
export function recordCrisisOrMournAt(nowMs: number): DayStudioState {
  const prev = loadOnce();
  if (!Number.isFinite(nowMs) || nowMs < 0) return prev;
  if (prev.lastCrisisOrMournAtMs !== null && Math.abs(nowMs - prev.lastCrisisOrMournAtMs) < 60_000) {
    return prev;
  }
  return commit({
    ...prev,
    lastCrisisOrMournAtMs: nowMs,
  });
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useDayStudio(): DayStudioState {
  return useSyncExternalStore(subscribe, loadOnce, loadOnce);
}
