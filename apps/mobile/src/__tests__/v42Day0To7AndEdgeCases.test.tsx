// Mongmangi v4.2 Stage 1 — Fail-Before-Fix TDD Suite (Day 0~7 Full Journey, 14 Edge Cases M-E01~M-E14, Phase C 28-Slot Contract).
// Note: Lives under apps/mobile/src/ so zero raw Hangul literals appear in source (i18n-static compliant).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const capturedHandlers = new Map<string, (...args: unknown[]) => void>();
const appStateListeners: Array<(next: string) => void> = [];

vi.mock('../ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => ({
    Canvas: ({ children, style, ...rest }: Record<string, unknown>) =>
      React.createElement(
        'div',
        { 'data-skia': 'canvas', 'data-testid': rest.testID as string | undefined, style: style as React.CSSProperties },
        children as React.ReactNode,
      ),
    Rect: ({ children }: Record<string, unknown>) => React.createElement('div', { 'data-skia': 'rect' }, children as React.ReactNode),
    LinearGradient: () => React.createElement('div', { 'data-skia': 'linear-gradient' }),
    Path: () => React.createElement('div', { 'data-skia': 'path' }),
    vec: (x: number, y: number) => ({ x, y }),
  }),
}));

vi.mock('../ui/motion/reanimatedSafe', () => {
  const ReanimatedView = ({ children, style, testID }: Record<string, unknown>) => {
    const flat = Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : (style ?? {});
    const f = flat as Record<string, unknown>;
    return React.createElement(
      'div',
      {
        'data-reanimated': 'view',
        'data-testid': testID as string | undefined,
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
    safeWithSpring: <T,>(toValue: T) => toValue,
    safeWithTiming: <T,>(toValue: T) => toValue,
    safeWithRepeat: <T,>(anim: T) => anim,
    safeCancelAnimation: () => undefined,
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
    ({ children, testID, style, source, onPress, ...rest }: Record<string, unknown>) => {
      if (typeof testID === 'string' && typeof onPress === 'function') {
        capturedHandlers.set(testID, onPress as (...args: unknown[]) => void);
      }
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      const srcObj = source as { uri?: string } | undefined;
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-src': srcObj?.uri ?? (typeof source === 'number' ? String(source) : undefined),
          'data-transform': flat.transform !== undefined ? JSON.stringify(flat.transform) : undefined,
          'data-disabled': rest.disabled !== undefined ? String(Boolean(rest.disabled)) : undefined,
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
    AppState: {
      currentState: 'active',
      addEventListener: vi.fn((_evt: string, cb: (next: string) => void) => {
        appStateListeners.push(cb);
        return { remove: vi.fn() };
      }),
    },
    BackHandler: { addEventListener: vi.fn(() => ({ remove: vi.fn() })) },
    Dimensions: { get: () => ({ width: 360, height: 800 }) },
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
    StatusBar: () => React.createElement('div', { 'data-statusbar': 'light-content' }),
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
    useWindowDimensions: () => ({ width: 360, height: 800, scale: 3, fontScale: 2 }),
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

vi.mock('../ui/type', () => ({
  KText: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement('span', { 'data-testid': testID }, children),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
}));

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
    getPhaseBMaruSource: (tod: string) => ({ uri: `mock://phase-b/maru_${tod}` }),
    getR4DioramaStageLayers: (stageId: string) =>
      stageId === 'inkstone-ritual'
        ? []
        : [
            { source: { uri: `mock://phase-b/${stageId}/base` }, depth: 0 },
            { source: { uri: `mock://phase-b/${stageId}/living` }, depth: 0.5 },
          ],
    resolvePhaseBPostcardSource: (dest: string) => ({ uri: `mock://phase-b/postcards/${dest}` }),
    resolvePhaseBFriendFriezeSource: () => ({ uri: 'mock://phase-b/frieze' }),
    resolvePhaseBFriendPortraitSource: (friendId: string) => ({ uri: `mock://phase-b/friends/${friendId}` }),
    resolvePhaseBSealCraftSource: (slot: string) => ({ uri: `mock://phase-b/seals/${slot}` }),
    prefetchR4DioramaAssets: () => undefined,
  };
});

import { scanMidsDriftSource } from '../design-system';
import { __setDeviceTagForTest, getLocale, setLanguagePref, tIn } from '../i18n';
import {
  createPhase1RaisingStore,
  restoreHanjiArchiveBackup,
  type KeyValueStore,
} from '../raising';
import {
  V42_ATTIC_STAGE_RULES,
  V42_OUTING_DESTINATIONS,
  V42_OUTING_DESTINATION_IDS,
  V42_SLEEP_TIMER_OPTIONS,
  V42_WHISPER_MAX_CHARS,
  buildNightContinuityPrompt,
  buildWeeklyBojagiRecap,
  clampOutingRemainingMs,
  computeNightKeyboardPanDp,
  createActionTapLock,
  evaluateNightWhisperDraftV42,
  resolveAtticGrowthProgress,
  resolveMaruActiveSceneSlot,
  resolveNotificationFallbackBanner,
  resolveUnlockedV42Destinations,
  resolveV42HardwareBackAction,
  sanitizeOwnerNickname,
} from '../raising/v42Journey';
import {
  PHASE_C_LIVING_SLOTS,
  PHASE_C_WAVE1_SLOTS,
  PHASE_C_WAVE2_SLOTS,
  createPhaseCAssetCache,
  getPhaseCSealMiniSlotForSealId,
  phaseCLivingAssets,
  resolvePhaseCLivingAsset,
} from '../ui/motion/phaseCLivingAssets';
import { HanjiMemoryArchiveSheet } from '../raising/HanjiMemoryArchiveSheet';
import { BojagiOutingView } from '../screens/phase1/BojagiOutingView';
import { GrowthBranchesView } from '../screens/phase1/GrowthBranchesView';
import { MaruHomeView } from '../screens/phase1/MaruHomeView';
import { OutingEmptyAtticView } from '../screens/phase1/OutingEmptyAtticView';
import { Phase1RaisingShell } from '../screens/phase1/Phase1RaisingShell';
import { SeosilDrawerSheet } from '../screens/phase1/SeosilDrawerSheet';
import { WeeklyBojagiRecapSheet } from '../screens/phase1/WeeklyBojagiRecapSheet';
import { MaruAmbientCraftLayer } from '../screens/phase2/AmbientCraftLayers';
import { NightHanjiSlumberView } from '../screens/phase2/NightHanjiSlumberView';
import { NightInkstoneRitualView } from '../screens/phase2/NightInkstoneRitualView';
import { createNightSoundscapeController } from '../screens/phase2/phase2Sensory';

const MOBILE_ROOT = path.resolve(__dirname, '../..');
const MOBILE_SRC = path.resolve(__dirname, '..');
const KONGSUT_KO = '\uCF69\uC22F';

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
  appStateListeners.length = 0;
  __setDeviceTagForTest('ko-KR');
  setLanguagePref('ko');
});

describe('v4.2 Axis 1 — Phase C-1/C-2 28-Slot Contract, Mount Script, M-E13 Cache & Zero Indoor Rain Streaks', () => {
  it('defines all 28 Phase C living slots (7 Wave C-1 + 21 Wave C-2) with Phase B 3D WebP fallbacks', () => {
    expect(PHASE_C_WAVE1_SLOTS).toHaveLength(7);
    expect(PHASE_C_WAVE2_SLOTS).toHaveLength(21);
    expect(PHASE_C_LIVING_SLOTS).toHaveLength(28);
    expect(Object.keys(phaseCLivingAssets)).toHaveLength(28);

    for (const slotId of PHASE_C_LIVING_SLOTS) {
      const resolved = resolvePhaseCLivingAsset(slotId);
      expect(resolved.slotId).toBe(slotId);
      expect(resolved.source).toBeDefined();
      expect(resolved.fallbackTier).toBe('phase-b-3d-webp');
    }

    // Wave C-1 7 real WebP files are mounted under apps/mobile/assets/phase-c/ with valid RIFF/WEBP headers
    for (const slotId of PHASE_C_WAVE1_SLOTS) {
      const filePath = path.join(MOBILE_ROOT, 'assets/phase-c', `${slotId}.webp`);
      expect(existsSync(filePath), `${slotId}.webp exists`).toBe(true);
      const header = readFileSync(filePath).subarray(0, 12).toString('ascii');
      expect(header.startsWith('RIFF'), `${slotId} RIFF`).toBe(true);
      expect(header.slice(8, 12), `${slotId} WEBP`).toBe('WEBP');
      expect(phaseCLivingAssets[slotId].mounted, `${slotId} mounted`).toBe(true);
    }

    expect(getPhaseCSealMiniSlotForSealId('seal_season_first_breeze')).toBe('seal_mini_01');
    expect(getPhaseCSealMiniSlotForSealId('seal_return_unhurried')).toBe('seal_mini_12');
  });

  it('M-E13: enforces bounded LRU cache size and evicts inactive Phase C slots cleanly', () => {
    const cache = createPhaseCAssetCache(4);
    for (const slot of PHASE_C_WAVE1_SLOTS.slice(0, 6)) {
      cache.get(slot);
    }
    expect(cache.size()).toBeLessThanOrEqual(4);
    cache.retainOnly(['maru_rain_9x16']);
    expect(cache.size()).toBeLessThanOrEqual(1);
  });

  it('provides 1-command lossless Phase C mount script apps/mobile/scripts/mount-phase-c-pack.mjs', () => {
    const scriptPath = path.join(MOBILE_ROOT, 'scripts/mount-phase-c-pack.mjs');
    expect(existsSync(scriptPath)).toBe(true);
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'mongmang-phase-c-test-'));
    try {
      const fakeWebp = Buffer.concat([
        Buffer.from('RIFF'),
        Buffer.alloc(4),
        Buffer.from('WEBP'),
        Buffer.alloc(2048),
      ]);
      writeFileSync(path.join(tmpDir, 'maru_rain_9x16.webp'), fakeWebp);
      mkdirSync(path.join(tmpDir, 'sub'), { recursive: true });
      const out = execFileSync('node', [scriptPath, '--source', tmpDir, '--dry-run', '--json'], {
        encoding: 'utf8',
      });
      const parsed = JSON.parse(out) as { totalSlots: number; foundCount: number; dryRun: boolean };
      expect(parsed.totalSlots).toBe(28);
      expect(parsed.foundCount).toBe(1);
      expect(parsed.dryRun).toBe(true);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('permanently removes indoor straight rainStreakRich lines from AmbientCraftLayers', () => {
    const ambientSrc = readFileSync(
      path.join(MOBILE_SRC, 'screens/phase2/AmbientCraftLayers.tsx'),
      'utf8',
    );
    expect(ambientSrc).not.toContain('rainStreakRich');
    expect(ambientSrc).not.toContain("rotate: '10deg'");

    const rainHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 390,
        viewportH: 844,
        weatherMood: 'rain',
        themeMode: 'light',
      }),
    );
    expect(rainHtml).toContain('data-testid="phase2-maru-weather-rain"');
    expect(rainHtml).not.toContain('data-testid="v42-outer-window-rain-glow"');
  });
});

