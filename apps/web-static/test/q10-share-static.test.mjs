// 출시 관문 Q10(서버 없이 보이는 몫, R5b): 정적 공개 페이지의 공유 미리보기 메타·첫 페인트 예산 대리 지표·앱 링크 정적 파일.
// 실제 미리보기 표시(카카오톡·X·iMessage)와 인앱 브라우저 3종 첫 페인트 1초 실측, 유니버설·앱 링크가 열리는 것은 사람·기기 몫이다.
// 이 시험은 그 실측을 대신하지 않는다 — 실측이 깨질 만한 구조(막는 스크립트·웹폰트·크기 없는 그림·무거운 첫 HTML·빠진 앱 링크 파일)만 미리 막는다.
// /m/* 본 페이지는 서버(Cloud Run)가 그린다 → apps/server/test/q10-m-first-paint.test.ts.
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { build, readFirebaseJson, ROOT } from '../scripts/build.mjs';
import { IMAGES } from '../scripts/site.mjs';

const FP = Array.from({ length: 32 }, (_, i) => (i * 7 + 16).toString(16).toUpperCase().padStart(2, '0')).join(':');
const ENV = { APPLE_TEAM_ID: 'A1B2C3D4E5', ANDROID_CERT_SHA256: FP, APP_STORE_ID: '6739012345', API_ORIGIN: 'https://mong-api-abc123-du.a.run.app', PRIVACY_OFFICER: '시험상호', POLICY_EFFECTIVE_DATE: '2026-12-14' };
const PAGES = ['index.html', 'en/index.html', 'facts/index.html', 'en/facts/index.html', 'press/index.html', 'en/press/index.html', 'privacy/index.html', 'en/privacy/index.html', 'recruit/index.html', 'en/recruit/index.html', 'try/index.html', 'en/try/index.html'];
/** 첫 HTML 바이트 상한(대리 지표). Wave 9 인터랙티브 연출(히어로 스쿼시/파동·리빌·복사 체크마크/토스트) 포함 홈 30KB, 모집 28KB, 기타 24KB, 처리방침 30KB */
const CAP = { home: 30 * 1024, recruit: 28 * 1024, other: 24 * 1024, privacy: 30 * 1024 };
const capOf = (f) => (/privacy/.test(f) ? CAP.privacy : /^(en\/)?index\.html$/.test(f) ? CAP.home : /^(en\/)?recruit\/index\.html$/.test(f) ? CAP.recruit : CAP.other);

