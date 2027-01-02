// v5.0 Honey Sirutteok 4-Beat Eating Animation (~2.8s total)
// Beat 0: plate lands (ceramic_clink) -> Beat 1: mongmang approaches -> Beat 2: bites shrink 1/3..empty (soft_nibble) -> Beat 3: satisfied pat & smile -> done
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { HANOK_LEXICON } from '../lexicon';
import {
  ReanimatedView,
  safeWithSpring,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';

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

const BEAT_CAPTION_KO: Readonly<Record<HoneySirutteokBeat, string>> = {
  0: '놋접시에 따뜻한 꿀시루떡을 놓았어요',
  1: '몽망이가 앞발을 들썩이며 다가와요',
  2: '오물오물 꿀시루떡이 한입씩 줄어들어요',
  3: '배를 톡톡 두드리며 포근히 웃어요',
  done: '달콤한 간식을 맛있게 먹었어요',
};

export interface HoneySirutteokActionProps {
  readonly initialBeat?: HoneySirutteokBeat;
  readonly autoPlay?: boolean;
  readonly onComplete?: () => void;
}

export function HoneySirutteokAction({
  initialBeat = 0,
  autoPlay = false,
  onComplete,
}: HoneySirutteokActionProps) {
  const [beat, setBeat] = useState<HoneySirutteokBeat>(initialBeat);
  const cakeScale = useSafeSharedValue(initialBeat === 'done' ? 0 : 1);

  const triggerBeatFoley = useCallback((next: HoneySirutteokBeat) => {
    if (next === 0) void playFoley('ceramic_clink');
    else if (next === 1) void playFoley('soft_wool_pat');
    else if (next === 2) void playFoley('soft_nibble');
    else if (next === 3) void playFoley('gentle_purr_loop');
  }, []);

  useEffect(() => {
    const targetScale = beat === 0 ? 1 : beat === 1 ? 0.95 : beat === 2 ? 0.52 : beat === 3 ? 0.18 : 0;
    cakeScale.value = safeWithSpring(targetScale, { damping: 14, stiffness: 200 });
    if (beat === 'done') {
      onComplete?.();
      return;
    }
    if (!autoPlay) return;
    const ms = HONEY_SIRUTTEOK_BEAT_MS[beat];
    const timer = setTimeout(() => {
      const next = advanceHoneySirutteokBeat(beat);
      triggerBeatFoley(next);
      setBeat(next);
    }, ms);
    return () => clearTimeout(timer);
  }, [autoPlay, beat, cakeScale, onComplete, triggerBeatFoley]);

  const handleStep = useCallback(() => {
    const next = advanceHoneySirutteokBeat(beat);
    triggerBeatFoley(next);
    setBeat(next);
  }, [beat, triggerBeatFoley]);

  const cakeAnimStyle = useSafeAnimatedStyle(() => ({
    transform: [{ scale: cakeScale.value }],
  }));

  return (
    <View testID="honey-sirutteok-action" style={styles.card}>
      <Text style={styles.title}>{HANOK_LEXICON.sirutteokTitle}</Text>
      <View style={styles.plate}>
        <ReanimatedView testID="honey-sirutteok-portion" style={[styles.riceCake, cakeAnimStyle]} />
      </View>
      <Text style={styles.caption} numberOfLines={1}>
        {BEAT_CAPTION_KO[beat]}
      </Text>
      <Pressable
        testID="honey-sirutteok-step-btn"
        accessibilityRole="button"
        accessibilityLabel={HANOK_LEXICON.sirutteokStepA11y}
        onPress={handleStep}
        style={styles.button}
      >
        <Text style={styles.buttonText}>
          {beat === 'done' ? HANOK_LEXICON.sirutteokDoneLabel : HANOK_LEXICON.sirutteokMoreLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(251, 246, 236, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.3)',
    gap: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  plate: {
    width: 84,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#C8A567',
    alignItems: 'center',
    justifyContent: 'center',
  },
  riceCake: {
    width: 46,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#6D4326',
    borderTopWidth: 5,
    borderTopColor: '#E5B45B',
  },
  caption: {
    fontSize: 13,
    color: '#5C4430',
  },
  button: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#5B4028',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FBF6EC',
  },
});
