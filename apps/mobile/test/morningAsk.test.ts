// V49 잠자리 화면 예절 + V50 한 아침 권함 하나(I-088·I-085 축소판): 권함 큐 판정·평점 요청은 이레 공유 권함의 다음 아침·잠든 뒤 요청 0.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { sim } from '@mong/core';
import { describe, expect, it } from 'vitest';
import { MORNING_ASK_MAX_MS, REVIEW_DELAY_MS, createReviewAsker, firstDayNotifOf, morningAskOf, type FirstDayNotifInput, type MorningAskInput } from '../src/game/reviewPolicy';

const line = (kind: sim.LineKind): sim.MorningLine => ({ kind, axis: null, keys: [] });
const base: MorningAskInput = { kind: 'change', mourn: false, asleep: false, sevenShown: false, reviewAsked: false, reviewOn: true, notifPending: false };

describe('morningAskOf — 한 아침 권함 하나(V50)', () => {
  it('이레 아침은 공유 권함, 평점은 그 다음 아침', () => {
    expect(morningAskOf({ ...base, kind: 'seven-day' })).toBe('share');
    expect(morningAskOf({ ...base, kind: 'change', sevenShown: true })).toBe('review');
    expect(morningAskOf({ ...base, kind: 'change', sevenShown: false })).toBeNull(); // 이레 전에는 평점 없음
  });
  it('이레 아침에 평점·알림 권한이 대기 중이어도 공유 하나만', () => {
    expect(morningAskOf({ ...base, kind: 'seven-day', notifPending: true, reviewAsked: false })).toBe('share');
  });
  it('평점 > 알림 권한 순, 하나만', () => {
    expect(morningAskOf({ ...base, sevenShown: true, notifPending: true })).toBe('review');
    expect(morningAskOf({ ...base, sevenShown: true, reviewAsked: true, notifPending: true })).toBe('notif');
    expect(morningAskOf({ ...base, notifPending: true })).toBe('notif');
  });
  it('애도 날은 모든 권함을 미룬다(우선)', () => {
    for (const kind of ['seven-day', 'change'] as const) {
      expect(morningAskOf({ ...base, kind, mourn: true, sevenShown: true, notifPending: true })).toBeNull();
    }
  });
  it('잠든 동안은 어떤 권함도 0', () => {
    expect(morningAskOf({ ...base, kind: 'seven-day', asleep: true })).toBeNull();
    expect(morningAskOf({ ...base, asleep: true, sevenShown: true, notifPending: true })).toBeNull();
  });
  it('평점 플래그 꺼짐·이미 물음이면 평점 없음', () => {
    expect(morningAskOf({ ...base, sevenShown: true, reviewOn: false })).toBeNull();
    expect(morningAskOf({ ...base, sevenShown: true, reviewAsked: true })).toBeNull();
  });
  it('28번째 아침까지 어느 아침이든 권함 ≤ 1, 평점은 이레 다음 아침 이후, 애도 날 0', () => {
    let sevenShown = false;
    let reviewAsked = false;
    let notifPending = true;
    let reviewMorning = -1;
    for (let day = 1; day <= 28; day++) {
      const kind: sim.LineKind = day === 7 ? 'seven-day' : 'change';
      const mourn = day === 8 || day === 28; // 8일차(평점 후보)·28번째 아침이 애도
      const ask = morningAskOf({ ...base, kind, mourn, sevenShown, reviewAsked, notifPending });
      if (mourn) expect(ask).toBeNull();
      if (ask === 'review') { reviewAsked = true; reviewMorning = day; }
      if (ask === 'notif') notifPending = false;
      if (kind === 'seven-day') sevenShown = true; // 이레 카드는 애도여도 공유 줄이 그려진다
    }
    expect(reviewMorning).toBe(9); // 8일 애도 → 미룸 → 다음 아침
  });
});

