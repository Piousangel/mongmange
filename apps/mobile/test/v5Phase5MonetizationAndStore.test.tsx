// Phase 5 Session 2: 감성 수익화(한옥 열쇠 ₩4,900 · 사계절 패스 ₩1,900/월) & 양 스토어 심사 100% 마감 검증
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { scanSource } from '../../../scripts/check-zero-dev-chrome.mjs';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('react-native', () => {
  const renderEl =
    (tag: string) =>
    ({ children, testID, accessibilityLabel, accessibilityRole }: Record<string, unknown>) =>
      React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'aria-label': accessibilityLabel as string | undefined,
          role: accessibilityRole as string | undefined,
        },
        children as React.ReactNode,
      );
  return {
    Linking: { openURL: vi.fn(async () => true) },
    Platform: { OS: 'ios', select: (m: Record<string, unknown>) => m.ios ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: renderEl('div'),
    StyleSheet: {
      create: <T,>(s: T) => s,
    },
    Text: renderEl('span'),
    View: renderEl('div'),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));

import { getEntitlementState } from '../src/v5/entitlements';
import { containsObscureHanja } from '../src/v5/lexicon';
import {
  LEGAL_LINKS,
  LEGAL_OFFLINE_DOCUMENTS,
  LegalInfoModal,
  openLegalUrl,
} from '../src/v5/legal';
import {
  BILLING_FEEDBACK_KO,
  FREE_FOREVER_FEATURES,
  HANOK_MONETIZATION_CATALOG,
  HANOK_PRODUCT_BY_ID,
  HANOK_STORE_DISCLOSURE_KO,
  HanokPassPreviewSheet,
  createHanokBillingBridge,
  findCatalogProductByStoreProductId,
  isFreeForeverFeature,
  type RevenueCatPurchasesLike,
} from '../src/v5/monetization';

const MOBILE_ROOT = path.resolve(__dirname, '..');

describe('Phase 5 Monetization Catalog & Forever-Free Guardrails', () => {
  it('defines ₩4,900 Hanok Key (lifetime) and ₩1,900/mo Four Seasons Pass with Play + StoreKit 2 SKUs', () => {
    expect(HANOK_MONETIZATION_CATALOG).toHaveLength(2);
    expect(Object.isFrozen(HANOK_MONETIZATION_CATALOG)).toBe(true);

    const key = HANOK_PRODUCT_BY_ID.hanok_key_lifetime;
    expect(key.priceKrw).toBe(4_900);
    expect(key.priceDisplayKo).toBe('₩4,900');
    expect(key.kind).toBe('non_consumable');
    expect(key.autoRenewing).toBe(false);
    expect(key.playProductId).toBe('mongmange_v5_hanok_key_4900');
    expect(key.appleStoreKit2ProductId).toBe('com.piousangel.mongmange.v5.hanok_key');

    const pass = HANOK_PRODUCT_BY_ID.four_seasons_pass_monthly;
    expect(pass.priceKrw).toBe(1_900);
    expect(pass.priceDisplayKo).toBe('₩1,900/월');
    expect(pass.kind).toBe('subscription');
    expect(pass.autoRenewing).toBe(true);
    expect(pass.subscriptionPeriodIso).toBe('P1M');
    expect(pass.playProductId).toBe('mongmange_v5_season_pass_monthly');
    expect(pass.appleStoreKit2ProductId).toBe('com.piousangel.mongmange.v5.season_pass.monthly');

    expect(findCatalogProductByStoreProductId(key.appleStoreKit2ProductId)?.id).toBe('hanok_key_lifetime');
    expect(findCatalogProductByStoreProductId(pass.playProductId)?.id).toBe('four_seasons_pass_monthly');
  });

  it('locks FREE_FOREVER_FEATURES as immutable 100% forever-free core scope with zero obscure Hanja or dark patterns', () => {
    expect(Object.isFrozen(FREE_FOREVER_FEATURES)).toBe(true);
    const ids = FREE_FOREVER_FEATURES.map((f) => f.id);
    expect(ids).toEqual([
      'sarang_focus_timer',
      'free_hanok_bgm_3',
      'act1_story_experience',
      'maru_daily_care',
    ]);
    for (const feat of FREE_FOREVER_FEATURES) {
      expect(Object.isFrozen(feat)).toBe(true);
      expect(feat.requiresPayment).toBe(false);
      expect(feat.guaranteedForeverFree).toBe(true);
      expect(isFreeForeverFeature(feat.id)).toBe(true);
      expect(containsObscureHanja(feat.titleKo)).toBe(false);
      expect(containsObscureHanja(feat.descriptionKo)).toBe(false);
    }

    const allCopy = [
      ...Object.values(HANOK_STORE_DISCLOSURE_KO),
      ...HANOK_MONETIZATION_CATALOG.flatMap((p) => [p.titleKo, p.subtitleKo, p.summaryKo, ...p.benefitsKo]),
    ].join('\n');
    expect(containsObscureHanja(allCopy)).toBe(false);
    // 0% countdown / urgency / dark-pattern copy
    expect(allCopy).not.toMatch(/마감\s*임박|오늘만|남은\s*시간|카운트다운|지금\s*안\s*사면|할인\s*종료/);
  });
});

