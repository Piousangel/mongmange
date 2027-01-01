// Phase 7 Living Staging & Physics Choreography Pure Engine.
// - 100% pure TypeScript (zero static react-native import, zero network/tracking, zero Math.random).
// - Models every interaction as a 3-stage Disney/Physics arc: Anticipation -> Impact -> Settle.
// - Enforces volume-preserving squash & stretch (scaleX * scaleY ~= 1), bounded particles (<= 6),
//   ring-buffered brush trails (<= 8), rapid-spam cooldown, K3 109 0ms immediate halt,
//   reduceMotion warm-opacity fallback (<= 220ms, zero scale/translate delta), and quietMode mute.
import type { RitualChoreographer, RitualChoreographyId } from './ritualChoreography';

export const LIVING_SPRING_PRESET_IDS = [
  'petSquash',
  'earTailRecoil',
  'inkRipple',
  'bojagiFold',
  'sealStamp',
  'hanjiPageUnfold',
  'twilightBreath',
] as const;
export type LivingSpringPresetId = (typeof LIVING_SPRING_PRESET_IDS)[number];

export const MAX_PET_PARTICLES = 6;
export const MAX_INK_TRAIL_BUFFER = 8;
export const MIN_LIVING_COOLDOWN_MS = 120;
export const REDUCED_MOTION_MAX_OPACITY_MS = 220;
export const PLUSH_FOUR_STAGE_DURATION_MS = 460;
export const MAX_INK_VELOCITY = 2400;

/** MSDS v1.0 Art-Lock scaleX guard: guarantees strictly positive horizontal scale [0.85, 1.15] (zero flip). */
export function assertArtLockScaleXPositive(scaleX: number): number {
  if (!Number.isFinite(scaleX)) return 1;
  return Math.max(0.85, Math.min(1.15, Math.abs(scaleX)));
}
export const MAX_SAFE_LIVING_EPOCH_MS = 8_640_000_000_000_000 - 14 * 3_600_000;

export interface MotionArcStage {
  readonly durationMs: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly translateX: number;
  readonly translateY: number;
  readonly rotateDeg: number;
  readonly opacity: number;
}

export interface ThreeStageMotionArc {
  readonly anticipation: MotionArcStage;
  readonly impact: MotionArcStage;
  readonly settle: MotionArcStage;
}

export interface LivingSpringPresetSpec {
  readonly id: LivingSpringPresetId;
  readonly tension: number;
  readonly friction: number;
  readonly mass: number;
  readonly durationMs: number;
  readonly overshootCap: number;
  readonly scaleDelta: number;
  readonly translateDelta: number;
  readonly opacityDurationMs: number;
  readonly isReducedMotionFallback: boolean;
  readonly arc: ThreeStageMotionArc;
}

const hasOwn = (obj: object, key: string): boolean => Object.prototype.hasOwnProperty.call(obj, key);

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round4(v: number): number {
  return Number(v.toFixed(4));
}

function isSafeEpoch(ms: unknown): ms is number {
  return typeof ms === 'number' && Number.isFinite(ms) && ms >= 0 && ms <= MAX_SAFE_LIVING_EPOCH_MS;
}

/** Deterministic FNV-1a 32-bit string hash for artisan seed stability (zero Math.random) */
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic pseudo-random float in [0, 1) from integer seed */
function seededUnit(seed: number, step: number): number {
  let x = (Math.imul(seed ^ 0x9e3779b9, 2654435761) + Math.imul(step + 1, 2246822519)) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822507) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 3266489917) >>> 0;
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** Volume-preserving squash/stretch pair where scaleX * scaleY === 1 */
function volumePreservingScale(scaleX: number): { readonly scaleX: number; readonly scaleY: number } {
  const safeX = clamp(scaleX, 0.85, 1.18);
  const safeY = 1 / safeX;
  return { scaleX: round4(safeX), scaleY: round4(safeY) };
}

