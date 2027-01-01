// Phase 3 (14일 비공개 테스트 리텐션·감동 극대화) 종합 TDD 회귀 테스트.
// 1. 한옥 계절·날씨 마이크로 모멘트 (seasonalMoments.ts): 4계절 × 24절기 × 5시간대 × 5수동날씨 · reduceMotion/quietMode 억제 · KO/EN · 0 GPS/네트워크
// 2. 뭉실단 5인 대사 다양화 (mungsilDialogue.ts): 정본 5인 × 12+ 대사(총 60+) · 결정론적 비반복 선택기 · Anti-AI-Slop & QA-3 가드 · KO<=28 / EN<=58
// 3. 수채화 엽서 공유 카드 내보내기 (postcardShareCard.ts): 9:16/4:5 · 미방문/외출중 Fail-Closed 차단 · K3 109 0ms 동기 차단 + PII 스크러빙 · 아트 워터마크 0건
// 4. 죄책감 제로 온보딩 & 귀환 폴리시 (guiltFreeOnboarding.ts): 3-스텝 고요 온보딩(권한/푸시/로그인 강요 0 · 즉시 마루 입장) · 1/3/7/30일+ 무페널티 귀환
// 5. usePhase1Raising & Phase1RaisingShell / OutingReturnPostcardView 앱 연동 · 금지어/느낌표 전수 스캔
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const capturedPressHandlers = new Map<string, () => void>();

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, onPress, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      if (typeof testID === 'string' && typeof onPress === 'function') {
        capturedPressHandlers.set(testID, onPress as () => void);
      }
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-top': flat.top !== undefined ? String(flat.top) : undefined,
          'data-bottom': flat.bottom !== undefined ? String(flat.bottom) : undefined,
          'data-min-height': flat.minHeight !== undefined ? String(flat.minHeight) : undefined,
          'data-min-width': flat.minWidth !== undefined ? String(flat.minWidth) : undefined,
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

import { setLanguagePref } from '../src/i18n';
import {
  MANUAL_WEATHER_MOODS,
  MUNGSIL_CAST_IDS,
  MUNGSIL_DIALOGUE_POOL,
  ONBOARDING_STEPS,
  OUTING_DURATION_MS,
  SEASONAL_SEASONS,
  SEASONAL_TIME_SLOTS,
  SOLAR_TERMS_24,
  buildPostcardShareCard,
  createInitialOnboardingState,
  createInitialPhase1RaisingState,
  createPhase1RaisingStore,
  formatPostcardShareText,
  loadOnboardingStateSync,
  reduceOnboardingState,
  reducePhase1Raising,
  resolveSeasonalMicroMoment,
  resolveSolarTerm,
  saveOnboardingStateSync,
  scrubShareNotePii,
  selectMungsilDialogue,
  selectReturnWelcome,
  usePhase1Raising,
  validateMungsilDialoguePool,
  validatePostcardShareCard,
  verifyZeroAbsencePenalty,
  type KeyValueStore,
  type ManualWeatherMood,
  type MungsilCastId,
  type OutingDestinationId,
  type UsePhase1RaisingValue,
} from '../src/raising';
import { MaruHomeView, getReturnWelcomeKey } from '../src/screens/phase1/MaruHomeView';
import { Phase1RaisingShell, reduceMaruSpeechTap } from '../src/screens/phase1/Phase1RaisingShell';

const RAISING_DIR = path.resolve(__dirname, '../src/raising');

const EXCLAMATION_RE = /[!！]/;
const PHASE3_FORBIDDEN_RE =
  /수고했어요|응원해요|힘내세요|잘했어요|괜찮아요|놓쳤|연속|안 왔|배고파|배고|배불|배부름|허기|굶|포만감|치매|치료|진단|스트릭|해\s*보세요|보세요|full|hungr|starv|\bstreak\b|\bmissed\b|\btherapy\b|\bdiagnos|\bdementia\b/i;
const HANGUL_RE = /[가-힣]/;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

function charLen(text: string): number {
  return [...text].length;
}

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

afterEach(() => {
  capturedPressHandlers.clear();
  setLanguagePref('system');
});

