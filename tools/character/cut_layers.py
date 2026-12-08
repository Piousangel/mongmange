"""캐릭터 정본 v2 레이어 래스터(12-03 PM 결정 — 정본 기반 레이어 래스터).

원료 = 정면 판(v9-front-clean.png 2048px, 오너 승인 생성 12-03 · 없으면 오너 정본 그림). 자리는 자동으로 찾는다:
몸 = 가장 큰 먹 덩어리, 감 = 채도 높은 덩어리, 눈 = 몸 안에 갇힌 밝은 구멍 둘, 고임 = 몸 아래 연회색.

  python3 tools/character/cut_layers.py --src <정면 판 png> [--out apps/mobile/assets/character] [--long 1200]

산출:
  body.webp      몸 + 두 가닥, 검정 + 알파(눈 구멍 · 감 · 고임 없음). 앱이 색을 입힌다(낮 먹 · 밤 몸 · 애도 엷은 먹)
  body.tex.webp  몸 안 먹 농담(흰색 + 알파) — 앱이 srcATop으로 엷게 얹는다(수채 결)
  kaki.webp      감 한 알(컬러 RGBA). 밤 · 애도 색은 앱이 색 행렬로
  layout.json    래스터 안 몸 기준(몸 폭 · 가운데 · 정수리 · 바닥) · 감 상자 · 눈 · 고임 실측 — core CHAR2_RASTER와 시험이 대조
"""
import argparse
import json
import os

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ap = argparse.ArgumentParser()
ap.add_argument('--src', default='docs/design/character/owner-front-2026-12-03.png')
ap.add_argument('--out', default='apps/mobile/assets/character')
ap.add_argument('--long', type=int, default=1200, help='몸 래스터 긴 변(px)')
a = ap.parse_args()

im = Image.open(a.src).convert('RGB')
rgb = np.asarray(im).astype(np.float32)
H, W, _ = rgb.shape
L = rgb.mean(axis=2)
border = np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3), rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)])
paper = np.median(border, axis=0)
paperL = float(paper.mean())
INK = float(np.percentile(L, 1))
chroma = rgb.max(axis=2) - rgb.min(axis=2)
dark0 = np.clip((paperL - L) / (paperL - INK), 0, 1)


def largest(mask):
    lab, n = ndi.label(mask)
    if n == 0:
        return mask
    sizes = ndi.sum(mask, lab, range(1, n + 1))
    return lab == (1 + int(np.argmax(sizes)))


