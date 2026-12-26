// 5색 기분 먹물 3D 도장 칩(MoodChip): 3초 1탭 기분 기록용(따뜻·고요·설렘·복잡·흐림).
// - WCAG AA+ 고대비 팔레트 + 먹물 톡 파문(InkRipple, useReduceMotion 0ms 폴백).
// - 햅틱은 호출부의 sound.play('inkDropLand') 단일 경로로 일원화해 중복 진동을 방지한다.
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
import { KText, SANS, SERIF } from '../type';
import { MONG_COLORS } from './mongTokens';

export interface MoodChipProps {
  moodId: MongMoodId;
  selected: boolean;
  selectedBadgeLabel?: string;
  compact?: boolean;
  /** 밤(21:00~05:59) 깨어있음 고요한 야간 톤 */
  night?: boolean;
  onPress: (moodId: MongMoodId) => void;
  testID?: string;
}

export function MoodChip({
  moodId,
  selected,
  selectedBadgeLabel,
  compact = false,
  night = false,
  onPress,
  testID,
}: MoodChipProps) {
  const meta = MOOD_META[moodId];
  const reducedMotion = useReduceMotion();
  const title = t(meta.labelKey);
  const sub = t(meta.descKey);
  const glyph = title.slice(0, 1);

  const rippleScale = useSharedValue(0.2);
  const rippleOpacity = useSharedValue(0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    if (!selected || reducedMotion) {
      cancelAnimation(rippleScale);
      cancelAnimation(rippleOpacity);
      rippleOpacity.value = 0;
      return;
    }
    rippleScale.value = 0.22;
    rippleOpacity.value = 0.36;
    rippleScale.value = withTiming(1.48, { duration: 420, easing: Easing.out(Easing.cubic) });
    rippleOpacity.value = withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [selected, reducedMotion, rippleScale, rippleOpacity]);

  const rippleStyle = useAnimatedStyle(() => ({
    opacity: rippleOpacity.value,
    transform: [{ scale: rippleScale.value }],
  }));

  const scaleAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reducedMotion ? 1 : pressScale.value }],
  }));

  const triggerSpringTap = () => {
    if (!reducedMotion) {
      pressScale.value = withSequence(
        withSpring(0.965, { damping: 20, stiffness: 420, mass: 0.7 }),
        withSpring(1, { damping: 14, stiffness: 280, mass: 0.85 }),
      );
    }
    onPress(moodId);
  };

  if (compact) {
    const compactBg = night
      ? selected
        ? meta.lipHex
        : 'rgba(29, 38, 62, 0.88)'
      : selected
        ? meta.inkHex
        : MONG_COLORS.hanjiElevated;
    const compactBorder = night
      ? selected
        ? MONG_COLORS.nightGold
        : 'rgba(201, 164, 92, 0.36)'
      : selected
        ? meta.inkHex
        : MONG_COLORS.hanjiCardBorder;
    const compactLip = night
      ? MONG_COLORS.nightCardLip
      : selected
        ? meta.lipHex
        : MONG_COLORS.hanjiCardLip;
    const compactTextColor = night
      ? selected
        ? MONG_COLORS.hanjiElevated
        : MONG_COLORS.nightText
      : selected
        ? MONG_COLORS.hanjiElevated
        : MONG_COLORS.inkPrimary;
    return (
      <Animated.View style={[styles.compactWrap, scaleAnimStyle]}>
        <Pressable
          onPress={triggerSpringTap}
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityState={{ selected }}
          testID={testID ?? `mood-chip-compact-${moodId}`}
          style={({ pressed }) => [
            styles.compactBtn,
            {
              backgroundColor: compactBg,
              borderColor: compactBorder,
              borderBottomColor: compactLip,
            },
            pressed && styles.pressed,
          ]}
        >
          <View
            style={[
              styles.compactDot,
              { backgroundColor: selected ? MONG_COLORS.hanjiElevated : meta.inkHex },
              night && !selected && styles.compactDotNight,
            ]}
          />
          <KText
            style={[styles.compactText, { color: compactTextColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            maxFontSizeMultiplier={1.2}
          >
            {title}
          </KText>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.stampWrap, scaleAnimStyle]}>
      <Pressable
        onPress={triggerSpringTap}
        accessibilityRole="button"
        accessibilityLabel={t('dayStudio.mood.a11y', { title, sub })}
        accessibilityState={{ selected }}
        testID={testID ?? `mood-stamp-${moodId}`}
        style={({ pressed }) => [
          styles.stamp,
          {
            backgroundColor: meta.inkHex,
            borderColor: selected ? MONG_COLORS.inkPrimary : meta.inkHex,
            borderBottomColor: meta.lipHex,
          },
          selected && styles.stampSelected,
          pressed && styles.pressed,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.inkRipple,
            { backgroundColor: 'rgba(255, 253, 248, 0.6)' },
            rippleStyle,
          ]}
        />
        <View pointerEvents="none" style={styles.specular} />
        {selected && selectedBadgeLabel ? (
          <View style={styles.badge}>
            <KText style={[styles.badgeText, { color: meta.lipHex }]} maxFontSizeMultiplier={1.2}>
              {selectedBadgeLabel}
            </KText>
          </View>
        ) : null}
        <View style={styles.orb}>
          <KText style={styles.orbText} serif="title" maxFontSizeMultiplier={1.2}>
            {glyph}
          </KText>
        </View>
        <KText style={styles.title} maxFontSizeMultiplier={1.35}>
          {title}
        </KText>
        <KText style={styles.sub} numberOfLines={1} maxFontSizeMultiplier={1.25}>
          {sub}
        </KText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  compactWrap: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  compactBtn: {
    minHeight: 38,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3.5,
  },
  compactDot: { width: 6.5, height: 6.5, borderRadius: 4, flexShrink: 0 },
  compactDotNight: { borderWidth: 1, borderColor: 'rgba(239, 232, 218, 0.48)' },
  compactText: { fontFamily: SANS, fontSize: 11, fontWeight: '700', flexShrink: 1 },
  stampWrap: { flex: 1 },
  stamp: {
    flex: 1,
    minHeight: 102,
    borderRadius: 16,
    paddingTop: 24,
    paddingBottom: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 2,
    borderBottomWidth: 4.5,
    shadowColor: '#2A1D12',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  stampSelected: { borderWidth: 2.5, transform: [{ translateY: 1 }] },
  inkRipple: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  specular: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  badgeText: { fontFamily: SANS, fontSize: 10, fontWeight: '700' },
  orb: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbText: { fontFamily: SERIF, fontSize: 12.5, color: MONG_COLORS.hanjiElevated, fontWeight: '700' },
  title: { fontFamily: SANS, fontSize: 13, fontWeight: '700', color: MONG_COLORS.hanjiElevated },
  sub: { fontFamily: SANS, fontSize: 10.5, color: 'rgba(255, 253, 248, 0.94)' },
  pressed: { transform: [{ translateY: 2 }], opacity: 0.92 },
});
