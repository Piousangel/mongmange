// Track v3-A Moonlight Hanji Slumber View (M3-S4 — MIDS v2.0).
// - Fixes "낮 마루 · 경주" -> "{summary} 다녀온 밤", removes top-right mood chip box.
// - Compact borderless bottom controls (8 -> 4): 3 sound toggles (Quiet · Rain · Wind) + 1 timer popover.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_COMPONENT_STATES,
  MIDS_DURATIONS,
  MIDS_RADIUS,
  MIDS_SPACING,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsMotionSpec,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, tIn, type Locale } from '../../i18n';
import {
  NIGHT_AMBIENT_IDS,
  SLEEP_TIMER_OPTIONS,
  V42_SLEEP_TIMER_DURATION_MS,
  V42_SLEEP_TIMER_OPTIONS,
  buildSlumberHeaderSummaryFromPhase1,
  ritualChoreographer,
  toRitualAmbienceMode,
  type NightAmbientId,
  type NightRitualEntry,
  type Phase1RaisingState,
  type RitualChoreographer,
  type SleepTimerOption,
  type V42SleepTimerOption,
} from '../../raising';
import { DiurnalAtmosphereBreathLayer } from '../../raising/LivingStagingOverlay';
import { DioramaStageHost } from '../../ui/motion/DioramaStageHost';
import {
  PHASE_B_PORTRAIT_DIMENSIONS,
  getR4DioramaStageLayers,
} from '../../ui/motion/dioramaR4Assets';
import {
  getPhaseCLivingDioramaLayers,
  sharedPhaseCAssetCache,
} from '../../ui/motion/phaseCLivingAssets';
import { getSafeAppState } from '../../ui/rnRuntimeSafe';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { MongmangOssIcon, type MongmangOssIconName } from '../../ui/v4/MongmangOssIcons';
import { SmoothScrimGradient } from '../../ui/v4/SmoothScrimGradient';
import {
  NightLanternBreathLayer,
  SlumberAtmosphereLayer,
} from './AmbientCraftLayers';
import {
  attachNightSoundscapeChoreographer,
  nightSoundscape,
  phase2Sensory,
} from './phase2Sensory';

export interface NightHanjiSlumberViewProps {
  readonly raisingState: Phase1RaisingState;
  readonly entry: NightRitualEntry;
  readonly initialTimerPopoverOpen?: boolean;
  readonly quiet?: boolean;
  readonly quietRestMode?: boolean;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly choreographer?: RitualChoreographer;
  readonly sleepTimer?: SleepTimerOption;
  readonly v42SleepTimer?: V42SleepTimerOption;
  readonly sleepVolume?: number;
  readonly onSelectSleepTimer?: (option: SleepTimerOption) => void;
  readonly onSelectV42SleepTimer?: (option: V42SleepTimerOption) => void;
  readonly onChangeSleepVolume?: (volume: number) => void;
  readonly locale?: Locale;
  readonly onSelectAmbient: (ambientId: NightAmbientId) => void;
  readonly onBackToMaru: () => void;
}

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

const V42_TIMER_KEY: Readonly<
  Record<
    V42SleepTimerOption,
    'phase5.timer.off' | 'v42.slumber.timer.15m' | 'v42.slumber.timer.30m' | 'v42.slumber.timer.60m'
  >
> = {
  off: 'phase5.timer.off',
  '15m': 'v42.slumber.timer.15m',
  '30m': 'v42.slumber.timer.30m',
  '60m': 'v42.slumber.timer.60m',
};

const VOLUME_STEPS = [0.25, 0.5, 0.75, 1] as const;

function mapV42TimerToLegacy(option: V42SleepTimerOption): SleepTimerOption {
  if (option === 'off') return 'off';
  if (option === '15m') return '10m';
  if (option === '30m') return '30m';
  return '30m';
}

function mapLegacyTimerToV42(option: SleepTimerOption): V42SleepTimerOption {
  if (option === 'off') return 'off';
  if (option === '10m' || option === '20m') return '15m';
  return '30m';
}

const AMBIENT_ICON_NAME: Readonly<Record<NightAmbientId, MongmangOssIconName>> = {
  quiet: 'speaker-slash',
  eaves_rain: 'cloud-rain',
  bamboo_wind: 'wind',
};

