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
}

/**
 * 카드 종류 + 그날 애도 여부 → 몽망이 값.
 * G4: 공유 카드는 애도 여부를 받지 않는다(애도 분기가 남에게 가는 그림으로 새지 않게) — 같은 값을 돌려준다.
 * 판정이 카드 생성 뒤 바뀌어도 다시 그리지 않는다(다음 날부터) — 호출하는 쪽이 카드 만들 때 한 번만 부른다
 */
export function cardMongSpec(kind: CardMongKind, day: { grief: boolean }): CardMongSpec {
  if (kind === 'dream' && day.grief) {
    const g = CARD_MONG.grief;
    // 왼쪽 자리로 비키고 안쪽(오른쪽) 볕을 향한다
    return { size: g.size, x: g.x, facing: 1, ink: g.ink, diffuse: 0, sunFollows: true };
  }
  return { size: CARD_MONG[kind].size, x: null, facing: 0, ink: null, diffuse: 1, sunFollows: false };
}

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
 * 애도 날 볕 한 자리(grief-design G2 '땅에 고인 햇살' + d-volume v3 '발밑 볕 한 조각'). 송화빛 엷은 둥근 번짐 — 흰 코어·광원·빛줄기 0.
 * 좌표 = 몸 W 단위, 원점 = 몸 바닥 가운데(y 아래), x는 몽망이가 향한 쪽(+). 색·알파 는 [추정 — 아트 확인 전, 12-27 사람 시험 대상]
 */
export const GRIEF_SUN = {
  /** 송화(소나무 꽃가루) 빛 — 쪽빛·무채 금지(c4-final 고칠 셋 2) */
  color: '#E6C66E',
  /** 가운데를 밝게 하는 흰 코어 없음(혼불 읽힘 금지, grief-design 7절 1) — 가운데 알파  → 가장자리 0의 한 색 번짐 */
  core: false,
  spots: [
    /** 발밑 한 조각 */
    { x: 0.15, y: 0.02, rx: 0.55, ry: 0.11, alpha: 0.38 },
    /** 곁(향한 쪽) 고인 볕 */
    { x: 1.0, y: 0.04, rx: 0.72, ry: 0.17, alpha: 0.45 },
    /** 흩어진 볕 조각 둘 */
    { x: 1.75, y: 0.07, rx: 0.24, ry: 0.07, alpha: 0.4 },
    { x: 1.4, y: -0.03, rx: 0.18, ry: 0.05, alpha: 0.36 },
  ],
} as const;

/** spec의 볕 조각(애도 날 꿈 카드만 — 평소·공유 카드는 빈 배열). x는 향한 쪽으로 뒤집는다 */
export function griefSunSpots(spec: CardMongSpec): { x: number; y: number; rx: number; ry: number; alpha: number }[] {
  if (!spec.sunFollows) return [];
  const f = spec.facing === 0 ? 1 : spec.facing;
  return GRIEF_SUN.spots.map((p) => ({ ...p, x: p.x * f }));
}
