// 몽망이 키우기 자체 호스팅 Cloudflare Workers + KV/R2 듀얼 어댑터 Expo Updates v1 서버
// 엔드포인트:
//   GET /health                  (및 /healthz)
//   GET /api/manifest            (및 /api/v1/ota/manifest — 기존 app.json URL 호환)
//   GET /assets/<sha256-b64url>  (및 /api/v1/ota/assets/<sha256-b64url>)
// 보안·개인정보 원칙:
//   1. 개인키 미보유(오프라인 CLI 사전 서명 원문만 KV/R2에서 서빙)
//   2. 런타임 로깅 0건 · IP/기기식별자/EAS-Client-ID/UA 읽기·저장·반사 0건
//   3. 서명 누락·형식 오류·keyId 누락/불일치·alg 불일치·바인딩 불일치 시 fail-closed 204 No Content
//   4. [C1] 사전 압축(.br/.gz) 에셋 응답 시 encodeBody: 'manual' + no-transform으로 이중 압축 원천 차단
//   5. [H2] Accept-Encoding 실제 허용(q > 0) 인코딩만 조회 · [M2/Zero-Leak] HEAD는 KV `.meta`/R2 `head()`만 조회(본문 무읽기)

import {
  ASSET_CACHE_CONTROL,
  ASSET_HASH_RE,
  BASE64_SIGNATURE_RE,
  buildMultipartResponse,
  COMMON_HEADERS,
  negotiateEncodings,
  parseAllowedChannels,
  parseManifestRequest,
  SIGNING_ALG,
  signatureHeader,
  verifyReleaseBinding,
} from './protocol.mjs';
import { getStorageStatus, resolveStorage } from './storage.mjs';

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
  const storage = resolveStorage(env);
  if (!storage) {
    return jsonResponse(503, { error: { code: 'storage_binding_missing' } });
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

  const recordKey = `channels/${parsed.channel}/${parsed.platform}/${parsed.runtimeVersion}/latest.json`;
  const rawRecord = await storage.getText(recordKey);
  if (rawRecord === null) {
    return noContentResponse();
  }

  let record;
  try {
    record = JSON.parse(rawRecord);
  } catch {
    return noContentResponse();
  }

  if (!verifyReleaseBinding(record, parsed)) {
    return noContentResponse();
  }

  // [M1] Fail-closed 서명·keyId·alg 엄격 검증(폴백 금지, 비정상 시 500 대신 204 차단)
  const allowUnsigned = env?.OTA_ALLOW_UNSIGNED === 'true';
  const rawSig = typeof record.signature === 'string' ? record.signature : '';
  const hasRawSig = rawSig.length > 0;
  if (hasRawSig && !BASE64_SIGNATURE_RE.test(rawSig)) {
    return noContentResponse();
  }
  if (!hasRawSig && (!allowUnsigned || parsed.expectSignature !== null)) {
    return noContentResponse();
  }

  let sigHeader = null;
  if (hasRawSig) {
    if (typeof record.keyId !== 'string' || record.keyId !== parsed.channel) {
      return noContentResponse();
    }
    if (record.alg !== SIGNING_ALG) {
      return noContentResponse();
    }
    if (parsed.expectSignature?.keyid && parsed.expectSignature.keyid !== record.keyId) {
      return noContentResponse();
    }
    if (parsed.expectSignature?.alg && parsed.expectSignature.alg !== record.alg) {
      return noContentResponse();
    }
    sigHeader = signatureHeader(rawSig, record.keyId, record.alg);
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
  const storage = resolveStorage(env);
  if (!storage) {
    return jsonResponse(503, { error: { code: 'storage_binding_missing' } });
  }
  if (!ASSET_HASH_RE.test(rawHash)) {
    return jsonResponse(404, { error: { code: 'asset_not_found' } });
  }

  // [H2] 실제 허용(q > 0)된 인코딩만 우선순위대로 조회(br 단독/gzip;q=0에 .gz 절대 금지)
  const allowedEncodings = negotiateEncodings(request.headers.get('accept-encoding'));
  const candidates = allowedEncodings.map((enc) => ({
    key: enc === 'br' ? `assets/${rawHash}.br` : `assets/${rawHash}.gz`,
    encoding: enc,
  }));
  candidates.push({ key: `assets/${rawHash}`, encoding: null });

  const isHead = request.method === 'HEAD';
  let hit = null;
  let chosenEncoding = null;
  for (const c of candidates) {
    // [M2/Zero-Leak] HEAD 요청은 KV `.meta` / R2 `head()`만 조회해 본문 읽기·스트림 누수 0건
    const obj = isHead ? await storage.headAsset(c.key) : await storage.getAsset(c.key);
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
    'content-type': hit.contentType ?? 'application/octet-stream',
    'cache-control': ASSET_CACHE_CONTROL,
    vary: 'accept-encoding',
    'x-content-type-options': 'nosniff',
  };
  if (typeof hit.size === 'number') headers['content-length'] = String(hit.size);
  if (hit.etag) headers.etag = `"${String(hit.etag).replace(/"/g, '')}"`;

  /** @type {ResponseInit & { encodeBody?: 'manual' | 'automatic' }} */
  const init = { status: 200, headers };
  if (chosenEncoding) {
    headers['content-encoding'] = chosenEncoding;
    // [C1] Cloudflare Workers(workerd) 사전 압축 본문 이중 압축 원천 차단
    init.encodeBody = 'manual';
  }

  return new Response(isHead ? null : hit.body, init);
}

export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return jsonResponse(405, { error: { code: 'method_not_allowed' } }, { allow: 'GET, HEAD' });
    }

    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === '/health' || pathname === '/healthz') {
      const status = getStorageStatus(env);
      return jsonResponse(200, {
        ok: true,
        service: 'mongmang-ota-worker',
        protocolVersion: 1,
        ...status,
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
