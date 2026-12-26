// 정중한 한지 톤 28밤 두루마리 서포터 프리뷰 시트 v2(기본 supporterStore: false 격리).
// - supporterStore === false 또는 guardDecision.allowed === false이면 아무것도 렌더하지 않는다(RC2 0% 영향).
// - 최상단에 핵심 기능 영구 무료 약속 · 28밤 두루마리 미니 견본(단일 주홍 낙관) · 무료 vs 후원 6행 가치 비교표를 제공한다.
// - 2가지 정중한 선택지(연간 서실 서포터 · 평생 공방함) 라디오 선택 + Primary 3D 촉각 CTA + 동등 대비 No-Shame 거절 버튼 + Apple 3.1.1 구독 복원.
// - 200% 큰 글자(fontScale)와 동작 줄이기(Reduce Motion)를 준수한다.
// - 실제 결제 SDK 0줄: 모든 관심·선택·복원 호출을 safe 헬퍼로 감싸 동기 throw·비동기 거부를 100% 방어한다.
import { PALETTE } from '@mong/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import { getArtV3Source } from '../assets/artV3Registry';
import { getLocale, t } from '../i18n';
import {
  SUPPORTER_COMPARISON_ROWS,
  SUPPORTER_MIN_TOUCH_HEIGHT,
  SUPPORTER_PLANS,
  createPaintedDoorSupporterAdapter,
  safePurchaseSupporterPlan,
  safeRecordSupporterInterest,
  safeRestoreSupporterPlans,
  shouldRenderSupporterSheet,
  useSupporterStoreEnabled,
  type PaywallGuardDecision,
  type SupporterBillingAdapter,
  type SupporterPlan,
  type SupporterPlanId,
  type SupporterPromptSource,
} from '../monetization';
import { useReduceMotion } from '../render/reduceMotion';
import { BottomSheet } from '../ui/BottomSheet';
import { KText, SANS, SERIF, track, useFontScale } from '../ui/type';
import { MONG_COLORS } from '../ui/v2/mongTokens';

export { SUPPORTER_MIN_TOUCH_HEIGHT, shouldRenderSupporterSheet };

const C = PALETTE.day;
const SEAL_VERMILION = MONG_COLORS.sealRed;
const SEAL_DEEP = MONG_COLORS.sealRedDeep;
const HANJI_CARD = MONG_COLORS.hanjiElevated;
const HANJI_BORDER = MONG_COLORS.hanjiHairline;
const PROMISE_BG = MONG_COLORS.hanjiWarmTint;
const PROMISE_BORDER = MONG_COLORS.hanjiHairline;
const PROMISE_INK_TITLE = MONG_COLORS.inkPrimary;
const PROMISE_INK_BODY = MONG_COLORS.inkSecondary;

type ScrollMarkTone = 'faded' | 'mid' | 'deep' | 'moon';

/** 4주 x 7밤 = 28밤 두루마리 아카이브 미니 견본의 먹결 리듬(스트릭·점수 아닌 네 이레의 정적인 먹결 표본) */
export const SCROLL_PREVIEW_WEEKS: readonly (readonly ScrollMarkTone[])[] = [
  ['faded', 'faded', 'mid', 'faded', 'mid', 'deep', 'moon'],
  ['faded', 'mid', 'mid', 'deep', 'mid', 'faded', 'moon'],
  ['mid', 'faded', 'deep', 'mid', 'deep', 'mid', 'moon'],
  ['mid', 'deep', 'mid', 'deep', 'deep', 'mid', 'moon'],
] as const;

export interface SupporterSheetLayout {
  readonly largeText: boolean;
  readonly stackPlanHead: boolean;
  readonly contentPaddingBottom: number;
  readonly contentGap: number;
  readonly animatePress: boolean;
}

/** 200% 큰 글자(fontScale >= 1.5)와 동작 줄이기(reducedMotion)에 맞춘 순수 레이아웃 계산 */
export function supporterSheetLayoutFor(fontScale: number, reducedMotion: boolean): SupporterSheetLayout {
  const safeScale = Number.isFinite(fontScale) && fontScale > 0 ? fontScale : 1;
  const largeText = safeScale >= 1.5;
  return {
    largeText,
    stackPlanHead: largeText,
    contentPaddingBottom: largeText ? 36 : 24,
    contentGap: largeText ? 14 : 12,
    animatePress: !reducedMotion,
  };
}

