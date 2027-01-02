// M-S3 Motion Pod — 60fps Skia Particle Physics & Weather Shader Parameters
// 4 Pure Simulators:
// 1. `golden_burst` (황금 쓰다듬기 입자)
// 2. `hearth_embers` (부엌 화로 불티)
// 3. `sirutteok_steam` (꿀시루떡 따뜻한 김)
// 4. Weather Shader + Particle Parameters (`clear | rain | snow | fog | wind`) with STRICT 0px indoor rain leak mask!

import {
  HANOK_MOTION_TOKENS,
  type HanokTimeOfDay,
  type HanokWeatherId,
  type HanokZoneId,
} from './poseInterpolator';

export type SkiaParticleSystemKind =
  | 'golden_burst'
  | 'hearth_embers'
  | 'sirutteok_steam'
  | 'weather';

export interface WindowMaskRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Legacy zone aliases accepted cleanly for seamless M-S7 wiring with HanokEstateScreen. */
export type AnyHanokZoneId = HanokZoneId | 'maru' | 'sarang' | 'jars' | 'pond';

export const INDOOR_HANOK_ZONES: readonly HanokZoneId[] = [
  'daecheongmaru',
  'sarangbang',
  'kitchen',
  'attic',
] as const;

export const OUTDOOR_HANOK_ZONES: readonly HanokZoneId[] = [
  'yard',
  'jangdok',
  'gate',
] as const;

/** Normalizes legacy zone names (`maru`, `sarang`, `jars`) to Pod Bus canonical `HanokZoneId`. */
export function normalizeHanokZoneId(zone: AnyHanokZoneId): HanokZoneId {
  if (zone === 'maru') return 'daecheongmaru';
  if (zone === 'sarang') return 'sarangbang';
  if (zone === 'jars') return 'jangdok';
  if (zone === 'pond') return 'yard';
  return zone;
}

/** Returns true for enclosed Hanok zones where exterior weather MUST stay strictly inside the window mask (0px indoor leak). */
export function isIndoorHanokZone(zone: AnyHanokZoneId): boolean {
  const canonical = normalizeHanokZoneId(zone);
  return (INDOOR_HANOK_ZONES as readonly string[]).includes(canonical);
}

// --- 1. Golden Petting Burst (`golden_burst`) ---

export const GOLDEN_BURST_LIFETIME_MS = 780 as const;

export interface GoldenBurstInput {
  readonly originX: number;
  readonly originY: number;
  readonly elapsedMs: number;
  readonly seed?: number;
  readonly intensity?: number; // 0.5 .. 1.4
  readonly lowTierGpu?: boolean;
  readonly reduceMotion?: boolean;
}

export interface GoldenBurstParticle {
  readonly id: number;
  readonly system: 'golden_burst';
  readonly shape: 'spark' | 'heart';
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly rotationDeg: number;
  readonly opacity: number;
  readonly colorHex: string;
}

export function stepGoldenBurstParticles(input: GoldenBurstInput): readonly GoldenBurstParticle[] {
  const elapsed = Number.isFinite(input.elapsedMs) ? input.elapsedMs : -1;
  if (elapsed < 0 || elapsed >= GOLDEN_BURST_LIFETIME_MS) return [];

  const originX = Number.isFinite(input.originX) ? input.originX : 0;
  const originY = Number.isFinite(input.originY) ? input.originY : 0;
  const seed = Number.isFinite(input.seed) ? Math.abs(Math.floor(input.seed!)) : 1;
  const intensity = Math.max(0.5, Math.min(1.4, Number.isFinite(input.intensity) ? input.intensity! : 1));
  const reduceMotion = Boolean(input.reduceMotion);
  const lowTierGpu = Boolean(input.lowTierGpu);

  const t = elapsed / GOLDEN_BURST_LIFETIME_MS;
  const easeOut = 1 - (1 - t) * (1 - t);
  const fade = Math.max(0, Math.min(1, 1 - Math.pow(t, 1.25)));

  const count = reduceMotion ? 4 : lowTierGpu ? 6 : 12;
  const particles: GoldenBurstParticle[] = [];

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + ((seed * 0.6180339) % 1) * Math.PI;
    const isHeart = i % 3 === 0;
    const spreadBase = (16 + (i % 4) * 11) * intensity;
    const spread = reduceMotion ? spreadBase * 0.25 : spreadBase * easeOut;
    const liftY = reduceMotion ? 4 * t : (28 + (i % 3) * 12) * easeOut;
    // Slight gravity settle near end of life
    const settleY = reduceMotion ? 0 : 6 * t * t;

    const x = Math.round((originX + Math.cos(angle) * spread) * 100) / 100;
    const y = Math.round((originY + Math.sin(angle) * spread * 0.48 - liftY + settleY) * 100) / 100;
    const sparkle = reduceMotion ? 1 : 0.85 + 0.15 * Math.sin(t * Math.PI * 6 + i);
    const opacity = Math.max(0, Math.min(1, Math.round(fade * sparkle * (isHeart ? 0.92 : 0.86) * 1000) / 1000));
    const radius = Math.max(1.2, Math.round(((isHeart ? 5.0 : 2.8 + (i % 2) * 1.1) * (1 - t * 0.35)) * 100) / 100);

    particles.push({
      id: i,
      system: 'golden_burst',
      shape: isHeart ? 'heart' : 'spark',
      x,
      y,
      radius,
      rotationDeg: reduceMotion ? 0 : Math.round(Math.sin(t * Math.PI * 2 + i) * 18 * 10) / 10,
      opacity,
      colorHex: isHeart ? HANOK_MOTION_TOKENS.persimmonWarm : HANOK_MOTION_TOKENS.lanternGold,
    });
  }

  return particles;
}

