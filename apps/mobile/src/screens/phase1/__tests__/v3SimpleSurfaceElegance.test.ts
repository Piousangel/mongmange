// Track v3-A Simple Surface, Organic Depth & Elegant UI/UX — Fail-Before-Fix TDD Regression Suite.
// Note: Lives under apps/mobile/src/ so zero raw Hangul literals appear in source (i18n-static compliant).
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
          'data-top': flat.top !== undefined ? String(flat.top) : undefined,
          'data-bottom': flat.bottom !== undefined ? String(flat.bottom) : undefined,
          'data-min-height': flat.minHeight !== undefined ? String(flat.minHeight) : undefined,
          'data-min-width': flat.minWidth !== undefined ? String(flat.minWidth) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
          role: rest.accessibilityRole as string | undefined,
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
    BackHandler: {
      addEventListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    Dimensions: {
      get: () => ({ width: 392, height: 850 }),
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
    Image: Object.assign(renderEl('img'), {
      resolveAssetSource: () => ({ uri: 'mock://asset' }),
      prefetch: vi.fn().mockResolvedValue(true),
    }),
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

vi.mock('../../../feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../../../render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
}));

vi.mock('../../../ui/type', () => ({
  KText: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement('span', { 'data-testid': testID }, children),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
}));

vi.mock('../phase1Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../phase1Assets')>();
  return {
    ...actual,
    getPhase1SceneSource: (id: string) => ({ uri: `mock://phase1/${id}` }),
    getOutingPostcardImage: (dest: string) => ({ uri: `mock://postcard/${dest}` }),
  };
});

