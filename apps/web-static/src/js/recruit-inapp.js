/* Cookie-less Android in-app browser Chrome Intent escape helper for /recruit/ & /en/recruit/.
 * CSP script-src 'self', defer, zero cookies, zero storage, zero network requests.
 * Strict host/path/port/length/delimiter whitelist prevents Open Redirect, javascript:,
 * protocol-relative, backslash, semicolon, double-hash, and Intent injection. */
(function () {
  var nav = globalThis.navigator;
  var loc = globalThis.location;
  var doc = globalThis.document;
  var ua = (nav && nav.userAgent) || '';
  var INAPP_RE = /KAKAOTALK|Instagram|NAVER|Barcelona|Threads|FBAN|FBAV|Line\/|Whale\/.*inapp|; wv\)/i;
  if (!/Android/i.test(ua) || !INAPP_RE.test(ua)) return;
  if (!doc || !doc.getElementById || !loc || typeof loc.href !== 'string') return;

  var box = doc.getElementById('recruit-inapp');
  var btn = doc.getElementById('recruit-open-chrome');
  if (!box || !btn) return;

  var MAX_URL_LEN = 2048;
  var SELF_PATH_RE = /^\/(?:en\/)?recruit\/?$/;
  var ALLOWED_LINK_HOSTS = {
    'groups.google.com': 1,
    'play.google.com': 1,
    'docs.google.com': 1,
  };

  function hasControlOrSpace(str) {
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c <= 32 || c === 127) return true;
    }
    return false;
  }

  function toChromeIntent(rawUrl, allowSelfHost) {
    if (typeof rawUrl !== 'string' || !rawUrl || rawUrl.length > MAX_URL_LEN) return null;
    if (hasControlOrSpace(rawUrl) || /#intent/i.test(rawUrl) || rawUrl.indexOf('\\') !== -1) return null;
    if (rawUrl.indexOf('//') === 0 || rawUrl.indexOf('https://') !== 0) return null;
    try {
      var u = new URL(rawUrl);
      if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
      var host = u.hostname.toLowerCase();
      if (allowSelfHost) {
        if (host !== 'mongmang.ink' || !SELF_PATH_RE.test(u.pathname)) return null;
        if (u.hash && (u.hash.indexOf(';') !== -1 || /intent/i.test(u.hash))) return null;
        u.hash = '';
        if (u.href.indexOf(';') !== -1) return null;
      } else {
        if (!Object.prototype.hasOwnProperty.call(ALLOWED_LINK_HOSTS, host)) return null;
        if (host === 'docs.google.com' && u.pathname.indexOf('/forms/') !== 0) return null;
        if (u.hash || u.href.indexOf(';') !== -1) return null;
      }
      var clean = u.href;
      if (clean.length > MAX_URL_LEN || /#intent/i.test(clean) || clean.indexOf('\\') !== -1) return null;
      return (
        'intent://' +
        clean.slice('https://'.length) +
        '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' +
        encodeURIComponent(clean) +
        ';end'
      );
    } catch (_) {
      return null;
    }
  }

  var pageIntent = toChromeIntent(loc.href, true);
  if (!pageIntent) return;

  btn.setAttribute('href', pageIntent);
  box.hidden = false;

  if (!doc.querySelectorAll) return;
  var links = doc.querySelectorAll('a[href]');
  for (var i = 0; i < links.length; i++) {
    var a = links[i];
    if (a === btn) continue;
    var orig = a.getAttribute('href');
    var intentUrl = toChromeIntent(orig, false);
    if (intentUrl) a.setAttribute('href', intentUrl);
  }
})();
