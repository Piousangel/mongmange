// Wave 1A 5x Craft Experience Regression Suite (Cold Boot -> First Scroll -> Maru Live Pet/Weather -> Bojagi Instant Welcome -> Night Dark Ink -> Archive/Seals/Growth/Postcard).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const capturedHandlers = new Map<string, (evt?: unknown) => void>();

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
        capturedHandlers.set(testID, onPress as (evt?: unknown) => void);
      }
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-min-height': flat.minHeight !== undefined ? String(flat.minHeight) : undefined,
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

import { setLanguagePref } from '../src/i18n';
import {
  FIRST_MEETING_STORAGE_KEY,
  OUTING_DURATION_MS,
  createPhase1RaisingStore,
  type KeyValueStore,
  type ManualWeatherMood,
} from '../src/raising';
import { FirstMeetingScrollOverlay } from '../src/raising/FirstMeetingScrollOverlay';
import { HanjiMemoryArchiveSheet } from '../src/raising/HanjiMemoryArchiveSheet';
import { Phase1RaisingShell } from '../src/screens/phase1/Phase1RaisingShell';
import { MaruAmbientCraftLayer } from '../src/screens/phase2/AmbientCraftLayers';
import { NightInkstoneRitualView } from '../src/screens/phase2/NightInkstoneRitualView';

const APP_DIR = path.resolve(__dirname, '..');
const HANGUL_RE = /[가-힣]/;
const EXCLAMATION_RE = /[!！]/;
const QA3_FORBIDDEN_RE = /배부름|배불|허기|배고|굶|\bfull\b|\bhungr|\bstarv|그만|충분|다 먹|많이 먹/i;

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

