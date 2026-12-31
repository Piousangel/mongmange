// Phase 8 First-Meeting Hanji Scroll 30s Tactile Onboarding — Fail-Before-Fix TDD.
// Note: Lives under apps/mobile/src/ so zero raw Hangul string literals are used (i18n-static compliant).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const capturedPressHandlers = new Map<string, (evt?: unknown) => void>();

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, onPress, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      const transformArr = Array.isArray(flat.transform)
        ? (flat.transform as Record<string, unknown>[])
        : [];
      const translateYObj = transformArr.find((t) => t && 'translateY' in t);
      const scaleYObj = transformArr.find((t) => t && 'scaleY' in t);
      if (typeof testID === 'string' && typeof onPress === 'function') {
        capturedPressHandlers.set(testID, onPress as (evt?: unknown) => void);
      }
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-min-height': flat.minHeight !== undefined ? String(flat.minHeight) : undefined,
          'data-min-width': flat.minWidth !== undefined ? String(flat.minWidth) : undefined,
          'data-opacity': flat.opacity !== undefined ? String(flat.opacity) : undefined,
          'data-translate-y':
            translateYObj?.translateY !== undefined ? String(translateYObj.translateY) : undefined,
          'data-scale-y':
            scaleYObj?.scaleY !== undefined ? String(scaleYObj.scaleY) : undefined,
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
    interpolate(cfg?: { inputRange?: number[]; outputRange?: (number | string)[] }) {
      if (!cfg?.inputRange || !cfg?.outputRange || cfg.inputRange.length < 2) {
        return this.val;
      }
      const { inputRange, outputRange } = cfg;
      if (this.val <= inputRange[0]!) return outputRange[0]!;
      const last = inputRange.length - 1;
      if (this.val >= inputRange[last]!) return outputRange[last]!;
      for (let i = 0; i < last; i += 1) {
        const a = inputRange[i]!;
        const b = inputRange[i + 1]!;
        if (this.val >= a && this.val <= b) {
          const oa = outputRange[i]!;
          const ob = outputRange[i + 1]!;
          if (typeof oa === 'number' && typeof ob === 'number') {
            const ratio = b === a ? 0 : (this.val - a) / (b - a);
            return Number((oa + (ob - oa) * ratio).toFixed(4));
          }
          return oa;
        }
      }
      return outputRange[0]!;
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
  FIRST_MEETING_DEFAULT_TEA_ID,
  FIRST_MEETING_EXIT_FADE_MS,
  FIRST_MEETING_PET_SETTLE_MS,
  FIRST_MEETING_STEP_IDS,
  FIRST_MEETING_STORAGE_KEY,
  MIN_FIRST_MEETING_COOLDOWN_MS,
  REDUCED_FIRST_MEETING_EXIT_FADE_MS,
  computeFirstPetPhysics,
  computeFirstTeaPhysics,
  computeHanjiScrollUnfoldPhysics,
  computeStretchGreetPhysics,
  createFirstMeetingController,
  createInitialFirstMeetingState,
  getFirstMeetingPresentation,
  loadFirstMeetingStateSync,
  sanitizeFirstMeetingState,
  saveFirstMeetingStateSync,
} from '../firstMeetingOnboarding';
import { FIRST_MEETING_PALETTE, FirstMeetingScrollOverlay } from '../FirstMeetingScrollOverlay';
import { MAX_PET_PARTICLES, REDUCED_MOTION_MAX_OPACITY_MS } from '../livingMotion';
import { createRitualChoreographer, type RitualHapticPulse } from '../ritualChoreography';
import { createPhase1RaisingStore, type KeyValueStore } from '../raisingStore';
import { ONBOARDING_STORAGE_KEY, loadOnboardingStateSync } from '../guiltFreeOnboarding';
import {
  Phase1RaisingShell,
  resolveFirstMeetingSessionState,
} from '../../screens/phase1/Phase1RaisingShell';
import { setLanguagePref } from '../../i18n';

const MOBILE_ROOT = path.resolve(__dirname, '../../..');
const HANGUL_RE = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;
const EXCLAMATION_RE = /[!\uFF01]/;
// QA-3 forbidden coaching tone (~haeboseyo / ~haseyo / streak / guilt / hunger)
const QA3_COACHING_AND_GUILT_RE =
  /\uD574\uBCF4\uC138\uC694|\uD558\uC138\uC694|\uC2A4\uD2B8\uB9AD|\uC5F0\uC18D\s*\uCD9C\uC11D|\uB193\uCE58\uC9C0|\uBC30\uACE0|\uBC30\uBD80\uB984|\uD5C8\uAE30|\uAD76|\bstreak\b|\bdon't miss\b|\btry to\b|\bmust\b|\bhungry\b|\bstarv/i;

function createMemKV(initial: Record<string, string> = {}): KeyValueStore {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getString: (k) => map.get(k),
    set: (k, v) => {
      map.set(k, v);
    },
    remove: (k) => {
      map.delete(k);
    },
  };
}

function createFakeTimers() {
  let nextId = 1;
  const tasks = new Map<number, { fn: () => void; ms: number }>();
  return {
    setTimeout: (fn: () => void, ms: number) => {
      const id = nextId++;
      tasks.set(id, { fn, ms });
      return id as unknown as ReturnType<typeof setTimeout>;
    },
    clearTimeout: (id: ReturnType<typeof setTimeout>) => {
      tasks.delete(id as unknown as number);
    },
    flushAll: () => {
      const entries = Array.from(tasks.entries());
      tasks.clear();
      for (const [, t] of entries) t.fn();
    },
    pendingCount: () => tasks.size,
  };
}

