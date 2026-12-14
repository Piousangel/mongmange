// V8 연적 풀림 웹 캡처: 1일차 해질녘 → 한 마디 → 연적을 누르면 물이 말을 풀어 수면 무늬(2초) → 재움.
// 띄워 둔 웹 개발 서버(expo start --web)가 있어야 한다. pnpm verify에는 넣지 않는다.
//   node scripts/v8-capture.mjs [baseUrl=http://localhost:8147] [outDir=docs/app/v8-three-tools] [rm=0|1]
// 웹 시계는 Date를 서울 21:45로 옮겨 '재울 수 있는 때'를 만든다(캡처용). rm=1이면 모션 줄이기판(?rm=1).
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const BASE = process.argv[2] ?? 'http://localhost:8147';
const OUT = process.argv[3] ?? 'docs/app/v8-three-tools';
const RM = process.argv[4] === '1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
const page = await ctx.newPage();
await page.addInitScript(() => {
  const off = new Date('2026-12-14T21:45:00+09:00').getTime() - Date.now();
  const R = Date;
  const F = function (...a) { return a.length ? new R(...a) : new R(R.now() + off); };
  F.prototype = R.prototype;
  F.now = () => R.now() + off;
  F.UTC = R.UTC;
  F.parse = R.parse;
  globalThis.Date = F;
});
const tid = (id) => page.locator(`[data-testid="${id}"]`);
const has = async (id) => (await tid(id).count()) > 0;
const dismiss = async () => {
  if (await has('notif-no')) await tid('notif-no').click(); // 알림 사전 문구가 떠 있으면 닫는다
  await sleep(400);
};
await page.goto(`${BASE}/${RM ? '?rm=1' : ''}`, { waitUntil: 'networkidle', timeout: 240000 });
await page.waitForSelector('canvas', { timeout: 120000 });
await sleep(2500);
await page.mouse.click(195, 422);
await page.waitForSelector('[data-testid="obj-brush"]', { timeout: 60000 });
await sleep(3000);
// 벼루를 갈지 않고(D-05: 안 갈아도 1자) 한 마디
await dismiss();
await tid('obj-brush').click();
await page.waitForSelector('[data-testid="v3-word-input"]', { timeout: 20000 });
await page.screenshot({ path: `${OUT}/01-word-sheet-no-grind-${RM ? 'rm' : 'water'}.png` });
await tid('v3-word-input').fill('비');
await page.keyboard.press('Enter');
await sleep(5200);
const tag = RM ? 'rm' : 'water';
await page.screenshot({ path: `${OUT}/02-home-before-dropper-${tag}.png` });
await dismiss();
await tid('obj-dropper').click();
await sleep(700);
await page.screenshot({ path: `${OUT}/03-release-mid-${tag}.png` });
await sleep(700);
await page.screenshot({ path: `${OUT}/04-release-late-${tag}.png` });
await sleep(2600);
await page.screenshot({ path: `${OUT}/05-after-sleep-${tag}.png` });
console.log('done', OUT, tag);
await browser.close();