describe('Phase 5 Cross-Platform Billing Bridge (Play Billing + StoreKit 2 + Offline Fallback)', () => {
  it('falls back gracefully without crashing when SDK is missing, network is offline, or store is disconnected (fail-closed)', async () => {
    const missingBridge = createHanokBillingBridge({
      platform: 'ios',
      runtimeEnv: 'production',
      loadRevenueCatSdk: () => null,
    });
    const missingStatus = await missingBridge.getStatus();
    expect(missingStatus.available).toBe(false);
    expect(missingStatus.availability).toBe('sdk_missing');
    expect(missingStatus.backend).toBe('offline_fallback');
    expect(missingStatus.entitlements.canPlayAllActs).toBe(false);
    expect(missingStatus.entitlements.hasFullBgmCatalog).toBe(false);
    expect(missingStatus.entitlements.canEnterSarangCore).toBe(true);
    expect(missingStatus.messageKo).toBe(BILLING_FEEDBACK_KO.sdkMissing);

    const missingBuy = await missingBridge.purchaseProduct('hanok_key_lifetime');
    expect(missingBuy.ok).toBe(false);
    expect(missingBuy.status).toBe('store_unavailable');
    expect(missingBuy.entitlements.canPlayAllActs).toBe(false);

    const offlineBridge = createHanokBillingBridge({
      platform: 'android',
      runtimeEnv: 'production',
      isOnline: () => false,
      loadRevenueCatSdk: () => null,
    });
    const offlineStatus = await offlineBridge.getStatus();
    expect(offlineStatus.availability).toBe('offline');
    expect(offlineStatus.messageKo).toContain('오프라인');

    const offlineBuy = await offlineBridge.purchaseProduct('four_seasons_pass_monthly');
    expect(offlineBuy.ok).toBe(false);
    expect(offlineBuy.status).toBe('offline_fallback');
    expect(offlineBuy.entitlements.hasFullBgmCatalog).toBe(false);

    const offlineRestore = await offlineBridge.restorePurchases();
    expect(offlineRestore.ok).toBe(false);
    expect(offlineRestore.status).toBe('offline_fallback');
    expect(offlineRestore.messageKo).toBe(BILLING_FEEDBACK_KO.restoreOffline);
  });

  it('supports iOS StoreKit 2 & Android Play Billing purchase and Apple 3.1.1 restorePurchases (restored / empty / cancel / error)', async () => {
    const purchasedStoreIds: string[] = [];
    const mockIosSdk: RevenueCatPurchasesLike = {
      isConfigured: () => true,
      getCustomerInfo: async () => ({ activeEntitlementIds: [], nonSubscriptionProductIds: [] }),
      purchaseProduct: async (storeId: string) => {
        purchasedStoreIds.push(storeId);
        return {
          customerInfo: {
            entitlements: { active: { hanok_key: { isActive: true } } },
            nonSubscriptionTransactions: [{ productIdentifier: storeId }],
          },
        };
      },
      restorePurchases: async () => ({
        entitlements: { active: { hanok_key: { isActive: true }, season_pass: { isActive: true } } },
      }),
    };

    const iosBridge = createHanokBillingBridge({
      platform: 'ios',
      runtimeEnv: 'production',
      isOnline: () => true,
      loadRevenueCatSdk: () => mockIosSdk,
    });
    const buyIos = await iosBridge.purchaseProduct('hanok_key_lifetime');
    expect(buyIos.ok).toBe(true);
    expect(buyIos.status).toBe('purchased');
    expect(buyIos.backend).toBe('revenuecat_storekit2');
    expect(buyIos.entitlements.canPlayAllActs).toBe(true);
    expect(purchasedStoreIds).toEqual(['com.piousangel.mongmange.v5.hanok_key']);

    const restored = await iosBridge.restorePurchases();
    expect(restored.ok).toBe(true);
    expect(restored.status).toBe('restored');
    expect(restored.ownedProductIds).toEqual(['hanok_key_lifetime', 'four_seasons_pass_monthly']);
    expect(restored.messageKo).toBe(BILLING_FEEDBACK_KO.restoreSucceeded);

    // Empty restore (Apple 3.1.1 clear feedback)
    const emptyAndroidSdk: RevenueCatPurchasesLike = {
      isConfigured: () => true,
      getCustomerInfo: async () => ({ activeEntitlementIds: [] }),
      purchaseProduct: async () => {
        throw { userCancelled: true };
      },
      restorePurchases: async () => ({ activeEntitlementIds: [], nonSubscriptionProductIds: [] }),
    };
    const androidBridge = createHanokBillingBridge({
      platform: 'android',
      runtimeEnv: 'production',
      loadRevenueCatSdk: () => emptyAndroidSdk,
    });
    const cancelled = await androidBridge.purchaseProduct('four_seasons_pass_monthly');
    expect(cancelled.ok).toBe(false);
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.backend).toBe('revenuecat_play_billing');
    expect(cancelled.messageKo).toBe(BILLING_FEEDBACK_KO.purchaseCancelled);

    const emptyRestore = await androidBridge.restorePurchases();
    expect(emptyRestore.ok).toBe(false);
    expect(emptyRestore.status).toBe('no_purchases_to_restore');
    expect(emptyRestore.messageKo).toBe(BILLING_FEEDBACK_KO.restoreEmpty);
  });

  it('enforces fail-closed security: local preview DI works in test/dev but is strictly ignored in production', async () => {
    const previewInput = {
      enabled: true,
      snapshot: { activeEntitlementIds: ['hanok_key', 'season_pass'] },
    };

    const testBridge = createHanokBillingBridge({
      platform: 'ios',
      runtimeEnv: 'test',
      loadRevenueCatSdk: () => null,
      previewOverride: previewInput,
    });
    const testStatus = await testBridge.getStatus();
    expect(testStatus.entitlements.canPlayAllActs).toBe(true);
    expect(testStatus.entitlements.hasFullBgmCatalog).toBe(true);

    const prodBridge = createHanokBillingBridge({
      platform: 'ios',
      runtimeEnv: 'production',
      loadRevenueCatSdk: () => null,
      previewOverride: previewInput,
    });
    const prodStatus = await prodBridge.getStatus();
    expect(prodStatus.available).toBe(false);
    expect(prodStatus.entitlements.canPlayAllActs).toBe(false);
    expect(prodStatus.entitlements.hasFullBgmCatalog).toBe(false);
    expect(prodStatus.ownedProductIds).toEqual([]);
  });
});

