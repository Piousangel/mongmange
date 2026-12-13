// 시트 키보드 회피(오너 제보: 한 마디 입력에서 키보드가 칸을 덮음). Android 15+ edge-to-edge 창은 adjustResize로 줄지 않아 시트를 직접 올려야 한다.
import { describe, expect, it } from 'vitest';
import { keyboardLift, trackKeyboardLift, type KeyboardLike } from '../src/ui/BottomSheet/keyboardLift';

type Handler = (e: { endCoordinates: { height: number } }) => void;
function fakeKeyboard() {
  const handlers = new Map<string, Set<Handler>>();
  const kb: KeyboardLike = {
    addListener(name, fn) {
      const set = handlers.get(name) ?? new Set<Handler>();
      set.add(fn);
      handlers.set(name, set);
      return { remove: () => set.delete(fn) };
    },
  };
  const emit = (name: string, height = 0) => handlers.get(name)?.forEach((f) => f({ endCoordinates: { height } }));
  const count = () => [...handlers.values()].reduce((n, s) => n + s.size, 0);
  return { kb, emit, count };
}

describe('keyboardLift — 줄어든 만큼은 빼고 모자란 만큼만 올린다', () => {
  it('창이 안 줄었으면 키보드 높이 전부', () => expect(keyboardLift(300, 900, 900)).toBe(300));
  it('창이 키보드만큼 줄었으면 0 (이중 보정 없음)', () => expect(keyboardLift(300, 900, 600)).toBe(0));
  it('일부만 줄었으면 모자란 만큼', () => expect(keyboardLift(300, 900, 750)).toBe(150));
  it('더 많이 줄었어도 음수가 되지 않는다', () => expect(keyboardLift(300, 900, 500)).toBe(0));
});

describe('trackKeyboardLift', () => {
  const setup = (os: string, h = 900) => {
    const f = fakeKeyboard();
    const lifts: number[] = [];
    const c = trackKeyboardLift({ os, keyboard: f.kb, onLift: (n) => lifts.push(n) });
    c.setContainer(400, h);
    return { ...f, lifts, c };
  };

  it('Android: keyboardDidShow(300)에 창이 안 줄었으면 시트가 300 올라간다 (재현)', () => {
    const { emit, lifts } = setup('android');
    emit('keyboardDidShow', 300);
    expect(lifts.at(-1)).toBe(300);
  });
  it('Android는 keyboardWillShow를 보내지 않으므로 그것에는 반응하지 않는다', () => {
    const { emit, lifts } = setup('android');
    emit('keyboardWillShow', 300);
    expect(lifts).toEqual([]);
  });
  it('Android: 창이 이미 줄었으면(900→600) 올리지 않는다', () => {
    const { emit, lifts, c } = setup('android');
    c.setContainer(400, 600);
    emit('keyboardDidShow', 300);
    expect(lifts.at(-1) ?? 0).toBe(0);
  });
  it('Android: 줄어든 레이아웃이 keyboardDidShow보다 늦게 와도 뒤늦게 바로잡는다', () => {
    const { emit, lifts, c } = setup('android');
    emit('keyboardDidShow', 300);
    expect(lifts.at(-1)).toBe(300);
    c.setContainer(400, 600);
    expect(lifts.at(-1)).toBe(0);
  });
  it('Android: keyboardDidHide면 0으로 돌아온다', () => {
    const { emit, lifts } = setup('android');
    emit('keyboardDidShow', 300);
    emit('keyboardDidHide');
    expect(lifts.at(-1)).toBe(0);
  });
  it('가로로 돌려 너비가 바뀌면 기준 높이를 새로 잡는다', () => {
    const { emit, lifts, c } = setup('android');
    c.setContainer(900, 400);
    emit('keyboardDidShow', 200);
    expect(lifts.at(-1)).toBe(200);
  });
  it('정리하면 리스너가 모두 해제되고 이후 이벤트는 무시된다', () => {
    const { emit, count, lifts, c } = setup('android');
    expect(count()).toBe(2);
    c.dispose();
    expect(count()).toBe(0);
    emit('keyboardDidShow', 300);
    expect(lifts).toEqual([]);
  });
  it('iOS: 기존대로 keyboardWillShow 높이 그대로, Will Hide에서 0', () => {
    const { emit, lifts } = setup('ios');
    emit('keyboardDidShow', 111);
    expect(lifts).toEqual([]);
    emit('keyboardWillShow', 300);
    expect(lifts.at(-1)).toBe(300);
    emit('keyboardWillHide');
    expect(lifts.at(-1)).toBe(0);
  });
  it('웹: 리스너를 달지 않는다(브라우저가 맡음)', () => {
    expect(setup('web').count()).toBe(0);
  });
});