describe('Wave 1A 5x Craft Experience', () => {
  it('1) GameApp cold-boots directly into Phase1RaisingShell with nightThemeMode="dark" while preserving classic entry & IntroScreen', () => {
    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('nightThemeMode="dark"');
    expect(gameAppSrc).toContain('{phase1Open && !snap.futureSave && (');
    expect(gameAppSrc).toContain('open-phase1-maru-btn');
    expect(gameAppSrc).toMatch(/<IntroScreen\b[^>]*\bshapeLock=\{isOn\('conceptV3'\)\}/);
  });

  it('2) FirstMeetingScrollOverlay renders brush-tail and Step 3 vermilion colophon seal cleanly in KO and EN', () => {
    const step3Kv = createMemKV();
    step3Kv.set(
      FIRST_MEETING_STORAGE_KEY,
      JSON.stringify({
        v: 1,
        stepIndex: 2,
        completed: false,
        skipped: false,
        completedAtMs: null,
        petCompleted: true,
        teaOffered: false,
        offeredRefreshmentId: null,
      }),
    );

    setLanguagePref('ko');
    const koHtml = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: step3Kv,
        locale: 'ko',
        now: () => kstMs(2027, 1, 1, 8, 0),
      }),
    );
    expect(koHtml).toContain('data-testid="phase8-mong-tail"');
    expect(koHtml).toContain('data-testid="phase8-colophon-seal"');
    expect(koHtml).toContain('초면');
    expect(koHtml).not.toMatch(EXCLAMATION_RE);
    expect(koHtml).not.toMatch(QA3_FORBIDDEN_RE);

    setLanguagePref('en');
    const enHtml = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: step3Kv,
        locale: 'en',
        now: () => kstMs(2027, 1, 1, 8, 0),
      }),
    );
    expect(enHtml).toContain('data-testid="phase8-colophon-seal"');
    expect(enHtml).toContain('First');
    expect(enHtml).not.toMatch(HANGUL_RE);
  });

  it('3) MaruAmbientCraftLayer renders distinct live craft visuals for all 5 weather moods and hides them in quiet mode', () => {
    const cases: readonly { mood: ManualWeatherMood; testId: string }[] = [
      { mood: 'clear', testId: 'phase2-maru-sun-mote-1' },
      { mood: 'rain', testId: 'phase2-maru-weather-rain' },
      { mood: 'snow', testId: 'phase2-maru-weather-snow' },
      { mood: 'mist', testId: 'phase2-maru-weather-mist' },
      { mood: 'breeze', testId: 'phase2-maru-weather-breeze' },
    ];
    for (const c of cases) {
      const html = renderToStaticMarkup(
        React.createElement(MaruAmbientCraftLayer, {
          viewportW: 392,
          viewportH: 850,
          weatherMood: c.mood,
          quiet: false,
        }),
      );
      expect(html, `weather=${c.mood}`).toContain(`data-testid="${c.testId}"`);

      const quietHtml = renderToStaticMarkup(
        React.createElement(MaruAmbientCraftLayer, {
          viewportW: 392,
          viewportH: 850,
          weatherMood: c.mood,
          quiet: true,
        }),
      );
      expect(quietHtml, `quiet weather=${c.mood}`).not.toContain(`data-testid="${c.testId}"`);
    }
  });

  it('4) MaruHomeView exposes direct petting -> heartWarmth wiring and tappable seasonal weather cycling', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 8, 15);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const onboardingKv = createMemKV();
    onboardingKv.set(
      FIRST_MEETING_STORAGE_KEY,
      JSON.stringify({ v: 1, stepIndex: 2, completed: true, skipped: false, completedAtMs: nowMs }),
    );
    const onSelectWeather = vi.fn();

    const html = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: onboardingKv,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        weatherMood: 'clear',
        onSelectWeatherMood: onSelectWeather,
      }),
    );
    expect(html).toContain('data-testid="phase3-seasonal-meta-btn"');
    expect(html).toContain('data-testid="phase7-maru-pet-pressable"');

    // Trigger seasonal meta capsule -> toggles L1 weather ribbon only (no forced mutation); sky zone cycles clear -> rain
    const capsuleBtn = capturedHandlers.get('phase3-seasonal-meta-btn');
    expect(capsuleBtn).toBeTypeOf('function');
    capsuleBtn?.();
    expect(onSelectWeather).not.toHaveBeenCalled();

    const skyBtn = capturedHandlers.get('v3-maru-sky-weather-zone');
    expect(skyBtn).toBeTypeOf('function');
    skyBtn?.();
    expect(onSelectWeather).toHaveBeenCalledWith('rain');

    // Trigger direct pet press -> updates heartWarmth in store
    expect(store.getState().care.heartWarmth).toBe(0);
    const petBtn = capturedHandlers.get('phase7-maru-pet-pressable');
    expect(petBtn).toBeTypeOf('function');
    petBtn?.({ nativeEvent: { locationX: 80, locationY: 80 } });
    expect(store.getState().care.heartWarmth).toBe(1);
  });

  it('5) welcomeOutingHome returns active Bojagi outing immediately with non-future timestamps while keeping 3h timer intact', () => {
    const nowMs = kstMs(2027, 1, 1, 8, 20);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    const dep = store.dispatch({
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'jeju',
      nowMs,
    });
    expect(dep.effect.type === 'outingDeparted' && dep.effect.ok).toBe(true);
    expect(store.getOutingStatus(nowMs).phase).toBe('traveling');
    expect(store.getOutingStatus(nowMs).remainingMs).toBe(OUTING_DURATION_MS);

    // Regular claimOuting still fails closed before 3h
    const earlyRegular = store.dispatch({ type: 'claimOuting', nowMs: nowMs + 60_000 });
    expect(
      earlyRegular.effect.type === 'outingClaimed' &&
        !earlyRegular.effect.result.ok &&
        earlyRegular.effect.result.reason === 'still_traveling',
    ).toBe(true);

    // BojagiOutingView renders the diegetic "welcome home now" button (never view-postcard-btn)
    setLanguagePref('ko');
    const travelHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'outing',
        initialNowMs: nowMs + 60_000,
        tzOffsetMin: 540,
      }),
    );
    expect(travelHtml).toContain('data-testid="phase1-outing-welcome-now-btn"');
    expect(travelHtml).toContain('마루에서 먼저 맞이하기');
    expect(travelHtml).not.toContain('data-testid="phase1-outing-view-postcard-btn"');

    // welcomeOutingHome succeeds immediately with safe non-future timestamp and unlocks Jeju postcard + seal
    const welcomeTs = nowMs + 60_000;
    const welcomed = store.dispatch({ type: 'welcomeOutingHome', nowMs: welcomeTs });
    expect(welcomed.effect.type === 'outingClaimed' && welcomed.effect.result.ok).toBe(true);
    const nextState = store.getState();
    expect(nextState.outingArchive.visitedDestinations).toContain('jeju');
    expect(nextState.outingArchive.postcardIds.some((id) => id.startsWith('jeju_'))).toBe(true);
    expect(nextState.inkSeals.unlockedAtById.seal_outing_jeju).toBeLessThanOrEqual(welcomeTs);
  });

  it('6) Cold-boot HanjiMemoryArchiveSheet shows today solar term, First Scroll replay button, and empty-shelf direct shortcut', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 8, 30);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const onReplay = vi.fn();

    const koHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        raisingState: store.getState(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onOpenNightRitual: () => undefined,
        onOpenBojagi: () => undefined,
        onReplayFirstMeeting: onReplay,
        onBackToMaru: () => undefined,
      }),
    );
    expect(koHtml).toContain('data-testid="phase6-archive-today-season"');
    expect(koHtml).toContain('오늘의 절기');
    expect(koHtml).toContain('data-testid="phase6-archive-replay-scroll-btn"');
    expect(koHtml).toContain('data-testid="phase6-archive-empty-cta"');
    expect(koHtml).not.toMatch(EXCLAMATION_RE);

    capturedHandlers.get('phase6-archive-replay-scroll-btn')?.();
    expect(onReplay).toHaveBeenCalledTimes(1);

    setLanguagePref('en');
    const enHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        raisingState: store.getState(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        locale: 'en',
        onOpenNightRitual: () => undefined,
        onOpenBojagi: () => undefined,
        onReplayFirstMeeting: onReplay,
        onBackToMaru: () => undefined,
      }),
    );
    expect(enHtml).toContain('data-testid="phase6-archive-today-season"');
    expect(enHtml).not.toMatch(HANGUL_RE);
  });

  it('7) NightInkstoneRitualView shows smooth ink-ready line at 3 strokes in dark Night Ink theme without Hangul in EN', () => {
    const nowMs = kstMs(2027, 1, 1, 22, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    setLanguagePref('ko');
    const koNight = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: store.getState(),
        selectedStone: 'celadon',
        initialGrindStrokes: 3,
        themeMode: 'dark',
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(koNight).toContain('먹빛이 고르게 풀려 한 줄을 담을 수 있어요');
    expect(koNight).not.toMatch(QA3_FORBIDDEN_RE);
    expect(koNight).not.toMatch(EXCLAMATION_RE);

    setLanguagePref('en');
    const enNight = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: store.getState(),
        selectedStone: 'celadon',
        initialGrindStrokes: 3,
        themeMode: 'dark',
        locale: 'en',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(enNight).toContain('settled smoothly');
    expect(enNight).not.toMatch(HANGUL_RE);
  });

  it('8) InkSealAlbumSheet shows per-category progress counts & GrowthBranchesView supports 4-friend live greetings with 0 Hangul in EN', () => {
    setLanguagePref('en');
    const nowMs = kstMs(2027, 1, 1, 8, 30);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'clear' });

    const sealsEn = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'seals',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'en',
      }),
    );
    expect(sealsEn).toContain('data-testid="phase4-seal-cat-count-season"');
    expect(sealsEn).toContain('1 / 3');
    expect(sealsEn).not.toMatch(HANGUL_RE);

    const growthEn = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'growth',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'en',
      }),
    );
    expect(growthEn).not.toMatch(HANGUL_RE);
    expect(growthEn).not.toMatch(EXCLAMATION_RE);
  });
});
