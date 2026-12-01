// Q1 성장 표현 A단계 시안 — 방향별 '1번째 밤 | 28번째 밤' 두 칸 비교(Gemini, 탐색 전용, 앱 에셋 아님).
// 키는 .env.local의 GEMINI_API_KEY 한 줄만 이 스크립트 안에서 읽고 출력·파일에 남기지 않는다.
// 402(크레딧)나 첫 실패가 나면 바로 멈춘다. 재시도 0. 이미 있는 파일은 건너뛴다(끊겼다 다시 돌려도 중복 과금 없음).
// 실행: node docs/design/deliberation/2026-12-core3/a-growth/gen/gen.mjs [이름 접두어...]
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../../../../../..');
const KEY = /^GEMINI_API_KEY\s*=\s*"?([^"\n]+)"?\s*$/m.exec(readFileSync(path.join(ROOT, '.env.local'), 'utf8'))[1].trim();
const MODEL = 'gemini-3-pro-image';
const REF = readFileSync(path.join(ROOT, 'docs/design/meetings/2026-11-25-owner-direction/exp/ref-mong.png')).toString('base64');
const LOG = path.join(DIR, 'log.txt');

// 화풍은 이번 질문의 대상이 아니다 → 모든 시안을 같은 중립 수묵 일러스트로 고정.
const STYLE =
  'Neutral style for ALL images: soft sumi-ink wash illustration on warm off-white hanji paper, muted greys and paper beige, gentle ink bleeding, no outlines in black marker, no 3D, no photo textures, no gold, calm and airy, lots of empty paper. ';
const MONG =
  'The attached image is Mongmangi: a small black ink-drop creature, wide mochi dome (width:height about 1.25:1), flat bottom, two white round dot eyes, three short brush-hair strokes on top right. ' +
  'Mongmangi must be clearly the SAME character in both panels. ';
const DIPTYCH =
  'Layout: one wide image split into TWO panels side by side with a thin strip of blank paper between them. LEFT panel = the 1st night (beginning). RIGHT panel = the 28th night (after four weeks). ' +
  'ABSOLUTE RULE: no text, no letters, no numbers, no labels, no captions, no seals, no signatures anywhere. ';
const BODYLOCK = 'In both panels Mongmangi\'s own body has the exact same size, silhouette and proportions; it never grows, shrinks or gets rounder. ';

