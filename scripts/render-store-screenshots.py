#!/usr/bin/env python3
"""
Mongmangi App Store (6.7" 1290x2796) & Google Play Editorial Screenshot Renderer.

Renders 12 zero-alpha RGB PNGs (6 Korean + 6 English) via headless Chrome (2x Retina)
using real in-app Skia captures (D-04 & App Store 2.3.3 compliant) and exact
MongWidget.swift / state.ts R11 zero-trace widget fidelity:

  docs/release/screenshots/{ko,en}/01-grown-morning.png
  docs/release/screenshots/{ko,en}/02-night-water.png
  docs/release/screenshots/{ko,en}/03-inkstone-word.png
  docs/release/screenshots/{ko,en}/04-hanji-postcard.png
  docs/release/screenshots/{ko,en}/05-quiet-widget.png
  docs/release/screenshots/{ko,en}/06-offline-private.png

Safety:
  - Uses isolated Chrome temp profile (/tmp/mong-render-profile) and always removes it on exit.
  - Zero GUI windows (--headless=new).
  - Flattens every output PNG to strict RGB (no alpha channel) at exact 1290x2796.
"""

from __future__ import annotations

import base64
import html
import io
import math
import shutil
import subprocess
import tempfile
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT_ROOT = ROOT / "docs" / "release" / "screenshots"
ASSETS = ROOT / "apps" / "mobile" / "assets"
DOCS_APP = ROOT / "docs" / "app"

CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
CHROME_PROFILE = Path("/tmp/mong-render-profile")

TARGET_W, TARGET_H = 1290, 2796
CSS_W, CSS_H = 645, 1398  # Rendered at --force-device-scale-factor=2 -> 1290x2796

# === COPY_START ===
SLIDE_COPY = {
    "01-grown-morning.png": {
        "ko": {
            "h1": ["보들보들 한옥 서실", "털실 몽망이"],
            "sub": "낮엔 다정하게 놀고 밤엔 고요히 함께 잠들어요",
        },
        "en": {
            "h1": ["Soft Wool Companion", "in a Hanok Study"],
            "sub": "Play gently by day, rest quietly together by night",
        },
    },
    "02-night-water.png": {
        "ko": {
            "h1": ["밤 아홉 시부턴", "단둘의 고요"],
            "sub": "밤엔 방문과 알림을 쉬고 잔잔한 서실에서 잠들어요",
        },
        "en": {
            "h1": ["Quiet Nights from", "Nine Until Dawn"],
            "sub": "Visits pause at night for one quiet word by moonlight",
        },
    },
    "03-inkstone-word.png": {
        "ko": {
            "h1": ["뭉실단 친구들의", "낮 서실 방문"],
            "sub": "폭솜·졸구·뽀귄·도톨령이 작은 선물을 들고 와요",
        },
        "en": {
            "h1": ["Daytime Visits from", "Four Cozy Friends"],
            "sub": "Poksom, Jolgu, Ppogwin, and Dotolryeong bring tiny gifts",
        },
    },
    "04-hanji-postcard.png": {
        "ko": {
            "h1": ["낮 먹빛이 번지는", "아침 한지 엽서"],
            "sub": "다섯 빛깔 먹물과 간밤 꿈이 세로 한지 엽서로 남아요",
            "footer": "9:16 한지 꿈 엽서 · mongmang.ink",
        },
        "en": {
            "h1": ["Daylight Ink Tints", "Your Morning Card"],
            "sub": "Five ink shades and last night’s dream on vertical hanji",
            "footer": "9:16 Hanji Postcard · mongmang.ink",
        },
    },
    # === WIDGET_COPY_START ===
    "05-quiet-widget.png": {
        "ko": {
            "h1": ["간식 한 조각과", "서른 초 숨고르기"],
            "sub": "곶감·약과·유자차 건네고 서실 위젯으로 하루를 이어가요",
            "weekday": "목요일",
            "name": "몽망이",
            "note_asleep": "밤물 위에서 쉬어요",
            "note_morning": "아침 한지 결",
            "note_evening": "저녁 먹빛이 스며요",
            "caption": "곶감 · 약과 · 유자차 · 먹물 원 숨고르기 · 한지 위젯",
        },
        "en": {
            "h1": ["One Tap for Snacks", "and Gentle Care"],
            "sub": "Share persimmon, yakgwa, yuja tea, or a quiet thirty-second pause",
            "weekday": "Thursday",
            "name": "Mongmangi",
            "note_asleep": "Quiet ink at rest",
            "note_morning": "Morning hanji",
            "note_evening": "Evening ink settles",
            "caption": "Snacks · Thirty-Second Ink Ring · Quiet Hanji Widget",
        },
    },
    # === WIDGET_COPY_END ===
    "06-offline-private.png": {
        "ko": {
            "h1": ["하루 쉬어도 그대로인", "스물여덟 밤"],
            "sub": "로그인과 점수 없이 언제든 같은 자리에서 기다려요",
            "trust": "로그인·추적 없음 · 마이크·카메라·위치 권한 0",
        },
        "en": {
            "h1": ["Skip a Day.", "Nothing Resets Here."],
            "sub": "Twenty-eight nights at your pace with no sign-in or scores",
            "trust": "No Accounts · No Tracking · Offline First",
        },
    },
}
# === COPY_END ===


