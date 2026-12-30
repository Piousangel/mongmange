// Phase 4 한지 먹빛 낙관 도장 12종 순수 TS 엔진(죄책감·스트릭 0% · 단조 증가 · 엽서 모서리 찍기 Fail-Closed).
// - 4범주(계절·날씨 / 다과·뭉실단 / 보자기 명소 / 밤 벼루·귀환) x 3종 = 12종 전각 낙관.
// - 한 번 해금된 낙관은 공백 기간(1일·7일·30일·365일)이나 시계 역행에도 절대 잠기지 않는다.
// - 런타임 손상 입력(null/undefined/배열/NaN/Infinity/__proto__/constructor/미지 ID)을 크래시 없이 안전 정화한다.
import type { Locale } from '../i18n';
import {
  getOutingStatus,
  type ActiveOuting,
  type OutingArchive,
  type OutingPostcardId,
} from './bojagiOuting';
import rawInkSeals from './inkSeals.data.json';
import { isValidEpochMs } from './refreshments';
import { isManualWeatherMood, type ManualWeatherMood } from './seasonalMoments';

export const STAMP_VERMILION_HEX = '#B43A28' as const;
/** JS Date 상한(8.64e15)에서 최대 ±14시간 타임존 오프셋을 뺀 안전 epoch ms 상한(Invalid Date 및 1e16 오염 차단) */
export const MAX_SAFE_SEAL_EPOCH_MS = 8_640_000_000_000_000 - 14 * 3_600_000;

export function isSafeSealEpochMs(ms: unknown): ms is number {
  return isValidEpochMs(ms) && ms <= MAX_SAFE_SEAL_EPOCH_MS;
}

export const INK_SEAL_CATEGORIES = ['season', 'tea', 'outing', 'night'] as const;
export type InkSealCategoryId = (typeof INK_SEAL_CATEGORIES)[number];

export const INK_SEAL_IDS = [
  'seal_season_first_breeze',
  'seal_season_rain_eaves',
  'seal_season_three_skies',
  'seal_tea_first_cup',
  'seal_tea_mungsil_circle',
  'seal_tea_warm_hearth',
  'seal_outing_gyeongju',
  'seal_outing_andong',
  'seal_outing_jeju',
  'seal_night_first_ink',
  'seal_night_quiet_slumber',
  'seal_return_unhurried',
] as const;
export type InkSealId = (typeof INK_SEAL_IDS)[number];

export const SEAL_CORNER_POSITIONS = ['bottom-right', 'bottom-left', 'top-right'] as const;
export type SealCornerPosition = (typeof SEAL_CORNER_POSITIONS)[number];
export const DEFAULT_SEAL_CORNER: SealCornerPosition = 'bottom-right';

export type InkSealPaletteToken = 'vermilion' | 'sumi' | 'celadon' | 'indigo' | 'amber';

export type InkSealUnlockConditionType =
  | 'maru_first_visit'
  | 'manual_weather_switch'
  | 'distinct_weathers_3'
  | 'first_refreshment'
  | 'mungsil_friends_2'
  | 'cumulative_refreshments_7'
  | 'postcard_destination_gyeongju'
  | 'postcard_destination_andong'
  | 'postcard_destination_jeju'
  | 'night_first_ink'
  | 'night_quiet_slumber'
  | 'return_after_absence_1d';

export interface InkSealSpec {
  readonly id: InkSealId;
  readonly category: InkSealCategoryId;
  readonly glyph: string;
  readonly paletteToken: InkSealPaletteToken;
  readonly inkHex: string;
  readonly stampHex: typeof STAMP_VERMILION_HEX;
  readonly unlockConditionType: InkSealUnlockConditionType;
  readonly koTitle: string;
  readonly enTitle: string;
  readonly koNote: string;
  readonly enNote: string;
  readonly koHint: string;
  readonly enHint: string;
}

export interface AppliedPostcardSeal {
  readonly sealId: InkSealId;
  readonly glyph: string;
  readonly title: string;
  readonly pigmentHex: typeof STAMP_VERMILION_HEX;
  readonly corner: SealCornerPosition;
  readonly stampLine: string;
}

