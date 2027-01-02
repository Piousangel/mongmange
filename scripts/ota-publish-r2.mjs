#!/usr/bin/env node
// 몽망이 키우기 자체 호스팅 Cloudflare Workers KV / R2 듀얼 백엔드 OTA 퍼블리셔 CLI (v5.0 Phase 1.5b)
// - `expo export` 산출물 → Expo Updates v1 매니페스트(또는 `--rollback-to-embedded` / `--rollback` 지시) 생성 → 저장소 외부 RSA 개인키로 RSA-SHA256 서명
// - `--backend kv` (기본값 · 무카드 ₩0 · 25MiB/값): 에셋(raw/gzip/br + `.meta`) 선행 업로드 → KV 재읽기 해시 재검증 → `latest.json` 원자적 전환
// - `--backend r2` (향후 옵트인 보존): R2 에셋 선행 업로드 → R2 재읽기 해시 재검증 → `latest.json` 원자적 전환
// - `--wrangler-bin` 또는 `WRANGLER_BIN` 환경변수로 wrangler 바이너리 경로 지정 지원(기본 `wrangler`)
// - `--dry-run` 모드: 실제 업로드 0건, 로컬 서명·검증·크기 한도·매니페스트 빌드 라운드트립 검증
// - 개인키 격리: 저장소 내부 경로(심볼릭 링크 포함) 거부, stdout/stderr/리포트에 개인키 출력 0건
// - [M3] --expo-config 기본 필수(SESSION_BACKUP_EXCLUDED 등 extra.expoClient 보존), 명시 opt-out(--allow-empty-expo-config) 시에만 생략 허용
// - [M4] production 채널 *.workers.dev 차단(https://*.mongmang.ink만 허용), runtimeVersion '..' 및 선두 '.' 차단
import { execFileSync } from 'node:child_process';
import { createHash, createSign, createVerify, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, brotliDecompressSync, constants as zlibConstants, gunzipSync, gzipSync } from 'node:zlib';
import {
  ASSET_CACHE_CONTROL,
  CHANNEL_RE,
  isValidRuntimeVersion,
  PLATFORMS,
  SIGNING_ALG,
  signatureHeader,
} from '../infra/ota-worker/src/protocol.mjs';

const DEFAULT_REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUR_DOMAIN_RE = /(?:^|\.)mongmang\.ink$/;
const WORKERS_DEV_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.workers\.dev$/;
const KV_NAMESPACE_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const R2_BUCKET_NAME_RE = /^[a-z0-9][a-z0-9-]{1,62}$/;
const PLACEHOLDER_NAMESPACE_ID = 'REPLACE_WITH_KV_NAMESPACE_ID';

/** Cloudflare Workers KV 단일 값 상한 (25 MiB) */
export const KV_MAX_VALUE_BYTES = 25 * 1024 * 1024;
const KV_READ_MAX_BUFFER = 32 * 1024 * 1024;

const MIME_BY_EXT = {
  ttf: 'font/ttf',
  otf: 'font/otf',
  woff: 'font/woff',
  woff2: 'font/woff2',
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  json: 'application/json',
  wasm: 'application/wasm',
  txt: 'text/plain',
};

export function contentTypeOf(ext) {
  return MIME_BY_EXT[String(ext).toLowerCase()] ?? 'application/octet-stream';
}

export function sha256Base64Url(buf) {
  return createHash('sha256').update(buf).digest('base64url');
}

function etagOfBytes(buf) {
  return createHash('sha256').update(buf).digest('hex').slice(0, 32);
}

/** 개인키 파일이 git 저장소 내부(심볼릭 링크 포함)에 있으면 즉시 차단 */
export function assertPrivateKeyOutsideRepo(keyPath, repoRoot = DEFAULT_REPO_ROOT) {
  const toReal = (p) => {
    try {
      return realpathSync(p);
    } catch {
      return path.resolve(p);
    }
  };
  const rel = path.relative(toReal(repoRoot), toReal(keyPath));
  if (rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))) {
    throw new Error(`보안 차단: 개인키 경로가 저장소 내부에 있다(${keyPath}) — 저장소 외부 시크릿 경로만 허용`);
  }
}

