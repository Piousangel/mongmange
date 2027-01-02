// v5.0 Honey Sirutteok 4-Beat Eating Animation (~2.8s total)
// Beat 0: plate lands (ceramic_clink) -> Beat 1: mongmang approaches -> Beat 2: bites shrink 1/3..empty (soft_nibble) -> Beat 3: satisfied pat & smile -> done
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { V5_KITCHEN_HEARTH_CAPTIONS_KO, V5_SIRUTTEOK_CAPTIONS_KO } from '../../i18n/v5Copy';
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
  readonly onComplete?: () => void;
}

export function HoneySirutteokAction({
  initialBeat = 0,
  autoPlay = false,
  mode = 'maru_share',
  onBite,
  onComplete,
}: HoneySirutteokActionProps) {
  const [beat, setBeat] = useState<HoneySirutteokBeat>(initialBeat);
  const cakeScale = useSafeSharedValue(initialBeat === 'done' ? 0 : 1);
  const isKitchen = mode === 'kitchen_hearth';

  const triggerBeatFoley = useCallback(
    (next: HoneySirutteokBeat) => {
      if (isKitchen) {
        if (next === 0 || next === 1) void playFoley('firewood_crackle_loop', { loop: false });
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
  }, [autoPlay, beat, cakeScale, onBite, onComplete, triggerBeatFoley]);

  const handleStep = useCallback(() => {
    void triggerTactileHaptic('soft');
    if (beat === 'done') {
      // L-01: Clean restart on done rather than redundant no-op
      setBeat(0);
      triggerBeatFoley(0);
      onBite?.(0);
      return;
    }
    const next = advanceHoneySirutteokBeat(beat);
    triggerBeatFoley(next);
    onBite?.(next);
    setBeat(next);
  }, [beat, onBite, triggerBeatFoley]);

  const cakeAnimStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ scale: cakeScale.value }],
    };
  });

  const titleKo = isKitchen ? HANOK_LEXICON.kitchenHearthTitle : HANOK_LEXICON.sirutteokTitle;
  const captionKo = isKitchen ? KITCHEN_BEAT_CAPTION_KO[beat] : BEAT_CAPTION_KO[beat];
  const stepA11y = isKitchen ? HANOK_LEXICON.kitchenHearthStepA11y : HANOK_LEXICON.sirutteokStepA11y;
  const ctaLabel =
    beat === 'done'
      ? isKitchen
        ? HANOK_LEXICON.kitchenHearthDoneLabel
        : HANOK_LEXICON.sirutteokDoneLabel
      : isKitchen
        ? HANOK_LEXICON.kitchenHearthMoreLabel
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
      <View style={styles.plate}>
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
  plate: {
    width: 88,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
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
