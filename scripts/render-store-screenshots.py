#!/usr/bin/env python3
"""
Mongmangi App Store (6.7" 1290x2796) & Google Play Store Screenshot Generator.

Generates 12 RGB PNGs (6 Korean + 6 English) with zero alpha channel:
  docs/release/screenshots/ko/01-first-60s-awakening.png .. 06-privacy-r11-k3.png
  docs/release/screenshots/en/01-first-60s-awakening.png .. 06-privacy-r11-k3.png

Design rules:
  - Authentic Mongmangi hanji (#F7F3EC) & sumi-ink (#1B1A18) & vermilion seal (#B5432F) palette.
  - Uses real hand-drawn character sprite (apps/mobile/assets/android-icon-foreground.png)
    and real sumi-ink landscape washes (apps/mobile/assets/cardbg/*.webp).
  - Dedicated KO / EN font separation with glyph check (zero tofu).
  - Zero banned words (no guilt/streak/penalty/medical/crisis/competitor/exclamation/emoji).
"""

from __future__ import annotations

import math
import os
import random
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_ROOT = ROOT / "docs" / "release" / "screenshots"
ASSETS = ROOT / "apps" / "mobile" / "assets"

W, H = 1290, 2796

# Mongmangi Art Bible Palette
HANJI_TOP = (250, 246, 238)
HANJI_BASE = (247, 243, 236)
HANJI_BOT = (240, 233, 220)
CARD_BG = (252, 249, 243)
CARD_ALT = (243, 237, 226)
LINE_SOFT = (218, 209, 193)
LINE_MID = (194, 183, 166)
INK_DEEP = (27, 26, 24)
INK_CHARCOAL = (44, 42, 38)
INK_MID = (88, 82, 73)
INK_MUTED = (128, 120, 108)
SEAL_RED = (181, 67, 47)
SEAL_SOFT = (241, 224, 219)
NIGHT_TOP = (22, 30, 46)
NIGHT_BOT = (32, 42, 62)
NIGHT_CARD = (30, 39, 58)
NIGHT_LINE = (68, 82, 108)
NIGHT_TEXT = (242, 238, 228)
NIGHT_MUTED = (176, 182, 194)
WARM_GOLD = (196, 165, 114)
SOFT_SAGE = (118, 134, 112)


# ---------------------------------------------------------------------------
# Font Loading (KO & EN separated, verified against missing glyphs)
# ---------------------------------------------------------------------------
def _pick_font(candidates: list[tuple[str, int]], size: int) -> ImageFont.FreeTypeFont:
    for path, idx in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size, index=idx)
    raise FileNotFoundError(f"No usable font found from {candidates}")


def get_fonts(lang: str) -> dict[str, ImageFont.FreeTypeFont]:
    if lang == "ko":
        serif = [
            ("/System/Library/Fonts/Supplemental/AppleMyungjo.ttf", 0),
            ("/System/Library/Fonts/AppleSDGothicNeo.ttc", 6),
        ]
        sans_bold = [("/System/Library/Fonts/AppleSDGothicNeo.ttc", 6)]
        sans_semi = [("/System/Library/Fonts/AppleSDGothicNeo.ttc", 5)]
        sans_reg = [("/System/Library/Fonts/AppleSDGothicNeo.ttc", 0)]
        return {
            "kicker": _pick_font(sans_semi, 30),
            "h1": _pick_font(serif, 80),
            "sub": _pick_font(sans_reg, 38),
            "ui_xl": _pick_font(serif, 50),
            "ui_lg": _pick_font(sans_bold, 38),
            "ui_md": _pick_font(sans_semi, 32),
            "ui_sm": _pick_font(sans_reg, 28),
            "ui_xs": _pick_font(sans_reg, 24),
            "serif_md": _pick_font(serif, 38),
            "serif_sm": _pick_font(serif, 30),
            "clock": _pick_font([("/System/Library/Fonts/Avenir Next.ttc", 5)], 96),
            "seal": _pick_font(serif, 34),
            "seal_sm": _pick_font(serif, 24),
        }
    else:
        serif_bold = [
            ("/System/Library/Fonts/Supplemental/Georgia Bold.ttf", 0),
            ("/System/Library/Fonts/Supplemental/Baskerville.ttc", 1),
        ]
        serif_reg = [
            ("/System/Library/Fonts/Supplemental/Georgia.ttf", 0),
            ("/System/Library/Fonts/Supplemental/Baskerville.ttc", 0),
        ]
        sans_bold = [("/System/Library/Fonts/Avenir Next.ttc", 0)]
        sans_med = [("/System/Library/Fonts/Avenir Next.ttc", 5)]
        sans_reg = [("/System/Library/Fonts/SFNS.ttf", 0), ("/System/Library/Fonts/Avenir Next.ttc", 5)]
        return {
            "kicker": _pick_font(sans_bold, 26),
            "h1": _pick_font(serif_bold, 72),
            "sub": _pick_font(sans_med, 35),
            "ui_xl": _pick_font(serif_reg, 46),
            "ui_lg": _pick_font(sans_bold, 34),
            "ui_md": _pick_font(sans_med, 30),
            "ui_sm": _pick_font(sans_reg, 26),
            "ui_xs": _pick_font(sans_reg, 23),
            "serif_md": _pick_font(serif_reg, 36),
            "serif_sm": _pick_font(serif_reg, 28),
            "clock": _pick_font([("/System/Library/Fonts/Avenir Next.ttc", 5)], 96),
            "seal": _pick_font([("/System/Library/Fonts/Supplemental/AppleMyungjo.ttf", 0)], 34),
            "seal_sm": _pick_font([("/System/Library/Fonts/Supplemental/AppleMyungjo.ttf", 0)], 24),
        }


def assert_glyphs(font: ImageFont.FreeTypeFont, text: str) -> None:
    """Ensure every non-whitespace character renders a real glyph (zero tofu)."""
    for ch in text:
        if ch.isspace():
            continue
        bbox = font.getbbox(ch)
        if bbox is None or (bbox[2] - bbox[0] <= 0 and bbox[3] - bbox[1] <= 0):
            raise ValueError(f"Missing glyph U+{ord(ch):04X} ({ch!r}) in font {font.getname()}")


# ---------------------------------------------------------------------------
# Asset Helpers
# ---------------------------------------------------------------------------
def load_mong_sprite() -> Image.Image:
    im = Image.open(ASSETS / "android-icon-foreground.png").convert("RGBA")
    bbox = im.split()[3].point(lambda v: 255 if v > 12 else 0).getbbox()
    return im.crop(bbox) if bbox else im