function assertAllowedAssetBaseUrl(assetBaseUrl, channel) {
  const parsedUrl = new URL(assetBaseUrl);
  const isOurDomain = OUR_DOMAIN_RE.test(parsedUrl.hostname);
  const isPreviewWorkersDev = channel === 'preview' && WORKERS_DEV_RE.test(parsedUrl.hostname);
  if (parsedUrl.protocol !== 'https:' || !(isOurDomain || isPreviewWorkersDev)) {
    throw new Error(
      `assetBaseUrl은 https://*.mongmang.ink${channel === 'preview' ? ' (preview는 https://*.workers.dev 포함)' : ''}만 허용: ${assetBaseUrl}`,
    );
  }
}

function safeInside(dir, rel) {
  const root = path.resolve(dir);
  const full = path.resolve(root, rel);
  if (!full.startsWith(root + path.sep)) {
    throw new Error(`내보내기 폴더 밖 경로 차단: ${rel}`);
  }
  return full;
}

/** `expo export` 디렉터리에서 플랫폼별 launchAsset + assets 읽기 */
export function prepareExportAssets(distDir, platform) {
  if (!PLATFORMS.includes(platform)) {
    throw new Error(`지원하지 않는 플랫폼: ${platform} (android|ios만 허용)`);
  }
  const metaPath = path.join(distDir, 'metadata.json');
  if (!existsSync(metaPath)) {
    throw new Error(`metadata.json 없음: ${metaPath}`);
  }
  const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
  const fm = meta?.fileMetadata?.[platform];
  if (!fm || typeof fm.bundle !== 'string') {
    throw new Error(`내보내기에 ${platform} 번들이 없다`);
  }

  const readItem = (rel, ext) => {
    const body = new Uint8Array(readFileSync(safeInside(distDir, rel)));
    return {
      body,
      hash: sha256Base64Url(body),
      key: createHash('md5').update(body).digest('hex'),
      contentType: ext === null ? 'application/javascript' : contentTypeOf(ext),
      ...(ext === null ? {} : { fileExtension: `.${ext}` }),
    };
  };

  const launch = readItem(fm.bundle, null);
  const seen = new Set([launch.key]);
  const assets = [];
  for (const entry of fm.assets ?? []) {
    const item = readItem(entry.path, entry.ext);
    if (seen.has(item.key)) continue;
    seen.add(item.key);
    assets.push(item);
  }
  return { launch, assets };
}

/** Expo Updates v1 매니페스트 JSON 원문 생성 */
export function buildOtaManifest({
  id = randomUUID(),
  createdAt = new Date(),
  runtimeVersion,
  seq = 1,
  channel,
  launch,
  assets,
  assetBaseUrl,
  expoClient = undefined,
}) {
  if (!CHANNEL_RE.test(channel)) throw new Error(`유효하지 않은 채널: ${channel}`);
  if (!isValidRuntimeVersion(runtimeVersion)) throw new Error(`유효하지 않은 runtimeVersion: ${runtimeVersion}`);
  if (!Number.isInteger(seq) || seq < 1) throw new Error(`seq는 1 이상의 정수여야 한다: ${seq}`);

  assertAllowedAssetBaseUrl(assetBaseUrl, channel);
  const base = assetBaseUrl.replace(/\/+$/, '');

  const toAssetEntry = (item) => ({
    hash: item.hash,
    key: item.key,
    contentType: item.contentType,
    ...(item.fileExtension ? { fileExtension: item.fileExtension } : {}),
    url: `${base}/${item.hash}`,
  });

  const manifest = {
    id,
    createdAt: createdAt.toISOString(),
    runtimeVersion,
    launchAsset: toAssetEntry(launch),
    assets: assets.map(toAssetEntry),
    metadata: { seq: String(seq), channel },
    extra: expoClient ? { expoClient } : {},
  };

  return { id, body: JSON.stringify(manifest), manifest };
}

