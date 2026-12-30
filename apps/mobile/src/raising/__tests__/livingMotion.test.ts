// Phase 7 Living Staging & Physics Choreography Engine — Fail-Before-Fix TDD.
// Note: Lives under apps/mobile/src/ so zero raw Hangul string literals are used (i18n-static compliant).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-opacity': flat.opacity !== undefined ? String(flat.opacity) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
          role: rest.accessibilityRole as string | undefined,
        },
        children as React.ReactNode,
      );
    };
  class MockAnimatedValue {
    private val: number;
    constructor(v: number) {
      this.val = v;
    }
    setValue(v: number) {
      this.val = v;
    }
    stopAnimation() {
      return undefined;
    }
    interpolate() {
      return this.val;
    }
  }
  const noopAnim = () => ({ start: (cb?: () => void) => cb?.(), stop: () => undefined });
  return {
    AccessibilityInfo: {
      addEventListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    Animated: {
      Value: MockAnimatedValue,
      View: renderEl('div'),
      timing: noopAnim,
      spring: noopAnim,
      delay: noopAnim,
      sequence: noopAnim,
      parallel: noopAnim,
      stagger: noopAnim,
      loop: noopAnim,
    },
    Easing: {
      sin: (t: number) => t,
      quad: (t: number) => t * t,
      cubic: (t: number) => t * t * t,
      back: () => (t: number) => t,
      inOut: (fn: (t: number) => number) => fn,
      out: (fn: (t: number) => number) => fn,
      in: (fn: (t: number) => number) => fn,
    },
    Image: renderEl('img'),
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
    PanResponder: {
      create: (cfg: Record<string, unknown>) => ({ panHandlers: cfg }),
    },
    Platform: { OS: 'ios', select: (m: Record<string, unknown>) => m.ios ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: renderEl('div'),
    Share: { share: vi.fn().mockResolvedValue({ action: 'sharedAction' }) },
    StyleSheet: {
      create: <T,>(s: T) => s,
      flatten,
      hairlineWidth: 1,
      absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
      absoluteFillObject: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    },
    Text: renderEl('span'),
    TextInput: renderEl('input'),
    View: renderEl('div'),
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

vi.mock('../../feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../../render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
}));

vi.mock('../../ui/type', () => ({
  KText: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement('span', { 'data-testid': testID }, children),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
}));

vi.mock('../../screens/phase1/phase1Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../screens/phase1/phase1Assets')>();
  return {
    ...actual,
    getPhase1SceneSource: (id: string) => ({ uri: `mock://phase1/${id}` }),
    getOutingPostcardImage: (dest: string) => ({ uri: `mock://postcard/${dest}` }),
  };
});

