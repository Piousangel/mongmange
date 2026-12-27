// 결제 어댑터 인터페이스 분리 및 SDK 0줄 로컬 Painted-Door 계측 어댑터.
// 향후 StoreKit 2 / Google Play Billing 연동 시 SupporterBillingAdapter 구현체만 교체한다.
// R11 무추적 불변식: 이벤트 페이로드에 PII·수면 시각·수면 시간·연속 스트릭·건강지표 0건, 외부 네트워크 호출 0건.
import type { Locale } from '../i18n/types';
import { isR11CleanRecord, type SupporterPromptSource } from './paywallGuard';

export type SupporterPlanId = 'supporter_yearly' | 'atelier_lifetime';
export type SupporterPlanTitleKey = 'supporter.plan.yearly.title' | 'supporter.plan.lifetime.title';
export type SupporterPlanPriceKey = 'supporter.plan.yearly.price' | 'supporter.plan.lifetime.price';
export type SupporterPlanSummaryKey = 'supporter.plan.yearly.summary' | 'supporter.plan.lifetime.summary';
export type SupporterAckMessageKey = 'supporter.paintedDoor.ack';

export interface SupporterPlan {
  readonly id: SupporterPlanId;
  readonly kind: 'subscription_yearly' | 'one_time_lifetime';
  readonly sku: string;
  readonly titleKey: SupporterPlanTitleKey;
  readonly priceKey: SupporterPlanPriceKey;
  readonly summaryKey: SupporterPlanSummaryKey;
}

export type SupporterInterestEventName =
  | 'supporter_sheet_opened'
  | 'supporter_plan_tapped'
  | 'supporter_continue_free_tapped';

/** Painted-Door 관심 계측 페이로드(PII·시각·수면지표·스트릭 0건) */
export interface SupporterInterestEvent {
  readonly event: SupporterInterestEventName;
  readonly planId?: SupporterPlanId;
  readonly source: SupporterPromptSource;
  readonly locale: Locale;
}

export interface SupporterPurchaseResult {
  readonly status: 'interest_recorded' | 'purchased' | 'cancelled' | 'unavailable';
  readonly planId: SupporterPlanId;
  readonly messageKey: SupporterAckMessageKey;
}

export interface SupporterRestoreResult {
  readonly status: 'none' | 'restored' | 'unavailable';
  readonly restoredPlanIds: readonly SupporterPlanId[];
}

export interface SupporterBillingAdapter {
  readonly mode: 'painted_door' | 'storekit' | 'play_billing';
  listPlans(): Promise<readonly SupporterPlan[]>;
  recordInterest(event: SupporterInterestEvent): Promise<void>;
  purchase(planId: SupporterPlanId): Promise<SupporterPurchaseResult>;
  restore(): Promise<SupporterRestoreResult>;
}

export interface PaintedDoorSupporterAdapter extends SupporterBillingAdapter {
  readonly mode: 'painted_door';
  getRecordedEvents(): readonly SupporterInterestEvent[];
  clearRecordedEvents(): void;
}

export interface SupporterComparisonRow {
  readonly id: 'day_care' | 'mungsil' | 'night_loop' | 'themes' | 'props' | 'hanji';
  readonly featureKey:
    | 'supporter.compare.dayCare.feature'
    | 'supporter.compare.mungsil.feature'
    | 'supporter.compare.nightLoop.feature'
    | 'supporter.compare.themes.feature'
    | 'supporter.compare.props.feature'
    | 'supporter.compare.hanji.feature';
  readonly freeKey:
    | 'supporter.compare.dayCare.free'
    | 'supporter.compare.mungsil.free'
    | 'supporter.compare.nightLoop.free'
    | 'supporter.compare.themes.free'
    | 'supporter.compare.props.free'
    | 'supporter.compare.hanji.free';
  readonly plusKey:
    | 'supporter.compare.dayCare.plus'
    | 'supporter.compare.mungsil.plus'
    | 'supporter.compare.nightLoop.plus'
    | 'supporter.compare.themes.plus'
    | 'supporter.compare.props.plus'
    | 'supporter.compare.hanji.plus';
}

export const SUPPORTER_COMPARISON_ROWS: readonly SupporterComparisonRow[] = [
  { id: 'day_care', featureKey: 'supporter.compare.dayCare.feature', freeKey: 'supporter.compare.dayCare.free', plusKey: 'supporter.compare.dayCare.plus' },
  { id: 'mungsil', featureKey: 'supporter.compare.mungsil.feature', freeKey: 'supporter.compare.mungsil.free', plusKey: 'supporter.compare.mungsil.plus' },
  { id: 'night_loop', featureKey: 'supporter.compare.nightLoop.feature', freeKey: 'supporter.compare.nightLoop.free', plusKey: 'supporter.compare.nightLoop.plus' },
  { id: 'themes', featureKey: 'supporter.compare.themes.feature', freeKey: 'supporter.compare.themes.free', plusKey: 'supporter.compare.themes.plus' },
  { id: 'props', featureKey: 'supporter.compare.props.feature', freeKey: 'supporter.compare.props.free', plusKey: 'supporter.compare.props.plus' },
  { id: 'hanji', featureKey: 'supporter.compare.hanji.feature', freeKey: 'supporter.compare.hanji.free', plusKey: 'supporter.compare.hanji.plus' },
] as const;

