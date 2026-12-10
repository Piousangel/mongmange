// V6a 렌더 연결(순수부): 버릇 = 이미 있는 가족 몸짓을 가끔 한 번(마시기 방울 없이), 빗 기울기·애도·꺼짐 규칙.
// 12-02: 몸 크기·모양 불변 — 버릇 몸짓은 answerPose 재료만(sx·sy 없음), 방울(drop)은 늘 음수, 쉬는 때·애도·밤·뜸(꺼짐)에는 없다.
import { describe, expect, it } from 'vitest';
import { v3 } from '@mong/core';
import { CUE, NO_CUE, answerPose, cueLength } from '../src/render/answer';
import { HABIT_PERIOD_MS, HABIT_AT_MS, habitCueAt, restLean } from '../src/render/habit';

describe('habitCueAt', () => {
  it('버릇이 없으면 늘 null', () => {
    for (const t of [0, HABIT_AT_MS + 100, HABIT_PERIOD_MS * 3 + HABIT_AT_MS + 500]) expect(habitCueAt(null, t)).toBeNull();
  });

  it('주기마다 한 번, 몸짓 길이 동안만 — 그 밖은 null (결정적)', () => {
    const len = cueLength(CUE.bright) - 1200; // 마시기 건너뜀
    expect(habitCueAt('bright', HABIT_AT_MS - 1)).toBeNull();
    expect(habitCueAt('bright', HABIT_AT_MS + len + 1)).toBeNull();
    const a = habitCueAt('bright', HABIT_AT_MS + 100);
    expect(a).not.toBeNull();
    expect(habitCueAt('bright', HABIT_AT_MS + 100)).toEqual(a);
    expect(habitCueAt('bright', HABIT_PERIOD_MS + HABIT_AT_MS + 100)).not.toBeNull();
  });

  it('가족마다 이미 있는 몸짓(CUE)으로 옮기고, 마시기 방울 없이 포즈가 나오며 몸 크기 값은 없다', () => {
    v3.FAMILIES.forEach((f) => {
      const t = HABIT_AT_MS + 900;
      const c = habitCueAt(f, t)!;
      expect(c.kind).toBe(CUE[f]);
      expect(c.net).toBe(false);
      const p = answerPose(c, t - c.at, false);
      expect(p.drop).toBeLessThan(0);
      expect(Object.keys(p)).not.toContain('sx');
      expect(Object.keys(p)).not.toContain('sy');
      // 쉬는 때 포즈는 분명히 있다(전부 0이 아님) — 시작·끝 사이 어느 한 점에서
      const moved = [0.2, 0.4, 0.6, 0.8].some((u) => {
        const tt = HABIT_AT_MS + u * (cueLength(CUE[f]) - 1200);
        const q = answerPose(habitCueAt(f, tt)!, tt - habitCueAt(f, tt)!.at, false);
        return q.eyeMix > 0 || q.combAngle !== 0 || q.hop > 0 || q.tilt !== 0 || q.combWobble !== 0;
      });
      expect(moved).toBe(true);
    });
  });

  it('진행 중인 대답(마시고 대답·반김)이 있으면 버릇이 끼어들지 않는다', () => {
    const t = HABIT_AT_MS + 200;
    const running = { ...NO_CUE, kind: CUE.kin, at: t - 300 };
    expect(habitCueAt('bright', t, running)).toBeNull();
    const done = { ...NO_CUE, kind: CUE.kin, at: t - 20000 };
    expect(habitCueAt('bright', t, done)).not.toBeNull();
  });
});

describe('restLean', () => {
  it('v3·밤 아님·애도 아님일 때만 기울기가 붙고, 밤에는 사라진다(밤 빗 처짐이 이김)', () => {
    expect(restLean(3, 0)).toBe(3);
    expect(restLean(3, 1)).toBe(0);
    expect(restLean(3, 0.5)).toBeCloseTo(1.5, 9);
  });
});
