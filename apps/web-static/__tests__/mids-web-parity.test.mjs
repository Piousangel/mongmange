// MIDS v1.2 Web <-> Mobile SSOT 1:1 Parity & Fail-Before-Fix Drift Audit Suite.
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { build } from '../scripts/build.mjs';
import {
  MIDS_WEB_COLORS,
  MIDS_WEB_MOTION,
  MIDS_WEB_VERSION,
  scanWebMidsDrift,
} from '../scripts/mids-web-tokens.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../..');
const MOBILE_TOKENS_SRC = readFileSync(
  join(REPO_ROOT, 'apps/mobile/src/design-system/midsTokens.ts'),
  'utf8',
);
const MOBILE_MOTION_SRC = readFileSync(
  join(REPO_ROOT, 'apps/mobile/src/design-system/midsMotion.ts'),
  'utf8',
);

const PAGES_ENV = {
  SITE_SCOPE: 'pages',
  PRIVACY_OFFICER: '시험상호',
  POLICY_EFFECTIVE_DATE: '2026-12-30',
};
const dirs = [];
const makeBuild = () => {
  const d = mkdtempSync(join(tmpdir(), 'web-mids-v12-'));
  dirs.push(d);
  const out = join(d, 'out');
  build({ env: PAGES_ENV, outDir: out });
  return { out, read: (p) => readFileSync(join(out, p), 'utf8') };
};
afterAll(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const built = makeBuild();

describe('1. MIDS v1.2 Web SSOT <-> Mobile SSOT (midsTokens.ts / midsMotion.ts) 1:1 Parity', () => {
  it('matches MIDS_VERSION and every Light/Dark hex + OKLCH token in apps/mobile/src/design-system/midsTokens.ts', () => {
    expect(MOBILE_TOKENS_SRC).toContain(`MIDS_VERSION = '${MIDS_WEB_VERSION}'`);

    for (const mode of ['light', 'dark']) {
      for (const [key, tok] of Object.entries(MIDS_WEB_COLORS[mode])) {
        if (tok.hex.startsWith('#')) {
          expect(MOBILE_TOKENS_SRC, `${mode}.${key} hex ${tok.hex}`).toContain(`hex: '${tok.hex}'`);
        }
        expect(MOBILE_TOKENS_SRC, `${mode}.${key} oklch ${tok.oklch}`).toContain(`oklch: '${tok.oklch}'`);
      }
    }
  });

  it('matches every MIDS_DURATIONS and MIDS_EASINGS constant in apps/mobile/src/design-system/midsMotion.ts', () => {
    const durationPairs = [
      ['anticipationQuick', MIDS_WEB_MOTION.anticipationMs],
      ['impactSquash', MIDS_WEB_MOTION.impactMs],
      ['settleSoft', MIDS_WEB_MOTION.settleMs],
      ['webHeroCooldown', MIDS_WEB_MOTION.cooldownMs],
      ['inkBloomWave', MIDS_WEB_MOTION.rippleMs],
      ['reducedFade', MIDS_WEB_MOTION.reducedMs],
      ['crossfade', MIDS_WEB_MOTION.crossfadeMs],
      ['webCopyCheckDraw', MIDS_WEB_MOTION.checkDrawMs],
      ['webRevealFade', MIDS_WEB_MOTION.revealMs],
      ['webToastReset', MIDS_WEB_MOTION.toastResetMs],
      ['webGreetingHold', MIDS_WEB_MOTION.greetingHoldMs],
      ['webCopyRetrigger', MIDS_WEB_MOTION.retriggerMs],
    ];
    for (const [name, ms] of durationPairs) {
      expect(MOBILE_MOTION_SRC, `MIDS_DURATIONS.${name} === ${ms}`).toMatch(
        new RegExp(`\\b${name}\\s*:\\s*${ms}\\b`),
      );
    }
    expect(MOBILE_MOTION_SRC).toContain('bezier: [0.22, 1, 0.36, 1]');
    expect(MOBILE_MOTION_SRC).toContain('bezier: [0.16, 0.84, 0.44, 1]');
    expect(MOBILE_MOTION_SRC).toContain('bezier: [0.34, 1.32, 0.64, 1]');
  });
});

describe('2. Fail-Before-Fix Synthetic Negative Controls (RED) -> Live Web Output (0 Violations GREEN)', () => {
  it('Negative Control: flags legacy pre-MIDS web hexes, missing OKLCH, drifted JS timers, inline scripts, and missing frame-ancestors', () => {
    const driftedHtml = `<!doctype html><html><head><meta name="theme-color" content="#EFE8DA"><style>:root{--paper:#EFE8DA;--card:#F7F3EA;--ink:#1B1A18;--seal:#7A2013}.box{box-shadow:0 10px 28px rgba(27,26,24,.045)}@media (prefers-color-scheme: dark){:root{--paper:#161513;--card:#201E1B;--ink:#F3EDE2;--seal:#F09483}}</style><script>window.__bad=1;</script></head><body></body></html>`;
    const driftedJs = 'var CD = 420; setTimeout(fn, 90); setTimeout(fn, 180); setTimeout(fn, 560);';
    const hits = scanWebMidsDrift({
      pages: [{ file: 'synthetic.html', html: driftedHtml, expectDark: true, isHero: true, isRecruit: true }],
      heroStagingJs: driftedJs,
      headersText: '/*\n  X-Content-Type-Options: nosniff\n',
    });
    const rules = new Set(hits.map((h) => h.rule));
    expect(rules.has('WEB_LEGACY_HEX_DRIFT')).toBe(true);
    expect(rules.has('WEB_LEGACY_SHADOW_DRIFT')).toBe(true);
    expect(rules.has('WEB_THEME_COLOR_DRIFT')).toBe(true);
    expect(rules.has('WEB_LIGHT_TOKEN_DRIFT')).toBe(true);
    expect(rules.has('WEB_DARK_TOKEN_DRIFT')).toBe(true);
    expect(rules.has('WEB_OKLCH_TOKEN_DRIFT')).toBe(true);
    expect(rules.has('WEB_MOTION_DRIFT')).toBe(true);
    expect(rules.has('WEB_CSP_INLINE_SCRIPT')).toBe(true);
    expect(rules.has('WEB_JS_MOTION_DRIFT')).toBe(true);
    expect(rules.has('WEB_CSP_FRAME_ANCESTORS')).toBe(true);
    expect(hits.length).toBeGreaterThanOrEqual(20);
  });

  it('Live Built Output (/, /en/, /recruit/, /en/recruit/, /try/, /en/try/, /facts/, /privacy/, hero-staging.js, _headers) has 0 MIDS drift violations', () => {
    const pages = [
      { file: 'index.html', html: built.read('index.html'), expectDark: true, isHero: true, isRecruit: false },
      { file: 'en/index.html', html: built.read('en/index.html'), expectDark: true, isHero: true, isRecruit: false },
      { file: 'recruit/index.html', html: built.read('recruit/index.html'), expectDark: true, isHero: false, isRecruit: true },
      { file: 'en/recruit/index.html', html: built.read('en/recruit/index.html'), expectDark: true, isHero: false, isRecruit: true },
      { file: 'try/index.html', html: built.read('try/index.html'), expectDark: false, isHero: false, isRecruit: false },
      { file: 'en/try/index.html', html: built.read('en/try/index.html'), expectDark: false, isHero: false, isRecruit: false },
      { file: 'facts/index.html', html: built.read('facts/index.html'), expectDark: false, isHero: false, isRecruit: false },
      { file: 'privacy/index.html', html: built.read('privacy/index.html'), expectDark: false, isHero: false, isRecruit: false },
    ];
    const heroStagingJs = built.read('js/hero-staging.js');
    const headersText = built.read('_headers');

    const violations = scanWebMidsDrift({ pages, heroStagingJs, headersText });
    expect(violations).toEqual([]);
    expect(statSync(join(built.out, 'js/hero-staging.js')).size).toBeLessThanOrEqual(12_288);
  });
});
