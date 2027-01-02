// v5.0 Honey Sirutteok 4-Beat Eating Animation (~2.8s total)
// Beat 0: plate lands (ceramic_clink) -> Beat 1: mongmang approaches -> Beat 2: bites shrink 1/3..empty (soft_nibble) -> Beat 3: satisfied pat & smile -> done
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { V5_KITCHEN_HEARTH_CAPTIONS_KO, V5_SIRUTTEOK_CAPTIONS_KO } from '../../i18n/v5Copy';
import { V5_KITCHEN_BAKING_COPY } from '../../i18n/v5Phase5Copy';
import { playFoley, stopFoley } from '../../audio/v5FoleyRegistry';
import { HANOK_LEXICON } from '../lexicon';
import { getTteokStageSource } from '../v5HanokAssets';
import {
  ReanimatedView,
  safeWithSpring,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import {
  safeEasingOutQuad,
  safeWithSequence,
  safeWithTimingEased,
  triggerTactileHaptic,
} from '../motion/reanimatedExtras';

export type HoneySirutteokBeat = 0 | 1 | 2 | 3 | 'done';
export type KitchenBakingStageId = 'knead' | 'bake' | 'glaze';

export const KITCHEN_BAKING_STAGES: readonly KitchenBakingStageId[] = [
  'knead',
  'bake',
  'glaze',
] as const;

export function resolveKitchenBakingStage(beat: HoneySirutteokBeat): KitchenBakingStageId {
  if (beat === 0) return 'knead';
  if (beat === 1) return 'bake';
  return 'glaze';
}

export const HONEY_SIRUTTEOK_BEAT_MS: Readonly<Record<0 | 1 | 2 | 3, number>> = {
  0: 600,
  1: 650,
  2: 900,
  3: 650,
};

export const HONEY_SIRUTTEOK_TOTAL_MS =
  HONEY_SIRUTTEOK_BEAT_MS[0] +
  HONEY_SIRUTTEOK_BEAT_MS[1] +
  HONEY_SIRUTTEOK_BEAT_MS[2] +
  HONEY_SIRUTTEOK_BEAT_MS[3]; // 2800ms

export function advanceHoneySirutteokBeat(current: HoneySirutteokBeat): HoneySirutteokBeat {
  if (current === 0) return 1;
  if (current === 1) return 2;
  if (current === 2) return 3;
  return 'done';
}

export type HoneySirutteokMode = 'maru_share' | 'kitchen_hearth';

const BEAT_CAPTION_KO: Readonly<Record<HoneySirutteokBeat, string>> = V5_SIRUTTEOK_CAPTIONS_KO;
const KITCHEN_BEAT_CAPTION_KO: Readonly<Record<HoneySirutteokBeat, string>> = V5_KITCHEN_HEARTH_CAPTIONS_KO;

export interface HoneySirutteokActionProps {
  readonly initialBeat?: HoneySirutteokBeat;
  readonly autoPlay?: boolean;
  readonly mode?: HoneySirutteokMode;
  readonly onBite?: (beat: HoneySirutteokBeat) => void;
  readonly onEmberBurst?: (stage: KitchenBakingStageId) => void;
  readonly onComplete?: () => void;
}

export function HoneySirutteokAction({
  initialBeat = 0,
  autoPlay = false,
  mode = 'maru_share',
  onBite,
  onEmberBurst,
  onComplete,
}: HoneySirutteokActionProps) {
  const [beat, setBeat] = useState<HoneySirutteokBeat>(initialBeat);
  const cakeScale = useSafeSharedValue(initialBeat === 'done' ? 0 : 1);
  const glazeGlow = useSafeSharedValue(0);
  const isKitchen = mode === 'kitchen_hearth';

  const triggerBeatFoley = useCallback(
    (next: HoneySirutteokBeat) => {
      if (isKitchen) {
        if (next === 0) void playFoley('soft_wool_pat', { loop: false });
        else if (next === 1) void playFoley('firewood_crackle_loop', { loop: false });
        else if (next === 2) void playFoley('kettle_pour', { loop: false });
        else if (next === 3) void playFoley('ceramic_clink', { loop: false });
        else if (next === 'done') stopFoley('firewood_crackle_loop');
        return;
      }
      if (next === 0) void playFoley('ceramic_clink', { loop: false });
      else if (next === 1) void playFoley('soft_wool_pat', { loop: false });
      else if (next === 2) void playFoley('soft_nibble', { loop: false });
      // C-03: Never start an untracked infinite purr loop on beat 3 — play finite oneshot and clean up on unmount
      else if (next === 3) void playFoley('gentle_purr_loop', { loop: false });
      else if (next === 'done') stopFoley('gentle_purr_loop');
    },
    [isKitchen],
  );

  useEffect(() => {
    return () => {
      stopFoley('gentle_purr_loop');
      stopFoley('firewood_crackle_loop');
    };
  }, []);

  useEffect(() => {
    const targetScale = beat === 0 ? 1 : beat === 1 ? 0.98 : beat === 2 ? 0.96 : beat === 3 ? 0.94 : 0.92;
    cakeScale.value = safeWithSequence(
      safeWithTimingEased(targetScale * 0.9, { duration: 90, easing: safeEasingOutQuad }),
      safeWithSpring(targetScale, { damping: 12, stiffness: 220 }),
    );
    if (isKitchen && (beat === 2 || beat === 3 || beat === 'done')) {
      glazeGlow.value = safeWithSequence(
        safeWithTimingEased(0.9, { duration: 140, easing: safeEasingOutQuad }),
        safeWithTimingEased(0.35, { duration: 360, easing: safeEasingOutQuad }),
      );
    } else {
      glazeGlow.value = safeWithTimingEased(0, { duration: 180, easing: safeEasingOutQuad });
    }
    if (beat === 'done') {
      onComplete?.();
      return;
    }
    if (!autoPlay) return;
    const ms = HONEY_SIRUTTEOK_BEAT_MS[beat];
    const timer = setTimeout(() => {
      const next = advanceHoneySirutteokBeat(beat);
      triggerBeatFoley(next);
      onBite?.(next);
      setBeat(next);
    }, ms);
    return () => clearTimeout(timer);
  }, [autoPlay, beat, cakeScale, glazeGlow, isKitchen, onBite, onComplete, triggerBeatFoley]);

  const handleStep = useCallback(() => {
    const nextHaptic =
      isKitchen && beat === 1 ? 'medium' : isKitchen && beat === 0 ? 'light' : 'soft';
    void triggerTactileHaptic(nextHaptic);
    if (beat === 'done') {
      // L-01: Clean restart on done rather than redundant no-op
      setBeat(0);
      triggerBeatFoley(0);
      onBite?.(0);
      if (isKitchen) onEmberBurst?.('knead');
      return;
    }
    const next = advanceHoneySirutteokBeat(beat);
    triggerBeatFoley(next);
    onBite?.(next);
    if (isKitchen) onEmberBurst?.(resolveKitchenBakingStage(next));
    setBeat(next);
  }, [beat, isKitchen, onBite, onEmberBurst, triggerBeatFoley]);

  const cakeAnimStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ scale: cakeScale.value }],
    };
  });

  const glazeGlowStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: glazeGlow.value,
    };
  });

  const kitchenStage = resolveKitchenBakingStage(beat);
  const kitchenStageCopy = V5_KITCHEN_BAKING_COPY.stages[kitchenStage];
  const titleKo = isKitchen ? HANOK_LEXICON.kitchenHearthTitle : HANOK_LEXICON.sirutteokTitle;
  const captionKo = isKitchen
    ? beat === 'done'
      ? KITCHEN_BEAT_CAPTION_KO.done
      : kitchenStageCopy.caption
    : BEAT_CAPTION_KO[beat];
  const stepA11y = isKitchen ? HANOK_LEXICON.kitchenHearthStepA11y : HANOK_LEXICON.sirutteokStepA11y;
  const ctaLabel =
    beat === 'done'
      ? isKitchen
        ? V5_KITCHEN_BAKING_COPY.reBakeCta
        : HANOK_LEXICON.sirutteokDoneLabel
      : isKitchen
        ? kitchenStageCopy.cta
        : HANOK_LEXICON.sirutteokMoreLabel;

  return (
    <View testID={isKitchen ? 'kitchen-hearth-action' : 'honey-sirutteok-action'} style={styles.card}>
      <Text
        style={styles.title}
        textBreakStrategy="balanced"
        lineBreakStrategyIOS="hangul-word"
      >
        {titleKo}
      </Text>

      {/* Kitchen 3-Stage Tactile Baking Stepper (1. 반죽 톡톡 -> 2. 화로 굽기 -> 3. 꿀 바르기) */}
      {isKitchen ? (
        <View testID="kitchen-baking-stages" style={styles.stageRow}>
          {KITCHEN_BAKING_STAGES.map((st, idx) => {
            const currentIdx = beat === 'done' ? 3 : KITCHEN_BAKING_STAGES.indexOf(kitchenStage);
            const active = st === kitchenStage && beat !== 'done';
            const completed = idx < currentIdx;
            return (
              <View
                key={st}
                testID={`kitchen-baking-stage-${st}`}
                style={[
                  styles.stagePill,
                  active && styles.stagePillActive,
                  completed && styles.stagePillDone,
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.stagePillText,
                    (active || completed) && styles.stagePillTextActive,
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {V5_KITCHEN_BAKING_COPY.stages[st].stepLabel}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      <View style={styles.plate}>
        {isKitchen ? (
          <ReanimatedView
            testID="kitchen-honey-glaze-glow"
            pointerEvents="none"
            style={[styles.honeyGlowRing, glazeGlowStyle]}
          />
        ) : null}
        <ReanimatedView testID="honey-sirutteok-portion" style={[styles.tteokWrap, cakeAnimStyle]}>
          <Image
            testID="honey-sirutteok-prop-image"
            source={getTteokStageSource(isKitchen ? (beat === 'done' ? 0 : (Math.max(0, 3 - beat) as 0 | 1 | 2 | 3)) : beat)}
            resizeMode="contain"
            style={styles.tteokImage}
          />
        </ReanimatedView>
      </View>
      <Text
        style={styles.caption}
        textBreakStrategy="balanced"
        lineBreakStrategyIOS="hangul-word"
      >
        {captionKo}
      </Text>

      {/* Poksom Delighted Reaction Strip in Kitchen */}
      {isKitchen ? (
        <View testID="kitchen-poksom-reaction" style={styles.poksomBox}>
          <Text style={styles.poksomMood} maxFontSizeMultiplier={1.2}>
            {beat === 'done' ? V5_KITCHEN_BAKING_COPY.doneMood : kitchenStageCopy.poksomMood}
          </Text>
          <Text
            style={styles.poksomLine}
            maxFontSizeMultiplier={1.25}
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="hangul-word"
          >
            {beat === 'done'
              ? V5_KITCHEN_BAKING_COPY.doneReaction
              : kitchenStageCopy.poksomReaction}
          </Text>
        </View>
      ) : null}

      <Pressable
        testID="honey-sirutteok-step-btn"
        accessibilityRole="button"
        accessibilityLabel={stepA11y}
        accessibilityState={{ disabled: false }}
        hitSlop={6}
        onPress={handleStep}
        style={[styles.button, beat === 'done' && styles.buttonDone]}
      >
        <Text style={styles.buttonText} maxFontSizeMultiplier={1.4}>
          {ctaLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    gap: 6,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  stageRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 4,
  },
  stagePill: {
    flex: 1,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.25)',
    alignItems: 'center',
  },
  stagePillActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  stagePillDone: {
    backgroundColor: '#8B5A2B',
    borderColor: '#8B5A2B',
  },
  stagePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4A3623',
  },
  stagePillTextActive: {
    color: '#FBF6EC',
  },
  plate: {
    width: 88,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  honeyGlowRing: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: 'rgba(255, 206, 102, 0.42)',
  },
  tteokWrap: {
    width: 78,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tteokImage: {
    width: '100%',
    height: '100%',
  },
  caption: {
    fontSize: 13,
    color: '#5C4430',
    textAlign: 'center',
  },
  poksomBox: {
    width: '100%',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.24)',
    gap: 2,
  },
  poksomMood: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#7A3E1D',
  },
  poksomLine: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#4A3623',
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#5B4028',
    justifyContent: 'center',
  },
  buttonDone: {
    backgroundColor: '#7A5E42',
  },
  buttonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FBF6EC',
  },
});
