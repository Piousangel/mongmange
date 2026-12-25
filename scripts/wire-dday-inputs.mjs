#!/usr/bin/env node
// D-Day 10분 TestFlight 출시 턴키 공란 치환·검증 스크립트.
// 기본값은 --dry-run(디스크 무변경). --check는 현재 저장소의 잔여 공란을 읽기 전용으로 감사하고,
// --apply 지정 시에만 모든 입력 검증과 iOS 위젯 전파 시뮬레이션 통과 후 디스크에 반영한다.
// 순수 Node 내장만 사용(네트워크 0 · 외부 의존성 0).
//
// 사용:
//   node scripts/wire-dday-inputs.mjs --check [--json] [--root <dir>]
//   node scripts/wire-dday-inputs.mjs \
//     --team-id <10자리영대문자숫자> \
//     --asc-app-id <숫자6~12자리> \
//     --privacy-officer "<성명 또는 상호>" \
//     --effective-date <YYYY-MM-DD> \
//     [--contact-email <email>] \
//     [--privacy-url <https://...>] \
//     [--support-url <https://...>] \
//     [--apple-id <email>] \
//     [--dry-run | --apply] [--json] [--root <dir>]
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONTACT,
  EFFECTIVE_SLOT_RE,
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

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const ASC_APP_ID_RE = /^\d{6,12}$/;
export const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}$/;
const INJECTION_RE = /[<>"'`;\\\0\r\n]|(?:javascript|vbscript|data):|<\s*\/?\s*script|on[a-z]+\s*=/i;
const OFFICER_BRACKETS_RE = /[[\]{}［］｛｝【】〔〕〖〗〘〙〚〛《》〈〉「」『』|<>＜＞｜]/u;
const OFFICER_WHOLE_BAD = new Set([
  '상호',
  '성명',
  '이름',
  '없음',
  '미정',
  'name',
  'na',
  'n/a',
  'none',
  'null',
  'tbd',
  'tba',
  'todo',
  'x',
  'xx',
  'xxx',
  '-',
  '—',
]);
const OFFICER_PART_BAD =
  /미정|오너\s*기입|기입\s*예정|성명\s*또는\s*상호|\btbd\b|\bn\/a\b|\bto\s*fill\b|\bowner\b|\bplaceholder\b|\btodo\b|\bchangeme\b/iu;
const PLACEHOLDER_DOMAIN_RE = /(?:^|\.)(?:example\.(?:com|org|net)|localhost|invalid|test)$/i;

const STORE_SLOTS = {
  privacyUrl: /\[오너 게시 후 기입\]/g,
  supportUrl: /\[오너 결정: 방침과 같은 사이트의 문의 페이지 권장\]/g,
  contactEmail: /\[연락 이메일 — 오너 기입\. FACTS F11은 hello@mongmang\.ink\]/g,
  copyrightOwner: /\[운영자 실명 — 오너 기입\]/g,
};

function hasInjection(value) {
  return INJECTION_RE.test(String(value ?? ''));
}

export function validateAscAppId(raw) {
  const value = String(raw ?? '').trim();
  if (!value) {
    return {
      ok: false,
      value: '',
      reason: 'empty',
      error: 'ascAppId가 비어 있음(App Store Connect → App Information → Apple ID 순수 숫자 6~12자리 필요)',
    };
  }
  if (hasInjection(value) || !ASC_APP_ID_RE.test(value)) {
    return {
      ok: false,
      value,
      reason: 'format',
      error: 'ascAppId 형식이 올바르지 않음(순수 숫자 6~12자리, ^\\d{6,12}$)',
    };
  }
  if (looksPlaceholder(value)) {
    return {
      ok: false,
      value,
      reason: 'placeholder',
      error: 'ascAppId가 자리표시자 값으로 판별됨(실제 App Store Connect Apple ID 필요)',
    };
  }
  return { ok: true, value, reason: 'ok', error: null };
}

export function validateEffectiveDate(raw) {
  const value = String(raw ?? '').trim();
  if (!value) {
    return {
      ok: false,
      value: '',
      labels: null,
      reason: 'empty',
      error: 'effectiveDate가 비어 있음(YYYY-MM-DD 실제 게시일 필요)',
    };
  }
  if (hasInjection(value)) {
    return {
      ok: false,
      value,
      labels: null,
      reason: 'injection',
      error: 'effectiveDate에 허용되지 않는 제어/스크립트 문자가 포함됨',
    };
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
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
      ok: false,
      value,
      labels: null,
      reason: 'format',
      error: 'effectiveDate 형식이 올바르지 않음(YYYY-MM-DD 실제 날짜, 2026~2030)',
    };
  }
  return { ok: true, value, labels: effectiveLabels(value), reason: 'ok', error: null };
}

