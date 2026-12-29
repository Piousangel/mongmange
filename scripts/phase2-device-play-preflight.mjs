#!/usr/bin/env node
// Phase 2 10분 실기기 확인 & 스테이징 Android / Play 12x14 자동 정적 프리플라이트(0-GPU · Gradle/AVD 무실행).
// 사용: node scripts/phase2-device-play-preflight.mjs [--json] [--root <dir>]
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const EXPECTED_ARTWORKS = [
  { rel: 'apps/mobile/assets/phase1/maru-friends-visit.jpg', width: 780, height: 1688 },
  { rel: 'apps/mobile/assets/phase1/maru-bojagi-outing.jpg', width: 780, height: 1688 },
  { rel: 'apps/mobile/assets/phase1/mungsil-5char-frieze.jpg', width: 1344, height: 378 },
  { rel: 'apps/mobile/assets/phase1/postcard-gyeongju.jpg', width: 780, height: 1688 },
  { rel: 'apps/mobile/assets/phase1/postcard-andong.jpg', width: 780, height: 1688 },
  { rel: 'apps/mobile/assets/phase1/postcard-jeju.jpg', width: 780, height: 1688 },
  { rel: 'apps/mobile/assets/phase2/night-inkstone-ritual.jpg', width: 780, height: 1688 },
  { rel: 'apps/mobile/assets/phase2/night-hanji-slumber.jpg', width: 780, height: 1688 },
];

const FORBIDDEN_PERMISSIONS_RE =
  /ACCESS_FINE_LOCATION|ACCESS_COARSE_LOCATION|ACCESS_BACKGROUND_LOCATION|AD_ID|RECORD_AUDIO|CAMERA|READ_CONTACTS|READ_PHONE_STATE/i;

const QA3_FORBIDDEN_RE = /배부름|배불|허기|배고|굶|\bfull\b|\bhungr|\bstarv|그만|충분|다 먹|많이 먹/i;
const EXCLAMATION_RE = /[!！]/;
const SECRET_PATTERN_RE =
  /(?:AIza[0-9A-Za-z_-]{35}|sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{36}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/;

/** 순수 Node JPEG SOF 마커 파서(외부 의존성 0) */
export function parseJpegDimensions(buf) {
  if (!buf || buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    return null;
  }
  let offset = 2;
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xff) offset += 1;
    if (offset >= buf.length) break;
    const marker = buf[offset];
    offset += 1;
    if (marker === 0xd9 || marker === 0xda) break;
    if (offset + 2 > buf.length) break;
    const len = buf.readUInt16BE(offset);
    if (len < 2 || offset + len > buf.length) break;
    if (
      marker === 0xc0 ||
      marker === 0xc1 ||
      marker === 0xc2 ||
      marker === 0xc3 ||
      marker === 0xc5 ||
      marker === 0xc6 ||
      marker === 0xc7 ||
      marker === 0xc9 ||
      marker === 0xca ||
      marker === 0xcb
    ) {
      if (offset + 7 > buf.length) break;
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return { width, height };
    }
    offset += len;
  }
  return null;
}

function listTsFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => path.join(dir, f));
}

function extractPhaseI18nEntries(filePath, prefixes) {
  const src = readFileSync(filePath, 'utf8');
  const entries = [];
  for (const m of src.matchAll(/'((?:phase1|phase2)\.[^']+)':\s*'([^']*)'/g)) {
    const [, key, value] = m;
    if (prefixes.some((p) => key.startsWith(p))) {
      entries.push({ key, value });
    }
  }
  return entries;
}

