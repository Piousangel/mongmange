#!/usr/bin/env python3
"""k0-tail 앱 아이콘·스토어 그림 (PM 12-17, 위임 뒤 팀 결정 = 후보 A '꼬리 보임').
생성 모델·유료 도구 0 — make_k0_app.py 의 합성(몸 + 귀 + 담채 + 눈 + 붓 꼬리 t2)을 그대로 쓴다.

출력
  apps/mobile/assets/icon.png                     1024 RGB(불투명, 모서리 둥글림 없음 — iOS·스토어가 깎는다)
  apps/mobile/assets/android-icon-foreground.png  1024 RGBA(투명 바탕, 안전 원 반지름 0.31 안)
  apps/mobile/assets/android-icon-monochrome.png  1024 RGBA(흰 실루엣, 눈 구멍 — 테마 아이콘)
  apps/mobile/assets/notification-icon.png        96 RGBA(흰 실루엣, 꼬리 없음 — 24dp에서 가는 꼬리가 사라짐, 후보 B 단색)
  docs/release/store-assets/play-icon-512.png     512 RGB(불투명)
  docs/release/store-assets/play-feature-1024x500.png
android-icon-background.png(한지 단색)은 그대로 둔다.
실행: python3 make_app_icons.py
"""
import os
import sys
import json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import make_k0_app as K  # noqa: E402

REPO = K.REPO
APP = os.path.join(REPO, 'apps', 'mobile', 'assets')
STORE = os.path.join(REPO, 'docs', 'release', 'store-assets')
PAPER = np.array(K.PAPER, float)


def char_layers():
    """합성 RGB(한지 위)와 같은 캔버스의 캐릭터 알파(몸·귀 ∪ 꼬리), 눈 구멍 마스크."""
    u, e, b = K.build(K.EAR_ROUND_AFTER)
    rgb = K.compose(u, e, b, tail=True, eyes=True).astype(float)
    union = np.pad(u, ((0, 0), (K.LP, 0)))
    H, W = union.shape
    lay = json.load(open(os.path.join(K.SRC_BODY, 'layout.src.json')))
    bw = lay['body']['bodyW']
    cx0 = lay['body']['cx'] + K.LP
    h_w = 1 / lay['aspect']
    tl = json.load(open(os.path.join(K.ASSET, 'tails.json')))['t2']
    t = Image.open(os.path.join(K.ASSET, 'tail-t2.webp')).convert('RGBA')
    s = bw / tl['pxPerW']
    t = t.resize((int(round(t.width * s)), int(round(t.height * s))), Image.LANCZOS)
    cyc = K.TOP_APP + (h_w / 2) * bw
    rx = cx0 + tl['rootW'][0] * bw
    ry = cyc + (h_w / 2 + tl['rootW'][1]) * bw
    layer = Image.new('L', (W, H), 0)
    layer.paste(t.split()[3], (int(round(rx - tl['root'][0] * s)), int(round(ry - tl['root'][1] * s))))
    alpha = np.maximum(np.clip(union, 0, 1), np.asarray(layer).astype(float) / 255)
    e_ = lay['eyes']
    bottom = lay['body']['bottom'] + K.PAD
    ey = bottom - e_['heightFrac'] * (bottom - K.TOP_APP)
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    eye = np.zeros((H, W))
    for sx in (-1, 1):
        d = np.hypot(xx - (cx0 + sx * e_['spacing'] / 2 * bw), yy - ey)
        eye = np.maximum(eye, np.clip((e_['diameter'] * bw / 2 - d) + 0.5, 0, 1))
    ys, xs = np.where(alpha > 0.02)
    box = (xs.min() - 6, ys.min() - 6, xs.max() + 7, ys.max() + 7)
    return rgb, alpha, eye, box


def paper_bg(w, h, seed=5):
    rng = np.random.default_rng(seed)
    nz = ndi.gaussian_filter(rng.standard_normal((h, w)), 1.2)
    return np.clip(PAPER[None, None, :] + nz[..., None] * 1.6, 0, 255)


