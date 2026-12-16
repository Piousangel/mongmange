#!/usr/bin/env python3
"""오너 12-17 기본 판 'k0-tail'을 앱 래스터로 만든다. 생성 모델·유료 도구 0 — PIL + numpy + scipy 합성만.

입력(읽기만): apps/mobile/assets/character/ 의 현재 body.webp · body.tex.webp · tails.json · tail-t2.webp (git 원본 v9-front-clean 판)
              ../2d-pick/make_2d_pick.py → ../2d-cute/make_2d_cute.py → ../2d-ears/make_2d_ears.py (귀 기하·안쪽 담채)
출력(앱):    body.webp       몸 + 귀 둘(검정 + 알파, 두 가닥 지움 — 오른쪽 위는 왼쪽 윤곽을 거울로 메움). 몸 크기·위치 그대로
             body.tex.webp   몸 안 먹 농담(흰 + 알파, 반해상도) — 새 판 크기, 귀에도 결을 이어 줌
             ear-inner.webp  귀 안쪽 엷은 분홍(몸과 같은 판 크기). 애도 날은 앱이 그리지 않는다(주홍·색 0)
             layout.json     판 크기 · 몸 폭/가운데/정수리/바닥(= 몸 그대로, 위로 PAD 만큼 밀림) · ears.riseW
출력(문서):  ear-round-compare.jpg  귀 끝 둥글기 전(0.06W, 고른 그림) · 후(0.085W, 앱) 한 장
             icon-candidates.jpg    k0-tail 아이콘 후보 둘(꼬리 보임 / 없음) 512·64·32 + 기준 검은 고양이
             notif-mono-*.png       Android 알림용 단색 후보(흰 실루엣, 투명 바탕)
감(꼭지 포함) · 오른쪽 두 가닥은 만들지 않는다. 반가움 두 획(M1)은 앱이 따로 그리는 기호라 래스터에 넣지 않는다.
실행: python3 make_k0_app.py            (--docs-only 면 앱 에셋을 쓰지 않고 비교·아이콘만)
"""
import os, sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '2d-pick'))
sys.path.insert(0, os.path.join(HERE, '..', '2d-cute'))
sys.path.insert(0, os.path.join(HERE, '..', '2d-ears'))
import make_2d_pick as P
import make_2d_cute as C
import make_2d_ears as M

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
ASSET = os.path.join(REPO, 'apps', 'mobile', 'assets', 'character')
SRC_BODY = os.path.join(HERE, 'src')  # 원본 래스터 사본(재실행해도 같은 입력) — 없으면 앱 에셋에서 복사
os.makedirs(SRC_BODY, exist_ok=True)

PAD = 301                      # 귀가 몸 윗선 위로 나가므로 판을 위로 늘린 양(px). 판 높이 853 + 301 = 1154 (짝수 — 질감 반해상도 정수)
CANVAS_W = 1024                # 오른쪽 두 가닥이 빠졌으므로 가로를 줄임(몸 x 18.7~1003, 가운데 510.51 그대로)
INK = (27, 26, 24)             # 낮 몸 먹 #1B1A18 (compare·icon 시연용)
PAPER = P.PAPER
EAR_ROUND_BEFORE = 0.045       # 고른 그림(k0-tail.png)의 귀 끝 둥글기에 맞춘 값(열림 반경, W)
EAR_ROUND_AFTER = 0.060        # 오너 12-14 "귀 끝은 조금 더 둥글게" — 고른 그림보다 조금만


def keep_source(name):
    """원본 래스터를 src/ 에 한 번 복사해 두고 항상 거기서 읽는다(앱 에셋을 덮어써도 입력은 불변)."""
    dst = os.path.join(SRC_BODY, name)
    if not os.path.exists(dst):
        import shutil
        shutil.copy(os.path.join(ASSET, name), dst)
    return dst


# ---------------- 몸(두 가닥 지움) ----------------
def load_body():
    a = np.asarray(Image.open(keep_source('body.webp')).convert('RGBA'))[..., 3].astype(float) / 255
    return a


