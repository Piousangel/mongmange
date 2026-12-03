// E 빗(종 표식, 시스템 전용): 정수리 오른쪽 1시 뿌리에서 몸에 붙어 돋는 가로획 세 가닥.
// 뿌리는 몸 안으로 묻혀 몸 마스크와 한 덩어리가 된다(떠 있는 틱 금지, 아트 1-4).
import { COMB, FORBIDDEN, coreScale, combGrowth } from '../visual/bodySpec';
import { CORE, angleOf, coreRadius1, coreSdf, isForbidden, nearestAllowed, type CoreParams } from './core';
import type { BodyShape, RawPoint } from './types';

export interface CombPose {
  /** 기본 각도(도, + = 위). 기쁨 +20, 졸림 −25 */
  angle: number;
  /** 가닥 사이 부채꼴 벌어짐(도). 놀람 때 크게 */
  spread: number;
  /** 돋는 진행 0..1(첫 30초 3.2~3.8초) */
  grow: number;
  /** 가닥별 추가 흔들림(도) */
  wobble0: number;
  wobble1: number;
  wobble2: number;
}

// render-03: 위 가닥을 수평에 더 가깝게(±15° 안에서 0~5°) — 부채꼴로 벌어지면 불꽃·털 뭉치로 읽힌다
export const COMB_REST: CombPose = { angle: 1, spread: 2, grow: 1, wobble0: 0, wobble1: 0, wobble2: 0 };

/** 오른쪽 표면에서 y가 target인 점의 θ(0..150°) */
function thetaAtY(targetY: number, s: number): number {
  'worklet';
  let lo = 0;
  let hi = (150 * Math.PI) / 180;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const y = -Math.cos(mid) * coreRadius1(mid) * s;
    if (y < targetY) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * 캐릭터 정본 v2 두 가닥(README 1절): 오른쪽 위 뿌리(θ 48° · 63°)에서 위 45° · 아래 15°로, 굵기 0.125W 고정(획 수로 자라지 않음),
 * 끝 폭 비 1.0(둥글고 뭉툭), 표면에서 둥근 끝 바깥까지 0.25W. pose는 쉬는 자세(COMB_REST)와의 차이만 더한다 — 쉬면 정본 각 그대로.
 */
export function combStrands2(s: number, pose: CombPose, shape: BodyShape): { pts: RawPoint[]; widths: number[] }[] {
  'worklet';
  const g = shape.char2!;
  const cp = shape.core;
  const grow = Math.max(pose.grow, 0.001);
  void g.combThick;
  const dA = pose.angle - COMB_REST.angle;
  const dS = pose.spread - COMB_REST.spread;
  const wob = [pose.wobble0, pose.wobble1];
  const out: { pts: RawPoint[]; widths: number[] }[] = [];
  for (let k = 0; k < 2; k++) {
    const thick = g.combThicks[k]! * grow;
    const th = g.combRoots[k]!;
    const r = coreRadius1(th, cp) * s;
    const ex = Math.sin(th) * r;
    const ey = -Math.cos(th) * r;
    const ang0 = ((g.combAngles[k]! + dA + (k === 0 ? 0.5 : -0.5) * dS + wob[k]!) * Math.PI) / 180;
    const ux = Math.cos(ang0);
    const uy = -Math.sin(ang0);
    // 스파인 길이 = 돌출 − 둥근 끝 반경(끝 바깥이 표면에서 정확히 protrude)
    const len = Math.max(0, g.combProtrude * g.combLens[k]! - g.combThicks[k]! / 2) * grow;
    const pts: RawPoint[] = [];
    const widths: number[] = [];
    pts.push({ x: ex - ux * g.combInset, y: ey - uy * g.combInset, t: 0 });
    widths.push(thick * g.combRootK);
    const seg = 8;
    // 정본 가닥은 거의 곧은 붓 획(휨을 주면 뿔 · 가지로 읽힌다)
    const bendR = 1.1;
    const bendK = 0;
    for (let i = 0; i <= seg; i++) {
      const along = (len * i) / seg;
      const a = ang0 + (along / bendR) * bendK;
      pts.push({ x: ex + Math.cos(a) * along, y: ey - Math.sin(a) * along, t: 10 + i * 10 });
      const tip = along / Math.max(len, 1e-4);
      // 붓 획: 뿌리 쪽 굵게(rootK) → 가운데부터 끝 굵기로, 끝은 둥근 끝(끝 폭 비 tipRatio)
      const rootPart = (g.combRootK - 1) * (1 - Math.min(1, tip / 0.6)) * (1 - Math.min(1, tip / 0.6));
      widths.push(thick * (1 + rootPart) * (1 - (1 - g.combTipRatio) * tip * tip));
    }
    out.push({ pts, widths });
  }
  return out;
}

/**
 * 가닥 세 개의 스파인 점열(W, 핵 중심)과 점별 폭. n = 획 수, s = 핵 크기.
 * shape = 그 개체의 몸(M1 타고남: 체형 → 핵, 빗 모양 → 길이비만). 없으면 기본형
 */
export function combStrands(n: number, s: number, pose: CombPose, shape?: BodyShape): { pts: RawPoint[]; widths: number[] }[] {
  'worklet';
  if (shape && shape.char2) return combStrands2(s, pose, shape);
  const cp = shape ? shape.core : CORE;
  const ratios = shape ? shape.combRatios : COMB.ratios;
  const g = combGrowth(n);
  const thick = g.thick * Math.max(pose.grow, 0.001);
  const th0 = COMB.topRootTheta;
  const yTop = -Math.cos(th0) * coreRadius1(th0, cp) * s;
  void thetaAtY;
  const pitch = g.thick * (1 + COMB.gapRatio);
  const out: { pts: RawPoint[]; widths: number[] }[] = [];
  const wob = [pose.wobble0, pose.wobble1, pose.wobble2];
  for (let k = 0; k < 3; k++) {
    const yk = yTop + k * pitch;
    const ang0 = ((pose.angle + (1 - k) * pose.spread + wob[k]!) * Math.PI) / 180;
    // 가닥 방향 광선이 몸을 빠져나가는 점(E) — 돌출 길이가 정확히 len이 되도록
    const ux = Math.cos(ang0);
    const uy = -Math.sin(ang0);
    // 몸 안 출발점: 그 높이의 몸 가운데(앞 기울기 쪽)
    const x0 = 0.04 * s;
    let lo = 0;
    let hi = 1.2;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (coreSdf(x0 + ux * mid, yk + uy * mid, s, cp) < 0) lo = mid;
      else hi = mid;
    }
    const ex = x0 + ux * lo;
    const ey = yk + uy * lo;
    const len = g.protrude * ratios[k]! * pose.grow;
    // 끝이 살짝 위로 휨(아트: 휨 반경 ≥ 0.5W). render-03: 휨을 0.5 → 0.2로 줄여 `01e`처럼 곧은 세 획에 가깝게(휜 가닥 셋 = 불꽃·손가락)
    const bendR = 1.1;
    const bendK = 0.2;
    const seg = 10;
    const pts: RawPoint[] = [];
    const widths: number[] = [];
    // 뿌리: 표면 점에서 핵 중심 쪽으로 rootInset만큼 묻는다(정수리 쪽으로 새어 나가지 않게)
    const cl = Math.hypot(ex, ey) || 1;
    pts.push({ x: ex - (ex / cl) * COMB.rootInset, y: ey - (ey / cl) * COMB.rootInset, t: 0 });
    widths.push(thick * 1.1);
    for (let i = 0; i <= seg; i++) {
      const along = (len * i) / seg;
      const a = ang0 + (along / bendR) * bendK;
      pts.push({ x: ex + Math.cos(a) * along, y: ey - Math.sin(a) * along, t: 10 + i * 10 });
      const tip = along / Math.max(len, 1e-4);
      // render-03: 실 테이퍼(끝 38%) 대신 붓을 뗀 둥근 끝 — 끝 폭은 뿌리의 COMB.tipRatio 이상(털·불꽃 금지).
      // 짧은 비백은 렌더러의 칠(문법 셰이더)이 끝 18%에만 얹는다.
      widths.push(thick * (1 - (1 - COMB.tipRatio) * tip * tip));
    }
    out.push({ pts, widths });
  }
  return out;
}