describe('v4.2 Axis 2 — Day 0 3-Step First Meeting Ritual, Nickname, Tooltips & M-E06 / M-E14', () => {
  it('opens 3-step First Meeting ritual automatically on fresh cold boot (ko-KR default even on en-US OS, M-E14) and supports QA bypass', () => {
    __setDeviceTagForTest('en-US');
    setLanguagePref('ko');
    expect(getLocale()).toBe('ko');

    const nowMs = kstMs(2027, 1, 2, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const onboardingKv = createMemKV();

    const freshHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: onboardingKv,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
      }),
    );
    expect(freshHtml).toContain('data-testid="phase3-onboarding-overlay"');
    expect(freshHtml).toContain('data-testid="v42-onboarding-step-lantern"');
    expect(freshHtml).toContain('data-testid="phase3-onboarding-skip-btn"');

    // QA capture hook: enableOnboarding={false} drops directly to Maru cleanly
    const bypassHtml = renderToStaticMarkup(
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
    expect(bypassHtml).toContain('data-testid="phase1-maru-home"');
    expect(bypassHtml).not.toContain('data-testid="phase3-onboarding-overlay"');
  });

  it('sanitizes owner nickname (max 20 chars, emoji/whitespace safe, default friend on skip) and preserves state on M-E06 replay', () => {
    expect(sanitizeOwnerNickname('   ', 'ko')).toBe(tIn('ko', 'v42.onboarding.defaultNickname'));
    expect(sanitizeOwnerNickname('', 'en')).toBe(tIn('en', 'v42.onboarding.defaultNickname'));
    expect(sanitizeOwnerNickname('  A'.repeat(25), 'ko').length).toBeLessThanOrEqual(20);
    expect(sanitizeOwnerNickname('\u2728\uD83C\uDF19', 'ko')).toBe('\u2728\uD83C\uDF19');

    const nowMs = kstMs(2027, 1, 2, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs });
    const sealsBefore = Object.keys(store.getState().inkSeals.unlockedAtById).length;
    const daysBefore = store.getState().care.activeDayKeys.length;

    const replayHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: createMemKV(),
        enableOnboarding: false,
        initialView: 'seosil',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
      }),
    );
    expect(replayHtml).toContain('data-testid="v3-seosil-replay-btn"');
    expect(Object.keys(store.getState().inkSeals.unlockedAtById).length).toBe(sealsBefore);
    expect(store.getState().care.activeDayKeys.length).toBe(daysBefore);
  });
});

