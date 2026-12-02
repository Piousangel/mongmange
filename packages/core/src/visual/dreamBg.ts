// v3 꿈 카드 바탕(12-02 팀 결정 2차·3차, docs/design/v3-card-art/README.md 2-3·6-3·6-9). 순수 TS — 값·배치·고르기 규칙만.
// 바탕 = 생성 후 손질한 먹 한 장(검정 + 알파, 앱이 먹·종이 색을 입힘) + 앞 풀 층 + 땅 선 JSON. 앱 에셋 `apps/mobile/assets/cardbg/`.
// - 꿈 바탕 1.0 = 들(field)·물가(shore)·언덕 길(path)·마당 흙(yard, 12-03 반입 — 갈대 띠 + 먼 산 + 평평한 흙). 좌우 반전으로 8가지로 보인다.
// - 애도 바탕 = 4-grief 손질본(4차 결정, bg/out-v5 `grief.webp`): 972×1125 컬러(색 구워짐, 알파 없음), 가운데 900 창이 기본.
//   색이 구워졌으므로 애도 날에는 앱 송화 칠·빛 마스크·볕 점을 **모두 끈다**(애도 예외 안에서만 — 꿈 바탕은 먹만).
//   앱 볕 점(1차 안2 최종·2차 v2b)과 3차 빛 마스크 임시판은 접었다.
// 좌표: 카드 폭 W = 1, 높이 H(4:5 = 1.25) 비율. 땅 선·무대 y는 카드 높이 비율.

import { PALETTE } from './bodySpec';

/** 꿈 바탕 1.0 */
export const DREAM_BG_IDS = ['field', 'shore', 'path', 'yard'] as const;
export type DreamBgId = (typeof DREAM_BG_IDS)[number];
export type CardBgId = DreamBgId | 'grief';

type Band = readonly [number, number];
interface BgGround {
  /** 땅 선 9점 [x, y](x 0 … 1, y = 카드 높이 비율) */
  groundLine: readonly (readonly [number, number])[];
  /** 무대(비움) */
  stage: { x: Band; y: Band };
  /** 쪽 담채 자리(꿈 바탕만 — y 띠). 애도 = null(색 구워짐) */
  tint: { y: Band } | null;
}

/** 땅 선 JSON(`assets/cardbg/<id>.ground.json`)의 값 — 시험이 파일과 같은지 본다 */
export const CARD_BG: Readonly<Record<CardBgId, BgGround>> = {
  field: {
    groundLine: [[0, 0.6524], [0.125, 0.6649], [0.25, 0.6587], [0.375, 0.6551], [0.5, 0.6444], [0.625, 0.64], [0.75, 0.6418], [0.875, 0.6498], [1, 0.6542]],
    stage: { x: [0.15, 0.85], y: [0.68, 0.94] },
    tint: { y: [0.3, 0.5] },
  },
  shore: {
    groundLine: [[0, 0.6764], [0.125, 0.6684], [0.25, 0.6489], [0.375, 0.6516], [0.5, 0.6471], [0.625, 0.6631], [0.75, 0.6596], [0.875, 0.6533], [1, 0.6516]],
    stage: { x: [0.15, 0.85], y: [0.68, 0.94] },
    tint: { y: [0.44, 0.64] },
  },
  path: {
    groundLine: [[0, 0.664], [0.125, 0.6507], [0.25, 0.6347], [0.375, 0.6222], [0.5, 0.6213], [0.625, 0.6231], [0.75, 0.6347], [0.875, 0.6418], [1, 0.6498]],
    stage: { x: [0.15, 0.72], y: [0.68, 0.94] },
    tint: { y: [0, 0.2] },
  },
  // 마당 흙: 땅 선 9점 중 x=0 한 점만 0.5698(왼쪽 끝 갈대 발치 — 공통 범위 0.62~0.68 밖, 12-02 손질 결정 '한 점 예외'). 몸 자리 x 0.36~0.40(반전 0.60~0.64)는 이 점의
  // 보간 구간(0~0.125) 밖이라 접지 규칙에 영향이 없다. 무대 x는 가장자리까지(-0.02~1.02) 비어 있다
  yard: {
    groundLine: [[0, 0.5698], [0.125, 0.6373], [0.25, 0.6284], [0.375, 0.6436], [0.5, 0.6604], [0.625, 0.6622], [0.75, 0.672], [0.875, 0.6693], [1, 0.6693]],
    stage: { x: [-0.02, 1.02], y: [0.68, 1] },
    tint: { y: [0.3, 0.5] },
  },
  // 땅 선 = 가운데 900 창 기준. 왼쪽 0~0.25가 0.69~0.71로 공통 범위(0.62~0.68)를 조금 넘는다(비탈 들 구도로 블라인드 통과 — 4차)
  grief: {
    groundLine: [[0, 0.7067], [0.125, 0.7058], [0.25, 0.6933], [0.375, 0.6089], [0.5, 0.6311], [0.625, 0.632], [0.75, 0.6222], [0.875, 0.6116], [1, 0.5973]],
    stage: { x: [0.15, 0.85], y: [0.68, 0.94] },
    tint: null,
  },
};