export interface PostcardCornerStamp {
  readonly sealId: InkSealId;
  readonly corner: SealCornerPosition;
  readonly stampedAtMs: number;
}

export interface InkSealState {
  readonly v: 1;
  readonly unlockedAtById: Readonly<Partial<Record<InkSealId, number>>>;
  readonly experiencedWeathers: readonly ManualWeatherMood[];
  readonly nightInkCount: number;
  readonly nightSlumberCount: number;
  readonly unhurriedReturnSeen: boolean;
  readonly maruVisited: boolean;
  readonly postcardStamps: Readonly<Partial<Record<OutingPostcardId, PostcardCornerStamp>>>;
  /** 미닫힌 새 낙관 해금 순차 알림 대기열(예: 初墨 -> 月休 연속 해금 시 덮어쓰기 방지) */
  readonly pendingNoticeSealIds: readonly InkSealId[];
  readonly lastUnlockedSealId: InkSealId | null;
}

export interface InkSealUnlockSignals {
  readonly maruVisited?: boolean;
  readonly experiencedWeathers?: readonly ManualWeatherMood[];
  readonly totalRefreshments?: number;
  readonly metMungsilFriendCount?: number;
  readonly unlockedPostcardIds?: readonly OutingPostcardId[];
  readonly nightInkCount?: number;
  readonly nightSlumberCount?: number;
  readonly absenceDays?: number;
}

export interface EvaluateInkSealsResult {
  readonly nextState: InkSealState;
  readonly newlyUnlockedIds: readonly InkSealId[];
  readonly unlockedCount: number;
  readonly totalCount: 12;
}

export type StampPostcardFailureReason =
  | 'seal_not_unlocked'
  | 'postcard_not_unlocked'
  | 'invalid_timestamp';

export type StampPostcardCornerResult =
  | {
      readonly ok: true;
      readonly nextState: InkSealState;
      readonly stamp: PostcardCornerStamp;
      readonly cornerFallbackApplied: boolean;
    }
  | {
      readonly ok: false;
      readonly reason: StampPostcardFailureReason;
      readonly nextState: InkSealState;
    };

export interface StampPostcardCornerInput {
  readonly sealState: InkSealState;
  readonly archive: OutingArchive;
  readonly activeOuting?: ActiveOuting | null;
  readonly postcardId: OutingPostcardId | string;
  readonly sealId: InkSealId | string;
  readonly corner?: SealCornerPosition | string;
  readonly nowMs: number;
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

const VALID_SEAL_ID_SET = new Set<string>(INK_SEAL_IDS);

export const INK_SEAL_CATEGORY_META: Readonly<
  Record<InkSealCategoryId, { readonly ko: string; readonly en: string }>
> = rawInkSeals.categories as Readonly<
  Record<InkSealCategoryId, { readonly ko: string; readonly en: string }>
>;

const CORNER_LABELS: Readonly<
  Record<SealCornerPosition, { readonly ko: string; readonly en: string }>
> = rawInkSeals.corners as Readonly<
  Record<SealCornerPosition, { readonly ko: string; readonly en: string }>
>;

interface RawSealRow {
  readonly id: InkSealId;
  readonly category: InkSealCategoryId;
  readonly glyph: string;
  readonly paletteToken: InkSealPaletteToken;
  readonly inkHex: string;
  readonly unlockConditionType: InkSealUnlockConditionType;
  readonly koTitle: string;
  readonly enTitle: string;
  readonly koNote: string;
  readonly enNote: string;
  readonly koHint: string;
  readonly enHint: string;
}

export const INK_SEALS_LIST: readonly InkSealSpec[] = (rawInkSeals.seals as readonly RawSealRow[]).map(
  (row): InkSealSpec => ({
    ...row,
    stampHex: STAMP_VERMILION_HEX,
  }),
);

export const INK_SEALS_CATALOG: Readonly<Record<InkSealId, InkSealSpec>> = Object.fromEntries(
  INK_SEALS_LIST.map((spec) => [spec.id, spec]),
) as Readonly<Record<InkSealId, InkSealSpec>>;

export function isInkSealId(value: unknown): value is InkSealId {
  return typeof value === 'string' && VALID_SEAL_ID_SET.has(value);
}

export function isSealCornerPosition(value: unknown): value is SealCornerPosition {
  return typeof value === 'string' && (SEAL_CORNER_POSITIONS as readonly string[]).includes(value);
}

export function resolveSafeSealCorner(value: unknown): {
  readonly corner: SealCornerPosition;
  readonly fallbackApplied: boolean;
} {
  if (isSealCornerPosition(value)) {
    return { corner: value, fallbackApplied: false };
  }
  return {
    corner: DEFAULT_SEAL_CORNER,
    fallbackApplied: value !== undefined,
  };
}

function isOutingPostcardId(value: unknown): value is OutingPostcardId {
  return typeof value === 'string' && VALID_POSTCARD_IDS.has(value);
}

function safeNonNegCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(1_000_000, Math.floor(value));
}

