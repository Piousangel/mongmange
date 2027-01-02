// v5.0 Miniature Diorama Character (24–28% Actual Visible Pixel Scale, Grounded, Zero Placeholders, C1 Worklets)
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { V5_CHARACTER_NAMES_KO } from '../../i18n/v5Copy';
import { useLater } from '../../lib/useLater';
import {
  ReanimatedView,
  safeWithSpring,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { formatPetA11yLabel } from '../lexicon';
import type { V5CharacterId } from '../types';
import {
  computeCalibratedSpriteSize,
  getFriendSpriteSpec,
  getPropSource,
} from '../v5HanokAssets';
import { SafeGestureDetector, createSafePanGesture } from './gestureSafe';

export const DIORAMA_SCALE_MIN_RATIO = 0.24 as const;
export const DIORAMA_SCALE_MAX_RATIO = 0.28 as const;
export const DIORAMA_SCALE_DEFAULT_RATIO = 0.26 as const;

export const WHISPER_MAX_LINES = 1 as const;
export const WHISPER_MAX_FONT_SIZE = 14 as const;
export const WHISPER_AUTO_FADE_MS = 2800 as const;

/** Owner-locked visual canon for 도톨령 (chestnut knit acorn hat, no sprout, no cheeks, no arms) */
export const DOTOLRYEONG_VISUAL_CANON = {
  hatType: 'chestnut_knit_acorn_hat' as const,
  hatPrimaryHex: '#8C5A37' as const,
  hatRimHex: '#6D4326' as const,
  hasSprout: false as const,
  hasCheeks: false as const,
  hasArms: false as const,
} as const;

export function computeDioramaCharacterWidth(
  viewportWidth: number,
  ratio: number = DIORAMA_SCALE_DEFAULT_RATIO,
): number {
  const safeViewport = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 360;
  const clampedRatio = Math.max(
    DIORAMA_SCALE_MIN_RATIO,
    Math.min(DIORAMA_SCALE_MAX_RATIO, Number.isFinite(ratio) ? ratio : DIORAMA_SCALE_DEFAULT_RATIO),
  );
  return Math.round(safeViewport * clampedRatio * 100) / 100;
}

const CHARACTER_META: Readonly<Record<V5CharacterId, { labelKo: string }>> = {
  mongmang: { labelKo: V5_CHARACTER_NAMES_KO.mongmang },
  poksom: { labelKo: V5_CHARACTER_NAMES_KO.poksom },
  jolgu: { labelKo: V5_CHARACTER_NAMES_KO.jolgu },
  ppogwin: { labelKo: V5_CHARACTER_NAMES_KO.ppogwin },
  dotolryeong: { labelKo: V5_CHARACTER_NAMES_KO.dotolryeong },
  bobusang: { labelKo: V5_CHARACTER_NAMES_KO.bobusang },
};

export interface DioramaCharacterProps {
  readonly characterId: V5CharacterId;
  readonly viewportWidth?: number;
  readonly scaleRatio?: number;
  readonly whisperText?: string | null;
  readonly showBangseok?: boolean;
  readonly showBrushProp?: boolean;
  readonly hideWhisper?: boolean;
  readonly onPet?: () => void;
  readonly onBrush?: () => void;
}

export function DioramaCharacter({
  characterId,
  viewportWidth = 360,
  scaleRatio = DIORAMA_SCALE_DEFAULT_RATIO,
  whisperText = null,
  showBangseok = false,
  showBrushProp = false,
  hideWhisper = false,
  onPet,
  onBrush,
}: DioramaCharacterProps) {
  const spriteSpec = getFriendSpriteSpec(characterId);
  const meta = CHARACTER_META[characterId];
  const squash = useSafeSharedValue(1);
  const whisperOpacity = useSafeSharedValue(whisperText ? 1 : 0);
  const [activeWhisper, setActiveWhisper] = useState<string | null>(whisperText);
  const later = useLater();

  useEffect(() => {
    setActiveWhisper(whisperText);
    if (!whisperText) {
      whisperOpacity.value = safeWithTiming(0, { duration: 240 });
      return;
    }
    whisperOpacity.value = safeWithTiming(1, { duration: 220 });
    const timer = setTimeout(() => {
      whisperOpacity.value = safeWithTiming(0, { duration: 420 });
    }, WHISPER_AUTO_FADE_MS);
    return () => clearTimeout(timer);
  }, [whisperText, whisperOpacity]);

  const handlePetPress = useCallback(() => {
    squash.value = safeWithSpring(0.92, { damping: 14, stiffness: 260 });
    void playFoley('soft_wool_pat', { loop: false });
    onPet?.();
    later(() => {
      squash.value = safeWithSpring(1, { damping: 12, stiffness: 220 });
    }, 140);
  }, [later, onPet, squash]);

  const handleBrushLongPress = useCallback(() => {
    squash.value = safeWithSpring(1.06, { damping: 14, stiffness: 220 });
    void playFoley('wood_comb_brush', { loop: false });
    onBrush?.();
    later(() => {
      squash.value = safeWithSpring(1, { damping: 12, stiffness: 220 });
    }, 200);
  }, [later, onBrush, squash]);

  // H-07 + C2: Continuous rub/pet & brush-drag gesture via react-native-gesture-handler (.runOnJS(true))
  const rubAndBrushGesture = useMemo(
    () =>
      createSafePanGesture({
        minDistance: 8,
        onUpdate: (ev) => {
          const mag = Math.min(0.1, Math.abs(ev.translationX) / 480);
          squash.value = 1 - mag;
        },
        onEnd: (ev) => {
          if (Math.abs(ev.translationX) >= 48) {
            handleBrushLongPress();
          } else {
            handlePetPress();
          }
        },
      }),
    [handleBrushLongPress, handlePetPress, squash],
  );

  // C1: Explicit 'worklet'; directive required for Reanimated 4.7.1 + Worklets 0.13.0 on Bridgeless RN
  // Art Lock: scaleX is strictly positive (never flipped horizontally, preserving Poksom's viewer-left folded ear)
  const bodyAnimStyle = useSafeAnimatedStyle(() => {
    'worklet';
    const positiveScaleX = 2 - squash.value > 0.85 ? 2 - squash.value : 0.85;
    return {
      transform: [{ scaleY: squash.value }, { scaleX: positiveScaleX }],
    };
  });

  const whisperAnimStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: whisperOpacity.value,
    };
  });

  // P0-1: Never render a solid colored placeholder box when a character (e.g., Phase 1 bobusang) has no real transparent sprite!
  if (!spriteSpec) {
    return null;
  }

  // P1-6: Calibrate square container size so actual opaque visible width hits 24-28% of viewportWidth
  const spriteBoxSize = computeCalibratedSpriteSize(viewportWidth, spriteSpec.id, scaleRatio);
  const bangseokSize = Math.round(spriteBoxSize * 0.78);

  return (
    <View style={styles.wrap}>
      <View style={[styles.centerAnchor, { width: spriteBoxSize, height: spriteBoxSize }]}>
        {showBangseok ? (
          <Image
            testID="diorama-prop-oatmeal-bangseok"
            source={getPropSource('oatmeal_bangseok')}
            resizeMode="contain"
            style={[
              styles.bangseokImage,
              {
                width: bangseokSize,
                height: bangseokSize,
                bottom: -Math.round(bangseokSize * 0.24),
              },
            ]}
          />
        ) : (
          <View
            pointerEvents="none"
            style={[
              styles.groundShadow,
              {
                width: Math.round(spriteBoxSize * 0.56),
                height: Math.max(10, Math.round(spriteBoxSize * 0.09)),
              },
            ]}
          />
        )}

        <SafeGestureDetector gesture={rubAndBrushGesture}>
          <Pressable
            testID={`diorama-character-${characterId}`}
            accessibilityRole="button"
            accessibilityLabel={formatPetA11yLabel(meta.labelKo)}
            hitSlop={8}
            onPress={handlePetPress}
            onLongPress={handleBrushLongPress}
            style={[styles.touchBox, { width: spriteBoxSize, height: spriteBoxSize }]}
          >
            <ReanimatedView
              style={[
                styles.spriteFigure,
                { width: spriteBoxSize, height: spriteBoxSize },
                bodyAnimStyle,
              ]}
            >
              <Image
                testID={`diorama-sprite-${characterId}`}
                source={spriteSpec.source}
                resizeMode="contain"
                style={styles.spriteImage}
              />
            </ReanimatedView>
          </Pressable>
        </SafeGestureDetector>

        {/* P1-6: Floating brush button positioned independently to the right so character stays dead-center (0px offset) */}
        {showBrushProp && (
          <Pressable
            testID="diorama-prop-wooden-brush"
            accessibilityRole="button"
            accessibilityLabel={formatPetA11yLabel(meta.labelKo)}
            hitSlop={6}
            onPress={handleBrushLongPress}
            style={styles.brushBadge}
          >
            <Image
              source={getPropSource('wooden_brush')}
              resizeMode="contain"
              style={styles.brushImage}
            />
          </Pressable>
        )}
      </View>

      {/* H-06: Name tag placed OUTSIDE sprite box with maxFontSizeMultiplier so 360dp x 2.0x never clips */}
      <View testID="diorama-character-nametag" style={styles.nameTagPill}>
        <Text
          style={styles.nameTag}
          maxFontSizeMultiplier={1.25}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {meta.labelKo}
        </Text>
      </View>

      {!hideWhisper && activeWhisper ? (
        <ReanimatedView style={[styles.whisperWrap, whisperAnimStyle]}>
          <Text
            testID="diorama-whisper-caption"
            numberOfLines={WHISPER_MAX_LINES}
            maxFontSizeMultiplier={1.25}
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="hangul-word"
            style={styles.whisperText}
          >
            {activeWhisper}
          </Text>
        </ReanimatedView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    overflow: 'visible',
  },
  centerAnchor: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'visible',
  },
  touchBox: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'visible',
  },
  bangseokImage: {
    position: 'absolute',
    alignSelf: 'center',
  },
  groundShadow: {
    position: 'absolute',
    bottom: 2,
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: 'rgba(43, 33, 24, 0.16)',
  },
  spriteFigure: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'visible',
  },
  spriteImage: {
    width: '100%',
    height: '100%',
  },
  brushBadge: {
    position: 'absolute',
    right: -46,
    bottom: 10,
    minWidth: 44,
    minHeight: 44,
    padding: 4,
    borderRadius: 22,
    backgroundColor: 'rgba(251, 246, 236, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brushImage: {
    width: 32,
    height: 32,
  },
  nameTagPill: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(43, 38, 35, 0.82)',
  },
  nameTag: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FBF6EC',
  },
  whisperWrap: {
    maxWidth: '92%',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(54, 41, 29, 0.82)',
  },
  whisperText: {
    fontSize: 13,
    lineHeight: 17,
    color: '#FBF6EC',
    textAlign: 'center',
  },
});