/** 2가지 정중한 선택지(구독 강요 없음: 연간 서실 서포터 vs 평생 공방함 1회 소장) */
export const SUPPORTER_PLANS: readonly SupporterPlan[] = [
  {
    id: 'supporter_yearly',
    kind: 'subscription_yearly',
    sku: 'mong_supporter_yearly',
    titleKey: 'supporter.plan.yearly.title',
    priceKey: 'supporter.plan.yearly.price',
    summaryKey: 'supporter.plan.yearly.summary',
  },
  {
    id: 'atelier_lifetime',
    kind: 'one_time_lifetime',
    sku: 'mong_atelier_lifetime',
    titleKey: 'supporter.plan.lifetime.title',
    priceKey: 'supporter.plan.lifetime.price',
    summaryKey: 'supporter.plan.lifetime.summary',
  },
] as const;

const VALID_EVENTS = new Set<SupporterInterestEventName>([
  'supporter_sheet_opened',
  'supporter_plan_tapped',
  'supporter_continue_free_tapped',
]);
const VALID_PLANS = new Set<SupporterPlanId>(['supporter_yearly', 'atelier_lifetime']);
const VALID_SOURCES = new Set<SupporterPromptSource>(['milestone', 'postcard_share', 'scroll_28', 'user_settings']);
const VALID_LOCALES = new Set<Locale>(['ko', 'en']);
const MAX_LOCAL_EVENTS = 64;

/** 허용 화이트리스트 필드만 남기고 R11 무추적 불변식을 검증한 안전한 이벤트 생성 */
export function sanitizeSupporterInterestEvent(raw: SupporterInterestEvent): SupporterInterestEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  if (!VALID_EVENTS.has(raw.event)) return null;
  if (!VALID_SOURCES.has(raw.source)) return null;
  if (!VALID_LOCALES.has(raw.locale)) return null;
  if (raw.planId !== undefined && !VALID_PLANS.has(raw.planId)) return null;
  const clean: SupporterInterestEvent =
    raw.planId !== undefined
      ? { event: raw.event, planId: raw.planId, source: raw.source, locale: raw.locale }
      : { event: raw.event, source: raw.source, locale: raw.locale };
  return isR11CleanRecord(clean) ? clean : null;
}

/** purchase() 반환 상태가 실제 관심 접수 또는 결제 완료일 때만 확인 안내를 표시한다(취소·불가·오류 차단) */
export function shouldAcknowledgeSupporterPurchase(result: SupporterPurchaseResult | null | undefined): boolean {
  return result?.status === 'interest_recorded' || result?.status === 'purchased';
}

/** adapter.recordInterest 호출 시 동기 예외·비동기 거부 모두 안전하게 흡수한다 */
export async function safeRecordSupporterInterest(
  adapter: Pick<SupporterBillingAdapter, 'recordInterest'>,
  event: SupporterInterestEvent,
): Promise<boolean> {
  try {
    await adapter.recordInterest(event);
    return true;
  } catch {
    return false;
  }
}

/** adapter.purchase 호출 시 예외를 흡수하고 반환 상태(interest_recorded/purchased)에 따라 정확히 분기한다 */
export async function safePurchaseSupporterPlan(
  adapter: Pick<SupporterBillingAdapter, 'purchase'>,
  planId: SupporterPlanId,
): Promise<{ acknowledged: boolean; result: SupporterPurchaseResult | null }> {
  try {
    const result = await adapter.purchase(planId);
    return {
      acknowledged: shouldAcknowledgeSupporterPurchase(result),
      result,
    };
  } catch {
    return { acknowledged: false, result: null };
  }
}

/** adapter.restore 호출 시 동기·비동기 예외를 모두 안전하게 흡수한다(Apple 3.1.1 구독 복원 대응) */
export async function safeRestoreSupporterPlans(
  adapter: Pick<SupporterBillingAdapter, 'restore'>,
): Promise<SupporterRestoreResult> {
  try {
    const result = await adapter.restore();
    if (result && (result.status === 'none' || result.status === 'restored' || result.status === 'unavailable')) {
      return result;
    }
    return { status: 'unavailable', restoredPlanIds: [] };
  } catch {
    return { status: 'unavailable', restoredPlanIds: [] };
  }
}

/**
 * SDK 0줄 로컬 Painted-Door 어댑터.
 * 실제 과금이나 외부 네트워크 전송을 절대 수행하지 않으며,
 * R11 무추적 화이트리스트 이벤트만 메모리에 기록하고 선택 콜백으로 전달한다.
 */
export function createPaintedDoorSupporterAdapter(opts?: {
  onEvent?: (event: SupporterInterestEvent) => void;
}): PaintedDoorSupporterAdapter {
  const events: SupporterInterestEvent[] = [];

  return {
    mode: 'painted_door',

    async listPlans(): Promise<readonly SupporterPlan[]> {
      return SUPPORTER_PLANS;
    },

    async recordInterest(raw: SupporterInterestEvent): Promise<void> {
      const clean = sanitizeSupporterInterestEvent(raw);
      if (!clean) return;
      events.push(clean);
      if (events.length > MAX_LOCAL_EVENTS) events.shift();
      opts?.onEvent?.(clean);
    },

    async purchase(planId: SupporterPlanId): Promise<SupporterPurchaseResult> {
      const safePlan: SupporterPlanId = VALID_PLANS.has(planId) ? planId : 'supporter_yearly';
      return {
        status: 'interest_recorded',
        planId: safePlan,
        messageKey: 'supporter.paintedDoor.ack',
      };
    },

    async restore(): Promise<SupporterRestoreResult> {
      return {
        status: 'none',
        restoredPlanIds: [],
      };
    },

    getRecordedEvents(): readonly SupporterInterestEvent[] {
      return [...events];
    },

    clearRecordedEvents(): void {
      events.length = 0;
    },
  };
}
