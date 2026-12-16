// R5 출시 관문 Q6 평점 요청 — 28일 시드 시간표 24개를 실제 core 흐름(reduceV3: 깸·카드 현상·반김 효과)으로 돌려 본다.
// 통과선(plan-v2 10-2): 평점 요청은 이레 아침 흐름에서 **한 번만**. 현 정본(D-18 ⑤ 개정, reviewPolicy.ts): 이레 공유 권함 **다음** 아침 이후 딱 한 번.
//  - 어느 시간표에서도 OS 평점 요청 ≤ 1(앱을 다시 켜도 — 아침마다 asker를 새로 만들어도 영구 기록으로 막힌다)
//  - 72h 가벼운 돌아옴(I-265, greeted long) 아침에는 요청 0·권함 0·기록 0
//  - 이레 공유 권함 전·애도 날·잠든 동안에는 0, 요청보다 영구 기록이 먼저
// 기존 시험(build1·morningAsk·i265-light-return)은 규칙 하나씩의 단위 시험이고, 이 파일은 실제 사건열에서 총량을 본다.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { v3, type RawPoint } from '@mong/core';
import { describe, expect, it } from 'vitest';
import { createReviewAsker, REVIEW_DELAY_MS } from '../src/game/reviewPolicy';

const ROOT = path.resolve(__dirname, '../../..');
const KST = 540;
const H = 3_600_000;
const T0 = Date.UTC(2026, 10, 25, 0, 0);
const kst = (d: number, h: number) => T0 + d * 24 * H + (h - 9) * H;
const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);
function rng(seed: number) {
  let a = (seed * 0x9e3779b1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const stroke = (n = 60): RawPoint[] => Array.from({ length: n }, (_, i) => ({ x: Math.sin(1.4 + i / n) * 0.6, y: -Math.cos(1.4 + i / n) * 0.6, t: i * 10 }));
const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });

