// MIDS v1.2 Fail-Before-Fix Design Drift Lint & SSOT Verification Suite.
// Note: Lives under apps/mobile/src/ so zero raw Hangul string literals are used (i18n-static compliant).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MIDS_CHAR_IDS,
  MIDS_CHAR_TINTS,
  MIDS_COLORS,
  MIDS_COMPONENT_STATES,
  MIDS_COMPONENT_STATE_IDS,
  MIDS_DURATIONS,
  MIDS_EASINGS,
  MIDS_ELEVATION,
  MIDS_PLUSH_FOUR_STAGE_IMPULSE,
  MIDS_RADIUS,
  MIDS_SENSORY_EVENT_IDS,
  MIDS_SENSORY_SYNC_MAP,
  MIDS_SPACING,
  MIDS_SPRINGS,
  MIDS_SPRING_IDS,
  MIDS_STAGING_ARCS,
  MIDS_STONE_IDS,
  MIDS_STONE_INKS,
  MIDS_THEME_MODES,
  MIDS_TOUCH_MIN,
  MIDS_TYPOGRAPHY,
  MIDS_VERSION,
  formatMidsRgba,
  getMidsCharTint,
  getMidsStateStyle,
  getMidsStoneInk,
  getMidsTheme,
  resolveMidsEasingFn,
  resolveMidsMotionSpec,
  scanMidsDriftSource,
  toMidsAnimatedSpringConfig,
} from '../index';
import { RITUAL_CHOREOGRAPHY_CATALOG } from '../../raising/ritualChoreography';

const MOBILE_SRC = path.resolve(__dirname, '../..');