// --- 2. Kitchen Hearth Embers (`hearth_embers`) ---

export interface HearthEmbersInput {
  readonly timeMs: number;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly lowTierGpu?: boolean;
  readonly reduceMotion?: boolean;
}

export interface HearthEmberParticle {
  readonly id: number;
  readonly system: 'hearth_embers';
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly opacity: number;
  readonly glowAlpha: number;
  readonly colorHex: string;
}

export function stepHearthEmbers(input: HearthEmbersInput): readonly HearthEmberParticle[] {
  const w = Number.isFinite(input.viewportWidth) ? Math.max(0, input.viewportWidth) : 0;
  const h = Number.isFinite(input.viewportHeight) ? Math.max(0, input.viewportHeight) : 0;
  if (w <= 0 || h <= 0) return [];

  const timeSec = (Number.isFinite(input.timeMs) ? Math.max(0, input.timeMs) : 0) / 1000;
  const reduceMotion = Boolean(input.reduceMotion);
  const lowTierGpu = Boolean(input.lowTierGpu);
  const count = reduceMotion ? 4 : lowTierGpu ? 6 : 12;

  const hearthLeftX = w * 0.34;
  const hearthSpanX = w * 0.36;
  const hearthBaseY = h * 0.74;
  const riseSpanY = h * 0.30;
  const palette = [
    HANOK_MOTION_TOKENS.lanternGold,
    HANOK_MOTION_TOKENS.persimmonWarm,
    '#FFD88A',
  ] as const;

  const embers: HearthEmberParticle[] = [];
  for (let i = 0; i < count; i++) {
    const speed = 0.22 + (i % 4) * 0.065;
    const rawLife = reduceMotion ? ((i * 0.23) % 0.85) + 0.08 : (timeSec * speed + i * 0.173) % 1;
    const swayAmp = reduceMotion ? 0 : 7 + (i % 3) * 4.5;
    const sway = Math.sin(rawLife * Math.PI * 3 + i * 1.9) * swayAmp;

    const uX = ((i * 31 + 11) % 100) / 100;
    const x = Math.round((hearthLeftX + uX * hearthSpanX + sway) * 100) / 100;
    const y = Math.round((hearthBaseY - rawLife * riseSpanY) * 100) / 100;

    const env = rawLife < 0.16 ? rawLife / 0.16 : 1 - (rawLife - 0.16) / 0.84;
    const flicker = reduceMotion ? 1 : 0.82 + 0.18 * Math.sin(timeSec * 8.5 + i * 2.3);
    const opacity = Math.max(0.05, Math.min(0.92, Math.round(env * flicker * 0.86 * 1000) / 1000));
    const radius = Math.max(1.1, Math.round((2.9 - rawLife * 1.45) * 100) / 100);

    embers.push({
      id: i,
      system: 'hearth_embers',
      x,
      y,
      radius,
      opacity,
      glowAlpha: Math.round(opacity * 0.45 * 1000) / 1000,
      colorHex: palette[i % palette.length]!,
    });
  }

  return embers;
}

// --- 3. Honey Sirutteok Warm Steam (`sirutteok_steam`) ---

