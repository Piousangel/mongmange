// 비교 보드 캡처. 실행(저장소 루트에서): node docs/design/deliberation/2026-12-core3/a-style/boards/capture.mjs [dir|cons]
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const PAGE = pathToFileURL(path.join(DIR, 'board.html')).href;
const what = process.argv[2] || 'dir';
const browser = await chromium.launch();
const shots = [];
if (what === 'dir') {
  shots.push({ q: 'mode=dir', w: 1440, out: 'all-wide.png' });
  for (const d of 'ABCDEFG') {
    shots.push({ q: `mode=dir&d=${d}`, w: 1200, out: `dir-${d}-wide.png` });
    shots.push({ q: `mode=dir&d=${d}`, w: 360, out: `dir-${d}-360.png` });
  }
} else {
  const d = process.argv[3] || 'AC';
  shots.push({ q: `mode=cons&d=${d}`, w: 1200, out: 'consistency-wide.png' });
  shots.push({ q: `mode=cons&d=${d}`, w: 360, out: 'consistency-360.png' });
}
for (const s of shots) {
  const page = await browser.newPage({ viewport: { width: s.w, height: 800 }, deviceScaleFactor: s.w === 360 ? 2 : 1 });
  await page.goto(`${PAGE}?${s.q}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await page.screenshot({ path: path.join(DIR, s.out), fullPage: true });
  await page.close();
  console.log('saved', s.out);
}
await browser.close();