export function NightHanjiSlumberView({
  raisingState,
  entry,
  initialTimerPopoverOpen = false,
  quiet = false,
  quietRestMode = false,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  choreographer,
  sleepTimer = 'off',
  v42SleepTimer,
  sleepVolume = 0.75,
  onSelectSleepTimer,
  onSelectV42SleepTimer,
  onChangeSleepVolume,
  locale,
  onSelectAmbient,
  onBackToMaru,
}: NightHanjiSlumberViewProps) {
  const [timerPopoverOpen, setTimerPopoverOpen] = useState<boolean>(initialTimerPopoverOpen);
  const [localV42Timer, setLocalV42Timer] = useState<V42SleepTimerOption>(
    () => v42SleepTimer ?? mapLegacyTimerToV42(sleepTimer),
  );
  const [localVolume, setLocalVolume] = useState<number>(sleepVolume);
  const [audioFocusPaused, setAudioFocusPaused] = useState<boolean>(false);
  const activeV42Timer = v42SleepTimer ?? localV42Timer;
  const activeVolume = onChangeSleepVolume ? sleepVolume : localVolume;
  const insets = useSafeAreaInsets();
  const dims = useWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const viewportH = dims.height > 0 ? dims.height : 844;
  const activeLocale: Locale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = SLUMBER_STYLES_BY_THEME[midsTheme.mode];
  const pressedSpec = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedSpec.opacity,
          transform: reduceMotion ? undefined : [{ scale: pressedSpec.scale }],
        }
      : undefined;
  const slumberMotionSpec = resolveMidsMotionSpec('emberSettle', {
    reduceMotion,
    quietMode: quiet,
    crisisActive: quiet,
  });
  const effectiveHaptics = hapticsEnabled && slumberMotionSpec.hapticsAllowed;
  const topOffset = Math.max(insets.top + 10, MIDS_SPACING.ribbonTopMin);
  const bottomOffset = Math.max(insets.bottom + 14, MIDS_SPACING.ribbonBottomMin);
  const activeChoreographer = choreographer ?? ritualChoreographer;

  useEffect(() => {
    if (quiet) setTimerPopoverOpen(false);
  }, [quiet]);

  // Unmount cleanup order: silence ambience + clear timer first, then detach choreographer
  useEffect(() => {
    attachNightSoundscapeChoreographer(activeChoreographer);
    return () => {
      activeChoreographer.setNightAmbience('silence', { immediate: true });
      activeChoreographer.setOnSleepTimerExpired(null);
      attachNightSoundscapeChoreographer(null);
    };
  }, [activeChoreographer]);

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
    if (onSelectV42SleepTimer) {
      activeChoreographer.setSleepTimerDurationMs(
        quiet ? 0 : V42_SLEEP_TIMER_DURATION_MS[activeV42Timer],
        { quietMode: quiet },
      );
      return;
    }
    activeChoreographer.setSleepTimer(quiet ? 'off' : sleepTimer, { quietMode: quiet });
  }, [activeChoreographer, sleepTimer, activeV42Timer, onSelectV42SleepTimer, quiet]);

  useEffect(() => {
    nightSoundscape.setAmbient(entry.ambientId, { quiet, audioEnabled });
  }, [entry.ambientId, quiet, audioEnabled]);

  useEffect(() => {
    activeChoreographer.setMasterVolume(activeVolume);
    nightSoundscape.setMasterVolume(activeVolume);
  }, [activeChoreographer, activeVolume]);

  // M-E08: Pause active sleep ambience cleanly on OS AudioFocus / background interruption
  useEffect(() => {
    const appState = getSafeAppState();
    if (!appState) return () => undefined;
    const sub = appState.addEventListener('change', (nextState) => {
      if ((nextState === 'background' || nextState === 'inactive') && entry.ambientId !== 'quiet' && !quiet) {
        activeChoreographer.handleAudioFocusLoss();
        nightSoundscape.handleAudioFocusLoss();
        setAudioFocusPaused(true);
      }
    });
    return () => {
      sub?.remove?.();
    };
  }, [activeChoreographer, entry.ambientId, quiet]);

  const daySummary = buildSlumberHeaderSummaryFromPhase1(raisingState, activeLocale, quiet);

  const displayWhisper =
    quiet || !entry.whisperText.trim()
      ? tIn(activeLocale, 'phase2.slumber.emptyWhisper')
      : entry.whisperText.trim();

  const currentTimerLabel = onSelectV42SleepTimer
    ? tIn(activeLocale, V42_TIMER_KEY[activeV42Timer])
    : tIn(activeLocale, TIMER_KEY[sleepTimer]);
  const sleepingAsset = sharedPhaseCAssetCache.get('maru_night_sleeping_9x16');
  const sleepingLayers = sleepingAsset.mounted
    ? getPhaseCLivingDioramaLayers('maru_night_sleeping_9x16')
    : getR4DioramaStageLayers('maru-night');
  const slumberBreathHz = Number((500 / MIDS_DURATIONS.slumberBreathHalf).toFixed(3));

  return (
    <View style={styles.root} testID="phase2-night-slumber-view">
      <DioramaStageHost
        stageId="maru-night"
        staticSource={sleepingAsset.source}
        layeredSources={sleepingLayers}
        manifestOverride={{ maxBreathHz: slumberBreathHz }}
        sourceDimensions={PHASE_B_PORTRAIT_DIMENSIONS}
        reduceMotion={reduceMotion}
        quietRestMode={quietRestMode || quiet}
        crisisHalted={quiet}
        testID="v4-stage-night-slumber"
      />

      {/* v4 Phase A: Deep Cozy Attic Night veil (0.68) + continuous >=16-stop SmoothScrimGradient (0 stepped-View bands) */}
      {midsTheme.mode === 'dark' && (
        <>
          <View
            pointerEvents="none"
            style={[
              styles.nightAtmosphereVeil,
              { backgroundColor: midsTheme.colors.surface.nightScrim.hex },
            ]}
            testID="phase2-slumber-atmosphere-veil"
          />
          <SmoothScrimGradient
            direction="top-to-bottom"
            color={midsTheme.colors.surface.nightStatusBarScrim.hex}
            fromOpacity={0.94}
            toOpacity={0}
            width={viewportW}
            height={topOffset + 132}
            style={styles.nightStatusBarScrim}
            testID="phase2-slumber-status-scrim"
          />
          <SmoothScrimGradient
            direction="bottom-to-top"
            color={midsTheme.colors.surface.nightStatusBarScrim.hex}
            fromOpacity={0.86}
            toOpacity={0}
            width={viewportW}
            height={Math.max(16, bottomOffset) + 160}
            style={styles.nightBottomFeatherScrim}
            testID="phase2-slumber-bottom-feather"
          />
        </>
      )}

      <DiurnalAtmosphereBreathLayer
        hourOrPhase="night_slumber"
        quiet={quiet}
        reduceMotion={reduceMotion}
        crisisHalted={quiet}
      />

      <NightLanternBreathLayer
        variant="slumber"
        viewportW={viewportW}
        viewportH={viewportH}
        quiet={quiet}
        crisisHalted={quiet}
        reduceMotionOverride={reduceMotion}
        themeMode={midsTheme.mode}
      />
      <SlumberAtmosphereLayer
        ambientId={entry.ambientId}
        viewportW={viewportW}
        viewportH={viewportH}
        quiet={quiet}
        reduceMotionOverride={reduceMotion}
        themeMode={midsTheme.mode}
      />

      {/* Transparent floating top bar (M3-S4: left Back + night summary, 0 mood chip box) */}
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase2-slumber-top-hud">
        <Pressable
          onPress={() => {
            phase2Sensory.triggerSensory('gentle_touch', {
              quiet,
              audioEnabled,
              hapticsEnabled: effectiveHaptics,
            });
            onBackToMaru();
          }}
          style={({ pressed }) => [styles.backBtn, pressedStyle(pressed)]}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={tIn(activeLocale, 'phase2.slumber.sealMaruA11y')}
          testID="phase2-slumber-back-maru"
        >
          <View style={styles.backBtnRow}>
            <MongmangOssIcon
              name="caret-left"
              size={18}
              color={midsTheme.colors.ink.primary.hex}
              testID="v4-slumber-back-icon"
            />
            <KText style={styles.backBtnText}>{tIn(activeLocale, 'phase1.common.backMaru')}</KText>
          </View>
        </Pressable>

        <KText style={styles.daySummaryText} numberOfLines={1} testID="phase2-slumber-day-summary">
          {daySummary}
        </KText>
      </View>

      {/* Bottom borderless whisper + volume slider + 4-control slim bar (3 sounds + 1 timer popover) */}
      <View style={[styles.bottomWrap, { bottom: bottomOffset }]} testID="phase2-slumber-bottom">
        {/* Optional sleep timer popover (v4.2 off/15m/30m/60m when wired; preserves Phase 5 legacy options when standalone) */}
        {!quiet && (onSelectSleepTimer || onSelectV42SleepTimer) && timerPopoverOpen && (
          <View
            style={styles.timerPopover}
            accessibilityLabel={tIn(activeLocale, 'phase5.timer.label')}
            testID="phase5-sleep-timer-row"
          >
            {onSelectV42SleepTimer
              ? V42_SLEEP_TIMER_OPTIONS.map((option) => {
                  const selected = activeV42Timer === option;
                  const label = tIn(activeLocale, V42_TIMER_KEY[option]);
                  return (
                    <Pressable
                      key={option}
                      onPress={() => {
                        activeChoreographer.triggerRitual('night_ambience', {
                          quietMode: quiet,
                          reduceMotion,
                          audioEnabled,
                          hapticsEnabled: effectiveHaptics,
                        });
                        setLocalV42Timer(option);
                        onSelectV42SleepTimer(option);
                        onSelectSleepTimer?.(mapV42TimerToLegacy(option));
                        setTimerPopoverOpen(false);
                      }}
                      style={({ pressed }) => [
                        styles.timerChip,
                        selected && styles.timerChipActive,
                        pressedStyle(pressed),
                      ]}
                      hitSlop={4}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={tIn(activeLocale, 'phase5.timer.chipA11y', { label })}
                      testID={`v42-timer-${option}`}
                    >
                      <KText
                        style={[styles.timerChipText, selected && styles.timerChipTextActive]}
                        numberOfLines={1}
                      >
                        {label}
                      </KText>
                    </Pressable>
                  );
                })
              : SLEEP_TIMER_OPTIONS.map((option) => {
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
                          hapticsEnabled: effectiveHaptics,
                        });
                        onSelectSleepTimer?.(option);
                        setTimerPopoverOpen(false);
                      }}
                      style={({ pressed }) => [
                        styles.timerChip,
                        selected && styles.timerChipActive,
                        pressedStyle(pressed),
                      ]}
                      hitSlop={4}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={tIn(activeLocale, 'phase5.timer.chipA11y', { label })}
                      testID={`phase5-timer-${option}`}
                    >
                      <KText
                        style={[styles.timerChipText, selected && styles.timerChipTextActive]}
                        numberOfLines={1}
                      >
                        {label}
                      </KText>
                    </Pressable>
                  );
                })}
          </View>
        )}

        {/* v4.2 tactile sleep sound volume control (P2-4: dimmed/disabled when ambientId === 'quiet') */}
        {!quiet && (() => {
          const isMutedQuiet = entry.ambientId === 'quiet';
          return (
            <View
              style={[styles.volumeRow, isMutedQuiet && styles.volumeRowMuted]}
              testID={isMutedQuiet ? 'v42-slumber-volume-muted' : 'v42-slumber-volume-slider'}
            >
              <KText style={styles.volumeLabel}>{tIn(activeLocale, 'v42.slumber.volumeLabel')}</KText>
              <View style={styles.volumeSteps}>
                {VOLUME_STEPS.map((vol) => {
                  const filled = !isMutedQuiet && activeVolume >= vol - 0.05;
                  const pct = Math.round(vol * 100);
                  return (
                    <Pressable
                      key={vol}
                      disabled={isMutedQuiet}
                      onPress={() => {
                        if (isMutedQuiet) return;
                        setLocalVolume(vol);
                        onChangeSleepVolume?.(vol);
                        activeChoreographer.setMasterVolume(vol);
                        nightSoundscape.setMasterVolume(vol);
                      }}
                      style={[styles.volumeStepBtn, filled && styles.volumeStepBtnActive]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: filled, disabled: isMutedQuiet }}
                      accessibilityLabel={tIn(activeLocale, 'v42.slumber.volumeA11y', { percent: pct })}
                      testID={`v42-volume-step-${pct}`}
                    />
                  );
                })}
              </View>
            </View>
          );
        })()}

        <KText
          style={styles.whisperLine}
          serif="title"
          numberOfLines={2}
          testID="phase2-slumber-whisper-text"
        >
          {displayWhisper}
        </KText>

        {/* Slim borderless 4-control dock (3 ambient sounds + 1 timer popover trigger) */}
        <View style={styles.controlDock} testID="phase2-slumber-ambient-row">
          {NIGHT_AMBIENT_IDS.map((ambientId) => {
            const lockedByQuiet = quiet && ambientId !== 'quiet';
            const selected = quiet ? ambientId === 'quiet' : entry.ambientId === ambientId;
            const ambientLabel = tIn(activeLocale, AMBIENT_KEY[ambientId]);
            return (
              <Pressable
                key={ambientId}
                disabled={lockedByQuiet}
                onPress={() => {
                  if (lockedByQuiet) return;
                  setAudioFocusPaused(false);
                  activeChoreographer.triggerRitual('night_ambience', {
                    quietMode: quiet,
                    reduceMotion,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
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
                style={({ pressed }) => [
                  styles.ambientBtn,
                  lockedByQuiet && styles.ambientBtnDisabled,
                  !lockedByQuiet && pressedStyle(pressed),
                ]}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: lockedByQuiet }}
                accessibilityLabel={tIn(activeLocale, 'phase5.ambience.chipA11y', {
                  label: ambientLabel,
                })}
                testID={`phase2-ambient-${ambientId}`}
              >
                <View style={styles.ambientLabelRow}>
                  <MongmangOssIcon
                    name={AMBIENT_ICON_NAME[ambientId]}
                    weight={selected ? 'fill' : 'regular'}
                    size={16}
                    color={
                      selected
                        ? midsTheme.colors.ink.primary.hex
                        : midsTheme.colors.ink.secondary.hex
                    }
                    testID={`v4-slumber-ambient-icon-${ambientId}`}
                  />
                  <KText
                    style={[styles.ambientText, selected && styles.ambientTextActive]}
                    numberOfLines={1}
                  >
                    {ambientLabel}
                  </KText>
                </View>
                <View style={[styles.ambientDot, selected && styles.ambientDotActive]} />
              </Pressable>
            );
          })}

          {!quiet && onSelectSleepTimer && (
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', {
                  quiet,
                  audioEnabled,
                  hapticsEnabled: effectiveHaptics,
                });
                setTimerPopoverOpen((prev) => !prev);
              }}
              style={({ pressed }) => [styles.timerTriggerBtn, pressedStyle(pressed)]}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityState={{ expanded: timerPopoverOpen }}
              accessibilityLabel={tIn(activeLocale, 'phase2.slumber.timerToggleA11y', {
                label: currentTimerLabel,
              })}
              testID="v3-slumber-timer-popover-btn"
            >
              <MongmangOssIcon
                name="timer"
                weight={sleepTimer !== 'off' ? 'fill' : 'regular'}
                size={15}
                color={midsTheme.colors.ink.primary.hex}
                testID="v4-slumber-timer-icon"
              />
              <KText style={styles.timerTriggerText} numberOfLines={1}>
                {currentTimerLabel}
              </KText>
              <MongmangOssIcon
                name="caret-down"
                size={13}
                color={midsTheme.colors.ink.secondary.hex}
                testID="v4-slumber-timer-caret"
              />
            </Pressable>
          )}
        </View>

        {!quiet && audioFocusPaused && (
          <KText style={styles.quietLockedNote} numberOfLines={1} testID="v42-audio-focus-paused">
            {tIn(activeLocale, 'v42.slumber.audioFocusPaused')}
          </KText>
        )}

        {quiet && (
          <KText style={styles.quietLockedNote} numberOfLines={1} testID="phase5-quiet-locked-note">
            {tIn(activeLocale, 'phase5.ambience.quietLocked')}
          </KText>
        )}
      </View>
    </View>
  );
}

