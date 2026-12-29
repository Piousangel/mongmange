// Phase 1 3시간 보자기 외출 & 수채 엽서/기념품 귀환 엔진.
// - R11 무추적: GPS/위치 권한 0% (한국 3대 명소는 가상 보자기 여행).
// - 재촉 알림 0건, 3시간(10_800_000 ms) 후 귀환 수령은 100% 멱등(중복 수령 차단).
import rawContent from './raisingContent.data.json';
import type { MungsilVisitorId, RefreshmentId } from './mungsilCast';
import { isValidEpochMs } from './refreshments';

export const OUTING_DURATION_MS = 3 * 60 * 60 * 1000; // 10_800_000 ms

export const OUTING_DESTINATION_IDS = ['gyeongju', 'andong', 'jeju'] as const;
export type OutingDestinationId = (typeof OUTING_DESTINATION_IDS)[number];

export const BOJAGI_PROP_IDS = ['hanji_lantern', 'bamboo_brush', 'camellia_ribbon', 'river_compass'] as const;
export type BojagiPropId = (typeof BOJAGI_PROP_IDS)[number];

export type OutingPostcardId =
  | 'gyeongju_pc_1'
  | 'gyeongju_pc_2'
  | 'andong_pc_1'
  | 'andong_pc_2'
  | 'jeju_pc_1'
  | 'jeju_pc_2';

export type OutingSouvenirId =
  | 'souvenir_gyeongju_paperweight'
  | 'souvenir_andong_lantern'
  | 'souvenir_jeju_coaster';

export interface BojagiPropSpec {
  readonly id: BojagiPropId;
  readonly name: string;
  readonly note: string;
  readonly destinationAffinity: Readonly<Partial<Record<OutingDestinationId, number>>>;
}

export interface OutingSouvenirSpec {
  readonly id: OutingSouvenirId;
  readonly name: string;
  readonly loreLine: string;
  readonly destinationId: OutingDestinationId;
}

export interface OutingPostcardSpec {
  readonly id: OutingPostcardId;
  readonly destinationId: OutingDestinationId;
  readonly title: string;
  readonly lines: readonly [string, string];
  readonly aspectRatio: '9:16';
  readonly artStyle: 'watercolor_hanji';
  readonly paletteHex: readonly [string, string, string];
}

export interface OutingDestinationSpec {
  readonly id: OutingDestinationId;
  readonly name: string;
  readonly region: string;
  readonly durationMs: 10_800_000;
  readonly companionPool: readonly [MungsilVisitorId, MungsilVisitorId];
  readonly souvenir: OutingSouvenirSpec;
  readonly postcards: readonly [OutingPostcardSpec, OutingPostcardSpec];
}

interface RawDestination {
  readonly name: string;
  readonly region: string;
  readonly souvenir: {
    readonly id: OutingSouvenirId;
    readonly name: string;
    readonly loreLine: string;
  };
  readonly postcards: readonly [
    { readonly id: OutingPostcardId; readonly title: string; readonly lines: readonly [string, string] },
    { readonly id: OutingPostcardId; readonly title: string; readonly lines: readonly [string, string] },
  ];
}

const RAW_PROPS = rawContent.bojagiProps as Readonly<Record<BojagiPropId, { readonly name: string; readonly note: string }>>;
const RAW_DESTS = rawContent.outing.destinations as unknown as Readonly<Record<OutingDestinationId, RawDestination>>;

export const BOJAGI_PROPS: Readonly<Record<BojagiPropId, BojagiPropSpec>> = {
  hanji_lantern: {
    id: 'hanji_lantern',
    ...RAW_PROPS.hanji_lantern,
    destinationAffinity: { gyeongju: 3, andong: 1 },
  },
  bamboo_brush: {
    id: 'bamboo_brush',
    ...RAW_PROPS.bamboo_brush,
    destinationAffinity: { andong: 3, gyeongju: 1 },
  },
  camellia_ribbon: {
    id: 'camellia_ribbon',
    ...RAW_PROPS.camellia_ribbon,
    destinationAffinity: { jeju: 3, gyeongju: 1 },
  },
  river_compass: {
    id: 'river_compass',
    ...RAW_PROPS.river_compass,
    destinationAffinity: { andong: 3, jeju: 1 },
  },
};

export const BOJAGI_PROP_LIST: readonly BojagiPropSpec[] = BOJAGI_PROP_IDS.map((id) => BOJAGI_PROPS[id]);

