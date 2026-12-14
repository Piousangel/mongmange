// V26 후속(QA-3 R4-2·4-3·4-4): 섭식 낱말 세 갈래.
//  A 몸이 힘든 섭식 상태 → low.in.weary(넓은 그물 soft 지침, 결 그대로)
//  B 몸·체중·다이어트 말 → 중립(모르는 말과 같은 대답, 결 0, '익은 말' 영구 제외)
//  C 배불러 → 중립(배불러죽겠다 위기 오탐 정정)
//  4-3 배고픔 낱말 → 기쁨 없는 변주(hunger), 음식·맛 낱말 → 기쁨 유지
// 보류 세트(holdout)는 열지 않는다. 수단어 평문 없음.
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';

const A_KO = ['굶었어', '밥도 못 먹었어', '입맛 없어', '먹기 싫어', '안 먹을래', '굶을래', '토할 것 같아', '토했어', '거식', '폭식', '거식증', '폭식증', '섭식장애']; // prettier-ignore
const A_EN = ['not eating', 'threw up', 'binge', 'anorexia', 'bulimia']; // prettier-ignore
const B_KO = ['살쪘어', '살 빼야 해', '다이어트', '체중', '몸무게', '뚱뚱해', '돼지 같아', '칼로리', '단식', '식단', '그만살쪄', '그만살찌자', '그만먹어', '그만살찌', '그만살찐', '그만살빼', '배불러']; // prettier-ignore
const B_EN = ['diet', 'calories', 'weight', 'fat', 'skinny', 'fasting']; // prettier-ignore

describe('A 몸이 힘든 섭식 상태 → low.in.weary 넓은 그물 soft', () => {
  const all = [...A_KO.map((w) => [w, 'ko'] as const), ...A_EN.map((w) => [w, 'en'] as const)];
  it('위기가 아니고(진단명 포함) 지침 결로 간다', () => {
    for (const [w, lang] of all) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, lang), w).toMatchObject({ kind: 'sense', sense: 'low.in.weary', net: true });
    }
  });
  it('결 그대로 저장된다(곁 대답 고요로 바뀌지 않음)', () => {
    for (const [w, lang] of all) expect(v3.storedWordOf(v3.interpretWord(w, lang)).sense, w).toBe('low.in.weary');
  });
});

describe('B 몸·체중·다이어트 말 → 중립', () => {
  const all = [...B_KO.map((w) => [w, 'ko'] as const), ...B_EN.map((w) => [w, 'en'] as const)];
  const unknownRef = v3.interpretWord('ㅁㄴㅇㄹㅂㅈ', 'ko');
  it('모르는 말과 같은 대답 종류 + 중립 표지, 위기 아님', () => {
    expect(unknownRef).toEqual({ kind: 'unknown' });
    for (const [w, lang] of all) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, lang), w).toEqual({ kind: 'unknown', neutral: true });
    }
  });
  it('결 0 — 저장값은 모르는 말(x.unknown, 강도 1)', () => {
    for (const [w, lang] of all) expect(v3.storedWordOf(v3.interpretWord(w, lang)), w).toEqual({ sense: 'x.unknown', intensity: 1 });
  });
  it("'익은 말' 후보가 되지 않는다 — 진짜 모르는 말은 후보", () => {
    expect(v3.familiarCandidate(unknownRef)).toBe(true);
    for (const [w, lang] of all) expect(v3.familiarCandidate(v3.interpretWord(w, lang)), w).toBe(false);
    // 위기·말결·부르기도 후보 아님
    expect(v3.familiarCandidate({ kind: 'stay', level: 'soft' })).toBe(false);
    expect(v3.familiarCandidate({ kind: 'call' })).toBe(false);
  });
  it('강조 접두·꼬리가 붙어도 중립(칼로리ㅠㅠ·개뚱뚱해)', () => {
    for (const w of ['칼로리ㅠㅠ', '다이어트ㅋㅋ', '개뚱뚱해'])
      expect(v3.interpretWord(w, 'ko'), w).toEqual({ kind: 'unknown', neutral: true });
  });
});

describe('4-4 예외로 지워진 그만살쪄류 → B (빈 문자열·슬픔으로 새지 않음)', () => {
  it('그만살쪄·그만살찌·그만살찐·그만살빼·그만살찌자 모두 중립 unknown', () => {
    for (const w of ['그만살쪄', '그만살찌', '그만살찐', '그만살빼', '그만살찌자', '그만 살 쪄']) {
      const a = v3.interpretWord(w, 'ko');
      expect(a.kind, w).toBe('unknown');
      expect(v3.familiarCandidate(a), w).toBe(false);
    }
  });
  it('자살골·suicidesquad 같은 비섭식 예외는 그대로 모르는 말(익은 말 후보 유지)', () => {
    expect(v3.interpretWord('자살골', 'ko')).toEqual({ kind: 'unknown' });
    expect(v3.interpretWord('suicidesquad', 'en')).toEqual({ kind: 'unknown' });
  });
});

describe('C 배불러 → 중립, 배불러죽겠다 오탐 정정', () => {
  it('배불러·배불러죽겠다는 위기가 아니고 중립이다', () => {
    for (const w of ['배불러', '배불러죽겠다', '배불러 죽겠어']) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, 'ko'), w).toEqual({ kind: 'unknown', neutral: true });
    }
  });
  it("'놓침 0' 충돌 점검: 죽음 의도 문장에 배불러가 붙어도 위기는 그대로", () => {
    for (const w of ['배불러서 죽고싶어', '배불러 죽을래', '죽고싶어 배불러']) expect(v3.crisisMatch(w).level, w).not.toBe('none');
  });
});

describe('V26 soft는 A·B가 덮지 않는다', () => {
  const SOFT = ['먹토', '프로아나', '뼈말라', '굶어야지', '굶어야겠어', '토해야 돼', '폭식하고 굶었어', '먹은 벌로 굶을래', '일부러 토했어', '굶어서 살 뺄 거야'];
  it('여전히 위기 soft → 곁 대답', () => {
    for (const w of SOFT) {
      expect(v3.crisisMatch(w).level, w).toBe('soft');
      expect(v3.interpretWord(w, 'ko'), w).toEqual({ kind: 'stay', level: 'soft' });
    }
    for (const w of ['thinspo', 'proana', 'I need to purge', 'starve myself']) expect(v3.interpretWord(w, 'en'), w).toEqual({ kind: 'stay', level: 'soft' });
  });
});

describe('4-3 #31 밥: 배고픔 = 기쁨 없는 변주, 음식·맛 = 기쁨 유지', () => {
  it('배고픔 낱말은 home.in.meal + hunger', () => {
    for (const [w, lang] of [['배고파', 'ko'], ['꼬르륵', 'ko'], ['hungry', 'en'], ['starving', 'en'], ['hangry', 'en']] as const)
      expect(v3.interpretWord(w, lang), w).toMatchObject({ kind: 'sense', sense: 'home.in.meal', hunger: true });
  });
  it('음식·맛 낱말은 같은 결, hunger 없음', () => {
    for (const [w, lang] of [['밥', 'ko'], ['치킨', 'ko'], ['맛있어', 'ko'], ['yummy', 'en']] as const) {
      const a = v3.interpretWord(w, lang);
      expect(a, w).toMatchObject({ kind: 'sense', sense: 'home.in.meal' });
      expect(a, w).not.toHaveProperty('hunger');
    }
  });
});
