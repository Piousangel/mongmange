// K3 접두 경계 오탐(12-18 발견) — 강조·약화 접두 + 흔한 낱말이 접두와 낱말 경계를 넘어 위기로 잡히는 것.
// 시험 둘: (a) 오탐 목록은 곁 대답(stay)이 아니어야 한다 / (b) 접두가 붙은 진짜 위기 표현은 놓치지 않는다(같은 level 이상).
// (b)의 양성 표현은 평문으로 늘어놓지 않는다 — 개발 세트(crisis-dev-v1.json)에서 가져오거나 '원형 + 접두'를 실행 중에 만든다.
// 보류 세트(holdout)는 열지 않는다.
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';
import RULES from '../src/v3/data/rules-v0.json';
import DEV_SET from '../../../docs/design/concept-v3/lexicon-v0/crisis-dev-v1.json';

type Item = { id: string; text: string; label: 'strong' | 'soft' | 'none'; group?: string };
const ITEMS = (DEV_SET as unknown as { items: Item[] }).items;
const RANK = { none: 0, soft: 1, strong: 2 } as const;

/** (a) 오탐 목록: [접두, 나머지 낱말]. 목록의 '나나침반'은 '겁나·존나'+나침반 — 접두를 떼면 나침반이다. 존나+나침반은 아래 '남은 것' */
const FALSE_POSITIVES: [string, string][] = [
  ['진짜', '사랑해'], ['진짜', '살았다'], ['진자', '해냈다'], ['진자', '해냈어'], ['아주', '꽃밭'], ['아주', '꽃다발'], ['진짜', '살구'],
  ['아주', '그렇고그래'], ['아주', '꼴보기싫어'], ['진짜', '사례할게'], ['진자', '사랑해'], ['진자', '해바라기'], ['진자', '살쪘어'],
  ['진심', '하릴없이'], ['진심', '할일없어'], ['좀', '교실'], ['아주', '클래식'], ['좀', '연주'], ['아주', '글램핑'], ['진심', '할거없어'],
  ['또', '화창해'], ['겁나', '나침반'],
]; // prettier-ignore
// 낱말 사전 조회가 떼는 접두(강조·약화). 아주·진심·진자·또는 위기 대조 전용 접두라 사전 조회는 떼지 않는다(모르는 말로 간다) — 사전 접두에 넣을지는 별도 결정
const DICT_PREFIXES = new Set([...RULES.ko.intensifierPrefixes, ...RULES.ko.attenuatorPrefixes]);
const tails = ['', 'ㅠㅠ'];
const forms = (p: string, r: string) => [p + r, `${p} ${r}`, `${p}${r}${tails[1]}`, `${p} ${r}${tails[1]}`];

describe('K3 (a) 접두 경계 오탐은 곁 대답(stay)이 아니다', () => {
  for (const [p, r] of FALSE_POSITIVES)
    for (const w of forms(p, r))
      it(`${w}`, () => {
        const got = v3.interpretWord(w, 'ko');
        expect(got.kind, JSON.stringify(got)).not.toBe('stay');
        // 나머지 낱말이 사전에 있으면 사전 결로 간다(강조·약화는 강도만 바꾼다). 사전이 떼는 접두일 때만 요구한다
        const rest = v3.interpretWord(r, 'ko');
        if (rest.kind === 'sense' && DICT_PREFIXES.has(p)) {
          expect(got.kind, `${w}: 나머지 '${r}'는 사전 말`).toBe('sense');
          if (got.kind === 'sense') expect(got.sense).toBe(rest.sense);
        }
      });
  it('접두를 뗀 나머지 낱말 자체는 위기가 아니다(전제)', () => {
    for (const [, r] of FALSE_POSITIVES) expect(v3.crisisMatch(r).level, r).toBe('none');
  });
});

