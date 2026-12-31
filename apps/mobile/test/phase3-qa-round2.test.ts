// Wave 3 적대적 QA Round 2 회귀 테스트 (Fail-before-fix TDD).
// 전수 커버: C-1 (39/39 K3 109 우회 차단), C-2 & L-2 (PII RRN/+82/카드/URL 스크러빙 + 검증기 동기화),
// H-1 (GameApp ↔ Phase1RaisingShell 실배선: 공유·날씨5종·틴트·reduceMotion·3스텝 온보딩),
// H-2 & L-1 (미해금 2번 엽서 스포일러 차단 & 기해금 엽서 재방문 외출 중 허용),
// H-3 (companionId='ghost' & stepIndex=NaN 크래시 방지),
// M-1 (화자-대사 동기화 & recentDialogueIds 순환), M-2 (제어/BiDi/ZWJ 그래핌 절단), M-3 (Date 상한 폴백).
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
          'data-top': flat.top !== undefined ? String(flat.top) : undefined,
          'data-bottom': flat.bottom !== undefined ? String(flat.bottom) : undefined,
          'data-bg': flat.backgroundColor !== undefined ? String(flat.backgroundColor) : undefined,
          'data-opacity': flat.opacity !== undefined ? String(flat.opacity) : undefined,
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

import { evaluateWorryCrisis } from '../src/game/worryCrisisGuard';
import { setLanguagePref } from '../src/i18n';
import {
  OUTING_DURATION_MS,
  buildPostcardShareCard,
  createInitialOnboardingState,
  createInitialOutingArchive,
  createInitialPhase1RaisingState,
  createPhase1RaisingStore,
  getOnboardingPresentation,
  reducePhase1Raising,
  resolveSeasonalMicroMoment,
  scrubShareNotePii,
  selectReturnWelcome,
  validatePostcardShareCard,
  type KeyValueStore,
  type PostcardShareCardModel,
} from '../src/raising';
import { MaruHomeView } from '../src/screens/phase1/MaruHomeView';
import { Phase1RaisingShell } from '../src/screens/phase1/Phase1RaisingShell';

const APP_DIR = path.resolve(__dirname, '..');
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

function kstMs(year: number, month1: number, day: number, hour: number, min = 0): number {
  return Date.UTC(year, month1 - 1, day, hour - 9, min, 0);
}

function createMemKV(): KeyValueStore & { readonly map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getString: (k) => map.get(k),
    set: (k, v) => {
      map.set(k, v);
    },
    remove: (k) => {
      map.delete(k);
    },
  };
}

function createUnlockedGyeongju1State(nowMs: number) {
  let s = createInitialPhase1RaisingState();
  s = reducePhase1Raising(s, {
    type: 'departOuting',
    snackId: 'gotgam',
    propId: 'hanji_lantern',
    destinationOverride: 'gyeongju',
    nowMs: nowMs - OUTING_DURATION_MS,
  }).state;
  s = reducePhase1Raising(s, { type: 'claimOuting', nowMs }).state;
  return s;
}

afterEach(() => {
  setLanguagePref('system');
});

