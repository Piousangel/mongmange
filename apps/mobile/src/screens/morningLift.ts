// 아침 건져 올리기 — 손을 놓았을 때(기획실 11회차 급행 질문 2). 문턱 전에 놓으면 한 프레임에 튀지 않고 스프링으로 돌아간다.

/** 이만큼(px) 위로 끌면 건져 올린다 */
export const LIFT_PX = 120;
/** 되돌아가는 스프링(감쇠비 약 0.94 — 넘쳐서 물 밑으로 내려가지 않게, 약 0.35초) */
export const SHEET_RETURN = { damping: 26, stiffness: 190, mass: 1 } as const;

/** 놓은 자리(dy ≤ 0, px) → 건져 올림 / 스프링 복귀 / 바로 제자리(모션 줄이기·이미 제자리) */
export function sheetRelease(dy: number, rm: boolean): 'lift' | 'spring' | 'snap' {
  'worklet';
  if (dy < -LIFT_PX) return 'lift';
  return rm || dy === 0 ? 'snap' : 'spring';
}

/** 끄는 동안 한지 자리: 잡은 순간의 자리(base — 스프링 중이면 그 중간 자리) + 이동, 아래로는 0까지만(리뷰 L3 — 다시 잡을 때 튐 0) */
export function sheetDrag(base: number, ty: number): number {
  'worklet';
  return Math.min(0, base + ty);
}

/** 현상 뒤 카드 아래 몽망이가 앉는 최소 띠 높이(pt) */
export const MORNING_MONG_BAND = 64;

/**
 * 현상 뒤 카드·글 덩이(ScrollView)·몽망이 띠 배치.
 * 320×568·200% 큰 글씨에서도 글 덩이 상한(maxTextH)이 몽망이 띠(MORNING_MONG_BAND)와 '낮으로'(linkTop)를 침범하지 않고,
 * 몽망이 배치용 textBottom도 실제 표시 상자 높이(Math.min(textH, maxTextH))를 쓴다.
 */
export function morningCardLayout({
  width,
  height,
  insetTop,
  insetBottom,
  textH,
}: {
  width: number;
  height: number;
  insetTop: number;
  insetBottom: number;
  textH: number;
}) {
  const cardTop = insetTop + 20;
  const linkTop = height - insetBottom - 18 - 44;
  const cardW = Math.max(140, Math.min(width - 40, 360, (linkTop - cardTop - 14 - textH - MORNING_MONG_BAND) / 1.25));
  const cardH = cardW * 1.25;
  const cardTextTop = cardTop + cardH + 14;
  const maxTextH = Math.max(80, linkTop - cardTextTop - MORNING_MONG_BAND - 8);
  const textBottom = cardTextTop + Math.min(textH, maxTextH);
  const free = linkTop - textBottom;
  return { cardTop, linkTop, cardW, cardH, cardTextTop, maxTextH, textBottom, free };
}
