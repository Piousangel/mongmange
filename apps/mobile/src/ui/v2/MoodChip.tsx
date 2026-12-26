// 5색 기분 먹물 칩(MoodChip) — 한지·먹물 정갈 크래프트(Stoic · Muji · Toss 수준):
// - 플라스틱 3D 립(borderBottomWidth) · 4px 검은 선택 링 · 원형 한 글자 배지 · "찍힘" 알약 0%.
// - 시트(기본)에서는 동일 폭·높이 1열 한지 먹물 행 + 무테 먹물 방울 스와치 + 은은한 틴트/1.5px 헤어라인/섬세한 체크 표시.
// - 홈(compact)에서는 균일 1px 헤어라인 + >= 44pt 터치 타깃(hitSlop) + Reanimated scale(0.975) 눌림.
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
import { KText, SANS } from '../type';
import { MONG_COLORS } from './mongTokens';

export interface MoodChipProps {
  moodId: MongMoodId;
  selected: boolean;
  /** 하위 호환용(시각 알약 대신 접근성 상태만으로 전달) */
  selectedBadgeLabel?: string;
  compact?: boolean;
  /** 좁은 폭/큰 글자에서 2줄 래핑 시 최소 폭 확보 */
  wrapped?: boolean;
  /** 밤(21:00~05:59) 깨어있음 고요한 야간 톤 */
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

  const rippleScale = useSharedValue(0.35);
  const rippleOpacity = useSharedValue(0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    if (!selected || reducedMotion) {
      cancelAnimation(rippleScale);
      cancelAnimation(rippleOpacity);
      rippleOpacity.value = 0;
      return;
    }
    rippleScale.value = 0.4;
    rippleOpacity.value = 0.24;
    rippleScale.value = withTiming(1.65, { duration: 420, easing: Easing.out(Easing.cubic) });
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
        withSpring(0.975, { damping: 20, stiffness: 420, mass: 0.7 }),
        withSpring(1, { damping: 16, stiffness: 300, mass: 0.85 }),
      );
    }
    onPress(moodId);
  };

  if (compact) {
    const compactBg = night
      ? selected
        ? 'rgba(255, 255, 255, 0.14)'
        : 'rgba(255, 255, 255, 0.05)'
      : selected
        ? meta.inkHex
        : MONG_COLORS.hanjiElevated;
    const compactBorder = night
      ? selected
        ? 'rgba(232, 200, 134, 0.42)'
        : 'rgba(255, 255, 255, 0.1)'
      : selected
        ? meta.inkHex
        : 'rgba(182, 165, 142, 0.36)';
    const compactTextColor = night
      ? MONG_COLORS.nightText
      : selected
        ? MONG_COLORS.hanjiElevated
        : MONG_COLORS.inkPrimary;
    return (
      <Animated.View style={[styles.compactWrap, wrapped && styles.compactWrapMulti, scaleAnimStyle]}>
        <Pressable
          onPress={triggerSpringTap}
          hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityState={{ selected }}
          testID={testID ?? `mood-chip-compact-${moodId}`}
          style={({ pressed }) => [
            styles.compactBtn,
            {
              backgroundColor: compactBg,
              borderColor: compactBorder,
            },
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
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.rowWrap, scaleAnimStyle]}>
      <Pressable
        onPress={triggerSpringTap}
        accessibilityRole="radio"
        accessibilityLabel={t('dayStudio.mood.a11y', { title, sub })}
        accessibilityState={{ selected, checked: selected }}
        testID={testID ?? `mood-stamp-${moodId}`}
        style={({ pressed }) => [
          styles.rowCard,
          {
            backgroundColor: selected ? meta.tintHex : MONG_COLORS.hanjiElevated,
            borderColor: selected ? meta.inkHex : 'rgba(182, 165, 142, 0.3)',
            borderWidth: selected ? 1.5 : 1,
          },
          pressed && styles.pressed,
        ]}
      >
        {/* 무테 부드러운 먹물 방울 스와치 (원형 한 글자 배지 0%) */}
        <View style={styles.swatchWrap} pointerEvents="none">
          <Animated.View
            style={[styles.swatchRipple, { backgroundColor: meta.inkHex }, rippleStyle]}
          />
          <View style={[styles.swatchHalo, { backgroundColor: meta.haloHex }]} />
          <View style={[styles.swatchCore, { backgroundColor: meta.inkHex }]} />
        </View>

        {/* 일관된 2줄 한지 먹물 라벨 */}
        <View style={styles.rowCopy}>
          <KText
            style={[styles.rowTitle, selected && { color: meta.lipHex }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.4}
          >
            {title}
          </KText>
          <KText style={styles.rowSub} numberOfLines={2} maxFontSizeMultiplier={1.35}>
            {sub}
          </KText>
        </View>

        {/* 우측 섬세한 체크 표시 (글꼴 의존 0% 순수 벡터 체크) */}
        <View
          pointerEvents="none"
          style={[
            styles.checkCircle,
            selected
              ? { backgroundColor: meta.inkHex, borderColor: meta.inkHex }
              : styles.checkCircleIdle,
          ]}
        >
          {selected ? (
            <View style={styles.checkMark}>
              <View style={styles.checkShort} />
              <View style={styles.checkLong} />
            </View>
          ) : null}
        </View>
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
  rowWrap: { width: '100%' },
  rowCard: {
    width: '100%',
    minHeight: 60,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },
  swatchWrap: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  swatchRipple: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  swatchHalo: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  swatchCore: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontFamily: SANS,
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '700',
    color: MONG_COLORS.inkPrimary,
  },
  rowSub: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    color: MONG_COLORS.inkSecondary,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkCircleIdle: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(154, 138, 120, 0.36)',
  },
  checkMark: {
    width: 11,
    height: 9,
    position: 'relative',
  },
  checkShort: {
    position: 'absolute',
    left: 1,
    top: 4,
    width: 4.5,
    height: 2,
    borderRadius: 1,
    backgroundColor: MONG_COLORS.hanjiElevated,
    transform: [{ rotate: '45deg' }],
  },
  checkLong: {
    position: 'absolute',
    left: 3.5,
    top: 3.5,
    width: 7.5,
    height: 2,
    borderRadius: 1,
    backgroundColor: MONG_COLORS.hanjiElevated,
    transform: [{ rotate: '-45deg' }],
  },
  pressed: { opacity: 0.9 },
});
