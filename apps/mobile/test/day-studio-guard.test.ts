// 낮 서실 3기둥 · 뭉실단 4친구 가드(dayStudioGuard) · 97종 30일 데이터팩 · 비침습 스토어(mong.dayStudio.v1) 단위 테스트.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mem = new Map<string, string>();
vi.mock('../src/game/storage', () => ({
  kv: {
    getString: (k: string) => mem.get(k),
    set: (k: string, v: string) => {
      mem.set(k, v);
    },
    remove: (k: string) => {
      mem.delete(k);
    },
  },
}));

vi.mock('@shopify/react-native-skia', () => ({
  Skia: { Image: { MakeImageFromEncoded: () => null }, Data: { fromURI: async () => null } },
}));
vi.mock('react-native', () => ({ Image: { resolveAssetSource: () => null } }));

import {
  MONG_DAYTIME_PACK,
  isQuietNightWindowKst,
  pickMoodBridgeById,
  pickSnackOrPetReaction,
  pickTodayCareRoutines,
  pickTodayMungsilVisit,
  pickTodayWalkLetter,
  resolveTodayMungsilFriend,
} from '../src/content/daytimeContent';
import { evaluateDayStudioGuard, isDayStudioStateR11Clean } from '../src/dayStudio/dayStudioGuard';
import {
  DAY_STUDIO_STORAGE_KEY,
  claimIreWeekKeepsake,
  claimMungsilAlbumReward,
  completeDayBreath,
  completeDayCareRoutine,
  dismissFirst60Guide,
  ensureTodayAssignedFriend,
  exchangeMungsilGift,
  getDayStudioState,
  giveDaySnack,
  isSupporterDismissedRecently,
  markFirstMorningSeen,
  recordCrisisOrMournAt,
  recordDayPet,
  recordPostcardShared,
  recordSupporterDismissed,
  resetDayStudioState,
  selectDayMoodInk,
  setMungsilVisitorsEnabled,
} from '../src/dayStudio/dayStudioStore';

// KST 2026-12-26 14:00 (= UTC 05:00)
const DAY_KST_MS = Date.UTC(2026, 11, 26, 5, 0, 0);
// KST 2026-12-26 22:30 (= UTC 13:30)
const NIGHT_KST_MS = Date.UTC(2026, 11, 26, 13, 30, 0);
// KST 2026-12-27 04:30 (= UTC 19:30)
const DAWN_KST_MS = Date.UTC(2026, 11, 26, 19, 30, 0);

beforeEach(() => {
  mem.clear();
  resetDayStudioState();
});