export const LIVING_SPRING_PRESETS: Readonly<Record<LivingSpringPresetId, LivingSpringPresetSpec>> = {
  petSquash: {
    id: 'petSquash',
    tension: 240,
    friction: 14,
    mass: 0.85,
    durationMs: 460,
    overshootCap: 0.08,
    scaleDelta: 0.09,
    translateDelta: 4,
    opacityDurationMs: 200,
    isReducedMotionFallback: false,
    arc: {
      anticipation: { durationMs: 70, scaleX: 0.96, scaleY: 1.0417, translateX: 0, translateY: -2, rotateDeg: 0, opacity: 0.82 },
      impact: { durationMs: 190, scaleX: 1.08, scaleY: 0.9259, translateX: 0, translateY: 3, rotateDeg: 0, opacity: 1 },
      settle: { durationMs: 200, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 0.92 },
    },
  },
  earTailRecoil: {
    id: 'earTailRecoil',
    tension: 165,
    friction: 12,
    mass: 0.85,
    durationMs: 490,
    overshootCap: 0.12,
    scaleDelta: 0.05,
    translateDelta: 6,
    opacityDurationMs: 180,
    isReducedMotionFallback: false,
    arc: {
      anticipation: { durationMs: 48, scaleX: 0.98, scaleY: 1.0204, translateX: -2, translateY: 0, rotateDeg: -4, opacity: 0.75 },
      impact: { durationMs: 192, scaleX: 1.04, scaleY: 0.9615, translateX: 5, translateY: -2, rotateDeg: 10, opacity: 1 },
      settle: { durationMs: 250, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 0 },
    },
  },
  inkRipple: {
    id: 'inkRipple',
    tension: 140,
    friction: 18,
    mass: 1.15,
    durationMs: 680,
    overshootCap: 0.06,
    scaleDelta: 0.34,
    translateDelta: 3,
    opacityDurationMs: 210,
    isReducedMotionFallback: false,
    arc: {
      anticipation: { durationMs: 70, scaleX: 0.82, scaleY: 0.82, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 0.36 },
      impact: { durationMs: 290, scaleX: 1.18, scaleY: 1.14, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 0.44 },
      settle: { durationMs: 320, scaleX: 1.32, scaleY: 1.28, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 0.06 },
    },
  },
  bojagiFold: {
    id: 'bojagiFold',
    tension: 180,
    friction: 16,
    mass: 1.05,
    durationMs: 540,
    overshootCap: 0.07,
    scaleDelta: 0.07,
    translateDelta: 18,
    opacityDurationMs: 200,
    isReducedMotionFallback: false,
    arc: {
      anticipation: { durationMs: 85, scaleX: 1.04, scaleY: 0.9615, translateX: 0, translateY: 2, rotateDeg: 0, opacity: 0.86 },
      impact: { durationMs: 225, scaleX: 0.94, scaleY: 1.0638, translateX: 0, translateY: -6, rotateDeg: 0, opacity: 1 },
      settle: { durationMs: 230, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 0.95 },
    },
  },
  sealStamp: {
    id: 'sealStamp',
    tension: 280,
    friction: 19,
    mass: 0.9,
    durationMs: 460,
    overshootCap: 0.09,
    scaleDelta: 0.08,
    translateDelta: 7,
    opacityDurationMs: 180,
    isReducedMotionFallback: false,
    arc: {
      anticipation: { durationMs: 75, scaleX: 1.06, scaleY: 1.06, translateX: 0, translateY: -7, rotateDeg: -2, opacity: 0.82 },
      impact: { durationMs: 135, scaleX: 1.06, scaleY: 0.9434, translateX: 0, translateY: 1, rotateDeg: 0.6, opacity: 1 },
      settle: { durationMs: 250, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 1 },
    },
  },
  hanjiPageUnfold: {
    id: 'hanjiPageUnfold',
    tension: 155,
    friction: 20,
    mass: 1.1,
    durationMs: 360,
    overshootCap: 0.03,
    scaleDelta: 0.02,
    translateDelta: 12,
    opacityDurationMs: 190,
    isReducedMotionFallback: false,
    arc: {
      anticipation: { durationMs: 45, scaleX: 0.99, scaleY: 0.99, translateX: 0, translateY: 12, rotateDeg: 0, opacity: 0.4 },
      impact: { durationMs: 175, scaleX: 1, scaleY: 1, translateX: 0, translateY: 1, rotateDeg: 0, opacity: 0.96 },
      settle: { durationMs: 140, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 1 },
    },
  },
  twilightBreath: {
    id: 'twilightBreath',
    tension: 95,
    friction: 22,
    mass: 1.4,
    durationMs: 640,
    overshootCap: 0,
    scaleDelta: 0.03,
    translateDelta: 0,
    opacityDurationMs: 210,
    isReducedMotionFallback: false,
    arc: {
      anticipation: { durationMs: 140, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 0.72 },
      impact: { durationMs: 260, scaleX: 1.02, scaleY: 1.02, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 1 },
      settle: { durationMs: 240, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 0.88 },
    },
  },
};

export function isLivingSpringPresetId(v: unknown): v is LivingSpringPresetId {
  return typeof v === 'string' && hasOwn(LIVING_SPRING_PRESETS, v);
}

/** Resolves a spring preset, switching to safe opacity-only warm fade when reduceMotion is true */
export function resolveLivingSpringPreset(
  presetId: unknown,
  reduceMotion: boolean,
): LivingSpringPresetSpec {
  const base = isLivingSpringPresetId(presetId)
    ? LIVING_SPRING_PRESETS[presetId]
    : LIVING_SPRING_PRESETS.petSquash;

  if (!reduceMotion) {
    return base;
  }

  const safeOpacityMs = Math.min(REDUCED_MOTION_MAX_OPACITY_MS, base.opacityDurationMs);
  const stageMs = Math.max(40, Math.floor(safeOpacityMs / 3));
  return {
    ...base,
    overshootCap: 0,
    scaleDelta: 0,
    translateDelta: 0,
    durationMs: safeOpacityMs,
    opacityDurationMs: safeOpacityMs,
    isReducedMotionFallback: true,
    arc: {
      anticipation: { durationMs: stageMs, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 0.76 },
      impact: { durationMs: stageMs, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 1 },
      settle: { durationMs: Math.max(40, safeOpacityMs - stageMs * 2), scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, rotateDeg: 0, opacity: 0.94 },
    },
  };
}

// ---------------------------------------------------------------------------
// 1. Maru Pet Physics (Gaze, Volume-Preserving Squash/Stretch, Ear/Tail Recoil, <=6 Particles)
// ---------------------------------------------------------------------------

