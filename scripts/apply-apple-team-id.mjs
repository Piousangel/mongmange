#!/usr/bin/env node
// Apple Team ID(10자리 영대문자·숫자) 안전 검증·드라이런·적용 유틸.
// 기본값은 --dry-run(디스크 무변경). --apply 지정 시에만 apps/mobile/app.json의 withAppLinks.appleTeamId를 갱신하고
// closed-test(TestFlight)·production iOS 플러그인 체인 + 위젯 타깃 전파까지 일괄 검증한다.
// 순수 Node 내장만 사용(네트워크 0 · 외부 의존성 0).
// 사용: node scripts/apply-apple-team-id.mjs <TEAM_ID> [--apply | --dry-run] [--json] [--root <dir>]
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXPECTED_BUNDLE_ID = 'com.piousangel.mongmange';
const EXPECTED_APP_GROUP = 'group.com.piousangel.mongmange';
const EXPECTED_WIDGET_BUNDLE_SUFFIX = '.widget';
const EXPECTED_WIDGET_DEPLOYMENT_TARGET = '16.4';
const APP_GROUPS_KEY = 'com.apple.security.application-groups';

export const APPLE_TEAM_ID_RE = /^[A-Z0-9]{10}$/;

/** withAppLinks.js · apps/web-static/scripts/build.mjs와 동일한 자리표시자 판별 규칙 */
export function looksPlaceholder(value) {
  const c = String(value ?? '').replace(/:/g, '').toUpperCase();
  const distinct = new Set(c).size;
  if (distinct <= 1 || (c.length >= 32 && distinct < 4)) return true;
  const SEQ = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (c.length >= 6 && (SEQ.includes(c) || '9876543210'.includes(c) || '1234567890'.includes(c))) return true;
  return /^(X+|TEAMID.*|EXAMPLE.*|PLACEHOLDER.*|TODO.*|CHANGEME.*)$/.test(c);
}

/** Apple Team ID 형식·자리표시자 검증(앞뒤 공백 제거 후 대문자·숫자 10자) */
export function validateAppleTeamId(raw) {
  const teamId = String(raw ?? '').trim();
  if (!teamId) {
    return {
      ok: false,
      teamId: '',
      reason: 'empty',
      error: 'appleTeamId가 비어 있음(Apple Developer → Membership 10자리 영대문자·숫자 필요)',
    };
  }
  if (!APPLE_TEAM_ID_RE.test(teamId)) {
    return {
      ok: false,
      teamId,
      reason: 'format',
      error: 'appleTeamId 형식이 올바르지 않음(대문자·숫자 10자, ^[A-Z0-9]{10}$)',
    };
  }
  if (looksPlaceholder(teamId)) {
    return {
      ok: false,
      teamId,
      reason: 'placeholder',
      error: 'appleTeamId가 자리표시자 값으로 판별됨(실제 Apple Developer Membership Team ID 필요)',
    };
  }
  return { ok: true, teamId, reason: 'ok', error: null };
}

