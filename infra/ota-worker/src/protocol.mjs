// Expo Updates Protocol v1 순수 프로토콜 모듈 (Cloudflare Workers + Node.js 공용, 외부 의존성 0)
// 정본: https://docs.expo.dev/technical-specs/expo-updates-1/ · https://docs.expo.dev/technical-specs/expo-sfv-0/
// 개인정보 보호: 선택에 필요한 프로토콜 헤더만 읽는다. EAS-Client-ID·IP·UA·Expo-Fatal-Error·Expo-Extra-Params는 읽지도 저장하지도 않는다.

export const PLATFORMS = Object.freeze(['android', 'ios']);
export const DEFAULT_ALLOWED_CHANNELS = Object.freeze(['preview', 'production']);
export const CHANNEL_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
// [M4] 첫 글자를 영숫자로 제한하고 '..' 경로 세그먼트를 금지
export const RUNTIME_VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9._+()-]{0,127}$/;
export const ASSET_HASH_RE = /^[A-Za-z0-9_-]{43}$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// [M1] 단일행 표준 Base64 서명 패턴(개행·비-ASCII 주입으로 인한 SFV 500 크래시 차단)
export const BASE64_SIGNATURE_RE = /^[A-Za-z0-9+/]+={0,2}$/;
export const SIGNING_ALG = 'rsa-v1_5-sha256';

/** 매니페스트·204 공통 헤더 (expo-server-defined-headers · expo-manifest-filters 영구 미전송) */
export const COMMON_HEADERS = Object.freeze({
  'expo-protocol-version': '1',
  'expo-sfv-version': '0',
  'cache-control': 'private, max-age=0',
  'x-content-type-options': 'nosniff',
});

/** [C1] 콘텐츠 해시 불변 에셋 캐시 헤더 (no-transform으로 중간 프록시 재압축·변형 차단) */
export const ASSET_CACHE_CONTROL = 'public, max-age=31536000, immutable, no-transform';

export function isValidRuntimeVersion(rv) {
  return typeof rv === 'string' && RUNTIME_VERSION_RE.test(rv) && !rv.includes('..');
}

export function parseAllowedChannels(raw) {
  if (!raw || typeof raw !== 'string') return new Set(DEFAULT_ALLOWED_CHANNELS);
  const parsed = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => CHANNEL_RE.test(s));
  return new Set(parsed.length > 0 ? parsed : DEFAULT_ALLOWED_CHANNELS);
}

/** Expo SFV 0 사전 직렬화 (문자열 값만, RFC 8941 부분집합) */
export function sfvDictionary(entries) {
  return Object.entries(entries)
    .map(([k, v]) => {
      if (!/^[a-z*][a-z0-9_\-.*]*$/.test(k)) throw new Error(`유효하지 않은 SFV 키: ${k}`);
      if (typeof v !== 'string' || !/^[\x20-\x7e]*$/.test(v)) throw new Error(`유효하지 않은 SFV 문자열 값: ${k}`);
      return `${k}="${v.replace(/[\\"]/g, (c) => `\\${c}`)}"`;
    })
    .join(', ');
}

/** Expo SFV 0 사전 파서 (boolean true 항목과 quoted-string 항목 지원) */
export function parseSfvDictionary(raw) {
  /** @type {Record<string, string | boolean>} */
  const result = {};
  if (!raw || typeof raw !== 'string') return result;
  let i = 0;
  const n = raw.length;
  const skipWs = () => {
    while (i < n && (raw[i] === ' ' || raw[i] === '\t')) i++;
  };
  while (i < n) {
    skipWs();
    if (i >= n) break;
    const keyStart = i;
    while (i < n && /[a-z0-9_\-.*]/.test(raw[i])) i++;
    const key = raw.slice(keyStart, i);
    if (!key) break;
    if (i < n && raw[i] === '=') {
      i++;
      if (i < n && raw[i] === '"') {
        i++;
        let val = '';
        while (i < n && raw[i] !== '"') {
          if (raw[i] === '\\' && i + 1 < n) {
            i++;
            val += raw[i++];
          } else {
            val += raw[i++];
          }
        }
        if (i < n && raw[i] === '"') i++;
        result[key] = val;
      } else {
        const valStart = i;
        while (i < n && raw[i] !== ',' && raw[i] !== ';') i++;
        result[key] = raw.slice(valStart, i).trim();
      }
    } else {
      result[key] = true;
    }
    while (i < n && raw[i] !== ',') i++;
    if (i < n && raw[i] === ',') i++;
  }
  return result;
}

