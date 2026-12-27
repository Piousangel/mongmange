// 윤리적 수익화 가드 순수 모듈(RN/Expo 의존 0, 세이브 스키마 무변경, R11 무추적 불변식).
// 4대 하드 차단 규칙을 우회 불가능하게 강제한다:
//   1) 기능 플래그 OFF(supporterStore !== true) -> disabled_by_flag
//   2) K3 위기·애도 당일 + 직후 72시간 쿨다운(비정상 타임스탬프 fail-closed 포함) -> blocked_k3_mourn_cooldown_72h
//   3) 첫 60초 온보딩 보호(sessionAgeMs < 60_000 또는 온보딩 화면) -> blocked_first_60s
//   4) 취침 직전·수면 중 보호(bedtime/sleeping/night_ritual 등) -> blocked_sleep_ritual
// R11 불변식: 입력·출력 타입과 계측 페이로드에 수면 시각·수면 시간·연속 스트릭·건강지표 필드가 0개다.
import { isQuietNightWindowKst } from '../content/daytimeContent';

export const FIRST_60S_MS = 60_000;
export const K3_MOURN_COOLDOWN_MS = 72 * 60 * 60 * 1000;
export const SUPPORTER_DAY_TRIGGER_MIN = 7;
export const SUPPORTER_POSTCARDS_TRIGGER_MIN = 3;
export const SUPPORTER_MIN_TOUCH_HEIGHT = 48;

/** 시트 실제 표시 가능 여부 순수 판정(테스트 및 런타임 이중 방어) */
export function shouldRenderSupporterSheet(input: {
  enabled: boolean;
  visible: boolean;
  guardDecision?: PaywallGuardDecision;
}): boolean {
  if (!input.enabled) return false;
  if (input.guardDecision && !input.guardDecision.allowed) return false;
  return input.visible;
}

export const ONBOARDING_SCREENS = ['IntroScreen', 'NameSheet', 'onboarding', 'intro', 'naming'] as const;
export type OnboardingScreen = (typeof ONBOARDING_SCREENS)[number];

export type SupporterScreen =
  | OnboardingScreen
  | 'GameHome'
  | 'MorningScreen'
  | 'NoteSheet'
  | 'ArchiveScreen'
  | 'SettingsScreen'
  | (string & {});

export const SLEEP_RITUAL_PHASES = [
  'bedtime',
  'sleeping',
  'night_ritual',
  'put_to_sleep',
  'sleep_release',
] as const;
export type SleepRitualPhase = (typeof SLEEP_RITUAL_PHASES)[number];

export type SupporterPhase =
  | SleepRitualPhase
  | 'day'
  | 'morning'
  | 'afternoon'
  | 'evening'
  | 'idle'
  | (string & {});

export type SupporterPromptSource = 'milestone' | 'postcard_share' | 'scroll_28' | 'user_settings';

export type SupporterBlockReason =
  | 'disabled_by_flag'
  | 'blocked_first_60s'
  | 'blocked_sleep_ritual'
  | 'blocked_k3_mourn_cooldown_72h'
  | 'blocked_dismissed_recently'
  | 'blocked_milestone_not_reached';

export type SupporterAllowReason =
  | 'allowed_user_settings'
  | 'allowed_scroll_28'
  | 'allowed_postcards_3'
  | 'allowed_day_7';

export type PaywallGuardReason = SupporterBlockReason | SupporterAllowReason;

/**
 * 순수 가드 입력(R11 무추적 준수: 수면 시각·수면 시간·연속 스트릭·건강지표 필드 0건).
 */