def place(rgb, alpha, box, scale, cx, cy, w, h):
    """캐릭터 상자를 scale 배로 줄여 (cx, cy) 가운데에 둔 RGB·알파(w×h)."""
    x0, y0, x1, y1 = box
    crop_rgb = Image.fromarray(np.clip(rgb[y0:y1, x0:x1] + 0.5, 0, 255).astype(np.uint8), 'RGB')
    crop_a = Image.fromarray((np.clip(alpha[y0:y1, x0:x1], 0, 1) * 255).astype(np.uint8), 'L')
    size = (max(1, int(round(crop_rgb.width * scale))), max(1, int(round(crop_rgb.height * scale))))
    crop_rgb, crop_a = crop_rgb.resize(size, Image.LANCZOS), crop_a.resize(size, Image.LANCZOS)
    ox, oy = int(round(cx - size[0] / 2)), int(round(cy - size[1] / 2))
    out_rgb = np.zeros((h, w, 3))
    out_a = np.zeros((h, w))
    out_rgb[oy:oy + size[1], ox:ox + size[0]] = np.asarray(crop_rgb).astype(float)
    out_a[oy:oy + size[1], ox:ox + size[0]] = np.asarray(crop_a).astype(float) / 255
    return out_rgb, out_a


def over_paper(rgb, a, w, h, seed=5):
    bg = paper_bg(w, h, seed)
    return Image.fromarray(np.clip(bg * (1 - a[..., None]) + rgb * a[..., None] + 0.5, 0, 255).astype(np.uint8), 'RGB')


def fit_scale_circle(alpha, box, n, radius_frac):
    """캐릭터의 모든 픽셀이 가운데 원(반지름 radius_frac·n) 안에 들도록 하는 배율(상자 가운데 기준)."""
    x0, y0, x1, y1 = box
    sub = alpha[y0:y1, x0:x1] > 0.05
    ys, xs = np.where(sub)
    cxb, cyb = (x1 - x0) / 2, (y1 - y0) / 2
    rmax = np.hypot(xs - cxb, ys - cyb).max()
    return radius_frac * n / rmax


def main():
    rgb, alpha, eye, box = char_layers()
    bw_, bh_ = box[2] - box[0], box[3] - box[1]

    # 1) iOS·공통 아이콘 1024: 상자 폭 0.74 (iOS 둥근 모서리에 붓 끝이 깎이지 않게)
    n = 1024
    sc = min(n * 0.74 / bw_, n * 0.70 / bh_)
    r, a = place(rgb, alpha, box, sc, n / 2, n / 2 + n * 0.01, n, n)
    over_paper(r, a, n, n).save(os.path.join(APP, 'icon.png'), optimize=True)

    # 2) Android 적응형 전경: 모든 픽셀이 안전 원(지름 66% → 반지름 0.33) 안, 여유 두고 0.31
    sc_fg = fit_scale_circle(alpha, box, n, 0.31)
    r, a = place(rgb, alpha, box, sc_fg, n / 2, n / 2, n, n)
    fg = np.dstack([np.clip(r + 0.5, 0, 255), a * 255]).astype(np.uint8)
    Image.fromarray(fg, 'RGBA').save(os.path.join(APP, 'android-icon-foreground.png'), optimize=True)

    # 3) 단색(테마 아이콘): 흰 실루엣 − 눈 구멍(조금 키워 작은 크기에서 읽히게)
    eye_big = ndi.grey_dilation(eye, size=(9, 9))
    mono_a = np.clip(alpha, 0, 1) * (1 - np.clip(eye_big, 0, 1))
    _, ma = place(rgb, mono_a, box, sc_fg, n / 2, n / 2, n, n)
    mono = np.dstack([np.full((n, n, 3), 255.0), ma * 255]).astype(np.uint8)
    Image.fromarray(mono, 'RGBA').save(os.path.join(APP, 'android-icon-monochrome.png'), optimize=True)

    # 4) 알림 작은 아이콘: 후보 B 단색(꼬리 없음) 그대로
    Image.open(os.path.join(HERE, 'notif-mono-notail-96.png')).convert('RGBA').save(os.path.join(APP, 'notification-icon.png'), optimize=True)

    # 5) Play 아이콘 512(불투명, Google이 깎음)
    n2 = 512
    sc2 = min(n2 * 0.74 / bw_, n2 * 0.70 / bh_)
    r, a = place(rgb, alpha, box, sc2, n2 / 2, n2 / 2 + n2 * 0.01, n2, n2)
    over_paper(r, a, n2, n2).save(os.path.join(STORE, 'play-icon-512.png'), optimize=True)

    # 6) Play 그래픽 1024×500: 가운데에 캐릭터(세로 0.66)
    W, H = 1024, 500
    sc3 = H * 0.66 / bh_
    r, a = place(rgb, alpha, box, sc3, W / 2, H / 2 + 6, W, H)
    over_paper(r, a, W, H, seed=9).save(os.path.join(STORE, 'play-feature-1024x500.png'), optimize=True)
    print('아이콘·스토어 그림 저장 — 배율 icon %.3f · fg %.3f · play %.3f · feature %.3f' % (sc, sc_fg, sc2, sc3))


if __name__ == '__main__':
    main()
