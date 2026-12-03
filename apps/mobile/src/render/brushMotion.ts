// 붓 꼬리 움직임(캐릭터 정본 v2, README 3절) — 홈 몸 프레임에 얹을 자세. 순수 worklet(RN·reanimated 없음). 홈 화면 소스에는 말풍선 꼬리 검사(v3-jeong)가 있어 이름을 brush로 둔다.
// T1 세움(반가움) 계기 = 홈에 들어옴(앱 열기) · 이름 부르기 대답(가락) · 반가운 반김(기쁨 · 큰 반김), 대기 = T2, 밤 농도만큼 T3.
// 위기 판정은 화면에 드러내지 않는다(answer.ts M2) — 홈은 늘 'normal'. 애도 날 T3 정지는 Mongmangi mourn이 맡는다.
import { tailPoseAt, type TailPose } from '@mong/core';
import { CUE, type CueValue } from './answer';

/** 가장 최근 T1 계기 뒤 ms(없으면 −1) */
export function lastT1Since(t: number, enterAt: number, flickAt: number, c: CueValue): number {
  'worklet';
  let at = enterAt;
  if (flickAt > at && flickAt <= t) at = flickAt;
  if ((c.kind === CUE.greetJoy || c.kind === CUE.greetBig) && c.at > at && c.at <= t) at = c.at;
  return at > -1e8 && at <= t ? t - at : -1;
}

/** 홈 몸 프레임에 펼쳐 넣을 꼬리 칸. on = 그 몸에 꼬리가 있음(캐릭터 정본 v2) — 없으면 빈 객체(v2 프레임 그대로) */
export function homeBrushField(on: boolean, t: number, enterAt: number, flickAt: number, c: CueValue, night: number, rm: boolean): { tail?: TailPose } {
  'worklet';
  if (!on) return {};
  return { tail: tailPoseAt(t, lastT1Since(t, enterAt, flickAt, c), night, 'normal', rm) };
}
