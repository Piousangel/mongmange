// I-262 하던 일 하다 돌아보기 — 열면 몽망이가 하던 일 한 가지를 하고, 처음 터치하거나 최대 1.2초 뒤 돌아본다(그다음 기존 반김).
// 순수 규칙(고르기·돌아봄 시각·겹침 없음)과 정적 검사(정 값을 읽지 않음 · 두 가닥 필드·귀를 쓰지 않음 · 새 포즈 필드 0).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { v3 } from '@mong/core';

const { GREET, isLightReturn } = v3;
import { CUE, GREET_MS, answerPose, cueLength } from '../src/render/answer';
import {
  BUSY_CUE,
  BUSY_KINDS,
  BUSY_MAX_MS,
  BUSY_RUN_MS,
  RM_FREEZE_MS,
  TURN_MS,
  busyDropPath,
  busyPoseOf,
  busyScheduleOf,
  busyTailSwing,
  pickBusy,
  planBusy,
  stepBusyOpen,
  type BusyKind,
} from '../src/render/busyTurn';

const src = (f: string) => readFileSync(join(__dirname, '..', 'src', f), 'utf8');
const H = 3_600_000;
const base = { mourn: false, crisis: false, reduceMotion: false, seed: 1, prev: null as BusyKind | null };

describe('I-262 하던 일 고르기', () => {
  it('같은 시드·같은 앞 값이면 늘 같은 것(결정적)', () => {
    for (let s = 0; s < 50; s++) for (const p of [null, ...BUSY_KINDS]) expect(pickBusy(s, p)).toBe(pickBusy(s, p));
  });
  it('앞과 같은 것이 연속으로 나오지 않는다', () => {
    for (let s = 0; s < 500; s++) for (const p of BUSY_KINDS) expect(pickBusy(s, p)).not.toBe(p);
  });
  it('세 가지가 모두 나온다(균등에 가깝게 — 어느 하나도 쏠리지 않음)', () => {
    const n: Record<string, number> = { tail: 0, drop: 0, yawn: 0 };
    let prev: BusyKind | null = null;
    for (let s = 1; s <= 900; s++) {
      prev = pickBusy(s, prev);
      n[prev]!++;
    }
    for (const k of BUSY_KINDS) expect(n[k]!).toBeGreaterThan(900 / 3 - 120);
    for (const k of BUSY_KINDS) expect(n[k]!).toBeLessThan(900 / 3 + 120);
  });
  it('열림 기록: 한 번 열 때마다 시드가 늘고 연속 같은 것이 없다(저장 문자열만으로)', () => {
    let raw: string | undefined;
    let prev: BusyKind | null = null;
    for (let i = 0; i < 200; i++) {
      const r = stepBusyOpen(raw);
      expect(r.kind).not.toBe(prev);
      prev = r.kind;
      raw = r.raw;
    }
    expect(stepBusyOpen('깨진 값').kind).toBeTruthy(); // 읽지 못하면 처음부터
  });
});

describe('I-262 하던 일이 0인 날', () => {
  it('72h 이상 비운 첫 열림은 0 — core isLightReturn/GREET.longMs와 같은 기준', () => {
    for (const away of [GREET.longMs - 1, GREET.longMs, GREET.longMs + 1, 200 * H]) {
      const lr = isLightReturn(away);
      const plan = planBusy({ ...base, lightReturn: lr });
      expect(plan === null).toBe(lr);
    }
    expect(planBusy({ ...base, lightReturn: true })).toBeNull();
    expect(planBusy({ ...base, lightReturn: false })).not.toBeNull();
  });
  it('애도·위기 날은 0', () => {
    expect(planBusy({ ...base, lightReturn: false, mourn: true })).toBeNull();
    expect(planBusy({ ...base, lightReturn: false, crisis: true })).toBeNull();
  });
  it('모션 줄이기면 하던 일 0, 눈 정면 정지 0.4초', () => {
    const p = planBusy({ ...base, lightReturn: false, reduceMotion: true })!;
    expect(p.busy).toBeNull();
    expect(p.rm).toBe(true);
    expect(RM_FREEZE_MS).toBe(400);
    const s = busyScheduleOf(p, 1000, null);
    expect(s.turnAt).toBe(1000);
    expect(s.greetAt - 1000).toBe(400);
  });
  it('평소 열림: 시드로 고른 하던 일이 계획에 실린다', () => {
    const p = planBusy({ ...base, lightReturn: false, seed: 7, prev: 'tail' })!;
    expect(p.busy).toBe(pickBusy(7, 'tail'));
    expect(p.rm).toBe(false);
  });
});

