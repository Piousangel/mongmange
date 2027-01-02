// v5.0 Phase 5 양 스토어 심사 마감용 zero-dependency Expo Config Plugin (Android + iOS)
// 1) iOS Info.plist: UIBackgroundModes에 'audio' 보장(사랑방 백그라운드 BGM/타이머), ITSAppUsesNonExemptEncryption = false 고정
// 2) iOS PrivacyInfo.xcprivacy (Apple 2024~2027 Required Reason API 필수, ITMS-91053 방지):
//    - NSPrivacyTracking = false, NSPrivacyTrackingDomains = [], NSPrivacyCollectedDataTypes = []
//    - NSPrivacyAccessedAPITypes: UserDefaults(CA92.1 + 기존 App Group 1C8F.1 보존), FileTimestamp(C617.1),
//      SystemBootTime(35F9.1), DiskSpace(E174.1)을 유효한 Apple XML plist로 생성/병합(plutil -lint 통과)
// 3) Android 15 Edge-to-Edge 호환성 검증(기존 Expo SDK 58 기본 Edge-to-Edge 및 안전 영역 설정 보존)
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { withDangerousMod, withInfoPlist } = require('expo/config-plugins');

const REQUIRED_BACKGROUND_MODES = Object.freeze(['audio']);

const REQUIRED_PRIVACY_API_TYPES = Object.freeze([
  Object.freeze({
    NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
    NSPrivacyAccessedAPITypeReasons: Object.freeze(['CA92.1', '1C8F.1']),
  }),
  Object.freeze({
    NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp',
    NSPrivacyAccessedAPITypeReasons: Object.freeze(['C617.1']),
  }),
  Object.freeze({
    NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime',
    NSPrivacyAccessedAPITypeReasons: Object.freeze(['35F9.1']),
  }),
  Object.freeze({
    NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace',
    NSPrivacyAccessedAPITypeReasons: Object.freeze(['E174.1']),
  }),
]);

const DEFAULT_PRIVACY_MANIFEST = Object.freeze({
  NSPrivacyTracking: false,
  NSPrivacyTrackingDomains: Object.freeze([]),
  NSPrivacyCollectedDataTypes: Object.freeze([]),
  NSPrivacyAccessedAPITypes: REQUIRED_PRIVACY_API_TYPES,
});

function dedupeStrings(items) {
  const out = [];
  const seen = new Set();
  for (const item of items ?? []) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unescapeXml(value) {
  return String(value)
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function serializePlistValue(value, indent = '  ') {
  if (typeof value === 'boolean') {
    return `${indent}<${value ? 'true' : 'false'}/>`;
  }
  if (typeof value === 'string') {
    return `${indent}<string>${escapeXml(value)}</string>`;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Number.isInteger(value)
      ? `${indent}<integer>${value}</integer>`
      : `${indent}<real>${value}</real>`;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return `${indent}<array/>`;
    }
    const inner = value.map((item) => serializePlistValue(item, `${indent}  `)).join('\n');
    return `${indent}<array>\n${inner}\n${indent}</array>`;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined);
    if (entries.length === 0) {
      return `${indent}<dict/>`;
    }
    const inner = entries
      .map(([k, v]) => `${indent}  <key>${escapeXml(k)}</key>\n${serializePlistValue(v, `${indent}  `)}`)
      .join('\n');
    return `${indent}<dict>\n${inner}\n${indent}</dict>`;
  }
  return `${indent}<string></string>`;
}

/**
 * Apple XML Property List 1.0 직렬화(외부 의존성 0, macOS plutil -lint 100% 호환).
 */
function buildPrivacyManifestXml(manifest) {
  const normalized = mergePrivacyManifest(manifest, {});
  const body = serializePlistValue(
    {
      NSPrivacyTracking: normalized.NSPrivacyTracking,
      NSPrivacyTrackingDomains: normalized.NSPrivacyTrackingDomains,
      NSPrivacyCollectedDataTypes: normalized.NSPrivacyCollectedDataTypes,
      NSPrivacyAccessedAPITypes: normalized.NSPrivacyAccessedAPITypes,
    },
    '',
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    body,
    '</plist>',
    '',
  ].join('\n');
}

