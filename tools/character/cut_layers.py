"""캐릭터 정본 v2 레이어 래스터(12-03 PM 결정 — 정본 기반 레이어 래스터).

정본 그림(docs/design/character/owner-front-2026-12-03.png, 512x438)에서 레이어를 잘라 앱 에셋으로 만든다.
생성 모델 판(긴 변 >= 1024 깨끗한 판)이 승인되면 같은 스크립트에 그 판을 --src로 넣어 다시 뽑는다.

  python3 tools/character/cut_layers.py [--src <정본 png>] [--out apps/mobile/assets/character]

산출:
  body.webp      몸 + 두 가닥, 검정 + 알파(눈 구멍 · 감 · 기호 · 고임 없음). 앱이 색을 입힌다(낮 먹 · 밤 몸 · 애도 엷은 먹)
  body.tex.webp  몸 안 먹 농담(흰색 + 알파) — 앱이 srcATop으로 엷게 얹는다(수채 결)
  kaki.webp      감 한 알(컬러 RGBA). 밤 · 애도 색은 앱이 색 행렬로
  layout.json    래스터 안 몸 기준(몸 폭 px · 몸 가운데 x · 정수리 y · 바닥 y)과 감 상자 — core CHAR2_RASTER와 시험이 대조
"""
import argparse
import json
import os

import numpy as np
from PIL import Image, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument('--src', default='docs/design/character/owner-front-2026-12-03.png')
ap.add_argument('--out', default='apps/mobile/assets/character')
ap.add_argument('--scale', type=float, default=2.5)
a = ap.parse_args()

im = Image.open(a.src).convert('RGB')
rgb = np.asarray(im).astype(np.float32)
H, W, _ = rgb.shape
L = rgb.mean(axis=2)
paper = np.median(np.concatenate([rgb[:20].reshape(-1, 3), rgb[-20:].reshape(-1, 3)]), axis=0)
paperL = float(paper.mean())
INK = 18.0

# ── 정본 실측 자리(512x438 기준) ──
EYES = [(195.5, 262.0), (326.0, 262.0)]
EYE_R = 21.5
KAKI_BOX = (200, 55, 330, 138)  # x0, y0, x1, y1
MARK_BOX = (60, 55, 160, 140)  # 왼쪽 위 반가움 두 획(M1 — 앱이 따로 그림)
BODY_CX = 262.0

# ── 몸 알파: 종이에서 먹까지 ──
alpha = np.clip((paperL - L) / (paperL - INK), 0, 1)
chroma = rgb.max(axis=2) - rgb.min(axis=2)
# 고임(연회색 · 알파 0.1~0.2)은 걷고 번진 가장자리는 남긴다
alpha = np.clip((alpha - 0.22) / (0.62 - 0.22), 0, 1)
alpha = alpha * alpha * (3 - 2 * alpha)
# 감 · 기호 걷기
x0, y0, x1, y1 = KAKI_BOX
alpha[y0:y1, x0:x1] = 0
mx0, my0, mx1, my1 = MARK_BOX
alpha[my0:my1, mx0:mx1] = 0
alpha[chroma > 45] = 0

# 감 아래 가려진 정수리를 둥글게 이어 그린다: 상자 양옆의 윗선으로 2차 곡선을 맞춰 채움
def top_edge(x):
    col = alpha[:, x]
    ys = np.where(col > 0.5)[0]
    return ys[0] if len(ys) else None

xs, ys = [], []
for x in list(range(x0 - 45, x0 - 2)) + list(range(x1 + 2, x1 + 30)):
    t = top_edge(x)
    if t is not None and t < 200:
        xs.append(x)
        ys.append(t)
# 포물선: 꼭짓점 = 몸 가운데 · 상자 옆 가장 높은 윗선보다 1px 위, 양 끝은 상자 옆 윗선 평균에 닿게
xc = BODY_CX
yc = min(ys) - 4
ends = [(x, y) for x, y in zip(xs, ys) if x in (x0 - 3, x1 + 2)]
ka_ = np.mean([(y - yc) / max((x - xc) ** 2, 1) for x, y in ends]) if ends else 0.002
for x in range(x0 - 2, x1 + 2):
    ty = int(round(yc + ka_ * (x - xc) ** 2))
    col = alpha[:, x]
    below = np.where(col[ty:] > 0.5)[0]
    yb = ty + (below[0] if len(below) else 0)
    alpha[ty:yb + 1, x] = 1.0
    # 가장자리 1px 부드럽게
    if ty - 1 >= 0:
        alpha[ty - 1, x] = max(alpha[ty - 1, x], 0.5)