export function runPhase2Preflight(rootDir = DEFAULT_ROOT) {
  const checks = [];

  // 1. app.json · eas.json · Android 패키지 & R11 무추적/무권한 점검
  {
    const errors = [];
    const details = {};
    const appJsonPath = path.join(rootDir, 'apps/mobile/app.json');
    const easJsonPath = path.join(rootDir, 'apps/mobile/eas.json');
    if (!existsSync(appJsonPath)) errors.push('apps/mobile/app.json 없음');
    if (!existsSync(easJsonPath)) errors.push('apps/mobile/eas.json 없음');

    if (errors.length === 0) {
      const appRaw = readFileSync(appJsonPath, 'utf8');
      const appCfg = JSON.parse(appRaw);
      const easCfg = JSON.parse(readFileSync(easJsonPath, 'utf8'));
      const expo = appCfg.expo ?? {};
      const androidPkg = expo.android?.package;
      const iosBundle = expo.ios?.bundleIdentifier;
      const tracking = expo.ios?.privacyManifests?.NSPrivacyTracking;
      const collected = expo.ios?.privacyManifests?.NSPrivacyCollectedDataTypes ?? [];
      const androidPerms = expo.android?.permissions ?? [];
      const blockedPerms = expo.android?.blockedPermissions ?? [];

      details.androidPackage = androidPkg;
      details.iosBundleIdentifier = iosBundle;
      details.version = expo.version;
      details.nsPrivacyTracking = tracking;
      details.collectedDataTypesCount = collected.length;
      details.androidPermissionsCount = androidPerms.length;
      details.easProfiles = Object.keys(easCfg.build ?? {});

      if (androidPkg !== 'com.piousangel.mongmange') {
        errors.push(`Android package 불일치: ${androidPkg}`);
      }
      if (tracking !== false) {
        errors.push(`R11 위반: NSPrivacyTracking=${String(tracking)}`);
      }
      if (collected.length > 0) {
        errors.push(`R11 위반: NSPrivacyCollectedDataTypes ${collected.length}건`);
      }
      for (const perm of androidPerms) {
        if (FORBIDDEN_PERMISSIONS_RE.test(String(perm))) {
          errors.push(`R11 금지 Android 권한 포함: ${perm}`);
        }
      }
      if (FORBIDDEN_PERMISSIONS_RE.test(JSON.stringify(androidPerms))) {
        errors.push('금지 광고/위치/마이크 권한이 permissions 배열에 포함됨');
      }
      if (easCfg.build?.['closed-test']?.android?.buildType !== 'app-bundle') {
        errors.push('eas.json build.closed-test.android.buildType !== app-bundle');
      }
      if (easCfg.build?.['internal-test']?.android?.buildType !== 'apk') {
        errors.push('eas.json build.internal-test.android.buildType !== apk');
      }
      const audioPlugin = (expo.plugins ?? []).find((p) => Array.isArray(p) && p[0] === 'expo-audio');
      if (audioPlugin && (audioPlugin[1]?.microphonePermission !== false || audioPlugin[1]?.recordAudioAndroid !== false)) {
        errors.push('expo-audio 마이크 권한이 false로 잠겨 있지 않음');
      }
      details.blockedPermissionsCount = blockedPerms.length;
    }

    checks.push({
      id: 'android-eas-r11',
      label: 'app.json · eas.json · Android 패키지 · R11 무추적/무권한',
      ok: errors.length === 0,
      errors,
      details,
    });
  }

  // 2. Phase 1 + Phase 2 원화 8종 실존 & 해상도(780×1688 / 1344×378)
  {
    const errors = [];
    const measured = [];
    for (const item of EXPECTED_ARTWORKS) {
      const full = path.join(rootDir, item.rel);
      if (!existsSync(full)) {
        errors.push(`원화 누락: ${item.rel}`);
        continue;
      }
      const buf = readFileSync(full);
      const dims = parseJpegDimensions(buf);
      const sizeBytes = statSync(full).size;
      measured.push({ rel: item.rel, dims, sizeBytes });
      if (!dims) {
        errors.push(`JPEG 헤더 파싱 실패: ${item.rel}`);
      } else if (dims.width !== item.width || dims.height !== item.height) {
        errors.push(`해상도 불일치: ${item.rel} (${dims.width}x${dims.height} != ${item.width}x${item.height})`);
      }
      if (sizeBytes < 30_000) {
        errors.push(`파일 크기 비정상(<30KB): ${item.rel} (${sizeBytes}B)`);
      }
    }
    checks.push({
      id: 'gate0-artworks-8',
      label: 'Gate 0 Phase 1+2 원화 8종 실존 · 해상도(780×1688 / 1344×378)',
      ok: errors.length === 0,
      errors,
      details: { count: measured.length, measured },
    });
  }

  // 3. assets/stage-a/ Phase 1/2 미참조 점검
  {
    const errors = [];
    const files = [
      ...listTsFiles(path.join(rootDir, 'apps/mobile/src/screens/phase1')),
      ...listTsFiles(path.join(rootDir, 'apps/mobile/src/screens/phase2')),
      ...listTsFiles(path.join(rootDir, 'apps/mobile/src/raising')),
    ];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      if (src.includes('assets/stage-a/') || src.includes('getPostcardArtSource')) {
        errors.push(`구형 stage-a 참조 발견: ${path.relative(rootDir, f)}`);
      }
    }
    checks.push({
      id: 'no-stage-a-ref',
      label: 'Phase 1/2 코드 assets/stage-a/ 미참조',
      ok: errors.length === 0,
      errors,
      details: { scannedFiles: files.length },
    });
  }

  // 4. K3 109 동기 가드 · QA-3 금지어 0건 · 감탄부호 0건 · 하드코딩 시크릿 0건
  {
    const errors = [];
    const bridgePath = path.join(rootDir, 'apps/mobile/src/raising/nightRitualBridge.ts');
    const ritualViewPath = path.join(rootDir, 'apps/mobile/src/screens/phase2/NightInkstoneRitualView.tsx');
    if (!existsSync(bridgePath)) {
      errors.push('nightRitualBridge.ts 없음');
    } else {
      const bridgeSrc = readFileSync(bridgePath, 'utf8');
      if (!bridgeSrc.includes('evaluateWorryCrisis')) {
        errors.push('nightRitualBridge.ts에 K3 evaluateWorryCrisis 동기 호출 누락');
      }
    }
    if (!existsSync(ritualViewPath)) {
      errors.push('NightInkstoneRitualView.tsx 없음');
    } else {
      const viewSrc = readFileSync(ritualViewPath, 'utf8');
      if (!viewSrc.includes('tel:109') || !viewSrc.includes('evaluateNightWhisperSafety')) {
        errors.push('NightInkstoneRitualView.tsx에 K3 109 가드 누락');
      }
    }

    const scanFiles = [
      ...listTsFiles(path.join(rootDir, 'apps/mobile/src/screens/phase1')),
      ...listTsFiles(path.join(rootDir, 'apps/mobile/src/screens/phase2')),
      ...listTsFiles(path.join(rootDir, 'apps/mobile/src/raising')),
    ];
    for (const f of scanFiles) {
      const src = readFileSync(f, 'utf8');
      if (QA3_FORBIDDEN_RE.test(src)) {
        errors.push(`QA-3 금지어 발견: ${path.relative(rootDir, f)}`);
      }
      if (SECRET_PATTERN_RE.test(src)) {
        errors.push(`하드코딩 시크릿 패턴 발견: ${path.relative(rootDir, f)}`);
      }
    }

    for (const lang of ['ko', 'en']) {
      const i18nPath = path.join(rootDir, `apps/mobile/src/i18n/${lang}.ts`);
      const entries = extractPhaseI18nEntries(i18nPath, ['phase1.', 'phase2.']);
      for (const { key, value } of entries) {
        if (QA3_FORBIDDEN_RE.test(value)) {
          errors.push(`i18n ${lang}.${key} QA-3 금지어 발견: ${value}`);
        }
        if (EXCLAMATION_RE.test(value)) {
          errors.push(`i18n ${lang}.${key} 감탄부호 발견: ${value}`);
        }
      }
    }

    checks.push({
      id: 'k3-qa3-secrets',
      label: 'K3 109 동기 가드 · QA-3/감탄부호/하드코딩 시크릿 0건',
      ok: errors.length === 0,
      errors,
      details: { scannedFiles: scanFiles.length },
    });
  }

  // 5. packages/core · package.json · apps/mobile/package.json 무변경 점검
  {
    const errors = [];
    let diffLines = 0;
    let baseRef = null;
    const protectedPaths = ['packages/core', 'package.json', 'apps/mobile/package.json'];
    for (const ref of ['origin/main', 'main', 'HEAD^1']) {
      try {
        execFileSync('git', ['rev-parse', '--verify', '--quiet', ref], {
          cwd: rootDir,
          stdio: 'ignore',
        });
        baseRef = ref;
        break;
      } catch {
        // GitHub Actions 기본 shallow checkout 등 해당 ref 부재 시 다음 후보 확인
      }
    }
    try {
      if (baseRef) {
        const diffOut = execFileSync(
          'git',
          ['diff', baseRef, '--', ...protectedPaths],
          { cwd: rootDir, encoding: 'utf8' },
        );
        diffLines = diffOut.trim() ? diffOut.trim().split('\n').length : 0;
        if (diffLines > 0) {
          errors.push(`보호 경로 diff 감지(${diffLines}줄, base=${baseRef}): packages/core · package.json · apps/mobile/package.json`);
        }
      } else {
        // shallow checkout(fetch-depth=1) 환경에서는 워킹트리 보호 경로 무변경으로 대체 검증
        const statusOut = execFileSync(
          'git',
          ['status', '--porcelain', '--', ...protectedPaths],
          { cwd: rootDir, encoding: 'utf8' },
        );
        diffLines = statusOut.trim() ? statusOut.trim().split('\n').length : 0;
        if (diffLines > 0) {
          errors.push(`보호 경로 워킹트리 변경 감지(${diffLines}건): packages/core · package.json · apps/mobile/package.json`);
        }
      }
    } catch (err) {
      errors.push(`git diff 점검 실패: ${err instanceof Error ? err.message : String(err)}`);
    }
    checks.push({
      id: 'protected-paths-zero-diff',
      label: 'packages/core · package.json · apps/mobile/package.json 0줄 무변경',
      ok: errors.length === 0,
      errors,
      details: { diffLines, baseRef: baseRef ?? 'shallow-worktree' },
    });
  }

  const passed = checks.filter((c) => c.ok).length;
  return {
    ok: passed === checks.length,
    passed,
    total: checks.length,
    checks,
  };
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const rootIdx = args.indexOf('--root');
  const rootDir = rootIdx >= 0 && args[rootIdx + 1] ? path.resolve(args[rootIdx + 1]) : DEFAULT_ROOT;
  const report = runPhase2Preflight(rootDir);

  if (asJson) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    console.log(`[PHASE2-PREFLIGHT] ${report.passed}/${report.total} checks ${report.ok ? 'PASS' : 'FAIL'}`);
    for (const c of report.checks) {
      console.log(`  [${c.ok ? 'PASS' : 'FAIL'}] ${c.id}: ${c.label}`);
      for (const e of c.errors) {
        console.error(`    - ${e}`);
      }
    }
  }
  process.exit(report.ok ? 0 : 1);
}
