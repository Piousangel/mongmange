// V28 벼루 하위 시트 정식 + 부탁·만족 몸짓(D-27, care-rituals 2-1·2-2). 아트 없이 되는 몫만.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { SAVE_KEYS, v3, type KV } from '@mong/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setFeature } from '../src/features';
import { __configureForTest, boot, dispatch, getV3, install } from '../src/game/store';
import { INKSTONE_TAP_MOVE_PT, INKSTONE_TAP_MS, MEAL_ASK_AFTER_GREET_MS, inkstoneA11yActions, inkstoneGesture, mealAskAt, mealAskDue } from '../src/game/v3Flow';
import { messages } from '../src/i18n';
import { CUE, answerPose, cueLength, drinks } from '../src/render/answer';

const src = (p: string) => readFileSync(path.join(__dirname, '..', 'src', p), 'utf8');
const M = (l: 'ko' | 'en') => messages(l) as Record<string, string>;

describe('벼루 탭 판정(D-27: 움직임 8pt 미만 그리고 300ms 미만)', () => {
  it('상수', () => {
    expect(INKSTONE_TAP_MS).toBe(300);
    expect(INKSTONE_TAP_MOVE_PT).toBe(8);
  });
  it('경계: 299ms·7.9pt = 탭, 300ms나 8pt = 탭 아님', () => {
    expect(inkstoneGesture(299, 7.9)).toBe('tap');
    expect(inkstoneGesture(0, 0)).toBe('tap');
    expect(inkstoneGesture(300, 0)).toBe('press');
    expect(inkstoneGesture(299, 8)).toBe('press');
    expect(inkstoneGesture(100, 40)).toBe('press'); // 원 그리기는 첫 움직임에서 갈림
    expect(inkstoneGesture(500, 0)).toBe('press'); // 길게 누르기는 탭이 아니다
  });
  it('GameHome이 이 판정을 쓰고 누른 자리를 기억한다(시간만 보지 않음)', () => {
    const g = src('screens/GameHome.tsx');
    expect(g).toContain('inkstoneGesture(');
    expect(g).toMatch(/pageX/);
  });
});

describe('스크린리더 벼루 동작: 먹 갈기 · 한 숟갈 주기 · 작은 것 주기(+ 시트 열기)', () => {
  it('동작 목록', () => {
    const acts = inkstoneA11yActions({ grind: 'g', sheet: 's', spoon: 'p', treat: 'r' });
    expect(acts.map((a) => a.name)).toEqual(['activate', 'spoon', 'treat', 'sheet']);
    expect(acts[0]).toEqual({ name: 'activate', label: 'g' });
  });
  it('두 언어 새 문구가 있고 GameHome이 세 동작을 앱으로 넘긴다', () => {
    for (const l of ['ko', 'en'] as const) for (const k of ['v3.inkstone.spoonAct', 'v3.inkstone.treatAct']) expect(M(l)[k], `${l}:${k}`).toBeTruthy();
    const g = src('screens/GameHome.tsx');
    expect(g).toMatch(/onInkstoneFeed/);
  });
});

describe('부탁 몸짓 규칙(순수)', () => {
  const base = { spoons: 0, hasWord: false, mourn: false, asked: false, asleep: false, now: 1_000_000, greetEndAt: 1_000_000 - MEAL_ASK_AFTER_GREET_MS };
  it('반김이 끝나고 30초 뒤부터', () => {
    expect(MEAL_ASK_AFTER_GREET_MS).toBe(30_000);
    expect(mealAskAt(500, 1000)).toBe(31_500);
    expect(mealAskDue({ ...base, now: base.greetEndAt + 29_999 })).toBe(false);
    expect(mealAskDue(base)).toBe(true);
  });
  it('방문당 1번: 이미 냈으면 0', () => {
    expect(mealAskDue({ ...base, asked: true })).toBe(false);
  });
  it('그 깸에 word가 있으면 0', () => {
    expect(mealAskDue({ ...base, hasWord: true })).toBe(false);
  });
  it('밥 때(그 깸에 아직 밥을 안 줌)만: 이미 한 숟갈이라도 줬으면 0', () => {
    expect(mealAskDue({ ...base, spoons: 1 })).toBe(false);
    expect(mealAskDue({ ...base, spoons: 2 })).toBe(false);
  });
  it('애도 날 0, 잠든 중 0', () => {
    expect(mealAskDue({ ...base, mourn: true })).toBe(false);
    expect(mealAskDue({ ...base, asleep: true })).toBe(false);
  });
  it('간식은 부탁을 만들지 않는다: 입력에 간식 칸이 없고, 몸짓은 간식 큐가 아니다', () => {
    expect(Object.keys(base)).not.toContain('treats');
    expect(CUE.mealAsk).not.toBe(CUE.treat);
    expect(CUE.mealAsk).not.toBe(CUE.meal);
  });
  it('벼루 시트 상태(spoon)와 어긋나지 않는다: 시트 spoon이 cap이면 밥 때가 아님', () => {
    expect(v3.MEAL_SPOONS_MAX).toBe(2);
  });
});

