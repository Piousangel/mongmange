#!/usr/bin/env python3
"""몽망이 기본 모습 고르기 판: c1(감 있음) / k0(감 없는 c1) / c3, 꼬리 얹은 판, 아이콘 비교.
생성 모델·유료 도구 없이 PIL + numpy + scipy 합성만 쓴다. 비용 0원.
../2d-cute/make_2d_cute.py(→ ../2d-ears/make_2d_ears.py) 위에 쌓는다. 앱 코드·에셋은 읽기만 한다.

  k0.png            c1에서 감·꼭지만 지움(귀 안쪽 분홍·반가움 두 획은 그대로)
  c1-tail / k0-tail 앱 홈 쉬는 자세 꼬리(tail-t2, restLift 0)를 앱과 같은 자리·크기로 몸 뒤에 얹음
  icon-compare.jpg  c1 / k0 / 기준 검은 고양이: 512 아이콘 + 64 + 32 (아이콘 판은 두 획 뺌)
  board-pick.jpg    한 장 보드
실행: python3 make_2d_pick.py
"""
import os, sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '2d-cute'))
sys.path.insert(0, os.path.join(HERE, '..', '2d-ears'))
import make_2d_cute as C
import make_2d_ears as M

ASSET = os.path.expanduser('~/Developer/mongmange/apps/mobile/assets/character')
FONT = '/System/Library/Fonts/AppleSDGothicNeo.ttc'
PAPER = (248, 241, 230)
H, Wd = M.H, M.Wd


def font(sz):
    return ImageFont.truetype(FONT, sz)


# ---------------- c1 / k0 ----------------
def plate(strokes=True, kaki=True):
    """C.plate(c1)와 같은 순서·같은 난수. 감만 켜고 끈다."""
    rng = C.seeded(21)
    M.EAR_H = C.EAR_H
    M.EAR_OUT_X, M.EAR_IN_X, M.EAR_TIP_X = C.EAR_OUT_X, C.EAR_IN_X, C.EAR_TIP_X
    M.EAR_BULGE_OUT, M.EAR_BULGE_IN = 0, 0
    M.EAR_LEAN, M.EAR_ROUND = C.EAR_LEAN, C.EAR_ROUND
    M.STROKE_SHIFT = (-34, 14)
    M.rng = C.seeded(7)
    img = M.full(ears=True, keep_strokes=strokes, keep_kaki=kaki)
    if kaki:
        img = C.fix_kaki_dot(img)
    img = C.wash(img, C.ear_masks(), C.EAR_INNER_RGB, C.EAR_INNER_A, rng, 3.0)
    if not kaki:
        img = flatten_crown(img)
    return img


def flatten_crown(img):
    """감을 지운 정수리: 감 자리에 남은 옅은 호 모양 명암(저주파)만 평평하게 눌러 몸 먹 질감(고주파)은 그대로 둔다."""
    yy, xx = M.yy, M.xx
    win = np.clip(1 - np.abs((xx - 268) / 80), 0, 1).clip(0, 1) ** 0.5 * np.clip(1 - np.abs((yy - 140) / 45), 0, 1) ** 0.5
    win = ndi.gaussian_filter(win, 4)
    lum = img.mean(2)
    inside = ndi.gaussian_filter((lum < 70).astype(float), 3)      # 먹 안쪽만(윤곽 밖은 건드리지 않음)
    inside = np.clip((inside - 0.9) / 0.1, 0, 1)
    out = img.copy()
    for c in range(3):
        ch = img[..., c]
        low = ndi.gaussian_filter(ch, 7)
        ref = np.median(ch[(yy > 150) & (yy < 175) & (xx > 235) & (xx < 300)])
        out[..., c] = ch + (ref - low) * win * inside * 0.85
    return out


def to_im(a):
    return Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8), 'RGB')


