// v5.0 Sarang Study Desk Focus Timer (15/25/50m)
// - Runs smoothly even while 몽망이 is away on a trip (trip.active === true) with 졸구 keeping company!
// - Completing a session credits focus hours, warmth points, and persimmon drying progress.
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import {
  HANOK_LEXICON,
  formatFocusPresetA11y,
  formatFocusToggleLabel,
  formatMinuteLabel,
} from '../lexicon';
import type { V5SaveState, V5TripState, WeatherKind } from '../types';
import { advancePersimmonDrying } from './PersimmonRack';
import { useSafeInsetsSafe } from './safeAreaSafe';

export const FOCUS_PRESET_MINUTES = [15, 25, 50] as const;
export type FocusPresetMinute = (typeof FOCUS_PRESET_MINUTES)[number];

export interface FocusCompanionInfo {
  readonly companionId: 'mongmang' | 'jolgu';
  readonly captionKo: string;
}

export function resolveFocusCompanion(trip: V5TripState): FocusCompanionInfo {
  if (trip.active) {
    return {
      companionId: 'jolgu',
      captionKo: HANOK_LEXICON.focusAwayCaption,
    };
  }
  return {
    companionId: 'mongmang',
    captionKo: HANOK_LEXICON.focusHomeCaption,
  };
}

export function completeFocusSession(
  state: V5SaveState,
  minutes: FocusPresetMinute,
  realWeather: WeatherKind,
): V5SaveState {
  const hours = minutes / 60;
  const earnedWarmth = Math.max(1, Math.round(minutes / 5));
  const nextPersimmon = advancePersimmonDrying(state.persimmon, hours, realWeather, null);
  return {
    ...state,
    storyTags: {
      ...state.storyTags,
      focusHours: Math.round((state.storyTags.focusHours + hours) * 1000) / 1000,
    },
    persimmon: nextPersimmon,
    routines: {
      ...state.routines,
      warmthPoints: state.routines.warmthPoints + earnedWarmth,
    },
  };
}

export interface SarangStudyDeskProps {
  readonly trip: V5TripState;
  readonly onCompleteSession: (minutes: FocusPresetMinute) => void;
}

export function SarangStudyDesk({ trip, onCompleteSession }: SarangStudyDeskProps) {
  const insets = useSafeInsetsSafe();
  const [selectedMinutes, setSelectedMinutes] = useState<FocusPresetMinute>(25);
  const [running, setRunning] = useState(false);
  const companion = resolveFocusCompanion(trip);

  const handleToggleStart = useCallback(() => {
    void playFoley('wind_chime_brass');
    setRunning((prev) => !prev);
  }, []);

  const handleFinishNow = useCallback(() => {
    void playFoley('ceramic_clink');
    setRunning(false);
    onCompleteSession(selectedMinutes);
  }, [onCompleteSession, selectedMinutes]);

  return (
    <View
      testID="sarang-study-desk"
      style={[styles.card, { paddingBottom: Math.max(12, Math.min(insets.bottom, 24)) }]}
    >
      <Text style={styles.title}>{HANOK_LEXICON.focusTimerTitle}</Text>
      <Text testID="sarang-study-companion" style={styles.caption} numberOfLines={1}>
        {companion.captionKo}
      </Text>

      <View style={styles.presetRow}>
        {FOCUS_PRESET_MINUTES.map((min) => {
          const active = min === selectedMinutes;
          return (
            <Pressable
              key={min}
              testID={`sarang-preset-${min}`}
              accessibilityRole="button"
              accessibilityLabel={formatFocusPresetA11y(min)}
              accessibilityState={{ selected: active }}
              onPress={() => setSelectedMinutes(min)}
              style={[styles.presetBtn, active && styles.presetBtnActive]}
            >
              <Text style={[styles.presetText, active && styles.presetTextActive]}>
                {formatMinuteLabel(min)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.actionRow}>
        <Pressable
          testID="sarang-timer-toggle"
          accessibilityRole="button"
          accessibilityLabel={running ? HANOK_LEXICON.focusPauseA11y : HANOK_LEXICON.focusStartA11y}
          onPress={handleToggleStart}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryText}>
            {formatFocusToggleLabel(selectedMinutes, running)}
          </Text>
        </Pressable>
        <Pressable
          testID="sarang-timer-complete"
          accessibilityRole="button"
          accessibilityLabel={HANOK_LEXICON.focusFinishA11y}
          onPress={handleFinishNow}
          style={styles.secondaryBtn}
        >
          <Text style={styles.secondaryText}>{HANOK_LEXICON.focusCreditLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(251, 246, 236, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.3)',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  caption: {
    fontSize: 12,
    color: '#6E563E',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    backgroundColor: '#FBF6EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetBtnActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  presetText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4A3623',
  },
  presetTextActive: {
    color: '#FBF6EC',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    backgroundColor: '#5B4028',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FBF6EC',
  },
  secondaryBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B2B1B',
  },
});
