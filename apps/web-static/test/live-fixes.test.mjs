// 라이브 결함 1차(12-16 회의 사이트 개편 1번, report 3절): favicon·끝 슬래시 한 꼴·OG 크기·offers·시기 약속·description 중복·
// 내비 터치 높이·입력 방법 사실·'한 마디' 표현·CSP(script-src 'self') — 두 범위(full = Firebase, pages = Cloudflare Pages)를 같이 본다.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { build, check, readFirebaseJson, ROOT, visibleText } from '../scripts/build.mjs';
import { IMAGES, pagesOf, urlOf } from '../scripts/site.mjs';
import { filledDocs } from './helpers.mjs';

const ORIGIN = 'https://mongmang.ink';
const FP = Array.from({ length: 32 }, (_, i) => (i * 7 + 16).toString(16).toUpperCase().padStart(2, '0')).join(':');
const API = 'https://mong-api-abc123-du.a.run.app';
const FULL_ENV = { APPLE_TEAM_ID: 'A1B2C3D4E5', ANDROID_CERT_SHA256: FP, APP_STORE_ID: '6739012345', API_ORIGIN: API, POLICY_EFFECTIVE_DATE: '2026-12-14' };
const PAGES_ENV = { SITE_SCOPE: 'pages', PRIVACY_OFFICER: '시험상호', POLICY_EFFECTIVE_DATE: '2026-12-14' };

const dirs = [];
afterAll(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'web-live-fixes-'));
  dirs.push(d);
  return d;
};
const text = (html) => visibleText(html).replace(/\s+/g, ' ');

function make(scope) {
  const o = join(tmp(), 'out');
  const env = scope === 'pages' ? PAGES_ENV : FULL_ENV;
  build({ env, outDir: o, docsDir: filledDocs(tmp()) });
  const pages = pagesOf(scope).filter((p) => !p.handwritten);
  const read = (p) => readFileSync(join(o, p), 'utf8');
  const v = { origin: ORIGIN, scope, mode: 'prelaunch', ...(scope === 'full' && { team: 'A1B2C3D4E5', apiOrigin: API, firebaseJson: readFirebaseJson(join(ROOT, 'firebase.json')) }) };
  return { o, pages, read, v };
}
const built = { full: null, pages: null };
const get = (scope) => (built[scope] ??= make(scope));
const ld = (html) => JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);

