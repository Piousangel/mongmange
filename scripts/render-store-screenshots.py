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
            "h1": ["하루를 조용히 여는", "수묵 반려"],
            "sub": "한지 위에서 자란 몽망이와 아침 꿈 카드",
        },
        "en": {
            "h1": ["A Quiet Ink Companion", "for Your Day"],
            "sub": "Raised on hanji paper, with a dream card each morning",
        },
    },
    "02-night-water.png": {
        "ko": {
            "h1": ["채점 없는 밤 물결,", "조용히 잠들어요"],
            "sub": "연적의 물 한 방울, 몇 초 만에 바로 잠들어요",
        },
        "en": {
            "h1": ["No Sleep Scores.", "Drift Into Ink Water."],
            "sub": "One drop of water, and it settles to sleep in seconds",
        },
    },
    "03-inkstone-word.png": {
        "ko": {
            "h1": ["오늘의 한 마디를", "먹으로 남겨요"],
            "sub": "벼루에 먹을 갈고 낱말을 건네면 몸짓으로 대답해요",
        },
        "en": {
            "h1": ["Grind Ink.", "Leave One Quiet Word."],
            "sub": "Offer one word on the inkstone and watch it answer",
        },
    },
    "04-hanji-postcard.png": {
        "ko": {
            "h1": ["아침마다 도착하는", "9:16 한지 엽서"],
            "sub": "적은 낱말과 개인 시각 없이, 간밤의 꿈만 담아 나눠요",
            "footer": "9:16 한지 꿈 엽서 · mongmang.ink",
        },
        "en": {
            "h1": ["Morning Hanji Postcards", "Worth Sharing"],
            "sub": "Deckled ink art with zero typed words or timestamps",
            "footer": "9:16 Hanji Postcard · mongmang.ink",
        },
    },
    # === WIDGET_COPY_START ===
    "05-quiet-widget.png": {
        "ko": {
            "h1": ["홈과 잠금 화면에", "조용히 머물러요"],
            "sub": "계절과 낮밤의 한지 결만 남기는 iOS · Android 위젯",
            "weekday": "목요일",
            "name": "몽망이",
            "note_asleep": "밤물 위에서 쉬어요",
            "note_morning": "아침 한지 결",
            "note_evening": "저녁 먹빛이 스며요",
            "caption": "iOS 홈 · 잠금 화면 위젯  ·  Android 한지 위젯",
        },
        "en": {
            "h1": ["Quietly Present on", "Home & Lock Screen"],
            "sub": "Seasonal hanji tones with zero counts or reminders",
            "weekday": "Thursday",
            "name": "Mongmangi",
            "note_asleep": "Quiet ink at rest",
            "note_morning": "Morning hanji",
            "note_evening": "Evening ink settles",
            "caption": "iOS Home & Lock Screen  ·  Android Hanji Widget",
        },
    },
    # === WIDGET_COPY_END ===
    "06-offline-private.png": {
        "ko": {
            "h1": ["하루를 걸러도", "그대로 반겨요"],
            "sub": "달력이 아니라 함께 잔 잠으로 이어가는 스물여덟 밤",
            "trust": "로그인·추적 없음 · 마이크·카메라·위치 권한 0",
        },
        "en": {
            "h1": ["Skip a Day.", "It Still Welcomes You."],
            "sub": "Twenty-eight nights counted in shared sleeps, at your pace",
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
def build_s1(lang: str) -> str:
    copy = SLIDE_COPY["01-grown-morning.png"][lang]
    wash = load_wash_data_uri("yard", (242, 235, 222), 0.34)
    scr = (
        load_real_screen("docs/app/build1/02-ire-card-share-buttons.png", clean_dev_badge=True)
        if lang == "ko"
        else load_real_screen("docs/app/build1/06-ire-card-share-buttons.en.png", clean_dev_badge=True)
    )
    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, False)}</style></head>
    <body><div class="page">
      <div class="paper-grain"></div>
      <img class="wash" src="{wash}" alt=""/>
      {header_html(copy)}
      <main class="stage" style="padding-top: 12px; padding-bottom: 34px;">
        {phone_markup(scr, dark=False, safe_bg="#E9E0D2")}
      </main>
    </div></body></html>"""


def build_s2(lang: str) -> str:
    copy = SLIDE_COPY["02-night-water.png"][lang]
    if lang == "ko":
        scr = load_real_screen("docs/app/v8-three-tools/05-after-sleep-water.png", clean_dev_badge=True)
        return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, True)}</style></head>
        <body><div class="page">
          <div class="night-glow"></div>
          {header_html(copy)}
          <main class="stage" style="padding-top: 12px; padding-bottom: 34px;">
            {phone_markup(scr, dark=True, safe_bg="#12182A")}
          </main>
        </div></body></html>"""

    # English S2: genuine Skia sleeping canvas + exact canonical apps/mobile/src/i18n/en.ts UI strings
    # (v3.night: 'Night 1', v3.inkstone.label: 'Grind ink', v3.brush.label: 'Word', v3.dropper.label: 'Sleep').
    scr = load_en_night_screen()
    en_overlay_css = """
    .en-night-stage {
      position: relative;
      width: 410.33px;
      height: 888px;
      margin: 0 auto;
      flex: 0 0 888px;
    }
    .en-night-stage img.capture-fill {
      width: 100%;
      height: 100%;
      display: block;
    }
    .en-night-title {
      position: absolute;
      left: 0;
      right: 0;
      top: 11.49%;
      transform: translateY(-50%);
      text-align: center;
      font-family: 'Georgia', 'Baskerville', 'Iowan Old Style', serif;
      font-size: 16.5px;
      font-weight: 400;
      letter-spacing: 0.015em;
      color: #E9E2D2;
      pointer-events: none;
    }
    .en-night-tool {
      position: absolute;
      top: 88.65%;
      transform: translate(-50%, -50%);
      font-family: -apple-system, 'SF Pro Text', 'Avenir Next', sans-serif;
      font-size: 12px;
      font-weight: 400;
      letter-spacing: 0.005em;
      white-space: nowrap;
      pointer-events: none;
    }
    .en-night-tool.left { left: 19.87%; color: rgba(212, 214, 222, 0.34); }
    .en-night-tool.mid  { left: 49.80%; color: rgba(188, 196, 218, 0.21); }
    .en-night-tool.right { left: 79.74%; color: rgba(212, 214, 222, 0.34); }
    """
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><style>{base_css("en", True)}{en_overlay_css}</style></head>
    <body><div class="page">
      <div class="night-glow"></div>
      {header_html(copy)}
      <main class="stage" style="padding-top: 12px; padding-bottom: 34px;">
        <div class="phone">
          <div class="phone-screen dark" style="background: #12182A;">
            <div class="status-bar light">
              <span class="status-time">9:41</span>
              <div class="status-icons">{status_icons_svg(True)}</div>
            </div>
            <div class="dynamic-island"></div>
            <div class="safe-top" style="background: #12182A;"></div>
            <div class="en-night-stage">
              <img class="capture-fill" src="{scr}" alt=""/>
              <div class="en-night-title">Night 1</div>
              <span class="en-night-tool left">Grind ink</span>
              <span class="en-night-tool mid">Word</span>
              <span class="en-night-tool right">Sleep</span>
            </div>
            <div class="safe-bottom" style="background: #12182A;"></div>
            <div class="home-bar light"></div>
          </div>
        </div>
      </main>
    </div></body></html>"""


def build_s3(lang: str) -> str:
    copy = SLIDE_COPY["03-inkstone-word.png"][lang]
    wash = load_wash_data_uri("path", (242, 235, 222), 0.32)
    scr = (
        load_real_screen("docs/app/v8-three-tools/03-release-mid-water.png", clean_dev_badge=True)
        if lang == "ko"
        else load_real_screen("docs/app/m2/en-390-9-call.png", clean_dev_badge=True)
    )
    safe_bg = "#E9E0D2"
    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, False)}</style></head>
    <body><div class="page">
      <div class="paper-grain"></div>
      <img class="wash" src="{wash}" alt=""/>
      {header_html(copy)}
      <main class="stage" style="padding-top: 12px; padding-bottom: 24px;">
        {phone_markup(scr, dark=False, safe_bg=safe_bg, safe_bottom_bg=safe_bg)}
      </main>
    </div></body></html>"""


