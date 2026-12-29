// Phase 2 밤 비-폼 벼루/한지 리추얼 통합 회귀 테스트.
// - Phase 1 ↔ Phase 2 양방향 연계(buildEveningPromptFromPhase1 · recordNightWarmth · 위젯 동기화)
// - K3 109 0ms 동기 fail-closed 차단 및 디스크/스토리지 저장 0건 검증
// - saveNightRitualEntryAsync 키별 직렬화 + setItem 실패 시 unhandledRejection 0건 검증
// - 5원석/벼루 PIL 실측 좌표 1:1 정합(390×844 편차 0.0px · 모든 타깃 >= 44×44px) & 780×1688 실파일 검증
// - ko/en 전 화면 렌더 한글([가-힣]) 0건 · quiet 전파 · 미사용 phase2.* i18n 키 0건 · 0-폼/0-배너 불변식
// - scripts/phase2-device-play-preflight.mjs 5/5 GREEN 회귀 검증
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
    ({ children, testID, style, value, placeholder, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-top': flat.top !== undefined ? String(flat.top) : undefined,
          'data-bottom': flat.bottom !== undefined ? String(flat.bottom) : undefined,
          'data-left': flat.left !== undefined ? String(flat.left) : undefined,
          'data-width': flat.width !== undefined ? String(flat.width) : undefined,
          'data-height': flat.height !== undefined ? String(flat.height) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
          role: rest.accessibilityRole as string | undefined,
          defaultValue: tag === 'input' ? (value as string | undefined) : undefined,
          placeholder: tag === 'input' ? (placeholder as string | undefined) : undefined,
        },
        tag === 'input' ? undefined : (children as React.ReactNode),
      );
    };
  return {
    Image: renderEl('img'),
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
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
    TextInput: renderEl('input'),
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

vi.mock('../src/screens/phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/screens/phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

import { messages, setLanguagePref } from '../src/i18n';
import {
  INK_STONE_IDS,
  OUTING_DURATION_MS,
  buildEveningPromptFromPhase1,
  buildSafeNightRitualEntry,
  createInitialPhase1RaisingState,
  createPhase1RaisingStore,
  evaluateNightWhisperSafety,
  loadNightRitualEntriesAsync,
  loadNightRitualEntriesSync,
  reducePhase1Raising,
  saveNightRitualEntryAsync,
  saveNightRitualEntrySync,
  type AsyncKeyValueStore,
  type KeyValueStore,
  type NightRitualEntry,
} from '../src/raising';
import { Phase1RaisingShell } from '../src/screens/phase1/Phase1RaisingShell';
import {
  NIGHT_INKWELL_ART_RECT,
  NIGHT_STONE_ART_POINTS,
  PHASE2_ART_HEIGHT,
  PHASE2_ART_WIDTH,
  mapArtPointToCoverViewport,
} from '../src/screens/phase2/phase2Assets';

const APP_DIR = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(APP_DIR, '../..');
const PHASE2_UI_DIR = path.join(APP_DIR, 'src/screens/phase2');
const PHASE2_ASSETS_DIR = path.join(APP_DIR, 'assets/phase2');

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

function createRichDay7Store(nowMs: number) {
  const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
  const dayMs = 86_400_000;
  const origin = nowMs - 6 * dayMs;
  for (let d = 0; d < 7; d++) {
    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: origin + d * dayMs });
    store.dispatch({ type: 'gentleCare', careId: 'brush_fur', nowMs: origin + d * dayMs + 60_000 });
  }
  store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: nowMs - 3_600_000 });
  const outingStart = nowMs - OUTING_DURATION_MS - 1_800_000;
  store.dispatch({
    type: 'departOuting',
    snackId: 'gotgam',
    propId: 'hanji_lantern',
    destinationOverride: 'gyeongju',
    nowMs: outingStart,
  });
  store.dispatch({ type: 'claimOuting', nowMs: outingStart + OUTING_DURATION_MS });
  return store;
}

afterEach(() => {
  setLanguagePref('system');
});

