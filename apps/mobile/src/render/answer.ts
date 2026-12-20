// V7 최소판 — '마시고 3초 대답'(heart-grain 5-1). 마시기(먹 방울이 몸으로 빨려 듦 1.2초) → ① 따라 하기(1.5초) → ② 돌아오기(1.5초, 유저를 봄).
// 기존 몸짓 재료만 쓴다: 고개(tilt)·뜀(hop)·눈(eyeB·eyeMix)·시선(gx·gy)·빗(angle·wobble)·번짐 고리(bleed). **몸 크기·비율(sx·sy·s)은 건드리지 않는다**(QA-3 R8·R9).
// 밥 한 숟갈·작은 것(D-27)도 같은 마시기를 쓰고, 오물오물·^ ^·꾸벅으로 대답한다(부풂 없음, 숟갈 수에 따라 크기 같음 — R7).
// RN·reanimated를 불러오지 않는 순수 모듈(앱 시험이 직접 부른다) — clock.ts 대신 clamp01을 여기 둔다
import { BUSY_CUE, BUSY_RUN_MS, TURN_MS, busyPoseOf, isBusyCue } from './busyTurn';
import { wobble } from './idle';

function clamp01(t: number): number {
  'worklet';
  return Math.min(Math.max(t, 0), 1);
}

/** 대답 종류(공유값에 숫자로 싣는다) */
export const CUE = {
  none: 0,
  bright: 1,
  warm: 2,
  spiky: 3,
  low: 4,
  nature: 5,
  home: 6,
  kin: 7,
  days: 8,
  unknown: 9,
  call: 10,
  /**
   * 배고픔 낱말(home.in.meal): 기쁨 호 없이 제자리에서 유저를 본다(QA-3 R4-3).
   * 곁 대답(위기)은 따로 두지 않는다 — 넓은 그물 가라앉음 대답과 같은 모양이라 위기 판정이 화면·소리로 드러나지 않는다(리뷰 M2)
   */
  look: 11,
  meal: 12,
  /** 그 깸의 마지막 숟갈 뒤 꾸벅(만족, 배와 무관) */
  mealBow: 13,
  treat: 14,
  // ── M4 반김·정 몸짓(마시기 없음 — 먹 방울이 날아가지 않는다). 강도 칸 = closeness 구간(3 다가옴 · 2 가운데 · 1 혼자) ──
  /** 6h 미만: 고개 돌림(+ 다가옴은 빗 한 번, 혼자는 시선만) */
  greetGlance: 15,
  /** 6~30h: 기쁨(다가옴 = 좌우로 비빔, 혼자 = 제자리 기쁨 + 빗 크게) */
  greetJoy: 16,
  /** 기다림 자세: 유저 쪽을 보고 빗을 세운 채 고요히(30~72h, 정 4 익숙한 시각, 머뭇거림을 끈 72h) */
  greetWait: 17,
  /** 72h 이상 첫 터치 뒤 큰 반김: 기쁨 1.5배 + 빗 두 번(이름 가락 2회는 소리) */
  greetBig: 18,
  /** 머뭇거림 0.8초: 제자리에서 고개를 한 번 갸웃, 시선은 유저 쪽. 비켜 앉기·몸 돌리기·크기 줄이기·빗 납작 없음 */
  hesitate: 19,
  /** 정 4 내밂: 좋아하는 자리 쪽으로 몸을 기울여 내민다(fromX = 자리 0..5) */
  offerSpot: 20,
  /** 정 7 이름 대답: closeness ≥ 0 = 유저 쪽으로 다가오듯 기울임(이동 0 — 몸 자리 그대로), < 0 = 제자리에서 빗만 크게 두 번 */
  replyNear: 21,
  replyFar: 22,
  // ── I-262 하던 일 하다 돌아보기(열림 직후 1.2초 안, busyTurn.ts) — 시선·눈·숨·꼬리 자세만, 마시기 없음 ──
  busyTail: BUSY_CUE.tail,
  busyDrop: BUSY_CUE.drop,
  busyYawn: BUSY_CUE.yawn,
  busyTurn: BUSY_CUE.turn,
  // ── V28 부탁 몸짓(밥 때 깸의 방문당 1번, 반김 끝 30초 뒤): 벼루 쪽 흘끗 + 오물. 마시기·기쁨 호 없음 ──
  mealAsk: 27,
  // ── V6c 3초 몸짓 16(8가족 × 2 방향: bright..days = in, 아래 8개 = out). 모두 마시기 + 3초 대답 ──
  brightOut: 28,
  warmOut: 29,
  spikyOut: 30,
  lowOut: 31,
  natureOut: 32,
  homeOut: 33,
  kinOut: 34,
  daysOut: 35,
} as const;
export type CueKind = (typeof CUE)[keyof typeof CUE];