describe('Phase 5 HanokPassPreviewSheet & LegalInfoModal Render Compliance', () => {
  it('renders HanokPassPreviewSheet with both SKUs, forever-free promise, Apple 3.1.1 restore button, 3.1.2 renewal notice, and legal buttons', () => {
    const html = renderToStaticMarkup(
      React.createElement(HanokPassPreviewSheet, {
        visible: true,
        entitlements: getEntitlementState({}),
        onClose: () => {},
      }),
    );
    expect(html).toContain('data-testid="hanok-pass-preview-sheet"');
    expect(html).toContain('data-testid="hanok-pass-free-forever"');
    expect(html).toContain('사랑방 집중 타이머');
    expect(html).toContain('무료 한옥 배경음악 3곡');
    expect(html).toContain('1막(Act I) 기본 체험');
    expect(html).toContain('대청마루 쓰다듬기 · 일상 교감');
    expect(html).toContain('data-testid="hanok-product-hanok_key_lifetime"');
    expect(html).toContain('₩4,900');
    expect(html).toContain('data-testid="hanok-product-four_seasons_pass_monthly"');
    expect(html).toContain('₩1,900/월');
    expect(html).toContain('data-testid="hanok-pass-restore-btn"');
    expect(html).toContain('구매 복원');
    expect(html).toContain('data-testid="hanok-pass-renewal-disclosure"');
    expect(html).toContain('App Store');
    expect(html).toContain('Google Play');
    expect(html).toContain('24시간 전');
    expect(html).toContain('data-testid="hanok-pass-terms-btn"');
    expect(html).toContain('data-testid="hanok-pass-privacy-btn"');
    expect(html).toContain('무료로 천천히 함께할게요');
  });

  it('renders LegalInfoModal offline summaries for terms and privacy and opens official URLs safely', async () => {
    expect(LEGAL_LINKS.termsUrl).toBe('https://mongmang.ink/terms');
    expect(LEGAL_LINKS.privacyUrl).toBe('https://mongmang.ink/privacy');
    expect(LEGAL_OFFLINE_DOCUMENTS.terms.clauses.length).toBeGreaterThanOrEqual(4);
    expect(LEGAL_OFFLINE_DOCUMENTS.privacy.clauses.length).toBeGreaterThanOrEqual(4);

    const termsHtml = renderToStaticMarkup(
      React.createElement(LegalInfoModal, {
        visible: true,
        initialTab: 'terms',
        onClose: () => {},
      }),
    );
    expect(termsHtml).toContain('data-testid="legal-info-modal"');
    expect(termsHtml).toContain('https://mongmang.ink/terms');
    expect(termsHtml).toContain('구독 자동 갱신 및 해지');
    expect(termsHtml).toContain('환불 및 구매 복원');

    const privacyHtml = renderToStaticMarkup(
      React.createElement(LegalInfoModal, {
        visible: true,
        initialTab: 'privacy',
        onClose: () => {},
      }),
    );
    expect(privacyHtml).toContain('https://mongmang.ink/privacy');
    expect(privacyHtml).toContain('수집 항목 최소화');
    expect(privacyHtml).toContain('hello@mongmang.ink');

    const openedOk = await openLegalUrl(LEGAL_LINKS.termsUrl, async () => true);
    expect(openedOk.opened).toBe(true);

    const blockedUnsafe = await openLegalUrl('javascript:alert(1)', async () => true);
    expect(blockedUnsafe.opened).toBe(false);

    const offlineFail = await openLegalUrl(LEGAL_LINKS.privacyUrl, async () => {
      throw new Error('offline');
    });
    expect(offlineFail.opened).toBe(false);
    expect(offlineFail.feedbackKo).toContain(LEGAL_LINKS.privacyUrl);
  });
});

