# C4 작업 명세 생성기: 공통 바탕(M3 종이 물성 + M1 겹 그림자) × 색 규칙(F1~F3) × 장면(a 두루마리 · b 아침 꿈 · c 이레 그림 · d 애도 날 꿈) + F4 두루마리
import json
BASE = ("Art style: a soft sumi ink-wash (damuk) painting on fresh, clean, bright handmade hanji paper, built as 2 or 3 shallow layers of cut hanji sheets "
 "(near ground, middle hills, far sky) where each layer casts a soft real paper shadow on the layer behind it, photographed straight on in soft bright daylight. "
 "Visible long mulberry fibers, ink pooled at slightly darker wet rims, granulation, dry-brush stroke ends; no outlines, no pen lines, no vector lines. "
 "Clean fresh paper: NO curled corners, NO folds, NO creases, NO tears, NO stains, NO yellowing, NOT aged, NOT antique, NOT a scroll object. Not clay, not plastic, not 3D render, not cartoon.")
COL = {
 'f1': "Color: light, clear, transparent color washes (damchae) laid over the grey ink in exactly TWO colors: a soft clear indigo blue (jjok) and a warm vermilion red-orange (juhong). Indigo for the sky edges, distant hills and shadows; vermilion on the sun and on a few of the things. The paper stays bright warm white. No other colors, no muddy grey areas.",
 'f2': "Color: light, clear, transparent spring color washes (damchae) laid over the grey ink in exactly THREE colors: a soft clear indigo blue (jjok), a pale warm pine-pollen yellow (songhwa) and a fresh light spring green (yeondu). Airy, fresh spring morning. The paper stays bright warm white. No red, no other colors, no muddy grey areas.",
 'f3': "Color: grey ink only on bright warm-white paper, with exactly ONE small vermilion red-orange (juhong) accent: the sun. Everything else is soft grey ink wash. No other colors.",
}
NEG = "There is NO creature, NO animal, NO person, NO face and NO black round blob anywhere in the image. No white jar, no vase, no urn, no pot anywhere. No text, no letters, no numbers, no calligraphy, no signature, no seal stamp, no watermark, no frame border."
SEVEN = "an open oil-paper umbrella, a kite with a long tail, a teacup, a little paper boat on a puddle, a pinwheel, a small lit paper lantern glowing warm, a ripe persimmon"
FADED = "a bell, a folding fan, a key, a spinning top, a seashell, a smooth stone, a pine cone, a straw hat, a small ball, a ribbon, a book, a bamboo flute, a potted plant, a feather, a folded letter"
SCROLL = ("Scene: ONE single tall vertical picture, portrait 9:16: a journey of 28 nights seen as one bright landscape. A wide winding path starts big and close in the near foreground at the bottom "
 "and winds up in gentle S-curves into the distance, ending at a warm low morning sun near the top (the path ends at the sun). "
 "Along the path exactly SEVEN things are painted clearly, larger, with color, spread from near to far: " + SEVEN + ". "
 "About fifteen more small things are painted VERY faintly in pale washed-out grey, small and far away along the path, like faded memories: " + FADED + ". "
 "In the bottom center foreground the path is wide and EMPTY: a clear plain patch of path from 22% to 78% across and from 66% to 94% down, with nothing on it, because a large character will be added there later. "
 "Bright, airy, cheerful morning, lots of light and breathing space.")
SCROLL4 = ("Scene: ONE single tall vertical picture, portrait 9:16: a journey of 28 nights seen as one bright landscape. A wide winding path starts big and close in the near foreground at the bottom "
 "and winds up in gentle S-curves into the distance, ending at a warm low morning sun near the top (the path ends at the sun). "
 "Along the path ONLY SEVEN things, each clearly painted, fairly large, with color, spread from near to far: " + SEVEN + ". Nothing else on the path. "
 "In the bottom center foreground the path is wide and EMPTY: a clear plain patch of path from 18% to 82% across and from 60% to 95% down, with nothing on it, because a large character will be added there later. "
 "Bright, airy, cheerful morning, lots of light and breathing space.")
DREAM = ("Scene: a 'last night's dream' picture, portrait 4:5, in bright early dawn light: a pale clear dawn sky glowing softly warm near the horizon, gentle low layered hills. "
 "One kite with a long wavy tail flies high in the upper left sky. Bright, fresh, hopeful, airy, no grey gloom, no rain, no clouds of darkness. "
 "Leave the near ground at the bottom center open and plain from 25% to 75% across and from 62% to 94% down, because a large character will be added there later.")
GRIEF = ("Scene: a 'last night's dream' picture, portrait 4:5, calm gentle bright morning: the soft shade of one big gentle tree canopy reaching in from the top right edge, loose leaf washes, "
 "a low soft grassy meadow ground across the bottom third, pale bright sky. Calm, gentle, open, comforting, morning-like, not sad, not dark. "
 "The ground between 20% and 80% across at about 70% to 94% down is open, smooth and plain (continuous soft ground wash, no white gap) because a character and a soft light will be added there later. "
 "There is NO object of any kind on the ground: no shoes, no clothes, no chair, no cushion, no flowers, no candle, no grave, no stone marker, no gate, no bridge, no boat, no lantern. "
 "NO water, NO river, NO pond, NO shore, NO mist over water. NO sun, NO moon, NO glowing orb, NO light source drawn.")
