// v5.0 Phase 5 Session 1 — First 60s Zero-Explanation First-Touch Onboarding
// - 0 explanatory modals, 0 tutorial arrows, 100% translucent hanji overlay so 3D Daecheongmaru & living Mongmangi
//   remain visible right from frame 1 (cold-boot launcher compatible).
// - 3 tactile beats:
//   1) Reanimated 60fps parallax hanji sliding doors gently parting + 1 warm Hanok line
//   2) First pet touch/rub on Mongmangi -> squash-stretch + golden Skia/particle shimmer + CC0 purr/pat + haptic
//   3) Nickname input (default '몽망이' prefilled, 1-tap '이대로 시작하기' instant pass, custom name persisted)
// - Persists completion flag under `v5_first_touch_completed_v1` (sync KeyValueStore + optional AsyncStorage + memory fallback)
//   and completely unmounts once completed or for returning users.
// - C1 Bridgeless Worklet Guard: every useSafeAnimatedStyle callback starts with `'worklet';`.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { playFoley, stopFoley } from '../../audio/v5FoleyRegistry';
import { V5_ONBOARDING_COPY } from '../../i18n/v5Phase5Copy';
import type { KeyValueStore } from '../../raising';
import {
  ReanimatedView,
  safeWithSpring,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { getSkiaRuntime } from '../../ui/v4/skiaRuntimeSafe';
import { SafeGestureDetector, createSafePanGesture } from '../components/gestureSafe';
import { useSafeInsetsSafe } from '../components/safeAreaSafe';
import { computeDoorHalfWidth } from '../components/SlidingDoorTransition';
import {
  safeEasingInOutSine,
  safeEasingOutCubic,
  safeWithSequence,
  safeWithTimingEased,
  triggerTactileHaptic,
} from '../motion/reanimatedExtras';

export const FIRST_TOUCH_COMPLETED_KEY = 'v5_first_touch_completed_v1' as const;
export const FIRST_TOUCH_NICKNAME_KEY = 'v5_companion_nickname_v1' as const;
export const FIRST_TOUCH_MAX_NICKNAME_LEN = 12 as const;
export const DEFAULT_COMPANION_NICKNAME = V5_ONBOARDING_COPY.defaultNickname;

export type FirstTouchStep = 'door' | 'pet' | 'name' | 'done';

export interface AsyncStorageLike {
  readonly getItem: (key: string) => Promise<string | null>;
  readonly setItem: (key: string, value: string) => Promise<void>;
}

export type FirstTouchStorageAdapter = KeyValueStore | AsyncStorageLike;

const memoryFlagStore = new Map<string, string>();

export function resetFirstTouchMemoryCache(): void {
  memoryFlagStore.clear();
}

function isSyncKvStore(storage: FirstTouchStorageAdapter | null | undefined): storage is KeyValueStore {
  return Boolean(storage && typeof (storage as KeyValueStore).getString === 'function');
}

function isAsyncStore(storage: FirstTouchStorageAdapter | null | undefined): storage is AsyncStorageLike {
  return Boolean(storage && typeof (storage as AsyncStorageLike).getItem === 'function');
}

export function sanitizeCompanionNickname(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return DEFAULT_COMPANION_NICKNAME;
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, FIRST_TOUCH_MAX_NICKNAME_LEN);
  return cleaned.length > 0 ? cleaned : DEFAULT_COMPANION_NICKNAME;
}

export function isFirstTouchCompletedSync(storage?: FirstTouchStorageAdapter | null): boolean {
  if (isSyncKvStore(storage)) {
    try {
      const val = storage.getString(FIRST_TOUCH_COMPLETED_KEY);
      if (val === '1' || val === 'true') return true;
      return false;
    } catch {
      return memoryFlagStore.get(FIRST_TOUCH_COMPLETED_KEY) === '1';
    }
  }
  return memoryFlagStore.get(FIRST_TOUCH_COMPLETED_KEY) === '1';
}

