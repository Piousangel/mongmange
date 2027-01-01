// MIDS v1.2 Web SSOT Bridge for mongmang.ink (apps/web-static).
// 1:1 synchronized with apps/mobile/src/design-system/midsTokens.ts & midsMotion.ts
// (verified automatically by __tests__/mids-web-parity.test.mjs).

export const MIDS_WEB_VERSION = '1.2.0';

export const MIDS_WEB_COLORS = {
  light: {
    paper: { hex: '#FBF4EA', oklch: 'oklch(0.9699 0.0152 77.07)' },
    paperDeep: { hex: '#FFF8EF', oklch: 'oklch(0.9821 0.0141 74.43)' },
    card: { hex: '#FFFDF9', oklch: 'oklch(0.9945 0.0057 84.57)' },
    ink: { hex: '#2D201A', oklch: 'oklch(0.2573 0.0231 45.93)' },
    soft: { hex: '#5C483F', oklch: 'oklch(0.4200 0.0312 45.48)' },
    muted: { hex: '#5E4B42', oklch: 'oklch(0.4298 0.0297 46.71)' },
    line: { hex: 'rgba(45,32,26,.22)', oklch: 'oklch(0.2573 0.0231 45.93 / 0.22)' },
    uiBorder: { hex: '#857367', oklch: 'oklch(0.5689 0.0289 55.73)' },
    seal: { hex: '#852618', oklch: 'oklch(0.4160 0.1321 31.34)' },
    focus: { hex: '#663F0E', oklch: 'oklch(0.4049 0.0814 66.72)' },
    pine: { hex: '#234D41', oklch: 'oklch(0.3860 0.0518 172.55)' },
    warmInkShadow: { hex: '#2D201A', oklch: 'oklch(0.2573 0.0231 45.93)' },
  },
  dark: {
    paper: { hex: '#181310', oklch: 'oklch(0.1918 0.0102 52.85)' },
    paperDeep: { hex: '#2B221D', oklch: 'oklch(0.2607 0.0166 50.70)' },
    card: { hex: '#221B17', oklch: 'oklch(0.2290 0.0134 51.49)' },
    ribbonSolid: { hex: '#221B17', oklch: 'oklch(0.2290 0.0134 51.49)' },
    ink: { hex: '#F7EFE6', oklch: 'oklch(0.9559 0.0148 70.89)' },
    soft: { hex: '#D6C6B8', oklch: 'oklch(0.8359 0.0264 63.68)' },
    muted: { hex: '#C8B8AA', oklch: 'oklch(0.7921 0.0267 63.65)' },
    line: { hex: 'rgba(247,239,230,.20)', oklch: 'oklch(0.9559 0.0148 70.89 / 0.20)' },
    uiBorder: { hex: '#9C8A7E', oklch: 'oklch(0.6461 0.0280 55.84)' },
    seal: { hex: '#FBB1A3', oklch: 'oklch(0.8269 0.0895 31.00)' },
    focus: { hex: '#F39B56', oklch: 'oklch(0.7657 0.1351 56.97)' },
    pine: { hex: '#95DAC2', oklch: 'oklch(0.8356 0.0775 170.62)' },
    warmInkShadow: { hex: '#0D0907', oklch: 'oklch(0.1443 0.0087 51.29)' },
  },
};

export const MIDS_WEB_MOTION = {
  anticipationMs: 65,
  impactMs: 165,
  settleMs: 190,
  cooldownMs: 420,
  rippleMs: 640,
  reducedMs: 180,
  crossfadeMs: 240,
  checkDrawMs: 340,
  revealMs: 520,
  toastResetMs: 2800,
  greetingHoldMs: 4600,
  retriggerMs: 20,
  easeHanji: 'cubic-bezier(.22,1,.36,1)',
  easeInk: 'cubic-bezier(.16,.84,.44,1)',
  easeSeal: 'cubic-bezier(.34,1.32,.64,1)',
};

export const LEGACY_WEB_HEXES = [
  '#EFE8DA',
  '#E5DCCB',
  '#F7F3EA',
  '#1B1A18',
  '#433E37',
  '#6D6456',
  '#7A2013',
  '#523B16',
  '#161513',
  '#100F0D',
  '#201E1B',
  '#F3EDE2',
  '#CFC6B8',
  '#968D7E',
  '#F09483',
  '#E2C285',
];

