// Phase 5 낮·밤 한옥 오프라인 오디오 & 촉각 햅틱 코레오그래피 엔진 (Fail-before-fix TDD).
// - 6대 시그니처 낮·밤 리추얼 정본(tea_pour · brush_pet · bojagi_tie · ink_grind · hanji_line · night_ambience)
// - quietMode(음량 0 · 햅틱 차단 · 고요 고정) · reduceMotion(pulseCount <= 1 · visualRipple: false)
// - 단일 세션 토큰(sessionId) · 빠른 연타 경합(이중 재생/이중 햅틱/리소스 누수 0건) · 멱등 stopAll()/dispose()
// - K3 109 위기 가드 발동 시 즉시 stopAll() · 취침 타이머(10m/20m/30m/off) 종료 전 60초 완만 감쇠 커브
// - 손상 입력(NaN/Infinity/-1/1e16/미지 ID/__proto__ 프로토타입 오염) Fail-Closed 방어
// - 실앱 배선(GameApp ↔ Phase1RaisingShell ↔ MaruHomeView · BojagiOutingView · NightInkstoneRitualView · NightHanjiSlumberView)
// - 정책(네트워크 0 · 금지어/느낌표/EN 한글 혼입 0 · KO/EN 대칭 i18n)
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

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
    ({ children, testID, style, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      const a11yState = rest.accessibilityState as { selected?: boolean; disabled?: boolean } | undefined;
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-min-height': flat.minHeight !== undefined ? String(flat.minHeight) : undefined,
          'data-min-width': flat.minWidth !== undefined ? String(flat.minWidth) : undefined,
          'data-selected': a11yState?.selected !== undefined ? String(a11yState.selected) : undefined,
          'data-disabled': a11yState?.disabled !== undefined ? String(a11yState.disabled) : undefined,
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
    interpolate() {
      return this.val;
    }
  }
  const noopAnim = () => ({ start: () => undefined, stop: () => undefined });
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
      loop: noopAnim,
    },
    Easing: {
      sin: (t: number) => t,
      cubic: (t: number) => t,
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
      absoluteFillObject: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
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

import { setLanguagePref } from '../src/i18n';
import { en } from '../src/i18n/en';
import { ko } from '../src/i18n/ko';
import {
  attachNightSoundscapeChoreographer,
  nightSoundscape,
} from '../src/screens/phase2/phase2Sensory';
import {
  MIN_RITUAL_COOLDOWN_MS,
  NIGHT_AMBIENCE_CATALOG,
  NIGHT_AMBIENCE_CROSSFADE_MS,
  NIGHT_AMBIENCE_FADE_IN_MS,
  NIGHT_AMBIENCE_FADE_OUT_MS,
  NIGHT_AMBIENCE_MODES,
  RITUAL_CHOREOGRAPHY_CATALOG,
  RITUAL_CHOREOGRAPHY_IDS,
  RITUAL_CHOREOGRAPHY_LIST,
  SLEEP_TIMER_ATTENUATION_WINDOW_MS,
  SLEEP_TIMER_CATALOG,
  SLEEP_TIMER_OPTIONS,
  computeSleepTimerGainFactor,
  createInitialPhase1RaisingState,
  createPhase1RaisingStore,
  createRitualChoreographer,
  evaluateSleepTimerState,
  isNightAmbienceMode,
  isRitualChoreographyId,
  isSafeRitualEpochMs,
  isSleepTimerOption,
  planRitualChoreography,
  toNightAmbientId,
  toRitualAmbienceMode,
  type KeyValueStore,
  type RitualAmbienceHandle,
  type RitualAudioHandle,
  type RitualHapticPulse,
} from '../src/raising';
import { Phase1RaisingShell } from '../src/screens/phase1/Phase1RaisingShell';
import { NightHanjiSlumberView } from '../src/screens/phase2/NightHanjiSlumberView';
import { NightInkstoneRitualView } from '../src/screens/phase2/NightInkstoneRitualView';

const APP_DIR = path.resolve(__dirname, '..');

const FORBIDDEN_COPY_RE =
  /[!！]|힐링|치유|명상|마음\s*건강|스트레스|불안|우울|감정|일기|아이들|어린이|키즈|다마고치|인공지능|방치형|최초|유일|1위|최고의|완전\s*무료|어디로도|죄책감|벌칙|스트릭|연속\s*기록|놓쳤|배고파|포만감|\b(?:zen|relax(?:ing|ation)?|therapy|mental\s+health|mood|journal(?:ing)?|kids|children|tamagotchi|finch|calm|AI|never|guilt(?:y)?|penalt(?:y|ies)?|punish(?:ment|ing|ed)?|streaks?|suicide|self-?harm|helpline|crisis|hotline|lifeline)\b/i;
const HANGUL_RE = /[가-힣]/;
const NETWORK_RE = /https?:\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|AD_ID|IDFA/i;

function makeMemoryStorage(): KeyValueStore {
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

function makeFakeClock(initialMs = 1_767_100_000_000) {
  let nowMs = initialMs;
  let nextId = 1;
  const timers = new Map<number, { fireAt: number; fn: () => void; intervalMs: number | null }>();

  return {
    now: () => nowMs,
    setTimeout: (fn: () => void, ms: number) => {
      const id = nextId++;
      timers.set(id, { fireAt: nowMs + Math.max(0, ms), fn, intervalMs: null });
      return id as unknown as ReturnType<typeof setTimeout>;
    },
    clearTimeout: (handle: ReturnType<typeof setTimeout>) => {
      timers.delete(handle as unknown as number);
    },
    setInterval: (fn: () => void, ms: number) => {
      const id = nextId++;
      const step = Math.max(1, ms);
      timers.set(id, { fireAt: nowMs + step, fn, intervalMs: step });
      return id as unknown as ReturnType<typeof setInterval>;
    },
    clearInterval: (handle: ReturnType<typeof setInterval>) => {
      timers.delete(handle as unknown as number);
    },
    advance(deltaMs: number) {
      const target = nowMs + deltaMs;
      while (true) {
        let earliestId: number | null = null;
        let earliestAt = Infinity;
        for (const [id, t] of timers.entries()) {
          if (t.fireAt <= target && t.fireAt < earliestAt) {
            earliestAt = t.fireAt;
            earliestId = id;
          }
        }
        if (earliestId === null) break;
        const entry = timers.get(earliestId);
        if (!entry) break;
        nowMs = entry.fireAt;
        if (entry.intervalMs !== null) {
          entry.fireAt = nowMs + entry.intervalMs;
        } else {
          timers.delete(earliestId);
        }
        entry.fn();
      }
      nowMs = target;
    },
    pendingCount: () => timers.size,
  };
}

afterEach(() => {
  setLanguagePref('ko');
  vi.restoreAllMocks();
});

describe('1. Phase 5 6대 시그니처 낮·밤 리추얼 정본 · 정책 · 금지어 0건', () => {
  it('6대 리추얼(낮 3종 · 밤 3종)과 밤 배경음 3모드 · 페이드 상수 · 취침 타이머 정본이 완비되어 있다', () => {
    expect(RITUAL_CHOREOGRAPHY_IDS).toEqual([
      'tea_pour',
      'brush_pet',
      'bojagi_tie',
      'ink_grind',
      'hanji_line',
      'night_ambience',
    ]);
    expect(RITUAL_CHOREOGRAPHY_LIST).toHaveLength(6);

    const dayRituals = RITUAL_CHOREOGRAPHY_LIST.filter((r) => r.domain === 'day');
    const nightRituals = RITUAL_CHOREOGRAPHY_LIST.filter((r) => r.domain === 'night');
    expect(dayRituals.map((r) => r.id)).toEqual(['tea_pour', 'brush_pet', 'bojagi_tie']);
    expect(nightRituals.map((r) => r.id)).toEqual(['ink_grind', 'hanji_line', 'night_ambience']);

    // 박자 구조 검증
    expect(RITUAL_CHOREOGRAPHY_CATALOG.tea_pour.pulses).toHaveLength(3);
    expect(RITUAL_CHOREOGRAPHY_CATALOG.brush_pet.pulses).toHaveLength(2);
    expect(RITUAL_CHOREOGRAPHY_CATALOG.bojagi_tie.pulses).toHaveLength(2);
    expect(RITUAL_CHOREOGRAPHY_CATALOG.ink_grind.pulses).toHaveLength(1);
    expect(RITUAL_CHOREOGRAPHY_CATALOG.hanji_line.pulses).toHaveLength(1);
    expect(RITUAL_CHOREOGRAPHY_CATALOG.night_ambience.pulses).toHaveLength(1);

    // 모든 쿨다운 >= 250ms
    for (const spec of RITUAL_CHOREOGRAPHY_LIST) {
      expect(spec.cooldownMs).toBeGreaterThanOrEqual(MIN_RITUAL_COOLDOWN_MS);
      expect(spec.cooldownMs).toBeGreaterThanOrEqual(250);
    }

    // 밤 배경음 3모드 · 페이드 타이밍 · 취침 타이머 정본
    expect(NIGHT_AMBIENCE_MODES).toEqual(['eaves_rain', 'bamboo_wind', 'silence']);
    expect(NIGHT_AMBIENCE_FADE_IN_MS).toBe(1200);
    expect(NIGHT_AMBIENCE_CROSSFADE_MS).toBe(800);
    expect(NIGHT_AMBIENCE_FADE_OUT_MS).toBe(1000);
    expect(SLEEP_TIMER_ATTENUATION_WINDOW_MS).toBe(60_000);
    expect(SLEEP_TIMER_OPTIONS).toEqual(['off', '10m', '20m', '30m']);
    expect(SLEEP_TIMER_CATALOG['10m'].durationMs).toBe(600_000);
    expect(SLEEP_TIMER_CATALOG['20m'].durationMs).toBe(1_200_000);
    expect(SLEEP_TIMER_CATALOG['30m'].durationMs).toBe(1_800_000);
    expect(SLEEP_TIMER_CATALOG.off.durationMs).toBe(0);
    expect(NIGHT_AMBIENCE_CATALOG.silence.targetGain).toBe(0);

    // NightAmbientId('quiet') <-> NightAmbienceMode('silence') 양방향 정합
    expect(toRitualAmbienceMode('quiet')).toBe('silence');
    expect(toRitualAmbienceMode('eaves_rain')).toBe('eaves_rain');
    expect(toRitualAmbienceMode('bamboo_wind')).toBe('bamboo_wind');
    expect(toNightAmbientId('silence')).toBe('quiet');
    expect(toNightAmbientId('eaves_rain')).toBe('eaves_rain');
  });

  it('정본 JSON · 엔진 · KO/EN i18n에 금지어 · 느낌표 · EN 한글 혼입 · 네트워크 요청이 0건이다', () => {
    const dataRaw = readFileSync(path.join(APP_DIR, 'src/raising/ritualChoreography.data.json'), 'utf8');
    const engineRaw = readFileSync(path.join(APP_DIR, 'src/raising/ritualChoreography.ts'), 'utf8');
    expect(dataRaw).not.toMatch(NETWORK_RE);
    expect(engineRaw).not.toMatch(NETWORK_RE);

    for (const spec of RITUAL_CHOREOGRAPHY_LIST) {
      expect(spec.koLabel).not.toMatch(FORBIDDEN_COPY_RE);
      expect(spec.koDescription).not.toMatch(FORBIDDEN_COPY_RE);
      expect(spec.enLabel).not.toMatch(FORBIDDEN_COPY_RE);
      expect(spec.enDescription).not.toMatch(FORBIDDEN_COPY_RE);
      expect(spec.enLabel).not.toMatch(HANGUL_RE);
      expect(spec.enDescription).not.toMatch(HANGUL_RE);
    }

    for (const mode of NIGHT_AMBIENCE_MODES) {
      const m = NIGHT_AMBIENCE_CATALOG[mode];
      expect(m.koLabel).not.toMatch(FORBIDDEN_COPY_RE);
      expect(m.enLabel).not.toMatch(FORBIDDEN_COPY_RE);
      expect(m.enLabel).not.toMatch(HANGUL_RE);
    }

    const koKeys = Object.keys(ko).filter((k) => k.startsWith('phase5.'));
    const enKeys = Object.keys(en).filter((k) => k.startsWith('phase5.'));
    expect(koKeys.length).toBeGreaterThanOrEqual(8);
    expect(koKeys.sort()).toEqual(enKeys.sort());

    for (const k of koKeys) {
      const kv = ko[k as keyof typeof ko];
      const ev = en[k as keyof typeof en];
      expect(kv, `ko:${k}`).not.toMatch(FORBIDDEN_COPY_RE);
      expect(ev, `en:${k}`).not.toMatch(FORBIDDEN_COPY_RE);
      expect(ev, `en:${k}`).not.toMatch(HANGUL_RE);
    }
  });
});

describe('2. quietMode · reduceMotion 억제 불변량', () => {
  it('quietMode === true이면 오디오 게인 0 · 햅틱 완전 차단 · 시각 파동 억제 · 배경음 고요 고정을 강제한다', () => {
    for (const id of RITUAL_CHOREOGRAPHY_IDS) {
      const plan = planRitualChoreography(id, { quietMode: true, reduceMotion: false });
      expect(plan).not.toBeNull();
      expect(plan!.audioEnabled).toBe(false);
      expect(plan!.hapticsEnabled).toBe(false);
      expect(plan!.gain).toBe(0);
      expect(plan!.pulseCount).toBe(0);
      expect(plan!.pulses).toEqual([]);
      expect(plan!.visualRipple).toBe(false);
    }

    const clock = makeFakeClock();
    const hapticsFired: RitualHapticPulse[] = [];
    const audioStarted: string[] = [];
    const ambienceCreated: string[] = [];

    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      dispatchHaptic: (p) => {
        hapticsFired.push(p);
        return true;
      },
      playOneshotAudio: (profile) => {
        audioStarted.push(profile.id);
        return { dispose: vi.fn() };
      },
      createAmbienceStream: (mode) => {
        ambienceCreated.push(mode);
        return { fadeTo: vi.fn(), setVolume: vi.fn(), stopImmediate: vi.fn() };
      },
    });

    const trig = choreo.triggerRitual('tea_pour', { quietMode: true });
    expect(trig.accepted).toBe(false);
    expect(trig.reason).toBe('quiet_mode');
    expect(trig.gain).toBe(0);
    expect(trig.pulseCount).toBe(0);

    const amb = choreo.setNightAmbience('eaves_rain', { quietMode: true });
    expect(amb.activeMode).toBe('silence');
    expect(hapticsFired).toHaveLength(0);
    expect(audioStarted).toHaveLength(0);
    expect(ambienceCreated).toHaveLength(0);
  });

  it('reduceMotion === true이면 다중 펄스 버스트를 단일 미세 펄스(pulseCount <= 1)로 평탄화하고 visualRipple을 억제한다', () => {
    for (const id of ['tea_pour', 'brush_pet', 'bojagi_tie', 'ink_grind', 'hanji_line'] as const) {
      const normal = planRitualChoreography(id, { quietMode: false, reduceMotion: false });
      const reduced = planRitualChoreography(id, { quietMode: false, reduceMotion: true });
      expect(normal).not.toBeNull();
      expect(reduced).not.toBeNull();
      expect(reduced!.pulseCount).toBeLessThanOrEqual(1);
      expect(reduced!.pulses.length).toBeLessThanOrEqual(1);
      expect(reduced!.visualRipple).toBe(false);
    }

    // 실제 실행에서도 tea_pour 3-박자가 1회 이하 펄스 + visualRipple 0건으로 평탄화됨
    const clock = makeFakeClock();
    const pulses: RitualHapticPulse[] = [];
    const ripples: boolean[] = [];
    const choreo = createRitualChoreographer({
      platform: () => 'android',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      isReduceMotion: () => true,
      dispatchHaptic: (p) => {
        pulses.push(p);
        return true;
      },
      playOneshotAudio: () => ({ dispose: vi.fn() }),
      onVisualRipple: (ev) => ripples.push(ev.active),
    });

    const res = choreo.triggerRitual('tea_pour', { reduceMotion: true });
    clock.advance(2000);
    expect(res.accepted).toBe(true);
    expect(pulses.length).toBeLessThanOrEqual(1);
    expect(ripples).toEqual([]);
    expect(clock.pendingCount()).toBe(0);
  });
});