describe('아침 시퀀스 총시간', () => {
  it('권함은 카드 현상 뒤 한 번만, 늦어도 MORNING_ASK_MAX_MS 안', () => {
    expect(REVIEW_DELAY_MS).toBeLessThanOrEqual(MORNING_ASK_MAX_MS);
    expect(MORNING_ASK_MAX_MS).toBeLessThanOrEqual(5000);
    const timers: number[] = [];
    let seven = false;
    let asked = false;
    const asker = createReviewAsker({
      getAsked: () => asked, markAsked: () => { asked = true; }, featureOn: () => true, isActive: () => true, isAsleep: () => false,
      getSevenShown: () => seven, markSevenShown: () => { seven = true; },
      request: async () => undefined, setTimer: (_f, ms) => timers.push(ms),
    });
    expect(asker.onCardDeveloped(line('seven-day'), { mourn: false })).toBe('share');
    expect(timers).toHaveLength(0); // 이레 아침에는 평점 타이머 0
    expect(asker.onCardDeveloped(line('change'), { mourn: false })).toBe('review');
    expect(asker.onCardDeveloped(line('change'), { mourn: false })).toBeNull();
    expect(timers).toEqual([REVIEW_DELAY_MS]);
  });
});

describe('createReviewAsker — 잠자리·애도', () => {
  function h(over: { asleep?: boolean; seven?: boolean } = {}) {
    let asleep = over.asleep ?? false;
    let active = true;
    let seven = over.seven ?? true;
    let asked = false;
    const calls: string[] = [];
    const timers: (() => void)[] = [];
    const asker = createReviewAsker({
      getAsked: () => asked, markAsked: () => { asked = true; }, featureOn: () => true, isActive: () => active, isAsleep: () => asleep,
      getSevenShown: () => seven, markSevenShown: () => { seven = true; calls.push('sevenMark'); },
      request: async () => { calls.push('request'); }, setTimer: (fn) => timers.push(fn),
    });
    return { asker, calls, timers, setAsleep: (v: boolean) => (asleep = v), setActive: (v: boolean) => (active = v), asked: () => asked };
  }
  it('애도 날은 평점을 미루고(기록 안 함), 다음 아침에 묻는다', () => {
    const x = h();
    expect(x.asker.onCardDeveloped(line('change'), { mourn: true })).toBeNull();
    expect(x.asked()).toBe(false);
    expect(x.asker.onCardDeveloped(line('change'), { mourn: false })).toBe('review');
  });
  it('타이머 사이에 재우면 요청 0 — 깬 뒤 앞에 올 때까지 미룬다', () => {
    const x = h();
    x.asker.onCardDeveloped(line('change'), { mourn: false });
    x.setAsleep(true);
    x.timers[0]!();
    x.asker.onActive();
    expect(x.calls).toEqual([]);
    x.setAsleep(false);
    x.asker.onActive();
    expect(x.calls).toEqual(['request']);
  });
  it('이레 카드는 애도 날이어도 이레 공유 줄이 그려지므로 sevenShown을 기록한다', () => {
    const x = h({ seven: false });
    expect(x.asker.onCardDeveloped(line('seven-day'), { mourn: true })).toBeNull();
    expect(x.calls).toEqual(['sevenMark']);
  });
});

describe('V49 화면 꺼짐을 막지 않는다', () => {
  it('앱에 keep-awake 의존·호출이 없다', () => {
    const pkg = readFileSync(join(__dirname, '../package.json'), 'utf8');
    expect(pkg).not.toMatch(/keep-awake|keepawake/i);
    const game = readFileSync(join(__dirname, '../src/game/GameApp.tsx'), 'utf8');
    expect(game).not.toMatch(/activateKeepAwake|useKeepAwake|KeepAwake/);
  });
});

describe('첫날 낮 홈 알림 사전 문구(첫 밤 알림 공백 메움)', () => {
  const d: FirstDayNotifInput = { cards: 0, asleep: false, notifPending: true, kind: 'day', busy: false };
  it('첫날(꿈 카드 0장) 낮 홈에서 대기 중이면 띄운다', () => {
    expect(firstDayNotifOf(d)).toBe(true);
  });
  it('카드 1장 이상이면 기존 아침 큐만(첫날 규칙 아님)', () => {
    expect(firstDayNotifOf({ ...d, cards: 1 })).toBe(false);
  });
  it('잠든 동안·낮 홈이 아닐 때·권한 대기가 아닐 때 0', () => {
    expect(firstDayNotifOf({ ...d, asleep: true })).toBe(false);
    expect(firstDayNotifOf({ ...d, kind: 'night' })).toBe(false);
    expect(firstDayNotifOf({ ...d, notifPending: false })).toBe(false);
  });
  it('이름 묻기·부르기 힌트 등 다른 안내와 겹치면 뒤로 미룬다', () => {
    expect(firstDayNotifOf({ ...d, busy: true })).toBe(false);
  });
});
