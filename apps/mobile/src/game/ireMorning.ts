// A16 V43: 이레 그림이 놓이는 자리 — 7번째 아침 카드 뒤 한 장(PM 추천안, 12-20 회의에서 렌더 보고 확정).
// 순수 함수만(시험 대상). 화면은 screens/IreMorning.tsx, 배선은 MorningScreen·GameApp.
import type { sim } from '@mong/core';

/** 아침 화면의 단계: 꿈 카드 → (7번째 아침만) 이레 그림 */
export type MorningStage = 'card' | 'ire';

/**
 * 카드 아래 '낮으로'를 눌렀을 때 다음 화면. 7번째 아침(seven-day)만 카드 뒤에 이레 그림 한 장이 끼고, 그 장의 '낮으로'가 낮으로 보낸다.
 * hasIre = 그림을 만들 수 있는가(v3 세이브). 없으면 7번째여도 바로 낮 — 길이 막히지 않는다.
 */
export function morningNext(kind: sim.LineKind, stage: MorningStage, hasIre: boolean): 'ire' | 'day' {
  return stage === 'card' && kind === 'seven-day' && hasIre ? 'ire' : 'day';
}

/**
 * 7번째 아침(seven-day)에 그릴 이레. core의 'seven-day' 줄은 **첫 이레에 한 번만** 나온다(sim `ire7LineShown`, 건넨 말 7개) — 그래서 항상 1번째 이레다.
 * 잔 밤 수(`v3.life.slept`)로 세지 않는다: 연적으로 재운 밤도 밤으로 세어 건넨 말 수보다 앞설 수 있어(말 7개가 9번째 밤이면 '2번째 이레'로 틀어짐, PM 리뷰).
 * 첫 이레(7번째 밤)에 아직 닿지 않았으면(스냅숏 없음) null → 그림 없이 바로 낮. 2~4번째 이레 아침은 이 줄이 없어 그림이 없다(12-20 안건).
 */
export function seventhMorningIre(life: { snapshots: readonly (unknown | null)[] }): 1 | null {
  return life.snapshots[0] != null ? 1 : null;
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
