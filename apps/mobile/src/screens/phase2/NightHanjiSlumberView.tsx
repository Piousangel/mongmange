// Track v3-A Moonlight Hanji Slumber View (M3-S4 — MIDS v2.0).
// - Fixes "낮 마루 · 경주" -> "{summary} 다녀온 밤", removes top-right mood chip box.
// - Compact borderless bottom controls (8 -> 4): 3 sound toggles (Quiet · Rain · Wind) + 1 timer popover.
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_COMPONENT_STATES,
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
  buildSlumberHeaderSummaryFromPhase1,
  ritualChoreographer,
  toRitualAmbienceMode,
  type NightAmbientId,
  type NightRitualEntry,
  type Phase1RaisingState,
  type RitualChoreographer,
  type SleepTimerOption,
} from '../../raising';
import { DiurnalAtmosphereBreathLayer } from '../../raising/LivingStagingOverlay';
import { KText, SANS, SERIF, track } from '../../ui/type';
import {
  NightLanternBreathLayer,
  SlumberAtmosphereLayer,
} from './AmbientCraftLayers';
import { getPhase2SceneSource } from './phase2Assets';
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
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly choreographer?: RitualChoreographer;
  readonly sleepTimer?: SleepTimerOption;
  readonly onSelectSleepTimer?: (option: SleepTimerOption) => void;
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

const SLUMBER_TOP_FEATHER_STEPS = [
  0.72, 0.66, 0.6, 0.54, 0.48, 0.42, 0.36, 0.3, 0.24, 0.18, 0.12, 0.06,
] as const;
const SLUMBER_BOTTOM_FEATHER_STEPS = [
  0.06, 0.12, 0.18, 0.25, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72,
] as const;

export function NightHanjiSlumberView({
  raisingState,
  entry,
  initialTimerPopoverOpen = false,
  quiet = false,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  choreographer,
  sleepTimer = 'off',
  onSelectSleepTimer,
  locale,
  onSelectAmbient,
  onBackToMaru,
}: NightHanjiSlumberViewProps) {
  const [timerPopoverOpen, setTimerPopoverOpen] = useState<boolean>(initialTimerPopoverOpen);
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
    activeChoreographer.setSleepTimer(quiet ? 'off' : sleepTimer, { quietMode: quiet });
  }, [activeChoreographer, sleepTimer, quiet]);

  useEffect(() => {
    nightSoundscape.setAmbient(entry.ambientId, { quiet, audioEnabled });
  }, [entry.ambientId, quiet, audioEnabled]);

  const daySummary = buildSlumberHeaderSummaryFromPhase1(raisingState, activeLocale, quiet);

  const displayWhisper =
    quiet || !entry.whisperText.trim()
      ? tIn(activeLocale, 'phase2.slumber.emptyWhisper')
      : entry.whisperText.trim();

  const currentTimerLabel = tIn(activeLocale, TIMER_KEY[sleepTimer]);

  return (
    <View style={styles.root} testID="phase2-night-slumber-view">
      <Image
        source={getPhase2SceneSource('night_slumber')}
        style={styles.sceneBg}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      {/* Round 3 H-1: Deep Cozy Attic Night veil (0.68) + 12-step top micro-feather (delta<=0.06, 0px banding) + 10-step bottom micro-feather */}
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
          <View
            pointerEvents="none"
            style={styles.nightStatusBarScrim}
            testID="phase2-slumber-status-scrim"
          >
            <View
              style={{
                height: topOffset + 12,
                backgroundColor: midsTheme.colors.surface.nightStatusBarScrim.hex,
              }}
            />
            {SLUMBER_TOP_FEATHER_STEPS.map((bandOpacity, idx) => (
              <View
                key={idx}
                style={{
                  height: 10,
                  backgroundColor: midsTheme.colors.surface.nightStatusBarScrim.hex,
                  opacity: bandOpacity,
                }}
                testID={`phase2-slumber-status-feather-${idx + 1}`}
              />
            ))}
          </View>
          <View
            pointerEvents="none"
            style={styles.nightBottomFeatherScrim}
            testID="phase2-slumber-bottom-feather"
          >
            {SLUMBER_BOTTOM_FEATHER_STEPS.map((bandOpacity, idx) => (
              <View
                key={idx}
                style={{
                  height: 16,
                  backgroundColor: midsTheme.colors.surface.nightStatusBarScrim.hex,
                  opacity: bandOpacity,
                }}
              />
            ))}
            <View
              style={{
                height: Math.max(16, bottomOffset),
                backgroundColor: midsTheme.colors.surface.nightStatusBarScrim.hex,
                opacity: 0.68,
              }}
            />
          </View>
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
          <KText style={styles.backBtnText}>{tIn(activeLocale, 'phase1.common.backMaru')}</KText>
        </Pressable>

        <KText style={styles.daySummaryText} numberOfLines={1} testID="phase2-slumber-day-summary">
          {daySummary}
        </KText>
      </View>

      {/* Bottom borderless whisper + 4-control slim bar (3 sounds + 1 timer popover) */}
      <View style={[styles.bottomWrap, { bottom: bottomOffset }]} testID="phase2-slumber-bottom">
        {/* Optional sleep timer popover (opens cleanly on tap) */}
        {!quiet && onSelectSleepTimer && timerPopoverOpen && (
          <View
            style={styles.timerPopover}
            accessibilityLabel={tIn(activeLocale, 'phase5.timer.label')}
            testID="phase5-sleep-timer-row"
          >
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
                      hapticsEnabled: effectiveHaptics,
                    });
                    onSelectSleepTimer(option);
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
                <KText
                  style={[styles.ambientText, selected && styles.ambientTextActive]}
                  numberOfLines={1}
                >
                  {ambientLabel}
                </KText>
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
              <KText style={styles.timerTriggerText} numberOfLines={1}>
                {currentTimerLabel}
              </KText>
              <View style={styles.timerChevron} />
            </Pressable>
          )}
        </View>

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
      gap: 5,
      paddingHorizontal: 10,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.surface.hanjiCard.hex,
    },
    timerChevron: {
      width: 5,
      height: 5,
      borderRightWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.ink.secondary.hex,
      transform: [{ rotate: '45deg' }, { translateY: -1 }],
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
  });
}

const SLUMBER_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof buildSlumberStyles>>
> = {
  light: buildSlumberStyles('light'),
  dark: buildSlumberStyles('dark'),
};
