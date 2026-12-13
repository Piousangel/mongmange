"""보드·64px 축소판 생성 (PIL). make_mong3d.py 렌더 결과를 읽는다."""
from PIL import Image, ImageDraw, ImageFont
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); R = D + "/renders"
OUT = sys.argv[1] if len(sys.argv) > 1 else D + "/boards"
os.makedirs(OUT, exist_ok=True)
REF = os.path.expanduser("~/Developer/mongmange/docs/design/character/owner-front-2026-12-03.png")
F = lambda s: ImageFont.truetype("/System/Library/Fonts/AppleSDGothicNeo.ttc", s, index=6)
BG = (244, 238, 224); INK = (40, 36, 34)
EARS = {"A": "A 날렵한 먹 획 귀", "B": "B 둥글고 폭신한 귀", "C": "C 작은 귀+꼬리"}
DECO = {1: "① 두 가닥+감", 2: "② 감만", 3: "③ 없음"}
for e in "ABC":
    for d in (1, 2, 3):
        Image.open(f"{R}/{e}{d}_front.png").convert("RGB").resize((64, 64), Image.LANCZOS).save(f"{R}/{e}{d}_64.png")
def save(im, name):
    q = 88
    while True:
        im.save(f"{OUT}/{name}", quality=q, optimize=True)
        if os.path.getsize(f"{OUT}/{name}") <= 290_000 or q < 40: break
        q -= 6
def load(p, s): return Image.open(p).convert("RGB").resize((s, s), Image.LANCZOS)
def label(dr, xy, t, s=22): dr.text(xy, t, font=F(s), fill=INK)

# 1) 9판
c = 330; top = 62; W = Image.new("RGB", (c * 3, top + c * 3 + 8), BG); dr = ImageDraw.Draw(W)
label(dr, (12, 14), "몽망이 3D 시안 9판 (정면)  열=귀 A·B·C  행=머리 장식 ①②③", 22)
for ci, e in enumerate("ABC"):
    for ri, d in enumerate((1, 2, 3)):
        W.paste(load(f"{R}/{e}{d}_front.png", c), (ci * c, top + ri * c))
        label(dr, (ci * c + 10, top + ri * c + 6), f"{e}{d}  {EARS[e].split(' ',1)[1] if False else DECO[d]}", 20)
for ci, e in enumerate("ABC"): label(dr, (ci * c + 10, top - 2 - 0), "", 1)
save(W, "board-3d-all.jpg")
# 열 제목은 칸 안에 포함: 이름 앞에 귀 이름
W = Image.new("RGB", (c * 3, top + c * 3 + 8), BG); dr = ImageDraw.Draw(W)
label(dr, (12, 8), "몽망이 3D 시안 9판 (정면)", 22)
for ci, e in enumerate("ABC"): label(dr, (ci * c + 12, 34), EARS[e], 19)
for ci, e in enumerate("ABC"):
    for ri, d in enumerate((1, 2, 3)):
        W.paste(load(f"{R}/{e}{d}_front.png", c), (ci * c, top + ri * c))
        label(dr, (ci * c + 10, top + ri * c + 4), f"{e}{d} {DECO[d]}", 18)
save(W, "board-3d-all.jpg")
# 2) 대표 3판: 정면+3/4+64px
cs = 330; W = Image.new("RGB", (cs * 2 + 200, 40 + cs * 3), BG); dr = ImageDraw.Draw(W)
label(dr, (12, 8), "대표 3판 (③ 둘 다 없음): 정면 · 3/4 · 64px(실제 크기)", 20)
for ri, e in enumerate("ABC"):
    y = 40 + ri * cs
    W.paste(load(f"{R}/{e}3_front.png", cs), (0, y)); W.paste(load(f"{R}/{e}3_q34.png", cs), (cs, y))
    W.paste(Image.open(f"{R}/{e}3_64.png"), (cs * 2 + 60, y + cs // 2 - 32))
    label(dr, (8, y + 4), EARS[e], 18); label(dr, (cs * 2 + 44, y + cs // 2 + 40), "64px", 16)
save(W, "board-3d-34.jpg")
# 3) 지금 캐릭터와 나란히
cs = 300; W = Image.new("RGB", (cs * 4, 40 + cs + 36), BG); dr = ImageDraw.Draw(W)
label(dr, (12, 8), "지금 캐릭터(2D 정본) vs 3D 대표 3판", 20)
ref = Image.open(REF).convert("RGB"); r = cs / max(ref.size); ref = ref.resize((int(ref.width * r), int(ref.height * r)), Image.LANCZOS)
W.paste(ref, (0, 40 + (cs - ref.height) // 2)); label(dr, (10, 40 + cs + 4), "지금 (2D 정본)", 18)
for i, e in enumerate("ABC"):
    W.paste(load(f"{R}/{e}3_front.png", cs), ((i + 1) * cs, 40)); label(dr, ((i + 1) * cs + 10, 40 + cs + 4), EARS[e], 18)
save(W, "board-3d-vs-current.jpg")
# 4) 오너 선택용: 정본 + A2·B2·C2(감만) 한 줄, 각 64px 축소판
cs = 300; W = Image.new("RGB", (cs * 4, 40 + cs + 110), BG); dr = ImageDraw.Draw(W)
label(dr, (12, 8), "고르기: 정본 · A · B · C (감만 있는 판)   아래는 64px 실제 크기", 20)
W.paste(ref, (0, 40 + (cs - ref.height) // 2)); label(dr, (10, 40 + cs + 4), "지금 (2D 정본)", 18)
W.paste(ref.resize((64, int(64 * ref.height / ref.width)), Image.LANCZOS), (10, 40 + cs + 34))
for i, e in enumerate("ABC"):
    W.paste(load(f"{R}/{e}2_front.png", cs), ((i + 1) * cs, 40)); label(dr, ((i + 1) * cs + 10, 40 + cs + 4), f"{e}2 " + EARS[e].split(' ', 1)[1], 18)
    W.paste(Image.open(f"{R}/{e}2_64.png"), ((i + 1) * cs + 10, 40 + cs + 34))
save(W, "board-3d-pick.jpg")