/**
 * 기존 PrivacyInfo.xcprivacy XML을 최소 파싱(존재 시 @expo/plist 우선, 없으면 zero-dep XML 폴백).
 */
function parsePrivacyManifestXml(xmlRaw) {
  if (typeof xmlRaw !== 'string' || !xmlRaw.trim()) return {};
  try {
    const plistMod = require('@expo/plist');
    const plist = plistMod?.default ?? plistMod;
    if (plist && typeof plist.parse === 'function') {
      const parsed = plist.parse(xmlRaw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Fall through to zero-dep parser
  }

  const result = {
    NSPrivacyTracking: /<key>NSPrivacyTracking<\/key>\s*<true\s*\/>/i.test(xmlRaw),
    NSPrivacyTrackingDomains: [],
    NSPrivacyCollectedDataTypes: [],
    NSPrivacyAccessedAPITypes: [],
  };

  const apiBlockMatch = /<key>NSPrivacyAccessedAPITypes<\/key>\s*<array>([\s\S]*?)<\/array>/i.exec(xmlRaw);
  if (apiBlockMatch) {
    const dictRe = /<dict>([\s\S]*?)<\/dict>/gi;
    let dictMatch;
    while ((dictMatch = dictRe.exec(apiBlockMatch[1])) !== null) {
      const entryXml = dictMatch[1];
      const typeMatch = /<key>NSPrivacyAccessedAPIType<\/key>\s*<string>([^<]+)<\/string>/i.exec(entryXml);
      if (!typeMatch) continue;
      const reasonsBlock = /<key>NSPrivacyAccessedAPITypeReasons<\/key>\s*<array>([\s\S]*?)<\/array>/i.exec(entryXml);
      const reasons = [];
      if (reasonsBlock) {
        for (const rm of reasonsBlock[1].matchAll(/<string>([^<]+)<\/string>/gi)) {
          reasons.push(unescapeXml(rm[1]));
        }
      }
      result.NSPrivacyAccessedAPITypes.push({
        NSPrivacyAccessedAPIType: unescapeXml(typeMatch[1]),
        NSPrivacyAccessedAPITypeReasons: dedupeStrings(reasons),
      });
    }
  }

  return result;
}

/**
 * 두 PrivacyInfo 매니페스트와 필수 Required Reason API 4종을 멱등 병합한다.
 * - NSPrivacyTracking은 항상 false(추적 0)
 * - 기존 App Group UserDefaults 사유(1C8F.1) 등 선행 선언을 훼손하지 않고 보존한다.
 */
function mergePrivacyManifest(existing = {}, incoming = {}) {
  const byType = new Map();

  const ingestApiTypes = (list) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const apiType = typeof item.NSPrivacyAccessedAPIType === 'string' ? item.NSPrivacyAccessedAPIType.trim() : '';
      if (!apiType) continue;
      const reasons = dedupeStrings(item.NSPrivacyAccessedAPITypeReasons);
      if (!byType.has(apiType)) {
        byType.set(apiType, [...reasons]);
      } else {
        byType.set(apiType, dedupeStrings([...byType.get(apiType), ...reasons]));
      }
    }
  };

  ingestApiTypes(existing?.NSPrivacyAccessedAPITypes);
  ingestApiTypes(incoming?.NSPrivacyAccessedAPITypes);
  ingestApiTypes(REQUIRED_PRIVACY_API_TYPES);

  const mergedApiTypes = [...byType.entries()].map(([apiType, reasons]) => ({
    NSPrivacyAccessedAPIType: apiType,
    NSPrivacyAccessedAPITypeReasons: reasons,
  }));

  const collected = Array.isArray(existing?.NSPrivacyCollectedDataTypes)
    ? [...existing.NSPrivacyCollectedDataTypes]
    : [];
  if (Array.isArray(incoming?.NSPrivacyCollectedDataTypes)) {
    for (const entry of incoming.NSPrivacyCollectedDataTypes) {
      collected.push(entry);
    }
  }

  return {
    NSPrivacyTracking: false,
    NSPrivacyTrackingDomains: dedupeStrings([
      ...(existing?.NSPrivacyTrackingDomains ?? []),
      ...(incoming?.NSPrivacyTrackingDomains ?? []),
    ]),
    NSPrivacyCollectedDataTypes: collected,
    NSPrivacyAccessedAPITypes: mergedApiTypes,
  };
}