export interface SupporterSheetProps {
  visible: boolean;
  onClose: () => void;
  /** 사용자가 '무료로 천천히 함께할게요'를 선택해 닫을 때(7일 자동 힌트 쿨다운 기록용) */
  onDismissFree?: () => void;
  /** 진입 경로(Painted-Door R11 무추적 계측용) */
  source?: SupporterPromptSource;
  /** 선택적 가드 판정 전달 시 allowed === false이면 이중 방어로 렌더 차단 */
  guardDecision?: PaywallGuardDecision;
  /** 결제/관심 계측 어댑터(미지정 시 SDK 0줄 로컬 Painted-Door 어댑터 사용) */
  adapter?: SupporterBillingAdapter;
  /** 테스트·확인용 플랜 목록 오버라이드 */
  plans?: readonly SupporterPlan[];
}

export function SupporterSheet({
  visible,
  onClose,
  onDismissFree,
  source = 'milestone',
  guardDecision,
  adapter,
  plans = SUPPORTER_PLANS,
}: SupporterSheetProps) {
  const supporterEnabled = useSupporterStoreEnabled();
  const fontScale = useFontScale();
  const reducedMotion = useReduceMotion();
  const layout = useMemo(() => supporterSheetLayoutFor(fontScale, reducedMotion), [fontScale, reducedMotion]);
  const fallbackAdapter = useMemo(() => createPaintedDoorSupporterAdapter(), []);
  const activeAdapter = adapter ?? fallbackAdapter;
  const [selectedPlan, setSelectedPlan] = useState<SupporterPlanId>('supporter_yearly');
  const [interestNoted, setInterestNoted] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  const openedRef = useRef(false);
  const mountedRef = useRef(true);
  const purchaseSeqRef = useRef(0);

  const canRender = supporterEnabled && (!guardDecision || guardDecision.allowed);
  const effectiveVisible = shouldRenderSupporterSheet({
    enabled: supporterEnabled,
    visible,
    guardDecision,
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!effectiveVisible) {
      openedRef.current = false;
      purchaseSeqRef.current += 1;
      setSelectedPlan('supporter_yearly');
      setInterestNoted(false);
      setRestoreMsg(null);
      return;
    }
    if (openedRef.current) return;
    openedRef.current = true;
    let alive = true;
    void safeRecordSupporterInterest(activeAdapter, {
      event: 'supporter_sheet_opened',
      source,
      locale: getLocale(),
    })
      .then((recorded) => {
        if (!recorded && alive) openedRef.current = false;
      })
      .catch(() => {
        if (alive) openedRef.current = false;
      });
    return () => {
      alive = false;
    };
  }, [effectiveVisible, activeAdapter, source]);

  // supporterStore === false 또는 가드 차단 시 트리·모달을 아예 마운트하지 않아 기존 v1 RC2에 0% 영향 보장
  if (!canRender) return null;

  const handlePlanSelect = (planId: SupporterPlanId) => {
    setSelectedPlan(planId);
    setInterestNoted(false);
    setRestoreMsg(null);
  };

  const handlePrimaryCta = async (planId: SupporterPlanId) => {
    const seq = ++purchaseSeqRef.current;
    setSelectedPlan(planId);
    setInterestNoted(false);
    setRestoreMsg(null);
    const locale = getLocale();
    void safeRecordSupporterInterest(activeAdapter, {
      event: 'supporter_plan_tapped',
      planId,
      source,
      locale,
    }).catch(() => false);
    const { acknowledged } = await safePurchaseSupporterPlan(activeAdapter, planId);
    if (!mountedRef.current || purchaseSeqRef.current !== seq) return;
    setInterestNoted(acknowledged);
    if (acknowledged && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(t('supporter.paintedDoor.ack'));
    }
  };

  const handleRestore = async () => {
    setInterestNoted(false);
    const res = await safeRestoreSupporterPlans(activeAdapter);
    if (!mountedRef.current) return;
    const msg =
      res.status === 'restored'
        ? t('supporter.restore.restored')
        : res.status === 'unavailable'
          ? t('supporter.restore.unavailable')
          : t('supporter.restore.none');
    setRestoreMsg(msg);
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(msg);
    }
  };

  const handleContinueFree = () => {
    void safeRecordSupporterInterest(activeAdapter, {
      event: 'supporter_continue_free_tapped',
      source,
      locale: getLocale(),
    }).catch(() => false);
    onDismissFree?.();
    onClose();
  };

  const primaryLabel =
    activeAdapter.mode === 'painted_door'
      ? t('supporter.primaryCta.prep')
      : t('supporter.primaryCta.live');

  return (
    <BottomSheet
      visible={effectiveVisible}
      onClose={onClose}
      title={t('supporter.title')}
      theme="day"
      contentContainerStyle={[
        styles.content,
        { paddingBottom: layout.contentPaddingBottom, gap: layout.contentGap },
      ]}
      testID="supporter-sheet"
    >
      <View style={styles.promiseBox} testID="supporter-free-promise">
        <KText style={styles.promiseTitle} serif="title">
          {t('supporter.freePromise.title')}
        </KText>
        <KText style={styles.promiseBody}>{t('supporter.freePromise.body')}</KText>
      </View>

      <KText style={styles.lead}>{t('supporter.lead')}</KText>

      <View
        style={styles.previewCard}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('supporter.preview.a11y')}
        testID="supporter-scroll-preview"
      >
        <View style={styles.previewHead}>
          <View style={styles.previewHeadCopy}>
            <KText style={styles.previewTitle} serif="title">
              {t('supporter.preview.title')}
            </KText>
            <KText style={styles.previewSub}>{t('supporter.preview.subtitle')}</KText>
          </View>
        </View>

        {/* 실제 한지 두루마리 에디토리얼 아트 (CSS 막대 24개 가짜 두루마리 100% 영구 폐기) */}
        <View
          style={styles.scrollArtFrame}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID="supporter-scroll-folio"
        >
          <Image
            source={getArtV3Source('art-28nights-scroll-preview')}
            style={styles.scrollArtImg}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
            testID="supporter-scroll-seal"
          />
        </View>

        <KText style={styles.previewCaption}>{t('supporter.preview.caption')}</KText>
      </View>

      {/* 무료 vs 서실 공방 후원 6행 가치 비교표 (fontScale >= 1.5 시 수직 스택 대응) */}
      <View style={styles.compareCard} testID="supporter-comparison-table">
        <View style={[styles.compareHeader, layout.largeText && styles.compareHeaderStacked]}>
          <KText style={styles.compareTitle} serif="title">
            {t('supporter.compare.title')}
          </KText>
          {!layout.largeText && (
            <View style={styles.compareColsHead}>
              <KText style={styles.compareColLabel}>{t('supporter.compare.colFree')}</KText>
              <KText style={[styles.compareColLabel, styles.compareColPlus]}>
                {t('supporter.compare.colPlus')}
              </KText>
            </View>
          )}
        </View>
        {SUPPORTER_COMPARISON_ROWS.map((row) => (
          <View
            key={row.id}
            style={[styles.compareRow, layout.largeText && styles.compareRowStacked]}
          >
            <KText style={styles.compareFeature}>{t(row.featureKey)}</KText>
            <View style={[styles.compareValues, layout.largeText && styles.compareValuesStacked]}>
              <KText style={[styles.compareFree, layout.largeText && styles.compareCellStacked]}>
                {layout.largeText ? `${t('supporter.compare.colFree')}: ${t(row.freeKey)}` : t(row.freeKey)}
              </KText>
              <KText style={[styles.comparePlus, layout.largeText && styles.compareCellStacked]}>
                {layout.largeText ? `${t('supporter.compare.colPlus')}: ${t(row.plusKey)}` : t(row.plusKey)}
              </KText>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.planList}>
        {plans.map((plan) => {
          const title = t(plan.titleKey);
          const price = t(plan.priceKey);
          const summary = t(plan.summaryKey);
          const badge =
            plan.id === 'supporter_yearly'
              ? t('supporter.plan.yearly.badge')
              : t('supporter.plan.lifetime.badge');
          const picked = selectedPlan === plan.id;
          return (
            <Pressable
              key={plan.id}
              onPress={() => handlePlanSelect(plan.id)}
              style={({ pressed }) => [
                styles.planBtn,
                picked && styles.planBtnPicked,
                pressed && (layout.animatePress ? styles.btnPressed : styles.btnPressedReduced),
              ]}
              accessibilityRole="radio"
              accessibilityLabel={t('supporter.plan.a11y', { title, price, summary })}
              accessibilityState={{ selected: picked, checked: picked }}
              testID={`supporter-plan-${plan.id}`}
            >
              <View style={[styles.planHead, layout.stackPlanHead && styles.planHeadStacked]}>
                <View style={styles.planTitleRow}>
                  <KText style={styles.planTitle} serif="title">
                    {title}
                  </KText>
                  <View
                    style={[
                      styles.planBadge,
                      plan.id === 'supporter_yearly' ? styles.planBadgeSeal : styles.planBadgeHanji,
                    ]}
                  >
                    <KText
                      style={[
                        styles.planBadgeText,
                        plan.id === 'supporter_yearly'
                          ? styles.planBadgeTextSeal
                          : styles.planBadgeTextHanji,
                      ]}
                      maxFontSizeMultiplier={1.25}
                    >
                      {badge}
                    </KText>
                  </View>
                </View>
                <KText style={styles.planPrice}>{price}</KText>
              </View>
              <KText style={[styles.planSummary, picked && styles.planSummaryPicked]}>{summary}</KText>
            </Pressable>
          );
        })}
      </View>

      {interestNoted && (
        <View style={styles.ackBox} accessibilityLiveRegion="polite" testID="supporter-painted-door-ack">
          <KText style={styles.ackText}>{t('supporter.paintedDoor.ack')}</KText>
        </View>
      )}

      {restoreMsg !== null && (
        <View style={styles.ackBox} accessibilityLiveRegion="polite" testID="supporter-restore-status">
          <KText style={styles.ackText}>{restoreMsg}</KText>
        </View>
      )}

      {/* Primary 3D 촉각 CTA */}
      <Pressable
        onPress={() => {
          void handlePrimaryCta(selectedPlan);
        }}
        style={({ pressed }) => [
          styles.primaryBtn,
          pressed && (layout.animatePress ? styles.btnPressed : styles.btnPressedReduced),
        ]}
        accessibilityRole="button"
        accessibilityLabel={primaryLabel}
        testID="supporter-primary-cta"
      >
        <KText style={styles.primaryBtnText} maxFontSizeMultiplier={1.5}>{primaryLabel}</KText>
      </Pressable>

      {/* 동등 대비 No-Shame 거절 버튼 (48dp+ · AAA 대비) */}
      <Pressable
        onPress={handleContinueFree}
        style={({ pressed }) => [
          styles.freeBtn,
          pressed && (layout.animatePress ? styles.btnPressed : styles.btnPressedReduced),
        ]}
        accessibilityRole="button"
        accessibilityLabel={t('supporter.continueFree.a11y')}
        testID="supporter-continue-free"
      >
        <KText style={styles.freeBtnText} maxFontSizeMultiplier={1.5}>{t('supporter.continueFree')}</KText>
      </Pressable>

      {/* Apple 3.1.1 필수 구독 복원 버튼 (44dp+) */}
      <Pressable
        onPress={() => {
          void handleRestore();
        }}
        style={styles.restoreBtn}
        accessibilityRole="button"
        accessibilityLabel={t('supporter.restore.btn')}
        testID="supporter-restore-btn"
      >
        <KText style={styles.restoreBtnText} maxFontSizeMultiplier={1.5}>{t('supporter.restore.btn')}</KText>
      </Pressable>

      <KText style={styles.footnote}>{t('supporter.footnote')}</KText>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 8, paddingBottom: 14, gap: 8 },
  promiseBox: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 15,
    backgroundColor: PROMISE_BG,
    borderWidth: 1,
    borderColor: PROMISE_BORDER,
    gap: 3,
  },
  promiseTitle: {
    fontFamily: SERIF,
    fontSize: 14.5,
    color: PROMISE_INK_TITLE,
    letterSpacing: track.serif(14.5),
    flexShrink: 1,
  },
  promiseBody: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 18,
    color: PROMISE_INK_BODY,
    flexShrink: 1,
  },
  lead: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 19,
    color: MONG_COLORS.inkSecondary,
    flexShrink: 1,
  },
  previewCard: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    borderRadius: 18,
    backgroundColor: HANJI_CARD,
    borderWidth: 1,
    borderColor: HANJI_BORDER,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
    gap: 10,
  },
  previewHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewHeadCopy: {
    flexShrink: 1,
    gap: 2,
  },
  previewTitle: {
    fontFamily: SERIF,
    fontSize: 15,
    color: MONG_COLORS.inkPrimary,
    letterSpacing: track.serif(15),
    flexShrink: 1,
  },
  previewSub: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    color: MONG_COLORS.inkSecondary,
    flexShrink: 1,
  },
  scrollArtFrame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: MONG_COLORS.hanjiWarmTint,
  },
  scrollArtImg: {
    width: '100%',
    height: '100%',
  },
  previewCaption: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 19,
    color: MONG_COLORS.inkPrimary,
    flexShrink: 1,
  },
  compareCard: {
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 16,
    backgroundColor: HANJI_CARD,
    borderWidth: 1,
    borderColor: HANJI_BORDER,
    gap: 6,
  },
  compareHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: HANJI_BORDER,
  },
  compareHeaderStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  compareTitle: {
    fontFamily: SERIF,
    fontSize: 13.5,
    color: C.text,
    flexShrink: 1,
  },
  compareColsHead: {
    flexDirection: 'row',
    gap: 10,
  },
  compareColLabel: {
    width: 68,
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: C.textSub,
    textAlign: 'center',
  },
  compareColPlus: {
    color: SEAL_DEEP,
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(221, 208, 188, 0.6)',
  },
  compareRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
  },
  compareFeature: {
    flex: 1,
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 16.5,
    color: C.text,
    flexShrink: 1,
  },
  compareValues: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  compareValuesStacked: {
    width: '100%',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 2,
  },
  compareCellStacked: {
    width: '100%',
    textAlign: 'left',
  },
  compareFree: {
    width: 68,
    fontFamily: SANS,
    fontSize: 11,
    lineHeight: 15,
    color: C.textSub,
    textAlign: 'center',
    flexShrink: 1,
  },
  comparePlus: {
    width: 68,
    fontFamily: SANS,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    color: SEAL_DEEP,
    textAlign: 'center',
    flexShrink: 1,
  },
  planList: { gap: 8 },
  planBtn: {
    minHeight: SUPPORTER_MIN_TOUCH_HEIGHT,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 15,
    backgroundColor: HANJI_CARD,
    borderWidth: 1.5,
    borderColor: HANJI_BORDER,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    gap: 4,
  },
  planBtnPicked: {
    backgroundColor: C.bgShade,
    borderWidth: 1.5,
    borderColor: SEAL_VERMILION,
  },
  btnPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
  btnPressedReduced: {
    backgroundColor: C.bgShade,
  },
  planHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  planHeadStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
  },
  planTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  planTitle: {
    fontFamily: SERIF,
    fontSize: 15,
    color: C.text,
    letterSpacing: track.serif(15),
    flexShrink: 1,
  },
  planBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  planBadgeSeal: {
    backgroundColor: SEAL_VERMILION,
  },
  planBadgeHanji: {
    backgroundColor: '#EFE6D5',
    borderWidth: 1,
    borderColor: HANJI_BORDER,
  },
  planBadgeText: {
    fontFamily: SANS,
    fontSize: 10.5,
    fontWeight: '700',
  },
  planBadgeTextSeal: {
    color: HANJI_CARD,
  },
  planBadgeTextHanji: {
    color: '#5C3D28',
  },
  planPrice: {
    fontFamily: SANS,
    fontSize: 15,
    fontWeight: '700',
    color: C.text,
    flexShrink: 1,
  },
  planSummary: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 19,
    color: C.textSub,
    flexShrink: 1,
  },
  planSummaryPicked: {
    color: C.text,
  },
  ackBox: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: C.bgShade,
    borderWidth: 1,
    borderColor: C.wash,
  },
  ackText: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 19,
    color: C.text,
    flexShrink: 1,
  },
  primaryBtn: {
    minHeight: 52,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 15,
    backgroundColor: SEAL_VERMILION,
    shadowColor: '#2A1D12',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: SANS,
    fontSize: 15.5,
    fontWeight: '700',
    color: HANJI_CARD,
    flexShrink: 1,
    textAlign: 'center',
  },
  freeBtn: {
    minHeight: SUPPORTER_MIN_TOUCH_HEIGHT,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 15,
    backgroundColor: HANJI_CARD,
    borderWidth: 1.5,
    borderColor: C.text,
    shadowColor: '#2A1D12',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  freeBtnText: {
    fontFamily: SANS,
    fontSize: 15,
    fontWeight: '700',
    color: C.text,
    flexShrink: 1,
    textAlign: 'center',
  },
  restoreBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  restoreBtnText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: MONG_COLORS.inkSecondary,
    textAlign: 'center',
  },
  footnote: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    paddingBottom: 6,
    color: MONG_COLORS.inkSecondary,
    textAlign: 'center',
    flexShrink: 1,
  },
});