describe('3. 단일 세션 토큰 · 빠른 연타 경합 · 멱등 stopAll/dispose · 누수 0건', () => {
  it('빠른 연속 탭 및 리추얼 교차 전환 시 이전 예약 펄스·오디오를 취소해 이중 재생·이중 햅틱·리소스 누수가 0건이다', () => {
    const clock = makeFakeClock();
    const hapticLog: Array<{ phase: string; at: number }> = [];
    const disposeCounts: number[] = [];

    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      dispatchHaptic: (p) => {
        hapticLog.push({ phase: p.phase, at: clock.now() });
        return true;
      },
      playOneshotAudio: () => {
        let count = 0;
        const idx = disposeCounts.length;
        disposeCounts.push(0);
        const handle: RitualAudioHandle = {
          dispose: () => {
            count += 1;
            disposeCounts[idx] = count;
          },
        };
        return handle;
      },
    });

    // 1) tea_pour(3-박자: 0ms, 140ms, 310ms) 시작
    const first = choreo.triggerRitual('tea_pour');
    expect(first.accepted).toBe(true);
    expect(hapticLog).toHaveLength(1);
    expect(hapticLog[0]!.phase).toBe('pour_start');

    // 2) 50ms 뒤 같은 tea_pour 연타 -> 쿨다운(420ms)으로 차단(이중 재생 0건)
    clock.advance(50);
    const spam = choreo.triggerRitual('tea_pour');
    expect(spam.accepted).toBe(false);
    expect(spam.reason).toBe('cooldown');
    expect(disposeCounts).toHaveLength(1);

    // 3) 40ms 뒤(총 90ms, 2·3박자 발화 전) 다른 리추얼 bojagi_tie 전환 -> tea_pour 잔여 펄스·오디오 즉시 해제
    clock.advance(40);
    const switched = choreo.triggerRitual('bojagi_tie');
    expect(switched.accepted).toBe(true);
    expect(switched.sessionId).toBeGreaterThan(first.sessionId);
    expect(disposeCounts[0]).toBe(1); // 이전 오디오 정확히 1회 멱등 dispose

    // 4) 충분한 시간 경과 후 tea_pour 2·3박자는 절대 발화하지 않고 bojagi_tie 2박자만 완료됨
    clock.advance(2000);
    const phases = hapticLog.map((h) => h.phase);
    expect(phases).toEqual(['pour_start', 'cloth_gather', 'knot_tuck']);
    expect(disposeCounts).toEqual([1, 1]);
    expect(clock.pendingCount()).toBe(0);
    expect(choreo.getState().activePulseTimerCount).toBe(0);
    expect(choreo.getState().activeOneshotCount).toBe(0);
  });

  it('밤 배경음 페이드인(1200ms)·크로스페이드(800ms)·페이드아웃(1000ms)과 멱등 stopAll()/dispose()를 보장한다', () => {
    const clock = makeFakeClock();
    const events: string[] = [];
    const stopCounts = new Map<string, number>();

    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      createAmbienceStream: (mode) => {
        const key = `${mode}#${events.length}`;
        stopCounts.set(key, 0);
        const handle: RitualAmbienceHandle = {
          fadeTo: (vol, durationMs, onDone) => {
            events.push(`fade:${mode}:${vol.toFixed(2)}:${durationMs}`);
            clock.setTimeout(() => onDone?.(), durationMs);
          },
          setVolume: (vol) => {
            events.push(`vol:${mode}:${vol.toFixed(2)}`);
          },
          stopImmediate: () => {
            stopCounts.set(key, (stopCounts.get(key) ?? 0) + 1);
            events.push(`stop:${mode}`);
          },
        };
        return handle;
      },
    });

    // silence -> eaves_rain: 1,200ms fade-in
    choreo.setNightAmbience('eaves_rain');
    expect(events).toContain(`fade:eaves_rain:0.24:${NIGHT_AMBIENCE_FADE_IN_MS}`);

    // 같은 모드 재선택: 멱등 no-op (이중 생성 0건)
    const countBefore = events.length;
    choreo.setNightAmbience('eaves_rain');
    expect(events.length).toBe(countBefore);

    // eaves_rain -> bamboo_wind: 800ms crossfade
    choreo.setNightAmbience('bamboo_wind');
    expect(events).toContain(`fade:eaves_rain:0.00:${NIGHT_AMBIENCE_CROSSFADE_MS}`);
    expect(events).toContain(`fade:bamboo_wind:0.22:${NIGHT_AMBIENCE_CROSSFADE_MS}`);
    clock.advance(800);
    expect(choreo.getState().activeAmbience).toBe('bamboo_wind');

    // bamboo_wind -> silence: 1,000ms fade-out
    choreo.setNightAmbience('silence');
    expect(events).toContain(`fade:bamboo_wind:0.00:${NIGHT_AMBIENCE_FADE_OUT_MS}`);
    clock.advance(1000);
    expect(choreo.getState().activeAmbience).toBe('silence');

    // stopAll / dispose 다회 호출 멱등성 & dispose 후 Fail-Closed
    choreo.stopAll();
    choreo.stopAll();
    choreo.dispose();
    choreo.dispose();
    expect(choreo.getState().disposed).toBe(true);
    expect(choreo.getState().activeAmbienceHandleCount).toBe(0);
    expect(clock.pendingCount()).toBe(0);

    for (const c of stopCounts.values()) {
      expect(c).toBeLessThanOrEqual(1);
    }

    const afterDispose = choreo.triggerRitual('tea_pour');
    expect(afterDispose.accepted).toBe(false);
    expect(afterDispose.reason).toBe('disposed');
  });
});

