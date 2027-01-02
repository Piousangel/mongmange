// v5.0 Clean Foley & Continuous Ambient Audio Registry (Android + iOS parallel launch)
// - Permanently replaces 6 banned legacy synth WAVs with 12 real-world CC0 / Public Domain acoustic Foley clips.
// - Universal codec standard: AAC-LC (.m4a), 48 kHz stereo, 96 kbps, -16 LUFS mastered, TP <= -1.5 dBTP.
// - Tracks active loop players & ambient stems with idempotent disposal (C-03), Android performAndroidHapticsAsync parity (M-06),
//   and real continuous background ASMR/focus audio streams for iOS App Review 2.5.4 compliance (H-02).
import { disposeExpoAudioPlayer, type ReleasableExpoAudioPlayer } from './expoAudioCleanup';
import { androidHapticOf } from './haptics';

export const BANNED_LEGACY_SOUNDS = [
  'stroke_attach',
  'mong_joy',
  'sleep_drop',
  'morning_lift',
  'seal_tak',
  'rub_loop',
] as const;
export type BannedLegacySoundId = (typeof BANNED_LEGACY_SOUNDS)[number];

export const V5_AUDIO_CODEC = 'aac-lc' as const;
export const V5_AUDIO_EXT = '.m4a' as const;
export const V5_AUDIO_SAMPLE_RATE_HZ = 48_000 as const;
export const V5_AUDIO_BITRATE_KBPS = 96 as const;
export const V5_AUDIO_TARGET_LUFS = -16 as const;

/** iOS AVAudioSession + Android background focus-timer playback contract */
export const IOS_AUDIO_SESSION_POLICY = {
  playsInSilentModeIOS: true,
  interruptionMode: 'mixWithOthers' as const,
  shouldPlayInBackground: true,
  allowsRecording: false,
} as const;

export const V5_FOLEY_IDS = [
  'soft_wool_pat',
  'gentle_purr_loop',
  'wood_comb_brush',
  'soft_nibble',
  'ceramic_clink',
  'kettle_pour',
  'wood_door_slide',
  'wind_chime_brass',
  'firewood_crackle_loop',
  'pond_ripple_plop',
  'jar_lid_pop',
  'persimmon_cloth',
] as const;
export type V5FoleyId = (typeof V5_FOLEY_IDS)[number];

export type V5AmbientStemId = 'clear' | 'rain' | 'snow' | 'fog' | 'wind';
export type V5FoleyHapticStyle = 'selection' | 'soft' | 'light' | 'medium';
export type V5FoleyAssetRef = number | null;

export interface V5FoleyProvenance {
  readonly sourceLabel: string;
  readonly licenseVerified: string;
  readonly licenseUrl: string;
  readonly sourceWavSha256: string;
  readonly durationSec: number;
  /** Measured via ffmpeg ebur128=peak=true on the bundled AAC-LC .m4a file */
  readonly integratedLufs: number;
  /** Measured via ffmpeg ebur128=peak=true on the bundled AAC-LC .m4a file (strictly <= -1.5 dBTP) */
  readonly truePeakDbtp: number;
}

export interface V5FoleySlot {
  readonly id: V5FoleyId;
  readonly fileName: `${V5FoleyId}.m4a`;
  readonly codec: typeof V5_AUDIO_CODEC;
  readonly sampleRateHz: typeof V5_AUDIO_SAMPLE_RATE_HZ;
  readonly bitrateKbps: typeof V5_AUDIO_BITRATE_KBPS;
  readonly targetLufs: typeof V5_AUDIO_TARGET_LUFS;
  readonly defaultLoop: boolean;
  readonly defaultVolume: number;
  readonly haptic: V5FoleyHapticStyle;
  readonly asset: V5FoleyAssetRef;
  readonly provenance: V5FoleyProvenance;
}

const makeSlot = (
  id: V5FoleyId,
  haptic: V5FoleyHapticStyle,
  defaultLoop: boolean,
  defaultVolume: number,
  asset: V5FoleyAssetRef,
  provenance: V5FoleyProvenance,
): V5FoleySlot => ({
  id,
  fileName: `${id}.m4a`,
  codec: V5_AUDIO_CODEC,
  sampleRateHz: V5_AUDIO_SAMPLE_RATE_HZ,
  bitrateKbps: V5_AUDIO_BITRATE_KBPS,
  targetLufs: V5_AUDIO_TARGET_LUFS,
  defaultLoop,
  defaultVolume,
  haptic,
  asset,
  provenance,
});

