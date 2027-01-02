// M-S5 Verification Suite — Hanok UI Craft Tokens, SafeArea Calculator, HanokSheetChrome,
// CC0 12-Foley + 6-BGM Registry, Equal-Power Crossfade Mixer & Indoor/Outdoor Attenuation
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('../src/ui/motion/reanimatedSafe', () => ({
  REANIMATED_RUNTIME_AVAILABLE: true,
  ReanimatedView: ({ children, testID, style, ...rest }: Record<string, unknown>) =>
    React.createElement(
      'div',
      {
        'data-testid': testID as string | undefined,
        'data-a11y-modal':
          rest.accessibilityViewIsModal !== undefined
            ? String(rest.accessibilityViewIsModal)
            : undefined,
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

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 59, bottom: 34, left: 0, right: 0 }),
}));

vi.mock('react-native', () => {
  const mk =
    (tag: string) =>
    ({ children, testID, style, contentContainerStyle, ...rest }: Record<string, unknown>) => {
      const mergedStyle = Array.isArray(style)
        ? Object.assign({}, ...style.filter(Boolean))
        : (style as React.CSSProperties | undefined);
      const mergedContentStyle = Array.isArray(contentContainerStyle)
        ? Object.assign({}, ...contentContainerStyle.filter(Boolean))
        : (contentContainerStyle as React.CSSProperties | undefined);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-a11y-label': rest.accessibilityLabel as string | undefined,
          'data-a11y-role': rest.accessibilityRole as string | undefined,
          'data-break-strategy': rest.textBreakStrategy as string | undefined,
          'data-ios-break': rest.lineBreakStrategyIOS as string | undefined,
          style: { ...(mergedStyle ?? {}), ...(mergedContentStyle ?? {}) },
        },
        children as React.ReactNode,
      );
    };
  return {
    Platform: { OS: 'ios' },
    AccessibilityInfo: {
      isReduceMotionEnabled: async () => false,
      addEventListener: () => ({ remove: () => undefined }),
    },
    View: mk('div'),
    Text: mk('span'),
    Pressable: mk('button'),
    ScrollView: mk('div'),
    StyleSheet: {
      create: <T,>(s: T) => s,
      absoluteFillObject: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    },
    useWindowDimensions: () => ({ width: 393, height: 852, scale: 3, fontScale: 1 }),
  };
});

import { BANNED_LEGACY_SOUNDS } from '../src/audio/v5FoleyRegistry';
import {
  DEFAULT_CROSSFADE_MS,
  HANOK_AUDIO_SESSION_POLICY,
  HANOK_AUDIO_SPEC,
  HANOK_BGM_6_IDS,
  HANOK_BGM_6_REGISTRY,
  HANOK_BGM_FREE_IDS,
  HANOK_BGM_SEASON_PASS_IDS,
  HANOK_FOLEY_12_REGISTRY,
  HANOK_POD_WEATHER_IDS,
  HANOK_POD_ZONE_IDS,
  HANOK_SPATIAL_TACTILE_FOLEY_7,
  HANOK_WEATHER_FOLEY_5,
  HANOK_ZONE_ACOUSTICS,
  INDOOR_WEATHER_ATTENUATION,
  MAX_CROSSFADE_MS,
  MIN_CROSSFADE_MS,
  OUTDOOR_WEATHER_ATTENUATION,
  clampCrossfadeDurationMs,
  computeCrossfadeGains,
  computeZoneWeatherAttenuation,
  createHanokCrossfadeMixer,
  inspectAudioSourceForBannedSynth,
  normalizeHanokZoneId,
  sampleCrossfadeEnvelope,
  validateHanokAudioRegistry,
  type HanokAudioBackend,
} from '../src/v5/audio-pod';
import {
  HANOK_BORDERS,
  HANOK_CRAFT_COLORS,
  HANOK_DEVICE_SAFE_PRESETS,
  HANOK_SAFE_LIMITS,
  HANOK_TOUCH_TARGETS,
  HANOK_WARM_SHADOWS,
  HANOK_WCAG_CONTRAST_TABLE,
  HanokSheetChrome,
  computeContrastRatio,
  computeHanokSafeChrome,
  evaluateWcagGrade,
  resolveChromeSeparationState,
  resolveHanokSheetMotion,
} from '../src/v5/theme-pod';

