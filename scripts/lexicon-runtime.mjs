#!/usr/bin/env node
// 낱말 사전 런타임판 생성기 — 정본(검수 기록 포함)에서 앱·서버 번들용 파일을 만든다. node 내장만 쓴다.
//   정본:   docs/design/concept-v3/lexicon-v0/{ko,en}-sample.json  (사람 검수는 이 파일을 고친다)
//   생성물: packages/core/src/v3/data/{ko,en}-lex.json            (손으로 고치지 않는다)
// 사용: node scripts/lexicon-runtime.mjs          → 두 파일을 쓴다
//       node scripts/lexicon-runtime.mjs --check  → 쓰지 않고 어긋난 파일 이름을 찍고 exit 1
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RUNTIME_KEYS = ['id', 'lemma', 'forms', 'sense', 'intensity', 'flags'];
const LANGS = ['ko', 'en'];
const ROOT = new URL('../', import.meta.url);
const srcUrl = (lang) => new URL(`docs/design/concept-v3/lexicon-v0/${lang}-sample.json`, ROOT);
const outUrl = (lang) => new URL(`packages/core/src/v3/data/${lang}-lex.json`, ROOT);

/** 항목 하나에서 런타임이 쓰는 키만, 고정 순서로 */
export const stripEntry = (e) => Object.fromEntries(RUNTIME_KEYS.map((k) => [k, e[k]]));
/** 정본 문서 → 런타임 문서(키 순서 고정, 항목 순서는 정본 그대로) */
export const toRuntime = (doc) => ({ lexVer: doc.lexVer, lang: doc.lang, entries: doc.entries.map(stripEntry) });
/** 런타임 문서 → 파일 내용: 항목 하나에 한 줄, 공백 없는 JSON, 끝은 \n */
export const serializeRuntime = (doc) => {
  const rt = toRuntime(doc);
  const head = `{"lexVer":${JSON.stringify(rt.lexVer)},"lang":${JSON.stringify(rt.lang)},"entries":[`;
  return `${head}\n${rt.entries.map((e) => JSON.stringify(e)).join(',\n')}\n]}\n`;
};

const build = (lang) => serializeRuntime(JSON.parse(readFileSync(srcUrl(lang), 'utf8')));

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes('--check');
  const bad = [];
  for (const lang of LANGS) {
    const want = build(lang);
    if (check) {
      let have = null;
      try {
        have = readFileSync(outUrl(lang), 'utf8');
      } catch {
        // 생성물이 없으면 have = null 그대로 → 어긋남으로 본다
      }
      if (have !== want) bad.push(`${lang}-lex.json`);
    } else {
      writeFileSync(outUrl(lang), want);
      console.log(`wrote ${lang}-lex.json (${Buffer.byteLength(want)} bytes)`);
    }
  }
  if (bad.length) {
    console.error(`어긋남: ${bad.join(', ')} — node scripts/lexicon-runtime.mjs 로 다시 만드세요`);
    process.exit(1);
  }
  if (check) console.log('lexicon runtime: OK');
}
