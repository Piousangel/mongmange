// 붓 꼬리 움직임(캐릭터 정본 v2, README 3절) — 홈 몸 프레임에 얹을 자세. 순수 worklet(RN·reanimated 없음). 홈 화면 소스에는 말풍선 꼬리 검사(v3-jeong)가 있어 이름을 brush로 둔다.
// T1 세움(반가움) 계기 = 홈에 들어옴(앱 열기) · 이름 부르기 대답(가락) · 반가운 반김(기쁨 · 큰 반김), 대기 = T2, 밤 농도만큼 T3.
// 위기 판정은 화면에 드러내지 않는다(answer.ts M2) — 홈은 'normal' 또는 애도 날(README 7절 — T3만 · 움직임 0, PM 12-03: 홈에도 적용).
import { TAIL_T3, m1Alpha, m1At, tailPoseAt, type TailPose } from '@mong/core';
import { CUE, type CueValue } from './answer';
import { BUSY_RUN_MS, TAP_AT_MS, busyTailSwing } from './busyTurn';
import { petTailSwing } from './petTail';

/** 가장 최근 T1 계기 뒤 ms(없으면 −1) */
export function lastT1Since(t: number, enterAt: number, flickAt: number, c: CueValue, rm = false): number {
  'worklet';
  let at = enterAt;
  if (flickAt > at && flickAt <= t) at = flickAt;
  if ((c.kind === CUE.greetJoy || c.kind === CUE.greetBig) && c.at > at && c.at <= t) at = c.at;
  // I-262 돌아봄: 눈 정면 뒤 꼬리 끝 톡(T1 세움 한 번). 모션 줄이기는 꼬리도 정지
  const busyTap = c.at + TAP_AT_MS;
  if (!rm && c.kind === CUE.busyTurn && busyTap > at && busyTap <= t) at = busyTap;
  return at > -1e8 && at <= t ? t - at : -1;
}

/**
 * 홈 몸 프레임에 펼쳐 넣을 꼬리 칸. on = 그 몸에 꼬리가 있음(캐릭터 정본 v2) — 없으면 빈 객체(v2 프레임 그대로).
 * mourn = 애도 날(그날 꿈 카드 차림이 애도 — GameApp homeMournOf): T3 정지
 */
export function homeBrushField(on: boolean, t: number, enterAt: number, flickAt: number, c: CueValue, night: number, rm: boolean, mourn = false, petAt = -1e9): { tail?: TailPose; tailExtra?: number } {
  'worklet';
  if (!on) return {};
  if (mourn) return { tail: TAIL_T3 };
  const tail = tailPoseAt(t, lastT1Since(t, enterAt, flickAt, c, rm), night, 'normal', rm);
  // I-262 하던 일(꼬리 훑기): 꼬리 끝이 한 번 왼쪽에서 오른쪽으로 훑는다. 쉬는 흔들림에서 부드럽게 이어 들고 난다(빗·귀·몸은 쓰지 않는다)
  const dt = t - c.at;
  if (!rm && c.kind === CUE.busyTail && night <= 0 && dt >= 0 && dt <= BUSY_RUN_MS) {
    const sw = busyTailSwing(dt);
    const angle = (1 - sw.env) * tail.sway * Math.sin(2 * Math.PI * tail.phase) + sw.env * sw.angle;
    // 훑기와 쓰다듬기 떨림이 겹치면 훑기가 이긴다(꼬리 각을 하나가 정한다)
    return { tail: { ...tail, sway: Math.abs(angle), phase: angle >= 0 ? 0.25 : 0.75 } };
  }
  // C8 쓰다듬기 떨림: 쉬는 흔들림 각에서 떨림 각으로 env만큼 섞는다. tail의 sway(≤7)·phase는 그대로 두고 차이만 tailExtra(도)로 — 래스터 회전에 더한다
  // 모션 줄이기 · 밤(T3) · 범위 밖은 0(필드 없음). 64pt 아래는 rasterTailState가 끈다
  if (rm || night > 0) return { tail };
  const ps = petTailSwing(t - petAt);
  if (ps.env <= 0) return { tail };
  const rest = tail.sway * Math.sin(2 * Math.PI * tail.phase);
  return { tail, tailExtra: ps.env * (ps.angle - rest) };
}

/** 래스터 꼬리 회전 상한(도) — 뿌리 축으로 이보다 돌면 붓대가 옆으로 눕거나 처져 보인다 */
export const RASTER_TAIL_MAX_DEG = 26;

/**
 * 붓 꼬리 래스터 자세(Mongmangi): 판 가중 [정면 붓끝, T1 세움, T2 흔듦, T3 감음](합 1)과 뿌리 축 회전(도).
 * tp 없음 = 정면 붓끝(자세 값이 없는 화면), mourn = T3만, small = 몸 폭 64pt 아래(흔들림 끔 — README 3절 '64 pt 아래 끝 움직임 끔').
 * T1: 세우는 동안 −24°에서 0°로 돌며 나타남, T2: 흔들림 각 + 세울 때 위로 따라 돎. 모두 ±RASTER_TAIL_MAX_DEG 안
 */
export function rasterTailState(tp: TailPose | undefined, mourn: boolean, small: boolean, tailExtra = 0): { w: [number, number, number, number]; a1: number; a2: number } {
  'worklet';
  if (mourn) return { w: [0, 0, 0, 1], a1: 0, a2: 0 };
  if (!tp) return { w: [1, 0, 0, 0], a1: 0, a2: 0 };
  const c = Math.min(1, Math.max(0, tp.curl));
  const cs = c * c * (3 - 2 * c);
  const lift = Math.min(1, Math.max(0, tp.lift));
  const rest = 1 - cs;
  // tailExtra = 쓰다듬기 떨림이 쉬는 흔들림에 더하는 각(C8, 합이 ≤14°). 기존 8° 상한은 쉬는 흔들림 몫 그대로
  const sway = small ? 0 : Math.min(Math.abs(tp.sway), 8) * Math.sin(2 * Math.PI * tp.phase) + tailExtra;
  const lim = (v: number) => Math.max(-RASTER_TAIL_MAX_DEG, Math.min(RASTER_TAIL_MAX_DEG, v));
  return { w: [0, rest * lift, rest * (1 - lift), cs], a1: lim(-24 * (1 - lift)) + 0, a2: lim(sway + 14 * lift) + 0 };
}

/**
 * 홈 M1 반가움 두 획 농도(README 4절): 꼬리 T1과 같은 계기(홈 들어옴 · 이름 부르기 · 반가운 반김)일 때만, 앞선 표시에서 10초 지난 계기만,
 * 애도 날 0. on = 캐릭터 정본 v2 몸
 */
export function homeMarkAlpha(on: boolean, t: number, enterAt: number, flickAt: number, c: CueValue, rm: boolean, mourn: boolean): number {
  'worklet';
  if (!on || mourn) return 0;
  const greet = c.kind === CUE.greetJoy || c.kind === CUE.greetBig ? c.at : -1e9;
  const at = m1At([enterAt, flickAt, greet], t);
  return at < 0 ? 0 : m1Alpha(t - at, rm, 'normal');
}
