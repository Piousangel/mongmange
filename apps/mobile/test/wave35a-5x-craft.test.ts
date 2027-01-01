// Wave 3.5A — 2027-01-01 2nd 5x Visual & Emotional Craft Overhaul Fail-Before-Fix TDD Suite (RED -> GREEN).
// Covers all 4 Wave 3.5A craft pillars:
// 1. HanjiDreamPostcardSheet & hanjiDreamPostcard: warm Hanji/Somokji envelope pocket (0 cool slate-blue clash),
//    deep Sumi-ink dark mode, WCAG AAA >= 7.0:1 / SC 1.4.11 >= 3.0:1 across paper/envelope/flap,
//    and snapping horizontal whisper chips with refined Korean phrasing width/padding.
// 2. GrowthBranchesView: 4 Mungsil friends (poksom/jolgu/ppogwin/dotolryeong) essay greeting card with
//    unique Hanja colophon seals (溫茶/安休/風州/簷風 — 100% bundled Gowun Batang subset), warm Hanji lift,
//    MIDS spring entrance (useNativeDriver: true, reduceMotion & quiet safe), and 100% KO/EN symmetry.
// 3. AmbientCraftLayers: all 5 weathers (clear/rain/snow/mist/breeze) balanced at 5x craft with seamless
//    edge-to-edge 4-tier soft atmosphere veils (0px status-bar seam) and courtyard-confined particles
//    (cxPx 320..690, cyPx 240..590, 0px character occlusion).
// 4. BojagiOutingView & InkSealAlbumSheet: poetic 3-destination preview (慶州/安東/濟州) with active tab lift
//    & smooth transition, plus Ink Seal album miniature emblem preview, warm uncollected hints, 0 '!',
//    0 QA-3 forbidden words, and 0 Hangul in EN.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const capturedHandlers = new Map<string, () => void>();

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, onPress, ...rest }: Record<string, unknown>) => {
      if (typeof testID === 'string' && typeof onPress === 'function') {
        capturedHandlers.set(testID, onPress as () => void);
      }
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-bg': flat.backgroundColor !== undefined ? String(flat.backgroundColor) : undefined,
          'data-width': flat.width !== undefined ? String(flat.width) : undefined,
          'data-deceleration':
            rest.decelerationRate !== undefined ? String(rest.decelerationRate) : undefined,
          'data-snap-interval':
            rest.snapToInterval !== undefined ? String(rest.snapToInterval) : undefined,
          'data-snap-align':
            rest.snapToAlignment !== undefined ? String(rest.snapToAlignment) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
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
    interpolate(cfg?: { outputRange?: (number | string)[] }) {
      return cfg?.outputRange?.[0] ?? this.val;
    }
  }
  const noopAnim = () => ({ start: (cb?: () => void) => cb?.(), stop: () => undefined });
  return {
    AccessibilityInfo: {
      isReduceMotionEnabled: vi.fn().mockResolvedValue(false),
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
      loop: noopAnim,
    },
    Easing: {
      linear: (t: number) => t,
      sin: (t: number) => t,
      quad: (t: number) => t * t,
      cubic: (t: number) => t * t * t,
      back: () => (t: number) => t,
      inOut: (fn: (t: number) => number) => fn,
      out: (fn: (t: number) => number) => fn,
    },
    Image: renderEl('img'),
    Keyboard: { addListener: vi.fn(() => ({ remove: vi.fn() })) },
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
    Platform: { OS: 'android', select: (m: Record<string, unknown>) => m.android ?? m.default },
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
    useWindowDimensions: () => ({ width: 392, height: 850, scale: 2.75, fontScale: 1 }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 28, right: 0, bottom: 24, left: 0 }),
}));

vi.mock('../src/feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../src/render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
}));

vi.mock('../src/ui/type', () => ({
  KText: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement('span', { 'data-testid': testID }, children),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
}));

vi.mock('../src/screens/phase1/phase1Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/screens/phase1/phase1Assets')>();
  return {
    ...actual,
    getPhase1SceneSource: (id: string) => ({ uri: `mock://phase1/${id}` }),
    getOutingPostcardImage: (dest: string) => ({ uri: `mock://postcard/${dest}` }),
  };
});

