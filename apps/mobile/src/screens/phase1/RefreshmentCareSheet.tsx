// Track v3-A Borderless Refreshment & Care Floating Tray (M3-02 — MIDS v2.0).
// - Zero box-in-box borders, 4-column soft refreshment medallions + serene gentle care row + inline Serve CTA.
// - >= 44dp touch targets, MIDS spring bounce (useNativeDriver: true), reduceMotion & quietMode safe.
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_DURATIONS,
  MIDS_ELEVATION_BY_THEME,
  MIDS_RADIUS,
  MIDS_SPACING,
  getMidsCharTint,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsMotionSpec,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, tIn, type Locale } from '../../i18n';
import {
  GENTLE_CARE_LIST,
  REFRESHMENT_LIST,
  computeBojagiFoldPhysics,
  resolveLivingSpringPreset,
  type DayVisitSchedule,
  type GentleCareId,
  type RefreshmentId,
} from '../../raising';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { MongmangOssIcon } from '../../ui/v4/MongmangOssIcons';
import { phase2Sensory } from '../phase2/phase2Sensory';
import {
  localizeCareDesc,
  localizeCareName,
  localizeCastName,
  localizeRefreshmentName,
  localizeVisitorGreeting,
  localizeVisitorReaction,
} from './phase1LocaleText';

export interface RefreshmentCareSheetProps {
  readonly teaAroma: number;
  readonly heartWarmth: number;
  readonly recentRefreshmentId: RefreshmentId | null;
  readonly dayVisits: DayVisitSchedule;
  readonly reactionLine: string | null;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly locale?: Locale;
  readonly onServeRefreshment: (id: RefreshmentId) => void;
  readonly onGentleCare: (id: GentleCareId) => void;
  readonly onClose: () => void;
}

