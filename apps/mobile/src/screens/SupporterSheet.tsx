// 정중한 한지 톤 28밤 두루마리 서포터 프리뷰 시트(기본 supporterStore: false 격리).
// - supporterStore === false 또는 guardDecision.allowed === false이면 아무것도 렌더하지 않는다(RC2 0% 영향).
// - 최상단에 핵심 치유 영구 무료 약속을 투명하게 표기한다.
// - 순수 RN View/KText와 기존 한지·먹·금박·주홍 낙관 토큰만으로 28밤 두루마리 아카이브 미니 견본을 보여 준다.
// - 구독 강요 없이 2가지 정중한 선택지(연간 서실 서포터 · 평생 공방함)를 제공하며,
//   '무료로 계속하기' 버튼은 유료 선택 버튼과 동등한 대비·글자 크기·48px 이상 터치 높이를 보장한다.
// - 200% 큰 글자(fontScale)와 동작 줄이기(Reduce Motion)를 준수한다.
// - 실제 결제 SDK 0줄: 모든 관심·선택 호출을 safe 헬퍼로 감싸 동기 throw·비동기 거부를 100% 방어한다.
import { PALETTE } from '@mong/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import { getLocale, t } from '../i18n';
import {
  SUPPORTER_MIN_TOUCH_HEIGHT,
  SUPPORTER_PLANS,
  createPaintedDoorSupporterAdapter,
  safePurchaseSupporterPlan,
  safeRecordSupporterInterest,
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

export { SUPPORTER_MIN_TOUCH_HEIGHT, shouldRenderSupporterSheet };

const C = PALETTE.day;
const GOLD_FOIL = PALETTE.night.gold;
const SEAL_VERMILION = '#B84336';
const SEAL_LIP = '#8A2D23';
const HANJI_CARD = '#FFFDF8';
const HANJI_BORDER = '#DDD0BC';
const HANJI_LIP = '#C8B69D';
const PROMISE_BG = '#EBF5EE';
const PROMISE_BORDER = '#A8CEB6';
const PROMISE_LIP = '#7FB292';
const PROMISE_INK = '#1D4B2E';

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
  const [selectedPlan, setSelectedPlan] = useState<SupporterPlanId | null>(null);
  const [interestNoted, setInterestNoted] = useState(false);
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
      setSelectedPlan(null);
      setInterestNoted(false);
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

  const handlePlanPress = async (planId: SupporterPlanId) => {
    const seq = ++purchaseSeqRef.current;
    setSelectedPlan(planId);
    setInterestNoted(false);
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

  const handleContinueFree = () => {
    void safeRecordSupporterInterest(activeAdapter, {
      event: 'supporter_continue_free_tapped',
      source,
      locale: getLocale(),
    }).catch(() => false);
    onClose();
  };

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
        <View style={styles.previewGoldRule} />
        <View style={styles.previewHead}>
          <View style={styles.previewHeadCopy}>
            <KText style={styles.previewTitle} serif="title">
              {t('supporter.preview.title')}
            </KText>
            <KText style={styles.previewSub}>{t('supporter.preview.subtitle')}</KText>
          </View>
          <View
            style={styles.previewSeal}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            testID="supporter-scroll-seal"
          >
            <KText style={styles.previewSealText} serif="title" maxFontSizeMultiplier={1.3}>
              {t('supporter.preview.seal')}
            </KText>
          </View>
        </View>

        <View
          style={styles.scrollFolio}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID="supporter-scroll-folio"
        >
          <View style={styles.scrollRoller} />
          <View style={styles.scrollSpread}>
            <View style={styles.scrollRows}>
              {SCROLL_PREVIEW_WEEKS.map((week, wi) => (
                <View key={wi} style={styles.scrollWeekRow}>
                  {week.map((tone, ni) => (
                    <View
                      key={ni}
                      style={[
                        styles.scrollMark,
                        tone === 'faded' && styles.scrollMarkFaded,
                        tone === 'mid' && styles.scrollMarkMid,
                        tone === 'deep' && styles.scrollMarkDeep,
                        tone === 'moon' && styles.scrollMarkMoon,
                      ]}
                    />
                  ))}
                </View>
              ))}
            </View>
            <View style={styles.scrollCrest}>
              <View style={styles.scrollCrestInner}>
                <KText style={styles.scrollCrestText} serif="title" maxFontSizeMultiplier={1.2}>
                  {t('supporter.preview.seal')}
                </KText>
              </View>
            </View>
          </View>
          <View style={styles.scrollRoller} />
        </View>

        <View style={styles.swatchRow}>
          <View
            style={styles.swatchDots}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <View style={[styles.swatchChip, styles.swatchHanji]} />
            <View style={[styles.swatchChip, styles.swatchWash]} />
            <View style={[styles.swatchChip, styles.swatchInk]} />
            <View style={[styles.swatchChip, styles.swatchGold]} />
          </View>
          <KText style={styles.swatchLabel}>{t('supporter.preview.swatches')}</KText>
        </View>

        <KText style={styles.previewCaption}>{t('supporter.preview.caption')}</KText>
      </View>

      <View style={styles.planList}>
        {plans.map((plan) => {
          const title = t(plan.titleKey);
          const price = t(plan.priceKey);
          const summary = t(plan.summaryKey);
          const picked = selectedPlan === plan.id;
          return (
            <Pressable
              key={plan.id}
              onPress={() => {
                void handlePlanPress(plan.id);
              }}
              style={({ pressed }) => [
                styles.planBtn,
                picked && styles.planBtnPicked,
                pressed && (layout.animatePress ? styles.btnPressed : styles.btnPressedReduced),
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('supporter.plan.a11y', { title, price, summary })}
              accessibilityState={{ selected: picked }}
              testID={`supporter-plan-${plan.id}`}
            >
              <View style={[styles.planHead, layout.stackPlanHead && styles.planHeadStacked]}>
                <KText style={styles.planTitle} serif="title">
                  {title}
                </KText>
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
        <KText style={styles.freeBtnText}>{t('supporter.continueFree')}</KText>
      </Pressable>

      <KText style={styles.footnote}>{t('supporter.footnote')}</KText>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 8, paddingBottom: 14, gap: 8 },
  promiseBox: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 15,
    backgroundColor: PROMISE_BG,
    borderWidth: 1.5,
    borderColor: PROMISE_BORDER,
    borderBottomWidth: 3.5,
    borderBottomColor: PROMISE_LIP,
    gap: 2,
  },
  promiseTitle: {
    fontFamily: SERIF,
    fontSize: 14.5,
    color: PROMISE_INK,
    letterSpacing: track.serif(14.5),
    flexShrink: 1,
  },
  promiseBody: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 18,
    color: PROMISE_INK,
    flexShrink: 1,
  },
  lead: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 19,
    color: C.textSub,
    flexShrink: 1,
  },
  previewCard: {
    paddingHorizontal: 13,
    paddingTop: 9,
    paddingBottom: 9,
    borderRadius: 18,
    backgroundColor: HANJI_CARD,
    borderWidth: 1.5,
    borderColor: HANJI_BORDER,
    borderBottomWidth: 4,
    borderBottomColor: HANJI_LIP,
    shadowColor: '#3B2B1E',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
    gap: 7,
  },
  previewGoldRule: {
    height: 2,
    backgroundColor: GOLD_FOIL,
    opacity: 0.82,
    borderRadius: 1,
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
    color: C.text,
    letterSpacing: track.serif(15),
    flexShrink: 1,
  },
  previewSub: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    color: C.textSub,
    flexShrink: 1,
  },
  previewSeal: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: SEAL_VERMILION,
    borderBottomWidth: 2.5,
    borderBottomColor: SEAL_LIP,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewSealText: {
    fontFamily: SERIF,
    fontSize: 13,
    color: HANJI_CARD,
  },
  scrollFolio: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FAF3E5',
    borderWidth: 1.5,
    borderColor: GOLD_FOIL,
    gap: 8,
  },
  scrollSpread: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scrollCrest: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#F3E7D2',
    borderWidth: 1.5,
    borderColor: GOLD_FOIL,
    borderBottomWidth: 3.5,
    borderBottomColor: '#A8823B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollCrestInner: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: SEAL_VERMILION,
    borderBottomWidth: 2.5,
    borderBottomColor: SEAL_LIP,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollCrestText: {
    fontFamily: SERIF,
    fontSize: 16,
    color: HANJI_CARD,
  },
  scrollRoller: {
    height: 2.5,
    borderRadius: 1.5,
    backgroundColor: C.strokeInk,
    opacity: 0.55,
  },
  scrollRows: {
    flex: 1,
    gap: 6,
    paddingVertical: 2,
  },
  scrollWeekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  scrollMark: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: C.inkFaded,
  },
  scrollMarkFaded: {
    backgroundColor: C.inkFaded,
    opacity: 0.65,
  },
  scrollMarkMid: {
    backgroundColor: C.inkMid,
  },
  scrollMarkDeep: {
    backgroundColor: C.strokeInk,
  },
  scrollMarkMoon: {
    flex: 0,
    flexGrow: 0,
    flexShrink: 0,
    width: 10,
    height: 10,
    minWidth: 10,
    minHeight: 10,
    borderRadius: 5,
    backgroundColor: C.bg,
    borderWidth: 1.5,
    borderColor: GOLD_FOIL,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  swatchDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  swatchChip: {
    width: 11,
    height: 11,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: C.wash,
  },
  swatchHanji: {
    backgroundColor: C.bgShade,
  },
  swatchWash: {
    backgroundColor: C.wash,
  },
  swatchInk: {
    backgroundColor: C.text,
    borderColor: C.text,
  },
  swatchGold: {
    backgroundColor: GOLD_FOIL,
    borderColor: GOLD_FOIL,
  },
  swatchLabel: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    color: C.textSub,
    flexShrink: 1,
  },
  previewCaption: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 19,
    color: C.text,
    flexShrink: 1,
  },
  planList: { gap: 8 },
  planBtn: {
    minHeight: SUPPORTER_MIN_TOUCH_HEIGHT,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 15,
    backgroundColor: HANJI_CARD,
    borderWidth: 1.5,
    borderColor: HANJI_BORDER,
    borderBottomWidth: 4,
    borderBottomColor: HANJI_LIP,
    shadowColor: '#2A1D12',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    gap: 4,
  },
  planBtnPicked: {
    backgroundColor: '#FBEAE5',
    borderColor: SEAL_VERMILION,
    borderBottomColor: SEAL_LIP,
  },
  btnPressed: {
    opacity: 0.92,
    transform: [{ translateY: 2 }, { scale: 0.985 }],
  },
  btnPressedReduced: {
    backgroundColor: C.bgShade,
  },
  planHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  planHeadStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
  },
  planTitle: {
    fontFamily: SERIF,
    fontSize: 15,
    color: C.text,
    letterSpacing: track.serif(15),
    flexShrink: 1,
  },
  planPrice: {
    fontFamily: SANS,
    fontSize: 15,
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
  freeBtn: {
    minHeight: SUPPORTER_MIN_TOUCH_HEIGHT,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 15,
    backgroundColor: HANJI_CARD,
    borderWidth: 1.5,
    borderColor: C.text,
    borderBottomWidth: 4,
    borderBottomColor: '#5C3D28',
    shadowColor: '#2A1D12',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 3,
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
  footnote: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    paddingBottom: 6,
    color: C.textSub,
    textAlign: 'center',
    flexShrink: 1,
  },
});
