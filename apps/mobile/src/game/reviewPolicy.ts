// 아침 권함 규칙(V50 I-085 축소판 + V49 I-088): 한 아침에 권함(이레 공유·평점·알림 권한)은 하나만, 큐 순서는 공유 > 평점 > 알림 권한.
// 평점 요청은 **이레 공유 권함의 다음 아침 이후** 딱 한 번(D-18 ⑤ 개정). 애도 날은 모두 미룬다(우선) · 잠든 동안(재운 뒤 ~ 깸)은 0.
// 거절·실패·창이 안 떠도 다시 묻지 않는다 — 묻기 전에 reviewAsked를 먼저 기록한다. 순수 함수(테스트 대상).
import type { sim } from '@mong/core';

/** 카드가 놓인 뒤(물 빠짐 1600 + 카드 800) 한 숨 쉬고 묻는다 — 카드를 먼저 보게 */
export const REVIEW_DELAY_MS = 1600 + 800 + 1800;
/** 아침 시퀀스(카드 현상 → 권함 하나)의 상한. 이보다 늦게 권함이 뜨지 않는다(시험) */
export const MORNING_ASK_MAX_MS = 5000;

export type MorningAsk = 'share' | 'review' | 'notif';

export interface MorningAskInput {
  kind: sim.LineKind;
  /** 애도 날(그날 꿈 카드 차림이 애도 — homeMournOf와 같은 소스) */
  mourn: boolean;
  /** 재운 뒤 ~ 깸 사이 */
  asleep: boolean;
  /** 이레 아침의 공유 권함을 이미 보였는가(meta.sevenShown) */
  sevenShown: boolean;
  reviewAsked: boolean;
  reviewOn: boolean;
  /** 알림 권한 사전 문구를 아직 안 물었고 알림이 켜져 있으며 OS 권한이 미정 */
  notifPending: boolean;
  /** I-265 돌아온 날(72h 이상 비운 뒤 첫 열림) — 권함 0, 기록도 0(다음 평소 아침에 그대로 이어진다) */
  lightReturn?: boolean;
}

/** 오늘 아침에 띄울 권함 하나(없으면 null). 애도·잠든 동안·돌아온 날은 항상 null */
export function morningAskOf(i: MorningAskInput): MorningAsk | null {
  if (i.mourn || i.asleep || i.lightReturn) return null;
  if (i.kind === 'seven-day' && !i.sevenShown) return 'share';
  if (i.sevenShown && i.reviewOn && !i.reviewAsked) return 'review';
  if (i.notifPending) return 'notif';
  return null;
}

export interface FirstDayNotifInput {
  /** 꿈 카드 장수 */
  cards: number;
  asleep: boolean;
  /** 알림 켜짐 · 사전 문구 안 물음 */
  notifPending: boolean;
  kind: 'intro' | 'morning' | 'night' | 'stroke' | 'day';
  /** 이름 묻기 창·부르기 힌트 등 다른 안내가 떠 있거나 곧 뜸 */
  busy: boolean;
}

/**
 * 첫날(아직 꿈 카드 0장) 낮 홈의 알림 사전 문구: 잠들기 **전**이라 V49 위반이 아니고, 동의하면 첫 재우기에 바로 예약돼 첫 아침 깨움 알림이 선다.
 * 카드가 한 장이라도 있으면 아침 큐(morningAskOf)가 맡는다. 다른 안내와 겹치면 뒤로 미룬다
 */
export function firstDayNotifOf(i: FirstDayNotifInput): boolean {
  return i.cards === 0 && !i.asleep && i.kind === 'day' && i.notifPending && !i.busy;
}

export interface ReviewDeps {
  getAsked: () => boolean;
  /** 영구 기록(메타). 요청보다 **먼저** 부른다 */
  markAsked: () => void;
  featureOn: () => boolean;
  /** 앱이 지금 앞에 있는가 */
  isActive: () => boolean;
  /** 재운 뒤 ~ 깸 사이인가 — 이 동안은 요청 0 */
  isAsleep: () => boolean;
  getSevenShown: () => boolean;
  /** 영구 기록(메타) */
  markSevenShown: () => void;
  request: () => Promise<unknown>;
  setTimer: (fn: () => void, ms: number) => unknown;
}

/**
 * 1회 보장(리뷰 L-6·L-7): 이레 **다음** 아침 카드 현상 → 먼저 reviewAsked 기록 → 4.2초 뒤 요청.
 * 그 사이 앱이 뒤로 가거나 재워지면 요청을 미뤄 두었다가 앞에 오고 깨어 있을 때 한 번 부른다(앱이 꺼지면 0회 — 다시 묻지 않음 원칙이 우선).
 * 요청이 실패·거절돼도 다시 부르지 않는다.
 */
export function createReviewAsker(d: ReviewDeps) {
  /** idle → waiting(타이머) → deferred(뒤·잠 중이라 미룸) → done */
  let phase: 'idle' | 'waiting' | 'deferred' | 'done' = 'idle';
  const fire = () => {
    if (phase === 'done') return;
    if (!d.isActive() || d.isAsleep()) {
      phase = 'deferred';
      return;
    }
    phase = 'done';
    void d.request().catch(() => undefined);
  };
  return {
    /** 아침 카드가 현상됐을 때. 이번 아침의 권함 하나를 돌려준다(평점이면 여기서 타이머까지 건다. 공유·알림은 호출한 쪽이 그린다) */
    onCardDeveloped(line: sim.MorningLine, ctx: { mourn: boolean; notifPending?: boolean; lightReturn?: boolean }): MorningAsk | null {
      // I-265: 돌아온 날은 권함도 기록도 0 — '공유 권함을 보였다'를 남기지 않아 다음 이레 권함이 그대로 산다
      if (ctx.lightReturn) return null;
      const sevenShown = d.getSevenShown();
      // 이레 카드는 애도 날이어도 앱 안 공유 줄은 그려진다 — '이레 공유 권함이 있었다'는 사실만 남겨 평점이 그 다음 아침 이후로 가게 한다
      if (line.kind === 'seven-day' && !sevenShown) d.markSevenShown();
      if (phase !== 'idle') return null;
      const ask = morningAskOf({
        kind: line.kind,
        mourn: ctx.mourn,
        asleep: d.isAsleep(),
        sevenShown,
        reviewAsked: d.getAsked(),
        reviewOn: d.featureOn(),
        notifPending: ctx.notifPending === true,
      });
      if (ask === 'review') {
        d.markAsked();
        phase = 'waiting';
        d.setTimer(fire, REVIEW_DELAY_MS);
      }
      return ask;
    },
    /** 앱이 다시 앞에 왔을 때·깼을 때 */
    onActive() {
      if (phase === 'deferred') fire();
    },
  };
}
