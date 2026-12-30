// 개편 2번 '첫 화면'(12-16 회의 D절 ②): 한 마리·한 줄·부제·버튼 하나 → 하루 3단계 → 개인정보 3줄 → 하지 않는 것 → 짧은 FAQ → 끝 버튼.
// 테스터 버튼은 빌드 값 TESTER_JOIN_URL이 있을 때만 그린다(그룹 권한이 고쳐지기 전엔 값이 없다). 두 경우를 다 고정한다.
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { build, BuildError, readInjected, ROOT, visibleText } from '../scripts/build.mjs';
import { FACTS, MARPPLE_GOODS_URL, MUNGSIL_WORLD_URLS } from '../scripts/site.mjs';

const JOIN = 'https://groups.google.com/g/mong-tester-test';
const GOODS_ESC = MARPPLE_GOODS_URL.replace(/&/g, '&amp;');
const WORLD_ESC = {
  ko: MUNGSIL_WORLD_URLS.ko.map((u) => u.replace(/&/g, '&amp;')),
  en: MUNGSIL_WORLD_URLS.en.map((u) => u.replace(/&/g, '&amp;')),
};
const BASE = { SITE_SCOPE: 'pages', PRIVACY_OFFICER: '시험상호', POLICY_EFFECTIVE_DATE: '2026-12-14' };
const dirs = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'web-home-'));
  dirs.push(d);
  return join(d, 'out');
};
afterAll(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const make = (extra = {}) => {
  const o = tmp();
  build({ env: { ...BASE, ...extra }, outDir: o });
  return { o, read: (p) => readFileSync(join(o, p), 'utf8') };
};
const withBtn = make({ TESTER_JOIN_URL: JOIN });
const noBtn = make();
const LANGS = [['ko', 'index.html'], ['en', 'en/index.html']];
const main = (html) => /<main id="main">([\s\S]*?)<\/main>/.exec(html)[1];
const text = (html) => visibleText(html).replace(/\s+/g, ' ');
const ids = (html) => [...main(html).matchAll(/<section[^>]* id="([a-z-]+)"/g)].map((m) => m[1]);
const section = (html, id) => new RegExp(`<section[^>]*id="${id}"[^>]*>([\\s\\S]*?)</section>`).exec(main(html))[1];
const btns = (html) => [...main(html).matchAll(/<a class="btn"[^>]*>/g)].map((m) => m[0]);
const words = (s) => visibleText(s).split(/\s+/).filter(Boolean).length;

describe('첫 화면 구조', () => {
  for (const [lang, file] of LANGS) {
    for (const [name, b] of [['값 있음', withBtn], ['값 없음', noBtn]]) {
      it(`${lang} · ${name}: 절 순서 = 첫 화면 → 하루 → 개인정보 → 하지 않는 것 → FAQ → 뭉실단 세계관 → 끝`, () => {
        expect(ids(b.read(file))).toEqual(['top', 'how', 'privacy', 'not', 'faq', 'mungsil-world', 'join']);
      });
    }
  }

  it('첫 화면: 그림(얼굴) → h1 → 한 줄(D-26) → 부제 한 줄 순서, 부제는 FACTS 요약의 한 문장', () => {
    for (const [lang, file] of LANGS) {
      const top = section(withBtn.read(file), 'top');
      const at = (s) => top.indexOf(s);
      expect(at('/img/face.jpg')).toBeGreaterThanOrEqual(0);
      expect(at('<h1')).toBeGreaterThan(at('/img/face.jpg'));
      expect(at(FACTS[lang].tagline)).toBeGreaterThan(at('<h1'));
      expect(at(FACTS[lang].lead)).toBeGreaterThan(at(FACTS[lang].tagline));
      expect(FACTS[lang].summary).toContain(FACTS[lang].lead);
      expect(top.match(/<h1[ >]/g)).toHaveLength(1);
    }
  });

  it('새 그림 0: 첫 화면이 쓰는 그림은 src/img에 이미 있는 것뿐(face·first-ire), 첫 화면 그림은 즉시 로드', () => {
    for (const [, file] of LANGS) {
      const html = withBtn.read(file);
      const srcs = [...main(html).matchAll(/<img [^>]*src="([^"]+)"/g)].map((m) => m[1]);
      expect(srcs).toHaveLength(2);
      for (const s of srcs) expect(existsSync(join(ROOT, 'src', s.slice(1))), s).toBe(true);
      expect(/<img [^>]*src="\/img\/face\.jpg"[^>]*>/.exec(html)[0]).not.toContain('loading="lazy"');
    }
  });
});

describe('테스터 버튼 규칙(TESTER_JOIN_URL)', () => {
  it('값 있음: 버튼 둘(첫 화면 하나 + 끝 하나), 같은 주소, 첫 화면 것이 하루 절보다 앞', () => {
    for (const [lang, file] of LANGS) {
      const html = withBtn.read(file);
      const b = btns(html);
      expect(b, lang).toHaveLength(2);
      for (const tag of b) expect(tag).toContain(`href="${JOIN}"`);
      expect(section(html, 'top')).toContain('class="btn"');
      expect(section(html, 'join')).toContain('class="btn"');
      expect(section(html, 'how')).not.toContain('class="btn"');
    }
    expect(text(withBtn.read('index.html'))).toContain('Android 테스트에 함께하기');
    expect(text(withBtn.read('en/index.html'))).toContain('Join the Android test');
  });

  it('값 있음: 조건 한 줄은 FACTS·테스터 안내에서 온 사실만(Android · 무료로 내려받아요 · 14일)', () => {
    const ko = section(withBtn.read('index.html'), 'top');
    expect(ko).toMatch(/<p class="cond">Android 폰 · 무료로 내려받아요 · 14일 동안 앱을 지우지 않고 두면 돼요<\/p>/);
    expect(FACTS.ko.rows.find(([k]) => k === '가격')[1]).toBe('무료로 내려받아요');
    const en = section(withBtn.read('en/index.html'), 'top');
    expect(en).toMatch(/<p class="cond">Android phone · Free to download · Keep the app installed for 14 days<\/p>/);
    expect(FACTS.en.rows.find(([k]) => k === 'Price')[1]).toBe('Free to download');
  });

  it('값 없음: 버튼 둘이 내부 /recruit/ 페이지로 이어지고 조건 한 줄이 보이며 바깥 주소는 0 — 메일 글자(문의)도 유지', () => {
    for (const [lang, file] of LANGS) {
      const html = noBtn.read(file);
      const wantHref = lang === 'ko' ? '/recruit/' : '/en/recruit/';
      const b = btns(html);
      expect(b, lang).toHaveLength(2);
      for (const tag of b) {
        expect(tag).toContain(`href="${wantHref}"`);
        expect(tag).not.toContain('rel="noopener"');
      }
      expect(section(html, 'top')).toContain('class="btn"');
      expect(section(html, 'top')).toContain('class="cond"');
      expect(section(html, 'join')).toContain('class="btn"');
      expect(html).not.toContain(JOIN);
      const wantExt = lang === 'ko' ? [...WORLD_ESC.ko, GOODS_ESC] : [...WORLD_ESC.en];
      expect([...html.matchAll(/=\s*"(https?:\/\/[^"]+)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('https://mongmang.ink'))).toEqual(wantExt);
      expect(html).toContain('class="mail"');
      expect(html).not.toContain('mailto:');
    }
  });

  it('값 있음에서도 버튼 밖 바깥 주소는 허용된 뭉실단 세계관·굿즈 링크(KO)와 JOIN뿐(/privacy·/delete·/recruit·/en은 굿즈 링크 0)', () => {
    for (const [lang, file] of LANGS) {
      const ext = [...withBtn.read(file).matchAll(/=\s*"(https?:\/\/[^"]+)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('https://mongmang.ink'));
      expect(ext).toEqual(lang === 'ko' ? [JOIN, ...WORLD_ESC.ko, JOIN, GOODS_ESC] : [JOIN, ...WORLD_ESC.en, JOIN]);
    }
    for (const cleanFile of [
      'privacy/index.html',
      'en/privacy/index.html',
      'delete/index.html',
      'en/delete/index.html',
      'recruit/index.html',
      'en/recruit/index.html',
      'en/index.html',
      'en/try/index.html',
      'en/facts/index.html',
      'en/press/index.html',
      '404.html',
    ]) {
      expect(noBtn.read(cleanFile), cleanFile).not.toContain('marpple.shop');
    }
  });

  it('형식이 틀린 값은 빌드 실패하고 값은 오류 문구에 싣지 않는다', () => {
    for (const bad of ['http://groups.google.com/g/x', 'groups.google.com/g/x', 'https://x.com/a b', 'https://x.com/"onmouseover=1', 'javascript:alert(1)', 'https://nodot']) {
      const { problems } = readInjected({ ...BASE, TESTER_JOIN_URL: bad });
      expect(problems.join('\n'), bad).toMatch(/TESTER_JOIN_URL/);
      expect(problems.join('\n'), bad).not.toContain(bad);
    }
    expect(readInjected({ ...BASE, TESTER_JOIN_URL: JOIN }).problems).toEqual([]);
    expect(readInjected({ ...BASE, TESTER_JOIN_URL: '  ' }).problems).toEqual([]); // 빈 값 = 없음
    const o = tmp();
    expect(() => build({ env: { ...BASE, TESTER_JOIN_URL: 'http://x.com/a' }, outDir: o })).toThrow(BuildError);
    expect(existsSync(o)).toBe(false);
  });

  it('쿼리에 &가 있는 주소(구글 폼 미리 채운 링크)도 빌드된다 — HTML에는 &amp;로 들어가고 그 주소 하나만 허용', () => {
    const FORM = 'https://docs.google.com/forms/d/e/TESTFORM/viewform?usp=pp_url&entry.123=site';
    const b = make({ TESTER_JOIN_URL: FORM });
    for (const [lang, file] of LANGS) {
      const html = b.read(file);
      const tags = btns(html);
      expect(tags, lang).toHaveLength(2);
      for (const tag of tags) expect(tag).toContain('href="https://docs.google.com/forms/d/e/TESTFORM/viewform?usp=pp_url&amp;entry.123=site"');
    }
  });

  it('저장소에 값이 없다: 소스와 시험 밖 파일에 groups.google.com 주소가 하드코딩되지 않았다', () => {
    const src = readFileSync(join(ROOT, 'scripts/site.mjs'), 'utf8');
    expect(src).not.toMatch(/https:\/\/groups\.google\.com/);
  });
  it('히어로 2-CTA(.hero-actions)와 하단 #join 2-CTA: Primary(.btn) + Secondary(.btn-sub -> /try/) 쌍이 한·영 모두 정합하다', () => {
    for (const [lang, file, tryHref, tryLabel] of [
      ['ko', 'index.html', '/try/', '15초 먼저 체험하기'],
      ['en', 'en/index.html', '/en/try/', 'Try 15-second preview'],
    ]) {
      for (const b of [withBtn, noBtn]) {
        const html = b.read(file);
        const top = section(html, 'top');
        const join = section(html, 'join');
        expect(top, lang).toContain('class="hero-actions"');
        expect(top, lang).toContain(`<a class="btn-sub" href="${tryHref}">${tryLabel}</a>`);
        expect(top, lang).toContain('class="ios-alt"');
        expect(top.indexOf('class="hero-actions"'), lang).toBeLessThan(top.indexOf('class="ios-alt"'));
        expect(join, lang).toContain(`<a class="btn-sub" href="${tryHref}">${tryLabel}</a>`);
      }
    }
  });
});

