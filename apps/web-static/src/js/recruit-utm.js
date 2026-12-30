/* Cookie-less UTM source attribution for / -> /try -> /recruit -> Google Form funnel.
 * CSP script-src 'self', defer, zero cookies, zero storage, zero network requests. */
(function () {
  var ALLOWED = {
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
  var ENTRY_KEY = 'entry.1933707440';
  var VALID_RE = /^[a-z0-9_]{1,24}$/;
  var FUNNEL_PATH_RE = /^\/(?:en\/)?(?:try|recruit)\/?$/;

  function pickSource(search) {
    if (typeof search !== 'string' || !search) return null;
    try {
      var params = new URLSearchParams(search);
      var raw = params.get('utm_source');
      if (!raw || raw.length > 64) return null;
      var norm = String(raw).trim().toLowerCase();
      if (!VALID_RE.test(norm) || !Object.prototype.hasOwnProperty.call(ALLOWED, norm)) return null;
      return norm;
    } catch (_) {
      return null;
    }
  }

  function rewriteFormUrl(href, source) {
    if (!source || typeof href !== 'string') return href;
    try {
      var u = new URL(href);
      if (u.protocol !== 'https:' || u.hostname !== 'docs.google.com') return href;
      if (u.username || u.password) return href;
      if (u.pathname.indexOf('/forms/') !== 0) return href;
      if (!u.searchParams.has(ENTRY_KEY)) return href;
      u.searchParams.set(ENTRY_KEY, source);
      return u.toString();
    } catch (_) {
      return href;
    }
  }

  function rewriteFunnelUrl(href, source) {
    if (!source || typeof href !== 'string') return href;
    if (href.indexOf('/') !== 0 || href.indexOf('//') === 0 || href.indexOf('/\\') === 0) return href;
    try {
      var hashIdx = href.indexOf('#');
      var basePart = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
      var hashPart = hashIdx >= 0 ? href.slice(hashIdx) : '';
      var qIdx = basePart.indexOf('?');
      var pathPart = qIdx >= 0 ? basePart.slice(0, qIdx) : basePart;
      if (!FUNNEL_PATH_RE.test(pathPart)) return href;
      var params = new URLSearchParams(qIdx >= 0 ? basePart.slice(qIdx + 1) : '');
      params.set('utm_source', source);
      return pathPart + '?' + params.toString() + hashPart;
    } catch (_) {
      return href;
    }
  }

  var loc = globalThis.location;
  var doc = globalThis.document;
  var src = pickSource(loc ? loc.search : '');
  if (!src || !doc || !doc.querySelectorAll) return;

  var links = doc.querySelectorAll('a[href]');
  for (var i = 0; i < links.length; i++) {
    var a = links[i];
    var orig = a.getAttribute('href');
    var next = rewriteFormUrl(orig, src);
    if (next === orig) next = rewriteFunnelUrl(orig, src);
    if (next && next !== orig) a.setAttribute('href', next);
  }
})();
