// Phase 1 뭉실단 통일 수채·과슈 UI & 비차단 보강(M-R2-1 · L-R2-1) 통합 검증 테스트.
// - saveRaisingStateAsync setItem 실패 시 호출자 reject 전파 + unhandledRejection 0건 검증
// - isValidEpochMs(ms >= 1) 정밀 경계 검증
// - Phase1RaisingShell 5개 뷰(마루 · 다과/돌보기 시트 · 보자기 외출 · 귀환 엽서 · 4분기 성장 도감) 렌더 및 상태 전이 검증
// - QA-3 금지어 · 감탄부호(!) · 코칭 어조(~해 보세요) · 0-누끼/0-폼 불변식 전수 스캔
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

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
          'data-top': flat.top !== undefined ? String(flat.top) : undefined,
          'data-bottom': flat.bottom !== undefined ? String(flat.bottom) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
          role: rest.accessibilityRole as string | undefined,
        },
        children as React.ReactNode,
      );
    };
  return {
    Image: renderEl('img'),
    Platform: { OS: 'ios', select: (m: Record<string, unknown>) => m.ios ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: renderEl('div'),
    StyleSheet: {
      create: <T,>(s: T) => s,
      flatten,
      hairlineWidth: 1,
    },
    Text: renderEl('span'),
    View: renderEl('div'),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

vi.mock('../src/feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../src/ui/type', () => ({
  KText: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement('span', { 'data-testid': testID }, children),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
}));

vi.mock('../src/screens/phase1/phase1Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/screens/phase1/phase1Assets')>();
  return {
    ...actual,
    getPhase1SceneSource: (id: string) => ({ uri: `mock://phase1/${id}` }),
    getOutingPostcardImage: (dest: string) => ({ uri: `mock://postcard/${dest}` }),
  };
});

import { messages, setLanguagePref } from '../src/i18n';
import {
  OUTING_DURATION_MS,
  createInitialPhase1RaisingState,
  createPhase1RaisingStore,
  isValidEpochMs,
  loadRaisingStateAsync,
  reducePhase1Raising,
  saveRaisingStateAsync,
  type AsyncKeyValueStore,
  type KeyValueStore,
} from '../src/raising';
import { Phase1RaisingShell } from '../src/screens/phase1/Phase1RaisingShell';

const APP_DIR = path.resolve(__dirname, '..');
const PHASE1_UI_DIR = path.join(APP_DIR, 'src/screens/phase1');
const PHASE1_ASSETS_DIR = path.join(APP_DIR, 'assets/phase1');

const QA3_FORBIDDEN_RE = /배부름|배불|허기|배고|굶|full|hungr|starv|그만|충분|다 먹|많이 먹/i;
const EXCLAMATION_RE = /[!！]/;
const COACHING_RE = /해\s*보세요|보세요/;

function createMemKV(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getString: (k) => map.get(k),
    set: (k, v) => {
      map.set(k, v);
    },
    remove: (k) => {
      map.delete(k);
    },
  };
}

function kstMs(year: number, month1: number, day: number, hour: number, min = 0): number {
  return Date.UTC(year, month1 - 1, day, hour - 9, min, 0);
}

afterEach(() => {
  setLanguagePref('system');
});

