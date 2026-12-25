// 심사 방어(/privacy·/delete)·테스터 전환(/recruit)·접근성(랜드마크·48px+ 터치·대비·200% rem·포커스 링) 회귀 테스트.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { build, check, deleteScript, readFirebaseJson, ROOT, visibleText } from '../scripts/build.mjs';
import { markdownToHtml } from '../scripts/markdown.mjs';

const FP = Array.from({ length: 32 }, (_, i) => (i * 7 + 16).toString(16).toUpperCase().padStart(2, '0')).join(':');
const API = 'https://mong-api-abc123-du.a.run.app';
const FULL_ENV = {
  APPLE_TEAM_ID: 'A1B2C3D4E5',
  ANDROID_CERT_SHA256: FP,
  APP_STORE_ID: '6739012345',
  API_ORIGIN: API,
  PRIVACY_OFFICER: '시험상호',
  POLICY_EFFECTIVE_DATE: '2026-12-22',
};
const PAGES_ENV = {
  SITE_SCOPE: 'pages',
  PRIVACY_OFFICER: '시험상호',
  POLICY_EFFECTIVE_DATE: '2026-12-22',
};

const dirs = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'web-a11y-'));
  dirs.push(d);
  return join(d, 'out');
};
afterAll(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const make = (env) => {
  const o = tmp();
  build({ env, outDir: o });
  return { o, read: (p) => readFileSync(join(o, p), 'utf8') };
};
const full = make(FULL_ENV);
const pages = make(PAGES_ENV);

const lum = (hex) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
const cssVar = (css, name) => new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)?.[1];
const styleOf = (html) => /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '';