export function RefreshmentCareSheet({
  recentRefreshmentId,
  dayVisits,
  reactionLine,
  quiet = false,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  locale,
  onServeRefreshment,
  onGentleCare,
  onClose,
}: RefreshmentCareSheetProps) {
  const insets = useSafeAreaInsets();
  const activeLocale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = REFRESHMENT_STYLES_BY_THEME[midsTheme.mode];
  const pressedSpec = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedSpec.opacity,
          transform: reduceMotion ? undefined : [{ scale: pressedSpec.scale }],
        }
      : undefined;
  const motionSpec = resolveMidsMotionSpec('petSquash', { reduceMotion, quietMode: quiet });
  const effectiveHaptics = hapticsEnabled && motionSpec.hapticsAllowed;
  const bottomOffset = Math.max(insets.bottom + 14, MIDS_SPACING.ribbonBottomMin);
  const [selectedRefreshment, setSelectedRefreshment] = useState<RefreshmentId>(
    recentRefreshmentId ?? 'yuja_tea',
  );
  const [servePulseKey, setServePulseKey] = useState(0);
  const [hasActedInTray, setHasActedInTray] = useState(false);
  const [bounceBox] = useState<{ readonly val: Animated.Value | null }>(() => ({
    val: typeof Animated?.Value === 'function' ? new Animated.Value(0) : null,
  }));

  useEffect(() => {
    const bv = bounceBox.val;
    if (quiet || servePulseKey <= 0 || !bv || typeof Animated?.sequence !== 'function') {
      bv?.setValue(0);
      return () => undefined;
    }
    bv.setValue(0);
    const preset = resolveLivingSpringPreset('bojagiFold', reduceMotion);
    if (reduceMotion || preset.isReducedMotionFallback) {
      const fade = Animated.sequence([
        Animated.timing(bv, {
          toValue: 1,
          duration: Math.round(preset.opacityDurationMs * 0.5),
          useNativeDriver: true,
        }),
        Animated.timing(bv, {
          toValue: 0,
          duration: Math.round(preset.opacityDurationMs * 0.5),
          useNativeDriver: true,
        }),
      ]);
      fade.start();
      return () => {
        fade.stop();
      };
    }
    const anim = Animated.sequence([
      Animated.spring(bv, {
        toValue: 1,
        tension: preset.tension,
        friction: preset.friction,
        useNativeDriver: true,
      }),
      Animated.timing(bv, {
        toValue: 0,
        duration: MIDS_DURATIONS.refreshmentOfferSettle,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [bounceBox, servePulseKey, quiet, reduceMotion]);

  const offerSpec = computeBojagiFoldPhysics('refreshment_offer', 1, reduceMotion);
  const AnimView = Animated?.View ?? View;
  const sheetBounceStyle =
    !quiet && bounceBox.val
      ? reduceMotion
        ? {
            opacity: bounceBox.val.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0.9],
            }),
          }
        : {
            transform: [
              {
                scaleX: bounceBox.val.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, offerSpec.bounceScaleX],
                }),
              },
              {
                scaleY: bounceBox.val.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, offerSpec.bounceScaleY],
                }),
              },
            ],
          }
      : undefined;

  const reducedGlowStyle =
    !quiet && reduceMotion && bounceBox.val
      ? {
          opacity: bounceBox.val.interpolate({
            inputRange: [0, 1],
            outputRange: [0, offerSpec.warmthHaloOpacity],
          }),
        }
      : { opacity: 0 };

  const primaryVisitor = quiet ? null : (dayVisits.visitors[0] ?? null);
  const friendEchoLine =
    primaryVisitor && recentRefreshmentId
      ? tIn(activeLocale, 'phase1.sheet.friendEcho', {
          name: localizeCastName(primaryVisitor.friendId, activeLocale),
          line: localizeVisitorReaction(primaryVisitor.friendId, recentRefreshmentId, activeLocale),
        })
      : primaryVisitor
        ? tIn(activeLocale, 'phase1.sheet.friendEcho', {
            name: localizeCastName(primaryVisitor.friendId, activeLocale),
            line: localizeVisitorGreeting(primaryVisitor.friendId, primaryVisitor.greetingLine, activeLocale),
          })
        : tIn(activeLocale, quiet ? 'phase1.maru.quietLine' : 'phase1.sheet.defaultFeedback');

  const handleOfferSelected = (id: RefreshmentId) => {
    setSelectedRefreshment(id);
    setHasActedInTray(true);
    setServePulseKey((k) => k + 1);
    onServeRefreshment(id);
  };

  return (
    <AnimView
      style={[styles.sheetAnchor, { bottom: bottomOffset }, sheetBounceStyle]}
      testID="phase1-refreshment-care-sheet"
    >
      <View style={styles.sheetTray}>
        {!quiet && reduceMotion && (
          <AnimView
            pointerEvents="none"
            style={[styles.reducedWarmGlow, reducedGlowStyle]}
            testID="phase7-refreshment-reduced-glow"
          />
        )}

        {/* Header: Today's Refreshments + close */}
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <MongmangOssIcon
              name="coffee"
              weight="fill"
              size={18}
              color={midsTheme.colors.accent.apricot.hex}
              testID="v4-care-sheet-tea-icon"
            />
            <KText style={styles.sheetTitle} serif="title" numberOfLines={1}>
              {tIn(activeLocale, 'phase1.sheet.title')}
            </KText>
          </View>
          <Pressable
            onPress={() => {
              phase2Sensory.triggerSensory('gentle_touch', {
                quiet,
                audioEnabled,
                hapticsEnabled: effectiveHaptics,
              });
              onClose();
            }}
            style={({ pressed }) => [styles.closeBtn, pressedStyle(pressed)]}
            accessibilityRole="button"
            accessibilityLabel={tIn(activeLocale, 'phase1.common.close')}
            testID="phase1-sheet-close"
          >
            <View style={styles.closeBtnRow}>
              <KText style={styles.closeText}>{tIn(activeLocale, 'phase1.common.close')}</KText>
              <MongmangOssIcon
                name="x"
                size={15}
                color={midsTheme.colors.ink.secondary.hex}
                testID="v4-care-sheet-close-icon"
              />
            </View>
          </Pressable>
        </View>

        {/* 4-Column borderless refreshment medallions */}
        <View style={styles.refreshmentRow}>
          {REFRESHMENT_LIST.map((item) => {
            const itemId = item.id as RefreshmentId;
            const isActive = (recentRefreshmentId ?? selectedRefreshment) === itemId;
            const label = localizeRefreshmentName(itemId, activeLocale);
            return (
              <Pressable
                key={item.id}
                onPress={() => handleOfferSelected(itemId)}
                style={({ pressed }) => [styles.refreshmentCell, pressedStyle(pressed)]}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={label}
                testID={`phase1-refreshment-${item.id}`}
              >
                <View style={[styles.medallionCircle, isActive && styles.medallionCircleActive]}>
                  <KText
                    style={[styles.cellName, isActive && styles.cellNameActive]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                  >
                    {label}
                  </KText>
                </View>
                <View style={[styles.activeDot, isActive && styles.activeDotOn]} />
              </Pressable>
            );
          })}
        </View>

        {/* Serene 2-column gentle care strip */}
        <View style={styles.careRow}>
          {GENTLE_CARE_LIST.map((item) => {
            const careId = item.id as GentleCareId;
            const careLabel = localizeCareName(careId, activeLocale);
            const careDesc = localizeCareDesc(careId, activeLocale);
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  setHasActedInTray(true);
                  onGentleCare(careId);
                }}
                style={({ pressed }) => [styles.careCell, pressedStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={careLabel}
                testID={`phase1-care-${item.id}`}
              >
                <View style={styles.careNameRow}>
                  <MongmangOssIcon
                    name={careId === 'brush_fur' ? 'wind' : 'hand-heart'}
                    size={15}
                    color={midsTheme.colors.accent.pine.hex}
                    testID={`v4-care-icon-${item.id}`}
                  />
                  <KText style={styles.careName} numberOfLines={1}>
                    {careLabel}
                  </KText>
                </View>
                <KText style={styles.careSub} numberOfLines={2}>
                  {careDesc}
                </KText>
              </Pressable>
            );
          })}
        </View>

        {/* Bottom feedback echo (L-1: prioritizes care/refreshment echo over veranda weather copy on tray open) */}
        <View style={styles.footerRow}>
          <KText style={styles.echoLine} numberOfLines={1} testID="phase1-sheet-echo">
            {hasActedInTray && reactionLine ? reactionLine : friendEchoLine}
          </KText>
          {!quiet && (
            <Pressable
              onPress={() => handleOfferSelected(selectedRefreshment)}
              style={({ pressed }) => [styles.serveBtn, pressedStyle(pressed)]}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'phase1.sheet.serveActionA11y')}
              testID="v3-refreshment-serve-cta"
            >
              <KText style={styles.serveText}>
                {tIn(activeLocale, 'phase1.sheet.serveAction')}
              </KText>
            </Pressable>
          )}
        </View>
      </View>
    </AnimView>
  );
}

