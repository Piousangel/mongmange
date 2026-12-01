// 빠른 접촉 시트: node sheet.mjs <출력.jpg> <열 수> <폭px> 파일...  (file:// 로 읽음, 검토용)
import { chromium } from 'playwright';
const [out, cols, w, ...files] = process.argv.slice(2);
const html = `<body style="margin:0;background:#ddd;font:11px sans-serif"><div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;padding:4px">${files.map((f) => `<figure style="margin:0"><img src="file://${f}" style="width:100%;display:block"><figcaption>${f.split('/').slice(-2).join('/')}</figcaption></figure>`).join('')}</div></body>`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: 400 } });
const { writeFileSync } = await import('node:fs'); const hp = out + '.html'; writeFileSync(hp, html); await p.goto('file://' + hp); await p.waitForLoadState('load'); await p.waitForTimeout(300);
await p.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 75 }); await b.close(); console.log('saved', out);
