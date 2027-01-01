// Phase 1 뭉실단 통일 수채·과슈 UI & Red-Team Round 2(1C/3H/3M/2L) + 비차단 보강(M-R2-1 · L-R2-1) 통합 검증 테스트.
// - saveRaisingStateAsync setItem 실패 시 호출자 reject 전파 + unhandledRejection 0건 검증
// - isValidEpochMs(ms >= 1) 정밀 경계 검증
// - [C-1]/[H-3]/[L-2] phase1Assets.ts stage-a 참조 0건 + Gate 0 정본 엽서 3종·프리즈 실파일 존재 검증
// - [H-2] 외출 중(traveling) 엽서 스포일러 차단 · 미방문 명소 엽서 차단 · lastReceipt 초기화 검증
// - [M-2] en 로캘 5화면 전수 렌더 시 한글([가-힣]) 0건 검증
// - [M-3] quiet(K3/애도) 가드 BojagiOutingView · GrowthBranchesView 일관 전파 검증
// - [M-1]/[L-1] tzOffsetMin/locale 위젯 동기화 배선 · GameApp 터치 타깃 >= 44px · 미사용 i18n 키 제거 검증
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
  class MockAnimatedValue {
    private val: number;
    constructor(v: number) {
      this.val = v;
    }
    setValue(v: number) {
      this.val = v;
    }
    interpolate() {
      return this.val;
    }
  }
  const noopAnim = () => ({ start: () => undefined, stop: () => undefined });
  return {
    AccessibilityInfo: {
      isReduceMotionEnabled: vi.fn().mockResolvedValue(false),
      addEventListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    Animated: {
      Value: MockAnimatedValue,
      View: renderEl('div'),
      timing: noopAnim,
      spring: noopAnim,
      delay: noopAnim,
      sequence: noopAnim,
      loop: noopAnim,
    },
    Easing: {
      sin: (t: number) => t,
      cubic: (t: number) => t,
      inOut: (fn: (t: number) => number) => fn,
      out: (fn: (t: number) => number) => fn,
    },
    Image: renderEl('img'),
    Platform: { OS: 'ios', select: (m: Record<string, unknown>) => m.ios ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: renderEl('div'),
    StyleSheet: {
      create: <T,>(s: T) => s,
      flatten,
      hairlineWidth: 1,
      absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
      absoluteFillObject: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    },
    Text: renderEl('span'),
    View: renderEl('div'),
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

vi.mock('../src/feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../src/render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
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
  createInitialOutingArchive,
  createInitialPhase1RaisingState,
  createPhase1RaisingStore,
  isValidEpochMs,
  loadRaisingStateAsync,
  reducePhase1Raising,
  saveRaisingStateAsync,
  type AsyncKeyValueStore,
  type KeyValueStore,
  type OutingDestinationId,
} from '../src/raising';
import {
  canViewSelectedDestinationPostcard,
  resolveOutingSealAction,
} from '../src/screens/phase1/BojagiOutingView';
import {
  Phase1RaisingShell,
  keepPostcardTransition,
  openArchivePostcardTransition,
} from '../src/screens/phase1/Phase1RaisingShell';

const APP_DIR = path.resolve(__dirname, '..');
const PHASE1_UI_DIR = path.join(APP_DIR, 'src/screens/phase1');
const PHASE1_ASSETS_DIR = path.join(APP_DIR, 'assets/phase1');

const QA3_FORBIDDEN_RE = /배부름|배불|허기|배고|굶|full|hungr|starv|그만|충분|다 먹|많이 먹/i;
const EXCLAMATION_RE = /[!！]/;
const COACHING_RE = /해\s*보세요|보세요/;
const HANGUL_RE = /[가-힣]/;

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

      await new Promise((resolve) => setTimeout(resolve, 15));
      expect(unhandled).toEqual([]);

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

describe('2. Phase 1 UI 정적 불변식([C-1] · [H-3] · [M-1] · [M-3] · [L-1] · [L-2])', () => {
  it('src/screens/phase1 전 파일과 phase1.* 한/영 i18n 문구에 QA-3 금지어 · 감탄부호 · 코칭 어조가 0건이다', () => {
    const files = readdirSync(PHASE1_UI_DIR).filter((f) => /\.(ts|tsx)$/.test(f));
    expect(files.length).toBeGreaterThanOrEqual(7);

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
      // [L-1] 미사용 키 2건 제거 검증
      expect(table['phase1.sheet.recentMark']).toBeUndefined();
      expect(table['phase1.outing.packSummary']).toBeUndefined();
      for (const k of phase1Keys) {
        const val = table[k]!;
        expect(val, `${loc}.${k}: QA-3 금지어 금지`).not.toMatch(QA3_FORBIDDEN_RE);
        expect(val, `${loc}.${k}: 감탄부호 금지`).not.toMatch(EXCLAMATION_RE);
        expect(val, `${loc}.${k}: 코칭 어조 금지`).not.toMatch(COACHING_RE);
      }
    }
  });

  it('[C-1]/[H-3]/[L-2] phase1Assets.ts는 assets/stage-a/ 참조 0건이며 Gate 0 정본 에셋 6종이 실존한다', () => {
    const assetsSrc = readFileSync(path.join(PHASE1_UI_DIR, 'phase1Assets.ts'), 'utf8');
    expect(assetsSrc).not.toContain('assets/stage-a/');
    expect(assetsSrc).not.toContain('getPostcardArtSource');
    expect(assetsSrc).toContain('postcard-gyeongju.jpg');
    expect(assetsSrc).toContain('postcard-andong.jpg');
    expect(assetsSrc).toContain('postcard-jeju.jpg');
    expect(assetsSrc).toContain('mungsil-5char-frieze.jpg');
    expect(assetsSrc).not.toContain('mungsil-5char-master.jpg');

    const requiredAssets = [
      'maru-friends-visit.jpg',
      'maru-bojagi-outing.jpg',
      'mungsil-5char-frieze.jpg',
      'postcard-gyeongju.jpg',
      'postcard-andong.jpg',
      'postcard-jeju.jpg',
    ];
    for (const asset of requiredAssets) {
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
    expect(gameAppSrc).toContain('tzOffsetMin={tzOffsetNow()}');
    expect(gameAppSrc).toContain('locale={locale}');
    // [M-3] GameApp 진입 버튼 터치 타깃 >= 44px
    expect(gameAppSrc).toMatch(/stageAEntryBtn:\s*\{[^}]*minHeight:\s*44/s);
  });
});

describe('3. Phase1RaisingShell 5화면 실엔진 직결 렌더 & Round 2 회귀 검증([H-2] · [M-2] · [M-3])', () => {
  it('마루 홈 · 다과/돌보기 시트 · 보자기 외출 · 귀환 엽서 · 4분기 성장 도감 5뷰가 실제 usePhase1Raising 데이터로 렌더된다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 29, 14, 30);
    const store = createDay7Store(nowMs);

    const maruHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(maruHtml).toContain('data-testid="phase1-maru-home"');
    expect(maruHtml).toContain('data-testid="phase1-top-hud" data-top="58"');
    expect(maruHtml).toContain('data-testid="phase1-maru-bottom" data-bottom="38"');
    expect(maruHtml).toContain('data-testid="v3-maru-seosil-btn"');
    expect(maruHtml).toContain('돌보기');
    expect(maruHtml).toContain('보자기');
    expect(maruHtml).toContain('밤 벼루');

    const sheetHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'sheet',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(sheetHtml).toContain('data-testid="phase1-refreshment-care-sheet"');
    expect(sheetHtml).toContain('유자차');
    expect(sheetHtml).toContain('개성 약과');
    expect(sheetHtml).toContain('말린 곶감');
    expect(sheetHtml).toContain('꿀 시루떡');
    expect(sheetHtml).toContain('빗질하기');
    expect(sheetHtml).toContain('쓰다듬기');

    const outingHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'outing',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(outingHtml).toContain('data-testid="phase1-bojagi-outing-view"');
    expect(outingHtml).toContain('보자기 외출 준비 · 뽀귄이 길 안내');
    expect(outingHtml).toContain('경주 첨성대');
    expect(outingHtml).toContain('안동 하회');
    expect(outingHtml).toContain('제주 동백');
    expect(outingHtml).toContain('출발');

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
        tzOffsetMin: 540,
      }),
    );
    expect(postcardHtml).toContain('data-testid="phase1-outing-postcard-view"');
    expect(postcardHtml).toContain('폭솜과 함께한 경주 첨성대');
    expect(postcardHtml).toContain('경주 별빛 먹벼루 문진');
    expect(postcardHtml).toContain('간직');

    const growthHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'growth',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(growthHtml).toContain('data-testid="phase1-growth-view"');
    expect(growthHtml).toContain('곁을 지키는 네 명의 벗');
    expect(growthHtml).toContain('호박 찻집지기');
    expect(growthHtml).toContain('청자 나그네');
    expect(growthHtml).toContain('주홍 매화시인');
    expect(growthHtml).toContain('먹남 별지기');
    expect(growthHtml).toContain('폭솜');
    expect(growthHtml).toContain('졸구');
    expect(growthHtml).toContain('뽀귄');
    expect(growthHtml).toContain('도톨령');
  });

  it('[H-2] 외출 traveling 중 엽서 스포일러 차단 · 미방문 명소 엽서 버튼 미노출 · onOpenPostcard 시 lastReceipt 초기화', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 29, 14, 30);

    // 1) 순수 상태 판정: traveling 중 우측 낙관은 엽서를 열지 않고 마루 복귀만 수행
    expect(resolveOutingSealAction({ isReady: false, isTraveling: true })).toBe('back_maru');
    expect(resolveOutingSealAction({ isReady: true, isTraveling: false })).toBe('claim');
    expect(resolveOutingSealAction({ isReady: false, isTraveling: false })).toBe('depart');

    // 2) 경주만 방문한 아카이브: 경주만 열람 허용, 미방문 안동·제주는 차단, traveling 중에는 경주도 차단
    const gyeongjuOnlyArchive = {
      ...createInitialOutingArchive(),
      postcardIds: ['gyeongju_pc_1'] as const,
      visitedDestinations: ['gyeongju'] as const,
    };
    expect(
      canViewSelectedDestinationPostcard({
        outingArchive: gyeongjuOnlyArchive,
        selectedDest: 'gyeongju',
        isReady: false,
        isTraveling: false,
      }),
    ).toBe(true);
    expect(
      canViewSelectedDestinationPostcard({
        outingArchive: gyeongjuOnlyArchive,
        selectedDest: 'andong',
        isReady: false,
        isTraveling: false,
      }),
    ).toBe(false);
    expect(
      canViewSelectedDestinationPostcard({
        outingArchive: gyeongjuOnlyArchive,
        selectedDest: 'gyeongju',
        isReady: false,
        isTraveling: true,
      }),
    ).toBe(false);

    // 3) 실렌더 검증: traveling 중에는 엽서 링크가 사라지고 낙관이 '마루'로 전환된다
    const travelStore = createDay7Store(nowMs);
    travelStore.dispatch({
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: nowMs - 30 * 60_000, // 30분 경과 (아직 2.5시간 남음)
    });
    const travelingHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store: travelStore,
        initialView: 'outing',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(travelingHtml).not.toContain('data-testid="phase1-outing-view-postcard-btn"');
    expect(travelingHtml).toContain('data-testid="phase1-outing-depart-seal"');
    expect(travelingHtml).toContain('aria-label="마루"');

    // 4) 실렌더 검증: 경주만 수령 후 미방문 명소 'andong' 선택 시 엽서 보기 버튼 미노출
    const partialStore = createDay7Store(nowMs);
    partialStore.dispatch({
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: nowMs - OUTING_DURATION_MS,
    });
    partialStore.dispatch({ type: 'claimOuting', nowMs });
    const unvisitedAndongHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store: partialStore,
        initialView: 'outing',
        initialDestination: 'andong',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(unvisitedAndongHtml).not.toContain('data-testid="phase1-outing-view-postcard-btn"');

    // 5) onOpenPostcard / onKeepPostcard 전이 시 lastReceipt 명시적 null 초기화
    expect(openArchivePostcardTransition('andong')).toEqual({
      view: 'postcard',
      postcardDest: 'andong',
      lastReceipt: null,
    });
    expect(keepPostcardTransition('andong')).toEqual({
      view: 'maru',
      postcardDest: 'andong',
      lastReceipt: null,
    });
  });

  it('[M-2] setLanguagePref("en") 로캘에서 Phase 1 전 5개 화면(명소 3종 엽서 포함)에 한글([가-힣])이 0건이다', () => {
    setLanguagePref('en');
    const nowMs = kstMs(2026, 12, 29, 14, 30);
    const store = createDay7Store(nowMs);
    const views = ['maru', 'sheet', 'outing', 'growth'] as const;

    for (const view of views) {
      const html = renderToStaticMarkup(
        React.createElement(Phase1RaisingShell, {
          store,
          initialView: view,
          initialNowMs: nowMs,
          tzOffsetMin: 540,
          locale: 'en',
        }),
      );
      expect(html, `en ${view}: 한글 혼용 금지`).not.toMatch(HANGUL_RE);
      expect(html, `en ${view}: QA-3 금지어 금지`).not.toMatch(QA3_FORBIDDEN_RE);
      expect(html, `en ${view}: 감탄부호 금지`).not.toMatch(EXCLAMATION_RE);
    }

    const dests: readonly OutingDestinationId[] = ['gyeongju', 'andong', 'jeju'];
    for (const dest of dests) {
      const pcHtml = renderToStaticMarkup(
        React.createElement(Phase1RaisingShell, {
          store,
          initialView: 'postcard',
          initialDestination: dest,
          initialNowMs: nowMs,
          tzOffsetMin: 540,
          locale: 'en',
        }),
      );
      expect(pcHtml, `en postcard ${dest}: 한글 혼용 금지`).not.toMatch(HANGUL_RE);
      expect(pcHtml, `en postcard ${dest}: QA-3 금지어 금지`).not.toMatch(QA3_FORBIDDEN_RE);
      expect(pcHtml, `en postcard ${dest}: 감탄부호 금지`).not.toMatch(EXCLAMATION_RE);
    }
  });

  it('[M-3] K3/애도 quiet 모드 가드가 MaruHomeView · BojagiOutingView · GrowthBranchesView 전 하위 뷰에 일관 전파된다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 29, 14, 30);
    const store = createDay7Store(nowMs);
    store.dispatch({
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: nowMs - OUTING_DURATION_MS,
    });
    store.dispatch({ type: 'claimOuting', nowMs });

    const quietMaru = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        quiet: true,
      }),
    );
    expect(quietMaru).toContain('고요한 마루');
    expect(quietMaru).toContain('마루 볕이 조용히 머물러요.');
    expect(quietMaru).not.toContain('폭솜 방문');

    const quietOuting = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'outing',
        initialDestination: 'gyeongju',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        quiet: true,
      }),
    );
    expect(quietOuting).toContain('고요한 마루 · 보자기');
    expect(quietOuting).toContain('마루 볕이 조용히 머물러요.');
    expect(quietOuting).not.toContain('뽀귄 · 보자기 매듭을 단단히 묶어요.');
    expect(quietOuting).not.toContain('data-testid="phase1-outing-view-postcard-btn"');

    const quietGrowth = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'growth',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        quiet: true,
      }),
    );
    expect(quietGrowth).toContain('마루 볕이 조용히 머물러요.');
    expect(quietGrowth).not.toContain('data-testid="phase1-friend-greet-poksom"');
    expect(quietGrowth).not.toContain('data-testid="phase1-friend-greet-jolgu"');
    expect(quietGrowth).not.toContain('data-testid="phase1-friend-greet-ppogwin"');
    expect(quietGrowth).not.toContain('data-testid="phase1-friend-greet-dotolryeong"');
  });
});