/** 애도 바탕 에셋 규격(grief.ground.json `size`·`window`): 972 폭에서 가운데 900 창(x0 36)이 기본, ±36 px가 자르기 변주 */
export const GRIEF_BG_ASSET = { size: [972, 1125] as const, window: { w: 900, x0: 36, shift: 36 } } as const;

/** 땅 선 y(카드 높이 비율). x = 카드 위 가로 자리, flip = 바탕 좌우 반전, cropDx = 바탕 가로 이동(W 비율, + = 오른쪽) */
export function groundYAt(id: CardBgId, x: number, flip = false, cropDx = 0): number {
  let u = x - cropDx;
  if (flip) u = 1 - u;
  const g = CARD_BG[id].groundLine;
  const t = Math.min(1, Math.max(0, u));
  for (let i = 1; i < g.length; i++) {
    const [x1, y1] = g[i]!;
    const [x0, y0] = g[i - 1]!;
    if (t <= x1) return y0 + ((y1 - y0) * (t - x0)) / (x1 - x0);
  }
  return g[g.length - 1]![1];
}

/**
 * 몽망이 접지 규칙(README 2-3 1): 몸 바닥 y는 땅 선 + 0.15 H 아래, 0.92 H 위. 꿈 = 가로 0.36~0.40 · 바닥 0.83~0.86,
 * 애도 = 가로 0.24 · 바닥 0.86(3차: 몸 자리 고정, 크기 16%)
 */
export const CARD_BODY = {
  dream: { x: [0.36, 0.4] as Band, bottom: [0.83, 0.86] as Band },
  grief: { x: 0.24, bottom: 0.86 },
  groundGap: 0.15,
  maxBottom: 0.92,
} as const;

/** 쪽 담채 띠(곱하기, 꿈 바탕만): 띠 안 0 → 가운데(at) peak → 0. 합성기 `tint=jjok` 값 */
export const JJOK_TINT = { color: '#96AACD', peak: 0.42, at: 0.55 } as const;

export type GriefWashId = 0 | 1 | 2;
/**
 * 애도 바탕 3변주(4차 결정): 자르기 ±0.04 W(900 창을 ±36 px), 좌우 반전, 전체 명도 미세차(±2%). 세 변주 모두 잎 덩이가 들어온다.
 * cropDx = 바탕이 카드 위에서 옮겨 앉은 양(W 비율, + = 오른쪽 — 창을 왼쪽으로 민 것). 몸 자리는 변주와 무관하게 가로 0.24.
 * 고르기 = v3 `cardScenes`(잇따른 애도 날 같은 변주 금지)
 */
export const GRIEF_WASH = [
  { id: 0, cropDx: 0, flip: false, value: 1 },
  { id: 1, cropDx: 0.04, flip: false, value: 1.02 },
  { id: 2, cropDx: -0.04, flip: true, value: 0.98 },
] as const satisfies readonly { id: GriefWashId; cropDx: number; flip: boolean; value: number }[];

