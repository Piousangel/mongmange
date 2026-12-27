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
  resolveTodayMungsilFriend,
  type MongMoodId,
} from '../content/daytimeContent';
import { kv } from '../game/storage';

export const DAY_STUDIO_STORAGE_KEY = 'mong.dayStudio.v1';

export type First60GuideStep = 'pet' | 'mood' | 'done';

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
    /** 해당 KST 일차에 배정된 방문 친구(미수집 친구 우선 보장, 결석 벌점 0) */
    readonly assignedDayKey: number | null;
    readonly assignedFriendId: MungsilFriendId | null;
    /** 4친구 도감 4/4 완성 다과회 보상 수령 여부 */
    readonly albumRewardClaimed: boolean;
  };
  /** Day-1 첫 60초 부드러운 2단계 안내 진행 상태 */
  readonly first60GuideStep: First60GuideStep;
  /** Day-2 첫 아침 한지 환영 확인 여부 */
  readonly firstMorningSeen: boolean;
  /** 누적 한지 엽서 저장/공유 횟수(줄어들지 않는 누적치, 서포터 3회 트리거 연동) */
  readonly postcardsSharedCount: number;
  /** 첫 이레(week 1) 등 이레 기념 서실 인장 수령 완료 주차 목록 */
  readonly claimedIreWeeks: readonly number[];
  /** 서포터 시트 최근 닫기 KST 일차(7일간 비강압 자동 힌트 숨김용, R11 무추적) */
  readonly supporterClosedDayKey: number | null;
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
    seenLetterIds: [],
    shelfPropIds: ['prop-moon-lantern', 'snack-yuja-tea'],
    visitors: {
      enabled: true,
      collectedSeals: [],
      exchangedDayKey: null,
      chosenReplyByVisitId: {},
      assignedDayKey: null,
      assignedFriendId: null,
      albumRewardClaimed: false,
    },
    first60GuideStep: 'pet',
    firstMorningSeen: false,
    postcardsSharedCount: 0,
    claimedIreWeeks: [],
    supporterClosedDayKey: null,
    lastCrisisOrMournAtMs: null,
  };
}