const L = MIDS_WEB_COLORS.light;
const D = MIDS_WEB_COLORS.dark;
const M = MIDS_WEB_MOTION;

export const MIDS_WEB_LIGHT_ROOT_CSS =
  `:root{color-scheme:light;--paper:${L.paper.hex};--paper-deep:${L.paperDeep.hex};--card:${L.card.hex};--ink:${L.ink.hex};--soft:${L.soft.hex};--muted:${L.muted.hex};--line:${L.line.hex};--ui-border:${L.uiBorder.hex};--seal:${L.seal.hex};--focus:${L.focus.hex};--pine:${L.pine.hex};--paper-oklch:${L.paper.oklch};--paper-deep-oklch:${L.paperDeep.oklch};--card-oklch:${L.card.oklch};--ink-oklch:${L.ink.oklch};--soft-oklch:${L.soft.oklch};--muted-oklch:${L.muted.oklch};--ui-border-oklch:${L.uiBorder.oklch};--seal-oklch:${L.seal.oklch};--focus-oklch:${L.focus.oklch};--pine-oklch:${L.pine.oklch};--ease-hanji:${M.easeHanji};--ease-ink:${M.easeInk};--ease-seal:${M.easeSeal};--dur-anticipation:${M.anticipationMs}ms;--dur-impact:${M.impactMs}ms;--dur-settle:${M.settleMs}ms;--dur-ripple:${M.rippleMs}ms;--dur-reduced:${M.reducedMs}ms;--dur-crossfade:${M.crossfadeMs}ms;--dur-check:${M.checkDrawMs}ms;--dur-reveal:${M.revealMs}ms}`;

export const MIDS_WEB_DARK_ROOT_DECLS =
  `color-scheme:dark;--paper:${D.paper.hex};--paper-deep:${D.paperDeep.hex};--card:${D.card.hex};--ink:${D.ink.hex};--soft:${D.soft.hex};--muted:${D.muted.hex};--line:${D.line.hex};--ui-border:${D.uiBorder.hex};--seal:${D.seal.hex};--focus:${D.focus.hex};--pine:${D.pine.hex};--paper-oklch:${D.paper.oklch};--paper-deep-oklch:${D.paperDeep.oklch};--card-oklch:${D.card.oklch};--ink-oklch:${D.ink.oklch};--soft-oklch:${D.soft.oklch};--muted-oklch:${D.muted.oklch};--ui-border-oklch:${D.uiBorder.oklch};--seal-oklch:${D.seal.oklch};--focus-oklch:${D.focus.oklch};--pine-oklch:${D.pine.oklch}`;

/**
 * Audits rendered web HTML CSS & hero-staging.js against MIDS v1.2 SSOT.
 * Returns an array of drift violation records (0 = GREEN).
 */