const MOBILE_ROOT = path.resolve(__dirname, '..');

describe('M-S5 Theme Pod — Hanok Craft Tokens, WCAG AA/AAA Contrast & SafeArea Calculator', () => {
  it('matches pod-bus unified Hanok palette, warm shadows, ink borders, and 44dp+ touch targets', () => {
    expect(HANOK_CRAFT_COLORS.hanokWoodDeep).toBe('#4D372A');
    expect(HANOK_CRAFT_COLORS.hanjiPaper).toBe('#F6F0E4');
    expect(HANOK_CRAFT_COLORS.hanjiCard).toBe('#FBF7EE');
    expect(HANOK_CRAFT_COLORS.inkPrimary).toBe('#2E221B');
    expect(HANOK_CRAFT_COLORS.inkSecondary).toBe('#5F4B3E');
    expect(HANOK_CRAFT_COLORS.lanternGold).toBe('#E8B86D');
    expect(HANOK_CRAFT_COLORS.persimmonWarm).toBe('#C86D4B');
    expect(HANOK_CRAFT_COLORS.pineAccent).toBe('#4A6741');

    expect(HANOK_TOUCH_TARGETS.minTapDp).toBeGreaterThanOrEqual(44);
    expect(HANOK_TOUCH_TARGETS.recommendedTapDp).toBeGreaterThanOrEqual(48);
    expect(HANOK_TOUCH_TARGETS.closeButtonDp).toBeGreaterThanOrEqual(44);
    expect(HANOK_BORDERS.hairlineWidth).toBeGreaterThan(0);
    expect(HANOK_WARM_SHADOWS.card.shadowColor).toBe('#4D372A');
    expect(HANOK_WARM_SHADOWS.sheet.shadowColor).not.toBe('#000000');
  });

  it('verifies every entry in HANOK_WCAG_CONTRAST_TABLE meets its WCAG AA/AAA target with 0 failures', () => {
    expect(HANOK_WCAG_CONTRAST_TABLE.length).toBeGreaterThanOrEqual(10);
    for (const row of HANOK_WCAG_CONTRAST_TABLE) {
      const recomputed = computeContrastRatio(row.foregroundHex, row.backgroundHex);
      expect(recomputed).toBeCloseTo(row.ratio, 2);
      expect(row.grade).toBe(evaluateWcagGrade(row.ratio));
      expect(row.grade).not.toBe('FAIL');
      expect(row.ratio, `${row.id} (${row.usageKo})`).toBeGreaterThanOrEqual(row.requiredMinRatio);
    }
    const primaryCard = HANOK_WCAG_CONTRAST_TABLE.find((r) => r.id === 'primary_on_card');
    expect(primaryCard?.grade).toBe('AAA');
    expect(primaryCard?.ratio).toBeGreaterThanOrEqual(14);
  });

  it('computes 0px collision SafeArea chrome for iOS Dynamic Island (59dp) and Galaxy S25 (34dp)', () => {
    // 1. iOS Dynamic Island (59dp top / 34dp bottom on 393x852)
    const ios = computeHanokSafeChrome({
      ...HANOK_DEVICE_SAFE_PRESETS.ios_dynamic_island,
      sheetMode: 'modal',
    });
    expect(ios.effectiveTopInset).toBe(59);
    expect(ios.topCollisionPx).toBe(0);
    expect(ios.bottomCollisionPx).toBe(0);
    expect(ios.topBarOffset).toBeGreaterThanOrEqual(59 + HANOK_SAFE_LIMITS.topChromeGapDp);
    expect(ios.bottomGestureClearance).toBeGreaterThanOrEqual(34);
    expect(ios.sheetBottomPadding).toBeGreaterThanOrEqual(34);
    expect(ios.inlineSheetHeightRatio).toBeLessThanOrEqual(0.48);
    expect(ios.modalSheetHeightRatio).toBeLessThanOrEqual(0.9);
    expect(ios.modalSheetMaxHeight).toBeLessThanOrEqual(852 - 59 - HANOK_SAFE_LIMITS.modalTopBreathingGapDp);
    expect(ios.dioramaClearRatioWhenInlineOpen).toBeGreaterThanOrEqual(0.52);

    // 2. Galaxy S25 (34dp top / 24dp gesture bar on 360x780)
    const s25 = computeHanokSafeChrome({
      ...HANOK_DEVICE_SAFE_PRESETS.galaxy_s25_gesture,
      sheetMode: 'inline',
    });
    expect(s25.effectiveTopInset).toBe(34);
    expect(s25.topCollisionPx).toBe(0);
    expect(s25.bottomCollisionPx).toBe(0);
    expect(s25.topBarOffset).toBeGreaterThanOrEqual(34 + HANOK_SAFE_LIMITS.topChromeGapDp);
    expect(s25.bottomGestureClearance).toBeGreaterThanOrEqual(24);
    expect(s25.sheetBottomPadding).toBeGreaterThanOrEqual(24);
    expect(s25.inlineSheetHeightRatio).toBeLessThanOrEqual(0.48);
    expect(s25.modalSheetHeightRatio).toBeLessThanOrEqual(0.9);
    expect(s25.activeSheetMaxHeight).toBe(s25.inlineSheetMaxHeight);

    // 3. Galaxy S25 with 34dp bottom gesture inset variant & 2.0x font scale
    const s25TallBottom = computeHanokSafeChrome({
      platform: 'android',
      viewportWidth: 360,
      viewportHeight: 780,
      insets: { top: 34, bottom: 34, left: 0, right: 0 },
      fontScale: 2.0,
      sheetMode: 'modal',
    });
    expect(s25TallBottom.topCollisionPx).toBe(0);
    expect(s25TallBottom.bottomCollisionPx).toBe(0);
    expect(s25TallBottom.sheetBottomPadding).toBeGreaterThanOrEqual(34);
    expect(s25TallBottom.modalSheetHeightRatio).toBeLessThanOrEqual(0.9);
    expect(s25TallBottom.minTouchTargetDp).toBeGreaterThanOrEqual(44);

    // 4. Dynamic Island floor guard even if native insets under-report 0 on initial mount
    const islandGuard = computeHanokSafeChrome({
      platform: 'ios',
      viewportWidth: 393,
      viewportHeight: 852,
      insets: { top: 0, bottom: 0 },
      hasDynamicIsland: true,
    });
    expect(islandGuard.effectiveTopInset).toBe(59);
    expect(islandGuard.bottomGestureClearance).toBeGreaterThanOrEqual(24);
  });

  it('renders HanokSheetChrome with dimmed modal backdrop, >=24dp gesture clearance, 44dp+ close button, and Reduce Motion support', () => {
    expect(resolveHanokSheetMotion(false).openDurationMs).toBeGreaterThan(0);
    expect(resolveHanokSheetMotion(false).useSlideTransition).toBe(true);
    expect(resolveHanokSheetMotion(true)).toEqual({
      reducedMotion: true,
      openDurationMs: 0,
      closeDurationMs: 0,
      backdropFadeMs: 0,
      translateHiddenY: 0,
      useSlideTransition: false,
    });

    const modalSep = resolveChromeSeparationState(true, 'modal', false);
    expect(modalSep.hideBackgroundFloatingChrome).toBe(true);
    expect(modalSep.dimBackgroundDiorama).toBe(true);
    expect(modalSep.backgroundPointerEvents).toBe('none');
    expect(modalSep.backgroundAccessibilityHidden).toBe(true);

    const inlineSep = resolveChromeSeparationState(true, 'inline', false);
    expect(inlineSep.hideBackgroundFloatingChrome).toBe(false);
    expect(inlineSep.backgroundPointerEvents).toBe('auto');

    // Modal render (iOS Dynamic Island 59dp / 34dp)
    const modalHtml = renderToStaticMarkup(
      React.createElement(
        HanokSheetChrome,
        {
          visible: true,
          mode: 'modal',
          titleKo: '사랑방 소리 믹서',
          subtitleKo: '비 오는 처마 소리를 골라 보세요',
          onClose: () => undefined,
          reduceMotion: true,
          platformOverride: 'ios',
          insetsOverride: { top: 59, bottom: 34 },
          viewportOverride: { width: 393, height: 852 },
          testID: 'ms5-sheet',
        },
        React.createElement('span', null, '내용'),
      ),
    );
    expect(modalHtml).toContain('data-testid="ms5-sheet-backdrop"');
    expect(modalHtml).toContain('data-testid="ms5-sheet-scroll"');
    expect(modalHtml).toContain('data-testid="ms5-sheet-close"');
    expect(modalHtml).toContain('data-a11y-modal="true"');
    expect(modalHtml).toContain('background-color:#FBF7EE');
    expect(modalHtml).toContain('사랑방 소리 믹서');
    expect(modalHtml).toContain('min-height:44px');
    expect(modalHtml).toContain('padding-bottom:42px');

    // Inline render (Galaxy S25 34dp / 24dp) — no backdrop, height <= 48%
    const inlineHtml = renderToStaticMarkup(
      React.createElement(
        HanokSheetChrome,
        {
          visible: true,
          mode: 'inline',
          titleKo: '오늘의 안부',
          onClose: () => undefined,
          platformOverride: 'android',
          insetsOverride: { top: 34, bottom: 24 },
          viewportOverride: { width: 360, height: 780 },
          testID: 'ms5-inline',
        },
        React.createElement('span', null, '인라인 내용'),
      ),
    );
    expect(inlineHtml).not.toContain('data-testid="ms5-inline-backdrop"');
    expect(inlineHtml).toContain('max-height:374px'); // floor(780 * 0.48) = 374

    // Hidden render returns empty markup
    const hiddenHtml = renderToStaticMarkup(
      React.createElement(HanokSheetChrome, {
        visible: false,
        titleKo: '숨김',
      }),
    );
    expect(hiddenHtml).toBe('');
  });
});