export function normalizeOfficer(raw) {
  return String(raw ?? '')
    .normalize('NFC')
    .replace(/\p{Cf}/gu, '')
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function validatePrivacyOfficer(raw) {
  const rawStr = String(raw ?? '');
  if (hasInjection(rawStr)) {
    return {
      ok: false,
      value: rawStr.trim(),
      reason: 'injection',
      error: 'privacyOfficer에 HTML/JS 인젝션 의심 문자(<, >, 따옴표, 세미콜론 등)가 포함됨',
    };
  }
  const value = normalizeOfficer(rawStr);
  if (!value) {
    return {
      ok: false,
      value: '',
      reason: 'empty',
      error: 'privacyOfficer가 비어 있음(개인정보 보호책임자 성명 또는 상호 필요)',
    };
  }
  if (value.length > 80 || (value.match(/[\p{L}\p{N}]/gu) ?? []).length < 2) {
    return {
      ok: false,
      value,
      reason: 'format',
      error: 'privacyOfficer 길이가 올바르지 않음(의미 있는 글자 2자 이상·80자 이하)',
    };
  }
  if (
    OFFICER_BRACKETS_RE.test(value) ||
    OFFICER_PART_BAD.test(value) ||
    OFFICER_WHOLE_BAD.has(value.toLowerCase().replace(/\s+/g, '')) ||
    looksPlaceholder(value.replace(/\s+/g, ''))
  ) {
    return {
      ok: false,
      value,
      reason: 'placeholder',
      error: 'privacyOfficer에 괄호 또는 자리표시자 문구가 포함됨',
    };
  }
  return { ok: true, value, reason: 'ok', error: null };
}

export function validateEmail(raw, label = 'contactEmail') {
  const value = String(raw ?? '').trim();
  if (!value) {
    return {
      ok: false,
      value: '',
      reason: 'empty',
      error: `${label}이 비어 있음`,
    };
  }
  if (hasInjection(value) || value.length > 254 || value.includes('..') || !EMAIL_RE.test(value)) {
    return {
      ok: false,
      value,
      reason: 'format',
      error: `${label} 이메일 형식이 올바르지 않음`,
    };
  }
  const domain = value.split('@')[1] ?? '';
  if (PLACEHOLDER_DOMAIN_RE.test(domain)) {
    return {
      ok: false,
      value,
      reason: 'placeholder',
      error: `${label}에 예시 도메인(${domain})은 사용할 수 없음`,
    };
  }
  return { ok: true, value, reason: 'ok', error: null };
}

export function validateHttpsUrl(raw, label = 'url') {
  const value = String(raw ?? '').trim();
  if (!value) {
    return { ok: false, value: '', reason: 'empty', error: `${label}이 비어 있음` };
  }
  if (hasInjection(value) || /\s/.test(value)) {
    return { ok: false, value, reason: 'injection', error: `${label}에 허용되지 않는 문자 또는 공백이 포함됨` };
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, value, reason: 'format', error: `${label} URL 형식이 올바르지 않음` };
  }
  if (parsed.protocol !== 'https:' || !parsed.hostname.includes('.') || PLACEHOLDER_DOMAIN_RE.test(parsed.hostname)) {
    return {
      ok: false,
      value,
      reason: 'format',
      error: `${label}은 실제 운영 https:// 도메인이어야 함`,
    };
  }
  return { ok: true, value, reason: 'ok', error: null };
}

