import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({
  Image: 'img',
  View: 'div',
  Text: 'span',
  Pressable: 'button',
  StyleSheet: { create: <T,>(s: T) => s },
}));

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));
import {
  V5_BGM_CATALOG,
  V5_BGM_FREE_BUNDLE_BUDGET_MB,
  V5_BGM_FREE_TRACK_IDS,
  V5_BGM_PASS_TRACK_IDS,
  V5_BGM_TRACK_IDS,
  buildV5BgmCdnManifest,
  canPlayBgmTrack,
  getActiveBgmTrackId,
  getBgmTrackSpec,
  playBgmTrack,
  resetBgmPlaybackState,
  setBgmRuntimeAdapters,
  stopBgmTrack,
  type BgmAudioSourceInput,
} from '../src/audio/v5BgmRegistry';
import {
  IOS_AUDIO_SESSION_POLICY,
  resetMixerState,
  setChannelMuted,
  setChannelVolume,
} from '../src/audio/v5FoleyRegistry';
import { V5_STATIC_CDN_SLOTS, getEntitlementState } from '../src/v5/entitlements';
import { containsObscureHanja } from '../src/v5/lexicon';
import { V5_BGM_TRACKS } from '../src/v5/components/AudioMixerSheet';

const MOBILE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(MOBILE_ROOT, '../..');
const BGM_DIR = path.join(MOBILE_ROOT, 'assets/sounds/v5/bgm');

const EXPECTED_CANON_BGM = [
  {
    id: 'bgm_01_daecheong_morning',
    tier: 'free',
    titleKo: '대청마루 아침 햇살',
    sizeBytes: 1626731,
    sha256: '89ebede2d4b843c0ff5cc274b6beec15dcf6abeccad4b345b410ed0dd734012a',
  },
  {
    id: 'bgm_02_eaves_rain_tea',
    tier: 'free',
    titleKo: '처마 끝 빗소리와 유자차',
    sizeBytes: 1678991,
    sha256: '4fdd8709d89a7d1966161d45bf8dc67f4b5530701c3caa493600ecd5e7e4caf1',
  },
  {
    id: 'bgm_03_sarangbang_focus',
    tier: 'free',
    titleKo: '사랑방 등불 집중 시간',
    sizeBytes: 1780200,
    sha256: '3c44046cbefc09e5451a87e2e120e51286dacda61b63937d2a47edfacc5c2416',
  },
  {
    id: 'bgm_04_agungi_winter_hearth',
    tier: 'season_pass',
    titleKo: '겨울 아궁이 온돌 밤',
    sizeBytes: 1741979,
    sha256: '3f9541c8dd935facd2aa35b8772549d9905664101a9e3ca18729e1a2bb4424c6',
  },
  {
    id: 'bgm_05_backyard_bamboo',
    tier: 'season_pass',
    titleKo: '뒤뜰 대나무 바람과 연못',
    sizeBytes: 1674036,
    sha256: 'b6f381bbc3057ff9e714bad255791e982d86944c05ae540f9e76c8eacbea060d',
  },
  {
    id: 'bgm_06_moonlight_feast',
    tier: 'season_pass',
    titleKo: '달빛 한옥의 밤',
    sizeBytes: 1772510,
    sha256: '1e4d5a19bc66f86a40ff642bcf0b17ed232073c1160141155cd521c65cab9a83',
  },
] as const;