export const V5_FOLEY_SLOTS: Readonly<Record<V5FoleyId, V5FoleySlot>> = {
  soft_wool_pat: makeSlot(
    'soft_wool_pat',
    'light',
    false,
    0.7,
    require('../../assets/sounds/v5/soft_wool_pat.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Kenney RPG Audio (OGA CC0)',
      licenseVerified: 'CC0 1.0 Universal',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceWavSha256: '504eb4af03872c114e7c943176b4a6a647365cd042dedf2703ee645c3a1d1c5e',
      durationSec: 0.6,
      integratedLufs: -16.3,
      truePeakDbtp: -1.8,
    },
  ),
  gentle_purr_loop: makeSlot(
    'gentle_purr_loop',
    'soft',
    true,
    0.45,
    require('../../assets/sounds/v5/gentle_purr_loop.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Wikimedia Commons (PD)',
      licenseVerified: 'Public Domain (PD-self / CC0-equivalent)',
      licenseUrl: 'https://commons.wikimedia.org/wiki/File:Purr_(10_sec_loopable).ogg',
      sourceWavSha256: '5e17f09786bf855d8f316a1baa7c2c0f3dfdce09e67c7cf279bfb0206d03098b',
      durationSec: 4.8,
      integratedLufs: -16.0,
      truePeakDbtp: -2.9,
    },
  ),
  wood_comb_brush: makeSlot(
    'wood_comb_brush',
    'selection',
    false,
    0.65,
    require('../../assets/sounds/v5/wood_comb_brush.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Archive.org Red Library (CC0)',
      licenseVerified: 'CC0 1.0 Universal',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceWavSha256: '6d0314318b33e22b735612af55f2aa0cd151485c037e27d34a45647d82a4f008',
      durationSec: 0.95,
      integratedLufs: -16.1,
      truePeakDbtp: -3.8,
    },
  ),
  soft_nibble: makeSlot(
    'soft_nibble',
    'soft',
    false,
    0.72,
    require('../../assets/sounds/v5/soft_nibble.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Archive.org Red Library (CC0)',
      licenseVerified: 'CC0 1.0 Universal',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceWavSha256: '3171aed16614e9db24bee487dcd05f644fd27a64c75c096d7a7498d68ce034c0',
      durationSec: 0.74,
      integratedLufs: -16.4,
      truePeakDbtp: -2.8,
    },
  ),
  ceramic_clink: makeSlot(
    'ceramic_clink',
    'light',
    false,
    0.68,
    require('../../assets/sounds/v5/ceramic_clink.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Archive.org Red Library (CC0)',
      licenseVerified: 'CC0 1.0 Universal',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceWavSha256: 'f85b067e3cb415e33fa6d0a7d2ccc62e88c1a9cd00e23c0a135e978d62a19413',
      durationSec: 0.72,
      integratedLufs: -16.1,
      truePeakDbtp: -3.0,
    },
  ),
  kettle_pour: makeSlot(
    'kettle_pour',
    'soft',
    false,
    0.64,
    require('../../assets/sounds/v5/kettle_pour.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Wikimedia Commons (PD)',
      licenseVerified: 'Public Domain',
      licenseUrl: 'https://commons.wikimedia.org/wiki/File:Boiling_water_being_poured_into_a_mug_for_tea.ogg',
      sourceWavSha256: '17f9796b446f38be37f5ff33df9b011f0e9349c1549c42f71a74244c714cd152',
      durationSec: 2.301,
      integratedLufs: -16.1,
      truePeakDbtp: -2.2,
    },
  ),
  wood_door_slide: makeSlot(
    'wood_door_slide',
    'medium',
    false,
    0.74,
    require('../../assets/sounds/v5/wood_door_slide.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Archive.org SSE Doors (CC0)',
      licenseVerified: 'CC0 1.0 Universal',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceWavSha256: '77dc528e99ad9b1698dc5556e0e50ba4d5144f8562ca874668fce6597b1b92e6',
      durationSec: 1.05,
      integratedLufs: -16.1,
      truePeakDbtp: -2.6,
    },
  ),
  wind_chime_brass: makeSlot(
    'wind_chime_brass',
    'light',
    false,
    0.62,
    require('../../assets/sounds/v5/wind_chime_brass.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Wikimedia Koshi (CC0)',
      licenseVerified: 'CC0 1.0 Universal',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.en',
      sourceWavSha256: 'c361d1828eb7716d1ced8f573c1abb309d79d8d691c274e19337dfcf051495e7',
      durationSec: 2.65,
      integratedLufs: -16.1,
      truePeakDbtp: -3.7,
    },
  ),
  firewood_crackle_loop: makeSlot(
    'firewood_crackle_loop',
    'soft',
    true,
    0.5,
    require('../../assets/sounds/v5/firewood_crackle_loop.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'OpenGameArt PagDev (CC0)',
      licenseVerified: 'CC0 1.0 Universal',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceWavSha256: '14e1c331bca7e2611c24677d8616c471aef6d5b8d628145a9a1e0aa06f66aea5',
      durationSec: 6.0,
      integratedLufs: -16.1,
      truePeakDbtp: -2.2,
    },
  ),
  pond_ripple_plop: makeSlot(
    'pond_ripple_plop',
    'soft',
    false,
    0.66,
    require('../../assets/sounds/v5/pond_ripple_plop.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Archive.org Red Library Water (CC0)',
      licenseVerified: 'CC0 1.0 Universal',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceWavSha256: 'da99d83737504b022ad6e0603f5f1d1d2241db08f7f35fed9db6b3ef79f4b7b5',
      durationSec: 0.755,
      integratedLufs: -16.0,
      truePeakDbtp: -1.7,
    },
  ),
  jar_lid_pop: makeSlot(
    'jar_lid_pop',
    'light',
    false,
    0.72,
    require('../../assets/sounds/v5/jar_lid_pop.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Archive.org Red Library (CC0)',
      licenseVerified: 'CC0 1.0 Universal',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceWavSha256: '25c07336bedd3aa8f4bf44cfdd5d4bf2982c9359354a757a3a372886cdbe4271',
      durationSec: 0.56,
      integratedLufs: -16.8,
      truePeakDbtp: -2.5,
    },
  ),
  persimmon_cloth: makeSlot(
    'persimmon_cloth',
    'selection',
    false,
    0.68,
    require('../../assets/sounds/v5/persimmon_cloth.m4a') as V5FoleyAssetRef,
    {
      sourceLabel: 'Archive.org Red Library (CC0)',
      licenseVerified: 'CC0 1.0 Universal',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceWavSha256: '4ba78a26f1e939845d73b498bf4022b7a81e6251ce0a72bcfc49a4894cc35649',
      durationSec: 0.92,
      integratedLufs: -16.0,
      truePeakDbtp: -3.3,
    },
  ),
};

