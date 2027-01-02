// M-S6 Retention Pod — 0%-Guilt Gentle Local Notification Scheduler
// - Automatically avoids quiet hours (22:00 ~ 08:00) by deferring to morning release (08:30).
// - Enforces a strict 1-notification-per-day cap.
// - Enforces 0% guilt/fear/nagging copy via GUILT_FORBIDDEN_WORDS + obscure-Hanja guard.
// - Provides 4 warm Hanok rhythm templates (morning sunlight, rainy eaves, honey sirutteok warmth, warm return).

import { containsObscureHanja } from '../lexicon';

export type HanokZoneId =
  | 'daecheongmaru'
  | 'sarangbang'
  | 'kitchen'
  | 'yard'
  | 'jangdok'
  | 'attic'
  | 'gate';

export type HanokFriendId =
  | 'mongmangi'
  | 'dotolryeong'
  | 'poksom'
  | 'jolgu'
  | 'ppogwin';

export type HanokWeatherId = 'clear' | 'rain' | 'snow' | 'fog' | 'wind';

export type HanokTimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type HanokHapticPreset =
  | 'soft_purr'
  | 'warm_tap'
  | 'wax_stamp'
  | 'chime_gentle';

export type GentleNotificationKind =
  | 'morning_sunlight'
  | 'rainy_eaves'
  | 'honey_sirutteok_warmth'
  | 'warm_return';

export const QUIET_HOURS_START = 22 as const;
export const QUIET_HOURS_END = 8 as const;
export const DEFAULT_MORNING_RELEASE_HOUR = 8 as const;
export const DEFAULT_MORNING_RELEASE_MINUTE = 30 as const;
export const MAX_NOTIFICATIONS_PER_DAY = 1 as const;

/**
 * Guilt, fear, nagging, streak-loss, or urgency expressions strictly forbidden
 * across every local notification title and body (0% guilt policy).
 */
export const GUILT_FORBIDDEN_WORDS: readonly string[] = [
  '슬퍼요',
  '슬퍼',
  '죽어요',
  '죽어',
  '스트릭',
  '끊겨요',
  '끊겨',
  '끊어져',
  '초기화',
  '안 오면',
  '안오면',
  '왜 안',
  '서운해요',
  '서운해',
  '실망',
  '외로워',
  '울어요',
  '울고',
  '시들어',
  '배고파',
  '놓치면',
  '놓쳤어요',
  '마지막 기회',
  '서둘러',
  '지금 바로',
  '빨리 와',
  '벌점',
  '감점',
  '패널티',
  '경고',
  '잃어요',
  '사라져요',
  '카운트다운',
  'D-',
  'streak',
  'hurry',
  'sad',
  'die',
  'miss you',
  'last chance',
] as const;

export interface GentleNotificationTemplate {
  readonly kind: GentleNotificationKind;
  readonly labelKo: string;
  readonly titleKo: string;
  readonly bodyKo: string;
  readonly preferredHour: number;
  readonly preferredMinute: number;
  readonly hapticPreset: HanokHapticPreset;
  readonly weatherAffinity?: HanokWeatherId;
  readonly minAwayDays?: number;
}

export const GENTLE_NOTIFICATION_TEMPLATES: Readonly<
  Record<GentleNotificationKind, GentleNotificationTemplate>
> = {
  morning_sunlight: {
    kind: 'morning_sunlight',
    labelKo: '아침 한옥 햇살',
    titleKo: '대청마루에 아침 햇살이 들었어요',
    bodyKo: '몽망이가 창호지 너머 햇빛을 쬐며 느긋하게 기지개를 켜요.',
    preferredHour: 9,
    preferredMinute: 0,
    hapticPreset: 'chime_gentle',
    weatherAffinity: 'clear',
  },
  rainy_eaves: {
    kind: 'rainy_eaves',
    labelKo: '비 오는 날 빗소리',
    titleKo: '처마 끝에 빗방울이 또르르 떨어져요',
    bodyKo: '처마 아래 고요한 빗소리가 들려요. 생각날 때 잠깐 들러 쉬어가요.',
    preferredHour: 14,
    preferredMinute: 0,
    hapticPreset: 'soft_purr',
    weatherAffinity: 'rain',
  },
  honey_sirutteok_warmth: {
    kind: 'honey_sirutteok_warmth',
    labelKo: '꿀시루떡 온기',
    titleKo: '부엌 아궁이에 꿀시루떡 온기가 퍼져요',
    bodyKo: '따뜻한 김이 모락모락 올라와요. 편한 시간에 차 한 잔 두고 가요.',
    preferredHour: 17,
    preferredMinute: 30,
    hapticPreset: 'warm_tap',
  },
  warm_return: {
    kind: 'warm_return',
    labelKo: '오랜만의 반가운 복귀',
    titleKo: '오랜만에 들러도 한옥은 늘 포근해요',
    bodyKo: '쉬다 와도 괜찮아요. 몽망이가 마루에서 반갑게 맞아 줄게요.',
    preferredHour: 10,
    preferredMinute: 30,
    hapticPreset: 'soft_purr',
    minAwayDays: 3,
  },
} as const;

