// 몽망이 키우기 v5.0 Phase 1.5b — Cloudflare Workers KV + R2 듀얼 스토리지 어댑터 Fail-Before-Fix TDD
// - Workers KV(무카드 ₩0 · 25MiB/값) 우선 + R2(향후 옵트인) 100% 보존
// - 10대 보안·프로토콜 불변식(RSA-SHA256 SFV 0, encodeBody: 'manual' + no-transform, RFC 9110 Accept-Encoding,
//   HEAD 바디 무읽기 Zero-Leak(.meta 전용 조회), 미서명/변조 fail-closed 204, rollBackToEmbedded, 비로깅, 0-시크릿)
// - 퍼블리셔 CLI(--backend kv 기본값, --wrangler-bin / WRANGLER_BIN, .meta 선행 업로드, 업로드 후 해시 재검증,
//   latest.json 원자적 전환, --dry-run, --rollback-to-embedded, 저장소 내부 키 차단)
// - 클라이언트 preview *.workers.dev(ready:true, ON_LOAD, fingerprint 정렬) & production ota.mongmang.ink 잠금
import { execFileSync } from 'node:child_process';
import { createHash, createVerify } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseSfvDictionary } from '../../../infra/ota-worker/src/protocol.mjs';
import { getStorageStatus, resolveStorage } from '../../../infra/ota-worker/src/storage.mjs';
import worker from '../../../infra/ota-worker/src/worker.mjs';
import {
  buildKvEntries,
  createR2ReleaseBundle,
  createR2RollbackBundle,
  KV_MAX_VALUE_BYTES,
} from '../../../scripts/ota-publish-r2.mjs';
import { generateEphemeralCodeSigningCert } from './helpers/ephemeralX509';

const req = createRequire(import.meta.url);
const mobileRoot = resolve(__dirname, '..');
const repoRoot = resolve(__dirname, '../../..');
const appJson = (JSON.parse(readFileSync(join(mobileRoot, 'app.json'), 'utf8')) as { expo: Record<string, unknown> }).expo;
const withSelfHostedUpdates = req('../plugins/withSelfHostedUpdates.js') as (
  config: Record<string, unknown>,
  props?: Record<string, unknown>,
) => Record<string, any>;
const fpConfig = req('../fingerprint.config.js') as {
  fileHookTransform: (s: { type: string; id?: string }, c: string) => string;
};

const tempDirs: string[] = [];
function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    rmSync(dir, { recursive: true, force: true });
  }
});

function makeFakeExpoExport(): string {
  const dir = makeTempDir('mong-ota-kv-export-');
  mkdirSync(join(dir, '_expo/static/js/android'), { recursive: true });
  mkdirSync(join(dir, '_expo/static/js/ios'), { recursive: true });
  mkdirSync(join(dir, 'assets'), { recursive: true });

  const androidBundle = Buffer.from('// kv hermes android bundle ' + 'K'.repeat(2048), 'utf8');
  const iosBundle = Buffer.from('// kv hermes ios bundle ' + 'V'.repeat(2048), 'utf8');
  // 비압축(고엔트로피) PNG 페이로드로 raw 폴백 경로(.br/.gz 미생성)를 정확히 검증
  const highEntropy = Buffer.concat([
    createHash('sha256').update('png-chunk-1').digest(),
    createHash('sha256').update('png-chunk-2').digest(),
  ]);
  const pngBytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), highEntropy]);
  const assetMd5 = createHash('md5').update(pngBytes).digest('hex');

  writeFileSync(join(dir, '_expo/static/js/android/entry.hbc'), androidBundle);
  writeFileSync(join(dir, '_expo/static/js/ios/entry.hbc'), iosBundle);
  writeFileSync(join(dir, `assets/${assetMd5}`), pngBytes);
  writeFileSync(
    join(dir, 'metadata.json'),
    JSON.stringify({
      version: 0,
      bundler: 'metro',
      fileMetadata: {
        android: {
          bundle: '_expo/static/js/android/entry.hbc',
          assets: [{ path: `assets/${assetMd5}`, ext: 'png' }],
        },
        ios: {
          bundle: '_expo/static/js/ios/entry.hbc',
          assets: [{ path: `assets/${assetMd5}`, ext: 'png' }],
        },
      },
    }),
  );
  return dir;
}

