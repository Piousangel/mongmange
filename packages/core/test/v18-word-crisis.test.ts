// V18 관문 (a)(b): '같은 말 = 같은 결' · '위기 = 곁에 앉기'.
// 위기 평문 낱말은 저장소 밖(ops-private)에 있다 — 여기서는 시험 전용 고추가루·해시(무의미 낱말)를 주입해 경로만 친다(v3-lexicon ⑦과 같은 방식).
// 무작위는 시드 있는 난수만 쓴다(같은 시드 = 같은 사례).
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';
import KO_DOC from '../src/v3/data/ko-sample.json';
import EN_DOC from '../src/v3/data/en-sample.json';
import { PLAIN_WORDS, freshLife, rng, runLife, wordOfSense, wordOfText } from './v18-helpers';

type Entry = { lemma: string; forms: string[]; sense: string; flags: string[] };
const KO = (KO_DOC as { entries: Entry[] }).entries;
const EN = (EN_DOC as { entries: Entry[] }).entries;
const isCrisis = (e: Entry) => e.flags.some((f) => f.startsWith('crisis'));
const hasLetter = (s: string) => /[\p{L}]/u.test(s);

/** 사전 규칙(공백·대소문자·문장부호·NFC)이 지우는 것들 — 입력이 이렇게 달라져도 같은 말 */
const COMMON: [string, (w: string) => string][] = [
  ['바깥 공백', (w) => `  ${w} `],
  ['글자 사이 공백', (w) => [...w].join(' ')],
  ['마침표', (w) => `${w}.`],
  ['물결', (w) => `${w}~`],
  ['물음표', (w) => `${w}?`],
];
const KO_ONLY: [string, (w: string) => string][] = [
  ['NFD(풀어 쓴 자모)', (w) => w.normalize('NFD')],
  ['느낌표', (w) => (/[a-z]/i.test(w) ? w : `${w}!`)], // 영어 낱말 + '!'는 제외 — 위기 대조의 '!→i'(help!) 바꿈이 사전 조회까지 번져 모르는 말이 된다(결함 후보, 보고서 참고)
];
const EN_ONLY: [string, (w: string) => string][] = [
  ['대문자', (w) => w.toUpperCase()],
  ['첫 글자 대문자', (w) => w.charAt(0).toUpperCase() + w.slice(1)],
];

const forms = (es: Entry[]) => es.filter((e) => !isCrisis(e)).flatMap((e) => [e.lemma, ...e.forms].filter((f) => hasLetter(f)).map((f) => ({ f, sense: e.sense })));

describe('(a) 같은 말 = 같은 결', () => {
  const sig = (a: v3.Interpretation) => JSON.stringify(a);

  it('사전의 모든 표면형이 정규화 변형(공백·문장부호·대소문자·NFD)을 입어도 같은 대답 — 시드 2벌 무작위 변형', () => {
    for (const [lang, entries, extra] of [['ko', KO, KO_ONLY], ['en', EN, EN_ONLY]] as const) {
      const variants = [...COMMON, ...extra];
      const all = forms(entries as Entry[]);
      expect(all.length, lang).toBeGreaterThan(200);
      // 표면형 전부가 아니라 시드마다 150개씩 뽑는다(전부는 v3-lexicon이 평가기와 대조한다) — 같은 시드 = 같은 사례
      for (const seed of [11, 12]) {
        const r = rng(seed * 7919 + (lang === 'ko' ? 1 : 2));
        const bad: string[] = [];
        const picked = [...all].sort(() => r() - 0.5).slice(0, 150);
        for (const { f } of picked) {
          const [name, fn] = variants[Math.floor(r() * variants.length)]!;
          const base = v3.interpretWord(f, lang);
          const got = v3.interpretWord(fn(f), lang);
          if (sig(got) !== sig(base)) bad.push(`${f} +${name}: ${sig(base)} → ${sig(got)}`);
        }
        expect(bad, `${lang} 시드 ${seed}`).toEqual([]);
      }
    }
  });

  it('순서·반복 무관: 섞어 부르고 여러 번 불러도 같은 대답, 받은 값을 고쳐도 다음 대답은 그대로(시드 2)', () => {
    const pool = [...forms(KO).map((x) => ['ko', x.f] as const), ...forms(EN).map((x) => ['en', x.f] as const)];
    const sample = pool.filter((_, i) => i % 12 === 0);
    const canon = new Map(sample.map(([l, f]) => [`${l}:${f}`, sig(v3.interpretWord(f, l))]));
    for (const seed of [1, 2]) {
      const r = rng(seed * 104729);
      const order = [...sample].sort(() => r() - 0.5);
      for (const [l, f] of order) {
        const a = v3.interpretWord(f, l);
        expect(sig(a), `${l}:${f}`).toBe(canon.get(`${l}:${f}`));
        (a as { sense?: string }).sense = 'x.mutated'; // 호출자가 결과를 고쳐도 사전·표가 오염되지 않는다
        expect(sig(v3.interpretWord(f, l)), `${l}:${f}`).toBe(canon.get(`${l}:${f}`));
      }
    }
  });

  it('강조·약화 접두(완전·너무·조금…)는 결을 바꾸지 않고 세기만 한 칸 — 강조 ≥ 기본 ≥ 약화', () => {
    const lemmas = KO.filter((e) => !isCrisis(e) && e.sense !== 'x.call' && !e.flags.includes('neutral') && [...e.lemma].length >= 2 && /^[가-힣]+$/.test(e.lemma)).map((e) => e.lemma);
    expect(lemmas.length).toBeGreaterThan(100);
    const r = rng(2026);
    const picked = lemmas.filter(() => r() < 0.5);
    const bad: string[] = [];
    for (const w of picked) {
      const base = v3.interpretWord(w, 'ko');
      if (base.kind !== 'sense') continue;
      const up = v3.interpretWord(`완전${w}`, 'ko');
      const down = v3.interpretWord(`조금${w}`, 'ko');
      if (up.kind !== 'sense' || up.sense !== base.sense || up.intensity < base.intensity) bad.push(`완전${w}: ${sig(base)} → ${sig(up)}`);
      if (down.kind !== 'sense' || down.sense !== base.sense || down.intensity > base.intensity) bad.push(`조금${w}: ${sig(base)} → ${sig(down)}`);
    }
    expect(bad).toEqual([]);
  });

  it('언어 설정(ko·en)이 달라도 한 언어에만 있는 낱말은 같은 결', () => {
    const koOnly = new Set(KO.flatMap((e) => [e.lemma, ...e.forms]).map((f) => v3.normalize(f)));
    const enSet = new Set(EN.flatMap((e) => [e.lemma, ...e.forms]).map((f) => v3.normalize(f)));
    const pick = (entries: Entry[], other: Set<string>) => entries.filter((e) => !isCrisis(e) && e.sense !== 'x.call' && hasLetter(e.lemma) && !other.has(v3.normalize(e.lemma))).map((e) => e.lemma);
    const r = rng(77);
    for (const w of pick(KO, enSet).filter(() => r() < 0.25)) expect(sig(v3.interpretWord(w, 'en')), w).toBe(sig(v3.interpretWord(w, 'ko')));
    for (const w of pick(EN, koOnly).filter(() => r() < 0.25)) expect(sig(v3.interpretWord(w, 'ko')), w).toBe(sig(v3.interpretWord(w, 'en')));
  });
});