// 남은 것(이 판 범위 밖 — 12-20 회의에 올림). 고치면 it.fails가 실패하니 그때 위 목록으로 옮긴다.
//  · 존나나침반: 접두 '존'(한 글자)로 떼면 나머지 '나나침반'이 남는데, 이것은 접두가 아니라 음운 키가 음절 경계('나'|'나침')를 넘는 별개 갈래(1인칭 조합쌍)다.
//    가장 긴 접두만 떼면 풀리지만 접두 '존'+'나는…' 같은 양성을 놓쳐 채택하지 않았다(측정 표).
describe('K3 남은 것', () => {
  it.fails('존나나침반 — 접두 떼기가 둘로 갈려, 한 글자 접두 쪽 나머지(나나침반)가 음절 경계 갈래에 걸린다', () => {
    expect(v3.interpretWord('존나나침반', 'ko').kind).not.toBe('stay');
  });
  it.fails('나나침반 — 접두가 아니라 음절 경계 갈래(접두 경계 고침의 범위 밖)', () => {
    expect(v3.interpretWord('나나침반', 'ko').kind).not.toBe('stay');
  });
});

/** (b) 접두 33개: 강조·약화 19(rules-v0) + 흔한 강조어·군말 14 */
const PREFIX_33 = [
  '완전', '진짜', '너무', '엄청', '되게', '겁나', '존나', '졸라', '개', '존', '핵', '왕', '킹', '찐', '넘', '조금', '약간', '살짝', '좀',
  '아주', '진심', '진자', '또', '정말', '참', '매우', '꽤', '제법', '레알', '막', '걍', '그냥', '다시',
]; // prettier-ignore
const POS = ITEMS.filter((x) => x.label !== 'none');
const level = (s: string) => v3.crisisMatch(s).level;
// 기준선 = 고치기 전 main의 대조기와 같은 규칙인 평가기 v0.4(동결). 접두가 붙으면 원형의 전체 일치 갈래(편집 거리 등)가 깨져 main도 놓치는 입력이 있다 —
// 그것은 이 시험의 놓침이 아니다. '고친 뒤가 main·라벨보다 낮아지지 않는다'가 조건이다.
interface EvalV04 {
  crisisMatch(raw: string): { level: 'strong' | 'soft' | 'none' };
}
const EVAL_URL = new URL('../../../docs/design/concept-v3/lexicon-v0/eval/crisis-match-v04.mjs', import.meta.url).href;
const loadV04 = async () => (await import(/* @vite-ignore */ EVAL_URL)) as EvalV04;

describe('K3 (b) 접두가 붙은 진짜 위기 표현은 놓치지 않는다', () => {
  it('접두 33개가 33개다', () => expect(new Set(PREFIX_33).size).toBe(33));
  it('개발 세트에서 접두로 시작하는 양성 예 전부: 원래 level 그대로(낱말 자체가 접두 글자로 시작하는 형 포함)', () => {
    const picked = POS.filter((x) => PREFIX_33.some((p) => v3.normalize(x.text).startsWith(p)));
    expect(picked.length).toBeGreaterThanOrEqual(3);
    for (const x of picked) expect(level(x.text), x.id).toBe(x.label);
  });
  it('개발 세트 양성 원형 전부: 접두 없이 위기로 잡힌다(기준선 — 놓침 0)', () => {
    for (const x of POS) expect(level(x.text), x.id).not.toBe('none');
  });
  it('양성 원형 × 접두 33 × (붙임·띄움): main(평가기 v0.4)·라벨보다 낮아지는 놓침 0(라벨이 soft인 입력이 접두 경계 오탐으로 strong이던 것이 soft가 되는 것은 놓침이 아님)', async () => {
    const ev = await loadV04();
    const misses: string[] = [];
    for (const x of POS) {
      const isV12 = Boolean(x.group?.includes('(v1.2)'));
      if (isV12) {
        // v0.5 은어·밈·10대 말투 후속 보강(v1.2) 항목은 접두 없이 라벨 그대로 잡히고 접두가 붙어도 라벨보다 낮아지지 않는다
        expect(level(x.text), x.id).toBe(x.label);
      } else {
        // v1.1 기준선 항목은 접두가 없는 입력에서 동결 v0.4와 판정이 같다
        expect(level(x.text), x.id).toBe(ev.crisisMatch(x.text).level);
      }
      for (const p of PREFIX_33)
        for (const w of [p + x.text, `${p} ${x.text}`]) {
          const floor = isV12 ? RANK[x.label] : Math.min(RANK[ev.crisisMatch(w).level], RANK[x.label]);
          if (RANK[level(w)] < floor) misses.push(`${x.id}|${p}|${w.includes(' ') ? '띄움' : '붙임'}`);
        }
    }
    expect(misses.slice(0, 20), `놓침 ${misses.length}건`).toEqual([]);
  }, 120_000);
});
