/* Wave 9A-2 interactive web staging for mongmang.ink & /recruit/ (KO & EN symmetric).
 * CSP script-src 'self', defer, zero cookies, zero storage, zero network requests. */
(function () {
  var g = globalThis;
  var doc = g.document;
  var win = g.window;
  var nav = g.navigator;
  var loc = g.location;
  if (!doc || !doc.documentElement) return;

  var docEl = doc.documentElement;
  var lang = /^en\b/i.test(docEl.getAttribute('lang') || '') ? 'en' : 'ko';
  var mq = win && typeof win.matchMedia === 'function' ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = Boolean(mq && mq.matches);
  var watchers = [];
  var cleanups = [];
  var fn = function (x) { return typeof x === 'function'; };
  var setA = function (el, k, v) { if (el) el.setAttribute(k, v); };
  var getA = function (el, k) { return el ? el.getAttribute(k) : null; };

  function onMotionChange(e) {
    reduced = Boolean(e && e.matches);
    for (var i = 0; i < watchers.length; i++) watchers[i](reduced);
  }
  if (mq) {
    var hasAdd = fn(mq.addEventListener);
    if (hasAdd) mq.addEventListener('change', onMotionChange);
    else if (fn(mq.addListener)) mq.addListener(onMotionChange);
    cleanups.push(function () {
      if (hasAdd && fn(mq.removeEventListener)) mq.removeEventListener('change', onMotionChange);
      else if (fn(mq.removeListener)) mq.removeListener(onMotionChange);
    });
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

  function initHeroStaging() {
    var stage = doc.querySelector ? doc.querySelector('[data-mongmangi]') : null;
    var greeting = doc.getElementById ? doc.getElementById('hero-greeting') : null;
    if (!stage || !greeting) return;

    var sLang = /^en\b/i.test(getA(stage, 'data-lang') || '') ? 'en' : lang;
    var lines = HERO_COPY[sLang] || HERO_COPY.ko;
    var ripple = stage.querySelector ? stage.querySelector('.hero-ink-ripple') : null;
    var COOLDOWN = 420;
    var lastMs = -COOLDOWN;
    var idx = -1;
    var phaseT = null;
    var rippleT = null;
    var hideT = null;

    function drop(id) {
      if (id !== null) g.clearTimeout(id);
      return null;
    }
    function clearAll() {
      phaseT = drop(phaseT);
      rippleT = drop(rippleT);
      hideT = drop(hideT);
    }
    function showGreeting(txt) {
      greeting.textContent = txt;
      setA(greeting, 'data-visible', '1');
      hideT = drop(hideT);
      hideT = g.setTimeout(function () {
        hideT = null;
        setA(greeting, 'data-visible', '0');
      }, 4600);
    }
    function trigger(isHover) {
      var now = g.Date.now();
      if (now - lastMs < COOLDOWN) return;
      if (isHover && getA(greeting, 'data-visible') === '1') return;
      lastMs = now;
      idx = (idx + 1) % lines.length;
      var txt = lines[idx];

      clearAll();
      if (reduced) {
        setA(stage, 'data-stage-phase', 'rest');
        setA(ripple, 'data-ripple', 'idle');
        showGreeting(txt);
        return;
      }

      setA(stage, 'data-stage-phase', 'anticipation');
      setA(ripple, 'data-ripple', 'idle');
      phaseT = g.setTimeout(function () {
        setA(stage, 'data-stage-phase', 'impact');
        if (ripple) {
          setA(ripple, 'data-ripple', 'active');
          rippleT = g.setTimeout(function () {
            rippleT = null;
            setA(ripple, 'data-ripple', 'idle');
          }, 560);
        }
        showGreeting(txt);
        phaseT = g.setTimeout(function () {
          setA(stage, 'data-stage-phase', 'settle');
          phaseT = g.setTimeout(function () {
            phaseT = null;
            setA(stage, 'data-stage-phase', 'rest');
          }, 240);
        }, 180);
      }, 90);
    }

    function onClick() { trigger(false); }
    function onKey(e) {
      if (e && (e.key === 'Enter' || e.key === ' ')) {
        if (fn(e.preventDefault)) e.preventDefault();
        trigger(false);
      }
    }
    function onEnter() {
      setA(stage, 'data-stage-hover', '1');
      trigger(true);
    }
    function onLeave() { setA(stage, 'data-stage-hover', '0'); }

    setA(stage, 'data-stage-phase', 'rest');
    setA(stage, 'data-stage-hover', '0');
    stage.addEventListener('click', onClick);
    stage.addEventListener('keydown', onKey);
    stage.addEventListener('mouseenter', onEnter);
    stage.addEventListener('mouseleave', onLeave);

    watchers.push(function (isR) {
      if (!isR) return;
      clearAll();
      setA(stage, 'data-stage-phase', 'rest');
      setA(ripple, 'data-ripple', 'idle');
    });
    cleanups.push(function () {
      clearAll();
      if (fn(stage.removeEventListener)) {
        stage.removeEventListener('click', onClick);
        stage.removeEventListener('keydown', onKey);
        stage.removeEventListener('mouseenter', onEnter);
        stage.removeEventListener('mouseleave', onLeave);
      }
    });
  }

  function initScrollReveal() {
    var nodes = doc.querySelectorAll ? doc.querySelectorAll('[data-reveal]') : null;
    var IO = g.IntersectionObserver;
    if (!nodes || !nodes.length || !fn(IO) || reduced) return;

    var vh = (win && win.innerHeight) || 720;
    var pending = 0;
    var io = new IO(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var e = entries[i];
          if (!e || !e.isIntersecting || !e.target) continue;
          if (getA(e.target, 'data-reveal') !== 'visible') {
            setA(e.target, 'data-reveal', 'visible');
            if (pending > 0) pending--;
          }
          if (io) io.unobserve(e.target);
        }
        if (pending <= 0 && io) {
          io.disconnect();
          io = null;
        }
      },
      { rootMargin: '0px 0px -4% 0px', threshold: 0.08 },
    );

    docEl.classList.add('js-reveal-ready');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var rect = fn(el.getBoundingClientRect) ? el.getBoundingClientRect() : null;
      if (rect && rect.top < vh * 0.96) setA(el, 'data-reveal', 'visible');
      else {
        setA(el, 'data-reveal', 'pending');
        pending++;
        io.observe(el);
      }
    }
    if (pending === 0 && io) {
      io.disconnect();
      io = null;
    }

    watchers.push(function (isR) {
      if (!isR) return;
      if (io) { io.disconnect(); io = null; }
      docEl.classList.remove('js-reveal-ready');
      for (var k = 0; k < nodes.length; k++) setA(nodes[k], 'data-reveal', 'visible');
      pending = 0;
    });
    cleanups.push(function () { if (io) { io.disconnect(); io = null; } });
  }

  var COPY_UI = {
    ko: {
      idle: '초대 링크 복사하기',
      done: '초대 링크를 복사했어요',
      ok: '초대 링크를 복사했어요. 편한 곳에 붙여 넣어 주세요.',
      manual: '자동 복사가 막혀 있어요. 아래 주소를 길게 눌러 복사해 주세요.',
    },
    en: {
      idle: 'Copy invite link',
      done: 'Invite link copied',
      ok: 'Invite link copied. Paste it anywhere you like.',
      manual: 'Automatic copy is unavailable. Select and copy the link below.',
    },
  };
  var UTM_SET = ',disquiet,naver_blog,naver_cafe,navercafe,threads,instagram,youtube,tiktok,x,reddit,kakao,direct,recruit,try_preview,bluesky,site,press,share,qr,email,marpple,mungsildan,mungsil_exp01,mungsildan_yt,mungsildan_exp01,mungsildan_goods,mungsildan_newyear,mungsildan_merge,';

  function resolveInviteUrl() {
    var canon = doc.querySelector ? doc.querySelector('link[rel="canonical"]') : null;
    var base = getA(canon, 'href') || (loc && typeof loc.href === 'string' ? loc.href.split('#')[0].split('?')[0] : '');
    if (!base) return '';
    try {
      var u = new g.URL(base);
      var search = loc && typeof loc.search === 'string' ? loc.search : '';
      if (search) {
        var raw = new g.URLSearchParams(search).get('utm_source');
        if (raw && raw.length <= 64) {
          var norm = String(raw).trim().toLowerCase();
          if (/^[a-z0-9_]{1,24}$/.test(norm) && UTM_SET.indexOf(',' + norm + ',') !== -1) {
            u.searchParams.set('utm_source', norm);
          }
        }
      }
      return u.toString();
    } catch (_) {
      return base;
    }
  }

  function execCopy(text) {
    if (!doc.createElement || !doc.body || !fn(doc.execCommand)) return false;
    var ta = doc.createElement('textarea');
    ta.value = text;
    setA(ta, 'readonly', '');
    setA(ta, 'aria-hidden', 'true');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    doc.body.appendChild(ta);
    try {
      if (fn(ta.focus)) ta.focus();
      if (fn(ta.select)) ta.select();
      if (fn(ta.setSelectionRange)) ta.setSelectionRange(0, text.length);
      return Boolean(doc.execCommand('copy'));
    } catch (_) {
      return false;
    } finally {
      if (fn(doc.body.removeChild)) doc.body.removeChild(ta);
    }
  }

  function initRecruitCopy() {
    var btn = doc.getElementById ? doc.getElementById('recruit-copy-btn') : null;
    var toast = doc.getElementById ? doc.getElementById('recruit-copy-toast') : null;
    if (!btn || !toast) return;

    var labelEl = btn.querySelector ? btn.querySelector('.copy-btn-label') : null;
    var manualBox = doc.getElementById ? doc.getElementById('recruit-copy-manual') : null;
    var manualCode = doc.getElementById ? doc.getElementById('recruit-copy-url') : null;
    var ui = COPY_UI[lang] || COPY_UI.ko;
    var resetT = null;

    function dropReset() {
      if (resetT !== null) { g.clearTimeout(resetT); resetT = null; }
    }
    function markCopied() {
      setA(btn, 'data-copied', '1');
      if (labelEl) labelEl.textContent = ui.done;
      if (manualBox) manualBox.hidden = true;
      toast.textContent = ui.ok;
      setA(toast, 'data-state', 'visible');
      dropReset();
      resetT = g.setTimeout(function () {
        resetT = null;
        setA(btn, 'data-copied', '0');
        if (labelEl) labelEl.textContent = ui.idle;
        setA(toast, 'data-state', 'idle');
      }, 2800);
    }
    function markManual(url) {
      dropReset();
      setA(btn, 'data-copied', '0');
      if (labelEl) labelEl.textContent = ui.idle;
      toast.textContent = ui.manual;
      setA(toast, 'data-state', 'manual');
      if (manualCode) manualCode.textContent = url;
      if (manualBox) manualBox.hidden = false;
    }
    function fallback(url) {
      if (execCopy(url)) {
        markCopied();
        if (fn(btn.focus)) btn.focus();
      } else markManual(url);
    }
    function onCopy() {
      var url = resolveInviteUrl();
      if (!url) return markManual('');
      if (nav && nav.clipboard && fn(nav.clipboard.writeText)) {
        try {
          var p = nav.clipboard.writeText(url);
          if (p && fn(p.then)) {
            p.then(markCopied, function () { fallback(url); });
            return;
          }
          markCopied();
          return;
        } catch (_) {
          return fallback(url);
        }
      }
      fallback(url);
    }

    btn.addEventListener('click', onCopy);
    cleanups.push(function () {
      dropReset();
      if (fn(btn.removeEventListener)) btn.removeEventListener('click', onCopy);
    });
  }

  function boot() {
    initHeroStaging();
    initScrollReveal();
    initRecruitCopy();
  }

  if (win && fn(win.addEventListener)) {
    win.addEventListener('pagehide', function () {
      for (var i = 0; i < cleanups.length; i++) cleanups[i]();
      cleanups.length = 0;
    });
  }
  if (doc.readyState === 'loading' && fn(doc.addEventListener)) {
    doc.addEventListener('DOMContentLoaded', boot, { once: true });
  } else boot();
})();