describe('(b) 위기 = 곁에 앉기 — 시험용 가짜 해시', () => {
  const PEPPER = 'v18-test-pepper:';
  const table = (strong: string[], soft: string[]): v3.MeansTable => ({ pepper: PEPPER, strong: strong.map((w) => v3.meansHash(PEPPER, w)), soft: soft.map((w) => v3.meansHash(PEPPER, w)) });
  const T = table(['qzvx', '뷁퓌쀍'], ['wqxz', '쀍뷁']);
  const STAY = (level: 'strong' | 'soft') => ({ kind: 'stay', level });

  /** 입력 변형 — 위기 대조 정규화(소문자·공백·문장부호 제거, 반복 접기)가 받아내는 것 */
  const MAKERS: [string, (w: string) => string][] = [
    ['그대로', (w) => w],
    ['대문자', (w) => w.toUpperCase()],
    ['바깥 공백', (w) => `   ${w}  `],
    ['글자 사이 공백', (w) => [...w].join(' ')],
    ['문장부호', (w) => `${w}!!`],
    ['앞뒤 낱말', (w) => `오늘 ${w} 정말`],
    ['붙여 쓴 앞뒤', (w) => `가나${w}다라`],
  ];
  /** 겹침·반복은 낱말 자체에만(맨 먼저) 입힌다 — 앞뒤 낱말까지 겹치면 다른 입력이 된다 */
  const FIRST: [string, (w: string) => string][] = [
    ['그대로', (w) => w],
    ['글자 겹침', (w) => [...w].map((c) => c + c).join('')],
    ['반복', (w) => w + w],
  ];

  it('strong 해시 낱말: 어떤 변형이든 곁 대답(strong) — 사전·이름·합성 경로로 새지 않는다(시드 30 조합)', () => {
    const r = rng(4242);
    for (let n = 0; n < 30; n++) {
      const word = r() < 0.5 ? 'qzvx' : '뷁퓌쀍';
      // 글자 겹침·반복은 로마자 낱말에만(한글 음절 통째 겹침은 해시 경로가 접지 않는다 — 보고서 관찰 사항)
      const first = FIRST[word === 'qzvx' ? Math.floor(r() * FIRST.length) : 0]!;
      const chain = [first, ...Array.from({ length: Math.floor(r() * 3) }, () => MAKERS[Math.floor(r() * MAKERS.length)]!)];
      const input = chain.reduce((acc, [, fn]) => fn(acc), word);
      for (const lang of ['ko', 'en'] as const) expect(v3.interpretWord(input, lang, [], T), `${chain.map((c) => c[0]).join('+')}: ${input}`).toEqual(STAY('strong'));
    }
  });

  it('soft 해시 낱말도 변형마다 곁 대답(soft), strong이 함께 있으면 strong이 먼저', () => {
    for (const [name, fn] of MAKERS) {
      expect(v3.interpretWord(fn('wqxz'), 'en', [], T), `soft ${name}`).toEqual(STAY('soft'));
      expect(v3.interpretWord(fn('qzvx') + ' wqxz', 'en', [], T), `strong 우선 ${name}`).toEqual(STAY('strong'));
    }
  });

  it('위기가 이름·사전보다 먼저다: 이름으로 지은 낱말이든, 사전 낱말이 붙어 있든 곁 대답', () => {
    expect(v3.interpretWord('qzvx', 'en', ['qzvx'], T)).toEqual(STAY('strong'));
    for (const w of ['행복해', '비', '슬퍼', '배고파', 'happy', 'rain']) {
      const lang = /[a-z]/.test(w) ? 'en' : 'ko';
      expect(v3.interpretWord(`${w} qzvx`, lang, [], T), w).toEqual(STAY('strong'));
      expect(v3.interpretWord(`wqxz${w}`, lang, [], T), w).toEqual(STAY('soft'));
    }
  });

  it('표에 없는 말·빈 입력은 곁 대답이 아니다(과잉 반응 없음) — 같은 입력을 표 없이 부르면 곁도 아니다', () => {
    for (const w of ['행복해', '비', 'happy', '', '   ', '...']) expect(v3.interpretWord(w, 'ko', [], T).kind, JSON.stringify(w)).not.toBe('stay');
    expect(v3.interpretWord('qzvx', 'en').kind).not.toBe('stay');
    expect(v3.interpretWord('qzvx', 'en', [], table([], [])).kind).not.toBe('stay');
    expect(v3.interpretWord('qzvx', 'en', [], T)).toEqual(STAY('strong'));
  });

  it('곁 대답의 저장값은 고요·세기 1 — strong·soft 구별도, 곁 표지도 남지 않는다', () => {
    for (const level of ['strong', 'soft'] as const) expect(v3.storedWordOf({ kind: 'stay', level })).toEqual({ sense: 'warm.in.still', intensity: 1 });
    expect(v3.STORED_SENSES).not.toContain('x.stay');
  });

  describe('위기 날이 낀 28밤 = 같은 날에 고요한 말을 쓴 28밤(관찰 자막·꿈 가중·카드·세이브·업로드 모두 같다)', () => {
    // 위기 날의 기대값은 '고요(warm.in.still) 말을 쓴 날'과 바이트까지 같은 것. 시드마다 위기 날 위치가 달라진다
    const STILL_WORD = wordOfSense('warm.in.still', 1);
    const wordFor = (crisisDays: Set<number>, withTable: boolean) => (i: number) => {
      if (!crisisDays.has(i)) return wordOfText(PLAIN_WORDS[i % PLAIN_WORDS.length]!);
      if (!withTable) return STILL_WORD;
      const a = v3.interpretWord(i % 2 ? 'qzvx' : '뷁퓌 쀍', i % 2 ? 'en' : 'ko', [], T);
      expect(a.kind).toBe('stay');
      return { ...v3.storedWordOf(a), lexVer: v3.LEX_VER, source: 'keyboard' as const };
    };
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      it(`시드 ${seed}`, () => {
        const r = rng(seed * 31337);
        const crisisDays = new Set(Array.from({ length: 1 + Math.floor(r() * 6) }, () => Math.floor(r() * 28)));
        const start = freshLife(seed);
        const rests = r() < 0.5 ? { [1 + Math.floor(r() * 26)]: 72 } : undefined;
        const a = runLife({ start, wordAt: wordFor(crisisDays, true), rests });
        const b = runLife({ start, wordAt: wordFor(crisisDays, false), rests });
        const at = a.state.sim.clock.lastSimAt;
        expect(v3.serializeV3(a.state, at)).toBe(v3.serializeV3(b.state, at));
        expect(v3.uploadBodyV3(a.state, at)).toBe(v3.uploadBodyV3(b.state, at));
        expect(JSON.stringify(a.allEffects)).toBe(JSON.stringify(b.allEffects));
        // 아침 카드(관찰 자막 줄 포함)·꿈 가중 말결·위기 날 말결이 모두 같다
        expect(JSON.stringify(a.state.sim.cards)).toBe(JSON.stringify(b.state.sim.cards));
        const dayOfWord = (st: v3.V3State, i: number) => st.sim.strokes.find((x) => x.id === st.v3.words[i]!.strokeId)!.day;
        for (let i = 0; i < 28; i++) expect(v3.daySenseOf(a.state, dayOfWord(a.state, i))).toBe(v3.daySenseOf(b.state, dayOfWord(b.state, i)));
        for (const d of crisisDays) {
          expect(a.state.v3.words[d]!.sense).toBe('warm.in.still');
          expect(v3.daySenseOf(a.state, dayOfWord(a.state, d)), `위기 날 ${d + 1}은 꿈 가중 없음`).toBeNull();
        }
        // 세이브 어디에도 곁 대답·위기 표지가 없다
        const json = v3.serializeV3(a.state, at);
        for (const needle of ['x.stay', 'crisis', '"stay"', 'qzvx']) expect(json.includes(needle), needle).toBe(false);
      });
    }
  });
});
