// iOS Apple Privacy Manifest(PrivacyInfo.xcprivacy) 및 TestFlight 서명/권한 정합성 검증.
// ① 본 앱(app.json ios.privacyManifests)이 @expo/config-plugins PrivacyInfo 병합·XML 직렬화를 통과하고
//    NSPrivacyTracking=false + UserDefaults(CA92.1·1C8F.1)를 선언하는지 고정
// ② iOS 위젯 확장(targets/widget/PrivacyInfo.xcprivacy)이 유효한 plist XML이며 App Group UserDefaults(1C8F.1)를
//    선언하고 @expo/fingerprint에 포함되는지 고정(ITMS-91053 방지)
// ③ closed-test / production iOS 플러그인 체인이 privacyManifests를 훼손하지 않는지 고정
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

type AccessedApiType = {
  NSPrivacyAccessedAPIType: string;
  NSPrivacyAccessedAPITypeReasons: string[];
};
type PrivacyManifest = {
  NSPrivacyTracking?: boolean;
  NSPrivacyTrackingDomains?: string[];
  NSPrivacyCollectedDataTypes?: unknown[];
  NSPrivacyAccessedAPITypes?: AccessedApiType[];
};
type Config = {
  ios?: {
    bundleIdentifier?: string;
    associatedDomains?: string[];
    appleTeamId?: string;
    infoPlist?: Record<string, unknown>;
    privacyManifests?: PrivacyManifest;
  };
  android?: { package?: string; intentFilters?: Array<Record<string, unknown>> };
  plugins?: unknown[];
};
type Plugin = (c: Config, p?: Record<string, unknown>) => Config;