/** Continuous bundled AAC-LC .m4a weather ASMR stems powering Sarang focus timer & AudioMixerSheet (iOS 2.5.4) */
export const V5_AMBIENT_STEM_ASSETS: Readonly<Record<V5AmbientStemId, V5FoleyAssetRef>> = {
  clear: require('../../assets/sounds/asmr/asmr_eaves_chime.m4a') as V5FoleyAssetRef,
  rain: require('../../assets/sounds/asmr/asmr_eaves_rain.m4a') as V5FoleyAssetRef,
  snow: require('../../assets/sounds/v5/firewood_crackle_loop.m4a') as V5FoleyAssetRef,
  fog: require('../../assets/sounds/asmr/asmr_kettle_tea.m4a') as V5FoleyAssetRef,
  wind: require('../../assets/sounds/asmr/asmr_bamboo_wind.m4a') as V5FoleyAssetRef,
};

export type V5AudioChannel = 'bgm' | 'weather' | 'sfx' | 'haptics';

export interface V5ChannelState {
  readonly muted: boolean;
  readonly volume: number;
}

export type V5MixerState = Readonly<Record<V5AudioChannel, V5ChannelState>>;

const DEFAULT_MIXER_STATE: V5MixerState = {
  bgm: { muted: false, volume: 0.75 },
  weather: { muted: false, volume: 0.65 },
  sfx: { muted: false, volume: 0.8 },
  haptics: { muted: false, volume: 1 },
};

let mixerState: Record<V5AudioChannel, V5ChannelState> = {
  bgm: { ...DEFAULT_MIXER_STATE.bgm },
  weather: { ...DEFAULT_MIXER_STATE.weather },
  sfx: { ...DEFAULT_MIXER_STATE.sfx },
  haptics: { ...DEFAULT_MIXER_STATE.haptics },
};

const runtimeAssetOverrides = new Map<V5FoleyId, V5FoleyAssetRef>();

