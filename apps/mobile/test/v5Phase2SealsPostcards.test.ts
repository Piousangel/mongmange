import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('../src/audio/v5BgmRegistry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/audio/v5BgmRegistry')>();
  return {
    ...actual,
    playBgmTrack: vi.fn(async () => true),
    stopBgmTrack: vi.fn(() => true),
  };
});

vi.mock('../src/audio/v5FoleyRegistry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/audio/v5FoleyRegistry')>();
  return {
    ...actual,
    playFoley: vi.fn(async () => false),
    startAmbientStem: vi.fn(async () => true),
    stopAmbientStem: vi.fn(() => true),
    stopAllAmbientStems: vi.fn(() => 0),
  };
});

vi.mock('../src/ui/motion/reanimatedSafe', () => ({
  REANIMATED_RUNTIME_AVAILABLE: true,
  ReanimatedView: ({ children, testID, style }: Record<string, unknown>) =>
    React.createElement(
      'div',
      {
        'data-testid': testID as string | undefined,
        style: Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : (style as React.CSSProperties),
      },
      children as React.ReactNode,
    ),
  useSafeSharedValue: <T,>(initial: T) => ({ value: initial }),
  useSafeAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
  safeWithSpring: <T,>(toValue: T) => toValue,
  safeWithTiming: <T,>(toValue: T) => toValue,
  safeWithRepeat: <T,>(anim: T) => anim,
  safeCancelAnimation: () => undefined,
}));

vi.mock('../src/ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => null,
}));

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 32, left: 0, right: 0 }),
}));

vi.mock('react-native', () => {
  const mk =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) =>
      React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-resize-mode': rest.resizeMode as string | undefined,
          style: Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : (style as React.CSSProperties),
        },
        children as React.ReactNode,
      );
  return {
    Image: mk('img'),
    View: mk('div'),
    Text: mk('span'),
    TextInput: mk('input'),
    Pressable: mk('button'),
    ScrollView: mk('div'),
    StatusBar: mk('meta'),
    StyleSheet: { create: <T,>(s: T) => s, absoluteFillObject: {} },
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
  };
});

import { HanokEstateScreen } from '../src/v5/HanokEstateScreen';
import { getEntitlementState } from '../src/v5/entitlements';
import { containsObscureHanja } from '../src/v5/lexicon';
import { migrateV42ToV5 } from '../src/v5/migration';
import { STORY_BEATS_30D } from '../src/v5/storyContent30d';
import { advanceStory } from '../src/v5/storyEngine';
import {
  V5_DEFERRED_OUTING_POSTCARDS,
  V5_OUTING_POSTCARD_SLOTS,
  V5_PHASE2_MEMORY_SEALS,
  V5_PHASE2_OUTING_POSTCARDS,
  getOutingPostcardSlotByDay,
  getPhase2SealByDay,
  getPhase2SealById,
  resolvePostcardVisualForDay,
} from '../src/v5/v5Phase2Assets';

const MOBILE_ROOT = path.resolve(__dirname, '..');
const V5_ASSETS_DIR = path.join(MOBILE_ROOT, 'assets', 'v5-hanok');
const SEALS_DIR = path.join(V5_ASSETS_DIR, 'seals');
const POSTCARDS_DIR = path.join(V5_ASSETS_DIR, 'postcards');

const LEGACY_ALIAS_RE = /서실|낙관|다과|보자기\s*여정|온로|오우|첨우|부드미|먹동이|솔방울|도토리군|구름이/;
const CANON_FRIEND_IDS = new Set(['mongmang', 'poksom', 'jolgu', 'ppogwin', 'dotolryeong']);

function collectAllFilesRecursive(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectAllFilesRecursive(full, out);
    else out.push(full);
  }
  return out;
}

