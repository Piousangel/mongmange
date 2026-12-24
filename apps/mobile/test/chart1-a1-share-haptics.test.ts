// 차트 1위 업그레이드 A안 1차(9:16 한지 엽서 공유 + 저자극 촉각 햅틱 팔레트 + Day-7~30 무죄책감 변주) 단위·회귀 시험.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { sim } from '@mong/core';

vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  Vibration: { vibrate: vi.fn() },
  Share: { share: vi.fn(), dismissedAction: 'dismissedAction' },
}));
vi.mock('react-native-reanimated', () => ({
  makeMutable: <T,>(value: T) => ({ value }),
}));
vi.mock('../src/render/dreamCard/renderImage', () => ({
  renderDreamCardImage: vi.fn(),
  renderIreScrollImage: vi.fn(),
}));

import { setFeature } from '../src/features';
import { setMeta } from '../src/game/store';
import { ko } from '../src/i18n/ko';
import { en } from '../src/i18n/en';
import {
  encounterTierOf,
  gentleVariationOf,
  lunarPhaseOf,
  seasonOf,
  timeOfDayOf,
} from '../src/game/gentleVariation';
import {
  POSTCARD_ASPECT,
  POSTCARD_HEIGHT,
  POSTCARD_SEAL_DOMAIN,
  POSTCARD_WIDTH,
  buildHanjiPostcard,
  canExposePostcardShare,
  formatHanjiPostcardText,
  hasForbiddenTrace,
  postcardFileName,
  sanitizePostcardLine,
} from '../src/share/hanjiPostcard';
import { createPostcardSharer, type PostcardSharerDeps } from '../src/share/hanjiPostcardShare';
import {
  HAPTIC_PALETTE,
  HAPTIC_PALETTE_MIN_INTERVAL_MS,
  createHapticPalette,
  type ExpoHapticsLike,
  type HapticPatternId,
} from '../src/feedback/haptics';
import {
  CRISIS_SESSION_INITIAL,
  isCrisisDay,
  isCrisisRestrictedCard,
  onCrisisInterpretation,
} from '../src/game/crisisFlow';
import { SoundEngine, type Backend, type Timers } from '../src/audio/engine';
import { DEFAULT_SOUND_SETTINGS, type Haptic } from '../src/audio/soundMap';

const SRC = path.join(__dirname, '../src');
const readSrc = (rel: string) => readFileSync(path.join(SRC, rel), 'utf8');

const sampleCard: sim.DreamCard = {
  night: 9,
  motifId: 'center.moon',
  composition: 0,
  inkTone: 0.5,
  flow: 0,
  flowSeed: 7,
  strokeRef: null,
  nightsMerged: 1,
};

const sampleOwner: Pick<sim.State, 'name'> = { name: null };