function applyIosInfoPlistCompliance(infoPlist = {}) {
  const next = { ...infoPlist };
  const existingModes = Array.isArray(next.UIBackgroundModes) ? next.UIBackgroundModes : [];
  next.UIBackgroundModes = dedupeStrings([...existingModes, ...REQUIRED_BACKGROUND_MODES]);
  next.ITSAppUsesNonExemptEncryption = false;
  return next;
}

function resolveIosAppName(config, modRequest) {
  if (typeof modRequest?.projectName === 'string' && modRequest.projectName.trim()) {
    return modRequest.projectName.trim();
  }
  const rawName = typeof config?.name === 'string' && config.name.trim() ? config.name.trim() : 'mongmangE';
  return rawName.replace(/[^a-zA-Z0-9._-]/g, '') || 'mongmangE';
}

function applyIosPrivacyManifestFile(platformProjectRoot, appName, manifestOverride = {}) {
  const targetDir = path.join(platformProjectRoot, appName);
  mkdirSync(targetDir, { recursive: true });
  const filePath = path.join(targetDir, 'PrivacyInfo.xcprivacy');
  const existing = existsSync(filePath)
    ? parsePrivacyManifestXml(readFileSync(filePath, 'utf8'))
    : {};
  const merged = mergePrivacyManifest(existing, manifestOverride);
  const xml = buildPrivacyManifestXml(merged);
  writeFileSync(filePath, xml, 'utf8');
  return { filePath, manifest: merged, xml };
}

function verifyAndroidEdgeToEdgeConfig(config) {
  const android = config?.android ?? {};
  // Expo SDK 58 + RN 0.88 enables Android 15 Edge-to-Edge by default; ensure it is not explicitly disabled.
  if (android.edgeToEdgeEnabled === false) {
    throw new Error('[withIosStoreCompliance] android.edgeToEdgeEnabled must not be false (Android 15 Edge-to-Edge required)');
  }
  return true;
}

function withIosStoreCompliance(config) {
  verifyAndroidEdgeToEdgeConfig(config);

  const mergedPrivacy = mergePrivacyManifest(config?.ios?.privacyManifests ?? {}, DEFAULT_PRIVACY_MANIFEST);
  let next = {
    ...config,
    ios: {
      ...(config.ios ?? {}),
      infoPlist: applyIosInfoPlistCompliance(config?.ios?.infoPlist ?? {}),
      privacyManifests: mergedPrivacy,
    },
  };

  next = withInfoPlist(next, (cfg) => {
    cfg.modResults = applyIosInfoPlistCompliance(cfg.modResults ?? {});
    return cfg;
  });

  next = withDangerousMod(next, [
    'ios',
    async (cfg) => {
      const appName = resolveIosAppName(cfg, cfg.modRequest);
      applyIosPrivacyManifestFile(cfg.modRequest.platformProjectRoot, appName, mergedPrivacy);
      return cfg;
    },
  ]);

  return next;
}

withIosStoreCompliance._test = {
  REQUIRED_BACKGROUND_MODES,
  REQUIRED_PRIVACY_API_TYPES,
  DEFAULT_PRIVACY_MANIFEST,
  applyIosInfoPlistCompliance,
  mergePrivacyManifest,
  buildPrivacyManifestXml,
  parsePrivacyManifestXml,
  applyIosPrivacyManifestFile,
  verifyAndroidEdgeToEdgeConfig,
};

module.exports = withIosStoreCompliance;
