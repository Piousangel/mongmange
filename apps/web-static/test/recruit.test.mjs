// 테스터 모집 페이지(/recruit · /en/recruit): 승인된 카피, 확인된 신청 폼·구글 그룹·처리방침 링크, 자리 표시 0, 톤·접근성.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { build, check, readFirebaseJson, ROOT, visibleText } from '../scripts/build.mjs';
import { RECRUIT_FORM_URL, RECRUIT_GROUP_URL } from '../scripts/recruit.mjs';
import { CONTACT } from '../scripts/site.mjs';

const FP = Array.from({ length: 32 }, (_, i) => (i * 7 + 16).toString(16).toUpperCase().padStart(2, '0')).join(':');
const API = 'https://mong-api-abc123-du.a.run.app';
const PAGES_ENV = { SITE_SCOPE: 'pages', PRIVACY_OFFICER: '시험상호', POLICY_EFFECTIVE_DATE: '2026-12-17' };
const FULL_ENV = { APPLE_TEAM_ID: 'A1B2C3D4E5', ANDROID_CERT_SHA256: FP, APP_STORE_ID: '6739012345', API_ORIGIN: API, PRIVACY_OFFICER: '시험상호', POLICY_EFFECTIVE_DATE: '2026-12-17' };
const ORIGIN = 'https://mongmang.ink';

const dirs = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'web-recruit-'));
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
const pagesBuild = make(PAGES_ENV);
const fullBuild = make(FULL_ENV);
const main = (html) => /<main id="main">([\s\S]*?)<\/main>/.exec(html)[1];
const text = (html) => visibleText(html).replace(/\s+/g, ' ');
const ids = (html) => [...main(html).matchAll(/<section[^>]* id="([a-z-]+)"/g)].map((m) => m[1]);

describe('테스터 모집 페이지(/recruit · /en/recruit)', () => {
  for (const [scope, b] of [['pages', pagesBuild], ['full', fullBuild]]) {
    it(`${scope}: 한·영 절 구조가 같고 확인된 신청 폼·구글 그룹·처리방침 링크와 문의 메일이 있다`, () => {
      const ko = b.read('recruit/index.html');
      const en = b.read('en/recruit/index.html');
      expect(ids(ko)).toEqual(['top', 'steps', 'guide', 'eligibility', 'privacy', 'mungsil-world', 'contact']);
      expect(ids(en)).toEqual(ids(ko));

      const escapedForm = RECRUIT_FORM_URL.replace(/&/g, '&amp;');
      for (const [lang, html] of [['ko', ko], ['en', en]]) {
        expect(html, lang).toContain(`href="${escapedForm}"`);
        expect(html, lang).toContain(`href="${RECRUIT_GROUP_URL}"`);
        expect(html, lang).toContain(`<p class="mail">${CONTACT}</p>`);
        expect(html, lang).not.toContain('mailto:');
        // 허용된 외부 주소는 신청 폼과 구글 그룹 둘뿐
        const ext = [...html.matchAll(/\shref="(https?:\/\/[^"]+)"/g)]
          .map((m) => m[1])
          .filter((u) => !u.startsWith(ORIGIN));
        expect([...new Set(ext)].sort(), lang).toEqual([escapedForm, RECRUIT_GROUP_URL].sort());
      }

      const privacyKo = scope === 'pages' ? 'href="/privacy/"' : 'href="/privacy"';
      const privacyEn = scope === 'pages' ? 'href="/en/privacy/"' : 'href="/en/privacy"';
      expect(ko).toContain(privacyKo);
      expect(en).toContain(privacyEn);
    });
  }

  it('자리 표시({...}, [...])·지어낸 옵트인/피드백 링크·느낌표·이모지·보상 유도가 없다', () => {
    for (const f of ['recruit/index.html', 'en/recruit/index.html']) {
      const h = pagesBuild.read(f);
      const t = text(h);
      expect(t, f).not.toMatch(/\{[^}]+\}|\[[^\]]+\]/);
      expect(h, f).not.toMatch(/play\.google\.com\/apps\/testing/);
      expect(t, f).not.toMatch(/[!！]|\p{Extended_Pictographic}/u);
    }
    const koText = text(pagesBuild.read('recruit/index.html'));
    expect(koText).toContain('정식 출시 30일 뒤 지워요');
    expect(koText).toContain('14일 동안 앱을 지우지 말아 주세요');
    expect(koText).toContain('보상이나 별점, 스토어 리뷰 요청은 없어요');
    expect(koText).toContain('한 마디');

    const enText = text(pagesBuild.read('en/recruit/index.html'));
    expect(enText).toContain('30 days after the official launch');
    expect(enText).toContain('Do not uninstall the app for 14 days');
    expect(enText).toContain('We do not offer rewards or ask for ratings or store reviews');
  });

  it('허용 목록 밖 외부 주소가 모집 페이지에 들어오면 check()가 실패한다', () => {
    const o = tmp();
    build({ env: FULL_ENV, outDir: o });
    const p = join(o, 'recruit/index.html');
    const bad = readFileSync(p, 'utf8').replace(RECRUIT_GROUP_URL, 'https://evil.example/fake-group');
    const app = JSON.parse(readFileSync(join(ROOT, '../mobile/app.json'), 'utf8')).expo;
    const v = {
      team: 'A1B2C3D4E5',
      origin: ORIGIN,
      apiOrigin: API,
      iosBundle: app.ios.bundleIdentifier,
      androidPackage: app.android.package,
      firebaseJson: readFirebaseJson(join(ROOT, 'firebase.json')),
      scope: 'full',
      mode: 'prelaunch',
    };
    const orig = readFileSync(p, 'utf8');
    expect(() => check(o, v)).not.toThrow();
    writeFileSync(p, bad);
    try {
      expect(() => check(o, v)).toThrow(/허용 밖 외부 주소/);
    } finally {
      writeFileSync(p, orig);
    }
  });
});
