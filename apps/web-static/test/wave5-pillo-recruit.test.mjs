// Wave 5A-2: mongmang.ink & /recruit/ pillo.day급 대수술 회귀 테스트.
// P0-1: Android 인앱 브라우저 Chrome Intent 탈출(호스트 화이트리스트 · Open Redirect/XSS 차단 · iOS/일반 브라우저 미노출 · strict CSP)
// P0-2: recruit-utm.js 뭉실단 5키+ 확장 & Fail-Closed 검증
// P0-3: #mungsil-world KO/EN 대칭 뭉실단 5인 세계관 크로스 링크(/ · /en/ · /recruit/ · /en/recruit/) & 정책 격리
// P1: pillo.day급 차분한 에디토리얼 폴리시(WCAG 2.1 AAA >= 7.0:1 라이트/다크, 390px 단일행 헤더, 48px+ 터치, >=12px 간격, prefers-reduced-motion)
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { build, visibleText } from '../scripts/build.mjs';
import { RECRUIT_FORM_URL, RECRUIT_GROUP_URL } from '../scripts/recruit.mjs';

const PAGES_ENV = { SITE_SCOPE: 'pages', PRIVACY_OFFICER: '시험상호', POLICY_EFFECTIVE_DATE: '2026-12-30' };
const dirs = [];
const makeBuild = (env = PAGES_ENV) => {
  const d = mkdtempSync(join(tmpdir(), 'web-wave5-'));
  dirs.push(d);
  const out = join(d, 'out');
  build({ env, outDir: out });
  return { out, read: (p) => readFileSync(join(out, p), 'utf8') };
};
afterAll(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const pages = makeBuild();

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
const styleOf = (html) => /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '';
const mainOf = (html) => /<main id="main">([\s\S]*?)<\/main>/.exec(html)?.[1] ?? '';
const sectionOf = (html, id) => new RegExp(`<section[^>]*id="${id}"[^>]*>([\\s\\S]*?)</section>`).exec(mainOf(html))?.[1] ?? '';

/** rc1-preflight.mjs 9대 공개 문구 금지 규칙(원본 정규식 동기화) */
const RC1_BANNED_RULES = [
  { label: '느낌표 금지', re: /[!！]/ },
  { label: '이모지 금지', re: /\p{Extended_Pictographic}/u },
  {
    label: '효능·정신건강 표현 금지',
    re: /힐링|치유|(?<![가-힣])위로(?:하|해|했|합|받|되|됨|될|된|가|를|의|와|\s*$|,)|명상|마음\s*건강|스트레스|불안|우울|감정|일기|\bzen\b|\brelax(?:ing|ation)?\b|\btherapy\b|\bmental\s+health\b|\bmood\b|\bjournal(?:ing)?\b/i,
  },
  { label: '아동 대상 표현 금지', re: /아이들|어린이|키즈|친구들아|\bkids\b|\bchildren\b/i },
  { label: '타사 상표·앱 이름 금지', re: /다마고치|\btamagotchi\b|\bfinch\b|\bcalm\b/i },
  { label: 'AI·방치형·v2 문구 금지', re: /인공지능|\bAI\b|방치형|하루\s*한\s*획|이레\s*\(7일\)|one\s+stroke\s+a\s+day|stroke\s+a\s+day/i },
  { label: '과장·단독 무료 약속 금지', re: /최초|유일|1위|최고의|완전\s*무료|어디로도|\bnever\b/i },
  { label: '죄책감·벌칙·스트릭 압박 표현 금지', re: /죄책감|벌칙|스트릭|연속\s*기록|\bguilt(?:y)?\b|\bpenalt(?:y|ies)\b|\bpunish(?:ment|ing|ed)?\b|\bstreaks?\b/i },
  {
    label: '위기 기능 공개 소개 금지',
    re: /이야기\s*나눌\s*곳|곁에\s*와\s*주는\s*말|위기\s*(?:대응|상담|지원|쪽지)|자살|자해|findahelpline|(?<!\d)(?:109|1388|1393|9-?8-?8|1737|1553|112|119|911)(?!\d)|\b(?:suicide|self-?harm|helpline|crisis|hotline|lifeline)\b/i,
  },
];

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
    document: { querySelectorAll: (sel) => (sel === 'a[href]' ? anchors : []) },
  };
  vm.runInNewContext(scriptCode, ctx);
  return anchors.map((a) => a.href);
}

