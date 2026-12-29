// 홈·잠금화면 한지 위젯 상태 모델 & 코덱(RN 의존 0, 스냅숏 스키마 변경 0, R11 zero-trace · K3 안전 가드).
// - 기존 1.0 평문 이름 값('달이')과 100% 하위 호환: decodeWidgetPayload가 평문·손상·빈 값을 모두 안전 복구한다.
// - 개인 수면 시각·수면 길이·연속 기록(스트릭) 숫자·건강 지표·사용자 입력 원문·PII는 절대 싣지 않는다.
// - K3 위기 날(crisis) 또는 애도 날(mourn)에는 과장된 인사 없이 중립 한지/밤먹 상태만 조용히 노출한다.
import { PALETTE, type sim } from '@mong/core';
import { getInkMoodSpec, resolveSolarTerm, type InkMoodId } from '../data/worldBible';
import { gentleVariationOf, type LunarPhaseId, type SeasonId } from '../game/gentleVariation';
import { getLocale, tIn, type Locale } from '../i18n';
import { hasForbiddenTrace } from '../share/hanjiPostcard';
import { isMorningPostcardWindowKst } from './stageAWidget';

export type WidgetMoodState = 'awake' | 'sleepy' | 'asleep';
export type WidgetTimeBucket = 'morning' | 'day' | 'evening' | 'night';
export type WidgetTone = 'hanji' | 'dusk' | 'ink';

export interface WidgetPayload {
  v: 2;
  /** 몽망이 이름(비어 있으면 기본 이름, 12자 상한, 금지 흔적 0) */
  name: string;
  /** 세 상태: awake | sleepy | asleep */
  state: WidgetMoodState;
  /** 거친 시간대(숫자 시각 0): morning | day | evening | night */
  timeOfDay: WidgetTimeBucket;
  /** 계절 한지 결 */
  season: SeasonId;
  /** 오프라인 삭망월 달 위상 */
  lunar: LunarPhaseId;
  /** 위젯 바탕 톤: hanji(아침·낮) | dusk(저녁) | ink(밤·수면) */
  tone: WidgetTone;
  /** 바탕 hex 색 */
  bgHex: string;
  /** 붓끝 먹빛 강조 hex 색 */
  inkHex: string;
  /** 아주 짧은 비강압 한 줄(위기·애도 날에는 빈 문자열) */
  note: string;
  /** 애도 날 또는 K3 위기 날 중립 고요 가드 */
  quiet: boolean;
  /** 표시 언어 */
  locale: Locale;
  /** Stage A: 24절기명(고요 모드 비노출) */
  solarTermName?: string;
  /** Stage A: 24절기 서실 한 줄(<=20자, 고요 모드 비노출) */
  solarTermLine?: string;
  /** Stage A: 오늘의 먹빛 ID */
  inkMoodId?: InkMoodId;
  /** Stage A: 오늘의 먹빛 광물 안료 Hex */
  inkMoodHex?: string;
  /** Stage A: 아침 06:30 새 수묵 엽서 도착 표식 */
  hasFreshMorningPostcard?: boolean;
}

export interface WidgetSyncContext {
  nowMs: number;
  sleepy?: boolean;
  mourn?: boolean;
  crisis?: boolean;
  locale?: Locale;
  inkMoodId?: InkMoodId;
  forcePostcardReady?: boolean;
}

const VALID_STATES = new Set<WidgetMoodState>(['awake', 'sleepy', 'asleep']);
const VALID_TIMES = new Set<WidgetTimeBucket>(['morning', 'day', 'evening', 'night']);
const VALID_SEASONS = new Set<SeasonId>(['spring', 'summer', 'autumn', 'winter']);
const VALID_LUNARS = new Set<LunarPhaseId>(['new', 'waxing', 'full', 'waning']);
const VALID_TONES = new Set<WidgetTone>(['hanji', 'dusk', 'ink']);
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

