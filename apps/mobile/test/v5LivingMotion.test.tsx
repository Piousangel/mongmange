import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const foleyCalls: string[] = [];

vi.mock('../src/audio/v5FoleyRegistry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/audio/v5FoleyRegistry')>();
  return {
    ...actual,
    playFoley: vi.fn(async (id: string) => {
      foleyCalls.push(id);
      return true;
    }),
    stopFoley: vi.fn(() => true),
    stopAllAmbientStems: vi.fn(() => 0),
  };
});

vi.mock('../src/ui/motion/reanimatedSafe', () => ({
  REANIMATED_RUNTIME_AVAILABLE: true,
  ReanimatedView: ({ children, testID, style }: Record<string, unknown>) =>
    React.createElement(
      'div',
      {
        'data-reanimated': 'view',
        'data-testid': testID as string | undefined,
        style: Array.isArray(style)
          ? Object.assign({}, ...style.filter(Boolean))
          : (style as React.CSSProperties),
      },
      children as React.ReactNode,
    ),
  useSafeSharedValue: <T,>(initial: T) => ({ value: initial }),
  useSafeAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
  safeWithSpring: <T,>(toValue: T) => toValue,
  safeWithTiming: <T,>(toValue: T) => toValue,
  safeWithRepeat: <T,>(anim: T) => anim,
  safeCancelAnimation: () => undefined,
}));

vi.mock('../src/ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => ({
    Canvas: ({ children, pointerEvents }: Record<string, unknown>) =>
      React.createElement(
        'div',
        { 'data-skia': 'canvas', 'data-pointer-events': String(pointerEvents ?? '') },
        children as React.ReactNode,
      ),
    Group: ({ children, clip }: Record<string, unknown>) =>
      React.createElement(
        'div',
        { 'data-skia': 'group', 'data-clipped': clip ? 'true' : 'false' },
        children as React.ReactNode,
      ),
    Rect: ({ children }: Record<string, unknown>) =>
      React.createElement('div', { 'data-skia': 'rect' }, children as React.ReactNode),
    LinearGradient: () => React.createElement('div', { 'data-skia': 'gradient' }),
    RadialGradient: ({ c, r, colors }: Record<string, unknown>) =>
      React.createElement('div', {
        'data-skia': 'radial-gradient',
        'data-center': JSON.stringify(c),
        'data-radius': String(r),
        'data-colors': JSON.stringify(colors),
      }),
    Path: ({ path, style, color }: Record<string, unknown>) =>
      React.createElement('div', {
        'data-skia': 'path',
        'data-path': String(path),
        'data-style': String(style ?? ''),
        'data-color': String(color ?? ''),
      }),
    vec: (x: number, y: number) => ({ x, y }),
    rect: (x: number, y: number, width: number, height: number) => ({ x, y, width, height }),
  }),
}));

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 32, left: 0, right: 0 }),
}));

vi.mock('react-native', () => {
  const mk =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) =>
      React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-a11y-label': rest.accessibilityLabel as string | undefined,
          style: Array.isArray(style)
            ? Object.assign({}, ...style.filter(Boolean))
            : (style as React.CSSProperties),
        },
        children as React.ReactNode,
      );
  return {
    Image: mk('img'),
    View: mk('div'),
    Text: mk('span'),
    TextInput: mk('input'),
    Pressable: mk('button'),
    ScrollView: mk('div'),
    StatusBar: mk('meta'),
    StyleSheet: { create: <T,>(s: T) => s, absoluteFillObject: {} },
    useWindowDimensions: () => ({ width: 412, height: 915, scale: 3, fontScale: 1 }),
  };
});