describe('9:16 한지 엽서 도메인·포맷·한/영 i18n', () => {
  it('9:16 1080×1920 규격과 mongmang.ink 인장 각인, ASCII 파일명, 한/영 포맷을 생성한다', () => {
    const koCard = buildHanjiPostcard({
      card: sampleCard,
      motifTitle: '달',
      poeticLine: '달빛이 얇은 한지 위로 천천히 내려앉았어요.',
      nowMs: Date.UTC(2026, 3, 15, 2, 0), // 봄
      tzOffsetMin: 540,
      cardsCount: 10,
      locale: 'ko',
    });
    expect(koCard.aspect).toBe(POSTCARD_ASPECT);
    expect(koCard.width).toBe(POSTCARD_WIDTH);
    expect(koCard.height).toBe(POSTCARD_HEIGHT);
    expect(koCard.sealText).toContain(POSTCARD_SEAL_DOMAIN);
    expect(koCard.softDateLabel).toContain('봄 한지');
    expect(koCard.variationNote).toContain('봄결');
    expect(koCard.restricted).toBe(false);

    const koText = formatHanjiPostcardText(koCard);
    expect(koText).toContain('달빛이 얇은 한지 위로 천천히 내려앉았어요.');
    expect(koText).toContain(POSTCARD_SEAL_DOMAIN);

    const enCard = buildHanjiPostcard({
      card: sampleCard,
      motifTitle: 'Moon',
      poeticLine: 'Moonlight settled softly across thin hanji.',
      nowMs: Date.UTC(2026, 9, 15, 10, 0), // 가을
      tzOffsetMin: 0,
      cardsCount: 15,
      locale: 'en',
    });
    expect(enCard.locale).toBe('en');
    expect(enCard.sealText).toContain(POSTCARD_SEAL_DOMAIN);
    expect(enCard.softDateLabel).toContain('Autumn paper');
    expect(formatHanjiPostcardText(enCard)).toContain('Autumn paper');

    const fileName = postcardFileName(sampleCard.night);
    expect(fileName).toBe('mongmangi-postcard-9-9x16.png');
    expect(fileName).toMatch(/^[a-z0-9-]+\.png$/);
  });

  it('한지 엽서·변주 i18n 키가 ko/en 모두 존재하고 죄책감·벌칙·스트릭 압박 표현이 0건이다', () => {
    const newKeys = Object.keys(ko).filter((k) => k.startsWith('postcard.') || k.startsWith('gentle.'));
    expect(newKeys.length).toBeGreaterThanOrEqual(25);
    const GUILT_RE = /연속|스트릭|빠진\s*날|벌칙|초기화|실패|죄책감|\bstreak\b|\bmissed\b|\bpenalty\b|\bfailed to\b/i;
    for (const k of newKeys) {
      const kv = ko[k as keyof typeof ko];
      const ev = en[k as keyof typeof en];
      expect(kv, `ko:${k}`).toBeTruthy();
      expect(ev, `en:${k}`).toBeTruthy();
      expect(kv, `ko:${k}`).not.toMatch(GUILT_RE);
      expect(ev, `en:${k}`).not.toMatch(GUILT_RE);
    }
  });
});