describe('부탁 몸짓 큐 = 벼루 쪽 흘끗 + 오물(기존 포즈 필드만)', () => {
  const cv = { kind: CUE.mealAsk, intensity: 2, net: false, fromX: 0, fromY: 0, at: 0 };
  const frames = (rm: boolean) => {
    const out = [];
    for (let ms = 0; ms <= cueLength(CUE.mealAsk); ms += 10) out.push(answerPose(cv, ms, rm));
    return out;
  };
  it('마시지 않는 몸짓이고 길이가 있다', () => {
    expect(drinks(CUE.mealAsk)).toBe(false);
    expect(cueLength(CUE.mealAsk)).toBeGreaterThan(0);
  });
  it('벼루(왼쪽)로 시선이 갔다가 오물(시선 끄덕) 하고 돌아온다. 기쁨 호 없음·몸 크기 필드 없음', () => {
    const f = frames(false);
    expect(Math.min(...f.map((p) => p.gx))).toBeLessThan(-0.2);
    expect(Math.max(...f.map((p) => p.gy))).toBeGreaterThan(0.1);
    expect(f.every((p) => p.eyeMix === 0 || p.eyeB !== 'joy')).toBe(true);
    for (const p of f) {
      expect(p.bleed).toBe(1);
      expect(Object.keys(p)).not.toContain('sx');
      expect(Object.keys(p)).not.toContain('sy');
      expect(p.combAngle).toBe(0);
      expect(p.combWobble).toBe(0);
    }
    expect(f[f.length - 1]).toMatchObject({ gx: 0, gy: 0, tilt: 0, hop: 0 });
  });
  it('모션 줄이기: 이동·끄덕 0, 시선만', () => {
    for (const p of frames(true)) expect(p).toMatchObject({ tilt: 0, hop: 0, gy: 0, combAngle: 0, combWobble: 0 });
  });
});