function createSpyChoreographer(nowRef: { ms: number }) {
  const audioCalls: { assetKey: string; gain: number }[] = [];
  const hapticCalls: RitualHapticPulse[] = [];
  const timers = createFakeTimers();
  let crisisCount = 0;

  const base = createRitualChoreographer({
    platform: () => 'ios',
    now: () => nowRef.ms,
    isReduceMotion: () => false,
    setTimeout: timers.setTimeout,
    clearTimeout: timers.clearTimeout,
    setInterval: (() => 0) as unknown as typeof setInterval,
    clearInterval: (() => undefined) as unknown as typeof clearInterval,
    dispatchHaptic: (pulse) => {
      hapticCalls.push(pulse);
      return true;
    },
    playOneshotAudio: (profile, gain) => {
      audioCalls.push({ assetKey: profile.assetKey, gain });
      return { dispose: () => undefined };
    },
    createAmbienceStream: () => null,
  });

  const wrapped = {
    ...base,
    onCrisisGuardTriggered: () => {
      crisisCount += 1;
      base.onCrisisGuardTriggered();
    },
  };

  return {
    choreographer: wrapped,
    audioCalls,
    hapticCalls,
    timers,
    getCrisisCount: () => crisisCount,
  };
}

describe('Phase 8 First-Meeting Hanji Scroll Onboarding — Pure Engine & Physics', () => {
  afterEach(() => {
    setLanguagePref('ko');
    capturedPressHandlers.clear();
    vi.restoreAllMocks();
  });

  it('defines exact 3-step tactile sequence with zero login, zero permissions, zero network, and immediate skip invariant', () => {
    expect(FIRST_MEETING_STEP_IDS).toEqual(['stretch_greet', 'first_pet', 'first_tea_to_maru']);
    expect(FIRST_MEETING_STORAGE_KEY).toBe(ONBOARDING_STORAGE_KEY);
    expect(FIRST_MEETING_DEFAULT_TEA_ID).toBe('yuja_tea');

    const init = createInitialFirstMeetingState();
    expect(init.stepIndex).toBe(0);
    expect(init.stepId).toBe('stretch_greet');
    expect(init.phase).toBe('active');
    expect(init.completed).toBe(false);
    expect(init.skipped).toBe(false);
    expect(init.petCompleted).toBe(false);
    expect(init.teaOffered).toBe(false);
    expect(init.requiresPermissions).toBe(false);
    expect(init.requiresPushConsent).toBe(false);
    expect(init.requiresLogin).toBe(false);
    expect(init.requiresNetwork).toBe(false);
    expect(init.tracksAdId).toBe(false);
    expect(init.canSkipImmediately).toBe(true);
  });

  it('computes 3-stage Hanji scroll unfold, volume-preserving stretch & ear perk, pet ink ripple, and tea bounce with reduceMotion fallback', () => {
    // 1. Scroll Unfold: Anticipation -> Unfold -> Settle
    const unfold = computeHanjiScrollUnfoldPhysics(false);
    expect(unfold.isReducedMotionFallback).toBe(false);
    expect(unfold.arc.anticipation.durationMs).toBeGreaterThan(0);
    expect(unfold.arc.impact.durationMs).toBeGreaterThan(0);
    expect(unfold.arc.settle.durationMs).toBeGreaterThan(0);
    expect(unfold.rollerTravelPx).toBeGreaterThan(0);

    const unfoldRm = computeHanjiScrollUnfoldPhysics(true);
    expect(unfoldRm.isReducedMotionFallback).toBe(true);
    expect(unfoldRm.rollerTravelPx).toBe(0);
    expect(unfoldRm.opacityDurationMs).toBeLessThanOrEqual(REDUCED_MOTION_MAX_OPACITY_MS);
    expect(unfoldRm.arc.impact.scaleX).toBe(1);
    expect(unfoldRm.arc.impact.scaleY).toBe(1);
    expect(unfoldRm.arc.impact.translateY).toBe(0);

    // 2. Step 1: Stretch & Ear Perk (volume-preserving scaleX * scaleY ~= 1)
    const stretch = computeStretchGreetPhysics(false);
    expect(stretch.isReducedMotionFallback).toBe(false);
    expect(Math.abs(stretch.stretchScaleX * stretch.stretchScaleY - 1)).toBeLessThan(0.015);
    expect(stretch.stretchScaleY).toBeGreaterThan(1);
    expect(Math.abs(stretch.earPerkDeg)).toBeGreaterThan(0);
    expect(stretch.earDelayMs).toBeGreaterThan(0);

    const stretchRm = computeStretchGreetPhysics(true);
    expect(stretchRm.isReducedMotionFallback).toBe(true);
    expect(stretchRm.stretchScaleX).toBe(1);
    expect(stretchRm.stretchScaleY).toBe(1);
    expect(stretchRm.earPerkDeg).toBe(0);
    expect(stretchRm.opacityDurationMs).toBeLessThanOrEqual(REDUCED_MOTION_MAX_OPACITY_MS);

    // 3. Step 2: First Pet (livingMotion computePetPhysicsResponse + ink ripple ring)
    const bounds = { x: 40, y: 180, width: 220, height: 220 };
    const pet = computeFirstPetPhysics(180, 260, bounds, false, 3);
    expect(pet.ritualId).toBe('brush_pet');
    expect(pet.isReducedMotionFallback).toBe(false);
    expect(Math.abs(pet.petPhysics.scaleX * pet.petPhysics.scaleY - 1)).toBeLessThan(0.015);
    expect(pet.petPhysics.particles.length).toBeGreaterThan(0);
    expect(pet.petPhysics.particles.length).toBeLessThanOrEqual(MAX_PET_PARTICLES);
    expect(pet.inkRippleRing.endScale).toBeGreaterThan(pet.inkRippleRing.startScale);

    const petRm = computeFirstPetPhysics(180, 260, bounds, true, 3);
    expect(petRm.isReducedMotionFallback).toBe(true);
    expect(petRm.petPhysics.particles).toHaveLength(0);
    expect(petRm.petPhysics.scaleX).toBe(1);
    expect(petRm.petPhysics.scaleY).toBe(1);
    expect(petRm.inkRippleRing.startScale).toBe(1);
    expect(petRm.inkRippleRing.endScale).toBe(1);
    expect(petRm.inkRippleRing.durationMs).toBeLessThanOrEqual(REDUCED_MOTION_MAX_OPACITY_MS);

    // 4. Step 3: First Tea -> Smooth Maru Exit Fade (no 0ms cut jump)
    const tea = computeFirstTeaPhysics(false);
    expect(tea.ritualId).toBe('tea_pour');
    expect(tea.refreshmentId).toBe('yuja_tea');
    expect(Math.abs(tea.bouncePhysics.bounceScaleX * tea.bouncePhysics.bounceScaleY - 1)).toBeLessThan(0.015);
    expect(tea.exitFadeDurationMs).toBe(FIRST_MEETING_EXIT_FADE_MS);
    expect(tea.exitFadeDurationMs).toBeGreaterThanOrEqual(300);

    const teaRm = computeFirstTeaPhysics(true);
    expect(teaRm.isReducedMotionFallback).toBe(true);
    expect(teaRm.bouncePhysics.bounceScaleX).toBe(1);
    expect(teaRm.bouncePhysics.bounceScaleY).toBe(1);
    expect(teaRm.exitFadeDurationMs).toBe(REDUCED_FIRST_MEETING_EXIT_FADE_MS);
    expect(teaRm.exitFadeDurationMs).toBeLessThanOrEqual(REDUCED_MOTION_MAX_OPACITY_MS);
  });

  it('executes full 3-step tactile flow with single Phase 5 audio/haptic sync, smooth exit fade, honest raising state reflection, and persistence across relaunch', () => {
    const nowRef = { ms: 1_798_600_000_000 };
    const kv = createMemKV();
    const timers = createFakeTimers();
    const spy = createSpyChoreographer(nowRef);
    const appliedPets: number[] = [];
    const appliedTeas: { id: string; at: number }[] = [];

    const ctrl = createFirstMeetingController({
      storage: kv,
      choreographer: spy.choreographer,
      now: () => nowRef.ms,
      setTimeout: timers.setTimeout,
      clearTimeout: timers.clearTimeout,
      onApplyFirstPet: (ts) => appliedPets.push(ts),
      onApplyFirstTea: (id, ts) => appliedTeas.push({ id, at: ts }),
    });

    expect(ctrl.getState().stepId).toBe('stretch_greet');
    expect(ctrl.isOverlayVisible()).toBe(true);

    // Step 1 -> Step 2
    const step1Res = ctrl.advanceFromGreet({ nowMs: nowRef.ms });
    expect(step1Res.accepted).toBe(true);
    expect(ctrl.getState().stepId).toBe('first_pet');

    // Step 2: Pet Mongmangi -> single brush_pet audio + haptic, then smooth settle into Step 3
    nowRef.ms += 400;
    const bounds = { x: 0, y: 0, width: 200, height: 200 };
    const petRes = ctrl.performFirstPet(120, 95, bounds, {
      nowMs: nowRef.ms,
      reduceMotion: false,
      quietMode: false,
      audioEnabled: true,
      hapticsEnabled: true,
    });
    expect(petRes.accepted).toBe(true);
    expect(petRes.choreographyTriggered).toBe(true);
    expect(petRes.physics).not.toBeNull();
    expect(appliedPets).toHaveLength(1);
    expect(spy.audioCalls.filter((c) => c.assetKey === 'pet_hum')).toHaveLength(1);

    // Rapid duplicate pet taps during settle are blocked (zero duplicate step skip / audio)
    const dupPet = ctrl.performFirstPet(125, 95, bounds, { nowMs: nowRef.ms + 50 });
    expect(dupPet.accepted).toBe(false);
    expect(spy.audioCalls.filter((c) => c.assetKey === 'pet_hum')).toHaveLength(1);

    // Flush pet settle timer -> enters Step 3
    expect(timers.pendingCount()).toBe(1);
    timers.flushAll();
    expect(ctrl.getState().stepId).toBe('first_tea_to_maru');
    expect(ctrl.getState().petCompleted).toBe(true);

    // Step 3: Offer Warm Tea -> single tea_pour audio + haptic + raising state callback + smooth exiting fade (not 0ms jump!)
    nowRef.ms += FIRST_MEETING_PET_SETTLE_MS + 400;
    const teaRes = ctrl.offerFirstTea({
      nowMs: nowRef.ms,
      reduceMotion: false,
      quietMode: false,
      audioEnabled: true,
      hapticsEnabled: true,
    });
    expect(teaRes.accepted).toBe(true);
    expect(teaRes.choreographyTriggered).toBe(true);
    expect(teaRes.physics?.refreshmentId).toBe('yuja_tea');
    expect(appliedTeas).toEqual([{ id: 'yuja_tea', at: nowRef.ms }]);
    expect(spy.audioCalls.filter((c) => c.assetKey === 'kettle_tea')).toHaveLength(1);

    // During smooth Hanji scroll exit fade, phase is 'exiting' (no abrupt 0ms cut jump)
    expect(ctrl.getState().phase).toBe('exiting');
    expect(ctrl.isOverlayVisible()).toBe(true);

    // Duplicate tea tap during exit fade is blocked (no double tea_pour or double serveRefreshment)
    const dupTea = ctrl.offerFirstTea({ nowMs: nowRef.ms + 40 });
    expect(dupTea.accepted).toBe(false);
    expect(appliedTeas).toHaveLength(1);
    expect(spy.audioCalls.filter((c) => c.assetKey === 'kettle_tea')).toHaveLength(1);

    // Finish smooth exit fade -> completed & hidden
    timers.flushAll();
    expect(ctrl.getState().phase).toBe('completed');
    expect(ctrl.getState().completed).toBe(true);
    expect(ctrl.getState().skipped).toBe(false);
    expect(ctrl.isOverlayVisible()).toBe(false);

    // Persisted in unified storage so relaunch never shows onboarding again (Phase 3 & Phase 8 compatible)
    const reloaded = loadFirstMeetingStateSync(kv);
    expect(reloaded.completed).toBe(true);
    expect(reloaded.phase).toBe('completed');
    expect(reloaded.teaOffered).toBe(true);

    const legacyReloaded = loadOnboardingStateSync(kv);
    expect(legacyReloaded.completed).toBe(true);
    expect(legacyReloaded.skipped).toBe(false);

    ctrl.dispose();
    expect(ctrl.getLifecycleStats().activeTimerCount).toBe(0);
  });

  it('allows immediate 1-tap skipToMaru from every step and persists so relaunch stays clean', () => {
    for (const targetStep of [0, 1, 2]) {
      const nowRef = { ms: 1_798_600_100_000 };
      const kv = createMemKV();
      const timers = createFakeTimers();
      const ctrl = createFirstMeetingController({
        storage: kv,
        now: () => nowRef.ms,
        setTimeout: timers.setTimeout,
        clearTimeout: timers.clearTimeout,
      });

      if (targetStep >= 1) {
        ctrl.advanceFromGreet({ nowMs: nowRef.ms });
        nowRef.ms += 400;
      }
      if (targetStep >= 2) {
        ctrl.performFirstPet(100, 100, { x: 0, y: 0, width: 200, height: 200 }, { nowMs: nowRef.ms });
        timers.flushAll();
        nowRef.ms += 400;
      }

      const skipRes = ctrl.skipToMaru({ nowMs: nowRef.ms });
      expect(skipRes.accepted).toBe(true);
      expect(ctrl.getState().completed).toBe(true);
      expect(ctrl.getState().skipped).toBe(true);
      expect(ctrl.isOverlayVisible()).toBe(false);
      expect(timers.pendingCount()).toBe(0);

      const relaunched = createFirstMeetingController({ storage: kv, now: () => nowRef.ms + 60_000 });
      expect(relaunched.getState().completed).toBe(true);
      expect(relaunched.isOverlayVisible()).toBe(false);
      ctrl.dispose();
      relaunched.dispose();
    }
  });

  it('defends against rapid spam, clock regression, NaN/null/corrupted storage, and storage throw without crashing', () => {
    const nowRef = { ms: 1_798_600_200_000 };
    const timers = createFakeTimers();
    const throwingKv: KeyValueStore = {
      getString: () => {
        throw new Error('disk_read_error');
      },
      set: () => {
        throw new Error('disk_full_error');
      },
      remove: () => {
        throw new Error('disk_remove_error');
      },
    };

    // Corrupted / adversarial storage payloads never crash
    expect(loadFirstMeetingStateSync(throwingKv).stepId).toBe('stretch_greet');
    expect(saveFirstMeetingStateSync(throwingKv, createInitialFirstMeetingState())).toBe(false);
    expect(sanitizeFirstMeetingState(null).stepId).toBe('stretch_greet');
    expect(sanitizeFirstMeetingState(undefined).stepId).toBe('stretch_greet');
    expect(sanitizeFirstMeetingState('corrupted').stepId).toBe('stretch_greet');
    expect(sanitizeFirstMeetingState({ v: 1, stepIndex: Number.NaN, completedAtMs: Number.NaN }).stepIndex).toBe(0);
    expect(sanitizeFirstMeetingState({ v: 1, stepIndex: 999, completed: false }).stepIndex).toBe(2);
    expect(sanitizeFirstMeetingState(JSON.parse('{"v":1,"__proto__":{"polluted":true},"stepIndex":1}')).stepIndex).toBe(1);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();

    const ctrl = createFirstMeetingController({
      storage: throwingKv,
      now: () => nowRef.ms,
      setTimeout: timers.setTimeout,
      clearTimeout: timers.clearTimeout,
    });

    // Invalid timestamps rejected cleanly
    expect(ctrl.advanceFromGreet({ nowMs: Number.NaN }).accepted).toBe(false);
    expect(ctrl.advanceFromGreet({ nowMs: -50 }).accepted).toBe(false);
    expect(ctrl.advanceFromGreet({ nowMs: 1e16 }).accepted).toBe(false);

    // Valid Step 1 advance
    expect(ctrl.advanceFromGreet({ nowMs: nowRef.ms }).accepted).toBe(true);
    // Rapid spam within cooldown blocked
    expect(
      ctrl.performFirstPet(100, 100, { x: 0, y: 0, width: 200, height: 200 }, {
        nowMs: nowRef.ms + Math.floor(MIN_FIRST_MEETING_COOLDOWN_MS / 2),
      }).accepted,
    ).toBe(false);

    // Clock regression (NTP backward jump) does NOT deadlock the user
    const regressedTs = nowRef.ms - 10_000;
    const afterRegression = ctrl.performFirstPet(
      Number.NaN,
      Number.POSITIVE_INFINITY,
      { x: 0, y: 0, width: -10, height: 0 },
      { nowMs: regressedTs },
    );
    expect(afterRegression.accepted).toBe(true);
    expect(Number.isFinite(afterRegression.physics!.petPhysics.gazeX)).toBe(true);
    expect(Number.isFinite(afterRegression.physics!.petPhysics.scaleX)).toBe(true);
    expect(afterRegression.physics!.petPhysics.particles.length).toBeLessThanOrEqual(MAX_PET_PARTICLES);
    ctrl.dispose();
  });

  it('honestly updates real Phase1RaisingStore care state (teaAroma & heartWarmth) when completing Step 2 pet and Step 3 tea', () => {
    const nowRef = { ms: Date.UTC(2026, 11, 30, 5, 30) };
    const kv = createMemKV();
    const timers = createFakeTimers();
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowRef.ms });
    expect(store.getState().care.teaAroma).toBe(0);
    expect(store.getState().care.heartWarmth).toBe(0);

    const ctrl = createFirstMeetingController({
      storage: kv,
      now: () => nowRef.ms,
      setTimeout: timers.setTimeout,
      clearTimeout: timers.clearTimeout,
      onApplyFirstPet: (ts) => {
        store.dispatch({ type: 'gentleCare', careId: 'pat_head', nowMs: ts });
      },
      onApplyFirstTea: (refreshmentId, ts) => {
        store.dispatch({ type: 'serveRefreshment', refreshmentId, nowMs: ts });
      },
    });

    ctrl.advanceFromGreet({ nowMs: nowRef.ms });
    nowRef.ms += 400;
    ctrl.performFirstPet(90, 90, { x: 0, y: 0, width: 184, height: 184 }, { nowMs: nowRef.ms });
    timers.flushAll();
    nowRef.ms += 1200;
    ctrl.offerFirstTea({ nowMs: nowRef.ms });
    timers.flushAll();

    const after = store.getState();
    expect(after.care.teaAroma).toBe(1);
    expect(after.care.totalTeaAroma).toBe(1);
    expect(after.care.heartWarmth).toBe(2);
    expect(after.care.totalHeartWarmth).toBe(2);
    expect(after.care.recentRefreshmentId).toBe('yuja_tea');
    expect(after.care.activeDayKeys).toHaveLength(1);
    ctrl.dispose();
  });

  it('respects quietMode (zero audio/haptics) and halts in 0ms on K3 109 crisis guard with complete timer & handle cleanup', () => {
    const nowRef = { ms: 1_798_600_300_000 };
    const kv = createMemKV();
    const timers = createFakeTimers();
    const spy = createSpyChoreographer(nowRef);
    const stopHandle = vi.fn();

    const ctrl = createFirstMeetingController({
      storage: kv,
      choreographer: spy.choreographer,
      now: () => nowRef.ms,
      setTimeout: timers.setTimeout,
      clearTimeout: timers.clearTimeout,
    });
    ctrl.registerStopHandle(stopHandle);

    // quietMode=true suppresses overlay & blocks all audio/haptics
    expect(ctrl.isOverlayVisible({ quietMode: true })).toBe(false);
    ctrl.advanceFromGreet({ nowMs: nowRef.ms, quietMode: true });
    nowRef.ms += 400;
    const quietPet = ctrl.performFirstPet(
      100,
      100,
      { x: 0, y: 0, width: 200, height: 200 },
      { nowMs: nowRef.ms, quietMode: true, audioEnabled: true, hapticsEnabled: true },
    );
    expect(quietPet.accepted).toBe(true);
    expect(quietPet.choreographyTriggered).toBe(false);
    expect(spy.audioCalls).toHaveLength(0);
    expect(spy.hapticCalls).toHaveLength(0);
    expect(timers.pendingCount()).toBe(1);

    // K3 109 Crisis Guard triggers -> 0ms immediate halt!
    ctrl.haltForCrisis();
    expect(ctrl.getState().crisisHalted).toBe(true);
    expect(ctrl.isOverlayVisible()).toBe(false);
    expect(timers.pendingCount()).toBe(0);
    expect(stopHandle).toHaveBeenCalledTimes(1);
    expect(spy.getCrisisCount()).toBe(1);

    // Post-crisis interactions are strictly rejected
    const postCrisisTea = ctrl.offerFirstTea({ nowMs: nowRef.ms + 2000 });
    expect(postCrisisTea.accepted).toBe(false);
    expect(postCrisisTea.reason).toBe('crisis_halted');
    expect(spy.audioCalls).toHaveLength(0);
    expect(ctrl.getLifecycleStats().activeTimerCount).toBe(0);
    expect(ctrl.getLifecycleStats().activeStopHandleCount).toBe(0);
  });

  it('enforces 100% KO/EN symmetry, zero Hangul in EN, zero exclamation marks, and zero QA-3 coaching/guilt words', () => {
    for (let idx = 0; idx < FIRST_MEETING_STEP_IDS.length; idx += 1) {
      const state = sanitizeFirstMeetingState({ v: 1, stepIndex: idx, completed: false });
      const koPres = getFirstMeetingPresentation({ state, locale: 'ko', reduceMotion: false, quietMode: false });
      const enPres = getFirstMeetingPresentation({ state, locale: 'en', reduceMotion: false, quietMode: false });

      for (const field of [
        koPres.title,
        koPres.body,
        koPres.promptLabel,
        koPres.actionLabel,
        koPres.skipLabel,
        koPres.reactionLine,
        koPres.calmFooterNote,
      ]) {
        expect(field.trim().length).toBeGreaterThan(0);
        expect(field).toMatch(HANGUL_RE);
        expect(field).not.toMatch(EXCLAMATION_RE);
        expect(field).not.toMatch(QA3_COACHING_AND_GUILT_RE);
      }

      for (const field of [
        enPres.title,
        enPres.body,
        enPres.promptLabel,
        enPres.actionLabel,
        enPres.skipLabel,
        enPres.reactionLine,
        enPres.calmFooterNote,
      ]) {
        expect(field.trim().length).toBeGreaterThan(0);
        expect(field).not.toMatch(HANGUL_RE);
        expect(field).not.toMatch(EXCLAMATION_RE);
        expect(field).not.toMatch(QA3_COACHING_AND_GUILT_RE);
      }
    }
  });
});

