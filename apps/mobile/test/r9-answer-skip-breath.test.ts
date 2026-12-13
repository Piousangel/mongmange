// R9(12-12 R6~R11): ① 3초 대답 탭 건너뛰기(연출만 0.25초로 마무리, 상태·진동 무관) ② 숨 주기 ±15% 흔들림 ③ 깜박임 무작위 간격
import { describe, expect, it } from 'vitest';
import { CUE, NO_CUE, SKIP_MS, answerDt, answerPose, canSkip, cueLength, skipCue, type CueValue } from '../src/render/answer';
import { BLINK_MAX_MS, BLINK_MIN_MS, BREATH_JITTER, BREATH_MAX_MS, BREATH_MIN_MS, blinkSchedule, breathAt, breathCycles, breathJitterScale } from '../src/render/idle';

const cue = (kind: number, at = 1000): CueValue => ({ ...NO_CUE, kind, intensity: 3, fromX: 10, fromY: 20, at });

describe('① 3초 대답 건너뛰기', () => {
  const c = cue(CUE.bright);
  const total = cueLength(CUE.bright);

  it('마시고 대답만 건너뛴다(반김·없음·이미 끝남·이미 건너뜀은 아님)', () => {
    expect(canSkip(c, c.at + 500)).toBe(true);
    expect(canSkip(cue(CUE.greetJoy), 1500)).toBe(false);
    expect(canSkip(NO_CUE, 1500)).toBe(false);
    expect(canSkip(c, c.at + total + 10)).toBe(false);
    expect(canSkip(skipCue(c, c.at + 500), c.at + 600)).toBe(false);
  });

  it('탭 안 하면 그대로(dt 동일)', () => {
    expect(answerDt(c, c.at + 1700)).toBe(1700);
  });

  it('탭하면 남은 연출이 SKIP_MS 안에 끝난다 — 끝난 뒤는 쉬는 포즈', () => {
    expect(SKIP_MS).toBeLessThanOrEqual(300);
    const tap = c.at + 2000;
    const s = skipCue(c, tap);
    // 탭 순간까지는 그대로(끊김 없음)
    expect(answerDt(s, tap)).toBe(2000);
    expect(answerDt(s, tap - 500)).toBe(1500);
    // SKIP_MS 뒤에는 원래 끝(total)에 닿는다
    expect(answerDt(s, tap + SKIP_MS)).toBeCloseTo(total, 5);
    const after = answerPose(s, answerDt(s, tap + SKIP_MS + 20), false);
    expect(after.eyeMix).toBe(0);
    expect(after.drop).toBeLessThan(0);
    expect(after.hop).toBe(0);
    // 단조 증가(되감기 없음)
    let prev = -1;
    for (let k = 0; k <= SKIP_MS; k += 10) {
      const d = answerDt(s, tap + k);
      expect(d).toBeGreaterThanOrEqual(prev);
      prev = d;
    }
  });

  it('마시는 도중 탭해도 같다 — 방울이 빨리 끝나고 쉼', () => {
    const tap = c.at + 300;
    const s = skipCue(c, tap);
    expect(answerPose(s, answerDt(s, tap), false).drop).toBeGreaterThanOrEqual(0);
    expect(answerPose(s, answerDt(s, tap + SKIP_MS + 20), false).drop).toBeLessThan(0);
  });

  it('건너뛴 큐는 종류·강도·시작 시각이 같다(게임 상태 값은 연출과 무관)', () => {
    const s = skipCue(c, c.at + 1000);
    const { skipAt, ...rest } = s;
    expect(skipAt).toBe(c.at + 1000);
    expect(rest).toEqual(c);
  });

  it('동작 줄이기에서도 같은 길이로 끝난다(기존 눈·빗 연출 + 건너뛰기)', () => {
    const tap = c.at + 1500;
    const s = skipCue(c, tap);
    const end = answerPose(s, answerDt(s, tap + SKIP_MS + 20), true);
    expect(end.eyeMix).toBe(0);
  });

  it('동작 줄이기 기존 포즈는 건너뛰기 없을 때 불변', () => {
    expect(answerPose(c, 2000, true)).toEqual(answerPose({ ...c }, answerDt(c, c.at + 2000), true));
  });
});

