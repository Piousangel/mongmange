// MIDS v1.2 (Mongmange Ink & Hanji Living Design System) — Single Source of Truth Tokens.
// - 100% pure TypeScript (zero react-native static import, zero network/tracking, zero raw Hangul UI text).
// - Every color token encodes exact Python sRGB->OKLCH perceptual coordinates + sRGB Hex, verified by
//   WCAG 2.1 contrast audit: AAA (>= 7.0:1) for all text/accent/state/stone pairings across paper, hanjiCard,
//   inkwell, and alpha-composited ribbon/input/overlay + innerHighlight, plus SC 1.4.11 (>= 3.0:1) for borders.
// - Strict anti-AI-slop discipline: warm hanji & sumi ink palette only, zero neon/purple gradients.

export const MIDS_VERSION = '1.2.0' as const;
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

export const MIDS_STONE_IDS = ['ochre', 'celadon', 'vermilion', 'indigo', 'silver'] as const;
export type MidsStoneId = (typeof MIDS_STONE_IDS)[number];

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
    readonly nightScrim: MidsColorToken;
    readonly nightStatusBarScrim: MidsColorToken;
    readonly nightLabelPlate: MidsColorToken;
    readonly sealStamp: MidsColorToken;
  };
  readonly ink: {
    readonly primary: MidsColorToken;
    readonly secondary: MidsColorToken;
    readonly muted: MidsColorToken;
    readonly onAccent: MidsColorToken;
    readonly onSealStamp: MidsColorToken;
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
    readonly sunlightVeil: MidsColorToken;
    readonly lanternHaloOuter: MidsColorToken;
    readonly lanternHaloCore: MidsColorToken;
    readonly rainStreak: MidsColorToken;
    readonly rainStreakRich: MidsColorToken;
    readonly rainVeil: MidsColorToken;
    readonly snowVeil: MidsColorToken;
    readonly snowFlake: MidsColorToken;
    readonly snowFlakeSoft: MidsColorToken;
    readonly mistVeil: MidsColorToken;
    readonly mistBand: MidsColorToken;
    readonly breezeVeil: MidsColorToken;
    readonly windRibbon: MidsColorToken;
    readonly windStreakRich: MidsColorToken;
    readonly bambooLeaf: MidsColorToken;
    readonly petWarmthFill: MidsColorToken;
    readonly petWarmthBorder: MidsColorToken;
    readonly teaWarmthHalo: MidsColorToken;
    readonly recoilInkWisp: MidsColorToken;
    readonly recoilInkWispSoft: MidsColorToken;
    readonly bojagiClothFill: MidsColorToken;
    readonly bojagiClothBorder: MidsColorToken;
    readonly sealBleedWash: MidsColorToken;
    readonly scrollRollerWood: MidsColorToken;
    readonly scrollRollerCap: MidsColorToken;
    readonly mongCheekBlush: MidsColorToken;
    readonly scrollRippleWash: MidsColorToken;
    readonly scrollStageAura: MidsColorToken;
  };
}

