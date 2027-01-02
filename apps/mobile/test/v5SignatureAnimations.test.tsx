import { createRequire } from 'node:module';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const foleyCalls: string[] = [];

vi.mock('../src/audio/v5FoleyRegistry', () => ({
  playFoley: vi.fn(async (id: string) => {
    foleyCalls.push(id);
    return false;
  }),
}));

vi.mock('../src/ui/motion/reanimatedSafe', () => ({
  REANIMATED_RUNTIME_AVAILABLE: true,
  ReanimatedView: ({ children, testID, style }: Record<string, unknown>) =>
    React.createElement(
      'div',
      {
        'data-reanimated': 'view',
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

vi.mock('react-native', () => {
  const mk =
    (tag: string) =>
    ({ children, testID, style, numberOfLines }: Record<string, unknown>) =>
      React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-number-of-lines': numberOfLines !== undefined ? String(numberOfLines) : undefined,
          style: Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : (style as React.CSSProperties),
        },
        children as React.ReactNode,
      );
  return {
    Image: mk('img'),
    View: mk('div'),
    Text: mk('span'),
    Pressable: mk('button'),
    StyleSheet: { create: <T,>(s: T) => s },
  };
});

import {
  DIORAMA_SCALE_MAX_RATIO,
  DIORAMA_SCALE_MIN_RATIO,
  DOTOLRYEONG_VISUAL_CANON,
  DioramaCharacter,
  WHISPER_MAX_FONT_SIZE,
  WHISPER_MAX_LINES,
  computeDioramaCharacterWidth,
} from '../src/v5/components/DioramaCharacter';
import {
  HONEY_SIRUTTEOK_TOTAL_MS,
  HoneySirutteokAction,
  advanceHoneySirutteokBeat,
  type HoneySirutteokBeat,
} from '../src/v5/components/HoneySirutteokAction';
import {
  GATE_DEPARTURE_TOTAL_MS,
  GateDepartureAction,
  advanceGateDepartureBeat,
  createInitialGateDepartureState,
} from '../src/v5/components/GateDepartureAction';
import {
  PersimmonRack,
  advancePersimmonDrying,
  rescuePersimmonsFromRain,
} from '../src/v5/components/PersimmonRack';

describe('v5.0 Task 6 — 24–28% Diorama Scale & 5 Signature Interactive Animations', () => {
  beforeEach(() => {
    foleyCalls.length = 0;
  });

  it('locks DioramaCharacter width strictly within 24–28% on both 360dp and 412dp, whisper <=1 line & <=14sp, and 도톨령 acorn hat canon', () => {
    expect(DIORAMA_SCALE_MIN_RATIO).toBe(0.24);
    expect(DIORAMA_SCALE_MAX_RATIO).toBe(0.28);

    for (const vp of [360, 412]) {
      const wDefault = computeDioramaCharacterWidth(vp);
      const wClampedLow = computeDioramaCharacterWidth(vp, 0.1);
      const wClampedHigh = computeDioramaCharacterWidth(vp, 0.55);
      expect(wDefault / vp).toBeGreaterThanOrEqual(0.24);
      expect(wDefault / vp).toBeLessThanOrEqual(0.28);
      expect(wClampedLow / vp).toBeCloseTo(0.24, 4);
      expect(wClampedHigh / vp).toBeCloseTo(0.28, 4);
    }

    // 도톨령 canon lock
    expect(DOTOLRYEONG_VISUAL_CANON.hatType).toBe('chestnut_knit_acorn_hat');
    expect(DOTOLRYEONG_VISUAL_CANON.hatPrimaryHex).toBe('#8C5A37');
    expect(DOTOLRYEONG_VISUAL_CANON.hatRimHex).toBe('#6D4326');
    expect(DOTOLRYEONG_VISUAL_CANON.hasSprout).toBe(false);
    expect(DOTOLRYEONG_VISUAL_CANON.hasCheeks).toBe(false);
    expect(DOTOLRYEONG_VISUAL_CANON.hasArms).toBe(false);

    // Whisper caption <= 1 line, <= 14sp
    expect(WHISPER_MAX_LINES).toBe(1);
    expect(WHISPER_MAX_FONT_SIZE).toBeLessThanOrEqual(14);

    const html = renderToStaticMarkup(
      React.createElement(DioramaCharacter, {
        characterId: 'dotolryeong',
        viewportWidth: 360,
        whisperText: '처마 아래 곶감이 잘 익고 있어요.',
      }),
    );
    expect(html).toContain('data-testid="diorama-character-dotolryeong"');
    expect(html).toContain('data-testid="diorama-character-nametag"');
    expect(html).toContain('data-testid="diorama-whisper-caption"');
    expect(html).toContain('data-number-of-lines="1"');
    expect(html).toContain('font-size:13px');
  });

  it('transitions HoneySirutteokAction cleanly across beats 0 -> 1 -> 2 -> 3 -> done (~2.8s)', () => {
    expect(HONEY_SIRUTTEOK_TOTAL_MS).toBeGreaterThanOrEqual(2500);
    expect(HONEY_SIRUTTEOK_TOTAL_MS).toBeLessThanOrEqual(3100);

    let beat: HoneySirutteokBeat = 0;
    const sequence: HoneySirutteokBeat[] = [beat];
    for (let i = 0; i < 4; i++) {
      beat = advanceHoneySirutteokBeat(beat);
      sequence.push(beat);
    }
    expect(sequence).toEqual([0, 1, 2, 3, 'done']);
    expect(advanceHoneySirutteokBeat('done')).toBe('done');

    const html = renderToStaticMarkup(
      React.createElement(HoneySirutteokAction, { initialBeat: 2 }),
    );
    expect(html).toContain('data-testid="honey-sirutteok-action"');
    expect(html).toContain('꿀시루떡');
  });

  it('opens wooden double doors in GateDepartureAction (~3.4s) and sets trip.active=true', () => {
    expect(GATE_DEPARTURE_TOTAL_MS).toBeGreaterThanOrEqual(3100);
    expect(GATE_DEPARTURE_TOTAL_MS).toBeLessThanOrEqual(3700);

    let st = createInitialGateDepartureState('poksom', 'gyeongju');
    expect(st.trip.active).toBe(false);
    expect(st.doubleDoorOpen).toBe(false);

    st = advanceGateDepartureBeat(st, 1_700_000_000_000); // beat 1
    st = advanceGateDepartureBeat(st, 1_700_000_001_000); // beat 2 -> double doors creak open!
    expect(st.doubleDoorOpen).toBe(true);
    expect(st.trip.active).toBe(false);

    st = advanceGateDepartureBeat(st, 1_700_000_002_000); // beat 3 -> departed!
    expect(st.trip.active).toBe(true);
    expect(st.trip.companion).toBe('poksom');
    expect(st.trip.destination).toBe('gyeongju');

    // M-01: Re-mounting GateDepartureAction with active trip preserves departed state
    const activeGateHtml = renderToStaticMarkup(
      React.createElement(GateDepartureAction, {
        companion: 'poksom',
        destination: 'gyeongju',
        initialTrip: st.trip,
      }),
    );
    expect(activeGateHtml).toContain('나들이 중이에요');
  });

  it('advances PersimmonRack stages 1->4 with clear 2x / wind 1.5x, pauses cleanly on missed rain (0 punishment), and rewards rain-rescue swipe', () => {
    const rack = { stage: 1 as const, dryingProgress: 0, pausedForRain: false, bonusIngredients: 0 };

    // Clear 2x advances faster than fog 1x
    const afterClear = advancePersimmonDrying(rack, 10, 'clear', null);
    const afterWind = advancePersimmonDrying(rack, 10, 'wind', null);
    const afterFog = advancePersimmonDrying(rack, 10, 'fog', null);
    expect(afterClear.dryingProgress).toBeGreaterThan(afterWind.dryingProgress);
    expect(afterWind.dryingProgress).toBeGreaterThan(afterFog.dryingProgress);

    // Drying all the way to stage 4
    let progressing = afterClear;
    for (let i = 0; i < 6; i++) {
      progressing = advancePersimmonDrying(progressing, 12, 'clear', null);
    }
    expect(progressing.stage).toBe(4);
    expect(progressing.dryingProgress).toBe(100);

    // Missed rain: pauses cleanly with ZERO progress/stage loss
    const mid = advancePersimmonDrying(rack, 20, 'clear', null);
    const paused = advancePersimmonDrying(mid, 12, 'rain', null);
    expect(paused.pausedForRain).toBe(true);
    expect(paused.stage).toBe(mid.stage);
    expect(paused.dryingProgress).toBe(mid.dryingProgress);

    // H-05: Rain-rescue swipe grants +1 bonus ingredient ONCE per day (spamming same day grants 0 extra!)
    const rescued = rescuePersimmonsFromRain(paused, true, '2027-01-02');
    expect(rescued.pausedForRain).toBe(false);
    expect(rescued.bonusIngredients).toBe(1);
    expect(rescued.lastRainRescueDayKey).toBe('2027-01-02');

    const spammedSameDay = rescuePersimmonsFromRain(rescued, true, '2027-01-02');
    expect(spammedSameDay.bonusIngredients).toBe(1);

    const nextDayRescue = rescuePersimmonsFromRain(rescued, true, '2027-01-03');
    expect(nextDayRescue.bonusIngredients).toBe(2);

    const html = renderToStaticMarkup(
      React.createElement(PersimmonRack, {
        persimmon: paused,
        realWeather: 'rain',
        manualWeatherPreview: null,
        dayKey: '2027-01-02',
        onChangePersimmon: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="persimmon-rack"');
    expect(html).toContain('data-testid="persimmon-rain-rescue-btn"');
  });
});
