// 몽망이 키우기 v5.0 Phase 1.5 — 자체 호스팅 Cloudflare Workers + R2 원격 OTA TDD 테스트
// - 클라이언트 fail-closed 가드(withSelfHostedUpdates: ready:true 시 URL/공개키/채널 필수, preview ON_LOAD, PRIVACY_HEADERS, 임베디드 폴백)
// - Cloudflare Worker Expo Updates v1 프로토콜(android/ios 분기, runtimeVersion 매칭/불일치, RSA-SHA256 서명 PASS & 변조 FAIL, R2 불변 에셋, 비로깅)
// - 퍼블리셔 CLI(--dry-run) 메모리 임시 RSA 키 라운드트립(디스크 잔존 개인키 0건, 저장소 내부 키 거부)
import { execFileSync } from 'node:child_process';
import { createHash, createSign, createVerify, generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseSfvDictionary, signatureHeader } from '../../../infra/ota-worker/src/protocol.mjs';
import worker from '../../../infra/ota-worker/src/worker.mjs';
import { assertPrivateKeyOutsideRepo, createR2ReleaseBundle } from '../../../scripts/ota-publish-r2.mjs';
import { generateEphemeralCodeSigningCert } from './helpers/ephemeralX509';

const req = createRequire(import.meta.url);
const mobileRoot = resolve(__dirname, '..');
const repoRoot = resolve(__dirname, '../../..');
const appJson = (JSON.parse(readFileSync(join(mobileRoot, 'app.json'), 'utf8')) as { expo: Record<string, unknown> }).expo;
const withSelfHostedUpdates = req('../plugins/withSelfHostedUpdates.js') as ((
  config: Record<string, unknown>,
  props?: Record<string, unknown>,
) => Record<string, any>) & { PRIVACY_HEADERS: Record<string, string> };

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

/** 런타임 메모리 전용 임시 RSA-2048 키쌍 (디스크 저장 0건) */
function makeEphemeralRsaPair() {
  return generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
}

/** 테스트용 가짜 expo export 산출물 디렉터리 */
function makeFakeExpoExport(): string {
  const dir = makeTempDir('mong-ota-export-');
  mkdirSync(join(dir, '_expo/static/js/android'), { recursive: true });
  mkdirSync(join(dir, '_expo/static/js/ios'), { recursive: true });
  mkdirSync(join(dir, 'assets'), { recursive: true });

  const androidBundle = Buffer.from('// hermes android bundle payload ' + 'A'.repeat(2048), 'utf8');
  const iosBundle = Buffer.from('// hermes ios bundle payload ' + 'I'.repeat(2048), 'utf8');
  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...Array.from({ length: 64 }, (_, i) => i)]);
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

/** 메모리 R2 버킷 모의 객체 (Cloudflare R2Bucket 인터페이스 호환) */
function createMockR2Bucket() {
  const store = new Map<
    string,
    {
      body: Uint8Array;
      contentType: string;
      etag: string;
    }
  >();

  return {
    putObject(key: string, body: Uint8Array | string, contentType = 'application/octet-stream') {
      const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : new Uint8Array(body);
      const etag = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
      store.set(key, { body: bytes, contentType, etag });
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
        async arrayBuffer() {
          const copy = new Uint8Array(item.body.byteLength);
          copy.set(item.body);
          return copy.buffer;
        },
      };
    },
    async head(key: string) {
      const item = store.get(key);
      if (!item) return null;
      return { key, size: item.body.byteLength, etag: item.etag, httpMetadata: { contentType: item.contentType } };
    },
    keys() {
      return [...store.keys()];
    },
  };
}

/** multipart/mixed 응답에서 첫 번째 파트의 헤더와 원문 바디 추출 */
function parseFirstMultipartPart(contentType: string, rawBody: string): { headers: Record<string, string>; body: string } {
  const m = /boundary=([^\s;]+)/i.exec(contentType);
  if (!m) throw new Error(`boundary 없음: ${contentType}`);
  const boundary = m[1];
  const segments = rawBody.split(`--${boundary}`);
  const part = segments[1]?.replace(/^\r\n/, '').replace(/\r\n$/, '');
  if (!part) throw new Error('multipart 파트 없음');
  const sepIdx = part.indexOf('\r\n\r\n');
  if (sepIdx < 0) throw new Error('multipart 헤더 구분자 없음');
  const headerBlock = part.slice(0, sepIdx);
  const body = part.slice(sepIdx + 4);
  const headers: Record<string, string> = {};
  for (const line of headerBlock.split('\r\n')) {
    const colon = line.indexOf(':');
    if (colon > 0) headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
  }
  return { headers, body };
}

