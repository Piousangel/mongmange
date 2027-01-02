// v5.0 Phase 5 감성 수익화 프리뷰 시트 (한옥 열쇠 ₩4,900 · 사계절 패스 ₩1,900/월)
// - 강압·카운트다운·다크패턴 0%, 따뜻한 한지 카드 스타일
// - 영구 무료 범위(FREE_FOREVER_FEATURES) + 구매 복원(Apple 3.1.1) + 자동갱신/해지 고지(Apple 3.1.2) + 약관/개인정보 모달 연동
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeInsetsSafe } from '../components/safeAreaSafe';
import type { EntitlementState } from '../entitlements';
import { LegalInfoModal, type LegalDocumentTab } from '../legal/LegalInfoModal';
import {
  createHanokBillingBridge,
  type BillingActionResult,
  type HanokBillingBridge,
} from './billingBridge';
import {
  FREE_FOREVER_FEATURES,
  HANOK_MONETIZATION_CATALOG,
  HANOK_STORE_DISCLOSURE_KO,
  type HanokCatalogProduct,
  type HanokProductId,
} from './hanokCatalog';

export interface HanokPassPreviewSheetProps {
  readonly visible: boolean;
  readonly entitlements: EntitlementState;
  readonly onClose: () => void;
  readonly billingBridge?: HanokBillingBridge;
  readonly onEntitlementsUpdated?: (next: EntitlementState, result: BillingActionResult) => void;
  readonly onOpenTerms?: () => void;
  readonly onOpenPrivacy?: () => void;
  readonly initialFeedbackKo?: string | null;
}

function isProductOwned(productId: HanokProductId, entitlements: EntitlementState): boolean {
  if (productId === 'hanok_key_lifetime') return entitlements.canPlayAllActs;
  return entitlements.hasFullBgmCatalog;
}

function actionLabelFor(product: HanokCatalogProduct, owned: boolean, busy: boolean): string {
  if (owned) {
    return product.autoRenewing ? '구독 중이에요' : '소장 중이에요';
  }
  if (busy) {
    return '스토어와 연결 중이에요';
  }
  return product.autoRenewing
    ? `${product.titleKo} 시작하기 · ${product.priceDisplayKo}`
    : `${product.titleKo} 열어 두기 · ${product.priceDisplayKo}`;
}