describe('R11 zero-trace & K3 안전 가드(원문 유출 0%)', () => {
  it.each([
    ['개인 수면 시각(24h)', '어제 23:45에 잠들었어요'],
    ['개인 기상 시각(AM/PM)', 'Woke up at 6:30 AM'],
    ['한글 시각', '오전 7시에 일어났어요'],
    ['수면 길이(한글)', '오늘은 7시간 잤어요'],
    ['수면 길이(영문)', 'Slept 6.5 hours last night'],
    ['수면 길이(hm)', 'Logged 7h 20m tonight'],
    ['연속 기록(한글)', '14일 연속 기록 달성'],
    ['스트릭(영문)', 'Keep your 12-day streak alive'],
    ['건강 지표(심박)', 'Resting 62 bpm and HRV'],
    ['건강 지표(REM)', 'Deep sleep and REM sleep summary'],
    ['이메일 PII', 'contact user@example.com for details'],
    ['전화번호 PII', '전화 010-1234-5678로 연락'],
    ['외부 URL', 'Check https://evil.example.org/me'],
  ])('%s 포함 문장은 차단되고 중립 한지 문구로 대체된다', (_label, raw) => {
    expect(hasForbiddenTrace(raw)).toBe(true);
    expect(sanitizePostcardLine(raw, 'ko')).toBe(ko['postcard.neutralLine']);
    expect(sanitizePostcardLine(raw, 'en')).toBe(en['postcard.neutralLine']);
  });

  it('mongmang.ink 공식 도메인은 허용하되 제한 모드(K3 strong)에서는 공유 숨김 + 원문 0% 차단', () => {
    expect(hasForbiddenTrace('mongmang.ink')).toBe(false);
    expect(hasForbiddenTrace('https://mongmang.ink')).toBe(false);

    // K3 strong 감지 시나리오
    const strongStep = onCrisisInterpretation(CRISIS_SESSION_INITIAL, {
      interpretation: { kind: 'stay', level: 'strong' },
      dayIndex: 9,
    });
    const restricted = isCrisisDay(strongStep.state, 9);
    expect(restricted).toBe(true);
    expect(canExposePostcardShare({ restricted, featureEnabled: true })).toBe(false);
    expect(canExposePostcardShare({ restricted: false, featureEnabled: true })).toBe(true);
    expect(canExposePostcardShare({ restricted: false, featureEnabled: false })).toBe(false);

    // 직접 호출되더라도 원문·모티프 대신 중립 안전 한지 문구만 반환
    const secretLine = '민감한 원문 문장';
    const card = buildHanjiPostcard({
      card: sampleCard,
      motifTitle: '민감한 모티프',
      poeticLine: secretLine,
      nowMs: Date.UTC(2026, 11, 25, 0, 0),
      tzOffsetMin: 540,
      cardsCount: 9,
      locale: 'ko',
      restricted,
    });
    expect(card.restricted).toBe(true);
    expect(card.poeticLine).toBe(ko['postcard.neutralLine']);
    expect(card.motifTitle).toBe(ko['postcard.neutralMotif']);
    expect(card.variationNote).toBe('');
    expect(formatHanjiPostcardText(card)).not.toContain(secretLine);
    expect(formatHanjiPostcardText(card)).not.toContain('민감한 모티프');
  });

  it('[H2] isCrisisRestrictedCard: 낮 D 위기 기록 → 다음 날(D+1) 아침 카드 및 합친 밤 구간에서 off-by-one 없이 차단한다', () => {
    const day5 = onCrisisInterpretation(CRISIS_SESSION_INITIAL, {
      interpretation: { kind: 'stay', level: 'strong' },
      dayIndex: 5,
    }).state;
    // 같은 날(dayIndex = 5): 카드 유무와 무관하게 제한
    expect(isCrisisRestrictedCard(day5, 5, null)).toBe(true);
    // 다음 날 아침(dayIndex = 6, card.night = 6, nightsMerged = 1 → 밤 5): isCrisisDay는 false지만 카드는 제한
    expect(isCrisisDay(day5, 6)).toBe(false);
    expect(isCrisisRestrictedCard(day5, 6, { night: 6, nightsMerged: 1 })).toBe(true);
    // 합친 밤(dayIndex = 8, card.night = 8, nightsMerged = 3 → 밤 5..7): 제한
    expect(isCrisisRestrictedCard(day5, 8, { night: 8, nightsMerged: 3 })).toBe(true);
    // 무관한 이전 밤 카드(card.night = 5, nightsMerged = 1 → 밤 4): 다음 날(dayIndex = 6) 허용
    expect(isCrisisRestrictedCard(day5, 6, { night: 5, nightsMerged: 1 })).toBe(false);
    // 위기 이력 없음: 허용
    expect(isCrisisRestrictedCard(CRISIS_SESSION_INITIAL, 6, { night: 6, nightsMerged: 1 })).toBe(false);
  });
});