describe('하루 3단계·아침 꿈 카드', () => {
  it('내가 하는 일 → 기다림 → 돌아오는 것 세 칸, 낱말 40~65, FACTS.day 문장만', () => {
    for (const [lang, file] of LANGS) {
      const how = section(withBtn.read(file), 'how');
      const items = [...how.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
      expect(items, lang).toHaveLength(3);
      expect(how).toMatch(/<ol\b/);
      const n = words(items.join(' '));
      expect(n, `${lang} ${n}단어`).toBeGreaterThanOrEqual(40);
      expect(n, `${lang} ${n}단어`).toBeLessThanOrEqual(65);
      const f = FACTS[lang];
      const sentences = f.day.flatMap((s) => s.split(/(?<=[.])\s+/));
      const plain = visibleText(items.join(' ')).replace(/\s+/g, ' ');
      // 본문 문장은 모두 FACTS.day 문장이거나 FACTS.morning
      const body = items.map((i) => visibleText(i.replace(/<strong>[\s\S]*?<\/strong>/, '')).replace(/\s+/g, ' ').trim());
      for (const s of body.join(' ').split(/(?<=[.])\s+/)) expect([...sentences, f.morning], s).toContain(s);
      expect(plain).toContain(f.morning);
    }
  });

  it('마지막 칸이 아침 꿈 카드로 끝나고, 아침 카드 그림(첫 이레)이 그 아래에 있다', () => {
    for (const [lang, file] of LANGS) {
      const how = section(withBtn.read(file), 'how');
      const lis = [...how.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]));
      expect(lis[2]).toContain(FACTS[lang].morning);
      expect(how.indexOf('<ol')).toBeLessThan(how.indexOf('first-ire'));
    }
    // 사실 근거: FAQ 첫 답에 같은 말
    expect(FACTS.ko.faq[0][1]).toContain(FACTS.ko.morning.replace(/\.$/, ''));
    expect(FACTS.en.faq[0][1].toLowerCase()).toContain(FACTS.en.morning.replace(/\.$/, '').toLowerCase());
  });

  it('입력은 키보드 한 마디 — 손글씨·붓·낱말 하나 표현 없음', () => {
    const ko = text(withBtn.read('index.html'));
    expect(ko).toContain('키보드로');
    expect(ko).not.toMatch(/손글씨|ML Kit|낱말 하나|붓으로/);
    const en = text(withBtn.read('en/index.html'));
    expect(en).toContain('on the keyboard');
    expect(en).not.toMatch(/handwriting|ML Kit/i);
  });
});