# 눈 구멍 메우기(눈은 앱이 뺀다)
yy, xx = np.mgrid[0:H, 0:W]
for ex, ey in EYES:
    alpha[(xx - ex) ** 2 + (yy - ey) ** 2 <= EYE_R ** 2] = 1.0

# 몸에 붙은 덩어리만(떨어진 얼룩 걷기): 몸 가운데에서 채우기
from collections import deque

keep = np.zeros_like(alpha, dtype=bool)
q = deque([(300, int(BODY_CX))])
keep[300, int(BODY_CX)] = True
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < H and 0 <= nx < W and not keep[ny, nx] and alpha[ny, nx] > 0.02:
            keep[ny, nx] = True
            q.append((ny, nx))
alpha[~keep] = 0

# 질감: 몸 안 먹 농담(밝은 곳일수록 흰 알파). 눈 자리는 0
inside = alpha > 0.95
lo, hi = np.percentile(L[inside], 10), np.percentile(L[inside], 95)
tex = np.clip((L - lo) / max(hi - lo, 1), 0, 1) * inside
# 감 아래 이어 그린 정수리(원본 색은 감): 바로 아래 줄들의 농담을 위로 비춰 채운다
for x in range(x0 - 2, x1 + 2):
    src = tex[y1 + 4:y1 + 40, x]
    tex[y0:y1 + 4, x] = np.resize(src[::-1], y1 + 4 - y0) * inside[y0:y1 + 4, x]
for ex, ey in EYES:
    tex[(xx - ex) ** 2 + (yy - ey) ** 2 <= (EYE_R + 3) ** 2] = 0

# ── 자르기 · 키우기 ──
ys_, xs_ = np.where(alpha > 0.01)
pad = 6
bx0, by0, bx1, by1 = xs_.min() - pad, ys_.min() - pad, xs_.max() + pad + 1, ys_.max() + pad + 1
s = a.scale


