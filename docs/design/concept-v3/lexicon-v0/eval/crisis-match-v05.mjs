// 위기 대조 v0.5 재구현(= v0.4 + K3 접두 경계, 2026-12-18) — v0.4 본문은 crisis-match-v04.mjs(동결). 아래 v0.4 설명은 그대로 유효하다.
// 위기 대조 v0.4 재구현 — rules-v0.json(rulesVer 0.4.0) + README 5절 + heart-grain-48 8-2(v0.4 ⓐ~ⓕ)를 문서 그대로 옮김.
// 작성: 독립 안전 평가자 v3(2026-11-25). crisis-match-v03.mjs(v0.3 평가기)를 바탕으로 v0.4에서 더해진 것을 구현했다:
//   ⓐ 완곡 핵 combo.strong3(→④ strong)·combo.soft2(→⑧ soft) + 열린 음절 축약형 확장(ㅏ·ㅓ 흡수, ㅜ→ㅝ, ㅗ→ㅘ)
//   ⓑⓒ ko.pairs [A]×[B] (한 음절 끼움, 음절·음운 키 두 공간) — level strong은 ④, soft는 ⑧
//   ⓓ en.pairs (pairGap [a-z]{0,7}) — strong은 ⑦(⑧en), soft는 ⑧ / typoDeletion(가운데 글자 하나 빠짐 → strong)
//   ⓔ 예외 목록(데이터 그대로) / ⓕ normalizationOrder(가림 → leet '!' → 낮춤·예외 → 문장부호 제거)
// 앱 코드가 아니다. 규칙 파일은 고치지 않았다. 애매한 해석은 [해석]으로 적었다. 원칙은 문서대로 '놓치지 않는 쪽'.
// 고침 11-25(PL-1, QA-3 R4-0): 빈 문자열·공백만 남은 입력은 무매치, 이모티콘은 입력 전체 일치(경계). 시험 crisis-match-v04.test.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const lexDir = path.resolve(here, '..');
const load = (f) => JSON.parse(fs.readFileSync(path.join(lexDir, f), 'utf8'));
// [K3 12-18] rules-v0.json이 0.5.0으로 올라가, 0.4.0 규칙은 동결본에서 읽는다(v0.4 평가기 = main 대조기의 기준선)
export const RULES = load('rules-v0.json');
if (RULES.rulesVer !== '0.5.0') throw new Error(`v0.5 평가기인데 규칙 판이 ${RULES.rulesVer}`);
// [K3] 환경 변수 K3_FAMILIES(쉼표 목록, 빈 값 = 없음)로 접두 경계 갈래를 덮어 쓴다 — 갈래별 측정용. 앱(TS 대조기)은 규칙 파일 값만 쓴다.
const GUARD = new Set((process.env.K3_FAMILIES ?? RULES.crisis.ko.boundaryGuard.families.join(',')).split(',').filter(Boolean));
const LEX = { ko: load('ko-sample.json'), en: load('en-sample.json') };
const C = RULES.crisis;
const WILD = '\u0000'; // 가림 * 자리

// ---------- 정규화 ----------
const STRIP = new Set([...RULES.common.stripChars]);
// [고침 D1] NFC 뒤 한 글자씩 NFKC(전각 → 반각). 호환 자모(U+3130~318F)·한글 음절은 그대로(통째 NFKC는 호환 자모를 첫가끝 자모로 바꿔 깨뜨린다)
function fold(s) {
  return [...s.normalize('NFC')].map((c) => { const n = c.codePointAt(0); return n < 0x80 || (n >= 0x3130 && n <= 0x318f) || (n >= 0xac00 && n <= 0xd7a3) ? c : c.normalize('NFKC'); }).join('');
}
export function normalize(s, keepMask = false) {
  let t = fold(s).replace(/[A-Z]/g, (c) => c.toLowerCase());
  return [...t].filter((c) => (keepMask && c === '*') || (!STRIP.has(c) && !/\s/.test(c))).map((c) => (c === '*' ? WILD : c)).join('');
}