describe('만족 몸짓은 둘째 숟갈에서만, 안 줘도 변화 0', () => {
  let t = Date.UTC(2026, 10, 25, 3, 0);
  const kv: KV & { m: Map<string, string> } = (() => {
    const m = new Map<string, string>();
    return { m, getString: (k) => m.get(k), set: (k, v) => void m.set(k, v), remove: (k) => void m.delete(k) };
  })();
  beforeEach(() => {
    t = Date.UTC(2026, 10, 25, 3, 0);
    kv.m.clear();
    setFeature('conceptV3', true);
    __configureForTest({ kv, now: () => t });
  });
  afterEach(() => setFeature('conceptV3', null));
  const received = (eff: { type: string }[]) => eff.filter((e) => e.type === 'received') as unknown as { bow: boolean }[];
  it('첫 숟갈 bow=false, 둘째 숟갈 bow=true, 셋째는 받지 않는다', () => {
    boot();
    install({ x: 0, y: 0 });
    t += 1000;
    dispatch({ type: 'grind', durationMs: 800 });
    t += 1000;
    expect(received(dispatch({ type: 'offer', kind: 'meal', item: 'clear' }))[0]!.bow).toBe(false);
    t += 1000;
    expect(received(dispatch({ type: 'offer', kind: 'meal', item: 'clear' }))[0]!.bow).toBe(true);
    t += 1000;
    expect(received(dispatch({ type: 'offer', kind: 'meal', item: 'clear' }))).toHaveLength(0);
  });
  it('간식에는 만족(bow)이 없다', () => {
    boot();
    install({ x: 0, y: 0 });
    t += 1000;
    for (let i = 0; i < 3; i++) expect(received(dispatch({ type: 'offer', kind: 'treat', item: 'pattern' }))[0]!.bow).toBe(false);
  });
  it('안 줘도 몸·정·꿈 0: 먹이기는 v3.meal 칸만 바꾸고 sim은 그대로', () => {
    boot();
    install({ x: 0, y: 0 });
    t += 1000;
    dispatch({ type: 'grind', durationMs: 800 });
    const strip = (x: string) => x.replace(/"savedAt":\d+/g, '');
    const before = strip(JSON.stringify((JSON.parse(kv.m.get(v3.V3_KEYS.main)!) as { sim?: unknown }).sim));
    dispatch({ type: 'offer', kind: 'meal', item: 'clear' });
    dispatch({ type: 'offer', kind: 'meal', item: 'clear' });
    const after = strip(JSON.stringify((JSON.parse(kv.m.get(v3.V3_KEYS.main)!) as { sim?: unknown }).sim));
    expect(after).toBe(before);
    expect(kv.m.has(SAVE_KEYS.main)).toBe(false);
  });
  it('부탁 훅은 상태를 바꾸지 않는다(dispatch·저장 호출 0)', () => {
    const h = src('game/useMealAsk.ts');
    expect(h).not.toMatch(/dispatch\(|\.set\(|writeSave|store/);
  });
});

describe('시트 정식 UI: 스크린리더 라벨 · 터치 목표 44pt', () => {
  const sheet = src('screens/V3Sheets.tsx');
  const inkstone = sheet.slice(sheet.indexOf('export function InkstoneSheet'));
  it('줄은 button 역할 + 라벨 + 비활성 상태를 알린다', () => {
    expect(inkstone).toMatch(/accessibilityRole="button"/);
    expect(inkstone).toMatch(/accessibilityState=\{\{ disabled/);
    expect(inkstone).toMatch(/accessibilityLabel=\{note \? `\$\{label\}\. \$\{note\}` : label\}/);
  });
  it('줄 높이는 44pt 이상이고 눈에 띄는 숫자 상한이 없다', () => {
    const m = /\brow: \{[^}]*minHeight: (\d+)/.exec(inkstone);
    expect(m).not.toBeNull();
    expect(Number(m![1])).toBeGreaterThanOrEqual(44);
    expect(inkstone).not.toMatch(/\/\s*2|1\/2|spoons/);
  });
  it('갈기 줄은 갈기 중 칸 수를 live region으로 알린다', () => {
    expect(inkstone).toMatch(/accessibilityLiveRegion="polite"/);
  });
  it('시트 문구에 부재·죄책감·속마음 낱말 0(ko·en)', () => {
    const bad = /오랜만|기다렸|서운|보고 싶|그리워|외로|배고|배불|그만 먹|충분히|많이 먹|waited|missed you|lonely|hungry|full|enough/i;
    for (const l of ['ko', 'en'] as const)
      for (const [k, v] of Object.entries(M(l))) if (/^v3\.inkstone\./.test(k)) expect(v, `${l}:${k}`).not.toMatch(bad);
  });
});

describe('두 가닥(빗)·귀·새 포즈 필드 0(정적)', () => {
  it('부탁 큐·훅·판정 함수는 combAngle·combWobble·ear를 만들지 않는다', () => {
    const a = src('render/answer.ts');
    const i = a.indexOf('c.kind === CUE.mealAsk');
    const fn = a.slice(i, a.indexOf('if (rm) {', i));
    expect(fn.length).toBeGreaterThan(100);
    expect(fn).not.toMatch(/combAngle|combWobble|ear/i);
    const h = src('game/useMealAsk.ts');
    expect(h).not.toMatch(/comb|\bear[A-Z]/);
  });
  it('AnswerPose 필드 목록이 그대로다', () => {
    const f = answerPose({ kind: CUE.mealAsk, intensity: 2, net: false, fromX: 0, fromY: 0, at: 0 }, 500, false);
    expect(Object.keys(f).sort()).toEqual(['bleed', 'breathMs', 'combAngle', 'combWobble', 'drop', 'eyeB', 'eyeMix', 'gx', 'gy', 'hop', 'settle', 'tilt']);
  });
});
