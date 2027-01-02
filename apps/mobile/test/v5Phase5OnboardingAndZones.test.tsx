import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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
    playFoley: vi.fn(async () => true),
    stopFoley: vi.fn(() => true),
    startAmbientStem: vi.fn(async () => true),
    stopAmbientStem: vi.fn(() => true),
    stopAllAmbientStems: vi.fn(() => 0),
  };
});

vi.mock('../src/ui/motion/reanimatedSafe', () => ({
  REANIMATED_RUNTIME_AVAILABLE: true,
  ReanimatedView: ({ children, testID, style }: Record<string, unknown>) =>
    React.createElement(
      'div',
      {
        'data-reanimated': 'view',
        'data-testid': testID as string | undefined,
        style: Array.isArray(style)
          ? Object.assign({}, ...style.filter(Boolean))
          : (style as React.CSSProperties),
      },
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
  getSkiaRuntime: () => ({
    Canvas: ({ children, pointerEvents }: Record<string, unknown>) =>
      React.createElement(
        'div',
        { 'data-skia': 'canvas', 'data-pointer-events': String(pointerEvents ?? '') },
        children as React.ReactNode,
      ),
    Group: ({ children, clip }: Record<string, unknown>) =>
      React.createElement(
        'div',
        { 'data-skia': 'group', 'data-clipped': clip ? 'true' : 'false' },
        children as React.ReactNode,
      ),
    Rect: ({ children }: Record<string, unknown>) =>
      React.createElement('div', { 'data-skia': 'rect' }, children as React.ReactNode),
    LinearGradient: ({ colors }: Record<string, unknown>) =>
      React.createElement('div', {
        'data-skia': 'gradient',
        'data-colors': JSON.stringify(colors ?? []),
      }),
    RadialGradient: ({ c, r, colors }: Record<string, unknown>) =>
      React.createElement('div', {
        'data-skia': 'radial-gradient',
        'data-center': JSON.stringify(c),
        'data-radius': String(r),
        'data-colors': JSON.stringify(colors),
      }),
    Path: ({ path, style, color }: Record<string, unknown>) =>
      React.createElement('div', {
        'data-skia': 'path',
        'data-path': String(path),
        'data-style': String(style ?? ''),
        'data-color': String(color ?? ''),
      }),
    vec: (x: number, y: number) => ({ x, y }),
    rect: (x: number, y: number, width: number, height: number) => ({ x, y, width, height }),
  }),
}));

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 32, left: 0, right: 0 }),
}));

const capturedPressHandlers = new Map<string, () => void>();

vi.mock('react-native', () => {
  const mk =
    (tag: string) =>
    ({ children, testID, style, value, onPress, ...rest }: Record<string, unknown>) => {
      if (typeof testID === 'string' && typeof onPress === 'function') {
        capturedPressHandlers.set(testID, onPress as () => void);
      }
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-value': typeof value === 'string' ? value : undefined,
          'data-a11y-label': rest.accessibilityLabel as string | undefined,
          style: Array.isArray(style)
            ? Object.assign({}, ...style.filter(Boolean))
            : (style as React.CSSProperties),
        },
        children as React.ReactNode,
      );
    };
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

