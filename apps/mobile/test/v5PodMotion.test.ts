import { describe, expect, it, vi } from 'vitest';
import {
  ATTIC_18_SEAL_PRESETS,
  ATTIC_MEMORY_SEAL_COUNT,
  AUTONOMOUS_BLINK_DURATION_MS,
  AUTONOMOUS_BLINK_MAX_MS,
  AUTONOMOUS_BLINK_MIN_MS,
  AUTONOMOUS_EAR_TILT_MAX_DEG,
  AUTONOMOUS_NAP_TIMEOUT_MS,
  GOLDEN_BURST_LIFETIME_MS,
  HANOK_FRIEND_IDS,
  HANOK_HAPTIC_PRESETS,
  HAPTIC_PRESET_SPECS,
  INDOOR_HANOK_ZONES,
  MOTION_FRAME_MS,
  OUTDOOR_HANOK_ZONES,
  WAVE_A_18_SPRITE_REGISTRY,
  WAVE_A_ALLOW_HORIZONTAL_FLIP,
  WAVE_A_ANCHOR,
  WAVE_A_BASELINE_Y_PX,
  WAVE_A_POSE_SLOTS,
  WAVE_A_TOTAL_SPRITES,
  WAX_STAMP_DEFAULT_SPRING,
  WAX_STAMP_REDUCE_MOTION_CONFIG,
  buildPoseReanimatedConfig,
  buildWaxStampReanimatedSequence,
  clampEarTiltDeg,
  computeAnchoredPivotOffsetY,
  computeNextBlinkDelayMs,
  computeWeatherShaderPlan,
  createHapticEngine,
  createInitialAutonomousMotionState,
  createPoseTransition,
  evaluateWaxStampFrame,
  getAtticSealSlotPreset,
  getHapticPresetSpec,
  getWaxStampSpringConfig,
  isIndoorHanokZone,
  normalizeHanokFriendId,
  normalizeHanokZoneId,
  resolveWaveASpriteSpec,
  sampleBreathingCurve,
  samplePoseTransition,
  stepAutonomousMotion,
  stepGoldenBurstParticles,
  stepHearthEmbers,
  stepSirutteokSteam,
  triggerHanokHaptic,
  verifyZeroIndoorRainLeak,
  type ExpoHapticsAdapter,
  type HanokTimeOfDay,
  type HanokWeatherId,
} from '../src/v5/motion-pod';

