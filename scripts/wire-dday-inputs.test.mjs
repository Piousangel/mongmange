// scripts/wire-dday-inputs.mjs 단위·임시 복사본 통합 테스트.
// 실행: node --test scripts/wire-dday-inputs.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runPreflight } from './rc1-preflight.mjs';
import {
  checkDdayInputs,
  parseWireDdayArgs,
  validateAscAppId,
  validateEffectiveDate,
  validateEmail,
  validateHttpsUrl,
  validatePrivacyOfficer,
  wireDdayInputs,
} from './wire-dday-inputs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts/wire-dday-inputs.mjs');

const VALID_INPUTS = {
  teamId: 'K7M9P2Q4R8',
  ascAppId: '6741928305',
  privacyOfficer: '행복가게',
  effectiveDate: '2026-12-26',
  contactEmail: 'hello@mongmang.ink',
  privacyUrl: 'https://mongmang.ink/privacy',
  supportUrl: 'https://mongmang.ink',
  appleId: 'owner@mongmang.ink',
};

function makeTempCopy(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'mong-wire-dday-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const files = [
    'apps/mobile/app.json',
    'apps/mobile/eas.json',
    'apps/mobile/package.json',
    'apps/mobile/plugins',
    'apps/mobile/targets/widget/expo-target.config.js',
    'apps/mobile/targets/widget/PrivacyInfo.xcprivacy',
    'apps/mobile/assets/brand-v5',
    'apps/mobile/assets/icon.png',
    'apps/mobile/assets/android-icon-foreground.png',
    'apps/mobile/assets/android-icon-background.png',
    'apps/mobile/assets/android-icon-monochrome.png',
    'apps/mobile/assets/favicon.png',
    'apps/mobile/assets/notification-icon.png',
    'docs/release/privacy-policy-tester.ko.md',
    'docs/release/privacy-policy-tester.en.md',
    'docs/release/privacy-policy.ko.md',
    'docs/release/privacy-policy.en.md',
    'docs/release/store-listing.md',
    'docs/release/store-assets/play-icon-512.png',
    'docs/release/store-assets/play-feature-1024x500.png',
    'docs/release/store-assets/screens',
    'docs/design/concept-v3/lexicon-v0/ko-sample.json',
    'docs/design/concept-v3/lexicon-v0/en-sample.json',
    'docs/design/concept-v3/lexicon-v0/rules-v0.json',
    'docs/ops/crisis-resources.v1.json',
    'packages/core/src/v3/data/ko-lex.json',
    'packages/core/src/v3/data/en-lex.json',
    'packages/core/src/v3/data/rules-v0.json',
    'packages/core/src/v3/data/crisis-resources.v1.json',
  ];
  for (const rel of files) {
    const src = path.join(ROOT, rel);
    const dst = path.join(dir, rel);
    mkdirSync(path.dirname(dst), { recursive: true });
    cpSync(src, dst, { recursive: true });
  }
  return dir;
}

