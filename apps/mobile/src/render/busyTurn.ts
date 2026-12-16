// I-262 하던 일 하다 돌아보기(12-16 회의, RC1). 앱을 열면 몽망이가 하던 일 한 가지(꼬리 끝으로 한지 결 훑기 / 먹 방울 눈으로 좇기 / 하품 한 번)를 하고 있다.
// 처음 터치하거나 최대 1.2초가 지나면 돌아본다(눈 정면 → 꼬리 끝 톡 → 기존 반김). 새 몸짓 재료·새 포즈 필드 0 — 기존 시선(gx·gy)·눈·숨·꼬리 자세만 쓴다.
// 순수 모듈(RN·reanimated 없음). answer.ts가 이 파일의 포즈를 부르고, 이 파일은 answer.ts를 부르지 않는다(한 방향).
// 정 값은 읽지도 쓰지도 않는다. 몸 크기·비율·자리·번짐은 건드리지 않는다. 글·소리·진동·알림 0.

/** 큐 번호(answer.ts CUE가 이 값을 그대로 쓴다) */
export const BUSY_CUE = { tail: 23, drop: 24, yawn: 25, turn: 26 } as const;

export type BusyKind = 'tail' | 'drop' | 'yawn';
export const BUSY_KINDS: readonly BusyKind[] = ['tail', 'drop', 'yawn'];

/** 반김 지연 상한(ms) — 열림부터 반김 시작까지. 이보다 늦지 않는다(무시당한 느낌 방지) */
export const BUSY_MAX_MS = 1200;
/** 돌아봄(눈 정면 → 꼬리 끝 톡) 길이(ms). 꼬리 톡은 이 중 TAP_AT_MS에 */
export const TURN_MS = 400;
export const TAP_AT_MS = 200;
/** 하던 일 길이(ms) = 상한 − 돌아봄 */
export const BUSY_RUN_MS = BUSY_MAX_MS - TURN_MS;
/** 모션 줄이기: 하던 일 0, 눈 정면 정지 포즈(ms) */
export const RM_FREEZE_MS = 400;
/** 꼬리 훑기 폭(도) — 꼬리 엔진 흔들림 상한(TAIL.swayDeg 7°) 안 */
export const TAIL_SWEEP_DEG = 7;

/** 이 큐 번호가 하던 일·돌아봄인가 */
export function isBusyCue(kind: number): boolean {
  'worklet';
  return kind >= BUSY_CUE.tail && kind <= BUSY_CUE.turn;
}

