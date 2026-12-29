#!/usr/bin/env node
// RC1 사전 출시 자동 검증 게이트(R4 TestFlight · R5 출시 관문 · 스토어 메타/스크린샷 규격 · K1 동기화 · S3/Q13 개인정보 정합성).
// 순수 Node 내장만 사용(네트워크 0 · 외부 도구 0 · 공개 저장소 파일만 읽기 전용 점검).
// 사용: node scripts/rc1-preflight.mjs [--json] [--target rc1|testflight] [--team-id <TEAM_ID>] [--effective-date <YYYY-MM-DD>] [--privacy-officer <NAME>]
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONTACT,
  EFFECTIVE_SLOT_RE,
  FACTS,
  OFFICER_SLOT_RE,
  effectiveLabels,
  fillEffective,
  fillOfficer,
} from '../apps/web-static/scripts/site.mjs';
import {
  looksPlaceholder,
  validateAppleTeamId,
  verifyAppleTeamIdPropagation,
} from './apply-apple-team-id.mjs';
import { serializeRuntime } from './lexicon-runtime.mjs';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const BANNED_SDK_RE =
  /sentry|firebase|crashlytics|analytics|amplitude|mixpanel|segment|adjust|appsflyer|branch|admob|google-mobile-ads|applovin|unity-ads|facebook|onesignal|posthog|ml-?kit/i;
const TESTER_MLKIT_RE = /\bML\s*Kit\b|Digital\s*Ink|손글씨\s*인식/i;
const FORBIDDEN_SCREENSHOT_NAME_RE = /stay[-_]?close|crisis|(?:^|[-_/])10a(?:[-_.]|$)/i;
const SCREENSHOT_IGNORED_FILES = new Set(['.DS_Store', 'README.md']);

/** 공식 스토어 스크린샷 규격(03-store-release.md 6-2·6-3, Play 도움말 1078870, Apple Screenshot Specifications) */
export const SCREENSHOT_PROFILES = {
  'play-phone': {
    minCount: 2,
    maxCount: 8,
    minSide: 320,
    maxSide: 3840,
    maxAspectRatio: 2,
    maxBytes: 8 * 1024 * 1024,
    noAlpha: true,
  },
  'play-game-featured': {
    minCount: 3,
    maxCount: 8,
    maxSide: 3840,
    minLong: 1920,
    minShort: 1080,
    targetRatio: 16 / 9,
    ratioTolerance: 0.03,
    maxBytes: 8 * 1024 * 1024,
    noAlpha: true,
  },
  'ios-iphone-medium': {
    minCount: 1,
    maxCount: 10,
    allowedSizes: [
      [1179, 2556],
      [2556, 1179],
      [1206, 2622],
      [2622, 1206],
    ],
    noAlpha: true,
  },
  'ios-ipad-13': {
    minCount: 1,
    maxCount: 10,
    allowedSizes: [
      [2064, 2752],
      [2752, 2064],
      [2048, 2732],
      [2732, 2048],
    ],
    noAlpha: true,
  },
};

