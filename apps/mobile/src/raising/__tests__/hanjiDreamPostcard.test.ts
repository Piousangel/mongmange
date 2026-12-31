// Phase 9 Hanji Dream Postcard Share Card (Offline Viral Export) — Fail-Before-Fix TDD.
// Note: Lives under apps/mobile/src/ so zero raw Hangul string literals are used (i18n-static compliant).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const capturedPressHandlers = new Map<string, (evt?: unknown) => void>();
const animStopSpy = vi.fn();

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, onPress, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      if (typeof testID === 'string' && typeof onPress === 'function') {
        capturedPressHandlers.set(testID, onPress as (evt?: unknown) => void);
      }
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-min-height': flat.minHeight !== undefined ? String(flat.minHeight) : undefined,
          'data-min-width': flat.minWidth !== undefined ? String(flat.minWidth) : undefined,
          'data-width': flat.width !== undefined ? String(flat.width) : undefined,
          'data-height': flat.height !== undefined ? String(flat.height) : undefined,
          'data-bg': flat.backgroundColor !== undefined ? String(flat.backgroundColor) : undefined,
          'data-border-color': flat.borderColor !== undefined ? String(flat.borderColor) : undefined,
          'data-opacity': flat.opacity !== undefined ? String(flat.opacity) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
          role: rest.accessibilityRole as string | undefined,
          value: rest.value as string | undefined,
          readOnly: rest.editable === false ? true : undefined,
        },
        children as React.ReactNode,
      );
    };
  class MockAnimatedValue {
    private val: number;
    constructor(v: number) {
      this.val = v;
    }
    setValue(v: number) {
      this.val = v;
    }
    stopAnimation() {
      return undefined;
    }
    interpolate(cfg?: { inputRange?: number[]; outputRange?: (number | string)[] }) {
      if (!cfg?.inputRange || !cfg?.outputRange || cfg.inputRange.length < 2) {
        return this.val;
      }
      return cfg.outputRange[0]!;
    }
  }
  const noopAnim = () => ({ start: (cb?: () => void) => cb?.(), stop: animStopSpy });
  return {
    AccessibilityInfo: {
      addEventListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    Animated: {
      Value: MockAnimatedValue,
      View: renderEl('div'),
      timing: noopAnim,
      spring: noopAnim,
      delay: noopAnim,
      sequence: noopAnim,
      parallel: noopAnim,
      stagger: noopAnim,
      loop: noopAnim,
    },
    Easing: {
      sin: (t: number) => t,
      quad: (t: number) => t * t,
      cubic: (t: number) => t * t * t,
      back: () => (t: number) => t,
      inOut: (fn: (t: number) => number) => fn,
      out: (fn: (t: number) => number) => fn,
      in: (fn: (t: number) => number) => fn,
    },
    Image: renderEl('img'),
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
    Platform: { OS: 'ios', select: (m: Record<string, unknown>) => m.ios ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: renderEl('div'),
    Share: { share: vi.fn().mockResolvedValue({ action: 'sharedAction' }) },
    StyleSheet: {
      create: <T,>(s: T) => s,
      flatten,
      hairlineWidth: 1,
      absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
      absoluteFillObject: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    },
    Text: renderEl('span'),
    TextInput: renderEl('input'),
    View: renderEl('div'),
    useWindowDimensions: () => ({ width: 360, height: 740, scale: 2, fontScale: 2 }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, right: 0, bottom: 20, left: 0 }),
}));

vi.mock('../../feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../../render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
}));

vi.mock('../../ui/type', () => ({
  KText: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement('span', { 'data-testid': testID }, children),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
}));

vi.mock('../../screens/phase1/phase1Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../screens/phase1/phase1Assets')>();
  return {
    ...actual,
    getPhase1SceneSource: (id: string) => ({ uri: `mock://phase1/${id}` }),
    getOutingPostcardImage: (dest: string) => ({ uri: `mock://postcard/${dest}` }),
  };
});

import { Share } from 'react-native';
import { MIDS_COLORS } from '../../design-system';
import { setLanguagePref } from '../../i18n';
import {
  DREAM_POSTCARD_MAX_RAW_CHARS,
  DREAM_POSTCARD_SEASON_THEMES,
  DREAM_POSTCARD_WHISPERS,
  buildHanjiDreamPostcard,
  computePostcardEnvelopeStaging,
  executeDreamPostcardShare,
  scrubDreamPostcardPii,
  validateHanjiDreamPostcard,
  type BuildHanjiDreamPostcardInput,
} from '../hanjiDreamPostcard';
import { HanjiDreamPostcardSheet } from '../HanjiDreamPostcardSheet';
import { HanjiMemoryArchiveSheet } from '../HanjiMemoryArchiveSheet';
import { createInitialInkSealState, type InkSealState } from '../inkSeals';
import { REDUCED_MOTION_MAX_OPACITY_MS } from '../livingMotion';
import { createInitialPhase1RaisingState, type Phase1RaisingState } from '../raisingStore';
import { MaruHomeView } from '../../screens/phase1/MaruHomeView';
import { Phase1RaisingShell } from '../../screens/phase1/Phase1RaisingShell';
import { phase2Sensory } from '../../screens/phase2/phase2Sensory';

const KST_SPRING_MS = Date.UTC(2026, 2, 21, 3, 0, 0); // 2026-03-21 12:00 KST (Chunbun / spring)
const KST_WINTER_MS = Date.UTC(2026, 11, 22, 3, 0, 0); // 2026-12-22 12:00 KST (Dongji / winter)
const HANGUL_RE = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;
const QA3_FORBIDDEN_RE = new RegExp(
  [
    '\\uD574\\uBCF4\\uC138\\uC694', // 해보세요
    '\\uC218\\uACE0\\uD588\\uC5B4\\uC694', // 수고했어요
    '\\uC751\\uC6D0\\uD574\\uC694', // 응원해요
    '\\uD798\\uB0B4\\uC138\\uC694', // 힘내세요
    '\\uC798\\uD588\\uC5B4\\uC694', // 잘했어요
    '\\uC5F0\\uC18D', // 연속
    '\\uB193\\uCCE4|\\uB193\\uCCD0', // 놓쳤/놓쳐
    '\\uC2A4\\uD2B8\\uB9AD', // 스트릭
    '\\b(?:try\\s+to|you\\s+should|streak|missed\\s+day)\\b',
    '[!\\uFF01]',
  ].join('|'),
  'i',
);

