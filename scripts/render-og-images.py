#!/usr/bin/env python3
"""
Generate 1200x630 KO & EN Open Graph images for mongmang.ink via headless Chrome (2x).

Outputs (baseline JPEG <= 160KB each, matching IMAGE_BYTES_BUDGET in apps/web-static/scripts/build.mjs):
  apps/web-static/src/img/og-home.ko.jpg
  apps/web-static/src/img/og-home.en.jpg
"""

from __future__ import annotations

import base64
import html
import io
import shutil
import subprocess
import tempfile
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "apps" / "web-static" / "src" / "img"
ASSETS = ROOT / "apps" / "mobile" / "assets"

CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
CHROME_PROFILE = Path("/tmp/mong-og-profile")

OG_W, OG_H = 1200, 630
CSS_W, CSS_H = 600, 315  # 2x scale -> exact 1200x630
MAX_BYTES = 155 * 1024  # comfortably under 160KB IMAGE_BYTES_BUDGET


def _data_uri(img: Image.Image, fmt: str = "PNG") -> str:
    buf = io.BytesIO()
    img.save(buf, format=fmt, optimize=True)
    mime = "image/png" if fmt == "PNG" else "image/jpeg"
    return f"data:{mime};base64,{base64.b64encode(buf.getvalue()).decode('ascii')}"


def load_mong_uri() -> str:
    im = Image.open(ASSETS / "plush" / "poses" / "01-idle-welcome.png").convert("RGBA")
    bbox = im.split()[3].point(lambda v: 255 if v > 12 else 0).getbbox()
    cropped = im.crop(bbox) if bbox else im
    return _data_uri(cropped, "PNG")


def load_wash_uri() -> str:
    src = Image.open(ASSETS / "cardbg" / "yard.webp").convert("RGBA")
    white = Image.new("RGBA", src.size, (255, 255, 255, 255))
    flat = Image.alpha_composite(white, src).convert("RGB")
    resized = flat.resize((600, 750), Image.LANCZOS).crop((0, 260, 600, 575))
    soft = Image.blend(Image.new("RGB", resized.size, (255, 255, 255)), resized, 0.34)
    tinted = ImageChops.multiply(Image.new("RGB", resized.size, (242, 235, 222)), soft)
    return _data_uri(tinted, "JPEG")


def load_card_uri(lang: str) -> str:
    rel = f"docs/app/v2-store-screens/{lang}/01-day-study-home.png"
    im = Image.open(ROOT / rel).convert("RGB").resize((240, 519), Image.LANCZOS)
    return _data_uri(im, "JPEG")