export interface SirutteokSteamInput {
  readonly timeMs: number;
  readonly originX: number;
  readonly originY: number;
  readonly riseHeightPx?: number;
  readonly lowTierGpu?: boolean;
  readonly reduceMotion?: boolean;
}

export interface SirutteokSteamRibbon {
  readonly id: number;
  readonly system: 'sirutteok_steam';
  readonly startX: number;
  readonly startY: number;
  readonly endX: number;
  readonly endY: number;
  readonly svgPath: string;
  readonly strokeWidth: number;
  readonly opacity: number;
  readonly colorHex: string;
}

export function stepSirutteokSteam(input: SirutteokSteamInput): readonly SirutteokSteamRibbon[] {
  const originX = Number.isFinite(input.originX) ? input.originX : 0;
  const originY = Number.isFinite(input.originY) ? input.originY : 0;
  const riseHeight =
    typeof input.riseHeightPx === 'number' && Number.isFinite(input.riseHeightPx) && input.riseHeightPx > 0
      ? input.riseHeightPx
      : 64;
  const timeSec = (Number.isFinite(input.timeMs) ? Math.max(0, input.timeMs) : 0) / 1000;
  const reduceMotion = Boolean(input.reduceMotion);
  const lowTierGpu = Boolean(input.lowTierGpu);

  const count = reduceMotion ? 2 : lowTierGpu ? 3 : 5;
  const ribbons: SirutteokSteamRibbon[] = [];

  for (let i = 0; i < count; i++) {
    const life = reduceMotion ? 0.35 + i * 0.2 : (timeSec * 0.24 + i * 0.21) % 1;
    const laneOffset = (i - (count - 1) / 2) * 14;
    const baseY = originY - life * (riseHeight * 0.72);
    const curl = reduceMotion ? (i % 2 === 0 ? 4 : -4) : Math.sin(life * Math.PI * 2 + i * 1.3) * 11;

    const fade = life < 0.22 ? life / 0.22 : 1 - (life - 0.22) / 0.78;
    const opacity = Math.max(0.04, Math.min(0.46, Math.round(fade * 0.42 * 1000) / 1000));
    const ribbonH = Math.round(riseHeight * 0.68 * 10) / 10;

    const x0 = Math.round((originX + laneOffset) * 10) / 10;
    const y0 = Math.round(baseY * 10) / 10;
    const cx1 = Math.round((x0 - curl) * 10) / 10;
    const cy1 = Math.round((y0 - ribbonH * 0.34) * 10) / 10;
    const cx2 = Math.round((x0 + curl) * 10) / 10;
    const cy2 = Math.round((y0 - ribbonH * 0.68) * 10) / 10;
    const x3 = Math.round((x0 - curl * 0.35) * 10) / 10;
    const y3 = Math.round((y0 - ribbonH) * 10) / 10;

    ribbons.push({
      id: i,
      system: 'sirutteok_steam',
      startX: x0,
      startY: y0,
      endX: x3,
      endY: y3,
      svgPath: `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x3.toFixed(1)} ${y3.toFixed(1)}`,
      strokeWidth: Math.round((2.0 + (1 - life) * 1.6) * 100) / 100,
      opacity,
      colorHex: i % 2 === 0 ? HANOK_MOTION_TOKENS.hanjiCard : HANOK_MOTION_TOKENS.hanjiPaper,
    });
  }

  return ribbons;
}

// --- 4. Weather Shader Parameters & Indoor 0px Rain Leak Mask ---

export interface WeatherShaderInput {
  readonly weather: HanokWeatherId;
  readonly zoneId: AnyHanokZoneId;
  readonly timeOfDay?: HanokTimeOfDay;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly timeMs?: number;
  readonly windowMaskRect?: WindowMaskRect;
  readonly lowTierGpu?: boolean;
  readonly reduceMotion?: boolean;
}

export interface WeatherParticle {
  readonly id: number;
  readonly system: 'weather';
  readonly weather: HanokWeatherId;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  readonly strokeWidth: number;
  readonly opacity: number;
  readonly colorHex: string;
}

export interface WeatherShaderPlan {
  readonly weather: HanokWeatherId;
  readonly zoneId: HanokZoneId;
  readonly timeOfDay: HanokTimeOfDay;
  readonly isIndoor: boolean;
  /** Strictly true for indoor zones (`daecheongmaru`, `sarangbang`, `kitchen`, `attic`) */
  readonly clipToWindowMask: boolean;
  /** Strictly true for indoor zones so weather renders strictly behind L1 architecture */
  readonly renderBehindArchitectureLayer: boolean;
  /** Resolved window aperture rect when indoor; null when outdoor */
  readonly windowMaskRect: WindowMaskRect | null;
  /** Guaranteed 0px indoor rain leak metric */
  readonly indoorRainLeakPx: 0;
  readonly uniforms: {
    readonly ambientTintHex: string;
    readonly mistAlpha: number;
    readonly windVelocityX: number;
    readonly gravityY: number;
    readonly blurSigma: number;
    readonly vignetteStrength: number;
  };
  readonly particles: readonly WeatherParticle[];
}

