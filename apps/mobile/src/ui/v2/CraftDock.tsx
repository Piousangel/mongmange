// 정갈한 원목·한지 하단 도구 독(CraftDock):
// - 플라스틱 3D 립(borderBottomWidth) · 이중 중첩 테두리 0%.
// - 낮에는 따뜻한 한지 트레이 + 부드러운 그림자, 밤에는 고요한 다크 글래스 세그먼트 톤으로 통일한다.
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
                slot.active && night && styles.slotLabelNightActive,
              ]}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              maxFontSizeMultiplier={1.25}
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
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  trayDay: {
    backgroundColor: '#F3EAE0',
    borderColor: 'rgba(154, 126, 94, 0.24)',
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  trayNight: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  row: { flexDirection: 'row', gap: 6 },
  slot: {
    flex: 1,
    minHeight: 62,
    borderRadius: 15,
    paddingVertical: 7,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    position: 'relative',
    overflow: 'hidden',
  },
  slotDay: {
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.26)',
  },
  slotDayActive: {
    backgroundColor: 'rgba(184, 67, 54, 0.09)',
    borderColor: 'rgba(184, 67, 54, 0.34)',
  },
  slotNight: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  slotNightActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  slotDisabled: { opacity: 0.4 },
  slotPressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  propImg: { width: 28, height: 28 },
  slotLabel: {
    fontFamily: SANS,
    fontSize: 11,
    lineHeight: 13.5,
    fontWeight: '700',
    color: MONG_COLORS.inkPrimary,
    textAlign: 'center',
  },
  slotLabelActive: { color: MONG_COLORS.sealRedLip },
  slotLabelNight: { color: MONG_COLORS.nightTextSub },
  slotLabelNightActive: { color: MONG_COLORS.nightText },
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
