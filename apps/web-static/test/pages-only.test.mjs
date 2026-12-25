// 페이지만 모드(SITE_SCOPE=pages, R15): 앱 링크·서버 값이 없어도 출시 전 페이지만 빌드한다(Play 비공개 테스트 방침 URL용, Cloudflare Pages 직접 업로드).
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { build, BuildError } from '../scripts/build.mjs';

const PAGES_ENV = { SITE_SCOPE: 'pages', PRIVACY_OFFICER: '시험상호', POLICY_EFFECTIVE_DATE: '2026-12-14' };
const dirs = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'web-static-pages-'));
  dirs.push(d);
  return join(d, 'out');
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const fails = (env) => {
  const outDir = tmp();
  try {
    build({ env, outDir });
  } catch (e) {
    expect(e).toBeInstanceOf(BuildError);
    expect(existsSync(outDir)).toBe(false);
    return e.problems.join('\n');
  }
  throw new Error('빌드가 통과했다');
};

describe('페이지만 모드', () => {
  const run = (env = PAGES_ENV) => {
    const o = tmp();
    const r = build({ env, outDir: o });
    return { o, r, read: (p) => readFileSync(join(o, p), 'utf8') };
  };

  it('APPLE_TEAM_ID·ANDROID_CERT_SHA256·APP_STORE_ID·API_ORIGIN 없이 통과한다', () => {
    const { r } = run();
    expect(r.warnings.join('\n')).toMatch(/페이지만 모드/); // 로그에 드러난다
  });
  it('AASA·assetlinks·/m·/delete·웹 뷰어·원격 문서가 산출물에 없다', () => {
    const { o, r } = run();
    for (const rel of ['.well-known', 'delete', 'm', 'w', 'config', 'content']) expect(existsSync(join(o, rel)), rel).toBe(false);
    expect(r.files.filter((f) => /well-known|^delete\/|^m\/|^w\//.test(f))).toEqual([]);
    expect(readdirSync(o).sort()).toEqual(['404.html', '_headers', 'apple-touch-icon.png', 'en', 'facts', 'favicon.ico', 'icon.png', 'img', 'index.html', 'js', 'llms.txt', 'press', 'privacy', 'recruit', 'robots.txt', 'sitemap.xml', 'try']);
  });
  it('/privacy(ko·en)가 있다', () => {
    const { read } = run();
    expect(read('privacy/index.html')).toMatch(/테스트 빌드/);
    expect(read('en/privacy/index.html')).toMatch(/Test Build/);
  });
  it('sitemap·llms.txt·본문 링크에 /delete가 없다', () => {
    const { o, read } = run();
    expect(read('sitemap.xml')).not.toMatch(/\/delete/);
    expect(read('sitemap.xml')).toMatch(/\/privacy\/<\/loc>/); // 끝 슬래시 꼴(Cloudflare Pages 폴더 주소)
    expect(read('llms.txt')).not.toMatch(/\/delete/);
    for (const f of ['index.html', 'en/index.html', 'facts/index.html', 'privacy/index.html']) expect(read(f), f).not.toMatch(/href="\/delete"/);
    expect(existsSync(join(o, 'robots.txt'))).toBe(true);
  });
  it('SITE_MODE=launch와 함께면 실패한다', () => {
    expect(fails({ ...PAGES_ENV, SITE_MODE: 'launch' })).toMatch(/SITE_SCOPE=pages.*launch|launch.*SITE_SCOPE=pages/);
  });
  it('PRIVACY_OFFICER가 없으면 여전히 실패한다(W7)', () => {
    expect(fails({ SITE_SCOPE: 'pages' })).toMatch(/PRIVACY_OFFICER/);
  });
  it('모르는 SITE_SCOPE 값은 실패한다', () => {
    expect(fails({ ...PAGES_ENV, SITE_SCOPE: 'page' })).toMatch(/SITE_SCOPE/);
  });
  it('기본 모드(SITE_SCOPE 없음)는 네 값이 없으면 지금처럼 실패한다', () => {
    const msg = fails({ PRIVACY_OFFICER: '시험상호' });
    for (const k of ['APPLE_TEAM_ID', 'ANDROID_CERT_SHA256', 'APP_STORE_ID', 'API_ORIGIN']) expect(msg).toMatch(new RegExp(`${k}[이가] 비어`));
  });
});

describe('페이지만 모드 PM 보강(12-12): 시행일 주입·Cloudflare _headers', () => {
  const run = (env = PAGES_ENV) => {
    const o = tmp();
    const r = build({ env, outDir: o });
    return { o, r, read: (p) => readFileSync(join(o, p), 'utf8') };
  };
  it('POLICY_EFFECTIVE_DATE가 테스터판 시행일 칸을 채운다(ko·en 날짜 표기)', () => {
    const { read } = run();
    expect(read('privacy/index.html')).toMatch(/시행일: 2026년 12월 14일/);
    expect(read('en/privacy/index.html')).toMatch(/Effective date: December 14, 2026/);
    expect(read('privacy/index.html')).not.toMatch(/12월 19일/);
  });
  it('시행일 값이 없으면 칸이 남아 빌드가 멈춘다(게시일을 정하기 전에는 배포 불가)', () => {
    const { POLICY_EFFECTIVE_DATE: _d, ...env } = PAGES_ENV;
    expect(fails(env)).toMatch(/privacy/);
  });
  it('시행일 형식이 틀리면 실패한다', () => {
    expect(fails({ ...PAGES_ENV, POLICY_EFFECTIVE_DATE: '2026-13-01' })).toMatch(/POLICY_EFFECTIVE_DATE/);
    expect(fails({ ...PAGES_ENV, POLICY_EFFECTIVE_DATE: '12/14/2026' })).toMatch(/POLICY_EFFECTIVE_DATE/);
  });
  it('_headers: firebase.json과 같은 보안 헤더(nosniff·no-referrer·frame-ancestors none·DENY)를 모든 경로에', () => {
    const { read } = run();
    const h = read('_headers');
    expect(h).toMatch(/^\/\*\n/m);
    for (const line of ['X-Content-Type-Options: nosniff', 'Referrer-Policy: no-referrer', "Content-Security-Policy: frame-ancestors 'none'", 'X-Frame-Options: DENY']) expect(h).toContain(`  ${line}`);
    expect(h).toContain('/img/*\n  Cache-Control: public, max-age=3600');
    expect(h).not.toMatch(/well-known|delete|\/m\//);
  });
  it('Cloudflare 이메일 가림 끄기: 모든 생성 페이지 본문을 <!--email_off-->로 감싸 메일 주소가 [email protected]·외부 스크립트로 바뀌지 않게 (PM 12-13 실서버에서 발견)', () => {
    const { read } = run();
    for (const f of ['index.html', 'en/index.html', 'facts/index.html', 'en/facts/index.html', 'press/index.html', 'en/press/index.html', 'privacy/index.html', 'en/privacy/index.html', 'recruit/index.html', 'en/recruit/index.html', 'try/index.html', 'en/try/index.html', '404.html']) {
      const h = read(f);
      const a = h.indexOf('<body>\n<!--email_off-->');
      const b = h.indexOf('<!--/email_off-->\n</body>');
      expect(a, f).toBeGreaterThan(-1);
      expect(b, f).toBeGreaterThan(a);
      // JSON-LD(<head>의 script)는 Cloudflare가 건드리지 않는다(12-13 실서버 확인) — 본문 쪽 메일만 감싼다
      const head = h.slice(0, h.indexOf('</head>'));
      const inHeadOutsideLd = head.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '').includes('hello@mongmang.ink');
      expect(inHeadOutsideLd, `${f}: head(JSON-LD 밖)에 메일`).toBe(false);
      for (const m of h.matchAll(/hello@mongmang\.ink/g)) if (m.index > head.length) expect(m.index > a && m.index < b, `${f} @${m.index}`).toBe(true);
    }
  });
  it('404.html: Cloudflare Pages가 없는 주소(/delete·/m/…·assetlinks)에 첫 화면을 200으로 주지 않게 — 한·영 안내, 검색 제외, 스크립트 0 (PM 12-13)', () => {
    const { read } = run();
    const h = read('404.html');
    expect(h).toContain('<meta name="robots" content="noindex">');
    expect(h).toContain('페이지를 찾을 수 없어요');
    expect(h).toContain('Page not found');
    expect(h).toMatch(/href="\/"/);
    expect(h).toMatch(/href="\/en\/"/);
    expect(h).not.toMatch(/<script(?! type="application\/ld\+json")/);
    expect(h).not.toContain('sitemap');
    expect(read('sitemap.xml')).not.toContain('404');
  });
});
