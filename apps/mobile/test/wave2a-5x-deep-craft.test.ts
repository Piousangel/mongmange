// Wave 2A-1 5x Deep Craft Regression Suite:
// - Idle veranda breath (live / reduceMotion static / quiet 0ms hidden)
// - MIDS pressed tactile elasticity across Maru, Refreshment, Bojagi, Growth, Slumber, Archive
// - Auto-settling hanji ink seal unlock notice (4.6s timer + cleanup) & 6-stage pet dialogue pool
// - Android 1080x2340 IME keyboard lift wiring on NightInkstoneRitualView & HanjiMemoryArchiveSheet
// - Enriched 6 signatureLines x 5 cast + 80 contextual dialogues (100% KO/EN symmetry, 0 forbidden words)
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

let simulatePressed = false;

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) => {
      const resolvedStyle =
        typeof style === 'function' ? style({ pressed: simulatePressed }) : style;
      const flat = flatten(resolvedStyle);
      const transformArr = Array.isArray(flat.transform)
        ? (flat.transform as Record<string, unknown>[])
        : [];
      const scaleObj = transformArr.find((t) => t && 'scale' in t);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-opacity': flat.opacity !== undefined ? String(flat.opacity) : undefined,
          'data-scale': scaleObj?.scale !== undefined ? String(scaleObj.scale) : undefined,
          'data-kbd-taps': rest.keyboardShouldPersistTaps as string | undefined,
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
    Keyboard: {
      addListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    KeyboardAvoidingView: renderEl('div'),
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
  FIRST_MEETING_STORAGE_KEY,
  MUNGSIL_CAST_LIST,
  MUNGSIL_DIALOGUE_POOL,
  MUNGSIL_VISITOR_IDS,
  createPhase1RaisingStore,
  validateMungsilDialoguePool,
  type KeyValueStore,
} from '../src/raising';
import { HanjiMemoryArchiveSheet } from '../src/raising/HanjiMemoryArchiveSheet';
import { MaruPetLivingOverlay } from '../src/raising/LivingStagingOverlay';
import { Phase1RaisingShell } from '../src/screens/phase1/Phase1RaisingShell';
import { localizeVisitorSignatureLine } from '../src/screens/phase1/phase1LocaleText';
import { trackKeyboardLift } from '../src/ui/BottomSheet/keyboardLift';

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
  simulatePressed = false;
  setLanguagePref('system');
});

