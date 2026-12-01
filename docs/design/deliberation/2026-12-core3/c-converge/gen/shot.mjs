// 캡처 도구. 실행(저장소 루트): node docs/design/deliberation/2026-12-core3/c-converge/gen/shot.mjs '<core3 기준 경로?쿼리>' <출력.png> [폭] [dpr] [selector]
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = path.resolve(HERE, '../..');
const TYPES = { '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, s) => {
  const f = path.join(BASE, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(BASE) || !existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
}).listen(0);
const port = srv.address().port;
const [url, out, w = '1200', dpr = '1', sel] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: +w, height: 800 }, deviceScaleFactor: +dpr });
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
await page.goto(`http://localhost:${port}/${url}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
if (sel) await page.locator(sel).screenshot({ path: out }); else await page.screenshot({ path: out, fullPage: true });
console.log('saved', out);
await browser.close(); srv.close();