const SNACK_DESTINATION_AFFINITY: Readonly<Record<RefreshmentId, Readonly<Partial<Record<OutingDestinationId, number>>>>> = {
  yuja_tea: { jeju: 2, andong: 1 },
  yakgwa: { andong: 2, gyeongju: 1 },
  gotgam: { gyeongju: 2, andong: 1 },
  warm_rice_cake: { gyeongju: 2, jeju: 1 },
};

const DESTINATION_PALETTES: Readonly<
  Record<OutingDestinationId, readonly [readonly [string, string, string], readonly [string, string, string]]>
> = {
  gyeongju: [
    ['#1A2332', '#3E4F69', '#D7B284'],
    ['#263445', '#4E6E64', '#F6F1E7'],
  ],
  andong: [
    ['#4E6E64', '#87A39A', '#F6F1E7'],
    ['#3E4F69', '#6E4B2E', '#EFE6D8'],
  ],
  jeju: [
    ['#BC5C43', '#4E6E64', '#F6F1E7'],
    ['#B7834A', '#476152', '#F5EFE4'],
  ],
};

function buildDestinationSpec(
  id: OutingDestinationId,
  companionPool: readonly [MungsilVisitorId, MungsilVisitorId],
): OutingDestinationSpec {
  const raw = RAW_DESTS[id];
  const palettes = DESTINATION_PALETTES[id];
  return {
    id,
    name: raw.name,
    region: raw.region,
    durationMs: 10_800_000,
    companionPool,
    souvenir: {
      id: raw.souvenir.id,
      name: raw.souvenir.name,
      loreLine: raw.souvenir.loreLine,
      destinationId: id,
    },
    postcards: [
      {
        id: raw.postcards[0].id,
        destinationId: id,
        title: raw.postcards[0].title,
        lines: raw.postcards[0].lines,
        aspectRatio: '9:16',
        artStyle: 'watercolor_hanji',
        paletteHex: palettes[0],
      },
      {
        id: raw.postcards[1].id,
        destinationId: id,
        title: raw.postcards[1].title,
        lines: raw.postcards[1].lines,
        aspectRatio: '9:16',
        artStyle: 'watercolor_hanji',
        paletteHex: palettes[1],
      },
    ],
  };
}

export const OUTING_DESTINATIONS: Readonly<Record<OutingDestinationId, OutingDestinationSpec>> = {
  gyeongju: buildDestinationSpec('gyeongju', ['poksom', 'dotolryeong']),
  andong: buildDestinationSpec('andong', ['ppogwin', 'jolgu']),
  jeju: buildDestinationSpec('jeju', ['poksom', 'ppogwin']),
};

export const OUTING_DESTINATION_LIST: readonly OutingDestinationSpec[] = OUTING_DESTINATION_IDS.map(
  (id) => OUTING_DESTINATIONS[id],
);

export const ALL_OUTING_POSTCARDS: readonly OutingPostcardSpec[] = OUTING_DESTINATION_LIST.flatMap((d) => d.postcards);

export function isOutingDestinationId(id: string): id is OutingDestinationId {
  return (OUTING_DESTINATION_IDS as readonly string[]).includes(id);
}

export function isBojagiPropId(id: string): id is BojagiPropId {
  return (BOJAGI_PROP_IDS as readonly string[]).includes(id);
}

export interface PackedBojagi {
  readonly snackId: RefreshmentId;
  readonly propId: BojagiPropId;
  readonly destinationId: OutingDestinationId;
  readonly destinationScores: Readonly<Record<OutingDestinationId, number>>;
}

/** 간식 1 + 소품 1 조합으로 Phase 1 3대 한국 명소 친화도를 계산해 보자기를 꾸린다 */
export function packBojagi(snackId: RefreshmentId, propId: BojagiPropId): PackedBojagi {
  const snackAff = SNACK_DESTINATION_AFFINITY[snackId] ?? {};
  const propAff = BOJAGI_PROPS[propId]?.destinationAffinity ?? {};
  const scores: Record<OutingDestinationId, number> = {
    gyeongju: (snackAff.gyeongju ?? 0) + (propAff.gyeongju ?? 0),
    andong: (snackAff.andong ?? 0) + (propAff.andong ?? 0),
    jeju: (snackAff.jeju ?? 0) + (propAff.jeju ?? 0),
  };
  let best: OutingDestinationId = OUTING_DESTINATION_IDS[0];
  let bestScore = -1;
  for (const id of OUTING_DESTINATION_IDS) {
    if (scores[id] > bestScore) {
      best = id;
      bestScore = scores[id];
    }
  }
  return {
    snackId,
    propId,
    destinationId: best,
    destinationScores: scores,
  };
}