/** 재촉·죄책감·숫자 스트릭·부재 암시 차단(Q14 · D-03 · R11) */
const WIDGET_PUSH_RE =
  /\uC624\uC138\uC694|\uB3CC\uC544\uC640|\uB3CC\uBD10|\uCC59\uACA8|\uBE68\uB9AC|\uC5B4\uC11C|\uB193\uCE58|\uC78A\uC9C0|\uAE30\uB2E4\uB9AC|\uBCF4\uACE0\s*\uC2F6|\uC678\uB85C|\uC11C\uC6B4|\uBBF8\uC548|\uAC71\uC815|\uAD76|\uC2DC\uB4E4|\uB9D0\uB77C|\uC8FD|\uC5F0\uC18D|\d+\s*(?:\uC77C|\uBC24|\uD68C|\uC2DC\uAC04|\uBD84|days?|nights?|hrs?|hours?)|\uC2A4\uD2B8\uB9AD|\uB04A|come back|hurry|don'?t (?:forget|miss)|waiting|miss(?:ed)? you|lonely|sorry|worr|starv|wither|dying|streak/i;

const DUSK_BG = '#E8DFCE';
const DUSK_INK = '#2B2A28';

/** Android 2×2 최소 위젯(110dp×110dp · 200% 글자 확대) 안전 치수 상수(M3) */
export const ANDROID_WIDGET_LAYOUT = {
  minBoxDp: 110,
  paddingDp: 8,
  svgWidthDp: 48,
  svgHeightDp: 38,
  nameFontDp: 12,
  nameMarginTopDp: 2,
  noteFontDp: 9,
  noteMarginTopDp: 1,
} as const;

/** 위젯 문자열 금지 흔적 검사: R11 수면 시각/길이/스트릭/건강지표/PII + 재촉/죄책감 문구 */
export function hasWidgetForbiddenTrace(text: string): boolean {
  if (!text) return false;
  return hasForbiddenTrace(text) || WIDGET_PUSH_RE.test(text);
}

/** 위젯 이름 정화: 금지 흔적·줄바꿈·12자 초과를 안전하게 걸러낸다 */
export function sanitizeWidgetName(raw: string | null | undefined, locale: Locale, allowEmpty = false): string {
  const cleaned = typeof raw === 'string' ? raw.replace(/[\r\n\t]+/g, ' ').trim() : '';
  if (!cleaned) return allowEmpty ? '' : tIn(locale, 'name.default');
  if (hasWidgetForbiddenTrace(cleaned)) return allowEmpty ? '' : tIn(locale, 'name.default');
  return [...cleaned].slice(0, 12).join('');
}

function sanitizeWidgetNote(raw: string | null | undefined, quiet: boolean): string {
  if (quiet || typeof raw !== 'string') return '';
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim();
  if (!cleaned || hasWidgetForbiddenTrace(cleaned)) return '';
  return [...cleaned].slice(0, 32).join('');
}

function sanitizeHex(raw: unknown, fallback: string): string {
  return typeof raw === 'string' && HEX_COLOR_RE.test(raw) ? raw.toUpperCase() : fallback;
}

function timeBucketOf(tod: 'dawn' | 'morning' | 'afternoon' | 'evening' | 'night'): WidgetTimeBucket {
  if (tod === 'dawn' || tod === 'morning') return 'morning';
  if (tod === 'afternoon') return 'day';
  if (tod === 'evening') return 'evening';
  return 'night';
}

/** 세 상태 전환 순수 함수: 수면/졸림/깨어 있음 (애도·위기 날에도 조용한 기본 상태 유지) */
export function widgetMoodOf(input: { phase?: sim.State['phase']; sleepy?: boolean; quiet?: boolean }): WidgetMoodState {
  if (input.phase === 'asleep') return 'asleep';
  if (input.quiet) return 'awake';
  return input.sleepy ? 'sleepy' : 'awake';
}

function noteKeyFor(mood: WidgetMoodState, timeOfDay: WidgetTimeBucket) {
  if (mood === 'asleep') return 'widget.note.asleep' as const;
  if (mood === 'sleepy') return 'widget.note.sleepy' as const;
  if (timeOfDay === 'morning') return 'widget.note.morning' as const;
  if (timeOfDay === 'evening') return 'widget.note.evening' as const;
  if (timeOfDay === 'night') return 'widget.note.night' as const;
  return 'widget.note.day' as const;
}