describe('입력값 형식·인젝션 차단 검증', () => {
  it('ASC App ID는 6~12자리 순수 숫자(비자리표시자)만 허용한다', () => {
    assert.equal(validateAscAppId('6741928305').ok, true);
    for (const bad of ['', '12345', '1234567890', '0000000000', '67419A8305', '6741928305<script>']) {
      assert.equal(validateAscAppId(bad).ok, false, `거부해야 함: ${bad}`);
    }
  });

  it('이메일·URL·보호책임자는 HTML/JS 인젝션 문자와 자리표시자를 모두 차단한다', () => {
    assert.equal(validateEmail('hello@mongmang.ink').ok, true);
    assert.equal(validateEmail('bad@example.com').ok, false);
    assert.equal(validateEmail('a"b@mongmang.ink').ok, false);
    assert.equal(validateEmail('<script>@mongmang.ink').ok, false);

    assert.equal(validateHttpsUrl('https://mongmang.ink/privacy').ok, true);
    assert.equal(validateHttpsUrl('http://mongmang.ink/privacy').ok, false);
    assert.equal(validateHttpsUrl('javascript:alert(1)').ok, false);
    assert.equal(validateHttpsUrl('https://mongmang.ink/privacy?x=<script>').ok, false);

    assert.equal(validatePrivacyOfficer('행복가게').ok, true);
    assert.equal(validatePrivacyOfficer('Haengbok Studio').ok, true);
    for (const bad of [
      '',
      'a',
      '[성명 또는 상호 — 오너 기입]',
      'TBD',
      '<script>alert(1)</script>',
      '행복가게" onclick="x',
      '행복가게;rm -rf /',
      '행복가게\\n주입',
      'Haengbok\\Studio',
    ]) {
      assert.equal(validatePrivacyOfficer(bad).ok, false, `거부해야 함: ${bad}`);
    }

    assert.equal(validateEmail('hello\\bad@mongmang.ink').ok, false);
    assert.equal(validateHttpsUrl('https://mongmang.ink/privacy\\evil').ok, false);
    assert.equal(validateAscAppId('674192\\8305').ok, false);

    assert.equal(validateEffectiveDate('2026-12-26').ok, true);
    assert.equal(validateEffectiveDate('2026-02-30').ok, false);
    assert.equal(validateEffectiveDate('2026-12-26<br>').ok, false);
    assert.equal(validateEffectiveDate('2026-12-26\\x').ok, false);
  });

  it('CLI 인자 충돌(--check + --apply 등)과 모르는 인자를 거부한다', () => {
    assert.ok(parseWireDdayArgs(['--check', '--apply']).error);
    assert.ok(parseWireDdayArgs(['--dry-run', '--apply']).error);
    assert.ok(parseWireDdayArgs(['--unknown']).error);
    assert.ok(parseWireDdayArgs(['--team-id']).error);
  });
});

