// 15초 인터랙티브 웹 체험판(/try · /en/try) 및 1080×1920 9:16 한지 꿈 엽서 생성기 검증.
// 범위: HTML·OG·canonical·hreflang, CSP script-src 'self'(인라인 스크립트 0), 외부 네트워크·쿠키·저장소 0,
// R11 무추적(입력 텍스트·시각이 엽서에 단 1글자도 노출되지 않음), UTM 화이트리스트 /recruit/ 전달 → recruit-utm.js 연계,
// Cloudflare _headers /js/try-preview.js 캐시 분리, 홈(/·/en/) 자연 연결, 금지어 0건.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { build, check, cloudflareHeaders, readFirebaseJson, ROOT, visibleText } from '../scripts/build.mjs';
import { RECRUIT_FORM_URL } from '../scripts/recruit.mjs';

const FP = Array.from({ length: 32 }, (_, i) => (i * 7 + 16).toString(16).toUpperCase().padStart(2, '0')).join(':');
const API = 'https://mong-api-abc123-du.a.run.app';
const PAGES_ENV = { SITE_SCOPE: 'pages', PRIVACY_OFFICER: '시험상호', POLICY_EFFECTIVE_DATE: '2026-12-25' };
const FULL_ENV = {
  APPLE_TEAM_ID: 'A1B2C3D4E5',
  ANDROID_CERT_SHA256: FP,
  APP_STORE_ID: '6739012345',
  API_ORIGIN: API,
  PRIVACY_OFFICER: '시험상호',
  POLICY_EFFECTIVE_DATE: '2026-12-25',
};