/** Cloudflare Workers KVNamespace 호환 메모리 모의 객체 (읽기 감시 스파이 포함) */
function createMockKvNamespace() {
  const store = new Map<string, { value: Uint8Array; metadata: Record<string, unknown> | null }>();
  const readLog: Array<{ op: 'get' | 'getWithMetadata'; key: string; type: string }> = [];

  const toValue = (bytes: Uint8Array, type: string) => {
    if (type === 'text') return new TextDecoder().decode(bytes);
    if (type === 'json') return JSON.parse(new TextDecoder().decode(bytes));
    if (type === 'arrayBuffer') {
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      return copy.buffer;
    }
    if (type === 'stream') {
      return new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(bytes);
          controller.close();
        },
      });
    }
    return new TextDecoder().decode(bytes);
  };

  return {
    readLog,
    putEntry(key: string, body: Uint8Array | string, metadata: Record<string, unknown> | null = null) {
      const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : new Uint8Array(body);
      store.set(key, { value: bytes, metadata });
    },
    async get(key: string, typeOrOpts: string | { type?: string } = 'text') {
      const type = typeof typeOrOpts === 'string' ? typeOrOpts : (typeOrOpts?.type ?? 'text');
      readLog.push({ op: 'get', key, type });
      const item = store.get(key);
      if (!item) return null;
      return toValue(item.value, type);
    },
    async getWithMetadata(key: string, typeOrOpts: string | { type?: string } = 'text') {
      const type = typeof typeOrOpts === 'string' ? typeOrOpts : (typeOrOpts?.type ?? 'text');
      readLog.push({ op: 'getWithMetadata', key, type });
      const item = store.get(key);
      if (!item) return { value: null, metadata: null };
      return { value: toValue(item.value, type), metadata: item.metadata };
    },
    keys() {
      return [...store.keys()];
    },
  };
}

function createMinimalMockR2Bucket() {
  const store = new Map<string, { body: Uint8Array; contentType: string; etag: string }>();
  return {
    putObject(key: string, body: Uint8Array | string, contentType = 'application/octet-stream') {
      const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : new Uint8Array(body);
      store.set(key, { body: bytes, contentType, etag: createHash('sha256').update(bytes).digest('hex').slice(0, 16) });
    },
    async get(key: string) {
      const item = store.get(key);
      if (!item) return null;
      return {
        key,
        size: item.body.byteLength,
        etag: item.etag,
        httpMetadata: { contentType: item.contentType },
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(item.body);
            controller.close();
          },
        }),
        async text() {
          return new TextDecoder().decode(item.body);
        },
      };
    },
    async head(key: string) {
      const item = store.get(key);
      if (!item) return null;
      return { key, size: item.body.byteLength, etag: item.etag, httpMetadata: { contentType: item.contentType } };
    },
  };
}

function parseFirstMultipartPart(contentType: string, rawBody: string): { headers: Record<string, string>; body: string } {
  const m = /boundary=([^\s;]+)/i.exec(contentType);
  if (!m) throw new Error(`boundary 없음: ${contentType}`);
  const boundary = m[1];
  const segments = rawBody.split(`--${boundary}`);
  const part = segments[1]?.replace(/^\r\n/, '').replace(/\r\n$/, '');
  if (!part) throw new Error('multipart 파트 없음');
  const sepIdx = part.indexOf('\r\n\r\n');
  if (sepIdx < 0) throw new Error('multipart 헤더 구분자 없음');
  const headers: Record<string, string> = {};
  for (const line of part.slice(0, sepIdx).split('\r\n')) {
    const colon = line.indexOf(':');
    if (colon > 0) headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
  }
  return { headers, body: part.slice(sepIdx + 4) };
}

function seedKvFromBundle(kv: ReturnType<typeof createMockKvNamespace>, objects: any[]) {
  const { assetEntries, manifestEntries } = buildKvEntries(objects);
  for (const entry of assetEntries) {
    kv.putEntry(entry.key, entry.body, entry.metadata);
    kv.putEntry(entry.metaKey, entry.metaBody, null);
  }
  for (const entry of manifestEntries) {
    kv.putEntry(entry.key, entry.body, entry.metadata);
  }
}