describe('M-S3 Motion Pod — 1. Wave A 18-Pose Interpolator & Autonomous State Machine', () => {
  it('locks all 18 Wave A multi-pose sprites to baseline_y_px=464, anchor=(0.5, 0.90625), allowHorizontalFlip=false', () => {
    expect(WAVE_A_TOTAL_SPRITES).toBe(18);
    expect(WAVE_A_18_SPRITE_REGISTRY).toHaveLength(18);
    expect(WAVE_A_BASELINE_Y_PX).toBe(464);
    expect(WAVE_A_ANCHOR).toEqual({ x: 0.5, y: 0.90625 });
    expect(WAVE_A_ALLOW_HORIZONTAL_FLIP).toBe(false);
    expect(WAVE_A_POSE_SLOTS).toEqual(['idle', 'happy', 'sleep', 'blink', 'react']);

    for (const sprite of WAVE_A_18_SPRITE_REGISTRY) {
      expect(sprite.canvasPx).toBe(512);
      expect(sprite.baselineYPx).toBe(464);
      expect(sprite.anchor).toEqual({ x: 0.5, y: 0.90625 });
      expect(sprite.allowHorizontalFlip).toBe(false);
    }

    // Every friend resolves cleanly for every canonical Wave A slot without horizontal flip
    for (const friend of HANOK_FRIEND_IDS) {
      for (const slot of WAVE_A_POSE_SLOTS) {
        const resolved = resolveWaveASpriteSpec(friend, slot);
        expect(resolved.friendId).toBe(friend);
        expect(resolved.baselineYPx).toBe(464);
        expect(resolved.allowHorizontalFlip).toBe(false);
      }
    }

    expect(normalizeHanokFriendId('mongmang')).toBe('mongmangi');
    expect(normalizeHanokFriendId('poksom')).toBe('poksom');
  });

  it('pins the foot baseline (y=0.90625) to 0.00px drift during breathing squash & stretch', () => {
    const spriteHeight = 200;
    const expectedFootY = spriteHeight * 0.90625;

    for (const pose of WAVE_A_POSE_SLOTS) {
      for (let frame = 0; frame < 180; frame++) {
        const timeMs = frame * MOTION_FRAME_MS;
        const sample = sampleBreathingCurve(timeMs, pose, { spriteHeightPx: spriteHeight });

        // Art Lock: scaleX is ALWAYS strictly positive, allowHorizontalFlip is strictly false
        expect(sample.scaleX).toBeGreaterThan(0);
        expect(sample.scaleY).toBeGreaterThan(0);
        expect(sample.allowHorizontalFlip).toBe(false);
        expect(sample.baselineYPx).toBe(464);
        expect(sample.anchor).toEqual({ x: 0.5, y: 0.90625 });

        // Mathematical proof of bottom-anchor grounding:
        // centerY + scaleY * (footY - centerY) + pivotOffsetY === footY
        const centerY = spriteHeight * 0.5;
        const transformedFootY =
          centerY + sample.scaleY * (expectedFootY - centerY) + sample.pivotOffsetY;
        expect(Math.abs(transformedFootY - expectedFootY)).toBeLessThan(0.01);
      }
    }

    expect(computeAnchoredPivotOffsetY(1, 200)).toBe(0);
    expect(computeAnchoredPivotOffsetY(0.9, 200)).toBeGreaterThan(0);
    expect(computeAnchoredPivotOffsetY(1.1, 200)).toBeLessThan(0);
  });

  it('runs 60fps zero-flicker pose cross-fade with combinedCoverage >= 1.0 on every frame', () => {
    const transition = createPoseTransition('idle', 'happy', 1000);
    expect(transition.durationMs).toBeGreaterThan(0);

    for (let dt = 0; dt <= transition.durationMs; dt += MOTION_FRAME_MS) {
      const sample = samplePoseTransition(transition, 1000 + dt, { spriteHeightPx: 180 });
      expect(sample.allowHorizontalFlip).toBe(false);
      expect(sample.scaleX).toBeGreaterThan(0);
      expect(sample.combinedCoverage).toBeGreaterThanOrEqual(1);
      expect(sample.fromOpacity).toBeGreaterThanOrEqual(0);
      expect(sample.fromOpacity).toBeLessThanOrEqual(1);
      expect(sample.toOpacity).toBeGreaterThanOrEqual(0);
      expect(sample.toOpacity).toBeLessThanOrEqual(1);
    }

    const start = samplePoseTransition(transition, 1000);
    expect(start.fromOpacity).toBe(1);
    expect(start.toOpacity).toBe(0);
    expect(start.settled).toBe(false);

    const end = samplePoseTransition(transition, 1000 + transition.durationMs);
    expect(end.fromOpacity).toBe(0);
    expect(end.toOpacity).toBe(1);
    expect(end.settled).toBe(true);
  });

  it('honors Reduce Motion by snapping pose transitions and freezing breathing squash-stretch', () => {
    const sample = sampleBreathingCurve(1234, 'happy', { reduceMotion: true, earTiltDeg: 3.5 });
    expect(sample.scaleX).toBe(1);
    expect(sample.scaleY).toBe(1);
    expect(sample.rotateDeg).toBe(0);
    expect(sample.translateY).toBe(0);
    expect(sample.pivotOffsetY).toBe(0);
    expect(sample.allowHorizontalFlip).toBe(false);

    const transition = createPoseTransition('idle', 'sleep', 500, { reduceMotion: true });
    expect(transition.durationMs).toBe(0);
    const snap = samplePoseTransition(transition, 500, { reduceMotion: true });
    expect(snap.settled).toBe(true);
    expect(snap.toOpacity).toBe(1);
    expect(snap.fromOpacity).toBe(0);

    const cfg = buildPoseReanimatedConfig('idle', { reduceMotion: true });
    expect(cfg.transitionDurationMs).toBe(0);
    expect(cfg.spring.overshootClamping).toBe(true);
    expect(cfg.allowHorizontalFlip).toBe(false);
  });

  it('drives autonomous blink, clamped ear-tilt, 18s idle nap, and 1-tap instant wake', () => {
    expect(AUTONOMOUS_NAP_TIMEOUT_MS).toBe(18_000);
    expect(clampEarTiltDeg(18)).toBe(AUTONOMOUS_EAR_TILT_MAX_DEG);
    expect(clampEarTiltDeg(-24)).toBe(-AUTONOMOUS_EAR_TILT_MAX_DEG);

    for (let i = 0; i < 20; i++) {
      const delay = computeNextBlinkDelayMs(i);
      expect(delay).toBeGreaterThanOrEqual(AUTONOMOUS_BLINK_MIN_MS);
      expect(delay).toBeLessThanOrEqual(AUTONOMOUS_BLINK_MAX_MS);
    }

    let state = createInitialAutonomousMotionState('mongmangi', 0);
    expect(state.pose).toBe('idle');
    expect(state.isNapping).toBe(false);
    expect(state.allowHorizontalFlip).toBe(false);

    // Advance to first blink trigger
    const blinkAt = state.nextBlinkAtMs;
    state = stepAutonomousMotion(state, { type: 'tick', nowMs: blinkAt });
    expect(state.pose).toBe('blink');
    expect(state.blinkCount).toBe(1);

    // Advance past blink duration -> returns to idle
    state = stepAutonomousMotion(state, {
      type: 'tick',
      nowMs: blinkAt + AUTONOMOUS_BLINK_DURATION_MS + 10,
    });
    expect(state.pose).toBe('idle');

    // Advance past autonomous ear-tilt cadence
    state = stepAutonomousMotion(state, { type: 'tick', nowMs: state.nextEarTiltAtMs + 5 });
    expect(Math.abs(state.earTiltDeg)).toBeLessThanOrEqual(AUTONOMOUS_EAR_TILT_MAX_DEG);
    expect(state.allowHorizontalFlip).toBe(false);

    // Advance to 18s idle timeout -> falls asleep
    state = stepAutonomousMotion(state, { type: 'tick', nowMs: AUTONOMOUS_NAP_TIMEOUT_MS });
    expect(state.isNapping).toBe(true);
    expect(state.pose).toBe('sleep');
    expect(state.earTiltDeg).toBe(0);

    // 1-tap interaction wakes immediately with ear-perk react pose
    state = stepAutonomousMotion(state, {
      type: 'interact',
      nowMs: AUTONOMOUS_NAP_TIMEOUT_MS + 500,
      kind: 'tap',
      directionHint: 1,
    });
    expect(state.isNapping).toBe(false);
    expect(state.wokeFromNap).toBe(true);
    expect(state.pose).toBe('react');
    expect(state.earTiltDeg).toBeGreaterThan(0);
    expect(state.earTiltDeg).toBeLessThanOrEqual(AUTONOMOUS_EAR_TILT_MAX_DEG);
    expect(state.allowHorizontalFlip).toBe(false);
  });
});

