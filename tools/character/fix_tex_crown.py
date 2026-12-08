"""body.tex.webp 정수리 보정(12-03 손질): 감 상자 자리의 먹 농담(테두리 엷어짐)이 비어 있어 정수리 윗선 안쪽에
감 폭만큼 어두운 네모 띠가 보였다(낮 · 밤 · 애도 모두, 재검수 H에서 발견). 몸 가장자리 거리별 농담 평균 곡선을 몸의 다른 가장자리에서
구해 상자 안 윗선 둘레(거리 < 48 tex px)에 채운다(결은 가우시안 잡음, 표준편차 약 0.18). 같은 입력에 같은 결과(시드 고정).

  python3 tools/character/fix_tex_crown.py [에셋 폴더]   (기본: 저장소의 apps/mobile/assets/character)

cut_layers.py가 body.tex.webp를 다시 만들 때 끝에서 이 스크립트를 자동으로 부른다(보정 유실 방지).
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
D = os.path.join(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'apps/mobile/assets/character'), '')
lay = json.load(open(D + 'layout.json'))
body = np.asarray(Image.open(D + 'body.webp').convert('RGBA'))
texim = Image.open(D + 'body.tex.webp').convert('RGBA')
tex = np.asarray(texim).astype(np.float32)
th, tw = tex.shape[:2]
bh, bw = body.shape[:2]
sx = tw / bw
inside = np.asarray(Image.fromarray(body[..., 3]).resize((tw, th), Image.BILINEAR)) > 128
dist = ndi.distance_transform_edt(inside)
# 감 상자(몸 래스터 px → tex px)
kb = lay['kaki']
cx = lay['body']['cx'] + kb['dx'] * lay['body']['bodyW']
half = kb['wOfBody'] * lay['body']['bodyW'] / 2
x0, x1 = int((cx - half) * sx) - 2, int((cx + half) * sx) + 2
box = np.zeros((th, tw), dtype=bool)
box[:, x0:x1] = True
# 참조: 상자 밖 · 가닥(오른쪽 15%) 밖 · 윗부분(몸 높이 1/2 위) 가장자리
ys, xs = np.mgrid[0:th, 0:tw]
top_half = ys < (lay['body']['top'] + (lay['body']['bottom'] - lay['body']['top']) * 0.5) * sx
ref = inside & ~box & top_half & (xs < (cx + lay['body']['bodyW'] * 0.40) * sx)
N = 48
prof = np.array([tex[..., 3][ref & (dist >= d) & (dist < d + 1)].mean() for d in range(N)])
prof = np.nan_to_num(prof, nan=float(prof[1]))
rng = np.random.default_rng(7)
noise = 1.0 + 0.35 * ndi.gaussian_filter(rng.standard_normal((th, tw)), 1.6) / 0.12 * 0.35
noise = np.clip(noise, 0.4, 1.6)
fill = inside & box & top_half & (dist < N)  # 아래쪽 윗선이 아닌 바닥 가장자리는 원래 엷어짐이 없다
d_idx = np.clip(dist.astype(int), 0, N - 1)
val = prof[d_idx] * noise
# 안쪽 경계로 부드럽게(상자 옆면 1/8 폭 페더)
fx = np.clip(np.minimum(xs - x0, x1 - xs) / 6.0, 0, 1)
a = tex[..., 3]
tex[..., 3] = np.where(fill, a * (1 - fx) + np.maximum(a, val) * fx, a)
Image.fromarray(tex.astype(np.uint8)).save(D + 'body.tex.webp', 'WEBP', quality=90, method=6, lossless=False)
print('profile', np.round(prof[:12], 1).tolist(), 'filled', int(fill.sum()))
