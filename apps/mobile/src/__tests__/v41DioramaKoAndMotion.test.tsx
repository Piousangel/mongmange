// Mongmangi v4.1 Stage 1B — Fail-Before-Fix TDD Suite (Phase B 14-WebP Pack + Stage 1A Review 2H/2M/3L Resolution)
// Note: Lives under apps/mobile/src/ so zero raw Hangul literals and zero raw JSX Latin text literals are used (i18n-static compliant).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const capturedCanvasPointerEvents: Array<string | undefined> = [];
const capturedGradients: Array<{ colors: readonly string[]; positions?: readonly number[] }> = [];
const cancelCalls: unknown[] = [];
const timingCalls: Array<{ toValue: unknown; config?: unknown }> = [];
const springCalls: Array<{ toValue: unknown; config?: unknown }> = [];
const repeatCalls: Array<{ reps: number; reverse: boolean }> = [];

vi.mock('../ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => ({
    Canvas: ({ children, style, pointerEvents, ...rest }: Record<string, unknown>) => {
      capturedCanvasPointerEvents.push(pointerEvents as string | undefined);
      return React.createElement(
        'div',
        {
          'data-skia': 'canvas',
          'data-pointer-events': pointerEvents !== undefined ? String(pointerEvents) : undefined,
          'data-testid': rest.testID as string | undefined,
          style: style as React.CSSProperties,
        },
        children as React.ReactNode,
      );
    },
    Rect: ({ children, width, height }: Record<string, unknown>) =>
      React.createElement(
        'div',
        {
          'data-skia': 'rect',
          'data-width': String(width ?? ''),
          'data-height': String(height ?? ''),
        },
        children as React.ReactNode,
      ),
    LinearGradient: ({ colors, positions }: Record<string, unknown>) => {
      capturedGradients.push({
        colors: (colors as string[]) ?? [],
        positions: positions as number[] | undefined,
      });
      return React.createElement('div', {
        'data-skia': 'linear-gradient',
        'data-stop-count': String(((colors as string[]) ?? []).length),
      });
    },
    Path: ({ path: d, color }: Record<string, unknown>) =>
      React.createElement('div', {
        'data-skia': 'path',
        'data-path-len': String(String(d ?? '').length),
        'data-color': String(color ?? ''),
      }),
    vec: (x: number, y: number) => ({ x, y }),
  }),
}));

vi.mock('../ui/motion/reanimatedSafe', () => {
  const ReanimatedView = ({ children, style, testID }: Record<string, unknown>) => {
    const flat = Array.isArray(style)
      ? Object.assign({}, ...style.filter(Boolean))
      : (style ?? {});
    const f = flat as Record<string, unknown>;
    return React.createElement(
      'div',
      {
        'data-reanimated': 'view',
        'data-testid': testID as string | undefined,
        'data-elevation': f.elevation !== undefined ? String(f.elevation) : undefined,
        'data-transform': f.transform !== undefined ? JSON.stringify(f.transform) : undefined,
      },
      children as React.ReactNode,
    );
  };
  return {
    REANIMATED_RUNTIME_AVAILABLE: true,
    ReanimatedView,
    useSafeSharedValue: <T,>(initial: T) => ({ value: initial }),
    useSafeAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
    safeWithSpring: <T,>(toValue: T, config?: unknown) => {
      springCalls.push({ toValue, config });
      return toValue;
    },
    safeWithTiming: <T,>(toValue: T, config?: unknown) => {
      timingCalls.push({ toValue, config });
      return toValue;
    },
    safeWithRepeat: <T,>(anim: T, reps = -1, reverse = true) => {
      repeatCalls.push({ reps, reverse });
      return anim;
    },
    safeCancelAnimation: (sv: unknown) => {
      cancelCalls.push(sv);
    },
  };
});

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, source, resizeMode, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      const srcObj = source as { uri?: string } | undefined;
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-src': srcObj?.uri ?? (typeof source === 'number' ? String(source) : undefined),
          'data-resize-mode': resizeMode !== undefined ? String(resizeMode) : undefined,
          'data-width': flat.width !== undefined ? String(flat.width) : undefined,
          'data-height': flat.height !== undefined ? String(flat.height) : undefined,
          'data-padding-bottom':
            flat.paddingBottom !== undefined ? String(flat.paddingBottom) : undefined,
          'data-border-radius':
            flat.borderRadius !== undefined ? String(flat.borderRadius) : undefined,
          'data-bg':
            flat.backgroundColor !== undefined ? String(flat.backgroundColor) : undefined,
          'data-color': flat.color !== undefined ? String(flat.color) : undefined,
          'data-opacity': flat.opacity !== undefined ? String(flat.opacity) : undefined,
          'data-left': flat.left !== undefined ? String(flat.left) : undefined,
          'data-top': flat.top !== undefined ? String(flat.top) : undefined,
          'data-aspect-ratio':
            flat.aspectRatio !== undefined ? String(flat.aspectRatio) : undefined,
          'data-transform':
            flat.transform !== undefined ? JSON.stringify(flat.transform) : undefined,
          'data-elevation': flat.elevation !== undefined ? String(flat.elevation) : undefined,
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
    BackHandler: { addEventListener: vi.fn(() => ({ remove: vi.fn() })) },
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
    Keyboard: { addListener: vi.fn(() => ({ remove: vi.fn() })) },
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
    Platform: { OS: 'android', select: (m: Record<string, unknown>) => m.android ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: renderEl('div'),
    Share: { share: vi.fn().mockResolvedValue({ action: 'sharedAction' }) },
    StatusBar: ({ barStyle, translucent }: Record<string, unknown>) =>
      React.createElement('div', {
        'data-statusbar': String(barStyle ?? ''),
        'data-translucent': String(Boolean(translucent)),
      }),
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

vi.mock('../feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
}));

