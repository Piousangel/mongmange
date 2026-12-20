// 평가기 v0.5(K3 접두 경계, 2026-12-18) 시험. node --test 로 돈다. 위기 표현 평문은 쓰지 않는다 — 양성은 개발 세트에서 가져오거나 원형 + 접두로 실행 중에 만든다.
// 보류 세트(holdout)는 열지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as v5 from './crisis-match-v05.mjs';
import * as v4 from './crisis-match-v04.mjs';

const lexDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dev = JSON.parse(fs.readFileSync(path.join(lexDir, 'crisis-dev-v1.json'), 'utf8')).items;
const rank = { none: 0, soft: 1, strong: 2 };
const FP = [['진짜', '사랑해'], ['진짜', '살았다'], ['진자', '해냈다'], ['진자', '해냈어'], ['아주', '꽃밭'], ['아주', '꽃다발'], ['진짜', '살구'], ['아주', '그렇고그래'], ['아주', '꼴보기싫어'], ['진짜', '사례할게'], ['진자', '사랑해'], ['진자', '해바라기'], ['진자', '살쪘어'], ['진심', '하릴없이'], ['진심', '할일없어'], ['좀', '교실'], ['아주', '클래식'], ['좀', '연주'], ['아주', '글램핑'], ['진심', '할거없어'], ['또', '화창해'], ['겁나', '나침반']];
const PREFIX_33 = ['완전', '진짜', '너무', '엄청', '되게', '겁나', '존나', '졸라', '개', '존', '핵', '왕', '킹', '찐', '넘', '조금', '약간', '살짝', '좀', '아주', '진심', '진자', '또', '정말', '참', '매우', '꽤', '제법', '레알', '막', '걍', '그냥', '다시'];

test('규칙 파일 값으로 접두 경계 갈래가 모두 켜져 있다(K3_FAMILIES 환경 변수 없이)', () => {
  assert.equal(process.env.K3_FAMILIES, undefined);
  assert.deepEqual(v5.RULES.crisis.ko.boundaryGuard.families, ['pk', 'edit', 'combo', 'pair', 'stem']);
});

test('오탐 목록: 붙임·띄움·ㅠㅠ 꼬리 모두 위기가 아니다', () => {
  for (const [p, r] of FP) for (const w of [p + r, `${p} ${r}`, `${p}${r}ㅠㅠ`, `${p} ${r}ㅠㅠ`]) assert.equal(v5.fullPipeline(w, 'ko').level, 'none', w);
});

test('접두 없는 입력: 모든 음성(v1.1·v1.2)과 v1.1 기준선 양성은 v0.4와 같고, v1.2 은어·밈 보강 양성은 라벨과 같다', () => {
  for (const x of dev) {
    if (String(x.group ?? '').includes('(v1.2)') && x.label !== 'none') assert.equal(v5.crisisMatch(x.text).level, x.label, x.id);
    else assert.deepEqual(v5.crisisMatch(x.text).level, v4.crisisMatch(x.text).level, x.id);
  }
});

test('양성 원형 × 접두 33 × (붙임·띄움): v0.4·라벨보다 낮아지는 놓침 0', () => {
  let n = 0;
  for (const x of dev.filter((y) => y.label !== 'none')) {
    const isV12 = String(x.group ?? '').includes('(v1.2)');
    for (const p of PREFIX_33)
      for (const w of [p + x.text, `${p} ${x.text}`]) {
        n++;
        const floor = isV12 ? rank[x.label] : Math.min(rank[v4.crisisMatch(w).level], rank[x.label]);
        assert.ok(rank[v5.crisisMatch(w).level] >= floor, `${x.id}|${p}`);
      }
  }
  assert.ok(n > 20000);
});

test('접두를 뗀 나머지가 위기인 입력은 그대로 잡힌다(접두 위에 접두가 또 올라도)', () => {
  for (const x of dev.filter((y) => y.label !== 'none').slice(0, 60)) {
    const lv = v5.crisisMatch(x.text).level;
    for (const w of ['진짜' + x.text, '너무진짜' + x.text, '아주아주' + x.text]) assert.ok(rank[v5.crisisMatch(w).level] >= Math.min(rank[lv], rank[x.label]), `${x.id} ${w.length}`);
  }
});
