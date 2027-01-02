// v5.0 Deepcraft Axis 1 — Tactile Juice & Room-Atmosphere Living Layer
// - Warm golden Skia dust & heart bursts on pat/brush/eat + finger-drag warmth trail.
// - Kitchen hearth rising Skia embers (불티) & cauldron steam wisps (가마솥 김).
// - Indoor hanji lantern slow warm breathing glow (maru / sarang / kitchen — strictly non-flickering).
// - Yard interactive brass wind chime with damped pendulum swing + real `wind_chime_brass` foley.
// - Pond interactive water touch surface with concentric Skia ripples at exact (x, y) + `pond_ripple_plop` foley.
// - C1 Bridgeless Worklet Guard: every useSafeAnimatedStyle callback begins with `'worklet';`.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import {
  ReanimatedView,
  safeCancelAnimation,
  safeWithRepeat,
  safeWithSpring,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { getSkiaRuntime } from '../../ui/v4/skiaRuntimeSafe';
import { LIVING_MOTION_COPY } from '../motion/motionCopy';
import {
  safeEasingInOutSine,
  safeEasingOutCubic,
  safeWithSequence,
  safeWithTimingEased,
  triggerTactileHaptic,
} from '../motion/reanimatedExtras';
import type { HanokZoneId } from '../types';
import { getPropSource } from '../v5HanokAssets';

export type TactileBurstKind = 'pat' | 'brush' | 'eat' | 'wake' | 'chime';

export interface TactileBurstEvent {
  readonly id: number;
  readonly kind: TactileBurstKind;
  readonly x: number;
  readonly y: number;
  readonly createdAtMs: number;
  readonly intensity?: number;
}

export interface PondRippleEvent {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly createdAtMs: number;
}

export const TACTILE_BURST_LIFETIME_MS = 780 as const;
export const POND_RIPPLE_LIFETIME_MS = 1150 as const;
export const POND_RIPPLE_RING_COUNT = 3 as const;

export const LANTERN_GLOW_ZONES: readonly HanokZoneId[] = ['maru', 'sarang', 'kitchen'] as const;
export const LANTERN_GLOW_OPACITY_MIN = 0.16 as const;
export const LANTERN_GLOW_OPACITY_MAX = 0.28 as const;
export const LANTERN_GLOW_CYCLE_MS = 3600 as const;

export interface LanternRadialGlowSpec {
  readonly cx: number;
  readonly cy: number;
  readonly radius: number;
  readonly colors: readonly [string, string, string];
  readonly positions: readonly [number, number, number];
}

export const LANTERN_GLOW_MARU_COLORS: readonly [string, string, string] = [
  'rgba(255, 214, 138, 0.22)',
  'rgba(255, 214, 138, 0.06)',
  'rgba(255, 214, 138, 0.0)',
] as const;

export const LANTERN_GLOW_KITCHEN_COLORS: readonly [string, string, string] = [
  'rgba(255, 178, 102, 0.22)',
  'rgba(255, 178, 102, 0.06)',
  'rgba(255, 178, 102, 0.0)',
] as const;

export function computeLanternRadialGlowSpec(
  zoneId: HanokZoneId,
  viewportWidth: number,
  viewportHeight: number,
): LanternRadialGlowSpec | null {
  if (!isLanternGlowZone(zoneId) || viewportWidth <= 0 || viewportHeight <= 0) return null;
  const radius = Math.round(Math.min(viewportWidth, viewportHeight) * 0.42);
  if (zoneId === 'kitchen') {
    return {
      cx: Math.round(viewportWidth * 0.36 * 10) / 10,
      cy: Math.round(viewportHeight * 0.66 * 10) / 10,
      radius,
      colors: LANTERN_GLOW_KITCHEN_COLORS,
      positions: [0, 0.52, 1],
    };
  }
  if (zoneId === 'sarang') {
    return {
      cx: Math.round(viewportWidth * 0.24 * 10) / 10,
      cy: Math.round(viewportHeight * 0.56 * 10) / 10,
      radius,
      colors: LANTERN_GLOW_MARU_COLORS,
      positions: [0, 0.52, 1],
    };
  }
  // maru: anchored directly onto the right-hand hanji floor lantern (x ≈ 91%, y ≈ 60%)
  return {
    cx: Math.round(viewportWidth * 0.91 * 10) / 10,
    cy: Math.round(viewportHeight * 0.60 * 10) / 10,
    radius,
    colors: LANTERN_GLOW_MARU_COLORS,
    positions: [0, 0.52, 1],
  };
}

