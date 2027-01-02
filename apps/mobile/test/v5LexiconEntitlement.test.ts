import { describe, expect, it } from 'vitest';
import {
  BANNED_OBSCURE_HANJA_TERMS,
  HANOK_LEXICON,
  containsObscureHanja,
  normalizeToEasyKorean,
} from '../src/v5/lexicon';
import {
  BILLING_PROVIDER_CONTRACT,
  V5_PRODUCT_SKUS,
  V5_STATIC_CDN_SLOTS,
  getEntitlementState,
  mapRevenueCatCustomerInfo,
} from '../src/v5/entitlements';

describe('v5.0 Task 2 — Easy Korean Lexicon & Unified Entitlement Truth Table', () => {
  it('replaces all obscure Hanja terms with everyday warm Korean and contains zero Hanja characters', () => {
    expect(HANOK_LEXICON.studyRoom).toBe('사랑방');
    expect(HANOK_LEXICON.memorySeal).toBe('기억 도장');
    expect(HANOK_LEXICON.eavesRain).toBe('처마 끝 비');
    expect(HANOK_LEXICON.winterClear).toBe('겨울 맑음');
    expect(HANOK_LEXICON.warmHearth).toBe('따뜻한 아궁이');
    expect(HANOK_LEXICON.fiveFriends).toBe('다섯 친구');
    expect(HANOK_LEXICON.snacksAndTea).toBe('간식 · 차');
    expect(HANOK_LEXICON.outingJourney).toBe('나들이 · 여행길');

    const cjkIdeographRe = /[\u4E00-\u9FFF]/;
    for (const [key, value] of Object.entries(HANOK_LEXICON)) {
      expect(value.length, `${key} should be non-empty`).toBeGreaterThan(0);
      expect(cjkIdeographRe.test(value), `${key} must contain 0 Hanja ideographs`).toBe(false);
      expect(containsObscureHanja(value), `${key} must contain 0 banned terms`).toBe(false);
    }

    for (const banned of BANNED_OBSCURE_HANJA_TERMS) {
      expect(containsObscureHanja(banned)).toBe(true);
    }

    expect(normalizeToEasyKorean('서실에서 낙관을 찍고 다과를 나눠요')).toBe(
      '사랑방에서 기억 도장을 찍고 간식 · 차를 나눠요',
    );
  });

  it('grants free tier 4 zones + Sarang core (timer, 3 BGM, Act I) without full acts or multi-mixer', () => {
    const ent = getEntitlementState({});
    expect(ent.freeZones).toEqual(['maru', 'yard', 'kitchen', 'gate']);
    expect(ent.keyUnlockedZones).toEqual([]);
    expect(ent.canEnterSarangCore).toBe(true);
    expect(ent.canDecorateSarang).toBe(false);
    expect(ent.canPlayAllActs).toBe(false);
    expect(ent.canUseMultiWeatherMixer).toBe(false);
    expect(ent.bgmTrackLimit).toBe(3);
    expect(ent.maxCustomRoutines).toBe(3);
    expect(ent.bagSlots).toBe(6);
    expect(ent.retainedMonthlyPackIds).toEqual([]);
  });

  it('grants ₩4,900 Hanok Key full access to sarang decorating, jars, pond, Acts II–IV, and expanded bag', () => {
    const ent = getEntitlementState({ hanokKey: true });
    expect(ent.freeZones).toEqual(['maru', 'yard', 'kitchen', 'gate']);
    expect(ent.keyUnlockedZones).toEqual(['sarang', 'jars', 'pond']);
    expect(ent.canEnterSarangCore).toBe(true);
    expect(ent.canDecorateSarang).toBe(true);
    expect(ent.canPlayAllActs).toBe(true);
    expect(ent.canUseMultiWeatherMixer).toBe(false);
    expect(ent.bagSlots).toBeGreaterThan(6);
    expect(V5_PRODUCT_SKUS.hanok_key_lifetime.priceKrw).toBe(4_900);
  });

  it('allows ₩1,900/mo Season Pass independently WITHOUT Hanok Key and preserves earned packs read-only on lapse', () => {
    const passOnly = getEntitlementState({
      hanokKey: false,
      seasonPassActive: true,
      legacyEarnedPackIds: ['2027-01-winter', '2027-02-plum'],
    });
    expect(passOnly.keyUnlockedZones).toEqual([]);
    expect(passOnly.canPlayAllActs).toBe(false);
    expect(passOnly.canEnterSarangCore).toBe(true);
    expect(passOnly.canUseMultiWeatherMixer).toBe(true);
    expect(passOnly.hasFullBgmCatalog).toBe(true);
    expect(passOnly.bgmTrackLimit).toBeGreaterThanOrEqual(6);
    expect(passOnly.retainedMonthlyPackIds).toEqual(['2027-01-winter', '2027-02-plum']);

    const lapsed = getEntitlementState({
      hanokKey: false,
      seasonPassActive: false,
      legacyEarnedPackIds: ['2027-01-winter', '2027-02-plum'],
    });
    expect(lapsed.canUseMultiWeatherMixer).toBe(false);
    expect(lapsed.retainedMonthlyPackIds).toEqual(['2027-01-winter', '2027-02-plum']);
    expect(lapsed.retainedMonthlyPacksReadOnly).toBe(true);
    expect(V5_PRODUCT_SKUS.season_pass_monthly.priceKrw).toBe(1_900);
    expect(V5_PRODUCT_SKUS.season_pass_annual.priceKrw).toBe(15_900);
  });

  it('defines RevenueCat unified billing contract (Google Play Billing + Apple StoreKit 2) and cross-platform static CDN slots', () => {
    expect(BILLING_PROVIDER_CONTRACT.aggregator).toBe('revenuecat');
    expect(BILLING_PROVIDER_CONTRACT.stores).toEqual(['google_play_billing', 'apple_storekit2']);
    expect(BILLING_PROVIDER_CONTRACT.supportsStoreKit2).toBe(true);
    expect(BILLING_PROVIDER_CONTRACT.supportsGooglePlayBilling).toBe(true);

    for (const sku of Object.values(V5_PRODUCT_SKUS)) {
      expect(sku.playProductId.length).toBeGreaterThan(0);
      expect(sku.appleStoreKit2ProductId.length).toBeGreaterThan(0);
    }

    const mapped = mapRevenueCatCustomerInfo({
      activeEntitlementIds: ['season_pass'],
      nonSubscriptionProductIds: [V5_PRODUCT_SKUS.hanok_key_lifetime.appleStoreKit2ProductId],
      legacyEarnedPackIds: ['2027-01-winter'],
    });
    expect(mapped.canPlayAllActs).toBe(true);
    expect(mapped.canUseMultiWeatherMixer).toBe(true);
    expect(mapped.retainedMonthlyPackIds).toEqual(['2027-01-winter']);

    // Cross-platform static CDN only — NO Android-only Play Asset Delivery
    expect(V5_STATIC_CDN_SLOTS.deliveryStrategy).toBe('cross-platform-static-cdn');
    expect(V5_STATIC_CDN_SLOTS.usesPlayAssetDelivery).toBe(false);
    expect(V5_STATIC_CDN_SLOTS.audioCodec).toBe('aac-lc');
    expect(V5_STATIC_CDN_SLOTS.audioExtension).toBe('.m4a');
    expect(V5_STATIC_CDN_SLOTS.packs.length).toBeGreaterThanOrEqual(2);
  });
});