def save_gray(arr, path, white):
    crop = arr[by0:by1, bx0:bx1]
    img = Image.fromarray((crop * 255).astype(np.uint8), 'L')
    img = img.resize((round(crop.shape[1] * s), round(crop.shape[0] * s)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
    col = Image.new('RGB', img.size, (255, 255, 255) if white else (0, 0, 0))
    out = col.copy()
    out.putalpha(img)
    out.save(path, 'WEBP', quality=88, method=6)
    return img.size


os.makedirs(a.out, exist_ok=True)
size = save_gray(alpha, os.path.join(a.out, 'body.webp'), False)
save_gray(tex * 0.6, os.path.join(a.out, 'body.tex.webp'), True)

# 몸 기준(가닥 제외): 왼쪽 가장자리 · 좌우 대칭 가정으로 폭, 정수리 = 가운데 열 윗선(감 아래 이어 그린 선), 바닥 = 가운데 열 아랫선
left = min(np.where(alpha[y] > 0.5)[0][0] for y in range(200, 330) if (alpha[y] > 0.5).any())
body_w = 2 * (BODY_CX - left)
colc = alpha[:, int(BODY_CX)]
# 정수리 = 감 상자 옆 가장 높은 윗선(감 아래 이어 그린 돔은 감에 가려 4px 더 솟음 — 기준에 넣지 않음)
top = int(min(ys))
bottom = int(np.where(colc > 0.5)[0][-1])

# ── 감 ──
kx0, ky0, kx1, ky1 = KAKI_BOX
kr = rgb[ky0:ky1, kx0:kx1]
kd = np.abs(kr - paper).max(axis=2)
kch = kr.max(axis=2) - kr.min(axis=2)
ka = np.clip(np.maximum((kd - 14) / 50.0, (kch - 25) / 40.0), 0, 1)
ka[(kch < 30) & (kr.mean(axis=2) < 140)] = 0  # 몸 먹(검정) · 종이 틈 그늘이 상자에 들어온 곳
# 열매 바닥 아래(주홍이 끝나는 줄 아래)는 걷는다 — 몸 윗선이 따라 들어오지 않게
orange_rows = np.where(((kr[..., 0] - kr[..., 2]) > 80).sum(axis=1) > 8)[0]
ka[orange_rows.max() + 2:] = 0
# 감 안쪽 구멍(꼭지 가운데 엷은 곳) 메우기: 바깥에서 채워 닿지 않는 곳 = 안
from collections import deque as _dq
solid = ka > 0.3
outside = np.zeros_like(solid)
kh, kw = solid.shape
qq = _dq([(0, 0), (0, kw - 1)])
for p0 in qq:
    outside[p0] = True
while qq:
    y, x = qq.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < kh and 0 <= nx < kw and not outside[ny, nx] and not solid[ny, nx]:
            outside[ny, nx] = True
            qq.append((ny, nx))
ka[~outside & ~solid] = 1.0
# 가장 큰 덩어리만 남기고(몸 윗선 부스러기 걷기), 줄마다 좌우 끝 사이를 메운다(꼭지 가운데 엷은 곳)
lab = np.zeros(solid.shape, int)
sizes = []
cur = 0
solid = ka > 0.3
for sy in range(kh):
    for sx in range(kw):
        if solid[sy, sx] and lab[sy, sx] == 0:
            cur += 1
            n = 0
            st = [(sy, sx)]
            lab[sy, sx] = cur
            while st:
                y, x = st.pop()
                n += 1
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < kh and 0 <= nx < kw and solid[ny, nx] and lab[ny, nx] == 0:
                        lab[ny, nx] = cur
                        st.append((ny, nx))
            sizes.append(n)
big = 1 + int(np.argmax(sizes))
near = np.zeros_like(solid)
for sy in range(kh):
    row = np.where(lab[sy] == big)[0]
    if len(row):
        near[sy, row.min():row.max() + 1] = True
ka = np.where(near, np.maximum(ka, 0.0), 0.0)
ka[near & (ka < 0.85)] = np.maximum(ka[near & (ka < 0.85)], 0.85)
kys, kxs = np.where(ka > 0.05)
kb = (kxs.min(), kys.min(), kxs.max() + 1, kys.max() + 1)
ks = 4.0
kimg = Image.fromarray(np.clip(kr, 0, 255).astype(np.uint8), 'RGB').crop(kb)
kalpha = Image.fromarray((ka * 255).astype(np.uint8), 'L').crop(kb)
kimg = kimg.resize((round(kimg.width * ks), round(kimg.height * ks)), Image.LANCZOS)
kalpha = kalpha.resize(kimg.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
kimg.putalpha(kalpha)
kimg.save(os.path.join(a.out, 'kaki.webp'), 'WEBP', quality=88, method=6)

layout = {
    'src': os.path.basename(a.src),
    'body': {
        'size': list(size),
        'scale': s,
        # 래스터 px(키운 뒤) 기준
        'bodyW': round(body_w * s, 2),
        'cx': round((BODY_CX - bx0) * s, 2),
        'top': round((top - by0) * s, 2),
        'bottom': round((bottom - by0) * s, 2),
    },
    'kaki': {
        'size': [kimg.width, kimg.height],
        # 원본 px 폭 · 정본 몸 폭 대비
        'wOfBody': round((kb[2] - kb[0]) / body_w, 4),
        'hOfBody': round((kb[3] - kb[1]) / body_w, 4),
    },
    'aspect': round(body_w / (bottom - top), 4),
    # 정본 눈(원본 px) → 몸 기준 비율: 간격 / 몸 폭, 바닥에서 높이 / 몸 높이
    'eyes': {'spacing': round((EYES[1][0] - EYES[0][0]) / body_w, 4), 'heightFrac': round((bottom - EYES[0][1]) / (bottom - top), 4)},
}
with open(os.path.join(a.out, 'layout.json'), 'w') as f:
    json.dump(layout, f, indent=1)
print(json.dumps(layout))