import type { KeyValueStore } from '../src/raising';
import { V5_ONBOARDING_COPY } from '../src/i18n/v5Phase5Copy';
import { getEntitlementState } from '../src/v5/entitlements';
import { containsObscureHanja } from '../src/v5/lexicon';
import { HanokEstateScreen } from '../src/v5/HanokEstateScreen';
import { HanokPassPreviewSheet } from '../src/v5/monetization/HanokPassPreviewSheet';
import { AudioMixerSheet } from '../src/v5/components/AudioMixerSheet';
import {
  HoneySirutteokAction,
  KITCHEN_BAKING_STAGES,
  resolveKitchenBakingStage,
} from '../src/v5/components/HoneySirutteokAction';
import { SARANG_ALL_PRESET_MINUTES, SarangStudyDesk } from '../src/v5/components/SarangStudyDesk';
import {
  SkiaWeatherLayer,
  computeSkiaWeatherRenderPlan,
} from '../src/v5/components/SkiaWeatherLayer';
import { computeLanternRadialGlowSpec } from '../src/v5/components/TactileJuiceLayer';
import {
  DEFAULT_COMPANION_NICKNAME,
  FIRST_TOUCH_COMPLETED_KEY,
  FirstTouchOnboarding,
  advanceFirstTouchStep,
  isFirstTouchCompletedAsync,
  isFirstTouchCompletedSync,
  loadCompanionNicknameSync,
  markFirstTouchCompleted,
  resetFirstTouchMemoryCache,
  sanitizeCompanionNickname,
  saveCompanionNickname,
} from '../src/v5/onboarding/FirstTouchOnboarding';
import {
  LP_SPIN_PERIOD_MS,
  SarangGramophonePlayer,
  getNextPlayableTrackId,
  resolveDotolryeongSarangReaction,
} from '../src/v5/zones/SarangGramophonePlayer';
import {
  YardAtmosphereCard,
  resolveJolguYardReaction,
} from '../src/v5/zones/YardAtmosphereCard';
import {
  JANGDOK_CROCK_IDS,
  JangdokFermentationCard,
  advanceJangdokByTime,
  createInitialJangdokState,
  jangdokStageFromProgress,
  tapJangdokCrock,
} from '../src/v5/zones/JangdokFermentationCard';
import {
  AtticSealAlbumModal,
  V5_ALL_18_MEMORY_SEALS,
  recordStampedSealId,
} from '../src/v5/zones/AtticSealAlbumModal';
import { GateMailboxModal } from '../src/v5/zones/GateMailboxModal';
import { migrateV42ToV5 } from '../src/v5/migration';