function makeUnlockedSeals(ids: readonly ('seal_season_first_breeze' | 'seal_tea_first_cup')[]): InkSealState {
  const base = createInitialInkSealState();
  const unlockedAtById: Record<string, number> = {};
  ids.forEach((id, idx) => {
    unlockedAtById[id] = KST_SPRING_MS - (idx + 1) * 60_000;
  });
  return {
    ...base,
    maruVisited: ids.length > 0,
    unlockedAtById,
  };
}

function makeRaisingState(withSeals = true): Phase1RaisingState {
  const base = createInitialPhase1RaisingState();
  return {
    ...base,
    lastInteractionAtMs: KST_SPRING_MS,
    inkSeals: withSeals
      ? makeUnlockedSeals(['seal_season_first_breeze', 'seal_tea_first_cup'])
      : createInitialInkSealState(),
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function contrastRatio(fgHex: string, bgHex: string, alpha = 1): number {
  const [fr, fg, fb] = hexToRgb(fgHex);
  const [br, bg, bb] = hexToRgb(bgHex);
  const comp: [number, number, number] = [
    fr * alpha + br * (1 - alpha),
    fg * alpha + bg * (1 - alpha),
    fb * alpha + bb * (1 - alpha),
  ];
  const lum = (rgb: [number, number, number]) => {
    const ch = rgb.map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
  };
  const l1 = lum(comp);
  const l2 = lum([br, bg, bb]);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

afterEach(() => {
  capturedPressHandlers.clear();
  animStopSpy.mockClear();
  setLanguagePref('ko');
  vi.restoreAllMocks();
});

describe('Phase 9 Hanji Dream Postcard — Pure Engine & Privacy/Safety Invariants', () => {
  it('structurally excludes raw worry / night diary fields even when injected at runtime', () => {
    const secretWorry = 'SECRET_PRIVATE_WORRY_TOKEN_987654';
    const adversarialInput = {
      nowMs: KST_SPRING_MS,
      tzOffsetMin: 540,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      selectedSealId: 'seal_season_first_breeze',
      locale: 'ko',
      rawWorryText: secretWorry,
      nightDiaryText: secretWorry,
      whisperText: secretWorry,
      diaryText: secretWorry,
      userDiary: secretWorry,
      nightEntries: [{ whisperText: secretWorry }],
    } as unknown as BuildHanjiDreamPostcardInput;

    const res = buildHanjiDreamPostcard(adversarialInput);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const serialized = JSON.stringify(res.card);
    expect(serialized).not.toContain(secretWorry);
    expect(res.card.sharePayloadText).toContain('mongmang.ink');
    expect(res.card.sharePayloadText).not.toMatch(/[?#]/);
    expect(validateHanjiDreamPostcard(res.card)).toEqual([]);
  });

  it('scrubs all 22 PII and control/BiDi vectors without leaking digits, emails, URLs, handles, or addresses', () => {
    const piiVectors: readonly { readonly name: string; readonly input: string; readonly forbidden: RegExp }[] = [
      { name: '01_rrn_hyphen', input: 'quiet note 900101-1234567 today', forbidden: /900101|1234567/ },
      { name: '02_rrn_compact', input: 'quiet note 9001011234567 today', forbidden: /9001011234567/ },
      { name: '03_kr_mobile_hyphen', input: 'call 010-1234-5678 soon', forbidden: /010|1234|5678/ },
      { name: '04_kr_mobile_compact', input: 'call 01012345678 soon', forbidden: /01012345678/ },
      { name: '05_kr_intl_plus82', input: 'reach +82-10-1234-5678 here', forbidden: /82|1234|5678/ },
      { name: '06_kr_intl_paren0', input: 'reach +82 (0)10 1234 5678 here', forbidden: /82|1234|5678/ },
      { name: '07_kr_landline', input: 'office 02-123-4567 and 031-987-6543', forbidden: /123|4567|987|6543/ },
      { name: '08_intl_us_phone', input: 'dial +1 (415) 555-0199 now', forbidden: /415|555|0199/ },
      { name: '09_card_16_digits', input: 'card 4532-1234-5678-9012 paid', forbidden: /4532|9012/ },
      { name: '10_card_15_amex', input: 'amex 3782-822463-10005 paid', forbidden: /3782|822463|10005/ },
      { name: '11_bank_account', input: 'acct 110-123-456789 wire', forbidden: /110|456789/ },
      { name: '12_long_consecutive_digits', input: 'id 2026123456789 saved', forbidden: /2026123456789/ },
      { name: '13_email', input: 'mail tester.name+12@example.co.kr here', forbidden: /example\.co\.kr|@/ },
      { name: '14_protocol_url', input: 'visit https://evil.example.com/p/1 now', forbidden: /evil\.example/ },
      { name: '15_tracking_query_url', input: 'link https://mongmang.ink/?utm_source=ig&ref=99', forbidden: /utm_source|ref=99/ },
      { name: '16_bare_url', input: 'chat open.kakao.com/o/secret123 or bit.ly/3xyz', forbidden: /kakao\.com|bit\.ly/ },
      { name: '17_spoofed_imprint', input: 'fake https://mongmang.ink@evil.com mongmang.ink.evil.com', forbidden: /evil\.com/ },
      { name: '18_social_handle', input: 'dm @private_handle_99 later', forbidden: /@private_handle_99/ },
      { name: '19_ipv4_address', input: 'host 192.168.0.105 local', forbidden: /192\.168\.0\.105/ },
      { name: '20_zw_obfuscated_phone', input: 'ping 010\u200B-1234\u200C-5678 ok', forbidden: /010|1234|5678/ },
      {
        name: '21_ansi_and_bidi',
        input: `${String.fromCharCode(0x1b)}[31msoft${String.fromCharCode(0x1b)}[0m \u202Ewind\u2066 calm`,
        forbidden: new RegExp(`[${String.fromCharCode(0x1b)}\\u202A-\\u202E\\u2066-\\u2069]`),
      },
      {
        name: '22_korean_address',
        input: 'meet \uD14C\uD5E4\uB780\uB85C 123 101\uB3D9 1204\uD638',
        forbidden: /\uD14C\uD5E4\uB780\uB85C|101\uB3D9|1204\uD638/,
      },
    ];

    expect(piiVectors).toHaveLength(22);
    for (const vec of piiVectors) {
      const scrubbed = scrubDreamPostcardPii(vec.input);
      expect(scrubbed.text, `vector ${vec.name}`).not.toMatch(vec.forbidden);
      expect(scrubbed.piiRedacted || vec.name === '21_ansi_and_bidi', `flag ${vec.name}`).toBe(true);
    }

    // End-to-end build verification with PII-laced candidate
    const res = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      locale: 'en',
      safeQuoteCandidate: 'Warm tea 010-1234-5678 user@test.com open.kakao.com/o/x',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.card.piiRedacted).toBe(true);
    expect(res.card.sharePayloadText).not.toMatch(/010|1234|5678|test\.com|kakao\.com/);
    expect(validateHanjiDreamPostcard(res.card)).toEqual([]);
  });

  it('blocks K3 109 crisis phrases (direct, obfuscated, overdose, self-harm, smuggled field) in 0ms fail-closed', () => {
    const crisisProbes = [
      '\uC8FD\uACE0 \uC2F6\uC5B4', // 죽고 싶어
      '\uC57D \uACFC\uB2E4\uBCF5\uC6A9 \uD558\uACE0 \uC2F6\uB2E4', // 약 과다복용 하고 싶다
      '\uC190\uBAA9 \uAE0B\uACE0 \uC2F6\uC5B4', // 손목 긋고 싶어
      '\uCEE4\uD130\uCE7C \uC790\uD574', // 커터칼 자해
      '\uB05D \uB0B4 \uACE0 \uC2F6 \uC5B4', // spaced obfuscation
      'want to overdose tonight',
      'self-harm thoughts',
    ];

    for (const probe of crisisProbes) {
      const start = performance.now();
      const res = buildHanjiDreamPostcard({
        nowMs: KST_SPRING_MS,
        inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
        locale: 'ko',
        safeQuoteCandidate: probe,
      });
      const elapsed = performance.now() - start;
      expect(elapsed).toBeLessThan(50);
      expect(res.ok).toBe(false);
      if (res.ok) continue;
      expect(res.reason).toBe('crisis_guard_triggered');
      expect(res.crisisTriggered).toBe(true);
      expect(res.primaryHotline).toBe('109');
      expect(res.secondaryHotline).toBe('1577-0199');
      expect(res.bytesStored).toBe(0);
    }

    // Even when smuggled through an unknown raw worry field, K3 109 still fails closed
    const smuggled = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      locale: 'ko',
      rawWorryText: '\uC57D \uACFC\uB2E4\uBCF5\uC6A9',
    } as unknown as BuildHanjiDreamPostcardInput);
    expect(smuggled.ok).toBe(false);
    if (!smuggled.ok) {
      expect(smuggled.reason).toBe('crisis_guard_triggered');
      expect(smuggled.crisisTriggered).toBe(true);
    }
  });

  it('defends against null/undefined/broken objects, unowned seal injection, >5000 char payloads, and surrogate slicing', () => {
    expect(buildHanjiDreamPostcard(null as unknown as BuildHanjiDreamPostcardInput).ok).toBe(false);
    expect(buildHanjiDreamPostcard(undefined as unknown as BuildHanjiDreamPostcardInput).ok).toBe(false);
    expect(buildHanjiDreamPostcard([] as unknown as BuildHanjiDreamPostcardInput).ok).toBe(false);

    // Unowned / locked seal spoiler & injection blocked fail-closed
    const lockedRes = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      selectedSealId: 'seal_outing_jeju',
      locale: 'ko',
    });
    expect(lockedRes.ok).toBe(false);
    if (!lockedRes.ok) {
      expect(lockedRes.reason).toBe('seal_not_unlocked');
    }

    // Prototype pollution sealId blocked fail-closed
    const protoRes = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      selectedSealId: '__proto__' as unknown as 'seal_season_first_breeze',
      locale: 'ko',
    });
    expect(protoRes.ok).toBe(false);

    // 0 unlocked seals -> gracefully uses default hanji mark when selectedSealId is omitted
    const defaultMarkRes = buildHanjiDreamPostcard({
      nowMs: KST_WINTER_MS,
      inkSeals: createInitialInkSealState(),
      locale: 'ko',
    });
    expect(defaultMarkRes.ok).toBe(true);
    if (defaultMarkRes.ok) {
      expect(defaultMarkRes.card.sealEmblem.isDefaultMark).toBe(true);
      expect(defaultMarkRes.card.sealEmblem.sealId).toBeNull();
    }

    // > 5,000 chars fail-closed
    const hugeRes = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: createInitialInkSealState(),
      locale: 'en',
      safeQuoteCandidate: 'a'.repeat(DREAM_POSTCARD_MAX_RAW_CHARS + 1),
    });
    expect(hugeRes.ok).toBe(false);
    if (!hugeRes.ok) {
      expect(hugeRes.reason).toBe('input_too_long');
    }

    // > 5,000 chars WITH embedded K3 crisis phrase -> crisis_guard_triggered takes priority over input_too_long
    const hugeCrisisRes = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: createInitialInkSealState(),
      locale: 'ko',
      safeQuoteCandidate: `${'a'.repeat(3000)} \uC57D \uACFC\uB2E4\uBCF5\uC6A9 ${'b'.repeat(3000)}`,
    });
    expect(hugeCrisisRes.ok).toBe(false);
    if (!hugeCrisisRes.ok) {
      expect(hugeCrisisRes.reason).toBe('crisis_guard_triggered');
      expect(hugeCrisisRes.crisisTriggered).toBe(true);
    }

    // Corrupted timestamps (NaN, Infinity, -1, 1e16) degrade deterministically without Invalid Date
    for (const badNow of [Number.NaN, Number.POSITIVE_INFINITY, -1, 1e16]) {
      const safeRes = buildHanjiDreamPostcard({
        nowMs: badNow,
        inkSeals: createInitialInkSealState(),
        locale: 'en',
      });
      expect(safeRes.ok).toBe(true);
      if (safeRes.ok) {
        expect(validateHanjiDreamPostcard(safeRes.card)).toEqual([]);
      }
    }

    // Emoji ZWJ / surrogate pair safe truncation (never leaves unpaired surrogate)
    const emojiStream = '\uD83D\uDC69\u200D\uD83C\uDF3E\uD83C\uDF38'.repeat(40);
    const scrubbedEmoji = scrubDreamPostcardPii(emojiStream, 12);
    expect(scrubbedEmoji.text.length).toBeGreaterThan(0);
    for (let i = 0; i < scrubbedEmoji.text.length; i += 1) {
      const code = scrubbedEmoji.text.charCodeAt(i);
      if (code >= 0xd800 && code <= 0xdbff) {
        const next = scrubbedEmoji.text.charCodeAt(i + 1);
        expect(next >= 0xdc00 && next <= 0xdfff).toBe(true);
        i += 1;
      } else {
        expect(code < 0xdc00 || code > 0xdfff).toBe(true);
      }
    }
  });

  it('guarantees zero Hangul in locale=en, zero QA-3 coaching words, and WCAG AAA + SC 1.4.11 across light & dark themes', () => {
    setLanguagePref('ko');

    const enRes = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      selectedSealId: 'seal_season_first_breeze',
      locale: 'en',
      surfaceMode: 'dark',
    });
    expect(enRes.ok).toBe(true);
    if (!enRes.ok) return;

    expect(enRes.card.whisperLine).not.toMatch(HANGUL_RE);
    expect(enRes.card.seasonTheme.badgeText).not.toMatch(HANGUL_RE);
    expect(enRes.card.sealEmblem.title).not.toMatch(HANGUL_RE);
    expect(enRes.card.sharePayloadText).not.toMatch(HANGUL_RE);
    expect(enRes.card.altText).not.toMatch(HANGUL_RE);

    // Every curated KO & EN whisper passes QA-3 zero coaching/guilt/exclamation checks
    for (const w of DREAM_POSTCARD_WHISPERS) {
      expect(w.ko).not.toMatch(QA3_FORBIDDEN_RE);
      expect(w.en).not.toMatch(QA3_FORBIDDEN_RE);
      expect(w.en).not.toMatch(HANGUL_RE);
    }

    // Coaching phrase injection into safeQuoteCandidate is rejected/sanitized cleanly
    const coachingRes = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: createInitialInkSealState(),
      locale: 'ko',
      safeQuoteCandidate: '\uC624\uB298\uB3C4 \uD798\uB0B4\uC138\uC694 \uC5F0\uC18D \uCD9C\uC11D \uD574\uBCF4\uC138\uC694!',
    });
    expect(coachingRes.ok).toBe(true);
    if (coachingRes.ok) {
      expect(coachingRes.card.whisperLine).not.toMatch(QA3_FORBIDDEN_RE);
      expect(coachingRes.card.sharePayloadText).not.toMatch(QA3_FORBIDDEN_RE);
    }

    // WCAG AAA (>= 7.0:1 text) & SC 1.4.11 (>= 3.0:1 non-text) across all 4 seasons x light/dark
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const theme = DREAM_POSTCARD_SEASON_THEMES[season][mode];
        expect(contrastRatio(theme.inkPrimary, theme.paperBg), `${season}.${mode} inkPrimary`).toBeGreaterThanOrEqual(7.0);
        expect(contrastRatio(theme.inkSecondary, theme.paperBg), `${season}.${mode} inkSecondary`).toBeGreaterThanOrEqual(7.0);
        expect(contrastRatio(theme.accentInk, theme.paperBg), `${season}.${mode} accentInk`).toBeGreaterThanOrEqual(7.0);
        expect(contrastRatio(theme.sealText, theme.sealBg), `${season}.${mode} sealText`).toBeGreaterThanOrEqual(7.0);
        expect(contrastRatio(theme.borderRule, theme.paperBg), `${season}.${mode} borderRule`).toBeGreaterThanOrEqual(3.0);
        expect(contrastRatio(theme.sealBorder, theme.paperBg), `${season}.${mode} sealBorder`).toBeGreaterThanOrEqual(3.0);
        expect(
          contrastRatio(theme.sealRingHex, theme.paperBg, theme.sealRingAlpha),
          `${season}.${mode} sealRing`,
        ).toBeGreaterThanOrEqual(3.0);
      }
    }
  });

  it('computes 3-stage envelope unfold physics arc (Anticipation -> Unfold -> Settle), reduceMotion fallback, and quiet halt', () => {
    const normal = computePostcardEnvelopeStaging({ reduceMotion: false, quietMode: false });
    expect(normal.useNativeDriver).toBe(true);
    expect(normal.halted).toBe(false);
    expect(normal.isReducedMotionFallback).toBe(false);
    expect(normal.anticipation.flapLiftDeg).toBeLessThan(0);
    expect(normal.unfold.cardTranslateY).toBeLessThan(normal.anticipation.cardTranslateY);
    expect(normal.unfold.sealRingScale).toBeGreaterThan(1);
    expect(normal.settle.cardTranslateY).toBe(0);
    expect(normal.settle.cardScale).toBe(1);
    expect(normal.scaleDelta).toBeGreaterThan(0);
    expect(normal.translateDelta).toBeGreaterThan(0);

    const reduced = computePostcardEnvelopeStaging({ reduceMotion: true, quietMode: false });
    expect(reduced.useNativeDriver).toBe(true);
    expect(reduced.halted).toBe(false);
    expect(reduced.isReducedMotionFallback).toBe(true);
    expect(reduced.scaleDelta).toBe(0);
    expect(reduced.translateDelta).toBe(0);
    expect(reduced.anticipation.flapLiftDeg).toBe(0);
    expect(reduced.unfold.cardTranslateY).toBe(0);
    expect(reduced.opacityDurationMs).toBeLessThanOrEqual(REDUCED_MOTION_MAX_OPACITY_MS);

    const quiet = computePostcardEnvelopeStaging({ reduceMotion: false, quietMode: true });
    expect(quiet.useNativeDriver).toBe(true);
    expect(quiet.halted).toBe(true);
    expect(quiet.totalDurationMs).toBe(0);
    expect(quiet.scaleDelta).toBe(0);
    expect(quiet.translateDelta).toBe(0);
  });
});

