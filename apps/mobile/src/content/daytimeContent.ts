// 30일치 정품 낮 콘텐츠 데이터팩(97종: 산책 편지 20 · 뭉실단 방문 20 · 기분 브리지 25 · 낮 돌봄 16 · 간식/쓰다듬기 16).
// SCHEMA-AND-IMPORT-GUIDE.md 규격 그대로 직접 JSON import + KST 결정론적 순환 + 밤(21:00~05:59) 고요 분리.
import rawMongPack from './mongmang-daytime-content-30d.json';
import type { MungsilFriendId } from '../assets/plushRegistry';
import type { Locale } from '../i18n/types';
import {
  toEnCareRoutine,
  toEnMoodBridge,
  toEnMungsilVisit,
  toEnSnackOrPet,
  toEnWalkLetter,
} from './daytimeContentEn';

export type MongSeasonTag = 'winter' | 'spring' | 'summer' | 'autumn';
export type MongMoodId = 'calm' | 'cloudy' | 'warm' | 'tangled' | 'flutter';
export type MongHapticHint = 'light' | 'soft' | 'medium' | 'success';
export type MongSnackOrPetAction = 'snack_gotgam' | 'snack_yakgwa' | 'snack_yujacha' | 'pet';

export interface MongR11Compliance {
  zeroTrace: true;
  zeroGuilt: true;
  zeroStreakPressure: true;
  nightQuietIsolated: true;
  noMedicalClaims: true;
  localOnlyStorage: true;
}

export interface WalkLetterItem {
  id: string;
  daySlot: number;
  seasonTag: MongSeasonTag;
  title: string;
  location: string;
  body: string;
  sensoryCue: string;
  closingLine: string;
}

export interface MungsilVisitChoice {
  choiceId: string;
  label: string;
  reply: string;
}

export interface MungsilVisitGift {
  name: string;
  note: string;
}

export interface MungsilVisitItem {
  id: string;
  friendId: MungsilFriendId;
  friendNameKr: string;
  timeWindow: '06:00-20:59';
  nightQuietIsolated: true;
  arrivalScene: string;
  friendDialogue: string;
  giftItem: MungsilVisitGift;
  mongmangReaction: string;
  userTapChoices: MungsilVisitChoice[];
  fandomBridgeNote: string;
}

export interface MoodBridgeItem {
  id: string;
  moodId: MongMoodId;
  moodColorKr: string;
  inkHex: string;
  suggestedWordChips: string[];
  dayAck: string;
  nightWhisper: string;
  morningHanjiScroll: string;
}

export interface DaytimeCareRoutineItem {
  id: string;
  title: string;
  prompt: string;
  durationSec: number;
  buttonLabel: string;
  afterTapReaction: string;
  hapticHint: MongHapticHint;
}

export interface SnackAndPetReactionItem {
  id: string;
  actionType: MongSnackOrPetAction;
  actionLabelKr: string;
  mongmangMotion: string;
  dialogue: string;
  soundCue: 'mongJoy' | 'inkDropLand' | 'pet' | 'rub';
  hapticHint: MongHapticHint;
  affectionNote: string;
}

export interface MongmangDaytimeContentPack {
  schemaVersion: 'mong.daytime.content-pack.v1';
  packId: string;
  locale: 'ko-KR';
  dayWindow: '06:00-20:59';
  nightQuietWindow: '21:00-05:59';
  r11Compliance: MongR11Compliance;
  walkLetters: WalkLetterItem[];
  mungsilVisits: MungsilVisitItem[];
  moodBridges: MoodBridgeItem[];
  daytimeCareRoutines: DaytimeCareRoutineItem[];
  snackAndPetReactions: SnackAndPetReactionItem[];
}

export const MONG_DAYTIME_PACK = rawMongPack as MongmangDaytimeContentPack;

export const MOOD_ORDER: readonly MongMoodId[] = ['warm', 'calm', 'flutter', 'tangled', 'cloudy'] as const;

