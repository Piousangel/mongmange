// Mongmangi v4.1 Stage 1A — Real R4 Wool-Felt Diorama Motion Asset Manifest & Phase B Hot-Swap Contract.
// - Activates all 5 core Mongmangi diorama stages into approved 'layered-diorama' real-asset mode (<= 0.35Hz).
// - Preserves fail-closed 'pending-hero-proof-approval' guard inside resolveMotionStageSlot().
// - Declares single-manifest Phase B full-pack slots (3-time hanok attic, walnut+wax seal, 5 friends, 3 bojagi 9:16 postcards)
//   for 1-swap Stage 1B upgrade without touching UI wiring.
// - Zero packages/core dependency, zero raw colors/durations, 100% offline deterministic.

export const DIORAMA_STAGE_IDS = [
  'maru-day',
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

/** Maximum calm micro-breath frequency (Hz) allowed across all diorama stages (<= 0.45Hz). */
export const DIORAMA_MAX_BREATH_HZ = 0.45 as const;
/** v4.1 Stage 1A wool-felt calm organic breathing target (<= 0.35Hz). */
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
  readonly focalPoint: DioramaFocalPoint;
  readonly maxBreathHz: number;
  readonly futureSlotContract: FutureMotionSlotContract;
}

/**
 * Single-manifest Phase B full-pack swap registry.
 * When deliverables/v3-mongmang-app-phase-b-pack/ lands, swapping assets in dioramaR4Assets.ts
 * upgrades every stage, seal vignette, friend portrait, and 9:16 bojagi postcard atomically.
 */
export const PHASE_B_SWAP_MANIFEST = {
  atticByTime: {
    morning: 'phase-b:hanok-attic-morning-9x19',
    sunset: 'phase-b:hanok-attic-sunset-9x19',
    night: 'phase-b:hanok-attic-night-9x19',
  },
  sealCraft: {
    walnutWaxSealSlot: 'phase-b:walnut-carved-red-wax-seal',
    teaTangerineSlot: 'phase-b:tangerine-celadon-soban-macro',
  },
  friendPortraits: {
    mongmang: 'phase-b:portrait-mongmangi',
    poksom: 'phase-b:portrait-poksom',
    jolgu: 'phase-b:portrait-jolgu',
    ppogwin: 'phase-b:portrait-ppogwin',
    dotolryeong: 'phase-b:portrait-dotolryeong',
  },
  bojagiPostcards: {
    gyeongju: 'phase-b:postcard-9x16-gyeongju',
    andong: 'phase-b:postcard-9x16-andong',
    jeju: 'phase-b:postcard-9x16-jeju',
  },
} as const;

export const MOTION_ASSET_MANIFEST: Readonly<Record<DioramaStageId, MotionStageSlotSpec>> = {
  'maru-day': {
    stageId: 'maru-day',
    approvalStatus: 'approved',
    assetPackTier: 'r4-wool-felt-floor',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.maruDay',
    staticAssetId: 'diorama-r4:hanok_attic_hero',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.atticByTime.morning,
    // Measured wool-felt Mongmangi center in 1920x1080 R4 plate (cx=0.392, cy=0.548)
    focalPoint: { x: 0.395, y: 0.5 },
    maxBreathHz: DIORAMA_R4_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.5, 1],
    },
  },
  'maru-rain': {
    stageId: 'maru-rain',
    approvalStatus: 'approved',
    assetPackTier: 'r4-wool-felt-floor',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.maruRain',
    staticAssetId: 'diorama-r4:hanok_attic_hero',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.atticByTime.sunset,
    focalPoint: { x: 0.395, y: 0.5 },
    maxBreathHz: DIORAMA_R4_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.5, 1],
    },
  },
  'maru-night': {
    stageId: 'maru-night',
    approvalStatus: 'approved',
    assetPackTier: 'r4-wool-felt-floor',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.maruNight',
    staticAssetId: 'diorama-r4:hanok_attic_hero',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.atticByTime.night,
    focalPoint: { x: 0.395, y: 0.5 },
    maxBreathHz: 0.3,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.5, 1],
    },
  },
  'bojagi-outing': {
    stageId: 'bojagi-outing',
    approvalStatus: 'approved',
    assetPackTier: 'r4-wool-felt-floor',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.bojagiOuting',
    staticAssetId: 'diorama-r4:macro_mongmangi',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.bojagiPostcards.gyeongju,
    focalPoint: { x: 0.5, y: 0.5 },
    maxBreathHz: DIORAMA_R4_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0.45],
    },
  },
  'inkstone-ritual': {
    stageId: 'inkstone-ritual',
    approvalStatus: 'approved',
    assetPackTier: 'r4-wool-felt-floor',
    defaultKind: 'static-art',
    activeKind: 'layered-diorama',
    featureFlagKey: 'v4.diorama.inkstoneRitual',
    staticAssetId: 'phase2:night_ritual',
    phaseBAssetSlot: PHASE_B_SWAP_MANIFEST.atticByTime.night,
    focalPoint: { x: 0.5, y: 0.5 },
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
