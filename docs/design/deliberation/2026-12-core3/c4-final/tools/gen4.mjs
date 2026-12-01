// 숙의 C4 · 생성 스크립트 (탐색 전용). 키는 .env.local 의 GEMINI_API_KEY 를 이 스크립트 안에서만 읽는다.
// 402 면 즉시 멈춘다. 이번 단계 총 생성 50장 상한(저장소 밖 count.json 누적).
// 원본은 저장소 밖 /Users/hyunseok/Developer/mongmange-assets/deliberation/c4/gen/<dir>/ 에 둔다.
// 사용(저장소 루트): node docs/design/deliberation/2026-12-core3/c4-final/tools/gen4.mjs <jobs.json> [--model 21|pro] [--only a,b]
import { readFileSync, writeFileSync, appendFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../../../../../..');
const ASSETS = '/Users/hyunseok/Developer/mongmange-assets/deliberation/c4/gen';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const KEY = /^GEMINI_API_KEY\s*=\s*"?([^"\n]+)"?\s*$/m.exec(readFileSync(path.join(ROOT, '.env.local'), 'utf8'))[1].trim();
const MODELS = { 21: 'gemini-nano-banana-2.1', pro: 'gemini-3-pro-image' };
const CAP = 50;
const CNT = path.join(ASSETS, 'count.json');
const LOG = path.join(ASSETS, 'log.jsonl');
mkdirSync(ASSETS, { recursive: true });
const count = () => (existsSync(CNT) ? JSON.parse(readFileSync(CNT, 'utf8')).n : 0);
const bump = () => writeFileSync(CNT, JSON.stringify({ n: count() + 1 }));

const spec = JSON.parse(readFileSync(path.resolve(args[0]), 'utf8'));
const only = opt('only', '') ? opt('only', '').split(',') : null;
const m = opt('model', spec.model || '21');
const outDir = path.join(ASSETS, spec.dir || 'out'); mkdirSync(outDir, { recursive: true });

const rep = +opt('rep', '0');
const base = spec.jobs.filter((j) => !only || only.includes(j.name)).map((j) => ({ ...j, file: m === 'pro' ? `${j.name}.pro` : j.name }));
// --rep N: 같은 프롬프트 N회(담채 일관성 시험) → <name>-t1..tN
const jobs = rep ? base.flatMap((j) => Array.from({ length: rep }, (_, i) => ({ ...j, file: `${j.file}-t${i + 1}` }))) : base;
let stopped = false;
async function one(j) {
  if (stopped) return;
  const out = path.join(outDir, `${j.file}.png`);
  if (existsSync(out)) { console.log('skip', j.file); return; }
  if (count() >= CAP) { console.log('CAP 도달, 멈춤'); stopped = true; return; }
  const text = [spec.prefix, j.t, spec.suffixText].filter(Boolean).join('\n');
  writeFileSync(path.join(outDir, `${j.file}.prompt.txt`), text);
  const body = { contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: j.ar || spec.ar || '1:1', imageSize: '1K' } } };
  bump();
  const model = MODELS[m];
  const t0 = Date.now();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body),
  });
  if (!res.ok) {
    const msg = (await res.text()).slice(0, 300).replaceAll(KEY, '***');
    console.log(j.file, 'HTTP', res.status, msg);
    appendFileSync(LOG, JSON.stringify({ name: j.file, model, status: res.status, date: '2026-12-01' }) + '\n');
    if (res.status === 402) stopped = true;
    return;
  }
  const jr = await res.json();
  const part = jr.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) { console.log(j.file, '이미지 없음'); appendFileSync(LOG, JSON.stringify({ name: j.file, model, status: 'noimage' }) + '\n'); return; }
  const raw = out + '.raw';
  writeFileSync(raw, Buffer.from(part.inlineData.data, 'base64'));
  execFileSync('sips', ['-s', 'format', 'png', '-Z', '1024', raw, '--out', out], { stdio: 'ignore' });
  rmSync(raw);
  appendFileSync(LOG, JSON.stringify({ name: j.file, dir: spec.dir, model, ms: Date.now() - t0, date: '2026-12-01' }) + '\n');
  console.log('saved', j.file, model, Date.now() - t0, 'ms');
}
const q = [...jobs];
await Promise.all([0, 1, 2].map(async () => { while (q.length && !stopped) await one(q.shift()); }));
console.log(`done total=${count()} stopped=${stopped}`);