describe('Phase 1.5 클라이언트 OTA fail-closed 가드(withSelfHostedUpdates)', () => {
  function makeCertProject(...channels: string[]) {
    const dir = makeTempDir('mong-ota-cert-');
    mkdirSync(join(dir, 'certs'), { recursive: true });
    for (const ch of channels) {
      const { certificatePem } = generateEphemeralCodeSigningCert({ commonName: `mongmangE OTA ${ch}` });
      writeFileSync(join(dir, 'certs', `ota-${ch}.pem`), certificatePem);
    }
    return dir;
  }

  it('ready: true + MONG_OTA_CHANNEL=preview + 유효 인증서: updates.enabled=true, checkAutomatically="ON_LOAD", fallbackToCacheTimeout=0, PRIVACY_HEADERS 보존', () => {
    const dir = makeCertProject('preview');
    const out = withSelfHostedUpdates(appJson, {
      ready: true,
      env: { MONG_OTA_CHANNEL: 'preview' },
      projectRoot: dir,
    });
    expect(out.updates.enabled).toBe(true);
    expect(out.updates.checkAutomatically).toBe('ON_LOAD');
    expect(out.updates.fallbackToCacheTimeout).toBe(0);
    expect(out.updates.codeSigningCertificate).toBe('./certs/ota-preview.pem');
    expect(out.updates.codeSigningMetadata).toEqual({ keyid: 'preview', alg: 'rsa-v1_5-sha256' });
    expect(out.updates.requestHeaders).toMatchObject({
      ...withSelfHostedUpdates.PRIVACY_HEADERS,
      'expo-channel-name': 'preview',
    });
  });

  it('ready: true + preview 채널은 *.workers.dev HTTPS URL 오버라이드(MONG_OTA_URL) 허용, production은 mongmang.ink만 허용', () => {
    const dir = makeCertProject('preview', 'production');
    const previewOut = withSelfHostedUpdates(appJson, {
      ready: true,
      env: {
        MONG_OTA_CHANNEL: 'preview',
        MONG_OTA_URL: 'https://mongmang-ota-worker.example-acct.workers.dev/api/manifest',
      },
      projectRoot: dir,
    });
    expect(previewOut.updates.url).toBe('https://mongmang-ota-worker.example-acct.workers.dev/api/manifest');
    expect(previewOut.updates.enabled).toBe(true);
    expect(previewOut.updates.checkAutomatically).toBe('ON_LOAD');

    expect(() =>
      withSelfHostedUpdates(appJson, {
        ready: true,
        env: {
          MONG_OTA_CHANNEL: 'production',
          MONG_OTA_URL: 'https://mongmang-ota-worker.example-acct.workers.dev/api/manifest',
        },
        projectRoot: dir,
      }),
    ).toThrow(/updates\.url/);
  });

  it('fail-closed: ready: true인데 URL·채널·공개키 인증서 중 하나라도 누락되면 EAS 없이도 즉시 빌드 에러로 차단', () => {
    const dirWithPreview = makeCertProject('preview');
    const emptyDir = makeCertProject();

    // 1) URL 누락
    expect(() =>
      withSelfHostedUpdates(
        { ...appJson, updates: { ...(appJson.updates as Record<string, unknown>), url: '' } },
        { ready: true, env: { MONG_OTA_CHANNEL: 'preview' }, projectRoot: dirWithPreview },
      ),
    ).toThrow(/updates\.url/);

    // 2) 채널 누락
    expect(() =>
      withSelfHostedUpdates(appJson, { ready: true, env: {}, projectRoot: dirWithPreview }),
    ).toThrow(/MONG_OTA_CHANNEL/);

    // 3) 공개키 인증서 누락
    expect(() =>
      withSelfHostedUpdates(appJson, { ready: true, env: { MONG_OTA_CHANNEL: 'preview' }, projectRoot: emptyDir }),
    ).toThrow(/ota-preview\.pem/);
  });

  it('보안 가드: 인증서 경로에 개인키(PRIVATE KEY)가 실수로 들어가거나 PEM 헤더가 손상되면 즉시 차단', () => {
    const dir = makeTempDir('mong-ota-badcert-');
    mkdirSync(join(dir, 'certs'), { recursive: true });
    const { privateKey } = makeEphemeralRsaPair();
    writeFileSync(join(dir, 'certs', 'ota-preview.pem'), privateKey);

    expect(() =>
      withSelfHostedUpdates(appJson, { ready: true, env: { MONG_OTA_CHANNEL: 'preview' }, projectRoot: dir }),
    ).toThrow(/개인키|PRIVATE KEY/);

    writeFileSync(join(dir, 'certs', 'ota-preview.pem'), 'not-a-pem-file');
    expect(() =>
      withSelfHostedUpdates(appJson, { ready: true, env: { MONG_OTA_CHANNEL: 'preview' }, projectRoot: dir }),
    ).toThrow(/PEM|인증서/);
  });

  it('임베디드 번들 안전 폴백 가드: disableAntiBrickingMeasures=true는 무조건 차단', () => {
    const dir = makeCertProject('preview');
    expect(() =>
      withSelfHostedUpdates(
        { ...appJson, updates: { ...(appJson.updates as Record<string, unknown>), disableAntiBrickingMeasures: true } },
        { ready: true, env: { MONG_OTA_CHANNEL: 'preview' }, projectRoot: dir },
      ),
    ).toThrow(/disableAntiBrickingMeasures/);
  });
});