describe('I-262 돌아봄 시각', () => {
  const plan = planBusy({ ...base, lightReturn: false })!;
  it('터치가 없으면 반김은 열림 뒤 정확히 1.2초(상한)', () => {
    const s = busyScheduleOf(plan, 5000, null);
    expect(BUSY_MAX_MS).toBe(1200);
    expect(s.greetAt - 5000).toBe(1200);
    expect(s.turnAt).toBe(5000 + BUSY_RUN_MS);
    expect(s.greetAt - s.turnAt!).toBe(TURN_MS);
  });
  it('터치하면 즉시(그 시각) 반김 — 하던 일 중이면 돌아봄 연출 없이', () => {
    const s = busyScheduleOf(plan, 5000, 5300);
    expect(s.greetAt).toBe(5300);
    expect(s.turnAt).toBeNull();
  });
  it('돌아보는 중에 터치해도 그 시각에 반김(상한 안)', () => {
    const s = busyScheduleOf(plan, 5000, 5900);
    expect(s.greetAt).toBe(5900);
    expect(s.turnAt).toBe(5800);
  });
  it('터치가 늦으면 1.2초에 이미 반김 — 어떤 터치 시각이어도 반김 지연 ≤ 1.2초', () => {
    for (let t = 0; t < 3000; t += 7) {
      const s = busyScheduleOf(plan, 1000, 1000 + t);
      expect(s.greetAt - 1000).toBeLessThanOrEqual(BUSY_MAX_MS);
      expect(s.greetAt).toBeGreaterThanOrEqual(1000);
      expect(s.greetAt).toBe(1000 + Math.min(t, BUSY_MAX_MS));
    }
  });
  it('열림보다 앞선 터치 값은 열림 시각으로 본다', () => {
    expect(busyScheduleOf(plan, 5000, 100).greetAt).toBe(5000);
  });
});

describe('I-262 반김과 같은 프레임에 겹치지 않는다', () => {
  const plan = planBusy({ ...base, lightReturn: false })!;
  it('하던 일 → 돌아봄 → 반김이 이어 붙고, 앞 몸짓은 다음 몸짓 시작 전에 끝난다', () => {
    const s = busyScheduleOf(plan, 0, null);
    // 하던 일 큐(길이 BUSY_RUN_MS)는 돌아봄 시작 전에 끝난다
    expect(cueLength(BUSY_CUE[plan.busy!])).toBeLessThanOrEqual(s.turnAt!);
    // 돌아봄 큐(길이 TURN_MS)는 반김 시작 전에 끝난다
    expect(cueLength(BUSY_CUE.turn)).toBeLessThanOrEqual(s.greetAt - s.turnAt!);
  });
  it('각 구간을 한 큐 채널에서 돌리면 어느 프레임에도 활성 큐는 하나뿐이다', () => {
    const s = busyScheduleOf(plan, 0, null);
    const windows = [
      { id: 'busy', from: 0, to: s.turnAt! },
      { id: 'turn', from: s.turnAt!, to: s.greetAt },
      { id: 'greet', from: s.greetAt, to: s.greetAt + GREET_MS[CUE.greetJoy]! },
    ];
    for (let t = 0; t < 4000; t += 5) expect(windows.filter((w) => t >= w.from && t < w.to).length).toBeLessThanOrEqual(1);
  });
  it('몸짓 큐 길이: 하던 일 세 가지 = RUN, 돌아봄 = TURN, 모두 기존 GREET_MS 표에 있다', () => {
    for (const k of BUSY_KINDS) expect(GREET_MS[BUSY_CUE[k]]).toBe(BUSY_RUN_MS);
    expect(GREET_MS[BUSY_CUE.turn]).toBe(TURN_MS);
    expect(BUSY_RUN_MS + TURN_MS).toBe(BUSY_MAX_MS);
  });
  it('CUE 번호는 기존 번호와 겹치지 않는다', () => {
    const all = Object.values(CUE) as number[];
    expect(new Set(all).size).toBe(all.length);
    expect(CUE.busyTail).toBe(BUSY_CUE.tail);
    expect(CUE.busyDrop).toBe(BUSY_CUE.drop);
    expect(CUE.busyYawn).toBe(BUSY_CUE.yawn);
    expect(CUE.busyTurn).toBe(BUSY_CUE.turn);
  });
});