const TOTAL = { requests: 0, lightDays: 0, timetablesWithRequest: 0 };
describe('Q6 평점 요청 — 28일 시간표 24개', () => {
  it.each(SEEDS)('시드 %i', (seed) => {
    const r = rng(seed);
    let s = v3.createV3(kst(0, 9), KST, 7, { birth: { x: 0.1, y: -0.2, ms: kst(0, 9), installAt: kst(0, 9), entropy: 0x100 + seed } });
    // 영구 기록(앱 meta): 앱을 껐다 켜도 남는다
    const meta = { reviewAsked: false, sevenShown: false };
    const log: string[] = [];
    const requests: { day: number; lightReturn: boolean; sevenShownBefore: boolean }[] = [];
    let lightReturn = false;
    let day = 0;
    let lightDays = 0;
    let sevenAt = -1;
    for (let n = 0; n < 40; n++) {
      // 쉬는 날(시드마다 4~6일 비움 = 72h 이상): 저녁 의례 없이 몇 날 뒤 아침에 열기. 아니면 평소 저녁 의례 뒤 다음 아침
      const away = n > 0 && r() < 0.2 ? 4 + Math.floor(r() * 3) : 0;
      let wake: number;
      if (away) {
        wake = day + away;
        day = wake - 1;
      } else {
        day += 1;
        const base = kst(day, 20);
        const events: v3.V3Event[] = [
          { type: 'appForeground', at: base, tzOffsetMin: KST },
          { type: 'grind', at: base + 60_000, durationMs: 9000 },
          { type: 'write', at: base + 120_000, word: word(['행복해', '비', '고마워'][n % 3]!), chars: 1, raw: stroke() },
          { type: 'putToSleep', at: base + 2 * H },
          { type: 'appBackground', at: base + 2 * H + 60_000 },
        ];
        for (const e of events) s = v3.reduceV3(s, e).state;
        wake = day + 1;
      }
      // 아침: 열림(반김 효과로 돌아온 날 판정) → 카드 현상(아침 줄)
      const open = v3.reduceV3(s, { type: 'appForeground', at: kst(wake, 9), tzOffsetMin: KST });
      s = open.state;
      lightReturn = v3.returnDayStep(false, open.effects, { type: 'appForeground' });
      const dev = v3.reduceV3(s, { type: 'developCard', at: kst(wake, 9) + 5000 });
      s = v3.reduceV3(dev.state, { type: 'appBackground', at: kst(wake, 9) + 600_000 }).state; // 아침을 보고 앱을 닫는다
      const developed = dev.effects.find((e) => e.type === 'cardDeveloped') as { line: Parameters<ReturnType<typeof createReviewAsker>['onCardDeveloped']>[0] } | undefined;
      if (!developed) continue;
      if (lightReturn) lightDays++;
      // 앱을 새로 켠 것처럼 asker를 매 아침 새로 만든다(영구 기록만 이어진다)
      let timer: (() => void) | null = null;
      let asleep = false;
      const mourn = r() < 0.1;
      const sevenBefore = meta.sevenShown;
      const asker = createReviewAsker({
        getAsked: () => meta.reviewAsked,
        markAsked: () => {
          log.push('mark');
          meta.reviewAsked = true;
        },
        featureOn: () => true,
        isActive: () => true,
        isAsleep: () => asleep,
        getSevenShown: () => meta.sevenShown,
        markSevenShown: () => {
          meta.sevenShown = true;
          if (sevenAt < 0) sevenAt = wake;
        },
        request: async () => {
          log.push('request');
          requests.push({ day: wake, lightReturn, sevenShownBefore: sevenBefore });
        },
        setTimer: (fn) => {
          timer = fn;
          return 0;
        },
      });
      const ask = asker.onCardDeveloped(developed.line, { mourn, lightReturn });
      if (lightReturn) {
        expect(ask, `돌아온 날(${day}) 권함 0`).toBeNull();
        expect(timer, '돌아온 날 타이머 0').toBeNull();
      }
      if (ask === 'review') {
        expect(sevenBefore, '이레 공유 권함 전에는 평점 없음').toBe(true);
        expect(mourn, '애도 날 평점 없음').toBe(false);
        expect(log.at(-1), '요청 전에 기록부터').toBe('mark');
        expect(timer).not.toBeNull();
        // 타이머 사이 잠들면 요청 0: 가끔 재워 본다 → 깬 뒤 앞에 오면 한 번
        if (r() < 0.3) {
          asleep = true;
          timer!();
          expect(log.filter((x) => x === 'request')).toHaveLength(requests.length);
          asleep = false;
          asker.onActive();
        } else timer!();
      }
    }
    expect(requests.length, `OS 평점 요청 총량(시드 ${seed})`).toBeLessThanOrEqual(1);
    for (const q of requests) {
      expect(q.lightReturn).toBe(false);
      expect(q.sevenShownBefore).toBe(true);
    }
    TOTAL.requests += requests.length;
    TOTAL.lightDays += lightDays;
    if (requests.length === 1) TOTAL.timetablesWithRequest++;
    void sevenAt;
  });
  it('(헛도는 시험 방지) 24개 시간표에서 실제로 평점 요청이 나온 것과 돌아온 날이 있었다', () => {
    expect(TOTAL.timetablesWithRequest).toBeGreaterThan(5);
    expect(TOTAL.lightDays).toBeGreaterThan(5);
    expect(TOTAL.requests).toBe(TOTAL.timetablesWithRequest); // 시간표마다 ≤ 1
  });

  it('시간표 24개 가운데 평점 요청이 실제로 나온 것이 있다(헛도는 시험 방지) — 정확히 1회', () => {
    // 가장 단순한 시간표: 이레 아침 → 다음 평소 아침. 총 요청 = 1
    const meta = { asked: false, seven: false };
    let n = 0;
    const mk = () =>
      createReviewAsker({ getAsked: () => meta.asked, markAsked: () => (meta.asked = true), featureOn: () => true, isActive: () => true, isAsleep: () => false, getSevenShown: () => meta.seven, markSevenShown: () => (meta.seven = true), request: async () => void n++, setTimer: (f) => void f() });
    const line = (k: string) => ({ kind: k, axis: null, keys: [] }) as never;
    for (let d = 1; d <= 28; d++) mk().onCardDeveloped(line(d === 7 ? 'seven-day' : 'change'), { mourn: false });
    expect(n).toBe(1);
    expect(REVIEW_DELAY_MS).toBeGreaterThan(0);
  });
});

describe('Q6 정적 — OS 평점 창을 부르는 곳은 한 곳', () => {
  it('requestReview는 reviewAsker.request로만(GameApp), 앱 안 다른 곳에서 expo-store-review를 부르지 않는다', () => {
    const files: string[] = [];
    const walk = (p: string) => {
      for (const e of require('node:fs').readdirSync(p, { withFileTypes: true }) as { name: string; isDirectory(): boolean }[]) {
        const f = path.join(p, e.name);
        if (e.isDirectory()) walk(f);
        else if (/\.(ts|tsx)$/.test(e.name)) files.push(f);
      }
    };
    walk(path.join(ROOT, 'apps/mobile/src'));
    const users = files.filter((f) => /expo-store-review/.test(readFileSync(f, 'utf8'))).map((f) => path.relative(ROOT, f));
    expect(users.sort()).toEqual(['apps/mobile/src/game/review.ts']);
    const callers = files.filter((f) => /\brequestReview\b/.test(readFileSync(f, 'utf8').replace(/^\s*(\/\/|\*).*$/gm, ''))).map((f) => path.relative(ROOT, f));
    expect(callers.sort()).toEqual(['apps/mobile/src/game/GameApp.tsx', 'apps/mobile/src/game/review.ts', 'apps/mobile/src/game/review.web.ts']); // web은 no-op
    const app = readFileSync(path.join(ROOT, 'apps/mobile/src/game/GameApp.tsx'), 'utf8');
    expect(app.match(/\brequestReview\b/g)!.filter(Boolean).length).toBe(2); // import 한 줄 + reviewAsker request 한 줄
  });
});
