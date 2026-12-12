// Play 비공개 테스트 AAB(eas.json `closed-test`) — 판정은 plugins/buildMode.js. 꺼져 있으면 config를 그대로 돌려준다(다른 프로필 영향 0).
// 켜져 있어도 패키지·번들 id·이름은 **바꾸지 않는다**(Play에 올릴 진짜 앱 = production과 같음).
//  ⓪ 앱 링크는 넣지 않는다(PM 12-12): withAppLinks의 키 지문 중 Play 앱 서명 키는 Play에 첫 AAB를 올린 뒤에야 나온다 — 비공개 테스트판이
//     그 첫 업로드라 지문을 요구하면 빌드할 수 없다. ios.associatedDomains와 mongmang.ink autoVerify 필터만 빼고(withInternalTest ③과 같은 처리),
//     공유 링크는 브라우저로 열린다. 앱 링크 검증은 지문을 채운 뒤 production(RC1·Play 내부 테스트)에서 한다.
//  ① extra.closedTest = true — 비공개 테스트 표시(상수). 빌드 id·커밋 같은 **빌드마다 다른 값은 config에 넣지 않는다**(withInternalTest.js 머리 주석의
//     fingerprint 런타임 불일치 사고 — EAS가 Configure expo-updates 단계에서 빌드를 멈춘다)
//  ② OTA는 withSelfHostedUpdates가 이 모드에서 끈다(updates.enabled false)
// app.json plugins에서 withSelfHostedUpdates·withAppLinks보다 **앞**에 둔다 — test/closed-test.test.ts가 고정.
const { closedTestMode } = require('./buildMode');

const LINK_DOMAIN = 'mongmang.ink';

function withClosedTest(config, props = {}) {
  const env = props.env ?? process.env;
  if (!closedTestMode(env, 'withClosedTest')) return config;
  const { associatedDomains: _drop, ...ios } = config.ios ?? {};
  const intentFilters = (config.android?.intentFilters ?? []).filter((f) => !(f.data ?? []).some((d) => d.host === LINK_DOMAIN));
  return {
    ...config,
    ios,
    android: { ...config.android, intentFilters },
    extra: { ...config.extra, closedTest: true },
  };
}

module.exports = withClosedTest;
