// 차트 1위 업그레이드 A안 2차(홈·잠금화면 한지 위젯 격상 + 첫 60초 감성 훅 + 낮 교감 마이크로 생명감) 단위·회귀 시험.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PALETTE, sim, v3 } from '@mong/core';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));
vi.mock('react-native-reanimated', () => ({
  makeMutable: <T,>(value: T) => ({ value }),
}));

import { SoundEngine, type Backend, type Timers } from '../src/audio/engine';
import { DEFAULT_SOUND_SETTINGS, SOUND_MAP, type Haptic, type SoundId } from '../src/audio/soundMap';
import { CRISIS_SESSION_INITIAL, isCrisisRestrictedCard, onCrisisInterpretation } from '../src/game/crisisFlow';
import { ko } from '../src/i18n/ko';
import { en } from '../src/i18n/en';
import {
  ANDROID_WIDGET_LAYOUT,
  buildWidgetState,
  decodeWidgetPayload,
  encodeWidgetPayload,
  hasWidgetForbiddenTrace,
  sanitizeWidgetName,
  widgetA11yLabel,
  widgetMoodOf,
} from '../src/widget/state';
import { createWidgetSync, widgetValueOf } from '../src/widget/sync';
import {
  INTRO_ASK_DELAY_MS,
  INTRO_AWOKE_DELAY_MS,
  INTRO_DONE_DELAY_MS,
  INTRO_DONE_RM_MS,
  NAME_CONFIRM_DELAY_MS,
  NAME_CONFIRM_RM_MS,
  introAskOpacity,
  introAskTop,
  introAwokeOpacity,
  introDoneDelayMs,
  introSkipBottom,
  nameConfirmDelayMs,
  nameFirstReaction,
} from '../src/screens/first60';
import { FEED_GLOW_MS, MICRO_ALIVE_REST, PET_MICRO_MS, microAliveAt } from '../src/render/microAlive';
import { DRINK_MS } from '../src/render/answer';

const MOBILE_ROOT = path.resolve(__dirname, '..');
const readMobile = (rel: string) => readFileSync(path.join(MOBILE_ROOT, rel), 'utf8');

const KST = 540;
const makeState = (overrides: Partial<sim.State> = {}): sim.State => ({
  ...sim.createInitial(Date.UTC(2026, 3, 15, 0, 0), KST, 7),
  name: { text: '달이', at: Date.UTC(2026, 3, 15, 0, 0) },
  ...overrides,
});