describe('M-S3 Motion Pod — 2. Skia Particle Physics & 0px Indoor Rain Leak Mask', () => {
  it('simulates golden_burst particles with upward lift, expiry, and Reduce Motion calm mode', () => {
    const early = stepGoldenBurstParticles({
      originX: 180,
      originY: 420,
      elapsedMs: 120,
      seed: 7,
    });
    const late = stepGoldenBurstParticles({
      originX: 180,
      originY: 420,
      elapsedMs: 560,
      seed: 7,
    });
    const expired = stepGoldenBurstParticles({
      originX: 180,
      originY: 420,
      elapsedMs: GOLDEN_BURST_LIFETIME_MS,
      seed: 7,
    });

    expect(early.length).toBe(12);
    expect(early.some((p) => p.shape === 'heart')).toBe(true);
    expect(early.some((p) => p.shape === 'spark')).toBe(true);
    expect(expired).toHaveLength(0);

    // Particles rise upward and fade out over time
    const avgEarlyY = early.reduce((acc, p) => acc + p.y, 0) / early.length;
    const avgLateY = late.reduce((acc, p) => acc + p.y, 0) / late.length;
    expect(avgLateY).toBeLessThan(avgEarlyY);
    expect(late[0]!.opacity).toBeLessThan(early[0]!.opacity);

    const reduced = stepGoldenBurstParticles({
      originX: 180,
      originY: 420,
      elapsedMs: 200,
      reduceMotion: true,
    });
    expect(reduced.length).toBeLessThan(early.length);
    expect(reduced.every((p) => p.rotationDeg === 0)).toBe(true);
  });

  it('simulates kitchen hearth_embers rising smoothly with GPU and Reduce Motion budgets', () => {
    const t0 = stepHearthEmbers({ timeMs: 0, viewportWidth: 390, viewportHeight: 844 });
    const t1 = stepHearthEmbers({ timeMs: 600, viewportWidth: 390, viewportHeight: 844 });
    const lowGpu = stepHearthEmbers({
      timeMs: 600,
      viewportWidth: 390,
      viewportHeight: 844,
      lowTierGpu: true,
    });

    expect(t0).toHaveLength(12);
    expect(lowGpu).toHaveLength(6);
    expect(t0.every((e) => e.system === 'hearth_embers' && e.radius > 0 && e.opacity > 0)).toBe(true);
    // At least one ember visibly ascended between t=0 and t=600ms
    expect(t1.some((e, i) => e.y < t0[i]!.y)).toBe(true);
  });

  it('simulates sirutteok_steam curling Bezier ribbons rising above the warm rice cake', () => {
    const ribbons = stepSirutteokSteam({
      timeMs: 1200,
      originX: 200,
      originY: 500,
      riseHeightPx: 72,
    });

    expect(ribbons).toHaveLength(5);
    for (const r of ribbons) {
      expect(r.system).toBe('sirutteok_steam');
      expect(r.endY).toBeLessThan(r.startY);
      expect(r.svgPath).toMatch(/^M [\d.-]+ [\d.-]+ C /);
      expect(r.opacity).toBeGreaterThan(0);
      expect(r.opacity).toBeLessThanOrEqual(0.46);
    }
  });

  it('guarantees STRICT 0px indoor rain/snow/wind/fog leak across ALL indoor zones and animation frames', () => {
    const weathers: readonly HanokWeatherId[] = ['clear', 'rain', 'snow', 'fog', 'wind'];
    const times: readonly HanokTimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];

    expect(INDOOR_HANOK_ZONES).toEqual(['daecheongmaru', 'sarangbang', 'kitchen', 'attic']);
    expect(OUTDOOR_HANOK_ZONES).toEqual(['yard', 'jangdok', 'gate']);
    expect(isIndoorHanokZone('maru')).toBe(true);
    expect(isIndoorHanokZone('sarang')).toBe(true);
    expect(normalizeHanokZoneId('jars')).toBe('jangdok');

    for (const zoneId of [...INDOOR_HANOK_ZONES, 'maru' as const, 'sarang' as const]) {
      for (const weather of weathers) {
        for (const timeMs of [0, 350, 1250, 4800]) {
          const plan = computeWeatherShaderPlan({
            weather,
            zoneId,
            timeOfDay: times[timeMs % times.length],
            viewportWidth: 390,
            viewportHeight: 844,
            timeMs,
          });

          expect(plan.isIndoor).toBe(true);
          expect(plan.clipToWindowMask).toBe(true);
          expect(plan.renderBehindArchitectureLayer).toBe(true);
          expect(plan.indoorRainLeakPx).toBe(0);
          expect(plan.windowMaskRect).not.toBeNull();

          const audit = verifyZeroIndoorRainLeak(plan);
          expect(audit.passed).toBe(true);
          expect(audit.leakedCount).toBe(0);
          expect(audit.maxLeakPx).toBe(0);
          expect(audit.checkedCount).toBeGreaterThan(0);

          if (weather === 'fog') {
            // Fog is strictly horizontal — zero vertical capsules
            expect(plan.particles.every((p) => p.dy === 0 && p.dx > 0)).toBe(true);
          }
        }
      }
    }

    // Even with an ultra-narrow custom indoor window mask, 0px leak must still hold!
    const tinyWindowPlan = computeWeatherShaderPlan({
      weather: 'rain',
      zoneId: 'sarangbang',
      viewportWidth: 360,
      viewportHeight: 800,
      windowMaskRect: { x: 20, y: 120, width: 10, height: 14 },
      timeMs: 900,
    });
    const tinyAudit = verifyZeroIndoorRainLeak(tinyWindowPlan);
    expect(tinyAudit.passed).toBe(true);
    expect(tinyAudit.maxLeakPx).toBe(0);

    // Outdoor zones render unclipped over the full viewport
    const yardRain = computeWeatherShaderPlan({
      weather: 'rain',
      zoneId: 'yard',
      viewportWidth: 390,
      viewportHeight: 844,
      timeMs: 400,
    });
    expect(yardRain.isIndoor).toBe(false);
    expect(yardRain.clipToWindowMask).toBe(false);
    expect(yardRain.windowMaskRect).toBeNull();
    expect(yardRain.particles.length).toBeGreaterThan(0);
  });
});