export interface CueValue {
  kind: number;
  /** 강도 1·2·3 → 진폭 0.6·0.8·1.0 */
  intensity: number;
  /** 넓은 그물(가라앉음 5결): 돌아오기 = 곁으로 와서 붙어 앉기 */
  net: boolean;
  /** 먹 방울이 출발하는 곳(화면 px) */
  fromX: number;
  fromY: number;
  /** 시작 시각(clock) */
  at: number;
  /** R9: 탭으로 건너뛴 시각(clock). 있으면 남은 연출을 SKIP_MS 안에 마친다(연출만 — 게임 상태·소리·진동과 무관) */
  skipAt?: number;
}

export const NO_CUE: CueValue = { kind: 0, intensity: 2, net: false, fromX: 0, fromY: 0, at: -1e9 };

export const DRINK_MS = 1200;
/** R9: 탭으로 건너뛰면 남은 연출을 이 시간 안에 마무리한다(ms) */
export const SKIP_MS = 250;
export const ECHO_MS = 1500;
export const BACK_MS = 1500;

/** 반김·정 몸짓 길이(ms) */
export const GREET_MS: Record<number, number> = {
  [CUE.greetGlance]: 1400,
  [CUE.greetJoy]: 2200,
  [CUE.greetWait]: 2400,
  [CUE.greetBig]: 3000,
  [CUE.hesitate]: 800,
  [CUE.offerSpot]: 1800,
  [CUE.replyNear]: 1600,
  [CUE.replyFar]: 1600,
  [CUE.busyTail]: BUSY_RUN_MS,
  [CUE.busyDrop]: BUSY_RUN_MS,
  [CUE.busyYawn]: BUSY_RUN_MS,
  [CUE.busyTurn]: TURN_MS,
  [CUE.mealAsk]: 2400,
};

/** 마시기(먹 방울)가 있는 대답인가 — 반김·정 몸짓은 마시지 않는다 */
export function drinks(kind: number): boolean {
  'worklet';
  return (kind >= CUE.bright && kind <= CUE.treat) || (kind >= CUE.brightOut && kind <= CUE.daysOut);
}

export function cueLength(kind: number): number {
  'worklet';
  if (kind === CUE.none) return 0;
  if (!drinks(kind)) return GREET_MS[kind] ?? 0;
  return DRINK_MS + ECHO_MS + BACK_MS;
}

/** 지금 건너뛸 수 있는가: 마시고 3초 대답이 도는 중이고 아직 건너뛰지 않았을 때 */
export function canSkip(c: CueValue, now: number): boolean {
  'worklet';
  const dt = now - c.at;
  return c.skipAt === undefined && drinks(c.kind) && dt >= 0 && dt < cueLength(c.kind);
}

/** 탭을 받은 큐(건너뛸 수 없으면 그대로) */
export function skipCue(c: CueValue, now: number): CueValue {
  'worklet';
  return canSkip(c, now) ? { ...c, skipAt: now } : c;
}

/** 연출 시계: 건너뛰었으면 탭 시각부터 남은 길이를 SKIP_MS에 몰아 흘린다(탭 순간은 이어진다). answerPose의 dt로 쓴다 */
export function answerDt(c: CueValue, now: number): number {
  'worklet';
  const dt = now - c.at;
  if (c.skipAt === undefined) return dt;
  const ts = Math.max(0, c.skipAt - c.at);
  if (dt <= ts) return dt;
  const rem = cueLength(c.kind) - ts;
  return ts + ((dt - ts) * Math.max(rem, 0)) / SKIP_MS;
}