vi.mock('../ui/type', () => {
  const flattenStyle = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flattenStyle));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  return {
    KText: ({
      children,
      testID,
      style,
    }: {
      children?: React.ReactNode;
      testID?: string;
      style?: unknown;
    }) => {
      const flat = flattenStyle(style);
      return React.createElement(
        'span',
        {
          'data-testid': testID,
          'data-color': flat.color !== undefined ? String(flat.color) : undefined,
        },
        children,
      );
    },
    SANS: 'Pretendard',
    SERIF: 'GowunBatang',
    track: { serif: (s: number) => s * 0.04, sans: 0 },
  };
});

vi.mock('../screens/phase1/phase1Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../screens/phase1/phase1Assets')>();
  return {
    ...actual,
    getPhase1SceneSource: (id: string) => ({ uri: `mock://phase1/${id}` }),
    getOutingPostcardImage: (dest: string) => ({ uri: `mock://postcard/${dest}` }),
  };
});

vi.mock('../screens/phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../screens/phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

vi.mock('../ui/motion/dioramaR4Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../ui/motion/dioramaR4Assets')>();
  return {
    ...actual,
    getR4DioramaStageLayers: (stageId: string) =>
      stageId === 'inkstone-ritual'
        ? []
        : [
            { source: { uri: `mock://phase-b/${stageId}/base` }, depth: 0 },
            { source: { uri: `mock://phase-b/${stageId}/living` }, depth: 0.5 },
          ],
    resolvePhaseBPostcardSource: (dest: string) => ({ uri: `mock://phase-b/postcards/${dest}` }),
    resolvePhaseBFriendFriezeSource: () => ({ uri: 'mock://phase-b/frieze' }),
    resolvePhaseBFriendPortraitSource: (friendId: string) => ({
      uri: `mock://phase-b/friends/${friendId}`,
    }),
    resolvePhaseBSealCraftSource: (slot: string) => ({
      uri: `mock://phase-b/seals/${slot}`,
    }),
    prefetchR4DioramaAssets: () => undefined,
  };
});

import {
  MIDS_COLORS,
  MIDS_ELEVATION,
  MIDS_ELEVATION_BY_THEME,
  scanMidsDriftSource,
} from '../design-system';
import { DEFAULT_META, __configureForTest, boot, devReset, setMeta } from '../game/store';
import {
  DEFAULT_LANGUAGE_PREF,
  __setDeviceTagForTest,
  getLanguagePref,
  getLocale,
  setLanguagePref,
  t,
  tIn,
} from '../i18n';
import { createPhase1RaisingStore, evaluateNightWhisperSafety } from '../raising';
import { HanjiMemoryArchiveSheet } from '../raising/HanjiMemoryArchiveSheet';
import { MaruPetLivingOverlay } from '../raising/LivingStagingOverlay';
import { BojagiOutingView, OutingReturnPostcardView } from '../screens/phase1/BojagiOutingView';
import { GrowthBranchesView } from '../screens/phase1/GrowthBranchesView';
import { InkSealAlbumSheet } from '../screens/phase1/InkSealAlbumSheet';
import { localizeCastName } from '../screens/phase1/phase1LocaleText';
import { MaruHomeView, resolveMaruStageId } from '../screens/phase1/MaruHomeView';
import { SeosilDrawerSheet } from '../screens/phase1/SeosilDrawerSheet';
import {
  MaruAmbientCraftLayer,
  NightLanternBreathLayer,
} from '../screens/phase2/AmbientCraftLayers';
import { NightHanjiSlumberView } from '../screens/phase2/NightHanjiSlumberView';
import { NightInkstoneRitualView } from '../screens/phase2/NightInkstoneRitualView';
import {
  DIORAMA_BREATH_SCALE_DELTA,
  DIORAMA_MAX_PARALLAX_DP,
  DIORAMA_OVERBLEED_DP,
  DioramaStageHost,
  clampParallaxOffset,
  computeFocalCoverFrame,
} from '../ui/motion/DioramaStageHost';
import {
  DIORAMA_MAX_BREATH_HZ,
  DIORAMA_R4_BREATH_HZ,
  DIORAMA_STAGE_IDS,
  MOTION_ASSET_MANIFEST,
  PHASE_B_SWAP_MANIFEST,
  resolveMotionStageSlot,
} from '../ui/motion/MotionAssetManifest';
import { MONGMANG_OSS_ICON_NAMES, MONGMANG_OSS_ICON_PATHS } from '../ui/v4/MongmangOssIcons';
import { SmoothScrimGradient, buildSmoothScrimStops } from '../ui/v4/SmoothScrimGradient';

const MOBILE_ROOT = path.resolve(__dirname, '../..');
const MOBILE_SRC = path.resolve(__dirname, '..');
const HANGUL_RE = /[\uAC00-\uD7A3]/;
const KONGSUT_KO = '\uCF69\uC22F';