describe('M-S3 Motion Pod — 3. Attic 18-Seal Wax Stamp Physics Spring & Reduce Motion', () => {
  it('provides 18 attic seal presets with allowHorizontalFlip=false and full spring parameters', () => {
    expect(ATTIC_MEMORY_SEAL_COUNT).toBe(18);
    expect(ATTIC_18_SEAL_PRESETS).toHaveLength(18);

    for (let slot = 1; slot <= 18; slot++) {
      const preset = getAtticSealSlotPreset(slot);
      expect(preset.slot).toBe(slot);
      expect(preset.allowHorizontalFlip).toBe(false);
      expect(Math.abs(preset.restingRotationDeg)).toBeLessThanOrEqual(4.5);
    }

    expect(WAX_STAMP_DEFAULT_SPRING.pressScale).toBeLessThan(1);
    expect(WAX_STAMP_DEFAULT_SPRING.bounceOvershoot).toBeGreaterThan(1);
    expect(WAX_STAMP_DEFAULT_SPRING.inkBloomRadius).toBeGreaterThan(0);
    expect(WAX_STAMP_DEFAULT_SPRING.settleMs).toBeGreaterThan(0);
  });

  it('presses to pressScale, rebounds past 1.0 (bounceOvershoot), blooms ink, and settles cleanly', () => {
    const cfg = getWaxStampSpringConfig({ sealSlot: 13 });
    let minScale = Infinity;
    let maxScale = -Infinity;
    let prevBloom = 0;

    for (let ms = 0; ms <= cfg.settleMs; ms += 10) {
      const frame = evaluateWaxStampFrame(ms, { sealSlot: 13 });
      expect(frame.allowHorizontalFlip).toBe(false);
      if (frame.scale < minScale) minScale = frame.scale;
      if (frame.scale > maxScale) maxScale = frame.scale;
      expect(frame.inkBloomRadius).toBeGreaterThanOrEqual(prevBloom);
      prevBloom = frame.inkBloomRadius;
    }

    expect(minScale).toBeLessThanOrEqual(cfg.pressScale + 0.015);
    expect(maxScale).toBeGreaterThan(1.02);

    const settled = evaluateWaxStampFrame(cfg.settleMs, { sealSlot: 13 });
    expect(settled.phase).toBe('settled');
    expect(settled.settled).toBe(true);
    expect(settled.scale).toBe(1);
    expect(settled.inkBloomRadius).toBe(cfg.inkBloomRadius);
  });

  it('enforces ZERO bounce overshoot and calm timing fallback under Reduce Motion', () => {
    const cfg = getWaxStampSpringConfig({ reduceMotion: true, sealSlot: 18 });
    expect(cfg.reduceMotion).toBe(true);
    expect(cfg.useTimingFallback).toBe(true);
    expect(cfg.bounceOvershoot).toBe(1);
    expect(cfg.reanimatedSpring.overshootClamping).toBe(true);
    expect(cfg.settleMs).toBe(WAX_STAMP_REDUCE_MOTION_CONFIG.settleMs);

    for (let ms = 0; ms <= cfg.settleMs; ms += 10) {
      const frame = evaluateWaxStampFrame(ms, { reduceMotion: true, sealSlot: 18 });
      expect(frame.scale).toBeLessThanOrEqual(1);
      expect(frame.scale).toBeGreaterThanOrEqual(cfg.pressScale - 0.001);
      expect(frame.rotationDeg).toBe(0);
      expect(frame.allowHorizontalFlip).toBe(false);
    }

    const seq = buildWaxStampReanimatedSequence({ reduceMotion: true });
    expect(seq.reboundSpring.config.overshootClamping).toBe(true);
    expect(seq.allowHorizontalFlip).toBe(false);
  });
});