describe('오프라인 이미지 생성·공유 성공/실패/웹 폴백·임시 캐시 정리·중복 탭 차단', () => {
  const baseInput = {
    card: sampleCard,
    strokes: [],
    labels: { name: '숨은이름', line: '고요한 먹빛이 번졌어요.', sub: '달 · 아홉째 밤' },
  };

  function makeDeps(overrides: Partial<PostcardSharerDeps> = {}): {
    deps: PostcardSharerDeps;
    cleanup: ReturnType<typeof vi.fn>;
    renderImage: ReturnType<typeof vi.fn>;
    shareImageFile: ReturnType<typeof vi.fn>;
    shareText: ReturnType<typeof vi.fn>;
  } {
    const cleanup = vi.fn();
    const renderImage = vi.fn(async () => ({ base64: 'iVBORw0KGgo=' }));
    const shareImageFile = vi.fn(async () => 'shared' as const);
    const shareText = vi.fn(async () => 'shared' as const);
    const deps: PostcardSharerDeps = {
      platform: () => 'ios',
      renderImage,
      writeTempPng: vi.fn(async (_b64, name) => ({ uri: `file:///cache/${name}`, cleanup })),
      shareImageFile,
      shareText,
      ...overrides,
    };
    return {
      deps,
      cleanup,
      renderImage: deps.renderImage as ReturnType<typeof vi.fn>,
      shareImageFile: deps.shareImageFile as ReturnType<typeof vi.fn>,
      shareText: deps.shareText as ReturnType<typeof vi.fn>,
    };
  }

  it('[H1] 오프라인 PNG 렌더 → 캐시 쓰기 → OS 공유 시트 성공 시 즉시 삭제하지 않아(receiving app 레이스 차단) 다음 공유 전 dir.delete() 계약을 유지한다', async () => {
    const { deps, cleanup, renderImage, shareImageFile, shareText } = makeDeps();
    const share = createPostcardSharer(deps);
    const res = await share(baseInput, sampleOwner, {
      motifTitle: '달',
      poeticLine: '고요한 먹빛이 번졌어요.',
      nowMs: Date.UTC(2026, 0, 12, 0, 0),
      tzOffsetMin: 540,
      cardsCount: 9,
      locale: 'ko',
    });
    expect(res.status).toBe('shared');
    expect(res.mode).toBe('image');
    expect(renderImage).toHaveBeenCalledTimes(1);
    expect(shareImageFile).toHaveBeenCalledTimes(1);
    expect(cleanup).toHaveBeenCalledTimes(0);
    expect(shareText).not.toHaveBeenCalled();
  });

  it('[H1] 네이티브 이미지 공유 unavailable·failed·예외 시에는 임시 PNG 캐시를 즉시 1회 정리하고 텍스트 폴백으로 내려간다', async () => {
    for (const shareImageFile of [
      vi.fn(async () => 'unavailable' as const),
      vi.fn(async () => 'failed' as const),
      vi.fn(async () => {
        throw new Error('sheet failed');
      }),
    ]) {
      const { deps, cleanup, shareText } = makeDeps({
        platform: () => 'android',
        shareImageFile,
        shareText: vi.fn(async () => 'shared' as const),
      });
      const share = createPostcardSharer(deps);
      const res = await share(baseInput, sampleOwner, {
        motifTitle: '달',
        poeticLine: '고요한 밤',
        nowMs: Date.UTC(2026, 6, 1, 0, 0),
        tzOffsetMin: 540,
        cardsCount: 3,
        locale: 'ko',
      });
      expect(res.status).toBe('shared');
      expect(res.mode).toBe('text');
      expect(cleanup).toHaveBeenCalledTimes(1);
      expect(shareText).toHaveBeenCalledTimes(1);
    }
  });

  it('[L1] 웹 환경에서는 1080×1920 Skia PNG 선행 렌더·임시 파일 쓰기를 생략하고 즉시 텍스트 엽서 공유로 내려간다', async () => {
    const writeTempPng = vi.fn();
    const { deps, renderImage, shareImageFile, shareText } = makeDeps({
      platform: () => 'web',
      writeTempPng,
      shareText: vi.fn(async () => 'dismissed' as const),
    });
    const share = createPostcardSharer(deps);
    const res = await share(baseInput, sampleOwner, {
      motifTitle: '달',
      poeticLine: '고요한 밤',
      nowMs: Date.UTC(2026, 6, 1, 0, 0),
      tzOffsetMin: 540,
      cardsCount: 3,
      locale: 'ko',
    });
    expect(res.status).toBe('dismissed');
    expect(res.mode).toBe('text');
    expect(renderImage).not.toHaveBeenCalled();
    expect(writeTempPng).not.toHaveBeenCalled();
    expect(shareImageFile).not.toHaveBeenCalled();
    expect(shareText).toHaveBeenCalledTimes(1);
  });

  it('[L2] labels.name에 금지 흔적(이메일·전화번호·시각 등)이나 restricted가 있으면 PNG 렌더 입력의 name을 빈 문자열로 정화한다', async () => {
    const { deps, renderImage } = makeDeps();
    const share = createPostcardSharer(deps);
    setFeature('naming', true);
    setMeta({ nameVisible: true });
    try {
      // 이름 공개가 켜진 상태에서 PII 이메일이 이름에 들어가도 hasForbiddenTrace가 빈 문자열로 정화한다
      await share(baseInput, { name: { text: 'me@example.com', at: 1 } }, {
        motifTitle: '달',
        poeticLine: '고요한 밤',
        nowMs: Date.UTC(2026, 0, 12, 0, 0),
        tzOffsetMin: 540,
        cardsCount: 9,
        locale: 'ko',
      });
      const leakyPassed = renderImage.mock.calls[0]?.[0] as { labels?: { name?: string } };
      expect(leakyPassed.labels?.name).toBe('');

      // 정상 공개 이름은 비제한 모드에서 유지되고, restricted 모드에서는 빈 문자열로 차단된다
      renderImage.mockClear();
      await share(baseInput, { name: { text: '보리', at: 1 } }, {
        motifTitle: '달',
        poeticLine: '고요한 밤',
        nowMs: Date.UTC(2026, 0, 12, 0, 0),
        tzOffsetMin: 540,
        cardsCount: 9,
        locale: 'ko',
      });
      const cleanPassed = renderImage.mock.calls[0]?.[0] as { labels?: { name?: string } };
      expect(cleanPassed.labels?.name).toBe('보리');

      renderImage.mockClear();
      await share(baseInput, { name: { text: '보리', at: 1 } }, { restricted: true, locale: 'ko' });
      const restrictedPassed = renderImage.mock.calls[0]?.[0] as { labels?: { name?: string; line?: string } };
      expect(restrictedPassed.labels?.name).toBe('');
      expect(restrictedPassed.labels?.line).toBe(ko['postcard.neutralLine']);
    } finally {
      setMeta({ nameVisible: false });
      setFeature('naming', null);
    }
  });

  it('이미지 렌더 실패 시 텍스트 엽서 공유로 안전 폴백한다', async () => {
    const { deps, shareText } = makeDeps({
      renderImage: vi.fn(async () => {
        throw new Error('skia offscreen failed');
      }),
    });
    const share = createPostcardSharer(deps);
    const res = await share(baseInput, sampleOwner, {
      motifTitle: 'Moon',
      poeticLine: 'Quiet ink on paper.',
      nowMs: Date.UTC(2026, 5, 10, 0, 0),
      tzOffsetMin: 0,
      cardsCount: 12,
      locale: 'en',
    });
    expect(res.status).toBe('shared');
    expect(res.mode).toBe('text');
    expect(shareText).toHaveBeenCalledTimes(1);
    expect(shareText.mock.calls[0]?.[0]).toContain(POSTCARD_SEAL_DOMAIN);
  });

  it('이미지·텍스트 공유가 모두 실패해도 예외를 던지지 않고 failed로 마감한다', async () => {
    const { deps } = makeDeps({
      renderImage: vi.fn(async () => {
        throw new Error('render boom');
      }),
      shareText: vi.fn(async () => {
        throw new Error('share boom');
      }),
    });
    const share = createPostcardSharer(deps);
    const res = await share(baseInput, sampleOwner, { locale: 'ko' });
    expect(res.status).toBe('failed');
    expect(res.mode).toBe('none');
  });

  it('[H2·M2] HanjiPostcardButton 배선·카드별 K3 제한·언어/quiet/listView 가드를 갖춘다', () => {
    const btn = readSrc('screens/HanjiPostcardButton.tsx');
    expect(btn).toContain('if (busyRef.current) return;');
    expect(btn).toContain('busyRef.current = true;');
    expect(btn).toContain('mountedRef.current = false;');
    expect(btn).toContain('if (!mountedRef.current) return;');
    expect(btn).toContain("triggerHaptic('postcardShare')");
    expect(btn).toContain('accessibilityRole="button"');
    expect(btn).toContain('accessibilityState={{ busy, disabled: busy }}');
    expect(btn).toContain('maxFontSizeMultiplier={1.5}');
    expect(btn).toContain('if (!canExposePostcardShare({ restricted, featureEnabled: shareOn })) return null;');

    const morning = readSrc('screens/MorningScreen.tsx');
    const note = readSrc('screens/NoteSheet.tsx');
    const home = readSrc('screens/GameHome.tsx');
    const app = readSrc('game/GameApp.tsx');
    expect(morning).toContain('<HanjiPostcardButton');
    expect(note).toContain('<HanjiPostcardButton');
    expect(note).toContain('isCardShareRestricted ? isCardShareRestricted(viewerCard) : shareRestricted');
    expect(app).toContain('shareRestricted={isCrisisRestrictedCard(crisisSession, state.dayIndex, developed?.card)}');
    expect(app).toContain('isCardShareRestricted={(c) => isCrisisRestrictedCard(crisisSession, state.dayIndex, c)}');
    // [M2] 언어 전환 즉시 반영 + 72h quietUntil 상태 연동 + listView 겹침 차단
    expect(app).toContain('const locale = useLocale();');
    expect(app).toContain('const gentleNote = gentleVariation ? tIn(locale, gentleVariation.whisperKey) : null;');
    expect(app).toContain('if (!textAllowed(nowT, quietUntil)) return null;');
    expect(home).toContain("{!asleep && !listView && line === '' && !v3?.caption && gentleNote && (");
  });
});