def thumb(im, path, n=64):
    sq = Image.new('RGB', (n, n), PAPER)
    h = int(round(im.height * n / im.width))
    sq.paste(im.resize((n, h), Image.LANCZOS), (0, (n - h) // 2))
    sq.save(path)


# ---------------- 몸 마스크 · 몸 자리 ----------------
def body_mask(im):
    """먹·귀 분홍·감(바탕·그림자보다 짙은 것) 마스크, 눈 구멍 메움. 0~1."""
    a = np.asarray(im).astype(float)
    lum = a.mean(2)
    hard = lum < 165
    hard = ndi.binary_opening(hard, iterations=2)       # 가는 획·잔점 제외
    lab, n = ndi.label(hard)
    sizes = ndi.sum(hard, lab, range(1, n + 1))
    big = lab == (1 + int(np.argmax(sizes)))             # 가장 큰 덩어리 = 몸
    big = ndi.binary_fill_holes(big)
    return ndi.gaussian_filter(big.astype(float), 0.9), big


def body_frame(im):
    """앱 좌표계: 몸 폭 W, 중심 x, 바닥 y → 중심 y = 바닥 - h/2 (h = 0.686 W)."""
    _, big = body_mask(im)
    # 폭은 귀 밑 몸통 구간에서 잼(귀·감 제외)
    rows = [np.where(big[y])[0] for y in range(240, 330)]
    wmax = max(r.max() - r.min() for r in rows if len(r))
    r = max(rows, key=lambda r: (r.max() - r.min()) if len(r) else 0)
    cx = (r.min() + r.max()) / 2
    bottom = np.where(big.any(1))[0].max()
    return wmax, cx, bottom


# ---------------- 꼬리 ----------------
PADL = 70


def pad_left(im, n=PADL):
    """꼬리가 캔버스 밖으로 잘리지 않게 왼쪽에 한지 결을 이어 붙임(몸 자리는 그대로, 오른쪽·위·아래 그대로)."""
    a = np.array(im)
    a[:, :7] = a[:, 7:14][:, ::-1]
    strip = np.pad(a[:, 12:52], ((0, 0), (n, 0), (0, 0)), mode='reflect')[:, -n:]
    return Image.fromarray(np.concatenate([strip, a], 1))


def add_tail(im, tid='t2'):
    im = pad_left(im)
    lay = json.load(open(os.path.join(ASSET, 'layout.json')))
    tl = json.load(open(os.path.join(ASSET, 'tails.json')))[tid]
    W, cx, bottom = body_frame(im)
    h_w = 1.0 / lay['aspect']                       # core.h (몸 폭 단위)
    cy = bottom - h_w * W / 2
    s = W / tl['pxPerW']
    tail = Image.open(os.path.join(ASSET, 'tail-front.webp' if tid == 'front' else f'tail-{tid}.webp')).convert('RGBA')
    tw, th = tail.size
    nw, nh = int(round(tw * s)), int(round(th * s))
    tail = tail.resize((nw, nh), Image.LANCZOS)
    rx = cx + tl['rootW'][0] * W
    ry = cy + tl['rootW'][1] * W + h_w * W / 2 - h_w * W / 2   # core.h/2 + rootW[1] (원점 = 몸 중심)
    ry = cy + (h_w / 2 + tl['rootW'][1]) * W - 0   # 앱: translateY = core.h/2 + rootW[1] (몸 중심 기준 W 단위)
    ox = int(round(rx - tl['root'][0] * s))
    oy = int(round(ry - tl['root'][1] * s))
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    layer.paste(tail, (ox, oy))
    t = np.asarray(layer).astype(float)
    ta = t[..., 3:4] / 255
    base = np.asarray(im).astype(float)
    m = body_mask(im)[0][..., None]
    under = base * (1 - ta) + t[..., :3] * ta
    out = base * m + under * (1 - m)               # 몸이 위(꼬리는 몸 뒤)
    # 반가움 두 획(몸 밖 먹 덩어리)은 꼬리 위에 그대로 둔다
    far = ~ndi.binary_dilation(body_mask(im)[1], iterations=4)
    sa = np.clip((205 - base.mean(2)) / 70, 0, 1) * far
    sa = ndi.gaussian_filter(sa, 0.6)[..., None] * (ta > 0.02)
    out = out * (1 - sa) + base * sa
    return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)), (W, cx, cy, ox, oy, nw, nh)


