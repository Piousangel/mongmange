// Apple Team ID 주입·검증 유틸(scripts/apply-apple-team-id.mjs) 단위·변이 시험:
// ① 10자리 영대문자·숫자 형식·자리표시자 차단 ② 기본 --dry-run 무변경 + 위젯 전파 검증
// ③ 격리 임시 디렉터리에서 --apply 실제 갱신·재검증 ④ 잘못된 값·충돌 설정·플러그인 순서 위반 시 파일 무변경 보장
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import {
  applyAppleTeamId,
  looksPlaceholder,
  parseApplyTeamIdArgs,
  validateAppleTeamId,
  verifyAppleTeamIdPropagation,
} from './apply-apple-team-id.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = fileURLToPath(new URL('./apply-apple-team-id.mjs', import.meta.url));
const VALID_TEAM = 'Q7H2K9M4TZ';
const ALT_TEAM = 'M8N3P5R2VW';

function makeTempRepo() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'mong-team-id-'));
  mkdirSync(path.join(dir, 'apps/mobile/plugins'), { recursive: true });
  mkdirSync(path.join(dir, 'apps/mobile/targets/widget'), { recursive: true });
  cpSync(path.join(ROOT, 'apps/mobile/app.json'), path.join(dir, 'apps/mobile/app.json'));
  cpSync(path.join(ROOT, 'apps/mobile/plugins'), path.join(dir, 'apps/mobile/plugins'), { recursive: true });
  cpSync(path.join(ROOT, 'apps/mobile/targets/widget'), path.join(dir, 'apps/mobile/targets/widget'), { recursive: true });
  return dir;
}

describe('validateAppleTeamId & looksPlaceholder', () => {
  it('유효한 10자리 영대문자·숫자(앞뒤 공백 허용)는 통과한다', () => {
    const r = validateAppleTeamId(`  ${VALID_TEAM} \n`);
    assert.equal(r.ok, true);
    assert.equal(r.teamId, VALID_TEAM);
    assert.equal(r.reason, 'ok');
    assert.equal(looksPlaceholder(VALID_TEAM), false);
  });

  it('빈 값·길이 오차·소문자·특수문자·자리표시자를 모두 차단한다', () => {
    assert.equal(validateAppleTeamId('').reason, 'empty');
    assert.equal(validateAppleTeamId('   ').reason, 'empty');
    for (const badFormat of ['Q7H2K9M4T', 'Q7H2K9M4TZX', 'q7h2k9m4tz', 'Q7H2K-M4TZ', 'Q7H2K M4TZ']) {
      const r = validateAppleTeamId(badFormat);
      assert.equal(r.ok, false, badFormat);
      assert.equal(r.reason, 'format', badFormat);
    }
    for (const ph of ['XXXXXXXXXX', '0000000000', '1234567890', 'ABCDEFGHIJ', 'TEAMID1234', 'EXAMPLE123', 'CHANGEME12', 'TODO123456']) {
      const r = validateAppleTeamId(ph);
      assert.equal(r.ok, false, ph);
      assert.equal(r.reason, 'placeholder', ph);
    }
  });
});

describe('parseApplyTeamIdArgs', () => {
  it('위치 인자·--team-id·--apply·--dry-run·--json·--root 조합을 해석한다', () => {
    const d = parseApplyTeamIdArgs([VALID_TEAM]);
    assert.equal(d.teamId, VALID_TEAM);
    assert.equal(d.apply, false);
    assert.equal(d.dryRun, true);

    const a = parseApplyTeamIdArgs(['--team-id', VALID_TEAM, '--apply', '--json']);
    assert.equal(a.teamId, VALID_TEAM);
    assert.equal(a.apply, true);
    assert.equal(a.dryRun, false);
    assert.equal(a.json, true);

    const eq = parseApplyTeamIdArgs([`--team-id=${VALID_TEAM}`, '--dry-run', '--root=/tmp/x']);
    assert.equal(eq.teamId, VALID_TEAM);
    assert.equal(eq.apply, false);
    assert.equal(eq.rootDir, path.resolve('/tmp/x'));
  });

  it('누락·충돌(--apply + --dry-run)·중복 Team ID·빈/공백 옵션값·모르는 인자를 거부한다', () => {
    assert.match(parseApplyTeamIdArgs([]).error, /Team ID/);
    assert.match(parseApplyTeamIdArgs(['   ']).error, /Team ID/);
    assert.match(parseApplyTeamIdArgs([VALID_TEAM, '--apply', '--dry-run']).error, /함께 쓸 수 없습니다/);
    assert.match(parseApplyTeamIdArgs([VALID_TEAM, ALT_TEAM]).error, /중복/);
    assert.match(parseApplyTeamIdArgs(['--unknown']).error, /모르는 인자/);
    assert.match(parseApplyTeamIdArgs(['--team-id']).error, /값이 없습니다/);
    assert.match(parseApplyTeamIdArgs(['--team-id=']).error, /값이 없습니다/);
    assert.match(parseApplyTeamIdArgs(['--team-id', '   ']).error, /값이 없습니다/);
    assert.match(parseApplyTeamIdArgs([VALID_TEAM, '--root=']).error, /경로가 없습니다/);
    assert.match(parseApplyTeamIdArgs([VALID_TEAM, '--root', '']).error, /경로가 없습니다/);
    assert.match(parseApplyTeamIdArgs([VALID_TEAM, '--root', '   ']).error, /경로가 없습니다/);
  });
});