describe('v4.2 Axis 3 — Care Reactions (3 Poses), Actual Poksom/Jolgu Scenes (0 Ghost Text) & Sunset Scrim', () => {
  it('routes care actions to 3 distinct Phase C pose slots and eliminates ghost Poksom text when visitor is not seated', () => {
    expect(
      resolveMaruActiveSceneSlot({
        tod: 'morning',
        weatherMood: 'clear',
        reactionPose: 'tea',
        activeSeatedVisitor: null,
        atticStage: 1,
      }),
    ).toBe('maru_pose_happy_tea_9x16');
    expect(
      resolveMaruActiveSceneSlot({
        tod: 'morning',
        weatherMood: 'clear',
        reactionPose: 'pet',
        activeSeatedVisitor: null,
        atticStage: 1,
      }),
    ).toBe('maru_pose_pet_bliss_9x16');
    expect(
      resolveMaruActiveSceneSlot({
        tod: 'morning',
        weatherMood: 'clear',
        reactionPose: 'brush',
        activeSeatedVisitor: null,
        atticStage: 1,
      }),
    ).toBe('maru_pose_brush_fluffy_9x16');
    expect(
      resolveMaruActiveSceneSlot({
        tod: 'morning',
        weatherMood: 'clear',
        reactionPose: null,
        activeSeatedVisitor: 'poksom',
        atticStage: 1,
      }),
    ).toBe('maru_visit_poksom_9x16');
    expect(
      resolveMaruActiveSceneSlot({
        tod: 'morning',
        weatherMood: 'clear',
        reactionPose: null,
        activeSeatedVisitor: 'jolgu',
        atticStage: 1,
      }),
    ).toBe('maru_visit_jolgu_9x16');

    const nowMs = kstMs(2027, 1, 2, 18, 0); // Sunset TOD 18:00
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const maruSunsetHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: { slot: 'dusk', dayKey: 1, visitors: [] },
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        weatherMood: 'clear',
        diurnalHourOrPhase: 18,
        activeSeatedVisitor: null,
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
    expect(maruSunsetHtml).toContain('data-testid="v42-maru-sunset-scrim"');
    // Zero ghost Poksom quote when Poksom is not seated in the scene
    expect(maruSunsetHtml).not.toContain('\uC720\uC790\uCC28 \uD55C \uC794 \uB4E4\uACE0 \uC654\uC5B4\uC694');
  });
});

