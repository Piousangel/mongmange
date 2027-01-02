import { createRequire } from 'node:module';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const timingCalls: Array<{ toValue: unknown; config?: { duration?: number } }> = [];
const foleyCalls: string[] = [];

vi.mock('../src/ui/motion/reanimatedSafe', () => ({
  REANIMATED_RUNTIME_AVAILABLE: true,
  ReanimatedView: ({ children, testID, style }: Record<string, unknown>) =>
    React.createElement(
      'div',
      { 'data-reanimated': 'view', 'data-testid': testID as string | undefined, style: style as React.CSSProperties },
      children as React.ReactNode,
    ),
  useSafeSharedValue: <T,>(initial: T) => ({ value: initial }),
  useSafeAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
  safeWithSpring: <T,>(toValue: T) => toValue,
  safeWithTiming: <T,>(toValue: T, config?: { duration?: number }) => {
    timingCalls.push({ toValue, config });
    return toValue;
  },
  safeWithRepeat: <T,>(anim: T) => anim,
  safeCancelAnimation: () => undefined,
}));

vi.mock('../src/audio/v5FoleyRegistry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/audio/v5FoleyRegistry')>();
  return {
    ...actual,
    playFoley: vi.fn(async (id: string) => {
      foleyCalls.push(id);
      return false;
    }),
  };
});

vi.mock('../src/ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => null,
}));

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 59, bottom: 34, left: 0, right: 0 }),
}));

vi.mock('react-native', () => {
  const mk =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) =>
      React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-a11y-label': rest.accessibilityLabel as string | undefined,
          style: Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : (style as React.CSSProperties),
        },
        children as React.ReactNode,
      );
  return {
    Image: mk('img'),
    View: mk('div'),
    Text: mk('span'),
    TextInput: mk('input'),
    Pressable: mk('button'),
    ScrollView: mk('div'),
    StatusBar: mk('meta'),
    StyleSheet: { create: <T,>(s: T) => s, absoluteFillObject: {} },
    useWindowDimensions: () => ({ width: 412, height: 915, scale: 3, fontScale: 1 }),
  };
});

import { getEntitlementState } from '../src/v5/entitlements';
import { containsObscureHanja } from '../src/v5/lexicon';
import {
  HANOK_ZONES,
  HANOK_ZONE_ORDER,
  canEnterZone,
  getAdjacentZone,
  resolveZoneNavigation,
} from '../src/v5/hanokZones';
import {
  SLIDING_DOOR_DEFAULT_MS,
  SLIDING_DOOR_MAX_MS,
  SLIDING_DOOR_MIN_MS,
  SlidingDoorTransition,
  clampDoorTransitionMs,
  computeDoorHalfWidth,
} from '../src/v5/components/SlidingDoorTransition';
import { MiniFloorplan } from '../src/v5/components/MiniFloorplan';
import { HanokEstateScreen } from '../src/v5/HanokEstateScreen';

