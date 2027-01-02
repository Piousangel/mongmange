// v5.0 Phase 5 Session 1 — Yard Real-Time Open-Meteo Weather/Sunset Card, Chime Trigger & Jolgu Reaction
// - Displays live weather + time-of-day mood (morning / day / sunset / night) synced with Open-Meteo.
// - Interactive wind-chime ring button triggers damped brass pendulum + clear `wind_chime_brass` foley + haptic.
// - Renders Jolgu's dynamic weather/sunset/chime reaction dialogue.
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { V5_WEATHER_MOODS_KO } from '../../i18n/v5Copy';
import { V5_YARD_ATMOSPHERE_COPY } from '../../i18n/v5Phase5Copy';
import type { TikiTakaTimeOfDay } from '../dialogueTikiTaka';
import { triggerTactileHaptic } from '../motion/reanimatedExtras';
import type { WeatherKind } from '../types';

export function resolveJolguYardReaction(params: {
  readonly weather: WeatherKind;
  readonly timeOfDay: TikiTakaTimeOfDay;
  readonly chimeJustRung?: boolean;
}): string {
  if (params.chimeJustRung) {
    return V5_YARD_ATMOSPHERE_COPY.jolguChimeReaction;
  }
  if (params.timeOfDay === 'sunset' && params.weather === 'clear') {
    return V5_YARD_ATMOSPHERE_COPY.jolguSunsetReaction;
  }
  return V5_YARD_ATMOSPHERE_COPY.jolguByWeather[params.weather];
}

export interface YardAtmosphereCardProps {
  readonly displayWeather: WeatherKind;
  readonly isManualPreview: boolean;
  readonly timeOfDay: TikiTakaTimeOfDay;
  readonly onRingWindChime?: () => void;
}

export function YardAtmosphereCard({
  displayWeather,
  isManualPreview,
  timeOfDay,
  onRingWindChime,
}: YardAtmosphereCardProps) {
  const [chimeRungSeq, setChimeRungSeq] = useState(0);

  const handleRingChime = useCallback(() => {
    void triggerTactileHaptic('light');
    void playFoley('wind_chime_brass', { loop: false });
    setChimeRungSeq((seq) => seq + 1);
    onRingWindChime?.();
  }, [onRingWindChime]);

  const jolguLine = resolveJolguYardReaction({
    weather: displayWeather,
    timeOfDay,
    chimeJustRung: chimeRungSeq > 0,
  });

  return (
    <View testID="yard-atmosphere-card" style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.moodMeta}>
          <Text style={styles.moodLine} maxFontSizeMultiplier={1.25}>
            {`${V5_YARD_ATMOSPHERE_COPY.timeOfDayLabels[timeOfDay]} · ${V5_WEATHER_MOODS_KO[displayWeather]}`}
          </Text>
          <Text style={styles.sourceBadge} maxFontSizeMultiplier={1.2}>
            {isManualPreview
              ? V5_YARD_ATMOSPHERE_COPY.previewSourceLabel
              : V5_YARD_ATMOSPHERE_COPY.liveSourceLabel}
          </Text>
        </View>

        <Pressable
          testID="yard-chime-trigger-btn"
          accessibilityRole="button"
          accessibilityLabel={V5_YARD_ATMOSPHERE_COPY.chimeButtonA11y}
          hitSlop={4}
          onPress={handleRingChime}
          style={styles.chimeBtn}
        >
          <Text style={styles.chimeBtnText} maxFontSizeMultiplier={1.25}>
            {V5_YARD_ATMOSPHERE_COPY.chimeButtonLabel}
          </Text>
        </Pressable>
      </View>

      <View testID="yard-jolgu-reaction" style={styles.jolguBox}>
        <Text style={styles.jolguBadge} maxFontSizeMultiplier={1.2}>
          {V5_YARD_ATMOSPHERE_COPY.jolguBadge}
        </Text>
        <Text
          style={styles.jolguLine}
          maxFontSizeMultiplier={1.25}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {jolguLine}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: 'rgba(251, 246, 236, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.3)',
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  moodMeta: {
    flex: 1,
    gap: 1,
  },
  moodLine: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  sourceBadge: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#6E563E',
  },
  chimeBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#5B4028',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chimeBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FBF6EC',
  },
  jolguBox: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.22)',
    gap: 2,
  },
  jolguBadge: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#7A3E1D',
  },
  jolguLine: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#4A3623',
  },
});