/** 빗 가닥이 몸을 빠져나가는 뿌리 각도(θ, 라디안) 세 개 */
export function combRootThetas(n: number, s: number, poseIn?: CombPose, shape?: BodyShape): number[] {
  'worklet';
  const pose = poseIn ?? COMB_REST;
  const st = combStrands(n, s, pose, shape);
  const out: number[] = [];
  for (let k = 0; k < st.length; k++) out.push(angleOf(st[k]!.pts[1]!.x, st[k]!.pts[1]!.y));
  return out;
}

/**
 * D-12 금지 자리 ①을 빗 기하에서 파생(render-03, 리뷰 1-3 결정 1): 상한 = 0~7획 쉬는 빗의 맨 아래 가닥 뿌리 각 중 최대 + 여유.
 * 빗 길이·각도가 바뀌면 금지 자리도 따라간다. 하한(−25°)과 꼬리 자리 ②는 bodySpec 값 그대로.
 */
export function deriveForbidden(marginIn?: number, coreIn?: CoreParams): (readonly [number, number])[] {
  'worklet';
  const margin = marginIn ?? COMB.forbiddenMargin;
  // 뿌리 각도는 핵 모양(체형)에만 달렸다 — 빗 모양(길이비)은 뿌리를 바꾸지 않으므로 금지 자리 ①도 그대로(D-12 개정 ②)
  const probe: BodyShape | undefined = coreIn ? { body: 1, core: coreIn, combRatios: COMB.ratios, forbidden: FORBIDDEN, ringWidth: 1.3, aspect: 0, coreU: [], coreKU: [] } : undefined;
  let hi = FORBIDDEN[0]![1];
  for (let n = 0; n <= 7; n++) {
    const th = combRootThetas(n, coreScale(n), undefined, probe);
    for (let k = 0; k < th.length; k++) hi = Math.max(hi, th[k]! + margin);
  }
  const out: (readonly [number, number])[] = [[FORBIDDEN[0]![0], hi]];
  for (let i = 1; i < FORBIDDEN.length; i++) out.push(FORBIDDEN[i]!);
  return out;
}

/** 지금 쓰는 금지 자리(빗에서 파생) */
export const FORBIDDEN_ZONES: readonly (readonly [number, number])[] = deriveForbidden();

/** 파생 금지 자리 안인가(점 단위 판정에도 쓴다). shape = 그 개체의 체형 금지 자리 */
export function isForbiddenNow(theta: number, shape?: BodyShape): boolean {
  'worklet';
  return isForbidden(theta, shape ? shape.forbidden : FORBIDDEN_ZONES);
}

/** 파생 금지 자리면 가장 가까운 허용 경계로 */
export function nearestAllowedNow(theta: number, shape?: BodyShape): number {
  'worklet';
  return nearestAllowed(theta, undefined, shape ? shape.forbidden : FORBIDDEN_ZONES);
}