/** RSA-SHA256 서명 + 공개키/인증서 즉시 자가검증 */
export function signManifestBody(body, { privateKeyPem, keyId, certificatePem }) {
  if (!privateKeyPem || !privateKeyPem.includes('PRIVATE KEY')) {
    throw new Error('유효한 RSA 개인키 PEM이 필요하다');
  }
  if (!certificatePem) {
    throw new Error('서명 자가검증용 공개 인증서/공개키 PEM이 필요하다');
  }
  const signer = createSign('RSA-SHA256');
  signer.update(body, 'utf8');
  signer.end();
  const signature = signer.sign(privateKeyPem, 'base64');

  const verifier = createVerify('RSA-SHA256');
  verifier.update(body, 'utf8');
  verifier.end();
  if (!verifier.verify(certificatePem, signature, 'base64')) {
    throw new Error('개인키와 공개 인증서/공개키가 일치하지 않는다 — 서명 자가검증 실패');
  }

  return {
    signature,
    keyId,
    alg: SIGNING_ALG,
    expoSignatureHeader: signatureHeader(signature, keyId, SIGNING_ALG),
  };
}

function worthCompressing(raw, packed) {
  return packed.byteLength < raw.byteLength * 0.9;
}

/** Workers KV 에셋 메타데이터 객체 생성 (`HEAD` 전용 `.meta` 키 및 `--metadata` 공용) */
export function buildKvAssetMetadata(obj) {
  return {
    contentType: obj.contentType,
    size: obj.body.byteLength,
    etag: obj.etag ?? etagOfBytes(obj.body),
    ...(obj.contentEncoding ? { contentEncoding: obj.contentEncoding } : {}),
  };
}

/**
 * 릴리스 오브젝트 목록을 Workers KV 업로드 단위(에셋 본문 + `.meta` 키, 매니페스트)로 변환하고
 * 25MiB/값 상한을 사전 검증한다.
 */
export function buildKvEntries(objects) {
  const assetEntries = [];
  const manifestEntries = [];
  const encoder = new TextEncoder();

  for (const obj of objects) {
    if (obj.body.byteLength > KV_MAX_VALUE_BYTES) {
      throw new Error(
        `Workers KV 값 크기 상한(25MiB) 초과(${obj.key}): ${obj.body.byteLength} bytes > ${KV_MAX_VALUE_BYTES}`,
      );
    }
    const metadata = buildKvAssetMetadata(obj);
    if (obj.expectedHash !== null) {
      const metaJson = JSON.stringify(metadata);
      assetEntries.push({
        key: obj.key,
        metaKey: `${obj.key}.meta`,
        expectedHash: obj.expectedHash,
        contentEncoding: obj.contentEncoding ?? null,
        body: obj.body,
        metadata,
        metaBody: encoder.encode(metaJson),
      });
    } else {
      manifestEntries.push({
        key: obj.key,
        body: obj.body,
        metadata,
      });
    }
  }

  return {
    assetEntries,
    manifestEntries,
    totalKvKeyCount: assetEntries.length * 2 + manifestEntries.length,
  };
}