def drop_strands(a, cx=510.51):
    """오른쪽 위 두 가닥을 지운다: y < 440 에서 오른쪽 반을 왼쪽 윤곽의 거울로 바꾼다(정본은 좌우 대칭). 400~440 은 이음 블렌드."""
    H, W = a.shape
    xs = np.arange(W)
    mx = 2 * cx - xs                                   # 거울 x
    out = a.copy()
    for y in range(0, 440):
        w = 1.0 if y < 400 else (440 - y) / 40.0
        row = a[y]
        mir = np.interp(mx, xs, row, left=0.0, right=0.0)
        right = xs > cx
        out[y, right] = row[right] * (1 - w) + mir[right] * w
    # 왼쪽 반은 그대로. 거울로 메운 줄에서 가운데 이음(x≈cx)을 부드럽게
    return np.clip(out, 0, 1)


# ---------------- 귀 ----------------
def ear_params(round_frac):
    """make_2d_pick.plate() 와 같은 귀 조정값(고른 그림). 둥글기만 W 비율로 바꾼다."""
    M.EAR_H = C.EAR_H
    M.EAR_OUT_X, M.EAR_IN_X, M.EAR_TIP_X = C.EAR_OUT_X, C.EAR_IN_X, C.EAR_TIP_X
    M.EAR_BULGE_OUT, M.EAR_BULGE_IN = 0, 0
    M.EAR_LEAN = C.EAR_LEAN
    M.EAR_ROUND = round_frac * M.BODY_W


K = 984.38 / M.BODY_W          # 그림판 px → 앱 래스터 px
CX_APP, TOP_APP = 510.51, 155.73 + PAD


def ear_mask_app(side, round_frac, shape):
    """한쪽 귀의 앱 래스터 알파(0~1, 판 shape = (H, W)). 그림판 4배 슈퍼샘플 마스크를 앱 축척으로 줄여 붙인다."""
    ear_params(round_frac)
    m, _ = M.ear_poly(side)                              # (HH*SS, Wd*SS) 불리언, 그림판 y = Y0..
    s = K / M.SS
    im = Image.fromarray((m * 255).astype(np.uint8)).resize((int(round(m.shape[1] * s)), int(round(m.shape[0] * s))), Image.LANCZOS)
    arr = np.asarray(im).astype(float) / 255
    ox = int(round(CX_APP + (0 - M.CX) * K))
    oy = int(round(TOP_APP + (M.Y0 - M.TOP_Y) * K))
    out = np.zeros(shape)
    y0, x0 = max(oy, 0), max(ox, 0)
    y1, x1 = min(oy + arr.shape[0], shape[0]), min(ox + arr.shape[1], shape[1])
    out[y0:y1, x0:x1] = arr[y0 - oy:y1 - oy, x0 - ox:x1 - ox]
    return out



# ---- 귀(앱 몸 윤곽 기준, W = 984.38px 단위) ----
EAR = dict(tip_x=0.31, tip_rise=0.16, out_x=0.365, in_x=0.03, push=0.05)   # 끝 가로 · 정수리 위 높이 · 바깥 뿌리 · 안쪽 뿌리 · 몸 안으로 묻는 양
WBODY = 984.38


def top_profile(body):
    """열마다 몸 윗선 y(알파 0.5 문턱). 몸이 없는 열은 아주 큰 값."""
    on = body > 0.5
    first = np.where(on.any(0), on.argmax(0), 10 ** 6)
    return first.astype(float)