def build_html(lang: str, mong_uri: str, wash_uri: str, card_uri: str) -> str:
    if lang == "ko":
        serif = "'AppleMyungjo', 'Nanum Myeongjo', serif"
        sans = "'Apple SD Gothic Neo', -apple-system, sans-serif"
        title = "몽망이 키우기"
        tagline = "먹으로 쓴 한 마디, 스물여덟 밤."
        sub = "한지 위 먹 한 방울과 하루 한 마디의 이야기"
        title_size = "38px"
        tag_size = "18px"
    else:
        serif = "'Georgia', 'Baskerville', serif"
        sans = "'Avenir Next', -apple-system, sans-serif"
        title = "Mongmangi"
        tagline = "One Quiet Word in Ink,<br/>Twenty-Eight Nights."
        sub = "A drop of ink on hanji paper · iOS & Android"
        title_size = "38px"
        tag_size = "17px"

    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    html, body {{
      width: {CSS_W}px;
      height: {CSS_H}px;
      overflow: hidden;
      background: linear-gradient(135deg, #F8F3E9 0%, #EFE8DA 58%, #E5DAC7 100%);
      -webkit-font-smoothing: antialiased;
      font-family: {sans};
    }}
    .og {{
      position: relative;
      width: {CSS_W}px;
      height: {CSS_H}px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 30px 0 38px;
      overflow: hidden;
    }}
    .wash {{
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0.48;
      mix-blend-mode: multiply;
      pointer-events: none;
    }}
    .border-frame {{
      position: absolute;
      inset: 14px;
      border-radius: 14px;
      border: 1px solid rgba(182, 170, 150, 0.55);
      pointer-events: none;
    }}
    .left {{
      position: relative;
      z-index: 3;
      width: 274px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
    }}
    .brand-row {{
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;
    }}
    .seal {{
      width: 26px;
      height: 26px;
      border-radius: 5px;
      background: #B5432F;
      color: #FBF7F0;
      font-family: 'AppleMyungjo', serif;
      font-size: 15px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 3px 8px rgba(181, 67, 47, 0.25);
    }}
    .domain {{
      font-size: 12.5px;
      font-weight: 500;
      color: #6B645A;
      letter-spacing: 0.03em;
    }}
    h1 {{
      font-family: {serif};
      font-size: {title_size};
      font-weight: 700;
      line-height: 1.15;
      letter-spacing: -0.025em;
      color: #1B1A18;
      word-break: keep-all;
    }}
    .tagline {{
      margin-top: 12px;
      font-family: {serif};
      font-size: {tag_size};
      font-weight: 600;
      line-height: 1.38;
      letter-spacing: -0.015em;
      color: #2E2B27;
      word-break: keep-all;
    }}
    .sub {{
      margin-top: 10px;
      font-size: 12.5px;
      line-height: 1.45;
      color: #6A6359;
      word-break: keep-all;
    }}
    .right {{
      position: relative;
      z-index: 3;
      width: 244px;
      height: 270px;
      display: flex;
      align-items: center;
      justify-content: center;
    }}
    .dream-card {{
      position: absolute;
      right: 2px;
      top: 20px;
      width: 126px;
      height: 224px;
      border-radius: 11px;
      overflow: hidden;
      background: #141B29;
      transform: rotate(3.2deg);
      box-shadow: 0 16px 32px rgba(24, 20, 14, 0.24), 0 4px 10px rgba(24, 20, 14, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.18);
    }}
    .dream-card img {{
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center top;
      display: block;
    }}
    .mong-wrap {{
      position: absolute;
      left: -2px;
      bottom: 18px;
      width: 106px;
      height: 98px;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 4;
    }}
    .mong-shadow {{
      position: absolute;
      bottom: 5px;
      width: 82px;
      height: 14px;
      border-radius: 50%;
      background: radial-gradient(ellipse, rgba(36, 30, 22, 0.22) 0%, transparent 72%);
    }}
    .mong-wrap img {{
      position: relative;
      width: 102px;
      height: auto;
      display: block;
    }}
    </style></head><body>
      <div class="og">
        <img class="wash" src="{wash_uri}" alt=""/>
        <div class="border-frame"></div>
        <div class="left">
          <div class="brand-row">
            <div class="seal">몽</div>
            <span class="domain">mongmang.ink</span>
          </div>
          <h1>{html.escape(title)}</h1>
          <p class="tagline">{tagline}</p>
          <p class="sub">{html.escape(sub)}</p>
        </div>
        <div class="right">
          <div class="dream-card"><img src="{card_uri}" alt=""/></div>
          <div class="mong-wrap">
            <div class="mong-shadow"></div>
            <img src="{mong_uri}" alt=""/>
          </div>
        </div>
      </div>
    </body></html>"""


def render_via_chrome(html_path: Path, png_path: Path) -> None:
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
        f"--screenshot={png_path}",
        html_path.resolve().as_uri(),
    ]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    if res.returncode != 0 or not png_path.exists():
        raise RuntimeError(f"Chrome OG render failed: {res.stderr.decode('utf-8', 'replace')[:400]}")


def save_baseline_jpeg(im: Image.Image, out_path: Path) -> int:
    rgb = im.convert("RGB")
    for q in (88, 84, 80, 76, 72):
        buf = io.BytesIO()
        rgb.save(buf, format="JPEG", quality=q, optimize=True, progressive=False, subsampling=2)
        if buf.tell() <= MAX_BYTES:
            out_path.write_bytes(buf.getvalue())
            return buf.tell()
    raise RuntimeError(f"Could not compress {out_path.name} under {MAX_BYTES} bytes")


def render_face_jpg() -> None:
    """Render 780x520 RGB baseline JPEG hero fallback with 3D bouclé plush Mongmangi (zero flat blob / zero side sticks)."""
    from PIL import ImageDraw, ImageFilter

    w, h = 780, 520
    bg = Image.new("RGB", (w, h), (244, 238, 226))
    # Subtle warm hanji vignette
    vignette = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    vd = ImageDraw.Draw(vignette)
    vd.ellipse((-120, -140, w + 120, h - 60), fill=(255, 252, 246, 120))
    vignette = vignette.filter(ImageFilter.GaussianBlur(radius=48))
    canvas = Image.alpha_composite(bg.convert("RGBA"), vignette)

    # Borderless soft radial AO contact shadow under plush
    shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse((230, 388, 550, 456), fill=(62, 42, 24, 52))
    sd.ellipse((278, 404, 502, 444), fill=(46, 30, 16, 72))
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=16))
    canvas = Image.alpha_composite(canvas, shadow)

    plush = Image.open(ASSETS / "plush" / "poses" / "01-idle-welcome.png").convert("RGBA")
    bbox = plush.split()[3].point(lambda v: 255 if v > 12 else 0).getbbox()
    if bbox:
        plush = plush.crop(bbox)
    plush.thumbnail((390, 390), Image.LANCZOS)
    px = (w - plush.width) // 2
    py = (h - plush.height) // 2 + 10
    canvas.alpha_composite(plush, (px, py))

    out_path = OUT_DIR / "face.jpg"
    nbytes = save_baseline_jpeg(canvas.convert("RGB"), out_path)
    print(f"OK {out_path.relative_to(ROOT)} ({w}x{h} JPEG, {nbytes // 1024} KB)")


def main() -> None:
    mong_uri = load_mong_uri()
    wash_uri = load_wash_uri()
    render_face_jpg()
    tmp_dir = Path(tempfile.mkdtemp(prefix="mong-og-"))
    try:
        for lang in ("ko", "en"):
            card_uri = load_card_uri(lang)
            html_path = tmp_dir / f"og-{lang}.html"
            png_path = tmp_dir / f"og-{lang}.png"
            html_path.write_text(build_html(lang, mong_uri, wash_uri, card_uri), encoding="utf-8")
            render_via_chrome(html_path, png_path)

            im = Image.open(png_path)
            if im.size != (OG_W, OG_H):
                im = im.resize((OG_W, OG_H), Image.LANCZOS)
            out_path = OUT_DIR / f"og-home.{lang}.jpg"
            nbytes = save_baseline_jpeg(im, out_path)
            print(f"OK {out_path.relative_to(ROOT)} ({im.size[0]}x{im.size[1]} JPEG, {nbytes // 1024} KB)")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
        shutil.rmtree(CHROME_PROFILE, ignore_errors=True)


if __name__ == "__main__":
    main()
