// RC1 사전 출시 게이트 시험(R4 TestFlight · R5 출시 관문 · 스토어 메타/스크린샷 규격 · K1 동기화 · S3/Q13):
// ① 실제 저장소가 모든 항목 통과 ② 각 위반 변이(알파 아이콘·스크린샷 비율/위기 화면·메타 글자/바이트/금지어/정본 어긋남·수출 규정 누락·금지 SDK 등)를 빠짐없이 잡는다.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { CONTACT, FACTS } from '../apps/web-static/scripts/site.mjs';
import {
  checkLexiconAndRulesSync,
  checkPrivacyAndSdkHygiene,
  checkStoreAssets,
  checkStoreConfig,
  checkStoreMetadata,
  checkStoreScreenshots,
  checkTestFlightDay0,
  parsePngHeader,
  parsePreflightArgs,
  parseStoreListing,
  runPreflight,
  runTestFlightPreflight,
  validateScreenshotEntries,
} from './rc1-preflight.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = fileURLToPath(new URL('./rc1-preflight.mjs', import.meta.url));
const readUtf8 = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const readJson = (rel) => JSON.parse(readUtf8(rel));

/** 최소 유효 PNG 헤더 생성(IHDR + 선택 tRNS + IEND) */
function makeFakePng({ width, height, colorType, withTrns = false }) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    return Buffer.concat([len, Buffer.from(type, 'ascii'), data, Buffer.alloc(4)]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  const parts = [sig, chunk('IHDR', ihdr)];
  if (withTrns) parts.push(chunk('tRNS', Buffer.from([0])));
  parts.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

describe('RC1 사전 출시 게이트 — 실저장소 통과', () => {
  it('runPreflight가 현재 저장소에서 모든 항목을 통과한다', () => {
    const report = runPreflight(ROOT);
    assert.equal(report.ok, true, JSON.stringify(report.results, null, 2));
    assert.equal(report.results.length, 6);
    for (const r of report.results) assert.deepEqual(r.errors, [], r.id);
  });

  it('CLI --json이 종료 코드 0과 유효한 JSON 보고서를 낸다', () => {
    const r = spawnSync(process.execPath, [CLI, '--json'], { encoding: 'utf8', timeout: 10_000 });
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const parsed = JSON.parse(r.stdout);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.results.length, 6);
  });

  it('CLI 진입이 심볼릭 링크 경로로 실행돼도 realpathSync로 정상 동작한다', () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'mong-rc1-cli-link-'));
    try {
      const linkPath = path.join(tmp, 'rc1-preflight-link.mjs');
      symlinkSync(CLI, linkPath);
      const r = spawnSync(process.execPath, [linkPath, '--json'], { encoding: 'utf8', timeout: 10_000 });
      assert.equal(r.status, 0, r.stderr || r.stdout);
      const parsed = JSON.parse(r.stdout);
      assert.equal(parsed.ok, true);
      assert.equal(parsed.results.length, 6);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('PNG 바이너리 헤더 판정', () => {
  it('RGB(colorType 2)는 무알파, RGBA(6)·tRNS 청크는 알파 있음으로 판정', () => {
    const rgb = parsePngHeader(makeFakePng({ width: 1024, height: 1024, colorType: 2 }));
    assert.deepEqual(rgb, { width: 1024, height: 1024, bitDepth: 8, colorType: 2, hasAlpha: false });
    const rgba = parsePngHeader(makeFakePng({ width: 1024, height: 1024, colorType: 6 }));
    assert.equal(rgba.hasAlpha, true);
    const trns = parsePngHeader(makeFakePng({ width: 512, height: 512, colorType: 3, withTrns: true }));
    assert.equal(trns.hasAlpha, true);
    assert.equal(parsePngHeader(Buffer.from('not a png')), null);
  });
});

describe('위반 변이 탐지(그럴듯한 회귀를 놓치지 않는다)', () => {
  const baseStore = () => ({
    appJson: readJson('apps/mobile/app.json'),
    easJson: readJson('apps/mobile/eas.json'),
    widgetTargetSrc: readUtf8('apps/mobile/targets/widget/expo-target.config.js'),
    widgetPrivacyPlist: readUtf8('apps/mobile/targets/widget/PrivacyInfo.xcprivacy'),
    launcherPluginSrc: readUtf8('apps/mobile/plugins/withLauncherName.js'),
  });

  it('TestFlight 필수 plist 키 누락·문자열 오기·전체 사진첩 읽기 권한 추가를 잡는다', () => {
    const a = baseStore();
    a.appJson.expo.ios.infoPlist.ITSAppUsesNonExemptEncryption = 'false';
    assert.equal(checkStoreConfig(a).ok, false);

    const b = baseStore();
    b.appJson.expo.ios.infoPlist.NSPhotoLibraryUsageDescription = 'read all photos';
    assert.equal(checkStoreConfig(b).ok, false);

    const c = baseStore();
    c.launcherPluginSrc = 'module.exports = (c) => c;';
    assert.equal(checkStoreConfig(c).ok, false);
  });

  it('closed-test 프로필의 외부 주소 누수·OTA 채널 혼입·APK 오설정을 잡는다', () => {
    const a = baseStore();
    a.easJson.build['closed-test'].env.EXPO_PUBLIC_API_BASE = 'https://api.example.com';
    assert.equal(checkStoreConfig(a).ok, false);

    const b = baseStore();
    b.easJson.build['closed-test'].env.MONG_OTA_CHANNEL = 'production';
    assert.equal(checkStoreConfig(b).ok, false);

    const c = baseStore();
    c.easJson.build['closed-test'].android.buildType = 'apk';
    assert.equal(checkStoreConfig(c).ok, false);
  });

  it('금지 권한(마이크·모션·ATT·ML Kit)·위젯 App Group/번들 ID/플러그인 순서·PrivacyInfo·EAS autoIncrement 누락을 잡는다', () => {
    const a = baseStore();
    const audio = a.appJson.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-audio');
    audio[1].microphonePermission = true;
    a.appJson.expo.ios.infoPlist.NSMotionUsageDescription = 'steps';
    a.appJson.expo.ios.infoPlist.NSUserTrackingUsageDescription = 'track';
    const ra = checkStoreConfig(a);
    assert.equal(ra.ok, false);
    assert.ok(ra.errors.some((e) => /NSMotionUsageDescription/.test(e)), ra.errors.join('\n'));
    assert.ok(ra.errors.some((e) => /NSUserTrackingUsageDescription/.test(e)), ra.errors.join('\n'));

    const b = baseStore();
    b.appJson.expo.ios.entitlements['com.apple.security.application-groups'] = ['group.wrong'];
    b.widgetTargetSrc = b.widgetTargetSrc.replace("bundleIdentifier: '.widget'", "bundleIdentifier: '.other'");
    const rb = checkStoreConfig(b);
    assert.equal(rb.ok, false);
    assert.ok(rb.errors.some((e) => /bundleIdentifier \.widget/.test(e)), rb.errors.join('\n'));

    // 본 앱 Privacy Manifest 누락·추적 활성화·1C8F.1 누락
    const c = baseStore();
    delete c.appJson.expo.ios.privacyManifests;
    assert.ok(checkStoreConfig(c).errors.some((e) => /ios\.privacyManifests 누락/.test(e)));

    const d = baseStore();
    d.appJson.expo.ios.privacyManifests.NSPrivacyTracking = true;
    d.appJson.expo.ios.privacyManifests.NSPrivacyAccessedAPITypes[0].NSPrivacyAccessedAPITypeReasons = ['CA92.1'];
    const rd = checkStoreConfig(d);
    assert.equal(rd.ok, false);
    assert.ok(rd.errors.some((e) => /NSPrivacyTracking/.test(e)), rd.errors.join('\n'));
    assert.ok(rd.errors.some((e) => /1C8F\.1/.test(e)), rd.errors.join('\n'));

    // 위젯 PrivacyInfo.xcprivacy 누락·4키(NSPrivacyTrackingDomains/NSPrivacyCollectedDataTypes/1C8F.1) 변조 탐지
    const e1 = baseStore();
    e1.widgetPrivacyPlist = '';
    assert.ok(checkStoreConfig(e1).errors.some((e) => /targets\/widget\/PrivacyInfo\.xcprivacy 누락/.test(e)));

    const e2 = baseStore();
    e2.widgetPrivacyPlist = e2.widgetPrivacyPlist.replace('1C8F.1', 'CA92.1');
    assert.ok(checkStoreConfig(e2).errors.some((e) => /1C8F\.1 누락/.test(e)));

    const e3 = baseStore();
    e3.widgetPrivacyPlist = e3.widgetPrivacyPlist
      .replace('<key>NSPrivacyTrackingDomains</key>\n  <array/>', '<key>NSPrivacyTrackingDomains</key>\n  <array><string>track.example.com</string></array>')
      .replace('<key>NSPrivacyCollectedDataTypes</key>\n  <array/>', '<key>NSPrivacyCollectedDataTypes</key>\n  <array><dict/></array>');
    const re3 = checkStoreConfig(e3);
    assert.equal(re3.ok, false);
    assert.ok(re3.errors.some((e) => /NSPrivacyTrackingDomains 빈 배열 누락/.test(e)), re3.errors.join('\n'));
    assert.ok(re3.errors.some((e) => /NSPrivacyCollectedDataTypes 빈 배열 누락/.test(e)), re3.errors.join('\n'));

    // 단일 <dict> 안에서는 키 순서가 바뀌어도 통과하고, 서로 다른 <dict>에 쪼개진 UserDefaults/1C8F.1은 실패해야 함
    const e4 = baseStore();
    e4.widgetPrivacyPlist = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
  <key>NSPrivacyTracking</key><false/>
  <key>NSPrivacyTrackingDomains</key><array></array>
  <key>NSPrivacyCollectedDataTypes</key><array/>
  <key>NSPrivacyAccessedAPITypes</key><array><dict>
    <key>NSPrivacyAccessedAPITypeReasons</key><array><string>1C8F.1</string></array>
    <key>NSPrivacyAccessedAPIType</key><string>NSPrivacyAccessedAPICategoryUserDefaults</string>
  </dict></array>
</dict></plist>`;
    assert.equal(checkStoreConfig(e4).ok, true, checkStoreConfig(e4).errors.join('\n'));

    const e5 = baseStore();
    e5.widgetPrivacyPlist = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
  <key>NSPrivacyTracking</key><false/>
  <key>NSPrivacyTrackingDomains</key><array/>
  <key>NSPrivacyCollectedDataTypes</key><array/>
  <key>NSPrivacyAccessedAPITypes</key><array>
    <dict>
      <key>NSPrivacyAccessedAPIType</key><string>NSPrivacyAccessedAPICategoryUserDefaults</string>
      <key>NSPrivacyAccessedAPITypeReasons</key><array><string>CA92.1</string></array>
    </dict>
    <dict>
      <key>NSPrivacyAccessedAPIType</key><string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
      <key>NSPrivacyAccessedAPITypeReasons</key><array><string>1C8F.1</string></array>
    </dict>
  </array>
</dict></plist>`;
    assert.ok(checkStoreConfig(e5).errors.some((e) => /1C8F\.1 누락/.test(e)));

    // 플러그인 순서 위반(withAppLinks가 @bacons/apple-targets 뒤) & EAS 원격 빌드 번호/autoIncrement 누락
    const f = baseStore();
    const plugins = f.appJson.expo.plugins;
    const idxLinks = plugins.findIndex((p) => Array.isArray(p) && p[0] === './plugins/withAppLinks');
    const [linksEntry] = plugins.splice(idxLinks, 1);
    plugins.push(linksEntry);
    f.easJson.cli.appVersionSource = 'local';
    f.easJson.build['closed-test'].autoIncrement = false;
    const rf = checkStoreConfig(f);
    assert.equal(rf.ok, false);
    assert.ok(rf.errors.some((e) => /withAppLinks는 @bacons\/apple-targets보다 앞/.test(e)), rf.errors.join('\n'));
    assert.ok(rf.errors.some((e) => /appVersionSource/.test(e)), rf.errors.join('\n'));
    assert.ok(rf.errors.some((e) => /closed-test\.autoIncrement/.test(e)), rf.errors.join('\n'));
  });

  it('개인정보처리방침 ML Kit 잔존·cardObjects 문구 누락·금지 SDK 추가를 잡는다', () => {
    const base = () => ({
      mobilePkg: readJson('apps/mobile/package.json'),
      testerKo: readUtf8('docs/release/privacy-policy-tester.ko.md'),
      testerEn: readUtf8('docs/release/privacy-policy-tester.en.md'),
      policyKo: readUtf8('docs/release/privacy-policy.ko.md'),
      policyEn: readUtf8('docs/release/privacy-policy.en.md'),
    });

    const a = base();
    a.mobilePkg.dependencies['@sentry/react-native'] = '1.0.0';
    assert.equal(checkPrivacyAndSdkHygiene(a).ok, false);

    const b = base();
    b.testerKo += '\n손글씨 인식 ML Kit';
    assert.equal(checkPrivacyAndSdkHygiene(b).ok, false);

    const c = base();
    c.policyKo = c.policyKo.replaceAll('꿈 카드 장식 기록', '');
    assert.equal(checkPrivacyAndSdkHygiene(c).ok, false);

    // 테스터 처리방침에서 iOS TestFlight 표기가 빠지면 기본 게이트도 실패한다
    const d = base();
    d.testerKo = d.testerKo.replaceAll('TestFlight', 'Play');
    d.testerEn = d.testerEn.replaceAll('TestFlight', 'Play');
    const rd = checkPrivacyAndSdkHygiene(d);
    assert.equal(rd.ok, false);
    assert.ok(rd.errors.some((e) => /privacy-policy-tester\.ko\.md.*TestFlight/.test(e)), rd.errors.join('\n'));
    assert.ok(rd.errors.some((e) => /privacy-policy-tester\.en\.md.*TestFlight/.test(e)), rd.errors.join('\n'));
  });

  it('checkStoreAssets가 알파 포함 iOS 아이콘·잘못된 해상도·누락 파일을 잡는다', () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'mong-rc1-assets-'));
    try {
      const mobileAssets = path.join(tmp, 'apps/mobile/assets');
      const storeAssets = path.join(tmp, 'docs/release/store-assets');
      mkdirSync(mobileAssets, { recursive: true });
      mkdirSync(storeAssets, { recursive: true });
      // RGBA(colorType 6) 1024×1024 iOS 아이콘 → Apple 제출 거절 위험 탐지
      writeFileSync(path.join(mobileAssets, 'icon.png'), makeFakePng({ width: 1024, height: 1024, colorType: 6 }));
      writeFileSync(path.join(mobileAssets, 'android-icon-foreground.png'), makeFakePng({ width: 1024, height: 1024, colorType: 6 }));
      writeFileSync(path.join(mobileAssets, 'android-icon-background.png'), makeFakePng({ width: 1024, height: 1024, colorType: 6 }));
      writeFileSync(path.join(mobileAssets, 'android-icon-monochrome.png'), makeFakePng({ width: 1024, height: 1024, colorType: 6 }));
      writeFileSync(path.join(mobileAssets, 'favicon.png'), makeFakePng({ width: 48, height: 48, colorType: 6 }));
      writeFileSync(path.join(mobileAssets, 'notification-icon.png'), makeFakePng({ width: 96, height: 96, colorType: 6 }));
      writeFileSync(path.join(storeAssets, 'play-icon-512.png'), makeFakePng({ width: 256, height: 256, colorType: 2 }));
      // play-feature-1024x500.png 고의 누락
      const r = checkStoreAssets(tmp, readJson('apps/mobile/app.json'));
      assert.equal(r.ok, false);
      assert.ok(r.errors.some((e) => /알파 채널/.test(e)), r.errors.join('\n'));
      assert.ok(r.errors.some((e) => /256×256/.test(e)), r.errors.join('\n'));
      assert.ok(r.errors.some((e) => /파일 없음/.test(e)), r.errors.join('\n'));
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('checkLexiconAndRulesSync가 런타임 사전·위기 규칙·위기 연락처 어긋남을 잡는다', () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'mong-rc1-lex-'));
    try {
      const docsDir = path.join(tmp, 'docs/design/concept-v3/lexicon-v0');
      const opsDir = path.join(tmp, 'docs/ops');
      const rtDir = path.join(tmp, 'packages/core/src/v3/data');
      mkdirSync(docsDir, { recursive: true });
      mkdirSync(opsDir, { recursive: true });
      mkdirSync(rtDir, { recursive: true });
      const sample = JSON.stringify({ lexVer: '0.1.0', lang: 'ko', entries: [] });
      writeFileSync(path.join(docsDir, 'ko-sample.json'), sample);
      writeFileSync(path.join(docsDir, 'en-sample.json'), JSON.stringify({ lexVer: '0.1.0', lang: 'en', entries: [] }));
      writeFileSync(path.join(rtDir, 'ko-lex.json'), '{"lexVer":"0.0.0","lang":"ko","entries":[]}\n');
      writeFileSync(path.join(rtDir, 'en-lex.json'), '{"lexVer":"0.1.0","lang":"en","entries":[\n\n]}\n');
      writeFileSync(path.join(docsDir, 'rules-v0.json'), '{"rulesVer":"0.5.0"}\n');
      writeFileSync(path.join(rtDir, 'rules-v0.json'), '{"rulesVer":"0.4.0"}\n');
      writeFileSync(path.join(opsDir, 'crisis-resources.v1.json'), '{"dataVersion":"2026-11-25.2"}\n');
      writeFileSync(path.join(rtDir, 'crisis-resources.v1.json'), '{"dataVersion":"2026-11-25.1"}\n');
      const r = checkLexiconAndRulesSync(tmp);
      assert.equal(r.ok, false);
      assert.ok(r.errors.some((e) => /ko-lex\.json/.test(e)), r.errors.join('\n'));
      assert.ok(r.errors.some((e) => /rules-v0\.json/.test(e)), r.errors.join('\n'));
      assert.ok(r.errors.some((e) => /crisis-resources\.v1\.json/.test(e)), r.errors.join('\n'));
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('스토어 스크린샷 규격 검증(Play · Apple iPhone/iPad)', () => {
  const rgbShot = (name, width, height, bytes = 200_000) => ({
    name,
    bytes,
    header: { width, height, bitDepth: 8, colorType: 2, hasAlpha: false },
  });

  it('Play 기본 규격: 2:1 초과(780×1688)·알파 포함·8MiB 초과·개수 부족·위기 화면 파일명을 잡는다', () => {
    const errs = validateScreenshotEntries(
      [
        rgbShot('01-home.png', 780, 1688),
        { name: '10a-stay-close.png', bytes: 9 * 1024 * 1024, header: { width: 844, height: 1688, bitDepth: 8, colorType: 6, hasAlpha: true } },
      ],
      'play-phone',
    );
    assert.ok(errs.some((e) => /2\.16:1/.test(e)), errs.join('\n'));
    assert.ok(errs.some((e) => /위기 대응 화면/.test(e)), errs.join('\n'));
    assert.ok(errs.some((e) => /알파 채널/.test(e)), errs.join('\n'));
    assert.ok(errs.some((e) => /8MiB/.test(e)), errs.join('\n'));

    const tooFew = validateScreenshotEntries([rgbShot('01.png', 844, 1688)], 'play-phone');
    assert.ok(tooFew.some((e) => /1장이 규격 범위\(2~8장\)/.test(e)), tooFew.join('\n'));
  });

  it('Play 게임 추천(9:16 1080×1920 이상 3장+) 및 Apple iPhone medium / iPad 13" 규격을 판정한다', () => {
    const featuredOk = validateScreenshotEntries(
      [rgbShot('01.png', 1080, 1920), rgbShot('02.png', 1080, 1920), rgbShot('03.png', 1080, 1920)],
      'play-game-featured',
    );
    assert.deepEqual(featuredOk, []);

    const featuredBad = validateScreenshotEntries(
      [rgbShot('01.png', 844, 1688), rgbShot('02.png', 4096, 2304)],
      'play-game-featured',
    );
    assert.ok(featuredBad.some((e) => /2장이 규격 범위\(3~8장\)/.test(e)), featuredBad.join('\n'));
    assert.ok(featuredBad.some((e) => /최소 규격/.test(e)), featuredBad.join('\n'));
    assert.ok(featuredBad.some((e) => /16:9/.test(e)), featuredBad.join('\n'));
    assert.ok(featuredBad.some((e) => /최대 변 길이\(3840px\) 초과/.test(e)), featuredBad.join('\n'));

    assert.deepEqual(validateScreenshotEntries([rgbShot('01.png', 1206, 2622)], 'ios-iphone-medium'), []);
    const iosBad = validateScreenshotEntries([rgbShot('01.png', 1170, 2532)], 'ios-iphone-medium');
    assert.ok(iosBad.some((e) => /공식 허용 규격/.test(e)), iosBad.join('\n'));

    assert.deepEqual(validateScreenshotEntries([rgbShot('01.png', 2064, 2752)], 'ios-ipad-13'), []);
  });

  it('checkStoreScreenshots가 screens-ios 존재 시 supportsTablet=true의 iPad 스크린샷 누락을 잡는다', () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'mong-rc1-shots-'));
    try {
      const screens = path.join(tmp, 'docs/release/store-assets/screens');
      const iosScreens = path.join(tmp, 'docs/release/store-assets/screens-ios');
      mkdirSync(screens, { recursive: true });
      mkdirSync(iosScreens, { recursive: true });
      writeFileSync(path.join(screens, '01-home.png'), makeFakePng({ width: 844, height: 1688, colorType: 2 }));
      writeFileSync(path.join(screens, '02-card.png'), makeFakePng({ width: 844, height: 1688, colorType: 2 }));
      writeFileSync(path.join(iosScreens, '01-home.png'), makeFakePng({ width: 1206, height: 2622, colorType: 2 }));

      const withTablet = checkStoreScreenshots(tmp, { expo: { ios: { supportsTablet: true } } });
      assert.equal(withTablet.ok, false);
      assert.ok(withTablet.errors.some((e) => /screens-ipad/.test(e)), withTablet.errors.join('\n'));

      const phoneOnly = checkStoreScreenshots(tmp, { expo: { ios: { supportsTablet: false } } });
      assert.equal(phoneOnly.ok, true, phoneOnly.errors.join('\n'));
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('checkStoreScreenshots가 로케일 하위 폴더(ko/, en/)를 로케일별로 수집·검증한다', () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'mong-rc1-locale-shots-'));
    try {
      const screens = path.join(tmp, 'docs/release/store-assets/screens');
      const iosKo = path.join(tmp, 'docs/release/store-assets/screens-ios/ko');
      const iosEn = path.join(tmp, 'docs/release/store-assets/screens-ios/en');
      mkdirSync(screens, { recursive: true });
      mkdirSync(iosKo, { recursive: true });
      mkdirSync(iosEn, { recursive: true });
      writeFileSync(path.join(screens, '01-home.png'), makeFakePng({ width: 844, height: 1688, colorType: 2 }));
      writeFileSync(path.join(screens, '02-card.png'), makeFakePng({ width: 844, height: 1688, colorType: 2 }));
      // ko 6장 + en 6장 = 합계 12장이지만 로케일별 6장 ≤ 10장이므로 정상 통과해야 함
      for (let i = 1; i <= 6; i++) {
        writeFileSync(path.join(iosKo, `0${i}-ko.png`), makeFakePng({ width: 1206, height: 2622, colorType: 2 }));
        writeFileSync(path.join(iosEn, `0${i}-en.png`), makeFakePng({ width: 1206, height: 2622, colorType: 2 }));
      }
      const ok = checkStoreScreenshots(tmp, { expo: { ios: { supportsTablet: false } } });
      assert.equal(ok.ok, true, ok.errors.join('\n'));

      // 하위 폴더 안 위기 화면·잘못된 해상도는 로케일 경로와 함께 잡는다
      writeFileSync(path.join(iosEn, '10a-stay-close.png'), makeFakePng({ width: 1170, height: 2532, colorType: 2 }));
      const bad = checkStoreScreenshots(tmp, { expo: { ios: { supportsTablet: false } } });
      assert.equal(bad.ok, false);
      assert.ok(bad.errors.some((e) => /screens-ios\/en\/10a-stay-close\.png.*위기 대응 화면/.test(e)), bad.errors.join('\n'));
      assert.ok(bad.errors.some((e) => /screens-ios\/en\/10a-stay-close\.png.*공식 허용 규격/.test(e)), bad.errors.join('\n'));
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('스토어 메타데이터 검증(store-listing.md)', () => {
  const baseMeta = () => ({
    storeListingMd: readUtf8('docs/release/store-listing.md'),
    siteFacts: { ko: FACTS.ko, en: FACTS.en, contact: CONTACT },
    launcherPluginSrc: readUtf8('apps/mobile/plugins/withLauncherName.js'),
  });

  it('실저장소 store-listing.md가 구조 파싱과 모든 검증을 통과한다', () => {
    const parsed = parseStoreListing(readUtf8('docs/release/store-listing.md'));
    assert.equal(parsed.koName?.text, '몽망이 키우기');
    assert.equal(parsed.enNameCandidates.length, 3);
    assert.equal(parsed.captions.length, 7);
    const r = checkStoreMetadata(baseMeta());
    assert.equal(r.ok, true, r.errors.join('\n'));
  });

  it('Apple 키워드 100바이트 초과·공백·중복·짧은 토큰을 잡는다', () => {
    const a = baseMeta();
    const curKw = parseStoreListing(a.storeListingMd).keywords;
    a.storeListingMd = a.storeListingMd.replace(
      `\`${curKw.ko.text}\``,
      `\`${curKw.ko.text},수묵화\``,
    );
    const ra = checkStoreMetadata(a);
    assert.equal(ra.ok, false);
    assert.ok(ra.errors.some((e) => /100바이트 초과/.test(e)), ra.errors.join('\n'));

    const b = baseMeta();
    b.storeListingMd = b.storeListingMd.replace(
      `\`${curKw.en.text}\``,
      '`virtual pet, calligraphy,brush,brush,hi`',
    );
    const rb = checkStoreMetadata(b);
    assert.equal(rb.ok, false);
    assert.ok(rb.errors.some((e) => /쉼표 앞뒤 공백/.test(e)), rb.errors.join('\n'));
    assert.ok(rb.errors.some((e) => /중복 키워드/.test(e)), rb.errors.join('\n'));
    assert.ok(rb.errors.some((e) => /최소 3자 미만/.test(e)), rb.errors.join('\n'));
  });

  it('글자 수 상한 초과 및 문서 표기 수치 어긋남을 잡는다', () => {
    const a = baseMeta();
    a.storeListingMd = a.storeListingMd.replace(
      '**One word in ink, twenty-eight nights. Type a word; it answers with its body.** | 76 |',
      '**One word in ink, twenty-eight nights. Type a word each day; it answers with its body.** | 85 |',
    );
    const ra = checkStoreMetadata(a);
    assert.equal(ra.ok, false);
    assert.ok(ra.errors.some((e) => /상한 80자 초과/.test(e)), ra.errors.join('\n'));

    const b = baseMeta();
    const curKoChars = parseStoreListing(b.storeListingMd).longDesc.ko.declaredChars;
    const fmt = (n) => n.toLocaleString('en-US');
    const wrongKo = curKoChars + 45;
    b.storeListingMd = b.storeListingMd.replace(`### 3-1. 한국어 (${fmt(curKoChars)}자)`, `### 3-1. 한국어 (${fmt(wrongKo)}자)`);
    const rb = checkStoreMetadata(b);
    assert.equal(rb.ok, false);
    assert.ok(rb.errors.some((e) => new RegExp(`문서 표기 글자 수\\(${wrongKo}\\) ≠ 실제\\(${curKoChars}\\)`).test(e)), rb.errors.join('\n'));
  });

  it('금지어(느낌표·이모지·효능·아동·타사 상표·단독 광고/결제·위기 번호/용어)와 심사 메모 ML Kit 변형을 잡는다', () => {
    const a = baseMeta();
    a.storeListingMd = a.storeListingMd.replace('아침마다 간밤의 꿈 한 장', '아침마다 힐링 꿈 한 장! ✨');
    const ra = checkStoreMetadata(a);
    assert.equal(ra.ok, false);
    assert.ok(ra.errors.some((e) => /느낌표 금지/.test(e)), ra.errors.join('\n'));
    assert.ok(ra.errors.some((e) => /이모지 금지/.test(e)), ra.errors.join('\n'));
    assert.ok(ra.errors.some((e) => /효능·정신건강 표현 금지/.test(e)), ra.errors.join('\n'));

    // 한글 '위로' 정밀화: 방향/선행 한글은 오탐 0, 감정 위로는 차단
    const dirOk = baseMeta();
    dirOk.storeListingMd = dirOk.storeListingMd.replace('한지 위에 먹 한 방울이 떨어져요.', '한지 위로 먹 한 방울이 떨어져요.');
    assert.equal(checkStoreMetadata(dirOk).ok, true, checkStoreMetadata(dirOk).errors.join('\n'));
    const comfortBad = baseMeta();
    comfortBad.storeListingMd = comfortBad.storeListingMd.replace('아침마다 간밤의 꿈 한 장', '아침마다 마음을 위로해요');
    assert.ok(checkStoreMetadata(comfortBad).errors.some((e) => /효능·정신건강 표현 금지/.test(e)));

    // 한국어/영어 D-05 허용구는 통과, 단독 광고/결제 없음 약속은 차단
    const koD05Ok = baseMeta();
    const curParsed = parseStoreListing(koD05Ok.storeListingMd);
    const curKoLen = curParsed.longDesc.ko.declaredChars;
    const curEnLen = curParsed.longDesc.en.declaredChars;
    const fmt = (n) => n.toLocaleString('en-US');
    koD05Ok.storeListingMd = koD05Ok.storeListingMd
      .replace('확률형 아이템, 화면을 가리는 광고, 에너지 제한은 없어요.', '화면을 가리는 광고는 없어요. 확률형 아이템과 에너지 제한도 없어요.')
      .replace(`### 3-1. 한국어 (${fmt(curKoLen)}자)`, `### 3-1. 한국어 (${fmt(curKoLen + 5)}자)`)
      .replace(`| 긴 설명(양 스토어) | 4000자 | ${fmt(curKoLen)} | ${fmt(curEnLen)} | 통과 |`, `| 긴 설명(양 스토어) | 4000자 | ${fmt(curKoLen + 5)} | ${fmt(curEnLen)} | 통과 |`);
    assert.equal(checkStoreMetadata(koD05Ok).ok, true, checkStoreMetadata(koD05Ok).errors.join('\n'));

    // 죄책감·벌칙·스트릭 압박 표현 차단(영문 변형 guilty·penalties·punish/punishment/punishing/punished·streaks 포함)
    const guiltBad = baseMeta();
    guiltBad.storeListingMd = guiltBad.storeListingMd
      .replace('아침마다 간밤의 꿈 한 장', '스트릭 벌칙 없는 꿈 한 장')
      .replace("Each morning, last night's dream", 'Keep your daily streak with no penalty');
    const rg = checkStoreMetadata(guiltBad);
    assert.equal(rg.ok, false);
    assert.ok(rg.errors.some((e) => /8절 캡션 #7\(ko\).*죄책감·벌칙·스트릭/.test(e)), rg.errors.join('\n'));
    assert.ok(rg.errors.some((e) => /8절 캡션 #7\(en\).*죄책감·벌칙·스트릭/.test(e)), rg.errors.join('\n'));

    for (const variant of ['guilty', 'penalties', 'punish', 'punishment', 'punishing', 'punished', 'streaks']) {
      const v = baseMeta();
      v.storeListingMd = v.storeListingMd.replace("Each morning, last night's dream", `Dream card without ${variant}`);
      const rv = checkStoreMetadata(v);
      assert.equal(rv.ok, false, variant);
      assert.ok(rv.errors.some((e) => /8절 캡션 #7\(en\).*죄책감·벌칙·스트릭/.test(e)), `${variant}: ${rv.errors.join('\n')}`);
    }

    const b = baseMeta();
    b.storeListingMd = b.storeListingMd
      .replace('No loot boxes, no ads that cover the screen', 'No loot boxes, no ads, ad-free, no in-app purchases, Tamagotchi')
      .replace('확률형 아이템, 화면을 가리는 광고, 에너지 제한은 없어요.', '광고가 없어요. 결제는 없어요.');
    const rb = checkStoreMetadata(b);
    assert.equal(rb.ok, false);
    assert.ok(rb.errors.some((e) => /3-1 긴 설명\(ko\).*단독 광고·결제 없음 약속 금지/.test(e)), rb.errors.join('\n'));
    assert.ok(rb.errors.some((e) => /3-2 긴 설명\(en\).*단독 광고·결제 없음 약속 금지/.test(e)), rb.errors.join('\n'));
    assert.ok(rb.errors.some((e) => /타사 상표/.test(e)), rb.errors.join('\n'));

    // 위기 번호·영문 위기 용어 공개 문구 차단
    const crisisBad = baseMeta();
    crisisBad.storeListingMd = crisisBad.storeListingMd
      .replace('아침마다 간밤의 꿈 한 장', '힘들면 109 위기 상담')
      .replace("Each morning, last night's dream", 'Call 988 crisis hotline');
    const rcCrisis = checkStoreMetadata(crisisBad);
    assert.ok(rcCrisis.errors.some((e) => /8절 캡션 #7\(ko\).*위기 기능 공개 소개 금지/.test(e)), rcCrisis.errors.join('\n'));
    assert.ok(rcCrisis.errors.some((e) => /8절 캡션 #7\(en\).*위기 기능 공개 소개 금지/.test(e)), rcCrisis.errors.join('\n'));

    // 9절 심사 메모: 한·영 ML Kit/Digital Ink/모델 다운로드 잔존 및 혼합 우회 차단, 영문 명시 부정은 통과
    const c = baseMeta();
    c.storeListingMd = c.storeListingMd.replace(
      '1.0은 키보드 입력판(ML Kit 미포함, withInkRecognizer.enabled=false)이므로 첫 한 마디 입력에 모델 내려받기·네트워크가 필요하지 않다(기기 안 완전 오프라인 동작)',
      'Uses Digital Ink handwriting recognition and requires a model download on first launch.',
    );
    assert.ok(checkStoreMetadata(c).errors.some((e) => /9절 심사 메모.*ML Kit/.test(e)));

    const cMixed = baseMeta();
    cMixed.storeListingMd = cMixed.storeListingMd.replace(
      '1.0은 키보드 입력판(ML Kit 미포함, withInkRecognizer.enabled=false)이므로 첫 한 마디 입력에 모델 내려받기·네트워크가 필요하지 않다(기기 안 완전 오프라인 동작)',
      'ML Kit 미포함이지만 Digital Ink 모델을 내려받는다.',
    );
    assert.ok(checkStoreMetadata(cMixed).errors.some((e) => /9절 심사 메모.*ML Kit/.test(e)));

    const cEnNegOk = baseMeta();
    cEnNegOk.storeListingMd = cEnNegOk.storeListingMd.replace(
      '1.0은 키보드 입력판(ML Kit 미포함, withInkRecognizer.enabled=false)이므로 첫 한 마디 입력에 모델 내려받기·네트워크가 필요하지 않다(기기 안 완전 오프라인 동작)',
      '1.0 uses keyboard input only (ML Kit not included; no model download required).',
    );
    assert.equal(checkStoreMetadata(cEnNegOk).ok, true, checkStoreMetadata(cEnNegOk).errors.join('\n'));
  });

  it('3·4절 1.0 미포함 손글씨 표현 잔존 및 7절 Data safety/App Privacy ML Kit 능동 선언을 잡는다', () => {
    const a = baseMeta();
    const curKw = parseStoreListing(a.storeListingMd).keywords;
    a.storeListingMd = a.storeListingMd
      .replace('건넨 한 마디의 뜻이 몽망이의 몸짓과 먹빛과 꿈에 스며요.', '글씨의 모양은 몸에, 말의 뜻은 몸짓과 먹빛과 꿈에 스며요.')
      .replace(`\`${curKw.ko.text}\``, '`가상펫,펫,수묵,한지,붓,서예,손글씨,캘리그라피,낱말,꿈,한글,동양화`')
      .replace(`\`${curKw.en.text}\``, '`virtual pet,calligraphy,brush,handwriting,hangul,korean,inkwash,cozy,dream,hanji,cute,letters,tiny`');
    const ra = checkStoreMetadata(a);
    assert.equal(ra.ok, false);
    assert.ok(ra.errors.some((e) => /3-1 긴 설명\(ko\).*손글씨 표현 잔존/.test(e)), ra.errors.join('\n'));
    assert.ok(ra.errors.some((e) => /4 키워드\(ko 권장\).*손글씨 표현 잔존/.test(e)), ra.errors.join('\n'));
    assert.ok(ra.errors.some((e) => /4 키워드\(en\).*손글씨 표현 잔존/.test(e)), ra.errors.join('\n'));

    const b = baseMeta();
    b.storeListingMd = b.storeListingMd
      .replace('| Identifiers > **Device ID** | **아니요** |', '| Identifiers > **Device ID** | **예** |')
      .replace('1.0은 ML Kit 미포함(`withInkRecognizer.enabled=false`)', 'ML Kit 손글씨 인식이 Google로 보내는 설치별 식별자');
    const rb = checkStoreMetadata(b);
    assert.equal(rb.ok, false);
    assert.ok(rb.errors.some((e) => /7-1 표에 1\.0 미포함 ML Kit/.test(e)), rb.errors.join('\n'));
    assert.ok(rb.errors.some((e) => /7-2 Apple App Privacy.*아니요/.test(e)), rb.errors.join('\n'));

    // 7절 표 바깥 본문·불릿에 ML Kit 능동 표현이 섞여도 잡는다(표 행이 아닌 '|' 시작 줄 포함), 정상 부정 표현은 통과
    const c = baseMeta();
    c.storeListingMd = c.storeListingMd.replace(
      "- '선택적 공개(optional disclosure)' 예외로 링크·맡겨 두기를 빼는 길은 쓰지 않는다",
      "- ML Kit Digital Ink 손글씨 인식 모델을 내려받아 쓴다\n- '선택적 공개(optional disclosure)' 예외로 링크·맡겨 두기를 빼는 길은 쓰지 않는다",
    );
    const rc = checkStoreMetadata(c);
    assert.equal(rc.ok, false);
    assert.ok(rc.errors.some((e) => /7절 본문에 1\.0 미포함 ML Kit/.test(e)), rc.errors.join('\n'));

    const cPipe = baseMeta();
    cPipe.storeListingMd = cPipe.storeListingMd.replace(
      "- '선택적 공개(optional disclosure)' 예외로 링크·맡겨 두기를 빼는 길은 쓰지 않는다",
      "| ML Kit 손글씨 인식을 사용한다\n- '선택적 공개(optional disclosure)' 예외로 링크·맡겨 두기를 빼는 길은 쓰지 않는다",
    );
    assert.ok(checkStoreMetadata(cPipe).errors.some((e) => /7절 본문에 1\.0 미포함 ML Kit/.test(e)));

    const cNegOk = baseMeta();
    cNegOk.storeListingMd = cNegOk.storeListingMd.replace(
      "- '선택적 공개(optional disclosure)' 예외로 링크·맡겨 두기를 빼는 길은 쓰지 않는다",
      "- 1.0은 ML Kit 미사용이며 손글씨 인식을 사용하지 않는다.\n- '선택적 공개(optional disclosure)' 예외로 링크·맡겨 두기를 빼는 길은 쓰지 않는다",
    );
    assert.equal(checkStoreMetadata(cNegOk).ok, true, checkStoreMetadata(cNegOk).errors.join('\n'));
  });

  it('정상 편집 탄력성: 영문명 확정 4열 표·임시 대안 제거·부제 공백·9절 접두 키 변경을 허용한다', () => {
    const edited = baseMeta();
    edited.storeListingMd = edited.storeListingMd
      .replace(/\| 대안\(Play 이름에 태그라인을 붙일 때\)[^\n]*\n/, '')
      .replace(/\| 부제 대안[^\n]*\n/, '')
      .replace(/\| 한국어\(낱말마다 3자 이상 판\)[^\n]*\n/, '')
      .replace(
        /\| 후보 \| 앱 이름 \| 상태 \|\n\|---\|---\|---\|\n\| ① \| \*\*Mongmangi: A Drop of Ink\*\* \(24자\) \| 1순위 \|\n\| ② \| Mong-mangE: A Drop of Ink \(25자\) \| 후보 \|\n\| ③ \| mongmangE: A Drop of Ink \(24자\) \| 오너 원안 \|/,
        '| 자리 | 문구 | 글자 수 | 근거 |\n|---|---|---|---|\n| 앱 이름(양 스토어) | **Mongmangi: A Drop of Ink** | 24 | D-06 확정 |',
      )
      .replace(
        '- App Store 부제: **`Raise it with one word a day`(28자)** 권장(aso-geo 1-2). 대안 `One word in ink, 28 nights`(26자 — FACTS 태그라인을 숫자로 줄인 것, 숫자 표기는 원어민 검수 때 판단). v2 안 `Draw one stroke a day`는 버림(D-26).',
        '- App Store 부제: **`Raise it with one word a day` (28자)** 확정.',
      )
      .replace('| 계정 삭제 URL(Google Play 필수, v0.2) |', '| 계정 삭제 URL |');
    const r = checkStoreMetadata(edited);
    assert.equal(r.ok, true, r.errors.join('\n'));
  });

  it('site.mjs FACTS 태그라인·런처 이름·14세 고지·9절 필수 URL/이메일 어긋남을 잡는다', () => {
    const a = baseMeta();
    a.siteFacts = { ...a.siteFacts, ko: { ...a.siteFacts.ko, tagline: '다른 태그라인.' } };
    const ra = checkStoreMetadata(a);
    assert.equal(ra.ok, false);
    assert.ok(ra.errors.some((e) => /FACTS\.ko\.tagline/.test(e)), ra.errors.join('\n'));

    const b = baseMeta();
    b.launcherPluginSrc = "const KO_NAME = '다른 이름';";
    const rb = checkStoreMetadata(b);
    assert.equal(rb.ok, false);
    assert.ok(rb.errors.some((e) => /withLauncherName\.js/.test(e)), rb.errors.join('\n'));

    const c = baseMeta();
    c.storeListingMd = c.storeListingMd.replace('만 14세 이상을 대상으로 만들었어요.', '누구나 즐길 수 있어요.');
    const rc = checkStoreMetadata(c);
    assert.equal(rc.ok, false);
    assert.ok(rc.errors.some((e) => /만 14세 이상 대상 고지 누락/.test(e)), rc.errors.join('\n'));

    const d = baseMeta();
    d.storeListingMd = d.storeListingMd
      .replaceAll('https://mongmang.ink/privacy', 'https://example.invalid/p')
      .replaceAll('https://mongmang.ink/delete', 'https://example.invalid/d')
      .replace('`https://mongmang.ink`(ko) · `https://mongmang.ink/en`(en)', '`https://example.invalid`')
      .replace('FACTS F11은 hello@mongmang.ink', 'FACTS F11은 missing@example.invalid');
    const rd = checkStoreMetadata(d);
    assert.equal(rd.ok, false);
    assert.ok(rd.errors.some((e) => /9절 개인정보처리방침 URL/.test(e)), rd.errors.join('\n'));
    assert.ok(rd.errors.some((e) => /9절 계정 삭제 URL/.test(e)), rd.errors.join('\n'));
    assert.ok(rd.errors.some((e) => /9절 마케팅 URL/.test(e)), rd.errors.join('\n'));
    assert.ok(rd.errors.some((e) => /9절 개발자 이메일/.test(e)), rd.errors.join('\n'));
  });
});

describe('Day-0 iOS TestFlight 발사 게이트(--target testflight)', () => {
  const VALID_TEAM = 'Q7H2K9M4TZ';
  const baseDay0 = () => ({
    rootDir: ROOT,
    appJson: readJson('apps/mobile/app.json'),
    easJson: readJson('apps/mobile/eas.json'),
    widgetTargetSrc: readUtf8('apps/mobile/targets/widget/expo-target.config.js'),
    widgetPrivacyPlist: readUtf8('apps/mobile/targets/widget/PrivacyInfo.xcprivacy'),
    launcherPluginSrc: readUtf8('apps/mobile/plugins/withLauncherName.js'),
    testerKo: readUtf8('docs/release/privacy-policy-tester.ko.md'),
    testerEn: readUtf8('docs/release/privacy-policy-tester.en.md'),
  });

  it('기본 runPreflight는 appleTeamId="" 상태에서도 6/6 PASS를 유지하고, --target testflight는 현재 미기입 5건(Team ID + 오너 칸 4곳)을 정확히 검출한다', () => {
    const rc1 = runPreflight(ROOT);
    assert.equal(rc1.ok, true);
    assert.equal(rc1.results.length, 6);

    const tf = runTestFlightPreflight(ROOT);
    assert.equal(tf.target, 'testflight');
    assert.equal(tf.results.length, 7);
    assert.equal(tf.ok, false);
    // 앞 6개 기본 게이트는 모두 통과
    for (const r of tf.results.slice(0, 6)) assert.equal(r.ok, true, r.id);
    const day0Res = tf.results[6];
    assert.equal(day0Res.id, 'testflight-day0');
    assert.equal(day0Res.ok, false);
    assert.ok(day0Res.errors.some((e) => /appleTeamId가 비어 있음/.test(e)), day0Res.errors.join('\n'));
    assert.equal(tf.day0.teamId.source, 'missing');
    assert.equal(tf.day0.teamId.valid, false);
    const missing = tf.day0.ownerPlaceholders.filter((p) => p.status === 'missing');
    assert.equal(missing.length, 4, JSON.stringify(missing, null, 2));
    assert.deepEqual(
      missing.map((p) => p.slot),
      ['[게시일 — 오너 기입]', '[성명 또는 상호 — 오너 기입]', '[Posting date — owner to fill]', '[Name or business name — owner to fill]'],
    );
  });

  it('--team-id 시뮬레이션 주입 시 위젯 전파가 통과하고, 오너 2값(--effective-date·--privacy-officer)까지 주입하면 7/7 PASS한다', () => {
    const teamOnly = runTestFlightPreflight(ROOT, { teamId: VALID_TEAM });
    assert.equal(teamOnly.day0.teamId.valid, true);
    assert.equal(teamOnly.day0.teamId.source, 'cli-simulation');
    assert.equal(teamOnly.day0.widgetPropagation.ok, true);
    assert.equal(teamOnly.day0.widgetPropagation.resolvedIosAppleTeamId, VALID_TEAM);
    assert.equal(teamOnly.day0.widgetPropagation.widgetBundleIdentifier, 'com.piousangel.mongmange.widget');
    assert.deepEqual(teamOnly.day0.widgetPropagation.widgetAppGroups, ['group.com.piousangel.mongmange']);
    // 오너 기입 칸 4곳이 남았으므로 전체 ok는 아직 false
    assert.equal(teamOnly.ok, false);
    assert.equal(teamOnly.results[6].errors.length, 4);

    const fullSim = runTestFlightPreflight(ROOT, {
      teamId: VALID_TEAM,
      effectiveDate: '2026-12-22',
      privacyOfficer: '시험상호',
    });
    assert.equal(fullSim.ok, true, JSON.stringify(fullSim.results[6].errors, null, 2));
    assert.equal(fullSim.results.length, 7);
    assert.ok(fullSim.day0.ownerPlaceholders.every((p) => p.status === 'filled-via-cli'));

    // env 기반 주입도 동일하게 동작한다
    const envSim = runTestFlightPreflight(ROOT, {
      teamId: VALID_TEAM,
      env: { POLICY_EFFECTIVE_DATE: '2026-12-22', PRIVACY_OFFICER: '시험상호' },
    });
    assert.equal(envSim.ok, true, JSON.stringify(envSim.results[6].errors, null, 2));
    assert.ok(envSim.day0.ownerPlaceholders.every((p) => p.status === 'filled-via-env'));
  });

  it('변이 탐지: 자리표시자 Team ID·PrivacyInfo 누락·eas closed-test 훼손·테스터 방침 iOS 누락·잘못된 시행일/상호를 잡는다', () => {
    // 1) 자리표시자 Team ID
    const badTeam = checkTestFlightDay0({ ...baseDay0(), teamIdOverride: 'TEAMID1234' });
    assert.equal(badTeam.ok, false);
    assert.ok(badTeam.errors.some((e) => /자리표시자/.test(e)), badTeam.errors.join('\n'));

    // 2) 위젯 PrivacyInfo 누락 + eas closed-test 변조
    const badCfg = baseDay0();
    badCfg.widgetPrivacyPlist = '';
    badCfg.easJson.build['closed-test'].autoIncrement = false;
    const rCfg = checkTestFlightDay0({ ...badCfg, teamIdOverride: VALID_TEAM, effectiveDate: '2026-12-22', privacyOfficer: '시험상호' });
    assert.equal(rCfg.ok, false);
    assert.ok(rCfg.errors.some((e) => /PrivacyInfo\.xcprivacy 누락/.test(e)), rCfg.errors.join('\n'));
    assert.ok(rCfg.errors.some((e) => /closed-test\.autoIncrement/.test(e)), rCfg.errors.join('\n'));

    // 3) 테스터 방침에서 iOS TestFlight·iCloud·Apple Inc. 제거 시 탐지
    const badDoc = baseDay0();
    badDoc.testerKo = badDoc.testerKo.replaceAll('TestFlight', 'Play').replaceAll('iCloud', 'Backup').replaceAll('Apple Inc.', 'Corp');
    const rDoc = checkTestFlightDay0({ ...badDoc, teamIdOverride: VALID_TEAM, effectiveDate: '2026-12-22', privacyOfficer: '시험상호' });
    assert.equal(rDoc.ok, false);
    assert.ok(rDoc.errors.some((e) => /iOS TestFlight 표기 누락/.test(e)), rDoc.errors.join('\n'));
    assert.ok(rDoc.errors.some((e) => /iCloud/.test(e)), rDoc.errors.join('\n'));
    assert.ok(rDoc.errors.some((e) => /Apple Inc\./.test(e)), rDoc.errors.join('\n'));

    // 4) 잘못된 시행일·보호책임자(오류에 원본 상호 값은 싣지 않는다)
    const badOwner = checkTestFlightDay0({
      ...baseDay0(),
      teamIdOverride: VALID_TEAM,
      effectiveDate: '2026-02-30',
      privacyOfficer: '[미정상호]',
    });
    assert.equal(badOwner.ok, false);
    assert.ok(badOwner.errors.some((e) => /POLICY_EFFECTIVE_DATE/.test(e)), badOwner.errors.join('\n'));
    assert.ok(badOwner.errors.some((e) => /PRIVACY_OFFICER/.test(e)), badOwner.errors.join('\n'));
    assert.ok(badOwner.errors.every((e) => !e.includes('[미정상호]')), badOwner.errors.join('\n'));
  });

  it('CLI 인자 해석 및 --target testflight 프로세스 실행을 검증한다', () => {
    assert.equal(parsePreflightArgs([]).target, 'rc1');
    assert.equal(parsePreflightArgs(['--target', 'testflight', '--team-id', VALID_TEAM]).teamId, VALID_TEAM);
    assert.match(parsePreflightArgs(['--target', 'bogus']).error, /--target/);
    assert.match(parsePreflightArgs(['--team-id', VALID_TEAM]).error, /--target testflight/);
    assert.match(parsePreflightArgs(['--nope']).error, /모르는 인자/);
    for (const blankArgs of [
      ['--target', '   '],
      ['--target', 'testflight', '--team-id', '   '],
      ['--target', 'testflight', '--team-id='],
      ['--target', 'testflight', '--effective-date', '   '],
      ['--target', 'testflight', '--privacy-officer', '   '],
    ]) {
      assert.match(parsePreflightArgs(blankArgs).error, /값이 없습니다/, blankArgs.join(' '));
    }

    // 현재 저장소에서 --target testflight는 미기입 항목을 잡아 종료 코드 1
    const cleanEnv = { ...process.env };
    delete cleanEnv.POLICY_EFFECTIVE_DATE;
    delete cleanEnv.PRIVACY_OFFICER;
    const rawTf = spawnSync(process.execPath, [CLI, '--target', 'testflight', '--json'], { encoding: 'utf8', env: cleanEnv, timeout: 10_000 });
    assert.equal(rawTf.status, 1, rawTf.stderr || rawTf.stdout);
    const rawJson = JSON.parse(rawTf.stdout);
    assert.equal(rawJson.ok, false);
    assert.equal(rawJson.results.length, 7);
    assert.equal(rawJson.day0.ownerPlaceholders.filter((p) => p.status === 'missing').length, 4);

    // 전체 시뮬레이션 주입 시 종료 코드 0 (7/7 PASS)
    const simTf = spawnSync(
      process.execPath,
      [CLI, '--target', 'testflight', '--team-id', VALID_TEAM, '--effective-date', '2026-12-22', '--privacy-officer', '시험상호', '--json'],
      { encoding: 'utf8', env: cleanEnv, timeout: 10_000 },
    );
    assert.equal(simTf.status, 0, simTf.stderr || simTf.stdout);
    const simJson = JSON.parse(simTf.stdout);
    assert.equal(simJson.ok, true);
    assert.equal(simJson.results.length, 7);
    assert.equal(simJson.day0.widgetPropagation.ok, true);

    // 잘못된 인자·공백 전용 옵션값은 조용히 폴백하지 않고 종료 코드 2
    for (const badArgs of [
      ['--target', 'invalid'],
      ['--target', 'testflight', '--team-id', '   '],
      ['--target', 'testflight', '--effective-date', '   '],
      ['--target', 'testflight', '--privacy-officer', '   '],
    ]) {
      const badCli = spawnSync(process.execPath, [CLI, ...badArgs], { encoding: 'utf8', env: cleanEnv, timeout: 10_000 });
      assert.equal(badCli.status, 2, badArgs.join(' '));
    }
  });
});