/** `expo-signature` Structured Field 헤더 생성 */
export function signatureHeader(sig, keyId, alg = SIGNING_ALG) {
  const fields = { sig };
  if (keyId) fields.keyid = keyId;
  if (alg) fields.alg = alg;
  return sfvDictionary(fields);
}

/** RFC 7231 Accept 협상 (동일 q면 multipart/mixed 우선) */
export function negotiateAccept(accept) {
  if (!accept) return 'multipart';
  let best = null;
  for (const raw of accept.split(',')) {
    const [type, ...params] = raw.split(';').map((s) => s.trim().toLowerCase());
    const qp = params.find((p) => p.startsWith('q='));
    const q = qp ? Number(qp.slice(2)) : 1;
    if (!Number.isFinite(q) || q <= 0) continue;
    let format = null;
    if (type === 'multipart/mixed' || type === '*/*' || type === 'multipart/*') format = 'multipart';
    else if (type === 'application/expo+json' || type === 'application/json' || type === 'application/*') format = 'json';
    if (!format) continue;
    if (!best || q > best.q || (q === best.q && format === 'multipart')) best = { format, q };
  }
  return best ? best.format : null;
}

/**
 * [H2] RFC 9110 Accept-Encoding 정밀 협상:
 * - q > 0으로 명시 허용된 인코딩만 반환(br 단독 요청이나 gzip;q=0 시 gzip 절대 포함 금지)
 * - q 내림차순 정렬, 동률 시 br > gzip 우선
 */
export function negotiateEncodings(acceptEncoding) {
  if (!acceptEncoding || typeof acceptEncoding !== 'string') return [];
  const explicit = new Map();
  let wildcardQ = 0;

  for (const raw of acceptEncoding.split(',')) {
    const [name, ...params] = raw.split(';').map((s) => s.trim().toLowerCase());
    if (!name) continue;
    const qp = params.find((p) => p.startsWith('q='));
    const q = qp ? Number(qp.slice(2)) : 1;
    if (!Number.isFinite(q) || q < 0 || q > 1) continue;
    if (name === '*') {
      wildcardQ = q;
    } else if (name === 'br' || name === 'gzip') {
      explicit.set(name, q);
    }
  }

  const scored = [];
  for (const enc of ['br', 'gzip']) {
    const q = explicit.has(enc) ? explicit.get(enc) : wildcardQ;
    if (q > 0) scored.push({ enc, q });
  }
  scored.sort((a, b) => {
    if (b.q !== a.q) return b.q - a.q;
    return a.enc === 'br' ? -1 : 1;
  });
  return scored.map((s) => s.enc);
}

/** 최고 우선순위 압축 인코딩 1종 반환 (하위 호환) */
export function pickEncoding(acceptEncoding) {
  return negotiateEncodings(acceptEncoding)[0] ?? null;
}

function readHeader(headers, name) {
  if (typeof headers?.get === 'function') {
    const v = headers.get(name);
    return v === null ? undefined : v.trim();
  }
  const lower = name.toLowerCase();
  const v = headers?.[lower] ?? headers?.[name];
  return typeof v === 'string' ? v.trim() : undefined;
}