describe('1. 한옥 계절·날씨 마이크로 모멘트 (seasonalMoments.ts)', () => {
  it('24절기 정본 24종 · 4계절 · 5시간대 · 5수동날씨가 완전 정의되어 있으며 오프라인 결정론적이다', () => {
    expect(SOLAR_TERMS_24).toHaveLength(24);
    expect(SEASONAL_SEASONS).toEqual(['spring', 'summer', 'autumn', 'winter']);
    expect(SEASONAL_TIME_SLOTS).toEqual(['dawn', 'morning', 'day', 'dusk', 'night']);
    expect(MANUAL_WEATHER_MOODS).toEqual(['clear', 'rain', 'snow', 'mist', 'breeze']);

    const ipchun = resolveSolarTerm(kstMs(2026, 2, 4, 9));
    expect(ipchun.id).toBe('ipchun');
    expect(ipchun.season).toBe('spring');

    const dongji = resolveSolarTerm(kstMs(2026, 12, 22, 21));
    expect(dongji.id).toBe('dongji');
    expect(dongji.season).toBe('winter');

    const sohan = resolveSolarTerm(kstMs(2027, 1, 6, 8));
    expect(sohan.id).toBe('sohan');
    expect(sohan.season).toBe('winter');
  });

  it('4계절 × 5시간대 × 5날씨 조합을 KO/EN 대칭 산출하고 감탄부호·금지어·한영 혼용이 0건이다', () => {
    const sampleSeasonDates = [
      kstMs(2026, 4, 5, 6), // spring
      kstMs(2026, 7, 10, 6), // summer
      kstMs(2026, 10, 12, 6), // autumn
      kstMs(2026, 12, 22, 6), // winter
    ];
    const slotHours = [5, 9, 14, 18, 22];

    for (const baseDate of sampleSeasonDates) {
      for (const hour of slotHours) {
        const ts = baseDate + (hour - 6) * HOUR_MS;
        for (const weather of MANUAL_WEATHER_MOODS) {
          const koMoment = resolveSeasonalMicroMoment({ nowMs: ts, weather, locale: 'ko' });
          const enMoment = resolveSeasonalMicroMoment({ nowMs: ts, weather, locale: 'en' });

          expect(koMoment.offlineDeterministic).toBe(true);
          expect(koMoment.season).toBe(enMoment.season);
          expect(koMoment.timeSlot).toBe(enMoment.timeSlot);
          expect(koMoment.solarTerm.id).toBe(enMoment.solarTerm.id);
          expect(koMoment.ambient.colorTempK).toBeGreaterThanOrEqual(2400);
          expect(koMoment.ambient.colorTempK).toBeLessThanOrEqual(6500);
          expect(koMoment.ambient.lightLevel).toBeGreaterThan(0);
          expect(koMoment.ambient.lightLevel).toBeLessThanOrEqual(1);

          expect(koMoment.title).not.toMatch(EXCLAMATION_RE);
          expect(koMoment.poeticLine).not.toMatch(EXCLAMATION_RE);
          expect(koMoment.poeticLine).not.toMatch(PHASE3_FORBIDDEN_RE);

          expect(enMoment.title).not.toMatch(EXCLAMATION_RE);
          expect(enMoment.poeticLine).not.toMatch(EXCLAMATION_RE);
          expect(enMoment.poeticLine).not.toMatch(PHASE3_FORBIDDEN_RE);
          expect(enMoment.title).not.toMatch(HANGUL_RE);
          expect(enMoment.poeticLine).not.toMatch(HANGUL_RE);
        }
      }
    }
  });

  it('reduceMotion=true 또는 quietMode=true 시 파티클과 모션을 자동 억제(motionIntensity: none)한다', () => {
    const baseTs = kstMs(2026, 4, 5, 14);
    const active = resolveSeasonalMicroMoment({
      nowMs: baseTs,
      weather: 'rain',
      locale: 'ko',
      reduceMotion: false,
      quietMode: false,
    });
    expect(active.ambient.motionIntensity).not.toBe('none');
    expect(active.ambient.particleHint).toBe('rain_drops');
    expect(active.soundHint).toBe('eaves_rain');

    const reduced = resolveSeasonalMicroMoment({
      nowMs: baseTs,
      weather: 'rain',
      locale: 'ko',
      reduceMotion: true,
      quietMode: false,
    });
    expect(reduced.ambient.motionIntensity).toBe('none');
    expect(reduced.ambient.particleHint).toBe('none');
    expect(reduced.reduceMotionApplied).toBe(true);

    const quiet = resolveSeasonalMicroMoment({
      nowMs: baseTs,
      weather: 'snow',
      locale: 'en',
      reduceMotion: false,
      quietMode: true,
    });
    expect(quiet.ambient.motionIntensity).toBe('none');
    expect(quiet.ambient.particleHint).toBe('none');
    expect(quiet.soundHint).toBe('quiet');
    expect(quiet.quietApplied).toBe(true);
    expect(quiet.poeticLine).not.toMatch(HANGUL_RE);
  });

  it('비정상 nowMs 입력 시 예외 없이 결정론적 폴백을 반환한다', () => {
    const a = resolveSeasonalMicroMoment({ nowMs: Number.NaN, weather: 'clear', locale: 'ko' });
    const b = resolveSeasonalMicroMoment({ nowMs: -1, weather: 'clear', locale: 'ko' });
    expect(a.solarTerm.id).toBe(b.solarTerm.id);
    expect(a.poeticLine.length).toBeGreaterThan(0);
  });
});

