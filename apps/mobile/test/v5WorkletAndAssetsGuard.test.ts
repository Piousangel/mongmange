import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const MOBILE_ROOT = path.resolve(__dirname, '..');
const V5_SRC_DIR = path.join(MOBILE_ROOT, 'src', 'v5');
const V5_ASSETS_DIR = path.join(MOBILE_ROOT, 'assets', 'v5-hanok');

function collectTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectTsFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      out.push(full);
    }
  }
  return out.sort();
}

describe('v5.0 Runtime Safety & 36-Asset Production Pack Guards (C1 · C2 · 3-Layer Hanok)', () => {
  it('C1: enforces explicit worklet directive AND verified Babel worklet transform on EVERY useSafeAnimatedStyle call in src/v5', () => {
    const files = collectTsFiles(V5_SRC_DIR);
    expect(files.length).toBeGreaterThan(0);

    const req = createRequire(path.join(MOBILE_ROOT, 'package.json'));
    const babel = req('@babel/core') as {
      transformSync: (
        code: string,
        opts: Record<string, unknown>,
      ) => { readonly code?: string | null } | null;
    };

    const callRegex = /useSafeAnimatedStyle\s*\(\s*\([^)]*\)\s*=>\s*(\{[\s\S]{0,80}|[^\n]{0,40})/g;
    let totalCalls = 0;
    const violations: string[] = [];

    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      const rel = path.relative(MOBILE_ROOT, file);
      let fileCalls = 0;
      let match: RegExpExecArray | null;
      callRegex.lastIndex = 0;

      while ((match = callRegex.exec(src)) !== null) {
        fileCalls += 1;
        totalCalls += 1;
        const snippet = match[1] ?? '';
        const hasWorkletDirective = /^\{\s*['"]worklet['"]\s*;/.test(snippet);
        if (!hasWorkletDirective) {
          violations.push(`${rel}: missing 'worklet'; directive in useSafeAnimatedStyle callback -> ${snippet.slice(0, 40)}`);
        }
      }

      if (fileCalls > 0) {
        const transformed = babel.transformSync(src, {
          filename: file,
          presets: [['babel-preset-expo', { reanimated: true }]],
        });
        const outCode = transformed?.code ?? '';
        const workletCount = (outCode.match(/__workletHash/g) ?? []).length;
        if (workletCount < fileCalls) {
          violations.push(
            `${rel}: Babel transformed only ${workletCount}/${fileCalls} useSafeAnimatedStyle callbacks into worklets`,
          );
        }
      }
    }

    expect(totalCalls).toBeGreaterThanOrEqual(7);
    expect(violations).toEqual([]);
  });

  it('C2: enforces .runOnJS(true) on createSafePanGesture in gestureSafe.ts', () => {
    const gestureSafePath = path.join(V5_SRC_DIR, 'components', 'gestureSafe.ts');
    const src = readFileSync(gestureSafePath, 'utf8');
    expect(src).toContain('runOnJS(true)');
    expect(src).toMatch(/readonly\s+runOnJS\??\s*:/);
  });

  it('verifies all 36 production WebP assets + window_mask_polygons.json match manifest SHA-256 with zero QA sheets bundled', () => {
    const manifestPath = path.join(V5_ASSETS_DIR, 'MANIFEST-V5-PRODUCTION-PACK.json');
    const polyPath = path.join(V5_ASSETS_DIR, 'window_mask_polygons.json');
    expect(existsSync(manifestPath)).toBe(true);
    expect(existsSync(polyPath)).toBe(true);

    // QA contact sheets must NEVER be bundled into the app assets folder
    expect(existsSync(path.join(V5_ASSETS_DIR, 'V5-7ZONES-CONTACT-SHEET.png'))).toBe(false);
    expect(existsSync(path.join(V5_ASSETS_DIR, 'V5-PROPS-AND-5FRIENDS-CONTACT-SHEET.png'))).toBe(false);

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      readonly summary: { readonly total_webp_assets: number; readonly indoor_rain_leak_pixels: number };
      readonly auxiliary_files: { readonly window_mask_polygons: { readonly sha256: string } };
      readonly assets: ReadonlyArray<{
        readonly path: string;
        readonly bytes: number;
        readonly sha256: string;
      }>;
    };

    expect(manifest.summary.total_webp_assets).toBe(36);
    expect(manifest.summary.indoor_rain_leak_pixels).toBe(0);
    expect(manifest.assets).toHaveLength(36);

    let totalBytes = 0;
    for (const entry of manifest.assets) {
      const fullPath = path.join(V5_ASSETS_DIR, entry.path);
      expect(existsSync(fullPath)).toBe(true);
      const buf = readFileSync(fullPath);
      expect(buf.length).toBe(entry.bytes);
      const sha = createHash('sha256').update(buf).digest('hex');
      expect(sha).toBe(entry.sha256);
      totalBytes += buf.length;
    }

    // 3.68 MiB actual, well under 5 MiB ceiling
    expect(totalBytes).toBeLessThan(5 * 1024 * 1024);

    const polySha = createHash('sha256').update(readFileSync(polyPath)).digest('hex');
    expect(polySha).toBe(manifest.auxiliary_files.window_mask_polygons.sha256);
  });

  it('verifies v5HanokAssets.ts binds all 36 WebP assets, 3-layer indoor sandwich, and forbids horizontal flip on friend sprites', async () => {
    const assetsModulePath = path.join(V5_SRC_DIR, 'v5HanokAssets.ts');
    expect(existsSync(assetsModulePath)).toBe(true);

    const assetsSrc = readFileSync(assetsModulePath, 'utf8');
    const manifest = JSON.parse(
      readFileSync(path.join(V5_ASSETS_DIR, 'MANIFEST-V5-PRODUCTION-PACK.json'), 'utf8'),
    ) as { readonly assets: ReadonlyArray<{ readonly path: string }> };

    // Every single one of the 36 manifest WebP paths must be statically required in v5HanokAssets.ts
    for (const entry of manifest.assets) {
      expect(assetsSrc).toContain(entry.path);
    }

    // Verify 3-layer sandwich ordering in HanokEstateScreen.tsx (L0 -> SkiaWeatherLayer -> L1)
    const estateSrc = readFileSync(path.join(V5_SRC_DIR, 'HanokEstateScreen.tsx'), 'utf8');
    const idxL0 = estateSrc.indexOf('hanok-layer-l0');
    const idxWeather = estateSrc.indexOf('<SkiaWeatherLayer');
    const idxL1 = estateSrc.indexOf('hanok-layer-l1');
    expect(idxL0).toBeGreaterThan(-1);
    expect(idxWeather).toBeGreaterThan(idxL0);
    expect(idxL1).toBeGreaterThan(idxWeather);

    // Art Lock: Poksom / friend sprites must NEVER be horizontally flipped via scaleX: -1
    const charSrc = readFileSync(path.join(V5_SRC_DIR, 'components', 'DioramaCharacter.tsx'), 'utf8');
    expect(charSrc).not.toMatch(/scaleX\s*:\s*-1/);
    expect(charSrc).toContain('getFriendSpriteSpec');
  });

  it('C2 runtime & 36-asset runtime helpers: configureSafePanGesture invokes runOnJS(true) and cover projection clamps inside viewport', async () => {
    const { configureSafePanGesture } = await import('../src/v5/components/gestureSafe');
    const calls: string[] = [];
    const spyBuilder = {
      runOnJS: (enabled: boolean) => {
        calls.push(`runOnJS:${String(enabled)}`);
        return spyBuilder;
      },
      minDistance: (d: number) => {
        calls.push(`minDistance:${d}`);
        return spyBuilder;
      },
      activeOffsetX: () => {
        calls.push('activeOffsetX');
        return spyBuilder;
      },
      failOffsetY: () => {
        calls.push('failOffsetY');
        return spyBuilder;
      },
      onUpdate: () => {
        calls.push('onUpdate');
        return spyBuilder;
      },
      onEnd: () => {
        calls.push('onEnd');
        return spyBuilder;
      },
    };
    configureSafePanGesture(spyBuilder, {
      minDistance: 24,
      activeOffsetX: [-24, 24],
      failOffsetY: [-18, 18],
      onUpdate: () => undefined,
      onEnd: () => undefined,
    });
    expect(calls[0]).toBe('runOnJS:true');
    expect(calls).toContain('minDistance:24');
    expect(calls).toContain('onUpdate');
    expect(calls).toContain('onEnd');

    const {
      V5_FRIEND_SPRITES,
      V5_PROP_SOURCES,
      V5_ZONE_BACKDROPS,
      getPersimmonStageSource,
      getTteokStageSource,
      getZoneWeatherWindowRect,
    } = await import('../src/v5/v5HanokAssets');

    expect(Object.keys(V5_ZONE_BACKDROPS)).toHaveLength(7);
    expect(Object.keys(V5_PROP_SOURCES)).toHaveLength(16);
    expect(Object.keys(V5_FRIEND_SPRITES)).toHaveLength(5);
    for (const spec of Object.values(V5_FRIEND_SPRITES)) {
      expect(spec.allowHorizontalFlip).toBe(false);
    }

    // Distinct 4-stage interactive props
    expect(new Set([0, 1, 2, 3].map((b) => JSON.stringify(getTteokStageSource(b as 0 | 1 | 2 | 3)))).size).toBe(4);
    expect(new Set([1, 2, 3, 4].map((s) => JSON.stringify(getPersimmonStageSource(s as 1 | 2 | 3 | 4)))).size).toBe(4);

    // Cover-projected window rects stay strictly inside viewport for all 4 cutout zones
    for (const zoneId of ['maru', 'kitchen', 'sarang', 'gate'] as const) {
      for (const [w, h] of [
        [360, 780],
        [412, 915],
        [1080, 2340],
      ] as const) {
        const rect = getZoneWeatherWindowRect(zoneId, w, h);
        expect(rect).toBeDefined();
        expect(rect!.x).toBeGreaterThanOrEqual(0);
        expect(rect!.y).toBeGreaterThanOrEqual(0);
        expect(rect!.width).toBeGreaterThan(0);
        expect(rect!.height).toBeGreaterThan(0);
        expect(rect!.x + rect!.width).toBeLessThanOrEqual(w);
        expect(rect!.y + rect!.height).toBeLessThanOrEqual(h);
      }
    }
    expect(getZoneWeatherWindowRect('yard', 360, 780)).toBeUndefined();
    expect(getZoneWeatherWindowRect('jars', 360, 780)).toBeUndefined();
    expect(getZoneWeatherWindowRect('pond', 360, 780)).toBeUndefined();
  });

  it('verifies Wave A 18/18 multi-pose WebP sprites SHA-256, static require bindings, baseline_y_px=464, allowHorizontalFlip=false, and zero QA sheets bundled', async () => {
    const manifestPath = path.join(V5_ASSETS_DIR, 'MANIFEST-V5-5FRIENDS-MULTIPOSE.json');
    expect(existsSync(manifestPath)).toBe(true);

    // QA contact sheets & raw PNGs must NEVER be bundled into the app assets folder
    expect(existsSync(path.join(V5_ASSETS_DIR, 'multipose', 'WAVE-A-MULTIPOSE-QA-SHEET.png'))).toBe(false);
    expect(existsSync(path.join(V5_ASSETS_DIR, 'multipose', 'WAVE-A-BASELINE-STABILITY-SHEET.png'))).toBe(false);
    expect(existsSync(path.join(V5_ASSETS_DIR, 'multipose', 'png_512'))).toBe(false);

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      readonly runtime_spec: {
        readonly sprite_count: number;
        readonly total_webp_bytes: number;
        readonly baseline_y_px: number;
        readonly anchor: { readonly x: number; readonly y: number };
        readonly allowHorizontalFlip: boolean;
      };
      readonly sprites: ReadonlyArray<{
        readonly char_id: string;
        readonly pose_id: string;
        readonly webp_path: string;
        readonly webp_bytes: number;
        readonly webp_sha256: string;
        readonly baseline_y_px: number;
        readonly anchor: { readonly x: number; readonly y: number };
        readonly allowHorizontalFlip: boolean;
      }>;
    };

    expect(manifest.runtime_spec.sprite_count).toBe(18);
    expect(manifest.runtime_spec.baseline_y_px).toBe(464);
    expect(manifest.runtime_spec.anchor).toEqual({ x: 0.5, y: 0.90625 });
    expect(manifest.runtime_spec.allowHorizontalFlip).toBe(false);
    expect(manifest.sprites).toHaveLength(18);

    const poseSlotsSrc = readFileSync(path.join(V5_SRC_DIR, 'motion', 'characterPoseSlots.ts'), 'utf8');
    let totalBytes = 0;

    for (const sprite of manifest.sprites) {
      const rel = sprite.webp_path.replace(/^mobile_webp\//, 'multipose/');
      const fullPath = path.join(V5_ASSETS_DIR, rel);
      expect(existsSync(fullPath), `missing multipose sprite ${rel}`).toBe(true);
      const buf = readFileSync(fullPath);
      expect(buf.length).toBe(sprite.webp_bytes);
      const sha = createHash('sha256').update(buf).digest('hex');
      expect(sha).toBe(sprite.webp_sha256);
      expect(sprite.baseline_y_px).toBe(464);
      expect(sprite.anchor).toEqual({ x: 0.5, y: 0.90625 });
      expect(sprite.allowHorizontalFlip).toBe(false);
      // Every single one of the 18 multipose WebP files must be statically required in characterPoseSlots.ts
      expect(poseSlotsSrc).toContain(rel);
      totalBytes += buf.length;
    }

    expect(totalBytes).toBe(manifest.runtime_spec.total_webp_bytes);
    expect(totalBytes).toBe(426842);

    // Ensure DioramaCharacter uses fadeDuration={0} for zero-flicker pose switching and never flips horizontally
    const charSrc = readFileSync(path.join(V5_SRC_DIR, 'components', 'DioramaCharacter.tsx'), 'utf8');
    expect(charSrc).toContain('fadeDuration={0}');
    expect(charSrc).not.toMatch(/scaleX\s*:\s*-1/);
  });
});
