// v5.0 Clean Foley Audio Registry (Android + iOS parallel launch)
// - Permanently replaces banned legacy synth WAVs with soft CC0 real-world foley slots.
// - Universal codec standard: AAC-LC (.m4a), 48 kHz, -16 LUFS (native on iOS AVAudioSession & Android ExoPlayer).
// - Until CC0 audition .m4a assets arrive from 뭉실단-리드, missing slots resolve cleanly as silent no-op (false) + gentle expo-haptics (never throws, never synthesizes oscillators).
import { disposeExpoAudioPlayer, type ReleasableExpoAudioPlayer } from './expoAudioCleanup';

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

export type V5FoleyHapticStyle = 'selection' | 'soft' | 'light' | 'medium';

export interface V5FoleySlot {
  readonly id: V5FoleyId;
  readonly fileName: `${V5FoleyId}.m4a`;
  readonly codec: typeof V5_AUDIO_CODEC;
  readonly sampleRateHz: typeof V5_AUDIO_SAMPLE_RATE_HZ;
  readonly targetLufs: typeof V5_AUDIO_TARGET_LUFS;
  readonly defaultLoop: boolean;
  readonly defaultVolume: number;
  readonly haptic: V5FoleyHapticStyle;
  /** Metro static asset id once CC0 audition .m4a pack drops in; null = silent no-op + haptic */
  readonly asset: number | null;
}

const makeSlot = (
  id: V5FoleyId,
  haptic: V5FoleyHapticStyle,
  defaultLoop = false,
  defaultVolume = 0.72,
): V5FoleySlot => ({
  id,
  fileName: `${id}.m4a`,
  codec: V5_AUDIO_CODEC,
  sampleRateHz: V5_AUDIO_SAMPLE_RATE_HZ,
  targetLufs: V5_AUDIO_TARGET_LUFS,
  defaultLoop,
  defaultVolume,
  haptic,
  asset: null,
});

export const V5_FOLEY_SLOTS: Readonly<Record<V5FoleyId, V5FoleySlot>> = {
  soft_wool_pat: makeSlot('soft_wool_pat', 'light', false, 0.7),
  gentle_purr_loop: makeSlot('gentle_purr_loop', 'soft', true, 0.45),
  wood_comb_brush: makeSlot('wood_comb_brush', 'selection', false, 0.65),
  soft_nibble: makeSlot('soft_nibble', 'soft', false, 0.72),
  ceramic_clink: makeSlot('ceramic_clink', 'light', false, 0.68),
  kettle_pour: makeSlot('kettle_pour', 'soft', false, 0.64),
  wood_door_slide: makeSlot('wood_door_slide', 'medium', false, 0.74),
  wind_chime_brass: makeSlot('wind_chime_brass', 'light', false, 0.62),
  firewood_crackle_loop: makeSlot('firewood_crackle_loop', 'soft', true, 0.5),
  pond_ripple_plop: makeSlot('pond_ripple_plop', 'soft', false, 0.66),
  jar_lid_pop: makeSlot('jar_lid_pop', 'light', false, 0.72),
  persimmon_cloth: makeSlot('persimmon_cloth', 'selection', false, 0.68),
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

const runtimeAssetOverrides = new Map<V5FoleyId, number | null>();

export interface V5FoleyRuntimeAdapters {
  readonly playAsset?: (asset: number, opts: { volume: number; loop: boolean }) => boolean | Promise<boolean>;
  readonly triggerHaptic?: (style: V5FoleyHapticStyle) => void | Promise<void>;
}

let customAdapters: V5FoleyRuntimeAdapters | null = null;
let audioSessionConfigured = false;

function clampUnit(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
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
  return getMixerState();
}

export function setChannelVolume(channel: V5AudioChannel, volume: number): V5MixerState {
  mixerState = {
    ...mixerState,
    [channel]: { ...mixerState[channel], volume: clampUnit(volume) },
  };
  return getMixerState();
}

export function resetMixerState(): void {
  mixerState = {
    bgm: { ...DEFAULT_MIXER_STATE.bgm },
    weather: { ...DEFAULT_MIXER_STATE.weather },
    sfx: { ...DEFAULT_MIXER_STATE.sfx },
    haptics: { ...DEFAULT_MIXER_STATE.haptics },
  };
  runtimeAssetOverrides.clear();
  audioSessionConfigured = false;
}

export function registerFoleyAssetForRuntime(id: V5FoleyId, asset: number | null): void {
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
}

function loadOptional<T>(loader: () => T): T | null {
  try {
    return loader();
  } catch {
    return null;
  }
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

/**
 * Play a v5 soft foley sound cleanly.
 * - Always resolves to boolean (true = audio asset played, false = muted or placeholder pending CC0 .m4a drop-in).
 * - Never throws and never falls back to synthetic buzz/fart oscillators.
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

  const effectiveVolume = clampUnit((opts?.volume ?? slot.defaultVolume) * mixerState.sfx.volume);
  const loop = opts?.loop ?? slot.defaultLoop;

  if (customAdapters?.playAsset) {
    try {
      return Boolean(await customAdapters.playAsset(asset, { volume: effectiveVolume, loop }));
    } catch {
      return false;
    }
  }

  const audioMod = loadOptional<ExpoAudioModuleLike>(() => require('expo-audio') as ExpoAudioModuleLike);
  if (!audioMod?.createAudioPlayer) return false;

  try {
    await configureIosAudioSession();
    const player = audioMod.createAudioPlayer(asset);
    player.loop = loop;
    player.volume = effectiveVolume;
    if (!loop && player.addListener) {
      const sub = player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          sub?.remove?.();
          disposeExpoAudioPlayer(player as unknown as ReleasableExpoAudioPlayer);
        }
      });
    }
    player.play();
    return true;
  } catch {
    return false;
  }
}