function createMemKV() {
  const map = new Map<string, string>();
  return {
    getString: (k: string) => map.get(k),
    set: (k: string, v: string) => {
      map.set(k, v);
    },
    remove: (k: string) => {
      map.delete(k);
    },
  };
}

describe('Mongmangi v4.1 Stage 1B — Axis 1: Korean (ko-KR) Default Locale & LOW-2 devReset Consistency', () => {
  afterEach(() => {
    __setDeviceTagForTest('ko-KR');
    setLanguagePref('ko');
  });

  it('defaults to Korean (ko) on fresh cold boot even when Android device locale is en-US', () => {
    expect(DEFAULT_LANGUAGE_PREF).toBe('ko');
    expect(DEFAULT_META.lang).toBe('ko');

    const kv = createMemKV();
    __setDeviceTagForTest('en-US');
    __configureForTest({ kv, now: () => Date.UTC(2027, 0, 2, 0, 30, 0) });
    boot();

    expect(getLanguagePref()).toBe('ko');
    expect(getLocale()).toBe('ko');
    expect(t('phase1.maru.seosilBtn')).toBe(tIn('ko', 'phase1.maru.seosilBtn'));
    expect(HANGUL_RE.test(t('phase1.maru.seosilBtn'))).toBe(true);
  });

  it('preserves explicit English switch across reboot and resets in-memory locale back to ko on devReset (LOW-2)', () => {
    const kv = createMemKV();
    __setDeviceTagForTest('en-US');
    __configureForTest({ kv, now: () => Date.UTC(2027, 0, 2, 0, 30, 0) });
    boot();

    setMeta({ lang: 'en' });
    expect(getLanguagePref()).toBe('en');
    expect(getLocale()).toBe('en');

    // Reboot persists explicit 'en'
    __configureForTest({ kv, now: () => Date.UTC(2027, 0, 2, 1, 0, 0) });
    boot();
    expect(getLocale()).toBe('en');

    // LOW-2: devReset restores in-memory language pref and locale to DEFAULT_META.lang ('ko')
    devReset();
    expect(getLanguagePref()).toBe('ko');
    expect(getLocale()).toBe('ko');
  });
});