export interface ManagedAudioPlayerHandle {
  readonly setVolume: (volume: number) => void;
  readonly dispose: () => void;
}

export interface V5FoleyRuntimeAdapters {
  readonly platformOs?: string;
  readonly createManagedPlayer?: (
    asset: V5FoleyAssetRef,
    opts: { volume: number; loop: boolean },
  ) => ManagedAudioPlayerHandle | null;
  readonly playAsset?: (asset: V5FoleyAssetRef, opts: { volume: number; loop: boolean }) => boolean | Promise<boolean>;
  readonly triggerHaptic?: (style: V5FoleyHapticStyle) => void | Promise<void>;
  readonly performAndroidHaptic?: (androidType: string) => void | Promise<void>;
}

let customAdapters: V5FoleyRuntimeAdapters | null = null;
let audioSessionConfigured = false;

const activeLoopPlayers = new Map<V5FoleyId, { handle: ManagedAudioPlayerHandle; baseVolume: number }>();
const activeAmbientPlayers = new Map<V5AmbientStemId, { handle: ManagedAudioPlayerHandle; baseVolume: number }>();
const mixerStateListeners = new Set<(state: V5MixerState) => void>();

export function subscribeMixerState(listener: (state: V5MixerState) => void): () => void {
  mixerStateListeners.add(listener);
  return () => {
    mixerStateListeners.delete(listener);
  };
}

function notifyMixerStateListeners(): void {
  const snapshot = getMixerState();
  for (const listener of mixerStateListeners) {
    try {
      listener(snapshot);
    } catch {
      // ignore listener errors
    }
  }
}