describe('Phase 8 Non-Form Hanji Scroll UI & Real App Wiring', () => {
  afterEach(() => {
    setLanguagePref('ko');
    capturedPressHandlers.clear();
    vi.restoreAllMocks();
  });

  it('renders FirstMeetingScrollOverlay with >= 48dp touch targets, KO/EN support, and zero rendering when quiet', () => {
    setLanguagePref('ko');
    const koHtml = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: createMemKV(),
        locale: 'ko',
        reduceMotion: false,
        quiet: false,
        audioEnabled: true,
        hapticsEnabled: true,
        onApplyFirstPet: () => undefined,
        onApplyFirstTea: () => undefined,
        onComplete: () => undefined,
      }),
    );

    expect(koHtml).toContain('data-testid="phase3-onboarding-overlay"');
    expect(koHtml).toContain('data-testid="phase8-first-meeting-scroll"');
    expect(koHtml).toContain('data-testid="phase3-onboarding-skip-btn"');
    expect(koHtml).toContain('data-testid="phase8-step-primary-btn"');

    // Verify touch targets >= 44pt (recommended >= 48dp)
    for (const tid of ['phase3-onboarding-skip-btn', 'phase8-step-primary-btn']) {
      const m = koHtml.match(new RegExp(`<button[^>]*data-testid="${tid}"[^>]*>`));
      expect(m, `missing button ${tid}`).not.toBeNull();
      const minH = m![0].match(/data-min-height="(\d+(?:\.\d+)?)"/);
      expect(minH, `missing minHeight on ${tid}`).not.toBeNull();
      expect(Number(minH![1])).toBeGreaterThanOrEqual(48);
    }

    // EN locale renders zero Hangul
    setLanguagePref('en');
    const enHtml = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: createMemKV(),
        locale: 'en',
        reduceMotion: false,
        quiet: false,
        audioEnabled: true,
        hapticsEnabled: true,
        onApplyFirstPet: () => undefined,
        onApplyFirstTea: () => undefined,
        onComplete: () => undefined,
      }),
    );
    expect(enHtml).toContain('data-testid="phase8-first-meeting-scroll"');
    expect(enHtml).not.toMatch(HANGUL_RE);

    // quiet=true (K3 109 / mourn) renders empty immediately (0ms suppression)
    const quietHtml = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: createMemKV(),
        locale: 'ko',
        reduceMotion: false,
        quiet: true,
        audioEnabled: true,
        hapticsEnabled: true,
        onApplyFirstPet: () => undefined,
        onApplyFirstTea: () => undefined,
        onComplete: () => undefined,
      }),
    );
    expect(quietHtml).toBe('');
  });

  it('wires FirstMeetingScrollOverlay cleanly into Phase1RaisingShell and GameApp with 100% useNativeDriver: true and zero static onboarding duplication', () => {
    const nowMs = Date.UTC(2026, 11, 30, 5, 30);
    const freshStore = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const html = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store: freshStore,
        onboardingStorage: createMemKV(),
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
      }),
    );
    // [v3 M3-01] Cold boot opens living Hanok Maru immediately (0-step depth) with first-visit teacup ring & whisper;
    // FirstMeetingScrollOverlay stays wired cleanly inside Phase1RaisingShell for explicit replay.
    expect(html).not.toContain('data-testid="phase3-onboarding-overlay"');
    expect(html).toContain('data-testid="v3-first-visit-whisper"');
    expect(html).toContain('data-testid="v3-first-visit-tea-ring"');

    // Static source invariants: useNativeDriver: true 100%, zero useNativeDriver: false, zero static Phase 3 box duplication
    const overlaySrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/FirstMeetingScrollOverlay.tsx'),
      'utf8',
    );
    expect(overlaySrc).not.toContain('useNativeDriver: false');
    expect(overlaySrc).toContain('useNativeDriver: true');
    expect(overlaySrc).toContain('dispose()');

    const shellSrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/screens/phase1/Phase1RaisingShell.tsx'),
      'utf8',
    );
    expect(shellSrc).toContain('FirstMeetingScrollOverlay');
    expect(shellSrc).not.toContain('onboardingCard:');

    const gameAppSrc = readFileSync(path.join(MOBILE_ROOT, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('Phase1RaisingShell');
    expect(gameAppSrc).toContain('choreographer={ritualChoreographer}');
    expect(gameAppSrc).toContain('reduceMotion={reduceMotionEnabled}');
  });
});