export function createInitialInkSealState(): InkSealState {
  return {
    v: 1,
    unlockedAtById: {},
    experiencedWeathers: [],
    nightInkCount: 0,
    nightSlumberCount: 0,
    unhurriedReturnSeen: false,
    maruVisited: false,
    postcardStamps: {},
    pendingNoticeSealIds: [],
    lastUnlockedSealId: null,
  };
}

/** 런타임 손상 입력(null/undefined/배열/NaN/Infinity/1e16/__proto__/constructor/미지 ID/비정상 타임스탬프) 안전 정화 */
export function sanitizeInkSealState(raw: unknown): InkSealState {
  const base = createInitialInkSealState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1) return base;

  const unlockedAtById: Partial<Record<InkSealId, number>> = {};
  if (obj.unlockedAtById && typeof obj.unlockedAtById === 'object' && !Array.isArray(obj.unlockedAtById)) {
    const rawMap = obj.unlockedAtById as Record<string, unknown>;
    for (const key of Object.keys(rawMap)) {
      if (FORBIDDEN_PROTO_KEYS.has(key) || !isInkSealId(key)) continue;
      const ts = rawMap[key];
      if (isSafeSealEpochMs(ts)) {
        unlockedAtById[key] = Math.floor(ts);
      }
    }
  }

  const experiencedWeathers: ManualWeatherMood[] = [];
  if (Array.isArray(obj.experiencedWeathers)) {
    for (const item of obj.experiencedWeathers) {
      if (isManualWeatherMood(item) && !experiencedWeathers.includes(item)) {
        experiencedWeathers.push(item);
      }
    }
  }

  const postcardStamps: Partial<Record<OutingPostcardId, PostcardCornerStamp>> = {};
  if (obj.postcardStamps && typeof obj.postcardStamps === 'object' && !Array.isArray(obj.postcardStamps)) {
    const rawStamps = obj.postcardStamps as Record<string, unknown>;
    for (const key of Object.keys(rawStamps)) {
      if (FORBIDDEN_PROTO_KEYS.has(key) || !isOutingPostcardId(key)) continue;
      const entry = rawStamps[key];
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const e = entry as Record<string, unknown>;
      if (!isInkSealId(e.sealId) || unlockedAtById[e.sealId] === undefined) continue;
      if (!isSafeSealEpochMs(e.stampedAtMs)) continue;
      const { corner } = resolveSafeSealCorner(e.corner);
      postcardStamps[key] = {
        sealId: e.sealId,
        corner,
        stampedAtMs: Math.floor(e.stampedAtMs),
      };
    }
  }

  const pendingNoticeSealIds: InkSealId[] = [];
  if (Array.isArray(obj.pendingNoticeSealIds)) {
    for (const item of obj.pendingNoticeSealIds) {
      if (isInkSealId(item) && unlockedAtById[item] !== undefined && !pendingNoticeSealIds.includes(item)) {
        pendingNoticeSealIds.push(item);
      }
    }
  } else if (isInkSealId(obj.lastUnlockedSealId) && unlockedAtById[obj.lastUnlockedSealId] !== undefined) {
    pendingNoticeSealIds.push(obj.lastUnlockedSealId);
  }

  const lastUnlockedSealId: InkSealId | null = pendingNoticeSealIds[0] ?? null;

  return {
    v: 1,
    unlockedAtById,
    experiencedWeathers,
    nightInkCount: safeNonNegCount(obj.nightInkCount),
    nightSlumberCount: safeNonNegCount(obj.nightSlumberCount),
    unhurriedReturnSeen: obj.unhurriedReturnSeen === true,
    maruVisited: obj.maruVisited === true,
    postcardStamps,
    pendingNoticeSealIds,
    lastUnlockedSealId,
  };
}

