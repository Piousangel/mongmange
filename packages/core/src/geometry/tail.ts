// 붓 꼬리(캐릭터 정본 v2, README 3절 '꼬리 언어'): 몸 뒤 중간 높이에서 나오는 붓털 꼬리 하나. 길이 0.5W · 뿌리 굵기 0.1W 고정.
// 자세는 TailPose 네 값(+ 흔들림 폭)으로만 정하고, 스파인은 늘 같은 길이로 다시 뽑는다(길어지거나 굵어지지 않음).
// **처진 자세 값은 만들 수 없다**(P1): lift는 0 아래로 내려가지 않고, curl = 0이면 모든 점이 뿌리보다 아래로 가지 않는다(시험으로 고정).
// 순수 함수·배열 연산만(worklet 호환). 단위 W, 핵 중심 원점, y 아래.
import { coreRadius1 } from './core';
import type { BodyShape, RawPoint } from './types';

export const TAIL = {
  /** 스파인 길이(W) — 모든 자세에서 같다 */
  length: 0.5,
  /** 뿌리 굵기 · 붓끝 굵기(W) */
  rootWidth: 0.1,
  tipWidth: 0.03,
  /**
   * 뿌리 = 몸 뒤 중간 높이(몸 실루엣 안 — 몸에 가려 나와 한 덩어리 먹이 된다). 핵 크기 s에 비례.
   * 쉬면(lift 0) 몸 뒤에서 왼쪽 어깨 너머로 비스듬히 붓끝만 살짝(정면 정본엔 꼬리가 거의 안 보임 — 곧게 세우면 귀 · 뿔로, 옆으로 뻗으면 팔로 읽힌다),
   * 세우면(lift 1) 왼쪽 어깨 뒤에서 하늘로
   */
  rootX: -0.1,
  rootY: 0.1,
  rootXUp: -0.32,
  rootYUp: 0.02,
  /** 쉬는 세움 정도(T2 기본) — 정면 정본처럼 꼬리는 몸 뒤에 */
  restLift: 0,
  /** 붓털 갈래: 이 비율부터 세 갈래(가운데 · 양옆), 끝에서 벌어지는 폭(W) */
  splitAt: 0.72,
  splitSpread: 0.035,
  /** T2 흔들림 폭(도) */
  swayDeg: 7,
  /** T1: 0.4초에 세우고 1.5초 유지, 0.4초에 내려 T2로 */
  t1RiseMs: 400,
  t1HoldMs: 1500,
  t1FallMs: 400,
  /** T2 주기 · 위기 날 아주 느린 T2 주기 */
  t2PeriodMs: 2400,
  crisisPeriodMs: 4800,
  /** 다시 뽑는 스파인 점 수 */
  points: 20,
} as const;

/** 꼬리 자세. lift 0..1(세움), curl 0..1(몸에 감음 = T3), hook 0..1(끝만 갈고리 = T4, OTA), phase 0..1(T2 흔들림 위상), sway(도) */
export interface TailPose {
  lift: number;
  curl: number;
  hook: number;
  phase: number;
  sway: number;
}

export type TailMood = 'normal' | 'crisis' | 'grief';

/** T2 쉬는 자세(흔들림 위상 0) */
export const TAIL_REST: TailPose = { lift: TAIL.restLift, curl: 0, hook: 0, phase: 0, sway: 0 };
/** T1 세움(끝이 하늘로) */
export const TAIL_T1: TailPose = { lift: 1, curl: 0, hook: 0, phase: 0, sway: 0 };
/** T3 감음(끝이 앞 바닥에) — 애도 날은 이 자세로 움직임 0 */
export const TAIL_T3: TailPose = { lift: 0, curl: 1, hook: 0, phase: 0, sway: 0 };

