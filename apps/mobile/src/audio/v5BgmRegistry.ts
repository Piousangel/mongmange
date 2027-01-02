// v5.0 Phase 2 Sarang Gramophone 6-Track Hanok BGM Registry & Leak-Free Loop Player (item:879)
// - Free 3 tracks bundled offline in assets/sounds/v5/bgm/ (4.850 MB <= 6.5 MB budget).
// - Season-pass 3 tracks staged for cross-platform static CDN on-demand streaming (4.948 MB, NEVER bundled in app).
// - Enforces playsInSilentModeIOS: true (via configureIosAudioSession), season_pass entitlement guard,
//   and strict dispose-before-create lifecycle so track switching & unmount leave 0 leaked players.
import { V5_BGM_TITLES_KO } from '../i18n/v5Copy';
import { V5_STATIC_CDN_SLOTS, type EntitlementState } from '../v5/entitlements';
import { disposeExpoAudioPlayer, type ReleasableExpoAudioPlayer } from './expoAudioCleanup';
import {
  V5_AUDIO_CODEC,
  V5_AUDIO_SAMPLE_RATE_HZ,
  configureIosAudioSession,
  getMixerState,
  subscribeMixerState,
  type ManagedAudioPlayerHandle,
} from './v5FoleyRegistry';

export const V5_BGM_FREE_BUNDLE_BUDGET_MB = 6.5 as const;

export const V5_BGM_FREE_TRACK_IDS = [
  'bgm_01_daecheong_morning',
  'bgm_02_eaves_rain_tea',
  'bgm_03_sarangbang_focus',
] as const;

export const V5_BGM_PASS_TRACK_IDS = [
  'bgm_04_agungi_winter_hearth',
  'bgm_05_backyard_bamboo',
  'bgm_06_moonlight_feast',
] as const;

export const V5_BGM_TRACK_IDS = [
  ...V5_BGM_FREE_TRACK_IDS,
  ...V5_BGM_PASS_TRACK_IDS,
] as const;

export type V5BgmFreeTrackId = (typeof V5_BGM_FREE_TRACK_IDS)[number];
export type V5BgmPassTrackId = (typeof V5_BGM_PASS_TRACK_IDS)[number];
export type V5BgmTrackId = (typeof V5_BGM_TRACK_IDS)[number];
export type V5BgmBundledAssetRef = number;
export type BgmAudioSourceInput = V5BgmBundledAssetRef | { readonly uri: string };

export interface V5BgmTrackSpec {
  readonly id: V5BgmTrackId;
  readonly index: 1 | 2 | 3 | 4 | 5 | 6;
  readonly titleKo: string;
  readonly fileName: `${V5BgmTrackId}.m4a`;
  readonly codec: typeof V5_AUDIO_CODEC;
  readonly sampleRateHz: typeof V5_AUDIO_SAMPLE_RATE_HZ;
  readonly tier: 'free' | 'season_pass';
  readonly delivery: 'bundled' | 'cdn_on_demand';
  readonly requiresEntitlement: 'none' | 'season_pass';
  readonly bundledAsset: V5BgmBundledAssetRef | null;
  readonly cdnUrl: string | null;
  readonly sha256: string;
  readonly sizeBytes: number;
  readonly durationSec: number;
  readonly bpm: number;
  readonly integratedLufs: number;
  readonly truePeakDbtp: number;
  readonly faststart: true;
  readonly defaultVolume: number;
}

const CDN_BGM_BASE_URL = `${V5_STATIC_CDN_SLOTS.baseUrl}/bgm`;

