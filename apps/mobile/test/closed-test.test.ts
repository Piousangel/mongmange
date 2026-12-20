// Play 비공개 테스트 AAB(eas.json `closed-test`) 고정 — plugins/buildMode.js·withClosedTest.js.
// 진짜 패키지·AAB·v3 켜짐·개발 메뉴 없음·OTA 꺼짐. 앱 링크는 production과 같은 규칙(키가 없으면 멈춘다). internal-test.test.ts와 같은 방식.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLOSED_TEST, conceptV3Default, devMenuMode, readClosedTest } from '../src/buildKind';
import { FEATURE_DEFAULTS } from '../src/features';

type IntentFilter = { action?: string; autoVerify?: boolean; data?: Array<Record<string, string>> };
type Config = {
  name?: string;
  runtimeVersion?: unknown;
  updates?: { enabled?: boolean; requestHeaders?: Record<string, string>; codeSigningCertificate?: string; codeSigningMetadata?: unknown };
  ios?: { bundleIdentifier?: string; associatedDomains?: string[]; appleTeamId?: string };
  android?: { package?: string; intentFilters?: IntentFilter[] };
  extra?: Record<string, unknown>;
  plugins?: unknown[];
};
type Env = Record<string, string>;
const root = join(__dirname, '..');
const app = (JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')) as { expo: Config }).expo;
const eas = JSON.parse(readFileSync(join(root, 'eas.json'), 'utf8')) as {
  build: Record<string, { distribution?: string; developmentClient?: boolean; autoIncrement?: boolean; channel?: string; android?: { buildType?: string }; env?: Env }>;
  submit?: Record<string, unknown>;
};
const req = createRequire(import.meta.url);
type Plugin = (c: Config, p?: Record<string, unknown>) => Config;
const withInternalTest = req('../plugins/withInternalTest.js') as Plugin;
const withClosedTest = req('../plugins/withClosedTest.js') as Plugin;
const withSelfHostedUpdates = req('../plugins/withSelfHostedUpdates.js') as Plugin;
const withAppLinks = req('../plugins/withAppLinks.js') as Plugin;
const { closedTestMode, internalTestMode } = req('../plugins/buildMode.js') as {
  closedTestMode: (env: Env) => boolean;
  internalTestMode: (env: Env) => boolean;
};

const pluginName = (p: unknown) => (Array.isArray(p) ? p[0] : p) as string;
const pluginIndex = (name: string) => app.plugins?.findIndex((p) => pluginName(p) === name) ?? -1;
const pluginProps = (name: string) => (app.plugins?.find((p) => pluginName(p) === name) as [string, Record<string, unknown>] | undefined)?.[1] ?? {};
const profileEnv = (profile: string, platform = 'android'): Env => ({
  ...(eas.build[profile]?.env ?? {}),
  EAS_BUILD: 'true',
  EAS_BUILD_PROFILE: profile,
  EAS_BUILD_PLATFORM: platform,
});
const chain: Array<[string, Plugin]> = [
  ['./plugins/withInternalTest', withInternalTest],
  ['./plugins/withClosedTest', withClosedTest],
  ['./plugins/withSelfHostedUpdates', withSelfHostedUpdates],
  ['./plugins/withAppLinks', withAppLinks],
];
const resolve = (env: Env, props: Record<string, Record<string, unknown>> = {}) =>
  [...chain]
    .sort((a, b) => pluginIndex(a[0]) - pluginIndex(b[0]))
    .reduce((c, [name, fn]) => fn(c, { ...pluginProps(name), ...(props[name] ?? {}), env, projectRoot: root }), app);

/** 오너가 키를 채웠다고 친 앱 링크 props(형식 통과용 가짜 값 — 값은 의미 없다) */
const TEAM = 'Q7H2K9M4TZ';
const FP = (n: number) => Array.from({ length: 32 }, (_, i) => ((i * 7 + n * 13) % 251).toString(16).toUpperCase().padStart(2, '0')).join(':');
const withKeys = { './plugins/withAppLinks': { androidCertSha256: [FP(1), FP(2)] } };

describe('eas.json closed-test 프로필', () => {
  const p = eas.build['closed-test']!;
  it('store 배포·Android AAB·autoIncrement·OTA 채널 없음·플래그 1', () => {
    expect(p.distribution).toBe('store');
    expect(p.android?.buildType).toBe('app-bundle');
    expect(p.autoIncrement).toBe(true);
    expect(p.channel).toBeUndefined();
    expect(p.env?.MONG_OTA_CHANNEL).toBeUndefined();
    expect(p.env?.MONG_CLOSED_TEST).toBe('1');
    expect(p.env?.MONG_INTERNAL_TEST).toBeUndefined();
  });
  it('플래그는 closed-test에만, 제출 프로필은 production뿐', () => {
    for (const [name, b] of Object.entries(eas.build)) if (name !== 'closed-test') expect(b.env?.MONG_CLOSED_TEST, name).toBeUndefined();
    expect(Object.keys(eas.submit ?? {})).toEqual(['production']);
  });
  it('withClosedTest는 withSelfHostedUpdates·withAppLinks보다 앞', () => {
    expect(pluginIndex('./plugins/withClosedTest')).toBeGreaterThanOrEqual(0);
    expect(pluginIndex('./plugins/withClosedTest')).toBeLessThan(pluginIndex('./plugins/withSelfHostedUpdates'));
    expect(pluginIndex('./plugins/withClosedTest')).toBeLessThan(pluginIndex('./plugins/withAppLinks'));
  });
});

describe('closed-test config 결과', () => {
  const env = { ...profileEnv('closed-test'), EAS_BUILD_ID: 'b-1', EAS_BUILD_GIT_COMMIT_HASH: 'c-1' };
  const out = resolve(env, withKeys);
  it('패키지·번들 id·이름은 production과 같다(바뀌지 않음)', () => {
    expect(out.android?.package).toBe('com.piousangel.mongmange');
    expect(out.ios?.bundleIdentifier).toBe('com.piousangel.mongmange');
    expect(out.name).toBe(app.name);
  });
  it('앱 링크는 넣지 않는다(PM 12-12: Play 앱 서명 키 지문은 첫 업로드 뒤에야 나온다 — 닭과 달걀): mongmang.ink 필터·associatedDomains 없음, 다른 필터는 그대로', () => {
    expect(out.ios?.associatedDomains ?? []).toEqual([]);
    const hosts = (out.android?.intentFilters ?? []).flatMap((f) => (f.data ?? []).map((d) => d.host));
    expect(hosts).not.toContain('mongmang.ink');
    const others = (app.android?.intentFilters ?? []).filter((f) => !(f.data ?? []).some((d) => d.host === 'mongmang.ink'));
    expect(out.android?.intentFilters ?? []).toEqual(others);
  });
  it('extra.closedTest = true(상수), 빌드마다 다른 EAS 값은 config에 없다(fingerprint 사고 재발 방지)', () => {
    expect(out.extra?.closedTest).toBe(true);
    expect(out.extra?.internalTest).toBeUndefined();
    expect(JSON.stringify(out)).not.toMatch(/b-1|c-1/);
    expect(resolve(profileEnv('closed-test'), withKeys)).toEqual(out);
  });
  it('OTA 꺼짐: enabled false, 채널 헤더·서명 없음, 설치 id 헤더는 상수', () => {
    expect(out.updates?.enabled).toBe(false);
    expect(out.updates?.requestHeaders?.['expo-channel-name']).toBeUndefined();
    expect(out.updates?.codeSigningCertificate).toBeUndefined();
    expect(out.updates?.codeSigningMetadata).toBeUndefined();
    expect(out.updates?.requestHeaders?.['EAS-Client-ID']).toBe('00000000-0000-0000-0000-000000000000');
  });
  it('로컬(EAS 아님)에서 플래그만 켜도 같은 모양, 원본 app.json은 그대로', () => {
    const local = resolve({ MONG_CLOSED_TEST: '1' });
    expect(local.extra?.closedTest).toBe(true);
    expect(local.updates?.enabled).toBe(false);
    expect(app.extra?.closedTest).toBeUndefined();
    expect(app.android?.package).toBe('com.piousangel.mongmange');
  });
  it('키 자리가 비어도(지금 app.json) closed-test EAS 빌드는 Android·iOS 모두 멈추지 않는다 — 앱 링크가 없으므로', () => {
    for (const platform of ['android', 'ios']) {
      const bare = resolve(profileEnv('closed-test', platform));
      expect(bare.extra?.closedTest).toBe(true);
      expect(bare.android?.package).toBe('com.piousangel.mongmange');
      expect(bare.ios?.bundleIdentifier).toBe('com.piousangel.mongmange');
      expect(bare.ios?.associatedDomains ?? []).toEqual([]);
      expect(bare.ios?.appleTeamId).toBeUndefined();
    }
  });
  it('closed-test iOS: associatedDomains는 여전히 빼고(AASA 미배포 허용), appleTeamId가 있으면 ios.appleTeamId로 전달해 위젯 타깃 서명을 살린다', () => {
    const out = resolve(profileEnv('closed-test', 'ios'), { './plugins/withAppLinks': { appleTeamId: ` ${TEAM} ` } });
    expect(out.ios?.associatedDomains ?? []).toEqual([]);
    expect(out.ios?.appleTeamId).toBe(TEAM);
    expect(out.ios?.bundleIdentifier).toBe('com.piousangel.mongmange');
    expect(out.updates?.enabled).toBe(false);
    expect(out.extra?.closedTest).toBe(true);
  });
  it('closed-test에서도 associatedDomains가 남아 있거나 잘못된·충돌하는 appleTeamId면 멈춘다', () => {
    expect(() => withAppLinks(app, { env: profileEnv('closed-test', 'ios'), appleTeamId: TEAM })).toThrow(/남아 있다/);
    for (const bad of ['XXXXXXXXXX', 'TEAMID1234', 'abc']) {
      expect(() => resolve(profileEnv('closed-test', 'ios'), { './plugins/withAppLinks': { appleTeamId: bad } }), bad).toThrow(/appleTeamId/);
    }
    const stripped = withClosedTest(app, { env: profileEnv('closed-test', 'ios') });
    expect(() =>
      withAppLinks({ ...stripped, ios: { ...stripped.ios, appleTeamId: 'Z9Y8X7W6V5' } }, { env: profileEnv('closed-test', 'ios'), appleTeamId: TEAM }),
    ).toThrow(/다르다/);
  });
  it('production 가드는 그대로: 키가 비었거나 지문 1개면 멈춘다', () => {
    expect(() => resolve(profileEnv('production'))).toThrow(/withSelfHostedUpdates|withAppLinks/);
    const prodLinks = req('../plugins/withAppLinks.js') as Plugin;
    const env = { EAS_BUILD: 'true', EAS_BUILD_PROFILE: 'production', EAS_BUILD_PLATFORM: 'android' };
    expect(() => prodLinks(app as never, { env, androidCertSha256: [FP(1)] })).toThrow(/2개 이상/);
  });
});

describe('가드', () => {
  it('플래그는 1만 허용', () => {
    expect(() => closedTestMode({ MONG_CLOSED_TEST: 'true' })).toThrow(/'1'만/);
    expect(() => closedTestMode({ MONG_CLOSED_TEST: '0' })).toThrow(/'1'만/);
    expect(closedTestMode({})).toBe(false);
    expect(closedTestMode({ MONG_CLOSED_TEST: '' })).toBe(false);
  });
  it('closed-test 프로필인데 플래그 없음 / 다른 프로필에 플래그 → 멈춤', () => {
    expect(() => closedTestMode({ ...profileEnv('closed-test'), MONG_CLOSED_TEST: '' })).toThrow(/MONG_CLOSED_TEST=1이 없다/);
    for (const profile of ['production', 'preview', 'development']) {
      expect(() => closedTestMode({ ...profileEnv(profile), MONG_CLOSED_TEST: '1' }), profile).toThrow(/closed-test 프로필에서만/);
    }
  });
  it('MONG_INTERNAL_TEST와 동시에 켜면 멈춤', () => {
    expect(() => closedTestMode({ MONG_CLOSED_TEST: '1', MONG_INTERNAL_TEST: '1' })).toThrow(/동시에/);
    expect(() => resolve({ MONG_CLOSED_TEST: '1', MONG_INTERNAL_TEST: '1' })).toThrow();
  });
  it('OTA 채널과 함께면 멈춤', () => {
    expect(() => closedTestMode({ ...profileEnv('closed-test'), MONG_OTA_CHANNEL: 'production' })).toThrow(/OTA 채널/);
  });
  it('EAS iOS: closed-test에서만 허용하고(TestFlight), internal-test·다른 가드는 그대로 멈춘다', () => {
    expect(closedTestMode(profileEnv('closed-test', 'ios'))).toBe(true);
    expect(() => closedTestMode({ ...profileEnv('closed-test', 'ios'), MONG_CLOSED_TEST: '' })).toThrow(/MONG_CLOSED_TEST=1이 없다/);
    expect(() => closedTestMode({ ...profileEnv('closed-test', 'ios'), MONG_OTA_CHANNEL: 'production' })).toThrow(/OTA 채널/);
    for (const profile of ['production', 'preview', 'development']) {
      expect(() => closedTestMode({ ...profileEnv(profile, 'ios'), MONG_CLOSED_TEST: '1' }), profile).toThrow(/closed-test 프로필에서만/);
    }
    expect(() => internalTestMode(profileEnv('internal-test', 'ios'))).toThrow(/Android만/);
  });
  it('다른 프로필은 그대로: 모드가 꺼져 있으면 withClosedTest는 config를 그대로 돌려준다', () => {
    for (const profile of ['production', 'preview', 'development', 'internal-test']) expect(withClosedTest(app, { env: profileEnv(profile) }), profile).toBe(app);
    expect(withClosedTest(app, { env: {} })).toBe(app);
  });
  it('production 가드는 그대로 멈춘다(키·OTA 조건)', () => {
    expect(() => resolve(profileEnv('production'))).toThrow(/withSelfHostedUpdates|withAppLinks/);
  });
});

describe('앱 쪽(buildKind·features)', () => {
  it('readClosedTest는 정확히 true만', () => {
    expect(readClosedTest({ closedTest: true })).toBe(true);
    for (const extra of [undefined, null, {}, { closedTest: 'true' }, { closedTest: 1 }, { closedTest: {} }, { internalTest: true }]) expect(readClosedTest(extra)).toBe(false);
  });
  it('conceptV3Default: closedTest면 켜짐, 운영·preview(아무것도 아님)는 꺼짐', () => {
    expect(conceptV3Default({ dev: false, internalTest: false, closedTest: true })).toBe(true);
    expect(conceptV3Default({ dev: false, internalTest: false, closedTest: false })).toBe(false);
  });
  it('devMenuMode: closedTest만 켜지면 null(개발 메뉴 없음)', () => {
    expect(devMenuMode({ dev: false, internalTest: false, closedTest: true })).toBeNull();
    expect(devMenuMode({ dev: true, internalTest: false, closedTest: true })).toBe('full');
  });
  it('features.ts: conceptV3·jeong·hesitation·jeongCaptions·mealNudgeOffer 모두 closedTest를 받는다', () => {
    const src = readFileSync(join(root, 'src/features.ts'), 'utf8');
    const calls = src.match(/conceptV3Default\(\{[^}]*\}\)/g) ?? [];
    expect(calls).toHaveLength(5);
    for (const c of calls) expect(c).toContain('closedTest: CLOSED_TEST');
    expect(CLOSED_TEST).toBe(false); // 시험 환경(Node) = 비공개 테스트 바이너리 아님
    expect(FEATURE_DEFAULTS.conceptV3).toBe(false);
  });
});