export interface AnswerPose {
  tilt: number;
  hop: number;
  gx: number;
  gy: number;
  /** 아래로(곁으로) 내려앉는 양(W) */
  settle: number;
  eyeB: 'open' | 'joy' | 'sleepy' | 'surprised' | 'closed';
  eyeMix: number;
  combAngle: number;
  combWobble: number;
  bleed: number;
  /** 숨 주기 배율(1 = 그대로, 곁 대답 8초 숨) */
  breathMs: number;
  /** 먹 방울(마시기): 0..1 진행, 음수 = 안 보임 */
  drop: number;
}

const REST: AnswerPose = { tilt: 0, hop: 0, gx: 0, gy: 0, settle: 0, eyeB: 'open', eyeMix: 0, combAngle: 0, combWobble: 0, bleed: 1, breathMs: 0, drop: -1 };

/**
 * M4 반김·정 몸짓(시스템 3.8, 아트 8절 — 모션 확정은 DS-2 임시판). 기존 재료(고개·뜀·눈·시선·빗·번짐)만 쓰고 몸 크기·비율·자리는 건드리지 않는다.
 * 모든 반김은 유저 쪽(화면 앞, gy +)을 본다 — 등 돌림·시선 피하기 없음. 머뭇거림은 빗을 내리지 않고(납작 금지) 내려앉지도 않는다.
 */
export function greetPose(c: CueValue, dt: number, rm: boolean): AnswerPose {
  'worklet';
  const total = GREET_MS[c.kind] ?? 0;
  if (dt < 0 || dt > total || total === 0) return REST;
  // I-262 하던 일·돌아봄: 시선·눈·숨만(모션 줄이기 = 눈 정면 정지). 빗·귀·몸 크기는 쓰지 않는다
  if (isBusyCue(c.kind)) return { ...REST, ...busyPoseOf(c.kind, dt, rm) };
  const u = dt / total;
  const env = Math.sin(Math.PI * u);
  const lean = c.intensity >= 3 ? 'near' : c.intensity <= 1 ? 'alone' : 'mid';
  // 유저 쪽 = 정면(시선 0). gy를 아래로 주면 웹·기기 캡처에서 눈이 내리깐 모양(졸림·풀 죽음)으로 읽혀 반김에는 쓰지 않는다(M4 캡처 판정)
  const front = 0;
  if (c.kind === CUE.mealAsk) {
    // 벼루(왼쪽 칸) 쪽을 한 번 흘끗(시선만, 0.4초 들고 나기) → 제자리에서 시선 끄덕 두 번(오물) → 돌아옴. 눈은 뜬 그대로, 몸·빗·귀·기쁨 호 없음.
    // 모션 줄이기: 흘끗만(끄덕 0)
    const look = clamp01(dt / 400) * clamp01((total - dt) / 400);
    const chew = rm ? 0 : 0.25 * Math.abs(Math.sin(2 * Math.PI * clamp01((dt - 700) / 1000))) * (dt > 700 && dt < 1700 ? 1 : 0);
    return { ...REST, gx: 0 - 0.4 * look, gy: chew };
  }
  if (rm) {
    // 모션 줄이기: 눈·빗만(0.4초 들고 나기)
    const k = clamp01(dt / 400) * clamp01((total - dt) / 400);
    const joy = c.kind === CUE.greetJoy || c.kind === CUE.greetBig || c.kind === CUE.offerSpot || c.kind === CUE.replyNear || (c.kind === CUE.greetGlance && lean === 'near');
    const ang = c.kind === CUE.greetWait ? 8 : c.kind === CUE.greetBig || c.kind === CUE.replyFar ? 12 : 0;
    return { ...REST, eyeB: joy ? 'joy' : 'open', eyeMix: joy ? 0.8 * k : 0, combAngle: ang * k };
  }
  switch (c.kind) {
    case CUE.greetGlance:
      // 고개를 유저 쪽으로 돌림. 다가옴 = 빗 한 번, 혼자 = 시선만(고개 그대로)
      return { ...REST, gy: front, tilt: lean === 'alone' ? 0 : 0.05 * env, combWobble: lean === 'near' ? 6 * wobble(dt, 3, 2) : 0, eyeB: 'joy', eyeMix: lean === 'near' ? 0.6 * env : 0 };
    case CUE.greetJoy: {
      // 기쁨: 다가옴 = 좌우로 천천히 비빔, 가운데 = 작게 뜀, 혼자 = 제자리 기쁨 + 빗 크게
      const rub = lean === 'near' ? 0.06 * Math.sin(4 * Math.PI * u) * env : 0;
      const hop = lean === 'mid' ? 0.07 * Math.abs(Math.sin(2 * Math.PI * u)) * env : 0;
      return { ...REST, gy: front, tilt: rub, hop, eyeB: 'joy', eyeMix: env, combAngle: (lean === 'alone' ? 22 : 12) * env, combWobble: 6 * wobble(dt, 3, 2) * env };
    }
    case CUE.greetWait:
      // 기다림 자세: 유저 쪽을 보고 빗을 조금 세운 채 고요히(혼자 = 멀찍이 — 시선만 조금 덜)
      return { ...REST, combAngle: (lean === 'alone' ? 5 : 8) * clamp01(u * 4), breathMs: 4400 };
    case CUE.greetBig:
      // 큰 반김: 기쁨 1.5배 — 통통 두 번 + 빗 두 번 크게 + 기쁨 눈
      return { ...REST, gy: front, hop: 0.15 * Math.abs(Math.sin(2 * Math.PI * u)) * env, eyeB: 'joy', eyeMix: 1, combAngle: 30 * env, combWobble: 9 * wobble(dt, 3, 2), bleed: 1 + 0.1 * env };
    case CUE.hesitate:
      // 머뭇거림: 제자리에서 고개를 한 번 갸웃, 시선은 처음부터 끝까지 유저 쪽. 눈은 뜬 그대로(슬픈 눈·감은 눈 없음)
      return { ...REST, tilt: 0.09 * env, eyeB: 'open', eyeMix: 0 };
    case CUE.offerSpot: {
      // 내밂: 좋아하는 자리(0..5, 위 = 0 시계 방향) 쪽으로 기울여 내민다. 시선은 유저 쪽
      const spot = Math.max(0, Math.min(5, Math.round(c.fromX)));
      const side = spot <= 2 ? 1 : -1; // 앞쪽 자리 = 화면 오른쪽
      return { ...REST, gy: front, tilt: 0.1 * side * env, eyeB: 'joy', eyeMix: 0.7 * env, combWobble: 4 * wobble(dt, 2.5, 2) * env };
    }
    case CUE.replyNear:
      return { ...REST, tilt: 0.04 * env, eyeB: 'joy', eyeMix: env, combAngle: 10 * env };
    case CUE.replyFar:
      return { ...REST, gy: front, combAngle: 24 * Math.abs(Math.sin(2 * Math.PI * u)) * env, combWobble: 8 * wobble(dt, 3, 2) * env };
    default:
      return REST;
  }
}