export const V5_BGM_CATALOG: readonly V5BgmTrackSpec[] = [
  {
    id: 'bgm_01_daecheong_morning',
    index: 1,
    titleKo: V5_BGM_TITLES_KO.bgm_01_daecheong_morning,
    fileName: 'bgm_01_daecheong_morning.m4a',
    codec: V5_AUDIO_CODEC,
    sampleRateHz: V5_AUDIO_SAMPLE_RATE_HZ,
    tier: 'free',
    delivery: 'bundled',
    requiresEntitlement: 'none',
    bundledAsset: require('../../assets/sounds/v5/bgm/bgm_01_daecheong_morning.m4a') as V5BgmBundledAssetRef,
    cdnUrl: null,
    sha256: '89ebede2d4b843c0ff5cc274b6beec15dcf6abeccad4b345b410ed0dd734012a',
    sizeBytes: 1_626_731,
    durationSec: 133.355,
    bpm: 72,
    integratedLufs: -15.88,
    truePeakDbtp: -2.27,
    faststart: true,
    defaultVolume: 0.72,
  },
  {
    id: 'bgm_02_eaves_rain_tea',
    index: 2,
    titleKo: V5_BGM_TITLES_KO.bgm_02_eaves_rain_tea,
    fileName: 'bgm_02_eaves_rain_tea.m4a',
    codec: V5_AUDIO_CODEC,
    sampleRateHz: V5_AUDIO_SAMPLE_RATE_HZ,
    tier: 'free',
    delivery: 'bundled',
    requiresEntitlement: 'none',
    bundledAsset: require('../../assets/sounds/v5/bgm/bgm_02_eaves_rain_tea.m4a') as V5BgmBundledAssetRef,
    cdnUrl: null,
    sha256: '4fdd8709d89a7d1966161d45bf8dc67f4b5530701c3caa493600ecd5e7e4caf1',
    sizeBytes: 1_678_991,
    durationSec: 137.643,
    bpm: 68,
    integratedLufs: -15.89,
    truePeakDbtp: -2.36,
    faststart: true,
    defaultVolume: 0.72,
  },
  {
    id: 'bgm_03_sarangbang_focus',
    index: 3,
    titleKo: V5_BGM_TITLES_KO.bgm_03_sarangbang_focus,
    fileName: 'bgm_03_sarangbang_focus.m4a',
    codec: V5_AUDIO_CODEC,
    sampleRateHz: V5_AUDIO_SAMPLE_RATE_HZ,
    tier: 'free',
    delivery: 'bundled',
    requiresEntitlement: 'none',
    bundledAsset: require('../../assets/sounds/v5/bgm/bgm_03_sarangbang_focus.m4a') as V5BgmBundledAssetRef,
    cdnUrl: null,
    sha256: '3c44046cbefc09e5451a87e2e120e51286dacda61b63937d2a47edfacc5c2416',
    sizeBytes: 1_780_200,
    durationSec: 145.941,
    bpm: 74,
    integratedLufs: -16.07,
    truePeakDbtp: -1.82,
    faststart: true,
    defaultVolume: 0.7,
  },
  {
    id: 'bgm_04_agungi_winter_hearth',
    index: 4,
    titleKo: V5_BGM_TITLES_KO.bgm_04_agungi_winter_hearth,
    fileName: 'bgm_04_agungi_winter_hearth.m4a',
    codec: V5_AUDIO_CODEC,
    sampleRateHz: V5_AUDIO_SAMPLE_RATE_HZ,
    tier: 'season_pass',
    delivery: 'cdn_on_demand',
    requiresEntitlement: 'season_pass',
    bundledAsset: null,
    cdnUrl: `${CDN_BGM_BASE_URL}/bgm_04_agungi_winter_hearth.m4a`,
    sha256: '3f9541c8dd935facd2aa35b8772549d9905664101a9e3ca18729e1a2bb4424c6',
    sizeBytes: 1_741_979,
    durationSec: 131.264,
    bpm: 64,
    integratedLufs: -15.98,
    truePeakDbtp: -2.13,
    faststart: true,
    defaultVolume: 0.72,
  },
  {
    id: 'bgm_05_backyard_bamboo',
    index: 5,
    titleKo: V5_BGM_TITLES_KO.bgm_05_backyard_bamboo,
    fileName: 'bgm_05_backyard_bamboo.m4a',
    codec: V5_AUDIO_CODEC,
    sampleRateHz: V5_AUDIO_SAMPLE_RATE_HZ,
    tier: 'season_pass',
    delivery: 'cdn_on_demand',
    requiresEntitlement: 'season_pass',
    bundledAsset: null,
    cdnUrl: `${CDN_BGM_BASE_URL}/bgm_05_backyard_bamboo.m4a`,
    sha256: 'b6f381bbc3057ff9e714bad255791e982d86944c05ae540f9e76c8eacbea060d',
    sizeBytes: 1_674_036,
    durationSec: 137.173,
    bpm: 70,
    integratedLufs: -16.03,
    truePeakDbtp: -2.31,
    faststart: true,
    defaultVolume: 0.72,
  },
  {
    id: 'bgm_06_moonlight_feast',
    index: 6,
    titleKo: V5_BGM_TITLES_KO.bgm_06_moonlight_feast,
    fileName: 'bgm_06_moonlight_feast.m4a',
    codec: V5_AUDIO_CODEC,
    sampleRateHz: V5_AUDIO_SAMPLE_RATE_HZ,
    tier: 'season_pass',
    delivery: 'cdn_on_demand',
    requiresEntitlement: 'season_pass',
    bundledAsset: null,
    cdnUrl: `${CDN_BGM_BASE_URL}/bgm_06_moonlight_feast.m4a`,
    sha256: '1e4d5a19bc66f86a40ff642bcf0b17ed232073c1160141155cd521c65cab9a83',
    sizeBytes: 1_772_510,
    durationSec: 145.259,
    bpm: 76,
    integratedLufs: -16.0,
    truePeakDbtp: -2.03,
    faststart: true,
    defaultVolume: 0.72,
  },
] as const;