export interface PetBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface WarmHanjiParticle {
  readonly id: string;
  readonly dx: number;
  readonly dy: number;
  readonly size: number;
  readonly delayMs: number;
  readonly durationMs: number;
  readonly initialOpacity: number;
  readonly colorHex: string;
}

export interface PetPhysicsResponse {
  readonly gazeX: number;
  readonly gazeY: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly earRecoilDeg: number;
  readonly earDelayMs: number;
  readonly tailRecoilDeg: number;
  readonly tailDelayMs: number;
  readonly warmGlowOpacity: number;
  readonly opacityDurationMs: number;
  readonly isReducedMotionFallback: boolean;
  readonly arc: ThreeStageMotionArc;
  readonly particles: readonly WarmHanjiParticle[];
}

const WARM_PARTICLE_COLORS = ['#E8B978', '#D98E54', '#C65B45', '#F4DFC0', '#E2A86B', '#C97B63'] as const;

export function computePetPhysicsResponse(
  touchX: number,
  touchY: number,
  bounds: PetBounds,
  reduceMotion: boolean,
  seed = 1,
): PetPhysicsResponse {
  const safeW = Number.isFinite(bounds?.width) && bounds.width > 0 ? bounds.width : 1;
  const safeH = Number.isFinite(bounds?.height) && bounds.height > 0 ? bounds.height : 1;
  const safeOriginX = Number.isFinite(bounds?.x) ? bounds.x : 0;
  const safeOriginY = Number.isFinite(bounds?.y) ? bounds.y : 0;

  const centerX = safeOriginX + safeW / 2;
  const centerY = safeOriginY + safeH / 2;

  const rawDx = Number.isFinite(touchX) ? (touchX - centerX) / (safeW / 2) : 0;
  const rawDy = Number.isFinite(touchY) ? (touchY - centerY) / (safeH / 2) : 0;

  const gazeX = round4(clamp(rawDx, -1, 1));
  const gazeY = round4(clamp(rawDy, -1, 1));
  const preset = resolveLivingSpringPreset('petSquash', reduceMotion);

  if (reduceMotion) {
    return {
      gazeX: 0,
      gazeY: 0,
      scaleX: 1,
      scaleY: 1,
      earRecoilDeg: 0,
      earDelayMs: 0,
      tailRecoilDeg: 0,
      tailDelayMs: 0,
      warmGlowOpacity: 0.28,
      opacityDurationMs: preset.opacityDurationMs,
      isReducedMotionFallback: true,
      arc: preset.arc,
      particles: [],
    };
  }

  const radialDist = Math.min(1, Math.hypot(gazeX, gazeY));
  const squashStrength = 0.065 + (1 - radialDist) * 0.035; // center pet feels slightly richer
  const impactScale = volumePreservingScale(1 + squashStrength);
  const anticipationScale = volumePreservingScale(1 - squashStrength * 0.42);

  // Secondary motion: ears counter-tilt quickly, brush-tail follows with soft trailing lag
  const swaySign = gazeX === 0 ? 1 : Math.sign(gazeX);
  const earRecoilDeg = round4(clamp(-swaySign * (4.5 + Math.abs(gazeX) * 5.5), -12, 12));
  const tailRecoilDeg = round4(clamp(swaySign * (6 + Math.abs(gazeX) * 8.5), -16, 16));

  const safeSeed = Number.isFinite(seed) ? Math.floor(seed) : 1;
  const particleBaseSeed =
    safeSeed * 977 + Math.round((gazeX + 1) * 100) * 31 + Math.round((gazeY + 1) * 100) * 17;

  const particles: WarmHanjiParticle[] = [];
  for (let i = 0; i < MAX_PET_PARTICLES; i += 1) {
    const uAngle = seededUnit(particleBaseSeed, i * 3);
    const uDist = seededUnit(particleBaseSeed, i * 3 + 1);
    const uSize = seededUnit(particleBaseSeed, i * 3 + 2);
    const spreadRad = -Math.PI * 0.85 + uAngle * Math.PI * 0.7; // upward fan
    const dist = 24 + uDist * 34;
    particles.push({
      id: `pet-warmth-${safeSeed}-${i}`,
      dx: round4(Math.cos(spreadRad) * dist + gazeX * 8),
      dy: round4(Math.sin(spreadRad) * dist - 10),
      size: round4(4 + uSize * 4),
      delayMs: i * 34,
      durationMs: Math.round(460 + uDist * 220),
      initialOpacity: round4(0.36 + uSize * 0.28),
      colorHex: WARM_PARTICLE_COLORS[i % WARM_PARTICLE_COLORS.length]!,
    });
  }

  return {
    gazeX,
    gazeY,
    scaleX: impactScale.scaleX,
    scaleY: impactScale.scaleY,
    earRecoilDeg,
    earDelayMs: 48,
    tailRecoilDeg,
    tailDelayMs: 88,
    warmGlowOpacity: 0.34,
    opacityDurationMs: preset.opacityDurationMs,
    isReducedMotionFallback: false,
    arc: {
      anticipation: {
        ...preset.arc.anticipation,
        scaleX: anticipationScale.scaleX,
        scaleY: anticipationScale.scaleY,
      },
      impact: {
        ...preset.arc.impact,
        scaleX: impactScale.scaleX,
        scaleY: impactScale.scaleY,
      },
      settle: preset.arc.settle,
    },
    particles,
  };
}