/** KV/R2 공용 업로드 대상 에셋 + 서명된 latest.json 번들을 메모리에서 생성 (디스크 키 잔존 0건) */
export async function createR2ReleaseBundle({
  distDir,
  platform,
  channel,
  runtimeVersion,
  seq = 1,
  assetBaseUrl,
  privateKeyPem,
  certificatePem,
  expoClient = undefined,
  now = new Date(),
  id = undefined,
}) {
  const { launch, assets } = prepareExportAssets(distDir, platform);
  const { id: manifestId, body, manifest } = buildOtaManifest({
    id,
    createdAt: now,
    runtimeVersion,
    seq,
    channel,
    launch,
    assets,
    assetBaseUrl,
    expoClient,
  });

  const signed = signManifestBody(body, {
    privateKeyPem,
    keyId: channel,
    certificatePem,
  });

  const allFiles = [launch, ...assets];
  const objects = [];
  let totalBytes = 0;

  for (const file of allFiles) {
    objects.push({
      key: `assets/${file.hash}`,
      expectedHash: file.hash,
      body: file.body,
      size: file.body.byteLength,
      etag: etagOfBytes(file.body),
      contentType: file.contentType,
      cacheControl: ASSET_CACHE_CONTROL,
      contentEncoding: null,
    });
    totalBytes += file.body.byteLength;

    const br = brotliCompressSync(file.body, {
      params: {
        [zlibConstants.BROTLI_PARAM_QUALITY]: 11,
        [zlibConstants.BROTLI_PARAM_SIZE_HINT]: file.body.byteLength,
      },
    });
    if (worthCompressing(file.body, br)) {
      const brBytes = new Uint8Array(br);
      objects.push({
        key: `assets/${file.hash}.br`,
        expectedHash: file.hash,
        body: brBytes,
        size: brBytes.byteLength,
        etag: etagOfBytes(brBytes),
        contentType: file.contentType,
        cacheControl: ASSET_CACHE_CONTROL,
        contentEncoding: 'br',
      });
    }

    const gz = gzipSync(file.body, { level: 9 });
    if (worthCompressing(file.body, gz)) {
      const gzBytes = new Uint8Array(gz);
      objects.push({
        key: `assets/${file.hash}.gz`,
        expectedHash: file.hash,
        body: gzBytes,
        size: gzBytes.byteLength,
        etag: etagOfBytes(gzBytes),
        contentType: file.contentType,
        cacheControl: ASSET_CACHE_CONTROL,
        contentEncoding: 'gzip',
      });
    }
  }

  const manifestKey = `channels/${channel}/${platform}/${runtimeVersion}/latest.json`;
  const releaseRecord = {
    schemaVersion: 1,
    kind: 'update',
    id: manifestId,
    channel,
    platform,
    runtimeVersion,
    seq,
    createdAt: manifest.createdAt,
    body,
    signature: signed.signature,
    keyId: signed.keyId,
    alg: signed.alg,
    expoSignatureHeader: signed.expoSignatureHeader,
    assetHashes: allFiles.map((f) => f.hash),
  };

  const recordBytes = new TextEncoder().encode(JSON.stringify(releaseRecord, null, 2));
  objects.push({
    key: manifestKey,
    expectedHash: null,
    body: recordBytes,
    size: recordBytes.byteLength,
    etag: etagOfBytes(recordBytes),
    contentType: 'application/json; charset=utf-8',
    cacheControl: 'private, max-age=0',
    contentEncoding: null,
  });

  return {
    manifestKey,
    manifest,
    releaseRecord,
    objects,
    summary: {
      kind: 'update',
      channel,
      platform,
      runtimeVersion,
      id: manifestId,
      seq,
      manifestKey,
      assetCount: allFiles.length,
      r2ObjectCount: objects.length,
      totalBytes,
      expoSignatureHeader: signed.expoSignatureHeader,
    },
  };
}

