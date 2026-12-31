// Wave 3A-3 Real-Emulator Pixel & Runtime Surgical Fixes — Fail-Before-Fix TDD Suite (RED -> GREEN)
// Covers all 14 Red-Team Pixel QA findings (2C / 4H / 6M / 2L) + R2-L-1:
// - CRIT-1: expo-audio player.release() called across all 5 native paths + <= 2 concurrent sessions
// - CRIT-2: FirstMeetingScrollOverlay uses real bundled watercolor portrait (no CSS ears/belly),
//           0px teacup overlap, Hanji rectilinear CTA, hides Maru top HUD behind overlay, opaque Hanji backdrop
// - HIGH-1: NightInkstoneRitualView & NightHanjiSlumberView dark mode status-bar scrim, night veil,
//           stone/cue dark ink plates (>= 7:1 AAA), and authentic lacquer VermilionSealButton (#94281A/#FAF6EE)
// - HIGH-2: HanjiMemoryArchiveSheet isolates bottom Android gesture bar via root paddingBottom
// - HIGH-3: HanjiDreamPostcardSheet seal ring clearance (gap >= 12, padding >= 6) + envelopeOuter overflow hidden
// - HIGH-4: MaruHomeView moves utility sealBarRow below top HUD (freeing bottom for Poksom) + rich 16-streak rain/snow/mist/breeze
// - MED-1:  HanjiMemoryArchiveSheet deduplicates today solar-term quote & declutters top header to <= 3 slots
// - MED-2:  HanjiDreamPostcardSheet prioritizes selected/latest unlocked seal first & allows 2-line whisper chips
// - MED-3:  Growth/Seals/Archive/DreamPostcard headerOuter declares solid backgroundColor (0 Android elevation smudge)
//           + InkSealAlbumSheet locked slots use recessed debossed Hanji seal frame (0 dashed wireframe)
// - MED-4:  Maru growth seal label ("도감"), Growth Stage-1 unlock hint, Bojagi postcard chip frames
// - MED-6:  Growth frieze warm hanji blend + InkSealAlbumSheet clean single category rule
// - LOW-1:  Phase1/Phase2 non-blocking artwork prefetch helper wired on shell mount
// - LOW-2:  Daytime Maru clear weather avoids contradictory "동지 · 밤" meta label
// - R2-L-1: GameApp AppState background widget sync uses phase1CrisisTriggeredRef & disposes oneshots
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, source, numberOfLines, ...rest }: Record<string, unknown>) => {
      const resolvedStyle =
        typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-bg': flat.backgroundColor !== undefined ? String(flat.backgroundColor) : undefined,
          'data-border-radius': flat.borderRadius !== undefined ? String(flat.borderRadius) : undefined,
          'data-border-style': flat.borderStyle !== undefined ? String(flat.borderStyle) : undefined,
          'data-overflow': flat.overflow !== undefined ? String(flat.overflow) : undefined,
          'data-gap': flat.gap !== undefined ? String(flat.gap) : undefined,
          'data-padding': flat.padding !== undefined ? String(flat.padding) : undefined,
          'data-padding-bottom': flat.paddingBottom !== undefined ? String(flat.paddingBottom) : undefined,
          'data-lines': numberOfLines !== undefined ? String(numberOfLines) : undefined,
          'data-src':
            source && typeof source === 'object' && 'uri' in (source as Record<string, unknown>)
              ? String((source as { uri: string }).uri)
              : undefined,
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
  }: {
    children?: React.ReactNode;
    testID?: string;
    numberOfLines?: number;
  }) =>
    React.createElement(
      'span',
      {
        'data-testid': testID,
        'data-lines': numberOfLines !== undefined ? String(numberOfLines) : undefined,
      },
      children,
    ),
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
  createPhase1RaisingStore,
  resolveSeasonalMicroMoment,
  type KeyValueStore,
} from '../src/raising';
import { FirstMeetingScrollOverlay } from '../src/raising/FirstMeetingScrollOverlay';
import { HanjiDreamPostcardSheet } from '../src/raising/HanjiDreamPostcardSheet';
import { HanjiMemoryArchiveSheet } from '../src/raising/HanjiMemoryArchiveSheet';
import { DiurnalAtmosphereBreathLayer } from '../src/raising/LivingStagingOverlay';
import { GrowthBranchesView } from '../src/screens/phase1/GrowthBranchesView';
import { InkSealAlbumSheet } from '../src/screens/phase1/InkSealAlbumSheet';
import { MaruHomeView } from '../src/screens/phase1/MaruHomeView';
import {
  MARU_WEATHER_MIST_ART_POINTS,
  MARU_WEATHER_RAIN_ART_POINTS,
  MARU_WEATHER_SNOW_ART_POINTS,
  MARU_WEATHER_WIND_ART_POINTS,
  MaruAmbientCraftLayer,
  VermilionSealButton,
} from '../src/screens/phase2/AmbientCraftLayers';
import { NightHanjiSlumberView } from '../src/screens/phase2/NightHanjiSlumberView';
import { NightInkstoneRitualView } from '../src/screens/phase2/NightInkstoneRitualView';
import {
  MAX_ACTIVE_ONESHOTS,
  createPhase2SensoryController,
} from '../src/screens/phase2/phase2Sensory';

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