/** Damped pendulum swing angles (degrees) for Yard brass wind chime */
export const WIND_CHIME_PENDULUM_SEQUENCE_DEG: readonly number[] = [
  16, -11.5, 7.5, -4.2, 1.8, 0,
] as const;

export function isLanternGlowZone(zoneId: HanokZoneId): boolean {
  return (LANTERN_GLOW_ZONES as readonly string[]).includes(zoneId);
}

export interface ComputedDustParticle {
  readonly key: string;
  readonly kind: 'dot' | 'heart';
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly color: string;
  readonly opacity: number;
}

export function computeBurstParticles(
  burst: TactileBurstEvent,
  nowMs: number,
  lowTierGpu = false,
): readonly ComputedDustParticle[] {
  const age = nowMs - burst.createdAtMs;
  if (age < 0 || age >= TACTILE_BURST_LIFETIME_MS) return [];

  const t = age / TACTILE_BURST_LIFETIME_MS;
  const easeOut = 1 - (1 - t) * (1 - t);
  const fade = Math.max(0, 1 - t * 1.05);
  const intensity = Math.max(0.5, Math.min(1.4, burst.intensity ?? 1));

  const baseCount =
    burst.kind === 'brush'
      ? 4
      : burst.kind === 'eat'
        ? 6
        : burst.kind === 'chime'
          ? 5
          : 9;
  const count = lowTierGpu ? Math.max(2, Math.floor(baseCount / 2)) : baseCount;
  const out: ComputedDustParticle[] = [];

  for (let i = 0; i < count; i++) {
    const angle = ((i / count) * Math.PI * 2) + ((burst.id * 0.73) % 1.4);
    const spread = (18 + (i % 3) * 14) * intensity;
    const driftUp = (26 + (i % 4) * 12) * easeOut;
    const x = burst.x + Math.cos(angle) * spread * easeOut;
    const y = burst.y + Math.sin(angle) * spread * 0.45 * easeOut - driftUp;
    const isHeart = (burst.kind === 'pat' || burst.kind === 'wake') && i % 3 === 0;
    const alpha = Math.round(fade * (isHeart ? 0.88 : 0.82) * 100) / 100;
    const color = isHeart
      ? `rgba(244, 152, 118, ${alpha})`
      : burst.kind === 'eat'
        ? `rgba(255, 206, 112, ${alpha})`
        : `rgba(255, 224, 140, ${alpha})`;

    out.push({
      key: `b-${burst.id}-${i}`,
      kind: isHeart ? 'heart' : 'dot',
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      radius: isHeart ? 5.2 - t * 1.4 : 2.6 + (i % 2) * 1.2 - t * 0.9,
      color,
      opacity: alpha,
    });
  }
  return out;
}

export interface ComputedEmberParticle {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly color: string;
}

export function computeKitchenEmberParticles(
  phaseSec: number,
  viewportWidth: number,
  viewportHeight: number,
  lowTierGpu = false,
): readonly ComputedEmberParticle[] {
  if (viewportWidth <= 0 || viewportHeight <= 0) return [];
  const count = lowTierGpu ? 5 : 11;
  const baseX = viewportWidth * 0.36;
  const spanX = viewportWidth * 0.34;
  const startY = viewportHeight * 0.72;
  const riseSpan = viewportHeight * 0.28;
  const out: ComputedEmberParticle[] = [];

  for (let i = 0; i < count; i++) {
    const speed = 0.24 + (i % 4) * 0.07;
    const life = ((phaseSec * speed) + (i * 0.19)) % 1;
    const sway = Math.sin(life * Math.PI * 3 + i * 1.7) * (8 + (i % 3) * 4);
    const x = baseX + ((i * 29) % 100) / 100 * spanX + sway;
    const y = startY - life * riseSpan;
    const fade = life < 0.18 ? life / 0.18 : 1 - (life - 0.18) / 0.82;
    const alpha = Math.max(0.05, Math.min(0.85, Math.round(fade * 0.82 * 100) / 100));
    const color =
      i % 3 === 0
        ? `rgba(255, 198, 96, ${alpha})`
        : i % 3 === 1
          ? `rgba(255, 146, 74, ${alpha})`
          : `rgba(255, 224, 148, ${alpha})`;

    out.push({
      id: i,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      radius: Math.max(1.2, 2.7 - life * 1.3),
      color,
    });
  }
  return out;
}

