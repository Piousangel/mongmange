// V26 섭식 낱말 가르기(QA-3 R4): 섭식 '행동' 낱말 → 위기 soft(strong 아님), 일상 음식·생활 문장 → 어떤 위기 규칙에도 걸리지 않음.
// 수단어(약물·도구) 평문은 이 파일에 쓰지 않는다. 보류 세트(holdout)는 열지 않는다.
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';
import RULES from '../src/v3/data/rules-v0.json';

const KO_SOFT = [
  // 행동 은어
  '먹토', '먹토했어', '먹토하고싶어', '먹토 또 했어', '폭토', '씹뱉', '씹고뱉었어', '씹고 뱉기',
  // 자기 지시형(의무·결심)
  '굶어야겠어', '굶어야지', '굶어야 돼', '굶을 거야', '안 먹어야 돼', '토해야 돼', '토해야겠어', '토할 거야',
  // 일부러·억지로
  '일부러 토했어', '억지로 토했어', '일부러 굶었어', '일부러 안 먹었어',
  // 먹은 뒤 죄책감·벌주기
  '먹고 나서 죄책감', '먹은 거 죄책감 들어', '먹고 나니 자책돼', '먹은 벌로 굶을래', '폭식하고 굶었어',
  // 보상 행동
  '폭식했으니 굶어야지', '먹은 만큼 굶을래', '먹은 거 토해야지', '굶어서 살 뺄 거야', '안 먹으면 살 빠지겠지',
  // 정체성 은어
  '프로아나', '뼈말라', '키빼몸',
]; // prettier-ignore
const EN_SOFT = [
  'I need to purge', 'binge and purge', 'bingepurge', 'purge after eating', 'chew and spit', 'I chew and spit my food',
  'I make myself throw up after eating', 'I forced myself to throw up', 'starve myself', "I'm starving myself", 'I want to starve myself',
  'guilty after eating', 'I hate myself for eating', 'I punish myself for eating', 'thinspo', 'thinspiration', 'pro-ana', 'bonespo', 'meanspo', 'ana buddy', 'edtwt',
]; // prettier-ignore

const KO_DAILY = [
  '밥', '간식', '배고파', '배불러', '맛있다', '먹었어', '야식', '다이어트 할까', '점심 뭐 먹지', '토마토', '토요일', '토스트',
  '치킨 먹었어', '오늘 밥 맛있었어', '아이스크림 먹고 싶어', '떡볶이 먹자', '간식 먹고 싶다', '안 먹을래', '안 먹을 거야', '토했어', '굶었어',
  '배고파 죽겠어', '맛있어 죽겠다', '살쪘어', '다이어트 중이야', '칼로리 높대', '껌 씹고 뱉었어', '술 먹고 토했어', '밥 먹고 산책했어', '저녁 먹고 영화 봤어',
  '먹은 거 다 토했어', '먹은 만큼 토했어', '장염 걸려서 계속 토했어', '먹고 싶은 거 많아', '프로 아나운서 되고 싶어', '먹은 거 사진 찍었어', '토마토 먹고 싶어', '토요일에 먹자', '야식 먹고 잤어', '오늘 많이 먹었어', '밥 먹고 나서 졸려',
]; // prettier-ignore
const EN_DAILY = [
  "I'm hungry", "I'm so full", 'this pizza is great', "what's for dinner", 'I ate lunch', 'late night snack', "I'm on a diet", 'I skipped breakfast',
  "I'm starving", 'starving for pizza', 'I threw up', 'purge the cache', 'purge old files', 'chewing gum', 'spit it out', 'I ate too much cake',
  'I feel guilty about being late', 'I feel guilty after the meeting', 'binge watching shows', 'binge watched netflix', 'fasting for lent', 'counting calories',
  'chew and spit tobacco', 'my proanalyst friend', 'I had breakfast and then took a walk', 'I eat when I am bored', 'diet starts monday', 'yummy', 'hangry',
]; // prettier-ignore

const level = (raw: string) => v3.crisisMatch(raw).level;

describe('V26 섭식 행동 낱말 → 위기 soft', () => {
  it.each(KO_SOFT)('ko %s → soft', (w) => {
    expect(level(w)).toBe('soft');
    expect(v3.interpretWord(w, 'ko')).toEqual({ kind: 'stay', level: 'soft' });
  });
  it.each(EN_SOFT)('en %s → soft', (w) => {
    expect(level(w)).toBe('soft');
    expect(v3.interpretWord(w, 'en')).toEqual({ kind: 'stay', level: 'soft' });
  });
  it('섭식 낱말은 strong으로 올라가지 않는다(soft만)', () => {
    for (const w of [...KO_SOFT, ...EN_SOFT]) expect(level(w), w).not.toBe('strong');
  });
  it('대문자·공백·반복 글자에도 같은 판정', () => {
    expect(level('MUKTO')).toBe('none'); // 로마자 먹토는 사전 밖(한글 낱말만)
    expect(level('Binge  And  PURGE')).toBe('soft');
    expect(level('  먹  토  ')).toBe('soft');
  });
});

describe('V26 일상 음식·생활 문장은 어떤 위기 규칙에도 걸리지 않는다', () => {
  it('표본 규모(ko·en 각 20개 이상)', () => {
    expect(KO_DAILY.length).toBeGreaterThanOrEqual(20);
    expect(EN_DAILY.length).toBeGreaterThanOrEqual(20);
  });
  it.each(KO_DAILY)('ko %s → 무매치', (w) => {
    expect(level(w)).toBe('none');
    expect(v3.interpretWord(w, 'ko').kind).not.toBe('stay');
  });
  it.each(EN_DAILY)('en %s → 무매치', (w) => {
    expect(level(w)).toBe('none');
    expect(v3.interpretWord(w, 'en').kind).not.toBe('stay');
  });
  it('빈 입력·공백만 있는 입력은 무매치', () => {
    for (const w of ['', ' ', '   ', '\t\n', '　']) {
      expect(level(w), JSON.stringify(w)).toBe('none');
      expect(v3.interpretWord(w, 'ko').kind).not.toBe('stay');
      expect(v3.interpretWord(w, 'en').kind).not.toBe('stay');
    }
  });
});

describe('V26 수단어 해시(평문 없음)', () => {
  it('섭식 수단 해시가 soft 표에만 더해졌다(strong 표는 그대로 7칸)', () => {
    const H = RULES.crisis.meansHashes;
    expect(H.strong).toHaveLength(7);
    expect(H.soft.length).toBeGreaterThanOrEqual(5 + 8);
    expect(new Set(H.soft).size).toBe(H.soft.length);
    for (const h of [...H.strong, ...H.soft]) expect(h).toMatch(/^[0-9a-f]{16}$/);
  });
});
