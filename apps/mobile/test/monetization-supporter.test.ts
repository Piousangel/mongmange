// Studio OS v5 Wave 3 Stage 1 — 윤리적 수익화 가드(paywallGuard) · 기본 OFF 격리(supporterStore: false) ·
// 결제 어댑터(supporterAdapter) · 한지 톤 서포터 시트(SupporterSheet) 전수 단위 테스트.
import { PALETTE } from '@mong/core';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEV_BUILD_ON, FEATURE_DEFAULTS, bundledDefault, isOn, setFeature } from '../src/features';
import { messages, tIn, type MessageKey } from '../src/i18n';
import {
  FIRST_60S_MS,
  K3_MOURN_COOLDOWN_MS,
  ONBOARDING_SCREENS,
  SLEEP_RITUAL_PHASES,
  SUPPORTER_DAY_TRIGGER_MIN,
  SUPPORTER_MIN_TOUCH_HEIGHT,
  SUPPORTER_PLANS,
  SUPPORTER_POSTCARDS_TRIGGER_MIN,
  SUPPORTER_STORE_DEFAULT,
  SUPPORTER_STORE_FLAG,
  createPaintedDoorSupporterAdapter,
  evaluatePaywallGuard,
  findR11ForbiddenKeys,
  isR11CleanRecord,
  isSupporterStoreEnabled,
  safePurchaseSupporterPlan,
  safeRecordSupporterInterest,
  safeRestoreSupporterPlans,
  sanitizeSupporterInterestEvent,
  setSupporterStoreOverride,
  shouldAcknowledgeSupporterPurchase,
  shouldRenderSupporterSheet,
  SUPPORTER_COMPARISON_ROWS,
  type PaywallGuardInput,
  type SupporterBillingAdapter,
  type SupporterInterestEvent,
} from '../src/monetization';

const ROOT = path.resolve(__dirname, '../../..');
const readSrc = (rel: string) => readFileSync(path.join(ROOT, rel), 'utf8');

// KST 2026-12-25 13:00 (= UTC 04:00, 낮 06:00~20:59 구간)
const BASE_NOW_MS = Date.UTC(2026, 11, 25, 4, 0, 0);

function allowedInput(overrides: Partial<PaywallGuardInput> = {}): PaywallGuardInput {
  return {
    supporterStore: true,
    sessionAgeMs: FIRST_60S_MS + 30_000,
    screen: 'GameHome',
    phase: 'day',
    isCrisis: false,
    isMourn: false,
    lastCrisisOrMournAtMs: null,
    nowMs: BASE_NOW_MS,
    dayIndex: SUPPORTER_DAY_TRIGGER_MIN,
    postcardsShared: 0,
    scroll28Completed: false,
    source: 'milestone',
    dismissedRecently: false,
    ...overrides,
  };
}

afterEach(() => {
  setSupporterStoreOverride(null);
  setFeature('supporterStore', null);
});

describe('1. 기능 플래그 기본 OFF 격리 (supporterStore: false)', () => {
  it('FEATURE_DEFAULTS.supporterStore와 SUPPORTER_STORE_DEFAULT는 false이며 DEV_BUILD_ON에도 포함되지 않는다', () => {
    expect(SUPPORTER_STORE_FLAG).toBe('supporterStore');
    expect(SUPPORTER_STORE_DEFAULT).toBe(false);
    expect(FEATURE_DEFAULTS.supporterStore).toBe(false);
    expect(DEV_BUILD_ON).not.toContain('supporterStore');
    expect(bundledDefault('supporterStore', false)).toBe(false);
    expect(bundledDefault('supporterStore', true)).toBe(false);
    expect(isOn('supporterStore')).toBe(false);
    expect(isSupporterStoreEnabled()).toBe(false);
  });

  it('supporterStore === false이면 Day 7·엽서 3회·28밤 완주·설정 직접 열기에서도 100% disabled_by_flag 차단되고 시트도 렌더되지 않는다', () => {
    const decision = evaluatePaywallGuard(
      allowedInput({
        supporterStore: false,
        dayIndex: 28,
        postcardsShared: 10,
        scroll28Completed: true,
        source: 'user_settings',
      }),
    );
    expect(decision).toEqual({ allowed: false, reason: 'disabled_by_flag' });
    expect(shouldRenderSupporterSheet({ enabled: false, visible: true })).toBe(false);
    expect(shouldRenderSupporterSheet({ enabled: true, visible: true, guardDecision: decision })).toBe(false);
    expect(
      shouldRenderSupporterSheet({
        enabled: true,
        visible: true,
        guardDecision: { allowed: true, reason: 'allowed_scroll_28' },
      }),
    ).toBe(true);
    expect(SUPPORTER_MIN_TOUCH_HEIGHT).toBeGreaterThanOrEqual(48);
  });

  it('개발·테스트 오버라이드로 켜고 다시 null로 복귀하면 즉시 기본 OFF로 돌아간다', () => {
    expect(isSupporterStoreEnabled()).toBe(false);
    setSupporterStoreOverride(true);
    expect(isSupporterStoreEnabled()).toBe(true);
    setSupporterStoreOverride(null);
    expect(isSupporterStoreEnabled()).toBe(false);
  });
});

