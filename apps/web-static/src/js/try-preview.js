/* 15-second interactive Mongmangi preview & 1080x1920 hanji dream postcard generator.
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
    threads: 1,
    instagram: 1,
    youtube: 1,
    tiktok: 1,
    x: 1,
    reddit: 1,
    kakao: 1,
    direct: 1,
    recruit: 1,
    bluesky: 1,
    site: 1,
    press: 1,
    share: 1,
    qr: 1,
    email: 1,
  };
  var VALID_UTM_RE = /^[a-z0-9_]{1,24}$/;

  function pickUtmSource(search) {
    if (typeof search !== 'string' || !search) return null;
    try {
      var params = new win.URLSearchParams(search);
      var raw = params.get('utm_source');
      if (!raw) return null;
      var norm = String(raw).trim().toLowerCase();
      if (!VALID_UTM_RE.test(norm) || !Object.prototype.hasOwnProperty.call(ALLOWED_UTM, norm)) {
        return null;
      }
      return norm;
    } catch (_) {
      return null;
    }
  }

  function applyRecruitUtm() {
    var cta = doc.getElementById('try-recruit-cta');
    if (!cta) return;
    var loc = win.location;
    var src = pickUtmSource(loc ? loc.search : '');
    if (!src) return;
    var orig = cta.getAttribute('href');
    if (!orig || orig.indexOf('/') !== 0 || orig.indexOf('//') === 0) return;
    var hashIdx = orig.indexOf('#');
    var basePart = hashIdx >= 0 ? orig.slice(0, hashIdx) : orig;
    var hashPart = hashIdx >= 0 ? orig.slice(hashIdx) : '';
    var qIdx = basePart.indexOf('?');
    var pathPart = qIdx >= 0 ? basePart.slice(0, qIdx) : basePart;
    var params = new win.URLSearchParams(qIdx >= 0 ? basePart.slice(qIdx + 1) : '');
    params.set('utm_source', src);
    cta.setAttribute('href', pathPart + '?' + params.toString() + hashPart);
  }

  applyRecruitUtm();

  /* Curated R11 Zero-Trace dream motifs (user input never appears in any rendered text) */
  var MOTIFS = [
    {
      id: 'sea',
      koTitle: '손잡고 본 바다',
      enTitle: 'The Quiet Tide',
      koLine: '간밤 꿈에서 말 없는 바다를 나란히 바라보았어요.',
      enLine: 'In last night’s dream, we watched a quiet sea together.',
      koSub: '오늘 밤의 먹결이 남긴 아침 엽서',
      enSub: 'A morning postcard left by tonight’s ink',
      dotIndex: 0,
    },
    {
      id: 'moon',
      koTitle: '둥근 달과 억새',
      enTitle: 'Full Moon and Silver Grass',
      koLine: '둥근 달 아래 억새결이 천천히 잠잠해졌어요.',
      enLine: 'Under a round moon, silver grass grew still in the breeze.',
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
      id: 'pine',
      koTitle: '안개 낀 솔숲',
      enTitle: 'Misty Pine Woods',
      koLine: '안개 낀 솔숲 너머로 밤의 먹결이 맑게 개었어요.',
      enLine: 'Beyond the misty pines, the night’s ink cleared by dawn.',
      koSub: '오늘 밤의 먹결이 남긴 아침 엽서',
      enSub: 'A morning postcard left by tonight’s ink',
      dotIndex: 3,
    },
  ];

  var UI_TEXT = lang === 'en'
    ? {
        tones: ['light', 'balanced', 'deep'],
        ground: function (t) { return 'Ink tone is now ' + t + '.'; },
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
        tones: ['옅음', '알맞음', '짙음'],
        ground: function (t) { return '먹 농도가 ' + t + '으로 깊어졌어요.'; },
        sleeping: '오늘의 한 마디를 먹으로 건네고 있어요. 곧 아침 엽서가 열려요.',
        ready: function (title) { return '아침 한지 엽서가 열렸어요: ' + title + '.'; },
        saved: '1080×1920 한지 꿈 엽서 PNG를 저장했어요.',
        shared: '한지 꿈 엽서를 공유했어요.',
        shareFail: '파일 저장으로 이어졌어요.',
        reset: '다른 밤의 한 마디를 건넬 수 있어요.',
        fileName: 'mongmangi-hanji-postcard.png',
        shareTitle: '몽망이 한지 꿈 엽서',
      };

  var SERIF_STACK = '"AppleMyungjo","Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR","Source Han Serif K","Batang","Iowan Old Style",Georgia,serif';

  /* Deterministic hash & PRNG (used purely in-memory for motif & brushstroke seed) */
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

  function smooth(x) {
    var t = clamp01(x);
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

  /* =========================================================================
   * Shared organic sumi-e drawing primitives
   * ========================================================================= */
  function traceWobblyEllipse(ctx, cx, cy, rx, ry, seed, amp, steps) {
    var n = steps || 64;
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

  function drawWashBlob(ctx, cx, cy, rx, ry, rgb, baseAlpha, seed, layers) {
    var count = layers || 5;
    for (var i = 0; i < count; i++) {
      var u = i / count;
      var ox = Math.cos(seed + i * 2.1) * rx * 0.045;
      var oy = Math.sin(seed * 1.3 + i * 1.7) * ry * 0.045;
      var scale = 1.08 - u * 0.24;
      traceWobblyEllipse(ctx, cx + ox, cy + oy, rx * scale, ry * scale, seed + i * 1.9, 0.045 + u * 0.015, 56);
      ctx.fillStyle = 'rgba(' + rgb + ',' + (baseAlpha * (0.45 + u * 0.65)).toFixed(4) + ')';
      ctx.fill();
    }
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
      /* Soft flat-bottomed sumi drop silhouette matching k0-tail */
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

  function drawSleepingMongmangi(ctx, cx, cy, unit, showShadow) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(unit, unit);

    var crownY = -0.355;

    if (showShadow) {
      traceWobblyEllipse(ctx, 0, 0.33, 0.64, 0.125, 2.1, 0.04, 48);
      ctx.fillStyle = 'rgba(42, 40, 36, 0.14)';
      ctx.fill();
    }

    /* Subtle folded sleepy brush wisp on right top (matching first-ire cards) */
    ctx.save();
    ctx.strokeStyle = '#24221F';
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.036;
    ctx.beginPath();
    ctx.moveTo(0.41, -0.14);
    ctx.quadraticCurveTo(0.56, -0.22, 0.64, -0.20);
    ctx.stroke();
    ctx.lineWidth = 0.026;
    ctx.beginPath();
    ctx.moveTo(0.44, -0.05);
    ctx.quadraticCurveTo(0.59, -0.10, 0.65, -0.06);
    ctx.stroke();
    ctx.restore();

    /* Outer ink bleed halo */
    ctx.save();
    ctx.scale(1.032, 1.035);
    ctx.fillStyle = 'rgba(27, 26, 24, 0.18)';
    traceMongBody(ctx, 1.4);
    ctx.fill();
    traceMongEar(ctx, -1, crownY, -0.03, 0);
    ctx.fill();
    traceMongEar(ctx, 1, crownY, -0.03, 0);
    ctx.fill();
    ctx.restore();

    /* Body & ears */
    ctx.fillStyle = '#1B1A18';
    traceMongBody(ctx, 1.4);
    ctx.fill();
    traceMongEar(ctx, -1, crownY, -0.03, 0);
    ctx.fill();
    traceMongEar(ctx, 1, crownY, -0.03, 0);
    ctx.fill();

    /* Inner subtle sumi gradient */
    var grad = ctx.createRadialGradient(-0.08, -0.1, 0.04, 0, 0.02, 0.56);
    grad.addColorStop(0, 'rgba(68, 64, 58, 0.25)');
    grad.addColorStop(0.6, 'rgba(27, 26, 24, 0)');
    grad.addColorStop(1, 'rgba(12, 11, 10, 0.22)');
    ctx.fillStyle = grad;
    traceMongBody(ctx, 1.4);
    ctx.fill();

    /* Dusty rose inner ear wash */
    var sides = [-1, 1];
    for (var s = 0; s < 2; s++) {
      var side = sides[s];
      traceMongEar(ctx, side, crownY, -0.03, 0.06);
      ctx.fillStyle = 'rgba(154, 104, 94, 0.42)';
      ctx.fill();
    }

    /* Peaceful closed curved white eyes */
    ctx.strokeStyle = '#F4EFE4';
    ctx.lineWidth = 0.036;
    ctx.lineCap = 'round';
    var exs = [-0.185, 0.185];
    for (var e = 0; e < 2; e++) {
      ctx.beginPath();
      ctx.arc(exs[e], 0.055, 0.056, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  /* =========================================================================
   * Stage 1: Living Hanji Ink Mongmangi + Ink Grinding + 2.5s Night Sleep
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
  var statusEl = doc.getElementById('try-status');
  var captionEl = doc.getElementById('try-postcard-caption');
  var chips = doc.querySelectorAll('.try-chip');
  var toneDots = doc.querySelectorAll('.try-tone-dot');

  var reducedMotion = false;
  if (typeof win.matchMedia === 'function') {
    var mq = win.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = Boolean(mq && mq.matches);
  }

  var state = {
    inkLevel: 1,
    selectedChip: chips.length ? (chips[0].getAttribute('data-chip') || '') : '',
    selectedMotif: chips.length ? (chips[0].getAttribute('data-motif') || 'moon') : 'moon',
    variantCount: 0,
    phase: 'idle',
    animSec: 0,
    tapAtSec: -10,
    nightStartSec: -10,
    ripples: [],
    lastMotif: MOTIFS[1],
  };

  function announce(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function syncToneUi() {
    if (toneLabel) toneLabel.textContent = UI_TEXT.tones[state.inkLevel - 1] || UI_TEXT.tones[0];
    for (var i = 0; i < toneDots.length; i++) {
      var idx = Number(toneDots[i].getAttribute('data-dot') || '0');
      toneDots[i].setAttribute('data-on', idx <= state.inkLevel ? '1' : '0');
    }
  }

  function drawHanjiFibers(ctx, w, h, seed, density) {
    var rng = makeRng(seed);
    ctx.save();
    for (var i = 0; i < density; i++) {
      var x = rng() * w;
      var y = rng() * h;
      var len = (0.018 + rng() * 0.055) * Math.min(w, h);
      var ang = rng() * Math.PI * 2;
      var bend = (rng() - 0.5) * len * 0.55;
      var ex = x + Math.cos(ang) * len;
      var ey = y + Math.sin(ang) * len;
      var cx = (x + ex) * 0.5 - Math.sin(ang) * bend;
      var cy = (y + ey) * 0.5 + Math.cos(ang) * bend;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.lineWidth = 0.6 + rng() * 1.1;
      ctx.strokeStyle = i % 3 === 0
        ? 'rgba(255, 253, 248, ' + (0.28 + rng() * 0.25).toFixed(3) + ')'
        : 'rgba(170, 152, 126, ' + (0.08 + rng() * 0.09).toFixed(3) + ')';
      ctx.stroke();
    }
    ctx.restore();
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
    var ctx = mongCanvas.getContext('2d');
    if (!ctx) return;
    var w = mongCanvas.width;
    var h = mongCanvas.height;

    if (!stagePaperCache && typeof doc.createElement === 'function') {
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
          drawHanjiFibers(octx, w, h, 4091, 90);
          stagePaperCache = off;
        }
      }
    }

    if (stagePaperCache && typeof ctx.drawImage === 'function') {
      ctx.drawImage(stagePaperCache, 0, 0);
    } else {
      ctx.fillStyle = '#F7F3EC';
      ctx.fillRect(0, 0, w, h);
    }

    var t = reducedMotion ? 0 : state.animSec;
    var tapSince = state.tapAtSec >= 0 ? state.animSec - state.tapAtSec : -1;
    var nightProgress = state.phase === 'night' ? clamp01((state.animSec - state.nightStartSec) / 2.4) : 0;

    var breath = reducedMotion ? 0 : Math.sin((t * Math.PI * 2) / 3.6);
    var blinkPhase = t % 4.4;
    var blink = !reducedMotion && blinkPhase > 2.6 && blinkPhase < 2.75
      ? Math.sin(((blinkPhase - 2.6) / 0.15) * Math.PI)
      : 0;
    if (nightProgress > 0.22) blink = clamp01((nightProgress - 0.22) / 0.32);

    var tailLift = 0.22 + (state.inkLevel - 1) * 0.12;
    var swayDeg = reducedMotion ? 0 : 5 * Math.sin((t * Math.PI * 2) / 2.8);
    var tipFlexDeg = reducedMotion ? 0 : 7 * Math.sin((t * Math.PI * 2) / 2.8 - 0.7);
    var squish = 0;
    var markAlpha = 0;

    if (!reducedMotion && tapSince >= 0 && tapSince < 1.8) {
      var env = (tapSince < 0.25 ? smooth(tapSince / 0.25) : 1) * (tapSince > 1.0 ? 1 - smooth((tapSince - 1.0) / 0.8) : 1);
      tailLift = clamp01(tailLift + 0.62 * env);
      swayDeg += 11 * Math.sin(tapSince * 13) * Math.exp(-tapSince * 1.6);
      tipFlexDeg += 14 * Math.sin(tapSince * 13 - 0.8) * Math.exp(-tapSince * 1.6);
      squish = 0.03 * Math.sin(tapSince * 10) * Math.exp(-tapSince * 2.5);
      markAlpha = env * 0.9;
    }

    /* Inkstone water ripples */
    var cx = w * 0.54;
    var cy = h * 0.58;
    var unit = Math.min(w * 0.44, h * 0.66);

    for (var r = 0; r < state.ripples.length; r++) {
      var rp = state.ripples[r];
      var age = state.animSec - rp.start;
      if (age < 0 || age > 1.8) continue;
      var prog = age / 1.8;
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 32, 29, ' + ((1 - prog) * 0.24).toFixed(3) + ')';
      ctx.lineWidth = 2.2 * (1 - prog * 0.5);
      traceWobblyEllipse(ctx, cx, cy + unit * 0.28, unit * (0.42 + prog * 0.72), unit * (0.11 + prog * 0.22), rp.seed, 0.035, 48);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(unit, unit);

    /* Ink puddle deepens as user grinds ink */
    var poolAlpha = 0.11 + state.inkLevel * 0.045;
    var poolGrow = 1 + (state.inkLevel - 1) * 0.09 - breath * 0.012;
    ctx.save();
    ctx.scale(poolGrow, 1);
    traceWobblyEllipse(ctx, 0, 0.33, 0.66, 0.135, 2.4, 0.045, 56);
    ctx.fillStyle = 'rgba(38, 36, 33, ' + poolAlpha.toFixed(3) + ')';
    ctx.fill();
    ctx.restore();

    /* Breathing body transform */
    var sy = 1 + breath * 0.019 - squish;
    var sx = 1 - breath * 0.008 + squish * 0.7;
    ctx.save();
    ctx.translate(0, 0.34);
    ctx.scale(sx, sy);
    ctx.translate(0, -0.34);

    drawStageBrushTail(ctx, tailLift, swayDeg, tipFlexDeg);

    var crownY = -0.355;
    /* Wet ink outer halo */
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

    /* Ink body & triangular ears */
    var bodyRgb = state.inkLevel === 1 ? '#23211E' : state.inkLevel === 2 ? '#1B1A18' : '#131211';
    ctx.fillStyle = bodyRgb;
    traceMongBody(ctx, 1.1);
    ctx.fill();
    traceMongEar(ctx, -1, crownY, markAlpha * 0.016, 0);
    ctx.fill();
    traceMongEar(ctx, 1, crownY, markAlpha * 0.016, 0);
    ctx.fill();

    /* Inner tonal depth */
    var shade = ctx.createRadialGradient(-0.08, -0.1, 0.05, 0, 0.02, 0.56);
    shade.addColorStop(0, 'rgba(66, 62, 56, 0.24)');
    shade.addColorStop(0.58, 'rgba(27, 26, 24, 0)');
    shade.addColorStop(1, 'rgba(10, 9, 8, 0.24)');
    ctx.fillStyle = shade;
    traceMongBody(ctx, 1.1);
    ctx.fill();

    /* Soft dusty rose inner ears */
    var sides = [-1, 1];
    for (var s = 0; s < 2; s++) {
      traceMongEar(ctx, sides[s], crownY, markAlpha * 0.016, 0.058);
      ctx.fillStyle = 'rgba(160, 108, 97, 0.52)';
      ctx.fill();
    }

    /* Eyes: open round warm-white dots -> closed curved lines during sleep */
    var exs = [-0.188, 0.188];
    if (blink > 0.72) {
      ctx.strokeStyle = '#F4EFE4';
      ctx.lineWidth = 0.036;
      ctx.lineCap = 'round';
      for (var e1 = 0; e1 < 2; e1++) {
        ctx.beginPath();
        ctx.arc(exs[e1], 0.045, 0.056, 0.18 * Math.PI, 0.82 * Math.PI);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#F4EFE4';
      var eyeRy = 0.056 * (1 - blink * 0.82);
      for (var e2 = 0; e2 < 2; e2++) {
        ctx.beginPath();
        ctx.ellipse(exs[e2], 0.045, 0.056, Math.max(0.01, eyeRy), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* M1 joyful brush strokes on ink grind */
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

    /* Night dream wash during 2.5s transition */
    if (nightProgress > 0) {
      ctx.save();
      var washA = smooth(nightProgress) * 0.76;
      ctx.fillStyle = 'rgba(22, 27, 38, ' + washA.toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
      /* Expanding calm dream rings */
      for (var k = 0; k < 3; k++) {
        var rp2 = clamp01(nightProgress * 1.3 - k * 0.24);
        if (rp2 <= 0) continue;
        ctx.strokeStyle = 'rgba(218, 194, 146, ' + ((1 - rp2) * 0.36).toFixed(3) + ')';
        ctx.lineWidth = 1.8;
        traceWobblyEllipse(ctx, cx, cy, unit * (0.25 + rp2 * 1.45), unit * (0.18 + rp2 * 1.05), 3.1 + k, 0.04, 56);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /* =========================================================================
   * Stage 2: Museum-Grade 1080x1920 (9:16) Hanji Dream Postcard Renderer
   * ========================================================================= */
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

  function drawArtworkSea(ctx, gx, gy, gw, gh, seed, inkDensity) {
    var rng = makeRng(seed + 101);
    /* Soft misty dawn sky wash */
    var sky = ctx.createLinearGradient(gx, gy, gx, gy + gh);
    sky.addColorStop(0, 'rgba(232, 224, 209, 0.32)');
    sky.addColorStop(0.42, 'rgba(247, 243, 236, 0.05)');
    sky.addColorStop(1, 'rgba(220, 214, 200, 0.38)');
    ctx.fillStyle = sky;
    ctx.fillRect(gx, gy, gw, gh);

    /* Distant misty headland on upper right with feathered wet-wash base */
    var horizY = gy + gh * 0.42;
    for (var l = 0; l < 5; l++) {
      ctx.beginPath();
      ctx.moveTo(gx + gw * 0.26 - l * 10, horizY + 6);
      ctx.bezierCurveTo(
        gx + gw * 0.50, horizY - 62 - l * 11,
        gx + gw * 0.78, horizY - 94 - l * 13,
        gx + gw + 24, horizY - 20 - l * 4
      );
      ctx.lineTo(gx + gw + 24, horizY + 14);
      ctx.closePath();
      ctx.fillStyle = 'rgba(54, 58, 64, ' + (0.055 + l * 0.025 * inkDensity).toFixed(3) + ')';
      ctx.fill();
    }
    var horizMist = ctx.createLinearGradient(gx, horizY - 26, gx, horizY + 42);
    horizMist.addColorStop(0, 'rgba(247, 243, 236, 0)');
    horizMist.addColorStop(0.55, 'rgba(247, 243, 236, 0.78)');
    horizMist.addColorStop(1, 'rgba(247, 243, 236, 0)');
    ctx.fillStyle = horizMist;
    ctx.fillRect(gx, horizY - 26, gw, 68);

    /* Concentric layered sumi tide waves (echoing first-ire ink contour bands) */
    var waveCount = 7;
    for (var wIdx = 0; wIdx < waveCount; wIdx++) {
      var u = wIdx / (waveCount - 1);
      var baseY = horizY + 42 + u * (gh * 0.48);
      var amp = 26 + u * 24;
      var phase = rng() * Math.PI * 2;

      ctx.beginPath();
      ctx.moveTo(gx - 20, baseY + 120);
      for (var sx = -20; sx <= gw + 20; sx += 24) {
        var nx = sx / gw;
        var curve =
          Math.sin(nx * Math.PI * 2.2 + phase) * amp +
          Math.cos(nx * Math.PI * 4.5 - wIdx) * (amp * 0.32);
        /* Calm dip around center cove where Mongmangi floats */
        var cove = Math.exp(-Math.pow((nx - 0.5) / 0.26, 2)) * (u > 0.35 ? 32 : 12);
        ctx.lineTo(gx + sx, baseY + curve + cove);
      }
      ctx.lineTo(gx + gw + 20, baseY + 180);
      ctx.closePath();
      var tone = Math.round(168 - u * 96);
      var alpha = (0.14 + u * 0.12) * inkDensity;
      ctx.fillStyle = 'rgba(' + tone + ',' + (tone + 2) + ',' + (tone + 6) + ',' + alpha.toFixed(3) + ')';
      ctx.fill();

      /* Delicate gold-ochre tide crest filament */
      if (wIdx % 2 === 1) {
        ctx.beginPath();
        for (var gx2 = 0; gx2 <= gw; gx2 += 20) {
          var nx2 = gx2 / gw;
          var curve2 =
            Math.sin(nx2 * Math.PI * 2.2 + phase) * amp +
            Math.cos(nx2 * Math.PI * 4.5 - wIdx) * (amp * 0.32);
          var cove2 = Math.exp(-Math.pow((nx2 - 0.5) / 0.26, 2)) * (u > 0.35 ? 32 : 12);
          if (gx2 === 0) ctx.moveTo(gx + gx2, baseY + curve2 + cove2);
          else ctx.lineTo(gx + gx2, baseY + curve2 + cove2);
        }
        ctx.strokeStyle = 'rgba(186, 152, 94, 0.44)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    /* Calm luminous paper cove & concentric water rings around sleeping Mongmangi */
    var mx = gx + gw * 0.5;
    var my = gy + gh * 0.67;
    drawWashBlob(ctx, mx, my + 12, 165, 92, '247,243,236', 0.42, seed + 5, 4);
    for (var ring = 1; ring <= 3; ring++) {
      traceWobblyEllipse(ctx, mx, my + 28, 72 + ring * 54, 24 + ring * 18, seed + ring * 2.3, 0.035, 64);
      ctx.strokeStyle = ring === 2 ? 'rgba(186, 152, 94, 0.45)' : 'rgba(64, 68, 74, ' + (0.28 - ring * 0.06).toFixed(3) + ')';
      ctx.lineWidth = ring === 2 ? 1.5 : 2.1;
      ctx.stroke();
    }
    drawSleepingMongmangi(ctx, mx, my, 128, false);
  }

  function drawArtworkMoon(ctx, gx, gy, gw, gh, seed, inkDensity) {
    var rng = makeRng(seed + 202);
    /* Atmospheric indigo-sumi night sky wash fading smoothly into warm hanji */
    var nightSky = ctx.createLinearGradient(gx, gy, gx, gy + gh * 0.74);
    nightSky.addColorStop(0, 'rgba(34, 40, 52, ' + (0.58 * inkDensity).toFixed(3) + ')');
    nightSky.addColorStop(0.46, 'rgba(56, 62, 74, ' + (0.34 * inkDensity).toFixed(3) + ')');
    nightSky.addColorStop(0.82, 'rgba(128, 128, 124, 0.10)');
    nightSky.addColorStop(1, 'rgba(247, 243, 236, 0)');
    ctx.fillStyle = nightSky;
    ctx.fillRect(gx, gy, gw, gh * 0.76);

    /* Horizontal drifting sumi cloud bands */
    drawWashBlob(ctx, gx + gw * 0.24, gy + gh * 0.16, gw * 0.46, gh * 0.09, '36,42,54', 0.14 * inkDensity, seed + 2, 4);
    drawWashBlob(ctx, gx + gw * 0.76, gy + gh * 0.28, gw * 0.48, gh * 0.10, '48,54,64', 0.13 * inkDensity, seed + 5, 4);
    drawWashBlob(ctx, gx + gw * 0.52, gy + gh * 0.44, gw * 0.56, gh * 0.08, '78,82,88', 0.09 * inkDensity, seed + 8, 4);

    /* Luminous untouched hanji full moon */
    var moonX = gx + gw * 0.36;
    var moonY = gy + gh * 0.29;
    var moonR = 132;

    /* Outer soft moon glow */
    var glow = ctx.createRadialGradient(moonX, moonY, moonR * 0.72, moonX, moonY, moonR * 2.5);
    glow.addColorStop(0, 'rgba(250, 246, 238, 0.94)');
    glow.addColorStop(0.45, 'rgba(246, 240, 228, 0.42)');
    glow.addColorStop(1, 'rgba(247, 243, 236, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 2.5, 0, Math.PI * 2);
    ctx.fill();

    /* Moon disc with delicate deckle-soft rim */
    traceWobblyEllipse(ctx, moonX, moonY, moonR, moonR, seed + 12, 0.012, 72);
    ctx.fillStyle = '#FAF6EE';
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 152, 94, 0.55)';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    /* Wispy translucent cloud veil skimming lower moon */
    drawWashBlob(ctx, moonX + 115, moonY + 102, 230, 28, '62,66,74', 0.11 * inkDensity, seed + 19, 4);

    /* Gentle ink hill ridge at bottom */
    ctx.beginPath();
    ctx.moveTo(gx - 10, gy + gh + 10);
    ctx.lineTo(gx - 10, gy + gh * 0.80);
    ctx.bezierCurveTo(gx + gw * 0.28, gy + gh * 0.71, gx + gw * 0.65, gy + gh * 0.74, gx + gw + 10, gy + gh * 0.83);
    ctx.lineTo(gx + gw + 10, gy + gh + 10);
    ctx.closePath();
    ctx.fillStyle = 'rgba(48, 46, 43, ' + (0.20 * inkDensity).toFixed(3) + ')';
    ctx.fill();

    /* Sweeping calligraphic silver-grass (억새) stalks rooted cleanly below bottom frame */
    var stalks = 14;
    for (var s = 0; s < stalks; s++) {
      var fromRight = s < 9;
      var baseX = fromRight
        ? gx + gw * (0.56 + (s / 9) * 0.46)
        : gx + gw * (-0.02 + ((s - 9) / 5) * 0.26);
      var baseY = gy + gh + 24;
      var tall = gh * (0.40 + rng() * 0.30);
      var lean = fromRight ? -(110 + rng() * 170) : (60 + rng() * 115);
      var pts = [];
      var widths = [];
      for (var p = 0; p <= 18; p++) {
        var u = p / 18;
        var px = baseX + lean * Math.pow(u, 1.55);
        var py = baseY - tall * Math.sin(u * Math.PI * 0.54);
        pts.push({ x: px, y: py });
        widths.push(5.2 * (1 - u * 0.80));
      }
      var isGold = s % 4 === 1;
      drawTaperedStroke(ctx, pts, widths, isGold ? '#A98A54' : '#2C2A26', isGold ? 0.54 : 0.40 + rng() * 0.26);

      /* Feathered silver-grass plume at stalk tip */
      var tip = pts[pts.length - 1];
      var prevTip = pts[pts.length - 3];
      var baseAng = Math.atan2(tip.y - prevTip.y, tip.x - prevTip.x);
      for (var f = 0; f < 9; f++) {
        var fan = baseAng + (f - 4) * 0.14;
        var flen = 28 + rng() * 34;
        ctx.beginPath();
        ctx.moveTo(tip.x - Math.cos(baseAng) * (f * 3), tip.y - Math.sin(baseAng) * (f * 3));
        ctx.quadraticCurveTo(
          tip.x + Math.cos(fan) * flen * 0.6,
          tip.y + Math.sin(fan) * flen * 0.6 - 8,
          tip.x + Math.cos(fan) * flen,
          tip.y + Math.sin(fan) * flen
        );
        ctx.strokeStyle = isGold ? 'rgba(186, 152, 94, 0.52)' : 'rgba(66, 62, 56, 0.34)';
        ctx.lineWidth = 1.9;
        ctx.stroke();
      }
    }

    drawSleepingMongmangi(ctx, gx + gw * 0.44, gy + gh * 0.75, 124, true);
  }

  function drawArtworkTeacup(ctx, gx, gy, gw, gh, seed, inkDensity) {
    /* Signature Mongmangi first-ire Day 5-7 homage: two teacups + marbled sumi-gold steam */
    var tableY = gy + gh * 0.76;

    /* Soft warm sumi table wash */
    drawWashBlob(ctx, gx + gw * 0.5, tableY + 26, gw * 0.42, 46, '88,83,75', 0.16 * inkDensity, seed + 3, 5);

    /* Marbled organic sumi steam ribbons rising from the cups */
    var steamCx = gx + gw * 0.46;
    var bands = [
      { w: 125, rgb: '198,192,180', a: 0.34 },
      { w: 94, rgb: '140,136,128', a: 0.30 * inkDensity },
      { w: 66, rgb: '76,74,70', a: 0.28 * inkDensity },
      { w: 38, rgb: '247,243,236', a: 0.58 },
      { w: 18, rgb: '112,108,100', a: 0.24 },
    ];
    for (var b = 0; b < bands.length; b++) {
      var pts = [];
      var widths = [];
      for (var i = 0; i <= 32; i++) {
        var u = i / 32;
        var sx =
          steamCx +
          Math.sin(u * Math.PI * 2.4 + seed * 0.2) * (95 * (0.35 + u * 0.75)) +
          Math.cos(u * Math.PI * 1.3 + b * 0.22) * 32;
        var sy = tableY - 75 - u * (gh * 0.58);
        pts.push({ x: sx, y: sy });
        var env = Math.sin(Math.pow(u, 0.72) * Math.PI);
        var tipFade = Math.pow(1 - u, 0.75);
        widths.push(Math.max(1.5, bands[b].w * env * (0.28 + 0.92 * tipFade)));
      }
      drawTaperedStroke(ctx, pts, widths, 'rgb(' + bands[b].rgb + ')', bands[b].a);
    }

    /* Fine gold-ochre thread weaving inside the rising steam */
    ctx.beginPath();
    for (var g = 0; g <= 32; g++) {
      var ug = g / 32;
      var gx2 =
        steamCx +
        Math.sin(ug * Math.PI * 2.4 + seed * 0.2 + 0.18) * (95 * (0.35 + ug * 0.75)) +
        Math.cos(ug * Math.PI * 1.3) * 28;
      var gy2 = tableY - 75 - ug * (gh * 0.55);
      if (g === 0) ctx.moveTo(gx2, gy2);
      else ctx.lineTo(gx2, gy2);
    }
    ctx.strokeStyle = 'rgba(186, 152, 94, 0.58)';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    /* Left larger porcelain teacup cradling sleeping Mongmangi (eyes visible above rim) */
    var cup1X = gx + gw * 0.39;
    var cup1Y = tableY - 28;
    drawSleepingMongmangi(ctx, cup1X, cup1Y - 72, 138, false);

    /* Teacup 1 handle */
    ctx.save();
    ctx.strokeStyle = '#4A4640';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cup1X - 118, cup1Y - 12, 34, Math.PI * 0.42, Math.PI * 1.58);
    ctx.stroke();

    /* Teacup 1 body (warm hand-thrown ceramic) */
    ctx.beginPath();
    ctx.moveTo(cup1X - 118, cup1Y - 52);
    ctx.bezierCurveTo(cup1X - 114, cup1Y + 42, cup1X - 72, cup1Y + 66, cup1X, cup1Y + 66);
    ctx.bezierCurveTo(cup1X + 72, cup1Y + 66, cup1X + 114, cup1Y + 42, cup1X + 118, cup1Y - 52);
    ctx.closePath();
    var cGrad1 = ctx.createLinearGradient(cup1X - 118, cup1Y, cup1X + 118, cup1Y);
    cGrad1.addColorStop(0, '#E8E0D0');
    cGrad1.addColorStop(0.45, '#F9F5EC');
    cGrad1.addColorStop(1, '#DDD3C0');
    ctx.fillStyle = cGrad1;
    ctx.fill();
    ctx.strokeStyle = '#3C3934';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    /* Rim & saucer line */
    ctx.beginPath();
    ctx.ellipse(cup1X, cup1Y - 52, 118, 16, 0, 0, Math.PI);
    ctx.strokeStyle = '#3C3934';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cup1X, cup1Y + 68, 134, 14, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(72, 68, 60, 0.45)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    /* Right smaller companion teacup with tiny quiet ink drop */
    var cup2X = gx + gw * 0.69;
    var cup2Y = tableY - 8;
    ctx.fillStyle = '#1B1A18';
    traceWobblyEllipse(ctx, cup2X, cup2Y - 40, 32, 22, seed + 8, 0.03, 36);
    ctx.fill();

    ctx.strokeStyle = '#4A4640';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cup2X + 78, cup2Y - 6, 24, -Math.PI * 0.56, Math.PI * 0.56);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cup2X - 78, cup2Y - 36);
    ctx.bezierCurveTo(cup2X - 74, cup2Y + 30, cup2X - 46, cup2Y + 46, cup2X, cup2Y + 46);
    ctx.bezierCurveTo(cup2X + 46, cup2Y + 46, cup2X + 74, cup2Y + 30, cup2X + 78, cup2Y - 36);
    ctx.closePath();
    var cGrad2 = ctx.createLinearGradient(cup2X - 78, cup2Y, cup2X + 78, cup2Y);
    cGrad2.addColorStop(0, '#E4DBC9');
    cGrad2.addColorStop(0.5, '#F8F4EA');
    cGrad2.addColorStop(1, '#D7CDB9');
    ctx.fillStyle = cGrad2;
    ctx.fill();
    ctx.strokeStyle = '#3C3934';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cup2X, cup2Y + 48, 92, 11, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(72, 68, 60, 0.4)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  }

  function drawPineCluster(ctx, cx, cy, rx, ry, seed, alpha) {
    var rng = makeRng(seed);
    /* Layered organic sumi foliage cloud washes */
    drawWashBlob(ctx, cx, cy + 4, rx * 0.92, ry * 0.62, '42,46,42', alpha * 0.24, seed + 1, 4);
    drawWashBlob(ctx, cx - rx * 0.28, cy - 4, rx * 0.58, ry * 0.48, '34,38,34', alpha * 0.22, seed + 3, 3);
    drawWashBlob(ctx, cx + rx * 0.26, cy - 2, rx * 0.56, ry * 0.46, '36,40,36', alpha * 0.22, seed + 5, 3);
    /* Soft organic needle tufts curving gently upward */
    ctx.save();
    ctx.lineCap = 'round';
    var tufts = 5;
    for (var t = 0; t < tufts; t++) {
      var tx = cx + ((t / (tufts - 1)) - 0.5) * rx * 1.15;
      var ty = cy + (rng() - 0.5) * ry * 0.38;
      for (var i = 0; i < 9; i++) {
        var a = -Math.PI * 0.92 + (i / 8) * Math.PI * 0.84 + (rng() - 0.5) * 0.14;
        var len = (0.34 + rng() * 0.30) * rx;
        ctx.strokeStyle = 'rgba(26, 29, 26, ' + (alpha * (0.45 + rng() * 0.42)).toFixed(3) + ')';
        ctx.lineWidth = 1.6 + rng() * 1.6;
        ctx.beginPath();
        ctx.moveTo(tx, ty + 4);
        ctx.quadraticCurveTo(
          tx + Math.cos(a) * len * 0.5,
          ty + Math.sin(a) * len * 0.42 - 6,
          tx + Math.cos(a) * len,
          ty + Math.sin(a) * len * 0.58
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function sampleCurve(p0, p1, p2, p3, steps) {
    var out = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var mt = 1 - t;
      out.push({
        x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
        y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y,
      });
    }
    return out;
  }

  function drawArtworkPine(ctx, gx, gy, gw, gh, seed, inkDensity) {
    /* Three retreating misty mountain ridges */
    var ridges = [
      { y: 0.36, amp: 95, rgb: '158,154,144', a: 0.22 },
      { y: 0.50, amp: 80, rgb: '104,102,96', a: 0.24 * inkDensity },
      { y: 0.67, amp: 56, rgb: '58,56,52', a: 0.22 * inkDensity },
    ];
    for (var r = 0; r < ridges.length; r++) {
      var rg = ridges[r];
      ctx.beginPath();
      ctx.moveTo(gx - 10, gy + gh + 10);
      for (var sx = -10; sx <= gw + 10; sx += 24) {
        var nx = sx / gw;
        var py =
          gy +
          gh * rg.y -
          Math.sin(nx * Math.PI * (1.3 + r * 0.5) + r * 1.4) * rg.amp -
          Math.cos(nx * Math.PI * 3.1 + seed * 0.1) * (rg.amp * 0.28);
        ctx.lineTo(gx + sx, py);
      }
      ctx.lineTo(gx + gw + 10, gy + gh + 10);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + rg.rgb + ',' + rg.a.toFixed(3) + ')';
      ctx.fill();

      /* White hanji mist veil at base of each mountain */
      var mistY = gy + gh * (rg.y + 0.10);
      var mist = ctx.createLinearGradient(gx, mistY - 75, gx, mistY + 65);
      mist.addColorStop(0, 'rgba(247, 243, 236, 0)');
      mist.addColorStop(0.55, 'rgba(247, 243, 236, 0.72)');
      mist.addColorStop(1, 'rgba(247, 243, 236, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(gx, mistY - 75, gw, 140);
    }

    /* Calligraphic curved Korean pine tree on right (rooted cleanly to bottom edge) */
    var trunkPts = sampleCurve(
      { x: gx + gw * 0.84, y: gy + gh + 24 },
      { x: gx + gw * 0.79, y: gy + gh * 0.74 },
      { x: gx + gw * 0.68, y: gy + gh * 0.52 },
      { x: gx + gw * 0.71, y: gy + gh * 0.27 },
      24
    );
    var trunkW = [];
    for (var ti = 0; ti < trunkPts.length; ti++) {
      var tu = ti / (trunkPts.length - 1);
      trunkW.push(28 * (1 - tu * 0.76) + Math.sin(tu * Math.PI * 5) * 1.6);
    }
    drawTaperedStroke(ctx, trunkPts, trunkW, '#262420', 0.84);

    /* Gracefully curved extending bough toward center */
    var branchPts = sampleCurve(
      { x: gx + gw * 0.72, y: gy + gh * 0.49 },
      { x: gx + gw * 0.62, y: gy + gh * 0.45 },
      { x: gx + gw * 0.54, y: gy + gh * 0.49 },
      { x: gx + gw * 0.42, y: gy + gh * 0.45 },
      18
    );
    var branchW = [];
    for (var bi = 0; bi < branchPts.length; bi++) {
      branchW.push(11.5 * (1 - (bi / (branchPts.length - 1)) * 0.72));
    }
    drawTaperedStroke(ctx, branchPts, branchW, '#2A2824', 0.76);

    drawPineCluster(ctx, gx + gw * 0.69, gy + gh * 0.25, 118, 56, seed + 21, 0.78);
    drawPineCluster(ctx, gx + gw * 0.82, gy + gh * 0.34, 96, 48, seed + 22, 0.72);
    drawPineCluster(ctx, gx + gw * 0.44, gy + gh * 0.45, 104, 48, seed + 23, 0.70);
    drawPineCluster(ctx, gx + gw * 0.58, gy + gh * 0.43, 88, 44, seed + 24, 0.64);

    /* Smaller distant curved pine silhouette on left (rooted into lower mist) */
    var trunk2 = sampleCurve(
      { x: gx + gw * 0.14, y: gy + gh + 18 },
      { x: gx + gw * 0.18, y: gy + gh * 0.78 },
      { x: gx + gw * 0.19, y: gy + gh * 0.62 },
      { x: gx + gw * 0.15, y: gy + gh * 0.49 },
      18
    );
    var trunk2W = [];
    for (var t2 = 0; t2 < trunk2.length; t2++) {
      trunk2W.push(13 * (1 - (t2 / (trunk2.length - 1)) * 0.72));
    }
    drawTaperedStroke(ctx, trunk2, trunk2W, '#4A4842', 0.46);
    drawPineCluster(ctx, gx + gw * 0.15, gy + gh * 0.48, 84, 42, seed + 29, 0.44);

    /* Gold-ochre mist thread winding through the valley */
    ctx.beginPath();
    ctx.moveTo(gx + 12, gy + gh * 0.63);
    ctx.bezierCurveTo(gx + gw * 0.32, gy + gh * 0.58, gx + gw * 0.62, gy + gh * 0.68, gx + gw - 12, gy + gh * 0.61);
    ctx.strokeStyle = 'rgba(186, 152, 94, 0.52)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    /* Rounded mossy ink stone + sleeping Mongmangi */
    var sx2 = gx + gw * 0.41;
    var sy2 = gy + gh * 0.82;
    drawWashBlob(ctx, sx2, sy2 + 24, 134, 46, '52,52,48', 0.32 * inkDensity, seed + 33, 5);
    drawSleepingMongmangi(ctx, sx2, sy2 - 18, 122, true);
  }

  function drawVermilionSeal(ctx, x, y, size, seed) {
    var rng = makeRng(seed + 777);
    ctx.save();
    /* Slightly organic hand-stamped square vermilion seal */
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

    /* Carved inner hanji hairline */
    ctx.strokeStyle = 'rgba(247, 243, 236, 0.82)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 7, y + 7, size - 14, size - 14);

    /* Carved negative-space '몽' character */
    ctx.fillStyle = '#F7F3EC';
    ctx.font = '700 ' + Math.round(size * 0.56) + 'px ' + SERIF_STACK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('몽', x + size * 0.5, y + size * 0.53);

    /* Authentic subtle paper-tooth speckles over stamp */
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

  function renderPostcard(motif, seed, inkLevel) {
    if (!postcardCanvas) return;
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

    /* 2) Deckle-edged inner hanji sheet with gentle elevation shadow */
    ctx.save();
    ctx.shadowColor = 'rgba(34, 30, 24, 0.14)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 10;
    traceDeckleRect(ctx, 54, 62, W - 108, H - 124, seed + 13);
    ctx.fillStyle = '#F7F3EC';
    ctx.fill();
    ctx.restore();

    /* Subtle warm center glow & authentic hanji fibers */
    ctx.save();
    traceDeckleRect(ctx, 54, 62, W - 108, H - 124, seed + 13);
    ctx.clip();
    var sheetGlow = ctx.createRadialGradient(W * 0.5, H * 0.42, 80, W * 0.5, H * 0.5, H * 0.62);
    sheetGlow.addColorStop(0, '#FBF8F2');
    sheetGlow.addColorStop(0.7, '#F6F1E7');
    sheetGlow.addColorStop(1, '#EDE5D5');
    ctx.fillStyle = sheetGlow;
    ctx.fillRect(54, 62, W - 108, H - 124);
    drawHanjiFibers(ctx, W, H, seed + 59, 240);
    ctx.restore();

    /* Deckle edge subtle outline */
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
        ctx.strokeStyle = 'rgba(186, 152, 94, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    var motifTitle = lang === 'en' ? motif.enTitle : motif.koTitle;
    ctx.fillStyle = '#6A6256';
    ctx.font = '400 26px ' + SERIF_STACK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(motifTitle, W * 0.5, 178);

    /* 4) Clipped Sumi-e Artwork Gallery Frame */
    var gx = 122;
    var gy = 224;
    var gw = W - 244;
    var gh = 1100;
    var inkDensity = 0.88 + inkLevel * 0.14;

    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy, gw, gh);
    ctx.clip();

    if (motif.id === 'sea') drawArtworkSea(ctx, gx, gy, gw, gh, seed, inkDensity);
    else if (motif.id === 'moon') drawArtworkMoon(ctx, gx, gy, gw, gh, seed, inkDensity);
    else if (motif.id === 'teacup') drawArtworkTeacup(ctx, gx, gy, gw, gh, seed, inkDensity);
    else drawArtworkPine(ctx, gx, gy, gw, gh, seed, inkDensity);

    ctx.restore();

    /* Gallery double hairline border (deep sumi + subtle gold-ochre) */
    ctx.strokeStyle = 'rgba(38, 36, 32, 0.28)';
    ctx.lineWidth = 2.0;
    ctx.strokeRect(gx, gy, gw, gh);
    ctx.strokeStyle = 'rgba(186, 152, 94, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(gx + 8, gy + 8, gw - 16, gh - 16);

    /* 5) Curated R11 Zero-Trace Poetic Line (user text & clock time NEVER drawn) */
    var poeticLine = lang === 'en' ? motif.enLine : motif.koLine;
    var subLine = lang === 'en' ? motif.enSub : motif.koSub;
    ctx.fillStyle = '#24221F';
    ctx.font = (lang === 'en' ? '400 34px ' : '400 37px ') + SERIF_STACK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var lines = wrapLines(ctx, poeticLine, gw - 40);
    var startY = lines.length > 1 ? 1446 : 1474;
    for (var li = 0; li < lines.length; li++) {
      ctx.fillText(lines[li], W * 0.5, startY + li * 58);
    }

    ctx.fillStyle = '#756E62';
    ctx.font = '400 24px ' + SERIF_STACK;
    ctx.fillText(subLine, W * 0.5, startY + lines.length * 58 + 30);

    /* 6) Quiet divider hairline */
    ctx.beginPath();
    ctx.moveTo(gx, 1656);
    ctx.lineTo(gx + gw, 1656);
    ctx.strokeStyle = 'rgba(192, 182, 164, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    /* 7) Bottom-left brand imprint & bottom-right vermilion '몽' seal */
    ctx.fillStyle = '#6A6256';
    ctx.font = '400 26px ' + SERIF_STACK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('mongmang.ink', gx + 4, 1744);

    drawVermilionSeal(ctx, gx + gw - 82, 1702, 82, seed);
  }

  /* =========================================================================
   * Deterministic Motif Selection (R11 Zero-Trace: raw text hashed only)
   * ========================================================================= */
  function selectMotifAndSeed() {
    var typed = wordInput ? String(wordInput.value || '').trim().slice(0, 24) : '';
    var basis = typed || state.selectedChip || 'quiet';
    var seed = fnv1a(basis + '|' + state.inkLevel + '|' + state.variantCount);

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
   * Interaction Wiring & Animation Loop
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

  function grindInk() {
    if (state.phase === 'night') return;
    state.inkLevel = state.inkLevel >= 3 ? 1 : state.inkLevel + 1;
    state.tapAtSec = state.animSec;
    state.ripples.push({ start: state.animSec, seed: state.inkLevel * 1.7 + state.animSec });
    if (state.ripples.length > 4) state.ripples.shift();
    syncToneUi();
    renderStageFrame();
    announce(UI_TEXT.ground(UI_TEXT.tones[state.inkLevel - 1]));
  }

  function revealPostcard() {
    var pick = selectMotifAndSeed();
    state.lastMotif = pick.motif;
    state.phase = 'revealed';
    if (stageWrap) stageWrap.setAttribute('data-phase', 'idle');
    if (offerBtn) offerBtn.disabled = false;
    if (grindBtn) grindBtn.disabled = false;

    /* Clear typed text from memory right away (R11 Zero-Trace) */
    if (wordInput) wordInput.value = '';

    renderPostcard(pick.motif, pick.seed, state.inkLevel);
    if (stageSection) stageSection.hidden = true;
    if (resultSection) resultSection.hidden = false;
    stopLoop();

    var title = lang === 'en' ? pick.motif.enTitle : pick.motif.koTitle;
    var poetic = lang === 'en' ? pick.motif.enLine : pick.motif.koLine;
    if (captionEl) captionEl.textContent = title + ' · ' + poetic;
    announce(UI_TEXT.ready(title));

    /* Reveal optional Web Share button only when PNG file sharing is supported */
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

    if (saveBtn && typeof saveBtn.focus === 'function') saveBtn.focus();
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
    }, 2400);
  }

  function downloadBlob(blob) {
    if (!blob || !win.URL || typeof win.URL.createObjectURL !== 'function') return;
    var url = win.URL.createObjectURL(blob);
    var a = doc.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', UI_TEXT.fileName);
    doc.body.appendChild(a);
    a.click();
    doc.body.removeChild(a);
    win.setTimeout(function () {
      if (typeof win.URL.revokeObjectURL === 'function') win.URL.revokeObjectURL(url);
    }, 4000);
    announce(UI_TEXT.saved);
  }

  function savePostcardPng() {
    if (!postcardCanvas || typeof postcardCanvas.toBlob !== 'function') return;
    postcardCanvas.toBlob(function (blob) {
      if (blob) downloadBlob(blob);
    }, 'image/png');
  }

  function sharePostcardPng() {
    if (!postcardCanvas || typeof postcardCanvas.toBlob !== 'function') return;
    postcardCanvas.toBlob(function (blob) {
      if (!blob) return;
      try {
        if (win.navigator && typeof win.navigator.share === 'function' && typeof win.File === 'function') {
          var file = new win.File([blob], UI_TEXT.fileName, { type: 'image/png' });
          var p = win.navigator.share({ files: [file], title: UI_TEXT.shareTitle });
          if (p && typeof p.then === 'function') {
            p.then(function () {
              announce(UI_TEXT.shared);
            }).catch(function () {
              downloadBlob(blob);
              announce(UI_TEXT.shareFail);
            });
            return;
          }
        }
      } catch (_) {
        /* Fallback to direct PNG download */
      }
      downloadBlob(blob);
    }, 'image/png');
  }

  function resetExperience() {
    state.variantCount += 1;
    state.phase = 'idle';
    if (resultSection) resultSection.hidden = true;
    if (stageSection) stageSection.hidden = false;
    if (stageWrap) stageWrap.setAttribute('data-phase', 'idle');
    if (wordInput) wordInput.value = '';
    renderStageFrame();
    startLoop();
    announce(UI_TEXT.reset);
    if (offerBtn && typeof offerBtn.focus === 'function') offerBtn.focus();
  }

  for (var ci = 0; ci < chips.length; ci++) {
    chips[ci].addEventListener('click', function () {
      for (var k = 0; k < chips.length; k++) chips[k].setAttribute('aria-pressed', 'false');
      this.setAttribute('aria-pressed', 'true');
      state.selectedChip = this.getAttribute('data-chip') || '';
      state.selectedMotif = this.getAttribute('data-motif') || 'moon';
      state.variantCount = 0;
      if (wordInput) wordInput.value = '';
      state.tapAtSec = state.animSec;
      renderStageFrame();
    });
  }

  if (stageWrap) {
    stageWrap.addEventListener('click', grindInk);
    stageWrap.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        grindInk();
      }
    });
  }

  if (wordInput) {
    wordInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        offerInInk();
      }
    });
  }

  if (grindBtn) grindBtn.addEventListener('click', grindInk);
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
