// v5.0 Phase 5 Cross-Platform Billing Bridge (Android Google Play Billing + iOS StoreKit 2 via optional RevenueCat SDK)
// - Zero external npm dependencies added (apps/mobile/package.json 0-diff).
// - Graceful 100% offline / SDK-missing / disconnected fallback (0 crashes, clear Korean feedback).
// - Apple Guideline 3.1.1 restorePurchases() support with explicit restored / empty / offline states.
// - Fail-closed security invariant: production runtime NEVER honors local preview unlock overrides.
import {
  BILLING_PROVIDER_CONTRACT,
  getEntitlementState,
  mapRevenueCatCustomerInfo,
  type EntitlementState,
  type RevenueCatCustomerInfoSnapshot,
} from '../entitlements';
import {
  HANOK_PRODUCT_BY_ID,
  findCatalogProductByStoreProductId,
  type HanokProductId,
} from './hanokCatalog';

export type BillingPlatform = 'ios' | 'android' | 'web' | 'unknown';
export type BillingBackendKind =
  | 'revenuecat_storekit2'
  | 'revenuecat_play_billing'
  | 'offline_fallback';
export type BillingAvailabilityStatus =
  | 'ready'
  | 'sdk_missing'
  | 'offline'
  | 'store_disconnected';
export type BillingOperationStatus =
  | 'purchased'
  | 'restored'
  | 'no_purchases_to_restore'
  | 'cancelled'
  | 'offline_fallback'
  | 'store_unavailable'
  | 'error';

export interface BillingStatusSnapshot {
  readonly available: boolean;
  readonly availability: BillingAvailabilityStatus;
  readonly backend: BillingBackendKind;
  readonly platform: BillingPlatform;
  readonly entitlements: EntitlementState;
  readonly ownedProductIds: readonly HanokProductId[];
  readonly messageKo: string;
}

export interface BillingActionResult {
  readonly ok: boolean;
  readonly status: BillingOperationStatus;
  readonly backend: BillingBackendKind;
  readonly entitlements: EntitlementState;
  readonly ownedProductIds: readonly HanokProductId[];
  readonly messageKo: string;
}

export interface RevenueCatCustomerInfoRaw {
  readonly entitlements?: {
    readonly active?: Readonly<Record<string, unknown>>;
  };
  readonly activeSubscriptions?: readonly string[];
  readonly nonSubscriptionTransactions?: ReadonlyArray<{ readonly productIdentifier?: string }>;
  readonly allPurchasedProductIdentifiers?: readonly string[];
  readonly activeEntitlementIds?: readonly string[];
  readonly nonSubscriptionProductIds?: readonly string[];
  readonly legacyEarnedPackIds?: readonly string[];
}

export interface RevenueCatPurchasesLike {
  readonly isConfigured?: () => Promise<boolean> | boolean;
  readonly getCustomerInfo: () => Promise<RevenueCatCustomerInfoRaw>;
  readonly purchaseProduct?: (
    productId: string,
  ) => Promise<{ readonly customerInfo?: RevenueCatCustomerInfoRaw } | RevenueCatCustomerInfoRaw>;
  readonly restorePurchases: () => Promise<RevenueCatCustomerInfoRaw>;
}

export interface LocalPreviewOverride {
  readonly enabled: boolean;
  readonly snapshot: RevenueCatCustomerInfoSnapshot;
}

export interface BillingBridgeDependencies {
  readonly platform?: BillingPlatform;
  readonly runtimeEnv?: 'development' | 'test' | 'production';
  readonly isOnline?: () => boolean;
  readonly loadRevenueCatSdk?: () => RevenueCatPurchasesLike | null;
  readonly isStoreConnected?: () => boolean;
  readonly previewOverride?: LocalPreviewOverride | null;
}

export interface HanokBillingBridge {
  readonly contract: typeof BILLING_PROVIDER_CONTRACT;
  readonly getStatus: () => Promise<BillingStatusSnapshot>;
  readonly purchaseProduct: (productId: HanokProductId) => Promise<BillingActionResult>;
  readonly restorePurchases: () => Promise<BillingActionResult>;
}