/** dt = 시작 뒤 ms. rm = 모션 줄이기(눈·빗만, 0.4초) */
export function answerPose(c: CueValue, dt: number, rm: boolean): AnswerPose {
  'worklet';
  const total = cueLength(c.kind);
  if (c.kind === CUE.none || dt < 0 || dt > total) return REST;
  if (!drinks(c.kind)) return greetPose(c, dt, rm);
  const drop = dt < DRINK_MS ? dt / DRINK_MS : -1;
  if (dt < DRINK_MS) return { ...REST, drop, gx: 0, gy: 0.15 * (1 - dt / DRINK_MS) };
  const A = c.intensity <= 1 ? 0.6 : c.intensity >= 3 ? 1 : 0.8;
  const t = dt - DRINK_MS;
  const echo = t < ECHO_MS;
  const e = echo ? t / ECHO_MS : 1;
  const env = echo ? Math.sin(Math.PI * e) : 0;
  // 돌아오기: 유저 쪽(화면 앞)을 본다. 넓은 그물은 곁으로 와서 붙어 앉기(같은 길이·같은 이동량)
  const b = echo ? 0 : clamp01((t - ECHO_MS) / BACK_MS);
  const backEnv = echo ? 0 : Math.sin(Math.PI * b);
  const back: Partial<AnswerPose> = c.net ? { settle: rm ? 0 : 0.05 * backEnv, gy: 0.2 * backEnv } : { gy: 0.12 * backEnv };
  if (rm) {
    const k = clamp01(t / 400) * clamp01((ECHO_MS + BACK_MS - t) / 400);
    const eyes =
      c.kind === CUE.bright ||
      c.kind === CUE.brightOut ||
      c.kind === CUE.warmOut ||
      c.kind === CUE.kin ||
      c.kind === CUE.kinOut ||
      c.kind === CUE.daysOut ||
      c.kind === CUE.treat ||
      c.kind === CUE.meal ||
      c.kind === CUE.mealBow ||
      c.kind === CUE.home
        ? 'joy'
        : c.kind === CUE.warm || c.kind === CUE.low || c.kind === CUE.lowOut || c.kind === CUE.natureOut
          ? 'sleepy'
          : c.kind === CUE.unknown || c.kind === CUE.spikyOut
            ? 'surprised'
            : 'open';
    const ang =
      c.kind === CUE.bright
        ? 14
        : c.kind === CUE.brightOut
          ? 18
          : c.kind === CUE.warmOut
            ? 6
            : c.kind === CUE.spiky
              ? -4
              : c.kind === CUE.spikyOut
                ? -6
                : c.kind === CUE.low
                  ? -8
                  : c.kind === CUE.lowOut
                    ? -6
                    : c.kind === CUE.nature
                      ? 6
                      : c.kind === CUE.natureOut
                        ? 8
                        : c.kind === CUE.homeOut
                          ? 5
                          : c.kind === CUE.kinOut
                            ? 10
                            : c.kind === CUE.days
                              ? -4
                              : c.kind === CUE.daysOut
                                ? 8
                                : c.kind === CUE.unknown
                                  ? 10
                                  : 0;
    return { ...REST, eyeB: eyes, eyeMix: eyes === 'open' ? 0 : 0.8 * k, combAngle: ang * k };
  }
  let p: AnswerPose = { ...REST, ...back };
  switch (c.kind) {
    case CUE.bright:
      // bright.in(기쁨·설렘·뿌듯): 통통 두 번 뛰고 눈 ^ ^, 빗 위로(스프링은 기쁨에만)
      p = { ...p, hop: echo ? 0.1 * A * Math.abs(Math.sin(2 * Math.PI * e)) : 0, eyeB: 'joy', eyeMix: echo ? 1 : 1 - b, combAngle: 20 * A * env + 6 * backEnv, combWobble: echo ? 6 * wobble(t, 3, 2) : 0 };
      break;
    case CUE.brightOut:
      // bright.out(신남·웃음·반가움): 좌우로 세 번 흔들리며 가볍게 한 번 뜸, 눈 ^ ^, 고리 퍼짐
      p = { ...p, tilt: echo ? 0.07 * A * Math.sin(3 * Math.PI * e) * env : 0, hop: echo ? 0.06 * A * env : 0, eyeB: 'joy', eyeMix: echo ? 1 : 1 - b, combAngle: 16 * A * env, combWobble: echo ? 8 * A * wobble(t, 4, 2) : 0, bleed: 1 + 0.12 * A * env };
      break;
    case CUE.warm:
      // warm.in(고요·나른·졸림): 눈이 스르르 감기고 숨이 길어지며 번짐이 부드럽게 넓어진다
      p = { ...p, eyeB: 'sleepy', eyeMix: 0.8 * A * (echo ? env : 0.4 * backEnv), tilt: 0.04 * A * Math.sin(Math.PI * e), bleed: 1 + 0.18 * A * env, breathMs: 4800 };
      break;
    case CUE.warmOut:
      // warm.out(다정·고마움·안심): 유저 쪽으로 부드럽게 기울여 꾸벅 + 기쁨 호 + 느린 숨·넓은 번짐
      p = { ...p, tilt: 0.08 * A * env, gy: (p.gy ?? 0) + 0.2 * A * env, eyeB: 'joy', eyeMix: 0.75 * A * (echo ? env : 0.5 * backEnv), combAngle: 6 * A * env, bleed: 1 + 0.14 * A * env, breathMs: 4400 };
      break;
    case CUE.spiky:
      // spiky.in(걱정·답답·무서움): 가늘게 오래 떨림 + '푸' 번짐 내뱉기(놀람 눈, 몸 크기 변화 없음)
      p = { ...p, tilt: echo ? 0.045 * A * wobble(t, 6, 2) : 0, gy: (p.gy ?? 0) + 0.15 * A * env, eyeB: 'surprised', eyeMix: 0.65 * A * env, combAngle: -4 * A * env, combWobble: echo ? 7 * A * wobble(t, 6, 2) : 0, bleed: 1 + 0.16 * A * (echo && e > 0.3 ? Math.sin(Math.PI * ((e - 0.3) / 0.7)) : 0) };
      break;
    case CUE.spikyOut:
      // spiky.out(짜증·화·억울): 빗이 곤두서고 고개를 짧게 두 번 저음 + 놀람 눈 + 번짐 짧게 튐
      p = { ...p, tilt: echo ? 0.09 * A * wobble(t, 4, 3) : 0, eyeB: 'surprised', eyeMix: 0.75 * A * env, combAngle: -6 * A * env, combWobble: echo ? 10 * A * wobble(t, 5, 3) : 0, bleed: 1 + 0.12 * A * (echo ? Math.max(0, Math.sin(2 * Math.PI * e)) : 0) };
      break;
    case CUE.low:
      // low.in(슬픔·지침·심심): 시선이 아래로, 빗 끝이 부드럽게 늘어지고(−8°까지, 처짐 아님) 번짐이 깊어진다
      p = { ...p, gy: (p.gy ?? 0) + 0.35 * A * env, eyeB: 'sleepy', eyeMix: 0.45 * A * env, combAngle: -8 * A * env, bleed: 1 + 0.22 * A * env };
      break;
    case CUE.lowOut:
      // low.out(그리움·서운·외로움 — 위기 곁 대답과 동일): 먼 쪽을 바라보며 작게 기울임 → 곁으로 와서 붙어 앉기(back net)
      p = { ...p, gx: 0.35 * A * env, tilt: 0.04 * A * env, eyeB: 'sleepy', eyeMix: 0.35 * A * env, combAngle: -6 * A * env, bleed: 1 + 0.16 * A * env };
      break;
    case CUE.nature:
      // nature.in(비·눈·풀꽃): 위를 올려다보고 빗 끝이 빗방울 맞듯 톡톡 떨린다
      p = { ...p, gy: (p.gy ?? 0) - 0.5 * A * env, gx: 0.2 * A * Math.sin(2 * Math.PI * e), tilt: 0.03 * A * Math.sin(2 * Math.PI * e), combWobble: 8 * A * Math.sin(2 * Math.PI * 2 * e) };
      break;
    case CUE.natureOut:
      // nature.out(바다·하늘·달별): 너울처럼 좌우로 출렁이며 먼 하늘을 올려다본다(살짝 뜸)
      p = { ...p, tilt: 0.07 * A * Math.sin(2 * Math.PI * e) * env, gx: 0.35 * A * env, gy: (p.gy ?? 0) - 0.25 * A * env, hop: echo ? 0.04 * A * env : 0, combWobble: 6 * A * Math.sin(2 * Math.PI * e), bleed: 1 + 0.14 * A * env };
      break;
    case CUE.home:
      // home.in(밥·단것·마실 것): 오물오물 두 번(시선만 끄덕) → 눈 ^ ^. 받침·몸 비율·번짐은 그대로(QA-3 R9)
      p = { ...p, gy: (p.gy ?? 0) + (echo ? 0.3 * A * Math.abs(Math.sin(2 * Math.PI * e)) : 0), eyeB: 'joy', eyeMix: echo ? e : 1 - b };
      break;
    case CUE.homeOut:
      // home.out(집·물건·옷·꾸밈 — #34 home.out.house 포함): 제자리에서 갸웃 살피고 빗을 가지런히. 몸 윤곽·받침 띠·번짐·자리 불변(QA-3 R9-1)
      p = { ...p, tilt: echo ? 0.07 * A * Math.sin(2 * Math.PI * e) * env : 0, gx: echo ? 0.22 * A * Math.sin(2 * Math.PI * e) : 0, combAngle: 5 * A * env, combWobble: echo ? 5 * A * wobble(t, 2.5, 2) : 0 };
      break;
    case CUE.kin:
      // kin.in(가족·친구·좋아하는 사람): 유저 쪽을 보며 반기는 작은 기울임
      p = { ...p, gy: (p.gy ?? 0) + 0.2 * env, tilt: 0.06 * A * Math.sin(2 * Math.PI * e), eyeB: 'joy', eyeMix: env };
      break;
    case CUE.kinOut:
      // kin.out(털 동물·날개·아기): 빗을 쫑긋·펄럭이며 살짝 떴다 흔들림
      p = { ...p, hop: echo ? 0.05 * A * env : 0, tilt: echo ? 0.05 * A * Math.sin(2 * Math.PI * e) * env : 0, eyeB: 'joy', eyeMix: 0.75 * env, combAngle: 14 * A * env, combWobble: echo ? 9 * A * Math.sin(4 * Math.PI * e) : 0 };
      break;
    case CUE.days:
      // days.in(공부·일·때): 앞을 고요히 집중해 보고 길게 한 번 숨을 고른다
      p = { ...p, gy: (p.gy ?? 0) + 0.18 * A * env, tilt: 0.04 * A * env, combAngle: -4 * A * env, breathMs: 4200 };
      break;
    case CUE.daysOut:
      // days.out(놀이·노래·나들이): 박자를 타며 좌우로 네 번 똑딱 + 작게 콩콩
      p = { ...p, tilt: echo ? 0.06 * A * Math.sin(4 * Math.PI * e) * env : 0, hop: echo ? 0.045 * A * Math.abs(Math.sin(3 * Math.PI * e)) * env : 0, eyeB: 'joy', eyeMix: 0.8 * env, combAngle: 8 * A * env, combWobble: echo ? 5 * A * Math.sin(4 * Math.PI * e) : 0 };
      break;
    case CUE.unknown:
      // 갸웃 한 번, 빗 끝이 물음표처럼 말림
      p = { ...p, tilt: 0.12 * env, combAngle: 10 * env, combWobble: echo ? 6 * wobble(t, 2, 2) : 0, eyeB: 'surprised', eyeMix: 0.4 * env };
      break;
    case CUE.look:
      // 배고픔 낱말: 오물오물 두 번(시선만 끄덕) → 기쁨 호 없이 제자리에서 유저를 본다(R4-3). 눈은 뜬 그대로, 몸 크기·볼 부풂 없음
      p = { ...p, gy: (p.gy ?? 0) + (echo ? 0.3 * A * Math.abs(Math.sin(2 * Math.PI * e)) : 0) };
      break;
    case CUE.call:
      p = { ...p, tilt: 0.07 * env, eyeB: 'surprised', eyeMix: 0.5 * env, combWobble: echo ? 8 * wobble(t, 3.2, 2.2) : 0 };
      break;
    case CUE.meal:
      // 맑은 먹: 오물오물 두 번 → 유저를 봄(몸 부풂 없음)
      // 1숟갈·2숟갈 반응 크기는 같다(QA-3 R7) — 눈 진폭을 mealBow와 맞춘다
      p = { ...p, gy: (p.gy ?? 0) + (echo ? 0.3 * Math.abs(Math.sin(2 * Math.PI * e)) : 0), eyeB: 'joy', eyeMix: echo ? 1 : 1 - b };
      break;
    case CUE.mealBow:
      // 만족: 눈 기쁨 호 + 꾸벅(배와 무관). 크기는 meal과 같다
      p = { ...p, gy: (p.gy ?? 0) + (echo ? 0.3 * Math.abs(Math.sin(2 * Math.PI * e)) : 0), tilt: echo ? 0.05 * Math.max(0, Math.sin(Math.PI * clamp01((e - 0.5) * 2))) : 0, eyeB: 'joy', eyeMix: echo ? 1 : 1 - b };
      break;
    case CUE.treat:
      // 무늬 먹 조각: 통 한 번 튀고 제자리에서 ^ ^
      p = { ...p, hop: echo ? 0.08 * Math.max(0, Math.sin(Math.PI * clamp01(e * 2))) : 0, eyeB: 'joy', eyeMix: echo ? 1 : 1 - b };
      break;
    default:
      break;
  }
  return p;
}