export const GENTLE_NOTIFICATION_TEMPLATE_LIST: readonly GentleNotificationTemplate[] = [
  GENTLE_NOTIFICATION_TEMPLATES.morning_sunlight,
  GENTLE_NOTIFICATION_TEMPLATES.rainy_eaves,
  GENTLE_NOTIFICATION_TEMPLATES.honey_sirutteok_warmth,
  GENTLE_NOTIFICATION_TEMPLATES.warm_return,
] as const;

export interface QuietHoursConfig {
  readonly startHour?: number;
  readonly endHour?: number;
  readonly releaseHour?: number;
  readonly releaseMinute?: number;
}

export interface GentleNotificationContext {
  readonly weather?: HanokWeatherId;
  readonly timeOfDay?: HanokTimeOfDay;
  readonly daysSinceLastVisit?: number;
}

export interface PlanGentleNotificationInput {
  readonly now: Date;
  readonly desiredAt?: Date;
  readonly kind?: GentleNotificationKind;
  readonly context?: GentleNotificationContext;
  readonly sentDateKeys?: readonly string[];
  readonly quietHours?: QuietHoursConfig;
  readonly customCopy?: {
    readonly titleKo: string;
    readonly bodyKo: string;
  };
  readonly optedIn?: boolean;
}

export interface GentleNotificationPayload {
  readonly id: string;
  readonly kind: GentleNotificationKind;
  readonly titleKo: string;
  readonly bodyKo: string;
  readonly scheduledAt: Date;
  readonly dateKey: string;
  readonly deferredFromQuietHours: boolean;
  readonly hapticPreset: HanokHapticPreset;
  readonly weatherTag?: HanokWeatherId;
}

export type GentleNotificationPlanResult =
  | {
      readonly status: 'scheduled';
      readonly payload: GentleNotificationPayload;
    }
  | {
      readonly status: 'throttled';
      readonly reason: 'daily_cap_reached';
      readonly dateKey: string;
      readonly maxPerDay: typeof MAX_NOTIFICATIONS_PER_DAY;
    }
  | {
      readonly status: 'skipped';
      readonly reason: 'user_opted_out';
    }
  | {
      readonly status: 'rejected_guilt_copy';
      readonly violations: readonly string[];
    };

export interface LocalNotificationDriver {
  schedule(payload: GentleNotificationPayload): Promise<void> | void;
}

export interface GentleNotificationScheduleOutcome {
  readonly plan: GentleNotificationPlanResult;
  readonly deliveredToOs: boolean;
  readonly fallbackReason?: string;
}

export function findGuiltForbiddenWords(text: string): readonly string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const hits: string[] = [];
  for (const word of GUILT_FORBIDDEN_WORDS) {
    if (lower.includes(word.toLowerCase())) {
      hits.push(word);
    }
  }
  return hits;
}

export function containsGuiltExpression(text: string): boolean {
  return findGuiltForbiddenWords(text).length > 0;
}

export function validateGentleNotificationCopy(
  titleKo: string,
  bodyKo: string,
): { readonly ok: boolean; readonly violations: readonly string[] } {
  const combined = `${titleKo}\n${bodyKo}`;
  const violations: string[] = [...findGuiltForbiddenWords(combined)];
  if (containsObscureHanja(combined)) {
    violations.push('obscure_hanja');
  }
  if (/[!！]/.test(combined)) {
    violations.push('exclamation_mark');
  }
  return {
    ok: violations.length === 0,
    violations,
  };
}

