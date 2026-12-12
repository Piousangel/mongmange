// 페이지만 모드(SITE_SCOPE=pages, R15): 앱 링크·서버 값이 없어도 출시 전 페이지만 빌드한다(Play 비공개 테스트 방침 URL용, Cloudflare Pages 직접 업로드).
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { build, BuildError } from '../scripts/build.mjs';

const PAGES_ENV = { SITE_SCOPE: 'pages', PRIVACY_OFFICER: '시험상호' };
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
    expect(readdirSync(o).sort()).toEqual(['en', 'facts', 'img', 'index.html', 'llms.txt', 'press', 'privacy', 'robots.txt', 'sitemap.xml']);
  });
  it('/privacy(ko·en)가 있다', () => {
    const { read } = run();
    expect(read('privacy/index.html')).toMatch(/테스트 빌드/);
    expect(read('en/privacy/index.html')).toMatch(/Test Build/);
  });
  it('sitemap·llms.txt·본문 링크에 /delete가 없다', () => {
    const { o, read } = run();
    expect(read('sitemap.xml')).not.toMatch(/\/delete/);
    expect(read('sitemap.xml')).toMatch(/\/privacy<\/loc>/);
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
