#!/usr/bin/env node
// v5.0 Phase 2 사랑방 축음기 한옥 BGM 6곡 번들/온디맨드 CDN 정합성 검증 및 스테이징 스크립트 (0-GPU · 순수 Node)
// - 무료 기본 3곡: apps/mobile/assets/sounds/v5/bgm/ 번들 탑재 (4.850 MB <= 6.5 MB)
// - 사계절 패스 3곡: 앱 번들 미포함, 정적 CDN (/bgm/v5-mungsil-ost-manifest.json) 스테이징 전용 (4.948 MB)
// 사용: node scripts/stage-v5-cdn-audio.mjs --verify [--source <dir>] [--out-dir <dir>]
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_SOURCE_DIR = '/Users/hyunseok/Developer/youtube-team/deliverables/mongmang-v5-hanok-bgm';
const CDN_BASE_URL = 'https://cdn.mongmang.ink/v5/packs';
const FREE_BUDGET_BYTES = Math.floor(6.5 * 1024 * 1024);

export const V5_BGM_CANON_SPECS = [
  {
    id: 'bgm_01_daecheong_morning',
    tier: 'free',
    fileName: 'bgm_01_daecheong_morning.m4a',
    sizeBytes: 1_626_731,
    durationSec: 133.355,
    integratedLufs: -15.88,
    truePeakDbtp: -2.27,
    sha256: '89ebede2d4b843c0ff5cc274b6beec15dcf6abeccad4b345b410ed0dd734012a',
  },
  {
    id: 'bgm_02_eaves_rain_tea',
    tier: 'free',
    fileName: 'bgm_02_eaves_rain_tea.m4a',
    sizeBytes: 1_678_991,
    durationSec: 137.643,
    integratedLufs: -15.89,
    truePeakDbtp: -2.36,
    sha256: '4fdd8709d89a7d1966161d45bf8dc67f4b5530701c3caa493600ecd5e7e4caf1',
  },
  {
    id: 'bgm_03_sarangbang_focus',
    tier: 'free',
    fileName: 'bgm_03_sarangbang_focus.m4a',
    sizeBytes: 1_780_200,
    durationSec: 145.941,
    integratedLufs: -16.07,
    truePeakDbtp: -1.82,
    sha256: '3c44046cbefc09e5451a87e2e120e51286dacda61b63937d2a47edfacc5c2416',
  },
  {
    id: 'bgm_04_agungi_winter_hearth',
    tier: 'season_pass',
    fileName: 'bgm_04_agungi_winter_hearth.m4a',
    sizeBytes: 1_741_979,
    durationSec: 131.264,
    integratedLufs: -15.98,
    truePeakDbtp: -2.13,
    sha256: '3f9541c8dd935facd2aa35b8772549d9905664101a9e3ca18729e1a2bb4424c6',
  },
  {
    id: 'bgm_05_backyard_bamboo',
    tier: 'season_pass',
    fileName: 'bgm_05_backyard_bamboo.m4a',
    sizeBytes: 1_674_036,
    durationSec: 137.173,
    integratedLufs: -16.03,
    truePeakDbtp: -2.31,
    sha256: 'b6f381bbc3057ff9e714bad255791e982d86944c05ae540f9e76c8eacbea060d',
  },
  {
    id: 'bgm_06_moonlight_feast',
    tier: 'season_pass',
    fileName: 'bgm_06_moonlight_feast.m4a',
    sizeBytes: 1_772_510,
    durationSec: 145.259,
    integratedLufs: -16.0,
    truePeakDbtp: -2.03,
    sha256: '1e4d5a19bc66f86a40ff642bcf0b17ed232073c1160141155cd521c65cab9a83',
  },
];

function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

export function buildCdnManifestPayload() {
  const passTracks = V5_BGM_CANON_SPECS.filter((t) => t.tier === 'season_pass').map((t) => ({
    id: t.id,
    fileName: t.fileName,
    relativePath: `bgm/${t.fileName}`,
    cdnUrl: `${CDN_BASE_URL}/bgm/${t.fileName}`,
    sha256: t.sha256,
    sizeBytes: t.sizeBytes,
    durationSec: t.durationSec,
    codec: 'aac-lc',
    sampleRateHz: 48_000,
    integratedLufs: t.integratedLufs,
    truePeakDbtp: t.truePeakDbtp,
    faststart: true,
    requiresEntitlement: 'season_pass',
  }));
  return {
    schemaVersion: 'v5.0-cdn-1',
    packId: 'mungsil-bgm-season-pack',
    deliveryStrategy: 'cross-platform-static-cdn',
    usesPlayAssetDelivery: false,
    baseUrl: CDN_BASE_URL,
    manifestPath: '/bgm/v5-mungsil-ost-manifest.json',
    totalBytes: passTracks.reduce((sum, t) => sum + t.sizeBytes, 0),
    tracks: passTracks,
  };
}