/** [L1] 비상 롤백 지시(rollBackToEmbedded) 서명 번들 생성 (KV/R2 공용) */
export function createR2RollbackBundle({
  platform,
  channel,
  runtimeVersion,
  seq,
  privateKeyPem,
  certificatePem,
  reason = '',
  now = new Date(),
  id = randomUUID(),
}) {
  if (!PLATFORMS.includes(platform)) throw new Error(`지원하지 않는 플랫폼: ${platform}`);
  if (!CHANNEL_RE.test(channel)) throw new Error(`유효하지 않은 채널: ${channel}`);
  if (!isValidRuntimeVersion(runtimeVersion)) throw new Error(`유효하지 않은 runtimeVersion: ${runtimeVersion}`);
  if (!Number.isInteger(seq) || seq < 1) throw new Error(`seq는 1 이상의 정수여야 한다: ${seq}`);

  const commitTime = now.toISOString();
  const body = JSON.stringify({
    type: 'rollBackToEmbedded',
    parameters: { commitTime },
    extra: { seq: String(seq), channel },
  });
  const signed = signManifestBody(body, { privateKeyPem, keyId: channel, certificatePem });
  const manifestKey = `channels/${channel}/${platform}/${runtimeVersion}/latest.json`;
  const releaseRecord = {
    schemaVersion: 1,
    kind: 'rollback',
    id,
    channel,
    platform,
    runtimeVersion,
    seq,
    createdAt: commitTime,
    reason: String(reason).slice(0, 200),
    body,
    signature: signed.signature,
    keyId: signed.keyId,
    alg: signed.alg,
    expoSignatureHeader: signed.expoSignatureHeader,
    assetHashes: [],
  };
  const recordBytes = new TextEncoder().encode(JSON.stringify(releaseRecord, null, 2));

  return {
    manifestKey,
    releaseRecord,
    objects: [
      {
        key: manifestKey,
        expectedHash: null,
        body: recordBytes,
        size: recordBytes.byteLength,
        etag: etagOfBytes(recordBytes),
        contentType: 'application/json; charset=utf-8',
        cacheControl: 'private, max-age=0',
        contentEncoding: null,
      },
    ],
    summary: {
      kind: 'rollback',
      channel,
      platform,
      runtimeVersion,
      id,
      seq,
      manifestKey,
      assetCount: 0,
      r2ObjectCount: 1,
      totalBytes: recordBytes.byteLength,
      expoSignatureHeader: signed.expoSignatureHeader,
    },
  };
}

function parseCliArgs(argv) {
  const opts = {
    backend: 'kv',
    dryRun: false,
    json: false,
    rollback: false,
    allowEmptyExpoConfig: false,
    bucket: 'mongmang-ota',
    seqExplicit: false,
    seq: 1,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--rollback' || arg === '--rollback-to-embedded') opts.rollback = true;
    else if (arg === '--allow-empty-expo-config') opts.allowEmptyExpoConfig = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const val = argv[++i];
      if (val === undefined) throw new Error(`옵션 값 누락: ${arg}`);
      if (key === 'seq') opts.seqExplicit = true;
      opts[key] = val;
    } else {
      throw new Error(`알 수 없는 인자: ${arg}`);
    }
  }
  return opts;
}

function resolveWranglerBin(opts) {
  const bin = String(opts['wrangler-bin'] ?? process.env.WRANGLER_BIN ?? 'wrangler').trim();
  if (!bin || bin.includes('\0')) {
    throw new Error('유효한 wrangler 바이너리 경로가 필요하다');
  }
  return bin;
}

/**
 * [Phase 1.5b] Workers KV 실업로드:
 * 1) 에셋(raw/br/gz) + `.meta` 키 선행 업로드 (`--metadata` 병행)
 * 2) KV 재읽기(`wrangler kv key get --remote`)로 SHA-256 해시(압축본은 해제 후 대조) 및 `.meta` 무결성 재검증
 * 3) 전량 검증 통과 후 `latest.json` 원자적 전환
 */