function srgbToLinear(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function hexToRgb(hex: string): readonly [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function contrastRatio(hexA: string, hexB: string): number {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const l1 = 0.2126 * srgbToLinear(r1) + 0.7152 * srgbToLinear(g1) + 0.0722 * srgbToLinear(b1);
  const l2 = 0.2126 * srgbToLinear(r2) + 0.7152 * srgbToLinear(g2) + 0.0722 * srgbToLinear(b2);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

describe('1. MIDS v1.0 Drift Scanner Negative Controls (4 Rules Fail-Before-Fix RED)', () => {
  it('Rule 1: flags raw #RRGGBB hex, raw rgba(...), and legacy palette references outside midsTokens.ts', () => {
    const sample = [
      'const styles = StyleSheet.create({',
      "  card: { backgroundColor: '#F6F0E4', borderColor: 'rgba(36, 31, 27, 0.2)' },",
      '  text: { color: PHASE2_PALETTE.ink },',
      '});',
    ].join('\n');

    const hits = scanMidsDriftSource('SyntheticView.tsx', sample);
    const rules = hits.map((h) => h.rule);
    expect(rules).toContain('RAW_COLOR_LITERAL');
    expect(rules).toContain('LEGACY_PALETTE_DRIFT');
    expect(hits.filter((h) => h.rule === 'RAW_COLOR_LITERAL').length).toBe(2);
    expect(hits.filter((h) => h.rule === 'LEGACY_PALETTE_DRIFT').length).toBe(1);
  });

  it('Rule 2: flags magic numeric duration literals and raw Easing.bezier outside MIDS SSOT', () => {
    const sample = [
      'const anim = Animated.timing(opacity, {',
      '  toValue: 1,',
      '  duration: 280,',
      '  easing: Easing.bezier(0.2, 0.8, 0.2, 1),',
      '  useNativeDriver: true,',
      '});',
    ].join('\n');

    const hits = scanMidsDriftSource('SyntheticAnim.tsx', sample);
    const magicHits = hits.filter((h) => h.rule === 'MAGIC_DURATION_EASING');
    expect(magicHits.length).toBe(2);
    expect(magicHits.some((h) => h.snippet.includes('280'))).toBe(true);
    expect(magicHits.some((h) => h.snippet.includes('bezier'))).toBe(true);
  });

  it('Rule 3: flags illegal React Native mixed borderWidth + borderBottomWidth + borderRadius in one style object', () => {
    const sample = [
      'const styles = StyleSheet.create({',
      '  illegalBox: {',
      '    borderWidth: 1,',
      '    borderBottomWidth: 1,',
      '    borderRadius: 12,',
      '  },',
      '});',
    ].join('\n');

    const hits = scanMidsDriftSource('SyntheticBorder.tsx', sample);
    const borderHits = hits.filter((h) => h.rule === 'ILLEGAL_RN_BORDER_MIX');
    expect(borderHits.length).toBe(1);
  });

  it('Rule 4: flags useNativeDriver: true paired with non-native layout/paint properties (backgroundColor, borderWidth, width, height, padding)', () => {
    const sample = [
      'Animated.timing(boxHeight, { toValue: 120, duration: MIDS_DURATIONS.crossfade, useNativeDriver: true }).start();',
      'Animated.spring(bgProg, { toValue: 1, stiffness: 200, damping: 16, useNativeDriver: true }).start();',
      'const badStyle = { height: boxHeight, width: boxHeight, padding: boxHeight, borderWidth: boxHeight, backgroundColor: bgProg.interpolate({ inputRange: [0, 1], outputRange: [a, b] }) };',
    ].join('\n');

    const hits = scanMidsDriftSource('SyntheticDriver.tsx', sample);
    const driverHits = hits.filter((h) => h.rule === 'UNSAFE_NATIVE_DRIVER_PROP');
    expect(driverHits.length).toBeGreaterThanOrEqual(5);
    expect(driverHits.some((h) => h.snippet.includes('backgroundColor'))).toBe(true);
    expect(driverHits.some((h) => h.snippet.includes('borderWidth'))).toBe(true);
    expect(driverHits.some((h) => h.snippet.includes('width'))).toBe(true);
    expect(driverHits.some((h) => h.snippet.includes('height'))).toBe(true);
    expect(driverHits.some((h) => h.snippet.includes('padding'))).toBe(true);
  });

  it('Rule 1 (L-1): flags raw hsla(...) and oklch(...) color literals outside midsTokens.ts', () => {
    const sample = [
      'const styles = StyleSheet.create({',
      "  a: { backgroundColor: 'hsla(24, 30%, 50%, 0.4)' },",
      "  b: { color: 'oklch(0.45 0.12 31.2)' },",
      '});',
    ].join('\n');
    const hits = scanMidsDriftSource('SyntheticModernColor.tsx', sample);
    expect(hits.filter((h) => h.rule === 'RAW_COLOR_LITERAL').length).toBe(2);
  });

  it('Rule 2 (L-1): flags parenthesized or unary-plus magic duration literals', () => {
    const sample = [
      'Animated.timing(a, { toValue: 1, duration: (300), useNativeDriver: true });',
      'Animated.timing(b, { toValue: 1, duration: +250, useNativeDriver: true });',
    ].join('\n');
    const hits = scanMidsDriftSource('SyntheticDurationBypass.tsx', sample);
    expect(hits.filter((h) => h.rule === 'MAGIC_DURATION_EASING').length).toBe(2);
  });

  it('Rule 3 (H-3): flags illegal RN mixed borders even when shadowOffset or transform nested blocks coexist', () => {
    const sampleShadow = [
      'const styles = StyleSheet.create({',
      '  box: {',
      '    borderWidth: 1,',
      '    borderBottomWidth: 1,',
      '    borderRadius: 8,',
      '    shadowOffset: { width: 0, height: 2 },',
      '  },',
      '});',
    ].join('\n');
    const sampleTransform = [
      'const styles = StyleSheet.create({',
      '  box: {',
      '    borderWidth: 1,',
      '    borderTopWidth: 1,',
      '    borderRadius: 12,',
      '    transform: [{ scale: 1 }],',
      '  },',
      '});',
    ].join('\n');
    expect(scanMidsDriftSource('NestedShadow.tsx', sampleShadow).filter((h) => h.rule === 'ILLEGAL_RN_BORDER_MIX').length).toBe(1);
    expect(scanMidsDriftSource('NestedTransform.tsx', sampleTransform).filter((h) => h.rule === 'ILLEGAL_RN_BORDER_MIX').length).toBe(1);
  });

  it('Rule 4 (H-3): flags toMidsAnimatedSpringConfig, aliased interpolation, and nested ValueXY toValue bypasses', () => {
    const sampleHelper = [
      "Animated.spring(x, toMidsAnimatedSpringConfig('inkRipple', 1)).start();",
      'const st = { width: x, height: x, borderWidth: x, backgroundColor: x.interpolate({ inputRange: [0, 1], outputRange: [a, b] }) };',
    ].join('\n');
    const helperHits = scanMidsDriftSource('HelperBypass.tsx', sampleHelper).filter((h) => h.rule === 'UNSAFE_NATIVE_DRIVER_PROP');
    expect(helperHits.length).toBeGreaterThanOrEqual(4);

    const sampleAlias = [
      'Animated.timing(y, { toValue: 1, duration: MIDS_DURATIONS.crossfade, useNativeDriver: true }).start();',
      'const bg = y.interpolate({ inputRange: [0, 1], outputRange: [a, b] });',
      'const st = { backgroundColor: bg };',
    ].join('\n');
    const aliasHits = scanMidsDriftSource('AliasBypass.tsx', sampleAlias).filter((h) => h.rule === 'UNSAFE_NATIVE_DRIVER_PROP');
    expect(aliasHits.length).toBeGreaterThanOrEqual(1);

    const sampleXY = [
      'Animated.timing(xy, { toValue: { x: 1, y: 2 }, duration: MIDS_DURATIONS.crossfade, useNativeDriver: true }).start();',
      'const st = { width: xy.x };',
    ].join('\n');
    const xyHits = scanMidsDriftSource('XYBypass.tsx', sampleXY).filter((h) => h.rule === 'UNSAFE_NATIVE_DRIVER_PROP');
    expect(xyHits.length).toBeGreaterThanOrEqual(1);
  });

  it('Rule 1 (v1.1): flags PHASE1_PALETTE and STAMP_VERMILION_HEX legacy palette references', () => {
    const sample = [
      'const styles = StyleSheet.create({',
      '  bar: { backgroundColor: PHASE1_PALETTE.hanjiSolid, borderColor: STAMP_VERMILION_HEX },',
      '});',
    ].join('\n');
    const hits = scanMidsDriftSource('SyntheticPhase1Legacy.tsx', sample);
    expect(hits.filter((h) => h.rule === 'LEGACY_PALETTE_DRIFT').length).toBe(2);
  });

  it('Rule 1 (v1.2): flags PHASE1_BRANCH_COLORS and INK_STONE_CATALOG.*.inkHex legacy references', () => {
    const sample = [
      'const c1 = PHASE1_BRANCH_COLORS.amber_teahouse;',
      'const c2 = INK_STONE_CATALOG[selectedStone].inkHex;',
      'const c3 = INK_STONE_CATALOG.indigo.inkHex;',
    ].join('\n');
    const hits = scanMidsDriftSource('SyntheticV12Legacy.tsx', sample);
    expect(hits.filter((h) => h.rule === 'LEGACY_PALETTE_DRIFT').length).toBe(3);
  });

  it('Rule 2 (v1.1): flags ternary branch magic numeric duration literals', () => {
    const sample = [
      'Animated.timing(a, { toValue: 1, duration: reduced ? fast : 220, useNativeDriver: true });',
      'Animated.timing(b, { toValue: 1, duration: reduced ? 180 : slow, useNativeDriver: true });',
    ].join('\n');
    const hits = scanMidsDriftSource('SyntheticTernaryDuration.tsx', sample);
    expect(hits.filter((h) => h.rule === 'MAGIC_DURATION_EASING').length).toBe(2);
  });

  it('Rule 2 (v1.2 L-1): flags multiline ternary magic durations and Animated.delay numeric literals', () => {
    const sample = [
      'Animated.timing(a, {',
      '  toValue: 1,',
      '  duration: reduceMotion',
      '    ? Math.round(fast * 0.5)',
      '    : 260,',
      '  useNativeDriver: true,',
      '});',
      'Animated.timing(b, {',
      '  toValue: 1,',
      '  duration: reduceMotion',
      '    ? 180',
      '    : MIDS_DURATIONS.crossfade,',
      '  useNativeDriver: true,',
      '});',
      'Animated.delay(110);',
      'Animated.delay(reduceMotion ? 30 : 120);',
      'Animated.delay(baseMs + 80);',
    ].join('\n');
    const hits = scanMidsDriftSource('SyntheticMultilineAndDelay.tsx', sample);
    const magicHits = hits.filter((h) => h.rule === 'MAGIC_DURATION_EASING');
    expect(magicHits.length).toBe(5);
  });

  it('Rule 2 (v1.2 R2 L-1): flags leading-number Animated.delay(80 + base) and non-ternary duration arithmetic offsets', () => {
    const sample = [
      'Animated.delay(80 + baseDelay);',
      'Animated.timing(a, { toValue: 1, duration: base + 120, useNativeDriver: true });',
      'Animated.timing(b, { toValue: 1, duration: 120 + base, useNativeDriver: true });',
    ].join('\n');
    const hits = scanMidsDriftSource('SyntheticArithOffset.tsx', sample);
    const magicHits = hits.filter((h) => h.rule === 'MAGIC_DURATION_EASING');
    expect(magicHits.length).toBe(3);
  });

  it('Positive Control: ignores comments and passes clean MIDS token/motion consumer code with 0 violations', () => {
    const clean = [
      '// Comment with #FF00FF, rgba(0,0,0,0.5), and duration: 999 must be ignored.',
      'Animated.timing(opacityVal, { toValue: 1, duration: MIDS_DURATIONS.crossfade, useNativeDriver: true }).start();',
      'const styles = StyleSheet.create({',
      '  safeBox: {',
      '    backgroundColor: MIDS_COLORS.light.surface.hanjiCard.hex,',
      '    borderTopWidth: 1,',
      '    borderBottomWidth: 1,',
      '    borderColor: MIDS_COLORS.light.border.rule.hex,',
      '  },',
      '  safeChip: {',
      '    borderWidth: 1,',
      '    borderRadius: MIDS_RADIUS.chip,',
      '  },',
      '});',
      'const animStyle = { opacity: opacityVal, transform: [{ scale: opacityVal }] };',
    ].join('\n');

    expect(scanMidsDriftSource('CleanMidsView.tsx', clean)).toEqual([]);
  });
});

describe('2. MIDS v1.2 Foundation Tokens & Contrast SSOT', () => {
  it('verifies OKLCH metadata, sRGB Hex, WCAG AAA (>= 7.0:1) text/accent/state & SC 1.4.11 (>= 3.0:1) borders in Light and Dark themes', () => {
    expect(MIDS_VERSION).toBe('1.2.0');
    expect(MIDS_TOUCH_MIN).toBe(44);
    expect(MIDS_THEME_MODES).toEqual(['light', 'dark']);

    for (const mode of MIDS_THEME_MODES) {
      const palette = MIDS_COLORS[mode];
      const paper = palette.surface.paper.hex;
      const card = palette.surface.hanjiCard.hex;

      const textTokens = [
        palette.ink.primary,
        palette.ink.secondary,
        palette.ink.muted,
        palette.accent.vermilion,
        palette.accent.ember,
        palette.accent.pine,
        palette.state.success,
        palette.state.warning,
        palette.state.error,
        palette.state.crisis109,
      ];
      for (const tok of textTokens) {
        expect(tok.oklch.startsWith('oklch(')).toBe(true);
        expect(contrastRatio(tok.hex, paper)).toBeGreaterThanOrEqual(7.0);
        expect(contrastRatio(tok.hex, card)).toBeGreaterThanOrEqual(7.0);
        expect(contrastRatio(tok.hex, palette.surface.inkwell.hex)).toBeGreaterThanOrEqual(7.0);
      }

      // [H-1] Theme-aware 5 pigment stone inks clear AAA (>= 7.0:1) on paper, hanjiCard, and inkwell
      for (const stoneId of MIDS_STONE_IDS) {
        const stoneTok = MIDS_STONE_INKS[mode][stoneId];
        expect(contrastRatio(stoneTok.hex, paper)).toBeGreaterThanOrEqual(7.0);
        expect(contrastRatio(stoneTok.hex, card)).toBeGreaterThanOrEqual(7.0);
        expect(contrastRatio(stoneTok.hex, palette.surface.inkwell.hex)).toBeGreaterThanOrEqual(7.0);
      }

      // [MSDS v1.0] 5-friend canonical ambient tints clear AAA (>= 12.9:1 primary, >= 7.0:1 secondary) in both themes
      for (const charId of MIDS_CHAR_IDS) {
        const tintTok = MIDS_CHAR_TINTS[mode][charId];
        expect(tintTok.oklch.startsWith('oklch(')).toBe(true);
        expect(contrastRatio(palette.ink.primary.hex, tintTok.hex)).toBeGreaterThanOrEqual(12.9);
        expect(contrastRatio(palette.ink.secondary.hex, tintTok.hex)).toBeGreaterThanOrEqual(7.0);
        expect(getMidsCharTint(charId, mode)).toEqual(tintTok);
      }

      // Interactive borders meet SC 1.4.11 (>= 3.0:1)
      expect(contrastRatio(palette.border.default.hex, paper)).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(palette.border.default.hex, card)).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(palette.border.strong.hex, paper)).toBeGreaterThanOrEqual(7.0);

      // onAccent text clears AAA (>= 7.0:1) on accent & crisis primary surfaces
      expect(contrastRatio(palette.ink.onAccent.hex, palette.accent.vermilion.hex)).toBeGreaterThanOrEqual(7.0);
      expect(contrastRatio(palette.ink.onAccent.hex, palette.state.crisis109.hex)).toBeGreaterThanOrEqual(7.0);

      // [Round 2 B-H3] MSDS CTA accents (apricot & sealWax) clear WCAG AA (>= 4.5:1) with onAccent,
      // and Dark CTA apricot/sealWax clear SC 1.4.11 (>= 3.0:1) against dark hanjiCard & paper
      expect(contrastRatio(palette.ink.onAccent.hex, palette.accent.apricot.hex)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.ink.onAccent.hex, palette.accent.sealWax.hex)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.accent.apricot.hex, card)).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(palette.accent.sealWax.hex, card)).toBeGreaterThanOrEqual(3.0);

      // MIDS v1.1 living-motion ambient tokens carry valid OKLCH metadata in both themes
      const v11AmbientKeys = [
        'petWarmthFill',
        'petWarmthBorder',
        'teaWarmthHalo',
        'recoilInkWisp',
        'recoilInkWispSoft',
        'bojagiClothFill',
        'bojagiClothBorder',
        'sealBleedWash',
      ] as const;
      for (const k of v11AmbientKeys) {
        expect(palette.ambient[k].oklch.startsWith('oklch(')).toBe(true);
        expect(palette.ambient[k].hex.startsWith('rgba(')).toBe(true);
      }

      // MIDS v1.2 first-meeting scroll craft ambient tokens carry valid OKLCH metadata in both themes
      const v12AmbientKeys = [
        'scrollRollerWood',
        'scrollRollerCap',
        'mongCheekBlush',
        'scrollRippleWash',
        'scrollStageAura',
      ] as const;
      for (const k of v12AmbientKeys) {
        expect(palette.ambient[k].oklch.startsWith('oklch(')).toBe(true);
      }
    }

    // Round 2 QA L-2: Dark 3-layer transient alpha peak (overlay over #2E384D + teaWarmthHalo peak 0.28 + innerHighlight 6%) clears AAA >= 7.0:1
    const blendRgb = (
      fg: readonly [number, number, number],
      alpha: number,
      bg: readonly [number, number, number],
    ): readonly [number, number, number] => [
      fg[0] * alpha + bg[0] * (1 - alpha),
      fg[1] * alpha + bg[1] * (1 - alpha),
      fg[2] * alpha + bg[2] * (1 - alpha),
    ];
    const relLumRgb = (rgb: readonly [number, number, number]) =>
      0.2126 * srgbToLinear(rgb[0]) +
      0.7152 * srgbToLinear(rgb[1]) +
      0.0722 * srgbToLinear(rgb[2]);
    const contrastRgb = (a: readonly [number, number, number], b: readonly [number, number, number]) => {
      const l1 = relLumRgb(a);
      const l2 = relLumRgb(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const darkOverlayOverWorst = blendRgb([34, 27, 23], 0.98, hexToRgb('#38231D'));
    const darkHaloAlpha = MIDS_COLORS.dark.ambient.teaWarmthHalo.alpha ?? 0;
    const afterGlowPeak = blendRgb([247, 239, 230], darkHaloAlpha * 0.28, darkOverlayOverWorst);
    const afterInnerHl = blendRgb([247, 239, 230], 0.06, afterGlowPeak);
    expect(contrastRgb(hexToRgb(MIDS_COLORS.dark.accent.vermilion.hex), afterInnerHl)).toBeGreaterThanOrEqual(7.0);
    expect(contrastRgb(hexToRgb(MIDS_COLORS.dark.accent.pine.hex), afterInnerHl)).toBeGreaterThanOrEqual(7.0);

    // MIDS v1.1 + v1.2 duration tokens exist and are finite positive numbers
    expect(MIDS_DURATIONS.auraSettleTail).toBe(80);
    expect(MIDS_DURATIONS.bojagiDepartDelay).toBe(110);
    expect(MIDS_DURATIONS.staggerReducedCap).toBe(200);
    expect(MIDS_DURATIONS.earRecoilSettle).toBe(210);
    expect(MIDS_DURATIONS.refreshmentHaloRise).toBe(220);
    expect(MIDS_DURATIONS.tailRecoilSettle).toBe(250);
    expect(MIDS_DURATIONS.bojagiDepartSettle).toBe(260);
    expect(MIDS_DURATIONS.bojagiDepartLift).toBe(280);
    expect(MIDS_DURATIONS.refreshmentHaloFade).toBe(340);
    expect(MIDS_DURATIONS.diurnalBreathHalfMin).toBe(800);
    expect(MIDS_DURATIONS.webCopyRetrigger).toBe(20);
    expect(MIDS_DURATIONS.scrollExitDelayReduced).toBe(30);
    expect(MIDS_DURATIONS.scrollStretchDelay).toBe(80);
    expect(MIDS_DURATIONS.scrollExitDelayNormal).toBe(120);
    expect(MIDS_DURATIONS.scrollExitFadeMin).toBe(120);
    expect(MIDS_DURATIONS.refreshmentOfferSettle).toBe(210);
    expect(MIDS_DURATIONS.scrollEarPerkRise).toBe(210);
    expect(MIDS_DURATIONS.scrollTeaBounceRise).toBe(210);
    expect(MIDS_DURATIONS.scrollEarPerkSettle).toBe(240);
    expect(MIDS_DURATIONS.scrollTeaBounceSettle).toBe(260);
    expect(MIDS_DURATIONS.webCopyCheckDraw).toBe(340);
    expect(MIDS_DURATIONS.webHeroCooldown).toBe(420);
    expect(MIDS_DURATIONS.webRevealFade).toBe(520);
    expect(MIDS_DURATIONS.webToastReset).toBe(2800);
    expect(MIDS_DURATIONS.webGreetingHold).toBe(4600);
  });

  it('provides 5 component states, 4pt spacing grid, organic radius, typography hierarchy, and adversarial fallback', () => {
    expect(MIDS_COMPONENT_STATE_IDS).toEqual(['default', 'pressed', 'disabled', 'loading', 'error']);
    expect(MIDS_SPACING.touchMin).toBe(44);
    expect(MIDS_SPACING.xs).toBe(8);
    expect(MIDS_SPACING.md).toBe(16);
    expect(MIDS_RADIUS.inkwell).toBe(28);
    expect(MIDS_ELEVATION.paper.elevation).toBe(0);
    expect(MIDS_TYPOGRAPHY.ritualBody.maxFontSizeMultiplier).toBe(2);
    expect(MIDS_TYPOGRAPHY.display.maxFontSizeMultiplier).toBe(1.5);

    for (const mode of MIDS_THEME_MODES) {
      for (const st of MIDS_COMPONENT_STATE_IDS) {
        const spec = getMidsStateStyle(st, mode);
        expect(spec).toEqual(MIDS_COMPONENT_STATES[mode][st]);
        expect(spec.opacity).toBeGreaterThan(0);
        expect(spec.opacity).toBeLessThanOrEqual(1);
      }
    }

    // Adversarial fail-closed helpers
    expect(getMidsTheme('__proto__').mode).toBe('light');
    expect(getMidsTheme(null).mode).toBe('light');
    expect(getMidsStateStyle('constructor', 'dark').state).toBe('default');
    expect(getMidsStoneInk('__proto__', 'dark')).toEqual(MIDS_STONE_INKS.dark.celadon);
    expect(getMidsStoneInk(null, null)).toEqual(MIDS_STONE_INKS.light.celadon);
    expect(getMidsCharTint('__proto__', 'dark')).toEqual(MIDS_CHAR_TINTS.dark.kongsut);
    expect(getMidsCharTint(null, null)).toEqual(MIDS_CHAR_TINTS.light.kongsut);
    // MSDS v1.0 4-stage soft-plush impulse Art-Lock guard (scaleX > 0 strictly within [0.85, 1.15])
    expect(MIDS_PLUSH_FOUR_STAGE_IMPULSE.totalMs).toBe(460);
    expect(MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages.length).toBe(4);
    for (const stage of MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages) {
      expect(stage.scaleX).toBeGreaterThan(0);
      expect(stage.scaleX).toBeGreaterThanOrEqual(MIDS_PLUSH_FOUR_STAGE_IMPULSE.scaleMin);
      expect(stage.scaleX).toBeLessThanOrEqual(MIDS_PLUSH_FOUR_STAGE_IMPULSE.scaleMax);
      expect(stage.scaleY).toBeGreaterThan(0);
    }
    expect(formatMidsRgba([999, -10, Number.NaN], Number.POSITIVE_INFINITY)).toBe('rgba(255, 0, 0, 0)');
    expect(formatMidsRgba([62, 118, 102], 0.38)).toBe('rgba(62, 118, 102, 0.38)');
  });
});

