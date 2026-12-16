// V7 관찰 자막: 말결(48)마다 처음 세 번만(heart-grain 5-1, D-20). 횟수는 세이브 obsShown(기기 전용)에 남는다.
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';
import { KST, kst } from './sim-helpers';

const fresh = () => v3.createV3(kst(11, 25, 9), KST, 7, { birth: { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 } });
const bump = (s: v3.V3State, sense: string, n = 1): v3.V3State => {
  for (let i = 0; i < n; i++) s = v3.reduceV3(s, { type: 'obsCaption', at: kst(11, 26, 10) + i, sense }).state;
  return s;
};

describe('관찰 자막 횟수 — 말결마다 처음 세 번만', () => {
  it('처음에는 48칸 모두 보일 수 있고, 세 번 보이면 그 말결만 4번째부터 0', () => {
    let s = fresh();
    expect(v3.SENSE_IDS.every((x) => v3.obsCaptionDue(s, x))).toBe(true);
    s = bump(s, 'bright.in.joy', 3);
    expect(v3.obsCaptionDue(s, 'bright.in.joy')).toBe(false);
    expect(v3.obsCaptionDue(s, 'bright.in.flutter')).toBe(true);
    s = bump(s, 'bright.in.joy', 2); // 3에서 멈춘다
    expect(s.v3.obsShown!['bright.in.joy']).toBe(3);
  });
  it('말결이 아닌 값(부르기·모르는 말·곁 대답)은 세지 않는다', () => {
    const s0 = fresh();
    for (const x of ['x.call', 'x.unknown', 'x.stay', 'nope']) expect(bump(s0, x).v3.obsShown).toBeUndefined();
    expect(v3.obsCaptionDue(s0, 'x.stay')).toBe(false);
  });
  it('세이브에 남아 앱을 다시 켜도 이어진다(직렬화 왕복)', () => {
    const s = bump(fresh(), 'low.in.sad', 3);
    const back = v3.parseV3(v3.serializeV3(s, kst(11, 27, 9)));
    expect(v3.obsCaptionDue(back, 'low.in.sad')).toBe(false);
    expect(v3.obsCaptionDue(back, 'low.in.weary')).toBe(true);
    expect(v3.serializeV3(v3.parseV3(v3.serializeV3(back, kst(11, 27, 9))), kst(11, 27, 9))).toBe(v3.serializeV3(back, kst(11, 27, 9)));
  });
  it('칸이 없는 옛 세이브는 없는 채로 읽는다(바이트 그대로), 모양이 틀리면 손상', () => {
    const base = JSON.parse(v3.serializeV3(fresh(), kst(11, 25, 9))) as { v3: Record<string, unknown> };
    expect(base.v3.obsShown).toBeUndefined();
    expect(v3.parseV3(JSON.stringify(base)).v3.obsShown).toBeUndefined();
    for (const bad of [[0, 0], { 'bright.in.joy': 4 }, { 'bright.in.joy': -1 }, { 'bright.in.joy': 0.5 }, { 'bright.in.joy': '1' }, null, 'x']) {
      const o = JSON.parse(v3.serializeV3(fresh(), kst(11, 25, 9))) as { v3: Record<string, unknown> };
      o.v3.obsShown = bad;
      expect(() => v3.parseV3(JSON.stringify(o)), JSON.stringify(bad)).toThrow(/obsShown/);
    }
  });
  it('기기 전용: 맡겨 두기 업로드에 안 들어가고, 되찾을 때 같은 몽망이면 칸마다 큰 쪽', () => {
    const s = bump(fresh(), 'bright.in.joy', 2);
    expect(v3.V3_DEVICE_ONLY_FIELDS).toContain('obsShown');
    expect(Object.keys(v3.uploadV3(s))).not.toContain('obsShown');
    const other = bump(bump(fresh(), 'bright.in.joy', 1), 'low.in.sad', 3);
    const m = v3.stackV3(s, other);
    expect(m.v3.obsShown!['bright.in.joy']).toBe(2);
    expect(v3.obsCaptionDue(m, 'low.in.sad')).toBe(false);
  });
  it('앞으로 호환: 모르는 말결 키가 있는 세이브는 통과하고 왕복 뒤에도 보존된다. SENSE_IDS 길이·순서와 무관', () => {
    const o = JSON.parse(v3.serializeV3(bump(fresh(), 'bright.in.joy', 1), kst(11, 27, 9))) as { v3: Record<string, any> };
    o.v3.obsShown = { 'future.in.newsense': 2, 'bright.in.joy': 3 };
    const back = v3.parseV3(JSON.stringify(o));
    expect(back.v3.obsShown).toEqual({ 'future.in.newsense': 2, 'bright.in.joy': 3 });
    expect(v3.obsCaptionDue(back, 'bright.in.joy')).toBe(false);
    expect(v3.obsCaptionDue(back, 'future.in.newsense')).toBe(false); // 이 앱이 모르는 말결은 보이지 않는다
    const again = v3.parseV3(v3.serializeV3(back, kst(11, 27, 9)));
    expect(again.v3.obsShown).toEqual({ 'future.in.newsense': 2, 'bright.in.joy': 3 });
    // 새 말결을 더한 뒤에도 기존 횟수는 id로 이어진다
    const more = bump(back, 'low.in.sad', 1);
    expect(more.v3.obsShown).toEqual({ 'future.in.newsense': 2, 'bright.in.joy': 3, 'low.in.sad': 1 });
  });
  it('되찾기 병합도 모르는 키를 지키고 키마다 큰 쪽', () => {
    const a = { ...bump(fresh(), 'bright.in.joy', 1), };
    const other = { ...bump(fresh(), 'bright.in.joy', 2) };
    other.v3 = { ...other.v3, obsShown: { ...other.v3.obsShown, 'future.in.x': 1 } };
    expect(v3.stackV3(a, other).v3.obsShown).toEqual({ 'bright.in.joy': 2, 'future.in.x': 1 });
  });
});
