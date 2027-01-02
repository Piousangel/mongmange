import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BANNED_LEGACY_SOUNDS,
  IOS_AUDIO_SESSION_POLICY,
  V5_AUDIO_BITRATE_KBPS,
  V5_AUDIO_CODEC,
  V5_AUDIO_EXT,
  V5_AUDIO_SAMPLE_RATE_HZ,
  V5_AUDIO_TARGET_LUFS,
  V5_FOLEY_IDS,
  V5_FOLEY_SLOTS,
  getMixerState,
  playFoley,
  registerFoleyAssetForRuntime,
  resetMixerState,
  setChannelMuted,
  setChannelVolume,
  setFoleyRuntimeAdapters,
  type V5AudioChannel,
} from '../src/audio/v5FoleyRegistry';

const MOBILE_ROOT = path.resolve(__dirname, '..');
const SOUNDS_DIR = path.join(MOBILE_ROOT, 'assets/sounds');
const V5_SOUNDS_DIR = path.join(SOUNDS_DIR, 'v5');
const SRC_DIR = path.join(MOBILE_ROOT, 'src');
const FOLEY_REGISTRY_PATH = path.join(SRC_DIR, 'audio/v5FoleyRegistry.ts');

function walkSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === '__tests__') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSourceFiles(full, out);
    else if (/\.(ts|tsx|json)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe('v5.0 Task 1 — Legacy Synth WAV Wipe & 12-Pack CC0 Foley Registry', () => {
  beforeEach(() => {
    resetMixerState();
    setFoleyRuntimeAdapters(null);
  });

  it('permanently deletes all 6 banned legacy synth WAV files from assets/sounds/', () => {
    expect(BANNED_LEGACY_SOUNDS).toEqual([
      'stroke_attach',
      'mong_joy',
      'sleep_drop',
      'morning_lift',
      'seal_tak',
      'rub_loop',
    ]);
    const remaining = BANNED_LEGACY_SOUNDS.filter((id) =>
      existsSync(path.join(SOUNDS_DIR, `${id}.wav`)),
    );
    expect(remaining).toEqual([]);
  });

  it('leaves zero references to any banned legacy sound ID anywhere in apps/mobile/src/', () => {
    const pattern = new RegExp(`\\b(${BANNED_LEGACY_SOUNDS.join('|')})\\b`);
    const hits: string[] = [];

    for (const file of walkSourceFiles(SRC_DIR)) {
      const content = readFileSync(file, 'utf8');
      if (path.resolve(file) === path.resolve(FOLEY_REGISTRY_PATH)) {
        // Guard constant itself is allowed in v5FoleyRegistry.ts, but no .wav paths or require() calls
        expect(content).not.toMatch(/\.wav/);
        expect(content).not.toMatch(/require\([^)]*(?:stroke_attach|mong_joy|sleep_drop|morning_lift|seal_tak|rub_loop)/);
        continue;
      }
      if (pattern.test(content)) {
        hits.push(path.relative(MOBILE_ROOT, file));
      }
    }

    expect(hits).toEqual([]);
  });

  it('bundles and binds 12/12 real-world CC0 AAC-LC (.m4a, 48kHz 96kbps -16 LUFS) foley files with provenance metadata', () => {
    expect(V5_AUDIO_CODEC).toBe('aac-lc');
    expect(V5_AUDIO_EXT).toBe('.m4a');
    expect(V5_AUDIO_SAMPLE_RATE_HZ).toBe(48_000);
    expect(V5_AUDIO_BITRATE_KBPS).toBe(96);
    expect(V5_AUDIO_TARGET_LUFS).toBe(-16);

    expect(V5_FOLEY_IDS).toEqual([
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
    ]);

    for (const id of V5_FOLEY_IDS) {
      const slot = V5_FOLEY_SLOTS[id];
      const diskPath = path.join(V5_SOUNDS_DIR, `${id}.m4a`);
      expect(existsSync(diskPath), `${id}.m4a must exist on disk`).toBe(true);
      expect(statSync(diskPath).size, `${id}.m4a must be non-empty`).toBeGreaterThan(2_000);

      expect(slot.id).toBe(id);
      expect(slot.codec).toBe('aac-lc');
      expect(slot.fileName).toBe(`${id}.m4a`);
      expect(slot.asset).toBeTruthy();
      expect(slot.provenance.licenseVerified).toMatch(/CC0|Public Domain/i);
      expect(slot.provenance.sourceWavSha256).toMatch(/^[a-f0-9]{64}$/);
      expect(slot.provenance.integratedLufs).toBeGreaterThanOrEqual(-17);
      expect(slot.provenance.integratedLufs).toBeLessThanOrEqual(-15);
    }
  });

  it('resolves playFoley cleanly (never throws) with haptic fallback even if an asset slot is null or runtime is headless', async () => {
    const hapticSpy = vi.fn();
    setFoleyRuntimeAdapters({ triggerHaptic: hapticSpy });

    // Headless Node without expo-audio still resolves cleanly to boolean + triggers haptic
    const played = await playFoley('soft_nibble');
    expect(typeof played).toBe('boolean');
    expect(played).toBe(false);
    expect(hapticSpy).toHaveBeenCalledTimes(1);

    // Explicit null runtime override still resolves cleanly to false
    registerFoleyAssetForRuntime('soft_nibble', null);
    expect(await playFoley('soft_nibble')).toBe(false);
    expect(hapticSpy).toHaveBeenCalledTimes(2);
  });

  it('respects 4-channel (bgm/weather/sfx/haptics) mute & volume guards independently with real bound .m4a assets', async () => {
    const playSpy = vi.fn(() => true);
    const hapticSpy = vi.fn();
    setFoleyRuntimeAdapters({ playAsset: playSpy, triggerHaptic: hapticSpy });

    // Unmuted: plays real bound .m4a asset + haptic
    expect(await playFoley('soft_nibble', { volume: 0.8 })).toBe(true);
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(hapticSpy).toHaveBeenCalledTimes(1);

    // Mute sfx only: audio blocked, haptic still allowed
    setChannelMuted('sfx', true);
    expect(await playFoley('soft_nibble')).toBe(false);
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(hapticSpy).toHaveBeenCalledTimes(2);

    // Unmute sfx, mute haptics: audio plays, haptic blocked
    setChannelMuted('sfx', false);
    setChannelMuted('haptics', true);
    expect(await playFoley('soft_nibble')).toBe(true);
    expect(playSpy).toHaveBeenCalledTimes(2);
    expect(hapticSpy).toHaveBeenCalledTimes(2);

    // Verify all 4 channels track mute and clamped volume
    const channels: V5AudioChannel[] = ['bgm', 'weather', 'sfx', 'haptics'];
    for (const ch of channels) {
      setChannelMuted(ch, true);
      setChannelVolume(ch, 0.42);
    }
    const st = getMixerState();
    for (const ch of channels) {
      expect(st[ch].muted).toBe(true);
      expect(st[ch].volume).toBeCloseTo(0.42, 4);
    }
  });

  it('enforces iOS parallel launch audio contract: playsInSilentModeIOS=true and UIBackgroundModes=["audio"]', () => {
    expect(IOS_AUDIO_SESSION_POLICY.playsInSilentModeIOS).toBe(true);
    expect(IOS_AUDIO_SESSION_POLICY.shouldPlayInBackground).toBe(true);
    expect(IOS_AUDIO_SESSION_POLICY.allowsRecording).toBe(false);

    const appJson = JSON.parse(readFileSync(path.join(MOBILE_ROOT, 'app.json'), 'utf8')) as {
      expo?: {
        ios?: { infoPlist?: { UIBackgroundModes?: string[] } };
        plugins?: unknown[];
      };
    };
    expect(appJson.expo?.ios?.infoPlist?.UIBackgroundModes).toContain('audio');
    const audioPlugin = (appJson.expo?.plugins ?? []).find(
      (p) => Array.isArray(p) && p[0] === 'expo-audio',
    ) as [string, { enableBackgroundPlayback?: boolean; microphonePermission?: boolean }] | undefined;
    expect(audioPlugin?.[1]?.enableBackgroundPlayback).toBe(true);
    expect(audioPlugin?.[1]?.microphonePermission).toBe(false);
  });
});
