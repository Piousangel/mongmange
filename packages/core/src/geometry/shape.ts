// 타고남 → 몸 기하(BodyShape). 체형은 핵(SDF)과 금지 자리 ①(빗 뿌리에서 파생)을, 빗 모양은 가닥 길이비만 바꾼다.
// 12가지(체형 3 × 빗 모양 4)를 모듈 로드 때 한 번 만들어 둔다 — 화면은 같은 객체를 받아 worklet으로 넘긴다.
import { COMB, FORBIDDEN, RING } from '../visual/bodySpec';
import { CHAR2, CHAR2_BODY_ASPECTS, CHAR2_COMB_SHAPES } from '../visual/charV2';
import { BASE_TRAITS, BODY_ASPECTS, COMB_SHAPES, type Traits } from '../visual/traits';
import { deriveForbidden } from './comb';
import { coreParams, coreRadius1, type CoreParams } from './core';
import type { BodyShape, Char2Geo } from './types';

/** 체형별 금지 자리(빗 뿌리 파생은 bisection이 많아 한 번만) */
const FORBIDDEN_BY_BODY = BODY_ASPECTS.map((a) => deriveForbidden(undefined, coreParams(a)));

function build(body: number, comb: number): BodyShape {
  const aspect = BODY_ASPECTS[body]!;
  const r = COMB_SHAPES[comb]!;
  const core = coreParams(aspect);
  return {
    body: body as 0 | 1 | 2,
    core,
    coreU: [core.a, core.b, core.c, core.h],
    coreKU: [core.lean, core.round],
    combRatios: [r[0], r[1], r[2]],
    forbidden: FORBIDDEN_BY_BODY[body]!,
    // 번짐 고리 폭은 후보 축(아트 11-26 채택 전) — 렌더는 기본값 고정. 채택되면 RING_WIDTHS[t.ring]으로 바꾼다
    ringWidth: RING.width,
    aspect,
  };
}

/** [체형][빗 모양] */
const TABLE: BodyShape[][] = BODY_ASPECTS.map((_, b) => COMB_SHAPES.map((__, c) => build(b, c)));

/** 기본형(1.25 · 층진). 기존 기본 기하(CORE·COMB.ratios·FORBIDDEN_ZONES)와 같은 값이다 */
export const BASE_SHAPE: BodyShape = TABLE[BASE_TRAITS.body]![BASE_TRAITS.comb]!;

/** 체형별 대표 몸(층진 빗) — 획을 부착 당시 체형(Attach.body)의 핵에 놓을 때 쓴다(핵만 쓰므로 빗 모양 무관) */
export const BODY_SHAPES: readonly BodyShape[] = TABLE.map((row) => row[0]!);

/** 타고남 → 몸 모양. null = 기본형(첫 탭 전·플래그 꺼짐) */
export function shapeOf(t: Traits | null | undefined): BodyShape {
  if (!t) return BASE_SHAPE;
  return TABLE[t.body]?.[t.comb] ?? BASE_SHAPE;
}


// ── 캐릭터 정본 v2(12-03 오너 확정, conceptV3 화면만) ──
const DEG = Math.PI / 180;

function build2(body: number, comb: number): BodyShape {
  const aspect = CHAR2_BODY_ASPECTS[body]!;
  const lens = CHAR2_COMB_SHAPES[comb]!;
  // 실측 윤곽 몸: 타원 매개는 빛 법선 · 경계 상자 근사(꼭대기 = −h/2), 앞 기울기 0(정본 좌우 대칭)
  const h = 1 / aspect;
  const core: CoreParams = { a: 0.5, b: h * 0.62, c: h * 0.62 - h / 2, h, lean: 0, round: 0.07, prof: CHAR2.body.profile };
  const c = CHAR2.comb;
  const char2: Char2Geo = {
    eyeD: CHAR2.eye.diameter,
    spacing: CHAR2.eye.spacing,
    heightFrac: CHAR2.eye.heightFrac,
    combThick: c.thick,
    combThicks: [c.thicks[0], c.thicks[1]],
    combRootK: c.rootK,
    combProtrude: c.protrude,
    combTipRatio: c.tipRatio,
    combInset: c.rootInset,
    combRoots: [c.rootThetas[0] * DEG, c.rootThetas[1] * DEG],
    combAngles: [c.angles[0], c.angles[1]],
    combLens: [lens[0], lens[1]],
  };
  // 금지 자리 ① = 아래 가닥 뿌리 각 + 가닥 반폭이 차지하는 각 + 여유. ② 꼬리 자리는 붓 꼬리가 나오는 몸 뒤까지 넓힌다
  const thMax = c.rootThetas[1] * DEG;
  const hi = thMax + c.thick / 2 / coreRadius1(thMax, core) + COMB.forbiddenMargin;
  return {
    body: body as 0 | 1 | 2,
    core,
    coreU: [core.a, core.b, core.c, core.h],
    coreKU: [core.lean, core.round],
    combRatios: [lens[0], lens[1], 0],
    forbidden: [[FORBIDDEN[0]![0], hi], [FORBIDDEN[1]![0], 290 * DEG]],
    ringWidth: CHAR2.ring.width,
    aspect,
    char2,
  };
}

/** [체형][빗 모양] — 캐릭터 정본 v2 */
const TABLE2: BodyShape[][] = CHAR2_BODY_ASPECTS.map((_, b) => CHAR2_COMB_SHAPES.map((__, c) => build2(b, c)));

/** 캐릭터 정본 v2 기본형(폭:높이 = 래스터 실측 1.46 · 아래 가닥이 조금 짧은 두 가닥) */
export const CHAR2_SHAPE: BodyShape = TABLE2[BASE_TRAITS.body]![BASE_TRAITS.comb]!;

/** 타고남 → 캐릭터 정본 v2 몸. null = 기본형. 타고남 인덱스는 그대로라 세이브 마이그레이션이 없다 */
export function char2ShapeOf(t: Traits | null | undefined): BodyShape {
  if (!t) return CHAR2_SHAPE;
  return TABLE2[t.body]?.[t.comb] ?? CHAR2_SHAPE;
}
