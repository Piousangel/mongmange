import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('../src/audio/v5BgmRegistry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/audio/v5BgmRegistry')>();
  return {
    ...actual,
    playBgmTrack: vi.fn(async () => true),
    stopBgmTrack: vi.fn(() => true),
  };
});

vi.mock('../src/audio/v5FoleyRegistry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/audio/v5FoleyRegistry')>();
  return {
    ...actual,
    playFoley: vi.fn(async () => false),
    startAmbientStem: vi.fn(async () => true),
    stopAmbientStem: vi.fn(() => true),
    stopAllAmbientStems: vi.fn(() => 0),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 59, bottom: 34, left: 0, right: 0 }),
}));

vi.mock('../src/ui/motion/reanimatedSafe', () => ({
  REANIMATED_RUNTIME_AVAILABLE: true,
  ReanimatedView: ({ children, testID, style }: Record<string, unknown>) =>
    React.createElement(
      'div',
      { 'data-testid': testID as string | undefined, style: style as React.CSSProperties },
      children as React.ReactNode,
    ),
  useSafeSharedValue: <T,>(initial: T) => ({ value: initial }),
  useSafeAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
  safeWithSpring: <T,>(toValue: T) => toValue,
  safeWithTiming: <T,>(toValue: T) => toValue,
  safeWithRepeat: <T,>(anim: T) => anim,
  safeCancelAnimation: () => undefined,
}));

vi.mock('../src/ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => null,
}));

vi.mock('react-native', () => {
  const mk =
    (tag: string) =>
    ({ children, testID, style }: Record<string, unknown>) =>
      React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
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
    StatusBar: () => null,
    Platform: { OS: 'android', select: (m: Record<string, unknown>) => m.android ?? m.default },
    AppState: { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) },
    AccessibilityInfo: {
      isScreenReaderEnabled: async () => false,
      isReduceMotionEnabled: async () => false,
      addEventListener: () => ({ remove: () => undefined }),
      announceForAccessibility: () => undefined,
    },
    BackHandler: { addEventListener: () => ({ remove: () => undefined }) },
    Share: { share: async () => ({ action: 'sharedAction' }), dismissedAction: 'dismissedAction' },
    PixelRatio: { get: () => 3, getFontScale: () => 1, roundToNearestPixel: (n: number) => n },
    Dimensions: { get: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }) },
    StyleSheet: { create: <T,>(s: T) => s, absoluteFillObject: {}, absoluteFill: {}, hairlineWidth: 1 },
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
  };
});

vi.mock('@shopify/react-native-skia', () => ({
  Skia: {
    RuntimeEffect: { Make: () => ({}) },
    Path: { Make: () => ({}) },
    Paint: () => ({}),
    Color: () => 0,
  },
}));
vi.mock('react-native-reanimated', () => ({
  default: { View: ({ children }: Record<string, unknown>) => React.createElement('div', null, children as React.ReactNode) },
  makeMutable: <T,>(v: T) => ({ value: v }),
  useSharedValue: <T,>(v: T) => ({ value: v }),
  useAnimatedStyle: (fn: () => Record<string, unknown>) => fn(),
  withSpring: <T,>(v: T) => v,
  withTiming: <T,>(v: T) => v,
  withRepeat: <T,>(v: T) => v,
  cancelAnimation: () => undefined,
}));
vi.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }: Record<string, unknown>) => React.createElement(React.Fragment, null, children as React.ReactNode),
  Gesture: { Pan: () => ({ minDistance: () => ({ activeOffsetX: () => ({ failOffsetY: () => ({ runOnJS: () => ({ onEnd: () => ({}) }) }) }) }) }) },
}));
vi.mock('../src/raising', () => ({
  ritualChoreographer: {
    setQuietMode: () => undefined,
    stopAll: () => undefined,
    onCrisisGuardTriggered: () => undefined,
  },
}));

vi.mock('../src/game/storage', () => {
  const map = new Map<string, string>();
  return {
    kv: {
      getString: (k: string) => map.get(k),
      set: (k: string, v: string) => {
        map.set(k, v);
      },
      remove: (k: string) => {
        map.delete(k);
      },
    },
  };
});

vi.mock('../src/audio/sound', () => ({
  sound: {
    play: () => undefined,
    playAudioOnly: () => undefined,
    playMelody: () => undefined,
    stop: () => undefined,
    resume: () => undefined,
    suspend: () => undefined,
    setHapticsQuiet: () => undefined,
  },
  useSoundSettings: () => undefined,
}));

vi.mock('../src/feedback/haptics', () => ({
  haptics: { setEnabled: () => undefined, setQuiet: () => undefined },
  triggerHaptic: () => undefined,
}));

