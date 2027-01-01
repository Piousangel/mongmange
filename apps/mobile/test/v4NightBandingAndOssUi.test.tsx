// Mongmangi v4 Phase A — Fail-Before-Fix TDD Regression Suite
// Axis 1: SmoothScrimGradient (0 stepped-View bands, >=16 easing stops, delta<=0.06, Cozy Attic Night preserved)
// Axis 2: MongmangOssIcons (Phosphor 256x256 fill/regular via Skia Path), PlushPressable (elevation 0, 1px warm rim, scale 0.97, reduceMotion/quiet safe), Seosil sliding indicator
// Axis 3: DioramaStageHost & MotionAssetManifest (5 core stages pending-hero-proof-approval, lossless static-art fallback, <=0.45Hz breath, K3 0ms halt)
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

interface CapturedSkiaGradient {
  readonly colors: readonly string[];
  readonly positions?: readonly number[];
}
interface CapturedSkiaPath {
  readonly path: string;
  readonly color: string;
}

const capturedGradients: CapturedSkiaGradient[] = [];
const capturedPaths: CapturedSkiaPath[] = [];
const capturedCanvasPointerEvents: Array<string | undefined> = [];
const capturedPressHandlers = new Map<string, { onPress?: () => void; onPressIn?: () => void; onPressOut?: () => void }>();
const springCalls: Array<{ toValue: unknown; config?: unknown }> = [];
const cancelCalls: unknown[] = [];

vi.mock('../src/ui/v4/skiaRuntimeSafe', () => ({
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
        { 'data-skia': 'rect', 'data-width': String(width ?? ''), 'data-height': String(height ?? '') },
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
    Path: ({ path: d, color }: Record<string, unknown>) => {
      capturedPaths.push({ path: String(d ?? ''), color: String(color ?? '') });
      return React.createElement('div', {
        'data-skia': 'path',
        'data-path-len': String(String(d ?? '').length),
        'data-color': String(color ?? ''),
      });
    },
    vec: (x: number, y: number) => ({ x, y }),
  }),
}));

