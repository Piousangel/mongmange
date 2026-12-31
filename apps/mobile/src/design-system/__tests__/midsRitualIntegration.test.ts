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

const capturedPressHandlers = new Map<string, () => void>();

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, accessibilityState, ...rest }: Record<string, unknown>) => {
      if (typeof testID === 'string' && typeof rest.onPress === 'function') {
        capturedPressHandlers.set(testID, rest.onPress as () => void);
      }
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
    ScrollView: renderEl('div'),
    Share: { share: vi.fn().mockResolvedValue({ action: 'sharedAction' }) },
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

vi.mock('../../screens/phase1/phase1Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../screens/phase1/phase1Assets')>();
  return {
    ...actual,
    getPhase1SceneSource: (id: string) => ({ uri: `mock://phase1/${id}` }),
    getOutingPostcardImage: (dest: string) => ({ uri: `mock://postcard/${dest}` }),
  };
});

vi.mock('../../screens/phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../screens/phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

import { setLanguagePref } from '../../i18n';
import {
  FIRST_MEETING_STORAGE_KEY,
  createInitialPhase1RaisingState,
  createRitualChoreographer,
  evaluateGrowthState,
  getOutingStatus,
  scheduleDayFriendVisits,
} from '../../raising';
import { FirstMeetingScrollOverlay } from '../../raising/FirstMeetingScrollOverlay';
import { HanjiDreamPostcardSheet } from '../../raising/HanjiDreamPostcardSheet';
import { HanjiMemoryArchiveSheet } from '../../raising/HanjiMemoryArchiveSheet';
import {
  InkGrindLivingTrailLayer,
  MaruPetLivingOverlay,
  SealStampLivingOverlay,
} from '../../raising/LivingStagingOverlay';
import { BojagiOutingView, OutingReturnPostcardView } from '../../screens/phase1/BojagiOutingView';
import { GrowthBranchesView } from '../../screens/phase1/GrowthBranchesView';
import { InkSealAlbumSheet } from '../../screens/phase1/InkSealAlbumSheet';
import { MaruHomeView } from '../../screens/phase1/MaruHomeView';
import { RefreshmentCareSheet } from '../../screens/phase1/RefreshmentCareSheet';
import { MaruAmbientCraftLayer, SlumberAtmosphereLayer } from '../../screens/phase2/AmbientCraftLayers';
import { NightHanjiSlumberView } from '../../screens/phase2/NightHanjiSlumberView';
import { NightInkstoneRitualView } from '../../screens/phase2/NightInkstoneRitualView';
import { MIDS_COLORS, MIDS_COMPONENT_STATES, MIDS_STONE_INKS } from '../index';

const HANGUL_RE = /[\uAC00-\uD7A3]/;

afterEach(() => {
  setLanguagePref('system');
  capturedPressHandlers.clear();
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

describe('MIDS v1.1 Phase 1/8/9 5-Screen Migration & Theme Parity', () => {
  it('renders MaruHomeView, NightHanjiSlumberView, HanjiDreamPostcardSheet, HanjiMemoryArchiveSheet, and LivingStagingOverlay in Light & Dark modes with 0 Hangul in locale=en', () => {
    setLanguagePref('en');
    const state = createInitialPhase1RaisingState();
    const nowMs = Date.UTC(2026, 11, 30, 12, 0, 0);
    const growth = evaluateGrowthState({
      cumulativeDays: 3,
      affinity: state.care.affinity,
      previousStage: state.growthStage,
      lockedBranch: state.lockedBranch,
      seasonalBranchOverride: state.seasonalBranchOverride,
    });
    const dayVisits = scheduleDayFriendVisits({
      ledger: state.friendVisits,
      recentRefreshmentId: null,
      companionMeetCounts: state.outingArchive.companionMeetCounts,
      nowMs,
      tzOffsetMin: 540,
      quiet: false,
    });
    const outingStatus = getOutingStatus(state.activeOuting, nowMs);

    // 1) MaruHomeView Dark mode uses dark paper & dark innerHighlight (zero light 0.22 highlight leak)
    const maruDarkHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth,
        teaAroma: 2,
        heartWarmth: 2,
        dayVisits,
        outingStatus,
        activeReactionLine: null,
        themeMode: 'dark',
        locale: 'en',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onOpenNightRitual: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    expect(maruDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.paper.hex}"`);
    expect(maruDarkHtml).toContain(MIDS_COLORS.dark.surface.innerHighlight.hex);
    expect(maruDarkHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(maruDarkHtml).not.toMatch(HANGUL_RE);

    // 2) NightHanjiSlumberView Dark mode uses dark paper, dark stone ink AAA token, and dark innerHighlight
    const slumberDarkHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: state,
        entry: {
          dateKey: '2026-12-30',
          stoneId: 'indigo',
          grindStrokes: 2,
          whisperText: 'Quiet eaves tonight',
          ambientId: 'eaves_rain',
          linkedFriendId: null,
          linkedDestinationId: null,
          createdAtMs: nowMs,
        },
        themeMode: 'dark',
        locale: 'en',
        onSelectAmbient: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(slumberDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.paper.hex}"`);
    expect(slumberDarkHtml).toContain(`data-border="${MIDS_STONE_INKS.dark.indigo.hex}"`);
    expect(slumberDarkHtml).toContain(MIDS_COLORS.dark.surface.innerHighlight.hex);
    expect(slumberDarkHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(slumberDarkHtml).not.toMatch(HANGUL_RE);

    // 3) HanjiDreamPostcardSheet Dark mode uses MIDS border.default & accent.vermilion with 0 Hangul
    const postcardDarkHtml = renderToStaticMarkup(
      React.createElement(HanjiDreamPostcardSheet, {
        raisingState: state,
        nowMs,
        surfaceMode: 'dark',
        themeMode: 'dark',
        locale: 'en',
        onBackToMaru: () => undefined,
      }),
    );
    expect(postcardDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.paper.hex}"`);
    expect(postcardDarkHtml).toContain(`data-border="${MIDS_COLORS.dark.border.default.hex}"`);
    expect(postcardDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.accent.vermilion.hex}"`);
    expect(postcardDarkHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(postcardDarkHtml).not.toMatch(HANGUL_RE);

    // 4) HanjiMemoryArchiveSheet Dark mode uses MIDS dark surfaces & dark innerHighlight with 0 Hangul
    const archiveDarkHtml = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        raisingState: state,
        nightEntries: [],
        nowMs,
        themeMode: 'dark',
        locale: 'en',
        onBackToMaru: () => undefined,
      }),
    );
    expect(archiveDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.paper.hex}"`);
    expect(archiveDarkHtml).toContain(MIDS_COLORS.dark.surface.innerHighlight.hex);
    expect(archiveDarkHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(archiveDarkHtml).not.toMatch(HANGUL_RE);

    // 5) LivingStagingOverlay adapts to Dark tokens and guards adversarial washRgb inputs cleanly
    const petDarkHtml = renderToStaticMarkup(
      React.createElement(MaruPetLivingOverlay, {
        response: null,
        pulseKey: 0,
        anchorX: 195,
        anchorY: 360,
        themeMode: 'dark',
      }),
    );
    expect(petDarkHtml).toContain(MIDS_COLORS.dark.ambient.petWarmthFill.hex);

    const sealDarkHtml = renderToStaticMarkup(
      React.createElement(SealStampLivingOverlay, {
        sealId: 'seal_season_first_breeze',
        pulseKey: 0,
        themeMode: 'dark',
        children: React.createElement('div', null, 'ok'),
      }),
    );
    expect(sealDarkHtml).toContain(MIDS_COLORS.dark.ambient.sealBleedWash.hex);

    // Adversarial washRgb must never throw TypeError thanks to formatMidsRgba
    expect(() =>
      renderToStaticMarkup(
        React.createElement(InkGrindLivingTrailLayer, {
          response: null,
          pulseKey: 1,
          washRgb: null as unknown as readonly [number, number, number],
        }),
      ),
    ).not.toThrow();

    // Shell forwards nightThemeMode to both NightInkstoneRitualView and NightHanjiSlumberView
    const shellSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/Phase1RaisingShell.tsx'), 'utf8');
    const themeModeMatches = shellSrc.match(/themeMode=\{nightThemeMode\}/g) ?? [];
    expect(themeModeMatches.length).toBeGreaterThanOrEqual(2);
  });
});

describe('MIDS v1.2 Remaining 5 Auxiliary Sheets + Sprint 2 Low (L-2 / L-3) Parity', () => {
  it('renders BojagiOutingView, OutingReturnPostcardView, InkSealAlbumSheet, RefreshmentCareSheet, GrowthBranchesView, and FirstMeetingScrollOverlay in Light & Dark modes with 0 Hangul in locale=en', () => {
    setLanguagePref('en');
    const state = createInitialPhase1RaisingState();
    const nowMs = Date.UTC(2026, 11, 31, 12, 0, 0);
    const growth = evaluateGrowthState({
      cumulativeDays: 5,
      affinity: state.care.affinity,
      previousStage: state.growthStage,
      lockedBranch: state.lockedBranch,
      seasonalBranchOverride: state.seasonalBranchOverride,
    });
    const dayVisits = scheduleDayFriendVisits({
      ledger: state.friendVisits,
      recentRefreshmentId: null,
      companionMeetCounts: state.outingArchive.companionMeetCounts,
      nowMs,
      tzOffsetMin: 540,
      quiet: false,
    });
    const outingStatus = getOutingStatus(state.activeOuting, nowMs);

    // 1) BojagiOutingView & OutingReturnPostcardView Dark mode
    const bojagiDarkHtml = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus,
        outingArchive: state.outingArchive,
        themeMode: 'dark',
        locale: 'en',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(bojagiDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.paper.hex}"`);
    expect(bojagiDarkHtml).toContain(MIDS_COLORS.dark.surface.innerHighlight.hex);
    expect(bojagiDarkHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(bojagiDarkHtml).not.toMatch(HANGUL_RE);

    const postcardDarkHtml = renderToStaticMarkup(
      React.createElement(OutingReturnPostcardView, {
        receipt: null,
        fallbackDestinationId: 'gyeongju',
        themeMode: 'dark',
        locale: 'en',
        onKeepPostcard: () => undefined,
      }),
    );
    expect(postcardDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.paper.hex}"`);
    expect(postcardDarkHtml).toContain(MIDS_COLORS.dark.surface.innerHighlight.hex);
    expect(postcardDarkHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(postcardDarkHtml).not.toMatch(HANGUL_RE);

    // 2) InkSealAlbumSheet Dark mode
    const sealsDarkHtml = renderToStaticMarkup(
      React.createElement(InkSealAlbumSheet, {
        inkSeals: {
          ...state.inkSeals,
          unlockedAtById: { seal_season_first_breeze: nowMs },
        },
        themeMode: 'dark',
        locale: 'en',
        onBackToMaru: () => undefined,
      }),
    );
    expect(sealsDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.paper.hex}"`);
    expect(sealsDarkHtml).toContain(MIDS_COLORS.dark.surface.innerHighlight.hex);
    expect(sealsDarkHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(sealsDarkHtml).not.toMatch(HANGUL_RE);

    // 3) RefreshmentCareSheet Dark mode (including reduceMotion glow token)
    const sheetDarkHtml = renderToStaticMarkup(
      React.createElement(RefreshmentCareSheet, {
        teaAroma: 2,
        heartWarmth: 2,
        recentRefreshmentId: 'yuja_tea',
        dayVisits,
        reactionLine: null,
        reduceMotion: true,
        themeMode: 'dark',
        locale: 'en',
        onServeRefreshment: () => undefined,
        onGentleCare: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(sheetDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.overlay.hex}"`);
    expect(sheetDarkHtml).toContain(MIDS_COLORS.dark.ambient.teaWarmthHalo.hex);
    expect(sheetDarkHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(sheetDarkHtml).not.toMatch(HANGUL_RE);

    // 4) GrowthBranchesView Dark mode
    const growthDarkHtml = renderToStaticMarkup(
      React.createElement(GrowthBranchesView, {
        growth,
        friendVisits: state.friendVisits,
        outingArchive: state.outingArchive,
        themeMode: 'dark',
        locale: 'en',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(growthDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.paper.hex}"`);
    expect(growthDarkHtml).toContain(`data-bg="${MIDS_STONE_INKS.dark.ochre.hex}"`);
    expect(growthDarkHtml).not.toContain(MIDS_COLORS.light.surface.innerHighlight.hex);
    expect(growthDarkHtml).not.toMatch(HANGUL_RE);

    // 5) FirstMeetingScrollOverlay Dark mode
    const memStore = new Map<string, string>();
    const kv = {
      getString: (k: string) => memStore.get(k),
      set: (k: string, v: string) => {
        memStore.set(k, v);
      },
      remove: (k: string) => {
        memStore.delete(k);
      },
    };
    const scrollDarkHtml = renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: kv,
        themeMode: 'dark',
        locale: 'en',
      }),
    );
    expect(scrollDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.ribbonSolid.hex}"`);
    expect(scrollDarkHtml).toContain(`data-bg="${MIDS_COLORS.dark.surface.inkwell.hex}"`);
    expect(scrollDarkHtml).not.toMatch(HANGUL_RE);

    // L-2: MaruAmbientCraftLayer & SlumberAtmosphereLayer propagate dark ambient tokens
    const maruAmbDarkHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 390,
        viewportH: 844,
        themeMode: 'dark',
      }),
    );
    expect(maruAmbDarkHtml).toContain(MIDS_COLORS.dark.ambient.teaSteam.hex);
    expect(maruAmbDarkHtml).toContain(MIDS_COLORS.dark.ambient.sunlightMote.hex);

    const slumberRainDarkHtml = renderToStaticMarkup(
      React.createElement(SlumberAtmosphereLayer, {
        ambientId: 'eaves_rain',
        viewportW: 390,
        viewportH: 844,
        themeMode: 'dark',
      }),
    );
    expect(slumberRainDarkHtml).toContain(MIDS_COLORS.dark.ambient.rainStreak.hex);

    const slumberWindDarkHtml = renderToStaticMarkup(
      React.createElement(SlumberAtmosphereLayer, {
        ambientId: 'bamboo_wind',
        viewportW: 390,
        viewportH: 844,
        themeMode: 'dark',
      }),
    );
    expect(slumberWindDarkHtml).toContain(MIDS_COLORS.dark.ambient.windRibbon.hex);

    // L-3: Phase1RaisingShell forwards resolvedDayThemeMode to all day/auxiliary views & nightThemeMode to night views
    const shellSrc = readFileSync(path.join(MOBILE_SRC, 'screens/phase1/Phase1RaisingShell.tsx'), 'utf8');
    const dayThemeMatches = shellSrc.match(/themeMode=\{resolvedDayThemeMode\}/g) ?? [];
    expect(dayThemeMatches.length).toBeGreaterThanOrEqual(9);
  });

  it('Round 2 QA Regression (M-1): suppresses all choreographer haptics (0 calls) when reduceMotion=true on FirstMeetingScrollOverlay (brush_pet & tea_pour) and BojagiOutingView (bojagi_tie & packing)', () => {
    const nowMs = Date.UTC(2026, 11, 31, 14, 0, 0);
    let clockMs = nowMs;
    const hapticCalls: unknown[] = [];
    const spyChoreographer = createRitualChoreographer({
      platform: () => 'ios',
      now: () => clockMs,
      isReduceMotion: () => true,
      dispatchHaptic: (pulse) => {
        hapticCalls.push(pulse);
        return true;
      },
      playOneshotAudio: () => null,
    });

    // 1) FirstMeetingScrollOverlay Step 2 (first_pet -> brush_pet) with reduceMotion=true, hapticsEnabled=true
    const petStore = new Map<string, string>([
      [
        FIRST_MEETING_STORAGE_KEY,
        JSON.stringify({ v: 1, stepIndex: 1, completed: false, skipped: false, completedAtMs: null }),
      ],
    ]);
    capturedPressHandlers.clear();
    renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: {
          getString: (k: string) => petStore.get(k),
          set: (k: string, v: string) => {
            petStore.set(k, v);
          },
          remove: (k: string) => {
            petStore.delete(k);
          },
        },
        choreographer: spyChoreographer,
        reduceMotion: true,
        quiet: false,
        audioEnabled: true,
        hapticsEnabled: true,
        locale: 'en',
        now: () => clockMs,
      }),
    );
    const petBtn = capturedPressHandlers.get('phase8-step-primary-btn');
    expect(petBtn).toBeTypeOf('function');
    petBtn?.();
    expect(hapticCalls, 'FirstMeetingScrollOverlay Step 2 brush_pet must fire 0 haptics when reduceMotion=true').toEqual([]);

    // 2) FirstMeetingScrollOverlay Step 3 (first_tea_to_maru -> tea_pour) with reduceMotion=true, hapticsEnabled=true
    clockMs += 1000;
    const teaStore = new Map<string, string>([
      [
        FIRST_MEETING_STORAGE_KEY,
        JSON.stringify({ v: 1, stepIndex: 2, completed: false, skipped: false, completedAtMs: null }),
      ],
    ]);
    capturedPressHandlers.clear();
    renderToStaticMarkup(
      React.createElement(FirstMeetingScrollOverlay, {
        storage: {
          getString: (k: string) => teaStore.get(k),
          set: (k: string, v: string) => {
            teaStore.set(k, v);
          },
          remove: (k: string) => {
            teaStore.delete(k);
          },
        },
        choreographer: spyChoreographer,
        reduceMotion: true,
        quiet: false,
        audioEnabled: true,
        hapticsEnabled: true,
        locale: 'en',
        now: () => clockMs,
      }),
    );
    const teaBtn = capturedPressHandlers.get('phase8-step-primary-btn');
    expect(teaBtn).toBeTypeOf('function');
    teaBtn?.();
    expect(hapticCalls, 'FirstMeetingScrollOverlay Step 3 tea_pour must fire 0 haptics when reduceMotion=true').toEqual([]);

    // 3) BojagiOutingView destination select (packing) & depart seal (bojagi_tie) with reduceMotion=true, hapticsEnabled=true
    clockMs += 1000;
    const state = createInitialPhase1RaisingState();
    const outingStatus = getOutingStatus(state.activeOuting, clockMs);
    capturedPressHandlers.clear();
    renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus,
        outingArchive: state.outingArchive,
        choreographer: spyChoreographer,
        reduceMotion: true,
        quiet: false,
        audioEnabled: true,
        hapticsEnabled: true,
        locale: 'en',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    const destBtn = capturedPressHandlers.get('phase1-dest-andong');
    const departSealBtn = capturedPressHandlers.get('phase1-outing-depart-seal');
    expect(destBtn).toBeTypeOf('function');
    expect(departSealBtn).toBeTypeOf('function');
    destBtn?.();
    clockMs += 500;
    departSealBtn?.();
    expect(hapticCalls, 'BojagiOutingView packing & bojagi_tie must fire 0 haptics when reduceMotion=true').toEqual([]);
  });
});
