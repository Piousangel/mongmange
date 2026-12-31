// Phase 1 낮 키우기 통합 영속 상태머신 & React Hook(`usePhase1Raising`) & 위젯 어댑터.
// - 저장 키: `mongmang.phase1.raising.v1` (packages/core 세이브 스키마 0줄 변경, 완전 격리).
// - 시간 주입(`nowMs`) 기반 100% 결정적 순수 리듀서 + MMKV/AsyncStorage 호환 KeyValueStore 주입.
// - Stage A `stageAWidget.ts`와 직결되는 `toRaisingWidgetSnapshot` 제공(R11 무추적 · K3 quiet 준수).
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { getLocale, type Locale } from '../i18n';
import { buildStageAWidgetSnapshot, type StageAWidgetSnapshot } from '../widget/stageAWidget';
import {
  OUTING_DESTINATIONS,
  OUTING_DESTINATION_IDS,
  OUTING_DURATION_MS,
  claimOutingReturn,
  createInitialOutingArchive,
  departForOuting,
  getOutingStatus,
  isBojagiPropId,
  isOutingDestinationId,
  packBojagi,
  type ActiveOuting,
  type BojagiPropId,
  type ClaimOutingResult,
  type OutingArchive,
  type OutingDestinationId,
  type OutingPhase,
  type OutingPostcardId,
  type OutingSouvenirId,
  type OutingStatusView,
} from './bojagiOuting';
import {
  createInitialFriendVisitLedger,
  recordFriendGreeting,
  scheduleDayFriendVisits,
  type DayVisitSchedule,
  type FriendGreetResult,
  type FriendVisitLedger,
} from './friendVisits';
import {
  canSwitchSeasonalBranch,
  evaluateGrowthState,
  isGrowthBranchId,
  isGrowthStageId,
  type GrowthBranchId,
  type GrowthStageId,
  type ResolvedGrowthState,
} from './growthBranching';
import {
  MUNGSIL_VISITOR_IDS,
  isMungsilVisitorId,
  type MungsilVisitorId,
  type RefreshmentId,
} from './mungsilCast';
import {
  HEART_WARMTH_MAX,
  TEA_AROMA_MAX,
  applyRaisingAction,
  createInitialCareProgress,
  isGentleCareId,
  isRefreshmentId,
  isValidEpochMs,
  localEpochDay,
  refreshTeaCupForDay,
  type CareProgressState,
  type GentleCareId,
  type RaisingActionResult,
} from './refreshments';

import {
  selectReturnWelcome,
  type ReturnWelcomeMessage,
} from './guiltFreeOnboarding';
import {
  selectMungsilDialogue,
  type SelectedMungsilDialogue,
} from './mungsilDialogue';
import {
  buildPostcardShareCard,
  type PostcardShareExportResult,
  type ShareCardAspect,
} from './postcardShareCard';
import {
  resolveSeasonalMicroMoment,
  type ManualWeatherMood,
  type SeasonalMicroMoment,
} from './seasonalMoments';
import {
  INK_SEALS_CATALOG,
  clearPostcardStamp,
  createInitialInkSealState,
  evaluateInkSealUnlocks,
  getUnlockedInkSealList,
  isSafeSealEpochMs,
  sanitizeInkSealState,
  stampPostcardCorner,
  type InkSealId,
  type InkSealSpec,
  type InkSealState,
  type InkSealUnlockSignals,
  type PostcardCornerStamp,
  type SealCornerPosition,
  type StampPostcardFailureReason,
} from './inkSeals';

export const PHASE1_RAISING_STORAGE_KEY = 'mongmang.phase1.raising.v1';

export interface KeyValueStore {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export interface AsyncKeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface Phase1RaisingState {
  readonly v: 1;
  readonly care: CareProgressState;
  readonly growthStage: GrowthStageId;
  readonly lockedBranch: GrowthBranchId | null;
  readonly seasonalBranchOverride: GrowthBranchId | null;
  readonly activeOuting: ActiveOuting | null;
  readonly outingArchive: OutingArchive;
  readonly outingSequence: number;
  readonly friendVisits: FriendVisitLedger;
  readonly inkSeals: InkSealState;
  readonly lastActiveDayKey: number | null;
  readonly lastInteractionAtMs: number | null;
}

export function createInitialPhase1RaisingState(): Phase1RaisingState {
  return {
    v: 1,
    care: createInitialCareProgress(),
    growthStage: 'stage_1_dew',
    lockedBranch: null,
    seasonalBranchOverride: null,
    activeOuting: null,
    outingArchive: createInitialOutingArchive(),
    outingSequence: 0,
    friendVisits: createInitialFriendVisitLedger(),
    inkSeals: createInitialInkSealState(),
    lastActiveDayKey: null,
    lastInteractionAtMs: null,
  };
}

const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const VALID_POSTCARD_IDS = new Set<string>([
  'gyeongju_pc_1',
  'gyeongju_pc_2',
  'andong_pc_1',
  'andong_pc_2',
  'jeju_pc_1',
  'jeju_pc_2',
]);

const VALID_SOUVENIR_IDS = new Set<string>([
  'souvenir_gyeongju_paperweight',
  'souvenir_andong_lantern',
  'souvenir_jeju_coaster',
]);

function safeNonNegInt(value: unknown, fallback = 0, max = 1_000_000): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return fallback;
  return Math.min(max, Math.floor(value));
}

function safeNullableInt(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.floor(value);
}

