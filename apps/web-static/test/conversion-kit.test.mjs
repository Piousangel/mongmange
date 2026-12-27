// 전환 키트(OG 1200x630 · 홈 iOS 출시 알림 1줄 분기 · /recruit 1/2단계 버튼 번호화 · 무쿠키 /js/recruit-utm.js 화이트리스트 · CSP 준수) 검증.
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { build, IMAGE_BYTES_BUDGET, visibleText } from '../scripts/build.mjs';
import { RECRUIT_FORM_URL, RECRUIT_GROUP_URL } from '../scripts/recruit.mjs';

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
  const d = mkdtempSync(join(tmpdir(), 'web-conv-'));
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

function jpegSize(file) {
  const b = readFileSync(file);
  let i = 2;
  while (i < b.length) {
    const m = b[i + 1];
    const len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
      return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error('JPEG SOF not found');
}

function runUtmScript(scriptCode, search, initialHrefs) {
  const anchors = initialHrefs.map((href) => {
    let cur = href;
    return {
      getAttribute: (k) => (k === 'href' ? cur : null),
      setAttribute: (k, v) => {
        if (k === 'href') cur = v;
      },
      get href() {
        return cur;
      },
    };
  });
  const ctx = {
    URL,
    URLSearchParams,
    location: { search },
    window: { location: { search } },
    document: { querySelectorAll: (sel) => (sel === 'a[href]' ? anchors : []) },
  };
  vm.runInNewContext(scriptCode, ctx);
  return anchors.map((a) => a.href);
}

describe('OG 1200x630 규격화(ko · en)', () => {
  it('og-home.ko.jpg · og-home.en.jpg가 실제 1200x630 JPEG(<=160KB)이고 모든 페이지에 선언된다', () => {
    for (const [scope, b] of [['pages', pages], ['full', full]]) {
      for (const lang of ['ko', 'en']) {
        const imgPath = join(b.out, `img/og-home.${lang}.jpg`);
        expect(jpegSize(imgPath), `${scope}:${lang}`).toEqual({ w: 1200, h: 630 });
        expect(statSync(imgPath).size, `${scope}:${lang}`).toBeLessThanOrEqual(IMAGE_BYTES_BUDGET);
      }
      const koHome = b.read('index.html');
      const enHome = b.read('en/index.html');
      expect(koHome).toContain('<meta property="og:image" content="https://mongmang.ink/img/og-home.ko.jpg">');
      expect(koHome).toContain('<meta property="og:image:width" content="1200">');
      expect(koHome).toContain('<meta property="og:image:height" content="630">');
      expect(koHome).toContain('<meta name="twitter:card" content="summary_large_image">');
      expect(enHome).toContain('<meta property="og:image" content="https://mongmang.ink/img/og-home.en.jpg">');
      expect(enHome).toContain('<meta property="og:image:width" content="1200">');
      expect(enHome).toContain('<meta property="og:image:height" content="630">');
    }
  });
});

describe('홈 iOS 알림 1줄 분기 & /recruit 1/2단계 버튼 번호화 & 금지어 0건', () => {
  it('홈(/ · /en) CTA 아래에 1줄 iOS 출시 알림 분기 링크가 존재하고 #steps 앵커로 연결된다', () => {
    expect(pages.read('index.html')).toContain('<p class="ios-alt"><a href="/recruit/#steps">iPhone이신가요? 출시 알림만 받아 두기</a></p>');
    expect(pages.read('en/index.html')).toContain('<p class="ios-alt"><a href="/en/recruit/#steps">On iPhone? Join the launch alert list</a></p>');
    expect(full.read('index.html')).toContain('<p class="ios-alt"><a href="/recruit#steps">iPhone이신가요? 출시 알림만 받아 두기</a></p>');
    expect(full.read('en/index.html')).toContain('<p class="ios-alt"><a href="/en/recruit#steps">On iPhone? Join the launch alert list</a></p>');
  });

  it('/recruit(ko · en) 버튼에 1/2단계 순서가 번호화되고 죄책감·벌칙·스트릭 금지어가 0건이다', () => {
    const ko = pages.read('recruit/index.html');
    const en = pages.read('en/recruit/index.html');
    expect(ko).toContain('1단계: 신청 폼 작성 (30초)');
    expect(ko).toContain('2단계: 구글 그룹 가입 (필수)');
    expect(en).toContain('Step 1: Fill out the form (30s)');
    expect(en).toContain('Step 2: Join the Google Group (required)');

    const koVis = visibleText(ko);
    const enVis = visibleText(en);
    expect(koVis).not.toMatch(/죄책감|벌칙|스트릭|연속\s*기록|불면증\s*치료|우울증\s*치료/);
    expect(enVis).not.toMatch(/\bguilt(?:y)?\b|\bpunish(?:ment)?s?\b|\bstreaks?\b|\bpenalt(?:y|ies)\b/i);
  });
});

describe('무쿠키 /js/recruit-utm.js 화이트리스트 · 인젝션 차단 · CSP 준수', () => {
  it('허용 화이트리스트 utm_source만 Google Form entry.1933707440에 반영한다', () => {
    const code = pages.read('js/recruit-utm.js');
    expect(code).not.toMatch(/document\.cookie|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|\beval\(/);

    for (const src of ['disquiet', 'naver_blog', 'naver_cafe', 'threads', 'instagram', 'youtube', 'tiktok', 'x', 'reddit', 'kakao', 'direct', 'recruit', 'try_preview']) {
      const [formOut, groupOut] = runUtmScript(code, `?utm_source=${src}`, [RECRUIT_FORM_URL, RECRUIT_GROUP_URL]);
      expect(new URL(formOut).searchParams.get('entry.1933707440'), src).toBe(src);
      expect(groupOut, `${src}: non-form unchanged`).toBe(RECRUIT_GROUP_URL);
    }

    // 대소문자 정규화(DISQUIET -> disquiet)
    const [upperOut] = runUtmScript(code, '?utm_source=DISQUIET', [RECRUIT_FORM_URL]);
    expect(new URL(upperOut).searchParams.get('entry.1933707440')).toBe('disquiet');
  });

  it('허용 외 값·XSS 인젝션·비-Google Form URL은 절대 변경하지 않고 기존 recruit를 유지한다', () => {
    const code = pages.read('js/recruit-utm.js');
    const badSources = [
      '',
      '?utm_source=unknown_evil',
      '?utm_source=%3Cscript%3Ealert(1)%3C/script%3E',
      '?utm_source=javascript:alert(1)',
      '?utm_source=disquiet%26foo=bar',
      '?utm_source=../../etc/passwd',
      '?utm_source=disquiet%22%20onclick=%22x',
    ];
    for (const qs of badSources) {
      const [formOut] = runUtmScript(code, qs, [RECRUIT_FORM_URL]);
      expect(formOut, qs).toBe(RECRUIT_FORM_URL);
    }

    // 비-Google Form URL(오픈 리다이렉트·피싱 도메인·javascript: 스킴)은 허용된 utm_source여도 무변경
    const nonFormUrls = [
      'https://evil.example/forms/d/e/123/viewform?entry.1933707440=recruit',
      'https://docs.google.com/spreadsheets/d/123?entry.1933707440=recruit',
      'http://docs.google.com/forms/d/e/123/viewform?entry.1933707440=recruit',
      'javascript:alert(1)',
      RECRUIT_GROUP_URL,
    ];
    const outs = runUtmScript(code, '?utm_source=disquiet', nonFormUrls);
    expect(outs).toEqual(nonFormUrls);
  });

  it('/ · /en · /recruit · /en/recruit에 defer /js/recruit-utm.js가 로드되고 CSP script-src self를 유지한다', () => {
    for (const f of ['index.html', 'en/index.html', 'recruit/index.html', 'en/recruit/index.html']) {
      const h = pages.read(f);
      expect(h, f).toContain('<script src="/js/recruit-utm.js" defer></script>');
      expect(h, f).toContain("script-src 'self'");
    }
  });

  it('홈(/ · /en/) 풀퍼널 UTM 패스스루: 허용 채널만 /try/·/recruit/(해시 #steps 앞 쿼리 삽입)에 전달하고 비허용/XSS/외부/비퍼널 링크는 무시한다', () => {
    const code = pages.read('js/recruit-utm.js');
    const sampleLinks = [
      '/try/',
      '/en/try/',
      '/recruit/',
      '/en/recruit/',
      '/recruit/#steps',
      '/en/recruit/#steps',
      '/try',
      '/recruit#steps',
      '/recruit/?from=home#steps',
      '/',
      '/facts/',
      '/privacy/',
      'https://evil.example/try/',
      '//evil.example/recruit/',
      'javascript:alert(1)',
    ];

    const out = runUtmScript(code, '?utm_source=Instagram', sampleLinks);
    expect(out).toEqual([
      '/try/?utm_source=instagram',
      '/en/try/?utm_source=instagram',
      '/recruit/?utm_source=instagram',
      '/en/recruit/?utm_source=instagram',
      '/recruit/?utm_source=instagram#steps',
      '/en/recruit/?utm_source=instagram#steps',
      '/try?utm_source=instagram',
      '/recruit?utm_source=instagram#steps',
      '/recruit/?from=home&utm_source=instagram#steps',
      '/',
      '/facts/',
      '/privacy/',
      'https://evil.example/try/',
      '//evil.example/recruit/',
      'javascript:alert(1)',
    ]);

    for (const badQs of [
      '',
      '?utm_source=unknown_evil',
      '?utm_source=%3Cscript%3Ealert(1)%3C/script%3E',
      '?utm_source=javascript:alert(1)',
      '?utm_source=insta-gram',
    ]) {
      expect(runUtmScript(code, badQs, sampleLinks), badQs).toEqual(sampleLinks);
    }
  });

  it('Cloudflare _headers에서 /js/recruit-utm.js는 /js/* 뒤에 위치하며 immutable을 해제하고 max-age=3600을 적용한다', () => {
    const cf = pages.read('_headers');
    const jsAllIdx = cf.indexOf('/js/*\n');
    const utmIdx = cf.indexOf('/js/recruit-utm.js\n');
    expect(jsAllIdx).toBeGreaterThan(-1);
    expect(utmIdx).toBeGreaterThan(jsAllIdx);
    expect(cf).toContain('/js/recruit-utm.js\n  ! Cache-Control\n  Cache-Control: public, max-age=3600');
  });
});
