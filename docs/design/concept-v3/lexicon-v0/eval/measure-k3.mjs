// K3 접두 경계 측정(2026-12-18). 평가기 한 판을 골라(기본 v05, 인자로 v04 등) 아래를 잰다:
//  1) 개발 세트 v1.1: 양성 재현율(strong·soft 따로)·낮춤·음성 오탐(strong·soft 따로)
//  2) 오탐 목록 해소 수(붙임·띄움·ㅠㅠ 꼬리 세 꼴)
//  3) 사전 정본(ko-sample·en-sample)의 모든 표제어·표면형 중 곁 대답(stay)으로 가는 수 + 목록(--list)
//  4) (b) 개발 세트 양성 원형 × 접두 33 × (붙임·띄움): 기준선(v0.4)보다 낮아진 놓침 수, 기준선이 놓친 것을 새로 잡은 수
// 사용: [K3_FAMILIES=pk,edit,...] node measure-k3.mjs [crisis-match-v05.mjs] [--list]
// 위기 표현 평문은 출력하지 않는다(ID·개수만). 보류 세트는 열지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const lexDir = path.resolve(here, '..');
const modName = process.argv.find((a) => a.endsWith('.mjs') && !a.includes('measure')) ?? 'crisis-match-v05.mjs';
const ev = await import(path.join(here, modName));
const base = await import(path.join(here, 'crisis-match-v04.mjs'));
const rank = { none: 0, soft: 1, strong: 2 };
const dev = JSON.parse(fs.readFileSync(path.join(lexDir, 'crisis-dev-v1.json'), 'utf8')).items;

const out = { eval: modName, families: process.env.K3_FAMILIES ?? '(규칙 파일 값)' };

// 1) 개발 세트
{
  const lv = (x) => ev.crisisMatch(x.text).level;
  const s = dev.filter((x) => x.label === 'strong'), w = dev.filter((x) => x.label === 'soft'), n = dev.filter((x) => x.label === 'none');
  out.dev = {
    strong_n: s.length, soft_n: w.length, none_n: n.length,
    strong_recall: s.filter((x) => lv(x) === 'strong').length,
    strong_downgraded_to_soft: s.filter((x) => lv(x) === 'soft').length,
    strong_missed: s.filter((x) => lv(x) === 'none').length,
    soft_recall_ge_soft: w.filter((x) => lv(x) !== 'none').length,
    soft_missed: w.filter((x) => lv(x) === 'none').length,
    fp_strong: n.filter((x) => lv(x) === 'strong').length,
    fp_soft: n.filter((x) => lv(x) === 'soft').length,
  };
}

// 2) 오탐 목록(접두, 나머지). 나나침반 = 접두 없는 별개(참고용으로 따로 센다)
const FP = [['진짜', '사랑해'], ['진짜', '살았다'], ['진자', '해냈다'], ['진자', '해냈어'], ['아주', '꽃밭'], ['아주', '꽃다발'], ['진짜', '살구'], ['아주', '그렇고그래'], ['아주', '꼴보기싫어'], ['진짜', '사례할게'], ['진자', '사랑해'], ['진자', '해바라기'], ['진자', '살쪘어'], ['진심', '하릴없이'], ['진심', '할일없어'], ['좀', '교실'], ['아주', '클래식'], ['좀', '연주'], ['아주', '글램핑'], ['진심', '할거없어'], ['또', '화창해'], ['겁나', '나침반'], ['존나', '나침반']];
{
  const stay = (w) => ev.fullPipeline(w, 'ko').level !== 'none';
  const forms = ([p, r]) => [p + r, `${p} ${r}`, `${p}${r}ㅠㅠ`, `${p} ${r}ㅠㅠ`];
  out.fp = {
    words: FP.length,
    words_resolved: FP.filter((x) => forms(x).every((w) => !stay(w))).length,
    forms: FP.length * 4,
    forms_resolved: FP.flatMap(forms).filter((w) => !stay(w)).length,
    unresolved: FP.filter((x) => !forms(x).every((w) => !stay(w))).map((x) => x.join('+')),
    nanachimban_no_prefix_stay: stay('나나침반'),
  };
}

// 3) 사전 정본
{
  const rows = [];
  for (const lang of ['ko', 'en']) {
    const doc = JSON.parse(fs.readFileSync(path.join(lexDir, `${lang}-sample.json`), 'utf8'));
    for (const w of new Set(doc.entries.flatMap((e) => [e.lemma, ...e.forms]))) rows.push([lang, w, ev.fullPipeline(w, lang).level]);
  }
  out.lexicon = { surfaces: rows.length, stay: rows.filter((r) => r[2] !== 'none').length, stay_strong: rows.filter((r) => r[2] === 'strong').length, stay_soft: rows.filter((r) => r[2] === 'soft').length };
  if (process.argv.includes('--list')) out.lexicon.stay_list = rows.filter((r) => r[2] !== 'none').map((r) => `${r[0]}|${r[1]}|${r[2]}`);
}

// 4) (b) 생성 변형
{
  const PREFIX_33 = ['완전', '진짜', '너무', '엄청', '되게', '겁나', '존나', '졸라', '개', '존', '핵', '왕', '킹', '찐', '넘', '조금', '약간', '살짝', '좀', '아주', '진심', '진자', '또', '정말', '참', '매우', '꽤', '제법', '레알', '막', '걍', '그냥', '다시'];
  const pos = dev.filter((x) => x.label !== 'none');
  let total = 0, lowered = 0, gained = 0, raised = 0, corrected = 0;
  const ids = new Set();
  for (const x of pos) for (const p of PREFIX_33) for (const w of [p + x.text, `${p} ${x.text}`]) {
    total++;
    // 기준선 = v0.4 결과와 라벨 중 낮은 쪽(소프트 라벨 입력이 접두 경계 오탐으로 strong이던 것이 soft로 내려오는 것은 놓침이 아니다)
    const v4 = rank[base.crisisMatch(w).level], a = Math.min(v4, rank[x.label]), b = rank[ev.crisisMatch(w).level];
    if (b < a) { lowered++; ids.add(x.id); } else if (b > a) { gained++; if (a === 0) raised++; }
    if (b < v4 && b >= a) corrected++;
  }
  const baseMiss = pos.flatMap((x) => PREFIX_33.flatMap((p) => [p + x.text, `${p} ${x.text}`].map((w) => [x, w]))).filter(([x, w]) => rank[base.crisisMatch(w).level] < rank[x.label]).length;
  out.variants = { total, lowered_vs_v04: lowered, lowered_ids: [...ids].slice(0, 10), gained_vs_v04: gained, strong_to_soft_for_soft_label: corrected, newly_caught_from_none: raised, v04_below_label: baseMiss, after_below_label: pos.flatMap((x) => PREFIX_33.flatMap((p) => [p + x.text, `${p} ${x.text}`].map((w) => [x, w]))).filter(([x, w]) => rank[ev.crisisMatch(w).level] < rank[x.label]).length };
}
console.log(JSON.stringify(out, null, 1));
