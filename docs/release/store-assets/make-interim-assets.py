# 임시 앱 아이콘·스토어 그래픽 만들기 (12-03 정본 캐릭터 → 한지 바탕). 사용: python3 make.py <원본> <worktree>
import sys, os
from PIL import Image, ImageFilter, ImageChops
src, wt = sys.argv[1], sys.argv[2]
HANJI = (249, 243, 232)
im = Image.open(src).convert('RGB')
W, H = im.size
# 1) 종이색과의 거리로 알파 만들기(부드러운 경계). 그림자 회색은 반투명으로 남는다.
px = im.load()
alpha = Image.new('L', im.size, 0); ap = alpha.load()
for y in range(H):
    for x in range(W):
        r, g, b = px[x, y]
        d = max(abs(r - HANJI[0]), abs(g - HANJI[1]), abs(b - HANJI[2]))
        ap[x, y] = 0 if d < 14 else (255 if d > 46 else int((d - 14) / 32 * 255))
# 가장자리(원본 테두리 흰 띠) 정리
edge = 6
for y in range(H):
    for x in range(W):
        if x < edge or y < edge or x >= W - edge or y >= H - edge: ap[x, y] = 0
alpha = alpha.filter(ImageFilter.GaussianBlur(0.6))
fg = im.copy(); fg.putalpha(alpha)
bbox = alpha.point(lambda v: 255 if v > 40 else 0).getbbox()
char = fg.crop(bbox)
cw, ch = char.size
print('캐릭터 영역', bbox, char.size)

def place(canvas_size, frac, bg=None, dy=0.0):
    S = canvas_size
    scale = (S * frac) / max(cw, ch)
    c = char.resize((max(1, int(cw * scale)), max(1, int(ch * scale))), Image.LANCZOS)
    base = Image.new('RGBA', (S, S), bg + (255,) if bg else (0, 0, 0, 0))
    ox = (S - c.size[0]) // 2; oy = (S - c.size[1]) // 2 + int(S * dy)
    base.alpha_composite(c, (ox, oy))
    return base

mob = os.path.join(wt, 'apps/mobile/assets')
# 적응형: 안전 영역(지름 66%) 안에 들어가게 폭 58%
place(1024, 0.58, None, 0.02).save(os.path.join(mob, 'android-icon-foreground.png'))
Image.new('RGBA', (1024, 1024), HANJI + (255,)).save(os.path.join(mob, 'android-icon-background.png'))
# 단색(테마 아이콘): 먹 몸통(어두운 픽셀)만 흰 실루엣
mono_src = place(1024, 0.58, None, 0.02)
r, g, b, a = mono_src.split()
lum = Image.merge('RGB', (r, g, b)).convert('L')
dark = lum.point(lambda v: 255 if v < 110 else 0)
mask = ImageChops.multiply(dark, a.point(lambda v: 255 if v > 128 else 0))
mono = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); mono.putalpha(mask.filter(ImageFilter.GaussianBlur(0.8)))
white = Image.new('RGBA', (1024, 1024), (255, 255, 255, 255)); white.putalpha(mono.split()[3])
white.save(os.path.join(mob, 'android-icon-monochrome.png'))
# iOS·기본 아이콘(정사각, 불투명): 폭 72%
place(1024, 0.72, HANJI, 0.02).convert('RGB').save(os.path.join(mob, 'icon.png'))

out = os.path.join(wt, 'docs/release/store-assets'); os.makedirs(os.path.join(out, 'screens'), exist_ok=True)
place(512, 0.72, HANJI, 0.02).convert('RGB').save(os.path.join(out, 'play-icon-512.png'))
# 그래픽 이미지 1024×500: 한지 바탕 가운데 캐릭터(글자 없음)
fgx = Image.new('RGBA', (1024, 500), HANJI + (255,))
scale = 360 / ch
c = char.resize((int(cw * scale), int(ch * scale)), Image.LANCZOS)
fgx.alpha_composite(c, ((1024 - c.size[0]) // 2, (500 - c.size[1]) // 2 + 10))
fgx.convert('RGB').save(os.path.join(out, 'play-feature-1024x500.png'))
# 스크린샷: Play 규칙(긴 변 ≤ 짧은 변 × 2) — 780×1688은 2.16배라 양옆에 한지 여백을 붙여 844×1688로
shots = os.path.join(wt, 'docs/app/v3-slice')
for name in ['01-day1-home', '03-word-sheet', '05b-answer', '08-night1', '11-night7-ire', '12-complete']:
    s = Image.open(os.path.join(shots, name + '.png')).convert('RGB')
    w, h = s.size; nw = max(w, (h + 1) // 2)
    corner = s.getpixel((2, 2))
    canvas = Image.new('RGB', (nw, h), corner); canvas.paste(s, ((nw - w) // 2, 0))
    canvas.save(os.path.join(out, 'screens', name + '.png'))
    print(name, s.size, '->', canvas.size)