describe('Phase 1.5 Cloudflare Worker Expo Updates v1 + R2 서빙 + 개인정보 0-로깅', () => {
  const rvAndroid = 'a'.repeat(40);
  const rvIos = 'b'.repeat(40);

  async function seedSignedReleases() {
    const exportDir = makeFakeExpoExport();
    const { privateKey, publicKey } = makeEphemeralRsaPair();
    const bucket = createMockR2Bucket();

    const androidBundle = await createR2ReleaseBundle({
      distDir: exportDir,
      platform: 'android',
      channel: 'preview',
      runtimeVersion: rvAndroid,
      seq: 1,
      assetBaseUrl: 'https://mongmang-ota-worker.example.workers.dev/assets',
      privateKeyPem: privateKey,
      certificatePem: publicKey,
      now: new Date('2027-01-02T08:00:00.000Z'),
    });
    const iosBundle = await createR2ReleaseBundle({
      distDir: exportDir,
      platform: 'ios',
      channel: 'preview',
      runtimeVersion: rvIos,
      seq: 1,
      assetBaseUrl: 'https://mongmang-ota-worker.example.workers.dev/assets',
      privateKeyPem: privateKey,
      certificatePem: publicKey,
      now: new Date('2027-01-02T08:00:00.000Z'),
    });

    for (const obj of [...androidBundle.objects, ...iosBundle.objects]) {
      bucket.putObject(obj.key, obj.body, obj.contentType);
    }

    return { bucket, androidBundle, iosBundle, publicKey, privateKey };
  }

  it('GET /health: R2 바인딩 상태 반환 + 시크릿 노출 0건', async () => {
    const bucket = createMockR2Bucket();
    const res = await worker.fetch(new Request('https://ota.mongmang.ink/health'), { OTA_BUCKET: bucket });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const json = (await res.json()) as Record<string, unknown>;
    expect(json).toMatchObject({ ok: true, protocolVersion: 1, r2Bound: true });
  });

  it('android / ios 분기 + RSA-SHA256 expo-signature 검증 PASS + 변조 시 FAIL', async () => {
    const { bucket, androidBundle, iosBundle, publicKey } = await seedSignedReleases();
    const env = { OTA_BUCKET: bucket, ALLOWED_CHANNELS: 'preview,production' };

    // Android 요청
    const reqAndroid = new Request('https://mongmang-ota-worker.example.workers.dev/api/manifest', {
      headers: {
        'expo-protocol-version': '1',
        'expo-platform': 'android',
        'expo-runtime-version': rvAndroid,
        'expo-channel-name': 'preview',
        'expo-expect-signature': 'sig, keyid="preview", alg="rsa-v1_5-sha256"',
        accept: 'multipart/mixed, application/expo+json, application/json',
        'eas-client-id': '00000000-0000-0000-0000-000000000000',
      },
    });
    const resAndroid = await worker.fetch(reqAndroid, env);
    expect(resAndroid.status).toBe(200);
    expect(resAndroid.headers.get('expo-protocol-version')).toBe('1');
    expect(resAndroid.headers.get('expo-sfv-version')).toBe('0');
    expect(resAndroid.headers.get('cache-control')).toBe('private, max-age=0');
    expect(resAndroid.headers.get('expo-server-defined-headers')).toBeNull();

    const partA = parseFirstMultipartPart(resAndroid.headers.get('content-type')!, await resAndroid.text());
    expect(partA.headers['content-disposition']).toContain('name="manifest"');
    const sigFieldsA = parseSfvDictionary(partA.headers['expo-signature']!);
    expect(sigFieldsA.keyid).toBe('preview');
    expect(sigFieldsA.alg).toBe('rsa-v1_5-sha256');
    const sigA = String(sigFieldsA.sig);

    const verifierOk = createVerify('RSA-SHA256').update(partA.body, 'utf8');
    expect(verifierOk.verify(publicKey, sigA, 'base64')).toBe(true);

    // 변조된 본문은 서명 검증 FAIL
    const tamperedBody = partA.body.replace(androidBundle.summary.id, '00000000-0000-4000-8000-000000000000');
    const verifierTampered = createVerify('RSA-SHA256').update(tamperedBody, 'utf8');
    expect(verifierTampered.verify(publicKey, sigA, 'base64')).toBe(false);

    // iOS 요청 (/api/v1/ota/manifest 호환 경로 검증 포함)
    const reqIos = new Request('https://ota.mongmang.ink/api/v1/ota/manifest', {
      headers: {
        'expo-protocol-version': '1',
        'expo-platform': 'ios',
        'expo-runtime-version': rvIos,
        'expo-channel-name': 'preview',
        'expo-expect-signature': 'sig, keyid="preview", alg="rsa-v1_5-sha256"',
        accept: 'application/expo+json',
      },
    });
    const resIos = await worker.fetch(reqIos, env);
    expect(resIos.status).toBe(200);
    expect(resIos.headers.get('content-type')).toContain('application/expo+json');
    const sigFieldsI = parseSfvDictionary(resIos.headers.get('expo-signature')!);
    const iosBody = await resIos.text();
    expect(JSON.parse(iosBody).id).toBe(iosBundle.summary.id);
    expect(createVerify('RSA-SHA256').update(iosBody, 'utf8').verify(publicKey, String(sigFieldsI.sig), 'base64')).toBe(true);
  });

  it('runtimeVersion 불일치 · 이미 최신(currentUpdateId 일치) · keyid 불일치 시 204 No Content', async () => {
    const { bucket, androidBundle } = await seedSignedReleases();
    const env = { OTA_BUCKET: bucket, ALLOWED_CHANNELS: 'preview,production' };

    // 1) runtimeVersion 불일치 (Android 바이너리에 iOS runtimeVersion 또는 구버전)
    const resMismatch = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': 'c'.repeat(40),
          'expo-channel-name': 'preview',
        },
      }),
      env,
    );
    expect(resMismatch.status).toBe(204);

    // 2) 이미 최신 업데이트 실행 중
    const resLatest = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': rvAndroid,
          'expo-channel-name': 'preview',
          'expo-current-update-id': androidBundle.summary.id,
        },
      }),
      env,
    );
    expect(resLatest.status).toBe(204);

    // 3) production 클라이언트가 preview keyid 기대와 다른 경우 fail-closed 204
    const resWrongKey = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': rvAndroid,
          'expo-channel-name': 'preview',
          'expo-expect-signature': 'sig, keyid="production", alg="rsa-v1_5-sha256"',
        },
      }),
      env,
    );
    expect(resWrongKey.status).toBe(204);
  });

  it('잘못된 프로토콜/플랫폼/채널 헤더 거부 (406/400) + R2 불변 에셋 캐시 헤더 검증', async () => {
    const { bucket, androidBundle } = await seedSignedReleases();
    const env = { OTA_BUCKET: bucket, ALLOWED_CHANNELS: 'preview,production' };

    const badProto = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: { 'expo-protocol-version': '0', 'expo-platform': 'android', 'expo-runtime-version': rvAndroid },
      }),
      env,
    );
    expect(badProto.status).toBe(406);

    const badPlatform = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: { 'expo-protocol-version': '1', 'expo-platform': 'windows', 'expo-runtime-version': rvAndroid },
      }),
      env,
    );
    expect(badPlatform.status).toBe(400);

    const badChannel = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': rvAndroid,
          'expo-channel-name': '../production',
        },
      }),
      env,
    );
    expect(badChannel.status).toBe(400);

    // 불변 에셋 서빙 (Cache-Control: public, max-age=31536000, immutable)
    const launchHash = androidBundle.releaseRecord.assetHashes[0];
    const assetRes = await worker.fetch(
      new Request(`https://ota.mongmang.ink/assets/${launchHash}`),
      env,
    );
    expect(assetRes.status).toBe(200);
    expect(assetRes.headers.get('cache-control')).toBe('public, max-age=31536000, immutable, no-transform');
    expect(assetRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(assetRes.headers.get('vary')).toBe('accept-encoding');

    // 경로 순회 에셋 해시 거부
    const badAsset = await worker.fetch(new Request('https://ota.mongmang.ink/assets/..%2Fsecrets'), env);
    expect(badAsset.status).toBe(404);
  });

  it('개인정보 보호: 기기/설치 ID·IP·UA 헤더 로깅 및 저장 0건 (console 출력 0 + 응답 반사 0)', async () => {
    const { bucket } = await seedSignedReleases();
    const env = { OTA_BUCKET: bucket, ALLOWED_CHANNELS: 'preview,production' };

    const logSpies = [
      vi.spyOn(console, 'log').mockImplementation(() => {}),
      vi.spyOn(console, 'info').mockImplementation(() => {}),
      vi.spyOn(console, 'warn').mockImplementation(() => {}),
      vi.spyOn(console, 'error').mockImplementation(() => {}),
      vi.spyOn(console, 'debug').mockImplementation(() => {}),
    ];

    try {
      const secretMarker = 'DEVICE-TRACKING-CANARY-998877';
      const res = await worker.fetch(
        new Request('https://ota.mongmang.ink/api/manifest', {
          headers: {
            'expo-protocol-version': '1',
            'expo-platform': 'android',
            'expo-runtime-version': rvAndroid,
            'expo-channel-name': 'preview',
            'eas-client-id': secretMarker,
            'cf-connecting-ip': '203.0.113.42',
            'x-forwarded-for': '198.51.100.77',
            'user-agent': `CanaryUA/${secretMarker}`,
            'expo-fatal-error': `Crash/${secretMarker}`,
          },
        }),
        env,
      );
      expect(res.status).toBe(200);
      const bodyText = await res.text();
      expect(bodyText).not.toContain(secretMarker);
      expect(bodyText).not.toContain('203.0.113.42');
      for (const spy of logSpies) expect(spy).not.toHaveBeenCalled();
    } finally {
      for (const spy of logSpies) spy.mockRestore();
    }
  });
});

