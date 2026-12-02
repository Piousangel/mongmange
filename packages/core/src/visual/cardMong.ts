// 카드 속 몽망이 크기·자리·먹(12-02 팀 결정 두 건: 피드 목표 '수정된 (다)', 애도 날 꿈 카드 15%·비킴·한 단계 엷은 먹).
// 순수 TS. 크기 = 카드 대비 몽망이 비율(d-volume 합성과 같은 기준), x = 화면 가로 비율(0 왼쪽 … 1 오른쪽, 몸 중심).
// [잠정] v3 꿈·공유 카드 렌더(F1 담묵 담채)에 아직 연결하지 않았다 — 애도 판정·카드 렌더가 생기면 이 값만 읽는다.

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