function isConditionMet(
  condition: InkSealUnlockConditionType,
  ctx: {
    readonly maruVisited: boolean;
    readonly experiencedWeathers: readonly ManualWeatherMood[];
    readonly totalRefreshments: number;
    readonly metMungsilFriendCount: number;
    readonly unlockedPostcardIds: readonly OutingPostcardId[];
    readonly nightInkCount: number;
    readonly nightSlumberCount: number;
    readonly unhurriedReturnSeen: boolean;
  },
): boolean {
  switch (condition) {
    case 'maru_first_visit':
      return ctx.maruVisited;
    case 'manual_weather_switch':
      return ctx.experiencedWeathers.some((w) => w !== 'clear');
    case 'distinct_weathers_3':
      return ctx.experiencedWeathers.length >= 3;
    case 'first_refreshment':
      return ctx.totalRefreshments >= 1;
    case 'mungsil_friends_2':
      return ctx.metMungsilFriendCount >= 2;
    case 'cumulative_refreshments_7':
      return ctx.totalRefreshments >= 7;
    case 'postcard_destination_gyeongju':
      return ctx.unlockedPostcardIds.some((id) => id.startsWith('gyeongju_'));
    case 'postcard_destination_andong':
      return ctx.unlockedPostcardIds.some((id) => id.startsWith('andong_'));
    case 'postcard_destination_jeju':
      return ctx.unlockedPostcardIds.some((id) => id.startsWith('jeju_'));
    case 'night_first_ink':
      return ctx.nightInkCount >= 1;
    case 'night_quiet_slumber':
      return ctx.nightSlumberCount >= 1;
    case 'return_after_absence_1d':
      return ctx.unhurriedReturnSeen;
  }
}

/**
 * 12종 한지 먹빛 낙관 해금 판정(100% 순수 · 단조 증가 Zero-Decay).
 * - 이미 해금된 낙관은 공백 기간·시계 역행·빈 시그널에도 절대 잠기지 않는다.
 */