describe('Phase 8 Round 2 QA Regression Suite (2H / 4M / 3L)', () => {
  afterEach(() => {
    setLanguagePref('ko');
    capturedPressHandlers.clear();
    vi.restoreAllMocks();
  });

  it('H-1: respects locale="en" prop strictly even when global language pref remains "ko" (zero Hangul leakage)', () => {
    setLanguagePref('ko');
    const enHtml = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: createMemKV(),
        locale: 'en',
        reduceMotion: false,
        quiet: false,
        audioEnabled: true,
        hapticsEnabled: true,
      }),
    );

    expect(enHtml).not.toMatch(HANGUL_RE);
    expect(enHtml).toContain('1 of 3');
    expect(enHtml).toContain('Mongmangi first meeting hanji scroll');
    expect(enHtml).toContain('Skip first meeting and enter the veranda now');
    expect(enHtml).toContain('Mongmangi stretching softly with perked ears');
  });

  it('H-2: survives React 19 StrictMode mount -> dispose -> reactivate remount cycle without permanent lockout or render-time mutation', () => {
    const nowRef = { ms: 1_798_700_000_000 };
    const kv = createMemKV();
    const timers = createFakeTimers();
    const spy = createSpyChoreographer(nowRef);

    const ctrl = createFirstMeetingController({
      storage: kv,
      choreographer: spy.choreographer,
      now: () => nowRef.ms,
      setTimeout: timers.setTimeout,
      clearTimeout: timers.clearTimeout,
    });

    // Simulate React 19 StrictMode effect cleanup then remount
    ctrl.dispose();
    expect(ctrl.getLifecycleStats().disposed).toBe(true);
    ctrl.reactivate();
    expect(ctrl.getLifecycleStats().disposed).toBe(false);
    expect(ctrl.isOverlayVisible()).toBe(true);

    // Full 3-step sequence must still work 100% after StrictMode remount
    expect(ctrl.advanceFromGreet({ nowMs: nowRef.ms }).accepted).toBe(true);
    nowRef.ms += 400;
    const pet = ctrl.performFirstPet(
      90,
      90,
      { x: 0, y: 0, width: 184, height: 184 },
      { nowMs: nowRef.ms, audioEnabled: true, hapticsEnabled: true },
    );
    expect(pet.accepted).toBe(true);
    expect(pet.choreographyTriggered).toBe(true);
    timers.flushAll();
    nowRef.ms += 1200;
    const tea = ctrl.offerFirstTea({ nowMs: nowRef.ms, audioEnabled: true, hapticsEnabled: true });
    expect(tea.accepted).toBe(true);
    expect(tea.choreographyTriggered).toBe(true);
    timers.flushAll();
    expect(ctrl.getState().completed).toBe(true);

    // Verify overlay uses reactivate() and updates choreographer strictly inside useEffect (not render body)
    const overlaySrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/FirstMeetingScrollOverlay.tsx'),
      'utf8',
    );
    expect(overlaySrc).toContain('reactivate()');
    expect(overlaySrc).not.toMatch(/^ {2}ctrlBox\.controller\.setChoreographer\(/m);
    expect(overlaySrc).toMatch(/useEffect\(\(\) => \{\n\s+ctrlBox\.controller\.setChoreographer\(choreographer\);/);
  });

  it('M-1: dynamically latches session after quiet clears mid-session so Step 2 pat_head never causes 0ms premature unmount', () => {
    // 1) Mount while quiet=true -> not latched, hidden
    const s0 = resolveFirstMeetingSessionState({
      enableOnboarding: true,
      effectiveQuiet: true,
      view: 'maru',
      onboardingSessionOpen: true,
      latched: false,
      isFreshUser: true,
    });
    expect(s0.showOverlay).toBe(false);
    expect(s0.nextLatched).toBe(false);

    // 2) quiet clears mid-session -> becomes visible AND dynamically latches true
    const s1 = resolveFirstMeetingSessionState({
      enableOnboarding: true,
      effectiveQuiet: false,
      view: 'maru',
      onboardingSessionOpen: true,
      latched: s0.nextLatched,
      isFreshUser: true,
    });
    expect(s1.showOverlay).toBe(true);
    expect(s1.nextLatched).toBe(true);

    // 3) Step 2 pat_head sets lastInteractionAtMs !== null (isFreshUser becomes false) -> MUST remain mounted!
    const s2 = resolveFirstMeetingSessionState({
      enableOnboarding: true,
      effectiveQuiet: false,
      view: 'maru',
      onboardingSessionOpen: true,
      latched: s1.nextLatched,
      isFreshUser: false,
    });
    expect(s2.showOverlay).toBe(true);
    expect(s2.nextLatched).toBe(true);

    // 4) K3 109 quiet returns -> immediately hidden in 0ms
    const s3 = resolveFirstMeetingSessionState({
      enableOnboarding: true,
      effectiveQuiet: true,
      view: 'maru',
      onboardingSessionOpen: true,
      latched: s2.nextLatched,
      isFreshUser: false,
    });
    expect(s3.showOverlay).toBe(false);
  });

  it('M-2: blocks skipToMaru during Step 3 exiting fade so completed tea journey is never overwritten with skipped=true', () => {
    const nowRef = { ms: 1_798_700_100_000 };
    const kv = createMemKV();
    const timers = createFakeTimers();
    const ctrl = createFirstMeetingController({
      storage: kv,
      now: () => nowRef.ms,
      setTimeout: timers.setTimeout,
      clearTimeout: timers.clearTimeout,
    });

    ctrl.advanceFromGreet({ nowMs: nowRef.ms });
    nowRef.ms += 400;
    ctrl.performFirstPet(90, 90, { x: 0, y: 0, width: 184, height: 184 }, { nowMs: nowRef.ms });
    timers.flushAll();
    nowRef.ms += 1200;

    const teaRes = ctrl.offerFirstTea({ nowMs: nowRef.ms });
    expect(teaRes.accepted).toBe(true);
    expect(ctrl.getState().phase).toBe('exiting');

    // Attempt accidental skip during 520ms exit fade -> MUST be rejected & storage stays skipped=false
    const skipDuringExit = ctrl.skipToMaru({ nowMs: nowRef.ms + 80 });
    expect(skipDuringExit.accepted).toBe(false);
    expect(skipDuringExit.reason).toBe('already_completed');

    const storedDuringExit = loadFirstMeetingStateSync(kv);
    expect(storedDuringExit.completed).toBe(true);
    expect(storedDuringExit.skipped).toBe(false);
    expect(storedDuringExit.teaOffered).toBe(true);

    timers.flushAll();
    expect(ctrl.getState().completed).toBe(true);
    expect(ctrl.getState().skipped).toBe(false);
    ctrl.dispose();
  });

  it('M-3: meets WCAG SC 1.4.11 (>= 3.0:1) alpha-composited non-text contrast for inkDot, inkRippleRing (normal & reduceMotion), and stageBorder', () => {
    const parseHex = (h: string): [number, number, number] => {
      const clean = h.replace('#', '');
      return [
        parseInt(clean.slice(0, 2), 16),
        parseInt(clean.slice(2, 4), 16),
        parseInt(clean.slice(4, 6), 16),
      ];
    };
    const relLum = ([r, g, b]: [number, number, number]) => {
      const lin = (c: number) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const alphaContrast = (fgHex: string, alpha: number, bgHex: string) => {
      const [fr, fg, fb] = parseHex(fgHex);
      const [br, bg, bb] = parseHex(bgHex);
      const comp: [number, number, number] = [
        fr * alpha + br * (1 - alpha),
        fg * alpha + bg * (1 - alpha),
        fb * alpha + bb * (1 - alpha),
      ];
      const l1 = relLum(comp);
      const l2 = relLum(parseHex(bgHex));
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    const petNormal = computeFirstPetPhysics(90, 90, { x: 0, y: 0, width: 184, height: 184 }, false, 1);
    const petReduced = computeFirstPetPhysics(90, 90, { x: 0, y: 0, width: 184, height: 184 }, true, 1);

    const inactiveDotRatio = alphaContrast(
      FIRST_MEETING_PALETTE.inkDotInactive,
      1,
      FIRST_MEETING_PALETTE.hanjiPaper,
    );
    const rippleNormalRatio = alphaContrast(
      FIRST_MEETING_PALETTE.inkRipple,
      petNormal.inkRippleRing.peakOpacity,
      FIRST_MEETING_PALETTE.hanjiStage,
    );
    const rippleReducedRatio = alphaContrast(
      FIRST_MEETING_PALETTE.inkRipple,
      petReduced.inkRippleRing.peakOpacity,
      FIRST_MEETING_PALETTE.hanjiStage,
    );
    const stageBorderRatio = alphaContrast(
      FIRST_MEETING_PALETTE.stageBorder,
      1,
      FIRST_MEETING_PALETTE.hanjiPaper,
    );

    expect(inactiveDotRatio).toBeGreaterThanOrEqual(3.0);
    expect(rippleNormalRatio).toBeGreaterThanOrEqual(3.0);
    expect(rippleReducedRatio).toBeGreaterThanOrEqual(3.0);
    expect(stageBorderRatio).toBeGreaterThanOrEqual(3.0);
  });

  it('M-4: renders SafeArea-padded ScrollView container to prevent vertical clipping on small screens with large fontScale', () => {
    const html = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: createMemKV(),
        locale: 'ko',
      }),
    );
    expect(html).toContain('data-testid="phase8-scroll-container"');

    const overlaySrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/FirstMeetingScrollOverlay.tsx'),
      'utf8',
    );
    expect(overlaySrc).toContain('useSafeAreaInsets');
    expect(overlaySrc).toContain('ScrollView');
    expect(overlaySrc).toContain("justifyContent: 'center'");
  });

  it('L-1, L-2, L-3: guards quiet initial mount, rejects epoch 0, uses monotonic wall delta in shell, and keeps palette & step-1 effect clean', () => {
    // L-1: initially quiet render does not spuriously invoke choreographer.onCrisisGuardTriggered
    const nowRef = { ms: 1_798_700_200_000 };
    const spy = createSpyChoreographer(nowRef);
    const quietHtml = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: createMemKV(),
        choreographer: spy.choreographer,
        locale: 'ko',
        quiet: true,
      }),
    );
    expect(quietHtml).toBe('');
    expect(spy.getCrisisCount()).toBe(0);

    // L-2: epoch 0 rejected cleanly (aligned with refreshments.ts isValidEpochMs >= 1)
    const ctrl = createFirstMeetingController({ storage: createMemKV(), now: () => nowRef.ms });
    expect(ctrl.advanceFromGreet({ nowMs: 0 }).accepted).toBe(false);
    expect(ctrl.advanceFromGreet({ nowMs: 0 }).reason).toBe('invalid_timestamp');
    ctrl.dispose();

    // L-2 & L-3 static guards in shell & overlay
    const shellSrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/screens/phase1/Phase1RaisingShell.tsx'),
      'utf8',
    );
    expect(shellSrc).toContain('mountedWallMsRef');

    const overlaySrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/FirstMeetingScrollOverlay.tsx'),
      'utf8',
    );
    expect(overlaySrc).not.toContain('PHASE1_PALETTE');
    expect(overlaySrc).toContain("currentState.stepId !== 'stretch_greet'");
  });

  it('R2-M1: settles scrollUnfold to 1 (opacity=1, translateY=0, scaleY=1) on Step 2/3 resume and Step 1 fast tap (< 520ms)', () => {
    // Path A: Resume directly at Step 2 (first_pet) or Step 3 (first_tea_to_maru) from persisted storage
    for (const resumeIndex of [1, 2]) {
      const resumedKv = createMemKV({
        [FIRST_MEETING_STORAGE_KEY]: JSON.stringify({
          v: 1,
          stepIndex: resumeIndex,
          completed: false,
          skipped: false,
          completedAtMs: null,
        }),
      });
      const resumedHtml = renderToStaticMarkup(
        React.createElement(FirstMeetingScrollOverlay, {
          storage: resumedKv,
          locale: 'ko',
          reduceMotion: false,
          quiet: false,
        }),
      );
      const scrollTag = resumedHtml.match(/<div[^>]*data-testid="phase8-first-meeting-scroll"[^>]*>/);
      expect(scrollTag, `missing scroll node for resumeIndex=${resumeIndex}`).not.toBeNull();
      expect(scrollTag![0]).toContain('data-opacity="1"');
      expect(scrollTag![0]).toContain('data-translate-y="0"');
      expect(scrollTag![0]).toContain('data-scale-y="1"');

      // Also verify reduceMotion=true resume settles opacity=1 (not stuck at 0.7)
      const resumedRmHtml = renderToStaticMarkup(
        React.createElement(FirstMeetingScrollOverlay, {
          storage: resumedKv,
          locale: 'ko',
          reduceMotion: true,
          quiet: false,
        }),
      );
      const rmScrollTag = resumedRmHtml.match(
        /<div[^>]*data-testid="phase8-first-meeting-scroll"[^>]*>/,
      );
      expect(rmScrollTag).not.toBeNull();
      expect(rmScrollTag![0]).toContain('data-opacity="1"');
    }

    // Path B: Fast tap out of Step 1 (< 520ms) immediately snaps scrollUnfold to 1 (never stuck mid-unfold)
    const overlaySrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/FirstMeetingScrollOverlay.tsx'),
      'utf8',
    );
    expect(overlaySrc).toContain('unfoldVal?.setValue(1)');
    expect(overlaySrc).toContain('scrollUnfold.current?.setValue(1)');
  });

  it('[Wave 3.7A #6] renders Step 3 celadon tea medallion cleanly without floating yellow vertical bars (||) in Light & Dark modes', () => {
    for (const themeMode of ['light', 'dark'] as const) {
      for (const reduceMotion of [false, true] as const) {
        const step3Kv = createMemKV({
          [FIRST_MEETING_STORAGE_KEY]: JSON.stringify({
            v: 1,
            stepIndex: 2,
            completed: false,
            skipped: false,
            completedAtMs: null,
          }),
        });
        const html = renderToStaticMarkup(
          React.createElement(FirstMeetingScrollOverlay, {
            storage: step3Kv,
            locale: 'ko',
            themeMode,
            reduceMotion,
            quiet: false,
          }),
        );
        expect(html).toContain('data-testid="phase8-step-first_tea_to_maru"');
        expect(html).toContain('data-testid="phase8-colophon-seal"');
        expect(html).toContain('data-testid="phase8-tea-cup-visual"');
        expect(html).toContain('\u8336');
        // Celadon tea medallion renders cleanly with zero floating empty bar divs (||) above it
        expect(html).toContain(
          '<div data-testid="phase8-tea-cup-visual"><div><div><span>\u8336</span></div></div></div>',
        );
        expect(html).not.toContain('rgba(248, 198, 118');
        expect(html).not.toContain('rgba(227, 191, 133');
      }
    }

    const overlaySrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/raising/FirstMeetingScrollOverlay.tsx'),
      'utf8',
    );
    expect(overlaySrc).not.toContain('teaSteamRow');
    expect(overlaySrc).not.toContain('teaSteamWisp');
    expect(overlaySrc).not.toContain('teaSteamWispTall');
    expect(overlaySrc).not.toContain('teaGlow');
    expect(overlaySrc).toContain('teaSealMedallion');
    expect(overlaySrc).toContain('useNativeDriver: true');
    expect(overlaySrc).not.toContain('useNativeDriver: false');
  });
});
