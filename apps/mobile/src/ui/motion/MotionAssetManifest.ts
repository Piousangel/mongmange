// Mongmangi v4.1 Stage 1B — Phase B 14-WebP Production Diorama Motion Asset Manifest.
// - Activates all 6 core Mongmangi diorama stages (including 3-TOD morning/sunset/night) in 'phase-b-full-pack' mode.
// - Per-stage native sourceDimensions (1080x1920 9:16 for maru/bojagi, 780x1688 for pixel-calibrated inkstone ritual).
// - Preserves fail-closed 'pending-hero-proof-approval' guard inside resolveMotionStageSlot() and <= 0.35Hz calm breath.
// - Zero packages/core dependency, zero raw colors/durations, 100% offline deterministic.

export const DIORAMA_STAGE_IDS = [
  'maru-day',
  'maru-sunset',
  'maru-rain',
  'maru-night',
  'bojagi-outing',
  'inkstone-ritual',
] as const;

export type DioramaStageId = (typeof DIORAMA_STAGE_IDS)[number];

export type MotionSlotKind = 'static-art' | 'lottie' | 'rive' | 'layered-diorama';

export type HeroProofApprovalStatus = 'pending-hero-proof-approval' | 'approved';

export type DioramaAssetPackTier = 'r4-wool-felt-floor' | 'phase-b-full-pack';

export interface DioramaFocalPoint {
  readonly x: number;
  readonly y: number;
}

export interface DioramaAssetDimensions {
  readonly width: number;
  readonly height: number;
}

/** Maximum calm micro-breath frequency (Hz) allowed across all diorama stages (<= 0.45Hz). */
export const DIORAMA_MAX_BREATH_HZ = 0.45 as const;
/** v4.1 wool-felt calm organic breathing target (<= 0.35Hz). */
export const DIORAMA_R4_BREATH_HZ = 0.35 as const;
export const DIORAMA_DEFAULT_BREATH_HZ = DIORAMA_R4_BREATH_HZ;

export interface FutureMotionSlotContract {
  readonly lottieAssetPath: string | null;
  readonly riveStateMachine: string | null;
  readonly layeredParallaxDepths: readonly number[];
}

export interface MotionStageSlotSpec {
  readonly stageId: DioramaStageId;
  readonly approvalStatus: HeroProofApprovalStatus;
  readonly assetPackTier: DioramaAssetPackTier;
  readonly defaultKind: 'static-art';
  readonly activeKind: MotionSlotKind;
  readonly featureFlagKey: string;
  readonly staticAssetId: string;
  readonly phaseBAssetSlot: string;
  readonly sourceDimensions: DioramaAssetDimensions;
  readonly focalPoint: DioramaFocalPoint;
  readonly maxBreathHz: number;
  readonly futureSlotContract: FutureMotionSlotContract;
}

/**
 * Single-manifest Phase B 14-WebP production pack registry (3.00 MB total).
 * Covers 3-TOD hanok attic maru (9:16), 3 walnut/crimson wax seals (1:1), 5 Art-Lock attic portraits (1:1),
 * and 3 Bojagi stop-motion travel postcards (9:16).
 */
export const PHASE_B_SWAP_MANIFEST = {
  atticByTime: {
    morning: 'phase-b:maru_morning_9x16',
    sunset: 'phase-b:maru_sunset_9x16',
    night: 'phase-b:maru_night_9x16',
  },
  sealCraft: {
    mongmangi: 'phase-b:seal_01_mongmangi_walnut_wax',
    tangerine: 'phase-b:seal_02_tangerine_crimson_wax',
    lantern_moon: 'phase-b:seal_03_lantern_moon_wax',
  },
  friendPortraits: {
    mongmang: 'phase-b:friends/01_kongsut_mongmangi',
    poksom: 'phase-b:friends/02_poksom',
    jolgu: 'phase-b:friends/03_jolgu',
    ppogwin: 'phase-b:friends/04_ppogwin',
    dotolryeong: 'phase-b:friends/05_dotolryeong',
  },
  bojagiPostcards: {
    gyeongju: 'phase-b:postcards/postcard_gyeongju_9x16',
    andong: 'phase-b:postcards/postcard_andong_9x16',
    jeju: 'phase-b:postcards/postcard_jeju_9x16',
  },
} as const;

const PORTRAIT_9X16: DioramaAssetDimensions = { width: 1080, height: 1920 };
const INKSTONE_CALIBRATED_DIMS: DioramaAssetDimensions = { width: 780, height: 1688 };
const CENTER_FOCAL: DioramaFocalPoint = { x: 0.5, y: 0.5 };