def ear_app(side, round_frac, body):
    """앱 몸 윤곽 위에 세운 귀 하나(알파 0~1). 바깥 뿌리는 몸 윤곽 위, 안쪽 뿌리는 정수리, 끝은 정수리보다 EAR.tip_rise 위.
    4배 슈퍼샘플로 세모를 그리고 둥글게 깎아(열림 연산, 둥글기 = round_frac·W) 줄어든 높이를 되맞춘다(2d-ears ear_poly와 같은 방식)."""
    H, W = body.shape
    SS = 3
    tp = top_profile(body)
    cx = CX_APP
    xo = int(round(cx + side * EAR['out_x'] * WBODY))
    xi = int(round(cx + side * EAR['in_x'] * WBODY))
    xt = cx + side * EAR['tip_x'] * WBODY
    p_out = np.array([xo - side * EAR['push'] * WBODY, tp[xo] + 0.02 * WBODY])
    p_in = np.array([xi, tp[xi] + 0.03 * WBODY])
    target_top = TOP_APP - EAR['tip_rise'] * WBODY
    r = round_frac * WBODY * SS
    extra = 0.1 * WBODY
    for _ in range(5):
        tip = np.array([xt, target_top - extra])
        im = Image.new('L', (W * SS, H * SS), 0)
        ImageDraw.Draw(im).polygon([tuple(p * SS) for p in (p_out, tip, p_in)], fill=255)
        m = np.asarray(im) > 127
        er = ndi.distance_transform_edt(m) > r
        m = ndi.distance_transform_edt(~er) <= r
        top = np.where(m.any(1))[0].min() / SS
        extra += top - target_top
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.BOX)).astype(float) / 255
    return m


def wobble(a, seed, amp=1.6, sig=6.0):
    """몸 가장자리의 손맛(저주파 출렁임)을 귀에도 — 좌표를 살짝 흔들어 다시 뽑는다."""
    rng = np.random.default_rng(seed)
    H, W = a.shape
    dx = ndi.gaussian_filter(rng.standard_normal((H, W)), sig)
    dy = ndi.gaussian_filter(rng.standard_normal((H, W)), sig)
    dx, dy = dx / dx.std() * amp, dy / dy.std() * amp
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    return ndi.map_coordinates(a, [yy + dy, xx + dx], order=1, mode='constant')


def pad_top(a):
    """body 알파를 새 판(위로 PAD, 가로 CANVAS_W)에 얹는다."""
    H, W = a.shape
    out = np.zeros((H + PAD, CANVAS_W))
    out[PAD:, :] = a[:, :CANVAS_W]
    return out


def build(round_frac):
    """몸 + 귀 알파, 귀만의 알파, 몸만의 알파."""
    body = pad_top(drop_strands(load_body()))
    ears = np.zeros_like(body)
    for side in (-1, 1):
        ears = np.maximum(ears, ear_app(side, round_frac, body))
    ears = np.clip(wobble(ears, 11), 0, 1)
    union = np.maximum(body, ears)
    # 귀뿌리 이음 필렛: 귀 둘레 40px 안에서만 살짝 불려 오목한 이음을 메운다(몸 윤곽은 그대로)
    near = ndi.gaussian_filter(ndi.binary_dilation(ears > 0.5, iterations=40).astype(float), 10)
    g = ndi.gaussian_filter(union, 3.0)
    fil = np.clip((g - 0.5) * 3.2 + 0.5, 0, 1)
    union = np.maximum(union, fil * near)
    return np.clip(union, 0, 1), ears, body


# ---------------- 귀 안쪽 엷은 분홍 ----------------
def ear_inner(ears, body):
    """C.ear_masks()/C.wash() 와 같은 규칙을 앱 축척으로. 귀 가장자리에서 안쪽으로 들어간 곳에 담채, 몸 속으로는 번져 사라짐."""
    rng = C.seeded(3)
    sd = ndi.distance_transform_edt(ears > 0.5) - ndi.distance_transform_edt(ears <= 0.5)       # 귀 안쪽 +
    a = np.clip((sd - 8 * K) / (12 * K), 0, 1)
    bin_ = ndi.distance_transform_edt(body > 0.5)                                           # 몸 안쪽 깊이
    a *= np.clip(1.0 - bin_ / (7 * K), 0, 1)
    # 두 귀 모두 안쪽 가장자리(가운데 쪽)에서 가장 연하고 귀 끝 쪽이 짙다 — 귀 높이로 가중
    sig = 3.0 * K
    sm = lambda sg: (lambda n: n / n.std())(ndi.gaussian_filter(rng.standard_normal(a.shape), sg))
    n = sm(2.5 * K) * 0.18 + sm(9 * K) * 0.12
    al = np.clip(ndi.gaussian_filter(a, sig) + n * np.clip(a * 3, 0, 1) * 0.6 + n * ndi.gaussian_filter(a, 6 * K) * 0.3, 0, 1)
    edge = np.clip(ndi.gaussian_filter(a, 2 * K) - ndi.gaussian_filter(a, 8 * K), 0, 1)
    al = np.clip(al * (1 + 0.5 * edge), 0, 1) * C.EAR_INNER_A
    col = C.EAR_INNER_RGB[None, None, :] * (1 + 0.06 * sm(4 * K)[..., None])
    rgb = np.clip(np.broadcast_to(col, a.shape + (3,)), 0, 255)
    return rgb, al


