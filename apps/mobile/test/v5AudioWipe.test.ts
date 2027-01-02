import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BANNED_LEGACY_SOUNDS,
  IOS_AUDIO_SESSION_POLICY,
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

describe('v5.0 Task 1 — Legacy Synth WAV Wipe & Clean Foley Registry', () => {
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

  it('defines all 12 soft foley slots on universal AAC-LC (.m4a) 48kHz -16 LUFS contract', () => {
    expect(V5_AUDIO_CODEC).toBe('aac-lc');
    expect(V5_AUDIO_EXT).toBe('.m4a');
    expect(V5_AUDIO_SAMPLE_RATE_HZ).toBe(48_000);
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
      expect(slot.id).toBe(id);
      expect(slot.codec).toBe('aac-lc');
      expect(slot.fileName).toBe(`${id}.m4a`);
      expect(slot.fileName.endsWith('.m4a')).toBe(true);
    }
  });

  it('resolves playFoley cleanly to false (never throws) while CC0 audition .m4a assets are pending, with haptic fallback', async () => {
    const hapticSpy = vi.fn();
    setFoleyRuntimeAdapters({ triggerHaptic: hapticSpy });

    const played = await playFoley('soft_nibble');
    expect(typeof played).toBe('boolean');
    expect(played).toBe(false);
    expect(hapticSpy).toHaveBeenCalledTimes(1);
  });

  it('respects 4-channel (bgm/weather/sfx/haptics) mute & volume guards independently', async () => {
    const playSpy = vi.fn(() => true);
    const hapticSpy = vi.fn();
    setFoleyRuntimeAdapters({ playAsset: playSpy, triggerHaptic: hapticSpy });
    registerFoleyAssetForRuntime('soft_nibble', 9901);

    // Unmuted: plays audio + haptic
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