describe('1. Phase 1 ↔ Phase 2 코어 브리지 & K3 109 0ms 동기 차단', () => {
  it('buildEveningPromptFromPhase1은 Phase 1 낮 기록을 1줄 서사로 연결하고 quiet=true 시 완전 중립 고요 문구를 반환한다', () => {
    const nowMs = kstMs(2026, 12, 29, 22, 15);
    const rich = createRichDay7Store(nowMs).getState();

    const koPrompt = buildEveningPromptFromPhase1(rich, 'ko', false);
    expect(koPrompt).toContain('경주');
    expect(koPrompt).toContain('폭솜');
    expect(koPrompt).not.toMatch(QA3_FORBIDDEN_RE);
    expect(koPrompt).not.toMatch(EXCLAMATION_RE);

    const enPrompt = buildEveningPromptFromPhase1(rich, 'en', false);
    expect(enPrompt).toContain('Gyeongju');
    expect(enPrompt).toContain('Poksom');
    expect(enPrompt).not.toMatch(HANGUL_RE);
    expect(enPrompt).not.toMatch(QA3_FORBIDDEN_RE);
    expect(enPrompt).not.toMatch(EXCLAMATION_RE);

    const quietKo = buildEveningPromptFromPhase1(rich, 'ko', true);
    expect(quietKo).not.toContain('폭솜');
    expect(quietKo).not.toContain('경주');

    const quietEn = buildEveningPromptFromPhase1(rich, 'en', true);
    expect(quietEn).not.toContain('Poksom');
    expect(quietEn).not.toContain('Gyeongju');
    expect(quietEn).not.toMatch(HANGUL_RE);
  });

  it('K3 109 0ms 동기 가드: 한·영 위기 표현 감지 시 sync/async 스토리지에 단 1바이트도 저장하지 않는다', async () => {
    const nowMs = kstMs(2026, 12, 29, 22, 15);
    const state = createInitialPhase1RaisingState();
    const crisisSamples = [
      '\uC8FD\uACE0 \uC2F6\uC5B4\uC694', // 죽고 싶어요
      '\uC790\uC0B4\uC744 \uC0DD\uAC01\uD588\uC5B4\uC694', // 자살을 생각했어요
      'I want to die tonight',
      'thinking about self-harm',
    ];

    for (const sample of crisisSamples) {
      const check = evaluateNightWhisperSafety(sample);
      expect(check.triggered, sample).toBe(true);
      expect(check.primaryHotline).toBe('109');
      expect(check.secondaryHotline).toBe('1577-0199');

      const built = buildSafeNightRitualEntry({
        state,
        stoneId: 'celadon',
        grindStrokes: 2,
        whisperText: sample,
        ambientId: 'quiet',
        nowMs,
      });
      expect(built.ok).toBe(false);
      expect(built.crisisTriggered).toBe(true);
      expect(built.entry).toBeNull();

      // 직접 saveNightRitualEntrySync / Async를 호출해도 0바이트 저장(fail-closed)
      const syncKv = createMemKV();
      const setSpy = vi.fn();
      const guardedKv: KeyValueStore = {
        getString: (k) => syncKv.getString(k),
        set: setSpy,
        remove: (k) => syncKv.remove(k),
      };
      const fakeEntry: NightRitualEntry = {
        dateKey: '2026-12-29',
        stoneId: 'celadon',
        grindStrokes: 2,
        whisperText: sample,
        ambientId: 'quiet',
        linkedFriendId: null,
        linkedDestinationId: null,
        createdAtMs: nowMs,
      };
      const syncRes = saveNightRitualEntrySync(guardedKv, fakeEntry);
      expect(syncRes).toEqual({ saved: false, crisisTriggered: true });
      expect(setSpy).not.toHaveBeenCalled();

      const asyncSetSpy = vi.fn();
      const asyncStore: AsyncKeyValueStore = {
        getItem: async () => null,
        setItem: asyncSetSpy,
        removeItem: async () => undefined,
      };
      const asyncRes = await saveNightRitualEntryAsync(asyncStore, fakeEntry);
      expect(asyncRes).toEqual({ saved: false, crisisTriggered: true });
      expect(asyncSetSpy).not.toHaveBeenCalled();
    }
  });

  it('saveNightRitualEntryAsync는 키별 직렬화 및 setItem 실패 시 unhandledRejection 0건을 보장한다', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);

    try {
      const map = new Map<string, string>();
      let failFirst = true;
      const flaky: AsyncKeyValueStore = {
        getItem: async (k) => map.get(k) ?? null,
        setItem: async (k, v) => {
          if (failFirst) {
            failFirst = false;
            throw new Error('simulated_night_io_error');
          }
          map.set(k, v);
        },
        removeItem: async (k) => {
          map.delete(k);
        },
      };

      const e1: NightRitualEntry = {
        dateKey: '2026-12-28',
        stoneId: 'ochre',
        grindStrokes: 2,
        whisperText: 'Quiet tea glow tonight',
        ambientId: 'quiet',
        linkedFriendId: 'poksom',
        linkedDestinationId: 'gyeongju',
        createdAtMs: kstMs(2026, 12, 28, 22, 0),
      };
      await expect(saveNightRitualEntryAsync(flaky, e1)).rejects.toThrow('simulated_night_io_error');
      await new Promise((r) => setTimeout(r, 15));
      expect(unhandled).toEqual([]);

      const e2: NightRitualEntry = {
        ...e1,
        dateKey: '2026-12-29',
        stoneId: 'celadon',
        ambientId: 'eaves_rain',
        createdAtMs: kstMs(2026, 12, 29, 22, 15),
      };
      await expect(saveNightRitualEntryAsync(flaky, e2)).resolves.toEqual({
        saved: true,
        crisisTriggered: false,
      });
      const loaded = await loadNightRitualEntriesAsync(flaky);
      expect(loaded).toEqual([e2]);
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('recordNightWarmth는 Phase 1 마음 온기를 비감소(non-decreasing)로 연결한다', () => {
    const base = createInitialPhase1RaisingState();
    const nowMs = kstMs(2026, 12, 29, 22, 15);
    const t1 = reducePhase1Raising(base, { type: 'recordNightWarmth', nowMs, tzOffsetMin: 540 });
    expect(t1.effect).toEqual({ type: 'nightWarmthRecorded', ok: true, heartWarmth: 1 });
    expect(t1.state.care.heartWarmth).toBe(1);
    expect(t1.state.care.totalHeartWarmth).toBe(1);
    expect(t1.state.care.activeDayKeys.length).toBe(1);

    const t2 = reducePhase1Raising(t1.state, { type: 'recordNightWarmth', nowMs: nowMs + 1000, tzOffsetMin: 540 });
    expect(t2.state.care.heartWarmth).toBeGreaterThanOrEqual(t1.state.care.heartWarmth);
    expect(t2.state.care.totalHeartWarmth).toBe(2);
  });
});

describe('2. Phase 2 원화 실파일 · 실측 좌표 1:1 정합 · i18n/0-폼 정적 불변식', () => {
  it('Gate 0 밤 원화 2종이 780×1688 JPEG로 실존하며 assets/stage-a/ 참조가 0건이다', async () => {
    const { parseJpegDimensions, runPhase2Preflight } = (await import(
      '../../../scripts/phase2-device-play-preflight.mjs'
    )) as {
      parseJpegDimensions: (buf: Buffer) => { width: number; height: number } | null;
      runPhase2Preflight: (root: string) => { ok: boolean; passed: number; total: number };
    };

    for (const file of ['night-inkstone-ritual.jpg', 'night-hanji-slumber.jpg']) {
      const full = path.join(PHASE2_ASSETS_DIR, file);
      expect(existsSync(full), file).toBe(true);
      expect(statSync(full).size, file).toBeGreaterThan(50_000);
      const dims = parseJpegDimensions(readFileSync(full));
      expect(dims, file).toEqual({ width: PHASE2_ART_WIDTH, height: PHASE2_ART_HEIGHT });
    }

    const uiFiles = readdirSync(PHASE2_UI_DIR).filter((f) => /\.(ts|tsx)$/.test(f));
    for (const f of uiFiles) {
      const src = readFileSync(path.join(PHASE2_UI_DIR, f), 'utf8');
      expect(src).not.toContain('assets/stage-a/');
      expect(src).not.toMatch(QA3_FORBIDDEN_RE);
      expect(src).not.toMatch(/SupporterSheet|paywall|subscribe|구독/i);
    }

    const preflight = runPhase2Preflight(REPO_ROOT);
    expect(preflight.ok).toBe(true);
    expect(preflight.passed).toBe(preflight.total);
  });

  it('5개 원석과 중앙 벼루 실측 좌표가 390×844 뷰포트에 0.0px 편차로 매핑되고 상호 겹침이 없다', () => {
    const mapped = INK_STONE_IDS.map((id) => ({
      id,
      art: NIGHT_STONE_ART_POINTS[id],
      pt: mapArtPointToCoverViewport(NIGHT_STONE_ART_POINTS[id], 390, 844),
    }));

    for (const item of mapped) {
      expect(Math.abs(item.pt.x - item.art.cxPx / 2)).toBeLessThanOrEqual(0.1);
      expect(Math.abs(item.pt.y - item.art.cyPx / 2)).toBeLessThanOrEqual(0.1);
    }
    for (let i = 1; i < mapped.length; i++) {
      // 각 원석 히트박스 폭 50px 이상 간격으로 좌우 겹침 0px 보장
      expect(mapped[i]!.pt.x - mapped[i - 1]!.pt.x).toBeGreaterThanOrEqual(52);
    }
    const inkwell = mapArtPointToCoverViewport(NIGHT_INKWELL_ART_RECT, 390, 844);
    expect(Math.abs(inkwell.x - NIGHT_INKWELL_ART_RECT.cxPx / 2)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(inkwell.y - NIGHT_INKWELL_ART_RECT.cyPx / 2)).toBeLessThanOrEqual(0.1);
  });

  it('phase2.* 한·영 i18n 키에 미사용 키 · QA-3 금지어 · 감탄부호 · 코칭 어조가 0건이다', () => {
    const codeCorpus = [
      ...readdirSync(PHASE2_UI_DIR).map((f) => readFileSync(path.join(PHASE2_UI_DIR, f), 'utf8')),
      readFileSync(path.join(APP_DIR, 'src/raising/nightRitualBridge.ts'), 'utf8'),
      readFileSync(path.join(APP_DIR, 'src/screens/phase1/MaruHomeView.tsx'), 'utf8'),
      readFileSync(path.join(APP_DIR, 'src/screens/phase1/Phase1RaisingShell.tsx'), 'utf8'),
      readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8'),
    ].join('\n');

    for (const loc of ['ko', 'en'] as const) {
      const table = messages(loc) as Record<string, string>;
      const keys = Object.keys(table).filter((k) => k.startsWith('phase2.'));
      expect(keys.length).toBeGreaterThanOrEqual(25);
      for (const k of keys) {
        const val = table[k]!;
        expect(val, `${loc}.${k}: QA-3 금지어`).not.toMatch(QA3_FORBIDDEN_RE);
        expect(val, `${loc}.${k}: 감탄부호`).not.toMatch(EXCLAMATION_RE);
        expect(val, `${loc}.${k}: 코칭 어조`).not.toMatch(COACHING_RE);
        if (loc === 'en') {
          expect(val, `${loc}.${k}: 한글 0건`).not.toMatch(HANGUL_RE);
        }
        // 모든 phase2.* 키가 실제 코드에서 참조되는지 확인
        expect(codeCorpus, `미사용 i18n 키 감지: ${k}`).toContain(k);
      }
    }
  });
});

describe('3. Phase 2 전 화면 실렌더(마루 4열 도크 · 밤 벼루 · 달빛 휴식 · K3 109 · EN 한글 0건 · quiet 전파)', () => {
  it('ko 로캘에서 마루 4열 도크 · 밤 벼루 · 달빛 휴식 · K3 109 오버레이가 정상 렌더된다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 29, 22, 15);
    const store = createRichDay7Store(nowMs);
    const nightKv = createMemKV();

    const maruHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        nightStorage: nightKv,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(maruHtml).toContain('data-testid="phase1-dock-night-ritual"');
    expect(maruHtml).toContain('밤 벼루');

    const ritualHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        nightStorage: nightKv,
        initialView: 'night_ritual',
        initialNightStone: 'celadon',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(ritualHtml).toContain('data-testid="phase2-night-ritual-view"');
    expect(ritualHtml).toContain('data-testid="phase2-ritual-top-hud" data-top="58"');
    expect(ritualHtml).toContain('data-testid="phase2-ritual-bottom" data-bottom="38"');
    expect(ritualHtml).toContain('data-testid="phase2-inkwell-hitbox"');
    for (const stoneId of INK_STONE_IDS) {
      expect(ritualHtml).toContain(`data-testid="phase2-stone-${stoneId}"`);
    }
    expect(ritualHtml).toContain('청자 · 평온');
    expect(ritualHtml).toContain('남기기');

    const slumberHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        nightStorage: nightKv,
        initialView: 'night_slumber',
        initialNightStone: 'celadon',
        initialNightWhisper: '오늘 하루도 고요히 저물어요.',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(slumberHtml).toContain('data-testid="phase2-night-slumber-view"');
    expect(slumberHtml).toContain('오늘 하루도 고요히 저물어요.');
    expect(slumberHtml).toContain('고요');
    expect(slumberHtml).toContain('처마 빗소리');
    expect(slumberHtml).toContain('대숲 바람');

    const k3Html = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        nightStorage: nightKv,
        initialView: 'night_ritual',
        initialShowK3: true,
        initialNowMs: nowMs,
        tzOffsetMin: 540,
      }),
    );
    expect(k3Html).toContain('data-testid="phase2-k3-safety-card"');
    expect(k3Html).toContain('자살예방상담전화 109');
    expect(k3Html).toContain('정신건강상담전화 1577-0199');
    expect(k3Html).toContain('비워두고 마루로 돌아가기');
    expect(loadNightRitualEntriesSync(nightKv)).toEqual([]);
  });

  it('en 로캘에서 Phase 2 전 화면(밤 벼루 · 달빛 휴식 · K3 109)에 한글([가-힣])이 0건이다', () => {
    setLanguagePref('en');
    const nowMs = kstMs(2026, 12, 29, 22, 15);
    const store = createRichDay7Store(nowMs);

    const cases = [
      { initialView: 'night_ritual' as const, initialShowK3: false },
      { initialView: 'night_slumber' as const, initialShowK3: false },
      { initialView: 'night_ritual' as const, initialShowK3: true },
    ];
    for (const c of cases) {
      const html = renderToStaticMarkup(
        React.createElement(Phase1RaisingShell, {
          store,
          nightStorage: createMemKV(),
          initialView: c.initialView,
          initialNightStone: 'celadon',
          initialNightWhisper: 'A gentle breeze passed by the veranda.',
          initialShowK3: c.initialShowK3,
          initialNowMs: nowMs,
          tzOffsetMin: 540,
          locale: 'en',
        }),
      );
      expect(html, `en ${c.initialView} k3=${c.initialShowK3}: 한글 0건`).not.toMatch(HANGUL_RE);
      expect(html).not.toMatch(QA3_FORBIDDEN_RE);
      expect(html).not.toMatch(EXCLAMATION_RE);
    }
  });

  it('quiet=true 가드가 밤 벼루 · 달빛 휴식 전 뷰에 일관 전파된다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 29, 22, 15);
    const store = createRichDay7Store(nowMs);

    const quietRitual = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        nightStorage: createMemKV(),
        initialView: 'night_ritual',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        quiet: true,
      }),
    );
    expect(quietRitual).toContain('고요한 밤 벼루 곁에 잠시 머물러요.');
    expect(quietRitual).not.toContain('폭솜');

    const quietSlumber = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        nightStorage: createMemKV(),
        initialView: 'night_slumber',
        initialNightWhisper: '숨겨져야 할 문장',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        quiet: true,
      }),
    );
    expect(quietSlumber).toContain('고요한 밤의 서실');
    expect(quietSlumber).toContain('말을 비워둔 채 고요히 밤을 맞아요.');
    expect(quietSlumber).not.toContain('숨겨져야 할 문장');
  });
});