export function verifyV5CdnAudio({ rootDir = DEFAULT_ROOT, sourceDir = DEFAULT_SOURCE_DIR } = {}) {
  const errors = [];
  const bgmDir = path.join(rootDir, 'apps/mobile/assets/sounds/v5/bgm');
  const registryPath = path.join(rootDir, 'apps/mobile/src/audio/v5BgmRegistry.ts');

  if (!existsSync(bgmDir)) {
    errors.push(`번들 디렉터리 없음: ${bgmDir}`);
  }
  if (!existsSync(registryPath)) {
    errors.push(`BGM 레지스트리 없음: ${registryPath}`);
  }

  let freeTotalBytes = 0;
  let passTotalBytes = 0;

  if (existsSync(bgmDir)) {
    const dirEntries = readdirSync(bgmDir);
    for (const entry of dirEntries) {
      if (entry.endsWith('.wav')) {
        errors.push(`금지 WAV 파일 번들 감지: ${entry}`);
      }
    }
  }

  const registrySrc = existsSync(registryPath) ? readFileSync(registryPath, 'utf8') : '';

  for (const spec of V5_BGM_CANON_SPECS) {
    if (!registrySrc.includes(spec.sha256)) {
      errors.push(`v5BgmRegistry.ts에 ${spec.id} SHA-256 누락`);
    }

    const bundledPath = path.join(bgmDir, spec.fileName);
    if (spec.tier === 'free') {
      if (!existsSync(bundledPath)) {
        errors.push(`무료 번들 트랙 누락: ${spec.fileName}`);
      } else {
        const buf = readFileSync(bundledPath);
        freeTotalBytes += buf.length;
        if (buf.length !== spec.sizeBytes) {
          errors.push(`번들 크기 불일치(${spec.fileName}): ${buf.length} != ${spec.sizeBytes}`);
        }
        const digest = createHash('sha256').update(buf).digest('hex');
        if (digest !== spec.sha256) {
          errors.push(`번들 SHA-256 불일치(${spec.fileName}): ${digest}`);
        }
      }
    } else {
      passTotalBytes += spec.sizeBytes;
      if (existsSync(bundledPath)) {
        errors.push(`사계절 패스 트랙 앱 번들 금지 위반: ${spec.fileName}`);
      }
    }

    const sourceFile = path.join(sourceDir, 'final', spec.fileName);
    if (existsSync(sourceFile)) {
      const srcDigest = sha256File(sourceFile);
      if (srcDigest !== spec.sha256) {
        errors.push(`원본 소스 SHA-256 불일치(${spec.fileName}): ${srcDigest}`);
      }
    }
  }

  if (freeTotalBytes > FREE_BUDGET_BYTES) {
    errors.push(`무료 번들 용량 예산 초과: ${freeTotalBytes}B > ${FREE_BUDGET_BYTES}B (6.5 MB)`);
  }

  return {
    ok: errors.length === 0,
    freeTotalBytes,
    passTotalBytes,
    errors,
  };
}

export function isInsideForbiddenBundleRoot(outDir, rootDir = DEFAULT_ROOT) {
  const absOut = path.resolve(outDir);
  const forbiddenBundleRoot = path.resolve(rootDir, 'apps/mobile/assets');
  return absOut === forbiddenBundleRoot || absOut.startsWith(`${forbiddenBundleRoot}${path.sep}`);
}

export function stageV5CdnAudio({ rootDir = DEFAULT_ROOT, sourceDir = DEFAULT_SOURCE_DIR, outDir }) {
  if (!outDir) {
    throw new Error('stageV5CdnAudio requires outDir');
  }
  const absOut = path.resolve(outDir);
  const forbiddenBundleRoot = path.resolve(rootDir, 'apps/mobile/assets');
  if (isInsideForbiddenBundleRoot(absOut, rootDir)) {
    throw new Error(`CDN 스테이징 출력 경로는 앱 번들(${forbiddenBundleRoot}) 바깥이어야 합니다`);
  }

  const check = verifyV5CdnAudio({ rootDir, sourceDir });
  if (!check.ok) {
    throw new Error(`CDN 스테이징 사전 검증 실패: ${check.errors.join('; ')}`);
  }

  const bgmOutDir = path.join(absOut, 'bgm');
  mkdirSync(bgmOutDir, { recursive: true });

  const manifest = buildCdnManifestPayload();
  const stagedFiles = [];

  for (const track of manifest.tracks) {
    const src = path.join(sourceDir, 'final', track.fileName);
    if (!existsSync(src)) {
      throw new Error(`패스 원본 오디오 누락: ${src}`);
    }
    const dst = path.join(bgmOutDir, track.fileName);
    copyFileSync(src, dst);
    const digest = sha256File(dst);
    if (digest !== track.sha256) {
      throw new Error(`스테이징 파일 SHA-256 불일치: ${dst}`);
    }
    stagedFiles.push(dst);
  }

  const manifestFile = path.join(bgmOutDir, 'v5-mungsil-ost-manifest.json');
  writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  return {
    ok: true,
    stagedFiles,
    manifestFile,
  };
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const args = process.argv.slice(2);
  const srcIdx = args.indexOf('--source');
  const outIdx = args.indexOf('--out-dir');
  const sourceDir = srcIdx >= 0 && args[srcIdx + 1] ? path.resolve(args[srcIdx + 1]) : DEFAULT_SOURCE_DIR;
  const outDir = outIdx >= 0 && args[outIdx + 1] ? path.resolve(args[outIdx + 1]) : null;

  const verification = verifyV5CdnAudio({ rootDir: DEFAULT_ROOT, sourceDir });
  if (!verification.ok) {
    console.error('[V5-CDN-AUDIO FAIL]', verification.errors.join('\n'));
    process.exit(1);
  }
  console.log(
    `[V5-CDN-AUDIO PASS] freeBundle=${(verification.freeTotalBytes / (1024 * 1024)).toFixed(3)}MB (<=6.5MB), passCdn=${(verification.passTotalBytes / (1024 * 1024)).toFixed(3)}MB`,
  );

  if (outDir) {
    const staged = stageV5CdnAudio({ rootDir: DEFAULT_ROOT, sourceDir, outDir });
    console.log(`[V5-CDN-AUDIO STAGED] ${staged.stagedFiles.length} tracks + ${staged.manifestFile}`);
  }
}