describe('M-S3 Motion Pod — 4. 4-Preset Tactile Haptic Engine & 0-Crash Fallback', () => {
  it('defines all 4 canonical presets with natural Korean labels and pulse patterns', () => {
    expect(HANOK_HAPTIC_PRESETS).toEqual(['soft_purr', 'warm_tap', 'wax_stamp', 'chime_gentle']);

    for (const preset of HANOK_HAPTIC_PRESETS) {
      const spec = getHapticPresetSpec(preset);
      expect(spec.id).toBe(preset);
      expect(spec.labelKo.length).toBeGreaterThan(0);
      expect(spec.pulses.length).toBeGreaterThan(0);
      expect(spec.reduceMotionPulses).toHaveLength(1);
      expect(HAPTIC_PRESET_SPECS[preset]).toBe(spec);
    }
  });

  it('executes exact iOS pulse sequences and Android native haptic mappings', async () => {
    const iosCalls: string[] = [];
    const delays: number[] = [];
    const iosAdapter: ExpoHapticsAdapter = {
      impactAsync: async (style) => {
        iosCalls.push(`impact:${style}`);
      },
      selectionAsync: async () => {
        iosCalls.push('selection');
      },
    };

    const iosEngine = createHapticEngine({
      adapter: iosAdapter,
      platformOs: 'ios',
      scheduleDelay: async (ms) => {
        delays.push(ms);
      },
    });

    const purr = await iosEngine.trigger('soft_purr');
    expect(purr).toEqual({
      preset: 'soft_purr',
      played: true,
      pulsesExecuted: 3,
      reduceMotionApplied: false,
      fallbackReason: null,
    });
    expect(iosCalls).toEqual(['impact:soft', 'impact:soft', 'impact:light']);
    expect(delays).toEqual([95, 115]);

    const stamp = await iosEngine.trigger('wax_stamp');
    expect(stamp.pulsesExecuted).toBe(2);
    expect(iosCalls.slice(-2)).toEqual(['impact:medium', 'impact:heavy']);

    // Reduce Motion collapses multi-pulse chime into 1 gentle selection pulse
    const reducedChime = await iosEngine.trigger('chime_gentle', { reduceMotion: true });
    expect(reducedChime.played).toBe(true);
    expect(reducedChime.pulsesExecuted).toBe(1);
    expect(reducedChime.reduceMotionApplied).toBe(true);

    // Android dispatches via performAndroidHapticsAsync
    const androidCalls: string[] = [];
    const androidEngine = createHapticEngine({
      adapter: {
        performAndroidHapticsAsync: async (type) => {
          androidCalls.push(type);
        },
      },
      platformOs: 'android',
      scheduleDelay: async () => {},
    });
    const androidStamp = await androidEngine.trigger('wax_stamp');
    expect(androidStamp.played).toBe(true);
    expect(androidCalls).toEqual(['virtual-key', 'long-press']);
  });

  it('guarantees 0-crash fallback when expo-haptics is missing, muted, on web, or throws', async () => {
    // 1. Missing adapter (headless test / unsupported device)
    const missingEngine = createHapticEngine({ adapter: null, platformOs: 'ios' });
    expect(missingEngine.isAdapterAvailable()).toBe(false);
    const missingRes = await missingEngine.trigger('warm_tap');
    expect(missingRes.played).toBe(false);
    expect(missingRes.fallbackReason).toBe('adapter_unavailable');

    // 2. Muted / disabled by user audio mixer
    const impactSpy = vi.fn(async () => {});
    const mutedEngine = createHapticEngine({
      adapter: { impactAsync: impactSpy },
      platformOs: 'ios',
      isEnabled: () => false,
    });
    const mutedRes = await mutedEngine.trigger('soft_purr');
    expect(mutedRes.played).toBe(false);
    expect(mutedRes.fallbackReason).toBe('muted');
    expect(impactSpy).not.toHaveBeenCalled();

    // 3. Web platform skips gracefully
    const webEngine = createHapticEngine({
      adapter: { impactAsync: impactSpy },
      platformOs: 'web',
    });
    const webRes = await webEngine.trigger('chime_gentle');
    expect(webRes.played).toBe(false);
    expect(webRes.fallbackReason).toBe('unsupported_platform');

    // 4. Throwing native adapter never rejects
    const throwingEngine = createHapticEngine({
      adapter: {
        impactAsync: async () => {
          throw new Error('hardware vibrator unavailable');
        },
      },
      platformOs: 'ios',
    });
    const errRes = await throwingEngine.trigger('wax_stamp');
    expect(errRes.played).toBe(false);
    expect(errRes.fallbackReason).toBe('adapter_error');

    // 5. Singleton helper works safely in Node test environment with zero crash
    const singletonRes = await triggerHanokHaptic('warm_tap');
    expect(singletonRes.preset).toBe('warm_tap');
    expect(typeof singletonRes.played).toBe('boolean');
  });
});