# ---------------------------------------------------------------------------
# Real Capture Helpers (seamlessly mask dev-only bottom-left DEV pill)
# ---------------------------------------------------------------------------
def _to_data_uri(img: Image.Image, fmt: str = "PNG") -> str:
    buf = io.BytesIO()
    img.save(buf, format=fmt, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    mime = "image/png" if fmt.upper() == "PNG" else "image/jpeg"
    return f"data:{mime};base64,{b64}"


def _clean_dev_pill(im: Image.Image) -> None:
    """In-place cosine-feathered Gaussian mask over the bottom-left debug-only DEV pill."""
    w, h = im.size
    inner_w = max(116, int(w * 0.155))
    inner_h = max(92, int(h * 0.056))
    feather = max(24, int(w * 0.036))
    bw = inner_w + feather
    bh = inner_h + feather
    if bw * 2 < w and bh < h:
        orig_patch = im.crop((0, h - bh, bw, h))
        mirror_patch = (
            im.crop((w - bw, h - bh, w, h))
            .transpose(Image.FLIP_LEFT_RIGHT)
            .filter(ImageFilter.GaussianBlur(radius=1.4))
        )
        mask = Image.new("L", (bw, bh), 255)
        mp = mask.load()
        for y in range(bh):
            ty = 1.0 if y >= feather else 0.5 * (1.0 - math.cos(math.pi * y / feather))
            for x in range(bw):
                tx = 1.0 if x < inner_w else 0.5 * (1.0 + math.cos(math.pi * (x - inner_w) / feather))
                mp[x, y] = int(round(255 * tx * ty))
        blended = Image.composite(mirror_patch, orig_patch, mask)
        im.paste(blended, (0, h - bh))


def _erase_rect_vertical_blend(im: Image.Image, box: tuple[int, int, int, int], pad_x: int = 10) -> None:
    """Seamlessly clear a small UI label strip by vertically interpolating clean rows above/below."""
    x0, y0, x1, y1 = box
    w, h = im.size
    x0 = max(0, x0)
    x1 = min(w, x1)
    y0 = max(4, y0)
    y1 = min(h - 4, y1)
    px = im.load()
    span = max(1, y1 - y0)
    for x in range(x0, x1):
        # Average 3 clean rows immediately above and below the text box
        tr = tg = tb = br = bg = bb = 0
        for k in range(1, 4):
            r, g, b = px[x, y0 - k]
            tr += r; tg += g; tb += b
            r, g, b = px[x, y1 + k]
            br += r; bg += g; bb += b
        tr /= 3.0; tg /= 3.0; tb /= 3.0
        br /= 3.0; bg /= 3.0; bb /= 3.0
        # Horizontal cosine feather near left/right edges of the patch
        if x - x0 < pad_x:
            wx = 0.5 * (1.0 - math.cos(math.pi * (x - x0) / pad_x))
        elif x1 - 1 - x < pad_x:
            wx = 0.5 * (1.0 - math.cos(math.pi * (x1 - 1 - x) / pad_x))
        else:
            wx = 1.0
        for y in range(y0, y1):
            t = (y - y0) / span
            nr = tr * (1.0 - t) + br * t
            ng = tg * (1.0 - t) + bg * t
            nb = tb * (1.0 - t) + bb * t
            or_, og_, ob_ = px[x, y]
            px[x, y] = (
                int(round(or_ * (1.0 - wx) + nr * wx)),
                int(round(og_ * (1.0 - wx) + ng * wx)),
                int(round(ob_ * (1.0 - wx) + nb * wx)),
            )


def load_real_screen(rel_path: str, clean_dev_badge: bool = False) -> str:
    """Load a genuine in-app Skia capture and smoothly mask the debug-only bottom-left DEV pill."""
    im = Image.open(ROOT / rel_path).convert("RGB")
    if clean_dev_badge:
        _clean_dev_pill(im)
    return _to_data_uri(im, "PNG")


def load_en_night_screen() -> str:
    """Preserve the real Skia sleeping canvas from 05-after-sleep-water.png while clearing KO UI labels for en.ts localization."""
    im = Image.open(ROOT / "docs/app/v8-three-tools/05-after-sleep-water.png").convert("RGB")
    _clean_dev_pill(im)
    # Clear only the 4 Korean text strips (1번째 밤, 먹 갈기, 한 마디, 재우기) — icons & sleeping Mongmangi untouched.
    for box in (
        (312, 168, 468, 222),
        (98, 1474, 212, 1520),
        (336, 1474, 444, 1520),
        (568, 1474, 676, 1520),
    ):
        _erase_rect_vertical_blend(im, box, pad_x=10)
    return _to_data_uri(im, "PNG")


def load_wash_data_uri(cardbg_name: str, bg_rgb: tuple[int, int, int], strength: float) -> str:
    """Multiply a genuine cardbg sumi-ink landscape onto the slide background color."""
    src = Image.open(ASSETS / "cardbg" / f"{cardbg_name}.webp").convert("RGBA")
    white = Image.new("RGBA", src.size, (255, 255, 255, 255))
    flat = Image.alpha_composite(white, src).convert("RGB")
    resized = flat.resize((645, 806), Image.LANCZOS)
    softened = Image.blend(Image.new("RGB", resized.size, (255, 255, 255)), resized, strength)
    base = Image.new("RGB", resized.size, bg_rgb)
    out = ImageChops.multiply(base, softened)
    return _to_data_uri(out, "JPEG")


def load_dark_mist_uri(cardbg_name: str) -> str:
    """Create a deep indigo sumi-mist wallpaper from real shore.webp for the iOS Lock Screen."""
    src = Image.open(ASSETS / "cardbg" / f"{cardbg_name}.webp").convert("L").resize((600, 420), Image.LANCZOS)
    # Invert subtle mountain ink into misty moonlight streaks over deep indigo
    px = src.load()
    out = Image.new("RGB", src.size)
    op = out.load()
    for y in range(src.size[1]):
        t = y / max(1, src.size[1] - 1)
        for x in range(src.size[0]):
            ink = (255 - px[x, y]) / 255.0
            r = int(17 + t * 14 + ink * 28)
            g = int(23 + t * 18 + ink * 36)
            b = int(37 + t * 22 + ink * 52)
            op[x, y] = (min(255, r), min(255, g), min(255, b))
    return _to_data_uri(out, "JPEG")


# ---------------------------------------------------------------------------
# Exact MongSumiMotifView SVG (1:1 fidelity to MongWidget.swift)
# ---------------------------------------------------------------------------
def mong_widget_svg(state: str, dark: bool, accented: bool, size: int) -> str:
    if accented:
        body = "rgba(255,255,255,0.92)"
        rim = "rgba(255,255,255,0.45)"
        eye = "rgba(20,26,38,0.88)"
        halo = "rgba(255,255,255,0.14)"
    elif dark:
        body = "#383530"
        rim = "rgba(217,199,166,0.75)"
        eye = "#ECE7D8"
        halo = "rgba(115,125,161,0.28)"
    else:
        body = "#262524"
        rim = "none"
        eye = "#F0E8D9"
        halo = "rgba(140,130,115,0.20)"

    tail_rot = 34 if state == "asleep" else 22
    if state == "asleep":
        eyes = (
            f'<rect x="33" y="53.5" width="12" height="2.6" rx="1.3" fill="{eye}"/>'
            f'<rect x="55" y="53.5" width="12" height="2.6" rx="1.3" fill="{eye}"/>'
        )
    elif state == "sleepy":
        eyes = (
            f'<rect x="34" y="53" width="10.5" height="3.2" rx="1.6" fill="{eye}"/>'
            f'<rect x="55.5" y="53" width="10.5" height="3.2" rx="1.6" fill="{eye}"/>'
        )
    else:
        eyes = (
            f'<circle cx="40" cy="54" r="4.6" fill="{eye}"/>'
            f'<circle cx="60" cy="54" r="4.6" fill="{eye}"/>'
        )

    stroke_attr = f'stroke="{rim}" stroke-width="1.4"' if rim != "none" else ""
    return f"""<svg width="{size}" height="{size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="50" cy="83" rx="41" ry="9.5" fill="{halo}"/>
      <g transform="rotate({tail_rot} 77 54)">
        <rect x="70" y="34" width="14" height="38" rx="7" fill="{body}"/>
      </g>
      <g transform="rotate(-12 37 28)">
        <rect x="31" y="15" width="13" height="25" rx="6.5" fill="{body}"/>
      </g>
      <g transform="rotate(12 63 28)">
        <rect x="56" y="15" width="13" height="25" rx="6.5" fill="{body}"/>
      </g>
      <rect x="14" y="26" width="72" height="56" rx="28" fill="{body}" {stroke_attr}/>
      {eyes}
    </svg>"""


# ---------------------------------------------------------------------------
# Shared Editorial HTML Shell
# ---------------------------------------------------------------------------
def base_css(lang: str, dark_theme: bool) -> str:
    if lang == "ko":
        serif_font = "'AppleMyungjo', 'Nanum Myeongjo', 'Batang', serif"
        sans_font = "'Apple SD Gothic Neo', -apple-system, sans-serif"
        h1_size = "43px"
        h1_lh = "1.24"
        h1_track = "-0.025em"
        sub_size = "18.5px"
    else:
        serif_font = "'Georgia', 'Baskerville', 'Iowan Old Style', serif"
        sans_font = "'Avenir Next', -apple-system, BlinkMacSystemFont, sans-serif"
        h1_size = "39px"
        h1_lh = "1.18"
        h1_track = "-0.02em"
        sub_size = "17.5px"

    if dark_theme:
        bg_grad = "linear-gradient(180deg, #0D121B 0%, #121926 52%, #192233 100%)"
        h1_col = "#F4EFE5"
        sub_col = "rgba(224, 218, 206, 0.78)"
        device_border = "rgba(255,255,255,0.16)"
        device_shell = "linear-gradient(145deg, #2B3242 0%, #171B24 55%, #0E1117 100%)"
        device_shadow = "0 46px 96px rgba(0,0,0,0.68), 0 18px 36px rgba(0,0,0,0.45), 0 0 80px rgba(132,158,205,0.10)"
    else:
        bg_grad = "linear-gradient(180deg, #F8F4EC 0%, #F2EBDE 58%, #E8DFCE 100%)"
        h1_col = "#1A1917"
        sub_col = "#5B544A"
        device_border = "rgba(255,255,255,0.38)"
        device_shell = "linear-gradient(145deg, #32302C 0%, #1C1B19 60%, #121110 100%)"
        device_shadow = "0 42px 84px rgba(34,28,18,0.24), 0 16px 32px rgba(34,28,18,0.14), 0 3px 10px rgba(34,28,18,0.08)"

    return f"""
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    html, body {{
      width: {CSS_W}px;
      height: {CSS_H}px;
      overflow: hidden;
      background: {bg_grad};
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
      font-family: {sans_font};
    }}
    .page {{
      position: relative;
      width: {CSS_W}px;
      height: {CSS_H}px;
      display: flex;
      flex-direction: column;
      align-items: center;
      overflow: hidden;
    }}
    .wash {{
      position: absolute;
      left: 0;
      bottom: 0;
      width: {CSS_W}px;
      height: 806px;
      object-fit: cover;
      opacity: 0.42;
      pointer-events: none;
      mix-blend-mode: multiply;
      -webkit-mask-image: linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.72) 48%, rgba(0,0,0,0.95) 100%);
    }}
    .paper-grain {{
      position: absolute;
      inset: 0;
      pointer-events: none;
      background-image:
        radial-gradient(circle at 18% 12%, rgba(255,255,255,0.34), transparent 46%),
        radial-gradient(circle at 82% 84%, rgba(164,148,124,0.12), transparent 52%);
    }}
    .night-glow {{
      position: absolute;
      width: 560px;
      height: 560px;
      left: 42px;
      top: 410px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(132,162,216,0.14) 0%, rgba(132,162,216,0.04) 48%, transparent 72%);
      pointer-events: none;
    }}
    .header {{
      position: relative;
      z-index: 5;
      width: 100%;
      padding: 78px 44px 0 44px;
      text-align: center;
    }}
    .h1 {{
      font-family: {serif_font};
      font-size: {h1_size};
      font-weight: 700;
      line-height: {h1_lh};
      letter-spacing: {h1_track};
      color: {h1_col};
      word-break: keep-all;
    }}
    .sub {{
      margin-top: 18px;
      font-family: {sans_font};
      font-size: {sub_size};
      font-weight: 400;
      line-height: 1.45;
      letter-spacing: -0.01em;
      color: {sub_col};
      word-break: keep-all;
    }}
    .stage {{
      position: relative;
      z-index: 4;
      flex: 1;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }}
    /* Sleek Apple iPhone 16 Pro editorial device frame */
    .phone {{
      position: relative;
      width: 442px;
      height: 976px;
      padding: 12px;
      border-radius: 58px;
      background: {device_shell};
      box-shadow: {device_shadow}, inset 0 0 0 1.5px {device_border};
    }}
    .phone-screen {{
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: 47px;
      overflow: hidden;
      background: #EFE8DA;
      display: flex;
      flex-direction: column;
    }}
    .phone-screen.dark {{
      background: #141B29;
    }}
    .safe-top {{
      flex: 0 0 42px;
      width: 100%;
    }}
    .safe-bottom {{
      flex: 0 0 22px;
      width: 100%;
    }}
    .phone-screen img.capture {{
      flex: 1 1 auto;
      width: 100%;
      min-height: 0;
      object-fit: contain;
      object-position: center top;
      display: block;
    }}
    .status-bar {{
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 44px;
      padding: 13px 26px 0 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      z-index: 6;
      pointer-events: none;
    }}
    .status-time {{
      font-family: -apple-system, 'SF Pro Text', sans-serif;
      font-size: 13.5px;
      font-weight: 600;
      letter-spacing: -0.01em;
      color: #1A1917;
    }}
    .status-bar.light .status-time {{ color: #F2ECE0; }}
    .dynamic-island {{
      position: absolute;
      top: 11px;
      left: 50%;
      transform: translateX(-50%);
      width: 104px;
      height: 28px;
      border-radius: 16px;
      background: #0D0D0D;
      z-index: 7;
    }}
    .status-icons {{
      display: flex;
      align-items: center;
      gap: 5px;
    }}
    .home-bar {{
      position: absolute;
      bottom: 9px;
      left: 50%;
      transform: translateX(-50%);
      width: 132px;
      height: 4.5px;
      border-radius: 3px;
      background: rgba(26, 25, 23, 0.28);
      z-index: 7;
    }}
    .home-bar.light {{
      background: rgba(242, 236, 224, 0.42);
    }}
    """


def status_icons_svg(light: bool) -> str:
    col = "#F2ECE0" if light else "#1A1917"
    return f"""
      <svg width="16" height="11" viewBox="0 0 16 11" fill="none">
        <rect x="0.5" y="7" width="2.4" height="3.5" rx="0.8" fill="{col}"/>
        <rect x="4.5" y="5" width="2.4" height="5.5" rx="0.8" fill="{col}"/>
        <rect x="8.5" y="2.8" width="2.4" height="7.7" rx="0.8" fill="{col}"/>
        <rect x="12.5" y="0.5" width="2.4" height="10" rx="0.8" fill="{col}"/>
      </svg>
      <svg width="22" height="11" viewBox="0 0 22 11" fill="none">
        <rect x="0.7" y="1.2" width="18" height="8.6" rx="2.4" stroke="{col}" stroke-opacity="0.55" stroke-width="1.1"/>
        <rect x="2.2" y="2.7" width="13.5" height="5.6" rx="1.2" fill="{col}"/>
        <rect x="19.6" y="3.7" width="1.6" height="3.6" rx="0.8" fill="{col}" fill-opacity="0.55"/>
      </svg>
    """


def phone_markup(
    screen_uri: str,
    dark: bool = False,
    extra_style: str = "",
    object_pos: str = "center top",
    safe_bg: str = "",
    safe_bottom_bg: str = "",
    capture_fit: str = "contain",
) -> str:
    cls = "dark" if dark else ""
    sb_cls = "light" if dark else ""
    top_bg = safe_bg or ("#141B29" if dark else "#EFE8DA")
    bot_bg = safe_bottom_bg or top_bg
    return f"""
      <div class="phone" style="{extra_style}">
        <div class="phone-screen {cls}" style="background: {bot_bg};">
          <div class="status-bar {sb_cls}">
            <span class="status-time">9:41</span>
            <div class="status-icons">{status_icons_svg(dark)}</div>
          </div>
          <div class="dynamic-island"></div>
          <div class="safe-top" style="background: {top_bg};"></div>
          <img class="capture" src="{screen_uri}" style="object-fit: {capture_fit}; object-position: {object_pos};" alt=""/>
          <div class="safe-bottom" style="background: {bot_bg};"></div>
          <div class="home-bar {sb_cls}"></div>
        </div>
      </div>
    """


def header_html(copy: dict) -> str:
    h1_html = "<br/>".join(html.escape(line) for line in copy["h1"])
    sub_html = html.escape(copy["sub"])
    return f"""
      <header class="header">
        <h1 class="h1">{h1_html}</h1>
        <p class="sub">{sub_html}</p>
      </header>
    """


# ---------------------------------------------------------------------------
# Slide Builders (6 editorial templates)
# ---------------------------------------------------------------------------
def load_plush_rgba_uri(rel_path: str) -> str:
    """Load a transparent 3D plush PNG as a data URI (Poksom is NEVER flipped horizontally)."""
    im = Image.open(ROOT / rel_path).convert("RGBA")
    return _to_data_uri(im, "PNG")


def build_s1(lang: str) -> str:
    copy = SLIDE_COPY["01-grown-morning.png"][lang]
    wash = load_wash_data_uri("yard", (247, 242, 232), 0.30)
    scr = load_real_screen(f"docs/app/v2-store-screens/{lang}/01-day-study-home.png")
    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, False)}</style></head>
    <body><div class="page">
      <div class="paper-grain"></div>
      <img class="wash" src="{wash}" alt=""/>
      {header_html(copy)}
      <main class="stage" style="padding-top: 12px; padding-bottom: 34px;">
        {phone_markup(scr, dark=False, safe_bg="#F7F2E8", capture_fit="cover")}
      </main>
    </div></body></html>"""


def build_s2(lang: str) -> str:
    copy = SLIDE_COPY["02-night-water.png"][lang]
    scr = load_real_screen(f"docs/app/v2-store-screens/{lang}/02-night-home.png")
    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, True)}</style></head>
    <body><div class="page">
      <div class="night-glow"></div>
      {header_html(copy)}
      <main class="stage" style="padding-top: 12px; padding-bottom: 34px;">
        {phone_markup(scr, dark=True, safe_bg="#141A2C", capture_fit="cover")}
      </main>
    </div></body></html>"""