const dirs = [];
const makeBuild = (env) => {
  const d = mkdtempSync(join(tmpdir(), 'web-try-'));
  dirs.push(d);
  const out = join(d, 'out');
  build({ env, outDir: out });
  return { out, read: (p) => readFileSync(join(out, p), 'utf8') };
};
afterAll(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const pages = makeBuild(PAGES_ENV);
const full = makeBuild(FULL_ENV);

/** Lightweight DOM + 2D Canvas harness to execute /js/try-preview.js end-to-end in Node vm */
function createTryHarness({ lang = 'ko', search = '', recruitHref = '/recruit/', reducedMotion = true } = {}) {
  const postcardTexts = [];
  const downloads = [];
  let blobGenerated = false;
  let lastPostcardSize = { w: 0, h: 0 };

  const makeEl = (id, initAttrs = {}) => {
    const attrs = new Map(Object.entries(initAttrs));
    const listeners = new Map();
    return {
      id,
      value: '',
      hidden: id === 'try-result' || id === 'try-share-btn',
      disabled: false,
      textContent: '',
      getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
      setAttribute: (k, v) => attrs.set(k, String(v)),
      addEventListener: (ev, fn) => listeners.set(ev, fn),
      focus: () => {},
      click() {
        listeners.get('click')?.call(this);
      },
      trigger(ev, e = {}) {
        listeners.get(ev)?.call(this, e);
      },
    };
  };

  const makeCanvasCtx = (recordTexts) => ({
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetY: 0,
    save: () => {},
    restore: () => {},
    translate: () => {},
    scale: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    bezierCurveTo: () => {},
    arc: () => {},
    ellipse: () => {},
    rect: () => {},
    clip: () => {},
    closePath: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    drawImage: () => {},
    createRadialGradient: () => ({ addColorStop: () => {} }),
    createLinearGradient: () => ({ addColorStop: () => {} }),
    measureText: (txt) => ({ width: String(txt).length * 22 }),
    fillText: (txt) => {
      if (recordTexts) postcardTexts.push(String(txt));
    },
    strokeText: (txt) => {
      if (recordTexts) postcardTexts.push(String(txt));
    },
  });

  const stageCtx = makeCanvasCtx(false);
  const postcardCtx = makeCanvasCtx(true);

  const mongCanvas = {
    width: 600,
    height: 360,
    getContext: (k) => (k === '2d' ? stageCtx : null),
  };
  const postcardCanvas = {
    _w: 1080,
    _h: 1920,
    get width() {
      return this._w;
    },
    set width(v) {
      this._w = v;
      lastPostcardSize.w = v;
    },
    get height() {
      return this._h;
    },
    set height(v) {
      this._h = v;
      lastPostcardSize.h = v;
    },
    getContext: (k) => (k === '2d' ? postcardCtx : null),
    toBlob: (cb, type) => {
      blobGenerated = type === 'image/png';
      cb({ size: 12345, type });
    },
  };

  const chips = [
    makeEl('chip-0', { 'data-chip': lang === 'en' ? 'quiet night' : '고요한 밤', 'data-motif': 'moon', 'aria-pressed': 'true' }),
    makeEl('chip-1', { 'data-chip': lang === 'en' ? 'long day' : '지친 하루', 'data-motif': 'pine', 'aria-pressed': 'false' }),
    makeEl('chip-2', { 'data-chip': lang === 'en' ? 'distant sea' : '먼 바다', 'data-motif': 'sea', 'aria-pressed': 'false' }),
    makeEl('chip-3', { 'data-chip': lang === 'en' ? 'warm tea' : '따뜻한 차', 'data-motif': 'teacup', 'aria-pressed': 'false' }),
  ];
  const dots = [
    makeEl('dot-1', { 'data-dot': '1', 'data-on': '1' }),
    makeEl('dot-2', { 'data-dot': '2', 'data-on': '0' }),
    makeEl('dot-3', { 'data-dot': '3', 'data-on': '0' }),
  ];

  const byId = {
    'try-app': makeEl('try-app', { 'data-lang': lang, 'data-recruit-base': recruitHref }),
    'try-canvas-wrap': makeEl('try-canvas-wrap', { 'data-phase': 'idle' }),
    'try-mong-canvas': mongCanvas,
    'try-postcard': postcardCanvas,
    'try-stage': makeEl('try-stage'),
    'try-result': makeEl('try-result'),
    'try-word': makeEl('try-word'),
    'try-grind-btn': makeEl('try-grind-btn'),
    'try-offer-btn': makeEl('try-offer-btn'),
    'try-save-btn': makeEl('try-save-btn'),
    'try-share-btn': makeEl('try-share-btn'),
    'try-again-btn': makeEl('try-again-btn'),
    'try-tone-label': makeEl('try-tone-label'),
    'try-status': makeEl('try-status'),
    'try-postcard-caption': makeEl('try-postcard-caption'),
    'try-recruit-cta': makeEl('try-recruit-cta', { href: recruitHref }),
  };

  const doc = {
    body: {
      appendChild: () => {},
      removeChild: () => {},
    },
    getElementById: (id) => byId[id] ?? null,
    querySelectorAll: (sel) => {
      if (sel === '.try-chip') return chips;
      if (sel === '.try-tone-dot') return dots;
      return [];
    },
    createElement: (tag) => {
      if (tag === 'canvas') return { width: 0, height: 0, getContext: () => stageCtx };
      if (tag === 'a') {
        const aAttrs = new Map();
        return {
          setAttribute: (k, v) => aAttrs.set(k, v),
          click: () => downloads.push({ href: aAttrs.get('href'), download: aAttrs.get('download') }),
        };
      }
      return makeEl(tag);
    },
  };

  const FakeURL = Object.assign(
    function (u) {
      return new URL(u);
    },
    {
      createObjectURL: () => 'blob:https://mongmang.ink/test-postcard',
      revokeObjectURL: () => {},
    },
  );

  const ctx = {
    Math,
    Number,
    String,
    Object,
    Boolean,
    URL: FakeURL,
    URLSearchParams,
    location: { search },
    document: doc,
    navigator: {},
    matchMedia: () => ({ matches: reducedMotion }),
    setTimeout: (fn) => {
      fn();
      return 1;
    },
    clearTimeout: () => {},
    addEventListener: () => {},
  };

  const code = pages.read('js/try-preview.js');
  vm.runInNewContext(code, ctx);

  return {
    byId,
    chips,
    postcardTexts,
    downloads,
    getBlobGenerated: () => blobGenerated,
    getLastPostcardSize: () => lastPostcardSize,
  };
}

describe('/try · /en/try HTML 생성 · CSP · OG 1200x630 · 홈 연결', () => {
  it('pages·full 양쪽에서 /try·/en/try HTML이 생성되고 CSP script-src self(인라인 스크립트 0)·OG 1200x630·canonical·hreflang이 정합하다', () => {
    for (const [scope, b] of [['pages', pages], ['full', full]]) {
      const ko = b.read('try/index.html');
      const en = b.read('en/try/index.html');

      for (const [lang, html, path, pairPath] of [
        ['ko', ko, scope === 'pages' ? '/try/' : '/try', scope === 'pages' ? '/en/try/' : '/en/try'],
        ['en', en, scope === 'pages' ? '/en/try/' : '/en/try', scope === 'pages' ? '/try/' : '/try'],
      ]) {
        expect(html, `${scope}:${lang}`).toContain('<script src="/js/try-preview.js" defer></script>');
        expect(html, `${scope}:${lang}`).toContain("default-src 'none'; script-src 'self'");
        expect(html, `${scope}:${lang}`).not.toMatch(/script-src[^;]*unsafe-inline/);
        expect(html, `${scope}:${lang}`).toContain(`<link rel="canonical" href="https://mongmang.ink${path}">`);
        expect(html, `${scope}:${lang}`).toContain(`<meta property="og:url" content="https://mongmang.ink${path}">`);
        expect(html, `${scope}:${lang}`).toContain(`<meta property="og:image" content="https://mongmang.ink/img/og-home.${lang}.jpg">`);
        expect(html, `${scope}:${lang}`).toContain('<meta property="og:image:width" content="1200">');
        expect(html, `${scope}:${lang}`).toContain('<meta property="og:image:height" content="630">');
        expect(html, `${scope}:${lang}`).toContain(`href="https://mongmang.ink${pairPath}"`);
        expect(html, `${scope}:${lang}`).toContain('width="1080" height="1920"');
        expect(html, `${scope}:${lang}`).toContain('role="status" aria-live="polite"');
      }

      // 홈(/ · /en/)에서 주 CTA 2개와 iOS 알림 링크를 유지하면서 /try 자연 연결
      const koHome = b.read('index.html');
      const enHome = b.read('en/index.html');
      expect(koHome, scope).toContain(scope === 'pages' ? 'href="/try/"' : 'href="/try"');
      expect(koHome, scope).toContain('15초 먼저 체험해 보기 · 한지 엽서 받아보기');
      expect(enHome, scope).toContain(scope === 'pages' ? 'href="/en/try/"' : 'href="/en/try"');
    }
  });

  it('금지어·느낌표·이모지가 0건이고 CTA 문구가 매일 대신 내일 아침에도를 사용한다', () => {
    const koVis = visibleText(pages.read('try/index.html'));
    const enVis = visibleText(pages.read('en/try/index.html'));

    expect(koVis).toContain('내일 아침에도 이런 한지 엽서를 받아 보려면');
    expect(koVis).toContain('Android 테스터 · iOS 출시 알림 신청하기');
    expect(koVis).toContain('한지 엽서 저장하기 (9:16 PNG)');
    expect(koVis).toContain('다른 밤 꿈 다시 열기');
    expect(koVis).not.toMatch(/죄책감|벌칙|스트릭|연속|놓치지 마세요|불면증\s*치료|우울증\s*치료|매일|낱말|[!！]|\p{Extended_Pictographic}/u);

    expect(enVis).toContain('Wake up to a quiet hanji postcard');
    expect(enVis).toContain('Save Hanji Postcard (9:16 PNG)');
    expect(enVis).not.toMatch(/\bstreaks?\b|\bguilt(?:y)?\b|\bpunish(?:ment)?s?\b|don't miss|insomnia|[!！]|\p{Extended_Pictographic}/iu);
  });

  it('/js/try-preview.js에 쿠키·스토리지·외부 네트워크·innerHTML·eval·외부 URL이 0건이다', () => {
    const js = pages.read('js/try-preview.js');
    expect(js).not.toMatch(/document\.cookie|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|document\.write|\beval\(|new Function|https?:\/\//);
  });
});

describe('R11 Zero-Trace 1080×1920 한지 엽서 생성 & 저장 검증', () => {
  it('사용자 입력 민감 문구와 현재 시각은 1080×1920 엽서 캔버스에 단 1글자도 출력되지 않고, 입력란은 즉시 비워진다', () => {
    const secretInputs = [
      { lang: 'ko', text: '비밀속마음 010-9876-5432' },
      { lang: 'ko', text: '퇴사하고싶다 2026-12-25' },
      { lang: 'en', text: 'secret-note-9918' },
    ];

    for (const sample of secretInputs) {
      const h = createTryHarness({ lang: sample.lang, reducedMotion: true });
      h.byId['try-word'].value = sample.text;
      h.byId['try-grind-btn'].click();
      h.byId['try-offer-btn'].click();

      expect(h.getLastPostcardSize()).toEqual({ w: 1080, h: 1920 });
      expect(h.byId['try-result'].hidden).toBe(false);
      expect(h.byId['try-stage'].hidden).toBe(true);
      // 입력란은 엽서 공개 직후 메모리에서 즉시 소멸
      expect(h.byId['try-word'].value).toBe('');

      const rendered = h.postcardTexts.join(' ');
      expect(rendered).toContain('mongmang.ink');
      expect(rendered).toContain('몽');
      // 원문 및 부분 토큰 단 1글자도 미노출(R11 Zero-Trace)
      for (const token of sample.text.split(/\s+/)) {
        expect(rendered, token).not.toContain(token);
      }
      // 시각·날짜 숫자 패턴(HH:MM, YYYY-MM-DD) 미노출
      expect(rendered).not.toMatch(/\d{2}:\d{2}|\d{4}-\d{2}-\d{2}/);

      // PNG 다운로드 동작 확인
      h.byId['try-save-btn'].click();
      expect(h.getBlobGenerated()).toBe(true);
      expect(h.downloads).toHaveLength(1);
      expect(h.downloads[0].download).toBe('mongmangi-hanji-postcard.png');
    }
  });

  it('4개 감성 칩 각각 서로 다른 4종 시적 수묵 꿈 엽서를 생성하고 다른 밤 꿈 다시 열기로 재체험이 동작한다', () => {
    const titles = new Set();
    for (let i = 0; i < 4; i++) {
      const h = createTryHarness({ lang: 'ko', reducedMotion: true });
      h.chips[i].click();
      h.byId['try-offer-btn'].click();
      titles.add(h.postcardTexts[0]);
      h.byId['try-again-btn'].click();
      expect(h.byId['try-result'].hidden).toBe(true);
      expect(h.byId['try-stage'].hidden).toBe(false);
    }
    expect(titles).toEqual(new Set(['손잡고 본 바다', '둥근 달과 억새', '찻잔 둘', '안개 낀 솔숲']));
  });
});

describe('무쿠키 UTM 화이트리스트 /try/ → /recruit/ → Google Form 연계', () => {
  it('허용 utm_source는 /recruit/?utm_source=...로 전달되고 recruit-utm.js가 Google Form entry.1933707440까지 귀속한다', () => {
    const recruitUtmCode = pages.read('js/recruit-utm.js');
    for (const src of ['instagram', 'threads', 'disquiet', 'naver_blog', 'kakao', 'youtube']) {
      const h = createTryHarness({ lang: 'ko', search: `?utm_source=${src}`, recruitHref: '/recruit/' });
      const nextHref = h.byId['try-recruit-cta'].getAttribute('href');
      expect(nextHref, src).toBe(`/recruit/?utm_source=${src}`);

      // 이어서 /recruit/ 페이지에서 recruit-utm.js 실행 시 Google Form entry.1933707440까지 끝까지 귀속
      let formHref = RECRUIT_FORM_URL;
      const formAnchor = {
        getAttribute: (k) => (k === 'href' ? formHref : null),
        setAttribute: (k, v) => {
          if (k === 'href') formHref = v;
        },
      };
      const qs = nextHref.slice(nextHref.indexOf('?'));
      vm.runInNewContext(recruitUtmCode, {
        URL,
        URLSearchParams,
        location: { search: qs },
        document: { querySelectorAll: () => [formAnchor] },
      });
      expect(new URL(formHref).searchParams.get('entry.1933707440'), src).toBe(src);
    }

    // 영문(/en/try/)에서도 /en/recruit/?utm_source=... 보존
    const enH = createTryHarness({ lang: 'en', search: '?utm_source=THREADS', recruitHref: '/en/recruit/' });
    expect(enH.byId['try-recruit-cta'].getAttribute('href')).toBe('/en/recruit/?utm_source=threads');
  });

  it('허용 외 값·XSS 인젝션·비정상 utm_source는 절대 붙이지 않고 기존 /recruit/를 유지한다', () => {
    for (const bad of [
      '',
      '?utm_source=unknown_evil',
      '?utm_source=%3Cscript%3Ealert(1)%3C/script%3E',
      '?utm_source=javascript:alert(1)',
      '?utm_source=instagram%26x=1',
    ]) {
      const h = createTryHarness({ lang: 'ko', search: bad, recruitHref: '/recruit/' });
      expect(h.byId['try-recruit-cta'].getAttribute('href'), bad).toBe('/recruit/');
    }
  });
});

describe('Cloudflare _headers 및 firebase.json /js/try-preview.js 캐시 분리 · check() 변이 방어', () => {
  it('cloudflareHeaders()와 _headers에서 /js/try-preview.js가 /js/* 뒤에 위치하고 immutable을 해제해 max-age=3600을 적용한다', () => {
    const fb = readFirebaseJson(join(ROOT, 'firebase.json'));
    const generated = cloudflareHeaders(fb);
    const cf = pages.read('_headers');
    expect(cf).toBe(generated);

    const jsAllIdx = cf.indexOf('/js/*\n');
    const tryIdx = cf.indexOf('/js/try-preview.js\n');
    expect(jsAllIdx).toBeGreaterThan(-1);
    expect(tryIdx).toBeGreaterThan(jsAllIdx);
    expect(cf).toContain('/js/try-preview.js\n  ! Cache-Control\n  Cache-Control: public, max-age=3600');
  });

  it('check() 변이 검사: /js/try-preview.js에 금지 API(localStorage·fetch)가 들어가면 빌드가 실패한다', () => {
    const o = makeBuild(PAGES_ENV).out;
    const p = join(o, 'js/try-preview.js');
    const orig = readFileSync(p, 'utf8');
    const v = { origin: 'https://mongmang.ink', scope: 'pages', mode: 'prelaunch' };
    try {
      writeFileSync(p, orig + '\nlocalStorage.setItem("x","1");');
      expect(() => check(o, v)).toThrow(/금지 API/);
    } finally {
      writeFileSync(p, orig);
    }
    expect(() => check(o, v)).not.toThrow();
  });
});