function findLineNumber(content, needleOrRe) {
  const lines = String(content ?? '').split('\n');
  const re = needleOrRe instanceof RegExp ? new RegExp(needleOrRe.source, needleOrRe.flags.replace('g', '')) : null;
  for (let i = 0; i < lines.length; i++) {
    if (re ? re.test(lines[i]) : lines[i].includes(needleOrRe)) return i + 1;
  }
  return null;
}

function findPluginIndex(plugins, name) {
  if (!Array.isArray(plugins)) return -1;
  return plugins.findIndex((p) => p === name || (Array.isArray(p) && p[0] === name));
}

function scanContentSlots(files) {
  const missing = [];

  // 1) apps/mobile/app.json — withAppLinks.appleTeamId
  const appJson = files.appJson;
  const plugins = appJson?.expo?.plugins ?? [];
  const appLinksIdx = findPluginIndex(plugins, './plugins/withAppLinks');
  const currentTeamId =
    appLinksIdx >= 0 && Array.isArray(plugins[appLinksIdx]) && plugins[appLinksIdx][1]
      ? String(plugins[appLinksIdx][1].appleTeamId ?? '').trim()
      : '';
  const teamCheck = validateAppleTeamId(currentTeamId);
  if (!teamCheck.ok) {
    missing.push({
      id: 'apple-team-id',
      scope: 'required-testflight',
      file: 'apps/mobile/app.json',
      line: findLineNumber(files.appJsonRaw, '"appleTeamId"'),
      placeholder: currentTeamId || '""',
      flag: '--team-id',
      reason: teamCheck.error,
    });
  }

  // 2) apps/mobile/eas.json — submit.closed-test.ios / submit.production.ios ascAppId & appleTeamId
  const easJson = files.easJson;
  const prodIos = easJson?.submit?.production?.ios ?? {};
  const closedIos = easJson?.submit?.['closed-test']?.ios ?? {};
  const currentAscId = String(closedIos.ascAppId ?? prodIos.ascAppId ?? '').trim();
  const ascCheck = validateAscAppId(currentAscId);
  if (!ascCheck.ok) {
    missing.push({
      id: 'asc-app-id',
      scope: 'required-testflight',
      file: 'apps/mobile/eas.json',
      line: findLineNumber(files.easJsonRaw, '"submit"'),
      placeholder: currentAscId || '{}',
      flag: '--asc-app-id',
      reason: ascCheck.error,
    });
  }
  const easTeamId = String(closedIos.appleTeamId ?? prodIos.appleTeamId ?? '').trim();
  if (!validateAppleTeamId(easTeamId).ok) {
    missing.push({
      id: 'eas-submit-team-id',
      scope: 'required-testflight',
      file: 'apps/mobile/eas.json',
      line: findLineNumber(files.easJsonRaw, '"submit"'),
      placeholder: easTeamId || '{}',
      flag: '--team-id',
      reason: 'eas.json submit.closed-test.ios / production.ios.appleTeamId 미설정',
    });
  }

  // 3) privacy-policy-tester.ko.md & .en.md — 실제 공란 4칸
  const policyFiles = [
    ['privacy-tester-ko', 'docs/release/privacy-policy-tester.ko.md', files.testerKo],
    ['privacy-tester-en', 'docs/release/privacy-policy-tester.en.md', files.testerEn],
  ];
  for (const [prefix, relPath, raw] of policyFiles) {
    const effRe = new RegExp(EFFECTIVE_SLOT_RE.source);
    const effMatch = effRe.exec(raw);
    if (effMatch) {
      missing.push({
        id: `${prefix}-effective-date`,
        scope: 'required-privacy-4',
        file: relPath,
        line: findLineNumber(raw, effRe),
        placeholder: effMatch[0],
        flag: '--effective-date',
        reason: '개인정보처리방침 테스터판 시행일 미기입',
      });
    }
    const offRe = new RegExp(OFFICER_SLOT_RE.source);
    const offMatch = offRe.exec(raw);
    if (offMatch) {
      missing.push({
        id: `${prefix}-officer`,
        scope: 'required-privacy-4',
        file: relPath,
        line: findLineNumber(raw, offRe),
        placeholder: offMatch[0],
        flag: '--privacy-officer',
        reason: '개인정보처리방침 테스터판 보호책임자 성명/상호 미기입',
      });
    }
  }

  // 4) store-listing.md 9절 — 스토어 제출 콘솔 공란 4칸
  const storeSlotDefs = [
    ['store-privacy-url', STORE_SLOTS.privacyUrl, '--privacy-url', '스토어 등록 9절 개인정보처리방침 URL 미기입'],
    ['store-support-url', STORE_SLOTS.supportUrl, '--support-url', '스토어 등록 9절 지원 URL 미기입'],
    ['store-contact-email', STORE_SLOTS.contactEmail, '--contact-email', '스토어 등록 9절 개발자 이메일 미기입'],
    ['store-copyright-owner', STORE_SLOTS.copyrightOwner, '--privacy-officer', '스토어 등록 9절 저작권 운영자 실명 미기입'],
  ];
  for (const [id, re, flag, reason] of storeSlotDefs) {
    const single = new RegExp(re.source);
    const m = single.exec(files.storeListing);
    if (m) {
      missing.push({
        id,
        scope: 'store-listing-sec9',
        file: 'docs/release/store-listing.md',
        line: findLineNumber(files.storeListing, single),
        placeholder: m[0],
        flag,
        reason,
      });
    }
  }

  return missing;
}

