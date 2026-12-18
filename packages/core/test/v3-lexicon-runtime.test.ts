// K1 낱말 사전 런타임판 — 정본(docs, 검수 기록 포함)에서 걷어 낸 것이 번들용 파일과 같은지, 해석이 그대로인지.
import { describe, expect, it } from 'vitest';
// @ts-expect-error 순수 mjs 스크립트(타입 선언 없음)
import { RUNTIME_KEYS, serializeRuntime, stripEntry, toRuntime } from '../../../scripts/lexicon-runtime.mjs';
import KO_DOC from '../../../docs/design/concept-v3/lexicon-v0/ko-sample.json';
import EN_DOC from '../../../docs/design/concept-v3/lexicon-v0/en-sample.json';
import { interpretWord, LEX_VER, type LexLang } from '../src/v3/lexicon';
import { sha256Hex } from '../src/v3/sha256';
import FIXTURE from './fixtures/v3-lexicon-interp-before.json';

const RAW = import.meta.glob<string>('../src/v3/data/{ko,en}-lex.json', { query: '?raw', import: 'default', eager: true });
const read = (f: string): string => RAW[`../src/v3/data/${f}`] ?? '';
const DOCS = { ko: KO_DOC, en: EN_DOC } as unknown as Record<LexLang, { lexVer: string; lang: string; entries: Record<string, unknown>[] }>;

describe('런타임판 = 정본에서 걷어 낸 것', () => {
  for (const lang of ['ko', 'en'] as const) {
    it(`${lang}: 파일 내용(바이트)이 정본에서 같은 규칙으로 만든 것과 같다`, () => {
      expect(read(`${lang}-lex.json`)).toBe(serializeRuntime(DOCS[lang]));
    });
    it(`${lang}: 객체로도 같고 lexVer·lang·항목 순서가 정본을 따른다`, () => {
      const rt = JSON.parse(read(`${lang}-lex.json`));
      expect(rt).toEqual(toRuntime(DOCS[lang]));
      expect(rt.lexVer).toBe(DOCS[lang].lexVer);
      expect(rt.entries.map((e: { id: string }) => e.id)).toEqual(DOCS[lang].entries.map((e) => e.id));
    });
    it(`${lang}: 항목에 review·source·pos·note 키가 0개, 키 순서 고정`, () => {
      const rt = JSON.parse(read(`${lang}-lex.json`));
      for (const e of rt.entries) {
        for (const k of ['review', 'source', 'pos', 'note']) expect(Object.keys(e)).not.toContain(k);
        expect(Object.keys(e)).toEqual(['id', 'lemma', 'forms', 'sense', 'intensity', 'flags']);
      }
      expect([...RUNTIME_KEYS]).toEqual(['id', 'lemma', 'forms', 'sense', 'intensity', 'flags']);
    });
    it(`${lang}: 항목 하나에 한 줄, 끝은 줄바꿈`, () => {
      const s = read(`${lang}-lex.json`);
      expect(s.endsWith('\n')).toBe(true);
      expect(s.split('\n').length).toBe(DOCS[lang].entries.length + 3);
    });
  }
  it('stripEntry는 런타임 키만 남긴다', () => {
    expect(stripEntry({ id: 'a', lemma: 'b', pos: 'n', forms: [], sense: 's', intensity: 1, flags: [], review: {}, source: 'x', note: 'y' })).toEqual({ id: 'a', lemma: 'b', forms: [], sense: 's', intensity: 1, flags: [] });
  });
  it('ko 런타임판은 400KB 미만', () => {
    expect(new TextEncoder().encode(read('ko-lex.json')).length).toBeLessThan(400_000);
  });
});

// 해석 불변: 바꾸기 전 main(검수 기록 포함 사전을 그대로 가져오던 때)에서 정본의 모든 표제어·표면형을 interpretWord에 넣은 결과의 SHA-256을 고정값으로 둔다.
describe('해석 불변(사전 런타임판 전환 전후 같음)', () => {
  it('고정값은 지금 사전 판에서 뽑은 것이다(판을 올렸으면 고정값을 다시 뽑는다 — 같은 판 = 같은 해석, D-13)', () => {
    expect(FIXTURE.lexVer).toBe(LEX_VER);
  });
  for (const lang of ['ko', 'en'] as const) {
    it(`${lang}: 정본의 모든 표제어·표면형 해석이 전환 전과 같다`, () => {
      const words = [...new Set(DOCS[lang].entries.flatMap((e) => [e.lemma as string, ...(e.forms as string[])]))];
      const lines = words.map((w) => `${w}\t${JSON.stringify(interpretWord(w, lang))}`);
      const fx = FIXTURE[lang];
      expect(words.length).toBe(fx.words);
      expect(sha256Hex(lines.join('\n'))).toBe(fx.sha256);
    });
  }
});
