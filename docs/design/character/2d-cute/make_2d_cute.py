#!/usr/bin/env python3
"""몽망이 2D 'a2d-2' 바탕 위에 고양이다운 귀여움을 더한 c1~c7.
생성 모델·유료 도구 없이 PIL + numpy + scipy 합성만 쓴다. 비용 0원.
make_2d_ears.py(../2d-ears)의 몸·귀·감 합성을 불러와서 그 위에 쌓는다.

  c1 귀만(1.2배·넓게·바깥 기울임·안쪽 담채)   c2 c1+작은 ω 입
  c3 c1+수염        c4 c1+볼 홍조       c5 c1+눈(1.15배·아래/바깥·반짝임)
  c6 전부           c7 c6에서 반가움 두 획 뺌

실행: python3 make_2d_cute.py
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '2d-ears'))
import make_2d_ears as M

H, Wd = M.H, M.Wd
yy, xx = M.yy, M.xx

# ---- 조정값 ----
EAR_SCALE = 1.2
EAR_H = 0.25 * EAR_SCALE
EAR_TIP_X = 128
EAR_OUT_X = 150
EAR_IN_X = 30
EAR_LEAN = -16           # 음수 = 귀 끝이 바깥으로
EAR_ROUND = 0.06 * M.BODY_W
EAR_INNER_RGB = np.array([232., 150., 126.])   # 담채 분홍·주홍
EAR_INNER_A = 0.5
EYE_SCALE = 1.15
EYE_DOWN, EYE_OUT = 7, 6
BLUSH_A = 0.34
WHISKER_A = 0.8

# 눈(정본 위치)
EYES = [(195.6, 262.3), (325.9, 262.9)]
EYE_R = 19.5
EYE_COL = None   # 아래에서 측정


def seeded(seed):
    return np.random.default_rng(seed)


def smooth(rng, sig, shape):
    n = ndi.gaussian_filter(rng.standard_normal(shape), sig)
    return n / n.std()


# ---------------- 바탕(a2d-2 구성, 귀만 키움) ----------------
def base(strokes):
    M.EAR_H = EAR_H
    M.EAR_OUT_X, M.EAR_IN_X, M.EAR_TIP_X = EAR_OUT_X, EAR_IN_X, EAR_TIP_X
    M.EAR_BULGE_OUT, M.EAR_BULGE_IN = 0, 0
    M.EAR_LEAN = EAR_LEAN
    M.EAR_ROUND = EAR_ROUND
    M.STROKE_SHIFT = (-34, 14)
    M.rng = seeded(7)
    return M.full(ears=True, keep_strokes=strokes, keep_kaki=True)


def ear_masks():
    """귀 안쪽 담채 영역(1x 전체 좌표, 0~1)."""
    out = np.zeros((H, Wd))
    body_ss = M.raster_poly([M.body_poly()])
    bsd = M.sdf_down(body_ss)               # 안쪽 +
    for side in (-1, 1):
        m, _ = M.ear_poly(side)
        sd = M.sdf_down(m)
        # 귀 안쪽: 가장자리에서 9px 들어간 곳부터, 머리 안쪽으로는 번져 사라짐
        a = np.clip((sd - 8) / 12, 0, 1)
        # 귀 끝에 가까울수록, 안쪽 변(중앙 쪽)에서 멀수록 진하게 하되 몸 속은 사라지게
        a *= np.clip(1.0 - (bsd + 4) / 18, 0, 1)
        out[M.Y0:M.Y1] = np.maximum(out[M.Y0:M.Y1], a)
    return out


def wash(img, mask, rgb, alpha, rng, sig=3.5):
    """먹 위에 얹은 물감처럼: 가장자리 번짐 + 얼룩."""
    n = smooth(rng, 2.5, mask.shape) * 0.18 + smooth(rng, 9, mask.shape) * 0.12
    a = np.clip(ndi.gaussian_filter(mask, sig) + n * np.clip(mask * 3, 0, 1) * 0.6
                + n * ndi.gaussian_filter(mask, 6) * 0.3, 0, 1) * alpha
    # 물감이 뭉친 느낌: 가장자리에서 살짝 진하게
    edge = np.clip(ndi.gaussian_filter(mask, 2) - ndi.gaussian_filter(mask, 8), 0, 1)
    a = np.clip(a * (1 + 0.5 * edge), 0, 1)
    col = rgb[None, None, :] * (1 + 0.06 * smooth(rng, 4, mask.shape)[..., None])
    return img * (1 - a[..., None]) + col * a[..., None]


# ---------------- 붓선 ----------------
def bez(p0, p1, p2, n=80):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2 = map(np.array, (p0, p1, p2))
    return (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t ** 2 * p2


def stroke_mask(pts, w0, w1, rng, taper=True, SS=4):
    """가는 붓선 알파(0~1). 굵기 w0->w1, 가장자리 거칠게, 마른 붓 농담."""
    im = Image.new('L', (Wd * SS, H * SS), 0)
    d = ImageDraw.Draw(im)
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        t = i / (n - 1)
        w = w0 + (w1 - w0) * t
        if taper:
            w *= 0.55 + 0.45 * np.sin(np.pi * min(max(t * 0.9 + 0.05, 0), 1)) ** 0.5
        r = max(w / 2, 0.4) * SS
        d.ellipse([x * SS - r, y * SS - r, x * SS + r, y * SS + r], fill=255)
    a = np.array(im.resize((Wd, H), Image.BOX)).astype(float) / 255
    # 거친 가장자리 + 농담
    n1 = smooth(rng, 1.2, a.shape)
    a2 = np.clip(a + n1 * 0.22 * (a > 0.02) * (a < 0.98) + (n1 * 0.12) * (a > 0.5), 0, 1)
    dens = 0.82 + 0.18 * smooth(rng, 3.0, a.shape)
    return np.clip(a2 * dens, 0, 1)


def inside_ink(img):
    """먹 몸 안쪽 정도(0~1): 어두울수록 1."""
    l = img.mean(2)
    return ndi.gaussian_filter(np.clip((150 - l) / 70, 0, 1), 1.2)


def put_line(img, masks_pts, rng, in_rgb, out_rgb, a_in, a_out, ink_in):
    for a in masks_pts:
        col = in_rgb[None, None, :] * ink_in[..., None] + out_rgb[None, None, :] * (1 - ink_in[..., None])
        al = (a * (a_in * ink_in + a_out * (1 - ink_in)))[..., None]
        img = img * (1 - al) + col * al
    return img


# ---------------- 요소 ----------------
def eye_geom(big):
    s = EYE_SCALE if big else 1.0
    out = []
    for i, (cx, cy) in enumerate(EYES):
        side = -1 if i == 0 else 1
        if big:
            cx += side * EYE_OUT
            cy += EYE_DOWN
        out.append((cx, cy, EYE_R * s))
    return out


def erase_eyes(img):
    holes = np.zeros((H, Wd), bool)
    for cx, cy in EYES:
        holes |= ((xx - cx) ** 2 + (yy - cy) ** 2) < (EYE_R + 4.0) ** 2
    known = (~holes) & (M.ink > 0.6)
    w = known.astype(float)
    fill = np.stack([ndi.gaussian_filter(img[..., c] * w, 7) for c in range(3)], -1) / \
        np.maximum(ndi.gaussian_filter(w, 7), 1e-3)[..., None]
    rng = seeded(11)
    fill = fill + smooth(rng, 1.0, w.shape)[..., None] * 2.2
    a = ndi.gaussian_filter(holes.astype(float), 1.0)[..., None]
    return img * (1 - a) + fill * a


def draw_eyes(img, big, sparkle, rng):
    eye_col = np.median(M.orig[(((xx - EYES[0][0]) ** 2 + (yy - EYES[0][1]) ** 2) < 10 ** 2)], axis=0)
    if big:
        img = erase_eyes(img)
    for (cx, cy, r) in (eye_geom(big) if big else []):
        ang = np.arctan2(yy - cy, xx - cx)
        # 가장자리가 살짝 울퉁불퉁한 원
        wob = 1 + 0.025 * np.sin(3 * ang + cx) + 0.018 * np.sin(5 * ang + cy)
        dist = np.hypot(xx - cx, yy - cy) / wob
        n = smooth(rng, 1.5, dist.shape) * 0.5
        a = np.clip(r - dist + n + 0.5, 0, 1)
        a = ndi.gaussian_filter(a, 0.6)[..., None]
        shade = eye_col[None, None, :] + smooth(rng, 2.0, dist.shape)[..., None] * 1.5
        img = img * (1 - a) + shade * a
        if sparkle:
            # 흰 눈 안의 작은 엷은 먹 점: 오른쪽 위
            sx, sy = cx + r * 0.38, cy - r * 0.34
            dd = np.hypot(xx - sx, yy - sy)
            sa = np.clip(r * 0.2 - dd + 0.5 + smooth(rng, 1.2, dd.shape) * 0.25, 0, 1)
            sa = ndi.gaussian_filter(sa, 0.5)[..., None] * 0.5
            img = img * (1 - sa) + np.array([92., 84., 76.]) * sa
    return img


def draw_mouth(img, big_eyes, rng):
    cx = (EYES[0][0] + EYES[1][0]) / 2
    ey = EYES[0][1] + (EYE_DOWN if big_eyes else 0)
    er = EYE_R * (EYE_SCALE if big_eyes else 1)
    y0 = ey + er * 0.45 + 2        # 눈 지름 가운데보다 조금 아래
    hw = 15.0                      # ω 한쪽 폭
    # ω = 두 개의 아래로 볼록한 호가 가운데에서 만나는 모양
    left = bez((cx - hw, y0 - 3), (cx - hw * 0.5, y0 + 13), (cx, y0 + 1))
    right = bez((cx, y0 + 1), (cx + hw * 0.5, y0 + 13), (cx + hw, y0 - 3))
    nub = bez((cx, y0 - 8), (cx, y0 - 4), (cx, y0 + 1), 20)   # 코에서 내려오는 짧은 획
    w = 2 * EYE_R * (EYE_SCALE if big_eyes else 1) / 8
    ms = [stroke_mask(left, w, w * 0.9, rng), stroke_mask(right, w, w * 0.9, rng),
          stroke_mask(nub, w * 0.8, w * 0.7, rng, taper=False)]
    al = np.maximum.reduce(ms)[..., None] * 0.85
    col = np.array([226., 222., 210.])   # 호분 느낌 회백색
    return img * (1 - al) + col * al


def draw_whiskers(img, rng):
    ink_in = inside_ink(img)
    for side in (-1, 1):
        ys = 266
        r = np.where(img[ys].mean(1) < 110)[0]
        ex = r.min() if side < 0 else r.max()    # 볼 가장자리
        for k, (dy0, dy1) in enumerate([(-9, -20), (4, 12)]):
            start = (ex - side * 26, ys + dy0 + (0 if k == 0 else 2))
            mid = (ex + side * 18, ys + dy0 + (dy1 - dy0) * 0.3 - 4 + 3 * k)
            end = (ex + side * 50, ys + dy1 + 2)
            pts = bez(start, mid, end, 90)
            a = stroke_mask(pts, 3.6, 2.0, rng)
            col_in, col_out = np.array([226., 222., 208.]), np.array([86., 80., 74.])
            al = (a * (WHISKER_A * 0.8 * ink_in + 0.62 * (1 - ink_in)))[..., None]
            col = col_in[None, None] * ink_in[..., None] + col_out[None, None] * (1 - ink_in[..., None])
            img = img * (1 - al) + col * al
    return img


def draw_blush(img, big_eyes, rng):
    m = np.zeros((H, Wd))
    for i, (cx, cy, r) in enumerate(eye_geom(big_eyes) if big_eyes else
                                    [(e[0], e[1], EYE_R) for e in EYES]):
        side = -1 if i == 0 else 1
        bx, by = cx + side * (r * 1.25), cy + r * 1.25
        ang = np.deg2rad(-14 * side)
        dx, dy = xx - bx, yy - by
        u = dx * np.cos(ang) + dy * np.sin(ang)
        v = -dx * np.sin(ang) + dy * np.cos(ang)
        m = np.maximum(m, np.clip(1.0 - np.sqrt((u / 27) ** 2 + (v / 15) ** 2), 0, 1) ** 0.7)
    return wash(img, np.clip(m * 1.4, 0, 1), np.array([232., 118., 88.]), BLUSH_A, rng, 3.0)


# ---------------- 판 조립 ----------------
def fix_kaki_dot(img):
    """감 오른쪽 아래의 1~2px 회색 점·잔선을 주변 먹 색으로 덮는다."""
    r_, g_, b_ = img[..., 0], img[..., 1], img[..., 2]
    win = (xx >= 320) & (xx <= 334) & (yy >= 113) & (yy <= 127)
    flag = win & (img.mean(2) > 128) & ((r_ - b_) < 34) & ~(g_ > r_ + 3)
    flag = ndi.binary_dilation(flag, iterations=1) & win
    known = (win | ndi.binary_dilation(win, iterations=6)) & ~ndi.binary_dilation(flag, iterations=1) & (xx > 327) | \
        (ndi.binary_dilation(win, iterations=6) & (yy > 124))
    known &= ~flag
    w = known.astype(float)
    fill = np.stack([ndi.gaussian_filter(img[..., c] * w, 3) for c in range(3)], -1) / \
        np.maximum(ndi.gaussian_filter(w, 3), 1e-3)[..., None]
    a = ndi.gaussian_filter(flag.astype(float), 0.6)[..., None]
    return img * (1 - a) + fill * a


def plate(strokes=True, mouth=False, whisk=False, blush=False, eyes=False):
    rng = seeded(21)
    img = fix_kaki_dot(base(strokes))
    img = wash(img, ear_masks(), EAR_INNER_RGB, EAR_INNER_A, rng, 3.0)
    if eyes:
        img = draw_eyes(img, True, True, rng)
    if blush:
        img = draw_blush(img, eyes, rng)
    if whisk:
        img = draw_whiskers(img, rng)
    if mouth:
        img = draw_mouth(img, eyes, rng)
    return img


def save(arr, name):
    im = Image.fromarray(np.clip(arr + 0.5, 0, 255).astype(np.uint8), 'RGB')
    im.save(os.path.join(HERE, name))
    M.thumb64(im, os.path.join(HERE, name.replace('.png', '-64.png')))
    return im


PLATES = [
    ('c1', '귀만 고양이답게', dict()),
    ('c2', '귀+ω 입', dict(mouth=True)),
    ('c3', '귀+수염', dict(whisk=True)),
    ('c4', '귀+볼 홍조', dict(blush=True)),
    ('c5', '귀+큰 눈', dict(eyes=True)),
    ('c6', '전부', dict(mouth=True, whisk=True, blush=True, eyes=True)),
    ('c7', '전부, 두 획 뺌', dict(strokes=False, mouth=True, whisk=True, blush=True, eyes=True)),
]


def board(ims):
    src = Image.open(M.SRC).convert('RGB')
    prev = Image.open(os.path.join(HERE, '..', '2d-ears', 'a2d-2.png')).convert('RGB')
    cells = [('정본', src), ('아침 a2d-2', prev)] + [(f'{k} {t}', im) for (k, t, _), im in zip(PLATES, ims)]
    cw = 300
    ch = int(cw * H / Wd)
    pad = 8
    font = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 14)
    cols = 4
    rows = [cells[0:2], cells[2:6], cells[6:9]]
    # 맨 위 줄: 정본·a2d-2 / 아래: c1~c7
    cell_h = ch + 20 + 64 + 10
    bw = pad + cols * (cw + pad)
    bh = pad + 3 * (cell_h + pad)
    B = Image.new('RGB', (bw, bh), (250, 247, 240))
    d = ImageDraw.Draw(B)
    for ri, row in enumerate(rows):
        for ci, (lb, im) in enumerate(row):
            x = pad + ci * (cw + pad)
            y = pad + ri * (cell_h + pad)
            d.text((x, y), lb, fill=(50, 50, 50), font=font)
            B.paste(im.convert('RGB').resize((cw, ch), Image.LANCZOS), (x, y + 20))
            sq = Image.new('RGB', (64, 64), (248, 241, 230))
            h = int(round(H * 64 / Wd))
            sq.paste(im.convert('RGB').resize((64, h), Image.LANCZOS), (0, (64 - h) // 2))
            B.paste(sq, (x, y + 20 + ch + 4))
            d.text((x + 72, y + 20 + ch + 30), '64px', fill=(120, 120, 120), font=font)
    p = os.path.join(HERE, 'board-cute.jpg')
    q = 96
    while True:
        B.save(p, quality=q, optimize=True)
        if os.path.getsize(p) <= 210 * 1024 or q <= 40:
            break
        q -= 3
    print('board', q, os.path.getsize(p), B.size)


if __name__ == '__main__':
    only = sys.argv[1:]
    ims = []
    for k, t, kw in PLATES:
        if only and k not in only:
            if not os.path.exists(os.path.join(HERE, k + '.png')):
                ims.append(Image.new('RGB', (Wd, H), (255, 255, 255)))
                continue
            ims.append(Image.open(os.path.join(HERE, k + '.png')).convert('RGB'))
            continue
        ims.append(save(plate(**kw), k + '.png'))
        print('saved', k)
    if not only or 'board' in only:
        board(ims)