function paletteFor(mood: WidgetMoodState, timeOfDay: WidgetTimeBucket, quiet: boolean, paperTint: string, inkAccent: string): { tone: WidgetTone; bgHex: string; inkHex: string } {
  if (quiet) {
    return mood === 'asleep'
      ? { tone: 'ink', bgHex: PALETTE.night.bg, inkHex: PALETTE.night.text }
      : { tone: 'hanji', bgHex: PALETTE.day.bg, inkHex: PALETTE.day.text };
  }
  if (mood === 'asleep' || timeOfDay === 'night') {
    return { tone: 'ink', bgHex: PALETTE.night.bg, inkHex: PALETTE.night.text };
  }
  if (timeOfDay === 'evening') {
    return { tone: 'dusk', bgHex: DUSK_BG, inkHex: DUSK_INK };
  }
  return { tone: 'hanji', bgHex: paperTint, inkHex: inkAccent };
}

/** 앱 상태 + 시간대·계절 변주 → 안전한 위젯 페이로드(숫자 시각·수면 길이·스트릭·PII 0) */
export function buildWidgetState(
  state:
    | (Pick<sim.State, 'name'> &
        Partial<Pick<sim.State, 'phase' | 'cards' | 'dayIndex'>> & {
          clock?: Pick<sim.ClockState, 'tzOffsetMin'>;
          mourning?: boolean;
        })
    | null
    | undefined,
  ctx: WidgetSyncContext,
): WidgetPayload {
  const locale = ctx.locale ?? getLocale();
  const tzOffsetMin = state?.clock?.tzOffsetMin ?? 0;
  const variation = gentleVariationOf({
    nowMs: ctx.nowMs,
    tzOffsetMin,
    cardsCount: state?.cards?.length ?? 0,
    dayIndex: state?.dayIndex,
  });
  const quiet = Boolean(ctx.mourn || ctx.crisis || state?.mourning);
  const mood = widgetMoodOf({ phase: state?.phase, sleepy: ctx.sleepy, quiet });
  const timeOfDay = timeBucketOf(variation.timeOfDay);
  const { tone, bgHex, inkHex } = paletteFor(mood, timeOfDay, quiet, variation.paperTint, variation.inkAccent);
  const name = sanitizeWidgetName(state?.name?.text, locale);
  const note = quiet ? '' : sanitizeWidgetNote(tIn(locale, noteKeyFor(mood, timeOfDay)), false);
  const solarTerm = resolveSolarTerm(ctx.nowMs, tzOffsetMin || 540);
  const moodSpec = getInkMoodSpec(ctx.inkMoodId ?? 'celadon');
  const hasFreshMorningPostcard = quiet
    ? false
    : (ctx.forcePostcardReady ?? isMorningPostcardWindowKst(ctx.nowMs, tzOffsetMin || 540));

  return {
    v: 2,
    name,
    state: mood,
    timeOfDay,
    season: variation.season,
    lunar: variation.lunar,
    tone,
    bgHex,
    inkHex,
    note,
    quiet,
    locale,
    ...(quiet
      ? {}
      : {
          solarTermName: solarTerm.name,
          solarTermLine: sanitizeWidgetNote(solarTerm.line, false),
          inkMoodId: moodSpec.id,
          inkMoodHex: moodSpec.hex,
          hasFreshMorningPostcard,
        }),
  };
}

/** 빈 값·손상 복구용 기본 중립 한지 페이로드 */
export function defaultWidgetPayload(locale: Locale = getLocale(), emptyName = false): WidgetPayload {
  return {
    v: 2,
    name: emptyName ? '' : tIn(locale, 'name.default'),
    state: 'awake',
    timeOfDay: 'day',
    season: 'spring',
    lunar: 'full',
    tone: 'hanji',
    bgHex: PALETTE.day.bg,
    inkHex: PALETTE.day.text,
    note: '',
    quiet: false,
    locale,
  };
}

