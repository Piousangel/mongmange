// v5.0 Sarang Gramophone BGM & 5-Weather Individual ASMR Volume Mixer (H-02 · M-03 · Phase 1c P1-7)
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  V5_BGM_CATALOG,
  canPlayBgmTrack,
  getActiveBgmTrackId,
  playBgmTrack,
  stopBgmTrack,
  type V5BgmTrackId,
} from '../../audio/v5BgmRegistry';
import {
  V5_AUDIO_CODEC,
  getMixerState,
  playFoley,
  setChannelMuted,
  setChannelVolume,
  startAmbientStem,
  stopAmbientStem,
  type V5AudioChannel,
  type V5MixerState,
} from '../../audio/v5FoleyRegistry';
import { V5_AUDIO_ACOUSTIC_COPY } from '../../i18n/v5Phase5Copy';
import type { EntitlementState } from '../entitlements';
import {
  INDOOR_WEATHER_ATTENUATION,
  computeZoneWeatherAttenuation,
  type AnyHanokZoneId,
} from '../audio-pod/hanokCrossfadeMixer';
import { triggerHanokHaptic } from '../motion-pod/hapticEngine';
import {
  HANOK_LEXICON,
  formatChannelMuteA11y,
  formatStemA11yLabel,
} from '../lexicon';
import type { WeatherKind } from '../types';
import { LpGramophoneBadge } from '../zones/SarangGramophonePlayer';
import { useSafeInsetsSafe } from './safeAreaSafe';

export interface V5BgmTrackSlot {
  readonly id: V5BgmTrackId;
  readonly titleKo: string;
  readonly fileName: `${V5BgmTrackId}.m4a`;
  readonly codec: typeof V5_AUDIO_CODEC;
  readonly tier: 'free' | 'season_pass';
  readonly delivery: 'bundled' | 'cdn_on_demand';
}

export interface V5WeatherAsmrStemSlot {
  readonly id: WeatherKind;
  readonly labelKo: string;
  readonly fileName: `${string}.m4a`;
  readonly codec: typeof V5_AUDIO_CODEC;
}

export const V5_BGM_TRACKS: readonly V5BgmTrackSlot[] = V5_BGM_CATALOG.map((track) => ({
  id: track.id,
  titleKo: track.titleKo,
  fileName: track.fileName,
  codec: track.codec,
  tier: track.tier,
  delivery: track.delivery,
}));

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
  readonly activeZone?: AnyHanokZoneId;
  readonly selectedTrackId?: V5BgmTrackId | null;
  readonly onSelectTrack?: (trackId: V5BgmTrackId | null) => void;
  readonly initialWeatherStems?: readonly WeatherKind[];
  readonly onChangeWeatherStems?: (stems: readonly WeatherKind[]) => void;
  readonly onOpenMonetizationPreview?: () => void;
}