function createRefreshmentStyles(mode: MidsThemeMode) {
  const { colors } = getMidsTheme(mode);
  const elev = MIDS_ELEVATION_BY_THEME[mode];
  return StyleSheet.create({
    sheetAnchor: {
      position: 'absolute',
      left: MIDS_SPACING.md,
      right: MIDS_SPACING.md,
      zIndex: 8,
    },
    sheetTray: {
      borderRadius: MIDS_RADIUS.sheet,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      backgroundColor: colors.surface.overlay.hex,
      paddingHorizontal: MIDS_SPACING.md,
      paddingTop: MIDS_SPACING.sm,
      paddingBottom: MIDS_SPACING.sm,
      gap: MIDS_SPACING.xs,
      overflow: 'hidden',
      ...elev.overlay,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    sheetTitle: {
      fontFamily: SERIF,
      fontSize: 18,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(18),
    },
    closeBtn: {
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'flex-end',
      paddingLeft: MIDS_SPACING.xs,
    },
    closeBtnRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    closeText: {
      fontFamily: SANS,
      fontSize: 13,
      fontWeight: '600',
      color: colors.ink.secondary.hex,
    },
    refreshmentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: MIDS_SPACING.xs,
    },
    refreshmentCell: {
      flex: 1,
      minHeight: 68,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    medallionCircle: {
      width: '100%',
      minHeight: 52,
      borderRadius: MIDS_RADIUS.squircle,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      elevation: 0,
      backgroundColor: colors.surface.inkwell.hex,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.xxs,
    },
    medallionCircleActive: {
      backgroundColor: getMidsCharTint('poksom', mode).hex,
    },
    cellName: {
      fontFamily: SERIF,
      fontSize: 12,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(12),
      textAlign: 'center',
    },
    cellNameActive: {
      color: colors.accent.vermilion.hex,
    },
    activeDot: {
      width: 5,
      height: 5,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: 'transparent',
    },
    activeDotOn: {
      backgroundColor: colors.accent.vermilion.hex,
    },
    careRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: MIDS_SPACING.xs,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.hairline.hex,
      paddingTop: MIDS_SPACING.xs,
    },
    careCell: {
      flex: 1,
      minHeight: MIDS_SPACING.touchMin,
      borderRadius: MIDS_RADIUS.squircle,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      elevation: 0,
      backgroundColor: colors.surface.paper.hex,
      justifyContent: 'center',
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: 6,
      gap: 2,
    },
    careNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    careName: {
      fontFamily: SERIF,
      fontSize: 13,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(13),
    },
    careSub: {
      fontFamily: SANS,
      fontSize: 11,
      color: colors.ink.secondary.hex,
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: MIDS_SPACING.xs,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.hairline.hex,
      paddingTop: MIDS_SPACING.xxs,
    },
    echoLine: {
      flex: 1,
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: colors.ink.secondary.hex,
    },
    serveBtn: {
      minWidth: 72,
      minHeight: MIDS_SPACING.touchMin,
      paddingHorizontal: MIDS_SPACING.md,
      borderRadius: MIDS_RADIUS.squircle,
      borderCurve: 'continuous',
      elevation: 0,
      backgroundColor: colors.accent.apricot.hex,
      justifyContent: 'center',
      alignItems: 'center',
    },
    serveText: {
      fontFamily: SANS,
      fontSize: 13,
      fontWeight: '700',
      color: colors.ink.onAccent.hex,
    },
    reducedWarmGlow: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: colors.ambient.teaWarmthHalo.hex,
    },
  });
}

const REFRESHMENT_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof createRefreshmentStyles>>
> = {
  light: createRefreshmentStyles('light'),
  dark: createRefreshmentStyles('dark'),
};