# ---------------- 아이콘 ----------------
def rounded_mask(n, r):
    ss = 4
    m = Image.new('L', (n * ss, n * ss), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, n * ss - 1, n * ss - 1], r * ss, fill=255)
    return m.resize((n, n), Image.LANCZOS)


def icon_from(im, n=512, fill=0.86):
    """캐릭터(그림자 제외, 먹·감·귀 덩어리)를 아이콘 안에 크게."""
    _, big = body_mask(im)
    ys, xs = np.where(big)
    x0, x1, y0, y1 = xs.min() - 6, xs.max() + 6, ys.min() - 6, ys.max() + 6
    crop = im.crop((x0, y0, x1, y1))
    s = min(n * fill / crop.width, n * fill / crop.height)
    crop = crop.resize((int(crop.width * s), int(crop.height * s)), Image.LANCZOS)
    cm = Image.fromarray((np.clip(body_mask(im)[0][y0:y1, x0:x1], 0, 1) * 255).astype(np.uint8)).resize(crop.size, Image.LANCZOS)
    bg = Image.new('RGB', (n, n), PAPER)
    # 아이콘 바탕에 한지 결: 가는 잡음
    rng = np.random.default_rng(5)
    nz = ndi.gaussian_filter(rng.standard_normal((n, n)), 1.2)
    bg = Image.fromarray(np.clip(np.asarray(bg).astype(float) + nz[..., None] * 1.6, 0, 255).astype(np.uint8))
    # 종이 위 캐릭터: 몸 마스크는 크롭 안의 그림자를 빼려고 사용(마스크 밖은 바탕색)
    px, py = (n - crop.width) // 2, (n - crop.height) // 2 + int(n * 0.01)
    bg.paste(crop, (px, py), cm)
    out = bg.convert('RGBA')
    out.putalpha(rounded_mask(n, int(n * 0.22)))
    return out


def ref_cat(n=512, fill=0.86):
    """기준: 흔한 검은 고양이 머리(검은 둥근 머리 + 세모 귀 둘 + 흰 눈 둘). 아주 단순하게 직접 그림."""
    ss = 4
    N = n * ss
    im = Image.new('RGB', (N, N), PAPER)
    d = ImageDraw.Draw(im)
    ink = (26, 24, 24)
    w = n * fill * ss
    cx, cy = N / 2, N * 0.56
    rx, ry = w / 2 * 0.94, w * 0.36
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=ink)
    for sd in (-1, 1):
        d.polygon([(cx + sd * rx * 0.98, cy - ry * 0.30), (cx + sd * rx * 0.74, cy - ry * 1.28), (cx + sd * rx * 0.18, cy - ry * 0.88)], fill=ink)
    er = ry * 0.19
    for sd in (-1, 1):
        ex, ey = cx + sd * rx * 0.37, cy + ry * 0.02
        d.ellipse([ex - er * 0.8, ey - er, ex + er * 0.8, ey + er], fill=(255, 255, 255))
    im = im.resize((n, n), Image.LANCZOS)
    out = im.convert('RGBA')
    out.putalpha(rounded_mask(n, int(n * 0.22)))
    return out


def icon_compare(icons, labels, path):
    ph = 512
    lw, gap = 190, 26
    W = lw + ph + gap + 64 + gap + 32 + gap
    Hh = len(icons) * (ph + 28) + 28
    bgc = (226, 223, 217)
    B = Image.new('RGB', (W, Hh), bgc)
    d = ImageDraw.Draw(B)
    f1, f2 = font(22), font(14)
    for i, (ic, lb) in enumerate(zip(icons, labels)):
        y = 28 + i * (ph + 28)
        for k, ln in enumerate(lb):
            d.text((16, y + 20 + k * 30), ln, fill=(40, 40, 40) if k == 0 else (110, 108, 102), font=f1 if k == 0 else f2)
        B.paste(ic, (lw, y), ic)
        ic.convert('RGB').save(os.path.join(HERE, f'icon-{i}.png')) if False else None
        x = lw + ph + gap
        for n in (64, 32):
            small = ic.resize((n, n), Image.LANCZOS)
            B.paste(small, (x, y + 20), small)
            d.text((x, y + 20 + n + 4), f'{n}px', fill=(110, 108, 102), font=f2)
            x += n + gap
    B.save(path, quality=92)
    return B