describe('실저장소 무변경(--check / --dry-run) 및 임시 복사본 전량 치환(--apply)', () => {
  it('실저장소 --check는 현재 미기입 공란(개인정보 4칸·Team ID·ASC ID·스토어 9절 4칸)을 정확히 검출한다', () => {
    const report = checkDdayInputs(ROOT);
    assert.equal(report.ok, false);
    assert.equal(report.privacyMissingCount, 4);
    assert.equal(report.testflightMissingCount, 3);
    assert.equal(report.storeListingMissingCount, 4);
  });

  it('실저장소 --dry-run은 파일을 전혀 건드리지 않고 치환 후 잔여 공란 0건을 검증한다', () => {
    const beforeFiles = [
      'apps/mobile/app.json',
      'apps/mobile/eas.json',
      'docs/release/privacy-policy-tester.ko.md',
      'docs/release/privacy-policy-tester.en.md',
      'docs/release/store-listing.md',
    ].map((rel) => [rel, readFileSync(path.join(ROOT, rel), 'utf8')]);

    const res = wireDdayInputs({ rootDir: ROOT, ...VALID_INPUTS, apply: false });
    assert.equal(res.ok, true, res.errors.join('\n'));
    assert.equal(res.mode, 'dry-run');
    assert.equal(res.changed, true);
    assert.equal(res.filesChanged.length, 5);
    assert.deepEqual(res.remainingAfter, []);
    assert.equal(res.propagation?.ok, true);

    for (const [rel, before] of beforeFiles) {
      assert.equal(readFileSync(path.join(ROOT, rel), 'utf8'), before, `dry-run 중 파일 변경 금지: ${rel}`);
    }
  });

  it('임시 복사본 --apply 후 잔여 공란 0건 · 멱등 재실행 · rc1-preflight --target testflight 7/7 PASS를 달성한다', (t) => {
    const dir = makeTempCopy(t);
    const applied = wireDdayInputs({ rootDir: dir, ...VALID_INPUTS, apply: true });
    assert.equal(applied.ok, true, applied.errors.join('\n'));
    assert.equal(applied.changed, true);
    assert.equal(applied.filesChanged.length, 5);
    assert.deepEqual(applied.remainingAfter, []);

    // 재감사 시 잔여 공란 0건
    const afterCheck = checkDdayInputs(dir);
    assert.equal(afterCheck.ok, true, afterCheck.errors.join('\n'));
    assert.equal(afterCheck.missingCount, 0);

    // 멱등성 확인
    const second = wireDdayInputs({ rootDir: dir, ...VALID_INPUTS, apply: true });
    assert.equal(second.ok, true);
    assert.equal(second.changed, false);
    assert.deepEqual(second.filesChanged, []);

    // 실제 파일 내용 확인
    const easJson = JSON.parse(readFileSync(path.join(dir, 'apps/mobile/eas.json'), 'utf8'));
    assert.equal(easJson.submit['closed-test'].ios.appleTeamId, VALID_INPUTS.teamId);
    assert.equal(easJson.submit['closed-test'].ios.ascAppId, VALID_INPUTS.ascAppId);
    assert.equal(easJson.submit['closed-test'].ios.appleId, VALID_INPUTS.appleId);
    assert.equal(easJson.submit.production.ios.ascAppId, VALID_INPUTS.ascAppId);

    const testerKo = readFileSync(path.join(dir, 'docs/release/privacy-policy-tester.ko.md'), 'utf8');
    assert.match(testerKo, /2026년 12월 26일/);
    assert.match(testerKo, /행복가게/);
    assert.doesNotMatch(testerKo, /\[.*오너 기입.*\]/);

    const testerEn = readFileSync(path.join(dir, 'docs/release/privacy-policy-tester.en.md'), 'utf8');
    assert.match(testerEn, /December 26, 2026/);
    assert.match(testerEn, /행복가게/);
    assert.doesNotMatch(testerEn, /\[.*owner to fill.*\]/);

    // RC1 TestFlight Day-0 preflight 7/7 PASS까지 교차 검증
    const preflight = runPreflight(dir, { target: 'testflight' });
    assert.equal(
      preflight.ok,
      true,
      preflight.results.flatMap((r) => r.errors).join('\n'),
    );
    assert.equal(preflight.results.length, 7);
  });

  it('잘못된 값으로 --apply를 호출해도 임시 복사본 파일은 단 1바이트도 변경되지 않는다', (t) => {
    const dir = makeTempCopy(t);
    const beforeApp = readFileSync(path.join(dir, 'apps/mobile/app.json'), 'utf8');
    const beforeKo = readFileSync(path.join(dir, 'docs/release/privacy-policy-tester.ko.md'), 'utf8');

    const bad = wireDdayInputs({
      rootDir: dir,
      ...VALID_INPUTS,
      teamId: 'BADTEAM',
      privacyOfficer: '<script>alert(1)</script>',
      apply: true,
    });
    assert.equal(bad.ok, false);
    assert.equal(bad.changed, false);
    assert.equal(readFileSync(path.join(dir, 'apps/mobile/app.json'), 'utf8'), beforeApp);
    assert.equal(readFileSync(path.join(dir, 'docs/release/privacy-policy-tester.ko.md'), 'utf8'), beforeKo);
  });

  it('CLI --check --json 및 --dry-run --json 종료 코드가 규격대로 동작한다', () => {
    let checkCode = 0;
    try {
      execFileSync(process.execPath, [SCRIPT, '--check', '--json'], { encoding: 'utf8' });
    } catch (e) {
      checkCode = e.status;
      const parsed = JSON.parse(e.stdout);
      assert.equal(parsed.ok, false);
      assert.equal(parsed.privacyMissingCount, 4);
    }
    assert.equal(checkCode, 1);

    const out = execFileSync(
      process.execPath,
      [
        SCRIPT,
        '--team-id',
        VALID_INPUTS.teamId,
        '--asc-app-id',
        VALID_INPUTS.ascAppId,
        '--privacy-officer',
        VALID_INPUTS.privacyOfficer,
        '--effective-date',
        VALID_INPUTS.effectiveDate,
        '--dry-run',
        '--json',
      ],
      { encoding: 'utf8' },
    );
    const dry = JSON.parse(out);
    assert.equal(dry.ok, true);
    assert.equal(dry.mode, 'dry-run');
    assert.deepEqual(dry.remainingAfter, []);
  });
});
