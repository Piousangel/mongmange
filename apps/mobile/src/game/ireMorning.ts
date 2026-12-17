// A16 V43: 이레 그림이 놓이는 자리 — 7번째 아침 카드 뒤 한 장(PM 추천안, 12-20 회의에서 렌더 보고 확정).
// 순수 함수만(시험 대상). 화면은 screens/IreMorning.tsx, 배선은 MorningScreen·GameApp.
import { v3, type sim } from '@mong/core';

/** 아침 화면의 단계: 꿈 카드 → (7번째 아침만) 이레 그림 */
export type MorningStage = 'card' | 'ire';

/**
 * 카드 아래 '낮으로'를 눌렀을 때 다음 화면. 7번째 아침(seven-day)만 카드 뒤에 이레 그림 한 장이 끼고, 그 장의 '낮으로'가 낮으로 보낸다.
 * hasIre = 그림을 만들 수 있는가(v3 세이브). 없으면 7번째여도 바로 낮 — 길이 막히지 않는다.
 */
export function morningNext(kind: sim.LineKind, stage: MorningStage, hasIre: boolean): 'ire' | 'day' {
  return stage === 'card' && kind === 'seven-day' && hasIre ? 'ire' : 'day';
}

/** 이 아침에 그릴 이레(1부터): 깬 밤 수(v3.life.slept) 기준. 7밤 = 1, 8밤 = 2. 0·이상한 값은 1 */
export function ireMorningWeek(slept: number): number {
  return Number.isFinite(slept) ? Math.max(1, Math.ceil(slept / v3.IRE_NIGHTS)) : 1;
}

export interface IreScreenPlan {
  lineKey: 'ire.morning.line';
  sendKey: 'ire.morning.send';
  sendA11yKey: 'ire.morning.send.a11y';
  sketchA11yKey: 'ire.morning.sketch.a11y';
  /** 애도 날이어도 반짝임·권유 0(12-02 결정 5) */
  sparkle: false;
}

/**
 * 이레 화면의 문구·꾸밈. 애도 날(mourn)도 **같은 자리·같은 모양**이라 입력으로 달라지지 않는다 —
 * 그림 속 애도 빛은 IreSketch가 이미 그린다(여기서 더하지 않는다).
 */
export function ireScreenPlan(_opts: { mourn: boolean }): IreScreenPlan {
  return { lineKey: 'ire.morning.line', sendKey: 'ire.morning.send', sendA11yKey: 'ire.morning.send.a11y', sketchA11yKey: 'ire.morning.sketch.a11y', sparkle: false };
}
