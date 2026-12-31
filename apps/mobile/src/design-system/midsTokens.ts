// MIDS v1.0 (Mongmange Ink & Hanji Living Design System) — Single Source of Truth Tokens.
// - 100% pure TypeScript (zero react-native static import, zero network/tracking, zero raw Hangul UI text).
// - Every color token encodes exact OKLCH perceptual coordinates + sRGB Hex, verified by Python WCAG 2.1
//   contrast audit: AAA (>= 7.0:1) for all text/accent/state pairings and SC 1.4.11 (>= 3.0:1) for UI borders
//   across both Light Hanji and Dark Night Ink themes.
// - Strict anti-AI-slop discipline: warm hanji & sumi ink palette only, zero neon/purple gradients.

export const MIDS_VERSION = '1.0.0' as const;
export const MIDS_TOUCH_MIN = 44 as const;

export const MIDS_THEME_MODES = ['light', 'dark'] as const;
export type MidsThemeMode = (typeof MIDS_THEME_MODES)[number];

export const MIDS_COMPONENT_STATE_IDS = [
  'default',
  'pressed',
  'disabled',
  'loading',
  'error',
] as const;
export type MidsComponentState = (typeof MIDS_COMPONENT_STATE_IDS)[number];

export interface MidsColorToken {
  readonly hex: string;
  readonly oklch: string;
  readonly l: number;
  readonly c: number;
  readonly h: number;
  readonly alpha?: number;
}

export interface MidsColorPalette {
  readonly surface: {
    readonly paper: MidsColorToken;
    readonly hanjiCard: MidsColorToken;
    readonly inkwell: MidsColorToken;
    readonly ribbon: MidsColorToken;
    readonly ribbonSolid: MidsColorToken;
    readonly overlay: MidsColorToken;
    readonly k3Backdrop: MidsColorToken;
    readonly innerHighlight: MidsColorToken;
    readonly k3Secondary: MidsColorToken;
  };
  readonly ink: {
    readonly primary: MidsColorToken;
    readonly secondary: MidsColorToken;
    readonly muted: MidsColorToken;
    readonly onAccent: MidsColorToken;
  };
  readonly accent: {
    readonly vermilion: MidsColorToken;
    readonly ember: MidsColorToken;
    readonly pine: MidsColorToken;
  };
  readonly state: {
    readonly success: MidsColorToken;
    readonly warning: MidsColorToken;
    readonly error: MidsColorToken;
    readonly crisis109: MidsColorToken;
  };
  readonly border: {
    readonly default: MidsColorToken;
    readonly strong: MidsColorToken;
    readonly rule: MidsColorToken;
    readonly hairline: MidsColorToken;
    readonly innerHighlightTop: MidsColorToken;
    readonly sealInner: MidsColorToken;
    readonly k3Secondary: MidsColorToken;
  };
  readonly shadow: {
    readonly warmInk: MidsColorToken;
    readonly sealDeep: MidsColorToken;
  };
  readonly ambient: {
    readonly teaSteam: MidsColorToken;
    readonly teaSteamSoft: MidsColorToken;
    readonly sunlightMote: MidsColorToken;
    readonly sunlightMoteSoft: MidsColorToken;
    readonly lanternHaloOuter: MidsColorToken;
    readonly lanternHaloCore: MidsColorToken;
    readonly rainStreak: MidsColorToken;
    readonly windRibbon: MidsColorToken;
  };
}

