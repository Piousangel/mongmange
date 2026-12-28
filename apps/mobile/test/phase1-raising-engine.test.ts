// Phase 1 낮 키우기 코어 엔진 단위·통합 검증(트랙 2 · feat/mongmang-phase1-raising-1229).
// 1. 뭉실단 5인 Art Lock 불변 규칙 검증(몽망이 · 폭솜 · 졸구 · 뽀귄 · 도톨령, 낮 방문 풀 콩숯 0건)
// 2. QA-3 섭식 안전 전수 정규식 스캔 + 방치 72시간 후 heartWarmth/growthStage 감소 0건 + bodyScaleDelta === 0
// 3. 4갈래 분기 성장(D1 -> D7 -> D21 전이) 및 4개 분기 전원 도달 + 3단계 무페널티 계절 전환 검증
// 4. 3시간 보자기 외출(경주/안동/제주) 출발 -> 1.5h -> 3h 귀환 -> 9:16 엽서/기념품/동행 수령 -> 멱등 중복 차단
// 5. 뭉실단 4친구 방문 스케줄링 · 대사 <= 20자 · 엽서 줄 <= 22자 · 감탄부호/코칭/챗봇 상투어 0건
// 6. 영속 저장·복원(동기 KeyValueStore + 비동기 AsyncKeyValueStore) · 위젯 스냅샷 어댑터 · R11 무추적
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { isR11CleanRecord } from '../src/monetization/paywallGuard';
import raisingContentJson from '../src/raising/raisingContent.data.json';
import {
  ALL_OUTING_POSTCARDS,
  BOJAGI_PROP_LIST,
  GENTLE_CARE_LIST,
  GROWTH_BRANCH_IDS,
  GROWTH_BRANCH_LIST,
  HEART_WARMTH_MAX,
  MUNGSIL_CAST,
  MUNGSIL_CAST_IDS,
  MUNGSIL_CAST_LIST,
  MUNGSIL_VISITOR_IDS,
  MUNGSIL_VISITORS,
  OUTING_DESTINATIONS,
  OUTING_DESTINATION_IDS,
  OUTING_DESTINATION_LIST,
  OUTING_DURATION_MS,
  PHASE1_RAISING_STORAGE_KEY,
  REFRESHMENT_IDS,
  REFRESHMENT_LIST,
  TEA_AROMA_MAX,
  applyRaisingAction,
  claimOutingReturn,
  createInitialCareProgress,
  createInitialFriendVisitLedger,
  createInitialOutingArchive,
  createInitialPhase1RaisingState,
  createPhase1RaisingStore,
  departForOuting,
  deserializePhase1RaisingState,
  evaluateGrowthState,
  getFriendVisitContent,
  getOutingStatus,
  getResolvedGrowth,
  isValidEpochMs,
  loadRaisingStateAsync,
  packBojagi,
  recordFriendGreeting,
  reducePhase1Raising,
  refreshTeaCupForDay,
  resolveDefaultStorage,
  resolveDominantTemperament,
  resolveRaisingVisitSlot,
  resolveSafeHorizontalScale,
  sanitizePhase1RaisingState,
  saveRaisingStateAsync,
  scheduleDayFriendVisits,
  serializePhase1RaisingState,
  toRaisingWidgetSnapshot,
  usePhase1Raising,
  validateArtLockIntegrity,
  type AsyncKeyValueStore,
  type GrowthBranchId,
  type KeyValueStore,
  type MungsilVisitorId,
  type Phase1RaisingAction,
  type Phase1RaisingState,
  type RefreshmentId,
  type UsePhase1RaisingValue,
} from '../src/raising';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const RAISING_DIR = path.resolve(__dirname, '../src/raising');
const QA3_FORBIDDEN_RE = /full|hungr|starv|배불|그만|충분|다 먹|많이 먹|허기|배고|굶/i;
const EXCLAMATION_RE = /[!！]/;
const COACHING_RE = /해\s*보세요|보세요/;
const CHATBOT_CLICHE_RE = /수고했어요|응원해요|힘내세요|잘했어요|괜찮아요/;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

function charLen(text: string): number {
  return [...text].length;
}

/** KST(UTC+9) 기준 시각 생성 */
function kstMs(year: number, month1: number, day: number, hour: number, min = 0): number {
  return Date.UTC(year, month1 - 1, day, hour - 9, min, 0);
}

function createMemoryKV(): KeyValueStore & { readonly map: Map<string, string> } {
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

function createMemoryAsyncKV(): AsyncKeyValueStore & { readonly map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: async (k) => map.get(k) ?? null,
    setItem: async (k, v) => {
      map.set(k, v);
    },
    removeItem: async (k) => {
      map.delete(k);
    },
  };
}

describe('1. 뭉실단 5인 정본 메타 & Art Lock 불변 규칙', () => {
  it('정본 5인(몽망이 · 폭솜 · 졸구 · 뽀귄 · 도톨령)만 등록되며 낮 방문 풀에는 콩숯이 없다', () => {
    expect(MUNGSIL_CAST_IDS).toEqual(['mongmang', 'poksom', 'jolgu', 'ppogwin', 'dotolryeong']);
    expect(MUNGSIL_VISITOR_IDS).toEqual(['poksom', 'jolgu', 'ppogwin', 'dotolryeong']);
    expect(MUNGSIL_CAST_LIST).toHaveLength(5);
    expect(MUNGSIL_VISITORS).toHaveLength(4);
    expect((MUNGSIL_CAST_IDS as readonly string[]).includes('kongsut')).toBe(false);
    expect((MUNGSIL_VISITOR_IDS as readonly string[]).includes('kongsut')).toBe(false);
  });

  it('5인 전원 Art Lock 계약 검증 통과(폭솜 반전 금지 · 뽀귄 무볼터치 · 도톨령 무팔/무볼터치/무새싹 · 몽망이 만두/둥근귀/붓꼬리/감0/작대기0)', () => {
    for (const spec of MUNGSIL_CAST_LIST) {
      expect(validateArtLockIntegrity(spec), spec.id).toEqual([]);
    }

    expect(MUNGSIL_CAST.mongmang.artLock.manduShape).toBe(true);
    expect(MUNGSIL_CAST.mongmang.artLock.roundEars).toBe(true);
    expect(MUNGSIL_CAST.mongmang.artLock.brushTail).toBe(true);
    expect(MUNGSIL_CAST.mongmang.artLock.hasPersimmon).toBe(false);
    expect(MUNGSIL_CAST.mongmang.artLock.hasSideBars).toBe(false);

    expect(MUNGSIL_CAST.poksom.artLock.allowHorizontalFlip).toBe(false);
    expect(MUNGSIL_CAST.poksom.artLock.leftEarFoldedFromFront).toBe(true);
    expect(resolveSafeHorizontalScale('poksom', -1)).toBe(1);
    expect(resolveSafeHorizontalScale('poksom', -1.5)).toBe(1.5);
    expect(resolveSafeHorizontalScale('jolgu', -1)).toBe(-1);

    expect(MUNGSIL_CAST.ppogwin.artLock.hasBlush).toBe(false);

    expect(MUNGSIL_CAST.dotolryeong.artLock.hasArms).toBe(false);
    expect(MUNGSIL_CAST.dotolryeong.artLock.hasBlush).toBe(false);
    expect(MUNGSIL_CAST.dotolryeong.artLock.hasSprout).toBe(false);
    expect(MUNGSIL_CAST.dotolryeong.artLock.hasAcornCap).toBe(true);
  });
});