function uploadToKvViaWrangler(namespaceId, objects, { wranglerBin }) {
  if (!namespaceId || namespaceId === PLACEHOLDER_NAMESPACE_ID || !KV_NAMESPACE_ID_RE.test(namespaceId)) {
    throw new Error(`유효한 --namespace-id가 필요하다(실업로드 --backend kv): ${String(namespaceId ?? '')}`);
  }
  const { assetEntries, manifestEntries } = buildKvEntries(objects);
  const stageDir = mkdtempSync(path.join(tmpdir(), 'mong-ota-kv-stage-'));

  try {
    const putKvKey = (key, bodyBytes, tmpName, metadataObj) => {
      const tmpFile = path.join(stageDir, tmpName);
      writeFileSync(tmpFile, bodyBytes);
      const args = [
        'kv',
        'key',
        'put',
        '--namespace-id',
        namespaceId,
        '--remote',
        key,
        '--path',
        tmpFile,
      ];
      if (metadataObj) {
        args.push('--metadata', JSON.stringify(metadataObj));
      }
      execFileSync(wranglerBin, args, { stdio: 'inherit' });
    };

    const getKvKeyBytes = (key) =>
      execFileSync(wranglerBin, ['kv', 'key', 'get', '--namespace-id', namespaceId, '--remote', key], {
        stdio: ['ignore', 'pipe', 'pipe'],
        maxBuffer: KV_READ_MAX_BUFFER,
      });

    // 1) 에셋 본문 + `.meta` 키 선행 업로드
    assetEntries.forEach((entry, idx) => {
      putKvKey(entry.key, entry.body, `asset-${idx}.bin`, entry.metadata);
      putKvKey(entry.metaKey, entry.metaBody, `asset-${idx}.meta.json`, null);
    });

    // 2) 업로드된 에셋 + `.meta` KV 재읽기 SHA-256 / 메타데이터 재검증
    assetEntries.forEach((entry) => {
      const fetched = getKvKeyBytes(entry.key);
      let raw = fetched;
      if (entry.contentEncoding === 'br') raw = brotliDecompressSync(fetched);
      else if (entry.contentEncoding === 'gzip') raw = gunzipSync(fetched);
      const actualHash = sha256Base64Url(raw);
      if (actualHash !== entry.expectedHash) {
        throw new Error(`KV 업로드 후 해시 불일치(${entry.key}): expected=${entry.expectedHash} actual=${actualHash}`);
      }

      const fetchedMetaRaw = getKvKeyBytes(entry.metaKey).toString('utf8');
      let fetchedMeta;
      try {
        fetchedMeta = JSON.parse(fetchedMetaRaw);
      } catch {
        throw new Error(`KV 업로드 후 .meta JSON 파싱 실패(${entry.metaKey})`);
      }
      if (fetchedMeta?.size !== entry.metadata.size || fetchedMeta?.etag !== entry.metadata.etag) {
        throw new Error(`KV 업로드 후 .meta 무결성 불일치(${entry.metaKey})`);
      }
    });

    // 3) 모든 에셋 해시·메타 일치 확인 후 latest.json 원자 전환
    manifestEntries.forEach((entry, idx) => {
      putKvKey(entry.key, entry.body, `manifest-${idx}.json`, entry.metadata);
    });
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }
}

/**
 * [L1] R2 실업로드 + 에셋 재읽기 SHA-256 검증(압축판은 해제 후 대조) 완료 뒤 latest.json 원자적 전환
 */
