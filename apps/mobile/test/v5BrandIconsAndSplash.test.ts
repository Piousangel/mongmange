import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const MOBILE_ROOT = path.resolve(__dirname, '..');
const BRAND_DIR = path.join(MOBILE_ROOT, 'assets', 'brand-v5');
const SPLASH_BG = '#4D372A';

const EXPECTED_BRAND_ASSETS = [
  {
    file: 'ios_appicon_1024.png',
    width: 1024,
    height: 1024,
    colorType: 2, // opaque RGB (alpha 0)
    hasAlpha: false,
    sha256: 'e4d296381d2f4a58a6b1d4a3225fb4a8a18f7c9b942d7aa9337f21cdc56a4234',
  },
  {
    file: 'android_adaptive_foreground.png',
    width: 1024,
    height: 1024,
    colorType: 6, // RGBA
    hasAlpha: true,
    sha256: '285aed66070ca9d3fa7a3143fd3a3319cb8ff46bf49474ec9fc5e89f07dd3fc8',
  },
  {
    file: 'android_adaptive_background.png',
    width: 1024,
    height: 1024,
    colorType: 2, // opaque RGB
    hasAlpha: false,
    sha256: '56df199a0dc17ff26a6f8087f5042b1559ee3363901e7db91897317a5474a0b8',
  },
  {
    file: 'android_adaptive_monochrome.png',
    width: 1024,
    height: 1024,
    colorType: 6, // RGBA
    hasAlpha: true,
    sha256: '7c08d0675429d4024377cafb708719b42aad19f1058466daa0b960b63e519195',
  },
  {
    file: 'splash_mark_1024.png',
    width: 1024,
    height: 1024,
    colorType: 6, // RGBA
    hasAlpha: true,
    sha256: 'cec3d805a0c29ca58ef088b5d209f3c03ab2ae9727a310afe15f2bdb8dbab8ec',
  },
] as const;