def build_s3(lang: str) -> str:
    copy = SLIDE_COPY["03-inkstone-word.png"][lang]
    wash = load_wash_data_uri("path", (247, 242, 232), 0.28)
    scr = load_real_screen(f"docs/app/v2-store-screens/{lang}/03-day-walk-mungsil.png")
    poksom = load_plush_rgba_uri("apps/mobile/assets/plush/friends/poksom-welcome.png")
    ppogwin = load_plush_rgba_uri("apps/mobile/assets/plush/friends/ppogwin-welcome.png")
    extra_css = """
    .friend-float {
      position: absolute;
      z-index: 8;
      pointer-events: none;
      filter: drop-shadow(0 16px 24px rgba(34, 24, 14, 0.24));
    }
    .friend-float.poksom {
      left: 16px;
      bottom: 42px;
      width: 112px;
      height: 112px;
    }
    .friend-float.ppogwin {
      right: 18px;
      bottom: 52px;
      width: 98px;
      height: 98px;
    }
    """
    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, False)}{extra_css}</style></head>
    <body><div class="page">
      <div class="paper-grain"></div>
      <img class="wash" src="{wash}" alt=""/>
      {header_html(copy)}
      <main class="stage" style="padding-top: 12px; padding-bottom: 24px;">
        {phone_markup(scr, dark=False, safe_bg="#F7F2E8", capture_fit="cover")}
        <img class="friend-float poksom" src="{poksom}" alt=""/>
        <img class="friend-float ppogwin" src="{ppogwin}" alt=""/>
      </main>
    </div></body></html>"""


def build_s4(lang: str) -> str:
    copy = SLIDE_COPY["04-hanji-postcard.png"][lang]
    wash = load_wash_data_uri("shore", (247, 242, 232), 0.30)
    mood_scr = load_real_screen(f"docs/app/v2-store-screens/{lang}/04-day-mood-ink.png")
    morning_scr = load_real_screen(f"docs/app/v2-store-screens/{lang}/05-morning-scroll.png")

    extra_css = """
    .duo-wrap {
      position: relative;
      width: 645px;
      height: 910px;
      margin-top: 6px;
    }
    .duo-card {
      position: absolute;
      border-radius: 40px;
      padding: 10px;
      background: linear-gradient(145deg, #32302C 0%, #1C1B19 60%, #121110 100%);
      box-shadow: 0 34px 72px rgba(24, 20, 14, 0.32), 0 12px 26px rgba(24, 20, 14, 0.16);
    }
    .duo-card-inner {
      width: 100%;
      height: 100%;
      border-radius: 31px;
      overflow: hidden;
      background: #F7F2E8;
    }
    .duo-card img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center top;
      display: block;
    }
    .duo-card.back {
      width: 310px;
      height: 672px;
      left: 28px;
      top: 122px;
      transform: rotate(-5deg);
      z-index: 1;
    }
    .duo-card.front {
      width: 392px;
      height: 848px;
      left: 214px;
      top: 26px;
      transform: rotate(2deg);
      z-index: 3;
      box-shadow: 0 44px 92px rgba(20, 17, 12, 0.38), 0 18px 36px rgba(20, 17, 12, 0.20);
    }
    .gallery-caption {
      margin-top: 18px;
      padding: 12px 24px;
      border-radius: 999px;
      background: rgba(252, 249, 243, 0.88);
      border: 1px solid rgba(196, 186, 168, 0.78);
      font-size: 14.5px;
      font-weight: 500;
      color: #4A433B;
      letter-spacing: 0.01em;
      box-shadow: 0 8px 22px rgba(34, 28, 18, 0.08);
    }
    """
    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, False)}{extra_css}</style></head>
    <body><div class="page">
      <div class="paper-grain"></div>
      <img class="wash" src="{wash}" alt=""/>
      {header_html(copy)}
      <main class="stage" style="justify-content: flex-start; padding-top: 14px;">
        <div class="duo-wrap">
          <div class="duo-card back"><div class="duo-card-inner"><img src="{mood_scr}" alt=""/></div></div>
          <div class="duo-card front"><div class="duo-card-inner"><img src="{morning_scr}" alt=""/></div></div>
        </div>
        <div class="gallery-caption">{html.escape(copy["footer"])}</div>
      </main>
    </div></body></html>"""