describe.each(['full', 'pages'])('라이브 결함 1차 — %s 범위', (scope) => {
  it('favicon: 링크·theme-color가 모든 생성 페이지에 있고 파일이 실제로 있다(404 아님)', () => {
    const { o, pages, read } = get(scope);
    for (const f of ['favicon.ico', 'apple-touch-icon.png', 'icon.png']) expect(existsSync(join(o, f)), f).toBe(true);
    const ico = readFileSync(join(o, 'favicon.ico'));
    expect([...ico.subarray(0, 4)]).toEqual([0, 0, 1, 0]); // ICO 머리
    expect([...readFileSync(join(o, 'icon.png')).subarray(1, 4)]).toEqual([0x50, 0x4e, 0x47]);
    for (const pg of pages) {
      const h = read(pg.file);
      expect(h, pg.file).toContain('<link rel="icon" href="/favicon.ico" sizes="48x48">');
      expect(h, pg.file).toContain('<link rel="icon" href="/icon.png" type="image/png" sizes="48x48">');
      expect(h, pg.file).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png">');
      expect(h, pg.file).toMatch(/<meta name="theme-color" content="#FBF4EA">/);
    }
  });

  it('OG: 크기·형식 태그와 twitter:image(+alt)가 있고 크기는 실제 1200×630 그림과 같다', () => {
    const { pages, read } = get(scope);
    for (const pg of pages) {
      const h = read(pg.file);
      const { w, h: ht } = IMAGES.og;
      expect(h, pg.file).toContain(`<meta property="og:image:width" content="${w}">`);
      expect(h, pg.file).toContain(`<meta property="og:image:height" content="${ht}">`);
      expect(h, pg.file).toContain('<meta property="og:image:type" content="image/jpeg">');
      expect(h, pg.file).toContain(`<meta name="twitter:image" content="${ORIGIN}/img/og-home.${pg.lang}.jpg">`);
      expect(h, pg.file).toMatch(/<meta name="twitter:image:alt" content="[^"]+">/);
    }
  });

  it('JSON-LD에 offers가 없다(web-press.md: 가격 구조화 데이터를 넣지 않는다)', () => {
    const { pages, read } = get(scope);
    for (const pg of pages.filter((p) => !p.notFound && !p.path.endsWith('/privacy'))) {
      const h = read(pg.file);
      expect(h, pg.file).not.toContain('"offers"');
      expect(JSON.stringify(ld(h))).not.toMatch(/Offer|priceCurrency/);
    }
  });

  it('시기 약속이 없다: 겨울·winter·계절 문구가 한·영 생성 페이지(처리방침 제외)에 없다', () => {
    const { pages, read } = get(scope);
    for (const pg of pages.filter((p) => !p.path.endsWith('/privacy'))) {
      const t = text(read(pg.file));
      expect(t, pg.file).not.toMatch(/겨울|봄에|여름|가을에|in winter|this winter|next winter/i);
    }
  });

  it('description이 페이지마다 다르고(한·영) 영어는 160자 이하', () => {
    const { pages, read } = get(scope);
    const seen = new Map();
    for (const pg of pages.filter((p) => !p.notFound)) {
      const d = /<meta name="description" content="([^"]*)">/.exec(read(pg.file))[1];
      expect(seen.has(d), `${pg.file}의 description이 ${seen.get(d)}와 같다`).toBe(false);
      seen.set(d, pg.file);
      if (pg.lang === 'en') expect(d.length, pg.file).toBeLessThanOrEqual(160);
    }
  });

  it('내비·푸터 링크의 눌리는 높이가 44px(2.75rem) 이상(48px/3rem)', () => {
    const { pages, read } = get(scope);
    for (const pg of pages) {
      const css = /<style>([\s\S]*?)<\/style>/.exec(read(pg.file))[1];
      const rem = Number(/header nav a, footer ul a \{[^}]*min-height:\s*(\d+(?:\.\d+)?)rem/.exec(css)?.[1] ?? 0);
      expect(rem, pg.file).toBeGreaterThanOrEqual(2.75);
    }
  });

  it('입력 방법 사실: 1.0은 키보드 — 붓·손글씨·가장 긴 획을 약속하지 않고, 표현은 한 마디로 통일(낱말 하나 없음)', () => {
    const { pages, read } = get(scope);
    for (const pg of pages.filter((p) => !p.notFound && !p.path.endsWith('/privacy'))) {
      const t = text(read(pg.file));
      if (pg.lang === 'ko') {
        expect(t, pg.file).not.toMatch(/낱말|붓으로|손가락으로|가장 긴 획|손글씨로 써/);
        expect(t, pg.file).toContain('한 마디');
      } else {
        expect(t, pg.file).not.toMatch(/longest stroke|with the brush|with your finger/i);
      }
    }
    expect(text(get(scope).read('facts/index.html'))).toContain('키보드로');
    expect(text(get(scope).read('en/facts/index.html'))).toContain('keyboard');
  });

  it("CSP: 생성 페이지는 default-src 'none' + script-src 'self'(자체 스크립트만, 외부 자원 0) — 첫 화면 hero·모집 페이지 recruit-utm defer 하나씩만", () => {
    const { pages, read } = get(scope);
    for (const pg of pages) {
      const h = read(pg.file);
      const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(h)[1];
      expect(csp, pg.file).toContain("default-src 'none'");
      expect(csp, pg.file).toMatch(/(^|; )script-src 'self'(;|$)/);
      expect(csp, pg.file).not.toMatch(/https?:|\*|unsafe-eval|script-src[^;]*unsafe-inline/);
      const scripts = [...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
      const ldCount = scripts.filter(([, a]) => /type="application\/ld\+json"/.test(a)).length;
      const heroCount = scripts.filter(([, a, body]) => /^\/js\/hero\.[0-9a-f]{10}\.js$/.test(/\ssrc="([^"]+)"/.exec(a)?.[1] ?? '') && /\bdefer\b/.test(a) && !body.trim()).length;
      const utmCount = scripts.filter(([, a, body]) => /\ssrc="\/js\/recruit-utm\.js"/.test(a) && /\bdefer\b/.test(a) && !body.trim()).length;
      const inappCount = scripts.filter(([, a, body]) => /\ssrc="\/js\/recruit-inapp\.js"/.test(a) && /\bdefer\b/.test(a) && !body.trim()).length;
      const stagingCount = scripts.filter(([, a, body]) => /\ssrc="\/js\/hero-staging\.js"/.test(a) && /\bdefer\b/.test(a) && !body.trim()).length;
      const tryCount = scripts.filter(([, a, body]) => /\ssrc="\/js\/try-preview\.js"/.test(a) && /\bdefer\b/.test(a) && !body.trim()).length;
      if (pg.file === 'index.html' || pg.file === 'en/index.html') {
        expect(heroCount, pg.file).toBe(1);
        expect(utmCount, pg.file).toBe(1);
        expect(inappCount, pg.file).toBe(0);
        expect(stagingCount, pg.file).toBe(1);
        expect(tryCount, pg.file).toBe(0);
        expect(scripts.length, pg.file).toBe(ldCount + 3);
      } else if (pg.file === 'recruit/index.html' || pg.file === 'en/recruit/index.html') {
        expect(heroCount, pg.file).toBe(0);
        expect(utmCount, pg.file).toBe(1);
        expect(inappCount, pg.file).toBe(1);
        expect(stagingCount, pg.file).toBe(1);
        expect(tryCount, pg.file).toBe(0);
        expect(scripts.length, pg.file).toBe(ldCount + 3);
      } else if (pg.file === 'try/index.html' || pg.file === 'en/try/index.html') {
        expect(heroCount, pg.file).toBe(0);
        expect(utmCount, pg.file).toBe(0);
        expect(inappCount, pg.file).toBe(0);
        expect(stagingCount, pg.file).toBe(0);
        expect(tryCount, pg.file).toBe(1);
        expect(scripts.length, pg.file).toBe(ldCount + 1);
      } else {
        expect(heroCount, pg.file).toBe(0);
        expect(utmCount, pg.file).toBe(0);
        expect(inappCount, pg.file).toBe(0);
        expect(stagingCount, pg.file).toBe(0);
        expect(tryCount, pg.file).toBe(0);
        expect(scripts.length, pg.file).toBe(ldCount);
      }
    }
  });

  it('check(): script-src를 풀거나 favicon·OG 크기·offers를 되돌리면 잡는다', () => {
    const b = get(scope);
    const breaks = (rel, from, to) => {
      const p = join(b.o, rel);
      const s = readFileSync(p, 'utf8');
      if (!s.includes(from)) throw new Error(`시험 준비: ${rel}에 ${from}이 없다`);
      writeFileSync(p, s.replace(from, to));
      try {
        check(b.o, b.v);
        return '';
      } catch (e) {
        return e.problems.join('\n');
      } finally {
        writeFileSync(p, s);
      }
    };
    expect(breaks('index.html', "script-src 'self'", "script-src 'unsafe-inline'")).toMatch(/script-src/);
    expect(breaks('index.html', '<link rel="apple-touch-icon" href="/apple-touch-icon.png">', '')).toMatch(/apple-touch-icon/);
    expect(breaks('index.html', `<meta property="og:image:width" content="${IMAGES.og.w}">`, '')).toMatch(/og:image:width/);
    expect(breaks('index.html', '"typicalAgeRange"', '"offers":{"@type":"Offer","price":"0"},"typicalAgeRange"')).toMatch(/offers/);
  });
});

