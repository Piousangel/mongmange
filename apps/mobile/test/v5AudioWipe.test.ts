import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BANNED_LEGACY_SOUNDS,
  IOS_AUDIO_SESSION_POLICY,
  V5_AMBIENT_STEM_ASSETS,
  V5_AUDIO_BITRATE_KBPS,
  V5_AUDIO_CODEC,
  V5_AUDIO_EXT,
  V5_AUDIO_SAMPLE_RATE_HZ,
  V5_AUDIO_TARGET_LUFS,
  V5_FOLEY_IDS,
  V5_FOLEY_SLOTS,
  getActiveAmbientStems,
  getActiveLoopFoleyIds,
  getMixerState,
  playFoley,
  registerFoleyAssetForRuntime,
  resetMixerState,
  setChannelMuted,
  setChannelVolume,
  setFoleyRuntimeAdapters,
  startAmbientStem,
  stopAllAmbientStems,
  stopAllFoley,
  stopAmbientStem,
  stopFoley,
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

describe('v5.0 Task 1 + R2 — Legacy Synth WAV Wipe, 12-Pack CC0 Foley, Loop Cleanup & Continuous Background ASMR', () => {
  beforeEach(() => {
    stopAllFoley();
    stopAllAmbientStems();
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

  it('bundles 12/12 CC0 AAC-LC .m4a foley assets with TP <= -1.5 dBTP, provenance metadata, and PROVENANCE.md (H-01, L-03)', () => {
    expect(V5_AUDIO_CODEC).toBe('aac-lc');
    expect(V5_AUDIO_EXT).toBe('.m4a');
    expect(V5_AUDIO_SAMPLE_RATE_HZ).toBe(48_000);
    expect(V5_AUDIO_BITRATE_KBPS).toBe(96);
    expect(V5_AUDIO_TARGET_LUFS).toBe(-16);

    const provenanceDocPath = path.join(V5_SOUNDS_DIR, 'PROVENANCE.md');
    expect(existsSync(provenanceDocPath)).toBe(true);
    const provenanceDoc = readFileSync(provenanceDocPath, 'utf8');

    for (const id of V5_FOLEY_IDS) {
      const slot = V5_FOLEY_SLOTS[id];
      const diskPath = path.join(V5_SOUNDS_DIR, `${id}.m4a`);
      expect(existsSync(diskPath), `${id}.m4a must exist on disk`).toBe(true);
      expect(statSync(diskPath).size, `${id}.m4a must be non-empty`).toBeGreaterThan(2_000);
      expect(provenanceDoc).toContain(`${id}.m4a`);

      expect(slot.asset).toBeTruthy();
      expect(slot.provenance.licenseVerified).toMatch(/CC0|Public Domain/i);
      expect(slot.provenance.sourceWavSha256).toMatch(/^[a-f0-9]{64}$/);
      expect(slot.provenance.integratedLufs).toBeGreaterThanOrEqual(-17.0);
      expect(slot.provenance.integratedLufs).toBeLessThanOrEqual(-15.5);
      expect(slot.provenance.truePeakDbtp).toBeLessThanOrEqual(-1.5);
    }
  });

  it('tracks and disposes looping foley players cleanly via stopFoley / stopAllFoley and prevents duplicate leaks (C-03)', async () => {
    const disposedIds: number[] = [];
    let seq = 0;
    setFoleyRuntimeAdapters({
      createManagedPlayer: () => {
        const myId = ++seq;
        return {
          setVolume: () => undefined,
          dispose: () => {
            disposedIds.push(myId);
          },
        };
      },
    });

    // Starting gentle_purr_loop registers an active loop handle
    expect(await playFoley('gentle_purr_loop', { loop: true })).toBe(true);
    expect(getActiveLoopFoleyIds()).toEqual(['gentle_purr_loop']);

    // Re-triggering the same loop ID disposes player #1 BEFORE creating player #2
    expect(await playFoley('gentle_purr_loop', { loop: true })).toBe(true);
    expect(disposedIds).toEqual([1]);
    expect(getActiveLoopFoleyIds()).toEqual(['gentle_purr_loop']);

    // Explicit stopFoley disposes player #2
    expect(stopFoley('gentle_purr_loop')).toBe(true);
    expect(disposedIds).toEqual([1, 2]);
    expect(getActiveLoopFoleyIds()).toEqual([]);

    // stopAllFoley clears multiple active loops cleanly
    await playFoley('gentle_purr_loop', { loop: true });
    await playFoley('firewood_crackle_loop', { loop: true });
    expect([...getActiveLoopFoleyIds()].sort()).toEqual(['firewood_crackle_loop', 'gentle_purr_loop']);
    expect(stopAllFoley()).toBe(2);
    expect(getActiveLoopFoleyIds()).toEqual([]);
    expect(disposedIds).toEqual([1, 2, 3, 4]);
  });

  it('manages continuous background ASMR/BGM loops for iOS 2.5.4 compliance with volume sync and full cleanup (H-02)', async () => {
    const volumeLog: Array<{ id: string; vol: number }> = [];
    const disposed: string[] = [];

    expect(V5_AMBIENT_STEM_ASSETS.rain).toBeTruthy();
    expect(V5_AMBIENT_STEM_ASSETS.wind).toBeTruthy();
    expect(V5_AMBIENT_STEM_ASSETS.snow).toBeTruthy();
    expect(V5_AMBIENT_STEM_ASSETS.clear).toBeTruthy();
    expect(V5_AMBIENT_STEM_ASSETS.fog).toBeTruthy();

    setFoleyRuntimeAdapters({
      createManagedPlayer: (_asset, opts) => {
        const tag = `${opts.loop ? 'loop' : 'one'}:${Math.round(opts.volume * 100)}`;
        return {
          setVolume: (v) => volumeLog.push({ id: tag, vol: v }),
          dispose: () => disposed.push(tag),
        };
      },
    });

    expect(await startAmbientStem('rain')).toBe(true);
    expect(await startAmbientStem('wind')).toBe(true);
    expect([...getActiveAmbientStems()].sort()).toEqual(['rain', 'wind']);

    // Muting weather channel immediately drops active ambient stem volume to 0
    setChannelMuted('weather', true);
    expect(volumeLog.some((entry) => entry.vol === 0)).toBe(true);

    // Stopping single stem and then all stems disposes every native player
    expect(stopAmbientStem('rain')).toBe(true);
    expect(getActiveAmbientStems()).toEqual(['wind']);
    expect(stopAllAmbientStems()).toBe(1);
    expect(getActiveAmbientStems()).toEqual([]);
    expect(disposed).toHaveLength(2);
  });

  it('routes Android haptics through performAndroidHapticsAsync for parity with backend.ts (M-06)', async () => {
    const androidCalls: string[] = [];
    setFoleyRuntimeAdapters({
      platformOs: 'android',
      performAndroidHaptic: (androidType) => {
        androidCalls.push(androidType);
      },
    });

    await playFoley('wood_door_slide', { loop: false });
    expect(androidCalls).toHaveLength(1);
    expect(androidCalls[0]!.length).toBeGreaterThan(0);
  });

  it('resolves playFoley cleanly with 4-channel mute guards and enforces iOS audio policy', async () => {
    const playSpy = vi.fn(() => true);
    const hapticSpy = vi.fn();
    setFoleyRuntimeAdapters({ playAsset: playSpy, triggerHaptic: hapticSpy });

    expect(await playFoley('soft_nibble', { volume: 0.8 })).toBe(true);
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(hapticSpy).toHaveBeenCalledTimes(1);

    setChannelMuted('sfx', true);
    expect(await playFoley('soft_nibble')).toBe(false);
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(hapticSpy).toHaveBeenCalledTimes(2);

    setChannelMuted('sfx', false);
    setChannelMuted('haptics', true);
    expect(await playFoley('soft_nibble')).toBe(true);
    expect(playSpy).toHaveBeenCalledTimes(2);
    expect(hapticSpy).toHaveBeenCalledTimes(2);

    registerFoleyAssetForRuntime('soft_nibble', null);
    expect(await playFoley('soft_nibble')).toBe(false);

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
  });
});
