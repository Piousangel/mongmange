// Phase 1 낮 키우기 통합 영속 상태머신 & React Hook(`usePhase1Raising`) & 위젯 어댑터.
// - 저장 키: `mongmang.phase1.raising.v1` (packages/core 세이브 스키마 0줄 변경, 완전 격리).
// - 시간 주입(`nowMs`) 기반 100% 결정적 순수 리듀서 + MMKV/AsyncStorage 호환 KeyValueStore 주입.
// - Stage A `stageAWidget.ts`와 직결되는 `toRaisingWidgetSnapshot` 제공(R11 무추적 · K3 quiet 준수).
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { buildStageAWidgetSnapshot, type StageAWidgetSnapshot } from '../widget/stageAWidget';
import {
  BOJAGI_PROP_IDS,
  OUTING_DESTINATION_IDS,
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
  isRefreshmentId,
  localEpochDay,
  refreshTeaCupForDay,
  type CareProgressState,
  type GentleCareId,
  type RaisingActionResult,
} from './refreshments';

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
      typeof o.departedAtMs === 'number' &&
      Number.isFinite(o.departedAtMs) &&
      typeof o.returnAtMs === 'number' &&
      Number.isFinite(o.returnAtMs) &&
      o.returnAtMs >= o.departedAtMs &&
      pRaw &&
      typeof pRaw.snackId === 'string' &&
      isRefreshmentId(pRaw.snackId) &&
      typeof pRaw.propId === 'string' &&
      isBojagiPropId(pRaw.propId)
    ) {
      activeOuting = {
        outingId: o.outingId,
        destinationId: o.destinationId,
        packed: packBojagi(pRaw.snackId, pRaw.propId),
        companionId: o.companionId,
        departedAtMs: Math.floor(o.departedAtMs),
        returnAtMs: Math.floor(o.returnAtMs),
        claimed: o.claimed === true,
      };
    }
  }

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
    lastActiveDayKey: safeNullableInt(obj.lastActiveDayKey),
    lastInteractionAtMs:
      typeof obj.lastInteractionAtMs === 'number' && Number.isFinite(obj.lastInteractionAtMs) && obj.lastInteractionAtMs >= 0
        ? Math.floor(obj.lastInteractionAtMs)
        : null,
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

export async function saveRaisingStateAsync(
  storage: AsyncKeyValueStore,
  state: Phase1RaisingState,
  key = PHASE1_RAISING_STORAGE_KEY,
): Promise<void> {
  await storage.setItem(key, serializePhase1RaisingState(state));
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
      readonly destinationOverride?: OutingDestinationId;
    }
  | { readonly type: 'claimOuting'; readonly nowMs: number }
  | { readonly type: 'greetVisitor'; readonly friendId: MungsilVisitorId; readonly nowMs: number; readonly tzOffsetMin?: number }
  | { readonly type: 'reset' };

export type Phase1RaisingEffect =
  | { readonly type: 'actionApplied'; readonly result: RaisingActionResult }
  | { readonly type: 'branchSwitched'; readonly ok: boolean; readonly branchId: GrowthBranchId }
  | { readonly type: 'outingDeparted'; readonly ok: boolean; readonly outing: ActiveOuting | null }
  | { readonly type: 'outingClaimed'; readonly result: ClaimOutingResult }
  | { readonly type: 'visitorGreeted'; readonly result: FriendGreetResult }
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

