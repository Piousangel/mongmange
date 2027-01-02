// v5.0 Sarang Gramophone BGM & 5-Weather Individual ASMR Volume Mixer (H-02 · M-03 · Phase 1c P1-7)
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
  const [stemVolumes, setStemVolumes] = useState<Record<WeatherKind, number>>({
    clear: 0.7,
    rain: 0.8,
    snow: 0.6,
    fog: 0.6,
    wind: 0.7,
  });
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

  const handleStepStemVolume = useCallback((stemId: WeatherKind, delta: number) => {
    setStemVolumes((prev) => {
      const nextVal = Math.max(0, Math.min(1, Math.round((prev[stemId] + delta) * 10) / 10));
      setMixer(setChannelVolume('weather', nextVal));
      return { ...prev, [stemId]: nextVal };
    });
  }, []);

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
          <Text
            style={styles.title}
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="hangul-word"
          >
            {HANOK_LEXICON.audioMixerTitle}
          </Text>
          <Text
            style={styles.subtitle}
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="hangul-word"
          >
            {entitlements.canUseMultiWeatherMixer
              ? HANOK_LEXICON.mixerMultiHint
              : HANOK_LEXICON.mixerSingleHint}
          </Text>
        </View>
      </View>

      {/* Compact 2-column grid displays all 6 BGM tracks with zero vertical truncation */}
      <View style={styles.bgmGrid}>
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
              style={[styles.bgmCell, active && styles.rowBtnActive, locked && styles.rowBtnLocked]}
            >
              <Text
                style={[styles.rowText, active && styles.rowTextActive, locked && styles.rowTextLocked]}
                maxFontSizeMultiplier={1.3}
                textBreakStrategy="balanced"
                lineBreakStrategyIOS="hangul-word"
              >
                {track.titleKo}
                {locked ? HANOK_LEXICON.passBadgeSuffix : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* P1-7: All 5 Weather Individual ASMR Volume Controls visible inside one clean sheet */}
      <View style={styles.stemVolumeSection}>
        <Text
          style={styles.sectionHeading}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {HANOK_LEXICON.mixerWeatherSectionTitle}
        </Text>
        {V5_WEATHER_ASMR_STEMS.map((stem) => {
          const on = activeStems.includes(stem.id);
          const vol = stemVolumes[stem.id];
          const pct = Math.round(vol * 100);
          return (
            <View key={stem.id} testID={`mixer-stem-vol-${stem.id}`} style={styles.stemVolRow}>
              <Pressable
                testID={`mixer-stem-${stem.id}`}
                accessibilityRole="button"
                accessibilityLabel={formatStemA11yLabel(stem.labelKo)}
                accessibilityState={{ selected: on }}
                hitSlop={4}
                onPress={() => handleToggleStem(stem.id)}
                style={[styles.stemToggleBtn, on && styles.stemChipActive]}
              >
                <Text style={[styles.stemText, on && styles.stemTextActive]} maxFontSizeMultiplier={1.3}>
                  {stem.labelKo}
                </Text>
              </Pressable>

              <View style={styles.sliderTrack}>
                <View style={[styles.sliderFill, { width: `${on ? pct : 0}%` }]} />
              </View>

              <Pressable
                testID={`mixer-stem-${stem.id}-down`}
                accessibilityRole="button"
                accessibilityLabel={formatStemA11yLabel(stem.labelKo)}
                hitSlop={4}
                onPress={() => handleStepStemVolume(stem.id, -0.2)}
                style={styles.miniVolBtn}
              >
                <Text style={styles.volBtnText}>-</Text>
              </Pressable>
              <Text style={styles.volPct}>{`${on ? pct : 0}%`}</Text>
              <Pressable
                testID={`mixer-stem-${stem.id}-up`}
                accessibilityRole="button"
                accessibilityLabel={formatStemA11yLabel(stem.labelKo)}
                hitSlop={4}
                onPress={() => handleStepStemVolume(stem.id, 0.2)}
                style={styles.miniVolBtn}
              >
                <Text style={styles.volBtnText}>+</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      {/* M-03: 4-Channel (bgm/weather/sfx/haptics) mute & volume controls */}
      <View style={styles.channelList}>
        <Text style={styles.sectionHeading}>{HANOK_LEXICON.mixerChannelSectionTitle}</Text>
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
                  style={styles.miniVolBtn}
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
                  style={styles.miniVolBtn}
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
    paddingTop: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(251, 246, 236, 0.96)',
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
    width: 44,
    height: 44,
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
    lineHeight: 17,
    color: '#5C4430',
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4A3623',
  },
  bgmGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  bgmCell: {
    width: '48%',
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.25)',
    justifyContent: 'center',
  },
  rowBtnActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  rowBtnLocked: {
    backgroundColor: '#E6DDD0',
    borderColor: '#B6A48E',
  },
  rowText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  rowTextActive: {
    color: '#FBF6EC',
  },
  rowTextLocked: {
    color: '#584533',
  },
  stemVolumeSection: {
    gap: 6,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 104, 71, 0.2)',
  },
  stemVolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stemToggleBtn: {
    minWidth: 78,
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    backgroundColor: '#FBF6EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stemChipActive: {
    backgroundColor: '#7A5638',
    borderColor: '#7A5638',
  },
  stemText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4A3623',
  },
  stemTextActive: {
    color: '#FBF6EC',
  },
  sliderTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E4D8C5',
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#7A5638',
  },
  channelList: {
    gap: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 104, 71, 0.2)',
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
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
    gap: 5,
  },
  miniVolBtn: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 8,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#C5B39B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  volBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  volPct: {
    minWidth: 34,
    fontSize: 11,
    fontWeight: '600',
    color: '#4A3623',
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
    backgroundColor: '#E6DDD0',
    borderWidth: 1,
    borderColor: '#B6A48E',
  },
  muteBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FBF6EC',
  },
  muteBtnTextOff: {
    color: '#584533',
  },
});
