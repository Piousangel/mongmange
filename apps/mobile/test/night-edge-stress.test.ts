// 야간 10/10 엣지케이스 스트레스 테스트 스위트:
// - 손상된 localStorage/dayStudioStore JSON · 저장소 예외(오프라인/사생활 모드) 복구
// - 비정상 시각(NaN/Infinity) fail-closed · 24자+ 초장문 이름 · 빈 상태 방어
// - KST 경계 시각(05:59→06:00, 20:59→21:00) · K3/애도 71h59m vs 72h01m 경계
// - 200% 폰트 배율 & 소형 화면(320×568, 360×640) · en/02 NBSP · MoodChip >=44pt 터치 타깃
// - AI 디자인 티 7종(플라스틱 borderBottomWidth, 평면 초승달·점 별·UFO 타원·3+2 비대칭·원형 글자 배지) 0% 영구 가드
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mem = new Map<string, string>();
let throwOnRead = false;
let throwOnWrite = false;

vi.mock('../src/game/storage', () => ({
  kv: {
    getString: (k: string) => {
      if (throwOnRead) throw new Error('SecurityError: storage blocked');
      return mem.get(k);
    },
    set: (k: string, v: string) => {
      if (throwOnWrite) throw new Error('QuotaExceededError');
      mem.set(k, v);
    },
    remove: (k: string) => {
      if (throwOnWrite) throw new Error('QuotaExceededError');
      mem.delete(k);
    },
  },
}));

vi.mock('@shopify/react-native-skia', () => ({
  Skia: { Image: { MakeImageFromEncoded: () => null }, Data: { fromURI: async () => null } },
}));
vi.mock('react-native', () => ({ Image: { resolveAssetSource: () => null } }));

import {
  MOOD_ORDER,
  isQuietNightWindowKst,
  kstEpochDay,
  pickMoodBridgeById,
  pickSnackOrPetReaction,
  pickTodayCareRoutines,
  pickTodayMungsilVisit,
  pickTodayWalkLetter,
  studyTimeSlotKst,
} from '../src/content/daytimeContent';
import { evaluateDayStudioGuard, isDayStudioStateR11Clean } from '../src/dayStudio/dayStudioGuard';
import {
  DAY_STUDIO_STORAGE_KEY,
  completeDayCareRoutine,
  createInitialDayStudioState,
  getDayStudioState,
  giveDaySnack,
  recordDayPet,
  reloadDayStudioFromStorage,
  resetDayStudioState,
  sanitizeDayStudioState,
} from '../src/dayStudio/dayStudioStore';
import { FEATURE_DEFAULTS } from '../src/features';
import { setLanguagePref, tIn, wakeClock } from '../src/i18n';
import { evaluatePaywallGuard } from '../src/monetization/paywallGuard';
import { nameInputState } from '../src/screens/nameInput';
import {
  cloudSidesStacked,
  inkSticksLeft,
  nightLineTop,
  nightToastTop,
  recoverInputFontSize,
} from '../src/screens/screenA11yLayout';

const KST = 540;
const kstAt = (y: number, m: number, d: number, hh: number, mm: number, ss = 0) =>
  Date.UTC(y, m - 1, d, hh, mm, ss) - KST * 60_000;

beforeEach(() => {
  throwOnRead = false;
  throwOnWrite = false;
  mem.clear();
  resetDayStudioState();
  setLanguagePref('ko');
});

