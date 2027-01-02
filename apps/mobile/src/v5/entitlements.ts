// v5.0 Single Source of Truth Entitlement Matrix & Cross-Platform Billing / Static CDN Contract
// - Android (Google Play Billing) + iOS (Apple StoreKit 2) unified via RevenueCat abstraction.
// - Cross-platform static CDN slots for on-demand BGM (.m4a) & seasonal packs (NO Android-only Play Asset Delivery).

import { V5_SKU_DISPLAY_NAMES_KO } from '../i18n/v5Copy';

export type FreeHanokZoneId = 'maru' | 'yard' | 'kitchen' | 'gate';
export type KeyHanokZoneId = 'sarang' | 'jars' | 'pond';
export type AnyHanokZoneId = FreeHanokZoneId | KeyHanokZoneId;

export const FREE_HANOK_ZONES: readonly FreeHanokZoneId[] = ['maru', 'yard', 'kitchen', 'gate'] as const;
export const KEY_HANOK_ZONES: readonly KeyHanokZoneId[] = ['sarang', 'jars', 'pond'] as const;

export type BillingStoreId = 'google_play_billing' | 'apple_storekit2';

export interface BillingProviderContract {
  readonly aggregator: 'revenuecat';
  readonly stores: readonly BillingStoreId[];
  readonly supportsGooglePlayBilling: true;
  readonly supportsStoreKit2: true;
  readonly entitlementIds: {
    readonly hanokKey: 'hanok_key';
    readonly seasonPass: 'season_pass';
  };
}

export const BILLING_PROVIDER_CONTRACT: BillingProviderContract = {
  aggregator: 'revenuecat',
  stores: ['google_play_billing', 'apple_storekit2'],
  supportsGooglePlayBilling: true,
  supportsStoreKit2: true,
  entitlementIds: {
    hanokKey: 'hanok_key',
    seasonPass: 'season_pass',
  },
} as const;

export interface V5ProductSku {
  readonly skuKey: string;
  readonly kind: 'non_consumable' | 'subscription' | 'consumable';
  readonly priceKrw: number;
  readonly playProductId: string;
  readonly appleStoreKit2ProductId: string;
  readonly displayNameKo: string;
}

export const V5_PRODUCT_SKUS: Readonly<Record<string, V5ProductSku>> = {
  hanok_key_lifetime: {
    skuKey: 'hanok_key_lifetime',
    kind: 'non_consumable',
    priceKrw: 4_900,
    playProductId: 'mongmange_v5_hanok_key_4900',
    appleStoreKit2ProductId: 'com.piousangel.mongmange.v5.hanok_key',
    displayNameKo: V5_SKU_DISPLAY_NAMES_KO.hanok_key_lifetime,
  },
  season_pass_monthly: {
    skuKey: 'season_pass_monthly',
    kind: 'subscription',
    priceKrw: 1_900,
    playProductId: 'mongmange_v5_season_pass_monthly',
    appleStoreKit2ProductId: 'com.piousangel.mongmange.v5.season_pass.monthly',
    displayNameKo: V5_SKU_DISPLAY_NAMES_KO.season_pass_monthly,
  },
  season_pass_annual: {
    skuKey: 'season_pass_annual',
    kind: 'subscription',
    priceKrw: 15_900,
    playProductId: 'mongmange_v5_season_pass_annual',
    appleStoreKit2ProductId: 'com.piousangel.mongmange.v5.season_pass.annual',
    displayNameKo: V5_SKU_DISPLAY_NAMES_KO.season_pass_annual,
  },
  cosmetic_micro_tier1: {
    skuKey: 'cosmetic_micro_tier1',
    kind: 'non_consumable',
    priceKrw: 1_100,
    playProductId: 'mongmange_v5_cosmetic_t1',
    appleStoreKit2ProductId: 'com.piousangel.mongmange.v5.cosmetic.t1',
    displayNameKo: V5_SKU_DISPLAY_NAMES_KO.cosmetic_micro_tier1,
  },
  special_ticket_consumable: {
    skuKey: 'special_ticket_consumable',
    kind: 'consumable',
    priceKrw: 2_200,
    playProductId: 'mongmange_v5_special_ticket',
    appleStoreKit2ProductId: 'com.piousangel.mongmange.v5.ticket.special',
    displayNameKo: V5_SKU_DISPLAY_NAMES_KO.special_ticket_consumable,
  },
} as const;

export interface OwnedSkusInput {
  readonly hanokKey?: boolean;
  readonly seasonPassActive?: boolean;
  readonly legacyEarnedPackIds?: readonly string[];
}