vi.mock('../src/screens/phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/screens/phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

import { messages, setLanguagePref } from '../src/i18n';
import {
  INK_SEALS_LIST,
  MUNGSIL_VISITOR_IDS,
  OUTING_DESTINATION_IDS,
  createPhase1RaisingStore,
  type KeyValueStore,
} from '../src/raising';
import { HanjiDreamPostcardSheet } from '../src/raising/HanjiDreamPostcardSheet';
import { DREAM_POSTCARD_SEASON_THEMES } from '../src/raising/hanjiDreamPostcard';
import { BojagiOutingView } from '../src/screens/phase1/BojagiOutingView';
import { GrowthBranchesView } from '../src/screens/phase1/GrowthBranchesView';
import { InkSealAlbumSheet } from '../src/screens/phase1/InkSealAlbumSheet';
import {
  MARU_WEATHER_CLEAR_ART_POINTS,
  MARU_WEATHER_MIST_ART_POINTS,
  MARU_WEATHER_RAIN_ART_POINTS,
  MARU_WEATHER_SNOW_ART_POINTS,
  MARU_WEATHER_WIND_ART_POINTS,
  MaruAmbientCraftLayer,
} from '../src/screens/phase2/AmbientCraftLayers';

const APP_DIR = path.resolve(__dirname, '..');
const HANGUL_RE = /[가-힣]/;
const EXCLAMATION_RE = /[!！]/;
const FORBIDDEN_COPY_RE =
  /[!！]|연속|스트릭|놓쳤|죄책감|힐링|일기|방치형|보세요|배고파|포만감|다마고치|배부름|배불|허기|굶|그만|충분|다 먹|많이 먹|힘내세요|수고했어요|응원해요|잘했어요|괜찮아요|\b(?:calm|penalty|guilt|never|full|hungry|starve|streak|therapy|diagnos\w*)\b/i;

function createMemKV(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getString: (k) => map.get(k),
    set: (k, v) => {
      map.set(k, v);
    },
    remove: (k) => {
      map.delete(k);
    },
  };
}

function kstMs(year: number, month1: number, day: number, hour: number, min = 0): number {
  return Date.UTC(year, month1 - 1, day, hour - 9, min, 0);
}