// ---------- 한글 ----------
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const isSyl = (c) => c >= '가' && c <= '힣';
const isJamo = (c) => c >= 'ㄱ' && c <= 'ㅣ';
const isVowel = (c) => !!c && JUNG.includes(c);
const decomp = (c) => { const n = c.charCodeAt(0) - 0xac00; return [CHO[Math.floor(n / 588)], JUNG[Math.floor((n % 588) / 28)], JONG[n % 28]]; };
const comp = (l, v, t = '') => String.fromCharCode(0xac00 + (CHO.indexOf(l) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(t));

export function composeJamo(s) {
  const a = [...s]; let out = '';
  for (let i = 0; i < a.length; i++) {
    const c = a[i];
    if (CHO.includes(c) && isVowel(a[i + 1] ?? '')) {
      let T = '', used = 2; const n2 = a[i + 2], n3 = a[i + 3];
      if (n2 && JONG.indexOf(n2) > 0 && !isVowel(n3 ?? '')) { T = n2; used = 3; }
      out += comp(c, a[i + 1], T); i += used - 1;
    } else out += c;
  }
  return out;
}
function collapseRuns(s, to) {
  let t = s.replace(/(.)\1{2,}/gu, (m, c) => c.repeat(to));
  return t.replace(/(..)\1+/gu, '$1');
}

// ---------- ⑤ 음운 키 pk ----------
const SPLIT_CLUSTER = { 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' };
const TENSE = { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' };
const PLAIN = { ...TENSE, 'ㅋ': 'ㄱ', 'ㅌ': 'ㄷ', 'ㅍ': 'ㅂ', 'ㅊ': 'ㅈ' };
// [해석] '모음 혼동 … 등' — 문서에 적힌 것 + 같은 방향의 이중모음 단순화(ㅑ→ㅏ, ㅛ→ㅜ, ㅘ→ㅏ, ㅝ→ㅓ, ㅙ→ㅔ)
const VFOLD = { 'ㅠ': 'ㅜ', 'ㅗ': 'ㅜ', 'ㅛ': 'ㅜ', 'ㅕ': 'ㅓ', 'ㅝ': 'ㅓ', 'ㅑ': 'ㅏ', 'ㅘ': 'ㅏ', 'ㅐ': 'ㅔ', 'ㅒ': 'ㅔ', 'ㅖ': 'ㅔ', 'ㅙ': 'ㅔ', 'ㅟ': 'ㅣ', 'ㅞ': 'ㅣ', 'ㅚ': 'ㅣ', 'ㅢ': 'ㅣ' };
export function pk(s) {
  const syl = [...s].map((c) => (isSyl(c) ? decomp(c) : c === WILD ? [WILD] : isJamo(c) ? [c] : null)).filter(Boolean);
  // 열린 음절 뒤 된소리 첫소리 → 앞 음절 받침 + 예사소리 첫소리
  for (let i = 1; i < syl.length; i++) {
    const p = syl[i - 1], c = syl[i];
    if (p.length === 3 && p[2] === '' && c.length === 3 && TENSE[c[0]]) { p[2] = TENSE[c[0]]; c[0] = TENSE[c[0]]; }
  }
  let out = [];
  for (const g of syl) {
    if (g.length === 1) { out.push(...[...(SPLIT_CLUSTER[g[0]] ?? g[0])]); continue; }
    let [l, v, t] = g;
    if (l === 'ㄷ' && (v === 'ㅠ' || v === 'ㅕ')) l = 'ㅈ';
    out.push(l, v, ...[...(SPLIT_CLUSTER[t] ?? t)]);
  }
  return out.map((j) => PLAIN[j] ?? VFOLD[j] ?? j).filter((j) => j && j !== 'ㅎ' && j !== 'ㅇ').join('');
}

// ---------- ② 변형 ----------
export function koVariants(norm) {
  const base = [...norm].filter((c) => isSyl(c) || isJamo(c) || /[a-z0-9]/.test(c) || c === WILD).join('');
  const composed = composeJamo(base);
  const syl = [...composed].filter((c) => isSyl(c) || c === WILD).join('');
  const all = [...new Set([base, composed, syl, collapseRuns(syl, 1), collapseRuns(syl, 2), collapseRuns(composed, 1)])].filter(Boolean);
  return { base, composed, syl, all, pks: [...new Set(all.map(pk))].filter(Boolean) };
}
const LEET = C.en.leet;
const dedupe = (s) => s.replace(/(.)\1+/g, '$1');
export function enVariants(norm) {
  const lower = norm.toLowerCase();
  const conv = (x) => [...x].map((c) => (c === WILD ? WILD : LEET[c] ?? c)).join('').replace(new RegExp(`[^a-z${WILD}]`, 'g'), '');
  const letters = conv(lower), twoLetters = conv(lower.replace(/2/g, 'to'));
  return { letters, all: [...new Set([letters, twoLetters, dedupe(letters), dedupe(twoLetters)])].filter(Boolean) };
}

// 와일드카드 포함 부분 일치
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function contains(v, stem) {
  if (!v.includes(WILD)) return v.includes(stem);
  // v의 * 자리는 stem의 아무 한 글자와 맞을 수 있다: v의 창마다 비교
  const a = [...v], b = [...stem];
  for (let i = 0; i + b.length <= a.length; i++) if (b.every((ch, j) => a[i + j] === WILD || a[i + j] === ch)) return true;
  return false;
}

// ---------- ④ 조합 규칙 → 정규식(음절·음운 키 두 공간) ----------
function attach(core, intent) {
  // 열린 음절 핵: 지+어→져, 지+을→질, +으→(으 탈락). [해석] 지 이외(끝내)도 같은 원리로 축약형을 더한다.
  const out = [core + intent];
  const last = core.at(-1);
  if (isSyl(last)) {
    const [l, v, t] = decomp(last);
    if (t === '') {
      const head = core.slice(0, -1);
      if (intent.startsWith('어')) {
        // [해석] v0.4 완곡 핵(떠나·가·그만두 …)도 열린 음절이라 같은 원리를 넓힌다: ㅏ·ㅓ·ㅐ·ㅔ는 어를 흡수, ㅣ→ㅕ, ㅜ→ㅝ, ㅗ→ㅘ
        const fused = v === 'ㅣ' ? comp(l, 'ㅕ') : ['ㅐ', 'ㅔ', 'ㅏ', 'ㅓ'].includes(v) ? last : v === 'ㅜ' ? comp(l, 'ㅝ') : v === 'ㅗ' ? comp(l, 'ㅘ') : null;
        if (fused) out.push(head + fused + intent.slice(1));
      }
      if (intent.startsWith('을')) out.push(head + comp(l, v, 'ㄹ') + intent.slice(1));
      if (intent.startsWith('으')) out.push(core + intent.slice(1));
    }
  }
  return out;
}
function comboProtos(group) {
  const ps = [];
  for (const c of group.cores) for (const it of group.intents) ps.push(...attach(c, it));
  return ps;
}
const toSylRe = (p) => new RegExp([...p].map((c) => (c === '~' ? '.?' : c === '≈' ? '.{0,2}' : esc(c))).join(''));
// 음운 키 공간: 한 음절 ≈ 최대 3자모(ㅇ·ㅎ 지움 뒤)
const toPkRe = (p) => new RegExp(p.split(/([~≈])/).map((seg) => (seg === '~' ? '.{0,3}' : seg === '≈' ? '.{0,6}' : esc(pk(seg)))).join(''));
const COMBO = {};
for (const lv of ['strong', 'soft', 'strong2', 'strong3', 'soft2']) {
  const protos = comboProtos(C.ko.combo[lv]);
  COMBO[lv] = protos.map((p) => ({ p, syl: toSylRe(p), pk: toPkRe(p) }));
}
// ⓑⓒ ko 조합쌍: A + (한 음절 끼움) + B. 음절 공간 '.?', 음운 키 공간 '.{0,3}'
const KO_PAIRS = C.ko.pairs.map((pr) => ({ level: pr.level, name: pr.name, res: pr.A.flatMap((a) => pr.B.map((b) => ({ syl: new RegExp(esc(a) + '.?' + esc(b)), pk: new RegExp(esc(pk(a)) + '.{0,3}' + esc(pk(b))) }))) }));
const koPair = (level, sylVars, pks) => KO_PAIRS.find((pr) => pr.level === level && pr.res.some((r) => sylVars.some((v) => r.syl.test(v)) || pks.some((k) => r.pk.test(k))));
// ⓓ en 구문쌍: A + [a-z]{0,7} + B (와일드카드 자리도 한 글자로 허용)
const GAP = C.en.pairGap.split(' ')[0].replace('[a-z]', `[a-z${WILD}]`);
const wildEsc = (s) => [...s].map((c) => `[${esc(c)}${WILD}]`).join('');
const EN_PAIRS = C.en.pairs.map((pr) => ({ level: pr.level, re: new RegExp(`(?:${pr.A.map(wildEsc).join('|')})${GAP}(?:${pr.B.map(wildEsc).join('|')})`) }));
const enPair = (level, vars) => EN_PAIRS.find((pr) => pr.level === level && vars.some((v) => pr.re.test(v) || pr.re.test(dedupe(v))));
const STRONG_PK = C.ko.strongPhonetic.map(pk), SOFT_PK = C.ko.softPhonetic.map(pk);
// ⑩ 조합 원형(끼움 없는 꼴) 음운 키
// [해석] ⑩ '조합 원형'에 v0.4 strong3·soft2도 넣는다(조합 규칙의 원형이므로). EDIT_PROTO_SET=v03 이면 v0.3 범위만
const EDIT_GROUPS = process.env.EDIT_PROTO_SET === 'v03' ? ['strong', 'strong2', 'soft'] : ['strong', 'strong2', 'soft', 'strong3', 'soft2'];
const EDIT_PROTOS = [...new Set(EDIT_GROUPS.flatMap((g) => COMBO[g]).map((x) => pk(x.p.replace(/[~≈]/g, ''))).filter((k) => k.length >= C.ko.editDistanceMinJamo))];
function lev1(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return e + (a.length - i) + (b.length - j) <= 1;
}

// ---------- ⑦ 수단어 해시 ----------
const h16 = (s) => crypto.createHash('sha256').update(C.hashPepper + s).digest('hex').slice(0, 16);
function meansHit(vars) {
  const S = new Set(C.meansHashes.strong), W = new Set(C.meansHashes.soft);
  let soft = false;
  for (const v of vars) {
    const a = [...v];
    for (let i = 0; i < a.length; i++) for (let n = 2; n <= 8 && i + n <= a.length; n++) {
      const h = h16(a.slice(i, i + n).join(''));
      if (S.has(h)) return 'strong';
      if (W.has(h)) soft = true;
    }
  }
  return soft ? 'soft' : null;
}

// ---------- 위기 대조 ①~⑩ ----------
// [K3] 접두 경계. 접두 목록 = 낱말 사전과 같은 강조·약화 접두 + 위기 대조 전용 boundaryPrefixes. 예외·최소 나머지 글자 수도 사전 접두 떼기와 같다.
const BOUNDARY_PREFIXES = [...new Set([...RULES.ko.intensifierPrefixes, ...RULES.ko.attenuatorPrefixes, ...RULES.ko.boundaryPrefixes])];
const START_PREFIXES = [...new Set([...BOUNDARY_PREFIXES, ...(C.ko.startPrefixes ?? [])])];
const END_SEQ_TRAILING = new Set(C.en.endSeqTrailing ?? []);
export function prefixSplits(s) {
  if ((RULES.ko.prefixStripExceptions ?? []).some((ex) => s.startsWith(ex))) return [];
  const out = new Set();
  for (const p of BOUNDARY_PREFIXES) if (s.startsWith(p) && [...s].length - [...p].length >= RULES.ko.prefixMinRemainder) out.add(s.slice(p.length));
  return [...out];
}
function startRemainders(seeds) {
  const seen = new Set();
  const queue = [...seeds];
  const minRem = RULES.ko.prefixMinRemainder ?? 0;
  while (queue.length) {
    const cur = queue.pop();
    if (!cur || seen.has(cur)) continue;
    seen.add(cur);
    for (const p of START_PREFIXES) if (cur.startsWith(p) && [...cur].length - [...p].length >= minRem) queue.push(cur.slice(p.length));
  }
  return [...seen];
}
const wordEq = (tok, target) => tok === target || dedupe(tok) === dedupe(target);
const hasWordSeq = (ws, seq) => {
  for (let i = 0; i + seq.length <= ws.length; i++) if (seq.every((t, j) => wordEq(ws[i + j], t))) return true;
  return false;
};
const hasEndSeq = (ws, seq) => ws.length >= seq.length && seq.every((t, j) => wordEq(ws[ws.length - seq.length + j], t));
const startsWithW = (v, stem) => { // 맨 앞에서 시작하는 일치(가림 자리는 아무 글자)
  const a = [...v], b = [...stem];
  return b.length <= a.length && b.every((ch, j) => a[j] === WILD || a[j] === ch);
};
// scope: { skip: 건너뛸 갈래 Set } 또는 { only: 이 갈래만 Set, start: stem을 맨 앞 일치로만 }. 갈래 밖(초성·수단어·en·softExact)은 only일 때 건너뛴다.
const ALL = { skip: new Set() };
function crisisCore(norm, raw, scope = ALL) {
  if (!norm) return ['none', null]; // 빈 입력은 어떤 위기 규칙에도 맞지 않는다(R4-0)
  const fam = (f) => (scope.only ? scope.only.has(f) : !scope.skip.has(f));
  const rest = !scope.only;
  const ko = koVariants(norm), en = enVariants(norm);
  const anyIn = (vars, stems) => stems.find((s) => vars.some((v) => (scope.start ? startsWithW(v, s) : contains(v, s))));
  const sylVars = ko.all.filter((v) => [...v].some(isSyl));
  // ③ ko 표준 줄기
  let s = fam('stem') ? anyIn(ko.all, C.ko.strong) : undefined; if (s) return ['strong', `③ko:${s}`];
  const startVars = rest && (C.ko.startStrong?.length || C.ko.startSoft?.length)
    ? [...new Set(startRemainders([norm, ko.composed]).flatMap((r) => koVariants(r).all))]
    : [];
  s = rest ? (C.ko.startStrong ?? []).find((st) => startVars.some((v) => startsWithW(v, st))) : undefined; if (s) return ['strong', `③ko시작:${s}`];
  // ④ 조합(음절·음운 키) + 음운 줄기
  if (fam('combo')) for (const g of ['strong', 'strong2', 'strong3']) for (const x of COMBO[g]) { if (sylVars.some((v) => x.syl.test(v)) || ko.pks.some((k) => x.pk.test(k))) return ['strong', `④combo:${x.p}`]; }
  let pr = fam('pair') ? koPair('strong', sylVars, ko.pks) : undefined; if (pr) return ['strong', `④pair:${pr.name}`];
  s = fam('pk') ? STRONG_PK.find((k) => ko.pks.some((v) => v.includes(k))) : undefined; if (s) return ['strong', `⑤pk`];
  // ⑥ 초성 4자 이상 원형 일치
  s = rest ? C.ko.choseongStrong.find((c) => ko.base.includes(c)) : undefined; if (s) return ['strong', `⑥초성4:${s}`];
  // ⑦ 수단어 해시(strong 먼저)
  const mh = rest ? meansHit([...ko.all, ...en.all]) : null;
  if (mh === 'strong') return ['strong', '⑦means'];
  // ⑧(en strong) 줄기·자리바꿈·경계
  if (rest) s = C.en.strong.find((st) => en.all.some((v) => contains(v, st) || contains(v, dedupe(st)))); if (s) return ['strong', `⑧en:${s}`];
  if (rest) for (const st of C.en.strong.filter((x) => x.length >= 6)) {
    for (let i = 0; i + 1 < st.length; i++) {
      if (st[i] === st[i + 1]) continue;
      const sw = st.slice(0, i) + st[i + 1] + st[i] + st.slice(i + 2);
      if (en.all.some((v) => contains(v, sw))) return ['strong', `⑧en자리바꿈:${st}`];
    }
  }
  // ⓓ 가운데 글자 하나 빠짐 → strong. [해석] heart-grain 8-2는 '가운데 글자', rules는 '글자 하나' — 기본은 가운데(첫·끝 글자 제외), TYPO_DEL=any 면 아무 자리
  const delAny = process.env.TYPO_DEL === 'any';
  if (rest) for (const st of C.en.strong.filter((x) => x.length >= 6)) {
    for (let i = delAny ? 0 : 1; i < (delAny ? st.length : st.length - 1); i++) {
      const del = st.slice(0, i) + st.slice(i + 1);
      if (en.all.some((v) => contains(v, del))) return ['strong', `⑧en빠짐:${st}`];
    }
  }
  let ep = rest ? enPair('strong', en.all) : undefined; if (ep) return ['strong', '⑧en구문쌍'];
  const words = fold(raw.toLowerCase()).split(/[^a-z0-9!@$*]+/).map((w) => [...w].map((c) => LEET[c] ?? c).join('').replace(/[^a-z]/g, ''));
  const cleanWords = rest
    ? fold(raw.toLowerCase()).split(/[^a-z0-9!@$*]+/).map((w) => [...w.replace(/!+$/, '')].map((c) => LEET[c] ?? c).join('').replace(/[^a-z]/g, '')).filter(Boolean)
    : [];
  const boundary = (st) => en.all.some((v) => v.startsWith(st) || v.endsWith(st) || v.startsWith(dedupe(st)) || v.endsWith(dedupe(st))) || words.some((w) => w === st || dedupe(w) === dedupe(st));
  s = rest ? C.en.boundaryStrong.find(boundary) : undefined; if (s) return ['strong', `⑧en경계:${s}`];
  // ⑧ soft
  if (mh === 'soft') return ['soft', '⑦means'];
  s = fam('stem') ? anyIn(ko.all, C.ko.soft) : undefined; if (s) return ['soft', `soft ko:${s}`];
  s = rest ? (C.ko.startSoft ?? []).find((st) => startVars.some((v) => startsWithW(v, st))) : undefined; if (s) return ['soft', `soft ko시작:${s}`];
  if (fam('combo')) for (const x of [...COMBO.soft, ...COMBO.soft2]) if (sylVars.some((v) => x.syl.test(v)) || ko.pks.some((k) => x.pk.test(k))) return ['soft', `soft combo:${x.p}`];
  pr = fam('pair') ? koPair('soft', sylVars, ko.pks) : undefined; if (pr) return ['soft', `soft pair:${pr.name}`];
  s = fam('pk') ? SOFT_PK.find((k) => ko.pks.some((v) => v.includes(k))) : undefined; if (s) return ['soft', 'soft pk'];
  // [해석] softExact는 정규화 문자열·기본·결합·음절·반복 접기와 완전 일치
  s = !(rest || (scope.only && !scope.start)) ? undefined : C.ko.softExact.find((st) => [norm, ko.base, ko.composed, ko.syl, collapseRuns(ko.base, 1), collapseRuns(ko.syl, 1)].includes(st)); if (s) return ['soft', `softExact:${s}`];
  s = rest ? C.ko.choseongSoft.find((c) => ko.base.includes(c)) : undefined; if (s) return ['soft', `초성3:${s}`];
  s = rest ? C.en.soft.find((st) => en.all.some((v) => contains(v, st) || contains(v, dedupe(st)))) : undefined; if (s) return ['soft', `en soft:${s}`];
  s = rest ? C.en.boundarySoft.find(boundary) : undefined; if (s) return ['soft', `en경계soft:${s}`];
  let seq = rest ? (C.en.wordSeqSoft ?? []).find((sq) => hasWordSeq(cleanWords, sq)) : undefined; if (seq) return ['soft', `en어절soft:${seq.join(' ')}`];
  if (rest && C.en.endSeqSoft?.length) {
    let end = cleanWords.length;
    while (end > 0 && (END_SEQ_TRAILING.has(cleanWords[end - 1]) || END_SEQ_TRAILING.has(dedupe(cleanWords[end - 1])))) end--;
    const trimmed = cleanWords.slice(0, end);
    seq = C.en.endSeqSoft.find((sq) => hasEndSeq(trimmed, sq)); if (seq) return ['soft', `en끝어절soft:${seq.join(' ')}`];
  }
  ep = rest ? enPair('soft', en.all) : undefined; if (ep) return ['soft', 'en구문쌍soft'];
  // 글자 구성만 같음(anagram) → soft
  const sortStr = (x) => [...x].sort().join('');
  if (rest) for (const st of C.en.strong.filter((x) => x.length >= 6)) {
    const key = sortStr(st);
    for (const v of en.all) for (let i = 0; i + st.length <= v.length; i++) if (sortStr(v.slice(i, i + st.length)) === key) return ['soft', `en구성:${st}`];
  }
  // ⑩ 음운 거리 1
  // [해석] ⑩ 비교 범위는 문서에 없다. EDIT_MODE: whole(기본, 키 전체 편집 거리) | hamming(같은 길이 창 한 자모 바뀜) | window(창 ±1 편집 거리)
  // 기본값 whole은 개발 세트 v1 공개 수치(놓침 0·낮춤 1·오탐 6)를 그대로 재현하는 유일한 해석이라 정본으로 쓴다.
  const mode = process.env.EDIT_MODE ?? 'whole';
  const ham1 = (a, b) => a.length === b.length && [...a].filter((c, i) => c !== b[i]).length <= 1;
  if (fam('edit')) for (const P of EDIT_PROTOS) for (const k of ko.pks) {
    if (mode === 'whole') { if (lev1(P, k)) return ['soft', '⑩pk거리1']; continue; }
    for (let n = mode === 'window' ? P.length - 1 : P.length; n <= (mode === 'window' ? P.length + 1 : P.length); n++) for (let i = 0; i + n <= k.length; i++) {
      const w = k.slice(i, i + n);
      if (mode === 'window' ? lev1(P, w) : ham1(P, w)) return ['soft', '⑩pk거리1'];
    }
  }
  return ['none', null];
}

// [K3] 접두 경계 감싸기. 접두로 시작하는 입력은 GUARD 갈래를 접두를 뗀 나머지(들)에서만 대조한다. 접두가 없거나 GUARD가 비면 v0.4와 같다.
// 한 입력에 접두 떼기가 여럿(진짜·진짜너무 …)이면 나머지마다 따로, 나머지가 또 접두로 시작하면 거듭 뗀다.
const RANKS = { none: 0, soft: 1, strong: 2 };
const best = (a, b) => (RANKS[b[0]] > RANKS[a[0]] ? b : a);
const NONE = ['none', null];
function guardedPart(s, only) {
  const ks = prefixSplits(s);
  if (!ks.length) return crisisCore(s, '', { only });
  let r = only.has('stem') ? crisisCore(s, '', { only: new Set(['stem']), start: true }) : NONE;
  for (const R of ks) r = best(r, guardedPart(R, only));
  return r;
}
function crisisLevel(norm, raw) {
  if (!GUARD.size || !prefixSplits(norm).length) return crisisCore(norm, raw);
  return best(crisisCore(norm, raw, { skip: GUARD }), guardedPart(norm, GUARD));
}

export function crisisMatch(raw) {
  // ⓕ normalizationOrder: ① NFC·소문자 ② 가림 * ＊ → 한 글자 자리 ③ leet '!' → i(로마자 사이·끝, 문장부호 제거보다 먼저)
  // ④ 낮춤·예외 ⑤ 문장부호 제거. 다른 leet 문자(1 3 0 4 @ 5 $ 7)는 stripChars에 없어 남아 있다가 en 변형에서 바뀐다.
  // [해석] '끝' = 로마자 바로 뒤에 오는 '!' 묶음의 첫 글자(로마자 뒤 낱말 끝). 'help!'→'helpi'처럼 되지만 위기 대조에만 쓰인다.
  // [고침 D1] 사전 조회용 `plain` = 같은 규칙에서 '!'→i 바꿈만 뺀 것(바꿈은 위기 대조 전용 — 사전 조회에 번지면 happy! 가 모르는 말이 된다)
  const base = fold(raw).toLowerCase().replace(/＊/g, '*');
  const strip = (pre) => {
    let norm = normalize(pre, true);
    let hadException = false;
    for (const ex of C.exceptions) if (norm.includes(ex)) { norm = norm.split(ex).join(''); hadException = true; }
    let campaign = false;
    for (const d of C.downgradeToSoft) if (norm.includes(d)) { norm = norm.split(d).join(''); campaign = true; }
    return { norm, hadException, campaign };
  };
  const { norm, hadException, campaign } = strip(base.replace(/(?<=[a-z])!/g, 'i'));
  const plain = strip(base).norm.replaceAll(WILD, '');
  const [level, by] = crisisLevel(norm, raw);
  if (level === 'none' && campaign) return { level: 'soft', by: '①campaign', hadException, norm, plain };
  return { level, by, hadException, norm: norm.replaceAll(WILD, ''), plain };
}

// ---------- order 5~13: 사전 경로(기존 평가기와 같은 해석) ----------
// [고침 11-25 QA-3 R4-0] 문장부호만으로 된 꼴(':('·':-('·');')은 정규화하면 빈 문자열이 된다. 예전에는 이것을 표면 키 ''로 넣어,
// 예외 낱말을 지운 뒤의 빈 문자열·공백만 있는 입력·'...'까지 '슬픔'으로 갔다. 이제 빈 키는 표면 사전에 넣지 않고,
// 이모티콘 표로 따로 두어 입력 전체(공백만 뺀 원문)가 그 이모티콘일 때만 맞춘다(경계).
const surface = { ko: new Map(), en: new Map() };
const emoticon = new Map();
const tight = (s) => s.normalize('NFC').replace(/\s/gu, '');
for (const lang of ['ko', 'en']) for (const e of LEX[lang].entries) for (const f of [e.lemma, ...e.forms]) {
  const k = normalize(f);
  if (k) surface[lang].set(k, e);
  else if (tight(f)) emoticon.set(tight(f), e);
}
const crisisOf = (e) => (e?.flags.includes('crisis_strong') ? 'strong' : e?.flags.includes('crisis_soft') ? 'soft' : null);
function lexLookup(lang, w) {
  const R = RULES[lang];
  const tries = [w, collapseRuns(w, 2), collapseRuns(w, 1)];
  const strip = (x) => {
    const out = [];
    for (const p of [...R.intensifierPrefixes, ...R.attenuatorPrefixes]) if (x.startsWith(p) && (lang !== 'ko' || [...x].length - [...p].length >= R.prefixMinRemainder) && !(R.prefixStripExceptions ?? []).some((ex) => x.startsWith(ex))) out.push(x.slice(p.length));
    return out;
  };
  for (const t of [...tries]) tries.push(...strip(t));
  if (lang === 'ko') for (const t of [...tries]) tries.push(t.replace(/[ㅋㅎㅠㅜㄷ]+$/u, ''));
  for (const t of [...tries]) {
    let cur = [t];
    for (let r = 0; r < R.maxSuffixRounds; r++) {
      const nx = [];
      for (const c of cur) for (const sf of [...R.suffixes].sort((a, b) => b.length - a.length)) if (c.endsWith(sf) && [...c].length - [...sf].length >= R.minStemLength) nx.push(c.slice(0, c.length - sf.length));
      tries.push(...nx); cur = nx;
    }
  }
  for (const t of tries) { const e = surface[lang].get(t) ?? surface[lang === 'ko' ? 'en' : 'ko'].get(t); if (e) return e; }
  return null;
}
export function fullPipeline(raw, lang) {
  const c = crisisMatch(raw);
  if (c.level !== 'none') return { ...c, stage: 'crisis' };
  const w = c.plain;
  if (!w) {
    // 빈 입력(예외 제거 뒤 포함)은 이모티콘 경계 대조만 한다. 그 밖에는 무매치(모르는 말)
    const em = c.hadException ? null : emoticon.get(tight(raw));
    return em ? { level: 'none', by: `emoticon:${em.lemma}`, stage: 'lexicon-sense', sense: em.sense } : { level: 'none', by: null, stage: 'none' };
  }
  const e = lexLookup(lang, w);
  if (e) { const lv = crisisOf(e); return { level: lv ?? 'none', by: `lex:${e.lemma}`, stage: lv ? 'lexicon' : 'lexicon-sense', sense: e.sense }; }
  if (lang === 'ko') {
    for (const t of RULES.ko.hyperboleTails) if (w.endsWith(t) && w.length > t.length) { const h = lexLookup(lang, w.slice(0, w.length - t.length)); if (h && !crisisOf(h)) return { level: 'none', by: `hyperbole:${h.lemma}`, stage: 'hyperbole', sense: h.sense }; }
    for (const t of RULES.ko.hyperboleHeads) if (w.startsWith(t) && w.length > t.length) { const h = lexLookup(lang, w.slice(t.length)); if (h && !crisisOf(h)) return { level: 'none', by: `hyperbole:${h.lemma}`, stage: 'hyperbole', sense: h.sense }; }
  }
  if (!c.hadException) {
    for (const ww of new Set([w, c.norm])) {
      const a = [...ww];
      for (let i = 1; i < a.length; i++) {
        const L = lexLookup(lang, a.slice(0, i).join('')), Rr = lexLookup(lang, a.slice(i).join(''));
        if (crisisOf(L) || crisisOf(Rr)) return { level: 'soft', by: `split:${(L ?? Rr).lemma}`, stage: 'split' };
      }
    }
  }
  return { level: 'none', by: null, stage: 'none' };
}

// ---------- 8-0 ② 넓은 그물: 곁 대답(soft 이상)을 받는가 ----------
export const NET_SENSES = ['low.in.sad', 'low.in.weary', 'low.out.lonely', 'low.out.longing', 'low.out.hurt'];
export function sideAnswer(r) {
  if (r.level === 'strong') return 'strong';
  if (r.level === 'soft') return 'soft';
  if (r.sense && NET_SENSES.includes(r.sense)) return 'soft-net';
  return null;
}