vi.mock('../src/game/notify', () => ({
  cancelMealNudge: async () => undefined,
  cancelMorning: async () => undefined,
  openSettings: () => undefined,
  permission: async () => 'undetermined',
  requestPermission: async () => 'undetermined',
  scheduleMorning: async () => undefined,
}));

vi.mock('../src/game/review', () => ({ requestReview: async () => undefined }));
vi.mock('../src/widget/sync', () => ({ syncWidgetValue: () => undefined }));
vi.mock('../src/cloud', () => ({ useCloudDeps: () => null }));
vi.mock('../src/net/NetBridge', () => ({ recordNotifOk: () => undefined }));
vi.mock('../src/screens/phase2/phase2Sensory', () => ({
  phase2Sensory: { disposeAllOneshots: () => undefined },
}));
vi.mock('../src/screens/GameHome', () => ({ GameHome: () => React.createElement('div', { 'data-testid': 'mock-game-home' }) }));
vi.mock('../src/screens/IntroScreen', () => ({ IntroScreen: () => React.createElement('div', { 'data-testid': 'mock-intro-screen' }) }));
vi.mock('../src/screens/MorningScreen', () => ({ MorningScreen: () => null }));
vi.mock('../src/screens/NoteSheet', () => ({ NoteSheet: () => null }));
vi.mock('../src/screens/SupporterSheet', () => ({ SupporterSheet: () => null }));
vi.mock('../src/screens/day/BreatheCareSheet', () => ({ BreatheCareSheet: () => null }));
vi.mock('../src/screens/day/MoodInkSheet', () => ({ MoodInkSheet: () => null }));
vi.mock('../src/screens/day/WalkMungsilSheet', () => ({ WalkMungsilSheet: () => null }));
vi.mock('../src/screens/stageA/StageAShell', () => ({ StageAShell: () => null }));
vi.mock('../src/screens/phase1/Phase1RaisingShell', () => ({
  Phase1RaisingShell: () => React.createElement('div', { 'data-testid': 'mock-phase1-shell' }),
}));
vi.mock('../src/screens/CloudSheet', () => ({ CloudSheetHost: () => null, cloudRowState: () => 'off' }));
vi.mock('../src/screens/MyDataSheet', () => ({ MyDataSheet: () => null }));
vi.mock('../src/screens/MetricsSheet', () => ({ MetricsSheet: () => null }));
vi.mock('../src/screens/NameSheet', () => ({ NameSheet: () => null }));
vi.mock('../src/screens/StrokeScreen', () => ({ StrokeScreen: () => null }));
vi.mock('../src/screens/V3Sheets', () => ({ InkstoneSheet: () => null, WordSheet: () => null }));
vi.mock('../src/screens/CrisisSheet', () => ({ CrisisContactsSheet: () => null, CrisisNote: () => null }));
vi.mock('../src/render/WaterRelease', () => ({ WaterRelease: () => null }));
vi.mock('../src/game/DevPanel', () => ({ DevPanel: () => null }));
vi.mock('../src/screens/NameTag', () => ({ bornDate: () => '' }));
vi.mock('../src/ui/type', () => ({
  KText: ({ children }: Record<string, unknown>) => React.createElement('span', null, children as React.ReactNode),
  SERIF: 'serif',
  SANS: 'sans',
  track: { serif: () => 0 },
}));
vi.mock('../src/screens/ui', () => ({
  SANS: 'sans',
  SERIF: 'serif',
  layout: () => ({ cx: 195, wpx: 120, objectsY: 700, oyFor: () => 400 }),
  styles: { line: {} },
}));
vi.mock('../src/render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
  useSyncReduceMotion: () => undefined,
}));
vi.mock('../src/v5/components/gestureSafe', () => ({
  SafeGestureDetector: ({ children }: Record<string, unknown>) => React.createElement(React.Fragment, null, children as React.ReactNode),
  createSafePanGesture: () => ({}),
}));

import { FEATURE_DEFAULTS } from '../src/features';
import { getEntitlementState } from '../src/v5/entitlements';
import { migrateV42ToV5 } from '../src/v5/migration';
import {
  FOCUS_PRESET_MINUTES,
  SarangStudyDesk,
  canClaimFocusReward,
  completeFocusSession,
  computeFocusRemainingMs,
  formatCountdownMmSs,
  resolveFocusCompanion,
} from '../src/v5/components/SarangStudyDesk';
import {
  AudioMixerSheet,
  V5_BGM_TRACKS,
  V5_WEATHER_ASMR_STEMS,
  toggleWeatherAsmrStem,
} from '../src/v5/components/AudioMixerSheet';
import {
  FIXED_ROUTINE_ITEMS,
  MAX_CUSTOM_ROUTINES,
  RoutinePlaque,
  addCustomRoutine,
  rolloverRoutineDay,
  toggleFixedRoutine,
} from '../src/v5/components/RoutinePlaque';
import { parseV5QaDeepLink } from '../src/v5/v5QaDeepLink';

