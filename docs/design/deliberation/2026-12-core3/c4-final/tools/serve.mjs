// C4 캡처 도구. /t/ = 이 tools 폴더, /a/ = 저장소 밖 c4 자산, /c3/ = 저장소 밖 c3 자산, /astyle/ = a-style/gen(미끼)
// 실행(저장소 루트): node docs/design/deliberation/2026-12-core3/c4-final/tools/serve.mjs <shots.json>
//   shots.json = [{ "url": "t/compose2.html?v=V1&sc=dream", "out": "/abs/out.png", "w": 600, "dpr": 2, "sel": "#c" }, …]
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const MAP = {
  t: HERE,
  cgen: path.resolve(HERE, '../../c-converge/gen'),
  cset: path.resolve(HERE, '../../c-converge/sets'),
  astyle: path.resolve(HERE, '../../a-style/gen'),
  a: '/Users/hyunseok/Developer/mongmange-assets/deliberation/c4',
  c3: '/Users/hyunseok/Developer/mongmange-assets/deliberation/c3',
  c2: '/Users/hyunseok/Developer/mongmange-assets/deliberation/c2',
};
const TYPES = { '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, s) => {
  const p = decodeURIComponent(q.url.split('?')[0]).replace(/^\//, '');
  const [head, ...rest] = p.split('/'); const base = MAP[head];
  const f = base && path.join(base, ...rest);
  if (!f || !f.startsWith(base) || !existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
}).listen(0);
const port = srv.address().port;
const shots = JSON.parse(readFileSync(path.resolve(process.argv[2]), 'utf8'));
const browser = await chromium.launch();
for (const sh of shots) {
  mkdirSync(path.dirname(sh.out), { recursive: true });
  const page = await browser.newPage({ viewport: { width: sh.w || 600, height: sh.h || 1000 }, deviceScaleFactor: sh.dpr || 2 });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'log') console.log(sh.url, m.text()); });
  await page.goto(`http://localhost:${port}/${sh.url}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 90000 });
  const type = sh.out.endsWith('.jpg') ? 'jpeg' : 'png';
  const o = { path: sh.out, type, ...(type === 'jpeg' ? { quality: sh.q || 80 } : {}) };
  if (sh.sel) await page.locator(sh.sel).screenshot(o); else await page.screenshot({ ...o, fullPage: true });
  await page.close();
  console.log('saved', sh.out);
}
await browser.close(); srv.close();
