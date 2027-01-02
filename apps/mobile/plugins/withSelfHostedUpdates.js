// 자체 OTA 서버 설정 가드(V21 · v5.0 Phase 1.5 Cloudflare Workers/R2, docs/design/server-v1/ota-self-host.md 8절).
// expo-updates 자체 플러그인은 그대로 두고, 그 앞에서 config.updates를 검증·구성한다.
//  ① updates.url: HTTPS 필수. production은 *.mongmang.ink만, preview는 *.mongmang.ink 또는 Cloudflare *.workers.dev 허용(MONG_OTA_URL 오버라이드 지원) —
//     Expo 업데이트 서비스(u.expo.dev)로 설치 id가 나가는 설정을 원천 차단한다
//  ② 채널: 빌드 프로필 환경 변수 MONG_OTA_CHANNEL(eas.json) → 요청 헤더 expo-channel-name. (eas.json의 `channel`은 EAS Update 전용이라 쓰지 않는다)
//  ③ 채널별 서명 키(리뷰 M3 · Round 2 H1): 공개 인증서 = certs/ota-<채널>.pem, keyid = 채널.
//     개인키 혼입 차단 + 무조건 X.509 파싱(crypto.X509Certificate) + 만료일 + RSA 공개키 + Code Signing EKU(1.3.6.1.5.5.7.3.3) 검증을 강제한다
//  ④ fail-closed(리뷰 M2 · Phase 1.5):
//     - ready: true(또는 MONG_OTA_READY=1) 상태에서 URL·채널·유효한 공개 인증서 PEM 중 하나라도 빠지면 EAS·로컬 빌드 모두 즉시 빌드 에러로 차단
//     - ready: false(배포 전 기본) 또는 development 프로필에서는 updates.enabled = false(서명 없는 OTA 바이너리 생성 원천 차단)
//     - preview 채널(MONG_OTA_CHANNEL=preview)이 활성화되면 checkAutomatically = "ON_LOAD", fallbackToCacheTimeout = 0 적용
//     - 손상 번들 자동 임베디드 폴백(disableAntiBrickingMeasures !== true)을 강제
//  ⑤ 설치 id를 보내지 않게(리뷰 H2, 9절): PRIVACY_HEADERS 상수로 덮어 모든 설치가 같은 값을 보낸다
//  ⑥ 내부 시험/비공개 테스트 모드(internal-test·closed-test): OTA를 늘 끈다(enabled false, 채널 헤더·서명 없음)
// 이 플러그인이 넣는 값(requestHeaders·서명 설정·enabled·url·checkAutomatically)은 fingerprint.config.js가 런타임 계산에서 뺀다(리뷰 H1 · Round 2 C2)
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { internalTestMode, closedTestMode } = require('./buildMode');

const OUR_DOMAIN = 'mongmang.ink';
const DEFAULT_PRODUCTION_OTA_URL = 'https://ota.mongmang.ink/api/v1/ota/manifest';
const DEFAULT_PREVIEW_OTA_URL = 'https://mongmang-ota-worker.piousangel.workers.dev/api/manifest';
const WORKERS_DEV_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.workers\.dev$/;
const CHANNEL_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
const PRIVATE_KEY_RE = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/;
const CODE_SIGNING_EKU_OID = '1.3.6.1.5.5.7.3.3';
/** 설치 식별·충돌 정보를 상수로 덮는 헤더(모든 설치 같은 값) */
const PRIVACY_HEADERS = Object.freeze({
  'EAS-Client-ID': '00000000-0000-0000-0000-000000000000',
  'Expo-Fatal-Error': '-',
  'Expo-Recent-Failed-Update-IDs': '',
});

function fail(msg) {
  throw new Error(`[withSelfHostedUpdates] ${msg}`);
}

/**
 * [H1] Fail-Closed X.509 공개 인증서 검증:
 * - 개인키 혼입 차단
 * - BEGIN/END CERTIFICATE 경계 필수(조건부 우회 제거)
 * - crypto.X509Certificate 파싱 + RSA 공개키 + 유효기간(만료/미도래) + Code Signing EKU(1.3.6.1.5.5.7.3.3) 강제
 */
function validateCertificateFile(absPath, relPath, nowMs) {
  const raw = fs.readFileSync(absPath, 'utf8');
  if (PRIVATE_KEY_RE.test(raw)) {
    fail(`인증서 경로(${relPath})에 개인키(PRIVATE KEY)가 들어 있다 — 공개키 인증서 PEM만 허용`);
  }
  if (!raw.includes('-----BEGIN CERTIFICATE-----') || !raw.includes('-----END CERTIFICATE-----')) {
    fail(`인증서 PEM 경계(BEGIN/END CERTIFICATE)가 완전하지 않다: ${relPath}`);
  }
  let cert;
  try {
    cert = new crypto.X509Certificate(raw);
  } catch {
    fail(`손상된 X.509 인증서 PEM: ${relPath}`);
  }
  if (cert.publicKey?.asymmetricKeyType !== 'rsa') {
    fail(`OTA 공개 인증서는 RSA 키여야 한다(${relPath}): ${String(cert.publicKey?.asymmetricKeyType)}`);
  }
  const validFromMs = Date.parse(cert.validFrom);
  const validToMs = Date.parse(cert.validTo);
  if (!Number.isFinite(validFromMs) || !Number.isFinite(validToMs)) {
    fail(`X.509 인증서 유효기간을 해석할 수 없다: ${relPath}`);
  }
  if (nowMs >= validToMs) {
    fail(`만료된 OTA X.509 공개 인증서(${relPath}, validTo=${cert.validTo})`);
  }
  if (nowMs < validFromMs) {
    fail(`아직 유효 시작 전인 OTA X.509 공개 인증서(${relPath}, validFrom=${cert.validFrom})`);
  }
  if (!Array.isArray(cert.keyUsage) || !cert.keyUsage.includes(CODE_SIGNING_EKU_OID)) {
    fail(`OTA 공개 인증서에 Code Signing EKU(${CODE_SIGNING_EKU_OID})가 없다: ${relPath}`);
  }
}