export const MOOD_META: Readonly<
  Record<
    MongMoodId,
    {
      inkHex: string;
      washHex: string;
      washEdgeRgba: string;
      lipHex: string;
      tintHex: string;
      haloHex: string;
      labelKey:
        | 'dayStudio.mood.warm.label'
        | 'dayStudio.mood.calm.label'
        | 'dayStudio.mood.flutter.label'
        | 'dayStudio.mood.tangled.label'
        | 'dayStudio.mood.cloudy.label';
      descKey:
        | 'dayStudio.mood.warm.desc'
        | 'dayStudio.mood.calm.desc'
        | 'dayStudio.mood.flutter.desc'
        | 'dayStudio.mood.tangled.desc'
        | 'dayStudio.mood.cloudy.desc';
    }
  >
> = {
  warm: { inkHex: '#9E5A1E', washHex: '#C78A4E', washEdgeRgba: 'rgba(158, 90, 30, 0.16)', lipHex: '#723D0E', tintHex: '#F9F0E3', haloHex: 'rgba(158, 90, 30, 0.18)', labelKey: 'dayStudio.mood.warm.label', descKey: 'dayStudio.mood.warm.desc' },
  calm: { inkHex: '#476152', washHex: '#6D8978', washEdgeRgba: 'rgba(71, 97, 82, 0.16)', lipHex: '#2F4338', tintHex: '#EEF3EF', haloHex: 'rgba(71, 97, 82, 0.18)', labelKey: 'dayStudio.mood.calm.label', descKey: 'dayStudio.mood.calm.desc' },
  flutter: { inkHex: '#A83E2B', washHex: '#C86855', washEdgeRgba: 'rgba(168, 62, 43, 0.16)', lipHex: '#8B2F1E', tintHex: '#F7ECE8', haloHex: 'rgba(168, 62, 43, 0.18)', labelKey: 'dayStudio.mood.flutter.label', descKey: 'dayStudio.mood.flutter.desc' },
  tangled: { inkHex: '#4A5266', washHex: '#6F788E', washEdgeRgba: 'rgba(74, 82, 102, 0.16)', lipHex: '#333949', tintHex: '#EFF0F4', haloHex: 'rgba(74, 82, 102, 0.18)', labelKey: 'dayStudio.mood.tangled.label', descKey: 'dayStudio.mood.tangled.desc' },
  cloudy: { inkHex: '#6E655D', washHex: '#948B82', washEdgeRgba: 'rgba(110, 101, 93, 0.16)', lipHex: '#4E4741', tintHex: '#F2EEE8', haloHex: 'rgba(110, 101, 93, 0.18)', labelKey: 'dayStudio.mood.cloudy.label', descKey: 'dayStudio.mood.cloudy.desc' },
};

/** 기본 시간대: KST(UTC+9) = 540분. 기기·시뮬레이션 시계 오프셋이 없을 때만 쓴다 */
export const KST_TZ_OFFSET_MIN = 540;
/** 실존 시간대 범위(UTC-14:00 ~ UTC+14:00). 범위 밖·NaN은 비정상 시계로 보고 fail-closed(밤) 처리한다 */
const TZ_OFFSET_MIN_LIMIT = 14 * 60;

/** 유효한 시간대 오프셋(분)이면 정수로, 아니면 null */
export function normalizeTzOffsetMin(tzOffsetMin: unknown): number | null {
  if (typeof tzOffsetMin !== 'number' || !Number.isFinite(tzOffsetMin)) return null;
  if (Math.abs(tzOffsetMin) > TZ_OFFSET_MIN_LIMIT) return null;
  return Math.round(tzOffsetMin);
}

/**
 * 낮/밤 판정에 쓸 현지 시간대 오프셋(분).
 * 우선순위: 시뮬레이션 시계(state.clock.tzOffsetMin) → 기기 시계(-Date#getTimezoneOffset) → KST 기본값.
 * 시뮬레이션 시계 값이 있는데 비정상(NaN·범위 밖)이면 NaN을 돌려줘 호출부가 fail-closed(밤)로 떨어지게 한다.
 */
export function resolveLocalTzOffsetMin(clockTzOffsetMin?: number | null): number {
  if (clockTzOffsetMin !== undefined && clockTzOffsetMin !== null) {
    return normalizeTzOffsetMin(clockTzOffsetMin) ?? Number.NaN;
  }
  try {
    const device = normalizeTzOffsetMin(-new Date().getTimezoneOffset());
    if (device !== null) return device;
  } catch {
    /* 기기 시계 없음 */
  }
  return KST_TZ_OFFSET_MIN;
}