describe('저자극 촉각 햅틱 팔레트(5종 · Reduce Motion · 설정 · 예외 격리 · 배선)', () => {
  const ALL_PATTERNS: HapticPatternId[] = ['pet', 'meal', 'sleepSettle', 'morningWake', 'postcardShare'];

  function makePalette(opts: {
    os?: string;
    rm?: boolean;
    expo?: ExpoHapticsLike | null;
    vibrate?: (ms: number) => void;
  } = {}) {
    let nowMs = 10_000;
    const calls: string[] = [];
    const defaultExpo: ExpoHapticsLike = {
      impactAsync: vi.fn(async (s) => {
        calls.push(`impact:${s}`);
      }),
      notificationAsync: vi.fn(async (t) => {
        calls.push(`notif:${t}`);
      }),
      selectionAsync: vi.fn(async () => {
        calls.push('selection');
      }),
      performAndroidHapticsAsync: vi.fn(async (t) => {
        calls.push(`android:${t}`);
      }),
    };
    let reduceMotion = opts.rm ?? false;
    const palette = createHapticPalette({
      platform: () => opts.os ?? 'ios',
      isReduceMotion: () => reduceMotion,
      now: () => nowMs,
      loadExpoHaptics: () => (opts.expo === undefined ? defaultExpo : opts.expo),
      vibrate: opts.vibrate,
    });
    return {
      palette,
      calls,
      advance: (ms: number) => {
        nowMs += ms;
      },
      setRm: (on: boolean) => {
        reduceMotion = on;
      },
    };
  }

  it('5종 패턴 모두 정의되어 있고 iOS·Android에서 정상 동작한다', () => {
    expect(Object.keys(HAPTIC_PALETTE).sort()).toEqual([...ALL_PATTERNS].sort());

    const ios = makePalette({ os: 'ios' });
    for (const p of ALL_PATTERNS) {
      expect(ios.palette.trigger(p)).toBe(true);
      ios.advance(2000);
    }
    expect(ios.calls).toEqual([
      'impact:light',
      'impact:soft',
      'impact:soft',
      'impact:soft',
      'notif:success',
    ]);

    const android = makePalette({ os: 'android' });
    for (const p of ALL_PATTERNS) {
      expect(android.palette.trigger(p)).toBe(true);
      android.advance(2000);
    }
    expect(android.calls).toEqual([
      'android:context-click',
      'android:clock-tick',
      'android:clock-tick',
      'android:clock-tick',
      'android:confirm',
    ]);
  });

  it('OS Reduce Motion ON·사용자 진동 끔·고요 모드·웹 환경에서는 0회 조용히 무시한다', () => {
    const rm = makePalette({ rm: true });
    for (const p of ALL_PATTERNS) expect(rm.palette.trigger(p)).toBe(false);
    expect(rm.calls).toHaveLength(0);

    // 실시간 Reduce Motion 토글 반영
    rm.setRm(false);
    expect(rm.palette.trigger('pet')).toBe(true);
    rm.advance(1000);
    rm.setRm(true);
    expect(rm.palette.trigger('pet')).toBe(false);

    const disabled = makePalette();
    disabled.palette.setEnabled(false);
    expect(disabled.palette.trigger('meal')).toBe(false);
    expect(disabled.calls).toHaveLength(0);

    const quiet = makePalette();
    quiet.palette.setQuiet(true);
    expect(quiet.palette.trigger('morningWake')).toBe(false);
    expect(quiet.calls).toHaveLength(0);

    const web = makePalette({ os: 'web' });
    expect(web.palette.trigger('postcardShare')).toBe(false);
    expect(web.calls).toHaveLength(0);
  });

  it('expo-haptics 부재·동기/비동기 예외 시 RN Vibration 폴백 및 완전 예외 격리, 연타 스로틀 적용', () => {
    const vibrated: number[] = [];
    const fallback = makePalette({
      os: 'ios',
      expo: null,
      vibrate: (ms) => vibrated.push(ms),
    });
    expect(fallback.palette.trigger('pet')).toBe(true);
    expect(vibrated).toEqual([HAPTIC_PALETTE.pet.fallbackMs]);
    // 전역 최소 간격(HAPTIC_PALETTE_MIN_INTERVAL_MS) 내 연타 차단
    fallback.advance(HAPTIC_PALETTE_MIN_INTERVAL_MS - 10);
    expect(fallback.palette.trigger('meal')).toBe(false);
    // 간격 통과 후 허용
    fallback.advance(20);
    expect(fallback.palette.trigger('meal')).toBe(true);

    // expo-haptics 동기 throw + Vibration throw 모두 예외 없이 흡수
    const brokenExpo: ExpoHapticsLike = {
      impactAsync: () => {
        throw new Error('sync boom');
      },
      notificationAsync: () => Promise.reject(new Error('async boom')),
      selectionAsync: () => Promise.reject(new Error('async boom')),
      performAndroidHapticsAsync: () => Promise.reject(new Error('async boom')),
    };
    const broken = makePalette({
      os: 'ios',
      expo: brokenExpo,
      vibrate: () => {
        throw new Error('vibration denied');
      },
    });
    expect(() => broken.palette.trigger('pet')).not.toThrow();
    expect(broken.palette.trigger('pet')).toBe(false);
    expect(() => broken.palette.trigger('postcardShare')).not.toThrow();
  });

  it('[M1] SoundEngine과 단일 진실원천으로 동작하며 이중 햅틱·sleepRelease 우회·애도 누수가 없다', () => {
    // SoundEngine 자체도 Reduce Motion 가드를 준수한다
    let rm = true;
    const fired: Haptic[] = [];
    const timers: Timers = {
      now: () => 1000,
      setTimeout: (fn) => {
        fn();
        return 0;
      },
      setInterval: () => 0,
      clearInterval: () => {},
    };
    const backend: Backend = {
      create: () => ({ setVolume: () => {}, setRate: () => {}, play: () => {}, stop: () => {}, onEnd: () => {} }),
      haptic: (h) => fired.push(h),
    };
    const eng = new SoundEngine(backend, timers, { ...DEFAULT_SOUND_SETTINGS }, () => 0.5, () => rm);
    eng.play('pet');
    expect(fired).toHaveLength(0);
    rm = false;
    eng.play('handover');
    expect(fired).toHaveLength(1);

    // 앱 전역 sound 싱글턴이 isReduceMotion을 주입한다
    expect(readSrc('audio/sound.ts')).toContain('isReduceMotion');

    // SoundEngine이 이미 담당하는 pet/inkGrind/sleepDrop/morningLift에는 중복 triggerHaptic이 없다
    expect(readSrc('screens/GameHome.tsx')).not.toContain('triggerHaptic');
    expect(readSrc('screens/InkSticks.tsx')).not.toContain('triggerHaptic');
    expect(readSrc('screens/MorningScreen.tsx')).not.toContain('triggerHaptic');

    const app = readSrc('game/GameApp.tsx');
    expect(app).toContain("triggerHaptic('meal')");
    expect(app).not.toContain("triggerHaptic('sleepSettle')");
    expect(app).not.toContain("triggerHaptic('morningWake')");
    expect(app).toContain('haptics.setEnabled(meta.sound.hapticsEnabled)');
    expect(app).toContain('haptics.setQuiet(mournNow)');
    // setQuiet(mournNow) 동기화 effect가 AppState/onEffects 구독보다 먼저 배치되어 있다
    expect(app.indexOf('haptics.setQuiet(mournNow);')).toBeLessThan(app.indexOf("AppState.addEventListener('change'"));
    expect(app.indexOf('haptics.setQuiet(mournNow);')).toBeLessThan(app.indexOf('const off = onEffects(handle);'));
    // cardDeveloped에서 애도 카드이면 morningLift 전에 동기적으로 quiet를 켠다
    const devBlock = app.slice(app.indexOf("case 'cardDeveloped':"), app.indexOf("sound.play('morningLift')"));
    expect(devBlock).toContain('sound.setHapticsQuiet(true)');
    expect(devBlock).toContain('haptics.setQuiet(true)');
  });
});