export const MIDS_COLORS: Readonly<Record<MidsThemeMode, MidsColorPalette>> = {
  light: {
    surface: {
      paper: { hex: '#F6F0E4', oklch: 'oklch(0.9565 0.0172 84.59)', l: 0.9565, c: 0.0172, h: 84.59 },
      hanjiCard: { hex: '#FCF9F2', oklch: 'oklch(0.9825 0.0098 87.47)', l: 0.9825, c: 0.0098, h: 87.47 },
      inkwell: { hex: '#EFE7D9', oklch: 'oklch(0.9305 0.0206 81.78)', l: 0.9305, c: 0.0206, h: 81.78 },
      ribbon: { hex: 'rgba(247, 242, 232, 0.94)', oklch: 'oklch(0.9623 0.0143 84.58 / 0.94)', l: 0.9623, c: 0.0143, h: 84.58, alpha: 0.94 },
      ribbonSolid: { hex: '#F7F2E8', oklch: 'oklch(0.9623 0.0143 84.58)', l: 0.9623, c: 0.0143, h: 84.58 },
      overlay: { hex: 'rgba(248, 244, 236, 0.98)', oklch: 'oklch(0.9680 0.0114 84.58 / 0.98)', l: 0.968, c: 0.0114, h: 84.58, alpha: 0.98 },
      k3Backdrop: { hex: 'rgba(24, 20, 18, 0.42)', oklch: 'oklch(0.1953 0.0077 48.31 / 0.42)', l: 0.1953, c: 0.0077, h: 48.31, alpha: 0.42 },
      innerHighlight: { hex: 'rgba(255, 252, 246, 0.22)', oklch: 'oklch(0.9917 0.0085 84.57 / 0.22)', l: 0.9917, c: 0.0085, h: 84.57, alpha: 0.22 },
      k3Secondary: { hex: '#EFE7D9', oklch: 'oklch(0.9305 0.0206 81.78)', l: 0.9305, c: 0.0206, h: 81.78 },
      nightScrim: { hex: 'rgba(24, 20, 18, 0.0)', oklch: 'oklch(0.1953 0.0077 48.31 / 0.0)', l: 0.1953, c: 0.0077, h: 48.31, alpha: 0.0 },
      nightStatusBarScrim: { hex: 'rgba(246, 240, 228, 0.0)', oklch: 'oklch(0.9565 0.0172 84.59 / 0.0)', l: 0.9565, c: 0.0172, h: 84.59, alpha: 0.0 },
      nightLabelPlate: { hex: 'rgba(247, 242, 232, 0.84)', oklch: 'oklch(0.9623 0.0143 84.58 / 0.84)', l: 0.9623, c: 0.0143, h: 84.58, alpha: 0.84 },
      sealStamp: { hex: '#852618', oklch: 'oklch(0.4160 0.1321 31.34)', l: 0.416, c: 0.1321, h: 31.34 },
    },
    ink: {
      primary: { hex: '#1F1B18', oklch: 'oklch(0.2256 0.0085 59.21)', l: 0.2256, c: 0.0085, h: 59.21 },
      secondary: { hex: '#433A31', oklch: 'oklch(0.3550 0.0197 67.12)', l: 0.355, c: 0.0197, h: 67.12 },
      muted: { hex: '#51463C', oklch: 'oklch(0.4022 0.0221 64.42)', l: 0.4022, c: 0.0221, h: 64.42 },
      onAccent: { hex: '#FAF6EE', oklch: 'oklch(0.9740 0.0114 84.58)', l: 0.974, c: 0.0114, h: 84.58 },
      onSealStamp: { hex: '#FAF6EE', oklch: 'oklch(0.9740 0.0114 84.58)', l: 0.974, c: 0.0114, h: 84.58 },
    },
    accent: {
      vermilion: { hex: '#852618', oklch: 'oklch(0.4160 0.1321 31.34)', l: 0.416, c: 0.1321, h: 31.34 },
      ember: { hex: '#663F0E', oklch: 'oklch(0.4049 0.0814 66.72)', l: 0.4049, c: 0.0814, h: 66.72 },
      pine: { hex: '#234D41', oklch: 'oklch(0.3860 0.0518 172.55)', l: 0.386, c: 0.0518, h: 172.55 },
    },
    state: {
      success: { hex: '#214F3E', oklch: 'oklch(0.3898 0.0588 166.60)', l: 0.3898, c: 0.0588, h: 166.6 },
      warning: { hex: '#64400E', oklch: 'oklch(0.4043 0.0796 69.70)', l: 0.4043, c: 0.0796, h: 69.7 },
      error: { hex: '#852417', oklch: 'oklch(0.4137 0.1341 30.91)', l: 0.4137, c: 0.1341, h: 30.91 },
      crisis109: { hex: '#1F1B18', oklch: 'oklch(0.2256 0.0085 59.21)', l: 0.2256, c: 0.0085, h: 59.21 },
    },
    border: {
      default: { hex: '#7A6D5E', oklch: 'oklch(0.5425 0.0279 71.17)', l: 0.5425, c: 0.0279, h: 71.17 },
      strong: { hex: '#4E4339', oklch: 'oklch(0.3910 0.0223 64.39)', l: 0.391, c: 0.0223, h: 64.39 },
      rule: { hex: 'rgba(43, 36, 30, 0.28)', oklch: 'oklch(0.2662 0.0152 62.71 / 0.28)', l: 0.2662, c: 0.0152, h: 62.71, alpha: 0.28 },
      hairline: { hex: 'rgba(43, 36, 30, 0.14)', oklch: 'oklch(0.2662 0.0152 62.71 / 0.14)', l: 0.2662, c: 0.0152, h: 62.71, alpha: 0.14 },
      innerHighlightTop: { hex: 'rgba(255, 252, 245, 0.78)', oklch: 'oklch(0.9914 0.0098 87.47 / 0.78)', l: 0.9914, c: 0.0098, h: 87.47, alpha: 0.78 },
      sealInner: { hex: 'rgba(250, 246, 238, 0.58)', oklch: 'oklch(0.9740 0.0114 84.58 / 0.58)', l: 0.974, c: 0.0114, h: 84.58, alpha: 0.58 },
      k3Secondary: { hex: '#7A6D5E', oklch: 'oklch(0.5425 0.0279 71.17)', l: 0.5425, c: 0.0279, h: 71.17 },
    },
    shadow: {
      warmInk: { hex: '#2B2219', oklch: 'oklch(0.2595 0.0211 66.67)', l: 0.2595, c: 0.0211, h: 66.67 },
      sealDeep: { hex: '#5C1B12', oklch: 'oklch(0.3254 0.0970 30.78)', l: 0.3254, c: 0.097, h: 30.78 },
    },
    ambient: {
      teaSteam: { hex: 'rgba(255, 252, 244, 0.85)', oklch: 'oklch(0.9912 0.0110 89.72 / 0.85)', l: 0.9912, c: 0.011, h: 89.72, alpha: 0.85 },
      teaSteamSoft: { hex: 'rgba(255, 252, 244, 0.80)', oklch: 'oklch(0.9912 0.0110 89.72 / 0.80)', l: 0.9912, c: 0.011, h: 89.72, alpha: 0.8 },
      sunlightMote: { hex: 'rgba(250, 218, 202, 0.82)', oklch: 'oklch(0.9108 0.0418 48.24 / 0.82)', l: 0.9108, c: 0.0418, h: 48.24, alpha: 0.82 },
      sunlightMoteSoft: { hex: 'rgba(255, 244, 218, 0.85)', oklch: 'oklch(0.9690 0.0360 87.79 / 0.85)', l: 0.969, c: 0.036, h: 87.79, alpha: 0.85 },
      sunlightVeil: { hex: 'rgba(246, 214, 152, 0.20)', oklch: 'oklch(0.8888 0.0866 83.50 / 0.20)', l: 0.8888, c: 0.0866, h: 83.5, alpha: 0.2 },
      lanternHaloOuter: { hex: 'rgba(248, 198, 118, 0.78)', oklch: 'oklch(0.8543 0.1135 78.08 / 0.78)', l: 0.8543, c: 0.1135, h: 78.08, alpha: 0.78 },
      lanternHaloCore: { hex: 'rgba(255, 232, 168, 0.72)', oklch: 'oklch(0.9349 0.0849 90.59 / 0.72)', l: 0.9349, c: 0.0849, h: 90.59, alpha: 0.72 },
      rainStreak: { hex: 'rgba(220, 232, 242, 0.82)', oklch: 'oklch(0.9249 0.0187 242.98 / 0.82)', l: 0.9249, c: 0.0187, h: 242.98, alpha: 0.82 },
      rainStreakRich: { hex: 'rgba(72, 102, 128, 0.78)', oklch: 'oklch(0.4975 0.0546 245.36 / 0.78)', l: 0.4975, c: 0.0546, h: 245.36, alpha: 0.78 },
      rainVeil: { hex: 'rgba(52, 74, 96, 0.14)', oklch: 'oklch(0.4005 0.0463 249.05 / 0.14)', l: 0.4005, c: 0.0463, h: 249.05, alpha: 0.14 },
      snowVeil: { hex: 'rgba(236, 232, 224, 0.24)', oklch: 'oklch(0.9319 0.0115 84.58 / 0.24)', l: 0.9319, c: 0.0115, h: 84.58, alpha: 0.24 },
      snowFlake: { hex: 'rgba(255, 253, 248, 0.92)', oklch: 'oklch(0.9942 0.0069 88.64 / 0.92)', l: 0.9942, c: 0.0069, h: 88.64, alpha: 0.92 },
      snowFlakeSoft: { hex: 'rgba(247, 243, 234, 0.84)', oklch: 'oklch(0.9648 0.0127 86.83 / 0.84)', l: 0.9648, c: 0.0127, h: 86.83, alpha: 0.84 },
      mistVeil: { hex: 'rgba(238, 234, 226, 0.28)', oklch: 'oklch(0.9379 0.0115 84.58 / 0.28)', l: 0.9379, c: 0.0115, h: 84.58, alpha: 0.28 },
      mistBand: { hex: 'rgba(250, 246, 238, 0.62)', oklch: 'oklch(0.9740 0.0114 84.58 / 0.62)', l: 0.974, c: 0.0114, h: 84.58, alpha: 0.62 },
      breezeVeil: { hex: 'rgba(218, 230, 222, 0.16)', oklch: 'oklch(0.9136 0.0167 156.89 / 0.16)', l: 0.9136, c: 0.0167, h: 156.89, alpha: 0.16 },
      windRibbon: { hex: 'rgba(224, 236, 232, 0.72)', oklch: 'oklch(0.9329 0.0138 174.15 / 0.72)', l: 0.9329, c: 0.0138, h: 174.15, alpha: 0.72 },
      windStreakRich: { hex: 'rgba(76, 108, 96, 0.56)', oklch: 'oklch(0.5027 0.0418 169.39 / 0.56)', l: 0.5027, c: 0.0418, h: 169.39, alpha: 0.56 },
      bambooLeaf: { hex: 'rgba(62, 102, 84, 0.74)', oklch: 'oklch(0.4748 0.0542 164.10 / 0.74)', l: 0.4748, c: 0.0542, h: 164.1, alpha: 0.74 },
      petWarmthFill: { hex: 'rgba(244, 214, 166, 0.52)', oklch: 'oklch(0.8896 0.0707 79.29 / 0.52)', l: 0.8896, c: 0.0707, h: 79.29, alpha: 0.52 },
      petWarmthBorder: { hex: 'rgba(232, 185, 120, 0.45)', oklch: 'oklch(0.8137 0.0987 74.66 / 0.45)', l: 0.8137, c: 0.0987, h: 74.66, alpha: 0.45 },
      teaWarmthHalo: { hex: 'rgba(240, 216, 178, 0.44)', oklch: 'oklch(0.8925 0.0566 79.23 / 0.44)', l: 0.8925, c: 0.0566, h: 79.23, alpha: 0.44 },
      recoilInkWisp: { hex: 'rgba(43, 36, 30, 0.24)', oklch: 'oklch(0.2662 0.0152 62.71 / 0.24)', l: 0.2662, c: 0.0152, h: 62.71, alpha: 0.24 },
      recoilInkWispSoft: { hex: 'rgba(43, 36, 30, 0.22)', oklch: 'oklch(0.2662 0.0152 62.71 / 0.22)', l: 0.2662, c: 0.0152, h: 62.71, alpha: 0.22 },
      bojagiClothFill: { hex: 'rgba(182, 134, 96, 0.34)', oklch: 'oklch(0.6581 0.0790 59.20 / 0.34)', l: 0.6581, c: 0.079, h: 59.2, alpha: 0.34 },
      bojagiClothBorder: { hex: 'rgba(133, 38, 24, 0.28)', oklch: 'oklch(0.4160 0.1321 31.34 / 0.28)', l: 0.416, c: 0.1321, h: 31.34, alpha: 0.28 },
      sealBleedWash: { hex: 'rgba(133, 38, 24, 0.14)', oklch: 'oklch(0.4160 0.1321 31.34 / 0.14)', l: 0.416, c: 0.1321, h: 31.34, alpha: 0.14 },
      scrollRollerWood: { hex: '#6B4A2E', oklch: 'oklch(0.4387 0.0613 60.52)', l: 0.4387, c: 0.0613, h: 60.52 },
      scrollRollerCap: { hex: '#9E7340', oklch: 'oklch(0.5880 0.0868 69.45)', l: 0.588, c: 0.0868, h: 69.45 },
      mongCheekBlush: { hex: '#C96D57', oklch: 'oklch(0.6348 0.1217 34.48)', l: 0.6348, c: 0.1217, h: 34.48 },
      scrollRippleWash: { hex: 'rgba(214, 154, 74, 0.14)', oklch: 'oklch(0.7290 0.1201 71.69 / 0.14)', l: 0.729, c: 0.1201, h: 71.69, alpha: 0.14 },
      scrollStageAura: { hex: 'rgba(232, 185, 120, 0.18)', oklch: 'oklch(0.8137 0.0987 74.66 / 0.18)', l: 0.8137, c: 0.0987, h: 74.66, alpha: 0.18 },
    },
  },
  dark: {
    surface: {
      paper: { hex: '#121826', oklch: 'oklch(0.2103 0.0294 266.12)', l: 0.2103, c: 0.0294, h: 266.12 },
      hanjiCard: { hex: '#1A2236', oklch: 'oklch(0.2546 0.0397 266.94)', l: 0.2546, c: 0.0397, h: 266.94 },
      inkwell: { hex: '#0C101B', oklch: 'oklch(0.1748 0.0238 268.54)', l: 0.1748, c: 0.0238, h: 268.54 },
      ribbon: { hex: 'rgba(20, 26, 42, 0.94)', oklch: 'oklch(0.2202 0.0328 267.94 / 0.94)', l: 0.2202, c: 0.0328, h: 267.94, alpha: 0.94 },
      ribbonSolid: { hex: '#151C2D', oklch: 'oklch(0.2285 0.0348 266.57)', l: 0.2285, c: 0.0348, h: 266.57 },
      overlay: { hex: 'rgba(22, 29, 46, 0.98)', oklch: 'oklch(0.2327 0.0347 266.61 / 0.98)', l: 0.2327, c: 0.0347, h: 266.61, alpha: 0.98 },
      k3Backdrop: { hex: 'rgba(8, 10, 16, 0.62)', oklch: 'oklch(0.1455 0.0136 269.43 / 0.62)', l: 0.1455, c: 0.0136, h: 269.43, alpha: 0.62 },
      innerHighlight: { hex: 'rgba(243, 237, 224, 0.06)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.06)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.06 },
      k3Secondary: { hex: '#1A2236', oklch: 'oklch(0.2546 0.0397 266.94)', l: 0.2546, c: 0.0397, h: 266.94 },
      nightScrim: { hex: 'rgba(12, 17, 29, 0.44)', oklch: 'oklch(0.1790 0.0261 266.47 / 0.44)', l: 0.179, c: 0.0261, h: 266.47, alpha: 0.44 },
      nightStatusBarScrim: { hex: 'rgba(12, 17, 29, 0.88)', oklch: 'oklch(0.1790 0.0261 266.47 / 0.88)', l: 0.179, c: 0.0261, h: 266.47, alpha: 0.88 },
      nightLabelPlate: { hex: 'rgba(16, 22, 36, 0.88)', oklch: 'oklch(0.2016 0.0297 266.03 / 0.88)', l: 0.2016, c: 0.0297, h: 266.03, alpha: 0.88 },
      sealStamp: { hex: '#94281A', oklch: 'oklch(0.4458 0.1461 30.79)', l: 0.4458, c: 0.1461, h: 30.79 },
    },
    ink: {
      primary: { hex: '#F3EDE0', oklch: 'oklch(0.9473 0.0184 86.15)', l: 0.9473, c: 0.0184, h: 86.15 },
      secondary: { hex: '#D6CEBE', oklch: 'oklch(0.8535 0.0235 84.59)', l: 0.8535, c: 0.0235, h: 84.59 },
      muted: { hex: '#CAC1B0', oklch: 'oklch(0.8136 0.0254 83.41)', l: 0.8136, c: 0.0254, h: 83.41 },
      onAccent: { hex: '#121826', oklch: 'oklch(0.2103 0.0294 266.12)', l: 0.2103, c: 0.0294, h: 266.12 },
      onSealStamp: { hex: '#FAF6EE', oklch: 'oklch(0.9740 0.0114 84.58)', l: 0.974, c: 0.0114, h: 84.58 },
    },
    accent: {
      vermilion: { hex: '#FAA99A', oklch: 'oklch(0.8098 0.0988 30.90)', l: 0.8098, c: 0.0988, h: 30.9 },
      ember: { hex: '#E3BF85', oklch: 'oklch(0.8227 0.0854 79.05)', l: 0.8227, c: 0.0854, h: 79.05 },
      pine: { hex: '#8CD1BA', oklch: 'oklch(0.8082 0.0772 171.38)', l: 0.8082, c: 0.0772, h: 171.38 },
    },
    state: {
      success: { hex: '#8FD6BC', oklch: 'oklch(0.8217 0.0805 169.32)', l: 0.8217, c: 0.0805, h: 169.32 },
      warning: { hex: '#E8C482', oklch: 'oklch(0.8368 0.0933 82.00)', l: 0.8368, c: 0.0933, h: 82.0 },
      error: { hex: '#FBAC9C', oklch: 'oklch(0.8165 0.0965 31.88)', l: 0.8165, c: 0.0965, h: 31.88 },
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
      warmInk: { hex: '#070A12', oklch: 'oklch(0.1456 0.0183 266.78)', l: 0.1456, c: 0.0183, h: 266.78 },
      sealDeep: { hex: '#2A0F0B', oklch: 'oklch(0.2099 0.0461 30.08)', l: 0.2099, c: 0.0461, h: 30.08 },
    },
    ambient: {
      teaSteam: { hex: 'rgba(243, 237, 224, 0.42)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.42)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.42 },
      teaSteamSoft: { hex: 'rgba(243, 237, 224, 0.34)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.34)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.34 },
      sunlightMote: { hex: 'rgba(227, 191, 133, 0.56)', oklch: 'oklch(0.8227 0.0854 79.05 / 0.56)', l: 0.8227, c: 0.0854, h: 79.05, alpha: 0.56 },
      sunlightMoteSoft: { hex: 'rgba(243, 237, 224, 0.50)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.50)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.5 },
      sunlightVeil: { hex: 'rgba(227, 191, 133, 0.14)', oklch: 'oklch(0.8227 0.0854 79.05 / 0.14)', l: 0.8227, c: 0.0854, h: 79.05, alpha: 0.14 },
      lanternHaloOuter: { hex: 'rgba(227, 191, 133, 0.72)', oklch: 'oklch(0.8227 0.0854 79.05 / 0.72)', l: 0.8227, c: 0.0854, h: 79.05, alpha: 0.72 },
      lanternHaloCore: { hex: 'rgba(245, 222, 165, 0.68)', oklch: 'oklch(0.9060 0.0774 88.59 / 0.68)', l: 0.906, c: 0.0774, h: 88.59, alpha: 0.68 },
      rainStreak: { hex: 'rgba(202, 218, 234, 0.74)', oklch: 'oklch(0.8812 0.0281 248.15 / 0.74)', l: 0.8812, c: 0.0281, h: 248.15, alpha: 0.74 },
      rainStreakRich: { hex: 'rgba(188, 210, 232, 0.72)', oklch: 'oklch(0.8543 0.0388 248.28 / 0.72)', l: 0.8543, c: 0.0388, h: 248.28, alpha: 0.72 },
      rainVeil: { hex: 'rgba(18, 28, 44, 0.24)', oklch: 'oklch(0.2254 0.0346 259.53 / 0.24)', l: 0.2254, c: 0.0346, h: 259.53, alpha: 0.24 },
      snowVeil: { hex: 'rgba(184, 202, 226, 0.18)', oklch: 'oklch(0.8330 0.0390 255.63 / 0.18)', l: 0.833, c: 0.039, h: 255.63, alpha: 0.18 },
      snowFlake: { hex: 'rgba(243, 240, 232, 0.86)', oklch: 'oklch(0.9553 0.0111 89.72 / 0.86)', l: 0.9553, c: 0.0111, h: 89.72, alpha: 0.86 },
      snowFlakeSoft: { hex: 'rgba(218, 226, 238, 0.76)', oklch: 'oklch(0.9103 0.0185 258.35 / 0.76)', l: 0.9103, c: 0.0185, h: 258.35, alpha: 0.76 },
      mistVeil: { hex: 'rgba(176, 190, 212, 0.20)', oklch: 'oklch(0.7978 0.0348 259.41 / 0.20)', l: 0.7978, c: 0.0348, h: 259.41, alpha: 0.2 },
      mistBand: { hex: 'rgba(214, 222, 234, 0.36)', oklch: 'oklch(0.8981 0.0186 258.36 / 0.36)', l: 0.8981, c: 0.0186, h: 258.36, alpha: 0.36 },
      breezeVeil: { hex: 'rgba(148, 192, 178, 0.14)', oklch: 'oklch(0.7722 0.0508 173.43 / 0.14)', l: 0.7722, c: 0.0508, h: 173.43, alpha: 0.14 },
      windRibbon: { hex: 'rgba(196, 224, 216, 0.66)', oklch: 'oklch(0.8839 0.0316 176.49 / 0.66)', l: 0.8839, c: 0.0316, h: 176.49, alpha: 0.66 },
      windStreakRich: { hex: 'rgba(176, 212, 198, 0.58)', oklch: 'oklch(0.8399 0.0428 169.71 / 0.58)', l: 0.8399, c: 0.0428, h: 169.71, alpha: 0.58 },
      bambooLeaf: { hex: 'rgba(146, 204, 182, 0.74)', oklch: 'oklch(0.7991 0.0676 169.08 / 0.74)', l: 0.7991, c: 0.0676, h: 169.08, alpha: 0.74 },
      petWarmthFill: { hex: 'rgba(227, 191, 133, 0.36)', oklch: 'oklch(0.8227 0.0854 79.05 / 0.36)', l: 0.8227, c: 0.0854, h: 79.05, alpha: 0.36 },
      petWarmthBorder: { hex: 'rgba(227, 191, 133, 0.32)', oklch: 'oklch(0.8227 0.0854 79.05 / 0.32)', l: 0.8227, c: 0.0854, h: 79.05, alpha: 0.32 },
      teaWarmthHalo: { hex: 'rgba(243, 237, 224, 0.10)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.10)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.1 },
      recoilInkWisp: { hex: 'rgba(243, 237, 224, 0.26)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.26)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.26 },
      recoilInkWispSoft: { hex: 'rgba(243, 237, 224, 0.22)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.22)', l: 0.9473, c: 0.0184, h: 86.15, alpha: 0.22 },
      bojagiClothFill: { hex: 'rgba(227, 191, 133, 0.28)', oklch: 'oklch(0.8227 0.0854 79.05 / 0.28)', l: 0.8227, c: 0.0854, h: 79.05, alpha: 0.28 },
      bojagiClothBorder: { hex: 'rgba(250, 169, 154, 0.30)', oklch: 'oklch(0.8098 0.0988 30.90 / 0.30)', l: 0.8098, c: 0.0988, h: 30.9, alpha: 0.3 },
      sealBleedWash: { hex: 'rgba(250, 169, 154, 0.16)', oklch: 'oklch(0.8098 0.0988 30.90 / 0.16)', l: 0.8098, c: 0.0988, h: 30.9, alpha: 0.16 },
      scrollRollerWood: { hex: '#82603E', oklch: 'oklch(0.5160 0.0658 65.49)', l: 0.516, c: 0.0658, h: 65.49 },
      scrollRollerCap: { hex: '#B88E56', oklch: 'oklch(0.6744 0.0893 73.29)', l: 0.6744, c: 0.0893, h: 73.29 },
      mongCheekBlush: { hex: '#E08974', oklch: 'oklch(0.7165 0.1116 34.37)', l: 0.7165, c: 0.1116, h: 34.37 },
      scrollRippleWash: { hex: 'rgba(227, 191, 133, 0.18)', oklch: 'oklch(0.8227 0.0854 79.05 / 0.18)', l: 0.8227, c: 0.0854, h: 79.05, alpha: 0.18 },
      scrollStageAura: { hex: 'rgba(227, 191, 133, 0.16)', oklch: 'oklch(0.8227 0.0854 79.05 / 0.16)', l: 0.8227, c: 0.0854, h: 79.05, alpha: 0.16 },
    },
  },
};

/** Theme-aware 5 natural pigment stone inks, all verified AAA (>= 7.48:1 Light, >= 7.65:1 Dark). */
export const MIDS_STONE_INKS: Readonly<
  Record<MidsThemeMode, Readonly<Record<MidsStoneId, MidsColorToken>>>
> = {
  light: {
    ochre: { hex: '#663F0E', oklch: 'oklch(0.4049 0.0814 66.72)', l: 0.4049, c: 0.0814, h: 66.72 },
    celadon: { hex: '#214D40', oklch: 'oklch(0.3847 0.0541 171.57)', l: 0.3847, c: 0.0541, h: 171.57 },
    vermilion: { hex: '#852618', oklch: 'oklch(0.4160 0.1321 31.34)', l: 0.416, c: 0.1321, h: 31.34 },
    indigo: { hex: '#22344F', oklch: 'oklch(0.3231 0.0539 258.28)', l: 0.3231, c: 0.0539, h: 258.28 },
    silver: { hex: '#47433E', oklch: 'oklch(0.3852 0.0099 73.60)', l: 0.3852, c: 0.0099, h: 73.6 },
  },
  dark: {
    ochre: { hex: '#E5C28A', oklch: 'oklch(0.8314 0.0827 78.97)', l: 0.8314, c: 0.0827, h: 78.97 },
    celadon: { hex: '#90D4BE', oklch: 'oklch(0.8183 0.0756 172.10)', l: 0.8183, c: 0.0756, h: 172.1 },
    vermilion: { hex: '#FAA99A', oklch: 'oklch(0.8098 0.0988 30.90)', l: 0.8098, c: 0.0988, h: 30.9 },
    indigo: { hex: '#AFC9F7', oklch: 'oklch(0.8324 0.0708 261.76)', l: 0.8324, c: 0.0708, h: 261.76 },
    silver: { hex: '#D2CCC1', oklch: 'oklch(0.8470 0.0164 82.79)', l: 0.847, c: 0.0164, h: 82.79 },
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

export type MidsElevationMap = Readonly<
  Record<'none' | 'paper' | 'dock' | 'overlay' | 'seal' | 'speech', MidsElevationSpec>
>;

function buildElevationMap(palette: MidsColorPalette): MidsElevationMap {
  return {
    none: {
      shadowColor: palette.shadow.warmInk.hex,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
    paper: {
      shadowColor: palette.shadow.warmInk.hex,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
    dock: {
      shadowColor: palette.shadow.warmInk.hex,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.09,
      shadowRadius: 7,
      elevation: 2,
    },
    overlay: {
      shadowColor: palette.shadow.warmInk.hex,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 10,
      elevation: 4,
    },
    seal: {
      shadowColor: palette.shadow.sealDeep.hex,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 3,
    },
    speech: {
      shadowColor: palette.shadow.warmInk.hex,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.07,
      shadowRadius: 5,
      elevation: 2,
    },
  };
}

export const MIDS_ELEVATION_BY_THEME: Readonly<Record<MidsThemeMode, MidsElevationMap>> = {
  light: buildElevationMap(MIDS_COLORS.light),
  dark: buildElevationMap(MIDS_COLORS.dark),
};

export const MIDS_ELEVATION: MidsElevationMap = MIDS_ELEVATION_BY_THEME.light;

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

export function isMidsStoneId(v: unknown): v is MidsStoneId {
  return typeof v === 'string' && hasOwn(MIDS_STONE_INKS.light, v);
}

export interface MidsThemeBundle {
  readonly version: typeof MIDS_VERSION;
  readonly mode: MidsThemeMode;
  readonly colors: MidsColorPalette;
  readonly stones: Readonly<Record<MidsStoneId, MidsColorToken>>;
  readonly states: Readonly<Record<MidsComponentState, MidsComponentStateSpec>>;
  readonly typography: typeof MIDS_TYPOGRAPHY;
  readonly spacing: typeof MIDS_SPACING;
  readonly radius: typeof MIDS_RADIUS;
  readonly elevation: MidsElevationMap;
  readonly touchMin: typeof MIDS_TOUCH_MIN;
}

/** Resolves a complete theme bundle; invalid/polluted mode fails closed to 'light'. */
export function getMidsTheme(mode?: unknown): MidsThemeBundle {
  const safeMode: MidsThemeMode = isMidsThemeMode(mode) ? mode : 'light';
  return {
    version: MIDS_VERSION,
    mode: safeMode,
    colors: MIDS_COLORS[safeMode],
    stones: MIDS_STONE_INKS[safeMode],
    states: MIDS_COMPONENT_STATES[safeMode],
    typography: MIDS_TYPOGRAPHY,
    spacing: MIDS_SPACING,
    radius: MIDS_RADIUS,
    elevation: MIDS_ELEVATION_BY_THEME[safeMode],
    touchMin: MIDS_TOUCH_MIN,
  };
}

/** Resolves theme-aware AAA pigment stone ink token; invalid inputs fail closed to celadon/light. */
export function getMidsStoneInk(stoneId: unknown, mode?: unknown): MidsColorToken {
  const safeMode: MidsThemeMode = isMidsThemeMode(mode) ? mode : 'light';
  const safeStone: MidsStoneId = isMidsStoneId(stoneId) ? stoneId : 'celadon';
  return MIDS_STONE_INKS[safeMode][safeStone];
}

/** Resolves surface/ink/border/opacity/scale/haptics for any of the 5 component states. */
export function getMidsStateStyle(state: unknown, mode?: unknown): MidsComponentStateSpec {
  const safeMode: MidsThemeMode = isMidsThemeMode(mode) ? mode : 'light';
  const safeState: MidsComponentState = isMidsComponentState(state) ? state : 'default';
  return MIDS_COMPONENT_STATES[safeMode][safeState];
}

/** Pure SSOT helper to build alpha-blended pigment washes safely against null/undefined/NaN/Infinity. */
export function formatMidsRgba(rgb: readonly [number, number, number] | null | undefined, alpha: unknown): string {
  const isTupleLike = Array.isArray(rgb) || (rgb !== null && typeof rgb === 'object');
  const rawR = isTupleLike ? (rgb as readonly unknown[])[0] : 0;
  const rawG = isTupleLike ? (rgb as readonly unknown[])[1] : 0;
  const rawB = isTupleLike ? (rgb as readonly unknown[])[2] : 0;
  const r = typeof rawR === 'number' && Number.isFinite(rawR) ? Math.max(0, Math.min(255, Math.round(rawR))) : 0;
  const g = typeof rawG === 'number' && Number.isFinite(rawG) ? Math.max(0, Math.min(255, Math.round(rawG))) : 0;
  const b = typeof rawB === 'number' && Number.isFinite(rawB) ? Math.max(0, Math.min(255, Math.round(rawB))) : 0;
  const a = typeof alpha === 'number' && Number.isFinite(alpha) ? Math.max(0, Math.min(1, Number(alpha.toFixed(3)))) : 0;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