describe('v5.0 Task 4 — 7-Zone Hanok Router, Mini-Floorplan & Sliding-Door Transitions', () => {
  beforeEach(() => {
    timingCalls.length = 0;
    foleyCalls.length = 0;
  });

  it('defines all 7 Hanok zones west-to-east with unique themes, easy Korean labels, and exact indoor/outdoor flags', () => {
    expect(HANOK_ZONE_ORDER).toEqual(['gate', 'yard', 'maru', 'kitchen', 'sarang', 'jars', 'pond']);
    expect(HANOK_ZONES).toHaveLength(7);

    const indoorIds = HANOK_ZONES.filter((z) => z.isIndoor).map((z) => z.id);
    const outdoorIds = HANOK_ZONES.filter((z) => !z.isIndoor).map((z) => z.id);
    expect(indoorIds).toEqual(['maru', 'kitchen', 'sarang']);
    expect(outdoorIds).toEqual(['gate', 'yard', 'jars', 'pond']);

    const themes = new Set(HANOK_ZONES.map((z) => z.themeKo));
    expect(themes.size).toBe(7);

    for (const z of HANOK_ZONES) {
      expect(containsObscureHanja(z.labelKo)).toBe(false);
      expect(containsObscureHanja(z.themeKo)).toBe(false);
      expect(z.doorTransitionMs).toBeGreaterThanOrEqual(SLIDING_DOOR_MIN_MS);
      expect(z.doorTransitionMs).toBeLessThanOrEqual(SLIDING_DOOR_MAX_MS);
    }
  });

  it('enforces single-room mount invariant and handles swipe/floorplan navigation cleanly', () => {
    const freeEnt = getEntitlementState({ hanokKey: false });
    const htmlMaru = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, { initialZone: 'maru', entitlements: freeEnt }),
    );
    const mountedZones = htmlMaru.match(/data-testid="hanok-zone-mounted-[a-z]+"/g) ?? [];
    expect(mountedZones).toEqual(['data-testid="hanok-zone-mounted-maru"']);
    // 3-layer cutout sandwich for indoor maru: L0 -> SkiaWeatherLayer -> L1
    expect(htmlMaru.indexOf('data-testid="hanok-layer-l0"')).toBeGreaterThan(-1);
    expect(htmlMaru.indexOf('data-testid="skia-weather-layer"')).toBeGreaterThan(
      htmlMaru.indexOf('data-testid="hanok-layer-l0"'),
    );
    expect(htmlMaru.indexOf('data-testid="hanok-layer-l1"')).toBeGreaterThan(
      htmlMaru.indexOf('data-testid="skia-weather-layer"'),
    );

    // Switch to yard: strictly 1 mounted zone (yard) and maru unmounted + exterior master backdrop
    const htmlYard = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, { initialZone: 'yard', entitlements: freeEnt }),
    );
    const mountedYard = htmlYard.match(/data-testid="hanok-zone-mounted-[a-z]+"/g) ?? [];
    expect(mountedYard).toEqual(['data-testid="hanok-zone-mounted-yard"']);
    expect(htmlYard).toContain('data-testid="hanok-layer-master"');
    expect(htmlYard).not.toContain('data-testid="hanok-layer-l1"');

    // Adjacent west/east stepping
    expect(getAdjacentZone('maru', 'west')).toBe('yard');
    expect(getAdjacentZone('maru', 'east')).toBe('kitchen');
    expect(getAdjacentZone('gate', 'west')).toBe('gate');
    expect(getAdjacentZone('pond', 'east')).toBe('pond');
  });

  it('opens gentle Hanok Key preview card when tapping locked jars/pond without crashing, and unlocks with key', () => {
    const freeEnt = getEntitlementState({ hanokKey: false });
    const keyEnt = getEntitlementState({ hanokKey: true });

    expect(canEnterZone('maru', freeEnt)).toBe(true);
    expect(canEnterZone('sarang', freeEnt)).toBe(true);
    expect(canEnterZone('jars', freeEnt)).toBe(false);
    expect(canEnterZone('pond', freeEnt)).toBe(false);
    expect(canEnterZone('jars', keyEnt)).toBe(true);
    expect(canEnterZone('pond', keyEnt)).toBe(true);

    const navLocked = resolveZoneNavigation('maru', 'jars', freeEnt);
    expect(navLocked.activeZone).toBe('maru');
    expect(navLocked.previewLockedZone).toBe('jars');
    expect(navLocked.shouldSlideDoor).toBe(false);

    const navUnlocked = resolveZoneNavigation('maru', 'jars', keyEnt);
    expect(navUnlocked.activeZone).toBe('jars');
    expect(navUnlocked.previewLockedZone).toBeNull();
    expect(navUnlocked.shouldSlideDoor).toBe(true);

    // Rendering screen with previewLockedZone='pond' shows gentle Key preview card safely
    const previewHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'maru',
        initialPreviewLockedZone: 'pond',
        entitlements: freeEnt,
      }),
    );
    expect(previewHtml).toContain('data-testid="hanok-key-preview-card"');
    expect(previewHtml).toContain('한옥 온채 열쇠');
    expect(previewHtml).toContain('₩4,900');
  });

  it('clamps SlidingDoorTransition strictly within 320–420ms and applies iOS SafeArea padding to MiniFloorplan & HanokEstateScreen', () => {
    expect(SLIDING_DOOR_MIN_MS).toBe(320);
    expect(SLIDING_DOOR_MAX_MS).toBe(420);
    expect(SLIDING_DOOR_DEFAULT_MS).toBeGreaterThanOrEqual(320);
    expect(SLIDING_DOOR_DEFAULT_MS).toBeLessThanOrEqual(420);
    expect(clampDoorTransitionMs(100)).toBe(320);
    expect(clampDoorTransitionMs(900)).toBe(420);
    expect(clampDoorTransitionMs(360)).toBe(360);

    const doorHtml = renderToStaticMarkup(
      React.createElement(SlidingDoorTransition, {
        active: true,
        durationMs: 360,
        viewportWidth: 412,
        zoneLabelKo: '사랑방',
      }),
    );
    expect(doorHtml).toContain('data-testid="sliding-door-transition"');
    // M-04: Dynamic half-width offset >= 206px for 412dp viewport
    expect(computeDoorHalfWidth(412)).toBe(206);
    expect(computeDoorHalfWidth(360)).toBe(180);

    const fpHtml = renderToStaticMarkup(
      React.createElement(MiniFloorplan, {
        activeZone: 'maru',
        entitlements: getEntitlementState({ hanokKey: false }),
        onSelectZone: () => undefined,
      }),
    );
    expect(fpHtml).toContain('data-testid="mini-floorplan"');
    // iOS Dynamic Island top safe-area inset (59px from mocked useSafeAreaInsets) is respected
    expect(fpHtml).toContain('padding-top:59px');
    // H-06: Touch targets >= 44dp
    expect(fpHtml).toContain('min-height:44px');
  });

  it('wires L-02 high-contrast edge-zone disabled nav buttons, H-05 manual weather dial, and M-05 story modal in HanokEstateScreen', () => {
    const freeEnt = getEntitlementState({ hanokKey: false });
    const gateHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, { initialZone: 'gate', entitlements: freeEnt }),
    );
    expect(gateHtml).toContain('data-testid="hanok-weather-dial"');
    expect(gateHtml).toContain('data-testid="hanok-open-story-btn"');
    expect(gateHtml).toContain('data-testid="hanok-step-west"');
    expect(gateHtml).toContain('#E6DDD0');

    const storyModalHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'maru',
        initialPanel: 'story',
        entitlements: freeEnt,
      }),
    );
    expect(storyModalHtml).toContain('data-testid="hanok-story-modal"');
    expect(storyModalHtml).toContain('data-testid="hanok-story-card"');
  });
});