export function evaluateInkSealUnlocks(
  prevState: InkSealState,
  signals: InkSealUnlockSignals,
  nowMs: number,
): EvaluateInkSealsResult {
  const existingUnlockedCount = Object.keys(prevState.unlockedAtById).length;
  if (!isSafeSealEpochMs(nowMs)) {
    return {
      nextState: prevState,
      newlyUnlockedIds: [],
      unlockedCount: existingUnlockedCount,
      totalCount: 12,
    };
  }

  // 단조 합집합: 경험한 날씨, 마루 방문, 밤 기록/휴식, 1일 이상 공백 귀환
  const mergedWeathers = [...prevState.experiencedWeathers];
  if (signals.experiencedWeathers) {
    for (const w of signals.experiencedWeathers) {
      if (isManualWeatherMood(w) && !mergedWeathers.includes(w)) {
        mergedWeathers.push(w);
      }
    }
  }

  const maruVisited = prevState.maruVisited || signals.maruVisited === true;
  const nightInkCount = Math.max(prevState.nightInkCount, safeNonNegCount(signals.nightInkCount));
  const nightSlumberCount = Math.max(prevState.nightSlumberCount, safeNonNegCount(signals.nightSlumberCount));
  const absenceDays =
    typeof signals.absenceDays === 'number' && Number.isFinite(signals.absenceDays)
      ? Math.max(0, Math.floor(signals.absenceDays))
      : 0;
  const unhurriedReturnSeen = prevState.unhurriedReturnSeen || absenceDays >= 1;

  const totalRefreshments = safeNonNegCount(signals.totalRefreshments);
  const metMungsilFriendCount = safeNonNegCount(signals.metMungsilFriendCount);
  const unlockedPostcardIds: readonly OutingPostcardId[] = Array.isArray(signals.unlockedPostcardIds)
    ? signals.unlockedPostcardIds.filter((id): id is OutingPostcardId => isOutingPostcardId(id))
    : [];

  let maxExistingTs = 0;
  for (const ts of Object.values(prevState.unlockedAtById)) {
    if (isSafeSealEpochMs(ts) && ts > maxExistingTs) {
      maxExistingTs = ts;
    }
  }
  const monotonicNowMs = Math.max(Math.floor(nowMs), maxExistingTs);

  const nextUnlocked: Partial<Record<InkSealId, number>> = { ...prevState.unlockedAtById };
  const newlyUnlockedIds: InkSealId[] = [];

  for (const spec of INK_SEALS_LIST) {
    if (nextUnlocked[spec.id] !== undefined) continue;
    if (
      isConditionMet(spec.unlockConditionType, {
        maruVisited,
        experiencedWeathers: mergedWeathers,
        totalRefreshments,
        metMungsilFriendCount,
        unlockedPostcardIds,
        nightInkCount,
        nightSlumberCount,
        unhurriedReturnSeen,
      })
    ) {
      nextUnlocked[spec.id] = monotonicNowMs;
      newlyUnlockedIds.push(spec.id);
    }
  }

  const changed =
    newlyUnlockedIds.length > 0 ||
    mergedWeathers.length !== prevState.experiencedWeathers.length ||
    maruVisited !== prevState.maruVisited ||
    nightInkCount !== prevState.nightInkCount ||
    nightSlumberCount !== prevState.nightSlumberCount ||
    unhurriedReturnSeen !== prevState.unhurriedReturnSeen;

  if (!changed) {
    return {
      nextState: prevState,
      newlyUnlockedIds: [],
      unlockedCount: existingUnlockedCount,
      totalCount: 12,
    };
  }

  const nextPendingNotices = [...prevState.pendingNoticeSealIds];
  for (const id of newlyUnlockedIds) {
    if (!nextPendingNotices.includes(id)) {
      nextPendingNotices.push(id);
    }
  }
  const lastUnlockedSealId: InkSealId | null = nextPendingNotices[0] ?? prevState.lastUnlockedSealId;

  const nextState: InkSealState = {
    ...prevState,
    unlockedAtById: nextUnlocked,
    experiencedWeathers: mergedWeathers,
    nightInkCount,
    nightSlumberCount,
    unhurriedReturnSeen,
    maruVisited,
    pendingNoticeSealIds: nextPendingNotices,
    lastUnlockedSealId,
  };

  return {
    nextState,
    newlyUnlockedIds,
    unlockedCount: Object.keys(nextUnlocked).length,
    totalCount: 12,
  };
}

/** 엽서 모서리 낙관 찍기(Fail-Closed: 미해금/미지 도장 & 미소유/외출중-미소유 엽서 즉시 차단) */
export function stampPostcardCorner(input: StampPostcardCornerInput): StampPostcardCornerResult {
  const { sealState, archive, activeOuting = null, postcardId, sealId, corner, nowMs } = input;

  if (!isInkSealId(sealId) || sealState.unlockedAtById[sealId] === undefined) {
    return { ok: false, reason: 'seal_not_unlocked', nextState: sealState };
  }

  if (!isOutingPostcardId(postcardId)) {
    return { ok: false, reason: 'postcard_not_unlocked', nextState: sealState };
  }

  const isOwned = (archive.postcardIds as readonly string[]).includes(postcardId);
  const outingStatus = getOutingStatus(activeOuting, nowMs);
  const isTravelingUnowned = outingStatus.phase === 'traveling' && !isOwned;
  if (!isOwned || isTravelingUnowned) {
    return { ok: false, reason: 'postcard_not_unlocked', nextState: sealState };
  }

  if (!isSafeSealEpochMs(nowMs)) {
    return { ok: false, reason: 'invalid_timestamp', nextState: sealState };
  }

  const resolvedCorner = resolveSafeSealCorner(corner);
  const stamp: PostcardCornerStamp = {
    sealId,
    corner: resolvedCorner.corner,
    stampedAtMs: Math.floor(nowMs),
  };

  const nextState: InkSealState = {
    ...sealState,
    postcardStamps: {
      ...sealState.postcardStamps,
      [postcardId]: stamp,
    },
  };

  return {
    ok: true,
    nextState,
    stamp,
    cornerFallbackApplied: resolvedCorner.fallbackApplied,
  };
}

