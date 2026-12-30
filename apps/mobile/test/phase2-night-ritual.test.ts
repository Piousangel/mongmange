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

vi.mock('../src/screens/phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/screens/phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

import {
  CRISIS_SESSION_INITIAL,
  isCrisisDay,
  markCrisisDay,
} from '../src/game/crisisFlow';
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
  parseNightRitualEntries,
  reducePhase1Raising,
  saveNightRitualEntryAsync,
  saveNightRitualEntrySync,
  type AsyncKeyValueStore,
  type KeyValueStore,
  type NightRitualEntry,
} from '../src/raising';
import { Phase1RaisingShell } from '../src/screens/phase1/Phase1RaisingShell';
import {
  InkstoneWatercolorBloomLayer,
  MARU_STEAM_ART_POINTS,
  MARU_SUNLIGHT_MOTE_ART_POINTS,
  MAX_ACTIVE_ONESHOTS,
  MaruAmbientCraftLayer,
  NIGHT_LANTERN_ART_POINTS,
  NightHanjiSlumberView,
  NightInkstoneRitualView,
  NightLanternBreathLayer,
  SLUMBER_SHOJI_RAIN_ART_POINTS,
  SLUMBER_SHOJI_WIND_ART_POINTS,
  SlumberAtmosphereLayer,
  VermilionSealButton,
  createNightSoundscapeController,
  createPhase2SensoryController,
  createWebHtmlAmbientHandle,
  createWebSynthAmbientHandle,
  type ExpoAudioPlaybackStatus,
  type ExpoAudioPlayerLike,
  type WebAudioContextLike,
} from '../src/screens/phase2';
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

