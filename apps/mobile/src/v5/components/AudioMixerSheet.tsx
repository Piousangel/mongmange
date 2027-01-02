// v5.0 Sarang Gramophone BGM & 5-Weather ASMR Mixer Stub (AAC-LC .m4a, iOS Home Indicator SafeArea)
// - Single active weather track + 3 core BGM tracks always free.
// - Multi-weather simultaneous stem mixing gated cleanly by entitlements.canUseMultiWeatherMixer.
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { V5_BGM_TITLES_KO } from '../../i18n/v5Copy';
import { V5_AUDIO_CODEC, playFoley } from '../../audio/v5FoleyRegistry';
import type { EntitlementState } from '../entitlements';
import { HANOK_LEXICON, formatStemA11yLabel } from '../lexicon';
import type { WeatherKind } from '../types';
import { useSafeInsetsSafe } from './safeAreaSafe';

export interface V5BgmTrackSlot {
  readonly id: string;
  readonly titleKo: string;
  readonly fileName: `${string}.m4a`;
  readonly codec: typeof V5_AUDIO_CODEC;
  readonly tier: 'free' | 'season_pass';
}

export interface V5WeatherAsmrStemSlot {
  readonly id: WeatherKind;
  readonly labelKo: string;
  readonly fileName: `${string}.m4a`;
  readonly codec: typeof V5_AUDIO_CODEC;
}

export const V5_BGM_TRACKS: readonly V5BgmTrackSlot[] = [
  { id: 'hanok_morning_lofi', titleKo: V5_BGM_TITLES_KO.hanok_morning_lofi, fileName: 'hanok_morning_lofi.m4a', codec: V5_AUDIO_CODEC, tier: 'free' },
  { id: 'eaves_sunlight_guitar', titleKo: V5_BGM_TITLES_KO.eaves_sunlight_guitar, fileName: 'eaves_sunlight_guitar.m4a', codec: V5_AUDIO_CODEC, tier: 'free' },
  { id: 'sarang_lamp_piano', titleKo: V5_BGM_TITLES_KO.sarang_lamp_piano, fileName: 'sarang_lamp_piano.m4a', codec: V5_AUDIO_CODEC, tier: 'free' },
  { id: 'winter_ondol_waltz', titleKo: V5_BGM_TITLES_KO.winter_ondol_waltz, fileName: 'winter_ondol_waltz.m4a', codec: V5_AUDIO_CODEC, tier: 'season_pass' },
  { id: 'bamboo_mist_flute', titleKo: V5_BGM_TITLES_KO.bamboo_mist_flute, fileName: 'bamboo_mist_flute.m4a', codec: V5_AUDIO_CODEC, tier: 'season_pass' },
  { id: 'moonlight_pond_echo', titleKo: V5_BGM_TITLES_KO.moonlight_pond_echo, fileName: 'moonlight_pond_echo.m4a', codec: V5_AUDIO_CODEC, tier: 'season_pass' },
] as const;

export const V5_WEATHER_ASMR_STEMS: readonly V5WeatherAsmrStemSlot[] = [
  { id: 'clear', labelKo: HANOK_LEXICON.weatherClear, fileName: 'asmr_clear_birds.m4a', codec: V5_AUDIO_CODEC },
  { id: 'rain', labelKo: HANOK_LEXICON.eavesRain, fileName: 'asmr_eaves_rain.m4a', codec: V5_AUDIO_CODEC },
  { id: 'snow', labelKo: HANOK_LEXICON.weatherSnow, fileName: 'asmr_snow_hearth.m4a', codec: V5_AUDIO_CODEC },
  { id: 'fog', labelKo: HANOK_LEXICON.weatherFog, fileName: 'asmr_fog_chime.m4a', codec: V5_AUDIO_CODEC },
  { id: 'wind', labelKo: HANOK_LEXICON.weatherWind, fileName: 'asmr_pine_wind.m4a', codec: V5_AUDIO_CODEC },
] as const;

export function toggleWeatherAsmrStem(
  activeStems: readonly WeatherKind[],
  target: WeatherKind,
  canUseMultiWeatherMixer: boolean,
): readonly WeatherKind[] {
  const exists = activeStems.includes(target);
  if (exists) {
    return activeStems.filter((s) => s !== target);
  }
  if (!canUseMultiWeatherMixer) {
    // Free tier smoothly switches single active weather track without blocking
    return [target];
  }
  return [...activeStems, target];
}

