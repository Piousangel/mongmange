// Mongmangi v4.2c Cold-Eye Round 2 -> Round 3 (8.95 -> 9.35+ PASS) Fail-Before-Fix TDD.
// Covers:
// - R2-P0-1: Seosil 2.0x 4-tab bar icon preservation (no fixed-height clip, maxFontSizeMultiplier, flexShrink:0),
//            GrowthBranchesView 1-column stack + numberOfLines={2} at fontScale >= 1.5,
//            TraditionalKnotEmblem centered non-clipped 4-color geometry (0 Skia Canvas contention, 30x30 wrapper).
// - R2-P1-1: Step 1 dark attic (v42-01) & Empty Attic (v42-14) light-content StatusBar (App.tsx + setBarStyle + cleanup).
// - R2-P1-2: NightInkstoneRitualView top evening prompt allows 2-line wrapping at 2.0x fontScale.
// - R2-P2-2: BojagiOutingView 8-dest strip adds horizontal right-to-left hanji fade left of 8곳 badge + right padding.
// - R2-P2-3: SeosilDrawerSheet bottom fade height >= 40 & HanjiMemoryArchiveSheet embedded bottom padding >= 96.
// - R2-P2-4: HanjiDreamPostcardSheet seal chips render Korean title first (한지 방점 (墨月), Title (Glyph)).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const hoisted = vi.hoisted(() => ({
  fontScale: 2.0,
  setBarStyleSpy: vi.fn(),
}));

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-width': flat.width !== undefined ? String(flat.width) : undefined,
          'data-height': flat.height !== undefined ? String(flat.height) : undefined,
          'data-overflow': flat.overflow !== undefined ? String(flat.overflow) : undefined,
          'data-align-items': flat.alignItems !== undefined ? String(flat.alignItems) : undefined,
          'data-justify-content':
            flat.justifyContent !== undefined ? String(flat.justifyContent) : undefined,
          'data-flex-shrink': flat.flexShrink !== undefined ? String(flat.flexShrink) : undefined,
          'data-padding-right':
            flat.paddingRight !== undefined ? String(flat.paddingRight) : undefined,
          'data-padding-bottom':
            flat.paddingBottom !== undefined ? String(flat.paddingBottom) : undefined,
          'data-lines': rest.numberOfLines !== undefined ? String(rest.numberOfLines) : undefined,
          'data-max-font-mult':
            rest.maxFontSizeMultiplier !== undefined
              ? String(rest.maxFontSizeMultiplier)
              : undefined,
          'data-barstyle': rest.barStyle as string | undefined,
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
    interpolate(cfg?: { outputRange?: (number | string)[] }) {
      return cfg?.outputRange?.[0] ?? this.val;
    }
  }
  const noopAnim = () => ({ start: (cb?: () => void) => cb?.(), stop: vi.fn() });
  const MockStatusBar = Object.assign(renderEl('div'), {
    setBarStyle: hoisted.setBarStyleSpy,
  });
  return {
    AccessibilityInfo: { addEventListener: vi.fn(() => ({ remove: vi.fn() })) },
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
    AppState: { currentState: 'active', addEventListener: vi.fn(() => ({ remove: vi.fn() })) },
    BackHandler: { addEventListener: vi.fn(() => ({ remove: vi.fn() })) },
    Dimensions: {
      get: () => ({ width: 390, height: 844, scale: 3, fontScale: hoisted.fontScale }),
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
    Keyboard: { addListener: vi.fn(() => ({ remove: vi.fn() })) },
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
    PixelRatio: { getFontScale: () => hoisted.fontScale },
    Platform: { OS: 'android', select: (m: Record<string, unknown>) => m.android ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: ({ children, contentContainerStyle, style, testID }: Record<string, unknown>) => {
      const flatContent = flatten(contentContainerStyle);
      const flat = flatten(style);
      return React.createElement(
        'div',
        {
          'data-testid': testID as string | undefined,
          'data-padding-right':
            flatContent.paddingRight !== undefined ? String(flatContent.paddingRight) : undefined,
          'data-padding-bottom':
            flatContent.paddingBottom !== undefined ? String(flatContent.paddingBottom) : undefined,
          'data-overflow': flat.overflow !== undefined ? String(flat.overflow) : undefined,
        },
        children as React.ReactNode,
      );
    },
    Share: { share: vi.fn().mockResolvedValue({ action: 'sharedAction' }) },
    StatusBar: MockStatusBar,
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
    useWindowDimensions: () => ({
      width: 390,
      height: 844,
      scale: 3,
      fontScale: hoisted.fontScale,
    }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, right: 0, bottom: 20, left: 0 }),
}));

vi.mock('../src/feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../src/render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
}));