describe('Phase 5 Native Store Compliance (withIosStoreCompliance + app.json + plutil -lint)', () => {
  const req = createRequire(import.meta.url);
  const appJson = JSON.parse(readFileSync(path.join(MOBILE_ROOT, 'app.json'), 'utf8')) as {
    expo: {
      name: string;
      ios: {
        infoPlist: { UIBackgroundModes?: string[]; ITSAppUsesNonExemptEncryption?: boolean };
        privacyManifests: {
          NSPrivacyTracking: boolean;
          NSPrivacyTrackingDomains: string[];
          NSPrivacyCollectedDataTypes: unknown[];
          NSPrivacyAccessedAPITypes: Array<{
            NSPrivacyAccessedAPIType: string;
            NSPrivacyAccessedAPITypeReasons: string[];
          }>;
        };
      };
      android: Record<string, unknown>;
      plugins: unknown[];
    };
  };

  type CompliancePlugin = ((c: Record<string, unknown>) => {
    ios: {
      infoPlist: Record<string, unknown>;
      privacyManifests: Record<string, unknown>;
    };
    mods?: {
      ios?: {
        infoPlist?: (arg: Record<string, unknown>) => Promise<{ modResults: Record<string, unknown> }>;
        dangerous?: (arg: Record<string, unknown>) => Promise<unknown>;
      };
    };
  }) & {
    _test: {
      buildPrivacyManifestXml: (m: Record<string, unknown>) => string;
      parsePrivacyManifestXml: (xml: string) => Record<string, unknown>;
      verifyAndroidEdgeToEdgeConfig: (c: Record<string, unknown>) => boolean;
    };
  };

  const withIosStoreCompliance = req('../plugins/withIosStoreCompliance.js') as CompliancePlugin;

  it('registers ./plugins/withIosStoreCompliance in app.json while preserving existing plugins and Info.plist keys', () => {
    const { expo } = appJson;
    expect(expo.plugins).toContain('./plugins/withIosStoreCompliance');
    expect(expo.plugins).toContainEqual(['./plugins/withSelfHostedUpdates', { ready: false }]);
    expect(expo.plugins).toContainEqual(['./plugins/withBrandSplash', { backgroundColor: '#4D372A' }]);

    expect(expo.ios.infoPlist.UIBackgroundModes).toContain('audio');
    expect(expo.ios.infoPlist.ITSAppUsesNonExemptEncryption).toBe(false);

    expect(expo.ios.privacyManifests.NSPrivacyTracking).toBe(false);
    expect(expo.ios.privacyManifests.NSPrivacyTrackingDomains).toEqual([]);
    expect(expo.ios.privacyManifests.NSPrivacyCollectedDataTypes).toEqual([]);

    const apiMap = new Map(
      expo.ios.privacyManifests.NSPrivacyAccessedAPITypes.map((e) => [
        e.NSPrivacyAccessedAPIType,
        e.NSPrivacyAccessedAPITypeReasons,
      ]),
    );
    expect(apiMap.get('NSPrivacyAccessedAPICategoryUserDefaults')).toEqual(
      expect.arrayContaining(['CA92.1', '1C8F.1']),
    );
    expect(apiMap.get('NSPrivacyAccessedAPICategoryFileTimestamp')).toContain('C617.1');
    expect(apiMap.get('NSPrivacyAccessedAPICategorySystemBootTime')).toContain('35F9.1');
    expect(apiMap.get('NSPrivacyAccessedAPICategoryDiskSpace')).toContain('E174.1');

    // Android 15 Edge-to-Edge compatibility preserved
    expect(withIosStoreCompliance._test.verifyAndroidEdgeToEdgeConfig(expo)).toBe(true);
    expect(() =>
      withIosStoreCompliance._test.verifyAndroidEdgeToEdgeConfig({
        android: { edgeToEdgeEnabled: false },
      }),
    ).toThrow(/Edge-to-Edge/);
  });

  it('generates and idempotently merges PrivacyInfo.xcprivacy XML passing plutil -lint and updates iOS Info.plist', async () => {
    const out = withIosStoreCompliance(JSON.parse(JSON.stringify(appJson.expo)) as Record<string, unknown>);
    const tmpIos = mkdtempSync(path.join(tmpdir(), 'mong-ios-compliance-'));
    try {
      const baseReq = {
        projectRoot: MOBILE_ROOT,
        platformProjectRoot: tmpIos,
        projectName: 'mongmangE',
        platform: 'ios',
        introspect: false,
      };

      // Info.plist mod adds audio + ITSAppUsesNonExemptEncryption=false without duplicating
      const plistResult = await out.mods!.ios!.infoPlist!({
        ...out,
        modResults: { UIBackgroundModes: ['audio', 'fetch'] },
        modRequest: { ...baseReq, modName: 'infoPlist' },
      });
      expect(plistResult.modResults.ITSAppUsesNonExemptEncryption).toBe(false);
      expect(plistResult.modResults.UIBackgroundModes).toEqual(['audio', 'fetch']);

      // Dangerous mod writes PrivacyInfo.xcprivacy twice (idempotency check)
      await out.mods!.ios!.dangerous!({
        ...out,
        modResults: {},
        modRequest: { ...baseReq, modName: 'dangerous' },
      });
      await out.mods!.ios!.dangerous!({
        ...out,
        modResults: {},
        modRequest: { ...baseReq, modName: 'dangerous' },
      });

      const privacyPath = path.join(tmpIos, 'mongmangE', 'PrivacyInfo.xcprivacy');
      expect(existsSync(privacyPath)).toBe(true);
      const xml = readFileSync(privacyPath, 'utf8');
      expect(xml).toContain('<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"');
      expect(xml).toContain('<key>NSPrivacyTracking</key>');
      expect(xml).toContain('<false/>');
      expect(xml).toContain('<string>NSPrivacyAccessedAPICategoryUserDefaults</string>');
      expect(xml).toContain('<string>CA92.1</string>');
      expect(xml).toContain('<string>1C8F.1</string>');
      expect(xml).toContain('<string>NSPrivacyAccessedAPICategoryFileTimestamp</string>');
      expect(xml).toContain('<string>C617.1</string>');
      expect(xml).toContain('<string>NSPrivacyAccessedAPICategorySystemBootTime</string>');
      expect(xml).toContain('<string>35F9.1</string>');
      expect(xml).toContain('<string>NSPrivacyAccessedAPICategoryDiskSpace</string>');
      expect(xml).toContain('<string>E174.1</string>');
      // Idempotency: each API category appears exactly once
      expect(xml.match(/NSPrivacyAccessedAPICategoryUserDefaults/g)).toHaveLength(1);
      expect(xml.match(/NSPrivacyAccessedAPICategoryFileTimestamp/g)).toHaveLength(1);
      expect(xml.match(/NSPrivacyAccessedAPICategorySystemBootTime/g)).toHaveLength(1);
      expect(xml.match(/NSPrivacyAccessedAPICategoryDiskSpace/g)).toHaveLength(1);

      if (process.platform === 'darwin') {
        const lintOut = execFileSync('plutil', ['-lint', privacyPath], { encoding: 'utf8' });
        expect(lintOut).toContain('OK');
      }
    } finally {
      rmSync(tmpIos, { recursive: true, force: true });
    }
  });

  it('has 0 Zero-Developer-Chrome hits and 0 PRIVATE KEY secrets across all Phase 5 files', () => {
    const newFiles = [
      'src/v5/monetization/hanokCatalog.ts',
      'src/v5/monetization/billingBridge.ts',
      'src/v5/monetization/HanokPassPreviewSheet.tsx',
      'src/v5/monetization/index.ts',
      'src/v5/legal/legalLinks.ts',
      'src/v5/legal/LegalInfoModal.tsx',
      'src/v5/legal/index.ts',
      'plugins/withIosStoreCompliance.js',
    ];
    for (const rel of newFiles) {
      const full = path.join(MOBILE_ROOT, rel);
      const src = readFileSync(full, 'utf8');
      expect(scanSource(full, src), rel).toEqual([]);
      expect(src, rel).not.toMatch(/PRIVATE KEY/);
    }
  });
});
