#!/usr/bin/env python3
"""몽망이 2D 정본에 둥근 고양이 귀만 더한 판 4개를 만든다.
생성 모델 없이 PIL + numpy + scipy 합성만 쓴다.

  ears-1.png  두 가닥 지움 + 귀 + 감 + 반가움 두 획
  ears-2.png  ears-1 에서 반가움 두 획도 지움
  ears-3.png  ears-2 에서 감도 지움
  ears-4.png  두 가닥만 지움 (귀 없음)

실행: python3 make_2d_ears.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
from scipy.optimize import least_squares

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'owner-front-2026-12-03.png')

# ---- 귀 조정값 (W = 몸 폭 약 342px) ----
EAR_H = 0.20        # 높이 / W
EAR_OUT_X = 138      # 몸 중심에서 바깥 변이 머리 둘레와 만나는 가로 거리
EAR_IN_X = 28        # 안쪽 변(감 뒤로 숨음)
EAR_TIP_X = 92       # 귀 끝 가로 위치
EAR_BULGE_OUT = 7
EAR_BULGE_IN = 6
EAR_LEAN = 0         # 귀 끝을 바깥으로 더 기울이는 양(px)
EAR_ROUND = 20       # 모서리 둥글기 반경(px)
SS = 4               # 슈퍼샘플

rng = np.random.default_rng(7)

orig = np.array(Image.open(SRC).convert('RGB')).astype(float)
H, Wd = orig.shape[:2]
yy, xx = np.mgrid[0:H, 0:Wd].astype(float)
lum = orig.mean(2)
PAPER_L = lum[:50].mean()
ink = np.clip((PAPER_L - lum) / (PAPER_L - 25), 0, 1)

# ---------------- 몸 윤곽(초타원) 맞춤 ----------------
m_real = ink > 0.5
pts = []
for y in range(150, 300, 5):
    r = np.where(m_real[y])[0]
    pts.append((r.min(), y))
    if y >= 210:
        pts.append((r.max(), y))
for x in (150, 160, 170, 180, 190, 200, 340, 350):
    c = np.where(m_real[100:, x])[0]
    pts.append((x, 100 + c.min()))
pts = np.array(pts, float)


def _res(p):
    cx, cy, a, b, n = p
    return (np.abs((pts[:, 0] - cx) / a) ** n + np.abs((pts[:, 1] - cy) / b) ** n) ** (1 / n) - 1


CX, CY, A, B, N = least_squares(_res, [270, 250, 170, 130, 2.5]).x
BODY_W = 2 * A
TOP_Y = CY - B


def body_top_y(x):
    t = np.clip(np.abs((x - CX) / A), 0, 0.999)
    return CY - B * (1 - t ** N) ** (1 / N)


# ---------------- 슈퍼샘플 래스터 ----------------
Y0, Y1 = 20, 260            # 작업 띠
HH = Y1 - Y0


def raster_poly(polys):
    im = Image.new('L', (Wd * SS, HH * SS), 0)
    d = ImageDraw.Draw(im)
    for p in polys:
        d.polygon([((x) * SS, (y - Y0) * SS) for x, y in p], fill=255)
    return np.array(im) > 127


def sdf_down(mask_ss):
    """슈퍼샘플 마스크 -> 1x 부호거리장(안쪽 +)."""
    din = ndi.distance_transform_edt(mask_ss)
    dout = ndi.distance_transform_edt(~mask_ss)
    sd = (din - dout) / SS
    sd = sd.reshape(HH, SS, Wd, SS).mean((1, 3))
    return sd


def body_poly():
    th = np.linspace(0, 2 * np.pi, 720)
    c, s = np.cos(th), np.sin(th)
    x = CX + A * np.sign(c) * np.abs(c) ** (2 / N)
    y = CY + B * np.sign(s) * np.abs(s) ** (2 / N)
    y = np.minimum(y, Y1 + 40)
    return list(zip(x, y))


def ear_poly(side):
    """side=-1 왼쪽, +1 오른쪽. 둥근 주먹밥 세모의 SS배 마스크.
    바깥 변은 머리 둘레에서 이어져 올라가고(어깨선과 연속), 안쪽 변은 감 뒤로 숨는다.
    둥글게 깎이며 줄어드는 높이를 반복 측정해서 목표 높이(EAR_H*W)에 맞춘다."""
    eh = EAR_H * BODY_W
    tip_x = CX + side * EAR_TIP_X
    tip_top = body_top_y(tip_x)

    def on_dome(x, push):
        y = body_top_y(x)
        v = np.array([CX - x, CY - y])
        v /= np.linalg.norm(v)
        return np.array([x, y]) + v * push

    p_out = on_dome(CX + side * EAR_OUT_X, 16)
    p_in = on_dome(CX + side * EAR_IN_X, 16)

    def edge(p, q, bulge, n=40):
        t = np.linspace(0, 1, n)[:, None]
        v = q - p
        nrm = np.array([-v[1], v[0]]) / np.linalg.norm(v)
        return p + v * t + nrm * bulge * np.sin(np.pi * t)

    def build(extra):
        tip = np.array([tip_x - side * EAR_LEAN, tip_top - eh - extra])
        # 바깥 변은 바깥쪽으로 볼록, 안쪽 변은 살짝만
        e1 = edge(p_out, tip, EAR_BULGE_OUT * side)
        e2 = edge(tip, p_in, EAR_BULGE_IN * side)
        m = raster_poly([list(map(tuple, np.vstack([e1, e2])))])
        r = EAR_ROUND * SS
        er = ndi.distance_transform_edt(m) > r
        return ndi.distance_transform_edt(~er) <= r

    extra = 10.0
    for _ in range(4):
        m = build(extra)
        ys, xs = np.where(m)
        top = ys.min() / SS + Y0
        extra += top - (tip_top - eh)
    m = build(extra)
    return m, None


# ---------------- 종이 채움 ----------------
def paper_fill():
    # 감·반가움·두 가닥·몸 등 종이가 아닌 곳을 빼고 저주파 종이색을 퍼뜨린다
    r, g, b = orig[..., 0], orig[..., 1], orig[..., 2]
    nonpaper = (ink > 0.02) | ((r - b) > 45) | (g > r + 4)
    nonpaper = ndi.binary_dilation(nonpaper, iterations=7)
    w = (~nonpaper).astype(float)
    out = np.zeros_like(orig)
    for s in (14, 40):
        num = np.stack([ndi.gaussian_filter(orig[..., c] * w, s) for c in range(3)], -1)
        den = ndi.gaussian_filter(w, s)[..., None]
        est = num / np.maximum(den, 1e-4)
        if s == 14:
            out = est
            hole = den[..., 0] < 0.05
        else:
            out[hole] = est[hole]
    # 종이 결(고주파)은 깨끗한 윗띠에서 가져와 타일링
    strip = orig[:48]
    hp = strip - np.stack([ndi.gaussian_filter(strip[..., c], 5) for c in range(3)], -1)
    ys = np.arange(H) % 96
    ys = np.where(ys >= 48, 95 - ys, ys)
    xs = (np.arange(Wd) + 137) % Wd
    grain = hp[ys][:, xs]
    return out + grain


PAPER = paper_fill()

# ---------------- 먹 프로필(안쪽 거리 -> 색)과 잔여 결 ----------------
d_real = ndi.distance_transform_edt(m_real)
sel = (((xx < 200) & (yy > 150) & (yy < 260)) | ((xx > 340) & (yy > 210) & (yy < 290))) & (d_real > 0.5)
sel_low = (yy > 260) & (yy < 330) & (d_real > 0.5)
prof = np.zeros((70, 3))
for k in range(70):
    s_ = sel & (np.floor(d_real) == k)
    s2_ = sel_low & (np.floor(d_real) == k)
    if s_.sum() > 20:
        prof[k] = np.median(orig[s_], axis=0)
    elif s2_.sum() > 20:
        prof[k] = np.median(orig[s2_], axis=0)
    else:
        prof[k] = prof[k - 1]
prof[0] = prof[1]
prof = ndi.gaussian_filter1d(prof, 0.8, axis=0)


def profile_color(d):
    di = np.clip(d, 0, 68.99)
    k0 = np.floor(di).astype(int)
    f = (di - k0)[..., None]
    return prof[k0] * (1 - f) + prof[np.minimum(k0 + 1, 69)] * f


resid = orig - profile_color(d_real)
valid = (d_real > 2.5) & (yy > 150) & (yy < 330) & (ink > 0.6)
valid &= ~((xx > 340) & (yy < 200))
eyes = ndi.binary_dilation(ndi.binary_fill_holes(m_real) & ~m_real, iterations=16)
valid &= ~eyes
resid[~valid] = 0
# 잔여 결의 저주파 성분은 날리고 먹 결(중~고주파)만 쓴다
res_hp = resid - np.stack([ndi.gaussian_filter(resid[..., c], 10) for c in range(3)], -1)
res_hp[~valid] = 0
# 수채 번짐 느낌의 저주파 얼룩도 약하게 더한다
res_lo = np.stack([ndi.gaussian_filter(resid[..., c] * valid, 7) /
                   np.maximum(ndi.gaussian_filter(valid.astype(float), 7), 1e-3)
                   for c in range(3)], -1)
res_lo[~ndi.binary_erosion(valid, iterations=4)] = 0
RES = ndi.gaussian_filter(res_hp, (1.0, 1.0, 0)) * 0.8 + 0.6 * res_lo


def shifted(arr, dx, dy):
    ys = np.clip(np.arange(H) + dy, 0, H - 1)
    xs = np.clip(np.arange(Wd) + dx, 0, Wd - 1)
    return arr[ys][:, xs]


def smooth_noise(sig, shape):
    n = ndi.gaussian_filter(rng.standard_normal(shape), sig)
    return n / n.std()


# ---------------- 감 마스크 ----------------
r_, g_, b_ = orig[..., 0], orig[..., 1], orig[..., 2]
kaki_raw = (((r_ - b_) > 60) | ((g_ > r_ + 6) & (g_ > b_ + 15) & (lum < 195)))
inside_body = (((np.abs((xx - CX) / A) ** N + np.abs((yy - CY) / B) ** N) ** (1 / N)) < 0.985)
nonpaper_o = (ink > 0.05) & ~inside_body
kaki_raw = kaki_raw | nonpaper_o
kaki_raw &= (xx > 195) & (xx < 345) & (yy < 160)
kaki_raw = ndi.binary_closing(kaki_raw, iterations=3)
kaki_raw = ndi.binary_fill_holes(kaki_raw)
_o = ndi.binary_opening(kaki_raw, iterations=3)
_l, _n = ndi.label(_o)
if _n > 1:
    _o = _l == (np.argmax(np.bincount(_l.ravel())[1:]) + 1)
kaki_raw = ndi.binary_dilation(_o, iterations=3) & kaki_raw
KAKI = ndi.binary_dilation(kaki_raw, iterations=3)
paperlike = (ink < 0.05) & ((r_ - b_) < 32) & ((g_ - b_) < 28)
kaki_paste = kaki_raw | (ndi.binary_dilation(kaki_raw, iterations=1) & (((r_ - b_) > 24) | (g_ > r_ + 3)))
kaki_paste &= ~((ink < 0.12) & ((r_ - b_) < 30) & ~(g_ > r_ + 3))
KAKI_A = np.clip(ndi.gaussian_filter(kaki_paste.astype(float), 0.7) * 1.15, 0, 1)
KAKI_PAINT = ndi.binary_dilation(kaki_raw, iterations=7)   # 감을 지울 때 덮는 범위

# ---------------- 반가움 두 획 ----------------
strokes = (ink > 0.03) & (xx > 60) & (xx < 165) & (yy > 50) & (yy < 140)
STROKE = ndi.binary_dilation(strokes, iterations=5)
STROKE_CLEAN = ndi.binary_dilation(ndi.binary_opening(strokes, iterations=2), iterations=3)
STROKE_KEEP = ndi.binary_dilation(strokes, iterations=2)
STROKE_SHIFT = None   # (dx, dy) 로 두면 두 획을 옮겨 그린다


# ---------------- 합성 ----------------
def edge_alpha(sd):
    """부호거리 -> 마른 붓결로 번지는 알파."""
    n = (1.1 * smooth_noise(3.0, sd.shape) + 0.45 * smooth_noise(1.0, sd.shape))
    # 가장자리 근처에서만 흔들리게
    s2 = sd + n * np.exp(-np.abs(sd) / 6.0) * 0.9
    a = np.clip(s2 + 0.5, 0, 1)
    return ndi.gaussian_filter(a, 0.5), s2


def render(ears, keep_strokes, keep_kaki):
    out = orig.copy()
    # 1) 반가움 두 획 지우기 (옮겨 그릴 때도 원래 자리는 지운다)
    if (not keep_strokes) or STROKE_SHIFT:
        w = ndi.gaussian_filter(STROKE.astype(float), 1.2)[..., None]
        out = out * (1 - w) + PAPER * w
    # 2) 감 지우기: 몸 윤곽을 새로 그려 덮는다
    if not keep_kaki:
        pass  # 아래 합성에서 구역으로 처리
    # 3) 몸 + 귀 합성 구역
    polys = [body_poly()]
    body_ss = raster_poly(polys)
    union_ss = body_ss.copy()
    ear_info = []
    if ears:
        for side in (-1, 1):
            e, info = ear_poly(side)
            union_ss |= e
            ear_info.append(info)
    sd = sdf_down(union_ss)
    a, s2 = edge_alpha(sd)
    # 먹 색: 프로필 + 잔여 결
    d = np.clip(s2, 0, 68)
    col = profile_color(d)
    resid_img = shifted(RES, 0, 0)
    # 몸 윗부분과 귀는 아랫쪽/옆의 진짜 먹 결을 빌려 온다
    tex = np.zeros_like(col)
    tex_l = shifted(RES, 60, 100)
    tex_r = shifted(RES, -60, 100)
    # 두 결 사이 경계는 부드럽게
    wm = np.clip((xx - CX) / 30 + 0.5, 0, 1)[..., None]
    tex = (tex_l * (1 - wm) + tex_r * wm)[Y0:Y1]
    col = col + tex
    # 귀 가장자리 마른 붓결: 가장자리 가까이에서 알파에 얼룩
    synth = np.zeros((H, Wd, 3))
    synth_a = np.zeros((H, Wd))
    synth_col = np.zeros((H, Wd, 3))
    synth_a[Y0:Y1] = a
    synth_col[Y0:Y1] = col
    return out, synth_a, synth_col, sd, s2, ear_info, body_ss


def full(ears, keep_strokes, keep_kaki):
    out, sa, sc, sd, s2, ear_info, body_ss = render(ears, keep_strokes, keep_kaki)
    sd_ear_mask = np.zeros((H, Wd), bool)
    if ears:
        sd_ear_mask[Y0:Y1] = (sd > 0) & ~(sdf_down(body_ss) > 2)
    # sd/s2 는 띠(Y0..Y1) 좌표 -> 전체로 확장
    SD = np.full((H, Wd), -50.0)
    SD[Y0:Y1] = s2
    # 합성 가중치: 몸 바깥/가장자리 근처에서 1, 안쪽 깊은 곳은 진짜 먹 결 유지
    inkS = ndi.gaussian_filter(ink, 1.5)
    inner = np.clip((SD - 20) / 12, 0, 1) * np.clip((inkS - 0.55) / 0.2, 0, 1)
    if ears:
        ear_only = sd_ear_mask
        inner = inner * (1 - ndi.gaussian_filter(ndi.binary_dilation(ear_only, iterations=16).astype(float), 5))
    inner = inner * (1 - ndi.gaussian_filter(KAKI_PAINT.astype(float), 2) if not keep_kaki else 1)
    zone = np.zeros((H, Wd))
    # 오른쪽 두 가닥 구역은 항상
    zr = ((xx > (300 if ears else 330)) & (yy < 215)).astype(float)
    zone = np.maximum(zone, zr)
    if ears:
        zl = ((xx > 90) & (xx < 245) & (yy < 190)).astype(float)
        zone = np.maximum(zone, zl)
    if not keep_kaki:
        zk = ((xx > 180) & (xx < 360) & (yy < 175)).astype(float)
        zone = np.maximum(zone, zk)
    zone = ndi.gaussian_filter(zone, 5)
    # 가장자리 구역 밖(경계가 몸 윤곽을 가로지르는 곳)도 부드럽게 맞물리도록 가중
    w = zone * (1 - inner)
    if ears:
        strong = ((SD > 1.5) & (zone > 0.5) & ~ndi.binary_dilation(kaki_raw, iterations=1)).astype(float)
        w = np.maximum(w, ndi.gaussian_filter(strong, 0.6))
    # 종이 위에 먹을 올린 합성 결과
    A_ = sa[..., None]
    comp = PAPER * (1 - A_) + sc * A_
    # 구역 밖에서 바깥(종이)인데 원본에 먹이 남은 곳은 없다(구역이 덮음)
    res = out * (1 - w[..., None]) + comp * w[..., None]
    if keep_strokes and STROKE_SHIFT:
        dx, dy = STROKE_SHIFT
        sm = shifted(ndi.binary_dilation(STROKE_CLEAN, iterations=1).astype(float), -dx, -dy)
        so = shifted(orig, -dx, -dy)
        sa_ = ndi.gaussian_filter(sm, 0.7)[..., None]
        res = res * (1 - sa_) + np.minimum(res, so) * sa_
    elif keep_strokes:
        sa_ = ndi.gaussian_filter(STROKE_KEEP.astype(float), 0.8)[..., None]
        res = res * (1 - sa_) + np.minimum(res, orig) * sa_
    if keep_kaki:
        ka = KAKI_A[..., None]
        res = res * (1 - ka) + orig * ka
    return res


def save(arr, name):
    im = Image.fromarray(np.clip(arr + 0.5, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
    im.putalpha(255)
    p = os.path.join(HERE, name)
    im.save(p)
    return im


def main_b():
    plates = [
        ('ears-1.png', dict(ears=True, keep_strokes=True, keep_kaki=True)),
        ('ears-2.png', dict(ears=True, keep_strokes=False, keep_kaki=True)),
        ('ears-3.png', dict(ears=True, keep_strokes=False, keep_kaki=False)),
        ('ears-4.png', dict(ears=False, keep_strokes=True, keep_kaki=True)),
    ]
    ims = []
    for name, kw in plates:
        ims.append(save(full(**kw), name))
    # 64px 판
    for i, im in enumerate(ims, 1):
        t = im.convert('RGB').resize((int(Wd * 64 / H), 64), Image.LANCZOS) if False else None
    # 보드: 정본 + 판 1~4 한 줄, 아래 64px
    src = Image.open(SRC).convert('RGB')
    allim = [src] + [i.convert('RGB') for i in ims]
    labels = ['정본', '1 귀+감+두 획', '2 귀+감', '3 귀만', '4 귀 없음']
    cell_w, cell_h = 300, int(300 * H / Wd)
    thumb = 64
    pad = 8
    label_h = 18
    row2_h = thumb + 10
    bw = pad + len(allim) * (cell_w + pad)
    bh = pad + label_h + cell_h + pad + row2_h + pad
    board = Image.new('RGB', (bw, bh), (250, 247, 240))
    d = ImageDraw.Draw(board)
    try:
        font = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 13)
    except Exception:
        font = ImageFont.load_default()
    for k, (im, lb) in enumerate(zip(allim, labels)):
        x = pad + k * (cell_w + pad)
        d.text((x, pad), lb, fill=(60, 60, 60), font=font)
        board.paste(im.resize((cell_w, cell_h), Image.LANCZOS), (x, pad + label_h))
        # 64px 판 (정사각 64 높이 기준 리사이즈)
        tw = int(round(Wd * thumb / H))
        t = im.resize((tw, thumb), Image.LANCZOS)
        board.paste(t, (x + (cell_w - tw) // 2, pad + label_h + cell_h + pad))
    q = 90
    p = os.path.join(HERE, 'board-2d-ears.jpg')
    while True:
        board.save(p, quality=q)
        if os.path.getsize(p) <= 300 * 1024 or q <= 40:
            break
        q -= 5
    # 개별 64px 판
    for i, im in enumerate(ims, 1):
        tw = int(round(Wd * thumb / H))
        im.convert('RGB').resize((tw, thumb), Image.LANCZOS).save(os.path.join(HERE, f'ears-{i}-64.png'))
    print('board quality', q, os.path.getsize(p))


def thumb64(im, path):
    sq = Image.new('RGB', (64, 64), (248, 241, 230))
    h = int(round(H * 64 / Wd))
    t = im.convert('RGB').resize((64, h), Image.LANCZOS)
    sq.paste(t, (0, (64 - h) // 2))
    sq.save(path)


def main_a():
    """A형 귀(높고 곧은 바깥 변, 둥근 끝) 3판. 모두 감 있음, 두 가닥 없음."""
    global EAR_H, EAR_ROUND, EAR_OUT_X, EAR_IN_X, EAR_TIP_X, EAR_BULGE_OUT, EAR_BULGE_IN, STROKE_SHIFT
    EAR_H = 0.25
    EAR_OUT_X, EAR_IN_X, EAR_TIP_X = 138, 28, 112
    EAR_BULGE_OUT, EAR_BULGE_IN = 0, 0
    STROKE_SHIFT = (-34, 14)
    plates = [
        ('a2d-1.png', 0.035, True),
        ('a2d-2.png', 0.06, True),
        ('a2d-3.png', 0.035, False),
    ]
    for name, rr, strokes_on in plates:
        EAR_ROUND = rr * BODY_W
        im = save(full(ears=True, keep_strokes=strokes_on, keep_kaki=True), name)
        thumb64(im, os.path.join(HERE, name.replace('.png', '-64.png')))


if __name__ == '__main__':
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == 'b':
        main_b()
    else:
        main_a()