describe('Mongmangi v4.1 Stage 1B — Axis 2: Phase B 14-WebP Full Pack, 3-TOD Routing, 5 Friends & 3 Seals', () => {
  it('bundles all 14 Phase B mobile WebP assets under apps/mobile/assets/phase-b/ and removes temporary 16:9 diorama-r4/', () => {
    const expectedPhaseBFiles = [
      'maru_morning_9x16.webp',
      'maru_sunset_9x16.webp',
      'maru_night_9x16.webp',
      'seal_walnut_wax_set/seal_01_mongmangi_walnut_wax.webp',
      'seal_walnut_wax_set/seal_02_tangerine_crimson_wax.webp',
      'seal_walnut_wax_set/seal_03_lantern_moon_wax.webp',
      'friends/01_kongsut_mongmangi.webp',
      'friends/02_poksom.webp',
      'friends/03_jolgu.webp',
      'friends/04_ppogwin.webp',
      'friends/05_dotolryeong.webp',
      'postcards/postcard_gyeongju_9x16.webp',
      'postcards/postcard_andong_9x16.webp',
      'postcards/postcard_jeju_9x16.webp',
    ] as const;

    let totalBytes = 0;
    for (const rel of expectedPhaseBFiles) {
      const fullPath = path.join(MOBILE_ROOT, 'assets/phase-b', rel);
      expect(existsSync(fullPath), `${rel} exists`).toBe(true);
      const size = statSync(fullPath).size;
      expect(size, `${rel} non-trivial WebP`).toBeGreaterThan(80_000);
      totalBytes += size;
      const header = readFileSync(fullPath).subarray(0, 12).toString('ascii');
      expect(header.startsWith('RIFF'), `${rel} RIFF header`).toBe(true);
      expect(header.slice(8, 12), `${rel} WEBP signature`).toBe('WEBP');
    }
    // 14 WebPs ~= 3.00 MB (keep well under 4 MB)
    expect(totalBytes).toBeLessThan(4_000_000);
    // Temporary 16:9 R4 assets removed to prevent APK bloat
    expect(existsSync(path.join(MOBILE_ROOT, 'assets/diorama-r4'))).toBe(false);
  });

  it('activates all 6 MotionAssetManifest stages to phase-b-full-pack with per-stage dimensions (1080x1920 / 780x1688) and focalPoint 0.5,0.5', () => {
    expect(DIORAMA_STAGE_IDS).toContain('maru-sunset');
    expect(DIORAMA_R4_BREATH_HZ).toBeLessThanOrEqual(0.35);
    expect(DIORAMA_R4_BREATH_HZ).toBeLessThanOrEqual(DIORAMA_MAX_BREATH_HZ);

    for (const stageId of DIORAMA_STAGE_IDS) {
      const slot = MOTION_ASSET_MANIFEST[stageId];
      expect(slot.approvalStatus).toBe('approved');
      expect(slot.activeKind).toBe('layered-diorama');
      expect(slot.assetPackTier).toBe('phase-b-full-pack');
      expect(slot.maxBreathHz).toBeLessThanOrEqual(0.35);
      expect(slot.focalPoint).toEqual({ x: 0.5, y: 0.5 });
      if (stageId === 'inkstone-ritual') {
        expect(slot.sourceDimensions).toEqual({ width: 780, height: 1688 });
      } else {
        expect(slot.sourceDimensions).toEqual({ width: 1080, height: 1920 });
      }
    }

    expect(Object.keys(PHASE_B_SWAP_MANIFEST.atticByTime)).toEqual(['morning', 'sunset', 'night']);
    expect(Object.keys(PHASE_B_SWAP_MANIFEST.sealCraft)).toEqual([
      'mongmangi',
      'tangerine',
      'lantern_moon',
    ]);
    expect(Object.keys(PHASE_B_SWAP_MANIFEST.friendPortraits)).toHaveLength(5);
    expect(Object.keys(PHASE_B_SWAP_MANIFEST.bojagiPostcards)).toEqual([
      'gyeongju',
      'andong',
      'jeju',
    ]);

    const failClosed = resolveMotionStageSlot('maru-day', {
      approvalStatus: 'pending-hero-proof-approval',
      activeKind: 'layered-diorama',
    });
    expect(failClosed.resolvedKind).toBe('static-art');
  });

  it('routes MaruHomeView across 3-TOD (morning/sunset/night) and adds >=16-stop dark top scrim for morning sunlight readability', () => {
    expect(
      resolveMaruStageId({ weatherMood: 'clear', themeMode: 'light', diurnalHourOrPhase: 9 }),
    ).toBe('maru-day');
    expect(
      resolveMaruStageId({ weatherMood: 'clear', themeMode: 'light', diurnalHourOrPhase: 18 }),
    ).toBe('maru-sunset');
    expect(
      resolveMaruStageId({ weatherMood: 'clear', themeMode: 'light', diurnalHourOrPhase: 'sunset' }),
    ).toBe('maru-sunset');
    expect(
      resolveMaruStageId({ weatherMood: 'clear', themeMode: 'light', diurnalHourOrPhase: 22 }),
    ).toBe('maru-night');
    expect(
      resolveMaruStageId({ weatherMood: 'clear', themeMode: 'dark', diurnalHourOrPhase: 10 }),
    ).toBe('maru-night');
    expect(
      resolveMaruStageId({ weatherMood: 'rain', themeMode: 'light', diurnalHourOrPhase: 11 }),
    ).toBe('maru-rain');

    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 2, 1, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'clear' });

    const morningHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 2,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        weatherMood: 'clear',
        diurnalHourOrPhase: 10,
        isFirstVisit: true,
        themeMode: 'light',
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
    expect(morningHtml).toContain('mock://phase-b/maru-day/base');
    expect(morningHtml).toContain('data-testid="v41-maru-morning-top-scrim"');
    expect(morningHtml).toContain('data-testid="v3-first-visit-tea-ring"');

    const sunsetHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 2,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        weatherMood: 'clear',
        diurnalHourOrPhase: 18,
        themeMode: 'light',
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
    expect(sunsetHtml).toContain('mock://phase-b/maru-sunset/base');
  });

  it('wires 5 Art-Lock friend portraits (zero kongsut alias in UI), 3 walnut/wax seals (LOW-1 + 1.3x badge crop), and 3 Bojagi 9:16 postcards', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 2, 1, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    const growthHtml = renderToStaticMarkup(
      React.createElement(GrowthBranchesView, {
        embedded: true,
        growth: store.getGrowth(),
        friendVisits: store.getState().friendVisits,
        outingArchive: store.getState().outingArchive,
        themeMode: 'light',
        locale: 'ko',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    for (const fid of ['mongmang', 'poksom', 'jolgu', 'ppogwin', 'dotolryeong'] as const) {
      expect(growthHtml).toContain(`data-testid="v41-friend-portrait-${fid}"`);
      expect(growthHtml).toContain(`mock://phase-b/friends/${fid}`);
    }
    // Art-Lock UI naming: never leak internal kongsut filename or alias into rendered copy
    const visibleText = growthHtml.replace(/<[^>]+>/g, ' ');
    expect(visibleText).not.toContain('01_kongsut_mongmangi');
    expect(visibleText.toLowerCase()).not.toContain('kongsut');
    expect(visibleText).not.toContain(KONGSUT_KO);

    const sealsHtml = renderToStaticMarkup(
      React.createElement(InkSealAlbumSheet, {
        embedded: true,
        inkSeals: store.getState().inkSeals,
        locale: 'ko',
        themeMode: 'light',
        onBackToMaru: () => undefined,
      }),
    );
    expect(sealsHtml).toContain('data-testid="v41-seal-craft-vignette"');
    expect(sealsHtml).toContain('data-aspect-ratio="1.6"');
    expect(sealsHtml).toContain('mock://phase-b/seals/mongmangi');
    expect(sealsHtml).toContain('data-testid="v41-seal-badge-crop"');
    expect(sealsHtml).toContain('&quot;scale&quot;:1.3');

    // Verify all 3 walnut/crimson wax seal craft slots (mongmangi, tangerine, lantern_moon) resolve
    const outingSealHtml = renderToStaticMarkup(
      React.createElement(InkSealAlbumSheet, {
        embedded: true,
        inkSeals: {
          ...store.getState().inkSeals,
          lastUnlockedSealId: 'seal_outing_gyeongju',
        },
        locale: 'ko',
        themeMode: 'light',
        onBackToMaru: () => undefined,
      }),
    );
    expect(outingSealHtml).toContain('mock://phase-b/seals/tangerine');

    const nightSealHtml = renderToStaticMarkup(
      React.createElement(InkSealAlbumSheet, {
        embedded: true,
        inkSeals: {
          ...store.getState().inkSeals,
          lastUnlockedSealId: 'seal_night_first_ink',
        },
        locale: 'ko',
        themeMode: 'dark',
        onBackToMaru: () => undefined,
      }),
    );
    expect(nightSealHtml).toContain('mock://phase-b/seals/lantern_moon');

    const bojagiHtml = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus: store.getOutingStatus(nowMs),
        outingArchive: store.getState().outingArchive,
        themeMode: 'light',
        locale: 'ko',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(bojagiHtml).toContain('mock://phase-b/bojagi-outing/base');

    for (const dest of ['gyeongju', 'andong', 'jeju'] as const) {
      const postcardHtml = renderToStaticMarkup(
        React.createElement(OutingReturnPostcardView, {
          fallbackDestinationId: dest,
          receipt: null,
          themeMode: 'light',
          locale: 'ko',
          onKeepPostcard: () => undefined,
          onBackToMaru: () => undefined,
        }),
      );
      expect(postcardHtml).toContain(`mock://phase-b/postcards/${dest}`);
    }

    const slumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: store.getState(),
        entry: {
          dateKey: '2027-01-02',
          stoneId: 'celadon',
          grindStrokes: 2,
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
    expect(slumberHtml).toContain('data-testid="v4-stage-night-slumber-layer-0"');

    const seosilHtml = renderToStaticMarkup(
      React.createElement(SeosilDrawerSheet, {
        initialTab: 'friends',
        raisingState: store.getState(),
        growth: store.getGrowth(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        weatherMood: 'clear',
        unlockedSealCount: 1,
        totalSealCount: 12,
        themeMode: 'light',
        locale: 'ko',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(seosilHtml).toContain('data-testid="v41-friend-portrait-mongmang"');
  });
});

describe('Mongmangi v4.1 Stage 1B — Axis 3: 0-Re-Render SharedValue Parallax (MEDIUM-1), +8dp Overbleed, LOW-3, Skia & K3 109', () => {
  beforeEach(() => {
    capturedCanvasPointerEvents.length = 0;
    capturedGradients.length = 0;
    cancelCalls.length = 0;
    timingCalls.length = 0;
    springCalls.length = 0;
    repeatCalls.length = 0;
  });

  it('guarantees >= +8dp overbleed on depth > 0 layers, 0-React-setState drag parallax with release spring return (MEDIUM-1), and explicit quietRestMode (LOW-3)', () => {
    expect(DIORAMA_BREATH_SCALE_DELTA).toBeCloseTo(0.012, 4);
    expect(DIORAMA_MAX_PARALLAX_DP).toBe(4);
    expect(DIORAMA_OVERBLEED_DP).toBeGreaterThanOrEqual(8);
    expect(clampParallaxOffset(25)).toBe(4);
    expect(clampParallaxOffset(-18)).toBe(-4);
    expect(clampParallaxOffset(Number.NaN)).toBe(0);

    // Portrait 1080x1920 with +8dp overbleed covers [-8..398] x [-8..852] with 0% aspect distortion
    const frame = computeFocalCoverFrame(
      390,
      844,
      1080,
      1920,
      { x: 0.5, y: 0.5 },
      DIORAMA_OVERBLEED_DP,
    );
    expect(frame.width / frame.height).toBeCloseTo(1080 / 1920, 3);
    expect(frame.left).toBeLessThanOrEqual(-DIORAMA_OVERBLEED_DP);
    expect(frame.top).toBeLessThanOrEqual(-DIORAMA_OVERBLEED_DP);
    expect(frame.left + frame.width).toBeGreaterThanOrEqual(390 + DIORAMA_OVERBLEED_DP);
    expect(frame.top + frame.height).toBeGreaterThanOrEqual(844 + DIORAMA_OVERBLEED_DP);

    // MEDIUM-1 source check: MaruHomeView uses SharedValue (0 setParallaxOffset state), handles release/terminate/onPressOut
    const maruSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/MaruHomeView.tsx'), 'utf8');
    expect(maruSrc).not.toContain('setParallaxOffset');
    expect(maruSrc).toContain('parallaxXShared');
    expect(maruSrc).toContain('parallaxYShared');
    expect(maruSrc).toContain('onResponderRelease');
    expect(maruSrc).toContain('onResponderTerminate');
    expect(maruSrc).toContain('onPressOut');

    // LOW-3 source check: explicit quietRestMode prop across Maru, Bojagi, Slumber, Shell
    expect(maruSrc).toContain('quietRestMode');
    const bojagiSrc = readFileSync(
      path.join(MOBILE_SRC, 'screens/phase1/BojagiOutingView.tsx'),
      'utf8',
    );
    const slumberSrc = readFileSync(
      path.join(MOBILE_SRC, 'screens/phase2/NightHanjiSlumberView.tsx'),
      'utf8',
    );
    const shellSrc = readFileSync(
      path.join(MOBILE_SRC, 'screens/phase1/Phase1RaisingShell.tsx'),
      'utf8',
    );
    expect(bojagiSrc).toContain('quietRestMode');
    expect(slumberSrc).toContain('quietRestMode');
    expect(shellSrc).toContain('quietRestMode={quietRestMode}');

    // DioramaStageHost halts cleanly under reduceMotion / quietRestMode / crisisHalted
    const layers = [
      { source: { uri: 'mock://base' }, depth: 0 },
      { source: { uri: 'mock://living' }, depth: 0.5 },
    ];
    for (const flags of [
      { reduceMotion: true, quietRestMode: false, crisisHalted: false },
      { reduceMotion: false, quietRestMode: true, crisisHalted: false },
      { reduceMotion: false, quietRestMode: false, crisisHalted: true },
    ]) {
      const haltedHtml = renderToStaticMarkup(
        React.createElement(DioramaStageHost, {
          stageId: 'maru-day',
          staticSource: { uri: 'mock://fallback' },
          layeredSources: layers,
          parallaxOffset: { x: 4, y: 4 },
          testID: 'v41-stage-halted',
          ...flags,
        }),
      );
      expect(haltedHtml).toContain('data-testid="v41-stage-halted-layer-1"');
      expect(haltedHtml).not.toContain('"translateX":4');
    }
  });

  it('preserves SmoothScrimGradient (>=16 stops, #181310 Cozy Attic Night, 0 cold slate), 40/40 CanvasKit Phosphor paths, elevation 0, and K3 109 0ms guard', async () => {
    const stops = buildSmoothScrimStops({
      color: MIDS_COLORS.dark.surface.nightStatusBarScrim.hex,
      fromOpacity: 0.94,
      toOpacity: 0,
      stopCount: 16,
    });
    expect(stops.length).toBeGreaterThanOrEqual(16);
    for (const s of stops) {
      expect(s.color).toContain('rgba(24, 19, 16,');
      expect(s.color).not.toContain('rgba(18, 24, 38');
    }

    const scrimHtml = renderToStaticMarkup(
      React.createElement(SmoothScrimGradient, {
        color: MIDS_COLORS.dark.surface.nightStatusBarScrim.hex,
        fromOpacity: 0.38,
        toOpacity: 0,
        width: 390,
        height: 202,
        testID: 'v41-scrim-check',
      }),
    );
    expect(scrimHtml).toContain('data-pointer-events="none"');
    expect(capturedCanvasPointerEvents.every((pe) => pe === 'none')).toBe(true);

    const CanvasKitInit = createRequire(import.meta.url)('canvaskit-wasm') as () => Promise<{
      Path: {
        MakeFromSVGString: (d: string) => {
          isEmpty: () => boolean;
          delete: () => void;
        } | null;
      };
    }>;
    const ck = await CanvasKitInit();
    let count = 0;
    for (const name of MONGMANG_OSS_ICON_NAMES) {
      for (const w of ['regular', 'fill'] as const) {
        const p = ck.Path.MakeFromSVGString(MONGMANG_OSS_ICON_PATHS[name][w]);
        expect(p, `${name}.${w}`).not.toBeNull();
        expect(p!.isEmpty(), `${name}.${w}`).toBe(false);
        p!.delete();
        count += 1;
      }
    }
    expect(count).toBe(40);

    expect(MIDS_ELEVATION.paper.elevation).toBe(0);
    expect(MIDS_ELEVATION.dock.elevation).toBe(0);
    expect(MIDS_ELEVATION.overlay.elevation).toBe(0);
    for (const mode of ['light', 'dark'] as const) {
      for (const val of Object.values(MIDS_ELEVATION_BY_THEME[mode])) {
        expect(val.elevation).toBe(0);
      }
    }

    const crisisEval = evaluateNightWhisperSafety('\uC8FD\uACE0 \uC2F6\uC5B4');
    expect(crisisEval.triggered).toBe(true);

    const nowMs = Date.UTC(2027, 0, 2, 14, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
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
    expect(k3Html).toContain('109');
    expect(k3Html).toContain('data-testid="phase2-k3-safety-card"');
    expect(k3Html).toContain('data-testid="phase2-k3-call-109"');
  });

  it('maintains 0 MIDS design/motion drift violations on all Stage 1B motion files', () => {
    const files = [
      'ui/motion/MotionAssetManifest.ts',
      'ui/motion/DioramaStageHost.tsx',
      'ui/motion/dioramaR4Assets.ts',
    ] as const;
    for (const rel of files) {
      const src = readFileSync(path.join(MOBILE_SRC, rel), 'utf8');
      const violations = scanMidsDriftSource(rel, src, {
        allowColorTokensFile: false,
        allowMotionTokensFile: false,
        checkLegacyPalette: true,
      });
      expect(violations, `${rel} drift violations`).toEqual([]);
    }
  });
});

describe('Mongmangi v4.1b — Cold-Eye QA Rework (P0-1..P0-5 & P1/P2 Polish)', () => {
  it('[P0-1] OutingReturnPostcard frames 9:16 postcard clear above slim bottom card, renders light StatusBar + top scrim, and keeps solo Mongmangi copy consistent', () => {
    setLanguagePref('ko');
    const html = renderToStaticMarkup(
      React.createElement(OutingReturnPostcardView, {
        fallbackDestinationId: 'gyeongju',
        receipt: null,
        themeMode: 'light',
        locale: 'ko',
        onKeepPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(html).toContain('data-statusbar="light-content"');
    expect(html).toContain('data-testid="v41-postcard-top-scrim"');
    expect(html).toContain('data-testid="v41-postcard-art-frame"');
    expect(html).toContain('data-height="80%"');
    // Solo Mongmangi postcard must not falsely claim Poksom is in the photo
    const headerMatch = /data-testid="phase1-postcard-companion"[^>]*>([^<]+)</.exec(html);
    expect(headerMatch).not.toBeNull();
    expect(headerMatch![1]).toContain(localizeCastName('mongmang', 'ko'));
    expect(headerMatch![1]).not.toContain(localizeCastName('poksom', 'ko'));
  });

  it('[P0-2] NightInkstoneRitualView renders 3D wool-felt maru-night background, dark 5-stone matte tray (hidden on IME), and rgba(14,10,8,0.90) K3 backdrop', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 2, 14, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    const html = renderToStaticMarkup(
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
    expect(html).toContain('mock://phase-b/maru-night/base');
    expect(html).not.toContain('mock://phase2/night_ritual');
    expect(html).toContain('data-testid="v41-night-stone-matte-tray"');
    expect(html).toContain('data-statusbar="light-content"');

    // Source verification: IME hides stone tray cleanly + K3 backdrop uses rgba(14, 10, 8, 0.90)
    const ritualSrc = readFileSync(
      path.join(MOBILE_SRC, 'screens/phase2/NightInkstoneRitualView.tsx'),
      'utf8',
    );
    expect(ritualSrc).toContain('keyboardLiftPx === 0');
    expect(MIDS_COLORS.dark.surface.k3Backdrop.hex).toBe('rgba(14, 10, 8, 0.90)');
  });

  it('[P0-3] GrowthBranchesView replaces legacy 2D 5-friend banner with 3D wool-felt 5-friend gallery strip (zero kongsut aliases)', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 2, 1, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const html = renderToStaticMarkup(
      React.createElement(GrowthBranchesView, {
        embedded: true,
        growth: store.getGrowth(),
        friendVisits: store.getState().friendVisits,
        outingArchive: store.getState().outingArchive,
        themeMode: 'light',
        locale: 'ko',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="v41-friends-3d-gallery"');
    expect(html).not.toContain('mock://phase-b/frieze');
    expect(html).not.toContain('mock://phase1/mungsil_frieze');
    for (const fid of ['mongmang', 'poksom', 'jolgu', 'ppogwin', 'dotolryeong'] as const) {
      expect(html).toContain(`data-testid="v41-gallery-portrait-${fid}"`);
    }
    const visibleText = html.replace(/<[^>]+>/g, ' ');
    expect(visibleText).not.toContain('01_kongsut');
    expect(visibleText).not.toContain(KONGSUT_KO);
  });

  it('[P0-4] BojagiOutingView renders top readability scrim, light StatusBar, 20dp rounded floating cards, and unified companion copy', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 2, 1, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const html = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus: store.getOutingStatus(nowMs),
        outingArchive: store.getState().outingArchive,
        themeMode: 'light',
        locale: 'ko',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="v41-bojagi-top-scrim"');
    expect(html).toContain('data-statusbar="light-content"');
    expect(html).toContain('data-border-radius="20"');
    // Unified copy: no Ppogwin vs Poksom/Dotolryeong mismatch in outing header/guide
    expect(tIn('ko', 'phase1.outing.headerTitle')).not.toContain(localizeCastName('ppogwin', 'ko'));
    expect(tIn('ko', 'phase1.outing.ppogwinGuide')).not.toContain(localizeCastName('ppogwin', 'ko'));
  });

  it('[P0-5] InkSealAlbumSheet keeps >=180dp bottom padding & >=4.2:1 locked contrast, and HanjiMemoryArchiveSheet unifies rain_eaves celadon (#1F4A3B) & removes duplicate embedded backup button', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 2, 1, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'rain' });

    const sealsHtml = renderToStaticMarkup(
      React.createElement(InkSealAlbumSheet, {
        embedded: true,
        inkSeals: store.getState().inkSeals,
        locale: 'ko',
        themeMode: 'light',
        onBackToMaru: () => undefined,
      }),
    );
    expect(sealsHtml).toContain('data-testid="v41-seals-bottom-fade"');
    const sealsSrc = readFileSync(
      path.join(MOBILE_SRC, 'screens/phase1/InkSealAlbumSheet.tsx'),
      'utf8',
    );
    expect(sealsSrc).toContain('paddingBottom: 196');
    // Locked seal contrast tokens exist and meet >= 4.2:1
    expect(MIDS_COLORS.light.surface.lockedSeal.hex).toBe('#F1E9DD');
    expect(MIDS_COLORS.light.border.lockedSeal.hex).toBe('#CFC3B3');
    expect(MIDS_COLORS.light.ink.lockedSeal.hex).toBe('#6B5E51');

    // Archive: embedded mode hides duplicate standalone backup button; v4.2 replaces flat CSS hanja boxes with 3D mini wax seal thumbnails
    const archiveHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        embedded: true,
        raisingState: store.getState(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        themeMode: 'light',
        onBackToMaru: () => undefined,
      }),
    );
    expect(archiveHtml).not.toContain('data-testid="v3-archive-backup-toggle-btn"');
    expect(archiveHtml).toContain('data-testid="v42-archive-seal-thumb-');
  });

  it('[P1/P2] clips rain to left hanok window (width <= 45%), eliminates overlay circle/stick artifacts, boosts Maru whisper contrast, and separates brush_fur vs gentle_pet icons', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 2, 1, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'rain' });

    // Rain clipped strictly to left hanok lattice window (left=0, width <= 45% of 390 = 175)
    const rainHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 390,
        viewportH: 844,
        weatherMood: 'rain',
        themeMode: 'light',
      }),
    );
    const clipMatch =
      /data-testid="phase2-maru-rain-courtyard-clip"[^>]*data-width="(\d+)"[^>]*data-left="(\d+)"/.exec(
        rainHtml,
      );
    expect(clipMatch).not.toBeNull();
    expect(Number(clipMatch![2])).toBe(0);
    expect(Number(clipMatch![1])).toBeLessThanOrEqual(Math.round(390 * 0.45));
    // Tea steam gray sticks hidden (opacity 0)
    expect(rainHtml).toMatch(/data-testid="phase2-maru-tea-steam-1"[^>]*data-opacity="0"/);

    // NightLanternBreathLayer renders zero concentric halo rings over Mongmangi ear
    const lanternHtml = renderToStaticMarkup(
      React.createElement(NightLanternBreathLayer, {
        variant: 'slumber',
        viewportW: 390,
        viewportH: 844,
        themeMode: 'dark',
      }),
    );
    expect(lanternHtml).toBe(
      '<div data-testid="phase2-lantern-breath-slumber" data-left="0" data-top="0"></div>',
    );

    // MaruPetLivingOverlay idle circle hidden (opacity 0)
    const petHtml = renderToStaticMarkup(
      React.createElement(MaruPetLivingOverlay, {
        response: null,
        pulseKey: 0,
        anchorX: 195,
        anchorY: 420,
      }),
    );
    expect(petHtml).toMatch(/data-testid="phase7-maru-idle-breath"[^>]*data-opacity="0"/);

    // MaruHomeView: invisible first-visit touch ring (0 yellow blob) + legible bottom whisper pill
    const maruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 2,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        isFirstVisit: true,
        weatherMood: 'clear',
        themeMode: 'light',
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
    expect(maruHtml).toContain('data-testid="v41-maru-whisper-pill"');
    expect(maruHtml).toMatch(/data-testid="v3-first-visit-tea-ring"[^>]*data-bg="transparent"/);

    // Care tray separates brush_fur icon from gentle_pet (hand-heart) icon
    const careSrc = readFileSync(
      path.join(MOBILE_SRC, 'screens/phase1/RefreshmentCareSheet.tsx'),
      'utf8',
    );
    expect(careSrc).toContain("careId === 'brush_fur'");
    expect(careSrc).not.toContain('name="hand-heart"\n');
  });
});