describe('applyAppleTeamId & verifyAppleTeamIdPropagation', () => {
  it('실저장소 dry-run: 디스크를 건드리지 않고 closed-test(TestFlight)·production 위젯 전파를 통과한다', () => {
    const before = readFileSync(path.join(ROOT, 'apps/mobile/app.json'), 'utf8');
    const report = applyAppleTeamId({ rootDir: ROOT, teamId: VALID_TEAM, apply: false });
    const after = readFileSync(path.join(ROOT, 'apps/mobile/app.json'), 'utf8');

    assert.equal(after, before);
    assert.equal(report.ok, true, report.errors.join('\n'));
    assert.equal(report.mode, 'dry-run');
    assert.equal(report.changed, true);
    assert.equal(report.previousTeamId, '');
    assert.equal(report.teamId, VALID_TEAM);
    assert.equal(report.propagation.resolvedIosAppleTeamId, VALID_TEAM);
    assert.equal(report.propagation.bundleIdentifier, 'com.piousangel.mongmange');
    assert.equal(report.propagation.widgetBundleIdentifier, 'com.piousangel.mongmange.widget');
    assert.deepEqual(report.propagation.widgetAppGroups, ['group.com.piousangel.mongmange']);
    assert.equal(report.propagation.widgetDeploymentTarget, '16.4');
    assert.equal(report.propagation.closedTestStrippedLinks, true);
    assert.equal(report.propagation.productionPropagated, true);
  });

  it('임시 저장소 --apply: app.json withAppLinks.appleTeamId만 갱신하고 재적용 시 changed=false로 멱등 동작한다', () => {
    const tmp = makeTempRepo();
    try {
      const first = applyAppleTeamId({ rootDir: tmp, teamId: VALID_TEAM, apply: true });
      assert.equal(first.ok, true, first.errors.join('\n'));
      assert.equal(first.mode, 'apply');
      assert.equal(first.changed, true);

      const saved = JSON.parse(readFileSync(path.join(tmp, 'apps/mobile/app.json'), 'utf8'));
      const entry = saved.expo.plugins.find((p) => Array.isArray(p) && p[0] === './plugins/withAppLinks');
      assert.equal(entry[1].appleTeamId, VALID_TEAM);
      assert.equal(saved.expo.ios.appleTeamId, undefined);

      // 같은 값 재적용 시 멱등
      const second = applyAppleTeamId({ rootDir: tmp, teamId: VALID_TEAM, apply: true });
      assert.equal(second.ok, true);
      assert.equal(second.changed, false);
      assert.equal(second.previousTeamId, VALID_TEAM);

      // 다른 값으로 교체도 정상
      const third = applyAppleTeamId({ rootDir: tmp, teamId: ALT_TEAM, apply: true });
      assert.equal(third.ok, true);
      assert.equal(third.changed, true);
      assert.equal(third.previousTeamId, VALID_TEAM);
      assert.equal(third.propagation.resolvedIosAppleTeamId, ALT_TEAM);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('변이 탐지: 잘못된 Team ID·최상위 ios.appleTeamId 중복·플러그인 순서 위반 시 --apply여도 파일을 쓰지 않는다', () => {
    const tmp = makeTempRepo();
    try {
      const appPath = path.join(tmp, 'apps/mobile/app.json');
      const original = readFileSync(appPath, 'utf8');

      // 1) 자리표시자 Team ID → 실패 + 무변경
      const badTeam = applyAppleTeamId({ rootDir: tmp, teamId: 'TEAMID1234', apply: true });
      assert.equal(badTeam.ok, false);
      assert.equal(readFileSync(appPath, 'utf8'), original);

      // 2) 최상위 ios.appleTeamId 직접 선언 → 실패 + 무변경
      const withTopLevel = JSON.parse(original);
      withTopLevel.expo.ios.appleTeamId = ALT_TEAM;
      writeFileSync(appPath, `${JSON.stringify(withTopLevel, null, 2)}\n`);
      const topLevelRes = applyAppleTeamId({ rootDir: tmp, teamId: VALID_TEAM, apply: true });
      assert.equal(topLevelRes.ok, false);
      assert.ok(topLevelRes.errors.some((e) => /expo\.ios\.appleTeamId/.test(e)), topLevelRes.errors.join('\n'));
      const afterTopLevel = JSON.parse(readFileSync(appPath, 'utf8'));
      const linksProps = afterTopLevel.expo.plugins.find((p) => Array.isArray(p) && p[0] === './plugins/withAppLinks')[1];
      assert.equal(linksProps.appleTeamId, '');

      // 3) withAppLinks가 @bacons/apple-targets 뒤로 밀리면 위젯 서명 전파 실패
      const badOrder = JSON.parse(original);
      const plugins = badOrder.expo.plugins;
      const idx = plugins.findIndex((p) => Array.isArray(p) && p[0] === './plugins/withAppLinks');
      const [item] = plugins.splice(idx, 1);
      plugins.push(item);
      const orderCheck = verifyAppleTeamIdPropagation(tmp, badOrder, VALID_TEAM);
      assert.equal(orderCheck.ok, false);
      assert.ok(orderCheck.errors.some((e) => /@bacons\/apple-targets보다 앞/.test(e)), orderCheck.errors.join('\n'));

      // 4) 비정상 withAppLinks 항목 형식(배열 props · 원시값/null props · 3원소 튜플) → --apply여도 거부 및 디스크 무변경
      for (const malformedEntry of [
        ['./plugins/withAppLinks', ['unexpected-array-props']],
        ['./plugins/withAppLinks', 'primitive-props'],
        ['./plugins/withAppLinks', 123],
        ['./plugins/withAppLinks', null],
        ['./plugins/withAppLinks', { appleTeamId: '' }, 'extra-third-item'],
      ]) {
        const malformed = JSON.parse(original);
        const mIdx = malformed.expo.plugins.findIndex((p) => Array.isArray(p) && p[0] === './plugins/withAppLinks');
        malformed.expo.plugins[mIdx] = malformedEntry;
        const rawMalformed = `${JSON.stringify(malformed, null, 2)}\n`;
        writeFileSync(appPath, rawMalformed);

        const res = applyAppleTeamId({ rootDir: tmp, teamId: VALID_TEAM, apply: true });
        assert.equal(res.ok, false, JSON.stringify(malformedEntry));
        assert.ok(res.errors.some((e) => /withAppLinks/.test(e)), res.errors.join('\n'));
        assert.equal(readFileSync(appPath, 'utf8'), rawMalformed);

        const propRes = verifyAppleTeamIdPropagation(tmp, malformed, VALID_TEAM);
        assert.equal(propRes.ok, false, JSON.stringify(malformedEntry));
        assert.ok(propRes.errors.some((e) => /withAppLinks/.test(e)), propRes.errors.join('\n'));
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('CLI: dry-run --json은 종료 코드 0, 잘못된 인자·빈 옵션값은 2, 잘못된 Team ID는 1을 반환한다', () => {
    const okRun = spawnSync(process.execPath, [CLI, VALID_TEAM, '--json'], { encoding: 'utf8', timeout: 10_000 });
    assert.equal(okRun.status, 0, okRun.stderr || okRun.stdout);
    const parsed = JSON.parse(okRun.stdout);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.mode, 'dry-run');
    assert.equal(parsed.propagation.resolvedIosAppleTeamId, VALID_TEAM);

    for (const badArgs of [
      [VALID_TEAM, '--apply', '--dry-run'],
      [VALID_TEAM, '--root='],
      [VALID_TEAM, '--root', '   '],
      ['--team-id='],
    ]) {
      const badArg = spawnSync(process.execPath, [CLI, ...badArgs], { encoding: 'utf8', timeout: 10_000 });
      assert.equal(badArg.status, 2, badArgs.join(' '));
    }

    const badTeam = spawnSync(process.execPath, [CLI, '1234567890', '--json'], { encoding: 'utf8', timeout: 10_000 });
    assert.equal(badTeam.status, 1);
    assert.equal(JSON.parse(badTeam.stdout).ok, false);
  });
});