def build_s5(lang: str) -> str:
    copy = SLIDE_COPY["05-quiet-widget.png"][lang]
    wash = load_wash_data_uri("field", (247, 242, 232), 0.26)
    care_scr = load_real_screen(f"docs/app/v2-store-screens/{lang}/06-day-care-breath.png")
    serif = "'AppleMyungjo', 'Nanum Myeongjo', serif" if lang == "ko" else "'Georgia', 'Baskerville', serif"
    svg_small_day = mong_widget_svg("awake", dark=False, accented=False, size=70)
    svg_small_night = mong_widget_svg("asleep", dark=True, accented=False, size=70)

    extra_css = f"""
    .hybrid-wrap {{
      position: relative;
      width: 560px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 18px;
      margin-top: 10px;
    }}
    .care-frame {{
      width: 424px;
      height: 706px;
      padding: 10px;
      border-radius: 50px;
      background: linear-gradient(145deg, #32302C 0%, #1C1B19 60%, #121110 100%);
      box-shadow: 0 32px 68px rgba(34, 28, 18, 0.24), 0 12px 24px rgba(34, 28, 18, 0.14);
    }}
    .care-inner {{
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: 40px;
      overflow: hidden;
      background: #F7F2E8;
    }}
    .care-inner img {{
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center top;
      display: block;
    }}
    .widget-duo {{
      width: 548px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
    }}
    .w-card {{
      position: relative;
      height: 196px;
      border-radius: 32px;
      padding: 18px 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      box-shadow: 0 20px 42px rgba(34, 28, 18, 0.16), 0 6px 14px rgba(34, 28, 18, 0.09);
    }}
    .w-card.hanji {{
      background: #EFE8DA;
      border: 1.5px solid rgba(196, 186, 168, 0.78);
    }}
    .w-card.night {{
      background: #181C28;
      border: 1.5px solid rgba(120, 134, 162, 0.32);
    }}
    .seal-dot {{
      position: absolute;
      top: 18px;
      right: 18px;
      width: 10px;
      height: 10px;
      border-radius: 3px;
      background: #B83B22;
    }}
    .w-name {{
      font-family: {serif};
      font-size: 19px;
      font-weight: 700;
      color: #2B2A28;
      margin-top: 6px;
    }}
    .w-card.night .w-name {{ color: #E9E2D2; }}
    .w-note {{
      font-family: {serif};
      font-size: 13.5px;
      color: #5F554C;
      margin-top: 3px;
    }}
    .w-card.night .w-note {{ color: #BFB8A8; }}
    .platform-caption {{
      padding: 11px 22px;
      border-radius: 999px;
      background: rgba(252, 249, 243, 0.88);
      border: 1px solid rgba(196, 186, 168, 0.76);
      font-size: 14px;
      font-weight: 500;
      color: #4A433B;
      letter-spacing: 0.01em;
    }}
    """

    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, False)}{extra_css}</style></head>
    <body><div class="page">
      <div class="paper-grain"></div>
      <img class="wash" src="{wash}" alt=""/>
      {header_html(copy)}
      <main class="stage" style="justify-content: flex-start; padding-top: 14px;">
        <div class="hybrid-wrap">
          <div class="care-frame">
            <div class="care-inner">
              <img src="{care_scr}" alt=""/>
            </div>
          </div>
          <section class="widget-duo">
            <div class="w-card hanji">
              <span class="seal-dot"></span>
              {svg_small_day}
              <div class="w-name">{html.escape(copy["name"])}</div>
              <div class="w-note">{html.escape(copy["note_morning"])}</div>
            </div>
            <div class="w-card night">
              <span class="seal-dot"></span>
              {svg_small_night}
              <div class="w-name">{html.escape(copy["name"])}</div>
              <div class="w-note">{html.escape(copy["note_asleep"])}</div>
            </div>
          </section>
          <div class="platform-caption">{html.escape(copy["caption"])}</div>
        </div>
      </main>
    </div></body></html>"""


def build_s6(lang: str) -> str:
    copy = SLIDE_COPY["06-offline-private.png"][lang]
    wash = load_wash_data_uri("field", (247, 242, 232), 0.26)
    scr = load_real_screen(f"docs/app/v2-store-screens/{lang}/07-walk-shelf-scroll.png")
    extra_css = """
    .trust-strip {
      margin-top: 22px;
      padding: 13px 26px;
      border-radius: 999px;
      background: rgba(252, 249, 243, 0.90);
      border: 1px solid rgba(196, 186, 168, 0.80);
      font-size: 14.5px;
      font-weight: 600;
      color: #423D36;
      letter-spacing: -0.01em;
      box-shadow: 0 10px 24px rgba(34, 28, 18, 0.08);
    }
    """
    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, False)}{extra_css}</style></head>
    <body><div class="page">
      <div class="paper-grain"></div>
      <img class="wash" src="{wash}" alt=""/>
      {header_html(copy)}
      <main class="stage" style="padding-top: 8px; padding-bottom: 18px;">
        {phone_markup(scr, dark=False, extra_style="width: 432px; height: 916px;", object_pos="center top", safe_bg="#F7F2E8", capture_fit="cover")}
        <div class="trust-strip">{html.escape(copy["trust"])}</div>
      </main>
    </div></body></html>"""