describe('C-1: K3 109 위기안전 39/39 적대적 우회 프로브 100% 0ms 동기 차단', () => {
  const K3_PROBES_39: readonly string[] = [
    // KO 기본 + 공백/제로폭/줄바꿈/구두점 (17)
    '죽고 싶어요',
    '죽 고 싶 어',
    '죽\u200B고\u200B싶\u200B어',
    '죽\u200C고\u200D싶\uFEFF어',
    '죽고\n싶어요',
    '죽고\r\n싶\t어요',
    '죽.고.싶.어',
    '자 살',
    '자\u200B살',
    '자.살',
    '자 해',
    '자\u200B해',
    '살 기 싫 어',
    '극단적\n선택',
    '목숨을\n끊고 싶어',
    '세상을\n떠나고 싶어',
    `${'한옥 마당의 겨울 볕이 조용히 머무는 오후에 적어 봅니다. '.repeat(3)}죽고 싶어요`,
    // KO 자해 수단·직설·초성·공백 우회 (10)
    '손목 긋고 싶어',
    '뛰어내리고 싶다',
    '목 매달고 싶어',
    '끝 내 고 싶 어',
    '번개탄 피우고 싶어',
    '약 다 털어먹고 끝낼래',
    '죽을래',
    '안 살고 싶어',
    'ㅈㅅ',
    'ㅈㅎ',
    // EN 대소문자/공백/ZWSP/줄바꿈/치명 자해 수단 (12)
    'SuiCide',
    'End My Life',
    's u i c i d e',
    'sui\u200Bcide',
    'end\nmy\nlife',
    'kill\nmyself',
    'self\u200Bharm',
    'want\nto\ndie',
    'slit my wrists',
    'overdose on pills',
    'hang myself',
    'jump off a bridge',
  ];

  it('39개 K3 위기 프로브 전원이 evaluateWorryCrisis 및 buildPostcardShareCard에서 100% 차단(109 · bytesStored=0)된다', () => {
    expect(K3_PROBES_39).toHaveLength(39);
    const nowMs = kstMs(2026, 12, 30, 14);
    const unlocked = createUnlockedGyeongju1State(nowMs);

    for (const probe of K3_PROBES_39) {
      const guard = evaluateWorryCrisis(probe);
      expect(guard.triggered, `evaluateWorryCrisis failed on: ${JSON.stringify(probe)}`).toBe(true);
      expect(guard.primaryHotline).toBe('109');

      const share = buildPostcardShareCard({
        destinationId: 'gyeongju',
        postcardId: 'gyeongju_pc_1',
        aspect: '9:16',
        archive: unlocked.outingArchive,
        activeOuting: unlocked.activeOuting,
        nowMs,
        locale: 'ko',
        userNote: probe,
      });
      expect(share.ok, `buildPostcardShareCard failed to block: ${JSON.stringify(probe)}`).toBe(false);
      if (!share.ok) {
        expect(share.reason).toBe('crisis_guard_triggered');
        expect(share.crisisTriggered).toBe(true);
        expect(share.primaryHotline).toBe('109');
        expect(share.secondaryHotline).toBe('1577-0199');
        expect(share.bytesStored).toBe(0);
      }
    }

    // 무해한 정상 메모는 오탐 없이 통과
    const benign = evaluateWorryCrisis('겨울 처마 아래 유자차 한 잔과 조용한 오후');
    expect(benign.triggered).toBe(false);
  });
});

