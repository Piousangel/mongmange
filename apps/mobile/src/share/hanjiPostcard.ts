// 9:16 한지 꿈·아침 엽서 순수 도메인·포맷·안전 가드 모듈(RN/Expo 의존 0, 테스트 대상).
// - R11 zero-trace: 개인 수면 시각·수면 시간·연속 기록 숫자·건강 지표·PII(이메일·전화번호·외부 URL) 절대 제외.
// - 안전 제한 모드(restricted): 호출부가 민감 세션으로 표시하면 공유 노출을 차단하고,
//   직접 호출되더라도 원문 대신 중립적인 안전 한지 문구만 반환한다(원문 유출 0%).
// - 죄책감·벌칙·스트릭 압박 문구 0건.
import type { DreamAspect, sim } from '@mong/core';
import { gentleVariationOf, type GentleVariation } from '../game/gentleVariation';
import { getLocale, tIn, type Locale } from '../i18n';

export const POSTCARD_ASPECT: DreamAspect = '9:16';
export const POSTCARD_WIDTH = 1080;
export const POSTCARD_HEIGHT = 1920;
export const POSTCARD_SEAL_DOMAIN = 'mongmang.ink';

export interface HanjiPostcardBuildInput {
  card: Pick<sim.DreamCard, 'night' | 'motifId' | 'nightsMerged'>;
  /** 화면의 모티프/상태 한 줄 */
  motifTitle: string;
  /** 화면의 시적 한 줄 */
  poeticLine: string;
  /** 표시 시각(로컬 계절·달 위상 계산에만 사용, 시·분 숫자는 출력하지 않음) */
  nowMs: number;
  /** 타임존 오프셋(분) */
  tzOffsetMin: number;
  /** 누적 카드 수(연속 스트릭 아님) */
  cardsCount: number;
  /** 언어(미지정 시 현재 앱 언어) */
  locale?: Locale;
  /**
   * 민감/안전 제한 플래그(호출부가 중립 불리언으로 전달).
   * true이면 공유 버튼 미노출 대상이며, 모델 생성 시에도 원문·모티프를 중립 한지 문구로 치환한다.
   */
  restricted?: boolean;
}

export interface HanjiPostcardModel {
  aspect: DreamAspect;
  width: number;
  height: number;
  locale: Locale;
  motifTitle: string;
  poeticLine: string;
  /** 부드러운 계절·달 위상 표기(시계 시각·수면 시간·연속 일수 0) */
  softDateLabel: string;
  /** 계절·한지 결 변주 한 줄 */
  variationNote: string;
  /** 하단 mongmang.ink 인장 각인 */
  sealText: string;
  paperTint: string;
  inkAccent: string;
  variation: GentleVariation;
  restricted: boolean;
}

const TRACE_PATTERNS: readonly RegExp[] = [
  // 개인 시각 (22:30, 7:05, AM/PM, 오전 7시, 오후 11시, 23시 15분)
  /\b\d{1,2}:\d{2}\b/,
  /\b\d{1,2}\s?(?:am|pm)\b/i,
  /(?:\uC624\uC804|\uC624\uD6C4)\s*\d{1,2}\s*\uC2DC/,
  /\d{1,2}\s*\uC2DC\s*\d{1,2}\s*\uBD84/,
  // 수면 시간 / 길이 (7시간, 7h 30m, 6.5 hours, 420분 수면)
  /\d+(?:\.\d+)?\s*(?:\uC2DC\uAC04|\uBD84\s*\uC218\uBA74)/,
  /\d+(?:\.\d+)?\s*(?:hrs?|hours?|mins?\s*sleep|minutes?\s*sleep)\b/i,
  /\b\d+\s*h\s*\d+\s*m\b/i,
  // 연속 기록 / 스트릭 / 죄책감 / 벌칙
  /\d+\s*\uC77C\s*\uC5F0\uC18D/,
  /\uC5F0\uC18D\s*\d+\s*\uC77C/,
  /\bstreak\b/i,
  /\bmissed\s+days?\b/i,
  /\uBE60\uC9C4\s*\uB0A0|\uBC8C\uCE59|\uCD08\uAE30\uD654|\uC2E4\uD328\s*\uAE30\uB85D/,
  // 건강 지표 (심박·혈압·HRV·REM·걸음 수·칼로리)
  /\b(?:bpm|hrv|spo2|kcal|rem\s+sleep|deep\s+sleep|heart\s+rate|steps)\b/i,
  /\uC2EC\uBC15\uC218?|\uD608\uC555|\uCCB4\uC911|\uCE7C\uB85C\uB9AC|\uC218\uBA74\s*\uC810\uC218/,
  // PII: 이메일, 전화번호, 외부 URL (mongmang.ink 제외)
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i,
  /(?:\+?\d{1,3}[\s-]?)?0?1[0-9][\s-]?\d{3,4}[\s-]?\d{4}/,
  /\b\d{2,3}-\d{3,4}-\d{4}\b/,
];