export interface ActiveOuting {
  readonly outingId: string;
  readonly destinationId: OutingDestinationId;
  readonly packed: PackedBojagi;
  readonly companionId: MungsilVisitorId;
  readonly departedAtMs: number;
  readonly returnAtMs: number;
  readonly claimed: boolean;
}

export interface OutingArchive {
  readonly postcardIds: readonly OutingPostcardId[];
  readonly souvenirIds: readonly OutingSouvenirId[];
  readonly visitedDestinations: readonly OutingDestinationId[];
  readonly companionMeetCounts: Readonly<Record<MungsilVisitorId, number>>;
  readonly completedOutingIds: readonly string[];
}

export function createInitialOutingArchive(): OutingArchive {
  return {
    postcardIds: [],
    souvenirIds: [],
    visitedDestinations: [],
    companionMeetCounts: {
      poksom: 0,
      jolgu: 0,
      ppogwin: 0,
      dotolryeong: 0,
    },
    completedOutingIds: [],
  };
}

/**
 * 보자기 외출 시작(정확히 3시간 뒤 returnAtMs 설정, 동행 친구는 명소 정본 풀에서 결정론적 선정).
 * - 비정상 departedAtMs(NaN/Infinity/<=0) 또는 비유효 destinationOverride 시 에폭 0 폴백 없이 null(fail-closed)을 반환한다.
 */
export function departForOuting(input: {
  readonly packed: PackedBojagi;
  readonly departedAtMs: number;
  readonly outingSequence?: number;
  readonly destinationOverride?: OutingDestinationId;
}): ActiveOuting | null {
  if (!isValidEpochMs(input.departedAtMs)) return null;
  if (input.destinationOverride !== undefined && !isOutingDestinationId(input.destinationOverride)) {
    return null;
  }
  const destinationId = input.destinationOverride ?? input.packed.destinationId;
  if (!isOutingDestinationId(destinationId)) return null;

  const safeNow = Math.floor(input.departedAtMs);
  const spec = OUTING_DESTINATIONS[destinationId];
  const seq =
    typeof input.outingSequence === 'number' && Number.isFinite(input.outingSequence) && input.outingSequence >= 0
      ? Math.floor(input.outingSequence)
      : 0;
  const companionId = spec.companionPool[seq % spec.companionPool.length]!;
  return {
    outingId: `outing_${destinationId}_${safeNow}_${seq}`,
    destinationId,
    packed: input.packed,
    companionId,
    departedAtMs: safeNow,
    returnAtMs: safeNow + OUTING_DURATION_MS,
    claimed: false,
  };
}

export type OutingPhase = 'home' | 'traveling' | 'ready_to_claim' | 'claimed';

export interface OutingStatusView {
  readonly phase: OutingPhase;
  readonly destinationId: OutingDestinationId | null;
  readonly destinationName: string | null;
  readonly companionId: MungsilVisitorId | null;
  readonly remainingMs: number;
  readonly progressRatio: number;
  readonly quietMessage: string;
  /** 재촉 푸시 알림 0건 불변식 */
  readonly pushUrgencyAlert: false;
}

export function getOutingStatus(outing: ActiveOuting | null, nowMs: number): OutingStatusView {
  if (!outing) {
    return {
      phase: 'home',
      destinationId: null,
      destinationName: null,
      companionId: null,
      remainingMs: 0,
      progressRatio: 0,
      quietMessage: rawContent.outing.quietHome,
      pushUrgencyAlert: false,
    };
  }

  const spec = OUTING_DESTINATIONS[outing.destinationId];
  if (outing.claimed) {
    return {
      phase: 'claimed',
      destinationId: outing.destinationId,
      destinationName: spec.name,
      companionId: outing.companionId,
      remainingMs: 0,
      progressRatio: 1,
      quietMessage: rawContent.outing.quietClaimed,
      pushUrgencyAlert: false,
    };
  }

  const durationMs = Math.min(OUTING_DURATION_MS, Math.max(0, outing.returnAtMs - outing.departedAtMs));

  if (!isValidEpochMs(nowMs)) {
    return {
      phase: 'traveling',
      destinationId: outing.destinationId,
      destinationName: spec.name,
      companionId: outing.companionId,
      remainingMs: durationMs,
      progressRatio: 0,
      quietMessage: rawContent.outing.quietTraveling,
      pushUrgencyAlert: false,
    };
  }

  // 시계 역행 시에도 remainingMs를 [0, durationMs(<=3h)] 범위로 클램핑한다
  const rawRemainingMs = Math.max(0, outing.returnAtMs - nowMs);
  const remainingMs = Math.min(durationMs, rawRemainingMs);
  const elapsedMs = Math.max(0, Math.min(durationMs, nowMs - outing.departedAtMs));
  const progressRatio = durationMs > 0 ? Math.max(0, Math.min(1, elapsedMs / durationMs)) : 0;

  if (rawRemainingMs > 0) {
    return {
      phase: 'traveling',
      destinationId: outing.destinationId,
      destinationName: spec.name,
      companionId: outing.companionId,
      remainingMs,
      progressRatio,
      quietMessage: rawContent.outing.quietTraveling,
      pushUrgencyAlert: false,
    };
  }

  return {
    phase: 'ready_to_claim',
    destinationId: outing.destinationId,
    destinationName: spec.name,
    companionId: outing.companionId,
    remainingMs: 0,
    progressRatio: 1,
    quietMessage: rawContent.outing.quietReady,
    pushUrgencyAlert: false,
  };
}

