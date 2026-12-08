// A3·V48 먹 햅틱 문법(DECISIONS 12-02 I-086): 순간 → 세기 표, 설정·애도 날 0회, 한 프레임 묶기, 웹 no-op.
import { describe, expect, it } from 'vitest';
import { SoundEngine, type Backend, type Timers } from '../src/audio/engine';
import { androidHapticOf } from '../src/audio/haptics';
import { backend as webBackend } from '../src/audio/backend.web';
import { DEFAULT_SOUND_SETTINGS, HAPTIC_MIN_INTERVAL_MS, SOUND_MAP, hapticStrength, type Haptic, type SoundEvent } from '../src/audio/soundMap';

function fake() {
  let t = 0;
  const timeouts: { at: number; fn: () => void }[] = [];
  const intervals = new Map<number, { every: number; next: number; fn: () => void }>();
  let ids = 0;
  const haptics: { at: number; h: Haptic }[] = [];
  const timers: Timers = {
    now: () => t,
    setTimeout: (fn, ms) => timeouts.push({ at: t + ms, fn }),
    setInterval: (fn, ms) => {
      const id = ++ids;
      intervals.set(id, { every: ms, next: t + ms, fn });
      return id;
    },
    clearInterval: (h) => intervals.delete(h as number),
  };
  const backend: Backend = {
    create: () => ({ setVolume: () => {}, setRate: () => {}, play: () => {}, stop: () => {}, onEnd: () => {} }),
    haptic: (h) => haptics.push({ at: t, h }),
  };
  const advance = (ms: number) => {
    const end = t + ms;
    while (t < end) {
      t = Math.min(end, t + 10);
      for (const x of timeouts.filter((x) => x.at <= t)) {
        timeouts.splice(timeouts.indexOf(x), 1);
        x.fn();
      }
      for (const iv of [...intervals.values()])
        while (iv.next <= t) {
          iv.next += iv.every;
          iv.fn();
        }
    }
  };
  const eng = new SoundEngine(backend, timers, { ...DEFAULT_SOUND_SETTINGS }, () => 0.5);
  return { eng, haptics, advance, intervals };
}

const ALL = Object.keys(SOUND_MAP) as SoundEvent[];

describe('V48 햅틱 문법 표', () => {
  it('먹 갈기 = selection 반복, 초당 4회 이하', () => {
    const c = SOUND_MAP.inkGrind;
    expect(c.hapticLoop?.haptic).toEqual({ kind: 'selection' });
    expect(1000 / c.hapticLoop!.everyMs).toBeLessThanOrEqual(4);
  });
  it('건네기 = light 한 번(소리 층 없음), 물방울 = soft 한 번, 아침 카드 넘김 = soft 한 번(카드가 드러나는 1600ms)', () => {
    expect(SOUND_MAP.handover.haptics).toEqual([{ atMs: 0, haptic: { kind: 'impact', style: 'light' } }]);
    expect(SOUND_MAP.handover.type === 'oneShot' && SOUND_MAP.handover.layers).toEqual([]);
    expect(SOUND_MAP.inkDropLand.haptics).toEqual([{ atMs: 0, haptic: { kind: 'impact', style: 'soft' } }]);
    expect(SOUND_MAP.morningLift.haptics).toEqual([{ atMs: 1600, haptic: { kind: 'impact', style: 'soft' } }]);
  });
  it('세기 표: 갈기 < 물방울 < 건네기', () => {
    const grind = hapticStrength(SOUND_MAP.inkGrind.hapticLoop!.haptic);
    const drop = hapticStrength(SOUND_MAP.inkDropLand.haptics[0]!.haptic);
    const hand = hapticStrength(SOUND_MAP.handover.haptics[0]!.haptic);
    expect(grind).toBeLessThan(drop);
    expect(drop).toBeLessThan(hand);
  });
  it('문서에 없는 순간은 비어 있다: 붓·문지르기·기다림·졸림·환경음', () => {
    for (const e of ['brushStroke', 'rub', 'mongWait', 'mongSleepy', 'paperAir', 'nightAmbience'] as SoundEvent[]) {
      expect(SOUND_MAP[e].haptics).toEqual([]);
      expect(SOUND_MAP[e].hapticLoop).toBeUndefined();
    }
  });
});