export function AudioMixerSheet({
  entitlements,
  activeZone,
  selectedTrackId: controlledTrackId,
  onSelectTrack,
  initialWeatherStems = ['clear'],
  onChangeWeatherStems,
  onOpenMonetizationPreview,
}: AudioMixerSheetProps) {
  const insets = useSafeInsetsSafe();
  const zoneAttenuation =
    activeZone !== undefined ? computeZoneWeatherAttenuation(activeZone) : null;
  const [internalTrackId, setInternalTrackId] = useState<V5BgmTrackId | null>(() =>
    getActiveBgmTrackId(),
  );
  const selectedTrackId = controlledTrackId !== undefined ? controlledTrackId : internalTrackId;
  const [activeStems, setActiveStems] = useState<readonly WeatherKind[]>(initialWeatherStems);
  const [stemVolumes, setStemVolumes] = useState<Record<WeatherKind, number>>({
    clear: 0.7,
    rain: 0.8,
    snow: 0.6,
    fog: 0.6,
    wind: 0.7,
  });
  const [mixer, setMixer] = useState<V5MixerState>(() => getMixerState());

  // Persistent audio lifecycle (M-1): closing the sheet does NOT stop BGM or ambient stems.
  // Automatic cleanup is hoisted to HanokEstateScreen unmount; users may stop explicitly below.
  const handleStopTrack = useCallback(() => {
    void playFoley('soft_wool_pat', { loop: false });
    if (onSelectTrack) {
      onSelectTrack(null);
      return;
    }
    stopBgmTrack();
    setInternalTrackId(null);
  }, [onSelectTrack]);

  const handleSelectTrack = useCallback(
    (track: V5BgmTrackSlot) => {
      if (!canPlayBgmTrack(track.id, entitlements)) {
        onOpenMonetizationPreview?.();
        return;
      }
      void playFoley('wind_chime_brass', { loop: false });
      if (selectedTrackId === track.id) {
        if (onSelectTrack) {
          onSelectTrack(null);
        } else {
          stopBgmTrack();
          setInternalTrackId(null);
        }
        return;
      }
      if (onSelectTrack) {
        onSelectTrack(track.id);
        return;
      }
      setInternalTrackId(track.id);
      void playBgmTrack(track.id, entitlements);
    },
    [entitlements, onOpenMonetizationPreview, onSelectTrack, selectedTrackId],
  );

  const handleToggleStem = useCallback(
    (stemId: WeatherKind) => {
      void triggerHanokHaptic('warm_tap');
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

  const passBadgeLabel = HANOK_LEXICON.passBadgeSuffix.replace(/^[\s·]+/, '');

  return (
    <View
      testID="audio-mixer-sheet"
      style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 14) }]}
    >
      <View style={styles.headerRow}>
        <LpGramophoneBadge playing={selectedTrackId !== null} />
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
          {zoneAttenuation !== null ? (
            <Text
              testID="mixer-zone-attenuation-hint"
              style={styles.subtitle}
              maxFontSizeMultiplier={1.25}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
            >
              {zoneAttenuation <= INDOOR_WEATHER_ATTENUATION
                ? V5_AUDIO_ACOUSTIC_COPY.indoorHint
                : V5_AUDIO_ACOUSTIC_COPY.outdoorHint}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Compact 2-column grid displays all 6 BGM tracks with explicit stop control (M-1) */}
      <View style={styles.bgmHeaderRow}>
        <Text
          style={styles.sectionHeading}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {HANOK_LEXICON.mixerBgmSectionTitle}
        </Text>
        {selectedTrackId !== null && (
          <Pressable
            testID="mixer-bgm-stop"
            accessibilityRole="button"
            accessibilityLabel={HANOK_LEXICON.mixerBgmStopA11y}
            hitSlop={5}
            onPress={handleStopTrack}
            style={styles.bgmStopBtn}
          >
            <Text style={styles.bgmStopBtnText} maxFontSizeMultiplier={1.25}>
              {HANOK_LEXICON.mixerBgmStopLabel}
            </Text>
          </Pressable>
        )}
      </View>

      <View style={styles.bgmGrid}>
        {V5_BGM_TRACKS.map((track) => {
          const locked = track.tier === 'season_pass' && !entitlements.hasFullBgmCatalog;
          const active = track.id === selectedTrackId;
          return (
            <Pressable
              key={track.id}
              testID={`mixer-bgm-${track.id}`}
              accessibilityRole="button"
              accessibilityLabel={
                locked ? `${track.titleKo}${HANOK_LEXICON.passBadgeSuffix}` : track.titleKo
              }
              accessibilityState={{ selected: active, disabled: locked }}
              hitSlop={4}
              onPress={() => handleSelectTrack(track)}
              style={[styles.bgmCell, active && styles.rowBtnActive, locked && styles.rowBtnLocked]}
            >
              <Text
                style={[styles.rowText, active && styles.rowTextActive, locked && styles.rowTextLocked]}
                maxFontSizeMultiplier={1.25}
                textBreakStrategy="balanced"
                lineBreakStrategyIOS="hangul-word"
              >
                {track.titleKo}
              </Text>
              {locked ? (
                <Text
                  testID={`mixer-bgm-pass-badge-${track.id}`}
                  style={styles.passBadgeText}
                  maxFontSizeMultiplier={1.2}
                >
                  {passBadgeLabel}
                </Text>
              ) : null}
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
    paddingTop: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.3)',
    gap: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTextWrap: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  subtitle: {
    fontSize: 11,
    lineHeight: 15,
    color: '#5C4430',
  },
  sectionHeading: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4A3623',
  },
  bgmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bgmStopBtn: {
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#9A744F',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bgmStopBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  bgmGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 5,
  },
  bgmCell: {
    width: '48.8%',
    minHeight: 38,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.25)',
    justifyContent: 'center',
    gap: 1,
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
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  rowTextActive: {
    color: '#FBF6EC',
  },
  rowTextLocked: {
    color: '#584533',
  },
  passBadgeText: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '700',
    color: '#6E553E',
  },
  stemVolumeSection: {
    gap: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 104, 71, 0.2)',
  },
  stemVolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stemToggleBtn: {
    minWidth: 74,
    minHeight: 36,
    paddingHorizontal: 8,
    borderRadius: 9,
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
    height: 7,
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
    gap: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 104, 71, 0.2)',
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  channelLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#4A3623',
    flexShrink: 1,
  },
  channelControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniVolBtn: {
    minWidth: 38,
    minHeight: 36,
    borderRadius: 8,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#C5B39B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  volBtnText: {
    fontSize: 14,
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
    minHeight: 36,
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
    fontSize: 11.5,
    fontWeight: '600',
    color: '#FBF6EC',
  },
  muteBtnTextOff: {
    color: '#584533',
  },
});