export const BILLING_FEEDBACK_KO = Object.freeze({
  ready: '스토어 결제 준비가 완료되었어요.',
  sdkMissing:
    '현재 빌드에는 스토어 결제 모듈이 연결되어 있지 않아요. 정식 스토어 버전에서 한옥 열쇠와 사계절 패스를 이용하실 수 있어요.',
  offline:
    '지금은 오프라인 상태예요. 인터넷에 연결된 뒤 다시 시도해 주세요. 무료 한옥 기능은 오프라인에서도 그대로 이용하실 수 있어요.',
  storeDisconnected:
    '스토어 계정과 잠시 연결되지 않았어요. 잠시 후 다시 시도해 주세요.',
  purchaseSucceeded:
    '구매가 완료되었어요. 한옥의 새로운 공간과 이야기가 열렸어요.',
  purchaseCancelled:
    '구매를 취소했어요. 마음이 머물 때 언제든 다시 둘러보실 수 있어요.',
  purchaseError:
    '결제를 마무리하는 중 일시적인 오류가 생겼어요. 잠시 후 다시 시도해 주세요.',
  restoreSucceeded:
    '이전 구매 내역을 확인해 안전하게 복원했어요.',
  restoreEmpty:
    '복원할 이전 구매 내역이 아직 없어요. 구매하신 스토어 계정으로 로그인되어 있는지 확인해 주세요.',
  restoreOffline:
    '오프라인 상태에서는 이전 구매 내역을 확인할 수 없어요. 인터넷에 연결된 뒤 다시 구매 복원을 눌러 주세요.',
  restoreUnavailable:
    '스토어와 연결되지 않아 구매 복원을 진행할 수 없어요. 잠시 후 다시 시도해 주세요.',
  restoreError:
    '구매 복원 중 일시적인 오류가 생겼어요. 잠시 후 다시 시도해 주세요.',
  previewActive:
    '로컬 미리보기 상태가 적용되어 있어요.',
});

function detectRuntimeEnv(override?: 'development' | 'test' | 'production'): 'development' | 'test' | 'production' {
  if (override) return override;
  const g = globalThis as { readonly __DEV__?: boolean };
  const nodeEnv =
    typeof process !== 'undefined' && process.env ? process.env.NODE_ENV : undefined;
  if (nodeEnv === 'test') return 'test';
  if (g.__DEV__ === true || nodeEnv === 'development') return 'development';
  return 'production';
}

