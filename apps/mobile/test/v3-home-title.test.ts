// 12-02 팀 결정 6: 낮 홈 제목 '{n}번째 날', 밤 '{n}번째 밤'. 전환은 밤 팔레트 문턱(night 보간 ≥ 0.5)에 묶는다. 완성은 그대로.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { NIGHT_TITLE_K, v3HomeTitle } from '../src/game/v3Flow';
import { messages } from '../src/i18n';

describe('v3 홈 제목', () => {
  it('밤 보간 0.5 미만 = 날, 0.5 이상 = 밤(같은 n)', () => {
    expect(NIGHT_TITLE_K).toBe(0.5);
    expect(v3HomeTitle({ night: 4, complete: false }, 0)).toEqual({ key: 'v3.day', n: 4 });
    expect(v3HomeTitle({ night: 4, complete: false }, 0.49)).toEqual({ key: 'v3.day', n: 4 });
    expect(v3HomeTitle({ night: 4, complete: false }, 0.5)).toEqual({ key: 'v3.night', n: 4 });
    expect(v3HomeTitle({ night: 4, complete: false }, 1)).toEqual({ key: 'v3.night', n: 4 });
  });
  it('완성은 낮·밤 모두 그대로', () => {
    expect(v3HomeTitle({ night: 28, complete: true }, 0).key).toBe('v3.complete');
    expect(v3HomeTitle({ night: 28, complete: true }, 1).key).toBe('v3.complete');
  });
  it('문구 v3.day(ko·en) — 달력처럼 읽히는 day.name을 쓰지 않는다', () => {
    expect((messages('ko') as Record<string, string>)['v3.day']).toBe('{n}번째 날');
    expect((messages('en') as Record<string, string>)['v3.day']).toContain('{n}');
    const home = readFileSync(path.join(__dirname, '../src/screens/GameHome.tsx'), 'utf8');
    expect(home).toContain('v3HomeTitle(');
    expect(home).not.toMatch(/t\('v3\.night', \{ n: v3\.night \}\)/);
  });
});
