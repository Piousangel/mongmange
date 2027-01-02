// v5.0 Phase 5 감성 수익화 카탈로그 & 영구 무료 보장 불변 상수
// - 한옥 열쇠(₩4,900 1회 영구) & 사계절 패스(₩1,900/월)
// - 강압·카운트다운·다크패턴 0%, 사랑방 집중 타이머·무료 BGM 3곡·Act I·대청마루 교감 영구 무료 명시
import { BILLING_PROVIDER_CONTRACT, V5_PRODUCT_SKUS } from '../entitlements';

export type HanokProductId = 'hanok_key_lifetime' | 'four_seasons_pass_monthly';

export type FreeForeverFeatureId =
  | 'sarang_focus_timer'
  | 'free_hanok_bgm_3'
  | 'act1_story_experience'
  | 'maru_daily_care';

export interface FreeForeverFeatureSpec {
  readonly id: FreeForeverFeatureId;
  readonly titleKo: string;
  readonly descriptionKo: string;
  readonly requiresPayment: false;
  readonly guaranteedForeverFree: true;
}

/**
 * 결제 없이 평생 100% 무료로 열려 있는 핵심 영역(불변 상수).
 * 어떤 과금 상태나 구독 해지에도 이 영역은 잠기지 않는다.
 */
export const FREE_FOREVER_FEATURES: readonly FreeForeverFeatureSpec[] = Object.freeze([
  Object.freeze({
    id: 'sarang_focus_timer',
    titleKo: '사랑방 집중 타이머',
    descriptionKo: '사랑방 책상에서 집중 시간을 채우고 온기를 쌓는 기능은 언제나 무료예요.',
    requiresPayment: false as const,
    guaranteedForeverFree: true as const,
  }),
  Object.freeze({
    id: 'free_hanok_bgm_3',
    titleKo: '무료 한옥 배경음악 3곡',
    descriptionKo: '대청마루 아침 햇살·처마 끝 빗소리와 유자차·사랑방 등불 집중 시간 3곡을 오프라인으로 감상해요.',
    requiresPayment: false as const,
    guaranteedForeverFree: true as const,
  }),
  Object.freeze({
    id: 'act1_story_experience',
    titleKo: '1막(Act I) 기본 체험',
    descriptionKo: '대청마루·앞마당·부엌·대문 네 구역과 다섯 친구의 첫 일주일 이야기를 무료로 만나요.',
    requiresPayment: false as const,
    guaranteedForeverFree: true as const,
  }),
  Object.freeze({
    id: 'maru_daily_care',
    titleKo: '대청마루 쓰다듬기 · 일상 교감',
    descriptionKo: '쓰다듬기, 간식 나누기, 오늘의 온기 습관은 결제 없이 평생 이어갈 수 있어요.',
    requiresPayment: false as const,
    guaranteedForeverFree: true as const,
  }),
]);

export interface HanokCatalogProduct {
  readonly id: HanokProductId;
  readonly entitlementId: 'hanok_key' | 'season_pass';
  readonly kind: 'non_consumable' | 'subscription';
  readonly titleKo: string;
  readonly subtitleKo: string;
  readonly priceKrw: number;
  readonly priceDisplayKo: string;
  readonly billingCadenceKo: string;
  readonly summaryKo: string;
  readonly benefitsKo: readonly string[];
  readonly playProductId: string;
  readonly appleStoreKit2ProductId: string;
  readonly autoRenewing: boolean;
  readonly subscriptionPeriodIso: 'P1M' | null;
}