export function sanitizePhase1RaisingState(raw: unknown): Phase1RaisingState {
  const base = createInitialPhase1RaisingState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1) return base;

  const careRaw =
    obj.care && typeof obj.care === 'object' && !Array.isArray(obj.care) ? (obj.care as Record<string, unknown>) : {};
  const affRaw =
    careRaw.affinity && typeof careRaw.affinity === 'object' && !Array.isArray(careRaw.affinity)
      ? (careRaw.affinity as Record<string, unknown>)
      : {};

  const activeDayKeys = Array.isArray(careRaw.activeDayKeys)
    ? Array.from(
        new Set(
          careRaw.activeDayKeys
            .filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
            .map((x) => Math.floor(x)),
        ),
      ).sort((a, b) => a - b)
    : [];

  const care: CareProgressState = {
    teaAroma: safeNonNegInt(careRaw.teaAroma, 0, TEA_AROMA_MAX),
    teaAromaDayKey: safeNullableInt(careRaw.teaAromaDayKey),
    totalTeaAroma: safeNonNegInt(careRaw.totalTeaAroma, 0),
    heartWarmth: safeNonNegInt(careRaw.heartWarmth, 0, HEART_WARMTH_MAX),
    totalHeartWarmth: safeNonNegInt(careRaw.totalHeartWarmth, 0),
    affinity: {
      amber: safeNonNegInt(affRaw.amber, 0),
      celadon: safeNonNegInt(affRaw.celadon, 0),
      plum: safeNonNegInt(affRaw.plum, 0),
      indigo: safeNonNegInt(affRaw.indigo, 0),
    },
    recentRefreshmentId:
      typeof careRaw.recentRefreshmentId === 'string' && isRefreshmentId(careRaw.recentRefreshmentId)
        ? careRaw.recentRefreshmentId
        : null,
    recentRefreshmentDayKey: safeNullableInt(careRaw.recentRefreshmentDayKey),
    activeDayKeys,
  };

  const growthStage: GrowthStageId =
    typeof obj.growthStage === 'string' && isGrowthStageId(obj.growthStage) ? obj.growthStage : 'stage_1_dew';
  const lockedBranch: GrowthBranchId | null =
    typeof obj.lockedBranch === 'string' && isGrowthBranchId(obj.lockedBranch) ? obj.lockedBranch : null;
  const seasonalBranchOverride: GrowthBranchId | null =
    typeof obj.seasonalBranchOverride === 'string' && isGrowthBranchId(obj.seasonalBranchOverride)
      ? obj.seasonalBranchOverride
      : null;

  const archRaw =
    obj.outingArchive && typeof obj.outingArchive === 'object' && !Array.isArray(obj.outingArchive)
      ? (obj.outingArchive as Record<string, unknown>)
      : {};
  const compRaw =
    archRaw.companionMeetCounts &&
    typeof archRaw.companionMeetCounts === 'object' &&
    !Array.isArray(archRaw.companionMeetCounts)
      ? (archRaw.companionMeetCounts as Record<string, unknown>)
      : {};

  const outingArchive: OutingArchive = {
    postcardIds: Array.isArray(archRaw.postcardIds)
      ? Array.from(
          new Set(
            archRaw.postcardIds.filter((x): x is OutingPostcardId => typeof x === 'string' && VALID_POSTCARD_IDS.has(x)),
          ),
        )
      : [],
    souvenirIds: Array.isArray(archRaw.souvenirIds)
      ? Array.from(
          new Set(
            archRaw.souvenirIds.filter((x): x is OutingSouvenirId => typeof x === 'string' && VALID_SOUVENIR_IDS.has(x)),
          ),
        )
      : [],
    visitedDestinations: Array.isArray(archRaw.visitedDestinations)
      ? Array.from(
          new Set(
            archRaw.visitedDestinations.filter(
              (x): x is OutingDestinationId =>
                typeof x === 'string' && (OUTING_DESTINATION_IDS as readonly string[]).includes(x),
            ),
          ),
        )
      : [],
    companionMeetCounts: {
      poksom: safeNonNegInt(compRaw.poksom, 0),
      jolgu: safeNonNegInt(compRaw.jolgu, 0),
      ppogwin: safeNonNegInt(compRaw.ppogwin, 0),
      dotolryeong: safeNonNegInt(compRaw.dotolryeong, 0),
    },
    completedOutingIds: Array.isArray(archRaw.completedOutingIds)
      ? Array.from(
          new Set(
            archRaw.completedOutingIds
              .filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 120)
              .slice(-200),
          ),
        )
      : [],
  };

  let activeOuting: ActiveOuting | null = null;
  if (obj.activeOuting && typeof obj.activeOuting === 'object' && !Array.isArray(obj.activeOuting)) {
    const o = obj.activeOuting as Record<string, unknown>;
    const pRaw =
      o.packed && typeof o.packed === 'object' && !Array.isArray(o.packed) ? (o.packed as Record<string, unknown>) : null;
    if (
      typeof o.outingId === 'string' &&
      o.outingId.length > 0 &&
      o.outingId.length <= 120 &&
      typeof o.destinationId === 'string' &&
      isOutingDestinationId(o.destinationId) &&
      typeof o.companionId === 'string' &&
      isMungsilVisitorId(o.companionId) &&
      OUTING_DESTINATIONS[o.destinationId].companionPool.includes(o.companionId) &&
      isValidEpochMs(o.departedAtMs) &&
      isValidEpochMs(o.returnAtMs) &&
      Math.floor(o.returnAtMs) === Math.floor(o.departedAtMs) + OUTING_DURATION_MS &&
      pRaw &&
      typeof pRaw.snackId === 'string' &&
      isRefreshmentId(pRaw.snackId) &&
      typeof pRaw.propId === 'string' &&
      isBojagiPropId(pRaw.propId)
    ) {
      const healedClaimed = o.claimed === true || outingArchive.completedOutingIds.includes(o.outingId);
      activeOuting = {
        outingId: o.outingId,
        destinationId: o.destinationId,
        packed: packBojagi(pRaw.snackId, pRaw.propId),
        companionId: o.companionId,
        departedAtMs: Math.floor(o.departedAtMs),
        returnAtMs: Math.floor(o.returnAtMs),
        claimed: healedClaimed,
      };
    }
  }

  const fvRaw =
    obj.friendVisits && typeof obj.friendVisits === 'object' && !Array.isArray(obj.friendVisits)
      ? (obj.friendVisits as Record<string, unknown>)
      : {};
  const intRaw =
    fvRaw.intimacyByFriend && typeof fvRaw.intimacyByFriend === 'object' && !Array.isArray(fvRaw.intimacyByFriend)
      ? (fvRaw.intimacyByFriend as Record<string, unknown>)
      : {};
  const lastGreetRaw =
    fvRaw.lastGreetedDayByFriend &&
    typeof fvRaw.lastGreetedDayByFriend === 'object' &&
    !Array.isArray(fvRaw.lastGreetedDayByFriend)
      ? (fvRaw.lastGreetedDayByFriend as Record<string, unknown>)
      : {};

  const lastGreetedDayByFriend: Partial<Record<MungsilVisitorId, number>> = {};
  for (const [k, v] of Object.entries(lastGreetRaw)) {
    if (!FORBIDDEN_PROTO_KEYS.has(k) && isMungsilVisitorId(k) && typeof v === 'number' && Number.isFinite(v)) {
      lastGreetedDayByFriend[k] = Math.floor(v);
    }
  }

  const friendVisits: FriendVisitLedger = {
    intimacyByFriend: {
      poksom: safeNonNegInt(intRaw.poksom, 0),
      jolgu: safeNonNegInt(intRaw.jolgu, 0),
      ppogwin: safeNonNegInt(intRaw.ppogwin, 0),
      dotolryeong: safeNonNegInt(intRaw.dotolryeong, 0),
    },
    collectedGiftIds: Array.isArray(fvRaw.collectedGiftIds)
      ? Array.from(
          new Set(
            fvRaw.collectedGiftIds
              .filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64)
              .slice(0, 64),
          ),
        )
      : [],
    lastGreetedDayByFriend,
  };

  const resolvedGrowth = evaluateGrowthState({
    cumulativeDays: care.activeDayKeys.length,
    affinity: care.affinity,
    previousStage: growthStage,
    lockedBranch,
    seasonalBranchOverride,
  });

  const inkSeals = sanitizeInkSealState(obj.inkSeals);

  return {
    v: 1,
    care,
    growthStage: resolvedGrowth.stage,
    lockedBranch: resolvedGrowth.stage === 'stage_1_dew' ? null : (lockedBranch ?? resolvedGrowth.branch),
    seasonalBranchOverride: resolvedGrowth.stage === 'stage_3_master' ? seasonalBranchOverride : null,
    activeOuting,
    outingArchive,
    outingSequence: safeNonNegInt(obj.outingSequence, 0),
    friendVisits,
    inkSeals,
    lastActiveDayKey: safeNullableInt(obj.lastActiveDayKey),
    lastInteractionAtMs: isValidEpochMs(obj.lastInteractionAtMs) ? Math.floor(obj.lastInteractionAtMs) : null,
  };
}

export function serializePhase1RaisingState(state: Phase1RaisingState): string {
  return JSON.stringify(state);
}

export function deserializePhase1RaisingState(raw: string | null | undefined): Phase1RaisingState {
  if (!raw) return createInitialPhase1RaisingState();
  try {
    return sanitizePhase1RaisingState(JSON.parse(raw));
  } catch {
    return createInitialPhase1RaisingState();
  }
}

