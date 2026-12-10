// A4 마무리: 앱이 위젯 값(몽망이 이름 한 줄)을 실제로 쓴다. 값 모양은 widgetValueOf 한 곳, 같은 값은 다시 쓰지 않는다.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { setLanguagePref } from '../src/i18n';
import { createWidgetSync, widgetValueOf } from '../src/widget/sync';

vi.mock('../src/widget/value', () => ({ writeWidgetValue: vi.fn(() => true) }));

setLanguagePref('ko');

const named = (text: string) => ({ name: { text } }) as never;

describe('widgetValueOf', () => {
  it('이름이 있으면 이름 한 줄', () => {
    expect(widgetValueOf(named('달이'))).toBe('달이');
  });
  it('이름이 없거나 상태가 없으면 기본 이름(몽망이)', () => {
    expect(widgetValueOf({ name: null } as never)).toBe('몽망이');
    expect(widgetValueOf({} as never)).toBe('몽망이');
    expect(widgetValueOf(null)).toBe('몽망이');
  });
  it('애도 날에도 이름 그대로(바꾸지 않음)', () => {
    expect(widgetValueOf({ name: { text: '달이' }, mourning: true, grief: { day: 1 } } as never)).toBe('달이');
  });
  it('이름 말고 다른 필드(날 수·연속 기록)는 값에 들어가지 않는다', () => {
    const v = widgetValueOf({ name: { text: '달이' }, night: 9, streak: 5 } as never);
    expect(v).toBe('달이');
  });
});

describe('createWidgetSync', () => {
  it('같은 값이면 다시 쓰지 않고, 이름이 바뀌면 쓴다', () => {
    const write = vi.fn(() => true);
    const sync = createWidgetSync(write);
    sync(named('달이'));
    sync(named('달이'));
    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenLastCalledWith('달이');
    sync(named('별이'));
    expect(write).toHaveBeenCalledTimes(2);
    expect(write).toHaveBeenLastCalledWith('별이');
  });
  it('쓰기가 실패(false)하면 기억하지 않아 다음에 다시 시도, 던져도 앱은 그대로', () => {
    const write = vi.fn().mockReturnValueOnce(false).mockImplementationOnce(() => { throw new Error('x'); }).mockReturnValue(true);
    const sync = createWidgetSync(write);
    sync(named('달이'));
    expect(() => sync(named('달이'))).not.toThrow();
    sync(named('달이'));
    expect(write).toHaveBeenCalledTimes(3);
    sync(named('달이'));
    expect(write).toHaveBeenCalledTimes(3);
  });
});

describe('GameApp 연결', () => {
  it('GameApp이 syncWidgetValue를 부른다(이름 값이 바뀔 때 효과로)', () => {
    const src = readFileSync(join(__dirname, '../src/game/GameApp.tsx'), 'utf8');
    expect(src).toMatch(/import \{[^}]*syncWidgetValue[^}]*\} from '\.\.\/widget\/sync'/);
    expect(src).toMatch(/useEffect\(\(\) => \{\s*syncWidgetValue\(/);
  });
});