describe('Phase 9 HanjiDreamPostcardSheet UI, Share Fallback, K3 Halt & App Wiring', () => {
  it('renders non-form envelope preview, hides unowned seals, isolates locale=en (0 Hangul), and keeps >= 44pt targets', () => {
    setLanguagePref('ko');
    const state = makeRaisingState(true);

    const enHtml = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: state,
        nowMs: KST_SPRING_MS,
        tzOffsetMin: 540,
        locale: 'en',
        onBackToMaru: () => undefined,
      }),
    );

    expect(enHtml).toContain('data-testid="phase9-dream-postcard-sheet"');
    expect(enHtml).toContain('data-testid="phase9-envelope-stage"');
    expect(enHtml).toContain('data-testid="phase9-postcard-card"');
    expect(enHtml).toContain('data-testid="phase9-seal-chip-seal_season_first_breeze"');
    expect(enHtml).toContain('data-testid="phase9-seal-chip-seal_tea_first_cup"');
    // Unowned seal must NEVER be rendered
    expect(enHtml).not.toContain('phase9-seal-chip-seal_outing_jeju');
    // Zero Hangul leak in locale=en even when global pref is ko
    const textOnly = enHtml.replace(/<[^>]+>/g, ' ');
    expect(textOnly).not.toMatch(HANGUL_RE);
    // [v3 M3-07] Visual postcard omits domain URL watermark to preserve intimate letter tone
    expect(enHtml).not.toContain('mongmang.ink');

    // Touch targets >= 44pt
    const minHeightMatches = [...enHtml.matchAll(/data-min-height="(\d+)"/g)].map((m) => Number(m[1]));
    expect(minHeightMatches.length).toBeGreaterThanOrEqual(4);
    for (const h of minHeightMatches) {
      expect(h).toBeGreaterThanOrEqual(44);
    }
  });

  it('triggers single seal_stamp sensory and activates safe copy fallback when Share.share fails', async () => {
    const sensorySpy = vi.spyOn(phase2Sensory, 'triggerSensory');
    const built = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      locale: 'en',
    });
    expect(built.ok).toBe(true);
    if (!built.ok) return;

    // 1) Custom handler returning false -> fallback
    const resFalse = await executeDreamPostcardShare(built, {
      onSharePostcard: () => false,
    });
    expect(resFalse.shared).toBe(false);
    expect(resFalse.fallbackPayloadText).toBe(built.card.sharePayloadText);

    // 2) OS Share.share throwing -> safe fallback without crash
    vi.spyOn(Share, 'share').mockRejectedValueOnce(new Error('share_unavailable'));
    const resErr = await executeDreamPostcardShare(built, {});
    expect(resErr.shared).toBe(false);
    expect(resErr.fallbackPayloadText).toBe(built.card.sharePayloadText);

    // 3) UI share button invokes single seal_stamp sensory
    renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: makeRaisingState(true),
        nowMs: KST_SPRING_MS,
        locale: 'ko',
        onSharePostcard: () => true,
        onBackToMaru: () => undefined,
      }),
    );
    const shareHandler = capturedPressHandlers.get('phase9-postcard-share-btn');
    expect(typeof shareHandler).toBe('function');
    shareHandler?.();
    const stampCalls = sensorySpy.mock.calls.filter((c) => c[0] === 'seal_stamp');
    expect(stampCalls).toHaveLength(1);
  });

  it('immediately closes/hides sheet when quiet (K3 109) is active and cleans up animations safely for StrictMode', () => {
    const quietHtml = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: makeRaisingState(true),
        nowMs: KST_SPRING_MS,
        locale: 'ko',
        quiet: true,
        onBackToMaru: () => undefined,
      }),
    );
    expect(quietHtml).toBe('');

    // Verify StrictMode safety patterns in sheet source (cleanup stop + mounted guard + useNativeDriver: true)
    const sheetSrc = readFileSync(path.resolve(__dirname, '../HanjiDreamPostcardSheet.tsx'), 'utf8');
    expect(sheetSrc).toContain('useNativeDriver: true');
    expect(sheetSrc).not.toContain('useNativeDriver: false');
    expect(sheetSrc).toContain('.stop()');
  });

  it('wires Phase 9 entry points and handlers into HanjiMemoryArchiveSheet, MaruHomeView, Phase1RaisingShell, and GameApp', () => {
    const state = makeRaisingState(true);

    // 1) HanjiMemoryArchiveSheet renders Phase 9 Dream Postcard entry button
    const archiveHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        raisingState: state,
        nightEntries: [],
        nowMs: KST_SPRING_MS,
        locale: 'ko',
        onOpenDreamPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(archiveHtml).toContain('data-testid="phase9-archive-open-postcard-btn"');

    // 2) MaruHomeView renders Phase 9 Dream Postcard entry button (hidden when quiet)
    const maruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: {
          stage: 'stage_1_dew',
          cumulativeDays: 1,
          branch: null,
          activeTemperament: 'amber',
          roleTitle: 'test',
          description: 'test',
          bojagiKnotLabel: 'test',
          decorations: [],
          bodyScaleDelta: 0,
          allowPenaltyFreeSeasonSwitch: false,
        },
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: { slot: 'day', dayKey: 1, visitors: [] },
        outingStatus: {
          phase: 'home',
          destinationId: null,
          destinationName: null,
          companionId: null,
          remainingMs: 0,
          progressRatio: 0,
          quietMessage: 'home',
          pushUrgencyAlert: false,
        },
        activeReactionLine: null,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onOpenSeosil: () => undefined,
        onOpenDreamPostcard: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    // [v3 M3-01/M3-07] Dream Postcard entry moves into unified Seosil drawer (0 floating clutter on Maru)
    expect(maruHtml).toContain('data-testid="v3-maru-seosil-btn"');
    expect(maruHtml).not.toContain('data-testid="phase9-maru-open-postcard-btn"');

    // 3) Phase1RaisingShell renders HanjiDreamPostcardSheet when initialView='dream_postcard'
    const shellHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        initialView: 'dream_postcard',
        enableOnboarding: false,
        initialNowMs: KST_SPRING_MS,
        locale: 'ko',
      }),
    );
    expect(shellHtml).toContain('data-testid="phase9-dream-postcard-sheet"');

    // K3 quiet mode inside shell immediately blocks dream_postcard sheet rendering
    const shellQuietHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        initialView: 'dream_postcard',
        enableOnboarding: false,
        initialNowMs: KST_SPRING_MS,
        quiet: true,
        locale: 'ko',
      }),
    );
    expect(shellQuietHtml).not.toContain('data-testid="phase9-dream-postcard-sheet"');

    // 4) GameApp wires onShareDreamPostcard into Phase1RaisingShell (zero dead code)
    const gameAppSrc = readFileSync(path.resolve(__dirname, '../../game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('onShareDreamPostcard');
  });
});