describe('4. K3 109 위기 가드 즉시 stopAll() & 취침 타이머 60초 감쇠 커브', () => {
  it('K3 위기 가드 발동 시 진행 중인 리추얼 펄스·오디오·밤 배경음·취침 타이머를 즉시 0ms 정지한다', () => {
    const clock = makeFakeClock();
    const hapticLog: string[] = [];
    let ambienceStopped = 0;
    let oneshotDisposed = 0;

    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      dispatchHaptic: (p) => {
        hapticLog.push(p.phase);
        return true;
      },
      playOneshotAudio: () => ({
        dispose: () => {
          oneshotDisposed += 1;
        },
      }),
      createAmbienceStream: () => ({
        fadeTo: vi.fn(),
        setVolume: vi.fn(),
        stopImmediate: () => {
          ambienceStopped += 1;
        },
      }),
    });

    choreo.setNightAmbience('eaves_rain');
    choreo.setSleepTimer('20m');
    choreo.triggerRitual('tea_pour');
    expect(choreo.getState().activeAmbience).toBe('eaves_rain');
    expect(choreo.getState().sleepTimerActive).toBe(true);

    // K3 위기 발동 -> 즉시 모든 감각 정지
    choreo.onCrisisGuardTriggered();
    expect(choreo.getState().quietMode).toBe(true);
    expect(choreo.getState().activeAmbience).toBe('silence');
    expect(choreo.getState().sleepTimerActive).toBe(false);
    expect(choreo.getState().activePulseTimerCount).toBe(0);
    expect(choreo.getState().activeOneshotCount).toBe(0);
    expect(choreo.getState().activeAmbienceHandleCount).toBe(0);
    expect(ambienceStopped).toBe(1);
    expect(oneshotDisposed).toBe(1);
    expect(clock.pendingCount()).toBe(0);

    // 이후 시간 진행 및 리추얼 재시도에도 0발화
    clock.advance(5000);
    expect(hapticLog).toEqual(['pour_start']);
    expect(choreo.triggerRitual('ink_grind').reason).toBe('quiet_mode');
  });

  it('취침 타이머(10m/20m/30m)는 종료 60초 전부터 단조 완만 감쇠 커브를 그리며 0초에 고요로 정지한다', () => {
    expect(computeSleepTimerGainFactor(120_000)).toBe(1);
    expect(computeSleepTimerGainFactor(60_000)).toBe(1);
    const f45 = computeSleepTimerGainFactor(45_000);
    const f30 = computeSleepTimerGainFactor(30_000);
    const f15 = computeSleepTimerGainFactor(15_000);
    const f5 = computeSleepTimerGainFactor(5_000);
    const f0 = computeSleepTimerGainFactor(0);
    expect(f45).toBeLessThan(1);
    expect(f45).toBeGreaterThan(f30);
    expect(f30).toBeCloseTo(0.5, 2);
    expect(f30).toBeGreaterThan(f15);
    expect(f15).toBeGreaterThan(f5);
    expect(f5).toBeGreaterThan(0);
    expect(f0).toBe(0);

    // 런타임 통합: 10m 타이머 설정 후 9분(잔여 60초) -> 9분30초(잔여 30초, 절반 음량) -> 10분(만료 -> silence)
    const clock = makeFakeClock();
    const volumes: number[] = [];
    let stopped = false;

    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      createAmbienceStream: () => ({
        fadeTo: vi.fn(),
        setVolume: (v) => volumes.push(v),
        stopImmediate: () => {
          stopped = true;
        },
      }),
    });

    choreo.setNightAmbience('eaves_rain');
    const started = choreo.setSleepTimer('10m');
    expect(started.active).toBe(true);
    expect(started.durationMs).toBe(600_000);

    // 9분 30초 경과 -> 잔여 30초 -> targetGain(0.24) * 0.5 ≈ 0.12
    clock.advance(570_000);
    const midSnap = choreo.tickSleepTimer();
    expect(midSnap.gainFactor).toBeCloseTo(0.5, 2);
    expect(volumes.some((v) => v > 0.08 && v < 0.16)).toBe(true);

    // 30초 더 경과(총 10분) -> 만료 & 고요 전환 & 인터벌 정리
    clock.advance(31_000);
    expect(choreo.getState().activeAmbience).toBe('silence');
    expect(choreo.getState().sleepTimerActive).toBe(false);
    expect(stopped).toBe(true);
    expect(clock.pendingCount()).toBe(0);
  });
});

