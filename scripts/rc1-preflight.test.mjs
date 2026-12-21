// RC1 사전 출시 게이트 시험(R4 TestFlight · R5 출시 관문 · 스토어 메타/스크린샷 규격 · K1 동기화 · S3/Q13):
// ① 실제 저장소가 모든 항목 통과 ② 각 위반 변이(알파 아이콘·스크린샷 비율/위기 화면·메타 글자/바이트/금지어/정본 어긋남·수출 규정 누락·금지 SDK 등)를 빠짐없이 잡는다.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
  parsePngHeader,
  parseStoreListing,
  runPreflight,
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

  it('금지 권한(마이크·ML Kit) 및 위젯 App Group 불일치를 잡는다', () => {
    const a = baseStore();
    const audio = a.appJson.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-audio');
    audio[1].microphonePermission = true;
    assert.equal(checkStoreConfig(a).ok, false);

    const b = baseStore();
    b.appJson.expo.ios.entitlements['com.apple.security.application-groups'] = ['group.wrong'];
    assert.equal(checkStoreConfig(b).ok, false);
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

    const featuredBad = validateScreenshotEntries([rgbShot('01.png', 844, 1688), rgbShot('02.png', 844, 1688)], 'play-game-featured');
    assert.ok(featuredBad.some((e) => /2장이 규격 범위\(3~8장\)/.test(e)), featuredBad.join('\n'));
    assert.ok(featuredBad.some((e) => /최소 규격/.test(e)), featuredBad.join('\n'));
    assert.ok(featuredBad.some((e) => /16:9/.test(e)), featuredBad.join('\n'));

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
    a.storeListingMd = a.storeListingMd.replace(
      '`가상펫,펫,수묵,한지,붓,서예,손글씨,캘리그라피,낱말,꿈,한글,동양화`',
      '`가상펫,펫,수묵,한지,붓,서예,손글씨,캘리그라피,낱말,꿈,한글,동양화,수묵화`',
    );
    const ra = checkStoreMetadata(a);
    assert.equal(ra.ok, false);
    assert.ok(ra.errors.some((e) => /100바이트 초과/.test(e)), ra.errors.join('\n'));

    const b = baseMeta();
    b.storeListingMd = b.storeListingMd.replace(
      '`virtual pet,calligraphy,brush,handwriting,hangul,korean,inkwash,cozy,dream,hanji,cute,letters,tiny`',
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
    b.storeListingMd = b.storeListingMd.replace('### 3-1. 한국어 (890자)', '### 3-1. 한국어 (915자)');
    const rb = checkStoreMetadata(b);
    assert.equal(rb.ok, false);
    assert.ok(rb.errors.some((e) => /문서 표기 글자 수\(915\) ≠ 실제\(890\)/.test(e)), rb.errors.join('\n'));
  });

  it('금지어(느낌표·이모지·효능·아동·타사 상표·단독 no ads·위기 공개)와 심사 메모 ML Kit 잔존을 잡는다', () => {
    const a = baseMeta();
    a.storeListingMd = a.storeListingMd.replace('아침마다 간밤의 꿈 한 장', '아침마다 힐링 꿈 한 장! ✨');
    const ra = checkStoreMetadata(a);
    assert.equal(ra.ok, false);
    assert.ok(ra.errors.some((e) => /느낌표 금지/.test(e)), ra.errors.join('\n'));
    assert.ok(ra.errors.some((e) => /이모지 금지/.test(e)), ra.errors.join('\n'));
    assert.ok(ra.errors.some((e) => /효능·정신건강 표현 금지/.test(e)), ra.errors.join('\n'));

    const b = baseMeta();
    b.storeListingMd = b.storeListingMd.replace('No loot boxes, no ads that cover the screen', 'No loot boxes, no ads, Tamagotchi');
    const rb = checkStoreMetadata(b);
    assert.equal(rb.ok, false);
    assert.ok(rb.errors.some((e) => /단독 'no ads' 약속 금지/.test(e)), rb.errors.join('\n'));
    assert.ok(rb.errors.some((e) => /타사 상표/.test(e)), rb.errors.join('\n'));

    const c = baseMeta();
    c.storeListingMd = c.storeListingMd.replace(
      '1.0은 키보드 입력판(ML Kit 미포함, withInkRecognizer.enabled=false)이므로 첫 한 마디 입력에 모델 내려받기·네트워크가 필요하지 않다(기기 안 완전 오프라인 동작)',
      '첫 한 마디를 쓸 때 손글씨 인식 모델을 한 번 내려받으므로 네트워크가 필요하다',
    );
    const rc = checkStoreMetadata(c);
    assert.equal(rc.ok, false);
    assert.ok(rc.errors.some((e) => /손글씨 인식 모델 내려받기 안내 잔존/.test(e)), rc.errors.join('\n'));
  });

  it('site.mjs FACTS 태그라인·런처 이름·14세 고지·9절 필수 URL 어긋남을 잡는다', () => {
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
  });
});
