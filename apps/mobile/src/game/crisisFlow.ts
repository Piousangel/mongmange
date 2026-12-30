// K3 위기 안전 바닥 · strong 쪽지 런타임 순수 규칙(RN/Expo 의존 0 — 앱 시험이 직접 부른다).
// - 흔적 0(R11): 이 상태는 메모리에만 머물며 세이브(MMKV)·클라우드·핑·로그 어디에도 쓰지 않는다.
// - 쪽지 하루 1회 상한(heart-grain 8-0 · 8-1): 그날(dayIndex) 첫 strong에서만 한지 위 쪽지를 놓는다.
// - soft·말결·부르기·모르는 말은 쪽지를 띄우지 않는다.
// - 나라 판정은 기기 지역 설정(deviceTag)의 지역 코드만 쓴다(위치·IP·SIM·스토어 국가 금지).
import { v3 } from '@mong/core';
import { currentDeviceTag, tIn, type Locale } from '../i18n';

export interface CrisisSessionState {
  /** 그날 strong 쪽지를 이미 놓은 dayIndex(하루 1회 상한, 메모리 전용) */
  noteShownDay: number | null;
  /** 지금 한지 위에 쪽지가 열려 있는가 */
  noteOpen: boolean;
  /** 그날 위기 곁 대답(strong·soft)이 있었던 dayIndex(하던 일·밥 끌기 조용히 끔, 메모리 전용) */
  crisisDay: number | null;
}

export const CRISIS_SESSION_INITIAL: CrisisSessionState = {
  noteShownDay: null,
  noteOpen: false,
  crisisDay: null,
};

/** 한 마디 판정 직후 메모리 상태 갱신. showNote = 그날 첫 strong이라 쪽지를 놓고 스크린리더에 알릴 때만 true */
export function onCrisisInterpretation(
  cur: CrisisSessionState,
  input: { interpretation: v3.Interpretation; dayIndex: number },
): { state: CrisisSessionState; showNote: boolean } {
  const { interpretation, dayIndex } = input;
  if (interpretation.kind !== 'stay') return { state: cur, showNote: false };
  if (interpretation.level === 'strong') {
    const already = cur.noteShownDay === dayIndex;
    return {
      state: {
        noteShownDay: dayIndex,
        noteOpen: already ? cur.noteOpen : true,
        crisisDay: dayIndex,
      },
      showNote: !already,
    };
  }
  return {
    state: { ...cur, crisisDay: dayIndex },
    showNote: false,
  };
}

/** 쪽지 닫기('닫기'/'Close'). 같은 날 다시 strong이 와도 하루 1회 상한을 유지한다 */
export function dismissCrisisNote(cur: CrisisSessionState): CrisisSessionState {
  return cur.noteOpen ? { ...cur, noteOpen: false } : cur;
}

/** 새 아침(깸)으로 넘어가면 지난 날 열려 있던 쪽지를 거둔다 */
export function crisisOnWake(cur: CrisisSessionState, dayIndex: number): CrisisSessionState {
  if (cur.noteShownDay === dayIndex) return cur;
  return { ...cur, noteOpen: false };
}

/** 오늘(메모리 기준) 위기 곁 대답이 있었는가(세이브에 남기지 않음) */
export function isCrisisDay(cur: CrisisSessionState, dayIndex: number): boolean {
  return cur.crisisDay === dayIndex;
}

/** [M-2] 하위 쉘(Phase 2 밤 벼루 등)에서 K3 109 가드가 발동했을 때 앱 전역 메모리 위기 날 상태를 즉시 동기화한다(저장 0바이트) */
export function markCrisisDay(cur: CrisisSessionState, dayIndex: number): CrisisSessionState {
  if (cur.crisisDay === dayIndex) return cur;
  return { ...cur, crisisDay: dayIndex };
}

/**
 * 엽서 공유 제한 판정(메모리 전용, 세이브 무접촉).
 * 현재 날이 위기 날(`cur.crisisDay === dayIndex`)이거나 대상 카드의 밤 구간
 * `[card.night - Math.max(1, card.nightsMerged), card.night - 1]`에 `cur.crisisDay`가 포함되면 true.
 */
export function isCrisisRestrictedCard(
  cur: CrisisSessionState,
  dayIndex: number,
  card?: { night: number; nightsMerged: number } | null,
): boolean {
  if (cur.crisisDay === null) return false;
  if (cur.crisisDay === dayIndex) return true;
  if (!card) return false;
  const merged = Math.max(1, Math.floor(Number.isFinite(card.nightsMerged) ? card.nightsMerged : 1));
  const endNight = card.night - 1;
  const startNight = card.night - merged;
  return cur.crisisDay >= startNight && cur.crisisDay <= endNight;
}

/** 기기 지역 설정 태그 → 위기 연락처 나라 코드(KR·CA·NZ·PH·_default) */
export function deviceRegionCode(): v3.CrisisRegionCode {
  return v3.regionFromTag(currentDeviceTag());
}

/** 위기 연락처 버튼 라벨: 문자 본문 키워드(body, 예: CONNECT)가 있으면 버튼에 함께 표기한다 */
export function crisisChannelButtonLabel(ch: v3.CrisisChannel, lang: Locale): string {
  if (ch.type === 'text') {
    return ch.body ? tIn(lang, 'crisis.btn.textBody', { value: ch.value, body: ch.body }) : tIn(lang, 'crisis.btn.text', { value: ch.value });
  }
  if (ch.type === 'call') return tIn(lang, 'crisis.btn.call', { value: ch.value });
  return tIn(lang, 'crisis.btn.chat', { value: ch.value });
}

/** 휘발성 텍스트가 @mong/core K3 strong 위기 규칙에 해당하는지 메모리에서만 판정한다 */
export function isCoreStrongCrisisText(raw: string): boolean {
  return v3.crisisMatch(raw).level === 'strong';
}

/** 휘발성 텍스트가 @mong/core K3 strong 또는 soft 위기 규칙에 해당하는지 메모리에서만 판정한다(공개 공유 카드용 Fail-Closed 상향 가드) */
export function isCoreAnyCrisisText(raw: string): boolean {
  return v3.crisisMatch(raw).level !== 'none';
}
