// 몽망이 키우기 OTA 듀얼 스토리지 어댑터 (Cloudflare Workers KV 우선 + R2 향후 옵트인 100% 보존)
// - 외부 의존성 0 · node:* 0 · 런타임 로깅 0
// - Workers KV HEAD 요청은 에셋 본문 키를 절대 읽지 않고 소형 `.meta` JSON 키만 조회(Zero-Leak)
// - R2 HEAD 요청은 bucket.head()만 호출하고 방어적 스트림 cancel() 유지

const SAFE_CONTENT_TYPE_RE = /^[\x20-\x7e]{1,128}$/;
const SAFE_ETAG_RE = /^[A-Za-z0-9._-]{1,128}$/;

function parseAssetMetadata(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const contentType =
    typeof raw.contentType === 'string' && SAFE_CONTENT_TYPE_RE.test(raw.contentType)
      ? raw.contentType
      : 'application/octet-stream';
  const size =
    typeof raw.size === 'number' && Number.isInteger(raw.size) && raw.size >= 0
      ? raw.size
      : undefined;
  const etag =
    typeof raw.etag === 'string' && SAFE_ETAG_RE.test(raw.etag)
      ? raw.etag
      : undefined;
  return { contentType, size, etag };
}

function createR2Adapter(bucket) {
  return {
    type: 'r2',
    async getText(key) {
      const obj = await bucket.get(key);
      if (!obj) return null;
      return obj.text();
    },
    async getAsset(key) {
      const obj = await bucket.get(key);
      if (!obj) return null;
      return {
        body: obj.body,
        size: typeof obj.size === 'number' ? obj.size : undefined,
        etag: typeof obj.etag === 'string' ? obj.etag : undefined,
        contentType: obj.httpMetadata?.contentType ?? 'application/octet-stream',
      };
    },
    async headAsset(key) {
      // [M2] HEAD 요청은 bucket.head()로 메타데이터만 조회해 R2 스트림 누수 방지
      const obj = typeof bucket.head === 'function' ? await bucket.head(key) : await bucket.get(key);
      if (!obj) return null;
      if (obj.body && typeof obj.body.cancel === 'function') {
        await obj.body.cancel();
      }
      return {
        size: typeof obj.size === 'number' ? obj.size : undefined,
        etag: typeof obj.etag === 'string' ? obj.etag : undefined,
        contentType: obj.httpMetadata?.contentType ?? 'application/octet-stream',
      };
    },
  };
}

function createKvAdapter(kv) {
  async function readMetaKey(key) {
    const metaText = await kv.get(`${key}.meta`, 'text');
    if (typeof metaText !== 'string') return null;
    try {
      return parseAssetMetadata(JSON.parse(metaText));
    } catch {
      return null;
    }
  }

  return {
    type: 'kv',
    async getText(key) {
      const val = await kv.get(key, 'text');
      return typeof val === 'string' ? val : null;
    },
    async getAsset(key) {
      let value;
      let meta = null;
      if (typeof kv.getWithMetadata === 'function') {
        const res = await kv.getWithMetadata(key, 'stream');
        value = res?.value ?? null;
        meta = parseAssetMetadata(res?.metadata);
      } else {
        value = await kv.get(key, 'arrayBuffer');
      }
      if (value === null || value === undefined) return null;
      if (!meta) {
        meta = await readMetaKey(key);
      }
      const inferredSize =
        meta?.size ??
        (value instanceof ArrayBuffer
          ? value.byteLength
          : ArrayBuffer.isView(value)
            ? value.byteLength
            : undefined);
      return {
        body: value,
        size: inferredSize,
        etag: meta?.etag,
        contentType: meta?.contentType ?? 'application/octet-stream',
      };
    },
    async headAsset(key) {
      // [Zero-Leak] KV HEAD 요청은 에셋 본문 키를 절대 읽지 않고 소형 `.meta` JSON 키만 조회
      const meta = await readMetaKey(key);
      if (!meta || meta.size === undefined) return null;
      return meta;
    },
  };
}

function hasKvBinding(env) {
  return Boolean(env?.OTA_KV && typeof env.OTA_KV.get === 'function');
}

function hasR2Binding(env) {
  return Boolean(env?.OTA_BUCKET && typeof env.OTA_BUCKET.get === 'function');
}

/**
 * 환경 바인딩과 OTA_STORAGE 설정에 따라 활성 스토리지 어댑터를 선택한다.
 * - OTA_STORAGE="kv": OTA_KV 전용 (미바인딩 시 null)
 * - OTA_STORAGE="r2": OTA_BUCKET 전용 (미바인딩 시 null)
 * - 미설정/"auto": OTA_KV 우선, 미바인딩 시 OTA_BUCKET 폴백
 * - 그 외 잘못된 값: fail-closed null
 */
export function resolveStorage(env) {
  const kvOk = hasKvBinding(env);
  const r2Ok = hasR2Binding(env);
  const rawMode = typeof env?.OTA_STORAGE === 'string' ? env.OTA_STORAGE.trim().toLowerCase() : '';

  if (rawMode === 'kv') {
    return kvOk ? createKvAdapter(env.OTA_KV) : null;
  }
  if (rawMode === 'r2') {
    return r2Ok ? createR2Adapter(env.OTA_BUCKET) : null;
  }
  if (rawMode !== '' && rawMode !== 'auto') {
    return null;
  }
  if (kvOk) return createKvAdapter(env.OTA_KV);
  if (r2Ok) return createR2Adapter(env.OTA_BUCKET);
  return null;
}

/** GET /health 안전 보고용 스토리지 바인딩 요약 (ID·계정정보 노출 0건) */
export function getStorageStatus(env) {
  const kvBound = hasKvBinding(env);
  const r2Bound = hasR2Binding(env);
  const adapter = resolveStorage(env);
  return {
    storage: adapter ? adapter.type : null,
    kvBound,
    r2Bound,
  };
}