function clamp01(v: number): number {
  'worklet';
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(e0: number, e1: number, x: number): number {
  'worklet';
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/** 꺾은선을 호 길이 L에서 n점으로 다시 뽑는다. 짧으면 마지막 방향으로 늘인다(길이 고정) */
function resampleTo(xs: number[], ys: number[], L: number, n: number): { x: number[]; y: number[] } {
  'worklet';
  const acc: number[] = [0];
  for (let i = 1; i < xs.length; i++) acc.push(acc[i - 1]! + Math.hypot(xs[i]! - xs[i - 1]!, ys[i]! - ys[i - 1]!));
  const total = acc[acc.length - 1]!;
  const ox: number[] = [];
  const oy: number[] = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const d = (L * k) / (n - 1);
    if (d >= total) {
      const m = xs.length - 1;
      const sl = Math.max(acc[m]! - acc[m - 1]!, 1e-9);
      const dx = (xs[m]! - xs[m - 1]!) / sl;
      const dy = (ys[m]! - ys[m - 1]!) / sl;
      ox.push(xs[m]! + dx * (d - total));
      oy.push(ys[m]! + dy * (d - total));
      continue;
    }
    while (j < acc.length - 1 && acc[j]! < d) j++;
    const seg = Math.max(acc[j]! - acc[j - 1]!, 1e-9);
    const u = (d - acc[j - 1]!) / seg;
    ox.push(xs[j - 1]! + (xs[j]! - xs[j - 1]!) * u);
    oy.push(ys[j - 1]! + (ys[j]! - ys[j - 1]!) * u);
  }
  return { x: ox, y: oy };
}

/** 자세 값을 허용 범위로(처진 자세 = lift < 0은 0으로) */
export function clampTailPose(p: TailPose): TailPose {
  'worklet';
  return { lift: clamp01(p.lift), curl: clamp01(p.curl), hook: clamp01(p.hook), phase: p.phase - Math.floor(p.phase), sway: Math.min(Math.abs(p.sway), TAIL.swayDeg) };
}

/**
 * 꼬리 스파인(W, 핵 중심)과 점별 폭. s = 핵 크기, shape = 그 몸(감을 때 몸 윤곽을 따라간다).
 * 위로 가는 꼬리: 방향각 phi(수평 오른쪽 0°, 위 90°)를 8°~172° 안에만 둔다 → 매 걸음 위로 간다(처짐 없음).
 */
export function tailSpine(s: number, poseIn: TailPose, shape: BodyShape): { pts: RawPoint[]; widths: number[] } {
  'worklet';
  const p = clampTailPose(poseIn);
  const L0 = TAIL.length * s;
  let L = L0;
  const rx = (TAIL.rootX + (TAIL.rootXUp - TAIL.rootX) * p.lift) * s;
  const ry = (TAIL.rootY + (TAIL.rootYUp - TAIL.rootY) * p.lift) * s;
  const N = 40;
  const ds = L / N;
  // ① 위로 가는 꼬리(T1 · T2 · T4)
  const ux: number[] = [rx];
  const uy: number[] = [ry];
  // 쉬면 몸 뒤에서 왼쪽 위로 비스듬히(약 140°), 세우면 뿌리부터 위로 · 끝이 하늘로
  const phi0 = 148 - 28 * p.lift;
  const phi1 = 125 - 37 * p.lift;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    let phi = phi0 + (phi1 - phi0) * Math.pow(u, 1.3);
    phi += p.sway * Math.sin(2 * Math.PI * p.phase - Math.PI * u) * (0.3 + 0.7 * u);
    phi -= p.hook * 70 * smooth(0.7, 1, u);
    phi = Math.max(8, Math.min(172, phi));
    const a = (phi * Math.PI) / 180;
    ux.push(ux[i]! + Math.cos(a) * ds);
    uy.push(uy[i]! - Math.sin(a) * ds);
  }
  let xs = ux;
  let ys = uy;
  if (p.curl > 0) {
    // ② 몸에 감은 꼬리(T3): 몸 윤곽 바로 안쪽을 따라 바닥으로 접어 넣는다(옆으로 혹처럼 튀어나오지 않게 — 바깥 가장자리만 살짝 보임)
    const cp = shape.core;
    const cx: number[] = [rx];
    const cy: number[] = [ry];
    const floor = (cp.h / 2) * s - TAIL.rootWidth * 0.5;
    // 뿌리 → 왼쪽 옆 표면까지 곧게(점을 촘촘히 — 위로 가는 꼬리와 점별로 섞을 때 꺾임이 생기지 않게)
    const th0 = -80 * (Math.PI / 180);
    const r0 = coreRadius1(th0, cp) * s - TAIL.rootWidth * 0.35;
    for (let i = 1; i <= 8; i++) {
      cx.push(rx + (Math.sin(th0) * r0 - rx) * (i / 8));
      cy.push(ry + (-Math.cos(th0) * r0 - ry) * (i / 8));
    }
    for (let i = 1; i <= N; i++) {
      const th = (-80 - (130 * i) / N) * (Math.PI / 180);
      const r = coreRadius1(th, cp) * s - TAIL.rootWidth * 0.35;
      cx.push(Math.sin(th) * r);
      cy.push(Math.min(-Math.cos(th) * r, floor));
    }
    const a = resampleTo(ux, uy, L, N + 1);
    const b = resampleTo(cx, cy, L, N + 1);
    xs = [];
    ys = [];
    for (let i = 0; i <= N; i++) {
      xs.push(a.x[i]! + (b.x[i]! - a.x[i]!) * p.curl);
      ys.push(a.y[i]! + (b.y[i]! - a.y[i]!) * p.curl);
    }
  }
  // 다시 뽑은 꺾은선(렌더 리본)의 길이가 정확히 L이 되게 네 번까지 고쳐 뽑는다(굽은 곳에서 현이 호보다 짧아지는 만큼)
  let r = resampleTo(xs, ys, L, TAIL.points);
  for (let it = 0; it < 4; it++) {
    let got = 0;
    for (let i = 1; i < TAIL.points; i++) got += Math.hypot(r.x[i]! - r.x[i - 1]!, r.y[i]! - r.y[i - 1]!);
    if (got <= 0) break;
    L = (L * L0) / got;
    r = resampleTo(xs, ys, L, TAIL.points);
  }
  const pts: RawPoint[] = [];
  const widths: number[] = [];
  for (let i = 0; i < TAIL.points; i++) {
    const u = i / (TAIL.points - 1);
    pts.push({ x: r.x[i]!, y: r.y[i]!, t: i * 10 });
    // 붓대처럼 굵게 가다가 끝에서 모인다(끝 갈래는 tailBrush)
    widths.push((TAIL.tipWidth + (TAIL.rootWidth - TAIL.tipWidth) * (1 - Math.pow(u, 4))) * s);
  }
  return { pts, widths };
}