describe('1. 손상된 localStorage / dayStudioStore JSON & 저장소 예외 복구', () => {
  it('손상·잘못된 JSON 페이로드가 저장소에 있어도 크래시 0건으로 안전 초기화된다', () => {
    const corruptedPayloads = [
      '{truncated-json',
      'null',
      '[]',
      '"hello"',
      '12345',
      '{"v":999,"inkDrops":500}',
      '{"v":1,"inkDrops":-999,"snackCount":"bad","petCount":null,"visitors":["bad"],"moodInk":{"dayKey":"x","moodId":"invalid"}}',
      '{"v":1,"inkDrops":1e9,"completedCareIds":[1,null,"ok"],"shelfPropIds":["bad-prop"]}',
    ];

    for (const payload of corruptedPayloads) {
      mem.set(DAY_STUDIO_STORAGE_KEY, payload);
      const recovered = reloadDayStudioFromStorage();
      expect(recovered.v).toBe(1);
      expect(recovered.inkDrops).toBeGreaterThanOrEqual(0);
      expect(recovered.inkDrops).toBeLessThanOrEqual(999);
      expect(recovered.shelfPropIds.length).toBeGreaterThan(0);
      expect(typeof recovered.visitors.enabled).toBe('boolean');
      expect(isDayStudioStateR11Clean(recovered)).toBe(true);
    }
  });

  it('프로토타입 오염(__proto__/constructor/prototype) 키가 저장소에 주입돼도 차단된다', () => {
    const poisoned = JSON.parse(
      '{"v":1,"visitors":{"enabled":true,"collectedSeals":["poksom","poksom","invalid"],"chosenReplyByVisitId":{"__proto__":"polluted","constructor":"bad","prototype":"bad","MV-01":"c1"}}}',
    );
    const clean = sanitizeDayStudioState(poisoned);
    expect(Object.prototype.hasOwnProperty.call(clean.visitors.chosenReplyByVisitId, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean.visitors.chosenReplyByVisitId, 'constructor')).toBe(false);
    expect(clean.visitors.chosenReplyByVisitId['MV-01']).toBe('c1');
    expect(clean.visitors.collectedSeals).toEqual(['poksom']);
  });

  it('오프라인·사생활 모드로 storage 읽기/쓰기가 예외를 던져도 메모리 상태로 정상 동작한다', () => {
    throwOnRead = true;
    const cold = reloadDayStudioFromStorage();
    expect(cold).toEqual(createInitialDayStudioState());

    throwOnRead = false;
    throwOnWrite = true;
    const afterPet = recordDayPet();
    expect(afterPet.petCount).toBe(1);
    expect(afterPet.inkDrops).toBe(13);
    expect(getDayStudioState().petCount).toBe(1);
  });

  it('비정상 수치(NaN/Infinity/음수) 입력에도 크래시·NaN 오염 0건 및 fail-closed 유지', () => {
    for (const badMs of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(isQuietNightWindowKst(badMs)).toBe(true);
      expect(studyTimeSlotKst(badMs)).toBe('night');
      expect(kstEpochDay(badMs)).toBe(0);
      expect(pickTodayWalkLetter(badMs)).toBeNull();
      expect(pickTodayMungsilVisit(badMs)).toBeNull();
      expect(pickMoodBridgeById('calm', badMs)).toBeTruthy();
      expect(pickTodayCareRoutines(badMs)).toHaveLength(4);
      expect(pickTodayCareRoutines(badMs).every((r) => Boolean(r && r.id))).toBe(true);
    }
    expect(pickSnackOrPetReaction('pet', Number.NaN).dialogue.length).toBeGreaterThan(0);

    const before = getDayStudioState().inkDrops;
    const snackRes = giveDaySnack(Number.NaN);
    expect(Number.isFinite(snackRes.state.inkDrops)).toBe(true);
    expect(snackRes.state.inkDrops).toBe(before);

    const careRes = completeDayCareRoutine('MDR-01', Number.NaN, Number.NaN);
    expect(Number.isFinite(careRes.inkDrops)).toBe(true);
  });
});