export async function loadRaisingStateAsync(
  storage: AsyncKeyValueStore,
  key = PHASE1_RAISING_STORAGE_KEY,
): Promise<Phase1RaisingState> {
  try {
    const raw = await storage.getItem(key);
    return deserializePhase1RaisingState(raw);
  } catch {
    return createInitialPhase1RaisingState();
  }
}

const asyncSaveQueues = new WeakMap<AsyncKeyValueStore, Map<string, Promise<void>>>();

/** 키별 직렬화 큐를 통해 동시 비동기 저장 시 완료 순서 역전(out-of-order overwrite)을 방지한다 */
export function saveRaisingStateAsync(
  storage: AsyncKeyValueStore,
  state: Phase1RaisingState,
  key = PHASE1_RAISING_STORAGE_KEY,
): Promise<void> {
  let byKey = asyncSaveQueues.get(storage);
  if (!byKey) {
    byKey = new Map<string, Promise<void>>();
    asyncSaveQueues.set(storage, byKey);
  }
  const payload = serializePhase1RaisingState(state);
  const prev = byKey.get(key) ?? Promise.resolve();
  const next = prev
    .catch(() => undefined)
    .then(() => storage.setItem(key, payload));
  const settled = next
    .catch(() => undefined)
    .finally(() => {
      if (byKey?.get(key) === settled) {
        byKey.delete(key);
      }
    });
  byKey.set(key, settled);
  return next;
}

export type Phase1RaisingAction =
  | { readonly type: 'syncClock'; readonly nowMs: number; readonly tzOffsetMin?: number }
  | { readonly type: 'serveRefreshment'; readonly refreshmentId: RefreshmentId; readonly nowMs: number; readonly tzOffsetMin?: number }
  | { readonly type: 'gentleCare'; readonly careId: GentleCareId; readonly nowMs: number; readonly tzOffsetMin?: number }
  | { readonly type: 'switchSeasonalBranch'; readonly branchId: GrowthBranchId; readonly nowMs: number }
  | {
      readonly type: 'departOuting';
      readonly snackId: RefreshmentId;
      readonly propId: BojagiPropId;
      readonly nowMs: number;
      readonly tzOffsetMin?: number;
      readonly destinationOverride?: OutingDestinationId;
    }
  | { readonly type: 'claimOuting'; readonly nowMs: number; readonly tzOffsetMin?: number }
  | { readonly type: 'welcomeOutingHome'; readonly nowMs: number; readonly tzOffsetMin?: number }
  | { readonly type: 'greetVisitor'; readonly friendId: MungsilVisitorId; readonly nowMs: number; readonly tzOffsetMin?: number }
  | { readonly type: 'recordNightWarmth'; readonly nowMs: number; readonly tzOffsetMin?: number }
  | { readonly type: 'enterMaru'; readonly nowMs: number; readonly tzOffsetMin?: number; readonly weather?: ManualWeatherMood }
  | { readonly type: 'recordWeatherMood'; readonly mood: ManualWeatherMood; readonly nowMs: number; readonly tzOffsetMin?: number }
  | { readonly type: 'recordNightSlumber'; readonly nowMs: number; readonly tzOffsetMin?: number }
  | {
      readonly type: 'stampPostcard';
      readonly postcardId: OutingPostcardId;
      readonly sealId: InkSealId;
      readonly corner?: SealCornerPosition;
      readonly nowMs: number;
    }
  | { readonly type: 'clearPostcardStamp'; readonly postcardId: OutingPostcardId }
  | { readonly type: 'dismissSealNotice' }
  | { readonly type: 'restoreState'; readonly state: Phase1RaisingState }
  | { readonly type: 'reset' };

export type Phase1RaisingEffect =
  | { readonly type: 'actionApplied'; readonly ok: boolean; readonly result: RaisingActionResult | null }
  | { readonly type: 'branchSwitched'; readonly ok: boolean; readonly branchId: GrowthBranchId }
  | { readonly type: 'outingDeparted'; readonly ok: boolean; readonly outing: ActiveOuting | null }
  | { readonly type: 'outingClaimed'; readonly result: ClaimOutingResult }
  | { readonly type: 'visitorGreeted'; readonly ok: boolean; readonly result: FriendGreetResult | null }
  | { readonly type: 'nightWarmthRecorded'; readonly ok: boolean; readonly heartWarmth: number }
  | { readonly type: 'inkSealsEvaluated'; readonly newlyUnlockedIds: readonly InkSealId[] }
  | {
      readonly type: 'postcardStamped';
      readonly ok: boolean;
      readonly reason?: StampPostcardFailureReason;
      readonly stamp?: PostcardCornerStamp;
    }
  | { readonly type: 'postcardStampCleared'; readonly postcardId: OutingPostcardId }
  | { readonly type: 'sealNoticeDismissed' }
  | { readonly type: 'stateRestored' }
  | { readonly type: 'clockSynced'; readonly freshMorningCup: boolean }
  | { readonly type: 'reset' };

export interface Phase1RaisingTransition {
  readonly state: Phase1RaisingState;
  readonly effect: Phase1RaisingEffect;
}

export function getResolvedGrowth(state: Phase1RaisingState): ResolvedGrowthState {
  return evaluateGrowthState({
    cumulativeDays: state.care.activeDayKeys.length,
    affinity: state.care.affinity,
    previousStage: state.growthStage,
    lockedBranch: state.lockedBranch,
    seasonalBranchOverride: state.seasonalBranchOverride,
  });
}

function nextMonotonicInteractionMs(prev: number | null, nowMs: number): number | null {
  if (!isValidEpochMs(nowMs)) return prev;
  const floored = Math.floor(nowMs);
  return prev !== null ? Math.max(prev, floored) : floored;
}

function nextMonotonicDayKey(
  prev: number | null,
  nowMs: number,
  tzOffsetMin?: number,
): number | null {
  const dayKey = localEpochDay(nowMs, tzOffsetMin);
  if (!Number.isFinite(dayKey)) return prev;
  return prev !== null ? Math.max(prev, dayKey) : dayKey;
}

function computeAbsenceDays(
  lastActiveDayKey: number | null,
  nowMs: number,
  tzOffsetMin?: number,
): number {
  const dayKey = localEpochDay(nowMs, tzOffsetMin);
  if (lastActiveDayKey === null || !Number.isFinite(dayKey)) return 0;
  return Math.max(0, dayKey - lastActiveDayKey);
}

function countMetMungsilFriends(state: Phase1RaisingState): number {
  let count = 0;
  for (const fid of MUNGSIL_VISITOR_IDS) {
    const met =
      (state.friendVisits.intimacyByFriend[fid] ?? 0) > 0 ||
      (state.outingArchive.companionMeetCounts[fid] ?? 0) > 0 ||
      state.friendVisits.lastGreetedDayByFriend[fid] !== undefined;
    if (met) count += 1;
  }
  return count;
}

function syncInkSealsWithState(
  state: Phase1RaisingState,
  nowMs: number,
  extra?: Partial<InkSealUnlockSignals>,
): { readonly state: Phase1RaisingState; readonly newlyUnlockedIds: readonly InkSealId[] } {
  const evalRes = evaluateInkSealUnlocks(
    state.inkSeals,
    {
      totalRefreshments: state.care.totalTeaAroma,
      metMungsilFriendCount: countMetMungsilFriends(state),
      unlockedPostcardIds: state.outingArchive.postcardIds,
      ...extra,
    },
    nowMs,
  );
  if (evalRes.nextState === state.inkSeals) {
    return { state, newlyUnlockedIds: [] };
  }
  return {
    state: { ...state, inkSeals: evalRes.nextState },
    newlyUnlockedIds: evalRes.newlyUnlockedIds,
  };
}