# ---------------- 보드 ----------------
def board(c1, k0, c3, c1t, k0t, ic, path):
    cw = 400
    ch = int(cw * H / Wd)
    pad, top = 14, 30
    BW = pad + 3 * (cw + pad)
    f = font(18)
    icw = 470
    ich = int(ic.height * icw / ic.width)
    BH = pad + (top + ch + pad) * 2 + top + ich + pad
    B = Image.new('RGB', (BW, BH), (250, 247, 240))
    d = ImageDraw.Draw(B)

    def cell(im, lb, x, y):
        d.text((x, y), lb, fill=(50, 50, 50), font=f)
        B.paste(im.resize((int(round(im.width * ch / im.height)), ch), Image.LANCZOS), (x, y + top))
    y = pad
    for i, (im, lb) in enumerate([(c1, 'c1  귀+감+두 획'), (k0, 'k0  c1에서 감만 뺌'), (c3, 'c3  c1+수염')]):
        cell(im, lb, pad + i * (cw + pad), y)
    y += top + ch + pad
    cell(c1t, 'c1-tail  꼬리 얹음', pad, y)
    cell(k0t, 'k0-tail  꼬리 얹음', pad * 2 + int(cw * 582 / 512), y)
    d.text((pad * 3 + 2 * int(cw * 582 / 512), y), '꼬리 = 앱 홈 쉬는 자세(T2)', fill=(110, 108, 102), font=font(15))
    y += top + ch + pad
    d.text((pad, y), '아이콘 비교  512 / 64 / 32  (줄: c1 · k0 · 기준 검은 고양이)', fill=(50, 50, 50), font=f)
    B.paste(ic.resize((icw, ich), Image.LANCZOS), (pad, y + top))
    q = 94
    while True:
        B.save(path, quality=q, optimize=True)
        if os.path.getsize(path) <= 210 * 1024 or q <= 40:
            break
        q -= 3
    print('board', q, os.path.getsize(path), B.size)


if __name__ == '__main__':
    def P(n):
        return os.path.join(HERE, n)
    c1 = to_im(plate(True, True))
    k0 = to_im(plate(True, False))
    c1.save(P('c1.png')) if False else None
    k0.save(P('k0.png'))
    c3 = Image.open(os.path.join(HERE, '..', '2d-cute', 'c3.png')).convert('RGB')
    c1_ref = Image.open(os.path.join(HERE, '..', '2d-cute', 'c1.png')).convert('RGB')
    print('c1 재현 차이(평균 절대):', np.abs(np.asarray(c1).astype(int) - np.asarray(c1_ref).astype(int)).mean())
    c1.save(P('c1-rebuilt.png')) if False else None
    c1t, i1 = add_tail(c1_ref)
    k0t, i2 = add_tail(k0)
    print('tail info', i1, i2)
    c1t.save(P('c1-tail.png'))
    k0t.save(P('k0-tail.png'))
    thumb(k0, P('k0-64.png'))
    thumb(c1t, P('c1-tail-64.png'))
    thumb(k0t, P('k0-tail-64.png'))
    # 아이콘판: 두 획 뺌
    c1n = to_im(plate(False, True))
    k0n = to_im(plate(False, False))
    icons = [icon_from(c1n), icon_from(k0n), ref_cat()]
    labels = [('c1 감 있음', '감·눈·고임'), ('k0 감 없음', '몸·눈·고임'), ('기준', '흔한 검은 고양이')]
    ic = icon_compare(icons, labels, P('icon-compare.jpg'))
    for n, nm in zip(icons, ('c1', 'k0', 'ref')):
        pass
    board(c1_ref, k0, c3, c1t, k0t, ic, P('board-pick.jpg'))