describe('2. 24자+ 초장문 이름 · 빈 상태 입력 경계 검증', () => {
  it('빈 문자열·공백·24자+ 한글·32자+ 영문·숫자 7연속·이모지를 안전하게 거부한다', () => {
    expect(nameInputState('')).toEqual({ ok: false, text: null, message: null, fallback: false });
    expect(nameInputState('   ')).toEqual({ ok: false, text: null, message: null, fallback: false });
    expect(nameInputState('몽망이서실한옥먹방울겨울밤달빛호롱불산책편지스물여덟밤').message).toBe('name.err.length');
    expect(nameInputState('MongmangiSupercalifragilisticName').message).toBe('name.err.length');
    expect(nameInputState('1234567').message).toBe('name.err.digits');
    expect(nameInputState('몽망이✨🌙').message).toBe('name.err.chars');
    expect(nameInputState('몽망이')).toMatchObject({ ok: true, text: '몽망이', message: null });
    expect(nameInputState('Mongmangi')).toMatchObject({ ok: true, text: 'Mongmangi', message: null });
  });
});

describe('3. KST 경계 시각(05:59→06:00, 20:59→21:00) 정밀 전환 검증', () => {
  it('05:59:59 KST는 고요한 밤, 06:00:00 KST는 낮 아침 서실로 정확히 전환된다', () => {
    const t0559 = kstAt(2026, 12, 26, 5, 59, 59);
    const t0600 = kstAt(2026, 12, 26, 6, 0, 0);

    expect(isQuietNightWindowKst(t0559)).toBe(true);
    expect(studyTimeSlotKst(t0559)).toBe('night');
    expect(pickTodayWalkLetter(t0559)).toBeNull();
    expect(pickTodayMungsilVisit(t0559)).toBeNull();
    expect(
      evaluateDayStudioGuard({
        nowMs: t0559,
        phase: 'awake',
        isCrisis: false,
        isMourn: false,
        visitorsEnabled: true,
      }).showMungsilVisitors,
    ).toBe(false);

    expect(isQuietNightWindowKst(t0600)).toBe(false);
    expect(studyTimeSlotKst(t0600)).toBe('morning');
    expect(pickTodayWalkLetter(t0600)).not.toBeNull();
    expect(pickTodayMungsilVisit(t0600)).not.toBeNull();
    expect(
      evaluateDayStudioGuard({
        nowMs: t0600,
        phase: 'awake',
        isCrisis: false,
        isMourn: false,
        visitorsEnabled: true,
      }).showMungsilVisitors,
    ).toBe(true);
  });

  it('20:59:59 KST는 노을 낮 서실, 21:00:00 KST는 고요한 밤으로 정확히 분리된다', () => {
    const t2059 = kstAt(2026, 12, 26, 20, 59, 59);
    const t2100 = kstAt(2026, 12, 26, 21, 0, 0);

    expect(isQuietNightWindowKst(t2059)).toBe(false);
    expect(studyTimeSlotKst(t2059)).toBe('sunset');
    expect(pickTodayMungsilVisit(t2059)).not.toBeNull();

    expect(isQuietNightWindowKst(t2100)).toBe(true);
    expect(studyTimeSlotKst(t2100)).toBe('night');
    expect(pickTodayMungsilVisit(t2100)).toBeNull();
    expect(
      evaluatePaywallGuard({
        supporterStore: true,
        sessionAgeMs: 120_000,
        screen: 'GameHome',
        phase: 'day',
        isCrisis: false,
        isMourn: false,
        nowMs: t2100,
        dayIndex: 14,
        postcardsShared: 5,
        scroll28Completed: false,
      }),
    ).toEqual({ allowed: false, reason: 'blocked_sleep_ritual' });
  });
});

