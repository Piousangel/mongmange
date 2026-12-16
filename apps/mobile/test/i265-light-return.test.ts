// I-265 앱 쪽: 돌아온 날(72h 이상 비운 뒤 첫 열림)에는 아침 권함 0 · '긴 잠 · 밤 n개' 줄 0 · 이름 묻기 0. 그다음 열림부터는 평소.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createReviewAsker, morningAskOf, type MorningAskInput } from '../src/game/reviewPolicy';

const base: MorningAskInput = { kind: 'seven-day', mourn: false, asleep: false, sevenShown: false, reviewAsked: false, reviewOn: true, notifPending: true, lightReturn: false };
const src = (p: string) => readFileSync(path.join(__dirname, '..', 'src', p), 'utf8');

describe('I-265 아침 권함', () => {
  it('돌아온 날은 어떤 조합이어도 권함 0', () => {
    for (const kind of ['seven-day', 'day'] as const)
      for (const sevenShown of [false, true])
        for (const notifPending of [false, true])
          expect(morningAskOf({ ...base, kind: kind as never, sevenShown, notifPending, lightReturn: true })).toBeNull();
  });

  it('보통 날은 그대로(공유 > 평점 > 알림)', () => {
    expect(morningAskOf(base)).toBe('share');
    expect(morningAskOf({ ...base, kind: 'day' as never, sevenShown: true })).toBe('review');
    expect(morningAskOf({ ...base, kind: 'day' as never, sevenShown: true, reviewAsked: true })).toBe('notif');
  });

  it('돌아온 날 평점은 타이머도 기록도 걸지 않는다 — 다음 평소 아침에 한 번', () => {
    const calls: string[] = [];
    let sevenShown = true;
    const a = createReviewAsker({
      getAsked: () => false, markAsked: () => calls.push('mark'), featureOn: () => true, isActive: () => true, isAsleep: () => false,
      getSevenShown: () => sevenShown, markSevenShown: () => { sevenShown = true; calls.push('seven'); },
      request: async () => calls.push('request'), setTimer: () => calls.push('timer'),
    });
    const line = { kind: 'day' } as never;
    expect(a.onCardDeveloped(line, { mourn: false, lightReturn: true })).toBeNull();
    expect(calls).toEqual([]);
    expect(a.onCardDeveloped(line, { mourn: false })).toBe('review');
    expect(calls).toEqual(['mark', 'timer']);
  });

  it('돌아온 날 이레 카드는 공유 권함을 보였다고 기록하지 않는다(다음 이레 권함이 살아 있다)', () => {
    let marked = false;
    const a = createReviewAsker({
      getAsked: () => false, markAsked: () => undefined, featureOn: () => true, isActive: () => true, isAsleep: () => false,
      getSevenShown: () => false, markSevenShown: () => { marked = true; }, request: async () => undefined, setTimer: () => 0,
    });
    expect(a.onCardDeveloped({ kind: 'seven-day' } as never, { mourn: false, lightReturn: true })).toBeNull();
    expect(marked).toBe(false);
  });
});

describe('I-265 화면 배선(정적)', () => {
  it('합친 밤 줄(morning.merged)은 돌아온 날 숨긴다', () => {
    const s = src('screens/MorningScreen.tsx');
    expect(s).toMatch(/!lightReturn\s*&&\s*developed\.card\.nightsMerged\s*>\s*1/);
  });
  it('GameApp은 돌아온 날 상태를 returnDayStep으로만 갱신하고 권함·이름 묻기에 건다', () => {
    const s = src('game/GameApp.tsx');
    expect(s).toContain('returnDayStep');
    expect(s).toMatch(/lightReturn:\s*lightReturn\.current/);
    expect(s).toMatch(/!lightReturn\.current\s*&&\s*namePromptNow/);
  });
  it('돌아온 날 화면 문구에 며칠·오랜만 류가 없다', () => {
    const ko = src('i18n/ko.ts');
    const homeKeys = ko.split('\n').filter((l) => /'(greet|return|home\.welcome)[^']*'/.test(l));
    for (const l of homeKeys) expect(l).not.toMatch(/오랜만|며칠|그동안|밀린/);
  });
});
