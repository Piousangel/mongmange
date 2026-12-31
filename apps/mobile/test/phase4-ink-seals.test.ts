// Phase 4 한지 먹빛 낙관 도장 12종 (Fail-before-fix TDD).
// - 12종 정본 데이터 무결성 · QA-3/rc1 금지어/느낌표/EN 한글 혼입 0건
// - 14일 비공개 테스트 여정(Day 1 -> Day 3 -> Day 7 -> Day 14) 12종 해금 조건 전수 검증
// - 단조 증가(Zero-Decay) · 시계 역행 · 런타임 손상/프로토타입 오염 입력 정화
// - 엽서 모서리 낙관 찍기(Fail-Closed 가드) · postcardShareCard appliedSeal 연동
// - 비-폼 수채 UI(InkSealAlbumSheet · MaruHomeView · OutingReturnPostcardView · Phase1RaisingShell · GameApp 실배선)
import { readFileSync } from 'node:fs';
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
          'data-min-height': flat.minHeight !== undefined ? String(flat.minHeight) : undefined,
          'data-min-width': flat.minWidth !== undefined ? String(flat.minWidth) : undefined,
          'data-bottom': flat.bottom !== undefined ? String(flat.bottom) : undefined,
          'data-top': flat.top !== undefined ? String(flat.top) : undefined,
          'data-z-index': flat.zIndex !== undefined ? String(flat.zIndex) : undefined,
          'data-bg': flat.backgroundColor !== undefined ? String(flat.backgroundColor) : undefined,
          'data-border-color': flat.borderColor !== undefined ? String(flat.borderColor) : undefined,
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
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
    Platform: { OS: 'ios', select: (m: Record<string, unknown>) => m.ios ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: renderEl('div'),
    Share: { share: vi.fn().mockResolvedValue({ action: 'sharedAction' }) },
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

import { messages, setLanguagePref } from '../src/i18n';
import {
  INK_SEAL_CATEGORIES,
  INK_SEAL_IDS,
  INK_SEALS_CATALOG,
  INK_SEALS_LIST,
  MAX_SAFE_SEAL_EPOCH_MS,
  OUTING_DURATION_MS,
  SEAL_CORNER_POSITIONS,
  STAMP_VERMILION_HEX,
  buildPostcardShareCard,
  clearPostcardStamp,
  createInitialInkSealState,
  createInitialPhase1RaisingState,
  createPhase1RaisingStore,
  deserializePhase1RaisingState,
  evaluateInkSealUnlocks,
  getUnlockedInkSealList,
  isSafeSealEpochMs,
  reducePhase1Raising,
  sanitizeInkSealState,
  serializePhase1RaisingState,
  stampPostcardCorner,
  validatePostcardShareCard,
  verifyZeroAbsencePenalty,
  type InkSealId,
  type KeyValueStore,
} from '../src/raising';
import {
  OutingReturnPostcardView,
  computeCornerStampPlacement,
  orderPostcardStampSeals,
} from '../src/screens/phase1/BojagiOutingView';
import { InkSealAlbumSheet } from '../src/screens/phase1/InkSealAlbumSheet';
import { MaruHomeView } from '../src/screens/phase1/MaruHomeView';
import {
  Phase1RaisingShell,
  shouldDispatchMaruEntry,
  shouldDispatchNightSlumber,
} from '../src/screens/phase1/Phase1RaisingShell';

const APP_DIR = path.resolve(__dirname, '..');
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const FORBIDDEN_COPY_RE =
  /[!！]|연속|스트릭|놓쳤|죄책감|힐링|일기|방치형|보세요|배고파|포만감|다마고치|배부름|배불|허기|굶|그만|충분|다 먹|많이 먹|\b(?:calm|penalty|guilt|never|full|hungry|starve|streak)\b/i;
const HANGUL_RE = /[가-힣]/;

function kstMs(year: number, month1: number, day: number, hour: number, min = 0): number {
  return Date.UTC(year, month1 - 1, day, hour - 9, min, 0);
}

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

afterEach(() => {
  setLanguagePref('system');
});

describe('Phase 4-1: 한지 먹빛 낙관 도장 12종 정본 데이터 & 금지어 0건', () => {
  it('4범주 x 3종 = 정확히 12종 도장 정본과 고유 2자 전각 글리프를 보유한다', () => {
    expect(INK_SEAL_CATEGORIES).toEqual(['season', 'tea', 'outing', 'night']);
    expect(INK_SEAL_IDS).toHaveLength(12);
    expect(INK_SEALS_LIST).toHaveLength(12);
    expect(STAMP_VERMILION_HEX).toBe('#B43A28');
    expect(SEAL_CORNER_POSITIONS).toEqual(['bottom-right', 'bottom-left', 'top-right']);

    const expectedGlyphs: Readonly<Record<InkSealId, string>> = {
      seal_season_first_breeze: '初風',
      seal_season_rain_eaves: '簷雨',
      seal_season_three_skies: '三空',
      seal_tea_first_cup: '初茶',
      seal_tea_mungsil_circle: '五友',
      seal_tea_warm_hearth: '溫爐',
      seal_outing_gyeongju: '慶州',
      seal_outing_andong: '安東',
      seal_outing_jeju: '濟州',
      seal_night_first_ink: '初墨',
      seal_night_quiet_slumber: '月休',
      seal_return_unhurried: '再會',
    };

    const byCategory = new Map<string, number>();
    const seenGlyphs = new Set<string>();
    const seenConditions = new Set<string>();

    for (const id of INK_SEAL_IDS) {
      const spec = INK_SEALS_CATALOG[id];
      expect(spec).toBeDefined();
      expect(spec.glyph).toBe(expectedGlyphs[id]);
      expect([...spec.glyph]).toHaveLength(2);
      expect(spec.stampHex).toBe('#B43A28');
      expect(spec.inkHex).toMatch(/^#[0-9A-F]{6}$/i);
      expect(spec.koTitle.length).toBeGreaterThan(0);
      expect(spec.enTitle.length).toBeGreaterThan(0);
      expect(spec.koNote.length).toBeGreaterThan(0);
      expect(spec.enNote.length).toBeGreaterThan(0);
      expect(spec.koHint.length).toBeGreaterThan(0);
      expect(spec.enHint.length).toBeGreaterThan(0);

      byCategory.set(spec.category, (byCategory.get(spec.category) ?? 0) + 1);
      seenGlyphs.add(spec.glyph);
      seenConditions.add(spec.unlockConditionType);
    }

    expect(byCategory.get('season')).toBe(3);
    expect(byCategory.get('tea')).toBe(3);
    expect(byCategory.get('outing')).toBe(3);
    expect(byCategory.get('night')).toBe(3);
    expect(seenGlyphs.size).toBe(12);
    expect(seenConditions.size).toBe(12);
  });

  it('낙관 정본 JSON 및 phase4 KO/EN i18n 전체에 금지어·느낌표·EN 한글 혼입이 0건이다', () => {
    for (const spec of INK_SEALS_LIST) {
      const allTexts = [spec.koTitle, spec.enTitle, spec.koNote, spec.enNote, spec.koHint, spec.enHint];
      for (const txt of allTexts) {
        expect(txt, `forbidden word in ${spec.id}: ${txt}`).not.toMatch(FORBIDDEN_COPY_RE);
      }
      for (const enTxt of [spec.enTitle, spec.enNote, spec.enHint]) {
        expect(enTxt, `hangul in EN ${spec.id}: ${enTxt}`).not.toMatch(HANGUL_RE);
      }
    }

    const koPhase4 = Object.entries(messages('ko')).filter(([k]) => k.startsWith('phase4.'));
    const enPhase4 = Object.entries(messages('en')).filter(([k]) => k.startsWith('phase4.'));
    expect(koPhase4.length).toBeGreaterThanOrEqual(10);
    expect(enPhase4.map(([k]) => k).sort()).toEqual(koPhase4.map(([k]) => k).sort());

    for (const [k, v] of koPhase4) {
      expect(v, `forbidden word in ko.${k}: ${v}`).not.toMatch(FORBIDDEN_COPY_RE);
    }
    for (const [k, v] of enPhase4) {
      expect(v, `forbidden word in en.${k}: ${v}`).not.toMatch(FORBIDDEN_COPY_RE);
      expect(v, `hangul in en.${k}: ${v}`).not.toMatch(HANGUL_RE);
    }
  });
});

describe('Phase 4-2: 14일 비공개 테스트 12종 낙관 해금 조건 전수 검증 (스트릭·죄책감 0%)', () => {
  it('Day 1 -> Day 3 -> Day 7 -> Day 14 자연 재방문 여정으로 12종 도장이 모두 해금된다', () => {
    const day1 = kstMs(2026, 12, 30, 14, 0);
    let state = createInitialPhase1RaisingState();
    expect(Object.keys(state.inkSeals.unlockedAtById)).toHaveLength(0);

    // 1) seal_season_first_breeze: 마루 첫 입장 시 자동 해금 (Day 1)
    state = reducePhase1Raising(state, {
      type: 'enterMaru',
      nowMs: day1,
      tzOffsetMin: 540,
      weather: 'clear',
    }).state;
    expect(state.inkSeals.unlockedAtById.seal_season_first_breeze).toBe(day1);
    expect(state.inkSeals.unlockedAtById.seal_season_rain_eaves).toBeUndefined();
    expect(state.inkSeals.unlockedAtById.seal_return_unhurried).toBeUndefined();
    // 첫 입장만으로는 Phase 3 온보딩 조건(lastInteractionAtMs === null)을 깨지 않는다
    expect(state.lastInteractionAtMs).toBeNull();

    // 2) seal_tea_first_cup: 첫 다과 나누기 완료 (Day 1)
    state = reducePhase1Raising(state, {
      type: 'serveRefreshment',
      refreshmentId: 'yuja_tea',
      nowMs: day1 + 60_000,
      tzOffsetMin: 540,
    }).state;
    expect(state.inkSeals.unlockedAtById.seal_tea_first_cup).toBeDefined();
    expect(state.inkSeals.unlockedAtById.seal_tea_warm_hearth).toBeUndefined();

    // 3) seal_season_rain_eaves: clear 외 수동 날씨 1회 전환
    state = reducePhase1Raising(state, {
      type: 'recordWeatherMood',
      mood: 'rain',
      nowMs: day1 + 120_000,
    }).state;
    expect(state.inkSeals.unlockedAtById.seal_season_rain_eaves).toBeDefined();
    expect(state.inkSeals.unlockedAtById.seal_season_three_skies).toBeUndefined();

    // 4) seal_season_three_skies: 서로 다른 날씨 3종 이상 경험 (clear, rain, snow)
    state = reducePhase1Raising(state, {
      type: 'recordWeatherMood',
      mood: 'snow',
      nowMs: day1 + 180_000,
    }).state;
    expect(state.inkSeals.unlockedAtById.seal_season_three_skies).toBeDefined();

    // 5) seal_tea_mungsil_circle: 뭉실단 친구 2명 이상 만남 (1명은 미해금, 2명째 해금)
    state = reducePhase1Raising(state, {
      type: 'greetVisitor',
      friendId: 'poksom',
      nowMs: day1 + 240_000,
      tzOffsetMin: 540,
    }).state;
    expect(state.inkSeals.unlockedAtById.seal_tea_mungsil_circle).toBeUndefined();
    state = reducePhase1Raising(state, {
      type: 'greetVisitor',
      friendId: 'jolgu',
      nowMs: day1 + 300_000,
      tzOffsetMin: 540,
    }).state;
    expect(state.inkSeals.unlockedAtById.seal_tea_mungsil_circle).toBeDefined();

    // 6) seal_return_unhurried: 3일 공백 후 마루 귀환 시 자동 해금 (패널티 0%)
    const beforeAbsence = state;
    const day4 = day1 + 3 * DAY_MS;
    state = reducePhase1Raising(state, {
      type: 'enterMaru',
      nowMs: day4,
      tzOffsetMin: 540,
      weather: 'clear',
    }).state;
    expect(state.inkSeals.unlockedAtById.seal_return_unhurried).toBeDefined();
    expect(verifyZeroAbsencePenalty(beforeAbsence, state, 3).zeroPenaltyVerified).toBe(true);

    // 7) seal_tea_warm_hearth: 비연속 누적 다과 나누기 7회 (Day 4, Day 7, Day 11 등 공백 있어도 누적 해금!)
    const teaTimes = [
      day4 + 10_000,
      day4 + 20_000,
      day1 + 6 * DAY_MS + 10_000,
      day1 + 6 * DAY_MS + 20_000,
      day1 + 10 * DAY_MS + 10_000,
    ];
    for (const ts of teaTimes) {
      state = reducePhase1Raising(state, {
        type: 'serveRefreshment',
        refreshmentId: 'yakgwa',
        nowMs: ts,
        tzOffsetMin: 540,
      }).state;
    }
    // 아직 누적 6회(Day 1 1회 + 위 5회) -> 미해금
    expect(state.care.totalTeaAroma).toBe(6);
    expect(state.inkSeals.unlockedAtById.seal_tea_warm_hearth).toBeUndefined();

    // 7회째 누적 다과(Day 13, 3일 공백 후) -> 해금!
    const day13 = day1 + 12 * DAY_MS;
    state = reducePhase1Raising(state, {
      type: 'serveRefreshment',
      refreshmentId: 'gotgam',
      nowMs: day13,
      tzOffsetMin: 540,
    }).state;
    expect(state.care.totalTeaAroma).toBe(7);
    expect(state.inkSeals.unlockedAtById.seal_tea_warm_hearth).toBeDefined();

    // 8~10) 보자기 명소 3종: 외출 중(traveling)에는 미해금, 귀환 수령 시 명소별 해금
    const destSeals = [
      ['gyeongju', 'seal_outing_gyeongju'],
      ['andong', 'seal_outing_andong'],
      ['jeju', 'seal_outing_jeju'],
    ] as const;
    let tripNow = day13 + HOUR_MS;
    for (const [destId, sealId] of destSeals) {
      state = reducePhase1Raising(state, {
        type: 'departOuting',
        snackId: 'gotgam',
        propId: 'hanji_lantern',
        destinationOverride: destId,
        nowMs: tripNow,
      }).state;
      // 외출 중에는 아직 미해금
      expect(state.inkSeals.unlockedAtById[sealId]).toBeUndefined();
      tripNow += OUTING_DURATION_MS;
      state = reducePhase1Raising(state, {
        type: 'claimOuting',
        nowMs: tripNow,
      }).state;
      expect(state.inkSeals.unlockedAtById[sealId]).toBeDefined();
      tripNow += HOUR_MS;
    }

    // 11) seal_night_first_ink: 밤 벼루 첫 기록 완료
    state = reducePhase1Raising(state, {
      type: 'recordNightWarmth',
      nowMs: tripNow,
      tzOffsetMin: 540,
    }).state;
    expect(state.inkSeals.unlockedAtById.seal_night_first_ink).toBeDefined();
    expect(state.inkSeals.unlockedAtById.seal_night_quiet_slumber).toBeUndefined();

    // 12) seal_night_quiet_slumber: 밤 한지 휴식 체험
    state = reducePhase1Raising(state, {
      type: 'recordNightSlumber',
      nowMs: tripNow + 60_000,
    }).state;
    expect(state.inkSeals.unlockedAtById.seal_night_quiet_slumber).toBeDefined();

    // 최종 12/12 전부 해금 확인
    expect(getUnlockedInkSealList(state.inkSeals)).toHaveLength(12);
  });
});

describe('Phase 4-3: 단조 증가(Zero-Decay) · 시계 역행 · 손상 입력 정화', () => {
  it('한 번 해금된 낙관은 1일·7일·30일·365일 공백 및 시계 역행(nowMs < prev)에도 절대 잠기지 않는다', () => {
    const t0 = kstMs(2026, 12, 30, 14, 0);
    const unlocked = evaluateInkSealUnlocks(
      createInitialInkSealState(),
      {
        maruVisited: true,
        experiencedWeathers: ['clear', 'rain', 'snow'],
        totalRefreshments: 7,
        metMungsilFriendCount: 2,
      },
      t0,
    );
    expect(unlocked.unlockedCount).toBe(6);

    // 365일 공백 + 빈 시그널에도 해금 6종 그대로 유지
    const after365d = evaluateInkSealUnlocks(unlocked.nextState, { absenceDays: 365 }, t0 + 365 * DAY_MS);
    expect(after365d.unlockedCount).toBe(7); // + seal_return_unhurried
    for (const id of Object.keys(unlocked.nextState.unlockedAtById) as InkSealId[]) {
      expect(after365d.nextState.unlockedAtById[id]).toBe(unlocked.nextState.unlockedAtById[id]);
    }

    // 시계 역행(nowMs < prev) 시 기존 해금 유지 + 새 해금 타임스탬프 단조 유지
    const rolledBack = evaluateInkSealUnlocks(
      after365d.nextState,
      { nightInkCount: 1 },
      t0 - 10 * DAY_MS,
    );
    expect(rolledBack.unlockedCount).toBe(8);
    expect(rolledBack.nextState.unlockedAtById.seal_night_first_ink).toBeGreaterThanOrEqual(
      after365d.nextState.unlockedAtById.seal_return_unhurried!,
    );

    // 비정상 nowMs(NaN/Infinity/-1) -> 크래시 없이 기존 해금 100% 보존
    for (const badNow of [Number.NaN, Number.POSITIVE_INFINITY, -100, 0]) {
      const safe = evaluateInkSealUnlocks(rolledBack.nextState, { nightSlumberCount: 1 }, badNow);
      expect(safe.unlockedCount).toBe(8);
      expect(safe.newlyUnlockedIds).toEqual([]);
    }
  });

  it('sanitizeInkSealState가 null/undefined/배열/NaN/Infinity/__proto__/constructor/미지ID/비정상 타임스탬프를 안전 정화한다', () => {
    const empty = createInitialInkSealState();
    expect(sanitizeInkSealState(null)).toEqual(empty);
    expect(sanitizeInkSealState(undefined)).toEqual(empty);
    expect(sanitizeInkSealState([])).toEqual(empty);
    expect(sanitizeInkSealState('corrupt')).toEqual(empty);
    expect(sanitizeInkSealState({ v: 999 })).toEqual(empty);

    const poisonedRaw = JSON.parse(
      '{"v":1,"unlockedAtById":{"__proto__":999,"constructor":888,"prototype":777,"unknown_seal":1000,"seal_season_first_breeze":1700000000000,"seal_tea_first_cup":-5},"experiencedWeathers":["rain","tornado",123,"clear","rain"],"nightInkCount":-3,"nightSlumberCount":"bad","maruVisited":"yes","unhurriedReturnSeen":1,"lastUnlockedSealId":"unknown_seal","postcardStamps":{"__proto__":{"sealId":"seal_season_first_breeze","corner":"bottom-right","stampedAtMs":1700000000000},"gyeongju_pc_1":{"sealId":"seal_season_first_breeze","corner":"center","stampedAtMs":1700000000500},"andong_pc_1":{"sealId":"seal_tea_first_cup","corner":"top-right","stampedAtMs":1700000000500},"unknown_pc":{"sealId":"seal_season_first_breeze","corner":"top-right","stampedAtMs":1700000000500}}}',
    ) as Record<string, unknown>;
    (poisonedRaw.unlockedAtById as Record<string, unknown>).seal_outing_gyeongju = Number.NaN;
    (poisonedRaw.unlockedAtById as Record<string, unknown>).seal_outing_jeju = Number.POSITIVE_INFINITY;

    const clean = sanitizeInkSealState(poisonedRaw);
    expect(Object.keys(clean.unlockedAtById)).toEqual(['seal_season_first_breeze']);
    expect(clean.unlockedAtById.seal_season_first_breeze).toBe(1700000000000);
    expect(Object.prototype.hasOwnProperty.call(clean.unlockedAtById, 'constructor')).toBe(false);
    expect(clean.experiencedWeathers).toEqual(['rain', 'clear']);
    expect(clean.nightInkCount).toBe(0);
    expect(clean.nightSlumberCount).toBe(0);
    expect(clean.maruVisited).toBe(false);
    expect(clean.lastUnlockedSealId).toBeNull();
    // 유효한 해금 도장의 비정상 corner는 'bottom-right'로 정화, 미해금 도장/미지 엽서 스탬프는 제거
    expect(clean.postcardStamps.gyeongju_pc_1).toEqual({
      sealId: 'seal_season_first_breeze',
      corner: 'bottom-right',
      stampedAtMs: 1700000000500,
    });
    expect(clean.postcardStamps.andong_pc_1).toBeUndefined();
    expect(Object.keys(clean.postcardStamps)).toEqual(['gyeongju_pc_1']);

    // Phase1RaisingState 직렬화/역직렬화 왕복 무손실 검증
    const fullState = { ...createInitialPhase1RaisingState(), inkSeals: clean };
    expect(deserializePhase1RaisingState(serializePhase1RaisingState(fullState))).toEqual(fullState);
  });
});

describe('Phase 4-4: 엽서 모서리 낙관 찍기(Fail-Closed) & postcardShareCard appliedSeal 연동', () => {
  it('미해금/미지 도장 및 미소유/외출중-미소유 엽서에 대한 Fail-Closed 차단 + 유효 모서리/폴백 처리', () => {
    const nowMs = kstMs(2026, 12, 30, 15, 0);
    let state = createInitialPhase1RaisingState();
    state = reducePhase1Raising(state, { type: 'enterMaru', nowMs, tzOffsetMin: 540 }).state;

    // 1) 미해금 도장 거부
    const lockedSealRes = stampPostcardCorner({
      sealState: state.inkSeals,
      archive: state.outingArchive,
      postcardId: 'gyeongju_pc_1',
      sealId: 'seal_outing_gyeongju',
      nowMs,
    });
    expect(lockedSealRes.ok).toBe(false);
    if (!lockedSealRes.ok) expect(lockedSealRes.reason).toBe('seal_not_unlocked');

    // 2) 미지 도장 거부
    const unknownSealRes = stampPostcardCorner({
      sealState: state.inkSeals,
      archive: state.outingArchive,
      postcardId: 'gyeongju_pc_1',
      sealId: 'seal_ghost',
      nowMs,
    });
    expect(unknownSealRes.ok).toBe(false);
    if (!unknownSealRes.ok) expect(unknownSealRes.reason).toBe('seal_not_unlocked');

    // 3) 외출 중(미소유) 엽서 거부
    state = reducePhase1Raising(state, {
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs,
    }).state;
    const travelingUnownedRes = stampPostcardCorner({
      sealState: state.inkSeals,
      archive: state.outingArchive,
      activeOuting: state.activeOuting,
      postcardId: 'gyeongju_pc_1',
      sealId: 'seal_season_first_breeze',
      nowMs: nowMs + 30 * 60_000,
    });
    expect(travelingUnownedRes.ok).toBe(false);
    if (!travelingUnownedRes.ok) expect(travelingUnownedRes.reason).toBe('postcard_not_unlocked');

    // 4) 외출 귀환 수령 후 정상 찍기 + 비유효 모서리 'bottom-right' 안전 폴백
    const claimMs = nowMs + OUTING_DURATION_MS;
    state = reducePhase1Raising(state, { type: 'claimOuting', nowMs: claimMs }).state;

    const fallbackCornerRes = stampPostcardCorner({
      sealState: state.inkSeals,
      archive: state.outingArchive,
      postcardId: 'gyeongju_pc_1',
      sealId: 'seal_outing_gyeongju',
      corner: 'invalid-center',
      nowMs: claimMs + 1000,
    });
    expect(fallbackCornerRes.ok).toBe(true);
    if (fallbackCornerRes.ok) {
      expect(fallbackCornerRes.stamp.corner).toBe('bottom-right');
      expect(fallbackCornerRes.stamp.sealId).toBe('seal_outing_gyeongju');
    }

    // 5) 명시 모서리 top-right 찍기 + postcardShareCard appliedSeal 연동 검증 (KO & EN)
    const stampedTr = reducePhase1Raising(state, {
      type: 'stampPostcard',
      postcardId: 'gyeongju_pc_1',
      sealId: 'seal_outing_gyeongju',
      corner: 'top-right',
      nowMs: claimMs + 2000,
    });
    expect(stampedTr.effect.type).toBe('postcardStamped');
    if (stampedTr.effect.type === 'postcardStamped') {
      expect(stampedTr.effect.ok).toBe(true);
    }

    for (const locale of ['ko', 'en'] as const) {
      const share = buildPostcardShareCard({
        destinationId: 'gyeongju',
        postcardId: 'gyeongju_pc_1',
        aspect: '9:16',
        archive: stampedTr.state.outingArchive,
        activeOuting: stampedTr.state.activeOuting,
        inkSeals: stampedTr.state.inkSeals,
        nowMs: claimMs + 3000,
        locale,
      });
      expect(share.ok).toBe(true);
      if (!share.ok) continue;

      expect(share.card.artRegion.watermarkOverlay).toBe(false);
      expect(share.card.appliedSeal).not.toBeNull();
      expect(share.card.appliedSeal?.sealId).toBe('seal_outing_gyeongju');
      expect(share.card.appliedSeal?.glyph).toBe('慶州');
      expect(share.card.appliedSeal?.pigmentHex).toBe('#B43A28');
      expect(share.card.appliedSeal?.corner).toBe('top-right');
      expect(share.card.altText).toContain('慶州');
      expect(share.card.shareSheet.message).toContain('慶州');
      expect(share.card.shareSheet.message).not.toMatch(FORBIDDEN_COPY_RE);
      if (locale === 'en') {
        expect(share.card.altText).not.toMatch(HANGUL_RE);
        expect(share.card.shareSheet.message).not.toMatch(HANGUL_RE);
      }
      expect(validatePostcardShareCard(share.card)).toEqual([]);
    }

    // 6) 변조된(미해금 도장 참조) 스탬프가 들어와도 buildPostcardShareCard는 Fail-Closed로 appliedSeal=null 처리
    const forgedShare = buildPostcardShareCard({
      destinationId: 'gyeongju',
      postcardId: 'gyeongju_pc_1',
      aspect: '4:5',
      archive: stampedTr.state.outingArchive,
      activeOuting: stampedTr.state.activeOuting,
      inkSeals: {
        ...createInitialInkSealState(),
        postcardStamps: {
          gyeongju_pc_1: {
            sealId: 'seal_outing_jeju',
            corner: 'bottom-left',
            stampedAtMs: claimMs + 3000,
          },
        },
      },
      nowMs: claimMs + 3000,
      locale: 'ko',
    });
    expect(forgedShare.ok).toBe(true);
    if (forgedShare.ok) {
      expect(forgedShare.card.appliedSeal).toBeNull();
      expect(forgedShare.card.artRegion.watermarkOverlay).toBe(false);
    }
  });
});

describe('Phase 4-5: 비-폼 수채 UI & GameApp.tsx 실배선(데드 와이어링 0건)', () => {
  it('InkSealAlbumSheet가 KO/EN 12종 도감 격자 · 44pt+ 터치 타깃 · EN 한글 0건을 만족한다', () => {
    const nowMs = kstMs(2026, 12, 30, 14, 0);
    const unlocked = evaluateInkSealUnlocks(
      createInitialInkSealState(),
      { maruVisited: true, totalRefreshments: 1 },
      nowMs,
    ).nextState;

    for (const locale of ['ko', 'en'] as const) {
      setLanguagePref(locale);
      const html = renderToStaticMarkup(
        React.createElement(InkSealAlbumSheet, {
          inkSeals: unlocked,
          locale,
          reduceMotion: false,
          quiet: false,
          onBackToMaru: () => undefined,
        }),
      );
      expect(html).toContain('data-testid="phase4-ink-seal-album"');
      expect(html).toContain('data-testid="phase4-seals-back-btn" data-min-height="44"');
      expect(html).toContain('2 / 12');
      for (const id of INK_SEAL_IDS) {
        expect(html).toContain(`data-testid="phase4-seal-cell-${id}"`);
        expect(html).toContain(`data-testid="phase4-seal-cell-${id}" data-min-height="84"`);
      }
      expect(html).toContain('初風');
      expect(html).toContain('初茶');
      expect(html).not.toMatch(FORBIDDEN_COPY_RE);
      if (locale === 'en') {
        expect(html).not.toMatch(HANGUL_RE);
      }
    }
  });

  it('MaruHomeView에 낙관 도감 버튼(44pt+, N / 12)과 고요한 1줄 해금 알림 띠가 연결된다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 30, 14, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const html = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        unlockedSealCount: 3,
        totalSealCount: 12,
        latestUnlockedSeal: INK_SEALS_CATALOG.seal_season_first_breeze,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onOpenSeosil: () => undefined,
        onOpenSeals: () => undefined,
        onDismissSealNotice: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="v3-maru-seosil-btn" data-min-height="44"');
    expect(html).toContain('서실 · 3');
    expect(html).toContain('data-testid="phase4-seal-unlock-ribbon" data-min-height="44"');
    expect(html).toContain('初風');

    // quiet=true 시 해금 알림 띠 비노출
    const quietHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: store.getDayVisits(nowMs, true),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        unlockedSealCount: 3,
        totalSealCount: 12,
        latestUnlockedSeal: INK_SEALS_CATALOG.seal_season_first_breeze,
        quiet: true,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onOpenSeals: () => undefined,
        onDismissSealNotice: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    expect(quietHtml).not.toContain('data-testid="phase4-seal-unlock-ribbon"');
  });

  it('OutingReturnPostcardView에 엽서 모서리 주홍 전각 표시 및 낙관 찍기 버튼이 연결된다', () => {
    setLanguagePref('ko');
    const html = renderToStaticMarkup(
      React.createElement(OutingReturnPostcardView, {
        receipt: null,
        fallbackDestinationId: 'gyeongju',
        locale: 'ko',
        appliedSeal: {
          sealId: 'seal_outing_gyeongju',
          glyph: '慶州',
          title: '경주 연못 낙관',
          pigmentHex: '#B43A28',
          corner: 'bottom-right',
          stampLine: '낙관 · 慶州 경주 연못 낙관',
        },
        unlockedSeals: [INK_SEALS_CATALOG.seal_outing_gyeongju, INK_SEALS_CATALOG.seal_season_first_breeze],
        onStampPostcard: () => undefined,
        onSharePostcard: () => undefined,
        onKeepPostcard: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="phase4-postcard-corner-stamp"');
    expect(html).toContain('data-bg="#852618"');
    expect(html).toContain('慶州');
    expect(html).toContain('data-testid="phase4-postcard-stamp-toggle-btn" data-min-height="44"');
  });

  it('Phase1RaisingShell과 GameApp.tsx에 Phase 4 낙관 도감·찍기·공유 콜백이 데드 와이어링 없이 실배선된다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 30, 14, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, tzOffsetMin: 540, weather: 'clear' });

    const sealsHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: createMemKV(),
        initialView: 'seals',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
      }),
    );
    expect(sealsHtml).toContain('data-testid="phase4-ink-seal-album"');
    expect(sealsHtml).toContain('1 / 12');

    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('onInkSealUnlocked=');
    expect(gameAppSrc).toContain('onStampPostcard=');
    expect(gameAppSrc).toContain('onSharePostcard=');
  });
});