function readTargetFiles(rootDir) {
  const paths = {
    appJson: path.join(rootDir, 'apps/mobile/app.json'),
    easJson: path.join(rootDir, 'apps/mobile/eas.json'),
    testerKo: path.join(rootDir, 'docs/release/privacy-policy-tester.ko.md'),
    testerEn: path.join(rootDir, 'docs/release/privacy-policy-tester.en.md'),
    storeListing: path.join(rootDir, 'docs/release/store-listing.md'),
  };
  for (const [k, full] of Object.entries(paths)) {
    if (!existsSync(full)) {
      throw new Error(`필수 파일 누락(${k}): ${path.relative(rootDir, full)}`);
    }
  }
  const appJsonRaw = readFileSync(paths.appJson, 'utf8');
  const easJsonRaw = readFileSync(paths.easJson, 'utf8');
  return {
    paths,
    appJsonRaw,
    appJson: JSON.parse(appJsonRaw),
    easJsonRaw,
    easJson: JSON.parse(easJsonRaw),
    testerKo: readFileSync(paths.testerKo, 'utf8'),
    testerEn: readFileSync(paths.testerEn, 'utf8'),
    storeListing: readFileSync(paths.storeListing, 'utf8'),
  };
}

/** 현재 저장소의 D-Day 미기입 공란을 읽기 전용으로 감사한다. */
export function checkDdayInputs(rootDir = DEFAULT_ROOT) {
  let files;
  try {
    files = readTargetFiles(rootDir);
  } catch (e) {
    return { ok: false, mode: 'check', missing: [], errors: [e.message] };
  }
  const missing = scanContentSlots(files);
  return {
    ok: missing.length === 0,
    mode: 'check',
    missingCount: missing.length,
    privacyMissingCount: missing.filter((m) => m.scope === 'required-privacy-4').length,
    testflightMissingCount: missing.filter((m) => m.scope === 'required-testflight').length,
    storeListingMissingCount: missing.filter((m) => m.scope === 'store-listing-sec9').length,
    missing,
    errors: missing.map((m) => `${m.file}:${m.line ?? '?'} ${m.placeholder} (${m.flag})`),
  };
}

/**
 * D-Day 입력값 검증 · 드라이런(기본) · 적용(--apply).
 * 단 하나의 검증이라도 실패하면 어떤 파일도 수정하지 않는다.
 */