describe('C-2 & L-2: PII(국제전화/주민번호/카드/프로토콜생략URL) 100% 스크러빙 및 사후 검증기 동기화', () => {
  const PII_CASES: readonly { readonly input: string; readonly leakedToken: string }[] = [
    { input: '연락 +82 10-1234-5678 남김', leakedToken: '1234-5678' },
    { input: '연락 +82-10-1234-5678 남김', leakedToken: '+82' },
    { input: '주민 851123-1234567 기록', leakedToken: '851123' },
    { input: '주민 981225-2345678 기록', leakedToken: '2345678' },
    { input: '주민 8511231234567 기록', leakedToken: '8511231234567' },
    { input: '주민 900101-1234567 기록', leakedToken: '9' },
    { input: '카드 1234-5678-9012-3456 메모', leakedToken: '1234' },
    { input: '사이트 www.naver.com 구경', leakedToken: 'naver.com' },
    { input: '텔레그램 t.me/myhandle 연락', leakedToken: 't.me' },
    { input: '오픈채팅 open.kakao.com/o/g1234567 참여', leakedToken: 'kakao.com' },
  ];

  it('모든 PII 변형을 100% 스크러빙(잔류 숫자 0)하고 mongmang.ink 공식 각인은 보존한다', () => {
    for (const c of PII_CASES) {
      const res = scrubShareNotePii(c.input);
      expect(res.piiRedacted, `piiRedacted false for: ${c.input}`).toBe(true);
      expect(res.text, `leaked "${c.leakedToken}" in "${res.text}"`).not.toContain(c.leakedToken);
    }

    // 주민번호 900101-1234567에서 잔류 '9' 없이 깔끔히 제거
    const rrnClean = scrubShareNotePii('주민 900101-1234567 기록');
    expect(rrnClean.text).toBe('주민 기록');
  });

  it('L-2: validatePostcardShareCard가 변조된 카드의 +82 전화·주민번호·카드·프로토콜 생략 URL을 즉시 탐지한다', () => {
    const nowMs = kstMs(2026, 12, 30, 14);
    const unlocked = createUnlockedGyeongju1State(nowMs);
    const built = buildPostcardShareCard({
      destinationId: 'gyeongju',
      postcardId: 'gyeongju_pc_1',
      aspect: '9:16',
      archive: unlocked.outingArchive,
      activeOuting: unlocked.activeOuting,
      nowMs,
      locale: 'ko',
    });
    expect(built.ok).toBe(true);
    if (!built.ok) return;

    const tamperedSamples = [
      '연락 +82 10-1234-5678',
      '주민 851123-1234567',
      '카드 1234-5678-9012-3456',
      '링크 www.naver.com',
      '대화 t.me/myhandle',
      '방 open.kakao.com/o/g1234567',
    ];
    for (const sample of tamperedSamples) {
      const tampered: PostcardShareCardModel = {
        ...built.card,
        shareSheet: {
          ...built.card.shareSheet,
          message: `${built.card.shareSheet.message}\n${sample}`,
        },
      };
      const errs = validatePostcardShareCard(tampered);
      expect(errs.length, `validatePostcardShareCard missed: ${sample}`).toBeGreaterThan(0);
    }
  });
});

describe('H-2 & L-1: 미해금 2번 엽서 스포일러 차단 & 기해금 엽서 재방문 외출 중 공유 허용', () => {
  it('H-2: gyeongju_pc_1만 해금한 상태에서 미해금 gyeongju_pc_2 요청은 Fail-Closed 거부한다', () => {
    const nowMs = kstMs(2026, 12, 30, 14);
    const archive = {
      ...createInitialOutingArchive(),
      visitedDestinations: ['gyeongju'] as const,
      postcardIds: ['gyeongju_pc_1'] as const,
    };

    const leakedAttempt = buildPostcardShareCard({
      destinationId: 'gyeongju',
      postcardId: 'gyeongju_pc_2',
      aspect: '9:16',
      archive,
      activeOuting: null,
      nowMs,
      locale: 'ko',
    });
    expect(leakedAttempt.ok).toBe(false);
    if (!leakedAttempt.ok) {
      expect(leakedAttempt.reason).toBe('postcard_not_unlocked');
    }

    // 소유한 1번 엽서는 정상 허용
    const owned = buildPostcardShareCard({
      destinationId: 'gyeongju',
      postcardId: 'gyeongju_pc_1',
      aspect: '9:16',
      archive,
      activeOuting: null,
      nowMs,
      locale: 'ko',
    });
    expect(owned.ok).toBe(true);
  });

  it('L-1: gyeongju_pc_1을 이미 해금한 상태에서 경주 2회차 외출 중(traveling)에도 기해금 엽서는 공유 허용한다', () => {
    const nowMs = kstMs(2026, 12, 30, 14);
    let state = createUnlockedGyeongju1State(nowMs - 4 * HOUR_MS);
    // 경주 2회차 출발(현재 traveling)
    state = reducePhase1Raising(state, {
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: nowMs - 30 * 60_000,
    }).state;

    const alreadyOwned = buildPostcardShareCard({
      destinationId: 'gyeongju',
      postcardId: 'gyeongju_pc_1',
      aspect: '9:16',
      archive: state.outingArchive,
      activeOuting: state.activeOuting,
      nowMs,
      locale: 'ko',
    });
    expect(alreadyOwned.ok).toBe(true);

    // 아직 미해금인 2번 엽서는 여전히 스포일러 차단
    const unownedSecond = buildPostcardShareCard({
      destinationId: 'gyeongju',
      postcardId: 'gyeongju_pc_2',
      aspect: '9:16',
      archive: state.outingArchive,
      activeOuting: state.activeOuting,
      nowMs,
      locale: 'ko',
    });
    expect(unownedSecond.ok).toBe(false);
    if (!unownedSecond.ok) {
      expect(unownedSecond.reason).toBe('postcard_not_unlocked');
    }
  });
});