function uploadToR2ViaWrangler(bucket, objects, { wranglerBin }) {
  if (!R2_BUCKET_NAME_RE.test(bucket)) {
    throw new Error(`유효하지 않은 R2 버킷 이름: ${bucket}`);
  }
  const stageDir = mkdtempSync(path.join(tmpdir(), 'mong-ota-r2-stage-'));
  try {
    const assetObjects = objects.filter((o) => o.expectedHash !== null);
    const manifestObjects = objects.filter((o) => o.expectedHash === null);

    const putOne = (obj, idx) => {
      const tmpFile = path.join(stageDir, `put-${idx}.bin`);
      writeFileSync(tmpFile, obj.body);
      const args = [
        'r2',
        'object',
        'put',
        `${bucket}/${obj.key}`,
        '--file',
        tmpFile,
        '--content-type',
        obj.contentType,
        '--cache-control',
        obj.cacheControl,
        '--remote',
      ];
      if (obj.contentEncoding) {
        args.push('--content-encoding', obj.contentEncoding);
      }
      execFileSync(wranglerBin, args, { stdio: 'inherit' });
    };

    // 1) 에셋 먼저 업로드
    assetObjects.forEach((obj, idx) => putOne(obj, idx));

    // 2) 업로드된 에셋을 R2에서 다시 읽어 SHA-256 해시 검증(압축판은 1회 해제)
    assetObjects.forEach((obj, idx) => {
      const verifyFile = path.join(stageDir, `verify-${idx}.bin`);
      execFileSync(wranglerBin, ['r2', 'object', 'get', `${bucket}/${obj.key}`, '--file', verifyFile, '--remote'], {
        stdio: 'pipe',
      });
      const fetched = readFileSync(verifyFile);
      let raw = fetched;
      if (obj.contentEncoding === 'br') raw = brotliDecompressSync(fetched);
      else if (obj.contentEncoding === 'gzip') raw = gunzipSync(fetched);
      const actualHash = sha256Base64Url(raw);
      if (actualHash !== obj.expectedHash) {
        throw new Error(`R2 업로드 후 해시 불일치(${obj.key}): expected=${obj.expectedHash} actual=${actualHash}`);
      }
    });

    // 3) 모든 에셋 해시 일치 확인 후 latest.json 원자 전환
    manifestObjects.forEach((obj, idx) => putOne(obj, assetObjects.length + idx));
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }
}