import { getEntitlementState } from '../src/v5/entitlements';
import { containsObscureHanja } from '../src/v5/lexicon';
import { HanokEstateScreen } from '../src/v5/HanokEstateScreen';
import {
  CHARACTER_POSE_IDS,
  POSE_PROCEDURAL_FALLBACKS,
  V5_MULTI_POSE_SPRITE_SLOTS,
  V5_MULTIPOSE_RUNTIME_SPEC,
  clearCharacterPosePackOverrides,
  getUniqueCharacterPoseSources,
  hasDedicatedPoseSprite,
  registerCharacterPosePack,
  resolveCharacterPoseSlot,
} from '../src/v5/motion/characterPoseSlots';
import { LIVING_MOTION_COPY, pickRotatingMotionWhisper } from '../src/v5/motion/motionCopy';
import {
  BREATH_EXHALE_SCALE_X,
  BREATH_EXHALE_SCALE_Y,
  BREATH_INHALE_SCALE_X,
  BREATH_INHALE_SCALE_Y,
  EAR_TILT_MAX_DEG,
  HOP_BOUNDS_MAX_X,
  HOP_BOUNDS_MIN_X,
  HOP_MAX_INTERVAL_MS,
  HOP_MIN_INTERVAL_MS,
  HOP_PEAK_HEIGHT_DP,
  NAP_BREATH_CYCLE_MS,
  NAP_IDLE_TIMEOUT_MS,
  NAP_POSE_SCALE_X,
  NAP_POSE_SCALE_Y,
  NAP_POSE_TRANSLATE_Y,
  TAP_SQUASH_SCALE_X,
  TAP_SQUASH_SCALE_Y,
  clampHopTargetX,
  computeBottomPivotOffsetY,
  computeBrushRhythmParams,
  computeContactShadowTransform,
  computeDirectionTiltDeg,
  computeNextHopIntervalMs,
  pickNextHopTargetX,
} from '../src/v5/motion/useLivingCharacterMotion';
import {
  DOOR_LATTICE_PARALLAX_FACTOR,
  SlidingDoorTransition,
  computeDoorParallaxOffset,
} from '../src/v5/components/SlidingDoorTransition';
import {
  LANTERN_GLOW_MARU_COLORS,
  LANTERN_GLOW_OPACITY_MAX,
  LANTERN_GLOW_OPACITY_MIN,
  LANTERN_GLOW_ZONES,
  POND_RIPPLE_LIFETIME_MS,
  POND_RIPPLE_RING_COUNT,
  TACTILE_BURST_LIFETIME_MS,
  TactileJuiceLayer,
  WIND_CHIME_PENDULUM_SEQUENCE_DEG,
  computeBurstParticles,
  computeKitchenEmberParticles,
  computeKitchenSteamWisps,
  computeLanternRadialGlowSpec,
  computePondRippleRings,
  isLanternGlowZone,
} from '../src/v5/components/TactileJuiceLayer';
import { computeSkiaWeatherRenderPlan } from '../src/v5/components/SkiaWeatherLayer';