describe('4. K3 위기 · 애도 71h59m vs 72h01m 정밀 경계 검증', () => {
  it('71h59m59s에는 양 가드 모두 차단, 72h01m00s에는 낮 시간대에 정상 해제된다', () => {
    const t0 = kstAt(2026, 12, 26, 14, 0, 0);
    const at71h59m = t0 + (72 * 3600 - 60) * 1000;
    const at72h01m = t0 + (72 * 3600 + 60) * 1000;

    const gBlocked = evaluateDayStudioGuard({
      nowMs: at71h59m,
      phase: 'awake',
      isCrisis: false,
      isMourn: false,
      lastCrisisOrMournAtMs: t0,
      visitorsEnabled: true,
    });
    expect(gBlocked.crisisOrMournQuiet).toBe(true);
    expect(gBlocked.showMungsilVisitors).toBe(false);
    expect(gBlocked.allowSupporterEntry).toBe(false);

    const pBlocked = evaluatePaywallGuard({
      supporterStore: true,
      sessionAgeMs: 180_000,
      screen: 'GameHome',
      phase: 'day',
      isCrisis: false,
      isMourn: false,
      lastCrisisOrMournAtMs: t0,
      nowMs: at71h59m,
      dayIndex: 28,
      postcardsShared: 5,
      scroll28Completed: true,
      source: 'user_settings',
    });
    expect(pBlocked).toEqual({ allowed: false, reason: 'blocked_k3_mourn_cooldown_72h' });

    const gOpen = evaluateDayStudioGuard({
      nowMs: at72h01m,
      phase: 'awake',
      isCrisis: false,
      isMourn: false,
      lastCrisisOrMournAtMs: t0,
      visitorsEnabled: true,
    });
    expect(gOpen.crisisOrMournQuiet).toBe(false);
    expect(gOpen.showMungsilVisitors).toBe(true);
    expect(gOpen.allowSupporterEntry).toBe(true);

    const pOpen = evaluatePaywallGuard({
      supporterStore: true,
      sessionAgeMs: 180_000,
      screen: 'GameHome',
      phase: 'day',
      isCrisis: false,
      isMourn: false,
      lastCrisisOrMournAtMs: t0,
      nowMs: at72h01m,
      dayIndex: 10,
      postcardsShared: 3,
      scroll28Completed: false,
    });
    expect(pOpen.allowed).toBe(true);
  });
});