describe('v5.0 Phase 2 Commit 2 (item:885) — Memory Seals #13~#18 & Gate Outing Postcards (4 Delivered + 2 Deferred Fallback)', () => {
  it('bundles ONLY mobile WebP files for 6 seals + 4 postcards matching manifest SHA-256 with ZERO PNGs or QA contact sheets', () => {
    const manifestPath = path.join(V5_ASSETS_DIR, 'MANIFEST-V5-PHASE2-SEALS-POSTCARDS.json');
    expect(existsSync(manifestPath)).toBe(true);

    // Zero PNGs or QA contact sheets anywhere inside assets/v5-hanok/
    const allAssetFiles = collectAllFilesRecursive(V5_ASSETS_DIR);
    expect(allAssetFiles.filter((f) => f.toLowerCase().endsWith('.png'))).toEqual([]);
    expect(existsSync(path.join(V5_ASSETS_DIR, 'V5-PHASE2-SEALS-POSTCARDS-CONTACT-SHEET.png'))).toBe(false);

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      readonly mobile_runtime_webp_total_bytes: number;
      readonly memory_seals: ReadonlyArray<{
        readonly slot: number;
        readonly id: string;
        readonly title_ko: string;
        readonly day: number;
        readonly allowHorizontalFlip: boolean;
        readonly webp_bytes: number;
        readonly webp_sha256: string;
      }>;
      readonly gate_outing_postcards: ReadonlyArray<{
        readonly id: string;
        readonly day: number;
        readonly title_ko: string;
        readonly allowHorizontalFlip: boolean;
        readonly webp_bytes: number;
        readonly webp_sha256: string;
      }>;
    };

    expect(manifest.memory_seals).toHaveLength(6);
    expect(manifest.gate_outing_postcards).toHaveLength(4);
    expect(existsSync(SEALS_DIR)).toBe(true);
    expect(existsSync(POSTCARDS_DIR)).toBe(true);

    let totalBytes = 0;

    for (const s of manifest.memory_seals) {
      const diskPath = path.join(SEALS_DIR, `${s.id}.webp`);
      expect(existsSync(diskPath), `${s.id}.webp must exist`).toBe(true);
      const buf = readFileSync(diskPath);
      expect(buf.length).toBe(s.webp_bytes);
      expect(createHash('sha256').update(buf).digest('hex')).toBe(s.webp_sha256);
      totalBytes += buf.length;

      const spec = getPhase2SealById(s.id as typeof V5_PHASE2_MEMORY_SEALS[number]['id']);
      expect(spec.slot).toBe(s.slot);
      expect(spec.day).toBe(s.day);
      expect(spec.titleKo).toBe(s.title_ko);
      expect(spec.allowHorizontalFlip).toBe(false);
      expect(spec.source).toBeTruthy();
      expect(spec.webpSha256).toBe(s.webp_sha256);
      expect(spec.webpBytes).toBe(s.webp_bytes);
    }

    for (const p of manifest.gate_outing_postcards) {
      const diskPath = path.join(POSTCARDS_DIR, `${p.id}.webp`);
      expect(existsSync(diskPath), `${p.id}.webp must exist`).toBe(true);
      const buf = readFileSync(diskPath);
      expect(buf.length).toBe(p.webp_bytes);
      expect(createHash('sha256').update(buf).digest('hex')).toBe(p.webp_sha256);
      totalBytes += buf.length;

      const slot = getOutingPostcardSlotByDay(p.day);
      expect(slot).not.toBeNull();
      expect(slot?.status).toBe('delivered');
      if (slot?.status === 'delivered') {
        expect(slot.id).toBe(p.id);
        expect(slot.titleKo).toBe(p.title_ko);
        expect(slot.allowHorizontalFlip).toBe(false);
        expect(slot.source).toBeTruthy();
        expect(slot.webpSha256).toBe(p.webp_sha256);
        expect(slot.webpBytes).toBe(p.webp_bytes);
        for (const ch of slot.characters) {
          expect(CANON_FRIEND_IDS.has(ch)).toBe(true);
        }
      }
    }

    expect(totalBytes).toBe(manifest.mobile_runtime_webp_total_bytes);

    // Static Metro require() bindings & zero horizontal flip in v5Phase2Assets.ts
    const assetsSrc = readFileSync(path.join(MOBILE_ROOT, 'src/v5/v5Phase2Assets.ts'), 'utf8');
    expect(assetsSrc).not.toMatch(/scaleX\s*:\s*-1/);
    for (const s of manifest.memory_seals) {
      expect(assetsSrc).toContain(`assets/v5-hanok/seals/${s.id}.webp`);
    }
    for (const p of manifest.gate_outing_postcards) {
      expect(assetsSrc).toContain(`assets/v5-hanok/postcards/${p.id}.webp`);
    }
  });

  it('enforces allowHorizontalFlip: false, Easy Everyday Korean 100%, 0 Hanja, 0 legacy aliases across all seals and postcards', () => {
    expect(V5_PHASE2_MEMORY_SEALS).toHaveLength(6);
    expect(V5_PHASE2_OUTING_POSTCARDS).toHaveLength(4);
    expect(V5_DEFERRED_OUTING_POSTCARDS).toHaveLength(2);
    expect(V5_OUTING_POSTCARD_SLOTS).toHaveLength(6);

    for (const seal of V5_PHASE2_MEMORY_SEALS) {
      expect(seal.allowHorizontalFlip).toBe(false);
      for (const text of [seal.titleKo, seal.motifKo, seal.albumLineKo]) {
        expect(text.length).toBeGreaterThan(0);
        expect(containsObscureHanja(text)).toBe(false);
        expect(LEGACY_ALIAS_RE.test(text)).toBe(false);
        expect(text).not.toMatch(/[!！]/);
      }
    }

    for (const card of V5_OUTING_POSTCARD_SLOTS) {
      expect(card.allowHorizontalFlip).toBe(false);
      const texts =
        card.status === 'delivered'
          ? [card.titleKo, card.captionKo]
          : [card.titleKo, card.fallbackCaptionKo];
      for (const text of texts) {
        expect(text.length).toBeGreaterThan(0);
        expect(containsObscureHanja(text)).toBe(false);
        expect(LEGACY_ALIAS_RE.test(text)).toBe(false);
        expect(text).not.toMatch(/[!！]/);
      }
    }
  });

  it('binds seals #13~#18 and 4 delivered + 2 deferred postcard slots cleanly into Act II~IV 30-day story engine', () => {
    const expectedMilestones = [
      { day: 10, sealId: 'seal_13_hotteok_steam', postcardId: 'postcard_day10_ondol_hotteok', delivered: true },
      { day: 14, sealId: 'seal_14_velvet_ribbon', postcardId: 'postcard_day14_velvet_ribbon_gate', delivered: true },
      { day: 18, sealId: 'seal_15_chestnut_acorn', postcardId: 'postcard_day18_spring_cherry_wall', delivered: true },
      { day: 21, sealId: 'seal_16_warm_teacup', postcardId: 'postcard_day21_yuja_tea_warmth', delivered: false },
      { day: 25, sealId: 'seal_17_cozy_blanket_hill', postcardId: 'postcard_day25_mist_pond_morning', delivered: false },
      { day: 30, sealId: 'seal_18_five_star_tangerine', postcardId: 'postcard_day30_moonlight_banquet', delivered: true },
    ] as const;

    const keyEnt = getEntitlementState({ hanokKey: true });
    const freeEnt = getEntitlementState({ hanokKey: false });
    const baseMs = Date.UTC(2027, 0, 10, 12, 0, 0);

    for (const m of expectedMilestones) {
      const template = STORY_BEATS_30D.find((b) => b.day === m.day);
      expect(template?.memorySealId).toBe(m.sealId);
      expect(template?.outingPostcardId).toBe(m.postcardId);
      expect(getPhase2SealByDay(m.day)?.id).toBe(m.sealId);

      const seeded = {
        ...migrateV42ToV5({ dayCount: m.day }),
        storyProgress: {
          currentDay: m.day,
          completedBeatIds: [],
          seenBobusangVisit: true,
          lastAdvanceMs: 0,
        },
      };

      const res = advanceStory(seeded, baseMs + m.day * 86_400_000, keyEnt);
      expect(res.beat?.memorySealId).toBe(m.sealId);
      expect(res.beat?.outingPostcardId).toBe(m.postcardId);
      expect(res.nextState.stamps).toContain(m.sealId);

      // Free tier on Act II~IV serves Act I side-loop and does NOT prematurely unlock Act II~IV seals
      const freeRes = advanceStory(seeded, baseMs + m.day * 86_400_000, freeEnt);
      expect(freeRes.beat?.isSideLoop).toBe(true);
      expect(freeRes.beat?.memorySealId).toBeUndefined();
      expect(freeRes.nextState.stamps).not.toContain(m.sealId);

      const visual = resolvePostcardVisualForDay(m.day);
      expect(visual).not.toBeNull();
      expect(visual?.allowHorizontalFlip).toBe(false);
      expect(visual?.seal.id).toBe(m.sealId);
      if (m.delivered) {
        expect(visual?.kind).toBe('postcard');
        if (visual?.kind === 'postcard') {
          expect(visual.source).toBeTruthy();
        }
      } else {
        expect(visual?.kind).toBe('seal_preview_fallback');
        if (visual?.kind === 'seal_preview_fallback') {
          expect(visual.source).toBeNull();
          expect(visual.sealSource).toBeTruthy();
          expect(visual.fallbackZoneBackdrop).toBeTruthy();
        }
      }
    }
  });

  it('renders delivered postcards (Day 10/30) and graceful seal-preview fallback (Day 21/25) in Story Modal with ZERO solid placeholder boxes', () => {
    const keyEnt = getEntitlementState({ hanokKey: true });

    const renderStoryForDay = (day: number): string => {
      const state = {
        ...migrateV42ToV5({ dayCount: day }),
        storyProgress: {
          currentDay: day,
          completedBeatIds: [],
          seenBobusangVisit: true,
          lastAdvanceMs: 0,
        },
      };
      return renderToStaticMarkup(
        React.createElement(HanokEstateScreen, {
          initialZone: 'maru',
          initialPanel: 'story',
          initialState: state,
          entitlements: keyEnt,
        }),
      );
    };

    const day10Html = renderStoryForDay(10);
    expect(day10Html).toContain('data-testid="story-memory-seal-seal_13_hotteok_steam"');
    expect(day10Html).toContain('data-testid="story-outing-postcard-postcard_day10_ondol_hotteok"');
    expect(day10Html).toContain('호떡 김');
    expect(day10Html).toContain('겨울 마루 호떡 나들이');

    const day21Html = renderStoryForDay(21);
    expect(day21Html).toContain('data-testid="story-memory-seal-seal_16_warm_teacup"');
    expect(day21Html).toContain('data-testid="story-postcard-fallback-day21"');
    expect(day21Html).toContain('따끈한 찻잔');
    expect(day21Html).toContain('유자차 온기 나들이');
    expect(day21Html).not.toContain('#6F5846');

    const day25Html = renderStoryForDay(25);
    expect(day25Html).toContain('data-testid="story-memory-seal-seal_17_cozy_blanket_hill"');
    expect(day25Html).toContain('data-testid="story-postcard-fallback-day25"');
    expect(day25Html).toContain('포근한 이불산');
    expect(day25Html).toContain('안개 아침 연못 나들이');
    expect(day25Html).not.toContain('#6F5846');

    const day30Html = renderStoryForDay(30);
    expect(day30Html).toContain('data-testid="story-memory-seal-seal_18_five_star_tangerine"');
    expect(day30Html).toContain('data-testid="story-outing-postcard-postcard_day30_moonlight_banquet"');
    expect(day30Html).toContain('다섯 별 귤탑');
    expect(day30Html).toContain('서른 날 달빛 잔치');
  });

  it('M-2: renders all 4 delivered 9:16 vertical outing postcards with non-cropped portrait framing (aspectRatio 9/16 + resizeMode="contain", zero height:180 cover crop)', () => {
    const keyEnt = getEntitlementState({ hanokKey: true });

    for (const day of [10, 14, 18, 30] as const) {
      const state = {
        ...migrateV42ToV5({ dayCount: day }),
        storyProgress: {
          currentDay: day,
          completedBeatIds: [],
          seenBobusangVisit: true,
          lastAdvanceMs: 0,
        },
      };
      const html = renderToStaticMarkup(
        React.createElement(HanokEstateScreen, {
          initialZone: 'maru',
          initialPanel: 'story',
          initialState: state,
          entitlements: keyEnt,
        }),
      );

      // Must render dedicated portrait postcard image with resizeMode="contain" & 9:16 aspectRatio (0px crop!)
      const imgMatch = html.match(/<img[^>]*data-testid="story-outing-postcard-image"[^>]*>/);
      expect(imgMatch, `Day ${day} must expose story-outing-postcard-image`).not.toBeNull();
      const imgTag = imgMatch![0];
      expect(imgTag).toContain('data-resize-mode="contain"');
      expect(imgTag).not.toContain('data-resize-mode="cover"');
      expect(imgTag).not.toContain('height:180px');
      expect(imgTag).toContain('aspect-ratio:0.5625');
    }
  });

  it('L-2: syncVisibleStoryBeatSeal records milestone memorySealId consistently when story modal opens and ignores Act I side-loops', async () => {
    const estateMod = (await import('../src/v5/HanokEstateScreen')) as unknown as {
      syncVisibleStoryBeatSeal?: (
        state: ReturnType<typeof migrateV42ToV5>,
        beat: ReturnType<typeof advanceStory>['beat'],
      ) => ReturnType<typeof migrateV42ToV5>;
    };
    expect(typeof estateMod.syncVisibleStoryBeatSeal).toBe('function');

    const keyEnt = getEntitlementState({ hanokKey: true });
    const freeEnt = getEntitlementState({ hanokKey: false });
    const day10Seed = {
      ...migrateV42ToV5({ dayCount: 10 }),
      storyProgress: {
        currentDay: 10,
        completedBeatIds: [],
        seenBobusangVisit: true,
        lastAdvanceMs: 0,
      },
    };

    const keyBeat = advanceStory(day10Seed, Date.UTC(2027, 0, 20), keyEnt).beat;
    const synced = estateMod.syncVisibleStoryBeatSeal!(day10Seed, keyBeat);
    expect(synced.stamps).toContain('seal_13_hotteok_steam');
    // Idempotent when already unlocked (returns same state reference -> zero redundant writes)
    expect(estateMod.syncVisibleStoryBeatSeal!(synced, keyBeat)).toBe(synced);

    // Free Act I side-loop must NOT grant Act II-IV seal
    const freeBeat = advanceStory(day10Seed, Date.UTC(2027, 0, 20), freeEnt).beat;
    const freeSynced = estateMod.syncVisibleStoryBeatSeal!(day10Seed, freeBeat);
    expect(freeSynced).toBe(day10Seed);
    expect(freeSynced.stamps).not.toContain('seal_13_hotteok_steam');
  });

  it('Cold-Eye p2-03 P0: fits full 9:16 outing postcard with explicit <=240px height cap, exact 9:16 portrait dimensions, rounded bordered frame, and >=90% modal maxHeight (0px bottom clip)', () => {
    const keyEnt = getEntitlementState({ hanokKey: true });
    for (const day of [10, 14, 18, 30] as const) {
      const state = {
        ...migrateV42ToV5({ dayCount: day }),
        storyProgress: {
          currentDay: day,
          completedBeatIds: [],
          seenBobusangVisit: true,
          lastAdvanceMs: 0,
        },
      };
      const html = renderToStaticMarkup(
        React.createElement(HanokEstateScreen, {
          initialZone: 'maru',
          initialPanel: 'story',
          initialState: state,
          entitlements: keyEnt,
        }),
      );

      // Modal card must give >= 90% vertical height budget so seal + 9:16 postcard render without clipping
      const modalCardMatch = html.match(/<div[^>]*data-testid="hanok-story-card"[^>]*>/);
      expect(modalCardMatch).not.toBeNull();
      const maxHMatch = modalCardMatch![0].match(/max-height:(\d+)%/);
      expect(maxHMatch, 'hanok-story-card must declare percentage max-height').not.toBeNull();
      expect(Number(maxHMatch![1])).toBeGreaterThanOrEqual(90);

      // Postcard image must declare explicit compact height (200..240px) & exact 9:16 width with resizeMode="contain"
      const imgMatch = html.match(/<img[^>]*data-testid="story-outing-postcard-image"[^>]*>/);
      expect(imgMatch).not.toBeNull();
      const imgTag = imgMatch![0];
      const hMatch = imgTag.match(/(?:^|[;"])height:(\d+)px/);
      const wMatch = imgTag.match(/(?:^|[;"])width:(\d+)px/);
      expect(hMatch, 'story-outing-postcard-image must have explicit height').not.toBeNull();
      expect(wMatch, 'story-outing-postcard-image must have explicit width').not.toBeNull();
      const h = Number(hMatch![1]);
      const w = Number(wMatch![1]);
      expect(h).toBeGreaterThanOrEqual(200);
      expect(h).toBeLessThanOrEqual(240);
      expect(Math.abs(w / h - 9 / 16)).toBeLessThan(0.01);
      expect(imgTag).toContain('data-resize-mode="contain"');
      expect(imgTag).toContain('align-self:center');

      // Rounded bordered frame wraps all 4 corners cleanly
      const frameMatch = html.match(/<div[^>]*data-testid="story-outing-postcard-frame"[^>]*>/);
      expect(frameMatch, 'story-outing-postcard-frame must wrap postcard image').not.toBeNull();
      expect(frameMatch![0]).toContain('border-radius:');
      expect(frameMatch![0]).toContain('border-width:');
    }
  });

  it('Cold-Eye p2-03 P1: enforces Korean batchim particle agreement (이/가, 을/를, 과/와, 은/는) across all 30 story beats, side-loops, and zone descriptions (0 typos like 폭솜가)', async () => {
    const copyMod = (await import('../src/i18n/v5Copy')) as unknown as {
      hasKoreanBatchim?: (word: string) => boolean;
      withKoreanParticle?: (word: string, withBatchim: string, withoutBatchim: string) => string;
      V5_STORY_BEATS_COPY: ReadonlyArray<{ readonly day: number; readonly buildBodyKo: (tags: {
        closestFriend: 'poksom' | 'jolgu' | 'ppogwin' | 'dotolryeong';
        favoriteSnack: 'honey_sirutteok' | 'yuja_tea' | 'roasted_sweet_potato' | 'gotgam';
        favoriteWeather: 'clear' | 'rain' | 'snow' | 'fog' | 'wind';
        focusHours: number;
        completedTrips: readonly string[];
      }) => string }>;
      V5_ACT1_SIDE_LOOPS_COPY: ReadonlyArray<{ readonly buildBodyKo: (tags: {
        closestFriend: 'poksom' | 'jolgu' | 'ppogwin' | 'dotolryeong';
        favoriteSnack: 'honey_sirutteok' | 'yuja_tea' | 'roasted_sweet_potato' | 'gotgam';
        favoriteWeather: 'clear' | 'rain' | 'snow' | 'fog' | 'wind';
        focusHours: number;
        completedTrips: readonly string[];
      }) => string }>;
      formatKeyPreviewDescription: (zoneLabelKo: string) => string;
      HANOK_LEXICON: Record<string, string>;
    };

    expect(typeof copyMod.hasKoreanBatchim).toBe('function');
    expect(typeof copyMod.withKoreanParticle).toBe('function');
    expect(copyMod.withKoreanParticle!('폭솜', '이', '가')).toBe('폭솜이');
    expect(copyMod.withKoreanParticle!('도톨령', '이', '가')).toBe('도톨령이');
    expect(copyMod.withKoreanParticle!('뽀귄', '이', '가')).toBe('뽀귄이');
    expect(copyMod.withKoreanParticle!('졸구', '이', '가')).toBe('졸구가');
    expect(copyMod.withKoreanParticle!('몽망이', '이', '가')).toBe('몽망이가');
    expect(copyMod.withKoreanParticle!('유자차', '을', '를')).toBe('유자차를');
    expect(copyMod.withKoreanParticle!('꿀시루떡', '을', '를')).toBe('꿀시루떡을');

    const badParticleRe = /폭솜가|뽀귄가|도톨령가|졸구이|폭솜와|뽀귄와|도톨령와|졸구과|유자차을|군고구마을|꿀시루떡를|곶감를/;
    const friends = ['poksom', 'jolgu', 'ppogwin', 'dotolryeong'] as const;
    const snacks = ['honey_sirutteok', 'yuja_tea', 'roasted_sweet_potato', 'gotgam'] as const;
    const weathers = ['clear', 'rain', 'snow', 'fog', 'wind'] as const;

    for (const friend of friends) {
      for (const snack of snacks) {
        const tags = {
          closestFriend: friend,
          favoriteSnack: snack,
          favoriteWeather: weathers[0],
          focusHours: 2,
          completedTrips: [] as readonly string[],
        };
        for (const beat of copyMod.V5_STORY_BEATS_COPY) {
          const text = beat.buildBodyKo(tags);
          expect(text, `Day ${beat.day} (${friend}/${snack}) had invalid Korean particle: ${text}`).not.toMatch(
            badParticleRe,
          );
        }
        for (const loop of copyMod.V5_ACT1_SIDE_LOOPS_COPY) {
          const text = loop.buildBodyKo(tags);
          expect(text, `SideLoop (${friend}/${snack}) had invalid Korean particle: ${text}`).not.toMatch(
            badParticleRe,
          );
        }
      }
    }

    // Zone key preview descriptions must also obey 은/는
    expect(copyMod.formatKeyPreviewDescription(copyMod.HANOK_LEXICON.zoneMaru!)).toContain('대청마루는');
    expect(copyMod.formatKeyPreviewDescription(copyMod.HANOK_LEXICON.zoneKitchen!)).toContain('부엌과 아궁이는');
    expect(copyMod.formatKeyPreviewDescription(copyMod.HANOK_LEXICON.zoneJars!)).toContain('장독대와 텃밭은');
  });
});
