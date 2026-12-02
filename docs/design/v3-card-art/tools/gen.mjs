// v3 꿈 카드 바탕 시험 생성 (탐색 전용 — license-ledger '탐색'). 키는 .env.local 의 GEMINI_API_KEY 를 이 스크립트 안에서만 읽고 출력하지 않는다.
// 402 면 즉시 멈춘다. 이번 작업 상한 6장(저장소 밖 count.json 누적). 몽망이는 생성하지 않는다(합성).
// 원본: /Users/hyunseok/Developer/mongmange-assets/deliberation/v3-card-art/gen/
// 사용(저장소 루트): node docs/design/v3-card-art/tools/gen.mjs docs/design/v3-card-art/tools/jobs.json [--only a,b]
import { readFileSync, writeFileSync, appendFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../../../..');
const OUT = '/Users/hyunseok/Developer/mongmange-assets/deliberation/v3-card-art/gen';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const KEY = /^GEMINI_API_KEY\s*=\s*"?([^"\n]+)"?\s*$/m.exec(readFileSync(path.join(ROOT, '.env.local'), 'utf8'))[1].trim();
const MODEL = 'gemini-nano-banana-2.1';
const CAP = 6;
mkdirSync(OUT, { recursive: true });
const CNT = path.join(OUT, 'count.json');
const LOG = path.join(OUT, 'log.jsonl');
const count = () => (existsSync(CNT) ? JSON.parse(readFileSync(CNT, 'utf8')).n : 0);
const bump = () => writeFileSync(CNT, JSON.stringify({ n: count() + 1 }));

const spec = JSON.parse(readFileSync(path.resolve(args[0]), 'utf8'));
const only = opt('only', '') ? opt('only', '').split(',') : null;
for (const j of spec.jobs.filter((j) => !only || only.includes(j.name))) {
  const out = path.join(OUT, `${j.name}.png`);
  if (existsSync(out)) { console.log('skip', j.name); continue; }
  if (count() >= CAP) { console.log('상한 도달, 멈춤'); break; }
  const text = [spec.prefix, j.t, spec.suffixText].filter(Boolean).join('\n');
  writeFileSync(path.join(OUT, `${j.name}.prompt.txt`), text);
  const body = { contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: j.ar || '4:5', imageSize: '1K' } } };
  bump();
  const t0 = Date.now();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body),
  });
  if (!res.ok) {
    const msg = (await res.text()).slice(0, 300).replaceAll(KEY, '***');
    console.log(j.name, 'HTTP', res.status, msg);
    appendFileSync(LOG, JSON.stringify({ name: j.name, model: MODEL, status: res.status, date: '2026-12-02' }) + '\n');
    if (res.status === 402) { console.log('402 — 멈춤'); break; }
    continue;
  }
  const jr = await res.json();
  const part = jr.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) { console.log(j.name, '이미지 없음'); appendFileSync(LOG, JSON.stringify({ name: j.name, model: MODEL, status: 'noimage', date: '2026-12-02' }) + '\n'); continue; }
  const raw = out + '.raw';
  writeFileSync(raw, Buffer.from(part.inlineData.data, 'base64'));
  execFileSync('sips', ['-s', 'format', 'png', '-Z', '1350', raw, '--out', out], { stdio: 'ignore' });
  rmSync(raw);
  appendFileSync(LOG, JSON.stringify({ name: j.name, model: MODEL, ms: Date.now() - t0, date: '2026-12-02' }) + '\n');
  console.log('saved', j.name, Date.now() - t0, 'ms');
}
console.log(`누적 ${count()}/${CAP}`);
