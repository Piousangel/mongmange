/* Wave 9A-2 interactive web staging for mongmang.ink & /recruit/ (KO & EN).
 * CSP script-src 'self', defer, zero cookies, zero storage, zero network. */
(function () {
  var g = globalThis, d = g.document, w = g.window, n = g.navigator, loc = g.location, perf = g.performance;
  if (!d || !d.documentElement) return;
  var root = d.documentElement, lang = /^en\b/i.test(root.getAttribute('lang') || '') ? 'en' : 'ko';
  var fn = function (x) { return typeof x === 'function'; };
  var setA = function (el, k, v) { if (el) el.setAttribute(k, v); };
  var getA = function (el, k) { return el ? el.getAttribute(k) : null; };
  var byId = function (id) { return d.getElementById ? d.getElementById(id) : null; };
  var qs = function (p, s) { return p && p.querySelector ? p.querySelector(s) : null; };
  var nowMs = function () { return perf && fn(perf.now) ? perf.now() : g.Date.now(); };
  var dropT = function (id) { if (id !== null) g.clearTimeout(id); return null; };
  var watchers = [], cleanups = [];
  var bind = function (el, ev, cb) {
    el.addEventListener(ev, cb);
    cleanups.push(function () { if (fn(el.removeEventListener)) el.removeEventListener(ev, cb); });
  };
  var mq = w && fn(w.matchMedia) ? w.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = Boolean(mq && mq.matches);

  function onMq(e) {
    reduced = Boolean(e && e.matches);
    for (var i = 0; i < watchers.length; i++) watchers[i](reduced);
  }
  if (mq) {
    if (fn(mq.addEventListener)) bind(mq, 'change', onMq);
    else if (fn(mq.addListener)) {
      mq.addListener(onMq);
      cleanups.push(function () { if (fn(mq.removeListener)) mq.removeListener(onMq); });
    }
  }

  var HERO_COPY = {
    ko: [
      '한지 위에서 조용히 기다리고 있었어요.',
      '붓 꼬리에 먹물이 방금 고였어요.',
      '오늘의 한 마디를 들을 준비가 됐어요.',
      '먹 향이 은은하게 번지고 있어요.',
      '한옥 마루 바람이 잔잔해요.',
    ],
    en: [
      'Waiting quietly on warm hanji paper.',
      'Fresh ink just settled on the brush tip.',
      'Ready to listen to today\u2019s quiet word.',
      'A soft scent of ink lingers nearby.',
      'The veranda breeze feels unhurried.',
    ],
  };

  function initHero() {
    var st = qs(d, '[data-mongmangi]'), gr = byId('hero-greeting');
    if (!st || !gr) return;
    var lines = HERO_COPY[/^en\b/i.test(getA(st, 'data-lang') || '') ? 'en' : lang] || HERO_COPY.ko;
    var rip = qs(st, '.hero-ink-ripple'), CD = 420, lastC = -CD, lastH = -CD, idx = -1;
    var pT = null, rT = null, hT = null;
    var clearAll = function () { pT = dropT(pT); rT = dropT(rT); hT = dropT(hT); };
    var nextLine = function () { idx = (idx + 1) % lines.length; return lines[idx]; };
    var showGreet = function (txt) {
      gr.textContent = txt;
      setA(gr, 'data-visible', '1');
      hT = dropT(hT);
      hT = g.setTimeout(function () { hT = null; setA(gr, 'data-visible', '0'); }, 4600);
    };
    var onClick = function () {
      var now = nowMs();
      if (now >= lastC && now - lastC < CD) return;
      lastC = now;
      var txt = nextLine();
      clearAll();
      if (reduced) { setA(st, 'data-stage-phase', 'rest'); setA(rip, 'data-ripple', 'idle'); return showGreet(txt); }
      setA(st, 'data-stage-phase', 'anticipation');
      setA(rip, 'data-ripple', 'idle');
      pT = g.setTimeout(function () {
        setA(st, 'data-stage-phase', 'impact');
        if (rip) {
          setA(rip, 'data-ripple', 'active');
          rT = g.setTimeout(function () { rT = null; setA(rip, 'data-ripple', 'idle'); }, 560);
        }
        showGreet(txt);
        pT = g.setTimeout(function () {
          setA(st, 'data-stage-phase', 'settle');
          pT = g.setTimeout(function () { pT = null; setA(st, 'data-stage-phase', 'rest'); }, 240);
        }, 180);
      }, 90);
    };

    setA(st, 'data-stage-phase', 'rest');
    setA(st, 'data-stage-hover', '0');
    bind(st, 'click', onClick);
    bind(st, 'keydown', function (e) {
      if (e && (e.key === 'Enter' || e.key === ' ')) { if (fn(e.preventDefault)) e.preventDefault(); onClick(); }
    });
    bind(st, 'pointerenter', function (e) {
      if (!e || e.pointerType !== 'mouse') return;
      setA(st, 'data-stage-hover', '1');
      if (getA(gr, 'data-visible') === '1') return;
      var now = nowMs();
      if (now >= lastH && now - lastH < CD) return;
      lastH = now;
      showGreet(nextLine());
    });
    bind(st, 'pointerleave', function (e) {
      if (e && e.pointerType && e.pointerType !== 'mouse') return;
      setA(st, 'data-stage-hover', '0');
    });
    watchers.push(function (isR) {
      if (!isR) return;
      clearAll();
      setA(st, 'data-stage-phase', 'rest');
      setA(rip, 'data-ripple', 'idle');
    });
    cleanups.push(clearAll);
  }

  function initReveal() {
    var nodes = d.querySelectorAll ? d.querySelectorAll('[data-reveal]') : null, IO = g.IntersectionObserver;
    if (!nodes || !nodes.length || !fn(IO) || reduced) return;
    var io = null, pending = 0;
    var dropIo = function () { if (io) { try { io.disconnect(); } catch (_) { /* ignore */ } io = null; } };
    var revealAll = function () {
      dropIo();
      root.classList.remove('js-reveal-ready');
      for (var k = 0; k < nodes.length; k++) setA(nodes[k], 'data-reveal', 'visible');
      pending = 0;
    };
    try {
      var vh = (w && w.innerHeight) || 720;
      io = new IO(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var e = entries[i];
          if (!e || !e.isIntersecting || !e.target) continue;
          if (getA(e.target, 'data-reveal') !== 'visible') {
            setA(e.target, 'data-reveal', 'visible');
            if (pending > 0) pending--;
          }
          if (io) io.unobserve(e.target);
        }
        if (pending <= 0) dropIo();
      }, { rootMargin: '0px 0px -4% 0px', threshold: 0.08 });

      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i], rect = fn(el.getBoundingClientRect) ? el.getBoundingClientRect() : null;
        if (!rect || rect.top < vh * 0.96) setA(el, 'data-reveal', 'visible');
        else { io.observe(el); setA(el, 'data-reveal', 'pending'); pending++; }
      }
      if (pending > 0) root.classList.add('js-reveal-ready');
      else dropIo();
    } catch (_) { return revealAll(); }
    watchers.push(function (isR) { if (isR) revealAll(); });
    cleanups.push(dropIo);
  }

  var COPY_UI = {
    ko: { idle: '초대 링크 복사하기', done: '초대 링크를 복사했어요', ok: '링크를 복사했어요. 편한 곳에 붙여 넣어 주세요.', manual: '자동 복사가 안 돼요. 아래 주소를 눌러 복사해 주세요.' },
    en: { idle: 'Copy invite link', done: 'Invite link copied', ok: 'Link copied. Paste it anywhere you like.', manual: 'Auto copy unavailable. Select and copy below.' },
  };
  var UTM = ',disquiet,naver_blog,naver_cafe,navercafe,threads,instagram,youtube,tiktok,x,reddit,kakao,direct,recruit,try_preview,bluesky,site,press,share,qr,email,marpple,mungsildan,mungsil_exp01,mungsildan_yt,mungsildan_exp01,mungsildan_goods,mungsildan_newyear,mungsildan_merge,';

  function inviteUrl() {
    var base = getA(qs(d, 'link[rel="canonical"]'), 'href') || (loc && typeof loc.href === 'string' ? loc.href.split('#')[0].split('?')[0] : '');
    if (!base) return '';
    try {
      var u = new g.URL(base), s = loc && typeof loc.search === 'string' ? loc.search : '';
      if (s) {
        var raw = new g.URLSearchParams(s).get('utm_source');
        if (raw && raw.length <= 64) {
          var norm = String(raw).trim().toLowerCase();
          if (/^[a-z0-9_]{1,24}$/.test(norm) && UTM.indexOf(',' + norm + ',') !== -1) u.searchParams.set('utm_source', norm);
        }
      }
      return u.toString();
    } catch (_) { return base; }
  }

  function execCopy(text) {
    if (!d.createElement || !d.body || !fn(d.execCommand)) return false;
    var ta = d.createElement('textarea');
    ta.value = text;
    setA(ta, 'readonly', '');
    setA(ta, 'aria-hidden', 'true');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    d.body.appendChild(ta);
    try {
      if (fn(ta.focus)) ta.focus();
      if (fn(ta.select)) ta.select();
      if (fn(ta.setSelectionRange)) ta.setSelectionRange(0, text.length);
      return Boolean(d.execCommand('copy'));
    } catch (_) { return false; } finally {
      if (fn(d.body.removeChild)) d.body.removeChild(ta);
    }
  }

  function initCopy() {
    var btn = byId('recruit-copy-btn'), toast = byId('recruit-copy-toast');
    if (!btn || !toast) return;
    var lbl = qs(btn, '.copy-btn-label'), mBox = byId('recruit-copy-manual'), mCode = byId('recruit-copy-url');
    var ui = COPY_UI[lang] || COPY_UI.ko, resetT = null, reT = null;
    var dropAll = function () { resetT = dropT(resetT); reT = dropT(reT); };
    var applyCopied = function () {
      setA(btn, 'data-copied', '1');
      if (lbl) lbl.textContent = ui.done;
      if (mBox) mBox.hidden = true;
      toast.textContent = ui.ok;
      setA(toast, 'data-state', 'visible');
      resetT = dropT(resetT);
      resetT = g.setTimeout(function () {
        resetT = null;
        setA(btn, 'data-copied', '0');
        if (lbl) lbl.textContent = ui.idle;
        setA(toast, 'data-state', 'idle');
        toast.textContent = '';
      }, 2800);
    };
    var markCopied = function () {
      var active = getA(btn, 'data-copied') === '1' || getA(toast, 'data-state') === 'visible';
      dropAll();
      if (active) {
        setA(btn, 'data-copied', '0');
        setA(toast, 'data-state', 'idle');
        toast.textContent = '';
        reT = g.setTimeout(function () { reT = null; applyCopied(); }, 20);
      } else applyCopied();
    };
    var markManual = function (url) {
      dropAll();
      setA(btn, 'data-copied', '0');
      if (lbl) lbl.textContent = ui.idle;
      toast.textContent = ui.manual;
      setA(toast, 'data-state', 'manual');
      if (mCode) mCode.textContent = url;
      if (mBox) mBox.hidden = false;
    };
    var fallback = function (url) {
      if (execCopy(url)) { markCopied(); if (fn(btn.focus)) btn.focus(); }
      else markManual(url);
    };
    bind(btn, 'click', function () {
      var url = inviteUrl();
      if (!url) return markManual('');
      if (n && n.clipboard && fn(n.clipboard.writeText)) {
        try {
          var p = n.clipboard.writeText(url);
          if (p && fn(p.then)) { p.then(markCopied, function () { fallback(url); }); return; }
          return markCopied();
        } catch (_) { return fallback(url); }
      }
      fallback(url);
    });
    cleanups.push(dropAll);
  }

  function boot() {
    var tasks = [initHero, initReveal, initCopy];
    for (var i = 0; i < tasks.length; i++) { try { tasks[i](); } catch (_) { /* isolate */ } }
  }
  if (w && fn(w.addEventListener)) {
    w.addEventListener('pagehide', function () {
      for (var i = 0; i < cleanups.length; i++) cleanups[i]();
      cleanups.length = 0;
    });
  }
  if (d.readyState === 'loading' && fn(d.addEventListener)) d.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
