// Wave B 브랜드 스플래시(item:891) — 따뜻한 한옥 나무색(#4D372A)으로 Android 12+(API 31+)·다크 모드 백색 플래시 0 보장.
// expo-splash-screen 네이티브 의존 추가 없이(apps/mobile/package.json 0-diff) Expo 기본 스플래시 플러그인과 함께 동작하며,
// values/colors.xml · values-night/colors.xml의 splashscreen_background와
// values-v31/styles.xml의 Android 12+ windowSplashScreenBackground · windowSplashScreenIconBackgroundColor · windowSplashScreenAnimatedIcon을
// #4D372A 및 @drawable/splashscreen_logo로 고정한다.
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const {
  AndroidConfig,
  XML,
  withAndroidColors,
  withAndroidColorsNight,
  withDangerousMod,
} = require('expo/config-plugins');

const DEFAULT_SPLASH_BG = '#4D372A';
const SPLASH_COLOR_NAME = 'splashscreen_background';
const SPLASH_STYLE_GROUP = { name: 'Theme.App.SplashScreen', parent: 'AppTheme' };
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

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
      return cfg;
    },
  ]);

  return next;
}

withBrandSplash._test = {
  DEFAULT_SPLASH_BG,
  SPLASH_COLOR_NAME,
  SPLASH_STYLE_GROUP,
  ANDROID12_SPLASH_ITEMS,
  resolveSplashColor,
  upsertAndroid12SplashStyle,
  applyAndroid12SplashStylesFile,
};

module.exports = withBrandSplash;