/** Normalized default window cutout rects per indoor Hanok zone (aligned with L1 architecture cutouts). */
const DEFAULT_INDOOR_WINDOW_NORM: Readonly<
  Record<'daecheongmaru' | 'sarangbang' | 'kitchen' | 'attic', WindowMaskRect>
> = {
  daecheongmaru: { x: 0.21, y: 0.39, width: 0.54, height: 0.18 },
  sarangbang: { x: 0.05, y: 0.29, width: 0.06, height: 0.27 },
  kitchen: { x: 0.66, y: 0.18, width: 0.23, height: 0.16 },
  attic: { x: 0.32, y: 0.16, width: 0.36, height: 0.22 },
};

const WEATHER_BASE_COUNT: Readonly<Record<HanokWeatherId, number>> = {
  clear: 10,
  rain: 40,
  snow: 24,
  fog: 10,
  wind: 16,
};

const WEATHER_TINT_BY_TIME: Readonly<Record<HanokTimeOfDay, string>> = {
  morning: '#FFF5E0',
  afternoon: '#F6F0E4',
  evening: '#E8B86D',
  night: '#2E221B',
};

export function resolveIndoorWindowMask(
  zoneId: AnyHanokZoneId,
  viewportWidth: number,
  viewportHeight: number,
  overrideRect?: WindowMaskRect,
): WindowMaskRect | null {
  const canonical = normalizeHanokZoneId(zoneId);
  if (!isIndoorHanokZone(canonical)) return null;
  if (viewportWidth <= 0 || viewportHeight <= 0) return null;

  if (overrideRect) {
    const x = Math.max(0, Math.min(viewportWidth, overrideRect.x));
    const y = Math.max(0, Math.min(viewportHeight, overrideRect.y));
    const width = Math.max(0, Math.min(viewportWidth - x, overrideRect.width));
    const height = Math.max(0, Math.min(viewportHeight - y, overrideRect.height));
    return {
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      width: Math.round(width * 100) / 100,
      height: Math.round(height * 100) / 100,
    };
  }

  const norm =
    DEFAULT_INDOOR_WINDOW_NORM[canonical as 'daecheongmaru' | 'sarangbang' | 'kitchen' | 'attic'];
  return {
    x: Math.round(viewportWidth * norm.x * 100) / 100,
    y: Math.round(viewportHeight * norm.y * 100) / 100,
    width: Math.round(viewportWidth * norm.width * 100) / 100,
    height: Math.round(viewportHeight * norm.height * 100) / 100,
  };
}

/**
 * Computes Skia weather shader uniforms & 60fps particle segments.
 * Indoor Rain 0px Leak Guarantee:
 * Every particle's start `(x, y)` AND end `(x + dx, y + dy)` are mathematically clamped strictly inside
 * `windowMaskRect` whenever `isIndoor === true` — zero pixels can ever spill onto indoor walls or floors.
 */
