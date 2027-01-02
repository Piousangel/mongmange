// M-S5 Theme Pod — Hanok UI Craft Tokens, WCAG AA/AAA Contrast Table & SafeArea Layout Calculator
// - Pod-bus unified Hanok palette (hanokWoodDeep, hanjiPaper, hanjiCard, inkPrimary, inkSecondary, lanternGold, persimmonWarm, pineAccent)
// - Guarantees 44dp+ touch targets, warm wood shadows, ink hairline borders, and 0px collision with iOS Dynamic Island (59dp) & Galaxy S25 gesture bar (34dp / >=24dp)
// - Guarantees sheet height caps: <= 48% viewport for inline panels, <= 90% viewport for scrollable dimmed modals

export type HanokPlatform = 'ios' | 'android' | 'web';
export type HanokSheetMode = 'inline' | 'modal';
export type WcagGrade = 'AAA' | 'AA' | 'AA_LARGE' | 'FAIL';

/** Unified Hanok craft color tokens (aligned 1:1 with mongmang-v5-pod-bus.md) */
export const HANOK_CRAFT_COLORS = {
  // Core Pod-Bus Canonical Tokens
  hanokWoodDeep: '#4D372A',
  hanjiPaper: '#F6F0E4',
  hanjiCard: '#FBF7EE',
  inkPrimary: '#2E221B',
  inkSecondary: '#5F4B3E',
  lanternGold: '#E8B86D',
  persimmonWarm: '#C86D4B',
  pineAccent: '#4A6741',

  // Hanji Elevated & Tinted Surfaces
  hanjiElevated: '#FFFDF8',
  hanjiSubtle: '#EFE6D5',
  pineSurface: '#E9EFE6',
  goldSurface: '#FAF0DC',
  persimmonSurface: '#F9EAE3',
  persimmonDeep: '#9E4B2D',

  // Ink & Disabled Readability Tokens (WCAG AA/AAA verified)
  inkMuted: '#6B5648',
  inkOnWood: '#FBF7EE',
  inkOnPine: '#FBF7EE',
  disabledBg: '#E7DFD2',
  disabledInk: '#5E4A3D',

  // Ink Borders & Dimmed Backdrops
  inkBorderHairline: 'rgba(77, 55, 42, 0.16)',
  inkBorderStrong: 'rgba(46, 34, 27, 0.28)',
  sheetHandle: 'rgba(77, 55, 42, 0.28)',
  dimBackdropLight: 'rgba(46, 34, 27, 0.42)',
  dimBackdropNight: 'rgba(20, 14, 10, 0.62)',
} as const;

export type HanokCraftColorKey = keyof typeof HANOK_CRAFT_COLORS;

/** Hanok ink-line border craft metrics */
export const HANOK_BORDERS = {
  hairlineWidth: 1,
  cardWidth: 1.25,
  focusRingWidth: 2,
  hairlineColor: HANOK_CRAFT_COLORS.inkBorderHairline,
  strongColor: HANOK_CRAFT_COLORS.inkBorderStrong,
  woodFrameColor: HANOK_CRAFT_COLORS.hanokWoodDeep,
} as const;

/** Warm wood-tinted elevation shadows (never harsh pure-black drop shadows) */
export interface HanokShadowToken {
  readonly shadowColor: string;
  readonly shadowOffset: { readonly width: number; readonly height: number };
  readonly shadowOpacity: number;
  readonly shadowRadius: number;
  readonly elevation: number;
}

