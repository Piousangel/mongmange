// 숙의 A · Q2 화풍 시안 생성 (탐색 전용). 키는 .env.local 의 GEMINI_API_KEY 를 이 스크립트 안에서만 읽는다.
// 사용: node gen.mjs --dirs A,B --scenes a,b,c --run 1 [--model p|f] [--max 30]
import { readFileSync, writeFileSync, appendFileSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../../../../../..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const KEY = /^GEMINI_API_KEY\s*=\s*"?([^"\n]+)"?\s*$/m.exec(readFileSync(path.join(ROOT, '.env.local'), 'utf8'))[1].trim();
const MODELS = { p: 'gemini-3-pro-image', f: 'gemini-3.1-flash-image' };
const model = MODELS[opt('model', 'p')];
const run = opt('run', '1');
const MAX = Number(opt('max', 30));
const LOG = path.join(HERE, 'log.jsonl');
const REF = readFileSync(path.join(HERE, '_mong-ref.jpg')).toString('base64');

const CHAR =
  'Main character (the attached image shows its SHAPE only — re-render it fully in the art style below): a small black ink-drop creature shaped like a soft rounded bean or mochi dome, wider than tall, flat bottom; two plain round white dots for eyes with NO pupils and NO highlights; no mouth, no arms, no legs; three short horizontal brush strokes stick out from the top-right of its head like a little comb. It is small in the frame (about one eighth of the image width). Exactly one creature. No other black round blobs anywhere.';
const END = 'No text, no letters, no numbers, no signature, no seal stamp, no watermark, no UI elements, no frame border.';

const SCENE = {
  a: { ar: '9:16', t: 'Scene: a quiet daytime home screen for a phone. The creature sits awake in the lower middle beside three desk objects: a Korean inkstone (byeoru) with a dark ink well, one brush resting on a small brush rest, and a small round ceramic water dropper (yeonjeok). Wide calm empty space in the upper half. Vertical 9:16.' },
  b: { ar: '4:5', t: 'Scene: a "last night\'s dream" morning card. The creature is asleep in the lower third, eyes closed as two small curved white lines. Above it floats its dream, built up over three nights into ONE unified picture: gentle rain, a passing wind, and one small cup of tea with steam — the rain falls into the tea, the wind bends the steam and the rain lines, so the three become a single scene rather than three separate stickers. Portrait 4:5.' },
  c: { ar: '9:16', t: 'Scene: a keepsake share card for the 28th night, made to stop people scrolling on social media. One continuous dream landscape flows from the bottom to the top like a vertical scroll — a winding stream that passes 28 nights of small dream things: rain, wind, a teacup, a kite, a paper boat, stepping stones, a distant mountain, a full moon near the top. The creature sits near the bottom at the end of the stream, looking back up at the whole journey. Poster-like composition, generous breathing space. Vertical 9:16.' },
};

const STYLE = {
  A: 'Art style: traditional East Asian sumi ink wash (damuk bleeding ink) on warm off-white hanji paper. Everything is made of soft ink-wash planes with crisp darker wet rims where the ink pooled while drying, granulation, and dry-brush streaks at stroke ends. No outlines, no vector lines. Greyscale ink only, at most one hair-thin muted gold line. One shared paper grain over the whole image. Lots of empty paper.',
  B: 'Art style: clear transparent watercolour illustration on white cold-press paper, like a premium picture book. Soft wet-in-wet blooms, visible pigment granulation and gentle backruns, no pencil lines. Palette limited to muted indigo, celadon green, warm ochre and a pale rose, with lots of white paper left. The creature stays solid black ink. Airy, luminous morning light.',
  C: 'Art style: woodblock print (moku-hanga / Korean panhwa). Flat carved shapes with visible wood grain inside the flat colour areas, slight misregistration between colour layers, a soft bokashi gradient in the sky. Only three inks: sumi black, a muted indigo, and one small vermilion accent, on cream paper. Bold carved edges, simplified forms, graphic poster composition.',
  D: 'Art style: paper cut-out collage of torn and cut Korean hanji papers layered in shallow depth, visible fibrous torn edges, soft small shadows between layers giving a gentle paper-diorama depth, photographed in soft daylight. Papers limited to natural hanji cream, pale ink-dyed greys, one indigo-dyed and one persimmon-dyed paper. The creature is a piece of black ink-dyed paper with two punched white holes for eyes.',
  E: 'Art style: soft handmade 3D claymation / plasticine miniature diorama. Matte clay with faint fingerprints, rounded forms, tilt-shift soft focus, warm soft studio light with gentle ambient occlusion. Restrained palette of warm cream, sage green, dusty blue and terracotta. The creature is a matte black clay bean with two white clay dot eyes.',
  F: 'Art style: coloured Korean folk painting (minhwa) and court painting. Mineral pigments — malachite green, azurite blue, cinnabar red, ochre — on aged hanji, fine ink outlines filled with flat gouache-like colour, stylised decorative clouds, rocks and water patterns, an auspicious ornamental composition. The creature stays a solid black ink drop.',
  G: 'Art style: backlit Korean hanji lantern light. The whole image looks like layered hanji paper with warm light shining through from behind: shapes appear as ink silhouettes and translucent paper layers, glowing amber-cream paper fibres visible, deep warm darkness at the edges. Palette: amber glow, warm cream, sumi-black silhouettes, a touch of deep indigo night. Quiet and intimate, like a paper lamp at night.',
};

const dirs = opt('dirs', Object.keys(STYLE).join(',')).split(',');
const scenes = opt('scenes', 'a,b,c').split(',');
const jobs = [];
for (const d of dirs) for (const s of scenes) jobs.push({ d, s, name: `${d}-${s}-r${run}` });

let made = 0, stopped = false;
async function one(j) {
  if (stopped || made >= MAX) return;
  const out = path.join(HERE, `${j.name}.jpg`);
  if (existsSync(out)) { console.log('skip', j.name); return; }
  const text = `${STYLE[j.d]}\n${SCENE[j.s].t}\n${CHAR}\n${END}`;
  const body = {
    contents: [{ parts: [{ inlineData: { mimeType: 'image/jpeg', data: REF } }, { text }] }],
    generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: SCENE[j.s].ar, imageSize: '1K' } },
  };
  made++;
  const t0 = Date.now();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body),
  });
  if (!res.ok) {
    const msg = (await res.text()).slice(0, 200).replaceAll(KEY, '***');
    console.log(j.name, 'HTTP', res.status, msg);
    appendFileSync(LOG, JSON.stringify({ name: j.name, model, status: res.status }) + '\n');
    if (res.status === 402) stopped = true;
    return;
  }
  const jr = await res.json();
  const part = jr.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) { console.log(j.name, '이미지 없음'); appendFileSync(LOG, JSON.stringify({ name: j.name, model, status: 'noimage' }) + '\n'); return; }
  const png = out.replace('.jpg', '.png');
  writeFileSync(png, Buffer.from(part.inlineData.data, 'base64'));
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '85', '-Z', '1280', png, '--out', out], { stdio: 'ignore' });
  rmSync(png);
  appendFileSync(LOG, JSON.stringify({ name: j.name, model, dir: j.d, scene: j.s, run, ms: Date.now() - t0, date: '2026-12-01' }) + '\n');
  console.log('saved', j.name, model, Date.now() - t0, 'ms');
}
const q = [...jobs];
await Promise.all([0, 1, 2].map(async () => { while (q.length && !stopped) await one(q.shift()); }));
console.log(`done made=${made} stopped=${stopped}`);