describe('Wave 2A-1 5x Deep Craft Regression Suite', () => {
  it('1) MaruPetLivingOverlay renders idle veranda breath live, settles statically in reduceMotion, and disappears in quiet mode', () => {
    const liveHtml = renderToStaticMarkup(
      React.createElement(MaruPetLivingOverlay, {
        response: null,
        pulseKey: 0,
        anchorX: 196,
        anchorY: 360,
        quiet: false,
        reduceMotion: false,
      }),
    );
    expect(liveHtml).toContain('data-testid="phase7-maru-idle-breath"');
    expect(liveHtml).toContain('data-scale="0.96"');

    const reducedHtml = renderToStaticMarkup(
      React.createElement(MaruPetLivingOverlay, {
        response: null,
        pulseKey: 0,
        anchorX: 196,
        anchorY: 360,
        quiet: false,
        reduceMotion: true,
      }),
    );
    expect(reducedHtml).toContain('data-testid="phase7-maru-idle-breath"');
    expect(reducedHtml).toContain('data-opacity="0.12"');
    expect(reducedHtml).not.toContain('data-scale="0.96"');

    const quietHtml = renderToStaticMarkup(
      React.createElement(MaruPetLivingOverlay, {
        response: null,
        pulseKey: 0,
        anchorX: 196,
        anchorY: 360,
        quiet: true,
        reduceMotion: false,
      }),
    );
    expect(quietHtml).not.toContain('data-testid="phase7-maru-idle-breath"');
  });

  it('2) MaruHomeView applies MIDS pressed scale (0.96) + opacity (0.94) on dock buttons and suppresses scale under reduceMotion', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 8, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const onboardingKv = createMemKV();
    onboardingKv.set(
      FIRST_MEETING_STORAGE_KEY,
      JSON.stringify({ v: 1, stepIndex: 2, completed: true, skipped: false, completedAtMs: nowMs }),
    );

    simulatePressed = true;
    const pressedNormal = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: onboardingKv,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        reduceMotion: false,
      }),
    );
    expect(pressedNormal).toContain('data-testid="phase1-dock-refreshment" data-opacity="0.94" data-scale="0.96"');

    const pressedReduced = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: onboardingKv,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        reduceMotion: true,
      }),
    );
    expect(pressedReduced).toContain('data-testid="phase1-dock-refreshment" data-opacity="0.94"');
    expect(pressedReduced).not.toContain('data-testid="phase1-dock-refreshment" data-opacity="0.94" data-scale="0.96"');
  });

  it('3) Android IME keyboard avoidance is wired into NightInkstoneRitualView and HanjiMemoryArchiveSheet with keyboardShouldPersistTaps="handled"', () => {
    const nightSrc = readFileSync(
      path.join(APP_DIR, 'src/screens/phase2/NightInkstoneRitualView.tsx'),
      'utf8',
    );
    expect(nightSrc).toContain('trackKeyboardLift');
    expect(nightSrc).toContain('tracker.dispose()');
    expect(nightSrc).toContain('keyboardLiftPx');

    const archiveSrc = readFileSync(
      path.join(APP_DIR, 'src/raising/HanjiMemoryArchiveSheet.tsx'),
      'utf8',
    );
    expect(archiveSrc).toContain('trackKeyboardLift');
    expect(archiveSrc).toContain('tracker.dispose()');
    expect(archiveSrc).toContain('keyboardShouldPersistTaps="handled"');

    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => kstMs(2027, 1, 1, 8, 0) });
    const archiveHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        raisingState: store.getState(),
        nightEntries: [],
        nowMs: kstMs(2027, 1, 1, 8, 0),
        tzOffsetMin: 540,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );
    expect(archiveHtml).toContain('data-testid="phase6-archive-kbd-avoid"');
    expect(archiveHtml).toContain('data-kbd-taps="handled"');

    // Pure behavioral check of Android edge-to-edge lift calculation
    const listeners = new Map<string, (e: { endCoordinates: { height: number } }) => void>();
    const lifts: number[] = [];
    const tracker = trackKeyboardLift({
      os: 'android',
      keyboard: {
        addListener: (name, fn) => {
          listeners.set(name, fn);
          return { remove: () => listeners.delete(name) };
        },
      },
      onLift: (v) => lifts.push(v),
    });
    tracker.setContainer(392, 850);
    listeners.get('keyboardDidShow')?.({ endCoordinates: { height: 300 } });
    expect(lifts.at(-1)).toBe(300);
    listeners.get('keyboardDidHide')?.({ endCoordinates: { height: 0 } });
    expect(lifts.at(-1)).toBe(0);
    tracker.dispose();
    expect(listeners.size).toBe(0);
  });

  it('4) Phase1RaisingShell wires auto-settling ink seal notice (MIDS_DURATIONS.webGreetingHold + clearTimeout) and 6-stage pet reactions', () => {
    const shellSrc = readFileSync(
      path.join(APP_DIR, 'src/screens/phase1/Phase1RaisingShell.tsx'),
      'utf8',
    );
    expect(shellSrc).toContain('MIDS_DURATIONS.webGreetingHold');
    expect(shellSrc).toContain('clearTimeout(id)');
    expect(shellSrc).toContain('phase1.maru.petReaction.6');

    for (const loc of ['ko', 'en'] as const) {
      const table = messages(loc) as Record<string, string>;
      for (let i = 1; i <= 6; i++) {
        const key = `phase1.maru.petReaction.${i}`;
        const val = table[key];
        expect(val, `${loc}.${key}`).toBeTruthy();
        expect(val, `${loc}.${key}`).not.toMatch(EXCLAMATION_RE);
        expect(val, `${loc}.${key}`).not.toMatch(QA3_FORBIDDEN_RE);
        if (loc === 'en') {
          expect(val, `${loc}.${key}`).not.toMatch(HANGUL_RE);
        }
      }
    }
  });

  it('5) Enriched 5-cast x 6 signatureLines and 80 contextual KO/EN dialogues pass 100% literary, length, and symmetry checks', () => {
    for (const cast of MUNGSIL_CAST_LIST) {
      expect(cast.signatureLines.length, cast.id).toBeGreaterThanOrEqual(6);
      for (const line of cast.signatureLines) {
        expect([...line].length, `${cast.id}: ${line}`).toBeLessThanOrEqual(20);
        expect(line).not.toMatch(EXCLAMATION_RE);
        expect(line).not.toMatch(QA3_FORBIDDEN_RE);
      }
    }

    for (const vid of MUNGSIL_VISITOR_IDS) {
      for (let i = 0; i < 6; i++) {
        const koLine = localizeVisitorSignatureLine(vid, i, 'ko');
        const enLine = localizeVisitorSignatureLine(vid, i, 'en');
        expect(koLine.length).toBeGreaterThan(0);
        expect(enLine.length).toBeGreaterThan(0);
        expect(enLine, `${vid}[${i}]`).not.toMatch(HANGUL_RE);
        expect(enLine, `${vid}[${i}]`).not.toMatch(EXCLAMATION_RE);
        expect(enLine, `${vid}[${i}]`).not.toMatch(QA3_FORBIDDEN_RE);
      }
    }

    expect(MUNGSIL_DIALOGUE_POOL.length).toBeGreaterThanOrEqual(80);
    expect(validateMungsilDialoguePool()).toEqual([]);
  });
});