export function wireDdayInputs({
  rootDir = DEFAULT_ROOT,
  teamId,
  ascAppId,
  privacyOfficer,
  effectiveDate,
  contactEmail = CONTACT,
  privacyUrl = 'https://mongmang.ink/privacy',
  supportUrl = 'https://mongmang.ink',
  appleId = '',
  apply = false,
} = {}) {
  const mode = apply ? 'apply' : 'dry-run';
  const errors = [];

  const teamCheck = validateAppleTeamId(teamId);
  if (!teamCheck.ok) errors.push(teamCheck.error);

  const ascCheck = validateAscAppId(ascAppId);
  if (!ascCheck.ok) errors.push(ascCheck.error);

  const offCheck = validatePrivacyOfficer(privacyOfficer);
  if (!offCheck.ok) errors.push(offCheck.error);

  const effCheck = validateEffectiveDate(effectiveDate);
  if (!effCheck.ok) errors.push(effCheck.error);

  const emailCheck = validateEmail(contactEmail, 'contactEmail');
  if (!emailCheck.ok) errors.push(emailCheck.error);

  const privUrlCheck = validateHttpsUrl(privacyUrl, 'privacyUrl');
  if (!privUrlCheck.ok) errors.push(privUrlCheck.error);

  const suppUrlCheck = validateHttpsUrl(supportUrl, 'supportUrl');
  if (!suppUrlCheck.ok) errors.push(suppUrlCheck.error);

  let appleIdVal = '';
  if (String(appleId ?? '').trim()) {
    const appleIdCheck = validateEmail(appleId, 'appleId');
    if (!appleIdCheck.ok) errors.push(appleIdCheck.error);
    else appleIdVal = appleIdCheck.value;
  }

  if (errors.length > 0) {
    return {
      ok: false,
      mode,
      changed: false,
      filesChanged: [],
      remainingAfter: null,
      propagation: null,
      errors,
    };
  }

  let files;
  try {
    files = readTargetFiles(rootDir);
  } catch (e) {
    return {
      ok: false,
      mode,
      changed: false,
      filesChanged: [],
      remainingAfter: null,
      propagation: null,
      errors: [e.message],
    };
  }

  // 1) app.json 갱신(시뮬레이션)
  const nextAppJson = structuredClone(files.appJson);
  const plugins = nextAppJson?.expo?.plugins;
  const appLinksIdx = findPluginIndex(plugins, './plugins/withAppLinks');
  if (appLinksIdx < 0) {
    return {
      ok: false,
      mode,
      changed: false,
      filesChanged: [],
      remainingAfter: null,
      propagation: null,
      errors: ['apps/mobile/app.json plugins에 ./plugins/withAppLinks 항목이 없음'],
    };
  }
  const existingEntry = plugins[appLinksIdx];
  const existingProps = Array.isArray(existingEntry) && existingEntry[1] ? existingEntry[1] : {};
  nextAppJson.expo.plugins[appLinksIdx] = [
    './plugins/withAppLinks',
    { ...existingProps, appleTeamId: teamCheck.teamId },
  ];

  const propagation = verifyAppleTeamIdPropagation(rootDir, nextAppJson, teamCheck.teamId);
  if (!propagation.ok) {
    return {
      ok: false,
      mode,
      changed: false,
      filesChanged: [],
      remainingAfter: null,
      propagation,
      errors: propagation.errors,
    };
  }

  // 2) eas.json submit 블록 갱신(시뮬레이션)
  const nextEasJson = structuredClone(files.easJson);
  if (!nextEasJson.submit || typeof nextEasJson.submit !== 'object') nextEasJson.submit = {};
  const iosSubmitPatch = {
    appleTeamId: teamCheck.teamId,
    ascAppId: ascCheck.value,
    ...(appleIdVal ? { appleId: appleIdVal } : {}),
  };
  nextEasJson.submit.production = {
    ...(nextEasJson.submit.production ?? {}),
    ios: {
      ...(nextEasJson.submit.production?.ios ?? {}),
      ...iosSubmitPatch,
    },
  };
  nextEasJson.submit['closed-test'] = {
    ...(nextEasJson.submit['closed-test'] ?? {}),
    ios: {
      ...(nextEasJson.submit['closed-test']?.ios ?? {}),
      ...iosSubmitPatch,
    },
  };

  // 3) privacy-policy-tester.ko.md & .en.md 공란 4칸 치환
  const nextTesterKo = fillEffective(fillOfficer(files.testerKo, offCheck.value), effCheck.labels.ko);
  const nextTesterEn = fillEffective(fillOfficer(files.testerEn, offCheck.value), effCheck.labels.en);

  // 4) store-listing.md 9절 공란 4칸 치환(기존 정본 주소·연락처 유지하며 []만 실값으로 교체)
  const nextStoreListing = files.storeListing
    .replace(STORE_SLOTS.privacyUrl, () => `\`${privUrlCheck.value}\``)
    .replace(STORE_SLOTS.supportUrl, () => `\`${suppUrlCheck.value}\``)
    .replace(STORE_SLOTS.contactEmail, () => `\`${emailCheck.value}\``)
    .replace(STORE_SLOTS.copyrightOwner, () => offCheck.value);

  const nextAppJsonRaw = `${JSON.stringify(nextAppJson, null, 2)}\n`;
  const nextEasJsonRaw = `${JSON.stringify(nextEasJson, null, 2)}\n`;

  const simulated = {
    appJsonRaw: nextAppJsonRaw,
    appJson: nextAppJson,
    easJsonRaw: nextEasJsonRaw,
    easJson: nextEasJson,
    testerKo: nextTesterKo,
    testerEn: nextTesterEn,
    storeListing: nextStoreListing,
  };
  const remainingAfter = scanContentSlots(simulated);
  if (remainingAfter.length > 0) {
    return {
      ok: false,
      mode,
      changed: false,
      filesChanged: [],
      remainingAfter,
      propagation,
      errors: remainingAfter.map((m) => `치환 후 잔여 공란: ${m.file}:${m.line ?? '?'} ${m.placeholder}`),
    };
  }

  const pendingWrites = [
    ['apps/mobile/app.json', files.paths.appJson, files.appJsonRaw, nextAppJsonRaw],
    ['apps/mobile/eas.json', files.paths.easJson, files.easJsonRaw, nextEasJsonRaw],
    ['docs/release/privacy-policy-tester.ko.md', files.paths.testerKo, files.testerKo, nextTesterKo],
    ['docs/release/privacy-policy-tester.en.md', files.paths.testerEn, files.testerEn, nextTesterEn],
    ['docs/release/store-listing.md', files.paths.storeListing, files.storeListing, nextStoreListing],
  ];

  const filesChanged = pendingWrites.filter(([, , before, after]) => before !== after).map(([rel]) => rel);
  const changed = filesChanged.length > 0;

  if (apply) {
    for (const [, full, before, after] of pendingWrites) {
      if (before !== after) writeFileSync(full, after, 'utf8');
    }
    const postCheck = checkDdayInputs(rootDir);
    if (!postCheck.ok) {
      return {
        ok: false,
        mode,
        changed,
        filesChanged,
        remainingAfter: postCheck.missing,
        propagation,
        errors: postCheck.errors,
      };
    }
  }

  return {
    ok: true,
    mode,
    changed,
    filesChanged,
    values: {
      teamId: teamCheck.teamId,
      ascAppId: ascCheck.value,
      privacyOfficer: offCheck.value,
      effectiveDate: effCheck.value,
      effectiveLabels: effCheck.labels,
      contactEmail: emailCheck.value,
      privacyUrl: privUrlCheck.value,
      supportUrl: suppUrlCheck.value,
      ...(appleIdVal ? { appleId: appleIdVal } : {}),
    },
    remainingAfter: [],
    propagation,
    errors: [],
  };
}