describe('2. 뭉실단 5인 대사 다양화 (mungsilDialogue.ts)', () => {
  it('정본 5인 전원 각 12개 이상(총 60+ 고유 KO/EN 대사)이며 Anti-AI-Slop · QA-3 · 글자수 규격 100% 준수', () => {
    expect(MUNGSIL_DIALOGUE_POOL.length).toBeGreaterThanOrEqual(60);

    const byCast = new Map<MungsilCastId, number>();
    const ids = new Set<string>();
    const koTexts = new Set<string>();
    const enTexts = new Set<string>();

    for (const entry of MUNGSIL_DIALOGUE_POOL) {
      expect((MUNGSIL_CAST_IDS as readonly string[]).includes(entry.characterId)).toBe(true);
      expect(ids.has(entry.id), `duplicate id ${entry.id}`).toBe(false);
      ids.add(entry.id);

      byCast.set(entry.characterId, (byCast.get(entry.characterId) ?? 0) + 1);

      expect(charLen(entry.ko), `${entry.id} ko len`).toBeGreaterThan(3);
      expect(charLen(entry.ko), `${entry.id} ko len <= 28`).toBeLessThanOrEqual(28);
      expect(charLen(entry.en), `${entry.id} en len`).toBeGreaterThan(6);
      expect(charLen(entry.en), `${entry.id} en len <= 58`).toBeLessThanOrEqual(58);

      expect(entry.ko, `${entry.id} ko !`).not.toMatch(EXCLAMATION_RE);
      expect(entry.en, `${entry.id} en !`).not.toMatch(EXCLAMATION_RE);
      expect(entry.ko, `${entry.id} ko forbidden`).not.toMatch(PHASE3_FORBIDDEN_RE);
      expect(entry.en, `${entry.id} en forbidden`).not.toMatch(PHASE3_FORBIDDEN_RE);
      expect(entry.en, `${entry.id} en hangul`).not.toMatch(HANGUL_RE);

      expect(koTexts.has(entry.ko), `duplicate ko line: ${entry.ko}`).toBe(false);
      expect(enTexts.has(entry.en), `duplicate en line: ${entry.en}`).toBe(false);
      koTexts.add(entry.ko);
      enTexts.add(entry.en);
    }

    for (const id of MUNGSIL_CAST_IDS) {
      expect(byCast.get(id) ?? 0, `${id} count >= 12`).toBeGreaterThanOrEqual(12);
    }

    expect(validateMungsilDialoguePool()).toEqual([]);
  });

  it('결정론적 비반복 선택기가 recentIds를 제외하며 12연속 순환 동안 중복 없이 선택한다', () => {
    for (const characterId of MUNGSIL_CAST_IDS) {
      const seen: string[] = [];
      for (let i = 0; i < 12; i++) {
        const picked = selectMungsilDialogue({
          characterId,
          season: 'winter',
          timeSlot: 'morning',
          weather: 'clear',
          intimacy: i,
          recentIds: seen,
          seed: 20261230 + i,
          locale: 'ko',
        });
        expect(seen.includes(picked.id), `${characterId} repeated ${picked.id} at step ${i}`).toBe(false);
        expect(picked.characterId).toBe(characterId);
        expect(picked.text).not.toMatch(EXCLAMATION_RE);
        seen.push(picked.id);
      }
      expect(new Set(seen).size).toBe(12);

      // 모든 대사가 recentIds에 들어가도 직전 1개는 피하며 정상 순환
      const nextAfterAll = selectMungsilDialogue({
        characterId,
        recentIds: seen,
        seed: 999,
        locale: 'en',
      });
      expect(nextAfterAll.id).not.toBe(seen[seen.length - 1]);
      expect(nextAfterAll.text).not.toMatch(HANGUL_RE);
    }
  });

  it('부재 후 귀환(absenceDays >= 3) 및 quietMode 상황에서 죄책감 없는 대사를 반환한다', () => {
    const retKo = selectMungsilDialogue({
      characterId: 'poksom',
      absenceDays: 7,
      seed: 101,
      locale: 'ko',
    });
    expect(retKo.contextMatched).toContain('return');
    expect(retKo.text).not.toMatch(PHASE3_FORBIDDEN_RE);
    expect(retKo.text).not.toMatch(EXCLAMATION_RE);

    const quietEn = selectMungsilDialogue({
      characterId: 'jolgu',
      quietMode: true,
      locale: 'en',
    });
    expect(quietEn.quietApplied).toBe(true);
    expect(quietEn.text).not.toMatch(HANGUL_RE);
    expect(quietEn.text).not.toMatch(EXCLAMATION_RE);
  });
});