describe('5. 손상 입력(NaN · Infinity · 1e16 · __proto__ · 미지 ID) Fail-Closed 방어', () => {
  it('프로토타입 오염 키 · 미지 리추얼/모드 · 비정상 타임스탬프를 크래시 없이 Fail-Closed 처리한다', () => {
    const evilKeys = ['__proto__', 'constructor', 'toString', 'valueOf', 'prototype', '', null, undefined, 42, {}];
    for (const bad of evilKeys) {
      expect(isRitualChoreographyId(bad)).toBe(false);
      expect(isNightAmbienceMode(bad)).toBe(false);
      expect(isSleepTimerOption(bad)).toBe(false);
      expect(planRitualChoreography(bad)).toBeNull();
      expect(toRitualAmbienceMode(bad)).toBe('silence');
    }

    const badTimestamps = [NaN, Infinity, -Infinity, -1, 1e16, Number.MAX_VALUE, '123' as unknown as number];
    for (const ts of badTimestamps) {
      expect(isSafeRitualEpochMs(ts)).toBe(false);
      expect(computeSleepTimerGainFactor(ts)).toBe(0);
      const snap = evaluateSleepTimerState({ option: '10m', startedAtMs: 1_000_000, nowMs: ts });
      expect(snap.active).toBe(false);
      expect(snap.gainFactor).toBe(0);
    }

    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      dispatchHaptic: vi.fn(() => true),
      playOneshotAudio: vi.fn(() => ({ dispose: vi.fn() })),
    });

    for (const bad of evilKeys) {
      const r = choreo.triggerRitual(bad);
      expect(r.accepted).toBe(false);
      expect(r.reason).toBe('unknown_ritual');
    }
    for (const ts of badTimestamps) {
      const r = choreo.triggerRitual('tea_pour', { nowMs: ts });
      expect(r.accepted).toBe(false);
      expect(r.reason).toBe('invalid_timestamp');
    }
    expect(choreo.setNightAmbience('__proto__').activeMode).toBe('silence');
    expect(choreo.setSleepTimer('__proto__').option).toBe('off');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    choreo.dispose();
  });
});