// ---------------------------------------------------------------------------
// 2. Ink Grind & Ring-Buffered Brush Trail Physics (<= 8 afterimages)
// ---------------------------------------------------------------------------

export interface InkTrailAfterimage {
  readonly id: string;
  readonly strokeIndex: number;
  readonly angleDeg: number;
  readonly lengthPx: number;
  readonly opacity: number;
  readonly spreadScale: number;
  readonly createdOrder: number;
}

export interface InkGrindStrokePhysics {
  readonly normalizedVelocity: number;
  readonly strokeIndex: number;
  readonly rippleRadiusPx: number;
  readonly inkOpacity: number;
  readonly opacityDurationMs: number;
  readonly isReducedMotionFallback: boolean;
  readonly arc: ThreeStageMotionArc;
  readonly brushTrails: readonly InkTrailAfterimage[];
}

export function computeInkGrindStrokePhysics(
  velocity: number,
  strokeIndex: number,
  reduceMotion: boolean,
  prevBuffer: readonly InkTrailAfterimage[] = [],
): InkGrindStrokePhysics {
  const safeVelocity = Number.isFinite(velocity) ? clamp(velocity, 0, MAX_INK_VELOCITY) : 240;
  const safeStroke = Number.isFinite(strokeIndex) ? Math.max(0, Math.floor(strokeIndex)) : 0;
  const normalizedVelocity = round4(clamp(safeVelocity / MAX_INK_VELOCITY, 0, 1));
  const preset = resolveLivingSpringPreset('inkRipple', reduceMotion);

  // Deeper ink concentration (농담) as strokes accumulate, strictly bounded [0.14, 0.56]
  const inkOpacity = round4(clamp(0.16 + Math.min(safeStroke, 5) * 0.06 + normalizedVelocity * 0.1, 0.14, 0.56));

  if (reduceMotion) {
    return {
      normalizedVelocity,
      strokeIndex: safeStroke,
      rippleRadiusPx: 0,
      inkOpacity,
      opacityDurationMs: preset.opacityDurationMs,
      isReducedMotionFallback: true,
      arc: preset.arc,
      brushTrails: [],
    };
  }

  const rippleRadiusPx = round4(clamp(28 + normalizedVelocity * 56 + Math.min(safeStroke, 4) * 5, 24, 104));
  const prevSafe = Array.isArray(prevBuffer) ? prevBuffer : [];
  const rawLastOrder = prevSafe.length > 0 ? prevSafe[prevSafe.length - 1]!.createdOrder : 0;
  const nextOrder =
    Number.isFinite(rawLastOrder) && rawLastOrder >= 0
      ? Math.floor(rawLastOrder) + 1
      : prevSafe.length + 1;
  const uAngle = seededUnit(safeStroke * 131 + nextOrder * 37, 0);
  const angleDeg = round4(-42 + uAngle * 84);
  const lengthPx = round4(26 + normalizedVelocity * 38);

  const nextTrail: InkTrailAfterimage = {
    id: `ink-trail-${safeStroke}-${nextOrder}`,
    strokeIndex: safeStroke,
    angleDeg,
    lengthPx,
    opacity: round4(clamp(inkOpacity * 0.85, 0.12, 0.48)),
    spreadScale: round4(1 + normalizedVelocity * 0.24),
    createdOrder: nextOrder,
  };

  // Strict ring-buffer memory cap: keep at most MAX_INK_TRAIL_BUFFER (8) entries
  const trimmed = [...prevSafe, nextTrail].slice(-MAX_INK_TRAIL_BUFFER);

  return {
    normalizedVelocity,
    strokeIndex: safeStroke,
    rippleRadiusPx,
    inkOpacity,
    opacityDurationMs: preset.opacityDurationMs,
    isReducedMotionFallback: false,
    arc: preset.arc,
    brushTrails: trimmed,
  };
}

// ---------------------------------------------------------------------------
// 3. Refreshment Bounce & Bojagi 4-Corner Fold Physics
// ---------------------------------------------------------------------------

export const BOJAGI_FOLD_PHASES = [
  'idle',
  'refreshment_offer',
  'packing',
  'tying',
  'departing',
  'returning',
] as const;
export type BojagiFoldPhase = (typeof BOJAGI_FOLD_PHASES)[number];

export type BojagiCornerId = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

export interface BojagiCornerFoldSpec {
  readonly corner: BojagiCornerId;
  readonly foldProgress: number;
  readonly translateX: number;
  readonly translateY: number;
  readonly rotateDeg: number;
  readonly delayMs: number;
  readonly easingName: 'cubicOut' | 'backOut' | 'sinInOut';
}

export interface BojagiFoldPhysics {
  readonly phase: BojagiFoldPhase;
  readonly itemCount: number;
  readonly bounceScaleX: number;
  readonly bounceScaleY: number;
  readonly warmthHaloOpacity: number;
  readonly warmthHaloScale: number;
  readonly departureLiftY: number;
  readonly departureOpacity: number;
  readonly opacityDurationMs: number;
  readonly isReducedMotionFallback: boolean;
  readonly arc: ThreeStageMotionArc;
  readonly corners: readonly BojagiCornerFoldSpec[];
}