def make_sleeping_mong(size: int = 240, body_color=(42, 45, 54, 245)) -> Image.Image:
    """Gentle sleeping Mongmangi silhouette with closed arc eyes and brush tail."""
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = size * 0.52, size * 0.58
    rx, ry = size * 0.30, size * 0.23
    # Soft brush tail curving left
    tail_pts = [
        (cx - rx * 0.85, cy + ry * 0.25),
        (cx - rx * 1.25, cy - ry * 0.10),
        (cx - rx * 1.38, cy - ry * 0.55),
    ]
    d.line(tail_pts, fill=(88, 78, 66, 230), width=max(6, size // 26), joint="curve")
    # Brush tip
    tx, ty = tail_pts[-1]
    d.ellipse((tx - size * 0.05, ty - size * 0.09, tx + size * 0.05, ty + size * 0.04), fill=(36, 36, 36, 235))
    # Pointed ink ears
    ear_l = [(cx - rx * 0.72, cy - ry * 0.45), (cx - rx * 0.56, cy - ry * 1.28), (cx - rx * 0.16, cy - ry * 0.78)]
    ear_r = [(cx + rx * 0.16, cy - ry * 0.78), (cx + rx * 0.56, cy - ry * 1.28), (cx + rx * 0.72, cy - ry * 0.45)]
    d.polygon(ear_l, fill=body_color)
    d.polygon(ear_r, fill=body_color)
    # Soft rounded ink body
    d.rounded_rectangle((cx - rx, cy - ry, cx + rx, cy + ry), radius=int(ry * 0.85), fill=body_color)
    # Closed serene arc eyes
    eye_col = (238, 233, 222, 240)
    ew = int(size * 0.09)
    eh = int(size * 0.05)
    for ex in (cx - rx * 0.38, cx + rx * 0.38):
        d.arc((ex - ew, cy - eh * 0.2, ex + ew, cy + eh * 1.6), start=15, end=165, fill=eye_col, width=max(4, size // 42))
    return im


def load_cardbg_tint(name: str, target_size: tuple[int, int], tint_bg: tuple[int, int, int], strength: float = 0.55) -> Image.Image:
    """Composite a real sumi-ink cardbg onto a warm hanji surface via multiply."""
    src = Image.open(ASSETS / "cardbg" / f"{name}.webp").convert("RGBA")
    # Flatten RGBA over white first so transparent regions are paper-white
    white = Image.new("RGBA", src.size, (255, 255, 255, 255))
    flat = Image.alpha_composite(white, src).convert("RGB")
    # Aspect-fill crop
    tw, th = target_size
    sw, sh = flat.size
    scale = max(tw / sw, th / sh)
    nw, nh = int(sw * scale), int(sh * scale)
    resized = flat.resize((nw, nh), Image.LANCZOS)
    ox = (nw - tw) // 2
    oy = (nh - th) // 2
    cropped = resized.crop((ox, oy, ox + tw, oy + th))
    # Soften intensity toward white before multiplying onto hanji
    white_rgb = Image.new("RGB", target_size, (255, 255, 255))
    softened = Image.blend(white_rgb, cropped, strength)
    base = Image.new("RGB", target_size, tint_bg)
    return ImageChops.multiply(base, softened)


# ---------------------------------------------------------------------------
# Background & Primitive Drawing Utilities
# ---------------------------------------------------------------------------
def make_hanji_canvas(seed: int = 1, wash_name: str | None = None, wash_strength: float = 0.22) -> Image.Image:
    """Create a 1290x2796 warm hanji canvas with subtle paper gradient and fiber texture."""
    # Vertical gradient via 1px strip resize (fast and smooth)
    strip = Image.new("RGB", (1, H))
    sp = strip.load()
    for y in range(H):
        t = y / (H - 1)
        if t < 0.5:
            u = t * 2
            c = tuple(int(HANJI_TOP[i] * (1 - u) + HANJI_BASE[i] * u) for i in range(3))
        else:
            u = (t - 0.5) * 2
            c = tuple(int(HANJI_BASE[i] * (1 - u) + HANJI_BOT[i] * u) for i in range(3))
        sp[0, y] = c
    canvas = strip.resize((W, H), Image.BILINEAR)

    if wash_name:
        wash = load_cardbg_tint(wash_name, (W, H), (255, 255, 255), strength=wash_strength)
        canvas = ImageChops.multiply(canvas, wash)

    # Subtle hanji fibers (deterministic seed)
    rng = random.Random(seed)
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for _ in range(180):
        x = rng.randint(0, W)
        y = rng.randint(0, H)
        ln = rng.randint(18, 85)
        ang = rng.uniform(0, math.pi * 2)
        x2 = x + int(math.cos(ang) * ln)
        y2 = y + int(math.sin(ang) * ln)
        col = (255, 252, 245, rng.randint(20, 42)) if rng.random() > 0.45 else (188, 176, 156, rng.randint(14, 30))
        od.line([(x, y), (x2, y2)], fill=col, width=1)
    return Image.alpha_composite(canvas.convert("RGBA"), overlay)


def draw_shadow_rect(
    canvas: Image.Image,
    box: tuple[int, int, int, int],
    radius: int,
    fill: tuple[int, ...],
    outline: tuple[int, ...] | None = None,
    outline_width: int = 2,
    shadow_offset: tuple[int, int] = (0, 18),
    shadow_blur: int = 28,
    shadow_alpha: int = 34,
) -> None:
    x1, y1, x2, y2 = box
    pad = shadow_blur * 2 + 20
    sw = (x2 - x1) + pad * 2
    sh = (y2 - y1) + pad * 2
    sh_img = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh_img)
    sd.rounded_rectangle(
        (pad, pad, pad + (x2 - x1), pad + (y2 - y1)),
        radius=radius,
        fill=(28, 24, 18, shadow_alpha),
    )
    sh_img = sh_img.filter(ImageFilter.GaussianBlur(shadow_blur))
    canvas.alpha_composite(sh_img, (x1 - pad + shadow_offset[0], y1 - pad + shadow_offset[1]))

    d = ImageDraw.Draw(canvas)
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=outline_width if outline else 0)


def draw_text_centered(
    draw: ImageDraw.ImageDraw,
    cx: float,
    y: float,
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, ...],
) -> tuple[int, int, int, int]:
    assert_glyphs(font, text)
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    tx = int(round(cx - tw / 2 - bbox[0]))
    ty = int(round(y - bbox[1]))
    draw.text((tx, ty), text, font=font, fill=fill)
    return (tx + bbox[0], ty + bbox[1], tx + bbox[2], ty + bbox[3])


def draw_text_left(
    draw: ImageDraw.ImageDraw,
    x: float,
    y: float,
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, ...],
) -> tuple[int, int, int, int]:
    assert_glyphs(font, text)
    bbox = draw.textbbox((0, 0), text, font=font)
    tx = int(round(x - bbox[0]))
    ty = int(round(y - bbox[1]))
    draw.text((tx, ty), text, font=font, fill=fill)
    return (tx + bbox[0], ty + bbox[1], tx + bbox[2], ty + bbox[3])


