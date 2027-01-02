// v5.0 Miniature Diorama Character (24–28% Actual Visible Pixel Scale, Grounded, Living 60fps Motion, Multi-Pose Slot Ready)
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { V5_CHARACTER_NAMES_KO } from '../../i18n/v5Copy';
import {
  ReanimatedView,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { formatPetA11yLabel } from '../lexicon';
import {
  getUniqueCharacterPoseSources,
  resolveCharacterPoseSlot,
} from '../motion/characterPoseSlots';
import { LIVING_MOTION_COPY } from '../motion/motionCopy';
import { triggerTactileHaptic } from '../motion/reanimatedExtras';
import { useLivingCharacterMotion } from '../motion/useLivingCharacterMotion';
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

export interface DioramaTactileBurstPayload {
  readonly kind: 'pat' | 'brush' | 'eat' | 'wake';
  readonly localX?: number;
  readonly localY?: number;
  readonly absoluteX?: number;
  readonly absoluteY?: number;
  readonly spriteBoxSize: number;
  readonly intensity?: number;
}

export interface DioramaCharacterProps {
  readonly characterId: V5CharacterId;
  readonly displayNameOverride?: string | null;
  readonly viewportWidth?: number;
  readonly scaleRatio?: number;
  readonly whisperText?: string | null;
  readonly showBangseok?: boolean;
  readonly showBrushProp?: boolean;
  readonly hideWhisper?: boolean;
  readonly isEating?: boolean;
  readonly eatTriggerSeq?: number;
  readonly onPet?: () => void;
  readonly onBrush?: () => void;
  readonly onTactileBurst?: (payload: DioramaTactileBurstPayload) => void;
  readonly onNapStateChange?: (isNapping: boolean) => void;
}

export function DioramaCharacter({
  characterId,
  displayNameOverride = null,
  viewportWidth = 360,
  scaleRatio = DIORAMA_SCALE_DEFAULT_RATIO,
  whisperText = null,
  showBangseok = false,
  showBrushProp = false,
  hideWhisper = false,
  isEating = false,
  eatTriggerSeq = 0,
  onPet,
  onBrush,
  onTactileBurst,
  onNapStateChange,
}: DioramaCharacterProps) {
  const spriteSpec = getFriendSpriteSpec(characterId);
  const baseMeta = CHARACTER_META[characterId];
  const resolvedLabelKo =
    typeof displayNameOverride === 'string' && displayNameOverride.trim().length > 0
      ? displayNameOverride.trim()
      : baseMeta.labelKo;
  const meta = { labelKo: resolvedLabelKo };
  const spriteBoxSize = spriteSpec
    ? computeCalibratedSpriteSize(viewportWidth, spriteSpec.id, scaleRatio)
    : 120;

  const whisperOpacity = useSafeSharedValue(whisperText ? 1 : 0);
  const [activeWhisper, setActiveWhisper] = useState<string | null>(whisperText);
  const tapStreakRef = useRef(0);
  const lastTapMsRef = useRef(0);
  const lastBrushFoleyMsRef = useRef(0);
  const lastBrushTrailMsRef = useRef(0);

  const motion = useLivingCharacterMotion({
    spriteHeight: spriteBoxSize,
    isEating,
    eatTriggerSeq,
    disabledAutonomous: !spriteSpec,
    onNapStateChange,
  });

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

  const handlePetPress = useCallback(
    (ev?: GestureResponderEvent) => {
      const localX = ev?.nativeEvent?.locationX;
      const localY = ev?.nativeEvent?.locationY;
      const { wokeFromNap } = motion.triggerTapSquish(localX, spriteBoxSize);

      const now = Date.now();
      if (now - lastTapMsRef.current < 4000) {
        tapStreakRef.current += 1;
      } else {
        tapStreakRef.current = 1;
      }
      lastTapMsRef.current = now;

      void triggerTactileHaptic('light');
      void playFoley('soft_wool_pat', { loop: false });
      if (tapStreakRef.current % 3 === 0) {
        // Finite oneshot warm purr on cozy repeated taps (never leaks a loop player)
        void playFoley('gentle_purr_loop', { loop: false });
      }
      onTactileBurst?.({
        kind: wokeFromNap ? 'wake' : 'pat',
        localX,
        localY,
        spriteBoxSize,
        intensity: wokeFromNap ? 1.2 : 1,
      });
      onPet?.();
    },
    [motion, onPet, onTactileBurst, spriteBoxSize],
  );

  const handleBrushLongPress = useCallback(() => {
    motion.triggerTapSquish(spriteBoxSize * 0.5, spriteBoxSize);
    void triggerTactileHaptic('soft');
    void playFoley('wood_comb_brush', { loop: false });
    onTactileBurst?.({
      kind: 'brush',
      localX: spriteBoxSize * 0.5,
      localY: spriteBoxSize * 0.42,
      spriteBoxSize,
      intensity: 1.15,
    });
    onBrush?.();
  }, [motion, onBrush, onTactileBurst, spriteBoxSize]);

  // H-07 + C2 + Velocity-coupled brush drag via react-native-gesture-handler (.runOnJS(true))
  const rubAndBrushGesture = useMemo(
    () =>
      createSafePanGesture({
        minDistance: 8,
        onUpdate: (ev) => {
          const rhythm = motion.updateBrushDrag(
            ev.translationX,
            ev.translationY,
            ev.velocityX,
            ev.velocityY,
          );
          const now = Date.now();
          if (now - lastBrushFoleyMsRef.current >= rhythm.foleyIntervalMs) {
            lastBrushFoleyMsRef.current = now;
            void triggerTactileHaptic('selection');
            if (rhythm.intensity >= 0.65) {
              void playFoley('wood_comb_brush', { loop: false });
            } else {
              void playFoley('gentle_purr_loop', { loop: false });
            }
          }
          if (now - lastBrushTrailMsRef.current >= 115) {
            lastBrushTrailMsRef.current = now;
            onTactileBurst?.({
              kind: 'brush',
              localX: ev.x,
              localY: ev.y,
              absoluteX: ev.absoluteX,
              absoluteY: ev.absoluteY,
              spriteBoxSize,
              intensity: 0.7 + rhythm.intensity * 0.55,
            });
          }
        },
        onEnd: (ev) => {
          const wasLongBrush = Math.abs(ev.translationX) >= 48;
          motion.endBrushDrag(wasLongBrush);
          if (wasLongBrush) {
            handleBrushLongPress();
          } else {
            handlePetPress();
          }
        },
      }),
    [handleBrushLongPress, handlePetPress, motion, onTactileBurst, spriteBoxSize],
  );

  // C1: Explicit 'worklet'; directive required for Reanimated 4.7.1 + Worklets 0.13.0 on Bridgeless RN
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

  // Wave A 18-pose sprite slot resolution (baseline_y_px=464, anchor=0.5/0.90625, zero horizontal flip!)
  const resolvedPose = resolveCharacterPoseSlot(spriteSpec.id, motion.pose);
  const poseSources = getUniqueCharacterPoseSources(spriteSpec.id);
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
          <ReanimatedView
            testID="diorama-ground-shadow"
            pointerEvents="none"
            style={[
              styles.groundShadow,
              {
                width: Math.round(spriteBoxSize * 0.56),
                height: Math.max(10, Math.round(spriteBoxSize * 0.09)),
              },
              motion.shadowAnimStyle,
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
                motion.bodyAnimStyle,
              ]}
            >
              {poseSources.map((src, idx) => {
                const isActive = src === resolvedPose.source;
                return (
                  <Image
                    key={`${characterId}-pose-${idx}`}
                    testID={isActive ? `diorama-sprite-${characterId}` : undefined}
                    source={src}
                    fadeDuration={0}
                    resizeMode="contain"
                    accessibilityElementsHidden={!isActive}
                    importantForAccessibility={isActive ? 'auto' : 'no'}
                    style={[
                      styles.spriteImageLayer,
                      isActive ? styles.spriteLayerVisible : styles.spriteLayerHidden,
                    ]}
                  />
                );
              })}
              {/* Soft warm cheek/wink highlight on blink & happy poses */}
              <ReanimatedView
                testID="diorama-wink-highlight"
                pointerEvents="none"
                style={[
                  styles.winkHighlight,
                  {
                    width: Math.round(spriteBoxSize * 0.34),
                    height: Math.round(spriteBoxSize * 0.14),
                    top: Math.round(spriteBoxSize * 0.42),
                  },
                  motion.winkHighlightStyle,
                ]}
              />
            </ReanimatedView>
          </Pressable>
        </SafeGestureDetector>

        {/* Gentle floating hanji sleep-breath droplet when napping after 18s idle */}
        {motion.isNapping ? (
          <ReanimatedView
            testID="diorama-nap-breath"
            pointerEvents="none"
            style={[styles.napBreathBadge, motion.napBubbleStyle]}
          >
            <Text style={styles.napBreathText} maxFontSizeMultiplier={1.2}>
              {LIVING_MOTION_COPY.napBreathMark}
            </Text>
          </ReanimatedView>
        ) : null}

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
    backgroundColor: 'rgba(43, 33, 24, 0.22)',
  },
  spriteFigure: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'visible',
  },
  spriteImageLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  spriteLayerVisible: {
    opacity: 1,
  },
  spriteLayerHidden: {
    opacity: 0,
  },
  winkHighlight: {
    position: 'absolute',
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 224, 176, 0.34)',
  },
  napBreathBadge: {
    position: 'absolute',
    top: 8,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(251, 246, 236, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  napBreathText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7A5E42',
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