/** 엽서 모서리에 찍힌 낙관을 부드럽게 제거해 원본 엽서 상태로 되돌린다 */
export function clearPostcardStamp(
  sealState: InkSealState,
  postcardId: OutingPostcardId | string,
): InkSealState {
  if (!isOutingPostcardId(postcardId) || sealState.postcardStamps[postcardId] === undefined) {
    return sealState;
  }
  const nextStamps: Partial<Record<OutingPostcardId, PostcardCornerStamp>> = {
    ...sealState.postcardStamps,
  };
  delete nextStamps[postcardId];
  return {
    ...sealState,
    postcardStamps: nextStamps,
  };
}

export function getUnlockedInkSealList(state: InkSealState): readonly InkSealSpec[] {
  return INK_SEALS_LIST.filter((spec) => state.unlockedAtById[spec.id] !== undefined);
}

export function getInkSealTitle(spec: InkSealSpec, locale: Locale): string {
  return locale === 'en' ? spec.enTitle : spec.koTitle;
}

export function getInkSealNote(spec: InkSealSpec, locale: Locale): string {
  return locale === 'en' ? spec.enNote : spec.koNote;
}

export function getInkSealHint(spec: InkSealSpec, locale: Locale): string {
  return locale === 'en' ? spec.enHint : spec.koHint;
}

export function getInkSealCategoryLabel(category: InkSealCategoryId, locale: Locale): string {
  return locale === 'en' ? INK_SEAL_CATEGORY_META[category].en : INK_SEAL_CATEGORY_META[category].ko;
}

export function getSealCornerLabel(corner: SealCornerPosition, locale: Locale): string {
  return locale === 'en' ? CORNER_LABELS[corner].en : CORNER_LABELS[corner].ko;
}

/** 엽서 ID에 찍힌 유효한(해금 검증 통과) 낙관 메타데이터를 KO/EN 공유·접근성 규격으로 해석한다 */
export function resolveAppliedPostcardSeal(
  sealState: InkSealState | undefined,
  postcardId: string,
  locale: Locale,
): { readonly appliedSeal: AppliedPostcardSeal; readonly altFragment: string } | null {
  if (!sealState || !isOutingPostcardId(postcardId)) return null;
  const stamp = sealState.postcardStamps[postcardId];
  if (!stamp || !isInkSealId(stamp.sealId)) return null;
  if (sealState.unlockedAtById[stamp.sealId] === undefined) return null;

  const spec = INK_SEALS_CATALOG[stamp.sealId];
  const title = getInkSealTitle(spec, locale);
  const corner = resolveSafeSealCorner(stamp.corner).corner;
  const copy = locale === 'en' ? rawInkSeals.shareCopy.en : rawInkSeals.shareCopy.ko;
  const stampLine = copy.stampLineTemplate
    .replace('{glyph}', spec.glyph)
    .replace('{title}', title);
  const altFragment = copy.altSealTemplate
    .replace('{corner}', getSealCornerLabel(corner, locale))
    .replace('{glyph}', spec.glyph)
    .replace('{title}', title);

  return {
    appliedSeal: {
      sealId: spec.id,
      glyph: spec.glyph,
      title,
      pigmentHex: STAMP_VERMILION_HEX,
      corner,
      stampLine,
    },
    altFragment,
  };
}