describe('Phase 4 Round 2 QA 회귀 검증 (1H / 3M / 2L 전수 해소)', () => {
  it('H-1: 12종 낙관 모두 해금 상태에서 엽서 선택기 펼침 시 7~12번(慶州·安東·濟州·初墨·月休·再會) 포함 전원 노출 + 현재 명소 낙관 최우선 정렬', () => {
    setLanguagePref('ko');
    const ordered = orderPostcardStampSeals(INK_SEALS_LIST, 'jeju');
    expect(ordered).toHaveLength(12);
    expect(ordered[0]?.id).toBe('seal_outing_jeju');

    const html = renderToStaticMarkup(
      React.createElement(OutingReturnPostcardView, {
        receipt: null,
        fallbackDestinationId: 'gyeongju',
        locale: 'ko',
        initialStampPickerOpen: true,
        appliedSeal: null,
        unlockedSeals: INK_SEALS_LIST,
        onStampPostcard: () => undefined,
        onClearPostcardStamp: () => undefined,
        onSharePostcard: () => undefined,
        onKeepPostcard: () => undefined,
      }),
    );

    expect(html).toContain('data-testid="phase4-postcard-stamp-picker"');
    for (const id of INK_SEAL_IDS) {
      expect(html, `missing seal button in picker: ${id}`).toContain(`data-testid="phase4-stamp-seal-${id}"`);
    }
    for (const glyph of ['慶州', '安東', '濟州', '初墨', '月休', '再會']) {
      expect(html, `missing 7~12 glyph in picker: ${glyph}`).toContain(glyph);
    }
  });

  it('M-1: 1e16 / MAX_SAFE_INTEGER 등 Invalid Date 초거대 타임스탬프를 sanitize/evaluate/stamp 3곳 모두 차단하고 maxExistingTs 영구 전염 0%를 보장한다', () => {
    expect(isSafeSealEpochMs(1e16)).toBe(false);
    expect(isSafeSealEpochMs(Number.MAX_SAFE_INTEGER)).toBe(false);
    expect(isSafeSealEpochMs(MAX_SAFE_SEAL_EPOCH_MS + 1)).toBe(false);
    expect(isSafeSealEpochMs(MAX_SAFE_SEAL_EPOCH_MS)).toBe(true);

    const poisoned = sanitizeInkSealState({
      v: 1,
      unlockedAtById: {
        seal_season_first_breeze: 1e16,
        seal_tea_first_cup: Number.MAX_SAFE_INTEGER,
      },
      postcardStamps: {
        gyeongju_pc_1: {
          sealId: 'seal_season_first_breeze',
          corner: 'bottom-right',
          stampedAtMs: 1e16,
        },
      },
    });
    expect(poisoned.unlockedAtById.seal_season_first_breeze).toBeUndefined();
    expect(poisoned.unlockedAtById.seal_tea_first_cup).toBeUndefined();
    expect(poisoned.postcardStamps.gyeongju_pc_1).toBeUndefined();

    // 미정화 상태에 1e16이 들어 있더라도 evaluateInkSealUnlocks에서 maxExistingTs 영구 전염 0%
    const normalNow = kstMs(2026, 12, 30, 15, 0);
    const evaluated = evaluateInkSealUnlocks(
      {
        ...createInitialInkSealState(),
        unlockedAtById: { seal_season_first_breeze: 1e16 },
      },
      { totalRefreshments: 1 },
      normalNow,
    );
    expect(evaluated.nextState.unlockedAtById.seal_tea_first_cup).toBe(normalNow);
    expect(Number.isFinite(new Date(evaluated.nextState.unlockedAtById.seal_tea_first_cup!).getTime())).toBe(true);

    // evaluateInkSealUnlocks 자체에 1e16 주입 시 fail-closed 거부
    const badEval = evaluateInkSealUnlocks(createInitialInkSealState(), { maruVisited: true }, 1e16);
    expect(badEval.newlyUnlockedIds).toEqual([]);
    expect(badEval.unlockedCount).toBe(0);

    // stampPostcardCorner에 1e16 주입 시 invalid_timestamp 거부
    let st = createInitialPhase1RaisingState();
    st = reducePhase1Raising(st, { type: 'enterMaru', nowMs: normalNow, tzOffsetMin: 540 }).state;
    st = reducePhase1Raising(st, {
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: normalNow,
    }).state;
    st = reducePhase1Raising(st, { type: 'claimOuting', nowMs: normalNow + OUTING_DURATION_MS }).state;

    const badStamp = stampPostcardCorner({
      sealState: st.inkSeals,
      archive: st.outingArchive,
      postcardId: 'gyeongju_pc_1',
      sealId: 'seal_outing_gyeongju',
      nowMs: 1e16,
    });
    expect(badStamp.ok).toBe(false);
    if (!badStamp.ok) expect(badStamp.reason).toBe('invalid_timestamp');
  });

  it('M-2: 야간 직행(night_ritual) 시 enterMaru 오발동 차단 · night_slumber 진입당 1회 가드 · 初墨 알림이 月休에 덮어써지지 않고 순차 보존된다', () => {
    // 1) view !== 'maru'면 enterMaru 미발동, 같은 날+같은 날씨 재평가 차단(60초 폭주 0건)
    expect(
      shouldDispatchMaruEntry({
        view: 'night_ritual',
        dayKey: 20817,
        weather: 'clear',
        lastEvaluatedKey: null,
      }),
    ).toBeNull();
    const firstKey = shouldDispatchMaruEntry({
      view: 'maru',
      dayKey: 20817,
      weather: 'clear',
      lastEvaluatedKey: null,
    });
    expect(firstKey).toBe('20817:clear');
    expect(
      shouldDispatchMaruEntry({
        view: 'maru',
        dayKey: 20817,
        weather: 'clear',
        lastEvaluatedKey: firstKey,
      }),
    ).toBeNull();

    // 2) night_slumber 진입당 1회만 허용 (60초 경과해도 추가 기록 0건)
    expect(shouldDispatchNightSlumber({ view: 'maru', recordedForCurrentEntry: false })).toBe(false);
    expect(shouldDispatchNightSlumber({ view: 'night_slumber', recordedForCurrentEntry: false })).toBe(true);
    expect(shouldDispatchNightSlumber({ view: 'night_slumber', recordedForCurrentEntry: true })).toBe(false);

    // 3) 첫 밤 기록(初墨) 직후 night_slumber(月休) 진입 시 初墨 알림이 덮어써지지 않고 순차 대기열로 보존된다
    const nightNow = kstMs(2026, 12, 30, 22, 0);
    let st = createInitialPhase1RaisingState();
    st = reducePhase1Raising(st, { type: 'recordNightWarmth', nowMs: nightNow, tzOffsetMin: 540 }).state;
    expect(st.inkSeals.lastUnlockedSealId).toBe('seal_night_first_ink');

    st = reducePhase1Raising(st, { type: 'recordNightSlumber', nowMs: nightNow + 1000, tzOffsetMin: 540 }).state;
    expect(st.inkSeals.unlockedAtById.seal_night_quiet_slumber).toBeDefined();
    // 初墨 알림이 먼저 보존되고, 닫으면 다음으로 月休가 노출된다
    expect(st.inkSeals.lastUnlockedSealId).toBe('seal_night_first_ink');
    expect(st.inkSeals.pendingNoticeSealIds).toEqual(['seal_night_first_ink', 'seal_night_quiet_slumber']);

    st = reducePhase1Raising(st, { type: 'dismissSealNotice' }).state;
    expect(st.inkSeals.lastUnlockedSealId).toBe('seal_night_quiet_slumber');
    st = reducePhase1Raising(st, { type: 'dismissSealNotice' }).state;
    expect(st.inkSeals.lastUnlockedSealId).toBeNull();
  });

  it('M-3: 선택기 펼침(stampPickerOpen=true) 시 하단 모서리 낙관이 bottomArea 위(zIndex:7)로 동적 이동해 0px 가림 + 낙관 지우기 동작', () => {
    const collapsed = computeCornerStampPlacement({
      corner: 'bottom-right',
      topOffset: 58,
      bottomOffset: 38,
      bottomAreaHeight: 0,
      stampPickerOpen: false,
    });
    const expanded = computeCornerStampPlacement({
      corner: 'bottom-right',
      topOffset: 58,
      bottomOffset: 38,
      bottomAreaHeight: 340,
      stampPickerOpen: true,
    });
    expect(expanded.bottom).toBeGreaterThan(collapsed.bottom!);
    expect(expanded.bottom).toBeGreaterThanOrEqual(38 + 340 + 12);

    setLanguagePref('ko');
    const html = renderToStaticMarkup(
      React.createElement(OutingReturnPostcardView, {
        receipt: null,
        fallbackDestinationId: 'gyeongju',
        locale: 'ko',
        initialStampPickerOpen: true,
        appliedSeal: {
          sealId: 'seal_outing_gyeongju',
          glyph: '慶州',
          title: '경주 연못 낙관',
          pigmentHex: '#B43A28',
          corner: 'bottom-right',
          stampLine: '낙관 · 慶州 경주 연못 낙관',
        },
        unlockedSeals: INK_SEALS_LIST,
        onStampPostcard: () => undefined,
        onClearPostcardStamp: () => undefined,
        onSharePostcard: () => undefined,
        onKeepPostcard: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="phase4-postcard-corner-stamp"');
    expect(html).toContain('data-z-index="7"');
    expect(html).toContain('data-testid="phase4-postcard-stamp-clear-btn"');

    // clearPostcardStamp 단위 검증
    const nowMs = kstMs(2026, 12, 30, 15, 0);
    let st = createInitialPhase1RaisingState();
    st = reducePhase1Raising(st, {
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs,
    }).state;
    st = reducePhase1Raising(st, { type: 'claimOuting', nowMs: nowMs + OUTING_DURATION_MS }).state;
    st = reducePhase1Raising(st, {
      type: 'stampPostcard',
      postcardId: 'gyeongju_pc_1',
      sealId: 'seal_outing_gyeongju',
      corner: 'bottom-right',
      nowMs: nowMs + OUTING_DURATION_MS + 1000,
    }).state;
    expect(st.inkSeals.postcardStamps.gyeongju_pc_1).toBeDefined();
    const cleared = clearPostcardStamp(st.inkSeals, 'gyeongju_pc_1');
    expect(cleared.postcardStamps.gyeongju_pc_1).toBeUndefined();
  });

  it('L-1: Day 1에 외출(departOuting/claimOuting)만 수행한 뒤 5일 후 마루 귀환해도 lastActiveDayKey 단조 갱신으로 再會 낙관이 정상 해금된다', () => {
    const day1 = kstMs(2026, 12, 30, 10, 0);
    let st = createInitialPhase1RaisingState();
    st = reducePhase1Raising(st, {
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: day1,
      tzOffsetMin: 540,
    }).state;
    expect(st.lastActiveDayKey).not.toBeNull();
    st = reducePhase1Raising(st, {
      type: 'claimOuting',
      nowMs: day1 + OUTING_DURATION_MS,
      tzOffsetMin: 540,
    }).state;
    expect(st.inkSeals.unlockedAtById.seal_return_unhurried).toBeUndefined();

    // 5일 후 마루 귀환
    st = reducePhase1Raising(st, {
      type: 'enterMaru',
      nowMs: day1 + 5 * DAY_MS,
      tzOffsetMin: 540,
    }).state;
    expect(st.inkSeals.unlockedAtById.seal_return_unhurried).toBeDefined();
  });

  it('L-2: 엽서 낙관 찍기 햅틱은 BojagiOutingView(seal_stamp) 1회로 단일화되어 GameApp 이중 triggerHaptic을 유발하지 않는다', () => {
    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    const stampHandlerMatch = /handlePhase4StampPostcard[\s\S]{0,220}\}, \[\]\);/.exec(gameAppSrc);
    expect(stampHandlerMatch).not.toBeNull();
    expect(stampHandlerMatch![0]).not.toContain('triggerHaptic(');
  });
});
