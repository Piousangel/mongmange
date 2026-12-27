// M3(3P 교차심사): 낮/밤 판정이 KST(+9h) 고정이 아니라 사용자 현지 시계(tzOffsetMin)를 따른다.
// - 생략 시 KST(540) 그대로(기존 검증 100% 호환)
// - 해외(예: 뉴욕 UTC-5 = -300분) 사용자는 현지 낮/밤으로 판정
// - NaN·범위 밖 오프셋은 fail-closed(밤 취급)
import { describe, expect, it } from 'vitest';
import {
  KST_TZ_OFFSET_MIN,
  isQuietNightWindowKst,
  localHourOf,
  normalizeTzOffsetMin,
  pickTodayMungsilVisit,
  resolveLocalTzOffsetMin,
  resolveTodayMungsilFriend,
  studyTimeSlotKst,
} from '../src/content/daytimeContent';
import { evaluateDayStudioGuard } from '../src/dayStudio/dayStudioGuard';

// 2026-12-26 05:00 UTC = KST 14:00(낮) = 뉴욕(UTC-5) 00:00(밤)
const KST_DAY_NY_NIGHT = Date.UTC(2026, 11, 26, 5, 0, 0);
// 2026-12-26 15:00 UTC = KST 24:00(밤) = 뉴욕 10:00(아침)
const KST_NIGHT_NY_MORNING = Date.UTC(2026, 11, 26, 15, 0, 0);
const NY = -300;

describe('M3 현지 시계 기준 낮/밤', () => {
  it('tzOffsetMin 생략 시 기존 KST 판정과 동일하다', () => {
    expect(KST_TZ_OFFSET_MIN).toBe(540);
    expect(studyTimeSlotKst(KST_DAY_NY_NIGHT)).toBe('day');
    expect(studyTimeSlotKst(KST_NIGHT_NY_MORNING)).toBe('night');
    expect(studyTimeSlotKst(KST_DAY_NY_NIGHT, KST_TZ_OFFSET_MIN)).toBe('day');
  });

  it('해외 사용자는 현지 시각으로 낮/밤·방문 친구가 정해진다', () => {
    expect(localHourOf(KST_DAY_NY_NIGHT, NY)).toBe(0);
    expect(studyTimeSlotKst(KST_DAY_NY_NIGHT, NY)).toBe('night');
    expect(isQuietNightWindowKst(KST_DAY_NY_NIGHT, NY)).toBe(true);
    expect(resolveTodayMungsilFriend(KST_DAY_NY_NIGHT, null, NY)).toBeNull();

    expect(studyTimeSlotKst(KST_NIGHT_NY_MORNING, NY)).toBe('morning');
    expect(isQuietNightWindowKst(KST_NIGHT_NY_MORNING, NY)).toBe(false);
    expect(resolveTodayMungsilFriend(KST_NIGHT_NY_MORNING, null, NY)).not.toBeNull();
    expect(pickTodayMungsilVisit(KST_NIGHT_NY_MORNING, null, 'en', NY)).not.toBeNull();
  });

  it('비정상 오프셋(NaN·Infinity·범위 밖)은 fail-closed로 밤 취급한다', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, 15 * 60 + 1, -(15 * 60)]) {
      expect(normalizeTzOffsetMin(bad)).toBeNull();
      expect(studyTimeSlotKst(KST_DAY_NY_NIGHT, bad)).toBe('night');
      expect(isQuietNightWindowKst(KST_DAY_NY_NIGHT, bad)).toBe(true);
      expect(resolveTodayMungsilFriend(KST_DAY_NY_NIGHT, null, bad)).toBeNull();
    }
    expect(resolveLocalTzOffsetMin(Number.NaN)).toBeNaN();
    const guard = evaluateDayStudioGuard({
      nowMs: KST_DAY_NY_NIGHT,
      phase: 'awake',
      isCrisis: false,
      isMourn: false,
      visitorsEnabled: true,
      tzOffsetMin: Number.NaN,
    });
    expect(guard.nightIsolated).toBe(true);
    expect(guard.showMungsilVisitors).toBe(false);
    expect(guard.allowSupporterEntry).toBe(false);
  });

  it('시뮬레이션 시계 오프셋이 있으면 그것을, 없으면 기기 시계를 쓴다', () => {
    expect(resolveLocalTzOffsetMin(NY)).toBe(NY);
    expect(resolveLocalTzOffsetMin(540)).toBe(540);
    const device = resolveLocalTzOffsetMin();
    expect(Number.isFinite(device)).toBe(true);
    expect(device).toBe(normalizeTzOffsetMin(-new Date().getTimezoneOffset()) ?? KST_TZ_OFFSET_MIN);
  });
});