/** 위젯 브릿지 저장용 직렬화: 화이트리스트 필드만 안전 정화해 JSON으로 내보낸다 */
export function encodeWidgetPayload(payload: WidgetPayload): string {
  const locale: Locale = payload.locale === 'en' ? 'en' : 'ko';
  const quiet = Boolean(payload.quiet);
  const mood: WidgetMoodState = VALID_STATES.has(payload.state) ? payload.state : 'awake';
  const timeOfDay: WidgetTimeBucket = VALID_TIMES.has(payload.timeOfDay) ? payload.timeOfDay : 'day';
  const season: SeasonId = VALID_SEASONS.has(payload.season) ? payload.season : 'spring';
  const lunar: LunarPhaseId = VALID_LUNARS.has(payload.lunar) ? payload.lunar : 'full';
  const rawTone: WidgetTone = VALID_TONES.has(payload.tone) ? payload.tone : mood === 'asleep' ? 'ink' : 'hanji';
  const tone: WidgetTone = quiet ? (mood === 'asleep' ? 'ink' : 'hanji') : rawTone;
  const defaultBg = tone === 'ink' ? PALETTE.night.bg : tone === 'dusk' ? DUSK_BG : PALETTE.day.bg;
  const defaultInk = tone === 'ink' ? PALETTE.night.text : PALETTE.day.text;
  const validMoods = new Set<InkMoodId>(['amber', 'celadon', 'plum', 'indigo', 'mist']);
  const safeMoodId = payload.inkMoodId && validMoods.has(payload.inkMoodId) ? payload.inkMoodId : undefined;
  const safeTermName = quiet ? undefined : sanitizeWidgetNote(payload.solarTermName, false) || undefined;
  const safeTermLine = quiet ? undefined : sanitizeWidgetNote(payload.solarTermLine, false) || undefined;
  const safeMoodHex = quiet ? undefined : sanitizeHex(payload.inkMoodHex, '');
  const safe: WidgetPayload = {
    v: 2,
    name: sanitizeWidgetName(payload.name, locale),
    state: mood,
    timeOfDay,
    season,
    lunar,
    tone,
    bgHex: quiet ? defaultBg : sanitizeHex(payload.bgHex, defaultBg),
    inkHex: quiet ? defaultInk : sanitizeHex(payload.inkHex, defaultInk),
    note: sanitizeWidgetNote(payload.note, quiet),
    quiet,
    locale,
    ...(safeTermName ? { solarTermName: safeTermName } : {}),
    ...(safeTermLine ? { solarTermLine: safeTermLine } : {}),
    ...(safeMoodId && !quiet ? { inkMoodId: safeMoodId } : {}),
    ...(safeMoodHex && !quiet ? { inkMoodHex: safeMoodHex } : {}),
    ...(!quiet && payload.hasFreshMorningPostcard ? { hasFreshMorningPostcard: true } : {}),
  };
  return JSON.stringify(safe);
}

/**
 * 위젯 값 복호화(하위 호환 + 손상·오염 복구):
 * - 빈 값/undefined → 중립 한지(name='')
 * - 1.0 평문 이름('달이') → 평문 하위 호환 복원
 * - v2 JSON → 스키마·R11 흔적 정화 후 복원
 * - 깨진 JSON/잘못된 타입 → 예외 0, 중립 한지 안전 복구
 */