def draw_seal(canvas: Image.Image, x: int, y: int, size: int, font: ImageFont.FreeTypeFont, char: str = "몽") -> None:
    d = ImageDraw.Draw(canvas)
    d.rounded_rectangle((x, y, x + size, y + size), radius=max(6, size // 8), fill=SEAL_RED)
    assert_glyphs(font, char)
    bbox = d.textbbox((0, 0), char, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    tx = x + (size - tw) / 2 - bbox[0]
    ty = y + (size - th) / 2 - bbox[1] - 1
    d.text((tx, ty), char, font=font, fill=(252, 248, 240))


def draw_header_and_footer(
    canvas: Image.Image,
    fonts: dict[str, ImageFont.FreeTypeFont],
    lang: str,
    kicker: str,
    headline_lines: list[str],
    subtitle_lines: list[str],
) -> None:
    d = ImageDraw.Draw(canvas)

    # Kicker pill
    assert_glyphs(fonts["kicker"], kicker)
    kb = d.textbbox((0, 0), kicker, font=fonts["kicker"])
    kw = kb[2] - kb[0]
    kh = kb[3] - kb[1]
    pill_w = kw + 74
    pill_h = max(54, kh + 26)
    px1 = (W - pill_w) // 2
    py1 = 108
    d.rounded_rectangle(
        (px1, py1, px1 + pill_w, py1 + pill_h),
        radius=pill_h // 2,
        fill=CARD_BG,
        outline=LINE_SOFT,
        width=2,
    )
    # Small vermilion seal dot inside kicker pill
    dot_r = 7
    d.ellipse((px1 + 24, py1 + pill_h // 2 - dot_r, px1 + 24 + dot_r * 2, py1 + pill_h // 2 + dot_r), fill=SEAL_RED)
    draw_text_left(d, px1 + 52, py1 + (pill_h - kh) / 2 - 1, kicker, fonts["kicker"], INK_MID)

    # 2-line editorial serif headline
    y = 200
    line_step = 98 if lang == "ko" else 90
    for line in headline_lines:
        draw_text_centered(d, W / 2, y, line, fonts["h1"], INK_DEEP)
        y += line_step

    # Subtitle
    sub_y = y + 22
    sub_step = 52 if lang == "ko" else 48
    for sline in subtitle_lines:
        draw_text_centered(d, W / 2, sub_y, sline, fonts["sub"], INK_MID)
        sub_y += sub_step

    # Minimal bottom footer
    footer_y = H - 96
    brand = "몽망이 키우기" if lang == "ko" else "Mongmangi: A Drop of Ink"
    assert_glyphs(fonts["ui_sm"], brand)
    bb = d.textbbox((0, 0), brand, font=fonts["ui_sm"])
    bw = bb[2] - bb[0]
    total_w = 34 + 14 + bw
    sx = int((W - total_w) / 2)
    draw_seal(canvas, sx, footer_y - 2, 34, fonts["seal_sm"], "몽")
    draw_text_left(d, sx + 48, footer_y + 2, brand, fonts["ui_sm"], INK_MUTED)


def make_phone_frame(
    canvas: Image.Image,
    x: int,
    y: int,
    w: int,
    h: int,
    screen_img: Image.Image,
    dark_notch: bool = False,
) -> None:
    """Draw a sleek warm-graphite iPhone bezel with soft shadow and rounded screen."""
    bezel = 20
    outer_r = 88
    inner_r = 70
    # Outer shadow & frame
    draw_shadow_rect(
        canvas,
        (x, y, x + w, y + h),
        radius=outer_r,
        fill=(34, 32, 30, 255),
        outline=(68, 64, 58, 255),
        outline_width=3,
        shadow_offset=(0, 32),
        shadow_blur=42,
        shadow_alpha=46,
    )
    # Clip screen image to inner rounded rectangle
    sw, sh = w - bezel * 2, h - bezel * 2
    scr = screen_img.resize((sw, sh), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, sw, sh), radius=inner_r, fill=255)
    canvas.paste(scr, (x + bezel, y + bezel), mask)

    # Dynamic Island pill
    d = ImageDraw.Draw(canvas)
    di_w, di_h = 200, 50
    di_x = x + (w - di_w) // 2
    di_y = y + bezel + 20
    d.rounded_rectangle((di_x, di_y, di_x + di_w, di_y + di_h), radius=25, fill=(20, 20, 20, 255))

    # Home indicator bar
    hi_w, hi_h = 240, 9
    hi_x = x + (w - hi_w) // 2
    hi_y = y + h - bezel - 22
    hi_col = (230, 226, 218, 170) if dark_notch else (40, 38, 35, 95)
    d.rounded_rectangle((hi_x, hi_y, hi_x + hi_w, hi_y + hi_h), radius=5, fill=hi_col)


def draw_ritual_dock(d: ImageDraw.ImageDraw, cx: int, y: int, sw: int, fonts: dict[str, ImageFont.FreeTypeFont], lang: str, active: int = 0) -> None:
    """Minimalist 3-icon ritual dock matching Mongmangi's real app UI."""
    labels = ["먹 갈기", "한 마디", "재우기"] if lang == "ko" else ["Inkstone", "One Word", "Sleep"]
    xs = [cx - int(sw * 0.28), cx, cx + int(sw * 0.28)]
    for i, (ix, lbl) in enumerate(zip(xs, labels)):
        is_act = i == active
        ring_r = 48
        if is_act:
            d.ellipse((ix - ring_r, y - ring_r, ix + ring_r, y + ring_r), fill=(235, 228, 214, 240), outline=LINE_MID, width=2)
        else:
            d.ellipse((ix - ring_r, y - ring_r, ix + ring_r, y + ring_r), fill=(246, 241, 232, 200), outline=LINE_SOFT, width=2)
        col = INK_DEEP if is_act else INK_MUTED
        if i == 0:
            # Inkstone rectangle
            d.rounded_rectangle((ix - 22, y - 15, ix + 22, y + 15), radius=8, outline=col, width=4)
            d.ellipse((ix - 9, y - 5, ix + 9, y + 5), fill=col)
        elif i == 1:
            # Diagonal brush stroke
            d.line([(ix - 18, y + 18), (ix + 16, y - 16)], fill=col, width=5)
            d.polygon([(ix + 10, y - 18), (ix + 22, y - 22), (ix + 18, y - 10)], fill=col)
        else:
            # Water dropper (연적)
            d.ellipse((ix - 17, y - 12, ix + 17, y + 18), outline=col, width=4)
            d.rounded_rectangle((ix - 7, y - 20, ix + 7, y - 11), radius=3, outline=col, width=3)
        draw_text_centered(d, ix, y + 66, lbl, fonts["ui_xs"], INK_CHARCOAL if is_act else INK_MUTED)


def paste_mong(target: Image.Image, mong: Image.Image, cx: int, cy: int, width: int) -> None:
    mw, mh = mong.size
    nh = int(mh * (width / mw))
    resized = mong.resize((width, nh), Image.LANCZOS)
    # Soft floor shadow under Mongmangi
    sh_w, sh_h = int(width * 0.78), max(24, int(nh * 0.16))
    sh = Image.new("RGBA", (sh_w + 40, sh_h + 40), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((20, 20, 20 + sh_w, 20 + sh_h), fill=(48, 42, 34, 48))
    sh = sh.filter(ImageFilter.GaussianBlur(12))
    target.alpha_composite(sh, (cx - (sh_w + 40) // 2, cy + nh // 2 - sh_h // 2 - 14))
    target.alpha_composite(resized, (cx - width // 2, cy - nh // 2))


def draw_pill_badge(
    canvas: Image.Image,
    cx: int,
    cy: int,
    text: str,
    font: ImageFont.FreeTypeFont,
    bg: tuple[int, ...] = CARD_BG,
    fg: tuple[int, ...] = INK_DEEP,
    outline: tuple[int, ...] = LINE_MID,
    dot_color: tuple[int, ...] | None = SEAL_RED,
) -> None:
    d = ImageDraw.Draw(canvas)
    assert_glyphs(font, text)
    bb = d.textbbox((0, 0), text, font=font)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    pad_l = 52 if dot_color else 34
    pw = tw + pad_l + 34
    ph = max(62, th + 30)
    x1, y1 = int(cx - pw / 2), int(cy - ph / 2)
    draw_shadow_rect(
        canvas,
        (x1, y1, x1 + pw, y1 + ph),
        radius=ph // 2,
        fill=bg,
        outline=outline,
        outline_width=2,
        shadow_offset=(0, 10),
        shadow_blur=18,
        shadow_alpha=32,
    )
    d = ImageDraw.Draw(canvas)
    if dot_color:
        d.ellipse((x1 + 22, y1 + ph // 2 - 7, x1 + 36, y1 + ph // 2 + 7), fill=dot_color)
    draw_text_left(d, x1 + pad_l, y1 + (ph - th) / 2 - 1, text, font, fg)


# ---------------------------------------------------------------------------
# Slide 1: First 60s Awakening
# ---------------------------------------------------------------------------
def render_01(lang: str, mong: Image.Image) -> Image.Image:
    fonts = get_fonts(lang)
    canvas = make_hanji_canvas(seed=101, wash_name="yard", wash_strength=0.18)

    if lang == "ko":
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="01  첫 60초 깨어남",
            headline_lines=["하루를 조용히 여는", "수묵 반려"],
            subtitle_lines=["한지 위 먹 한 방울, 손끝이 닿으면 두 눈이 열려요"],
        )
    else:
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="01  FIRST 60 SECONDS",
            headline_lines=["A Quiet Ink Companion", "for Your Day"],
            subtitle_lines=["Touch a drop of ink on hanji paper to open two eyes"],
        )

    # Inner phone screen
    pw, ph = 860, 1820
    sw, sh = pw - 40, ph - 40
    scr = load_cardbg_tint("yard", (sw, sh), HANJI_BASE, strength=0.35).convert("RGBA")
    sd = ImageDraw.Draw(scr)

    # Top-right red seal
    draw_seal(scr, sw - 104, 96, 62, fonts["seal"], "몽")

    # Poetic night title inside screen
    night_lbl = "1번째 밤" if lang == "ko" else "Night 1"
    draw_text_centered(sd, sw / 2, 198, night_lbl, fonts["serif_md"], INK_DEEP)
    guide = (
        "한지 위에 먹 한 방울이 떨어졌어요"
        if lang == "ko"
        else "A single drop of ink rests on hanji paper"
    )
    draw_text_centered(sd, sw / 2, 274, guide, fonts["ui_sm"], INK_MID)

    # Expanding soft concentric awakening ink ripples (true alpha-blended sumi wash)
    rcx, rcy = sw // 2, int(sh * 0.50)
    rip = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rip)
    for rad, alpha, width_px in [(300, 38, 4), (235, 58, 4), (175, 82, 3)]:
        rd.ellipse(
            (rcx - rad, rcy - int(rad * 0.62), rcx + rad, rcy + int(rad * 0.62)),
            outline=(52, 48, 42, alpha),
            width=width_px,
        )
    rip = rip.filter(ImageFilter.GaussianBlur(1.2))
    scr = Image.alpha_composite(scr, rip)
    sd = ImageDraw.Draw(scr)

    # Hand-drawn Mongmangi sprite
    paste_mong(scr, mong, rcx, rcy - 20, width=360)

    # Subtle touch prompt below character
    prompt = "손끝으로 건드려 눈을 열어 보세요" if lang == "ko" else "Touch gently to wake Mongmangi"
    draw_text_centered(sd, sw / 2, rcy + 255, prompt, fonts["ui_sm"], INK_MUTED)

    # Bottom ritual dock
    draw_ritual_dock(sd, sw // 2, sh - 220, sw, fonts, lang, active=0)

    make_phone_frame(canvas, (W - pw) // 2, 565, pw, ph, scr)

    # Floating highlight pill cleanly centered below phone bezel
    badge_txt = "로그인 없이 10초 시작" if lang == "ko" else "No sign-in · Starts in seconds"
    draw_pill_badge(canvas, W // 2, 2475, badge_txt, fonts["ui_sm"])

    return canvas.convert("RGB")


# ---------------------------------------------------------------------------
# Slide 2: Daytime Care (Inkstone, Word, Zero Pressure)
# ---------------------------------------------------------------------------
def render_02(lang: str, mong: Image.Image) -> Image.Image:
    fonts = get_fonts(lang)
    canvas = make_hanji_canvas(seed=202, wash_name="path", wash_strength=0.16)

    if lang == "ko":
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="02  서두르지 않는 교감",
            headline_lines=["부담 없는", "30초 수묵 교감"],
            subtitle_lines=["벼루에 먹을 갈고, 오늘의 한 마디를 천천히 건네요"],
        )
    else:
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="02  GENTLE DAILY CARE",
            headline_lines=["30 Seconds of Gentle Care,", "Zero Pressure"],
            subtitle_lines=["Grind ink on the inkstone and offer one word a day"],
        )

    pw, ph = 860, 1820
    sw, sh = pw - 40, ph - 40
    scr = load_cardbg_tint("path", (sw, sh), HANJI_BASE, strength=0.30).convert("RGBA")
    sd = ImageDraw.Draw(scr)

    draw_seal(scr, sw - 104, 96, 62, fonts["seal"], "몽")
    top_t = "4번째 밤" if lang == "ko" else "Night 4"
    draw_text_centered(sd, sw / 2, 188, top_t, fonts["serif_md"], INK_DEEP)

    # Mongmangi upper stage with petting motion arcs
    mcx, mcy = sw // 2, 520
    for off_y, span in [(-185, 70), (-212, 92)]:
        sd.arc((mcx - span, mcy + off_y, mcx + span, mcy + off_y + 44), start=200, end=340, fill=(138, 126, 108, 175), width=4)
    paste_mong(scr, mong, mcx, mcy, width=320)

    # Bottom sheet (authentic Mongmangi care sheet)
    sheet_top = 805
    sd.rounded_rectangle((0, sheet_top, sw, sh + 40), radius=52, fill=(250, 246, 238, 252), outline=LINE_SOFT, width=2)
    # Grab handle
    sd.rounded_rectangle((sw // 2 - 44, sheet_top + 22, sw // 2 + 44, sheet_top + 31), radius=5, fill=LINE_MID)

    sheet_title = "벼루와 오늘의 한 마디" if lang == "ko" else "Inkstone & Word of the Day"
    draw_text_left(sd, 56, sheet_top + 66, sheet_title, fonts["ui_lg"], INK_DEEP)
    close_lbl = "닫기" if lang == "ko" else "Done"
    draw_text_left(sd, sw - 132, sheet_top + 74, close_lbl, fonts["ui_sm"], INK_MUTED)

    # Card 1: Inkstone Grinding
    c1y = sheet_top + 150
    sd.rounded_rectangle((46, c1y, sw - 46, c1y + 235), radius=28, fill=CARD_ALT, outline=LINE_SOFT, width=2)
    # Drawn inkstone pool
    sd.rounded_rectangle((84, c1y + 52, 232, c1y + 182), radius=34, fill=(44, 42, 39, 255))
    sd.ellipse((104, c1y + 72, 212, c1y + 162), fill=(24, 24, 23, 255), outline=(82, 78, 72, 255), width=3)
    sd.arc((122, c1y + 88, 194, c1y + 146), start=20, end=210, fill=(120, 114, 104, 160), width=3)

    t1 = "먹 갈기" if lang == "ko" else "Grind Ink"
    d1 = "벼루를 누르고 있으면 먹물이 고여요" if lang == "ko" else "Press gently to gather rich ink"
    draw_text_left(sd, 266, c1y + 46, t1, fonts["ui_md"], INK_DEEP)
    draw_text_left(sd, 266, c1y + 98, d1, fonts["ui_xs"], INK_MID)
    # Ink fullness bar (calm, no numbers)
    sd.rounded_rectangle((266, c1y + 152, sw - 86, c1y + 174), radius=11, fill=(224, 215, 199, 255))
    sd.rounded_rectangle((266, c1y + 152, 266 + int((sw - 352) * 0.72), c1y + 174), radius=11, fill=INK_CHARCOAL)

    # Card 2: Word of the day (nature word only, risk-check 1-2 compliant)
    c2y = c1y + 265
    sd.rounded_rectangle((46, c2y, sw - 46, c2y + 255), radius=28, fill=CARD_BG, outline=LINE_MID, width=2)
    w_kicker = "오늘 건넨 한 마디" if lang == "ko" else "Today's Word"
    draw_text_left(sd, 84, c2y + 34, w_kicker, fonts["ui_xs"], INK_MUTED)
    word_val = "바다" if lang == "ko" else "Sea"
    draw_text_left(sd, 84, c2y + 82, word_val, fonts["ui_xl"], INK_DEEP)
    # Subtle underline
    sd.line([(84, c2y + 162), (sw - 86, c2y + 162)], fill=LINE_SOFT, width=2)
    w_note = "글자는 기기 안에서만 읽고 몸짓으로 대답해요" if lang == "ko" else "Read on device only · Answered with motion"
    draw_text_left(sd, 84, c2y + 186, w_note, fonts["ui_xs"], INK_MID)

    # Card 3: Gentle spoonful meal
    c3y = c2y + 285
    sd.rounded_rectangle((46, c3y, sw - 46, c3y + 156), radius=28, fill=CARD_ALT, outline=LINE_SOFT, width=2)
    sd.ellipse((88, c3y + 44, 156, c3y + 112), fill=(166, 158, 146, 255))
    t3 = "한 숟갈 · 맑은 먹" if lang == "ko" else "A Spoonful · Clear Ink"
    d3 = "주지 않아도 똑같이 자라요" if lang == "ko" else "Optional care · Grows just the same"
    draw_text_left(sd, 186, c3y + 38, t3, fonts["ui_md"], INK_DEEP)
    draw_text_left(sd, 186, c3y + 92, d3, fonts["ui_xs"], INK_MID)

    make_phone_frame(canvas, (W - pw) // 2, 565, pw, ph, scr)

    badge_txt = "하루를 걸러도 줄어들지 않아요" if lang == "ko" else "Skipping a day changes nothing"
    draw_pill_badge(canvas, W // 2, 2475, badge_txt, fonts["ui_sm"])

    return canvas.convert("RGB")


# ---------------------------------------------------------------------------
# Slide 3: 9:16 Morning Hanji Postcard Share Card
# ---------------------------------------------------------------------------
def render_03(lang: str, mong: Image.Image) -> Image.Image:
    fonts = get_fonts(lang)
    canvas = make_hanji_canvas(seed=303, wash_name="shore", wash_strength=0.18)

    if lang == "ko":
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="03  9:16 한지 엽서",
            headline_lines=["매일 아침 도착하는", "한지 꿈 엽서"],
            subtitle_lines=["간밤의 꿈을 9:16 엽서로 저장하고 조용히 나눠요"],
        )
    else:
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="03  9:16 HANJI POSTCARD",
            headline_lines=["Morning Hanji Postcards", "to Keep & Share"],
            subtitle_lines=["Save and share 9:16 dream cards without typed words"],
        )

    # Outer gallery mat around 9:16 postcard
    cw, ch = 810, 1440  # exact 9:16 ratio!
    cx1 = (W - cw) // 2
    cy1 = 605

    # Soft stacked background postcard preview (tilted feel via offset card)
    draw_shadow_rect(
        canvas,
        (cx1 - 48, cy1 + 42, cx1 + cw - 48, cy1 + ch + 42),
        radius=36,
        fill=(242, 235, 222, 255),
        outline=LINE_SOFT,
        outline_width=2,
        shadow_offset=(0, 20),
        shadow_blur=28,
        shadow_alpha=24,
    )

    # Main 9:16 postcard surface
    card_img = load_cardbg_tint("shore", (cw, ch), (250, 246, 238), strength=0.68).convert("RGBA")
    cd = ImageDraw.Draw(card_img)

    # Crisp inner hanji border line
    cd.rounded_rectangle((28, 28, cw - 28, ch - 28), radius=24, outline=(196, 186, 168, 210), width=2)

    # Top poetic metadata
    day_kicker = "이레째 아침" if lang == "ko" else "SEVENTH MORNING"
    draw_text_centered(cd, cw / 2, 108, day_kicker, fonts["ui_sm"], INK_MUTED)
    dream_title = "물결이 머문 자리" if lang == "ko" else "Where the Ripples Stayed"
    draw_text_centered(cd, cw / 2, 174, dream_title, fonts["ui_xl"], INK_DEEP)

    # Watercolor dream rings in middle (true alpha-blended sumi wash)
    dcx, dcy = cw // 2, 650
    rip = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rip)
    for rad, w_stroke, alp in [(245, 6, 42), (188, 7, 64), (134, 5, 86)]:
        rd.ellipse((dcx - rad, dcy - int(rad * 0.78), dcx + rad, dcy + int(rad * 0.78)), outline=(56, 60, 68, alp), width=w_stroke)
    rip = rip.filter(ImageFilter.GaussianBlur(1.5))
    card_img = Image.alpha_composite(card_img, rip)
    cd = ImageDraw.Draw(card_img)

    # Peaceful sleeping Mongmangi floating in ink dream
    sleeper = make_sleeping_mong(270, body_color=(36, 38, 44, 242))
    card_img.alpha_composite(sleeper, (dcx - 135, dcy - 140))

    # Bottom caption area of postcard
    poetic_line = (
        "밤새 푼 먹빛이 아침 한지에 남았어요"
        if lang == "ko"
        else "Last night's ink settled softly onto morning paper"
    )
    draw_text_centered(cd, cw / 2, ch - 280, poetic_line, fonts["serif_sm"], INK_CHARCOAL)

    # 7-night progress dots (all 7 softly marked)
    dot_y = ch - 190
    for i in range(7):
        dx = cw // 2 + (i - 3) * 34
        r = 7 if i == 6 else 5
        col = SEAL_RED if i == 6 else INK_MUTED
        cd.ellipse((dx - r, dot_y - r, dx + r, dot_y + r), fill=col)

    # Signature & vermilion chop seal
    sig = "몽망이 · 9:16 한지 엽서" if lang == "ko" else "Mongmangi · 9:16 Hanji Postcard"
    draw_text_left(cd, 64, ch - 118, sig, fonts["ui_xs"], INK_MUTED)
    draw_seal(card_img, cw - 122, ch - 136, 62, fonts["seal"], "몽")

    # Composite main 9:16 postcard with deep gallery shadow
    draw_shadow_rect(
        canvas,
        (cx1, cy1, cx1 + cw, cy1 + ch),
        radius=38,
        fill=(250, 246, 238, 255),
        outline=LINE_MID,
        outline_width=3,
        shadow_offset=(0, 30),
        shadow_blur=42,
        shadow_alpha=50,
    )
    mask = Image.new("L", (cw, ch), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, cw, ch), radius=38, fill=255)
    canvas.paste(card_img, (cx1, cy1), mask)

    # Action bar beneath postcard
    bar_y = cy1 + ch + 86
    btn_w, btn_h = 370, 96
    gap = 34
    bx1 = W // 2 - btn_w - gap // 2
    bx2 = W // 2 + gap // 2

    draw_shadow_rect(canvas, (bx1, bar_y, bx1 + btn_w, bar_y + btn_h), radius=48, fill=INK_DEEP, shadow_offset=(0, 12), shadow_blur=20, shadow_alpha=36)
    draw_shadow_rect(canvas, (bx2, bar_y, bx2 + btn_w, bar_y + btn_h), radius=48, fill=CARD_BG, outline=INK_DEEP, outline_width=3, shadow_offset=(0, 12), shadow_blur=20, shadow_alpha=24)

    d = ImageDraw.Draw(canvas)
    b1_txt = "9:16 엽서 저장" if lang == "ko" else "Save 9:16 Card"
    b2_txt = "한 번에 나누기" if lang == "ko" else "Share in 1 Tap"
    draw_text_centered(d, bx1 + btn_w / 2, bar_y + 30, b1_txt, fonts["ui_md"], (250, 246, 238))
    draw_text_centered(d, bx2 + btn_w / 2, bar_y + 30, b2_txt, fonts["ui_md"], INK_DEEP)

    # Privacy guarantee caption
    priv = (
        "적은 낱말과 개인 시각은 공유 엽서에 남지 않아요"
        if lang == "ko"
        else "Typed words and personal times are left off shared cards"
    )
    draw_text_centered(d, W / 2, bar_y + 138, priv, fonts["ui_sm"], INK_MID)

    return canvas.convert("RGB")


# ---------------------------------------------------------------------------
# Slide 4: Home & Lock Screen Seasonal Widgets (iOS + Android)
# ---------------------------------------------------------------------------
def render_04(lang: str, mong: Image.Image) -> Image.Image:
    fonts = get_fonts(lang)
    canvas = make_hanji_canvas(seed=404, wash_name="field", wash_strength=0.18)

    if lang == "ko":
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="04  홈 · 잠금화면 위젯",
            headline_lines=["홈 화면에서 만나는", "계절의 몽망이"],
            subtitle_lines=["낮과 밤, 계절에 맞춰 바뀌는 iOS · Android 한지 위젯"],
        )
    else:
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="04  HOME & LOCK WIDGETS",
            headline_lines=["Seasonal Widgets on", "Home & Lock Screen"],
            subtitle_lines=["Watch Mongmangi shift gently with day, night, and seasons"],
        )

    # 1) Top iOS Lock Screen Preview Card (deep night indigo)
    lx1, ly1, lx2, ly2 = 110, 615, W - 110, 1135
    draw_shadow_rect(
        canvas,
        (lx1, ly1, lx2, ly2),
        radius=54,
        fill=NIGHT_TOP,
        outline=NIGHT_LINE,
        outline_width=3,
        shadow_offset=(0, 24),
        shadow_blur=36,
        shadow_alpha=46,
    )
    d = ImageDraw.Draw(canvas)
    lock_date = "12월 25일 금요일 · iOS 잠금 화면" if lang == "ko" else "Friday, December 25 · iOS Lock Screen"
    draw_text_centered(d, W / 2, ly1 + 52, lock_date, fonts["ui_sm"], NIGHT_MUTED)
    draw_text_centered(d, W / 2, ly1 + 114, "08:15", fonts["clock"], NIGHT_TEXT)

    # Lock-screen rectangular accessory widget + circular accessory widget
    acc_y = ly1 + 275
    # Rectangular widget (generous width for both KO & EN)
    rx1, rx2 = lx1 + 78, lx1 + 710
    d.rounded_rectangle((rx1, acc_y, rx2, acc_y + 180), radius=34, fill=(44, 55, 78, 220), outline=(92, 108, 138, 180), width=2)
    # Draw small night ripple icon inside lock widget
    d.ellipse((rx1 + 30, acc_y + 34, rx1 + 146, acc_y + 146), fill=(26, 34, 52, 230), outline=(120, 136, 166, 170), width=2)
    d.arc((rx1 + 56, acc_y + 78, rx1 + 82, acc_y + 98), start=15, end=165, fill=NIGHT_TEXT, width=4)
    d.arc((rx1 + 94, acc_y + 78, rx1 + 120, acc_y + 98), start=15, end=165, fill=NIGHT_TEXT, width=4)
    lk_t = "몽망이 · 겨울 아침" if lang == "ko" else "Mongmangi · Winter Dawn"
    lk_s = "7번째 밤 · 고요히 깨어나는 중" if lang == "ko" else "Night 7 · Waking quietly"
    draw_text_left(d, rx1 + 170, acc_y + 46, lk_t, fonts["ui_md"], NIGHT_TEXT)
    draw_text_left(d, rx1 + 170, acc_y + 104, lk_s, fonts["ui_xs"], NIGHT_MUTED)

    # Circular accessory widget (perfectly centered numeral & label)
    ccx, ccy, cr = lx2 - 170, acc_y + 90, 88
    d.ellipse((ccx - cr, ccy - cr, ccx + cr, ccy + cr), fill=(44, 55, 78, 220), outline=(145, 160, 188, 190), width=4)
    d.arc((ccx - cr + 10, ccy - cr + 10, ccx + cr - 10, ccy + cr - 10), start=220, end=70, fill=WARM_GOLD, width=6)
    draw_text_centered(d, ccx, ccy - 42, "7", fonts["ui_xl"], NIGHT_TEXT)
    night_u = "밤" if lang == "ko" else "Nights"
    draw_text_centered(d, ccx, ccy + 24, night_u, fonts["ui_xs"], NIGHT_MUTED)

    # 2) Middle Row: Two 2x2 Square Home Widgets (Day Hanji & Night Water)
    sq_w, sq_h = 505, 505
    gap = 60
    left_x = (W - (sq_w * 2 + gap)) // 2
    right_x = left_x + sq_w + gap
    row2_y = 1205

    # Left 2x2: Spring/Daytime Hanji Widget
    draw_shadow_rect(canvas, (left_x, row2_y, left_x + sq_w, row2_y + sq_h), radius=64, fill=CARD_BG, outline=LINE_SOFT, width=2, shadow_offset=(0, 22), shadow_blur=32, shadow_alpha=36) if False else None
    draw_shadow_rect(
        canvas,
        (left_x, row2_y, left_x + sq_w, row2_y + sq_h),
        radius=64,
        fill=CARD_BG,
        outline=LINE_SOFT,
        outline_width=2,
        shadow_offset=(0, 22),
        shadow_blur=32,
        shadow_alpha=36,
    )
    d = ImageDraw.Draw(canvas)
    # Delicate spring blossom ink dots
    for bx, by, br in [(left_x + 86, row2_y + 92, 10), (left_x + 124, row2_y + 72, 7), (left_x + 412, row2_y + 130, 9)]:
        d.ellipse((bx - br, by - br, bx + br, by + br), fill=(216, 152, 144, 185))
    draw_seal(canvas, left_x + sq_w - 86, row2_y + 38, 46, fonts["seal_sm"], "몽")
    paste_mong(canvas, mong, left_x + sq_w // 2, row2_y + 235, width=240)
    w1_t = "봄 낮 · 몽망이" if lang == "ko" else "Spring Day"
    w1_s = "한지 위에서 쉬는 중" if lang == "ko" else "Resting on hanji"
    draw_text_centered(d, left_x + sq_w / 2, row2_y + 382, w1_t, fonts["ui_md"], INK_DEEP)
    draw_text_centered(d, left_x + sq_w / 2, row2_y + 432, w1_s, fonts["ui_xs"], INK_MUTED)

    # Right 2x2: Night Water Widget
    draw_shadow_rect(
        canvas,
        (right_x, row2_y, right_x + sq_w, row2_y + sq_h),
        radius=64,
        fill=NIGHT_BOT,
        outline=NIGHT_LINE,
        outline_width=2,
        shadow_offset=(0, 22),
        shadow_blur=32,
        shadow_alpha=44,
    )
    d = ImageDraw.Draw(canvas)
    # Crescent moon
    mx, my = right_x + sq_w - 88, row2_y + 78
    d.ellipse((mx - 22, my - 22, mx + 22, my + 22), fill=WARM_GOLD)
    d.ellipse((mx - 10, my - 26, mx + 30, my + 16), fill=NIGHT_BOT)
    # Night ripples
    ncx, ncy = right_x + sq_w // 2, row2_y + 240
    d.ellipse((ncx - 165, ncy - 36, ncx + 165, ncy + 78), outline=(140, 156, 184, 110), width=3)
    d.ellipse((ncx - 115, ncy - 18, ncx + 115, ncy + 58), outline=(165, 180, 206, 130), width=2)
    sl_sq = make_sleeping_mong(230, body_color=(82, 88, 102, 245))
    canvas.alpha_composite(sl_sq, (ncx - 115, ncy - 118))
    w2_t = "밤 물결 · 몽망이" if lang == "ko" else "Night Water"
    w2_s = "간밤의 꿈을 빚는 중" if lang == "ko" else "Dreaming gently"
    draw_text_centered(d, right_x + sq_w / 2, row2_y + 382, w2_t, fonts["ui_md"], NIGHT_TEXT)
    draw_text_centered(d, right_x + sq_w / 2, row2_y + 432, w2_s, fonts["ui_xs"], NIGHT_MUTED)

    # 3) Bottom Wide 4x2 Seasonal Hanji Widget
    wy1 = row2_y + sq_h + 62
    ww, wh = W - 220, 470
    wx1 = 110
    wide_bg = load_cardbg_tint("field", (ww, wh), CARD_BG, strength=0.45).convert("RGBA")
    draw_shadow_rect(
        canvas,
        (wx1, wy1, wx1 + ww, wy1 + wh),
        radius=64,
        fill=CARD_BG,
        outline=LINE_MID,
        outline_width=2,
        shadow_offset=(0, 24),
        shadow_blur=36,
        shadow_alpha=38,
    )
    wmask = Image.new("L", (ww, wh), 0)
    ImageDraw.Draw(wmask).rounded_rectangle((0, 0, ww, wh), radius=64, fill=255)
    canvas.paste(wide_bg, (wx1, wy1), wmask)

    d = ImageDraw.Draw(canvas)
    draw_seal(canvas, wx1 + ww - 96, wy1 + 44, 52, fonts["seal_sm"], "몽")
    paste_mong(canvas, mong, wx1 + 235, wy1 + 250, width=270)

    w3_k = "가을 · 4×2 한지 위젯" if lang == "ko" else "AUTUMN · MEDIUM HANJI WIDGET"
    w3_t = "스물여덟 밤의 기록" if lang == "ko" else "Twenty-Eight Nights"
    w3_s = "14번째 밤 · 억새 바람이 스치는 오후" if lang == "ko" else "Night 14 · Autumn reeds along the paper"
    draw_text_left(d, wx1 + 430, wy1 + 112, w3_k, fonts["ui_xs"], SEAL_RED)
    draw_text_left(d, wx1 + 430, wy1 + 166, w3_t, fonts["ui_xl"], INK_DEEP)
    draw_text_left(d, wx1 + 430, wy1 + 248, w3_s, fonts["ui_sm"], INK_MID)

    # Subtle dot timeline
    for i in range(7):
        dx = wx1 + 440 + i * 38
        dy = wy1 + 340
        d.ellipse((dx - 6, dy - 6, dx + 6, dy + 6), fill=INK_DEEP if i < 4 else LINE_MID)

    # Bottom platform compatibility pills
    pill_y = wy1 + wh + 115
    p1 = "iOS 16.4+ 홈 · 잠금 위젯" if lang == "ko" else "iOS 16.4+ Home & Lock"
    p2 = "Android 2×2 한지 위젯" if lang == "ko" else "Android 2x2 Hanji Widget"
    draw_pill_badge(canvas, W // 2 - 255, pill_y, p1, fonts["ui_sm"])
    draw_pill_badge(canvas, W // 2 + 255, pill_y, p2, fonts["ui_sm"], dot_color=INK_CHARCOAL)

    return canvas.convert("RGB")


# ---------------------------------------------------------------------------
# Slide 5: Organic Sound & Low-Stimulation Haptics
# ---------------------------------------------------------------------------
def render_05(lang: str, mong: Image.Image) -> Image.Image:
    fonts = get_fonts(lang)
    canvas = make_hanji_canvas(seed=505, wash_name="yard", wash_strength=0.14)

    if lang == "ko":
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="05  오가닉 사운드 · 저자극 햅틱",
            headline_lines=["고요를 지키는", "수묵 사운드와 촉감"],
            subtitle_lines=["먹 갈기와 한지 소리 · 모션 줄이기와 무음 모드 존중"],
        )
    else:
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="05  ORGANIC SOUND & HAPTICS",
            headline_lines=["Organic Ink Sound", "& Soft Haptics"],
            subtitle_lines=["Natural inkstone and paper tones with Reduce Motion respect"],
        )

    # Hero Inkstone Acoustic Medallion
    mcx, mcy = W // 2, 1015
    d = ImageDraw.Draw(canvas)
    # Concentric organic acoustic rings
    for r, col, w_s in [
        (375, (206, 195, 178, 130), 3),
        (315, (194, 180, 158, 165), 4),
        (258, (181, 67, 47, 110), 3),
    ]:
        d.ellipse((mcx - r, mcy - r, mcx + r, mcy + r), outline=col, width=w_s)

    # Inner warm-hanji acoustic medallion framed by dark sumi-ink bezel so Mongmangi pops crisply
    ir = 216
    draw_shadow_rect(
        canvas,
        (mcx - ir, mcy - ir, mcx + ir, mcy + ir),
        radius=ir,
        fill=(38, 36, 33, 255),
        outline=(86, 80, 72, 255),
        outline_width=3,
        shadow_offset=(0, 20),
        shadow_blur=34,
        shadow_alpha=46,
    )
    d = ImageDraw.Draw(canvas)
    inner_r = 186
    d.ellipse((mcx - inner_r, mcy - inner_r, mcx + inner_r, mcy + inner_r), fill=CARD_BG, outline=LINE_MID, width=3)
    paste_mong(canvas, mong, mcx, mcy + 8, width=260)

    # 3 Organic Sound & Haptic Studio Cards
    cards_y = 1455
    card_h = 220
    gap = 34
    cx1, cx2 = 104, W - 104

    if lang == "ko":
        items = [
            ("벼루 먹 갈기", "오가닉 마찰음 · 먹이 고이는 속도에 맞춘 잔잔한 울림", [0.3, 0.55, 0.85, 0.65, 0.95, 0.7, 0.45, 0.8, 0.5, 0.35], INK_DEEP),
            ("한지 스침과 붓", "종이 결을 지나가는 부드러운 촉감과 짧은 여운", [0.25, 0.4, 0.6, 0.8, 0.5, 0.7, 0.9, 0.55, 0.35, 0.25], SEAL_RED),
            ("저자극 미세 햅틱", "손끝에만 닿는 절제된 진동 · 과한 효과음 없음", [0.2, 0.35, 0.5, 0.4, 0.65, 0.4, 0.5, 0.35, 0.25, 0.2], SOFT_SAGE),
        ]
    else:
        items = [
            ("Inkstone Grinding", "Organic stone friction paced to how you grind", [0.3, 0.55, 0.85, 0.65, 0.95, 0.7, 0.45, 0.8, 0.5, 0.35], INK_DEEP),
            ("Hanji & Brush Touch", "Soft paper grain resonance with gentle decay", [0.25, 0.4, 0.6, 0.8, 0.5, 0.7, 0.9, 0.55, 0.35, 0.25], SEAL_RED),
            ("Low-Stimulation Haptics", "Subtle tactile pulses without harsh buzzes", [0.2, 0.35, 0.5, 0.4, 0.65, 0.4, 0.5, 0.35, 0.25, 0.2], SOFT_SAGE),
        ]

    for idx, (title, desc, bars, accent) in enumerate(items):
        y1 = cards_y + idx * (card_h + gap)
        draw_shadow_rect(
            canvas,
            (cx1, y1, cx2, y1 + card_h),
            radius=36,
            fill=CARD_BG,
            outline=LINE_SOFT,
            outline_width=2,
            shadow_offset=(0, 14),
            shadow_blur=24,
            shadow_alpha=28,
        )
        d = ImageDraw.Draw(canvas)
        # Left organic waveform graphic
        wf_x = cx1 + 54
        wf_cy = y1 + card_h // 2
        for bi, h_frac in enumerate(bars):
            bh = int(h_frac * 92)
            bx = wf_x + bi * 18
            d.rounded_rectangle((bx, wf_cy - bh // 2, bx + 9, wf_cy + bh // 2), radius=5, fill=accent)

        draw_text_left(d, cx1 + 276, y1 + 52, title, fonts["ui_lg"], INK_DEEP)
        draw_text_left(d, cx1 + 276, y1 + 118, desc, fonts["ui_sm"], INK_MID)

    # Bottom Accessibility & Respect Strip
    resp_y = cards_y + 3 * (card_h + gap) + 30
    draw_shadow_rect(
        canvas,
        (cx1, resp_y, cx2, resp_y + 250),
        radius=42,
        fill=NIGHT_TOP,
        outline=NIGHT_LINE,
        outline_width=2,
        shadow_offset=(0, 18),
        shadow_blur=28,
        shadow_alpha=38,
    )
    d = ImageDraw.Draw(canvas)
    rows = (
        [
            ("모션 줄이기(Reduce Motion) 자동 반영", "켜짐"),
            ("기기 무음 스위치 및 백그라운드 비재생 존중", "켜짐"),
        ]
        if lang == "ko"
        else [
            ("Respects System Reduce Motion", "ON"),
            ("Respects Hardware Silent Switch", "ON"),
        ]
    )
    for r_i, (r_lbl, r_state) in enumerate(rows):
        ry = resp_y + 52 + r_i * 102
        if r_i == 1:
            d.line([(cx1 + 48, resp_y + 126), (cx2 - 48, resp_y + 126)], fill=NIGHT_LINE, width=2)
        draw_text_left(d, cx1 + 52, ry, r_lbl, fonts["ui_md"], NIGHT_TEXT)
        # Clean toggle pill
        tx2 = cx2 - 52
        tx1 = tx2 - 118
        d.rounded_rectangle((tx1, ry - 8, tx2, ry + 48), radius=28, fill=SEAL_RED)
        draw_text_centered(d, (tx1 + tx2) / 2, ry + 6, r_state, fonts["ui_xs"], NIGHT_TEXT)

    return canvas.convert("RGB")


# ---------------------------------------------------------------------------
# Slide 6: Offline-First Privacy & Gentle Presence
# ---------------------------------------------------------------------------
def render_06(lang: str, mong: Image.Image) -> Image.Image:
    fonts = get_fonts(lang)
    canvas = make_hanji_canvas(seed=606, wash_name="path", wash_strength=0.14)

    if lang == "ko":
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="06  오프라인 우선 · 권한 최소화",
            headline_lines=["기록도, 강요도 없이", "내 곁에"],
            subtitle_lines=["기기 안 오프라인 저장 · 로그인과 추적 없이 바로 시작"],
        )
    else:
        draw_header_and_footer(
            canvas, fonts, lang,
            kicker="06  OFFLINE-FIRST · PRIVATE",
            headline_lines=["Offline & Private,", "Always at Your Pace"],
            subtitle_lines=["Stored on your device · No sign-in, no tracking, no pressure"],
        )

    # Top peaceful Mongmangi crest
    ccx, ccy = W // 2, 845
    d = ImageDraw.Draw(canvas)
    d.ellipse((ccx - 190, ccy - 190, ccx + 190, ccy + 190), fill=CARD_BG, outline=LINE_SOFT, width=3)
    paste_mong(canvas, mong, ccx, ccy + 4, width=265)
    draw_seal(canvas, ccx + 128, ccy - 148, 56, fonts["seal"], "몽")

    # 2x2 Bento Grid of Trust & Respect Pillars
    grid_y = 1105
    gw, gh = 516, 510
    gap = 46
    gx_left = (W - (gw * 2 + gap)) // 2
    gx_right = gx_left + gw + gap

    if lang == "ko":
        pillars = [
            ("기기 안 로컬 저장", ["적은 한 마디는 기기 안에서만", "읽고 원문을 저장하지 않아요"], "device"),
            ("권한 요청 0건", ["마이크 · 카메라 · 위치 ·", "추적 권한을 묻지 않아요"], "shield"),
            ("화면을 가리는 광고 없음", ["확률형 뽑기와 에너지 제한,", "재촉하는 알림이 없어요"], "clean"),
            ("돌아오면 반기는 곁", ["달력 날짜가 아니라 함께 잔", "잠으로 세는 스물여덟 밤"], "moon"),
        ]
    else:
        pillars = [
            ("On-Device First", ["Words you type are read locally", "and are not stored on servers"], "device"),
            ("Zero Intrusive Access", ["No microphone, camera,", "location, or ATT tracking"], "shield"),
            ("No Screen-Covering Ads", ["No loot boxes, no energy bars,", "and no pushy reminders"], "clean"),
            ("Always Glad You Came", ["Twenty-eight nights counted", "in shared sleeps, at your pace"], "moon"),
        ]

    for idx, (title, lines, icon_kind) in enumerate(pillars):
        col = idx % 2
        row = idx // 2
        x1 = gx_left if col == 0 else gx_right
        y1 = grid_y + row * (gh + gap)
        draw_shadow_rect(
            canvas,
            (x1, y1, x1 + gw, y1 + gh),
            radius=46,
            fill=CARD_BG,
            outline=LINE_SOFT,
            outline_width=2,
            shadow_offset=(0, 18),
            shadow_blur=28,
            shadow_alpha=30,
        )
        d = ImageDraw.Draw(canvas)
        # Icon medallion
        icx, icy = x1 + 92, y1 + 102
        d.ellipse((icx - 46, icy - 46, icx + 46, icy + 46), fill=SEAL_SOFT if idx == 0 else CARD_ALT, outline=LINE_MID, width=2)
        if icon_kind == "device":
            d.rounded_rectangle((icx - 16, icy - 26, icx + 16, icy + 26), radius=6, outline=SEAL_RED, width=4)
            d.line([(icx - 6, icy + 18), (icx + 6, icy + 18)], fill=SEAL_RED, width=3)
        elif icon_kind == "shield":
            pts = [(icx, icy - 26), (icx + 22, icy - 14), (icx + 18, icy + 10), (icx, icy + 26), (icx - 18, icy + 10), (icx - 22, icy - 14)]
            d.polygon(pts, outline=INK_DEEP, fill=None)
            d.line(pts + [pts[0]], fill=INK_DEEP, width=4, joint="curve")
            d.line([(icx - 9, icy + 1), (icx - 2, icy + 9), (icx + 11, icy - 8)], fill=SEAL_RED, width=4)
        elif icon_kind == "clean":
            d.ellipse((icx - 22, icy - 22, icx + 22, icy + 22), outline=INK_DEEP, width=4)
            d.line([(icx - 14, icy + 14), (icx + 14, icy - 14)], fill=SEAL_RED, width=4)
        else:
            d.ellipse((icx - 20, icy - 20, icx + 20, icy + 20), fill=INK_DEEP)
            d.ellipse((icx - 8, icy - 24, icx + 26, icy + 12), fill=CARD_ALT)

        draw_text_left(d, x1 + 48, y1 + 188, title, fonts["ui_lg"], INK_DEEP)
        ly = y1 + 268
        for ln in lines:
            draw_text_left(d, x1 + 48, ly, ln, fonts["ui_sm"], INK_MID)
            ly += 48

    # Bottom Apple Privacy Manifest & Offline Badge Card
    bot_y = grid_y + 2 * (gh + gap) + 26
    draw_shadow_rect(
        canvas,
        (gx_left, bot_y, gx_right + gw, bot_y + 250),
        radius=44,
        fill=NIGHT_TOP,
        outline=NIGHT_LINE,
        outline_width=2,
        shadow_offset=(0, 18),
        shadow_blur=30,
        shadow_alpha=40,
    )
    d = ImageDraw.Draw(canvas)
    bt1 = "로그인 화면이나 긴 안내 없이 바로 시작해요" if lang == "ko" else "No sign-in screen or long tutorial — just start"
    bt2 = "PrivacyInfo.xcprivacy · NSPrivacyTracking: false · 만 14세 이상" if lang == "ko" else "PrivacyInfo.xcprivacy · NSPrivacyTracking: false · Ages 14+"
    draw_text_centered(d, W / 2, bot_y + 72, bt1, fonts["ui_lg"], NIGHT_TEXT)
    draw_text_centered(d, W / 2, bot_y + 150, bt2, fonts["ui_sm"], NIGHT_MUTED)

    return canvas.convert("RGB")


SLIDES = [
    ("01-first-60s-awakening.png", render_01),
    ("02-daytime-care.png", render_02),
    ("03-morning-postcard.png", render_03),
    ("04-home-lock-widget.png", render_04),
    ("05-organic-sound-haptics.png", render_05),
    ("06-privacy-r11-k3.png", render_06),
]


def main() -> None:
    mong = load_mong_sprite()
    generated = []
    for lang in ("ko", "en"):
        out_dir = OUT_ROOT / lang
        out_dir.mkdir(parents=True, exist_ok=True)
        for filename, fn in SLIDES:
            im = fn(lang, mong)
            assert im.size == (W, H), f"Expected {(W, H)}, got {im.size}"
            assert im.mode == "RGB", f"Expected RGB (no alpha), got {im.mode}"
            out_path = out_dir / filename
            im.save(out_path, format="PNG", optimize=True)
            generated.append((out_path, out_path.stat().st_size))
            print(f"OK {out_path.relative_to(ROOT)} ({im.size[0]}x{im.size[1]} RGB, {out_path.stat().st_size // 1024} KB)")
    print(f"\nGenerated {len(generated)} store screenshots cleanly.")


if __name__ == "__main__":
    main()