describe('3. MIDS v1.0 Motion & Staging Grammar SSOT', () => {
  it('defines 5 springs, 3-stage arcs, 6 sensory sync entries aligned 1:1 with Phase 5, and safe spring config', () => {
    expect(MIDS_SPRING_IDS).toEqual(['petSquash', 'inkRipple', 'sealStamp', 'scrollUnfold', 'emberSettle']);
    expect(MIDS_SENSORY_EVENT_IDS).toEqual([
      'brush_pet',
      'ink_grind',
      'hanji_line',
      'tea_pour',
      'seal_stamp',
      'slumber_breath',
    ]);

    for (const id of MIDS_SPRING_IDS) {
      const spring = MIDS_SPRINGS[id];
      const arc = MIDS_STAGING_ARCS[id];
      expect(spring.stiffness).toBeGreaterThan(0);
      expect(spring.damping).toBeGreaterThan(0);
      expect(spring.mass).toBeGreaterThan(0);
      expect(arc.anticipation.durationMs).toBeGreaterThan(0);
      expect(arc.impact.durationMs).toBeGreaterThan(0);
      expect(arc.settle.durationMs).toBeGreaterThan(0);
      expect(MIDS_EASINGS[arc.impact.easing]).toBeDefined();

      const cfg = toMidsAnimatedSpringConfig(id, 1);
      expect(cfg.useNativeDriver).toBe(true);
      expect(cfg.stiffness).toBe(spring.stiffness);
    }

    // Volume preservation on squash/stretch impacts
    expect(Math.abs(MIDS_STAGING_ARCS.inkRipple.impact.scaleX * MIDS_STAGING_ARCS.inkRipple.impact.scaleY - 1)).toBeLessThan(0.01);
    expect(Math.abs(MIDS_STAGING_ARCS.petSquash.impact.scaleX * MIDS_STAGING_ARCS.petSquash.impact.scaleY - 1)).toBeLessThan(0.01);

    // 1:1 Phase 5 alignment + K3 0ms stop
    for (const key of MIDS_SENSORY_EVENT_IDS) {
      const entry = MIDS_SENSORY_SYNC_MAP[key];
      expect(entry.crisisStopMs).toBe(0);
      expect(RITUAL_CHOREOGRAPHY_CATALOG[entry.phase5RitualId]).toBeDefined();
    }
  });

  it('enforces K3 109 0ms halt, reduceMotion <= 220ms fallback, quietMode mute, and adversarial input defense', () => {
    const crisis = resolveMidsMotionSpec('inkRipple', { crisisActive: true });
    expect(crisis.halted).toBe(true);
    expect(crisis.totalDurationMs).toBe(0);
    expect(crisis.opacityDurationMs).toBe(0);
    expect(crisis.scaleDelta).toBe(0);
    expect(crisis.translateDelta).toBe(0);
    expect(crisis.audioAllowed).toBe(false);
    expect(crisis.hapticsAllowed).toBe(false);
    expect(crisis.particlesAllowed).toBe(false);

    const reduced = resolveMidsMotionSpec('inkRipple', { reduceMotion: true });
    expect(reduced.halted).toBe(false);
    expect(reduced.isReducedMotionFallback).toBe(true);
    expect(reduced.scaleDelta).toBe(0);
    expect(reduced.translateDelta).toBe(0);
    expect(reduced.opacityDurationMs).toBeLessThanOrEqual(MIDS_DURATIONS.reducedFadeMax);
    expect(reduced.frame0FlashSafe).toBe(true);
    expect(reduced.particlesAllowed).toBe(false);
    expect(reduced.impact.scaleX).toBe(1);
    expect(reduced.impact.scaleY).toBe(1);

    const quiet = resolveMidsMotionSpec('sealStamp', { quietMode: true });
    expect(quiet.audioAllowed).toBe(false);
    expect(quiet.hapticsAllowed).toBe(false);
    expect(quiet.particlesAllowed).toBe(false);

    // Adversarial inputs: null, NaN, Infinity, prototype keys
    const polluted = resolveMidsMotionSpec('__proto__', {
      reduceMotion: Number.NaN,
      quietMode: Number.POSITIVE_INFINITY,
      crisisActive: null,
    });
    expect(polluted.arcId).toBe('inkRipple');
    expect(polluted.halted).toBe(false);
    expect(polluted.isReducedMotionFallback).toBe(false);
    expect(Number.isFinite(polluted.totalDurationMs)).toBe(true);

    const badTarget = toMidsAnimatedSpringConfig('constructor', Number.NaN);
    expect(badTarget.toValue).toBe(1);
    expect(badTarget.useNativeDriver).toBe(true);

    // [H-2] Adversarial inputs for resolveMidsEasingFn and formatMidsRgba must never throw TypeError
    const mockEasing = {
      linear: (t: number) => t,
      cubic: (t: number) => t * t * t,
      out: (fn: (t: number) => number) => fn,
    };
    const adversarialInputs: readonly unknown[] = [
      null,
      undefined,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      -1,
      1e9,
      '',
      {},
      [],
      '__proto__',
      'constructor',
    ];
    for (const bad of adversarialInputs) {
      expect(() => resolveMidsEasingFn(bad as any, mockEasing)).not.toThrow();
      expect(typeof resolveMidsEasingFn(bad as any, mockEasing)).toBe('function');
    }
    expect(() => formatMidsRgba(null as any, null as any)).not.toThrow();
    expect(formatMidsRgba(null as any, null as any)).toBe('rgba(0, 0, 0, 0)');
    expect(() => formatMidsRgba(undefined as any, undefined as any)).not.toThrow();
    expect(formatMidsRgba(undefined as any, undefined as any)).toBe('rgba(0, 0, 0, 0)');
  });
});