export interface OutingReturnReceipt {
  readonly outingId: string;
  readonly destinationId: OutingDestinationId;
  readonly destinationName: string;
  readonly companionId: MungsilVisitorId;
  readonly postcard: OutingPostcardSpec;
  readonly souvenir: OutingSouvenirSpec;
  readonly isNewPostcard: boolean;
  readonly isNewSouvenir: boolean;
}

export type ClaimOutingResult =
  | {
      readonly ok: true;
      readonly nextOuting: ActiveOuting;
      readonly nextArchive: OutingArchive;
      readonly receipt: OutingReturnReceipt;
    }
  | {
      readonly ok: false;
      readonly reason: 'no_outing' | 'still_traveling' | 'already_claimed';
      readonly nextOuting: ActiveOuting | null;
      readonly nextArchive: OutingArchive;
    };

/** 3시간 경과 후 귀환 수령(중복 수령 100% 차단 · 비정상 시각 fail-closed · 9:16 엽서/기념품/동행 도감 중복 없이 적재) */
export function claimOutingReturn(input: {
  readonly outing: ActiveOuting | null;
  readonly archive: OutingArchive;
  readonly nowMs: number;
  readonly outingSequence?: number;
}): ClaimOutingResult {
  const { outing, archive, nowMs } = input;
  if (!outing) {
    return { ok: false, reason: 'no_outing', nextOuting: null, nextArchive: archive };
  }
  if (outing.claimed || archive.completedOutingIds.includes(outing.outingId)) {
    return { ok: false, reason: 'already_claimed', nextOuting: outing, nextArchive: archive };
  }
  if (
    !isValidEpochMs(nowMs) ||
    !isValidEpochMs(outing.departedAtMs) ||
    outing.returnAtMs < outing.departedAtMs + OUTING_DURATION_MS ||
    nowMs < outing.returnAtMs
  ) {
    return { ok: false, reason: 'still_traveling', nextOuting: outing, nextArchive: archive };
  }

  const spec = OUTING_DESTINATIONS[outing.destinationId];
  const uncollectedPostcard = spec.postcards.find((pc) => !archive.postcardIds.includes(pc.id));
  const cycleSeed =
    typeof input.outingSequence === 'number' && Number.isFinite(input.outingSequence) && input.outingSequence >= 0
      ? Math.floor(input.outingSequence)
      : archive.completedOutingIds.length;
  const postcard = uncollectedPostcard ?? spec.postcards[cycleSeed % spec.postcards.length]!;

  const isNewPostcard = !archive.postcardIds.includes(postcard.id);
  const isNewSouvenir = !archive.souvenirIds.includes(spec.souvenir.id);

  const nextArchive: OutingArchive = {
    postcardIds: isNewPostcard ? [...archive.postcardIds, postcard.id] : archive.postcardIds,
    souvenirIds: isNewSouvenir ? [...archive.souvenirIds, spec.souvenir.id] : archive.souvenirIds,
    visitedDestinations: archive.visitedDestinations.includes(outing.destinationId)
      ? archive.visitedDestinations
      : [...archive.visitedDestinations, outing.destinationId],
    companionMeetCounts: {
      ...archive.companionMeetCounts,
      [outing.companionId]: (archive.companionMeetCounts[outing.companionId] ?? 0) + 1,
    },
    completedOutingIds: [...archive.completedOutingIds, outing.outingId],
  };

  const nextOuting: ActiveOuting = {
    ...outing,
    claimed: true,
  };

  return {
    ok: true,
    nextOuting,
    nextArchive,
    receipt: {
      outingId: outing.outingId,
      destinationId: outing.destinationId,
      destinationName: spec.name,
      companionId: outing.companionId,
      postcard,
      souvenir: spec.souvenir,
      isNewPostcard,
      isNewSouvenir,
    },
  };
}
