// 카드 속 몽망이 크기·자리·먹(12-02 팀 결정 두 건: 피드 목표 '수정된 (다)', 애도 날 꿈 카드 15%·비킴·한 단계 엷은 먹).
// 순수 TS. 크기 = 카드 대비 몽망이 비율(d-volume 합성과 같은 기준), x = 화면 가로 비율(0 왼쪽 … 1 오른쪽, 몸 중심).
// 아침 꿈 카드(v3, 플래그 conceptV3) 연결: `cardMongScene`이 크기·자리를 기존 꿈 카드 장면(buildDreamScene `mong`)으로 넘기고,
// 애도 날 볕 한 자리는 `griefSunSpots`(앱이 그림). 공유 카드(F1)는 v3 그림 에셋이 생기는 판에서 연결한다.
import { combStrands, COMB_REST } from '../geometry/comb';
import { coreOutline } from '../geometry/core';
import type { BodyShape } from '../geometry/types';
import { coreScale } from './bodySpec';
import { dreamCardLayout, type DreamAspect } from './dreamCard';

export const CARD_MONG = {
  /** 공유 카드 14~18% */
  share: { min: 0.14, max: 0.18, size: 0.16 },
  /** 꿈 카드 18~20% */
  dream: { min: 0.18, max: 0.2, size: 0.19 },
  /**
   * 애도 날(사람·관계를 쓴 날) 꿈 카드만의 예외: 앱은 값 하나 15%(허용 15~16, 15 미만 금지), 가로 22~28% 자리(24),
   * 몸·빗 한 단계 엷은 먹(더 엷게 가지 않음), 무광. 12-27 사람 시험 '쓸쓸함' > 1/8이면 16으로 올리고 다시 연다
   */
  grief: { size: 0.15, x: 0.24, xMin: 0.22, xMax: 0.28, ink: '#35312D' },
} as const;

export type CardMongKind = 'share' | 'dream';

export interface CardMongSpec {
  size: number;
  /** 몸 중심 가로 자리(null = 장면 규칙이 정함 — 평소 카드) */
  x: number | null;
  /** 몸이 향하는 쪽(1 = 오른쪽, -1 = 왼쪽, 0 = 정면) */
  facing: -1 | 0 | 1;
  /** 몸·빗 먹 색 덮어쓰기(null = 그 몸의 먹 그대로) */
  ink: string | null;
  /** 확산광 배율(1 = V12a 그대로, 0 = 무광) */
  diffuse: number;
  /** 볕 조각이 몽망이를 따라가는가(애도 날 송화 볕) */
  sunFollows: boolean;
  /** 애도 날 앱 담채 변주(GRIEF_WASH 번호). 평소·공유 카드 = null */
  wash: GriefWashId | null;
}

/**
 * 카드 종류 + 그날 애도 여부 → 몽망이 값.
 * G4: 공유 카드는 애도 여부를 받지 않는다(애도 분기가 남에게 가는 그림으로 새지 않게) — 같은 값을 돌려준다.
 * 판정이 카드 생성 뒤 바뀌어도 다시 그리지 않는다(다음 날부터) — 호출하는 쪽이 카드 만들 때 한 번만 부른다
 */
export function cardMongSpec(kind: CardMongKind, day: { grief: boolean; wash?: GriefWashId | null }): CardMongSpec {
  // 같은 입력 = 같은 객체(화면이 카드 그림을 다시 만들지 않게 — 메모 의존값으로 쓴다)
  if (kind === 'dream' && day.grief) return SPEC_GRIEF[day.wash ?? 0];
  return kind === 'dream' ? SPEC_DREAM : SPEC_SHARE;
}
const plainSpec = (k: CardMongKind): CardMongSpec => Object.freeze({ size: CARD_MONG[k].size, x: null, facing: 0, ink: null, diffuse: 1, sunFollows: false, wash: null });
// 왼쪽 자리로 비키고 안쪽(오른쪽) 볕을 향한다. 변주마다 객체 하나
const griefSpec = (wash: GriefWashId): CardMongSpec =>
  Object.freeze({ size: CARD_MONG.grief.size, x: CARD_MONG.grief.x, facing: 1, ink: CARD_MONG.grief.ink, diffuse: 0, sunFollows: true, wash });
const SPEC_GRIEF: readonly [CardMongSpec, CardMongSpec, CardMongSpec] = [griefSpec(0), griefSpec(1), griefSpec(2)];
const SPEC_DREAM = plainSpec('dream');
const SPEC_SHARE = plainSpec('share');

/** 애도 판정이 애매하면 애도 쪽으로 기울인다(12-02 결정) */
export function griefLean(judged: 'yes' | 'no' | 'unsure'): boolean {
  return judged !== 'no';
}