describe('4. Live MIDS Consumer Files Drift Audit (0 Violations Required — All 13 Files)', () => {
  const TARGET_FILES = [
    { rel: 'design-system/midsMotion.ts', allowMotionTokensFile: true },
    { rel: 'screens/phase2/NightInkstoneRitualView.tsx', allowMotionTokensFile: false },
    { rel: 'screens/phase2/AmbientCraftLayers.tsx', allowMotionTokensFile: false },
    { rel: 'screens/phase1/MaruHomeView.tsx', allowMotionTokensFile: false },
    { rel: 'screens/phase1/SeosilDrawerSheet.tsx', allowMotionTokensFile: false },
    { rel: 'screens/phase2/NightHanjiSlumberView.tsx', allowMotionTokensFile: false },
    { rel: 'raising/HanjiDreamPostcardSheet.tsx', allowMotionTokensFile: false },
    { rel: 'raising/HanjiMemoryArchiveSheet.tsx', allowMotionTokensFile: false },
    { rel: 'raising/LivingStagingOverlay.tsx', allowMotionTokensFile: false },
    { rel: 'screens/phase1/BojagiOutingView.tsx', allowMotionTokensFile: false },
    { rel: 'screens/phase1/InkSealAlbumSheet.tsx', allowMotionTokensFile: false },
    { rel: 'screens/phase1/RefreshmentCareSheet.tsx', allowMotionTokensFile: false },
    { rel: 'screens/phase1/GrowthBranchesView.tsx', allowMotionTokensFile: false },
    { rel: 'raising/FirstMeetingScrollOverlay.tsx', allowMotionTokensFile: false },
  ] as const;

  for (const target of TARGET_FILES) {
    it(`has 0 design/motion drift violations in ${target.rel}`, () => {
      const fullPath = path.join(MOBILE_SRC, target.rel);
      const src = readFileSync(fullPath, 'utf8');
      const violations = scanMidsDriftSource(target.rel, src, {
        allowColorTokensFile: false,
        allowMotionTokensFile: target.allowMotionTokensFile,
        checkLegacyPalette: true,
      });
      expect(violations).toEqual([]);
    });
  }
});