describe('개인정보 3줄·하지 않는 것·FAQ', () => {
  const policy = (l) => readFileSync(join(ROOT, `../../docs/release/privacy-policy-tester.${l}.md`), 'utf8');

  it('개인정보 3줄은 /facts의 지금 목록(FACTS.privacyNow) 문장 그대로, 손글씨 문장은 제외', () => {
    for (const [lang, file] of LANGS) {
      const sec = section(withBtn.read(file), 'privacy');
      const lines = [...sec.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => visibleText(m[1]).replace(/\s+/g, ' ').trim());
      expect(lines, lang).toHaveLength(3);
      for (const l of lines) expect(FACTS[lang].privacyNow, l).toContain(l);
      expect(lines.join(' ')).not.toMatch(/ML Kit|손글씨|handwriting/);
    }
  });

  it('그 3줄이 테스터판 처리방침과 같은 사실: 쿠키·추적 없음 / 계정이 만들어지지 않음 / 신청 메일 정식 출시 30일 뒤 삭제', () => {
    const ko = policy('ko');
    const en = policy('en');
    expect(ko).toMatch(/쿠키나 이와 비슷한 추적 기술을 쓰지 않습니다/);
    expect(ko).toMatch(/계정이 만들어지지 않고/);
    expect(ko).toMatch(/신청할 때 보낸 메일은 정식 출시 30일 뒤에 지워요/);
    expect(en).toMatch(/use no cookies or similar tracking technologies/);
    expect(en).toMatch(/no account is created/);
    expect(en).toMatch(/deleted 30 days after the official launch/);
    const lines = FACTS.ko.privacyNow;
    expect(lines.filter((l) => /쿠키/.test(l) || /계정이 만들어지지/.test(l) || /30일 뒤 지워요/.test(l))).toHaveLength(3);
  });

  it('개인정보 절에 처리방침 링크, 하지 않는 것은 FACTS.not 전부', () => {
    for (const [lang, file] of LANGS) {
      const html = withBtn.read(file);
      expect(section(html, 'privacy')).toMatch(lang === 'ko' ? /href="\/privacy\/"/ : /href="\/en\/privacy\/"/);
      const notSec = section(html, 'not');
      const items = [...notSec.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => visibleText(m[1]).trim());
      expect(items).toEqual(FACTS[lang].not);
    }
  });

  it('FAQ는 짧게(3~5문항), 문답은 FACTS.faq 그대로, 전체 FAQ 링크', () => {
    for (const [lang, file] of LANGS) {
      const faq = section(withBtn.read(file), 'faq');
      const qs = [...faq.matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => [visibleText(m[1]).trim(), visibleText(m[2]).trim()]);
      expect(qs.length).toBeGreaterThanOrEqual(3);
      expect(qs.length).toBeLessThanOrEqual(5);
      for (const qa of qs) expect(FACTS[lang].faq, qa[0]).toContainEqual(qa);
      expect(faq).toMatch(lang === 'ko' ? /href="\/facts\/#faq"/ : /href="\/en\/facts\/#faq"/);
    }
  });
});