export function assertZeroGuiltCopy(titleKo: string, bodyKo: string): void {
  const check = validateGentleNotificationCopy(titleKo, bodyKo);
  if (!check.ok) {
    throw new Error(
      `Gentle notification copy violated zero-guilt policy: ${check.violations.join(', ')}`,
    );
  }
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function resolveTimeOfDayFromHour(hour: number): HanokTimeOfDay {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

export function isQuietHour(
  hour: number,
  startHour: number = QUIET_HOURS_START,
  endHour: number = QUIET_HOURS_END,
): boolean {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  const start = ((Math.floor(startHour) % 24) + 24) % 24;
  const end = ((Math.floor(endHour) % 24) + 24) % 24;
  if (start === end) return false;
  if (start > end) {
    // Overnight wrap: e.g. 22:00 ~ 08:00 -> quiet when h >= 22 or h < 8
    return h >= start || h < end;
  }
  return h >= start && h < end;
}

export function isWithinQuietHours(date: Date, config?: QuietHoursConfig): boolean {
  const startHour = config?.startHour ?? QUIET_HOURS_START;
  const endHour = config?.endHour ?? QUIET_HOURS_END;
  return isQuietHour(date.getHours(), startHour, endHour);
}

export function adjustOutOfQuietHours(
  targetDate: Date,
  config?: QuietHoursConfig,
): { readonly scheduledAt: Date; readonly deferredFromQuietHours: boolean } {
  const startHour = config?.startHour ?? QUIET_HOURS_START;
  const endHour = config?.endHour ?? QUIET_HOURS_END;
  const releaseHour = Math.max(endHour, config?.releaseHour ?? DEFAULT_MORNING_RELEASE_HOUR);
  const releaseMinute = config?.releaseMinute ?? DEFAULT_MORNING_RELEASE_MINUTE;

  const original = new Date(targetDate.getTime());
  if (!isWithinQuietHours(original, { startHour, endHour })) {
    return { scheduledAt: original, deferredFromQuietHours: false };
  }

  const shifted = new Date(original.getTime());
  const currentHour = original.getHours();
  if (startHour > endHour && currentHour >= startHour) {
    // Late evening (e.g., 22:00..23:59) -> defer to next morning
    shifted.setDate(shifted.getDate() + 1);
  }
  shifted.setHours(releaseHour, releaseMinute, 0, 0);

  return { scheduledAt: shifted, deferredFromQuietHours: true };
}

export function selectGentleNotificationKind(
  context: GentleNotificationContext = {},
): GentleNotificationKind {
  if (typeof context.daysSinceLastVisit === 'number' && context.daysSinceLastVisit >= 3) {
    return 'warm_return';
  }
  if (context.weather === 'rain') {
    return 'rainy_eaves';
  }
  if (context.timeOfDay === 'morning') {
    return 'morning_sunlight';
  }
  return 'honey_sirutteok_warmth';
}

export function planGentleNotification(
  input: PlanGentleNotificationInput,
): GentleNotificationPlanResult {
  if (input.optedIn === false) {
    return { status: 'skipped', reason: 'user_opted_out' };
  }

  const baseDate = input.desiredAt ?? input.now;
  const inferredTimeOfDay =
    input.context?.timeOfDay ?? resolveTimeOfDayFromHour(baseDate.getHours());
  const kind =
    input.kind ??
    selectGentleNotificationKind({
      ...input.context,
      timeOfDay: inferredTimeOfDay,
    });

  const template = GENTLE_NOTIFICATION_TEMPLATES[kind];
  const titleKo = input.customCopy?.titleKo ?? template.titleKo;
  const bodyKo = input.customCopy?.bodyKo ?? template.bodyKo;

  const copyCheck = validateGentleNotificationCopy(titleKo, bodyKo);
  if (!copyCheck.ok) {
    return {
      status: 'rejected_guilt_copy',
      violations: copyCheck.violations,
    };
  }

  const { scheduledAt, deferredFromQuietHours } = adjustOutOfQuietHours(
    baseDate,
    input.quietHours,
  );
  const dateKey = formatLocalDateKey(scheduledAt);
  const sentDateKeys = input.sentDateKeys ?? [];

  // Daily cap: maximum 1 notification per calendar day
  const sentCountForDay = sentDateKeys.filter((key) => key === dateKey).length;
  if (sentCountForDay >= MAX_NOTIFICATIONS_PER_DAY) {
    return {
      status: 'throttled',
      reason: 'daily_cap_reached',
      dateKey,
      maxPerDay: MAX_NOTIFICATIONS_PER_DAY,
    };
  }

  return {
    status: 'scheduled',
    payload: {
      id: `gentle_${kind}_${dateKey}`,
      kind,
      titleKo,
      bodyKo,
      scheduledAt,
      dateKey,
      deferredFromQuietHours,
      hapticPreset: template.hapticPreset,
      weatherTag: input.context?.weather ?? template.weatherAffinity,
    },
  };
}

export async function scheduleGentleNotification(
  input: PlanGentleNotificationInput,
  driver?: LocalNotificationDriver | null,
): Promise<GentleNotificationScheduleOutcome> {
  const plan = planGentleNotification(input);
  if (plan.status !== 'scheduled') {
    return { plan, deliveredToOs: false };
  }

  if (!driver) {
    return {
      plan,
      deliveredToOs: false,
      fallbackReason: 'no_native_driver',
    };
  }

  try {
    await driver.schedule(plan.payload);
    return { plan, deliveredToOs: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'native_schedule_failed';
    return {
      plan,
      deliveredToOs: false,
      fallbackReason: message,
    };
  }
}