# ---------------- 질감 ----------------
def tex_new(alpha_full):
    """body.tex(흰 + 알파, 반해상도)를 새 판에 맞춘다.
    1) 가로 자르고 위로 PAD/2 늘림  2) 두 가닥 자리(오른쪽 위)는 왼쪽 결을 거울로  3) 감이 덮고 있던 정수리 사각 이음과 귀 자리는
    몸 가장자리 거리 → 농도 평균 곡선 + 몸 결(고주파)로 새로 채움(감을 뺐으니 사각 이음이 드러나므로)."""
    t = np.asarray(Image.open(keep_source('body.tex.webp')).convert('RGBA')).astype(float)      # 600 x 427
    th, tw = t.shape[:2]
    hw = CANVAS_W // 2
    ph = PAD // 2
    H2 = (853 + PAD) // 2
    ta = np.zeros((H2, hw))
    ta[ph:ph + th, :] = t[:, :hw, 3] / 255
    small = np.asarray(Image.fromarray((alpha_full * 255).astype(np.uint8)).resize((hw, H2), Image.LANCZOS)).astype(float) / 255
    cx2 = CX_APP / 2
    # 2) 거울(y < (440 + PAD)/2, 이음 블렌드 20줄)
    xs = np.arange(hw)
    mx = 2 * cx2 - xs
    ymax = (440 + PAD) // 2
    for y in range(0, ymax):
        w = 1.0 if y < ymax - 20 else (ymax - y) / 20.0
        mir = np.interp(mx, xs, ta[y], left=0.0, right=0.0)
        r = xs > cx2
        ta[y, r] = ta[y, r] * (1 - w) + mir[r] * w
    # 3) 새로 채울 자리: 정수리 사각(옛 감 덮개) ∪ 귀
    yy, xx = np.mgrid[0:H2, 0:hw]
    rect = ((xx > 158) & (xx < 368) & (yy > ph + 64) & (yy < ph + 136)).astype(float)
    ears_half = small
    ears_zone = ndi.binary_dilation((ears_half > 0.5) & (yy < ph + 70), iterations=6).astype(float)
    S = ndi.gaussian_filter(np.maximum(rect, ears_zone), 3)
    body_small = np.asarray(Image.fromarray((pad_top(drop_strands(load_body())) * 255).astype(np.uint8)).resize((hw, H2), Image.LANCZOS)).astype(float) / 255
    d = np.where(body_small > 0.5, ndi.distance_transform_edt(body_small > 0.5), ndi.distance_transform_edt(small > 0.5))
    # 평균 곡선: 왼쪽 몸통(옛 사각·가닥·눈 구멍 밖)에서 거리별 중앙값
    ref = (xx < 235) & (yy > ph + 140) & (yy < H2 - 30) & (ta > 2 / 255) & (small > 0.9)
    prof = np.zeros(80)
    for k in range(80):
        v = ta[ref & (d >= k) & (d < k + 1)]
        prof[k] = np.median(v) if v.size > 30 else (prof[k - 1] if k else 0)
    base = np.interp(np.clip(d, 0, 79), np.arange(80), prof)
    hp = ta - ndi.gaussian_filter(ta, 3)
    hp = np.where(ref, hp, 0)
    grain = np.roll(hp, (70, -6), (0, 1))          # 아래 몸통의 결을 가져다 얹음
    synth = np.clip(base + grain, 0, 1)
    ta = ta * (1 - S) + synth * S
    out = ta * small                                 # 새 몸 모양 안에서만
    new = np.zeros((H2, hw, 4))
    new[..., :3] = 255
    new[..., 3] = np.clip(out * 255, 0, 255)
    return new


