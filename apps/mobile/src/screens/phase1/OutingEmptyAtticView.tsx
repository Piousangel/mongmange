// Mongmangi v4.2 — Empty Attic Outing View (maru_empty_outing_9x16, HH:MM Countdown, M-E01 & M-E07).
// - Renders Phase C empty outing attic diorama (with Phase B 3D WebP fallback), clock-clamped HH:MM timer,
//   gentle "postcard will arrive" note, and non-pushy M-E07 in-app banner when notification permission is denied.
// - 100% MIDS tokens, zero raw colors/durations, zero Hangul literals (i18n-static compliant).
import { useEffect } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_RADIUS,
  MIDS_SPACING,
  getMidsStateStyle,
  getMidsTheme,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, tIn, type Locale } from '../../i18n';
import {
  formatCountdownHHMM,
  resolveNotificationFallbackBanner,
  type NotificationPermissionState,
} from '../../raising/v42Journey';
import { DioramaStageHost } from '../../ui/motion/DioramaStageHost';
import { PHASE_B_PORTRAIT_DIMENSIONS } from '../../ui/motion/dioramaR4Assets';
import {
  getPhaseCLivingDioramaLayers,
  sharedPhaseCAssetCache,
} from '../../ui/motion/phaseCLivingAssets';
import {
  getSafeExpoStatusBar,
  getSafeStatusBar,
  setSafeStatusBarStyle,
} from '../../ui/rnRuntimeSafe';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { MongmangOssIcon } from '../../ui/v4/MongmangOssIcons';
import { SmoothScrimGradient } from '../../ui/v4/SmoothScrimGradient';

export interface OutingEmptyAtticViewProps {
  readonly destinationName: string;
  readonly remainingMs: number;
  readonly notificationPermission?: NotificationPermissionState;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly locale?: Locale;
  readonly onClaimPostcard?: () => void;
  readonly onWelcomeHomeNow?: () => void;
  readonly onBackToMaru: () => void;
}

export function OutingEmptyAtticView({
  destinationName,
  remainingMs,
  notificationPermission = 'undetermined',
  quiet = false,
  reduceMotion = false,
  themeMode = 'light',
  locale,
  onClaimPostcard,
  onWelcomeHomeNow,
  onBackToMaru,
}: OutingEmptyAtticViewProps) {
  const insets = useSafeAreaInsets();
  const dims = useWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const viewportH = dims.height > 0 ? dims.height : 844;
  const activeLocale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = EMPTY_ATTIC_STYLES_BY_THEME[midsTheme.mode];
  const pressedSpec = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedSpec.opacity,
          transform: reduceMotion ? undefined : [{ scale: pressedSpec.scale }],
        }
      : undefined;

  const topOffset = Math.max(insets.top + 10, MIDS_SPACING.ribbonTopMin);
  const bottomOffset = Math.max(insets.bottom + 14, MIDS_SPACING.ribbonBottomMin);
  const countdownText = formatCountdownHHMM(remainingMs);
  const notifBanner = resolveNotificationFallbackBanner(notificationPermission, activeLocale);
  const emptyAsset = sharedPhaseCAssetCache.get('maru_empty_outing_9x16');
  const isReadyToClaim = remainingMs <= 0;
  const SafeStatusBar = getSafeStatusBar();
  const SafeExpoStatusBar = getSafeExpoStatusBar();

  // R2-P1-1: Ensure pure-white Android edge-to-edge status bar icons over dark empty attic (CR >= 10:1)
  useEffect(() => {
    setSafeStatusBarStyle('light-content', true);
    return () => {
      setSafeStatusBarStyle('dark-content', true);
    };
  }, []);

  return (
    <View style={styles.root} testID="v42-empty-outing-attic">
      {SafeExpoStatusBar && <SafeExpoStatusBar style="light" />}
      {SafeStatusBar && (
        <SafeStatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      )}
      <DioramaStageHost
        stageId="bojagi-outing"
        staticSource={emptyAsset.source}
        layeredSources={getPhaseCLivingDioramaLayers('maru_empty_outing_9x16')}
        sourceDimensions={PHASE_B_PORTRAIT_DIMENSIONS}
        reduceMotion={reduceMotion}
        quietRestMode={quiet}
        crisisHalted={quiet}
        testID="v42-empty-outing-stage"
      />

      <SmoothScrimGradient
        direction="top-to-bottom"
        color={MIDS_COLORS.dark.surface.nightStatusBarScrim.hex}
        fromOpacity={0.68}
        toOpacity={0}
        stopCount={16}
        width={viewportW}
        height={Math.round(viewportH * 0.26)}
        style={styles.topScrim}
        testID="v42-empty-outing-top-scrim"
      />

      <SmoothScrimGradient
        direction="bottom-to-top"
        color={midsTheme.colors.surface.paper.hex}
        fromOpacity={0.76}
        toOpacity={0}
        stopCount={16}
        width={viewportW}
        height={Math.round(viewportH * 0.32)}
        style={styles.bottomScrim}
        testID="v42-empty-outing-bottom-scrim"
      />

      {/* Top navigation pill */}
      <View style={[styles.topRow, { top: topOffset }]}>
        <Pressable
          onPress={onBackToMaru}
          style={({ pressed }) => [styles.backPill, pressedStyle(pressed)]}
          accessibilityRole="button"
          accessibilityLabel={tIn(activeLocale, 'phase1.common.backMaru')}
          testID="v42-empty-outing-back-btn"
        >
          <MongmangOssIcon
            name="caret-left"
            size={16}
            color={midsTheme.colors.ink.primary.hex}
          />
          <KText style={styles.backText}>{tIn(activeLocale, 'phase1.common.backMaru')}</KText>
        </Pressable>

        <View style={styles.destPill}>
          <KText style={styles.destPillText} numberOfLines={1}>
            {destinationName}
          </KText>
        </View>
      </View>

      {/* Bottom countdown + non-pushy notification banner */}
      <View style={[styles.bottomCard, { bottom: bottomOffset }]}>
        <KText style={styles.title} serif="title">
          {tIn(activeLocale, 'v42.outing.emptyTitle')}
        </KText>
        <KText
          style={styles.countdown}
          serif="title"
          accessibilityLabel={tIn(activeLocale, 'v42.outing.emptyCountdownA11y', {
            time: countdownText,
          })}
          testID="v42-outing-countdown"
        >
          {countdownText}
        </KText>
        <KText style={styles.body}>{tIn(activeLocale, 'v42.outing.emptyBody')}</KText>

        {notifBanner.showBanner && !quiet && (
          <View style={styles.notifBanner} testID="v42-notif-fallback-banner">
            <KText style={styles.notifText}>{notifBanner.message}</KText>
          </View>
        )}

        {isReadyToClaim && onClaimPostcard && !quiet ? (
          <Pressable
            onPress={onClaimPostcard}
            style={({ pressed }) => [styles.welcomeBtn, pressedStyle(pressed)]}
            accessibilityRole="button"
            accessibilityLabel={tIn(activeLocale, 'v42.outing.returnBadge')}
            testID="v42-empty-outing-claim-btn"
          >
            <KText style={styles.welcomeBtnText}>
              {tIn(activeLocale, 'v42.outing.returnBadge')}
            </KText>
          </Pressable>
        ) : (
          onWelcomeHomeNow && !quiet && (
            <Pressable
              onPress={onWelcomeHomeNow}
              style={({ pressed }) => [styles.welcomeBtn, pressedStyle(pressed)]}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'phase1.outing.welcomeNowA11y')}
              testID="v42-empty-outing-welcome-btn"
            >
              <KText style={styles.welcomeBtnText}>
                {tIn(activeLocale, 'phase1.outing.welcomeNow')}
              </KText>
            </Pressable>
          )
        )}
      </View>
    </View>
  );
}