function isBojagiFoldPhase(v: unknown): v is BojagiFoldPhase {
  return typeof v === 'string' && (BOJAGI_FOLD_PHASES as readonly string[]).includes(v);
}

const CORNER_VECTORS: readonly {
  readonly corner: BojagiCornerId;
  readonly dirX: number;
  readonly dirY: number;
  readonly rotSign: number;
  readonly order: number;
}[] = [
  { corner: 'topLeft', dirX: 1, dirY: 1, rotSign: 1, order: 0 },
  { corner: 'topRight', dirX: -1, dirY: 1, rotSign: -1, order: 1 },
  { corner: 'bottomLeft', dirX: 1, dirY: -1, rotSign: -1, order: 2 },
  { corner: 'bottomRight', dirX: -1, dirY: -1, rotSign: 1, order: 3 },
];

export function computeBojagiFoldPhysics(
  phase: BojagiFoldPhase,
  itemCount: number,
  reduceMotion: boolean,
): BojagiFoldPhysics {
  const safePhase: BojagiFoldPhase = isBojagiFoldPhase(phase) ? phase : 'idle';
  const safeItems = Number.isFinite(itemCount) ? clamp(Math.floor(itemCount), 0, 8) : 0;
  const preset = resolveLivingSpringPreset('bojagiFold', reduceMotion);

  if (reduceMotion) {
    return {
      phase: safePhase,
      itemCount: safeItems,
      bounceScaleX: 1,
      bounceScaleY: 1,
      warmthHaloOpacity: safePhase === 'refreshment_offer' ? 0.28 : 0.16,
      warmthHaloScale: 1,
      departureLiftY: 0,
      departureOpacity: safePhase === 'departing' ? 0.92 : 1,
      opacityDurationMs: preset.opacityDurationMs,
      isReducedMotionFallback: true,
      arc: preset.arc,
      corners: CORNER_VECTORS.map((cv) => ({
        corner: cv.corner,
        foldProgress: safePhase === 'tying' || safePhase === 'departing' ? 1 : 0,
        translateX: 0,
        translateY: 0,
        rotateDeg: 0,
        delayMs: 0,
        easingName: 'sinInOut',
      })),
    };
  }

  const foldProgress =
    safePhase === 'tying' || safePhase === 'departing'
      ? 1
      : safePhase === 'packing'
        ? clamp(0.35 + safeItems * 0.1, 0.35, 0.75)
        : 0;

  const bounceFactor =
    safePhase === 'refreshment_offer'
      ? 1.07
      : safePhase === 'tying'
        ? 0.94
        : safePhase === 'packing'
          ? 1.035
          : 1;
  const bounce = volumePreservingScale(bounceFactor);

  const corners: BojagiCornerFoldSpec[] = CORNER_VECTORS.map((cv) => ({
    corner: cv.corner,
    foldProgress: round4(foldProgress),
    translateX: round4(cv.dirX * foldProgress * 22),
    translateY: round4(cv.dirY * foldProgress * 18),
    rotateDeg: round4(cv.rotSign * foldProgress * 14),
    delayMs: cv.order * 55,
    easingName: safePhase === 'tying' ? 'backOut' : 'cubicOut',
  }));

  return {
    phase: safePhase,
    itemCount: safeItems,
    bounceScaleX: bounce.scaleX,
    bounceScaleY: bounce.scaleY,
    warmthHaloOpacity: safePhase === 'refreshment_offer' ? 0.38 : safePhase === 'tying' ? 0.26 : 0.14,
    warmthHaloScale: safePhase === 'refreshment_offer' ? 1.24 : safePhase === 'tying' ? 1.12 : 1,
    departureLiftY: safePhase === 'departing' ? -14 : 0,
    departureOpacity: safePhase === 'departing' ? 0.88 : 1,
    opacityDurationMs: preset.opacityDurationMs,
    isReducedMotionFallback: false,
    arc: preset.arc,
    corners,
  };
}

// ---------------------------------------------------------------------------
// 4. Seal Stamp Ink-Bleed & Hanji Archive Page Unfold Physics
// ---------------------------------------------------------------------------

export interface SealInkBleedRingSpec {
  readonly startScale: number;
  readonly endScale: number;
  readonly peakOpacity: number;
  readonly durationMs: number;
}

export interface HanjiPageUnfoldItemSpec {
  readonly index: number;
  readonly delayMs: number;
  readonly translateY: number;
  readonly durationMs: number;
  readonly initialOpacity: number;
}

export interface SealStampPhysics {
  readonly sealId: string;
  readonly opacityDurationMs: number;
  readonly isReducedMotionFallback: boolean;
  readonly seal: {
    readonly anticipationLiftY: number;
    readonly impactScaleX: number;
    readonly impactScaleY: number;
    readonly settleRotationDeg: number;
    readonly inkBleedRing: SealInkBleedRingSpec;
    readonly arc: ThreeStageMotionArc;
  };
  readonly hanjiPage: {
    readonly staggerMs: number;
    readonly maxStaggerItems: number;
    readonly itemSpecs: readonly HanjiPageUnfoldItemSpec[];
    readonly arc: ThreeStageMotionArc;
  };
}

const MAX_ARCHIVE_STAGGER_ITEMS = 8;

