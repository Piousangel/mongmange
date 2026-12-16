#!/usr/bin/env python3
"""사이트 og·첫 화면 그림(apps/web-static/src/img/face.jpg, 780×520)을 오너가 고른 k0-tail.png로 만든다(12-17).
확대 없이 원래 크기(582×438)로 가운데 두고, 둘레는 그림 가장자리 한지 색으로 번지듯 이어 붙인다. 비용 0원.
실행: python3 make_site_face.py
"""
import os
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'k0-tail.png')
OUT = os.path.expanduser('~/Developer/mongmange/apps/web-static/src/img/face.jpg')
W, H = 780, 520

src = Image.open(SRC).convert('RGB')
sw, sh = src.size
a = np.asarray(src).astype(float)
# 원본 왼쪽 여백 이음매에 남은 작은 회색 자국(x 50~80, y 295~365, 꼬리 없음)을 한지로 덮는다
fix = a[295:365, 50:80]
a[295:365, 50:80] = np.median(a[295:365, 84:100].reshape(-1, 3), axis=0) + (fix - fix.mean(axis=(0, 1))) * 0
src = Image.fromarray(a.clip(0, 255).astype(np.uint8))
edge = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
paper = np.median(edge, axis=0)

rng = np.random.default_rng(17)
base = np.ones((H, W, 3)) * paper
noise = rng.normal(0, 1.6, (H // 4, W // 4))
noise = np.asarray(Image.fromarray(((noise + 8) * 16).clip(0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(float) / 16 - 8
base += noise[..., None]

ox, oy = (W - sw) // 2, (H - sh) // 2 + 6
mask = Image.new('L', (sw, sh), 0)
m = np.zeros((sh, sw))
yy, xx = np.mgrid[0:sh, 0:sw]
d = np.minimum.reduce([xx, sw - 1 - xx, yy, sh - 1 - yy]).astype(float)
m = np.clip(d / 14.0, 0, 1)   # 붓 끝(원본 x 48~)이 흐려지지 않게 좁게
mask = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))
canvas = Image.fromarray(base.clip(0, 255).astype(np.uint8))
canvas.paste(src, (ox, oy), mask)
canvas.save(OUT, quality=88, optimize=True, progressive=True)
print('저장', OUT, canvas.size, '한지', paper.round().tolist())


# ---- 사이트 아이콘(favicon.ico 48 · icon.png 48 · apple-touch-icon.png 180) — 두 획 없는 k0 + 붓 꼬리 ----
# 앱 아이콘 최종안은 12-18 후보 판정(k0-app/icon-candidates.jpg) 뒤에 같은 그림으로 다시 맞춘다. 지금은 감·두 가닥 판을 내리는 임시판.
def site_icons():
    import sys
    sys.argv = ['x']
    import make_2d_pick as P
    plain = P.to_im(P.plate(False, False))
    tailed, (W, cx, cy, ox, oy, nw, nh) = P.add_tail(plain, 't2')
    a = np.asarray(tailed).astype(float)
    a[295:365, 50:80] = np.median(a[295:365, 84:100].reshape(-1, 3), axis=0)   # 여백 이음매 자국(face와 같은 자리)
    tailed = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    dark = a.mean(2) < 150
    ys, xs = np.where(dark)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    side = int(max(x1 - x0, y1 - y0) * 1.16)
    mx, my = (x0 + x1) // 2, (y0 + y1) // 2 + int(side * 0.02)
    edge = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)])
    paper = tuple(int(v) for v in np.median(edge, axis=0))
    sq = Image.new('RGB', (side, side), paper)
    sq.paste(tailed, (side // 2 - mx, side // 2 - my))
    root = os.path.expanduser('~/Developer/mongmange/apps/web-static/src')
    sq.resize((180, 180), Image.LANCZOS).save(os.path.join(root, 'apple-touch-icon.png'), optimize=True)
    s48 = sq.resize((48, 48), Image.LANCZOS)
    s48.save(os.path.join(root, 'icon.png'), optimize=True)
    s48.save(os.path.join(root, 'favicon.ico'), sizes=[(48, 48)])
    print('사이트 아이콘 저장', root)


site_icons()
