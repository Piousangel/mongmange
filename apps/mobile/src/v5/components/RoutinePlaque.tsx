// v5.0 Daecheongmaru Pillar Wooden Routine Plaque — '오늘의 온기'
// - 4 fixed gentle daily habits + up to 3 user custom routines.
// - 0% harsh streak reset or punishment on missed days (accumulated warmthPoints are always kept).
import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { V5_FIXED_ROUTINE_LABELS_KO } from '../../i18n/v5Copy';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { HANOK_LEXICON } from '../lexicon';
import type { V5RoutineState } from '../types';
import { useSafeInsetsSafe } from './safeAreaSafe';

export const MAX_CUSTOM_ROUTINES = 3 as const;

export interface FixedRoutineItem {
  readonly id: string;
  readonly labelKo: string;
}

export const FIXED_ROUTINE_ITEMS: readonly FixedRoutineItem[] = [
  { id: 'drink_water', labelKo: V5_FIXED_ROUTINE_LABELS_KO.drink_water },
  { id: 'open_window', labelKo: V5_FIXED_ROUTINE_LABELS_KO.open_window },
  { id: 'short_walk', labelKo: V5_FIXED_ROUTINE_LABELS_KO.short_walk },
  { id: 'mind_line', labelKo: V5_FIXED_ROUTINE_LABELS_KO.mind_line },
] as const;

export function toggleFixedRoutine(state: V5RoutineState, id: string): V5RoutineState {
  const already = state.fixedCompletedIds.includes(id);
  if (already) {
    return {
      ...state,
      fixedCompletedIds: state.fixedCompletedIds.filter((x) => x !== id),
    };
  }
  return {
    ...state,
    fixedCompletedIds: [...state.fixedCompletedIds, id],
    warmthPoints: state.warmthPoints + 1,
  };
}

export function addCustomRoutine(state: V5RoutineState, rawLabel: string): V5RoutineState {
  const label = rawLabel.trim().slice(0, 24);
  if (!label) return state;
  if (state.customRoutines.length >= MAX_CUSTOM_ROUTINES) return state;
  return {
    ...state,
    customRoutines: [
      ...state.customRoutines,
      {
        id: `custom_${state.customRoutines.length + 1}`,
        label,
        completedToday: false,
      },
    ],
  };
}

export function toggleCustomRoutine(state: V5RoutineState, id: string): V5RoutineState {
  let gained = 0;
  const nextCustom = state.customRoutines.map((item) => {
    if (item.id !== id) return item;
    if (!item.completedToday) gained = 1;
    return { ...item, completedToday: !item.completedToday };
  });
  return {
    ...state,
    customRoutines: nextCustom,
    warmthPoints: state.warmthPoints + gained,
  };
}

/**
 * Starts a fresh day gently: clears daily checkboxes while keeping accumulated warmthPoints intact (0% punishment).
 */
export function rolloverRoutineDay(state: V5RoutineState): V5RoutineState {
  return {
    fixedCompletedIds: [],
    customRoutines: state.customRoutines.map((item) => ({ ...item, completedToday: false })),
    warmthPoints: state.warmthPoints,
  };
}

export interface RoutinePlaqueProps {
  readonly routines: V5RoutineState;
  readonly onChangeRoutines: (next: V5RoutineState) => void;
}

export function RoutinePlaque({ routines, onChangeRoutines }: RoutinePlaqueProps) {
  const insets = useSafeInsetsSafe();

  const handleToggleFixed = useCallback(
    (id: string) => {
      void playFoley('soft_wool_pat');
      onChangeRoutines(toggleFixedRoutine(routines, id));
    },
    [onChangeRoutines, routines],
  );

  const handleToggleCustom = useCallback(
    (id: string) => {
      void playFoley('soft_wool_pat');
      onChangeRoutines(toggleCustomRoutine(routines, id));
    },
    [onChangeRoutines, routines],
  );

  return (
    <View
      testID="routine-plaque"
      style={[styles.plaque, { paddingBottom: Math.max(12, Math.min(insets.bottom, 24)) }]}
    >
      <View style={styles.headerRow}>
        <Text style={styles.title}>{HANOK_LEXICON.routinePlaqueTitle}</Text>
        <Text testID="routine-warmth-points" style={styles.warmthText}>
          {`${HANOK_LEXICON.warmthUnitPrefix}${routines.warmthPoints}`}
        </Text>
      </View>

      <View style={styles.list}>
        {FIXED_ROUTINE_ITEMS.map((item) => {
          const done = routines.fixedCompletedIds.includes(item.id);
          return (
            <Pressable
              key={item.id}
              testID={`routine-fixed-${item.id}`}
              accessibilityRole="button"
              accessibilityLabel={item.labelKo}
              accessibilityState={{ selected: done }}
              onPress={() => handleToggleFixed(item.id)}
              style={[styles.itemRow, done && styles.itemRowDone]}
            >
              <Text style={[styles.itemText, done && styles.itemTextDone]} numberOfLines={1}>
                {done ? '● ' : '○ '}
                {item.labelKo}
              </Text>
            </Pressable>
          );
        })}

        {routines.customRoutines.slice(0, MAX_CUSTOM_ROUTINES).map((item) => (
          <Pressable
            key={item.id}
            testID={`routine-custom-${item.id}`}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: item.completedToday }}
            onPress={() => handleToggleCustom(item.id)}
            style={[styles.itemRow, item.completedToday && styles.itemRowDone]}
          >
            <Text style={[styles.itemText, item.completedToday && styles.itemTextDone]} numberOfLines={1}>
              {item.completedToday ? '● ' : '○ '}
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plaque: {
    width: '100%',
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(244, 232, 212, 0.94)',
    borderWidth: 1,
    borderColor: '#9A744F',
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  warmthText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8C4A22',
  },
  list: {
    gap: 5,
  },
  itemRow: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#FBF6EC',
    justifyContent: 'center',
  },
  itemRowDone: {
    backgroundColor: '#E5D5BC',
  },
  itemText: {
    fontSize: 12,
    color: '#4A3623',
  },
  itemTextDone: {
    color: '#3B2B1B',
    fontWeight: '600',
  },
});
