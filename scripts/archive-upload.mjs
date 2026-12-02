// 생성 원본·보드를 Supabase Storage 비공개 버킷 design-archive로 올린다(DECISIONS 12-02 안건2).
// 경로는 mongmange-assets 폴더 구조를 그대로 쓴다. 이미 있는 파일은 건너뛴다. 키는 출력하지 않는다.
// 사용: node scripts/archive-upload.mjs [하위폴더 ...]   (기본: deliberation marketing)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ASSETS = path.resolve(ROOT, '../mongmange-assets');
const env = Object.fromEntries(
  fs.readFileSync(path.join(ROOT, '.env.local'), 'utf8').split('\n')
    .filter((l) => /^[A-Z_][A-Z0-9_]*=/.test(l))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
);
const URL_ = env.SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY, BUCKET = 'design-archive';
if (!URL_ || !KEY) { console.error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 없음'); process.exit(1); }

const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4',
  '.md': 'text/markdown', '.txt': 'text/plain', '.json': 'application/json', '.jsonl': 'application/x-ndjson',
  '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const SKIP = /(^|\/)(node_modules|\.git|\.DS_Store)(\/|$)/;
const MAX = 50 * 1024 * 1024;

const dirs = process.argv.slice(2).length ? process.argv.slice(2) : ['deliberation', 'marketing'];
const files = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (SKIP.test(p)) continue; e.isDirectory() ? walk(p) : files.push(p); } };
for (const d of dirs) { const p = path.join(ASSETS, d); if (fs.existsSync(p)) walk(p); }

let up = 0, skip = 0, fail = 0, bytes = 0;
const h = { apikey: KEY, authorization: `Bearer ${KEY}` };
const pool = Number(process.env.UPLOAD_POOL || 3); let i = 0;
async function worker() {
  while (i < files.length) {
    const f = files[i++]; const rel = path.relative(ASSETS, f).split(path.sep).join('/');
    const size = fs.statSync(f).size;
    if (size > MAX) { console.log('너무 큼, 건너뜀', rel); skip++; continue; }
    const type = TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream';
    const r = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${encodeURI(rel)}`, {
      method: 'POST', headers: { ...h, 'content-type': type, 'x-upsert': 'false' }, body: fs.readFileSync(f),
    });
    if (r.ok) { up++; bytes += size; }
    else { const t = await r.text(); if (r.status === 409 || /exists|Duplicate/i.test(t)) skip++; else { fail++; console.log('실패', r.status, rel, t.slice(0, 120)); } }
  }
}
await Promise.all(Array.from({ length: pool }, worker));
console.log(`대상 ${files.length} · 올림 ${up}(${(bytes / 1048576).toFixed(1)}MB) · 이미 있음/건너뜀 ${skip} · 실패 ${fail}`);
process.exit(fail ? 4 : 0);