function detectPlatform(override?: BillingPlatform): BillingPlatform {
  if (override) return override;
  try {
    // Indirect dynamic lookup so non-RN Node test environments never fail at import time
    const rnModName = ['react', 'native'].join('-');
    const req = typeof require === 'function' ? require : null;
    if (!req) return 'unknown';
    const rn = req(rnModName) as { readonly Platform?: { readonly OS?: string } };
    const os = rn?.Platform?.OS;
    if (os === 'ios' || os === 'android' || os === 'web') return os;
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

function defaultLoadRevenueCatSdk(): RevenueCatPurchasesLike | null {
  // 1) Optional runtime global hook injected by host app when native SDK is linked
  const g = globalThis as {
    readonly __MONG_REVENUECAT_SDK__?: RevenueCatPurchasesLike | null;
  };
  if (g.__MONG_REVENUECAT_SDK__ && typeof g.__MONG_REVENUECAT_SDK__.getCustomerInfo === 'function') {
    return g.__MONG_REVENUECAT_SDK__;
  }

  // 2) Indirect dynamic require (avoids Metro static missing-module error when SDK is not installed)
  try {
    if (typeof require !== 'function') return null;
    const pkgName = ['react', 'native', 'purchases'].join('-');
    const mod = require(pkgName) as {
      readonly default?: RevenueCatPurchasesLike;
      readonly getCustomerInfo?: RevenueCatPurchasesLike['getCustomerInfo'];
    };
    const candidate = mod?.default ?? (mod as unknown as RevenueCatPurchasesLike);
    if (candidate && typeof candidate.getCustomerInfo === 'function') {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

function resolveBackend(platform: BillingPlatform, hasSdk: boolean): BillingBackendKind {
  if (!hasSdk) return 'offline_fallback';
  if (platform === 'ios') return 'revenuecat_storekit2';
  if (platform === 'android') return 'revenuecat_play_billing';
  return 'offline_fallback';
}

function storeProductIdForPlatform(productId: HanokProductId, platform: BillingPlatform): string {
  const spec = HANOK_PRODUCT_BY_ID[productId];
  return platform === 'ios' ? spec.appleStoreKit2ProductId : spec.playProductId;
}

export function normalizeRevenueCatCustomerInfo(
  raw: RevenueCatCustomerInfoRaw | null | undefined,
): RevenueCatCustomerInfoSnapshot {
  if (!raw || typeof raw !== 'object') {
    return {
      activeEntitlementIds: [],
      nonSubscriptionProductIds: [],
      legacyEarnedPackIds: [],
    };
  }

  const activeEntitlementSet = new Set<string>(raw.activeEntitlementIds ?? []);
  if (raw.entitlements?.active && typeof raw.entitlements.active === 'object') {
    for (const key of Object.keys(raw.entitlements.active)) {
      if (raw.entitlements.active[key]) activeEntitlementSet.add(key);
    }
  }

  const nonSubSet = new Set<string>(raw.nonSubscriptionProductIds ?? []);
  for (const tx of raw.nonSubscriptionTransactions ?? []) {
    if (typeof tx?.productIdentifier === 'string' && tx.productIdentifier.trim()) {
      nonSubSet.add(tx.productIdentifier.trim());
    }
  }

  for (const subId of raw.activeSubscriptions ?? []) {
    const matched = findCatalogProductByStoreProductId(subId);
    if (matched?.entitlementId === BILLING_PROVIDER_CONTRACT.entitlementIds.seasonPass) {
      activeEntitlementSet.add(BILLING_PROVIDER_CONTRACT.entitlementIds.seasonPass);
    }
  }

  for (const purchasedId of raw.allPurchasedProductIdentifiers ?? []) {
    const matched = findCatalogProductByStoreProductId(purchasedId);
    if (matched?.id === 'hanok_key_lifetime') {
      nonSubSet.add(purchasedId);
    }
  }

  return {
    activeEntitlementIds: [...activeEntitlementSet],
    nonSubscriptionProductIds: [...nonSubSet],
    legacyEarnedPackIds: raw.legacyEarnedPackIds ?? [],
  };
}

export function deriveOwnedHanokProductIds(entitlements: EntitlementState): readonly HanokProductId[] {
  const owned: HanokProductId[] = [];
  if (entitlements.canPlayAllActs) owned.push('hanok_key_lifetime');
  if (entitlements.hasFullBgmCatalog) owned.push('four_seasons_pass_monthly');
  return owned;
}

function isUserCancelledError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { readonly userCancelled?: unknown; readonly code?: unknown };
  if (e.userCancelled === true) return true;
  if (typeof e.code === 'string' && /cancel/i.test(e.code)) return true;
  return false;
}

function canUsePreviewOverride(
  runtimeEnv: 'development' | 'test' | 'production',
  previewOverride: LocalPreviewOverride | null | undefined,
): previewOverride is LocalPreviewOverride {
  // Fail-closed: NEVER allow local preview unlock bypass in production!
  if (runtimeEnv === 'production') return false;
  return Boolean(previewOverride?.enabled && previewOverride.snapshot);
}

/**
 * Android Play Billing + iOS StoreKit 2 (optional RevenueCat SDK) 통합 브리지 생성.
 * - SDK 미설치·오프라인·스토어 미연결 시 예외 없이 우아한 한국어 폴백 상태를 반환한다.
 * - fail-closed: 프로덕션 런타임에서는 로컬 프리뷰 잠금해제 주입을 완전히 무시한다.
 */
export function createHanokBillingBridge(deps: BillingBridgeDependencies = {}): HanokBillingBridge {
  const platform = detectPlatform(deps.platform);
  const runtimeEnv = detectRuntimeEnv(deps.runtimeEnv);
  const checkOnline = deps.isOnline ?? (() => true);
  const checkStoreConnected = deps.isStoreConnected ?? (() => true);
  const loadSdk = deps.loadRevenueCatSdk ?? defaultLoadRevenueCatSdk;

  const freeTierEntitlements = (): EntitlementState => getEntitlementState({});

  const resolveSdkOrFallback = async (): Promise<
    | { readonly ready: true; readonly sdk: RevenueCatPurchasesLike; readonly backend: BillingBackendKind }
    | {
        readonly ready: false;
        readonly availability: Exclude<BillingAvailabilityStatus, 'ready'>;
        readonly backend: 'offline_fallback';
      }
  > => {
    if (!checkOnline()) {
      return { ready: false, availability: 'offline', backend: 'offline_fallback' };
    }
    if (!checkStoreConnected()) {
      return { ready: false, availability: 'store_disconnected', backend: 'offline_fallback' };
    }
    let sdk: RevenueCatPurchasesLike | null;
    try {
      sdk = loadSdk();
    } catch {
      sdk = null;
    }
    if (!sdk || typeof sdk.getCustomerInfo !== 'function') {
      return { ready: false, availability: 'sdk_missing', backend: 'offline_fallback' };
    }
    if (typeof sdk.isConfigured === 'function') {
      try {
        const configured = await sdk.isConfigured();
        if (!configured) {
          return { ready: false, availability: 'store_disconnected', backend: 'offline_fallback' };
        }
      } catch {
        return { ready: false, availability: 'store_disconnected', backend: 'offline_fallback' };
      }
    }
    const backend = resolveBackend(platform, true);
    if (backend === 'offline_fallback') {
      return { ready: false, availability: 'sdk_missing', backend: 'offline_fallback' };
    }
    return { ready: true, sdk, backend };
  };

  const getStatus = async (): Promise<BillingStatusSnapshot> => {
    if (canUsePreviewOverride(runtimeEnv, deps.previewOverride)) {
      const entitlements = mapRevenueCatCustomerInfo(deps.previewOverride.snapshot);
      return {
        available: true,
        availability: 'ready',
        backend: 'offline_fallback',
        platform,
        entitlements,
        ownedProductIds: deriveOwnedHanokProductIds(entitlements),
        messageKo: BILLING_FEEDBACK_KO.previewActive,
      };
    }

    const resolved = await resolveSdkOrFallback();
    if (!resolved.ready) {
      const entitlements = freeTierEntitlements();
      const messageKo =
        resolved.availability === 'offline'
          ? BILLING_FEEDBACK_KO.offline
          : resolved.availability === 'store_disconnected'
            ? BILLING_FEEDBACK_KO.storeDisconnected
            : BILLING_FEEDBACK_KO.sdkMissing;
      return {
        available: false,
        availability: resolved.availability,
        backend: resolved.backend,
        platform,
        entitlements,
        ownedProductIds: [],
        messageKo,
      };
    }

    try {
      const raw = await resolved.sdk.getCustomerInfo();
      const entitlements = mapRevenueCatCustomerInfo(normalizeRevenueCatCustomerInfo(raw));
      return {
        available: true,
        availability: 'ready',
        backend: resolved.backend,
        platform,
        entitlements,
        ownedProductIds: deriveOwnedHanokProductIds(entitlements),
        messageKo: BILLING_FEEDBACK_KO.ready,
      };
    } catch {
      const entitlements = freeTierEntitlements();
      return {
        available: false,
        availability: 'store_disconnected',
        backend: 'offline_fallback',
        platform,
        entitlements,
        ownedProductIds: [],
        messageKo: BILLING_FEEDBACK_KO.storeDisconnected,
      };
    }
  };

  const purchaseProduct = async (productId: HanokProductId): Promise<BillingActionResult> => {
    const resolved = await resolveSdkOrFallback();
    if (!resolved.ready) {
      const entitlements = freeTierEntitlements();
      const isOffline = resolved.availability === 'offline';
      return {
        ok: false,
        status: isOffline ? 'offline_fallback' : 'store_unavailable',
        backend: 'offline_fallback',
        entitlements,
        ownedProductIds: [],
        messageKo: isOffline
          ? BILLING_FEEDBACK_KO.offline
          : resolved.availability === 'store_disconnected'
            ? BILLING_FEEDBACK_KO.storeDisconnected
            : BILLING_FEEDBACK_KO.sdkMissing,
      };
    }

    if (typeof resolved.sdk.purchaseProduct !== 'function') {
      const entitlements = freeTierEntitlements();
      return {
        ok: false,
        status: 'store_unavailable',
        backend: 'offline_fallback',
        entitlements,
        ownedProductIds: [],
        messageKo: BILLING_FEEDBACK_KO.sdkMissing,
      };
    }

    try {
      const storeProductId = storeProductIdForPlatform(productId, platform);
      const res = await resolved.sdk.purchaseProduct(storeProductId);
      const rawInfo =
        res && typeof res === 'object' && 'customerInfo' in res && res.customerInfo
          ? res.customerInfo
          : (res as RevenueCatCustomerInfoRaw);
      const entitlements = mapRevenueCatCustomerInfo(normalizeRevenueCatCustomerInfo(rawInfo));
      const ownedProductIds = deriveOwnedHanokProductIds(entitlements);
      const verified = ownedProductIds.includes(productId);
      if (!verified) {
        return {
          ok: false,
          status: 'error',
          backend: resolved.backend,
          entitlements,
          ownedProductIds,
          messageKo: BILLING_FEEDBACK_KO.purchaseError,
        };
      }
      return {
        ok: true,
        status: 'purchased',
        backend: resolved.backend,
        entitlements,
        ownedProductIds,
        messageKo: BILLING_FEEDBACK_KO.purchaseSucceeded,
      };
    } catch (err) {
      const entitlements = freeTierEntitlements();
      if (isUserCancelledError(err)) {
        return {
          ok: false,
          status: 'cancelled',
          backend: resolved.backend,
          entitlements,
          ownedProductIds: [],
          messageKo: BILLING_FEEDBACK_KO.purchaseCancelled,
        };
      }
      return {
        ok: false,
        status: 'error',
        backend: resolved.backend,
        entitlements,
        ownedProductIds: [],
        messageKo: BILLING_FEEDBACK_KO.purchaseError,
      };
    }
  };

  const restorePurchases = async (): Promise<BillingActionResult> => {
    const resolved = await resolveSdkOrFallback();
    if (!resolved.ready) {
      const entitlements = freeTierEntitlements();
      const isOffline = resolved.availability === 'offline';
      return {
        ok: false,
        status: isOffline ? 'offline_fallback' : 'store_unavailable',
        backend: 'offline_fallback',
        entitlements,
        ownedProductIds: [],
        messageKo: isOffline
          ? BILLING_FEEDBACK_KO.restoreOffline
          : BILLING_FEEDBACK_KO.restoreUnavailable,
      };
    }

    if (typeof resolved.sdk.restorePurchases !== 'function') {
      const entitlements = freeTierEntitlements();
      return {
        ok: false,
        status: 'store_unavailable',
        backend: 'offline_fallback',
        entitlements,
        ownedProductIds: [],
        messageKo: BILLING_FEEDBACK_KO.restoreUnavailable,
      };
    }

    try {
      const rawInfo = await resolved.sdk.restorePurchases();
      const entitlements = mapRevenueCatCustomerInfo(normalizeRevenueCatCustomerInfo(rawInfo));
      const ownedProductIds = deriveOwnedHanokProductIds(entitlements);
      if (ownedProductIds.length === 0) {
        return {
          ok: false,
          status: 'no_purchases_to_restore',
          backend: resolved.backend,
          entitlements,
          ownedProductIds: [],
          messageKo: BILLING_FEEDBACK_KO.restoreEmpty,
        };
      }
      return {
        ok: true,
        status: 'restored',
        backend: resolved.backend,
        entitlements,
        ownedProductIds,
        messageKo: BILLING_FEEDBACK_KO.restoreSucceeded,
      };
    } catch {
      const entitlements = freeTierEntitlements();
      return {
        ok: false,
        status: 'error',
        backend: resolved.backend,
        entitlements,
        ownedProductIds: [],
        messageKo: BILLING_FEEDBACK_KO.restoreError,
      };
    }
  };

  return {
    contract: BILLING_PROVIDER_CONTRACT,
    getStatus,
    purchaseProduct,
    restorePurchases,
  };
}