describe('I-262 몸짓(포즈)', () => {
  const cue = (kind: number) => ({ kind, intensity: 2, net: false, fromX: 0, fromY: 0, at: 0 });
  it('하던 일 세 가지는 서로 다르게 보이고 몸 크기·비율·번짐을 건드리지 않는다', () => {
    const at = BUSY_RUN_MS / 2;
    const tail = answerPose(cue(CUE.busyTail), at, false);
    const drop = answerPose(cue(CUE.busyDrop), at, false);
    const yawn = answerPose(cue(CUE.busyYawn), at, false);
    expect(tail.gx).not.toBe(0);
    expect(drop.gx !== 0 || drop.gy !== 0).toBe(true);
    expect(yawn.eyeB).toBe('sleepy');
    expect(yawn.eyeMix).toBeGreaterThan(0.5);
    expect(yawn.breathMs).toBeGreaterThan(0);
    for (const p of [tail, drop, yawn]) {
      expect(p.combAngle).toBe(0);
      expect(p.combWobble).toBe(0);
      expect(p.bleed).toBe(1);
      expect(p.settle).toBe(0);
    }
  });
  it('하품은 한 번 — 눈이 감겼다 돌아와 끝에서 열린 눈', () => {
    expect(answerPose(cue(CUE.busyYawn), 0, false).eyeMix).toBeCloseTo(0, 5);
    expect(answerPose(cue(CUE.busyYawn), BUSY_RUN_MS - 1, false).eyeMix).toBeLessThan(0.05);
  });
  it('돌아봄: 눈 정면(시선 0)에서 시작해 정면으로 끝난다, 눈은 뜬 그대로', () => {
    for (const dt of [0, 100, 200, 300, TURN_MS - 1]) {
      const p = answerPose(cue(CUE.busyTurn), dt, false);
      expect(p.gx).toBe(0);
      expect(p.gy).toBe(0);
      expect(p.eyeB).toBe('open');
    }
  });
  it('모션 줄이기: 돌아봄 포즈는 눈 정면 정지(움직임 0)', () => {
    for (const k of [CUE.busyTurn, CUE.busyTail, CUE.busyDrop, CUE.busyYawn]) {
      const p = answerPose(cue(k), 150, true);
      expect(p.gx).toBe(0);
      expect(p.gy).toBe(0);
      expect(p.hop).toBe(0);
      expect(p.tilt).toBe(0);
      expect(p.combAngle).toBe(0);
    }
  });
  it('꼬리 훑기는 꼬리 필드(sway)로 — 크기는 상한(7°) 안, 가장자리에서 0', () => {
    expect(busyTailSwing(0).env).toBeCloseTo(0, 5);
    expect(busyTailSwing(BUSY_RUN_MS).env).toBeCloseTo(0, 5);
    let max = 0;
    for (let dt = 0; dt <= BUSY_RUN_MS; dt += 10) max = Math.max(max, busyTailSwing(dt).env);
    expect(max).toBeCloseTo(1, 1);
    // 위상이 한 번 크게 훑는다(좌→우)
    expect(busyTailSwing(0).phase).not.toBeCloseTo(busyTailSwing(BUSY_RUN_MS).phase, 3);
  });
  it('먹 방울 길: 시작·끝에서 몸 가까이, 눈은 그 길을 따라간다', () => {
    const a = busyDropPath(0);
    const b = busyDropPath(1);
    expect(a.o).toBeCloseTo(0, 5);
    expect(b.o).toBeCloseTo(0, 5);
    const mid = busyDropPath(0.5);
    expect(mid.o).toBeGreaterThan(0.5);
    const p0 = busyPoseOf(BUSY_CUE.drop, 100);
    const p1 = busyPoseOf(BUSY_CUE.drop, BUSY_RUN_MS - 100);
    expect(Math.sign(p0.gx)).not.toBe(Math.sign(p1.gx)); // 방울이 한쪽에서 다른 쪽으로 — 시선도 건너간다
  });
});

describe('I-262 정적 검사', () => {
  const busy = src('render/busyTurn.ts');
  const strip = (s: string) => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');

  it('정 값을 읽지도 쓰지도 않는다(새 모듈)', () => {
    expect(strip(busy)).not.toMatch(/jeong|closeness|\blean\b|stage|heart|recognize|familiar|captionsShown/i);
  });
  it('두 가닥(빗)·귀 필드를 쓰지 않는다(새 모듈)', () => {
    expect(strip(busy)).not.toMatch(/comb|\bear\b|ears|ear[A-Z]|빗/i);
  });
  it('answer.ts·brushMotion.ts·GameApp.tsx의 하던 일 줄에도 빗·귀·정 값이 없다', () => {
    for (const f of ['render/answer.ts', 'render/brushMotion.ts', 'game/GameApp.tsx', 'screens/GameHome.tsx']) {
      const lines = strip(src(f))
        .split('\n')
        .filter((l) => /busy|Busy|BUSY/.test(l));
      expect(lines.length, f).toBeGreaterThan(0);
      for (const l of lines) {
        expect(l, f).not.toMatch(/comb|\bear\b|ears|jeong|closeness|\blean\b|e\.lean|e\.stage|heart/i);
      }
    }
  });
  it('새 포즈 필드를 더하지 않는다(AnswerPose는 기존 열두 값 그대로)', () => {
    const m = src('render/answer.ts').match(/export interface AnswerPose \{([\s\S]*?)\n\}/)!;
    const keys = [...m[1]!.matchAll(/^\s{2}(\w+):/gm)].map((x) => x[1]);
    expect(keys).toEqual(['tilt', 'hop', 'gx', 'gy', 'settle', 'eyeB', 'eyeMix', 'combAngle', 'combWobble', 'bleed', 'breathMs', 'drop']);
  });
  it('몸 크기·비율·자리·그림 자산을 건드리지 않는다(sx·sy·s·settle·hop 쓰기 없음)', () => {
    expect(strip(busy)).not.toMatch(/\bsx\b|\bsy\b|settle|\bhop\b|bleed|layout|\.webp|\.json/);
  });
  it('푸시·소리·햅틱·글 0', () => {
    expect(strip(busy)).not.toMatch(/notif|push|sound|haptic|announce|caption|\bt\(/i);
  });
});