const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeDayStudioState(raw: unknown): DayStudioState {
  const base = createInitialDayStudioState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1) return base;

  const inkDrops =
    typeof obj.inkDrops === 'number' && Number.isFinite(obj.inkDrops) && obj.inkDrops >= 0
      ? Math.min(999, Math.floor(obj.inkDrops))
      : base.inkDrops;

  let moodInk: DayMoodSelection | null = null;
  if (obj.moodInk && typeof obj.moodInk === 'object' && !Array.isArray(obj.moodInk)) {
    const m = obj.moodInk as Record<string, unknown>;
    if (
      typeof m.dayKey === 'number' &&
      Number.isFinite(m.dayKey) &&
      typeof m.moodId === 'string' &&
      (MOOD_ORDER as readonly string[]).includes(m.moodId) &&
      typeof m.bridgeId === 'string' &&
      m.bridgeId.length <= 64
    ) {
      moodInk = { dayKey: Math.floor(m.dayKey), moodId: m.moodId as MongMoodId, bridgeId: m.bridgeId };
    }
  }

  const careDayKey = typeof obj.careDayKey === 'number' && Number.isFinite(obj.careDayKey) ? Math.floor(obj.careDayKey) : null;
  const completedCareIds = Array.isArray(obj.completedCareIds)
    ? obj.completedCareIds.filter((x): x is string => typeof x === 'string' && x.length <= 64).slice(0, 32)
    : [];
  const breathDayKey = typeof obj.breathDayKey === 'number' && Number.isFinite(obj.breathDayKey) ? Math.floor(obj.breathDayKey) : null;
  const snackCount =
    typeof obj.snackCount === 'number' && Number.isFinite(obj.snackCount) && obj.snackCount >= 0
      ? Math.floor(obj.snackCount)
      : 0;
  const petCount =
    typeof obj.petCount === 'number' && Number.isFinite(obj.petCount) && obj.petCount >= 0
      ? Math.floor(obj.petCount)
      : 0;

  const seenLetterIds = Array.isArray(obj.seenLetterIds)
    ? obj.seenLetterIds.filter((x): x is string => typeof x === 'string' && x.length <= 64).slice(0, 64)
    : base.seenLetterIds;

  const shelfPropIds = Array.isArray(obj.shelfPropIds)
    ? obj.shelfPropIds
        .filter((x): x is StudyPropId => typeof x === 'string' && (STUDY_PROP_IDS as readonly string[]).includes(x))
        .slice(0, 3)
    : base.shelfPropIds;

  const visRaw =
    obj.visitors && typeof obj.visitors === 'object' && !Array.isArray(obj.visitors)
      ? (obj.visitors as Record<string, unknown>)
      : {};
  const collectedSeals = Array.isArray(visRaw.collectedSeals)
    ? Array.from(
        new Set(
          visRaw.collectedSeals.filter(
            (x): x is MungsilFriendId => typeof x === 'string' && (MUNGSIL_FRIEND_IDS as readonly string[]).includes(x),
          ),
        ),
      )
    : base.visitors.collectedSeals;
  const chosenReplyByVisitId: Record<string, string> = {};
  if (
    visRaw.chosenReplyByVisitId &&
    typeof visRaw.chosenReplyByVisitId === 'object' &&
    !Array.isArray(visRaw.chosenReplyByVisitId)
  ) {
    for (const [k, v] of Object.entries(visRaw.chosenReplyByVisitId as Record<string, unknown>)) {
      if (!FORBIDDEN_PROTO_KEYS.has(k) && k.length <= 64 && typeof v === 'string' && v.length <= 64) {
        chosenReplyByVisitId[k] = v;
      }
    }
  }

  const assignedDayKey =
    typeof visRaw.assignedDayKey === 'number' && Number.isFinite(visRaw.assignedDayKey)
      ? Math.floor(visRaw.assignedDayKey)
      : null;
  const assignedFriendId =
    typeof visRaw.assignedFriendId === 'string' &&
    (MUNGSIL_FRIEND_IDS as readonly string[]).includes(visRaw.assignedFriendId)
      ? (visRaw.assignedFriendId as MungsilFriendId)
      : null;
  const albumRewardClaimed = typeof visRaw.albumRewardClaimed === 'boolean' ? visRaw.albumRewardClaimed : false;

  const first60GuideStep: First60GuideStep =
    obj.first60GuideStep === 'pet' || obj.first60GuideStep === 'mood' || obj.first60GuideStep === 'done'
      ? obj.first60GuideStep
      : 'pet';
  const firstMorningSeen = typeof obj.firstMorningSeen === 'boolean' ? obj.firstMorningSeen : false;
  const postcardsSharedCount =
    typeof obj.postcardsSharedCount === 'number' && Number.isFinite(obj.postcardsSharedCount) && obj.postcardsSharedCount >= 0
      ? Math.floor(obj.postcardsSharedCount)
      : 0;
  const claimedIreWeeks = Array.isArray(obj.claimedIreWeeks)
    ? Array.from(new Set(obj.claimedIreWeeks.filter((x): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 1)))
    : [];
  const supporterClosedDayKey =
    typeof obj.supporterClosedDayKey === 'number' && Number.isFinite(obj.supporterClosedDayKey)
      ? Math.floor(obj.supporterClosedDayKey)
      : null;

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
      exchangedDayKey:
        typeof visRaw.exchangedDayKey === 'number' && Number.isFinite(visRaw.exchangedDayKey)
          ? Math.floor(visRaw.exchangedDayKey)
          : null,
      chosenReplyByVisitId,
      assignedDayKey,
      assignedFriendId,
      albumRewardClaimed,
    },
    first60GuideStep,
    firstMorningSeen,
    postcardsSharedCount,
    claimedIreWeeks,
    supporterClosedDayKey,
    lastCrisisOrMournAtMs,
  };
}

let current: DayStudioState | null = null;
const listeners = new Set<() => void>();

function loadOnce(): DayStudioState {
  if (current) return current;
  try {
    const raw = kv.getString(DAY_STUDIO_STORAGE_KEY);
    current = raw ? sanitizeDayStudioState(JSON.parse(raw)) : createInitialDayStudioState();
  } catch {
    current = createInitialDayStudioState();
  }
  return current;
}

/** 저장소에서 다시 읽기(손상 JSON 복구 검증·콜드 부트 시뮬레이션용) */
export function reloadDayStudioFromStorage(): DayStudioState {
  current = null;
  const loaded = loadOnce();
  listeners.forEach((fn) => fn());
  return loaded;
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
    first60GuideStep: prev.first60GuideStep === 'pet' ? 'mood' : prev.first60GuideStep,
  });
}

export function giveDaySnack(cost = 0): { state: DayStudioState; ok: boolean } {
  const prev = loadOnce();
  const safeCost = Number.isFinite(cost) && cost > 0 ? Math.floor(cost) : 0;
  const spend = Math.min(safeCost, prev.inkDrops);
  const next = commit({
    ...prev,
    inkDrops: Math.max(0, prev.inkDrops - spend),
    snackCount: prev.snackCount + 1,
    first60GuideStep: prev.first60GuideStep === 'pet' ? 'mood' : prev.first60GuideStep,
  });
  return { state: next, ok: true };
}