/** 그날 카드 바탕 차림(앱이 그대로 그린다). 세이브에 없다 — 저장된 카드·말결로 다시 센다 */
export interface CardBgSpec {
  id: CardBgId;
  flip: boolean;
  /** 바탕·앞 풀 가로 이동(W 비율) */
  cropDx: number;
  /** 쪽 담채 띠(꿈 바탕). 애도 = null — 색이 구워진 바탕이라 앱 칠을 모두 끈다 */
  tint: { y: Band } | null;
  /** 바탕 전체 명도 배율(애도 변주 ±2%, 꿈 = 1) */
  value: number;
  /** 몸 중심 가로·몸 바닥 세로(카드 비율 — y는 카드 높이 비율) */
  body: { x: number; bottom: number };
}

const u01 = (h: number) => (h >>> 0) / 4294967296;

/** 꿈 바탕 차림. h = 카드 시드 해시(가로·바닥·반전에 나눠 쓴다) */
export function dreamBgSpec(id: DreamBgId, h: number): CardBgSpec {
  const flip = ((h >>> 3) & 1) === 1;
  const [x0, x1] = CARD_BODY.dream.x;
  const x = x0 + (x1 - x0) * u01(Math.imul(h, 0x9e3779b1));
  const [b0, b1] = CARD_BODY.dream.bottom;
  const want = b0 + (b1 - b0) * u01(Math.imul(h ^ 0x5bd1e995, 0x85ebca6b));
  const bottom = Math.min(CARD_BODY.maxBottom, Math.max(want, groundYAt(id, x, flip) + CARD_BODY.groundGap));
  return Object.freeze({ id, flip, cropDx: 0, tint: CARD_BG[id].tint, value: 1, body: { x, bottom } });
}

/** 애도 바탕 차림(변주) */
export function griefBgSpec(wash: GriefWashId): CardBgSpec {
  return GRIEF_SPECS[wash];
}
const GRIEF_SPECS = GRIEF_WASH.map((w) =>
  Object.freeze({
    id: 'grief' as const,
    flip: w.flip,
    cropDx: w.cropDx,
    tint: null,
    value: w.value,
    body: { x: CARD_BODY.grief.x, bottom: CARD_BODY.grief.bottom },
  }),
) as readonly CardBgSpec[] as readonly [CardBgSpec, CardBgSpec, CardBgSpec];

/**
 * 몸 먹 질감 — 가장자리 농담(3차 결정, 네 장 공통). 합성기 v4.1 몸 칠 값(단위 = 몸 폭의 1/100):
 * 바깥 물듦(흐린 몸 한 겹) · 안쪽 젖은 테(몸 안 가장자리 띠가 더 짙다, 애도 무광은 엷게) · 아래 고인 먹(아래 35%가 살짝 짙음).
 * 발치 그림자(README 2-3 2): 몸 바닥 아래 0.02 W에 폭 1.15 W · 높이 0.14 W 납작 타원, 최고 알파 0.18, 담묵 갈색 곱하기
 */
export const BODY_INK_EDGE = {
  bleed: { blur: 0.9, alpha: 0.35 },
  rim: { color: '#060504', width: 4.5, blur: 1.6, alpha: 0.5, alphaMatte: 0.32 },
  pool: { from: 0.65, alpha: 0.12 },
  shadow: { dy: 0.02, w: 1.15, h: 0.14, alpha: 0.18, color: '#3A3026' },
} as const;

/**
 * v3 바탕 카드의 7점 줄(한지 밖 아래 남색 여백 가운데, PM 결정 — grief-sun-final 리뷰 M2). 12-02 PM 렌더 확인: 밤 판 보조 글 색·옛 지름(0.0055 W)으로는
 * 남색 여백에서 너무 작고 엷다 → 한지색(낮 바탕 #EFE8DA) 알파 0.55~0.7, 지름 +24%(오늘 = 1.25배 그대로, 여백 0.045 W 안), 앞날 고리 굵기 2배.
 * 대비: 여백(#0C101D~#141A2C) 위 알파 0.55에서도 5:1 이상(WCAG 비텍스트 3:1 — 앱 시험이 실제 렌더 화소로 잰다). 폭 단위
 */
export const CARD_MARGIN_DOTS = {
  color: PALETTE.day.bg,
  alpha: { past: 0.6, now: 0.7, future: 0.55 },
  r: 0.0068,
  ringW: 0.0024,
} as const;
