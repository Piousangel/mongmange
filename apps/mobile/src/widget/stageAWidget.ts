// Stage A 2×2 · 4×2 한옥 서실 홈 위젯 스냅샷 브리지 (WORLD-STORY-BIBLE.md 직연동).
// - R11 불변식: 수면 시각/길이·연속 스트릭·건강지표·PII 0건.
// - K3 위기·애도 날에는 절기 문구·엽서 표식을 비우고 조용한 중립 한지/밤먹만 노출.
import {
  BIBLE_PALETTE,
  getInkMoodSpec,
  resolveBibleTimeSlot,
  resolveSolarTerm,
  type InkMoodId,
  type TimeSlot,
} from '../data/worldBible';

export interface StageAWidgetSnapshot {
  readonly size: '2x2' | '4x2';
  readonly timeSlot: TimeSlot;
  readonly isNight: boolean;
  readonly bgHex: string;
  readonly textHex: string;
  readonly subTextHex: string;
  readonly solarTermName: string;
  readonly solarTermLine: string; // <= 20 chars
  readonly inkMoodId: InkMoodId;
  readonly inkMoodName: string;
  readonly inkMoodHex: string;
  /** 아침 06:30 이후 새 수묵 엽서 도착 표식 */
  readonly morningPostcardReady: boolean;
  readonly quiet: boolean;
}

export function isMorningPostcardWindowKst(nowMs: number, tzOffsetMin = 540): boolean {
  const local = new Date(nowMs + tzOffsetMin * 60_000);
  const mins = local.getUTCHours() * 60 + local.getUTCMinutes();
  // 06:30 (390) ~ 12:00 (720) 아침 엽서 도착 표식 창
  return mins >= 390 && mins < 720;
}

export function buildStageAWidgetSnapshot(input: {
  readonly size: '2x2' | '4x2';
  readonly nowMs: number;
  readonly tzOffsetMin?: number;
  readonly inkMoodId: InkMoodId;
  readonly forceNight?: boolean;
  readonly forcePostcardReady?: boolean;
  readonly quiet?: boolean;
}): StageAWidgetSnapshot {
  const tz = input.tzOffsetMin ?? 540;
  const timeSlot = input.forceNight ? 'night' : resolveBibleTimeSlot(input.nowMs, tz);
  const isNight = timeSlot === 'night';
  const term = resolveSolarTerm(input.nowMs, tz);
  const mood = getInkMoodSpec(input.inkMoodId);
  const quiet = Boolean(input.quiet);
  const morningPostcardReady = quiet
    ? false
    : (input.forcePostcardReady ?? isMorningPostcardWindowKst(input.nowMs, tz));

  return {
    size: input.size,
    timeSlot,
    isNight,
    bgHex: isNight ? BIBLE_PALETTE.nightBase : BIBLE_PALETTE.hanji,
    textHex: isNight ? BIBLE_PALETTE.hanji : BIBLE_PALETTE.ink,
    subTextHex: isNight ? '#B8B1A5' : '#5E554B',
    solarTermName: term.name,
    solarTermLine: quiet ? '' : term.line,
    inkMoodId: mood.id,
    inkMoodName: mood.name,
    inkMoodHex: mood.hex,
    morningPostcardReady,
    quiet,
  };
}