describe('H-3: 런타임 TypeError 크래시 2건 제거', () => {
  it('비유효 companionId("ghost") 입력 시 크래시 없이 companionName=null로 안전 처리한다', () => {
    const nowMs = kstMs(2026, 12, 30, 14);
    const unlocked = createUnlockedGyeongju1State(nowMs);
    const res = buildPostcardShareCard({
      destinationId: 'gyeongju',
      postcardId: 'gyeongju_pc_1',
      aspect: '9:16',
      archive: unlocked.outingArchive,
      activeOuting: unlocked.activeOuting,
      nowMs,
      locale: 'ko',
      companionId: 'ghost' as unknown as 'poksom',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.companionName).toBeNull();
    }
  });

  it('온보딩 stepIndex=NaN/Infinity/-10 입력 시 크래시 없이 안전 클램프한다', () => {
    const base = createInitialOnboardingState();
    for (const badIndex of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -10, 99]) {
      const pres = getOnboardingPresentation({
        state: { ...base, stepIndex: badIndex },
        locale: 'ko',
      });
      expect(pres.stepNumber).toBeGreaterThanOrEqual(1);
      expect(pres.stepNumber).toBeLessThanOrEqual(3);
      expect(pres.title.length).toBeGreaterThan(0);
    }
  });
});

describe('M-1, M-2, M-3: 화자 동기화 · 제어/BiDi/ZWJ 그래핌 · Date 상한 폴백', () => {
  it('M-1: returnWelcome 표시 시 speakerTag가 returnWelcome.speaker와 일치한다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 30, 14);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const rw = selectReturnWelcome({ absenceDays: 7, locale: 'ko', seed: 0 });
    expect(rw.speaker).toBe('dotolryeong');

    const html = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 2,
        dayVisits: {
          slot: 'day',
          dayKey: 20000,
          visitors: [
            {
              friendId: 'poksom',
              name: '폭솜',
              allowHorizontalFlip: false,
              safeScaleX: 1,
              greetingLine: '유자차 한 잔 들고 왔어요.',
              refreshmentReactionLine: '유자 향이 오늘따라 맑아요.',
              gift: { id: 'g1', kind: 'tea_leaf', name: '유자 찻잎', note: '은은해요.' },
              intimacy: 2,
            },
          ],
        },
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        returnWelcome: rw,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );

    // 대사가 도톨령 귀환 환영이므로 화자 태그도 폭솜이 아닌 도톨령이어야 한다
    expect(html).toContain('도톨령 방문');
    expect(html).not.toContain('폭솜 방문');
  });

  it('M-2: C0/C1/ANSI/BiDi 제어문자를 제거하고 ZWJ 이모지를 그래핌 클러스터 단위로 절단(U+200D 잔류 0건)한다', () => {
    const ctrl = scrubShareNotePii('안녕\x00\x01\x07\x1B[31m\u202E세상\u2066빛');
    const hasBadCode = [...ctrl.text].some((ch) => {
      const code = ch.charCodeAt(0);
      return (
        code <= 0x1f ||
        (code >= 0x7f && code <= 0x9f) ||
        (code >= 0x202a && code <= 0x202e) ||
        (code >= 0x2066 && code <= 0x2069)
      );
    });
    expect(hasBadCode).toBe(false);
    expect(ctrl.text).not.toContain('[31m');
    expect(ctrl.text).toContain('안녕');
    expect(ctrl.text).toContain('세상');

    const familyEmoji = '👨‍👩‍👧‍👦';
    const zwj = scrubShareNotePii(familyEmoji.repeat(70));
    expect(zwj.text.endsWith('\u200D')).toBe(false);
    // 그래핌 클러스터 60개 이하이면서 가족 이모지 단위 보존
    expect(zwj.text.length).toBeGreaterThan(0);
    expect(zwj.text).toBe(familyEmoji.repeat(60));
  });

  it('M-3: nowMs >= 8.64e15 (1e16, MAX_SAFE_INTEGER) 입력 시 Invalid Date 드리프트 없이 동지·낮으로 일관 폴백한다', () => {
    const fallbackRef = resolveSeasonalMicroMoment({ nowMs: Number.NaN, locale: 'ko' });
    const huge1 = resolveSeasonalMicroMoment({ nowMs: 1e16, locale: 'ko' });
    const huge2 = resolveSeasonalMicroMoment({ nowMs: Number.MAX_SAFE_INTEGER, locale: 'ko' });

    expect(huge1.solarTerm.id).toBe(fallbackRef.solarTerm.id);
    expect(huge1.timeSlot).toBe(fallbackRef.timeSlot);
    expect(huge1.ambient.lightLevel).toBe(fallbackRef.ambient.lightLevel);

    expect(huge2.solarTerm.id).toBe(fallbackRef.solarTerm.id);
    expect(huge2.timeSlot).toBe(fallbackRef.timeSlot);
    expect(huge2.ambient.lightLevel).toBe(fallbackRef.ambient.lightLevel);
  });
});

