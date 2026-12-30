// Phase 2 달빛 한옥 휴식 · 한지 기록 화면(NightHanjiSlumberView).
// - 풀블리드 night-hanji-slumber.jpg(19.5:9) 위에 상단 한지 리본(top >= 58px) + 하단 반투명 한지 두루마리 패널(bottom >= 38px).
// - 3종 밤 소리 0-폼 텍스트 토글(고요 · 처마 빗소리 · 대숲 바람, 각 >= 44px, 결제 배너 0건) + 우측 주홍 낙관 '마루'.
import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocale, tIn, type Locale } from '../../i18n';
import {
  INK_STONE_CATALOG,
  NIGHT_AMBIENT_IDS,
  SLEEP_TIMER_OPTIONS,
  buildEveningShortSummaryFromPhase1,
  ritualChoreographer,
  toRitualAmbienceMode,
  type InkStoneId,
  type NightAmbientId,
  type NightRitualEntry,
  type Phase1RaisingState,
  type RitualChoreographer,
  type SleepTimerOption,
} from '../../raising';
import { DiurnalAtmosphereBreathLayer } from '../../raising/LivingStagingOverlay';
import { KText, SANS, SERIF, track } from '../../ui/type';
import {
  HANJI_DEPTH_STYLES,
  NightLanternBreathLayer,
  SlumberAtmosphereLayer,
  VermilionSealButton,
} from './AmbientCraftLayers';
import { PHASE2_PALETTE, getPhase2SceneSource } from './phase2Assets';
import {
  attachNightSoundscapeChoreographer,
  nightSoundscape,
  phase2Sensory,
} from './phase2Sensory';

export interface NightHanjiSlumberViewProps {
  readonly raisingState: Phase1RaisingState;
  readonly entry: NightRitualEntry;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly choreographer?: RitualChoreographer;
  readonly sleepTimer?: SleepTimerOption;
  readonly onSelectSleepTimer?: (option: SleepTimerOption) => void;
  readonly locale?: Locale;
  readonly onSelectAmbient: (ambientId: NightAmbientId) => void;
  readonly onBackToMaru: () => void;
}

const STONE_MOOD_KEY: Readonly<Record<InkStoneId, `phase2.stoneMood.${InkStoneId}`>> = {
  ochre: 'phase2.stoneMood.ochre',
  celadon: 'phase2.stoneMood.celadon',
  vermilion: 'phase2.stoneMood.vermilion',
  indigo: 'phase2.stoneMood.indigo',
  silver: 'phase2.stoneMood.silver',
};

const AMBIENT_KEY: Readonly<Record<NightAmbientId, `phase2.slumber.ambient.${NightAmbientId}`>> = {
  quiet: 'phase2.slumber.ambient.quiet',
  eaves_rain: 'phase2.slumber.ambient.eaves_rain',
  bamboo_wind: 'phase2.slumber.ambient.bamboo_wind',
};

const TIMER_KEY: Readonly<Record<SleepTimerOption, `phase5.timer.${SleepTimerOption}`>> = {
  off: 'phase5.timer.off',
  '10m': 'phase5.timer.10m',
  '20m': 'phase5.timer.20m',
  '30m': 'phase5.timer.30m',
};