/** 100% 결정적 순수 상태 리듀서(모든 시간·페이로드 입력에 fail-closed 검증 적용) */
export function reducePhase1Raising(
  state: Phase1RaisingState,
  action: Phase1RaisingAction,
): Phase1RaisingTransition {
  switch (action.type) {
    case 'reset':
      return { state: createInitialPhase1RaisingState(), effect: { type: 'reset' } };

    case 'restoreState': {
      const sanitized = sanitizePhase1RaisingState(action.state);
      return { state: sanitized, effect: { type: 'stateRestored' } };
    }

    case 'syncClock': {
      if (!isValidEpochMs(action.nowMs)) {
        return { state, effect: { type: 'clockSynced', freshMorningCup: false } };
      }
      const refreshed = refreshTeaCupForDay(state.care, action.nowMs, action.tzOffsetMin);
      const nextState: Phase1RaisingState = refreshed.freshMorningCup
        ? { ...state, care: refreshed.progress }
        : state;
      return { state: nextState, effect: { type: 'clockSynced', freshMorningCup: refreshed.freshMorningCup } };
    }

    case 'serveRefreshment':
    case 'gentleCare': {
      const validPayload =
        action.type === 'serveRefreshment'
          ? isRefreshmentId(action.refreshmentId)
          : isGentleCareId(action.careId);
      if (!isValidEpochMs(action.nowMs) || !validPayload) {
        return { state, effect: { type: 'actionApplied', ok: false, result: null } };
      }
      const actionId = action.type === 'serveRefreshment' ? action.refreshmentId : action.careId;
      const result = applyRaisingAction(state.care, actionId, action.nowMs, action.tzOffsetMin);
      if (!result.applied) {
        return { state, effect: { type: 'actionApplied', ok: false, result } };
      }
      const growth = evaluateGrowthState({
        cumulativeDays: result.progress.activeDayKeys.length,
        affinity: result.progress.affinity,
        previousStage: state.growthStage,
        lockedBranch: state.lockedBranch,
        seasonalBranchOverride: state.seasonalBranchOverride,
      });
      const dayKey = localEpochDay(action.nowMs, action.tzOffsetMin);
      const absenceDays =
        state.lastActiveDayKey !== null && Number.isFinite(dayKey)
          ? Math.max(0, dayKey - state.lastActiveDayKey)
          : 0;
      const baseNextState: Phase1RaisingState = {
        ...state,
        care: result.progress,
        growthStage: growth.stage,
        lockedBranch: growth.stage === 'stage_1_dew' ? null : (state.lockedBranch ?? growth.branch),
        lastActiveDayKey: state.lastActiveDayKey !== null ? Math.max(state.lastActiveDayKey, dayKey) : dayKey,
        lastInteractionAtMs: nextMonotonicInteractionMs(state.lastInteractionAtMs, action.nowMs),
      };
      const synced = syncInkSealsWithState(baseNextState, action.nowMs, { absenceDays });
      return { state: synced.state, effect: { type: 'actionApplied', ok: true, result } };
    }

    case 'switchSeasonalBranch': {
      const growth = getResolvedGrowth(state);
      if (!isValidEpochMs(action.nowMs) || !isGrowthBranchId(action.branchId) || !canSwitchSeasonalBranch(growth.stage)) {
        return { state, effect: { type: 'branchSwitched', ok: false, branchId: action.branchId } };
      }
      const nextState: Phase1RaisingState = {
        ...state,
        seasonalBranchOverride: action.branchId,
        lastInteractionAtMs: nextMonotonicInteractionMs(state.lastInteractionAtMs, action.nowMs),
      };
      return { state: nextState, effect: { type: 'branchSwitched', ok: true, branchId: action.branchId } };
    }

    case 'departOuting': {
      if (
        !isValidEpochMs(action.nowMs) ||
        !isRefreshmentId(action.snackId) ||
        !isBojagiPropId(action.propId) ||
        (action.destinationOverride !== undefined && !isOutingDestinationId(action.destinationOverride)) ||
        (state.activeOuting && !state.activeOuting.claimed)
      ) {
        return { state, effect: { type: 'outingDeparted', ok: false, outing: state.activeOuting } };
      }
      const packed = packBojagi(action.snackId, action.propId);
      const outing = departForOuting({
        packed,
        departedAtMs: action.nowMs,
        outingSequence: state.outingSequence,
        destinationOverride: action.destinationOverride,
      });
      if (!outing) {
        return { state, effect: { type: 'outingDeparted', ok: false, outing: state.activeOuting } };
      }
      const absenceDays = computeAbsenceDays(state.lastActiveDayKey, action.nowMs, action.tzOffsetMin);
      const baseNextState: Phase1RaisingState = {
        ...state,
        activeOuting: outing,
        outingSequence: state.outingSequence + 1,
        lastActiveDayKey: nextMonotonicDayKey(state.lastActiveDayKey, action.nowMs, action.tzOffsetMin),
        lastInteractionAtMs: nextMonotonicInteractionMs(state.lastInteractionAtMs, action.nowMs),
      };
      const synced = syncInkSealsWithState(baseNextState, action.nowMs, { absenceDays });
      return { state: synced.state, effect: { type: 'outingDeparted', ok: true, outing } };
    }

    case 'claimOuting': {
      const result = claimOutingReturn({
        outing: state.activeOuting,
        archive: state.outingArchive,
        nowMs: action.nowMs,
        outingSequence: state.outingSequence,
      });
      if (!result.ok) {
        // 불일치(completedOutingIds에는 존재하나 activeOuting.claimed === false) 자동 치유
        if (result.reason === 'already_claimed' && state.activeOuting && !state.activeOuting.claimed) {
          const healedOuting: ActiveOuting = { ...state.activeOuting, claimed: true };
          return {
            state: { ...state, activeOuting: healedOuting },
            effect: {
              type: 'outingClaimed',
              result: { ...result, nextOuting: healedOuting },
            },
          };
        }
        return { state, effect: { type: 'outingClaimed', result } };
      }
      const absenceDays = computeAbsenceDays(state.lastActiveDayKey, action.nowMs, action.tzOffsetMin);
      const baseNextState: Phase1RaisingState = {
        ...state,
        activeOuting: result.nextOuting,
        outingArchive: result.nextArchive,
        lastActiveDayKey: nextMonotonicDayKey(state.lastActiveDayKey, action.nowMs, action.tzOffsetMin),
        lastInteractionAtMs: nextMonotonicInteractionMs(state.lastInteractionAtMs, action.nowMs),
      };
      const synced = syncInkSealsWithState(baseNextState, action.nowMs, { absenceDays });
      return { state: synced.state, effect: { type: 'outingClaimed', result } };
    }

    case 'welcomeOutingHome': {
      if (!state.activeOuting || !isValidEpochMs(action.nowMs)) {
        return {
          state,
          effect: {
            type: 'outingClaimed',
            result: {
              ok: false,
              reason: state.activeOuting ? 'still_traveling' : 'no_outing',
              nextOuting: state.activeOuting,
              nextArchive: state.outingArchive,
            },
          },
        };
      }
      const safeNow = Math.floor(action.nowMs);
      const arrivedOuting: ActiveOuting =
        state.activeOuting.claimed || safeNow >= state.activeOuting.returnAtMs
          ? state.activeOuting
          : {
              ...state.activeOuting,
              departedAtMs: Math.max(1, safeNow - OUTING_DURATION_MS),
              returnAtMs: safeNow,
            };
      const result = claimOutingReturn({
        outing: arrivedOuting,
        archive: state.outingArchive,
        nowMs: safeNow,
        outingSequence: state.outingSequence,
      });
      if (!result.ok) {
        return { state, effect: { type: 'outingClaimed', result } };
      }
      const absenceDays = computeAbsenceDays(state.lastActiveDayKey, safeNow, action.tzOffsetMin);
      const baseNextState: Phase1RaisingState = {
        ...state,
        activeOuting: result.nextOuting,
        outingArchive: result.nextArchive,
        lastActiveDayKey: nextMonotonicDayKey(state.lastActiveDayKey, safeNow, action.tzOffsetMin),
        lastInteractionAtMs: nextMonotonicInteractionMs(state.lastInteractionAtMs, safeNow),
      };
      const synced = syncInkSealsWithState(baseNextState, safeNow, { absenceDays });
      return { state: synced.state, effect: { type: 'outingClaimed', result } };
    }

    case 'greetVisitor': {
      if (!isValidEpochMs(action.nowMs) || !isMungsilVisitorId(action.friendId)) {
        return { state, effect: { type: 'visitorGreeted', ok: false, result: null } };
      }
      const result = recordFriendGreeting({
        ledger: state.friendVisits,
        friendId: action.friendId,
        nowMs: action.nowMs,
        tzOffsetMin: action.tzOffsetMin,
      });
      const dayKey = localEpochDay(action.nowMs, action.tzOffsetMin);
      const absenceDays =
        state.lastActiveDayKey !== null && Number.isFinite(dayKey)
          ? Math.max(0, dayKey - state.lastActiveDayKey)
          : 0;
      const baseNextState: Phase1RaisingState = {
        ...state,
        friendVisits: result.ledger,
        lastActiveDayKey: state.lastActiveDayKey !== null ? Math.max(state.lastActiveDayKey, dayKey) : dayKey,
        lastInteractionAtMs: nextMonotonicInteractionMs(state.lastInteractionAtMs, action.nowMs),
      };
      const synced = syncInkSealsWithState(baseNextState, action.nowMs, { absenceDays });
      return { state: synced.state, effect: { type: 'visitorGreeted', ok: result.intimacyIncreased, result } };
    }

    case 'recordNightWarmth': {
      if (!isValidEpochMs(action.nowMs)) {
        return { state, effect: { type: 'nightWarmthRecorded', ok: false, heartWarmth: state.care.heartWarmth } };
      }
      const dayKey = localEpochDay(action.nowMs, action.tzOffsetMin);
      const nextHeartWarmth = Math.min(HEART_WARMTH_MAX, Math.max(state.care.heartWarmth, state.care.heartWarmth + 1));
      const nextActiveDayKeys = state.care.activeDayKeys.includes(dayKey)
        ? state.care.activeDayKeys
        : [...state.care.activeDayKeys, dayKey].sort((a, b) => a - b);
      const nextCare: CareProgressState = {
        ...state.care,
        heartWarmth: nextHeartWarmth,
        totalHeartWarmth: state.care.totalHeartWarmth + 1,
        activeDayKeys: nextActiveDayKeys,
      };
      const growth = evaluateGrowthState({
        cumulativeDays: nextCare.activeDayKeys.length,
        affinity: nextCare.affinity,
        previousStage: state.growthStage,
        lockedBranch: state.lockedBranch,
        seasonalBranchOverride: state.seasonalBranchOverride,
      });
      const baseNextState: Phase1RaisingState = {
        ...state,
        care: nextCare,
        growthStage: growth.stage,
        lockedBranch: growth.stage === 'stage_1_dew' ? null : (state.lockedBranch ?? growth.branch),
        lastActiveDayKey: state.lastActiveDayKey !== null ? Math.max(state.lastActiveDayKey, dayKey) : dayKey,
        lastInteractionAtMs: nextMonotonicInteractionMs(state.lastInteractionAtMs, action.nowMs),
      };
      const synced = syncInkSealsWithState(baseNextState, action.nowMs, {
        nightInkCount: state.inkSeals.nightInkCount + 1,
      });
      return { state: synced.state, effect: { type: 'nightWarmthRecorded', ok: true, heartWarmth: nextHeartWarmth } };
    }

    case 'enterMaru': {
      if (!isSafeSealEpochMs(action.nowMs)) {
        return { state, effect: { type: 'inkSealsEvaluated', newlyUnlockedIds: [] } };
      }
      const absenceDays = computeAbsenceDays(state.lastActiveDayKey, action.nowMs, action.tzOffsetMin);
      const weathers = action.weather ? [action.weather] : ['clear' as const];
      const synced = syncInkSealsWithState(state, action.nowMs, {
        maruVisited: true,
        experiencedWeathers: weathers,
        absenceDays,
      });
      return {
        state: synced.state,
        effect: { type: 'inkSealsEvaluated', newlyUnlockedIds: synced.newlyUnlockedIds },
      };
    }

    case 'recordWeatherMood': {
      if (!isSafeSealEpochMs(action.nowMs)) {
        return { state, effect: { type: 'inkSealsEvaluated', newlyUnlockedIds: [] } };
      }
      const absenceDays = computeAbsenceDays(state.lastActiveDayKey, action.nowMs, action.tzOffsetMin);
      const nextDayKey = nextMonotonicDayKey(state.lastActiveDayKey, action.nowMs, action.tzOffsetMin);
      const baseNextState: Phase1RaisingState =
        nextDayKey !== state.lastActiveDayKey ? { ...state, lastActiveDayKey: nextDayKey } : state;
      const synced = syncInkSealsWithState(baseNextState, action.nowMs, {
        experiencedWeathers: [action.mood],
        absenceDays,
      });
      return {
        state: synced.state,
        effect: { type: 'inkSealsEvaluated', newlyUnlockedIds: synced.newlyUnlockedIds },
      };
    }

    case 'recordNightSlumber': {
      if (!isSafeSealEpochMs(action.nowMs)) {
        return { state, effect: { type: 'inkSealsEvaluated', newlyUnlockedIds: [] } };
      }
      const absenceDays = computeAbsenceDays(state.lastActiveDayKey, action.nowMs, action.tzOffsetMin);
      const nextDayKey = nextMonotonicDayKey(state.lastActiveDayKey, action.nowMs, action.tzOffsetMin);
      const baseNextState: Phase1RaisingState =
        nextDayKey !== state.lastActiveDayKey ? { ...state, lastActiveDayKey: nextDayKey } : state;
      const synced = syncInkSealsWithState(baseNextState, action.nowMs, {
        nightSlumberCount: state.inkSeals.nightSlumberCount + 1,
        absenceDays,
      });
      return {
        state: synced.state,
        effect: { type: 'inkSealsEvaluated', newlyUnlockedIds: synced.newlyUnlockedIds },
      };
    }

    case 'stampPostcard': {
      const res = stampPostcardCorner({
        sealState: state.inkSeals,
        archive: state.outingArchive,
        activeOuting: state.activeOuting,
        postcardId: action.postcardId,
        sealId: action.sealId,
        corner: action.corner,
        nowMs: action.nowMs,
      });
      if (!res.ok) {
        return {
          state,
          effect: { type: 'postcardStamped', ok: false, reason: res.reason },
        };
      }
      return {
        state: { ...state, inkSeals: res.nextState },
        effect: { type: 'postcardStamped', ok: true, stamp: res.stamp },
      };
    }

    case 'clearPostcardStamp': {
      const nextSeals = clearPostcardStamp(state.inkSeals, action.postcardId);
      if (nextSeals === state.inkSeals) {
        return { state, effect: { type: 'postcardStampCleared', postcardId: action.postcardId } };
      }
      return {
        state: { ...state, inkSeals: nextSeals },
        effect: { type: 'postcardStampCleared', postcardId: action.postcardId },
      };
    }

    case 'dismissSealNotice': {
      if (state.inkSeals.lastUnlockedSealId === null && state.inkSeals.pendingNoticeSealIds.length === 0) {
        return { state, effect: { type: 'sealNoticeDismissed' } };
      }
      const remaining = state.inkSeals.pendingNoticeSealIds.slice(1);
      return {
        state: {
          ...state,
          inkSeals: {
            ...state.inkSeals,
            pendingNoticeSealIds: remaining,
            lastUnlockedSealId: remaining[0] ?? null,
          },
        },
        effect: { type: 'sealNoticeDismissed' },
      };
    }
  }
}