describe('Phase 1.5 퍼블리셔 CLI(--dry-run) 라운드트립 & 키 격리 검증', () => {
  it('메모리 임시 RSA 키로 매니페스트 생성·RSA-SHA256 서명·검증 라운드트립 (디스크 잔존 키 0건)', async () => {
    const exportDir = makeFakeExpoExport();
    const { privateKey, publicKey } = makeEphemeralRsaPair();
    const rv = 'd'.repeat(40);

    const bundle = await createR2ReleaseBundle({
      distDir: exportDir,
      platform: 'android',
      channel: 'preview',
      runtimeVersion: rv,
      seq: 3,
      assetBaseUrl: 'https://mongmang-ota-worker.example.workers.dev/assets',
      privateKeyPem: privateKey,
      certificatePem: publicKey,
      now: new Date('2027-01-02T09:00:00.000Z'),
    });

    expect(bundle.manifestKey).toBe(`channels/preview/android/${rv}/latest.json`);
    expect(bundle.releaseRecord.alg).toBe('rsa-v1_5-sha256');
    expect(bundle.releaseRecord.keyId).toBe('preview');
    expect(bundle.releaseRecord.expoSignatureHeader).toBe(
      signatureHeader(bundle.releaseRecord.signature, 'preview', 'rsa-v1_5-sha256'),
    );

    const ok = createVerify('RSA-SHA256')
      .update(bundle.releaseRecord.body, 'utf8')
      .verify(publicKey, bundle.releaseRecord.signature, 'base64');
    expect(ok).toBe(true);

    // exportDir 및 저장소 내에 어떤 개인키 파일도 생성되지 않음
    const exportEntries = readdirSync(exportDir);
    expect(exportEntries.filter((f) => f.endsWith('.pem'))).toEqual([]);
    expect(existsSync(join(repoRoot, 'secrets'))).toBe(false);
  });

  it('저장소 내부 경로 개인키는 assertPrivateKeyOutsideRepo가 즉시 거부 + .gitignore 패턴 보호 확인', () => {
    expect(() => assertPrivateKeyOutsideRepo(join(repoRoot, 'secrets/preview.ota-key.pem'), repoRoot)).toThrow(/저장소/);
    expect(() => assertPrivateKeyOutsideRepo(join(repoRoot, 'apps/mobile/certs/private-key.pem'), repoRoot)).toThrow(/저장소/);

    const rootGitignore = readFileSync(join(repoRoot, '.gitignore'), 'utf8');
    expect(rootGitignore).toMatch(/^secrets\/$/m);
    expect(rootGitignore).toMatch(/^\*\.ota-key\.pem$/m);
    expect(rootGitignore).toMatch(/^private-key\.pem$/m);
  });

  it('CLI --dry-run 실행(환경변수 메모리 키 전달): 실제 R2 업로드 0건, 개인키 미출력, 서명된 매니페스트 요약 출력', () => {
    const exportDir = makeFakeExpoExport();
    const { privateKey, publicKey } = makeEphemeralRsaPair();
    const rv = 'e'.repeat(40);

    const stdout = execFileSync(
      'node',
      [
        join(repoRoot, 'scripts/ota-publish-r2.mjs'),
        '--dist',
        exportDir,
        '--platform',
        'ios',
        '--channel',
        'preview',
        '--runtime-version',
        rv,
        '--asset-base-url',
        'https://mongmang-ota-worker.example.workers.dev/assets',
        '--allow-empty-expo-config',
        '--dry-run',
        '--json',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          MONG_OTA_PRIVATE_KEY_PEM: privateKey,
          MONG_OTA_PUBLIC_CERT_PEM: publicKey,
        },
      },
    );

    expect(stdout).not.toContain('BEGIN PRIVATE KEY');
    const summary = JSON.parse(stdout) as {
      dryRun: boolean;
      channel: string;
      platform: string;
      runtimeVersion: string;
      manifestKey: string;
      assetCount: number;
      expoSignatureHeader: string;
    };
    expect(summary.dryRun).toBe(true);
    expect(summary.channel).toBe('preview');
    expect(summary.platform).toBe('ios');
    expect(summary.runtimeVersion).toBe(rv);
    expect(summary.manifestKey).toBe(`channels/preview/ios/${rv}/latest.json`);
    expect(summary.assetCount).toBe(2);
    expect(summary.expoSignatureHeader).toContain('keyid="preview"');
    expect(summary.expoSignatureHeader).toContain('alg="rsa-v1_5-sha256"');
  });

  it('Worker 추가 보안·롤백·압축 협상·정적 설정 검증 (wrangler.toml 0-시크릿, 미서명/변조 바인딩 204 차단, br/gzip 협상, 롤백 지시)', async () => {
    const { privateKey, publicKey } = makeEphemeralRsaPair();
    const rv = 'f'.repeat(40);
    const exportDir = makeFakeExpoExport();
    const bundle = await createR2ReleaseBundle({
      distDir: exportDir,
      platform: 'android',
      channel: 'preview',
      runtimeVersion: rv,
      seq: 2,
      assetBaseUrl: 'https://mongmang-ota-worker.example.workers.dev/assets',
      privateKeyPem: privateKey,
      certificatePem: publicKey,
    });
    const bucket = createMockR2Bucket();
    for (const obj of bundle.objects) {
      bucket.putObject(obj.key, obj.body, obj.contentType);
    }
    const env = { OTA_BUCKET: bucket, ALLOWED_CHANNELS: 'preview,production', OTA_ALLOW_UNSIGNED: 'false' };

    // 1) Brotli 압축 에셋 협상 (번들은 반복 문자열이라 .br 변형이 생성됨)
    const launchHash = bundle.releaseRecord.assetHashes[0];
    const brRes = await worker.fetch(
      new Request(`https://ota.mongmang.ink/assets/${launchHash}`, { headers: { 'accept-encoding': 'gzip, deflate, br' } }),
      env,
    );
    expect(brRes.status).toBe(200);
    expect(brRes.headers.get('content-encoding')).toBe('br');
    expect(brRes.headers.get('cache-control')).toBe('public, max-age=31536000, immutable, no-transform');

    // 2) 미서명 레코드는 fail-closed 204 차단
    const unsignedBucket = createMockR2Bucket();
    unsignedBucket.putObject(
      bundle.manifestKey,
      JSON.stringify({ ...bundle.releaseRecord, signature: '' }),
      'application/json',
    );
    const unsignedRes = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': rv,
          'expo-channel-name': 'preview',
        },
      }),
      { ...env, OTA_BUCKET: unsignedBucket },
    );
    expect(unsignedRes.status).toBe(204);

    // 3) 바인딩 변조(seq 위조) 레코드는 fail-closed 204 차단
    const tamperedBindingBucket = createMockR2Bucket();
    tamperedBindingBucket.putObject(
      bundle.manifestKey,
      JSON.stringify({ ...bundle.releaseRecord, seq: 999 }),
      'application/json',
    );
    const tamperedRes = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': rv,
          'expo-channel-name': 'preview',
        },
      }),
      { ...env, OTA_BUCKET: tamperedBindingBucket },
    );
    expect(tamperedRes.status).toBe(204);

    // 4) 롤백 지시(rollBackToEmbedded): multipart 200, JSON-only 406, 이미 임베디드면 204
    const rollbackBody = JSON.stringify({
      type: 'rollBackToEmbedded',
      parameters: { commitTime: '2027-01-02T10:00:00.000Z' },
      extra: { seq: '3', channel: 'preview' },
    });
    const sigBase64 = createSign('RSA-SHA256').update(rollbackBody, 'utf8').sign(privateKey, 'base64');
    const rollbackBucket = createMockR2Bucket();
    rollbackBucket.putObject(
      bundle.manifestKey,
      JSON.stringify({
        schemaVersion: 1,
        kind: 'rollback',
        id: '11111111-1111-4111-8111-111111111111',
        channel: 'preview',
        platform: 'android',
        runtimeVersion: rv,
        seq: 3,
        createdAt: '2027-01-02T10:00:00.000Z',
        body: rollbackBody,
        signature: sigBase64,
        keyId: 'preview',
        alg: 'rsa-v1_5-sha256',
      }),
      'application/json',
    );

    const rbMultipart = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': rv,
          'expo-channel-name': 'preview',
          accept: 'multipart/mixed',
          'expo-current-update-id': '22222222-2222-4222-8222-222222222222',
          'expo-embedded-update-id': '33333333-3333-4333-8333-333333333333',
        },
      }),
      { ...env, OTA_BUCKET: rollbackBucket },
    );
    expect(rbMultipart.status).toBe(200);
    const rbPart = parseFirstMultipartPart(rbMultipart.headers.get('content-type')!, await rbMultipart.text());
    expect(rbPart.headers['content-disposition']).toContain('name="directive"');
    const rbSig = parseSfvDictionary(rbPart.headers['expo-signature']!);
    expect(createVerify('RSA-SHA256').update(rbPart.body, 'utf8').verify(publicKey, String(rbSig.sig), 'base64')).toBe(true);

    const rbAlreadyEmbedded = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': rv,
          'expo-channel-name': 'preview',
          'expo-current-update-id': '33333333-3333-4333-8333-333333333333',
          'expo-embedded-update-id': '33333333-3333-4333-8333-333333333333',
        },
      }),
      { ...env, OTA_BUCKET: rollbackBucket },
    );
    expect(rbAlreadyEmbedded.status).toBe(204);

    const rbJsonOnly = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'android',
          'expo-runtime-version': rv,
          'expo-channel-name': 'preview',
          accept: 'application/expo+json',
        },
      }),
      { ...env, OTA_BUCKET: rollbackBucket },
    );
    expect(rbJsonOnly.status).toBe(406);

    // 5) 정적 보안 감사: wrangler.toml 시크릿 0건, worker 소스 console.* 0건
    const wranglerToml = readFileSync(join(repoRoot, 'infra/ota-worker/wrangler.toml'), 'utf8');
    expect(wranglerToml).toContain('workers_dev = true');
    expect(wranglerToml).toContain('binding = "OTA_BUCKET"');
    expect(wranglerToml).toMatch(/\[observability\]\s*\nenabled = false/);
    expect(wranglerToml).toContain('# pattern = "ota.mongmang.ink/*"');
    expect(wranglerToml).not.toMatch(/PRIVATE KEY|CLOUDFLARE_API_TOKEN|account_id\s*=/i);

    const workerSrc = readFileSync(join(repoRoot, 'infra/ota-worker/src/worker.mjs'), 'utf8');
    const protocolSrc = readFileSync(join(repoRoot, 'infra/ota-worker/src/protocol.mjs'), 'utf8');
    expect(workerSrc).not.toMatch(/\bconsole\./);
    expect(protocolSrc).not.toMatch(/\bconsole\./);
  });
});