describe('무죄책감 Day-7~30+ 계절·달 위상·누적 만남 변주(gentleVariation)', () => {
  it('계절 4종·달 위상 4종·시간대 5종·누적 마일스톤 5단계를 결정적으로 계산한다', () => {
    expect(seasonOf(Date.UTC(2026, 3, 10), 540)).toBe('spring');
    expect(seasonOf(Date.UTC(2026, 6, 10), 540)).toBe('summer');
    expect(seasonOf(Date.UTC(2026, 9, 10), 540)).toBe('autumn');
    expect(seasonOf(Date.UTC(2026, 0, 10), 540)).toBe('winter');

    expect(timeOfDayOf(Date.UTC(2026, 0, 10, 6, 0), 0)).toBe('dawn');
    expect(timeOfDayOf(Date.UTC(2026, 0, 10, 9, 0), 0)).toBe('morning');
    expect(timeOfDayOf(Date.UTC(2026, 0, 10, 14, 0), 0)).toBe('afternoon');
    expect(timeOfDayOf(Date.UTC(2026, 0, 10, 19, 0), 0)).toBe('evening');
    expect(timeOfDayOf(Date.UTC(2026, 0, 10, 23, 0), 0)).toBe('night');

    // 한 삭망월(약 29.53일) 동안 4개 달 위상이 모두 나타난다
    const phases = new Set<string>();
    const start = Date.UTC(2026, 0, 1);
    for (let d = 0; d < 30; d++) phases.add(lunarPhaseOf(start + d * 86_400_000));
    expect([...phases].sort()).toEqual(['full', 'new', 'waning', 'waxing']);

    expect(encounterTierOf(0)).toBe('first');
    expect(encounterTierOf(7)).toBe('week');
    expect(encounterTierOf(14)).toBe('fortnight');
    expect(encounterTierOf(21)).toBe('threeWeeks');
    expect(encounterTierOf(30)).toBe('moonCycle');
    expect(encounterTierOf(90)).toBe('moonCycle');
  });

  it('30일 이상 장기 사용 시 계절별로 서로 다른 먹빛·한지 톤과 시적 변주를 제공한다', () => {
    const seasons = [
      Date.UTC(2026, 3, 15),
      Date.UTC(2026, 6, 15),
      Date.UTC(2026, 9, 15),
      Date.UTC(2026, 0, 15),
    ].map((nowMs) => gentleVariationOf({ nowMs, tzOffsetMin: 540, cardsCount: 35, dayIndex: 42 }));

    expect(new Set(seasons.map((v) => v.whisperKey)).size).toBe(4);
    expect(new Set(seasons.map((v) => v.postcardNoteKey)).size).toBe(4);
    expect(new Set(seasons.map((v) => v.paperTint)).size).toBe(4);
    expect(new Set(seasons.map((v) => v.inkAccent)).size).toBe(4);
  });
});
