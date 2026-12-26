// 완성형 원목·한지 하단 도구 독 트레이(CraftDock):
// - 텅 빈 배경 위 선형 막대 아이콘(ui.tsx ObjectIcons)을 100% 대체한다.
// - 3D 소품 PNG(tool-inkstone, tool-brush, snack-gotgam, prop-moon-lantern) + 명확한 한글/영어 라벨 + 3D 촉각 슬롯.
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { getStudyPropSource, type StudyPropId } from '../../assets/plushRegistry';
import { KText, SANS } from '../type';
import { MONG_COLORS } from './mongTokens';
import { triggerTactileHaptic } from './TactileButton';

export interface CraftDockSlot {
  readonly id: string;
  readonly label: string;
  readonly propId: StudyPropId;
  readonly active?: boolean;
  readonly disabled?: boolean;
  readonly badge?: string;
  readonly accessibilityLabel?: string;
  readonly onPress: () => void;
  readonly onLongPress?: () => void;
}

export function CraftDock({
  slots,
  night = false,
  testID = 'craft-dock',
}: {
  slots: readonly CraftDockSlot[];
  night?: boolean;
  testID?: string;
}) {
  return (
    <View
      style={[styles.tray, night ? styles.trayNight : styles.trayDay]}
      testID={testID}
    >
      <View pointerEvents="none" style={[styles.topRim, night && styles.topRimNight]} />
      <View style={styles.row}>
        {slots.map((slot) => (
          <Pressable
            key={slot.id}
            disabled={slot.disabled}
            onPress={() => {
              if (slot.disabled) return;
              triggerTactileHaptic(slot.active ? 'primary' : 'tonal');
              slot.onPress();
            }}
            onLongPress={slot.disabled ? undefined : slot.onLongPress}
            accessibilityRole="button"
            accessibilityLabel={slot.accessibilityLabel ?? slot.label}
            accessibilityState={{ selected: !!slot.active, disabled: !!slot.disabled }}
            testID={`dock-slot-${slot.id}`}
            style={({ pressed }) => [
              styles.slot,
              night ? styles.slotNight : styles.slotDay,
              slot.active && (night ? styles.slotNightActive : styles.slotDayActive),
              slot.disabled && styles.slotDisabled,
              pressed && !slot.disabled && styles.slotPressed,
            ]}
          >
            <View pointerEvents="none" style={styles.slotSpecular} />
            {slot.badge ? (
              <View style={styles.badge}>
                <KText style={styles.badgeText} maxFontSizeMultiplier={1.2}>
                  {slot.badge}
                </KText>
              </View>
            ) : null}
            <Image
              source={getStudyPropSource(slot.propId)}
              style={styles.propImg}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
            <KText
              style={[
                styles.slotLabel,
                night && styles.slotLabelNight,
                slot.active && !night && styles.slotLabelActive,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              maxFontSizeMultiplier={1.3}
            >
              {slot.label}
            </KText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tray: {
    borderRadius: 22,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 9,
    borderWidth: 2,
    borderBottomWidth: 5,
    shadowColor: '#3B2B1E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
    overflow: 'hidden',
  },
  trayDay: {
    backgroundColor: '#EFE4D1',
    borderColor: '#9F7450',
    borderBottomColor: MONG_COLORS.woodDeep,
  },
  trayNight: {
    backgroundColor: '#1B2339',
    borderColor: '#334166',
    borderBottomColor: '#0B0F1A',
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 2,
    backgroundColor: 'rgba(255, 250, 240, 0.6)',
  },
  topRimNight: { backgroundColor: 'rgba(201, 164, 92, 0.28)' },
  row: { flexDirection: 'row', gap: 7 },
  slot: {
    flex: 1,
    minHeight: 62,
    borderRadius: 15,
    paddingVertical: 6,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    position: 'relative',
    overflow: 'hidden',
  },
  slotDay: {
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderColor: '#D7C8B2',
    borderBottomColor: '#B8A286',
  },
  slotDayActive: {
    backgroundColor: MONG_COLORS.sealRedSoft,
    borderColor: '#E2A493',
    borderBottomColor: MONG_COLORS.sealRed,
  },
  slotNight: {
    backgroundColor: '#242F4D',
    borderColor: '#3A4A73',
    borderBottomColor: '#101627',
  },
  slotNightActive: {
    backgroundColor: '#2E3C62',
    borderColor: MONG_COLORS.nightGold,
    borderBottomColor: '#101627',
  },
  slotDisabled: { opacity: 0.45 },
  slotPressed: { transform: [{ translateY: 2 }], opacity: 0.92 },
  slotSpecular: {
    position: 'absolute',
    top: 0,
    left: 8,
    right: 8,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  propImg: { width: 30, height: 30 },
  slotLabel: {
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '700',
    color: MONG_COLORS.inkPrimary,
    textAlign: 'center',
  },
  slotLabelActive: { color: MONG_COLORS.sealRedLip },
  slotLabelNight: { color: MONG_COLORS.nightText },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: MONG_COLORS.sealRed,
    borderRadius: 999,
    paddingHorizontal: 5,
    paddingVertical: 1,
    zIndex: 2,
  },
  badgeText: { fontFamily: SANS, fontSize: 9, fontWeight: '700', color: MONG_COLORS.hanjiElevated },
});