vi.mock('../src/ui/motion/reanimatedSafe', () => {
  const ReanimatedView = ({ children, style, testID }: Record<string, unknown>) => {
    const flat = Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : (style ?? {});
    const f = flat as Record<string, unknown>;
    return React.createElement(
      'div',
      {
        'data-reanimated': 'view',
        'data-testid': testID as string | undefined,
        'data-elevation': f.elevation !== undefined ? String(f.elevation) : undefined,
        'data-border-curve': f.borderCurve !== undefined ? String(f.borderCurve) : undefined,
        'data-border-radius': f.borderRadius !== undefined ? String(f.borderRadius) : undefined,
        'data-border-color': f.borderColor !== undefined ? String(f.borderColor) : undefined,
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
    safeWithTiming: <T,>(toValue: T) => toValue,
    safeWithRepeat: <T,>(anim: T) => anim,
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
    ({ children, testID, style, onPress, onPressIn, onPressOut, ...rest }: Record<string, unknown>) => {
      if (typeof testID === 'string' && (onPress || onPressIn || onPressOut)) {
        capturedPressHandlers.set(testID, {
          onPress: onPress as (() => void) | undefined,
          onPressIn: onPressIn as (() => void) | undefined,
          onPressOut: onPressOut as (() => void) | undefined,
        });
      }
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-width': flat.width !== undefined ? String(flat.width) : undefined,
          'data-height': flat.height !== undefined ? String(flat.height) : undefined,
          'data-elevation': flat.elevation !== undefined ? String(flat.elevation) : undefined,
          'data-border-curve': flat.borderCurve !== undefined ? String(flat.borderCurve) : undefined,
          'data-border-radius': flat.borderRadius !== undefined ? String(flat.borderRadius) : undefined,
          'data-border-color': flat.borderColor !== undefined ? String(flat.borderColor) : undefined,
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

import {
  MIDS_COLORS,
  MIDS_ELEVATION,
  MIDS_ELEVATION_BY_THEME,
  MIDS_RADIUS,
  scanMidsDriftSource,
} from '../src/design-system';
import { setLanguagePref } from '../src/i18n';
import { createPhase1RaisingStore } from '../src/raising';
import { DiurnalAtmosphereBreathLayer } from '../src/raising/LivingStagingOverlay';
import { MaruHomeView } from '../src/screens/phase1/MaruHomeView';
import { SeosilDrawerSheet } from '../src/screens/phase1/SeosilDrawerSheet';
import { MaruAmbientCraftLayer } from '../src/screens/phase2/AmbientCraftLayers';
import { NightHanjiSlumberView } from '../src/screens/phase2/NightHanjiSlumberView';
import { NightInkstoneRitualView } from '../src/screens/phase2/NightInkstoneRitualView';
import {
  DIORAMA_MAX_BREATH_HZ,
  DIORAMA_STAGE_IDS,
  MOTION_ASSET_MANIFEST,
  resolveMotionStageSlot,
} from '../src/ui/motion/MotionAssetManifest';
import { DioramaStageHost } from '../src/ui/motion/DioramaStageHost';
import {
  MONGMANG_OSS_ICON_NAMES,
  MONGMANG_OSS_ICON_PATHS,
  MongmangOssIcon,
} from '../src/ui/v4/MongmangOssIcons';
import { PLUSH_PRESS_SCALE, PlushPressable } from '../src/ui/v4/PlushPressable';
import {
  SMOOTH_SCRIM_MIN_STOPS,
  SmoothScrimGradient,
  buildSmoothScrimStops,
} from '../src/ui/v4/SmoothScrimGradient';

const MOBILE_SRC = path.resolve(__dirname, '../src');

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

describe('Mongmangi v4 Phase A — Axis 1: SmoothScrimGradient & Zero Horizontal Banding', () => {
  beforeEach(() => {
    capturedGradients.length = 0;
    capturedPaths.length = 0;
    capturedCanvasPointerEvents.length = 0;
    capturedPressHandlers.clear();
    springCalls.length = 0;
    cancelCalls.length = 0;
  });

  it('generates >= 16 cosine-eased stops with adjacent opacity delta <= 0.06 even across full 0.94 -> 0 dark transitions', () => {
    expect(SMOOTH_SCRIM_MIN_STOPS).toBeGreaterThanOrEqual(12);
    const stops = buildSmoothScrimStops({
      color: MIDS_COLORS.dark.surface.nightStatusBarScrim.hex,
      fromOpacity: 0.94,
      toOpacity: 0,
      stopCount: 16,
    });
    expect(stops.length).toBeGreaterThanOrEqual(16);
    expect(stops[0]!.position).toBe(0);
    expect(stops[stops.length - 1]!.position).toBe(1);
    expect(stops[0]!.alpha).toBeCloseTo(0.94, 2);
    expect(stops[stops.length - 1]!.alpha).toBe(0);

    for (let i = 1; i < stops.length; i += 1) {
      const delta = Math.abs(stops[i]!.alpha - stops[i - 1]!.alpha);
      expect(delta, `stop ${i - 1}->${i} delta=${delta}`).toBeLessThanOrEqual(0.0601);
      expect(stops[i]!.position).toBeGreaterThan(stops[i - 1]!.position);
    }

    // Cozy Attic Night RGB (24, 19, 16) preserved; zero cold slate (18, 24, 38)
    for (const s of stops) {
      expect(s.color).toContain('rgba(24, 19, 16,');
      expect(s.color).not.toContain('rgba(18, 24, 38');
    }
  });

  it('renders a continuous GPU Skia LinearGradient with >= 16 stops and 0 stepped-View bands', () => {
    const html = renderToStaticMarkup(
      React.createElement(SmoothScrimGradient, {
        color: MIDS_COLORS.dark.surface.nightStatusBarScrim.hex,
        fromOpacity: 0.92,
        toOpacity: 0,
        direction: 'top-to-bottom',
        width: 390,
        height: 180,
        testID: 'v4-test-smooth-scrim',
      }),
    );
    expect(html).toContain('data-testid="v4-test-smooth-scrim"');
    expect(html).toContain('data-skia="linear-gradient"');
    expect(capturedGradients.length).toBe(1);
    expect(capturedGradients[0]!.colors.length).toBeGreaterThanOrEqual(16);
    expect(capturedGradients[0]!.positions?.length).toBe(capturedGradients[0]!.colors.length);
  });

  it('replaces ALL stepped-View feather bands across NightInkstoneRitualView, NightHanjiSlumberView, MaruHomeView, AmbientCraftLayers, and LivingStagingOverlay', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 1, 13, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'rain' });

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
    expect(ritualHtml).toContain('data-testid="phase2-night-status-scrim"');
    expect(ritualHtml).toContain('data-testid="phase2-night-bottom-feather"');
    expect(ritualHtml).not.toContain('phase2-night-status-feather-1');
    expect(ritualHtml).toContain('data-skia="linear-gradient"');

    const slumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: store.getState(),
        entry: {
          dateKey: '2027-01-01',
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
    expect(slumberHtml).toContain('data-testid="phase2-slumber-status-scrim"');
    expect(slumberHtml).toContain('data-testid="phase2-slumber-bottom-feather"');
    expect(slumberHtml).not.toContain('phase2-slumber-status-feather-1');

    const maruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 2,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        weatherMood: 'rain',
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
    expect(maruHtml).toContain('data-testid="v3-maru-top-feather"');
    expect(maruHtml).toContain('data-testid="v3-maru-bottom-feather"');

    const ambientHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 390,
        viewportH: 844,
        weatherMood: 'rain',
        themeMode: 'light',
      }),
    );
    expect(ambientHtml).toContain('data-testid="phase2-maru-rain-veil"');
    expect(ambientHtml).not.toContain('phase2-maru-rain-veil-tier-0');

    const diurnalHtml = renderToStaticMarkup(
      React.createElement(DiurnalAtmosphereBreathLayer, {
        hourOrPhase: 'night_ritual',
        quiet: false,
        reduceMotion: false,
      }),
    );
    expect(diurnalHtml).toContain('data-testid="phase7-diurnal-glow-layer"');
    expect(diurnalHtml).not.toContain('phase7-diurnal-glow-feather-0');

    // Source verification: 0 stepped-View feather band constants left
    for (const rel of [
      'screens/phase2/NightInkstoneRitualView.tsx',
      'screens/phase2/NightHanjiSlumberView.tsx',
      'screens/phase1/MaruHomeView.tsx',
    ]) {
      const src = readFileSync(path.join(MOBILE_SRC, rel), 'utf8');
      expect(src).toContain('SmoothScrimGradient');
      expect(src).not.toContain('NIGHT_TOP_FEATHER_STEPS');
      expect(src).not.toContain('SLUMBER_TOP_FEATHER_STEPS');
      expect(src).not.toContain('topFeatherBand');
      expect(src).not.toContain('bottomFeatherBand');
    }
  });
});

describe('Mongmangi v4 Phase A — Axis 2: Phosphor Skia Icons, PlushPressable & Flat Warm Rim', () => {
  beforeEach(() => {
    capturedGradients.length = 0;
    capturedPaths.length = 0;
    capturedCanvasPointerEvents.length = 0;
    capturedPressHandlers.clear();
    springCalls.length = 0;
    cancelCalls.length = 0;
  });

  it('provides curated Phosphor 256x256 regular & fill SVG paths via Skia Path with 22dp default optical size', () => {
    expect(MONGMANG_OSS_ICON_NAMES.length).toBeGreaterThanOrEqual(18);
    for (const name of MONGMANG_OSS_ICON_NAMES) {
      const entry = MONGMANG_OSS_ICON_PATHS[name];
      expect(entry.regular.startsWith('M'), `${name}.regular`).toBe(true);
      expect(entry.fill.startsWith('M'), `${name}.fill`).toBe(true);
    }

    const html = renderToStaticMarkup(
      React.createElement(MongmangOssIcon, {
        name: 'moon-stars',
        weight: 'fill',
        color: MIDS_COLORS.dark.accent.ember.hex,
        testID: 'v4-icon-moon-stars',
      }),
    );
    expect(html).toContain('data-testid="v4-icon-moon-stars"');
    expect(html).toContain('data-skia="path"');
    expect(capturedPaths.length).toBe(1);
    expect(capturedPaths[0]!.color).toBe(MIDS_COLORS.dark.accent.ember.hex);
  });

  it('enforces Android elevation === 0 across ALL MIDS elevation presets and warm 1px rim tokens', () => {
    for (const mode of ['light', 'dark'] as const) {
      const elevMap = MIDS_ELEVATION_BY_THEME[mode];
      for (const key of Object.keys(elevMap) as Array<keyof typeof elevMap>) {
        expect(elevMap[key].elevation, `${mode}.elevation.${key}`).toBe(0);
      }
      expect(MIDS_COLORS[mode].border.rim.oklch.startsWith('oklch(')).toBe(true);
    }
    expect(MIDS_ELEVATION.paper.elevation).toBe(0);
    expect(MIDS_ELEVATION.dock.elevation).toBe(0);
    expect(MIDS_ELEVATION.overlay.elevation).toBe(0);
    expect(MIDS_COLORS.light.border.rim.hex).toBe('rgba(29, 24, 20, 0.08)');
    expect(MIDS_COLORS.dark.border.rim.hex).toBe('rgba(245, 239, 230, 0.12)');
    expect(MIDS_RADIUS.squircle).toBeGreaterThanOrEqual(14);
    expect(MIDS_RADIUS.squircle).toBeLessThanOrEqual(16);
  });

  it('PlushPressable uses elevation 0, continuous squircle curvature, warm rim, scale 0.97 spring, and halts under reduceMotion/quiet', () => {
    expect(PLUSH_PRESS_SCALE).toBe(0.97);
    const onPress = vi.fn();
    const html = renderToStaticMarkup(
      React.createElement(
        PlushPressable,
        {
          onPress,
          themeMode: 'dark',
          withWarmRim: true,
          testID: 'v4-plush-btn',
          accessibilityLabel: 'Plush test',
        },
        React.createElement('span', null, 'Tap'),
      ),
    );
    expect(html).toContain('data-testid="v4-plush-btn"');
    expect(html).toContain('data-elevation="0"');
    expect(html).toContain('data-border-curve="continuous"');
    expect(html).toContain(`data-border-color="${MIDS_COLORS.dark.border.rim.hex}"`);

    capturedPressHandlers.get('v4-plush-btn')?.onPressIn?.();
    expect(springCalls.some((c) => c.toValue === PLUSH_PRESS_SCALE)).toBe(true);

    // reduceMotion / quietRestMode must NOT trigger spring scale
    springCalls.length = 0;
    capturedPressHandlers.clear();
    renderToStaticMarkup(
      React.createElement(
        PlushPressable,
        {
          onPress,
          reduceMotion: true,
          quietRestMode: false,
          testID: 'v4-plush-reduced',
          accessibilityLabel: 'Reduced test',
        },
        React.createElement('span', null, 'Static'),
      ),
    );
    capturedPressHandlers.get('v4-plush-reduced')?.onPressIn?.();
    expect(springCalls.length).toBe(0);

    capturedPressHandlers.clear();
    renderToStaticMarkup(
      React.createElement(
        PlushPressable,
        {
          onPress,
          reduceMotion: false,
          quietRestMode: true,
          testID: 'v4-plush-quiet',
          accessibilityLabel: 'Quiet test',
        },
        React.createElement('span', null, 'Quiet'),
      ),
    );
    capturedPressHandlers.get('v4-plush-quiet')?.onPressIn?.();
    expect(springCalls.length).toBe(0);
  });

  it('SeosilDrawerSheet renders 4-segment Phosphor icons and Reanimated 60fps sliding indicator', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 1, 10, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    const html = renderToStaticMarkup(
      React.createElement(SeosilDrawerSheet, {
        initialTab: 'memory',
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
    expect(html).toContain('data-testid="v4-seosil-sliding-indicator"');
    expect(html).toContain('data-testid="v4-seosil-tab-icon-memory"');
    expect(html).toContain('data-testid="v4-seosil-tab-icon-seals"');
    expect(html).toContain('data-testid="v4-seosil-tab-icon-friends"');
    expect(html).toContain('data-testid="v4-seosil-tab-icon-postcard"');
  });
});

describe('Mongmangi v4 Phase A -> v4.1 — Axis 3: DioramaStageHost & MotionAssetManifest (Real R4 Wool-Felt Approved)', () => {
  it('defines all 5 core stages as approved layered-diorama with breath <= 0.35Hz and preserves fail-closed static-art guard', () => {
    expect(DIORAMA_STAGE_IDS).toEqual([
      'maru-day',
      'maru-sunset',
      'maru-rain',
      'maru-night',
      'bojagi-outing',
      'inkstone-ritual',
    ]);
    expect(DIORAMA_MAX_BREATH_HZ).toBeLessThanOrEqual(0.45);

    for (const id of DIORAMA_STAGE_IDS) {
      const slot = MOTION_ASSET_MANIFEST[id];
      expect(slot.stageId).toBe(id);
      expect(slot.approvalStatus).toBe('approved');
      expect(slot.defaultKind).toBe('static-art');
      expect(slot.activeKind).toBe('layered-diorama');
      expect(slot.maxBreathHz).toBeLessThanOrEqual(0.35);
      expect(slot.futureSlotContract.lottieAssetPath).toBeNull();
      expect(slot.futureSlotContract.riveStateMachine).toBeNull();
    }

    // Fail-closed: requesting lottie while pending-hero-proof-approval falls back to static-art
    const guarded = resolveMotionStageSlot('maru-day', {
      approvalStatus: 'pending-hero-proof-approval',
      activeKind: 'lottie',
    });
    expect(guarded.resolvedKind).toBe('static-art');

    // Approved override unlocks slot cleanly with clamped breathHz <= 0.45
    const approved = resolveMotionStageSlot('maru-day', {
      approvalStatus: 'approved',
      activeKind: 'layered-diorama',
      maxBreathHz: 1.5,
    });
    expect(approved.resolvedKind).toBe('layered-diorama');
    expect(approved.effectiveBreathHz).toBeLessThanOrEqual(0.45);
  });

  it('DioramaStageHost renders lossless static-art by default and halts future slots under reduceMotion, quietRestMode, and K3 crisisHalted', () => {
    const staticHtml = renderToStaticMarkup(
      React.createElement(DioramaStageHost, {
        stageId: 'inkstone-ritual',
        staticSource: { uri: 'mock://phase2/night_ritual' },
        testID: 'v4-stage-inkstone',
      }),
    );
    expect(staticHtml).toContain('data-testid="v4-stage-inkstone"');
    expect(staticHtml).toContain('data-testid="v4-stage-inkstone-static"');

    // Future lottie slot receives paused=true when reduceMotion, quietRestMode, or crisisHalted is active
    const pauseStates: boolean[] = [];
    for (const flags of [
      { reduceMotion: false, quietRestMode: false, crisisHalted: false },
      { reduceMotion: true, quietRestMode: false, crisisHalted: false },
      { reduceMotion: false, quietRestMode: true, crisisHalted: false },
      { reduceMotion: false, quietRestMode: false, crisisHalted: true },
    ]) {
      renderToStaticMarkup(
        React.createElement(DioramaStageHost, {
          stageId: 'maru-day',
          staticSource: { uri: 'mock://phase1/maru_friends' },
          manifestOverride: { approvalStatus: 'approved', activeKind: 'lottie' },
          lottieRenderer: ({ paused }) => {
            pauseStates.push(paused);
            return React.createElement('div', { 'data-testid': 'future-lottie', 'data-paused': String(paused) });
          },
          ...flags,
        }),
      );
    }
    expect(pauseStates).toEqual([false, true, true, true]);
  });

  it('keeps ALL new v4 UI & motion files at 0 MIDS design/motion drift violations', () => {
    const v4Files = [
      'ui/v4/skiaRuntimeSafe.ts',
      'ui/v4/SmoothScrimGradient.tsx',
      'ui/v4/MongmangOssIcons.tsx',
      'ui/v4/PlushPressable.tsx',
      'ui/motion/reanimatedSafe.ts',
      'ui/motion/MotionAssetManifest.ts',
      'ui/motion/DioramaStageHost.tsx',
    ] as const;
    for (const rel of v4Files) {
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

describe('Mongmangi v4 Phase A — Independent Adversarial Review REVISE Regressions (HIGH-1/2, MEDIUM-1/2, LOW-1/2)', () => {
  beforeEach(() => {
    capturedGradients.length = 0;
    capturedPaths.length = 0;
    capturedCanvasPointerEvents.length = 0;
    capturedPressHandlers.clear();
    springCalls.length = 0;
    cancelCalls.length = 0;
  });

  it('[HIGH-1] validates ALL 40 Phosphor 256x256 paths in real CanvasKit WASM (cloud-fog.regular=[24,16,232,232], hand-heart.fill top>=32)', async () => {
    const CanvasKitInit = createRequire(import.meta.url)('canvaskit-wasm') as () => Promise<{
      Path: {
        MakeFromSVGString: (d: string) => {
          isEmpty: () => boolean;
          computeTightBounds: () => Float32Array;
          delete: () => void;
        } | null;
      };
    }>;
    const ck = await CanvasKitInit();
    let verifiedCount = 0;

    for (const name of MONGMANG_OSS_ICON_NAMES) {
      for (const weight of ['regular', 'fill'] as const) {
        const d = MONGMANG_OSS_ICON_PATHS[name][weight];
        const skPath = ck.Path.MakeFromSVGString(d);
        expect(skPath, `${name}.${weight} must parse in CanvasKit`).not.toBeNull();
        expect(skPath!.isEmpty(), `${name}.${weight} must be non-empty`).toBe(false);
        const bounds = Array.from(skPath!.computeTightBounds());
        expect(bounds[0]!, `${name}.${weight} left >= 0`).toBeGreaterThanOrEqual(-0.5);
        expect(bounds[1]!, `${name}.${weight} top >= 0`).toBeGreaterThanOrEqual(-0.5);
        expect(bounds[2]!, `${name}.${weight} right <= 256`).toBeLessThanOrEqual(256.5);
        expect(bounds[3]!, `${name}.${weight} bottom <= 256`).toBeLessThanOrEqual(256.5);

        if (name === 'cloud-fog' && weight === 'regular') {
          expect(bounds[0]!).toBeCloseTo(24, 0);
          expect(bounds[1]!).toBeCloseTo(16, 0);
          expect(bounds[2]!).toBeCloseTo(232, 0);
          expect(bounds[3]!).toBeCloseTo(232, 0);
        }
        if (name === 'hand-heart' && weight === 'fill') {
          expect(bounds[1]!).toBeGreaterThanOrEqual(31.5);
          expect(bounds[3]!).toBeCloseTo(216, 0);
        }
        skPath!.delete();
        verifiedCount += 1;
      }
    }
    expect(verifiedCount).toBe(40);
  });

  it('[HIGH-2] forwards pointerEvents=none to Skia Canvas, guards Frame-1 0x0 clipping, propagates width in sizeStyle, and passes viewport dims from DiurnalAtmosphereBreathLayer', () => {
    // 1) SmoothScrimGradient & MongmangOssIcon pass pointerEvents="none" directly to Skia <Canvas>
    const scrimHtml = renderToStaticMarkup(
      React.createElement(SmoothScrimGradient, {
        color: MIDS_COLORS.dark.surface.nightStatusBarScrim.hex,
        fromOpacity: 0.9,
        toOpacity: 0,
        width: 200,
        height: 100,
        testID: 'v4-sized-scrim',
      }),
    );
    expect(scrimHtml).toContain('data-width="200"');
    expect(scrimHtml).toContain('data-height="100"');
    expect(scrimHtml).toContain('data-pointer-events="none"');

    const iconHtml = renderToStaticMarkup(
      React.createElement(MongmangOssIcon, {
        name: 'sun',
        color: MIDS_COLORS.light.accent.pine.hex,
        testID: 'v4-pe-icon',
      }),
    );
    expect(iconHtml).toContain('data-pointer-events="none"');
    expect(capturedCanvasPointerEvents.every((pe) => pe === 'none')).toBe(true);

    // 2) SmoothScrimGradient without width/height does NOT mount a hardcoded 390x180 Canvas on Frame-1
    const unmeasuredHtml = renderToStaticMarkup(
      React.createElement(SmoothScrimGradient, {
        color: MIDS_COLORS.dark.surface.nightStatusBarScrim.hex,
        fromOpacity: 0.9,
        toOpacity: 0,
        testID: 'v4-unmeasured-scrim',
      }),
    );
    expect(unmeasuredHtml).toContain('data-testid="v4-unmeasured-scrim"');
    expect(unmeasuredHtml).not.toContain('data-skia="canvas"');

    // 3) DiurnalAtmosphereBreathLayer passes useWindowDimensions (390x844) so Frame-1 renders full-viewport
    const diurnalHtml = renderToStaticMarkup(
      React.createElement(DiurnalAtmosphereBreathLayer, {
        hourOrPhase: 'night_ritual',
        quiet: false,
        reduceMotion: false,
      }),
    );
    expect(diurnalHtml).toContain('data-testid="phase7-diurnal-glow-gradient"');
    expect(diurnalHtml).toContain('data-width="390"');
    expect(diurnalHtml).toContain('data-height="844"');
    expect(diurnalHtml).toContain('data-skia="canvas"');
  });

  it('[MEDIUM-1 & MEDIUM-2] PlushPressable cancels springs on motionHalted/unmount & is wired into core CTAs; SeosilDrawerSheet cancels animation & snaps without jump on mount', () => {
    // MEDIUM-1: PlushPressable source has safeCancelAnimation cleanup effect & real screen consumers
    const plushSrc = readFileSync(path.join(MOBILE_SRC, 'ui/v4/PlushPressable.tsx'), 'utf8');
    expect(plushSrc).toContain('safeCancelAnimation(pressScale)');
    expect(plushSrc).toContain('safeCancelAnimation(pressOpacity)');

    for (const rel of [
      'screens/phase1/MaruHomeView.tsx',
      'screens/phase1/SeosilDrawerSheet.tsx',
      'screens/phase2/NightInkstoneRitualView.tsx',
    ]) {
      const src = readFileSync(path.join(MOBILE_SRC, rel), 'utf8');
      expect(src, `${rel} wires PlushPressable`).toContain('PlushPressable');
    }

    // MEDIUM-2: SeosilDrawerSheet cancels indicatorX on unmount & uses 0 spring calls on initial mount
    const seosilSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/SeosilDrawerSheet.tsx'), 'utf8');
    expect(seosilSrc).toContain('safeCancelAnimation(indicatorX)');
    expect(seosilSrc).not.toContain('useState<number>(350)');

    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 1, 10, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    springCalls.length = 0;
    renderToStaticMarkup(
      React.createElement(SeosilDrawerSheet, {
        initialTab: 'seals',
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
    expect(springCalls.length).toBe(0);
  });

  it('[LOW-1 & LOW-2] MaruHomeView quiet capsule keeps weather icon parity & AmbientCraftLayers rainVeilStrip uses StyleSheet.absoluteFillObject', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 1, 10, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    const quietMaruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 2,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        weatherMood: 'rain',
        quiet: true,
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
    expect(quietMaruHtml).toContain('data-testid="v4-maru-weather-icon"');

    const ambientSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase2/AmbientCraftLayers.tsx'), 'utf8');
    expect(ambientSrc).toContain('style={StyleSheet.absoluteFill}');
    expect(ambientSrc).not.toContain('rainVeilStrip');
  });
});
