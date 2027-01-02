// 자체 OTA 서버 설정 가드(V21 · v5.0 Phase 1.5 Cloudflare Workers/R2, docs/design/server-v1/ota-self-host.md 8절).
// expo-updates 자체 플러그인은 그대로 두고, 그 앞에서 config.updates를 검증·구성한다.
//  ① updates.url: HTTPS 필수. production은 *.mongmang.ink만, preview는 *.mongmang.ink 또는 Cloudflare *.workers.dev 허용(MONG_OTA_URL 오버라이드 지원) —
//     Expo 업데이트 서비스(u.expo.dev)로 설치 id가 나가는 설정을 원천 차단한다
//  ② 채널: 빌드 프로필 환경 변수 MONG_OTA_CHANNEL(eas.json) → 요청 헤더 expo-channel-name. (eas.json의 `channel`은 EAS Update 전용이라 쓰지 않는다)
//  ③ 채널별 서명 키(리뷰 M3): 공개 인증서 = certs/ota-<채널>.pem, keyid = 채널. 개인키가 인증서 경로에 섞이거나 PEM이 손상되면 즉시 빌드 차단
//  ④ fail-closed(리뷰 M2 · Phase 1.5):
//     - ready: true(또는 MONG_OTA_READY=1) 상태에서 URL·채널·유효한 공개 인증서 PEM 중 하나라도 빠지면 EAS·로컬 빌드 모두 즉시 빌드 에러로 차단
//     - ready: false(배포 전 기본) 또는 development 프로필에서는 updates.enabled = false(서명 없는 OTA 바이너리 생성 원천 차단)
//     - preview 채널(MONG_OTA_CHANNEL=preview)이 활성화되면 checkAutomatically = "ON_LOAD", fallbackToCacheTimeout = 0 적용
//     - 손상 번들 자동 임베디드 폴백(disableAntiBrickingMeasures !== true)을 강제
//  ⑤ 설치 id를 보내지 않게(리뷰 H2, 9절): PRIVACY_HEADERS 상수로 덮어 모든 설치가 같은 값을 보낸다
//  ⑥ 내부 시험/비공개 테스트 모드(internal-test·closed-test): OTA를 늘 끈다(enabled false, 채널 헤더·서명 없음)
// 이 플러그인이 넣는 값(requestHeaders·서명 설정·enabled)은 fingerprint.config.js가 런타임 계산에서 뺀다(리뷰 H1)
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { internalTestMode, closedTestMode } = require('./buildMode');

const OUR_DOMAIN = 'mongmang.ink';
const WORKERS_DEV_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.workers\.dev$/;
const CHANNEL_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
const PRIVATE_KEY_RE = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/;
/** 설치 식별·충돌 정보를 상수로 덮는 헤더(모든 설치 같은 값) */
const PRIVACY_HEADERS = Object.freeze({
  'EAS-Client-ID': '00000000-0000-0000-0000-000000000000',
  'Expo-Fatal-Error': '-',
  'Expo-Recent-Failed-Update-IDs': '',
});

function fail(msg) {
  throw new Error(`[withSelfHostedUpdates] ${msg}`);
}

function validateCertificateFile(absPath, relPath) {
  const raw = fs.readFileSync(absPath, 'utf8');
  if (PRIVATE_KEY_RE.test(raw)) {
    fail(`인증서 경로(${relPath})에 개인키(PRIVATE KEY)가 들어 있다 — 공개키 인증서 PEM만 허용`);
  }
  if (!raw.includes('-----BEGIN CERTIFICATE-----')) {
    fail(`인증서 PEM 형식이 올바르지 않다: ${relPath}`);
  }
  if (raw.includes('-----END CERTIFICATE-----')) {
    try {
      new crypto.X509Certificate(raw);
    } catch {
      fail(`손상된 X.509 인증서 PEM: ${relPath}`);
    }
  }
}

function withSelfHostedUpdates(config, props = {}) {
  const env = props.env ?? process.env;
  const ready = props.ready === true || env.MONG_OTA_READY === '1';
  const projectRoot = props.projectRoot ?? config._internal?.projectRoot ?? process.cwd();
  const updates = { ...(config.updates ?? {}) };

  if (updates.disableAntiBrickingMeasures === true) {
    fail('disableAntiBrickingMeasures는 true로 둘 수 없다 — 손상/서명 불일치 번들 시 임베디드 번들 자동 폴백 필수');
  }

  const rawChannel = env.MONG_OTA_CHANNEL;
  const channel = rawChannel && CHANNEL_RE.test(rawChannel) ? rawChannel : null;

  if (env.MONG_OTA_URL !== undefined && String(env.MONG_OTA_URL).trim() !== '') {
    updates.url = String(env.MONG_OTA_URL).trim();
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
  if (hasCert) validateCertificateFile(certAbs, certRel);

  const missing = [
    !ready && 'ready: true(PM 확인)',
    !channel && 'MONG_OTA_CHANNEL',
    channel && !hasCert && `인증서 ${certRel}`,
  ].filter(Boolean);

  const easRelease = env.EAS_BUILD === 'true' && !isDevProfile;
  // fail-closed: EAS 출시 빌드 또는 ready: true(development 제외)에서 필수 조건 누락 시 즉시 빌드 차단
  if (missing.length && (easRelease || (ready && !isDevProfile))) {
    fail(`자체 OTA 조건이 빠졌다: ${missing.join(', ')} — ota-self-host.md 8절 체크리스트`);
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