/** 매니페스트 요청 헤더 검증 (식별자·IP·UA·오류 헤더는 일절 읽지 않음) */
export function parseManifestRequest(headers, allowedChannels = new Set(DEFAULT_ALLOWED_CHANNELS)) {
  if (readHeader(headers, 'expo-protocol-version') !== '1') {
    return { ok: false, status: 406, code: 'unsupported_protocol_version' };
  }
  const platform = readHeader(headers, 'expo-platform');
  if (platform !== 'android' && platform !== 'ios') {
    return { ok: false, status: 400, code: 'invalid_platform' };
  }
  const runtimeVersion = readHeader(headers, 'expo-runtime-version');
  if (!isValidRuntimeVersion(runtimeVersion)) {
    return { ok: false, status: 400, code: 'invalid_runtime_version' };
  }
  const rawChannel = readHeader(headers, 'expo-channel-name');
  let channel = null;
  if (rawChannel !== undefined && rawChannel !== '') {
    if (!CHANNEL_RE.test(rawChannel) || !allowedChannels.has(rawChannel)) {
      return { ok: false, status: 400, code: 'invalid_channel' };
    }
    channel = rawChannel;
  }
  const format = negotiateAccept(readHeader(headers, 'accept'));
  if (!format) {
    return { ok: false, status: 406, code: 'unacceptable_format' };
  }
  const rawExpectSig = readHeader(headers, 'expo-expect-signature');
  let expectSignature = null;
  if (rawExpectSig !== undefined && rawExpectSig !== '') {
    const parsedSig = parseSfvDictionary(rawExpectSig);
    const alg = typeof parsedSig.alg === 'string' ? parsedSig.alg : SIGNING_ALG;
    if (alg !== SIGNING_ALG) {
      return { ok: false, status: 406, code: 'unsupported_signing_algorithm' };
    }
    expectSignature = {
      keyid: typeof parsedSig.keyid === 'string' ? parsedSig.keyid : null,
      alg,
    };
  }
  const cur = readHeader(headers, 'expo-current-update-id');
  const emb = readHeader(headers, 'expo-embedded-update-id');
  return {
    ok: true,
    platform,
    runtimeVersion,
    channel,
    currentUpdateId: cur && UUID_RE.test(cur) ? cur.toLowerCase() : null,
    embeddedUpdateId: emb && UUID_RE.test(emb) ? emb.toLowerCase() : null,
    expectSignature,
    format,
  };
}

/**
 * [M1] R2 latest.json 레코드가 요청 (채널·플랫폼·런타임)과 서명 원문에 정확히 바인딩되어 있는지 엄격 검증
 * - seq 양의 정수 강제
 * - rollback 시 parameters.commitTime ISO 타임스탬프 강제
 */
export function verifyReleaseBinding(record, target) {
  if (!record || typeof record !== 'object') return false;
  if (record.channel !== target.channel) return false;
  if (record.platform !== target.platform) return false;
  if (record.runtimeVersion !== target.runtimeVersion) return false;
  if (!Number.isInteger(record.seq) || record.seq < 1) return false;
  if (typeof record.body !== 'string' || record.body.length === 0) return false;
  if (record.kind !== 'update' && record.kind !== 'rollback') return false;

  let parsed;
  try {
    parsed = JSON.parse(record.body);
  } catch {
    return false;
  }
  if (!parsed || typeof parsed !== 'object') return false;

  if (record.kind === 'update') {
    if (typeof record.id !== 'string' || !UUID_RE.test(record.id)) return false;
    if (parsed.id !== record.id) return false;
    if (parsed.runtimeVersion !== target.runtimeVersion) return false;
    if (parsed.metadata?.channel !== target.channel) return false;
    if (String(record.seq) !== parsed.metadata?.seq) return false;
    return true;
  }

  // rollback directive
  if (parsed.type !== 'rollBackToEmbedded') return false;
  if (typeof parsed.parameters?.commitTime !== 'string' || !Number.isFinite(Date.parse(parsed.parameters.commitTime))) {
    return false;
  }
  if (parsed.extra?.channel !== target.channel) return false;
  if (String(record.seq) !== parsed.extra?.seq) return false;
  return true;
}

function randomHex(byteCount) {
  const bytes = new Uint8Array(byteCount);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Expo Updates v1 multipart/mixed 본문 생성 (RFC 2046) */
export function buildMultipartResponse(parts) {
  const boundary = `mong-ota-${randomHex(18)}`;
  const chunks = [];
  for (const part of parts) {
    if (part.body.includes(`--${boundary}`)) {
      throw new Error('multipart 경계 충돌');
    }
    chunks.push(`--${boundary}\r\n`);
    chunks.push(`content-disposition: form-data; name="${part.name}"\r\n`);
    chunks.push('content-type: application/json; charset=utf-8\r\n');
    if (part.signature) {
      chunks.push(`expo-signature: ${part.signature}\r\n`);
    }
    chunks.push(`\r\n${part.body}\r\n`);
  }
  chunks.push(`--${boundary}--\r\n`);
  return {
    contentType: `multipart/mixed; boundary=${boundary}`,
    body: new TextEncoder().encode(chunks.join('')),
  };
}
