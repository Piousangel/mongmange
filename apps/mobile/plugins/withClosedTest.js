// Play 비공개 테스트 AAB(eas.json `closed-test`) — 판정은 plugins/buildMode.js. 꺼져 있으면 config를 그대로 돌려준다(다른 프로필 영향 0).
// 켜져 있어도 패키지·번들 id·이름·앱 링크는 **바꾸지 않는다**(Play에 올릴 진짜 앱 = production과 같음).
//  ① extra.closedTest = true — 비공개 테스트 표시(상수). 빌드 id·커밋 같은 **빌드마다 다른 값은 config에 넣지 않는다**(withInternalTest.js 머리 주석의
//     fingerprint 런타임 불일치 사고 — EAS가 Configure expo-updates 단계에서 빌드를 멈춘다)
//  ② OTA는 withSelfHostedUpdates가 이 모드에서 끈다(updates.enabled false)
// app.json plugins에서 withSelfHostedUpdates·withAppLinks보다 **앞**에 둔다 — test/closed-test.test.ts가 고정.
const { closedTestMode } = require('./buildMode');

function withClosedTest(config, props = {}) {
  const env = props.env ?? process.env;
  if (!closedTestMode(env, 'withClosedTest')) return config;
  return { ...config, extra: { ...config.extra, closedTest: true } };
}

module.exports = withClosedTest;
