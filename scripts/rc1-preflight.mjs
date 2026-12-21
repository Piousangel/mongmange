#!/usr/bin/env node
// RC1 사전 출시 자동 검증 게이트(R4 TestFlight · R5 출시 관문 · K1 사전 동기화 · S3/Q13 개인정보 정합성).
// 순수 Node 내장만 사용(네트워크 0 · 외부 도구 0 · 공개 저장소 파일만 읽기 전용 점검).
// 사용: node scripts/rc1-preflight.mjs [--json]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serializeRuntime } from './lexicon-runtime.mjs';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const BANNED_SDK_RE =
  /sentry|firebase|crashlytics|analytics|amplitude|mixpanel|segment|adjust|appsflyer|branch|admob|google-mobile-ads|applovin|unity-ads|facebook|onesignal|posthog|ml-?kit/i;
const TESTER_MLKIT_RE = /\bML\s*Kit\b|Digital\s*Ink|손글씨\s*인식/i;

/** PNG 바이너리 머리(IHDR + tRNS 여부) 읽기. 외부 의존성 0 */
export function parsePngHeader(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 33) return null;
  if (!buf.subarray(0, 8).equals(PNG_SIG)) return null;
  const ihdrLen = buf.readUInt32BE(8);
  const ihdrType = buf.subarray(12, 16).toString('ascii');
  if (ihdrType !== 'IHDR' || ihdrLen < 13) return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  let hasTrns = false;
  let off = 8;
  while (off + 12 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString('ascii');
    if (type === 'tRNS') hasTrns = true;
    if (type === 'IEND') break;
    off += 12 + len;
  }
  const hasAlpha = colorType === 4 || colorType === 6 || hasTrns;
  return { width, height, bitDepth, colorType, hasAlpha };
}

function findPluginEntry(plugins, name) {
  if (!Array.isArray(plugins)) return null;
  for (const p of plugins) {
    if (p === name) return [name, {}];
    if (Array.isArray(p) && p[0] === name) return [name, p[1] ?? {}];
  }
  return null;
}