/** 공개 스토어 문구(1~4·8절) 금지 규칙(store-listing.md 머리·12절, risk-check.md 1·4절) */
const STORE_COPY_BANNED_RULES = [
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
const ALLOWED_D05_PHRASES_RE = /no\s+ads\s+that\s+cover\s+the\s+screen|화면을\s*가리는\s*광고(?:(?:가|는|은)?\s*없(?:어요|습니다|음)?)?/gi;
const STANDALONE_MONETIZATION_PROMISE_RE =
  /광고(?:가|는|은)?\s*없|결제(?:가|는|은)?\s*없|\bno\s+ads\b|\bad[-\s]?free\b|\bno\s+(?:in-app\s+)?(?:payments?|purchases?)\b/i;
const REVIEW_MLKIT_NEGATED_RE =
  /(?:(?:\bML\s*Kit\b|Digital\s*Ink|손글씨\s*인식)(?:(?:을|를|은|는)?\s*(?:미포함|미사용|제외|없음|사용\s*안\s*함|사용하지\s*않(?:다|는다|음|아요|습니다)?|포함하지\s*않(?:다|는다|음|아요|습니다)?))|모델\s*내려받기\s*0|(?:모델\s*내려받기|네트워크)(?:[·,\s]*(?:모델\s*내려받기|네트워크))*\s*(?:이|가)?\s*필요하지\s*않(?:다|음|아요|습니다)?|\b(?:(?:ML\s*Kit|Digital\s*Ink|handwriting\s+recognition)\s+(?:is\s+)?not\s+(?:included|used)|(?:no|without)\s+(?:ML\s*Kit|Digital\s*Ink|handwriting\s+recognition|model\s+download)|does\s+not\s+(?:use|include|require|download)\s+(?:ML\s*Kit|Digital\s*Ink|handwriting\s+recognition|(?:a\s+|the\s+)?(?:handwriting\s+|recognition\s+)?model))\b)/gi;
const REVIEW_MLKIT_MENTION_RE =
  /\bML\s*Kit\b|Digital\s*Ink|손글씨\s*인식|handwriting\s+recognition|모델(?:을)?\s*(?:한\s*번\s*)?내려받|model\s+download|downloads?\s+(?:the\s+|a\s+)?(?:handwriting|recognition|ink)\s+model/i;
const HANDWRITING_LEFTOVER_RE = /손글씨|글씨의\s*모양|사람마다\s*달라|\bhandwriting\b|No\s+two\s+hands\s+write|shape\s+of\s+your\s+writing/i;
const FORBIDDEN_IOS_PERMISSIONS = [
  ['NSPhotoLibraryUsageDescription', '전체 사진첩 읽기'],
  ['NSMicrophoneUsageDescription', '마이크'],
  ['NSCameraUsageDescription', '카메라'],
  ['NSMotionUsageDescription', '모션·걸음 센서'],
  ['NSLocationWhenInUseUsageDescription', '위치(사용 중)'],
  ['NSLocationAlwaysAndWhenInUseUsageDescription', '위치(항상)'],
  ['NSUserTrackingUsageDescription', 'ATT 추적'],
];
const FORBIDDEN_SCREEN_NOTE_RE = /위기|10a|stay[-_]?close|이야기\s*나눌\s*곳|알림\s*권한/i;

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

function charLen(str) {
  return [...str].length;
}

function utf8Bytes(str) {
  return Buffer.byteLength(str, 'utf8');
}

function stripMdInline(str) {
  return str.trim().replace(/^\*\*|\*\*$/g, '').replace(/^`|`$/g, '').trim();
}

function parseIntCell(str) {
  const m = String(str ?? '').replace(/,/g, '').match(/\d+/);
  return m ? Number(m[0]) : null;
}

function extractSection(md, num) {
  const startRe = new RegExp(`^##\\s+${num}\\.\\s.*$`, 'm');
  const startMatch = startRe.exec(md);
  if (!startMatch) return '';
  const rest = md.slice(startMatch.index);
  const nextRe = /\n##\s+\d+\.\s/;
  const nextMatch = nextRe.exec(rest.slice(1));
  return nextMatch ? rest.slice(0, nextMatch.index + 1) : rest;
}

function extractSubSection(section, headingPrefix) {
  const escaped = headingPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const startRe = new RegExp(`^###\\s+${escaped}.*$`, 'm');
  const startMatch = startRe.exec(section);
  if (!startMatch) return '';
  const rest = section.slice(startMatch.index);
  const nextMatch = /\n###\s+/.exec(rest.slice(1));
  return nextMatch ? rest.slice(0, nextMatch.index + 1) : rest;
}

function parseTableRows(mdBlock) {
  const rows = [];
  for (const rawLine of mdBlock.split('\n')) {
    const line = rawLine.trim();
    if (!line.startsWith('|') || !line.endsWith('|')) continue;
    const cells = line
      .slice(1, -1)
      .split('|')
      .map((c) => c.trim());
    if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
    rows.push(cells);
  }
  return rows.slice(1);
}

function findPluginEntry(plugins, name) {
  if (!Array.isArray(plugins)) return null;
  for (const p of plugins) {
    if (p === name) return [name, {}];
    if (Array.isArray(p) && p[0] === name) return [name, p[1] ?? {}];
  }
  return null;
}

function findPluginIndex(plugins, name) {
  if (!Array.isArray(plugins)) return -1;
  return plugins.findIndex((p) => p === name || (Array.isArray(p) && p[0] === name));
}

/** plist XML에서 특정 `<key>keyName</key>` 뒤의 `<array>...</array>` 본문을 중첩 깊이를 맞춰 추출 */
function extractPlistArrayAfterKey(xml, keyName) {
  const escaped = keyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const startRe = new RegExp(`<key>${escaped}<\\/key>\\s*<array\\b[^>]*>`, 'i');
  const m = startRe.exec(xml);
  if (!m) return null;
  if (/\/>\s*$/.test(m[0])) return '';
  const bodyStart = m.index + m[0].length;
  const tagRe = /<\/?array\b[^>]*>/gi;
  tagRe.lastIndex = bodyStart;
  let depth = 1;
  let tag;
  while ((tag = tagRe.exec(xml)) !== null) {
    if (/^<\/array/i.test(tag[0])) {
      depth -= 1;
      if (depth === 0) return xml.slice(bodyStart, tag.index);
    } else if (!/\/>\s*$/.test(tag[0])) {
      depth += 1;
    }
  }
  return null;
}

/** 위젯 PrivacyInfo.xcprivacy의 NSPrivacyAccessedAPITypes 안에 단일 <dict>로 UserDefaults + 1C8F.1이 선언돼 있는지 확인(키 순서 무관) */
function hasWidgetUserDefaultsReason(xml, reasonCode) {
  const apiArray = extractPlistArrayAfterKey(xml, 'NSPrivacyAccessedAPITypes');
  if (!apiArray) return false;
  const dictRe = /<dict>([\s\S]*?)<\/dict>/gi;
  const reasonRe = new RegExp(`<string>${reasonCode.replace(/\./g, '\\.')}<\\/string>`);
  let d;
  while ((d = dictRe.exec(apiArray)) !== null) {
    const entry = d[1];
    if (!/<key>NSPrivacyAccessedAPIType<\/key>\s*<string>NSPrivacyAccessedAPICategoryUserDefaults<\/string>/.test(entry)) {
      continue;
    }
    const reasonsArray = extractPlistArrayAfterKey(entry, 'NSPrivacyAccessedAPITypeReasons');
    if (reasonsArray && reasonRe.test(reasonsArray)) return true;
  }
  return false;
}

/** 1. 스토어·TestFlight·Play 빌드 설정·권한 최소화·PrivacyInfo·위젯 서명/App Group 정합성 */
export function checkStoreConfig({ appJson, easJson, widgetTargetSrc, widgetPrivacyPlist, launcherPluginSrc }) {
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

  // iOS TestFlight 필수 Info.plist 키·미사용 권한 0
  if (plist.ITSAppUsesNonExemptEncryption !== false) {
    errors.push('ios.infoPlist.ITSAppUsesNonExemptEncryption는 boolean false여야 함(TestFlight 수출 규정)');
  }
  if (typeof plist.NSPhotoLibraryAddUsageDescription !== 'string' || plist.NSPhotoLibraryAddUsageDescription.trim().length < 5) {
    errors.push('ios.infoPlist.NSPhotoLibraryAddUsageDescription 누락 또는 비어 있음');
  }
  for (const [key, label] of FORBIDDEN_IOS_PERMISSIONS) {
    if (plist[key] !== undefined) {
      errors.push(`ios.infoPlist.${key}(${label})이 불필요하게 선언됨`);
    }
  }
  const locs = Array.isArray(plist.CFBundleLocalizations) ? plist.CFBundleLocalizations : [];
  for (const l of ['en', 'ko']) {
    if (!locs.includes(l)) errors.push(`ios.infoPlist.CFBundleLocalizations에 '${l}' 누락`);
  }
  if (!launcherPluginSrc.includes('CFBundleDisplayName') || !launcherPluginSrc.includes('NSPhotoLibraryAddUsageDescription')) {
    errors.push('withLauncherName.js에 ko iOS CFBundleDisplayName / NSPhotoLibraryAddUsageDescription 현지화 누락');
  }

  // Apple Privacy Manifest(ITMS-91053 방지): 본 앱 + iOS 위젯 확장(.appex)
  const pm = ios.privacyManifests;
  if (!pm || typeof pm !== 'object' || Array.isArray(pm)) {
    errors.push('ios.privacyManifests 누락(App Store / TestFlight ITMS-91053 방지)');
  } else {
    if (pm.NSPrivacyTracking !== false) {
      errors.push('ios.privacyManifests.NSPrivacyTracking는 boolean false여야 함');
    }
    if (!Array.isArray(pm.NSPrivacyTrackingDomains) || pm.NSPrivacyTrackingDomains.length > 0) {
      errors.push('ios.privacyManifests.NSPrivacyTrackingDomains는 빈 배열([])이어야 함');
    }
    if (!Array.isArray(pm.NSPrivacyCollectedDataTypes)) {
      errors.push('ios.privacyManifests.NSPrivacyCollectedDataTypes는 배열이어야 함');
    }
    const apiTypes = Array.isArray(pm.NSPrivacyAccessedAPITypes) ? pm.NSPrivacyAccessedAPITypes : [];
    const ud = apiTypes.find((t) => t?.NSPrivacyAccessedAPIType === 'NSPrivacyAccessedAPICategoryUserDefaults');
    const udReasons = Array.isArray(ud?.NSPrivacyAccessedAPITypeReasons) ? ud.NSPrivacyAccessedAPITypeReasons : [];
    for (const reason of ['CA92.1', '1C8F.1']) {
      if (!udReasons.includes(reason)) {
        errors.push(`ios.privacyManifests UserDefaults 필수 사유 '${reason}' 누락`);
      }
    }
  }
  if (typeof widgetPrivacyPlist !== 'string' || !widgetPrivacyPlist.trim()) {
    errors.push('apps/mobile/targets/widget/PrivacyInfo.xcprivacy 누락(위젯 확장 ITMS-91053 방지)');
  } else {
    if (!/<key>NSPrivacyTracking<\/key>\s*<false\s*\/>/.test(widgetPrivacyPlist)) {
      errors.push('targets/widget/PrivacyInfo.xcprivacy에 NSPrivacyTracking=false 누락');
    }
    if (!/<key>NSPrivacyTrackingDomains<\/key>\s*(?:<array\s*\/>|<array>\s*<\/array>)/.test(widgetPrivacyPlist)) {
      errors.push('targets/widget/PrivacyInfo.xcprivacy에 NSPrivacyTrackingDomains 빈 배열 누락');
    }
    if (!/<key>NSPrivacyCollectedDataTypes<\/key>\s*(?:<array\s*\/>|<array>\s*<\/array>)/.test(widgetPrivacyPlist)) {
      errors.push('targets/widget/PrivacyInfo.xcprivacy에 NSPrivacyCollectedDataTypes 빈 배열 누락');
    }
    if (!hasWidgetUserDefaultsReason(widgetPrivacyPlist, '1C8F.1')) {
      errors.push('targets/widget/PrivacyInfo.xcprivacy에 UserDefaults App Group 사유 1C8F.1 누락');
    }
  }

  // 권한 최소화: 마이크 0, 녹음 0, ML Kit 0 (Stage A 밤 ASMR 백그라운드 재생은 boolean 허용)
  const audio = findPluginEntry(plugins, 'expo-audio');
  if (!audio || audio[1].microphonePermission !== false || audio[1].recordAudioAndroid !== false || typeof audio[1].enableBackgroundPlayback !== 'boolean') {
    errors.push('expo-audio 플러그인은 microphonePermission/recordAudioAndroid 모두 false이고 enableBackgroundPlayback은 boolean이어야 함');
  }
  const inkRec = findPluginEntry(plugins, './plugins/withInkRecognizer');
  if (!inkRec || inkRec[1].enabled !== false) {
    errors.push('withInkRecognizer는 1.0(키보드판)에서 enabled: false여야 함');
  }

  // iOS 위젯 App Group·번들 ID·팀 ID 전달 순서 정합성
  const appGroup = plist.MongAppGroup;
  const entGroups = ios.entitlements?.['com.apple.security.application-groups'];
  if (appGroup !== 'group.com.piousangel.mongmange') {
    errors.push(`ios.infoPlist.MongAppGroup 불일치: ${String(appGroup)}`);
  }
  if (!Array.isArray(entGroups) || !entGroups.includes(appGroup)) {
    errors.push('ios.entitlements App Group이 infoPlist.MongAppGroup과 일치하지 않음');
  }
  if (
    !widgetTargetSrc.includes('com.apple.security.application-groups') ||
    !widgetTargetSrc.includes("deploymentTarget: '16.4'") ||
    !widgetTargetSrc.includes("bundleIdentifier: '.widget'")
  ) {
    errors.push('targets/widget/expo-target.config.js에 App Group·deploymentTarget 16.4·bundleIdentifier .widget 중 누락');
  }
  const idxClosed = findPluginIndex(plugins, './plugins/withClosedTest');
  const idxUpdates = findPluginIndex(plugins, './plugins/withSelfHostedUpdates');
  const idxAppLinks = findPluginIndex(plugins, './plugins/withAppLinks');
  const idxAppleTargets = findPluginIndex(plugins, '@bacons/apple-targets');
  if (idxClosed < 0 || idxUpdates < 0 || idxAppLinks < 0 || idxAppleTargets < 0) {
    errors.push('필수 iOS 서명/테스트 플러그인(withClosedTest·withSelfHostedUpdates·withAppLinks·@bacons/apple-targets) 중 누락');
  } else {
    if (!(idxClosed < idxUpdates && idxClosed < idxAppLinks)) {
      errors.push('withClosedTest는 withSelfHostedUpdates·withAppLinks보다 앞에 있어야 함');
    }
    if (!(idxAppLinks < idxAppleTargets)) {
      errors.push('withAppLinks는 @bacons/apple-targets보다 앞에 있어야 appleTeamId가 위젯 서명에 전달됨');
    }
  }

  // EAS 빌드 프로필 정합성(closed-test · production · 원격 buildNumber 자동 증가)
  if (easJson?.cli?.appVersionSource !== 'remote') {
    errors.push(`eas.json cli.appVersionSource는 'remote'여야 함(TestFlight 빌드 번호 충돌 방지): ${String(easJson?.cli?.appVersionSource)}`);
  }
  const closed = easJson?.build?.['closed-test'];
  if (!closed) {
    errors.push('eas.json에 closed-test 프로필 없음');
  } else {
    if (closed.distribution !== 'store') errors.push(`closed-test.distribution이 store가 아님: ${String(closed.distribution)}`);
    if (closed.autoIncrement !== true) errors.push('closed-test.autoIncrement는 true여야 함(TestFlight 빌드 번호 자동 증가)');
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
    if (prod.autoIncrement !== true) errors.push('production.autoIncrement는 true여야 함');
    const penv = prod.env ?? {};
    if (penv.MONG_OTA_CHANNEL !== 'production') errors.push('production.env.MONG_OTA_CHANNEL이 production이 아님');
    if (penv.MONG_CLOSED_TEST || penv.MONG_INTERNAL_TEST) errors.push('production.env에 테스트 플래그 금지');
  }

  return { id: 'store-config', label: '스토어·TestFlight·PrivacyInfo·권한·EAS 프로필 정합성', ok: errors.length === 0, errors };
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

/** 스크린샷 목록을 스토어 프로필 규격(play-phone · play-game-featured · ios-iphone-medium · ios-ipad-13)으로 검증 */
export function validateScreenshotEntries(entries, profileName, label = profileName) {
  const profile = SCREENSHOT_PROFILES[profileName];
  if (!profile) return [`${label}: 알 수 없는 스크린샷 프로필 '${profileName}'`];

  const errors = [];
  if (entries.length < profile.minCount || entries.length > profile.maxCount) {
    errors.push(`${label}: 스크린샷 개수 ${entries.length}장이 규격 범위(${profile.minCount}~${profile.maxCount}장) 밖임`);
  }

  for (const entry of entries) {
    const tag = `${label}/${entry.name}`;
    if (FORBIDDEN_SCREENSHOT_NAME_RE.test(entry.name)) {
      errors.push(`${tag}: 위기 대응 화면은 스토어 스크린샷에 넣을 수 없음(risk-check 1-1)`);
    }
    if (!entry.name.toLowerCase().endsWith('.png')) {
      errors.push(`${tag}: PNG 파일만 허용됨`);
      continue;
    }
    if (!entry.header) {
      errors.push(`${tag}: 유효한 PNG 헤더가 아님`);
      continue;
    }
    const { width: w, height: h, hasAlpha } = entry.header;
    if (profile.noAlpha && hasAlpha) {
      errors.push(`${tag}: 알파 채널(투명도) 포함 — 스토어 제출 거절 위험`);
    }
    if (profile.maxBytes && entry.bytes > profile.maxBytes) {
      errors.push(`${tag}: 파일 크기 ${entry.bytes}B가 상한 ${profile.maxBytes}B(8MiB) 초과`);
    }
    if (profile.minSide !== undefined && (w < profile.minSide || h < profile.minSide)) {
      errors.push(`${tag}: 해상도 ${w}×${h}가 최소 변 길이(${profile.minSide}px) 미달`);
    }
    if (profile.maxSide !== undefined && (w > profile.maxSide || h > profile.maxSide)) {
      errors.push(`${tag}: 해상도 ${w}×${h}가 최대 변 길이(${profile.maxSide}px) 초과`);
    }
    if (profile.maxAspectRatio !== undefined) {
      const longSide = Math.max(w, h);
      const shortSide = Math.min(w, h);
      if (shortSide === 0 || longSide > shortSide * profile.maxAspectRatio) {
        errors.push(`${tag}: 화면비 ${(longSide / Math.max(1, shortSide)).toFixed(2)}:1이 상한 ${profile.maxAspectRatio}:1 초과(Play 거절 위험)`);
      }
    }
    if (profile.targetRatio !== undefined) {
      const longSide = Math.max(w, h);
      const shortSide = Math.min(w, h);
      const ratio = shortSide ? longSide / shortSide : 0;
      if (longSide < profile.minLong || shortSide < profile.minShort) {
        errors.push(`${tag}: 해상도 ${w}×${h}가 게임 추천 최소 규격(${profile.minShort}×${profile.minLong} 이상) 미달`);
      }
      if (Math.abs(ratio - profile.targetRatio) > profile.ratioTolerance) {
        errors.push(`${tag}: 화면비 ${ratio.toFixed(3)}:1이 16:9(9:16) 규격(${profile.targetRatio.toFixed(3)}±${profile.ratioTolerance}) 밖임`);
      }
    }
    if (profile.allowedSizes) {
      const matched = profile.allowedSizes.some(([aw, ah]) => aw === w && ah === h);
      if (!matched) {
        const expected = profile.allowedSizes.map(([aw, ah]) => `${aw}×${ah}`).join(' / ');
        errors.push(`${tag}: 해상도 ${w}×${h}가 공식 허용 규격(${expected})과 불일치`);
      }
    }
  }

  return errors;
}

function readScreenshotFilesRecursive(dirPath, prefix = '') {
  const names = readdirSync(dirPath)
    .filter((n) => !SCREENSHOT_IGNORED_FILES.has(n))
    .sort();
  const entries = [];
  for (const name of names) {
    const full = path.join(dirPath, name);
    const st = statSync(full);
    const relName = prefix ? `${prefix}/${name}` : name;
    if (st.isDirectory()) {
      entries.push(...readScreenshotFilesRecursive(full, relName));
    } else if (st.isFile()) {
      const buf = readFileSync(full);
      entries.push({ name: relName, bytes: buf.length, header: parsePngHeader(buf) });
    }
  }
  return entries;
}

/** 평면 구조 또는 로케일 하위 폴더(ko/, en/ 등)별 스크린샷 세트 수집 */
function readScreenshotSets(dirPath, baseLabel) {
  const names = readdirSync(dirPath)
    .filter((n) => !SCREENSHOT_IGNORED_FILES.has(n))
    .sort();
  const rootFiles = [];
  const subDirs = [];
  for (const name of names) {
    const full = path.join(dirPath, name);
    const st = statSync(full);
    if (st.isDirectory()) subDirs.push(name);
    else if (st.isFile()) {
      const buf = readFileSync(full);
      rootFiles.push({ name, bytes: buf.length, header: parsePngHeader(buf) });
    }
  }
  if (!subDirs.length) return [{ label: baseLabel, entries: rootFiles }];
  const sets = [];
  if (rootFiles.length) sets.push({ label: baseLabel, entries: rootFiles });
  for (const sub of subDirs) {
    sets.push({ label: `${baseLabel}/${sub}`, entries: readScreenshotFilesRecursive(path.join(dirPath, sub)) });
  }
  return sets;
}

/** 3. 스토어 스크린샷 디렉터리 규격(개수·해상도·2:1 비율·무알파·8MiB·위기 화면 제외) */
export function checkStoreScreenshots(rootDir, appJson) {
  const errors = [];
  const baseDir = path.join(rootDir, 'docs/release/store-assets');
  const mainDir = path.join(baseDir, 'screens');

  if (!existsSync(mainDir)) {
    errors.push('docs/release/store-assets/screens 디렉터리 없음');
  } else {
    for (const set of readScreenshotSets(mainDir, 'store-assets/screens')) {
      errors.push(...validateScreenshotEntries(set.entries, 'play-phone', set.label));
    }
  }

  // R1(12-24) 정식 스크린샷 세트가 추가되면 같은 게이트로 자동 검증(평면 및 ko/en 하위 폴더 모두 지원)
  const optionalDirs = [
    ['screens-play-featured', 'play-game-featured'],
    ['screens-ios', 'ios-iphone-medium'],
    ['screens-ipad', 'ios-ipad-13'],
  ];
  for (const [sub, profile] of optionalDirs) {
    const dir = path.join(baseDir, sub);
    if (existsSync(dir)) {
      for (const set of readScreenshotSets(dir, `store-assets/${sub}`)) {
        errors.push(...validateScreenshotEntries(set.entries, profile, set.label));
      }
    }
  }

  // Apple App Store 규칙: ios.supportsTablet=true이면 iPad 13" 스크린샷이 필수
  if (existsSync(path.join(baseDir, 'screens-ios')) && appJson?.expo?.ios?.supportsTablet === true && !existsSync(path.join(baseDir, 'screens-ipad'))) {
    errors.push('ios.supportsTablet=true 상태에서 screens-ios는 있으나 필수 iPad 13" 스크린샷 디렉터리(store-assets/screens-ipad)가 없음');
  }

  return { id: 'store-screenshots', label: '스토어 스크린샷 규격(해상도·비율·무알파·위기 화면 제외)', ok: errors.length === 0, errors };
}

/** docs/release/store-listing.md 구조화 파서 */
export function parseStoreListing(rawMd) {
  const md = String(rawMd ?? '').replace(/\r\n/g, '\n');
  const sec1 = extractSection(md, 1);
  const sec1Ko = extractSubSection(sec1, '1-1.');
  const sec1En = extractSubSection(sec1, '1-2.');
  const sec2 = extractSection(md, 2);
  const sec3 = extractSection(md, 3);
  const sec3Ko = extractSubSection(sec3, '3-1.');
  const sec3En = extractSubSection(sec3, '3-2.');
  const sec4 = extractSection(md, 4);
  const sec7 = extractSection(md, 7);
  const sec70 = extractSubSection(sec7, '7-0.');
  const sec71 = extractSubSection(sec7, '7-1.');
  const sec72 = extractSubSection(sec7, '7-2.');
  const sec73 = extractSubSection(sec7, '7-3.');
  const sec8 = extractSection(md, 8);
  const sec9 = extractSection(md, 9);
  const sec11 = extractSection(md, 11);

  const koNameRows = parseTableRows(sec1Ko);
  const pickRow = (rows, prefix) => rows.find((r) => r[0]?.startsWith(prefix));
  const rowTextCount = (row) => (row ? { text: stripMdInline(row[1] ?? ''), declaredChars: parseIntCell(row[2]) } : null);

  const enTableRows = parseTableRows(sec1En);
  const enNameCandidates = enTableRows
    .map((r) => {
      const col0 = r[0] ?? '';
      const col1 = stripMdInline(r[1] ?? '');
      // 1) 후보 3열 표: | ① | **Mongmangi: A Drop of Ink** (24자) | 1순위 |
      const candMatch = /^(.+?)\s*\((\d+)자\)$/.exec(col1);
      if (candMatch) return { name: stripMdInline(candMatch[1]), declaredChars: Number(candMatch[2]) };
      // 2) 확정 후 4열 표(1-1과 동일 구조): | 앱 이름(양 스토어) | **Mongmangi: A Drop of Ink** | 24 | 근거 |
      if (r.length >= 3 && /^(?:앱 이름|대안)/.test(col0)) {
        return { name: col1, declaredChars: parseIntCell(r[2]) };
      }
      return null;
    })
    .filter(Boolean);

  const enSubMatch = /App Store 부제:\s*(?:\*\*)?`([^`]+)`\s*\((\d+)자\)(?:\*\*)?/.exec(sec1En);
  const enSubAltMatch = /대안\s*(?:\*\*)?`([^`]+)`\s*\((\d+)자/.exec(sec1En);
  const enSubTableRow = pickRow(enTableRows, 'App Store 부제');
  const enSubAltTableRow = pickRow(enTableRows, '부제 대안');
  const enSubtitle = enSubMatch
    ? { text: enSubMatch[1], declaredChars: Number(enSubMatch[2]) }
    : rowTextCount(enSubTableRow);
  const enSubtitleAlt = enSubAltMatch
    ? { text: enSubAltMatch[1], declaredChars: Number(enSubAltMatch[2]) }
    : rowTextCount(enSubAltTableRow);

  const sec2Rows = parseTableRows(sec2);
  const pickSec2 = (slot, lang) => {
    const r = sec2Rows.find((row) => row[0] === slot && row[1] === lang);
    return r ? { text: stripMdInline(r[2] ?? ''), declaredChars: parseIntCell(r[3]) } : null;
  };

  const extractLong = (sub) => {
    const h = /^###\s+[^\n]*\(([\d,]+)자\)/m.exec(sub);
    const code = /```\n([\s\S]*?)\n```/.exec(sub);
    return code ? { text: code[1], declaredChars: h ? parseIntCell(h[1]) : null } : null;
  };

  const kwRows = parseTableRows(sec4);
  const pickKw = (prefix) => {
    const r = kwRows.find((row) => row[0]?.startsWith(prefix));
    return r ? { text: stripMdInline(r[1] ?? ''), declaredChars: parseIntCell(r[2]), declaredBytes: parseIntCell(r[3]) } : null;
  };

  const captions = parseTableRows(sec8)
    .filter((r) => /^\d+$/.test(r[0] ?? ''))
    .map((r) => ({ index: Number(r[0]), screen: r[1] ?? '', ko: stripMdInline(r[2] ?? ''), en: stripMdInline(r[3] ?? '') }));

  const otherFields = Object.fromEntries(parseTableRows(sec9).map((r) => [r[0], r[1] ?? '']));
  const summaryTable = Object.fromEntries(parseTableRows(sec11).map((r) => [r[0], { limit: r[1] ?? '', ko: r[2] ?? '', en: r[3] ?? '', verdict: r[4] ?? '' }]));

  return {
    koName: rowTextCount(pickRow(koNameRows, '앱 이름')),
    koNameAlt: rowTextCount(pickRow(koNameRows, '대안')),
    koSubtitle: rowTextCount(pickRow(koNameRows, 'App Store 부제')),
    koSubtitleAlt: rowTextCount(pickRow(koNameRows, '부제 대안')),
    enNameCandidates,
    enSubtitle,
    enSubtitleAlt,
    shortDesc: { ko: pickSec2('Play 짧은 설명', '한국어'), en: pickSec2('Play 짧은 설명', '영어') },
    promoText: { ko: pickSec2('App Store 홍보 문구', '한국어'), en: pickSec2('App Store 홍보 문구', '영어') },
    longDesc: { ko: extractLong(sec3Ko), en: extractLong(sec3En) },
    keywords: { ko: pickKw('한국어(권장)'), ko3: pickKw('한국어(낱말마다 3자 이상 판)'), en: pickKw('영어') },
    captions,
    privacySectionText: sec7,
    privacyTables: {
      sec70: parseTableRows(sec70),
      sec71: parseTableRows(sec71),
      sec72: parseTableRows(sec72),
      sec73: parseTableRows(sec73),
    },
    otherFields,
    summaryTable,
  };
}

function checkBannedStoreCopy(label, text, errors) {
  for (const rule of STORE_COPY_BANNED_RULES) {
    const m = rule.re.exec(text);
    if (m) errors.push(`${label}: ${rule.label} ('${m[0]}')`);
  }
  const withoutAllowedD05 = text.replace(ALLOWED_D05_PHRASES_RE, '');
  const monMatch = STANDALONE_MONETIZATION_PROMISE_RE.exec(withoutAllowedD05);
  if (monMatch) {
    errors.push(`${label}: 단독 광고·결제 없음 약속 금지('${monMatch[0]}' — D-05 범위 '화면을 가리는 광고'/'no ads that cover the screen'만 허용)`);
  }
}

function findOtherField(otherFields, prefix) {
  const hit = Object.entries(otherFields ?? {}).find(([k]) => k.startsWith(prefix));
  return hit ? hit[1] : '';
}

function checkLengthAndDeclared(label, field, maxChars, errors, minChars = 1) {
  if (!field || !field.text) {
    errors.push(`${label}: 항목 파싱 실패 또는 비어 있음`);
    return;
  }
  const actual = charLen(field.text);
  if (actual < minChars) errors.push(`${label}: 글자 수 ${actual}자가 최소 ${minChars}자 미만`);
  if (actual > maxChars) errors.push(`${label}: 글자 수 ${actual}자가 스토어 상한 ${maxChars}자 초과`);
  if (field.declaredChars !== null && field.declaredChars !== actual) {
    errors.push(`${label}: 문서 표기 글자 수(${field.declaredChars}) ≠ 실제(${actual})`);
  }
}

/** 4. 스토어 메타데이터(한·영 글자/바이트 상한·금지어·FACTS/런처 정합성·심사 메모 1.0 일치) */
export function checkStoreMetadata({ storeListingMd, siteFacts, launcherPluginSrc }) {
  const errors = [];
  const m = parseStoreListing(storeListingMd);

  // 공식 글자 수 상한 + 문서 내 표기 수치 동기화(임시 대안 행은 존재할 때만 검증)
  checkLengthAndDeclared('1-1 ko 앱 이름', m.koName, 30, errors);
  if (m.koNameAlt) checkLengthAndDeclared('1-1 ko 대안 이름', m.koNameAlt, 30, errors);
  checkLengthAndDeclared('1-1 ko App Store 부제', m.koSubtitle, 30, errors);
  if (m.koSubtitleAlt) checkLengthAndDeclared('1-1 ko 부제 대안', m.koSubtitleAlt, 30, errors);
  if (!m.enNameCandidates.length) {
    errors.push('1-2 en 앱 이름 후보 파싱 실패');
  } else {
    for (const c of m.enNameCandidates) {
      checkLengthAndDeclared(`1-2 en 이름 후보(${c.name})`, { text: c.name, declaredChars: c.declaredChars }, 30, errors);
    }
  }
  checkLengthAndDeclared('1-2 en App Store 부제', m.enSubtitle, 30, errors);
  if (m.enSubtitleAlt) checkLengthAndDeclared('1-2 en 부제 대안', m.enSubtitleAlt, 30, errors);
  checkLengthAndDeclared('2 Play 짧은 설명(ko)', m.shortDesc.ko, 80, errors);
  checkLengthAndDeclared('2 Play 짧은 설명(en)', m.shortDesc.en, 80, errors);
  checkLengthAndDeclared('2 App Store 홍보 문구(ko)', m.promoText.ko, 170, errors);
  checkLengthAndDeclared('2 App Store 홍보 문구(en)', m.promoText.en, 170, errors);
  checkLengthAndDeclared('3-1 긴 설명(ko)', m.longDesc.ko, 4000, errors, 100);
  checkLengthAndDeclared('3-2 긴 설명(en)', m.longDesc.en, 4000, errors, 100);

  // App Store 키워드: UTF-8 100바이트 상한 · 쉼표 공백/중복/빈 토큰 금지 · 3자 이상 규격(ko3 대안은 존재할 때만)
  for (const [key, label, minTokenLen, optional] of [
    ['ko', '4 키워드(ko 권장)', 1, false],
    ['ko3', '4 키워드(ko 3자 이상 판)', 3, true],
    ['en', '4 키워드(en)', 3, false],
  ]) {
    const kw = m.keywords[key];
    if (!kw || !kw.text) {
      if (!optional) errors.push(`${label}: 파싱 실패 또는 비어 있음`);
      continue;
    }
    const chars = charLen(kw.text);
    const bytes = utf8Bytes(kw.text);
    if (bytes > 100) errors.push(`${label}: UTF-8 ${bytes}바이트가 Apple 상한 100바이트 초과`);
    if (kw.declaredChars !== null && kw.declaredChars !== chars) {
      errors.push(`${label}: 문서 표기 글자 수(${kw.declaredChars}) ≠ 실제(${chars})`);
    }
    if (kw.declaredBytes !== null && kw.declaredBytes !== bytes) {
      errors.push(`${label}: 문서 표기 바이트(${kw.declaredBytes}) ≠ 실제(${bytes})`);
    }
    if (/\s,|,\s/.test(kw.text)) errors.push(`${label}: 쉼표 앞뒤 공백 금지(바이트 낭비)`);
    const tokens = kw.text.split(',');
    const seen = new Set();
    for (const tok of tokens) {
      if (!tok) {
        errors.push(`${label}: 빈 키워드 토큰 포함`);
        continue;
      }
      const low = tok.toLowerCase();
      if (seen.has(low)) errors.push(`${label}: 중복 키워드 '${tok}'`);
      seen.add(low);
      if (charLen(tok) < minTokenLen) {
        errors.push(`${label}: 키워드 '${tok}' 길이(${charLen(tok)}자)가 최소 ${minTokenLen}자 미만`);
      }
    }
  }

  // 11절 요약 표와 실제 글자 수 동기화
  const checkSummaryRow = (rowName, koActual, enActual) => {
    const row = m.summaryTable[rowName];
    if (!row) {
      errors.push(`11절 글자 수 표에 '${rowName}' 행 없음`);
      return;
    }
    const koNum = parseIntCell(row.ko);
    const enNum = parseIntCell(row.en);
    if (koActual !== null && koNum !== koActual) {
      errors.push(`11절 '${rowName}' ko 표기(${koNum}) ≠ 실제(${koActual})`);
    }
    if (enActual !== null && enNum !== enActual) {
      errors.push(`11절 '${rowName}' en 표기(${enNum}) ≠ 실제(${enActual})`);
    }
  };
  checkSummaryRow('Play 짧은 설명', m.shortDesc.ko ? charLen(m.shortDesc.ko.text) : null, m.shortDesc.en ? charLen(m.shortDesc.en.text) : null);
  checkSummaryRow('Apple 홍보 문구', m.promoText.ko ? charLen(m.promoText.ko.text) : null, m.promoText.en ? charLen(m.promoText.en.text) : null);
  checkSummaryRow('긴 설명(양 스토어)', m.longDesc.ko ? charLen(m.longDesc.ko.text) : null, m.longDesc.en ? charLen(m.longDesc.en.text) : null);

  // 공개 스토어 문구 전체(1~4·8절) 금지어·톤 검사
  const publicFields = [
    ['1-1 ko 앱 이름', m.koName?.text],
    ['1-1 ko 대안 이름', m.koNameAlt?.text],
    ['1-1 ko App Store 부제', m.koSubtitle?.text],
    ['1-1 ko 부제 대안', m.koSubtitleAlt?.text],
    ...m.enNameCandidates.map((c) => [`1-2 en 이름 후보(${c.name})`, c.name]),
    ['1-2 en App Store 부제', m.enSubtitle?.text],
    ['1-2 en 부제 대안', m.enSubtitleAlt?.text],
    ['2 Play 짧은 설명(ko)', m.shortDesc.ko?.text],
    ['2 Play 짧은 설명(en)', m.shortDesc.en?.text],
    ['2 App Store 홍보 문구(ko)', m.promoText.ko?.text],
    ['2 App Store 홍보 문구(en)', m.promoText.en?.text],
    ['3-1 긴 설명(ko)', m.longDesc.ko?.text],
    ['3-2 긴 설명(en)', m.longDesc.en?.text],
    ['4 키워드(ko 권장)', m.keywords.ko?.text],
    ['4 키워드(ko 3자 이상 판)', m.keywords.ko3?.text],
    ['4 키워드(en)', m.keywords.en?.text],
  ];
  for (const [label, text] of publicFields) {
    if (text) checkBannedStoreCopy(label, text, errors);
  }

  // 1.0 키보드 입력판 정합성: 3·4절에 미포함 손글씨 인식 표현 잔존 금지
  for (const [label, text] of [
    ['3-1 긴 설명(ko)', m.longDesc.ko?.text],
    ['3-2 긴 설명(en)', m.longDesc.en?.text],
    ['4 키워드(ko 권장)', m.keywords.ko?.text],
    ['4 키워드(ko 3자 이상 판)', m.keywords.ko3?.text],
    ['4 키워드(en)', m.keywords.en?.text],
  ]) {
    const hit = text ? HANDWRITING_LEFTOVER_RE.exec(text) : null;
    if (hit) {
      errors.push(`${label}: 1.0(키보드 입력판) 미포함 손글씨 표현 잔존('${hit[0]}')`);
    }
  }

  // 7절(Data safety · App Privacy) 1.0 정합성: 표 및 본문 전체에서 ML Kit 능동 수집 선언 금지 + Device ID·진단 = 아니요
  const sec7Groups = [
    ['7-0', m.privacyTables.sec70],
    ['7-1', m.privacyTables.sec71],
    ['7-2', m.privacyTables.sec72],
    ['7-3', m.privacyTables.sec73],
  ];
  for (const [secLabel, rows] of sec7Groups) {
    if (!rows.length) {
      errors.push(`${secLabel} 표 파싱 실패 또는 비어 있음`);
      continue;
    }
    for (const row of rows) {
      const joined = row.join(' ');
      const cleaned = joined.replace(REVIEW_MLKIT_NEGATED_RE, '');
      const mlkitHit = REVIEW_MLKIT_MENTION_RE.exec(cleaned);
      if (mlkitHit) {
        errors.push(`${secLabel} 표에 1.0 미포함 ML Kit/손글씨 인식 선언 잔존('${mlkitHit[0]}' — App Privacy 불일치 위험)`);
      }
    }
  }
  if (m.privacySectionText) {
    const sec7Prose = m.privacySectionText
      .split('\n')
      .filter((line) => {
        const trimmed = line.trim();
        return !(trimmed.startsWith('|') && trimmed.endsWith('|'));
      })
      .join('\n');
    const cleanedProse = sec7Prose.replace(REVIEW_MLKIT_NEGATED_RE, '');
    const proseHit = REVIEW_MLKIT_MENTION_RE.exec(cleanedProse);
    if (proseHit) {
      errors.push(`7절 본문에 1.0 미포함 ML Kit/손글씨 인식 선언 잔존('${proseHit[0]}' — App Privacy 불일치 위험)`);
    }
  }
  for (const [secLabel, rows, rowPrefix] of [
    ['7-1 Play Data safety', m.privacyTables.sec71, '기기 또는 기타 ID'],
    ['7-1 Play Data safety', m.privacyTables.sec71, '앱 정보 및 성능 > **진단**'],
    ['7-2 Apple App Privacy', m.privacyTables.sec72, 'Identifiers > **Device ID**'],
    ['7-2 Apple App Privacy', m.privacyTables.sec72, 'Diagnostics > **Performance Data**'],
  ]) {
    const row = rows.find((r) => (r[0] ?? '').startsWith(rowPrefix));
    if (!row) {
      errors.push(`${secLabel}: '${rowPrefix}' 행 누락`);
    } else if (!stripMdInline(row[1] ?? '').startsWith('아니요')) {
      errors.push(`${secLabel} '${rowPrefix}': 1.0(ML Kit 미포함)에서는 수집 여부가 '아니요'여야 함(현재 '${row[1]}')`);
    }
  }

  // 8절 스크린샷 캡션(최소 3장·한영 짝·금지어·위기 화면 계획 제외)
  if (m.captions.length < 3) {
    errors.push(`8절 스크린샷 캡션이 3장 미만(${m.captions.length}장)`);
  }
  for (const cap of m.captions) {
    if (!cap.ko || !cap.en) errors.push(`8절 캡션 #${cap.index}: ko/en 문구 누락`);
    if (FORBIDDEN_SCREEN_NOTE_RE.test(cap.screen)) {
      errors.push(`8절 캡션 #${cap.index}: 금지 화면('${cap.screen}')이 스크린샷 계획에 포함됨`);
    }
    if (cap.ko) checkBannedStoreCopy(`8절 캡션 #${cap.index}(ko)`, cap.ko, errors);
    if (cap.en) checkBannedStoreCopy(`8절 캡션 #${cap.index}(en)`, cap.en, errors);
  }

  // 14세 이상 대상 고지(D-06)
  if (m.longDesc.ko?.text && !m.longDesc.ko.text.includes('만 14세 이상')) {
    errors.push('3-1 긴 설명(ko)에 만 14세 이상 대상 고지 누락');
  }
  if (m.longDesc.en?.text && !/aged 14 and over/i.test(m.longDesc.en.text)) {
    errors.push('3-2 긴 설명(en)에 aged 14 and over 대상 고지 누락');
  }

  // 정본 교차 정합성(site.mjs FACTS · withLauncherName.js · 9절 필수 URL/이메일/심사 메모)
  if (siteFacts) {
    if (m.koName?.text && m.koName.text !== siteFacts.ko.name) {
      errors.push(`1-1 ko 앱 이름('${m.koName.text}') ≠ site.mjs FACTS.ko.name('${siteFacts.ko.name}')`);
    }
    if (m.shortDesc.ko?.text && !m.shortDesc.ko.text.startsWith(siteFacts.ko.tagline)) {
      errors.push('2 Play 짧은 설명(ko)이 정본 FACTS.ko.tagline으로 시작하지 않음');
    }
    if (m.promoText.ko?.text && !m.promoText.ko.text.startsWith(siteFacts.ko.tagline)) {
      errors.push('2 App Store 홍보 문구(ko)가 정본 FACTS.ko.tagline으로 시작하지 않음');
    }
    if (m.shortDesc.en?.text && !m.shortDesc.en.text.startsWith(siteFacts.en.tagline)) {
      errors.push('2 Play 짧은 설명(en)이 정본 FACTS.en.tagline으로 시작하지 않음');
    }
    if (m.promoText.en?.text && !m.promoText.en.text.startsWith(siteFacts.en.tagline)) {
      errors.push('2 App Store 홍보 문구(en)가 정본 FACTS.en.tagline으로 시작하지 않음');
    }
    const emailRow = findOtherField(m.otherFields, '개발자 이메일');
    if (!emailRow.includes(siteFacts.contact)) {
      errors.push(`9절 개발자 이메일 행에 정본 연락처(${siteFacts.contact}) 누락`);
    }
  }
  if (m.koName?.text && launcherPluginSrc && !launcherPluginSrc.includes(`'${m.koName.text}'`)) {
    errors.push(`withLauncherName.js 한국어 런처 이름이 store-listing 앱 이름('${m.koName.text}')과 불일치`);
  }

  const privacyRow = findOtherField(m.otherFields, '개인정보처리방침 URL');
  const deleteRow = findOtherField(m.otherFields, '계정 삭제 URL');
  const marketingRow = findOtherField(m.otherFields, '마케팅 URL');
  const reviewNotes = findOtherField(m.otherFields, '심사 메모');
  if (!privacyRow.includes('https://mongmang.ink/privacy')) errors.push('9절 개인정보처리방침 URL에 https://mongmang.ink/privacy 누락');
  if (!deleteRow.includes('https://mongmang.ink/delete')) errors.push('9절 계정 삭제 URL에 https://mongmang.ink/delete 누락');
  if (!marketingRow.includes('https://mongmang.ink')) errors.push('9절 마케팅 URL에 https://mongmang.ink 누락');
  if (!reviewNotes) {
    errors.push('9절 심사 메모(App Review Information) 누락');
  } else {
    const reviewWithoutNegations = reviewNotes.replace(REVIEW_MLKIT_NEGATED_RE, '');
    const mlkitHit = REVIEW_MLKIT_MENTION_RE.exec(reviewWithoutNegations);
    if (mlkitHit) {
      errors.push(`9절 심사 메모에 1.0 미포함 손글씨 인식/ML Kit 안내 잔존('${mlkitHit[0]}' — Apple 심사 불일치 위험)`);
    }
  }

  return { id: 'store-metadata', label: '스토어 메타데이터(한·영 상한·금지어·정본 정합성)', ok: errors.length === 0, errors };
}

/** 5. K1·K3 정본 ↔ 런타임 사전·위기 규칙 동기화(공개 저장소 파일만 읽기 전용 점검) */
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

/** 6. S3·Q13 개인정보처리방침 정합성 및 금지 SDK 0 검사 */
export function checkPrivacyAndSdkHygiene({ mobilePkg, testerKo, testerEn, policyKo, policyEn }) {
  const errors = [];
  const deps = Object.keys({ ...(mobilePkg?.dependencies ?? {}), ...(mobilePkg?.devDependencies ?? {}) });
  const badSdks = deps.filter((d) => BANNED_SDK_RE.test(d));
  if (badSdks.length) errors.push(`apps/mobile/package.json에 금지 SDK 포함: ${badSdks.join(', ')}`);

  if (TESTER_MLKIT_RE.test(testerKo)) errors.push('privacy-policy-tester.ko.md에 1.0 미포함 ML Kit/손글씨 인식 문구 잔존');
  if (TESTER_MLKIT_RE.test(testerEn)) errors.push('privacy-policy-tester.en.md에 1.0 미포함 ML Kit/Digital Ink 문구 잔존');

  // 01-07 iOS TestFlight 공유 URL(https://mongmang.ink/privacy) 정합성: Android Google Play + iOS TestFlight 겸용 필수
  for (const [label, md] of [
    ['privacy-policy-tester.ko.md', testerKo],
    ['privacy-policy-tester.en.md', testerEn],
  ]) {
    if (!/Google Play/i.test(md)) errors.push(`${label}에 Google Play 비공개 테스트 표기 누락`);
    if (!/TestFlight/i.test(md)) errors.push(`${label}에 iOS TestFlight 표기 누락(App Store Guideline 5.1.1 불일치 위험)`);
  }

  if (!policyKo.includes('꿈 카드 장식 기록')) errors.push('privacy-policy.ko.md 3-5에 cardObjects(꿈 카드 장식 기록) 문구 누락');
  if (!policyEn.includes('dream card ornament records')) errors.push('privacy-policy.en.md 3-5에 cardObjects(dream card ornament records) 문구 누락');

  return { id: 'privacy-sdk', label: 'S3·Q13 개인정보 문구·금지 SDK 0 정합성', ok: errors.length === 0, errors };
}

const PREFLIGHT_TARGETS = ['rc1', 'testflight'];
const PLACEHOLDER_BRACKET_RE = /[[［【〔][^\]］】〕\n]{1,300}[\]］】〕]/gu;
const OFFICER_BRACKETS_RE = /[[\]{}［］｛｝【】〔〕〖〗〘〙〚〛《》〈〉「」『』|<>＜＞｜]/u;
const OFFICER_WHOLE_BAD = new Set(['상호', '성명', '이름', '없음', '미정', 'name', 'na', 'n/a', 'none', 'null', 'tbd', 'tba', 'todo', 'x', 'xx', 'xxx', '-', '—']);
const OFFICER_PART_BAD = /미정|오너\s*기입|기입\s*예정|성명\s*또는\s*상호|\btbd\b|\bn\/a\b|\bto\s*fill\b|\bowner\b|\bplaceholder\b|\btodo\b|\bchangeme\b/iu;

function normalizeOfficerValue(v) {
  return String(v ?? '')
    .normalize('NFC')
    .replace(/\p{Cf}/gu, '')
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidOfficerValue(v) {
  if (!v || v.length > 80) return false;
  if ((v.match(/[\p{L}\p{N}]/gu) ?? []).length < 2) return false;
  if (OFFICER_BRACKETS_RE.test(v) || OFFICER_PART_BAD.test(v)) return false;
  if (OFFICER_WHOLE_BAD.has(v.toLowerCase().replace(/\s+/g, ''))) return false;
  return !looksPlaceholder(v.replace(/\s+/g, ''));
}

function parseEffectiveDateValue(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return { provided: false, ok: true, iso: '', labels: null, error: null };
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  const dt = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  const ok = Boolean(
    m &&
      dt &&
      dt.getUTCFullYear() === +m[1] &&
      dt.getUTCMonth() === +m[2] - 1 &&
      dt.getUTCDate() === +m[3] &&
      +m[1] >= 2026 &&
      +m[1] <= 2030,
  );
  if (!ok) {
    return {
      provided: true,
      ok: false,
      iso: s,
      labels: null,
      error: 'POLICY_EFFECTIVE_DATE(--effective-date) 형식이 올바르지 않음(YYYY-MM-DD 실제 날짜, 2026~2030)',
    };
  }
  return { provided: true, ok: true, iso: s, labels: effectiveLabels(s), error: null };
}

function classifyOwnerSlot(slotText) {
  if (new RegExp(EFFECTIVE_SLOT_RE.source).test(slotText)) return 'POLICY_EFFECTIVE_DATE';
  if (new RegExp(OFFICER_SLOT_RE.source).test(slotText)) return 'PRIVACY_OFFICER';
  return 'MANUAL';
}

function collectPlaceholderSlots(md, fileLabel) {
  const out = [];
  for (const m of String(md ?? '').matchAll(PLACEHOLDER_BRACKET_RE)) {
    out.push({ file: fileLabel, slot: m[0], envVar: classifyOwnerSlot(m[0]) });
  }
  return out;
}

/** 7. Day-0 iOS TestFlight 발사 게이트(Team ID 10자리·위젯 서명 전파·PrivacyInfo·EAS closed-test·테스터 방침 iOS 정합성·오너 미기입 칸) */
export function checkTestFlightDay0({
  rootDir = DEFAULT_ROOT,
  appJson,
  easJson,
  widgetTargetSrc,
  widgetPrivacyPlist,
  launcherPluginSrc,
  testerKo,
  testerEn,
  teamIdOverride = '',
  effectiveDate = '',
  effectiveDateSource = null,
  privacyOfficer = '',
  privacyOfficerSource = null,
}) {
  const errors = [];
  const expo = appJson?.expo ?? {};
  const plugins = Array.isArray(expo.plugins) ? expo.plugins : [];
  const appLinksEntry = findPluginEntry(plugins, './plugins/withAppLinks');
  const configuredTeamId = String(appLinksEntry?.[1]?.appleTeamId ?? '').trim();
  const overrideTeamId = String(teamIdOverride ?? '').trim();
  const effectiveTeamId = overrideTeamId || configuredTeamId;
  const teamIdSource = overrideTeamId ? 'cli-simulation' : configuredTeamId ? 'app.json' : 'missing';

  if (expo.ios?.appleTeamId !== undefined && String(expo.ios.appleTeamId).trim() !== '') {
    errors.push('apps/mobile/app.json expo.ios.appleTeamId를 직접 두지 말고 withAppLinks props 한 곳에만 둬야 함');
  }

  const teamCheck = validateAppleTeamId(effectiveTeamId);
  let propagation = null;
  if (!teamCheck.ok) {
    if (teamCheck.reason === 'empty') {
      errors.push(
        'apps/mobile/app.json withAppLinks.appleTeamId가 비어 있음 — Apple Developer Membership 10자리 Team ID 주입 필요 (적용: node scripts/apply-apple-team-id.mjs <TEAM_ID> --apply)',
      );
    } else {
      errors.push(`${teamIdSource === 'cli-simulation' ? '--team-id' : 'apps/mobile/app.json withAppLinks.appleTeamId'}: ${teamCheck.error}`);
    }
  } else {
    propagation = verifyAppleTeamIdPropagation(rootDir, appJson, teamCheck.teamId);
    errors.push(...propagation.errors);
  }

  // Team ID가 아직 비어 있어도 정적 설정·PrivacyInfo·EAS closed-test 회귀는 놓치지 않는다
  const baseStore = checkStoreConfig({
    appJson,
    easJson,
    widgetTargetSrc,
    widgetPrivacyPlist,
    launcherPluginSrc,
  });
  for (const e of baseStore.errors) {
    if (!errors.includes(e)) errors.push(e);
  }

  // privacy-policy-tester iOS TestFlight 겸용 기재(한·영 모두)
  const testerDocs = [
    { lang: 'ko', file: 'docs/release/privacy-policy-tester.ko.md', raw: testerKo },
    { lang: 'en', file: 'docs/release/privacy-policy-tester.en.md', raw: testerEn },
  ];
  for (const doc of testerDocs) {
    for (const [token, desc] of [
      [/Google Play/i, 'Google Play 비공개 테스트'],
      [/TestFlight/i, 'iOS TestFlight'],
      [/\biOS\b/, 'iOS 플랫폼'],
      [/iCloud/i, 'iOS iCloud 백업'],
      [/Apple Inc\./, 'Apple Inc.(App Store Connect · TestFlight) 처리위탁/국외 이전'],
    ]) {
      if (!token.test(doc.raw)) {
        errors.push(`${doc.file}에 ${desc} 표기 누락(App Store Guideline 5.1.1 정합성)`);
      }
    }
  }

  // 오너 미기입 칸(시행일·보호책임자) 검증 및 목록 보고
  const effCheck = parseEffectiveDateValue(effectiveDate);
  if (!effCheck.ok) errors.push(effCheck.error);

  const rawOfficer = String(privacyOfficer ?? '').trim();
  const normOfficer = normalizeOfficerValue(rawOfficer);
  const officerProvided = rawOfficer.length > 0;
  const officerValid = !officerProvided || isValidOfficerValue(normOfficer);
  if (officerProvided && !officerValid) {
    errors.push(
      'PRIVACY_OFFICER(--privacy-officer) 형식이 올바르지 않음(실제 성명 또는 상호: 2~80자, 괄호 [ ]·자리표시자 낱말 없이)',
    );
  }

  const ownerPlaceholders = [];
  for (const doc of testerDocs) {
    const originalSlots = collectPlaceholderSlots(doc.raw, doc.file);
    let simulated = doc.raw;
    if (effCheck.provided && effCheck.ok && effCheck.labels) {
      simulated = fillEffective(simulated, effCheck.labels[doc.lang]);
    }
    if (officerProvided && officerValid) {
      simulated = fillOfficer(simulated, normOfficer);
    }
    const remainingSlots = collectPlaceholderSlots(simulated, doc.file);
    const remainingSet = new Set(remainingSlots.map((s) => s.slot));

    for (const slot of originalSlots) {
      if (!remainingSet.has(slot.slot)) {
        const src =
          slot.envVar === 'POLICY_EFFECTIVE_DATE'
            ? effectiveDateSource === 'cli'
              ? 'filled-via-cli'
              : 'filled-via-env'
            : slot.envVar === 'PRIVACY_OFFICER'
              ? privacyOfficerSource === 'cli'
                ? 'filled-via-cli'
                : 'filled-via-env'
              : 'filled';
        ownerPlaceholders.push({ ...slot, status: src });
      }
    }
    for (const slot of remainingSlots) {
      ownerPlaceholders.push({ ...slot, status: 'missing' });
      const hint =
        slot.envVar === 'POLICY_EFFECTIVE_DATE'
          ? '배포 env POLICY_EFFECTIVE_DATE=YYYY-MM-DD 또는 문서 직접 기입'
          : slot.envVar === 'PRIVACY_OFFICER'
            ? '배포 env PRIVACY_OFFICER="<성명 또는 상호>" 또는 문서 직접 기입'
            : '문서 직접 기입 필요';
      errors.push(`${slot.file} 오너 미기입 칸 남음: ${slot.slot} (${hint})`);
    }
  }

  const day0 = {
    teamId: {
      configured: configuredTeamId,
      effective: teamCheck.teamId,
      source: teamIdSource,
      valid: teamCheck.ok,
    },
    widgetPropagation: propagation
      ? {
          ok: propagation.ok,
          resolvedIosAppleTeamId: propagation.resolvedIosAppleTeamId,
          bundleIdentifier: propagation.bundleIdentifier,
          widgetBundleIdentifier: propagation.widgetBundleIdentifier,
          widgetAppGroups: propagation.widgetAppGroups,
          widgetDeploymentTarget: propagation.widgetDeploymentTarget,
          closedTestStrippedLinks: propagation.closedTestStrippedLinks,
          productionPropagated: propagation.productionPropagated,
        }
      : {
          ok: false,
          resolvedIosAppleTeamId: null,
          bundleIdentifier: expo.ios?.bundleIdentifier ?? null,
          widgetBundleIdentifier: null,
          widgetAppGroups: [],
          widgetDeploymentTarget: null,
          closedTestStrippedLinks: false,
          productionPropagated: false,
        },
    ownerPlaceholders,
  };

  return {
    id: 'testflight-day0',
    label: 'Day-0 iOS TestFlight 발사 준비(Team ID·위젯 전파·PrivacyInfo·방침·오너 기입 칸)',
    ok: errors.length === 0,
    errors,
    day0,
  };
}

/** CLI 인자 해석 */
export function parsePreflightArgs(argv) {
  let json = false;
  let target = 'rc1';
  let teamId = '';
  let effectiveDate = '';
  let privacyOfficer = '';

  const readOpt = (arg, name, next) => {
    const raw = arg === name ? next : arg.slice(name.length + 1);
    if (raw === undefined || !raw.trim() || raw.startsWith('--')) return { error: `${name}에 값이 없습니다` };
    return { value: raw, consumedNext: arg === name };
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') {
      json = true;
    } else if (arg === '--target' || arg.startsWith('--target=')) {
      const r = readOpt(arg, '--target', argv[i + 1]);
      if (r.error) return { error: r.error };
      if (!PREFLIGHT_TARGETS.includes(r.value)) {
        return { error: `--target은 ${PREFLIGHT_TARGETS.join(' | ')} 중 하나여야 합니다: ${r.value}` };
      }
      target = r.value;
      if (r.consumedNext) i += 1;
    } else if (arg === '--team-id' || arg.startsWith('--team-id=')) {
      const r = readOpt(arg, '--team-id', argv[i + 1]);
      if (r.error) return { error: r.error };
      teamId = r.value;
      if (r.consumedNext) i += 1;
    } else if (arg === '--effective-date' || arg.startsWith('--effective-date=')) {
      const r = readOpt(arg, '--effective-date', argv[i + 1]);
      if (r.error) return { error: r.error };
      effectiveDate = r.value;
      if (r.consumedNext) i += 1;
    } else if (arg === '--privacy-officer' || arg.startsWith('--privacy-officer=')) {
      const r = readOpt(arg, '--privacy-officer', argv[i + 1]);
      if (r.error) return { error: r.error };
      privacyOfficer = r.value;
      if (r.consumedNext) i += 1;
    } else {
      return { error: `모르는 인자: ${arg}` };
    }
  }

  if (target !== 'testflight' && (teamId || effectiveDate || privacyOfficer)) {
    return { error: '--team-id / --effective-date / --privacy-officer는 --target testflight와 함께 사용해야 합니다' };
  }

  return { json, target, teamId, effectiveDate, privacyOfficer };
}

/** 전체 RC1 사전 출시 게이트 실행(target='testflight' 지정 시 Day-0 TestFlight 7번째 게이트 포함) */
export function runPreflight(rootDir = DEFAULT_ROOT, options = {}) {
  const target = options?.target ?? 'rc1';
  if (!PREFLIGHT_TARGETS.includes(target)) {
    throw new Error(`알 수 없는 preflight target: ${String(target)}`);
  }

  const readUtf8 = (rel) => readFileSync(path.join(rootDir, rel), 'utf8');
  const readJson = (rel) => JSON.parse(readUtf8(rel));

  const appJson = readJson('apps/mobile/app.json');
  const easJson = readJson('apps/mobile/eas.json');
  const mobilePkg = readJson('apps/mobile/package.json');
  const launcherPluginSrc = readUtf8('apps/mobile/plugins/withLauncherName.js');
  const widgetTargetSrc = readUtf8('apps/mobile/targets/widget/expo-target.config.js');
  const testerKo = readUtf8('docs/release/privacy-policy-tester.ko.md');
  const testerEn = readUtf8('docs/release/privacy-policy-tester.en.md');

  const widgetPrivacyPath = path.join(rootDir, 'apps/mobile/targets/widget/PrivacyInfo.xcprivacy');
  const widgetPrivacyPlist = existsSync(widgetPrivacyPath) ? readFileSync(widgetPrivacyPath, 'utf8') : '';

  const results = [
    checkStoreConfig({
      appJson,
      easJson,
      widgetTargetSrc,
      widgetPrivacyPlist,
      launcherPluginSrc,
    }),
    checkStoreAssets(rootDir, appJson),
    checkStoreScreenshots(rootDir, appJson),
    checkStoreMetadata({
      storeListingMd: readUtf8('docs/release/store-listing.md'),
      siteFacts: { ko: FACTS.ko, en: FACTS.en, contact: CONTACT },
      launcherPluginSrc,
    }),
    checkLexiconAndRulesSync(rootDir),
    checkPrivacyAndSdkHygiene({
      mobilePkg,
      testerKo,
      testerEn,
      policyKo: readUtf8('docs/release/privacy-policy.ko.md'),
      policyEn: readUtf8('docs/release/privacy-policy.en.md'),
    }),
  ];

  if (target === 'testflight') {
    const env = options?.env ?? {};
    const cliEffective = String(options?.effectiveDate ?? '').trim();
    const envEffective = String(env.POLICY_EFFECTIVE_DATE ?? '').trim();
    const cliOfficer = String(options?.privacyOfficer ?? '').trim();
    const envOfficer = String(env.PRIVACY_OFFICER ?? '').trim();

    const tfCheck = checkTestFlightDay0({
      rootDir,
      appJson,
      easJson,
      widgetTargetSrc,
      widgetPrivacyPlist,
      launcherPluginSrc,
      testerKo,
      testerEn,
      teamIdOverride: options?.teamId ?? '',
      effectiveDate: cliEffective || envEffective,
      effectiveDateSource: cliEffective ? 'cli' : envEffective ? 'env' : null,
      privacyOfficer: cliOfficer || envOfficer,
      privacyOfficerSource: cliOfficer ? 'cli' : envOfficer ? 'env' : null,
    });
    results.push({ id: tfCheck.id, label: tfCheck.label, ok: tfCheck.ok, errors: tfCheck.errors });
    return { ok: results.every((r) => r.ok), target: 'testflight', results, day0: tfCheck.day0 };
  }

  return { ok: results.every((r) => r.ok), results };
}

/** Day-0 iOS TestFlight 전용 프리플라이트 단축 진입점 */
export function runTestFlightPreflight(rootDir = DEFAULT_ROOT, options = {}) {
  return runPreflight(rootDir, { ...options, target: 'testflight' });
}

function resolveRealPath(p) {
  try {
    return realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

if (process.argv[1] && resolveRealPath(path.resolve(process.argv[1])) === resolveRealPath(fileURLToPath(import.meta.url))) {
  const parsed = parsePreflightArgs(process.argv.slice(2));
  if (parsed.error) {
    console.error(
      `rc1-preflight: ${parsed.error}\n사용: node scripts/rc1-preflight.mjs [--json] [--target rc1|testflight] [--team-id <TEAM_ID>] [--effective-date <YYYY-MM-DD>] [--privacy-officer <NAME>]`,
    );
    process.exit(2);
  }

  const report = runPreflight(DEFAULT_ROOT, {
    target: parsed.target,
    teamId: parsed.teamId,
    effectiveDate: parsed.effectiveDate,
    privacyOfficer: parsed.privacyOfficer,
    env: process.env,
  });

  if (parsed.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    for (const r of report.results) {
      console.log(`${r.ok ? 'PASS' : 'FAIL'} [${r.id}] ${r.label}`);
      for (const e of r.errors) console.log(`  - ${e}`);
    }
    if (report.day0) {
      const missingSlots = report.day0.ownerPlaceholders.filter((p) => p.status === 'missing');
      console.log('\nDay-0 TestFlight 요약:');
      console.log(
        `  - Apple Team ID: ${report.day0.teamId.valid ? `${report.day0.teamId.effective} (${report.day0.teamId.source})` : `미설정/오류 (${report.day0.teamId.source})`}`,
      );
      console.log(
        `  - 위젯 서명 전파: ${report.day0.widgetPropagation.ok ? `PASS (${report.day0.widgetPropagation.widgetBundleIdentifier}, ${report.day0.widgetPropagation.widgetAppGroups.join(', ')})` : '대기/실패'}`,
      );
      console.log(`  - 오너 미기입 칸(privacy-policy-tester): ${missingSlots.length}건`);
      for (const slot of missingSlots) {
        console.log(`      * ${slot.file}: ${slot.slot} [${slot.envVar}]`);
      }
    }
    const prefix = parsed.target === 'testflight' ? 'RC1 TestFlight Day-0 preflight' : 'RC1 preflight';
    console.log(`\n${prefix}: ${report.ok ? 'PASS' : 'FAIL'} (${report.results.filter((r) => r.ok).length}/${report.results.length})`);
  }
  process.exit(report.ok ? 0 : 1);
}