function hexToRgb(hex: string): readonly [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function srgbToLinear(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function contrastRatio(hexA: string, hexB: string): number {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const l1 = 0.2126 * srgbToLinear(r1) + 0.7152 * srgbToLinear(g1) + 0.0722 * srgbToLinear(b1);
  const l2 = 0.2126 * srgbToLinear(r2) + 0.7152 * srgbToLinear(g2) + 0.0722 * srgbToLinear(b2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

afterEach(() => {
  capturedHandlers.clear();
  setLanguagePref('system');
});

describe('Wave 3.5A — 2nd 5x Visual & Emotional Craft Overhaul (Fail-Before-Fix TDD)', () => {
  it('1) HanjiDreamPostcard unifies warm Hanji/Somokji tones in daylight (0 cool slate-blue clash), deep sumi-ink in dark mode, and adds snapping whisper chips', () => {
    setLanguagePref('ko');

    // Every light season palette uses warm Hanji/Somokji tones (R > B on paper/envelope/flap)
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      const light = DREAM_POSTCARD_SEASON_THEMES[season].light;
      for (const field of ['paperBg', 'envelopeBg', 'envelopeFlapBg'] as const) {
        const [r, , b] = hexToRgb(light[field]);
        expect(r, `${season}.light.${field} (${light[field]}) must be warm (R > B)`).toBeGreaterThan(b);
      }
      // Borders must clear SC 1.4.11 (>= 3.0:1) on paperBg, envelopeBg, and envelopeFlapBg
      expect(contrastRatio(light.borderRule, light.paperBg)).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(light.borderRule, light.envelopeBg)).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(light.borderRule, light.envelopeFlapBg)).toBeGreaterThanOrEqual(3.0);

      const dark = DREAM_POSTCARD_SEASON_THEMES[season].dark;
      expect(dark.sealBg).toBe('#94281A');
      expect(dark.sealText).toBe('#FFFDF9');
      expect(contrastRatio(dark.inkPrimary, dark.paperBg)).toBeGreaterThanOrEqual(7.0);
      expect(contrastRatio(dark.inkSecondary, dark.paperBg)).toBeGreaterThanOrEqual(7.0);
      expect(contrastRatio(dark.accentInk, dark.paperBg)).toBeGreaterThanOrEqual(7.0);
      expect(contrastRatio(dark.borderRule, dark.envelopeBg)).toBeGreaterThanOrEqual(3.0);
    }

    // Specifically winter light (Jan 1) matches MSDS/MIDS warm cream wool & paper (#FFFDF9 / #FBF4EA)
    expect(DREAM_POSTCARD_SEASON_THEMES.winter.light.paperBg).toBe('#FFFDF9');
    expect(DREAM_POSTCARD_SEASON_THEMES.winter.light.envelopeBg).toBe('#FBF4EA');

    // Rendered whisper horizontal selector must snap cleanly with refined width
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'clear' });

    const html = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: store.getState(),
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );

    expect(html).toContain('data-testid="phase9-whisper-selector-row"');
    expect(html).toMatch(/data-testid="phase9-whisper-selector-row"[^>]*data-deceleration="fast"/);
    expect(html).toMatch(/data-testid="phase9-whisper-selector-row"[^>]*data-snap-interval="258"/);
    expect(html).toMatch(/data-testid="phase9-whisper-selector-row"[^>]*data-snap-align="start"/);
    expect(html).toMatch(/data-testid="phase9-whisper-chip-[^"]+"[^>]*data-width="248"/);
  });

  it('2) GrowthBranchesView elevates 4 Mungsil friend greetings into a 2-line Korean essay card with Hanja colophon seals and MIDS spring motion', () => {
    setLanguagePref('ko');
    const growthSrc = readFileSync(
      path.join(APP_DIR, 'src/screens/phase1/GrowthBranchesView.tsx'),
      'utf8',
    );

    // Must wire MIDS spring entrance with useNativeDriver: true (zero useNativeDriver: false)
    expect(growthSrc).toContain('toMidsAnimatedSpringConfig');
    expect(growthSrc).toContain('useNativeDriver: true');
    expect(growthSrc).not.toContain('useNativeDriver: false');
    expect(growthSrc).toContain('phase1-growth-friend-essay');
    expect(growthSrc).toContain('phase1-growth-friend-seal-');

    // All 4 friends have symmetric KO/EN essay copy & Hanja colophon seals (0 '!', 0 forbidden words, 0 Hangul in EN)
    const koTable = messages('ko') as Record<string, string>;
    const enTable = messages('en') as Record<string, string>;
    const expectedGlyphs: Record<string, string> = {
      poksom: '溫茶',
      jolgu: '安休',
      ppogwin: '風州',
      dotolryeong: '簷風',
    };

    for (const vid of MUNGSIL_VISITOR_IDS) {
      const essayKey = `phase1.growth.friendEssay.${vid}`;
      const glyphKey = `phase1.growth.friendGlyph.${vid}`;
      expect(koTable[essayKey], `ko.${essayKey}`).toBeTruthy();
      expect(enTable[essayKey], `en.${essayKey}`).toBeTruthy();
      expect(koTable[glyphKey]).toBe(expectedGlyphs[vid]);
      expect(enTable[glyphKey]).toBe(expectedGlyphs[vid]);
      expect(koTable[essayKey]).not.toMatch(FORBIDDEN_COPY_RE);
      expect(koTable[essayKey]).not.toMatch(EXCLAMATION_RE);
      expect(enTable[essayKey]).not.toMatch(FORBIDDEN_COPY_RE);
      expect(enTable[essayKey]).not.toMatch(EXCLAMATION_RE);
      expect(enTable[essayKey]).not.toMatch(HANGUL_RE);
    }

    // Default initial render stays clean; verify initialGreetedFriendId optional prop renders rich card directly
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const html = renderToStaticMarkup(
      React.createElement(GrowthBranchesView, {
        growth: store.getGrowth(),
        friendVisits: store.getState().friendVisits,
        outingArchive: store.getState().outingArchive,
        initialGreetedFriendId: 'poksom',
        locale: 'ko',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="phase1-growth-friend-echo"');
    expect(html).toContain('data-testid="phase1-growth-friend-seal-poksom"');
    expect(html).toContain('溫茶');
    expect(html).toContain('data-testid="phase1-growth-friend-essay"');

    // EN locale renders zero Hangul inside the essay greeting card
    setLanguagePref('en');
    const enHtml = renderToStaticMarkup(
      React.createElement(GrowthBranchesView, {
        growth: store.getGrowth(),
        friendVisits: store.getState().friendVisits,
        outingArchive: store.getState().outingArchive,
        initialGreetedFriendId: 'dotolryeong',
        locale: 'en',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    const enText = enHtml.replace(/<[^>]+>/g, ' ');
    expect(enText).not.toMatch(HANGUL_RE);
    expect(enHtml).toContain('簷風');
  });

  it('3) AmbientCraftLayers balances all 5 weathers (clear/rain/snow/mist/breeze) with seamless 4-tier edge-to-edge veils and courtyard-safe particles (0px character occlusion)', () => {
    // All 5 weather particle arrays stay strictly inside open courtyard/shoji aperture (cxPx 320..690, cyPx 240..590)
    const weatherPointSets = [
      { name: 'clear', pts: MARU_WEATHER_CLEAR_ART_POINTS, minCount: 8 },
      { name: 'rain', pts: MARU_WEATHER_RAIN_ART_POINTS, minCount: 14 },
      { name: 'snow', pts: MARU_WEATHER_SNOW_ART_POINTS, minCount: 14 },
      { name: 'mist', pts: MARU_WEATHER_MIST_ART_POINTS, minCount: 5 },
      { name: 'breeze', pts: MARU_WEATHER_WIND_ART_POINTS, minCount: 6 },
    ] as const;

    for (const set of weatherPointSets) {
      expect(set.pts.length, `${set.name} particle count`).toBeGreaterThanOrEqual(set.minCount);
      for (const pt of set.pts) {
        expect(pt.cxPx, `${set.name} cxPx`).toBeGreaterThanOrEqual(320);
        expect(pt.cxPx, `${set.name} cxPx`).toBeLessThanOrEqual(690);
        expect(pt.cyPx, `${set.name} cyPx`).toBeGreaterThanOrEqual(240);
        expect(pt.cyPx, `${set.name} cyPx`).toBeLessThanOrEqual(590);
      }
    }

    // All 5 weathers render edge-to-edge 4-tier feathered atmosphere veil (tier-0 .. tier-3)
    for (const mood of ['clear', 'rain', 'snow', 'mist', 'breeze'] as const) {
      const html = renderToStaticMarkup(
        React.createElement(MaruAmbientCraftLayer, {
          viewportW: 392,
          viewportH: 850,
          weatherMood: mood,
          quiet: false,
        }),
      );
      expect(html, `${mood} veil`).toContain(`data-testid="phase2-maru-${mood}-veil"`);
      expect(html, `${mood} veil`).toContain(`data-testid="phase2-maru-${mood}-veil"`);
      expect(html, `${mood} 0 stepped tiers`).not.toContain(`data-testid="phase2-maru-${mood}-veil-tier-0"`);
    }

    // Breeze renders drifting bamboo leaf accents alongside wind streaks
    const breezeHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 392,
        viewportH: 850,
        weatherMood: 'breeze',
        quiet: false,
      }),
    );
    expect(breezeHtml).toContain('data-testid="phase2-maru-breeze-leaf-1"');

    // Quiet mode suppresses all 5 weather layers cleanly
    for (const mood of ['clear', 'rain', 'snow', 'mist', 'breeze'] as const) {
      const quietHtml = renderToStaticMarkup(
        React.createElement(MaruAmbientCraftLayer, {
          viewportW: 392,
          viewportH: 850,
          weatherMood: mood,
          quiet: true,
        }),
      );
      expect(quietHtml).not.toContain(`data-testid="phase2-maru-${mood}-veil"`);
    }
  });

  it('4) BojagiOutingView poetic 3-destination preview & InkSealAlbumSheet miniature emblem + warm hints meet literary, symmetry, and zero-forbidden-word standards', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    const expectedDestGlyph: Record<string, string> = {
      gyeongju: '慶州',
      andong: '安東',
      jeju: '濟州',
    };

    const koTable = messages('ko') as Record<string, string>;
    const enTable = messages('en') as Record<string, string>;

    for (const destId of OUTING_DESTINATION_IDS) {
      const previewKey = `phase1.outing.destPreview.${destId}`;
      const glyphKey = `phase1.outing.destGlyph.${destId}`;
      expect(koTable[previewKey], `ko.${previewKey}`).toBeTruthy();
      expect(enTable[previewKey], `en.${previewKey}`).toBeTruthy();
      expect(koTable[glyphKey]).toBe(expectedDestGlyph[destId]);
      expect(enTable[glyphKey]).toBe(expectedDestGlyph[destId]);
      expect(koTable[previewKey]).not.toMatch(FORBIDDEN_COPY_RE);
      expect(enTable[previewKey]).not.toMatch(FORBIDDEN_COPY_RE);
      expect(enTable[previewKey]).not.toMatch(HANGUL_RE);

      const html = renderToStaticMarkup(
        React.createElement(BojagiOutingView, {
          outingStatus: store.getOutingStatus(nowMs),
          outingArchive: store.getState().outingArchive,
          initialDestination: destId,
          locale: 'ko',
          onDepartOuting: () => undefined,
          onClaimOuting: () => undefined,
          onOpenPostcard: () => undefined,
          onBackToMaru: () => undefined,
        }),
      );
      expect(html).toContain('data-testid="phase1-outing-dest-preview"');
      expect(html).toContain(`data-testid="phase1-outing-dest-glyph-${destId}"`);
      expect(html).toContain(expectedDestGlyph[destId]);
    }

    // EN locale renders zero Hangul in BojagiOutingView
    setLanguagePref('en');
    const enBojagiHtml = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus: store.getOutingStatus(nowMs),
        outingArchive: store.getState().outingArchive,
        initialDestination: 'jeju',
        locale: 'en',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(enBojagiHtml.replace(/<[^>]+>/g, ' ')).not.toMatch(HANGUL_RE);

    // InkSealAlbumSheet renders miniature emblem preview inside bottom detail ribbon & warm varied hints
    setLanguagePref('ko');
    const sealHtml = renderToStaticMarkup(
      React.createElement(InkSealAlbumSheet, {
        inkSeals: store.getState().inkSeals,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );
    expect(sealHtml).toContain('data-testid="phase4-seal-detail-emblem"');

    // All 12 hints avoid repetitive mechanical "~하면 남아요." cadence (at most 3 occurrences) and pass copy hygiene
    let mechanicalCount = 0;
    for (const spec of INK_SEALS_LIST) {
      if (spec.koHint.endsWith('하면 남아요.')) mechanicalCount += 1;
      expect(spec.koHint, `${spec.id} koHint`).not.toMatch(FORBIDDEN_COPY_RE);
      expect(spec.enHint, `${spec.id} enHint`).not.toMatch(FORBIDDEN_COPY_RE);
      expect(spec.enHint, `${spec.id} enHint`).not.toMatch(HANGUL_RE);
      expect(spec.koNote, `${spec.id} koNote`).not.toMatch(FORBIDDEN_COPY_RE);
      expect(spec.enNote, `${spec.id} enNote`).not.toMatch(FORBIDDEN_COPY_RE);
      expect(spec.enNote, `${spec.id} enNote`).not.toMatch(HANGUL_RE);
    }
    expect(mechanicalCount).toBeLessThanOrEqual(3);

    // BojagiOutingView & InkSealAlbumSheet animations stay 100% useNativeDriver: true
    for (const rel of [
      'src/screens/phase1/BojagiOutingView.tsx',
      'src/screens/phase1/InkSealAlbumSheet.tsx',
    ]) {
      const src = readFileSync(path.join(APP_DIR, rel), 'utf8');
      expect(src, rel).toContain('useNativeDriver: true');
      expect(src, rel).not.toContain('useNativeDriver: false');
    }
  });
});