export interface RaisingWidgetSnapshot {
  readonly stageA: StageAWidgetSnapshot;
  readonly growthStage: GrowthStageId;
  readonly growthTitle: string;
  readonly bodyScaleDelta: 0;
  readonly teaAroma: number;
  readonly heartWarmth: number;
  readonly outingPhase: OutingPhase;
  readonly outingDestinationId: OutingDestinationId | null;
  readonly activeVisitorIds: readonly MungsilVisitorId[];
  readonly quiet: boolean;
}

/** Stage A 홈 위젯 스냅샷(`stageAWidget.ts`)과 Phase 1 낮 키우기 상태를 매끄럽게 연결한다(R11 무추적 · K3 quiet 준수) */
export function toRaisingWidgetSnapshot(
  state: Phase1RaisingState,
  input: {
    readonly size: '2x2' | '4x2';
    readonly nowMs: number;
    readonly tzOffsetMin?: number;
    readonly quiet?: boolean;
  },
): RaisingWidgetSnapshot {
  const validNow = isValidEpochMs(input.nowMs);
  const quiet = Boolean(input.quiet) || !validNow;
  const safeNowMs = validNow ? input.nowMs : Date.UTC(2026, 0, 1, 0, 0, 0);
  const growth = getResolvedGrowth(state);
  const refreshed = refreshTeaCupForDay(state.care, input.nowMs, input.tzOffsetMin);
  const outingStatus = getOutingStatus(state.activeOuting, input.nowMs);
  const visits = scheduleDayFriendVisits({
    nowMs: input.nowMs,
    tzOffsetMin: input.tzOffsetMin,
    recentRefreshmentId: state.care.recentRefreshmentId,
    companionMeetCounts: state.outingArchive.companionMeetCounts,
    ledger: state.friendVisits,
    quiet,
  });

  const stageA = buildStageAWidgetSnapshot({
    size: input.size,
    nowMs: safeNowMs,
    tzOffsetMin: input.tzOffsetMin,
    inkMoodId: growth.activeTemperament,
    forcePostcardReady: quiet ? false : outingStatus.phase === 'ready_to_claim' ? true : undefined,
    quiet,
  });

  return {
    stageA,
    growthStage: growth.stage,
    growthTitle: growth.roleTitle,
    bodyScaleDelta: 0,
    teaAroma: refreshed.progress.teaAroma,
    heartWarmth: refreshed.progress.heartWarmth,
    outingPhase: quiet ? 'home' : outingStatus.phase,
    outingDestinationId: quiet ? null : outingStatus.destinationId,
    activeVisitorIds: quiet ? [] : visits.visitors.map((v) => v.friendId),
    quiet,
  };
}

