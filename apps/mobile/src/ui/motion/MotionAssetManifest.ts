// Mongmangi v4 Phase A — Stage-Ready Motion Asset Manifest (Zero-Coupling Hero Proof Adapter Contract).
// - Defines the 5 core Mongmangi diorama stages while keeping ALL stages locked to lossless 'static-art'
//   ('pending-hero-proof-approval') until Mungsildan-Lead Blender 3D / Rive / Lottie Hero Proof 4종 passes owner review.
// - Zero low-quality placeholder images, zero packages/core dependency, 100% offline deterministic.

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

/** Maximum calm micro-breath frequency (Hz) for future layered diorama ambient motion (<= 0.45Hz). */
export const DIORAMA_MAX_BREATH_HZ = 0.45 as const;
export const DIORAMA_DEFAULT_BREATH_HZ = 0.38 as const;

export interface FutureMotionSlotContract {
  readonly lottieAssetPath: string | null;
  readonly riveStateMachine: string | null;
  readonly layeredParallaxDepths: readonly number[];
}

export interface MotionStageSlotSpec {
  readonly stageId: DioramaStageId;
  readonly approvalStatus: HeroProofApprovalStatus;
  readonly defaultKind: 'static-art';
  readonly activeKind: MotionSlotKind;
  readonly featureFlagKey: string;
  readonly staticAssetId: string;
  readonly maxBreathHz: number;
  readonly futureSlotContract: FutureMotionSlotContract;
}

export const MOTION_ASSET_MANIFEST: Readonly<Record<DioramaStageId, MotionStageSlotSpec>> = {
  'maru-day': {
    stageId: 'maru-day',
    approvalStatus: 'pending-hero-proof-approval',
    defaultKind: 'static-art',
    activeKind: 'static-art',
    featureFlagKey: 'v4.diorama.maruDay',
    staticAssetId: 'phase1:maru_friends',
    maxBreathHz: DIORAMA_DEFAULT_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.12, 0.24],
    },
  },
  'maru-rain': {
    stageId: 'maru-rain',
    approvalStatus: 'pending-hero-proof-approval',
    defaultKind: 'static-art',
    activeKind: 'static-art',
    featureFlagKey: 'v4.diorama.maruRain',
    staticAssetId: 'phase1:maru_friends',
    maxBreathHz: DIORAMA_DEFAULT_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.14, 0.28],
    },
  },
  'maru-night': {
    stageId: 'maru-night',
    approvalStatus: 'pending-hero-proof-approval',
    defaultKind: 'static-art',
    activeKind: 'static-art',
    featureFlagKey: 'v4.diorama.maruNight',
    staticAssetId: 'phase2:night_slumber',
    maxBreathHz: DIORAMA_DEFAULT_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.1, 0.2],
    },
  },
  'bojagi-outing': {
    stageId: 'bojagi-outing',
    approvalStatus: 'pending-hero-proof-approval',
    defaultKind: 'static-art',
    activeKind: 'static-art',
    featureFlagKey: 'v4.diorama.bojagiOuting',
    staticAssetId: 'phase1:maru_bojagi',
    maxBreathHz: DIORAMA_DEFAULT_BREATH_HZ,
    futureSlotContract: {
      lottieAssetPath: null,
      riveStateMachine: null,
      layeredParallaxDepths: [0, 0.12, 0.24],
    },
  },
  'inkstone-ritual': {
    stageId: 'inkstone-ritual',
    approvalStatus: 'pending-hero-proof-approval',
    defaultKind: 'static-art',
    activeKind: 'static-art',
    featureFlagKey: 'v4.diorama.inkstoneRitual',
    staticAssetId: 'phase2:night_ritual',
    maxBreathHz: DIORAMA_DEFAULT_BREATH_HZ,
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
  const base = isDioramaStageId(stageId) ? MOTION_ASSET_MANIFEST[stageId] : MOTION_ASSET_MANIFEST['maru-day'];
  const merged: MotionStageSlotSpec = override ? { ...base, ...override } : base;
  const rawHz =
    typeof merged.maxBreathHz === 'number' && Number.isFinite(merged.maxBreathHz) && merged.maxBreathHz > 0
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
