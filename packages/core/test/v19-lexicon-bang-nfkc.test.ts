// D1(V18 관문 시험이 찾은 결함): 영어 낱말 + '!'가 사전 조회를 깼고(위기 대조의 help! → helpi 바꿈이 사전 경로까지 번짐),
// 전각 영문은 NFKC가 없어 사전·위기 해시에 안 걸렸다. 위기 평문 낱말은 저장소 밖 — 여기서는 가짜 해시를 주입한다(v18-word-crisis와 같은 방식).
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';
import KO_DOC from '../src/v3/data/ko-sample.json';
import EN_DOC from '../src/v3/data/en-sample.json';

type Entry = { lemma: string; forms: string[]; sense: string; flags: string[] };
const KO = (KO_DOC as { entries: Entry[] }).entries;
const EN = (EN_DOC as { entries: Entry[] }).entries;
const isCrisis = (e: Entry) => e.flags.some((f) => f.startsWith('crisis'));
const surfaces = (es: Entry[]) => [...new Set(es.filter((e) => !isCrisis(e)).flatMap((e) => [e.lemma, ...e.forms]).filter((f) => /^[a-z]+$/.test(f)))];
/** 반각 ASCII(!~) → 전각(！～), 공백 제외 */
const wide = (s: string) => [...s].map((c) => (c >= '!' && c <= '~' ? String.fromCodePoint(c.codePointAt(0)! + 0xfee0) : c)).join('');

describe('(a) 영어 표면형 + 끝 문장부호 = 같은 대답', () => {
  const all = surfaces(EN);
  it('표면형이 충분히 있다', () => expect(all.length).toBeGreaterThan(300));
  for (const tail of ['!', '!!', '.', '?', '?!', '...']) {
    it(`전부 +'${tail}'`, () => {
      const bad = all.filter((f) => JSON.stringify(v3.interpretWord(f + tail, 'en')) !== JSON.stringify(v3.interpretWord(f, 'en')));
      expect(bad.slice(0, 10)).toEqual([]);
    });
  }
  it('보고된 사례', () => {
    for (const w of ['happy', 'sad', 'rain']) expect(v3.interpretWord(`${w}!`, 'en')).toEqual(v3.interpretWord(w, 'en'));
    expect(v3.interpretWord('happy!', 'en')).toMatchObject({ kind: 'sense', sense: 'bright.in.joy' });
  });
});

describe('(b) 전각 = 반각(NFKC)', () => {
  it('영어 표면형 전각(+전각 느낌표)도 같은 대답', () => {
    const bad = surfaces(EN).filter((f) => JSON.stringify(v3.interpretWord(wide(f) + '！', 'en')) !== JSON.stringify(v3.interpretWord(f, 'en')) || JSON.stringify(v3.interpretWord(wide(f), 'en')) !== JSON.stringify(v3.interpretWord(f, 'en')));
    expect(bad.slice(0, 10)).toEqual([]);
  });
  it('모르는 말 전각도 모르는 말', () => expect(v3.interpretWord('ｑｚｖｘ', 'en')).toEqual({ kind: 'unknown' }));
  it('normalize는 전각을 접는다', () => expect(v3.normalize('ＨＡＰＰＹ')).toBe('happy'));
});

describe('(c) 위기: 전각 변형도 곁 대답(가짜 해시)', () => {
  const PEPPER = 'd1-test-pepper:';
  const table = (strong: string[], soft: string[]): v3.MeansTable => ({ pepper: PEPPER, strong: strong.map((w) => v3.meansHash(PEPPER, w)), soft: soft.map((w) => v3.meansHash(PEPPER, w)) });
  const T = table(['qzvx'], ['wqxz']);
  it('반각·전각·전각+느낌표 모두 같은 단계', () => {
    for (const [w, level] of [['qzvx', 'strong'], ['wqxz', 'soft']] as const)
      for (const v of [w, wide(w), wide(w) + '！', w.toUpperCase(), wide(w.toUpperCase()), `${w}!`])
        expect(v3.interpretWord(v, 'en', [], T), v).toEqual({ kind: 'stay', level });
  });
  it('전각 변형이 위기 대조 결과 단계를 바꾸지 않는다', () => {
    expect(v3.crisisMatch(wide('qzvx'), T).level).toBe('strong');
    expect(v3.crisisMatch('hello', T).level).toBe('none');
    expect(v3.crisisMatch(wide('hello'), T).level).toBe('none');
  });
});

describe('(d) 한국어: NFKC가 한글·자모를 건드리지 않는다', () => {
  it('한글 음절·호환 자모·NFD가 그대로', () => {
    expect(v3.normalize('ㅋㅋㅋ')).toBe('ㅋㅋㅋ');
    expect(v3.normalize('ㅠㅠ')).toBe('ㅠㅠ');
    expect(v3.normalize('행복해'.normalize('NFD'))).toBe('행복해');
    expect(v3.normalize('ㅎㅏㄴ')).toBe('ㅎㅏㄴ');
  });
  it('한국어 표면형 판정이 전각 영문 외에는 같다', () => {
    for (const f of KO.flatMap((e) => [e.lemma, ...e.forms]).filter((f) => /[가-힣]/.test(f)).slice(0, 400))
      expect(v3.interpretWord(f.normalize('NFD'), 'ko')).toEqual(v3.interpretWord(f, 'ko'));
  });
});
