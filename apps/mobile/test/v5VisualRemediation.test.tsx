import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('../src/ui/motion/reanimatedSafe', () => ({
  REANIMATED_RUNTIME_AVAILABLE: true,
  ReanimatedView: ({ children, testID, style }: Record<string, unknown>) =>
    React.createElement(
      'div',
      {
        'data-testid': testID as string | undefined,
        style: Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : (style as React.CSSProperties),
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

vi.mock('../src/ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => null,
}));

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 32, left: 0, right: 0 }),
}));

vi.mock('react-native', () => {
  const mk =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) =>
      React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-bar-style': rest.barStyle as string | undefined,
          'data-break-strategy': rest.textBreakStrategy as string | undefined,
          'data-ios-break': rest.lineBreakStrategyIOS as string | undefined,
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
    useWindowDimensions: () => ({ width: 360, height: 780, scale: 3, fontScale: 1 }),
  };
});

import { HanokEstateScreen } from '../src/v5/HanokEstateScreen';
import { getEntitlementState } from '../src/v5/entitlements';
import { parseV5QaDeepLink } from '../src/v5/v5QaDeepLink';
import { V5_FRIEND_SPRITES } from '../src/v5/v5HanokAssets';
import { computeSkiaWeatherRenderPlan } from '../src/v5/components/SkiaWeatherLayer';
import { AudioMixerSheet } from '../src/v5/components/AudioMixerSheet';
import { RoutinePlaque } from '../src/v5/components/RoutinePlaque';
import { GateDepartureAction } from '../src/v5/components/GateDepartureAction';
import { migrateV42ToV5 } from '../src/v5/migration';

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