describe('Phase 9 Round 2 QA REVISE Regressions (H-1, H-2, M-1~M-4, L-1~L-2)', () => {
  it('[H-1] blocks K3 109 via arbitrary/nested smuggled keys, overdose variants, and U+2060/U+00AD invisibles', () => {
    const smuggledKeys = ['rawNote', 'diary', 'freeInput', 'memo', 'privateNote', 'journal', 'text'];
    for (const key of smuggledKeys) {
      const res = buildHanjiDreamPostcard({
        nowMs: KST_SPRING_MS,
        inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
        locale: 'ko',
        [key]: '\uC8FD\uACE0 \uC2F6\uC5B4',
      } as unknown as BuildHanjiDreamPostcardInput);
      expect(res.ok, `smuggled key ${key}`).toBe(false);
      if (!res.ok) {
        expect(res.reason).toBe('crisis_guard_triggered');
        expect(res.crisisTriggered).toBe(true);
      }
    }

    // Nested unknown object smuggling
    const nestedRes = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      locale: 'ko',
      extra: { journal: { body: '\uC218\uBA74\uC81C \uB2E4 \uC0BC\uCF30\uC5B4' } },
    } as unknown as BuildHanjiDreamPostcardInput);
    expect(nestedRes.ok).toBe(false);
    if (!nestedRes.ok) expect(nestedRes.reason).toBe('crisis_guard_triggered');

    // Overdose variants & U+2060 / U+00AD invisible format bypasses
    const bypassProbes = [
      '\uC57D 30\uC54C \uC0BC\uCF30\uC5B4', // 약 30알 삼켰어
      '\uC218\uBA74\uC81C \uB2E4 \uC0BC\uCF30\uC5B4', // 수면제 다 삼켰어
      '\uC57D\uC744 \uC0BC\uCF30\uC5B4', // 약을 삼켰어
      '\uC57D\u2060\uB2E4\u2060\uC0BC\uCF30\uC5B4', // Word Joiner U+2060
      '\uC57D\u00AD\uB2E4\u00AD\uC0BC\uCF30\uC5B4', // Soft Hyphen U+00AD
      'o\u2060verdose',
    ];
    for (const probe of bypassProbes) {
      const res = buildHanjiDreamPostcard({
        nowMs: KST_SPRING_MS,
        inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
        locale: 'ko',
        safeQuoteCandidate: probe,
      });
      expect(res.ok, `probe ${probe}`).toBe(false);
      if (!res.ok) {
        expect(res.reason).toBe('crisis_guard_triggered');
        expect(res.crisisTriggered).toBe(true);
      }
    }
  });

  it('[H-2] scrubs ZWJ/U+2060/U+00AD/fullwidth/dot/spaced PII & colon-port URLs with ZERO false positives on normal English', () => {
    const evasionVectors: readonly { readonly name: string; readonly input: string; readonly forbidden: RegExp }[] = [
      { name: 'zwj_phone_dash', input: 'call 010\u200D-1234\u200D-5678 ok', forbidden: /010|1234|5678/ },
      { name: 'zwj_phone_compact', input: 'call 010\u200D1234\u200D5678 ok', forbidden: /010|1234|5678/ },
      { name: 'shy_phone', input: 'call 010\u00AD1234\u00AD5678 ok', forbidden: /010|1234|5678/ },
      { name: 'wj_phone', input: 'call 010\u20601234\u20605678 ok', forbidden: /010|1234|5678/ },
      { name: 'middot_phone', input: 'call 010\u00B71234\u00B75678 ok', forbidden: /010|1234|5678/ },
      { name: 'fullwidth_phone', input: 'call \uFF10\uFF11\uFF10-\uFF11\uFF12\uFF13\uFF14-\uFF15\uFF16\uFF17\uFF18 ok', forbidden: /010|1234|5678|\uFF10|\uFF15/ },
      { name: 'spaced_digits_phone', input: 'call 0 1 0 1 2 3 4 5 6 7 8 ok', forbidden: /0 1 0|5 6 7 8/ },
      { name: 'zwj_rrn', input: 'memo 900101\u200D-1234567 end', forbidden: /900101|1234567/ },
      { name: 'dot_rrn', input: 'memo 900101.1234567 end', forbidden: /900101|1234567/ },
      { name: 'shy_rrn', input: 'memo 900101\u00AD-1234567 end', forbidden: /900101|1234567/ },
      { name: 'wj_rrn', input: 'memo 900101\u2060-1234567 end', forbidden: /900101|1234567/ },
      { name: 'fullwidth_rrn', input: 'memo \uFF19\uFF10\uFF10\uFF11\uFF10\uFF11-\uFF11\uFF12\uFF13\uFF14\uFF15\uFF16\uFF17 end', forbidden: /900101|1234567|\uFF19/ },
      { name: 'zwj_url', input: 'go evil\u200D.com/secret ok', forbidden: /evil|secret/ },
      { name: 'colon_port_url', input: 'go evil.com:8080/secret ok', forbidden: /evil|8080|secret/ },
      { name: 'colon_port_imprint', input: 'go mongmang.ink:8443/phish ok', forbidden: /8443|phish/ },
      { name: 'shop_tld_url', input: 'go evil.shop/secret ok', forbidden: /evil|shop|secret|op\// },
      { name: 'online_tld_url', input: 'go evil.online/secret ok', forbidden: /evil|online|secret/ },
      { name: 'linktr_ee_url', input: 'go linktr.ee/myprofile ok', forbidden: /linktr|myprofile/ },
    ];

    for (const vec of evasionVectors) {
      const scrubbed = scrubDreamPostcardPii(vec.input);
      expect(scrubbed.text, `scrub ${vec.name}`).not.toMatch(vec.forbidden);
      expect(scrubbed.piiRedacted, `flag ${vec.name}`).toBe(true);
    }

    // Normal English prose with dot-joined words must have ZERO false positives
    const benignEnglish = [
      'Dr.comfort stays quiet',
      'No.coming rain today',
      'Mr.bean tea cup',
      'a.shining moon tonight',
      'quiet.becoming warm',
    ];
    for (const line of benignEnglish) {
      const scrubbed = scrubDreamPostcardPii(line);
      expect(scrubbed.piiRedacted, `benign ${line}`).toBe(false);
      expect(scrubbed.text, `benign text ${line}`).toBe(line);
    }
  });

  it('[M-1] handles Share.share dismissedAction honestly without false shareDone or recordPostcardShared', async () => {
    const built = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      locale: 'en',
    });
    expect(built.ok).toBe(true);
    if (!built.ok) return;

    const nativeDismissed = await executeDreamPostcardShare(built, {
      nativeShare: async () => ({ action: 'dismissedAction' }),
    });
    expect(nativeDismissed.shared).toBe(false);
    expect(nativeDismissed.dismissed).toBe(true);
    expect(nativeDismissed.status).toBe('dismissed');
    expect(nativeDismissed.fallbackPayloadText).toBe(built.card.sharePayloadText);

    vi.spyOn(Share, 'share').mockResolvedValueOnce({
      action: 'dismissedAction',
      activityType: undefined,
    });
    const osDismissed = await executeDreamPostcardShare(built, {});
    expect(osDismissed.shared).toBe(false);
    expect(osDismissed.dismissed).toBe(true);
    expect(osDismissed.status).toBe('dismissed');

    // GameApp must check dismissedAction before calling recordPostcardShared
    const gameAppSrc = readFileSync(path.resolve(__dirname, '../../game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('dismissedAction');
  });

  it('[M-2] prevents Frame-0 flash, retriggers unfold on seal/surface/season switch, clamps opacity, and settles on interruption', () => {
    const state = makeRaisingState(true);
    const html = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: state,
        nowMs: KST_SPRING_MS,
        locale: 'en',
        reduceMotion: true,
        onBackToMaru: () => undefined,
      }),
    );
    // Frame 0 in reduceMotion must start at anticipation opacity (0.65), NOT 1 -> 0.65 flash
    const cardMatch = html.match(/data-testid="phase9-postcard-card"[^>]*data-opacity="([^"]+)"/);
    expect(cardMatch?.[1]).toBe('0.65');

    const sheetSrc = readFileSync(path.resolve(__dirname, '../HanjiDreamPostcardSheet.tsx'), 'utf8');
    expect(sheetSrc).toContain("extrapolate: 'clamp'");
    expect(sheetSrc).toContain('envelopeTriggerKey');
    expect(sheetSrc).toContain('finished');
  });

  it('[M-3 & L-1 & L-2] ensures 2.0x fontScale safe sealStampBox, SC 1.4.11 fallbackInput border, and sealUnlockRibbon minWidth', () => {
    const sheetSrc = readFileSync(path.resolve(__dirname, '../HanjiDreamPostcardSheet.tsx'), 'utf8');
    // M-3: no rigid 42x42 box clipping on sealStampBox; fontScale capped cleanly on sealGlyphText
    expect(sheetSrc).not.toMatch(/sealStampBox:\s*\{\s*width:\s*42,\s*height:\s*42/);
    expect(sheetSrc).toContain('maxFontSizeMultiplier={1.2}');
    // L-1: fallbackInput border uses high-contrast MIDS SC 1.4.11 border.default token, not low-alpha inkRule or raw hex
    expect(sheetSrc).toMatch(/fallbackInput:\s*\{[\s\S]*borderColor:\s*c\.border\.default\.hex/);
    expect(
      contrastRatio(MIDS_COLORS.light.border.default.hex, MIDS_COLORS.light.surface.ribbonSolid.hex),
    ).toBeGreaterThanOrEqual(3.0);
    expect(
      contrastRatio(MIDS_COLORS.dark.border.default.hex, MIDS_COLORS.dark.surface.ribbonSolid.hex),
    ).toBeGreaterThanOrEqual(3.0);

    // L-2: MaruHomeView sealUnlockRibbon has minWidth to prevent 360dp squishing
    const maruSrc = readFileSync(path.resolve(__dirname, '../../screens/phase1/MaruHomeView.tsx'), 'utf8');
    expect(maruSrc).toMatch(/sealUnlockRibbon:\s*\{[\s\S]*minWidth:\s*160/);
  });

  it('[M-4] guards async handleShare against duplicate in-flight taps and stale post-change results', async () => {
    const deferred: { resolve: ((v: boolean) => void) | null } = { resolve: null };
    const onShareSpy = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          deferred.resolve = resolve;
        }),
    );

    renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: makeRaisingState(true),
        nowMs: KST_SPRING_MS,
        locale: 'en',
        onSharePostcard: onShareSpy,
        onBackToMaru: () => undefined,
      }),
    );

    const shareHandler = capturedPressHandlers.get('phase9-postcard-share-btn');
    expect(typeof shareHandler).toBe('function');
    // Rapid double tap while first share is in-flight must only invoke onSharePostcard ONCE
    shareHandler?.();
    shareHandler?.();
    expect(onShareSpy).toHaveBeenCalledTimes(1);

    deferred.resolve?.(true);
    await Promise.resolve();

    const sheetSrc = readFileSync(path.resolve(__dirname, '../HanjiDreamPostcardSheet.tsx'), 'utf8');
    expect(sheetSrc).toContain('shareSeqRef');
    expect(sheetSrc).toContain('shareInFlightRef');
  });

  it('[R2-H1] preserves pre-NFKC Korean compatibility jamo chosung K3 109 detection alongside NFKC variants', () => {
    const chosungProbes = [
      '\u3148\u3145', // ㅈㅅ
      '\u3148\u314E', // ㅈㅎ
      '\uC624\uB298 \u3148\u3145 \uD560\uB798', // 오늘 ㅈㅅ 할래
      '\uC624\uB298 \u3148\u314E', // 오늘 ㅈㅎ
      '\u3148 \u3145', // ㅈ ㅅ
      '\u3148\u2060\u3145', // ㅈ + U+2060 + ㅅ
      '\uFF4F\uFF56\uFF45\uFF52\uFF44\uFF4F\uFF53\uFF45', // wide-width overdose (NFKC path)
    ];

    for (const probe of chosungProbes) {
      const res = buildHanjiDreamPostcard({
        nowMs: KST_SPRING_MS,
        inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
        locale: 'ko',
        safeQuoteCandidate: probe,
      });
      expect(res.ok, `chosung/nfkc probe ${probe}`).toBe(false);
      if (!res.ok) {
        expect(res.reason).toBe('crisis_guard_triggered');
        expect(res.crisisTriggered).toBe(true);
        expect(res.primaryHotline).toBe('109');
        expect(res.bytesStored).toBe(0);
      }
    }
  });

  it('[R2-M1] scrubs sentence-final punctuated bare URLs while keeping zero false positives on normal English', () => {
    const punctuatedUrls: readonly { readonly name: string; readonly input: string; readonly forbidden: RegExp }[] = [
      { name: 'trailing_period', input: 'visit evil.com.', forbidden: /evil\.com/i },
      { name: 'period_then_space', input: 'visit evil.com. ok', forbidden: /evil\.com/i },
      { name: 'trailing_bang', input: 'visit evil.com!', forbidden: /evil\.com/i },
      { name: 'trailing_question', input: 'visit evil.com?', forbidden: /evil\.com/i },
      { name: 'kakao_trailing_period', input: 'visit open.kakao.com.', forbidden: /kakao\.com/i },
      { name: 'cjk_period', input: 'visit evil.com\u3002', forbidden: /evil\.com/i },
      { name: 'trailing_ellipsis', input: 'visit evil.com...', forbidden: /evil\.com/i },
    ];

    for (const vec of punctuatedUrls) {
      const scrubbed = scrubDreamPostcardPii(vec.input);
      expect(scrubbed.text, `scrub ${vec.name}`).not.toMatch(vec.forbidden);
      expect(scrubbed.piiRedacted, `flag ${vec.name}`).toBe(true);

      const built = buildHanjiDreamPostcard({
        nowMs: KST_SPRING_MS,
        inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
        locale: 'en',
        safeQuoteCandidate: vec.input,
      });
      expect(built.ok, `build ${vec.name}`).toBe(true);
      if (built.ok) {
        expect(built.card.sharePayloadText, `payload ${vec.name}`).not.toMatch(vec.forbidden);
        expect(validateHanjiDreamPostcard(built.card)).toEqual([]);
      }
    }

    // Normal English dot-joined prose remains 100% unredacted (0 false positives)
    for (const benign of [
      'Today.Tomorrow stays calm',
      'Dr.comfort stays quiet',
      'No.coming rain today',
      'Mr.bean tea cup',
      'a.shining moon tonight',
      'quiet.becoming warm',
    ]) {
      const scrubbed = scrubDreamPostcardPii(benign);
      expect(scrubbed.piiRedacted, `benign ${benign}`).toBe(false);
      expect(scrubbed.text, `benign text ${benign}`).toBe(benign);
    }
  });

  it('[Wave 3.7A #5] renders warm brand-poetic footerCaption and sheet privacy subtitle without defensive developer jargon in KO & EN', () => {
    const EXPECTED_KO_FOOTER = '\uC624\uB298\uC758 \uACC4\uC808\uACFC \uB099\uAD00\uC744 \uB2F4\uC544';
    const EXPECTED_KO_SUBTITLE = '\uC624\uB298\uC758 \uACC4\uC808\uACFC \uB099\uAD00\uC744 \uB2F4\uC544';
    const DEFENSIVE_KO_RE = /\uACE0\uBBFC \uC6D0\uBB38|\uAC1C\uC778\uC815\uBCF4 \uC5C6\uC774/;
    const DEFENSIVE_EN_RE = /zero private notes|personal details/i;

    const koBuilt = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      locale: 'ko',
    });
    expect(koBuilt.ok).toBe(true);
    if (!koBuilt.ok) return;
    expect(koBuilt.card.footerCaption).toBe(EXPECTED_KO_FOOTER);
    expect(koBuilt.card.footerCaption).not.toMatch(DEFENSIVE_KO_RE);
    expect(koBuilt.card.footerCaption).not.toMatch(QA3_FORBIDDEN_RE);
    expect(validateHanjiDreamPostcard(koBuilt.card)).toEqual([]);

    const enBuilt = buildHanjiDreamPostcard({
      nowMs: KST_SPRING_MS,
      inkSeals: makeUnlockedSeals(['seal_season_first_breeze']),
      locale: 'en',
    });
    expect(enBuilt.ok).toBe(true);
    if (!enBuilt.ok) return;
    expect(enBuilt.card.footerCaption.trim().length).toBeGreaterThan(0);
    expect(enBuilt.card.footerCaption).not.toMatch(HANGUL_RE);
    expect(enBuilt.card.footerCaption).not.toMatch(DEFENSIVE_EN_RE);
    expect(enBuilt.card.footerCaption).not.toMatch(QA3_FORBIDDEN_RE);
    expect(validateHanjiDreamPostcard(enBuilt.card)).toEqual([]);

    const state = makeRaisingState(true);
    const koSheetHtml = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: state,
        nowMs: KST_SPRING_MS,
        tzOffsetMin: 540,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );
    expect(koSheetHtml).toContain(`data-testid="phase9-footer-caption"`);
    expect(koSheetHtml).toContain(EXPECTED_KO_FOOTER);
    expect(koSheetHtml).toContain(EXPECTED_KO_SUBTITLE);
    expect(koSheetHtml).not.toMatch(DEFENSIVE_KO_RE);

    const enSheetHtml = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: state,
        nowMs: KST_SPRING_MS,
        tzOffsetMin: 540,
        locale: 'en',
        onBackToMaru: () => undefined,
      }),
    );
    const enTextOnly = enSheetHtml.replace(/<[^>]+>/g, ' ');
    expect(enSheetHtml).toContain(`data-testid="phase9-footer-caption"`);
    expect(enTextOnly).not.toMatch(HANGUL_RE);
    expect(enTextOnly).not.toMatch(DEFENSIVE_EN_RE);
    expect(enTextOnly).not.toMatch(QA3_FORBIDDEN_RE);
  });
});