export function parseWireDdayArgs(argv) {
  let mode = null;
  let json = false;
  let rootDir = DEFAULT_ROOT;
  const opts = {
    teamId: '',
    ascAppId: '',
    privacyOfficer: '',
    effectiveDate: '',
    contactEmail: CONTACT,
    privacyUrl: 'https://mongmang.ink/privacy',
    supportUrl: 'https://mongmang.ink',
    appleId: '',
  };

  const flagMap = {
    '--team-id': 'teamId',
    '--asc-app-id': 'ascAppId',
    '--privacy-officer': 'privacyOfficer',
    '--effective-date': 'effectiveDate',
    '--contact-email': 'contactEmail',
    '--privacy-url': 'privacyUrl',
    '--support-url': 'supportUrl',
    '--apple-id': 'appleId',
    '--root': '__root',
  };

  const setMode = (nextMode) => {
    if (mode && mode !== nextMode) return `--${mode}와 --${nextMode}는 함께 쓸 수 없습니다`;
    mode = nextMode;
    return null;
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') {
      json = true;
    } else if (arg === '--check') {
      const err = setMode('check');
      if (err) return { error: err };
    } else if (arg === '--dry-run') {
      const err = setMode('dry-run');
      if (err) return { error: err };
    } else if (arg === '--apply') {
      const err = setMode('apply');
      if (err) return { error: err };
    } else {
      const eq = arg.indexOf('=');
      const name = eq >= 0 ? arg.slice(0, eq) : arg;
      const target = flagMap[name];
      if (!target) return { error: `모르는 인자: ${arg}` };
      const raw = eq >= 0 ? arg.slice(eq + 1) : argv[++i];
      if (raw === undefined || !raw.trim() || (eq < 0 && raw.startsWith('--'))) {
        return { error: `${name}에 값이 없습니다` };
      }
      if (target === '__root') rootDir = path.resolve(raw);
      else opts[target] = raw;
    }
  }

  return { mode: mode ?? 'dry-run', json, rootDir, ...opts };
}

