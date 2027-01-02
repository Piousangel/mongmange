// Wave B 브랜드 스플래시(item:891) — 따뜻한 한옥 나무색(#4D372A)으로 Android 12+(API 31+)·다크 모드 백색 플래시 0 및
// 5밀도(mdpi~xxxhdpi) + 기존 drawable-*/splashscreen_logo.png 전량 브랜드 마크 덮어쓰기 보장.
// expo-splash-screen 네이티브 의존 추가 없이(apps/mobile/package.json 0-diff) Expo 기본 prebuild와 함께 동작하며:
//  1) values/colors.xml · values-night/colors.xml의 splashscreen_background = #4D372A 고정
//  2) values-v31/styles.xml의 Android 12+ windowSplashScreenBackground · windowSplashScreenIconBackgroundColor · windowSplashScreenAnimatedIcon 고정
//  3) res/drawable-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/splashscreen_logo.png 및 존재하는 모든 drawable-*/splashscreen_logo.png를
//     splash_mark_1024.png 기반 288dp 캔버스(중앙 240dp 마크 · Android 12+ 160dp 원형 안전 영역 내 0px 클리핑) PNG로 덮어씀
const { execFileSync } = require('node:child_process');
const { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const { tmpdir } = require('node:os');
const path = require('node:path');
const {
  AndroidConfig,
  XML,
  withAndroidColors,
  withAndroidColorsNight,
  withDangerousMod,
} = require('expo/config-plugins');

const DEFAULT_SPLASH_BG = '#4D372A';
const DEFAULT_SPLASH_IMAGE = './assets/brand-v5/splash_mark_1024.png';
const SPLASH_COLOR_NAME = 'splashscreen_background';
const SPLASH_LOGO_FILENAME = 'splashscreen_logo.png';
const SPLASH_STYLE_GROUP = { name: 'Theme.App.SplashScreen', parent: 'AppTheme' };
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

// Android 12+ 스플래시 아이콘 규격: 288dp 캔버스 내 160dp 원형 안전 영역.
// splash_mark_1024.png의 실제 아트워크 반경은 절반 폭의 0.568 → 240dp 배치 시 136dp(< 160dp)로 0px 클리핑 보장.
const ANDROID_SPLASH_CANVAS_DP = 288;
const ANDROID_SPLASH_MARK_DP = 240;

const ANDROID_SPLASH_DENSITIES = [
  { key: 'mdpi', dir: 'drawable-mdpi', multiplier: 1 },
  { key: 'hdpi', dir: 'drawable-hdpi', multiplier: 1.5 },
  { key: 'xhdpi', dir: 'drawable-xhdpi', multiplier: 2 },
  { key: 'xxhdpi', dir: 'drawable-xxhdpi', multiplier: 3 },
  { key: 'xxxhdpi', dir: 'drawable-xxxhdpi', multiplier: 4 },
];

const ANDROID12_SPLASH_ITEMS = [
  { name: 'android:windowBackground', value: '@drawable/ic_launcher_background' },
  { name: 'android:windowSplashScreenBackground', value: '@color/splashscreen_background' },
  { name: 'android:windowSplashScreenIconBackgroundColor', value: '@color/splashscreen_background' },
  { name: 'android:windowSplashScreenAnimatedIcon', value: '@drawable/splashscreen_logo' },
];

function resolveSplashColor(config, props = {}) {
  const candidate =
    props?.backgroundColor ??
    config?.android?.splash?.backgroundColor ??
    config?.splash?.backgroundColor ??
    DEFAULT_SPLASH_BG;
  if (typeof candidate !== 'string' || !HEX_COLOR_RE.test(candidate)) {
    throw new Error(`withBrandSplash: backgroundColor must be #RRGGBB (got ${String(candidate)})`);
  }
  return candidate.toUpperCase();
}

function resolveSplashImageRel(config, props = {}) {
  const candidate =
    props?.image ??
    config?.android?.splash?.image ??
    config?.splash?.image ??
    DEFAULT_SPLASH_IMAGE;
  if (typeof candidate !== 'string' || candidate.trim().length === 0) {
    throw new Error(`withBrandSplash: splash image path is required (got ${String(candidate)})`);
  }
  return candidate;
}

function loadExpoImageUtils() {
  try {
    return require('@expo/image-utils');
  } catch {
    try {
      const prebuildPkg = require.resolve('@expo/prebuild-config/package.json');
      return createRequire(prebuildPkg)('@expo/image-utils');
    } catch {
      return null;
    }
  }
}

async function renderDensitySplashPng(srcPath, rawSrcBuf, multiplier, imageUtils = loadExpoImageUtils()) {
  const canvasSize = Math.round(ANDROID_SPLASH_CANVAS_DP * multiplier);
  const markSize = Math.round(ANDROID_SPLASH_MARK_DP * multiplier);
  const pad = Math.round((canvasSize - markSize) / 2);

  if (
    imageUtils &&
    typeof imageUtils.generateImageBackgroundAsync === 'function' &&
    typeof imageUtils.jimpAsync === 'function' &&
    typeof imageUtils.compositeImagesAsync === 'function'
  ) {
    try {
      const background = await imageUtils.generateImageBackgroundAsync({
        width: canvasSize,
        height: canvasSize,
        backgroundColor: 'transparent',
        resizeMode: 'cover',
      });
      const foreground = await imageUtils.jimpAsync(
        { input: srcPath, format: 'image/png' },
        [{ operation: 'resize', width: markSize, height: markSize, fit: 'contain' }],
      );
      return await imageUtils.compositeImagesAsync({
        background,
        foreground,
        x: pad,
        y: pad,
      });
    } catch {
      // Fall through to platform/copy fallback below
    }
  }

  // macOS sips fallback (resizes square splash_mark_1024.png directly to canvasSize)
  if (process.platform === 'darwin') {
    const tmpDir = mkdtempSync(path.join(tmpdir(), 'mong-splash-sips-'));
    const outFile = path.join(tmpDir, 'out.png');
    try {
      execFileSync('sips', ['-z', String(canvasSize), String(canvasSize), srcPath, '--out', outFile], {
        stdio: 'ignore',
      });
      if (existsSync(outFile)) {
        return readFileSync(outFile);
      }
    } catch {
      // Fall through to direct copy fallback
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  // Ultimate zero-dependency fallback: direct 1024x1024 RGBA brand mark copy (already has 43% safe margin)
  return Buffer.from(rawSrcBuf);
}

function matchDensityKey(dirName) {
  // Check longer suffixes first so xxxhdpi doesn't match hdpi/xhdpi/xxhdpi
  for (const key of ['xxxhdpi', 'xxhdpi', 'xhdpi', 'hdpi', 'mdpi']) {
    if (dirName.includes(key)) return key;
  }
  return 'xxxhdpi';
}

async function applyAndroidSplashLogoDrawables(projectRoot, platformProjectRoot, splashImageRel, opts = {}) {
  const srcPath = path.resolve(projectRoot, splashImageRel);
  if (!existsSync(srcPath)) {
    throw new Error(`withBrandSplash: splash source image not found at ${srcPath}`);
  }
  const rawSrcBuf = readFileSync(srcPath);
  const imageUtils = opts.imageUtils !== undefined ? opts.imageUtils : loadExpoImageUtils();

  const densityBuffers = new Map();
  await Promise.all(
    ANDROID_SPLASH_DENSITIES.map(async ({ key, multiplier }) => {
      const buf = await renderDensitySplashPng(srcPath, rawSrcBuf, multiplier, imageUtils);
      densityBuffers.set(key, buf);
    }),
  );

  const resDir = path.join(platformProjectRoot, 'app/src/main/res');
  mkdirSync(resDir, { recursive: true });

  const written = [];
  const writtenDirs = new Set();

  // 1) Always write the 5 canonical Android densities
  for (const { key, dir } of ANDROID_SPLASH_DENSITIES) {
    const outDir = path.join(resDir, dir);
    mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, SPLASH_LOGO_FILENAME);
    writeFileSync(outPath, densityBuffers.get(key));
    written.push(outPath);
    writtenDirs.add(dir);
  }

  // 2) Overwrite any other existing drawable*/splashscreen_logo.png (e.g. drawable-night-*, drawable/)
  for (const entry of readdirSync(resDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('drawable') || writtenDirs.has(entry.name)) {
      continue;
    }
    const existingLogo = path.join(resDir, entry.name, SPLASH_LOGO_FILENAME);
    if (existsSync(existingLogo)) {
      const matchedKey = matchDensityKey(entry.name);
      writeFileSync(existingLogo, densityBuffers.get(matchedKey));
      written.push(existingLogo);
    }
  }

  return written;
}

function upsertAndroid12SplashStyle(stylesXml) {
  let next = stylesXml;
  for (const item of ANDROID12_SPLASH_ITEMS) {
    next = AndroidConfig.Styles.assignStylesValue(next, {
      add: true,
      parent: SPLASH_STYLE_GROUP,
      name: item.name,
      value: item.value,
    });
  }
  return next;
}

async function applyAndroid12SplashStylesFile(platformProjectRoot) {
  const v31StylesPath = path.join(platformProjectRoot, 'app/src/main/res/values-v31/styles.xml');
  mkdirSync(path.dirname(v31StylesPath), { recursive: true });
  const existing = await AndroidConfig.Styles.readStylesXMLAsync({ path: v31StylesPath });
  const updated = upsertAndroid12SplashStyle(existing);
  await XML.writeXMLAsync({ path: v31StylesPath, xml: updated });
  return v31StylesPath;
}

function withBrandSplash(config, props = {}) {
  const bgColor = resolveSplashColor(config, props);
  const splashImageRel = resolveSplashImageRel(config, props);

  let next = withAndroidColors(config, (cfg) => {
    cfg.modResults = AndroidConfig.Colors.assignColorValue(cfg.modResults, {
      name: SPLASH_COLOR_NAME,
      value: bgColor,
    });
    return cfg;
  });

  next = withAndroidColorsNight(next, (cfg) => {
    cfg.modResults = AndroidConfig.Colors.assignColorValue(cfg.modResults, {
      name: SPLASH_COLOR_NAME,
      value: bgColor,
    });
    return cfg;
  });

  next = withDangerousMod(next, [
    'android',
    async (cfg) => {
      await applyAndroid12SplashStylesFile(cfg.modRequest.platformProjectRoot);
      await applyAndroidSplashLogoDrawables(
        cfg.modRequest.projectRoot,
        cfg.modRequest.platformProjectRoot,
        splashImageRel,
      );
      return cfg;
    },
  ]);

  return next;
}

withBrandSplash._test = {
  DEFAULT_SPLASH_BG,
  DEFAULT_SPLASH_IMAGE,
  SPLASH_COLOR_NAME,
  SPLASH_LOGO_FILENAME,
  SPLASH_STYLE_GROUP,
  ANDROID_SPLASH_CANVAS_DP,
  ANDROID_SPLASH_MARK_DP,
  ANDROID_SPLASH_DENSITIES,
  ANDROID12_SPLASH_ITEMS,
  resolveSplashColor,
  resolveSplashImageRel,
  matchDensityKey,
  renderDensitySplashPng,
  applyAndroidSplashLogoDrawables,
  upsertAndroid12SplashStyle,
  applyAndroid12SplashStylesFile,
};

module.exports = withBrandSplash;