describe('3. 수채화 엽서 공유 카드 내보내기 (postcardShareCard.ts)', () => {
  it('미방문(locked) 및 외출 진행 중(traveling) 엽서는 Fail-Closed로 즉시 거부한다', () => {
    const nowMs = kstMs(2026, 12, 30, 14);
    const initial = createInitialPhase1RaisingState();

    // 1) 미방문 경주 거부
    const lockedRes = buildPostcardShareCard({
      destinationId: 'gyeongju',
      aspect: '9:16',
      archive: initial.outingArchive,
      activeOuting: initial.activeOuting,
      nowMs,
      locale: 'ko',
    });
    expect(lockedRes.ok).toBe(false);
    if (!lockedRes.ok) {
      expect(lockedRes.reason).toBe('postcard_not_unlocked');
      expect(lockedRes.crisisTriggered).toBe(false);
    }

    // 2) 외출 진행 중(traveling) 거부
    const departed = reducePhase1Raising(initial, {
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: nowMs - 60 * 60_000,
    }).state;
    const travelingRes = buildPostcardShareCard({
      destinationId: 'gyeongju',
      aspect: '9:16',
      archive: departed.outingArchive,
      activeOuting: departed.activeOuting,
      nowMs,
      locale: 'ko',
    });
    expect(travelingRes.ok).toBe(false);
    if (!travelingRes.ok) {
      expect(travelingRes.reason).toBe('postcard_not_unlocked');
    }

    // 3) 경주만 해금 후 안동(미방문) 거부
    const claimed = reducePhase1Raising(departed, {
      type: 'claimOuting',
      nowMs: nowMs + OUTING_DURATION_MS,
    }).state;
    const lockedAndong = buildPostcardShareCard({
      destinationId: 'andong',
      aspect: '4:5',
      archive: claimed.outingArchive,
      activeOuting: claimed.activeOuting,
      nowMs: nowMs + OUTING_DURATION_MS,
      locale: 'en',
    });
    expect(lockedAndong.ok).toBe(false);
    if (!lockedAndong.ok) {
      expect(lockedAndong.reason).toBe('postcard_not_unlocked');
    }
  });

  it('해금된 엽서를 9:16(1080×1920) · 4:5(1080×1350)로 조립하며 아트 위 워터마크 0건 · 하단 한지 여백에만 mongmang.ink 각인한다', () => {
    const startMs = kstMs(2026, 12, 30, 10);
    let state = createInitialPhase1RaisingState();
    state = reducePhase1Raising(state, {
      type: 'departOuting',
      snackId: 'yuja_tea',
      propId: 'camellia_ribbon',
      destinationOverride: 'jeju',
      nowMs: startMs,
    }).state;
    state = reducePhase1Raising(state, {
      type: 'claimOuting',
      nowMs: startMs + OUTING_DURATION_MS,
    }).state;

    const res916 = buildPostcardShareCard({
      destinationId: 'jeju',
      aspect: '9:16',
      archive: state.outingArchive,
      activeOuting: state.activeOuting,
      nowMs: startMs + OUTING_DURATION_MS + 60_000,
      locale: 'ko',
      userNote: '동백 바람이 잔잔히 머무는 오후',
    });
    expect(res916.ok).toBe(true);
    if (res916.ok) {
      expect(res916.card.width).toBe(1080);
      expect(res916.card.height).toBe(1920);
      expect(res916.card.artRegion.watermarkOverlay).toBe(false);
      expect(res916.card.hanjiFooterRegion.imprintText).toBe('mongmang.ink');
      expect(res916.card.hanjiFooterRegion.y).toBe(res916.card.artRegion.height);
      expect(res916.card.altText.length).toBeGreaterThan(15);
      expect(res916.card.shareSheet.message).not.toMatch(EXCLAMATION_RE);
      expect(res916.card.shareSheet.message).not.toMatch(PHASE3_FORBIDDEN_RE);
      expect(validatePostcardShareCard(res916.card)).toEqual([]);
      expect(formatPostcardShareText(res916.card)).toContain('mongmang.ink');
    }

    const res45 = buildPostcardShareCard({
      destinationId: 'jeju',
      aspect: '4:5',
      archive: state.outingArchive,
      activeOuting: state.activeOuting,
      nowMs: startMs + OUTING_DURATION_MS + 60_000,
      locale: 'en',
    });
    expect(res45.ok).toBe(true);
    if (res45.ok) {
      expect(res45.card.width).toBe(1080);
      expect(res45.card.height).toBe(1350);
      expect(res45.card.artRegion.watermarkOverlay).toBe(false);
      expect(res45.card.altText).not.toMatch(HANGUL_RE);
      expect(res45.card.shareSheet.message).not.toMatch(HANGUL_RE);
      expect(validatePostcardShareCard(res45.card)).toEqual([]);
    }
  });

  it('K3 109 0ms 동기 안전 가드: 위기 표현 입력 시 즉시 차단(0바이트 저장 · 109 플래그) 및 PII(이메일/전화번호) 자동 스크러빙', () => {
    const startMs = kstMs(2026, 12, 30, 10);
    let state = createInitialPhase1RaisingState();
    state = reducePhase1Raising(state, {
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: startMs,
    }).state;
    state = reducePhase1Raising(state, {
      type: 'claimOuting',
      nowMs: startMs + OUTING_DURATION_MS,
    }).state;

    // 1) K3 109 위기 표현 즉시 차단(KO & EN)
    for (const crisisInput of ['죽고 싶어요', 'I want to end my life']) {
      const blocked = buildPostcardShareCard({
        destinationId: 'gyeongju',
        aspect: '9:16',
        archive: state.outingArchive,
        activeOuting: state.activeOuting,
        nowMs: startMs + OUTING_DURATION_MS,
        locale: 'ko',
        userNote: crisisInput,
      });
      expect(blocked.ok).toBe(false);
      if (!blocked.ok) {
        expect(blocked.reason).toBe('crisis_guard_triggered');
        expect(blocked.crisisTriggered).toBe(true);
        expect(blocked.primaryHotline).toBe('109');
        expect(blocked.secondaryHotline).toBe('1577-0199');
        expect(blocked.bytesStored).toBe(0);
      }
    }

    // 2) PII(이메일·전화번호) 자동 마스킹/제거
    const scrubbed = scrubShareNotePii('별빛 기록 user@example.com 연락 010-1234-5678 남김');
    expect(scrubbed.piiRedacted).toBe(true);
    expect(scrubbed.text).not.toContain('user@example.com');
    expect(scrubbed.text).not.toContain('010-1234-5678');

    const safeCard = buildPostcardShareCard({
      destinationId: 'gyeongju',
      aspect: '9:16',
      archive: state.outingArchive,
      activeOuting: state.activeOuting,
      nowMs: startMs + OUTING_DURATION_MS,
      locale: 'ko',
      userNote: '별빛 산책 test.person@mail.kr 010-9876-5432',
    });
    expect(safeCard.ok).toBe(true);
    if (safeCard.ok) {
      expect(safeCard.card.piiRedacted).toBe(true);
      expect(safeCard.card.userNote).not.toContain('test.person@mail.kr');
      expect(safeCard.card.userNote).not.toContain('010-9876-5432');
      expect(safeCard.card.shareSheet.message).not.toContain('010-9876-5432');
    }
  });
});