describe('목표 1: 한지 위젯 시간대·계절 페이로드, R11 zero-trace & K3/애도 중립 가드, 손상/하위호환 복구', () => {
  it('계절 4종·시간대 4구간·세 상태(awake/sleepy/asleep)를 결정적으로 구성하고 ko/en 한 줄을 채운다', () => {
    const springMorning = buildWidgetState(makeState(), {
      nowMs: Date.UTC(2026, 3, 15, 0, 0), // KST 09:00 봄 아침
      locale: 'ko',
    });
    expect(springMorning.season).toBe('spring');
    expect(springMorning.timeOfDay).toBe('morning');
    expect(springMorning.state).toBe('awake');
    expect(springMorning.tone).toBe('hanji');
    expect(springMorning.quiet).toBe(false);
    expect(springMorning.note).toBe(ko['widget.note.morning']);
    expect(widgetA11yLabel(springMorning)).toBe('달이, 깨어 있음');

    const autumnEvening = buildWidgetState(makeState(), {
      nowMs: Date.UTC(2026, 9, 15, 10, 0), // KST 19:00 가을 저녁
      locale: 'en',
    });
    expect(autumnEvening.season).toBe('autumn');
    expect(autumnEvening.timeOfDay).toBe('evening');
    expect(autumnEvening.tone).toBe('dusk');
    expect(autumnEvening.note).toBe(en['widget.note.evening']);
    expect(widgetA11yLabel(autumnEvening)).toBe('달이, awake');

    const sleepyDay = buildWidgetState(makeState(), {
      nowMs: Date.UTC(2026, 6, 15, 5, 0), // KST 14:00 여름 낮
      sleepy: true,
      locale: 'ko',
    });
    expect(sleepyDay.season).toBe('summer');
    expect(sleepyDay.state).toBe('sleepy');
    expect(sleepyDay.note).toBe(ko['widget.note.sleepy']);
    expect(widgetA11yLabel(sleepyDay)).toBe('달이, 졸림');

    const winterAsleep = buildWidgetState(makeState({ phase: 'asleep' }), {
      nowMs: Date.UTC(2026, 0, 15, 14, 0), // KST 23:00 겨울 밤
      locale: 'en',
    });
    expect(winterAsleep.season).toBe('winter');
    expect(winterAsleep.timeOfDay).toBe('night');
    expect(winterAsleep.state).toBe('asleep');
    expect(winterAsleep.tone).toBe('ink');
    expect(winterAsleep.bgHex).toBe(PALETTE.night.bg);
    expect(winterAsleep.note).toBe(en['widget.note.asleep']);
    expect(widgetA11yLabel(winterAsleep)).toBe('달이, resting');
  });

  it('R11 zero-trace: 직렬화 페이로드에 수면 시각·수면 길이·스트릭 숫자·건강 지표·원문·PII가 0건이다', () => {
    const base = makeState({ dayIndex: 14 });
    const withTimes = sim.reduce(base, {
      type: 'setTimes',
      at: Date.UTC(2026, 11, 25, 0, 30),
      bedtimeLocalMin: 23 * 60 + 30,
      morningLocalMin: 7 * 60 + 15,
    }).state;
    const payload = buildWidgetState(withTimes, { nowMs: Date.UTC(2026, 11, 25, 0, 30), locale: 'ko' });
    const json = encodeWidgetPayload(payload);
    expect(json).not.toMatch(/bedtime|morningLocal|wakeable|lastCare|dayIndex|cardsCount|streak|23:30|07:15/i);
    expect(hasWidgetForbiddenTrace(json)).toBe(false);

    const poisonedSamples = [
      '23:45 취침',
      '6:30 AM wake',
      '오전 7시 기상',
      '7시간 잤어요',
      '6.5 hours sleep',
      '14일 연속 기록',
      '12-day streak',
      '62 bpm HRV',
      'REM sleep 2h',
      'user@example.com',
      '010-1234-5678',
      'https://evil.example.org',
      '빨리 돌아와 주세요',
      'Come back soon',
    ];
    for (const bad of poisonedSamples) {
      expect(hasWidgetForbiddenTrace(bad), bad).toBe(true);
      expect(sanitizeWidgetName(bad, 'ko')).toBe(ko['name.default']);
      expect(sanitizeWidgetName(bad, 'en')).toBe(en['name.default']);
      const recovered = decodeWidgetPayload(JSON.stringify({ v: 2, name: bad, note: bad, locale: 'ko' }), 'ko');
      expect(recovered.name).toBe(ko['name.default']);
      expect(recovered.note).toBe('');
    }
  });

  it('K3 위기 날(crisis) 또는 애도 날(mourn)에는 인사·계절 장식을 비우고 중립 한지 상태만 안전 노출한다', () => {
    for (const flags of [{ crisis: true }, { mourn: true }, { crisis: true, mourn: true }]) {
      const awakeQuiet = buildWidgetState(makeState(), {
        nowMs: Date.UTC(2026, 3, 15, 0, 0),
        sleepy: true,
        locale: 'ko',
        ...flags,
      });
      expect(awakeQuiet.quiet).toBe(true);
      expect(awakeQuiet.state).toBe('awake');
      expect(awakeQuiet.tone).toBe('hanji');
      expect(awakeQuiet.bgHex).toBe(PALETTE.day.bg);
      expect(awakeQuiet.inkHex).toBe(PALETTE.day.text);
      expect(awakeQuiet.note).toBe('');
      expect(widgetA11yLabel(awakeQuiet)).toBe('달이');

      const asleepQuiet = buildWidgetState(makeState({ phase: 'asleep' }), {
        nowMs: Date.UTC(2026, 3, 15, 14, 0),
        locale: 'en',
        ...flags,
      });
      expect(asleepQuiet.quiet).toBe(true);
      expect(asleepQuiet.state).toBe('asleep');
      expect(asleepQuiet.tone).toBe('ink');
      expect(asleepQuiet.bgHex).toBe(PALETTE.night.bg);
      expect(asleepQuiet.note).toBe('');
      expect(widgetA11yLabel(asleepQuiet)).toBe('달이');
    }

    expect(widgetMoodOf({ phase: 'awake', sleepy: true, quiet: true })).toBe('awake');
    expect(widgetMoodOf({ phase: 'asleep', sleepy: true, quiet: true })).toBe('asleep');
  });

  it('1.0 평문 이름 하위 호환 및 빈 값·손상 JSON 안전 복구(예외 0)', () => {
    // 1.0 평문 이름 그대로 복원
    const legacyKo = decodeWidgetPayload('달이', 'ko');
    expect(legacyKo.name).toBe('달이');
    expect(legacyKo.state).toBe('awake');
    expect(legacyKo.tone).toBe('hanji');
    expect(legacyKo.note).toBe('');

    const legacyEn = decodeWidgetPayload('Momo', 'en');
    expect(legacyEn.name).toBe('Momo');

    // 빈 값·undefined는 빈 이름 중립 한지로 안전 복원
    expect(decodeWidgetPayload(undefined, 'ko').name).toBe('');
    expect(decodeWidgetPayload('', 'en').name).toBe('');
    expect(decodeWidgetPayload('   ', 'ko').name).toBe('');

    // 손상 JSON·잘못된 타입은 절대 던지지 않고 중립 한지로 복구
    for (const corrupt of ['{broken', '[]', 'null', '{"v":2,"name":123,"state":"weird","bgHex":"red"}']) {
      expect(() => decodeWidgetPayload(corrupt, 'ko')).not.toThrow();
      const d = decodeWidgetPayload(corrupt, 'ko');
      expect(d.bgHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(d.inkHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(['awake', 'sleepy', 'asleep']).toContain(d.state);
    }
  });

  it('createWidgetSync: 1인자 평문 하위 호환과 2인자 리치 페이로드 중복 차단·실패 재시도', () => {
    const writes: string[] = [];
    const sync = createWidgetSync((v) => {
      writes.push(v);
      return true;
    });
    const st = makeState();
    // 1인자: 기존 평문 이름 계약 그대로
    sync(st);
    sync(st);
    expect(writes).toEqual([widgetValueOf(st)]);

    // 2인자: 같은 시간대 버킷 안의 20초 틱은 1회만 기록
    const richWrites: string[] = [];
    const richSync = createWidgetSync((v) => {
      richWrites.push(v);
      return true;
    });
    const t0 = Date.UTC(2026, 3, 15, 0, 0); // KST 09:00 morning
    richSync(st, { nowMs: t0, locale: 'ko' });
    richSync(st, { nowMs: t0 + 20_000, locale: 'ko' });
    richSync(st, { nowMs: t0 + 40_000, locale: 'ko' });
    expect(richWrites).toHaveLength(1);
    expect(decodeWidgetPayload(richWrites[0]!, 'ko').timeOfDay).toBe('morning');

    // 시간대 전환(morning → day) 또는 위기/애도 전환 시 즉시 1회 갱신
    richSync(st, { nowMs: t0 + 4 * 3_600_000, locale: 'ko' }); // KST 13:00 day
    expect(richWrites).toHaveLength(2);
    expect(decodeWidgetPayload(richWrites[1]!, 'ko').timeOfDay).toBe('day');

    richSync(st, { nowMs: t0 + 4 * 3_600_000, crisis: true, locale: 'ko' });
    expect(richWrites).toHaveLength(3);
    expect(decodeWidgetPayload(richWrites[2]!, 'ko').quiet).toBe(true);
    expect(decodeWidgetPayload(richWrites[2]!, 'ko').note).toBe('');
  });

  it('네이티브 iOS SwiftUI 위젯(잠금화면 포함)·PrivacyInfo(1C8F.1)·Android 위젯 정적 계약 유지 및 M3/L1 회귀', () => {
    const swift = readMobile('targets/widget/MongWidget.swift');
    expect(swift).toContain('private let appGroup = "group.com.piousangel.mongmange"');
    expect(swift).toContain('private let valueKey = "mong.widget.v1"');
    expect(swift).toContain('policy: .never');
    expect(swift).toContain('.systemSmall');
    expect(swift).toContain('.systemMedium');
    expect(swift).toContain('.accessoryCircular');
    expect(swift).toContain('.accessoryRectangular');
    expect(swift).toContain('.accessoryInline');
    expect(swift).toContain('accessibilityLabel');
    expect(swift).toContain('widgetAccentable');
    expect(swift).toContain('colorScheme');
    expect(swift).toContain('widgetRenderingMode');
    expect(swift).toContain('MongSumiMotifView');
    // M3: iOS 17+ 이중 패딩 차단(.contentMarginsDisabled) 및 컴팩트 systemSmall 비율
    expect(swift).toContain('@WidgetConfigurationBuilder');
    expect(swift).toContain('.contentMarginsDisabled()');
    expect(swift).toContain('size: 44');
    // L1: hex 검증, quiet tone 정규화, accented 눈 destinationOut + compositingGroup, displayName 통일
    expect(swift).toContain('sanitizedHex(');
    expect(swift).toContain('let tone = quiet ? (mood == "asleep" ? "ink" : "hanji") : rawTone');
    expect(swift).toContain('.compositingGroup()');
    expect(swift).toContain('.blendMode(accented ? .destinationOut : .normal)');
    expect(swift).toContain('entry.displayName');

    const privacy = readMobile('targets/widget/PrivacyInfo.xcprivacy');
    expect(privacy).toContain('1C8F.1');
    expect(privacy).toContain('NSPrivacyAccessedAPICategoryUserDefaults');

    const android = readMobile('src/widget/androidTask.tsx');
    expect(android).toContain('SvgWidget');
    expect(android).toContain('accessibilityLabel={a11y}');
    expect(android).toContain('clickAction="OPEN_APP"');
    expect(android).toContain('decodeWidgetPayload(value)');
    expect(android).toContain('adjustsFontSizeToFit: true');

    // M3: Android 110dp×110dp 최소 위젯 + 200% 시스템 글자 확대에서 세로 총합 ≤ 110dp
    const L = ANDROID_WIDGET_LAYOUT;
    const total200Dp =
      L.paddingDp * 2 +
      L.svgHeightDp +
      L.nameMarginTopDp +
      L.nameFontDp * 2 +
      L.noteMarginTopDp +
      L.noteFontDp * 2;
    expect(L.paddingDp).toBeLessThanOrEqual(8);
    expect(total200Dp).toBeLessThanOrEqual(L.minBoxDp);
  });

  it('[H1·M1·L1] K3 익일 아침 pendingCard·애도 pendingCard 위젯 중립 가드, 백그라운드 asleep 동기화, quiet tone 정규화', () => {
    // H1-a: 낮 dayIndex=5 strong 위기 → 익일 아침(dayIndex=6) pendingCard(night=6)에서도 위젯 위기 가드 활성
    const day5Crisis = onCrisisInterpretation(CRISIS_SESSION_INITIAL, {
      interpretation: { kind: 'stay', level: 'strong' },
      dayIndex: 5,
    }).state;
    const pendingNextMorning = { night: 6, nightsMerged: 1 };
    expect(isCrisisRestrictedCard(day5Crisis, 6, pendingNextMorning)).toBe(true);
    const widgetNextMorning = buildWidgetState(makeState({ dayIndex: 6 }), {
      nowMs: Date.UTC(2026, 3, 16, 0, 0),
      crisis: isCrisisRestrictedCard(day5Crisis, 6, pendingNextMorning),
      locale: 'ko',
    });
    expect(widgetNextMorning.quiet).toBe(true);
    expect(widgetNextMorning.note).toBe('');
    expect(widgetNextMorning.bgHex).toBe(PALETTE.day.bg);

    // H1-b: 애도 말(kin.in.family)로 밤을 보낸 직후 pendingCard가 cardSceneOf.grief=true를 내면 widgetMourn=true
    const t0 = Date.UTC(2026, 3, 15, 0, 0);
    let v3Run = v3.createV3(t0, KST, 7);
    v3Run = v3.reduceV3(v3Run, { type: 'grind', at: t0 + 1000, durationMs: 9000 }).state;
    v3Run = v3.reduceV3(v3Run, {
      type: 'write',
      at: t0 + 2000,
      word: { sense: 'kin.in.family', intensity: 2, lexVer: v3.LEX_VER, source: 'keyboard' },
      chars: 2,
      raw: [],
    }).state;
    const pendingCard: sim.DreamCard = {
      night: 1,
      motifId: 'center.moon',
      composition: 0,
      inkTone: 0.5,
      flow: 0,
      flowSeed: 3,
      strokeRef: null,
      nightsMerged: 1,
    };
    const simWithPending: sim.State = {
      ...v3Run.sim,
      name: { text: '달이', at: t0 },
      dayIndex: 1,
      pendingCard,
    };
    const griefOnPending = v3.cardSceneOf({ sim: simWithPending, v3: v3Run.v3 }, pendingCard).grief;
    expect(griefOnPending).toBe(true);
    const mournWidget = buildWidgetState(simWithPending, {
      nowMs: t0,
      mourn: griefOnPending,
      locale: 'ko',
    });
    expect(mournWidget.quiet).toBe(true);
    expect(mournWidget.note).toBe('');

    // L1: quiet=true일 때 오염된 tone('ink' on awake / 'dusk' on asleep)을 encode/decode 모두 정규화
    const decodedAwakeQuiet = decodeWidgetPayload(
      JSON.stringify({ v: 2, name: '달이', state: 'awake', tone: 'ink', bgHex: '#123456', note: 'hi', quiet: true, locale: 'ko' }),
      'ko',
    );
    expect(decodedAwakeQuiet.tone).toBe('hanji');
    expect(decodedAwakeQuiet.bgHex).toBe(PALETTE.day.bg);
    expect(decodedAwakeQuiet.inkHex).toBe(PALETTE.day.text);
    expect(decodedAwakeQuiet.note).toBe('');

    const decodedAsleepQuiet = decodeWidgetPayload(
      JSON.stringify({ v: 2, name: '달이', state: 'asleep', tone: 'dusk', bgHex: 'bad', note: 'hi', quiet: true, locale: 'en' }),
      'en',
    );
    expect(decodedAsleepQuiet.tone).toBe('ink');
    expect(decodedAsleepQuiet.bgHex).toBe(PALETTE.night.bg);
    expect(decodedAsleepQuiet.inkHex).toBe(PALETTE.night.text);
    expect(decodedAsleepQuiet.note).toBe('');

    const encodedQuiet = encodeWidgetPayload({ ...decodedAwakeQuiet, tone: 'ink', bgHex: '#000000' });
    expect(JSON.parse(encodedQuiet)).toMatchObject({ tone: 'hanji', bgHex: PALETTE.day.bg, note: '', quiet: true });

    // H1 & M1 GameApp 정적 배선 확인
    const app = readMobile('src/game/GameApp.tsx');
    expect(app).toContain('const activeMorningCard = developed?.card ?? state?.pendingCard ?? null;');
    expect(app).toContain('const widgetCrisis = state ? isCrisisRestrictedCard(crisisSession, state.dayIndex, activeMorningCard) : false;');
    expect(app).toContain('const pendingMourn = !!(full && state?.pendingCard && v3.cardSceneOf(full, state.pendingCard).grief);');
    expect(app).toContain('const widgetMourn = mournNow || pendingMourn;');
    expect(app).toContain('mourn: widgetMourn');
    expect(app).toContain('crisis: widgetCrisis');
    const bgIdx = app.indexOf("} else if (st === 'background') {");
    const bgEnd = app.indexOf('mealAsk.reset();', bgIdx);
    const bgBlock = app.slice(bgIdx, bgEnd);
    expect(bgBlock).toContain('sleepRelease.current?.flush();');
    expect(bgBlock).toContain('goBackground();');
    expect(bgBlock).toContain('syncWidgetValue(bgSt, {');
    expect(bgBlock.indexOf('goBackground();')).toBeLessThan(bgBlock.indexOf('syncWidgetValue(bgSt, {'));
  });
});

describe('목표 2-1: 첫 60초 온보딩(IntroScreen) · 이름 짓기(NameSheet) — Reduce Motion · 320×568 200% · 즉시 진행 · 브랜드 가드', () => {
  it('320×568 + 200% 큰 글씨 · 노치에서 안내 문장과 하단 즉시 진행 버튼이 안전 영역을 지킨다', () => {
    const se100 = introAskTop({ insetTop: 0, oy: 350, wpx: 57.6, fontScale: 1 });
    const se200 = introAskTop({ insetTop: 0, oy: 350, wpx: 57.6, fontScale: 2 });
    expect(se100).toBeGreaterThanOrEqual(24);
    expect(se200).toBeGreaterThanOrEqual(24);
    expect(se200).toBeLessThan(se100); // 큰 글씨일수록 위로 비켜 몽망이 머리와 겹치지 않는다
    // L2: 320×568 + 200% 영문 2줄 래핑(~75px)에도 몽망이 머리 위(oy - 0.5*wpx = 321.2px)와 겹치지 않는다
    expect(se200 + 75).toBeLessThanOrEqual(350 - 57.6 * 0.5);

    const notch200 = introAskTop({ insetTop: 59, oy: 120, wpx: 70, fontScale: 2 });
    expect(notch200).toBe(59 + 24);
    expect(introSkipBottom(0)).toBe(16);
    expect(introSkipBottom(34)).toBe(48);
  });

  it('0~2초 빈 한지 정적을 지키고, 3.8초 초대·첫 탭 뒤 인사·Reduce Motion 단축을 정확히 계산한다', () => {
    const NEVER = 1e12;
    // 0~2초 정적 구간에는 문구 0
    expect(introAskOpacity(1500, 0, NEVER, NEVER, false)).toBe(0);
    expect(introAskOpacity(INTRO_ASK_DELAY_MS - 1, 0, NEVER, NEVER, false)).toBe(0);
    expect(introAskOpacity(INTRO_ASK_DELAY_MS + 450, 0, NEVER, NEVER, false)).toBe(1);
    // Reduce Motion은 페이드 없이 즉시 1
    expect(introAskOpacity(INTRO_ASK_DELAY_MS, 0, NEVER, NEVER, true)).toBe(1);

    // 눈 열림 뒤에는 '만져 볼래요?'가 사라지고 따뜻한 첫 인사가 뜬다
    const openAt = 2500;
    expect(introAskOpacity(openAt + 100, 0, openAt, NEVER, false)).toBe(0);
    expect(introAwokeOpacity(openAt + INTRO_AWOKE_DELAY_MS - 1, openAt, NEVER, false)).toBe(0);
    expect(introAwokeOpacity(openAt + INTRO_AWOKE_DELAY_MS + 450, openAt, NEVER, false)).toBe(1);
    expect(introAwokeOpacity(openAt + INTRO_AWOKE_DELAY_MS, openAt, NEVER, true)).toBe(1);

    // Reduce Motion에서는 자동 완료·인장 닫힘 모두 짧게
    expect(introDoneDelayMs(true)).toBe(INTRO_DONE_RM_MS);
    expect(introDoneDelayMs(false)).toBe(INTRO_DONE_DELAY_MS);
    expect(INTRO_DONE_RM_MS).toBeLessThan(INTRO_DONE_DELAY_MS);
    expect(nameConfirmDelayMs(true)).toBe(NAME_CONFIRM_RM_MS);
    expect(nameConfirmDelayMs(false)).toBe(NAME_CONFIRM_DELAY_MS);
    expect(NAME_CONFIRM_RM_MS).toBeLessThan(NAME_CONFIRM_DELAY_MS);
  });

  it('IntroScreen과 NameSheet가 즉시 진행(강제 지연 0)·다정한 첫 반응·Reduce Motion·브랜드 가드를 갖춘다', () => {
    expect(nameFirstReaction('달이', 'ko')).toBe('달이가 새 이름을 가만히 들어요');
    expect(nameFirstReaction('먹물', 'ko')).toBe('먹물이 새 이름을 가만히 들어요');
    expect(nameFirstReaction('Momo', 'en')).toBe('Momo listens quietly to its new name');

    const intro = readMobile('src/screens/IntroScreen.tsx');
    expect(intro).toContain('testID="intro-skip"');
    expect(intro).toContain('testID="intro-awoke"');
    expect(intro).toContain('const skipIntro = () => {');
    expect(intro).toContain('if (doneRef.current) return;');
    expect(intro).toContain('minHeight: 44');
    expect(intro).toContain('useSyncReduceMotion()');
    // L2: 첫 눈 열림 직후 useLater로 VoiceOver/TalkBack 1회 안내(언마운트 자동 취소, 즉시 진행 시 생략)
    expect(intro).toContain('const later = useLater();');
    expect(intro).toContain("if (!doneRef.current) AccessibilityInfo.announceForAccessibility(t('intro.awoke'));");

    const name = readMobile('src/screens/NameSheet.tsx');
    expect(name).toContain('testID="name-ask-sub"');
    expect(name).toContain('testID="name-first-reaction"');
    expect(name).toContain('nameConfirmDelayMs(isReduceMotion())');
    expect(name).toContain("t('name.firstReaction', { name: confirmedName })");
    expect(name).toContain('testID="name-cancel"');

    // 신규 i18n 키 브랜드·톤 가드(느낌표·과장·재촉 0, ko/en 짝 일치)
    const keys = [
      'intro.awoke',
      'intro.skip',
      'intro.skip.a11y',
      'name.askSub',
      'name.firstReaction',
      'widget.note.morning',
      'widget.note.day',
      'widget.note.evening',
      'widget.note.night',
      'widget.note.asleep',
      'widget.note.sleepy',
      'widget.state.awake',
      'widget.state.sleepy',
      'widget.state.asleep',
      'widget.a11y',
    ] as const;
    for (const k of keys) {
      expect(ko[k], `ko:${k}`).toBeTruthy();
      expect(en[k], `en:${k}`).toBeTruthy();
      expect(ko[k], `ko:${k}`).not.toMatch(/[!！]/);
      expect(en[k], `en:${k}`).not.toMatch(/[!！]|Mongmang/i);
    }
  });
});

describe('목표 2-2: 낮 교감 마이크로 생명감 — Reduce Motion · 애도 · sleepRelease · M4 72h 고요 · listView 비간섭', () => {
  const base = {
    t: 5000,
    petAt: -1e9,
    feedAt: -1e9,
    night: 0,
    rm: false,
    mourn: false,
    quiet: false,
    releasing: false,
    rubbing: 0,
    answering: false,
  };

  it('평상시 낮에는 호흡 고리·미세 고개/시선·쓰다듬기/밥 반응 빛결이 살아 움직이고 몸 크기 필드는 0이다', () => {
    const idleA = microAliveAt({ ...base, t: 1800 });
    const idleB = microAliveAt({ ...base, t: 3400 });
    expect(idleA.breathRing).not.toBe(idleB.breathRing);
    expect(Math.abs(idleA.breathRing - 1)).toBeLessThanOrEqual(0.03);
    expect(Math.abs(idleA.microTilt)).toBeLessThanOrEqual(0.015);
    expect(idleA.petEyeMix).toBe(0);
    expect(idleA.petGlow).toBe(1);
    expect(idleA.feedGlow).toBe(1);
    expect(Object.keys(idleA).filter((k) => /^(s|sx|sy|scale)$/.test(k))).toEqual([]);

    // 쓰다듬기 직후(0..PET_MICRO_MS): 짧은 기쁨 눈 섞임 + 번짐 온기
    const petMid = microAliveAt({ ...base, t: 5000, petAt: 5000 - PET_MICRO_MS / 2 });
    expect(petMid.petGlow).toBeGreaterThan(1.05);
    expect(petMid.petEyeMix).toBeGreaterThan(0.5);
    const petAfter = microAliveAt({ ...base, t: 5000, petAt: 5000 - PET_MICRO_MS - 10 });
    expect(petAfter.petGlow).toBe(1);
    expect(petAfter.petEyeMix).toBe(0);

    // 밥·간식 도착 뒤(DRINK_MS..DRINK_MS+FEED_GLOW_MS): 먹 고임 온기
    const feedMid = microAliveAt({ ...base, t: 10_000, feedAt: 10_000 - DRINK_MS - FEED_GLOW_MS / 2 });
    expect(feedMid.feedGlow).toBeGreaterThan(1.04);
    const feedAfter = microAliveAt({ ...base, t: 10_000, feedAt: 10_000 - DRINK_MS - FEED_GLOW_MS - 10 });
    expect(feedAfter.feedGlow).toBe(1);
  });

  it('OS Reduce Motion · 애도 날(mourn) · M4 72h 고요(quiet) · sleepRelease(releasing) · 밤(night>0.05)에서는 완전 중립 정지(REST)', () => {
    const activePetFeed = { ...base, t: 10_000, petAt: 9700, feedAt: 10_000 - DRINK_MS - 500 };
    expect(microAliveAt({ ...activePetFeed, rm: true })).toEqual(MICRO_ALIVE_REST);
    expect(microAliveAt({ ...activePetFeed, mourn: true })).toEqual(MICRO_ALIVE_REST);
    expect(microAliveAt({ ...activePetFeed, quiet: true })).toEqual(MICRO_ALIVE_REST);
    expect(microAliveAt({ ...activePetFeed, releasing: true })).toEqual(MICRO_ALIVE_REST);
    expect(microAliveAt({ ...activePetFeed, night: 0.2 })).toEqual(MICRO_ALIVE_REST);
  });

  it('대답 중(answering) 또는 문지르기(rubbing=1) 중에는 idle 미세 고개/시선·petEyeMix가 겹치지 않는다', () => {
    const duringAnswer = microAliveAt({ ...base, t: 5000, petAt: 4700, answering: true });
    expect(duringAnswer.microTilt).toBe(0);
    expect(duringAnswer.microGx).toBe(0);
    expect(duringAnswer.microGy).toBe(0);
    expect(duringAnswer.petEyeMix).toBe(0);

    const duringRub = microAliveAt({ ...base, t: 5000, petAt: 4700, rubbing: 1 });
    expect(duringRub.microTilt).toBe(0);
    expect(duringRub.petEyeMix).toBe(0);
  });

  it('[M2] SoundEngine: 백그라운드(suspended) 햅틱 누수 0 & playAudioOnly로 received 이중 햅틱 차단', () => {
    let t = 0;
    const timeouts: { at: number; fn: () => void }[] = [];
    const created: SoundId[] = [];
    const hapticsFired: Haptic[] = [];
    const timers: Timers = {
      now: () => t,
      setTimeout: (fn, ms) => {
        timeouts.push({ at: t + ms, fn });
        return timeouts.length;
      },
      setInterval: () => 0,
      clearInterval: () => {},
    };
    const backend: Backend = {
      create: (id) => {
        created.push(id);
        return { setVolume: () => {}, setRate: () => {}, play: () => {}, stop: () => {}, onEnd: () => {} };
      },
      haptic: (h) => hapticsFired.push(h),
    };
    const eng = new SoundEngine(backend, timers, { ...DEFAULT_SOUND_SETTINGS }, () => 0.5);

    // 1. playAudioOnly('inkDropLand'): 소리 1회만 나고 햅틱은 0회(SOUND_MAP 원형은 유지)
    expect(eng.playAudioOnly('inkDropLand')).toBe(true);
    expect(created).toEqual(['ink_drop']);
    expect(hapticsFired).toHaveLength(0);
    expect(SOUND_MAP.inkDropLand.haptics).toEqual([{ atMs: 0, haptic: { kind: 'impact', style: 'soft' } }]);

    // 2. suspended 상태에서는 새 play('pet')·play('inkDropLand')도 소리·햅틱 모두 0회
    t += 2000;
    eng.suspend();
    expect(eng.play('pet')).toBe(false);
    expect(eng.play('inkDropLand')).toBe(false);
    expect(created).toHaveLength(1);
    expect(hapticsFired).toHaveLength(0);

    // 3. 이미 예약된 지연 햅틱(morningLift 1600ms)도 suspend 뒤에는 발화 0회
    eng.resume();
    t += 2000;
    expect(eng.play('morningLift')).toBe(true);
    eng.suspend();
    t += 2000;
    for (const item of timeouts.splice(0)) item.fn();
    expect(hapticsFired).toHaveLength(0);
  });

  it('GameHome·GameApp 배선: shapeLock·SoundEngine 단일화·quiet/sleepRelease 전달·listView 비간섭을 유지한다', () => {
    const home = readMobile('src/screens/GameHome.tsx');
    expect(home).toContain('microAliveAt({');
    expect(home).toContain('quiet: quietSV.value');
    expect(home).toContain('releasing: releasingSV.value');
    expect(home).toContain('...lockShape(v3On, sx, sy)');
    expect(home).not.toContain('triggerHaptic');

    const app = readMobile('src/game/GameApp.tsx');
    expect(app).toContain('quietActive={quietActive}');
    expect(app).toContain('releasing={release !== null}');
    expect(app).toContain("const active = AppState.currentState === 'active' || AppState.currentState == null;");
    expect(app).toContain("sound.playAudioOnly('inkDropLand');");
    expect(app).toContain('syncWidgetValue(state, {');
  });
});