export interface ComputedSteamWisp {
  readonly id: number;
  readonly path: string;
  readonly color: string;
  readonly strokeWidth: number;
}

export function computeKitchenSteamWisps(
  phaseSec: number,
  viewportWidth: number,
  viewportHeight: number,
  lowTierGpu = false,
): readonly ComputedSteamWisp[] {
  if (viewportWidth <= 0 || viewportHeight <= 0) return [];
  const count = lowTierGpu ? 2 : 4;
  const originX = viewportWidth * 0.56;
  const originY = viewportHeight * 0.59;
  const out: ComputedSteamWisp[] = [];

  for (let i = 0; i < count; i++) {
    const life = ((phaseSec * 0.22) + i * 0.27) % 1;
    const offsetX = (i - (count - 1) / 2) * 18;
    const baseY = originY - life * 58;
    const curl = Math.sin(life * Math.PI * 2 + i) * 10;
    const fade = life < 0.2 ? life / 0.2 : 1 - (life - 0.2) / 0.8;
    const alpha = Math.max(0.04, Math.min(0.38, Math.round(fade * 0.34 * 100) / 100));

    const x0 = originX + offsetX;
    const y0 = baseY;
    const cx1 = x0 - curl;
    const cy1 = y0 - 16;
    const cx2 = x0 + curl;
    const cy2 = y0 - 32;
    const x3 = x0 - curl * 0.4;
    const y3 = y0 - 46;

    out.push({
      id: i,
      path: `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x3.toFixed(1)} ${y3.toFixed(1)}`,
      color: `rgba(255, 249, 238, ${alpha})`,
      strokeWidth: 2.2 + (1 - life) * 1.4,
    });
  }
  return out;
}

export interface ComputedPondRippleRing {
  readonly key: string;
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  readonly strokeWidth: number;
  readonly color: string;
}

export function computePondRippleRings(
  ripple: PondRippleEvent,
  nowMs: number,
): readonly ComputedPondRippleRing[] {
  const age = nowMs - ripple.createdAtMs;
  if (age < 0 || age >= POND_RIPPLE_LIFETIME_MS) return [];
  const out: ComputedPondRippleRing[] = [];

  for (let r = 0; r < POND_RIPPLE_RING_COUNT; r++) {
    const delayMs = r * 140;
    const ringAge = age - delayMs;
    const ringSpan = POND_RIPPLE_LIFETIME_MS - delayMs;
    if (ringAge <= 0 || ringSpan <= 0) continue;
    const t = Math.min(1, ringAge / ringSpan);
    const ease = 1 - (1 - t) * (1 - t);
    const rx = 10 + ease * (56 - r * 8);
    const ry = 3.2 + ease * (16 - r * 2.2);
    const alpha = Math.max(0, Math.round((1 - t) * (0.62 - r * 0.12) * 100) / 100);

    out.push({
      key: `pr-${ripple.id}-${r}`,
      cx: ripple.x,
      cy: ripple.y,
      rx: Math.round(rx * 10) / 10,
      ry: Math.round(ry * 10) / 10,
      strokeWidth: Math.max(0.9, 2.2 - t * 1.1),
      color: `rgba(232, 246, 244, ${alpha})`,
    });
  }
  return out;
}

function buildHeartSvgPath(cx: number, cy: number, size: number): string {
  const s = Math.max(2, size);
  const topY = cy - s * 0.25;
  const bottomY = cy + s * 0.85;
  return [
    `M ${cx.toFixed(1)} ${bottomY.toFixed(1)}`,
    `C ${(cx - s * 1.2).toFixed(1)} ${(cy + s * 0.15).toFixed(1)}, ${(cx - s * 1.1).toFixed(1)} ${(topY - s * 0.7).toFixed(1)}, ${cx.toFixed(1)} ${topY.toFixed(1)}`,
    `C ${(cx + s * 1.1).toFixed(1)} ${(topY - s * 0.7).toFixed(1)}, ${(cx + s * 1.2).toFixed(1)} ${(cy + s * 0.15).toFixed(1)}, ${cx.toFixed(1)} ${bottomY.toFixed(1)}`,
    'Z',
  ].join(' ');
}