describe('M-S5 Audio Pod — Equal-Power Crossfade, Indoor/Outdoor Attenuation & 12-Foley + 6-BGM Registry', () => {
  it('validates CC0 12-Foley (5 Weather + 7 Spatial/Tactile) + 6-BGM (3 Free + 3 Season Pass) with 0 banned synth WAVs', () => {
    expect(HANOK_FOLEY_12_REGISTRY).toHaveLength(12);
    expect(HANOK_WEATHER_FOLEY_5).toHaveLength(5);
    expect(HANOK_SPATIAL_TACTILE_FOLEY_7).toHaveLength(7);
    expect(HANOK_BGM_6_REGISTRY).toHaveLength(6);
    expect(HANOK_BGM_6_IDS).toHaveLength(6);
    expect(HANOK_BGM_FREE_IDS).toHaveLength(3);
    expect(HANOK_BGM_SEASON_PASS_IDS).toHaveLength(3);
    expect(HANOK_POD_ZONE_IDS).toHaveLength(7);
    expect(HANOK_POD_WEATHER_IDS).toHaveLength(5);

    const validation = validateHanokAudioRegistry(BANNED_LEGACY_SOUNDS);
    expect(validation).toEqual({
      valid: true,
      violations: [],
      foleyCount: 12,
      weatherFoleyCount: 5,
      spatialTactileFoleyCount: 7,
      bgmCount: 6,
      freeBgmCount: 3,
      seasonPassBgmCount: 3,
    });

    // Every registered 12-foley .m4a file exists on disk with AAC-LC provenance
    for (const foley of HANOK_FOLEY_12_REGISTRY) {
      const fullPath = path.join(MOBILE_ROOT, foley.assetRelativePath);
      expect(existsSync(fullPath), `${foley.assetRelativePath} must exist`).toBe(true);
      expect(foley.codec).toBe(HANOK_AUDIO_SPEC.codec);
      expect(foley.license).toMatch(/CC0|Public Domain/);
      expect(foley.truePeakDbtp).toBeLessThanOrEqual(-1.5);
    }

    // Forbidden synth WAV guard blocks .wav, data URIs, synth patterns, and all 6 banned legacy sound IDs
    expect(inspectAudioSourceForBannedSynth('legacy_beep.wav').allowed).toBe(false);
    expect(inspectAudioSourceForBannedSynth('data:audio/wav;base64,AAA').allowed).toBe(false);
    expect(inspectAudioSourceForBannedSynth('synth_chime.m4a').allowed).toBe(false);
    for (const bannedId of BANNED_LEGACY_SOUNDS) {
      expect(inspectAudioSourceForBannedSynth(bannedId, BANNED_LEGACY_SOUNDS).allowed).toBe(false);
    }

    // Confirm audio-pod source itself contains zero banned legacy sound ID literals
    const mixerSrc = readFileSync(
      path.join(MOBILE_ROOT, 'src/v5/audio-pod/hanokCrossfadeMixer.ts'),
      'utf8',
    );
    const bannedPattern = new RegExp(`\\b(${BANNED_LEGACY_SOUNDS.join('|')})\\b`);
    expect(bannedPattern.test(mixerSrc)).toBe(false);
  });

  it('maintains equal-power gain sum === 1.0 across the entire [800ms..1500ms] crossfade curve', () => {
    expect(clampCrossfadeDurationMs(200)).toBe(MIN_CROSSFADE_MS);
    expect(clampCrossfadeDurationMs(1200)).toBe(DEFAULT_CROSSFADE_MS);
    expect(clampCrossfadeDurationMs(4000)).toBe(MAX_CROSSFADE_MS);

    for (const p of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
      const g = computeCrossfadeGains(p);
      expect(g.powerSum).toBeCloseTo(1.0, 10);
      expect(g.outgoingGain ** 2 + g.incomingGain ** 2).toBeCloseTo(1.0, 10);
    }

    const mid = computeCrossfadeGains(0.5);
    expect(mid.outgoingGain).toBeCloseTo(Math.SQRT1_2, 6);
    expect(mid.incomingGain).toBeCloseTo(Math.SQRT1_2, 6);

    const envelope = sampleCrossfadeEnvelope(1200, 150);
    expect(envelope[0]?.elapsedMs).toBe(0);
    expect(envelope[envelope.length - 1]?.elapsedMs).toBe(1200);
    for (const frame of envelope) {
      expect(frame.powerSum).toBeCloseTo(1.0, 10);
    }
  });

  it('executes leak-free equal-power BGM crossfades and enforces season-pass entitlement', async () => {
    interface MockPlayerRecord {
      readonly id: string;
      readonly volumes: number[];
      disposed: boolean;
      paused: boolean;
    }
    const created: MockPlayerRecord[] = [];
    const backend: HanokAudioBackend = {
      configureAudioSession: () => true,
      createPlayer: (req) => {
        const rec: MockPlayerRecord = {
          id: req.id,
          volumes: [req.volume],
          disposed: false,
          paused: false,
        };
        created.push(rec);
        return {
          setVolume: (v) => rec.volumes.push(v),
          pause: () => {
            rec.paused = true;
          },
          resume: () => {
            rec.paused = false;
          },
          dispose: () => {
            rec.disposed = true;
          },
        };
      },
    };

    const mixer = createHanokCrossfadeMixer({ backend });

    // Season-pass track denied without entitlement
    expect(await mixer.playBgm('bgm_04_agungi_winter_hearth', { hasSeasonPass: false })).toBe(false);
    expect(created).toHaveLength(0);

    // Start Track 1 (free)
    expect(await mixer.playBgm('bgm_01_daecheong_morning')).toBe(true);
    expect(created).toHaveLength(1);
    const deck1 = created[0]!;
    const baseGain = 0.72 * 0.75; // defaultVolume * default bgm channel volume = 0.54
    expect(deck1.volumes[deck1.volumes.length - 1]).toBeCloseTo(baseGain, 5);

    // Crossfade to Track 2 over 1200ms
    expect(await mixer.playBgm('bgm_02_eaves_rain_tea', { crossfadeMs: 1200 })).toBe(true);
    expect(created).toHaveLength(2);
    const deck2 = created[1]!;

    // Halfway (600ms): both tracks alive at SQRT1_2 * baseGain, equal power preserved
    mixer.advanceTime(600);
    expect(deck1.disposed).toBe(false);
    expect(deck2.disposed).toBe(false);
    const v1Mid = deck1.volumes[deck1.volumes.length - 1]!;
    const v2Mid = deck2.volumes[deck2.volumes.length - 1]!;
    expect(v1Mid).toBeCloseTo(baseGain * Math.SQRT1_2, 5);
    expect(v2Mid).toBeCloseTo(baseGain * Math.SQRT1_2, 5);
    expect((v1Mid / baseGain) ** 2 + (v2Mid / baseGain) ** 2).toBeCloseTo(1.0, 5);

    // End of crossfade (1200ms): outgoing Track 1 disposed cleanly (0 leaks), Track 2 at full gain
    mixer.advanceTime(600);
    expect(deck1.disposed).toBe(true);
    expect(deck2.disposed).toBe(false);
    expect(deck2.volumes[deck2.volumes.length - 1]).toBeCloseTo(baseGain, 5);
    expect(mixer.getState().activeBgmId).toBe('bgm_02_eaves_rain_tea');
    expect(mixer.getState().outgoingBgmId).toBeNull();

    // Season-pass track succeeds with entitlement
    expect(await mixer.playBgm('bgm_04_agungi_winter_hearth', { hasSeasonPass: true, crossfadeMs: 800 })).toBe(true);
    mixer.advanceTime(800);
    expect(deck2.disposed).toBe(true);
    expect(mixer.getState().activeBgmId).toBe('bgm_04_agungi_winter_hearth');

    mixer.dispose();
    expect(created[2]?.disposed).toBe(true);
  });

  it('automatically attenuates outdoor weather volume between indoor rooms (0.35x) and yard (1.0x)', async () => {
    expect(INDOOR_WEATHER_ATTENUATION).toBe(0.35);
    expect(OUTDOOR_WEATHER_ATTENUATION).toBe(1.0);
    expect(computeZoneWeatherAttenuation('daecheongmaru')).toBe(0.35);
    expect(computeZoneWeatherAttenuation('sarangbang')).toBe(0.35);
    expect(computeZoneWeatherAttenuation('yard')).toBe(1.0);
    expect(computeZoneWeatherAttenuation('jangdok')).toBe(1.0);
    expect(computeZoneWeatherAttenuation('gate')).toBe(1.0);
    expect(normalizeHanokZoneId('maru')).toBe('daecheongmaru');
    expect(normalizeHanokZoneId('sarang')).toBe('sarangbang');
    expect(HANOK_ZONE_ACOUSTICS.daecheongmaru.environment).toBe('indoor');
    expect(HANOK_ZONE_ACOUSTICS.yard.environment).toBe('outdoor');

    const weatherVolumes: number[] = [];
    const backend: HanokAudioBackend = {
      configureAudioSession: () => true,
      createPlayer: (req) => {
        if (req.kind === 'weather') weatherVolumes.push(req.volume);
        return {
          setVolume: (v) => {
            if (req.kind === 'weather') weatherVolumes.push(v);
          },
          dispose: () => undefined,
        };
      },
    };

    const mixer = createHanokCrossfadeMixer({ initialZone: 'daecheongmaru', backend });
    expect(await mixer.setActiveWeather('rain', { volume: 1.0 })).toBe(true);
    // Indoor daecheongmaru: 1.0 * weatherChannel(0.65) * 0.35 = 0.2275
    expect(weatherVolumes[weatherVolumes.length - 1]).toBeCloseTo(0.65 * 0.35, 5);

    // Move daecheongmaru -> yard (outdoor 1.0x) with 400ms transition
    mixer.setZone('yard', 400);
    mixer.advanceTime(200);
    expect(mixer.getState().currentWeatherAttenuation).toBeCloseTo(0.675, 4);
    mixer.advanceTime(200);
    expect(mixer.getState().currentWeatherAttenuation).toBeCloseTo(1.0, 5);
    expect(weatherVolumes[weatherVolumes.length - 1]).toBeCloseTo(0.65 * 1.0, 5);

    // Move yard -> sarangbang (indoor 0.35x) immediately
    mixer.setZone('sarangbang', 0);
    expect(mixer.getState().currentWeatherAttenuation).toBeCloseTo(0.35, 5);
    expect(weatherVolumes[weatherVolumes.length - 1]).toBeCloseTo(0.65 * 0.35, 5);

    mixer.dispose();
  });

  it('recovers cleanly from phone-call interruptions, background transitions, and safe silent-mode fallbacks', async () => {
    expect(HANOK_AUDIO_SESSION_POLICY.playsInSilentModeIOS).toBe(true);
    expect(HANOK_AUDIO_SESSION_POLICY.shouldPlayInBackground).toBe(true);

    let sessionShouldSucceed = true;
    let sessionConfigCalls = 0;
    const silentFallbacks: string[] = [];
    const events: string[] = [];
    let latestBgmVol = -1;

    const backend: HanokAudioBackend = {
      configureAudioSession: async () => {
        sessionConfigCalls += 1;
        return sessionShouldSucceed;
      },
      createPlayer: (req) => ({
        setVolume: (v) => {
          if (req.kind === 'bgm') latestBgmVol = v;
        },
        pause: () => events.push(`pause:${req.id}`),
        resume: () => events.push(`resume:${req.id}`),
        dispose: () => events.push(`dispose:${req.id}`),
      }),
      onSilentFallback: (reason) => silentFallbacks.push(reason),
    };

    const mixer = createHanokCrossfadeMixer({
      initialZone: 'sarangbang',
      keepBackgroundPlayback: false,
      respectsHardwareSilentSwitch: true,
      backend,
    });

    expect(await mixer.playBgm('bgm_03_sarangbang_focus')).toBe(true);
    expect(await mixer.setActiveWeather('rain')).toBe(true);
    expect(await mixer.triggerSpatialFoley('tactile_wool_pat')).toBe(true);

    // 1. Phone call interruption pauses decks & zeros volume
    mixer.handleInterruptionBegin('phone_call');
    expect(mixer.getState().lifecycleState).toBe('interrupted');
    expect(mixer.getState().lastInterruptionReason).toBe('phone_call');
    expect(latestBgmVol).toBe(0);
    expect(events).toContain('pause:bgm_03_sarangbang_focus');

    // 2. Interruption ends -> reconfigures session, resumes decks with 800ms fade-in ramp
    const resumed = await mixer.handleInterruptionEnd({ shouldResume: true, fadeInMs: 800 });
    expect(resumed).toBe(true);
    expect(mixer.getState().lifecycleState).toBe('running');
    expect(events).toContain('resume:bgm_03_sarangbang_focus');
    expect(latestBgmVol).toBe(0); // fade-in starts softly at 0
    mixer.advanceTime(800);
    expect(latestBgmVol).toBeCloseTo(0.7 * 0.75, 5);

    // 3. Background pause & foreground recovery when keepBackgroundPlayback=false
    await mixer.handleAppStateChange('background');
    expect(mixer.getState().lifecycleState).toBe('background_paused');
    await mixer.handleAppStateChange('active');
    expect(mixer.getState().lifecycleState).toBe('running');
    mixer.advanceTime(800);
    expect(latestBgmVol).toBeCloseTo(0.7 * 0.75, 5);

    // 4. Hardware silent-mode safe fallback (0 throws, gains safely muted)
    mixer.setHardwareSilentMode(true);
    expect(mixer.getState().isSilentFallbackActive).toBe(true);
    expect(mixer.getState().lifecycleState).toBe('silent_fallback');
    expect(latestBgmVol).toBe(0);
    expect(silentFallbacks).toContain('hardware_silent_switch');

    // Recover from hardware silent switch
    mixer.setHardwareSilentMode(false);
    expect(mixer.getState().isSilentFallbackActive).toBe(false);
    expect(mixer.getState().lifecycleState).toBe('running');

    // 5. Audio session failure triggers safe silent fallback instead of crashing
    sessionShouldSucceed = false;
    mixer.handleInterruptionBegin('system_alarm');
    const recoveredAfterSessionFailure = await mixer.handleInterruptionEnd({ shouldResume: true });
    expect(recoveredAfterSessionFailure).toBe(false);
    expect(mixer.getState().isSilentFallbackActive).toBe(true);
    expect(silentFallbacks).toContain('audio_session_unavailable');
    expect(sessionConfigCalls).toBeGreaterThanOrEqual(4);

    mixer.dispose();
  });
});