function findPluginIndex(plugins, name) {
  if (!Array.isArray(plugins)) return -1;
  return plugins.findIndex((p) => p === name || (Array.isArray(p) && p[0] === name));
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Expo 플러그인 항목이 문자열 또는 1~2원소 튜플([name] | [name, plainObject])인지 검증 */
function parsePluginEntryProps(entry, name) {
  if (typeof entry === 'string') {
    return { ok: true, props: {}, error: null };
  }
  if (!Array.isArray(entry) || entry.length < 1 || entry.length > 2) {
    return {
      ok: false,
      props: null,
      error: `apps/mobile/app.json plugins의 ${name} 항목 형식이 올바르지 않음(문자열 또는 1~2원소 [이름, 객체] 튜플이어야 함)`,
    };
  }
  if (entry.length === 1 || entry[1] === undefined) {
    return { ok: true, props: {}, error: null };
  }
  if (!isPlainObject(entry[1])) {
    return {
      ok: false,
      props: null,
      error: `apps/mobile/app.json plugins의 ${name} props는 일반 객체여야 함(배열·원시값·null 불가)`,
    };
  }
  return { ok: true, props: entry[1], error: null };
}

function loadCjsFresh(filePath) {
  const req = createRequire(import.meta.url);
  const resolved = req.resolve(filePath);
  delete req.cache[resolved];
  return req(resolved);
}

/**
 * apps/mobile/app.json + plugins(withClosedTest · withAppLinks · withLauncherName) + targets/widget/expo-target.config.js를
 * 실제 실행해 appleTeamId 전파·위젯 번들/App Group·TestFlight 필수 plist/PrivacyInfo 정합성을 검증한다.
 */
export function verifyAppleTeamIdPropagation(rootDir, appJson, teamIdOverride = '') {
  const errors = [];
  const expo = appJson?.expo;
  if (!expo || typeof expo !== 'object') {
    return {
      ok: false,
      teamId: '',
      resolvedIosAppleTeamId: null,
      bundleIdentifier: null,
      widgetBundleIdentifier: null,
      widgetAppGroups: [],
      widgetDeploymentTarget: null,
      closedTestStrippedLinks: false,
      productionPropagated: false,
      errors: ['apps/mobile/app.json에 expo 객체가 없음'],
    };
  }

  const plugins = Array.isArray(expo.plugins) ? expo.plugins : [];
  const idxClosed = findPluginIndex(plugins, './plugins/withClosedTest');
  const idxAppLinks = findPluginIndex(plugins, './plugins/withAppLinks');
  const idxLauncher = findPluginIndex(plugins, './plugins/withLauncherName');
  const idxAppleTargets = findPluginIndex(plugins, '@bacons/apple-targets');

  if (idxClosed < 0) errors.push('app.json plugins에 ./plugins/withClosedTest 누락');
  if (idxAppLinks < 0) errors.push('app.json plugins에 ./plugins/withAppLinks 누락');
  if (idxLauncher < 0) errors.push('app.json plugins에 ./plugins/withLauncherName 누락');
  if (idxAppleTargets < 0) errors.push('app.json plugins에 @bacons/apple-targets 누락');
  if (idxClosed >= 0 && idxAppLinks >= 0 && !(idxClosed < idxAppLinks)) {
    errors.push('withClosedTest는 withAppLinks보다 앞에 있어야 closed-test 링크 제거가 동작함');
  }
  if (idxAppLinks >= 0 && idxAppleTargets >= 0 && !(idxAppLinks < idxAppleTargets)) {
    errors.push('withAppLinks는 @bacons/apple-targets보다 앞에 있어야 appleTeamId가 위젯 서명에 전파됨');
  }

  if (expo.ios?.appleTeamId !== undefined && String(expo.ios.appleTeamId).trim() !== '') {
    errors.push('app.json expo.ios.appleTeamId를 직접 두지 말고 plugins ./plugins/withAppLinks props 한 곳에만 둬야 함');
  }

  let appLinksProps = {};
  if (idxAppLinks >= 0) {
    const parsedEntry = parsePluginEntryProps(plugins[idxAppLinks], './plugins/withAppLinks');
    if (!parsedEntry.ok) errors.push(parsedEntry.error);
    else appLinksProps = parsedEntry.props;
  }
  const effectiveRaw = teamIdOverride !== '' ? teamIdOverride : appLinksProps.appleTeamId;
  const teamCheck = validateAppleTeamId(effectiveRaw);
  if (!teamCheck.ok) {
    errors.push(teamCheck.error);
  }

  const pluginPaths = {
    withClosedTest: path.join(rootDir, 'apps/mobile/plugins/withClosedTest.js'),
    withAppLinks: path.join(rootDir, 'apps/mobile/plugins/withAppLinks.js'),
    withLauncherName: path.join(rootDir, 'apps/mobile/plugins/withLauncherName.js'),
    widgetTarget: path.join(rootDir, 'apps/mobile/targets/widget/expo-target.config.js'),
  };
  for (const [key, full] of Object.entries(pluginPaths)) {
    if (!existsSync(full)) {
      errors.push(`필수 파일 누락(${key}): ${path.relative(rootDir, full)}`);
    }
  }

  let resolvedIosAppleTeamId = null;
  let bundleIdentifier = expo.ios?.bundleIdentifier ?? null;
  let widgetBundleIdentifier = null;
  let widgetAppGroups = [];
  let widgetDeploymentTarget = null;
  let closedTestStrippedLinks = false;
  let productionPropagated = false;

  if (errors.length === 0) {
    try {
      const withClosedTest = loadCjsFresh(pluginPaths.withClosedTest);
      const withAppLinks = loadCjsFresh(pluginPaths.withAppLinks);
      const withLauncherName = loadCjsFresh(pluginPaths.withLauncherName);
      const widgetTargetFn = loadCjsFresh(pluginPaths.widgetTarget);

      const closedEnv = {
        EAS_BUILD: 'true',
        EAS_BUILD_PROFILE: 'closed-test',
        EAS_BUILD_PLATFORM: 'ios',
        MONG_CLOSED_TEST: '1',
      };
      const baseExpo = structuredClone(expo);
      const afterClosed = withClosedTest(baseExpo, { env: closedEnv });
      const afterLinks = withAppLinks(afterClosed, {
        ...appLinksProps,
        appleTeamId: teamCheck.teamId,
        env: closedEnv,
      });
      const resolvedClosed = withLauncherName(afterLinks, { env: closedEnv });

      resolvedIosAppleTeamId = resolvedClosed.ios?.appleTeamId ?? null;
      bundleIdentifier = resolvedClosed.ios?.bundleIdentifier ?? null;
      closedTestStrippedLinks = (resolvedClosed.ios?.associatedDomains ?? []).length === 0;

      if (bundleIdentifier !== EXPECTED_BUNDLE_ID) {
        errors.push(`closed-test iOS bundleIdentifier 불일치: ${String(bundleIdentifier)} (기대 ${EXPECTED_BUNDLE_ID})`);
      }
      if (resolvedIosAppleTeamId !== teamCheck.teamId) {
        errors.push(`closed-test iOS appleTeamId 전파 실패: 결과=${String(resolvedIosAppleTeamId)}, 기대=${teamCheck.teamId}`);
      }
      if (!closedTestStrippedLinks) {
        errors.push('closed-test iOS에서 associatedDomains가 제거되지 않음(AASA 미배포 상태 업로드 차단 위험)');
      }
      if (resolvedClosed.extra?.closedTest !== true) {
        errors.push('closed-test iOS에서 extra.closedTest=true 누락');
      }
      if (resolvedClosed.ios?.infoPlist?.ITSAppUsesNonExemptEncryption !== false) {
        errors.push('closed-test iOS에서 ITSAppUsesNonExemptEncryption=false 누락');
      }
      const enPhotoDesc = resolvedClosed.ios?.infoPlist?.NSPhotoLibraryAddUsageDescription;
      if (typeof enPhotoDesc !== 'string' || enPhotoDesc.trim().length < 5) {
        errors.push('closed-test iOS 영문 NSPhotoLibraryAddUsageDescription 누락');
      }
      const koPhotoDesc = resolvedClosed.locales?.ko?.ios?.NSPhotoLibraryAddUsageDescription;
      if (typeof koPhotoDesc !== 'string' || koPhotoDesc.trim().length < 5) {
        errors.push('closed-test iOS 한국어 NSPhotoLibraryAddUsageDescription 누락(withLauncherName)');
      }
      if (resolvedClosed.locales?.ko?.ios?.CFBundleDisplayName !== '몽망이 키우기') {
        errors.push(`closed-test iOS 한국어 CFBundleDisplayName 불일치: ${String(resolvedClosed.locales?.ko?.ios?.CFBundleDisplayName)}`);
      }
      if (resolvedClosed.ios?.privacyManifests?.NSPrivacyTracking !== false) {
        errors.push('closed-test iOS 플러그인 체인 후 privacyManifests가 훼손됨');
      }

      const appGroupPlist = resolvedClosed.ios?.infoPlist?.MongAppGroup;
      const appGroupEnt = resolvedClosed.ios?.entitlements?.[APP_GROUPS_KEY] ?? [];
      if (appGroupPlist !== EXPECTED_APP_GROUP) {
        errors.push(`ios.infoPlist.MongAppGroup 불일치: ${String(appGroupPlist)} (기대 ${EXPECTED_APP_GROUP})`);
      }
      if (!Array.isArray(appGroupEnt) || !appGroupEnt.includes(EXPECTED_APP_GROUP)) {
        errors.push(`ios.entitlements App Group에 ${EXPECTED_APP_GROUP} 누락`);
      }

      const widgetCfg = typeof widgetTargetFn === 'function' ? widgetTargetFn(resolvedClosed) : widgetTargetFn;
      const rawWidgetSuffix = widgetCfg?.bundleIdentifier ?? '';
      widgetDeploymentTarget = widgetCfg?.deploymentTarget ?? null;
      widgetAppGroups = Array.isArray(widgetCfg?.entitlements?.[APP_GROUPS_KEY]) ? widgetCfg.entitlements[APP_GROUPS_KEY] : [];
      widgetBundleIdentifier =
        bundleIdentifier && typeof rawWidgetSuffix === 'string' && rawWidgetSuffix.startsWith('.')
          ? `${bundleIdentifier}${rawWidgetSuffix}`
          : rawWidgetSuffix || null;

      if (rawWidgetSuffix !== EXPECTED_WIDGET_BUNDLE_SUFFIX) {
        errors.push(`위젯 bundleIdentifier 접미사 불일치: ${String(rawWidgetSuffix)} (기대 ${EXPECTED_WIDGET_BUNDLE_SUFFIX})`);
      }
      if (widgetDeploymentTarget !== EXPECTED_WIDGET_DEPLOYMENT_TARGET) {
        errors.push(`위젯 deploymentTarget 불일치: ${String(widgetDeploymentTarget)} (기대 ${EXPECTED_WIDGET_DEPLOYMENT_TARGET})`);
      }
      if (!widgetAppGroups.includes(EXPECTED_APP_GROUP)) {
        errors.push(`위젯 entitlements App Group에 ${EXPECTED_APP_GROUP} 누락`);
      }

      // production iOS 체인에서도 동일 Team ID 전파 및 associatedDomains 유지 검증
      const prodEnv = {
        EAS_BUILD: 'true',
        EAS_BUILD_PROFILE: 'production',
        EAS_BUILD_PLATFORM: 'ios',
      };
      const prodOut = withAppLinks(structuredClone(expo), {
        ...appLinksProps,
        appleTeamId: teamCheck.teamId,
        env: prodEnv,
      });
      productionPropagated = prodOut.ios?.appleTeamId === teamCheck.teamId;
      if (!productionPropagated) {
        errors.push('production iOS에서 appleTeamId 전파 실패');
      }
    } catch (e) {
      errors.push(`iOS 플러그인/위젯 전파 시뮬레이션 실패: ${e.message}`);
    }
  }

  return {
    ok: errors.length === 0,
    teamId: teamCheck.teamId,
    resolvedIosAppleTeamId,
    bundleIdentifier,
    widgetBundleIdentifier,
    widgetAppGroups,
    widgetDeploymentTarget,
    closedTestStrippedLinks,
    productionPropagated,
    errors,
  };
}

/**
 * apps/mobile/app.json의 withAppLinks.appleTeamId를 검증·드라이런(기본) 또는 적용(--apply)한다.
 * 어떤 검증이라도 실패하면 디스크에 절대 쓰지 않는다.
 */
export function applyAppleTeamId({ rootDir = DEFAULT_ROOT, teamId, apply = false } = {}) {
  const appJsonPath = path.join(rootDir, 'apps/mobile/app.json');
  const errors = [];
  const mode = apply ? 'apply' : 'dry-run';

  const teamCheck = validateAppleTeamId(teamId);
  if (!teamCheck.ok) {
    return {
      ok: false,
      mode,
      changed: false,
      previousTeamId: '',
      teamId: teamCheck.teamId,
      appJsonPath,
      propagation: null,
      errors: [teamCheck.error],
    };
  }

  let appJson;
  try {
    appJson = JSON.parse(readFileSync(appJsonPath, 'utf8'));
  } catch (e) {
    return {
      ok: false,
      mode,
      changed: false,
      previousTeamId: '',
      teamId: teamCheck.teamId,
      appJsonPath,
      propagation: null,
      errors: [`apps/mobile/app.json 읽기/파싱 실패: ${e.message}`],
    };
  }

  const plugins = appJson?.expo?.plugins;
  const idx = findPluginIndex(plugins, './plugins/withAppLinks');
  if (idx < 0) {
    return {
      ok: false,
      mode,
      changed: false,
      previousTeamId: '',
      teamId: teamCheck.teamId,
      appJsonPath,
      propagation: null,
      errors: ['apps/mobile/app.json plugins에 ./plugins/withAppLinks 항목이 없음'],
    };
  }

  const existingEntry = plugins[idx];
  const parsedEntry = parsePluginEntryProps(existingEntry, './plugins/withAppLinks');
  if (!parsedEntry.ok) {
    return {
      ok: false,
      mode,
      changed: false,
      previousTeamId: '',
      teamId: teamCheck.teamId,
      appJsonPath,
      propagation: null,
      errors: [parsedEntry.error],
    };
  }
  const existingProps = parsedEntry.props;
  const previousTeamId = String(existingProps.appleTeamId ?? '').trim();
  const nextAppJson = structuredClone(appJson);
  nextAppJson.expo.plugins[idx] = ['./plugins/withAppLinks', { ...existingProps, appleTeamId: teamCheck.teamId }];

  const propagation = verifyAppleTeamIdPropagation(rootDir, nextAppJson, teamCheck.teamId);
  errors.push(...propagation.errors);

  if (errors.length > 0) {
    return {
      ok: false,
      mode,
      changed: false,
      previousTeamId,
      teamId: teamCheck.teamId,
      appJsonPath,
      propagation,
      errors,
    };
  }

  const changed = previousTeamId !== teamCheck.teamId;
  if (apply) {
    writeFileSync(appJsonPath, `${JSON.stringify(nextAppJson, null, 2)}\n`, 'utf8');
    const reread = JSON.parse(readFileSync(appJsonPath, 'utf8'));
    const verifyDisk = verifyAppleTeamIdPropagation(rootDir, reread);
    if (!verifyDisk.ok) {
      return {
        ok: false,
        mode,
        changed,
        previousTeamId,
        teamId: teamCheck.teamId,
        appJsonPath,
        propagation: verifyDisk,
        errors: verifyDisk.errors,
      };
    }
    return {
      ok: true,
      mode,
      changed,
      previousTeamId,
      teamId: teamCheck.teamId,
      appJsonPath,
      propagation: verifyDisk,
      errors: [],
    };
  }

  return {
    ok: true,
    mode,
    changed,
    previousTeamId,
    teamId: teamCheck.teamId,
    appJsonPath,
    propagation,
    errors: [],
  };
}

/** CLI 인자 파서 */
export function parseApplyTeamIdArgs(argv) {
  let teamId = '';
  let apply = false;
  let explicitDryRun = false;
  let json = false;
  let rootDir = DEFAULT_ROOT;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--apply') {
      apply = true;
    } else if (arg === '--dry-run') {
      explicitDryRun = true;
    } else if (arg === '--json') {
      json = true;
    } else if (arg === '--team-id' || arg.startsWith('--team-id=')) {
      const val = arg === '--team-id' ? argv[++i] : arg.slice('--team-id='.length);
      if (val === undefined || !val.trim() || val.startsWith('--')) return { error: '--team-id에 값이 없습니다' };
      if (teamId) return { error: 'Team ID가 중복 지정되었습니다' };
      teamId = val;
    } else if (arg === '--root' || arg.startsWith('--root=')) {
      const val = arg === '--root' ? argv[++i] : arg.slice('--root='.length);
      if (val === undefined || !val.trim() || val.startsWith('--')) return { error: '--root에 경로가 없습니다' };
      rootDir = path.resolve(val);
    } else if (arg.startsWith('--')) {
      return { error: `모르는 인자: ${arg}` };
    } else {
      if (!arg.trim()) return { error: '10자리 Apple Team ID를 인자로 지정해 주세요' };
      if (teamId) return { error: `Team ID가 중복 지정되었습니다: ${arg}` };
      teamId = arg;
    }
  }

  if (apply && explicitDryRun) {
    return { error: '--apply와 --dry-run은 함께 쓸 수 없습니다' };
  }
  if (!teamId) {
    return { error: '10자리 Apple Team ID를 인자로 지정해 주세요' };
  }

  return { teamId, apply, dryRun: !apply, json, rootDir };
}