const root = join(__dirname, '..');
const app = (JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')) as { expo: Config }).expo;
const widgetPlistRaw = readFileSync(join(root, 'targets/widget/PrivacyInfo.xcprivacy'), 'utf8');
const widgetSwift = readFileSync(join(root, 'targets/widget/MongWidget.swift'), 'utf8');
const bridgeSwift = readFileSync(join(root, 'modules/widget-bridge/ios/WidgetBridgeModule.swift'), 'utf8');

const req = createRequire(import.meta.url);
type PlistApi = { parse: (xml: string) => PrivacyManifest; build: (obj: unknown) => string };
const plistMod = req('@expo/plist') as PlistApi & { default?: PlistApi };
const plist: PlistApi = plistMod.default ?? plistMod;
const { mergePrivacyInfo } = req('@expo/config-plugins/build/ios/PrivacyInfo') as {
  mergePrivacyInfo: (existing: PrivacyManifest, next: PrivacyManifest) => PrivacyManifest;
};
const withClosedTest = req('../plugins/withClosedTest.js') as Plugin;
const withAppLinks = req('../plugins/withAppLinks.js') as Plugin;
const withLauncherName = req('../plugins/withLauncherName.js') as Plugin;

const TEAM = 'Q7H2K9M4TZ';

describe('iOS Apple Privacy Manifest (본 앱 + 위젯 확장)', () => {
  it('app.json ios.privacyManifests가 추적 0 + UserDefaults(CA92.1·1C8F.1)를 선언하고 Expo PrivacyInfo 병합·직렬화를 통과한다', () => {
    const pm = app.ios?.privacyManifests;
    expect(pm).toBeDefined();
    expect(pm?.NSPrivacyTracking).toBe(false);
    expect(pm?.NSPrivacyTrackingDomains).toEqual([]);
    expect(pm?.NSPrivacyCollectedDataTypes).toEqual([]);

    const merged = mergePrivacyInfo({}, pm!);
    const xml = plist.build(merged);
    const roundTrip = plist.parse(xml);
    expect(roundTrip.NSPrivacyTracking).toBe(false);
    expect(roundTrip.NSPrivacyTrackingDomains).toEqual([]);
    expect(roundTrip.NSPrivacyCollectedDataTypes).toEqual([]);
    const ud = roundTrip.NSPrivacyAccessedAPITypes?.find((t) => t.NSPrivacyAccessedAPIType === 'NSPrivacyAccessedAPICategoryUserDefaults');
    expect(ud?.NSPrivacyAccessedAPITypeReasons).toEqual(expect.arrayContaining(['CA92.1', '1C8F.1']));
  });

  it('targets/widget/PrivacyInfo.xcprivacy가 유효한 Apple plist XML이며 App Group UserDefaults(1C8F.1)와 추적 0을 선언한다', () => {
    const parsed = plist.parse(widgetPlistRaw);
    expect(parsed.NSPrivacyTracking).toBe(false);
    expect(parsed.NSPrivacyTrackingDomains).toEqual([]);
    expect(parsed.NSPrivacyCollectedDataTypes).toEqual([]);
    expect(parsed.NSPrivacyAccessedAPITypes).toEqual([
      {
        NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
        NSPrivacyAccessedAPITypeReasons: ['1C8F.1'],
      },
    ]);
  });

  it('Swift 네이티브 코드의 UserDefaults(suiteName:) 사용처(본 앱·위젯) 모두 1C8F.1 사유로 덮인다', () => {
    expect(bridgeSwift).toContain('UserDefaults(suiteName:');
    expect(widgetSwift).toContain('UserDefaults(suiteName:');

    const appReasons =
      app.ios?.privacyManifests?.NSPrivacyAccessedAPITypes?.find((t) => t.NSPrivacyAccessedAPIType === 'NSPrivacyAccessedAPICategoryUserDefaults')
        ?.NSPrivacyAccessedAPITypeReasons ?? [];
    const widgetReasons =
      plist
        .parse(widgetPlistRaw)
        .NSPrivacyAccessedAPITypes?.find((t) => t.NSPrivacyAccessedAPIType === 'NSPrivacyAccessedAPICategoryUserDefaults')
        ?.NSPrivacyAccessedAPITypeReasons ?? [];

    expect(appReasons).toContain('1C8F.1');
    expect(widgetReasons).toContain('1C8F.1');
  });

  it('closed-test(TestFlight) 및 production iOS 플러그인 체인이 privacyManifests를 그대로 보존한다', () => {
    const closedEnv = { EAS_BUILD: 'true', EAS_BUILD_PROFILE: 'closed-test', EAS_BUILD_PLATFORM: 'ios', MONG_CLOSED_TEST: '1' };
    const closedOut = withLauncherName(
      withAppLinks(withClosedTest(app, { env: closedEnv }), { env: closedEnv, appleTeamId: TEAM }),
      { env: closedEnv },
    );
    expect(closedOut.ios?.privacyManifests).toEqual(app.ios?.privacyManifests);
    expect(closedOut.ios?.appleTeamId).toBe(TEAM);

    const prodEnv = { EAS_BUILD: 'true', EAS_BUILD_PROFILE: 'production', EAS_BUILD_PLATFORM: 'ios' };
    const prodOut = withLauncherName(
      withAppLinks(withClosedTest(app, { env: prodEnv }), { env: prodEnv, appleTeamId: TEAM }),
      { env: prodEnv },
    );
    expect(prodOut.ios?.privacyManifests).toEqual(app.ios?.privacyManifests);
    expect(prodOut.ios?.appleTeamId).toBe(TEAM);
  });

  it('targets/widget/PrivacyInfo.xcprivacy가 iOS fingerprint 해시 소스에 자동 포함된다', async () => {
    const fp = req(req.resolve('@expo/fingerprint', { paths: [req.resolve('expo-updates/package.json')] })) as {
      createFingerprintAsync: (r: string, o: object) => Promise<{ sources: Array<{ filePath?: string; debugInfo?: unknown }> }>;
    };
    const { sources } = await fp.createFingerprintAsync(root, { platforms: ['ios'], debug: true });
    const files: string[] = [];
    const walk = (n: { path?: string; children?: unknown[] }) => (n.children ? n.children.forEach((c) => walk(c as typeof n)) : n.path && files.push(n.path));
    walk((sources.find((s) => s.filePath === 'targets')?.debugInfo ?? {}) as { children?: unknown[] });
    expect(files).toContain('targets/widget/PrivacyInfo.xcprivacy');
  }, 60_000);
});