export interface PaywallGuardInput {
  /** supporterStore 기능 플래그(기본 false) */
  readonly supporterStore: boolean;
  /** 현재 세션 경과 시간(ms). 60,000ms 미만·음수·NaN은 온보딩 보호 차단 */
  readonly sessionAgeMs: number;
  /** 현재 화면 식별자 */
  readonly screen: SupporterScreen;
  /** 현재 하루 흐름 단계 */
  readonly phase: SupporterPhase;
  /** K3 위기 상태 여부 */
  readonly isCrisis: boolean;
  /** 애도(mourn) 상태 여부 */
  readonly isMourn: boolean;
  /** 마지막 K3 위기 또는 애도 발생 시각(epoch ms). null/undefined면 이력 없음 */
  readonly lastCrisisOrMournAtMs?: number | null;
  /** 현재 시각(epoch ms, 호출부 주입으로 결정성 유지) */
  readonly nowMs: number;
  /** 사용자 현지 시간대 오프셋(분). 생략 시 KST(540) · 비정상 값은 fail-closed(밤 차단) */
  readonly tzOffsetMin?: number;
  /** 누적 밤/일차(연속 스트릭 아님, 0 이상) */
  readonly dayIndex: number;
  /** 누적 한지 엽서 공유/저장 횟수(0 이상) */
  readonly postcardsShared: number;
  /** 28밤 두루마리 완주 여부 */
  readonly scroll28Completed: boolean;
  /** 진입 경로(설정/서실 직접 열기 = 'user_settings') */
  readonly source?: SupporterPromptSource;
  /** 최근 닫기 쿨다운(하루/세션 반복 강요 방지) */
  readonly dismissedRecently?: boolean;
}

export interface PaywallGuardDecision {
  readonly allowed: boolean;
  readonly reason: PaywallGuardReason;
}

const ONBOARDING_SET = new Set<string>(ONBOARDING_SCREENS.map((s) => s.toLowerCase()));
const SLEEP_PHASE_SET = new Set<string>(SLEEP_RITUAL_PHASES.map((s) => s.toLowerCase()));

/** R11 금지 키 패턴(수면 시각·수면 시간·연속 스트릭·건강지표·PII) */
export const R11_FORBIDDEN_KEY_PATTERNS: readonly RegExp[] = [
  /sleep_?time|bed_?time|wake_?time|sleep_?start|sleep_?end|sleep_?at|bedtime_?min|morning_?min/i,
  /sleep_?duration|sleep_?hours?|sleep_?minutes?|sleep_?mins?|hours_?slept/i,
  /streak|consecutive_?days?|missed_?days?|chain_?days?/i,
  /heart_?rate|bpm|hrv|spo2|rem_?sleep|deep_?sleep|sleep_?score|steps|calories|kcal|blood_?pressure|weight|health/i,
  /email|phone|user_?name|full_?name|ip_?address|device_?id|user_?id|word_?text|typed_?word/i,
];

/** 객체 그래프에 R11 금지 키가 섞여 있는지 재귀 검사한다(빈 배열 = 완전 무추적) */
export function findR11ForbiddenKeys(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    const out: string[] = [];
    for (let i = 0; i < value.length; i++) {
      out.push(...findR11ForbiddenKeys(value[i], `${prefix}[${i}]`));
    }
    return out;
  }
  const hits: string[] = [];
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (R11_FORBIDDEN_KEY_PATTERNS.some((re) => re.test(k))) {
      hits.push(path);
    }
    hits.push(...findR11ForbiddenKeys(v, path));
  }
  return hits;
}

/** 객체가 R11 무추적 키 불변식을 만족하는지 검사 */
export function isR11CleanRecord(value: unknown): boolean {
  return findR11ForbiddenKeys(value).length === 0;
}

export function isOnboardingScreen(screen: string): boolean {
  return ONBOARDING_SET.has(screen.trim().toLowerCase());
}

export function isSleepRitualPhase(phase: string): boolean {
  return SLEEP_PHASE_SET.has(phase.trim().toLowerCase());
}

/**
 * K3 위기·애도 72시간 쿨다운 판정(fail-closed).
 * isCrisis/isMourn가 참이거나, 마지막 K3/애도 시각으로부터 72시간 미만이면 true.
 * 타임스탬프가 미래·음수·NaN·Infinity 등 비정상일 때도 안전 측으로 true(차단)를 반환한다.
 */