vi.mock('../src/ui/type', () => ({
  KText: ({
    children,
    testID,
    numberOfLines,
    maxFontSizeMultiplier,
  }: {
    children?: React.ReactNode;
    testID?: string;
    numberOfLines?: number;
    maxFontSizeMultiplier?: number;
  }) =>
    React.createElement(
      'span',
      {
        'data-testid': testID,
        'data-lines': numberOfLines !== undefined ? String(numberOfLines) : undefined,
        'data-max-font-mult':
          maxFontSizeMultiplier !== undefined ? String(maxFontSizeMultiplier) : undefined,
      },
      children,
    ),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
}));

vi.mock('../src/ui/motion/phaseCLivingAssets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/ui/motion/phaseCLivingAssets')>();
  return {
    ...actual,
    resolvePhaseCLivingAsset: (slot: string) => ({
      slot,
      source: { uri: `mock://phase-c/${slot}` },
      mounted: true,
      wave: 'C1',
    }),
    getPhaseCLivingDioramaLayers: (slot: string) => ({
      backdrop: { uri: `mock://phase-c/${slot}` },
      hero: { uri: `mock://phase-c/${slot}` },
    }),
    resolvePhaseCSealMiniSourceBySealId: (id: string) => ({ uri: `mock://phase-c/seal/${id}` }),
    resolvePhaseCSealMiniSourceByGlyph: (glyph: string) => ({ uri: `mock://phase-c/glyph/${glyph}` }),
  };
});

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

import {
  createPhase1RaisingStore,
  parseV42QaDeepLink,
  type KeyValueStore,
} from '../src/raising';
import { HanjiDreamPostcardSheet } from '../src/raising/HanjiDreamPostcardSheet';
import { HanjiMemoryArchiveSheet } from '../src/raising/HanjiMemoryArchiveSheet';
import { BojagiOutingView } from '../src/screens/phase1/BojagiOutingView';
import { GrowthBranchesView } from '../src/screens/phase1/GrowthBranchesView';
import { SeosilDrawerSheet } from '../src/screens/phase1/SeosilDrawerSheet';
import { NightInkstoneRitualView } from '../src/screens/phase2/NightInkstoneRitualView';
import { TraditionalKnotEmblem } from '../src/ui/v4/TraditionalKnotEmblem';

const APP_DIR = path.resolve(__dirname, '..');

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

function kstMs(y: number, m: number, d: number, hour: number, min = 0): number {
  return Date.UTC(y, m - 1, d, hour - 9, min, 0);
}

function createDay7Store(nowMs: number) {
  const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
  const dayMs = 86_400_000;
  for (let d = 6; d >= 0; d -= 1) {
    const ts = nowMs - d * dayMs;
    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: ts });
    store.dispatch({ type: 'gentleCare', careId: 'pat_head', nowMs: ts + 60_000 });
  }
  store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: nowMs - 2 * dayMs });
  store.dispatch({ type: 'greetVisitor', friendId: 'jolgu', nowMs: nowMs - dayMs });
  return store;
}

afterEach(() => {
  hoisted.fontScale = 2.0;
  hoisted.setBarStyleSpy.mockClear();
  vi.restoreAllMocks();
});

