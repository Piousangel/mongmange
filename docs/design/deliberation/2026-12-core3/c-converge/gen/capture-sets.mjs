// 4묶음 합성 캡처. 실행(저장소 루트): node docs/design/deliberation/2026-12-core3/c-converge/gen/capture-sets.mjs [묶음,…]
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = path.resolve(HERE, '../..');
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => {
  const f = path.join(BASE, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(BASE) || !existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
}).listen(0);
const port = srv.address().port;
const sets = (process.argv[2] || 'ga-A,ga-AG,na-A,na-AG').split(',');
const scenes = ['n7', 'n28', 'dream', 'share', 'grief', 'grieffold', ...[1, 2, 3, 4, 5, 6, 7].map((d) => `strip-${d}`)];
const browser = await chromium.launch();
for (const set of sets) {
  const [q1, q2] = set.split('-'); const dir = path.join(HERE, '../sets', set); mkdirSync(dir, { recursive: true });
  for (const sc of scenes) {
    if (q1 === 'na' && sc === 'grieffold') continue;
    const [s, d] = sc.split('-');
    const page = await browser.newPage({ viewport: { width: 600, height: 1000 }, deviceScaleFactor: 2 });
    page.on('console', (m) => { if (m.type() === 'error') console.log(set, sc, m.text()); });
    await page.goto(`http://localhost:${port}/c-converge/sets/compose.html?q1=${q1}&q2=${q2}&sc=${s}${d ? '&day=' + d : ''}`);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
    await page.locator('#c').screenshot({ path: path.join(dir, `${sc}.png`) });
    await page.close();
  }
  console.log('saved', set);
}
await browser.close(); srv.close();
