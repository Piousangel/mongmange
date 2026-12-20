// R13 런처(홈 화면) 표시 이름 + iOS Info.plist 한국어 권한 문구 현지화 — 기기 언어가 한국어면 '몽망이 키우기', 그 밖은 config.name(mongmangE, 영문명 확정 전 오너 원안).
// expo.locales(Expo 기본 Locales 플러그인)에 **객체**로 넣는다: Android values-b+ko/strings.xml의 app_name,
// iOS ko.lproj/InfoPlist.strings의 CFBundleDisplayName·NSPhotoLibraryAddUsageDescription. expo.name·slug·패키지·iOS 타깃 이름은 건드리지 않는다.
// 내부 시험 빌드는 withInternalTest가 config.name 뒤에 ' (시험)'을 붙인다 — 언어별 이름에도 같은 접미사를 붙여 한국어 기기에서도 진짜 앱과 구별된다.
// closed-test·production은 접미사 없음. app.json plugins에서 withInternalTest 뒤에 둔다 — test/launcher-name.test.ts가 고정.
const { internalTestMode, NAME_SUFFIX } = require('./buildMode');

const KO_NAME = '몽망이 키우기';
const KO_PHOTO_ADD_USAGE = '아침 인화 카드를 사진 앱에 저장해요.';

function withLauncherName(config, props = {}) {
  const env = props.env ?? process.env;
  const suffix = internalTestMode(env, 'withLauncherName') ? NAME_SUFFIX : '';
  const name = `${KO_NAME}${suffix}`;
  return {
    ...config,
    locales: {
      ...config.locales,
      ko: {
        ios: {
          CFBundleDisplayName: name,
          NSPhotoLibraryAddUsageDescription: KO_PHOTO_ADD_USAGE,
        },
        android: { app_name: name },
      },
    },
  };
}

module.exports = withLauncherName;
