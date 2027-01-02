// Mongmangi v4.2b Cold-Eye Visual QA (8.11 -> 9.2+) Fail-Before-Fix TDD Suite
// Covers P0-1, P1-1..P1-9, P2-1..P2-5 with real component rendering & state verification.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  class MockAnimatedValue {
    value: number;
    constructor(v: number) {
      this.value = v;
    }
    setValue(v: number) {
      this.value = v;
    }
    interpolate(cfg?: { outputRange?: (number | string)[] }) {
      return cfg?.outputRange?.[0] ?? this.value;
    }
  }
  const noopAnim = () => ({ start: (cb?: () => void) => cb?.(), stop: () => undefined });
  const renderEl =
    (tag: string) =>
    ({ children, testID, source, barStyle }: Record<string, unknown>) => {
      const srcObj = source as { uri?: string } | undefined;
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-src': srcObj?.uri ?? (typeof source === 'number' ? String(source) : undefined),
          'data-barstyle': barStyle as string | undefined,
        },
        children as React.ReactNode,
      );
    };
  return {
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
    AppState: { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) },
    BackHandler: { addEventListener: () => ({ remove: () => undefined }) },
    Dimensions: { get: () => ({ width: 390, height: 844 }) },
    Easing: {
      linear: (t: number) => t,
      sin: (t: number) => t,
      quad: (t: number) => t * t,
      cubic: (t: number) => t * t * t,
      back: () => (t: number) => t,
      inOut: (fn: (t: number) => number) => fn,
      out: (fn: (t: number) => number) => fn,
    },
    Image: Object.assign(renderEl('img'), {
      resolveAssetSource: () => ({ uri: 'mock://asset' }),
      prefetch: vi.fn().mockResolvedValue(true),
    }),
    Keyboard: { addListener: () => ({ remove: () => undefined }) },
    Linking: {
      openURL: vi.fn().mockResolvedValue(true),
      getInitialURL: vi.fn().mockResolvedValue(null),
      addEventListener: vi.fn(() => ({ remove: () => undefined })),
    },
    Platform: { OS: 'android', select: (m: Record<string, unknown>) => m.android ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: renderEl('div'),
    Share: { share: vi.fn().mockResolvedValue({ action: 'sharedAction' }) },
    StatusBar: renderEl('div'),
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
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 28, right: 0, bottom: 24, left: 0 }),
}));

vi.mock('../src/ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => ({
    Canvas: ({ children }: { children?: React.ReactNode }) => React.createElement('div', null, children),
    Rect: ({ children }: { children?: React.ReactNode }) => React.createElement('div', null, children),
    LinearGradient: () => React.createElement('div'),
    Path: () => React.createElement('div'),
    Circle: () => React.createElement('div'),
    Group: ({ children }: { children?: React.ReactNode }) => React.createElement('div', null, children),
    vec: (x: number, y: number) => ({ x, y }),
  }),
}));

vi.mock('../src/ui/motion/reanimatedSafe', () => ({
  REANIMATED_RUNTIME_AVAILABLE: true,
  ReanimatedView: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement('div', { 'data-testid': testID }, children),
  useSafeSharedValue: <T,>(initial: T) => ({ value: initial }),
  useSafeAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
  safeWithSpring: <T,>(toValue: T) => toValue,
  safeWithTiming: <T,>(toValue: T) => toValue,
  safeWithRepeat: <T,>(anim: T) => anim,
  safeCancelAnimation: () => undefined,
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
    prefetchPhaseArtworks: () => undefined,
  };
});

vi.mock('../src/ui/motion/dioramaR4Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/ui/motion/dioramaR4Assets')>();
  return {
    ...actual,
    getPhaseBMaruSource: (tod: string) => ({ uri: `mock://phase-b/maru_${tod}` }),
    getR4DioramaStageLayers: (stageId: string) => [
      { source: { uri: `mock://phase-b/${stageId}/base` }, depth: 0 },
      { source: { uri: `mock://phase-b/${stageId}/living` }, depth: 0.5 },
    ],
    resolvePhaseBPostcardSource: (dest: string) => ({ uri: `mock://phase-b/postcards/${dest}` }),
    resolvePhaseBFriendPortraitSource: (friendId: string) => ({ uri: `mock://phase-b/friends/${friendId}` }),
    resolvePhaseBSealCraftSource: (slot: string) => ({ uri: `mock://phase-b/seals/${slot}` }),
    prefetchR4DioramaAssets: () => undefined,
  };
});

