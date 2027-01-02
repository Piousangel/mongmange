// v5.0 Miniature Diorama Character (24–28% Screen Width Scale, 1-Line <=14sp Whisper, 도톨령 Acorn Hat Canon)
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import {
  ReanimatedView,
  safeWithSpring,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { V5_CHARACTER_NAMES_KO } from '../../i18n/v5Copy';
import { useLater } from '../../lib/useLater';
import { formatPetA11yLabel } from '../lexicon';
import type { V5CharacterId } from '../types';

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

const CHARACTER_META: Readonly<Record<V5CharacterId, { labelKo: string; bodyHex: string }>> = {
  mongmang: { labelKo: V5_CHARACTER_NAMES_KO.mongmang, bodyHex: '#2B2623' },
  poksom: { labelKo: V5_CHARACTER_NAMES_KO.poksom, bodyHex: '#F7F3EC' },
  jolgu: { labelKo: V5_CHARACTER_NAMES_KO.jolgu, bodyHex: '#DFC7A7' },
  ppogwin: { labelKo: V5_CHARACTER_NAMES_KO.ppogwin, bodyHex: '#8B95A1' },
  dotolryeong: { labelKo: V5_CHARACTER_NAMES_KO.dotolryeong, bodyHex: '#EFECE6' },
  bobusang: { labelKo: V5_CHARACTER_NAMES_KO.bobusang, bodyHex: '#6F5846' },
};

export interface DioramaCharacterProps {
  readonly characterId: V5CharacterId;
  readonly viewportWidth?: number;
  readonly scaleRatio?: number;
  readonly whisperText?: string | null;
  readonly onPet?: () => void;
  readonly onBrush?: () => void;
}

export function DioramaCharacter({
  characterId,
  viewportWidth = 360,
  scaleRatio = DIORAMA_SCALE_DEFAULT_RATIO,
  whisperText = null,
  onPet,
  onBrush,
}: DioramaCharacterProps) {
  const charWidth = computeDioramaCharacterWidth(viewportWidth, scaleRatio);
  const charHeight = Math.round(charWidth * 1.15);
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
    void playFoley('soft_wool_pat');
    onPet?.();
    later(() => {
      squash.value = safeWithSpring(1, { damping: 12, stiffness: 220 });
    }, 140);
  }, [later, onPet, squash]);

  const handleBrushLongPress = useCallback(() => {
    squash.value = safeWithSpring(1.06, { damping: 14, stiffness: 220 });
    void playFoley('wood_comb_brush');
    onBrush?.();
    later(() => {
      squash.value = safeWithSpring(1, { damping: 12, stiffness: 220 });
    }, 200);
  }, [later, onBrush, squash]);

  const bodyAnimStyle = useSafeAnimatedStyle(() => ({
    transform: [{ scaleY: squash.value }, { scaleX: 2 - squash.value }],
  }));

  const whisperAnimStyle = useSafeAnimatedStyle(() => ({
    opacity: whisperOpacity.value,
  }));

  return (
    <View style={styles.wrap}>
      <Pressable
        testID={`diorama-character-${characterId}`}
        accessibilityRole="button"
        accessibilityLabel={formatPetA11yLabel(meta.labelKo)}
        onPress={handlePetPress}
        onLongPress={handleBrushLongPress}
        style={[styles.touchBox, { width: charWidth, height: charHeight }]}
      >
        <ReanimatedView
          style={[
            styles.avatarFigure,
            {
              width: charWidth,
              height: charHeight,
              backgroundColor: meta.bodyHex,
            },
            bodyAnimStyle,
          ]}
        >
          {characterId === 'dotolryeong' && (
            <View
              testID="dotolryeong-acorn-hat"
              style={[
                styles.acornHat,
                {
                  backgroundColor: DOTOLRYEONG_VISUAL_CANON.hatPrimaryHex,
                  borderBottomColor: DOTOLRYEONG_VISUAL_CANON.hatRimHex,
                },
              ]}
            >
              <View
                style={[
                  styles.acornHatRim,
                  { backgroundColor: DOTOLRYEONG_VISUAL_CANON.hatRimHex },
                ]}
              />
            </View>
          )}
          <Text style={styles.nameTag} numberOfLines={1}>
            {meta.labelKo}
          </Text>
        </ReanimatedView>
      </Pressable>

      {activeWhisper ? (
        <ReanimatedView style={[styles.whisperWrap, whisperAnimStyle]}>
          <Text
            testID="diorama-whisper-caption"
            numberOfLines={WHISPER_MAX_LINES}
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
    justifyContent: 'center',
    gap: 8,
  },
  touchBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFigure: {
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(74, 54, 35, 0.25)',
    overflow: 'hidden',
  },
  acornHat: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: 26,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomWidth: 1,
    justifyContent: 'flex-end',
  },
  acornHatRim: {
    width: '100%',
    height: 4,
  },
  nameTag: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FBF6EC',
    backgroundColor: 'rgba(43, 38, 35, 0.56)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  whisperWrap: {
    maxWidth: '88%',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(54, 41, 29, 0.72)',
  },
  whisperText: {
    fontSize: 13,
    lineHeight: 17,
    color: '#FBF6EC',
    textAlign: 'center',
  },
});