function clampUnit(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

let ambientZoneAttenuation = 1.0;

function syncActivePlayerVolumes(): void {
  const sfxGain = mixerState.sfx.muted ? 0 : mixerState.sfx.volume;
  for (const entry of activeLoopPlayers.values()) {
    try {
      entry.handle.setVolume(clampUnit(entry.baseVolume * sfxGain));
    } catch {
      // ignore already-released player
    }
  }
  const weatherGain = mixerState.weather.muted
    ? 0
    : clampUnit(mixerState.weather.volume * ambientZoneAttenuation);
  for (const entry of activeAmbientPlayers.values()) {
    try {
      entry.handle.setVolume(clampUnit(entry.baseVolume * weatherGain));
    } catch {
      // ignore already-released player
    }
  }
  notifyMixerStateListeners();
}

export function setAmbientZoneAttenuation(multiplier: number): number {
  ambientZoneAttenuation = clampUnit(multiplier);
  syncActivePlayerVolumes();
  return ambientZoneAttenuation;
}

export function getAmbientZoneAttenuation(): number {
  return ambientZoneAttenuation;
}

export function getMixerState(): V5MixerState {
  return {
    bgm: { ...mixerState.bgm },
    weather: { ...mixerState.weather },
    sfx: { ...mixerState.sfx },
    haptics: { ...mixerState.haptics },
  };
}

export function setChannelMuted(channel: V5AudioChannel, muted: boolean): V5MixerState {
  mixerState = {
    ...mixerState,
    [channel]: { ...mixerState[channel], muted: Boolean(muted) },
  };
  syncActivePlayerVolumes();
  return getMixerState();
}

export function setChannelVolume(channel: V5AudioChannel, volume: number): V5MixerState {
  mixerState = {
    ...mixerState,
    [channel]: { ...mixerState[channel], volume: clampUnit(volume) },
  };
  syncActivePlayerVolumes();
  return getMixerState();
}

export function stopFoley(id: V5FoleyId): boolean {
  const existing = activeLoopPlayers.get(id);
  if (!existing) return false;
  activeLoopPlayers.delete(id);
  try {
    existing.handle.dispose();
  } catch {
    // ignore disposal error
  }
  return true;
}

export function stopAllFoley(): number {
  let count = 0;
  for (const id of [...activeLoopPlayers.keys()]) {
    if (stopFoley(id)) count += 1;
  }
  return count;
}

export function getActiveLoopFoleyIds(): readonly V5FoleyId[] {
  return [...activeLoopPlayers.keys()];
}

export function stopAmbientStem(stemId: V5AmbientStemId): boolean {
  const existing = activeAmbientPlayers.get(stemId);
  if (!existing) return false;
  activeAmbientPlayers.delete(stemId);
  try {
    existing.handle.dispose();
  } catch {
    // ignore disposal error
  }
  return true;
}

export function stopAllAmbientStems(): number {
  let count = 0;
  for (const id of [...activeAmbientPlayers.keys()]) {
    if (stopAmbientStem(id)) count += 1;
  }
  return count;
}

export function getActiveAmbientStems(): readonly V5AmbientStemId[] {
  return [...activeAmbientPlayers.keys()];
}

export function resetMixerState(): void {
  stopAllFoley();
  stopAllAmbientStems();
  ambientZoneAttenuation = 1.0;
  mixerState = {
    bgm: { ...DEFAULT_MIXER_STATE.bgm },
    weather: { ...DEFAULT_MIXER_STATE.weather },
    sfx: { ...DEFAULT_MIXER_STATE.sfx },
    haptics: { ...DEFAULT_MIXER_STATE.haptics },
  };
  runtimeAssetOverrides.clear();
  audioSessionConfigured = false;
  notifyMixerStateListeners();
}

export function registerFoleyAssetForRuntime(id: V5FoleyId, asset: V5FoleyAssetRef): void {
  runtimeAssetOverrides.set(id, asset);
}

export function setFoleyRuntimeAdapters(adapters: V5FoleyRuntimeAdapters | null): void {
  customAdapters = adapters;
}

interface ExpoAudioModuleLike {
  setAudioModeAsync?: (mode: Record<string, unknown>) => Promise<void>;
  createAudioPlayer?: (source: number) => {
    loop: boolean;
    volume: number;
    play: () => void;
    pause?: () => void;
    remove?: () => void;
    release?: () => void;
    addListener?: (
      event: 'playbackStatusUpdate',
      cb: (status: { readonly didJustFinish?: boolean }) => void,
    ) => { remove?: () => void } | void;
  };
}

interface ExpoHapticsModuleLike {
  selectionAsync?: () => Promise<void>;
  impactAsync?: (style: string) => Promise<void>;
  performAndroidHapticsAsync?: (type: string) => Promise<void>;
}

function loadOptional<T>(loader: () => T): T | null {
  try {
    return loader();
  } catch {
    return null;
  }
}

function detectPlatformOs(): string {
  if (customAdapters?.platformOs) return customAdapters.platformOs;
  const rn = loadOptional<{ Platform?: { OS?: string } }>(() => require('react-native'));
  return typeof rn?.Platform?.OS === 'string' ? rn.Platform.OS : 'ios';
}

export async function configureIosAudioSession(): Promise<boolean> {
  if (audioSessionConfigured) return true;
  const audioMod = loadOptional<ExpoAudioModuleLike>(() => require('expo-audio') as ExpoAudioModuleLike);
  if (!audioMod?.setAudioModeAsync) return false;
  try {
    await audioMod.setAudioModeAsync({
      playsInSilentMode: IOS_AUDIO_SESSION_POLICY.playsInSilentModeIOS,
      interruptionMode: IOS_AUDIO_SESSION_POLICY.interruptionMode,
      shouldPlayInBackground: IOS_AUDIO_SESSION_POLICY.shouldPlayInBackground,
      allowsRecording: IOS_AUDIO_SESSION_POLICY.allowsRecording,
    });
    audioSessionConfigured = true;
    return true;
  } catch {
    return false;
  }
}

async function fireHapticSafe(style: V5FoleyHapticStyle): Promise<void> {
  if (mixerState.haptics.muted || mixerState.haptics.volume <= 0) return;

  const os = detectPlatformOs();
  const mappedHaptic =
    style === 'selection'
      ? ({ kind: 'selection' } as const)
      : ({ kind: 'impact', style } as const);

  if (os === 'android') {
    const androidType = androidHapticOf(mappedHaptic);
    if (customAdapters?.performAndroidHaptic) {
      try {
        await customAdapters.performAndroidHaptic(androidType);
      } catch {
        // Never throw on haptic failure
      }
      return;
    }
    const hapticsMod = loadOptional<ExpoHapticsModuleLike>(() => require('expo-haptics') as ExpoHapticsModuleLike);
    if (hapticsMod?.performAndroidHapticsAsync) {
      try {
        await hapticsMod.performAndroidHapticsAsync(androidType);
      } catch {
        // OS touch feedback disabled; never throw
      }
      return;
    }
  }

  if (customAdapters?.triggerHaptic) {
    try {
      await customAdapters.triggerHaptic(style);
    } catch {
      // Never throw on haptic failure
    }
    return;
  }

  const hapticsMod = loadOptional<ExpoHapticsModuleLike>(() => require('expo-haptics') as ExpoHapticsModuleLike);
  if (!hapticsMod) return;
  try {
    if (style === 'selection' && hapticsMod.selectionAsync) {
      await hapticsMod.selectionAsync();
    } else if (hapticsMod.impactAsync) {
      await hapticsMod.impactAsync(style);
    }
  } catch {
    // OS quiet/low-power mode may block haptics; never throw
  }
}

async function createNativeManagedPlayer(
  asset: V5FoleyAssetRef,
  opts: { volume: number; loop: boolean },
  onOneshotFinished?: () => void,
): Promise<ManagedAudioPlayerHandle | null> {
  if (asset === null) return null;

  if (customAdapters?.createManagedPlayer) {
    try {
      return customAdapters.createManagedPlayer(asset, opts);
    } catch {
      return null;
    }
  }

  const audioMod = loadOptional<ExpoAudioModuleLike>(() => require('expo-audio') as ExpoAudioModuleLike);
  if (!audioMod?.createAudioPlayer) return null;

  try {
    await configureIosAudioSession();
    const player = audioMod.createAudioPlayer(asset);
    player.loop = opts.loop;
    player.volume = clampUnit(opts.volume);
    let disposed = false;
    let sub: { remove?: () => void } | void;
    const dispose = () => {
      if (disposed) return;
      disposed = true;
      try {
        sub?.remove?.();
      } catch {
        // ignore listener cleanup error
      }
      try {
        player.volume = 0;
        player.pause?.();
      } catch {
        // ignore pause error
      }
      disposeExpoAudioPlayer(player as unknown as ReleasableExpoAudioPlayer);
    };

    if (!opts.loop && player.addListener) {
      sub = player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          dispose();
          onOneshotFinished?.();
        }
      });
    }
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
 * Play a v5 soft CC0 foley sound cleanly.
 * - Always resolves to boolean (true = audio played, false = muted, missing asset, or headless Node env).
 * - Looping foleys are tracked in `activeLoopPlayers`; re-invoking the same ID disposes the previous player first (C-03).
 */