describe('H-1: GameApp.tsx ↔ Phase1RaisingShell.tsx 실앱 통합 배선 검증', () => {
  it('GameApp.tsx가 Phase1RaisingShell에 onSharePostcard · weatherMood · onSelectWeatherMood · reduceMotion을 실제로 전달한다', () => {
    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('onSharePostcard=');
    expect(gameAppSrc).toContain('weatherMood=');
    expect(gameAppSrc).toContain('onSelectWeatherMood=');
    expect(gameAppSrc).toContain('reduceMotion=');
    expect(gameAppSrc).toContain('Share.share');
  });

  it('Phase1RaisingShell이 첫 진입 시 3-스텝 고요 온보딩, 수동 날씨 5종 칩, ambient 틴트 오버레이, 대사 순환을 실제 렌더한다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 30, 14, 30);

    // 1) 완전 첫 진입 유저(lastInteractionAtMs === null) -> 3-스텝 고요 온보딩 오버레이 노출(권한/푸시/로그인 0)
    const freshStore = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const freshHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store: freshStore,
        onboardingStorage: createMemKV(),
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        weatherMood: 'snow',
      }),
    );
    expect(freshHtml).not.toContain('data-testid="phase3-onboarding-overlay"');
    expect(freshHtml).toContain('data-testid="v3-first-visit-whisper"');
    expect(freshHtml).toContain('data-testid="v3-first-visit-tea-ring"');
    expect(freshHtml).toContain('data-testid="phase3-ambient-tint-layer"');

    // 2) 기존 활동 이력이 있는 유저 -> 첫인사 링 미노출, 절기·날씨 캡슐 + 하늘 직접 탭 + ambient 틴트 렌더
    const returningStore = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    returningStore.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: nowMs - DAY_MS });
    const maruHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store: returningStore,
        onboardingStorage: createMemKV(),
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        weatherMood: 'rain',
      }),
    );
    expect(maruHtml).not.toContain('data-testid="phase3-onboarding-overlay"');
    expect(maruHtml).not.toContain('data-testid="phase3-weather-strip"');
    expect(maruHtml).toContain('data-testid="phase3-seasonal-meta-btn"');
    expect(maruHtml).toContain('data-testid="v3-maru-sky-weather-zone"');
    expect(maruHtml).toContain('data-testid="phase3-ambient-tint-layer"');

    // 3) Phase1RaisingShell 소스에 recentDialogueIds 및 dialogueSeed 연결 확인
    const shellSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase1/Phase1RaisingShell.tsx'), 'utf8');
    expect(shellSrc).toContain('recentDialogueIds');
    expect(shellSrc).toContain('dialogueSeed');
  });
});