const EXTERNAL_URL_RE = /https?:\/\/[^\s]+/gi;

/** 수면 시각·수면 시간·연속 기록 숫자·건강 지표·PII가 섞여 있는지 판정 */
export function hasForbiddenTrace(raw: string): boolean {
  const s = raw.trim();
  if (!s) return false;
  for (const re of TRACE_PATTERNS) {
    if (re.test(s)) return true;
  }
  const urls = s.match(EXTERNAL_URL_RE);
  if (urls) {
    for (const u of urls) {
      if (!/^https?:\/\/(?:www\.)?mongmang\.ink(?:\/|$)/i.test(u)) return true;
    }
  }
  return false;
}

/**
 * 한지 엽서 문장 정화: 제어문자 제거·길이 상한·R11 흔적 차단.
 * 안전하지 않거나 비어 있으면 중립적인 안전 한지 문구로 대체한다.
 */
export function sanitizePostcardLine(raw: string, locale: Locale, restricted = false): string {
  const fallback = tIn(locale, 'postcard.neutralLine');
  if (restricted) return fallback;
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (!cleaned || hasForbiddenTrace(cleaned)) return fallback;
  return cleaned.length > 120 ? `${cleaned.slice(0, 119).trimEnd()}…` : cleaned;
}

/** 모티프 제목 정화(R11·제한 모드 가드) */
export function sanitizePostcardMotif(raw: string, locale: Locale, restricted = false): string {
  const fallback = tIn(locale, 'postcard.neutralMotif');
  if (restricted) return fallback;
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (!cleaned || hasForbiddenTrace(cleaned)) return fallback;
  return cleaned.length > 48 ? cleaned.slice(0, 48).trimEnd() : cleaned;
}

/** 공유 버튼 노출 여부: 기능 꺼짐 또는 제한 상태에서는 노출하지 않는다 */
export function canExposePostcardShare(opts: { restricted?: boolean; featureEnabled?: boolean }): boolean {
  if (opts.restricted) return false;
  if (opts.featureEnabled === false) return false;
  return true;
}

/** 9:16 한지 엽서 데이터 모델 생성(결정적 · 0원 오프라인 · R11/안전 가드 내장) */
export function buildHanjiPostcard(input: HanjiPostcardBuildInput): HanjiPostcardModel {
  const locale = input.locale ?? getLocale();
  const restricted = input.restricted === true;
  const variation = gentleVariationOf({
    nowMs: input.nowMs,
    tzOffsetMin: input.tzOffsetMin,
    cardsCount: input.cardsCount,
    dayIndex: input.card.night,
  });
  const season = tIn(locale, variation.seasonLabelKey);
  const lunar = tIn(locale, variation.lunarLabelKey);
  const softDateLabel = tIn(locale, 'postcard.softDate', { season, lunar });
  const motifTitle = sanitizePostcardMotif(input.motifTitle, locale, restricted);
  const poeticLine = sanitizePostcardLine(input.poeticLine, locale, restricted);
  const variationNote = restricted ? '' : tIn(locale, variation.postcardNoteKey);
  const sealText = tIn(locale, 'postcard.seal', { domain: POSTCARD_SEAL_DOMAIN });
  return {
    aspect: POSTCARD_ASPECT,
    width: POSTCARD_WIDTH,
    height: POSTCARD_HEIGHT,
    locale,
    motifTitle,
    poeticLine,
    softDateLabel,
    variationNote,
    sealText,
    paperTint: variation.paperTint,
    inkAccent: variation.inkAccent,
    variation,
    restricted,
  };
}

/** 이미지 공유 미지원·실패·웹 환경용 안전한 텍스트 엽서 포맷 */
export function formatHanjiPostcardText(postcard: HanjiPostcardModel): string {
  const lines = [
    `${postcard.motifTitle} · ${postcard.softDateLabel}`,
    postcard.poeticLine,
  ];
  if (postcard.variationNote) lines.push(postcard.variationNote);
  lines.push(`— ${postcard.sealText}`);
  return lines.join('\n\n');
}

/** ASCII 안전한 9:16 엽서 PNG 파일 이름 */
export function postcardFileName(night: number): string {
  const safeNight = Math.max(0, Math.floor(Number.isFinite(night) ? night : 0));
  return `mongmangi-postcard-${safeNight}-9x16.png`;
}