export function HanokPassPreviewSheet({
  visible,
  entitlements,
  onClose,
  billingBridge,
  onEntitlementsUpdated,
  onOpenTerms,
  onOpenPrivacy,
  initialFeedbackKo = null,
}: HanokPassPreviewSheetProps) {
  const insets = useSafeInsetsSafe();
  const bridge = useMemo(() => billingBridge ?? createHanokBillingBridge(), [billingBridge]);
  const [busyAction, setBusyAction] = useState<'purchase' | 'restore' | null>(null);
  const [feedbackKo, setFeedbackKo] = useState<string | null>(initialFeedbackKo);
  const [legalTab, setLegalTab] = useState<LegalDocumentTab | null>(null);

  const handlePurchase = useCallback(
    async (productId: HanokProductId) => {
      if (busyAction) return;
      setBusyAction('purchase');
      try {
        const result = await bridge.purchaseProduct(productId);
        setFeedbackKo(result.messageKo);
        if (result.ok) {
          onEntitlementsUpdated?.(result.entitlements, result);
        }
      } finally {
        setBusyAction(null);
      }
    },
    [bridge, busyAction, onEntitlementsUpdated],
  );

  const handleRestore = useCallback(async () => {
    if (busyAction) return;
    setBusyAction('restore');
    try {
      const result = await bridge.restorePurchases();
      setFeedbackKo(result.messageKo);
      if (result.ok) {
        onEntitlementsUpdated?.(result.entitlements, result);
      }
    } finally {
      setBusyAction(null);
    }
  }, [bridge, busyAction, onEntitlementsUpdated]);

  const handleOpenTerms = useCallback(() => {
    if (onOpenTerms) {
      onOpenTerms();
      return;
    }
    setLegalTab('terms');
  }, [onOpenTerms]);

  const handleOpenPrivacy = useCallback(() => {
    if (onOpenPrivacy) {
      onOpenPrivacy();
      return;
    }
    setLegalTab('privacy');
  }, [onOpenPrivacy]);

  if (!visible) return null;

  return (
    <View
      testID="hanok-pass-preview-sheet"
      style={[
        styles.backdrop,
        {
          paddingTop: Math.max(insets.top, 16) + 8,
          paddingBottom: Math.max(insets.bottom, 20) + 8,
          paddingLeft: Math.max(insets.left, 16),
          paddingRight: Math.max(insets.right, 16),
        },
      ]}
    >
      <View style={styles.hanjiCard}>
        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <Text
              style={styles.title}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
            >
              {HANOK_STORE_DISCLOSURE_KO.sheetTitle}
            </Text>
            <Text
              style={styles.subtitle}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
            >
              {HANOK_STORE_DISCLOSURE_KO.sheetSubtitle}
            </Text>
          </View>
          <Pressable
            testID="hanok-pass-close-btn"
            accessibilityRole="button"
            accessibilityLabel={HANOK_STORE_DISCLOSURE_KO.closeLabel}
            hitSlop={8}
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Text style={styles.closeBtnText} maxFontSizeMultiplier={1.35}>
              {HANOK_STORE_DISCLOSURE_KO.closeLabel}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* 1. 영구 무료 개방 영역 명시 */}
          <View testID="hanok-pass-free-forever" style={styles.freeCard}>
            <Text
              style={styles.freeTitle}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
            >
              {HANOK_STORE_DISCLOSURE_KO.freePromiseTitle}
            </Text>
            <Text
              style={styles.freeLead}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
            >
              {HANOK_STORE_DISCLOSURE_KO.freePromiseSummary}
            </Text>
            <View style={styles.freeList}>
              {FREE_FOREVER_FEATURES.map((feat) => (
                <View
                  key={feat.id}
                  testID={`hanok-free-feature-${feat.id}`}
                  style={styles.freeItemRow}
                >
                  <Text style={styles.freeBullet}>·</Text>
                  <View style={styles.freeItemCopy}>
                    <Text style={styles.freeItemTitle}>{feat.titleKo}</Text>
                    <Text style={styles.freeItemDesc}>{feat.descriptionKo}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* 2. 한옥 열쇠(₩4,900 1회) & 사계절 패스(₩1,900/월) 비교 카드 */}
          <View style={styles.catalogStack}>
            {HANOK_MONETIZATION_CATALOG.map((product) => {
              const owned = isProductOwned(product.id, entitlements);
              const isBusy = busyAction === 'purchase';
              return (
                <View
                  key={product.id}
                  testID={`hanok-product-${product.id}`}
                  style={[
                    styles.productCard,
                    product.id === 'hanok_key_lifetime' && styles.productCardHighlight,
                  ]}
                >
                  <View style={styles.productTopRow}>
                    <View style={styles.productHeading}>
                      <Text style={styles.productTitle}>{product.titleKo}</Text>
                      <Text style={styles.productSubtitle}>{product.subtitleKo}</Text>
                    </View>
                    <View style={styles.priceBadge}>
                      <Text style={styles.priceText}>{product.priceDisplayKo}</Text>
                      <Text style={styles.cadenceText}>{product.billingCadenceKo}</Text>
                    </View>
                  </View>

                  <Text
                    style={styles.productSummary}
                    textBreakStrategy="balanced"
                    lineBreakStrategyIOS="hangul-word"
                  >
                    {product.summaryKo}
                  </Text>

                  <View style={styles.benefitList}>
                    {product.benefitsKo.map((line) => (
                      <Text key={line} style={styles.benefitLine}>
                        · {line}
                      </Text>
                    ))}
                  </View>

                  <Pressable
                    testID={`hanok-buy-${product.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={actionLabelFor(product, owned, isBusy)}
                    accessibilityState={{ disabled: owned || busyAction !== null }}
                    disabled={owned || busyAction !== null}
                    onPress={() => {
                      void handlePurchase(product.id);
                    }}
                    style={[
                      styles.primaryBtn,
                      owned && styles.primaryBtnOwned,
                    ]}
                  >
                    <Text
                      style={[
                        styles.primaryBtnText,
                        owned && styles.primaryBtnTextOwned,
                      ]}
                      maxFontSizeMultiplier={1.35}
                    >
                      {actionLabelFor(product, owned, isBusy)}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>

          {/* 3. 결제 / 복원 한국어 피드백 배너 */}
          {feedbackKo ? (
            <View
              testID="hanok-pass-feedback"
              accessibilityRole="alert"
              style={styles.feedbackBox}
            >
              <Text style={styles.feedbackText}>{feedbackKo}</Text>
            </View>
          ) : null}

          {/* 4. 구매 복원 (Apple 3.1.1 필수) + 무료 계속하기 */}
          <View style={styles.utilityRow}>
            <Pressable
              testID="hanok-pass-restore-btn"
              accessibilityRole="button"
              accessibilityLabel={HANOK_STORE_DISCLOSURE_KO.restoreButtonA11y}
              accessibilityState={{ disabled: busyAction !== null }}
              disabled={busyAction !== null}
              onPress={() => {
                void handleRestore();
              }}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText} maxFontSizeMultiplier={1.35}>
                {busyAction === 'restore'
                  ? HANOK_STORE_DISCLOSURE_KO.restoreBusyLabel
                  : HANOK_STORE_DISCLOSURE_KO.restoreButtonLabel}
              </Text>
            </Pressable>

            <Pressable
              testID="hanok-pass-continue-free-btn"
              accessibilityRole="button"
              accessibilityLabel={HANOK_STORE_DISCLOSURE_KO.continueFreeLabel}
              onPress={onClose}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText} maxFontSizeMultiplier={1.35}>
                {HANOK_STORE_DISCLOSURE_KO.continueFreeLabel}
              </Text>
            </Pressable>
          </View>

          {/* 5. 자동갱신 및 구독 관리 안내 (Apple 3.1.2 & Google Play 필수) */}
          <View testID="hanok-pass-renewal-disclosure" style={styles.disclosureBox}>
            <Text style={styles.disclosureText}>
              {HANOK_STORE_DISCLOSURE_KO.autoRenewalNotice}
            </Text>
            <Text style={styles.disclosureText}>
              {HANOK_STORE_DISCLOSURE_KO.manageSubscriptionNotice}
            </Text>
          </View>

          {/* 6. 이용약관 / 개인정보처리방침 버튼 */}
          <View style={styles.legalLinksRow}>
            <Pressable
              testID="hanok-pass-terms-btn"
              accessibilityRole="button"
              accessibilityLabel={HANOK_STORE_DISCLOSURE_KO.termsButtonLabel}
              onPress={handleOpenTerms}
              style={styles.legalBtn}
            >
              <Text style={styles.legalBtnText}>
                {HANOK_STORE_DISCLOSURE_KO.termsButtonLabel}
              </Text>
            </Pressable>
            <Text style={styles.legalDivider}>·</Text>
            <Pressable
              testID="hanok-pass-privacy-btn"
              accessibilityRole="button"
              accessibilityLabel={HANOK_STORE_DISCLOSURE_KO.privacyButtonLabel}
              onPress={handleOpenPrivacy}
              style={styles.legalBtn}
            >
              <Text style={styles.legalBtnText}>
                {HANOK_STORE_DISCLOSURE_KO.privacyButtonLabel}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>

      {legalTab ? (
        <LegalInfoModal
          visible
          initialTab={legalTab}
          onClose={() => setLegalTab(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(35, 24, 17, 0.54)',
    justifyContent: 'center',
    zIndex: 45,
  },
  hanjiCard: {
    flex: 1,
    maxHeight: '92%',
    backgroundColor: '#FAF5EB',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#DCCEB6',
    padding: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#3B2A1F',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: '#6C5644',
  },
  closeBtn: {
    minHeight: 44,
    minWidth: 52,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: '#EFE6D5',
    borderWidth: 1,
    borderColor: '#D6C5A9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4D372A',
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 16,
  },
  freeCard: {
    backgroundColor: '#F3ECE0',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DFD2BC',
    padding: 14,
    gap: 8,
  },
  freeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2A1F',
  },
  freeLead: {
    fontSize: 13,
    lineHeight: 19,
    color: '#5C4838',
  },
  freeList: {
    gap: 6,
    marginTop: 2,
  },
  freeItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  freeBullet: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8C6A4A',
    lineHeight: 19,
  },
  freeItemCopy: {
    flex: 1,
    gap: 2,
  },
  freeItemTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3B2A1F',
  },
  freeItemDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: '#6C5644',
  },
  catalogStack: {
    gap: 12,
  },
  productCard: {
    backgroundColor: '#FFFBF3',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DECDB3',
    padding: 16,
    gap: 10,
  },
  productCardHighlight: {
    borderColor: '#B57B4C',
    borderWidth: 1.5,
  },
  productTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  productHeading: {
    flex: 1,
    gap: 2,
  },
  productTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#3B2A1F',
  },
  productSubtitle: {
    fontSize: 12,
    color: '#735B48',
  },
  priceBadge: {
    alignItems: 'flex-end',
    gap: 2,
  },
  priceText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#4D372A',
  },
  cadenceText: {
    fontSize: 11,
    color: '#7A624E',
  },
  productSummary: {
    fontSize: 13,
    lineHeight: 19,
    color: '#523E2F',
  },
  benefitList: {
    gap: 4,
  },
  benefitLine: {
    fontSize: 12,
    lineHeight: 18,
    color: '#5D4838',
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: '#4D372A',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnOwned: {
    backgroundColor: '#E8DEC9',
    borderWidth: 1,
    borderColor: '#CBB99B',
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FAF5EB',
  },
  primaryBtnTextOwned: {
    color: '#5D4838',
  },
  feedbackBox: {
    backgroundColor: '#F2E7D5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D4BFA0',
    padding: 12,
  },
  feedbackText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#4D372A',
  },
  utilityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  secondaryBtn: {
    flexGrow: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#EFE6D5',
    borderWidth: 1,
    borderColor: '#D6C5A9',
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4D372A',
  },
  disclosureBox: {
    backgroundColor: '#F5EFE3',
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  disclosureText: {
    fontSize: 11,
    lineHeight: 17,
    color: '#6E5A49',
  },
  legalLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 4,
  },
  legalBtn: {
    minHeight: 44,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legalBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5D4838',
    textDecorationLine: 'underline',
  },
  legalDivider: {
    fontSize: 12,
    color: '#9B8773',
  },
});