export interface Phase1RaisingStore {
  getState(): Phase1RaisingState;
  dispatch(action: Phase1RaisingAction): Phase1RaisingTransition;
  subscribe(listener: () => void): () => void;
  reload(): Phase1RaisingState;
  reset(): Phase1RaisingState;
  getGrowth(): ResolvedGrowthState;
  getOutingStatus(nowMs?: number): OutingStatusView;
  getDayVisits(nowMs?: number, quiet?: boolean): DayVisitSchedule;
  getWidgetSnapshot(input: { size: '2x2' | '4x2'; nowMs?: number; quiet?: boolean }): RaisingWidgetSnapshot;
}

function createFallbackMemoryKV(): KeyValueStore {
  const mem = new Map<string, string>();
  return {
    getString: (k) => mem.get(k),
    set: (k, v) => {
      mem.set(k, v);
    },
    remove: (k) => {
      mem.delete(k);
    },
  };
}

function isProductionRuntime(): boolean {
  return typeof __DEV__ !== 'undefined' && !__DEV__;
}

/**
 * 기본 저장소 해석:
 * - 운영 빌드(`typeof __DEV__ !== 'undefined' && !__DEV__`)에서는 `../game/storage` MMKV 예외를 삼키지 않고 재전파한다.
 * - 개발 빌드(`__DEV__`) 및 Node/Vitest 환경에서만 인메모리 저장소로 안전 폴백한다.
 */
export function resolveDefaultStorage(): KeyValueStore {
  try {
    const mod = require('../game/storage') as { kv?: KeyValueStore };
    if (mod.kv) return mod.kv;
    if (isProductionRuntime()) {
      throw new Error('Default storage module missing kv export in production runtime');
    }
  } catch (err) {
    if (isProductionRuntime()) {
      throw err;
    }
  }
  return createFallbackMemoryKV();
}