/** visible heading levels in HTML (excluding inactive lang section on /delete when langFilter is set) */
function headingLevels(html, activeLang = null) {
  let src = html;
  if (activeLang) {
    const other = activeLang === 'ko' ? 'en' : 'ko';
    src = src.replace(new RegExp(`<section\\s+lang="${other}">[\\s\\S]*?<\\/section>`, 'g'), '');
  }
  return [...src.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
}

describe('접근성 랜드마크 · 스킵 링크 · 제목 계층 · 48px+ 터치 · WCAG 대비', () => {
  const ALL_GENERATED = [
    'index.html',
    'en/index.html',
    'recruit/index.html',
    'en/recruit/index.html',
    'privacy/index.html',
    'en/privacy/index.html',
    'facts/index.html',
    'en/facts/index.html',
    'press/index.html',
    'en/press/index.html',
    'try/index.html',
    'en/try/index.html',
  ];

  it('모든 생성 페이지 + /delete에 header·nav·main#main·footer 랜드마크와 스킵 링크(#main)가 있고 제목 건너뜀(h1→h3)이 없다', () => {
    for (const file of ALL_GENERATED) {
      const h = full.read(file);
      expect(h, file).toContain('<a class="skip" href="#main">');
      expect(h, file).toContain('<header>');
      expect(h, file).toMatch(/<nav aria-label="[^"]+">/);
      expect(h, file).toContain('<main id="main">');
      expect(h, file).toContain('<footer>');
      const levels = headingLevels(h);
      expect(levels.filter((l) => l === 1), `${file}: h1 count`).toHaveLength(1);
      for (let i = 1; i < levels.length; i++) {
        expect(levels[i] - levels[i - 1], `${file}: heading jump ${levels[i - 1]}->${levels[i]}`).toBeLessThanOrEqual(1);
      }
    }

    const del = full.read('delete/index.html');
    expect(del).toContain('<a class="skip" href="#main">');
    expect(del).toContain('<header>');
    expect(del).toContain('<nav aria-label="사이트" lang="ko">');
    expect(del).toContain('<nav aria-label="Site" lang="en">');
    expect(del).toContain('<main id="main">');
    expect(del).toContain('<footer>');
    for (const lang of ['ko', 'en']) {
      const levels = headingLevels(del, lang);
      expect(levels.filter((l) => l === 1), `delete(${lang}) h1 count`).toHaveLength(1);
      for (let i = 1; i < levels.length; i++) {
        expect(levels[i] - levels[i - 1], `delete(${lang}) heading jump`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('생성 페이지 CSS: 모든 상호작용 대상(스킵·내비·푸터·버튼·목차·본문 링크·표 링크·캡션 링크)이 48px(3rem)+이고 :focus-visible 링이 있다', () => {
    const css = styleOf(full.read('index.html'));
    const selectors = [
      /\.skip:focus\s*\{[^}]*min-height:\s*3rem/,
      /header \.home\s*\{[^}]*min-height:\s*3rem/,
      /header nav a, footer ul a\s*\{[^}]*min-height:\s*3rem[^}]*min-width:\s*3rem/,
      /\.btn\s*\{[^}]*min-height:\s*3rem/,
      /\.btn-sub\s*\{[^}]*min-height:\s*3rem/,
      /\.links a\s*\{[^}]*min-height:\s*3rem/,
      /main section p a,\s*main > p a\s*\{[^}]*min-height:\s*3rem/,
      /\.toc a\s*\{[^}]*min-height:\s*3rem/,
      /article a\s*\{[^}]*min-height:\s*3rem/,
      /figcaption a\s*\{[^}]*min-height:\s*3rem/,
    ];
    for (const re of selectors) expect(css, String(re)).toMatch(re);
    expect(css).toMatch(/a:focus-visible,\s*\.skip:focus-visible,\s*\.table:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--focus\)/);
    // 긴 URL·이메일 줄바꿈 방어
    expect(css).toMatch(/\.mailtext,dd,td,code\s*\{[^}]*overflow-wrap:\s*anywhere/);
  });

  it('WCAG 2.1 대비: 생성 페이지와 /delete의 본문 텍스트 >= 4.5:1, 포커스 링·입력창 테두리 >= 3.0:1', () => {
    const siteCss = styleOf(full.read('index.html'));
    const paper = cssVar(siteCss, 'paper');
    const paperDeep = cssVar(siteCss, 'paper-deep');
    const card = cssVar(siteCss, 'card');
    const ink = cssVar(siteCss, 'ink');
    const soft = cssVar(siteCss, 'soft');
    const seal = cssVar(siteCss, 'seal');
    const focus = cssVar(siteCss, 'focus');

    expect(contrast(ink, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, paperDeep)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(soft, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(soft, paperDeep)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(soft, card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(seal, card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(seal, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(focus, paper)).toBeGreaterThanOrEqual(3.0);
    expect(contrast(focus, paperDeep)).toBeGreaterThanOrEqual(3.0);
    expect(contrast(focus, card)).toBeGreaterThanOrEqual(3.0);

    const delCss = styleOf(full.read('delete/index.html'));
    const dPaper = cssVar(delCss, 'paper');
    const dInk = cssVar(delCss, 'ink');
    const dSoft = cssVar(delCss, 'soft');
    const dBorder = cssVar(delCss, 'field-border');
    const dFocus = cssVar(delCss, 'focus');

    expect(contrast(dInk, dPaper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dSoft, dPaper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dBorder, '#FFFFFF')).toBeGreaterThanOrEqual(3.0);
    expect(contrast(dBorder, dPaper)).toBeGreaterThanOrEqual(3.0);
    expect(contrast(dFocus, dPaper)).toBeGreaterThanOrEqual(3.0);
  });
});

describe('/privacy · /en/privacy 심사 방어 및 접근성', () => {
  it('한·영 표 랜드마크 aria-label이 각 페이지 언어와 일치한다(ko="표", en="Table")', () => {
    const ko = full.read('privacy/index.html');
    const en = full.read('en/privacy/index.html');
    expect(ko).toContain('<div class="table" role="region" tabindex="0" aria-label="표">');
    expect(ko).not.toContain('aria-label="Table"');
    expect(en).toContain('<div class="table" role="region" tabindex="0" aria-label="Table">');
    expect(en).not.toContain('aria-label="표"');
    expect(markdownToHtml('| a |\n|---|\n| 1 |\n', { tableLabel: 'Table' }).html).toContain('aria-label="Table"');
  });

  it('목차(.toc)가 중복 번호 없이 렌더되고 모든 목차 해시가 실제 절 id를 가리킨다', () => {
    for (const file of ['privacy/index.html', 'en/privacy/index.html']) {
      const h = pages.read(file);
      const css = styleOf(h);
      expect(css).toMatch(/\.toc\s*\{[^}]*list-style:\s*none/);
      const tocIds = [...h.matchAll(/<ol class="toc">([\s\S]*?)<\/ol>/g)]
        .flatMap((m) => [...m[1].matchAll(/href="#([^"]+)"/g)])
        .map((m) => m[1]);
      expect(tocIds.length, file).toBeGreaterThanOrEqual(10);
      for (const id of tocIds) expect(h, `${file}#${id}`).toContain(`id="${id}"`);
    }
  });
});

describe('/delete App Store 5.1.1(v) · Play Data Safety · 200% rem · 한·영 전환', () => {
  it('고정 px 타이포그래피 대신 rem을 써서 200%(32px root) 글자 확대에 반응하고 터치 높이가 48px(3rem)+이다', () => {
    const h = full.read('delete/index.html');
    const css = styleOf(h);
    expect(css).not.toMatch(/font:\s*\d+px|font-size:\s*\d+px/);
    expect(css).toMatch(/body\s*\{[^}]*font:\s*1\.0625rem/);
    expect(css).toMatch(/input\s*\{[^}]*min-height:\s*3rem/);
    expect(css).toMatch(/#go\s*\{[^}]*min-height:\s*3rem/);
    expect(css).toMatch(/\.lang-btn\s*\{[^}]*min-height:\s*3rem/);
    expect(css).toMatch(/main section p a\s*\{[^}]*min-height:\s*3rem/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });

  it('수동 한·영 전환 버튼이 양쪽 내비게이션에 있고 영문 섹션은 /en/privacy, 한국어 섹션은 /privacy로 연결된다', () => {
    const h = full.read('delete/index.html');
    expect(h).toContain('<button type="button" class="lang-btn" data-to="en" lang="en">English</button>');
    expect(h).toContain('<button type="button" class="lang-btn" data-to="ko" lang="ko">한국어</button>');
    expect(h).toContain("querySelectorAll('.lang-btn')");
    const enSec = [...h.matchAll(/<section lang="en">([\s\S]*?)<\/section>/g)].map((m) => m[1]).join('\n');
    const koSec = [...h.matchAll(/<section lang="ko">([\s\S]*?)<\/section>/g)].map((m) => m[1]).join('\n');
    expect(enSec).toContain('href="/en/privacy"');
    expect(koSec).toContain('href="/privacy"');
  });

  it('수동 한·영 전환 버튼 클릭 시 반대편 가시 .lang-btn으로 포커스를 옮겨 키보드 포커스 유실을 막는다', () => {
    const h = full.read('delete/index.html');
    expect(h).toContain('next.focus()');

    const focused = [];
    const makeBtn = (to) => {
      const listeners = {};
      return {
        to,
        getAttribute: (k) => (k === 'data-to' ? to : null),
        addEventListener: (ev, fn) => {
          listeners[ev] = fn;
        },
        focus: () => focused.push(to),
        click() {
          listeners.click?.call(this);
        },
      };
    };
    const btnEn = makeBtn('en');
    const btnKo = makeBtn('ko');
    const doc = {
      documentElement: { lang: 'ko' },
      querySelectorAll: (sel) => (sel === '.lang-btn' ? [btnEn, btnKo] : []),
      querySelector: (sel) => {
        if (sel === '.lang-btn[data-to="ko"]') return btnKo;
        if (sel === '.lang-btn[data-to="en"]') return btnEn;
        return null;
      },
      getElementById: (id) =>
        id === 'del'
          ? { addEventListener: () => {}, elements: { code: { value: '' }, phrase: { value: '' } }, reset: () => {} }
          : { textContent: '', disabled: false },
    };
    vm.runInNewContext(deleteScript(API), { document: doc, navigator: { language: 'ko-KR' } });
    expect(doc.documentElement.lang).toBe('ko');

    btnEn.click();
    expect(doc.documentElement.lang).toBe('en');
    expect(focused).toEqual(['ko']);

    btnKo.click();
    expect(doc.documentElement.lang).toBe('ko');
    expect(focused).toEqual(['ko', 'en']);
  });

  it('checkPages() 변이 검증: /delete·/delete/** HTTP frame-ancestors 누락, _headers 누락, /delete meta CSP frame-ancestors 혼입을 모두 잡는다', () => {
    const o = tmp();
    build({ env: FULL_ENV, outDir: o });
    const app = JSON.parse(readFileSync(join(ROOT, '../mobile/app.json'), 'utf8')).expo;
    const baseV = {
      team: 'A1B2C3D4E5',
      origin: 'https://mongmang.ink',
      apiOrigin: API,
      iosBundle: app.ios.bundleIdentifier,
      androidPackage: app.android.package,
      firebaseJson: readFirebaseJson(join(ROOT, 'firebase.json')),
      scope: 'full',
      mode: 'prelaunch',
    };
    expect(() => check(o, baseV)).not.toThrow();

    for (const src of ['/delete', '/delete/**']) {
      const fb = structuredClone(baseV.firebaseJson);
      fb.hosting.headers = fb.hosting.headers.map((h) =>
        h.source === src ? { ...h, headers: h.headers.filter((x) => x.key !== 'Content-Security-Policy') } : h,
      );
      expect(() => check(o, { ...baseV, firebaseJson: fb }), src).toThrow(new RegExp(`firebase\\.json: ${src.replace(/\*/g, '\\*')}에 frame-ancestors`));
    }

    const delPath = join(o, 'delete/index.html');
    const origDel = readFileSync(delPath, 'utf8');
    try {
      writeFileSync(delPath, origDel.replace("form-action 'none'", "form-action 'none'; frame-ancestors 'none'"));
      expect(() => check(o, baseV)).toThrow(/meta CSP에 frame-ancestors 금지/);
    } finally {
      writeFileSync(delPath, origDel);
    }

    const po = tmp();
    build({ env: PAGES_ENV, outDir: po });
    const hPath = join(po, '_headers');
    const origH = readFileSync(hPath, 'utf8');
    const pv = { origin: 'https://mongmang.ink', scope: 'pages', mode: 'prelaunch' };
    try {
      writeFileSync(hPath, origH.replace(/Content-Security-Policy: frame-ancestors 'none'\n/, ''));
      expect(() => check(po, pv)).toThrow(/_headers: frame-ancestors 'none' 헤더가 없다/);
    } finally {
      writeFileSync(hPath, origH);
    }
  });

  it('CSP meta에 frame-ancestors가 없어 콘솔 오류를 내지 않고, firebase.json HTTP 헤더가 /delete·/delete/**에 frame-ancestors none을 건다', () => {
    const h = full.read('delete/index.html');
    const cspMeta = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(h)?.[1] ?? '';
    expect(cspMeta).not.toContain('frame-ancestors');
    expect(h).toContain('<link rel="canonical" href="https://mongmang.ink/delete">');
    expect(h).toContain('<meta name="robots" content="index, follow">');
    expect(h).toContain('<link rel="icon" href="/favicon.ico" sizes="48x48">');
    const fb = readFirebaseJson(join(ROOT, 'firebase.json')).hosting;
    for (const src of ['/delete', '/delete/**']) {
      const hs = fb.headers.find((x) => x.source === src)?.headers ?? [];
      expect(hs, src).toContainEqual({ key: 'Content-Security-Policy', value: "frame-ancestors 'none'" });
      expect(hs, src).toContainEqual({ key: 'X-Frame-Options', value: 'DENY' });
    }
  });
});

describe('/recruit · /en/recruit 테스터 전환 및 Android + iOS TestFlight 안내 정합성', () => {
  it('Android Play 비공개 테스트 + iOS TestFlight 준비 중 안내가 /privacy와 충돌하지 않고 모바일 1화면 컴팩트 히어로(.recruit-hero)를 쓴다', () => {
    for (const [file, wantIos] of [
      ['recruit/index.html', 'iOS TestFlight 테스트는 준비 중이라 아직 열지 않았어요'],
      ['en/recruit/index.html', 'iOS TestFlight testing is in preparation and has not opened yet'],
    ]) {
      const h = pages.read(file);
      const t = visibleText(h).replace(/\s+/g, ' ');
      expect(h, file).toContain('class="hero recruit-hero"');
      expect(t, file).toContain(wantIos);
      // 사전 노출 0 · 금지어(죄책감 유발/치유 과장) 0 · 지어낸 TestFlight 링크 0
      expect(h, file).not.toMatch(/testflight\.apple\.com/);
      expect(t, file).not.toMatch(/\b(ko|en)\.0001\b/);
      expect(t, file).not.toMatch(/힐링|치유|치료|명상|therapy|mental health/i);
    }
  });
});