describe('v5.0 Deepcraft Axis 1 — Living 60fps Motion, Tactile Juice & Multi-Pose Sprite Slots', () => {
  beforeEach(() => {
    foleyCalls.length = 0;
    clearCharacterPosePackOverrides();
  });

  it('locks 60fps breathing squash-stretch, bottom-pivot grounding, and 18s nap parameters', () => {
    expect(BREATH_INHALE_SCALE_Y).toBe(1.032);
    expect(BREATH_INHALE_SCALE_X).toBe(0.978);
    expect(BREATH_EXHALE_SCALE_Y).toBe(0.985);
    expect(BREATH_EXHALE_SCALE_X).toBe(1.016);

    // Bottom-pivot keeps feet planted: stretch (scaleY > 1) shifts slightly up (-y), squash (scaleY < 1) shifts down (+y)
    expect(computeBottomPivotOffsetY(BREATH_INHALE_SCALE_Y, 150)).toBeLessThan(0);
    expect(computeBottomPivotOffsetY(BREATH_EXHALE_SCALE_Y, 150)).toBeGreaterThan(0);
    expect(computeBottomPivotOffsetY(1, 150)).toBe(0);

    // 18-second idle nap spec
    expect(NAP_IDLE_TIMEOUT_MS).toBe(18_000);
    expect(NAP_BREATH_CYCLE_MS).toBe(4200);
    expect(NAP_POSE_SCALE_Y).toBe(0.92);
    expect(NAP_POSE_SCALE_X).toBe(1.05);
    expect(NAP_POSE_TRANSLATE_Y).toBe(6);

    // Tap jelly squash
    expect(TAP_SQUASH_SCALE_X).toBe(1.12);
    expect(TAP_SQUASH_SCALE_Y).toBe(0.88);
  });

  it('binds all 18 Wave A multi-pose sprites (idle|blink|happy|eat|nap|walk) with baseline_y_px=464, anchor=0.5/0.90625, and ZERO scaleX: -1', () => {
    expect(CHARACTER_POSE_IDS).toEqual(['idle', 'blink', 'happy', 'eat', 'nap', 'walk']);
    expect(V5_MULTIPOSE_RUNTIME_SPEC.baselineYPx).toBe(464);
    expect(V5_MULTIPOSE_RUNTIME_SPEC.anchor).toEqual({ x: 0.5, y: 0.90625 });
    expect(V5_MULTIPOSE_RUNTIME_SPEC.allowHorizontalFlip).toBe(false);
    expect(V5_MULTIPOSE_RUNTIME_SPEC.spriteCount).toBe(18);
    expect(Object.keys(V5_MULTI_POSE_SPRITE_SLOTS)).toEqual([
      'mongmang',
      'poksom',
      'jolgu',
      'ppogwin',
      'dotolryeong',
    ]);

    // Wave A sprite counts per friend: mongmang=6, poksom/jolgu/ppogwin/dotolryeong=3 each (total 18 unique WebP)
    expect(getUniqueCharacterPoseSources('mongmang')).toHaveLength(6);
    expect(getUniqueCharacterPoseSources('poksom')).toHaveLength(3);
    expect(getUniqueCharacterPoseSources('jolgu')).toHaveLength(3);
    expect(getUniqueCharacterPoseSources('ppogwin')).toHaveLength(3);
    expect(getUniqueCharacterPoseSources('dotolryeong')).toHaveLength(3);

    // Every pose resolves cleanly with allowHorizontalFlip=false and locked baseline_y_px=464
    for (const friendId of ['mongmang', 'poksom', 'jolgu', 'ppogwin', 'dotolryeong'] as const) {
      for (const pose of CHARACTER_POSE_IDS) {
        const slot = resolveCharacterPoseSlot(friendId, pose);
        expect(slot.source).toBeTruthy();
        expect(slot.allowHorizontalFlip).toBe(false);
        expect(slot.baselineYPx).toBe(464);
        expect(slot.anchor).toEqual({ x: 0.5, y: 0.90625 });
        expect(slot.procedural.scaleX).toBeGreaterThan(0);
        expect(slot.procedural.scaleY).toBeGreaterThan(0);
        expect(Math.abs(slot.procedural.rotateDeg)).toBeLessThanOrEqual(EAR_TILT_MAX_DEG);
      }
      expect(hasDedicatedPoseSprite(friendId, 'idle')).toBe(true);
      expect(hasDedicatedPoseSprite(friendId, 'blink')).toBe(true);
      expect(hasDedicatedPoseSprite(friendId, 'happy')).toBe(true);
      expect(hasDedicatedPoseSprite(friendId, 'eat')).toBe(true);
      expect(hasDedicatedPoseSprite(friendId, 'nap')).toBe(true);
    }

    // Mongmang has all 6 dedicated poses including curious_tilt for walk
    expect(hasDedicatedPoseSprite('mongmang', 'walk')).toBe(true);
    expect(hasDedicatedPoseSprite('poksom', 'walk')).toBe(false);

    // 3-pose friend mappings: happy/eat share happy_react, blink/nap share cozy_blink (or cozy_sleep for jolgu)
    expect(resolveCharacterPoseSlot('poksom', 'happy').source).toBe(
      resolveCharacterPoseSlot('poksom', 'eat').source,
    );
    expect(resolveCharacterPoseSlot('poksom', 'blink').source).toBe(
      resolveCharacterPoseSlot('poksom', 'nap').source,
    );
    expect(resolveCharacterPoseSlot('jolgu', 'blink').source).toBe(
      resolveCharacterPoseSlot('jolgu', 'nap').source,
    );

    // Runtime 1-line override still swaps cleanly
    const mockWalkSprite = 99901;
    registerCharacterPosePack('poksom', { walk: mockWalkSprite });
    expect(hasDedicatedPoseSprite('poksom', 'walk')).toBe(true);
    const poksomWalk = resolveCharacterPoseSlot('poksom', 'walk');
    expect(poksomWalk.isDedicatedSprite).toBe(true);
    expect(poksomWalk.source).toBe(mockWalkSprite);
    expect(poksomWalk.allowHorizontalFlip).toBe(false);
    expect(poksomWalk.procedural).toEqual(POSE_PROCEDURAL_FALLBACKS.idle);

    // Static source scan: ZERO `scaleX: -1` anywhere under src/v5/motion or src/v5/components
    const scanDirs = [
      path.resolve(__dirname, '../src/v5/motion'),
      path.resolve(__dirname, '../src/v5/components'),
    ];
    for (const dir of scanDirs) {
      for (const entry of readdirSync(dir)) {
        if (!entry.endsWith('.ts') && !entry.endsWith('.tsx')) continue;
        const src = readFileSync(path.join(dir, entry), 'utf8');
        expect(src, `${entry} must never horizontally flip via scaleX: -1`).not.toMatch(
          /scaleX\s*:\s*-\s*1\b/,
        );
      }
    }
  });

  it('keeps autonomous hops inside [-34dp..+34dp] every 6–11s with parabolic -14dp jump and inverse contact shadow', () => {
    expect(HOP_BOUNDS_MIN_X).toBe(-34);
    expect(HOP_BOUNDS_MAX_X).toBe(34);
    expect(HOP_MIN_INTERVAL_MS).toBe(6000);
    expect(HOP_MAX_INTERVAL_MS).toBe(11000);
    expect(HOP_PEAK_HEIGHT_DP).toBe(-14);

    expect(clampHopTargetX(-80)).toBe(-34);
    expect(clampHopTargetX(80)).toBe(34);

    let currentX = 0;
    for (let step = 1; step <= 25; step++) {
      const interval = computeNextHopIntervalMs(step);
      expect(interval).toBeGreaterThanOrEqual(6000);
      expect(interval).toBeLessThanOrEqual(11000);

      const nextX = pickNextHopTargetX(currentX, step);
      expect(nextX).toBeGreaterThanOrEqual(-34);
      expect(nextX).toBeLessThanOrEqual(34);

      const tilt = computeDirectionTiltDeg(nextX - currentX);
      expect(Math.abs(tilt)).toBeLessThanOrEqual(EAR_TILT_MAX_DEG);
      currentX = nextX;
    }

    // Contact shadow shrinks & softens monotonically as jump height rises from 0 to -14dp
    const groundShadow = computeContactShadowTransform(0, false);
    const midAirShadow = computeContactShadowTransform(-7, false);
    const peakAirShadow = computeContactShadowTransform(-14, false);
    expect(groundShadow.scaleX).toBe(1);
    expect(groundShadow.opacity).toBe(1);
    expect(midAirShadow.scaleX).toBeLessThan(groundShadow.scaleX);
    expect(peakAirShadow.scaleX).toBeLessThan(midAirShadow.scaleX);
    expect(peakAirShadow.opacity).toBeLessThan(midAirShadow.opacity);

    // Nap widens contact shadow slightly while curled
    const napShadow = computeContactShadowTransform(0, true);
    expect(napShadow.scaleX).toBeGreaterThan(groundShadow.scaleX);
  });

  it('couples Gesture.Pan brush velocity to tactile rhythm & emits golden dust/heart bursts cleanly', () => {
    const slow = computeBrushRhythmParams(18, 60, 10);
    const fast = computeBrushRhythmParams(64, 780, 120);
    expect(fast.intensity).toBeGreaterThan(slow.intensity);
    expect(fast.foleyIntervalMs).toBeLessThan(slow.foleyIntervalMs);
    expect(fast.scaleX).toBeGreaterThan(1);
    expect(fast.scaleY).toBeLessThan(1);
    expect(Math.abs(fast.tiltDeg)).toBeLessThanOrEqual(EAR_TILT_MAX_DEG);

    const patParticles = computeBurstParticles(
      { id: 1, kind: 'pat', x: 200, y: 400, createdAtMs: 1000, intensity: 1 },
      1200,
      false,
    );
    expect(patParticles.length).toBeGreaterThanOrEqual(6);
    expect(patParticles.some((p) => p.kind === 'heart')).toBe(true);
    expect(patParticles.some((p) => p.kind === 'dot')).toBe(true);

    // Expired bursts emit 0 particles
    const expired = computeBurstParticles(
      { id: 1, kind: 'pat', x: 200, y: 400, createdAtMs: 1000 },
      1000 + TACTILE_BURST_LIFETIME_MS + 10,
      false,
    );
    expect(expired).toHaveLength(0);
  });

  it('computes kitchen embers, cauldron steam, parallax sliding doors, indoor lantern glow, yard pendulum chime, and pond ripples', () => {
    // Kitchen embers & steam
    const embers = computeKitchenEmberParticles(1.5, 412, 915, false);
    const embersLow = computeKitchenEmberParticles(1.5, 412, 915, true);
    expect(embers.length).toBeGreaterThan(embersLow.length);
    const steam = computeKitchenSteamWisps(1.5, 412, 915, false);
    expect(steam.length).toBeGreaterThanOrEqual(4);
    expect(steam[0]!.path).toContain('C ');

    // Parallax sliding door offset
    expect(DOOR_LATTICE_PARALLAX_FACTOR).toBeGreaterThan(1);
    expect(computeDoorParallaxOffset(0, 206)).toBeGreaterThan(206);
    expect(computeDoorParallaxOffset(1, 206)).toBe(0);

    const doorHtml = renderToStaticMarkup(
      React.createElement(SlidingDoorTransition, {
        active: true,
        durationMs: 360,
        viewportWidth: 412,
        direction: 'west',
        zoneLabelKo: '부엌',
      }),
    );
    expect(doorHtml).toContain('data-testid="sliding-door-lattice-left"');
    expect(doorHtml).toContain('data-testid="sliding-door-lattice-right"');

    // Indoor hanji lantern glow strictly in maru / sarang / kitchen, gentle non-flickering opacity range
    expect(LANTERN_GLOW_ZONES).toEqual(['maru', 'sarang', 'kitchen']);
    expect(isLanternGlowZone('maru')).toBe(true);
    expect(isLanternGlowZone('sarang')).toBe(true);
    expect(isLanternGlowZone('kitchen')).toBe(true);
    expect(isLanternGlowZone('yard')).toBe(false);
    expect(isLanternGlowZone('pond')).toBe(false);
    expect(LANTERN_GLOW_OPACITY_MIN).toBeGreaterThanOrEqual(0.1);
    expect(LANTERN_GLOW_OPACITY_MAX).toBeLessThanOrEqual(0.35);

    // Yard brass wind chime damped pendulum strictly decays to 0deg
    expect(WIND_CHIME_PENDULUM_SEQUENCE_DEG[WIND_CHIME_PENDULUM_SEQUENCE_DEG.length - 1]).toBe(0);
    for (let i = 1; i < WIND_CHIME_PENDULUM_SEQUENCE_DEG.length; i++) {
      expect(Math.abs(WIND_CHIME_PENDULUM_SEQUENCE_DEG[i]!)).toBeLessThan(
        Math.abs(WIND_CHIME_PENDULUM_SEQUENCE_DEG[i - 1]!),
      );
    }

    // Pond concentric ripples expand across 3 staggered rings
    const rings = computePondRippleRings({ id: 7, x: 180, y: 520, createdAtMs: 1000 }, 1500);
    expect(rings).toHaveLength(POND_RIPPLE_RING_COUNT);
    expect(rings[0]!.rx).toBeGreaterThan(rings[2]!.rx);
    expect(
      computePondRippleRings({ id: 7, x: 180, y: 520, createdAtMs: 1000 }, 1000 + POND_RIPPLE_LIFETIME_MS + 10),
    ).toHaveLength(0);

    // Drifting indoor rain maintains 0px indoor leak across animation phases
    for (const driftPhaseSec of [0, 0.7, 2.3, 9.9]) {
      const plan = computeSkiaWeatherRenderPlan({
        weather: 'rain',
        isIndoor: true,
        viewportWidth: 360,
        viewportHeight: 780,
        driftPhaseSec,
      });
      const wr = plan.windowRect!;
      for (const p of plan.particles) {
        expect(p.x).toBeGreaterThanOrEqual(wr.x);
        expect(p.x + p.slantX).toBeGreaterThanOrEqual(wr.x);
        expect(p.x + p.slantX).toBeLessThanOrEqual(wr.x + wr.width);
        expect(p.y).toBeGreaterThanOrEqual(wr.y);
        expect(p.y + p.length).toBeLessThanOrEqual(wr.y + wr.height);
      }
    }
  });

  it('mounts living motion & room-specific tactile layers cleanly across Hanok zones with easy Korean copy', () => {
    // Easy Korean copy check (0 obscure hanja)
    for (const line of [
      ...LIVING_MOTION_COPY.petWhispers,
      ...LIVING_MOTION_COPY.brushWhispers,
      LIVING_MOTION_COPY.napWhisper,
      LIVING_MOTION_COPY.wakeWhisper,
      LIVING_MOTION_COPY.windChimeWhisper,
      LIVING_MOTION_COPY.pondRippleWhisper,
      LIVING_MOTION_COPY.kitchenMunchWhisper,
    ]) {
      expect(containsObscureHanja(line)).toBe(false);
    }
    expect(pickRotatingMotionWhisper(LIVING_MOTION_COPY.petWhispers, 0)).toBe(
      LIVING_MOTION_COPY.petWhispers[0],
    );

    const keyEnt = getEntitlementState({ hanokKey: true });

    // Maru: borderless Skia RadialGradient lantern glow anchored at floor lantern (x≈91%, y≈60%, edge alpha 0.0)
    const maruLantern = computeLanternRadialGlowSpec('maru', 412, 915);
    expect(maruLantern).not.toBeNull();
    expect(maruLantern!.cx).toBeCloseTo(412 * 0.91, 0);
    expect(maruLantern!.cy).toBeCloseTo(915 * 0.60, 0);
    expect(maruLantern!.colors).toEqual(LANTERN_GLOW_MARU_COLORS);
    expect(maruLantern!.colors[2]).toContain('0.0)');

    const maruHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, { initialZone: 'maru', entitlements: keyEnt }),
    );
    expect(maruHtml).toContain('data-testid="hanji-lantern-glow-maru"');
    expect(maruHtml).toContain('data-skia="radial-gradient"');
    expect(maruHtml).not.toContain('border-radius:98px');
    expect(maruHtml).toContain('data-testid="diorama-ground-shadow"');
    expect(maruHtml).toContain('data-testid="diorama-wink-highlight"');

    // Kitchen: hanji lantern glow + Skia embers/steam layer
    const kitchenHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, { initialZone: 'kitchen', entitlements: keyEnt }),
    );
    expect(kitchenHtml).toContain('data-testid="hanji-lantern-glow-kitchen"');
    expect(kitchenHtml).toContain('data-testid="tactile-juice-skia-layer"');

    // Yard: interactive brass wind chime, NO indoor lantern glow
    const yardHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, { initialZone: 'yard', entitlements: keyEnt }),
    );
    expect(yardHtml).toContain('data-testid="yard-brass-wind-chime"');
    expect(yardHtml).not.toContain('data-testid="hanji-lantern-glow-yard"');

    // Pond: interactive water touch surface + Skia ripple rendering
    const pondHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, { initialZone: 'pond', entitlements: keyEnt }),
    );
    expect(pondHtml).toContain('data-testid="pond-water-touch-surface"');

    // Direct TactileJuiceLayer with active bursts + pond ripples renders Skia paths
    const activeJuiceHtml = renderToStaticMarkup(
      React.createElement(TactileJuiceLayer, {
        zoneId: 'pond',
        viewportWidth: 412,
        viewportHeight: 915,
        bursts: [{ id: 1, kind: 'pat', x: 200, y: 400, createdAtMs: Date.now() - 100 }],
        pondRipples: [{ id: 2, x: 210, y: 520, createdAtMs: Date.now() - 250 }],
      }),
    );
    expect(activeJuiceHtml).toContain('data-testid="tactile-juice-skia-layer"');
    expect(activeJuiceHtml).toContain('data-skia="path"');
  });
});
