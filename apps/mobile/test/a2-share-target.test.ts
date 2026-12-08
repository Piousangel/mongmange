// A2·V53 share-target(DECISIONS 2026-12-02 '공유 채널') — 보내는 쪽 네이티브 선언·모듈·꺼짐 보장.
// 실제 prebuild·컴파일은 12-12 EAS 리허설에서 처음 본다(이 시험은 config plugin이 낸 Info.plist·Manifest 조각과 소스 계약만 고정).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createShareDirect } from '../src/share/direct';
import { DEV_BUILD_ON, FEATURE_DEFAULTS } from '../src/features';

const root = join(__dirname, '..');
const req = createRequire(import.meta.url);
type Mod = { modResults: unknown };
type ModFn = (c: Record<string, unknown>) => Promise<Mod>;
type Mods = { mods?: { ios?: { infoPlist?: ModFn }; android?: { manifest?: ModFn } } };
const plugin = req('../plugins/withShareTarget.js') as ((c: Record<string, unknown>) => Mods) & {
  _test: { addSchemes: (p: Record<string, unknown>) => Record<string, unknown>; addQueries: (m: Record<string, unknown>) => Record<string, unknown>; IOS_SCHEMES: string[]; ANDROID_PACKAGES: string[] };
};
const app = (JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')) as { expo: { plugins: unknown[]; android: { intentFilters: Array<{ action: string }> }; ios: { entitlements: Record<string, unknown> } } }).expo;
const read = (p: string) => readFileSync(join(root, p), 'utf8');

const run = async (modResultsIos: Record<string, unknown>, modResultsAndroid: Record<string, unknown>) => {
  const out = plugin({});
  const base = { projectRoot: root, platformProjectRoot: root, introspect: true };
  const ios = await out.mods!.ios!.infoPlist!({ ...out, modResults: modResultsIos, modRequest: { ...base, platform: 'ios', modName: 'infoPlist' } });
  const android = await out.mods!.android!.manifest!({ ...out, modResults: modResultsAndroid, modRequest: { ...base, platform: 'android', modName: 'manifest' } });
  return { ios: ios.modResults, android: android.modResults };
};

describe('config plugin 조각(보내는 쪽 선언 두 가지뿐)', () => {
  it('iOS Info.plist: LSApplicationQueriesSchemes = instagram-stories 하나(기존 값 보존, 되풀이 무해)', async () => {
    const a = (await run({}, { manifest: {} })).ios;
    expect(a).toEqual({ LSApplicationQueriesSchemes: ['instagram-stories'] });
    const b = (await run({ LSApplicationQueriesSchemes: ['fb', 'instagram-stories'], CFBundleName: 'x' }, { manifest: {} })).ios;
    expect(b).toEqual({ LSApplicationQueriesSchemes: ['fb', 'instagram-stories'], CFBundleName: 'x' });
  });
  it('Android Manifest: <queries> 패키지 3개(Instagram·Threads·KakaoTalk), 기존 queries 보존, 되풀이 무해', async () => {
    const want = ['com.instagram.android', 'com.instagram.barcelona', 'com.kakao.talk'];
    const a = (await run({}, { manifest: {} })).android as { manifest: { queries: Array<{ package: Array<{ $: Record<string, string> }> }> } };
    expect(a.manifest.queries).toEqual([{ package: want.map((n) => ({ $: { 'android:name': n } })) }]);
    const prior = { manifest: { queries: [{ intent: [{ action: [{ $: { 'android:name': 'x' } }] }], package: [{ $: { 'android:name': 'com.kakao.talk' } }] }] } };
    const b = (await run({}, prior)).android as typeof a & { manifest: { queries: Array<{ intent?: unknown[] }> } };
    expect(b.manifest.queries).toHaveLength(1);
    expect(b.manifest.queries[0]!.intent).toHaveLength(1);
    expect(b.manifest.queries[0]!.package.map((p) => p.$['android:name'])).toEqual(['com.kakao.talk', 'com.instagram.android', 'com.instagram.barcelona']);
  });
  it('받는 쪽·권한 0: 매니페스트에 application·permission·intent-filter를 더하지 않고, 상수는 이 둘뿐', async () => {
    const out = (await run({}, { manifest: {} })).android as { manifest: Record<string, unknown> };
    expect(Object.keys(out.manifest)).toEqual(['queries']);
    expect(plugin._test.IOS_SCHEMES).toEqual(['instagram-stories']);
    expect(plugin._test.ANDROID_PACKAGES).toHaveLength(3);
    expect(read('plugins/withShareTarget.js').replace(/^\s*\/\/.*$/gm, '')).not.toMatch(/QUERY_ALL_PACKAGES|ACTION_SEND|NSExtension|withEntitlementsPlist|withXcodeProject/);
  });
  it('LSApplicationQueriesSchemes가 배열이 아니면 prebuild를 멈춘다', () => {
    expect(() => plugin._test.addSchemes({ LSApplicationQueriesSchemes: 'x' })).toThrow(/withShareTarget/);
  });
  it('app.json: 플러그인 등록(apple-targets보다 앞), 앱 링크 intentFilter·App Group은 그대로(받는 필터 0)', () => {
    const names = app.plugins.map((p) => (Array.isArray(p) ? p[0] : p));
    expect(names).toContain('./plugins/withShareTarget');
    expect(names.indexOf('./plugins/withShareTarget')).toBeLessThan(names.indexOf('@bacons/apple-targets'));
    expect(app.android.intentFilters.map((f) => f.action)).toEqual(['VIEW']);
    expect(app.ios.entitlements).toEqual({ 'com.apple.security.application-groups': ['group.com.piousangel.mongmange'] });
  });
});

describe('네이티브 소스 계약', () => {
  const swift = read('modules/share-target/ios/ShareTargetModule.swift');
  const kt = read('modules/share-target/android/src/main/java/expo/modules/sharetarget/ShareTargetModule.kt');
  it('플러그인과 같은 스킴·패키지, 모듈 이름 ShareTarget·JS 면 이름 일치', () => {
    expect(swift).toContain('"instagram-stories"');
    for (const p of plugin._test.ANDROID_PACKAGES) expect(kt).toContain(`"${p}"`);
    expect(swift).toContain('Name("ShareTarget")');
    expect(kt).toContain('Name("ShareTarget")');
    expect(read('modules/share-target/index.ts')).toContain("requireOptionalNativeModule<ShareTargetNative>('ShareTarget')");
    const cfg = JSON.parse(read('modules/share-target/expo-module.config.json')) as { apple: { modules: string[] }; android: { modules: string[] } };
    expect(cfg.apple.modules).toEqual(['ShareTargetModule']);
    expect(cfg.android.modules).toEqual(['expo.modules.sharetarget.ShareTargetModule']);
  });
  it('Swift: 동기 Function(...) 뒤에 runOnQueue 금지(AsyncFunction에만 있음 — 빌드 전체 실패), isInstalled·send 모두 AsyncFunction', () => {
    const code = swift.replace(/^\s*\/\/.*$/gm, '');
    expect(code).not.toMatch(/(^|[^c])Function\("[^"]*"\)[^\n]*\{[\s\S]*?\}\s*\.runOnQueue/m);
    expect(code).toMatch(/AsyncFunction\("isInstalled"\)/);
    expect(code).toMatch(/AsyncFunction\("send"\)/);
    expect(read('modules/share-target/android/src/main/java/expo/modules/sharetarget/ShareTargetModule.kt')).toMatch(/AsyncFunction\("isInstalled"\)/);
  });
  it('Android는 expo-sharing FileProvider(<applicationId>.SharingFileProvider)를 쓰고 읽기 권한만 준다', () => {
    expect(kt).toContain('${context.packageName}.SharingFileProvider');
    expect(kt).toContain('FLAG_GRANT_READ_URI_PERMISSION');
    expect(kt).not.toContain('FLAG_GRANT_WRITE_URI_PERMISSION');
  });
  it('개인정보: 네트워크·분석·제3자 SDK 0, 추가 의존 0, 대지는 5분 만료', () => {
    const bad = /URLSession|URLRequest|HttpURLConnection|okhttp|java\.net|Firebase|Sentry|FBSDK|KakaoSDK|kakao\.sdk/i;
    expect(swift).not.toMatch(bad);
    expect(kt).not.toMatch(bad);
    expect(swift).toContain('.expirationDate');
    expect(read('modules/share-target/android/build.gradle')).not.toMatch(/implementation|api\s/);
    expect(read('modules/share-target/ios/ShareTarget.podspec').match(/s\.dependency/g)).toHaveLength(1);
    expect(read('modules/share-target/index.ts')).not.toMatch(/fetch\(|XMLHttpRequest/);
  });
});

describe('꺼짐 보장(플래그 shareDirect)', () => {
  it('기본 꺼짐이고 개발 빌드 기본 켜짐 목록에도 없다', () => {
    expect(FEATURE_DEFAULTS.shareDirect).toBe(false);
    expect(DEV_BUILD_ON).not.toContain('shareDirect');
  });
  it('꺼짐이면 모듈을 불러오지도 않고 no-op: send=off, isAvailable=false', async () => {
    const load = vi.fn(() => null);
    const d = createShareDirect({ enabled: () => false, load });
    expect(await d.isAvailable('instagramStory')).toBe(false);
    expect(await d.send('instagramStory', 'file:///x.png', 'image/png', '1')).toBe('off');
    expect(load).not.toHaveBeenCalled();
  });
  it('켜졌지만 모듈이 없으면(옛 빌드·웹) unavailable, 모듈이 던지면 failed', async () => {
    expect(await createShareDirect({ enabled: () => true, load: () => null }).send('threads', 'f', 'image/png', '1')).toBe('unavailable');
    const boom = createShareDirect({ enabled: () => true, load: () => ({ isInstalled: () => Promise.reject(new Error('x')), send: () => Promise.reject(new Error('x')) }) });
    expect(await boom.isAvailable('kakaotalk')).toBe(false);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(await boom.send('kakaotalk', 'f', 'image/png', '1')).toBe('failed');
  });
  it('켜지면 모듈 값을 그대로 전달', async () => {
    const send = vi.fn(async () => 'sent' as const);
    const d = createShareDirect({ enabled: () => true, load: () => ({ isInstalled: async () => true, send }) });
    expect(await d.isAvailable('instagramStory')).toBe(true);
    expect(await d.send('instagramStory', 'file:///a.png', 'image/png', '123')).toBe('sent');
    expect(send).toHaveBeenCalledWith('instagramStory', 'file:///a.png', 'image/png', '123');
  });
});
