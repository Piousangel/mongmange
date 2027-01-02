// v5.0 Sarang Study Desk Focus Timer (15/25/50m)
// - H-04: Monotonic wall-clock countdown (MM:SS) & anti-farming completion gate (0s spam cannot farm warmth/drying).
// - H-02: Starts/stops real continuous background ambient focus audio (iOS App Review 2.5.4 compliant) with unmount cleanup.
// - Runs smoothly even while 몽망이 is away on a trip (trip.active === true) with 졸구 keeping company!
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  playFoley,
  startAmbientStem,
  stopAllAmbientStems,
  stopAmbientStem,
  type V5AmbientStemId,
} from '../../audio/v5FoleyRegistry';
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
export const SARANG_ALL_PRESET_MINUTES = [15, 25, 45, 50] as const;
export type FocusPresetMinute = (typeof SARANG_ALL_PRESET_MINUTES)[number];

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

export function computeFocusRemainingMs(
  startedAtMs: number | null,
  nowMs: number,
  presetMinutes: FocusPresetMinute,
): number {
  const totalMs = presetMinutes * 60_000;
  if (startedAtMs === null || !Number.isFinite(startedAtMs) || !Number.isFinite(nowMs)) {
    return totalMs;
  }
  const elapsedMs = Math.max(0, nowMs - startedAtMs);
  return Math.max(0, totalMs - elapsedMs);
}

/** H-04: Strictly blocks 0-second spam farming; reward is claimable only after full session elapses */
export function canClaimFocusReward(
  startedAtMs: number | null,
  nowMs: number,
  presetMinutes: FocusPresetMinute,
): boolean {
  if (startedAtMs === null || !Number.isFinite(startedAtMs) || !Number.isFinite(nowMs)) {
    return false;
  }
  return computeFocusRemainingMs(startedAtMs, nowMs, presetMinutes) <= 0;
}

export function formatCountdownMmSs(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mm = Math.floor(totalSec / 60);
  const ss = totalSec % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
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
  readonly ambientStem?: V5AmbientStemId;
  readonly nowFn?: () => number;
  readonly onRunningChange?: (running: boolean) => void;
  readonly onCompleteSession: (minutes: FocusPresetMinute) => void;
}

export function SarangStudyDesk({
  trip,
  ambientStem = 'rain',
  nowFn = () => Date.now(),
  onRunningChange,
  onCompleteSession,
}: SarangStudyDeskProps) {
  const insets = useSafeInsetsSafe();
  const [selectedMinutes, setSelectedMinutes] = useState<FocusPresetMinute>(25);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => nowFn());
  const companion = resolveFocusCompanion(trip);

  const running = startedAtMs !== null;
  const remainingMs = computeFocusRemainingMs(startedAtMs, nowMs, selectedMinutes);
  const readyToClaim = canClaimFocusReward(startedAtMs, nowMs, selectedMinutes);

  useEffect(() => {
    onRunningChange?.(running);
  }, [onRunningChange, running]);

  // Monotonic countdown tick + auto-credit on completion + unmount cleanup
  useEffect(() => {
    if (startedAtMs === null) return;
    const id = setInterval(() => {
      const t = nowFn();
      setNowMs(t);
      if (canClaimFocusReward(startedAtMs, t, selectedMinutes)) {
        clearInterval(id);
        setStartedAtMs(null);
        stopAmbientStem(ambientStem);
        void playFoley('ceramic_clink', { loop: false });
        onCompleteSession(selectedMinutes);
      }
    }, 1000);
    return () => {
      clearInterval(id);
    };
  }, [ambientStem, nowFn, onCompleteSession, selectedMinutes, startedAtMs]);

  useEffect(() => {
    return () => {
      stopAllAmbientStems();
    };
  }, []);

  const handleSelectPreset = useCallback(
    (min: FocusPresetMinute) => {
      setSelectedMinutes(min);
      if (startedAtMs !== null) {
        setStartedAtMs(null);
        stopAmbientStem(ambientStem);
      }
    },
    [ambientStem, startedAtMs],
  );

  const handleToggleStart = useCallback(() => {
    void playFoley('wind_chime_brass', { loop: false });
    if (startedAtMs === null) {
      const t = nowFn();
      setNowMs(t);
      setStartedAtMs(t);
      void startAmbientStem(ambientStem);
    } else {
      setStartedAtMs(null);
      stopAmbientStem(ambientStem);
    }
  }, [ambientStem, nowFn, startedAtMs]);

  const handleFinishNow = useCallback(() => {
    const t = nowFn();
    if (!canClaimFocusReward(startedAtMs, t, selectedMinutes)) return;
    void playFoley('ceramic_clink', { loop: false });
    setStartedAtMs(null);
    stopAmbientStem(ambientStem);
    onCompleteSession(selectedMinutes);
  }, [ambientStem, nowFn, onCompleteSession, selectedMinutes, startedAtMs]);

  return (
    <View
      testID="sarang-study-desk"
      style={[styles.card, { paddingBottom: Math.max(12, Math.min(insets.bottom, 24)) }]}
    >
      <View style={styles.headerRow}>
        <Text style={styles.title}>{HANOK_LEXICON.focusTimerTitle}</Text>
        <Text testID="sarang-countdown-display" style={styles.countdownText}>
          {formatCountdownMmSs(remainingMs)}
        </Text>
      </View>

      <Text
        testID="sarang-study-companion"
        style={styles.caption}
        textBreakStrategy="balanced"
        lineBreakStrategyIOS="hangul-word"
      >
        {companion.captionKo}
      </Text>

      <View style={styles.presetRow}>
        {SARANG_ALL_PRESET_MINUTES.map((min) => {
          const active = min === selectedMinutes;
          return (
            <Pressable
              key={min}
              testID={`sarang-preset-${min}`}
              accessibilityRole="button"
              accessibilityLabel={formatFocusPresetA11y(min)}
              accessibilityState={{ selected: active }}
              hitSlop={4}
              onPress={() => handleSelectPreset(min)}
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
          hitSlop={4}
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
          accessibilityState={{ disabled: !readyToClaim }}
          disabled={!readyToClaim}
          hitSlop={4}
          onPress={handleFinishNow}
          style={[styles.secondaryBtn, !readyToClaim && styles.secondaryBtnDisabled]}
        >
          <Text
            style={[styles.secondaryText, !readyToClaim && styles.secondaryTextDisabled]}
            maxFontSizeMultiplier={1.4}
          >
            {HANOK_LEXICON.focusCreditLabel}
          </Text>
        </Pressable>
      </View>

      {!readyToClaim && (
        <Text
          style={styles.waitHint}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {HANOK_LEXICON.focusWaitHint}
        </Text>
      )}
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
    flexShrink: 1,
  },
  countdownText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#5B4028',
  },
  caption: {
    fontSize: 12,
    color: '#6E563E',
  },
  waitHint: {
    fontSize: 11,
    color: '#7A634C',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetBtn: {
    flex: 1,
    minHeight: 44,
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
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#5B4028',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  primaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FBF6EC',
  },
  secondaryBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#C5B39B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnDisabled: {
    backgroundColor: '#E6DDD0',
    borderColor: '#B6A48E',
  },
  secondaryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  secondaryTextDisabled: {
    color: '#584533',
  },
});