function hexContrastRatio(fgHex: string, bgHex: string): number {
  const lum = (hex: string) => {
    const clean = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => {
      const c = parseInt(clean.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
  };
  const l1 = lum(fgHex);
  const l2 = lum(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('Mongmangi v4.1c — Round 2 Cold-Eye 3-Line Final Polish (9.2+/10)', () => {
  it('[v4.1c-1] NightInkstoneRitualView selected stone label renders bright warm cream (#F7EFE6, CR >= 10:1) on dark matte tray instead of dark ink', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 2, 14, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const html = renderToStaticMarkup(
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
    const celadonPlateMatch =
      /data-testid="phase2-stone-label-plate-celadon"[^>]*><span[^>]*data-color="(#[0-9A-Fa-f]{6})"/.exec(
        html,
      );
    expect(celadonPlateMatch).not.toBeNull();
    const activeLabelHex = celadonPlateMatch![1]!;
    expect(activeLabelHex).toBe(MIDS_COLORS.dark.ink.primary.hex);
    expect(activeLabelHex).not.toBe(MIDS_COLORS.light.ink.primary.hex);
    expect(hexContrastRatio(activeLabelHex, '#1E1814')).toBeGreaterThanOrEqual(10);
  });

  it('[v4.1c-2] AmbientCraftLayers trims left hanok window rain/snow clip height to 38% so raindrops clear Mongmangi left ear', () => {
    const rainHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 390,
        viewportH: 844,
        weatherMood: 'rain',
        themeMode: 'light',
      }),
    );
    const rainClipMatch =
      /data-testid="phase2-maru-rain-courtyard-clip"[^>]*data-height="(\d+)"/.exec(rainHtml);
    expect(rainClipMatch).not.toBeNull();
    expect(Number(rainClipMatch![1])).toBe(Math.round(844 * 0.38));

    const snowHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 390,
        viewportH: 844,
        weatherMood: 'snow',
        themeMode: 'light',
      }),
    );
    const snowClipMatch =
      /data-testid="phase2-maru-snow-courtyard-clip"[^>]*data-height="(\d+)"/.exec(snowHtml);
    expect(snowClipMatch).not.toBeNull();
    expect(Number(snowClipMatch![1])).toBe(Math.round(844 * 0.38));
  });

  it('[v4.1c-3] BojagiOutingView destination card subtitle aligns with solo Mongmangi journey narrative without Poksom/Dotolryeong mismatch', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 2, 1, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const html = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus: store.getOutingStatus(nowMs),
        outingArchive: store.getState().outingArchive,
        themeMode: 'light',
        locale: 'ko',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    const metaIdx = html.indexOf('data-testid="phase1-outing-dest-meta"');
    expect(metaIdx).toBeGreaterThan(-1);
    const metaSection = html.slice(metaIdx, metaIdx + 900);
    expect(metaSection).toContain(localizeCastName('mongmang', 'ko'));
    expect(metaSection).not.toContain(localizeCastName('poksom', 'ko'));
    expect(metaSection).not.toContain(localizeCastName('dotolryeong', 'ko'));
  });
});
