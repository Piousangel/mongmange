// v5.0 Sarang Gramophone BGM & 5-Weather ASMR Mixer (H-02 continuous playback, M-03 all 6 tracks + 4-channel controls, H-06 >=44dp)
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { V5_BGM_TITLES_KO } from '../../i18n/v5Copy';
import {
  V5_AUDIO_CODEC,
  getMixerState,
  playFoley,
  setChannelMuted,
  setChannelVolume,
  startAmbientStem,
  stopAllAmbientStems,
  stopAmbientStem,
  type V5AudioChannel,
  type V5MixerState,
} from '../../audio/v5FoleyRegistry';
import type { EntitlementState } from '../entitlements';
import {
  HANOK_LEXICON,
  formatChannelMuteA11y,
  formatStemA11yLabel,
} from '../lexicon';
import type { WeatherKind } from '../types';
import { getPropSource } from '../v5HanokAssets';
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

const CHANNEL_ROWS: ReadonlyArray<{ readonly id: V5AudioChannel; readonly labelKo: string }> = [
  { id: 'bgm', labelKo: HANOK_LEXICON.channelBgmLabel },
  { id: 'weather', labelKo: HANOK_LEXICON.channelWeatherLabel },
  { id: 'sfx', labelKo: HANOK_LEXICON.channelSfxLabel },
  { id: 'haptics', labelKo: HANOK_LEXICON.channelHapticsLabel },
];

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
  const [mixer, setMixer] = useState<V5MixerState>(() => getMixerState());

  // Clean up all continuous ambient stems on unmount (H-02)
  useEffect(() => {
    return () => {
      stopAllAmbientStems();
    };
  }, []);

  const handleSelectTrack = useCallback(
    (track: V5BgmTrackSlot) => {
      if (track.tier === 'season_pass' && !entitlements.hasFullBgmCatalog) return;
      void playFoley('wind_chime_brass', { loop: false });
      setSelectedTrackId(track.id);
    },
    [entitlements.hasFullBgmCatalog],
  );

  const handleToggleStem = useCallback(
    (stemId: WeatherKind) => {
      void playFoley('soft_wool_pat', { loop: false });
      const next = toggleWeatherAsmrStem(activeStems, stemId, entitlements.canUseMultiWeatherMixer);
      // H-02: Sync real continuous background ASMR players cleanly
      for (const prevId of activeStems) {
        if (!next.includes(prevId)) stopAmbientStem(prevId);
      }
      for (const nextId of next) {
        if (!activeStems.includes(nextId)) void startAmbientStem(nextId);
      }
      setActiveStems(next);
      onChangeWeatherStems?.(next);
    },
    [activeStems, entitlements.canUseMultiWeatherMixer, onChangeWeatherStems],
  );

  const handleToggleChannelMute = useCallback((channel: V5AudioChannel) => {
    const current = getMixerState()[channel];
    setMixer(setChannelMuted(channel, !current.muted));
  }, []);

  const handleStepChannelVolume = useCallback((channel: V5AudioChannel, delta: number) => {
    const current = getMixerState()[channel];
    setMixer(setChannelVolume(channel, Math.round((current.volume + delta) * 10) / 10));
  }, []);

  return (
    <View
      testID="audio-mixer-sheet"
      style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
    >
      <View style={styles.headerRow}>
        <Image
          testID="audio-mixer-prop-gramophone"
          source={getPropSource('gramophone')}
          resizeMode="contain"
          style={styles.gramophoneImage}
        />
        <View style={styles.headerTextWrap}>
          <Text style={styles.title}>{HANOK_LEXICON.audioMixerTitle}</Text>
          <Text style={styles.subtitle}>
            {entitlements.canUseMultiWeatherMixer
              ? HANOK_LEXICON.mixerMultiHint
              : HANOK_LEXICON.mixerSingleHint}
          </Text>
        </View>
      </View>

      {/* M-03: All 6 BGM tracks visible without .slice(0,4) truncation */}
      <View style={styles.section}>
        {V5_BGM_TRACKS.map((track) => {
          const locked = track.tier === 'season_pass' && !entitlements.hasFullBgmCatalog;
          const active = track.id === selectedTrackId;
          return (
            <Pressable
              key={track.id}
              testID={`mixer-bgm-${track.id}`}
              accessibilityRole="button"
              accessibilityLabel={track.titleKo}
              accessibilityState={{ selected: active, disabled: locked }}
              hitSlop={4}
              onPress={() => handleSelectTrack(track)}
              style={[styles.rowBtn, active && styles.rowBtnActive, locked && styles.rowBtnLocked]}
            >
              <Text style={[styles.rowText, active && styles.rowTextActive]}>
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
              hitSlop={4}
              onPress={() => handleToggleStem(stem.id)}
              style={[styles.stemChip, on && styles.stemChipActive]}
            >
              <Text style={[styles.stemText, on && styles.stemTextActive]}>
                {stem.labelKo}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* M-03: 4-Channel (bgm/weather/sfx/haptics) mute & volume controls */}
      <View style={styles.channelList}>
        {CHANNEL_ROWS.map((ch) => {
          const st = mixer[ch.id];
          return (
            <View key={ch.id} testID={`mixer-channel-${ch.id}`} style={styles.channelRow}>
              <Text style={styles.channelLabel}>{ch.labelKo}</Text>
              <View style={styles.channelControls}>
                <Pressable
                  testID={`mixer-channel-${ch.id}-down`}
                  accessibilityRole="button"
                  accessibilityLabel={formatChannelMuteA11y(ch.labelKo, true)}
                  hitSlop={4}
                  onPress={() => handleStepChannelVolume(ch.id, -0.2)}
                  style={styles.volBtn}
                >
                  <Text style={styles.volBtnText}>-</Text>
                </Pressable>
                <Text style={styles.volPct}>{`${Math.round(st.volume * 100)}%`}</Text>
                <Pressable
                  testID={`mixer-channel-${ch.id}-up`}
                  accessibilityRole="button"
                  accessibilityLabel={formatChannelMuteA11y(ch.labelKo, false)}
                  hitSlop={4}
                  onPress={() => handleStepChannelVolume(ch.id, 0.2)}
                  style={styles.volBtn}
                >
                  <Text style={styles.volBtnText}>+</Text>
                </Pressable>
                <Pressable
                  testID={`mixer-channel-${ch.id}-mute`}
                  accessibilityRole="button"
                  accessibilityLabel={formatChannelMuteA11y(ch.labelKo, st.muted)}
                  accessibilityState={{ selected: !st.muted }}
                  hitSlop={4}
                  onPress={() => handleToggleChannelMute(ch.id)}
                  style={[styles.muteBtn, st.muted && styles.muteBtnOff]}
                >
                  <Text style={[styles.muteBtnText, st.muted && styles.muteBtnTextOff]}>
                    {st.muted ? HANOK_LEXICON.channelMutedLabel : HANOK_LEXICON.channelOnLabel}
                  </Text>
                </Pressable>
              </View>
            </View>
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
    backgroundColor: 'rgba(251, 246, 236, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.3)',
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  gramophoneImage: {
    width: 48,
    height: 48,
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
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
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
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
    fontSize: 13,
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
    minHeight: 44,
    paddingHorizontal: 12,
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
  channelList: {
    gap: 6,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 104, 71, 0.2)',
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  channelLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A3623',
    flexShrink: 1,
  },
  channelControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  volBtn: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 8,
    backgroundColor: '#EFE4D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  volBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  volPct: {
    minWidth: 36,
    fontSize: 11,
    color: '#5C4430',
    textAlign: 'center',
  },
  muteBtn: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#5B4028',
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteBtnOff: {
    backgroundColor: '#D8CCBA',
  },
  muteBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FBF6EC',
  },
  muteBtnTextOff: {
    color: '#4A3623',
  },
});