IRE_PRE = ("Subject: a flat scan (no photo shadows, no table) of ONE clean sheet of hanji paper with soft deckle edges filling most of the frame on a plain warm off-white background. "
 "On it, a clumsy, warm, naive painting made by a tiny creature that holds a three-bristle comb as its brush. It is ONE single little picture of ONE place: a wobbly ground line and a big wobbly sun circle, "
 "where this week's things all appear together in the same small world as in one story, at different sizes, some overlapping, NOT arranged in rows, NOT a grid, NOT an icon sheet, NOT separate stickers. "
 "Thick wobbly blobby brush shapes like a toddler's first painting, outlines doubled and tripled by the three bristles, uneven pressure, a few drips, shapes simplified but still recognisable, joyful and warm. "
 "Clean even bright paper, not aged, no yellowed or stained edges, no folds.")
IRE_COL = {
 'f1': "Paint: black ink plus clear watery washes of exactly two colors, indigo blue and vermilion red-orange (the sun is vermilion).",
 'f2': "Paint: black ink plus clear watery washes of exactly three spring colors, indigo blue, pale pine-pollen yellow (the sun is pale yellow) and fresh light green.",
 'f3': "Paint: black ink only with one pale grey wash, except the sun which is one vermilion red-orange circle.",
}
IRE_T = "This week's things: " + SEVEN + ". For example the kite flies in the sky by the sun, rain falls from one small cloud onto the umbrella, the paper boat floats in a puddle, the pinwheel stands in the ground, the lantern glows, the teacup and the persimmon sit on the ground."
IRE_NEG = "The painting does NOT show any creature, animal, person or face. No white jar, no urn. No text, no letters, no numbers, no calligraphy, no signature, no seal stamp, no watermark."
def spec(f, jobs, prefix, neg):
    return {"dir": f, "prefix": prefix, "suffixText": neg, "jobs": jobs}
for f in ['f1', 'f2', 'f3']:
    pre = BASE + "\n" + COL[f]
    jobs = [{"name": f"{f}-scroll", "ar": "9:16", "t": SCROLL}, {"name": f"{f}-dream", "ar": "4:5", "t": DREAM}, {"name": f"{f}-grief", "ar": "4:5", "t": GRIEF}]
    if f == 'f1': jobs.append({"name": "f4-scroll", "ar": "9:16", "t": SCROLL4})
    json.dump(spec(f, jobs, pre, NEG), open(f'{f}.json', 'w'), ensure_ascii=False, indent=1)
    json.dump(spec(f, [{"name": f"{f}-ire", "ar": "4:5", "t": IRE_T}], IRE_PRE + "\n" + IRE_COL[f], IRE_NEG), open(f'{f}-ire.json', 'w'), ensure_ascii=False, indent=1)
print('ok')
# r2: 애도 바탕이 물가(안개 띠)로 읽히고 F3에 해가 그려져 다시 뽑는다
GRIEF2 = GRIEF + (" The ground is clearly a dry, warm, solid grassy meadow with many short soft grass strokes reaching all the way to the bottom edge; "
 "NO flat horizontal grey bands, NO mist bands, NO reflective flat surfaces, NO lake. Absolutely no sun circle and no red or orange dot anywhere in the sky.")
for f in ['f1', 'f3']:
    json.dump(spec(f, [{"name": f"{f}-grief-r2", "ar": "4:5", "t": GRIEF2}], BASE + "\n" + COL[f].replace(' and on a few of the things', '').replace('the sun and on', '').replace('ONE small vermilion red-orange (juhong) accent: the sun. Everything else is soft grey ink wash.', 'no accent color at all on this picture.'), NEG), open(f'{f}-grief-r2.json', 'w'), ensure_ascii=False, indent=1)
# r3: F1 애도 바탕이 r2에서도 물 띠·붉은 잎. 쪽빛만, 언덕 경사로 바닥을 채운다
GRIEF3 = GRIEF2 + " The lower 40% is one gently rising soft grassy hill slope filling the frame edge to edge right down to the bottom. The leaves are soft grey and pale indigo only, no red leaves."
json.dump(spec('f1', [{"name": "f1-grief-r3", "ar": "4:5", "t": GRIEF3}], BASE + "\nColor: light, clear, transparent indigo blue (jjok) washes over the grey ink only for this picture; the paper stays bright warm white. No red, no orange, no other colors.", NEG), open('f1-grief-r3.json', 'w'), ensure_ascii=False, indent=1)
# 패널 뒤: 채택 F1의 애도 날 바탕 수정판(청회색 외딴 나무 = 무덤가 지목 → 볕 든 들판). 쪽빛은 먼 하늘 가에만, 땅·잎은 송화 볕
GRIEF_WARM = GRIEF3.replace("The leaves are soft grey and pale indigo only, no red leaves.", "The leaves are warm sunlit pale yellow-green; warm morning sunlight falls across the whole meadow.") 
json.dump(spec('f1', [{"name": "f1-grief-warm", "ar": "4:5", "t": GRIEF_WARM}], BASE + "\nColor: light, clear, transparent washes over the grey ink: warm pale pine-pollen yellow (songhwa) sunlight on the grass and leaves, and a soft clear indigo (jjok) only as a thin band at the far sky edge. The paper stays bright warm white. Warm, sunny, open. No red, no grey-blue tree, no dark areas.", NEG), open('f1-grief-warm.json', 'w'), ensure_ascii=False, indent=1)
