// Phase 1 낮 다과 나누기 · 돌보기 · 찻향(teaAroma) · 마음 온기(heartWarmth) 엔진.
// - QA-3 R4·R7·R8·R9 준수: 금지어 0건, 방치 감소·죄책감 경고·스트릭 벌점 0%.
// - teaAroma(0..3)는 다음 날 아침 새 잔으로 차분히 리셋되되 누적치(totalTeaAroma)와 heartWarmth(0..3)는 방치 시 절대 감소하지 않는다.
import rawContent from './raisingContent.data.json';
import type { RefreshmentId } from './mungsilCast';

export const TEMPERAMENT_IDS = ['amber', 'celadon', 'plum', 'indigo'] as const;
export type TemperamentId = (typeof TEMPERAMENT_IDS)[number];

export type TemperamentAffinity = Readonly<Record<TemperamentId, number>>;

export const REFRESHMENT_IDS = ['yuja_tea', 'yakgwa', 'gotgam', 'warm_rice_cake'] as const;
export const GENTLE_CARE_IDS = ['brush_fur', 'pat_head'] as const;
export type GentleCareId = (typeof GENTLE_CARE_IDS)[number];
export type RaisingActionId = RefreshmentId | GentleCareId;

export const TEA_AROMA_MAX = 3;
export const HEART_WARMTH_MAX = 3;
const DEFAULT_KST_OFFSET_MIN = 540;

export type ActionVisualCue = 'steam' | 'crumb' | 'sweet_glow' | 'warm_mist' | 'soft_fur' | 'purr_wave';
export type ActionHapticCue = 'light' | 'soft' | 'medium';

export interface RaisingActionSpec {
  readonly id: RaisingActionId;
  readonly kind: 'refreshment' | 'care';
  readonly name: string;
  readonly description: string;
  readonly teaAromaDelta: number;
  readonly heartWarmthDelta: number;
  readonly affinityDeltas: Readonly<Partial<Record<TemperamentId, number>>>;
  readonly mongmangLine: string;
  readonly visualCue: ActionVisualCue;
  readonly hapticCue: ActionHapticCue;
}

interface ActionCopyEntry {
  readonly name: string;
  readonly description: string;
  readonly mongmangLine: string;
}

const REFRESHMENT_COPY = rawContent.refreshments as Readonly<Record<RefreshmentId, ActionCopyEntry>>;
const CARE_COPY = rawContent.careActions as Readonly<Record<GentleCareId, ActionCopyEntry>>;

export const REFRESHMENT_CATALOG: Readonly<Record<RefreshmentId, RaisingActionSpec>> = {
  yuja_tea: {
    id: 'yuja_tea',
    kind: 'refreshment',
    ...REFRESHMENT_COPY.yuja_tea,
    teaAromaDelta: 1,
    heartWarmthDelta: 1,
    affinityDeltas: { amber: 2, celadon: 1 },
    visualCue: 'steam',
    hapticCue: 'soft',
  },
  yakgwa: {
    id: 'yakgwa',
    kind: 'refreshment',
    ...REFRESHMENT_COPY.yakgwa,
    teaAromaDelta: 1,
    heartWarmthDelta: 1,
    affinityDeltas: { plum: 2, amber: 1 },
    visualCue: 'crumb',
    hapticCue: 'light',
  },
  gotgam: {
    id: 'gotgam',
    kind: 'refreshment',
    ...REFRESHMENT_COPY.gotgam,
    teaAromaDelta: 1,
    heartWarmthDelta: 1,
    affinityDeltas: { celadon: 2, indigo: 1 },
    visualCue: 'sweet_glow',
    hapticCue: 'soft',
  },
  warm_rice_cake: {
    id: 'warm_rice_cake',
    kind: 'refreshment',
    ...REFRESHMENT_COPY.warm_rice_cake,
    teaAromaDelta: 1,
    heartWarmthDelta: 1,
    affinityDeltas: { indigo: 2, plum: 1 },
    visualCue: 'warm_mist',
    hapticCue: 'medium',
  },
};

export const GENTLE_CARE_CATALOG: Readonly<Record<GentleCareId, RaisingActionSpec>> = {
  brush_fur: {
    id: 'brush_fur',
    kind: 'care',
    ...CARE_COPY.brush_fur,
    teaAromaDelta: 0,
    heartWarmthDelta: 1,
    affinityDeltas: { celadon: 2, indigo: 1 },
    visualCue: 'soft_fur',
    hapticCue: 'soft',
  },
  pat_head: {
    id: 'pat_head',
    kind: 'care',
    ...CARE_COPY.pat_head,
    teaAromaDelta: 0,
    heartWarmthDelta: 1,
    affinityDeltas: { amber: 1, plum: 2 },
    visualCue: 'purr_wave',
    hapticCue: 'light',
  },
};