vi.mock('../src/ui/motion/phaseCMountedSources.generated', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/ui/motion/phaseCMountedSources.generated')>();
  return {
    ...actual,
    getMountedPhaseCSource: (slotId: string) => ({ uri: `mock://phase-c/${slotId}` }),
  };
});

import { tIn } from '../src/i18n';
import {
  buildEveningPromptFromPhase1,
  buildSlumberHeaderSummaryFromPhase1,
  createInitialFirstMeetingState,
  createPhase1RaisingStore,
  parseV42QaDeepLink,
  saveFirstMeetingStateSync,
  type KeyValueStore,
} from '../src/raising';
import { FirstMeetingScrollOverlay } from '../src/raising/FirstMeetingScrollOverlay';
import { BojagiOutingView, OutingReturnPostcardView } from '../src/screens/phase1/BojagiOutingView';
import { GrowthBranchesView } from '../src/screens/phase1/GrowthBranchesView';
import { MaruHomeView } from '../src/screens/phase1/MaruHomeView';
import { OutingEmptyAtticView } from '../src/screens/phase1/OutingEmptyAtticView';
import { SeosilDrawerSheet } from '../src/screens/phase1/SeosilDrawerSheet';
import { MaruAmbientCraftLayer } from '../src/screens/phase2/AmbientCraftLayers';
import { NightHanjiSlumberView } from '../src/screens/phase2/NightHanjiSlumberView';
import { sharedPhaseCAssetCache } from '../src/ui/motion/phaseCLivingAssets';

const MOBILE_ROOT = path.resolve(__dirname, '..');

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

function createDay7Store(nowMs: number) {
  const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
  for (let d = 0; d < 7; d += 1) {
    const ts = nowMs - (6 - d) * 86_400_000;
    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: ts });
    store.dispatch({ type: 'gentleCare', careId: 'pat_head', nowMs: ts + 60_000 });
  }
  store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: nowMs - 86_400_000 });
  store.dispatch({ type: 'greetVisitor', friendId: 'jolgu', nowMs: nowMs - 2 * 86_400_000 });
  return store;
}

beforeEach(() => {
  sharedPhaseCAssetCache.clear();
});

