"""H 재검수 보드 조립: char-h-board.test.tsx가 남긴 칸 PNG를 한 장으로(라벨 + 점검 표시).

  python3 tools/character/compose_board.py <칸 폴더> <출력 png>
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

src, out = sys.argv[1], sys.argv[2]
metrics = json.load(open(f'{src}/metrics.json'))
ROWS = [
    ('인트로 낙하', ['h-intro-0-air', 'h-intro-1-drop', 'h-intro-2-land', 'h-intro-3-open']),
    ('홈', ['h-home-day', 'h-home-greet', 'h-home-night', 'h-home-mourn']),
    ('모션 줄이기 · 64px', ['h-rm-day', 'h-rm-greet', 'h-thumb-64']),
    ('아침 꿈 카드', ['h-card-field', 'h-card-shore', 'h-card-path', 'h-card-yard', 'h-card-grief']),
    ('밤 판 · 공유 G4 · 썸네일 · 이레', ['h-card-night', 'h-share-g4', 'h-card-thumb128', 'h-ire-mid', 'h-ire-end']),
]
CELL_H = 300
try:
    font = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 15)
except Exception:
    font = ImageFont.load_default()
rows = []
for title, names in ROWS:
    ims = []
    for n in names:
        im = Image.open(f'{src}/{n}.png').convert('RGB')
        if n.startswith(('h-intro', 'h-home', 'h-rm', 'h-thumb')):
            w, h = im.size
            im = im.crop((int(w * 0.17), int(h * 0.22), int(w * 0.83), int(h * 0.72)))
        r = CELL_H / im.height
        im = im.resize((int(im.width * r), CELL_H), Image.LANCZOS)
        d = ImageDraw.Draw(im)
        d.rectangle([0, 0, im.width, 20], fill=(255, 255, 255))
        d.text((4, 2), n.replace('h-', ''), fill=(0, 0, 0), font=font)
        ims.append(im)
    rows.append((title, ims))
W = max(sum(i.width for i in ims) + 8 * (len(ims) + 1) for _, ims in rows)
H = sum(CELL_H + 34 for _ in rows) + 8
board = Image.new('RGB', (W, H), (250, 250, 250))
d = ImageDraw.Draw(board)
y = 8
for title, ims in rows:
    d.text((8, y + 4), title, fill=(20, 20, 20), font=font)
    x = 8
    for im in ims:
        board.paste(im, (x, y + 28))
        x += im.width + 8
    y += CELL_H + 34
board.save(out)
print(board.size)