export const HANOK_MONETIZATION_CATALOG: readonly HanokCatalogProduct[] = Object.freeze([
  Object.freeze({
    id: 'hanok_key_lifetime',
    entitlementId: BILLING_PROVIDER_CONTRACT.entitlementIds.hanokKey,
    kind: 'non_consumable' as const,
    titleKo: '한옥 열쇠',
    subtitleKo: '한 번 열면 평생 소장하는 한옥 온채',
    priceKrw: 4_900,
    priceDisplayKo: '₩4,900',
    billingCadenceKo: '1회 구매 · 평생 소장',
    summaryKo: 'Act II~IV 30일 본편 스토리, 기억 도장 #7~#18, 나들이 엽서를 영구 소장해요.',
    benefitsKo: Object.freeze([
      '2~4막(Act II~IV) 서른 날 본편 한옥 이야기 전체 열림',
      '기억 도장 #7~#18과 대문 나들이 엽서 영구 소장',
      '사랑방 꾸미기 · 장독대 · 뒤뜰 연못 방과 넉넉한 가방',
    ]),
    playProductId: V5_PRODUCT_SKUS.hanok_key_lifetime.playProductId,
    appleStoreKit2ProductId: V5_PRODUCT_SKUS.hanok_key_lifetime.appleStoreKit2ProductId,
    autoRenewing: false,
    subscriptionPeriodIso: null,
  }),
  Object.freeze({
    id: 'four_seasons_pass_monthly',
    entitlementId: BILLING_PROVIDER_CONTRACT.entitlementIds.seasonPass,
    kind: 'subscription' as const,
    titleKo: '사계절 패스',
    subtitleKo: '계절 음악과 한옥 장식을 더하는 월간 패스',
    priceKrw: 1_900,
    priceDisplayKo: '₩1,900/월',
    billingCadenceKo: '매월 자동 갱신 · 언제든 해지 가능',
    summaryKo: '계절 특별 한옥 배경음악 3곡과 계절 장식·엽서 확장, 날씨 소리 다중 믹서를 이용해요.',
    benefitsKo: Object.freeze([
      '계절 특별 한옥 배경음악 3곡(겨울 아궁이·뒤뜰 대나무·달빛 잔치)',
      '계절 장식과 특별 엽서 확장(해지 후에도 모은 엽서 유지)',
      '날씨 소리 여러 개를 함께 섞어 듣는 다중 소리 믹서',
    ]),
    playProductId: V5_PRODUCT_SKUS.season_pass_monthly.playProductId,
    appleStoreKit2ProductId: V5_PRODUCT_SKUS.season_pass_monthly.appleStoreKit2ProductId,
    autoRenewing: true,
    subscriptionPeriodIso: 'P1M' as const,
  }),
]);

export const HANOK_PRODUCT_BY_ID: Readonly<Record<HanokProductId, HanokCatalogProduct>> = Object.freeze({
  hanok_key_lifetime: HANOK_MONETIZATION_CATALOG[0]!,
  four_seasons_pass_monthly: HANOK_MONETIZATION_CATALOG[1]!,
});

/** Apple App Store 3.1.2 & Google Play 정기 결제 고지 문구(강압·카운트다운 0%) */
export const HANOK_STORE_DISCLOSURE_KO = Object.freeze({
  sheetTitle: '한옥 열쇠 · 사계절 패스',
  sheetSubtitle: '마음이 머물고 싶을 때 천천히 둘러보셔도 괜찮아요.',
  freePromiseTitle: '결제 없이 평생 무료로 열려 있어요',
  freePromiseSummary:
    '사랑방 집중 타이머, 무료 한옥 배경음악 3곡, 1막(Act I) 기본 체험, 대청마루 쓰다듬기와 일상 교감은 결제 없이 100% 영구 무료예요.',
  autoRenewalNotice:
    '사계절 패스(₩1,900/월)는 현재 구독 기간이 끝나기 최소 24시간 전에 해지하지 않으면 매월 자동으로 갱신되며, 갱신 시 등록된 스토어 계정으로 요금이 청구됩니다.',
  manageSubscriptionNotice:
    '구독 관리 및 해지는 App Store(기기 설정 > Apple ID > 구독) 또는 Google Play(결제 및 정기 결제 > 정기 결제)에서 언제든 간편하게 진행할 수 있어요.',
  restoreButtonLabel: '구매 복원',
  restoreBusyLabel: '구매 내역 확인 중',
  restoreButtonA11y: '이전 스토어 구매 내역 복원하기',
  termsButtonLabel: '이용약관',
  privacyButtonLabel: '개인정보처리방침',
  continueFreeLabel: '무료로 천천히 함께할게요',
  closeLabel: '닫기',
});

export function getHanokCatalogProduct(productId: HanokProductId): HanokCatalogProduct {
  return HANOK_PRODUCT_BY_ID[productId];
}

export function isFreeForeverFeature(featureId: string): featureId is FreeForeverFeatureId {
  return FREE_FOREVER_FEATURES.some((item) => item.id === featureId);
}

export function findCatalogProductByStoreProductId(storeProductId: string): HanokCatalogProduct | null {
  const trimmed = storeProductId.trim();
  if (!trimmed) return null;
  for (const product of HANOK_MONETIZATION_CATALOG) {
    if (
      product.id === trimmed ||
      product.playProductId === trimmed ||
      product.appleStoreKit2ProductId === trimmed
    ) {
      return product;
    }
  }
  return null;
}