describe('V48 엔진 동작', () => {
  it('갈기 시작~멈춤 동안 selection만 250ms 간격으로, 멈추면 끝', () => {
    const { eng, haptics, advance } = fake();
    eng.play('inkGrind');
    advance(1000);
    eng.stop('inkGrind');
    const n = haptics.length;
    expect(n).toBeGreaterThanOrEqual(4);
    expect(n).toBeLessThanOrEqual(5);
    expect(haptics.every((x) => x.h.kind === 'selection')).toBe(true);
    for (let i = 1; i < haptics.length; i++) expect(haptics[i]!.at - haptics[i - 1]!.at).toBeGreaterThanOrEqual(240);
    advance(2000);
    expect(haptics).toHaveLength(n);
  });
  it('갈기 중 아무 초 구간에도 4회를 넘지 않는다', () => {
    const { eng, haptics, advance } = fake();
    eng.play('inkGrind');
    advance(5000);
    eng.stop('inkGrind');
    for (const x of haptics) expect(haptics.filter((y) => y.at >= x.at && y.at < x.at + 1000).length).toBeLessThanOrEqual(4);
  });
  it('한 프레임에 여러 번 울리지 않는다: 같은 순간 건네기+물방울+갈기는 1회', () => {
    const { eng, haptics } = fake();
    eng.play('handover');
    eng.play('inkDropLand');
    eng.play('inkGrind');
    expect(haptics).toHaveLength(1);
    expect(HAPTIC_MIN_INTERVAL_MS).toBeGreaterThanOrEqual(100);
  });
  it('진동 끔: 모든 이벤트 0회, 갈기 중에 꺼도 그 순간부터 0', () => {
    const a = fake();
    a.eng.setSettings({ ...DEFAULT_SOUND_SETTINGS, hapticsEnabled: false });
    for (const e of ALL) a.eng.play(e);
    a.advance(5000);
    expect(a.haptics).toHaveLength(0);
    const b = fake();
    b.eng.play('inkGrind');
    b.advance(600);
    const before = b.haptics.length;
    b.eng.setSettings({ ...DEFAULT_SOUND_SETTINGS, hapticsEnabled: false });
    b.advance(2000);
    expect(b.haptics).toHaveLength(before);
    expect(b.intervals.size).toBe(0);
  });
  it('애도 날(setHapticsQuiet): 모든 이벤트 0회, 이미 예약된 박(아침 카드 1600ms)도 0', () => {
    const a = fake();
    a.eng.setHapticsQuiet(true);
    for (const e of ALL) a.eng.play(e);
    a.advance(5000);
    expect(a.haptics).toHaveLength(0);
    const b = fake();
    b.eng.play('morningLift');
    b.advance(1000);
    b.eng.setHapticsQuiet(true);
    b.advance(1500);
    expect(b.haptics).toHaveLength(0);
    // 애도가 풀리면 다시 울린다
    b.eng.setHapticsQuiet(false);
    b.advance(4000);
    b.eng.play('handover');
    expect(b.haptics).toHaveLength(1);
  });
  it('소리 설정은 햅틱과 독립: 소리 꺼도 갈기·건네기 진동은 난다', () => {
    const { eng, haptics, advance } = fake();
    eng.setSettings({ ...DEFAULT_SOUND_SETTINGS, soundEnabled: false });
    eng.play('inkGrind');
    advance(600);
    eng.stop('inkGrind');
    eng.play('handover');
    expect(haptics.length).toBeGreaterThanOrEqual(3);
  });
  it('백그라운드(suspend)에서 갈기 진동이 멈춘다', () => {
    const { eng, haptics, advance, intervals } = fake();
    eng.play('inkGrind');
    advance(300);
    eng.suspend();
    const n = haptics.length;
    advance(2000);
    expect(haptics).toHaveLength(n);
    expect([...intervals.values()].length).toBeLessThanOrEqual(1); // 램프 ticker만
  });
});

describe('웹·Android', () => {
  it('웹 backend.haptic은 no-op(던지지 않음)', () => {
    expect(() => webBackend.haptic({ kind: 'selection' })).not.toThrow();
    expect(() => webBackend.haptic({ kind: 'impact', style: 'light' })).not.toThrow();
  });
  it('Android 매핑: 약함→강함 순서 유지(selection < soft < light < rigid)', () => {
    const order = [
      androidHapticOf({ kind: 'selection' }),
      androidHapticOf({ kind: 'impact', style: 'soft' }),
      androidHapticOf({ kind: 'impact', style: 'light' }),
      androidHapticOf({ kind: 'impact', style: 'rigid' }),
    ];
    expect(new Set(order).size).toBe(4);
    expect(order[0]).toBe('segment-frequent-tick');
  });
});