export function NightHanjiSlumberView({
  raisingState,
  entry,
  quiet = false,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  choreographer,
  sleepTimer = 'off',
  onSelectSleepTimer,
  locale,
  onSelectAmbient,
  onBackToMaru,
}: NightHanjiSlumberViewProps) {
  const insets = useSafeAreaInsets();
  const dims = useWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const viewportH = dims.height > 0 ? dims.height : 844;
  const activeLocale: Locale = locale ?? getLocale();
  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);
  const activeChoreographer = choreographer ?? ritualChoreographer;

  // [H-1] 언마운트 시 정지 선행(배경음 + 취침 타이머) → 분리 후행 순서로 고정해 마루 복귀 누수 0건 보장
  useEffect(() => {
    attachNightSoundscapeChoreographer(activeChoreographer);
    return () => {
      activeChoreographer.setNightAmbience('silence', { immediate: true });
      activeChoreographer.setOnSleepTimerExpired(null);
      attachNightSoundscapeChoreographer(null);
    };
  }, [activeChoreographer]);

  // [L-2] 취침 타이머 자연 만료 시 UI 선택 칩(off) 및 밤 배경음(quiet) 자동 동기화
  useEffect(() => {
    activeChoreographer.setOnSleepTimerExpired(() => {
      onSelectSleepTimer?.('off');
      onSelectAmbient('quiet');
    });
    return () => {
      activeChoreographer.setOnSleepTimerExpired(null);
    };
  }, [activeChoreographer, onSelectSleepTimer, onSelectAmbient]);

  useEffect(() => {
    activeChoreographer.setSleepTimer(quiet ? 'off' : sleepTimer, { quietMode: quiet });
  }, [activeChoreographer, sleepTimer, quiet]);

  // [H-2] 상태 동기화 effect에 audioEnabled 포함(무음 설정 우회 재생 0건) + 언마운트 정리와 분리 유지
  useEffect(() => {
    nightSoundscape.setAmbient(entry.ambientId, { quiet, audioEnabled });
  }, [entry.ambientId, quiet, audioEnabled]);

  const stoneSpec = INK_STONE_CATALOG[entry.stoneId];
  const daySummary = quiet
    ? tIn(activeLocale, 'phase2.slumber.quietSummary')
    : tIn(activeLocale, 'phase2.slumber.dayPrefix', {
        summary: buildEveningShortSummaryFromPhase1(raisingState, activeLocale, false),
      });

  const displayWhisper =
    quiet || !entry.whisperText.trim()
      ? tIn(activeLocale, 'phase2.slumber.emptyWhisper')
      : entry.whisperText.trim();

  return (
    <View style={styles.root} testID="phase2-night-slumber-view">
      <Image
        source={getPhase2SceneSource('night_slumber')}
        style={styles.sceneBg}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      {/* Phase 7 달빛 한옥 유기적 호흡·빛 전환 레이어 (배경 위 · HUD 아래 단일 배치) */}
      <DiurnalAtmosphereBreathLayer
        hourOrPhase="night_slumber"
        quiet={quiet}
        reduceMotion={reduceMotion}
        crisisHalted={quiet}
      />

      {/* 좌측 호롱불 촛불 숨결 + 밤 소리 토글 연동 창호지 환경 리듬(z·z·z 0건 · 캐릭터/두루마리 0px 가림) */}
      <NightLanternBreathLayer
        variant="slumber"
        viewportW={viewportW}
        viewportH={viewportH}
        quiet={quiet}
        crisisHalted={quiet}
        reduceMotionOverride={reduceMotion}
      />
      <SlumberAtmosphereLayer
        ambientId={entry.ambientId}
        viewportW={viewportW}
        viewportH={viewportH}
        quiet={quiet}
        reduceMotionOverride={reduceMotion}
      />

      {/* 상단 한지 리본 (top >= 58px) */}
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase2-slumber-top-hud">
        <View style={[styles.topRibbonOuter, HANJI_DEPTH_STYLES.ribbonOuter]}>
          <View style={[styles.topRibbonInner, HANJI_DEPTH_STYLES.innerHighlight]}>
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled });
                onBackToMaru();
              }}
              style={styles.backBtn}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'phase1.common.backMaru')}
              testID="phase2-slumber-back-maru"
            >
              <KText style={styles.backBtnText}>{tIn(activeLocale, 'phase1.common.backMaru')}</KText>
            </Pressable>

            <View style={styles.topCenterCol}>
              <KText style={styles.daySummaryText} numberOfLines={1} testID="phase2-slumber-day-summary">
                {daySummary}
              </KText>
            </View>

            <View
              style={[styles.stoneStamp, { borderColor: stoneSpec.inkHex }]}
              testID="phase2-slumber-stone-stamp"
            >
              <KText style={[styles.stoneStampText, { color: stoneSpec.inkHex }]} numberOfLines={1}>
                {tIn(activeLocale, STONE_MOOD_KEY[entry.stoneId])}
              </KText>
            </View>
          </View>
        </View>
      </View>

      {/* 하단 반투명 한지 두루마리 패널 (bottom >= 38px) */}
      <View style={[styles.bottomWrap, { bottom: bottomOffset }]} testID="phase2-slumber-bottom">
        <View style={[styles.scrollOuter, HANJI_DEPTH_STYLES.dockOuter]}>
          <View style={[styles.scrollInner, HANJI_DEPTH_STYLES.innerHighlight]}>
            <View style={styles.whisperRow}>
              <View style={[styles.whisperAccent, { backgroundColor: stoneSpec.inkHex }]} />
              <KText
                style={styles.whisperLine}
                serif="title"
                numberOfLines={2}
                testID="phase2-slumber-whisper-text"
              >
                {displayWhisper}
              </KText>

              <VermilionSealButton
                label={tIn(activeLocale, 'phase1.common.backMaru')}
                accessibilityLabel={tIn(activeLocale, 'phase2.slumber.sealMaruA11y')}
                onPress={onBackToMaru}
                size={48}
                fontSize={13}
                quiet={quiet}
                audioEnabled={audioEnabled}
                hapticsEnabled={hapticsEnabled}
                reduceMotionOverride={reduceMotion}
                testID="phase2-slumber-seal-maru"
              />
            </View>

            {/* 3종 밤 소리 0-폼 텍스트 토글 (각 >= 44px, quietMode 시 고요 고정, 결제 배너 0건) */}
            <View style={styles.ambientRow} testID="phase2-slumber-ambient-row">
              {NIGHT_AMBIENT_IDS.map((ambientId, idx) => {
                const lockedByQuiet = quiet && ambientId !== 'quiet';
                const selected = quiet ? ambientId === 'quiet' : entry.ambientId === ambientId;
                const ambientLabel = tIn(activeLocale, AMBIENT_KEY[ambientId]);
                return (
                  <View key={ambientId} style={styles.ambientSlot}>
                    {idx > 0 && <View style={styles.ambientDivider} />}
                    <Pressable
                      disabled={lockedByQuiet}
                      onPress={() => {
                        if (lockedByQuiet) return;
                        activeChoreographer.triggerRitual('night_ambience', {
                          quietMode: quiet,
                          reduceMotion,
                          audioEnabled,
                          hapticsEnabled,
                        });
                        activeChoreographer.setNightAmbience(toRitualAmbienceMode(ambientId), {
                          quietMode: quiet,
                          audioEnabled,
                        });
                        if (ambientId === 'quiet' && sleepTimer !== 'off') {
                          onSelectSleepTimer?.('off');
                        }
                        onSelectAmbient(ambientId);
                      }}
                      style={[styles.ambientBtn, lockedByQuiet && styles.ambientBtnDisabled]}
                      accessibilityRole="button"
                      accessibilityState={{ selected, disabled: lockedByQuiet }}
                      accessibilityLabel={tIn(activeLocale, 'phase5.ambience.chipA11y', {
                        label: ambientLabel,
                      })}
                      testID={`phase2-ambient-${ambientId}`}
                    >
                      <KText style={[styles.ambientText, selected && styles.ambientTextActive]} numberOfLines={1}>
                        {ambientLabel}
                      </KText>
                      {selected && <View style={styles.ambientUnderline} />}
                    </Pressable>
                  </View>
                );
              })}
            </View>

            {quiet && (
              <KText style={styles.quietLockedNote} numberOfLines={1} testID="phase5-quiet-locked-note">
                {tIn(activeLocale, 'phase5.ambience.quietLocked')}
              </KText>
            )}

            {/* 선택적 취침 타이머(끄기 · 10분 · 20분 · 30분 · 종료 전 60초 완만 감쇠 · quietMode 시 비표시) */}
            {!quiet && onSelectSleepTimer && (
              <View style={styles.timerRow} testID="phase5-sleep-timer-row">
                <KText style={styles.timerLabel} numberOfLines={1}>
                  {tIn(activeLocale, 'phase5.timer.label')}
                </KText>
                <View style={styles.timerChips}>
                  {SLEEP_TIMER_OPTIONS.map((option) => {
                    const selected = sleepTimer === option;
                    const label = tIn(activeLocale, TIMER_KEY[option]);
                    return (
                      <Pressable
                        key={option}
                        onPress={() => {
                          activeChoreographer.triggerRitual('night_ambience', {
                            quietMode: quiet,
                            reduceMotion,
                            audioEnabled,
                            hapticsEnabled,
                          });
                          onSelectSleepTimer(option);
                        }}
                        style={[styles.timerChip, selected && styles.timerChipActive]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={tIn(activeLocale, 'phase5.timer.chipA11y', { label })}
                        testID={`phase5-timer-${option}`}
                      >
                        <KText style={[styles.timerChipText, selected && styles.timerChipTextActive]} numberOfLines={1}>
                          {label}
                        </KText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PHASE2_PALETTE.hanjiBg,
    position: 'relative',
    overflow: 'hidden',
  },
  sceneBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  topRibbonWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 6,
  },
  topRibbonOuter: {
    backgroundColor: PHASE2_PALETTE.hanjiRibbon,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE2_PALETTE.inkRule,
    paddingVertical: 3,
  },
  topRibbonInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE2_PALETTE.inkRuleSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: PHASE2_PALETTE.inkRule,
  },
  backBtnText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: PHASE2_PALETTE.ink,
  },
  topCenterCol: {
    flex: 1,
    minWidth: 0,
  },
  daySummaryText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: PHASE2_PALETTE.inkSub,
  },
  stoneStamp: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 2,
    flexShrink: 0,
  },
  stoneStampText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
  },
  bottomWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 6,
  },
  scrollOuter: {
    backgroundColor: PHASE2_PALETTE.hanjiSolid,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE2_PALETTE.inkRule,
    paddingVertical: 3,
  },
  scrollInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE2_PALETTE.inkRuleSoft,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 8,
  },
  whisperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  whisperAccent: {
    width: 3,
    alignSelf: 'stretch',
    borderRadius: 1,
  },
  whisperLine: {
    flex: 1,
    fontFamily: SERIF,
    fontSize: 15,
    lineHeight: 22,
    color: PHASE2_PALETTE.ink,
    letterSpacing: track.serif(15),
  },
  ambientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: PHASE2_PALETTE.inkRuleSoft,
  },
  ambientSlot: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  ambientDivider: {
    width: 1,
    height: 18,
    backgroundColor: PHASE2_PALETTE.inkRule,
  },
  ambientBtn: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 3,
  },
  ambientBtnDisabled: {
    opacity: 0.4,
  },
  ambientText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: PHASE2_PALETTE.inkSub,
  },
  ambientTextActive: {
    fontWeight: '700',
    color: PHASE2_PALETTE.ink,
  },
  ambientUnderline: {
    width: 24,
    height: 2,
    backgroundColor: PHASE2_PALETTE.seal,
    borderRadius: 1,
  },
  quietLockedNote: {
    fontFamily: SANS,
    fontSize: 11,
    color: PHASE2_PALETTE.inkSub,
    textAlign: 'center',
    paddingVertical: 4,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: PHASE2_PALETTE.inkRuleSoft,
    gap: 8,
  },
  timerLabel: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: PHASE2_PALETTE.inkSub,
    flexShrink: 0,
  },
  timerChips: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  timerChip: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
  },
  timerChipActive: {
    borderBottomColor: PHASE2_PALETTE.seal,
  },
  timerChipText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: PHASE2_PALETTE.inkSub,
  },
  timerChipTextActive: {
    fontWeight: '700',
    color: PHASE2_PALETTE.ink,
  },
});