const SHOTS = [
  // D1 꿈 탈바꿈
  ['D1-a', 'Direction "dream shapeshift": inside a dreamy ink-wash dream scene, Mongmangi has temporarily taken the shape of the thing the user wrote that day, keeping its two white eyes and three hair strokes. LEFT: Mongmangi shaped like a small open paper umbrella (black ink umbrella canopy with the two white eyes on it), light rain around. RIGHT: a dream procession of the same character in different dream shapes walking along a winding pale water path — umbrella-Mongmangi, folded-letter-Mongmangi, paper-boat-Mongmangi, kite-Mongmangi, leaf-Mongmangi — each with the same two white eyes, each about the same size as the original body. '],
  ['D1-b', 'Direction "dream shapeshift". LEFT: a single dream card: Mongmangi asleep at the bottom, above it in the dream the same creature transformed into a black ink paper boat with two white eyes floating on a pale ink river. RIGHT: a page like a field-guide grid of 28 small square ink vignettes (4 rows x 7), each vignette shows Mongmangi transformed into a different everyday thing (umbrella, boat, kite, letter, teacup, moon, leaf, window, stone, bird, star, quilt...), each with the two white eyes; no frames drawn heavily, just soft ink squares. '],
  ['D1-c', 'Direction "dream shapeshift", emotional close-up. LEFT: Mongmangi in its normal black drop body sleeping, a faint dream bubble above it containing a tiny cloud. RIGHT: in a soft dream, Mongmangi has become a warm nest/quilt shape gently holding a smaller round paper light, as if the word "mother" became a hug; same two white eyes, same three hairs; tender and calm. '],
  // D5 공방이 말로 차오름
  ['D5-a', 'Direction "the room fills with words": a simple traditional Korean study room (paper window, low wooden floor, ink stone) seen from the front like a stage. LEFT: the room is almost empty hanji space, only an ink stone and Mongmangi sitting alone in the middle. RIGHT: the SAME room after 28 nights, now filled with ink-painted keepsakes from dreams placed naturally: a paper umbrella hanging under the eaves, a kite on the wall, letters on the window sill, a teacup pair, stepping stones on the floor, a paper boat in a water bowl, a small moon lantern, leaves, a quilt folded; Mongmangi sits in the middle playing with a paper boat. The room feels lived-in and personal, not cluttered. '],
  ['D5-b', 'Direction "the room fills with words", corner view. LEFT: an empty corner of a hanji-paper room with a paper window; Mongmangi looking out of the window. RIGHT: the same corner after 28 nights: the window sill holds folded letters and a small potted sprout, a washing line across the window with small things hanging (a cloth, a paper fish), a tiny umbrella leaning on the wall, a star-shaped paper lantern; Mongmangi sits on the sill beside them, content. '],
  ['D5-c', 'Direction "the room fills with words", the moment of arrival. LEFT: morning, Mongmangi stepping out of a pale ink dream mist carrying a small paper umbrella on its head hair, entering an almost empty room. RIGHT: the same room 28 days later: Mongmangi carries in one more small thing (a paper bird) and the room already holds many keepsakes on shelves and walls (umbrella, kite, boat, teacups, letters, leaves, moon lantern, stones), all in ink wash. '],
  // D8 말에서 난 동무
  ['D8-a', 'Direction "a companion born from words": LEFT: Mongmangi alone on blank hanji paper, a few faint floating ink objects (a letter, a wave) drifting toward each other above it. RIGHT: after 28 nights, Mongmangi sits with FOUR small companion creatures made of pale grey ink (lighter than Mongmangi, not round black blobs): a folded-paper fish, a raindrop-shaped little bird, a leaf-boat sprite, a tiny kite creature with a string tail. Each companion clearly looks born from objects. Mongmangi stays the largest and the only black one. Warm, friendly. '],
  ['D8-b', 'Direction "a companion born from words", birth moment. LEFT: on a pale ink water path, seven tiny ink objects (umbrella, letter, wave, moon, sprout, teacup, stone) swirl together into a soft glowing pale-grey egg-like bubble beside Mongmangi. RIGHT: weeks later, Mongmangi sleeps under a moon while its four pale-grey object-companions (paper fish, rain bird, leaf sprite, little lantern moth) sleep around it in a gentle circle. '],
  ['D8-c', 'Direction "a companion born from words", playing. LEFT: Mongmangi playing alone with a small pebble. RIGHT: Mongmangi playing tag on stepping stones with its pale-grey companions: a paper fish jumping, a rain bird flying low, a tiny teacup creature hopping; all companions small, pale grey ink, delicate, none black or round like Mongmangi. '],
  // D9 몽망이의 그림
  ['D9-a', 'Direction "Mongmangi paints your word": LEFT: Mongmangi holding a brush with its hair strokes, painting its first clumsy childlike ink drawing on a sheet of hanji on the floor: two round shapes leaning on each other. RIGHT: after 28 nights, a hanji wall covered with many of Mongmangi\'s clumsy childlike ink drawings pinned up (a rain cloud, a boat, a moon, a kite, two round shapes leaning, a teacup, a bird...), Mongmangi proudly standing in front of the wall with a brush. The drawings look like a small child drew them, naive and charming. '],
  ['D9-b', 'Direction "Mongmangi paints your word", close-up of the act. LEFT: Mongmangi with ink on its hair brush strokes, tongue-out concentration, painting a wobbly umbrella on paper. RIGHT: a folded accordion book of 28 small naive ink drawings opened wide, Mongmangi sitting on top of it proudly; each drawing is different and childlike. '],
  ['D9-c', 'Direction "Mongmangi paints your word". LEFT: an empty hanji wall with a single tiny naive ink drawing of a raindrop pinned with a small stone, Mongmangi looking up at it. RIGHT: the same wall 28 days later with four larger framed naive drawings (one per week) and many small sketches around them, a warm morning light; Mongmangi napping under them. '],
  // D10 말 별자리
  ['D10-a', 'Direction "constellation of words": a night sky in ink wash, deep grey-blue ink with paper texture. LEFT: Mongmangi sitting on a small hill looking up at the night sky where only ONE small pale star glows, shaped subtly like a tiny umbrella. RIGHT: on the 28th night the sky holds 28 small pale stars, each with a tiny object silhouette (umbrella, boat, letter, kite, leaf, cup, moon, bird...), connected by fine pale lines into a big constellation that has the outline of Mongmangi itself (a wide dome with three hair strokes); small Mongmangi on the hill looks up at it in awe. No empty placeholder dots. '],
  ['D10-b', 'Direction "constellation of words", from above the hill. LEFT: week one: seven faint stars of tiny objects scattered loosely in the dark ink sky, Mongmangi drowsing on a hill. RIGHT: night 28: the stars have linked into a large gentle Mongmangi-shaped constellation filling the sky, the two eye-stars brighter; the real Mongmangi below has the same small body, looking up. '],
  ['D10-c', 'Direction "constellation of words", window view. LEFT: through a paper window at night, one small pale star with a leaf silhouette; Mongmangi at the window sill. RIGHT: through the same window 28 nights later, the sky is full of object-stars forming a soft constellation in Mongmangi\'s shape; Mongmangi at the sill with its eyes shining. '],
  // D7 이레 탈피 (위험 확인용)
  ['D7-a', 'Direction "weekly molt / evolution" — WITHOUT changing body size: LEFT: the plain Mongmangi. RIGHT: after four weeks, Mongmangi with the SAME body size and silhouette but its three hair strokes have grown into long flowing feather-like brush plumes, and a short wispy ink tail of bleeding ink trails behind it; texture of the body has a subtle dry-brush grain. Same eyes. '],
  ['D7-b', 'Direction "weekly molt / evolution" as a four-step row inside the RIGHT panel: four versions of Mongmangi in a row with identical body size and outline, only the hair strokes and a small tail change step by step (week 1 plain, week 2 longer hair, week 3 hair like a leaf crest, week 4 hair like a feather crest plus wispy tail). LEFT panel: the single original Mongmangi. '],
  // D4 꿈에서 가져온 것 (장비 오독 확인용)
  ['D4-a', 'Direction "brought back from the dream": LEFT: morning, Mongmangi just woke up and beside it (not attached to its body) lies a small paper umbrella it brought back from its dream; it nudges the umbrella playfully. RIGHT: after 28 nights, Mongmangi sits with four keepsakes kept close beside it on the floor — a paper umbrella, a small moon lantern, a folded paper boat, a sprout in a tiny pot — none touching or worn on the body; it leans on the lantern. '],
  ['D4-b', 'Direction "brought back from the dream", carrying. LEFT: Mongmangi balancing a single small leaf on top of its hair strokes, walking. RIGHT: Mongmangi pulling a tiny paper boat on a string, with a kite and a small lantern following it, its own body untouched; a playful parade across blank hanji. '],
];