describe('v5.0 Phase 2 Commit 1 (item:879) — Sarang Gramophone 6-Track Hanok BGM & On-Demand CDN Staging', () => {
  beforeEach(() => {
    resetBgmPlaybackState();
    resetMixerState();
    setBgmRuntimeAdapters(null);
  });

  it('bundles ONLY the 3 free .m4a tracks on disk with exact SHA-256 and total <= 6.5 MB, while keeping 3 season-pass tracks OFF the app bundle', () => {
    expect(V5_BGM_TRACK_IDS).toHaveLength(6);
    expect(V5_BGM_FREE_TRACK_IDS).toEqual([
      'bgm_01_daecheong_morning',
      'bgm_02_eaves_rain_tea',
      'bgm_03_sarangbang_focus',
    ]);
    expect(V5_BGM_PASS_TRACK_IDS).toEqual([
      'bgm_04_agungi_winter_hearth',
      'bgm_05_backyard_bamboo',
      'bgm_06_moonlight_feast',
    ]);
    expect(V5_BGM_FREE_BUNDLE_BUDGET_MB).toBe(6.5);

    expect(existsSync(BGM_DIR)).toBe(true);
    const filesInBgmDir = readdirSync(BGM_DIR).sort();
    expect(filesInBgmDir.filter((f) => f.endsWith('.wav'))).toEqual([]);
    expect(filesInBgmDir.filter((f) => f.endsWith('.m4a'))).toEqual([
      'bgm_01_daecheong_morning.m4a',
      'bgm_02_eaves_rain_tea.m4a',
      'bgm_03_sarangbang_focus.m4a',
    ]);
    expect(existsSync(path.join(BGM_DIR, 'PROVENANCE.md'))).toBe(true);

    let freeTotalBytes = 0;
    let passTotalBytes = 0;

    for (const expected of EXPECTED_CANON_BGM) {
      const spec = getBgmTrackSpec(expected.id);
      expect(spec.titleKo).toBe(expected.titleKo);
      expect(spec.tier).toBe(expected.tier);
      expect(spec.sizeBytes).toBe(expected.sizeBytes);
      expect(spec.sha256).toBe(expected.sha256);
      expect(spec.codec).toBe('aac-lc');
      expect(spec.sampleRateHz).toBe(48_000);
      expect(spec.faststart).toBe(true);
      expect(spec.truePeakDbtp).toBeLessThanOrEqual(-1.5);
      expect(spec.integratedLufs).toBeGreaterThanOrEqual(-16.5);
      expect(spec.integratedLufs).toBeLessThanOrEqual(-15.5);

      const diskPath = path.join(BGM_DIR, `${expected.id}.m4a`);
      if (expected.tier === 'free') {
        expect(existsSync(diskPath), `${expected.id}.m4a must be bundled`).toBe(true);
        const buf = readFileSync(diskPath);
        expect(buf.length).toBe(expected.sizeBytes);
        expect(createHash('sha256').update(buf).digest('hex')).toBe(expected.sha256);
        expect(spec.delivery).toBe('bundled');
        expect(spec.bundledAsset).toBeTruthy();
        expect(spec.cdnUrl).toBeNull();
        expect(spec.requiresEntitlement).toBe('none');
        freeTotalBytes += statSync(diskPath).size;
      } else {
        expect(existsSync(diskPath), `${expected.id}.m4a must NOT be bundled in app`).toBe(false);
        expect(spec.delivery).toBe('cdn_on_demand');
        expect(spec.bundledAsset).toBeNull();
        expect(spec.cdnUrl).toBe(`${V5_STATIC_CDN_SLOTS.baseUrl}/bgm/${expected.id}.m4a`);
        expect(spec.requiresEntitlement).toBe('season_pass');
        passTotalBytes += spec.sizeBytes;
      }
    }

    const freeTotalMb = freeTotalBytes / (1024 * 1024);
    const passTotalMb = passTotalBytes / (1024 * 1024);
    expect(freeTotalMb).toBeLessThanOrEqual(6.5);
    expect(freeTotalMb).toBeCloseTo(4.85, 2);
    expect(passTotalMb).toBeCloseTo(4.948, 2);
  });

  it('enforces season_pass entitlement guard and cross-platform static CDN URLs (0 Play Asset Delivery)', async () => {
    const freeEnt = getEntitlementState({ hanokKey: false, seasonPassActive: false });
    const keyOnlyEnt = getEntitlementState({ hanokKey: true, seasonPassActive: false });
    const passOnlyEnt = getEntitlementState({ hanokKey: false, seasonPassActive: true });

    for (const id of V5_BGM_FREE_TRACK_IDS) {
      expect(canPlayBgmTrack(id, freeEnt)).toBe(true);
      expect(canPlayBgmTrack(id, keyOnlyEnt)).toBe(true);
      expect(canPlayBgmTrack(id, passOnlyEnt)).toBe(true);
    }
    for (const id of V5_BGM_PASS_TRACK_IDS) {
      expect(canPlayBgmTrack(id, freeEnt)).toBe(false);
      expect(canPlayBgmTrack(id, keyOnlyEnt)).toBe(false);
      expect(canPlayBgmTrack(id, passOnlyEnt)).toBe(true);
    }

    const createdSources: BgmAudioSourceInput[] = [];
    setBgmRuntimeAdapters({
      configureAudioSession: async () => true,
      createManagedPlayer: (source) => {
        createdSources.push(source);
        return {
          setVolume: () => undefined,
          dispose: () => undefined,
        };
      },
    });

    // Free user blocked from CDN pass tracks -> 0 players created
    expect(await playBgmTrack('bgm_04_agungi_winter_hearth', freeEnt)).toBe(false);
    expect(createdSources).toHaveLength(0);
    expect(getActiveBgmTrackId()).toBeNull();

    // Pass user streams CDN track via { uri } seamlessly (no fetch() required)
    expect(await playBgmTrack('bgm_04_agungi_winter_hearth', passOnlyEnt)).toBe(true);
    expect(getActiveBgmTrackId()).toBe('bgm_04_agungi_winter_hearth');
    expect(createdSources).toEqual([
      { uri: `${V5_STATIC_CDN_SLOTS.baseUrl}/bgm/bgm_04_agungi_winter_hearth.m4a` },
    ]);

    const cdnManifest = buildV5BgmCdnManifest();
    expect(cdnManifest.deliveryStrategy).toBe('cross-platform-static-cdn');
    expect(cdnManifest.usesPlayAssetDelivery).toBe(false);
    expect(cdnManifest.manifestPath).toBe('/bgm/v5-mungsil-ost-manifest.json');
    expect(cdnManifest.tracks).toHaveLength(3);
    expect(cdnManifest.tracks.map((t) => t.id)).toEqual([...V5_BGM_PASS_TRACK_IDS]);
  });

  it('disposes previous player BEFORE creating next player on track switch and unmount (0 player leaks) with playsInSilentModeIOS=true', async () => {
    expect(IOS_AUDIO_SESSION_POLICY.playsInSilentModeIOS).toBe(true);

    const events: string[] = [];
    const liveIds = new Set<number>();
    const volumes: Array<{ id: number; volume: number }> = [];
    let sessionConfiguredCount = 0;
    let seq = 0;

    setBgmRuntimeAdapters({
      configureAudioSession: async () => {
        sessionConfiguredCount += 1;
        return true;
      },
      createManagedPlayer: (_source, opts) => {
        expect(opts.loop).toBe(true);
        const myId = ++seq;
        liveIds.add(myId);
        events.push(`create:${myId}`);
        return {
          setVolume: (v) => volumes.push({ id: myId, volume: v }),
          dispose: () => {
            liveIds.delete(myId);
            events.push(`dispose:${myId}`);
          },
        };
      },
    });

    const freeEnt = getEntitlementState({});
    expect(await playBgmTrack('bgm_01_daecheong_morning', freeEnt)).toBe(true);
    expect(sessionConfiguredCount).toBeGreaterThanOrEqual(1);
    expect(liveIds.size).toBe(1);
    expect(getActiveBgmTrackId()).toBe('bgm_01_daecheong_morning');

    // Switch to track 2: player 1 MUST be disposed BEFORE player 2 is created
    expect(await playBgmTrack('bgm_02_eaves_rain_tea', freeEnt)).toBe(true);
    expect(events).toEqual(['create:1', 'dispose:1', 'create:2']);
    expect(liveIds.size).toBe(1);
    expect(getActiveBgmTrackId()).toBe('bgm_02_eaves_rain_tea');

    // Live mixer channel mute & volume sync propagates to active BGM player
    setChannelMuted('bgm', true);
    expect(volumes[volumes.length - 1]).toEqual({ id: 2, volume: 0 });
    setChannelMuted('bgm', false);
    setChannelVolume('bgm', 0.5);
    expect(volumes[volumes.length - 1]?.id).toBe(2);
    expect(volumes[volumes.length - 1]?.volume).toBeGreaterThan(0);

    // Switch to track 3, then stop (unmount cleanup) -> 0 live players left
    expect(await playBgmTrack('bgm_03_sarangbang_focus', freeEnt)).toBe(true);
    expect(events).toEqual(['create:1', 'dispose:1', 'create:2', 'dispose:2', 'create:3']);
    expect(liveIds.size).toBe(1);

    expect(stopBgmTrack()).toBe(true);
    expect(liveIds.size).toBe(0);
    expect(getActiveBgmTrackId()).toBeNull();
    expect(events).toEqual(['create:1', 'dispose:1', 'create:2', 'dispose:2', 'create:3', 'dispose:3']);

    // AudioMixerSheet must bind canon tracks and call stopBgmTrack on unmount
    const mixerSrc = readFileSync(path.join(MOBILE_ROOT, 'src/v5/components/AudioMixerSheet.tsx'), 'utf8');
    expect(mixerSrc).toContain('playBgmTrack');
    expect(mixerSrc).toContain('stopBgmTrack');
    expect(V5_BGM_TRACKS.map((t) => t.id)).toEqual([...V5_BGM_TRACK_IDS]);
  });

  it('uses 100% Easy Everyday Korean titles (0 obscure Hanja, 0 exclamation marks) across all 6 BGM tracks', () => {
    expect(V5_BGM_CATALOG).toHaveLength(6);
    for (const track of V5_BGM_CATALOG) {
      expect(track.titleKo.length).toBeGreaterThan(0);
      expect(containsObscureHanja(track.titleKo)).toBe(false);
      expect(track.titleKo).not.toMatch(/[!！]/);
    }
  });

  it('verifies scripts/stage-v5-cdn-audio.mjs bundle/CDN parity and stages 3 pass tracks + manifest cleanly', async () => {
    const scriptPath = path.join(REPO_ROOT, 'scripts/stage-v5-cdn-audio.mjs');
    expect(existsSync(scriptPath)).toBe(true);

    const mod = (await import(scriptPath)) as {
      verifyV5CdnAudio: (opts?: { rootDir?: string }) => {
        readonly ok: boolean;
        readonly freeTotalBytes: number;
        readonly passTotalBytes: number;
        readonly errors: readonly string[];
      };
      stageV5CdnAudio: (opts: { rootDir?: string; outDir: string }) => {
        readonly ok: boolean;
        readonly stagedFiles: readonly string[];
        readonly manifestFile: string;
      };
    };

    const verification = mod.verifyV5CdnAudio({ rootDir: REPO_ROOT });
    expect(verification.errors).toEqual([]);
    expect(verification.ok).toBe(true);
    expect(verification.freeTotalBytes).toBe(5_085_922);
    expect(verification.passTotalBytes).toBe(5_188_525);

    const tmpStage = mkdtempSync(path.join(os.tmpdir(), 'mongmang-v5-cdn-stage-'));
    try {
      const staged = mod.stageV5CdnAudio({ rootDir: REPO_ROOT, outDir: tmpStage });
      expect(staged.ok).toBe(true);
      expect(staged.stagedFiles).toHaveLength(3);
      expect(existsSync(staged.manifestFile)).toBe(true);
      const manifestJson = JSON.parse(readFileSync(staged.manifestFile, 'utf8')) as {
        tracks: Array<{ id: string; sha256: string; sizeBytes: number }>;
      };
      expect(manifestJson.tracks.map((t) => t.id)).toEqual([...V5_BGM_PASS_TRACK_IDS]);
      for (const t of manifestJson.tracks) {
        const stagedPath = path.join(tmpStage, 'bgm', `${t.id}.m4a`);
        expect(existsSync(stagedPath)).toBe(true);
        const buf = readFileSync(stagedPath);
        expect(buf.length).toBe(t.sizeBytes);
        expect(createHash('sha256').update(buf).digest('hex')).toBe(t.sha256);
      }
    } finally {
      rmSync(tmpStage, { recursive: true, force: true });
    }
  });
});