export function completeDayCareRoutine(routineId: string, nowMs: number, reward = 2): DayStudioState {
  const prev = loadOnce();
  if (!Number.isFinite(nowMs)) return prev;
  const safeReward = Number.isFinite(reward) && reward > 0 ? Math.floor(reward) : 0;
  const dayKey = kstEpochDay(nowMs);
  const existing = prev.careDayKey === dayKey ? prev.completedCareIds : [];
  if (existing.includes(routineId)) return prev;
  return commit({
    ...prev,
    careDayKey: dayKey,
    completedCareIds: [...existing, routineId],
    inkDrops: Math.min(999, prev.inkDrops + safeReward),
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
    first60GuideStep: 'done',
  });
}

/** 오늘 배정된 방문 친구를 스토어에 고정해 당일 일관성과 4일 내 4친구 전원 만남을 보장한다 */
export function ensureTodayAssignedFriend(nowMs: number): MungsilFriendId | null {
  const prev = loadOnce();
  const resolved = resolveTodayMungsilFriend(nowMs, prev.visitors);
  if (!resolved) return null;
  const dayKey = Math.abs(kstEpochDay(nowMs));
  if (prev.visitors.assignedDayKey === dayKey && prev.visitors.assignedFriendId === resolved) {
    return resolved;
  }
  commit({
    ...prev,
    visitors: {
      ...prev.visitors,
      assignedDayKey: dayKey,
      assignedFriendId: resolved,
    },
  });
  return resolved;
}

/** 뭉실단 4친구 도감 4/4 완성 다과회 보상(1회 한정 +5 먹방울) */
export function claimMungsilAlbumReward(): DayStudioState {
  const prev = loadOnce();
  if (prev.visitors.albumRewardClaimed || prev.visitors.collectedSeals.length < MUNGSIL_FRIEND_IDS.length) {
    return prev;
  }
  return commit({
    ...prev,
    inkDrops: Math.min(999, prev.inkDrops + 5),
    visitors: {
      ...prev.visitors,
      albumRewardClaimed: true,
    },
  });
}

/** Day-1 첫 60초 부드러운 안내 리본 닫기 */
export function dismissFirst60Guide(): DayStudioState {
  const prev = loadOnce();
  if (prev.first60GuideStep === 'done') return prev;
  return commit({
    ...prev,
    first60GuideStep: 'done',
  });
}

/** Day-2 첫 아침 한지 환영 확인 기록 */
export function markFirstMorningSeen(): DayStudioState {
  const prev = loadOnce();
  if (prev.firstMorningSeen) return prev;
  return commit({
    ...prev,
    firstMorningSeen: true,
  });
}

/** 한지 엽서 저장/공유 누적 횟수 기록(R11 무추적 카운터) */
export function recordPostcardShared(): DayStudioState {
  const prev = loadOnce();
  return commit({
    ...prev,
    postcardsSharedCount: prev.postcardsSharedCount + 1,
  });
}

/** 첫 이레(week >= 1) 두루마리 완성 기념 보상(주차별 1회 +7 먹방울, 결석 벌점 0) */
export function claimIreWeekKeepsake(week: number): DayStudioState {
  const prev = loadOnce();
  if (!Number.isInteger(week) || week < 1 || prev.claimedIreWeeks.includes(week)) {
    return prev;
  }
  return commit({
    ...prev,
    inkDrops: Math.min(999, prev.inkDrops + 7),
    claimedIreWeeks: [...prev.claimedIreWeeks, week],
  });
}

/** 서포터 시트 최근 닫기 일차 기록(7일간 자동 힌트 비강압 숨김용) */
export function recordSupporterDismissed(nowMs: number): DayStudioState {
  const prev = loadOnce();
  if (!Number.isFinite(nowMs) || nowMs < 0) return prev;
  return commit({
    ...prev,
    supporterClosedDayKey: kstEpochDay(nowMs),
  });
}

/** 최근 7일 이내 서포터 시트를 닫았는지 판정(순수 함수) */
export function isSupporterDismissedRecently(state: DayStudioState, nowMs: number): boolean {
  if (state.supporterClosedDayKey === null) return false;
  if (!Number.isFinite(nowMs) || nowMs < 0) return true;
  const diff = kstEpochDay(nowMs) - state.supporterClosedDayKey;
  return diff >= 0 && diff < 7;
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