async function gen([name, body]) {
  const out = path.join(DIR, `${name}.png`);
  if (existsSync(out)) { console.log('skip', name); return true; }
  const text = STYLE + MONG + DIPTYCH + BODYLOCK + body;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({ contents: [{ parts: [{ inlineData: { mimeType: 'image/png', data: REF } }, { text }] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '16:9' } } }),
  });
  if (!res.ok) {
    appendFileSync(LOG, `${new Date().toISOString()} ${name} HTTP ${res.status} ${(await res.text()).slice(0, 200).replaceAll(KEY, '***')}\n`);
    return res.status === 402 ? 'stop402' : false;
  }
  const j = await res.json();
  const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) { appendFileSync(LOG, `${new Date().toISOString()} ${name} 이미지 없음\n`); return false; }
  writeFileSync(out, Buffer.from(part.inlineData.data, 'base64'));
  writeFileSync(path.join(DIR, `${name}.prompt.txt`), text);
  appendFileSync(LOG, `${new Date().toISOString()} ${name} OK ${MODEL} usage=${JSON.stringify(j.usageMetadata ?? {})}\n`);
  return true;
}

const only = process.argv.slice(2);
for (const s of SHOTS) {
  if (only.length && !only.some((p) => s[0].startsWith(p))) continue;
  const r = await gen(s);
  if (r === 'stop402') { console.log(s[0], '402 → 중단'); process.exit(2); }
  if (!r) { console.log(s[0], '실패 → 중단'); process.exit(1); }
  console.log('saved', s[0]);
}
