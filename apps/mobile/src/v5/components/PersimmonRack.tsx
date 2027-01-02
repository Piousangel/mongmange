// v5.0 4-Stage Persimmon Drying Rack & Rain-Rescue Swipe (Zero Punishment on Missed Rain)
import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import type { V5PersimmonState, WeatherKind } from '../types';
import { getPersimmonDryMultiplier } from '../weatherService';

const BASE_PROGRESS_PER_HOUR = 1.25;

export const PERSIMMON_STAGE_LABELS: Readonly<Record<1 | 2 | 3 | 4, string>> = {
  1: '주황 생감',
  2: '반건 곶감',
  3: '쫀득 곶감',
  4: '분 핀 완성 곶감',
};

export function stageFromProgress(progress: number): 1 | 2 | 3 | 4 {
  if (progress >= 100) return 4;
  if (progress >= 66) return 3;
  if (progress >= 33) return 2;
  return 1;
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

  const nextProgress = Math.min(100, Math.round((state.dryingProgress + safeHours * BASE_PROGRESS_PER_HOUR * mult) * 100) / 100);
  return {
    ...state,
    dryingProgress: nextProgress,
    stage: stageFromProgress(nextProgress),
    pausedForRain: false,
  };
}

/**
 * Downward swipe to rescue hanging persimmons during rain grants +1 bonus honey sirutteok ingredient.
 */
export function rescuePersimmonsFromRain(
  state: V5PersimmonState,
  isRaining: boolean,
): V5PersimmonState {
  if (!isRaining && !state.pausedForRain) return state;
  return {
    ...state,
    pausedForRain: false,
    bonusIngredients: state.bonusIngredients + 1,
  };
}

export interface PersimmonRackProps {
  readonly persimmon: V5PersimmonState;
  readonly realWeather: WeatherKind;
  readonly manualWeatherPreview: WeatherKind | null;
  readonly onChangePersimmon: (next: V5PersimmonState) => void;
}

export function PersimmonRack({
  persimmon,
  realWeather,
  manualWeatherPreview,
  onChangePersimmon,
}: PersimmonRackProps) {
  const isRaining = realWeather === 'rain' || persimmon.pausedForRain;

  const handleRainRescue = useCallback(() => {
    void playFoley('persimmon_cloth');
    onChangePersimmon(rescuePersimmonsFromRain(persimmon, isRaining));
  }, [isRaining, onChangePersimmon, persimmon]);

  return (
    <View testID="persimmon-rack" style={styles.card}>
      <Text style={styles.title}>처마 곶감 건조대</Text>
      <Text style={styles.stageText} numberOfLines={1}>
        {PERSIMMON_STAGE_LABELS[persimmon.stage]} ({Math.round(persimmon.dryingProgress)}%)
      </Text>
      {isRaining ? (
        <Pressable
          testID="persimmon-rain-rescue-btn"
          accessibilityRole="button"
          accessibilityLabel="비 오는 날 곶감 걷어 들이기"
          onPress={handleRainRescue}
          style={styles.rescueBtn}
        >
          <Text style={styles.rescueText}>비 피해 곶감 걷기 (+간식 재료)</Text>
        </Pressable>
      ) : (
        <Text style={styles.hint} numberOfLines={1}>
          맑은 날 2배, 바람 부는 날 1.5배로 천천히 익어요
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(251, 246, 236, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.3)',
    gap: 6,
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
  },
  hint: {
    fontSize: 12,
    color: '#6E563E',
  },
  rescueBtn: {
    minHeight: 36,
    paddingHorizontal: 14,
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