export function isWithinK3MournCooldown(input: {
  isCrisis: boolean;
  isMourn: boolean;
  lastCrisisOrMournAtMs?: number | null;
  nowMs: number;
}): boolean {
  if (input.isCrisis || input.isMourn) return true;
  if (input.lastCrisisOrMournAtMs === null || input.lastCrisisOrMournAtMs === undefined) {
    return false;
  }
  if (!Number.isFinite(input.nowMs) || input.nowMs < 0) return true;
  if (!Number.isFinite(input.lastCrisisOrMournAtMs) || input.lastCrisisOrMournAtMs < 0) return true;
  const elapsed = input.nowMs - input.lastCrisisOrMournAtMs;
  if (!Number.isFinite(elapsed) || elapsed < 0) return true;
  return elapsed < K3_MOURN_COOLDOWN_MS;
}

/**
 * 몽망이 윤리적 서포터 노출 가드(100% 순수 함수).
 * 우선순위:
 *  1. 기능 플래그 OFF -> disabled_by_flag
 *  2. K3 위기·애도 당일 + 72시간 쿨다운(최우선 안전 차단, 모든 마일스톤·설정 진입보다 우선) -> blocked_k3_mourn_cooldown_72h
 *  3. 첫 60초 온보딩 보호 -> blocked_first_60s
 *  4. 취침 직전·수면 중 보호 -> blocked_sleep_ritual
 *  5. 최근 닫기 쿨다운(자동 제안 시) -> blocked_dismissed_recently
 *  6. 소프트 노출 조건(user_settings / scroll28Completed / postcardsShared >= 3 / dayIndex >= 7)
 */
export function evaluatePaywallGuard(input: PaywallGuardInput): PaywallGuardDecision {
  // 차단 1: 기능 플래그 기본 OFF 격리
  if (input.supporterStore !== true) {
    return { allowed: false, reason: 'disabled_by_flag' };
  }

  // 차단 4(안전 최우선): K3 위기·애도 당일 및 직후 72시간 쿨다운(비정상 타임스탬프 fail-closed)
  if (
    isWithinK3MournCooldown({
      isCrisis: input.isCrisis,
      isMourn: input.isMourn,
      lastCrisisOrMournAtMs: input.lastCrisisOrMournAtMs,
      nowMs: input.nowMs,
    })
  ) {
    return { allowed: false, reason: 'blocked_k3_mourn_cooldown_72h' };
  }

  // 차단 2: 첫 60초 온보딩 보호(비정상 sessionAgeMs fail-closed 포함)
  if (!Number.isFinite(input.sessionAgeMs) || input.sessionAgeMs < FIRST_60S_MS || isOnboardingScreen(input.screen)) {
    return { allowed: false, reason: 'blocked_first_60s' };
  }

  // 차단 3: 취침 직전·수면 중 및 밤 21:00~05:59(현지 시계, 기본 KST) 고요 구간 보호
  if (isSleepRitualPhase(input.phase) || !Number.isFinite(input.nowMs) || isQuietNightWindowKst(input.nowMs, input.tzOffsetMin)) {
    return { allowed: false, reason: 'blocked_sleep_ritual' };
  }

  const source: SupporterPromptSource = input.source ?? 'milestone';

  // 반복 강요 방지: 사용자가 직접 설정/서실에서 연 경우가 아니라면 최근 닫기 쿨다운 존중
  if (input.dismissedRecently === true && source !== 'user_settings') {
    return { allowed: false, reason: 'blocked_dismissed_recently' };
  }

  // 소프트 노출 허용 조건
  if (source === 'user_settings') {
    return { allowed: true, reason: 'allowed_user_settings' };
  }
  if (input.scroll28Completed === true) {
    return { allowed: true, reason: 'allowed_scroll_28' };
  }
  if (Number.isFinite(input.postcardsShared) && input.postcardsShared >= SUPPORTER_POSTCARDS_TRIGGER_MIN) {
    return { allowed: true, reason: 'allowed_postcards_3' };
  }
  if (Number.isFinite(input.dayIndex) && input.dayIndex >= SUPPORTER_DAY_TRIGGER_MIN) {
    return { allowed: true, reason: 'allowed_day_7' };
  }

  return { allowed: false, reason: 'blocked_milestone_not_reached' };
}
