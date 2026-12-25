// 무죄책감 '소소한 밤/아침 변주(한지 결 · 계절 붓끝 인사)' 순수 모듈(RN 의존 0, 스냅숏 스키마 변경 0).
// 스트릭 숫자·연속 기록·빠진 날 벌칙 없이 계절·달 위상·시간대·누적 만남만으로
// Day-7~30+ 장기 사용의 단조로움을 해소하는 잔잔한 문구와 한지/먹빛 톤을 결정적으로 고른다.

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
export type LunarPhaseId = 'new' | 'waxing' | 'full' | 'waning';
export type TimeOfDayId = 'dawn' | 'morning' | 'afternoon' | 'evening' | 'night';
export type EncounterTier = 'first' | 'week' | 'fortnight' | 'threeWeeks' | 'moonCycle';

export type GentleSeasonLabelKey = `gentle.season.${SeasonId}`;
export type GentleLunarLabelKey = `gentle.lunar.${LunarPhaseId}`;
export type GentlePostcardNoteKey = `gentle.postcardNote.${SeasonId}`;
export type GentleWhisperKey =
  | 'gentle.whisper.first.0'
  | 'gentle.whisper.first.1'
  | 'gentle.whisper.week.0'
  | 'gentle.whisper.week.1'
  | 'gentle.whisper.fortnight.0'
  | 'gentle.whisper.fortnight.1'
  | 'gentle.whisper.threeWeeks.0'
  | 'gentle.whisper.threeWeeks.1'
  | `gentle.whisper.moonCycle.${SeasonId}`;

export interface GentleVariationInput {
  /** 현재 시각(epoch ms) */
  nowMs: number;
  /** 로컬 타임존 오프셋(분, 예: KST = +540) */
  tzOffsetMin: number;
  /** 누적 카드/만남 수(연속 스트릭 아님, 0 이상) */
  cardsCount: number;
  /** 선택적 누적 dayIndex(같은 계절 안 문구 순환에만 사용) */
  dayIndex?: number;
}

export interface GentleVariation {
  season: SeasonId;
  lunar: LunarPhaseId;
  timeOfDay: TimeOfDayId;
  tier: EncounterTier;
  /** 계절 한지 바탕 미세 톤 */
  paperTint: string;
  /** 계절 붓끝 먹빛 미세 톤 */
  inkAccent: string;
  /** 낮 교감용 잔잔한 붓끝 한 줄 키 */
  whisperKey: GentleWhisperKey;
  /** 9:16 한지 엽서용 계절/결 한 줄 키 */
  postcardNoteKey: GentlePostcardNoteKey;
  seasonLabelKey: GentleSeasonLabelKey;
  lunarLabelKey: GentleLunarLabelKey;
}

/** 2000-01-06T18:14:00Z 기준 삭망월(29.53058867일) — 100% 오프라인 천문 근사 */
const NEW_MOON_EPOCH_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
const SYNODIC_MONTH_MS = 29.53058867 * 86_400_000;

const SEASON_PALETTE: Record<SeasonId, { paperTint: string; inkAccent: string }> = {
  spring: { paperTint: '#F4EFE6', inkAccent: '#5C4F4A' },
  summer: { paperTint: '#EFEFE7', inkAccent: '#3D4B45' },
  autumn: { paperTint: '#F3ECE0', inkAccent: '#5D463B' },
  winter: { paperTint: '#ECEEEB', inkAccent: '#3B424D' },
};

function localParts(nowMs: number, tzOffsetMin: number): { month: number; hour: number; dayStamp: number } {
  const safeMs = Number.isFinite(nowMs) ? nowMs : 0;
  const safeTz = Number.isFinite(tzOffsetMin) ? tzOffsetMin : 0;
  const shifted = new Date(safeMs + safeTz * 60_000);
  return {
    month: shifted.getUTCMonth() + 1,
    hour: shifted.getUTCHours(),
    dayStamp: Math.floor((safeMs + safeTz * 60_000) / 86_400_000),
  };
}

/** 로컬 달력 월 → 계절(북반구 기준, 3~5 봄 · 6~8 여름 · 9~11 가을 · 12~2 겨울) */
export function seasonOf(nowMs: number, tzOffsetMin: number): SeasonId {
  const { month } = localParts(nowMs, tzOffsetMin);
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

/** 오프라인 삭망월 기준 달 위상(4단계) */
export function lunarPhaseOf(nowMs: number): LunarPhaseId {
  const safeMs = Number.isFinite(nowMs) ? nowMs : NEW_MOON_EPOCH_MS;
  const raw = (safeMs - NEW_MOON_EPOCH_MS) % SYNODIC_MONTH_MS;
  const phase = (raw < 0 ? raw + SYNODIC_MONTH_MS : raw) / SYNODIC_MONTH_MS;
  if (phase < 0.125 || phase >= 0.875) return 'new';
  if (phase < 0.375) return 'waxing';
  if (phase < 0.625) return 'full';
  return 'waning';
}

/** 로컬 시각 → 시간대(숫자 시각 노출 0) */
export function timeOfDayOf(nowMs: number, tzOffsetMin: number): TimeOfDayId {
  const { hour } = localParts(nowMs, tzOffsetMin);
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

/** 누적 만남 마일스톤(연속 출석 아님 · 빠진 날 페널티 0) */
export function encounterTierOf(cardsCount: number): EncounterTier {
  const n = Math.max(0, Math.floor(Number.isFinite(cardsCount) ? cardsCount : 0));
  if (n >= 30) return 'moonCycle';
  if (n >= 21) return 'threeWeeks';
  if (n >= 14) return 'fortnight';
  if (n >= 7) return 'week';
  return 'first';
}

function whisperKeyFor(tier: EncounterTier, season: SeasonId, parity: 0 | 1): GentleWhisperKey {
  if (tier === 'moonCycle') return `gentle.whisper.moonCycle.${season}`;
  if (tier === 'threeWeeks') return parity === 0 ? 'gentle.whisper.threeWeeks.0' : 'gentle.whisper.threeWeeks.1';
  if (tier === 'fortnight') return parity === 0 ? 'gentle.whisper.fortnight.0' : 'gentle.whisper.fortnight.1';
  if (tier === 'week') return parity === 0 ? 'gentle.whisper.week.0' : 'gentle.whisper.week.1';
  return parity === 0 ? 'gentle.whisper.first.0' : 'gentle.whisper.first.1';
}

/** 현재 시각·누적 만남에서 결정적인 한지 결·계절 붓끝 변주를 만든다 */
export function gentleVariationOf(input: GentleVariationInput): GentleVariation {
  const season = seasonOf(input.nowMs, input.tzOffsetMin);
  const lunar = lunarPhaseOf(input.nowMs);
  const timeOfDay = timeOfDayOf(input.nowMs, input.tzOffsetMin);
  const tier = encounterTierOf(input.cardsCount);
  const { dayStamp } = localParts(input.nowMs, input.tzOffsetMin);
  const seed = Math.abs(Math.floor(input.dayIndex ?? dayStamp));
  const parity: 0 | 1 = seed % 2 === 0 ? 0 : 1;
  const palette = SEASON_PALETTE[season];
  return {
    season,
    lunar,
    timeOfDay,
    tier,
    paperTint: palette.paperTint,
    inkAccent: palette.inkAccent,
    whisperKey: whisperKeyFor(tier, season, parity),
    postcardNoteKey: `gentle.postcardNote.${season}`,
    seasonLabelKey: `gentle.season.${season}`,
    lunarLabelKey: `gentle.lunar.${lunar}`,
  };
}