describe('끝 슬래시 한 꼴(pages = Cloudflare Pages: 폴더 주소는 끝 / + 308, full = Firebase trailingSlash false)', () => {
  it('urlOf: pages는 / 말고는 끝에 /, full은 그대로, 404는 건드리지 않는다', () => {
    expect(urlOf('/', 'pages')).toBe('/');
    expect(urlOf('/en', 'pages')).toBe('/en/');
    expect(urlOf('/en/facts', 'pages')).toBe('/en/facts/');
    expect(urlOf('/privacy', 'pages')).toBe('/privacy/');
    expect(urlOf('/en/privacy', 'full')).toBe('/en/privacy');
    expect(urlOf('/404', 'pages')).toBe('/404');
  });

  it('pages: canonical·hreflang·og:url·sitemap·llms.txt·JSON-LD·내부 링크가 모두 끝 슬래시 꼴 하나', () => {
    const { pages, read } = get('pages');
    const html = pages.filter((p) => !p.notFound);
    for (const pg of html) {
      const h = read(pg.file);
      const u = ORIGIN + urlOf(pg.path, 'pages');
      expect(h, pg.file).toContain(`<link rel="canonical" href="${u}">`);
      expect(h, pg.file).toContain(`<meta property="og:url" content="${u}">`);
      for (const [, href] of h.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)">/g)) expect(href, pg.file).toMatch(/\/$/);
      // 사이트 안 페이지 링크(파일·조각 제외)는 308을 거치지 않게 끝 슬래시 꼴
      for (const [, href] of h.matchAll(/\shref="(\/[^"#]*)"/g)) {
        if (/\.[a-z0-9]+$/i.test(href)) continue; // 그림·아이콘 파일
        expect(href, `${pg.file}: ${href}`).toMatch(/\/$/);
      }
      if (pg.index && !pg.path.endsWith('/privacy')) {
        for (const n of ld(h)['@graph']) for (const k of ['url', '@id']) if (typeof n[k] === 'string' && n[k].startsWith(ORIGIN) && !n[k].includes('#org')) expect(n[k].replace(/#.*$/, ''), `${pg.file} ${k}`).toMatch(/\/$/);
      }
    }
    const sm = read('sitemap.xml');
    for (const [, loc] of sm.matchAll(/<loc>([^<]+)<\/loc>/g)) expect(loc).toMatch(/\/$/);
    for (const [, href] of sm.matchAll(/hreflang="[^"]+" href="([^"]+)"/g)) expect(href).toMatch(/\/$/);
    expect(sm).toContain(`<loc>${ORIGIN}/en/facts/</loc>`);
    for (const [, url] of read('llms.txt').matchAll(/\]\((https[^)]+)\)/g)) expect(url).toMatch(/\/$/);
  });

  it('full: Firebase 쪽은 끝 슬래시 없는 꼴 그대로(trailingSlash false)', () => {
    const { pages, read } = get('full');
    for (const pg of pages) {
      expect(read(pg.file), pg.file).toContain(`<link rel="canonical" href="${ORIGIN}${pg.path}">`);
    }
    expect(read('sitemap.xml')).toContain(`<loc>${ORIGIN}/en/facts</loc>`);
  });

  it('check(): pages에서 canonical이 슬래시 없는 꼴로 돌아가면 잡는다', () => {
    const b = get('pages');
    const p = join(b.o, 'facts/index.html');
    const s = readFileSync(p, 'utf8');
    writeFileSync(p, s.replace(`<link rel="canonical" href="${ORIGIN}/facts/">`, `<link rel="canonical" href="${ORIGIN}/facts">`));
    try {
      expect(() => check(b.o, b.v)).toThrow(/canonical/);
    } finally {
      writeFileSync(p, s);
    }
  });
});