/** 로컬 파일시스템 기반 가짜 wrangler CLI (네트워크·실배포 0건, 인자·순서·변조 시뮬레이션 검증) */
function makeFakeWranglerBin(opts: { storeDir: string; logFile: string; corruptAssetKey?: string }): string {
  const binDir = makeTempDir('mong-fake-wrangler-');
  const binPath = join(binDir, 'fake-wrangler.mjs');
  const script = `#!/usr/bin/env node
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const storeDir = ${JSON.stringify(opts.storeDir)};
const logFile = ${JSON.stringify(opts.logFile)};
const corruptAssetKey = ${JSON.stringify(opts.corruptAssetKey ?? '')};
const argv = process.argv.slice(2);
mkdirSync(storeDir, { recursive: true });
appendFileSync(logFile, JSON.stringify(argv) + '\\n');

const encodeKey = (k) => Buffer.from(k, 'utf8').toString('base64url');

if (argv[0] === 'kv' && argv[1] === 'key' && argv[2] === 'put') {
  let key = null;
  let filePath = null;
  let metadata = null;
  let namespaceId = null;
  let remote = false;
  for (let i = 3; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--namespace-id') namespaceId = argv[++i];
    else if (a === '--path') filePath = argv[++i];
    else if (a === '--metadata') metadata = argv[++i];
    else if (a === '--remote') remote = true;
    else if (!a.startsWith('--') && !key) key = a;
  }
  if (!namespaceId || !remote || !key || !filePath) {
    process.stderr.write('invalid kv put args: ' + JSON.stringify(argv) + '\\n');
    process.exit(2);
  }
  const data = readFileSync(filePath);
  const base = path.join(storeDir, encodeKey(key));
  writeFileSync(base + '.bin', data);
  if (metadata !== null) writeFileSync(base + '.metadata.json', metadata);
  process.exit(0);
}

if (argv[0] === 'kv' && argv[1] === 'key' && argv[2] === 'get') {
  let key = null;
  let namespaceId = null;
  let remote = false;
  for (let i = 3; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--namespace-id') namespaceId = argv[++i];
    else if (a === '--remote') remote = true;
    else if (a === '--text') continue;
    else if (!a.startsWith('--') && !key) key = a;
  }
  if (!namespaceId || !remote || !key) {
    process.stderr.write('invalid kv get args: ' + JSON.stringify(argv) + '\\n');
    process.exit(2);
  }
  const base = path.join(storeDir, encodeKey(key));
  const data = Buffer.from(readFileSync(base + '.bin'));
  if (corruptAssetKey && key === corruptAssetKey && data.length > 0) {
    data[0] ^= 0xff;
  }
  process.stdout.write(data);
  process.exit(0);
}

process.stderr.write('unsupported fake wrangler command: ' + JSON.stringify(argv) + '\\n');
process.exit(2);
`;
  writeFileSync(binPath, script, 'utf8');
  chmodSync(binPath, 0o755);
  return binPath;
}