/** 현지 시(0..23) 반환 (tzOffsetMin 기본 KST 540분 · 비정상 시각/오프셋은 NaN) */
export function localHourOf(nowMs: number, tzOffsetMin: number = KST_TZ_OFFSET_MIN): number {
  const tz = normalizeTzOffsetMin(tzOffsetMin);
  if (!Number.isFinite(nowMs) || tz === null) return Number.NaN;
  return new Date(nowMs + tz * 60_000).getUTCHours();
}

/** KST 로컬 시(0..23) 반환 */
export function kstHourOf(nowMs: number): number {
  return localHourOf(nowMs, KST_TZ_OFFSET_MIN);
}

/**
 * 21:00~05:59 고요한 밤 수면 루프 여부 (true면 4친구 방문·낮 팝업 완전 비활성 · 비정상 시각/오프셋은 fail-closed).
 * tzOffsetMin을 넘기면 그 현지 시각 기준(해외 사용자 현지 낮/밤), 생략하면 KST 기준.
 */
export function isQuietNightWindowKst(nowMs: number, tzOffsetMin: number = KST_TZ_OFFSET_MIN): boolean {
  if (!Number.isFinite(nowMs)) return true;
  const h = localHourOf(nowMs, tzOffsetMin);
  return !Number.isFinite(h) || h >= 21 || h < 6;
}

/** 시간대 창가 하늘 슬롯 */
export type StudyTimeSlot = 'morning' | 'day' | 'sunset' | 'night';

export function studyTimeSlotKst(nowMs: number, tzOffsetMin: number = KST_TZ_OFFSET_MIN): StudyTimeSlot {
  if (!Number.isFinite(nowMs)) return 'night';
  const h = localHourOf(nowMs, tzOffsetMin);
  if (!Number.isFinite(h) || h >= 21 || h < 6) return 'night';
  if (h < 11) return 'morning';
  if (h < 17) return 'day';
  return 'sunset';
}

/** KST 기준 결정론적 일차 인덱스 */
export function kstEpochDay(nowMs: number): number {
  if (!Number.isFinite(nowMs)) return 0;
  return Math.floor((nowMs + 9 * 3600 * 1000) / 86_400_000);
}

export function localizeWalkLetter(item: WalkLetterItem, locale: Locale = 'ko'): WalkLetterItem {
  return locale === 'en' ? toEnWalkLetter(item) : item;
}

export function localizeMungsilVisit(item: MungsilVisitItem, locale: Locale = 'ko'): MungsilVisitItem {
  return locale === 'en' ? toEnMungsilVisit(item) : item;
}

/** 오늘의 낮 산책 편지 (20편 순환, 낮 시간대 전용) */
export function pickTodayWalkLetter(
  nowMs: number,
  offset = 0,
  locale: Locale = 'ko',
  tzOffsetMin: number = KST_TZ_OFFSET_MIN,
): WalkLetterItem | null {
  if (isQuietNightWindowKst(nowMs, tzOffsetMin)) return null;
  const idx = Math.abs(kstEpochDay(nowMs) + offset) % MONG_DAYTIME_PACK.walkLetters.length;
  const item = MONG_DAYTIME_PACK.walkLetters[idx] ?? null;
  return item ? localizeWalkLetter(item, locale) : null;
}

export const FRIEND_ROTATION: readonly MungsilFriendId[] = ['poksom', 'jolgu', 'ppogwin', 'dotolryeong'];

/**
 * 오늘 배정할 뭉실단 친구 결정(순수 함수 · 결석 벌점 0 · 비연속 활동 4일 내 4친구 전원 도감 보장).
 * 1) 밤 21:00~05:59 KST는 항상 null
 * 2) 같은 KST 일차에 이미 배정된 친구가 있으면 당일 일관성 유지
 * 3) 미수집 친구가 남아 있으면 FRIEND_ROTATION 순서대로 첫 미수집 친구 우선 배정
 * 4) 4/4 전원 수집 완료 후에는 결정론적 일차 순환(FRIEND_ROTATION[day % 4])
 */
