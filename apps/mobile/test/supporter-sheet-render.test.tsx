// SupporterSheet 컴포넌트 렌더 회귀 테스트(비Skia Node 환경 · react-dom/server).
// - supporterStore: false 격리 및 K3/애도 72h 차단 시 null 렌더 확인
// - supporterStore: true 활성 시 28밤 두루마리 미니 견본(4주 x 7밤 = 28칸 + 낙관) · 2플랜 · 무료 계속하기 버튼 렌더 확인
// - 200% 글자 크기(fontScale: 2) 및 Reduce Motion 레이아웃 분기 확인
import { createRequire } from 'node:module';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const mockState = { fontScale: 1, reducedMotion: false };

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-flex-dir': flat.flexDirection as string | undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
          role: rest.accessibilityRole as string | undefined,
        },
        children as React.ReactNode,
      );
    };
  return {
    AccessibilityInfo: { announceForAccessibility: vi.fn() },
    Image: renderEl('img'),
    Platform: { OS: 'ios', select: (m: Record<string, unknown>) => m.ios ?? m.default },
    Pressable: renderEl('button'),
    StyleSheet: { create: <T,>(s: T) => s, flatten },
    Text: renderEl('span'),
    View: renderEl('div'),
  };
});

vi.mock('../src/ui/BottomSheet', () => ({
  BottomSheet: ({ visible, title, testID, children }: { visible: boolean; title: string; testID?: string; children?: React.ReactNode }) =>
    visible ? React.createElement('section', { 'data-testid': testID, 'data-title': title }, children) : null,
}));

vi.mock('../src/ui/type', () => ({
  KText: ({ children, style }: { children?: React.ReactNode; style?: unknown }) =>
    React.createElement('span', { 'data-style': style ? '1' : '0' }, children),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
  useFontScale: () => mockState.fontScale,
}));

vi.mock('../src/render/reduceMotion', () => ({
  useReduceMotion: () => mockState.reducedMotion,
}));

vi.mock('../src/assets/artV3Registry', () => ({
  getArtV3Source: (id: string) => ({ uri: `mock://${id}` }),
}));

import { setLanguagePref } from '../src/i18n';
import { evaluatePaywallGuard, setSupporterStoreOverride } from '../src/monetization';
import { SCROLL_PREVIEW_WEEKS, SupporterSheet, supporterSheetLayoutFor } from '../src/screens/SupporterSheet';

afterEach(() => {
  setSupporterStoreOverride(null);
  setLanguagePref('system');
  mockState.fontScale = 1;
  mockState.reducedMotion = false;
});

describe('SupporterSheet 렌더 & 28밤 두루마리 미니 견본 검증', () => {
  it('supporterStore: false 기본 상태에서는 아무것도 렌더하지 않는다', () => {
    const html = renderToStaticMarkup(React.createElement(SupporterSheet, { visible: true, onClose: () => {} }));
    expect(html).toBe('');
  });

  it('K3 위기·애도 72시간 쿨다운 가드가 차단하면 supporterStore가 켜져 있어도 아무것도 렌더하지 않는다', () => {
    setSupporterStoreOverride(true);
    const nowMs = Date.UTC(2026, 11, 26, 4, 0, 0); // KST 13:00
    const blocked = evaluatePaywallGuard({
      supporterStore: true,
      sessionAgeMs: 120_000,
      screen: 'GameHome',
      phase: 'day',
      isCrisis: false,
      isMourn: false,
      lastCrisisOrMournAtMs: nowMs - 3_600_000,
      nowMs,
      dayIndex: 28,
      postcardsShared: 10,
      scroll28Completed: true,
      source: 'user_settings',
    });
    expect(blocked).toEqual({ allowed: false, reason: 'blocked_k3_mourn_cooldown_72h' });

    const html = renderToStaticMarkup(
      React.createElement(SupporterSheet, { visible: true, onClose: () => {}, guardDecision: blocked }),
    );
    expect(html).toBe('');
  });

  it('supporterStore 활성 시 28밤 두루마리 미니 견본(4주 x 7밤 = 28칸 + 낙관)과 무료 계속하기 버튼이 KO/EN 모두 정상 렌더된다', () => {
    setSupporterStoreOverride(true);
    setLanguagePref('ko');
    expect(SCROLL_PREVIEW_WEEKS).toHaveLength(4);
    expect(SCROLL_PREVIEW_WEEKS.reduce((sum, week) => sum + week.length, 0)).toBe(28);

    const htmlKo = renderToStaticMarkup(React.createElement(SupporterSheet, { visible: true, onClose: () => {} }));
    expect(htmlKo).toContain('data-testid="supporter-sheet"');
    expect(htmlKo).toContain('data-testid="supporter-free-promise"');
    expect(htmlKo).toContain('data-testid="supporter-scroll-preview"');
    expect(htmlKo).toContain('data-testid="supporter-scroll-seal"');
    expect(htmlKo).toContain('data-testid="supporter-scroll-folio"');
    expect(htmlKo).toContain('data-testid="supporter-comparison-table"');
    expect(htmlKo).toContain('data-testid="supporter-primary-cta"');
    expect(htmlKo).toContain('data-testid="supporter-restore-btn"');
    expect(htmlKo).toContain('28밤 두루마리 견본');
    expect(htmlKo).toContain('data-testid="supporter-plan-supporter_yearly"');
    expect(htmlKo).toContain('data-testid="supporter-plan-atelier_lifetime"');
    expect(htmlKo).toContain('data-testid="supporter-continue-free"');
    expect(htmlKo).toContain('무료로 천천히 함께할게요');
    expect(htmlKo).toContain('이전 후원 복원하기');

    setLanguagePref('en');
    const htmlEn = renderToStaticMarkup(React.createElement(SupporterSheet, { visible: true, onClose: () => {} }));
    expect(htmlEn).toContain('28-Night Scroll Specimen');
    expect(htmlEn).toContain('Continue with Free');
    expect(htmlEn).toContain('Restore purchases');
  });

  it('200% 글자 크기(fontScale: 2)와 Reduce Motion(true)에서 스택 레이아웃·ScrollView 여백·무동작 피드백으로 전환된다', () => {
    expect(supporterSheetLayoutFor(1, false)).toEqual({
      largeText: false,
      stackPlanHead: false,
      contentPaddingBottom: 24,
      contentGap: 12,
      animatePress: true,
    });
    expect(supporterSheetLayoutFor(2, true)).toEqual({
      largeText: true,
      stackPlanHead: true,
      contentPaddingBottom: 36,
      contentGap: 14,
      animatePress: false,
    });

    setSupporterStoreOverride(true);
    mockState.fontScale = 2;
    mockState.reducedMotion = true;
    const html = renderToStaticMarkup(React.createElement(SupporterSheet, { visible: true, onClose: () => {} }));
    expect(html).toContain('data-flex-dir="column"');
  });
});