function resolveRealPath(p) {
  try {
    return realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

if (
  process.argv[1] &&
  resolveRealPath(path.resolve(process.argv[1])) === resolveRealPath(fileURLToPath(import.meta.url))
) {
  const parsed = parseWireDdayArgs(process.argv.slice(2));
  if (parsed.error) {
    console.error(
      `wire-dday-inputs: ${parsed.error}\n` +
        '사용: node scripts/wire-dday-inputs.mjs --check [--json] [--root <dir>]\n' +
        '  또는: node scripts/wire-dday-inputs.mjs --team-id <TEAM_ID> --asc-app-id <ASC_ID> --privacy-officer "<상호>" --effective-date <YYYY-MM-DD> [--dry-run | --apply] [--json]',
    );
    process.exit(2);
  }

  if (parsed.mode === 'check') {
    const report = checkDdayInputs(parsed.rootDir);
    if (parsed.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`D-Day 입력 공란 감사: ${report.ok ? 'PASS (잔여 0건)' : `PENDING (잔여 ${report.missingCount}건)`}`);
      for (const m of report.missing) {
        console.log(`  - [${m.scope}] ${m.file}:${m.line ?? '?'}  ${m.placeholder}  (${m.flag})`);
      }
    }
    process.exit(report.ok ? 0 : 1);
  }

  const result = wireDdayInputs({
    rootDir: parsed.rootDir,
    teamId: parsed.teamId,
    ascAppId: parsed.ascAppId,
    privacyOfficer: parsed.privacyOfficer,
    effectiveDate: parsed.effectiveDate,
    contactEmail: parsed.contactEmail,
    privacyUrl: parsed.privacyUrl,
    supportUrl: parsed.supportUrl,
    appleId: parsed.appleId,
    apply: parsed.mode === 'apply',
  });

  if (parsed.json) {
    console.log(JSON.stringify(result, null, 2));
  } else if (result.ok) {
    console.log(
      `${result.mode === 'apply' ? 'APPLY PASS' : 'DRY-RUN PASS'}: ` +
        `teamId=${result.values.teamId}, ascAppId=${result.values.ascAppId}, ` +
        `effectiveDate=${result.values.effectiveDate}, files=${result.filesChanged.length}건, 잔여 공란=0건`,
    );
    for (const f of result.filesChanged) console.log(`  - ${f}`);
  } else {
    console.error(`${result.mode === 'apply' ? 'APPLY FAIL' : 'DRY-RUN FAIL'}:`);
    for (const e of result.errors) console.error(`  - ${e}`);
  }
  process.exit(result.ok ? 0 : 1);
}