function runInappScript(scriptCode, { userAgent, locationHref = 'https://mongmang.ink/recruit/', initialHrefs = [] }) {
  const box = { hidden: true };
  let btnHref = '#';
  const btn = {
    getAttribute: (k) => (k === 'href' ? btnHref : null),
    setAttribute: (k, v) => {
      if (k === 'href') btnHref = v;
    },
    get href() {
      return btnHref;
    },
  };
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
  const doc = {
    getElementById: (id) => (id === 'recruit-inapp' ? box : id === 'recruit-open-chrome' ? btn : null),
    querySelectorAll: (sel) => (sel === 'a[href]' ? anchors : []),
  };
  const ctx = {
    URL,
    encodeURIComponent,
    navigator: { userAgent },
    location: { href: locationHref },
    document: doc,
  };
  vm.runInNewContext(scriptCode, ctx);
  return { bannerHidden: box.hidden, openChromeHref: btn.href, hrefs: anchors.map((a) => a.href) };
}

describe('P0-1: Android 인앱 브라우저 Chrome Intent 탈출(recruit-inapp.js + /recruit/ · /en/recruit/)', () => {
  it('/js/recruit-inapp.js가 경량(<=4KB)·금지 API 0으로 빌드되고, /recruit/·/en/recruit/에 defer 로드 및 _headers 캐시 규칙이 적용된다', () => {
    const filePath = join(pages.out, 'js/recruit-inapp.js');
    expect(existsSync(filePath)).toBe(true);
    expect(statSync(filePath).size).toBeLessThanOrEqual(4096);
    const js = pages.read('js/recruit-inapp.js');
    expect(js).not.toMatch(/document\.cookie|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|document\.write|\beval\(|new Function/);

    for (const f of ['recruit/index.html', 'en/recruit/index.html']) {
      const h = pages.read(f);
      expect(h, f).toContain('<script src="/js/recruit-utm.js" defer></script>');
      expect(h, f).toContain('<script src="/js/recruit-inapp.js" defer></script>');
      expect(h.indexOf('/js/recruit-utm.js'), `${f}: utm before inapp`).toBeLessThan(h.indexOf('/js/recruit-inapp.js'));
      expect(h, f).toContain("script-src 'self'");
      expect(h, f).toContain('id="recruit-inapp"');
      expect(h, f).toContain('id="recruit-open-chrome"');
      expect(h, f).toContain('class="recruit-timeline"');
    }

    const cf = pages.read('_headers');
    expect(cf).toContain('/js/recruit-inapp.js\n  ! Cache-Control\n  Cache-Control: public, max-age=3600');
  });

  it('Android 인앱 브라우저(카톡·인스타·네이버·스레드·페이스북·라인·WebView)에서만 배너를 노출하고 화이트리스트 링크를 Chrome Intent로 전환한다', () => {
    const js = pages.read('js/recruit-inapp.js');
    const inappUAs = [
      'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 KAKAOTALK 11.0.0',
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Instagram 320.0.0.34.111',
      'Mozilla/5.0 (Linux; Android 14; SM-G991N) AppleWebKit/537.36 NAVER(inapp; search; 2000; 12.1.0)',
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Barcelona 320.0.0.0',
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Threads/320.0',
      'Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 [FBAN/FB4A;FBAV/450.0.0.40.109]',
      'Mozilla/5.0 (Linux; Android 14; SM-S918N; wv) AppleWebKit/537.36 Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36',
    ];
    const playUrl = 'https://play.google.com/store/apps/details?id=com.piousangel.mongmange';

    for (const ua of inappUAs) {
      const res = runInappScript(js, {
        userAgent: ua,
        locationHref: 'https://mongmang.ink/recruit/?utm_source=mungsildan_exp01',
        initialHrefs: [RECRUIT_GROUP_URL, RECRUIT_FORM_URL, playUrl, '/privacy/'],
      });
      expect(res.bannerHidden, ua).toBe(false);
      expect(res.openChromeHref, ua).toMatch(
        /^intent:\/\/mongmang\.ink\/recruit\/\?utm_source=mungsildan_exp01#Intent;scheme=https;package=com\.android\.chrome;S\.browser_fallback_url=https%3A%2F%2Fmongmang\.ink%2Frecruit%2F%3Futm_source%3Dmungsildan_exp01;end$/,
      );
      expect(res.hrefs[0], `${ua}: groups`).toMatch(/^intent:\/\/groups\.google\.com\/g\/mongmangi-testers#Intent;scheme=https;package=com\.android\.chrome;/);
      expect(res.hrefs[1], `${ua}: forms`).toMatch(/^intent:\/\/docs\.google\.com\/forms\//);
      expect(res.hrefs[2], `${ua}: play`).toMatch(/^intent:\/\/play\.google\.com\/store\/apps\/details\?id=com\.piousangel\.mongmange#Intent;/);
      expect(res.hrefs[3], `${ua}: internal unchanged`).toBe('/privacy/');
    }
  });

  it('일반 브라우저(Android Chrome·Firefox·Desktop) 및 iOS(Safari·iOS 카톡·iOS 인스타)에서는 배너를 미노출하고 링크를 변경하지 않는다', () => {
    const js = pages.read('js/recruit-inapp.js');
    const safeUAs = [
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
      'Mozilla/5.0 (Android 14; Mobile; rv:128.0) Gecko/128.0 Firefox/128.0',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 KAKAOTALK 11.0.0',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Instagram 320.0.0',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
    ];
    for (const ua of safeUAs) {
      const res = runInappScript(js, {
        userAgent: ua,
        initialHrefs: [RECRUIT_GROUP_URL, RECRUIT_FORM_URL],
      });
      expect(res.bannerHidden, ua).toBe(true);
      expect(res.openChromeHref, ua).toBe('#');
      expect(res.hrefs, ua).toEqual([RECRUIT_GROUP_URL, RECRUIT_FORM_URL]);
    }
  });

  it('보안(Fail-Closed): Open Redirect · javascript: · //evil.com · 비허용 호스트 · 자격증명 스푸핑 · Intent 인젝션을 100% 차단한다', () => {
    const js = pages.read('js/recruit-inapp.js');
    const kakaoAndroid = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) KAKAOTALK 11.0.0';
    const hostileLinks = [
      'https://evil.example/phish',
      'https://groups.google.com.evil.example/g/mongmangi-testers',
      'https://groups.google.com@evil.example/g/mongmangi-testers',
      'https://docs.google.com/spreadsheets/d/12345',
      'http://groups.google.com/g/mongmangi-testers',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      '//evil.example/g/mongmangi-testers',
      'https://play.google.com/store#Intent;package=com.evil;end',
      'https://groups.google.com/g/test\n#Intent;package=com.evil;end',
    ];

    const res = runInappScript(js, {
      userAgent: kakaoAndroid,
      locationHref: 'https://mongmang.ink/recruit/',
      initialHrefs: hostileLinks,
    });
    expect(res.hrefs).toEqual(hostileLinks);

    // 스푸핑된 location.href에서도 Fail-Closed(배너 미노출 + 링크 무변경)
    for (const badLoc of ['https://evil.example/recruit/', 'http://mongmang.ink/recruit/', 'javascript:alert(1)']) {
      const badRes = runInappScript(js, {
        userAgent: kakaoAndroid,
        locationHref: badLoc,
        initialHrefs: [RECRUIT_GROUP_URL],
      });
      expect(badRes.bannerHidden, badLoc).toBe(true);
      expect(badRes.openChromeHref, badLoc).toBe('#');
      expect(badRes.hrefs, badLoc).toEqual([RECRUIT_GROUP_URL]);
    }
  });

  it('연계 파이프라인(recruit-utm.js -> recruit-inapp.js): Android 인앱 유입의 뭉실단 UTM이 Chrome Intent Google Form URL 안에 그대로 보존된다', () => {
    const utmJs = pages.read('js/recruit-utm.js');
    const inappJs = pages.read('js/recruit-inapp.js');
    const kakaoAndroid = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) KAKAOTALK 11.0.0';
    const [utmForm, utmGroup] = runUtmScript(utmJs, '?utm_source=mungsildan_exp01', [RECRUIT_FORM_URL, RECRUIT_GROUP_URL]);
    const res = runInappScript(inappJs, {
      userAgent: kakaoAndroid,
      locationHref: 'https://mongmang.ink/recruit/?utm_source=mungsildan_exp01',
      initialHrefs: [utmForm, utmGroup],
    });
    expect(res.bannerHidden).toBe(false);
    expect(res.hrefs[0]).toContain('entry.1933707440=mungsildan_exp01');
    expect(res.hrefs[0]).toMatch(/^intent:\/\/docs\.google\.com\/forms\//);
    expect(res.hrefs[0]).toContain('S.browser_fallback_url=');
    expect(res.hrefs[1]).toMatch(/^intent:\/\/groups\.google\.com\/g\/mongmangi-testers#Intent;/);
  });
});

describe('P0-2: recruit-utm.js 뭉실단 5키+ 확장 & Fail-Closed 보안 검증', () => {
  it('뭉실단 핵심 소스 키(mungsildan·mungsil_exp01·mungsildan_yt·mungsildan_exp01·mungsildan_goods·mungsildan_newyear·mungsildan_merge·navercafe·marpple)를 모두 안전하게 보존한다', () => {
    const code = pages.read('js/recruit-utm.js');
    const newKeys = [
      'mungsildan',
      'mungsil_exp01',
      'mungsildan_yt',
      'mungsildan_exp01',
      'mungsildan_goods',
      'mungsildan_newyear',
      'mungsildan_merge',
      'threads',
      'navercafe',
      'naver_cafe',
      'disquiet',
      'reddit',
      'marpple',
    ];
    for (const key of newKeys) {
      const [formOut, recruitOut, tryOut] = runUtmScript(code, `?utm_source=${key.toUpperCase()}`, [
        RECRUIT_FORM_URL,
        '/recruit/#steps',
        '/try/',
      ]);
      expect(new URL(formOut).searchParams.get('entry.1933707440'), key).toBe(key);
      expect(recruitOut, key).toBe(`/recruit/?utm_source=${key}#steps`);
      expect(tryOut, key).toBe(`/try/?utm_source=${key}`);
    }
  });

  it('프로토타입 오염·길이 초과(>24자)·XSS·역슬래시 오픈리다이렉트를 Fail-Closed 차단한다', () => {
    const code = pages.read('js/recruit-utm.js');
    for (const badQs of [
      '?utm_source=__proto__',
      '?utm_source=constructor',
      '?utm_source=toString',
      `?utm_source=${'m'.repeat(25)}`,
      '?utm_source=mungsildan%3Cscript%3E',
      '?utm_source=javascript:alert(1)',
    ]) {
      expect(runUtmScript(code, badQs, [RECRUIT_FORM_URL, '/recruit/']), badQs).toEqual([RECRUIT_FORM_URL, '/recruit/']);
    }

    const hostileTargets = [
      '/\\evil.example/recruit/',
      '//evil.example/recruit/',
      'https://docs.google.com@evil.example/forms/d/e/1/viewform?entry.1933707440=recruit',
      'javascript:alert(1)',
    ];
    expect(runUtmScript(code, '?utm_source=mungsildan_exp01', hostileTargets)).toEqual(hostileTargets);
  });
});

describe('P0-3: #mungsil-world KO/EN 대칭 세계관 크로스 링크(/ · /en/ · /recruit/ · /en/recruit/) & 정책 격리', () => {
  it('홈(/·/en/)과 모집(/recruit/·/en/recruit/) 모두 #mungsil-world 섹션과 뭉실단 5인 소개를 KO/EN 대칭으로 렌더링한다', () => {
    const koHome = pages.read('index.html');
    const enHome = pages.read('en/index.html');
    const koRecruit = pages.read('recruit/index.html');
    const enRecruit = pages.read('en/recruit/index.html');

    for (const [label, html, cast] of [
      ['ko-home', koHome, ['몽망이', '폭솜', '졸구', '뽀귄', '도톨령']],
      ['en-home', enHome, ['Mongmangi', 'Poksom', 'Jolgu', 'Ppogwin', 'Dotolryeong']],
      ['ko-recruit', koRecruit, ['몽망이', '폭솜', '졸구', '뽀귄', '도톨령']],
      ['en-recruit', enRecruit, ['Mongmangi', 'Poksom', 'Jolgu', 'Ppogwin', 'Dotolryeong']],
    ]) {
      const sec = sectionOf(html, 'mungsil-world');
      expect(sec.length, `${label}: #mungsil-world exists`).toBeGreaterThan(100);
      const vis = visibleText(sec);
      for (const name of cast) expect(vis, `${label}: ${name}`).toContain(name);
    }

    // KO/EN DOM 태그 대칭(li · h3 · figure 동수)
    const tagCount = (s) => [...s.matchAll(/<(li|h3|figure)\b/g)].length;
    expect(tagCount(sectionOf(koHome, 'mungsil-world'))).toBe(tagCount(sectionOf(enHome, 'mungsil-world')));
    expect(tagCount(sectionOf(koRecruit, 'mungsil-world'))).toBe(tagCount(sectionOf(enRecruit, 'mungsil-world')));

    // 홈 크로스 링크 정합: KO = YouTube + EXP01 + 마플샵 + /recruit/, EN = YouTube + EXP01 + /en/try/ + /en/recruit/ (마플샵 0건)
    const koHomeWorld = sectionOf(koHome, 'mungsil-world');
    const enHomeWorld = sectionOf(enHome, 'mungsil-world');
    expect(koHomeWorld).toContain('https://www.youtube.com/@mungsildan?utm_source=mongmang_web');
    expect(koHomeWorld).toContain('https://mungsil-soulmate-exp01.pages.dev/?utm_source=mongmang_web');
    expect(koHomeWorld).toContain('https://marpple.shop/kr/mungsildan?utm_source=mongmang_web');
    expect(koHomeWorld).toContain('href="/recruit/"');
    expect(enHomeWorld).toContain('https://www.youtube.com/@mungsildan?utm_source=mongmang_web_en');
    expect(enHomeWorld).toContain('https://mungsil-soulmate-exp01.pages.dev/?utm_source=mongmang_web_en');
    expect(enHomeWorld).toContain('href="/en/try/"');
    expect(enHomeWorld).toContain('href="/en/recruit/"');
    expect(enHomeWorld).not.toContain('marpple.shop');

    // 모집 페이지 #mungsil-world: 내부 순환 링크만 허용(외부 상업/굿즈 0건)
    expect(sectionOf(koRecruit, 'mungsil-world')).toContain('href="/#mungsil-world"');
    expect(sectionOf(koRecruit, 'mungsil-world')).toContain('href="/try/"');
    expect(sectionOf(koRecruit, 'mungsil-world')).not.toMatch(/https?:\/\//);
    expect(sectionOf(enRecruit, 'mungsil-world')).toContain('href="/en/#mungsil-world"');
    expect(sectionOf(enRecruit, 'mungsil-world')).toContain('href="/en/try/"');
    expect(sectionOf(enRecruit, 'mungsil-world')).not.toMatch(/https?:\/\//);
  });

  it('신규 #mungsil-world · #recruit-inapp · .recruit-timeline 문구가 rc1-preflight 9대 금지 규칙·날짜/계절 하드코딩을 0건 위반한다', () => {
    for (const file of ['index.html', 'en/index.html', 'recruit/index.html', 'en/recruit/index.html']) {
      const html = pages.read(file);
      const worldSec = sectionOf(html, 'mungsil-world');
      expect(worldSec, `${file}: #mungsil-world non-empty`).not.toBe('');
      const blocks = [worldSec];
      if (file.includes('recruit/')) {
        const inappBlock = /<div id="recruit-inapp"[\s\S]*?<\/div>/.exec(html)?.[0] ?? '';
        const timelineBlock = /<ol class="recruit-timeline"[\s\S]*?<\/ol>/.exec(html)?.[0] ?? '';
        expect(inappBlock, `${file}: #recruit-inapp non-empty`).not.toBe('');
        expect(timelineBlock, `${file}: .recruit-timeline non-empty`).not.toBe('');
        blocks.push(inappBlock, timelineBlock);
      }
      for (const b of blocks) {
        const vis = visibleText(b).replace(/\s+/g, ' ');
        for (const rule of RC1_BANNED_RULES) {
          expect(vis, `${file}: ${rule.label}`).not.toMatch(rule.re);
        }
        expect(vis, `${file}: no hardcoded date/season`).not.toMatch(/\d{4}-\d{2}-\d{2}|2027|\d+월 \d+일|겨울|winter/i);
      }
    }
  });
});

describe('pillo.day급 에디토리얼 폴리시: WCAG 2.1 AAA (>=7.0:1) 라이트/다크 · 390px 헤더 · 터치 · 간격 · reduced-motion', () => {
  it('라이트 모드 및 다크 모드(@media prefers-color-scheme: dark) 핵심 텍스트·낙관 토큰이 모두 WCAG 2.1 AAA (>= 7.0:1)를 충족한다', () => {
    for (const file of ['index.html', 'recruit/index.html']) {
      const css = styleOf(pages.read(file));
      const rootBlock = /:root\{([^}]+)\}/.exec(css)?.[1] ?? '';
      const darkMatch = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{:root\{([^}]+)\}/.exec(css);
      expect(darkMatch, `${file}: dark mode media query`).toBeTruthy();
      const darkBlock = darkMatch[1];

      const pick = (block, name) => new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(block)?.[1];
      for (const [mode, block] of [['light', rootBlock], ['dark', darkBlock]]) {
        const paper = pick(block, 'paper');
        const paperDeep = pick(block, 'paper-deep');
        const card = pick(block, 'card');
        const ink = pick(block, 'ink');
        const soft = pick(block, 'soft');
        const seal = pick(block, 'seal');
        for (const [fgName, fg] of [['ink', ink], ['soft', soft], ['seal', seal]]) {
          for (const [bgName, bg] of [['paper', paper], ['paper-deep', paperDeep], ['card', card]]) {
            expect(contrast(fg, bg), `${file} ${mode}: ${fgName}(${fg}) on ${bgName}(${bg})`).toBeGreaterThanOrEqual(7.0);
          }
        }
      }
    }
  });

  it('390px 모바일 단일행 헤더·풀폭 CTA·>=48px 터치·>=12px 인접 간격·무테두리 한지 카드·외부 CDN/트래커 0건을 충족한다', () => {
    for (const file of ['index.html', 'en/index.html', 'recruit/index.html', 'en/recruit/index.html']) {
      const html = pages.read(file);
      const css = styleOf(html);
      // 390px 단일행 헤더 + 48px(3rem) 터치
      expect(css, file).toContain('@media(max-width:39.99rem){');
      expect(css, file).toContain('header nav a{min-height:3rem;min-width:3rem');
      // 인접 인터랙션 간격 >= 12px (.75rem)
      expect(css, file).toMatch(/\.actions\{[^}]*gap:\s*(?:\.75|0\.75|1)rem/);
      // 좁은 모바일 풀폭 주 CTA(pillo.day 패턴)
      expect(css, file).toMatch(/@media\(max-width:30rem\)\{[^}]*\.btn[^}]*width:\s*100%/);
      // 외부 폰트/CDN/Cloudflare 비콘 0건
      expect(html, file).not.toMatch(/fonts\.(?:googleapis|gstatic)|cloudflareinsights|beacon\.min\.js|googletagmanager/i);
    }
  });
});

describe('Wave 5A Round 2 QA 회귀 검증 (H-1 · M-1 · M-2 · M-3 · L-1 · L-2 · L-3 · L-4)', () => {
  it('[H-1] 다크 모드 히어로 캔버스 무대(.hero-stage)에 MIDS/MSDS 크림 한지 배경(#FBF4EA)을 적용해 몽망이 먹 몸체(#2D201A) 대비 >= 14:1을 보장한다', () => {
    for (const file of ['index.html', 'en/index.html']) {
      const css = styleOf(pages.read(file));
      const darkIdx = css.indexOf('@media (prefers-color-scheme: dark)');
      expect(darkIdx, file).toBeGreaterThan(-1);
      const darkCss = css.slice(darkIdx);
      expect(darkCss, file).toContain('.hero-stage{background:#FBF4EA;box-shadow:0 12px 36px rgba(13,9,7,.42)}');
      expect(contrast('#2D201A', '#FBF4EA')).toBeGreaterThanOrEqual(14.0);
    }
  });

  it('[M-1 · M-2] recruit-inapp.js 적대적 18종(5,000자·소문자 #intent·세미콜론·비표준 포트·역슬래시·이중 # 파손) 전수 차단 및 /recruit/#steps 단일 #Intent 안전화', () => {
    const js = pages.read('js/recruit-inapp.js');
    const kakaoAndroid = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) KAKAOTALK 11.0.0';

    const redTeamLinks = [
      'https://groups.google.com/g/' + 'a'.repeat(5000),
      'https://groups.google.com/g/' + 'a'.repeat(2025),
      'https://groups.google.com/g/x#intent;package=evil;end',
      'https://groups.google.com/g/x#InTeNt;package=evil;end',
      'https://groups.google.com/g/x#foo;package=evil;end',
      'https://groups.google.com/g/x#section',
      'https://groups.google.com/g/x;package=com.evil;end',
      'https://groups.google.com:8443/g/mongmangi-testers',
      'https://play.google.com:8443/store/apps/details?id=com.piousangel.mongmange',
      'https://docs.google.com/forms/d/e/1/viewform?a=1;package=evil',
      'https://groups.google.com/g/x\\evil',
    ];
    const linkRes = runInappScript(js, {
      userAgent: kakaoAndroid,
      locationHref: 'https://mongmang.ink/recruit/',
      initialHrefs: redTeamLinks,
    });
    expect(linkRes.bannerHidden).toBe(false);
    expect(linkRes.hrefs).toEqual(redTeamLinks);

    // 적대적 location.href (5,000자 · 비표준 포트 · 비-recruit 경로 · 악성 해시/세미콜론 · #intent · 역슬래시) -> Fail-Closed
    for (const badLoc of [
      'https://mongmang.ink/recruit/?q=' + 'a'.repeat(5000),
      'https://mongmang.ink:8443/recruit/',
      'https://mongmang.ink/privacy/',
      'https://mongmang.ink/recruit/#steps;package=evil',
      'https://mongmang.ink/recruit/#intent;package=evil',
      'https://mongmang.ink/recruit/?a=1;package=evil',
      'https://mongmang.ink/recruit/\\evil',
    ]) {
      const r = runInappScript(js, {
        userAgent: kakaoAndroid,
        locationHref: badLoc,
        initialHrefs: [RECRUIT_GROUP_URL],
      });
      expect(r.bannerHidden, badLoc).toBe(true);
      expect(r.openChromeHref, badLoc).toBe('#');
      expect(r.hrefs, badLoc).toEqual([RECRUIT_GROUP_URL]);
    }

    // 실전 앵커 유입(/recruit/#steps · /recruit/#apply · /en/recruit/#steps) -> 해시 안전 정규화로 단일 #Intent 생성
    for (const [locHref, wantBase] of [
      ['https://mongmang.ink/recruit/#steps', 'https://mongmang.ink/recruit/'],
      ['https://mongmang.ink/recruit/?utm_source=mungsildan_exp01#apply', 'https://mongmang.ink/recruit/?utm_source=mungsildan_exp01'],
      ['https://mongmang.ink/en/recruit/#steps', 'https://mongmang.ink/en/recruit/'],
    ]) {
      const r = runInappScript(js, {
        userAgent: kakaoAndroid,
        locationHref: locHref,
        initialHrefs: [RECRUIT_GROUP_URL],
      });
      expect(r.bannerHidden, locHref).toBe(false);
      expect(r.openChromeHref.split('#').length - 1, `${locHref}: single # only`).toBe(1);
      expect(r.openChromeHref, locHref).toBe(
        `intent://${wantBase.slice('https://'.length)}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(wantBase)};end`,
      );
    }
  });

  it('[M-3] 390px 모바일 헤더 내비 인접 간격 >= 12px(.75rem) · -webkit-mask-image 병기 · 끝 링크 padding-right:2rem · 포커스 클리핑 방지 padding-block:.25rem · 푸터 간격 >= 12px', () => {
    for (const file of ['index.html', 'en/index.html', 'recruit/index.html', 'en/recruit/index.html']) {
      const css = styleOf(pages.read(file));
      const mq390 = /@media\(max-width:39\.99rem\)\{([\s\S]*?)\}\s*@media/.exec(css)?.[1] ?? '';
      expect(mq390, file).toMatch(/header\{[^}]*gap:\.75rem/);
      expect(mq390, file).toContain('-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent)');
      expect(mq390, file).toContain('mask-image:linear-gradient(90deg,#000 88%,transparent)');
      expect(mq390, file).toContain('padding-block:.25rem');
      expect(mq390, file).toMatch(/header nav ul\{[^}]*gap:\.75rem[^}]*padding-right:2rem/);
      expect(css, file).toMatch(/footer ul\{[^}]*gap:\.25rem \.75rem/);
    }
  });

  it('[L-1 · L-2] reduced-motion 호버 피드백 보존 · 다크 모드 var(--line) 구분선 · 다크 theme-color 메타 완비', () => {
    for (const file of ['index.html', 'en/index.html']) {
      const html = pages.read(file);
      const css = styleOf(html);
      const outsideMotion = css
        .replace(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\}\s*\}/g, '')
        .replace(/@media \(prefers-reduced-motion: no-preference\)\s*\{[\s\S]*?\}\s*\}/g, '');
      expect(outsideMotion, file).toContain('.world-cards .card-link:hover{background:var(--ink);color:var(--paper)}');
      expect(html, file).toContain('<meta name="theme-color" content="#181310" media="(prefers-color-scheme: dark)">');
      expect(css, file).not.toContain('rgba(207,198,180');
    }
    for (const file of ['recruit/index.html', 'en/recruit/index.html']) {
      const html = pages.read(file);
      const css = styleOf(html);
      expect(html, file).toContain('<meta name="theme-color" content="#181310" media="(prefers-color-scheme: dark)">');
      expect(css, file).not.toContain('rgba(207,198,180');
    }
  });

  it('[L-3] try-preview.js pickUtmSource가 64자 초과 공백 패딩 utm_source를 recruit-utm.js와 동일하게 거부한다', () => {
    const tryJs = pages.read('js/try-preview.js');
    expect(tryJs).toContain('if (!raw || raw.length > 64) return null;');
    const utmJs = pages.read('js/recruit-utm.js');
    const padded = '?utm_source=' + '%20'.repeat(50) + 'mungsildan' + '%20'.repeat(50);
    expect(runUtmScript(utmJs, padded, [RECRUIT_FORM_URL])).toEqual([RECRUIT_FORM_URL]);
  });
});
