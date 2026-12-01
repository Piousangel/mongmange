// 합성 시안·보드 캡처. 실행(저장소 루트): node docs/design/deliberation/2026-12-core3/b-critique/composite/capture.mjs [comp|board]
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = path.resolve(HERE, '../..'); // 2026-12-core3
const TYPES = { '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.mjs': 'text/javascript' };
const srv = http.createServer((q, s) => {
  const f = path.join(BASE, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(BASE) || !existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
}).listen(0);
const port = srv.address().port;
const what = process.argv[2] || 'comp';
const browser = await chromium.launch();
if (what === 'comp') {
  for (const st of ['AG', 'A', 'C', 'B']) for (const sc of ['room', 'dream', 'share']) {
    const page = await browser.newPage({ viewport: { width: 600, height: 1000 }, deviceScaleFactor: 2 });
    await page.goto(`http://localhost:${port}/b-critique/composite/compose.html?st=${st}&sc=${sc}`);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    await page.locator('#c').screenshot({ path: path.join(HERE, `${st}-${sc}.png`) });
    await page.close(); console.log('saved', st, sc);
  }
} else {
  const shots = [
    { q: 'mode=team', w: 1440, out: 'team-wide.png' }, { q: 'mode=team', w: 360, out: 'team-360.png' },
    { q: 'mode=blind', w: 1440, out: 'blind-wide.png' }, { q: 'mode=blind', w: 360, out: 'blind-360.png' },
  ];
  for (const s of shots) {
    const page = await browser.newPage({ viewport: { width: s.w, height: 900 }, deviceScaleFactor: s.w === 360 ? 2 : 1 });
    await page.goto(`http://localhost:${port}/b-critique/boards/board.html?${s.q}`);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    await page.screenshot({ path: path.join(BASE, 'b-critique/boards', s.out), fullPage: true });
    await page.close(); console.log('saved', s.out);
  }
}
await browser.close(); srv.close();