def build_s4(lang: str) -> str:
    copy = SLIDE_COPY["04-hanji-postcard.png"][lang]
    wash = load_wash_data_uri("shore", (242, 235, 222), 0.30)
    if lang == "ko":
        left_card = load_real_screen("docs/app/i18n-v1/ko-card-export.png")
        right_card = load_real_screen("docs/app/i18n-v1/ko-card-916.png")
        center_card = load_real_screen("docs/app/build1/share-ire-card-9x16.ko.png")
    else:
        left_card = load_real_screen("docs/app/i18n-v1/en-card-export.png")
        right_card = load_real_screen("docs/app/i18n-v1/en-card-916.png")
        center_card = load_real_screen("docs/app/build1/share-ire-card-9x16.en.png")

    extra_css = """
    .fan-wrap {
      position: relative;
      width: 645px;
      height: 860px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: -12px;
    }
    .pcard {
      position: absolute;
      border-radius: 22px;
      overflow: hidden;
      background: #141B29;
      box-shadow: 0 32px 68px rgba(24, 20, 14, 0.34), 0 10px 24px rgba(24, 20, 14, 0.18);
      border: 1px solid rgba(255, 255, 255, 0.14);
    }
    .pcard img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .pcard.left {
      width: 318px;
      height: 566px;
      left: 14px;
      top: 148px;
      transform: rotate(-9deg);
      opacity: 0.95;
      z-index: 1;
    }
    .pcard.right {
      width: 318px;
      height: 566px;
      right: 14px;
      top: 148px;
      transform: rotate(9deg);
      opacity: 0.95;
      z-index: 2;
    }
    .pcard.center {
      width: 416px;
      height: 740px;
      left: 50%;
      top: 48px;
      transform: translateX(-50%);
      z-index: 3;
      box-shadow: 0 44px 92px rgba(20, 17, 12, 0.42), 0 18px 36px rgba(20, 17, 12, 0.22);
    }
    .gallery-caption {
      margin-top: 26px;
      padding: 12px 24px;
      border-radius: 999px;
      background: rgba(252, 249, 243, 0.84);
      border: 1px solid rgba(196, 186, 168, 0.72);
      font-size: 14.5px;
      color: #554E45;
      letter-spacing: 0.01em;
      box-shadow: 0 8px 22px rgba(34, 28, 18, 0.07);
    }
    """
    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, False)}{extra_css}</style></head>
    <body><div class="page">
      <div class="paper-grain"></div>
      <img class="wash" src="{wash}" alt=""/>
      {header_html(copy)}
      <main class="stage" style="justify-content: flex-start; padding-top: 28px;">
        <div class="fan-wrap">
          <div class="pcard left"><img src="{left_card}" alt=""/></div>
          <div class="pcard right"><img src="{right_card}" alt=""/></div>
          <div class="pcard center"><img src="{center_card}" alt=""/></div>
        </div>
        <div class="gallery-caption">{html.escape(copy["footer"])}</div>
      </main>
    </div></body></html>"""


def build_s5(lang: str) -> str:
    copy = SLIDE_COPY["05-quiet-widget.png"][lang]
    wash = load_wash_data_uri("field", (242, 235, 222), 0.28)
    lock_wall = load_dark_mist_uri("shore")
    serif = "'AppleMyungjo', 'Nanum Myeongjo', serif" if lang == "ko" else "'Georgia', 'Baskerville', serif"

    svg_lock_circ = mong_widget_svg("asleep", dark=True, accented=True, size=42)
    svg_lock_rect = mong_widget_svg("asleep", dark=True, accented=True, size=40)
    svg_small_day = mong_widget_svg("awake", dark=False, accented=False, size=92)
    svg_small_night = mong_widget_svg("asleep", dark=True, accented=False, size=92)
    svg_med_dusk = mong_widget_svg("sleepy", dark=False, accented=False, size=106)

    extra_css = f"""
    .widget-showcase {{
      width: 548px;
      display: flex;
      flex-direction: column;
      gap: 32px;
      margin-top: 14px;
    }}
    /* Authentic iOS Lock Screen surface */
    .lock-panel {{
      position: relative;
      width: 100%;
      height: 312px;
      border-radius: 40px;
      overflow: hidden;
      background: #141B29;
      box-shadow: 0 30px 64px rgba(22, 26, 36, 0.34), 0 10px 24px rgba(22, 26, 36, 0.20), inset 0 0 0 1.5px rgba(255,255,255,0.14);
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 28px 30px 30px 30px;
    }}
    .lock-panel img.wall {{
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0.92;
      filter: blur(1px);
    }}
    .lock-content {{
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }}
    .lock-weekday {{
      font-size: 16px;
      font-weight: 500;
      color: rgba(244, 240, 232, 0.82);
      letter-spacing: 0.02em;
    }}
    .lock-clock {{
      margin-top: 2px;
      font-family: -apple-system, 'SF Pro Display', 'Avenir Next', sans-serif;
      font-size: 74px;
      font-weight: 600;
      line-height: 1.02;
      letter-spacing: -0.02em;
      color: rgba(250, 247, 240, 0.95);
    }}
    .lock-widgets-row {{
      margin-top: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 18px;
    }}
    /* Exact MongWidget.swift .accessoryCircular (silhouette ONLY, zero numbers) */
    .acc-circular {{
      width: 78px;
      height: 78px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.14);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.20);
      display: flex;
      align-items: center;
      justify-content: center;
    }}
    /* Exact MongWidget.swift .accessoryRectangular (silhouette + name + short note) */
    .acc-rect {{
      height: 78px;
      min-width: 282px;
      padding: 0 22px 0 16px;
      border-radius: 24px;
      background: rgba(255, 255, 255, 0.14);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.20);
      display: flex;
      align-items: center;
      gap: 12px;
    }}
    .acc-rect-text {{
      display: flex;
      flex-direction: column;
      gap: 3px;
    }}
    .acc-name {{
      font-family: {serif};
      font-size: 18px;
      font-weight: 600;
      color: rgba(252, 249, 243, 0.95);
      line-height: 1.2;
    }}
    .acc-note {{
      font-family: {serif};
      font-size: 14px;
      color: rgba(242, 236, 224, 0.78);
      line-height: 1.2;
    }}
    /* Authentic iOS Home Screen Widget Grid (2x .systemSmall + 1x .systemMedium) */
    .home-row {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }}
    .w-card {{
      position: relative;
      border-radius: 38px;
      overflow: hidden;
      box-shadow: 0 24px 52px rgba(34, 28, 18, 0.16), 0 8px 18px rgba(34, 28, 18, 0.09);
    }}
    .w-card::after {{
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(circle at 10% 8%, rgba(255,255,255,0.34), transparent 58%);
    }}
    .w-card.night::after {{
      background: radial-gradient(circle at 10% 8%, rgba(255,255,255,0.07), transparent 58%);
    }}
    .w-small {{
      height: 262px;
      padding: 24px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }}
    .w-small.hanji {{
      background: #EFE8DA;
      border: 1px solid rgba(196, 186, 168, 0.72);
    }}
    .w-small.night {{
      background: #181C28;
      border: 1px solid rgba(120, 134, 162, 0.28);
    }}
    .w-medium {{
      height: 222px;
      padding: 26px 34px;
      background: #E8DFCE;
      border: 1px solid rgba(188, 177, 158, 0.76);
      display: flex;
      align-items: center;
      gap: 28px;
    }}
    .seal-dot {{
      width: 11px;
      height: 11px;
      border-radius: 3px;
      background: #B84033;
      flex-shrink: 0;
    }}
    .seal-dot.corner {{
      position: absolute;
      top: 22px;
      right: 22px;
    }}
    .w-name {{
      font-family: {serif};
      font-size: 22px;
      font-weight: 700;
      color: #2B2A28;
      line-height: 1.25;
      margin-top: 10px;
    }}
    .w-card.night .w-name {{ color: #E9E2D2; }}
    .w-note {{
      font-family: {serif};
      font-size: 15.5px;
      color: #6B665C;
      margin-top: 4px;
      line-height: 1.3;
    }}
    .w-card.night .w-note {{ color: #BFB8A8; }}
    .w-med-copy {{
      display: flex;
      flex-direction: column;
      gap: 8px;
    }}
    .w-med-title-row {{
      display: flex;
      align-items: center;
      gap: 10px;
    }}
    .w-med-name {{
      font-family: {serif};
      font-size: 27px;
      font-weight: 700;
      color: #2B2A28;
      line-height: 1.2;
    }}
    .w-med-note {{
      font-family: {serif};
      font-size: 18px;
      color: #5E584F;
      line-height: 1.35;
    }}
    .platform-caption {{
      margin-top: 22px;
      font-size: 14.5px;
      color: #686055;
      letter-spacing: 0.01em;
    }}
    """

    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{base_css(lang, False)}{extra_css}</style></head>
    <body><div class="page">
      <div class="paper-grain"></div>
      <img class="wash" src="{wash}" alt=""/>
      {header_html(copy)}
      <main class="stage" style="justify-content: flex-start; padding-top: 34px;">
        <div class="widget-showcase">
          <section class="lock-panel">
            <img class="wall" src="{lock_wall}" alt=""/>
            <div class="lock-content">
              <div class="lock-weekday">{html.escape(copy["weekday"])}</div>
              <div class="lock-clock">9:41</div>
              <div class="lock-widgets-row">
                <div class="acc-circular">{svg_lock_circ}</div>
                <div class="acc-rect">
                  {svg_lock_rect}
                  <div class="acc-rect-text">
                    <span class="acc-name">{html.escape(copy["name"])}</span>
                    <span class="acc-note">{html.escape(copy["note_asleep"])}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="home-row">
            <div class="w-card w-small hanji">
              <span class="seal-dot corner"></span>
              {svg_small_day}
              <div class="w-name">{html.escape(copy["name"])}</div>
              <div class="w-note">{html.escape(copy["note_morning"])}</div>
            </div>
            <div class="w-card w-small night">
              <span class="seal-dot corner"></span>
              {svg_small_night}
              <div class="w-name">{html.escape(copy["name"])}</div>
              <div class="w-note">{html.escape(copy["note_asleep"])}</div>
            </div>
          </section>

          <section class="w-card w-medium">
            {svg_med_dusk}
            <div class="w-med-copy">
              <div class="w-med-title-row">
                <span class="w-med-name">{html.escape(copy["name"])}</span>
                <span class="seal-dot"></span>
              </div>
              <div class="w-med-note">{html.escape(copy["note_evening"])}</div>
            </div>
          </section>
        </div>
        <div class="platform-caption">{html.escape(copy["caption"])}</div>
      </main>
    </div></body></html>"""


def build_s6(lang: str) -> str:
    copy = SLIDE_COPY["06-offline-private.png"][lang]
    wash = load_wash_data_uri("field", (242, 235, 222), 0.26)
    scr = (
        load_real_screen("docs/app/build1/share-ire-scroll-9x16.ko.png")
        if lang == "ko"
        else load_real_screen("docs/app/build1/share-ire-scroll-9x16.en.png")
    )
    extra_css = """
    .trust-strip {
      margin-top: 26px;
      padding: 13px 26px;
      border-radius: 999px;
      background: rgba(252, 249, 243, 0.88);
      border: 1px solid rgba(196, 186, 168, 0.78);
      font-size: 14.5px;
      font-weight: 500;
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
        {phone_markup(scr, dark=False, extra_style="width: 432px; height: 910px;", object_pos="center top", safe_bg="#EFE8DA", capture_fit="contain")}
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
