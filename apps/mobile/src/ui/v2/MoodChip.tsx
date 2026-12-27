// 5색 기분 먹물 방울 스와치(MoodChip) — 한지·수채 먹빛 리추얼 v3:
// - 설문 라디오 행·체크마크·원형 한 글자 배지·4px 검은 링·플라스틱 립 0%.
// - 한지 위에 떨어뜨린 유기적 먹물 방울(34×34) + 선택 시 은은한 수채 헤일로(48×48) + 1.12 스프링 스케일 + 1단어 라벨.
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MOOD_META, type MongMoodId } from '../../content/daytimeContent';
import { t } from '../../i18n';
import { useReduceMotion } from '../../render/reduceMotion';
import { KText, SANS } from '../type';
import { MONG_COLORS } from './mongTokens';

export interface MoodChipProps {
  moodId: MongMoodId;
  selected: boolean;
  /** 하위 호환용(시각 알약 대신 접근성 상태만으로 전달) */
  selectedBadgeLabel?: string;
  compact?: boolean;
  wrapped?: boolean;
  night?: boolean;
  onPress: (moodId: MongMoodId) => void;
  testID?: string;
}

export function MoodChip({
  moodId,
  selected,
  compact = false,
  wrapped = false,
  night = false,
  onPress,
  testID,
}: MoodChipProps) {
  const meta = MOOD_META[moodId];
  const reducedMotion = useReduceMotion();
  const title = t(meta.labelKey);
  const sub = t(meta.descKey);

  const rippleScale = useSharedValue(0.45);
  const rippleOpacity = useSharedValue(0);
  const dropScale = useSharedValue(selected ? 1.12 : 1);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(dropScale);
      cancelAnimation(rippleScale);
      cancelAnimation(rippleOpacity);
      dropScale.value = selected ? 1.08 : 1;
      rippleOpacity.value = 0;
      return;
    }
    dropScale.value = withSpring(selected ? 1.12 : 1, { damping: 16, stiffness: 280, mass: 0.8 });
    if (selected) {
      rippleScale.value = 0.5;
      rippleOpacity.value = 0.28;
      rippleScale.value = withTiming(1.55, { duration: 480, easing: Easing.out(Easing.cubic) });
      rippleOpacity.value = withTiming(0, { duration: 480, easing: Easing.out(Easing.cubic) });
    } else {
      rippleOpacity.value = 0;
    }
  }, [selected, reducedMotion, dropScale, rippleScale, rippleOpacity]);

  const rippleStyle = useAnimatedStyle(() => ({
    opacity: rippleOpacity.value,
    transform: [{ scale: rippleScale.value }],
  }));

  const dropAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: dropScale.value }],
  }));

  const handleTap = () => {
    if (!reducedMotion) {
      dropScale.value = withSequence(
        withSpring(0.92, { damping: 20, stiffness: 420, mass: 0.65 }),
        withSpring(1.12, { damping: 15, stiffness: 280, mass: 0.8 }),
      );
    }
    onPress(moodId);
  };

  if (compact) {
    const compactBg = night
      ? selected
        ? MONG_COLORS.nightGlassActive
        : MONG_COLORS.nightGlass
      : selected
        ? meta.inkHex
        : MONG_COLORS.hanjiElevated;
    const compactBorder = night
      ? selected
        ? 'rgba(201, 164, 107, 0.42)'
        : MONG_COLORS.nightGlassBorder
      : selected
        ? meta.inkHex
        : MONG_COLORS.hanjiHairline;
    const compactTextColor = night
      ? MONG_COLORS.nightText
      : selected
        ? MONG_COLORS.hanjiElevated
        : MONG_COLORS.inkPrimary;
    return (
      <View style={[styles.compactWrap, wrapped && styles.compactWrapMulti]}>
        <Pressable
          onPress={handleTap}
          hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityState={{ selected }}
          testID={testID ?? `mood-chip-compact-${moodId}`}
          style={({ pressed }) => [
            styles.compactBtn,
            { backgroundColor: compactBg, borderColor: compactBorder },
            pressed && styles.pressed,
          ]}
        >
          <View
            style={[
              styles.compactDot,
              { backgroundColor: selected && !night ? MONG_COLORS.hanjiElevated : meta.inkHex },
            ]}
          />
          <KText
            style={[styles.compactText, { color: compactTextColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            maxFontSizeMultiplier={1.2}
          >
            {title}
          </KText>
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable
      onPress={handleTap}
      hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
      accessibilityRole="radio"
      accessibilityLabel={t('dayStudio.mood.a11y', { title, sub })}
      accessibilityState={{ selected, checked: selected }}
      testID={testID ?? `mood-stamp-${moodId}`}
      style={({ pressed }) => [
        styles.swatchBtn,
        wrapped && styles.swatchBtnWrapped,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.dropStage} pointerEvents="none">
        <Animated.View
          style={[styles.dropRipple, { backgroundColor: meta.washHex }, rippleStyle]}
        />
        {selected ? (
          <View
            style={[
              styles.dropHalo,
              {
                backgroundColor: meta.haloHex,
                borderColor: meta.washEdgeRgba,
              },
            ]}
          />
        ) : null}
        <Animated.View
          style={[
            styles.dropCore,
            dropAnimStyle,
            Platform.OS === 'web'
              ? ({
                  backgroundImage: `radial-gradient(circle at 38% 36%, ${meta.washHex} 0%, ${meta.inkHex} 72%, ${meta.lipHex} 100%)`,
                  mixBlendMode: 'multiply',
                } as ViewStyle)
              : { backgroundColor: meta.inkHex },
          ]}
        />
      </View>
      <KText
        style={[
          styles.swatchLabel,
          selected ? styles.swatchLabelActive : styles.swatchLabelIdle,
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.78}
        maxFontSizeMultiplier={1.35}
      >
        {title}
      </KText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  compactWrap: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  compactWrapMulti: {
    flexBasis: '30%',
    minWidth: 82,
  },
  compactBtn: {
    minHeight: 40,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  compactDot: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
  compactText: { fontFamily: SANS, fontSize: 11, fontWeight: '700', flexShrink: 1 },
  swatchBtn: {
    flex: 1,
    minWidth: 52,
    minHeight: 68,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 4,
  },
  swatchBtnWrapped: {
    flex: 0,
    minWidth: 68,
  },
  dropStage: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropRipple: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  dropHalo: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
  },
  dropCore: {
    width: 32,
    height: 32,
    borderRadius: 16,
    shadowColor: '#241F1B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 1,
  },
  swatchLabel: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  swatchLabelActive: {
    fontWeight: '700',
    color: MONG_COLORS.inkPrimary,
  },
  swatchLabelIdle: {
    fontWeight: '500',
    color: MONG_COLORS.inkSecondary,
  },
  pressed: { opacity: 0.88 },
});