/**
 * 몽망이 위아래 끝(W 단위, 핵 중심 원점·y 아래): 빗 끝(가닥 스파인 − 반폭) ~ 바닥. 크기 비율 = (bottom − top) × W / 카드 높이
 * (d-volume '카드 높이 대비 빗 끝~바닥'). s = 핵 크기, n = 획 수(빗 성장)
 */
export function mongExtentW(s: number, n: number, shape?: BodyShape): { top: number; bottom: number } {
  const o = coreOutline(s, 160, shape?.core);
  let top = Infinity;
  let bottom = -Infinity;
  for (let i = 1; i < o.length; i += 2) {
    top = Math.min(top, o[i]!);
    bottom = Math.max(bottom, o[i]!);
  }
  for (const st of combStrands(n, s, COMB_REST, shape))
    for (let i = 0; i < st.pts.length; i++) top = Math.min(top, st.pts[i]!.y - st.widths[i]! / 2);
  return { top, bottom };
}

/** 꿈 카드 장면에 넘기는 몽망이 값(buildDreamScene `mong`). w = 몸 폭 W(카드 폭 단위), x = 몸 중심 가로 자리(null = 장면 규칙), plain = 사물 0 */
export interface CardMongScene {
  w: number;
  x: number | null;
  plain: boolean;
}

/**
 * spec → 장면 값. 핵 크기 coreScale(n)까지 든 몸 높이(빗 끝~바닥) × W가 카드 높이 × size가 되게 W를 정한다.
 * 애도 날(sunFollows)은 사물 대신 볕 한 자리라 형상 없는 카드(plain)로 그린다(G1 — 사람·관계 말은 사물로 옮기지 않는다)
 */
export function cardMongScene(spec: CardMongSpec, aspect: DreamAspect, n: number, shape?: BodyShape): CardMongScene {
  const e = mongExtentW(coreScale(n), n, shape);
  return { w: (spec.size * dreamCardLayout(aspect).height) / (e.bottom - e.top), x: spec.x, plain: spec.sunFollows };
}

/**
 * 애도 날 볕 한 자리 = 12-02 팀 결정 '안2 그늘 속 볕' 최종(블라인드 '볕' 5/6·1위 5표, 원본 mongmange-assets grief-sun/final/final.json).
 * 발밑에서 향한 쪽으로 엷은 먹 그늘 4덩이 위에 둥근 송화 볕 조각 13개가 얼룩진다. 흰 코어·광원·빛줄기 0, 주황(불씨·혼불) 0.
 * 좌표 = 몸 실제 폭 단위, 원점 = 몸 바닥 가운데(y 아래), x는 몽망이가 향한 쪽(+). 모든 타원이 끝까지 땅 영역(ground) 안.
 * v3 바탕이 들어오면 땅 영역을 바탕 무대에 맞춰 자른다(바탕 판 작업)
 */
export const GRIEF_SUN = {
  /** 연한 송화(소나무 꽃가루) 노랑 — 주황 쪽으로 가지 않는다(R−G < 40) */
  color: '#EBD27E',
  /** 가운데를 밝게 하는 흰 코어 없음(혼불 읽힘 금지, grief-design 7절 1) */
  core: false,
  /** 그늘 색 = 엷은 먹(회록 폐기 — 블라인드에서 초록 회색 그늘이 얼룩 4) */
  shadeColor: '#8E8A82',
  /** 나뭇잎 그늘 4덩이(아래 겹), 알파 0.08~0.11 */
  shade: [
    { x: 0.35, y: 0.14, rx: 0.55, ry: 0.2, alpha: 0.11 },
    { x: 0.95, y: 0.06, rx: 0.6, ry: 0.13, alpha: 0.11 },
    { x: 0.8, y: 0.25, rx: 0.42, ry: 0.1, alpha: 0.09 },
    { x: 1.25, y: 0.17, rx: 0.33, ry: 0.12, alpha: 0.08 },
  ],
  /** 볕 조각 13개: 발밑 세 조각 + 나머지 열(rx ≤ 0.12) */
  spots: [
    { x: -0.04, y: 0.05, rx: 0.07, ry: 0.035, alpha: 0.4 },
    { x: 0.1, y: 0, rx: 0.055, ry: 0.026, alpha: 0.38 },
    { x: 0.19, y: 0.08, rx: 0.06, ry: 0.031, alpha: 0.36 },
    { x: 0.688, y: 0.149, rx: 0.116, ry: 0.062, alpha: 0.49 },
    { x: 0.827, y: -0.031, rx: 0.082, ry: 0.039, alpha: 0.48 },
    { x: 1.33, y: 0.26, rx: 0.12, ry: 0.07, alpha: 0.48 },
    { x: 0.96, y: 0.005, rx: 0.084, ry: 0.041, alpha: 0.47 },
    { x: 0.318, y: 0.224, rx: 0.061, ry: 0.034, alpha: 0.46 },
    { x: 0.322, y: 0.123, rx: 0.054, ry: 0.028, alpha: 0.45 },
    { x: 1.188, y: -0.031, rx: 0.069, ry: 0.033, alpha: 0.44 },
    { x: 0.967, y: 0.089, rx: 0.09, ry: 0.046, alpha: 0.44 },
    { x: 0.6, y: 0.29, rx: 0.1, ry: 0.058, alpha: 0.43 },
    { x: 1.47, y: 0.14, rx: 0.075, ry: 0.04, alpha: 0.42 },
  ],
  /** 땅 영역(모든 타원이 끝까지 이 안) */
  ground: { x0: -0.25, x1: 1.6, y0: -0.08, y1: 0.36 },
} as const;