# ---------------- 저장 ----------------
def save_webp(rgba, path, q=82, lossless=False):
    Image.fromarray(np.clip(rgba + 0.5, 0, 255).astype(np.uint8), 'RGBA').save(path, 'WEBP', quality=q, alpha_quality=q, lossless=lossless, method=6)
    print(os.path.basename(path), os.path.getsize(path))


def write_assets(union, ears, body):
    H, W = union.shape
    rgba = np.zeros((H, W, 4))
    rgba[..., 3] = union * 255
    save_webp(rgba, os.path.join(ASSET, 'body.webp'), q=90)
    save_webp(tex_new(union), os.path.join(ASSET, 'body.tex.webp'), q=70)
    rgb, al = ear_inner(ears, body)
    ei = np.concatenate([rgb, (al * 255)[..., None]], 2)
    save_webp(ei, os.path.join(ASSET, 'ear-inner.webp'), q=80)
    # 귀가 몸 윗선 위로 나간 높이(W) — 알파 0.5 문턱으로 가장 위 행
    rows = np.where((union > 0.5).any(1))[0]
    rise = (TOP_APP - rows.min()) / 984.38
    old = json.load(open(os.path.join(SRC_BODY, 'layout.src.json')))
    lay = dict(old)
    lay['src'] = 'k0-tail (v9-front-clean 몸 + 귀 + 감·두 가닥 없음, make_k0_app.py)'
    lay['body'] = {'size': [W, H], 'bodyW': old['body']['bodyW'], 'cx': old['body']['cx'], 'top': round(TOP_APP, 2), 'bottom': round(old['body']['bottom'] + PAD, 2)}
    lay.pop('kaki', None)
    lay['ears'] = {'riseW': round(float(rise), 4), 'roundW': EAR_ROUND_AFTER}
    json.dump(lay, open(os.path.join(ASSET, 'layout.json'), 'w'), ensure_ascii=False, indent=1)
    print('riseW', rise, 'size', (W, H))


# ---------------- 합성(문서용) ----------------
LP = 330   # 합성(문서용)에서 꼬리가 왼쪽으로 나가므로 캔버스 왼쪽에 붙이는 여백(px)


def compose(union, ears, body, tail=True, eyes=True, tail_id='t2'):
    """앱 낮 홈과 같은 그림을 종이 위에: 꼬리(몸 뒤) → 몸 먹 → 질감 → 귀 담채 → 눈 구멍. 왼쪽에 LP 여백(꼬리용)."""
    tex = np.asarray(Image.fromarray(np.clip(tex_new(union) + 0.5, 0, 255).astype(np.uint8), 'RGBA').resize(union.shape[::-1], Image.LANCZOS)).astype(float)
    rgb_ei, al_ei = ear_inner(ears, body)
    padw = ((0, 0), (LP, 0))
    union, tex_a, al_ei = np.pad(union, padw), np.pad(tex[..., 3], padw), np.pad(al_ei, padw)
    rgb_ei = np.pad(rgb_ei, padw + ((0, 0),), mode='edge')
    H, W = union.shape
    lay = json.load(open(os.path.join(SRC_BODY, 'layout.src.json')))
    bw = lay['body']['bodyW']
    cx0 = lay['body']['cx'] + LP
    bg = np.zeros((H, W, 3)) + np.array(PAPER)
    rng = np.random.default_rng(5)
    bg += ndi.gaussian_filter(rng.standard_normal((H, W)), 1.2)[..., None] * 1.6
    img = bg.copy()
    h_w = 1 / lay['aspect']
    bottom = lay['body']['bottom'] + PAD
    if tail:
        tl = json.load(open(os.path.join(ASSET, 'tails.json')))[tail_id]
        timg = Image.open(os.path.join(ASSET, f'tail-{tail_id}.webp')).convert('RGBA')
        s = bw / tl['pxPerW']
        timg = timg.resize((int(round(timg.width * s)), int(round(timg.height * s))), Image.LANCZOS)
        # 앱: translateY = core.h/2 + rootW[1] (몸 중심 기준 W). 몸 중심 y = 정수리 + h/2·W
        cyc = TOP_APP + (h_w / 2) * bw
        rx = cx0 + tl['rootW'][0] * bw
        ry = cyc + (h_w / 2 + tl['rootW'][1]) * bw
        ox, oy = int(round(rx - tl['root'][0] * s)), int(round(ry - tl['root'][1] * s))
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        layer.paste(timg, (ox, oy))
        t = np.asarray(layer).astype(float)
        ta = t[..., 3:4] / 255
        img = img * (1 - ta) + t[..., :3] * ta
    ink = np.array(INK, float)
    img = img * (1 - union[..., None]) + ink * union[..., None]
    ta = tex_a[..., None] / 255 * 0.45 * union[..., None]
    img = img * (1 - ta) + 255 * ta
    img = img * (1 - al_ei[..., None]) + rgb_ei * al_ei[..., None]
    if eyes:
        e = lay['eyes']
        ey = bottom - e['heightFrac'] * (bottom - TOP_APP)
        yy, xx = np.mgrid[0:H, 0:W].astype(float)
        for sx in (-1, 1):
            d = np.hypot(xx - (cx0 + sx * e['spacing'] / 2 * bw), yy - ey)
            m = np.clip((e['diameter'] * bw / 2 - d) + 0.5, 0, 1)
            img = img * (1 - m[..., None]) + np.array(PAPER) * m[..., None]
    return np.clip(img + 0.5, 0, 255).astype(np.uint8)