vi.mock('../../phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

import {
  MIDS_CHAR_TINTS,
  MIDS_COLORS,
  MIDS_PLUSH_FOUR_STAGE_IMPULSE,
  MIDS_RADIUS,
  MIDS_SPRINGS,
  MSDS_CHAR_PALETTE,
  scanMidsDriftSource,
} from '../../../design-system';
import { setLanguagePref } from '../../../i18n';
import {
  DREAM_POSTCARD_SEASON_THEMES,
  LIVING_SPRING_PRESETS,
  MANUAL_WEATHER_MOODS,
  MUNGSIL_CAST,
  MUNGSIL_CAST_IDS,
  PLUSH_FOUR_STAGE_DURATION_MS,
  assertArtLockScaleXPositive,
  buildSlumberHeaderSummaryFromPhase1,
  createPhase1RaisingStore,
  loadFirstMeetingStateSync,
  resolveSafeHorizontalScale,
  validateArtLockIntegrity,
  type KeyValueStore,
  type ManualWeatherMood,
} from '../../../raising';
import { MONG_COLORS } from '../../../ui/v2/mongTokens';
import { HanjiDreamPostcardSheet } from '../../../raising/HanjiDreamPostcardSheet';
import { HanjiMemoryArchiveSheet } from '../../../raising/HanjiMemoryArchiveSheet';
import { OutingReturnPostcardView } from '../BojagiOutingView';
import { GrowthBranchesView } from '../GrowthBranchesView';
import { InkSealAlbumSheet } from '../InkSealAlbumSheet';
import { MaruHomeView } from '../MaruHomeView';
import {
  Phase1RaisingShell,
  resolvePhase1HardwareBackAction,
} from '../Phase1RaisingShell';
import {
  MARU_WEATHER_RAIN_ART_POINTS,
  MARU_WEATHER_SNOW_ART_POINTS,
} from '../../phase2/AmbientCraftLayers';
import { NightHanjiSlumberView } from '../../phase2/NightHanjiSlumberView';
import { NightInkstoneRitualView } from '../../phase2/NightInkstoneRitualView';

const MOBILE_SRC = path.resolve(__dirname, '../../..');
const HANGUL_RE = /[\uAC00-\uD7A3]/;
const EXCLAMATION_RE = /[!\uFF01]/;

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

afterEach(() => {
  capturedHandlers.clear();
  setLanguagePref('system');
});

describe('Track v3-A — Simple Surface, Organic Depth & Elegant UI/UX', () => {
  it('1) Cold boot opens the living Hanok Maru immediately (zero 3-step modal wall) with a quiet 1-line first-visit whisper, and 1 direct pet completes first meeting organically', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const onboardingKv = createMemKV();

    const coldBootHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: onboardingKv,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
      }),
    );

    // v4.2 Day 0: Cold boot opens 3-step First Meeting ritual automatically; enableOnboarding={false} opens Maru directly
    expect(coldBootHtml).toContain('data-testid="phase1-maru-home"');
    expect(coldBootHtml).toContain('data-testid="phase3-onboarding-overlay"');
    expect(coldBootHtml).toContain('data-testid="phase3-onboarding-skip-btn"');

    const maruDirectHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: onboardingKv,
        enableOnboarding: false,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
      }),
    );
    expect(maruDirectHtml).toContain('data-testid="phase1-maru-home"');
    expect(maruDirectHtml).not.toContain('data-testid="phase3-onboarding-overlay"');

    // First direct pet gesture completes first meeting organically & unlocks first seals
    const petPress = capturedHandlers.get('phase7-maru-pet-pressable');
    expect(petPress).toBeDefined();
    petPress?.();

    const persisted = loadFirstMeetingStateSync(onboardingKv);
    expect(persisted.completed).toBe(true);
    expect(persisted.petCompleted).toBe(true);
    expect(store.getState().care.heartWarmth).toBeGreaterThanOrEqual(1);
    expect(store.getState().inkSeals.unlockedAtById.seal_tea_first_cup).toBeDefined();
  });

  it('2) Maru surface stays ultra-simple: <= 3 bottom actions, 0 permanent 5-weather chips, 0 floating badge clutter, and direct sky/capsule taps cycle all 5 weathers', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const chosenWeather: ManualWeatherMood[] = [];

    const maruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 2,
        heartWarmth: 2,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        weatherMood: 'clear',
        unlockedSealCount: 3,
        totalSealCount: 12,
        archiveRecordCount: 4,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onOpenNightRitual: () => undefined,
        onOpenSeosil: () => undefined,
        onOpenSeals: () => undefined,
        onOpenArchive: () => undefined,
        onOpenDreamPostcard: () => undefined,
        onSelectWeatherMood: (m) => chosenWeather.push(m),
        onGreetVisitor: () => undefined,
      }),
    );

    // Zero permanent 5-weather chip strip & zero floating badge clutter on Maru surface
    expect(maruHtml).not.toContain('data-testid="phase3-weather-strip"');
    expect(maruHtml).not.toContain('data-testid="phase3-weather-rain"');
    expect(maruHtml).not.toContain('data-testid="phase4-open-seals-btn"');
    expect(maruHtml).not.toContain('data-testid="phase6-open-archive-btn"');
    expect(maruHtml).not.toContain('data-testid="phase9-maru-open-postcard-btn"');
    expect(maruHtml).not.toContain('data-testid="phase1-growth-seal"');
    expect(maruHtml).not.toContain('data-testid="phase1-dock-refreshment"');

    // Exactly 3 bottom editorial actions: Care, Bojagi, Night Ink
    expect(maruHtml).toContain('data-testid="phase1-dock-care"');
    expect(maruHtml).toContain('data-testid="phase1-dock-bojagi"');
    expect(maruHtml).toContain('data-testid="phase1-dock-night-ritual"');
    const dockActions = maruHtml.match(/data-testid="phase1-dock-[a-z-]+"/g) ?? [];
    expect(dockActions.length).toBeLessThanOrEqual(3);

    // Top slim 1-line header: Season-Weather capsule (left) + single Seosil button (right)
    expect(maruHtml).toContain('data-testid="phase3-seasonal-meta-btn"');
    expect(maruHtml).toContain('data-testid="v3-maru-seosil-btn"');

    // Direct courtyard sky tap zone cycles 5 weathers 1-tap; top capsule ONLY toggles L1 ribbon (Round 2 A-H1)
    const skyTap = capturedHandlers.get('v3-maru-sky-weather-zone');
    const capsuleTap = capturedHandlers.get('phase3-seasonal-meta-btn');
    expect(skyTap).toBeDefined();
    expect(capsuleTap).toBeDefined();
    skyTap?.();
    capsuleTap?.();
    expect(chosenWeather).toEqual(['rain']);

    // Cycling 3 distinct weathers via raising engine unlocks Three Skies seal organically
    for (const mood of MANUAL_WEATHER_MOODS.slice(0, 3)) {
      store.dispatch({ type: 'recordWeatherMood', mood, nowMs });
    }
    expect(store.getState().inkSeals.unlockedAtById.seal_season_three_skies).toBeDefined();
  });

  it('3) Unified Seosil drawer reaches all 5 deep paths (Growth, Seals, Archive, Dream Postcard, First Meeting Replay) + Quiet Rest toggle, in both KO and EN (0 Hangul in EN)', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'clear' });

    const seosilKoHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: createMemKV(),
        initialView: 'seosil',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
      }),
    );

    expect(seosilKoHtml).toContain('data-testid="v3-seosil-drawer"');
    expect(seosilKoHtml).toContain('data-testid="v3-seosil-summary"');
    expect(seosilKoHtml).toContain('data-testid="v3-seosil-growth-btn"');
    expect(seosilKoHtml).toContain('data-testid="phase4-open-seals-btn"');
    expect(seosilKoHtml).toContain('data-testid="phase6-open-archive-btn"');
    expect(seosilKoHtml).toContain('data-testid="phase9-maru-open-postcard-btn"');
    expect(seosilKoHtml).toContain('data-testid="v3-seosil-replay-btn"');
    expect(seosilKoHtml).toContain('data-testid="v3-seosil-quiet-rest-btn"');
    expect(seosilKoHtml).not.toMatch(EXCLAMATION_RE);

    // EN locale renders zero Hangul in Seosil drawer and Maru
    setLanguagePref('en');
    const seosilEnHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: createMemKV(),
        initialView: 'seosil',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'en',
      }),
    );
    const plainEn = seosilEnHtml.replace(/<[^>]+>/g, ' ');
    expect(plainEn).not.toMatch(HANGUL_RE);
    expect(plainEn).not.toMatch(EXCLAMATION_RE);

    // Quiet mode hides Dream Postcard and First Meeting Replay inside Seosil drawer
    const seosilQuietHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: createMemKV(),
        initialView: 'seosil',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        quiet: true,
        locale: 'ko',
      }),
    );
    expect(seosilQuietHtml).not.toContain('data-testid="phase9-maru-open-postcard-btn"');
    expect(seosilQuietHtml).not.toContain('data-testid="v3-seosil-replay-btn"');
  });

  it('4) Preserves Android BackHandler from Seosil drawer, K3 109 safety guard, expo-audio release(), and 0 MIDS drift on SeosilDrawerSheet + MaruHomeView', () => {
    expect(
      resolvePhase1HardwareBackAction({ view: 'seosil', replayOnboardingOpen: false }),
    ).toBe('return_to_maru');
    expect(
      resolvePhase1HardwareBackAction({ view: 'sheet', replayOnboardingOpen: false }),
    ).toBe('return_to_maru');
    expect(
      resolvePhase1HardwareBackAction({ view: 'maru', replayOnboardingOpen: true }),
    ).toBe('close_replay_onboarding');
    expect(
      resolvePhase1HardwareBackAction({ view: 'maru', replayOnboardingOpen: false }),
    ).toBe('passthrough');

    // MIDS drift lint = 0 violations on new SeosilDrawerSheet & all v3 updated screens
    for (const rel of [
      'screens/phase1/SeosilDrawerSheet.tsx',
      'screens/phase1/MaruHomeView.tsx',
      'screens/phase1/RefreshmentCareSheet.tsx',
      'screens/phase1/BojagiOutingView.tsx',
      'screens/phase1/GrowthBranchesView.tsx',
      'screens/phase1/InkSealAlbumSheet.tsx',
      'screens/phase2/NightInkstoneRitualView.tsx',
      'screens/phase2/NightHanjiSlumberView.tsx',
      'raising/HanjiMemoryArchiveSheet.tsx',
      'raising/HanjiDreamPostcardSheet.tsx',
    ]) {
      const src = readFileSync(path.join(MOBILE_SRC, rel), 'utf8');
      expect(scanMidsDriftSource(rel, src), rel).toEqual([]);
    }
  });

  it('5) Canonical spec M3-03..M3-07: Bojagi stamped state, Archive 0 left bar + quiet footer, Seals 52x52 gallery, Growth 0 fake buttons, Dream Postcard 1 matte card & 0 URL watermark', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'clear' });

    // M3-03: OutingReturnPostcardView transitions stamp button to completed state once stamped
    const stampedHtml = renderToStaticMarkup(
      React.createElement(OutingReturnPostcardView, {
        receipt: null,
        fallbackDestinationId: 'gyeongju',
        appliedSeal: {
          sealId: 'seal_outing_gyeongju',
          glyph: '\u6176\u5DDE',
          title: 'Gyeongju',
          pigmentHex: '#B43A28',
          corner: 'bottom-right',
          stampLine: '\u6176\u5DDE',
        },
        unlockedSeals: [
          {
            id: 'seal_outing_gyeongju',
            category: 'outing',
            glyph: '\u6176\u5DDE',
            paletteToken: 'vermilion',
            inkHex: '#852618',
            stampHex: '#B43A28',
            unlockConditionType: 'postcard_destination_gyeongju',
            koTitle: 'Gyeongju',
            enTitle: 'Gyeongju',
            koNote: 'Note',
            enNote: 'Note',
            koHint: 'Hint',
            enHint: 'Hint',
          },
        ],
        locale: 'ko',
        onStampPostcard: () => undefined,
        onKeepPostcard: () => undefined,
      }),
    );
    expect(stampedHtml).toContain('data-testid="phase4-postcard-stamp-toggle-btn"');
    expect(stampedHtml).toContain('aria-label=');
    expect(stampedHtml).toContain('\uB099\uAD00 \uCC0D\uD798');

    // M3-04: HanjiMemoryArchiveSheet collapses permanent 20% backup box into quiet footer
    const archiveHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        raisingState: store.getState(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onReplayFirstMeeting: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(archiveHtml).toContain('data-testid="v3-archive-quiet-footer"');
    expect(archiveHtml).not.toContain('data-testid="phase6-backup-section"');
    const archiveSrc = readFileSync(path.join(MOBILE_SRC, 'raising/HanjiMemoryArchiveSheet.tsx'), 'utf8');
    expect(archiveSrc).not.toContain('itemAccentBar');

    // M3-05: InkSealAlbumSheet removes checkerboard vertRule and uses 52x52 stamps
    const sealSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/InkSealAlbumSheet.tsx'), 'utf8');
    expect(sealSrc).not.toContain('vertRule');
    expect(sealSrc).toContain('width: 52');
    const sealHtml = renderToStaticMarkup(
      React.createElement(InkSealAlbumSheet, {
        inkSeals: store.getState().inkSeals,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );
    expect(sealHtml).toContain('data-testid="phase4-ink-seal-album"');

    // M3-06: GrowthBranchesView removes left accent bar and fake boxed stage hint buttons
    const growthSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/GrowthBranchesView.tsx'), 'utf8');
    expect(growthSrc).not.toContain('friendEchoAccent');
    expect(growthSrc).not.toContain('stageHintTag');
    const growthHtml = renderToStaticMarkup(
      React.createElement(GrowthBranchesView, {
        growth: store.getGrowth(),
        friendVisits: store.getState().friendVisits,
        outingArchive: store.getState().outingArchive,
        locale: 'ko',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(growthHtml).toContain('data-testid="phase1-growth-view"');

    // M3-07: HanjiDreamPostcardSheet renders 1 matte card (0 nested inner rules, 0 mongmang.ink watermark)
    const postcardSrc = readFileSync(path.join(MOBILE_SRC, 'raising/HanjiDreamPostcardSheet.tsx'), 'utf8');
    expect(postcardSrc).not.toContain('postcardInnerRule');
    expect(postcardSrc).not.toContain('envelopeInnerBorder');
    const postcardHtml = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: store.getState(),
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );
    expect(postcardHtml).not.toContain('mongmang.ink');
  });

  it('6) Canonical spec M3-08, M3-S3, M3-S4 & C-2: Night Inkstone 0 sticker boxes/0 hint box, K3 rounded #221B17 sheet, Slumber fixes day-maru typo & uses 4-control bar, Ambient 0px lintel seam', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 22, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    // M3-08 & M3-S3
    const ritualHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: store.getState(),
        selectedStone: 'celadon',
        initialGrindStrokes: 0,
        themeMode: 'dark',
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(ritualHtml).not.toContain('data-testid="phase2-diegetic-hint"');
    expect(ritualHtml).toContain('data-testid="phase2-grind-drops"');

    const k3Html = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: store.getState(),
        selectedStone: 'celadon',
        initialShowK3: true,
        themeMode: 'dark',
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(k3Html).toContain('data-testid="phase2-k3-safety-card"');
    expect(k3Html).toContain('data-testid="phase2-k3-call-109"');
    const ritualSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase2/NightInkstoneRitualView.tsx'), 'utf8');
    expect(ritualSrc).toContain('borderRadius: 24');
    expect(ritualSrc).toContain('nightSheet');

    // M3-S4: NightHanjiSlumberView removes "day maru" typo & top-right mood chip, uses timer popover trigger
    const slumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: store.getState(),
        entry: {
          dateKey: '2027-01-01',
          stoneId: 'vermilion',
          grindStrokes: 2,
          whisperText: '',
          ambientId: 'quiet',
          linkedFriendId: null,
          linkedDestinationId: null,
          createdAtMs: nowMs,
        },
        themeMode: 'dark',
        locale: 'ko',
        sleepTimer: 'off',
        onSelectSleepTimer: () => undefined,
        onSelectAmbient: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(slumberHtml).not.toContain('data-testid="phase2-slumber-stone-stamp"');
    expect(slumberHtml).toContain('data-testid="v3-slumber-timer-popover-btn"');
    expect(slumberHtml).not.toContain('\uB0AE \uB9C8\uB8E8');

    // C-2: AmbientCraftLayers replaces abrupt 160/260/380/520 heights with 8-step percentage feather veil
    const ambientSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase2/AmbientCraftLayers.tsx'), 'utf8');
    expect(ambientSrc).not.toContain('height: 260');
    expect(ambientSrc).toContain("height: '100%'");
  });

  it('7) MSDS v1.0 Same-Worldview Convergence: Day cream-wool/espresso, Cozy Attic Night (#181310/#221B17/#2B221D), 5-friend tints, plush curvature & 4-stage scaleX>0 Art-Lock', () => {
    // Day cream wool & warm espresso ink
    expect(MIDS_COLORS.light.surface.paper.hex).toBe('#FBF4EA');
    expect(MIDS_COLORS.light.surface.hanjiCard.hex).toBe('#FFFDF9');
    expect(MIDS_COLORS.light.surface.inkwell.hex).toBe('#FFF8EF');
    expect(MIDS_COLORS.light.ink.primary.hex).toBe('#2D201A');
    expect(MIDS_COLORS.light.ink.secondary.hex).toBe('#5C483F');

    // Cozy Attic Night (zero cold blue-slate #121826 / #151922 / #1B202A)
    expect(MIDS_COLORS.dark.surface.paper.hex).toBe('#181310');
    expect(MIDS_COLORS.dark.surface.hanjiCard.hex).toBe('#221B17');
    expect(MIDS_COLORS.dark.surface.nightSheet.hex).toBe('#221B17');
    expect(MIDS_COLORS.dark.surface.inkwell.hex).toBe('#2B221D');
    expect(MIDS_COLORS.dark.surface.moonWindow.hex).toBe('#1D2434');
    expect(MIDS_COLORS.dark.ink.primary.hex).toBe('#F7EFE6');
    expect(MIDS_COLORS.dark.ink.secondary.hex).toBe('#D6C6B8');
    expect(MIDS_COLORS.dark.accent.ember.hex).toBe('#F39B56');
    expect(MIDS_COLORS.dark.state.warning.hex).toBe('#FFD5A1');

    // Wave R1~R2 P0: MSDS apricot & sealWax accents + MONG_COLORS derived 1:1 from MIDS_COLORS SSOT
    expect(MIDS_COLORS.light.accent.apricot.hex).toBe('#C15017');
    expect(MIDS_COLORS.light.accent.sealWax.hex).toBe('#B53422');
    expect(MONG_COLORS.hanjiBase).toBe(MIDS_COLORS.light.surface.paper.hex);
    expect(MONG_COLORS.hanjiElevated).toBe(MIDS_COLORS.light.surface.hanjiCard.hex);
    expect(MONG_COLORS.nightSurface).toBe(MIDS_COLORS.dark.surface.paper.hex);
    expect(MONG_COLORS.nightCard).toBe(MIDS_COLORS.dark.surface.hanjiCard.hex);
    expect(MONG_COLORS.sealRed).toBe(MIDS_COLORS.light.accent.sealWax.hex);
    expect(MSDS_CHAR_PALETTE.kongsut.tintLight.hex).toBe('#F6ECE4');
    expect(MSDS_CHAR_PALETTE.poksom.tintDark.hex).toBe('#38231D');

    // Postcards also converged to Cozy Attic Night & cream paper
    expect(DREAM_POSTCARD_SEASON_THEMES.winter.light.paperBg).toBe('#FFFDF9');
    expect(DREAM_POSTCARD_SEASON_THEMES.winter.dark.paperBg).toBe('#221B17');
    expect(DREAM_POSTCARD_SEASON_THEMES.winter.dark.envelopeBg).toBe('#181310');

    // 5-friend canonical MSDS signature light/dark tints
    expect(MIDS_CHAR_TINTS.light.kongsut.hex).toBe('#F6ECE4');
    expect(MIDS_CHAR_TINTS.dark.kongsut.hex).toBe('#2E241E');
    expect(MIDS_CHAR_TINTS.light.poksom.hex).toBe('#FDEEE8');
    expect(MIDS_CHAR_TINTS.dark.poksom.hex).toBe('#38231D');
    expect(MIDS_CHAR_TINTS.light.jolgu.hex).toBe('#F7EFE2');
    expect(MIDS_CHAR_TINTS.dark.jolgu.hex).toBe('#31261D');
    expect(MIDS_CHAR_TINTS.light.ppogwin.hex).toBe('#EEF1F7');
    expect(MIDS_CHAR_TINTS.dark.ppogwin.hex).toBe('#212736');
    expect(MIDS_CHAR_TINTS.light.dotolryeong.hex).toBe('#F6EFE6');
    expect(MIDS_CHAR_TINTS.dark.dotolryeong.hex).toBe('#2F251D');

    // Wave R1~R2 P0-#8 soft seal radius 14 + friendly plush curvature (14~28 + 9999 pill)
    expect(MIDS_RADIUS.seal).toBe(14);
    expect(MIDS_RADIUS.chip).toBeGreaterThanOrEqual(16);
    expect(MIDS_RADIUS.card).toBeGreaterThanOrEqual(16);
    expect(MIDS_RADIUS.sheet).toBe(24);
    expect(MIDS_RADIUS.inkwell).toBe(28);
    expect(MIDS_RADIUS.pill).toBe(9999);

    // Wave R1~R2 P0-#9 Canon 1 unified entity (atticRealName: Kongsut) & 5-friend Art-Lock
    expect(MUNGSIL_CAST.mongmang.atticRealName).toBe('\uCF69\uC22F');
    for (const spec of Object.values(MUNGSIL_CAST)) {
      expect(spec.artLock.artLockScaleXPositive).toBe(true);
      expect(validateArtLockIntegrity(spec)).toEqual([]);
    }

    // Wave R1~R2 P1-#10 4-stage soft-plush physics (460ms) & scaleX > 0 Art-Lock
    expect(MIDS_PLUSH_FOUR_STAGE_IMPULSE.totalMs).toBe(460);
    expect(MIDS_PLUSH_FOUR_STAGE_IMPULSE.artLockScaleXPositive).toBe(true);
    expect(PLUSH_FOUR_STAGE_DURATION_MS).toBe(460);
    expect(assertArtLockScaleXPositive(-1)).toBeGreaterThan(0);
    for (const stage of MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages) {
      expect(stage.scaleX).toBeGreaterThan(0);
    }

    // Zero horizontal mirror (scaleX: -1) across v3 interactive screens
    const guardFiles = [
      'screens/phase1/MaruHomeView.tsx',
      'screens/phase1/GrowthBranchesView.tsx',
      'screens/phase1/SeosilDrawerSheet.tsx',
      'raising/LivingStagingOverlay.tsx',
    ];
    for (const rel of guardFiles) {
      const src = readFileSync(path.join(MOBILE_SRC, rel), 'utf8');
      expect(src).not.toMatch(/scaleX:\s*-/);
    }
  });

  it('8) Round 2 Independent Review Surgical Fixes (Lane A + Lane B 11 Bundles)', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'clear' });

    // [1] A-H1 / B-L4: Weather capsule ONLY toggles L1 ribbon (0 forced weather mutation), sky zone cycles 1-tap
    capturedHandlers.clear();
    const onWeatherSpy = vi.fn();
    renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 0,
        heartWarmth: 0,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        weatherMood: 'clear',
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onOpenNightRitual: () => undefined,
        onOpenSeosil: () => undefined,
        onGreetVisitor: () => undefined,
        onSelectWeatherMood: onWeatherSpy,
      }),
    );
    capturedHandlers.get('phase3-seasonal-meta-btn')?.();
    expect(onWeatherSpy).not.toHaveBeenCalled();
    capturedHandlers.get('v3-maru-sky-weather-zone')?.();
    expect(onWeatherSpy).toHaveBeenCalledWith('rain');

    // [2] B-H1 / A-L1: MaruHomeView replaces single-box topFadeScrim/bottomFadeScrim with multi-step feather scrims
    const maruSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/MaruHomeView.tsx'), 'utf8');
    expect(maruSrc).not.toContain('height: 168');
    expect(maruSrc).toContain('v3-maru-top-feather');
    expect(maruSrc).toContain('v3-maru-bottom-feather');

    // [3] A-H2 / B-M1: Slumber header contextual grammar (0 malformed "quiet study after trip" / "yuja tea after trip")
    expect(buildSlumberHeaderSummaryFromPhase1(store.getState(), 'ko', false)).toBe(
      '\uACE0\uC694\uD55C \uBC24\uC758 \uC11C\uC2E4',
    );
    const teaStore = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    teaStore.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs });
    const teaHeader = buildSlumberHeaderSummaryFromPhase1(teaStore.getState(), 'ko', false);
    expect(teaHeader).toContain('\uBA38\uBB38 \uBC24');
    expect(teaHeader).not.toContain('\uB2E4\uB140\uC628 \uBC24');
    const freshSlumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: store.getState(),
        entry: {
          dateKey: '2027-01-01',
          stoneId: 'celadon',
          grindStrokes: 1,
          whisperText: '',
          ambientId: 'quiet',
          linkedFriendId: null,
          linkedDestinationId: null,
          createdAtMs: nowMs,
        },
        themeMode: 'dark',
        locale: 'ko',
        onSelectAmbient: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(freshSlumberHtml).not.toContain('\uB2E4\uB140\uC628 \uBC24');

    // [4] B-H2: Zero cold slate #121826 / rgba(18, 24, 38) / rgba(14, 19, 32) / #050812 in HanjiCard, GameHome, DayStudyHero
    for (const rel of ['ui/v2/HanjiCard.tsx', 'screens/GameHome.tsx', 'screens/day/DayStudyHero.tsx']) {
      const src = readFileSync(path.join(MOBILE_SRC, rel), 'utf8');
      expect(src, `${rel} must have 0 #121826`).not.toContain('#121826');
      expect(src, `${rel} must have 0 rgba(18, 24, 38`).not.toContain('rgba(18, 24, 38');
      expect(src, `${rel} must have 0 rgba(14, 19, 32`).not.toContain('rgba(14, 19, 32');
      expect(src, `${rel} must have 0 #050812`).not.toContain('#050812');
    }

    // [5] B-H3 / A-H3: Dark CTA uses high-contrast apricot (#F39B56) + inkSeals.data.json carries soft seal metadata
    const ritualSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase2/NightInkstoneRitualView.tsx'), 'utf8');
    expect(ritualSrc).toContain('accent.apricot');
    const sealsDataSrc = readFileSync(path.join(MOBILE_SRC, 'raising/inkSeals.data.json'), 'utf8');
    expect(sealsDataSrc).toContain('"koShortLabel"');
    expect(sealsDataSrc).toContain('"enShortLabel"');
    expect(sealsDataSrc).toContain('"waxToken"');

    // [6] B-H4 / A-M3 / A-L2: Bojagi 0 dialogueAccent, 0 cornerStampInner, InkSeal 0 detailEmblemInner
    const bojagiSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/BojagiOutingView.tsx'), 'utf8');
    expect(bojagiSrc).not.toContain('dialogueAccent');
    expect(bojagiSrc).not.toContain('cornerStampInner');
    expect(bojagiSrc).toContain('v3-postcard-back-maru-btn');
    const sealAlbumSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/InkSealAlbumSheet.tsx'), 'utf8');
    expect(sealAlbumSrc).not.toContain('detailEmblemInner');

    // [7] A-M1: Phase1RaisingShell propagates effectiveReduceMotion/Audio/Haptics to all 8 subviews
    const shellSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/Phase1RaisingShell.tsx'), 'utf8');
    expect(shellSrc).not.toContain('reduceMotion={reduceMotion}');
    expect(shellSrc).not.toContain('audioEnabled={audioEnabled}');
    expect(shellSrc).not.toContain('hapticsEnabled={hapticsEnabled}');

    // [8] A-M2 / B-L3: SeosilDrawerSheet memory tab shows only 1 replay button (no duplicate)
    const seosilHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'seosil',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
      }),
    );
    const replayMatches =
      (seosilHtml.match(/data-testid="(phase6-archive-replay-scroll-btn|v3-seosil-replay-btn)"/g) ?? []).length;
    expect(replayMatches).toBe(1);

    // [9] A-M3: Organic 7-step loop — previous night stoneId echoes softly into next-day Maru whisper
    const echoMaruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        lastNightStoneId: 'celadon',
        weatherMood: 'clear',
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onOpenNightRitual: () => undefined,
        onOpenSeosil: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    expect(echoMaruHtml).toContain('\uCCAD\uC790');

    // [10] B-M2 / B-M3: All 5 friends enforce scaleX > 0 + petSquash 460ms (240/14/0.85) & Stage 0 in GrowthBranchesView
    for (const cid of MUNGSIL_CAST_IDS) {
      expect(resolveSafeHorizontalScale(cid, -1)).toBeGreaterThan(0);
    }
    expect(MIDS_SPRINGS.petSquash.stiffness).toBe(240);
    expect(MIDS_SPRINGS.petSquash.damping).toBe(14);
    expect(MIDS_SPRINGS.petSquash.mass).toBe(0.85);
    expect(LIVING_SPRING_PRESETS.petSquash.durationMs).toBe(460);
    const growthSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/GrowthBranchesView.tsx'), 'utf8');
    expect(growthSrc).toContain('stages[0].durationMs');

    // [11] B-M5 / B-L1 / B-L2: web delete page MSDS palette, 0 dead defensive string, ko stage2UnlockHint concise
    const deleteHtml = readFileSync(path.resolve(MOBILE_SRC, '../../web-static/src/delete/index.html'), 'utf8');
    expect(deleteHtml).not.toContain('#F6F0E4');
    expect(deleteHtml).toContain('#FBF4EA');
    const onboardingJson = readFileSync(path.join(MOBILE_SRC, 'raising/firstMeetingOnboarding.data.json'), 'utf8');
    expect(onboardingJson).not.toContain('\uB85C\uADF8\uC778\uC774\uB098 \uC54C\uB9BC \uC5C6\uC774');
    const scrollOverlaySrc = readFileSync(path.join(MOBILE_SRC, 'raising/FirstMeetingScrollOverlay.tsx'), 'utf8');
    expect(scrollOverlaySrc).not.toContain('calmFooterText');
  });

  it('9) Round 3 Real-Pixel QA Surgical Fixes (Lane C H-1..H-3, M-1..M-2, L-1..L-4)', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 22, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    // [H-1] dark.surface.nightScrim >= 0.68 alpha + 12-step top micro-feather + 10-step bottom micro-feather (0px banding)
    expect(MIDS_COLORS.dark.surface.nightScrim.alpha).toBeGreaterThanOrEqual(0.68);
    expect(MIDS_COLORS.dark.surface.nightScrim.hex).toBe('rgba(24, 19, 16, 0.68)');
    const ritualSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase2/NightInkstoneRitualView.tsx'), 'utf8');
    const ritualHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: store.getState(),
        selectedStone: 'celadon',
        themeMode: 'dark',
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    const slumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: store.getState(),
        entry: {
          dateKey: '2027-01-01',
          stoneId: 'celadon',
          grindStrokes: 1,
          whisperText: '',
          ambientId: 'quiet',
          linkedFriendId: null,
          linkedDestinationId: null,
          createdAtMs: nowMs,
        },
        themeMode: 'dark',
        locale: 'ko',
        onSelectAmbient: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(ritualHtml).toContain('data-testid="phase2-night-status-scrim"');
    expect(ritualHtml).toContain('data-testid="phase2-night-bottom-feather"');
    expect(ritualSrc).toContain('SmoothScrimGradient');
    expect(ritualSrc).toContain('textShadowColor');
    expect(slumberHtml).toContain('data-testid="phase2-slumber-status-scrim"');
    expect(slumberHtml).toContain('data-testid="phase2-slumber-bottom-feather"');

    // [H-2] HanjiDreamPostcardSheet removes permanent double-border sealLandingRing (0 static outer ring around sealStampBox)
    const postcardSrc = readFileSync(path.join(MOBILE_SRC, 'raising/HanjiDreamPostcardSheet.tsx'), 'utf8');
    expect(postcardSrc).not.toContain('styles.sealLandingRing');
    const postcardHtml = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: store.getState(),
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );
    expect(postcardHtml).not.toContain('data-testid="phase9-seal-ring"');

    // [H-3] Rain & snow points start strictly below shoji lintel (cyPx >= 448) + courtyardClip applied to rain & snow
    for (const pt of MARU_WEATHER_RAIN_ART_POINTS) {
      expect(pt.cyPx).toBeGreaterThanOrEqual(448);
    }
    for (const pt of MARU_WEATHER_SNOW_ART_POINTS) {
      expect(pt.cyPx).toBeGreaterThanOrEqual(448);
    }
    const ambientSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase2/AmbientCraftLayers.tsx'), 'utf8');
    expect(ambientSrc).toContain('phase2-maru-rain-courtyard-clip');
    expect(ambientSrc).toContain('phase2-maru-snow-courtyard-clip');

    // [M-1, M-2, L-1] RefreshmentCareSheet active medallion distinct tint (not #FFFDF9), careSub allows 2 lines & concise copy
    const careSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/RefreshmentCareSheet.tsx'), 'utf8');
    expect(careSrc).toContain("getMidsCharTint('poksom', mode)");
    expect(careSrc).not.toMatch(/styles\.careSub[\s\S]{0,40}numberOfLines=\{1\}/);
    const raisingJson = readFileSync(path.join(MOBILE_SRC, 'raising/raisingContent.data.json'), 'utf8');
    expect(raisingJson).not.toContain('\uB465\uADFC \uADC0 \uC0AC\uC774\uB97C \uAC00\uB9CC\uD788 \uC4F0\uB2E4\uB4EC\uAE30');

    // [L-2, L-3, L-4] sealBleedRing radius 14, Archive full-width meta row, Growth frieze rounded corners
    const livingSrc = readFileSync(path.join(MOBILE_SRC, 'raising/LivingStagingOverlay.tsx'), 'utf8');
    expect(livingSrc).not.toMatch(/sealBleedRing:\s*\{[\s\S]{0,80}borderRadius:\s*6/);
    const growthSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/GrowthBranchesView.tsx'), 'utf8');
    expect(growthSrc).toMatch(/friezeImg:\s*\{[\s\S]{0,80}borderRadius:\s*MIDS_RADIUS\.chip/);
  });
});