/** 1. 스토어·TestFlight·Play 빌드 설정·권한 최소화·위젯 App Group 정합성 */
export function checkStoreConfig({ appJson, easJson, widgetTargetSrc, launcherPluginSrc }) {
  const errors = [];
  const expo = appJson?.expo ?? {};
  const ios = expo.ios ?? {};
  const android = expo.android ?? {};
  const plist = ios.infoPlist ?? {};
  const plugins = expo.plugins ?? [];

  if (typeof expo.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(expo.version)) {
    errors.push(`expo.version이 semver(X.Y.Z)가 아님: ${String(expo.version)}`);
  }
  if (expo.slug !== 'mongmange') errors.push(`expo.slug 불일치: ${String(expo.slug)}`);
  if (ios.bundleIdentifier !== 'com.piousangel.mongmange') {
    errors.push(`ios.bundleIdentifier 불일치: ${String(ios.bundleIdentifier)}`);
  }
  if (android.package !== 'com.piousangel.mongmange') {
    errors.push(`android.package 불일치: ${String(android.package)}`);
  }

  // iOS TestFlight 필수 Info.plist 키·권한 최소화
  if (plist.ITSAppUsesNonExemptEncryption !== false) {
    errors.push('ios.infoPlist.ITSAppUsesNonExemptEncryption는 boolean false여야 함(TestFlight 수출 규정)');
  }
  if (typeof plist.NSPhotoLibraryAddUsageDescription !== 'string' || plist.NSPhotoLibraryAddUsageDescription.trim().length < 5) {
    errors.push('ios.infoPlist.NSPhotoLibraryAddUsageDescription 누락 또는 비어 있음');
  }
  if (plist.NSPhotoLibraryUsageDescription !== undefined) {
    errors.push('ios.infoPlist.NSPhotoLibraryUsageDescription(전체 사진첩 읽기)이 불필요하게 선언됨');
  }
  const locs = Array.isArray(plist.CFBundleLocalizations) ? plist.CFBundleLocalizations : [];
  for (const l of ['en', 'ko']) {
    if (!locs.includes(l)) errors.push(`ios.infoPlist.CFBundleLocalizations에 '${l}' 누락`);
  }
  if (!launcherPluginSrc.includes('CFBundleDisplayName') || !launcherPluginSrc.includes('NSPhotoLibraryAddUsageDescription')) {
    errors.push('withLauncherName.js에 ko iOS CFBundleDisplayName / NSPhotoLibraryAddUsageDescription 현지화 누락');
  }

  // 권한 최소화: 마이크 0, ML Kit 0
  const audio = findPluginEntry(plugins, 'expo-audio');
  if (!audio || audio[1].microphonePermission !== false || audio[1].recordAudioAndroid !== false || audio[1].enableBackgroundPlayback !== false) {
    errors.push('expo-audio 플러그인은 microphonePermission/recordAudioAndroid/enableBackgroundPlayback 모두 false여야 함');
  }
  const inkRec = findPluginEntry(plugins, './plugins/withInkRecognizer');
  if (!inkRec || inkRec[1].enabled !== false) {
    errors.push('withInkRecognizer는 1.0(키보드판)에서 enabled: false여야 함');
  }

  // iOS 위젯 App Group 정합성
  const appGroup = plist.MongAppGroup;
  const entGroups = ios.entitlements?.['com.apple.security.application-groups'];
  if (appGroup !== 'group.com.piousangel.mongmange') {
    errors.push(`ios.infoPlist.MongAppGroup 불일치: ${String(appGroup)}`);
  }
  if (!Array.isArray(entGroups) || !entGroups.includes(appGroup)) {
    errors.push('ios.entitlements App Group이 infoPlist.MongAppGroup과 일치하지 않음');
  }
  if (!widgetTargetSrc.includes('com.apple.security.application-groups') || !widgetTargetSrc.includes("deploymentTarget: '16.4'")) {
    errors.push('targets/widget/expo-target.config.js에 App Group 전달 또는 deploymentTarget 16.4 누락');
  }

  // EAS 빌드 프로필 정합성(closed-test · production)
  const closed = easJson?.build?.['closed-test'];
  if (!closed) {
    errors.push('eas.json에 closed-test 프로필 없음');
  } else {
    if (closed.distribution !== 'store') errors.push(`closed-test.distribution이 store가 아님: ${String(closed.distribution)}`);
    if (closed.android?.buildType !== 'app-bundle') errors.push('closed-test.android.buildType은 app-bundle(AAB)이어야 함');
    const cenv = closed.env ?? {};
    if (cenv.MONG_CLOSED_TEST !== '1') errors.push('closed-test.env.MONG_CLOSED_TEST=1 누락');
    if (cenv.MONG_OTA_CHANNEL) errors.push('closed-test에 MONG_OTA_CHANNEL 금지(운영 OTA 차단)');
    if (cenv.MONG_INTERNAL_TEST) errors.push('closed-test에 MONG_INTERNAL_TEST 금지');
    const leaked = Object.keys(cenv).filter((k) => /^(EXPO_PUBLIC_|SUPABASE_)/.test(k));
    if (leaked.length) errors.push(`closed-test.env에 외부 주소·키 노출 금지: ${leaked.join(', ')}`);
  }

  const prod = easJson?.build?.production;
  if (!prod) {
    errors.push('eas.json에 production 프로필 없음');
  } else {
    const penv = prod.env ?? {};
    if (penv.MONG_OTA_CHANNEL !== 'production') errors.push('production.env.MONG_OTA_CHANNEL이 production이 아님');
    if (penv.MONG_CLOSED_TEST || penv.MONG_INTERNAL_TEST) errors.push('production.env에 테스트 플래그 금지');
  }

  return { id: 'store-config', label: '스토어·TestFlight·권한·EAS 프로필 정합성', ok: errors.length === 0, errors };
}