describe('5. 200% 폰트 · 소형 화면(320×568, 360×640) · en/02 NBSP · AI 디자인 티 0% 영구 가드', () => {
  it('en/02 영어 깨는 시각은 non-breaking space(\\u00A0)로 "6 a.m." 줄바꿈 분리를 원천 차단한다', () => {
    setLanguagePref('en');
    const wake6 = wakeClock(kstAt(2026, 12, 26, 6, 0), KST);
    expect(wake6).toBe('around 6\u00A0a.m.');
    expect(wake6).not.toContain('6 a.m.');
    expect(tIn('en', 'night.stillAsleep', { time: wake6 })).toContain('6\u00A0a.m.');
  });

  it('소형 화면(320×568, 360×640) 및 200% 폰트 배율 순수 레이아웃 계산이 안전 경계를 지킨다', () => {
    expect(inkSticksLeft(64, 320, 4)).toBeGreaterThanOrEqual(8);
    expect(cloudSidesStacked(320, 1)).toBe(true);
    expect(cloudSidesStacked(390, 2)).toBe(true);
    expect(recoverInputFontSize({ width: 320, fs: 2, isWeb: true })).toBeLessThanOrEqual(18);
    const nLine = nightLineTop({ height: 568, insetTop: 20, titleBottom: 140 });
    expect(nLine).toBeGreaterThanOrEqual(154);
    expect(nightToastTop({ height: 568, nightLineY: nLine, subHeight: 44, fs: 2 })).toBeGreaterThanOrEqual(nLine + 58);
  });

  it('supporterStore 기본 false 격리 및 5색 먹물 라벨 일관성(금지어 0건)을 유지한다', () => {
    expect(FEATURE_DEFAULTS.supporterStore).toBe(false);
    expect(MOOD_ORDER).toHaveLength(5);
    for (const m of MOOD_ORDER) {
      const enLabel = tIn('en', `dayStudio.mood.${m}.label`);
      const enDesc = tIn('en', `dayStudio.mood.${m}.desc`);
      expect(enLabel).not.toMatch(/\b(?:calm|mood)\b/i);
      expect(enDesc).not.toMatch(/\b(?:calm|mood)\b/i);
    }
  });

  it('AI 디자인 티 7종 0% 정적 가드: 플라스틱 borderBottomWidth(>1px)·평면 초승달·점 별·UFO 타원·3+2 비대칭·원형 글자 배지 0건', () => {
    const srcRoot = path.join(__dirname, '../src');
    const walkTsx = (dir: string): string[] =>
      readdirSync(dir).flatMap((entry) => {
        const full = path.join(dir, entry);
        return statSync(full).isDirectory() ? walkTsx(full) : /\.(ts|tsx)$/.test(entry) ? [full] : [];
      });

    const plasticHits: string[] = [];
    for (const file of walkTsx(srcRoot)) {
      const raw = readFileSync(file, 'utf8');
      const lines = raw.split('\n');
      lines.forEach((line, idx) => {
        const m = /borderBottomWidth\s*:\s*([0-9.]+)/.exec(line);
        if (m && Number(m[1]) > 1) {
          plasticHits.push(`${path.relative(srcRoot, file)}:${idx + 1}: ${line.trim()}`);
        }
      });
    }
    expect(plasticHits).toEqual([]);

    const gameHomeSrc = readFileSync(path.join(srcRoot, 'screens/GameHome.tsx'), 'utf8');
    expect(gameHomeSrc).not.toContain('NightCrescentMoon');
    expect(gameHomeSrc).not.toContain('v2NightStar');
    expect(gameHomeSrc).not.toContain('v2NightCushion');
    expect(gameHomeSrc).not.toContain('z · z · z');

    const dayHeroSrc = readFileSync(path.join(srcRoot, 'screens/day/DayStudyHero.tsx'), 'utf8');
    expect(dayHeroSrc).not.toContain('NightCrescentMoon');
    expect(dayHeroSrc).not.toContain('starDot');
    expect(dayHeroSrc).not.toContain('cushionMain');
    expect(dayHeroSrc).not.toContain('cushionGuest');

    const moodChipSrc = readFileSync(path.join(srcRoot, 'ui/v2/MoodChip.tsx'), 'utf8');
    expect(moodChipSrc).toContain('hitSlop');
    expect(moodChipSrc).not.toContain('orbText');

    const moodSheetSrc = readFileSync(path.join(srcRoot, 'screens/day/MoodInkSheet.tsx'), 'utf8');
    expect(moodSheetSrc).not.toContain('slice(0, 3)');
    expect(moodSheetSrc).not.toContain('slice(3, 5)');

    // H-1: IntroScreen 한국어 환영 문구는 해요체 100% 일관 (반말 혼용 0건)
    expect(tIn('ko', 'intro.v2.welcomeTitle')).toMatch(/요\.$/);
    expect(tIn('ko', 'intro.v2.welcomeSub')).toMatch(/요\.$/);
    expect(tIn('ko', 'intro.v2.welcomeTitle')).not.toMatch(/이야\.$/);
    expect(tIn('ko', 'intro.v2.welcomeSub')).not.toMatch(/둘게\.$/);

    // M-1: WalkMungsilSheet 카드 아바타 내 단색 캡슐 그림자 0건 (groundShadow={false} 강제)
    const walkSheetSrc = readFileSync(path.join(srcRoot, 'screens/day/WalkMungsilSheet.tsx'), 'utf8');
    const plushCalls = walkSheetSrc.match(/<(?:PlushMongmangi|MungsilFriendPlush)[\s\S]*?\/>/g) ?? [];
    expect(plushCalls.length).toBeGreaterThanOrEqual(3);
    for (const call of plushCalls) {
      expect(call).toContain('groundShadow={false}');
    }
  });
});
