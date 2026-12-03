"""붓 꼬리 래스터(12-03 오너 승인 생성 v9 판에서 꼬리만 분리).

  python3 tools/character/cut_tails.py --dir <v9 폴더> [--out apps/mobile/assets/character] [--bodyw 984.38]

판 → 꼬리: front(v9-front-tail, 정면 붓끝) · t1(v9-t1-up) · t2(v9-t2-sway) · t3(v9-t3-curl, 감음).
몸 = 먹 덩어리를 굵게 열어(opening) 가는 붓대 · 붓털을 떼어 낸 가장 큰 덩어리. 꼬리 = 몸 밖 먹 · 붓대(대나무 마디) · 붓털 중
몸에 닿은 가장 큰 덩어리. 몸과 겹친 쪽(뿌리)은 몸 먹으로 조금 이어 붙여(앱은 꼬리를 몸 뒤에 그림) 잘린 끝이 보이지 않게 한다.
3/4 시점 판(t1 · t2)도 꼬리만 쓴다(몸은 정면 레이어 그대로).

산출: tail-<id>.webp(컬러 RGBA) + tails.json(래스터 크기 · 뿌리 px · 몸 폭 px(=1W) · 뿌리 자리(몸 가운데 · 바닥 기준, W))
"""
import argparse
import json
import os

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ap = argparse.ArgumentParser()
ap.add_argument('--dir', default='/Users/hyunseok/Developer/mongmange-assets/deliberation/character/v9')
ap.add_argument('--out', default='apps/mobile/assets/character')
ap.add_argument('--bodyw', type=float, default=984.38, help='앱 몸 래스터의 몸 폭 px(꼬리도 같은 축척으로)')
a = ap.parse_args()

SRC = {'front': 'v9-front-tail.png', 't1': 'v9-t1-up.png', 't2': 'v9-t2-sway.png', 't3': 'v9-t3-curl.png'}


def largest(mask):
    lab, n = ndi.label(mask)
    if n == 0:
        return mask
    sizes = ndi.sum(mask, lab, range(1, n + 1))
    return lab == (1 + int(np.argmax(sizes)))


def disk(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r


out = {}
os.makedirs(a.out, exist_ok=True)
for tid, fn in SRC.items():
    rgb = np.asarray(Image.open(os.path.join(a.dir, fn)).convert('RGB')).astype(np.float32)
    H, W, _ = rgb.shape
    L = rgb.mean(axis=2)
    border = np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3)])
    paper = np.median(border, axis=0)
    d = np.abs(rgb - paper).max(axis=2)
    chroma = rgb.max(axis=2) - rgb.min(axis=2)
    dark = (paper.mean() - L) / (paper.mean() - np.percentile(L, 1))
    # 몸: 1/4로 줄여 열기(반경 18 = 원본 72px — 붓대 · 붓털보다 굵고 몸 · 가닥보다 가늘다)
    q = 4
    small = dark[::q, ::q] > 0.55
    opened = ndi.binary_opening(small, structure=disk(18))
    body_s = largest(opened)
    body = np.kron(body_s, np.ones((q, q), bool))[:H, :W]
    body = ndi.binary_dilation(body, iterations=6)
    # 꼬리 후보: 종이와 확실히 다름 · 감(채도 높음) 아님 · 몸 밖
    # 연회색 고임 · 꼬리 그림자는 빼고(먹 0.3 이상만), 붓털 속 밝은 결은 아래 구멍 메우기로 되살린다
    cand = (dark > 0.3) & ~((chroma > 55) & (rgb[..., 0] > 150)) & ~body
    near = ndi.binary_dilation(body, iterations=14)
    lab, n = ndi.label(cand)
    best, bsz = 0, 0
    for i in range(1, n + 1):
        m = lab == i
        if (m & near).any():
            sz = int(m.sum())
            if sz > bsz:
                best, bsz = i, sz
    tail = lab == best
    tail = ndi.binary_fill_holes(ndi.binary_closing(tail, iterations=2))
    # 뿌리: 몸에 맞닿은 꼬리 픽셀 중 붓끝(몸에서 가장 먼 꼬리 점)에서 가장 먼 쪽 — 감은 꼬리(t3)는 몸 아래로 길게 닿아 있어 가운데가 아니라 시작점
    contact = tail & ndi.binary_dilation(body, iterations=3)
    if not contact.any():
        contact = tail & near
    dist_body = ndi.distance_transform_edt(~body)
    tys, txs = np.where(tail)
    ti = int(np.argmax(dist_body[tys, txs]))
    tipy, tipx = tys[ti], txs[ti]
    cys, cxs = np.where(contact)
    far = np.hypot(cys - tipy, cxs - tipx)
    sel = far >= far.max() - 0.02 * W
    ry, rx = float(cys[sel].mean()), float(cxs[sel].mean())
    # 뿌리 잇기: 몸 안으로 붓대 굵기만큼 몸 먹을 이어 붙인다(앱은 꼬리를 몸 뒤에 그림 — 잘린 끝 숨김)
    yy, xx = np.ogrid[0:H, 0:W]
    ext_r = 0.035 * W
    ext = ((xx - rx) ** 2 + (yy - ry) ** 2 <= ext_r ** 2) & body & (dark > 0.4)
    keep = tail | ext
    alpha = np.clip((dark - 0.12) / 0.3, 0, 1) * ndi.binary_dilation(keep, iterations=2)
    alpha[keep] = np.maximum(alpha[keep], 0.92)
    alpha = ndi.gaussian_filter(alpha, 0.8)
    # 몸 폭(이 판의 몸, 아래쪽 줄)
    rows = np.where(body.any(axis=1))[0]
    b_top, b_bot = rows.min(), rows.max()
    lo = range(int(b_top + 0.55 * (b_bot - b_top)), int(b_bot - 0.08 * (b_bot - b_top)))
    left = min(np.where(body[y])[0].min() for y in lo) + 6
    right = max(np.where(body[y])[0].max() for y in lo) - 6
    bw = float(right - left)
    bcx = (left + right) / 2
    b_bottom = float(b_bot - 6)
    # 자르기 · 앱 몸 래스터와 같은 축척으로
    ys_, xs_ = np.where(alpha > 0.02)
    m = 8
    x0, y0, x1, y1 = max(0, xs_.min() - m), max(0, ys_.min() - m), min(W, xs_.max() + m + 1), min(H, ys_.max() + m + 1)
    s = a.bodyw / bw
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).crop((x0, y0, x1, y1))
    al = Image.fromarray((np.clip(alpha, 0, 1) * 255).astype(np.uint8)).crop((x0, y0, x1, y1))
    size = (round(img.width * s), round(img.height * s))
    img = img.resize(size, Image.LANCZOS)
    al = al.resize(size, Image.LANCZOS)
    img.putalpha(al)
    img.save(os.path.join(a.out, f'tail-{tid}.webp'), 'WEBP', quality=84, method=6)
    out[tid] = {
        'src': fn,
        'size': list(size),
        'root': [round((rx - x0) * s, 2), round((ry - y0) * s, 2)],
        'pxPerW': a.bodyw,
        # 뿌리 자리(W): 몸 가운데에서 가로, 바닥에서 세로(+ = 아래)
        'rootW': [round((rx - bcx) / bw, 4), round((ry - b_bottom) / bw, 4)],
    }
    print(tid, out[tid])
with open(os.path.join(a.out, 'tails.json'), 'w') as f:
    json.dump(out, f, indent=1)
