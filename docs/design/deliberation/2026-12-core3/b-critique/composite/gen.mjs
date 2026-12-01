// 숙의 B · 합성 시안 배경 생성 (탐색 전용). 몽망이는 생성하지 않는다 — 빈 자리를 남기고 board.html 에서 앱 규칙 SVG 몽망이를 얹는다.
// 키는 .env.local 의 GEMINI_API_KEY 를 이 스크립트 안에서만 읽는다. 402 면 멈춘다. 총 20장 이내.
// 사용(저장소 루트): node docs/design/deliberation/2026-12-core3/b-critique/composite/gen.mjs --styles AG,A,C,B --scenes room,dream,share [--tag r1] [--max 12]
import { readFileSync, writeFileSync, appendFileSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../../../../../..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const KEY = /^GEMINI_API_KEY\s*=\s*"?([^"\n]+)"?\s*$/m.exec(readFileSync(path.join(ROOT, '.env.local'), 'utf8'))[1].trim();
const model = 'gemini-3-pro-image';
const tag = opt('tag', 'r1');
const MAX = Number(opt('max', 12));
const LOG = path.join(HERE, 'log.jsonl');

// 말의 사물 28개(28밤에 쓴 한 마디에서 온 사물 — 예시)
const OBJ = 'a closed paper umbrella, a folded letter, a small paper boat, a celadon teacup, a diamond kite with a tail, a pair of white rubber shoes (gomusin), a small brass bell, a paper pinwheel, a persimmon, a thin book, a bamboo flute, a folding fan, a small potted plant, a round ball, an old key, a wooden spinning top, a tiny lantern, a feather, a seashell, a smooth river stone, a round jar, a straw hat, a candle, a brass spoon, a pine cone, a small wooden bird, a moon-shaped jar, a ribbon';

const NOCHAR = 'IMPORTANT: there is NO character, NO creature, NO animal, NO person and NO black round blob anywhere in the image. Leave the marked spot completely empty, plain floor or paper only, because a character will be added there later.';
const END = 'No text, no letters, no numbers, no calligraphy, no signature, no seal stamp, no watermark, no UI elements, no frame border.';

const SCENE = {
  room: { ar: '9:16', t: `Scene: a quiet small traditional Korean room seen from the front, like a phone home screen, after 28 nights. The room structure is simple and fixed: a low wall with a paper-screen window (changhoji) high on the left, a low wooden shelf along the back wall, a wooden floor. Over 28 nights, 28 small dream objects have been left in the room, each one small and resting naturally (not floating), placed with care and breathing space between them — some on the shelf, some on the windowsill, a few on the floor, a few leaning on the wall: ${OBJ}. Older objects are paler and fainter, the newest one (the paper boat on the floor near the empty spot) is the darkest and crispest. The objects stay small; the upper third of the image stays calm and mostly empty wall. Leave an EMPTY clear patch of floor at the lower center (about 50% across, 78% down, about one fifth of the image width) for the character. Vertical 9:16.` },
  dream: { ar: '4:5', t: 'Scene: a "last night\'s dream" morning card. In the upper two thirds floats one dream picture made from three of the user\'s words: an umbrella, a letter, and a paper boat — a small paper boat sails on a stream of rain under an open umbrella, and a folded letter drifts like a sail, one unified scene, not separate stickers. The lower third is calm empty floor; leave an EMPTY spot at the lower center (about 50% across, 82% down) for the sleeping character. Portrait 4:5.' },
  share: { ar: '9:16', t: `Scene: a keepsake share poster for the 28th night, made to stop people scrolling. A tall vertical wall alcove in a quiet Korean room at night, holding 28 small objects left by 28 nights of dreams, arranged as one flowing composition rising from the bottom to the top like a gentle vertical scroll or a stream of keepsakes: ${OBJ}. Generous breathing space, one clear focal light. Objects are small and calm, not cluttered. Leave an EMPTY clear spot at the bottom center (about 50% across, 84% down, one fifth of the width) for the character who looks up at the collection. Vertical 9:16.` },
};

const A = 'Art style: traditional East Asian sumi ink wash (damuk bleeding ink) on warm off-white hanji paper. Everything is made of soft ink-wash planes with crisp darker wet rims where the ink pooled while drying, granulation, and dry-brush streaks at stroke ends. No outlines, no vector lines. Greyscale ink only, at most one hair-thin muted gold line. One shared paper grain over the whole image. Lots of empty paper.';
// A+G: 재료는 A, 빛만 장면별로 (낮 반사 / 아침 새벽빛 / 밤 등빛)
const LIGHT = {
  room: 'Light: soft even daylight reflected off the paper surface, calm and bright.',
  dream: 'Light: early dawn light coming through a paper-screen window — pale warm cream and the faintest peach glow from the upper left, clean and fresh like a morning, NOT sepia, NO dark vignette, no amber gloom.',
  share: 'Light: backlit Korean hanji lantern light at night — the paper glows warm amber-cream from behind, objects read as sumi ink silhouettes and translucent paper layers, deep warm indigo darkness at the edges, one quiet glowing focal area.',
};
const STYLE = {
  AG: (s) => `${A} ${LIGHT[s]}`,
  A: () => A,
  C: () => 'Art style: woodblock print (Korean panhwa). Flat carved shapes with visible wood grain inside the flat colour areas, slight misregistration between colour layers, a soft gradient in the sky or wall. Only three inks: sumi black, a muted indigo, and one small vermilion accent, on cream paper. Bold carved edges, simplified forms, graphic poster composition.',
  B: () => 'Art style: clear transparent watercolour illustration on white cold-press paper, like a premium picture book. Soft wet-in-wet blooms, visible pigment granulation and gentle backruns, no pencil lines. Palette limited to muted indigo, celadon green, warm ochre and a pale rose, with lots of white paper left. Airy, luminous light.',
};

const styles = opt('styles', 'AG,A,C,B').split(',');
const scenes = opt('scenes', 'room,dream,share').split(',');
const jobs = [];
for (const st of styles) for (const s of scenes) jobs.push({ st, s, name: `${st}-${s}-${tag}` });

let made = 0, stopped = false;
async function one(j) {
  if (stopped || made >= MAX) return;
  const out = path.join(HERE, `${j.name}.jpg`);
  if (existsSync(out)) { console.log('skip', j.name); return; }
  const text = `${STYLE[j.st](j.s)}\n${SCENE[j.s].t}\n${NOCHAR}\n${END}`;
  writeFileSync(path.join(HERE, `${j.name}.prompt.txt`), text);
  const body = {
    contents: [{ parts: [{ text }] }],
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
  appendFileSync(LOG, JSON.stringify({ name: j.name, model, style: j.st, scene: j.s, ms: Date.now() - t0, date: '2026-12-01' }) + '\n');
  console.log('saved', j.name, Date.now() - t0, 'ms');
}
const q = [...jobs];
await Promise.all([0, 1, 2].map(async () => { while (q.length && !stopped) await one(q.shift()); }));
console.log(`done made=${made} stopped=${stopped}`);