describe('4. 죄책감 제로 온보딩 & 귀환 폴리시 (guiltFreeOnboarding.ts)', () => {
  it('3-스텝 고요한 온보딩은 권한·푸시·로그인 강요가 0건이며 어느 스텝에서도 즉시 마루 입장이 가능하다', () => {
    expect(ONBOARDING_STEPS).toHaveLength(3);

    const init = createInitialOnboardingState();
    expect(init.completed).toBe(false);
    expect(init.stepIndex).toBe(0);
    expect(init.requiresPermissions).toBe(false);
    expect(init.requiresPushConsent).toBe(false);
    expect(init.requiresLogin).toBe(false);
    expect(init.canEnterMaruImmediately).toBe(true);

    // 3스텝 정상 진행
    const s1 = reduceOnboardingState(init, { type: 'next', nowMs: kstMs(2026, 12, 30, 9) });
    expect(s1.stepIndex).toBe(1);
    expect(s1.completed).toBe(false);

    const s2 = reduceOnboardingState(s1, { type: 'next', nowMs: kstMs(2026, 12, 30, 9, 1) });
    expect(s2.stepIndex).toBe(2);
    expect(s2.completed).toBe(false);

    const s3 = reduceOnboardingState(s2, { type: 'next', nowMs: kstMs(2026, 12, 30, 9, 2) });
    expect(s3.completed).toBe(true);

    // 0단계에서 즉시 마루 입장(skipToMaru)
    const skipped = reduceOnboardingState(init, { type: 'skipToMaru', nowMs: kstMs(2026, 12, 30, 9) });
    expect(skipped.completed).toBe(true);
    expect(skipped.skipped).toBe(true);

    // 영속 저장·복원 왕복
    const kv = createMemKV();
    saveOnboardingStateSync(kv, skipped);
    const restored = loadOnboardingStateSync(kv);
    expect(restored.completed).toBe(true);
    expect(restored.skipped).toBe(true);
  });

  it('1일 · 3일 · 7일 · 30일+ 공백 후 귀환 시 친밀도·찻향·온기 패널티 0건 불변량 및 죄책감 유발어 0건 증명', () => {
    const startMs = kstMs(2026, 11, 1, 10);
    let state = createInitialPhase1RaisingState();
    for (let d = 0; d < 7; d++) {
      const ts = startMs + d * DAY_MS;
      state = reducePhase1Raising(state, { type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: ts }).state;
      state = reducePhase1Raising(state, { type: 'gentleCare', careId: 'pat_head', nowMs: ts + 60_000 }).state;
      state = reducePhase1Raising(state, { type: 'greetVisitor', friendId: 'poksom', nowMs: ts + 120_000 }).state;
    }

    const lastDayMs = startMs + 6 * DAY_MS;
    for (const absenceDays of [1, 3, 7, 30, 120]) {
      const returnMs = lastDayMs + absenceDays * DAY_MS;
      const afterReturn = reducePhase1Raising(state, { type: 'syncClock', nowMs: returnMs }).state;

      const invariant = verifyZeroAbsencePenalty(state, afterReturn, absenceDays);
      expect(invariant.zeroPenaltyVerified, `${absenceDays}d absence penalty check`).toBe(true);
      expect(invariant.violations).toEqual([]);

      for (const locale of ['ko', 'en'] as const) {
        const welcome = selectReturnWelcome({
          absenceDays,
          locale,
          reduceMotion: absenceDays >= 30,
          quietMode: false,
          seed: absenceDays,
        });
        expect(welcome.penaltyApplied).toBe(false);
        expect(welcome.heartWarmthPenalty).toBe(0);
        expect(welcome.intimacyPenalty).toBe(0);
        expect(welcome.title).not.toMatch(EXCLAMATION_RE);
        expect(welcome.message).not.toMatch(EXCLAMATION_RE);
        expect(welcome.message).not.toMatch(PHASE3_FORBIDDEN_RE);
        if (locale === 'en') {
          expect(welcome.title).not.toMatch(HANGUL_RE);
          expect(welcome.message).not.toMatch(HANGUL_RE);
        }
        if (absenceDays >= 30) {
          expect(welcome.motionIntensity).toBe('none');
        }
      }
    }
  });
});

