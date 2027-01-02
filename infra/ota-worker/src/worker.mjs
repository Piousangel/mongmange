// 몽망이 키우기 자체 호스팅 Cloudflare Workers + R2 Expo Updates v1 서버
// 엔드포인트:
//   GET /health                  (및 /healthz)
//   GET /api/manifest            (및 /api/v1/ota/manifest — 기존 app.json URL 호환)
//   GET /assets/<sha256-b64url>  (및 /api/v1/ota/assets/<sha256-b64url>)
// 보안·개인정보 원칙:
//   1. 개인키 미보유(오프라인 CLI 사전 서명 원문만 R2에서 서빙)
//   2. 런타임 로깅 0건 · IP/기기식별자/EAS-Client-ID/UA 읽기·저장·반사 0건
//   3. 서명 누락·keyid 불일치·바인딩 불일치 시 fail-closed 204 No Content

import {
  ASSET_CACHE_CONTROL,
  ASSET_HASH_RE,
  buildMultipartResponse,
  COMMON_HEADERS,
  parseAllowedChannels,
  parseManifestRequest,
  pickEncoding,
  SIGNING_ALG,
  signatureHeader,
  verifyReleaseBinding,
} from './protocol.mjs';

function jsonResponse(status, payload, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function noContentResponse() {
  return new Response(null, {
    status: 204,
    headers: { ...COMMON_HEADERS },
  });
}

async function handleManifest(request, env) {
  const bucket = env?.OTA_BUCKET;
  if (!bucket) {
    return jsonResponse(503, { error: { code: 'r2_binding_missing' } });
  }

  const allowedChannels = parseAllowedChannels(env?.ALLOWED_CHANNELS);
  const parsed = parseManifestRequest(request.headers, allowedChannels);
  if (!parsed.ok) {
    return jsonResponse(parsed.status, { error: { code: parsed.code } }, COMMON_HEADERS);
  }

  // 채널 헤더가 없는 바이너리(internal-test·closed-test·development)에는 안전하게 204 반환
  if (!parsed.channel) {
    return noContentResponse();
  }

  const r2Key = `channels/${parsed.channel}/${parsed.platform}/${parsed.runtimeVersion}/latest.json`;
  const obj = await bucket.get(r2Key);
  if (!obj) {
    return noContentResponse();
  }

  let record;
  try {
    record = JSON.parse(await obj.text());
  } catch {
    return noContentResponse();
  }

  if (!verifyReleaseBinding(record, parsed)) {
    return noContentResponse();
  }

  // Fail-closed 서명 검증: 기본값은 서명 필수. keyid 불일치 또는 미서명 레코드는 204로 차단
  const allowUnsigned = env?.OTA_ALLOW_UNSIGNED === 'true';
  const hasSignature = typeof record.signature === 'string' && record.signature.length > 0;
  if (!hasSignature && (!allowUnsigned || parsed.expectSignature !== null)) {
    return noContentResponse();
  }

  const keyId = typeof record.keyId === 'string' && record.keyId.length > 0 ? record.keyId : parsed.channel;
  if (keyId !== parsed.channel) {
    return noContentResponse();
  }
  if (parsed.expectSignature?.keyid && parsed.expectSignature.keyid !== keyId) {
    return noContentResponse();
  }

  // 이미 최신 판 실행 중이거나 이미 내장 번들(롤백 완료)이면 204 No Content
  if (record.kind === 'update' && parsed.currentUpdateId && parsed.currentUpdateId === record.id.toLowerCase()) {
    return noContentResponse();
  }
  if (
    record.kind === 'rollback' &&
    parsed.currentUpdateId &&
    parsed.embeddedUpdateId &&
    parsed.currentUpdateId === parsed.embeddedUpdateId
  ) {
    return noContentResponse();
  }

  const alg = typeof record.alg === 'string' && record.alg.length > 0 ? record.alg : SIGNING_ALG;
  const sigHeader = hasSignature ? signatureHeader(record.signature, keyId, alg) : null;

  if (parsed.format === 'json') {
    if (record.kind === 'rollback') {
      return jsonResponse(406, { error: { code: 'directive_requires_multipart' } }, COMMON_HEADERS);
    }
    const headers = {
      ...COMMON_HEADERS,
      'content-type': 'application/expo+json; charset=utf-8',
    };
    if (sigHeader) headers['expo-signature'] = sigHeader;
    return new Response(request.method === 'HEAD' ? null : record.body, { status: 200, headers });
  }

  const partName = record.kind === 'rollback' ? 'directive' : 'manifest';
  const mp = buildMultipartResponse([{ name: partName, body: record.body, signature: sigHeader }]);
  return new Response(request.method === 'HEAD' ? null : mp.body, {
    status: 200,
    headers: {
      ...COMMON_HEADERS,
      'content-type': mp.contentType,
    },
  });
}

async function handleAsset(request, env, rawHash) {
  const bucket = env?.OTA_BUCKET;
  if (!bucket) {
    return jsonResponse(503, { error: { code: 'r2_binding_missing' } });
  }
  if (!ASSET_HASH_RE.test(rawHash)) {
    return jsonResponse(404, { error: { code: 'asset_not_found' } });
  }

  const preferred = pickEncoding(request.headers.get('accept-encoding'));
  const candidates = [];
  if (preferred === 'br') candidates.push({ key: `assets/${rawHash}.br`, encoding: 'br' });
  if (preferred === 'br' || preferred === 'gzip') candidates.push({ key: `assets/${rawHash}.gz`, encoding: 'gzip' });
  candidates.push({ key: `assets/${rawHash}`, encoding: null });

  let hit = null;
  let chosenEncoding = null;
  for (const c of candidates) {
    const obj = await bucket.get(c.key);
    if (obj) {
      hit = obj;
      chosenEncoding = c.encoding;
      break;
    }
  }
  if (!hit) {
    return jsonResponse(404, { error: { code: 'asset_not_found' } });
  }

  const headers = {
    'content-type': hit.httpMetadata?.contentType ?? 'application/octet-stream',
    'cache-control': ASSET_CACHE_CONTROL,
    vary: 'accept-encoding',
    'x-content-type-options': 'nosniff',
  };
  if (typeof hit.size === 'number') headers['content-length'] = String(hit.size);
  if (hit.etag) headers.etag = `"${String(hit.etag).replace(/"/g, '')}"`;
  if (chosenEncoding) headers['content-encoding'] = chosenEncoding;

  return new Response(request.method === 'HEAD' ? null : hit.body, { status: 200, headers });
}

export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return jsonResponse(405, { error: { code: 'method_not_allowed' } }, { allow: 'GET, HEAD' });
    }

    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === '/health' || pathname === '/healthz') {
      return jsonResponse(200, {
        ok: true,
        service: 'mongmang-ota-worker',
        protocolVersion: 1,
        r2Bound: Boolean(env?.OTA_BUCKET),
      });
    }

    if (pathname === '/api/manifest' || pathname === '/api/v1/ota/manifest') {
      return handleManifest(request, env);
    }

    const assetPrefix = pathname.startsWith('/assets/')
      ? '/assets/'
      : pathname.startsWith('/api/v1/ota/assets/')
        ? '/api/v1/ota/assets/'
        : null;
    if (assetPrefix) {
      const hashPart = pathname.slice(assetPrefix.length);
      return handleAsset(request, env, hashPart);
    }

    return jsonResponse(404, { error: { code: 'not_found' } });
  },
};