function createMemoryKv(): KeyValueStore {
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

describe('v5.0 Phase 5 Session 1 — First 60s Zero-Explanation Onboarding & 7-Zone Rich Interactions', () => {
  beforeEach(() => {
    resetFirstTouchMemoryCache();
  });

  it('A: renders translucent cold-boot FirstTouchOnboarding over live Daecheongmaru & Mongmangi, persists v5_first_touch_completed_v1, and skips on revisit', async () => {
    const kv = createMemoryKv();

    // Step progression & nickname sanitization
    expect(advanceFirstTouchStep('door')).toBe('pet');
    expect(advanceFirstTouchStep('pet')).toBe('name');
    expect(advanceFirstTouchStep('name')).toBe('done');
    expect(DEFAULT_COMPANION_NICKNAME).toBe('몽망이');
    expect(sanitizeCompanionNickname('   ')).toBe('몽망이');
    expect(sanitizeCompanionNickname('  보리  ')).toBe('보리');
    expect(sanitizeCompanionNickname('아주긴한옥친구별명테스트입니다')).toHaveLength(12);

    // Cold boot: HanokEstateScreen keeps live Daecheongmaru + Mongmangi + Skia floor lantern visible under translucent onboarding
    const coldBootHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'maru',
        storage: kv,
        entitlements: getEntitlementState({ hanokKey: false }),
      }),
    );
    expect(coldBootHtml).toContain('data-testid="hanok-zone-mounted-maru"');
    expect(coldBootHtml).toContain('data-testid="diorama-character-mongmang"');
    expect(coldBootHtml).toContain('data-testid="hanji-lantern-glow-maru"');
    expect(coldBootHtml).toContain('data-testid="first-touch-onboarding-overlay"');
    expect(coldBootHtml).toContain('data-testid="first-touch-door-left"');
    expect(coldBootHtml).toContain('data-testid="first-touch-door-right"');

    // Beat 2: First pet touch zone with squash halo
    const petStepHtml = renderToStaticMarkup(
      React.createElement(FirstTouchOnboarding, {
        storage: kv,
        initialStep: 'pet',
        onComplete: () => undefined,
      }),
    );
    expect(petStepHtml).toContain('data-testid="first-touch-pet-target"');
    expect(petStepHtml).toContain('data-testid="first-touch-pet-halo"');

    // Beat 3: Nickname prefilled with '몽망이' and 1-tap '이대로 시작하기'
    const nameStepHtml = renderToStaticMarkup(
      React.createElement(FirstTouchOnboarding, {
        storage: kv,
        initialStep: 'name',
        onComplete: () => undefined,
      }),
    );
    expect(nameStepHtml).toContain('data-testid="first-touch-nickname-input"');
    expect(nameStepHtml).toContain('data-value="몽망이"');
    expect(nameStepHtml).toContain(V5_ONBOARDING_COPY.startCta);

    // Sync KeyValueStore persistence: completion flag + custom nickname
    expect(isFirstTouchCompletedSync(kv)).toBe(false);
    saveCompanionNickname(kv, '단감이');
    markFirstTouchCompleted(kv);
    expect(kv.getString(FIRST_TOUCH_COMPLETED_KEY)).toBe('1');
    expect(isFirstTouchCompletedSync(kv)).toBe(true);
    expect(loadCompanionNicknameSync(kv)).toBe('단감이');

    // Returning user: onboarding completely unmounted & custom nickname shown on Mongmangi nametag
    const revisitHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'maru',
        storage: kv,
        entitlements: getEntitlementState({ hanokKey: false }),
      }),
    );
    expect(revisitHtml).not.toContain('data-testid="first-touch-onboarding-overlay"');
    expect(revisitHtml).toContain('단감이');

    // AsyncStorage adapter compatibility
    resetFirstTouchMemoryCache();
    const asyncMap = new Map<string, string>();
    const asyncAdapter = {
      getItem: async (k: string) => asyncMap.get(k) ?? null,
      setItem: async (k: string, v: string) => {
        asyncMap.set(k, v);
      },
    };
    expect(await isFirstTouchCompletedAsync(asyncAdapter)).toBe(false);
    markFirstTouchCompleted(asyncAdapter);
    expect(await isFirstTouchCompletedAsync(asyncAdapter)).toBe(true);
  });

  it('B1 (Sarangbang): supports 15/25/45/50m focus presets, 6-track spinning LP vinyl disc, Dotolryeong reactions, and Session 2 monetization slot', () => {
    expect(SARANG_ALL_PRESET_MINUTES).toEqual([15, 25, 45, 50]);
    expect(LP_SPIN_PERIOD_MS).toBeGreaterThan(2000);

    const freeEnt = getEntitlementState({ seasonPassActive: false });
    const passEnt = getEntitlementState({ seasonPassActive: true });

    // Free user cycles across 3 bundled tracks; Season Pass cycles across all 6 tracks
    expect(getNextPlayableTrackId('bgm_03_sarangbang_focus', freeEnt, 1)).toBe(
      'bgm_01_daecheong_morning',
    );
    expect(getNextPlayableTrackId('bgm_03_sarangbang_focus', passEnt, 1)).toBe(
      'bgm_04_agungi_winter_hearth',
    );

    const playingReaction = resolveDotolryeongSarangReaction({
      activeTrackId: 'bgm_02_eaves_rain_tea',
    });
    expect(playingReaction.expressionKo).toContain('끄덕');
    expect(playingReaction.lineKo).toContain('도톨령');

    const focusDoneReaction = resolveDotolryeongSarangReaction({
      activeTrackId: null,
      focusCompleted: true,
    });
    expect(focusDoneReaction.lineKo).toContain('도톨령');

    const sarangHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'sarang',
        entitlements: passEnt,
        enableFirstTouchOnboarding: false,
        onOpenMonetizationPreview: () => undefined,
      }),
    );
    expect(sarangHtml).toContain('data-testid="sarang-study-desk"');
    expect(sarangHtml).toContain('45분');
    expect(sarangHtml).toContain('data-testid="sarang-gramophone-player"');
    expect(sarangHtml).toContain('data-testid="sarang-lp-disc"');
    expect(sarangHtml).toContain('data-testid="sarang-lp-track-6"');
    expect(sarangHtml).toContain('data-testid="sarang-dotolryeong-reaction"');

    // AudioMixerSheet also renders spinning LP disc and accepts Session 2 slot prop cleanly
    const mixerHtml = renderToStaticMarkup(
      React.createElement(AudioMixerSheet, {
        entitlements: freeEnt,
        selectedTrackId: 'bgm_01_daecheong_morning',
        onOpenMonetizationPreview: () => undefined,
      }),
    );
    expect(mixerHtml).toContain('data-testid="audio-mixer-lp-disc"');

    // Direct SarangStudyDesk renders 45m preset
    const deskHtml = renderToStaticMarkup(
      React.createElement(SarangStudyDesk, {
        trip: migrateV42ToV5(null).trip,
        onCompleteSession: () => undefined,
      }),
    );
    expect(deskHtml).toContain('data-testid="sarang-preset-45"');

    // Direct SarangGramophonePlayer playing state shows active badge
    const lpHtml = renderToStaticMarkup(
      React.createElement(SarangGramophonePlayer, {
        entitlements: passEnt,
        activeTrackId: 'bgm_06_moonlight_feast',
        onSelectTrack: () => undefined,
      }),
    );
    expect(lpHtml).toContain('돌아가는 중');
  });

  it('B2 (Kitchen): renders 3-stage honey sirutteok baking (knead -> bake -> glaze), honey glow, and Poksom exclamation reactions', () => {
    expect(KITCHEN_BAKING_STAGES).toEqual(['knead', 'bake', 'glaze']);
    expect(resolveKitchenBakingStage(0)).toBe('knead');
    expect(resolveKitchenBakingStage(1)).toBe('bake');
    expect(resolveKitchenBakingStage(2)).toBe('glaze');
    expect(resolveKitchenBakingStage('done')).toBe('glaze');

    const kitchenHtml = renderToStaticMarkup(
      React.createElement(HoneySirutteokAction, {
        mode: 'kitchen_hearth',
        initialBeat: 1,
      }),
    );
    expect(kitchenHtml).toContain('data-testid="kitchen-hearth-action"');
    expect(kitchenHtml).toContain('data-testid="kitchen-baking-stages"');
    expect(kitchenHtml).toContain('data-testid="kitchen-baking-stage-knead"');
    expect(kitchenHtml).toContain('data-testid="kitchen-baking-stage-bake"');
    expect(kitchenHtml).toContain('data-testid="kitchen-baking-stage-glaze"');
    expect(kitchenHtml).toContain('data-testid="kitchen-honey-glaze-glow"');
    expect(kitchenHtml).toContain('data-testid="kitchen-poksom-reaction"');
    expect(kitchenHtml).toContain('폭솜');
  });

  it('B3 (Yard): integrates sunset Skia glow, Open-Meteo real weather atmosphere card, wind chime trigger, and Jolgu reactions', () => {
    const sunsetPlan = computeSkiaWeatherRenderPlan({
      weather: 'clear',
      isIndoor: false,
      timeOfDay: 'sunset',
      lowTierGpu: false,
      viewportWidth: 412,
      viewportHeight: 915,
    });
    expect(sunsetPlan.renderSunsetGlow).toBe(true);

    const lowGpuSunset = computeSkiaWeatherRenderPlan({
      weather: 'clear',
      isIndoor: false,
      timeOfDay: 'sunset',
      lowTierGpu: true,
      viewportWidth: 412,
      viewportHeight: 915,
    });
    expect(lowGpuSunset.renderSunsetGlow).toBe(false);

    const sunsetLayerHtml = renderToStaticMarkup(
      React.createElement(SkiaWeatherLayer, {
        weather: 'snow',
        isIndoor: false,
        timeOfDay: 'sunset',
        viewportWidth: 412,
        viewportHeight: 915,
      }),
    );
    expect(sunsetLayerHtml).toContain('rgba(244, 154, 92, 0.24)');

    expect(
      resolveJolguYardReaction({ weather: 'clear', timeOfDay: 'sunset' }),
    ).toContain('노을빛');
    expect(
      resolveJolguYardReaction({ weather: 'rain', timeOfDay: 'day', chimeJustRung: true }),
    ).toContain('풍경');

    const yardCardHtml = renderToStaticMarkup(
      React.createElement(YardAtmosphereCard, {
        displayWeather: 'rain',
        isManualPreview: false,
        timeOfDay: 'sunset',
      }),
    );
    expect(yardCardHtml).toContain('data-testid="yard-atmosphere-card"');
    expect(yardCardHtml).toContain('data-testid="yard-chime-trigger-btn"');
    expect(yardCardHtml).toContain('data-testid="yard-jolgu-reaction"');
    expect(yardCardHtml).toContain('졸구');

    const yardScreenHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'yard',
        initialWeather: 'rain',
        initialTimeOfDay: 'sunset',
        entitlements: getEntitlementState({ hanokKey: true }),
        enableFirstTouchOnboarding: false,
      }),
    );
    expect(yardScreenHtml).toContain('data-testid="yard-atmosphere-card"');
    expect(yardScreenHtml).toContain('data-testid="yard-brass-wind-chime"');
    expect(yardScreenHtml).toContain('data-testid="persimmon-rack"');
  });

  it('B4 (Jangdokdae): provides 0-punishment time & tap fermentation across 3 crocks with Ppogwin reactions', () => {
    expect(JANGDOK_CROCK_IDS).toEqual(['yuja_tea', 'plum_syrup', 'doenjang']);
    expect(jangdokStageFromProgress(10)).toBe(1);
    expect(jangdokStageFromProgress(40)).toBe(2);
    expect(jangdokStageFromProgress(75)).toBe(3);
    expect(jangdokStageFromProgress(100)).toBe(4);

    let st = createInitialJangdokState(1_700_000_000_000);
    const before = st.crocks.yuja_tea.progress;
    st = advanceJangdokByTime(st, 6, 1_700_021_600_000);
    expect(st.crocks.yuja_tea.progress).toBeGreaterThan(before);

    // Negative/zero elapsed hours NEVER reduce progress (0-punishment)
    const afterNeg = advanceJangdokByTime(st, -10);
    expect(afterNeg.crocks.yuja_tea.progress).toBe(st.crocks.yuja_tea.progress);

    // Tapping crock smoothly adds warmth up to 100%
    const tapped = tapJangdokCrock(st, 'yuja_tea');
    expect(tapped.crocks.yuja_tea.progress).toBeGreaterThan(st.crocks.yuja_tea.progress);
    expect(tapped.crocks.yuja_tea.tapCount).toBe(1);

    const jarsHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'jars',
        entitlements: getEntitlementState({ hanokKey: true }),
        enableFirstTouchOnboarding: false,
      }),
    );
    expect(jarsHtml).toContain('data-testid="jangdok-fermentation-card"');
    expect(jarsHtml).toContain('data-testid="jangdok-tap-crock-btn"');
    expect(jarsHtml).toContain('data-testid="jangdok-ppogwin-reaction"');
    expect(jarsHtml).toContain('뽀귄');

    const cardHtml = renderToStaticMarkup(
      React.createElement(JangdokFermentationCard, {
        state: tapped,
        onChangeState: () => undefined,
      }),
    );
    expect(cardHtml).toContain('data-testid="jangdok-crock-yuja_tea"');
    expect(cardHtml).toContain('data-testid="jangdok-crock-plum_syrup"');
    expect(cardHtml).toContain('data-testid="jangdok-crock-doenjang"');
  });

  it('B5 & B6 & B7 (Attic 18-Seal Wax Stamp Modal, Gate Outing Mailbox, Maru Floor Lantern Lock)', () => {
    // 18 canon seals
    expect(V5_ALL_18_MEMORY_SEALS).toHaveLength(18);
    const stamped = recordStampedSealId([], 'seal_13_hotteok_steam');
    expect(stamped).toEqual(['seal_13_hotteok_steam']);
    // Idempotent duplicate guard
    expect(recordStampedSealId(stamped, 'seal_13_hotteok_steam')).toBe(stamped);

    const atticSealsHtml = renderToStaticMarkup(
      React.createElement(AtticSealAlbumModal, {
        stampedSealIds: stamped,
        initialTab: 'seals',
        onStampSeal: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(atticSealsHtml).toContain('data-testid="hanok-attic-modal"');
    expect(atticSealsHtml).toContain('data-testid="attic-wax-medallion"');
    expect(atticSealsHtml).toContain('data-testid="attic-wax-sheen"');
    expect(atticSealsHtml).toContain('data-testid="attic-wax-stamp-btn"');
    expect(atticSealsHtml).toContain('data-testid="attic-seal-slot-1"');
    expect(atticSealsHtml).toContain('data-testid="attic-seal-slot-18"');

    const atticPostcardsHtml = renderToStaticMarkup(
      React.createElement(AtticSealAlbumModal, {
        stampedSealIds: stamped,
        initialTab: 'postcards',
        onStampSeal: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(atticPostcardsHtml).toContain('data-testid="attic-postcards-list"');
    expect(atticPostcardsHtml).toContain('data-testid="attic-postcard-postcard_day10_ondol_hotteok"');
    expect(atticPostcardsHtml).toContain('data-testid="attic-postcard-postcard_day30_moonlight_banquet"');

    // Gate Outing Mailbox + Gate zone button
    const gateHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'gate',
        entitlements: getEntitlementState({ hanokKey: false }),
        enableFirstTouchOnboarding: false,
      }),
    );
    expect(gateHtml).toContain('data-testid="gate-mailbox-badge-btn"');
    expect(gateHtml).toContain('data-testid="gate-open-mailbox-btn"');

    const mailboxHtml = renderToStaticMarkup(
      React.createElement(GateMailboxModal, {
        trip: migrateV42ToV5(null).trip,
        onSendNewOuting: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(mailboxHtml).toContain('data-testid="hanok-gate-mailbox-modal"');
    expect(mailboxHtml).toContain('data-testid="gate-mailbox-active-postcard"');
    expect(mailboxHtml).toContain('data-testid="gate-mailbox-farewell-btn"');

    // Maru floor lantern anchor preserved (cx=0.91, cy=0.60) + attic chip exposed
    const lantern = computeLanternRadialGlowSpec('maru', 412, 915);
    expect(lantern?.cx).toBeCloseTo(412 * 0.91, 0);
    expect(lantern?.cy).toBeCloseTo(915 * 0.60, 0);
    const maruHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'maru',
        entitlements: getEntitlementState({ hanokKey: false }),
        enableFirstTouchOnboarding: false,
      }),
    );
    expect(maruHtml).toContain('data-testid="hanok-open-attic-btn"');
  });

  it('enforces Easy Korean (0 obscure Hanja, 0 exclamation marks) in v5Phase5Copy.ts and D-17 0-Hangul in src/v5/onboarding & src/v5/zones', async () => {
    const copyMod = await import('../src/i18n/v5Phase5Copy');
    const strings: string[] = [];
    const walkStrings = (val: unknown): void => {
      if (typeof val === 'string') strings.push(val);
      else if (val && typeof val === 'object') {
        for (const v of Object.values(val)) walkStrings(v);
      }
    };
    walkStrings(copyMod.V5_ONBOARDING_COPY);
    walkStrings(copyMod.V5_SARANG_LP_COPY);
    walkStrings(copyMod.V5_KITCHEN_BAKING_COPY);
    walkStrings(copyMod.V5_YARD_ATMOSPHERE_COPY);
    walkStrings(copyMod.V5_JANGDOK_COPY);
    walkStrings(copyMod.V5_ATTIC_SEAL_COPY);
    walkStrings(copyMod.V5_GATE_MAILBOX_COPY);

    expect(strings.length).toBeGreaterThan(40);
    for (const s of strings) {
      expect(containsObscureHanja(s), `Obscure Hanja in: ${s}`).toBe(false);
      expect(s, `Exclamation mark in: ${s}`).not.toMatch(/[!！]/);
    }

    // D-17: Zero hardcoded Hangul in executable code under src/v5/onboarding and src/v5/zones
    const dirs = [
      path.resolve(__dirname, '../src/v5/onboarding'),
      path.resolve(__dirname, '../src/v5/zones'),
    ];
    for (const dir of dirs) {
      for (const entry of readdirSync(dir)) {
        if (!entry.endsWith('.ts') && !entry.endsWith('.tsx')) continue;
        const raw = readFileSync(path.join(dir, entry), 'utf8');
        const stripped = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
        expect(/[가-힣]/.test(stripped), `Hardcoded Hangul in ${entry}`).toBe(false);
      }
    }
  });

  it('S1+S2 integration: connects HanokEstateScreen monetization triggers to HanokPassPreviewSheet, cleanly unmounts on close, and preserves forever-free zones', () => {
    const freeEnt = getEntitlementState({ hanokKey: false, seasonPassActive: false });
    const onOpenSpy = vi.fn();

    // 1) Sarangbang default state: sheet unmounted, forever-free focus timer & 3 free BGM tracks preserved
    capturedPressHandlers.clear();
    const sarangClosedHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'sarang',
        entitlements: freeEnt,
        enableFirstTouchOnboarding: false,
        onOpenMonetizationPreview: onOpenSpy,
      }),
    );
    expect(sarangClosedHtml).not.toContain('data-testid="hanok-pass-preview-sheet"');
    expect(sarangClosedHtml).toContain('data-testid="sarang-study-desk"');
    expect(sarangClosedHtml).toContain('data-testid="sarang-lp-track-1"');
    expect(sarangClosedHtml).toContain('data-testid="sarang-lp-track-2"');
    expect(sarangClosedHtml).toContain('data-testid="sarang-lp-track-3"');
    expect(sarangClosedHtml).toContain('data-testid="hanok-open-story-btn"');

    // Tapping locked track 4 on Sarangbang gramophone invokes wired monetization slot
    expect(capturedPressHandlers.has('sarang-lp-track-4')).toBe(true);
    capturedPressHandlers.get('sarang-lp-track-4')?.();
    expect(onOpenSpy).toHaveBeenCalledTimes(1);

    // 2) MiniFloorplan locked-zone Hanok Key preview also exposes the wired monetization trigger
    capturedPressHandlers.clear();
    const lockedPreviewHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'maru',
        initialPreviewLockedZone: 'yard',
        entitlements: freeEnt,
        enableFirstTouchOnboarding: false,
        onOpenMonetizationPreview: onOpenSpy,
      }),
    );
    expect(lockedPreviewHtml).toContain('data-testid="hanok-key-preview-open-monetization"');
    capturedPressHandlers.get('hanok-key-preview-open-monetization')?.();
    expect(onOpenSpy).toHaveBeenCalledTimes(2);

    // 3) Open HanokPassPreviewSheet inside HanokEstateScreen: restore, legal buttons, and forever-free promise visible; diorama bottom nav cleanly hidden
    capturedPressHandlers.clear();
    const openSheetHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'sarang',
        initialMonetizationPreviewOpen: true,
        entitlements: freeEnt,
        enableFirstTouchOnboarding: false,
      }),
    );
    expect(openSheetHtml).toContain('data-testid="hanok-pass-preview-sheet"');
    expect(openSheetHtml).toContain('data-testid="hanok-pass-restore-btn"');
    expect(openSheetHtml).toContain('구매 복원');
    expect(openSheetHtml).toContain('data-testid="hanok-pass-terms-btn"');
    expect(openSheetHtml).toContain('data-testid="hanok-pass-privacy-btn"');
    expect(openSheetHtml).toContain('data-testid="hanok-pass-free-forever"');
    expect(openSheetHtml).toContain('사랑방 집중 타이머');
    expect(openSheetHtml).toContain('무료 한옥 배경음악 3곡');
    expect(openSheetHtml).toContain('1막(Act I) 기본 체험');
    expect(openSheetHtml).toContain('data-testid="hanok-pass-close-btn"');
    expect(openSheetHtml).toContain('data-testid="hanok-pass-continue-free-btn"');
    expect(openSheetHtml).not.toContain('data-testid="hanok-step-west"');
    expect(capturedPressHandlers.has('hanok-pass-close-btn')).toBe(true);
    expect(capturedPressHandlers.has('hanok-pass-continue-free-btn')).toBe(true);

    // 4) Closing HanokPassPreviewSheet cleanly unmounts it (0 bytes rendered when visible=false)
    const unmountedSheetHtml = renderToStaticMarkup(
      React.createElement(HanokPassPreviewSheet, {
        visible: false,
        entitlements: freeEnt,
        onClose: () => undefined,
      }),
    );
    expect(unmountedSheetHtml).toBe('');
  });
});