describe('30일 정품 데이터팩(97종) 직접 연동 검증', () => {
  it('총 97종(산책 20 + 뭉실단 20 + 기분 25 + 돌봄 16 + 간식/쓰다듬기 16) 및 R11 컴플라이언스를 만족한다', () => {
    expect(MONG_DAYTIME_PACK.walkLetters).toHaveLength(20);
    expect(MONG_DAYTIME_PACK.mungsilVisits).toHaveLength(20);
    expect(MONG_DAYTIME_PACK.moodBridges).toHaveLength(25);
    expect(MONG_DAYTIME_PACK.daytimeCareRoutines).toHaveLength(16);
    expect(MONG_DAYTIME_PACK.snackAndPetReactions).toHaveLength(16);
    expect(
      MONG_DAYTIME_PACK.walkLetters.length +
        MONG_DAYTIME_PACK.mungsilVisits.length +
        MONG_DAYTIME_PACK.moodBridges.length +
        MONG_DAYTIME_PACK.daytimeCareRoutines.length +
        MONG_DAYTIME_PACK.snackAndPetReactions.length,
    ).toBe(97);
    expect(MONG_DAYTIME_PACK.r11Compliance.zeroTrace).toBe(true);
    expect(MONG_DAYTIME_PACK.r11Compliance.zeroGuilt).toBe(true);
    expect(MONG_DAYTIME_PACK.r11Compliance.nightQuietIsolated).toBe(true);
  });

  it('21:00~05:59 KST 고요한 밤 구간에는 산책 편지와 뭉실단 방문이 항상 null이다', () => {
    expect(isQuietNightWindowKst(DAY_KST_MS)).toBe(false);
    expect(isQuietNightWindowKst(NIGHT_KST_MS)).toBe(true);
    expect(isQuietNightWindowKst(DAWN_KST_MS)).toBe(true);
    expect(pickTodayWalkLetter(DAY_KST_MS)).not.toBeNull();
    expect(pickTodayMungsilVisit(DAY_KST_MS)).not.toBeNull();
    expect(pickTodayWalkLetter(NIGHT_KST_MS)).toBeNull();
    expect(pickTodayMungsilVisit(NIGHT_KST_MS)).toBeNull();
    expect(pickTodayMungsilVisit(DAWN_KST_MS)).toBeNull();
  });

  it('연속 4일간 뭉실단 4친구(폭솜·졸구·뽀귄·도톨령)가 빠짐없이 순환한다', () => {
    const seen = new Set<string>();
    for (let d = 0; d < 4; d++) {
      const visit = pickTodayMungsilVisit(DAY_KST_MS + d * 86_400_000);
      expect(visit).not.toBeNull();
      seen.add(visit!.friendId);
    }
    expect([...seen].sort()).toEqual(['dotolryeong', 'jolgu', 'poksom', 'ppogwin']);
  });

  it('기분 브리지·돌봄 4종·간식/쓰다듬기 반응이 결정론적으로 조회된다', () => {
    const bridge = pickMoodBridgeById('calm', DAY_KST_MS);
    expect(bridge.suggestedWordChips).toHaveLength(3);
    expect(bridge.nightWhisper.length).toBeGreaterThan(5);
    expect(bridge.morningHanjiScroll.length).toBeGreaterThan(5);
    expect(pickTodayCareRoutines(DAY_KST_MS)).toHaveLength(4);
    expect(pickSnackOrPetReaction('snack_gotgam', 3).actionLabelKr).toBe('곶감');
    expect(pickSnackOrPetReaction('pet', 2).actionLabelKr).toBe('쓰다듬기');
  });
});

describe('dayStudioGuard — 밤 분리 · K3/애도 72h fail-closed · R11 무추적', () => {
  it('낮 서실 기본 상태(visitorsEnabled: true)에서는 뭉실단 방문·선물·산책 편지·숨고르기를 허용한다', () => {
    const d = evaluateDayStudioGuard({
      nowMs: DAY_KST_MS,
      phase: 'awake',
      isCrisis: false,
      isMourn: false,
      visitorsEnabled: true,
    });
    expect(d.nightIsolated).toBe(false);
    expect(d.crisisOrMournQuiet).toBe(false);
    expect(d.showMungsilVisitors).toBe(true);
    expect(d.showDayGifts).toBe(true);
    expect(d.showWalkLetters).toBe(true);
    expect(d.allowBreathCare).toBe(true);
    expect(d.allowSupporterEntry).toBe(true);
  });

  it('밤 시간대(21:00~05:59) 또는 asleep 상태에서는 4친구 방문·선물·서포터를 완전 분리한다', () => {
    for (const input of [
      { nowMs: NIGHT_KST_MS, phase: 'awake' as const },
      { nowMs: DAY_KST_MS, phase: 'asleep' as const },
    ]) {
      const d = evaluateDayStudioGuard({
        ...input,
        isCrisis: false,
        isMourn: false,
        visitorsEnabled: true,
      });
      expect(d.nightIsolated).toBe(true);
      expect(d.showMungsilVisitors).toBe(false);
      expect(d.showDayGifts).toBe(false);
      expect(d.showWalkLetters).toBe(false);
      expect(d.allowSupporterEntry).toBe(false);
    }
  });

  it('K3 위기 · 애도 당일 및 직후 72시간(비정상 타임스탬프 fail-closed 포함)에는 방문·선물·서포터를 차단하고 고요한 숨고르기만 허용한다', () => {
    const cases = [
      { isCrisis: true, isMourn: false, lastCrisisOrMournAtMs: null },
      { isCrisis: false, isMourn: true, lastCrisisOrMournAtMs: null },
      { isCrisis: false, isMourn: false, lastCrisisOrMournAtMs: DAY_KST_MS - 36 * 3600 * 1000 },
      { isCrisis: false, isMourn: false, lastCrisisOrMournAtMs: Number.NaN },
      { isCrisis: false, isMourn: false, lastCrisisOrMournAtMs: DAY_KST_MS + 60_000 },
    ];
    for (const c of cases) {
      const d = evaluateDayStudioGuard({
        nowMs: DAY_KST_MS,
        phase: 'awake',
        visitorsEnabled: true,
        ...c,
      });
      expect(d.crisisOrMournQuiet).toBe(true);
      expect(d.showMungsilVisitors).toBe(false);
      expect(d.showDayGifts).toBe(false);
      expect(d.allowSupporterEntry).toBe(false);
      expect(d.allowBreathCare).toBe(true);
    }
  });
});

