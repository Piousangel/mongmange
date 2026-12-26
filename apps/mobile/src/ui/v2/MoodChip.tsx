// 5색 기분 먹물 3D 도장 칩(MoodChip): 3초 1탭 기분 기록용(따뜻·고요·설렘·복잡·흐림).
import { Pressable, StyleSheet, View } from 'react-native';
import { MOOD_META, type MongMoodId } from '../../content/daytimeContent';
import { t } from '../../i18n';
import { KText, SANS, SERIF } from '../type';
import { MONG_COLORS } from './mongTokens';
import { triggerTactileHaptic } from './TactileButton';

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
  const title = t(meta.labelKey);
  const sub = t(meta.descKey);
  const glyph = title.slice(0, 1);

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
      <Pressable
        onPress={() => {
          triggerTactileHaptic('tonal');
          onPress(moodId);
        }}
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
          maxFontSizeMultiplier={1.3}
        >
          {title}
        </KText>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={() => {
        triggerTactileHaptic('primary');
        onPress(moodId);
      }}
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
  );
}

const styles = StyleSheet.create({
  compactBtn: {
    minHeight: 38,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  compactDot: { width: 9, height: 9, borderRadius: 5 },
  compactDotNight: { borderWidth: 1, borderColor: 'rgba(239, 232, 218, 0.48)' },
  compactText: { fontFamily: SANS, fontSize: 12, fontWeight: '700' },
  stamp: {
    flex: 1,
    minHeight: 98,
    borderRadius: 16,
    paddingTop: 22,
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
    top: 4,
    right: 5,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgeText: { fontFamily: SANS, fontSize: 10, fontWeight: '700' },
  orb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbText: { fontFamily: SERIF, fontSize: 12, color: MONG_COLORS.hanjiElevated, fontWeight: '700' },
  title: { fontFamily: SANS, fontSize: 13, fontWeight: '700', color: MONG_COLORS.hanjiElevated },
  sub: { fontFamily: SANS, fontSize: 10.5, color: 'rgba(255, 253, 248, 0.92)' },
  pressed: { transform: [{ translateY: 2 }], opacity: 0.92 },
});