const BGM_BY_ID: Readonly<Record<V5BgmTrackId, V5BgmTrackSpec>> = Object.fromEntries(
  V5_BGM_CATALOG.map((track) => [track.id, track]),
) as Readonly<Record<V5BgmTrackId, V5BgmTrackSpec>>;

export function getBgmTrackSpec(id: V5BgmTrackId): V5BgmTrackSpec {
  return BGM_BY_ID[id];
}

export function canPlayBgmTrack(id: V5BgmTrackId, entitlements: EntitlementState): boolean {
  const spec = BGM_BY_ID[id];
  if (!spec) return false;
  if (spec.tier === 'free') return true;
  return Boolean(entitlements.hasFullBgmCatalog);
}

export interface V5BgmCdnManifestTrack {
  readonly id: V5BgmPassTrackId;
  readonly fileName: `${V5BgmPassTrackId}.m4a`;
  readonly relativePath: `bgm/${V5BgmPassTrackId}.m4a`;
  readonly cdnUrl: string;
  readonly sha256: string;
  readonly sizeBytes: number;
  readonly durationSec: number;
  readonly codec: typeof V5_AUDIO_CODEC;
  readonly sampleRateHz: typeof V5_AUDIO_SAMPLE_RATE_HZ;
  readonly integratedLufs: number;
  readonly truePeakDbtp: number;
  readonly faststart: true;
  readonly requiresEntitlement: 'season_pass';
}

export interface V5BgmCdnManifest {
  readonly schemaVersion: typeof V5_STATIC_CDN_SLOTS.manifestVersion;
  readonly packId: 'mungsil-bgm-season-pack';
  readonly deliveryStrategy: typeof V5_STATIC_CDN_SLOTS.deliveryStrategy;
  readonly usesPlayAssetDelivery: false;
  readonly baseUrl: typeof V5_STATIC_CDN_SLOTS.baseUrl;
  readonly manifestPath: '/bgm/v5-mungsil-ost-manifest.json';
  readonly totalBytes: number;
  readonly tracks: readonly V5BgmCdnManifestTrack[];
}

export function buildV5BgmCdnManifest(): V5BgmCdnManifest {
  const passTracks: V5BgmCdnManifestTrack[] = V5_BGM_CATALOG.filter(
    (t): t is V5BgmTrackSpec & { readonly id: V5BgmPassTrackId; readonly cdnUrl: string } =>
      t.tier === 'season_pass' && typeof t.cdnUrl === 'string',
  ).map((t) => ({
    id: t.id,
    fileName: `${t.id}.m4a`,
    relativePath: `bgm/${t.id}.m4a`,
    cdnUrl: t.cdnUrl,
    sha256: t.sha256,
    sizeBytes: t.sizeBytes,
    durationSec: t.durationSec,
    codec: t.codec,
    sampleRateHz: t.sampleRateHz,
    integratedLufs: t.integratedLufs,
    truePeakDbtp: t.truePeakDbtp,
    faststart: t.faststart,
    requiresEntitlement: 'season_pass',
  }));

  return {
    schemaVersion: V5_STATIC_CDN_SLOTS.manifestVersion,
    packId: 'mungsil-bgm-season-pack',
    deliveryStrategy: V5_STATIC_CDN_SLOTS.deliveryStrategy,
    usesPlayAssetDelivery: false,
    baseUrl: V5_STATIC_CDN_SLOTS.baseUrl,
    manifestPath: '/bgm/v5-mungsil-ost-manifest.json',
    totalBytes: passTracks.reduce((sum, t) => sum + t.sizeBytes, 0),
    tracks: passTracks,
  };
}

export interface V5BgmRuntimeAdapters {
  readonly configureAudioSession?: () => Promise<boolean>;
  readonly createManagedPlayer?: (
    source: BgmAudioSourceInput,
    opts: { readonly volume: number; readonly loop: boolean },
  ) => ManagedAudioPlayerHandle | Promise<ManagedAudioPlayerHandle | null> | null;
}

interface ExpoAudioBgmModuleLike {
  createAudioPlayer?: (source: BgmAudioSourceInput) => {
    loop: boolean;
    volume: number;
    play: () => void;
    pause?: () => void;
    remove?: () => void;
    release?: () => void;
  };
}

let customBgmAdapters: V5BgmRuntimeAdapters | null = null;
let activeBgm: {
  readonly trackId: V5BgmTrackId;
  readonly handle: ManagedAudioPlayerHandle;
  readonly baseVolume: number;
} | null = null;
let playGeneration = 0;