describe('2. QA-3 섭식 안전 전수 정규식 스캔 · 방치 72시간 비감소 · 체형 변화 0%', () => {
  it('apps/mobile/src/raising/ 전 파일(.ts/.json)에서 QA-3 금지어 0건', () => {
    const entries = readdirSync(RAISING_DIR).filter((f) => /\.(ts|tsx|json)$/.test(f));
    expect(entries.length).toBeGreaterThanOrEqual(7);

    const hits: string[] = [];
    for (const file of entries) {
      const src = readFileSync(path.join(RAISING_DIR, file), 'utf8');
      const match = QA3_FORBIDDEN_RE.exec(src);
      if (match) {
        hits.push(`${file}: matched "${match[0]}"`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('방치 72시간 경과 후 heartWarmth · totalTeaAroma · totalHeartWarmth · growthStage 감소 0건, teaAroma만 새 아침 잔(0)으로 차분히 리셋', () => {
    let state = createInitialPhase1RaisingState();
    const startMs = kstMs(2026, 12, 1, 9);

    // 7일간 매일 유자차와 쓰다듬기로 2단계(stage_2_branch) 도달
    for (let d = 0; d < 7; d++) {
      const t = startMs + d * DAY_MS;
      state = reducePhase1Raising(state, { type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: t }).state;
      state = reducePhase1Raising(state, { type: 'gentleCare', careId: 'pat_head', nowMs: t + 5 * 60_000 }).state;
    }

    expect(state.care.teaAroma).toBeGreaterThan(0);
    expect(state.care.teaAroma).toBeLessThanOrEqual(TEA_AROMA_MAX);
    expect(state.care.heartWarmth).toBe(HEART_WARMTH_MAX);
    expect(state.growthStage).toBe('stage_2_branch');
    const warmthBefore = state.care.heartWarmth;
    const totalWarmthBefore = state.care.totalHeartWarmth;
    const totalTeaBefore = state.care.totalTeaAroma;
    const stageBefore = state.growthStage;
    const branchBefore = state.lockedBranch;

    // 72시간 방치 후 시계 동기화
    const after72h = startMs + 6 * DAY_MS + 72 * HOUR_MS;
    const synced = reducePhase1Raising(state, { type: 'syncClock', nowMs: after72h });

    expect(synced.effect).toEqual({ type: 'clockSynced', freshMorningCup: true });
    expect(synced.state.care.teaAroma).toBe(0); // 다음 날 아침 새 잔으로 차분히 리셋
    expect(synced.state.care.heartWarmth).toBe(warmthBefore); // 감소 0건
    expect(synced.state.care.totalHeartWarmth).toBe(totalWarmthBefore); // 감소 0건
    expect(synced.state.care.totalTeaAroma).toBe(totalTeaBefore); // 감소 0건
    expect(synced.state.growthStage).toBe(stageBefore); // 감소 0건
    expect(synced.state.lockedBranch).toBe(branchBefore);
    expect(getResolvedGrowth(synced.state).bodyScaleDelta).toBe(0);
  });

  it('다과 4종 · 돌보기 2종 적용 시 teaAroma(0..3)와 heartWarmth(0..3) 상한이 유지되고 거절/벌점이 없다', () => {
    let progress = createInitialCareProgress();
    const base = kstMs(2026, 12, 29, 10);
    for (let i = 0; i < 6; i++) {
      const id = REFRESHMENT_IDS[i % REFRESHMENT_IDS.length]!;
      const res = applyRaisingAction(progress, id, base + i * 60_000);
      progress = res.progress;
    }
    expect(progress.teaAroma).toBe(TEA_AROMA_MAX);
    expect(progress.heartWarmth).toBe(HEART_WARMTH_MAX);
    expect(progress.totalTeaAroma).toBe(6);
    expect(progress.totalHeartWarmth).toBe(6);
  });
});

describe('3. 4갈래 장식·역할 분기 성장(D1 -> D7 -> D21) 및 bodyScaleDelta === 0', () => {
  it('모든 4갈래 분기 스펙과 해결된 성장 상태에 bodyScaleDelta === 0 이 불변으로 고정되어 있다', () => {
    expect(GROWTH_BRANCH_LIST).toHaveLength(4);
    for (const branch of GROWTH_BRANCH_LIST) {
      expect(branch.bodyScaleDelta).toBe(0);
      expect(branch.stage2Decorations.length).toBeGreaterThanOrEqual(2);
      expect(branch.stage3Decorations.length).toBeGreaterThanOrEqual(3);
    }

    const d1 = evaluateGrowthState({
      cumulativeDays: 1,
      affinity: { amber: 1, celadon: 0, plum: 0, indigo: 0 },
    });
    expect(d1.stage).toBe('stage_1_dew');
    expect(d1.roleTitle).toBe('새벽 먹방울 몽망');
    expect(d1.branch).toBeNull();
    expect(d1.bodyScaleDelta).toBe(0);
  });

  it('D1 -> D7 -> D21 전이와 4개 분기(amber_teahouse · celadon_wanderer · plum_poet · indigo_stargazer) 전원 도달 가능', () => {
    const scenarioByBranch: ReadonlyArray<{
      readonly expectedBranch: GrowthBranchId;
      readonly refreshmentId: RefreshmentId;
      readonly expectedStage2Title: string;
    }> = [
      { expectedBranch: 'amber_teahouse', refreshmentId: 'yuja_tea', expectedStage2Title: '호박 찻집지기 몽망' },
      { expectedBranch: 'celadon_wanderer', refreshmentId: 'gotgam', expectedStage2Title: '청자 나그네 몽망' },
      { expectedBranch: 'plum_poet', refreshmentId: 'yakgwa', expectedStage2Title: '주홍 매화시인 몽망' },
      { expectedBranch: 'indigo_stargazer', refreshmentId: 'warm_rice_cake', expectedStage2Title: '먹남 별지기 몽망' },
    ];

    const originMs = kstMs(2026, 12, 1, 10);

    for (const sc of scenarioByBranch) {
      let st = createInitialPhase1RaisingState();

      // D1 ~ D6: 1단계 유지
      for (let d = 0; d < 6; d++) {
        st = reducePhase1Raising(st, {
          type: 'serveRefreshment',
          refreshmentId: sc.refreshmentId,
          nowMs: originMs + d * DAY_MS,
        }).state;
      }
      expect(getResolvedGrowth(st).stage, sc.expectedBranch).toBe('stage_1_dew');

      // D7: 2단계 4갈래 분기 진입
      st = reducePhase1Raising(st, {
        type: 'serveRefreshment',
        refreshmentId: sc.refreshmentId,
        nowMs: originMs + 6 * DAY_MS,
      }).state;
      const g7 = getResolvedGrowth(st);
      expect(g7.stage).toBe('stage_2_branch');
      expect(g7.branch).toBe(sc.expectedBranch);
      expect(g7.roleTitle).toBe(sc.expectedStage2Title);
      expect(g7.bodyScaleDelta).toBe(0);
      expect(g7.allowPenaltyFreeSeasonSwitch).toBe(false);

      // 2단계에서는 계절 전환 불가
      const blockedSwitch = reducePhase1Raising(st, {
        type: 'switchSeasonalBranch',
        branchId: 'indigo_stargazer',
        nowMs: originMs + 6 * DAY_MS + 1000,
      });
      expect(blockedSwitch.effect).toEqual({ type: 'branchSwitched', ok: false, branchId: 'indigo_stargazer' });

      // D8 ~ D21 (비연속 휴식일 끼워도 누적 21일 도달 — 스트릭 0%)
      for (let d = 7; d < 21; d++) {
        st = reducePhase1Raising(st, {
          type: 'serveRefreshment',
          refreshmentId: sc.refreshmentId,
          nowMs: originMs + d * 2 * DAY_MS,
        }).state;
      }
      const g21 = getResolvedGrowth(st);
      expect(g21.stage).toBe('stage_3_master');
      expect(g21.branch).toBe(sc.expectedBranch);
      expect(g21.bodyScaleDelta).toBe(0);
      expect(g21.allowPenaltyFreeSeasonSwitch).toBe(true);

      // 3단계에서는 무페널티 계절 전환 허용(마음 온기·일차·친화도 무손실)
      const nextBranch = GROWTH_BRANCH_IDS[(GROWTH_BRANCH_IDS.indexOf(sc.expectedBranch) + 1) % GROWTH_BRANCH_IDS.length]!;
      const switched = reducePhase1Raising(st, {
        type: 'switchSeasonalBranch',
        branchId: nextBranch,
        nowMs: originMs + 50 * DAY_MS,
      });
      expect(switched.effect).toEqual({ type: 'branchSwitched', ok: true, branchId: nextBranch });
      const gSwitched = getResolvedGrowth(switched.state);
      expect(gSwitched.stage).toBe('stage_3_master');
      expect(gSwitched.branch).toBe(nextBranch);
      expect(gSwitched.bodyScaleDelta).toBe(0);
      expect(switched.state.care.heartWarmth).toBe(st.care.heartWarmth);
      expect(switched.state.care.activeDayKeys.length).toBe(21);
    }
  });
});

describe('4. 3시간 보자기 외출(경주/안동/제주) 전 생애주기 및 중복 수령 멱등 차단', () => {
  it('3대 명소 스펙(소요 3시간 · 동행 풀 · 기념품 · 고유 9:16 엽서 2종) 및 보자기 꾸리기 친화도 도달 검증', () => {
    expect(OUTING_DURATION_MS).toBe(10_800_000);
    expect(OUTING_DESTINATION_IDS).toEqual(['gyeongju', 'andong', 'jeju']);
    expect(OUTING_DESTINATION_LIST).toHaveLength(3);
    expect(ALL_OUTING_POSTCARDS).toHaveLength(6);

    expect(OUTING_DESTINATIONS.gyeongju.companionPool).toEqual(['poksom', 'dotolryeong']);
    expect(OUTING_DESTINATIONS.andong.companionPool).toEqual(['ppogwin', 'jolgu']);
    expect(OUTING_DESTINATIONS.jeju.companionPool).toEqual(['poksom', 'ppogwin']);

    expect(packBojagi('gotgam', 'hanji_lantern').destinationId).toBe('gyeongju');
    expect(packBojagi('yakgwa', 'river_compass').destinationId).toBe('andong');
    expect(packBojagi('yuja_tea', 'camellia_ribbon').destinationId).toBe('jeju');

    for (const pc of ALL_OUTING_POSTCARDS) {
      expect(pc.aspectRatio).toBe('9:16');
      expect(pc.artStyle).toBe('watercolor_hanji');
    }
  });

  it('경주/안동/제주 각각 출발 -> 1.5h 진행 중 -> 3h 귀환 수령 -> 엽서/기념품/동행 적재 -> 재수령 멱등 차단', () => {
    const combos = [
      { dest: 'gyeongju' as const, snack: 'gotgam' as const, prop: 'hanji_lantern' as const },
      { dest: 'andong' as const, snack: 'yakgwa' as const, prop: 'river_compass' as const },
      { dest: 'jeju' as const, snack: 'yuja_tea' as const, prop: 'camellia_ribbon' as const },
    ];

    let archive = createInitialOutingArchive();
    let clock = kstMs(2026, 12, 29, 9);

    for (let i = 0; i < combos.length; i++) {
      const c = combos[i]!;
      const packed = packBojagi(c.snack, c.prop);
      expect(packed.destinationId).toBe(c.dest);

      const outing = departForOuting({ packed, departedAtMs: clock, outingSequence: i });
      expect(outing).not.toBeNull();
      if (!outing) throw new Error('expected valid outing');
      expect(outing.returnAtMs - outing.departedAtMs).toBe(OUTING_DURATION_MS);
      expect(OUTING_DESTINATIONS[c.dest].companionPool).toContain(outing.companionId);

      // 1.5시간 경과: traveling, 재촉 알림 0, 조기 수령 차단
      const midMs = clock + OUTING_DURATION_MS / 2;
      const midStatus = getOutingStatus(outing, midMs);
      expect(midStatus.phase).toBe('traveling');
      expect(midStatus.remainingMs).toBe(OUTING_DURATION_MS / 2);
      expect(midStatus.progressRatio).toBeCloseTo(0.5, 5);
      expect(midStatus.pushUrgencyAlert).toBe(false);

      const earlyClaim = claimOutingReturn({ outing, archive, nowMs: midMs });
      expect(earlyClaim.ok).toBe(false);
      if (!earlyClaim.ok) expect(earlyClaim.reason).toBe('still_traveling');

      // 3시간 경과: ready_to_claim -> 1회 수령 성공
      const returnMs = clock + OUTING_DURATION_MS;
      const readyStatus = getOutingStatus(outing, returnMs);
      expect(readyStatus.phase).toBe('ready_to_claim');
      expect(readyStatus.remainingMs).toBe(0);
      expect(readyStatus.pushUrgencyAlert).toBe(false);

      const firstClaim = claimOutingReturn({ outing, archive, nowMs: returnMs });
      expect(firstClaim.ok).toBe(true);
      if (!firstClaim.ok) throw new Error('expected claim success');

      expect(firstClaim.receipt.destinationId).toBe(c.dest);
      expect(firstClaim.receipt.postcard.aspectRatio).toBe('9:16');
      expect(firstClaim.receipt.souvenir.id).toBe(OUTING_DESTINATIONS[c.dest].souvenir.id);
      expect(firstClaim.receipt.isNewPostcard).toBe(true);
      expect(firstClaim.receipt.isNewSouvenir).toBe(true);
      expect(firstClaim.nextArchive.companionMeetCounts[outing.companionId]).toBeGreaterThanOrEqual(1);

      // 동일 외출 중복 수령 멱등 차단(이미 claimed 플래그 + completedOutingIds 이중 방어)
      const secondClaim = claimOutingReturn({
        outing: firstClaim.nextOuting,
        archive: firstClaim.nextArchive,
        nowMs: returnMs + 60_000,
      });
      expect(secondClaim.ok).toBe(false);
      if (!secondClaim.ok) expect(secondClaim.reason).toBe('already_claimed');

      const replayClaim = claimOutingReturn({
        outing, // claimed: false 원본 스냅샷 재전송 시에도 completedOutingIds로 차단
        archive: firstClaim.nextArchive,
        nowMs: returnMs + 120_000,
      });
      expect(replayClaim.ok).toBe(false);
      if (!replayClaim.ok) expect(replayClaim.reason).toBe('already_claimed');

      archive = firstClaim.nextArchive;
      clock = returnMs + HOUR_MS;
    }

    // 3대 명소 모두 방문 · 기념품 3종 · 엽서 3종 중복 없이 도감 적재
    expect(archive.visitedDestinations).toEqual(['gyeongju', 'andong', 'jeju']);
    expect(archive.souvenirIds).toHaveLength(3);
    expect(archive.postcardIds).toHaveLength(3);

    // 같은 명소(경주) 재방문 시 두 번째 고유 엽서(gyeongju_pc_2) 수집, 기념품 중복 적재 0건
    const secondGyeongju = departForOuting({
      packed: packBojagi('gotgam', 'hanji_lantern'),
      departedAtMs: clock,
      outingSequence: 3,
    });
    expect(secondGyeongju).not.toBeNull();
    if (!secondGyeongju) throw new Error('expected valid second gyeongju outing');
    const claim2 = claimOutingReturn({
      outing: secondGyeongju,
      archive,
      nowMs: clock + OUTING_DURATION_MS,
    });
    expect(claim2.ok).toBe(true);
    if (!claim2.ok) throw new Error('expected second gyeongju claim');
    expect(claim2.receipt.postcard.id).toBe('gyeongju_pc_2');
    expect(claim2.receipt.isNewPostcard).toBe(true);
    expect(claim2.receipt.isNewSouvenir).toBe(false);
    expect(claim2.nextArchive.souvenirIds).toHaveLength(3);
    expect(claim2.nextArchive.postcardIds).toContain('gyeongju_pc_1');
    expect(claim2.nextArchive.postcardIds).toContain('gyeongju_pc_2');
  });
});

describe('5. 뭉실단 4친구 낮 방문 스케줄링 · 문체(Anti-AI-Slop) 전수 검사', () => {
  it('시간대(morning/day/dusk)별 1~2명 방문, 밤(21:00~05:59) 및 quiet 모드는 0명, 폭솜 반전 불가 강제', () => {
    const ledger = createInitialFriendVisitLedger();
    const counts: Record<MungsilVisitorId, number> = { poksom: 1, jolgu: 0, ppogwin: 0, dotolryeong: 0 };

    const morningMs = kstMs(2026, 12, 29, 8);
    const dayMs = kstMs(2026, 12, 29, 14);
    const duskMs = kstMs(2026, 12, 29, 18);
    const nightMs = kstMs(2026, 12, 29, 22);

    expect(resolveRaisingVisitSlot(morningMs)).toBe('morning');
    expect(resolveRaisingVisitSlot(dayMs)).toBe('day');
    expect(resolveRaisingVisitSlot(duskMs)).toBe('dusk');
    expect(resolveRaisingVisitSlot(nightMs)).toBe('night');

    for (const t of [morningMs, dayMs, duskMs]) {
      const sched = scheduleDayFriendVisits({
        nowMs: t,
        recentRefreshmentId: 'yuja_tea',
        companionMeetCounts: counts,
        ledger,
        requestedScaleX: -1,
      });
      expect(sched.visitors.length).toBeGreaterThanOrEqual(1);
      expect(sched.visitors.length).toBeLessThanOrEqual(2);
      for (const v of sched.visitors) {
        expect(MUNGSIL_VISITOR_IDS).toContain(v.friendId);
        if (v.friendId === 'poksom') {
          expect(v.allowHorizontalFlip).toBe(false);
          expect(v.safeScaleX).toBeGreaterThan(0);
        }
      }
    }

    // 밤 및 quiet 모드 0명
    expect(
      scheduleDayFriendVisits({
        nowMs: nightMs,
        recentRefreshmentId: 'yuja_tea',
        companionMeetCounts: counts,
        ledger,
      }).visitors,
    ).toEqual([]);
    expect(
      scheduleDayFriendVisits({
        nowMs: dayMs,
        recentRefreshmentId: 'yuja_tea',
        companionMeetCounts: counts,
        ledger,
        quiet: true,
      }).visitors,
    ).toEqual([]);

    // 여러 날·시간대 순환 시 뭉실단 4친구 전원(폭솜·졸구·뽀귄·도톨령)이 마루에 등장한다
    const seen = new Set<MungsilVisitorId>();
    for (let d = 0; d < 8; d++) {
      for (const h of [8, 14, 18]) {
        const s = scheduleDayFriendVisits({
          nowMs: kstMs(2026, 12, 1 + d, h),
          recentRefreshmentId: REFRESHMENT_IDS[d % REFRESHMENT_IDS.length]!,
          companionMeetCounts: counts,
          ledger,
        });
        for (const v of s.visitors) seen.add(v.friendId);
      }
    }
    expect([...seen].sort()).toEqual([...MUNGSIL_VISITOR_IDS].sort());
  });

  it('모든 대사/설명 <= 20자, 엽서 각 줄/기념품 문구 <= 22자, 감탄부호(!)·코칭 어조(~해 보세요)·챗봇 상투어 0건', () => {
    const shortLines: Array<{ readonly label: string; readonly text: string }> = [];
    const postcardLines: Array<{ readonly label: string; readonly text: string }> = [];

    for (const c of MUNGSIL_CAST_LIST) {
      c.signatureLines.forEach((line, idx) => shortLines.push({ label: `cast.${c.id}.line[${idx}]`, text: line }));
    }
    for (const r of [...REFRESHMENT_LIST, ...GENTLE_CARE_LIST]) {
      shortLines.push({ label: `action.${r.id}.desc`, text: r.description });
      shortLines.push({ label: `action.${r.id}.line`, text: r.mongmangLine });
    }
    for (const b of GROWTH_BRANCH_LIST) {
      shortLines.push({ label: `branch.${b.id}.s2desc`, text: b.stage2Description });
      shortLines.push({ label: `branch.${b.id}.s3desc`, text: b.stage3Description });
    }
    for (const p of BOJAGI_PROP_LIST) {
      shortLines.push({ label: `prop.${p.id}.note`, text: p.note });
    }
    for (const d of OUTING_DESTINATION_LIST) {
      postcardLines.push({ label: `souvenir.${d.id}.lore`, text: d.souvenir.loreLine });
      for (const pc of d.postcards) {
        postcardLines.push({ label: `postcard.${pc.id}[0]`, text: pc.lines[0] });
        postcardLines.push({ label: `postcard.${pc.id}[1]`, text: pc.lines[1] });
      }
    }
    for (const vid of MUNGSIL_VISITOR_IDS) {
      const content = getFriendVisitContent(vid);
      for (const [rid, line] of Object.entries(content.refreshmentReactions)) {
        shortLines.push({ label: `visit.${vid}.react.${rid}`, text: line });
      }
      for (const g of content.gifts) {
        shortLines.push({ label: `visit.${vid}.gift.${g.id}`, text: g.note });
      }
    }

    // 외출 조용한 상태 문구도 검사
    const sampleOuting = departForOuting({
      packed: packBojagi('gotgam', 'hanji_lantern'),
      departedAtMs: kstMs(2026, 12, 29, 9),
    });
    expect(sampleOuting).not.toBeNull();
    if (!sampleOuting) throw new Error('expected sample outing');
    shortLines.push({ label: 'outing.home', text: getOutingStatus(null, kstMs(2026, 12, 29, 9)).quietMessage });
    shortLines.push({
      label: 'outing.traveling',
      text: getOutingStatus(sampleOuting, kstMs(2026, 12, 29, 10)).quietMessage,
    });
    shortLines.push({
      label: 'outing.ready',
      text: getOutingStatus(sampleOuting, kstMs(2026, 12, 29, 12)).quietMessage,
    });
    shortLines.push({
      label: 'outing.claimed',
      text: getOutingStatus({ ...sampleOuting, claimed: true }, kstMs(2026, 12, 29, 12)).quietMessage,
    });

    for (const item of shortLines) {
      expect(charLen(item.text), `${item.label} (${charLen(item.text)}자): ${item.text}`).toBeLessThanOrEqual(20);
      expect(item.text, `${item.label}: 감탄부호 금지`).not.toMatch(EXCLAMATION_RE);
      expect(item.text, `${item.label}: 코칭 어조 금지`).not.toMatch(COACHING_RE);
      expect(item.text, `${item.label}: 챗봇 상투어 금지`).not.toMatch(CHATBOT_CLICHE_RE);
    }

    for (const item of postcardLines) {
      expect(charLen(item.text), `${item.label} (${charLen(item.text)}자): ${item.text}`).toBeLessThanOrEqual(22);
      expect(item.text, `${item.label}: 감탄부호 금지`).not.toMatch(EXCLAMATION_RE);
      expect(item.text, `${item.label}: 코칭 어조 금지`).not.toMatch(COACHING_RE);
      expect(item.text, `${item.label}: 챗봇 상투어 금지`).not.toMatch(CHATBOT_CLICHE_RE);
    }

    // [L-2] raisingContent.data.json 전체 리프 재귀 스캔(누락 필드 0건 보장)
    const TECHNICAL_KEYS = new Set(['schemaVersion', 'id', 'kind']);
    const visitedLeaves: string[] = [];
    const walkJsonLeaves = (node: unknown, trail: string): void => {
      if (typeof node === 'string') {
        const lastKey = trail.split('.').pop() ?? '';
        if (TECHNICAL_KEYS.has(lastKey)) return;
        visitedLeaves.push(trail);
        const isPostcardOrLore = /\.postcards\[\d+\]\.lines\[\d+\]$/.test(trail) || trail.endsWith('.souvenir.loreLine');
        const maxLen = isPostcardOrLore ? 22 : 20;
        expect(charLen(node), `JSON ${trail} (${charLen(node)}자): ${node}`).toBeLessThanOrEqual(maxLen);
        expect(node, `JSON ${trail}: 감탄부호 금지`).not.toMatch(EXCLAMATION_RE);
        expect(node, `JSON ${trail}: 코칭 어조 금지`).not.toMatch(COACHING_RE);
        expect(node, `JSON ${trail}: 챗봇 상투어 금지`).not.toMatch(CHATBOT_CLICHE_RE);
        expect(node, `JSON ${trail}: QA-3 금지어 금지`).not.toMatch(QA3_FORBIDDEN_RE);
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((v, idx) => walkJsonLeaves(v, `${trail}[${idx}]`));
        return;
      }
      if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
          walkJsonLeaves(v, trail ? `${trail}.${k}` : k);
        }
      }
    };
    walkJsonLeaves(raisingContentJson, '');
    expect(visitedLeaves.length).toBeGreaterThanOrEqual(110);
  });
});

describe('6. 영속 저장·복원 · 손상 복구 · 위젯 스냅샷 어댑터 · R11 무추적', () => {
  it('동기 KeyValueStore + 비동기 AsyncKeyValueStore 영속 저장/복원 및 손상 JSON 안전 복구', async () => {
    const kv = createMemoryKV();
    const baseMs = kstMs(2026, 12, 29, 9);
    const store = createPhase1RaisingStore({ storage: kv, now: () => baseMs });

    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: baseMs });
    store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: baseMs + 1000 });
    store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: baseMs + 2000 }); // 당일 중복 인사 멱등
    store.dispatch({
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      nowMs: baseMs + 3000,
    });
    store.dispatch({ type: 'claimOuting', nowMs: baseMs + 3000 + OUTING_DURATION_MS });

    expect(kv.map.has(PHASE1_RAISING_STORAGE_KEY)).toBe(true);
    const savedState = store.getState();
    expect(savedState.friendVisits.intimacyByFriend.poksom).toBe(1);
    expect(savedState.outingArchive.souvenirIds).toEqual(['souvenir_gyeongju_paperweight']);

    // 새 스토어 인스턴스에서 복원 시 100% 동일 상태
    const restoredStore = createPhase1RaisingStore({ storage: kv, now: () => baseMs + 4 * HOUR_MS });
    expect(restoredStore.getState()).toEqual(savedState);

    // AsyncStorage 호환 어댑터 왕복 검증
    const asyncKv = createMemoryAsyncKV();
    await saveRaisingStateAsync(asyncKv, savedState);
    const asyncLoaded = await loadRaisingStateAsync(asyncKv);
    expect(asyncLoaded).toEqual(savedState);

    // 직렬화 멱등 + 손상 입력 폴백 + 프로토타입 오염 방어
    expect(deserializePhase1RaisingState(serializePhase1RaisingState(savedState))).toEqual(savedState);
    expect(deserializePhase1RaisingState('{broken json')).toEqual(createInitialPhase1RaisingState());
    const sanitized = sanitizePhase1RaisingState({
      v: 1,
      friendVisits: { lastGreetedDayByFriend: { __proto__: 999, poksom: 20450 } },
    });
    expect(Object.prototype.hasOwnProperty.call(sanitized.friendVisits.lastGreetedDayByFriend, '__proto__')).toBe(false);
    expect(sanitized.friendVisits.lastGreetedDayByFriend.poksom).toBe(20450);
  });

  it('toRaisingWidgetSnapshot이 stageAWidget과 매끄럽게 연결되고 R11 무추적 + K3 quiet fail-closed를 준수한다', () => {
    const baseMs = kstMs(2026, 12, 29, 9);
    let state: Phase1RaisingState = createInitialPhase1RaisingState();
    state = reducePhase1Raising(state, { type: 'serveRefreshment', refreshmentId: 'gotgam', nowMs: baseMs }).state;
    state = reducePhase1Raising(state, {
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      nowMs: baseMs,
    }).state;

    // 3시간 뒤 귀환 대기 시점 위젯 스냅샷
    const returnMs = baseMs + OUTING_DURATION_MS;
    const snap = toRaisingWidgetSnapshot(state, { size: '4x2', nowMs: returnMs });
    expect(snap.bodyScaleDelta).toBe(0);
    expect(snap.outingPhase).toBe('ready_to_claim');
    expect(snap.outingDestinationId).toBe('gyeongju');
    expect(snap.stageA.morningPostcardReady).toBe(true);
    expect(snap.stageA.inkMoodId).toBe('celadon');
    expect(snap.activeVisitorIds.length).toBeGreaterThanOrEqual(1);
    expect(isR11CleanRecord(state)).toBe(true);
    expect(isR11CleanRecord(snap)).toBe(true);

    // K3/애도 quiet 모드에서는 방문객·외출·절기 문구·엽서 표식을 모두 숨긴다
    const quietSnap = toRaisingWidgetSnapshot(state, { size: '2x2', nowMs: returnMs, quiet: true });
    expect(quietSnap.quiet).toBe(true);
    expect(quietSnap.outingPhase).toBe('home');
    expect(quietSnap.outingDestinationId).toBeNull();
    expect(quietSnap.activeVisitorIds).toEqual([]);
    expect(quietSnap.stageA.morningPostcardReady).toBe(false);
    expect(quietSnap.stageA.solarTermLine).toBe('');
    expect(isR11CleanRecord(quietSnap)).toBe(true);
    expect(typeof usePhase1Raising).toBe('function');

    // 스토어 구독 알림 및 방치 72시간 후 친구 친밀도 비감소 확인
    const kv = createMemoryKV();
    const store = createPhase1RaisingStore({ storage: kv, now: () => baseMs });
    let notifyHits = 0;
    const unsub = store.subscribe(() => {
      notifyHits += 1;
    });
    store.dispatch({ type: 'greetVisitor', friendId: 'dotolryeong', nowMs: baseMs });
    store.dispatch({ type: 'syncClock', nowMs: baseMs + 72 * HOUR_MS });
    unsub();
    expect(notifyHits).toBeGreaterThanOrEqual(1);
    expect(store.getState().friendVisits.intimacyByFriend.dotolryeong).toBe(1);
    expect(serializePhase1RaisingState(store.getState())).not.toMatch(/latitude|longitude|gps|coords/i);
  });
});