async function runCli(argv) {
  const opts = parseCliArgs(argv);
  if (opts.help) {
    process.stdout.write(
      '사용법:\n' +
        '  업데이트(KV 기본): node scripts/ota-publish-r2.mjs [--backend kv|r2] [--namespace-id <kv-id> | --bucket mongmang-ota] [--wrangler-bin <path>] --dist <dir> --platform <android|ios> --channel <preview|production> --runtime-version <rv> --asset-base-url <https://...> --expo-config <expo-public.json> --seq <n> (--key <outside-repo.pem> | env MONG_OTA_PRIVATE_KEY_PEM) [--cert <public.pem>] [--dry-run] [--json]\n' +
        '  롤백(KV/R2):       node scripts/ota-publish-r2.mjs [--backend kv|r2] [--namespace-id <kv-id> | --bucket mongmang-ota] [--wrangler-bin <path>] --rollback-to-embedded --platform <android|ios> --channel <preview|production> --runtime-version <rv> --seq <n> (--key <outside-repo.pem> | env MONG_OTA_PRIVATE_KEY_PEM) [--reason <text>] [--cert <public.pem>] [--dry-run] [--json]\n',
    );
    return;
  }

  const backend = String(opts.backend ?? 'kv').trim().toLowerCase();
  if (backend !== 'kv' && backend !== 'r2') {
    throw new Error(`지원하지 않는 백엔드: ${backend} (kv|r2만 허용)`);
  }

  const platform = opts.platform;
  const channel = opts.channel;
  const runtimeVersion = opts['runtime-version'];
  const seq = Number(opts.seq);
  const wranglerBin = resolveWranglerBin(opts);
  const namespaceId = opts['namespace-id'] ?? process.env.MONG_OTA_KV_NAMESPACE_ID ?? null;

  if (!opts.dryRun && !opts.seqExplicit) {
    throw new Error('실업로드 시 --seq <양의 정수>를 명시해야 한다(기본값 1 덮어쓰기 사고 방지)');
  }
  if (!platform || !channel || !runtimeVersion) {
    throw new Error('필수 옵션 누락: --platform, --channel, --runtime-version');
  }

  let privateKeyPem;
  if (opts.key) {
    assertPrivateKeyOutsideRepo(opts.key, DEFAULT_REPO_ROOT);
    privateKeyPem = readFileSync(opts.key, 'utf8');
  } else if (process.env.MONG_OTA_PRIVATE_KEY_PEM) {
    privateKeyPem = process.env.MONG_OTA_PRIVATE_KEY_PEM;
  } else {
    throw new Error('개인키가 필요하다: --key <저장소 외부 경로> 또는 MONG_OTA_PRIVATE_KEY_PEM 환경변수');
  }

  let certificatePem;
  if (opts.cert) {
    certificatePem = readFileSync(opts.cert, 'utf8');
  } else if (process.env.MONG_OTA_PUBLIC_CERT_PEM) {
    certificatePem = process.env.MONG_OTA_PUBLIC_CERT_PEM;
  } else {
    const defaultCert = path.join(DEFAULT_REPO_ROOT, 'apps/mobile/certs', `ota-${channel}.pem`);
    if (!existsSync(defaultCert)) {
      throw new Error(`공개 인증서 없음: ${defaultCert}`);
    }
    certificatePem = readFileSync(defaultCert, 'utf8');
  }

  let bundle;
  if (opts.rollback) {
    bundle = createR2RollbackBundle({
      platform,
      channel,
      runtimeVersion,
      seq,
      privateKeyPem,
      certificatePem,
      reason: opts.reason ?? '',
    });
  } else {
    const distDir = opts.dist;
    const assetBaseUrl = opts['asset-base-url'];
    if (!distDir || !assetBaseUrl) {
      throw new Error('필수 옵션 누락: --dist, --asset-base-url');
    }
    // [M3] extra.expoClient(SESSION_BACKUP_EXCLUDED 등) 유실 방지를 위해 --expo-config 기본 필수
    let expoClient;
    if (opts['expo-config']) {
      const parsedCfg = JSON.parse(readFileSync(opts['expo-config'], 'utf8'));
      if (!parsedCfg || typeof parsedCfg !== 'object' || Array.isArray(parsedCfg)) {
        throw new Error('--expo-config JSON은 객체여야 한다');
      }
      expoClient = parsedCfg;
    } else if (!opts.allowEmptyExpoConfig) {
      throw new Error(
        '--expo-config <expo-public.json>가 필요하다(OTA 적용 후 Constants.expoConfig.extra.mongSessionBackupExcluded 유실 방지). 테스트에서만 --allow-empty-expo-config 허용',
      );
    }

    bundle = await createR2ReleaseBundle({
      distDir,
      platform,
      channel,
      runtimeVersion,
      seq,
      assetBaseUrl,
      privateKeyPem,
      certificatePem,
      expoClient,
    });
  }

  // KV 백엔드 선택 시 --dry-run에서도 25MiB/값 상한 및 메타데이터 구성을 선검증한다
  const kvPlan = backend === 'kv' ? buildKvEntries(bundle.objects) : null;

  if (opts['out-dir']) {
    const outPath = path.resolve(opts['out-dir']);
    mkdirSync(outPath, { recursive: true });
    writeFileSync(path.join(outPath, 'latest.json'), JSON.stringify(bundle.releaseRecord, null, 2));
  }

  if (!opts.dryRun) {
    if (backend === 'kv') {
      uploadToKvViaWrangler(namespaceId, bundle.objects, { wranglerBin });
    } else {
      uploadToR2ViaWrangler(opts.bucket, bundle.objects, { wranglerBin });
    }
  }

  const output = {
    ...bundle.summary,
    backend,
    dryRun: opts.dryRun,
    ...(backend === 'kv'
      ? { kvKeyCount: kvPlan.totalKvKeyCount, namespaceId }
      : { bucket: opts.bucket }),
  };
  if (opts.json) {
    process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
  } else {
    process.stdout.write(
      `[ota-publish] ${opts.dryRun ? 'DRY-RUN' : 'PUBLISHED'} [${backend}] ${output.kind} ${output.manifestKey} (id=${output.id}, seq=${output.seq}, assets=${output.assetCount}, keys=${backend === 'kv' ? output.kvKeyCount : output.r2ObjectCount})\n`,
    );
  }
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runCli(process.argv.slice(2)).catch((err) => {
    process.stderr.write(`ota-publish-r2: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  });
}