export async function isFirstTouchCompletedAsync(
  storage?: FirstTouchStorageAdapter | null,
): Promise<boolean> {
  if (isSyncKvStore(storage)) {
    return isFirstTouchCompletedSync(storage);
  }
  if (isAsyncStore(storage)) {
    try {
      const val = await storage.getItem(FIRST_TOUCH_COMPLETED_KEY);
      if (val === '1' || val === 'true') {
        memoryFlagStore.set(FIRST_TOUCH_COMPLETED_KEY, '1');
        return true;
      }
      return false;
    } catch {
      return memoryFlagStore.get(FIRST_TOUCH_COMPLETED_KEY) === '1';
    }
  }
  return memoryFlagStore.get(FIRST_TOUCH_COMPLETED_KEY) === '1';
}

export function markFirstTouchCompleted(storage?: FirstTouchStorageAdapter | null): void {
  memoryFlagStore.set(FIRST_TOUCH_COMPLETED_KEY, '1');
  if (isSyncKvStore(storage)) {
    try {
      storage.set(FIRST_TOUCH_COMPLETED_KEY, '1');
    } catch {
      // keep memory fallback
    }
    return;
  }
  if (isAsyncStore(storage)) {
    void storage.setItem(FIRST_TOUCH_COMPLETED_KEY, '1').catch(() => undefined);
  }
}

export function loadCompanionNicknameSync(storage?: FirstTouchStorageAdapter | null): string {
  if (isSyncKvStore(storage)) {
    try {
      const raw = storage.getString(FIRST_TOUCH_NICKNAME_KEY);
      if (raw) return sanitizeCompanionNickname(raw);
    } catch {
      // fallback below
    }
  }
  const mem = memoryFlagStore.get(FIRST_TOUCH_NICKNAME_KEY);
  return sanitizeCompanionNickname(mem);
}

export function saveCompanionNickname(
  storage: FirstTouchStorageAdapter | null | undefined,
  rawName: string,
): string {
  const safe = sanitizeCompanionNickname(rawName);
  memoryFlagStore.set(FIRST_TOUCH_NICKNAME_KEY, safe);
  if (isSyncKvStore(storage)) {
    try {
      storage.set(FIRST_TOUCH_NICKNAME_KEY, safe);
    } catch {
      // ignore write failure
    }
  } else if (isAsyncStore(storage)) {
    void storage.setItem(FIRST_TOUCH_NICKNAME_KEY, safe).catch(() => undefined);
  }
  return safe;
}

export function advanceFirstTouchStep(current: FirstTouchStep): FirstTouchStep {
  if (current === 'door') return 'pet';
  if (current === 'pet') return 'name';
  return 'done';
}

export interface FirstTouchCompletePayload {
  readonly nickname: string;
}

export interface FirstTouchOnboardingProps {
  readonly storage?: FirstTouchStorageAdapter | null;
  readonly initialStep?: FirstTouchStep;
  readonly autoOpenDoorMs?: number;
  readonly onPetBurst?: (x: number, y: number) => void;
  readonly onComplete: (payload: FirstTouchCompletePayload) => void;
}

const GOLDEN_SPARK_SEEDS = [
  { id: 0, dx: -44, dy: -36, r: 4.4 },
  { id: 1, dx: 42, dy: -28, r: 3.8 },
  { id: 2, dx: -26, dy: -56, r: 3.2 },
  { id: 3, dx: 22, dy: -52, r: 4.6 },
  { id: 4, dx: -56, dy: -12, r: 3.4 },
  { id: 5, dx: 54, dy: -8, r: 3.6 },
  { id: 6, dx: 0, dy: -64, r: 4.2 },
] as const;