describe('6. 실제 앱 배선(GameApp ↔ Phase1RaisingShell ↔ 낮·밤 뷰) & 이중 햅틱 0건 검증', () => {
  it('GameApp · Phase1RaisingShell · MaruHomeView · BojagiOutingView · NightInkstoneRitualView · NightHanjiSlumberView에 단일 코레오그래퍼가 실배선된다', () => {
    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    const shellSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase1/Phase1RaisingShell.tsx'), 'utf8');
    const maruSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase1/MaruHomeView.tsx'), 'utf8');
    const sheetSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase1/RefreshmentCareSheet.tsx'), 'utf8');
    const bojagiSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase1/BojagiOutingView.tsx'), 'utf8');
    const inkstoneSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase2/NightInkstoneRitualView.tsx'), 'utf8');
    const slumberSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase2/NightHanjiSlumberView.tsx'), 'utf8');

    // GameApp -> Phase1RaisingShell 사운드/햅틱 설정 & K3 즉시 차단 연동
    expect(gameAppSrc).toContain('audioEnabled={meta.sound.soundEnabled}');
    expect(gameAppSrc).toContain('hapticsEnabled={meta.sound.hapticsEnabled}');
    expect(gameAppSrc).toContain('ritualChoreographer.onCrisisGuardTriggered()');

    // Phase1RaisingShell: createRitualChoreographer 생성 · 언마운트 dispose · K3 onCrisisGuardTriggered · 다과/돌보기 단일 호출
    expect(shellSrc).toContain('createRitualChoreographer');
    expect(shellSrc).toContain('onCrisisGuardTriggered()');
    expect(shellSrc).toContain('.dispose()');
    expect(shellSrc).toContain("triggerRitual('tea_pour'");
    expect(shellSrc).toContain("triggerRitual('brush_pet'");

    // RefreshmentCareSheet: 다과/돌보기 셀은 Phase1RaisingShell 코레오그래퍼 단일 경로를 타므로 중복 phase2Sensory 금지
    expect(sheetSrc).not.toMatch(/onServeRefreshment[\s\S]{0,120}phase2Sensory/);
    const refreshmentBlock = sheetSrc.slice(
      sheetSrc.indexOf('phase1-refreshment-${item.id}') - 260,
      sheetSrc.indexOf('phase1-refreshment-${item.id}'),
    );
    expect(refreshmentBlock).not.toContain('phase2Sensory.triggerSensory');
    const careBlock = sheetSrc.slice(
      sheetSrc.indexOf('phase1-care-${item.id}') - 260,
      sheetSrc.indexOf('phase1-care-${item.id}'),
    );
    expect(careBlock).not.toContain('phase2Sensory.triggerSensory');

    // MaruHomeView: 도크 시트 열기에서는 tea_pour/brush_pet을 조기 발화하지 않고 실제 제공/돌보기 시 Phase1RaisingShell이 단일 발화
    expect(maruSrc).not.toContain("triggerRitual('tea_pour'");
    expect(maruSrc).not.toContain("triggerRitual('brush_pet'");

    // BojagiOutingView: 보자기 출발 시 bojagi_tie 단일 호출 + VermilionSealButton skipSensory로 이중 햅틱 0건
    expect(bojagiSrc).toContain("triggerRitual('bojagi_tie'");
    expect(bojagiSrc).toContain('skipSensory');

    // NightInkstoneRitualView: 먹 갈기(ink_grind) · 한 줄 남기기(hanji_line) 단일 호출 + K3 즉시 stopAll (inline pill, 0 duplicate sensory)
    expect(inkstoneSrc).toContain("triggerRitual('ink_grind'");
    expect(inkstoneSrc).toContain("triggerRitual('hanji_line'");
    expect(inkstoneSrc).toContain('onCrisisGuardTriggered()');
    expect(inkstoneSrc).not.toContain('VermilionSealButton');

    // NightHanjiSlumberView: 밤 배경음 3종 + 취침 타이머 + 코레오그래퍼 브리지 연동
    expect(slumberSrc).toContain('attachNightSoundscapeChoreographer');
    expect(slumberSrc).toContain("triggerRitual('night_ambience'");
    expect(slumberSrc).toContain('setSleepTimer');
  });

  it('NightHanjiSlumberView가 3종 밤 소리 칩(minHeight>=44 · quietMode 시 고요 고정)과 취침 타이머 칩을 KO/EN 무오류 렌더한다', () => {
    const state = createInitialPhase1RaisingState();
    const baseEntry = {
      dateKey: '2026-12-30',
      stoneId: 'celadon' as const,
      grindStrokes: 2,
      whisperText: '오늘 마루가 따뜻했어요.',
      ambientId: 'eaves_rain' as const,
      linkedFriendId: null,
      linkedDestinationId: null,
      createdAtMs: Date.UTC(2026, 11, 30, 12, 0, 0),
    };

    // KO 정상 모드 (타이머 팝오버 오픈 상태 검증)
    const koHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: state,
        entry: baseEntry,
        initialTimerPopoverOpen: true,
        quiet: false,
        locale: 'ko',
        sleepTimer: '20m',
        onSelectAmbient: () => undefined,
        onSelectSleepTimer: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(koHtml).toContain('data-testid="phase2-ambient-quiet"');
    expect(koHtml).toContain('data-testid="phase2-ambient-eaves_rain"');
    expect(koHtml).toContain('data-testid="phase2-ambient-bamboo_wind"');
    expect(koHtml).toContain('data-testid="phase5-sleep-timer-row"');
    expect(koHtml).toContain('data-testid="phase5-timer-off"');
    expect(koHtml).toContain('data-testid="phase5-timer-10m"');
    expect(koHtml).toContain('data-testid="phase5-timer-20m"');
    expect(koHtml).toContain('data-testid="phase5-timer-30m"');
    expect(koHtml).toContain('data-min-height="44"');
    expect(koHtml).not.toMatch(FORBIDDEN_COPY_RE);

    // quietMode=true: 고요 고정(eaves_rain/bamboo_wind disabled, 타이머 숨김)
    const quietHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: state,
        entry: baseEntry,
        quiet: true,
        locale: 'ko',
        sleepTimer: '20m',
        onSelectAmbient: () => undefined,
        onSelectSleepTimer: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(quietHtml).toMatch(/data-testid="phase2-ambient-quiet"[^>]*data-selected="true"/);
    expect(quietHtml).toMatch(/data-testid="phase2-ambient-eaves_rain"[^>]*data-disabled="true"/);
    expect(quietHtml).toMatch(/data-testid="phase2-ambient-bamboo_wind"[^>]*data-disabled="true"/);
    expect(quietHtml).not.toContain('data-testid="phase5-sleep-timer-row"');

    // EN 모드: 한글 0건
    setLanguagePref('en');
    const enHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: state,
        entry: { ...baseEntry, whisperText: 'Warm veranda breeze tonight.' },
        quiet: false,
        locale: 'en',
        sleepTimer: '10m',
        onSelectAmbient: () => undefined,
        onSelectSleepTimer: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(enHtml).toContain('Rain');
    expect(enHtml).toContain('Wind');
    expect(enHtml).toContain('10m');
    expect(enHtml).not.toMatch(HANGUL_RE);
    expect(enHtml).not.toMatch(FORBIDDEN_COPY_RE);

    // Phase1RaisingShell 밤 휴식 / 밤 벼루 K3 화면 무오류 렌더 확인
    setLanguagePref('ko');
    const store = createPhase1RaisingStore({ storage: makeMemoryStorage() });
    const k3Html = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        nightStorage: makeMemoryStorage(),
        onboardingStorage: makeMemoryStorage(),
        initialView: 'night_ritual',
        initialShowK3: true,
        locale: 'ko',
      }),
    );
    expect(k3Html).toContain('data-testid="phase2-k3-safety-card"');
    expect(k3Html).toContain('109');

    // NightInkstoneRitualView 직접 렌더 확인
    const ritualHtml = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'celadon',
        quiet: false,
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(ritualHtml).toContain('data-testid="phase2-inkwell-hitbox"');
    expect(ritualHtml).toContain('data-testid="phase2-seal-submit"');
  });

  it('nightSoundscape 싱글턴이 attachNightSoundscapeChoreographer로 위임되어 이중 오디오 생성 없이 크로스페이드된다', () => {
    const clock = makeFakeClock();
    const created: string[] = [];
    const stopped: string[] = [];
    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      createAmbienceStream: (mode) => {
        created.push(mode);
        return {
          fadeTo: (_v, ms, onDone) => {
            clock.setTimeout(() => onDone?.(), ms);
          },
          setVolume: vi.fn(),
          stopImmediate: () => {
            stopped.push(mode);
          },
        };
      },
    });

    attachNightSoundscapeChoreographer(choreo);
    try {
      expect(nightSoundscape.setAmbient('eaves_rain', { quiet: false })).toBe('eaves_rain');
      expect(nightSoundscape.getActiveAmbient()).toBe('eaves_rain');
      expect(nightSoundscape.setAmbient('bamboo_wind', { quiet: false })).toBe('bamboo_wind');
      clock.advance(NIGHT_AMBIENCE_CROSSFADE_MS);
      expect(created).toEqual(['eaves_rain', 'bamboo_wind']);
      expect(stopped).toEqual(['eaves_rain']);
      nightSoundscape.stop();
      expect(nightSoundscape.getActiveAmbient()).toBe('quiet');
      expect(stopped).toEqual(['eaves_rain', 'bamboo_wind']);
    } finally {
      attachNightSoundscapeChoreographer(null);
      choreo.dispose();
    }
  });
});