export function decodeWidgetPayload(raw: string | null | undefined, fallbackLocale: Locale = getLocale()): WidgetPayload {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return defaultWidgetPayload(fallbackLocale, true);

  if (!trimmed.startsWith('{')) {
    return {
      ...defaultWidgetPayload(fallbackLocale, false),
      name: sanitizeWidgetName(trimmed, fallbackLocale),
    };
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return defaultWidgetPayload(fallbackLocale, false);
    }
    const o = parsed as Record<string, unknown>;
    const locale: Locale = o.locale === 'en' ? 'en' : o.locale === 'ko' ? 'ko' : fallbackLocale;
    const quiet = o.quiet === true;
    const mood: WidgetMoodState = typeof o.state === 'string' && VALID_STATES.has(o.state as WidgetMoodState) ? (o.state as WidgetMoodState) : 'awake';
    const timeOfDay: WidgetTimeBucket = typeof o.timeOfDay === 'string' && VALID_TIMES.has(o.timeOfDay as WidgetTimeBucket) ? (o.timeOfDay as WidgetTimeBucket) : 'day';
    const season: SeasonId = typeof o.season === 'string' && VALID_SEASONS.has(o.season as SeasonId) ? (o.season as SeasonId) : 'spring';
    const lunar: LunarPhaseId = typeof o.lunar === 'string' && VALID_LUNARS.has(o.lunar as LunarPhaseId) ? (o.lunar as LunarPhaseId) : 'full';
    const rawTone: WidgetTone = typeof o.tone === 'string' && VALID_TONES.has(o.tone as WidgetTone) ? (o.tone as WidgetTone) : mood === 'asleep' ? 'ink' : 'hanji';
    const tone: WidgetTone = quiet ? (mood === 'asleep' ? 'ink' : 'hanji') : rawTone;
    const defaultBg = tone === 'ink' ? PALETTE.night.bg : tone === 'dusk' ? DUSK_BG : PALETTE.day.bg;
    const defaultInk = tone === 'ink' ? PALETTE.night.text : PALETTE.day.text;

    const validMoods = new Set<InkMoodId>(['amber', 'celadon', 'plum', 'indigo', 'mist']);
    const rawMoodId = typeof o.inkMoodId === 'string' && validMoods.has(o.inkMoodId as InkMoodId) ? (o.inkMoodId as InkMoodId) : undefined;
    const rawTermName = !quiet && typeof o.solarTermName === 'string' ? sanitizeWidgetNote(o.solarTermName, false) || undefined : undefined;
    const rawTermLine = !quiet && typeof o.solarTermLine === 'string' ? sanitizeWidgetNote(o.solarTermLine, false) || undefined : undefined;
    const rawMoodHex = !quiet && typeof o.inkMoodHex === 'string' && HEX_COLOR_RE.test(o.inkMoodHex) ? o.inkMoodHex.toUpperCase() : undefined;
    const rawFresh = !quiet && o.hasFreshMorningPostcard === true;

    return {
      v: 2,
      name: sanitizeWidgetName(typeof o.name === 'string' ? o.name : '', locale),
      state: mood,
      timeOfDay,
      season,
      lunar,
      tone,
      bgHex: quiet ? defaultBg : sanitizeHex(o.bgHex, defaultBg),
      inkHex: quiet ? defaultInk : sanitizeHex(o.inkHex, defaultInk),
      note: sanitizeWidgetNote(typeof o.note === 'string' ? o.note : '', quiet),
      quiet,
      locale,
      ...(rawTermName ? { solarTermName: rawTermName } : {}),
      ...(rawTermLine ? { solarTermLine: rawTermLine } : {}),
      ...(rawMoodId && !quiet ? { inkMoodId: rawMoodId } : {}),
      ...(rawMoodHex ? { inkMoodHex: rawMoodHex } : {}),
      ...(rawFresh ? { hasFreshMorningPostcard: true } : {}),
    };
  } catch {
    return defaultWidgetPayload(fallbackLocale, false);
  }
}

/** 위젯 접근성 라벨(VoiceOver / TalkBack): 이름 + 상태 한 줄(고요 모드·빈 이름 안전 처리) */
export function widgetA11yLabel(payload: WidgetPayload): string {
  const who = payload.name || tIn(payload.locale, 'name.default');
  if (payload.quiet) return who;
  const stateKey =
    payload.state === 'asleep'
      ? 'widget.state.asleep'
      : payload.state === 'sleepy'
        ? 'widget.state.sleepy'
        : 'widget.state.awake';
  return tIn(payload.locale, 'widget.a11y', { name: who, state: tIn(payload.locale, stateKey) });
}
