// 낮 서실 3기둥 + 뭉실단 4친구 방문 가드(순수 함수 · packages/core 무변경 · R11/K3 100% 보호).
// - 밤 시간대(21:00~05:59 KST) 또는 수면 단계(asleep)에서는 4친구 방문 · 선물 · 낮 산책 편지 · 서포터 배너를 완전 분리한다.
// - K3 위기 · 애도 당일 및 직후 72시간(fail-closed)에는 방문 친구 · 축하 · 선물 · 서포터를 차단하고 고요한 30초 숨고르기만 유지한다.
// - R11 무추적: 수면 시각/시간/스트릭/건강지표/원문 필드가 0건임을 강제 검증한다.
import { isQuietNightWindowKst } from '../content/daytimeContent';
import { isR11CleanRecord, isWithinK3MournCooldown } from '../monetization/paywallGuard';

export interface DayStudioGuardInput {
  readonly nowMs: number;
  readonly phase: 'awake' | 'asleep';
  readonly isCrisis: boolean;
  readonly isMourn: boolean;
  readonly lastCrisisOrMournAtMs?: number | null;
  /** 사용자 설정(기본 true: unify-mungsil-world 정식 ON) */
  readonly visitorsEnabled: boolean;
  /** 첫 60초 온보딩 중 여부 */
  readonly isOnboarding?: boolean;
  /** 사용자 현지 시간대 오프셋(분). 생략 시 KST(540) · 비정상 값은 fail-closed(밤) */
  readonly tzOffsetMin?: number;
}

export interface DayStudioGuardDecision {
  /** 밤 21:00~05:59 또는 수면 단계 */
  readonly nightIsolated: boolean;
  /** K3 위기 또는 애도 72시간 쿨다운(fail-closed) */
  readonly crisisOrMournQuiet: boolean;
  /** 낮 서실 홈의 뭉실단 4친구 방문 표시 허용 여부 */
  readonly showMungsilVisitors: boolean;
  /** 낮 선물 교환·축하 연출 허용 여부 */
  readonly showDayGifts: boolean;
  /** 낮 산책 편지 표시 허용 여부 */
  readonly showWalkLetters: boolean;
  /** 30초 먹물 원 숨고르기 허용 여부(고요 모드에서도 안전하게 허용) */
  readonly allowBreathCare: boolean;
  /** 서포터 배너 노출 허용 여부(K3/애도/밤/온보딩에서 항상 false) */
  readonly allowSupporterEntry: boolean;
}

export function evaluateDayStudioGuard(input: DayStudioGuardInput): DayStudioGuardDecision {
  const safeNow = Number.isFinite(input.nowMs) && input.nowMs >= 0;
  const nightWindow = safeNow ? isQuietNightWindowKst(input.nowMs, input.tzOffsetMin) : true;
  const nightIsolated = input.phase === 'asleep' || nightWindow;

  const crisisOrMournQuiet = isWithinK3MournCooldown({
    isCrisis: input.isCrisis,
    isMourn: input.isMourn,
    lastCrisisOrMournAtMs: input.lastCrisisOrMournAtMs,
    nowMs: input.nowMs,
  });

  const onboarding = input.isOnboarding === true;
  const allowDayFeatures = !nightIsolated && !crisisOrMournQuiet && !onboarding;

  return {
    nightIsolated,
    crisisOrMournQuiet,
    showMungsilVisitors: allowDayFeatures && input.visitorsEnabled,
    showDayGifts: allowDayFeatures,
    showWalkLetters: allowDayFeatures,
    allowBreathCare: !onboarding && input.phase === 'awake',
    allowSupporterEntry: allowDayFeatures,
  };
}

/** R11 무추적 불변식 재확인(DayStudioState 저장 전후 검사) */
export function isDayStudioStateR11Clean(state: unknown): boolean {
  return isR11CleanRecord(state);
}
