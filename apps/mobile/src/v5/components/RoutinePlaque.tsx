// v5.0 Daecheongmaru Pillar Wooden Routine Plaque — '오늘의 온기' (Phase 1c P1-7: 4 Fixed + 3 Custom + 0% Punishment Banner)
import React, { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { V5_FIXED_ROUTINE_LABELS_KO } from '../../i18n/v5Copy';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { HANOK_LEXICON } from '../lexicon';
import type { V5RoutineState } from '../types';
import { getPropSource } from '../v5HanokAssets';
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
  const rewarded = state.rewardedTodayIds ?? [];
  const already = state.fixedCompletedIds.includes(id);
  if (already) {
    return {
      ...state,
      fixedCompletedIds: state.fixedCompletedIds.filter((x) => x !== id),
      rewardedTodayIds: rewarded,
    };
  }
  const alreadyRewarded = rewarded.includes(id);
  return {
    ...state,
    fixedCompletedIds: [...state.fixedCompletedIds, id],
    warmthPoints: alreadyRewarded ? state.warmthPoints : state.warmthPoints + 1,
    rewardedTodayIds: alreadyRewarded ? rewarded : [...rewarded, id],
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
  const rewarded = state.rewardedTodayIds ?? [];
  let newlyRewarded = false;
  const nextCustom = state.customRoutines.map((item) => {
    if (item.id !== id) return item;
    const willComplete = !item.completedToday;
    if (willComplete && !rewarded.includes(id)) {
      newlyRewarded = true;
    }
    return { ...item, completedToday: willComplete };
  });
  return {
    ...state,
    customRoutines: nextCustom,
    warmthPoints: newlyRewarded ? state.warmthPoints + 1 : state.warmthPoints,
    rewardedTodayIds: newlyRewarded ? [...rewarded, id] : rewarded,
  };
}

/**
 * Starts a fresh day gently: clears daily checkboxes & rewardedTodayIds while keeping accumulated warmthPoints intact (0% punishment).
 */
export function rolloverRoutineDay(state: V5RoutineState): V5RoutineState {
  return {
    fixedCompletedIds: [],
    customRoutines: state.customRoutines.map((item) => ({ ...item, completedToday: false })),
    warmthPoints: state.warmthPoints,
    rewardedTodayIds: [],
  };
}

export interface RoutinePlaqueProps {
  readonly routines: V5RoutineState;
  readonly onChangeRoutines: (next: V5RoutineState) => void;
}

export function RoutinePlaque({ routines, onChangeRoutines }: RoutinePlaqueProps) {
  const insets = useSafeInsetsSafe();
  const [draftLabel, setDraftLabel] = useState('');
  const canAddMore = routines.customRoutines.length < MAX_CUSTOM_ROUTINES;

  const handleToggleFixed = useCallback(
    (id: string) => {
      void playFoley('soft_wool_pat', { loop: false });
      onChangeRoutines(toggleFixedRoutine(routines, id));
    },
    [onChangeRoutines, routines],
  );

  const handleToggleCustom = useCallback(
    (id: string) => {
      void playFoley('soft_wool_pat', { loop: false });
      onChangeRoutines(toggleCustomRoutine(routines, id));
    },
    [onChangeRoutines, routines],
  );

  const handleAddCustom = useCallback(() => {
    if (!canAddMore || !draftLabel.trim()) return;
    void playFoley('soft_wool_pat', { loop: false });
    onChangeRoutines(addCustomRoutine(routines, draftLabel));
    setDraftLabel('');
  }, [canAddMore, draftLabel, onChangeRoutines, routines]);

  return (
    <View
      testID="routine-plaque"
      style={[styles.plaque, { paddingBottom: Math.max(14, Math.min(insets.bottom, 24)) }]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Image
            testID="routine-prop-pillar-plaque"
            source={getPropSource('pillar_routine_plaque')}
            resizeMode="contain"
            style={styles.plaqueIcon}
          />
          <Text
            style={styles.title}
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="hangul-word"
          >
            {HANOK_LEXICON.routinePlaqueTitle}
          </Text>
        </View>
        <Text testID="routine-warmth-points" style={styles.warmthText}>
          {`${HANOK_LEXICON.warmthUnitPrefix}${routines.warmthPoints}`}
        </Text>
      </View>

      {/* P1-7: Explicit 0% harsh streak-reset reassurance banner always visible above list */}
      <View testID="routine-no-punishment-banner" style={styles.reassuranceBanner}>
        <Text
          style={styles.reassuranceText}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {HANOK_LEXICON.routineNoPunishmentBanner}
        </Text>
      </View>

      {/* 4 Fixed routines in compact 2x2 grid so all 4 + custom section fit cleanly with 0px clipping */}
      <View style={styles.fixedGrid}>
        {FIXED_ROUTINE_ITEMS.map((item) => {
          const done = routines.fixedCompletedIds.includes(item.id);
          return (
            <Pressable
              key={item.id}
              testID={`routine-fixed-${item.id}`}
              accessibilityRole="button"
              accessibilityLabel={item.labelKo}
              accessibilityState={{ selected: done }}
              hitSlop={4}
              onPress={() => handleToggleFixed(item.id)}
              style={[styles.fixedCell, done && styles.itemRowDone]}
            >
              <Text
                style={[styles.itemText, done && styles.itemTextDone]}
                maxFontSizeMultiplier={1.35}
                textBreakStrategy="balanced"
                lineBreakStrategyIOS="hangul-word"
              >
                {done ? '● ' : '○ '}
                {item.labelKo}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Custom routines (up to 3) + live add input */}
      <View style={styles.customSection}>
        <Text style={styles.customHeader}>
          {`${HANOK_LEXICON.routineCustomHeaderPrefix}(${routines.customRoutines.length}/${MAX_CUSTOM_ROUTINES})`}
        </Text>

        {routines.customRoutines.slice(0, MAX_CUSTOM_ROUTINES).map((item) => (
          <Pressable
            key={item.id}
            testID={`routine-custom-${item.id}`}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: item.completedToday }}
            hitSlop={4}
            onPress={() => handleToggleCustom(item.id)}
            style={[styles.itemRow, item.completedToday && styles.itemRowDone]}
          >
            <Text
              style={[styles.itemText, item.completedToday && styles.itemTextDone]}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
            >
              {item.completedToday ? '● ' : '○ '}
              {item.label}
            </Text>
          </Pressable>
        ))}

        {canAddMore && (
          <View style={styles.addRow}>
            <TextInput
              testID="routine-custom-input"
              value={draftLabel}
              onChangeText={setDraftLabel}
              placeholder={HANOK_LEXICON.routineCustomPlaceholder}
              placeholderTextColor="#6E5944"
              maxLength={24}
              style={styles.input}
            />
            <Pressable
              testID="routine-custom-add-btn"
              accessibilityRole="button"
              accessibilityLabel={HANOK_LEXICON.routineCustomAddA11y}
              hitSlop={4}
              onPress={handleAddCustom}
              style={styles.addBtn}
            >
              <Text style={styles.addBtnText}>{HANOK_LEXICON.routineCustomAddLabel}</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plaque: {
    width: '100%',
    padding: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(248, 240, 226, 0.96)',
    borderWidth: 1,
    borderColor: '#9A744F',
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  plaqueIcon: {
    width: 28,
    height: 34,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  warmthText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7A3E1D',
  },
  reassuranceBanner: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.28)',
  },
  reassuranceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A3623',
    textAlign: 'center',
  },
  fixedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  fixedCell: {
    width: '48%',
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.25)',
    justifyContent: 'center',
  },
  customSection: {
    gap: 6,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 104, 71, 0.2)',
  },
  customHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4A3623',
  },
  itemRow: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FBF6EC',
    justifyContent: 'center',
  },
  itemRowDone: {
    backgroundColor: '#E5D5BC',
  },
  itemText: {
    fontSize: 12,
    color: '#3B2B1B',
  },
  itemTextDone: {
    color: '#3B2B1B',
    fontWeight: '700',
  },
  addRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.4)',
    backgroundColor: '#FBF6EC',
    color: '#3B2B1B',
    fontSize: 12,
  },
  addBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#5B4028',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FBF6EC',
  },
});