def crop_icon_src(arr, union, tail):
    return Image.fromarray(arr, 'RGB')


def icon_from(arr, union, ears, n=512, fill=0.86, with_tail=True):
    """P.icon_from 와 같은 규칙(캐릭터 덩어리를 아이콘 안에 크게, 한지 바탕, 둥근 모서리). 귀가 있으니 귀 끝까지 포함."""
    union = np.pad(union, ((0, 0), (LP, 0)))
    im = Image.fromarray(arr, 'RGB')
    m = P.ndi.gaussian_filter(union, 0.9)
    big = union > 0.5
    if with_tail:
        lum = arr.astype(float).mean(2)
        dark = P.ndi.binary_opening(lum < 165, iterations=2)
        lab, k = ndi.label(dark)
        sizes = ndi.sum(dark, lab, range(1, k + 1))
        keep = np.isin(lab, [1 + i for i, s_ in enumerate(sizes) if s_ > 600])
        big = big | keep
        m = np.maximum(m, ndi.gaussian_filter(big.astype(float), 0.9))
    ys, xs = np.where(big)
    x0, x1, y0, y1 = max(xs.min() - 8, 0), xs.max() + 8, max(ys.min() - 8, 0), ys.max() + 8
    crop = im.crop((x0, y0, x1, y1))
    cm = Image.fromarray((np.clip(m[y0:y1, x0:x1], 0, 1) * 255).astype(np.uint8))
    s = min(n * fill / crop.width, n * fill / crop.height)
    size = (int(crop.width * s), int(crop.height * s))
    crop, cm = crop.resize(size, Image.LANCZOS), cm.resize(size, Image.LANCZOS)
    bg = Image.new('RGB', (n, n), PAPER)
    rng = np.random.default_rng(5)
    nz = ndi.gaussian_filter(rng.standard_normal((n, n)), 1.2)
    bg = Image.fromarray(np.clip(np.asarray(bg).astype(float) + nz[..., None] * 1.6, 0, 255).astype(np.uint8))
    bg.paste(crop, ((n - size[0]) // 2, (n - size[1]) // 2 + int(n * 0.01)), cm)
    out = bg.convert('RGBA')
    out.putalpha(P.rounded_mask(n, int(n * 0.22)))
    return out


def notif_mono(union, with_tail, n=96):
    """Android 알림 작은 아이콘(흰 실루엣 + 투명, 눈은 구멍). 실루엣만 — 꼬리 가는 선은 24dp에서 사라져 후보 둘."""
    H, W = union.shape
    lay = json.load(open(os.path.join(SRC_BODY, 'layout.src.json')))
    bw = lay['body']['bodyW']
    sil = np.pad((union > 0.5).astype(float), ((0, 0), (LP, 0)))
    H, W = sil.shape
    cx0 = lay['body']['cx'] + LP
    if with_tail:
        tl = json.load(open(os.path.join(ASSET, 'tails.json')))['t2']
        t = Image.open(os.path.join(ASSET, 'tail-t2.webp')).convert('RGBA')
        s = bw / tl['pxPerW']
        t = t.resize((int(round(t.width * s)), int(round(t.height * s))), Image.LANCZOS)
        h_w = 1 / lay['aspect']
        cyc = TOP_APP + (h_w / 2) * bw
        rx = cx0 + tl['rootW'][0] * bw
        ry = cyc + (h_w / 2 + tl['rootW'][1]) * bw
        layer = Image.new('L', (W, H), 0)
        # 가는 붓털·붓대를 굵게(작은 아이콘에서 읽히도록 팽창)
        layer.paste(t.split()[3], (int(round(rx - tl['root'][0] * s)), int(round(ry - tl['root'][1] * s))))
        ta = ndi.binary_dilation(np.asarray(layer) > 60, iterations=14)
        sil = np.maximum(sil, ta.astype(float))
    e = lay['eyes']
    top, bottom = TOP_APP, lay['body']['bottom'] + PAD
    ey = bottom - e['heightFrac'] * (bottom - top)
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    for sx in (-1, 1):
        d = np.hypot(xx - (cx0 + sx * e['spacing'] / 2 * bw), yy - ey)
        sil = sil * (1 - np.clip(e['diameter'] * bw * 0.62 - d + 0.5, 0, 1))      # 눈 구멍을 조금 키움(24dp 판독)
    ys, xs = np.where(sil > 0.5)
    x0, x1, y0, y1 = xs.min() - 4, xs.max() + 4, ys.min() - 4, ys.max() + 4
    crop = sil[y0:y1, x0:x1]
    side = max(crop.shape)
    sq = np.zeros((side, side))
    sq[(side - crop.shape[0]) // 2:(side - crop.shape[0]) // 2 + crop.shape[0], (side - crop.shape[1]) // 2:(side - crop.shape[1]) // 2 + crop.shape[1]] = crop
    inner = int(n * 0.9)
    a = Image.fromarray((sq * 255).astype(np.uint8)).resize((inner, inner), Image.LANCZOS)
    out = Image.new('RGBA', (n, n), (255, 255, 255, 0))
    out.paste(Image.new('RGBA', (inner, inner), (255, 255, 255, 255)), ((n - inner) // 2, (n - inner) // 2), a)
    return out


def notif_preview(items, path):
    """흰 실루엣 후보를 알림 막대 색(짙은 회색 · 밝은 회색 · 브랜드 남색) 위에 96/48/24px 로."""
    cols = [(32, 33, 36), (150, 150, 150), (45, 58, 84)]
    f = P.font(15)
    W = 20 + len(items) * (96 + 48 + 24 + 90) + 20
    B = Image.new('RGB', (W, len(cols) * 120 + 40), (200, 200, 200))
    d = ImageDraw.Draw(B)
    for ci, c in enumerate(cols):
        d.rectangle([0, 20 + ci * 120, W, 20 + ci * 120 + 115], fill=c)
    for ii, (nm, ic) in enumerate(items):
        x = 20 + ii * (96 + 48 + 24 + 90)
        d.text((x, 2), nm, fill=(40, 40, 40), font=f)
        for ci, c in enumerate(cols):
            y = 20 + ci * 120 + 10
            xx = x
            for n in (96, 48, 24):
                small = ic.resize((n, n), Image.LANCZOS)
                B.paste(small, (xx, y), small)
                xx += n + 12
    B.save(path, quality=92)


# ---------------- 귀 둥글기 전·후 ----------------
def ear_compare(path):
    """같은 귀를 둥글기 0.06W(고른 그림) / 0.085W(앱)로 — 귀 영역 확대, 종이 위 먹."""
    res = []
    for rf in (EAR_ROUND_BEFORE, EAR_ROUND_AFTER):
        u, e, b = build(rf)
        arr = compose(u, e, b, tail=False, eyes=True)
        res.append((rf, u, arr))
    y0 = int(TOP_APP - 0.42 * 984.38)
    y1 = int(TOP_APP + 0.18 * 984.38)
    x0, x1 = int(CX_APP - 0.5 * 984.38), int(CX_APP + 0.5 * 984.38)
    tiles = []
    f, f2 = P.font(30), P.font(20)
    for rf, u, arr in res:
        t = Image.fromarray(arr[y0:y1, x0 + LP:x1 + LP]).resize(((x1 - x0) * 2 // 3, (y1 - y0) * 2 // 3), Image.LANCZOS)
        tiles.append((rf, t))
    # 윤곽 겹침: 전(붉은 선) · 후(청록 선)
    ov = res[1][2][y0:y1, x0 + LP:x1 + LP].copy()
    for (rf, u, _), col in zip(res, ((220, 60, 40), (30, 150, 160))):
        edge = (u[y0:y1, x0:x1] > 0.5) ^ ndi.binary_erosion(u[y0:y1, x0:x1] > 0.5, iterations=3)
        ov[edge] = col
    ovt = Image.fromarray(ov).resize(tiles[0][1].size, Image.LANCZOS)
    w, h = tiles[0][1].size
    B = Image.new('RGB', (3 * w + 4 * 16, h + 90), (250, 247, 240))
    d = ImageDraw.Draw(B)
    labels = [(f'전  귀 끝 둥글기(열림 반경) {tiles[0][0]}W', '고른 그림(k0-tail)의 끝 둥글기에 맞춘 값'), (f'후  귀 끝 둥글기(열림 반경) {tiles[1][0]}W', '오너 12-14 "조금 더 둥글게" 반영(앱 래스터)'), ('겹침  붉은 선 = 전 · 청록 선 = 후', '높이·자리는 같고 끝만 둥글어짐')]
    for i, (t, (a, b)) in enumerate(zip([tiles[0][1], tiles[1][1], ovt], labels)):
        x = 16 + i * (w + 16)
        d.text((x, 12), a, fill=(40, 40, 40), font=f2)
        d.text((x, 40), b, fill=(110, 108, 102), font=P.font(14))
        B.paste(t, (x, 70))
    B.save(path, quality=90)
    print('compare', os.path.getsize(path), B.size)


def main():
    keep_source('body.webp'), keep_source('body.tex.webp')
    if not os.path.exists(os.path.join(SRC_BODY, 'layout.src.json')):        # 원본 layout 은 처음 한 번만 보관(이후 에셋은 새 판)
        import shutil
        shutil.copy(os.path.join(ASSET, 'layout.json'), os.path.join(SRC_BODY, 'layout.src.json'))
    docs_only = '--docs-only' in sys.argv
    u, e, b = build(EAR_ROUND_AFTER)
    if not docs_only:
        write_assets(u, e, b)
    else:
        # layout.src.json 이 필요(앱 에셋이 이미 새 판이면 src/ 사본을 쓴다)
        pass
    ear_compare(os.path.join(HERE, 'ear-round-compare.jpg'))
    # 확인용 합성(앱 낮 홈 쉬는 자세 — 꼬리 얹음)
    arr = compose(u, e, b, tail=True)
    Image.fromarray(arr).save(os.path.join(HERE, 'k0-app-preview.png'))
    # 아이콘 후보
    A = icon_from(compose(u, e, b, tail=True, eyes=True), u, e, with_tail=True)
    Bn = icon_from(compose(u, e, b, tail=False, eyes=True), u, e, with_tail=False)
    ref = P.ref_cat()
    P.icon_compare([A, Bn, ref], [('A 꼬리 보임', 'k0-tail · 귀+눈+꼬리'), ('B 꼬리 없음', 'k0 · 귀+눈'), ('기준', '흔한 검은 고양이')], os.path.join(HERE, 'icon-candidates.jpg'))
    nm_t, nm_n = notif_mono(u, True), notif_mono(u, False)
    nm_t.save(os.path.join(HERE, 'notif-mono-tail-96.png'))
    nm_n.save(os.path.join(HERE, 'notif-mono-notail-96.png'))
    notif_preview([('A 꼬리', nm_t), ('B 꼬리 없음', nm_n)], os.path.join(HERE, 'notif-mono-preview.jpg'))


if __name__ == '__main__':
    main()
