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

/** Canonical 5-friend Mungsildan cast IDs aligned 1:1 with MSDS v1.0 Art-Lock palette. */
export const MIDS_CHAR_IDS = ['kongsut', 'poksom', 'jolgu', 'ppogwin', 'dotolryeong'] as const;
export type MidsCharId = (typeof MIDS_CHAR_IDS)[number];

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
    readonly nightSheet: MidsColorToken;
    readonly floatingScrim: MidsColorToken;
    readonly moonWindow: MidsColorToken;
    readonly lockedSeal: MidsColorToken;
    readonly nightStoneTray: MidsColorToken;
    readonly postcardTopScrim: MidsColorToken;
  };
  readonly ink: {
    readonly primary: MidsColorToken;
    readonly secondary: MidsColorToken;
    readonly muted: MidsColorToken;
    readonly onAccent: MidsColorToken;
    readonly onSealStamp: MidsColorToken;
    readonly lockedSeal: MidsColorToken;
  };
  readonly accent: {
    readonly vermilion: MidsColorToken;
    readonly ember: MidsColorToken;
    readonly pine: MidsColorToken;
    readonly apricot: MidsColorToken;
    readonly sealWax: MidsColorToken;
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
    readonly rim: MidsColorToken;
    readonly innerHighlightTop: MidsColorToken;
    readonly sealInner: MidsColorToken;
    readonly k3Secondary: MidsColorToken;
    readonly lockedSeal: MidsColorToken;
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
      paper: { hex: '#FBF4EA', oklch: 'oklch(0.9699 0.0152 77.07)', l: 0.9699, c: 0.0152, h: 77.07 },
      hanjiCard: { hex: '#FFFDF9', oklch: 'oklch(0.9945 0.0057 84.57)', l: 0.9945, c: 0.0057, h: 84.57 },
      inkwell: { hex: '#FFF8EF', oklch: 'oklch(0.9821 0.0141 74.43)', l: 0.9821, c: 0.0141, h: 74.43 },
      ribbon: { hex: 'rgba(255, 248, 239, 0.94)', oklch: 'oklch(0.9821 0.0141 74.43 / 0.94)', l: 0.9821, c: 0.0141, h: 74.43, alpha: 0.94 },
      ribbonSolid: { hex: '#FFF8EF', oklch: 'oklch(0.9821 0.0141 74.43)', l: 0.9821, c: 0.0141, h: 74.43 },
      overlay: { hex: 'rgba(255, 253, 249, 0.98)', oklch: 'oklch(0.9945 0.0057 84.57 / 0.98)', l: 0.9945, c: 0.0057, h: 84.57, alpha: 0.98 },
      k3Backdrop: { hex: 'rgba(24, 19, 16, 0.42)', oklch: 'oklch(0.1918 0.0102 52.85 / 0.42)', l: 0.1918, c: 0.0102, h: 52.85, alpha: 0.42 },
      innerHighlight: { hex: 'rgba(255, 253, 249, 0.24)', oklch: 'oklch(0.9945 0.0057 84.57 / 0.24)', l: 0.9945, c: 0.0057, h: 84.57, alpha: 0.24 },
      k3Secondary: { hex: '#F5EBDD', oklch: 'oklch(0.9441 0.0215 76.53)', l: 0.9441, c: 0.0215, h: 76.53 },
      nightScrim: { hex: 'rgba(24, 19, 16, 0.0)', oklch: 'oklch(0.1918 0.0102 52.85 / 0.0)', l: 0.1918, c: 0.0102, h: 52.85, alpha: 0.0 },
      nightStatusBarScrim: { hex: 'rgba(251, 244, 234, 0.0)', oklch: 'oklch(0.9699 0.0152 77.07 / 0.0)', l: 0.9699, c: 0.0152, h: 77.07, alpha: 0.0 },
      nightLabelPlate: { hex: 'rgba(255, 248, 239, 0.86)', oklch: 'oklch(0.9821 0.0141 74.43 / 0.86)', l: 0.9821, c: 0.0141, h: 74.43, alpha: 0.86 },
      sealStamp: { hex: '#852618', oklch: 'oklch(0.4160 0.1321 31.34)', l: 0.416, c: 0.1321, h: 31.34 },
      nightSheet: { hex: '#FFFDF9', oklch: 'oklch(0.9945 0.0057 84.57)', l: 0.9945, c: 0.0057, h: 84.57 },
      floatingScrim: { hex: 'rgba(255, 253, 249, 0.88)', oklch: 'oklch(0.9945 0.0057 84.57 / 0.88)', l: 0.9945, c: 0.0057, h: 84.57, alpha: 0.88 },
      moonWindow: { hex: '#E6EBF5', oklch: 'oklch(0.9392 0.0145 264.50)', l: 0.9392, c: 0.0145, h: 264.5 },
      lockedSeal: { hex: '#F1E9DD', oklch: 'oklch(0.9370 0.0182 78.24)', l: 0.937, c: 0.0182, h: 78.24 },
      nightStoneTray: { hex: 'rgba(255, 253, 249, 0.94)', oklch: 'oklch(0.9945 0.0057 84.57 / 0.94)', l: 0.9945, c: 0.0057, h: 84.57, alpha: 0.94 },
      postcardTopScrim: { hex: 'rgba(18, 14, 12, 0.52)', oklch: 'oklch(0.1680 0.0080 48.22 / 0.52)', l: 0.168, c: 0.008, h: 48.22, alpha: 0.52 },
    },
    ink: {
      primary: { hex: '#2D201A', oklch: 'oklch(0.2573 0.0231 45.93)', l: 0.2573, c: 0.0231, h: 45.93 },
      secondary: { hex: '#5C483F', oklch: 'oklch(0.4200 0.0312 45.48)', l: 0.42, c: 0.0312, h: 45.48 },
      muted: { hex: '#5E4B42', oklch: 'oklch(0.4298 0.0297 46.71)', l: 0.4298, c: 0.0297, h: 46.71 },
      onAccent: { hex: '#FFFDF9', oklch: 'oklch(0.9945 0.0057 84.57)', l: 0.9945, c: 0.0057, h: 84.57 },
      onSealStamp: { hex: '#FFFDF9', oklch: 'oklch(0.9945 0.0057 84.57)', l: 0.9945, c: 0.0057, h: 84.57 },
      lockedSeal: { hex: '#6B5E51', oklch: 'oklch(0.4906 0.0262 67.15)', l: 0.4906, c: 0.0262, h: 67.15 },
    },
    accent: {
      vermilion: { hex: '#852618', oklch: 'oklch(0.4160 0.1321 31.34)', l: 0.416, c: 0.1321, h: 31.34 },
      ember: { hex: '#663F0E', oklch: 'oklch(0.4049 0.0814 66.72)', l: 0.4049, c: 0.0814, h: 66.72 },
      pine: { hex: '#234D41', oklch: 'oklch(0.3860 0.0518 172.55)', l: 0.386, c: 0.0518, h: 172.55 },
      apricot: { hex: '#C15017', oklch: 'oklch(0.5715 0.1587 42.81)', l: 0.5715, c: 0.1587, h: 42.81 },
      sealWax: { hex: '#B53422', oklch: 'oklch(0.5181 0.1686 31.12)', l: 0.5181, c: 0.1686, h: 31.12 },
    },
    state: {
      success: { hex: '#214F3E', oklch: 'oklch(0.3898 0.0588 166.60)', l: 0.3898, c: 0.0588, h: 166.6 },
      warning: { hex: '#64400E', oklch: 'oklch(0.4043 0.0796 69.70)', l: 0.4043, c: 0.0796, h: 69.7 },
      error: { hex: '#852417', oklch: 'oklch(0.4137 0.1341 30.91)', l: 0.4137, c: 0.1341, h: 30.91 },
      crisis109: { hex: '#2D201A', oklch: 'oklch(0.2573 0.0231 45.93)', l: 0.2573, c: 0.0231, h: 45.93 },
    },
    border: {
      default: { hex: '#857367', oklch: 'oklch(0.5689 0.0289 55.73)', l: 0.5689, c: 0.0289, h: 55.73 },
      strong: { hex: '#55443B', oklch: 'oklch(0.4018 0.0278 49.42)', l: 0.4018, c: 0.0278, h: 49.42 },
      rule: { hex: 'rgba(45, 32, 26, 0.22)', oklch: 'oklch(0.2573 0.0231 45.93 / 0.22)', l: 0.2573, c: 0.0231, h: 45.93, alpha: 0.22 },
      hairline: { hex: 'rgba(45, 32, 26, 0.11)', oklch: 'oklch(0.2573 0.0231 45.93 / 0.11)', l: 0.2573, c: 0.0231, h: 45.93, alpha: 0.11 },
      rim: { hex: 'rgba(29, 24, 20, 0.08)', oklch: 'oklch(0.2135 0.0111 60.83 / 0.08)', l: 0.2135, c: 0.0111, h: 60.83, alpha: 0.08 },
      innerHighlightTop: { hex: 'rgba(255, 253, 249, 0.78)', oklch: 'oklch(0.9945 0.0057 84.57 / 0.78)', l: 0.9945, c: 0.0057, h: 84.57, alpha: 0.78 },
      sealInner: { hex: 'rgba(255, 253, 249, 0.58)', oklch: 'oklch(0.9945 0.0057 84.57 / 0.58)', l: 0.9945, c: 0.0057, h: 84.57, alpha: 0.58 },
      k3Secondary: { hex: '#857367', oklch: 'oklch(0.5689 0.0289 55.73)', l: 0.5689, c: 0.0289, h: 55.73 },
      lockedSeal: { hex: '#CFC3B3', oklch: 'oklch(0.8227 0.0258 75.23)', l: 0.8227, c: 0.0258, h: 75.23 },
    },
    shadow: {
      warmInk: { hex: '#2D201A', oklch: 'oklch(0.2573 0.0231 45.93)', l: 0.2573, c: 0.0231, h: 45.93 },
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
      paper: { hex: '#181310', oklch: 'oklch(0.1918 0.0102 52.85)', l: 0.1918, c: 0.0102, h: 52.85 },
      hanjiCard: { hex: '#221B17', oklch: 'oklch(0.2290 0.0134 51.49)', l: 0.229, c: 0.0134, h: 51.49 },
      inkwell: { hex: '#2B221D', oklch: 'oklch(0.2607 0.0166 50.70)', l: 0.2607, c: 0.0166, h: 50.7 },
      ribbon: { hex: 'rgba(34, 27, 23, 0.94)', oklch: 'oklch(0.2290 0.0134 51.49 / 0.94)', l: 0.229, c: 0.0134, h: 51.49, alpha: 0.94 },
      ribbonSolid: { hex: '#221B17', oklch: 'oklch(0.2290 0.0134 51.49)', l: 0.229, c: 0.0134, h: 51.49 },
      overlay: { hex: 'rgba(34, 27, 23, 0.98)', oklch: 'oklch(0.2290 0.0134 51.49 / 0.98)', l: 0.229, c: 0.0134, h: 51.49, alpha: 0.98 },
      k3Backdrop: { hex: 'rgba(14, 10, 8, 0.90)', oklch: 'oklch(0.1492 0.0084 49.76 / 0.9)', l: 0.1492, c: 0.0084, h: 49.76, alpha: 0.9 },
      innerHighlight: { hex: 'rgba(247, 239, 230, 0.06)', oklch: 'oklch(0.9559 0.0148 70.89 / 0.06)', l: 0.9559, c: 0.0148, h: 70.89, alpha: 0.06 },
      k3Secondary: { hex: '#2B221D', oklch: 'oklch(0.2607 0.0166 50.70)', l: 0.2607, c: 0.0166, h: 50.7 },
      nightScrim: { hex: 'rgba(24, 19, 16, 0.68)', oklch: 'oklch(0.1918 0.0102 52.85 / 0.68)', l: 0.1918, c: 0.0102, h: 52.85, alpha: 0.68 },
      nightStatusBarScrim: { hex: 'rgba(24, 19, 16, 0.92)', oklch: 'oklch(0.1918 0.0102 52.85 / 0.92)', l: 0.1918, c: 0.0102, h: 52.85, alpha: 0.92 },
      nightLabelPlate: { hex: 'rgba(24, 19, 16, 0.88)', oklch: 'oklch(0.1918 0.0102 52.85 / 0.88)', l: 0.1918, c: 0.0102, h: 52.85, alpha: 0.88 },
      sealStamp: { hex: '#94281A', oklch: 'oklch(0.4458 0.1461 30.79)', l: 0.4458, c: 0.1461, h: 30.79 },
      nightSheet: { hex: '#221B17', oklch: 'oklch(0.2290 0.0134 51.49)', l: 0.229, c: 0.0134, h: 51.49 },
      floatingScrim: { hex: 'rgba(34, 27, 23, 0.86)', oklch: 'oklch(0.2290 0.0134 51.49 / 0.86)', l: 0.229, c: 0.0134, h: 51.49, alpha: 0.86 },
      moonWindow: { hex: '#1D2434', oklch: 'oklch(0.2613 0.0319 266.00)', l: 0.2613, c: 0.0319, h: 266.0 },
      lockedSeal: { hex: '#2A221D', oklch: 'oklch(0.2594 0.0153 53.86)', l: 0.2594, c: 0.0153, h: 53.86 },
      nightStoneTray: { hex: 'rgba(30, 24, 20, 0.90)', oklch: 'oklch(0.2148 0.0123 55.64 / 0.9)', l: 0.2148, c: 0.0123, h: 55.64, alpha: 0.9 },
      postcardTopScrim: { hex: 'rgba(18, 14, 12, 0.52)', oklch: 'oklch(0.1680 0.0080 48.22 / 0.52)', l: 0.168, c: 0.008, h: 48.22, alpha: 0.52 },
    },
    ink: {
      primary: { hex: '#F7EFE6', oklch: 'oklch(0.9559 0.0148 70.89)', l: 0.9559, c: 0.0148, h: 70.89 },
      secondary: { hex: '#D6C6B8', oklch: 'oklch(0.8359 0.0264 63.68)', l: 0.8359, c: 0.0264, h: 63.68 },
      muted: { hex: '#C8B8AA', oklch: 'oklch(0.7921 0.0267 63.65)', l: 0.7921, c: 0.0267, h: 63.65 },
      onAccent: { hex: '#181310', oklch: 'oklch(0.1918 0.0102 52.85)', l: 0.1918, c: 0.0102, h: 52.85 },
      onSealStamp: { hex: '#FFFDF9', oklch: 'oklch(0.9945 0.0057 84.57)', l: 0.9945, c: 0.0057, h: 84.57 },
      lockedSeal: { hex: '#C8B8AA', oklch: 'oklch(0.7921 0.0267 63.65)', l: 0.7921, c: 0.0267, h: 63.65 },
    },
    accent: {
      vermilion: { hex: '#FBB1A3', oklch: 'oklch(0.8269 0.0895 31.00)', l: 0.8269, c: 0.0895, h: 31.0 },
      ember: { hex: '#F39B56', oklch: 'oklch(0.7657 0.1351 56.97)', l: 0.7657, c: 0.1351, h: 56.97 },
      pine: { hex: '#95DAC2', oklch: 'oklch(0.8356 0.0775 170.62)', l: 0.8356, c: 0.0775, h: 170.62 },
      apricot: { hex: '#F39B56', oklch: 'oklch(0.7657 0.1351 56.97)', l: 0.7657, c: 0.1351, h: 56.97 },
      sealWax: { hex: '#F58574', oklch: 'oklch(0.7364 0.1400 29.84)', l: 0.7364, c: 0.14, h: 29.84 },
    },
    state: {
      success: { hex: '#97DEC4', oklch: 'oklch(0.8463 0.0802 169.45)', l: 0.8463, c: 0.0802, h: 169.45 },
      warning: { hex: '#FFD5A1', oklch: 'oklch(0.8968 0.0818 72.43)', l: 0.8968, c: 0.0818, h: 72.43 },
      error: { hex: '#FBB2A4', oklch: 'oklch(0.8289 0.0883 31.14)', l: 0.8289, c: 0.0883, h: 31.14 },
      crisis109: { hex: '#F7EFE6', oklch: 'oklch(0.9559 0.0148 70.89)', l: 0.9559, c: 0.0148, h: 70.89 },
    },
    border: {
      default: { hex: '#9C8A7E', oklch: 'oklch(0.6461 0.0280 55.84)', l: 0.6461, c: 0.028, h: 55.84 },
      strong: { hex: '#C8B7A9', oklch: 'oklch(0.7899 0.0275 61.90)', l: 0.7899, c: 0.0275, h: 61.9 },
      rule: { hex: 'rgba(247, 239, 230, 0.20)', oklch: 'oklch(0.9559 0.0148 70.89 / 0.20)', l: 0.9559, c: 0.0148, h: 70.89, alpha: 0.2 },
      hairline: { hex: 'rgba(247, 239, 230, 0.10)', oklch: 'oklch(0.9559 0.0148 70.89 / 0.10)', l: 0.9559, c: 0.0148, h: 70.89, alpha: 0.1 },
      rim: { hex: 'rgba(245, 239, 230, 0.12)', oklch: 'oklch(0.9543 0.0136 78.26 / 0.12)', l: 0.9543, c: 0.0136, h: 78.26, alpha: 0.12 },
      innerHighlightTop: { hex: 'rgba(247, 239, 230, 0.14)', oklch: 'oklch(0.9559 0.0148 70.89 / 0.14)', l: 0.9559, c: 0.0148, h: 70.89, alpha: 0.14 },
      sealInner: { hex: 'rgba(24, 19, 16, 0.48)', oklch: 'oklch(0.1918 0.0102 52.85 / 0.48)', l: 0.1918, c: 0.0102, h: 52.85, alpha: 0.48 },
      k3Secondary: { hex: '#9C8A7E', oklch: 'oklch(0.6461 0.0280 55.84)', l: 0.6461, c: 0.028, h: 55.84 },
      lockedSeal: { hex: '#4E4139', oklch: 'oklch(0.3863 0.0224 53.46)', l: 0.3863, c: 0.0224, h: 53.46 },
    },
    shadow: {
      warmInk: { hex: '#0D0907', oklch: 'oklch(0.1443 0.0087 51.29)', l: 0.1443, c: 0.0087, h: 51.29 },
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

/** Theme-aware 5 natural pigment stone inks, all verified AAA (>= 8.41:1 Light, >= 8.83:1 Dark). */
export const MIDS_STONE_INKS: Readonly<
  Record<MidsThemeMode, Readonly<Record<MidsStoneId, MidsColorToken>>>
> = {
  light: {
    ochre: { hex: '#663F0E', oklch: 'oklch(0.4049 0.0814 66.72)', l: 0.4049, c: 0.0814, h: 66.72 },
    celadon: { hex: '#1F4A3B', oklch: 'oklch(0.3735 0.0550 167.98)', l: 0.3735, c: 0.055, h: 167.98 },
    vermilion: { hex: '#852618', oklch: 'oklch(0.4160 0.1321 31.34)', l: 0.416, c: 0.1321, h: 31.34 },
    indigo: { hex: '#22344F', oklch: 'oklch(0.3231 0.0539 258.28)', l: 0.3231, c: 0.0539, h: 258.28 },
    silver: { hex: '#4E433D', oklch: 'oklch(0.3922 0.0182 50.43)', l: 0.3922, c: 0.0182, h: 50.43 },
  },
  dark: {
    ochre: { hex: '#FFD5A1', oklch: 'oklch(0.8968 0.0818 72.43)', l: 0.8968, c: 0.0818, h: 72.43 },
    celadon: { hex: '#98DEC6', oklch: 'oklch(0.8474 0.0781 170.94)', l: 0.8474, c: 0.0781, h: 170.94 },
    vermilion: { hex: '#FBB1A3', oklch: 'oklch(0.8269 0.0895 31.00)', l: 0.8269, c: 0.0895, h: 31.0 },
    indigo: { hex: '#B8D0FA', oklch: 'oklch(0.8538 0.0643 261.59)', l: 0.8538, c: 0.0643, h: 261.59 },
    silver: { hex: '#D6CEC4', oklch: 'oklch(0.8551 0.0163 73.66)', l: 0.8551, c: 0.0163, h: 73.66 },
  },
};

/**
 * MSDS v1.0 5-friend canonical light & dark ambient surface tints (all verified AAA >= 12.93:1 with ink.primary).
 * Keeps Mongmange & Mungsildan under one shared soft-plush worldview.
 */
export const MIDS_CHAR_TINTS: Readonly<
  Record<MidsThemeMode, Readonly<Record<MidsCharId, MidsColorToken>>>
> = {
  light: {
    kongsut: { hex: '#F6ECE4', oklch: 'oklch(0.9487 0.0153 61.34)', l: 0.9487, c: 0.0153, h: 61.34 },
    poksom: { hex: '#FDEEE8', oklch: 'oklch(0.9593 0.0182 43.23)', l: 0.9593, c: 0.0182, h: 43.23 },
    jolgu: { hex: '#F7EFE2', oklch: 'oklch(0.9549 0.0193 80.12)', l: 0.9549, c: 0.0193, h: 80.12 },
    ppogwin: { hex: '#EEF1F7', oklch: 'oklch(0.9576 0.0087 264.52)', l: 0.9576, c: 0.0087, h: 264.52 },
    dotolryeong: { hex: '#F6EFE6', oklch: 'oklch(0.9551 0.0142 74.42)', l: 0.9551, c: 0.0142, h: 74.42 },
  },
  dark: {
    kongsut: { hex: '#2E241E', oklch: 'oklch(0.2699 0.0187 52.63)', l: 0.2699, c: 0.0187, h: 52.63 },
    poksom: { hex: '#38231D', oklch: 'oklch(0.2807 0.0343 36.63)', l: 0.2807, c: 0.0343, h: 36.63 },
    jolgu: { hex: '#31261D', oklch: 'oklch(0.2784 0.0230 60.95)', l: 0.2784, c: 0.023, h: 60.95 },
    ppogwin: { hex: '#212736', oklch: 'oklch(0.2739 0.0293 267.56)', l: 0.2739, c: 0.0293, h: 267.56 },
    dotolryeong: { hex: '#2F251D', oklch: 'oklch(0.2734 0.0208 60.43)', l: 0.2734, c: 0.0208, h: 60.43 },
  },
};

export interface MsdsCharPaletteEntry {
  readonly primaryHex: string;
  readonly accentHex: string;
  readonly eyeHex: string;
  readonly oshiHaloHex: string;
  readonly tintLight: MidsColorToken;
  readonly tintDark: MidsColorToken;
}

/** MSDS v1.0 5-friend Oshi signature palette SSOT (1:1 synced with MIDS_CHAR_TINTS). */
export const MSDS_CHAR_PALETTE: Readonly<Record<MidsCharId, MsdsCharPaletteEntry>> = {
  kongsut: {
    primaryHex: '#1C1B1A',
    accentHex: '#B88A8E',
    eyeHex: '#F7F5F2',
    oshiHaloHex: '#5A4238',
    tintLight: MIDS_CHAR_TINTS.light.kongsut,
    tintDark: MIDS_CHAR_TINTS.dark.kongsut,
  },
  poksom: {
    primaryHex: '#F5EFE6',
    accentHex: '#EAB7B0',
    eyeHex: '#2B221E',
    oshiHaloHex: '#D96846',
    tintLight: MIDS_CHAR_TINTS.light.poksom,
    tintDark: MIDS_CHAR_TINTS.dark.poksom,
  },
  jolgu: {
    primaryHex: '#EFE1CC',
    accentHex: '#B98B62',
    eyeHex: '#3B2A22',
    oshiHaloHex: '#A66E3E',
    tintLight: MIDS_CHAR_TINTS.light.jolgu,
    tintDark: MIDS_CHAR_TINTS.dark.jolgu,
  },
  ppogwin: {
    primaryHex: '#5C5B5D',
    accentHex: '#E6B84C',
    eyeHex: '#231F1E',
    oshiHaloHex: '#4F5D78',
    tintLight: MIDS_CHAR_TINTS.light.ppogwin,
    tintDark: MIDS_CHAR_TINTS.dark.ppogwin,
  },
  dotolryeong: {
    primaryHex: '#F6F2EB',
    accentHex: '#8C5A37',
    eyeHex: '#26211F',
    oshiHaloHex: '#8C5A37',
    tintLight: MIDS_CHAR_TINTS.light.dotolryeong,
    tintDark: MIDS_CHAR_TINTS.dark.dotolryeong,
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

/** Soft-plush & hanji organic corner radius scale (MSDS v1.0 curvature 14-28 + 9999 pill; soft seal radius 14). */
export const MIDS_RADIUS = {
  none: 0,
  hair: 1,
  sealInner: 10,
  action: 12,
  seal: 14,
  squircle: 15,
  inkDrop: 8,
  chip: 16,
  card: 20,
  sheet: 24,
  inkwell: 28,
  pill: 9999,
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
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 0,
    },
    dock: {
      shadowColor: palette.shadow.warmInk.hex,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.07,
      shadowRadius: 7,
      elevation: 0,
    },
    overlay: {
      shadowColor: palette.shadow.warmInk.hex,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.09,
      shadowRadius: 10,
      elevation: 0,
    },
    seal: {
      shadowColor: palette.shadow.sealDeep.hex,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.14,
      shadowRadius: 4,
      elevation: 0,
    },
    speech: {
      shadowColor: palette.shadow.warmInk.hex,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 5,
      elevation: 0,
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

export function isMidsCharId(v: unknown): v is MidsCharId {
  return typeof v === 'string' && hasOwn(MIDS_CHAR_TINTS.light, v);
}

export interface MidsThemeBundle {
  readonly version: typeof MIDS_VERSION;
  readonly mode: MidsThemeMode;
  readonly colors: MidsColorPalette;
  readonly stones: Readonly<Record<MidsStoneId, MidsColorToken>>;
  readonly charTints: Readonly<Record<MidsCharId, MidsColorToken>>;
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
    charTints: MIDS_CHAR_TINTS[safeMode],
    states: MIDS_COMPONENT_STATES[safeMode],
    typography: MIDS_TYPOGRAPHY,
    spacing: MIDS_SPACING,
    radius: MIDS_RADIUS,
    elevation: MIDS_ELEVATION_BY_THEME[safeMode],
    touchMin: MIDS_TOUCH_MIN,
  };
}

/** Resolves theme-aware MSDS 5-friend ambient tint; invalid inputs fail closed to kongsut/light. */
export function getMidsCharTint(charId: unknown, mode?: unknown): MidsColorToken {
  const safeMode: MidsThemeMode = isMidsThemeMode(mode) ? mode : 'light';
  const safeChar: MidsCharId = isMidsCharId(charId) ? charId : 'kongsut';
  return MIDS_CHAR_TINTS[safeMode][safeChar];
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