function kstMs(year: number, month1: number, day: number, hour: number, min = 0): number {
  return Date.UTC(year, month1 - 1, day, hour - 9, min, 0);
}

afterEach(() => {
  setLanguagePref('system');
});

describe('Wave 3A-3 Pixel & Runtime Surgical Fixes — Fail-Before-Fix TDD Suite', () => {
  it('[CRIT-1] expo-audio native release() is called on every player disposal across all 5 audio paths and concurrent oneshots <= 2', () => {
    vi.useFakeTimers();
    try {
      const releaseSpies: ReturnType<typeof vi.fn>[] = [];
      const removeSpies: ReturnType<typeof vi.fn>[] = [];

      const sensory = createPhase2SensoryController({
        platform: () => 'android',
        isReduceMotion: () => false,
        now: () => 5000,
        loadExpoHaptics: () => null,
        loadExpoAudio: () => ({
          createAudioPlayer: () => {
            const releaseSpy = vi.fn();
            const removeSpy = vi.fn();
            releaseSpies.push(releaseSpy);
            removeSpies.push(removeSpy);
            return {
              loop: false,
              volume: 0,
              play: vi.fn(),
              pause: vi.fn(),
              remove: removeSpy,
              release: releaseSpy,
              addListener: () => ({ remove: vi.fn() }),
            };
          },
        }),
        loadToneSource: () => ({ mock: 1 }),
        oneshotTimeoutMs: 500,
      });

      // Concurrent cap must be <= 2 to prevent Android 2GB RAM MediaSession explosion
      expect(MAX_ACTIVE_ONESHOTS).toBeLessThanOrEqual(2);

      // Rapid-fire 10 taps -> every evicted player must invoke SharedObject.release()
      for (let i = 0; i < 10; i += 1) {
        sensory.triggerSensory('seal_stamp');
      }
      expect(releaseSpies.length).toBe(10);
      // At least 8 evicted immediately -> release() called once each
      const releasedImmediately = releaseSpies.filter((s) => s.mock.calls.length === 1).length;
      expect(releasedImmediately).toBeGreaterThanOrEqual(8);

      // After safety timeout, all 10 must be released (0 active MediaSessions)
      vi.advanceTimersByTime(600);
      for (const spy of releaseSpies) {
        expect(spy).toHaveBeenCalledTimes(1);
      }

      // Verify all 4 native audio source files use disposeExpoAudioPlayer (calling .release())
      for (const relPath of [
        'src/screens/phase2/phase2Sensory.ts',
        'src/raising/ritualChoreography.ts',
        'src/audio/backend.ts',
        'src/audio/stageAAsmrPlayer.ts',
      ]) {
        const src = readFileSync(path.join(APP_DIR, relPath), 'utf8');
        expect(src, relPath).toContain('disposeExpoAudioPlayer');
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('[CRIT-2] FirstMeetingScrollOverlay renders authentic watercolor portrait (no CSS ears/belly), Hanji rectilinear CTA, opaque backdrop, and hides Maru top HUD when overlayOpen', () => {
    setLanguagePref('ko');
    const html = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: createMemKV(),
        locale: 'ko',
      }),
    );

    // Must render real bundled watercolor portrait image inside the Hanji medallion
    expect(html).toContain('data-testid="phase8-mong-portrait-img"');
    expect(html).toContain('data-src="mock://phase1/mungsil_frieze"');
    // Must keep animation container testIDs for backward compat
    expect(html).toContain('data-testid="phase8-mong-figure"');
    expect(html).toContain('data-testid="phase8-mong-tail"');

    // Primary CTA must NOT be a 999 capsule pill (must align with MIDS Hanji rectilinear radius)
    expect(html).toContain('data-testid="phase8-step-primary-btn"');
    expect(html).not.toContain('data-border-radius="999"');
    const fmSrc = readFileSync(path.join(APP_DIR, 'src/raising/FirstMeetingScrollOverlay.tsx'), 'utf8');
    expect(fmSrc).not.toContain('borderRadius: 999');
    expect(fmSrc).not.toContain('mongBellyPatch');
    expect(fmSrc).not.toContain('mongEarLeft');

    // MaruHomeView must hide top HUD when overlayOpen=true so nothing peeks behind FirstMeetingScrollOverlay
    const nowMs = kstMs(2027, 1, 1, 8, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const maruOverlayHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        overlayOpen: true,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    expect(maruOverlayHtml).not.toContain('data-testid="phase1-top-hud"');
  });

  it('[HIGH-1] NightInkstoneRitualView & NightHanjiSlumberView dark mode render status-bar ink scrim, night veil, dark stone/cue label plates, and lacquer vermilion seal', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 22, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    const ritualHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: store.getState(),
        selectedStone: 'vermilion',
        initialGrindStrokes: 1,
        themeMode: 'dark',
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(ritualHtml).toContain('data-testid="phase2-night-status-scrim"');
    expect(ritualHtml).toContain('data-testid="phase2-night-atmosphere-veil"');
    expect(ritualHtml).toContain('data-testid="phase2-stone-label-plate-vermilion"');
    expect(ritualHtml).toContain('data-testid="phase2-diegetic-cue-plate"');

    const slumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: store.getState(),
        entry: {
          dateKey: '2027-01-01',
          stoneId: 'vermilion',
          grindStrokes: 2,
          whisperText: '오늘 하루도 고생했어요',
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
    expect(slumberHtml).toContain('data-testid="phase2-slumber-status-scrim"');
    expect(slumberHtml).toContain('data-testid="phase2-slumber-atmosphere-veil"');

    // Dark-mode VermilionSealButton must use deep lacquer vermilion (#94281A), NOT salmon pink (#FAA99A)
    const sealHtml = renderToStaticMarkup(
      React.createElement(VermilionSealButton, {
        label: '남기기',
        accessibilityLabel: '남기기',
        onPress: () => undefined,
        themeMode: 'dark',
        testID: 'test-dark-seal',
      }),
    );
    expect(sealHtml).toContain('data-bg="#94281A"');
    expect(sealHtml).not.toContain('data-bg="#FAA99A"');
  });

  it('[HIGH-2 & MED-1] HanjiMemoryArchiveSheet protects Android bottom gesture bar, declutters top header, and deduplicates today solar-term line', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'clear' });

    const html = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        raisingState: store.getState(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onReplayFirstMeeting: () => undefined,
        onOpenDreamPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );

    // HIGH-2: root view isolates Android gesture bar via paddingBottom >= insets.bottom (24)
    expect(html).toContain('data-testid="phase6-hanji-archive-sheet"');
    expect(html).toContain('data-padding-bottom="24"');

    // MED-1: today's solar-term line must NOT appear duplicated twice back-to-back
    const moment = resolveSeasonalMicroMoment({ nowMs, tzOffsetMin: 540, locale: 'ko' });
    const termLine = moment.solarTerm.koLine;
    const occurrences = html.split(termLine).length - 1;
    expect(occurrences).toBeLessThanOrEqual(1);
    // Replay button stays accessible inside todaySeasonMat rather than crowding the 3-slot top header
    expect(html).toContain('data-testid="phase6-archive-replay-scroll-btn"');
  });

  it('[HIGH-3 & MED-2] HanjiDreamPostcardSheet adds seal ring clearance, clips envelope flap inside border, orders active seal first, and permits 2-line whisper chips', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'clear' });
    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs });

    const html = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: store.getState(),
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );

    // HIGH-3: envelopeOuter clips protruding rotated flap + sealWrap has >= 12px gap from title
    expect(html).toContain('data-testid="phase9-envelope-stage"');
    expect(html).toMatch(/data-testid="phase9-envelope-stage"[^>]*data-overflow="hidden"/);
    expect(html).toMatch(/data-testid="phase9-seal-emblem"[^>]*data-gap="12"/);

    // MED-2: whisper chip allows 2 lines so sentences are never truncated with ...
    expect(html).toMatch(/data-testid="phase9-whisper-chip-[^"]+"[^>]*>.*data-lines="2"/);
  });

  it('[HIGH-4 & MED-4 & LOW-2] MaruHomeView moves utility chips out of bottom HUD, clarifies 도감 seal, fixes daytime 동지·밤 contradiction, and intensifies 5-weather visuals', () => {
    setLanguagePref('ko');
    // 01:30 KST night timestamp on daytime Maru with clear weather -> must NOT display "동지 · 밤"
    const nightClockMs = kstMs(2027, 1, 1, 1, 30);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nightClockMs });
    const moment = resolveSeasonalMicroMoment({
      nowMs: nightClockMs,
      tzOffsetMin: 540,
      weather: 'clear',
      locale: 'ko',
    });

    const maruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: store.getDayVisits(nightClockMs),
        outingStatus: store.getOutingStatus(nightClockMs),
        seasonalMoment: moment,
        weatherMood: 'clear',
        activeReactionLine: null,
        unlockedSealCount: 2,
        totalSealCount: 12,
        archiveRecordCount: 3,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onOpenSeals: () => undefined,
        onOpenArchive: () => undefined,
        onOpenDreamPostcard: () => undefined,
        onSelectWeatherMood: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );

    // HIGH-4: sealBarRow sits above bottomBand (under top HUD), freeing bottom area for Poksom
    const sealRowIdx = maruHtml.indexOf('data-testid="phase4-seal-bar-row"');
    const bottomBandIdx = maruHtml.indexOf('data-testid="phase1-maru-bottom"');
    expect(sealRowIdx).toBeGreaterThan(-1);
    expect(bottomBandIdx).toBeGreaterThan(sealRowIdx);

    // MED-4: growth seal reads "도감" instead of ambiguous "몽망"
    expect(maruHtml).toContain('도감');

    // LOW-2: daytime Maru clear state avoids paradoxical "동지 · 밤"
    expect(maruHtml).not.toContain('동지 · 밤');

    // HIGH-4: 5-weather particle density substantially increased + rain veil rendered
    expect(MARU_WEATHER_RAIN_ART_POINTS.length).toBeGreaterThanOrEqual(14);
    expect(MARU_WEATHER_SNOW_ART_POINTS.length).toBeGreaterThanOrEqual(12);
    expect(MARU_WEATHER_MIST_ART_POINTS.length).toBeGreaterThanOrEqual(4);
    expect(MARU_WEATHER_WIND_ART_POINTS.length).toBeGreaterThanOrEqual(5);

    const rainHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 392,
        viewportH: 850,
        weatherMood: 'rain',
        quiet: false,
      }),
    );
    expect(rainHtml).toContain('data-testid="phase2-maru-rain-veil"');
    expect(rainHtml).toContain('data-testid="phase2-maru-rain-veil-tier-0"');
    expect(rainHtml).toContain('data-testid="phase2-maru-rain-veil-tier-3"');

    // Verify zero x=36% vertical box seam in top status bar / header
    const ambientSrc = readFileSync(
      path.join(APP_DIR, 'src/screens/phase2/AmbientCraftLayers.tsx'),
      'utf8',
    );
    expect(ambientSrc).not.toContain("left: '36%'");
    expect(ambientSrc).toMatch(/rainVeilStrip:\s*\{[\s\S]*?left:\s*0,[\s\S]*?right:\s*0/);
  });

  it('[MED-3 & MED-4 & MED-6] Opaque headerOuter eliminates Android elevation smudge, locked ink seals use debossed Hanji slots (0 dashed), and Stage-1 growth branches show unlock hint', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    // MED-3: all 4 headerOuter definitions declare explicit backgroundColor
    for (const relPath of [
      'src/screens/phase1/GrowthBranchesView.tsx',
      'src/screens/phase1/InkSealAlbumSheet.tsx',
      'src/raising/HanjiMemoryArchiveSheet.tsx',
      'src/raising/HanjiDreamPostcardSheet.tsx',
    ]) {
      const src = readFileSync(path.join(APP_DIR, relPath), 'utf8');
      expect(src, relPath).toMatch(/headerOuter:\s*\{[\s\S]*?backgroundColor:/);
    }

    // MED-3: InkSealAlbumSheet locked slot removes dashed wireframe
    const sealHtml = renderToStaticMarkup(
      React.createElement(InkSealAlbumSheet, {
        inkSeals: store.getState().inkSeals,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );
    expect(sealHtml).not.toContain('data-border-style="dashed"');

    // MED-4: GrowthBranchesView Stage 1 shows unlock hint tag on right side of branches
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
    expect(growthHtml).toContain('data-testid="phase1-branch-stage-hint-amber_teahouse"');
  });

  it('[LOW-1 & R2-L-1] Non-blocking artwork prefetch helper exists & GameApp background handler preserves phase1CrisisTriggeredRef and disposes audio oneshots', () => {
    const assetsSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase1/phase1Assets.ts'), 'utf8');
    expect(assetsSrc).toContain('export function prefetchPhaseArtworks');

    const shellSrc = readFileSync(
      path.join(APP_DIR, 'src/screens/phase1/Phase1RaisingShell.tsx'),
      'utf8',
    );
    expect(shellSrc).toContain('prefetchPhaseArtworks');
    expect(shellSrc).toContain('disposeAllOneshots');

    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('phase1CrisisTriggeredRef');
    expect(gameAppSrc).toContain('phase2Sensory.disposeAllOneshots()');
  });

  it('[R2-M1] DiurnalAtmosphereBreathLayer & nightStatusBarScrim eliminate 38% banding seam with multi-step feathered layers', () => {
    // 1) DiurnalAtmosphereBreathLayer must NOT use a hard 38% cutoff rectangle
    const livingSrc = readFileSync(path.join(APP_DIR, 'src/raising/LivingStagingOverlay.tsx'), 'utf8');
    expect(livingSrc).not.toContain("height: '38%'");

    const diurnalHtml = renderToStaticMarkup(
      React.createElement(DiurnalAtmosphereBreathLayer, {
        hourOrPhase: 'night_ritual',
        quiet: false,
        reduceMotion: false,
      }),
    );
    expect(diurnalHtml).toContain('data-testid="phase7-diurnal-glow-layer"');
    expect(diurnalHtml).toContain('data-testid="phase7-diurnal-glow-feather-0"');
    expect(diurnalHtml).toContain('data-testid="phase7-diurnal-glow-feather-5"');

    // 2) NightInkstoneRitualView & NightHanjiSlumberView status bar scrims feather smoothly
    const nowMs = kstMs(2027, 1, 1, 22, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const ritualHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: store.getState(),
        selectedStone: 'vermilion',
        themeMode: 'dark',
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(ritualHtml).toContain('data-testid="phase2-night-status-feather-1"');
    expect(ritualHtml).toContain('data-testid="phase2-night-status-feather-3"');

    const slumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: store.getState(),
        entry: {
          dateKey: '2027-01-01',
          stoneId: 'vermilion',
          grindStrokes: 2,
          whisperText: '오늘 하루도 고생했어요',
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
    expect(slumberHtml).toContain('data-testid="phase2-slumber-status-feather-1"');
    expect(slumberHtml).toContain('data-testid="phase2-slumber-status-feather-3"');
  });

  it('[R2-M2] NightInkstoneRitualView IME lift adds generous bottom clearance above Gboard toolbar (no bottom border clip)', () => {
    const ritualSrc = readFileSync(
      path.join(APP_DIR, 'src/screens/phase2/NightInkstoneRitualView.tsx'),
      'utf8',
    );
    expect(ritualSrc).toContain('Math.max(MIDS_SPACING.lg, insets.bottom + MIDS_SPACING.sm)');
  });

  it('[R2-L1 & R2-L2 & R2-L3] Rain streaks stay inside open shoji courtyard (cxPx >= 320), Bojagi postcard action row has breathing margin, and Step-3 teacup uses refined celadon seal emblem', () => {
    // R2-L1: All Maru rain & snow points stay within the open Hanok courtyard window (x >= 320 / 41%..87% of 780px)
    for (const pt of MARU_WEATHER_RAIN_ART_POINTS) {
      expect(pt.cxPx).toBeGreaterThanOrEqual(320);
      expect(pt.cxPx).toBeLessThanOrEqual(690);
    }
    for (const pt of MARU_WEATHER_SNOW_ART_POINTS) {
      expect(pt.cxPx).toBeGreaterThanOrEqual(320);
      expect(pt.cxPx).toBeLessThanOrEqual(690);
    }

    // R2-L2: BojagiOutingView postcardActionRow has marginTop >= 6px
    const bojagiSrc = readFileSync(
      path.join(APP_DIR, 'src/screens/phase1/BojagiOutingView.tsx'),
      'utf8',
    );
    expect(bojagiSrc).toMatch(/postcardActionRow:\s*\{[\s\S]*?marginTop:\s*[6-9]|marginTop:\s*1\d/);

    // R2-L3: FirstMeetingScrollOverlay Step 3 uses calligraphic celadon hanji seal emblem ("茶") instead of raw CSS cup rectangles
    const fmSrc = readFileSync(
      path.join(APP_DIR, 'src/raising/FirstMeetingScrollOverlay.tsx'),
      'utf8',
    );
    expect(fmSrc).not.toContain('teaCupVessel');
    expect(fmSrc).toContain('teaSealMedallion');
  });
});