describe('1. 트랙 2 Red-Team 비차단 보강(M-R2-1 · L-R2-1)', () => {
  it('[M-R2-1] saveRaisingStateAsync setItem 실패 시 호출자에게 정상 reject 전파 + unhandledRejection 0건 + 후속 저장 정상 진행', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    try {
      const storeMap = new Map<string, string>();
      let failFirst = true;
      const flakyStorage: AsyncKeyValueStore = {
        getItem: async (k) => storeMap.get(k) ?? null,
        setItem: async (k, v) => {
          if (failFirst) {
            failFirst = false;
            throw new Error('disk_full_simulated');
          }
          storeMap.set(k, v);
        },
        removeItem: async (k) => {
          storeMap.delete(k);
        },
      };

      const s1 = createInitialPhase1RaisingState();
      await expect(saveRaisingStateAsync(flakyStorage, s1)).rejects.toThrow('disk_full_simulated');

      // 마이크로태스크 + 매크로태스크 플러시 후 unhandledRejection 0건 확인
      await new Promise((resolve) => setTimeout(resolve, 15));
      expect(unhandled).toEqual([]);

      // 실패 이후 동일 키 후속 저장이 정상 직렬화되어 성공한다
      const s2 = reducePhase1Raising(s1, {
        type: 'serveRefreshment',
        refreshmentId: 'yuja_tea',
        nowMs: kstMs(2026, 12, 29, 14),
      }).state;
      await expect(saveRaisingStateAsync(flakyStorage, s2)).resolves.toBeUndefined();
      expect(await loadRaisingStateAsync(flakyStorage)).toEqual(s2);
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('[L-R2-1] isValidEpochMs는 1ms 미만 소수·0·음수·NaN·Infinity를 모두 차단한다', () => {
    expect(isValidEpochMs(0)).toBe(false);
    expect(isValidEpochMs(0.5)).toBe(false);
    expect(isValidEpochMs(0.9999)).toBe(false);
    expect(isValidEpochMs(-100)).toBe(false);
    expect(isValidEpochMs(Number.NaN)).toBe(false);
    expect(isValidEpochMs(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isValidEpochMs(Number.NEGATIVE_INFINITY)).toBe(false);
    expect(isValidEpochMs(1)).toBe(true);
    expect(isValidEpochMs(kstMs(2026, 12, 29, 14))).toBe(true);
  });
});

describe('2. Phase 1 UI 정적 불변식(QA-3 · 0-누끼/0-폼 · 감탄부호/코칭 0건 · Gate 0 에셋 · 진입 경로)', () => {
  it('src/screens/phase1 전 파일과 phase1.* 한/영 i18n 문구에 QA-3 금지어 · 감탄부호 · 코칭 어조가 0건이다', () => {
    const files = readdirSync(PHASE1_UI_DIR).filter((f) => /\.(ts|tsx)$/.test(f));
    expect(files.length).toBeGreaterThanOrEqual(6);

    for (const file of files) {
      const src = readFileSync(path.join(PHASE1_UI_DIR, file), 'utf8');
      expect(src, `${file}: QA-3 금지어 금지`).not.toMatch(QA3_FORBIDDEN_RE);
      expect(src, `${file}: 0-누끼 불변(PlushMongmangi/MungsilFriendPlush 금지)`).not.toMatch(
        /PlushMongmangi|MungsilFriendPlush/,
      );
    }

    for (const loc of ['ko', 'en'] as const) {
      const table = messages(loc) as Record<string, string>;
      const phase1Keys = Object.keys(table).filter((k) => k.startsWith('phase1.'));
      expect(phase1Keys.length).toBeGreaterThanOrEqual(45);
      for (const k of phase1Keys) {
        const val = table[k]!;
        expect(val, `${loc}.${k}: QA-3 금지어 금지`).not.toMatch(QA3_FORBIDDEN_RE);
        expect(val, `${loc}.${k}: 감탄부호 금지`).not.toMatch(EXCLAMATION_RE);
        expect(val, `${loc}.${k}: 코칭 어조 금지`).not.toMatch(COACHING_RE);
      }
    }
  });

  it('Gate 0 확정 통일 수채·과슈 원화 3종이 assets/phase1/에 존재하고 App.tsx · GameApp.tsx 진입점이 연결되어 있다', () => {
    for (const asset of ['maru-friends-visit.jpg', 'maru-bojagi-outing.jpg', 'mungsil-5char-master.jpg']) {
      const full = path.join(PHASE1_ASSETS_DIR, asset);
      expect(existsSync(full), asset).toBe(true);
      expect(statSync(full).size, asset).toBeGreaterThan(100_000);
    }

    const appSrc = readFileSync(path.join(APP_DIR, 'App.tsx'), 'utf8');
    expect(appSrc).toContain("screen === 'phase1'");
    expect(appSrc).toContain('Phase1RaisingShell');

    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('open-phase1-maru-btn');
    expect(gameAppSrc).toContain('Phase1RaisingShell');
  });
});

describe('3. Phase1RaisingShell 5화면 실엔진 직결 렌더 & Safe Area · 상태 전이 검증', () => {
  function createDay7Store(nowMs: number) {
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const dayMs = 86_400_000;
    const origin = nowMs - 6 * dayMs;
    for (let d = 0; d < 7; d++) {
      store.dispatch({ type: 'serveRefreshment', refreshmentId: 'gotgam', nowMs: origin + d * dayMs });
      store.dispatch({ type: 'gentleCare', careId: 'brush_fur', nowMs: origin + d * dayMs + 60_000 });
    }
    store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: origin });
    return store;
  }

  it('마루 홈 · 다과/돌보기 시트 · 보자기 외출 · 귀환 엽서 · 4분기 성장 도감 5뷰가 실제 usePhase1Raising 데이터로 렌더된다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 29, 14, 30);
    const store = createDay7Store(nowMs);

    // 1) 낮 마루 홈: 상단 top>=58 · 하단 bottom>=38 · 청자 나그네 몽망 · 1열 도크 3종
    const maruHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, { store, initialView: 'maru', initialNowMs: nowMs }),
    );
    expect(maruHtml).toContain('data-testid="phase1-maru-home"');
    expect(maruHtml).toContain('data-testid="phase1-top-hud" data-top="58"');
    expect(maruHtml).toContain('data-testid="phase1-maru-bottom" data-bottom="38"');
    expect(maruHtml).toContain('청자 나그네 몽망');
    expect(maruHtml).toContain('다과 나누기');
    expect(maruHtml).toContain('보자기 싸기');
    expect(maruHtml).toContain('돌보기');
    expect(maruHtml).not.toMatch(QA3_FORBIDDEN_RE);
    expect(maruHtml).not.toMatch(EXCLAMATION_RE);

    // 2) 다과 나누기 & 돌보기 오버레이 시트: 4종 다과 + 2종 돌보기
    const sheetHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, { store, initialView: 'sheet', initialNowMs: nowMs }),
    );
    expect(sheetHtml).toContain('data-testid="phase1-refreshment-care-sheet"');
    expect(sheetHtml).toContain('유자차');
    expect(sheetHtml).toContain('개성 약과');
    expect(sheetHtml).toContain('말린 곶감');
    expect(sheetHtml).toContain('꿀 시루떡');
    expect(sheetHtml).toContain('빗질하기');
    expect(sheetHtml).toContain('쓰다듬기');

    // 3) 보자기 외출 준비: 뽀귄 길 안내 + 3대 명소 + 주홍 출발 낙관
    const outingHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, { store, initialView: 'outing', initialNowMs: nowMs }),
    );
    expect(outingHtml).toContain('data-testid="phase1-bojagi-outing-view"');
    expect(outingHtml).toContain('보자기 외출 준비 · 뽀귄이 길 안내');
    expect(outingHtml).toContain('경주 첨성대');
    expect(outingHtml).toContain('안동 하회');
    expect(outingHtml).toContain('제주 동백');
    expect(outingHtml).toContain('출발');

    // 4) 실제 외출 출발 -> 3시간 뒤 귀환 수령 -> 귀환 엽서 뷰 렌더
    const departMs = nowMs - OUTING_DURATION_MS;
    store.dispatch({
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: departMs,
    });
    const claimTr = store.dispatch({ type: 'claimOuting', nowMs });
    expect(claimTr.effect.type === 'outingClaimed' && claimTr.effect.result.ok).toBe(true);

    const postcardHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'postcard',
        initialDestination: 'gyeongju',
        initialNowMs: nowMs,
      }),
    );
    expect(postcardHtml).toContain('data-testid="phase1-outing-postcard-view"');
    expect(postcardHtml).toContain('폭솜과 함께한 경주 첨성대');
    expect(postcardHtml).toContain('경주 별빛 먹벼루 문진');
    expect(postcardHtml).toContain('간직');

    // 5) 4분기 장식 성장 도감: 체형 변화 0% 문구 + 4분기 + 뭉실단 4친구
    const growthHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, { store, initialView: 'growth', initialNowMs: nowMs }),
    );
    expect(growthHtml).toContain('data-testid="phase1-growth-view"');
    expect(growthHtml).toContain('장식과 보자기 매듭만 자라요');
    expect(growthHtml).toContain('호박 찻집지기');
    expect(growthHtml).toContain('청자 나그네');
    expect(growthHtml).toContain('주홍 매화시인');
    expect(growthHtml).toContain('먹남 별지기');
    expect(growthHtml).toContain('폭솜');
    expect(growthHtml).toContain('졸구');
    expect(growthHtml).toContain('뽀귄');
    expect(growthHtml).toContain('도톨령');
  });

  it('K3/애도 quiet 모드에서는 방문객 대사·외출 표식을 조용히 감추고 중립 한지 문구만 노출한다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 29, 14, 30);
    const store = createDay7Store(nowMs);
    const quietHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'maru',
        initialNowMs: nowMs,
        quiet: true,
      }),
    );
    expect(quietHtml).toContain('고요한 마루');
    expect(quietHtml).toContain('마루 볕이 조용히 머물러요.');
    expect(quietHtml).not.toContain('폭솜 방문');
  });
});