export function createPhase1RaisingStore(options?: {
  readonly storage?: KeyValueStore;
  readonly storageKey?: string;
  readonly now?: () => number;
  readonly tzOffsetMin?: number;
}): Phase1RaisingStore {
  const storage = options?.storage ?? resolveDefaultStorage();
  const storageKey = options?.storageKey ?? PHASE1_RAISING_STORAGE_KEY;
  const nowFn = options?.now ?? (() => Date.now());
  const tzOffsetMin = options?.tzOffsetMin ?? 540;

  let current: Phase1RaisingState | null = null;
  const listeners = new Set<() => void>();

  function notifyListeners(): void {
    for (const fn of [...listeners]) {
      try {
        fn();
      } catch {
        /* 개별 구독자 예외가 나머지 구독자 통지를 중단하지 않도록 격리 */
      }
    }
  }

  function loadOnce(): Phase1RaisingState {
    if (current) return current;
    try {
      current = deserializePhase1RaisingState(storage.getString(storageKey));
    } catch {
      current = createInitialPhase1RaisingState();
    }
    return current;
  }

  function commit(next: Phase1RaisingState): Phase1RaisingState {
    current = next;
    try {
      storage.set(storageKey, serializePhase1RaisingState(next));
    } catch {
      /* 저장 실패 시에도 메모리 상태 보존 */
    }
    notifyListeners();
    return next;
  }

  return {
    getState: loadOnce,
    dispatch(action: Phase1RaisingAction): Phase1RaisingTransition {
      const prev = loadOnce();
      const transition = reducePhase1Raising(prev, action);
      if (transition.state !== prev || action.type === 'reset') {
        commit(transition.state);
      }
      return transition;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    reload(): Phase1RaisingState {
      current = null;
      const loaded = loadOnce();
      notifyListeners();
      return loaded;
    },
    reset(): Phase1RaisingState {
      const initial = createInitialPhase1RaisingState();
      current = initial;
      try {
        storage.remove(storageKey);
      } catch {
        /* 무시 */
      }
      notifyListeners();
      return initial;
    },
    getGrowth(): ResolvedGrowthState {
      return getResolvedGrowth(loadOnce());
    },
    getOutingStatus(nowMs?: number): OutingStatusView {
      return getOutingStatus(loadOnce().activeOuting, nowMs ?? nowFn());
    },
    getDayVisits(nowMs?: number, quiet?: boolean): DayVisitSchedule {
      const s = loadOnce();
      return scheduleDayFriendVisits({
        nowMs: nowMs ?? nowFn(),
        tzOffsetMin,
        recentRefreshmentId: s.care.recentRefreshmentId,
        companionMeetCounts: s.outingArchive.companionMeetCounts,
        ledger: s.friendVisits,
        quiet,
      });
    },
    getWidgetSnapshot(input: { size: '2x2' | '4x2'; nowMs?: number; quiet?: boolean }): RaisingWidgetSnapshot {
      return toRaisingWidgetSnapshot(loadOnce(), {
        size: input.size,
        nowMs: input.nowMs ?? nowFn(),
        tzOffsetMin,
        quiet: input.quiet,
      });
    },
  };
}

let defaultStore: Phase1RaisingStore | null = null;

export function getDefaultPhase1RaisingStore(): Phase1RaisingStore {
  if (!defaultStore) {
    defaultStore = createPhase1RaisingStore();
  }
  return defaultStore;
}

export interface UsePhase1RaisingValue {
  readonly state: Phase1RaisingState;
  readonly growth: ResolvedGrowthState;
  readonly outingStatus: OutingStatusView;
  readonly dayVisits: DayVisitSchedule;
  readonly seasonalMoment: SeasonalMicroMoment;
  readonly featuredDialogue: SelectedMungsilDialogue;
  readonly returnWelcome: ReturnWelcomeMessage | null;
  readonly inkSeals: InkSealState;
  readonly unlockedSeals: readonly InkSealSpec[];
  readonly unlockedSealCount: number;
  readonly totalSealCount: 12;
  readonly latestUnlockedSeal: InkSealSpec | null;
  readonly serveRefreshment: (refreshmentId: RefreshmentId, nowMs?: number) => Phase1RaisingTransition;
  readonly gentleCare: (careId: GentleCareId, nowMs?: number) => Phase1RaisingTransition;
  readonly switchSeasonalBranch: (branchId: GrowthBranchId, nowMs?: number) => Phase1RaisingTransition;
  readonly departOuting: (
    snackId: RefreshmentId,
    propId: BojagiPropId,
    nowMs?: number,
    destinationOverride?: OutingDestinationId,
  ) => Phase1RaisingTransition;
  readonly claimOuting: (nowMs?: number) => Phase1RaisingTransition;
  readonly welcomeOutingHome: (nowMs?: number) => Phase1RaisingTransition;
  readonly greetVisitor: (friendId: MungsilVisitorId, nowMs?: number) => Phase1RaisingTransition;
  readonly recordNightWarmth: (nowMs?: number) => Phase1RaisingTransition;
  readonly enterMaru: (nowMs?: number, weather?: ManualWeatherMood) => Phase1RaisingTransition;
  readonly recordWeatherMood: (mood: ManualWeatherMood, nowMs?: number) => Phase1RaisingTransition;
  readonly recordNightSlumber: (nowMs?: number) => Phase1RaisingTransition;
  readonly stampPostcard: (
    postcardId: OutingPostcardId,
    sealId: InkSealId,
    corner?: SealCornerPosition,
    nowMs?: number,
  ) => Phase1RaisingTransition;
  readonly clearPostcardStamp: (postcardId: OutingPostcardId) => Phase1RaisingTransition;
  readonly dismissSealNotice: () => Phase1RaisingTransition;
  readonly restoreRaisingState: (nextState: Phase1RaisingState) => Phase1RaisingTransition;
  readonly syncClock: (nowMs?: number) => Phase1RaisingTransition;
  readonly getWidgetSnapshot: (size: '2x2' | '4x2', quiet?: boolean, nowMs?: number) => RaisingWidgetSnapshot;
  readonly buildPostcardShare: (input: {
    readonly destinationId: OutingDestinationId | string;
    readonly postcardId?: OutingPostcardId | string;
    readonly aspect?: ShareCardAspect;
    readonly userNote?: string;
    readonly companionId?: MungsilVisitorId | null;
    readonly nowMs?: number;
  }) => PostcardShareExportResult;
}

/** Phase 1~3 낮 키우기 통합 React Hook (Gate 0 UI 확정 후 1:1 직결 계층) */
export function usePhase1Raising(options?: {
  readonly store?: Phase1RaisingStore;
  readonly nowMs?: number;
  readonly quiet?: boolean;
  readonly tzOffsetMin?: number;
  readonly weatherMood?: ManualWeatherMood;
  readonly reduceMotion?: boolean;
  readonly locale?: Locale;
  readonly recentDialogueIds?: readonly string[];
  readonly dialogueSeed?: number;
}): UsePhase1RaisingValue {
  const store = options?.store ?? getDefaultPhase1RaisingStore();
  const tzOffsetMin = options?.tzOffsetMin ?? 540;
  const activeLocale: Locale = options?.locale ?? getLocale();
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const effectiveNow =
    options?.nowMs !== undefined && isValidEpochMs(options.nowMs) ? options.nowMs : Date.now();
  const currentDayKey = localEpochDay(effectiveNow, tzOffsetMin);

  const growth = useMemo(() => getResolvedGrowth(state), [state]);
  const outingStatus = useMemo(() => getOutingStatus(state.activeOuting, effectiveNow), [state.activeOuting, effectiveNow]);
  const dayVisits = useMemo(
    () =>
      scheduleDayFriendVisits({
        nowMs: effectiveNow,
        tzOffsetMin,
        recentRefreshmentId: state.care.recentRefreshmentId,
        companionMeetCounts: state.outingArchive.companionMeetCounts,
        ledger: state.friendVisits,
        quiet: options?.quiet,
      }),
    [effectiveNow, tzOffsetMin, state.care.recentRefreshmentId, state.outingArchive.companionMeetCounts, state.friendVisits, options?.quiet],
  );

  const seasonalMoment = useMemo(
    () =>
      resolveSeasonalMicroMoment({
        nowMs: effectiveNow,
        tzOffsetMin,
        weather: options?.weatherMood,
        locale: activeLocale,
        reduceMotion: options?.reduceMotion,
        quietMode: options?.quiet,
      }),
    [effectiveNow, tzOffsetMin, options?.weatherMood, activeLocale, options?.reduceMotion, options?.quiet],
  );

  const absenceDays = useMemo(() => {
    if (state.lastActiveDayKey === null || !Number.isFinite(currentDayKey)) return 0;
    return Math.max(0, currentDayKey - state.lastActiveDayKey);
  }, [state.lastActiveDayKey, currentDayKey]);

  const returnWelcome = useMemo(() => {
    if (absenceDays < 1) return null;
    return selectReturnWelcome({
      absenceDays,
      locale: activeLocale,
      reduceMotion: options?.reduceMotion,
      quietMode: options?.quiet,
      seed: Number.isFinite(currentDayKey) ? currentDayKey : 0,
    });
  }, [absenceDays, activeLocale, options?.reduceMotion, options?.quiet, currentDayKey]);

  const featuredDialogue = useMemo(() => {
    const primaryVisitor = options?.quiet ? null : (dayVisits.visitors[0] ?? null);
    const characterId = primaryVisitor?.friendId ?? 'mongmang';
    const intimacy = primaryVisitor
      ? (state.friendVisits.intimacyByFriend[primaryVisitor.friendId] ?? 0)
      : state.care.totalHeartWarmth;
    const baseSeed = Number.isFinite(currentDayKey) ? currentDayKey : 0;
    const extraSeed =
      typeof options?.dialogueSeed === 'number' && Number.isFinite(options.dialogueSeed)
        ? Math.floor(options.dialogueSeed)
        : 0;
    return selectMungsilDialogue({
      characterId,
      season: seasonalMoment.season,
      timeSlot: seasonalMoment.timeSlot,
      weather: seasonalMoment.weather,
      intimacy,
      absenceDays,
      recentIds: options?.recentDialogueIds,
      seed: baseSeed + extraSeed,
      locale: activeLocale,
      quietMode: options?.quiet,
    });
  }, [
    options?.quiet,
    options?.recentDialogueIds,
    options?.dialogueSeed,
    dayVisits.visitors,
    state.friendVisits.intimacyByFriend,
    state.care.totalHeartWarmth,
    seasonalMoment.season,
    seasonalMoment.timeSlot,
    seasonalMoment.weather,
    absenceDays,
    currentDayKey,
    activeLocale,
  ]);

  const serveRefreshment = useCallback(
    (refreshmentId: RefreshmentId, nowMs?: number) =>
      store.dispatch({ type: 'serveRefreshment', refreshmentId, nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
  );

  const gentleCare = useCallback(
    (careId: GentleCareId, nowMs?: number) =>
      store.dispatch({ type: 'gentleCare', careId, nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
  );

  const switchSeasonalBranch = useCallback(
    (branchId: GrowthBranchId, nowMs?: number) =>
      store.dispatch({ type: 'switchSeasonalBranch', branchId, nowMs: nowMs ?? Date.now() }),
    [store],
  );

  const departOuting = useCallback(
    (snackId: RefreshmentId, propId: BojagiPropId, nowMs?: number, destinationOverride?: OutingDestinationId) =>
      store.dispatch({
        type: 'departOuting',
        snackId,
        propId,
        nowMs: nowMs ?? Date.now(),
        tzOffsetMin,
        destinationOverride,
      }),
    [store, tzOffsetMin],
  );

  const claimOuting = useCallback(
    (nowMs?: number) => store.dispatch({ type: 'claimOuting', nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
  );

  const welcomeOutingHome = useCallback(
    (nowMs?: number) => store.dispatch({ type: 'welcomeOutingHome', nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
  );

  const greetVisitor = useCallback(
    (friendId: MungsilVisitorId, nowMs?: number) =>
      store.dispatch({ type: 'greetVisitor', friendId, nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
  );

  const recordNightWarmth = useCallback(
    (nowMs?: number) => store.dispatch({ type: 'recordNightWarmth', nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
  );

  const enterMaru = useCallback(
    (nowMs?: number, weather?: ManualWeatherMood) =>
      store.dispatch({ type: 'enterMaru', nowMs: nowMs ?? Date.now(), tzOffsetMin, weather }),
    [store, tzOffsetMin],
  );

  const recordWeatherMood = useCallback(
    (mood: ManualWeatherMood, nowMs?: number) =>
      store.dispatch({ type: 'recordWeatherMood', mood, nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
  );

  const recordNightSlumber = useCallback(
    (nowMs?: number) => store.dispatch({ type: 'recordNightSlumber', nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
  );

  const stampPostcard = useCallback(
    (postcardId: OutingPostcardId, sealId: InkSealId, corner?: SealCornerPosition, nowMs?: number) =>
      store.dispatch({
        type: 'stampPostcard',
        postcardId,
        sealId,
        corner,
        nowMs: nowMs ?? Date.now(),
      }),
    [store],
  );

  const clearPostcardStampAction = useCallback(
    (postcardId: OutingPostcardId) => store.dispatch({ type: 'clearPostcardStamp', postcardId }),
    [store],
  );

  const dismissSealNotice = useCallback(
    () => store.dispatch({ type: 'dismissSealNotice' }),
    [store],
  );

  const restoreRaisingState = useCallback(
    (nextState: Phase1RaisingState) => store.dispatch({ type: 'restoreState', state: nextState }),
    [store],
  );

  const syncClock = useCallback(
    (nowMs?: number) => store.dispatch({ type: 'syncClock', nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
  );

  const unlockedSeals = useMemo(() => getUnlockedInkSealList(state.inkSeals), [state.inkSeals]);
  const latestUnlockedSeal = useMemo(
    () =>
      state.inkSeals.lastUnlockedSealId ? INK_SEALS_CATALOG[state.inkSeals.lastUnlockedSealId] : null,
    [state.inkSeals.lastUnlockedSealId],
  );

  const getWidgetSnapshot = useCallback(
    (size: '2x2' | '4x2', quiet?: boolean, nowMs?: number) =>
      toRaisingWidgetSnapshot(state, {
        size,
        nowMs: nowMs ?? effectiveNow,
        tzOffsetMin,
        quiet: quiet ?? options?.quiet,
      }),
    [state, effectiveNow, tzOffsetMin, options?.quiet],
  );

  const buildPostcardShare = useCallback(
    (input: {
      readonly destinationId: OutingDestinationId | string;
      readonly postcardId?: OutingPostcardId | string;
      readonly aspect?: ShareCardAspect;
      readonly userNote?: string;
      readonly companionId?: MungsilVisitorId | null;
      readonly nowMs?: number;
    }) =>
      buildPostcardShareCard({
        destinationId: input.destinationId,
        postcardId: input.postcardId,
        aspect: input.aspect ?? '9:16',
        archive: state.outingArchive,
        activeOuting: state.activeOuting,
        inkSeals: state.inkSeals,
        nowMs: input.nowMs ?? effectiveNow,
        locale: activeLocale,
        userNote: input.userNote,
        quietMode: options?.quiet,
        companionId: input.companionId,
      }),
    [state.outingArchive, state.activeOuting, state.inkSeals, effectiveNow, activeLocale, options?.quiet],
  );

  return {
    state,
    growth,
    outingStatus,
    dayVisits,
    seasonalMoment,
    featuredDialogue,
    returnWelcome,
    inkSeals: state.inkSeals,
    unlockedSeals,
    unlockedSealCount: unlockedSeals.length,
    totalSealCount: 12,
    latestUnlockedSeal,
    serveRefreshment,
    gentleCare,
    switchSeasonalBranch,
    departOuting,
    claimOuting,
    welcomeOutingHome,
    greetVisitor,
    recordNightWarmth,
    enterMaru,
    recordWeatherMood,
    recordNightSlumber,
    stampPostcard,
    clearPostcardStamp: clearPostcardStampAction,
    dismissSealNotice,
    restoreRaisingState,
    syncClock,
    getWidgetSnapshot,
    buildPostcardShare,
  };
}

export { MUNGSIL_VISITOR_IDS };