describe('2. paywallGuard 4대 하드 차단 규칙 및 우선순위', () => {
  it('차단 2 (첫 60초 온보딩 보호): sessionAgeMs < 60,000ms·비정상 수치·온보딩 화면은 무조건 blocked_first_60s', () => {
    for (const age of [0, 1, 30_000, FIRST_60S_MS - 1, -100, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(evaluatePaywallGuard(allowedInput({ sessionAgeMs: age, source: 'user_settings' })), `age=${age}`).toEqual({
        allowed: false,
        reason: 'blocked_first_60s',
      });
    }
    // 경계값: 정확히 60,000ms면 통과
    expect(evaluatePaywallGuard(allowedInput({ sessionAgeMs: FIRST_60S_MS }))).toEqual({
      allowed: true,
      reason: 'allowed_day_7',
    });

    for (const screen of ONBOARDING_SCREENS) {
      expect(evaluatePaywallGuard(allowedInput({ screen, source: 'user_settings' })), screen).toEqual({
        allowed: false,
        reason: 'blocked_first_60s',
      });
    }
    expect(evaluatePaywallGuard(allowedInput({ screen: 'introscreen' }))).toEqual({
      allowed: false,
      reason: 'blocked_first_60s',
    });
  });

  it('차단 3 (취침 직전·수면 중 보호): bedtime/sleeping/night_ritual 등 수면 단계는 무조건 blocked_sleep_ritual', () => {
    for (const phase of SLEEP_RITUAL_PHASES) {
      expect(
        evaluatePaywallGuard(allowedInput({ phase, dayIndex: 28, scroll28Completed: true, source: 'user_settings' })),
        phase,
      ).toEqual({
        allowed: false,
        reason: 'blocked_sleep_ritual',
      });
    }
    expect(evaluatePaywallGuard(allowedInput({ phase: 'BEDTIME' }))).toEqual({
      allowed: false,
      reason: 'blocked_sleep_ritual',
    });

    // KST 21:00~05:59 시계 차단 (phase가 'day'여도 밤 시간대에는 무조건 차단)
    const kst2100 = Date.UTC(2026, 11, 25, 12, 0, 0); // KST 21:00
    const kst0230 = Date.UTC(2026, 11, 25, 17, 30, 0); // KST 02:30
    const kst0559 = Date.UTC(2026, 11, 25, 20, 59, 0); // KST 05:59
    for (const nightMs of [kst2100, kst0230, kst0559]) {
      expect(
        evaluatePaywallGuard(allowedInput({ phase: 'day', nowMs: nightMs, source: 'user_settings' })),
        `nightMs=${nightMs}`,
      ).toEqual({
        allowed: false,
        reason: 'blocked_sleep_ritual',
      });
    }
    // KST 06:00 / 20:59 낮 경계는 허용
    expect(evaluatePaywallGuard(allowedInput({ nowMs: Date.UTC(2026, 11, 25, 21, 0, 0) }))).toEqual({
      allowed: true,
      reason: 'allowed_day_7',
    });
    expect(evaluatePaywallGuard(allowedInput({ nowMs: Date.UTC(2026, 11, 25, 11, 59, 0) }))).toEqual({
      allowed: true,
      reason: 'allowed_day_7',
    });
  });

  it('차단 4 (K3 위기·애도 당일 + 직후 72시간 쿨다운 보호): 모든 긍정 조건과 설정 직접 열기보다 최우선 하드 차단', () => {
    const allPositive = {
      dayIndex: 30,
      postcardsShared: 12,
      scroll28Completed: true,
      source: 'user_settings' as const,
      sessionAgeMs: 600_000,
    };

    // 당일 crisis / mourn
    expect(evaluatePaywallGuard(allowedInput({ ...allPositive, isCrisis: true }))).toEqual({
      allowed: false,
      reason: 'blocked_k3_mourn_cooldown_72h',
    });
    expect(evaluatePaywallGuard(allowedInput({ ...allPositive, isMourn: true }))).toEqual({
      allowed: false,
      reason: 'blocked_k3_mourn_cooldown_72h',
    });

    // 72시간 미만 경과(0ms, 1시간, 71시간 59분 59.999초)
    expect(K3_MOURN_COOLDOWN_MS).toBe(72 * 60 * 60 * 1000);
    for (const elapsed of [0, 1, 3_600_000, 48 * 3_600_000, K3_MOURN_COOLDOWN_MS - 1]) {
      expect(
        evaluatePaywallGuard(
          allowedInput({
            ...allPositive,
            lastCrisisOrMournAtMs: BASE_NOW_MS - elapsed,
          }),
        ),
        `elapsed=${elapsed}`,
      ).toEqual({
        allowed: false,
        reason: 'blocked_k3_mourn_cooldown_72h',
      });
    }

    // 경계값: 정확히 72시간(259,200,000ms) 경과 시 쿨다운 해제
    expect(
      evaluatePaywallGuard(
        allowedInput({
          lastCrisisOrMournAtMs: BASE_NOW_MS - K3_MOURN_COOLDOWN_MS,
          dayIndex: 7,
        }),
      ),
    ).toEqual({
      allowed: true,
      reason: 'allowed_day_7',
    });
  });

  it('차단 4 fail-closed: 미래·음수·NaN·Infinity 등 비정상 타임스탬프는 무조건 안전 측 차단', () => {
    const abnormalLast = [
      BASE_NOW_MS + 1, // 미래 1ms
      BASE_NOW_MS + 86_400_000, // 미래 1일
      -1, // 음수
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ];
    for (const lastCrisisOrMournAtMs of abnormalLast) {
      expect(
        evaluatePaywallGuard(allowedInput({ lastCrisisOrMournAtMs, dayIndex: 28, scroll28Completed: true })),
        `last=${String(lastCrisisOrMournAtMs)}`,
      ).toEqual({
        allowed: false,
        reason: 'blocked_k3_mourn_cooldown_72h',
      });
    }

    // nowMs가 비정상이고 K3/애도 이력이 있을 때도 fail-closed
    for (const nowMs of [Number.NaN, -1, Number.POSITIVE_INFINITY]) {
      expect(
        evaluatePaywallGuard(allowedInput({ nowMs, lastCrisisOrMournAtMs: BASE_NOW_MS - K3_MOURN_COOLDOWN_MS - 10_000 })),
        `now=${String(nowMs)}`,
      ).toEqual({
        allowed: false,
        reason: 'blocked_k3_mourn_cooldown_72h',
      });
    }
  });

  it('소프트 노출 조건(Day 7 / 엽서 3회 / 28밤 완주 / user_settings)과 dismissedRecently 쿨다운', () => {
    // 조건 미달
    expect(
      evaluatePaywallGuard(allowedInput({ dayIndex: 6, postcardsShared: 2, scroll28Completed: false, source: 'milestone' })),
    ).toEqual({
      allowed: false,
      reason: 'blocked_milestone_not_reached',
    });

    // Day 7 도달
    expect(evaluatePaywallGuard(allowedInput({ dayIndex: SUPPORTER_DAY_TRIGGER_MIN, postcardsShared: 0 }))).toEqual({
      allowed: true,
      reason: 'allowed_day_7',
    });

    // 엽서 3회 도달
    expect(
      evaluatePaywallGuard(allowedInput({ dayIndex: 2, postcardsShared: SUPPORTER_POSTCARDS_TRIGGER_MIN, source: 'postcard_share' })),
    ).toEqual({
      allowed: true,
      reason: 'allowed_postcards_3',
    });

    // 28밤 두루마리 완주
    expect(evaluatePaywallGuard(allowedInput({ dayIndex: 1, postcardsShared: 0, scroll28Completed: true, source: 'scroll_28' }))).toEqual({
      allowed: true,
      reason: 'allowed_scroll_28',
    });

    // 사용자가 설정/서실에서 직접 연 경우
    expect(evaluatePaywallGuard(allowedInput({ dayIndex: 0, postcardsShared: 0, scroll28Completed: false, source: 'user_settings' }))).toEqual({
      allowed: true,
      reason: 'allowed_user_settings',
    });

    // 최근 닫기 쿨다운: 자동 제안은 차단, 사용자가 설정에서 직접 연 경우는 허용
    expect(evaluatePaywallGuard(allowedInput({ dayIndex: 14, dismissedRecently: true, source: 'milestone' }))).toEqual({
      allowed: false,
      reason: 'blocked_dismissed_recently',
    });
    expect(evaluatePaywallGuard(allowedInput({ dayIndex: 14, dismissedRecently: true, source: 'user_settings' }))).toEqual({
      allowed: true,
      reason: 'allowed_user_settings',
    });
  });
});

describe('3. R11 무추적 불변식(수면 시각·수면 시간·연속 스트릭·건강지표 0건)', () => {
  it('findR11ForbiddenKeys가 수면·스트릭·건강지표·PII 금지 키를 빠짐없이 탐지한다', () => {
    const polluted = {
      bedtime: '23:30',
      sleepDuration: 420,
      sleepHours: 7,
      streak: 14,
      consecutiveDays: 7,
      heartRate: 62,
      hrv: 48,
      remSleep: 90,
      email: 'a@b.com',
      nested: { sleepTime: 100, steps: 5000 },
    };
    const hits = findR11ForbiddenKeys(polluted);
    expect(hits).toEqual(
      expect.arrayContaining([
        'bedtime',
        'sleepDuration',
        'sleepHours',
        'streak',
        'consecutiveDays',
        'heartRate',
        'hrv',
        'remSleep',
        'email',
        'nested.sleepTime',
        'nested.steps',
      ]),
    );
    expect(isR11CleanRecord(polluted)).toBe(false);
  });

  it('paywallGuard 입·출력과 Painted-Door 계측 페이로드에는 R11 금지 키가 단 1개도 없다', () => {
    const input = allowedInput();
    const decision = evaluatePaywallGuard(input);
    const event: SupporterInterestEvent = {
      event: 'supporter_plan_tapped',
      planId: 'supporter_yearly',
      source: 'scroll_28',
      locale: 'ko',
    };
    expect(findR11ForbiddenKeys(input)).toEqual([]);
    expect(findR11ForbiddenKeys(decision)).toEqual([]);
    expect(findR11ForbiddenKeys(event)).toEqual([]);
    expect(isR11CleanRecord(input)).toBe(true);
    expect(isR11CleanRecord(decision)).toBe(true);
    expect(isR11CleanRecord(event)).toBe(true);
  });
});

describe('4. SupporterBillingAdapter & Painted-Door 어댑터(SDK 0줄 · 네트워크 0건)', () => {
  it('2가지 정중한 플랜(연간 서실 서포터 · 평생 공방함)을 제공하고 실제 결제 대신 interest_recorded만 반환한다', async () => {
    const spy = vi.fn();
    const adapter = createPaintedDoorSupporterAdapter({ onEvent: spy });
    expect(adapter.mode).toBe('painted_door');

    const plans = await adapter.listPlans();
    expect(plans).toHaveLength(2);
    expect(plans.map((p) => p.id)).toEqual(['supporter_yearly', 'atelier_lifetime']);
    expect(plans.map((p) => p.kind)).toEqual(['subscription_yearly', 'one_time_lifetime']);
    expect(plans).toEqual(SUPPORTER_PLANS);

    await adapter.recordInterest({ event: 'supporter_sheet_opened', source: 'scroll_28', locale: 'ko' });
    await adapter.recordInterest({ event: 'supporter_plan_tapped', planId: 'atelier_lifetime', source: 'scroll_28', locale: 'ko' });
    await adapter.recordInterest({ event: 'supporter_continue_free_tapped', source: 'scroll_28', locale: 'en' });

    const recorded = adapter.getRecordedEvents();
    expect(recorded).toHaveLength(3);
    expect(spy).toHaveBeenCalledTimes(3);
    for (const ev of recorded) {
      expect(isR11CleanRecord(ev)).toBe(true);
    }

    const res = await adapter.purchase('atelier_lifetime');
    expect(res).toEqual({
      status: 'interest_recorded',
      planId: 'atelier_lifetime',
      messageKey: 'supporter.paintedDoor.ack',
    });

    const restored = await adapter.restore();
    expect(restored).toEqual({ status: 'none', restoredPlanIds: [] });

    adapter.clearRecordedEvents();
    expect(adapter.getRecordedEvents()).toEqual([]);
  });

  it('화이트리스트 밖 필드나 오염된 R11 키가 섞여 들어와도 sanitizeSupporterInterestEvent가 완전히 제거한다', () => {
    const dirty = {
      event: 'supporter_plan_tapped',
      planId: 'supporter_yearly',
      source: 'user_settings',
      locale: 'ko',
      sleepDuration: 420,
      streak: 12,
      email: 'leak@example.com',
    } as unknown as SupporterInterestEvent;
    const clean = sanitizeSupporterInterestEvent(dirty);
    expect(clean).toEqual({
      event: 'supporter_plan_tapped',
      planId: 'supporter_yearly',
      source: 'user_settings',
      locale: 'ko',
    });
    expect(Object.keys(clean!)).toEqual(['event', 'planId', 'source', 'locale']);
    expect(isR11CleanRecord(clean)).toBe(true);

    // 잘못된 이벤트 이름은 거부
    expect(
      sanitizeSupporterInterestEvent({
        event: 'unknown_event' as SupporterInterestEvent['event'],
        source: 'milestone',
        locale: 'ko',
      }),
    ).toBeNull();
  });

  it('monetization 모듈에 결제 SDK·외부 네트워크 호출(fetch/XMLHttpRequest/storekit/billing)이 0건이다', () => {
    for (const rel of [
      'apps/mobile/src/monetization/featureFlags.ts',
      'apps/mobile/src/monetization/paywallGuard.ts',
      'apps/mobile/src/monetization/supporterAdapter.ts',
      'apps/mobile/src/screens/SupporterSheet.tsx',
    ]) {
      const src = readSrc(rel);
      expect(src, rel).not.toMatch(/\bfetch\(|XMLHttpRequest|react-native-iap|purchases-js|revenuecat|expo-in-app-purchases/i);
    }
  });
});

describe('5. SupporterSheet 한지 톤 · KO/EN 현지화 · 죄책감/다크패턴 0% · a11y 48px 보장', () => {
  const SUPPORTER_KEYS = Object.keys(messages('ko')).filter((k) => k.startsWith('supporter.')) as MessageKey[];

  it('KO/EN 모든 supporter.* 문구에 투명한 영구 무료 약속·2가지 정중한 선택지·무료 계속하기·Painted-Door 안내가 있고 죄책감/다크패턴/느낌표가 0건이다', () => {
    expect(SUPPORTER_KEYS.length).toBeGreaterThanOrEqual(12);

    // 핵심 문구 검증
    expect(tIn('ko', 'supporter.freePromise.body')).toContain('영원히 무료');
    expect(tIn('en', 'supporter.freePromise.body')).toContain('free forever');
    expect(tIn('ko', 'supporter.plan.yearly.price')).toBe('₩24,000 / 년');
    expect(tIn('en', 'supporter.plan.yearly.price')).toBe('$17.99 / yr');
    expect(tIn('ko', 'supporter.plan.lifetime.price')).toBe('₩39,000 평생');
    expect(tIn('en', 'supporter.plan.lifetime.price')).toBe('$29.99 once');
    expect(tIn('ko', 'supporter.continueFree')).toBe('무료로 천천히 함께할게요');
    expect(tIn('en', 'supporter.continueFree')).toBe('Continue with Free');
    expect(tIn('ko', 'supporter.restore.btn')).toBe('이전 후원 복원하기');
    expect(tIn('en', 'supporter.restore.btn')).toBe('Restore purchases');
    expect(SUPPORTER_COMPARISON_ROWS).toHaveLength(6);
    expect(tIn('ko', 'supporter.paintedDoor.ack')).toContain('관심만 조용히 남겨두었어요');
    expect(tIn('en', 'supporter.paintedDoor.ack')).toContain('noted your interest');

    // 죄책감·벌칙·스트릭·카운트다운·가짜 할인·느낌표·이모지 0건
    const DARK_PATTERN_RE =
      /죄책감|벌칙|스트릭|연속\s*기록|안\s*쉴래요|포기할래요|놓치지\s*마|마감\s*임박|오늘만|특가|할인\s*종료|\d+%\s*OFF|guilt|penalt|punish|streak|limited\s*time|expires?\s*in|don't\s*miss|[!！]|\p{Extended_Pictographic}/iu;
    for (const loc of ['ko', 'en'] as const) {
      for (const k of SUPPORTER_KEYS) {
        const text = messages(loc)[k];
        expect(text, `${loc}:${k}`).not.toMatch(DARK_PATTERN_RE);
      }
    }
  });

  it('SupporterSheet.tsx는 supporterStore OFF 시 null 반환(RC2 0% 영향) · 48px+ 터치 높이 · 무료 계속하기 동등 시인성 · a11y 속성을 갖춘다', () => {
    const src = readSrc('apps/mobile/src/screens/SupporterSheet.tsx');
    // 기본 OFF 격리: useSupporterStoreEnabled + !canRender -> return null
    expect(src).toContain('useSupporterStoreEnabled()');
    expect(src).toContain('if (!canRender) return null;');
    expect(src).toContain('export { SUPPORTER_MIN_TOUCH_HEIGHT, shouldRenderSupporterSheet };');
    // 유료 선택 버튼과 무료 계속하기 버튼 모두 동일 48px 최소 높이·동일 1.5px 테두리·동일 15pt 글자·동일 C.text 대비
    expect(src).toMatch(/planBtn:\s*\{[\s\S]*?minHeight:\s*SUPPORTER_MIN_TOUCH_HEIGHT[\s\S]*?borderWidth:\s*1\.5[\s\S]*?borderColor:\s*C\.text/);
    expect(src).toMatch(/freeBtn:\s*\{[\s\S]*?minHeight:\s*SUPPORTER_MIN_TOUCH_HEIGHT[\s\S]*?borderWidth:\s*1\.5[\s\S]*?borderColor:\s*C\.text/);
    expect(src).toMatch(/freeBtnText:\s*\{[\s\S]*?fontSize:\s*15[\s\S]*?color:\s*C\.text/);
    // 접근성 역할·라벨 및 Painted-Door 안내 liveRegion/iOS VoiceOver
    expect(src).toContain('accessibilityRole="button"');
    expect(src).toContain("accessibilityLabel={t('supporter.continueFree.a11y')}");
    expect(src).toContain('accessibilityLiveRegion="polite"');
    expect(src).toContain("AccessibilityInfo.announceForAccessibility(t('supporter.paintedDoor.ack'))");
    // Painted-Door 3대 이벤트 기록
    expect(src).toContain("event: 'supporter_sheet_opened'");
    expect(src).toContain("event: 'supporter_plan_tapped'");
    expect(src).toContain("event: 'supporter_continue_free_tapped'");
    // 기존 한지 BottomSheet 및 PALETTE.day 토큰 사용
    expect(src).toContain("import { BottomSheet } from '../ui/BottomSheet'");
    expect(src).toContain('const C = PALETTE.day;');
    // GameApp.tsx는 supporterFlagOn + evaluatePaywallGuard 이중 가드 뒤에서만 SupporterSheet를 마운트한다(supporterStore: false 기본 0% 영향)
    const gameApp = readSrc('apps/mobile/src/game/GameApp.tsx');
    expect(gameApp).toContain('useSupporterStoreEnabled()');
    expect(gameApp).toContain('evaluatePaywallGuard(');
    expect(gameApp).toContain('{supporterFlagOn && (');
    expect(gameApp).toContain('<SupporterSheet');
  });
});

describe('6. Wave 5 SupporterSheet 잔여 Low-1(AAA 대비) · Low-2(Promise 방어 & purchase 상태 분기)', () => {
  const wcagLuminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrastRatio = (a: string, b: string) => {
    const [hi, lo] = [wcagLuminance(a), wcagLuminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  it('[Low-1] 플랜 선택 상태(planBtnPicked: C.bgShade #E3DACA)에서 planSummary가 C.text(#2A2622)로 전환되어 AAA 대비(>= 10.8:1)를 달성한다', () => {
    const ratio = contrastRatio(PALETTE.day.text, PALETTE.day.bgShade);
    expect(PALETTE.day.bgShade).toBe('#E3DACA');
    expect(PALETTE.day.text).toBe('#2A2622');
    expect(ratio).toBeGreaterThanOrEqual(10.8);
    expect(ratio).toBeLessThan(10.9);

    const src = readSrc('apps/mobile/src/screens/SupporterSheet.tsx');
    expect(src).toMatch(/planSummaryPicked:\s*\{\s*color:\s*C\.text,\s*\}/);
    expect(src).toContain('style={[styles.planSummary, picked && styles.planSummaryPicked]}');
  });

  it('[Low-2] shouldAcknowledgeSupporterPurchase · safePurchaseSupporterPlan · safeRecordSupporterInterest가 취소·불가·거부·동기 예외를 안전하게 처리한다', async () => {
    expect(
      shouldAcknowledgeSupporterPurchase({
        status: 'interest_recorded',
        planId: 'supporter_yearly',
        messageKey: 'supporter.paintedDoor.ack',
      }),
    ).toBe(true);
    expect(
      shouldAcknowledgeSupporterPurchase({
        status: 'purchased',
        planId: 'atelier_lifetime',
        messageKey: 'supporter.paintedDoor.ack',
      }),
    ).toBe(true);
    expect(
      shouldAcknowledgeSupporterPurchase({
        status: 'cancelled',
        planId: 'supporter_yearly',
        messageKey: 'supporter.paintedDoor.ack',
      }),
    ).toBe(false);
    expect(
      shouldAcknowledgeSupporterPurchase({
        status: 'unavailable',
        planId: 'atelier_lifetime',
        messageKey: 'supporter.paintedDoor.ack',
      }),
    ).toBe(false);
    expect(shouldAcknowledgeSupporterPurchase(null)).toBe(false);
    expect(shouldAcknowledgeSupporterPurchase(undefined)).toBe(false);

    // Painted-Door 정상 접수
    const pdAdapter = createPaintedDoorSupporterAdapter();
    expect(await safePurchaseSupporterPlan(pdAdapter, 'supporter_yearly')).toEqual({
      acknowledged: true,
      result: {
        status: 'interest_recorded',
        planId: 'supporter_yearly',
        messageKey: 'supporter.paintedDoor.ack',
      },
    });
    expect(
      await safeRecordSupporterInterest(pdAdapter, {
        event: 'supporter_continue_free_tapped',
        source: 'milestone',
        locale: 'ko',
      }),
    ).toBe(true);

    // cancelled / unavailable 반환 시 acknowledged === false (잘못된 ack 표시 차단)
    for (const status of ['cancelled', 'unavailable'] as const) {
      const adapter: Pick<SupporterBillingAdapter, 'purchase'> = {
        purchase: async (planId) => ({ status, planId, messageKey: 'supporter.paintedDoor.ack' }),
      };
      const out = await safePurchaseSupporterPlan(adapter, 'atelier_lifetime');
      expect(out.acknowledged, status).toBe(false);
      expect(out.result?.status, status).toBe(status);
    }

    // 비동기 reject 및 동기 throw 모두 unhandled rejection 없이 흡수
    const rejectingAdapter: Pick<SupporterBillingAdapter, 'recordInterest' | 'purchase'> = {
      recordInterest: async () => {
        throw new Error('record_rejected');
      },
      purchase: async () => {
        throw new Error('purchase_rejected');
      },
    };
    expect(
      await safeRecordSupporterInterest(rejectingAdapter, {
        event: 'supporter_plan_tapped',
        planId: 'supporter_yearly',
        source: 'scroll_28',
        locale: 'ko',
      }),
    ).toBe(false);
    expect(await safePurchaseSupporterPlan(rejectingAdapter, 'supporter_yearly')).toEqual({
      acknowledged: false,
      result: null,
    });

    const syncThrowAdapter: Pick<SupporterBillingAdapter, 'recordInterest' | 'purchase'> = {
      recordInterest: () => {
        throw new Error('sync_record_throw');
      },
      purchase: () => {
        throw new Error('sync_purchase_throw');
      },
    };
    expect(
      await safeRecordSupporterInterest(syncThrowAdapter, {
        event: 'supporter_continue_free_tapped',
        source: 'user_settings',
        locale: 'en',
      }),
    ).toBe(false);
    expect(await safePurchaseSupporterPlan(syncThrowAdapter, 'atelier_lifetime')).toEqual({
      acknowledged: false,
      result: null,
    });

    // safeRestoreSupporterPlans: 정상 none/restored 및 동기·비동기 예외 안전 흡수(Apple 3.1.1)
    expect(await safeRestoreSupporterPlans(pdAdapter)).toEqual({ status: 'none', restoredPlanIds: [] });
    expect(
      await safeRestoreSupporterPlans({
        restore: async () => ({ status: 'restored', restoredPlanIds: ['atelier_lifetime'] }),
      }),
    ).toEqual({ status: 'restored', restoredPlanIds: ['atelier_lifetime'] });
    expect(
      await safeRestoreSupporterPlans({
        restore: async () => {
          throw new Error('restore_rejected');
        },
      }),
    ).toEqual({ status: 'unavailable', restoredPlanIds: [] });
    expect(
      await safeRestoreSupporterPlans({
        restore: () => {
          throw new Error('restore_sync_throw');
        },
      }),
    ).toEqual({ status: 'unavailable', restoredPlanIds: [] });

    // SupporterSheet.tsx에서 handlePrimaryCta·handleContinueFree·handleRestore가 safe 헬퍼를 연결했는지 확인
    const src = readSrc('apps/mobile/src/screens/SupporterSheet.tsx');
    expect(src).toContain('safeRecordSupporterInterest(activeAdapter, {');
    expect(src).toContain('const { acknowledged } = await safePurchaseSupporterPlan(activeAdapter, planId);');
    expect(src).toContain('safeRestoreSupporterPlans(activeAdapter)');
    expect(src).toContain('setInterestNoted(acknowledged);');
    expect(src).toContain("if (acknowledged && Platform.OS === 'ios')");
    expect(src).not.toMatch(/setInterestNoted\(true\)/);
  });
});

describe('7. Wave 6 SupporterSheet 28밤 두루마리 미니 견본 · useEffect 동기 throw 방어 · 200% 글자 크기 & Reduce Motion', () => {
  it('useEffect 포함 모든 관심 기록 호출이 safeRecordSupporterInterest로 통일되어 동기 throw까지 100% 방어한다', async () => {
    const src = readSrc('apps/mobile/src/screens/SupporterSheet.tsx');
    expect(src).not.toMatch(/activeAdapter\s*\.\s*recordInterest\s*\(/);
    expect(src).not.toMatch(/activeAdapter\s*\.\s*purchase\s*\(/);
    const safeCalls = src.match(/safeRecordSupporterInterest\(\s*activeAdapter/g) ?? [];
    expect(safeCalls.length).toBe(3); // supporter_sheet_opened, supporter_plan_tapped, supporter_continue_free_tapped

    // supporter_sheet_opened 경로에서 동기 throw 발생 시 예외 전파 없이 false 반환
    const throwingOpenAdapter: Pick<SupporterBillingAdapter, 'recordInterest'> = {
      recordInterest: () => {
        throw new Error('sync_open_throw');
      },
    };
    await expect(
      safeRecordSupporterInterest(throwingOpenAdapter, {
        event: 'supporter_sheet_opened',
        source: 'milestone',
        locale: 'ko',
      }),
    ).resolves.toBe(false);
  });

  it('순수 RN View/KText와 한지·먹·금박·주홍 낙관(#B84336) 토큰만으로 28밤 두루마리 미니 견본을 구성한다(이미지·신규 SDK 0)', () => {
    const src = readSrc('apps/mobile/src/screens/SupporterSheet.tsx');
    expect(src).toContain('testID="supporter-scroll-preview"');
    expect(src).toContain('testID="supporter-scroll-seal"');
    expect(src).toContain('testID="supporter-scroll-folio"');
    expect(src).toContain("const SEAL_VERMILION = '#B84336';");
    expect(src).toContain('const GOLD_FOIL = PALETTE.night.gold;');
    expect(src).not.toMatch(/<Image\b|\bImage\b/);
    expect(src).not.toMatch(/require\(['"][^'"]*\.(png|jpe?g|webp|svg)/i);

    // KO/EN 신규 견본 문구 검증
    expect(tIn('ko', 'supporter.preview.title')).toBe('28밤 두루마리 견본');
    expect(tIn('en', 'supporter.preview.title')).toBe('28-Night Scroll Specimen');
    expect(tIn('ko', 'supporter.preview.seal')).toBe('몽');
    expect(tIn('en', 'supporter.preview.seal')).toBe('M');
    expect(tIn('ko', 'supporter.preview.caption')).toContain('두루마리 PDF');
    expect(tIn('en', 'supporter.preview.caption')).toContain('scroll PDF');
  });

  it('200% 글자 크기(useFontScale · flexShrink · stackPlanHead · ScrollView 여백)와 Reduce Motion(useReduceMotion)을 준수한다', () => {
    const src = readSrc('apps/mobile/src/screens/SupporterSheet.tsx');
    expect(src).toContain('useFontScale()');
    expect(src).toContain('useReduceMotion()');
    expect(src).toContain('supporterSheetLayoutFor(fontScale, reducedMotion)');
    expect(src).toContain('planHeadStacked');
    expect(src).toContain('btnPressedReduced');
    expect(src).toContain('paddingBottom: layout.contentPaddingBottom');
    expect((src.match(/flexShrink:\s*1/g) ?? []).length).toBeGreaterThanOrEqual(8);
  });

  it('supporterStore: false 기본 격리 · K3/애도 72h fail-closed · R11 무추적 불변식이 Wave 6 변경 후에도 그대로 유지된다', () => {
    expect(FEATURE_DEFAULTS.supporterStore).toBe(false);
    expect(isSupporterStoreEnabled()).toBe(false);
    expect(
      evaluatePaywallGuard(
        allowedInput({
          supporterStore: true,
          isCrisis: false,
          isMourn: false,
          lastCrisisOrMournAtMs: BASE_NOW_MS - (K3_MOURN_COOLDOWN_MS - 1000),
          source: 'user_settings',
          scroll28Completed: true,
        }),
      ),
    ).toEqual({ allowed: false, reason: 'blocked_k3_mourn_cooldown_72h' });

    const openedEv: SupporterInterestEvent = {
      event: 'supporter_sheet_opened',
      source: 'scroll_28',
      locale: 'ko',
    };
    expect(isR11CleanRecord(openedEv)).toBe(true);
    expect(findR11ForbiddenKeys(openedEv)).toEqual([]);
  });
});
