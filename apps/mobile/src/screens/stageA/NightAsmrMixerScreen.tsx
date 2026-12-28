// Stage A 모듈 ④ 밤 서실 · 6트랙 Foley ASMR 믹서 (NightAsmrMixerScreen).
// - 불변식: 밤 상시 결제 배너 0건! (paywallGuard 고요 구간 100% 준수)
// - 6트랙 개별 볼륨 슬라이더(시각 20px 트랙 / 터치 44px+), 무료 3 + 패스 3(대숲 바람 10초 미리듣기).
// - 권장 3대 프리셋 + 취침 타이머(15·30·60분, 마지막 5분 playbackRate 0.95 감속) + 취침 전 한 마디.
import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  StageAAsmrMixerEngine,
  computeSleepTimerFade,
} from '../../audio/stageAAsmrPlayer';
import {
  ASMR_PRESETS_3,
  ASMR_TRACKS_6,
  BIBLE_PALETTE,
  getEpisodeByNight,
  getStageABackgroundSource,
  type AsmrTrackId,
} from '../../data/worldBible';
import { triggerHaptic } from '../../feedback/haptics';
import { t } from '../../i18n';
import { PlushMongmangi } from '../../render/PlushMongmangi';
import { KText, SANS, SERIF, track } from '../../ui/type';

export interface NightAsmrMixerScreenProps {
  readonly nightCount: number;
  readonly onBackToDay: () => void;
}

const DEFAULT_MIX: Record<AsmrTrackId, number> = {
  asmr_eaves_rain: 0.3,
  asmr_ink_grind: 0.2,
  asmr_hearth_fire: 0.65,
  asmr_bamboo_wind: 0,
  asmr_eaves_chime: 0,
  asmr_kettle_tea: 0,
};

const VOLUME_STEPS = [0, 0.25, 0.5, 0.75, 1] as const;