describe('외부 자원 0·자체 스크립트만·한영 짝·접근성', () => {
  it('인라인 실행 스크립트 0(JSON-LD와 자체 defer /js/hero.*.js·/js/recruit-utm.js만), 외부 자원 태그 0, CSP는 script-src self 그대로', () => {
    for (const [, file] of LANGS) {
      for (const b of [withBtn, noBtn]) {
        const html = b.read(file);
        const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
        const heroScripts = scripts.filter(([, a, body]) => /^\/js\/hero\.[0-9a-f]{10}\.js$/.test(/\ssrc="([^"]+)"/.exec(a)?.[1] ?? '') && /\bdefer\b/.test(a) && !body.trim());
        const utmScripts = scripts.filter(([, a, body]) => /\ssrc="\/js\/recruit-utm\.js"/.test(a) && /\bdefer\b/.test(a) && !body.trim());
        const stagingScripts = scripts.filter(([, a, body]) => /\ssrc="\/js\/hero-staging\.js"/.test(a) && /\bdefer\b/.test(a) && !body.trim());
        const ldScripts = scripts.filter(([, a]) => /type="application\/ld\+json"/.test(a));
        expect(heroScripts).toHaveLength(1);
        expect(utmScripts).toHaveLength(1);
        expect(stagingScripts).toHaveLength(1);
        expect(ldScripts).toHaveLength(1);
        expect(scripts).toHaveLength(4);
        expect(html).not.toMatch(/<link[^>]+rel="?(stylesheet|preload|preconnect|dns-prefetch)/i);
        expect(html).not.toMatch(/<(iframe|video|audio|object|embed)\b/i);
        expect(html).not.toMatch(/\s(src|srcset)="(?:https?:)?\/\//);
        expect(html).toContain("script-src 'self'");
        expect(html).not.toMatch(/\son[a-z]+=/i);
      }
    }
  });

  it('한·영 짝: 같은 절 순서·같은 개수의 버튼·목록·문답, 언어 전환 링크', () => {
    for (const b of [withBtn, noBtn]) {
      const ko = b.read('index.html');
      const en = b.read('en/index.html');
      expect(ids(ko)).toEqual(ids(en));
      expect(btns(ko)).toHaveLength(btns(en).length);
      for (const id of ids(ko)) {
        expect([...section(ko, id).matchAll(/<(li|h3|figure)\b/g)].length, id).toBe([...section(en, id).matchAll(/<(li|h3|figure)\b/g)].length);
      }
      expect(ko).toContain('hreflang="en"');
      expect(en).toContain('hreflang="ko"');
    }
  });

  it('눌리는 높이 44px(2.75rem) 이상(48px/3rem): 버튼(.btn·.btn-sub)과 본문 속 링크 목록', () => {
    const css = /<style>([\s\S]*?)<\/style>/.exec(withBtn.read('index.html'))[1];
    const minRem = (re) => Number(re.exec(css)?.[1] ?? 0);
    expect(minRem(/\.btn\s*\{[^}]*min-height:\s*(\d+(?:\.\d+)?)rem/)).toBeGreaterThanOrEqual(2.75);
    expect(minRem(/\.btn-sub\s*\{[^}]*min-height:\s*(\d+(?:\.\d+)?)rem/)).toBeGreaterThanOrEqual(2.75);
    expect(minRem(/\.links a[^{]*\{[^}]*min-height:\s*(\d+(?:\.\d+)?)rem/)).toBeGreaterThanOrEqual(2.75);
    expect(minRem(/header nav a[^{]*\{[^}]*min-height:\s*(\d+(?:\.\d+)?)rem/)).toBeGreaterThanOrEqual(2.75);
  });

  it('동작 줄이기: 움직임(transition·animation)은 prefers-reduced-motion: no-preference 안에서만 쓰고 reduce에서 끈다', () => {
    const css = /<style>([\s\S]*?)<\/style>/.exec(withBtn.read('index.html'))[1];
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    const outside = css
      .replace(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\}\s*\}/g, '')
      .replace(/@media \(prefers-reduced-motion: no-preference\)\s*\{[\s\S]*?\}\s*\}/g, '');
    expect(outside).not.toMatch(/animation|transition|scroll-behavior\s*:\s*smooth/);
  });

  it('버튼 글자 대비: 먹색 바탕 위 종이색 글자(4.5:1 이상)', () => {
    const css = /<style>([\s\S]*?)<\/style>/.exec(withBtn.read('index.html'))[1];
    const v = (n) => new RegExp(`--${n}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)[1];
    const lum = (hex) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const [a, b] = [lum(v('ink')), lum(v('paper'))].sort((x, y) => y - x);
    expect((a + 0.05) / (b + 0.05)).toBeGreaterThanOrEqual(4.5);
    const [c1, c2] = [lum(v('ink')), lum(v('card'))].sort((x, y) => y - x);
    expect((c1 + 0.05) / (c2 + 0.05)).toBeGreaterThanOrEqual(4.5);
    expect(css).toMatch(/\.btn\s*\{[^}]*background:\s*var\(--ink\)[^}]*color:\s*var\(--paper\)|\.btn\s*\{[^}]*color:\s*var\(--paper\)[^}]*background:\s*var\(--ink\)/);
  });

  it('톤: 한 마디로 통일, 금지어·느낌표·이모지 없음, 시기·날짜 약속 없음', () => {
    for (const [, file] of LANGS) {
      const t = text(withBtn.read(file));
      expect(t).not.toMatch(/[!！]/);
      expect(t).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(t).not.toMatch(/\d{4}-\d{2}-\d{2}|2027|\d+월 \d+일|겨울/);
      expect(t).not.toMatch(/죄책감|벌칙|스트릭|매일|연속|낱말/);
    }
  });
});