function parsePngMeta(buf: Buffer) {
  expect(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
  expect(buf.subarray(12, 16).toString('ascii')).toBe('IHDR');
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const colorType = buf[25];
  let hasTrns = false;
  let off = 8;
  while (off + 12 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString('ascii');
    if (type === 'tRNS') hasTrns = true;
    if (type === 'IEND') break;
    off += 12 + len;
  }
  return { width, height, colorType, hasAlpha: colorType === 4 || colorType === 6 || hasTrns };
}

describe('Wave B Store-Grade Brand Icons & Splash (#4D372A)', () => {
  const appJson = JSON.parse(readFileSync(path.join(MOBILE_ROOT, 'app.json'), 'utf8')) as {
    expo: {
      icon: string;
      splash: { image: string; resizeMode: string; backgroundColor: string };
      ios: {
        splash: {
          image: string;
          resizeMode: string;
          backgroundColor: string;
          dark: { image: string; backgroundColor: string };
        };
      };
      android: {
        adaptiveIcon: {
          foregroundImage: string;
          backgroundImage: string;
          monochromeImage: string;
          backgroundColor: string;
        };
        splash: {
          image: string;
          resizeMode: string;
          backgroundColor: string;
          dark: { image: string; backgroundColor: string };
        };
      };
      plugins: unknown[];
    };
  };

  it('verifies all 5 master PNGs in assets/brand-v5/ match exact SHA-256, 1024x1024 dimensions, and iOS RGB alpha=0', () => {
    for (const spec of EXPECTED_BRAND_ASSETS) {
      const fullPath = path.join(BRAND_DIR, spec.file);
      expect(existsSync(fullPath), `missing ${spec.file}`).toBe(true);
      const buf = readFileSync(fullPath);
      const sha = createHash('sha256').update(buf).digest('hex');
      expect(sha, `SHA-256 mismatch for ${spec.file}`).toBe(spec.sha256);
      const meta = parsePngMeta(buf);
      expect(meta.width, `${spec.file} width`).toBe(spec.width);
      expect(meta.height, `${spec.file} height`).toBe(spec.height);
      expect(meta.colorType, `${spec.file} colorType`).toBe(spec.colorType);
      expect(meta.hasAlpha, `${spec.file} hasAlpha`).toBe(spec.hasAlpha);
    }
  });

  it('wires app.json icon, Android adaptiveIcon, iOS/Android splash (#4D372A, contain), and withBrandSplash plugin', () => {
    const { expo } = appJson;
    expect(expo.icon).toBe('./assets/brand-v5/ios_appicon_1024.png');
    expect(expo.android.adaptiveIcon).toEqual({
      backgroundColor: SPLASH_BG,
      foregroundImage: './assets/brand-v5/android_adaptive_foreground.png',
      backgroundImage: './assets/brand-v5/android_adaptive_background.png',
      monochromeImage: './assets/brand-v5/android_adaptive_monochrome.png',
    });
    expect(expo.splash).toEqual({
      image: './assets/brand-v5/splash_mark_1024.png',
      resizeMode: 'contain',
      backgroundColor: SPLASH_BG,
    });
    expect(expo.ios.splash).toEqual({
      image: './assets/brand-v5/splash_mark_1024.png',
      resizeMode: 'contain',
      backgroundColor: SPLASH_BG,
      dark: {
        image: './assets/brand-v5/splash_mark_1024.png',
        backgroundColor: SPLASH_BG,
      },
    });
    expect(expo.android.splash).toEqual({
      image: './assets/brand-v5/splash_mark_1024.png',
      resizeMode: 'contain',
      backgroundColor: SPLASH_BG,
      dark: {
        image: './assets/brand-v5/splash_mark_1024.png',
        backgroundColor: SPLASH_BG,
      },
    });
    expect(expo.plugins).toContainEqual(['./plugins/withBrandSplash', { backgroundColor: SPLASH_BG }]);
  });

  it('withBrandSplash writes #4D372A light/night colors, Android 12+ values-v31/styles.xml, and overwrites all 5-density + existing drawable-*/splashscreen_logo.png (0 Expo placeholders)', async () => {
    const req = createRequire(import.meta.url);
    const withBrandSplash = req('../plugins/withBrandSplash.js') as ((
      c: Record<string, unknown>,
      p?: Record<string, unknown>,
    ) => {
      mods?: {
        android?: {
          colors?: (arg: Record<string, unknown>) => Promise<{ modResults: { resources: { color: Array<{ $: { name: string }; _: string }> } } }>;
          colorsNight?: (arg: Record<string, unknown>) => Promise<{ modResults: { resources: { color: Array<{ $: { name: string }; _: string }> } } }>;
          dangerous?: (arg: Record<string, unknown>) => Promise<unknown>;
        };
      };
    }) & {
      _test: {
        DEFAULT_SPLASH_BG: string;
        ANDROID_SPLASH_CANVAS_DP: number;
        ANDROID_SPLASH_MARK_DP: number;
        ANDROID_SPLASH_DENSITIES: ReadonlyArray<{ key: string; dir: string; multiplier: number }>;
        applyAndroidSplashLogoDrawables: (
          projectRoot: string,
          platformProjectRoot: string,
          splashImageRel: string,
          opts?: { imageUtils?: unknown },
        ) => Promise<string[]>;
      };
    };

    expect(withBrandSplash._test.DEFAULT_SPLASH_BG).toBe(SPLASH_BG);
    expect(withBrandSplash._test.ANDROID_SPLASH_CANVAS_DP).toBe(288);
    expect(withBrandSplash._test.ANDROID_SPLASH_MARK_DP).toBe(240);
    expect(() => withBrandSplash({}, { backgroundColor: 'not-a-color' })).toThrow(/#RRGGBB/);

    const out = withBrandSplash(appJson.expo, { backgroundColor: SPLASH_BG });
    const tmpAndroid = mkdtempSync(path.join(tmpdir(), 'mong-brand-splash-'));
    try {
      const baseReq = {
        projectRoot: MOBILE_ROOT,
        platformProjectRoot: tmpAndroid,
        platform: 'android',
        introspect: false,
      };
      const emptyColors = () => ({ resources: {} });

      // Seed fake default Expo wireframe placeholder PNGs in all 5 densities + night/base drawable dirs
      const placeholderBytes = Buffer.from('FAKE_EXPO_WIREFRAME_PLACEHOLDER_GRID');
      const placeholderSha = createHash('sha256').update(placeholderBytes).digest('hex');
      const seededDirs = [
        'drawable-mdpi',
        'drawable-hdpi',
        'drawable-xhdpi',
        'drawable-xxhdpi',
        'drawable-xxxhdpi',
        'drawable-night-xhdpi',
        'drawable',
      ];
      for (const dir of seededDirs) {
        const fullDir = path.join(tmpAndroid, 'app/src/main/res', dir);
        mkdirSync(fullDir, { recursive: true });
        writeFileSync(path.join(fullDir, 'splashscreen_logo.png'), placeholderBytes);
      }

      const lightColors = await out.mods!.android!.colors!({
        ...out,
        modResults: emptyColors(),
        modRequest: { ...baseReq, modName: 'colors' },
      });
      const nightColors = await out.mods!.android!.colorsNight!({
        ...out,
        modResults: emptyColors(),
        modRequest: { ...baseReq, modName: 'colorsNight' },
      });

      expect(lightColors.modResults.resources.color).toContainEqual({
        $: { name: 'splashscreen_background' },
        _: SPLASH_BG,
      });
      expect(nightColors.modResults.resources.color).toContainEqual({
        $: { name: 'splashscreen_background' },
        _: SPLASH_BG,
      });

      // Run Android dangerous mod twice to verify idempotency for both styles.xml and 5-density drawables
      await out.mods!.android!.dangerous!({
        ...out,
        modResults: {},
        modRequest: { ...baseReq, modName: 'dangerous' },
      });
      await out.mods!.android!.dangerous!({
        ...out,
        modResults: {},
        modRequest: { ...baseReq, modName: 'dangerous' },
      });

      const v31Path = path.join(tmpAndroid, 'app/src/main/res/values-v31/styles.xml');
      expect(existsSync(v31Path)).toBe(true);
      const xml = readFileSync(v31Path, 'utf8');
      expect(xml).toContain('name="Theme.App.SplashScreen"');
      expect(xml).toContain('parent="AppTheme"');
      expect(xml).toContain('name="android:windowSplashScreenBackground">@color/splashscreen_background</item>');
      expect(xml).toContain('name="android:windowSplashScreenIconBackgroundColor">@color/splashscreen_background</item>');
      expect(xml).toContain('name="android:windowSplashScreenAnimatedIcon">@drawable/splashscreen_logo</item>');
      expect(xml).toContain('name="android:windowBackground">@drawable/ic_launcher_background</item>');
      expect(xml.match(/android:windowSplashScreenBackground/g)).toHaveLength(1);

      // Verify all 5 canonical densities were overwritten with real RGBA PNGs of exact 288dp-scaled dimensions
      const expectedDims: Record<string, number> = {
        'drawable-mdpi': 288,
        'drawable-hdpi': 432,
        'drawable-xhdpi': 576,
        'drawable-xxhdpi': 864,
        'drawable-xxxhdpi': 1152,
        'drawable-night-xhdpi': 576,
        drawable: 1152,
      };
      for (const [dir, expectedSize] of Object.entries(expectedDims)) {
        const logoPath = path.join(tmpAndroid, 'app/src/main/res', dir, 'splashscreen_logo.png');
        expect(existsSync(logoPath), `missing ${dir}/splashscreen_logo.png`).toBe(true);
        const buf = readFileSync(logoPath);
        const sha = createHash('sha256').update(buf).digest('hex');
        expect(sha, `${dir} still has placeholder bytes`).not.toBe(placeholderSha);
        const meta = parsePngMeta(buf);
        expect(meta.width, `${dir} width`).toBe(expectedSize);
        expect(meta.height, `${dir} height`).toBe(expectedSize);
        expect(meta.colorType, `${dir} RGBA`).toBe(6);
      }

      // Verify fallback path (imageUtils: null) also overwrites all 5 densities with valid brand PNGs
      const tmpFallback = mkdtempSync(path.join(tmpdir(), 'mong-brand-splash-fb-'));
      try {
        const written = await withBrandSplash._test.applyAndroidSplashLogoDrawables(
          MOBILE_ROOT,
          tmpFallback,
          './assets/brand-v5/splash_mark_1024.png',
          { imageUtils: null },
        );
        expect(written).toHaveLength(5);
        for (const p of written) {
          const meta = parsePngMeta(readFileSync(p));
          expect(meta.width).toBeGreaterThanOrEqual(288);
          expect(meta.width).toBe(meta.height);
        }
      } finally {
        rmSync(tmpFallback, { recursive: true, force: true });
      }
    } finally {
      rmSync(tmpAndroid, { recursive: true, force: true });
    }
  });
});