export function scanWebMidsDrift({ pages = [], heroStagingJs = '', headersText = '' } = {}) {
  const violations = [];
  const legacyRe = new RegExp(LEGACY_WEB_HEXES.join('|'), 'gi');
  const legacyShadowRe = /rgba\(\s*27\s*,\s*26\s*,\s*24\s*,/gi;

  for (const { file, html, expectDark = false, isHero = false, isRecruit = false } of pages) {
    const css = /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '';

    // 1) Legacy pre-MIDS palette hex & shadow RGB drift
    for (const m of css.matchAll(legacyRe)) {
      violations.push({ rule: 'WEB_LEGACY_HEX_DRIFT', file, detail: m[0] });
    }
    for (const m of css.matchAll(legacyShadowRe)) {
      violations.push({ rule: 'WEB_LEGACY_SHADOW_DRIFT', file, detail: m[0] });
    }

    // 2) Light theme-color & Light :root sRGB + OKLCH tokens
    if (!html.includes(`<meta name="theme-color" content="${L.paper.hex}">`)) {
      violations.push({ rule: 'WEB_THEME_COLOR_DRIFT', file, detail: `missing light theme-color ${L.paper.hex}` });
    }
    const rootBlock = /:root\{([^}]+)\}/.exec(css)?.[1] ?? '';
    for (const [varName, tok] of [
      ['paper', L.paper],
      ['paper-deep', L.paperDeep],
      ['card', L.card],
      ['ink', L.ink],
      ['soft', L.soft],
      ['muted', L.muted],
      ['ui-border', L.uiBorder],
      ['seal', L.seal],
      ['focus', L.focus],
      ['pine', L.pine],
    ]) {
      if (!rootBlock.includes(`--${varName}:${tok.hex}`)) {
        violations.push({ rule: 'WEB_LIGHT_TOKEN_DRIFT', file, detail: `--${varName} != ${tok.hex}` });
      }
      if (!rootBlock.includes(`--${varName}-oklch:${tok.oklch}`)) {
        violations.push({ rule: 'WEB_OKLCH_TOKEN_DRIFT', file, detail: `--${varName}-oklch != ${tok.oklch}` });
      }
    }

    // 3) Dark Night Ink theme-color & :root sRGB + OKLCH tokens
    if (expectDark) {
      if (!html.includes(`<meta name="theme-color" content="${D.paper.hex}" media="(prefers-color-scheme: dark)">`)) {
        violations.push({ rule: 'WEB_THEME_COLOR_DRIFT', file, detail: `missing dark theme-color ${D.paper.hex}` });
      }
      const darkBlock = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{:root\{([^}]+)\}/.exec(css)?.[1] ?? '';
      for (const [varName, tok] of [
        ['paper', D.paper],
        ['paper-deep', D.paperDeep],
        ['card', D.card],
        ['ink', D.ink],
        ['soft', D.soft],
        ['muted', D.muted],
        ['ui-border', D.uiBorder],
        ['seal', D.seal],
        ['focus', D.focus],
        ['pine', D.pine],
      ]) {
        if (!darkBlock.includes(`--${varName}:${tok.hex}`)) {
          violations.push({ rule: 'WEB_DARK_TOKEN_DRIFT', file, detail: `dark --${varName} != ${tok.hex}` });
        }
        if (!darkBlock.includes(`--${varName}-oklch:${tok.oklch}`)) {
          violations.push({ rule: 'WEB_OKLCH_TOKEN_DRIFT', file, detail: `dark --${varName}-oklch != ${tok.oklch}` });
        }
      }
    }

    // 4) Motion easing & duration SSOT alignment
    if (isHero && !css.includes(`--ease-ink:${M.easeInk}`)) {
      violations.push({ rule: 'WEB_MOTION_DRIFT', file, detail: `missing --ease-ink:${M.easeInk}` });
    }
    if (isRecruit && !css.includes(M.easeSeal)) {
      violations.push({ rule: 'WEB_MOTION_DRIFT', file, detail: `missing sealPress ${M.easeSeal}` });
    }

    // 5) Strict CSP: zero inline executable script (only application/ld+json allowed)
    for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const isJsonLd = /type=["']application\/ld\+json["']/i.test(attrs);
      if (!isJsonLd && body.trim().length > 0) {
        violations.push({ rule: 'WEB_CSP_INLINE_SCRIPT', file, detail: 'inline executable script detected' });
      }
    }
  }

  // 6) hero-staging.js MIDS timing constants parity & 12KB budget
  if (heroStagingJs) {
    const byteLen = Buffer.byteLength(heroStagingJs, 'utf8');
    if (byteLen > 12_288) {
      violations.push({ rule: 'WEB_BUNDLE_BUDGET', file: 'js/hero-staging.js', detail: `${byteLen}B > 12288B` });
    }
    const timingMatch = /var\s+T\s*=\s*\{([^}]+)\}/.exec(heroStagingJs)?.[1] ?? '';
    const expectedTiming = [
      ['a', M.anticipationMs],
      ['i', M.impactMs],
      ['s', M.settleMs],
      ['cd', M.cooldownMs],
      ['r', M.rippleMs],
      ['h', M.greetingHoldMs],
      ['t', M.toastResetMs],
      ['re', M.retriggerMs],
    ];
    for (const [k, val] of expectedTiming) {
      if (!new RegExp(`\\b${k}\\s*:\\s*${val}\\b`).test(timingMatch)) {
        violations.push({
          rule: 'WEB_JS_MOTION_DRIFT',
          file: 'js/hero-staging.js',
          detail: `T.${k} != ${val}`,
        });
      }
    }
  }

  // 7) frame-ancestors 'none' in _headers
  if (headersText && !headersText.includes("frame-ancestors 'none'")) {
    violations.push({ rule: 'WEB_CSP_FRAME_ANCESTORS', file: '_headers', detail: "missing frame-ancestors 'none'" });
  }

  return violations;
}
