// 30일치 정품 낮 콘텐츠 데이터팩(97종: 산책 편지 20 · 뭉실단 방문 20 · 기분 브리지 25 · 낮 돌봄 16 · 간식/쓰다듬기 16).
// SCHEMA-AND-IMPORT-GUIDE.md 규격 그대로 직접 JSON import + KST 결정론적 순환 + 밤(21:00~05:59) 고요 분리.
import rawMongPack from './mongmang-daytime-content-30d.json';
import type { MungsilFriendId } from '../assets/plushRegistry';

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
      lipHex: string;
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
  warm: { inkHex: '#C97A32', lipHex: '#8E5019', labelKey: 'dayStudio.mood.warm.label', descKey: 'dayStudio.mood.warm.desc' },
  calm: { inkHex: '#4E725E', lipHex: '#334E3F', labelKey: 'dayStudio.mood.calm.label', descKey: 'dayStudio.mood.calm.desc' },
  flutter: { inkHex: '#C25F67', lipHex: '#893B42', labelKey: 'dayStudio.mood.flutter.label', descKey: 'dayStudio.mood.flutter.desc' },
  tangled: { inkHex: '#5D667E', lipHex: '#3E4558', labelKey: 'dayStudio.mood.tangled.label', descKey: 'dayStudio.mood.tangled.desc' },
  cloudy: { inkHex: '#7A6E63', lipHex: '#544B43', labelKey: 'dayStudio.mood.cloudy.label', descKey: 'dayStudio.mood.cloudy.desc' },
};

/** KST 로컬 시(0..23) 반환 */
export function kstHourOf(nowMs: number): number {
  const kst = new Date(nowMs + 9 * 3600 * 1000);
  return kst.getUTCHours();
}

/** 21:00~05:59 고요한 밤 수면 루프 여부 (true면 4친구 방문·낮 팝업 완전 비활성) */
export function isQuietNightWindowKst(nowMs: number): boolean {
  const h = kstHourOf(nowMs);
  return h >= 21 || h < 6;
}

/** 시간대 창가 하늘 슬롯 */
export type StudyTimeSlot = 'morning' | 'day' | 'sunset' | 'night';

export function studyTimeSlotKst(nowMs: number): StudyTimeSlot {
  const h = kstHourOf(nowMs);
  if (h >= 21 || h < 6) return 'night';
  if (h < 11) return 'morning';
  if (h < 17) return 'day';
  return 'sunset';
}

/** KST 기준 결정론적 일차 인덱스 */
export function kstEpochDay(nowMs: number): number {
  return Math.floor((nowMs + 9 * 3600 * 1000) / 86_400_000);
}

/** 오늘의 낮 산책 편지 (20편 순환, 낮 시간대 전용) */
export function pickTodayWalkLetter(nowMs: number, offset = 0): WalkLetterItem | null {
  if (isQuietNightWindowKst(nowMs)) return null;
  const idx = Math.abs(kstEpochDay(nowMs) + offset) % MONG_DAYTIME_PACK.walkLetters.length;
  return MONG_DAYTIME_PACK.walkLetters[idx] ?? null;
}

const FRIEND_ROTATION: readonly MungsilFriendId[] = ['poksom', 'jolgu', 'ppogwin', 'dotolryeong'];

/** 오늘의 뭉실단 낮 방문 친구 (첫 4일 내 4친구 전원 보장, 21:00~05:59에는 항상 null) */
export function pickTodayMungsilVisit(nowMs: number, friendOverride?: MungsilFriendId | null): MungsilVisitItem | null {
  if (isQuietNightWindowKst(nowMs)) return null;
  const day = Math.abs(kstEpochDay(nowMs));
  const friendId = friendOverride ?? FRIEND_ROTATION[day % FRIEND_ROTATION.length]!;
  const pool = MONG_DAYTIME_PACK.mungsilVisits.filter((v) => v.friendId === friendId);
  if (pool.length === 0) return null;
  const visitIdx = Math.floor(day / FRIEND_ROTATION.length) % pool.length;
  return pool[visitIdx] ?? null;
}

/** 5색 기분 먹물 ID 기준 오늘의 밤·아침 연결 브리지 선택 (25종 순환) */
export function pickMoodBridgeById(moodId: MongMoodId, nowMs: number): MoodBridgeItem {
  const pool = MONG_DAYTIME_PACK.moodBridges.filter((m) => m.moodId === moodId);
  const idx = Math.abs(kstEpochDay(nowMs)) % pool.length;
  return pool[idx] ?? MONG_DAYTIME_PACK.moodBridges[0]!;
}

/** 오늘의 낮 작은 돌봄 루틴 4개 선정 (16종 결정론적 순환) */
export function pickTodayCareRoutines(nowMs: number): DaytimeCareRoutineItem[] {
  const all = MONG_DAYTIME_PACK.daytimeCareRoutines;
  const start = (Math.abs(kstEpochDay(nowMs)) * 4) % all.length;
  const out: DaytimeCareRoutineItem[] = [];
  for (let i = 0; i < 4; i++) {
    out.push(all[(start + i) % all.length]!);
  }
  return out;
}

/** 간식/쓰다듬기 반응 선택 (16종: 4유형 × 4회차 순환) */
export function pickSnackOrPetReaction(actionType: MongSnackOrPetAction, interactionCount: number): SnackAndPetReactionItem {
  const pool = MONG_DAYTIME_PACK.snackAndPetReactions.filter((r) => r.actionType === actionType);
  const idx = Math.abs(interactionCount) % pool.length;
  return pool[idx] ?? MONG_DAYTIME_PACK.snackAndPetReactions[0]!;
}