describe('Phase 1.5b Workers KV + R2 듀얼 스토리지 어댑터', () => {
  it('GET /health: KV 단독 · R2 단독 · 듀얼 바인딩(KV 우선 / OTA_STORAGE=r2 선택) · 미바인딩 상태를 안전하게 보고한다', async () => {
    const kv = createMockKvNamespace();
    const bucket = createMinimalMockR2Bucket();

    const kvRes = await worker.fetch(new Request('https://mongmang-ota-worker.example.workers.dev/health'), { OTA_KV: kv });
    expect(kvRes.status).toBe(200);
    expect(kvRes.headers.get('cache-control')).toBe('no-store');
    expect(await kvRes.json()).toEqual({
      ok: true,
      service: 'mongmang-ota-worker',
      protocolVersion: 1,
      storage: 'kv',
      kvBound: true,
      r2Bound: false,
    });

    const r2Res = await worker.fetch(new Request('https://ota.mongmang.ink/health'), { OTA_BUCKET: bucket });
    expect(await r2Res.json()).toEqual({
      ok: true,
      service: 'mongmang-ota-worker',
      protocolVersion: 1,
      storage: 'r2',
      kvBound: false,
      r2Bound: true,
    });

    // 듀얼 바인딩 시 기본 KV 우선, OTA_STORAGE=r2 명시 시 R2 선택
    expect(getStorageStatus({ OTA_KV: kv, OTA_BUCKET: bucket })).toEqual({
      storage: 'kv',
      kvBound: true,
      r2Bound: true,
    });
    expect(getStorageStatus({ OTA_KV: kv, OTA_BUCKET: bucket, OTA_STORAGE: 'r2' })).toEqual({
      storage: 'r2',
      kvBound: true,
      r2Bound: true,
    });
    // 미바인딩 및 잘못된 OTA_STORAGE 모드는 fail-closed null → 503
    expect(resolveStorage({})).toBeNull();
    expect(resolveStorage({ OTA_KV: kv, OTA_STORAGE: 'invalid' })).toBeNull();

    const unconfigured = await worker.fetch(
      new Request('https://mongmang-ota-worker.example.workers.dev/api/manifest', {
        headers: { 'expo-protocol-version': '1', 'expo-platform': 'android', 'expo-runtime-version': 'a'.repeat(40) },
      }),
      {},
    );
    expect(unconfigured.status).toBe(503);
  });

  it('KV 어댑터 GET /api/manifest & GET /assets/* (br/gzip/raw) + encodeBody: "manual" + no-transform + RSA-SHA256 검증', async () => {
    const exportDir = makeFakeExpoExport();
    const { privateKey, certificatePem } = generateEphemeralCodeSigningCert({ commonName: 'mongmangE OTA preview' });
    const rv = 'f1'.repeat(20);
    const bundle = await createR2ReleaseBundle({
      distDir: exportDir,
      platform: 'android',
      channel: 'preview',
      runtimeVersion: rv,
      seq: 1,
      assetBaseUrl: 'https://mongmang-ota-worker.example-acct.workers.dev/assets',
      privateKeyPem: privateKey,
      certificatePem,
    });

    const kv = createMockKvNamespace();
    seedKvFromBundle(kv, bundle.objects);
    const env = { OTA_KV: kv, ALLOWED_CHANNELS: 'preview,production', OTA_ALLOW_UNSIGNED: 'false' };

    // 1) GET /api/manifest (multipart + RSA-SHA256 서명)
    const manifestRes = await worker.fetch(
      new Request('https://mongmang-ota-worker.example-acct.workers.dev/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': rv,
          'expo-channel-name': 'preview',
          'expo-expect-signature': 'sig, keyid="preview", alg="rsa-v1_5-sha256"',
          accept: 'multipart/mixed, application/expo+json',
        },
      }),
      env,
    );
    expect(manifestRes.status).toBe(200);
    expect(manifestRes.headers.get('expo-protocol-version')).toBe('1');
    expect(manifestRes.headers.get('expo-sfv-version')).toBe('0');
    const part = parseFirstMultipartPart(manifestRes.headers.get('content-type')!, await manifestRes.text());
    const sigFields = parseSfvDictionary(part.headers['expo-signature']!);
    expect(sigFields.keyid).toBe('preview');
    expect(sigFields.alg).toBe('rsa-v1_5-sha256');
    expect(createVerify('RSA-SHA256').update(part.body, 'utf8').verify(certificatePem, String(sigFields.sig), 'base64')).toBe(true);

    // 2) GET /assets/* — br / gzip / raw + encodeBody: 'manual' + 1회 해제 SHA-256 일치
    const launchHash = bundle.releaseRecord.assetHashes[0];
    const capturedInits: Array<Record<string, unknown> | undefined> = [];
    const OriginalResponse = globalThis.Response;
    class SpyResponse extends OriginalResponse {
      constructor(body?: BodyInit | null, init?: ResponseInit) {
        super(body, init);
        capturedInits.push(init as Record<string, unknown> | undefined);
      }
    }
    vi.stubGlobal('Response', SpyResponse);
    try {
      const brRes = await worker.fetch(
        new Request(`https://mongmang-ota-worker.example-acct.workers.dev/assets/${launchHash}`, {
          headers: { 'accept-encoding': 'br' },
        }),
        env,
      );
      expect(brRes.status).toBe(200);
      expect(brRes.headers.get('content-encoding')).toBe('br');
      expect(brRes.headers.get('cache-control')).toBe('public, max-age=31536000, immutable, no-transform');
      expect(capturedInits.at(-1)?.encodeBody).toBe('manual');
      const brRaw = brotliDecompressSync(Buffer.from(await brRes.arrayBuffer()));
      expect(createHash('sha256').update(brRaw).digest('base64url')).toBe(launchHash);

      const gzRes = await worker.fetch(
        new Request(`https://mongmang-ota-worker.example-acct.workers.dev/assets/${launchHash}`, {
          headers: { 'accept-encoding': 'gzip' },
        }),
        env,
      );
      expect(gzRes.status).toBe(200);
      expect(gzRes.headers.get('content-encoding')).toBe('gzip');
      expect(capturedInits.at(-1)?.encodeBody).toBe('manual');
      const gzRaw = gunzipSync(Buffer.from(await gzRes.arrayBuffer()));
      expect(createHash('sha256').update(gzRaw).digest('base64url')).toBe(launchHash);

      const rawRes = await worker.fetch(
        new Request(`https://mongmang-ota-worker.example-acct.workers.dev/assets/${launchHash}`),
        env,
      );
      expect(rawRes.status).toBe(200);
      expect(rawRes.headers.get('content-encoding')).toBeNull();
      expect(capturedInits.at(-1)?.encodeBody).toBeUndefined();
      const rawBytes = Buffer.from(await rawRes.arrayBuffer());
      expect(createHash('sha256').update(rawBytes).digest('base64url')).toBe(launchHash);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('KV Zero-Leak HEAD /assets/*: 에셋 본문 키를 절대 읽지 않고 .meta JSON 키만 조회해 Content-Length·ETag·Content-Type·바디 null 반환', async () => {
    const exportDir = makeFakeExpoExport();
    const { privateKey, certificatePem } = generateEphemeralCodeSigningCert({ commonName: 'mongmangE OTA preview' });
    const rv = 'f2'.repeat(20);
    const bundle = await createR2ReleaseBundle({
      distDir: exportDir,
      platform: 'android',
      channel: 'preview',
      runtimeVersion: rv,
      seq: 1,
      assetBaseUrl: 'https://mongmang-ota-worker.example-acct.workers.dev/assets',
      privateKeyPem: privateKey,
      certificatePem,
    });

    const kv = createMockKvNamespace();
    seedKvFromBundle(kv, bundle.objects);
    const env = { OTA_KV: kv, ALLOWED_CHANNELS: 'preview,production' };
    const launchHash = bundle.releaseRecord.assetHashes[0];
    const pngHash = bundle.releaseRecord.assetHashes[1];

    // 1) 압축본(.br)이 있는 번들에 대한 HEAD
    kv.readLog.length = 0;
    const headBr = await worker.fetch(
      new Request(`https://mongmang-ota-worker.example-acct.workers.dev/assets/${launchHash}`, {
        method: 'HEAD',
        headers: { 'accept-encoding': 'gzip, br' },
      }),
      env,
    );
    expect(headBr.status).toBe(200);
    expect(headBr.headers.get('content-encoding')).toBe('br');
    expect(headBr.headers.get('content-type')).toBe('application/javascript');
    expect(Number(headBr.headers.get('content-length'))).toBeGreaterThan(0);
    expect(headBr.headers.get('etag')).toMatch(/^"[a-f0-9]+"$/);
    expect(await headBr.arrayBuffer()).toHaveProperty('byteLength', 0);
    // Zero-Leak 검증: 모든 KV 읽기가 *.meta 키에만 수행됨 (본문 키 0건!)
    expect(kv.readLog.length).toBeGreaterThan(0);
    for (const entry of kv.readLog) {
      expect(entry.key.endsWith('.meta'), `본문 키 직접 읽기 금지: ${entry.key}`).toBe(true);
      expect(entry.op).toBe('get');
    }

    // 2) 비압축(PNG) 에셋에 대한 HEAD (br 요청이어도 .br.meta 미스 후 raw .meta 히트, 본문 키 읽기 0건)
    kv.readLog.length = 0;
    const headPng = await worker.fetch(
      new Request(`https://mongmang-ota-worker.example-acct.workers.dev/assets/${pngHash}`, {
        method: 'HEAD',
        headers: { 'accept-encoding': 'br' },
      }),
      env,
    );
    expect(headPng.status).toBe(200);
    expect(headPng.headers.get('content-encoding')).toBeNull();
    expect(headPng.headers.get('content-type')).toBe('image/png');
    expect(Number(headPng.headers.get('content-length'))).toBe(72);
    for (const entry of kv.readLog) {
      expect(entry.key.endsWith('.meta'), `본문 키 직접 읽기 금지: ${entry.key}`).toBe(true);
    }
  });

  it('KV fail-closed 보안 검증: 미서명·변조·잘못된 keyId 204 차단 + rollBackToEmbedded + console.* 0건 + wrangler.toml KV 활성/R2 주석', async () => {
    const exportDir = makeFakeExpoExport();
    const { privateKey, certificatePem } = generateEphemeralCodeSigningCert({ commonName: 'mongmangE OTA preview' });
    const rv = 'f3'.repeat(20);
    const bundle = await createR2ReleaseBundle({
      distDir: exportDir,
      platform: 'android',
      channel: 'preview',
      runtimeVersion: rv,
      seq: 1,
      assetBaseUrl: 'https://mongmang-ota-worker.example-acct.workers.dev/assets',
      privateKeyPem: privateKey,
      certificatePem,
    });

    const badCases: Array<[string, Record<string, unknown>]> = [
      ['unsigned', { ...bundle.releaseRecord, signature: '' }],
      ['tampered-seq', { ...bundle.releaseRecord, seq: 99 }],
      ['wrong-keyid', { ...bundle.releaseRecord, keyId: 'production' }],
      ['newline-sig', { ...bundle.releaseRecord, signature: `${bundle.releaseRecord.signature}\r\nX-Inject: 1` }],
    ];
    for (const [label, rec] of badCases) {
      const kv = createMockKvNamespace();
      kv.putEntry(bundle.manifestKey, JSON.stringify(rec));
      const res = await worker.fetch(
        new Request('https://mongmang-ota-worker.example-acct.workers.dev/api/manifest', {
          headers: {
            'expo-protocol-version': '1',
            'expo-platform': 'android',
            'expo-runtime-version': rv,
            'expo-channel-name': 'preview',
            'expo-expect-signature': 'sig, keyid="preview", alg="rsa-v1_5-sha256"',
          },
        }),
        { OTA_KV: kv, ALLOWED_CHANNELS: 'preview,production', OTA_ALLOW_UNSIGNED: 'false' },
      );
      expect(res.status, label).toBe(204);
    }

    // rollBackToEmbedded KV 서빙 검증
    const rbBundle = createR2RollbackBundle({
      platform: 'android',
      channel: 'preview',
      runtimeVersion: rv,
      seq: 2,
      privateKeyPem: privateKey,
      certificatePem,
      reason: 'kv-rollback-test',
    });
    const rbKv = createMockKvNamespace();
    seedKvFromBundle(rbKv, rbBundle.objects);
    const rbRes = await worker.fetch(
      new Request('https://mongmang-ota-worker.example-acct.workers.dev/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': rv,
          'expo-channel-name': 'preview',
          accept: 'multipart/mixed',
        },
      }),
      { OTA_KV: rbKv, ALLOWED_CHANNELS: 'preview,production' },
    );
    expect(rbRes.status).toBe(200);
    const rbPart = parseFirstMultipartPart(rbRes.headers.get('content-type')!, await rbRes.text());
    expect(rbPart.headers['content-disposition']).toContain('name="directive"');
    const rbSig = parseSfvDictionary(rbPart.headers['expo-signature']!);
    expect(createVerify('RSA-SHA256').update(rbPart.body, 'utf8').verify(certificatePem, String(rbSig.sig), 'base64')).toBe(true);

    // 정적 감사: wrangler.toml KV 바인딩 활성 + R2 주석 처리(10042 차단) + storage.mjs console.* 0건
    const wranglerToml = readFileSync(join(repoRoot, 'infra/ota-worker/wrangler.toml'), 'utf8');
    expect(wranglerToml).toMatch(/^\[\[kv_namespaces\]\]$/m);
    expect(wranglerToml).toMatch(/^binding\s*=\s*"OTA_KV"$/m);
    expect(wranglerToml).not.toMatch(/^\[\[r2_buckets\]\]/m);
    expect(wranglerToml).toMatch(/^#\s*\[\[r2_buckets\]\]/m);
    expect(wranglerToml).toMatch(/\[observability\]\s*\nenabled = false/);

    const storageSrc = readFileSync(join(repoRoot, 'infra/ota-worker/src/storage.mjs'), 'utf8');
    expect(storageSrc).not.toMatch(/\bconsole\./);
  });
});

