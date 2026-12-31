// MIDS v1.2 Web SSOT Bridge for mongmang.ink (apps/web-static).
// 1:1 synchronized with apps/mobile/src/design-system/midsTokens.ts & midsMotion.ts
// (verified automatically by __tests__/mids-web-parity.test.mjs).

export const MIDS_WEB_VERSION = '1.2.0';

export const MIDS_WEB_COLORS = {
  light: {
    paper: { hex: '#F6F0E4', oklch: 'oklch(0.9565 0.0172 84.59)' },
    paperDeep: { hex: '#EFE7D9', oklch: 'oklch(0.9305 0.0206 81.78)' },
    card: { hex: '#FCF9F2', oklch: 'oklch(0.9825 0.0098 87.47)' },
    ink: { hex: '#1F1B18', oklch: 'oklch(0.2256 0.0085 59.21)' },
    soft: { hex: '#433A31', oklch: 'oklch(0.3550 0.0197 67.12)' },
    muted: { hex: '#51463C', oklch: 'oklch(0.4022 0.0221 64.42)' },
    line: { hex: 'rgba(43,36,30,.28)', oklch: 'oklch(0.2662 0.0152 62.71 / 0.28)' },
    uiBorder: { hex: '#7A6D5E', oklch: 'oklch(0.5425 0.0279 71.17)' },
    seal: { hex: '#852618', oklch: 'oklch(0.4160 0.1321 31.34)' },
    focus: { hex: '#663F0E', oklch: 'oklch(0.4049 0.0814 66.72)' },
    pine: { hex: '#234D41', oklch: 'oklch(0.3860 0.0518 172.55)' },
    warmInkShadow: { hex: '#2B2219', oklch: 'oklch(0.2595 0.0211 66.67)' },
  },
  dark: {
    paper: { hex: '#121826', oklch: 'oklch(0.2103 0.0294 266.12)' },
    paperDeep: { hex: '#0C101B', oklch: 'oklch(0.1748 0.0238 268.54)' },
    card: { hex: '#1A2236', oklch: 'oklch(0.2546 0.0397 266.94)' },
    ribbonSolid: { hex: '#151C2D', oklch: 'oklch(0.2285 0.0348 266.57)' },
    ink: { hex: '#F3EDE0', oklch: 'oklch(0.9473 0.0184 86.15)' },
    soft: { hex: '#D6CEBE', oklch: 'oklch(0.8535 0.0235 84.59)' },
    muted: { hex: '#CAC1B0', oklch: 'oklch(0.8136 0.0254 83.41)' },
    line: { hex: 'rgba(243,237,224,.22)', oklch: 'oklch(0.9473 0.0184 86.15 / 0.22)' },
    uiBorder: { hex: '#8A93A6', oklch: 'oklch(0.6623 0.0301 265.35)' },
    seal: { hex: '#FAA99A', oklch: 'oklch(0.8098 0.0988 30.90)' },
    focus: { hex: '#E3BF85', oklch: 'oklch(0.8227 0.0854 79.05)' },
    pine: { hex: '#8CD1BA', oklch: 'oklch(0.8082 0.0772 171.38)' },
    warmInkShadow: { hex: '#070A12', oklch: 'oklch(0.1456 0.0183 266.78)' },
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
