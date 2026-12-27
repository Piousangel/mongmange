// 15초 인터랙티브 웹 체험판(/try · /en/try) 및 1080×1920 9:16 스미나가시 한지 꿈 엽서 생성기 검증.
// 범위: HTML·OG·canonical·hreflang, CSP script-src 'self'(인라인 스크립트 0), 외부 네트워크·쿠키·저장소 0,
// R11 무추적(입력 텍스트·시각이 엽서에 단 1글자도 노출되지 않음), 스미나가시 4종(moon·sea·teacup·dawn),
// 포인터 드래그 먹 갈기(0%→100%)·블룸 전환, Low-1(EN 세리프 스택)·Low-2(직접 입력 시 칩 aria-pressed 동기화)·
// Low-3(Web Share AbortError 시 강제 다운로드 방지), UTM 화이트리스트 /recruit/ 전달, Cloudflare _headers 캐시 분리, 금지어 0건.
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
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
const runTryPreview = new Function('globalThis', pages.read('js/try-preview.js'));

/** Lightweight DOM + 2D Canvas harness to execute /js/try-preview.js end-to-end in Node vm */
function createTryHarness({ lang = 'ko', search = '', recruitHref = '/recruit/', iosHref = null, reducedMotion = true, shareImpl = null } = {}) {
  const postcardTexts = [];
  const postcardFontLog = [];
  const postcardFiberPoints = [];
  const postcardTranslates = [];
  const focusCalls = [];
  const downloads = [];
  let blobGenerated = false;
  let lastPostcardSize = { w: 0, h: 0 };

  const makeEl = (id, initAttrs = {}) => {
    const attrs = new Map(Object.entries(initAttrs));
    const listeners = new Map();
    const classes = new Set();
    return {
      id,
      value: '',
      hidden: id === 'try-result' || id === 'try-share-btn',
      disabled: false,
      textContent: '',
      style: { width: '0%' },
      classList: {
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        contains: (c) => classes.has(c),
      },
      getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 160 }),
      addEventListener: (ev, fn) => listeners.set(ev, fn),
      focus: (opts) => {
        focusCalls.push({ id, opts });
      },
      click(e = {}) {
        listeners.get('click')?.call(this, e);
      },
      trigger(ev, e = {}) {
        listeners.get(ev)?.call(this, e);
      },
    };
  };

  const makeCanvasCtx = (recordTexts) => {
    let tx = 0;
    let ty = 0;
    const stack = [];
    let lastMove = null;
    return {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      imageSmoothingEnabled: true,
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetY: 0,
      save: () => {
        stack.push([tx, ty]);
      },
      restore: () => {
        const prev = stack.pop();
        if (prev) {
          tx = prev[0];
          ty = prev[1];
        }
      },
      translate: (x, y) => {
        tx += x;
        ty += y;
        if (recordTexts) postcardTranslates.push({ x, y, tx, ty });
      },
      scale: () => {},
      rotate: () => {},
      beginPath: () => {
        lastMove = null;
      },
      moveTo: (x, y) => {
        lastMove = { x: x + tx, y: y + ty, tx, ty };
      },
      lineTo: () => {},
      quadraticCurveTo: () => {},
      bezierCurveTo: () => {},
      arc: () => {},
      ellipse: () => {},
      rect: () => {},
      clip: () => {},
      closePath: () => {},
      fill: () => {},
      stroke: () => {
        if (recordTexts && lastMove && lastMove.tx === 122 && lastMove.ty === 224) {
          postcardFiberPoints.push(lastMove);
        }
      },
      fillRect: () => {},
      strokeRect: () => {},
      drawImage: () => {},
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: () => {},
      createRadialGradient: () => ({ addColorStop: () => {} }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
      measureText: (txt) => ({ width: String(txt).length * 22 }),
      fillText(txt) {
        if (recordTexts) {
          postcardTexts.push(String(txt));
          postcardFontLog.push({ text: String(txt), font: this.font });
        }
      },
      strokeText(txt) {
        if (recordTexts) {
          postcardTexts.push(String(txt));
          postcardFontLog.push({ text: String(txt), font: this.font });
        }
      },
    };
  };

  const stageCtx = makeCanvasCtx(false);
  const postcardCtx = makeCanvasCtx(true);

  const mongCanvas = {
    width: 600,
    height: 300,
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
    makeEl('chip-1', { 'data-chip': lang === 'en' ? 'long day' : '지친 하루', 'data-motif': 'dawn', 'aria-pressed': 'false' }),
    makeEl('chip-2', { 'data-chip': lang === 'en' ? 'distant sea' : '먼 바다', 'data-motif': 'sea', 'aria-pressed': 'false' }),
    makeEl('chip-3', { 'data-chip': lang === 'en' ? 'warm tea' : '따뜻한 차', 'data-motif': 'teacup', 'aria-pressed': 'false' }),
  ];

  const byId = {
    'try-app': makeEl('try-app', { 'data-lang': lang, 'data-recruit-base': recruitHref }),
    'try-canvas-wrap': makeEl('try-canvas-wrap', { 'data-phase': 'idle', 'data-ground': '0', 'data-dragging': '0' }),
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
    'try-meter-fill': makeEl('try-meter-fill'),
    'try-status': makeEl('try-status'),
    'try-postcard-caption': makeEl('try-postcard-caption'),
    'try-recruit-cta': makeEl('try-recruit-cta', { href: recruitHref }),
    'try-ios-cta': makeEl('try-ios-cta', { href: iosHref ?? `${recruitHref}#apply` }),
  };

  const doc = {
    body: {
      appendChild: () => {},
      removeChild: () => {},
    },
    getElementById: (id) => byId[id] ?? null,
    querySelectorAll: (sel) => (sel === '.try-chip' ? chips : []),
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

  class FakeFile {
    constructor(parts, name, opts) {
      this.parts = parts;
      this.name = name;
      this.type = opts?.type ?? '';
    }
  }

  const nav = shareImpl
    ? {
        canShare: () => true,
        share: shareImpl,
      }
    : {};

  const rafQueue = [];
  let nextRafId = 1;
  const ctx = {
    Math,
    Number,
    String,
    Object,
    Boolean,
    Array,
    Uint8ClampedArray,
    URL: FakeURL,
    URLSearchParams,
    File: FakeFile,
    location: { search },
    document: doc,
    navigator: nav,
    matchMedia: () => ({ matches: reducedMotion }),
    requestAnimationFrame: (cb) => {
      const id = nextRafId++;
      rafQueue.push({ id, cb });
      return id;
    },
    cancelAnimationFrame: (id) => {
      const i = rafQueue.findIndex((x) => x.id === id);
      if (i >= 0) rafQueue.splice(i, 1);
    },
    setTimeout: (fn) => {
      fn();
      return 1;
    },
    clearTimeout: () => {},
    addEventListener: () => {},
  };

  runTryPreview(ctx);

  return {
    byId,
    chips,
    postcardTexts,
    postcardFontLog,
    postcardFiberPoints,
    postcardTranslates,
    focusCalls,
    downloads,
    flushRaf: (steps = 2) => {
      for (let s = 0; s < steps; s++) {
        const batch = rafQueue.splice(0);
        for (const item of batch) item.cb(16 * (s + 1));
      }
    },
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

      const koHome = b.read('index.html');
      const enHome = b.read('en/index.html');
      expect(koHome, scope).toContain(scope === 'pages' ? 'href="/try/"' : 'href="/try"');
      expect(koHome, scope).toContain('15초 먼저 체험하기');
      expect(enHome, scope).toContain(scope === 'pages' ? 'href="/en/try/"' : 'href="/en/try"');
      expect(enHome, scope).toContain('Try 15-second preview');

      expect(ko, scope).toContain(scope === 'pages' ? 'id="try-ios-cta" href="/recruit/#apply"' : 'id="try-ios-cta" href="/recruit#apply"');
      expect(ko, scope).toContain('iPhone이신가요? 출시 알림 신청 폼 바로 가기');
      expect(en, scope).toContain(scope === 'pages' ? 'id="try-ios-cta" href="/en/recruit/#apply"' : 'id="try-ios-cta" href="/en/recruit#apply"');
      expect(en, scope).toContain('On iPhone? Go straight to the launch alert form');
    }
  });

  it('금지어·느낌표·이모지가 0건이고 CTA 문구가 매일 대신 내일 아침에도를 사용하며 stage-3 중복 안내가 없다', () => {
    const koVis = visibleText(pages.read('try/index.html'));
    const enVis = visibleText(pages.read('en/try/index.html'));

    expect(koVis).toContain('내일 아침에도 이런 한지 엽서를 받아 보려면');
    expect(koVis).toContain('Android 비공개 테스트 참여하기');
    expect(koVis).toContain('iPhone이신가요? 출시 알림 신청 폼 바로 가기');
    expect(koVis).toContain('한지 엽서 저장하기 (9:16 PNG)');
    expect(koVis).toContain('다른 밤 꿈 다시 열기');
    expect(koVis).not.toContain('Android 테스터 · iOS 출시 알림 신청하기');
    expect(koVis).not.toMatch(/죄책감|벌칙|스트릭|연속|놓치지 마세요|불면증\s*치료|우울증\s*치료|매일|낱말|[!！]|\p{Extended_Pictographic}/u);

    expect(enVis).toContain('Wake up to a quiet hanji postcard');
    expect(enVis).toContain('Join the Android closed test');
    expect(enVis).toContain('On iPhone? Go straight to the launch alert form');
    expect(enVis).toContain('Save Hanji Postcard (9:16 PNG)');
    expect(enVis).not.toContain('Join Android Test · iOS Launch Alert');
    expect(enVis).not.toMatch(/\bstreaks?\b|\bguilt(?:y)?\b|\bpunish(?:ment)?s?\b|don't miss|insomnia|[!！]|\p{Extended_Pictographic}/iu);
  });

  it('/js/try-preview.js에 쿠키·스토리지·외부 네트워크·innerHTML·eval·외부 URL이 0건이다', () => {
    const js = pages.read('js/try-preview.js');
    expect(js).not.toMatch(/document\.cookie|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|document\.write|\beval\(|new Function|https?:\/\//);
  });
});

describe('R11 Zero-Trace 1080×1920 스미나가시 한지 엽서 생성 & 드래그 먹 갈기 검증', () => {
  it('사용자 입력 민감 문구와 현재 시각은 1080×1920 엽서 캔버스에 단 1글자도 출력되지 않고, 입력란은 즉시 비워진다', () => {
    const secretInputs = [
      { lang: 'ko', text: '비밀속마음 010-9876-5432' },
      { lang: 'ko', text: '퇴사하고싶다 2026-12-25' },
      { lang: 'en', text: 'secret-note-9918' },
    ];

    for (const sample of secretInputs) {
      const h = createTryHarness({ lang: sample.lang, reducedMotion: true });
      h.byId['try-word'].value = sample.text;
      h.byId['try-word'].trigger('input');
      h.byId['try-grind-btn'].click();
      h.byId['try-offer-btn'].click();

      expect(h.getLastPostcardSize()).toEqual({ w: 1080, h: 1920 });
      expect(h.byId['try-result'].hidden).toBe(false);
      expect(h.byId['try-stage'].hidden).toBe(true);
      expect(h.byId['try-word'].value).toBe('');

      const rendered = h.postcardTexts.join(' ');
      expect(rendered).toContain('mongmang.ink');
      expect(rendered).toContain('몽');
      for (const token of sample.text.split(/\s+/)) {
        expect(rendered, token).not.toContain(token);
      }
      expect(rendered).not.toMatch(/\d{2}:\d{2}|\d{4}-\d{2}-\d{2}/);

      h.byId['try-save-btn'].click();
      expect(h.getBlobGenerated()).toBe(true);
      expect(h.downloads).toHaveLength(1);
      expect(h.downloads[0].download).toBe('mongmangi-hanji-postcard.png');
    }
  }, 60_000);

  it('4개 감성 칩 각각 서로 다른 4종 스미나가시 꿈 엽서(달빛 먹결·새벽 안개결·바다 파문·찻잔 둘)를 생성한다', () => {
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
    expect(titles).toEqual(new Set(['달빛 먹결', '새벽 안개결', '바다 파문', '찻잔 둘']));
  }, 60_000);

  it('캔버스 포인터 드래그(문지르기)로 먹 농도가 0%에서 점진적으로 깊어지고, 일반 동작에서 블룸 전환 클래스를 적용한다', () => {
    const h = createTryHarness({ lang: 'ko', reducedMotion: false });
    const wrap = h.byId['try-canvas-wrap'];
    expect(h.byId['try-tone-label'].textContent).toContain('0%');

    wrap.trigger('pointerdown', { clientX: 40, clientY: 60, pointerId: 1 });
    for (let step = 1; step <= 8; step++) {
      wrap.trigger('pointermove', { clientX: 40 + step * 20, clientY: 60 + (step % 2) * 10 });
    }
    wrap.trigger('pointerup');

    expect(h.byId['try-tone-label'].textContent).toContain('40%');
    expect(h.byId['try-meter-fill'].style.width).toBe('40%');
    expect(wrap.getAttribute('data-ground')).toBe('1');

    h.byId['try-offer-btn'].click();
    h.flushRaf(3);
    expect(h.byId['try-result'].hidden).toBe(false);
    expect(h.byId['try-result'].classList.contains('try-bloom-ready')).toBe(true);
  });
});

describe('기술 QA Low-1 · Low-2 · Low-3 회귀 검증', () => {
  it('[Low-1] 영문(/en/try/) 엽서 본문·제목은 Latin 세리프(Iowan Old Style/Georgia)를 최우선으로 쓰고, 몽 낙관에만 한국어 세리프를 쓴다', () => {
    const h = createTryHarness({ lang: 'en', reducedMotion: true });
    h.byId['try-offer-btn'].click();

    const bodyEntries = h.postcardFontLog.filter((e) => e.text !== '몽');
    const sealEntry = h.postcardFontLog.find((e) => e.text === '몽');
    expect(bodyEntries.length).toBeGreaterThanOrEqual(3);
    for (const entry of bodyEntries) {
      expect(entry.font, entry.text).toMatch(/"Iowan Old Style",Georgia/);
      expect(entry.font, entry.text).not.toMatch(/AppleMyungjo/);
    }
    expect(sealEntry?.font).toMatch(/AppleMyungjo/);
  });

  it('[Low-2] 직접 입력란에 글자를 적으면 모든 칩의 aria-pressed가 false로 해제되고, 비우면 선택 칩이 복원된다', () => {
    const h = createTryHarness({ lang: 'ko', reducedMotion: true });
    h.chips[2].click();
    expect(h.chips.map((c) => c.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true', 'false']);

    h.byId['try-word'].value = '조용한 저녁';
    h.byId['try-word'].trigger('input');
    expect(h.chips.map((c) => c.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'false']);

    h.byId['try-word'].value = '   ';
    h.byId['try-word'].trigger('input');
    expect(h.chips.map((c) => c.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true', 'false']);
  });

  it('[Low-3] Web Share 취소(AbortError) 시 강제 PNG 다운로드를 실행하지 않고, 일반 오류 시에만 다운로드로 폴백한다', async () => {
    const abortErr = Object.assign(new Error('Share cancelled'), { name: 'AbortError' });
    const hAbort = createTryHarness({
      lang: 'ko',
      reducedMotion: true,
      shareImpl: () => Promise.reject(abortErr),
    });
    hAbort.byId['try-offer-btn'].click();
    hAbort.byId['try-share-btn'].click();
    await new Promise((r) => setTimeout(r, 10));
    expect(hAbort.downloads).toHaveLength(0);

    const hOther = createTryHarness({
      lang: 'ko',
      reducedMotion: true,
      shareImpl: () => Promise.reject(new Error('NotAllowedError')),
    });
    hOther.byId['try-offer-btn'].click();
    hOther.byId['try-share-btn'].click();
    await new Promise((r) => setTimeout(r, 10));
    expect(hOther.downloads).toHaveLength(1);
    expect(hOther.downloads[0].download).toBe('mongmangi-hanji-postcard.png');
  });
});

describe('무쿠키 UTM 화이트리스트 /try/ → /recruit/ → Google Form 연계', () => {
  it('recruit-utm.js와 try-preview.js의 UTM 화이트리스트가 완전히 동기화돼 있고 try_preview를 포함한다', () => {
    const parseKeys = (src, varName) => {
      const m = new RegExp(`var\\s+${varName}\\s*=\\s*\\{([\\s\\S]*?)\\};`).exec(src);
      expect(m, varName).toBeTruthy();
      return [...m[1].matchAll(/([a-z0-9_]+)\s*:\s*1/g)].map((x) => x[1]).sort();
    };
    const rKeys = parseKeys(pages.read('js/recruit-utm.js'), 'ALLOWED');
    const tKeys = parseKeys(pages.read('js/try-preview.js'), 'ALLOWED_UTM');
    expect(rKeys).toEqual(tKeys);
    expect(rKeys).toContain('try_preview');
  });

  it('허용 utm_source는 #try-recruit-cta·#try-ios-cta(#apply 앵커) 모두에 원본 채널로 보존되고 recruit-utm.js가 Google Form entry.1933707440까지 귀속한다', () => {
    const recruitUtmCode = pages.read('js/recruit-utm.js');
    for (const src of ['instagram', 'threads', 'disquiet', 'naver_blog', 'kakao', 'youtube']) {
      const h = createTryHarness({ lang: 'ko', search: `?utm_source=${src}`, recruitHref: '/recruit/' });
      const nextHref = h.byId['try-recruit-cta'].getAttribute('href');
      const nextIosHref = h.byId['try-ios-cta'].getAttribute('href');
      expect(nextHref, src).toBe(`/recruit/?utm_source=${src}`);
      expect(nextIosHref, src).toBe(`/recruit/?utm_source=${src}#apply`);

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

    const enH = createTryHarness({ lang: 'en', search: '?utm_source=THREADS', recruitHref: '/en/recruit/' });
    expect(enH.byId['try-recruit-cta'].getAttribute('href')).toBe('/en/recruit/?utm_source=threads');
    expect(enH.byId['try-ios-cta'].getAttribute('href')).toBe('/en/recruit/?utm_source=threads#apply');
  });

  it('직접 방문·허용 외 값·XSS 인젝션 시 untrusted 값은 무시하고 try_preview 폴백을 부여하며, Google Form entry.1933707440=try_preview까지 귀속한다', () => {
    const recruitUtmCode = pages.read('js/recruit-utm.js');
    for (const bad of [
      '',
      '?utm_source=unknown_evil',
      '?utm_source=%3Cscript%3Ealert(1)%3C/script%3E',
      '?utm_source=javascript:alert(1)',
      '?utm_source=instagram%26x=1',
      '?utm_source=aaaaaaaaaaaaaaaaaaaaaaaaa',
      '?utm_source=insta-gram',
    ]) {
      const h = createTryHarness({ lang: 'ko', search: bad, recruitHref: '/recruit/' });
      expect(h.byId['try-recruit-cta'].getAttribute('href'), bad).toBe('/recruit/?utm_source=try_preview');
      expect(h.byId['try-ios-cta'].getAttribute('href'), bad).toBe('/recruit/?utm_source=try_preview#apply');
    }

    const enDirect = createTryHarness({ lang: 'en', search: '', recruitHref: '/en/recruit/' });
    expect(enDirect.byId['try-recruit-cta'].getAttribute('href')).toBe('/en/recruit/?utm_source=try_preview');
    expect(enDirect.byId['try-ios-cta'].getAttribute('href')).toBe('/en/recruit/?utm_source=try_preview#apply');

    // try_preview → recruit-utm.js → Google Form entry.1933707440=try_preview
    let formHref = RECRUIT_FORM_URL;
    const formAnchor = {
      getAttribute: (k) => (k === 'href' ? formHref : null),
      setAttribute: (k, v) => {
        if (k === 'href') formHref = v;
      },
    };
    vm.runInNewContext(recruitUtmCode, {
      URL,
      URLSearchParams,
      location: { search: '?utm_source=try_preview' },
      document: { querySelectorAll: () => [formAnchor] },
    });
    expect(new URL(formHref).searchParams.get('entry.1933707440')).toBe('try_preview');

    // 기존 쿼리·해시(#apply)가 있어도 보존하면서 화이트리스트 utm_source만 안전하게 합친다
    const withHash = createTryHarness({ lang: 'ko', search: '?utm_source=%20Instagram%20&other=1', recruitHref: '/recruit/?from=try#apply' });
    expect(withHash.byId['try-recruit-cta'].getAttribute('href')).toBe('/recruit/?from=try&utm_source=instagram#apply');

    // 외부·프로토콜 상대 href는 절대 건드리지 않는다
    for (const externalHref of ['https://evil.example/recruit/', '//evil.example/recruit/']) {
      const extH = createTryHarness({ lang: 'ko', search: '?utm_source=instagram', recruitHref: externalHref, iosHref: `${externalHref}#apply` });
      expect(extH.byId['try-recruit-cta'].getAttribute('href'), externalHref).toBe(externalHref);
      expect(extH.byId['try-ios-cta'].getAttribute('href'), externalHref).toBe(`${externalHref}#apply`);
    }
  });

  it('풀퍼널 무쿠키 UTM 전달: / → /try/ → /recruit/#apply → Google Form(entry.1933707440) 전 단계가 한·영 모두 보존된다', () => {
    const recruitUtmCode = pages.read('js/recruit-utm.js');
    for (const [lang, tryPath, recruitPath] of [
      ['ko', '/try/', '/recruit/'],
      ['en', '/en/try/', '/en/recruit/'],
    ]) {
      for (const src of ['instagram', 'threads']) {
        // 1단계: 홈(/) → /try/ 링크에 utm_source 패스스루
        let tryLinkHref = tryPath;
        const homeTryAnchor = {
          getAttribute: (k) => (k === 'href' ? tryLinkHref : null),
          setAttribute: (k, v) => {
            if (k === 'href') tryLinkHref = v;
          },
        };
        vm.runInNewContext(recruitUtmCode, {
          URL,
          URLSearchParams,
          location: { search: `?utm_source=${src}` },
          document: { querySelectorAll: () => [homeTryAnchor] },
        });
        expect(tryLinkHref, `${lang}:${src}:home->try`).toBe(`${tryPath}?utm_source=${src}`);

        // 2단계: /try/ → /recruit/#apply (#try-ios-cta)
        const trySearch = tryLinkHref.slice(tryLinkHref.indexOf('?'));
        const h = createTryHarness({ lang, search: trySearch, recruitHref: recruitPath });
        const iosHref = h.byId['try-ios-cta'].getAttribute('href');
        expect(iosHref, `${lang}:${src}:try->recruit#apply`).toBe(`${recruitPath}?utm_source=${src}#apply`);

        // 3단계: /recruit/#apply → Google Form entry.1933707440
        const recruitSearch = iosHref.slice(iosHref.indexOf('?'), iosHref.indexOf('#'));
        let formHref = RECRUIT_FORM_URL;
        const formAnchor = {
          getAttribute: (k) => (k === 'href' ? formHref : null),
          setAttribute: (k, v) => {
            if (k === 'href') formHref = v;
          },
        };
        vm.runInNewContext(recruitUtmCode, {
          URL,
          URLSearchParams,
          location: { search: recruitSearch },
          document: { querySelectorAll: () => [formAnchor] },
        });
        expect(new URL(formHref).searchParams.get('entry.1933707440'), `${lang}:${src}:recruit->form`).toBe(src);
      }
    }
  });
});

describe('Wave 5 /try/ Low 3건(L1·L2·L3) 및 24KB HTML 예산 회귀 검증', () => {
  it('[L1] /recruit/·/en/recruit/에 신청 폼 버튼 묶음 고유 앵커 id="apply"가 존재하고 #try-ios-cta가 이를 직접 가리킨다', () => {
    for (const [scope, b] of [['pages', pages], ['full', full]]) {
      for (const [recruitFile, tryFile, wantHref] of [
        ['recruit/index.html', 'try/index.html', scope === 'pages' ? '/recruit/#apply' : '/recruit#apply'],
        ['en/recruit/index.html', 'en/try/index.html', scope === 'pages' ? '/en/recruit/#apply' : '/en/recruit#apply'],
      ]) {
        const recruitHtml = b.read(recruitFile);
        const matches = recruitHtml.match(/id="apply"/g) ?? [];
        expect(matches, `${scope}:${recruitFile}: unique id="apply"`).toHaveLength(1);
        const escapedForm = RECRUIT_FORM_URL.replace(/&/g, '&amp;');
        expect(recruitHtml, `${scope}:${recruitFile}`).toContain(`<div id="apply" class="actions"><a class="btn" href="${escapedForm}"`);
        expect(b.read(tryFile), `${scope}:${tryFile}`).toContain(`id="try-ios-cta" href="${wantHref}"`);
      }
    }
  });

  it('[L2] 390px 모바일 단일 행 헤더 압축 CSS(flex-wrap:nowrap · nav overflow-x:auto · 3rem 터치 타깃)와 24KB HTML 예산을 만족한다', () => {
    for (const file of ['try/index.html', 'en/try/index.html']) {
      const html = pages.read(file);
      expect(html, file).toContain('@media(max-width:43.99rem){body:has(#try-app) header{flex-wrap:nowrap;');
      expect(html, file).toContain('body:has(#try-app) nav{min-width:0;flex:1 1 auto;overflow-x:auto;');
      expect(html, file).toContain('body:has(#try-app) nav ul{flex-wrap:nowrap;');
      expect(html, file).toContain('body:has(#try-app) nav a{white-space:nowrap;');
      expect(html, file).toContain('header nav a, footer ul a {display:inline-flex;align-items:center;justify-content:center;min-height:3rem;min-width:3rem;');
      expect(statSync(join(pages.out, file)).size, `${file} <= 24KB`).toBeLessThan(24 * 1024);
      expect(statSync(join(full.out, file)).size, `full:${file} <= 24KB`).toBeLessThan(24 * 1024);
    }
  });

  it('[Wave 6] 데스크톱(1440×900) 1행 헤더(max-width:58rem · flex-wrap:nowrap · <=72px)와 24KB HTML 예산 300B+ 여유를 확보한다', () => {
    const BUDGET = 24 * 1024;
    const MIN_HEADROOM = 300;
    for (const file of ['try/index.html', 'en/try/index.html']) {
      const html = pages.read(file);
      expect(html, file).toContain('@media(min-width:44rem){body:has(#try-app) header{max-width:58rem;flex-wrap:nowrap;padding-top:.5rem;padding-bottom:.5rem}');
      expect(html, file).toContain('body:has(#try-app) .home,body:has(#try-app) nav a{white-space:nowrap}');
      expect(html, file).toContain('body:has(#try-app) nav ul{flex-wrap:nowrap;gap:0 .5rem}');
      const pagesBytes = statSync(join(pages.out, file)).size;
      const fullBytes = statSync(join(full.out, file)).size;
      expect(BUDGET - pagesBytes, `pages:${file} headroom >= ${MIN_HEADROOM}B (size=${pagesBytes}B)`).toBeGreaterThanOrEqual(MIN_HEADROOM);
      expect(BUDGET - fullBytes, `full:${file} headroom >= ${MIN_HEADROOM}B (size=${fullBytes}B)`).toBeGreaterThanOrEqual(MIN_HEADROOM);
    }
  });

  it('[L3] URLSearchParams·Canvas·toBlob·createObjectURL·share가 예외를 던지는 환경에서도 pageerror 없이 안전 폴백한다', () => {
    const throwingCanvas = {
      width: 1080,
      height: 1920,
      getContext: () => {
        throw new Error('CanvasBlockedError');
      },
      toBlob: () => {
        throw new Error('SecurityError');
      },
    };
    const makeStub = (id, initAttrs = {}) => {
      const attrs = new Map(Object.entries(initAttrs));
      const listeners = new Map();
      return {
        id,
        value: '',
        hidden: id === 'try-result' || id === 'try-share-btn',
        disabled: false,
        textContent: '',
        style: { width: '0%' },
        classList: { add: () => {}, remove: () => {}, contains: () => false },
        getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
        setAttribute: (k, v) => attrs.set(k, String(v)),
        getBoundingClientRect: () => {
          throw new Error('LayoutBlocked');
        },
        addEventListener: (ev, fn) => listeners.set(ev, fn),
        focus: () => {
          throw new Error('FocusBlocked');
        },
        click(e = {}) {
          listeners.get('click')?.call(this, e);
        },
        trigger(ev, e = {}) {
          listeners.get(ev)?.call(this, e);
        },
      };
    };

    const byId = {
      'try-app': makeStub('try-app', { 'data-lang': 'ko' }),
      'try-canvas-wrap': makeStub('try-canvas-wrap'),
      'try-mong-canvas': throwingCanvas,
      'try-postcard': throwingCanvas,
      'try-stage': makeStub('try-stage'),
      'try-result': makeStub('try-result'),
      'try-word': makeStub('try-word'),
      'try-grind-btn': makeStub('try-grind-btn'),
      'try-offer-btn': makeStub('try-offer-btn'),
      'try-save-btn': makeStub('try-save-btn'),
      'try-share-btn': makeStub('try-share-btn'),
      'try-again-btn': makeStub('try-again-btn'),
      'try-tone-label': makeStub('try-tone-label'),
      'try-meter-fill': makeStub('try-meter-fill'),
      'try-status': makeStub('try-status'),
      'try-postcard-caption': makeStub('try-postcard-caption'),
      'try-recruit-cta': makeStub('try-recruit-cta', { href: '/recruit/' }),
      'try-ios-cta': makeStub('try-ios-cta', { href: '/recruit/#apply' }),
    };

    const hostileCtx = {
      Math,
      Number,
      String,
      Object,
      Boolean,
      Array,
      Uint8ClampedArray,
      URL: {
        createObjectURL: () => {
          throw new Error('BlobBlocked');
        },
        revokeObjectURL: () => {
          throw new Error('RevokeBlocked');
        },
      },
      URLSearchParams: function () {
        throw new Error('URLSearchParamsBlocked');
      },
      location: { search: '?utm_source=instagram' },
      document: {
        body: {
          appendChild: () => {
            throw new Error('DomBlocked');
          },
          removeChild: () => {},
        },
        getElementById: (id) => byId[id] ?? null,
        querySelectorAll: () => [],
        createElement: () => {
          throw new Error('CreateElementBlocked');
        },
      },
      navigator: {
        share: () => {
          throw new Error('ShareSyncError');
        },
        canShare: () => {
          throw new Error('CanShareBlocked');
        },
      },
      matchMedia: () => {
        throw new Error('MatchMediaBlocked');
      },
      setTimeout: (fn) => {
        fn();
        return 1;
      },
      clearTimeout: () => {},
      addEventListener: () => {},
    };

    expect(() => runTryPreview(hostileCtx)).not.toThrow();
    expect(() => byId['try-canvas-wrap'].trigger('click', { clientX: 10, clientY: 10 })).not.toThrow();
    expect(() => byId['try-grind-btn'].click()).not.toThrow();
    expect(() => byId['try-offer-btn'].click()).not.toThrow();
    expect(() => byId['try-save-btn'].click()).not.toThrow();
    expect(() => byId['try-share-btn'].click()).not.toThrow();
    expect(() => byId['try-again-btn'].click()).not.toThrow();
  });
});

describe('Wave 3 /try/ 3대 미세 폴리시 회귀 검증', () => {
  it('[폴리시 1] 모바일 390×844 폴드 여유 확대를 위한 경량 헤더·스테이지 CSS와 48px+(3rem) 터치 타깃을 유지한다', () => {
    for (const html of [pages.read('try/index.html'), pages.read('en/try/index.html')]) {
      expect(html).toContain('@media(max-width:43.99rem){body:has(#try-app) header{');
      expect(html).toContain('.try-chip,.try-btn,.try-btn-sub{appearance:none;font:inherit;font-size:.9375rem;display:inline-flex;align-items:center;justify-content:center;min-height:3rem;min-width:3rem');
    }
  });

  it('[폴리시 2] 엽서 공개 시 saveBtn.focus({ preventScroll: true })로 호출해 스크롤 점프를 막는다', () => {
    for (const lang of ['ko', 'en']) {
      const h = createTryHarness({ lang, reducedMotion: true });
      h.byId['try-offer-btn'].click();
      const saveFocus = h.focusCalls.filter((c) => c.id === 'try-save-btn');
      expect(saveFocus, lang).toHaveLength(1);
      expect(saveFocus[0].opts, lang).toEqual({ preventScroll: true });
    }
  });

  it('[폴리시 3] 상단 한지 섬유 오버레이 drawHanjiFibers가 ctx.translate(gx, gy)로 감싸여 엽서 프레임(gx..gx+gw, gy..gy+gh) 전체에 균일하게 덮인다', () => {
    const h = createTryHarness({ lang: 'ko', reducedMotion: true });
    h.byId['try-offer-btn'].click();

    // gx = 122, gy = 224, gw = 836, gh = 1100
    expect(h.postcardTranslates.some((tr) => tr.x === 122 && tr.y === 224)).toBe(true);
    expect(h.postcardFiberPoints).toHaveLength(70);
    const maxX = Math.max(...h.postcardFiberPoints.map((pt) => pt.x));
    const maxY = Math.max(...h.postcardFiberPoints.map((pt) => pt.y));
    const minX = Math.min(...h.postcardFiberPoints.map((pt) => pt.x));
    const minY = Math.min(...h.postcardFiberPoints.map((pt) => pt.y));
    expect(minX).toBeGreaterThanOrEqual(122);
    expect(minY).toBeGreaterThanOrEqual(224);
    expect(maxX).toBeGreaterThan(836); // 기존 translate 누락 시 도달 불가했던 우측 영역(gw..gx+gw) 커버 확인
    expect(maxY).toBeGreaterThan(1100); // 기존 translate 누락 시 도달 불가했던 하단 영역(gh..gy+gh) 커버 확인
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
