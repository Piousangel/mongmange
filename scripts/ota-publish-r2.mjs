#!/usr/bin/env node
// 몽망이 키우기 자체 호스팅 Cloudflare R2 OTA 퍼블리셔 CLI (v5.0 Phase 1.5)
// - `expo export` 산출물 → Expo Updates v1 매니페스트 생성 → gitignored 로컬 RSA 개인키로 RSA-SHA256 서명
// - `--dry-run` 모드: 실제 R2 업로드 0건, 로컬 서명·검증·매니페스트 빌드 라운드트립 검증
// - 개인키 격리: 저장소 내부 경로(심볼릭 링크 포함) 거부, stdout/stderr/리포트에 개인키 출력 0건
import { execFileSync } from 'node:child_process';
import { createHash, createSign, createVerify, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants as zlibConstants, gzipSync } from 'node:zlib';
import {
  ASSET_CACHE_CONTROL,
  CHANNEL_RE,
  PLATFORMS,
  RUNTIME_VERSION_RE,
  SIGNING_ALG,
  signatureHeader,
} from '../infra/ota-worker/src/protocol.mjs';

const DEFAULT_REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED_HOSTS_RE = /(?:^|\.)mongmang\.ink$|^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.workers\.dev$/;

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
  expoClient,
}) {
  if (!CHANNEL_RE.test(channel)) throw new Error(`유효하지 않은 채널: ${channel}`);
  if (!RUNTIME_VERSION_RE.test(runtimeVersion)) throw new Error(`유효하지 않은 runtimeVersion: ${runtimeVersion}`);
  if (!Number.isInteger(seq) || seq < 1) throw new Error(`seq는 1 이상의 정수여야 한다: ${seq}`);

  const parsedUrl = new URL(assetBaseUrl);
  if (parsedUrl.protocol !== 'https:' || !ALLOWED_HOSTS_RE.test(parsedUrl.hostname)) {
    throw new Error(`assetBaseUrl은 https://*.mongmang.ink 또는 https://*.workers.dev만 허용: ${assetBaseUrl}`);
  }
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

/** R2 업로드 대상 에셋 + 서명된 latest.json 번들을 메모리에서 생성 (디스크 키 잔존 0건) */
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
      body: file.body,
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
      objects.push({
        key: `assets/${file.hash}.br`,
        body: new Uint8Array(br),
        contentType: file.contentType,
        cacheControl: ASSET_CACHE_CONTROL,
        contentEncoding: 'br',
      });
    }

    const gz = gzipSync(file.body, { level: 9 });
    if (worthCompressing(file.body, gz)) {
      objects.push({
        key: `assets/${file.hash}.gz`,
        body: new Uint8Array(gz),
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
    body: recordBytes,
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

function parseCliArgs(argv) {
  const opts = { dryRun: false, json: false, bucket: 'mongmang-ota', seq: 1 };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const val = argv[++i];
      if (val === undefined) throw new Error(`옵션 값 누락: ${arg}`);
      opts[key] = val;
    } else {
      throw new Error(`알 수 없는 인자: ${arg}`);
    }
  }
  return opts;
}

function uploadToR2ViaWrangler(bucket, objects) {
  const stageDir = mkdtempSync(path.join(tmpdir(), 'mong-ota-r2-stage-'));
  try {
    for (let i = 0; i < objects.length; i++) {
      const obj = objects[i];
      const tmpFile = path.join(stageDir, `obj-${i}.bin`);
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
      execFileSync('wrangler', args, { stdio: 'inherit' });
    }
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }
}

async function runCli(argv) {
  const opts = parseCliArgs(argv);
  if (opts.help) {
    process.stdout.write(
      '사용법: node scripts/ota-publish-r2.mjs --dist <dir> --platform <android|ios> --channel <preview|production> --runtime-version <rv> --asset-base-url <https://...> (--key <outside-repo.pem> | env MONG_OTA_PRIVATE_KEY_PEM) [--cert <public.pem>] [--bucket mongmang-ota] [--seq 1] [--dry-run] [--json]\n',
    );
    return;
  }

  const distDir = opts.dist;
  const platform = opts.platform;
  const channel = opts.channel;
  const runtimeVersion = opts['runtime-version'];
  const assetBaseUrl = opts['asset-base-url'];
  const seq = Number(opts.seq);

  if (!distDir || !platform || !channel || !runtimeVersion || !assetBaseUrl) {
    throw new Error('필수 옵션 누락: --dist, --platform, --channel, --runtime-version, --asset-base-url');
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

  const expoClient = opts['expo-config'] ? JSON.parse(readFileSync(opts['expo-config'], 'utf8')) : undefined;

  const bundle = await createR2ReleaseBundle({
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

  if (opts['out-dir']) {
    const outPath = path.resolve(opts['out-dir']);
    mkdirSync(outPath, { recursive: true });
    writeFileSync(path.join(outPath, 'latest.json'), JSON.stringify(bundle.releaseRecord, null, 2));
  }

  if (!opts.dryRun) {
    uploadToR2ViaWrangler(opts.bucket, bundle.objects);
  }

  const output = { ...bundle.summary, dryRun: opts.dryRun, bucket: opts.bucket };
  if (opts.json) {
    process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
  } else {
    process.stdout.write(
      `[ota-publish-r2] ${opts.dryRun ? 'DRY-RUN' : 'PUBLISHED'} ${output.manifestKey} (id=${output.id}, seq=${output.seq}, assets=${output.assetCount}, objects=${output.r2ObjectCount})\n`,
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
