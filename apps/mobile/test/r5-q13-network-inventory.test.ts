// R5 출시 관문 Q13 개인정보 — '데이터 라벨·처리방침이 실제 전송과 일치(네트워크 기록 대조)' 중 코드·문서만으로 보는 몫.
// 이미 덮는 것: 업로드 본문 칸 ↔ 방침 3-5(cloud-v3 '처리방침 3-5·2절 ↔ 실제 올리는 칸'), 쓴 글자 저장 0(v15-privacy), 핑 모양(net-ping·contract),
// 통계 동의(metrics-consent). 여기서 더하는 것: ① 앱에서 서버로 나가는 길(fetch 호출처)이 세 곳뿐이고 각각 주소가 비면 닫히는 문 ② 방침 ko·en의 사건 개수 =
// PING_EVENTS ③ 앱 의존성에 분석·광고·크래시 SDK 0(방침이 '쓰지 않음'이라 쓴 것). 실기기 프록시 캡처(네트워크 기록 대조 자체)는 사람·기기 몫.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { PING_EVENTS } from '@mong/contract';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '../../..');
const walk = (p: string): string[] => readdirSync(p, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(p, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(p, e.name)] : []));
const rel = (f: string) => path.relative(ROOT, f);
const nocomment = (s: string) => s.replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
const files = walk(path.join(ROOT, 'apps/mobile/src')).filter((f) => !/fakeServer\.ts$/.test(f));

describe('Q13 ① 서버로 나가는 길은 셋뿐, 주소가 비면 닫힌다', () => {
  it('fetch( 호출처 = net/index(핑·원격 설정), cloud/index(맡겨 두기), net/LinkReceiver(공유 링크 받기)', () => {
    const hits = files.filter((f) => /\bfetch\(/.test(nocomment(readFileSync(f, 'utf8')))).map(rel);
    expect(hits.sort()).toEqual(['apps/mobile/src/cloud/index.ts', 'apps/mobile/src/net/LinkReceiver.tsx', 'apps/mobile/src/net/index.ts']);
  });
  it('XMLHttpRequest·WebSocket·다른 네트워크 클라이언트(axios 등) 0', () => {
    const hit = files.filter((f) => /XMLHttpRequest|new WebSocket|from 'axios'|from 'ky'|from 'got'/.test(nocomment(readFileSync(f, 'utf8')))).map(rel);
    expect(hit).toEqual([]);
  });
  it('핑은 웹·주소 없음에서 apiBase 빈 문자열(= 꺼짐), 통계 동의 게이트를 거친다', () => {
    const src = nocomment(readFileSync(path.join(ROOT, 'apps/mobile/src/net/index.ts'), 'utf8'));
    expect(src).toMatch(/apiBase: native \? API_BASE : ''/);
    expect(src).toMatch(/consent: \(\) => metricsConsent\(kv\)/);
  });
});

describe('Q13 ② 방침의 사건 개수 = 실제 핑 사건 목록', () => {
  it('처리방침 ko·en(게시용)이 말하는 사건 수가 PING_EVENTS와 같다', () => {
    const ko = readFileSync(path.join(ROOT, 'docs/release/privacy-policy.ko.md'), 'utf8');
    const en = readFileSync(path.join(ROOT, 'docs/release/privacy-policy.en.md'), 'utf8');
    expect(ko).toContain(`게임 사건 **${PING_EVENTS.length}가지**`);
    expect(en).toMatch(new RegExp(`whether ${PING_EVENTS.length} fixed game events happened`));
  });
});

describe('Q13 ③ 분석·광고·크래시 SDK 0(방침의 "쓰지 않음")', () => {
  it('앱 package.json 의존성에 Sentry·Firebase·Crashlytics·Analytics·광고 SDK가 없다', () => {
    const pkg = JSON.parse(readFileSync(path.join(ROOT, 'apps/mobile/package.json'), 'utf8')) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
    const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    const bad = names.filter((n) => /sentry|firebase|crashlytics|analytics|amplitude|mixpanel|segment|adjust|appsflyer|branch|admob|google-mobile-ads|applovin|unity-ads|facebook|onesignal|posthog/i.test(n));
    expect(bad).toEqual([]);
  });
});
