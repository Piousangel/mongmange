// R13 런처(홈 화면) 표시 이름 현지화 — plugins/withLauncherName.js. 한국어 기기 '몽망이 키우기', 그 밖 mongmangE.
// expo.name·slug·패키지는 그대로. 내부 시험 빌드는 언어별 이름에도 ' (시험)'이 붙는다(진짜 앱과 구별).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

type Locale = { ios?: Record<string, string>; android?: Record<string, string> };
type Config = {
  name?: string;
  slug?: string;
  locales?: Record<string, Locale | string>;
  plugins?: unknown[];
  android?: { package?: string };
  ios?: { infoPlist?: Record<string, unknown> };
};
type Env = Record<string, string>;
type Plugin = (c: Config, p?: Record<string, unknown>) => Config;
const root = join(__dirname, '..');
const app = (JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')) as { expo: Config }).expo;
const req = createRequire(import.meta.url);
const withInternalTest = req('../plugins/withInternalTest.js') as Plugin;
const withClosedTest = req('../plugins/withClosedTest.js') as Plugin;
const withLauncherName = req('../plugins/withLauncherName.js') as Plugin;
const { getResolvedLocalesAsync } = req('@expo/config-plugins/build/utils/locales') as {
  getResolvedLocalesAsync: (root: string, l: Record<string, unknown>, p: 'ios' | 'android') => Promise<{ localesMap: Record<string, Record<string, string>> }>;
};

const pluginName = (p: unknown) => (Array.isArray(p) ? p[0] : p) as string;
const pluginIndex = (name: string) => app.plugins?.findIndex((p) => pluginName(p) === name) ?? -1;
const chain: Array<[string, Plugin]> = [
  ['./plugins/withInternalTest', withInternalTest],
  ['./plugins/withClosedTest', withClosedTest],
  ['./plugins/withLauncherName', withLauncherName],
];
const resolve = (env: Env) =>
  [...chain].sort((a, b) => pluginIndex(a[0]) - pluginIndex(b[0])).reduce((c, [, fn]) => fn(c, { env, projectRoot: root }), app);

const modes: Array<[string, Env, string]> = [
  ['production', {}, ''],
  ['internal-test', { MONG_INTERNAL_TEST: '1' }, ' (시험)'],
  ['closed-test', { MONG_CLOSED_TEST: '1' }, ''],
];

const KO_PHOTO_ADD_USAGE = '아침 인화 카드를 사진 앱에 저장해요.';
const EN_PHOTO_ADD_USAGE = 'Saves your morning card to Photos.';

describe('R13 런처 이름·iOS Info.plist 현지화', () => {
  it('app.json: expo.name은 mongmangE 그대로, 플러그인은 withInternalTest 뒤', () => {
    expect(app.name).toBe('mongmangE');
    expect(app.slug).toBe('mongmange');
    expect(app.android?.package).toBe('com.piousangel.mongmange');
    expect(pluginIndex('./plugins/withLauncherName')).toBeGreaterThan(pluginIndex('./plugins/withInternalTest'));
    expect(pluginIndex('./plugins/withLauncherName')).toBeGreaterThan(pluginIndex('./plugins/withClosedTest'));
  });

  it('app.json ios.infoPlist: 수출 규정 면제(boolean false) + 사진 저장 권한 기본 영문 문구(전체 사진첩 읽기 권한은 없음)', () => {
    expect(app.ios?.infoPlist?.ITSAppUsesNonExemptEncryption).toBe(false);
    expect(app.ios?.infoPlist?.NSPhotoLibraryAddUsageDescription).toBe(EN_PHOTO_ADD_USAGE);
    expect(app.ios?.infoPlist?.NSPhotoLibraryUsageDescription).toBeUndefined();
  });

  for (const [mode, env, suffix] of modes) {
    it(`${mode}: ko 이름 '몽망이 키우기${suffix}', 기본 이름 'mongmangE${suffix}', iOS 사진 저장 한국어 문구는 접미사 없이 고정`, async () => {
      const out = resolve(env);
      expect(out.name).toBe(`mongmangE${suffix}`);
      const ko = out.locales?.ko as Locale;
      expect(ko.ios?.CFBundleDisplayName).toBe(`몽망이 키우기${suffix}`);
      expect(ko.ios?.NSPhotoLibraryAddUsageDescription).toBe(KO_PHOTO_ADD_USAGE);
      expect(ko.android?.app_name).toBe(`몽망이 키우기${suffix}`);
      expect(out.locales?.en).toBeUndefined(); // en·그 밖 언어는 기본(config.name·infoPlist)
    });

    it(`${mode}: 실제 나가는 값 — Android values-ko app_name·iOS ko.lproj CFBundleDisplayName + NSPhotoLibraryAddUsageDescription`, async () => {
      const locales = resolve(env).locales as Record<string, unknown>;
      const android = await getResolvedLocalesAsync(root, locales, 'android');
      const ios = await getResolvedLocalesAsync(root, locales, 'ios');
      expect(android.localesMap.ko).toEqual({ app_name: `몽망이 키우기${suffix}` });
      expect(ios.localesMap.ko).toEqual({
        CFBundleDisplayName: `몽망이 키우기${suffix}`,
        NSPhotoLibraryAddUsageDescription: KO_PHOTO_ADD_USAGE,
      });
    });
  }

  it('기존 locales는 보존하고 ko만 덮는다', () => {
    const out = withLauncherName({ name: 'X', locales: { fr: './fr.json' } }, { env: {} });
    expect(out.locales?.fr).toBe('./fr.json');
    expect((out.locales?.ko as Locale).android?.app_name).toBe('몽망이 키우기');
  });
});