function resolveRealPath(p) {
  try {
    return realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

if (process.argv[1] && resolveRealPath(path.resolve(process.argv[1])) === resolveRealPath(fileURLToPath(import.meta.url))) {
  const parsed = parseApplyTeamIdArgs(process.argv.slice(2));
  if (parsed.error) {
    console.error(
      `apply-apple-team-id: ${parsed.error}\n사용: node scripts/apply-apple-team-id.mjs <TEAM_ID> [--apply | --dry-run] [--json] [--root <dir>]`,
    );
    process.exit(2);
  }

  const report = applyAppleTeamId({ rootDir: parsed.rootDir, teamId: parsed.teamId, apply: parsed.apply });
  if (parsed.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const status = report.ok ? 'PASS' : 'FAIL';
    console.log(`${status} [apply-apple-team-id:${report.mode}] teamId=${report.teamId || '(empty)'}`);
    console.log(`  app.json: ${path.relative(parsed.rootDir, report.appJsonPath)} (${report.previousTeamId || '(empty)'} -> ${report.teamId})`);
    if (report.propagation) {
      console.log(
        `  widget: ${report.propagation.widgetBundleIdentifier ?? '(unknown)'} | team=${report.propagation.resolvedIosAppleTeamId ?? '(none)'} | group=${report.propagation.widgetAppGroups.join(', ') || '(none)'} | iOS ${report.propagation.widgetDeploymentTarget ?? '?'}`,
      );
    }
    if (report.ok && report.mode === 'dry-run') {
      console.log(`  dry-run 완료(파일 무변경). 실제 적용: node scripts/apply-apple-team-id.mjs ${report.teamId} --apply`);
    }
    for (const err of report.errors) console.log(`  - ${err}`);
  }
  process.exit(report.ok ? 0 : 1);
}