export const MOTION_ASSET_MANIFEST: Readonly<Record<DioramaStageId, MotionStageSlotSpec>> = {
  'maru-day': {
    stageId: 'maru-day',
    approvalStatus: 'approved',
    assetPackTier: 'phase-b-full-pack',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.maruDay',
    staticAssetId: 'phase-b:maru_morning_9x16',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.atticByTime.morning,
    sourceDimensions: PORTRAIT_9X16,
    focalPoint: CENTER_FOCAL,
    maxBreathHz: DIORAMA_R4_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.5],
    },
  },
  'maru-sunset': {
    stageId: 'maru-sunset',
    approvalStatus: 'approved',
    assetPackTier: 'phase-b-full-pack',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.maruSunset',
    staticAssetId: 'phase-b:maru_sunset_9x16',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.atticByTime.sunset,
    sourceDimensions: PORTRAIT_9X16,
    focalPoint: CENTER_FOCAL,
    maxBreathHz: DIORAMA_R4_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.5],
    },
  },
  'maru-rain': {
    stageId: 'maru-rain',
    approvalStatus: 'approved',
    assetPackTier: 'phase-b-full-pack',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.maruRain',
    staticAssetId: 'phase-b:maru_morning_9x16',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.atticByTime.morning,
    sourceDimensions: PORTRAIT_9X16,
    focalPoint: CENTER_FOCAL,
    maxBreathHz: DIORAMA_R4_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.5],
    },
  },
  'maru-night': {
    stageId: 'maru-night',
    approvalStatus: 'approved',
    assetPackTier: 'phase-b-full-pack',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.maruNight',
    staticAssetId: 'phase-b:maru_night_9x16',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.atticByTime.night,
    sourceDimensions: PORTRAIT_9X16,
    focalPoint: CENTER_FOCAL,
    maxBreathHz: 0.3,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.5],
    },
  },
  'bojagi-outing': {
    stageId: 'bojagi-outing',
    approvalStatus: 'approved',
    assetPackTier: 'phase-b-full-pack',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.bojagiOuting',
    staticAssetId: 'phase-b:maru_morning_9x16',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.bojagiPostcards.gyeongju,
    sourceDimensions: PORTRAIT_9X16,
    focalPoint: CENTER_FOCAL,
    maxBreathHz: DIORAMA_R4_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.5],
    },
  },
  'inkstone-ritual': {
    stageId: 'inkstone-ritual',
    approvalStatus: 'approved',
    assetPackTier: 'phase-b-full-pack',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.inkstoneRitual',
    staticAssetId: 'phase2:night_ritual',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.atticByTime.night,
    sourceDimensions: INKSTONE_CALIBRATED_DIMS,
    focalPoint: CENTER_FOCAL,
    maxBreathHz: 0.28,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.08, 0.18],
    },
  },
};

export interface ResolvedMotionStageSlot {
  readonly spec: MotionStageSlotSpec;
  readonly resolvedKind: MotionSlotKind;
  readonly effectiveBreathHz: number;
}

const hasOwn = (obj: object, key: string): boolean => Object.prototype.hasOwnProperty.call(obj, key);

export function isDioramaStageId(v: unknown): v is DioramaStageId {
  return typeof v === 'string' && hasOwn(MOTION_ASSET_MANIFEST, v);
}

/**
 * Resolves the active stage slot fail-closed:
 * - While approvalStatus === 'pending-hero-proof-approval', always forces lossless 'static-art'.
 * - Clamps ambient breath frequency strictly to <= 0.45Hz.
 */
export function resolveMotionStageSlot(
  stageId: DioramaStageId,
  override?: Partial<MotionStageSlotSpec>,
): ResolvedMotionStageSlot {
  const base = isDioramaStageId(stageId)
    ? MOTION_ASSET_MANIFEST[stageId]
    : MOTION_ASSET_MANIFEST['maru-day'];
  const merged: MotionStageSlotSpec = override ? { ...base, ...override } : base;
  const rawHz =
    typeof merged.maxBreathHz === 'number' &&
    Number.isFinite(merged.maxBreathHz) &&
    merged.maxBreathHz > 0
      ? merged.maxBreathHz
      : DIORAMA_DEFAULT_BREATH_HZ;
  const effectiveBreathHz = Math.min(DIORAMA_MAX_BREATH_HZ, rawHz);

  const resolvedKind: MotionSlotKind =
    merged.approvalStatus === 'approved' ? merged.activeKind : merged.defaultKind;

  return {
    spec: merged,
    resolvedKind,
    effectiveBreathHz,
  };
}
