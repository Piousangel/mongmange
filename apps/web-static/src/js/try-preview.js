/* 15-second interactive Mongmangi preview & 1080x1920 suminagashi hanji dream postcard generator.
 * CSP script-src 'self', defer, zero cookies, zero storage, zero network requests,
 * textContent-only DOM updates, R11 Zero-Trace (user text & clock time never appear on the postcard). */
(function () {
  var win = globalThis;
  var doc = win.document;
  if (!doc || !doc.getElementById) return;

  var root = doc.getElementById('try-app');
  if (!root) return;

  var lang = root.getAttribute('data-lang') === 'en' ? 'en' : 'ko';

  /* Exact same cookie-less utm_source whitelist as /js/recruit-utm.js */
  var ALLOWED_UTM = {
    disquiet: 1,
    naver_blog: 1,
    naver_cafe: 1,
    navercafe: 1,
    threads: 1,
    instagram: 1,
    youtube: 1,
    tiktok: 1,
    x: 1,
    reddit: 1,
    kakao: 1,
    direct: 1,
    recruit: 1,
    try_preview: 1,
    bluesky: 1,
    site: 1,
    press: 1,
    share: 1,
    qr: 1,
    email: 1,
    marpple: 1,
    mungsildan: 1,
    mungsil_exp01: 1,
    mungsildan_yt: 1,
    mungsildan_exp01: 1,
    mungsildan_goods: 1,
    mungsildan_newyear: 1,
    mungsildan_merge: 1,
  };
  var VALID_UTM_RE = /^[a-z0-9_]{1,24}$/;
  var RECRUIT_PATH_RE = /^\/(?:en\/)?recruit\/?$/;

  function pickUtmSource(search) {
    if (typeof search !== 'string' || !search) return null;
    try {
      var params = new win.URLSearchParams(search);
      var raw = params.get('utm_source');
      if (!raw || raw.length > 64) return null;
      var norm = String(raw).trim().toLowerCase();
      if (!VALID_UTM_RE.test(norm) || !Object.prototype.hasOwnProperty.call(ALLOWED_UTM, norm)) {
        return null;
      }
      return norm;
    } catch (_) {
      return null;
    }
  }

  function appendUtmToInternalRecruit(el, src) {
    if (!el || !src) return;
    try {
      var orig = el.getAttribute('href');
      if (!orig || orig.indexOf('/') !== 0 || orig.indexOf('//') === 0) return;
      var hashIdx = orig.indexOf('#');
      var basePart = hashIdx >= 0 ? orig.slice(0, hashIdx) : orig;
      var hashPart = hashIdx >= 0 ? orig.slice(hashIdx) : '';
      var qIdx = basePart.indexOf('?');
      var pathPart = qIdx >= 0 ? basePart.slice(0, qIdx) : basePart;
      if (!RECRUIT_PATH_RE.test(pathPart)) return;
      var params = new win.URLSearchParams(qIdx >= 0 ? basePart.slice(qIdx + 1) : '');
      params.set('utm_source', src);
      el.setAttribute('href', pathPart + '?' + params.toString() + hashPart);
    } catch (_) {
      /* ignore malformed URL or restricted URLSearchParams environment */
    }
  }

  function applyRecruitUtm() {
    try {
      var loc = win.location;
      var incoming = pickUtmSource(loc ? loc.search : '');
      var ctaSrc = incoming || 'try_preview';
      var cta = doc.getElementById('try-recruit-cta');
      var iosCta = doc.getElementById('try-ios-cta');
      appendUtmToInternalRecruit(cta, ctaSrc);
      appendUtmToInternalRecruit(iosCta, ctaSrc);

      if (incoming && doc.querySelectorAll) {
        var links = doc.querySelectorAll('a[href]');
        for (var i = 0; i < links.length; i++) {
          var a = links[i];
          if (a === cta || a === iosCta) continue;
          appendUtmToInternalRecruit(a, incoming);
        }
      }
    } catch (_) {
      /* keep page interactive even in constrained browser environments */
    }
  }

  applyRecruitUtm();

  /* Curated R11 Zero-Trace suminagashi dream motifs (user text never appears on postcard) */
  var MOTIFS = [
    {
      id: 'moon',
      koTitle: '달빛 먹결',
      enTitle: 'Moonlit Ink Ripples',
      koLine: '둥근 달빛 아래 밤의 먹결이 고요히 풀렸어요.',
      enLine: 'Beneath a round moon, the night’s ink loosened in stillness.',
      koSub: '오늘 밤의 먹결이 남긴 아침 엽서',
      enSub: 'A morning postcard left by tonight’s ink',
      dotIndex: 0,
    },
    {
      id: 'sea',
      koTitle: '바다 파문',
      enTitle: 'Tidal Ink Ripples',
      koLine: '간밤 꿈에서 말 없는 바다 파문을 나란히 바라보았어요.',
      enLine: 'In last night’s dream, we watched quiet ripples across the sea.',
      koSub: '오늘 밤의 먹결이 남긴 아침 엽서',
      enSub: 'A morning postcard left by tonight’s ink',
      dotIndex: 1,
    },
    {
      id: 'teacup',
      koTitle: '찻잔 둘',
      enTitle: 'Two Warm Teacups',
      koLine: '따뜻한 찻잔 둘 사이에 고요한 김이 피어올랐어요.',
      enLine: 'Between two warm teacups, a quiet ribbon of steam rose.',
      koSub: '오늘 밤의 먹결이 남긴 아침 엽서',
      enSub: 'A morning postcard left by tonight’s ink',
      dotIndex: 2,
    },
    {
      id: 'dawn',
      koTitle: '새벽 안개결',
      enTitle: 'Dawn Mist Ripples',
      koLine: '새벽 안개결 사이로 맑은 금빛 초승달이 남았어요.',
      enLine: 'Through pale dawn mist, a slender gold crescent remained.',
      koSub: '오늘 밤의 먹결이 남긴 아침 엽서',
      enSub: 'A morning postcard left by tonight’s ink',
      dotIndex: 3,
    },
  ];

  /* Low-1 fix: English serif stack leads with Latin serif so apostrophes never get CJK full-width spacing;
   * Korean serif stack is reserved for KO text and the vermilion '몽' seal character. */
  var KO_SERIF_STACK = '"AppleMyungjo","Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR","Source Han Serif K","Batang","Iowan Old Style",Georgia,serif';
  var EN_SERIF_STACK = '"Iowan Old Style",Georgia,"Times New Roman",serif';
  var BODY_SERIF = lang === 'en' ? EN_SERIF_STACK : KO_SERIF_STACK;

  var UI_TEXT = lang === 'en'
    ? {
        tones: ['light', 'balanced', 'deep'],
        toneReadout: function (pct, label) { return pct + '% · ' + label; },
        ground: function (pct, label) { return 'Ink tone is now ' + pct + '% (' + label + ').'; },
        sleeping: 'Offering your word in ink. Opening the morning postcard.',
        ready: function (title) { return 'Your morning hanji postcard is ready: ' + title + '.'; },
        saved: 'Saved 1080 by 1920 hanji postcard PNG.',
        shared: 'Shared your hanji postcard.',
        shareFail: 'Download started instead.',
        reset: 'Ready for another quiet word.',
        fileName: 'mongmangi-hanji-postcard.png',
        shareTitle: 'Mongmangi Hanji Dream Postcard',
      }
    : {
        tones: ['담묵', '중묵', '농묵'],
        toneReadout: function (pct, label) { return pct + '% · ' + label; },
        ground: function (pct, label) { return '먹 농도가 ' + pct + '% (' + label + ')로 깊어졌어요.'; },
        sleeping: '오늘의 한 마디를 먹으로 건네고 있어요. 곧 아침 엽서가 열려요.',
        ready: function (title) { return '아침 한지 엽서가 열렸어요: ' + title + '.'; },
        saved: '1080×1920 한지 꿈 엽서 PNG를 저장했어요.',
        shared: '한지 꿈 엽서를 공유했어요.',
        shareFail: '파일 저장으로 이어졌어요.',
        reset: '다른 밤의 한 마디를 건넬 수 있어요.',
        fileName: 'mongmangi-hanji-postcard.png',
        shareTitle: '몽망이 한지 꿈 엽서',
      };

  function fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function makeRng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function smoothstep(e0, e1, x) {
    var t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  }

  function wobble(theta, amp, seed) {
    return (
      amp *
      (0.46 * Math.sin(theta * 5 + seed) +
        0.31 * Math.sin(theta * 11 - seed * 1.6) +
        0.23 * Math.cos(theta * 17 + seed * 0.7))
    );
  }

  /* Fast 2D value noise matching apps/mobile marbleSrc.ts aesthetic */
  function hash2(ix, iy) {
    var px = (ix * 123.34) % 1;
    if (px < 0) px += 1;
    var py = (iy * 456.21) % 1;
    if (py < 0) py += 1;
    var d = px * (px + 45.32) + py * (py + 45.32);
    px += d;
    py += d;
    var r = (px * py) % 1;
    return r < 0 ? r + 1 : r;
  }

  function vnoise(x, y) {
    var ix = Math.floor(x);
    var iy = Math.floor(y);
    var fx = x - ix;
    var fy = y - iy;
    var ux = fx * fx * (3 - 2 * fx);
    var uy = fy * fy * (3 - 2 * fy);
    var a = hash2(ix, iy);
    var b = hash2(ix + 1, iy);
    var c = hash2(ix, iy + 1);
    var d = hash2(ix + 1, iy + 1);
    return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
  }

  /* =========================================================================
   * Shared organic sumi-e & Mongmangi drawing helpers
   * ========================================================================= */
  function traceWobblyEllipse(ctx, cx, cy, rx, ry, seed, amp, steps) {
    var n = steps || 56;
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var r = 1 + wobble(a, amp, seed);
      var px = cx + Math.cos(a) * rx * r;
      var py = cy + Math.sin(a) * ry * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawTaperedStroke(ctx, pts, widths, color, alpha) {
    if (pts.length < 2) return;
    var left = [];
    var right = [];
    for (var i = 0; i < pts.length; i++) {
      var prev = pts[i > 0 ? i - 1 : i];
      var next = pts[i < pts.length - 1 ? i + 1 : i];
      var dx = next.x - prev.x;
      var dy = next.y - prev.y;
      var len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len;
      var ny = dx / len;
      var hw = (widths[i] || 1) * 0.5;
      left.push({ x: pts[i].x + nx * hw, y: pts[i].y + ny * hw });
      right.push({ x: pts[i].x - nx * hw, y: pts[i].y - ny * hw });
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (var j = 1; j < left.length; j++) ctx.lineTo(left[j].x, left[j].y);
    for (var k = right.length - 1; k >= 0; k--) ctx.lineTo(right[k].x, right[k].y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function traceMongEar(ctx, side, crownY, perk, inset) {
    var ins = inset || 0;
    var ox = side * (0.415 - ins * 0.58);
    var oy = -0.075 - ins * 0.62;
    var ix = side * (0.08 + ins * 0.78);
    var iy = crownY + 0.032 + ins * 0.34;
    var tx = side * (0.33 - ins * 0.2);
    var ty = crownY - 0.164 - perk + ins * 0.8;
    var r = Math.max(0.032, 0.072 - ins * 0.28);
    var inSX = tx - side * r * 0.84;
    var inSY = ty + r * 0.72;
    var outSX = tx + side * r * 0.72;
    var outSY = ty + r * 0.88;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.quadraticCurveTo(side * (0.43 - ins * 0.58), (oy + outSY) * 0.5 - 0.01, outSX, outSY);
    ctx.quadraticCurveTo(tx, ty - 0.022, inSX, inSY);
    ctx.quadraticCurveTo((inSX + ix) * 0.5, (inSY + iy) * 0.5 - 0.008, ix, iy);
    ctx.quadraticCurveTo((ix + ox) * 0.5, Math.max(oy, iy) + 0.025, ox, oy);
    ctx.closePath();
  }

  function traceMongBody(ctx, seed) {
    var n = 84;
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var sinA = Math.sin(a);
      var cosA = Math.cos(a);
      var rx = 0.5 * (sinA > 0 ? 1 + 0.03 * Math.sin(sinA * Math.PI) : 0.96);
      var ry = sinA > 0 ? 0.345 : 0.365;
      var flatBottom = sinA > 0.62 ? 1 - 0.12 * Math.pow((sinA - 0.62) / 0.38, 1.5) : 1;
      var w = 1 + wobble(a, 0.011, seed);
      var px = cosA * rx * w;
      var py = sinA * ry * flatBottom * w;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawSleepingMongmangi(ctx, cx, cy, unit, showShadow, withEars) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(unit, unit);

    var crownY = -0.355;

    if (showShadow) {
      traceWobblyEllipse(ctx, 0, 0.34, 0.62, 0.115, 2.1, 0.04, 48);
      ctx.fillStyle = 'rgba(42, 38, 32, 0.13)';
      ctx.fill();
    }

    /* Sleepy brush wisps matching first-ire.ko.jpg */
    ctx.save();
    ctx.strokeStyle = '#24221F';
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.034;
    ctx.beginPath();
    ctx.moveTo(0.41, -0.14);
    ctx.quadraticCurveTo(0.56, -0.22, 0.64, -0.19);
    ctx.stroke();
    ctx.lineWidth = 0.025;
    ctx.beginPath();
    ctx.moveTo(0.44, -0.05);
    ctx.quadraticCurveTo(0.59, -0.10, 0.65, -0.06);
    ctx.stroke();
    ctx.restore();

    /* Outer wet-ink bleed halo */
    ctx.save();
    ctx.scale(1.032, 1.035);
    ctx.fillStyle = 'rgba(27, 26, 24, 0.16)';
    traceMongBody(ctx, 1.4);
    ctx.fill();
    if (withEars) {
      traceMongEar(ctx, -1, crownY, -0.03, 0);
      ctx.fill();
      traceMongEar(ctx, 1, crownY, -0.03, 0);
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#1B1A18';
    traceMongBody(ctx, 1.4);
    ctx.fill();
    if (withEars) {
      traceMongEar(ctx, -1, crownY, -0.03, 0);
      ctx.fill();
      traceMongEar(ctx, 1, crownY, -0.03, 0);
      ctx.fill();
    }

    var grad = ctx.createRadialGradient(-0.08, -0.1, 0.04, 0, 0.02, 0.56);
    grad.addColorStop(0, 'rgba(68, 64, 58, 0.24)');
    grad.addColorStop(0.6, 'rgba(27, 26, 24, 0)');
    grad.addColorStop(1, 'rgba(12, 11, 10, 0.22)');
    ctx.fillStyle = grad;
    traceMongBody(ctx, 1.4);
    ctx.fill();

    if (withEars) {
      var sides = [-1, 1];
      for (var s = 0; s < 2; s++) {
        traceMongEar(ctx, sides[s], crownY, -0.03, 0.06);
        ctx.fillStyle = 'rgba(154, 104, 94, 0.40)';
        ctx.fill();
      }
    }

    /* Peaceful curved closed eyes */
    ctx.strokeStyle = '#F4EFE4';
    ctx.lineWidth = 0.036;
    ctx.lineCap = 'round';
    var exs = [-0.185, 0.185];
    for (var e = 0; e < 2; e++) {
      ctx.beginPath();
      ctx.arc(exs[e], 0.055, 0.055, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawHanjiFibers(ctx, w, h, seed, density) {
    var rng = makeRng(seed);
    ctx.save();
    for (var i = 0; i < density; i++) {
      var x = rng() * w;
      var y = rng() * h;
      var len = (0.016 + rng() * 0.052) * Math.min(w, h);
      var ang = rng() * Math.PI * 2;
      var bend = (rng() - 0.5) * len * 0.55;
      var ex = x + Math.cos(ang) * len;
      var ey = y + Math.sin(ang) * len;
      var cx = (x + ex) * 0.5 - Math.sin(ang) * bend;
      var cy = (y + ey) * 0.5 + Math.cos(ang) * bend;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.lineWidth = 0.6 + rng() * 1.05;
      ctx.strokeStyle = i % 3 === 0
        ? 'rgba(255, 253, 248, ' + (0.28 + rng() * 0.24).toFixed(3) + ')'
        : 'rgba(170, 152, 126, ' + (0.075 + rng() * 0.085).toFixed(3) + ')';
      ctx.stroke();
    }
    ctx.restore();
  }

  /* =========================================================================
   * Stage 1: Interactive Ink Grinding Canvas (Drag + Tap + Gaze + Ink Bleed)
   * ========================================================================= */
  var stageWrap = doc.getElementById('try-canvas-wrap');
  var mongCanvas = doc.getElementById('try-mong-canvas');
  var postcardCanvas = doc.getElementById('try-postcard');
  var stageSection = doc.getElementById('try-stage');
  var resultSection = doc.getElementById('try-result');
  var wordInput = doc.getElementById('try-word');
  var grindBtn = doc.getElementById('try-grind-btn');
  var offerBtn = doc.getElementById('try-offer-btn');
  var saveBtn = doc.getElementById('try-save-btn');
  var shareBtn = doc.getElementById('try-share-btn');
  var againBtn = doc.getElementById('try-again-btn');
  var toneLabel = doc.getElementById('try-tone-label');
  var meterFill = doc.getElementById('try-meter-fill');
  var statusEl = doc.getElementById('try-status');
  var captionEl = doc.getElementById('try-postcard-caption');
  var chips = doc.querySelectorAll('.try-chip');

  var reducedMotion = false;
  try {
    if (typeof win.matchMedia === 'function') {
      var mq = win.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotion = Boolean(mq && mq.matches);
    }
  } catch (_) {
    reducedMotion = false;
  }

  var state = {
    inkPercent: 0,
    selectedChipIdx: 0,
    selectedChip: chips.length ? (chips[0].getAttribute('data-chip') || '') : '',
    selectedMotif: chips.length ? (chips[0].getAttribute('data-motif') || 'moon') : 'moon',
    variantCount: 0,
    phase: 'idle',
    animSec: 0,
    tapAtSec: -10,
    inputBlinkSec: -10,
    nightStartSec: -10,
    gazeX: 0,
    gazeY: 0,
    dragging: false,
    lastDragX: 0,
    lastDragY: 0,
    dragMoved: false,
    ripples: [],
    blots: [],
    lastMotif: MOTIFS[0],
  };

  function announce(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function inkToneIndex(pct) {
    return pct < 34 ? 0 : pct < 68 ? 1 : 2;
  }

  function syncToneUi() {
    var pct = Math.round(state.inkPercent);
    var label = UI_TEXT.tones[inkToneIndex(pct)];
    if (toneLabel) toneLabel.textContent = UI_TEXT.toneReadout(pct, label);
    if (meterFill && meterFill.style) meterFill.style.width = pct + '%';
    if (stageWrap) stageWrap.setAttribute('data-ground', pct > 0 ? '1' : '0');
  }

  function syncChipPressed(activeIdx) {
    for (var i = 0; i < chips.length; i++) {
      chips[i].setAttribute('aria-pressed', i === activeIdx ? 'true' : 'false');
    }
  }

  function buildStageTailSpine(tailLift, swayDeg, tipFlexDeg) {
    var n = 22;
    var ds = 0.74 / (n - 1);
    var pts = [{ x: -0.43, y: 0.14 }];
    var baseAngle = 142 - 12 * tailLift;
    for (var i = 1; i < n; i++) {
      var u = i / (n - 1);
      var bend = u < 0.5
        ? -8 * u
        : -4 - 44 * Math.pow((u - 0.5) / 0.5, 0.9) + 12 * Math.sin(((u - 0.5) / 0.5) * Math.PI);
      var sway = swayDeg * (0.22 + 0.78 * u);
      var tipFlex = u > 0.48 ? tipFlexDeg * ((u - 0.48) / 0.52) : 0;
      var deg = Math.max(54, Math.min(156, baseAngle + bend + sway + tipFlex));
      var rad = (deg * Math.PI) / 180;
      var prev = pts[i - 1];
      pts.push({ x: prev.x + Math.cos(rad) * ds, y: prev.y - Math.sin(rad) * ds });
    }
    return pts;
  }

  function drawStageBrushTail(ctx, tailLift, swayDeg, tipFlexDeg) {
    var spine = buildStageTailSpine(tailLift, swayDeg, tipFlexDeg);
    var split = 10;
    var handle = spine.slice(0, split + 1);
    var hwOuter = [];
    var hwCore = [];
    for (var i = 0; i < handle.length; i++) {
      var u = i / (handle.length - 1);
      var w = 0.074 - 0.006 * u;
      hwOuter.push(w + 0.016);
      hwCore.push(w);
    }
    drawTaperedStroke(ctx, handle, hwOuter, '#2B231A', 1);
    drawTaperedStroke(ctx, handle, hwCore, '#5A4732', 1);

    var hair = spine.slice(split - 1);
    var hairW = [];
    var inkW = [];
    for (var j = 0; j < hair.length; j++) {
      var v = j / (hair.length - 1);
      var belly = Math.sin(Math.pow(v, 0.72) * Math.PI);
      hairW.push(0.012 + 0.18 * belly * (0.48 + 0.52 * (1 - v)));
      inkW.push(0.009 + 0.148 * belly * (0.56 + 0.44 * (1 - v)));
    }
    drawTaperedStroke(ctx, hair, hairW, '#6E6961', 1);
    drawTaperedStroke(ctx, hair, inkW, '#1B1A18', 1);
  }

  var stagePaperCache = null;

  function renderStageFrame() {
    if (!mongCanvas) return;
    try {
      var ctx = mongCanvas.getContext('2d');
      if (!ctx) return;
      var w = mongCanvas.width;
      var h = mongCanvas.height;

      if (!stagePaperCache && typeof doc.createElement === 'function') {
        try {
          var off = doc.createElement('canvas');
          if (off && off.getContext) {
            off.width = w;
            off.height = h;
            var octx = off.getContext('2d');
            if (octx) {
              var bg = octx.createRadialGradient(w * 0.5, h * 0.38, w * 0.08, w * 0.5, h * 0.5, w * 0.72);
              bg.addColorStop(0, '#FAF7F1');
              bg.addColorStop(0.68, '#F5EFE3');
              bg.addColorStop(1, '#EBE2D2');
              octx.fillStyle = bg;
              octx.fillRect(0, 0, w, h);
              drawHanjiFibers(octx, w, h, 4091, 85);
              stagePaperCache = off;
            }
          }
        } catch (_) {
          stagePaperCache = null;
        }
      }

      if (stagePaperCache && typeof ctx.drawImage === 'function') {
        ctx.drawImage(stagePaperCache, 0, 0);
      } else {
        ctx.fillStyle = '#F7F3EC';
        ctx.fillRect(0, 0, w, h);
      }

    var t = reducedMotion ? 0 : state.animSec;
    var inkFrac = clamp01(state.inkPercent / 100);
    var tapSince = state.tapAtSec >= 0 ? state.animSec - state.tapAtSec : -1;
    var inputSince = state.inputBlinkSec >= 0 ? state.animSec - state.inputBlinkSec : -1;
    var nightProgress = state.phase === 'night' ? clamp01((state.animSec - state.nightStartSec) / 2.2) : 0;

    /* Organic ink blotches left by rubbing/grinding along hanji fibers */
    for (var b = 0; b < state.blots.length; b++) {
      var bl = state.blots[b];
      var ageB = Math.max(0, state.animSec - bl.start);
      var spread = 1 + Math.min(ageB, 1.4) * 0.45;
      ctx.save();
      traceWobblyEllipse(ctx, bl.x * w, bl.y * h, bl.r * spread, bl.r * 0.62 * spread, bl.seed, 0.09, 36);
      ctx.fillStyle = 'rgba(34, 32, 29, ' + (bl.alpha * (0.55 + inkFrac * 0.45)).toFixed(3) + ')';
      ctx.fill();
      ctx.restore();
    }

    var breath = reducedMotion ? 0 : Math.sin((t * Math.PI * 2) / 3.6);
    var blinkPhase = t % 4.4;
    var blink = !reducedMotion && blinkPhase > 2.6 && blinkPhase < 2.75
      ? Math.sin(((blinkPhase - 2.6) / 0.15) * Math.PI)
      : 0;
    if (!reducedMotion && inputSince >= 0 && inputSince < 0.24) {
      blink = Math.max(blink, Math.sin((inputSince / 0.24) * Math.PI));
    }
    if (nightProgress > 0.22) blink = clamp01((nightProgress - 0.22) / 0.32);

    var tailLift = 0.20 + inkFrac * 0.28;
    var swayDeg = reducedMotion ? 0 : 5 * Math.sin((t * Math.PI * 2) / 2.8);
    var tipFlexDeg = reducedMotion ? 0 : 7 * Math.sin((t * Math.PI * 2) / 2.8 - 0.7);
    var squish = 0;
    var markAlpha = 0;

    if (!reducedMotion && tapSince >= 0 && tapSince < 1.6) {
      var env = (tapSince < 0.22 ? smoothstep(0, 0.22, tapSince) : 1) * (tapSince > 0.9 ? 1 - smoothstep(0.9, 1.6, tapSince) : 1);
      tailLift = clamp01(tailLift + 0.55 * env);
      swayDeg += 10 * Math.sin(tapSince * 13) * Math.exp(-tapSince * 1.7);
      tipFlexDeg += 13 * Math.sin(tapSince * 13 - 0.8) * Math.exp(-tapSince * 1.7);
      squish = 0.028 * Math.sin(tapSince * 10) * Math.exp(-tapSince * 2.5);
      markAlpha = env * 0.88;
    }

    var cx = w * 0.54;
    var cy = h * 0.58;
    var unit = Math.min(w * 0.38, h * 0.70);

    /* Expanding inkstone water ripples */
    for (var r = 0; r < state.ripples.length; r++) {
      var rp = state.ripples[r];
      var age = state.animSec - rp.start;
      if (age < 0 || age > 1.7) continue;
      var prog = age / 1.7;
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 32, 29, ' + ((1 - prog) * 0.28).toFixed(3) + ')';
      ctx.lineWidth = 2.0 * (1 - prog * 0.5);
      traceWobblyEllipse(ctx, rp.x * w, rp.y * h, unit * (0.28 + prog * 0.85), unit * (0.10 + prog * 0.28), rp.seed, 0.04, 48);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(unit, unit);

    /* Ink puddle grows and deepens continuously from 0% to 100% */
    var poolAlpha = 0.09 + inkFrac * 0.19;
    var poolGrow = 0.95 + inkFrac * 0.28 - breath * 0.012;
    ctx.save();
    ctx.scale(poolGrow, 1);
    traceWobblyEllipse(ctx, 0, 0.33, 0.66, 0.135, 2.4, 0.048, 56);
    ctx.fillStyle = 'rgba(32, 30, 27, ' + poolAlpha.toFixed(3) + ')';
    ctx.fill();
    ctx.restore();

    var sy = 1 + breath * 0.019 - squish;
    var sx = 1 - breath * 0.008 + squish * 0.7;
    ctx.save();
    ctx.translate(0, 0.34);
    ctx.scale(sx, sy);
    ctx.translate(0, -0.34);

    drawStageBrushTail(ctx, tailLift, swayDeg, tipFlexDeg);

    var crownY = -0.355;
    ctx.save();
    ctx.scale(1.028, 1.03);
    ctx.fillStyle = 'rgba(27, 26, 24, 0.2)';
    traceMongBody(ctx, 1.1);
    ctx.fill();
    traceMongEar(ctx, -1, crownY, markAlpha * 0.016, 0);
    ctx.fill();
    traceMongEar(ctx, 1, crownY, markAlpha * 0.016, 0);
    ctx.fill();
    ctx.restore();

    var bodyShade = Math.round(44 - inkFrac * 24);
    ctx.fillStyle = 'rgb(' + bodyShade + ',' + (bodyShade - 2) + ',' + (bodyShade - 4) + ')';
    traceMongBody(ctx, 1.1);
    ctx.fill();
    traceMongEar(ctx, -1, crownY, markAlpha * 0.016, 0);
    ctx.fill();
    traceMongEar(ctx, 1, crownY, markAlpha * 0.016, 0);
    ctx.fill();

    var shade = ctx.createRadialGradient(-0.08, -0.1, 0.05, 0, 0.02, 0.56);
    shade.addColorStop(0, 'rgba(66, 62, 56, 0.24)');
    shade.addColorStop(0.58, 'rgba(27, 26, 24, 0)');
    shade.addColorStop(1, 'rgba(10, 9, 8, 0.24)');
    ctx.fillStyle = shade;
    traceMongBody(ctx, 1.1);
    ctx.fill();

    var sides = [-1, 1];
    for (var s = 0; s < 2; s++) {
      traceMongEar(ctx, sides[s], crownY, markAlpha * 0.016, 0.058);
      ctx.fillStyle = 'rgba(160, 108, 97, 0.52)';
      ctx.fill();
    }

    var gxOff = reducedMotion ? 0 : state.gazeX;
    var gyOff = reducedMotion ? 0 : state.gazeY;
    var exs = [-0.188, 0.188];
    if (blink > 0.72) {
      ctx.strokeStyle = '#F4EFE4';
      ctx.lineWidth = 0.036;
      ctx.lineCap = 'round';
      for (var e1 = 0; e1 < 2; e1++) {
        ctx.beginPath();
        ctx.arc(exs[e1] + gxOff, 0.045 + gyOff, 0.056, 0.18 * Math.PI, 0.82 * Math.PI);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#F4EFE4';
      var eyeRy = 0.056 * (1 - blink * 0.82);
      for (var e2 = 0; e2 < 2; e2++) {
        ctx.beginPath();
        ctx.ellipse(exs[e2] + gxOff, 0.045 + gyOff, 0.056, Math.max(0.01, eyeRy), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (markAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = markAlpha;
      ctx.strokeStyle = '#252320';
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.048;
      ctx.beginPath();
      ctx.moveTo(-0.52, crownY - 0.14);
      ctx.lineTo(-0.46, crownY - 0.03);
      ctx.moveTo(-0.62, crownY - 0.05);
      ctx.lineTo(-0.52, crownY + 0.02);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();

    if (nightProgress > 0) {
      ctx.save();
      var washA = smoothstep(0, 1, nightProgress) * 0.78;
      ctx.fillStyle = 'rgba(20, 25, 36, ' + washA.toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
      for (var k = 0; k < 3; k++) {
        var rp2 = clamp01(nightProgress * 1.3 - k * 0.24);
        if (rp2 <= 0) continue;
        ctx.strokeStyle = 'rgba(218, 194, 146, ' + ((1 - rp2) * 0.38).toFixed(3) + ')';
        ctx.lineWidth = 1.8;
        traceWobblyEllipse(ctx, cx, cy, unit * (0.25 + rp2 * 1.45), unit * (0.18 + rp2 * 1.05), 3.1 + k, 0.04, 56);
        ctx.stroke();
      }
      ctx.restore();
    }
    } catch (_) {
      /* tolerate restricted 2D canvas environments without throwing pageerror */
    }
  }

  /* =========================================================================
   * Stage 2: Authentic Inverse-Mapped Mathematical Suminagashi Engine
   * (Jaffer & Lu area-preserving marbling matching apps/mobile marbleSrc.ts)
   * ========================================================================= */
  function buildSuminagashiScene(motifId, seed, inkPercent) {
    var rng = makeRng(seed + 41);
    var B = 0.28 + clamp01(inkPercent / 100) * 0.62;
    var pre = [];
    var post = [];

    function addRings(cx, cy, count, areaR, goldIndices, toneBias) {
      var weights = [];
      var kinds = [];
      var lastClear = true;
      var wsum = 0;
      for (var i = 0; i < count; i++) {
        var clear = !lastClear && i > 0 && rng() < (0.40 - 0.14 * B);
        lastClear = clear;
        var pick = rng();
        var lv = pick < 0.30 ? 0.18 : pick < 0.70 ? 0.42 : 0.72;
        var fade = i < count * 0.25 ? 0.32 + (0.68 * i) / (count * 0.25) : 1;
        kinds.push(clear ? 0 : Math.min(0.92, lv * toneBias * fade));
        var u = rng();
        var wt = clear ? 0.32 + 0.85 * u : 0.38 + (1.35 + 1.8 * B) * u * u;
        weights.push(wt);
        wsum += wt;
      }
      for (var j = Math.max(0, count - 3); j < count; j++) {
        kinds[j] = Math.min(kinds[j], 0.20 * toneBias);
      }
      var area = areaR * areaR;
      var tail = 0;
      var finalR = new Array(count);
      for (var k = count - 1; k >= 0; k--) {
        tail += (area * weights[k]) / wsum;
        finalR[k] = Math.sqrt(tail);
      }
      for (var m = 0; m < count; m++) {
        if (goldIndices.indexOf(m) >= 0) {
          pre.push({ k: 0, x: cx, y: cy, r: Math.sqrt(2 * finalR[m] * 0.0030), ink: 1, gold: 1, seat: 0 });
        }
        pre.push({ k: 0, x: cx, y: cy, r: Math.sqrt((area * weights[m]) / wsum), ink: kinds[m], gold: 0, seat: 0 });
      }
    }

    var palette;
    var fadeCenter;

    if (motifId === 'moon') {
      /* 달빛 먹결: deep sumi-indigo swirl embracing a warm clear-water full moon & gold arc */
      palette = { ink: [28, 36, 54], light: [54, 66, 90], gold: [196, 162, 92] };
      addRings(0.08, -0.09, 22, 0.44, [8, 16], 0.92 + B * 0.22);
      post.push({ k: 2, x: 0.08, y: -0.09, angle: 1.85, rad: 0.34 });
      post.push({ k: 1, x: -0.10, y: 0.04, dx: 0.095, dy: -0.04, lam: 0.22, gauss: 1 });
      post.push({ k: 1, x: 0.14, y: -0.14, dx: -0.065, dy: 0.055, lam: 0.24, gauss: 1 });
      post.push({ k: 3, dx: 0, dy: 1, amp: 0.008, freq: 11, phase: rng() * 6.28 });
      /* Clear-water luminous full moon with fine gold-leaf rim */
      post.push({ k: 0, x: -0.09, y: -0.14, r: 0.015, ink: 1, gold: 1, seat: 0 });
      post.push({ k: 0, x: -0.09, y: -0.14, r: 0.118, ink: 0, gold: 0, seat: 0 });
      /* Quiet clear-water seat for sleeping Mongmangi below */
      post.push({ k: 0, x: 0.06, y: 0.24, r: 0.092, ink: 0, gold: 0, seat: 1 });
      fadeCenter = { x: 0, y: -0.02, r: 0.48 };
    } else if (motifId === 'sea') {
      /* 바다 파문: deep blue-sumi horizontal flowing suminagashi & golden water shimmer */
      palette = { ink: [24, 44, 62], light: [66, 92, 114], gold: [198, 164, 92] };
      addRings(0.05, 0.02, 24, 0.43, [7, 13, 19], 0.88 + B * 0.24);
      post.push({ k: 4, x: 0.05, y: 0.02, sx: 1.62, sy: 0.56 });
      post.push({ k: 1, x: 0, y: -0.14, dx: 0.09, dy: 0.004, lam: 0.055, gauss: 1 });
      post.push({ k: 1, x: 0, y: 0.03, dx: -0.10, dy: 0.006, lam: 0.065, gauss: 1 });
      post.push({ k: 1, x: 0, y: 0.18, dx: 0.08, dy: -0.004, lam: 0.058, gauss: 1 });
      post.push({ k: 3, dx: 0, dy: 1, amp: 0.014, freq: 14, phase: rng() * 6.28 });
      post.push({ k: 2, x: 0.22, y: -0.08, angle: -0.85, rad: 0.26 });
      /* Tiny gold shimmer drop on distant water */
      post.push({ k: 0, x: -0.22, y: -0.19, r: 0.012, ink: 1, gold: 1, seat: 0 });
      post.push({ k: 0, x: -0.22, y: -0.19, r: 0.026, ink: 0.05, gold: 0, seat: 0 });
      post.push({ k: 0, x: -0.02, y: 0.21, r: 0.095, ink: 0, gold: 0, seat: 1 });
      fadeCenter = { x: 0, y: 0.02, r: 0.48 };
    } else if (motifId === 'teacup') {
      /* 찻잔 둘: warm light-sumi & sepia rising marbled steam matching 04-hanji-postcard.png */
      palette = { ink: [54, 48, 42], light: [108, 100, 90], gold: [194, 158, 88] };
      addRings(0.02, -0.09, 20, 0.34, [6, 14], 0.82 + B * 0.24);
      post.push({ k: 4, x: 0.02, y: -0.09, sx: 0.64, sy: 1.54 });
      post.push({ k: 2, x: -0.05, y: 0.04, angle: 1.55, rad: 0.15 });
      post.push({ k: 2, x: 0.07, y: -0.14, angle: -1.75, rad: 0.14 });
      post.push({ k: 3, dx: 1, dy: 0, amp: 0.036, freq: 11.5, phase: 0.6 + rng() * 1.4 });
      post.push({ k: 1, x: 0.02, y: -0.12, dx: 0.048, dy: -0.02, lam: 0.14, gauss: 1 });
      fadeCenter = { x: 0.01, y: -0.04, r: 0.49 };
    } else {
      /* 새벽 안개결 (dawn): pale celadon-ink vertical mist suminagashi & airy breathing space */
      palette = { ink: [48, 66, 66], light: [102, 124, 120], gold: [200, 168, 98] };
      addRings(-0.04, 0.04, 21, 0.40, [8, 15], 0.78 + B * 0.24);
      post.push({ k: 4, x: -0.04, y: 0.04, sx: 0.80, sy: 1.38 });
      post.push({ k: 1, x: -0.15, y: 0.06, dx: 0.012, dy: -0.11, lam: 0.085, gauss: 1 });
      post.push({ k: 1, x: 0.03, y: 0.02, dx: -0.010, dy: -0.13, lam: 0.095, gauss: 1 });
      post.push({ k: 1, x: 0.18, y: 0.10, dx: 0.010, dy: -0.09, lam: 0.080, gauss: 1 });
      post.push({ k: 2, x: 0.06, y: -0.06, angle: 1.15, rad: 0.25 });
      post.push({ k: 3, dx: 1, dy: 0, amp: 0.016, freq: 9.5, phase: rng() * 6.28 });
      post.push({ k: 0, x: -0.06, y: 0.22, r: 0.096, ink: 0, gold: 0, seat: 1 });
      fadeCenter = { x: 0, y: 0.02, r: 0.47 };
    }

    return { pre: pre, post: post, palette: palette, fadeCenter: fadeCenter };
  }

  function evalMarbleSample(px, py, scene, out) {
    /* Subtle organic paper-fiber breath */
    var x = px + (vnoise(px * 7.0 + 3.1, py * 7.0 + 3.1) - 0.5) * 0.0085;
    var y = py + (vnoise(px * 7.0 + 11.7, py * 7.0 + 11.7) - 0.5) * 0.0085;

    for (var li = 0; li < 2; li++) {
      var ops = li === 0 ? scene.post : scene.pre;
      for (var i = ops.length - 1; i >= 0; i--) {
        var op = ops[i];
        if (op.k === 0) {
          var dx = x - op.x;
          var dy = y - op.y;
          var l2 = dx * dx + dy * dy;
          var wob = op.seat ? 0 : (op.ink < 0.02 ? 0.065 : 0.028);
          var rr = op.r;
          if (wob > 0) {
            var invL = 1 / Math.max(Math.sqrt(l2), 1e-6);
            var nx = dx * invL;
            var ny = dy * invL;
            rr *= 1 + wob * (vnoise(nx * 2.8 + op.x * 37, ny * 2.8 + op.y * 37) - 0.5);
          }
          var r2 = rr * rr;
          if (l2 < r2) {
            out.hit = 1;
            out.ink = op.ink;
            out.gold = op.gold;
            out.seat = op.seat;
            out.t2 = l2 / r2;
            out.px = x;
            out.py = y;
            return;
          }
          var k = Math.sqrt(1 - r2 / l2);
          x = op.x + dx * k;
          y = op.y + dy * k;
        } else if (op.k === 1) {
          var ml = Math.hypot(op.dx, op.dy) || 1e-6;
          var mhx = op.dx / ml;
          var mhy = op.dy / ml;
          var dist = Math.abs((x - op.x) * -mhy + (y - op.y) * mhx);
          var f = op.gauss ? Math.exp(-(dist * dist) / (op.lam * op.lam)) : op.lam / (dist + op.lam);
          x -= op.dx * f;
          y -= op.dy * f;
        } else if (op.k === 2) {
          var cx = x - op.x;
          var cy = y - op.y;
          var cl2 = cx * cx + cy * cy;
          var ang = -op.angle * Math.exp(-cl2 / (op.rad * op.rad));
          var ca = Math.cos(ang);
          var sa = Math.sin(ang);
          x = op.x + ca * cx - sa * cy;
          y = op.y + sa * cx + ca * cy;
        } else if (op.k === 3) {
          var s = x * -op.dy + y * op.dx;
          var wv = op.amp * Math.sin(op.freq * s + op.phase);
          x -= op.dx * wv;
          y -= op.dy * wv;
        } else {
          x = op.x + (x - op.x) / op.sx;
          y = op.y + (y - op.y) / op.sy;
        }
      }
    }
    out.hit = 0;
    out.ink = 0;
    out.gold = 0;
    out.seat = 0;
    out.t2 = 0;
    out.px = x;
    out.py = y;
  }

  function shadeMarbleSample(res, scene, out) {
    if (!res.hit || res.seat) {
      out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 0;
      return;
    }
    var pal = scene.palette;
    if (res.gold) {
      var shimmer = 0.90 + 0.18 * vnoise(res.px * 42, res.py * 42);
      out[0] = Math.min(255, pal.gold[0] * shimmer);
      out[1] = Math.min(255, pal.gold[1] * shimmer);
      out[2] = Math.min(255, pal.gold[2] * shimmer);
      out[3] = 0.92;
      return;
    }
    if (res.ink <= 0.005) {
      out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 0;
      return;
    }
    var t2 = res.t2;
    var edge = smoothstep(0.76, 1.0, t2) + 0.48 * smoothstep(0.14, 0.0, t2);
    var pool = vnoise(res.px * 9.5 + res.ink * 17, res.py * 9.5 + res.ink * 17);
    var grain = vnoise(res.px * 120, res.py * 120);
    var dens = res.ink * (1 + 0.48 * edge) * (0.74 + 0.52 * pool) * (0.90 + 0.12 * grain);
    var mixT = smoothstep(0.12, 0.65, res.ink);
    out[0] = pal.light[0] + (pal.ink[0] - pal.light[0]) * mixT;
    out[1] = pal.light[1] + (pal.ink[1] - pal.light[1]) * mixT;
    out[2] = pal.light[2] + (pal.ink[2] - pal.light[2]) * mixT;
    out[3] = clamp01(dens * 0.90);
  }

  function renderSuminagashiLayer(ctx, gx, gy, gw, gh, motifId, seed, inkPercent) {
    try {
      var scene = buildSuminagashiScene(motifId, seed, inkPercent);
      if (typeof doc.createElement !== 'function') return;
      var off = doc.createElement('canvas');
      if (!off || !off.getContext) return;

      var bw = 360;
      var bh = 468;
      off.width = bw;
      off.height = bh;
      var octx = off.getContext('2d');
      if (!octx || typeof octx.createImageData !== 'function' || typeof octx.putImageData !== 'function') return;

      var img = octx.createImageData(bw, bh);
      var data = img.data;
      var unit = bw * 1.02;
      var invUnit = 1 / unit;
      var ox = bw * 0.5;
      var oy = bh * 0.5;
      var fc = scene.fadeCenter;
      var subOx = [-0.25 * invUnit, 0.25 * invUnit, -0.25 * invUnit, 0.25 * invUnit];
      var subOy = [-0.25 * invUnit, -0.25 * invUnit, 0.25 * invUnit, 0.25 * invUnit];
      var res0 = { hit: 0, ink: 0, gold: 0, seat: 0, t2: 0, px: 0, py: 0 };
      var sres = { hit: 0, ink: 0, gold: 0, seat: 0, t2: 0, px: 0, py: 0 };
      var col = [0, 0, 0, 0];
      var scol = [0, 0, 0, 0];

      for (var iy = 0; iy < bh; iy++) {
        var pyBase = (iy - oy) * invUnit;
        for (var ix = 0; ix < bw; ix++) {
          var pxBase = (ix - ox) * invUnit;
          var fd = Math.hypot(pxBase - fc.x, (pyBase - fc.y) * 0.84);
          var edgeN = (vnoise(ix * 0.025, iy * 0.025) - 0.5) * 0.07;
          var mask = 1 - smoothstep(fc.r * 0.84, fc.r * 1.08, fd + edgeN);
          if (mask <= 0.003) continue;

          var jx = (vnoise(ix * 0.18, iy * 0.18) - 0.5) * 0.0022;
          var jy = (vnoise(ix * 0.18 + 7.3, iy * 0.18 + 7.3) - 0.5) * 0.0022;
          var sx0 = pxBase + jx;
          var sy0 = pyBase + jy;
          evalMarbleSample(sx0, sy0, scene, res0);
          shadeMarbleSample(res0, scene, col);

          if (res0.gold || (res0.hit && (res0.t2 > 0.84 || res0.t2 < 0.08))) {
            var ar = 0;
            var ag = 0;
            var ab = 0;
            var aa = 0;
            for (var s = 0; s < 4; s++) {
              evalMarbleSample(sx0 + subOx[s], sy0 + subOy[s], scene, sres);
              shadeMarbleSample(sres, scene, scol);
              ar += scol[0] * scol[3];
              ag += scol[1] * scol[3];
              ab += scol[2] * scol[3];
              aa += scol[3];
            }
            aa *= 0.25;
            if (aa > 0.001) {
              var invA = 1 / (aa * 4);
              col[0] = ar * invA;
              col[1] = ag * invA;
              col[2] = ab * invA;
              col[3] = aa;
            } else {
              col[3] = 0;
            }
          }

          var alpha = col[3] * mask;
          if (alpha <= 0.003) continue;
          var idx = (iy * bw + ix) * 4;
          data[idx] = Math.round(col[0]);
          data[idx + 1] = Math.round(col[1]);
          data[idx + 2] = Math.round(col[2]);
          data[idx + 3] = Math.round(alpha * 255);
        }
      }

      octx.putImageData(img, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, gx, gy, gw, gh);
      ctx.restore();
    } catch (_) {
      /* safe fallback if offscreen marbling canvas throws */
    }
  }

  /* Minimal refined point objects layered harmoniously over suminagashi */
  function drawMotifOverlay(ctx, gx, gy, gw, gh, motifId, seed) {
    if (motifId === 'moon') {
      /* Subtle warm moon luminescence + delicate gold arc + sleeping Mongmangi in clear cove */
      var mx = gx + gw * 0.41;
      var my = gy + gh * 0.38;
      var glow = ctx.createRadialGradient(mx, my, 48, mx, my, 175);
      glow.addColorStop(0, 'rgba(252, 248, 238, 0.52)');
      glow.addColorStop(0.6, 'rgba(248, 242, 228, 0.16)');
      glow.addColorStop(1, 'rgba(247, 243, 236, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mx, my, 175, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.strokeStyle = 'rgba(196, 162, 92, 0.62)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(mx, my, 108, -Math.PI * 0.72, Math.PI * 0.18);
      ctx.stroke();
      ctx.restore();

      drawSleepingMongmangi(ctx, gx + gw * 0.56, gy + gh * 0.715, 114, false, true);
    } else if (motifId === 'sea') {
      /* Whisper-subtle golden surface shimmer lines + sleeping Mongmangi floating in cove */
      ctx.save();
      var rng = makeRng(seed + 88);
      ctx.strokeStyle = 'rgba(198, 164, 92, 0.44)';
      ctx.lineCap = 'round';
      for (var i = 0; i < 5; i++) {
        var sy = gy + gh * (0.32 + i * 0.032);
        var sw = 38 + rng() * 68;
        var sx = gx + gw * 0.28 + (rng() - 0.5) * 32;
        ctx.lineWidth = 1.3 + rng() * 0.6;
        ctx.beginPath();
        ctx.moveTo(sx - sw * 0.5, sy);
        ctx.quadraticCurveTo(sx, sy - 2.5, sx + sw * 0.5, sy);
        ctx.stroke();
      }
      ctx.restore();

      drawSleepingMongmangi(ctx, gx + gw * 0.48, gy + gh * 0.685, 114, false, true);
    } else if (motifId === 'teacup') {
      /* Refined translucent porcelain teacups echoing 04-hanji-postcard.png */
      var tableY = gy + gh * 0.75;
      ctx.save();
      traceWobblyEllipse(ctx, gx + gw * 0.50, tableY + 58, gw * 0.38, 18, seed + 12, 0.03, 48);
      ctx.fillStyle = 'rgba(72, 66, 58, 0.13)';
      ctx.fill();

      var cup1X = gx + gw * 0.39;
      var cup1Y = tableY - 22;
      drawSleepingMongmangi(ctx, cup1X, cup1Y - 72, 136, false, true);

      /* Cup 1 handle */
      ctx.strokeStyle = '#38342E';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(cup1X - 114, cup1Y - 12, 32, Math.PI * 0.42, Math.PI * 1.58);
      ctx.stroke();

      /* Cup 1 translucent glaze so suminagashi gently shows through ceramic */
      ctx.beginPath();
      ctx.moveTo(cup1X - 114, cup1Y - 52);
      ctx.bezierCurveTo(cup1X - 108, cup1Y + 42, cup1X - 68, cup1Y + 64, cup1X, cup1Y + 64);
      ctx.bezierCurveTo(cup1X + 68, cup1Y + 64, cup1X + 108, cup1Y + 42, cup1X + 114, cup1Y - 52);
      ctx.closePath();
      ctx.fillStyle = 'rgba(247, 243, 236, 0.72)';
      ctx.fill();
      ctx.strokeStyle = '#38342E';
      ctx.lineWidth = 3.0;
      ctx.stroke();

      /* Subtle gold glaze band & rim */
      ctx.beginPath();
      ctx.moveTo(cup1X - 104, cup1Y + 8);
      ctx.quadraticCurveTo(cup1X, cup1Y + 20, cup1X + 104, cup1Y + 8);
      ctx.strokeStyle = 'rgba(194, 158, 88, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cup1X, cup1Y - 52, 114, 15, 0, 0, Math.PI);
      ctx.strokeStyle = '#38342E';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      /* Cup 2 companion cup with tiny ink drop */
      var cup2X = gx + gw * 0.69;
      var cup2Y = tableY - 4;
      ctx.fillStyle = '#1B1A18';
      traceWobblyEllipse(ctx, cup2X, cup2Y - 40, 31, 22, seed + 8, 0.03, 36);
      ctx.fill();

      ctx.strokeStyle = '#38342E';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(cup2X + 74, cup2Y - 6, 23, -Math.PI * 0.56, Math.PI * 0.56);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cup2X - 74, cup2Y - 36);
      ctx.bezierCurveTo(cup2X - 70, cup2Y + 28, cup2X - 44, cup2Y + 44, cup2X, cup2Y + 44);
      ctx.bezierCurveTo(cup2X + 44, cup2Y + 44, cup2X + 70, cup2Y + 28, cup2X + 74, cup2Y - 36);
      ctx.closePath();
      ctx.fillStyle = 'rgba(247, 243, 236, 0.72)';
      ctx.fill();
      ctx.strokeStyle = '#38342E';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cup2X - 66, cup2Y + 6);
      ctx.quadraticCurveTo(cup2X, cup2Y + 14, cup2X + 66, cup2Y + 6);
      ctx.strokeStyle = 'rgba(194, 158, 88, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    } else {
      /* 새벽 안개결 (dawn): slender poetic gold-leaf crescent + sleeping Mongmangi in clear cove */
      var cx2 = gx + gw * 0.69;
      var cy2 = gy + gh * 0.24;
      ctx.save();
      ctx.translate(cx2, cy2);
      ctx.rotate(-0.32);
      ctx.fillStyle = '#C9A760';
      ctx.beginPath();
      ctx.arc(0, 0, 42, -Math.PI * 0.48, Math.PI * 0.48, true);
      ctx.bezierCurveTo(-18, 28, -18, -28, 3, -42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      drawSleepingMongmangi(ctx, gx + gw * 0.44, gy + gh * 0.695, 114, false, true);
    }
  }

  function traceDeckleRect(ctx, x, y, w, h, seed) {
    var step = 28;
    var rng = makeRng(seed);
    var jitter = function () { return (rng() - 0.5) * 4.4; };
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (var tx = x + step; tx < x + w; tx += step) ctx.lineTo(tx, y + jitter());
    ctx.lineTo(x + w, y);
    for (var ty = y + step; ty < y + h; ty += step) ctx.lineTo(x + w + jitter(), ty);
    ctx.lineTo(x + w, y + h);
    for (var bx = x + w - step; bx > x; bx -= step) ctx.lineTo(bx, y + h + jitter());
    ctx.lineTo(x, y + h);
    for (var by = y + h - step; by > y; by -= step) ctx.lineTo(x + jitter(), by);
    ctx.closePath();
  }

  function drawVermilionSeal(ctx, x, y, size, seed) {
    var rng = makeRng(seed + 777);
    ctx.save();
    ctx.beginPath();
    var r = 8;
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + size - r, y);
    ctx.quadraticCurveTo(x + size, y, x + size, y + r);
    ctx.lineTo(x + size, y + size - r);
    ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
    ctx.lineTo(x + r, y + size);
    ctx.quadraticCurveTo(x, y + size, x, y + size - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = '#B5432F';
    ctx.fill();

    ctx.strokeStyle = 'rgba(247, 243, 236, 0.82)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 7, y + 7, size - 14, size - 14);

    /* Korean serif stack explicitly for carved '몽' seal */
    ctx.fillStyle = '#F7F3EC';
    ctx.font = '700 ' + Math.round(size * 0.56) + 'px ' + KO_SERIF_STACK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('몽', x + size * 0.5, y + size * 0.53);

    ctx.fillStyle = 'rgba(247, 243, 236, 0.24)';
    for (var i = 0; i < 36; i++) {
      ctx.fillRect(x + rng() * size, y + rng() * size, 1.5 + rng() * 2.5, 1.5 + rng() * 2.0);
    }
    ctx.restore();
  }

  function wrapLines(ctx, text, maxWidth) {
    var words = text.split(' ');
    var lines = [];
    var current = '';
    for (var i = 0; i < words.length; i++) {
      var next = current ? current + ' ' + words[i] : words[i];
      if (ctx.measureText(next).width <= maxWidth || !current) {
        current = next;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function renderPostcard(motif, seed, inkPercent) {
    if (!postcardCanvas) return;
    try {
      var ctx = postcardCanvas.getContext('2d');
      if (!ctx) return;

    var W = 1080;
    var H = 1920;
    postcardCanvas.width = W;
    postcardCanvas.height = H;

    /* 1) Warm outer mat backdrop */
    var mat = ctx.createRadialGradient(W * 0.5, H * 0.35, 120, W * 0.5, H * 0.5, H * 0.72);
    mat.addColorStop(0, '#EFE7D6');
    mat.addColorStop(1, '#E2D7C2');
    ctx.fillStyle = mat;
    ctx.fillRect(0, 0, W, H);

    /* 2) Deckle-edged inner hanji sheet */
    ctx.save();
    ctx.shadowColor = 'rgba(34, 30, 24, 0.14)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 10;
    traceDeckleRect(ctx, 54, 62, W - 108, H - 124, seed + 13);
    ctx.fillStyle = '#F7F3EC';
    ctx.fill();
    ctx.restore();

    ctx.save();
    traceDeckleRect(ctx, 54, 62, W - 108, H - 124, seed + 13);
    ctx.clip();
    var sheetGlow = ctx.createRadialGradient(W * 0.5, H * 0.42, 80, W * 0.5, H * 0.5, H * 0.62);
    sheetGlow.addColorStop(0, '#FBF8F2');
    sheetGlow.addColorStop(0.7, '#F6F1E7');
    sheetGlow.addColorStop(1, '#EDE5D5');
    ctx.fillStyle = sheetGlow;
    ctx.fillRect(54, 62, W - 108, H - 124);
    drawHanjiFibers(ctx, W, H, seed + 59, 250);
    ctx.restore();

    traceDeckleRect(ctx, 54, 62, W - 108, H - 124, seed + 13);
    ctx.strokeStyle = 'rgba(176, 162, 138, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    /* 3) Top quiet dot rhythm & motif title */
    var dotY = 128;
    for (var d = 0; d < 4; d++) {
      var dx = W * 0.5 + (d - 1.5) * 28;
      ctx.beginPath();
      ctx.arc(dx, dotY, d === motif.dotIndex ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = d === motif.dotIndex ? '#2A2824' : 'rgba(130, 122, 110, 0.42)';
      ctx.fill();
      if (d === motif.dotIndex) {
        ctx.beginPath();
        ctx.arc(dx, dotY, 10.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(186, 152, 94, 0.58)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    var motifTitle = lang === 'en' ? motif.enTitle : motif.koTitle;
    ctx.fillStyle = '#6A6256';
    ctx.font = '400 26px ' + BODY_SERIF;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(motifTitle, W * 0.5, 178);

    /* 4) Authentic Mathematical Suminagashi + Minimal Point Object Gallery Frame */
    var gx = 122;
    var gy = 224;
    var gw = W - 244;
    var gh = 1100;

    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy, gw, gh);
    ctx.clip();

    renderSuminagashiLayer(ctx, gx, gy, gw, gh, motif.id, seed, inkPercent);
    drawMotifOverlay(ctx, gx, gy, gw, gh, motif.id, seed);
    /* Subtle hanji fibers over the ink print so the marbling feels absorbed into paper */
    ctx.save();
    ctx.translate(gx, gy);
    drawHanjiFibers(ctx, gw, gh, seed + 131, 70);
    ctx.restore();

    ctx.restore();

    /* Gallery double hairline border */
    ctx.strokeStyle = 'rgba(38, 36, 32, 0.26)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(gx, gy, gw, gh);
    ctx.strokeStyle = 'rgba(186, 152, 94, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(gx + 8, gy + 8, gw - 16, gh - 16);

    /* 5) Curated R11 Zero-Trace Poetic Line */
    var poeticLine = lang === 'en' ? motif.enLine : motif.koLine;
    var subLine = lang === 'en' ? motif.enSub : motif.koSub;
    ctx.fillStyle = '#24221F';
    ctx.font = (lang === 'en' ? '400 34px ' : '400 36px ') + BODY_SERIF;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var lines = wrapLines(ctx, poeticLine, gw - 44);
    var startY = lines.length > 1 ? 1446 : 1474;
    for (var li = 0; li < lines.length; li++) {
      ctx.fillText(lines[li], W * 0.5, startY + li * 58);
    }

    ctx.fillStyle = '#756E62';
    ctx.font = '400 24px ' + BODY_SERIF;
    ctx.fillText(subLine, W * 0.5, startY + lines.length * 58 + 30);

    /* 6) Quiet divider hairline */
    ctx.beginPath();
    ctx.moveTo(gx, 1656);
    ctx.lineTo(gx + gw, 1656);
    ctx.strokeStyle = 'rgba(192, 182, 164, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    /* 7) Bottom-left imprint & bottom-right vermilion '몽' seal */
    ctx.fillStyle = '#6A6256';
    ctx.font = '400 26px ' + EN_SERIF_STACK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('mongmang.ink', gx + 4, 1744);

    drawVermilionSeal(ctx, gx + gw - 82, 1702, 82, seed);
    } catch (_) {
      /* tolerate canvas render errors without pageerror */
    }
  }

  /* =========================================================================
   * Deterministic Motif Selection (R11 Zero-Trace)
   * ========================================================================= */
  function selectMotifAndSeed() {
    var typed = wordInput ? String(wordInput.value || '').trim().slice(0, 24) : '';
    var basis = typed || state.selectedChip || 'quiet';
    var seed = fnv1a(basis + '|' + Math.round(state.inkPercent) + '|' + state.variantCount);

    var motif = null;
    if (!typed && state.variantCount === 0) {
      for (var i = 0; i < MOTIFS.length; i++) {
        if (MOTIFS[i].id === state.selectedMotif) {
          motif = MOTIFS[i];
          break;
        }
      }
    }
    if (!motif) {
      var idx = (seed + state.variantCount) % MOTIFS.length;
      if (state.variantCount > 0 && state.lastMotif && MOTIFS[idx].id === state.lastMotif.id) {
        idx = (idx + 1) % MOTIFS.length;
      }
      motif = MOTIFS[idx];
    }
    return { motif: motif, seed: seed };
  }

  /* =========================================================================
   * Interaction Wiring, Pointer Grinding & Smooth Reveal Bloom
   * ========================================================================= */
  var rafId = null;
  var lastFrameMs = null;
  var nightTimer = null;

  function stopLoop() {
    if (rafId !== null && typeof win.cancelAnimationFrame === 'function') {
      win.cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastFrameMs = null;
  }

  function tick(nowMs) {
    rafId = null;
    if (reducedMotion || (stageSection && stageSection.hidden)) {
      lastFrameMs = null;
      return;
    }
    if (lastFrameMs !== null) {
      var dt = nowMs - lastFrameMs;
      if (dt > 0) state.animSec += Math.min(dt, 80) / 1000;
    }
    lastFrameMs = nowMs;
    renderStageFrame();
    if (typeof win.requestAnimationFrame === 'function') {
      rafId = win.requestAnimationFrame(tick);
    }
  }

  function startLoop() {
    if (reducedMotion || rafId !== null || typeof win.requestAnimationFrame !== 'function') return;
    rafId = win.requestAnimationFrame(tick);
  }

  function grindStep(deltaPct, normX, normY, silent) {
    if (state.phase === 'night') return;
    var prev = state.inkPercent;
    state.inkPercent = prev >= 100 && deltaPct >= 30 ? 34 : Math.min(100, prev + deltaPct);
    state.tapAtSec = state.animSec;

    var rx = typeof normX === 'number' ? normX : 0.54;
    var ry = typeof normY === 'number' ? normY : 0.72;
    state.ripples.push({ start: state.animSec, x: rx, y: ry, seed: state.inkPercent * 0.17 + state.animSec });
    if (state.ripples.length > 6) state.ripples.shift();

    state.blots.push({
      start: state.animSec,
      x: rx,
      y: ry,
      r: 18 + (state.inkPercent / 100) * 18,
      alpha: 0.045 + (state.inkPercent / 100) * 0.045,
      seed: state.blots.length * 2.3 + state.inkPercent,
    });
    if (state.blots.length > 14) state.blots.shift();

    syncToneUi();
    renderStageFrame();
    if (!silent) {
      var pct = Math.round(state.inkPercent);
      announce(UI_TEXT.ground(pct, UI_TEXT.tones[inkToneIndex(pct)]));
    }
  }

  function triggerBloomReveal() {
    if (!resultSection) return;
    if (reducedMotion || !resultSection.classList) {
      resultSection.hidden = false;
      return;
    }
    resultSection.classList.remove('try-bloom-ready');
    resultSection.classList.add('try-bloom-enter');
    resultSection.hidden = false;
    var promoted = false;
    var promote = function () {
      if (promoted) return;
      promoted = true;
      resultSection.classList.remove('try-bloom-enter');
      resultSection.classList.add('try-bloom-ready');
    };
    if (typeof win.requestAnimationFrame === 'function') {
      win.requestAnimationFrame(function () {
        win.requestAnimationFrame(promote);
      });
    }
    win.setTimeout(promote, 40);
  }

  function revealPostcard() {
    var pick = selectMotifAndSeed();
    state.lastMotif = pick.motif;
    state.phase = 'revealed';
    if (stageWrap) stageWrap.setAttribute('data-phase', 'idle');
    if (offerBtn) offerBtn.disabled = false;
    if (grindBtn) grindBtn.disabled = false;

    /* Clear typed text immediately (R11 Zero-Trace) and restore chip indicator */
    if (wordInput) wordInput.value = '';
    syncChipPressed(state.selectedChipIdx);

    renderPostcard(pick.motif, pick.seed, state.inkPercent);
    if (stageSection) stageSection.hidden = true;
    triggerBloomReveal();
    stopLoop();

    var title = lang === 'en' ? pick.motif.enTitle : pick.motif.koTitle;
    var poetic = lang === 'en' ? pick.motif.enLine : pick.motif.koLine;
    if (captionEl) captionEl.textContent = title + ' · ' + poetic;
    announce(UI_TEXT.ready(title));

    if (shareBtn) {
      var canShareFiles = false;
      try {
        if (win.navigator && typeof win.navigator.share === 'function' && typeof win.navigator.canShare === 'function' && typeof win.File === 'function') {
          var probe = new win.File([''], UI_TEXT.fileName, { type: 'image/png' });
          canShareFiles = Boolean(win.navigator.canShare({ files: [probe] }));
        }
      } catch (_) {
        canShareFiles = false;
      }
      shareBtn.hidden = !canShareFiles;
    }

    if (saveBtn && typeof saveBtn.focus === 'function') {
      try {
        saveBtn.focus({ preventScroll: true });
      } catch (_) {
        try {
          saveBtn.focus();
        } catch (__) {
          /* ignore restricted focus environment */
        }
      }
    }
  }

  function offerInInk() {
    if (state.phase === 'night') return;
    if (nightTimer !== null) {
      win.clearTimeout(nightTimer);
      nightTimer = null;
    }
    if (reducedMotion) {
      revealPostcard();
      return;
    }
    state.phase = 'night';
    state.nightStartSec = state.animSec;
    if (stageWrap) stageWrap.setAttribute('data-phase', 'night');
    if (offerBtn) offerBtn.disabled = true;
    if (grindBtn) grindBtn.disabled = true;
    announce(UI_TEXT.sleeping);
    startLoop();
    nightTimer = win.setTimeout(function () {
      nightTimer = null;
      revealPostcard();
    }, 2200);
  }

  function downloadBlob(blob) {
    if (!blob || !win.URL || typeof win.URL.createObjectURL !== 'function') return;
    var url = null;
    try {
      url = win.URL.createObjectURL(blob);
      var a = doc.createElement('a');
      a.setAttribute('href', url);
      a.setAttribute('download', UI_TEXT.fileName);
      if (doc.body && typeof doc.body.appendChild === 'function') {
        doc.body.appendChild(a);
        try {
          a.click();
        } finally {
          if (typeof doc.body.removeChild === 'function') doc.body.removeChild(a);
        }
      } else if (typeof a.click === 'function') {
        a.click();
      }
      announce(UI_TEXT.saved);
    } catch (_) {
      /* ignore restricted download/WebView failures without throwing pageerror */
    } finally {
      if (url && typeof win.URL.revokeObjectURL === 'function') {
        win.setTimeout(function () {
          try {
            win.URL.revokeObjectURL(url);
          } catch (_) {
            /* ignore */
          }
        }, 4000);
      }
    }
  }

  function savePostcardPng() {
    if (!postcardCanvas || typeof postcardCanvas.toBlob !== 'function') return;
    try {
      postcardCanvas.toBlob(function (blob) {
        try {
          if (blob) downloadBlob(blob);
        } catch (_) {
          /* ignore */
        }
      }, 'image/png');
    } catch (_) {
      /* ignore tainted/restricted canvas toBlob errors */
    }
  }

  function sharePostcardPng() {
    if (!postcardCanvas || typeof postcardCanvas.toBlob !== 'function') return;
    try {
      postcardCanvas.toBlob(function (blob) {
        if (!blob) return;
        try {
          if (win.navigator && typeof win.navigator.share === 'function' && typeof win.File === 'function') {
            var file = new win.File([blob], UI_TEXT.fileName, { type: 'image/png' });
            var p = win.navigator.share({ files: [file], title: UI_TEXT.shareTitle });
            if (p && typeof p.then === 'function') {
              p.then(function () {
                announce(UI_TEXT.shared);
              }).catch(function (err) {
                /* Low-3 fix: user cancelling share sheet must NOT force-download PNG */
                if (err && err.name === 'AbortError') return;
                downloadBlob(blob);
                announce(UI_TEXT.shareFail);
              });
              return;
            }
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
        downloadBlob(blob);
      }, 'image/png');
    } catch (_) {
      /* ignore canvas/share boundary errors */
    }
  }

  function resetExperience() {
    state.variantCount += 1;
    state.phase = 'idle';
    if (resultSection) {
      resultSection.hidden = true;
      if (resultSection.classList) {
        resultSection.classList.remove('try-bloom-enter');
        resultSection.classList.remove('try-bloom-ready');
      }
    }
    if (stageSection) stageSection.hidden = false;
    if (stageWrap) stageWrap.setAttribute('data-phase', 'idle');
    if (wordInput) wordInput.value = '';
    syncChipPressed(state.selectedChipIdx);
    renderStageFrame();
    startLoop();
    announce(UI_TEXT.reset);
    if (offerBtn && typeof offerBtn.focus === 'function') {
      try {
        offerBtn.focus();
      } catch (_) {
        /* ignore */
      }
    }
  }

  for (var ci = 0; ci < chips.length; ci++) {
    (function (idx) {
      chips[idx].addEventListener('click', function () {
        state.selectedChipIdx = idx;
        syncChipPressed(idx);
        state.selectedChip = this.getAttribute('data-chip') || '';
        state.selectedMotif = this.getAttribute('data-motif') || 'moon';
        state.variantCount = 0;
        if (wordInput) wordInput.value = '';
        state.tapAtSec = state.animSec;
        renderStageFrame();
      });
    })(ci);
  }

  function canvasNormPos(e) {
    if (!stageWrap || typeof stageWrap.getBoundingClientRect !== 'function') return { x: 0.54, y: 0.68 };
    try {
      var rect = stageWrap.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return { x: 0.54, y: 0.68 };
      return {
        x: clamp01((e.clientX - rect.left) / rect.width),
        y: clamp01((e.clientY - rect.top) / rect.height),
      };
    } catch (_) {
      return { x: 0.54, y: 0.68 };
    }
  }

  if (stageWrap) {
    stageWrap.addEventListener('pointerdown', function (e) {
      if (state.phase === 'night') return;
      state.dragging = true;
      state.dragMoved = false;
      state.lastDragX = e.clientX || 0;
      state.lastDragY = e.clientY || 0;
      stageWrap.setAttribute('data-dragging', '1');
      if (typeof stageWrap.setPointerCapture === 'function' && e.pointerId != null) {
        try { stageWrap.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      }
    });
    stageWrap.addEventListener('pointermove', function (e) {
      var pos = canvasNormPos(e);
      state.gazeX = (pos.x - 0.54) * 0.028;
      state.gazeY = (pos.y - 0.56) * 0.018;
      if (!state.dragging || state.phase === 'night') return;
      var cx3 = e.clientX || 0;
      var cy3 = e.clientY || 0;
      var dist = Math.hypot(cx3 - state.lastDragX, cy3 - state.lastDragY);
      if (dist >= 12) {
        state.dragMoved = true;
        state.lastDragX = cx3;
        state.lastDragY = cy3;
        grindStep(5, pos.x, pos.y, true);
      }
    });
    var endDrag = function () {
      if (!state.dragging) return;
      state.dragging = false;
      stageWrap.setAttribute('data-dragging', '0');
      if (state.dragMoved) {
        var pct = Math.round(state.inkPercent);
        announce(UI_TEXT.ground(pct, UI_TEXT.tones[inkToneIndex(pct)]));
      }
    };
    stageWrap.addEventListener('pointerup', endDrag);
    stageWrap.addEventListener('pointercancel', endDrag);
    stageWrap.addEventListener('pointerleave', function () {
      state.gazeX = 0;
      state.gazeY = 0;
    });
    stageWrap.addEventListener('click', function (e) {
      if (state.dragMoved) {
        state.dragMoved = false;
        return;
      }
      var pos = canvasNormPos(e);
      grindStep(34, pos.x, pos.y, false);
    });
    stageWrap.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        grindStep(34, 0.54, 0.72, false);
      }
    });
  }

  if (wordInput) {
    /* Low-2 fix: sync chip aria-pressed when user types or clears direct input */
    wordInput.addEventListener('input', function () {
      var hasText = String(wordInput.value || '').trim().length > 0;
      syncChipPressed(hasText ? -1 : state.selectedChipIdx);
      state.inputBlinkSec = state.animSec;
      state.ripples.push({ start: state.animSec, x: 0.54, y: 0.72, seed: state.animSec * 3.1 });
      if (state.ripples.length > 6) state.ripples.shift();
      renderStageFrame();
    });
    wordInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        offerInInk();
      }
    });
  }

  if (grindBtn) grindBtn.addEventListener('click', function () { grindStep(34, 0.54, 0.72, false); });
  if (offerBtn) offerBtn.addEventListener('click', offerInInk);
  if (saveBtn) saveBtn.addEventListener('click', savePostcardPng);
  if (shareBtn) shareBtn.addEventListener('click', sharePostcardPng);
  if (againBtn) againBtn.addEventListener('click', resetExperience);

  if (typeof win.addEventListener === 'function') {
    win.addEventListener('pagehide', function () {
      if (wordInput) wordInput.value = '';
      stopLoop();
    });
  }

  syncToneUi();
  renderStageFrame();
  startLoop();
})();