function buildEmptyAtticStyles(mode: MidsThemeMode) {
  const c = MIDS_COLORS[mode];
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: c.surface.paper.hex,
      position: 'relative',
      overflow: 'hidden',
    },
    topScrim: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 2,
    },
    bottomScrim: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 2,
    },
    topRow: {
      position: 'absolute',
      left: MIDS_SPACING.lg,
      right: MIDS_SPACING.lg,
      zIndex: 6,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: MIDS_SPACING.xs,
    },
    backPill: {
      minHeight: MIDS_SPACING.touchMin,
      minWidth: MIDS_SPACING.touchMin,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 14,
      borderRadius: MIDS_RADIUS.pill,
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.floatingScrim.hex,
    },
    backText: {
      fontFamily: SANS,
      fontSize: 13,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    destPill: {
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      paddingHorizontal: 14,
      borderRadius: MIDS_RADIUS.pill,
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.floatingScrim.hex,
    },
    destPillText: {
      fontFamily: SANS,
      fontSize: 13,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    bottomCard: {
      position: 'absolute',
      left: MIDS_SPACING.lg,
      right: MIDS_SPACING.lg,
      zIndex: 6,
      borderRadius: MIDS_RADIUS.sheet,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.overlay.hex,
      paddingHorizontal: MIDS_SPACING.lg,
      paddingVertical: MIDS_SPACING.md,
      alignItems: 'center',
      gap: MIDS_SPACING.xs,
    },
    title: {
      fontFamily: SERIF,
      fontSize: 17,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(17),
    },
    countdown: {
      fontFamily: SERIF,
      fontSize: 30,
      color: c.accent.vermilion.hex,
      letterSpacing: track.serif(30),
    },
    body: {
      fontFamily: SANS,
      fontSize: 13,
      color: c.ink.secondary.hex,
      textAlign: 'center',
    },
    notifBanner: {
      width: '100%',
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: MIDS_SPACING.xs,
      borderRadius: MIDS_RADIUS.card,
      backgroundColor: c.surface.inkwell.hex,
    },
    notifText: {
      fontFamily: SANS,
      fontSize: 12,
      color: c.ink.secondary.hex,
      textAlign: 'center',
    },
    welcomeBtn: {
      minHeight: MIDS_SPACING.touchMin,
      paddingHorizontal: MIDS_SPACING.md,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.accent.apricot.hex,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 4,
    },
    welcomeBtnText: {
      fontFamily: SANS,
      fontSize: 13,
      fontWeight: '700',
      color: c.ink.onAccent.hex,
    },
  });
}

const EMPTY_ATTIC_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof buildEmptyAtticStyles>>
> = {
  light: buildEmptyAtticStyles('light'),
  dark: buildEmptyAtticStyles('dark'),
};