export function computeSealStampPhysics(
  sealId: string,
  reduceMotion: boolean,
  pageItemCount = 6,
): SealStampPhysics {
  const safeSealId = typeof sealId === 'string' && sealId.trim().length > 0 ? sealId.trim() : 'seal_default';
  const safeCount = Number.isFinite(pageItemCount) ? clamp(Math.floor(pageItemCount), 0, 24) : 0;

  const sealPreset = resolveLivingSpringPreset('sealStamp', reduceMotion);
  const pagePreset = resolveLivingSpringPreset('hanjiPageUnfold', reduceMotion);

  if (reduceMotion) {
    const safeMs = Math.min(sealPreset.opacityDurationMs, pagePreset.opacityDurationMs, REDUCED_MOTION_MAX_OPACITY_MS);
    const itemSpecs: HanjiPageUnfoldItemSpec[] = Array.from({ length: safeCount }, (_, index) => ({
      index,
      delayMs: 0,
      translateY: 0,
      durationMs: safeMs,
      initialOpacity: 0.72,
    }));
    return {
      sealId: safeSealId,
      opacityDurationMs: safeMs,
      isReducedMotionFallback: true,
      seal: {
        anticipationLiftY: 0,
        impactScaleX: 1,
        impactScaleY: 1,
        settleRotationDeg: 0,
        inkBleedRing: {
          startScale: 1,
          endScale: 1,
          peakOpacity: 0.2,
          durationMs: safeMs,
        },
        arc: sealPreset.arc,
      },
      hanjiPage: {
        staggerMs: 0,
        maxStaggerItems: MAX_ARCHIVE_STAGGER_ITEMS,
        itemSpecs,
        arc: pagePreset.arc,
      },
    };
  }

  const h = hashString(safeSealId);
  const microAngle = round4(((h % 45) - 22) * 0.1); // [-2.2, 2.2] deg artisan hand-stamp angle
  const impactScale = volumePreservingScale(1.06);
  const staggerMs = 38;

  const itemSpecs: HanjiPageUnfoldItemSpec[] = Array.from({ length: safeCount }, (_, index) => {
    const cappedIdx = Math.min(index, MAX_ARCHIVE_STAGGER_ITEMS - 1);
    return {
      index,
      delayMs: cappedIdx * staggerMs,
      translateY: 10,
      durationMs: 280,
      initialOpacity: 0.2,
    };
  });

  return {
    sealId: safeSealId,
    opacityDurationMs: sealPreset.opacityDurationMs,
    isReducedMotionFallback: false,
    seal: {
      anticipationLiftY: -7,
      impactScaleX: impactScale.scaleX,
      impactScaleY: impactScale.scaleY,
      settleRotationDeg: microAngle,
      inkBleedRing: {
        startScale: 0.72,
        endScale: 1.48,
        peakOpacity: 0.42,
        durationMs: 460,
      },
      arc: sealPreset.arc,
    },
    hanjiPage: {
      staggerMs,
      maxStaggerItems: MAX_ARCHIVE_STAGGER_ITEMS,
      itemSpecs,
      arc: pagePreset.arc,
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Diurnal Light Atmosphere (Day -> Twilight -> Night organic breath & light transition)
// ---------------------------------------------------------------------------

export type DiurnalPhase = 'day' | 'twilight' | 'night';

export interface DiurnalLightAtmosphere {
  readonly phase: DiurnalPhase;
  readonly tintHex: string;
  readonly glowHex: string;
  readonly tintOpacity: number;
  readonly glowOpacity: number;
  readonly colorTempK: number;
  readonly breathCycleMs: number;
  readonly breathAmplitude: number;
  readonly transitionDurationMs: number;
  readonly isReducedMotionFallback: boolean;
}

const DIURNAL_SPECS: Readonly<
  Record<
    DiurnalPhase,
    {
      readonly tintHex: string;
      readonly glowHex: string;
      readonly tintOpacity: number;
      readonly glowOpacity: number;
      readonly colorTempK: number;
      readonly breathCycleMs: number;
      readonly breathAmplitude: number;
    }
  >
> = {
  day: {
    tintHex: '#F7E7CE',
    glowHex: '#FFF6E3',
    tintOpacity: 0.08,
    glowOpacity: 0.14,
    colorTempK: 5200,
    breathCycleMs: 4800,
    breathAmplitude: 0.05,
  },
  twilight: {
    tintHex: '#E6A86E',
    glowHex: '#F6C994',
    tintOpacity: 0.16,
    glowOpacity: 0.2,
    colorTempK: 3200,
    breathCycleMs: 5400,
    breathAmplitude: 0.07,
  },
  night: {
    tintHex: '#2A3548',
    glowHex: '#D8DFEC',
    tintOpacity: 0.17,
    glowOpacity: 0.15,
    colorTempK: 4100,
    breathCycleMs: 6200,
    breathAmplitude: 0.06,
  },
};

function resolveDiurnalPhase(hourOrPhase: number | string): DiurnalPhase {
  if (typeof hourOrPhase === 'string') {
    const lower = hourOrPhase.trim().toLowerCase();
    if (lower === 'night' || lower === 'night_ritual' || lower === 'night_slumber') return 'night';
    if (lower === 'twilight' || lower === 'dusk' || lower === 'evening') return 'twilight';
    return 'day';
  }
  if (typeof hourOrPhase !== 'number' || !Number.isFinite(hourOrPhase)) {
    return 'day';
  }
  const wrappedHour = ((hourOrPhase % 24) + 24) % 24;
  if (wrappedHour >= 17 && wrappedHour < 20) return 'twilight';
  if (wrappedHour >= 20 || wrappedHour < 6) return 'night';
  return 'day';
}

export function computeDiurnalLightAtmosphere(
  hourOrPhase: number | string,
  reduceMotion: boolean,
): DiurnalLightAtmosphere {
  const phase = resolveDiurnalPhase(hourOrPhase);
  const spec = DIURNAL_SPECS[phase];
  const preset = resolveLivingSpringPreset('twilightBreath', reduceMotion);

  if (reduceMotion) {
    return {
      phase,
      tintHex: spec.tintHex,
      glowHex: spec.glowHex,
      tintOpacity: round4(Math.min(0.12, spec.tintOpacity)),
      glowOpacity: round4(Math.min(0.12, spec.glowOpacity)),
      colorTempK: spec.colorTempK,
      breathCycleMs: spec.breathCycleMs,
      breathAmplitude: 0,
      transitionDurationMs: preset.opacityDurationMs,
      isReducedMotionFallback: true,
    };
  }

  return {
    phase,
    tintHex: spec.tintHex,
    glowHex: spec.glowHex,
    tintOpacity: spec.tintOpacity,
    glowOpacity: spec.glowOpacity,
    colorTempK: spec.colorTempK,
    breathCycleMs: spec.breathCycleMs,
    breathAmplitude: spec.breathAmplitude,
    transitionDurationMs: preset.durationMs,
    isReducedMotionFallback: false,
  };
}

// ---------------------------------------------------------------------------
// 6. Lifecycle, Rapid-Spam Cooldown, Single-Trigger Sync & K3 109 0ms Halt Controller
// ---------------------------------------------------------------------------

export type LivingInteractionKind =
  | 'maru_pet'
  | 'tea_pour'
  | 'bojagi_pack'
  | 'bojagi_tie'
  | 'ink_grind'
  | 'hanji_line'
  | 'seal_stamp'
  | 'hanji_unfold';

const INTERACTION_TO_RITUAL: Readonly<Partial<Record<LivingInteractionKind, RitualChoreographyId>>> = {
  maru_pet: 'brush_pet',
  tea_pour: 'tea_pour',
  bojagi_tie: 'bojagi_tie',
  ink_grind: 'ink_grind',
  hanji_line: 'hanji_line',
};

export interface LivingMotionControllerDeps {
  readonly now?: () => number;
  readonly choreographer?: RitualChoreographer | null;
  readonly cooldownMs?: number;
  readonly setTimeout?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  readonly clearTimeout?: (id: ReturnType<typeof setTimeout>) => void;
}

export interface LivingInteractionOptions {
  readonly nowMs?: number;
  readonly reduceMotion?: boolean;
  readonly quietMode?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly syncChoreographer?: boolean;
}

export type LivingInteractionRejectReason =
  | 'disposed'
  | 'crisis_halted'
  | 'invalid_timestamp'
  | 'cooldown';

export interface LivingInteractionResult {
  readonly accepted: boolean;
  readonly reason?: LivingInteractionRejectReason;
  readonly kind: LivingInteractionKind;
  readonly choreographyTriggered: boolean;
}

export interface LivingMotionControllerState {
  readonly disposed: boolean;
  readonly crisisHalted: boolean;
  readonly activeTimerCount: number;
  readonly activeStopHandleCount: number;
  readonly inkTrailCount: number;
  readonly lastPetParticleCount: number;
}

export interface LivingMotionController {
  readonly triggerInteraction: (
    kind: LivingInteractionKind,
    options?: LivingInteractionOptions,
  ) => LivingInteractionResult;
  readonly recordInkGrind: (
    velocity: number,
    strokeIndex: number,
    reduceMotion: boolean,
  ) => InkGrindStrokePhysics;
  readonly recordPet: (
    touchX: number,
    touchY: number,
    bounds: PetBounds,
    reduceMotion: boolean,
    seed?: number,
  ) => PetPhysicsResponse;
  readonly scheduleManagedTimeout: (fn: () => void, ms: number) => () => void;
  readonly registerStopHandle: (stopFn: () => void) => () => void;
  readonly setChoreographer: (next: RitualChoreographer | null) => void;
  readonly resetCrisisHalt: () => void;
  readonly onCrisisGuardTriggered: () => void;
  readonly stopAll: () => void;
  readonly dispose: () => void;
  readonly getState: () => LivingMotionControllerState;
}

export function createLivingMotionController(
  deps: LivingMotionControllerDeps = {},
): LivingMotionController {
  const nowFn = deps.now ?? (() => Date.now());
  const cooldownMs =
    typeof deps.cooldownMs === 'number' && Number.isFinite(deps.cooldownMs) && deps.cooldownMs >= 0
      ? deps.cooldownMs
      : MIN_LIVING_COOLDOWN_MS;
  const setTimer = deps.setTimeout ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = deps.clearTimeout ?? ((id) => clearTimeout(id));
  let choreographer = deps.choreographer ?? null;

  let disposed = false;
  let crisisHalted = false;
  const lastTriggerAt = new Map<LivingInteractionKind, number>();
  const activeTimers = new Set<ReturnType<typeof setTimeout>>();
  const stopHandles = new Set<() => void>();
  let inkTrails: readonly InkTrailAfterimage[] = [];
  let lastPetParticleCount = 0;

  const stopAll = () => {
    for (const id of Array.from(activeTimers)) {
      activeTimers.delete(id);
      try {
        clearTimer(id);
      } catch {
        // ignore timer cleanup errors
      }
    }
    for (const fn of Array.from(stopHandles)) {
      stopHandles.delete(fn);
      try {
        fn();
      } catch {
        // ignore animation stop errors
      }
    }
    inkTrails = [];
    lastPetParticleCount = 0;
  };

  const triggerInteraction = (
    kind: LivingInteractionKind,
    options: LivingInteractionOptions = {},
  ): LivingInteractionResult => {
    if (disposed) {
      return { accepted: false, reason: 'disposed', kind, choreographyTriggered: false };
    }
    if (crisisHalted) {
      return { accepted: false, reason: 'crisis_halted', kind, choreographyTriggered: false };
    }
    const ts = options.nowMs !== undefined ? options.nowMs : nowFn();
    if (!isSafeEpoch(ts)) {
      return { accepted: false, reason: 'invalid_timestamp', kind, choreographyTriggered: false };
    }

    // Guard against clock regression (NTP/manual adjustment): if ts < prevTs, accept and re-baseline immediately
    const prevTs = lastTriggerAt.get(kind);
    if (prevTs !== undefined && ts >= prevTs && ts - prevTs < cooldownMs) {
      return { accepted: false, reason: 'cooldown', kind, choreographyTriggered: false };
    }
    lastTriggerAt.set(kind, ts);

    const quietMode = Boolean(options.quietMode);
    let choreographyTriggered = false;
    const ritualId = INTERACTION_TO_RITUAL[kind];
    if (options.syncChoreographer && !quietMode && ritualId && choreographer) {
      const res = choreographer.triggerRitual(ritualId, {
        nowMs: ts,
        quietMode: false,
        reduceMotion: Boolean(options.reduceMotion),
        audioEnabled: options.audioEnabled !== false,
        hapticsEnabled: options.hapticsEnabled !== false,
      });
      choreographyTriggered = res.accepted;
    }

    return {
      accepted: true,
      kind,
      choreographyTriggered,
    };
  };

  const recordInkGrind = (
    velocity: number,
    strokeIndex: number,
    reduceMotion: boolean,
  ): InkGrindStrokePhysics => {
    if (disposed || crisisHalted) {
      inkTrails = [];
      return computeInkGrindStrokePhysics(0, 0, true, []);
    }
    const res = computeInkGrindStrokePhysics(velocity, strokeIndex, reduceMotion, inkTrails);
    inkTrails = res.brushTrails;
    return res;
  };

  const recordPet = (
    touchX: number,
    touchY: number,
    bounds: PetBounds,
    reduceMotion: boolean,
    seed?: number,
  ): PetPhysicsResponse => {
    if (disposed || crisisHalted) {
      lastPetParticleCount = 0;
      return computePetPhysicsResponse(0, 0, bounds, true, seed);
    }
    const res = computePetPhysicsResponse(touchX, touchY, bounds, reduceMotion, seed);
    lastPetParticleCount = res.particles.length;
    return res;
  };

  const scheduleManagedTimeout = (fn: () => void, ms: number): (() => void) => {
    if (disposed || crisisHalted) return () => undefined;
    const safeMs = Number.isFinite(ms) && ms > 0 ? Math.min(ms, 30_000) : 16;
    let cancelled = false;
    const id = setTimer(() => {
      activeTimers.delete(id);
      if (!cancelled && !disposed && !crisisHalted) {
        fn();
      }
    }, safeMs);
    activeTimers.add(id);
    return () => {
      if (cancelled) return;
      cancelled = true;
      activeTimers.delete(id);
      try {
        clearTimer(id);
      } catch {
        // ignore clear error
      }
    };
  };

  const registerStopHandle = (stopFn: () => void): (() => void) => {
    if (disposed || crisisHalted) {
      try {
        stopFn();
      } catch {
        // ignore
      }
      return () => undefined;
    }
    stopHandles.add(stopFn);
    return () => {
      stopHandles.delete(stopFn);
    };
  };

  const setChoreographer = (next: RitualChoreographer | null) => {
    choreographer = next;
  };

  const onCrisisGuardTriggered = () => {
    crisisHalted = true;
    stopAll();
    try {
      choreographer?.onCrisisGuardTriggered();
    } catch {
      // ignore choreographer error
    }
  };

  const resetCrisisHalt = () => {
    if (disposed) return;
    crisisHalted = false;
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stopAll();
    lastTriggerAt.clear();
  };

  const getState = (): LivingMotionControllerState => ({
    disposed,
    crisisHalted,
    activeTimerCount: activeTimers.size,
    activeStopHandleCount: stopHandles.size,
    inkTrailCount: inkTrails.length,
    lastPetParticleCount,
  });

  return {
    triggerInteraction,
    recordInkGrind,
    recordPet,
    scheduleManagedTimeout,
    registerStopHandle,
    setChoreographer,
    resetCrisisHalt,
    onCrisisGuardTriggered,
    stopAll,
    dispose,
    getState,
  };
}