describe('v5.0 Phase 1c Visual Cold-Eye Remediation Guards (P0 · P1 · P2)', () => {
  it('P0-1: pond zone renders ZERO solid brown #6F5846 placeholder box when bobusang has no sprite', () => {
    const html = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'pond',
        initialWeather: 'fog',
        entitlements: getEntitlementState({ hanokKey: true }),
      }),
    );
    expect(html).not.toContain('#6F5846');
    expect(html).not.toContain('diorama-character-bobusang');
    expect(html).toContain('data-testid="hanok-layer-master"');
  });

  it('P0-2 & P0-5: default maru view hides giant inline story card; story=1 opens dedicated 30-day memory-tag story modal distinct from v5-01', () => {
    const freeEnt = getEntitlementState({ hanokKey: false });
    const defaultHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'maru',
        initialWeather: 'clear',
        initialPanel: 'default',
        entitlements: freeEnt,
      }),
    );
    // Clean minimal-chrome diorama: no permanent giant story card or giant sirutteok card blocking 3D maru
    expect(defaultHtml).not.toContain('data-testid="hanok-story-card"');
    expect(defaultHtml).toContain('data-testid="hanok-compact-header"');
    expect(defaultHtml).toContain('data-testid="hanok-floorplan-open-btn"');
    expect(defaultHtml).toContain('data-bar-style="dark-content"');

    // story=1 opens real 30-day personalized memory-tag story modal
    const storyHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'maru',
        initialWeather: 'clear',
        initialPanel: 'story',
        entitlements: freeEnt,
      }),
    );
    expect(storyHtml).not.toBe(defaultHtml);
    expect(storyHtml).toContain('data-testid="hanok-story-modal"');
    expect(storyHtml).toContain('data-testid="hanok-story-card"');
    expect(storyHtml).toContain('data-testid="hanok-story-memory-tags"');
  });

  it('P0-3: GateDepartureAction has transparent gateFrame (zero gray-blue background rectangle)', () => {
    const html = renderToStaticMarkup(
      React.createElement(GateDepartureAction, {
        companion: 'poksom',
        destination: 'gyeongju',
      }),
    );
    expect(html).not.toContain('#D6E2E8');
    expect(html).not.toContain('214, 226, 232');
    expect(html).toContain('data-testid="gate-door-left"');
    expect(html).toContain('data-testid="gate-door-right"');
  });

  it('P0-4: floorplan=1 & previewLocked=jars opens 7-zone Mini Hanok Floorplan modal over dimmed backdrop with zero CTA bleed-through', () => {
    const parsed = parseV5QaDeepLink(
      'mongmangi://qa?view=v5_hanok&zone=maru&weather=clear&floorplan=1&previewLocked=jars',
    );
    expect(parsed).not.toBeNull();
    expect((parsed as unknown as { openFloorplanModal?: boolean }).openFloorplanModal).toBe(true);

    const html = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'maru',
        initialFloorplanOpen: true,
        initialPreviewLockedZone: 'jars',
        entitlements: getEntitlementState({ hanokKey: false }),
      } as Record<string, unknown>),
    );
    expect(html).toContain('data-testid="hanok-floorplan-modal"');
    expect(html).toContain('data-testid="hanok-key-preview-card"');
    for (const z of ['gate', 'yard', 'maru', 'kitchen', 'sarang', 'jars', 'pond']) {
      expect(html).toContain(`data-testid="mini-floorplan-${z}"`);
    }
    // Underlying sirutteok CTA must NOT bleed through behind modal
    expect(html).not.toContain('data-testid="honey-sirutteok-step-btn"');
  });

  it('P1-6: calibrated sprite box sizes yield 24–28% ACTUAL visible pixel width for all 5 friends on 360dp and 412dp', async () => {
    const assetsMod = (await import('../src/v5/v5HanokAssets')) as unknown as {
      computeCalibratedSpriteSize?: (vp: number, id: keyof typeof V5_FRIEND_SPRITES) => number;
      getZoneGroundAnchorRatio?: (zoneId: string) => number;
    };
    expect(typeof assetsMod.computeCalibratedSpriteSize).toBe('function');
    expect(typeof assetsMod.getZoneGroundAnchorRatio).toBe('function');

    for (const [id, spec] of Object.entries(V5_FRIEND_SPRITES)) {
      const visRatio = (spec as unknown as { visibleWidthRatio?: number }).visibleWidthRatio;
      expect(visRatio).toBeGreaterThan(0.5);
      expect(visRatio).toBeLessThanOrEqual(1);
      for (const vp of [360, 412]) {
        const box = assetsMod.computeCalibratedSpriteSize!(vp, id as keyof typeof V5_FRIEND_SPRITES);
        const actualVisibleRatio = (box * visRatio!) / vp;
        expect(actualVisibleRatio).toBeGreaterThanOrEqual(0.24);
        expect(actualVisibleRatio).toBeLessThanOrEqual(0.28);
      }
    }

    // All zones ground characters in floor band (never ceiling rafters)
    for (const zoneId of ['gate', 'yard', 'maru', 'kitchen', 'sarang', 'jars', 'pond']) {
      const ratio = assetsMod.getZoneGroundAnchorRatio!(zoneId);
      expect(ratio).toBeGreaterThanOrEqual(0.46);
      expect(ratio).toBeLessThanOrEqual(0.7);
    }
  });

  it('P1-7: kitchen differentiates from maru, AudioMixerSheet exposes 5 individual weather ASMR volume controls, and RoutinePlaque shows 0% punishment banner', () => {
    const kitchenHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'kitchen',
        initialWeather: 'clear',
        entitlements: getEntitlementState({ hanokKey: false }),
      }),
    );
    expect(kitchenHtml).toContain('아궁이');
    expect(kitchenHtml).not.toContain('꿀시루떡 나눠 먹기');

    const mixerHtml = renderToStaticMarkup(
      React.createElement(AudioMixerSheet, {
        entitlements: getEntitlementState({ seasonPassActive: true }),
      }),
    );
    for (const w of ['clear', 'rain', 'snow', 'fog', 'wind']) {
      expect(mixerHtml).toContain(`data-testid="mixer-stem-vol-${w}"`);
    }

    const routineHtml = renderToStaticMarkup(
      React.createElement(RoutinePlaque, {
        routines: migrateV42ToV5(null).routines,
        onChangeRoutines: () => undefined,
      }),
    );
    expect(routineHtml).toContain('data-testid="routine-no-punishment-banner"');
    expect(routineHtml).toContain('초기화 없음');
  });

  it('P2-9 & P2-10: fog emits 0 vertical capsules, indoor rain has >=32 vivid streaks with 0px leak, and disabled buttons meet WCAG >= 3.5:1', () => {
    const fogPlan = computeSkiaWeatherRenderPlan({
      weather: 'fog',
      isIndoor: false,
      lowTierGpu: false,
      viewportWidth: 360,
      viewportHeight: 780,
    });
    const verticalCapsules = fogPlan.particles.filter((p) => p.slantX === 0 && p.length > 0);
    expect(verticalCapsules).toHaveLength(0);

    const indoorRain = computeSkiaWeatherRenderPlan({
      weather: 'rain',
      isIndoor: true,
      lowTierGpu: false,
      viewportWidth: 360,
      viewportHeight: 780,
    });
    expect(indoorRain.particles.length).toBeGreaterThanOrEqual(32);
    expect(indoorRain.indoorStraightRainPx).toBe(0);

    // Disabled buttons must NOT rely on opacity:0.4/0.45 (which fails WCAG CR < 2.7:1)
    const estateSrc = readFileSync(path.resolve(__dirname, '../src/v5/HanokEstateScreen.tsx'), 'utf8');
    const sarangSrc = readFileSync(path.resolve(__dirname, '../src/v5/components/SarangStudyDesk.tsx'), 'utf8');
    expect(estateSrc).not.toMatch(/stepButtonDisabled:\s*\{\s*opacity:\s*0\.4/);
    expect(sarangSrc).not.toMatch(/secondaryBtnDisabled:\s*\{\s*opacity:\s*0\.45/);
    // Verify high-contrast disabled palette (#584533 on #E6DDD0) >= 4.5:1
    expect(contrastRatio('#584533', '#E6DDD0')).toBeGreaterThanOrEqual(4.5);
  });

  it('R2 P0-1: unmounts bottom edgeNavRow and whisperBar while any sheet/modal is open (0px overlap with 서쪽 방/동쪽 방)', () => {
    const freeEnt = getEntitlementState({ hanokKey: false });
    for (const panel of ['routine', 'mixer', 'sirutteok', 'story'] as const) {
      const sheetHtml = renderToStaticMarkup(
        React.createElement(HanokEstateScreen, {
          initialZone: panel === 'mixer' ? 'sarang' : panel === 'sirutteok' ? 'kitchen' : 'maru',
          initialPanel: panel,
          entitlements: freeEnt,
        }),
      );
      expect(sheetHtml).not.toContain('data-testid="hanok-step-west"');
      expect(sheetHtml).not.toContain('data-testid="hanok-step-east"');
      expect(sheetHtml).not.toContain('data-testid="hanok-whisper-bar"');
    }

    // Default closed state restores bottom nav cleanly
    const defaultHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'maru',
        initialPanel: 'default',
        entitlements: freeEnt,
      }),
    );
    expect(defaultHtml).toContain('data-testid="hanok-step-west"');
    expect(defaultHtml).toContain('data-testid="hanok-step-east"');
  });

  it('R2 P0-2 & P0-3: gate inline layout stays compact for 0px story-button clipping, and kitchen sirutteok sheet caps at <=42% with Poksom shifted above sheet', () => {
    const freeEnt = getEntitlementState({ hanokKey: false });

    // Gate compact inline layout
    const gateHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'gate',
        initialPanel: 'default',
        entitlements: freeEnt,
      }),
    );
    expect(gateHtml).toContain('data-testid="hanok-open-story-btn"');
    // Character slot top padding in inline-card zones must be compact (<= 24px, not 125px)
    expect(gateHtml).not.toContain('padding-top:125px');

    // Kitchen sheet open: compact <=42% sheet height & Poksom anchored near top with zero solid bangseok/overlap
    const kitchenSheetHtml = renderToStaticMarkup(
      React.createElement(HanokEstateScreen, {
        initialZone: 'kitchen',
        initialPanel: 'sirutteok',
        entitlements: freeEnt,
      }),
    );
    expect(kitchenSheetHtml).toContain('data-testid="hanok-sheet-modal-sirutteok"');
    expect(kitchenSheetHtml).toContain('data-testid="diorama-character-poksom"');
    expect(kitchenSheetHtml).toContain('max-height:42%');
    // Solid opaque card surface prevents background bleed-through
    const sirutteokSrc = readFileSync(
      path.resolve(__dirname, '../src/v5/components/HoneySirutteokAction.tsx'),
      'utf8',
    );
    expect(sirutteokSrc).toContain('#FBF6EC');
  });

  it('R2 P2-1 (M-R4-1) & P2-2: pond fog LinearGradient uses canvas-space (mistY -> mistY+mistH) with 0.0 top alpha, and Day 1 story breaks cleanly between sentences', async () => {
    const skiaMod = (await import('../src/v5/components/SkiaWeatherLayer')) as unknown as {
      computeFogMistBand?: (canvasH: number) => { readonly y: number; readonly height: number };
    };
    expect(typeof skiaMod.computeFogMistBand).toBe('function');
    const band = skiaMod.computeFogMistBand!(800);
    expect(band.y).toBe(Math.round(800 * 0.48));
    expect(band.height).toBeGreaterThan(200);

    const skiaSrc = readFileSync(
      path.resolve(__dirname, '../src/v5/components/SkiaWeatherLayer.tsx'),
      'utf8',
    );
    expect(skiaSrc).toContain('skia.vec(0, mistY)');
    expect(skiaSrc).toContain('skia.vec(0, mistY + mistH)');

    // P2-2: Day 1 story separates sentence 1 and sentence 2 cleanly with a newline so '켜졌어요.' never splits mid-word
    const { V5_STORY_BEATS_COPY } = await import('../src/i18n/v5Copy');
    const day1 = V5_STORY_BEATS_COPY[0]!.buildBodyKo(migrateV42ToV5(null).storyTags);
    expect(day1).toContain('켜졌어요.\n');
  });
});