describe('Round 2 독립 리뷰(C1/C2/H1/H2/M1-M4/L1-L2) 적대적 회귀 가드', () => {
  it('[C1] 사전 압축(.br/.gz) R2 에셋 응답은 encodeBody: "manual" + no-transform을 강제해 이중 압축을 원천 방지하고 1회 해제로 원본 SHA-256과 일치한다', async () => {
    const exportDir = makeFakeExpoExport();
    const { privateKey, certificatePem } = generateEphemeralCodeSigningCert({ commonName: 'mongmangE OTA preview' });
    const rv = 'a1'.repeat(20);
    const bundle = await createR2ReleaseBundle({
      distDir: exportDir,
      platform: 'android',
      channel: 'preview',
      runtimeVersion: rv,
      seq: 1,
      assetBaseUrl: 'https://mongmang-ota-worker.example.workers.dev/assets',
      privateKeyPem: privateKey,
      certificatePem,
    });
    const bucket = createMockR2Bucket();
    for (const obj of bundle.objects) bucket.putObject(obj.key, obj.body, obj.contentType);
    const env = { OTA_BUCKET: bucket, ALLOWED_CHANNELS: 'preview,production' };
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
        new Request(`https://ota.mongmang.ink/assets/${launchHash}`, { headers: { 'accept-encoding': 'br' } }),
        env,
      );
      expect(brRes.status).toBe(200);
      expect(brRes.headers.get('content-encoding')).toBe('br');
      expect(brRes.headers.get('cache-control')).toBe('public, max-age=31536000, immutable, no-transform');
      expect(capturedInits.at(-1)?.encodeBody).toBe('manual');

      // 1회 brotli 해제 → 원본 SHA-256 base64url과 정확히 일치
      const compressedBytes = Buffer.from(await brRes.arrayBuffer());
      const rawOnce = brotliDecompressSync(compressedBytes);
      expect(createHash('sha256').update(rawOnce).digest('base64url')).toBe(launchHash);

      const gzRes = await worker.fetch(
        new Request(`https://ota.mongmang.ink/assets/${launchHash}`, { headers: { 'accept-encoding': 'gzip' } }),
        env,
      );
      expect(gzRes.status).toBe(200);
      expect(gzRes.headers.get('content-encoding')).toBe('gzip');
      expect(capturedInits.at(-1)?.encodeBody).toBe('manual');
      const rawGz = gunzipSync(Buffer.from(await gzRes.arrayBuffer()));
      expect(createHash('sha256').update(rawGz).digest('base64url')).toBe(launchHash);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('[C2] fingerprint.config.js는 ready:false·production·preview(ON_LOAD)·preview(MONG_OTA_URL) 4가지 조합 모두 동일한 expoConfig 해시를 산출한다', () => {
    const fpConfig = req('../fingerprint.config.js') as {
      fileHookTransform: (s: { type: string; id?: string }, c: string) => string;
    };
    const dir = makeTempDir('mong-ota-fp-');
    mkdirSync(join(dir, 'certs'), { recursive: true });
    for (const ch of ['preview', 'production']) {
      writeFileSync(join(dir, 'certs', `ota-${ch}.pem`), generateEphemeralCodeSigningCert({ commonName: `OTA ${ch}` }).certificatePem);
    }

    const variants = [
      withSelfHostedUpdates(appJson, { ready: false, env: {}, projectRoot: dir }),
      withSelfHostedUpdates(appJson, { ready: true, env: { MONG_OTA_CHANNEL: 'production' }, projectRoot: dir }),
      withSelfHostedUpdates(appJson, { ready: true, env: { MONG_OTA_CHANNEL: 'preview' }, projectRoot: dir }),
      withSelfHostedUpdates(appJson, {
        ready: true,
        env: {
          MONG_OTA_CHANNEL: 'preview',
          MONG_OTA_URL: 'https://mongmang-ota-worker.example-acct.workers.dev/api/manifest',
        },
        projectRoot: dir,
      }),
    ];
    const digests = variants.map((cfg) => {
      const transformed = fpConfig.fileHookTransform({ type: 'contents', id: 'expoConfig' }, JSON.stringify(cfg));
      return createHash('sha1').update(transformed).digest('hex');
    });
    expect(new Set(digests).size).toBe(1);
  });

  it('[H1] withSelfHostedUpdates X.509 검증 fail-closed: END CERTIFICATE 누락 잘린 PEM · 만료 인증서 · Code Signing EKU 없는 인증서를 무조건 차단한다', () => {
    const dir = makeTempDir('mong-ota-h1-');
    mkdirSync(join(dir, 'certs'), { recursive: true });

    // 1) END CERTIFICATE 누락된 잘린 PEM → 차단
    writeFileSync(join(dir, 'certs', 'ota-preview.pem'), '-----BEGIN CERTIFICATE-----\nTRUNCATED_GARBAGE\n');
    expect(() =>
      withSelfHostedUpdates(appJson, { ready: true, env: { MONG_OTA_CHANNEL: 'preview' }, projectRoot: dir }),
    ).toThrow(/인증서|X\.509|PEM/);

    // 2) 만료된 X.509 인증서 → 차단
    const expired = generateEphemeralCodeSigningCert({
      notBefore: new Date('2020-01-01T00:00:00Z'),
      notAfter: new Date('2021-01-01T00:00:00Z'),
      includeCodeSigningEku: true,
    });
    writeFileSync(join(dir, 'certs', 'ota-preview.pem'), expired.certificatePem);
    expect(() =>
      withSelfHostedUpdates(appJson, { ready: true, env: { MONG_OTA_CHANNEL: 'preview' }, projectRoot: dir }),
    ).toThrow(/만료/);

    // 3) Code Signing EKU(1.3.6.1.5.5.7.3.3)가 없는 일반 TLS 인증서 → 차단
    const tlsOnly = generateEphemeralCodeSigningCert({ includeCodeSigningEku: false });
    writeFileSync(join(dir, 'certs', 'ota-preview.pem'), tlsOnly.certificatePem);
    expect(() =>
      withSelfHostedUpdates(appJson, { ready: true, env: { MONG_OTA_CHANNEL: 'preview' }, projectRoot: dir }),
    ).toThrow(/Code Signing|EKU|1\.3\.6\.1\.5\.5\.7\.3\.3/);
  });

  it('[H2] Accept-Encoding 정합성: br 단독 또는 gzip;q=0 클라이언트에 .gz를 절대 서빙하지 않고, q 우선순위를 정확히 따른다', async () => {
    const rawBody = new TextEncoder().encode('hello-asset-payload');
    const hash = createHash('sha256').update(rawBody).digest('base64url');
    const bucket = createMockR2Bucket();
    bucket.putObject(`assets/${hash}`, rawBody, 'application/javascript');
    bucket.putObject(`assets/${hash}.gz`, new Uint8Array([0x1f, 0x8b, 0x08]), 'application/javascript');
    // 주의: .br 없음! .gz와 원본만 존재
    const env = { OTA_BUCKET: bucket };

    // 1) br 단독 요청 → .gz 금지, 원본 반환
    const brOnly = await worker.fetch(
      new Request(`https://ota.mongmang.ink/assets/${hash}`, { headers: { 'accept-encoding': 'br' } }),
      env,
    );
    expect(brOnly.status).toBe(200);
    expect(brOnly.headers.get('content-encoding')).toBeNull();

    // 2) br, gzip;q=0 요청 → .gz 금지, 원본 반환
    const brNoGzip = await worker.fetch(
      new Request(`https://ota.mongmang.ink/assets/${hash}`, { headers: { 'accept-encoding': 'br, gzip;q=0' } }),
      env,
    );
    expect(brNoGzip.status).toBe(200);
    expect(brNoGzip.headers.get('content-encoding')).toBeNull();

    // 3) .br도 추가 후 gzip;q=1.0, br;q=0.5 → q 높은 gzip 선택
    bucket.putObject(`assets/${hash}.br`, new Uint8Array([0x01, 0x02]), 'application/javascript');
    const preferGzip = await worker.fetch(
      new Request(`https://ota.mongmang.ink/assets/${hash}`, { headers: { 'accept-encoding': 'gzip;q=1.0, br;q=0.5' } }),
      env,
    );
    expect(preferGzip.status).toBe(200);
    expect(preferGzip.headers.get('content-encoding')).toBe('gzip');
  });

  it('[M1] R2 레코드 fail-closed: 개행/비-ASCII 서명·keyId 누락·alg 불일치·비정수 seq·commitTime 누락 롤백 모두 500/200 대신 204 차단', async () => {
    const exportDir = makeFakeExpoExport();
    const { privateKey, certificatePem } = generateEphemeralCodeSigningCert();
    const rv = 'b2'.repeat(20);
    const bundle = await createR2ReleaseBundle({
      distDir: exportDir,
      platform: 'android',
      channel: 'preview',
      runtimeVersion: rv,
      seq: 1,
      assetBaseUrl: 'https://ota.mongmang.ink/assets',
      privateKeyPem: privateKey,
      certificatePem,
    });

    const badRecords: Array<[string, Record<string, unknown>]> = [
      ['newline-in-signature', { ...bundle.releaseRecord, signature: `${bundle.releaseRecord.signature}\nINJECTED` }],
      ['missing-keyId', { ...bundle.releaseRecord, keyId: undefined }],
      ['wrong-alg', { ...bundle.releaseRecord, alg: 'rsa-pss-sha512' }],
      ['zero-seq', { ...bundle.releaseRecord, seq: 0 }],
      [
        'rollback-missing-commitTime',
        {
          schemaVersion: 1,
          kind: 'rollback',
          id: '44444444-4444-4444-8444-444444444444',
          channel: 'preview',
          platform: 'android',
          runtimeVersion: rv,
          seq: 2,
          createdAt: '2027-01-02T10:00:00.000Z',
          body: JSON.stringify({ type: 'rollBackToEmbedded', parameters: {}, extra: { seq: '2', channel: 'preview' } }),
          signature: bundle.releaseRecord.signature,
          keyId: 'preview',
          alg: 'rsa-v1_5-sha256',
        },
      ],
    ];

    for (const [label, rec] of badRecords) {
      const bucket = createMockR2Bucket();
      bucket.putObject(bundle.manifestKey, JSON.stringify(rec), 'application/json');
      const res = await worker.fetch(
        new Request('https://ota.mongmang.ink/api/manifest', {
          headers: {
            'expo-protocol-version': '1',
            'expo-platform': 'android',
            'expo-runtime-version': rv,
            'expo-channel-name': 'preview',
            'expo-expect-signature': 'sig, keyid="preview", alg="rsa-v1_5-sha256"',
          },
        }),
        { OTA_BUCKET: bucket, ALLOWED_CHANNELS: 'preview,production' },
      );
      expect(res.status, label).toBe(204);
    }
  });

  it('[M2] HEAD /assets/<hash>는 bucket.head()만 호출하고 bucket.get() 스트림을 열지 않는다', async () => {
    const rawBody = new TextEncoder().encode('head-test-asset');
    const hash = createHash('sha256').update(rawBody).digest('base64url');
    const inner = createMockR2Bucket();
    inner.putObject(`assets/${hash}`, rawBody, 'application/javascript');
    let getCalled = 0;
    let headCalled = 0;
    const trackedBucket = {
      async get(key: string) {
        getCalled++;
        return inner.get(key);
      },
      async head(key: string) {
        headCalled++;
        return inner.head(key);
      },
    };

    const res = await worker.fetch(new Request(`https://ota.mongmang.ink/assets/${hash}`, { method: 'HEAD' }), {
      OTA_BUCKET: trackedBucket,
    });
    expect(res.status).toBe(200);
    expect(headCalled).toBe(1);
    expect(getCalled).toBe(0);
  });

  it('[M3] 퍼블리셔 CLI는 --expo-config 누락 시 기본 차단하고, 전달 시 extra.expoClient.extra.mongSessionBackupExcluded를 매니페스트에 보존한다', () => {
    const exportDir = makeFakeExpoExport();
    const { privateKey, certificatePem } = generateEphemeralCodeSigningCert();
    const rv = 'c3'.repeat(20);

    // 1) --expo-config 누락 시 기본 차단
    expect(() =>
      execFileSync(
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
          'https://mongmang-ota-worker.example.workers.dev/assets',
          '--dry-run',
          '--json',
        ],
        {
          cwd: repoRoot,
          encoding: 'utf8',
          stdio: 'pipe',
          env: { ...process.env, MONG_OTA_PRIVATE_KEY_PEM: privateKey, MONG_OTA_PUBLIC_CERT_PEM: certificatePem },
        },
      ),
    ).toThrow();

    // 2) --expo-config 전달 시 mongSessionBackupExcluded 보존
    const cfgPath = join(exportDir, 'expo-public.json');
    const outDir = join(exportDir, 'out');
    writeFileSync(cfgPath, JSON.stringify({ name: 'mongmangE', extra: { mongSessionBackupExcluded: true } }));
    execFileSync(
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
        'https://mongmang-ota-worker.example.workers.dev/assets',
        '--expo-config',
        cfgPath,
        '--out-dir',
        outDir,
        '--dry-run',
        '--json',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: { ...process.env, MONG_OTA_PRIVATE_KEY_PEM: privateKey, MONG_OTA_PUBLIC_CERT_PEM: certificatePem },
      },
    );
    const latest = JSON.parse(readFileSync(join(outDir, 'latest.json'), 'utf8')) as { body: string };
    const parsedManifest = JSON.parse(latest.body) as { extra: { expoClient?: { extra?: { mongSessionBackupExcluded?: boolean } } } };
    expect(parsedManifest.extra.expoClient?.extra?.mongSessionBackupExcluded).toBe(true);
  });

  it('[M4] production 채널 workers.dev assetBaseUrl 차단 + expo-runtime-version "."/".." 경로 세그먼트 400 거부', async () => {
    const exportDir = makeFakeExpoExport();
    const { privateKey, certificatePem } = generateEphemeralCodeSigningCert();
    const rv = 'd4'.repeat(20);

    await expect(
      createR2ReleaseBundle({
        distDir: exportDir,
        platform: 'android',
        channel: 'production',
        runtimeVersion: rv,
        seq: 1,
        assetBaseUrl: 'https://mongmang-ota-worker.example.workers.dev/assets',
        privateKeyPem: privateKey,
        certificatePem,
      }),
    ).rejects.toThrow(/mongmang\.ink|assetBaseUrl/);

    const bucket = createMockR2Bucket();
    for (const badRv of ['.', '..', 'abc..def', '.hidden']) {
      const res = await worker.fetch(
        new Request('https://ota.mongmang.ink/api/manifest', {
          headers: {
            'expo-protocol-version': '1',
            'expo-platform': 'android',
            'expo-runtime-version': badRv,
            'expo-channel-name': 'preview',
          },
        }),
        { OTA_BUCKET: bucket, ALLOWED_CHANNELS: 'preview,production' },
      );
      expect(res.status, badRv).toBe(400);
    }
  });

  it('[L1/L2] 퍼블리셔 --rollback 서명 라운드트립 + app.json ON_ERROR_RECOVERY → @expo/config-plugins ERROR_RECOVERY_ONLY 매핑', async () => {
    const outDir = makeTempDir('mong-ota-rb-');
    const { privateKey, certificatePem } = generateEphemeralCodeSigningCert();
    const rv = 'e5'.repeat(20);

    const stdout = execFileSync(
      'node',
      [
        join(repoRoot, 'scripts/ota-publish-r2.mjs'),
        '--rollback',
        '--platform',
        'ios',
        '--channel',
        'preview',
        '--runtime-version',
        rv,
        '--seq',
        '4',
        '--reason',
        'emergency-rollback-test',
        '--out-dir',
        outDir,
        '--dry-run',
        '--json',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: { ...process.env, MONG_OTA_PRIVATE_KEY_PEM: privateKey, MONG_OTA_PUBLIC_CERT_PEM: certificatePem },
      },
    );
    const summary = JSON.parse(stdout) as { kind: string; seq: number; dryRun: boolean };
    expect(summary.kind).toBe('rollback');
    expect(summary.seq).toBe(4);
    expect(summary.dryRun).toBe(true);

    // Worker가 롤백 레코드를 multipart directive로 서빙하고 RSA-SHA256 서명 검증 통과
    const bucket = createMockR2Bucket();
    bucket.putObject(`channels/preview/ios/${rv}/latest.json`, readFileSync(join(outDir, 'latest.json'), 'utf8'), 'application/json');
    const rbRes = await worker.fetch(
      new Request('https://ota.mongmang.ink/api/manifest', {
        headers: {
          'expo-protocol-version': '1',
          'expo-platform': 'ios',
          'expo-runtime-version': rv,
          'expo-channel-name': 'preview',
          accept: 'multipart/mixed',
        },
      }),
      { OTA_BUCKET: bucket, ALLOWED_CHANNELS: 'preview,production' },
    );
    expect(rbRes.status).toBe(200);
    const part = parseFirstMultipartPart(rbRes.headers.get('content-type')!, await rbRes.text());
    const sig = parseSfvDictionary(part.headers['expo-signature']!);
    expect(createVerify('RSA-SHA256').update(part.body, 'utf8').verify(certificatePem, String(sig.sig), 'base64')).toBe(true);

    // [L2] app.json checkAutomatically === 'ON_ERROR_RECOVERY' → @expo/config-plugins 매핑 검증
    const updatesPluginUtils = req('@expo/config-plugins/build/utils/Updates.js') as {
      getUpdatesCheckOnLaunch: (c: Record<string, unknown>, v: string) => string;
    };
    const rawApp = (JSON.parse(readFileSync(join(mobileRoot, 'app.json'), 'utf8')) as { expo: Record<string, unknown> }).expo;
    expect((rawApp.updates as { checkAutomatically?: string }).checkAutomatically).toBe('ON_ERROR_RECOVERY');
    expect(updatesPluginUtils.getUpdatesCheckOnLaunch(rawApp, '58.0.22')).toBe('ERROR_RECOVERY_ONLY');
  });
});