export async function playFoley(
  id: V5FoleyId,
  opts?: { readonly volume?: number; readonly loop?: boolean },
): Promise<boolean> {
  const slot = V5_FOLEY_SLOTS[id];
  if (!slot) return false;

  await fireHapticSafe(slot.haptic);

  if (mixerState.sfx.muted || mixerState.sfx.volume <= 0) {
    return false;
  }

  const asset = runtimeAssetOverrides.has(id) ? (runtimeAssetOverrides.get(id) ?? null) : slot.asset;
  if (asset === null) {
    return false;
  }

  const baseVolume = clampUnit(opts?.volume ?? slot.defaultVolume);
  const effectiveVolume = clampUnit(baseVolume * mixerState.sfx.volume);
  const loop = opts?.loop ?? slot.defaultLoop;

  // Dispose any existing player for this ID before starting a new one (prevents ExoPlayer/MediaSession leak)
  stopFoley(id);

  if (customAdapters?.playAsset && !customAdapters.createManagedPlayer) {
    try {
      return Boolean(await customAdapters.playAsset(asset, { volume: effectiveVolume, loop }));
    } catch {
      return false;
    }
  }

  const handle = await createNativeManagedPlayer(asset, { volume: effectiveVolume, loop });
  if (!handle) return false;

  if (loop) {
    activeLoopPlayers.set(id, { handle, baseVolume });
  }
  return true;
}

/**
 * Starts a continuous background weather ASMR loop (for Sarang focus timer & AudioMixerSheet — iOS 2.5.4).
 * Re-calling for an already-active stem disposes the previous player cleanly first.
 */
export async function startAmbientStem(
  stemId: V5AmbientStemId,
  baseVolume = 0.55,
): Promise<boolean> {
  const asset = V5_AMBIENT_STEM_ASSETS[stemId];
  if (!asset) return false;

  stopAmbientStem(stemId);
  const safeBase = clampUnit(baseVolume);
  const effectiveVolume = mixerState.weather.muted
    ? 0
    : clampUnit(safeBase * mixerState.weather.volume * ambientZoneAttenuation);
  const handle = await createNativeManagedPlayer(asset, { volume: effectiveVolume, loop: true });
  if (!handle) return false;
  activeAmbientPlayers.set(stemId, { handle, baseVolume: safeBase });
  return true;
}
