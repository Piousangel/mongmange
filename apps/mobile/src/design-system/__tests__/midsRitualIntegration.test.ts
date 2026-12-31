// MIDS v1.0 NightInkstoneRitualView Integration & Safety Regression Tests.
// Note: Lives under apps/mobile/src/ so zero raw Hangul string literals are used (i18n-static compliant).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const MOBILE_SRC = path.resolve(__dirname, '../..');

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
    ({ children, testID, style, accessibilityState, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      const a11yState = (accessibilityState ?? {}) as Record<string, unknown>;
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-bg': flat.backgroundColor !== undefined ? String(flat.backgroundColor) : undefined,
          'data-border': flat.borderColor !== undefined ? String(flat.borderColor) : undefined,
          'data-opacity': flat.opacity !== undefined ? String(flat.opacity) : undefined,
          'data-disabled': a11yState.disabled !== undefined ? String(a11yState.disabled) : undefined,
          'data-busy': a11yState.busy !== undefined ? String(a11yState.busy) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
        },
        tag === 'input' ? undefined : (children as React.ReactNode),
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
    interpolate() {
      return this.val;
    }
  }
  const noopAnim = () => ({ start: () => undefined, stop: () => undefined });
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
    Platform: { OS: 'ios', select: (m: Record<string, unknown>) => m.ios ?? m.default },
    Pressable: renderEl('button'),
    StyleSheet: {
      create: <T,>(s: T) => s,
      flatten,
      hairlineWidth: 1,
      absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    },
    Text: renderEl('span'),
    TextInput: renderEl('input'),
    View: renderEl('div'),
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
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

vi.mock('../../screens/phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../screens/phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

import { setLanguagePref } from '../../i18n';
import { createInitialPhase1RaisingState } from '../../raising';
import { NightInkstoneRitualView } from '../../screens/phase2/NightInkstoneRitualView';
import { MIDS_COLORS, MIDS_COMPONENT_STATES, MIDS_STONE_INKS } from '../index';

const HANGUL_RE = /[\uAC00-\uD7A3]/;

afterEach(() => {
  setLanguagePref('system');
});

describe('MIDS v1.0 NightInkstoneRitualView Integration', () => {
  it('renders MIDS 3-stage inkstone staging anchor and applies Light Hanji & Dark Night Ink themes', () => {
    const state = createInitialPhase1RaisingState();
    const lightHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'celadon',
        themeMode: 'light',
        locale: 'en',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(lightHtml).toContain('data-testid="mids-inkwell-staging-arc"');
    expect(lightHtml).toContain(`data-bg="${MIDS_COLORS.light.surface.paper.hex}"`);
    expect(lightHtml).not.toMatch(HANGUL_RE);

    const darkHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'indigo',
        themeMode: 'dark',
        locale: 'en',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(darkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.paper.hex}"`);
    expect(darkHtml).not.toMatch(HANGUL_RE);
  });

  it('reflects MIDS component states (default, loading, error, disabled/K3) cleanly with reduceMotion & quietMode safety', () => {
    const state = createInitialPhase1RaisingState();

    // loading state
    const loadingHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'ochre',
        isSubmitting: true,
        locale: 'en',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(loadingHtml).toContain(`data-border="${MIDS_COMPONENT_STATES.light.loading.borderHex}"`);
    expect(loadingHtml).toContain('data-busy="true"');
    expect(loadingHtml).not.toMatch(HANGUL_RE);

    // error state
    const errorHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'vermilion',
        ritualError: true,
        locale: 'en',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(errorHtml).toContain(`data-border="${MIDS_COMPONENT_STATES.light.error.borderHex}"`);
    expect(errorHtml).not.toMatch(HANGUL_RE);

    // K3 109 halted + reduceMotion + quietMode
    const k3Html = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'silver',
        initialShowK3: true,
        reduceMotion: true,
        quiet: true,
        locale: 'en',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(k3Html).toContain('data-testid="phase2-k3-safety-card"');
    expect(k3Html).toContain('data-disabled="true"');
    expect(k3Html).not.toContain('data-testid="phase2-ritual-bottom"');
    expect(k3Html).not.toMatch(HANGUL_RE);
  });

  it('Round 2 QA Regression (H-1, M-1, M-2, L-2, L-3): dark mode tokens, press-cancel restore, seal cleanup, reduceMotion haptics, and shell wiring', () => {
    const state = createInitialPhase1RaisingState();
    const darkHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'indigo',
        themeMode: 'dark',
        initialShowK3: true,
        locale: 'en',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    // [H-1] Dark mode must NOT composite light 0.22 white innerHighlight over dark surfaces
    expect(darkHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(darkHtml).toContain(MIDS_COLORS.dark.surface.innerHighlight.hex);

    const darkActiveHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'indigo',
        initialGrindStrokes: 2,
        themeMode: 'dark',
        locale: 'en',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    // [H-1] Dark mode renders dark AAA stone ink & dark VermilionSealButton token
    expect(darkActiveHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(darkActiveHtml).toContain(MIDS_COLORS.dark.surface.innerHighlight.hex);
    expect(darkActiveHtml).toContain(MIDS_STONE_INKS.dark.indigo.hex);
    expect(darkActiveHtml).toContain(MIDS_COLORS.dark.accent.vermilion.hex);

    const ritualSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase2/NightInkstoneRitualView.tsx'), 'utf8');
    const ambientSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase2/AmbientCraftLayers.tsx'), 'utf8');
    const shellSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/Phase1RaisingShell.tsx'), 'utf8');

    // [H-1] Theme-aware stone ink & depth styles
    expect(ritualSrc).toContain('getHanjiDepthStyles');
    expect(ritualSrc).toContain('getMidsStoneInk');
    expect(ambientSrc).toContain('getHanjiDepthStyles');

    // [M-1] Press-cancel normal-motion scale restore & VermilionSealButton unmount/disabled stop()
    expect(ritualSrc).toContain('onResponderTerminate');
    expect(ambientSrc).toContain('activeSpringRef');

    // [M-2] reduceMotion haptic contract synced via inkMotionSpec.hapticsAllowed
    expect(ritualSrc).toContain('inkMotionSpec.hapticsAllowed');

    // [L-2] Phase1RaisingShell forwards MIDS ritual props
    expect(shellSrc).toContain('themeMode={');

    // [L-3] AmbientCraftLayers disabled opacity uses MIDS_COMPONENT_STATES token
    expect(ambientSrc).toContain('MIDS_COMPONENT_STATES.light.disabled.opacity');
  });
});
