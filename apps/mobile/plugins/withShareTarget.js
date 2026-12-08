// 공유 채널 직접 보내기 네이티브 선언(A2·V53, DECISIONS 2026-12-02 '공유 채널'). **보내는 쪽**이다 — 몽망이가 인스타 스토리·스레드·카카오톡을 집어 연다.
// 다른 앱에서 몽망이로 공유받는 길(iOS Share Extension·Android ACTION_SEND intent-filter)은 이 결정에 없고 이 플러그인도 넣지 않는다.
// 여기서 하는 일은 두 가지뿐이다(둘 다 '앱이 있는지 보고 여는 것'을 OS가 허락하게 하는 선언):
//  ① iOS Info.plist `LSApplicationQueriesSchemes`에 `instagram-stories`를 합친다(canOpenURL). 기존 값은 지우지 않는다.
//  ② Android AndroidManifest `<queries>`에 패키지 3개(Instagram·Threads·KakaoTalk)를 합친다(패키지 가시성). QUERY_ALL_PACKAGES는 쓰지 않는다.
// 켜고 끄는 값은 여기 없다: 플래그 `shareDirect`(src/features.ts, 기본 꺼짐)가 JS에서 정한다 → 꺼진 빌드는 모듈을 부르지 않고, 켜는 일은 OTA다.
// 선언 두 가지는 플래그와 무관하게 바이너리에 박힌다(OTA로 못 바꿈 — 12-19 동결 전에만). 앱 목록 열람이 아니라 '이름 지정한 3개 확인'이다.
// 값이 바뀌면 fingerprint 런타임이 바뀐다(이 파일·모듈이 해시에 들어감).
const { withInfoPlist, withAndroidManifest } = require('expo/config-plugins');

const IOS_SCHEMES = ['instagram-stories'];
/** Instagram · Threads(내부 코드명 barcelona) · KakaoTalk. 스레드 패키지는 12-12 실기기에서 확인한다 */
const ANDROID_PACKAGES = ['com.instagram.android', 'com.instagram.barcelona', 'com.kakao.talk'];

function fail(msg) {
  throw new Error(`[withShareTarget] ${msg}`);
}

function addSchemes(plist) {
  const had = plist.LSApplicationQueriesSchemes;
  if (had !== undefined && !Array.isArray(had)) fail('Info.plist LSApplicationQueriesSchemes가 배열이 아니다');
  const list = [...(had ?? [])];
  for (const s of IOS_SCHEMES) if (!list.includes(s)) list.push(s);
  plist.LSApplicationQueriesSchemes = list;
  return plist;
}

function addQueries(manifestRoot) {
  const m = manifestRoot.manifest;
  const queries = (m.queries = m.queries ?? [{}]);
  const q = queries[0] ?? (queries[0] = {});
  const pkgs = (q.package = q.package ?? []);
  for (const name of ANDROID_PACKAGES) if (!pkgs.some((p) => p?.$?.['android:name'] === name)) pkgs.push({ $: { 'android:name': name } });
  return manifestRoot;
}

function withShareTarget(config) {
  config = withInfoPlist(config, (cfg) => {
    addSchemes(cfg.modResults);
    return cfg;
  });
  return withAndroidManifest(config, (cfg) => {
    addQueries(cfg.modResults);
    return cfg;
  });
}

module.exports = withShareTarget;
module.exports._test = { addSchemes, addQueries, IOS_SCHEMES, ANDROID_PACKAGES };