describe('v4.2c Cold-Eye Round 3 Polish — Fail-Before-Fix TDD (R2-P0-1, R2-P1-1..2, R2-P2-2..4)', () => {
  it('[R2-P0-1] Seosil 4-tab bar protects all 4 icons at 2.0x, summary pill wraps to 2 lines, GrowthBranchesView stacks to 1 column at 2.0x, and TraditionalKnotEmblem is centered without 24px crop or Skia Canvas starvation', () => {
    hoisted.fontScale = 2.0;
    const nowMs = kstMs(2027, 1, 8, 11, 0);
    const store = createDay7Store(nowMs);

    const seosilHtml = renderToStaticMarkup(
      React.createElement(SeosilDrawerSheet, {
        initialTab: 'friends',
        raisingState: store.getState(),
        growth: store.getGrowth(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        weatherMood: 'clear',
        unlockedSealCount: 5,
        totalSealCount: 12,
        locale: 'ko',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onClose: () => undefined,
      }),
    );

    // 1) All 4 tab icons exist inside flexShrink:0 visible wrappers and labels cap font multiplier <= 1.45
    expect(seosilHtml).toContain('data-testid="v4-seosil-tab-icon-memory"');
    expect(seosilHtml).toContain('data-testid="v4-seosil-tab-icon-seals"');
    expect(seosilHtml).toContain('data-testid="v4-seosil-tab-icon-friends"');
    expect(seosilHtml).toContain('data-testid="v4-seosil-tab-icon-postcard"');
    expect(seosilHtml).toContain('data-testid="v42-seosil-tab-icon-wrap-postcard"');
    expect(seosilHtml).toMatch(/data-testid="v42-seosil-tab-label-postcard"[^>]*data-max-font-mult="1\.35"/);

    // 2) Summary pill allows 2 lines at fontScale >= 1.5 so "3단계 · 누적 7일 · 낙관 5/12" never truncates
    expect(seosilHtml).toMatch(/data-testid="v3-seosil-summary"[^>]*data-lines="2"/);

    // 3) GrowthBranchesView at fontScale 2.0 stacks branch grid cells to 100% width and wraps stage title to 2 lines
    const growthHtml = renderToStaticMarkup(
      React.createElement(GrowthBranchesView, {
        embedded: true,
        growth: store.getGrowth(),
        friendVisits: store.getState().friendVisits,
        outingArchive: store.getState().outingArchive,
        unlockedSealCount: 5,
        locale: 'ko',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(growthHtml).toMatch(/data-testid="v42-stage-progress-title"[^>]*data-lines="2"/);
    expect(growthHtml).toMatch(/data-testid="phase1-branch-amber_teahouse"[^>]*data-width="100%"/);
    expect(growthHtml).toMatch(/data-testid="v42-knot-thumb-celadon_wanderer"[^>]*data-width="30"[^>]*data-height="30"/);
    expect(growthHtml).toMatch(/data-testid="v42-knot-thumb-celadon_wanderer"[^>]*data-align-items="center"[^>]*data-justify-content="center"/);

    // 4) TraditionalKnotEmblem renders 4 distinct centered native emblems without Skia Canvas starvation
    const knotSrc = readFileSync(path.join(APP_DIR, 'src/ui/v4/TraditionalKnotEmblem.tsx'), 'utf8');
    expect(knotSrc).not.toContain('getSkiaRuntime');
    for (const branchId of [
      'amber_teahouse',
      'celadon_wanderer',
      'plum_poet',
      'indigo_stargazer',
    ] as const) {
      const emblemHtml = renderToStaticMarkup(
        React.createElement(TraditionalKnotEmblem, { branchId, size: 30 }),
      );
      expect(emblemHtml).toContain(`data-testid="v42-knot-emblem-${branchId}"`);
      expect(emblemHtml).toContain(`data-testid="v42-knot-glyph-${branchId}"`);
    }
  });

  it('[R2-P1-1] Step 1 dark attic (v42-01) & Empty Attic (v42-14) enforce light StatusBar in App.tsx, GameApp.tsx, FirstMeetingScrollOverlay, and OutingEmptyAtticView', async () => {
    const appSrc = readFileSync(path.join(APP_DIR, 'App.tsx'), 'utf8');
    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    const onboardingSrc = readFileSync(
      path.join(APP_DIR, 'src/raising/FirstMeetingScrollOverlay.tsx'),
      'utf8',
    );
    const emptyAtticSrc = readFileSync(
      path.join(APP_DIR, 'src/screens/phase1/OutingEmptyAtticView.tsx'),
      'utf8',
    );
    const v42JourneyMod = (await import('../src/raising/v42Journey')) as Record<string, unknown>;

    // Pure SSOT status bar resolver for QA capture deep links
    const resolveQaStatusBar = v42JourneyMod.resolveQaCaptureStatusBarStyle as
      | ((p: NonNullable<ReturnType<typeof parseV42QaDeepLink>>) => 'light' | 'dark')
      | undefined;
    expect(typeof resolveQaStatusBar).toBe('function');

    const step1Params = parseV42QaDeepLink('mongmangi://qa?view=maru&onboarding=1&step=0')!;
    const step2Params = parseV42QaDeepLink('mongmangi://qa?view=maru&onboarding=1&step=1')!;
    const emptyAtticParams = parseV42QaDeepLink('mongmangi://qa?view=empty_attic&notifDenied=1')!;
    const maruMorningParams = parseV42QaDeepLink('mongmangi://qa?view=maru&weather=clear&tod=morning')!;

    expect(resolveQaStatusBar?.(step1Params)).toBe('light');
    expect(resolveQaStatusBar?.(step2Params)).toBe('dark');
    expect(resolveQaStatusBar?.(emptyAtticParams)).toBe('light');
    expect(resolveQaStatusBar?.(maruMorningParams)).toBe('dark');

    // App.tsx wires resolveQaCaptureStatusBarStyle + translucent on Expo StatusBar
    expect(appSrc).toContain('resolveQaCaptureStatusBarStyle');
    // GameApp.tsx includes empty_attic in light status bar list
    expect(gameAppSrc).toContain("phase1ActiveView === 'empty_attic'");
    // FirstMeetingScrollOverlay & OutingEmptyAtticView explicitly invoke setSafeStatusBarStyle('light-content') and restore 'dark-content'
    expect(onboardingSrc).toContain("setSafeStatusBarStyle('light-content'");
    expect(onboardingSrc).toContain("setSafeStatusBarStyle('dark-content'");
    expect(emptyAtticSrc).toContain("setSafeStatusBarStyle('light-content'");
    expect(emptyAtticSrc).toContain("setSafeStatusBarStyle('dark-content'");

    // Runtime check: setSafeStatusBarStyle calls RN StatusBar.setBarStyle cleanly
    const { setSafeStatusBarStyle } = await import('../src/ui/rnRuntimeSafe');
    setSafeStatusBarStyle('light-content', true);
    setSafeStatusBarStyle('dark-content', true);
    expect(hoisted.setBarStyleSpy).toHaveBeenNthCalledWith(1, 'light-content', true);
    expect(hoisted.setBarStyleSpy).toHaveBeenNthCalledWith(2, 'dark-content', true);
  });

  it('[R2-P1-2] NightInkstoneRitualView top evening prompt wraps to 2 lines at 2.0x fontScale (no 1-line "향.." clip)', () => {
    hoisted.fontScale = 2.0;
    const nowMs = kstMs(2027, 1, 8, 22, 0);
    const store = createDay7Store(nowMs);
    const html = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: store.getState(),
        selectedStone: 'celadon',
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(html).toMatch(/data-testid="phase2-evening-context"[^>]*data-lines="2"/);
  });

  it('[R2-P2-2] BojagiOutingView destination strip adds horizontal hanji fade left of 8곳 badge and right scroll padding', () => {
    hoisted.fontScale = 1.0;
    const nowMs = kstMs(2027, 1, 8, 11, 0);
    const store = createDay7Store(nowMs);
    const html = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus: store.getOutingStatus(nowMs),
        outingArchive: store.getState().outingArchive,
        cumulativeDays: 7,
        jolguVisited: true,
        locale: 'ko',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="v42-outing-dest-scroll-fade"');
    expect(html).toMatch(/data-testid="phase1-outing-dest-strip"[^>]*data-padding-right="(?:6[4-9]|7\d|8\d)"/);
  });

  it('[R2-P2-3] SeosilDrawerSheet bottom fade height >= 40 and HanjiMemoryArchiveSheet embedded paddingBottom >= 96 prevent bottom-line half-slicing', () => {
    hoisted.fontScale = 1.0;
    const nowMs = kstMs(2027, 1, 8, 11, 0);
    const store = createDay7Store(nowMs);
    const seosilHtml = renderToStaticMarkup(
      React.createElement(SeosilDrawerSheet, {
        initialTab: 'memory',
        raisingState: store.getState(),
        growth: store.getGrowth(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        weatherMood: 'clear',
        unlockedSealCount: 5,
        totalSealCount: 12,
        locale: 'ko',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(seosilHtml).toMatch(/data-testid="v42-seosil-content-bottom-fade"[^>]*data-height="44"/);

    const archiveHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        embedded: true,
        raisingState: store.getState(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );
    // Math.max(bottomOffset, 38) + 96 >= 134
    const padMatch = archiveHtml.match(/data-testid="v42-archive-scroll"[^>]*data-padding-bottom="(\d+)"/);
    expect(padMatch).not.toBeNull();
    expect(Number(padMatch?.[1] ?? 0)).toBeGreaterThanOrEqual(134);
  });

  it('[R2-P2-4] HanjiDreamPostcardSheet seal chips render Korean title before Hanja glyph (한지 방점 (墨月), Title (Glyph))', () => {
    hoisted.fontScale = 1.0;
    const nowMs = kstMs(2027, 1, 8, 11, 0);
    const store = createDay7Store(nowMs);
    const html = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        embedded: true,
        raisingState: store.getState(),
        collectedV42Destinations: ['gyeongju', 'andong', 'jeonju'],
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );

    // Default hanji mark chip must be Korean-first: "한지 방점 (墨月)" (not "墨月 한지 방점")
    const defaultChip = html.match(/data-testid="phase9-seal-chip-default"[^>]*>([\s\S]*?)<\/button>/)?.[1] ?? '';
    expect(defaultChip).toContain('한지 방점 (');
    expect(defaultChip).not.toMatch(/^<span[^>]*>[\u4E00-\u9FFF]/);

    // Unlocked seal chips must also be Korean-first: "<한국어 제목> (<한자>)"
    const teaChip = html.match(/data-testid="phase9-seal-chip-seal_tea_first_cup"[^>]*>([\s\S]*?)<\/button>/)?.[1] ?? '';
    expect(teaChip).toContain('첫 찻잔의 온기 (初茶)');
  });
});