export function NightAsmrMixerScreen({
  nightCount,
  onBackToDay,
}: NightAsmrMixerScreenProps) {
  const insets = useSafeAreaInsets();
  const engineRef = useRef<StageAAsmrMixerEngine | null>(null);
  const [volumes, setVolumes] = useState<Record<AsmrTrackId, number>>(DEFAULT_MIX);
  const [activePresetId, setActivePresetId] = useState<string>('winter_eaves');
  const [timerMin, setTimerMin] = useState<15 | 30 | 60>(30);
  const [previewRemainSec, setPreviewRemainSec] = useState<number>(0);
  const [whisperDraft, setWhisperDraft] = useState('');
  const [whisperSaved, setWhisperSaved] = useState(false);

  const episode = getEpisodeByNight(nightCount);

  useEffect(() => {
    const engine = new StageAAsmrMixerEngine();
    engineRef.current = engine;
    return () => {
      engine.stopAll();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const fade = computeSleepTimerFade(timerMin * 60);
    engineRef.current?.syncMix(volumes, fade);
  }, [volumes, timerMin]);

  useEffect(() => {
    if (previewRemainSec <= 0) return;
    const id = setInterval(() => {
      setPreviewRemainSec((sec) => {
        if (sec <= 1) {
          setVolumes((prev) => ({ ...prev, asmr_bamboo_wind: 0 }));
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [previewRemainSec]);

  const setTrackVolume = (trackId: AsmrTrackId, value: number) => {
    triggerHaptic('pet');
    setVolumes((prev) => ({ ...prev, [trackId]: value }));
  };

  const applyPreset = (presetId: string) => {
    const preset = ASMR_PRESETS_3.find((p) => p.id === presetId);
    if (!preset) return;
    triggerHaptic('meal');
    setActivePresetId(preset.id);
    if (preset.tier === 'free') {
      setVolumes({ ...preset.mix });
    } else {
      // 패스 프리셋은 무료 트랙 + 대숲 바람 10초 미리듣기로 안전 체험
      setVolumes({
        asmr_eaves_rain: preset.mix.asmr_eaves_rain,
        asmr_ink_grind: preset.mix.asmr_ink_grind,
        asmr_hearth_fire: preset.mix.asmr_hearth_fire,
        asmr_bamboo_wind: preset.mix.asmr_bamboo_wind > 0 ? 0.55 : 0,
        asmr_eaves_chime: 0,
        asmr_kettle_tea: 0,
      });
      if (preset.mix.asmr_bamboo_wind > 0) setPreviewRemainSec(10);
    }
  };

  const startBambooPreview = () => {
    triggerHaptic('meal');
    setVolumes((prev) => ({ ...prev, asmr_bamboo_wind: 0.6 }));
    setPreviewRemainSec(10);
  };

  return (
    <View style={styles.root} testID="stage-a-night-asmr">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top + 10, 18) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 상단 야간 한옥 헤더 + 낮 서실 복귀 */}
        <View style={styles.topRow}>
          <View style={styles.headerTextWrap}>
            <KText style={styles.title}>{t('stageA.night.title')}</KText>
            <KText style={styles.subtitle}>{t('stageA.night.subtitle')}</KText>
          </View>
          <Pressable
            onPress={onBackToDay}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel={t('stageA.night.backToDay')}
            testID="night-back-to-day-btn"
          >
            <KText style={styles.backBtnText}>{t('stageA.night.backToDay')}</KText>
          </Pressable>
        </View>

        {/* 야간 서실 디오라마 + 잠든 몽망이 */}
        <View style={styles.nightHero}>
          <Image
            source={getStageABackgroundSource('study-night-diorama')}
            style={styles.nightHeroBg}
            resizeMode="cover"
          />
          <View style={styles.nightHeroScrim} />
          <View style={styles.nightHeroContent}>
            <PlushMongmangi pose="08-night-sleep" size={96} nightGlow breathing />
            <View style={styles.nightWhisperCol}>
              <KText style={styles.nightEpisodeTag}>
                {`${t('stageA.study.nightsBadge', { n: episode.nightNumber })} · ${episode.title}`}
              </KText>
              <KText style={styles.nightWhisperQuote}>{episode.nightWhisper}</KText>
            </View>
          </View>
        </View>

        {/* 3대 권장 밤 프리셋 */}
        <View style={styles.block}>
          <KText style={styles.blockLabel}>{t('stageA.night.presetsLabel')}</KText>
          <View style={styles.presetRow}>
            {ASMR_PRESETS_3.map((preset) => {
              const active = preset.id === activePresetId;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => applyPreset(preset.id)}
                  style={[styles.presetChip, active && styles.presetChipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={preset.title}
                >
                  <KText
                    style={[styles.presetChipText, active && styles.presetChipTextActive]}
                    numberOfLines={1}
                  >
                    {preset.title}
                  </KText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 6트랙 Foley ASMR 볼륨 믹서 (시각 20px 트랙 · 터치 44px+) */}
        <View style={styles.mixerCard} testID="night-6track-mixer">
          {ASMR_TRACKS_6.map((trackSpec) => {
            const vol = volumes[trackSpec.trackId];
            const isBambooPreview = trackSpec.trackId === 'asmr_bamboo_wind';
            const locked = trackSpec.tier === 'pass' && !isBambooPreview;
            return (
              <View key={trackSpec.trackId} style={styles.trackRow} testID={`asmr-row-${trackSpec.trackId}`}>
                <View style={styles.trackHeader}>
                  <View style={styles.trackTitleWrap}>
                    <KText style={styles.trackTitle}>{trackSpec.title}</KText>
                    <KText style={styles.trackSub}>{trackSpec.subtitle}</KText>
                  </View>
                  {isBambooPreview ? (
                    <Pressable
                      onPress={startBambooPreview}
                      style={styles.previewPill}
                      accessibilityRole="button"
                      accessibilityLabel={t('stageA.night.preview10s')}
                      testID="asmr-bamboo-preview-btn"
                    >
                      <KText style={styles.previewPillText}>
                        {previewRemainSec > 0
                          ? t('stageA.night.previewing', { sec: previewRemainSec })
                          : t('stageA.night.preview10s')}
                      </KText>
                    </Pressable>
                  ) : (
                    <KText style={styles.volPercent}>
                      {locked ? t('stageA.study.propPass') : `${Math.round(vol * 100)}%`}
                    </KText>
                  )}
                </View>

                {/* 시각 20px 트랙 / 44px 터치 타깃 5단계 스텝 바 */}
                <View style={styles.sliderTouchRow}>
                  <View style={styles.sliderVisualTrack}>
                    <View
                      style={[
                        styles.sliderVisualFill,
                        {
                          width: `${Math.round(vol * 100)}%`,
                          backgroundColor: trackSpec.tier === 'free' ? '#C9A46B' : '#8FA8A0',
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.sliderTapGrid}>
                    {VOLUME_STEPS.map((step) => (
                      <Pressable
                        key={step}
                        disabled={locked}
                        onPress={() => setTrackVolume(trackSpec.trackId, step)}
                        style={styles.sliderTapCell}
                        accessibilityRole="adjustable"
                        accessibilityLabel={t('stageA.night.trackVolA11y', { title: trackSpec.title, pct: Math.round(step * 100) })}
                      />
                    ))}
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* 취침 타이머 (15분 · 30분 · 60분, 마지막 5분 playbackRate 0.95 감속) */}
        <View style={styles.timerCard}>
          <View style={styles.timerHeader}>
            <KText style={styles.blockLabel}>{t('stageA.night.timerLabel')}</KText>
            <View style={styles.timerChipRow}>
              {([15, 30, 60] as const).map((mins) => {
                const selected = timerMin === mins;
                const key =
                  mins === 15
                    ? 'stageA.night.timer15'
                    : mins === 30
                      ? 'stageA.night.timer30'
                      : 'stageA.night.timer60';
                return (
                  <Pressable
                    key={mins}
                    onPress={() => {
                      triggerHaptic('pet');
                      setTimerMin(mins);
                    }}
                    style={[styles.timerChip, selected && styles.timerChipSelected]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={t(key)}
                  >
                    <KText style={[styles.timerChipText, selected && styles.timerChipTextSelected]}>
                      {t(key)}
                    </KText>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <KText style={styles.timerSlowNote}>{t('stageA.night.timerSlowNote')}</KText>
        </View>

        {/* 취침 전 한 마디 의식 (밤 상시 결제 배너 0건) */}
        <View style={styles.whisperCard}>
          <KText style={styles.blockLabel}>{t('stageA.night.whisperLabel')}</KText>
          <TextInput
            value={whisperDraft}
            onChangeText={(txt) => {
              setWhisperDraft(txt);
              setWhisperSaved(false);
            }}
            placeholder={t('stageA.night.whisperPlaceholder')}
            placeholderTextColor="#8B93A3"
            style={styles.whisperInput}
            maxLength={60}
            accessibilityLabel={t('stageA.night.whisperLabel')}
            testID="night-whisper-input"
          />
          <Pressable
            onPress={() => {
              if (!whisperDraft.trim()) return;
              triggerHaptic('sleepSettle');
              setWhisperSaved(true);
              setWhisperDraft('');
            }}
            style={styles.whisperBtn}
            accessibilityRole="button"
            accessibilityLabel={t('stageA.night.whisperSave')}
            testID="night-whisper-save-btn"
          >
            <KText style={styles.whisperBtnText}>{t('stageA.night.whisperSave')}</KText>
          </Pressable>
          {whisperSaved && (
            <KText style={styles.whisperSavedText}>{t('stageA.night.whisperSaved')}</KText>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BIBLE_PALETTE.nightBase,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTextWrap: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: SERIF,
    fontSize: 20,
    color: BIBLE_PALETTE.hanji,
    letterSpacing: track.serif(20),
  },
  subtitle: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: '#B5ADA0',
  },
  backBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: 'rgba(246, 241, 231, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(246, 241, 231, 0.22)',
  },
  backBtnText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: BIBLE_PALETTE.hanji,
  },
  nightHero: {
    height: 132,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(201, 164, 107, 0.22)',
  },
  nightHeroBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  nightHeroScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.56)',
  },
  nightHeroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 12,
  },
  nightWhisperCol: {
    flex: 1,
    gap: 4,
  },
  nightEpisodeTag: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: '#C9A46B',
  },
  nightWhisperQuote: {
    fontFamily: SERIF,
    fontSize: 15,
    lineHeight: 22,
    color: BIBLE_PALETTE.hanji,
  },
  block: {
    gap: 8,
  },
  blockLabel: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: '#D8D1C4',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  presetChipActive: {
    backgroundColor: 'rgba(201, 164, 107, 0.22)',
    borderColor: '#C9A46B',
  },
  presetChipText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: '#C7C0B3',
  },
  presetChipTextActive: {
    color: BIBLE_PALETTE.hanji,
  },
  mixerCard: {
    backgroundColor: '#192234',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    gap: 6,
  },
  trackRow: {
    paddingVertical: 4,
  },
  trackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  trackTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  trackTitle: {
    fontFamily: SERIF,
    fontSize: 14,
    color: BIBLE_PALETTE.hanji,
  },
  trackSub: {
    fontFamily: SANS,
    fontSize: 11,
    color: '#9AA2B1',
  },
  volPercent: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: '#C9A46B',
  },
  previewPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(143, 168, 160, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(143, 168, 160, 0.45)',
  },
  previewPillText: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '600',
    color: '#DCE7E3',
  },
  sliderTouchRow: {
    height: 44,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderVisualTrack: {
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    overflow: 'hidden',
  },
  sliderVisualFill: {
    height: 20,
    borderRadius: 10,
  },
  sliderTapGrid: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
  },
  sliderTapCell: {
    flex: 1,
    height: 44,
  },
  timerCard: {
    backgroundColor: '#192234',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    gap: 8,
  },
  timerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timerChipRow: {
    flexDirection: 'row',
    gap: 6,
  },
  timerChip: {
    minWidth: 52,
    minHeight: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  timerChipSelected: {
    backgroundColor: '#C9A46B',
    borderColor: '#C9A46B',
  },
  timerChipText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: '#D8D1C4',
  },
  timerChipTextSelected: {
    color: BIBLE_PALETTE.nightBase,
  },
  timerSlowNote: {
    fontFamily: SANS,
    fontSize: 11,
    color: '#9AA2B1',
  },
  whisperCard: {
    backgroundColor: '#192234',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    gap: 10,
  },
  whisperInput: {
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    color: BIBLE_PALETTE.hanji,
    fontFamily: SERIF,
    fontSize: 14,
  },
  whisperBtn: {
    minHeight: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#C9A46B',
  },
  whisperBtnText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '700',
    color: BIBLE_PALETTE.nightBase,
  },
  whisperSavedText: {
    fontFamily: SERIF,
    fontSize: 12,
    color: '#D8D1C4',
    textAlign: 'center',
  },
});