export interface EntitlementState {
  readonly freeZones: readonly FreeHanokZoneId[];
  readonly keyUnlockedZones: readonly KeyHanokZoneId[];
  readonly canEnterSarangCore: boolean;
  readonly canDecorateSarang: boolean;
  readonly canPlayAllActs: boolean;
  readonly canUseMultiWeatherMixer: boolean;
  readonly hasFullBgmCatalog: boolean;
  readonly bgmTrackLimit: number;
  readonly maxCustomRoutines: number;
  readonly bagSlots: number;
  readonly retainedMonthlyPackIds: readonly string[];
  readonly retainedMonthlyPacksReadOnly: boolean;
  readonly cloudOsBackupEligible: boolean;
}

function dedupePackIds(ids: readonly string[] | undefined): readonly string[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (typeof id !== 'string') continue;
    const trimmed = id.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

export function getEntitlementState(ownedSkus: OwnedSkusInput = {}): EntitlementState {
  const hasKey = Boolean(ownedSkus.hanokKey);
  const hasPass = Boolean(ownedSkus.seasonPassActive);
  const retainedMonthlyPackIds = dedupePackIds(ownedSkus.legacyEarnedPackIds);

  return {
    freeZones: [...FREE_HANOK_ZONES],
    keyUnlockedZones: hasKey ? [...KEY_HANOK_ZONES] : [],
    // Free tier ALWAYS includes Sarang core: focus timer, 3 free BGM tracks, Act I storybook
    canEnterSarangCore: true,
    canDecorateSarang: hasKey,
    canPlayAllActs: hasKey,
    // Season pass works independently even WITHOUT Hanok Key
    canUseMultiWeatherMixer: hasPass,
    hasFullBgmCatalog: hasPass,
    bgmTrackLimit: hasPass ? 8 : 3,
    maxCustomRoutines: 3,
    bagSlots: hasKey ? 16 : 6,
    retainedMonthlyPackIds,
    retainedMonthlyPacksReadOnly: !hasPass && retainedMonthlyPackIds.length > 0,
    cloudOsBackupEligible: true,
  };
}

export interface RevenueCatCustomerInfoSnapshot {
  readonly activeEntitlementIds?: readonly string[];
  readonly nonSubscriptionProductIds?: readonly string[];
  readonly legacyEarnedPackIds?: readonly string[];
}

export function mapRevenueCatCustomerInfo(snapshot: RevenueCatCustomerInfoSnapshot): EntitlementState {
  const activeEntitlements = new Set(snapshot.activeEntitlementIds ?? []);
  const nonSubs = new Set(snapshot.nonSubscriptionProductIds ?? []);
  const keySku = V5_PRODUCT_SKUS.hanok_key_lifetime;
  const hanokKey =
    activeEntitlements.has(BILLING_PROVIDER_CONTRACT.entitlementIds.hanokKey) ||
    nonSubs.has(keySku.playProductId) ||
    nonSubs.has(keySku.appleStoreKit2ProductId);
  const seasonPassActive = activeEntitlements.has(BILLING_PROVIDER_CONTRACT.entitlementIds.seasonPass);

  return getEntitlementState({
    hanokKey,
    seasonPassActive,
    legacyEarnedPackIds: snapshot.legacyEarnedPackIds,
  });
}

export interface BillingStoreAdapter {
  readonly store: BillingStoreId;
  readonly getCustomerInfo: () => Promise<RevenueCatCustomerInfoSnapshot>;
  readonly purchaseSku: (skuKey: keyof typeof V5_PRODUCT_SKUS) => Promise<RevenueCatCustomerInfoSnapshot>;
  readonly restorePurchases: () => Promise<RevenueCatCustomerInfoSnapshot>;
}

export interface StaticCdnPackSlot {
  readonly packId: string;
  readonly kind: 'bgm_bundle' | 'seasonal_zones';
  readonly manifestPath: string;
  readonly estimatedSizeMb: number;
  readonly requiresEntitlement: 'none' | 'hanok_key' | 'season_pass';
}

export const V5_STATIC_CDN_SLOTS = {
  deliveryStrategy: 'cross-platform-static-cdn' as const,
  usesPlayAssetDelivery: false as const,
  manifestVersion: 'v5.0-cdn-1' as const,
  baseUrl: 'https://cdn.mongmang.ink/v5/packs',
  audioCodec: 'aac-lc' as const,
  audioExtension: '.m4a' as const,
  packs: [
    {
      packId: 'mungsil-bgm-season-pack',
      kind: 'bgm_bundle',
      manifestPath: '/bgm/v5-mungsil-ost-manifest.json',
      estimatedSizeMb: 4.95,
      requiresEntitlement: 'season_pass',
    },
    {
      packId: 'hanok-3zones-seasonal-art',
      kind: 'seasonal_zones',
      manifestPath: '/zones/v5-seasonal-art-manifest.json',
      estimatedSizeMb: 18.0,
      requiresEntitlement: 'hanok_key',
    },
  ] as readonly StaticCdnPackSlot[],
} as const;