export function FirstTouchOnboarding({
  storage = null,
  initialStep = 'door',
  autoOpenDoorMs = 950,
  onPetBurst,
  onComplete,
}: FirstTouchOnboardingProps) {
  const insets = useSafeInsetsSafe();
  const dims = useWindowDimensions();
  const skia = getSkiaRuntime();

  const [step, setStep] = useState<FirstTouchStep>(() =>
    isFirstTouchCompletedSync(storage) ? 'done' : initialStep,
  );
  const [nickname, setNickname] = useState<string>(() => loadCompanionNicknameSync(storage));
  const [petSparkVisible, setPetSparkVisible] = useState<boolean>(false);

  const halfWidth = computeDoorHalfWidth(dims.width);
  const doorOpenProgress = useSafeSharedValue(initialStep === 'door' ? 0.18 : 1);
  const halfWidthSv = useSafeSharedValue(halfWidth);
  const petSquashX = useSafeSharedValue(1);
  const petSquashY = useSafeSharedValue(1);
  const haloOpacity = useSafeSharedValue(0.35);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  useEffect(() => {
    halfWidthSv.value = halfWidth;
  }, [halfWidth, halfWidthSv]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of timers) clearTimeout(id);
      timers.clear();
      stopFoley('gentle_purr_loop');
    };
  }, []);

  // Hydrate async storage flag if an AsyncStorage-like adapter was supplied
  useEffect(() => {
    if (!isAsyncStore(storage)) return;
    let alive = true;
    void isFirstTouchCompletedAsync(storage).then((done) => {
      if (alive && done) {
        setStep('done');
      }
    });
    return () => {
      alive = false;
    };
  }, [storage]);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
  }, []);

  const handleOpenDoors = useCallback(() => {
    if (step !== 'door') return;
    void playFoley('wood_door_slide', { loop: false });
    void triggerTactileHaptic('soft');
    doorOpenProgress.value = safeWithTimingEased(1, {
      duration: 540,
      easing: safeEasingInOutSine,
    });
    scheduleTimer(() => {
      setStep((prev) => (prev === 'door' ? 'pet' : prev));
    }, 460);
  }, [doorOpenProgress, scheduleTimer, step]);

  // Smoothly open translucent hanji sliding doors on cold boot so the user feels invited in within 1s
  useEffect(() => {
    if (step !== 'door' || autoOpenDoorMs <= 0) return;
    const timers = timersRef.current;
    const id = setTimeout(() => {
      handleOpenDoors();
    }, autoOpenDoorMs);
    timers.add(id);
    return () => {
      clearTimeout(id);
      timers.delete(id);
    };
  }, [autoOpenDoorMs, handleOpenDoors, step]);

  const handleFirstPet = useCallback(() => {
    if (step !== 'pet') return;
    setPetSparkVisible(true);
    void triggerTactileHaptic('light');
    void playFoley('soft_wool_pat', { loop: false });
    void playFoley('gentle_purr_loop', { loop: false });

    petSquashX.value = safeWithSequence(
      safeWithTimingEased(1.12, { duration: 110, easing: safeEasingOutCubic }),
      safeWithSpring(1, { damping: 11, stiffness: 210 }),
    );
    petSquashY.value = safeWithSequence(
      safeWithTimingEased(0.88, { duration: 110, easing: safeEasingOutCubic }),
      safeWithSpring(1, { damping: 11, stiffness: 210 }),
    );
    haloOpacity.value = safeWithSequence(
      safeWithTimingEased(0.95, { duration: 140, easing: safeEasingOutCubic }),
      safeWithTimingEased(0.25, { duration: 480, easing: safeEasingInOutSine }),
    );

    onPetBurst?.(Math.round(dims.width * 0.5), Math.round(dims.height * 0.52));
    scheduleTimer(() => {
      setStep((prev) => (prev === 'pet' ? 'name' : prev));
    }, 420);
  }, [dims.height, dims.width, haloOpacity, onPetBurst, petSquashX, petSquashY, scheduleTimer, step]);

  const petRubGesture = useMemo(
    () =>
      createSafePanGesture({
        minDistance: 8,
        onEnd: () => {
          handleFirstPet();
        },
      }),
    [handleFirstPet],
  );

  const handleCompleteOnboarding = useCallback(() => {
    void triggerTactileHaptic('medium');
    void playFoley('wind_chime_brass', { loop: false });
    const savedNickname = saveCompanionNickname(storage, nickname);
    markFirstTouchCompleted(storage);
    setStep('done');
    onComplete({ nickname: savedNickname });
  }, [nickname, onComplete, storage]);

  // C1 Bridgeless Worklet Animated Styles (explicit 'worklet'; directive)
  const leftDoorStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: 0.74 * (1 - doorOpenProgress.value * 0.85),
      transform: [{ translateX: -doorOpenProgress.value * halfWidthSv.value }],
    };
  });

  const rightDoorStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: 0.74 * (1 - doorOpenProgress.value * 0.85),
      transform: [{ translateX: doorOpenProgress.value * halfWidthSv.value }],
    };
  });

  const leftLatticeStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ translateX: -doorOpenProgress.value * halfWidthSv.value * 0.14 }],
    };
  });

  const rightLatticeStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ translateX: doorOpenProgress.value * halfWidthSv.value * 0.14 }],
    };
  });

  const petHaloStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: haloOpacity.value,
      transform: [{ scaleX: petSquashX.value }, { scaleY: petSquashY.value }],
    };
  });

  // Complete unmount once finished or for returning users
  if (step === 'done') return null;

  const sparkCenterX = Math.round(dims.width * 0.5);
  const sparkCenterY = Math.round(dims.height * 0.52);

  return (
    <View
      testID="first-touch-onboarding-overlay"
      style={[
        styles.overlayRoot,
        {
          paddingTop: Math.max(insets.top, 16) + 8,
          paddingBottom: Math.max(insets.bottom, 20) + 12,
        },
      ]}
    >
      {/* Beat 1: Translucent Parallax Hanji Sliding Doors (Daecheongmaru & Mongmangi visible through frame 1!) */}
      {step === 'door' ? (
        <>
          <ReanimatedView
            testID="first-touch-door-left"
            pointerEvents="none"
            style={[styles.hanjiDoorLeaf, styles.hanjiDoorLeft, leftDoorStyle]}
          >
            <ReanimatedView style={[styles.latticeLayer, leftLatticeStyle]}>
              <View style={styles.latticeBarV1} />
              <View style={styles.latticeBarV2} />
              <View style={styles.latticeBarH1} />
              <View style={styles.latticeBarH2} />
            </ReanimatedView>
          </ReanimatedView>

          <ReanimatedView
            testID="first-touch-door-right"
            pointerEvents="none"
            style={[styles.hanjiDoorLeaf, styles.hanjiDoorRight, rightDoorStyle]}
          >
            <ReanimatedView style={[styles.latticeLayer, rightLatticeStyle]}>
              <View style={styles.latticeBarV1} />
              <View style={styles.latticeBarV2} />
              <View style={styles.latticeBarH1} />
              <View style={styles.latticeBarH2} />
            </ReanimatedView>
          </ReanimatedView>

          <View style={styles.bottomCardWrap}>
            <View testID="first-touch-door-card" style={styles.warmthPillCard}>
              <Text
                style={styles.warmthLine}
                maxFontSizeMultiplier={1.35}
                textBreakStrategy="balanced"
                lineBreakStrategyIOS="hangul-word"
              >
                {V5_ONBOARDING_COPY.doorWarmthLine}
              </Text>
              <Pressable
                testID="first-touch-door-open-btn"
                accessibilityRole="button"
                accessibilityLabel={V5_ONBOARDING_COPY.doorOpenA11y}
                hitSlop={6}
                onPress={handleOpenDoors}
                style={styles.primaryCta}
              >
                <Text style={styles.primaryCtaText} maxFontSizeMultiplier={1.35}>
                  {V5_ONBOARDING_COPY.doorOpenCta}
                </Text>
              </Pressable>
            </View>
          </View>
        </>
      ) : null}

      {/* Beat 2: First Pet Touch/Rub Zone over Center Living Mongmangi */}
      {step === 'pet' ? (
        <>
          {petSparkVisible && skia && dims.width > 0 && dims.height > 0 ? (
            <View
              testID="first-touch-golden-skia-sparks"
              pointerEvents="none"
              style={styles.skiaSparkLayer}
            >
              <skia.Canvas style={styles.canvas} pointerEvents="none">
                {GOLDEN_SPARK_SEEDS.map((s) => {
                  const cx = sparkCenterX + s.dx;
                  const cy = sparkCenterY + s.dy;
                  const r = s.r;
                  const path = `M ${(cx - r).toFixed(1)} ${cy.toFixed(1)} Q ${cx.toFixed(1)} ${(cy - r).toFixed(1)} ${(cx + r).toFixed(1)} ${cy.toFixed(1)} Q ${cx.toFixed(1)} ${(cy + r).toFixed(1)} ${(cx - r).toFixed(1)} ${cy.toFixed(1)}`;
                  return (
                    <skia.Path
                      key={`ft-spark-${s.id}`}
                      path={path}
                      color="rgba(255, 220, 128, 0.86)"
                      style="fill"
                    />
                  );
                })}
              </skia.Canvas>
            </View>
          ) : null}

          <View style={styles.centerPetStage}>
            <SafeGestureDetector gesture={petRubGesture}>
              <Pressable
                testID="first-touch-pet-target"
                accessibilityRole="button"
                accessibilityLabel={V5_ONBOARDING_COPY.petTouchA11y}
                hitSlop={12}
                onPress={handleFirstPet}
                style={styles.petHitArea}
              >
                <ReanimatedView
                  testID="first-touch-pet-halo"
                  pointerEvents="none"
                  style={[styles.petHaloRing, petHaloStyle]}
                />
              </Pressable>
            </SafeGestureDetector>
          </View>

          <View style={styles.bottomCardWrap}>
            <View testID="first-touch-pet-card" style={styles.warmthPillCard}>
              <Text
                style={styles.warmthLine}
                maxFontSizeMultiplier={1.35}
                textBreakStrategy="balanced"
                lineBreakStrategyIOS="hangul-word"
              >
                {petSparkVisible
                  ? V5_ONBOARDING_COPY.petCompleteWhisper
                  : V5_ONBOARDING_COPY.petPrompt}
              </Text>
            </View>
          </View>
        </>
      ) : null}

      {/* Beat 3: Nickname Prefilled ('몽망이') + 1-Tap Instant Start ('이대로 시작하기') */}
      {step === 'name' ? (
        <View style={styles.bottomCardWrap}>
          <View testID="first-touch-name-card" style={styles.nameCard}>
            <Text
              style={styles.warmthLine}
              maxFontSizeMultiplier={1.35}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
            >
              {V5_ONBOARDING_COPY.namePrompt}
            </Text>
            <TextInput
              testID="first-touch-nickname-input"
              accessibilityLabel={V5_ONBOARDING_COPY.nameInputA11y}
              value={nickname}
              onChangeText={setNickname}
              placeholder={V5_ONBOARDING_COPY.namePlaceholder}
              placeholderTextColor="#6E5944"
              maxLength={FIRST_TOUCH_MAX_NICKNAME_LEN}
              style={styles.nicknameInput}
            />
            <Pressable
              testID="first-touch-start-btn"
              accessibilityRole="button"
              accessibilityLabel={V5_ONBOARDING_COPY.startCtaA11y}
              hitSlop={6}
              onPress={handleCompleteOnboarding}
              style={styles.primaryCta}
            >
              <Text style={styles.primaryCtaText} maxFontSizeMultiplier={1.35}>
                {V5_ONBOARDING_COPY.startCta}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    zIndex: 35,
  },
  hanjiDoorLeaf: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50%',
    backgroundColor: 'rgba(244, 234, 214, 0.72)',
    borderColor: 'rgba(122, 86, 54, 0.78)',
    borderWidth: 2,
    overflow: 'hidden',
  },
  hanjiDoorLeft: {
    left: 0,
    borderRightWidth: 3,
  },
  hanjiDoorRight: {
    right: 0,
    borderLeftWidth: 3,
  },
  latticeLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  latticeBarV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '33%',
    width: 2,
    backgroundColor: 'rgba(139, 100, 62, 0.42)',
  },
  latticeBarV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '67%',
    width: 2,
    backgroundColor: 'rgba(139, 100, 62, 0.42)',
  },
  latticeBarH1: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '34%',
    height: 2,
    backgroundColor: 'rgba(139, 100, 62, 0.36)',
  },
  latticeBarH2: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '68%',
    height: 2,
    backgroundColor: 'rgba(139, 100, 62, 0.36)',
  },
  skiaSparkLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  canvas: {
    flex: 1,
  },
  centerPetStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  petHitArea: {
    width: 184,
    height: 184,
    borderRadius: 92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  petHaloRing: {
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 2,
    borderColor: 'rgba(255, 224, 148, 0.85)',
    backgroundColor: 'rgba(255, 238, 194, 0.14)',
  },
  bottomCardWrap: {
    width: '100%',
    alignItems: 'center',
  },
  warmthPillCard: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(251, 246, 236, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.38)',
    alignItems: 'center',
    gap: 10,
  },
  nameCard: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(251, 246, 236, 0.95)',
    borderWidth: 1,
    borderColor: '#9A744F',
    gap: 10,
  },
  warmthLine: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '600',
    color: '#3B2B1B',
    textAlign: 'center',
  },
  nicknameInput: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#9A744F',
    backgroundColor: '#FFFFFF',
    color: '#3B2B1B',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryCta: {
    minHeight: 44,
    width: '100%',
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#5B4028',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FBF6EC',
  },
});