export const REFRESHMENT_LIST: readonly RaisingActionSpec[] = REFRESHMENT_IDS.map((id) => REFRESHMENT_CATALOG[id]);
export const GENTLE_CARE_LIST: readonly RaisingActionSpec[] = GENTLE_CARE_IDS.map((id) => GENTLE_CARE_CATALOG[id]);

export function getRaisingActionSpec(actionId: RaisingActionId): RaisingActionSpec {
  if (actionId in REFRESHMENT_CATALOG) {
    return REFRESHMENT_CATALOG[actionId as RefreshmentId];
  }
  return GENTLE_CARE_CATALOG[actionId as GentleCareId];
}

export function isRefreshmentId(id: string): id is RefreshmentId {
  return (REFRESHMENT_IDS as readonly string[]).includes(id);
}

export function isGentleCareId(id: string): id is GentleCareId {
  return (GENTLE_CARE_IDS as readonly string[]).includes(id);
}

export function isValidEpochMs(ms: unknown): ms is number {
  return typeof ms === 'number' && Number.isFinite(ms) && ms >= 1;
}

export function localEpochDay(nowMs: number, tzOffsetMin = DEFAULT_KST_OFFSET_MIN): number {
  if (!isValidEpochMs(nowMs)) return Number.NaN;
  const tz =
    typeof tzOffsetMin === 'number' && Number.isFinite(tzOffsetMin) && Math.abs(tzOffsetMin) <= 14 * 60
      ? Math.round(tzOffsetMin)
      : DEFAULT_KST_OFFSET_MIN;
  return Math.floor((nowMs + tz * 60_000) / 86_400_000);
}

export interface CareProgressState {
  /** 오늘의 찻향(0..3). 다음 날 아침 차분히 새 잔으로 리셋, 방치 벌점·경고 0% */
  readonly teaAroma: number;
  readonly teaAromaDayKey: number | null;
  /** 방치 시 절대 감소하지 않는 누적 찻향 표식 */
  readonly totalTeaAroma: number;
  /** 방치 시 절대 감소하지 않는 마음 온기(0..3) */
  readonly heartWarmth: number;
  /** 방치 시 절대 감소하지 않는 누적 마음 온기 표식 */
  readonly totalHeartWarmth: number;
  /** 4분기 기질 누적 친화도(감소 0%) */
  readonly affinity: TemperamentAffinity;
  readonly recentRefreshmentId: RefreshmentId | null;
  readonly recentRefreshmentDayKey: number | null;
  /** 교감이 기록된 고유 일차 목록(비연속 누적 · 스트릭 벌점 0%) */
  readonly activeDayKeys: readonly number[];
}

export function createInitialCareProgress(): CareProgressState {
  return {
    teaAroma: 0,
    teaAromaDayKey: null,
    totalTeaAroma: 0,
    heartWarmth: 0,
    totalHeartWarmth: 0,
    affinity: { amber: 0, celadon: 0, plum: 0, indigo: 0 },
    recentRefreshmentId: null,
    recentRefreshmentDayKey: null,
    activeDayKeys: [],
  };
}

export interface TeaCupRefreshResult {
  readonly progress: CareProgressState;
  readonly freshMorningCup: boolean;
  readonly hasNeglectPenalty: false;
  readonly neglectWarning: null;
}

/**
 * 새 날이 밝았을 때 오늘의 찻잔(teaAroma)만 새 잔(0)으로 차분히 준비한다.
 * - 비정상 nowMs(NaN/Infinity/<=0)는 fail-closed 무변경으로 차단한다.
 * - 시계 역행(dayKey <= teaAromaDayKey) 시 현재 teaAroma와 일차를 보존한다(단조 전진 전용).
 * - heartWarmth · totalTeaAroma · totalHeartWarmth · affinity · activeDayKeys는 방치 시간이 아무리 길어도 절대 감소하지 않는다.
 */