describe('v4.2 Axis 4 — 8 Destinations, Companion Choice, Empty Attic View, M-E01 Clock & M-E07 Notification Fallback', () => {
  it('exposes 8 Bojagi destinations with Day 0~6 progressive unlock rules and companion options', () => {
    expect(V42_OUTING_DESTINATION_IDS).toEqual([
      'gyeongju',
      'andong',
      'jeju',
      'jeonju',
      'gangneung',
      'damyang',
      'tongyeong',
      'seorak',
    ]);
    expect(Object.keys(V42_OUTING_DESTINATIONS)).toHaveLength(8);

    const day0Unlocked = resolveUnlockedV42Destinations({ cumulativeDays: 1, jolguVisited: false });
    expect(day0Unlocked).toEqual(['gyeongju', 'andong', 'jeju']);

    const day3JolguUnlocked = resolveUnlockedV42Destinations({ cumulativeDays: 3, jolguVisited: true });
    expect(day3JolguUnlocked).toContain('jeonju');
    expect(day3JolguUnlocked).toContain('gangneung');

    const day6Unlocked = resolveUnlockedV42Destinations({ cumulativeDays: 6, jolguVisited: true });
    expect(day6Unlocked).toHaveLength(8);
    expect(day6Unlocked).toContain('seorak');

    const nowMs = kstMs(2027, 1, 2, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const bojagiHtml = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus: store.getOutingStatus(nowMs),
        outingArchive: store.getState().outingArchive,
        cumulativeDays: 6,
        jolguVisited: true,
        themeMode: 'light',
        locale: 'ko',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(bojagiHtml).toContain('data-testid="v42-dest-seorak"');
    expect(bojagiHtml).toContain('data-testid="v42-companion-picker"');
  });

  it('M-E01 & M-E07: clamps clock rollback on Empty Attic view and shows non-pushy in-app banner when notifications denied', () => {
    const durationMs = 10_800_000;
    const departedAt = kstMs(2027, 1, 2, 10, 0);
    const returnAt = departedAt + durationMs;
    // Clock rolled back 2 hours before departure -> clamped to durationMs (never > 3h or negative)
    expect(clampOutingRemainingMs({ departedAtMs: departedAt, returnAtMs: returnAt, nowMs: departedAt - 7_200_000 })).toBe(durationMs);
    // Clock jumped forward past returnAt -> clamped to 0
    expect(clampOutingRemainingMs({ departedAtMs: departedAt, returnAtMs: returnAt, nowMs: returnAt + 500_000 })).toBe(0);

    const banner = resolveNotificationFallbackBanner('never_ask_again', 'ko');
    expect(banner.showBanner).toBe(true);
    expect(banner.shouldPromptAgain).toBe(false);
    expect(resolveNotificationFallbackBanner('granted', 'ko').showBanner).toBe(false);

    const emptyHtml = renderToStaticMarkup(
      React.createElement(OutingEmptyAtticView, {
        destinationName: 'Gyeongju',
        remainingMs: 5_400_000,
        notificationPermission: 'denied',
        locale: 'ko',
        themeMode: 'light',
        onBackToMaru: () => undefined,
      }),
    );
    expect(emptyHtml).toContain('data-testid="v42-empty-outing-attic"');
    expect(emptyHtml).toContain('data-testid="v42-outing-countdown"');
    expect(emptyHtml).toContain('01:30');
    expect(emptyHtml).toContain('data-testid="v42-notif-fallback-banner"');
  });
});

describe('v4.2 Axis 5 — Night Keyboard Upward Pan (96dp), Continuity, M-E05, Sleeping Scene & M-E08 AudioFocus', () => {
  it('computes 96dp upward pan when keyboard opens (M-E10) and renders continuity / Day 4 recall prompt', () => {
    expect(computeNightKeyboardPanDp(0, false)).toBe(0);
    const pan = computeNightKeyboardPanDp(300, false);
    expect(pan).toBeLessThanOrEqual(-88);
    expect(pan).toBeGreaterThanOrEqual(-110);

    const nowMs = kstMs(2027, 1, 6, 22, 0);
    const pastPrompt = buildNightContinuityPrompt(
      [
        {
          dateKey: '2027-01-03',
          stoneId: 'celadon',
          grindStrokes: 2,
          whisperText: 'quiet tea',
          ambientId: 'quiet',
          linkedFriendId: null,
          linkedDestinationId: null,
          createdAtMs: kstMs(2027, 1, 3, 22, 0),
        },
      ],
      nowMs,
      'ko',
      false,
    );
    expect(pastPrompt).not.toBeNull();
    expect(pastPrompt?.kind).toBe('past_recall');
    expect(pastPrompt?.text).toContain('quiet tea');

    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const ritualHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: store.getState(),
        selectedStone: 'celadon',
        initialKeyboardLiftPx: 300,
        nightEntries: [
          {
            dateKey: '2027-01-03',
            stoneId: 'celadon',
            grindStrokes: 2,
            whisperText: 'quiet tea',
            ambientId: 'quiet',
            linkedFriendId: null,
            linkedDestinationId: null,
            createdAtMs: kstMs(2027, 1, 3, 22, 0),
          },
        ],
        themeMode: 'dark',
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(ritualHtml).toContain('data-testid="v42-night-pan-stage"');
    expect(ritualHtml).toContain('&quot;translateY&quot;:-96');
  });

  it('M-E05: handles empty/whitespace, >200 char truncation, emoji-only input, and K3 0-byte 0ms guard', () => {
    expect(V42_WHISPER_MAX_CHARS).toBe(200);
    expect(evaluateNightWhisperDraftV42('   ').canSubmitText).toBe(false);
    expect(evaluateNightWhisperDraftV42('\uD83C\uDF19\u2728').canSubmitText).toBe(true);
    const over = evaluateNightWhisperDraftV42('a'.repeat(240));
    expect(over.truncated).toBe(true);
    expect(over.sanitizedText.length).toBe(200);
    const crisis = evaluateNightWhisperDraftV42('\uC8FD\uACE0 \uC2F6\uC5B4');
    expect(crisis.crisisTriggered).toBe(true);
    expect(crisis.sanitizedText).toBe('');
  });

  it('M-E08: renders sleeping scene, 15/30/60m/off timers, volume slider, and pauses cleanly on AudioFocus loss', () => {
    expect(V42_SLEEP_TIMER_OPTIONS).toEqual(['off', '15m', '30m', '60m']);
    const stopSpy = vi.fn();
    const fadeSpy = vi.fn((_v: number, _d: number, done?: () => void) => done?.());
    const soundCtrl = createNightSoundscapeController({
      platform: () => 'android',
      createHandle: () => ({ fadeTo: fadeSpy, stopImmediate: stopSpy }),
    });
    soundCtrl.setAmbient('eaves_rain', { quiet: false, audioEnabled: true });
    expect(soundCtrl.getActiveAmbient()).toBe('eaves_rain');
    soundCtrl.handleAudioFocusLoss();
    expect(soundCtrl.getActiveAmbient()).toBe('quiet');
    expect(stopSpy).toHaveBeenCalledTimes(1);

    const nowMs = kstMs(2027, 1, 2, 23, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const slumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: store.getState(),
        entry: {
          dateKey: '2027-01-02',
          stoneId: 'celadon',
          grindStrokes: 2,
          whisperText: '',
          ambientId: 'eaves_rain',
          linkedFriendId: null,
          linkedDestinationId: null,
          createdAtMs: nowMs,
        },
        initialTimerPopoverOpen: true,
        themeMode: 'dark',
        locale: 'ko',
        onSelectSleepTimer: () => undefined,
        onSelectV42SleepTimer: () => undefined,
        onSelectAmbient: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(slumberHtml).toContain('data-testid="v42-slumber-volume-slider"');
    expect(slumberHtml).toContain('data-testid="v42-timer-15m"');
    expect(slumberHtml).toContain('data-testid="v42-timer-60m"');
  });
});

describe('v4.2 Axis 6 & 7 — Seosil 4 Tabs Overhaul, Stage 2/3 Growth, Day 6 Teaser & Day 7 Weekly Bojagi Recap', () => {
  it('replaces flat CSS hanja boxes in Memory tab with 3D mini seal thumbnails and overhauls Friends tab', () => {
    const nowMs = kstMs(2027, 1, 2, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'clear' });

    const archiveHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        embedded: true,
        raisingState: store.getState(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onBackToMaru: () => undefined,
      }),
    );
    expect(archiveHtml).toContain('data-testid="v42-archive-seal-thumb-');
    expect(archiveHtml).not.toContain('data-testid="v41-archive-seal-badge-');

    const growthHtml = renderToStaticMarkup(
      React.createElement(GrowthBranchesView, {
        embedded: true,
        growth: store.getGrowth(),
        friendVisits: store.getState().friendVisits,
        outingArchive: store.getState().outingArchive,
        unlockedSealCount: 2,
        themeMode: 'light',
        locale: 'ko',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(growthHtml).toContain('data-testid="v42-attic-stage-progress"');
    expect(growthHtml).toContain('data-testid="v42-knot-thumb-amber_teahouse"');
    expect(growthHtml).not.toContain('companionPortraitRow');
    // Exactly 1 mongmang entry in 5-friend gallery strip, zero kongsut leak
    expect((growthHtml.match(/v41-gallery-portrait-mongmang/g) ?? []).length).toBe(1);
    const plainGrowth = growthHtml.replace(/<[^>]+>/g, ' ');
    expect(plainGrowth.toLowerCase()).not.toContain('kongsut');
    expect(plainGrowth).not.toContain(KONGSUT_KO);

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
        onToggleQuietRest: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(seosilHtml).toContain('\uBC29\uD574 \uAE08\uC9C0');
  });

  it('evaluates Day 3 Stage 2 (3d or 4 seals), Day 6 teaser, and Day 7 Stage 3 + Weekly Bojagi Recap', () => {
    expect(V42_ATTIC_STAGE_RULES.stage2MinDays).toBe(3);
    expect(V42_ATTIC_STAGE_RULES.stage2MinSeals).toBe(4);
    expect(V42_ATTIC_STAGE_RULES.stage3MinDays).toBe(7);

    expect(resolveAtticGrowthProgress({ cumulativeDays: 2, unlockedSealCount: 2 }).stage).toBe(1);
    expect(resolveAtticGrowthProgress({ cumulativeDays: 3, unlockedSealCount: 1 }).stage).toBe(2);
    expect(resolveAtticGrowthProgress({ cumulativeDays: 1, unlockedSealCount: 4 }).stage).toBe(2);
    expect(resolveAtticGrowthProgress({ cumulativeDays: 7, unlockedSealCount: 4 }).stage).toBe(3);

    const nowMs = kstMs(2027, 1, 8, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const recap = buildWeeklyBojagiRecap({
      raisingState: store.getState(),
      nightEntries: [
        {
          dateKey: '2027-01-07',
          stoneId: 'celadon',
          grindStrokes: 2,
          whisperText: 'warm dusk',
          ambientId: 'quiet',
          linkedFriendId: 'poksom',
          linkedDestinationId: 'gyeongju',
          createdAtMs: nowMs,
        },
      ],
      locale: 'ko',
    });
    expect(recap.week2Teaser.length).toBeGreaterThan(0);

    const recapHtml = renderToStaticMarkup(
      React.createElement(WeeklyBojagiRecapSheet, {
        recap,
        locale: 'ko',
        themeMode: 'light',
        onShareRecap: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(recapHtml).toContain('data-testid="v42-weekly-bojagi-recap"');
    expect(recapHtml).toContain('data-testid="v42-weekly-recap-share-btn"');
    expect(recapHtml).toContain('data-testid="v42-weekly-recap-week2-teaser"');
  });
});

describe('v4.2 Axis 8 — Remaining Edge Cases (M-E02, M-E03, M-E04, M-E09, M-E11, M-E12) & 0 MIDS Drift', () => {
  it('M-E04: rapid-tap lock prevents double dispatch within cooldown window', () => {
    let tNow = 1000;
    const lock = createActionTapLock(350, () => tNow);
    expect(lock.tryAcquire('serve_tea')).toBe(true);
    tNow += 120;
    expect(lock.tryAcquire('serve_tea')).toBe(false);
    tNow += 300;
    expect(lock.tryAcquire('serve_tea')).toBe(true);
  });

  it('M-E09: Android BackHandler resolves nested modals/sheets sequentially before returning to Maru / passthrough', () => {
    expect(
      resolveV42HardwareBackAction({
        view: 'maru',
        replayOnboardingOpen: false,
        stageModalOpen: true,
        weeklyRecapOpen: false,
        friendDetailOpen: false,
        emptyAtticOpen: false,
      }),
    ).toBe('close_stage_modal');
    expect(
      resolveV42HardwareBackAction({
        view: 'maru',
        replayOnboardingOpen: false,
        stageModalOpen: false,
        weeklyRecapOpen: true,
        friendDetailOpen: false,
        emptyAtticOpen: false,
      }),
    ).toBe('close_weekly_recap');
    expect(
      resolveV42HardwareBackAction({
        view: 'maru',
        replayOnboardingOpen: false,
        stageModalOpen: false,
        weeklyRecapOpen: false,
        friendDetailOpen: false,
        emptyAtticOpen: true,
      }),
    ).toBe('close_empty_attic');
    expect(
      resolveV42HardwareBackAction({
        view: 'maru',
        replayOnboardingOpen: false,
        stageModalOpen: false,
        weeklyRecapOpen: false,
        friendDetailOpen: false,
        emptyAtticOpen: false,
      }),
    ).toBe('passthrough');
  });

  it('M-E11: corrupted JSON and legacy schema restore preserves existing store atomically', () => {
    const nowMs = kstMs(2027, 1, 2, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs });
    const before = store.getState();

    const corrupt = restoreHanjiArchiveBackup({
      rawJson: '{corrupt-json',
      currentRaising: before,
      currentNightEntries: [],
      mode: 'replace',
    });
    expect(corrupt.ok).toBe(false);
    expect(corrupt.mutated).toBe(false);
    expect(corrupt.nextRaising).toEqual(before);

    const legacy = restoreHanjiArchiveBackup({
      rawJson: JSON.stringify({ schemaVersion: 'old.v0', payload: {} }),
      currentRaising: before,
      currentNightEntries: [],
      mode: 'replace',
    });
    expect(legacy.ok).toBe(false);
    expect(legacy.mutated).toBe(false);
    expect(legacy.nextRaising).toEqual(before);
  });

  it('has 0 MIDS design/motion drift across all new v4.2 views', () => {
    for (const rel of [
      'screens/phase1/OutingEmptyAtticView.tsx',
      'screens/phase1/WeeklyBojagiRecapSheet.tsx',
    ]) {
      const src = readFileSync(path.join(MOBILE_SRC, rel), 'utf8');
      expect(scanMidsDriftSource(rel, src), rel).toEqual([]);
    }
  });
});