describe('dayStudioStore (mong.dayStudio.v1) — packages/core 무변경 & R11 무추적', () => {
  it('기본값이 unify-mungsil-world 정식 ON이며 모든 갱신 상태가 R11 무추적 키 불변식을 만족한다', () => {
    const init = getDayStudioState();
    expect(init.visitors.enabled).toBe(true);
    expect(isDayStudioStateR11Clean(init)).toBe(true);

    recordDayPet();
    giveDaySnack(2);
    completeDayCareRoutine('MDR-01', DAY_KST_MS);
    completeDayBreath(DAY_KST_MS);
    selectDayMoodInk('warm', DAY_KST_MS);
    exchangeMungsilGift('ppogwin', DAY_KST_MS);
    setMungsilVisitorsEnabled(false);

    const savedRaw = mem.get(DAY_STUDIO_STORAGE_KEY);
    expect(savedRaw).toBeTruthy();
    const parsed = JSON.parse(savedRaw!);
    expect(isDayStudioStateR11Clean(parsed)).toBe(true);
    expect(parsed.visitors.enabled).toBe(false);
    expect(parsed.visitors.collectedSeals).toContain('ppogwin');
    expect(parsed.moodInk?.moodId).toBe('warm');
  });

  it('K3/애도 72h 쿨다운: 기록 시점부터 24h·71h59m에는 fail-closed 차단, 72h+ 경과 시 자동 해제 및 GameApp 런타임 배선 검증', () => {
    const t0 = DAY_KST_MS;
    const saved = recordCrisisOrMournAt(t0);
    expect(saved.lastCrisisOrMournAtMs).toBe(t0);
    expect(isDayStudioStateR11Clean(saved)).toBe(true);

    // 24시간 경과 (다음 날 낮 14:00 KST) — 차단
    const at24h = evaluateDayStudioGuard({
      nowMs: t0 + 24 * 3600 * 1000,
      phase: 'awake',
      isCrisis: false,
      isMourn: false,
      lastCrisisOrMournAtMs: saved.lastCrisisOrMournAtMs,
      visitorsEnabled: true,
    });
    expect(at24h.crisisOrMournQuiet).toBe(true);
    expect(at24h.showMungsilVisitors).toBe(false);
    expect(at24h.showDayGifts).toBe(false);
    expect(at24h.allowSupporterEntry).toBe(false);

    // 71시간 59분 경과 — 여전히 차단
    const at71h59m = evaluateDayStudioGuard({
      nowMs: t0 + (72 * 3600 - 60) * 1000,
      phase: 'awake',
      isCrisis: false,
      isMourn: false,
      lastCrisisOrMournAtMs: saved.lastCrisisOrMournAtMs,
      visitorsEnabled: true,
    });
    expect(at71h59m.crisisOrMournQuiet).toBe(true);
    expect(at71h59m.showMungsilVisitors).toBe(false);

    // 72시간 1분 경과 (낮 14:01 KST) — 정상 해제
    const at72h01m = evaluateDayStudioGuard({
      nowMs: t0 + (72 * 3600 + 60) * 1000,
      phase: 'awake',
      isCrisis: false,
      isMourn: false,
      lastCrisisOrMournAtMs: saved.lastCrisisOrMournAtMs,
      visitorsEnabled: true,
    });
    expect(at72h01m.crisisOrMournQuiet).toBe(false);
    expect(at72h01m.showMungsilVisitors).toBe(true);
    expect(at72h01m.showDayGifts).toBe(true);
    expect(at72h01m.allowSupporterEntry).toBe(true);

    // GameApp.tsx 런타임 배선 정적 확인
    const appSrc = readFileSync(path.join(__dirname, '../src/game/GameApp.tsx'), 'utf8');
    expect(appSrc).toContain('recordCrisisOrMournAt(');
    expect(appSrc).toContain('lastCrisisOrMournAtMs: dayStudio.lastCrisisOrMournAtMs');
  });

  it('v7 Day-1~7 리텐션 훅: 초기 미수집([]) · 비연속 4일 내 4친구 전원 도감 보장 · 4/4 다과회 +5 · 첫 60초 체인 · 첫 이레 +7 · 7일 닫기 쿨다운 · R11 100% 청결', () => {
    const init = getDayStudioState();
    expect(init.seenLetterIds).toEqual([]);
    expect(init.visitors.collectedSeals).toEqual([]);
    expect(init.first60GuideStep).toBe('pet');
    expect(init.firstMorningSeen).toBe(false);
    expect(init.postcardsSharedCount).toBe(0);
    expect(init.claimedIreWeeks).toEqual([]);

    // 첫 60초 체인: pet -> mood -> done
    expect(recordDayPet().first60GuideStep).toBe('mood');
    expect(selectDayMoodInk('warm', DAY_KST_MS).first60GuideStep).toBe('done');
    expect(dismissFirst60Guide().first60GuideStep).toBe('done');

    // 비연속 4일(Day 0, Day 4, Day 8, Day 12 — 기존 %4였으면 4번 모두 같은 친구였던 케이스!)에서도 4친구 전원 보장
    const met: string[] = [];
    for (let i = 0; i < 4; i++) {
      const tDay = DAY_KST_MS + i * 4 * 86_400_000;
      const fid = ensureTodayAssignedFriend(tDay);
      expect(fid).not.toBeNull();
      met.push(fid!);
      exchangeMungsilGift(fid!, tDay);
    }
    expect(met).toEqual(['poksom', 'jolgu', 'ppogwin', 'dotolryeong']);
    expect(getDayStudioState().visitors.collectedSeals).toHaveLength(4);
    expect(resolveTodayMungsilFriend(NIGHT_KST_MS, getDayStudioState().visitors)).toBeNull();

    // 4/4 완성 보상 (+5, 1회 한정)
    const beforeAlbum = getDayStudioState().inkDrops;
    const afterAlbum = claimMungsilAlbumReward();
    expect(afterAlbum.inkDrops).toBe(beforeAlbum + 5);
    expect(afterAlbum.visitors.albumRewardClaimed).toBe(true);
    expect(claimMungsilAlbumReward().inkDrops).toBe(afterAlbum.inkDrops);

    // 첫 아침 + 엽서 공유 누적 + 첫 이레(+7, 1회 한정) + 서포터 7일 닫기 쿨다운
    expect(markFirstMorningSeen().firstMorningSeen).toBe(true);
    recordPostcardShared();
    recordPostcardShared();
    expect(recordPostcardShared().postcardsSharedCount).toBe(3);

    const beforeIre = getDayStudioState().inkDrops;
    const afterIre = claimIreWeekKeepsake(1);
    expect(afterIre.inkDrops).toBe(beforeIre + 7);
    expect(afterIre.claimedIreWeeks).toEqual([1]);
    expect(claimIreWeekKeepsake(1).inkDrops).toBe(afterIre.inkDrops);

    const dismissed = recordSupporterDismissed(DAY_KST_MS);
    expect(isSupporterDismissedRecently(dismissed, DAY_KST_MS + 6 * 86_400_000)).toBe(true);
    expect(isSupporterDismissedRecently(dismissed, DAY_KST_MS + 7 * 86_400_000)).toBe(false);
    expect(isDayStudioStateR11Clean(getDayStudioState())).toBe(true);
  });
});