export function computeWeatherShaderPlan(input: WeatherShaderInput): WeatherShaderPlan {
  const canonicalZone = normalizeHanokZoneId(input.zoneId);
  const isIndoor = isIndoorHanokZone(canonicalZone);
  const timeOfDay: HanokTimeOfDay = input.timeOfDay ?? 'afternoon';
  const lowTierGpu = Boolean(input.lowTierGpu);
  const reduceMotion = Boolean(input.reduceMotion);
  const w = Number.isFinite(input.viewportWidth) ? Math.max(0, input.viewportWidth) : 0;
  const h = Number.isFinite(input.viewportHeight) ? Math.max(0, input.viewportHeight) : 0;
  const timeSec = (Number.isFinite(input.timeMs) ? Math.max(0, input.timeMs!) : 0) / 1000;

  const windowMaskRect = resolveIndoorWindowMask(canonicalZone, w, h, input.windowMaskRect);

  const windVelocityX =
    input.weather === 'wind' ? 140 : input.weather === 'rain' ? -36 : input.weather === 'snow' ? 12 : input.weather === 'fog' ? 18 : 6;
  const gravityY =
    input.weather === 'rain' ? 420 : input.weather === 'snow' ? 68 : input.weather === 'wind' ? 28 : input.weather === 'fog' ? 0 : -14;
  const blurSigma = lowTierGpu ? 0 : input.weather === 'fog' ? 10 : input.weather === 'rain' ? 1.5 : 3;
  const mistAlpha =
    input.weather === 'fog' ? 0.24 : input.weather === 'rain' ? 0.12 : input.weather === 'snow' ? 0.1 : 0.06;
  const vignetteStrength = timeOfDay === 'night' ? 0.34 : timeOfDay === 'evening' ? 0.18 : 0.08;

  const uniforms = {
    ambientTintHex: WEATHER_TINT_BY_TIME[timeOfDay],
    mistAlpha: isIndoor ? Math.round(mistAlpha * 0.7 * 1000) / 1000 : mistAlpha,
    windVelocityX: reduceMotion ? 0 : windVelocityX,
    gravityY: reduceMotion ? 0 : gravityY,
    blurSigma,
    vignetteStrength,
  } as const;

  if (w <= 0 || h <= 0 || (isIndoor && (!windowMaskRect || windowMaskRect.width < 4 || windowMaskRect.height < 4))) {
    return {
      weather: input.weather,
      zoneId: canonicalZone,
      timeOfDay,
      isIndoor,
      clipToWindowMask: isIndoor,
      renderBehindArchitectureLayer: isIndoor,
      windowMaskRect,
      indoorRainLeakPx: 0,
      uniforms,
      particles: [],
    };
  }

  const bounds: WindowMaskRect = windowMaskRect ?? { x: 0, y: 0, width: w, height: h };
  const baseCount = WEATHER_BASE_COUNT[input.weather];
  const count = reduceMotion
    ? Math.max(2, Math.floor(baseCount / 3))
    : lowTierGpu
      ? Math.max(2, Math.floor(baseCount / 2))
      : baseCount;

  // Fog is strictly horizontal (`dy = 0`), zero vertical fog capsules!
  const desiredDx =
    input.weather === 'rain' ? -5 : input.weather === 'wind' ? 14 : input.weather === 'fog' ? 36 : 0;
  const desiredDy =
    input.weather === 'rain' ? 18 : input.weather === 'wind' ? 6 : input.weather === 'fog' ? 0 : 4;

  // Clamp segment deltas so they always fit comfortably inside narrow indoor windows (e.g. sarangbang)
  const pad = 1;
  const maxAllowedDx = Math.max(0, bounds.width - pad * 2);
  const maxAllowedDy = Math.max(0, bounds.height - pad * 2);
  const dx = Math.sign(desiredDx) * Math.min(Math.abs(desiredDx), maxAllowedDx);
  const dy = Math.sign(desiredDy) * Math.min(Math.abs(desiredDy), maxAllowedDy);

  // Strict safe spawn box so BOTH (x, y) AND (x + dx, y + dy) lie in [bounds.x, bounds.x + bounds.width] x [bounds.y, bounds.y + bounds.height]
  const minX = bounds.x + Math.max(0, -dx) + pad;
  const maxX = Math.max(minX, bounds.x + bounds.width - Math.max(0, dx) - pad);
  const minY =
    input.weather === 'fog' && !isIndoor
      ? bounds.y + bounds.height * 0.56
      : bounds.y + Math.max(0, -dy) + pad;
  const maxY =
    input.weather === 'fog' && !isIndoor
      ? Math.max(minY, bounds.y + bounds.height * 0.84)
      : Math.max(minY, bounds.y + bounds.height - Math.max(0, dy) - pad);

  const spanX = Math.max(0, maxX - minX);
  const spanY = Math.max(0, maxY - minY);

  const colorHex =
    input.weather === 'rain'
      ? '#E8F4FF'
      : input.weather === 'snow'
        ? '#FFFFFF'
        : input.weather === 'fog'
          ? '#EEF4F0'
          : input.weather === 'wind'
            ? HANOK_MOTION_TOKENS.persimmonWarm
            : HANOK_MOTION_TOKENS.lanternGold;

  const strokeWidth =
    input.weather === 'snow' ? 2.8 : input.weather === 'fog' ? 2.4 : input.weather === 'rain' ? 2.0 : 2.1;

  const particles: WeatherParticle[] = [];
  for (let i = 0; i < count; i++) {
    const baseU = ((i * 37 + 13) % 97) / 96;
    const baseV = ((i * 53 + 29) % 89) / 88;
    const speedFactor = 0.82 + (i % 4) * 0.14;
    let u = baseU;
    let v = baseV;

    if (!reduceMotion && timeSec > 0) {
      if (input.weather === 'rain') {
        u = (((baseU - timeSec * 0.22 * speedFactor) % 1) + 1) % 1;
        v = (baseV + timeSec * 0.88 * speedFactor) % 1;
      } else if (input.weather === 'snow') {
        u = Math.max(0, Math.min(1, baseU + Math.sin(timeSec * 1.4 + i) * 0.05));
        v = (baseV + timeSec * 0.16 * speedFactor) % 1;
      } else if (input.weather === 'wind') {
        u = (baseU + timeSec * 0.44 * speedFactor) % 1;
        v = (baseV + timeSec * 0.12 * speedFactor) % 1;
      } else if (input.weather === 'fog') {
        u = (baseU + timeSec * 0.05 * speedFactor) % 1;
      } else {
        u = Math.max(0, Math.min(1, baseU + Math.sin(timeSec * 0.7 + i) * 0.03));
        v = (((baseV - timeSec * 0.04 * speedFactor) % 1) + 1) % 1;
      }
    }

    const x = Math.max(minX, Math.min(maxX, Math.round((minX + u * spanX) * 100) / 100));
    const y = Math.max(minY, Math.min(maxY, Math.round((minY + v * spanY) * 100) / 100));
    const opacity =
      input.weather === 'fog'
        ? 0.26
        : input.weather === 'clear'
          ? 0.48
          : input.weather === 'wind'
            ? 0.62
            : 0.86;

    particles.push({
      id: i,
      system: 'weather',
      weather: input.weather,
      x,
      y,
      dx: Math.round(dx * 100) / 100,
      dy: Math.round(dy * 100) / 100,
      strokeWidth,
      opacity,
      colorHex,
    });
  }

  return {
    weather: input.weather,
    zoneId: canonicalZone,
    timeOfDay,
    isIndoor,
    clipToWindowMask: isIndoor,
    renderBehindArchitectureLayer: isIndoor,
    windowMaskRect,
    indoorRainLeakPx: 0,
    uniforms,
    particles,
  };
}