/** 2. 앱 아이콘·알림 아이콘·스토어 그래픽 PNG 규격(iOS 알파 0·해상도 일치) */
export function checkStoreAssets(rootDir, appJson) {
  const errors = [];
  const mobileRoot = path.join(rootDir, 'apps/mobile');
  const expo = appJson?.expo ?? {};
  const notifPlugin = findPluginEntry(expo.plugins ?? [], 'expo-notifications');

  const specs = [
    { rel: expo.icon, base: mobileRoot, label: 'expo.icon (iOS App Store 1024×1024 RGB)', w: 1024, h: 1024, noAlpha: true },
    { rel: expo.android?.adaptiveIcon?.foregroundImage, base: mobileRoot, label: 'android adaptive foreground', w: 1024, h: 1024, noAlpha: false },
    { rel: expo.android?.adaptiveIcon?.backgroundImage, base: mobileRoot, label: 'android adaptive background', w: 1024, h: 1024, noAlpha: false },
    { rel: expo.android?.adaptiveIcon?.monochromeImage, base: mobileRoot, label: 'android adaptive monochrome', w: 1024, h: 1024, noAlpha: false },
    { rel: expo.web?.favicon, base: mobileRoot, label: 'web.favicon', w: 48, h: 48, noAlpha: false },
    { rel: notifPlugin?.[1]?.icon, base: mobileRoot, label: 'expo-notifications.icon', w: 96, h: 96, noAlpha: false },
    { rel: 'docs/release/store-assets/play-icon-512.png', base: rootDir, label: 'Play 스토어 아이콘(512×512 RGB)', w: 512, h: 512, noAlpha: true },
    { rel: 'docs/release/store-assets/play-feature-1024x500.png', base: rootDir, label: 'Play 피처 그래픽(1024×500 RGB)', w: 1024, h: 500, noAlpha: true },
  ];

  for (const s of specs) {
    if (typeof s.rel !== 'string' || !s.rel) {
      errors.push(`${s.label}: 경로 누락`);
      continue;
    }
    const full = path.resolve(s.base, s.rel);
    let buf;
    try {
      buf = readFileSync(full);
    } catch {
      errors.push(`${s.label}: 파일 없음 (${path.relative(rootDir, full)})`);
      continue;
    }
    const h = parsePngHeader(buf);
    if (!h) {
      errors.push(`${s.label}: 유효한 PNG가 아님 (${path.relative(rootDir, full)})`);
      continue;
    }
    if (h.width !== s.w || h.height !== s.h) {
      errors.push(`${s.label}: 크기 ${h.width}×${h.height} ≠ 기대 ${s.w}×${s.h}`);
    }
    if (s.noAlpha && h.hasAlpha) {
      errors.push(`${s.label}: 알파 채널(투명도) 포함 — 스토어 제출 거절 위험`);
    }
  }

  return { id: 'store-assets', label: '앱·스토어 아이콘 PNG 규격(해상도·무알파)', ok: errors.length === 0, errors };
}

/** 3. K1·K3 정본 ↔ 런타임 사전·위기 규칙 동기화(공개 저장소 파일만 읽기 전용 점검) */
export function checkLexiconAndRulesSync(rootDir) {
  const errors = [];
  for (const lang of ['ko', 'en']) {
    const srcPath = path.join(rootDir, `docs/design/concept-v3/lexicon-v0/${lang}-sample.json`);
    const rtPath = path.join(rootDir, `packages/core/src/v3/data/${lang}-lex.json`);
    try {
      const want = serializeRuntime(JSON.parse(readFileSync(srcPath, 'utf8')));
      const have = readFileSync(rtPath, 'utf8');
      if (have !== want) errors.push(`${lang}-lex.json이 정본 ${lang}-sample.json과 어긋남 — node scripts/lexicon-runtime.mjs 실행 필요`);
    } catch (e) {
      errors.push(`${lang} 사전 동기화 확인 실패: ${e.message}`);
    }
  }

  const rulesSrc = path.join(rootDir, 'docs/design/concept-v3/lexicon-v0/rules-v0.json');
  const rulesRt = path.join(rootDir, 'packages/core/src/v3/data/rules-v0.json');
  try {
    const a = readFileSync(rulesSrc, 'utf8');
    const b = readFileSync(rulesRt, 'utf8');
    if (a !== b) errors.push('packages/core/src/v3/data/rules-v0.json이 정본 docs/design/concept-v3/lexicon-v0/rules-v0.json과 다름');
  } catch (e) {
    errors.push(`rules-v0.json 동기화 확인 실패: ${e.message}`);
  }

  const crisisSrc = path.join(rootDir, 'docs/ops/crisis-resources.v1.json');
  const crisisRt = path.join(rootDir, 'packages/core/src/v3/data/crisis-resources.v1.json');
  try {
    const a = readFileSync(crisisSrc, 'utf8');
    const b = readFileSync(crisisRt, 'utf8');
    if (a !== b) {
      errors.push('packages/core/src/v3/data/crisis-resources.v1.json이 정본 docs/ops/crisis-resources.v1.json과 다름');
    } else {
      const parsed = JSON.parse(a);
      if (parsed?.regionRule?.input !== 'device-region-setting-only') {
        errors.push('crisis-resources.v1.json regionRule.input이 device-region-setting-only가 아님');
      }
      if (!Array.isArray(parsed?.resources?._default)) {
        errors.push('crisis-resources.v1.json에 resources._default 누락');
      } else {
        for (const [country, list] of Object.entries(parsed.resources)) {
          const ems = Array.isArray(list) ? list.filter((r) => r.kind === 'emergency') : [];
          const prs = Array.isArray(list) ? list.filter((r) => r.primary === true) : [];
          if (ems.length !== 1 || prs.length !== 1) {
            errors.push(`crisis-resources.v1.json ${country}: emergency(${ems.length})·primary(${prs.length})는 각 1개여야 함`);
          }
        }
      }
    }
  } catch (e) {
    errors.push(`crisis-resources.v1.json 동기화 확인 실패: ${e.message}`);
  }

  return { id: 'lexicon-rules-sync', label: 'K1·K3 사전·규칙·위기 연락처 정본 ↔ 런타임 동기화', ok: errors.length === 0, errors };
}