/** 100% 결정적 순수 상태 리듀서(시간은 모든 액션에서 명시적 nowMs로 주입) */
export function reducePhase1Raising(
  state: Phase1RaisingState,
  action: Phase1RaisingAction,
): Phase1RaisingTransition {
  switch (action.type) {
    case 'reset':
      return { state: createInitialPhase1RaisingState(), effect: { type: 'reset' } };

    case 'syncClock': {
      const refreshed = refreshTeaCupForDay(state.care, action.nowMs, action.tzOffsetMin);
      const nextState: Phase1RaisingState = refreshed.freshMorningCup
        ? { ...state, care: refreshed.progress }
        : state;
      return { state: nextState, effect: { type: 'clockSynced', freshMorningCup: refreshed.freshMorningCup } };
    }

    case 'serveRefreshment':
    case 'gentleCare': {
      const actionId = action.type === 'serveRefreshment' ? action.refreshmentId : action.careId;
      const result = applyRaisingAction(state.care, actionId, action.nowMs, action.tzOffsetMin);
      const growth = evaluateGrowthState({
        cumulativeDays: result.progress.activeDayKeys.length,
        affinity: result.progress.affinity,
        previousStage: state.growthStage,
        lockedBranch: state.lockedBranch,
        seasonalBranchOverride: state.seasonalBranchOverride,
      });
      const dayKey = localEpochDay(action.nowMs, action.tzOffsetMin);
      const nextState: Phase1RaisingState = {
        ...state,
        care: result.progress,
        growthStage: growth.stage,
        lockedBranch: growth.stage === 'stage_1_dew' ? null : (state.lockedBranch ?? growth.branch),
        lastActiveDayKey: dayKey,
        lastInteractionAtMs: Math.floor(action.nowMs),
      };
      return { state: nextState, effect: { type: 'actionApplied', result } };
    }

    case 'switchSeasonalBranch': {
      const growth = getResolvedGrowth(state);
      if (!canSwitchSeasonalBranch(growth.stage)) {
        return { state, effect: { type: 'branchSwitched', ok: false, branchId: action.branchId } };
      }
      const nextState: Phase1RaisingState = {
        ...state,
        seasonalBranchOverride: action.branchId,
        lastInteractionAtMs: Math.floor(action.nowMs),
      };
      return { state: nextState, effect: { type: 'branchSwitched', ok: true, branchId: action.branchId } };
    }

    case 'departOuting': {
      if (state.activeOuting && !state.activeOuting.claimed) {
        return { state, effect: { type: 'outingDeparted', ok: false, outing: state.activeOuting } };
      }
      const safePropId: BojagiPropId = isBojagiPropId(action.propId) ? action.propId : BOJAGI_PROP_IDS[0];
      const packed = packBojagi(action.snackId, safePropId);
      const outing = departForOuting({
        packed,
        departedAtMs: action.nowMs,
        outingSequence: state.outingSequence,
        destinationOverride: action.destinationOverride,
      });
      const nextState: Phase1RaisingState = {
        ...state,
        activeOuting: outing,
        outingSequence: state.outingSequence + 1,
        lastInteractionAtMs: Math.floor(action.nowMs),
      };
      return { state: nextState, effect: { type: 'outingDeparted', ok: true, outing } };
    }

    case 'claimOuting': {
      const result = claimOutingReturn({
        outing: state.activeOuting,
        archive: state.outingArchive,
        nowMs: action.nowMs,
      });
      if (!result.ok) {
        return { state, effect: { type: 'outingClaimed', result } };
      }
      const nextState: Phase1RaisingState = {
        ...state,
        activeOuting: result.nextOuting,
        outingArchive: result.nextArchive,
        lastInteractionAtMs: Math.floor(action.nowMs),
      };
      return { state: nextState, effect: { type: 'outingClaimed', result } };
    }

    case 'greetVisitor': {
      const result = recordFriendGreeting({
        ledger: state.friendVisits,
        friendId: action.friendId,
        nowMs: action.nowMs,
        tzOffsetMin: action.tzOffsetMin,
      });
      const dayKey = localEpochDay(action.nowMs, action.tzOffsetMin);
      const nextState: Phase1RaisingState = {
        ...state,
        friendVisits: result.ledger,
        lastActiveDayKey: dayKey,
        lastInteractionAtMs: Math.floor(action.nowMs),
      };
      return { state: nextState, effect: { type: 'visitorGreeted', result } };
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
  const quiet = Boolean(input.quiet);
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
    nowMs: input.nowMs,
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

function resolveDefaultStorage(): KeyValueStore {
  try {
    const mod = require('../game/storage') as { kv?: KeyValueStore };
    if (mod.kv) return mod.kv;
  } catch {
    /* Node/테스트 환경에서는 인메모리 저장소로 안전 폴백 */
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
    listeners.forEach((fn) => fn());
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
      listeners.forEach((fn) => fn());
      return loaded;
    },
    reset(): Phase1RaisingState {
      try {
        storage.remove(storageKey);
      } catch {
        /* 무시 */
      }
      return commit(createInitialPhase1RaisingState());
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
  readonly greetVisitor: (friendId: MungsilVisitorId, nowMs?: number) => Phase1RaisingTransition;
  readonly syncClock: (nowMs?: number) => Phase1RaisingTransition;
  readonly getWidgetSnapshot: (size: '2x2' | '4x2', quiet?: boolean, nowMs?: number) => RaisingWidgetSnapshot;
}

/** Phase 1 낮 키우기 통합 React Hook (Gate 0 UI 확정 후 1:1 직결 계층) */
export function usePhase1Raising(options?: {
  readonly store?: Phase1RaisingStore;
  readonly nowMs?: number;
  readonly quiet?: boolean;
  readonly tzOffsetMin?: number;
}): UsePhase1RaisingValue {
  const store = options?.store ?? getDefaultPhase1RaisingStore();
  const tzOffsetMin = options?.tzOffsetMin ?? 540;
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const effectiveNow = options?.nowMs ?? state.lastInteractionAtMs ?? Date.now();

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
        destinationOverride,
      }),
    [store],
  );

  const claimOuting = useCallback(
    (nowMs?: number) => store.dispatch({ type: 'claimOuting', nowMs: nowMs ?? Date.now() }),
    [store],
  );

  const greetVisitor = useCallback(
    (friendId: MungsilVisitorId, nowMs?: number) =>
      store.dispatch({ type: 'greetVisitor', friendId, nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
  );

  const syncClock = useCallback(
    (nowMs?: number) => store.dispatch({ type: 'syncClock', nowMs: nowMs ?? Date.now(), tzOffsetMin }),
    [store, tzOffsetMin],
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

  return {
    state,
    growth,
    outingStatus,
    dayVisits,
    serveRefreshment,
    gentleCare,
    switchSeasonalBranch,
    departOuting,
    claimOuting,
    greetVisitor,
    syncClock,
    getWidgetSnapshot,
  };
}

export { MUNGSIL_VISITOR_IDS };