vi.mock('../../screens/phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../screens/phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

import {
  LIVING_SPRING_PRESETS,
  LIVING_SPRING_PRESET_IDS,
  MAX_INK_TRAIL_BUFFER,
  MAX_PET_PARTICLES,
  MIN_LIVING_COOLDOWN_MS,
  computeBojagiFoldPhysics,
  computeDiurnalLightAtmosphere,
  computeInkGrindStrokePhysics,
  computePetPhysicsResponse,
  computeSealStampPhysics,
  createLivingMotionController,
  resolveLivingSpringPreset,
  type InkTrailAfterimage,
} from '../livingMotion';
import { createRitualChoreographer } from '../ritualChoreography';
import { createPhase1RaisingStore } from '../raisingStore';
import { evaluateGrowthState } from '../growthBranching';
import { scheduleDayFriendVisits } from '../friendVisits';
import { getOutingStatus } from '../bojagiOuting';
import { Phase1RaisingShell } from '../../screens/phase1/Phase1RaisingShell';
import { InkSealAlbumSheet } from '../../screens/phase1/InkSealAlbumSheet';
import { RefreshmentCareSheet } from '../../screens/phase1/RefreshmentCareSheet';
import { HanjiMemoryArchiveSheet } from '../HanjiMemoryArchiveSheet';
import { NightInkstoneRitualView } from '../../screens/phase2/NightInkstoneRitualView';
import { NightHanjiSlumberView } from '../../screens/phase2/NightHanjiSlumberView';
import {
  HanjiCrossfadeStage,
  InkstoneWatercolorBloomLayer,
  NightLanternBreathLayer,
} from '../../screens/phase2/AmbientCraftLayers';
import { BojagiOutingView, OutingReturnPostcardView } from '../../screens/phase1/BojagiOutingView';
import { MaruHomeView } from '../../screens/phase1/MaruHomeView';
import {
  BojagiFoldLivingLayer,
  DiurnalAtmosphereBreathLayer,
  HanjiPageUnfoldStage,
  MaruPetLivingOverlay,
  SealStampLivingOverlay,
} from '../LivingStagingOverlay';
import { setLanguagePref } from '../../i18n';

const MOBILE_ROOT = path.resolve(__dirname, '../../..');

describe('Phase 7 Living Motion Pure Physics Engine', () => {
  afterEach(() => {
    setLanguagePref('ko');
    vi.restoreAllMocks();
  });

  it('defines all 7 spring presets with 3-stage Disney arc (anticipation -> impact -> settle) and strict reduceMotion opacity fallback', () => {
    const expectedIds = [
      'petSquash',
      'earTailRecoil',
      'inkRipple',
      'bojagiFold',
      'sealStamp',
      'hanjiPageUnfold',
      'twilightBreath',
    ] as const;

    expect(LIVING_SPRING_PRESET_IDS).toEqual(expectedIds);

    for (const id of expectedIds) {
      const normal = resolveLivingSpringPreset(id, false);
      expect(normal.id).toBe(id);
      expect(normal.isReducedMotionFallback).toBe(false);
      expect(normal.tension).toBeGreaterThan(0);
      expect(normal.friction).toBeGreaterThan(0);
      expect(normal.mass).toBeGreaterThan(0);
      expect(normal.durationMs).toBeGreaterThan(0);
      expect(normal.overshootCap).toBeGreaterThanOrEqual(0);
      expect(normal.overshootCap).toBeLessThanOrEqual(0.25);

      // 3-stage Disney arc integrity
      expect(normal.arc.anticipation.durationMs).toBeGreaterThan(0);
      expect(normal.arc.impact.durationMs).toBeGreaterThan(0);
      expect(normal.arc.settle.durationMs).toBeGreaterThan(0);

      // reduceMotion=true strict fallback contract
      const reduced = resolveLivingSpringPreset(id, true);
      expect(reduced.isReducedMotionFallback).toBe(true);
      expect(reduced.scaleDelta).toBe(0);
      expect(reduced.translateDelta).toBe(0);
      expect(reduced.overshootCap).toBe(0);
      expect(reduced.opacityDurationMs).toBeLessThanOrEqual(220);
      expect(reduced.arc.anticipation.scaleX).toBe(1);
      expect(reduced.arc.anticipation.scaleY).toBe(1);
      expect(reduced.arc.impact.scaleX).toBe(1);
      expect(reduced.arc.impact.scaleY).toBe(1);
      expect(reduced.arc.settle.scaleX).toBe(1);
      expect(reduced.arc.settle.scaleY).toBe(1);
      expect(reduced.arc.impact.translateY).toBe(0);
      expect(reduced.arc.impact.rotateDeg).toBe(0);
    }

    // Direct catalog access matches expected keys
    expect(Object.keys(LIVING_SPRING_PRESETS).sort()).toEqual([...expectedIds].sort());

    // Prototype pollution / unknown preset ID fails closed safely
    const unknown = resolveLivingSpringPreset('__proto__', false);
    expect(unknown.id).toBe('petSquash');
    const unknownReduced = resolveLivingSpringPreset('constructor', true);
    expect(unknownReduced.isReducedMotionFallback).toBe(true);
    expect(unknownReduced.scaleDelta).toBe(0);
  });

  it('computes volume-preserving squash & stretch, clamped gaze vector, delayed ear/tail recoil, and <=6 deterministic warmth particles for pet physics', () => {
    const bounds = { x: 40, y: 200, width: 300, height: 240 };
    const rightResp = computePetPhysicsResponse(310, 260, bounds, false, 7);
    const repeatResp = computePetPhysicsResponse(310, 260, bounds, false, 7);

    // Deterministic output (zero Math.random drift)
    expect(rightResp).toEqual(repeatResp);

    // Gaze clamped in [-1, 1] and points right/up
    expect(rightResp.gazeX).toBeGreaterThan(0.5);
    expect(rightResp.gazeX).toBeLessThanOrEqual(1);
    expect(rightResp.gazeY).toBeLessThan(0);
    expect(rightResp.gazeY).toBeGreaterThanOrEqual(-1);

    // Volume preservation: scaleX * scaleY ~= 1
    expect(Math.abs(rightResp.scaleX * rightResp.scaleY - 1)).toBeLessThan(0.015);
    expect(Math.abs(rightResp.arc.anticipation.scaleX * rightResp.arc.anticipation.scaleY - 1)).toBeLessThan(0.015);
    expect(Math.abs(rightResp.arc.impact.scaleX * rightResp.arc.impact.scaleY - 1)).toBeLessThan(0.015);

    // Secondary motion delays (ear reacts before brush-tail)
    expect(rightResp.earDelayMs).toBeGreaterThan(0);
    expect(rightResp.tailDelayMs).toBeGreaterThan(rightResp.earDelayMs);
    expect(Math.abs(rightResp.earRecoilDeg)).toBeGreaterThan(0);
    expect(Math.abs(rightResp.tailRecoilDeg)).toBeGreaterThan(0);

    // Warm hanji particles strictly bounded <= 6
    expect(MAX_PET_PARTICLES).toBe(6);
    expect(rightResp.particles.length).toBeGreaterThan(0);
    expect(rightResp.particles.length).toBeLessThanOrEqual(MAX_PET_PARTICLES);
    for (const p of rightResp.particles) {
      expect(Number.isFinite(p.dx)).toBe(true);
      expect(Number.isFinite(p.dy)).toBe(true);
      expect(p.size).toBeGreaterThan(0);
    }

    // reduceMotion=true disables particles & transform delta, keeps warm glow opacity fade <= 220ms
    const reduced = computePetPhysicsResponse(310, 260, bounds, true, 7);
    expect(reduced.isReducedMotionFallback).toBe(true);
    expect(reduced.scaleX).toBe(1);
    expect(reduced.scaleY).toBe(1);
    expect(reduced.earRecoilDeg).toBe(0);
    expect(reduced.tailRecoilDeg).toBe(0);
    expect(reduced.particles).toHaveLength(0);
    expect(reduced.warmGlowOpacity).toBeGreaterThan(0);
    expect(reduced.opacityDurationMs).toBeLessThanOrEqual(220);
  });

  it('defends computePetPhysicsResponse against adversarial NaN, Infinity, and negative/zero bounds', () => {
    const nanResp = computePetPhysicsResponse(Number.NaN, Number.POSITIVE_INFINITY, { x: 0, y: 0, width: -100, height: 0 }, false);
    expect(Number.isFinite(nanResp.gazeX)).toBe(true);
    expect(Number.isFinite(nanResp.gazeY)).toBe(true);
    expect(nanResp.gazeX).toBeGreaterThanOrEqual(-1);
    expect(nanResp.gazeX).toBeLessThanOrEqual(1);
    expect(Math.abs(nanResp.scaleX * nanResp.scaleY - 1)).toBeLessThan(0.015);
    expect(nanResp.particles.length).toBeLessThanOrEqual(MAX_PET_PARTICLES);

    const extremeResp = computePetPhysicsResponse(1e9, -1e9, { x: 0, y: 0, width: 200, height: 200 }, false);
    expect(extremeResp.gazeX).toBe(1);
    expect(extremeResp.gazeY).toBe(-1);
  });

  it('computes ink-grind watercolor ripple & ring-buffered brush trails capped at 8 entries with adversarial input defense', () => {
    expect(MAX_INK_TRAIL_BUFFER).toBe(8);

    const slow = computeInkGrindStrokePhysics(120, 1, false);
    const fast = computeInkGrindStrokePhysics(1400, 3, false);

    expect(fast.rippleRadiusPx).toBeGreaterThan(slow.rippleRadiusPx);
    expect(fast.inkOpacity).toBeGreaterThan(slow.inkOpacity);
    expect(fast.inkOpacity).toBeLessThanOrEqual(0.6);
    expect(fast.arc.anticipation.durationMs).toBeGreaterThan(0);
    expect(fast.arc.impact.durationMs).toBeGreaterThan(0);
    expect(fast.arc.settle.durationMs).toBeGreaterThan(0);

    // Ring buffer never exceeds 8 entries across 25 strokes
    let trails: readonly InkTrailAfterimage[] = [];
    for (let i = 1; i <= 25; i += 1) {
      const res = computeInkGrindStrokePhysics(320 + i * 25, i, false, trails);
      trails = res.brushTrails;
      expect(trails.length).toBeLessThanOrEqual(MAX_INK_TRAIL_BUFFER);
    }
    expect(trails).toHaveLength(MAX_INK_TRAIL_BUFFER);
    expect(trails[0]!.strokeIndex).toBe(18);
    expect(trails[trails.length - 1]!.strokeIndex).toBe(25);

    // reduceMotion=true clears brush trails and falls back to soft opacity <= 220ms
    const reduced = computeInkGrindStrokePhysics(900, 2, true, trails);
    expect(reduced.isReducedMotionFallback).toBe(true);
    expect(reduced.brushTrails).toHaveLength(0);
    expect(reduced.rippleRadiusPx).toBe(0);
    expect(reduced.opacityDurationMs).toBeLessThanOrEqual(220);

    // Adversarial velocity / strokeIndex
    const bad = computeInkGrindStrokePhysics(Number.NaN, Number.NEGATIVE_INFINITY, false);
    expect(Number.isFinite(bad.rippleRadiusPx)).toBe(true);
    expect(Number.isFinite(bad.inkOpacity)).toBe(true);
    expect(bad.brushTrails.length).toBeLessThanOrEqual(MAX_INK_TRAIL_BUFFER);

    const huge = computeInkGrindStrokePhysics(1e12, 999999, false);
    expect(huge.normalizedVelocity).toBe(1);
    expect(huge.rippleRadiusPx).toBeLessThanOrEqual(110);
  });

  it('computes elastic refreshment bounce and 4-corner bojagi cloth fold easing with reduceMotion fallback', () => {
    const offer = computeBojagiFoldPhysics('refreshment_offer', 2, false);
    expect(Math.abs(offer.bounceScaleX * offer.bounceScaleY - 1)).toBeLessThan(0.015);
    expect(offer.warmthHaloOpacity).toBeGreaterThan(0);

    const tying = computeBojagiFoldPhysics('tying', 3, false);
    expect(tying.corners).toHaveLength(4);
    expect(tying.corners.map((c) => c.corner)).toEqual([
      'topLeft',
      'topRight',
      'bottomLeft',
      'bottomRight',
    ]);
    // 4 corners fold inward with distinct staggered delays
    expect(tying.corners[0]!.translateX).toBeGreaterThan(0);
    expect(tying.corners[1]!.translateX).toBeLessThan(0);
    expect(tying.corners[3]!.delayMs).toBeGreaterThan(tying.corners[0]!.delayMs);

    const departing = computeBojagiFoldPhysics('departing', 2, false);
    expect(departing.departureLiftY).toBeLessThan(0);

    // reduceMotion=true disables transforms and keeps gentle opacity <= 220ms
    const reduced = computeBojagiFoldPhysics('tying', 3, true);
    expect(reduced.isReducedMotionFallback).toBe(true);
    expect(reduced.bounceScaleX).toBe(1);
    expect(reduced.bounceScaleY).toBe(1);
    expect(reduced.departureLiftY).toBe(0);
    expect(reduced.opacityDurationMs).toBeLessThanOrEqual(220);
    for (const c of reduced.corners) {
      expect(c.translateX).toBe(0);
      expect(c.translateY).toBe(0);
      expect(c.rotateDeg).toBe(0);
    }

    // Adversarial inputs
    const unknownPhase = computeBojagiFoldPhysics('invalid_phase' as 'idle', Number.NaN, false);
    expect(unknownPhase.phase).toBe('idle');
    expect(unknownPhase.corners).toHaveLength(4);
  });

  it('computes 3-stage seal stamp ink-bleed ring and bounded hanji archive page unfold stagger', () => {
    const stamp = computeSealStampPhysics('seal_outing_gyeongju', false, 18);
    expect(stamp.seal.anticipationLiftY).toBeLessThan(0);
    expect(Math.abs(stamp.seal.impactScaleX * stamp.seal.impactScaleY - 1)).toBeLessThan(0.015);
    expect(stamp.seal.inkBleedRing.endScale).toBeGreaterThan(stamp.seal.inkBleedRing.startScale);
    expect(stamp.seal.inkBleedRing.peakOpacity).toBeGreaterThan(0.15);
    expect(Math.abs(stamp.seal.settleRotationDeg)).toBeLessThanOrEqual(2.5);

    // Archive unfold stagger is capped at maxStaggerItems <= 8 even for 18 items
    expect(stamp.hanjiPage.staggerMs).toBeGreaterThan(0);
    expect(stamp.hanjiPage.maxStaggerItems).toBeLessThanOrEqual(8);
    expect(stamp.hanjiPage.itemSpecs).toHaveLength(18);
    expect(stamp.hanjiPage.itemSpecs[17]!.delayMs).toBe(
      stamp.hanjiPage.itemSpecs[stamp.hanjiPage.maxStaggerItems - 1]!.delayMs,
    );

    // reduceMotion=true
    const reduced = computeSealStampPhysics('seal_outing_gyeongju', true, 12);
    expect(reduced.isReducedMotionFallback).toBe(true);
    expect(reduced.seal.anticipationLiftY).toBe(0);
    expect(reduced.seal.impactScaleX).toBe(1);
    expect(reduced.seal.impactScaleY).toBe(1);
    expect(reduced.seal.settleRotationDeg).toBe(0);
    expect(reduced.hanjiPage.staggerMs).toBe(0);
    expect(reduced.opacityDurationMs).toBeLessThanOrEqual(220);
    for (const item of reduced.hanjiPage.itemSpecs) {
      expect(item.translateY).toBe(0);
      expect(item.delayMs).toBe(0);
    }
  });

  it('computes organic day -> twilight -> night diurnal light atmosphere with reduceMotion fallback', () => {
    const day = computeDiurnalLightAtmosphere(11, false);
    const twilight = computeDiurnalLightAtmosphere(18, false);
    const night = computeDiurnalLightAtmosphere(22.5, false);

    expect(day.phase).toBe('day');
    expect(twilight.phase).toBe('twilight');
    expect(night.phase).toBe('night');

    expect(day.tintHex).not.toBe(twilight.tintHex);
    expect(twilight.tintHex).not.toBe(night.tintHex);
    expect(day.colorTempK).toBeGreaterThan(twilight.colorTempK);
    expect(night.breathCycleMs).toBeGreaterThan(day.breathCycleMs);
    expect(day.breathAmplitude).toBeGreaterThan(0);

    // Phase-name resolution for screen transitions
    expect(computeDiurnalLightAtmosphere('night_ritual', false).phase).toBe('night');
    expect(computeDiurnalLightAtmosphere('night_slumber', false).phase).toBe('night');
    expect(computeDiurnalLightAtmosphere('twilight', false).phase).toBe('twilight');
    expect(computeDiurnalLightAtmosphere('maru', false).phase).toBe('day');

    // reduceMotion=true disables breath amplitude & caps transition <= 220ms
    const reducedNight = computeDiurnalLightAtmosphere(22, true);
    expect(reducedNight.isReducedMotionFallback).toBe(true);
    expect(reducedNight.breathAmplitude).toBe(0);
    expect(reducedNight.transitionDurationMs).toBeLessThanOrEqual(220);

    // Adversarial inputs
    const bad = computeDiurnalLightAtmosphere(Number.NaN, false);
    expect(bad.phase).toBe('day');
    expect(Number.isFinite(bad.tintOpacity)).toBe(true);
  });

  it('enforces rapid-spam cooldown, single-trigger audio/haptic sync, quietMode mute, K3 109 0ms halt, and idempotent unmount disposal', () => {
    let nowMs = 10_000;
    const hapticCalls: string[] = [];
    const audioCalls: string[] = [];
    const timers = new Map<number, () => void>();
    let nextTimerId = 1;

    const choreographer = createRitualChoreographer({
      platform: () => 'ios',
      now: () => nowMs,
      isReduceMotion: () => false,
      setTimeout: (fn) => {
        const id = nextTimerId++;
        timers.set(id, fn);
        return id as unknown as ReturnType<typeof setTimeout>;
      },
      clearTimeout: (id) => {
        timers.delete(id as unknown as number);
      },
      setInterval: (fn) => {
        const id = nextTimerId++;
        timers.set(id, fn);
        return id as unknown as ReturnType<typeof setInterval>;
      },
      clearInterval: (id) => {
        timers.delete(id as unknown as number);
      },
      dispatchHaptic: (pulse) => {
        hapticCalls.push(pulse.phase);
        return true;
      },
      playOneshotAudio: (profile) => {
        audioCalls.push(profile.assetKey);
        return { dispose: () => undefined };
      },
      createAmbienceStream: () => null,
    });

    const controller = createLivingMotionController({
      now: () => nowMs,
      choreographer,
      setTimeout: (fn) => {
        const id = nextTimerId++;
        timers.set(id, fn);
        return id as unknown as ReturnType<typeof setTimeout>;
      },
      clearTimeout: (id) => {
        timers.delete(id as unknown as number);
      },
    });

    // Invalid timestamp rejected fail-closed
    const invalid = controller.triggerInteraction('maru_pet', { nowMs: Number.NaN });
    expect(invalid.accepted).toBe(false);
    expect(invalid.reason).toBe('invalid_timestamp');

    // First pet triggers brush_pet audio/haptic ONCE (no duplicate)
    const first = controller.triggerInteraction('maru_pet', {
      nowMs,
      reduceMotion: false,
      quietMode: false,
      audioEnabled: true,
      hapticsEnabled: true,
      syncChoreographer: true,
    });
    expect(first.accepted).toBe(true);
    expect(first.choreographyTriggered).toBe(true);
    expect(audioCalls).toEqual(['pet_hum']);

    // Rapid spam within cooldown rejected (zero double haptics/audio)
    nowMs += Math.max(10, MIN_LIVING_COOLDOWN_MS - 40);
    const spam = controller.triggerInteraction('maru_pet', {
      nowMs,
      syncChoreographer: true,
    });
    expect(spam.accepted).toBe(false);
    expect(spam.reason).toBe('cooldown');
    expect(audioCalls).toHaveLength(1);

    // quietMode=true suppresses choreographer audio & haptics completely
    nowMs += 1_000;
    const quietRes = controller.triggerInteraction('ink_grind', {
      nowMs,
      quietMode: true,
      syncChoreographer: true,
    });
    expect(quietRes.accepted).toBe(true);
    expect(quietRes.choreographyTriggered).toBe(false);
    expect(audioCalls).toHaveLength(1);

    // Register stop handles and ink trails, then trigger K3 109 crisis halt (0ms)
    let stoppedCount = 0;
    controller.registerStopHandle(() => {
      stoppedCount += 1;
    });
    nowMs += 500;
    controller.recordInkGrind(640, 1, false);
    expect(controller.getState().inkTrailCount).toBe(1);

    controller.onCrisisGuardTriggered();
    expect(stoppedCount).toBe(1);
    expect(controller.getState().inkTrailCount).toBe(0);
    expect(controller.getState().activeTimerCount).toBe(0);
    expect(controller.getState().crisisHalted).toBe(true);
    expect(choreographer.getState().activePulseTimerCount).toBe(0);

    // Unmount disposal is 100% idempotent
    controller.dispose();
    controller.dispose();
    controller.dispose();
    expect(controller.getState().disposed).toBe(true);
    expect(controller.getState().activeTimerCount).toBe(0);
    expect(controller.getState().activeStopHandleCount).toBe(0);
  });

  it('cancels managed timeouts on K3 crisis halt and never fires stale callbacks after disposal', () => {
    const fired: string[] = [];
    const pending = new Map<number, () => void>();
    let seq = 1;

    const ctrl = createLivingMotionController({
      now: () => 50_000,
      setTimeout: (fn) => {
        const id = seq++;
        pending.set(id, fn);
        return id as unknown as ReturnType<typeof setTimeout>;
      },
      clearTimeout: (id) => {
        pending.delete(id as unknown as number);
      },
    });

    ctrl.scheduleManagedTimeout(() => fired.push('should-not-fire'), 250);
    expect(ctrl.getState().activeTimerCount).toBe(1);

    ctrl.onCrisisGuardTriggered();
    expect(ctrl.getState().activeTimerCount).toBe(0);
    expect(pending.size).toBe(0);

    // Scheduling after crisis halt is a no-op
    ctrl.scheduleManagedTimeout(() => fired.push('blocked'), 100);
    expect(ctrl.getState().activeTimerCount).toBe(0);
    expect(fired).toEqual([]);

    // Resetting crisis halt allows fresh scheduling, then dispose cancels cleanly
    ctrl.resetCrisisHalt();
    ctrl.scheduleManagedTimeout(() => fired.push('after-dispose'), 100);
    expect(ctrl.getState().activeTimerCount).toBe(1);
    ctrl.dispose();
    expect(ctrl.getState().activeTimerCount).toBe(0);
    expect(pending.size).toBe(0);
    expect(fired).toEqual([]);
  });

  it('handles reduceMotion and quietMode across all diurnal hours and prototype-pollution edge keys', () => {
    expect(computeDiurnalLightAtmosphere(9, false).phase).toBe('day');
    expect(computeDiurnalLightAtmosphere(17.5, false).phase).toBe('twilight');
    expect(computeDiurnalLightAtmosphere(1.5, false).phase).toBe('night');
    expect(computeDiurnalLightAtmosphere(-2, false).phase).toBe('night');
    expect(computeDiurnalLightAtmosphere('__proto__', false).phase).toBe('day');

    const badSeal = computeSealStampPhysics('', false, Number.NaN);
    expect(badSeal.sealId).toBe('seal_default');
    expect(badSeal.hanjiPage.itemSpecs).toHaveLength(0);

    const badBojagi = computeBojagiFoldPhysics('__proto__' as 'idle', -10, false);
    expect(badBojagi.phase).toBe('idle');
    expect(badBojagi.itemCount).toBe(0);
  });
});

describe('Phase 7 Real App Wiring & Zero-Policy-Regression Checks', () => {
  afterEach(() => {
    setLanguagePref('ko');
  });

  it('renders all 5 wired living staging surfaces across Maru, Bojagi/Postcard, Night Ritual/Slumber, Seal Album, Archive, and Shell', () => {
    const store = createPhase1RaisingStore();
    const state = store.getState();
    const nowMs = Date.UTC(2026, 11, 30, 9, 0, 0); // 18:00 KST twilight
    const growth = evaluateGrowthState({
      cumulativeDays: state.care.activeDayKeys.length,
      affinity: state.care.affinity,
      previousStage: state.growthStage,
      lockedBranch: state.lockedBranch,
      seasonalBranchOverride: state.seasonalBranchOverride,
    });
    const dayVisits = scheduleDayFriendVisits({
      ledger: state.friendVisits,
      recentRefreshmentId: state.care.recentRefreshmentId,
      companionMeetCounts: state.outingArchive.companionMeetCounts,
      nowMs,
      tzOffsetMin: 540,
      quiet: false,
    });
    const outingStatus = getOutingStatus(state.activeOuting, nowMs);

    const maruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth,
        teaAroma: state.care.teaAroma,
        heartWarmth: state.care.heartWarmth,
        dayVisits,
        outingStatus,
        activeReactionLine: null,
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    expect(maruHtml).toContain('phase7-maru-pet-zone');
    expect(maruHtml).toContain('phase7-maru-pet-living-overlay');

    const ritualHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'celadon',
        initialGrindStrokes: 1,
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(ritualHtml).toContain('phase7-ink-grind-living-layer');

    const slumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: state,
        entry: {
          dateKey: '2026-12-30',
          stoneId: 'indigo',
          grindStrokes: 2,
          whisperText: 'quiet night',
          ambientId: 'eaves_rain',
          linkedFriendId: null,
          linkedDestinationId: null,
          createdAtMs: nowMs,
        },
        onSelectAmbient: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(slumberHtml).toContain('phase7-diurnal-atmosphere-layer');

    const bojagiHtml = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus,
        outingArchive: state.outingArchive,
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(bojagiHtml).toContain('phase7-bojagi-fold-layer');

    const postcardHtml = renderToStaticMarkup(
      React.createElement(OutingReturnPostcardView, {
        receipt: null,
        fallbackDestinationId: 'gyeongju',
        appliedSeal: {
          sealId: 'seal_outing_gyeongju',
          corner: 'bottom-right',
          glyph: '\uACBD',
          title: 'Gyeongju',
          pigmentHex: '#B43A28',
          stampLine: 'Gyeongju stamp',
        },
        onKeepPostcard: () => undefined,
      }),
    );
    expect(postcardHtml).toContain('phase7-seal-stamp-bleed-layer');

    const sealsHtml = renderToStaticMarkup(
      React.createElement(InkSealAlbumSheet, {
        inkSeals: {
          ...state.inkSeals,
          unlockedAtById: { seal_outing_gyeongju: nowMs },
          lastUnlockedSealId: 'seal_outing_gyeongju',
        },
        onBackToMaru: () => undefined,
      }),
    );
    expect(sealsHtml).toContain('phase7-seal-stamp-bleed-layer');
    expect(sealsHtml).toContain('phase7-hanji-page-unfold-stage');

    const archiveHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        raisingState: state,
        nightEntries: [],
        onBackToMaru: () => undefined,
      }),
    );
    expect(archiveHtml).toContain('phase7-hanji-page-unfold-stage');

    const shellHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        enableOnboarding: false,
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(shellHtml).toContain('phase7-diurnal-atmosphere-layer');
  });

  it('verifies real source wiring and enforces zero network/tracking/coaching regressions in Phase 7 modules', () => {
    const filesToCheck = [
      'src/raising/livingMotion.ts',
      'src/raising/useLivingMotion.ts',
      'src/raising/LivingStagingOverlay.tsx',
    ];

    const forbiddenNetRe = new RegExp(
      '\\b(?:' +
        ['fetch', 'XML' + 'HttpRequest', 'Web' + 'Socket', 'ax' + 'ios', 'AD_ID', 'IDFA'].join('|') +
        ')\\b',
    );
    const coachingToneRe = /\uD574\uBCF4\uC138\uC694/; // coaching suffix guard

    for (const rel of filesToCheck) {
      const src = readFileSync(path.join(MOBILE_ROOT, rel), 'utf8');
      expect(forbiddenNetRe.test(src)).toBe(false);
      expect(coachingToneRe.test(src)).toBe(false);
    }

    // Verify MaruHomeView wires brush_pet via choreographer
    const maruSrc = readFileSync(path.join(MOBILE_ROOT, 'src/screens/phase1/MaruHomeView.tsx'), 'utf8');
    expect(maruSrc).toContain('brush_pet');
    expect(maruSrc).toContain('MaruPetLivingOverlay');

    // Verify NightInkstoneRitualView halts living motion immediately on K3 crisis
    const nightSrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/screens/phase2/NightInkstoneRitualView.tsx'),
      'utf8',
    );
    expect(nightSrc).toContain('haltForCrisis');
    expect(nightSrc).toContain('InkGrindLivingTrailLayer');

    // Verify GameApp wires live diurnal/Phase 7 staging continuity
    const gameAppSrc = readFileSync(path.join(MOBILE_ROOT, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('Phase1RaisingShell');
  });
});