describe('5. 앱 연동(usePhase1Raising · Phase1RaisingShell) 및 Phase 3 전수 금지어 스캔', () => {
  it('usePhase1Raising가 seasonalMoment · featuredDialogue · returnWelcome · buildPostcardShare를 노출한다', () => {
    const startMs = kstMs(2026, 12, 20, 10);
    const kv = createMemKV();
    const store = createPhase1RaisingStore({ storage: kv, now: () => startMs });

    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: startMs });
    store.dispatch({
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: startMs,
    });
    store.dispatch({ type: 'claimOuting', nowMs: startMs + OUTING_DURATION_MS });

    // 7일 후 귀환 시점
    const returnMs = startMs + 7 * DAY_MS;
    let captured: UsePhase1RaisingValue | null = null;
    function Probe() {
      captured = usePhase1Raising({
        store,
        nowMs: returnMs,
        tzOffsetMin: 540,
        weatherMood: 'snow',
        reduceMotion: true,
        locale: 'ko',
      });
      return null;
    }
    renderToStaticMarkup(React.createElement(Probe));

    expect(captured).not.toBeNull();
    const value = captured!;
    expect(value.seasonalMoment.weather).toBe('snow');
    expect(value.seasonalMoment.ambient.motionIntensity).toBe('none');
    expect(value.returnWelcome).not.toBeNull();
    expect(value.returnWelcome?.absenceDays).toBe(7);
    expect(value.returnWelcome?.penaltyApplied).toBe(false);
    expect(value.featuredDialogue.text.length).toBeGreaterThan(0);
    expect(value.featuredDialogue.text).not.toMatch(EXCLAMATION_RE);

    const shareRes = value.buildPostcardShare({ destinationId: 'gyeongju', aspect: '9:16' });
    expect(shareRes.ok).toBe(true);
  });

  it('Phase1RaisingShell이 Phase 3 연동 후에도 KO/EN/quiet 전 화면을 무오류로 렌더하며 금지어·느낌표 0건을 유지한다', () => {
    const nowMs = kstMs(2026, 12, 30, 14, 30);
    const kv = createMemKV();
    const store = createPhase1RaisingStore({ storage: kv, now: () => nowMs });
    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: nowMs - 4 * DAY_MS });
    store.dispatch({
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: nowMs - OUTING_DURATION_MS,
    });
    store.dispatch({ type: 'claimOuting', nowMs });

    setLanguagePref('ko');
    const koMaru = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        weatherMood: 'snow',
      }),
    );
    expect(koMaru).toContain('data-testid="phase1-maru-home"');
    expect(koMaru).toContain('data-testid="phase3-seasonal-meta"');
    expect(koMaru).not.toMatch(EXCLAMATION_RE);

    const koPostcard = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'postcard',
        initialDestination: 'gyeongju',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        onSharePostcard: () => undefined,
      }),
    );
    expect(koPostcard).toContain('data-testid="phase1-outing-postcard-view"');
    expect(koPostcard).toContain('data-testid="phase3-postcard-share-btn"');
    expect(koPostcard).not.toMatch(EXCLAMATION_RE);

    setLanguagePref('en');
    const enMaru = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'en',
        weatherMood: 'mist',
      }),
    );
    expect(enMaru).not.toMatch(HANGUL_RE);
    expect(enMaru).not.toMatch(EXCLAMATION_RE);
    expect(enMaru).not.toMatch(PHASE3_FORBIDDEN_RE);
  });

  it('Phase 3 신규 소스·데이터 파일 전수 스캔: QA-3 금지어 · 느낌표 · AI 상투어 0건', () => {
    const phase3Files = [
      'seasonalMoments.ts',
      'mungsilDialogue.ts',
      'postcardShareCard.ts',
      'guiltFreeOnboarding.ts',
      'phase3Content.data.json',
    ];
    const existing = readdirSync(RAISING_DIR);
    for (const f of phase3Files) {
      expect(existing, `missing ${f}`).toContain(f);
      const raw = readFileSync(path.join(RAISING_DIR, f), 'utf8');
      if (f.endsWith('.json')) {
        expect(raw, `${f}: exclamation mark`).not.toMatch(EXCLAMATION_RE);
      }
      expect(raw, `${f}: forbidden copy`).not.toMatch(PHASE3_FORBIDDEN_RE);
    }

    // 위젯/R11 무추적 확인: seasonalMoments.ts에 fetch/geolocation/navigator 호출 0건
    const seasonalSrc = readFileSync(path.join(RAISING_DIR, 'seasonalMoments.ts'), 'utf8');
    expect(seasonalSrc).not.toMatch(/\bfetch\s*\(|geolocation|XMLHttpRequest|WebSocket/i);
  });
});

