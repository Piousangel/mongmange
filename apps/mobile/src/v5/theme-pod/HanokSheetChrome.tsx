// M-S5 Theme Pod — 60fps Dimmed Hanji Bottom Sheet / Modal Chrome Primitive (`HanokSheetChrome`)
// - Reanimated UI-thread animation via `reanimatedSafe` (60fps on iOS/Android, zero crash in Node/Vitest)
// - Enforces SafeArea layout via `computeHanokSafeChrome` (>= 24dp bottom gesture clearance, 0px Dynamic Island/notch collision)
// - Enforces height caps (<= 48% inline / <= 90% scrollable modal) & respects Reduce Motion (0ms instant transition)
// - Cleanly separates background Hanok diorama chrome when a modal sheet is open

import React, { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { V5_SHEET_CHROME_COPY } from '../../i18n/v5Phase5Copy';
import {
  ReanimatedView,
  safeCancelAnimation,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { useSafeInsetsSafe } from '../components/safeAreaSafe';
import {
  HANOK_BORDERS,
  HANOK_CRAFT_COLORS,
  HANOK_RADII,
  HANOK_SHEET_MOTION,
  HANOK_SPACING,
  HANOK_TOUCH_TARGETS,
  HANOK_WARM_SHADOWS,
  computeHanokSafeChrome,
  type HanokPlatform,
  type HanokSafeChromeLayout,
  type HanokSafeInsetsInput,
  type HanokSheetMode,
} from './hanokCraftTokens';

export interface HanokSheetMotionPlan {
  readonly reducedMotion: boolean;
  readonly openDurationMs: number;
  readonly closeDurationMs: number;
  readonly backdropFadeMs: number;
  readonly translateHiddenY: number;
  readonly useSlideTransition: boolean;
}

/** Pure motion contract resolver: returns 0ms instant opacity-only transition when Reduce Motion is active. */
export function resolveHanokSheetMotion(reducedMotion: boolean): HanokSheetMotionPlan {
  if (reducedMotion) {
    return {
      reducedMotion: true,
      openDurationMs: HANOK_SHEET_MOTION.reducedMotionDurationMs,
      closeDurationMs: HANOK_SHEET_MOTION.reducedMotionDurationMs,
      backdropFadeMs: HANOK_SHEET_MOTION.reducedMotionDurationMs,
      translateHiddenY: 0,
      useSlideTransition: false,
    };
  }
  return {
    reducedMotion: false,
    openDurationMs: HANOK_SHEET_MOTION.openDurationMs,
    closeDurationMs: HANOK_SHEET_MOTION.closeDurationMs,
    backdropFadeMs: HANOK_SHEET_MOTION.backdropFadeMs,
    translateHiddenY: 28,
    useSlideTransition: true,
  };
}

export interface HanokChromeSeparationState {
  readonly sheetVisible: boolean;
  readonly mode: HanokSheetMode;
  readonly hideBackgroundFloatingChrome: boolean;
  readonly dimBackgroundDiorama: boolean;
  readonly backgroundPointerEvents: 'none' | 'auto';
  readonly backgroundAccessibilityHidden: boolean;
  readonly backdropColor: string;
}

/**
 * Pure helper for parent screens (e.g., HanokEstateScreen) to cleanly separate background
 * diorama HUD chrome whenever a modal HanokSheetChrome is open.
 */
export function resolveChromeSeparationState(
  visible: boolean,
  mode: HanokSheetMode = 'modal',
  nightMode = false,
): HanokChromeSeparationState {
  const isModalOpen = visible && mode === 'modal';
  return {
    sheetVisible: visible,
    mode,
    hideBackgroundFloatingChrome: isModalOpen,
    dimBackgroundDiorama: isModalOpen,
    backgroundPointerEvents: isModalOpen ? 'none' : 'auto',
    backgroundAccessibilityHidden: isModalOpen,
    backdropColor: isModalOpen
      ? nightMode
        ? HANOK_CRAFT_COLORS.dimBackdropNight
        : HANOK_CRAFT_COLORS.dimBackdropLight
      : 'transparent',
  };
}

function resolvePlatform(): HanokPlatform {
  const os = Platform?.OS;
  if (os === 'ios' || os === 'android') return os;
  return 'web';
}

function useSafeReduceMotion(override?: boolean): boolean {
  const [osReduceMotion, setOsReduceMotion] = useState(false);

  useEffect(() => {
    if (override !== undefined) return;
    let active = true;
    try {
      const check: Promise<boolean> | undefined = AccessibilityInfo?.isReduceMotionEnabled?.();
      if (typeof check?.then === 'function') {
        void check.then((enabled: boolean) => {
          if (active) setOsReduceMotion(Boolean(enabled));
        });
      }
      const sub = AccessibilityInfo?.addEventListener?.('reduceMotionChanged', (enabled: boolean) => {
        if (active) setOsReduceMotion(Boolean(enabled));
      });
      return () => {
        active = false;
        sub?.remove?.();
      };
    } catch {
      return () => {
        active = false;
      };
    }
  }, [override]);

  return override ?? osReduceMotion;
}

export interface HanokSheetChromeProps {
  readonly visible: boolean;
  readonly titleKo: string;
  readonly subtitleKo?: string;
  readonly onClose?: () => void;
  readonly mode?: HanokSheetMode;
  readonly scrollable?: boolean;
  readonly nightMode?: boolean;
  readonly backdropClosable?: boolean;
  readonly reduceMotion?: boolean;
  readonly showHandle?: boolean;
  readonly closeLabelKo?: string;
  readonly headerRight?: ReactNode;
  readonly footer?: ReactNode;
  readonly children?: ReactNode;
  readonly contentContainerStyle?: StyleProp<ViewStyle>;
  readonly testID?: string;
  /** Optional deterministic overrides for unit tests or preview harnesses */
  readonly platformOverride?: HanokPlatform;
  readonly insetsOverride?: HanokSafeInsetsInput;
  readonly viewportOverride?: { readonly width: number; readonly height: number; readonly fontScale?: number };
  readonly hasDynamicIsland?: boolean;
  readonly onChromeLayout?: (layout: HanokSafeChromeLayout) => void;
}

export function HanokSheetChrome({
  visible,
  titleKo,
  subtitleKo,
  onClose,
  mode = 'modal',
  scrollable = true,
  nightMode = false,
  backdropClosable = true,
  reduceMotion: reduceMotionProp,
  showHandle = true,
  closeLabelKo = '닫기',
  headerRight,
  footer,
  children,
  contentContainerStyle,
  testID = 'hanok-sheet-chrome',
  platformOverride,
  insetsOverride,
  viewportOverride,
  hasDynamicIsland,
  onChromeLayout,
}: HanokSheetChromeProps) {
  const windowDims = useWindowDimensions();
  const safeInsets = useSafeInsetsSafe();
  const isReducedMotion = useSafeReduceMotion(reduceMotionProp);
  const motionPlan = useMemo(() => resolveHanokSheetMotion(isReducedMotion), [isReducedMotion]);

  const effectivePlatform = platformOverride ?? resolvePlatform();
  const effectiveInsets = insetsOverride ?? safeInsets;
  const effectiveWidth = viewportOverride?.width ?? windowDims.width;
  const effectiveHeight = viewportOverride?.height ?? windowDims.height;
  const effectiveFontScale = viewportOverride?.fontScale ?? windowDims.fontScale ?? 1;

  const chrome = useMemo(
    () =>
      computeHanokSafeChrome({
        platform: effectivePlatform,
        viewportWidth: effectiveWidth,
        viewportHeight: effectiveHeight,
        insets: effectiveInsets,
        fontScale: effectiveFontScale,
        sheetMode: mode,
        hasDynamicIsland:
          hasDynamicIsland ??
          (effectivePlatform === 'ios' && effectiveInsets.top >= 54),
      }),
    [
      effectivePlatform,
      effectiveWidth,
      effectiveHeight,
      effectiveInsets,
      effectiveFontScale,
      mode,
      hasDynamicIsland,
    ],
  );

  useEffect(() => {
    onChromeLayout?.(chrome);
  }, [chrome, onChromeLayout]);

  const separation = useMemo(
    () => resolveChromeSeparationState(visible, mode, nightMode),
    [visible, mode, nightMode],
  );

  const progress = useSafeSharedValue<number>(visible ? 1 : 0);

  useEffect(() => {
    const target = visible ? 1 : 0;
    const duration = visible ? motionPlan.openDurationMs : motionPlan.closeDurationMs;
    if (duration === 0) {
      progress.value = target;
    } else {
      progress.value = safeWithTiming(target, { duration });
    }
    return () => {
      safeCancelAnimation(progress);
    };
  }, [visible, motionPlan, progress]);

  const backdropAnimatedStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: progress.value,
    };
  });

  const sheetAnimatedStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: progress.value,
      transform: [
        {
          translateY: motionPlan.useSlideTransition
            ? (1 - progress.value) * motionPlan.translateHiddenY
            : 0,
        },
      ],
    };
  });

  if (!visible) {
    return null;
  }

  const sheetContainerStyle: ViewStyle = {
    maxHeight: chrome.activeSheetMaxHeight,
    paddingBottom: scrollable ? 0 : chrome.sheetBottomPadding,
  };

  const scrollPaddingStyle: ViewStyle = {
    paddingHorizontal: chrome.horizontalPadding,
    paddingBottom: chrome.sheetBottomPadding,
  };

  const bodyNode = scrollable ? (
    <ScrollView
      testID={`${testID}-scroll`}
      bounces={false}
      showsVerticalScrollIndicator={true}
      keyboardShouldPersistTaps="handled"
      style={styles.scrollArea}
      contentContainerStyle={[scrollPaddingStyle, contentContainerStyle]}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      testID={`${testID}-body`}
      style={[
        styles.staticBody,
        { paddingHorizontal: chrome.horizontalPadding },
        contentContainerStyle,
      ]}
    >
      {children}
    </View>
  );

  const sheetCard = (
    <ReanimatedView
      testID={`${testID}-card`}
      accessibilityViewIsModal={mode === 'modal'}
      importantForAccessibility={mode === 'modal' ? 'yes' : 'auto'}
      style={[
        styles.sheetCard,
        mode === 'inline' ? styles.inlineCard : styles.modalCard,
        sheetContainerStyle,
        sheetAnimatedStyle,
      ]}
    >
      {showHandle ? (
        <View style={styles.handleWrap} accessible={false}>
          <View testID={`${testID}-handle`} style={styles.handlePill} />
        </View>
      ) : null}

      <View
        testID={`${testID}-header`}
        style={[styles.headerRow, { paddingHorizontal: chrome.horizontalPadding }]}
      >
        <View style={styles.titleBlock}>
          <Text
            testID={`${testID}-title`}
            accessibilityRole="header"
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="hangul-word"
            style={styles.titleText}
          >
            {titleKo}
          </Text>
          {subtitleKo ? (
            <Text
              testID={`${testID}-subtitle`}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
              style={styles.subtitleText}
            >
              {subtitleKo}
            </Text>
          ) : null}
        </View>

        <View style={styles.headerActions}>
          {headerRight}
          {onClose ? (
            <Pressable
              testID={`${testID}-close`}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={closeLabelKo}
              hitSlop={HANOK_TOUCH_TARGETS.hitSlopDefault}
              style={[
                styles.closeButton,
                {
                  minWidth: chrome.minTouchTargetDp,
                  minHeight: chrome.minTouchTargetDp,
                },
              ]}
            >
              <Text style={styles.closeButtonText}>{closeLabelKo}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.headerDivider} />

      {bodyNode}

      {footer ? (
        <View
          testID={`${testID}-footer`}
          style={[
            styles.footerRow,
            {
              paddingHorizontal: chrome.horizontalPadding,
              paddingBottom: chrome.sheetBottomPadding,
            },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </ReanimatedView>
  );

  if (mode === 'inline') {
    return (
      <View testID={testID} style={styles.inlineHost} pointerEvents="box-none">
        {sheetCard}
      </View>
    );
  }

  return (
    <View testID={testID} style={styles.modalHost} pointerEvents="box-none">
      <ReanimatedView
        testID={`${testID}-backdrop`}
        style={[
          styles.backdropLayer,
          { backgroundColor: separation.backdropColor },
          backdropAnimatedStyle,
        ]}
      >
        <Pressable
          testID={`${testID}-backdrop-press`}
          accessibilityRole="button"
          accessibilityLabel={V5_SHEET_CHROME_COPY.backdropCloseA11y}
          disabled={!backdropClosable || !onClose}
          onPress={backdropClosable ? onClose : undefined}
          style={styles.backdropPressFill}
        />
      </ReanimatedView>

      <View
        style={[
          styles.modalSheetSlot,
          { paddingTop: chrome.topBarOffset },
        ]}
        pointerEvents="box-none"
      >
        {sheetCard}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalHost: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
    zIndex: 50,
  },
  backdropLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  backdropPressFill: {
    flex: 1,
  },
  modalSheetSlot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  inlineHost: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: HANOK_CRAFT_COLORS.hanjiCard,
    borderTopLeftRadius: HANOK_RADII.sheetTop,
    borderTopRightRadius: HANOK_RADII.sheetTop,
    borderTopWidth: HANOK_BORDERS.cardWidth,
    borderLeftWidth: HANOK_BORDERS.hairlineWidth,
    borderRightWidth: HANOK_BORDERS.hairlineWidth,
    borderColor: HANOK_BORDERS.hairlineColor,
    overflow: 'hidden',
    ...HANOK_WARM_SHADOWS.sheet,
  },
  modalCard: {
    width: '100%',
  },
  inlineCard: {
    width: '100%',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: HANOK_SPACING.sm,
    paddingBottom: HANOK_SPACING.xs,
  },
  handlePill: {
    width: HANOK_TOUCH_TARGETS.sheetHandleWidthDp,
    height: HANOK_TOUCH_TARGETS.sheetHandleHeightDp,
    borderRadius: HANOK_RADII.handle,
    backgroundColor: HANOK_CRAFT_COLORS.sheetHandle,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: HANOK_SPACING.md,
    paddingTop: HANOK_SPACING.xs,
    paddingBottom: HANOK_SPACING.md,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  titleText: {
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24,
    color: HANOK_CRAFT_COLORS.inkPrimary,
  },
  subtitleText: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: HANOK_CRAFT_COLORS.inkSecondary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: HANOK_SPACING.sm,
  },
  closeButton: {
    paddingHorizontal: HANOK_SPACING.md,
    borderRadius: HANOK_RADII.pill,
    backgroundColor: HANOK_CRAFT_COLORS.hanjiPaper,
    borderWidth: HANOK_BORDERS.hairlineWidth,
    borderColor: HANOK_BORDERS.hairlineColor,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: HANOK_CRAFT_COLORS.inkPrimary,
  },
  headerDivider: {
    height: HANOK_BORDERS.hairlineWidth,
    backgroundColor: HANOK_BORDERS.hairlineColor,
    marginBottom: HANOK_SPACING.sm,
  },
  scrollArea: {
    flexGrow: 0,
  },
  staticBody: {
    paddingTop: HANOK_SPACING.xs,
  },
  footerRow: {
    paddingTop: HANOK_SPACING.md,
    borderTopWidth: HANOK_BORDERS.hairlineWidth,
    borderTopColor: HANOK_BORDERS.hairlineColor,
    backgroundColor: HANOK_CRAFT_COLORS.hanjiCard,
  },
});
