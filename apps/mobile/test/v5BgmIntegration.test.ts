import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('react-native', () => {
  const mk =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) => {
      const a11yState = rest.accessibilityState as { selected?: boolean; disabled?: boolean } | undefined;
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-selected': a11yState?.selected !== undefined ? String(a11yState.selected) : undefined,
          'data-disabled': a11yState?.disabled !== undefined ? String(a11yState.disabled) : undefined,
          'data-break-strategy': rest.textBreakStrategy as string | undefined,
          'data-ios-break': rest.lineBreakStrategyIOS as string | undefined,
          style: Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : (style as React.CSSProperties),
        },
        children as React.ReactNode,
      );
    };
  return {
    Image: mk('img'),
    View: mk('div'),
    Text: mk('span'),
    Pressable: mk('button'),
    StyleSheet: { create: <T,>(s: T) => s },
  };
});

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
import { AudioMixerSheet, V5_BGM_TRACKS } from '../src/v5/components/AudioMixerSheet';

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

    // AudioMixerSheet must bind canon tracks and NEVER stop BGM/stems on sheet unmount (M-1)
    const mixerSrc = readFileSync(path.join(MOBILE_ROOT, 'src/v5/components/AudioMixerSheet.tsx'), 'utf8');
    expect(mixerSrc).toContain('playBgmTrack');
    expect(mixerSrc).toContain('stopBgmTrack');
    expect(V5_BGM_TRACKS.map((t) => t.id)).toEqual([...V5_BGM_TRACK_IDS]);
  });

  it('M-1: keeps BGM & ambient stems playing after AudioMixerSheet closes, syncs active track on reopen, and cleans up ONLY on HanokEstateScreen unmount', async () => {
    const freeEnt = getEntitlementState({});
    let livePlayers = 0;

    setBgmRuntimeAdapters({
      configureAudioSession: async () => true,
      createManagedPlayer: () => {
        livePlayers += 1;
        return {
          setVolume: () => undefined,
          dispose: () => {
            livePlayers -= 1;
          },
        };
      },
    });

    // 1) User starts track 2 in Sarangbang gramophone
    expect(await playBgmTrack('bgm_02_eaves_rain_tea', freeEnt)).toBe(true);
    expect(getActiveBgmTrackId()).toBe('bgm_02_eaves_rain_tea');
    expect(livePlayers).toBe(1);

    // 2) AudioMixerSheet MUST NOT dispose BGM/ambient stems in its own unmount useEffect
    const mixerSrc = readFileSync(path.join(MOBILE_ROOT, 'src/v5/components/AudioMixerSheet.tsx'), 'utf8');
    expect(mixerSrc).not.toMatch(/useEffect\s*\([\s\S]*?stopBgmTrack\s*\(/);
    expect(mixerSrc).not.toMatch(/useEffect\s*\([\s\S]*?stopAllAmbientStems\s*\(/);

    // 3) HanokEstateScreen MUST hoist selectedBgmTrackId + unmount cleanup (stopBgmTrack + stopAllAmbientStems)
    const estateSrc = readFileSync(path.join(MOBILE_ROOT, 'src/v5/HanokEstateScreen.tsx'), 'utf8');
    expect(estateSrc).toContain('selectedBgmTrackId');
    expect(estateSrc).toContain('disposeHanokEstateAudio');
    expect(estateSrc).toContain('stopBgmTrack');
    expect(estateSrc).toContain('stopAllAmbientStems');

    // 4) Reopening AudioMixerSheet while bgm_02 is playing MUST highlight bgm_02 (not reset to bgm_01!)
    const reopenHtml = renderToStaticMarkup(
      React.createElement(AudioMixerSheet, {
        entitlements: freeEnt,
      }),
    );
    expect(reopenHtml).toMatch(/data-testid="mixer-bgm-bgm_02_eaves_rain_tea"[^>]*data-selected="true"/);
    expect(reopenHtml).toMatch(/data-testid="mixer-bgm-bgm_01_daecheong_morning"[^>]*data-selected="false"/);
    expect(reopenHtml).toContain('data-testid="mixer-bgm-stop"');

    // 5) BGM stays alive while roaming other rooms until explicit stop or leaving HanokEstateScreen
    expect(getActiveBgmTrackId()).toBe('bgm_02_eaves_rain_tea');
    expect(livePlayers).toBe(1);
    expect(stopBgmTrack()).toBe(true);
    expect(livePlayers).toBe(0);
    expect(getActiveBgmTrackId()).toBeNull();
  });

  it('L-1: re-syncs mixer mute/volume changes made during async player creation and aborts stale session before creating player', async () => {
    const freeEnt = getEntitlementState({});
    let resolveSession!: (v: boolean) => void;
    let resolvePlayer!: (h: { setVolume: (v: number) => void; dispose: () => void }) => void;
    const setVolumeCalls: number[] = [];
    let createCalls = 0;

    setBgmRuntimeAdapters({
      configureAudioSession: () =>
        new Promise<boolean>((resolve) => {
          resolveSession = resolve;
        }),
      createManagedPlayer: () => {
        createCalls += 1;
        return new Promise((resolve) => {
          resolvePlayer = resolve;
        });
      },
    });

    // Case A: User mutes bgm channel while native player creation is still awaiting
    const playPromise = playBgmTrack('bgm_01_daecheong_morning', freeEnt);
    resolveSession(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(createCalls).toBe(1);

    setChannelMuted('bgm', true);
    resolvePlayer({
      setVolume: (v) => setVolumeCalls.push(v),
      dispose: () => undefined,
    });
    expect(await playPromise).toBe(true);
    expect(setVolumeCalls[setVolumeCalls.length - 1]).toBe(0);

    // Case B: Rapid stop/switch while configureAudioSession is pending must NOT invoke createManagedPlayer
    resetBgmPlaybackState();
    resetMixerState();
    createCalls = 0;
    const stalePromise = playBgmTrack('bgm_02_eaves_rain_tea', freeEnt);
    stopBgmTrack();
    resolveSession(true);
    expect(await stalePromise).toBe(false);
    expect(createCalls).toBe(0);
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
      DEFAULT_SOURCE_DIR: string;
      buildCdnManifestPayload: () => {
        readonly usesPlayAssetDelivery: boolean;
        readonly totalBytes: number;
        readonly tracks: readonly {
          readonly id: string;
          readonly sha256: string;
          readonly sizeBytes: number;
        }[];
      };
      verifyV5CdnAudio: (opts?: { rootDir?: string; sourceDir?: string }) => {
        readonly ok: boolean;
        readonly freeTotalBytes: number;
        readonly passTotalBytes: number;
        readonly errors: readonly string[];
      };
      stageV5CdnAudio: (opts: { rootDir?: string; sourceDir?: string; outDir: string }) => {
        readonly ok: boolean;
        readonly stagedFiles: readonly string[];
        readonly manifestFile: string;
      };
      isInsideForbiddenBundleRoot?: (outDir: string, rootDir?: string) => boolean;
    };

    // L-3: Boundary check must block apps/mobile/assets and its descendants, but allow sibling apps/mobile/assets-cdn-stage
    expect(typeof mod.isInsideForbiddenBundleRoot).toBe('function');
    expect(mod.isInsideForbiddenBundleRoot!(path.join(REPO_ROOT, 'apps/mobile/assets'), REPO_ROOT)).toBe(true);
    expect(
      mod.isInsideForbiddenBundleRoot!(path.join(REPO_ROOT, 'apps/mobile/assets/sounds/v5/bgm'), REPO_ROOT),
    ).toBe(true);
    expect(
      mod.isInsideForbiddenBundleRoot!(path.join(REPO_ROOT, 'apps/mobile/assets-cdn-stage'), REPO_ROOT),
    ).toBe(false);

    const verification = mod.verifyV5CdnAudio({ rootDir: REPO_ROOT });
    expect(verification.errors).toEqual([]);
    expect(verification.ok).toBe(true);
    expect(verification.freeTotalBytes).toBe(5_085_922);
    expect(verification.passTotalBytes).toBe(5_188_525);

    const manifestPayload = mod.buildCdnManifestPayload();
    expect(manifestPayload.usesPlayAssetDelivery).toBe(false);
    expect(manifestPayload.totalBytes).toBe(5_188_525);
    expect(manifestPayload.tracks.map((t) => t.id)).toEqual([...V5_BGM_PASS_TRACK_IDS]);

    // Fail-closed guards must run deterministically in both local and CI environments
    expect(() =>
      mod.stageV5CdnAudio({
        rootDir: REPO_ROOT,
        outDir: path.join(REPO_ROOT, 'apps/mobile/assets/sounds/v5/bgm'),
      }),
    ).toThrow(/CDN 스테이징 출력 경로는 앱 번들/);

    const tmpStage = mkdtempSync(path.join(os.tmpdir(), 'mongmang-v5-cdn-stage-'));
    const tmpMissingSource = mkdtempSync(path.join(os.tmpdir(), 'mongmang-v5-cdn-empty-src-'));
    try {
      expect(() =>
        mod.stageV5CdnAudio({
          rootDir: REPO_ROOT,
          sourceDir: tmpMissingSource,
          outDir: tmpStage,
        }),
      ).toThrow(/패스 원본 오디오 누락/);

      const hasLocalPassAudioSources = V5_BGM_PASS_TRACK_IDS.every((id) =>
        existsSync(path.join(mod.DEFAULT_SOURCE_DIR, 'final', `${id}.m4a`)),
      );
      if (hasLocalPassAudioSources) {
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
      }
    } finally {
      rmSync(tmpStage, { recursive: true, force: true });
      rmSync(tmpMissingSource, { recursive: true, force: true });
    }
  });

  it('Cold-Eye p2-02 P1: compacts AudioMixerSheet vertical layout for 0px bottom channel clipping and separates locked pass badge to prevent mid-word hangul wrapping', () => {
    const freeEnt = getEntitlementState({ seasonPassActive: false });
    const html = renderToStaticMarkup(
      React.createElement(AudioMixerSheet, {
        entitlements: freeEnt,
      }),
    );

    // Locked BGM 5 ("뒤뜰 대나무 바람과 연못") must NOT concatenate " · 패스" into the same Text node (which caused "바/람과" wrap)
    expect(html).not.toContain('뒤뜰 대나무 바람과 연못 · 패스');
    const bgm5Match = html.match(/<button[^>]*data-testid="mixer-bgm-bgm_05_backyard_bamboo"[^>]*>.*?<\/button>/);
    expect(bgm5Match).not.toBeNull();
    expect(bgm5Match![0]).toContain('뒤뜰 대나무 바람과 연못');
    expect(bgm5Match![0]).toContain('data-testid="mixer-bgm-pass-badge-bgm_05_backyard_bamboo"');
    expect(bgm5Match![0]).toContain('data-break-strategy="balanced"');
    expect(bgm5Match![0]).toContain('data-ios-break="hangul-word"');

    // Sheet must use compact vertical gap (<= 6px) and compact channel/stem control heights (<= 38px + hitSlop) so all 4 channel rows fit without 37px bottom cut
    const sheetMatch = html.match(/<div[^>]*data-testid="audio-mixer-sheet"[^>]*>/);
    expect(sheetMatch).not.toBeNull();
    const gapMatch = sheetMatch![0].match(/gap:(\d+)px/);
    expect(gapMatch).not.toBeNull();
    expect(Number(gapMatch![1])).toBeLessThanOrEqual(6);

    const chBtnMatch = html.match(/<button[^>]*data-testid="mixer-channel-bgm-down"[^>]*>/);
    expect(chBtnMatch).not.toBeNull();
    const chMinHMatch = chBtnMatch![0].match(/min-height:(\d+)px/);
    expect(chMinHMatch).not.toBeNull();
    expect(Number(chMinHMatch![1])).toBeLessThanOrEqual(38);

    // HanokEstateScreen must give the mixer sheet container expanded maxHeight (>= 92%)
    const estateSrc = readFileSync(path.join(MOBILE_ROOT, 'src/v5/HanokEstateScreen.tsx'), 'utf8');
    expect(estateSrc).toMatch(/sheetContainerMixer:\s*\{[^}]*maxHeight:\s*'9[2-8]%'/s);
  });
});