export interface IndoorLeakAuditResult {
  readonly isIndoor: boolean;
  readonly checkedCount: number;
  readonly leakedCount: number;
  readonly maxLeakPx: number;
  readonly passed: boolean;
}

/**
 * Mathematically audits a WeatherShaderPlan to prove 0px weather leak outside the indoor window mask.
 */
export function verifyZeroIndoorRainLeak(plan: WeatherShaderPlan): IndoorLeakAuditResult {
  if (!plan.isIndoor) {
    return {
      isIndoor: false,
      checkedCount: plan.particles.length,
      leakedCount: 0,
      maxLeakPx: 0,
      passed: true,
    };
  }

  if (!plan.clipToWindowMask || !plan.renderBehindArchitectureLayer) {
    return {
      isIndoor: true,
      checkedCount: plan.particles.length,
      leakedCount: Math.max(1, plan.particles.length),
      maxLeakPx: Infinity,
      passed: false,
    };
  }

  const mask = plan.windowMaskRect;
  if (!mask) {
    const leaked = plan.particles.length;
    return {
      isIndoor: true,
      checkedCount: plan.particles.length,
      leakedCount: leaked,
      maxLeakPx: leaked > 0 ? Infinity : 0,
      passed: leaked === 0,
    };
  }

  const left = mask.x;
  const top = mask.y;
  const right = mask.x + mask.width;
  const bottom = mask.y + mask.height;

  let leakedCount = 0;
  let maxLeakPx = 0;

  for (const p of plan.particles) {
    const x1 = p.x;
    const y1 = p.y;
    const x2 = p.x + p.dx;
    const y2 = p.y + p.dy;

    const leak = Math.max(
      0,
      left - x1,
      x1 - right,
      top - y1,
      y1 - bottom,
      left - x2,
      x2 - right,
      top - y2,
      y2 - bottom,
    );

    if (leak > 0) {
      leakedCount += 1;
      if (leak > maxLeakPx) maxLeakPx = leak;
    }
  }

  return {
    isIndoor: true,
    checkedCount: plan.particles.length,
    leakedCount,
    maxLeakPx: Math.round(maxLeakPx * 1000) / 1000,
    passed: leakedCount === 0 && maxLeakPx === 0 && plan.indoorRainLeakPx === 0,
  };
}