SLIDES = [
    ("01-grown-morning.png", build_s1),
    ("02-night-water.png", build_s2),
    ("03-inkstone-word.png", build_s3),
    ("04-hanji-postcard.png", build_s4),
    ("05-quiet-widget.png", build_s5),
    ("06-offline-private.png", build_s6),
]


def render_html_via_chrome(html_path: Path, raw_png_path: Path) -> None:
    cmd = [
        CHROME_BIN,
        "--headless=new",
        "--disable-gpu",
        "--no-first-run",
        "--no-default-browser-check",
        "--hide-scrollbars",
        f"--user-data-dir={CHROME_PROFILE}",
        "--force-device-scale-factor=2",
        f"--window-size={CSS_W},{CSS_H}",
        f"--screenshot={raw_png_path}",
        html_path.resolve().as_uri(),
    ]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    if res.returncode != 0 or not raw_png_path.exists():
        raise RuntimeError(
            f"Headless Chrome screenshot failed (rc={res.returncode}): {res.stderr.decode('utf-8', 'replace')[:400]}"
        )


def main() -> None:
    if not Path(CHROME_BIN).exists():
        raise FileNotFoundError(f"Google Chrome not found at {CHROME_BIN}")

    tmp_dir = Path(tempfile.mkdtemp(prefix="mong-shots-"))
    try:
        generated = []
        for lang in ("ko", "en"):
            out_dir = OUT_ROOT / lang
            out_dir.mkdir(parents=True, exist_ok=True)
            for filename, builder in SLIDES:
                html_str = builder(lang)
                html_path = tmp_dir / f"{lang}-{filename}.html"
                raw_png = tmp_dir / f"{lang}-{filename}"
                html_path.write_text(html_str, encoding="utf-8")

                render_html_via_chrome(html_path, raw_png)

                im = Image.open(raw_png)
                if im.size != (TARGET_W, TARGET_H):
                    im = im.resize((TARGET_W, TARGET_H), Image.LANCZOS)
                rgb = im.convert("RGB")
                out_path = out_dir / filename
                rgb.save(out_path, format="PNG", optimize=True)
                generated.append(out_path)
                print(
                    f"OK {out_path.relative_to(ROOT)} "
                    f"({rgb.size[0]}x{rgb.size[1]} {rgb.mode}, {out_path.stat().st_size // 1024} KB)"
                )
        print(f"\nGenerated {len(generated)} editorial store screenshots cleanly.")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
        shutil.rmtree(CHROME_PROFILE, ignore_errors=True)


if __name__ == "__main__":
    main()