describe('v4.2b Cold-Eye Visual QA Fixes (P0-1, P1-1..P1-9, P2-1..P2-5)', () => {
  it('[P0-1] Seosil header, stage card, and ornament knots share single Stage 3 truth at Day 7 (zero 2단계 vs 3단계 contradiction)', () => {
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
    // Header summary MUST say 3단계 (matching the Stage 3 card directly below it!)
    const summaryMatch = /data-testid="v3-seosil-summary"[^>]*>([^<]+)</.exec(seosilHtml);
    expect(summaryMatch).not.toBeNull();
    expect(summaryMatch![1]).toContain('3단계');
    expect(summaryMatch![1]).not.toContain('2단계');

    // Unlocked Stage 2+ knots must NOT show locked "2단계" badge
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
    expect(growthHtml).not.toContain('>2단계<');
  });

  it('[P1-1 / P2-3] Maru contextual dialogue follows priority Care > Neighbor > Weather > Sunset TOD (0 sunlight quote on rain/snow) + Sunset capsule sync', () => {
    const nowMs = kstMs(2027, 1, 5, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const baseProps = {
      growth: store.getGrowth(),
      teaAroma: 1,
      heartWarmth: 2,
      dayVisits: { slot: 'morning' as const, dayKey: 1, visitors: [] },
      outingStatus: store.getOutingStatus(nowMs),
      activeReactionLine: null,
      featuredDialogue: {
        id: 'sun_default',
        characterId: 'mongmang' as const,
        text: '마루 볕이 조용히 머물러요.',
        locale: 'ko' as const,
        contextMatched: ['clear'],
        quietApplied: false,
      },
      locale: 'ko' as const,
      onOpenRefreshment: () => undefined,
      onOpenCare: () => undefined,
      onOpenOuting: () => undefined,
      onOpenGrowth: () => undefined,
      onGreetVisitor: () => undefined,
    };

    // Rain and snow MUST NOT display sunlit quote "마루 볕이 조용히 머물러요."
    const rainHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, { ...baseProps, weatherMood: 'rain' }),
    );
    expect(rainHtml).not.toContain('마루 볕이 조용히 머물러요.');

    const snowHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, { ...baseProps, weatherMood: 'snow' }),
    );
    expect(snowHtml).not.toContain('마루 볕이 조용히 머물러요.');

    // Care poses (tea / pet / brush) each display distinct reaction lines (not sunlit default)
    const teaHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, { ...baseProps, reactionPose: 'tea' }),
    );
    const petHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, { ...baseProps, reactionPose: 'pet' }),
    );
    const brushHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, { ...baseProps, reactionPose: 'brush' }),
    );
    expect(teaHtml).not.toContain('마루 볕이 조용히 머물러요.');
    expect(petHtml).not.toContain('마루 볕이 조용히 머물러요.');
    expect(brushHtml).not.toContain('마루 볕이 조용히 머물러요.');

    // Jolgu seated visit displays Jolgu-specific line
    const jolguHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        ...baseProps,
        activeSeatedVisitor: 'jolgu',
      }),
    );
    expect(jolguHtml).not.toContain('마루 볕이 조용히 머물러요.');

    // Sunset TOD (18:00) displays sunset line AND sunset capsule label ("노을")
    const sunsetHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        ...baseProps,
        weatherMood: 'clear',
        diurnalHourOrPhase: 18,
      }),
    );
    expect(sunsetHtml).not.toContain('마루 볕이 조용히 머물러요.');
    const metaMatch = /data-testid="phase3-seasonal-meta"[^>]*>([^<]+)</.exec(sunsetHtml);
    expect(metaMatch?.[1]).toContain('노을');
  });

  it('[P1-2] Seal unlock toast is Korean-first (title before glyph) and tooltips auto-suppress once weather/care action is active', () => {
    const notice = tIn('ko', 'phase4.seals.unlockNotice', { glyph: '初茶', title: '첫 찻잔의 온기' });
    expect(notice.indexOf('첫 찻잔의 온기')).toBeLessThan(notice.indexOf('初茶'));

    const nowMs = kstMs(2027, 1, 5, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const rainTooltipHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: { slot: 'morning', dayKey: 1, visitors: [] },
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        weatherMood: 'rain',
        reactionPose: 'tea',
        showWeatherTooltip: true,
        showCareTooltip: true,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    expect(rainTooltipHtml).not.toContain('v42-tooltip-weather');
    expect(rainTooltipHtml).not.toContain('v42-tooltip-care');
  });

  it('[P1-3 / P2-1] Day 0 onboarding Step 1 uses dark 2300K attic theme + lantern visual + 3D wool-felt portraits on Steps 1~3 (zero 2D mungsil_frieze)', () => {
    const kv1 = createMemKV();
    const step1Html = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, { storage: kv1, locale: 'ko' }),
    );
    expect(step1Html).toContain('v42-onboarding-lantern-orb');
    expect(step1Html).not.toContain('mock://phase1/mungsil_frieze');

    const kv2 = createMemKV();
    saveFirstMeetingStateSync(kv2, {
      ...createInitialFirstMeetingState(),
      stepIndex: 1,
      stepId: 'first_pet',
      phase: 'active',
      completed: false,
    });
    const step2Html = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, { storage: kv2, locale: 'ko' }),
    );
    expect(step2Html).not.toContain('mock://phase1/mungsil_frieze');
    expect(step2Html).toContain('mock://phase-b/friends/mongmang');

    const kv3 = createMemKV();
    saveFirstMeetingStateSync(kv3, {
      ...createInitialFirstMeetingState(),
      stepIndex: 2,
      stepId: 'first_tea_to_maru',
      phase: 'active',
      completed: false,
      petCompleted: true,
    });
    const step3Html = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, { storage: kv3, locale: 'ko' }),
    );
    expect(step3Html).toContain('mock://phase-c/seal_mini_01');
    expect(step3Html).toContain('mock://phase-c/seal_mini_04');
  });

  it('[P1-4] Snow and rain Maru remove rectangular outer-window frost/rain glow overlays completely', () => {
    const rainHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 390,
        viewportH: 844,
        weatherMood: 'rain',
        themeMode: 'light',
      }),
    );
    const snowHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 390,
        viewportH: 844,
        weatherMood: 'snow',
        themeMode: 'light',
      }),
    );
    expect(rainHtml).not.toContain('v42-outer-window-rain-glow');
    expect(snowHtml).not.toContain('v42-outer-window-snow-glow');
  });

  it('[P1-5] OutingReturnPostcardView uses concise companion title with adjustsFontSizeToFit so Jeonju header never clips to ..', () => {
    const html = renderToStaticMarkup(
      React.createElement(OutingReturnPostcardView, {
        receipt: null,
        fallbackDestinationId: 'andong',
        v42DestinationId: 'jeonju',
        selectedCompanion: 'poksom',
        locale: 'ko',
        onKeepPostcard: () => undefined,
      }),
    );
    const titleMatch = /data-testid="phase1-postcard-companion"[^>]*>([^<]+)</.exec(html);
    expect(titleMatch).not.toBeNull();
    expect(titleMatch![1]!.length).toBeLessThanOrEqual(16);
    expect(titleMatch![1]).toContain('전주 한옥');
  });

  it('[P1-6 / P2-1 / P2-2] Bojagi companion label has pill background, 3D mini seal replaces CSS box, 8곳 scroll hint exists, Empty Attic renders light StatusBar', () => {
    const nowMs = kstMs(2027, 1, 5, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const bojagiHtml = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus: store.getOutingStatus(nowMs),
        outingArchive: store.getState().outingArchive,
        cumulativeDays: 6,
        jolguVisited: true,
        locale: 'ko',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(bojagiHtml).toContain('v42-companion-heading-pill');
    expect(bojagiHtml).toContain('v42-outing-dest-scroll-hint');
    expect(bojagiHtml).toContain('mock://phase-c/seal_mini_07');

    const emptyHtml = renderToStaticMarkup(
      React.createElement(OutingEmptyAtticView, {
        destinationName: '전주 한옥',
        remainingMs: 5_400_000,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );
    expect(emptyHtml).toContain('data-barstyle="light-content"');
  });

  it('[P1-7] Night inkstone prompt and slumber header avoid ghost "곁의" / "머문 밤" phrasing', () => {
    const nowMs = kstMs(2027, 1, 5, 22, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: nowMs - 3_600_000 });
    store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: nowMs - 3_600_000 });

    const prompt = buildEveningPromptFromPhase1(store.getState(), 'ko', false);
    expect(prompt).not.toContain('곁의');
    expect(prompt).toContain('낮에');

    const slumberHeader = buildSlumberHeaderSummaryFromPhase1(store.getState(), 'ko', false);
    expect(slumberHeader).toContain('낮');
  });

  it('[P1-8 / P1-9] GrowthBranchesView uses 4-color TraditionalKnotEmblem (not red wax seal images) and SeosilDrawerSheet renders bottom fade', () => {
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
    expect(seosilHtml).toContain('v42-seosil-content-bottom-fade');
    expect(seosilHtml).toContain('v42-knot-emblem-amber_teahouse');
    expect(seosilHtml).toContain('v42-knot-emblem-celadon_wanderer');
    expect(seosilHtml).toContain('v42-knot-emblem-plum_poet');
    expect(seosilHtml).toContain('v42-knot-emblem-indigo_stargazer');
  });

  it('[P2-4 / P2-5] Slumber volume bar dims/disables when ambientId is quiet AND QA deep link supports extended capture parameters', () => {
    const nowMs = kstMs(2027, 1, 8, 23, 0);
    const store = createDay7Store(nowMs);
    const quietSlumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: store.getState(),
        entry: {
          dateKey: '2027-01-08',
          stoneId: 'celadon',
          grindStrokes: 2,
          whisperText: '',
          ambientId: 'quiet',
          linkedFriendId: null,
          linkedDestinationId: null,
          createdAtMs: nowMs,
        },
        locale: 'ko',
        onSelectAmbient: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(quietSlumberHtml).toContain('v42-slumber-volume-muted');

    // P2-5 QA bridge extensions
    const p1 = parseV42QaDeepLink('mongmangi://qa?view=seosil&seosilTab=seals&lockedHint=1');
    expect(p1?.seosilTab).toBe('seals');
    expect((p1 as unknown as Record<string, unknown>)?.lockedHint).toBe(true);

    const p2 = parseV42QaDeepLink('mongmangi://qa?view=seosil&seosilTab=postcards');
    expect(p2?.seosilTab).toBe('postcard');

    const p3 = parseV42QaDeepLink('mongmangi://qa?view=night&kbd=0');
    expect(p3?.view).toBe('night_ritual');
    expect(p3?.kbd).toBe(0);

    const appSrc = readFileSync(path.join(MOBILE_ROOT, 'App.tsx'), 'utf8');
    expect(appSrc).toContain('lockedHint');
  });
});