/**
 * 시각 → 꼬리 자세(README 3절). t = 시계(ms), t1Since = T1 계기(앱 열기 · 이름 부르기) 뒤 ms(음수 = 없음),
 * night = 밤 농도(0..1 → T3 감음), mood = 애도 날(T3 · 움직임 0) · 위기 날(아주 느린 T2, T1 없음), rm = 모션 줄이기(자세만, 흔들림 0)
 */
export function tailPoseAt(t: number, t1Since: number, night: number, mood: TailMood, rm: boolean): TailPose {
  'worklet';
  if (mood === 'grief') return TAIL_T3;
  const period = mood === 'crisis' ? TAIL.crisisPeriodMs : TAIL.t2PeriodMs;
  let w1 = 0;
  if (mood !== 'crisis' && t1Since >= 0) {
    const R = TAIL.t1RiseMs;
    const H = TAIL.t1HoldMs;
    const F = TAIL.t1FallMs;
    if (rm) w1 = t1Since < R + H ? 1 : 0;
    else if (t1Since < R) w1 = smooth(0, 1, t1Since / R);
    else if (t1Since < R + H) w1 = 1;
    else if (t1Since < R + H + F) w1 = 1 - smooth(0, 1, (t1Since - R - H) / F);
  }
  const n = clamp01(night);
  const lift = TAIL.restLift + (1 - TAIL.restLift) * w1;
  const sway = rm ? 0 : TAIL.swayDeg * (1 - w1) * (1 - n);
  return { lift: lift * (1 - n), curl: n, hook: 0, phase: rm ? 0 : (t / period) % 1, sway };
}

/**
 * 렌더용 붓 꼬리: 붓대(뿌리 → splitAt + 여유) + 끝 붓털 세 갈래(가운데는 끝까지, 양옆은 조금 짧게 벌어짐).
 * 길이 · 굵기는 tailSpine 그대로(갈래도 그 스파인 위에서 나온다)
 */
export function tailBrush(s: number, pose: TailPose, shape: BodyShape): { pts: RawPoint[]; widths: number[] }[] {
  'worklet';
  const sp = tailSpine(s, pose, shape);
  const n = sp.pts.length;
  const k0 = Math.floor(TAIL.splitAt * (n - 1));
  const out: { pts: RawPoint[]; widths: number[] }[] = [];
  const mainEnd = Math.min(n - 1, k0 + 2);
  out.push({ pts: sp.pts.slice(0, mainEnd + 1), widths: sp.widths.slice(0, mainEnd + 1) });
  for (let side = -1; side <= 1; side++) {
    const pts: RawPoint[] = [];
    const widths: number[] = [];
    const last = side === 0 ? n - 1 : n - 2;
    for (let i = k0; i <= last; i++) {
      const a = sp.pts[Math.max(0, i - 1)]!;
      const b = sp.pts[Math.min(n - 1, i + 1)]!;
      const dl = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / dl;
      const ny = (b.x - a.x) / dl;
      const u = (i - k0) / Math.max(1, n - 1 - k0);
      const off = side * (0.022 + TAIL.splitSpread * u) * s;
      pts.push({ x: sp.pts[i]!.x + nx * off, y: sp.pts[i]!.y + ny * off, t: i * 10 });
      widths.push((0.05 - 0.024 * u) * s);
    }
    out.push({ pts, widths });
  }
  return out;
}
