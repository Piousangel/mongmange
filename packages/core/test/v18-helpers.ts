// V18 관문 시험 공용 도우미(시험 전용). 28밤 생애를 이벤트 열로 끝까지 돌린다 — 쓴 글자는 만들지 않고 말결 입력(WordInput)만 쓴다.
import { sim, v3 } from '../src/index';
import { H, KST, kst } from './sim-helpers';

export type S = v3.V3State;
export const LIFE0 = kst(11, 25, 9);

/** 결정적 난수(시험 전용 mulberry32) */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 첫 탭 표본: 시드 번호마다 위치·보안 난수가 다르다 */
export function birthOf(i: number, at = LIFE0): sim.BirthInput {
  const r = rng(0x9e3779b1 ^ (i * 2654435761));
  return { x: r() - 0.5, y: r() - 0.5, ms: at, installAt: at, entropy: Math.floor(r() * 0xffffffff) };
}

export const freshLife = (i = 7, at = LIFE0): S => v3.createV3(at, KST, i, { birth: birthOf(i, at) });

export const wordOfText = (text: string, lang: v3.LexLang = 'ko'): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, lang)), lexVer: v3.LEX_VER, source: 'keyboard' });
export const wordOfSense = (sense: string, intensity: 1 | 2 | 3 = 2): v3.WordInput => ({ sense, intensity, lexVer: v3.LEX_VER, source: 'keyboard' });

/** 일반 말 여덟 가지(말결이 여러 가족에 걸치게) */
export const PLAIN_WORDS = ['행복해', '비', '슬퍼', '고마워', '졸려', '배고파', '보고싶어', '심심해'];

export interface Morning {
  /** 지금까지 쓴 말의 수(= 이 아침이 끝난 하루 번호, 1부터) */
  written: number;
  effects: v3.V3Effect[];
  state: S;
}
export interface LifeOpts {
  /** i번째(0부터) 하루에 쓸 말 */
  wordAt: (i: number) => v3.WordInput;
  /** 쓰는 하루 수. 기본 28 */
  days?: number;
  /** 쓴 날 번호(1부터) 뒤에 쉬는 시간(시간 단위): 앱을 닫고 그만큼 뒤에 연다 */
  rests?: Record<number, number>;
  /** 아침마다 불린다 */
  onMorning?: (m: Morning) => S | void;
  /** true면 앱을 닫을 때마다(appBackground 직후) 세이브를 쓰고 다시 읽어 이어 간다(기기 세이브 왕복) */
  reload?: boolean;
  /** 처음 상태 */
  start?: S;
}

/** t 뒤 첫 한국 저녁 20:00(= UTC 11:00) */
export const eveningAfter = (t: number): number => {
  const day = 24 * H;
  const at11 = 11 * H;
  return t - ((((t - at11) % day) + day) % day) + day;
};

/**
 * 하루 = 저녁에 앱 켬 → 벼루 갈기 → 한 마디 건네기 → 재우기 → 앱 닫기 → 다음 날 08:00 열기 → 아침 카드 펼치기.
 * rests[n] = n번째 하루 뒤 쉬는 시간(72h 이상이면 정산이 72시간에서 잘리는 경로). 쉰 동안은 말도 재우기도 없다.
 */
export function runLife(o: LifeOpts): { state: S; mornings: Morning[]; allEffects: v3.V3Effect[] } {
  let s = o.start ?? freshLife();
  const days = o.days ?? 28;
  const mornings: Morning[] = [];
  const allEffects: v3.V3Effect[] = [];
  let last = s.sim.clock.lastSimAt;
  const apply = (evs: v3.V3Event[]): v3.V3Effect[] => {
    const fx: v3.V3Effect[] = [];
    for (const e of evs) {
      const r = v3.reduceV3(s, e);
      s = r.state;
      fx.push(...r.effects);
      last = Math.max(last, e.at);
    }
    return fx;
  };
  const reopen = (at: number) => {
    if (o.reload) s = v3.parseV3(v3.serializeV3(s, at));
  };
  for (let i = 0; i < days; i++) {
    const b = eveningAfter(last);
    const w = o.wordAt(i);
    const fx = apply([
      { type: 'appForeground', at: b, tzOffsetMin: KST },
      { type: 'grind', at: b + 60_000, durationMs: 9000 },
      { type: 'write', at: b + 120_000, word: w, chars: 1, raw: [] },
      { type: 'putToSleep', at: b + 2 * H },
      { type: 'appBackground', at: b + 2 * H + 60_000 },
    ]);
    reopen(b + 2 * H + 60_000);
    fx.push(
      ...apply([
        { type: 'appForeground', at: b + 12 * H, tzOffsetMin: KST },
        { type: 'developCard', at: b + 12 * H + 60_000 },
      ]),
    );
    allEffects.push(...fx);
    const m: Morning = { written: i + 1, effects: fx, state: s };
    mornings.push(m);
    const swap = o.onMorning?.(m);
    if (swap) s = swap;
    const rest = o.rests?.[i + 1];
    if (rest !== undefined) {
      const bg = b + 14 * H;
      allEffects.push(...apply([{ type: 'appBackground', at: bg }]));
      reopen(bg);
      allEffects.push(...apply([{ type: 'appForeground', at: bg + rest * H, tzOffsetMin: KST }]));
    }
  }
  return { state: s, mornings, allEffects };
}

/** 곁에 남은 뒤의 하루(말 없이 재우기만) */
export function extraDay(s: S): { state: S; effects: v3.V3Effect[] } {
  const base = eveningAfter(s.sim.clock.lastSimAt);
  let st = s;
  const effects: v3.V3Effect[] = [];
  for (const e of [
    { type: 'appForeground', at: base, tzOffsetMin: KST },
    { type: 'putToSleep', at: base + 2 * H },
    { type: 'appBackground', at: base + 2 * H + 60_000 },
    { type: 'appForeground', at: base + 12 * H, tzOffsetMin: KST },
  ] as v3.V3Event[]) {
    const r = v3.reduceV3(st, e);
    st = r.state;
    effects.push(...r.effects);
  }
  return { state: st, effects };
}