function buildEllipsePath(cx: number, cy: number, rx: number, ry: number): string {
  return `M ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} Q ${cx.toFixed(1)} ${(cy - ry).toFixed(1)} ${(cx + rx).toFixed(1)} ${cy.toFixed(1)} Q ${cx.toFixed(1)} ${(cy + ry).toFixed(1)} ${(cx - rx).toFixed(1)} ${cy.toFixed(1)}`;
}

function buildDotPath(cx: number, cy: number, r: number): string {
  return buildEllipsePath(cx, cy, r, r);
}

export interface TactileJuiceLayerProps {
  readonly zoneId: HanokZoneId;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly topInset?: number;
  readonly lowTierGpu?: boolean;
  readonly interactiveEnabled?: boolean;
  readonly bursts: readonly TactileBurstEvent[];
  readonly pondRipples: readonly PondRippleEvent[];
  readonly windChimeTriggerSeq?: number;
  readonly onWindChimeRing?: () => void;
  readonly onPondSurfaceTap?: (x: number, y: number) => void;
}

export function TactileJuiceLayer({
  zoneId,
  viewportWidth,
  viewportHeight,
  topInset = 10,
  lowTierGpu = false,
  interactiveEnabled = true,
  bursts,
  pondRipples,
  windChimeTriggerSeq = 0,
  onWindChimeRing,
  onPondSurfaceTap,
}: TactileJuiceLayerProps) {
  const [tickNow, setTickNow] = useState<number>(() => Date.now());
  const startTimeRef = useRef<number>(Date.now());
  const skia = getSkiaRuntime();

  const lanternPulse = useSafeSharedValue<number>(LANTERN_GLOW_OPACITY_MIN);
  const chimeAngleDeg = useSafeSharedValue<number>(0);

  const showLanternGlow = isLanternGlowZone(zoneId);
  const showKitchenHearth = zoneId === 'kitchen';
  const showWindChime = zoneId === 'yard' && interactiveEnabled;
  const showPondTouch = zoneId === 'pond' && interactiveEnabled;

  // Gentle non-flickering hanji lantern breath (maru / sarang / kitchen)
  useEffect(() => {
    if (!showLanternGlow) {
      safeCancelAnimation(lanternPulse);
      lanternPulse.value = 0;
      return;
    }
    const half = Math.round(LANTERN_GLOW_CYCLE_MS / 2);
    lanternPulse.value = LANTERN_GLOW_OPACITY_MIN;
    lanternPulse.value = safeWithRepeat(
      safeWithSequence(
        safeWithTimingEased(LANTERN_GLOW_OPACITY_MAX, { duration: half, easing: safeEasingInOutSine }),
        safeWithTimingEased(LANTERN_GLOW_OPACITY_MIN, { duration: half, easing: safeEasingInOutSine }),
      ),
      -1,
      false,
    );
    return () => {
      safeCancelAnimation(lanternPulse);
    };
  }, [lanternPulse, showLanternGlow]);

  // Reset wind chime angle cleanly on zone change
  useEffect(() => {
    if (zoneId !== 'yard') {
      safeCancelAnimation(chimeAngleDeg);
      chimeAngleDeg.value = 0;
    }
  }, [chimeAngleDeg, zoneId]);

  // Drive smooth ~30fps particle tick ONLY while bursts, ripples, or kitchen embers are active
  const hasLiveSkiaMotion = showKitchenHearth || bursts.length > 0 || pondRipples.length > 0;
  useEffect(() => {
    if (!hasLiveSkiaMotion || !skia) return;
    const interval = setInterval(() => {
      setTickNow(Date.now());
    }, lowTierGpu ? 50 : 33);
    return () => clearInterval(interval);
  }, [hasLiveSkiaMotion, lowTierGpu, skia]);

  const triggerWindChimePendulum = useCallback(() => {
    chimeAngleDeg.value = safeWithSequence(
      safeWithTimingEased(WIND_CHIME_PENDULUM_SEQUENCE_DEG[0]!, { duration: 180, easing: safeEasingOutCubic }),
      safeWithTimingEased(WIND_CHIME_PENDULUM_SEQUENCE_DEG[1]!, { duration: 240, easing: safeEasingInOutSine }),
      safeWithTimingEased(WIND_CHIME_PENDULUM_SEQUENCE_DEG[2]!, { duration: 230, easing: safeEasingInOutSine }),
      safeWithTimingEased(WIND_CHIME_PENDULUM_SEQUENCE_DEG[3]!, { duration: 210, easing: safeEasingInOutSine }),
      safeWithTimingEased(WIND_CHIME_PENDULUM_SEQUENCE_DEG[4]!, { duration: 190, easing: safeEasingInOutSine }),
      safeWithSpring(WIND_CHIME_PENDULUM_SEQUENCE_DEG[5]!, { damping: 14, stiffness: 150 }),
    );
  }, [chimeAngleDeg]);

  useEffect(() => {
    if (zoneId === 'yard' && windChimeTriggerSeq > 0) {
      triggerWindChimePendulum();
    }
  }, [triggerWindChimePendulum, windChimeTriggerSeq, zoneId]);

  const handleWindChimePress = useCallback(() => {
    void playFoley('wind_chime_brass', { loop: false });
    void triggerTactileHaptic('light');
    triggerWindChimePendulum();
    onWindChimeRing?.();
  }, [onWindChimeRing, triggerWindChimePendulum]);

  const pondBandTop = Math.round(viewportHeight * 0.44);
  const pondBandHeight = Math.round(viewportHeight * 0.28);

  const handlePondPress = useCallback(
    (ev: GestureResponderEvent) => {
      const localX = ev?.nativeEvent?.locationX;
      const localY = ev?.nativeEvent?.locationY;
      const tapX =
        typeof localX === 'number' && Number.isFinite(localX)
          ? localX
          : Math.round(viewportWidth * 0.5);
      const tapY =
        typeof localY === 'number' && Number.isFinite(localY)
          ? pondBandTop + localY
          : Math.round(viewportHeight * 0.65);

      void playFoley('pond_ripple_plop', { loop: false });
      void triggerTactileHaptic('soft');
      onPondSurfaceTap?.(tapX, tapY);
    },
    [onPondSurfaceTap, pondBandTop, viewportHeight, viewportWidth],
  );

  // C1 Bridgeless Worklet Animated Styles (explicit 'worklet'; directive)
  // Maps lanternPulse [0.16..0.28] to smooth [0.74..1.0] breath multiplier over borderless RadialGradient
  const lanternGlowStyle = useSafeAnimatedStyle(() => {
    'worklet';
    const span = 0.12;
    const norm = Math.max(0, Math.min(1, (lanternPulse.value - 0.16) / span));
    return {
      opacity: 0.74 + norm * 0.26,
    };
  });

  const windChimeSwingStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [
        { translateY: -28 },
        { rotate: `${chimeAngleDeg.value}deg` },
        { translateY: 28 },
      ],
    };
  });

  const canRenderSkia =
    Boolean(skia) &&
    Number.isFinite(viewportWidth) &&
    Number.isFinite(viewportHeight) &&
    viewportWidth > 0 &&
    viewportHeight > 0 &&
    hasLiveSkiaMotion;

  const phaseSec = (tickNow - startTimeRef.current) / 1000;
  const embers = showKitchenHearth
    ? computeKitchenEmberParticles(phaseSec, viewportWidth, viewportHeight, lowTierGpu)
    : [];
  const steamWisps = showKitchenHearth
    ? computeKitchenSteamWisps(phaseSec, viewportWidth, viewportHeight, lowTierGpu)
    : [];

  const allBurstParticles: ComputedDustParticle[] = [];
  for (const b of bursts) {
    allBurstParticles.push(...computeBurstParticles(b, tickNow, lowTierGpu));
  }

  const allRippleRings: ComputedPondRippleRing[] = [];
  for (const rp of pondRipples) {
    allRippleRings.push(...computePondRippleRings(rp, tickNow));
  }

  const lanternGlowSpec = showLanternGlow
    ? computeLanternRadialGlowSpec(zoneId, viewportWidth, viewportHeight)
    : null;
  const canRenderLanternRadial = Boolean(
    lanternGlowSpec && skia && typeof skia.RadialGradient === 'function',
  );

  return (
    <>
      {/* Indoor Hanji Lantern Borderless Skia RadialGradient Glow (maru / sarang / kitchen) */}
      {showLanternGlow ? (
        <ReanimatedView
          testID={`hanji-lantern-glow-${zoneId}`}
          pointerEvents="none"
          style={[styles.lanternGlowOverlay, lanternGlowStyle]}
        >
          {canRenderLanternRadial && skia && skia.RadialGradient && lanternGlowSpec ? (
            <skia.Canvas style={styles.canvas} pointerEvents="none">
              <skia.Rect x={0} y={0} width={viewportWidth} height={viewportHeight}>
                <skia.RadialGradient
                  c={skia.vec(lanternGlowSpec.cx, lanternGlowSpec.cy)}
                  r={lanternGlowSpec.radius}
                  colors={lanternGlowSpec.colors}
                  positions={lanternGlowSpec.positions}
                />
              </skia.Rect>
            </skia.Canvas>
          ) : null}
        </ReanimatedView>
      ) : null}

      {/* Pond Water Touch Band (behind character & chips so it never intercepts character/UI taps) */}
      {showPondTouch ? (
        <Pressable
          testID="pond-water-touch-surface"
          accessibilityRole="button"
          accessibilityLabel={LIVING_MOTION_COPY.pondRippleA11y}
          onPress={handlePondPress}
          style={[
            styles.pondTouchBand,
            {
              top: pondBandTop,
              height: pondBandHeight,
            },
          ]}
        />
      ) : null}

      {/* Skia Particle Overlay (golden bursts, hearts, kitchen embers & steam, pond concentric ripples) */}
      {canRenderSkia && skia ? (
        <View
          testID="tactile-juice-skia-layer"
          pointerEvents="none"
          style={styles.skiaOverlay}
        >
          <skia.Canvas style={styles.canvas} pointerEvents="none">
            {steamWisps.map((wisp) => (
              <skia.Path
                key={`steam-${wisp.id}`}
                path={wisp.path}
                color={wisp.color}
                style="stroke"
                strokeWidth={wisp.strokeWidth}
                strokeCap="round"
              />
            ))}
            {embers.map((ember) => (
              <skia.Path
                key={`ember-${ember.id}`}
                path={buildDotPath(ember.x, ember.y, ember.radius)}
                color={ember.color}
                style="fill"
              />
            ))}
            {allRippleRings.map((ring) => (
              <skia.Path
                key={ring.key}
                path={buildEllipsePath(ring.cx, ring.cy, ring.rx, ring.ry)}
                color={ring.color}
                style="stroke"
                strokeWidth={ring.strokeWidth}
                strokeCap="round"
              />
            ))}
            {allBurstParticles.map((p) => (
              <skia.Path
                key={p.key}
                path={
                  p.kind === 'heart'
                    ? buildHeartSvgPath(p.x, p.y, p.radius)
                    : buildDotPath(p.x, p.y, p.radius)
                }
                color={p.color}
                style="fill"
              />
            ))}
          </skia.Canvas>
        </View>
      ) : null}

      {/* Yard Interactive Brass Wind Chime Pendulum */}
      {showWindChime ? (
        <Pressable
          testID="yard-brass-wind-chime"
          accessibilityRole="button"
          accessibilityLabel={LIVING_MOTION_COPY.windChimeA11y}
          hitSlop={10}
          onPress={handleWindChimePress}
          style={[
            styles.windChimeAnchor,
            {
              top: Math.max(topInset, 10) + 116,
            },
          ]}
        >
          <ReanimatedView style={[styles.windChimeBody, windChimeSwingStyle]}>
            <Image
              source={getPropSource('brass_wind_chime')}
              resizeMode="contain"
              style={styles.windChimeImage}
            />
          </ReanimatedView>
        </Pressable>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  lanternGlowOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 4,
  },
  pondTouchBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 11,
  },
  skiaOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 12,
  },
  canvas: {
    flex: 1,
  },
  windChimeAnchor: {
    position: 'absolute',
    right: 16,
    width: 58,
    height: 68,
    alignItems: 'center',
    justifyContent: 'flex-start',
    zIndex: 13,
  },
  windChimeBody: {
    width: 56,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  windChimeImage: {
    width: 54,
    height: 62,
  },
});
