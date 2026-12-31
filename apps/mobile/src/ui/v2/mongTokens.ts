// Track v3-A / Wave R1~R2 P0: Derived 100% from MIDS_COLORS & MSDS_CHAR_PALETTE SSOT (0 dual-palette drift).
// Day = Cream Wool (#FBF4EA) / Paper (#FFFDF9) / Espresso Ink (#2D201A) / Seal Wax (#B53422) / Apricot (#C15017).
// Night = Cozy Attic Night (#181310) / Paper (#221B17) / Warm (#2B221D) / Text (#F7EFE6) / Lantern Amber (#F39B56).
import { MIDS_CHAR_TINTS, MIDS_COLORS, MSDS_CHAR_PALETTE } from '../../design-system/midsTokens';

const L = MIDS_COLORS.light;
const D = MIDS_COLORS.dark;

export const MONG_COLORS = {
  // Day surfaces (MSDS v1.0 Cream Wool & Warm Paper)
  hanjiBase: L.surface.paper.hex,
  hanjiElevated: L.surface.hanjiCard.hex,
  hanjiWarmTint: L.surface.inkwell.hex,
  hanjiHairline: L.border.hairline.hex,
  hanjiGlass: L.surface.floatingScrim.hex,
  hanjiCardBorder: L.surface.k3Secondary.hex,
  hanjiCardLip: L.border.default.hex,
  woodFrame: MSDS_CHAR_PALETTE.dotolryeong.accentHex,
  woodDeep: L.accent.ember.hex,
  woodRim: MSDS_CHAR_PALETTE.jolgu.accentHex,

  // Warm espresso inks & rules
  inkPrimary: L.ink.primary.hex,
  inkSecondary: L.ink.secondary.hex,
  inkMuted: L.ink.muted.hex,
  hairline: L.border.hairline.hex,
  specularTop: L.border.innerHighlightTop.hex,

  // Seal wax & apricot accents
  sealRed: L.accent.sealWax.hex,
  sealRedDeep: L.accent.vermilion.hex,
  sealRedLip: L.accent.vermilion.hex,
  sealRedSoft: MIDS_CHAR_TINTS.light.poksom.hex,
  apricot: L.accent.apricot.hex,
  boucleCharcoal: L.ink.primary.hex,
  boucleLip: D.surface.paper.hex,

  // Cozy Attic Night surfaces (0 cold slate #121826 / #151922)
  nightSurface: D.surface.paper.hex,
  nightGlass: D.surface.innerHighlight.hex,
  nightGlassActive: D.ambient.scrollStageAura.hex,
  nightGlassBorder: D.border.hairline.hex,
  nightCard: D.surface.hanjiCard.hex,
  nightCardBorder: D.border.hairline.hex,
  nightCardLip: D.shadow.warmInk.hex,
  nightMoonWindow: D.surface.moonWindow.hex,
  nightText: D.ink.primary.hex,
  nightTextSub: D.ink.secondary.hex,
  nightAmber: D.accent.ember.hex,
  nightGold: D.state.warning.hex,
  nightGoldDeep: L.accent.ember.hex,
} as const;