describe('Phase 1.5b 퍼블리셔 CLI(--backend kv) & 클라이언트 preview/production 호스트 잠금', () => {
  it('CLI 기본값 --backend kv --dry-run + --rollback-to-embedded 라운드트립 (실업로드 0건 · 개인키 미출력)', () => {
    const exportDir = makeFakeExpoExport();
    const cfgPath = join(exportDir, 'expo-public.json');
    writeFileSync(cfgPath, JSON.stringify({ name: 'mongmangE', extra: { mongSessionBackupExcluded: true } }));
    const { privateKey, certificatePem } = generateEphemeralCodeSigningCert({ commonName: 'mongmangE OTA preview' });
    const rv = 'f4'.repeat(20);

    // 1) 업데이트 --dry-run (기본 백엔드 = kv)
    const stdout = execFileSync(
      'node',
      [
        join(repoRoot, 'scripts/ota-publish-r2.mjs'),
        '--dist',
        exportDir,
        '--platform',
        'android',
        '--channel',
        'preview',
        '--runtime-version',
        rv,
        '--asset-base-url',
        'https://mongmang-ota-worker.example-acct.workers.dev/assets',
        '--expo-config',
        cfgPath,
        '--dry-run',
        '--json',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: { ...process.env, MONG_OTA_PRIVATE_KEY_PEM: privateKey, MONG_OTA_PUBLIC_CERT_PEM: certificatePem },
      },
    );
    expect(stdout).not.toContain('BEGIN PRIVATE KEY');
    const summary = JSON.parse(stdout) as { backend: string; dryRun: boolean; kvKeyCount: number; assetCount: number };
    expect(summary.backend).toBe('kv');
    expect(summary.dryRun).toBe(true);
    expect(summary.assetCount).toBe(2);
    expect(summary.kvKeyCount).toBeGreaterThan(summary.assetCount * 2);

    // 2) --rollback-to-embedded --backend kv --dry-run
    const rbOut = execFileSync(
      'node',
      [
        join(repoRoot, 'scripts/ota-publish-r2.mjs'),
        '--backend',
        'kv',
        '--rollback-to-embedded',
        '--platform',
        'ios',
        '--channel',
        'preview',
        '--runtime-version',
        rv,
        '--seq',
        '5',
        '--reason',
        'kv-cli-rollback',
        '--dry-run',
        '--json',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: { ...process.env, MONG_OTA_PRIVATE_KEY_PEM: privateKey, MONG_OTA_PUBLIC_CERT_PEM: certificatePem },
      },
    );
    const rbSummary = JSON.parse(rbOut) as { backend: string; kind: string; seq: number; dryRun: boolean; kvKeyCount: number };
    expect(rbSummary.backend).toBe('kv');
    expect(rbSummary.kind).toBe('rollback');
    expect(rbSummary.seq).toBe(5);
    expect(rbSummary.dryRun).toBe(true);
    expect(rbSummary.kvKeyCount).toBe(1);
    expect(KV_MAX_VALUE_BYTES).toBe(25 * 1024 * 1024);
  });

  it('CLI --backend kv 실업로드 시퀀스(--wrangler-bin): 에셋+.meta 선행 put → 해시 재검증 get → latest.json 원자 전환 (변조 시 latest.json 미기록)', async () => {
    const exportDir = makeFakeExpoExport();
    const cfgPath = join(exportDir, 'expo-public.json');
    writeFileSync(cfgPath, JSON.stringify({ name: 'mongmangE', extra: { mongSessionBackupExcluded: true } }));
    const { privateKey, certificatePem } = generateEphemeralCodeSigningCert({ commonName: 'mongmangE OTA preview' });
    const rv = 'f5'.repeat(20);
    const storeDir = makeTempDir('mong-kv-store-');
    const logFile = join(makeTempDir('mong-kv-log-'), 'wrangler.jsonl');
    const fakeWrangler = makeFakeWranglerBin({ storeDir, logFile });

    // 1) 정상 업로드 라운드트립
    const stdout = execFileSync(
      'node',
      [
        join(repoRoot, 'scripts/ota-publish-r2.mjs'),
        '--backend',
        'kv',
        '--namespace-id',
        'testkvnamespaceid1234567890abcd',
        '--wrangler-bin',
        fakeWrangler,
        '--dist',
        exportDir,
        '--platform',
        'android',
        '--channel',
        'preview',
        '--runtime-version',
        rv,
        '--asset-base-url',
        'https://mongmang-ota-worker.example-acct.workers.dev/assets',
        '--expo-config',
        cfgPath,
        '--seq',
        '7',
        '--json',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: { ...process.env, MONG_OTA_PRIVATE_KEY_PEM: privateKey, MONG_OTA_PUBLIC_CERT_PEM: certificatePem },
      },
    );
    const summary = JSON.parse(stdout) as { backend: string; dryRun: boolean; manifestKey: string; seq: number };
    expect(summary.backend).toBe('kv');
    expect(summary.dryRun).toBe(false);
    expect(summary.seq).toBe(7);

    const calls = readFileSync(logFile, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as string[]);
    const putCalls = calls.filter((c) => c[0] === 'kv' && c[1] === 'key' && c[2] === 'put');
    const getCalls = calls.filter((c) => c[0] === 'kv' && c[1] === 'key' && c[2] === 'get');

    // 에셋 + .meta put 선행, 해시 재검증 get 수행, 맨 마지막에 latest.json 원자 전환
    expect(getCalls.length).toBeGreaterThanOrEqual(2);
    const lastCall = calls.at(-1)!;
    expect(lastCall.slice(0, 3)).toEqual(['kv', 'key', 'put']);
    expect(lastCall).toContain(summary.manifestKey);
    expect(putCalls.some((c) => c.includes('--metadata'))).toBe(true);
    expect(putCalls.some((c) => c.some((a) => a.endsWith('.meta')))).toBe(true);

    // 2) 업로드 후 해시 재검증 실패 시 latest.json이 절대 전환되지 않음(fail-closed)
    const badStoreDir = makeTempDir('mong-kv-badstore-');
    const badLogFile = join(makeTempDir('mong-kv-badlog-'), 'wrangler.jsonl');
    const preBundle = await createR2ReleaseBundle({
      distDir: exportDir,
      platform: 'android',
      channel: 'preview',
      runtimeVersion: rv,
      seq: 8,
      assetBaseUrl: 'https://mongmang-ota-worker.example-acct.workers.dev/assets',
      privateKeyPem: privateKey,
      certificatePem,
    });
    const corruptKey = `assets/${preBundle.releaseRecord.assetHashes[0]}`;
    const corruptWrangler = makeFakeWranglerBin({
      storeDir: badStoreDir,
      logFile: badLogFile,
      corruptAssetKey: corruptKey,
    });

    expect(() =>
      execFileSync(
        'node',
        [
          join(repoRoot, 'scripts/ota-publish-r2.mjs'),
          '--backend',
          'kv',
          '--namespace-id',
          'testkvnamespaceid1234567890abcd',
          '--dist',
          exportDir,
          '--platform',
          'android',
          '--channel',
          'preview',
          '--runtime-version',
          rv,
          '--asset-base-url',
          'https://mongmang-ota-worker.example-acct.workers.dev/assets',
          '--expo-config',
          cfgPath,
          '--seq',
          '8',
        ],
        {
          cwd: repoRoot,
          encoding: 'utf8',
          stdio: 'pipe',
          env: {
            ...process.env,
            WRANGLER_BIN: corruptWrangler,
            MONG_OTA_PRIVATE_KEY_PEM: privateKey,
            MONG_OTA_PUBLIC_CERT_PEM: certificatePem,
          },
        },
      ),
    ).toThrow();
    const manifestBinPath = join(badStoreDir, `${Buffer.from(summary.manifestKey, 'utf8').toString('base64url')}.bin`);
    expect(existsSync(manifestBinPath)).toBe(false);

    // 3) placeholder namespace-id 거부 & 25MiB 상한 초과 사전 차단 & --rollback-to-embedded KV 실업로드
    expect(() =>
      execFileSync(
        'node',
        [
          join(repoRoot, 'scripts/ota-publish-r2.mjs'),
          '--backend',
          'kv',
          '--namespace-id',
          'REPLACE_WITH_KV_NAMESPACE_ID',
          '--wrangler-bin',
          fakeWrangler,
          '--rollback-to-embedded',
          '--platform',
          'android',
          '--channel',
          'preview',
          '--runtime-version',
          rv,
          '--seq',
          '9',
        ],
        {
          cwd: repoRoot,
          encoding: 'utf8',
          stdio: 'pipe',
          env: { ...process.env, MONG_OTA_PRIVATE_KEY_PEM: privateKey, MONG_OTA_PUBLIC_CERT_PEM: certificatePem },
        },
      ),
    ).toThrow();

    expect(() =>
      buildKvEntries([
        {
          key: 'assets/oversized',
          expectedHash: 'x'.repeat(43),
          body: new Uint8Array(KV_MAX_VALUE_BYTES + 1),
          contentType: 'application/octet-stream',
          contentEncoding: null,
        },
      ]),
    ).toThrow(/25MiB/);

    const rbOut = execFileSync(
      'node',
      [
        join(repoRoot, 'scripts/ota-publish-r2.mjs'),
        '--backend',
        'kv',
        '--namespace-id',
        'testkvnamespaceid1234567890abcd',
        '--wrangler-bin',
        fakeWrangler,
        '--rollback-to-embedded',
        '--platform',
        'android',
        '--channel',
        'preview',
        '--runtime-version',
        rv,
        '--seq',
        '9',
        '--reason',
        'kv-real-rollback',
        '--json',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: { ...process.env, MONG_OTA_PRIVATE_KEY_PEM: privateKey, MONG_OTA_PUBLIC_CERT_PEM: certificatePem },
      },
    );
    const rbSummary = JSON.parse(rbOut) as { backend: string; kind: string; seq: number; dryRun: boolean };
    expect(rbSummary).toMatchObject({ backend: 'kv', kind: 'rollback', seq: 9, dryRun: false });
  });

  it('클라이언트 preview *.workers.dev(ready:true + ON_LOAD + fingerprint 정렬) 통과 & production ota.mongmang.ink 잠금 유지', () => {
    const dir = makeTempDir('mong-ota-client-kv-');
    mkdirSync(join(dir, 'certs'), { recursive: true });
    for (const ch of ['preview', 'production']) {
      writeFileSync(join(dir, 'certs', `ota-${ch}.pem`), generateEphemeralCodeSigningCert({ commonName: `OTA ${ch}` }).certificatePem);
    }

    const previewCfg = withSelfHostedUpdates(appJson, {
      ready: true,
      env: {
        MONG_OTA_CHANNEL: 'preview',
        MONG_OTA_URL: 'https://mongmang-ota-worker.sub-acct.workers.dev/api/manifest',
      },
      projectRoot: dir,
    });
    expect(previewCfg.updates).toMatchObject({
      enabled: true,
      url: 'https://mongmang-ota-worker.sub-acct.workers.dev/api/manifest',
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
      codeSigningCertificate: './certs/ota-preview.pem',
      codeSigningMetadata: { keyid: 'preview', alg: 'rsa-v1_5-sha256' },
    });

    const prodCfg = withSelfHostedUpdates(appJson, {
      ready: true,
      env: { MONG_OTA_CHANNEL: 'production' },
      projectRoot: dir,
    });
    expect(prodCfg.updates.url).toBe('https://ota.mongmang.ink/api/v1/ota/manifest');
    expect(prodCfg.updates.enabled).toBe(true);

    // fingerprint.config.js 정렬 확인
    const fpPreview = fpConfig.fileHookTransform({ type: 'contents', id: 'expoConfig' }, JSON.stringify(previewCfg));
    const fpProd = fpConfig.fileHookTransform({ type: 'contents', id: 'expoConfig' }, JSON.stringify(prodCfg));
    expect(fpPreview).toBe(fpProd);

    // production 채널은 *.workers.dev 무조건 fail-closed 거부
    expect(() =>
      withSelfHostedUpdates(appJson, {
        ready: true,
        env: {
          MONG_OTA_CHANNEL: 'production',
          MONG_OTA_URL: 'https://mongmang-ota-worker.sub-acct.workers.dev/api/manifest',
        },
        projectRoot: dir,
      }),
    ).toThrow(/updates\.url/);

    // 실제 저장소의 apps/mobile/certs/ota-preview.pem + MONG_OTA_READY=1 MONG_OTA_CHANNEL=preview 활성화 검증
    const livePreviewCfg = withSelfHostedUpdates(appJson, {
      env: { MONG_OTA_READY: '1', MONG_OTA_CHANNEL: 'preview' },
      projectRoot: mobileRoot,
    });
    expect(livePreviewCfg.updates).toMatchObject({
      enabled: true,
      url: 'https://mongmang-ota-worker.piousangel.workers.dev/api/manifest',
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
      codeSigningCertificate: './certs/ota-preview.pem',
      codeSigningMetadata: { keyid: 'preview', alg: 'rsa-v1_5-sha256' },
    });
  });
});