export type GriefWashId = 0 | 1 | 2;
/**
 * 애도 바탕 = 생성 바탕 1장 + 앱 담채 3변주(12-02 팀 결정). 바탕 한 장 위에서 볕을 다르게 얹어 같은 그림이 이어지지 않게 한다.
 * - tilt 볕 기울기: 조각 가운데를 깊이(y)에 따라 옆으로 민다 x += tilt × (y − TILT_PIVOT_Y) — 볕이 비스듬히 드는 결. 그늘은 그대로
 * - shade 그늘 자리: 'turn' = 그늘 덩이를 그늘 범위 가운데(SHADE_TURN)를 축으로 반 바퀴 돌린다 — 앞뒤·좌우가 바뀌어 덩이마다 평균 0.6 몸 폭
 *   옮겨 앉는다(PL-1 '눈에 띄게 다른 그늘 자리'). 범위가 그대로라 땅 영역을 벗어나지 않는다.
 *   v3 바탕이 들어오면 바탕 자르기 위치를 이 그늘 쪽으로 옮긴다(바탕 판 작업)
 * - songhwa 송화 농도: 볕 조각 알파 배율(≤ 1 — 알파 ≤ 0.5 유지)
 * 0 = 결정문 값 그대로. 고르기는 v3 `cardGriefOf`(카드 시드 + 앞 애도 카드 변주 제외). 64px 구분은 QA-3 확인 몫
 */
export const GRIEF_WASH = [
  { id: 0, tilt: 0, shade: 'base', songhwa: 1 },
  { id: 1, tilt: -0.6, shade: 'turn', songhwa: 0.88 },
  { id: 2, tilt: 0.6, shade: 'base', songhwa: 0.72 },
] as const satisfies readonly { id: GriefWashId; tilt: number; shade: 'base' | 'turn'; songhwa: number }[];
const TILT_PIVOT_Y = 0.14;
/** 그늘 범위(x −0.20~1.58 · y −0.07~0.35)의 가운데 — 반 바퀴 돌려도 같은 범위 */
const SHADE_TURN = { x: 0.69, y: 0.14 } as const;

/** spec의 볕(애도 날 꿈 카드만 — 평소·공유 카드는 빈 배열): 앞 4칸 = 먹 그늘, 나머지 = 볕 조각. x는 향한 쪽으로 뒤집는다 */
export function griefSunSpots(spec: CardMongSpec): { x: number; y: number; rx: number; ry: number; alpha: number; color: string }[] {
  if (!spec.sunFollows) return [];
  const f = spec.facing === 0 ? 1 : spec.facing;
  const w = GRIEF_WASH[spec.wash ?? 0];
  const r = (v: number) => Math.round(v * 1e6) / 1e6; // 결정문 숫자를 소수 오차 없이(기본 변주 = 원본 그대로)
  // 그늘 먼저(아래 겹), 그 위에 볕 조각
  return [
    ...GRIEF_SUN.shade.map((p) => {
      const turn = w.shade === 'turn';
      return { ...p, x: r((turn ? 2 * SHADE_TURN.x - p.x : p.x) * f) + 0, y: turn ? r(2 * SHADE_TURN.y - p.y) : p.y, color: GRIEF_SUN.shadeColor };
    }),
    ...GRIEF_SUN.spots.map((p) => ({ ...p, x: r((p.x + w.tilt * (p.y - TILT_PIVOT_Y)) * f) + 0, alpha: r(p.alpha * w.songhwa), color: GRIEF_SUN.color })),
  ];
}