export const HANOK_WARM_SHADOWS: Readonly<Record<'card' | 'sheet' | 'floatingPill', HanokShadowToken>> = {
  card: {
    shadowColor: HANOK_CRAFT_COLORS.hanokWoodDeep,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  sheet: {
    shadowColor: HANOK_CRAFT_COLORS.inkPrimary,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 10,
  },
  floatingPill: {
    shadowColor: HANOK_CRAFT_COLORS.hanokWoodDeep,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
} as const;

/** Corner radii & spacing scale */
export const HANOK_RADII = {
  badge: 10,
  button: 14,
  card: 18,
  sheetTop: 26,
  pill: 999,
  handle: 999,
} as const;

export const HANOK_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

/** 44dp+ accessible touch target guarantees (Apple HIG & Material 3 compliant) */
export const HANOK_TOUCH_TARGETS = {
  minTapDp: 44,
  recommendedTapDp: 48,
  pillHeightDp: 44,
  closeButtonDp: 44,
  sheetHandleHeightDp: 5,
  sheetHandleWidthDp: 40,
  hitSlopDefault: { top: 8, bottom: 8, left: 8, right: 8 },
} as const;

/** 60fps Hanok sheet motion timings (0ms instant fallback when Reduce Motion is enabled) */
export const HANOK_SHEET_MOTION = {
  openDurationMs: 280,
  closeDurationMs: 220,
  backdropFadeMs: 200,
  reducedMotionDurationMs: 0,
  backdropOpacityDay: 0.42,
  backdropOpacityNight: 0.62,
} as const;

/** SafeArea & Sheet Height Guardrail Constants */
export const HANOK_SAFE_LIMITS = {
  iosDynamicIslandTopDp: 59,
  iosHomeIndicatorBottomDp: 34,
  galaxyS25TopDp: 34,
  minGestureBarMarginDp: 24,
  topChromeGapDp: 8,
  modalTopBreathingGapDp: 12,
  inlineSheetMaxRatio: 0.48,
  modalSheetMaxRatio: 0.9,
} as const;

/** Reference device presets for deterministic QA & responsive preview */
export interface HanokDeviceSafePreset {
  readonly id: 'ios_dynamic_island' | 'ios_notch' | 'galaxy_s25_gesture' | 'android_three_button';
  readonly labelKo: string;
  readonly platform: HanokPlatform;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly insets: {
    readonly top: number;
    readonly bottom: number;
    readonly left: number;
    readonly right: number;
  };
  readonly hasDynamicIsland: boolean;
}

export const HANOK_DEVICE_SAFE_PRESETS: Readonly<Record<HanokDeviceSafePreset['id'], HanokDeviceSafePreset>> = {
  ios_dynamic_island: {
    id: 'ios_dynamic_island',
    labelKo: '아이폰 다이나믹 아일랜드',
    platform: 'ios',
    viewportWidth: 393,
    viewportHeight: 852,
    insets: { top: 59, bottom: 34, left: 0, right: 0 },
    hasDynamicIsland: true,
  },
  ios_notch: {
    id: 'ios_notch',
    labelKo: '아이폰 노치 화면',
    platform: 'ios',
    viewportWidth: 390,
    viewportHeight: 844,
    insets: { top: 47, bottom: 34, left: 0, right: 0 },
    hasDynamicIsland: false,
  },
  galaxy_s25_gesture: {
    id: 'galaxy_s25_gesture',
    labelKo: '갤럭시 S25 제스처 바',
    platform: 'android',
    viewportWidth: 360,
    viewportHeight: 780,
    insets: { top: 34, bottom: 24, left: 0, right: 0 },
    hasDynamicIsland: false,
  },
  android_three_button: {
    id: 'android_three_button',
    labelKo: '안드로이드 하단 버튼 바',
    platform: 'android',
    viewportWidth: 360,
    viewportHeight: 780,
    insets: { top: 32, bottom: 48, left: 0, right: 0 },
    hasDynamicIsland: false,
  },
} as const;

// ---------------------------------------------------------------------------
// WCAG 2.1 Contrast Utilities & Verified Hanok Contrast Table
// ---------------------------------------------------------------------------

function normalizeHex(hex: string): string {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    return clean
      .split('')
      .map((c) => `${c}${c}`)
      .join('');
  }
  return clean;
}

/** Computes WCAG 2.1 relative luminance for a 6-digit hex color (#RRGGBB). */
export function computeRelativeLuminance(hex: string): number {
  const clean = normalizeHex(hex);
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid hex color for luminance calculation: ${hex}`);
  }
  const linearize = (channelHex: string): number => {
    const srgb = parseInt(channelHex, 16) / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  const r = linearize(clean.slice(0, 2));
  const g = linearize(clean.slice(2, 4));
  const b = linearize(clean.slice(4, 6));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Computes WCAG 2.1 contrast ratio (1.00 .. 21.00) rounded to 2 decimal places. */
export function computeContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = computeRelativeLuminance(foregroundHex);
  const l2 = computeRelativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

/** Evaluates WCAG grade for normal body text (AAA >= 7.0, AA >= 4.5, AA_LARGE >= 3.0). */
export function evaluateWcagGrade(ratio: number): WcagGrade {
  if (ratio >= 7.0) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3.0) return 'AA_LARGE';
  return 'FAIL';
}

export interface HanokContrastPairSpec {
  readonly id: string;
  readonly usageKo: string;
  readonly foregroundKey: HanokCraftColorKey;
  readonly backgroundKey: HanokCraftColorKey;
  readonly foregroundHex: string;
  readonly backgroundHex: string;
  readonly ratio: number;
  readonly grade: WcagGrade;
  readonly requiredMinRatio: number;
}

function makeContrastEntry(
  id: string,
  usageKo: string,
  foregroundKey: HanokCraftColorKey,
  backgroundKey: HanokCraftColorKey,
  requiredMinRatio: number,
): HanokContrastPairSpec {
  const foregroundHex = HANOK_CRAFT_COLORS[foregroundKey];
  const backgroundHex = HANOK_CRAFT_COLORS[backgroundKey];
  const ratio = computeContrastRatio(foregroundHex, backgroundHex);
  return {
    id,
    usageKo,
    foregroundKey,
    backgroundKey,
    foregroundHex,
    backgroundHex,
    ratio,
    grade: evaluateWcagGrade(ratio),
    requiredMinRatio,
  };
}

/** Verified WCAG AA/AAA contrast specification table for all Hanok UI text & control pairings */
export const HANOK_WCAG_CONTRAST_TABLE: readonly HanokContrastPairSpec[] = [
  makeContrastEntry('primary_on_card', '한지 카드 본문 글씨', 'inkPrimary', 'hanjiCard', 7.0),
  makeContrastEntry('primary_on_paper', '한지 바탕 본문 글씨', 'inkPrimary', 'hanjiPaper', 7.0),
  makeContrastEntry('secondary_on_card', '한지 카드 보조 설명', 'inkSecondary', 'hanjiCard', 7.0),
  makeContrastEntry('secondary_on_paper', '한지 바탕 보조 설명', 'inkSecondary', 'hanjiPaper', 7.0),
  makeContrastEntry('card_on_wood', '목재 주조색 위 밝은 글씨', 'hanjiCard', 'hanokWoodDeep', 7.0),
  makeContrastEntry('card_on_pine', '솔잎 강조 버튼 글씨', 'hanjiCard', 'pineAccent', 4.5),
  makeContrastEntry('primary_on_gold', '등불 금빛 배지 글씨', 'inkPrimary', 'lanternGold', 7.0),
  makeContrastEntry('primary_on_persimmon_surface', '곶감 틴트 안내 카드 글씨', 'inkPrimary', 'persimmonSurface', 7.0),
  makeContrastEntry('card_on_persimmon_deep', '짙은 감빛 강조 버튼 글씨', 'hanjiCard', 'persimmonDeep', 4.5),
  makeContrastEntry('primary_on_persimmon_large', '감빛 대형 제목 및 아이콘', 'inkPrimary', 'persimmonWarm', 3.0),
  makeContrastEntry('muted_on_card', '한지 카드 날짜 및 부가 안내', 'inkMuted', 'hanjiCard', 4.5),
  makeContrastEntry('disabled_control', '잠김 및 비활성 버튼 글씨', 'disabledInk', 'disabledBg', 4.5),
] as const;

// ---------------------------------------------------------------------------
// SafeArea Layout Calculator (`computeHanokSafeChrome`)
// ---------------------------------------------------------------------------

export interface HanokSafeInsetsInput {
  readonly top: number;
  readonly bottom: number;
  readonly left?: number;
  readonly right?: number;
}

export interface HanokSafeChromeInput {
  readonly platform: HanokPlatform;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly insets: HanokSafeInsetsInput;
  readonly fontScale?: number;
  readonly sheetMode?: HanokSheetMode;
  readonly hasDynamicIsland?: boolean;
}

export interface HanokSafeChromeLayout {
  readonly platform: HanokPlatform;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly effectiveTopInset: number;
  readonly effectiveBottomInset: number;
  readonly topBarOffset: number;
  readonly topCollisionPx: number;
  readonly bottomGestureClearance: number;
  readonly sheetBottomPadding: number;
  readonly bottomCollisionPx: number;
  readonly horizontalPadding: number;
  readonly usableViewportHeight: number;
  readonly inlineSheetMaxHeight: number;
  readonly modalSheetMaxHeight: number;
  readonly activeSheetMaxHeight: number;
  readonly inlineSheetHeightRatio: number;
  readonly modalSheetHeightRatio: number;
  readonly minTouchTargetDp: number;
  readonly dioramaClearRatioWhenInlineOpen: number;
}

function sanitizeNonNegative(value: number | undefined, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, value);
}

/**
 * Computes SafeArea chrome geometry for iOS Dynamic Island (59dp), iOS notch (47dp),
 * Android Galaxy S25 punch-hole + gesture bar (34dp / >=24dp), and web viewports.
 *
 * Guarantees:
 * 1. Top notch / Dynamic Island collision is strictly 0px (`topBarOffset >= effectiveTopInset + 8`).
 * 2. Bottom gesture bar collision is strictly 0px (`sheetBottomPadding >= max(insets.bottom, 24)`).
 * 3. Inline sheet height is strictly <= 48% of viewport height.
 * 4. Scrollable modal sheet height is strictly <= 90% of viewport height AND never clips into top safe area.
 * 5. Touch target minimum is always >= 44dp.
 */
export function computeHanokSafeChrome(input: HanokSafeChromeInput): HanokSafeChromeLayout {
  const viewportWidth = Math.max(320, sanitizeNonNegative(input.viewportWidth, 360));
  const viewportHeight = Math.max(480, sanitizeNonNegative(input.viewportHeight, 780));
  const rawTop = sanitizeNonNegative(input.insets.top, 0);
  const rawBottom = sanitizeNonNegative(input.insets.bottom, 0);
  const rawLeft = sanitizeNonNegative(input.insets.left, 0);
  const rawRight = sanitizeNonNegative(input.insets.right, 0);
  const fontScale = Math.max(0.85, Math.min(2.5, sanitizeNonNegative(input.fontScale, 1) || 1));

  // Enforce Dynamic Island 59dp floor when flagged on iOS, and safe punch-hole floor on Android
  const effectiveTopInset =
    input.platform === 'ios' && input.hasDynamicIsland
      ? Math.max(rawTop, HANOK_SAFE_LIMITS.iosDynamicIslandTopDp)
      : rawTop;

  const effectiveBottomInset = rawBottom;

  // Top chrome sits cleanly below notch / Dynamic Island / status bar (0px overlap)
  const topBarOffset = Math.ceil(effectiveTopInset + HANOK_SAFE_LIMITS.topChromeGapDp);
  const topCollisionPx = Math.max(0, effectiveTopInset - topBarOffset);

  // Bottom gesture bar clearance strictly >= 24dp and >= reported bottom inset (0px overlap)
  const bottomGestureClearance = Math.ceil(
    Math.max(effectiveBottomInset, HANOK_SAFE_LIMITS.minGestureBarMarginDp),
  );
  const sheetBottomPadding = Math.ceil(
    Math.max(bottomGestureClearance, effectiveBottomInset + HANOK_SPACING.sm),
  );
  const bottomCollisionPx = Math.max(0, effectiveBottomInset - sheetBottomPadding);

  const horizontalPadding = Math.ceil(Math.max(HANOK_SPACING.lg, Math.max(rawLeft, rawRight) + HANOK_SPACING.lg));
  const usableViewportHeight = Math.max(200, viewportHeight - effectiveTopInset - bottomGestureClearance);

  // Inline sheet strictly <= 48% of viewport height
  const rawInlineMax = Math.floor(viewportHeight * HANOK_SAFE_LIMITS.inlineSheetMaxRatio);
  const inlineSheetMaxHeight = Math.max(160, Math.min(rawInlineMax, usableViewportHeight));

  // Scrollable modal sheet strictly <= 90% of viewport height AND strictly below top safe area + breathing gap
  const rawModalMax = Math.floor(viewportHeight * HANOK_SAFE_LIMITS.modalSheetMaxRatio);
  const topSafeModalCap = Math.floor(
    viewportHeight - effectiveTopInset - HANOK_SAFE_LIMITS.modalTopBreathingGapDp,
  );
  const modalSheetMaxHeight = Math.max(240, Math.min(rawModalMax, topSafeModalCap));

  const sheetMode: HanokSheetMode = input.sheetMode ?? 'modal';
  const activeSheetMaxHeight = sheetMode === 'inline' ? inlineSheetMaxHeight : modalSheetMaxHeight;

  const inlineSheetHeightRatio = Math.round((inlineSheetMaxHeight / viewportHeight) * 10000) / 10000;
  const modalSheetHeightRatio = Math.round((modalSheetMaxHeight / viewportHeight) * 10000) / 10000;
  const dioramaClearRatioWhenInlineOpen =
    Math.round(((viewportHeight - inlineSheetMaxHeight) / viewportHeight) * 10000) / 10000;

  const minTouchTargetDp = Math.max(
    HANOK_TOUCH_TARGETS.minTapDp,
    Math.round(HANOK_TOUCH_TARGETS.minTapDp * Math.min(fontScale, 1.25)),
  );

  return {
    platform: input.platform,
    viewportWidth,
    viewportHeight,
    effectiveTopInset,
    effectiveBottomInset,
    topBarOffset,
    topCollisionPx,
    bottomGestureClearance,
    sheetBottomPadding,
    bottomCollisionPx,
    horizontalPadding,
    usableViewportHeight,
    inlineSheetMaxHeight,
    modalSheetMaxHeight,
    activeSheetMaxHeight,
    inlineSheetHeightRatio,
    modalSheetHeightRatio,
    minTouchTargetDp,
    dioramaClearRatioWhenInlineOpen,
  };
}