export function resolveTodayMungsilFriend(
  nowMs: number,
  state?: {
    readonly assignedDayKey: number | null;
    readonly assignedFriendId: MungsilFriendId | null;
    readonly collectedSeals: readonly MungsilFriendId[];
  } | null,
  tzOffsetMin: number = KST_TZ_OFFSET_MIN,
): MungsilFriendId | null {
  if (isQuietNightWindowKst(nowMs, tzOffsetMin)) return null;
  const day = Math.abs(kstEpochDay(nowMs));
  if (state) {
    if (state.assignedDayKey === day && state.assignedFriendId) {
      return state.assignedFriendId;
    }
    const uncollected = FRIEND_ROTATION.find((fid) => !state.collectedSeals.includes(fid));
    if (uncollected) return uncollected;
  }
  return FRIEND_ROTATION[day % FRIEND_ROTATION.length]!;
}

/** 오늘의 뭉실단 낮 방문 친구 (활동 4일 내 4친구 전원 보장, 21:00~05:59에는 항상 null) */
export function pickTodayMungsilVisit(
  nowMs: number,
  friendOverride?: MungsilFriendId | null,
  locale: Locale = 'ko',
  tzOffsetMin: number = KST_TZ_OFFSET_MIN,
): MungsilVisitItem | null {
  if (isQuietNightWindowKst(nowMs, tzOffsetMin)) return null;
  const day = Math.abs(kstEpochDay(nowMs));
  const friendId = friendOverride ?? FRIEND_ROTATION[day % FRIEND_ROTATION.length]!;
  const pool = MONG_DAYTIME_PACK.mungsilVisits.filter((v) => v.friendId === friendId);
  if (pool.length === 0) return null;
  const visitIdx = Math.floor(day / FRIEND_ROTATION.length) % pool.length;
  const item = pool[visitIdx] ?? null;
  return item ? localizeMungsilVisit(item, locale) : null;
}

/** 5색 기분 먹물 ID 기준 오늘의 밤·아침 연결 브리지 선택 (25종 순환) */
export function pickMoodBridgeById(moodId: MongMoodId, nowMs: number, locale: Locale = 'ko'): MoodBridgeItem {
  const pool = MONG_DAYTIME_PACK.moodBridges.filter((m) => m.moodId === moodId);
  const idx = pool.length > 0 ? Math.abs(kstEpochDay(nowMs)) % pool.length : 0;
  const item = pool[idx] ?? MONG_DAYTIME_PACK.moodBridges[0]!;
  return locale === 'en' ? toEnMoodBridge(item) : item;
}

/** 오늘의 낮 작은 돌봄 루틴 4개 선정 (16종 결정론적 순환) */
export function pickTodayCareRoutines(nowMs: number, locale: Locale = 'ko'): DaytimeCareRoutineItem[] {
  const all = MONG_DAYTIME_PACK.daytimeCareRoutines;
  const start = (Math.abs(kstEpochDay(nowMs)) * 4) % all.length;
  const out: DaytimeCareRoutineItem[] = [];
  for (let i = 0; i < 4; i++) {
    const item = all[(start + i) % all.length]!;
    out.push(locale === 'en' ? toEnCareRoutine(item) : item);
  }
  return out;
}

/** 간식/쓰다듬기 반응 선택 (16종: 4유형 × 4회차 순환) */
export function pickSnackOrPetReaction(
  actionType: MongSnackOrPetAction,
  interactionCount: number,
  locale: Locale = 'ko',
): SnackAndPetReactionItem {
  const pool = MONG_DAYTIME_PACK.snackAndPetReactions.filter((r) => r.actionType === actionType);
  const safeCount = Number.isFinite(interactionCount) ? Math.floor(Math.abs(interactionCount)) : 0;
  const idx = pool.length > 0 ? safeCount % pool.length : 0;
  const item = pool[idx] ?? MONG_DAYTIME_PACK.snackAndPetReactions[0]!;
  return locale === 'en' ? toEnSnackOrPet(item) : item;
}