function clampUnit(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function loadOptional<T>(loader: () => T): T | null {
  try {
    return loader();
  } catch {
    return null;
  }
}

function computeEffectiveBgmVolume(baseVolume: number): number {
  const bgm = getMixerState().bgm;
  if (bgm.muted) return 0;
  return clampUnit(baseVolume * bgm.volume);
}

subscribeMixerState((nextMixer) => {
  if (!activeBgm) return;
  const vol = nextMixer.bgm.muted ? 0 : clampUnit(activeBgm.baseVolume * nextMixer.bgm.volume);
  try {
    activeBgm.handle.setVolume(vol);
  } catch {
    // ignore already-released player
  }
});

export function setBgmRuntimeAdapters(adapters: V5BgmRuntimeAdapters | null): void {
  customBgmAdapters = adapters;
}

export function getActiveBgmTrackId(): V5BgmTrackId | null {
  return activeBgm?.trackId ?? null;
}

export function stopBgmTrack(): boolean {
  playGeneration += 1;
  if (!activeBgm) return false;
  const prev = activeBgm;
  activeBgm = null;
  try {
    prev.handle.dispose();
  } catch {
    // ignore disposal error
  }
  return true;
}

export function resetBgmPlaybackState(): void {
  stopBgmTrack();
}

async function createNativeBgmPlayer(
  source: BgmAudioSourceInput,
  opts: { readonly volume: number; readonly loop: boolean; readonly isStale?: () => boolean },
): Promise<ManagedAudioPlayerHandle | null> {
  if (customBgmAdapters?.configureAudioSession) {
    await customBgmAdapters.configureAudioSession();
  } else {
    await configureIosAudioSession();
  }

  // Early generation guard right after async audio-session configuration (L-1):
  // skips creating & immediately disposing a native player on rapid track taps or stop.
  if (opts.isStale?.()) return null;

  if (customBgmAdapters?.createManagedPlayer) {
    try {
      return await customBgmAdapters.createManagedPlayer(source, {
        volume: opts.volume,
        loop: opts.loop,
      });
    } catch {
      return null;
    }
  }

  const audioMod = loadOptional<ExpoAudioBgmModuleLike>(() => require('expo-audio') as ExpoAudioBgmModuleLike);
  if (!audioMod?.createAudioPlayer) return null;

  try {
    const player = audioMod.createAudioPlayer(source);
    player.loop = opts.loop;
    player.volume = clampUnit(opts.volume);
    let disposed = false;
    const dispose = () => {
      if (disposed) return;
      disposed = true;
      try {
        player.volume = 0;
        player.pause?.();
      } catch {
        // ignore pause error
      }
      disposeExpoAudioPlayer(player as unknown as ReleasableExpoAudioPlayer);
    };
    player.play();
    return {
      setVolume: (v) => {
        if (!disposed) player.volume = clampUnit(v);
      },
      dispose,
    };
  } catch {
    return null;
  }
}

/**
 * Starts seamless looping playback for a canon v5 Hanok BGM track.
 * - Free tracks play directly from the offline bundled `require(...)` asset.
 * - Season-pass tracks verify `entitlements.hasFullBgmCatalog` and stream from the cross-platform static CDN URL.
 * - Disposes any previously active BGM player BEFORE creating the next player (0 native player leaks).
 */
export async function playBgmTrack(
  trackId: V5BgmTrackId,
  entitlements: EntitlementState,
  opts?: { readonly volume?: number },
): Promise<boolean> {
  const spec = BGM_BY_ID[trackId];
  if (!spec) return false;
  if (!canPlayBgmTrack(trackId, entitlements)) return false;

  const source: BgmAudioSourceInput | null =
    spec.delivery === 'bundled'
      ? spec.bundledAsset
      : spec.cdnUrl
        ? { uri: spec.cdnUrl }
        : null;
  if (source === null) return false;

  // Dispose any active player BEFORE creating the next one (0 player leaks)
  stopBgmTrack();
  const myGeneration = playGeneration;
  const baseVolume = clampUnit(opts?.volume ?? spec.defaultVolume);
  const effectiveVolume = computeEffectiveBgmVolume(baseVolume);

  const handle = await createNativeBgmPlayer(source, {
    volume: effectiveVolume,
    loop: true,
    isStale: () => myGeneration !== playGeneration,
  });
  if (!handle) return false;

  // If another switch or unmount occurred while awaiting creation, dispose immediately!
  if (myGeneration !== playGeneration) {
    try {
      handle.dispose();
    } catch {
      // ignore disposal error
    }
    return false;
  }

  activeBgm = { trackId, handle, baseVolume };
  // Re-sync latest mixer mute/volume in case channel state changed while awaiting player creation (L-1)
  try {
    handle.setVolume(computeEffectiveBgmVolume(baseVolume));
  } catch {
    // ignore already-released player
  }
  return true;
}