# ── 감: 채도 높은 가장 큰 덩어리(주홍 + 초록 꼭지) ──
kaki_m = largest(ndi.binary_closing(chroma > 45, iterations=3))
# 꼭지 잎의 밝은 초록(채도 낮음)도 감: 감 덩어리 근처에서 종이와 다르고(초록 > 빨강) 먹이 아닌 곳을 붙인다
leafish = (np.abs(rgb - paper).max(axis=2) > 24) & (rgb[..., 1] >= rgb[..., 0] - 6) & (L > 70)
# 영역 키우기를 여러 번(뒤쪽 잎은 엷은 회녹색이라 감 덩어리에서 떨어져 보임 — 맨 위 잎 끝 잘림 수정)
for _ in range(4):
    grow = ndi.binary_dilation(kaki_m, iterations=max(6, W // 60))
    kaki_m = largest(ndi.binary_closing(kaki_m | (leafish & grow), iterations=3))
kaki_m = ndi.binary_fill_holes(kaki_m)
kys, kxs = np.where(kaki_m)
kx0, ky0, kx1, ky1 = kxs.min(), kys.min(), kxs.max() + 1, kys.max() + 1
pad = max(3, W // 150)

# ── 몸 알파(고임 걷기: 문턱 램프) ──
alpha = np.clip((dark0 - 0.22) / (0.62 - 0.22), 0, 1)
alpha = alpha * alpha * (3 - 2 * alpha)
alpha[ndi.binary_dilation(kaki_m, iterations=max(2, W // 400))] = 0
alpha[chroma > 45] = 0
body_m = largest(alpha > 0.5)
alpha[~ndi.binary_dilation(body_m, iterations=pad)] = 0

# ── 눈: 몸 안에 갇힌 밝은 구멍 중 큰 둘 → 메움 ──
solid = alpha > 0.5
holes = ndi.binary_fill_holes(solid) & ~solid
hl, hn = ndi.label(holes)
eyes = []
if hn >= 2:
    hs = ndi.sum(holes, hl, range(1, hn + 1))
    for i in list(np.argsort(hs)[::-1][:2] + 1):
        ys_, xs_ = np.where(hl == i)
        eyes.append((float(xs_.mean()), float(ys_.mean()), float(np.sqrt(len(xs_) / np.pi))))
        alpha[ndi.binary_dilation(hl == i, iterations=max(2, W // 300))] = 1.0
eyes.sort()

# ── 몸 기준: 아래쪽(가닥 없는) 줄의 좌우 끝으로 폭 · 가운데, 바닥 = 가장 아래 줄 ──
solid = alpha > 0.5
rows = np.where(solid.any(axis=1))[0]
top_any, bottom = int(rows.min()), int(rows.max())
lo_rows = range(int(top_any + 0.55 * (bottom - top_any)), int(bottom - 0.05 * (bottom - top_any)))
left = min(np.where(solid[y])[0].min() for y in lo_rows)
right = max(np.where(solid[y])[0].max() for y in lo_rows)
body_w = float(right - left)
cx = (left + right) / 2.0


# ── 감 아래 가려진 정수리: 감 상자 양옆 윗선으로 포물선(꼭짓점 = 몸 가운데) ──
def top_edge(x):
    ys_ = np.where(alpha[:, x] > 0.5)[0]
    return int(ys_[0]) if len(ys_) else None


xs, ys = [], []
for x in list(range(kx0 - 8 * pad, kx0 - pad)) + list(range(kx1 + pad, kx1 + 8 * pad)):
    if 0 <= x < W:
        t = top_edge(x)
        if t is not None and t < bottom - 0.5 * (bottom - top_any):
            xs.append(x)
            ys.append(t)
crown = int(min(ys))
yc = crown - max(2, W // 400)
ends = [(x, y) for x, y in zip(xs, ys) if abs(x - (kx0 - pad)) <= 2 or abs(x - (kx1 + pad)) <= 2]
kk = float(np.mean([(y - yc) / max((x - cx) ** 2, 1) for x, y in ends])) if ends else 0.0
for x in range(kx0 - pad, kx1 + pad):
    ty = int(round(yc + kk * (x - cx) ** 2))
    below = np.where(alpha[ty:, x] > 0.5)[0]
    yb = ty + (int(below[0]) if len(below) else 0)
    alpha[ty:yb + 1, x] = 1.0

# ── 질감: 몸 안 먹 농담 ──
inside = alpha > 0.95
lo, hi = np.percentile(L[inside], 10), np.percentile(L[inside], 95)
tex = np.clip((L - lo) / max(hi - lo, 1), 0, 1) * inside
n_fill = ky1 + 4 * pad - ky0
for x in range(kx0 - pad, kx1 + pad):
    src = tex[ky1 + 4 * pad:ky1 + 30 * pad, x]
    if len(src):
        tex[ky0:ky1 + 4 * pad, x] = np.resize(src[::-1], n_fill) * inside[ky0:ky1 + 4 * pad, x]
yy, xx = np.ogrid[0:H, 0:W]
for ex, ey, er in eyes:
    tex[(xx - ex) ** 2 + (yy - ey) ** 2 <= (er * 1.15) ** 2] = 0

# ── 고임 실측: 몸 밖 · 몸 아래쪽 연회색 ──
pool = (dark0 > 0.04) & (dark0 < 0.35) & (chroma < 30) & ~ndi.binary_dilation(alpha > 0.05, iterations=pad)
pool[: int(top_any + 0.5 * (bottom - top_any))] = False
pool = largest(pool)
pys, pxs = np.where(pool)
ring = {
    'width': round(float(pxs.max() - pxs.min()) / body_w, 4),
    'height': round(float(pys.max() - pys.min()) / body_w, 4),
    # 고임 가운데 높이(바닥선 기준, + = 아래) · 농도(몸 먹 대비, 고임 픽셀 중앙값)
    'dy': round(float((pys.min() + pys.max()) / 2 - bottom) / body_w, 4),
    'alpha': round(float(np.median(dark0[pool])), 4),
}

# ── 자르기 · 줄이기 ──
ys_, xs_ = np.where(alpha > 0.01)
m = 2 * pad
bx0, by0, bx1, by1 = max(0, xs_.min() - m), max(0, ys_.min() - m), min(W, xs_.max() + m + 1), min(H, ys_.max() + m + 1)
s = a.long / max(bx1 - bx0, by1 - by0)


def save_gray(arr, path, white, k=1.0, q=86):
    crop = arr[by0:by1, bx0:bx1]
    img = Image.fromarray((np.clip(crop, 0, 1) * 255).astype(np.uint8))
    img = img.resize((round(crop.shape[1] * s * k), round(crop.shape[0] * s * k)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.5))
    out = Image.new('RGB', img.size, (255, 255, 255) if white else (0, 0, 0))
    out.putalpha(img)
    out.save(path, 'WEBP', quality=q, method=6)
    return img.size


os.makedirs(a.out, exist_ok=True)
size = save_gray(alpha, os.path.join(a.out, 'body.webp'), False)
# 질감은 부드러운 농담이라 반 해상도(앱이 몸 상자에 늘여 그림 — 번들 예산)
save_gray(tex * 0.6, os.path.join(a.out, 'body.tex.webp'), True, k=0.5, q=78)

# ── 감 래스터(긴 변 520px 안팎) ──
ka = np.clip((np.abs(rgb - paper).max(axis=2) - 14) / 50.0, 0, 1)
# 꼭지 잎 끝(엷은 초록 · 붓 번짐)이 감 덩어리 밖으로 조금 나간다 — 여백 3배로(맨 위 잎 끝 잘림 수정)
kp = 3 * pad
kfull = ndi.binary_dilation(kaki_m, iterations=kp)
ka = np.where(kfull, np.maximum(ka, kaki_m * 1.0), 0)
ka[(chroma < 40) & (L < 190) & ~kaki_m] = 0  # 몸 윗선 · 종이 틈 그늘(감 밖 무채색) 걷기
box = (max(0, kx0 - kp), max(0, ky0 - kp), min(W, kx1 + kp), min(H, ky1 + kp))
kimg = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).crop(box)
kal = Image.fromarray((ka * 255).astype(np.uint8)).crop(box)
ks = 520 / kimg.width
kimg = kimg.resize((round(kimg.width * ks), round(kimg.height * ks)), Image.LANCZOS)
kal = kal.resize(kimg.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
kimg.putalpha(kal)
kimg.save(os.path.join(a.out, 'kaki.webp'), 'WEBP', quality=86, method=6)

layout = {
    'src': os.path.basename(a.src),
    'body': {
        'size': list(size),
        'bodyW': round(body_w * s, 2),
        'cx': round((cx - bx0) * s, 2),
        'top': round((crown - by0) * s, 2),
        'bottom': round((bottom - by0) * s, 2),
    },
    'kaki': {
        'size': [kimg.width, kimg.height],
        'wOfBody': round((box[2] - box[0]) / body_w, 4),
        'hOfBody': round((box[3] - box[1]) / body_w, 4),
        # 감 가로 가운데 − 몸 가운데(몸 폭 대비), 감 상자 바닥 − 정수리(+ = 내려앉음)
        'dx': round(((kx0 + kx1) / 2 - cx) / body_w, 4),
        'sink': round((box[3] - crown) / body_w, 4),
        # 감 래스터 위쪽 투명 줄 수(잎 끝이 잘리지 않았나 — 시험)
        'topMargin': int(np.argmax((np.asarray(kimg)[..., 3] > 8).any(axis=1))),
    },
    'aspect': round(body_w / (bottom - crown), 4),
    'eyes': {
        'spacing': round((eyes[1][0] - eyes[0][0]) / body_w, 4),
        'heightFrac': round((bottom - (eyes[0][1] + eyes[1][1]) / 2) / (bottom - crown), 4),
        'diameter': round((eyes[0][2] + eyes[1][2]) / body_w, 4),
    },
    'ring': ring,
}
with open(os.path.join(a.out, 'layout.json'), 'w') as f:
    json.dump(layout, f, indent=1)
print(json.dumps(layout))
# 정수리 농담 보정(12-03 손질)을 다시 입힌다 — 빠뜨리면 감 자리에 어두운 네모 띠가 돌아온다(layout.json이 필요해 맨 끝)
import subprocess, sys  # noqa: E402
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fix_tex_crown.py'), a.out], check=True)