export interface AudioMixerSheetProps {
  readonly entitlements: EntitlementState;
  readonly initialWeatherStems?: readonly WeatherKind[];
  readonly onChangeWeatherStems?: (stems: readonly WeatherKind[]) => void;
}

export function AudioMixerSheet({
  entitlements,
  initialWeatherStems = ['clear'],
  onChangeWeatherStems,
}: AudioMixerSheetProps) {
  const insets = useSafeInsetsSafe();
  const [selectedTrackId, setSelectedTrackId] = useState<string>(V5_BGM_TRACKS[0]!.id);
  const [activeStems, setActiveStems] = useState<readonly WeatherKind[]>(initialWeatherStems);

  const handleSelectTrack = useCallback(
    (track: V5BgmTrackSlot) => {
      if (track.tier === 'season_pass' && !entitlements.hasFullBgmCatalog) return;
      void playFoley('wind_chime_brass');
      setSelectedTrackId(track.id);
    },
    [entitlements.hasFullBgmCatalog],
  );

  const handleToggleStem = useCallback(
    (stemId: WeatherKind) => {
      void playFoley('soft_wool_pat');
      setActiveStems((prev) => {
        const next = toggleWeatherAsmrStem(prev, stemId, entitlements.canUseMultiWeatherMixer);
        onChangeWeatherStems?.(next);
        return next;
      });
    },
    [entitlements.canUseMultiWeatherMixer, onChangeWeatherStems],
  );

  return (
    <View
      testID="audio-mixer-sheet"
      style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
    >
      <Text style={styles.title}>{HANOK_LEXICON.audioMixerTitle}</Text>
      <Text style={styles.subtitle} numberOfLines={1}>
        {entitlements.canUseMultiWeatherMixer
          ? HANOK_LEXICON.mixerMultiHint
          : HANOK_LEXICON.mixerSingleHint}
      </Text>

      <View style={styles.section}>
        {V5_BGM_TRACKS.slice(0, 4).map((track) => {
          const locked = track.tier === 'season_pass' && !entitlements.hasFullBgmCatalog;
          const active = track.id === selectedTrackId;
          return (
            <Pressable
              key={track.id}
              testID={`mixer-bgm-${track.id}`}
              accessibilityRole="button"
              accessibilityLabel={track.titleKo}
              onPress={() => handleSelectTrack(track)}
              style={[styles.rowBtn, active && styles.rowBtnActive, locked && styles.rowBtnLocked]}
            >
              <Text style={[styles.rowText, active && styles.rowTextActive]} numberOfLines={1}>
                {track.titleKo}
                {locked ? HANOK_LEXICON.passBadgeSuffix : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.stemRow}>
        {V5_WEATHER_ASMR_STEMS.map((stem) => {
          const on = activeStems.includes(stem.id);
          return (
            <Pressable
              key={stem.id}
              testID={`mixer-stem-${stem.id}`}
              accessibilityRole="button"
              accessibilityLabel={formatStemA11yLabel(stem.labelKo)}
              accessibilityState={{ selected: on }}
              onPress={() => handleToggleStem(stem.id)}
              style={[styles.stemChip, on && styles.stemChipActive]}
            >
              <Text style={[styles.stemText, on && styles.stemTextActive]} numberOfLines={1}>
                {stem.labelKo}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    width: '100%',
    paddingTop: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(251, 246, 236, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.3)',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  subtitle: {
    fontSize: 12,
    color: '#6E563E',
  },
  section: {
    gap: 6,
  },
  rowBtn: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#F6EFE2',
    justifyContent: 'center',
  },
  rowBtnActive: {
    backgroundColor: '#5B4028',
  },
  rowBtnLocked: {
    opacity: 0.68,
  },
  rowText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A3623',
  },
  rowTextActive: {
    color: '#FBF6EC',
  },
  stemRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  stemChip: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    backgroundColor: '#FBF6EC',
    justifyContent: 'center',
  },
  stemChipActive: {
    backgroundColor: '#7A5638',
    borderColor: '#7A5638',
  },
  stemText: {
    fontSize: 12,
    color: '#4A3623',
  },
  stemTextActive: {
    color: '#FBF6EC',
    fontWeight: '600',
  },
});