describe('7. Red-Team Round 2 회귀 방어(4H / 3M / 2L 전수 검증)', () => {
  it('[H-1] usePhase1Raising가 options.nowMs 생략 시 Date.now()를 사용해 3시간 뒤 ready_to_claim 전이 및 밤 23:00 방문객 0명을 보장한다', () => {
    const startMs = kstMs(2026, 12, 29, 9);
    vi.useFakeTimers();
    try {
      vi.setSystemTime(startMs);
      const kv = createMemoryKV();
      const store = createPhase1RaisingStore({ storage: kv });

      let captured: UsePhase1RaisingValue | null = null;
      const Probe = (): React.ReactElement | null => {
        captured = usePhase1Raising({ store });
        return null;
      };

      // 09:00 KST 외출 출발(state.lastInteractionAtMs === 09:00 KST 설정됨)
      store.dispatch({
        type: 'departOuting',
        snackId: 'gotgam',
        propId: 'hanji_lantern',
        nowMs: startMs,
      });
      renderToStaticMarkup(React.createElement(Probe));
      expect(captured).not.toBeNull();
      expect(captured!.outingStatus.phase).toBe('traveling');
      expect(captured!.dayVisits.visitors.length).toBeGreaterThanOrEqual(1);

      // 3시간 경과(12:00 KST): lastInteractionAtMs에 동결되지 않고 ready_to_claim으로 전이
      vi.setSystemTime(startMs + OUTING_DURATION_MS);
      renderToStaticMarkup(React.createElement(Probe));
      expect(captured!.outingStatus.phase).toBe('ready_to_claim');
      expect(captured!.outingStatus.remainingMs).toBe(0);
      expect(captured!.getWidgetSnapshot('4x2').outingPhase).toBe('ready_to_claim');

      // 밤 23:00 KST: 방문객 0명 불변식 유지
      vi.setSystemTime(kstMs(2026, 12, 29, 23));
      renderToStaticMarkup(React.createElement(Probe));
      expect(captured!.dayVisits.slot).toBe('night');
      expect(captured!.dayVisits.visitors).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('[H-2] 비정상 nowMs(NaN/Infinity/-Infinity/0/음수) 입력 시 전 경로 fail-closed 차단(0ms 외출 완료·상태 오염 0건)', () => {
    const validMs = kstMs(2026, 12, 29, 10);
    const badTimestamps = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 0, -1000];
    const packed = packBojagi('gotgam', 'hanji_lantern');

    for (const bad of badTimestamps) {
      expect(isValidEpochMs(bad)).toBe(false);
      // 단독 departForOuting 차단
      expect(departForOuting({ packed, departedAtMs: bad })).toBeNull();
    }

    // 정상 상태로 1회 다과·인사 기록 후 비정상 nowMs 공격
    let state = createInitialPhase1RaisingState();
    state = reducePhase1Raising(state, { type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: validMs }).state;
    state = reducePhase1Raising(state, { type: 'greetVisitor', friendId: 'poksom', nowMs: validMs }).state;

    for (const bad of badTimestamps) {
      const refreshed = refreshTeaCupForDay(state.care, bad);
      expect(refreshed.freshMorningCup).toBe(false);
      expect(refreshed.progress).toBe(state.care);

      const applied = applyRaisingAction(state.care, 'yuja_tea', bad);
      expect(applied.applied).toBe(false);
      expect(applied.progress).toBe(state.care);

      const greeted = recordFriendGreeting({ ledger: state.friendVisits, friendId: 'poksom', nowMs: bad });
      expect(greeted.intimacyIncreased).toBe(false);
      expect(greeted.ledger).toBe(state.friendVisits);

      // reducePhase1Raising 전 시간 의존 액션 fail-closed 검증
      const tSync = reducePhase1Raising(state, { type: 'syncClock', nowMs: bad });
      expect(tSync.state).toBe(state);

      const tServe = reducePhase1Raising(state, { type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: bad });
      expect(tServe.state).toBe(state);
      expect(tServe.effect).toEqual({ type: 'actionApplied', ok: false, result: null });

      const tCare = reducePhase1Raising(state, { type: 'gentleCare', careId: 'pat_head', nowMs: bad });
      expect(tCare.state).toBe(state);

      const tDepart = reducePhase1Raising(state, {
        type: 'departOuting',
        snackId: 'gotgam',
        propId: 'hanji_lantern',
        nowMs: bad,
      });
      expect(tDepart.state).toBe(state);
      expect(tDepart.effect).toEqual({ type: 'outingDeparted', ok: false, outing: null });

      const tGreet = reducePhase1Raising(state, { type: 'greetVisitor', friendId: 'poksom', nowMs: bad });
      expect(tGreet.state).toBe(state);

      // 위젯 스냅샷도 비정상 시각에서는 quiet fail-closed
      const snap = toRaisingWidgetSnapshot(state, { size: '2x2', nowMs: bad });
      expect(snap.quiet).toBe(true);
      expect(snap.activeVisitorIds).toEqual([]);
      expect(snap.outingPhase).toBe('home');
    }

    // activeDayKeys · teaAroma · intimacy · lastInteractionAtMs 무오염 확인
    expect(state.care.activeDayKeys).toHaveLength(1);
    expect(state.care.teaAroma).toBe(1);
    expect(state.friendVisits.intimacyByFriend.poksom).toBe(1);
    expect(state.lastInteractionAtMs).toBe(validMs);
  });

  it('[H-3] 시계 역행(Clock Rollback) 시 remainingMs 3h 클램핑 · teaAroma 보존 · 친밀도 및 성장 일차 중복 파밍 차단', () => {
    const baseMs = kstMs(2026, 12, 29, 10);
    const packed = packBojagi('gotgam', 'hanji_lantern');
    const outing = departForOuting({ packed, departedAtMs: baseMs })!;

    // 5시간 과거 시계 역행: remainingMs는 3시간 상한 클램핑, 조기 수령은 계속 차단
    const rollback5h = baseMs - 5 * HOUR_MS;
    const statusRollback = getOutingStatus(outing, rollback5h);
    expect(statusRollback.phase).toBe('traveling');
    expect(statusRollback.remainingMs).toBe(OUTING_DURATION_MS);
    expect(statusRollback.progressRatio).toBe(0);
    expect(claimOutingReturn({ outing, archive: createInitialOutingArchive(), nowMs: rollback5h }).ok).toBe(false);

    // 24시간 과거 시계 역행: teaAroma 보존 · activeDayKeys 가짜 일차 미추가 · 친밀도 중복 증가 차단
    let state = createInitialPhase1RaisingState();
    state = reducePhase1Raising(state, { type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: baseMs }).state;
    state = reducePhase1Raising(state, { type: 'greetVisitor', friendId: 'poksom', nowMs: baseMs }).state;
    const dayKeyBefore = state.care.teaAromaDayKey;

    const rollback24h = baseMs - DAY_MS;
    const syncedBack = reducePhase1Raising(state, { type: 'syncClock', nowMs: rollback24h });
    expect(syncedBack.effect).toEqual({ type: 'clockSynced', freshMorningCup: false });
    expect(syncedBack.state.care.teaAroma).toBe(1);
    expect(syncedBack.state.care.teaAromaDayKey).toBe(dayKeyBefore);

    const servedBack = reducePhase1Raising(state, {
      type: 'serveRefreshment',
      refreshmentId: 'gotgam',
      nowMs: rollback24h,
    });
    expect(servedBack.state.care.activeDayKeys).toEqual(state.care.activeDayKeys);
    expect(servedBack.state.care.teaAromaDayKey).toBe(dayKeyBefore);

    const greetedBack = reducePhase1Raising(state, {
      type: 'greetVisitor',
      friendId: 'poksom',
      nowMs: rollback24h,
    });
    expect(greetedBack.state.friendVisits.intimacyByFriend.poksom).toBe(1);
    expect(greetedBack.effect).toMatchObject({ type: 'visitorGreeted', ok: false });
  });

  it('[H-4] sanitizePhase1RaisingState 외출 데드락 자동 치유 · 3시간 지속시간 및 companionPool 불변식 강제', () => {
    const startMs = kstMs(2026, 12, 29, 9);
    const validOuting = departForOuting({
      packed: packBojagi('gotgam', 'hanji_lantern'),
      departedAtMs: startMs,
      outingSequence: 0,
    })!;

    // 1) 불일치 데이터(activeOuting.claimed: false + completedOutingIds에 동일 ID 존재) -> 자동 치유
    const healed = sanitizePhase1RaisingState({
      v: 1,
      activeOuting: { ...validOuting, claimed: false },
      outingArchive: { completedOutingIds: [validOuting.outingId] },
    });
    expect(healed.activeOuting?.claimed).toBe(true);
    // 치유 후 새 외출 즉시 출발 가능(데드락 해소)
    const nextDepart = reducePhase1Raising(healed, {
      type: 'departOuting',
      snackId: 'yakgwa',
      propId: 'river_compass',
      nowMs: startMs + OUTING_DURATION_MS + 1000,
    });
    expect(nextDepart.effect).toMatchObject({ type: 'outingDeparted', ok: true });

    // 2) 방어 심층화: 인메모리 불일치 상태에 claimOuting 호출 시에도 claimed: true 보정
    const brokenInMem: Phase1RaisingState = {
      ...createInitialPhase1RaisingState(),
      activeOuting: { ...validOuting, claimed: false },
      outingArchive: { ...createInitialOutingArchive(), completedOutingIds: [validOuting.outingId] },
    };
    const claimHealed = reducePhase1Raising(brokenInMem, {
      type: 'claimOuting',
      nowMs: startMs + OUTING_DURATION_MS,
    });
    expect(claimHealed.state.activeOuting?.claimed).toBe(true);

    // 3) 변조된 지속시간(0ms / 3,171년) · 음수 departedAtMs · 명소 외 동행 친구 -> 안전 폐기(activeOuting: null)
    const tamperedCases = [
      { ...validOuting, returnAtMs: validOuting.departedAtMs },
      { ...validOuting, returnAtMs: validOuting.departedAtMs + 1e14 },
      { ...validOuting, departedAtMs: -500, returnAtMs: -500 + OUTING_DURATION_MS },
      { ...validOuting, destinationId: 'gyeongju', companionId: 'jolgu' }, // 경주 풀은 poksom/dotolryeong뿐
    ];
    for (const badOuting of tamperedCases) {
      const sanitized = sanitizePhase1RaisingState({ v: 1, activeOuting: badOuting });
      expect(sanitized.activeOuting).toBeNull();
    }
  });

  it('[M-1] reducePhase1Raising 전 액션 런타임 비유효 페이로드 주입 시 크래시 없이 fail-closed no-op', () => {
    const nowMs = kstMs(2026, 12, 29, 10);
    // 3단계 도달 상태 구성
    let stage3 = createInitialPhase1RaisingState();
    for (let d = 0; d < 21; d++) {
      stage3 = reducePhase1Raising(stage3, {
        type: 'serveRefreshment',
        refreshmentId: 'yuja_tea',
        nowMs: nowMs + d * DAY_MS,
      }).state;
    }

    const badActions: readonly Phase1RaisingAction[] = [
      { type: 'switchSeasonalBranch', branchId: 'unknown_branch' as GrowthBranchId, nowMs: nowMs + 25 * DAY_MS },
      { type: 'serveRefreshment', refreshmentId: 'bad_snack' as RefreshmentId, nowMs: nowMs + 25 * DAY_MS },
      { type: 'gentleCare', careId: 'bad_care' as never, nowMs: nowMs + 25 * DAY_MS },
      { type: 'departOuting', snackId: 'bad_snack' as RefreshmentId, propId: 'hanji_lantern', nowMs: nowMs + 25 * DAY_MS },
      { type: 'departOuting', snackId: 'gotgam', propId: 'bad_prop' as never, nowMs: nowMs + 25 * DAY_MS },
      {
        type: 'departOuting',
        snackId: 'gotgam',
        propId: 'hanji_lantern',
        destinationOverride: 'seoul' as never,
        nowMs: nowMs + 25 * DAY_MS,
      },
      { type: 'greetVisitor', friendId: 'kongsut' as MungsilVisitorId, nowMs: nowMs + 25 * DAY_MS },
    ];

    for (const action of badActions) {
      const tr = reducePhase1Raising(stage3, action);
      expect(tr.state).toBe(stage3);
      expect(() => getResolvedGrowth(tr.state)).not.toThrow();
    }
  });

  it('[M-2] resolveDefaultStorage는 운영 빌드(!__DEV__)에서 storage 예외를 삼키지 않고 재전파한다', () => {
    const g = globalThis as { __DEV__?: boolean };
    const hadDev = '__DEV__' in g;
    const prevDev = g.__DEV__;
    try {
      // 개발/Node 환경에서는 안전 폴백
      delete g.__DEV__;
      expect(typeof resolveDefaultStorage().getString).toBe('function');

      // 운영 환경(__DEV__ === false)에서는 MMKV 누락 예외를 삼키지 않고 재전파
      g.__DEV__ = false;
      expect(() => resolveDefaultStorage()).toThrow();
    } finally {
      if (hadDev) g.__DEV__ = prevDev;
      else delete g.__DEV__;
    }
  });

  it('[M-3] saveRaisingStateAsync 키별 직렬화(완료 순서 역전 방지) 및 구독자 예외 격리', async () => {
    const order: string[] = [];
    const data = new Map<string, string>();
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    let writeIdx = 0;

    const racyAsyncKv: AsyncKeyValueStore = {
      getItem: async (k) => data.get(k) ?? null,
      setItem: async (k, v) => {
        const myIdx = ++writeIdx;
        order.push(`start:${myIdx}`);
        if (myIdx === 1) {
          await firstGate;
        }
        data.set(k, v);
        order.push(`end:${myIdx}`);
      },
      removeItem: async (k) => {
        data.delete(k);
      },
    };

    const s1 = reducePhase1Raising(createInitialPhase1RaisingState(), {
      type: 'serveRefreshment',
      refreshmentId: 'yuja_tea',
      nowMs: kstMs(2026, 12, 29, 9),
    }).state;
    const s2 = reducePhase1Raising(s1, {
      type: 'serveRefreshment',
      refreshmentId: 'yakgwa',
      nowMs: kstMs(2026, 12, 29, 10),
    }).state;

    const p1 = saveRaisingStateAsync(racyAsyncKv, s1);
    const p2 = saveRaisingStateAsync(racyAsyncKv, s2);
    releaseFirst();
    await Promise.all([p1, p2]);

    expect(order).toEqual(['start:1', 'end:1', 'start:2', 'end:2']);
    expect(await loadRaisingStateAsync(racyAsyncKv)).toEqual(s2);

    // 구독자 #1 예외가 구독자 #2 통지를 중단하지 않는다(commit · reload 모두 격리)
    const kv = createMemoryKV();
    const store = createPhase1RaisingStore({ storage: kv });
    let healthyHits = 0;
    store.subscribe(() => {
      throw new Error('broken subscriber');
    });
    store.subscribe(() => {
      healthyHits += 1;
    });

    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: kstMs(2026, 12, 29, 9) });
    store.reload();
    expect(healthyHits).toBe(2);
  });

  it('[L-1] resolveDominantTemperament 음수 방어 · 200건 절단 후 outingSequence 기반 엽서 순환 · reset() 단일 I/O', () => {
    // 1) 음수 친화도 최댓값 선택
    expect(resolveDominantTemperament({ amber: -5, celadon: -1, plum: -10, indigo: -3 })).toBe('celadon');

    // 2) completedOutingIds 200건 절단 이후에도 outingSequence 기반 엽서 교대 순환 유지
    const baseMs = kstMs(2026, 12, 29, 9);
    const fullArchive = {
      ...createInitialOutingArchive(),
      postcardIds: ['gyeongju_pc_1', 'gyeongju_pc_2'] as const,
      souvenirIds: ['souvenir_gyeongju_paperweight'] as const,
      completedOutingIds: Array.from({ length: 200 }, (_, i) => `old_${i}`),
    };
    const out200 = departForOuting({
      packed: packBojagi('gotgam', 'hanji_lantern'),
      departedAtMs: baseMs,
      outingSequence: 200,
    })!;
    const out201 = departForOuting({
      packed: packBojagi('gotgam', 'hanji_lantern'),
      departedAtMs: baseMs + 4 * HOUR_MS,
      outingSequence: 201,
    })!;
    const c200 = claimOutingReturn({
      outing: out200,
      archive: fullArchive,
      nowMs: baseMs + OUTING_DURATION_MS,
      outingSequence: 200,
    });
    const c201 = claimOutingReturn({
      outing: out201,
      archive: fullArchive,
      nowMs: baseMs + 4 * HOUR_MS + OUTING_DURATION_MS,
      outingSequence: 201,
    });
    expect(c200.ok && c201.ok).toBe(true);
    if (c200.ok && c201.ok) {
      expect(c200.receipt.postcard.id).not.toBe(c201.receipt.postcard.id);
    }

    // 3) store.reset()은 storage.remove 1회만 호출하고 storage.set 중복 호출 0건
    let setCalls = 0;
    let removeCalls = 0;
    const rawMap = new Map<string, string>();
    const trackedKv: KeyValueStore = {
      getString: (k) => rawMap.get(k),
      set: (k, v) => {
        setCalls += 1;
        rawMap.set(k, v);
      },
      remove: (k) => {
        removeCalls += 1;
        rawMap.delete(k);
      },
    };
    const store = createPhase1RaisingStore({ storage: trackedKv });
    store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: baseMs });
    setCalls = 0;
    removeCalls = 0;
    store.reset();
    expect(removeCalls).toBe(1);
    expect(setCalls).toBe(0);
  });
});