describe('② 숨 주기 ±15% 흔들림', () => {
  const cycles = breathCycles();
  it('주기 배율은 매 숨마다 다르고 0.85~1.15 안', () => {
    expect(BREATH_JITTER).toBe(0.15);
    expect(new Set(cycles.slice(0, 20).map((x) => x.toFixed(4))).size).toBeGreaterThan(15);
    for (const f of cycles) {
      expect(f).toBeGreaterThanOrEqual(1 - BREATH_JITTER - 1e-9);
      expect(f).toBeLessThanOrEqual(1 + BREATH_JITTER + 1e-9);
    }
  });
  it('시드가 같으면 같고 다르면 다르다', () => {
    expect(breathCycles(7)).toEqual(breathCycles(7));
    expect(breathCycles(7)).not.toEqual(breathCycles(8));
  });
  it('쓰는 기준 주기(낮 3200·밤 4400·따뜻 4800) 모두 흔든 뒤 하한·상한 안', () => {
    for (const base of [3200, 4400, 4800]) {
      for (const f of cycles) {
        expect(base * f).toBeGreaterThanOrEqual(BREATH_MIN_MS);
        expect(base * f).toBeLessThanOrEqual(BREATH_MAX_MS);
      }
    }
    // 밤 숨은 가장 빠를 때도 3.7초 이상(0.27Hz 이하)
    expect(4400 * Math.min(...cycles)).toBeGreaterThan(3700);
  });
  it('PM 리뷰: 화면마다 쓰는 기준 주기 전부(첫 등장 2800·낮 3200·아침 3400·밤 4400·따뜻 4800)가 흔들림 세기 적용 뒤 하한·상한 안', () => {
    for (const base of [2800, 3200, 3400, 4400, 4800]) {
      const k = breathJitterScale(base);
      for (const f of cycles) {
        const ms = base * (1 + k * (f - 1));
        expect(ms, `${base}`).toBeGreaterThanOrEqual(BREATH_MIN_MS - 1e-6);
        expect(ms, `${base}`).toBeLessThanOrEqual(BREATH_MAX_MS + 1e-6);
      }
    }
    expect(breathJitterScale(3200)).toBe(1);
    expect(breathJitterScale(2800)).toBeLessThan(0.3);
  });
  it('PM 리뷰: 첫 등장 2800ms에서도 숨이 끊김 없이 이어진다(인접 1ms 차이가 작다)', () => {
    let prev = breathAt(0, 2800);
    for (let t = 1; t < 60000; t += 1) {
      const v = breathAt(t, 2800);
      expect(Math.abs(v - prev)).toBeLessThan(0.01);
      prev = v;
    }
  });
  it('숨 곡선: 연속, -1..1, 주기가 매번 다르다(영점 통과 간격 측정)', () => {
    const base = 4400;
    const ups: number[] = [];
    let prev = breathAt(0, base);
    let maxStep = 0;
    for (let t = 1; t < 120000; t += 1) {
      const v = breathAt(t, base);
      expect(Math.abs(v)).toBeLessThanOrEqual(1 + 1e-9);
      maxStep = Math.max(maxStep, Math.abs(v - prev));
      if (prev < 0 && v >= 0) ups.push(t);
      prev = v;
    }
    expect(maxStep).toBeLessThan(0.01);
    const gaps = ups.slice(1).map((u, i) => u - ups[i]!);
    expect(gaps.length).toBeGreaterThan(15);
    expect(new Set(gaps).size).toBeGreaterThan(10);
    for (const g of gaps) {
      expect(g).toBeGreaterThanOrEqual(base * 0.85 - 2);
      expect(g).toBeLessThanOrEqual(base * 1.15 + 2);
    }
  });
  it('평균 주기는 기준과 거의 같다(진폭·평균 호흡 불변)', () => {
    const mean = cycles.reduce((a, b) => a + b, 0) / cycles.length;
    expect(Math.abs(mean - 1)).toBeLessThan(0.02);
  });
});

describe('③ 깜박임 무작위 간격', () => {
  const sch = blinkSchedule();
  it('간격이 고정이 아니고 범위 안(2~6초, 겹 깜박임 330ms 제외)', () => {
    expect(BLINK_MIN_MS).toBe(2000);
    expect(BLINK_MAX_MS).toBe(6000);
    const primary = sch.filter((t, i) => i === 0 || t - sch[i - 1]! !== 330);
    expect(sch.length).toBeGreaterThan(primary.length); // 2연속 깜박임도 있다
    const gaps = primary.slice(1).map((t, i) => t - primary[i]!);
    expect(gaps.length).toBeGreaterThan(300);
    expect(new Set(gaps.map((g) => Math.round(g))).size).toBeGreaterThan(200);
    for (const g of gaps) {
      expect(g).toBeGreaterThanOrEqual(BLINK_MIN_MS - 1);
      expect(g).toBeLessThanOrEqual(BLINK_MAX_MS + 1);
    }
  });
  it('시드가 같으면 같고 다르면 다르다', () => {
    expect(blinkSchedule(99)).toEqual(blinkSchedule(99));
    expect(blinkSchedule(99)).not.toEqual(blinkSchedule(100));
  });
});