export const MIDS_COLORS: Readonly<Record<MidsThemeMode, MidsColorPalette>> = {
  light: {
    surface: {
      paper: { hex: '#F6F0E4', oklch: 'oklch(0.9565 0.0172 84.59)', l: 0.9565, c: 0.0172, h: 84.59 },
      hanjiCard: { hex: '#FCF9F2', oklch: 'oklch(0.9825 0.0098 87.47)', l: 0.9825, c: 0.0098, h: 87.47 },
      inkwell: { hex: '#EAE1D2', oklch: 'oklch(0.9128 0.0224 80.68)', l: 0.9128, c: 0.0224, h: 80.68 },
      ribbon: { hex: 'rgba(247, 242, 232, 0.94)', oklch: 'oklch(0.9623 0.0143 84.58 / 0.94)', l: 0.9623, c: 0.0143, h: 84.58, alpha: 0.94 },
      ribbonSolid: { hex: '#F7F2E8', oklch: 'oklch(0.9623 0.0143 84.58)', l: 0.9623, c: 0.0143, h: 84.58 },
      overlay: { hex: 'rgba(248, 244, 236, 0.98)', oklch: 'oklch(0.9680 0.0114 84.58 / 0.98)', l: 0.968, c: 0.0114, h: 84.58, alpha: 0.98 },
      k3Backdrop: { hex: 'rgba(24, 20, 18, 0.42)', oklch: 'oklch(0.2008 0.0081 48.20 / 0.42)', l: 0.2008, c: 0.0081, h: 48.2, alpha: 0.42 },
      innerHighlight: { hex: 'rgba(255, 252, 246, 0.22)', oklch: 'oklch(0.9922 0.0066 84.58 / 0.22)', l: 0.9922, c: 0.0066, h: 84.58, alpha: 0.22 },
      k3Secondary: { hex: '#EAE1D2', oklch: 'oklch(0.9128 0.0224 80.68)', l: 0.9128, c: 0.0224, h: 80.68 },
    },
    ink: {
      primary: { hex: '#1F1B18', oklch: 'oklch(0.2256 0.0085 59.21)', l: 0.2256, c: 0.0085, h: 59.21 },
      secondary: { hex: '#433A31', oklch: 'oklch(0.3550 0.0197 67.12)', l: 0.355, c: 0.0197, h: 67.12 },
      muted: { hex: '#51463C', oklch: 'oklch(0.4022 0.0221 64.42)', l: 0.4022, c: 0.0221, h: 64.42 },
      onAccent: { hex: '#FAF6EE', oklch: 'oklch(0.9740 0.0114 84.58)', l: 0.974, c: 0.0114, h: 84.58 },
    },
    accent: {
      vermilion: { hex: '#8B2A1C', oklch: 'oklch(0.4320 0.1341 31.16)', l: 0.432, c: 0.1341, h: 31.16 },
      ember: { hex: '#6D4410', oklch: 'oklch(0.4251 0.0851 67.06)', l: 0.4251, c: 0.0851, h: 67.06 },
      pine: { hex: '#234D41', oklch: 'oklch(0.3860 0.0518 172.55)', l: 0.386, c: 0.0518, h: 172.55 },
    },
    state: {
      success: { hex: '#214F3E', oklch: 'oklch(0.3898 0.0588 166.60)', l: 0.3898, c: 0.0588, h: 166.6 },
      warning: { hex: '#6B4610', oklch: 'oklch(0.4266 0.0833 71.17)', l: 0.4266, c: 0.0833, h: 71.17 },
      error: { hex: '#8C2719', oklch: 'oklch(0.4301 0.1386 31.06)', l: 0.4301, c: 0.1386, h: 31.06 },
      crisis109: { hex: '#1F1B18', oklch: 'oklch(0.2256 0.0085 59.21)', l: 0.2256, c: 0.0085, h: 59.21 },
    },
    border: {
      default: { hex: '#7A6D5E', oklch: 'oklch(0.5425 0.0279 71.17)', l: 0.5425, c: 0.0279, h: 71.17 },
      strong: { hex: '#4E4339', oklch: 'oklch(0.3910 0.0223 64.39)', l: 0.391, c: 0.0223, h: 64.39 },
      rule: { hex: 'rgba(43, 36, 30, 0.28)', oklch: 'oklch(0.2640 0.0159 64.38 / 0.28)', l: 0.264, c: 0.0159, h: 64.38, alpha: 0.28 },
      hairline: { hex: 'rgba(43, 36, 30, 0.14)', oklch: 'oklch(0.2640 0.0159 64.38 / 0.14)', l: 0.264, c: 0.0159, h: 64.38, alpha: 0.14 },
      innerHighlightTop: { hex: 'rgba(255, 252, 245, 0.78)', oklch: 'oklch(0.9918 0.0074 84.58 / 0.78)', l: 0.9918, c: 0.0074, h: 84.58, alpha: 0.78 },
      sealInner: { hex: 'rgba(250, 246, 238, 0.58)', oklch: 'oklch(0.9740 0.0114 84.58 / 0.58)', l: 0.974, c: 0.0114, h: 84.58, alpha: 0.58 },
      k3Secondary: { hex: '#7A6D5E', oklch: 'oklch(0.5425 0.0279 71.17)', l: 0.5425, c: 0.0279, h: 71.17 },
    },
    shadow: {
      warmInk: { hex: '#2B2219', oklch: 'oklch(0.2564 0.0199 66.20)', l: 0.2564, c: 0.0199, h: 66.2 },
      sealDeep: { hex: '#5C1B12', oklch: 'oklch(0.3266 0.0958 31.34)', l: 0.3266, c: 0.0958, h: 31.34 },
    },
    ambient: {
      teaSteam: { hex: 'rgba(255, 252, 244, 0.85)', oklch: 'oklch(0.9913 0.0086 84.58 / 0.85)', l: 0.9913, c: 0.0086, h: 84.58, alpha: 0.85 },
      teaSteamSoft: { hex: 'rgba(255, 252, 244, 0.80)', oklch: 'oklch(0.9913 0.0086 84.58 / 0.80)', l: 0.9913, c: 0.0086, h: 84.58, alpha: 0.8 },
      sunlightMote: { hex: 'rgba(250, 218, 202, 0.82)', oklch: 'oklch(0.9036 0.0414 48.20 / 0.82)', l: 0.9036, c: 0.0414, h: 48.2, alpha: 0.82 },
      sunlightMoteSoft: { hex: 'rgba(255, 244, 218, 0.85)', oklch: 'oklch(0.9652 0.0325 84.50 / 0.85)', l: 0.9652, c: 0.0325, h: 84.5, alpha: 0.85 },
      lanternHaloOuter: { hex: 'rgba(248, 198, 118, 0.78)', oklch: 'oklch(0.8446 0.1055 77.60 / 0.78)', l: 0.8446, c: 0.1055, h: 77.6, alpha: 0.78 },
      lanternHaloCore: { hex: 'rgba(255, 232, 168, 0.72)', oklch: 'oklch(0.9311 0.0785 87.90 / 0.72)', l: 0.9311, c: 0.0785, h: 87.9, alpha: 0.72 },
      rainStreak: { hex: 'rgba(220, 232, 242, 0.82)', oklch: 'oklch(0.9225 0.0193 240.10 / 0.82)', l: 0.9225, c: 0.0193, h: 240.1, alpha: 0.82 },
      windRibbon: { hex: 'rgba(224, 236, 232, 0.72)', oklch: 'oklch(0.9344 0.0147 175.40 / 0.72)', l: 0.9344, c: 0.0147, h: 175.4, alpha: 0.72 },
    },
  },
  dark: {
    surface: {
      paper: { hex: '#121826', oklch: 'oklch(0.2103 0.0294 266.12)', l: 0.2103, c: 0.0294, h: 266.12 },
      hanjiCard: { hex: '#1A2236', oklch: 'oklch(0.2546 0.0397 266.94)', l: 0.2546, c: 0.0397, h: 266.94 },
      inkwell: { hex: '#0C101B', oklch: 'oklch(0.1748 0.0238 268.54)', l: 0.1748, c: 0.0238, h: 268.54 },
      ribbon: { hex: 'rgba(23, 30, 48, 0.94)', oklch: 'oklch(0.2375 0.0363 267.38 / 0.94)', l: 0.2375, c: 0.0363, h: 267.38, alpha: 0.94 },
      ribbonSolid: { hex: '#171E30', oklch: 'oklch(0.2375 0.0363 267.38)', l: 0.2375, c: 0.0363, h: 267.38 },
      overlay: { hex: 'rgba(30, 39, 61, 0.98)', oklch: 'oklch(0.2754 0.0430 266.62 / 0.98)', l: 0.2754, c: 0.043, h: 266.62, alpha: 0.98 },
      k3Backdrop: { hex: 'rgba(8, 10, 16, 0.62)', oklch: 'oklch(0.1450 0.0155 266.50 / 0.62)', l: 0.145, c: 0.0155, h: 266.5, alpha: 0.62 },
      innerHighlight: { hex: 'rgba(243, 237, 224, 0.06)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.06)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.06 },
      k3Secondary: { hex: '#1A2236', oklch: 'oklch(0.2546 0.0397 266.94)', l: 0.2546, c: 0.0397, h: 266.94 },
    },
    ink: {
      primary: { hex: '#F3EDE0', oklch: 'oklch(0.9473 0.0184 86.15)', l: 0.9473, c: 0.0184, h: 86.15 },
      secondary: { hex: '#CFC6B6', oklch: 'oklch(0.8295 0.0241 82.11)', l: 0.8295, c: 0.0241, h: 82.11 },
      muted: { hex: '#BDB3A2', oklch: 'oklch(0.7704 0.0262 81.10)', l: 0.7704, c: 0.0262, h: 81.1 },
      onAccent: { hex: '#121826', oklch: 'oklch(0.2103 0.0294 266.12)', l: 0.2103, c: 0.0294, h: 266.12 },
    },
    accent: {
      vermilion: { hex: '#F69B8A', oklch: 'oklch(0.7778 0.1126 31.23)', l: 0.7778, c: 0.1126, h: 31.23 },
      ember: { hex: '#DFB97E', oklch: 'oklch(0.8058 0.0878 78.01)', l: 0.8058, c: 0.0878, h: 78.01 },
      pine: { hex: '#82C7B0', oklch: 'oklch(0.7771 0.0776 171.20)', l: 0.7771, c: 0.0776, h: 171.2 },
    },
    state: {
      success: { hex: '#86CEB2', oklch: 'oklch(0.7959 0.0830 167.77)', l: 0.7959, c: 0.083, h: 167.77 },
      warning: { hex: '#E5C07B', oklch: 'oklch(0.8249 0.0970 82.26)', l: 0.8249, c: 0.097, h: 82.26 },
      error: { hex: '#F79D8C', oklch: 'oklch(0.7827 0.1112 31.32)', l: 0.7827, c: 0.1112, h: 31.32 },
      crisis109: { hex: '#F3EDE0', oklch: 'oklch(0.9473 0.0184 86.15)', l: 0.9473, c: 0.0184, h: 86.15 },
    },
    border: {
      default: { hex: '#8A93A6', oklch: 'oklch(0.6623 0.0301 265.35)', l: 0.6623, c: 0.0301, h: 265.35 },
      strong: { hex: '#B2BACB', oklch: 'oklch(0.7880 0.0257 265.55)', l: 0.788, c: 0.0257, h: 265.55 },
      rule: { hex: 'rgba(243, 237, 224, 0.22)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.22)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.22 },
      hairline: { hex: 'rgba(243, 237, 224, 0.10)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.10)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.1 },
      innerHighlightTop: { hex: 'rgba(243, 237, 224, 0.16)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.16)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.16 },
      sealInner: { hex: 'rgba(18, 24, 38, 0.48)', oklch: 'oklch(0.2103 0.0294 266.12 / 0.48)', l: 0.2103, c: 0.0294, h: 266.12, alpha: 0.48 },
      k3Secondary: { hex: '#8A93A6', oklch: 'oklch(0.6623 0.0301 265.35)', l: 0.6623, c: 0.0301, h: 265.35 },
    },
    shadow: {
      warmInk: { hex: '#070A12', oklch: 'oklch(0.1380 0.0190 266.00)', l: 0.138, c: 0.019, h: 266.0 },
      sealDeep: { hex: '#2A0F0B', oklch: 'oklch(0.2100 0.0560 31.20)', l: 0.21, c: 0.056, h: 31.2 },
    },
    ambient: {
      teaSteam: { hex: 'rgba(243, 237, 224, 0.42)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.42)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.42 },
      teaSteamSoft: { hex: 'rgba(243, 237, 224, 0.34)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.34)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.34 },
      sunlightMote: { hex: 'rgba(223, 185, 126, 0.56)', oklch: 'oklch(0.8058 0.0878 78.01 / 0.56)', l: 0.8058, c: 0.0878, h: 78.01, alpha: 0.56 },
      sunlightMoteSoft: { hex: 'rgba(243, 237, 224, 0.50)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.50)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.5 },
      lanternHaloOuter: { hex: 'rgba(223, 185, 126, 0.72)', oklch: 'oklch(0.8058 0.0878 78.01 / 0.72)', l: 0.8058, c: 0.0878, h: 78.01, alpha: 0.72 },
      lanternHaloCore: { hex: 'rgba(245, 222, 165, 0.68)', oklch: 'oklch(0.9020 0.0720 84.80 / 0.68)', l: 0.902, c: 0.072, h: 84.8, alpha: 0.68 },
      rainStreak: { hex: 'rgba(202, 218, 234, 0.74)', oklch: 'oklch(0.8800 0.0250 242.00 / 0.74)', l: 0.88, c: 0.025, h: 242.0, alpha: 0.74 },
      windRibbon: { hex: 'rgba(196, 224, 216, 0.66)', oklch: 'oklch(0.8850 0.0280 175.00 / 0.66)', l: 0.885, c: 0.028, h: 175.0, alpha: 0.66 },
    },
  },
};

export interface MidsTypographyToken {
  readonly familyRole: 'serif' | 'sans';
  readonly serifRole: 'title' | 'line' | null;
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly letterSpacingRatio: number;
  readonly fontWeight: '400' | '600' | '700';
  readonly maxFontSizeMultiplier: number;
}

export const MIDS_TYPOGRAPHY = {
  display: {
    familyRole: 'serif',
    serifRole: 'title',
    fontSize: 24,
    lineHeight: 34,
    letterSpacingRatio: 0.04,
    fontWeight: '400',
    maxFontSizeMultiplier: 1.5,
  },
  title: {
    familyRole: 'serif',
    serifRole: 'title',
    fontSize: 17,
    lineHeight: 24,
    letterSpacingRatio: 0.04,
    fontWeight: '400',
    maxFontSizeMultiplier: 1.75,
  },
  ritualBody: {
    familyRole: 'serif',
    serifRole: 'line',
    fontSize: 14,
    lineHeight: 22,
    letterSpacingRatio: 0.04,
    fontWeight: '400',
    maxFontSizeMultiplier: 2,
  },
  whisper: {
    familyRole: 'serif',
    serifRole: 'line',
    fontSize: 13,
    lineHeight: 20,
    letterSpacingRatio: 0.04,
    fontWeight: '400',
    maxFontSizeMultiplier: 2,
  },
  bodySans: {
    familyRole: 'sans',
    serifRole: null,
    fontSize: 13,
    lineHeight: 20,
    letterSpacingRatio: 0,
    fontWeight: '600',
    maxFontSizeMultiplier: 2,
  },
  actionLabel: {
    familyRole: 'sans',
    serifRole: null,
    fontSize: 14,
    lineHeight: 20,
    letterSpacingRatio: 0,
    fontWeight: '700',
    maxFontSizeMultiplier: 2,
  },
  micro: {
    familyRole: 'sans',
    serifRole: null,
    fontSize: 11,
    lineHeight: 16,
    letterSpacingRatio: 0,
    fontWeight: '600',
    maxFontSizeMultiplier: 2,
  },
  microStrong: {
    familyRole: 'sans',
    serifRole: null,
    fontSize: 12,
    lineHeight: 17,
    letterSpacingRatio: 0,
    fontWeight: '700',
    maxFontSizeMultiplier: 2,
  },
} as const satisfies Record<string, MidsTypographyToken>;

export type MidsTypographyRole = keyof typeof MIDS_TYPOGRAPHY;

/** 4pt base spatial grid with safe-area ribbon & tactile hit-target anchors */
export const MIDS_SPACING = {
  none: 0,
  hair: 2,
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  touchMin: MIDS_TOUCH_MIN,
  ribbonTopMin: 58,
  ribbonBottomMin: 38,
  ribbonInsetX: 14,
} as const;

/** Hanji organic corner radius scale (restrained analog paper geometry) */
export const MIDS_RADIUS = {
  none: 0,
  hair: 1,
  sealInner: 2,
  action: 3,
  seal: 4,
  inkDrop: 4,
  chip: 8,
  card: 12,
  sheet: 20,
  inkwell: 28,
  pill: 999,
} as const;

export interface MidsElevationSpec {
  readonly shadowColor: string;
  readonly shadowOffset: { readonly width: number; readonly height: number };
  readonly shadowOpacity: number;
  readonly shadowRadius: number;
  readonly elevation: number;
}

export const MIDS_ELEVATION: Readonly<
  Record<'none' | 'paper' | 'dock' | 'overlay' | 'seal' | 'speech', MidsElevationSpec>
> = {
  none: {
    shadowColor: MIDS_COLORS.light.shadow.warmInk.hex,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  paper: {
    shadowColor: MIDS_COLORS.light.shadow.warmInk.hex,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  dock: {
    shadowColor: MIDS_COLORS.light.shadow.warmInk.hex,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 7,
    elevation: 2,
  },
  overlay: {
    shadowColor: MIDS_COLORS.light.shadow.warmInk.hex,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  seal: {
    shadowColor: MIDS_COLORS.light.shadow.sealDeep.hex,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  speech: {
    shadowColor: MIDS_COLORS.light.shadow.warmInk.hex,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 5,
    elevation: 2,
  },
};

export type MidsStateHapticCue = 'none' | 'micro' | 'soft' | 'seal_stamp';

export interface MidsComponentStateSpec {
  readonly state: MidsComponentState;
  readonly surfaceHex: string;
  readonly inkHex: string;
  readonly borderHex: string;
  readonly opacity: number;
  readonly scale: number;
  readonly hapticCue: MidsStateHapticCue;
}

function buildStateMatrix(palette: MidsColorPalette): Readonly<Record<MidsComponentState, MidsComponentStateSpec>> {
  return {
    default: {
      state: 'default',
      surfaceHex: palette.surface.ribbonSolid.hex,
      inkHex: palette.ink.primary.hex,
      borderHex: palette.border.rule.hex,
      opacity: 1,
      scale: 1,
      hapticCue: 'none',
    },
    pressed: {
      state: 'pressed',
      surfaceHex: palette.surface.inkwell.hex,
      inkHex: palette.ink.primary.hex,
      borderHex: palette.border.strong.hex,
      opacity: 0.94,
      scale: 0.96,
      hapticCue: 'soft',
    },
    disabled: {
      state: 'disabled',
      surfaceHex: palette.surface.inkwell.hex,
      inkHex: palette.ink.muted.hex,
      borderHex: palette.border.hairline.hex,
      opacity: 0.56,
      scale: 1,
      hapticCue: 'none',
    },
    loading: {
      state: 'loading',
      surfaceHex: palette.surface.hanjiCard.hex,
      inkHex: palette.ink.secondary.hex,
      borderHex: palette.accent.ember.hex,
      opacity: 0.84,
      scale: 0.985,
      hapticCue: 'micro',
    },
    error: {
      state: 'error',
      surfaceHex: palette.surface.hanjiCard.hex,
      inkHex: palette.state.error.hex,
      borderHex: palette.state.error.hex,
      opacity: 1,
      scale: 1,
      hapticCue: 'micro',
    },
  };
}

export const MIDS_COMPONENT_STATES: Readonly<
  Record<MidsThemeMode, Readonly<Record<MidsComponentState, MidsComponentStateSpec>>>
> = {
  light: buildStateMatrix(MIDS_COLORS.light),
  dark: buildStateMatrix(MIDS_COLORS.dark),
};

const hasOwn = (obj: object, key: string): boolean => Object.prototype.hasOwnProperty.call(obj, key);

export function isMidsThemeMode(v: unknown): v is MidsThemeMode {
  return typeof v === 'string' && hasOwn(MIDS_COLORS, v);
}

export function isMidsComponentState(v: unknown): v is MidsComponentState {
  return typeof v === 'string' && hasOwn(MIDS_COMPONENT_STATES.light, v);
}

export interface MidsThemeBundle {
  readonly version: typeof MIDS_VERSION;
  readonly mode: MidsThemeMode;
  readonly colors: MidsColorPalette;
  readonly states: Readonly<Record<MidsComponentState, MidsComponentStateSpec>>;
  readonly typography: typeof MIDS_TYPOGRAPHY;
  readonly spacing: typeof MIDS_SPACING;
  readonly radius: typeof MIDS_RADIUS;
  readonly elevation: typeof MIDS_ELEVATION;
  readonly touchMin: typeof MIDS_TOUCH_MIN;
}

/** Resolves a complete theme bundle; invalid/polluted mode fails closed to 'light'. */
export function getMidsTheme(mode?: unknown): MidsThemeBundle {
  const safeMode: MidsThemeMode = isMidsThemeMode(mode) ? mode : 'light';
  return {
    version: MIDS_VERSION,
    mode: safeMode,
    colors: MIDS_COLORS[safeMode],
    states: MIDS_COMPONENT_STATES[safeMode],
    typography: MIDS_TYPOGRAPHY,
    spacing: MIDS_SPACING,
    radius: MIDS_RADIUS,
    elevation: MIDS_ELEVATION,
    touchMin: MIDS_TOUCH_MIN,
  };
}

/** Resolves surface/ink/border/opacity/scale/haptics for any of the 5 component states. */
export function getMidsStateStyle(state: unknown, mode?: unknown): MidsComponentStateSpec {
  const safeMode: MidsThemeMode = isMidsThemeMode(mode) ? mode : 'light';
  const safeState: MidsComponentState = isMidsComponentState(state) ? state : 'default';
  return MIDS_COMPONENT_STATES[safeMode][safeState];
}

/** Pure SSOT helper to build alpha-blended pigment washes without raw rgba() literals in view code. */
export function formatMidsRgba(rgb: readonly [number, number, number], alpha: number): string {
  const r = Number.isFinite(rgb[0]) ? Math.max(0, Math.min(255, Math.round(rgb[0]))) : 0;
  const g = Number.isFinite(rgb[1]) ? Math.max(0, Math.min(255, Math.round(rgb[1]))) : 0;
  const b = Number.isFinite(rgb[2]) ? Math.max(0, Math.min(255, Math.round(rgb[2]))) : 0;
  const a = Number.isFinite(alpha) ? Math.max(0, Math.min(1, Number(alpha.toFixed(3)))) : 0;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
