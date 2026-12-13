"""정본 body.webp 몸 실루엣과 3D 몸(귀·장식 제외, 정면 elev 0) 실루엣 겹침 검사. 사용: check_sil.py sil.png out.png"""
import sys, numpy as np
from PIL import Image, ImageDraw
A = '/Users/hyunseok/Developer/mongmange/apps/mobile/assets/character/body.webp'
ref = np.array(Image.open(A))[..., 3] > 128
m = np.array(Image.open(sys.argv[1]).convert('L')) < 128
def left_prof(mask, rows_from, rows_to, xmax=None):
    ys = np.arange(rows_from, rows_to + 1); out = []
    for y in ys:
        xs = np.where(mask[y, :xmax])[0]; out.append(xs.min() if len(xs) else np.nan)
    return ys, np.array(out, float)
# 3D: 몸 bbox
ys, xs = np.where(m); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
Wm, Hm = x1 - x0 + 1, y1 - y0 + 1
# 정본: 몸만 (가닥 제외: 왼쪽 프로필로 대칭 복원)
cx = 510.5; yt, yb = 153, 830
_, xl = left_prof(ref, yt, yb, 700); hw = cx - xl
Wr = 2 * hw.max(); Hr = yb - yt + 1
print(f"폭:높이  3D={Wm/Hm:.3f}  정본={Wr/Hr:.3f} (목표 1.46)")
# 정규화(폭=1) 프로필 비교, 바닥 정렬
n = 200; dev = []
for i in range(n):
    t = i / (n - 1)                       # 0=바닥..1=정상 (높이/폭 비율로 환산)
    zr = t * (Hr / Wr); zm = t * (Hm / Wm)
    # 같은 'z/W' 높이에서 비교
    z = t * min(Hr / Wr, Hm / Wm)
    yr = int(round(yb - z * Wr)); ym = int(round(y1 - z * Wm))
    xr = np.where(ref[yr, :700])[0]; xm = np.where(m[ym])[0]
    if len(xr) and len(xm):
        hr_ = (cx - xr.min()) / Wr; hm_ = ((xm.max() - xm.min()) / 2) / Wm
        dev.append((hm_ - hr_) * 100)
dev = np.array(dev); mid = dev[int(len(dev)*0.04):int(len(dev)*0.97)]; print(f"몸통 구간(바닥 4%~정수리 3% 제외) 최대|.| {np.abs(mid).max():.2f}%")
print(f"반폭 편차(% of W) 평균 {dev.mean():+.2f}  최대|.| {np.abs(dev).max():.2f}  p95 {np.percentile(np.abs(dev),95):.2f}")
# 겹침 이미지: 정본 몸(좌 프로필을 좌우 대칭 복원, 회색 면) + 3D 몸 외곽선(초록). 폭을 맞춰 겹친다.
Wd = int(Wr); Hd = int(Hr)
rm = np.zeros((Hd, Wd), bool)
for k in range(Hd):
    w = hw[min(k, len(hw) - 1)]
    c0 = int(Wd / 2 - w); c1 = int(Wd / 2 + w); rm[k, max(c0, 0):min(c1, Wd)] = True
mimg = Image.fromarray((m[y0:y1 + 1, x0:x1 + 1] * 255).astype('uint8')).resize((Wd, int(Hm * Wd / Wm)))
m3 = np.array(mimg) > 128
er = m3.copy(); er[1:] &= m3[:-1]; er[:-1] &= m3[1:]; er[:, 1:] &= m3[:, :-1]; er[:, :-1] &= m3[:, 1:]
er2 = er.copy(); er2[1:] &= er[:-1]; er2[:-1] &= er[1:]; er2[:, 1:] &= er[:, :-1]; er2[:, :-1] &= er[:, 1:]
edge = m3 & ~er2
pad = 40; canvas = np.zeros((max(Hd, m3.shape[0]) + 2 * pad, Wd + 2 * pad, 3), 'uint8') + np.array([244, 238, 224], 'uint8')
by = pad + max(Hd, m3.shape[0])   # 바닥선
canvas[by - Hd:by, pad:pad + Wd][rm] = (175, 175, 180)
canvas[by - m3.shape[0]:by, pad:pad + Wd][edge] = (20, 150, 70)
Image.fromarray(canvas).save(sys.argv[2])