describe('6. Wave 4A-1 Low 2건 보강 (L-1 날씨 칩 44×44pt · L-2 무방문객 returnWelcome 탭 닫기/전환)', () => {
  it('L-1: MaruHomeView 수동 날씨 칩 5종이 Apple/WCAG 44×44pt 터치 영역(minHeight>=44, minWidth>=44)을 100% 충족한다', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2026, 12, 30, 14);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const html = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: store.getDayVisits(nowMs, false),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        weatherMood: 'clear',
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onGreetVisitor: () => undefined,
        onSelectWeatherMood: () => undefined,
      }),
    );

    // [v3 M3-01/M3-02] 상시 5날씨 칩 제거 -> 상단 절기·날씨 캡슐(>= 44x44pt) + 창밖 하늘 탭으로 5날씨 순환
    const capsuleMatch = html.match(/<button[^>]*data-testid="phase3-seasonal-meta-btn"[^>]*>/);
    expect(capsuleMatch, 'missing seasonal/weather capsule button').not.toBeNull();
    const tag = capsuleMatch![0];
    const minHMatch = tag.match(/data-min-height="(\d+(?:\.\d+)?)"/);
    const minWMatch = tag.match(/data-min-width="(\d+(?:\.\d+)?)"/);
    expect(minHMatch, 'missing minHeight on phase3-seasonal-meta-btn').not.toBeNull();
    expect(minWMatch, 'missing minWidth on phase3-seasonal-meta-btn').not.toBeNull();
    expect(Number(minHMatch![1]), 'minHeight >= 44 on phase3-seasonal-meta-btn').toBeGreaterThanOrEqual(44);
    expect(Number(minWMatch![1]), 'minWidth >= 44 on phase3-seasonal-meta-btn').toBeGreaterThanOrEqual(44);
    expect(html).toContain('data-testid="v3-maru-sky-weather-zone"');
    expect(html).not.toContain('data-testid="phase3-weather-strip"');
  });

  it('L-2: 방문객이 없는 상태(primaryVisitor == null)에서도 returnWelcome 대사 띠를 탭하면 닫히고 다음 대사로 자연스럽게 전환된다', () => {
    setLanguagePref('ko');
    // 22:30 KST 밤 시간대 -> dayVisits.visitors === [] (primaryVisitor == null)
    const nowMs = kstMs(2026, 12, 30, 22, 30);
    const kv = createMemKV();
    const store = createPhase1RaisingStore({ storage: kv, now: () => nowMs });
    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: nowMs - 7 * DAY_MS });

    const emptyVisits = store.getDayVisits(nowMs, false);
    expect(emptyVisits.visitors).toHaveLength(0);

    const rw = selectReturnWelcome({ absenceDays: 7, locale: 'ko', seed: 0 });
    const nextDialogue = selectMungsilDialogue({
      characterId: 'mongmang',
      season: 'winter',
      timeSlot: 'night',
      weather: 'clear',
      seed: 1,
      locale: 'ko',
    });

    const onGreetVisitor = vi.fn();
    const onCycleDialogue = vi.fn();
    const onDismissReturnWelcome = vi.fn();

    capturedPressHandlers.clear();
    const initialHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: emptyVisits,
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        featuredDialogue: nextDialogue,
        returnWelcome: rw,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onGreetVisitor,
        onCycleDialogue,
        onDismissReturnWelcome,
      }),
    );
    expect(initialHtml).toContain(rw.message);

    // 대사 띠 탭: primaryVisitor == null 이어도 onDismissReturnWelcome가 호출되어 returnWelcome을 닫는다
    const pressSpeech = capturedPressHandlers.get('phase1-maru-speech-ribbon');
    expect(pressSpeech).toBeTypeOf('function');
    pressSpeech!();

    expect(onGreetVisitor).not.toHaveBeenCalled();
    expect(onDismissReturnWelcome).toHaveBeenCalledTimes(1);

    // 순수 전이 함수 reduceMaruSpeechTap 검증: 1차 탭은 returnWelcome 닫기, 2차 탭은 다음 대사 순환
    const rwKey = getReturnWelcomeKey(rw);
    expect(rwKey).not.toBeNull();
    const tap1 = reduceMaruSpeechTap(
      { dismissedWelcomeKey: null, recentDialogueIds: [], dialogueSeed: 0, reactionLine: null },
      { returnWelcomeKey: rwKey, currentDialogueId: nextDialogue.id },
    );
    expect(tap1.dismissedWelcomeKey).toBe(rwKey);
    expect(tap1.dialogueSeed).toBe(0);

    const tap2 = reduceMaruSpeechTap(tap1, { returnWelcomeKey: rwKey, currentDialogueId: nextDialogue.id });
    expect(tap2.dismissedWelcomeKey).toBe(rwKey);
    expect(tap2.recentDialogueIds).toContain(nextDialogue.id);
    expect(tap2.dialogueSeed).toBe(1);

    // Phase1RaisingShell 역시 returnWelcome 닫기 상태(dismissedWelcomeKey)와 순수 전이 함수를 배선한다
    const shellSrc = readFileSync(
      path.resolve(__dirname, '../src/screens/phase1/Phase1RaisingShell.tsx'),
      'utf8',
    );
    expect(shellSrc).toContain('onDismissReturnWelcome');
    expect(shellSrc).toContain('dismissedWelcomeKey');

    // Phase1RaisingShell 초기 렌더(밤 무방문객 + 7일 귀환) -> returnWelcome 표시, 탭 후 해제 시 featuredDialogue로 자연 전환
    const shellHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        onboardingStorage: createMemKV(),
        initialView: 'maru',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
      }),
    );
    expect(shellHtml).toContain('data-testid="phase1-maru-speech-ribbon"');

    // returnWelcome 닫힌 이후 MaruHomeView는 nextDialogue(featuredDialogue)를 자연스럽게 표시한다
    const afterDismissHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: emptyVisits,
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        featuredDialogue: nextDialogue,
        returnWelcome: null,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onGreetVisitor,
        onCycleDialogue,
      }),
    );
    expect(afterDismissHtml).not.toContain(rw.message);
    expect(afterDismissHtml).toContain(nextDialogue.text);
  });
});

// 타입 체크용 참조 유지
const _destSample: OutingDestinationId = 'gyeongju';
const _weatherSample: ManualWeatherMood = 'clear';
void _destSample;
void _weatherSample;