/** 4. S3·Q13 개인정보처리방침 정합성 및 금지 SDK 0 검사 */
export function checkPrivacyAndSdkHygiene({ mobilePkg, testerKo, testerEn, policyKo, policyEn }) {
  const errors = [];
  const deps = Object.keys({ ...(mobilePkg?.dependencies ?? {}), ...(mobilePkg?.devDependencies ?? {}) });
  const badSdks = deps.filter((d) => BANNED_SDK_RE.test(d));
  if (badSdks.length) errors.push(`apps/mobile/package.json에 금지 SDK 포함: ${badSdks.join(', ')}`);

  if (TESTER_MLKIT_RE.test(testerKo)) errors.push('privacy-policy-tester.ko.md에 1.0 미포함 ML Kit/손글씨 인식 문구 잔존');
  if (TESTER_MLKIT_RE.test(testerEn)) errors.push('privacy-policy-tester.en.md에 1.0 미포함 ML Kit/Digital Ink 문구 잔존');

  if (!policyKo.includes('꿈 카드 장식 기록')) errors.push('privacy-policy.ko.md 3-5에 cardObjects(꿈 카드 장식 기록) 문구 누락');
  if (!policyEn.includes('dream card ornament records')) errors.push('privacy-policy.en.md 3-5에 cardObjects(dream card ornament records) 문구 누락');

  return { id: 'privacy-sdk', label: 'S3·Q13 개인정보 문구·금지 SDK 0 정합성', ok: errors.length === 0, errors };
}

/** 전체 RC1 사전 출시 게이트 실행 */
export function runPreflight(rootDir = DEFAULT_ROOT) {
  const readUtf8 = (rel) => readFileSync(path.join(rootDir, rel), 'utf8');
  const readJson = (rel) => JSON.parse(readUtf8(rel));

  const appJson = readJson('apps/mobile/app.json');
  const easJson = readJson('apps/mobile/eas.json');
  const mobilePkg = readJson('apps/mobile/package.json');

  const results = [
    checkStoreConfig({
      appJson,
      easJson,
      widgetTargetSrc: readUtf8('apps/mobile/targets/widget/expo-target.config.js'),
      launcherPluginSrc: readUtf8('apps/mobile/plugins/withLauncherName.js'),
    }),
    checkStoreAssets(rootDir, appJson),
    checkLexiconAndRulesSync(rootDir),
    checkPrivacyAndSdkHygiene({
      mobilePkg,
      testerKo: readUtf8('docs/release/privacy-policy-tester.ko.md'),
      testerEn: readUtf8('docs/release/privacy-policy-tester.en.md'),
      policyKo: readUtf8('docs/release/privacy-policy.ko.md'),
      policyEn: readUtf8('docs/release/privacy-policy.en.md'),
    }),
  ];

  return { ok: results.every((r) => r.ok), results };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const jsonMode = process.argv.includes('--json');
  const report = runPreflight(DEFAULT_ROOT);
  if (jsonMode) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    for (const r of report.results) {
      console.log(`${r.ok ? 'PASS' : 'FAIL'} [${r.id}] ${r.label}`);
      for (const e of r.errors) console.log(`  - ${e}`);
    }
    console.log(`\nRC1 preflight: ${report.ok ? 'PASS' : 'FAIL'} (${report.results.filter((r) => r.ok).length}/${report.results.length})`);
  }
  process.exit(report.ok ? 0 : 1);
}
