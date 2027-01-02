// v5.0 4-Stage Persimmon Drying Rack & Rain-Rescue Downward Swipe (H-05 daily 1x guard, H-06/H-07)
import React, { useCallback, useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { V5_PERSIMMON_STAGE_LABELS_KO } from '../../i18n/v5Copy';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { HANOK_LEXICON } from '../lexicon';
import type { V5PersimmonState, WeatherKind } from '../types';
import { getPersimmonStageSource, getPropSource } from '../v5HanokAssets';
import { getPersimmonDryMultiplier } from '../weatherService';
import { SafeGestureDetector, createSafePanGesture } from './gestureSafe';

const BASE_PROGRESS_PER_HOUR = 1.25;

export const PERSIMMON_STAGE_LABELS: Readonly<Record<1 | 2 | 3 | 4, string>> =
  V5_PERSIMMON_STAGE_LABELS_KO;

export function stageFromProgress(progress: number): 1 | 2 | 3 | 4 {
  if (progress >= 100) return 4;
  if (progress >= 66) return 3;
  if (progress >= 33) return 2;
  return 1;
}

function defaultDayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Advances persimmon drying cleanly using anti-cheese real weather multipliers.
 * - clear: 2x, wind: 1.5x, fog: 1x, snow: 0.5x.
 * - rain: pauses cleanly (`pausedForRain: true`) with ZERO stage/progress loss!
 */
export function advancePersimmonDrying(
  state: V5PersimmonState,
  elapsedHours: number,
  realWeather: WeatherKind,
  manualWeatherPreview: WeatherKind | null,
): V5PersimmonState {
  const safeHours = Number.isFinite(elapsedHours) && elapsedHours > 0 ? elapsedHours : 0;
  const mult = getPersimmonDryMultiplier(realWeather, manualWeatherPreview);

  if (mult === 0) {
    return {
      ...state,
      pausedForRain: true,
    };
  }

  const nextProgress = Math.min(
    100,
    Math.round((state.dryingProgress + safeHours * BASE_PROGRESS_PER_HOUR * mult) * 100) / 100,
  );
  return {
    ...state,
    dryingProgress: nextProgress,
    stage: stageFromProgress(nextProgress),
    pausedForRain: false,
  };
}

/**
 * H-05: Downward swipe to rescue hanging persimmons during rain grants +1 bonus ingredient ONCE per dayKey.
 */
export function rescuePersimmonsFromRain(
  state: V5PersimmonState,
  isRaining: boolean,
  dayKey: string = defaultDayKey(),
): V5PersimmonState {
  if (!isRaining && !state.pausedForRain) return state;
  if (state.lastRainRescueDayKey === dayKey) {
    return { ...state, pausedForRain: false };
  }
  return {
    ...state,
    pausedForRain: false,
    bonusIngredients: state.bonusIngredients + 1,
    lastRainRescueDayKey: dayKey,
  };
}

export interface PersimmonRackProps {
  readonly persimmon: V5PersimmonState;
  readonly realWeather: WeatherKind;
  readonly manualWeatherPreview: WeatherKind | null;
  readonly dayKey?: string;
  readonly onChangePersimmon: (next: V5PersimmonState) => void;
}

export function PersimmonRack({
  persimmon,
  realWeather,
  manualWeatherPreview: _manualWeatherPreview,
  dayKey,
  onChangePersimmon,
}: PersimmonRackProps) {
  const activeDayKey = dayKey ?? defaultDayKey();
  const isRaining = realWeather === 'rain' || persimmon.pausedForRain;
  const alreadyRescuedToday = persimmon.lastRainRescueDayKey === activeDayKey;
  const canRescue = isRaining && !alreadyRescuedToday;

  const handleRainRescue = useCallback(() => {
    if (!canRescue) return;
    void playFoley('persimmon_cloth', { loop: false });
    onChangePersimmon(rescuePersimmonsFromRain(persimmon, isRaining, activeDayKey));
  }, [activeDayKey, canRescue, isRaining, onChangePersimmon, persimmon]);

  // H-07 + C2: Downward swipe pulls hanging persimmons into basket during rain
  const rescueSwipeGesture = useMemo(
    () =>
      createSafePanGesture({
        minDistance: 12,
        activeOffsetY: [16, 16],
        failOffsetX: [-24, 24],
        onEnd: (ev) => {
          if (ev.translationY >= 36) {
            handleRainRescue();
          }
        },
      }),
    [handleRainRescue],
  );

  return (
    <SafeGestureDetector gesture={rescueSwipeGesture}>
      <View testID="persimmon-rack" style={styles.card}>
        <Text
          style={styles.title}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {HANOK_LEXICON.persimmonTitle}
        </Text>
        <View style={styles.propRow}>
          <Image
            testID="persimmon-stage-prop-image"
            source={getPersimmonStageSource(persimmon.stage)}
            resizeMode="contain"
            style={styles.persimmonImage}
          />
          <Image
            testID="yard-prop-brass-wind-chime"
            source={getPropSource('brass_wind_chime')}
            resizeMode="contain"
            style={styles.chimeImage}
          />
        </View>
        <Text
          style={styles.stageText}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {PERSIMMON_STAGE_LABELS[persimmon.stage]} ({Math.round(persimmon.dryingProgress)}%)
        </Text>
        {canRescue ? (
          <Pressable
            testID="persimmon-rain-rescue-btn"
            accessibilityRole="button"
            accessibilityLabel={HANOK_LEXICON.persimmonRescueA11y}
            hitSlop={6}
            onPress={handleRainRescue}
            style={styles.rescueBtn}
          >
            <Text style={styles.rescueText} maxFontSizeMultiplier={1.4}>
              {HANOK_LEXICON.persimmonRescueLabel}
            </Text>
          </Pressable>
        ) : alreadyRescuedToday && isRaining ? (
          <Text
            style={styles.hint}
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="hangul-word"
          >
            {HANOK_LEXICON.persimmonRescuedToday}
          </Text>
        ) : (
          <Text
            style={styles.hint}
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="hangul-word"
          >
            {HANOK_LEXICON.persimmonDryHint}
          </Text>
        )}
      </View>
    </SafeGestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(251, 246, 236, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.3)',
    gap: 8,
  },
  propRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  persimmonImage: {
    width: 68,
    height: 68,
  },
  chimeImage: {
    width: 48,
    height: 58,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  stageText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8C4A22',
    textAlign: 'center',
  },
  hint: {
    fontSize: 12,
    color: '#6E563E',
    textAlign: 'center',
  },
  rescueBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#A33E2B',
    justifyContent: 'center',
  },
  rescueText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FBF6EC',
  },
});