describe('Phase 7 Round 2 Red-Team QA Regression Suite (H1-H4, M1-M4, L1-L3)', () => {
  afterEach(() => {
    setLanguagePref('ko');
    vi.restoreAllMocks();
  });

  it('[H-1] places DiurnalAtmosphereBreathLayer strictly below HUD without double-stacking in NightHanjiSlumberView and syncs GameApp StatusBar by active view', () => {
    const store = createPhase1RaisingStore();
    const state = store.getState();
    const nowMs = Date.UTC(2026, 11, 30, 9, 0, 0); // 18:00 KST twilight

    // HanjiCrossfadeStage must NOT overlay DiurnalAtmosphereBreathLayer after children over HUD
    const crossfadeHtml = renderToStaticMarkup(
      React.createElement(HanjiCrossfadeStage, {
        stageKey: 'maru',
        children: React.createElement('div', { 'data-testid': 'child-hud' }),
      }),
    );
    expect(crossfadeHtml).not.toContain('phase7-diurnal-atmosphere-layer');

    // MaruHomeView renders diurnal atmosphere BEFORE phase1-top-hud (strictly below HUD)
    const growth = evaluateGrowthState({
      cumulativeDays: state.care.activeDayKeys.length,
      affinity: state.care.affinity,
      previousStage: state.growthStage,
      lockedBranch: state.lockedBranch,
      seasonalBranchOverride: state.seasonalBranchOverride,
    });
    const dayVisits = scheduleDayFriendVisits({
      ledger: state.friendVisits,
      recentRefreshmentId: state.care.recentRefreshmentId,
      companionMeetCounts: state.outingArchive.companionMeetCounts,
      nowMs,
      tzOffsetMin: 540,
      quiet: false,
    });
    const outingStatus = getOutingStatus(state.activeOuting, nowMs);
    const maruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth,
        teaAroma: state.care.teaAroma,
        heartWarmth: state.care.heartWarmth,
        dayVisits,
        outingStatus,
        activeReactionLine: null,
        diurnalHourOrPhase: 18,
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    const diurnalIdx = maruHtml.indexOf('phase7-diurnal-atmosphere-layer');
    const topHudIdx = maruHtml.indexOf('phase1-top-hud');
    expect(diurnalIdx).toBeGreaterThan(-1);
    expect(topHudIdx).toBeGreaterThan(diurnalIdx);

    // Phase1RaisingShell in night_slumber renders DiurnalAtmosphereBreathLayer EXACTLY ONCE (zero double-stacking)
    const slumberShellHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        enableOnboarding: false,
        initialView: 'night_slumber',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    const diurnalMatches = slumberShellHtml.match(/phase7-diurnal-atmosphere-layer/g) ?? [];
    expect(diurnalMatches).toHaveLength(1);

    // Light sheets (seals / archive) have zero diurnal veil over WCAG text
    const archiveShellHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        enableOnboarding: false,
        initialView: 'archive',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(archiveShellHtml).not.toContain('phase7-diurnal-atmosphere-layer');

    // GameApp tracks active view via onActiveViewChange rather than static phase1InitialView
    const gameAppSrc = readFileSync(path.join(MOBILE_ROOT, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('onActiveViewChange');
    expect(gameAppSrc).toContain('phase1ActiveView');
  });

  it('[H-2] keeps SealStampLivingOverlay spec memoized and prevents spontaneous re-trigger on parent re-renders', () => {
    const overlaySrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/LivingStagingOverlay.tsx'),
      'utf8',
    );
    // SealStampLivingOverlay must memoize spec and guard by pulseKey/sealId rather than raw unstable spec ref
    expect(overlaySrc).toContain('useMemo');
    expect(overlaySrc).not.toContain('[pulseKey, sealId, quiet, reduceMotion, spec]');

    // InkSealAlbumSheet starts at stampPulseKey = 0 (no spontaneous stamp animation on cold open)
    const albumSrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/screens/phase1/InkSealAlbumSheet.tsx'),
      'utf8',
    );
    expect(albumSrc).toContain('useState<number>(0)');

    const html = renderToStaticMarkup(
      React.createElement(SealStampLivingOverlay, {
        sealId: 'seal_outing_gyeongju',
        pulseKey: 0,
        children: React.createElement('div', { 'data-testid': 'seal-body' }),
      }),
    );
    expect(html).toContain('phase7-seal-stamp-bleed-layer');
  });

  it('[H-3] implements organic crossfade using transitionDurationMs and renders glowHex horizon glow in DiurnalAtmosphereBreathLayer', () => {
    const overlaySrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/LivingStagingOverlay.tsx'),
      'utf8',
    );
    expect(overlaySrc).toContain('atm.transitionDurationMs');
    expect(overlaySrc).toContain('atm.glowHex');
    expect(overlaySrc).toContain('atm.glowOpacity');

    const diurnalHtml = renderToStaticMarkup(
      React.createElement(DiurnalAtmosphereBreathLayer, {
        hourOrPhase: 'twilight',
        quiet: false,
        reduceMotion: false,
      }),
    );
    expect(diurnalHtml).toContain('phase7-diurnal-atmosphere-layer');
    expect(diurnalHtml).toContain('phase7-diurnal-glow-layer');
  });

  it('[H-4] halts NightLanternBreathLayer, InkstoneWatercolorBloomLayer, and DiurnalAtmosphereBreathLayer at 0ms when K3 crisisHalted is active', () => {
    const ambientSrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/screens/phase2/AmbientCraftLayers.tsx'),
      'utf8',
    );
    const ritualSrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/screens/phase2/NightInkstoneRitualView.tsx'),
      'utf8',
    );
    expect(ambientSrc).toContain('crisisHalted');
    expect(ritualSrc).toContain('crisisHalted={livingMotion.crisisHalted || showK3Overlay}');

    // DiurnalAtmosphereBreathLayer returns empty when crisisHalted=true
    const haltedDiurnal = renderToStaticMarkup(
      React.createElement(DiurnalAtmosphereBreathLayer, {
        hourOrPhase: 'night',
        crisisHalted: true,
      }),
    );
    expect(haltedDiurnal).toBe('');

    // Lantern & Bloom render safely in halted static state
    const haltedLantern = renderToStaticMarkup(
      React.createElement(NightLanternBreathLayer, {
        variant: 'ritual',
        viewportW: 390,
        viewportH: 844,
        crisisHalted: true,
      }),
    );
    expect(haltedLantern).toContain('phase2-lantern-breath-ritual');

    const haltedBloom = renderToStaticMarkup(
      React.createElement(InkstoneWatercolorBloomLayer, {
        washRgb: [46, 82, 72],
        grindStrokes: 2,
        bloomPulseKey: 2,
        crisisHalted: true,
      }),
    );
    expect(haltedBloom).toContain('phase2-inkwell-bloom-layer');
  });

  it('[M-1] animates HanjiPageUnfoldStage on initial mount and wires per-card HanjiStaggerItem in HanjiMemoryArchiveSheet', () => {
    const overlaySrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/LivingStagingOverlay.tsx'),
      'utf8',
    );
    expect(overlaySrc).toContain('HanjiStaggerItem');
    expect(overlaySrc).not.toContain('if (prevKeyRef.current === unfoldKey)');

    const store = createPhase1RaisingStore();
    const state = store.getState();
    const nowMs = Date.UTC(2026, 11, 30, 9, 0, 0);
    const archiveHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        raisingState: state,
        nightEntries: [
          {
            dateKey: '2026-12-30',
            stoneId: 'celadon',
            grindStrokes: 2,
            whisperText: 'calm night',
            ambientId: 'quiet',
            linkedFriendId: null,
            linkedDestinationId: null,
            createdAtMs: nowMs,
          },
        ],
        nowMs,
        onBackToMaru: () => undefined,
      }),
    );
    expect(archiveHtml).toContain('phase7-hanji-page-unfold-stage');
    expect(archiveHtml).toContain('phase7-hanji-stagger-item-0');

    const unfoldHtml = renderToStaticMarkup(
      React.createElement(HanjiPageUnfoldStage, {
        unfoldKey: 'open-1',
        children: React.createElement('div', { 'data-testid': 'page-body' }),
      }),
    );
    expect(unfoldHtml).toContain('phase7-hanji-page-unfold-stage');
  });

  it('[M-2] wires staggered ear(48ms)/tail(88ms)/particles(34ms), bojagi 4-corner stagger & departing lift, separates packing/tying cooldowns, and removes aura opacity-0 dip', () => {
    // Cooldown separation: bojagi_pack followed 20ms later by bojagi_tie MUST both be accepted
    let nowMs = 20_000;
    const ctrl = createLivingMotionController({ now: () => nowMs });
    const packRes = ctrl.triggerInteraction('bojagi_pack', { nowMs });
    expect(packRes.accepted).toBe(true);
    nowMs += 20;
    const tieRes = ctrl.triggerInteraction('bojagi_tie', { nowMs });
    expect(tieRes.accepted).toBe(true);

    // Overlay source wires tailDelayMs, particle delayMs/durationMs, bojagi corner.delayMs & departureLiftY, and removes [-0.35, 0, 1] -> [0.18, 0, ...] opacity dip
    const overlaySrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/LivingStagingOverlay.tsx'),
      'utf8',
    );
    expect(overlaySrc).toContain('response.tailDelayMs');
    expect(overlaySrc).toContain('p.delayMs');
    expect(overlaySrc).toContain('p.durationMs');
    expect(overlaySrc).toContain('corner.delayMs');
    expect(overlaySrc).toContain('spec.departureLiftY');
    expect(overlaySrc).not.toContain('outputRange: [0.18, 0,');

    const bojagiSrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/screens/phase1/BojagiOutingView.tsx'),
      'utf8',
    );
    expect(bojagiSrc).toContain("'departing'");

    // Render smoke check for MaruPetLivingOverlay & BojagiFoldLivingLayer with active responses
    const petResp = computePetPhysicsResponse(200, 320, { x: 40, y: 200, width: 300, height: 240 }, false, 3);
    const petHtml = renderToStaticMarkup(
      React.createElement(MaruPetLivingOverlay, {
        response: petResp,
        pulseKey: 1,
        anchorX: 190,
        anchorY: 320,
      }),
    );
    expect(petHtml).toContain('phase7-maru-ear-recoil');
    expect(petHtml).toContain('phase7-maru-tail-recoil');

    const foldResp = computeBojagiFoldPhysics('departing', 2, false);
    const foldHtml = renderToStaticMarkup(
      React.createElement(BojagiFoldLivingLayer, {
        response: foldResp,
        pulseKey: 1,
      }),
    );
    expect(foldHtml).toContain('phase7-bojagi-corner-topLeft');
    expect(foldHtml).toContain('phase7-bojagi-corner-bottomRight');
  });

  it('[M-3] connects RefreshmentCareSheet reduceMotion=true warm opacity fallback layer to the rendered view', () => {
    const html = renderToStaticMarkup(
      React.createElement(RefreshmentCareSheet, {
        teaAroma: 1,
        heartWarmth: 1,
        recentRefreshmentId: 'yuja_tea',
        dayVisits: { slot: 'day', dayKey: 20452, visitors: [] },
        reactionLine: null,
        reduceMotion: true,
        quiet: false,
        onServeRefreshment: () => undefined,
        onGentleCare: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('phase7-refreshment-reduced-glow');
  });

  it('[M-4] recovers immediately when system clock moves backward instead of locking cooldown permanently', () => {
    const ctrl = createLivingMotionController({ cooldownMs: 120 });
    const first = ctrl.triggerInteraction('maru_pet', { nowMs: 10_000 });
    expect(first.accepted).toBe(true);

    // Clock jumps backward by 500ms (NTP/timezone adjustment) -> must accept & re-baseline
    const regressed = ctrl.triggerInteraction('maru_pet', { nowMs: 9_500 });
    expect(regressed.accepted).toBe(true);

    // Subsequent rapid spam within 120ms of new baseline (9_500) is still throttled properly
    const spamAfter = ctrl.triggerInteraction('maru_pet', { nowMs: 9_550 });
    expect(spamAfter.accepted).toBe(false);
    expect(spamAfter.reason).toBe('cooldown');
  });

  it('[L-1, L-2, L-3] guards NaN createdOrder in prevBuffer, removes dead startManagedAnimation & quiet pet pressable, and drops pre-unmount ink trigger', () => {
    // [L-1] Corrupted prevBuffer with createdOrder: NaN must not propagate NaN
    const corrupted: readonly InkTrailAfterimage[] = [
      {
        id: 'corrupt-0',
        strokeIndex: 1,
        angleDeg: 0,
        lengthPx: 30,
        opacity: 0.2,
        spreadScale: 1,
        createdOrder: Number.NaN,
      },
    ];
    const safeInk = computeInkGrindStrokePhysics(480, 2, false, corrupted);
    const latest = safeInk.brushTrails[safeInk.brushTrails.length - 1]!;
    expect(Number.isFinite(latest.createdOrder)).toBe(true);
    expect(latest.id).not.toContain('NaN');

    // [L-2] useLivingMotion removes unused startManagedAnimation & keeps choreographer ref synced
    const hookSrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/useLivingMotion.ts'),
      'utf8',
    );
    expect(hookSrc).not.toContain('startManagedAnimation');
    expect(hookSrc).toContain('setChoreographer');

    // [L-3] MaruHomeView hides pet pressable when quiet=true
    const store = createPhase1RaisingStore();
    const state = store.getState();
    const nowMs = Date.UTC(2026, 11, 30, 9, 0, 0);
    const growth = evaluateGrowthState({
      cumulativeDays: state.care.activeDayKeys.length,
      affinity: state.care.affinity,
      previousStage: state.growthStage,
      lockedBranch: state.lockedBranch,
      seasonalBranchOverride: state.seasonalBranchOverride,
    });
    const quietMaruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth,
        teaAroma: 0,
        heartWarmth: 0,
        dayVisits: { slot: 'day', dayKey: 20452, visitors: [] },
        outingStatus: getOutingStatus(state.activeOuting, nowMs),
        activeReactionLine: null,
        quiet: true,
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    expect(quietMaruHtml).not.toContain('phase7-maru-pet-pressable');

    // [L-3] NightInkstoneRitualView does not fire wasted triggerInkGrind(760) right before unmount
    const ritualSrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/screens/phase2/NightInkstoneRitualView.tsx'),
      'utf8',
    );
    expect(ritualSrc).not.toContain('triggerInkGrind(760');
  });
});