export function refreshTeaCupForDay(
  progress: CareProgressState,
  nowMs: number,
  tzOffsetMin = DEFAULT_KST_OFFSET_MIN,
): TeaCupRefreshResult {
  if (!isValidEpochMs(nowMs)) {
    return {
      progress,
      freshMorningCup: false,
      hasNeglectPenalty: false,
      neglectWarning: null,
    };
  }
  const dayKey = localEpochDay(nowMs, tzOffsetMin);
  if (progress.teaAromaDayKey !== null && dayKey > progress.teaAromaDayKey) {
    return {
      progress: {
        ...progress,
        teaAroma: 0,
        teaAromaDayKey: dayKey,
      },
      freshMorningCup: true,
      hasNeglectPenalty: false,
      neglectWarning: null,
    };
  }
  return {
    progress,
    freshMorningCup: false,
    hasNeglectPenalty: false,
    neglectWarning: null,
  };
}

export interface RaisingActionResult {
  readonly applied: boolean;
  readonly progress: CareProgressState;
  readonly spec: RaisingActionSpec | null;
  readonly reactionLine: string;
  readonly freshMorningCup: boolean;
  readonly teaAromaChanged: boolean;
  readonly heartWarmthChanged: boolean;
}

/** 다과 나누기 또는 돌보기 1회를 순수 적용한다(비정상 시각·비유효 액션 fail-closed 무변경 · 차감/죄책감 0%) */
export function applyRaisingAction(
  progress: CareProgressState,
  actionId: RaisingActionId,
  nowMs: number,
  tzOffsetMin = DEFAULT_KST_OFFSET_MIN,
): RaisingActionResult {
  if (!isValidEpochMs(nowMs) || (!isRefreshmentId(actionId) && !isGentleCareId(actionId))) {
    return {
      applied: false,
      progress,
      spec: null,
      reactionLine: '',
      freshMorningCup: false,
      teaAromaChanged: false,
      heartWarmthChanged: false,
    };
  }

  const dayKey = localEpochDay(nowMs, tzOffsetMin);
  const refreshed = refreshTeaCupForDay(progress, nowMs, tzOffsetMin);
  const base = refreshed.progress;
  const spec = getRaisingActionSpec(actionId);

  const nextTeaAroma = Math.min(TEA_AROMA_MAX, base.teaAroma + spec.teaAromaDelta);
  const nextHeartWarmth = Math.min(HEART_WARMTH_MAX, base.heartWarmth + spec.heartWarmthDelta);

  const nextAffinity: TemperamentAffinity = {
    amber: base.affinity.amber + (spec.affinityDeltas.amber ?? 0),
    celadon: base.affinity.celadon + (spec.affinityDeltas.celadon ?? 0),
    plum: base.affinity.plum + (spec.affinityDeltas.plum ?? 0),
    indigo: base.affinity.indigo + (spec.affinityDeltas.indigo ?? 0),
  };

  // 시계 역행으로 과거 가짜 일차가 추가되지 않도록 최댓값 일차 기준 단조 누적
  const maxRecordedDay =
    base.activeDayKeys.length > 0 ? base.activeDayKeys[base.activeDayKeys.length - 1]! : undefined;
  const nextActiveDayKeys =
    maxRecordedDay === undefined || dayKey > maxRecordedDay
      ? [...base.activeDayKeys, dayKey]
      : base.activeDayKeys;

  const monotonicTeaDayKey =
    base.teaAromaDayKey !== null ? Math.max(base.teaAromaDayKey, dayKey) : dayKey;

  const nextProgress: CareProgressState = {
    teaAroma: nextTeaAroma,
    teaAromaDayKey: monotonicTeaDayKey,
    totalTeaAroma: base.totalTeaAroma + spec.teaAromaDelta,
    heartWarmth: nextHeartWarmth,
    totalHeartWarmth: base.totalHeartWarmth + spec.heartWarmthDelta,
    affinity: nextAffinity,
    recentRefreshmentId: spec.kind === 'refreshment' ? (spec.id as RefreshmentId) : base.recentRefreshmentId,
    recentRefreshmentDayKey:
      spec.kind === 'refreshment'
        ? base.recentRefreshmentDayKey !== null
          ? Math.max(base.recentRefreshmentDayKey, dayKey)
          : dayKey
        : base.recentRefreshmentDayKey,
    activeDayKeys: nextActiveDayKeys,
  };

  return {
    applied: true,
    progress: nextProgress,
    spec,
    reactionLine: spec.mongmangLine,
    freshMorningCup: refreshed.freshMorningCup,
    teaAromaChanged: nextTeaAroma !== base.teaAroma,
    heartWarmthChanged: nextHeartWarmth !== base.heartWarmth,
  };
}
