// 12-02 팀 결정 6: 낮 홈 제목 '{n}번째 날', 밤 '{n}번째 밤'. 전환은 밤 팔레트 문턱(night 보간 ≥ 0.5)에 묶는다. 완성은 그대로.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { NIGHT_TITLE_K, nightTitleChange, v3HomeTitle } from '../src/game/v3Flow';
import { messages } from '../src/i18n';
import { PLURAL, format, parse } from '../src/i18n/icu';

describe('v3 홈 제목', () => {
  const h = { night: 4, complete: false };
  it('깨어 있을 때: 밤 보간 0.5 미만 = 날, 0.5 이상 = 밤(같은 n — 깸 전환 중 팔레트와 함께)', () => {
    expect(NIGHT_TITLE_K).toBe(0.5);
    expect(v3HomeTitle(h, { asleep: false, nightK: 0 })).toEqual({ key: 'v3.day', n: 4 });
    expect(v3HomeTitle(h, { asleep: false, nightK: 0.49 })).toEqual({ key: 'v3.day', n: 4 });
    expect(v3HomeTitle(h, { asleep: false, nightK: 0.5 })).toEqual({ key: 'v3.night', n: 4 });
    expect(v3HomeTitle(h, { asleep: false, nightK: 1 })).toEqual({ key: 'v3.night', n: 4 });
  });
  it('재운 순간부터 밤 머리글은 밤(보간이 문턱 전이어도 — 리뷰 L2)', () => {
    expect(v3HomeTitle(h, { asleep: true, nightK: 0 })).toEqual({ key: 'v3.night', n: 4 });
  });
  it('완성은 낮·밤 모두 그대로', () => {
    expect(v3HomeTitle({ night: 28, complete: true }, { asleep: false, nightK: 0 }).key).toBe('v3.complete');
    expect(v3HomeTitle({ night: 28, complete: true }, { asleep: true, nightK: 1 }).key).toBe('v3.complete');
  });
  it('문턱 넘김 알림: 같은 값·플래그 꺼짐에서는 알리지 않는다(리뷰 L3)', () => {
    expect(nightTitleChange(true, true, true)).toBeNull();
    expect(nightTitleChange(true, null, false)).toBeNull();
    expect(nightTitleChange(false, null, false)).toBeNull();
    expect(nightTitleChange(true, false, false)).toBeNull();
    expect(nightTitleChange(true, false, true)).toBe(true);
    expect(nightTitleChange(false, true, true)).toBe(false);
  });
  it('처음 값(prev null)은 v3에서 지금 문턱 상태를 그대로 알린다 — reaction 재등록 순간을 놓치지 않게(리뷰 R2)', () => {
    expect(nightTitleChange(true, null, true)).toBe(true);
    expect(nightTitleChange(false, null, true)).toBe(false);
  });
  it('문구 v3.day(ko·en) — 달력처럼 읽히는 day.name을 쓰지 않는다', () => {
    // L5(3P 교차심사): 첫날·첫 밤은 '1번째'가 아니라 자연스러운 '첫째 날'·'첫 밤'으로 읽힌다
    expect((messages('ko') as Record<string, string>)['v3.day']).toBe('{n, plural, =1 {첫째 날} other {#번째 날}}');
    expect(format(parse((messages('ko') as Record<string, string>)['v3.day']!), { n: 1 }, PLURAL.ko)).toBe('첫째 날');
    expect(format(parse((messages('ko') as Record<string, string>)['v3.day']!), { n: 4 }, PLURAL.ko)).toBe('4번째 날');
    expect(format(parse((messages('ko') as Record<string, string>)['v3.night']!), { n: 1 }, PLURAL.ko)).toBe('첫 밤');
    expect(format(parse((messages('ko') as Record<string, string>)['v3.night']!), { n: 3 }, PLURAL.ko)).toBe('3번째 밤');
    expect(format(parse((messages('ko') as Record<string, string>)['v3.morning']!), { n: 1 }, PLURAL.ko)).toBe('첫 밤 뒤 아침');
    expect((messages('en') as Record<string, string>)['v3.day']).toContain('{n}');
    const home = readFileSync(path.join(__dirname, '../src/screens/GameHome.tsx'), 'utf8');
    expect(home).not.toMatch(/t\('v3\.night', \{ n: v3\.night \}\)/);
    // 홈이 실제 상태를 넘긴다: 잠 여부 + 문턱을 넘긴 보간(고정값을 넘기면 실패 — 리뷰 M2 변이 B)
    expect(home).toMatch(/v3HomeTitle\(v3, \{ asleep, nightK: nightTitle \? 1 : 0 \}\)/);
    expect(home).toMatch(/useAnimatedReaction\(\s*\(\) => nightK\.value >= NIGHT_TITLE_K,\s*\(now, prev\) => \{\s*const c = nightTitleChange\(now, prev, v3On\);\s*if \(c !== null\) runOnJS\(setNightTitle\)\(c\);\s*\},\s*\[v3On\],/);
  });
});