function buildSlumberStyles(mode: MidsThemeMode) {
  const c = MIDS_COLORS[mode];
  const st = MIDS_COMPONENT_STATES[mode];
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: c.surface.paper.hex,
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
    nightAtmosphereVeil: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      zIndex: 1,
    },
    nightStatusBarScrim: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 4,
    },
    nightBottomFeatherScrim: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 4,
    },
    topRibbonWrap: {
      position: 'absolute',
      left: MIDS_SPACING.lg,
      right: MIDS_SPACING.lg,
      zIndex: 6,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: MIDS_SPACING.sm,
    },
    backBtn: {
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'flex-start',
      paddingRight: MIDS_SPACING.xs,
    },
    backBtnRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    backBtnText: {
      fontFamily: SANS,
      fontSize: 14,
      fontWeight: '600',
      color: c.ink.primary.hex,
    },
    daySummaryText: {
      flex: 1,
      textAlign: 'right',
      fontFamily: SERIF,
      fontSize: 14,
      color: c.ink.secondary.hex,
      letterSpacing: track.serif(14),
    },
    bottomWrap: {
      position: 'absolute',
      left: MIDS_SPACING.lg,
      right: MIDS_SPACING.lg,
      zIndex: 6,
      gap: MIDS_SPACING.sm,
    },
    whisperLine: {
      fontFamily: SERIF,
      fontSize: 16,
      lineHeight: 24,
      color: c.ink.primary.hex,
      textAlign: 'center',
      letterSpacing: track.serif(16),
      paddingHorizontal: MIDS_SPACING.sm,
    },
    controlDock: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      borderRadius: MIDS_RADIUS.inkwell,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      elevation: 0,
      backgroundColor: c.surface.floatingScrim.hex,
      paddingHorizontal: MIDS_SPACING.xs,
    },
    ambientBtn: {
      flex: 1,
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 4,
      gap: 4,
    },
    ambientLabelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    ambientBtnDisabled: {
      opacity: st.disabled.opacity,
    },
    ambientText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    ambientTextActive: {
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    ambientDot: {
      width: 4,
      height: 4,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: 'transparent',
    },
    ambientDotActive: {
      backgroundColor: c.accent.ember.hex,
    },
    timerTriggerBtn: {
      minWidth: 64,
      minHeight: MIDS_SPACING.touchMin,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      borderRadius: MIDS_RADIUS.squircle,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      elevation: 0,
      backgroundColor: c.surface.hanjiCard.hex,
    },
    timerTriggerText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    timerPopover: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderRadius: MIDS_RADIUS.sheet,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      elevation: 0,
      backgroundColor: c.surface.overlay.hex,
      paddingHorizontal: MIDS_SPACING.xs,
      paddingVertical: 4,
      gap: MIDS_SPACING.xxs,
    },
    timerChip: {
      flex: 1,
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: MIDS_RADIUS.pill,
    },
    timerChipActive: {
      backgroundColor: c.surface.hanjiCard.hex,
    },
    timerChipText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    timerChipTextActive: {
      fontWeight: '700',
      color: c.accent.ember.hex,
    },
    quietLockedNote: {
      fontFamily: SANS,
      fontSize: 11,
      color: c.ink.secondary.hex,
      textAlign: 'center',
    },
    volumeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: 6,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.surface.floatingScrim.hex,
      gap: MIDS_SPACING.sm,
    },
    volumeRowMuted: {
      opacity: st.disabled.opacity,
    },
    volumeLabel: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    volumeSteps: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    volumeStepBtn: {
      flex: 1,
      height: 12,
      minHeight: 24,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.border.rule.hex,
    },
    volumeStepBtnActive: {
      backgroundColor: c.accent.ember.hex,
    },
  });
}

const SLUMBER_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof buildSlumberStyles>>
> = {
  light: buildSlumberStyles('light'),
  dark: buildSlumberStyles('dark'),
};