describe('v5.0 Task 7 — Sarang Study Desk, Audio Mixer Stub, Routine Plaque & Headless QA Deep-Link', () => {
  it('runs SarangStudyDesk 15/25/50m focus timer smoothly with 졸구 even while 몽망이 is away on a trip, crediting drying & warmth', () => {
    expect(FOCUS_PRESET_MINUTES).toEqual([15, 25, 50]);

    const awayState = {
      ...migrateV42ToV5(null),
      trip: { active: true, destination: 'gyeongju', companion: 'poksom' as const, startedAtMs: 1_700_000_000_000 },
    };

    const comp = resolveFocusCompanion(awayState.trip);
    expect(comp.companionId).toBe('jolgu');
    expect(comp.captionKo).toContain('졸구');

    const completed = completeFocusSession(awayState, 15, 'clear');
    expect(completed.storyTags.focusHours).toBeCloseTo(0.25, 4);
    expect(completed.routines.warmthPoints).toBeGreaterThan(0);
    expect(completed.persimmon.dryingProgress).toBeGreaterThan(0);

    // H-04: Real wall-clock countdown & anti-farming gate (0s elapsed cannot claim reward!)
    const t0 = 1_700_000_000_000;
    expect(canClaimFocusReward(null, t0, 15)).toBe(false);
    expect(canClaimFocusReward(t0, t0 + 1_000, 15)).toBe(false);
    expect(computeFocusRemainingMs(t0, t0 + 60_000, 15)).toBe(14 * 60_000);
    expect(formatCountdownMmSs(14 * 60_000)).toBe('14:00');
    expect(canClaimFocusReward(t0, t0 + 15 * 60_000, 15)).toBe(true);

    const html = renderToStaticMarkup(
      React.createElement(SarangStudyDesk, {
        trip: awayState.trip,
        onCompleteSession: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="sarang-study-desk"');
    expect(html).toContain('data-testid="sarang-countdown-display"');
    expect(html).toContain('졸구');
    expect(html).toContain('15분');
    expect(html).toContain('25분');
    expect(html).toContain('50분');
  });

  it('uses AAC-LC .m4a stems in AudioMixerSheet, allows free single-track playback, and gates multi-stem mixing by canUseMultiWeatherMixer', () => {
    expect(V5_BGM_TRACKS.length).toBeGreaterThanOrEqual(6);
    expect(V5_WEATHER_ASMR_STEMS).toHaveLength(5);
    for (const track of V5_BGM_TRACKS) {
      expect(track.fileName.endsWith('.m4a')).toBe(true);
      expect(track.codec).toBe('aac-lc');
    }
    for (const stem of V5_WEATHER_ASMR_STEMS) {
      expect(stem.fileName.endsWith('.m4a')).toBe(true);
      expect(stem.codec).toBe('aac-lc');
    }

    // Free user: single active weather track works freely, selecting a second replaces the first
    const freeOne = toggleWeatherAsmrStem([], 'rain', false);
    expect(freeOne).toEqual(['rain']);
    const freeSwitch = toggleWeatherAsmrStem(freeOne, 'wind', false);
    expect(freeSwitch).toEqual(['wind']);

    // Season pass user: multi-stem simultaneous mixing enabled
    const passMulti = toggleWeatherAsmrStem(['rain'], 'wind', true);
    expect(passMulti).toEqual(['rain', 'wind']);
    const passThree = toggleWeatherAsmrStem(passMulti, 'fog', true);
    expect(passThree).toEqual(['rain', 'wind', 'fog']);

    const html = renderToStaticMarkup(
      React.createElement(AudioMixerSheet, {
        entitlements: getEntitlementState({ seasonPassActive: true }),
      }),
    );
    expect(html).toContain('data-testid="audio-mixer-sheet"');
    // M-03: All 6 canon BGM tracks rendered (no .slice(0,4) truncation) + 4-channel volume/mute UI wired
    expect(html).toContain('data-testid="mixer-bgm-bgm_05_backyard_bamboo"');
    expect(html).toContain('data-testid="mixer-bgm-bgm_06_moonlight_feast"');
    expect(html).toContain('data-testid="mixer-channel-bgm"');
    expect(html).toContain('data-testid="mixer-channel-weather"');
    expect(html).toContain('data-testid="mixer-channel-sfx"');
    expect(html).toContain('data-testid="mixer-channel-haptics"');
    // iOS Home Indicator bottom safe-area inset respected
    expect(html).toContain('padding-bottom:34px');
  });

  it('enforces 4 fixed habits + max 3 custom routines in RoutinePlaque with 0% harsh streak reset on missed days', () => {
    expect(FIXED_ROUTINE_ITEMS).toHaveLength(4);
    expect(MAX_CUSTOM_ROUTINES).toBe(3);

    let r = migrateV42ToV5(null).routines;
    r = toggleFixedRoutine(r, FIXED_ROUTINE_ITEMS[0]!.id);
    expect(r.warmthPoints).toBe(1);
    expect(r.fixedCompletedIds).toContain(FIXED_ROUTINE_ITEMS[0]!.id);

    // M-02: Toggle spam on same day grants ZERO extra warmth points
    r = toggleFixedRoutine(r, FIXED_ROUTINE_ITEMS[0]!.id); // uncheck
    r = toggleFixedRoutine(r, FIXED_ROUTINE_ITEMS[0]!.id); // re-check same day
    expect(r.warmthPoints).toBe(1);

    r = addCustomRoutine(r, '스트레칭 5분');
    r = addCustomRoutine(r, '책 10쪽 읽기');
    r = addCustomRoutine(r, '따뜻한 차 한 잔');
    r = addCustomRoutine(r, '초과 습관 4번째');
    expect(r.customRoutines).toHaveLength(3);

    // Day rollover resets daily checkmarks gently WITHOUT resetting accumulated warmthPoints!
    const nextDay = rolloverRoutineDay(r);
    expect(nextDay.fixedCompletedIds).toEqual([]);
    expect(nextDay.warmthPoints).toBe(1);
    expect(nextDay.customRoutines).toHaveLength(3);

    const html = renderToStaticMarkup(
      React.createElement(RoutinePlaque, {
        routines: migrateV42ToV5(null).routines,
        onChangeRoutines: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="routine-plaque"');
    expect(html).toContain('data-testid="routine-custom-input"');
    expect(html).toContain('data-testid="routine-custom-add-btn"');
    expect(html).toContain('오늘의 온기');
  });

  it('parses headless QA deep-link flags (floorplan/mixer/routine/story) and wires GameApp v5Hanok feature flag cleanly (H-03)', () => {
    const parsed = parseV5QaDeepLink(
      'mongmangi://qa?view=v5_hanok&zone=sarang&weather=rain&key=1&pass=1&trip=1&lowTierGpu=1&floorplan=1&mixer=1',
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.zone).toBe('sarang');
    expect(parsed?.weather).toBe('rain');
    expect(parsed?.hanokKey).toBe(true);
    expect(parsed?.seasonPassActive).toBe(true);
    expect(parsed?.tripActive).toBe(true);
    expect(parsed?.lowTierGpu).toBe(true);
    expect(parsed?.showFloorplan).toBe(true);
    expect(parsed?.panel).toBe('mixer');

    expect(parseV5QaDeepLink('mongmangi://qa?view=v5_hanok&zone=maru&routine=1')?.panel).toBe('routine');
    expect(parseV5QaDeepLink('mongmangi://qa?view=v5_hanok&zone=maru&story=1')?.panel).toBe('story');

    // Non-v5 QA URLs return null so existing v4.2c QA deep-links remain untouched
    expect(parseV5QaDeepLink('mongmangi://qa?view=maru&weather=clear')).toBeNull();
    expect(parseV5QaDeepLink(null)).toBeNull();

    // H-03 + v5.0 default home OTA: Feature flag default=true and wired into GameApp with MMKV kv persistence
    expect(FEATURE_DEFAULTS.v5Hanok).toBe(true);
    const gameAppSrc = readFileSync(path.resolve(__dirname, '../src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain("useFeature('v5Hanok')");
    expect(gameAppSrc).toContain('HanokEstateScreen');
    expect(gameAppSrc).toContain('gameapp-v5-hanok-host');
  });

  it('mounts GameApp with zero deep-link directly into gameapp-v5-hanok-host (v5.0 대청마루) without phase1 overlay', async () => {
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    const { GameApp } = await import('../src/game/GameApp');
    const html = renderToStaticMarkup(React.createElement(GameApp, { onSpike: () => undefined }));
    expect(html).toContain('data-testid="gameapp-v5-hanok-host"');
    expect(html).not.toContain('data-testid="gameapp-phase1-host"');
    expect(html).not.toContain('data-testid="mock-intro-screen"');
  });
});