let dir;
let out;
const read = (p) => readFileSync(join(out, p), 'utf8');
const head = (html) => /<head>([\s\S]*?)<\/head>/.exec(html)[1];
const meta = (html, key) => new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`).exec(head(html))?.[1];

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'web-q10-'));
  out = join(dir, 'out');
  build({ env: ENV, outDir: out });
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** JPEG 실제 가로·세로(SOF 마커) */
function jpegSize(file) {
  const b = readFileSync(file);
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) throw new Error('JPEG 마커가 아니다');
    const m = b[i + 1];
    const len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  throw new Error('SOF 없음');
}

describe('Q10 OG·Twitter 카드 메타(정적 페이지 전부)', () => {
  for (const f of PAGES) {
    it(`${f}: og:title·description·url·image(절대 https)·크기·alt, twitter:card`, () => {
      const h = read(f);
      expect(meta(h, 'og:title')).toBeTruthy();
      expect(meta(h, 'og:description')).toBeTruthy();
      expect(meta(h, 'og:url')).toMatch(/^https:\/\//);
      expect(meta(h, 'og:image')).toMatch(/^https:\/\/[^/]+\/img\/.+\.jpg$/);
      expect(meta(h, 'og:image:width')).toMatch(/^\d+$/);
      expect(meta(h, 'og:image:height')).toMatch(/^\d+$/);
      expect(meta(h, 'og:image:alt')).toBeTruthy();
      expect(meta(h, 'twitter:card')).toBe('summary_large_image');
      expect(meta(h, 'twitter:image')).toBe(meta(h, 'og:image'));
    });
  }
  it('og:image가 가리키는 파일이 빌드 결과에 있고, 선언한 가로·세로가 실제 JPEG와 같다', () => {
    for (const f of PAGES) {
      const h = read(f);
      const rel = new URL(meta(h, 'og:image')).pathname;
      expect(existsSync(join(out, rel)), rel).toBe(true);
      const { w, h: hh } = jpegSize(join(out, rel));
      expect(Number(meta(h, 'og:image:width')), `${f} 가로`).toBe(w);
      expect(Number(meta(h, 'og:image:height')), `${f} 세로`).toBe(hh);
    }
    expect(IMAGES.face.w).toBe(jpegSize(join(ROOT, 'src/img/face.jpg')).w);
  });
  it('미리보기 그림은 가볍다(메신저 크롤러 제한 대비 300KB 이하)', () => {
    for (const f of PAGES) expect(statSync(join(out, new URL(meta(read(f), 'og:image')).pathname)).size).toBeLessThan(300 * 1024);
  });
});

describe('Q10 첫 페인트 예산 대리 지표(실측 아님)', () => {
  for (const f of PAGES) {
    it(`${f}: 첫 HTML ${Math.round(capOf(f) / 1024)}KB 이하`, () => {
      expect(statSync(join(out, f)).size).toBeLessThan(capOf(f));
    });
  }
  it('렌더를 막는 외부 자원 0: 외부 script·stylesheet link 없음, 자체 defer script는 첫 화면(hero)과 모집 페이지(recruit-utm)뿐', () => {
    for (const f of PAGES) {
      const h = read(f);
      expect(h, f).not.toMatch(/<link[^>]*rel=["']stylesheet["']/i);
      expect(h, f).not.toMatch(/@import/);
      for (const [, attrs, body] of h.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
        if (/type="application\/ld\+json"/.test(attrs)) continue;
        if (/^(en\/)?recruit\/index\.html$/.test(f)) {
          expect(attrs, f).toMatch(/\ssrc="(?:\/js\/recruit-utm\.js|\/js\/recruit-inapp\.js|\/js\/hero-staging\.js)"/);
        } else if (/^(en\/)?try\/index\.html$/.test(f)) {
          expect(attrs, f).toMatch(/\ssrc="\/js\/try-preview\.js"/);
        } else {
          expect(f).toMatch(/^(en\/)?index\.html$/);
          expect(attrs, f).toMatch(/\ssrc="(?:\/js\/hero\.[0-9a-f]{10}\.js|\/js\/recruit-utm\.js|\/js\/hero-staging\.js)"/);
        }
        expect(attrs, f).toMatch(/\bdefer\b/);
        expect(body.trim(), f).toBe('');
      }
    }
  });
  it('웹폰트 막음 0: @font-face·폰트 파일 요청이 없고(시스템 글꼴 목록), 있다면 font-display: swap', () => {
    for (const f of PAGES) {
      const h = read(f);
      expect(h, f).not.toMatch(/fonts\.(googleapis|gstatic)|\.woff2?|\.ttf|\.otf/i);
      for (const [face] of h.matchAll(/@font-face\s*{[^}]*}/g)) expect(face, f).toMatch(/font-display:\s*swap/);
    }
  });
  it('모든 <img>에 width·height가 있다(레이아웃 이동 0), 첫 화면 그림 말고는 lazy', () => {
    for (const f of PAGES) {
      for (const [tag] of read(f).matchAll(/<img\b[^>]*>/g)) {
        expect(tag, f).toMatch(/\swidth="\d+"/);
        expect(tag, f).toMatch(/\sheight="\d+"/);
      }
    }
    // 홈 첫 그림(face)은 즉시 로드, 첫 이레 그림은 lazy
    const home = read('index.html');
    expect(/<img[^>]*face\.jpg[^>]*>/.exec(home)[0]).not.toMatch(/loading="lazy"/);
  });
  it('외부 출처 요청 0: 첫 HTML이 부르는 src·href는 같은 출처뿐(JSON-LD·링크 텍스트 제외한 자원 속성)', () => {
    for (const f of PAGES) {
      for (const [, tag] of read(f).matchAll(/<(?:img|script|iframe|video|audio|source)\b[^>]*\s(?:src|srcset)="([^"]+)"/g)) expect(tag, f).toMatch(/^\//);
    }
  });
});

describe('Q10 앱 링크 정적 파일(빌드 결과)', () => {
  it('AASA·assetlinks.json이 .well-known에 있고 JSON으로 읽힌다(확장자 없는 AASA 포함)', () => {
    for (const p of ['.well-known/apple-app-site-association', '.well-known/assetlinks.json']) {
      expect(existsSync(join(out, p)), p).toBe(true);
      expect(() => JSON.parse(read(p)), p).not.toThrow();
    }
  });
  it('AASA는 경로 /m/* 하나만 앱으로 연다(랜딩·처리방침은 웹), appID = 팀.번들', () => {
    const d = JSON.parse(read('.well-known/apple-app-site-association')).applinks.details;
    expect(d).toHaveLength(1);
    expect(d[0].appIDs).toEqual([`${ENV.APPLE_TEAM_ID}.com.piousangel.mongmange`]);
    expect(d[0].components.map((c) => c['/'])).toEqual(['/m/*']);
  });
  it('assetlinks는 앱 패키지·지문을 싣는다', () => {
    const a = JSON.parse(read('.well-known/assetlinks.json'));
    expect(a[0].relation).toContain('delegate_permission/common.handle_all_urls');
    expect(a[0].target).toMatchObject({ namespace: 'android_app', package_name: 'com.piousangel.mongmange', sha256_cert_fingerprints: [FP] });
  });
  it('앱 쪽 선언과 맞다: iOS associatedDomains applinks:mongmang.ink, Android https mongmang.ink pathPrefix /m/ autoVerify', () => {
    const app = JSON.parse(readFileSync(join(ROOT, '../mobile/app.json'), 'utf8')).expo;
    expect(app.ios.associatedDomains).toContain('applinks:mongmang.ink');
    const f = app.android.intentFilters.find((x) => x.data?.some((d) => d.host === 'mongmang.ink'));
    expect(f.autoVerify).toBe(true);
    expect(f.data).toContainEqual(expect.objectContaining({ scheme: 'https', host: 'mongmang.ink', pathPrefix: '/m/' }));
  });
  it('호스팅 설정: 두 파일은 application/json, /m/*는 Cloud Run으로 rewrite되고 ignore가 .well-known을 빼지 않는다', () => {
    const fb = readFirebaseJson(join(ROOT, 'firebase.json')).hosting;
    for (const src of ['/.well-known/apple-app-site-association', '/.well-known/assetlinks.json']) {
      const h = fb.headers.find((x) => x.source === src);
      expect(h.headers).toContainEqual({ key: 'Content-Type', value: 'application/json' });
    }
    expect(fb.rewrites.find((r) => r.source === '/m/**')?.run?.serviceId).toBe('mong-api');
    expect((fb.ignore ?? []).join(' ')).not.toMatch(/\.well-known|\*\*\/\.\*/);
  });
});
