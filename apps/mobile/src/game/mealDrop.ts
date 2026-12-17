// I-230 밥 끌기 최소판의 순수 규칙. 저장·core·문구를 쓰지 않는다 — 먹인 자리·횟수는 어디에도 남기지 않는다(12-16 회의: 낮 놀이는 정·꿈·먹 양 0).
// 먹이기 규칙(먹 한 칸·cap 등)은 core가 그대로 쥔다. 여기는 '끌어 놓은 자리'를 읽는 일과 미끄러짐 시간만 정한다.

/** 몸 중심의 가로 이동 상한 = 화면 폭 × 0.28 → 중심이 22%~78%에 머문다. 몸 반폭(핵 0.75 × wpx = 폭 × 0.135 + 빗·꼬리 여유)이 가장자리 8%를 넘지 않는다 */
export const SLIDE_MAX_RATIO = 0.28;
/** 집은 자리에서 이만큼 못 가면 끌기로 치지 않는다(탭·손 떨림이 먹이지 않게). 시트 줄 높이 56의 약 0.85배 */
export const DRAG_MIN_PT = 48;
/** 사물 줄(아이콘 위 끝 objectsY−32 + 터치 여유 24) 위로 이만큼은 무효 */
export const OBJECTS_BAND_ABOVE = 56;
/** 좌우 가장자리·윗 안전 영역 여유 */
export const EDGE_MARGIN = 16;
/** 미끄러짐 속도(pt/ms): 이동 180pt/s · 복귀 90pt/s(천천히) */
const MOVE_SPEED = 0.18;
const RETURN_SPEED = 0.09;
export const MOVE_MS_MIN = 500;
export const MOVE_MS_MAX = 1400;
export const RETURN_MS_MIN = 1200;
export const RETURN_MS_MAX = 2400;
/** 대답 몸짓이 끝난 뒤 더 머무는 시간(ms) */
export const HOLD_EXTRA_MS = 800;
/** 모션 줄이기: 옅어졌다 나타나며 옮겨 앉는 전체 시간 */
export const RM_FADE_MS = 300;

/** 끌기 입구를 여는가. 스크린리더(탭이 대체)·애도 날·위기 날은 끈다 — 탭은 늘 동작 */
export function dragEnabled(o: { screenReader: boolean; mourn: boolean; crisis: boolean }): boolean {
  return !o.screenReader && !o.mourn && !o.crisis;
}

export interface DropArgs {
  x: number;
  y: number;
  startX: number;
  startY: number;
  width: number;
  height: number;
  insetTop: number;
  insetBottom: number;
  objectsY: number;
}

/** 무효 낙하: 너무 짧은 끌기 · 안전 영역 밖 · 사물 줄 근처. 무효면 먹이지 않고 조용히 끝난다(문구 0) */
export function validDrop(a: DropArgs): boolean {
  if (Math.hypot(a.x - a.startX, a.y - a.startY) < DRAG_MIN_PT) return false;
  if (a.x < EDGE_MARGIN || a.x > a.width - EDGE_MARGIN) return false;
  if (a.y < a.insetTop + EDGE_MARGIN) return false;
  if (a.y > a.height - a.insetBottom) return false;
  if (a.y > a.objectsY - OBJECTS_BAND_ABOVE) return false;
  return true;
}

/** 놓은 x → 몸 중심의 가로 오프셋(가운데 기준, 상한 안으로 제한) */
export function slideDx(dropX: number, width: number): number {
  const max = width * SLIDE_MAX_RATIO;
  return Math.max(-max, Math.min(max, dropX - width / 2));
}

export interface SlidePlan {
  mode: 'slide' | 'fade';
  dx: number;
  /** 가는 시간(ms). 이 뒤에 대답(먹기)이 시작된다 */
  moveMs: number;
  /** 도착 뒤 머무는 시간 = 대답 길이 + 여유 */
  holdMs: number;
  returnMs: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** 이동 계획. 모션 줄이기(rm)면 미끄러지지 않고 0.3초 만에 옅어졌다 나타나며 옮겨 앉는다 */
export function slidePlan(o: { dropX: number; width: number; cueMs: number; rm: boolean }): SlidePlan {
  const dx = slideDx(o.dropX, o.width);
  const holdMs = o.cueMs + HOLD_EXTRA_MS;
  if (o.rm) return { mode: 'fade', dx, moveMs: RM_FADE_MS, holdMs, returnMs: RM_FADE_MS };
  const d = Math.abs(dx);
  return { mode: 'slide', dx, moveMs: Math.round(clamp(d / MOVE_SPEED, MOVE_MS_MIN, MOVE_MS_MAX)), holdMs, returnMs: Math.round(clamp(d / RETURN_SPEED, RETURN_MS_MIN, RETURN_MS_MAX)) };
}
