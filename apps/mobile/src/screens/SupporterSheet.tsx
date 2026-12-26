// 정중한 한지 톤 28밤 두루마리 서포터 프리뷰 시트(기본 supporterStore: false 격리).
// - supporterStore === false 또는 guardDecision.allowed === false이면 아무것도 렌더하지 않는다(RC2 0% 영향).
// - 최상단에 핵심 치유 영구 무료 약속을 투명하게 표기한다.
// - 구독 강요 없이 2가지 정중한 선택지(연간 서실 서포터 · 평생 공방함)를 제공하며,
//   '무료로 계속하기' 버튼은 유료 선택 버튼과 동등한 대비·글자 크기·48px 이상 터치 높이를 보장한다.
// - 실제 결제 SDK 0줄: 플랜 탭 시 Painted-Door 관심 접수 콜백만 호출하고 정중한 준비 중 안내를 표시한다.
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
import { BottomSheet } from '../ui/BottomSheet';
import { KText, SANS, SERIF, track } from '../ui/type';

export { SUPPORTER_MIN_TOUCH_HEIGHT, shouldRenderSupporterSheet };

const C = PALETTE.day;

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
    void activeAdapter
      .recordInterest({
        event: 'supporter_sheet_opened',
        source,
        locale: getLocale(),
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
      contentContainerStyle={styles.content}
      testID="supporter-sheet"
    >
      <View style={styles.promiseBox} testID="supporter-free-promise">
        <KText style={styles.promiseTitle} serif="title">
          {t('supporter.freePromise.title')}
        </KText>
        <KText style={styles.promiseBody}>{t('supporter.freePromise.body')}</KText>
      </View>

      <KText style={styles.lead}>{t('supporter.lead')}</KText>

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
              style={[styles.planBtn, picked && styles.planBtnPicked]}
              accessibilityRole="button"
              accessibilityLabel={t('supporter.plan.a11y', { title, price, summary })}
              accessibilityState={{ selected: picked }}
              testID={`supporter-plan-${plan.id}`}
            >
              <View style={styles.planHead}>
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
        style={styles.freeBtn}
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
  content: { paddingTop: 14, paddingBottom: 24, gap: 12 },
  promiseBox: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: C.bgShade,
    borderWidth: 1,
    borderColor: C.wash,
    gap: 4,
  },
  promiseTitle: {
    fontFamily: SERIF,
    fontSize: 15,
    color: C.text,
    letterSpacing: track.serif(15),
  },
  promiseBody: {
    fontFamily: SANS,
    fontSize: 14,
    lineHeight: 20,
    color: C.text,
  },
  lead: {
    fontFamily: SANS,
    fontSize: 14,
    lineHeight: 21,
    color: C.textSub,
  },
  planList: { gap: 10 },
  planBtn: {
    minHeight: SUPPORTER_MIN_TOUCH_HEIGHT,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: C.bg,
    borderWidth: 1.5,
    borderColor: C.text,
    gap: 6,
  },
  planBtnPicked: {
    backgroundColor: C.bgShade,
    borderColor: C.accent,
  },
  planHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  planTitle: {
    fontFamily: SERIF,
    fontSize: 15,
    color: C.text,
    letterSpacing: track.serif(15),
  },
  planPrice: {
    fontFamily: SANS,
    fontSize: 15,
    color: C.text,
  },
  planSummary: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 19,
    color: C.textSub,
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
  },
  freeBtn: {
    minHeight: SUPPORTER_MIN_TOUCH_HEIGHT,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: C.bg,
    borderWidth: 1.5,
    borderColor: C.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  freeBtnText: {
    fontFamily: SANS,
    fontSize: 15,
    color: C.text,
  },
  footnote: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: C.textSub,
    textAlign: 'center',
  },
});