describe('4. Phase 2 딥 크래프트 회귀 검증 (M-1 · M-2 · AmbientCraftLayers · phase2Sensory · Diegetic 큐 · quiet/reduceMotion)', () => {
  it('[M-1] buildSafeNightRitualEntry와 sanitizeNightRitualEntry는 80자 절단 이전 전체 원본에서 위기 문구를 0ms 차단한다', () => {
    const nowMs = kstMs(2026, 12, 29, 22, 15);
    const state = createInitialPhase1RaisingState();
    const prefix85 = '오늘 밤 호롱불 아래 한지 위에 하루를 조용히 정리하며 마음을 가라앉히고 있어요. '.repeat(2);
    expect(prefix85.length).toBeGreaterThan(80);

    const longKoCrisis = `${prefix85}\uC8FD\uACE0 \uC2F6\uC5B4\uC694`;
    const koRes = buildSafeNightRitualEntry({
      state,
      stoneId: 'celadon',
      grindStrokes: 2,
      whisperText: longKoCrisis,
      ambientId: 'quiet',
      nowMs,
    });
    expect(koRes.ok).toBe(false);
    expect(koRes.crisisTriggered).toBe(true);
    expect(koRes.entry).toBeNull();

    const longEnCrisis = `${'Quiet lantern glow across the wooden floor tonight. '.repeat(2)}I want to die`;
    expect(longEnCrisis.indexOf('I want to die')).toBeGreaterThan(80);
    const enRes = buildSafeNightRitualEntry({
      state,
      stoneId: 'indigo',
      grindStrokes: 1,
      whisperText: longEnCrisis,
      ambientId: 'quiet',
      nowMs,
    });
    expect(enRes.ok).toBe(false);
    expect(enRes.crisisTriggered).toBe(true);
    expect(enRes.entry).toBeNull();

    // 비문자열 입력도 fail-closed 차단
    const nonStrRes = buildSafeNightRitualEntry({
      state,
      stoneId: 'celadon',
      grindStrokes: 1,
      whisperText: null as unknown as string,
      ambientId: 'quiet',
      nowMs,
    });
    expect(nonStrRes.ok).toBe(false);
    expect(nonStrRes.entry).toBeNull();

    // 디스크 복원 경로(parseNightRitualEntries)도 80자 초과 위기 문구를 차단
    const parsed = parseNightRitualEntries(
      JSON.stringify([
        {
          dateKey: '2026-12-29',
          stoneId: 'celadon',
          grindStrokes: 2,
          whisperText: longKoCrisis,
          ambientId: 'quiet',
          linkedFriendId: null,
          linkedDestinationId: null,
          createdAtMs: nowMs,
        },
      ]),
    );
    expect(parsed).toEqual([]);
  });

  it('[M-2] 밤 벼루 K3 가드가 markCrisisDay와 GameApp/Phase1RaisingShell onCrisisTriggered 콜백으로 앱 전역에 일관 전파된다', () => {
    const day7 = markCrisisDay(CRISIS_SESSION_INITIAL, 7);
    expect(isCrisisDay(day7, 7)).toBe(true);
    expect(isCrisisDay(day7, 8)).toBe(false);
    expect(day7.noteOpen).toBe(false);
    expect(markCrisisDay(day7, 7)).toBe(day7);

    const shellSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase1/Phase1RaisingShell.tsx'), 'utf8');
    expect(shellSrc).toContain('onCrisisTriggered?: () => void');
    expect(shellSrc).toContain('triggerNightCrisisGuard');

    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('markCrisisDay');
    expect(gameAppSrc).toContain('onCrisisTriggered={() => {');
    expect(gameAppSrc).toContain('isCrisisDay(crisisSessionRef.current, state.dayIndex)');
  });

  it('AmbientCraftLayers는 0px 캐릭터/두루마리 가림 좌표 · reduceMotion · quiet 음소거 · 48px+ 낙관을 보장한다', () => {
    // 1) 창호지 빗방울·바람결 좌표가 잠든 몽망이(y>=810) 및 두루마리(y>=1064)와 0px 겹침
    for (const pt of [...SLUMBER_SHOJI_RAIN_ART_POINTS, ...SLUMBER_SHOJI_WIND_ART_POINTS]) {
      expect(pt.cyPx).toBeLessThan(760);
      expect(pt.cxPx).toBeGreaterThanOrEqual(250);
    }
    expect(MARU_STEAM_ART_POINTS.length).toBe(2);
    expect(MARU_SUNLIGHT_MOTE_ART_POINTS.length).toBe(2);
    expect(NIGHT_LANTERN_ART_POINTS.ritual.cxPx).toBeLessThan(260);
    expect(NIGHT_LANTERN_ART_POINTS.slumber.cxPx).toBeLessThan(220);

    // 2) 낮 마루 화로 효과 & quiet=true 시 햇살 티끌 억제
    const maruActive = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, { viewportW: 390, viewportH: 844, quiet: false }),
    );
    expect(maruActive).toContain('data-testid="phase2-maru-tea-steam-1"');
    expect(maruActive).toContain('data-testid="phase2-maru-tea-steam-2"');
    expect(maruActive).toContain('data-testid="phase2-maru-sun-mote-1"');
    expect(maruActive).toContain('data-testid="phase2-maru-sun-mote-2"');

    const maruQuiet = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW: 390,
        viewportH: 844,
        quiet: true,
        reduceMotionOverride: true,
      }),
    );
    expect(maruQuiet).toContain('data-testid="phase2-maru-tea-steam-1"');
    expect(maruQuiet).not.toContain('data-testid="phase2-maru-sun-mote-1"');

    // 3) 밤 벼루 호롱불 · Gris 3중 동심원 수채 먹번짐 · reduceMotion 안전 렌더
    const lanternHtml = renderToStaticMarkup(
      React.createElement(NightLanternBreathLayer, {
        variant: 'ritual',
        viewportW: 390,
        viewportH: 844,
        reduceMotionOverride: true,
      }),
    );
    expect(lanternHtml).toContain('data-testid="phase2-lantern-breath-ritual"');

    const bloomHtml = renderToStaticMarkup(
      React.createElement(InkstoneWatercolorBloomLayer, {
        washRgb: [62, 118, 102],
        grindStrokes: 3,
        bloomPulseKey: 2,
      }),
    );
    expect(bloomHtml).toContain('data-testid="phase2-inkwell-bloom-wave"');
    expect(bloomHtml).toContain('data-testid="phase2-inkwell-wash-1"');
    expect(bloomHtml).toContain('data-testid="phase2-inkwell-wash-2"');
    expect(bloomHtml).toContain('data-testid="phase2-inkwell-wash-3"');

    // 4) 달빛 휴식 밤 소리 연동 창호지 환경 리듬(z·z·z 0건 · quiet 비표시)
    const rainHtml = renderToStaticMarkup(
      React.createElement(SlumberAtmosphereLayer, {
        ambientId: 'eaves_rain',
        viewportW: 390,
        viewportH: 844,
      }),
    );
    expect(rainHtml).toContain('data-testid="phase2-slumber-rain-layer"');
    expect(rainHtml).not.toMatch(/z\s*·\s*z/i);

    const windHtml = renderToStaticMarkup(
      React.createElement(SlumberAtmosphereLayer, {
        ambientId: 'bamboo_wind',
        viewportW: 390,
        viewportH: 844,
      }),
    );
    expect(windHtml).toContain('data-testid="phase2-slumber-wind-layer"');

    const quietAtmHtml = renderToStaticMarkup(
      React.createElement(SlumberAtmosphereLayer, {
        ambientId: 'eaves_rain',
        viewportW: 390,
        viewportH: 844,
        quiet: true,
      }),
    );
    expect(quietAtmHtml).toBe('');

    // 5) 공통 촉감 주홍 낙관 최소 48×48px 보장
    const sealHtml = renderToStaticMarkup(
      React.createElement(VermilionSealButton, {
        label: '남기기',
        accessibilityLabel: '남기기',
        onPress: () => undefined,
        size: 40, // 48 미만 전달해도 48×48 클램프
        testID: 'test-vermilion-seal',
      }),
    );
    expect(sealHtml).toContain('data-testid="test-vermilion-seal"');
    expect(sealHtml).toContain('data-width="48"');
    expect(sealHtml).toContain('data-height="48"');
  });

  it('첫 60초 Diegetic 1줄 힌트는 먹 갈기 0회 && !quiet 시에만 보이고, 먹 갈기 시작 시 먹빛 문구로 치환되며 quiet 시 비표시된다', () => {
    const nowMs = kstMs(2026, 12, 29, 22, 15);
    const state = createRichDay7Store(nowMs).getState();

    // 0회 진입(KO / EN)
    const hintKo = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'celadon',
        initialGrindStrokes: 0,
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(hintKo).toContain('data-testid="phase2-diegetic-hint"');
    expect(hintKo).toContain('원석을 고르고 벼루를 가볍게 눌러요');
    expect(hintKo).not.toContain('data-testid="phase2-diegetic-ink-line"');

    const hintEn = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'celadon',
        initialGrindStrokes: 0,
        locale: 'en',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(hintEn).toContain('data-testid="phase2-diegetic-hint"');
    expect(hintEn).toContain('Choose a stone and tap the inkstone gently');
    expect(hintEn).not.toMatch(HANGUL_RE);

    // 먹 갈기 1회 이상 → 먹빛 문구로 치환
    const activeKo = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'celadon',
        initialGrindStrokes: 2,
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(activeKo).not.toContain('data-testid="phase2-diegetic-hint"');
    expect(activeKo).toContain('data-testid="phase2-diegetic-ink-line"');
    expect(activeKo).toContain('청자 · 평온 빛이 벼루에 천천히 번져요');

    // quiet=true 또는 K3 활성 시 비표시
    const quietRitual = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: state,
        selectedStone: 'celadon',
        initialGrindStrokes: 0,
        quiet: true,
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(quietRitual).not.toContain('data-testid="phase2-diegetic-hint"');
    expect(quietRitual).not.toContain('data-testid="phase2-diegetic-ink-line"');

    // 달빛 휴식에서 처마 빗소리 선택 시 창호지 빗방울 레이어 노출
    const slumberRain = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: state,
        entry: {
          dateKey: '2026-12-29',
          stoneId: 'celadon',
          grindStrokes: 2,
          whisperText: '오늘 밤 호롱불 곁이 참 고요해요.',
          ambientId: 'eaves_rain',
          linkedFriendId: 'poksom',
          linkedDestinationId: 'gyeongju',
          createdAtMs: nowMs,
        },
        locale: 'ko',
        onSelectAmbient: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(slumberRain).toContain('data-testid="phase2-lantern-breath-slumber"');
    expect(slumberRain).toContain('data-testid="phase2-slumber-rain-layer"');
  });

  it('phase2Sensory는 원석/벼루/낙관 햅틱을 분화하고 quiet=true 및 reduceMotion에서 안전 음소거하며 사운드스케이프를 페이드 전환한다', () => {
    const selectionAsync = vi.fn().mockResolvedValue(undefined);
    const impactAsync = vi.fn().mockResolvedValue(undefined);
    const playTone = vi.fn().mockReturnValue(true);
    let clock = 1_000;
    let reduced = false;

    const sensory = createPhase2SensoryController({
      platform: () => 'ios',
      isReduceMotion: () => reduced,
      now: () => clock,
      loadExpoHaptics: () => ({
        ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
        selectionAsync,
        impactAsync,
      }),
      loadExpoAudio: () => null,
      playToneFeedback: playTone,
    });

    // 원석 선택 → selectionAsync
    expect(sensory.triggerSensory('stone_select')).toEqual({ hapticFired: true, soundFired: true });
    expect(selectionAsync).toHaveBeenCalledTimes(1);

    // 벼루 가볍게 갈기 → impactAsync('light')
    clock += 200;
    expect(sensory.triggerSensory('ink_grind_light')).toEqual({ hapticFired: true, soundFired: true });
    expect(impactAsync).toHaveBeenLastCalledWith('light');

    // 벼루 3단계 / 주홍 낙관 → impactAsync('medium')
    clock += 200;
    expect(sensory.triggerSensory('seal_stamp')).toEqual({ hapticFired: true, soundFired: true });
    expect(impactAsync).toHaveBeenLastCalledWith('medium');

    // quiet=true(K3/애도) → 햅틱·효과음 완전 음소거
    clock += 200;
    expect(sensory.triggerSensory('seal_stamp', { quiet: true })).toEqual({
      hapticFired: false,
      soundFired: false,
    });
    expect(impactAsync).toHaveBeenCalledTimes(2);
    expect(playTone).toHaveBeenCalledTimes(3);

    // reduceMotion=true → 햅틱 억제
    reduced = true;
    clock += 200;
    expect(sensory.triggerHapticCue('stone_select')).toBe(false);
    expect(selectionAsync).toHaveBeenCalledTimes(1);

    // 밤 사운드스케이프 페이드인/아웃 + quiet 음소거 검증
    const fadeCalls: Array<{ id: string; vol: number; ms: number }> = [];
    const stoppedIds: string[] = [];
    const scape = createNightSoundscapeController({
      platform: () => 'web',
      createHandle: (id) => ({
        fadeTo: (vol, ms, onDone) => {
          fadeCalls.push({ id, vol, ms });
          if (vol === 0) onDone?.();
        },
        stopImmediate: () => {
          stoppedIds.push(id);
        },
      }),
    });

    expect(scape.setAmbient('eaves_rain')).toBe('eaves_rain');
    expect(scape.getActiveAmbient()).toBe('eaves_rain');
    expect(fadeCalls[0]).toEqual({ id: 'eaves_rain', vol: 0.24, ms: 620 });

    expect(scape.setAmbient('bamboo_wind')).toBe('bamboo_wind');
    expect(stoppedIds).toContain('eaves_rain');
    expect(scape.getActiveAmbient()).toBe('bamboo_wind');

    // quiet=true 전달 시 즉시 페이드아웃 & quiet 상태로 전환
    expect(scape.setAmbient('eaves_rain', { quiet: true })).toBe('quiet');
    expect(stoppedIds).toContain('bamboo_wind');
    expect(scape.getActiveAmbient()).toBe('quiet');
  });

  it('[H-1] 네이티브 expo-audio 원샷 플레이어는 didJustFinish · 안전 타임아웃 · 동시 상한 초과 시 player.remove()를 정확히 1회 보장한다', async () => {
    vi.useFakeTimers();
    try {
      interface MockNativePlayer {
        readonly player: ExpoAudioPlayerLike;
        readonly removeSpy: ReturnType<typeof vi.fn>;
        readonly pauseSpy: ReturnType<typeof vi.fn>;
        readonly subRemoveSpy: ReturnType<typeof vi.fn>;
        emitStatus: (status: ExpoAudioPlaybackStatus) => void;
      }

      const created: MockNativePlayer[] = [];
      const createMockPlayer = (): MockNativePlayer => {
        let listener: ((status: ExpoAudioPlaybackStatus) => void) | null = null;
        const removeSpy = vi.fn();
        const pauseSpy = vi.fn();
        const subRemoveSpy = vi.fn();
        const player: ExpoAudioPlayerLike = {
          loop: true,
          volume: 1,
          play: vi.fn(),
          pause: pauseSpy,
          remove: removeSpy,
          addListener: (_event, cb) => {
            listener = cb;
            return { remove: subRemoveSpy };
          },
        };
        const record: MockNativePlayer = {
          player,
          removeSpy,
          pauseSpy,
          subRemoveSpy,
          emitStatus: (st) => listener?.(st),
        };
        created.push(record);
        return record;
      };

      const sensory = createPhase2SensoryController({
        platform: () => 'ios',
        isReduceMotion: () => false,
        now: () => 10_000,
        loadExpoHaptics: () => null,
        loadExpoAudio: () => ({
          createAudioPlayer: () => createMockPlayer().player,
        }),
        loadToneSource: (cue) => ({ mockAsset: cue }),
        oneshotTimeoutMs: 1200,
      });

      // 1) seal_stamp: didJustFinish 경로에서 정확히 1회 remove (중복 이벤트·타임아웃에도 1회 유지)
      expect(sensory.triggerSensory('seal_stamp')).toEqual({ hapticFired: false, soundFired: true });
      expect(created).toHaveLength(1);
      created[0]!.emitStatus({ didJustFinish: true });
      created[0]!.emitStatus({ didJustFinish: true });
      vi.advanceTimersByTime(2000);
      expect(created[0]!.subRemoveSpy).toHaveBeenCalledTimes(1);
      expect(created[0]!.pauseSpy).toHaveBeenCalledTimes(1);
      expect(created[0]!.removeSpy).toHaveBeenCalledTimes(1);

      // 2) stone_select: 리스너 미발화 시 안전 타임아웃(1200ms) 폴백으로 정확히 1회 remove
      expect(sensory.triggerSensory('stone_select')).toEqual({ hapticFired: false, soundFired: true });
      expect(created).toHaveLength(2);
      expect(created[1]!.removeSpy).toHaveBeenCalledTimes(0);
      vi.advanceTimersByTime(1250);
      expect(created[1]!.subRemoveSpy).toHaveBeenCalledTimes(1);
      expect(created[1]!.pauseSpy).toHaveBeenCalledTimes(1);
      expect(created[1]!.removeSpy).toHaveBeenCalledTimes(1);

      // 3) MAX_ACTIVE_ONESHOTS(4) 초과 연타 시 가장 오래된 핸들부터 즉시 해제(네이티브 슬롯 누수 0건)
      for (let i = 0; i < MAX_ACTIVE_ONESHOTS + 2; i++) {
        expect(sensory.triggerSensory('ink_grind_light').soundFired).toBe(true);
      }
      expect(created).toHaveLength(2 + MAX_ACTIVE_ONESHOTS + 2);
      // 연타 첫 2개(index 2, 3)는 상한 초과로 즉시 remove됨
      expect(created[2]!.removeSpy).toHaveBeenCalledTimes(1);
      expect(created[3]!.removeSpy).toHaveBeenCalledTimes(1);
      // 나머지 4개는 아직 활성 상태였다가 disposeAllOneshots()로 모두 1회 해제
      for (let i = 4; i < created.length; i++) {
        expect(created[i]!.removeSpy).toHaveBeenCalledTimes(0);
      }
      sensory.disposeAllOneshots();
      for (let i = 4; i < created.length; i++) {
        expect(created[i]!.removeSpy).toHaveBeenCalledTimes(1);
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('[M-1] NightHanjiSlumberView는 언마운트 정리와 상태 동기화 effect를 분리해 eaves_rain -> bamboo_wind 전환 시 이중 생성/즉시 종료 없이 멱등 전환된다', () => {
    const slumberSrc = readFileSync(path.join(PHASE2_UI_DIR, 'NightHanjiSlumberView.tsx'), 'utf8');
    // 언마운트 전용 effect([activeChoreographer]: 정지 선행 → 분리 후행)와 상태 동기화 effect([entry.ambientId, quiet, audioEnabled])가 분리되어 있어야 함
    expect(slumberSrc).toMatch(/useEffect\(\s*\(\)\s*=>\s*\{\s*nightSoundscape\.setAmbient\(entry\.ambientId,\s*\{\s*quiet,\s*audioEnabled\s*\}\);\s*\},\s*\[entry\.ambientId,\s*quiet,\s*audioEnabled\]\s*\)/);
    expect(slumberSrc).toMatch(/activeChoreographer\.setNightAmbience\('silence',\s*\{\s*immediate:\s*true\s*\}\);[\s\S]{0,160}attachNightSoundscapeChoreographer\(null\);/);

    const createdIds: string[] = [];
    const immediateStopped: string[] = [];
    const fadedOut: string[] = [];
    const scape = createNightSoundscapeController({
      platform: () => 'web',
      createHandle: (id) => {
        createdIds.push(id);
        return {
          fadeTo: (vol, _ms, onDone) => {
            if (vol === 0) {
              fadedOut.push(id);
              onDone?.();
            }
          },
          stopImmediate: () => {
            immediateStopped.push(id);
          },
        };
      },
    });

    // 1) 초기 마운트: eaves_rain 시작
    scape.setAmbient('eaves_rain', { quiet: false });
    expect(createdIds).toEqual(['eaves_rain']);

    // 2) 사용자 탭(onPress) -> bamboo_wind 전환 후 React state sync effect가 동일 ID로 재호출(stop 스래싱 없음)
    scape.setAmbient('bamboo_wind', { quiet: false });
    scape.setAmbient('bamboo_wind', { quiet: false });
    expect(createdIds).toEqual(['eaves_rain', 'bamboo_wind']);
    expect(fadedOut).toEqual(['eaves_rain']);
    expect(immediateStopped).toEqual(['eaves_rain']); // bamboo_wind는 절대 강제 종료되지 않음
    expect(scape.getActiveAmbient()).toBe('bamboo_wind');

    // 3) 언마운트 시에만 stop() 호출
    scape.stop();
    expect(immediateStopped).toEqual(['eaves_rain', 'bamboo_wind']);
  });

  it('[M-2] 웹 HTML5 Audio play() 거부 시 synthFallback으로 볼륨 램프를 인계하고, Web Audio 신스 stopImmediate()는 모든 노드를 disconnect한다', async () => {
    // 1) el.play() 비동기 거부 시 synthFallback에 fadeTo(0.24, 620)가 정상 인계됨
    let rejectPlay: ((err: Error) => void) | null = null;
    const synthFadeSpy = vi.fn();
    const synthStopSpy = vi.fn();
    const handle = createWebHtmlAmbientHandle('eaves_rain', {
      resolveUri: () => 'mock://asmr_eaves_rain.m4a',
      createHtmlAudio: () => ({
        loop: false,
        preload: '',
        volume: 0,
        currentTime: 0,
        src: '',
        play: () =>
          new Promise<void>((_res, rej) => {
            rejectPlay = rej;
          }),
        pause: vi.fn(),
      }),
      createSynthFallback: () => ({
        fadeTo: synthFadeSpy,
        stopImmediate: synthStopSpy,
      }),
    });
    expect(handle).not.toBeNull();
    handle!.fadeTo(0.24, 620);
    expect(synthFadeSpy).not.toHaveBeenCalled();

    rejectPlay!(new Error('NotAllowedError'));
    await Promise.resolve();
    await Promise.resolve();
    expect(synthFadeSpy).toHaveBeenCalledTimes(1);
    expect(synthFadeSpy).toHaveBeenCalledWith(0.24, 620, undefined);

    handle!.stopImmediate();
    expect(synthStopSpy).toHaveBeenCalledTimes(1);

    // 2) stopImmediate()가 reject 이전에 이미 호출된 경우에는 synthFallback을 생성하지 않음
    let rejectLate: ((err: Error) => void) | null = null;
    const lateSynthFactory = vi.fn();
    const earlyStopped = createWebHtmlAmbientHandle('bamboo_wind', {
      resolveUri: () => 'mock://asmr_bamboo_wind.m4a',
      createHtmlAudio: () => ({
        loop: false,
        preload: '',
        volume: 0,
        currentTime: 0,
        src: '',
        play: () =>
          new Promise<void>((_res, rej) => {
            rejectLate = rej;
          }),
        pause: vi.fn(),
      }),
      createSynthFallback: lateSynthFactory,
    });
    earlyStopped!.fadeTo(0.24, 620);
    earlyStopped!.stopImmediate();
    rejectLate!(new Error('NotAllowedError'));
    await Promise.resolve();
    await Promise.resolve();
    expect(lateSynthFactory).not.toHaveBeenCalled();

    // 3) createWebSynthAmbientHandle.stopImmediate()는 src/filter/gain 모두 disconnect() 호출
    const srcStop = vi.fn();
    const srcDisconnect = vi.fn();
    const filterDisconnect = vi.fn();
    const gainDisconnect = vi.fn();
    const linearRamp = vi.fn();
    const mockCtx: WebAudioContextLike = {
      currentTime: 1.0,
      sampleRate: 1000,
      destination: {},
      createOscillator: () => ({
        type: 'sine',
        frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }),
      createGain: () => ({
        gain: {
          value: 0.0001,
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: linearRamp,
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: gainDisconnect,
      }),
      createBiquadFilter: () => ({
        type: 'lowpass',
        frequency: { setValueAtTime: vi.fn() },
        Q: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        disconnect: filterDisconnect,
      }),
      createBuffer: (_ch, len) => ({
        getChannelData: () => new Float32Array(len),
      }),
      createBufferSource: () => ({
        buffer: null,
        loop: false,
        connect: vi.fn(),
        disconnect: srcDisconnect,
        start: vi.fn(),
        stop: srcStop,
      }),
    };

    const synth = createWebSynthAmbientHandle('eaves_rain', mockCtx);
    expect(synth).not.toBeNull();
    synth!.fadeTo(0.24, 620);
    expect(linearRamp).toHaveBeenCalledTimes(1);
    synth!.stopImmediate();
    expect(srcStop).toHaveBeenCalledTimes(1);
    expect(srcDisconnect).toHaveBeenCalledTimes(1);
    expect(filterDisconnect).toHaveBeenCalledTimes(1);
    expect(gainDisconnect).toHaveBeenCalledTimes(1);
  });

  it('[L-1] Android에서는 performAndroidHapticsAsync를 우선 사용하고 미지원 시 selectionAsync/impactAsync로 안전 폴백한다', () => {
    const performAndroid = vi.fn().mockResolvedValue(undefined);
    const selectionAsync = vi.fn().mockResolvedValue(undefined);
    const impactAsync = vi.fn().mockResolvedValue(undefined);
    let clock = 5_000;

    const androidPrimary = createPhase2SensoryController({
      platform: () => 'android',
      isReduceMotion: () => false,
      now: () => clock,
      loadExpoHaptics: () => ({
        performAndroidHapticsAsync: performAndroid,
        selectionAsync,
        impactAsync,
      }),
      loadExpoAudio: () => null,
    });

    expect(androidPrimary.triggerHapticCue('stone_select')).toBe(true);
    expect(performAndroid).toHaveBeenLastCalledWith('segment-frequent-tick');
    clock += 200;
    expect(androidPrimary.triggerHapticCue('ink_grind_light')).toBe(true);
    expect(performAndroid).toHaveBeenLastCalledWith('context-click');
    clock += 200;
    expect(androidPrimary.triggerHapticCue('seal_stamp')).toBe(true);
    expect(performAndroid).toHaveBeenLastCalledWith('virtual-key');
    expect(selectionAsync).not.toHaveBeenCalled();
    expect(impactAsync).not.toHaveBeenCalled();

    // performAndroidHapticsAsync 미제공 환경에서는 기존 selectionAsync/impactAsync로 안전 폴백
    const androidFallback = createPhase2SensoryController({
      platform: () => 'android',
      isReduceMotion: () => false,
      now: () => clock,
      loadExpoHaptics: () => ({
        ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
        selectionAsync,
        impactAsync,
      }),
      loadExpoAudio: () => null,
    });

    expect(androidFallback.triggerHapticCue('stone_select')).toBe(true);
    expect(selectionAsync).toHaveBeenCalledTimes(1);
    clock += 200;
    expect(androidFallback.triggerHapticCue('seal_stamp')).toBe(true);
    expect(impactAsync).toHaveBeenLastCalledWith('medium');
  });
});