function withSelfHostedUpdates(config, props = {}) {
  const env = props.env ?? process.env;
  const ready = props.ready === true || env.MONG_OTA_READY === '1';
  const nowMs = typeof props.now === 'number' ? props.now : Date.now();
  const projectRoot = props.projectRoot ?? config._internal?.projectRoot ?? process.cwd();
  const updates = { ...(config.updates ?? {}) };

  if (updates.disableAntiBrickingMeasures === true) {
    fail('disableAntiBrickingMeasures는 true로 둘 수 없다 — 손상/서명 불일치 번들 시 임베디드 번들 자동 폴백 필수');
  }

  // [L2] 레거시 'ERROR_RECOVERY_ONLY'가 남아 있더라도 @expo/config-plugins 표준 값 'ON_ERROR_RECOVERY'로 정규화
  if (updates.checkAutomatically === 'ERROR_RECOVERY_ONLY') {
    updates.checkAutomatically = 'ON_ERROR_RECOVERY';
  }

  const rawChannel = env.MONG_OTA_CHANNEL;
  const channel = rawChannel && CHANNEL_RE.test(rawChannel) ? rawChannel : null;

  if (env.MONG_OTA_URL !== undefined && String(env.MONG_OTA_URL).trim() !== '') {
    updates.url = String(env.MONG_OTA_URL).trim();
  } else if (channel === 'preview' && updates.url === DEFAULT_PRODUCTION_OTA_URL) {
    updates.url = DEFAULT_PREVIEW_OTA_URL;
  }

  let url;
  try {
    url = new URL(updates.url ?? '');
  } catch {
    fail('updates.url이 없다');
  }
  const isOurDomain = url.hostname === OUR_DOMAIN || url.hostname.endsWith(`.${OUR_DOMAIN}`);
  const isPreviewWorkersDev = channel === 'preview' && WORKERS_DEV_RE.test(url.hostname);
  if (url.protocol !== 'https:' || !(isOurDomain || isPreviewWorkersDev)) {
    fail(`updates.url은 https://*.${OUR_DOMAIN}${channel === 'preview' ? ' (preview는 https://*.workers.dev 포함)' : ''}만 — 지금 ${url.href}`);
  }
  if (!config.runtimeVersion) fail('runtimeVersion이 없다');

  // 비공개 테스트 모드(closed-test)도 같다: 채널이 없는 진짜 패키지 바이너리가 운영 OTA를 받지 않게 늘 끈다(EAS 출시 가드로 멈추지도 않는다)
  if (internalTestMode(env, 'withSelfHostedUpdates') || closedTestMode(env, 'withSelfHostedUpdates')) {
    updates.requestHeaders = { ...(updates.requestHeaders ?? {}), ...PRIVACY_HEADERS };
    delete updates.requestHeaders['expo-channel-name'];
    delete updates.codeSigningCertificate;
    delete updates.codeSigningMetadata;
    updates.enabled = false;
    return { ...config, updates };
  }

  const isDevProfile = env.EAS_BUILD === 'true' && env.EAS_BUILD_PROFILE === 'development';
  const certRel = channel ? `./certs/ota-${channel}.pem` : null;
  const certAbs = certRel ? path.resolve(projectRoot, certRel) : null;
  const hasCert = !!certAbs && fs.existsSync(certAbs);
  if (hasCert) validateCertificateFile(certAbs, certRel, nowMs);

  const missing = [
    !ready && 'ready: true(PM 확인)',
    !channel && 'MONG_OTA_CHANNEL',
    channel && !hasCert && `인증서 ${certRel}`,
  ].filter(Boolean);

  const easRelease = env.EAS_BUILD === 'true' && !isDevProfile;
  // fail-closed: EAS 출시 빌드 또는 ready: true(development 제외)에서 필수 조건 누락 시 즉시 빌드 차단
  if (missing.length && (easRelease || (ready && !isDevProfile))) {
    fail(`자체 OTA 조건이 빠졌다: ${missing.join(', ') + ' — ota-self-host.md 8절 체크리스트'}`);
  }

  updates.requestHeaders = {
    ...(updates.requestHeaders ?? {}),
    ...PRIVACY_HEADERS,
    ...(channel ? { 'expo-channel-name': channel } : {}),
  };
  delete updates.codeSigningCertificate;
  delete updates.codeSigningMetadata;

  if (missing.length || isDevProfile) {
    updates.enabled = false;
  } else {
    updates.enabled = true;
    updates.codeSigningCertificate = certRel;
    updates.codeSigningMetadata = { keyid: channel, alg: 'rsa-v1_5-sha256' };
    updates.fallbackToCacheTimeout = 0;
    if (channel === 'preview') {
      updates.checkAutomatically = 'ON_LOAD';
    }
  }
  return { ...config, updates };
}

module.exports = withSelfHostedUpdates;
module.exports.PRIVACY_HEADERS = PRIVACY_HEADERS;
module.exports.CODE_SIGNING_EKU_OID = CODE_SIGNING_EKU_OID;
