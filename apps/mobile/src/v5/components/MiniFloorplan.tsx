// v5.0 Top Bar Mini Hanok Floorplan (7 Zones West -> East, Dynamic Island SafeArea + >=44dp Touch Targets)
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { EntitlementState } from '../entitlements';
import { HANOK_ZONES, canEnterZone } from '../hanokZones';
import { HANOK_LEXICON, formatZoneFloorplanA11y } from '../lexicon';
import type { HanokZoneId } from '../types';
import { useSafeInsetsSafe } from './safeAreaSafe';

export interface MiniFloorplanProps {
  readonly activeZone: HanokZoneId;
  readonly entitlements: EntitlementState;
  readonly onSelectZone: (zone: HanokZoneId) => void;
}

export function MiniFloorplan({ activeZone, entitlements, onSelectZone }: MiniFloorplanProps) {
  const insets = useSafeInsetsSafe();

  return (
    <View
      testID="mini-floorplan"
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 10),
          paddingLeft: Math.max(insets.left, 10),
          paddingRight: Math.max(insets.right, 10),
        },
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {HANOK_ZONES.map((zone) => {
          const isActive = zone.id === activeZone;
          const unlocked = canEnterZone(zone.id, entitlements);
          return (
            <Pressable
              key={zone.id}
              testID={`mini-floorplan-${zone.id}`}
              accessibilityRole="button"
              accessibilityLabel={formatZoneFloorplanA11y(zone.labelKo, unlocked)}
              accessibilityState={{ selected: isActive }}
              hitSlop={4}
              onPress={() => onSelectZone(zone.id)}
              style={[
                styles.cell,
                isActive && styles.cellActive,
                !unlocked && styles.cellLocked,
              ]}
            >
              <Text
                style={[styles.cellText, isActive && styles.cellTextActive]}
                maxFontSizeMultiplier={1.35}
              >
                {zone.shortLabelKo}
                {unlocked ? '' : HANOK_LEXICON.keyBadgeSuffix}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingBottom: 8,
    backgroundColor: 'rgba(247, 240, 228, 0.92)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 104, 71, 0.22)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  cell: {
    minHeight: 44,
    minWidth: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    backgroundColor: '#FBF6EC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cellActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  cellLocked: {
    opacity: 0.78,
    backgroundColor: '#EFE6D8',
  },
  cellText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A3623',
  },
  cellTextActive: {
    color: '#FBF6EC',
  },
});