function hash(n: number): number {
  let x = (Math.imul(Math.floor(n) | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/** 열림 시드 → 하던 일(결정적, 세 가지 균등). 앞과 같은 것은 나오지 않는다 */
export function pickBusy(seed: number, prev: BusyKind | null): BusyKind {
  const h = hash(seed);
  let i = h % 3;
  if (prev !== null && BUSY_KINDS[i] === prev) i = (i + 1 + ((h >>> 8) & 1)) % 3;
  return BUSY_KINDS[i]!;
}

/** 열림 기록(저장 문자열 하나 — 세이브·정과 무관)을 읽어 이번 열림의 시드와 앞 하던 일을 돌려준다. 읽지 못하면 처음부터 */
export function readBusyOpen(raw: string | undefined): { seed: number; prev: BusyKind | null } {
  let n = 0;
  let prev: BusyKind | null = null;
  try {
    const o = raw ? (JSON.parse(raw) as { n?: unknown; prev?: unknown }) : null;
    if (o && typeof o.n === 'number' && Number.isFinite(o.n) && o.n >= 0) n = Math.floor(o.n);
    if (o && typeof o.prev === 'number') prev = BUSY_KINDS[o.prev] ?? null;
  } catch {
    // 깨진 기록 = 처음부터
  }
  return { seed: n + 1, prev };
}

/** 이번 열림에 정한 하던 일을 기록 문자열로(다음 열림이 읽는다) */
export function writeBusyOpen(seed: number, kind: BusyKind): string {
  return JSON.stringify({ n: seed, prev: BUSY_KINDS.indexOf(kind) });
}

/** 읽기 + 고르기 + 쓸 문자열을 한 번에(시험·단순 호출용) */
export function stepBusyOpen(raw: string | undefined): { kind: BusyKind; raw: string } {
  const { seed, prev } = readBusyOpen(raw);
  const kind = pickBusy(seed, prev);
  return { kind, raw: writeBusyOpen(seed, kind) };
}

export interface BusyPlan {
  /** 하던 일(모션 줄이기면 null — 눈 정면 정지만) */
  busy: BusyKind | null;
  rm: boolean;
}

/**
 * 이번 열림에 하던 일을 할까. null = 하던 일 0(기존 반김 그대로, 지연 0).
 * - lightReturn: 72h 이상 비운 뒤 첫 열림(core isLightReturn / GREET.longMs, I-265와 같은 기준 — 부르는 쪽이 core로 판정해 넘긴다)
 * - mourn·crisis: 애도·위기 날 0
 * - reduceMotion: 하던 일 0, 눈 정면 정지 0.4초만
 * 하던 일은 시드로 정한다(seed·prev는 열림 기록 stepBusyOpen)
 */
export function planBusy(o: { lightReturn: boolean; mourn: boolean; crisis: boolean; reduceMotion: boolean; seed: number; prev: BusyKind | null }): BusyPlan | null {
  if (o.lightReturn || o.mourn || o.crisis) return null;
  if (o.reduceMotion) return { busy: null, rm: true };
  return { busy: pickBusy(o.seed, o.prev), rm: false };
}

export interface BusySchedule {
  /** 돌아봄 시작(null = 터치가 먼저 와서 돌아봄 연출 없이 바로 반김) */
  turnAt: number | null;
  /** 반김 시작 — 열림 + 1.2초를 넘지 않는다 */
  greetAt: number;
}

/**
 * 시각표. 터치(touchAt)가 없으면 하던 일 0.8초 → 돌아봄 0.4초 → 반김(열림 + 1.2초).
 * 터치가 오면 그 시각에 즉시 반김(돌아보는 중이어도). 모션 줄이기는 열림 즉시 눈 정면 정지 0.4초 → 반김.
 * 하던 일 → 돌아봄 → 반김은 이어 붙을 뿐 겹치지 않는다(한 큐 채널, 앞 몸짓은 뒤 몸짓 시작 전에 끝난다)
 */
export function busyScheduleOf(plan: { rm: boolean }, openAt: number, touchAt: number | null): BusySchedule {
  const turnAt = openAt + (plan.rm ? 0 : BUSY_RUN_MS);
  const greetAt = turnAt + (plan.rm ? RM_FREEZE_MS : TURN_MS);
  const touch = touchAt === null ? null : Math.max(touchAt, openAt);
  if (touch === null || touch >= greetAt) return { turnAt, greetAt };
  return { turnAt: touch > turnAt ? turnAt : null, greetAt: touch };
}

function clamp01(v: number): number {
  'worklet';
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function clamp1(v: number): number {
  'worklet';
  return v < -1 ? -1 : v > 1 ? 1 : v;
}
function smooth01(x: number): number {
  'worklet';
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

/** 먹 방울 길(몸 폭 단위, 몸 중심 기준): 오른쪽 위에서 떠올라 몸 앞을 건너 왼쪽으로 떨어진다. o = 투명도 */
export function busyDropPath(u: number): { x: number; y: number; o: number } {
  'worklet';
  const k = clamp01(u);
  return { x: 0.55 * (1 - 2 * k), y: -0.45 + 1.0 * k * k, o: 0.85 * Math.sin(Math.PI * k) };
}

/** 꼬리 훑기: env = 가장자리에서 0 → 가운데 1(앞뒤 20%에서 부드럽게 들고 남), angle = 한 번 왼쪽에서 오른쪽으로 훑는 각(도), phase = 같은 훑기의 꼬리 위상 */
export function busyTailSwing(dt: number): { env: number; phase: number; angle: number } {
  'worklet';
  const u = clamp01(dt / BUSY_RUN_MS);
  const env = smooth01(u / 0.2) * smooth01((1 - u) / 0.2);
  return { env, phase: 0.75 + 0.5 * u, angle: -TAIL_SWEEP_DEG * Math.cos(Math.PI * u) };
}

export interface BusyPose {
  tilt: number;
  gx: number;
  gy: number;
  eyeB: 'open' | 'sleepy';
  eyeMix: number;
  breathMs: number;
}

const FRONT: BusyPose = { tilt: 0, gx: 0, gy: 0, eyeB: 'open', eyeMix: 0, breathMs: 0 };

/**
 * 하던 일·돌아봄의 몸짓(answer.ts greetPose가 REST에 얹는다). 쓰는 것은 시선·고개·눈·숨뿐.
 * 꼬리 훑기의 꼬리 자세는 brushMotion이 busyTailSwing으로 꼬리 필드에 얹는다. rm = 눈 정면 정지.
 */
export function busyPoseOf(kind: number, dt: number, rm = false): BusyPose {
  'worklet';
  if (rm || dt < 0) return FRONT;
  const u = clamp01(dt / BUSY_RUN_MS);
  const env = Math.sin(Math.PI * u);
  switch (kind) {
    case BUSY_CUE.tail:
      // 꼬리 쪽을 보며 한지 결을 훑는 고개·시선
      return { ...FRONT, gx: 0.35 * env, gy: 0.2 * env, tilt: 0.025 * Math.sin(2 * Math.PI * u) };
    case BUSY_CUE.drop: {
      // 먹 방울이 건너가는 길을 눈이 좇는다
      const p = busyDropPath(u);
      return { ...FRONT, gx: clamp1(p.x / 0.55) * 0.8, gy: clamp1(p.y / 0.6) * 0.5 };
    }
    case BUSY_CUE.yawn:
      // 하품 한 번: 눈이 졸린 눈으로 감겼다 돌아오고 숨이 길다(입은 없음)
      return { ...FRONT, eyeB: 'sleepy', eyeMix: 0.9 * env, breathMs: 4800 };
    default:
      // 돌아봄(BUSY_CUE.turn): 눈 정면, 뜬 눈 그대로
      return FRONT;
  }
}
