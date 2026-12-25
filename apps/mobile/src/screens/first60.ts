// 첫 60초 감성 훅(IntroScreen · NameSheet) 순수 타이밍·배치 규칙(RN 의존 0).
// - 빈 한지 0~2초 정적을 지키되 3.8초에 부드럽게 '만져 볼래요?'가 떠오른다.
// - 첫 탭으로 눈이 열린 뒤 따뜻한 첫 인사('먹빛이 눈을 떴어요')가 나타나고,
//   원하면 강제 지연 없이 '바로 만나기'로 즉시 진행할 수 있다.
// - OS Reduce Motion에서는 불필요한 대기 없이 더 간결하게 마무리한다.
import { tIn, type Locale } from '../i18n';

/** 첫 안내('만져 볼래요?')가 스며들기 시작하는 시각(ms) — 0~2초 빈 한지 정적을 지킨 뒤 따뜻하게 초대 */
export const INTRO_ASK_DELAY_MS = 3800;
/** 첫 탭으로 눈이 열린 뒤 따뜻한 첫 인사('먹빛이 눈을 떴어요')가 뜨는 지연(ms) */
export const INTRO_AWOKE_DELAY_MS = 1100;
/** 첫 탭 뒤 자동 전환 지연(일반 / OS 동작 줄이기) */
export const INTRO_DONE_DELAY_MS = 6400;
export const INTRO_DONE_RM_MS = 2800;
/** 이름 인장 찍힘 뒤 닫히기까지(일반 / OS 동작 줄이기) */
export const NAME_CONFIRM_DELAY_MS = 900;
export const NAME_CONFIRM_RM_MS = 300;

/** 320×568 · 200% 큰 글씨(영문 2줄 래핑 포함) · 노치에서도 몽망이 머리와 겹치지 않는 안내 문장 top(px) */
export function introAskTop(input: { insetTop: number; oy: number; wpx: number; fontScale: number }): number {
  const scaled = Math.max(0, Math.min(input.fontScale, 2) - 1);
  return Math.max(input.insetTop + 24, input.oy - input.wpx * 0.95 - scaled * 52);
}

/** 320×568 · 200% 큰 글씨에서도 하단 안전 영역을 지키는 즉시 진행('바로 만나기') 버튼 bottom(px) */
export function introSkipBottom(insetBottom: number): number {
  return Math.max(16, insetBottom + 14);
}

/** 첫 탭 전 '만져 볼래요?' 불투명도(worklet 안전 순수 함수) */
export function introAskOpacity(t: number, t0: number, openAt: number, never: number, rm: boolean): number {
  'worklet';
  if (t0 < 0 || openAt < never) return 0;
  const dt = t - t0 - INTRO_ASK_DELAY_MS;
  if (dt < 0) return 0;
  if (rm) return 1;
  return dt >= 450 ? 1 : dt / 450;
}

/** 첫 탭으로 눈이 열린 뒤 '먹빛이 눈을 떴어요' 불투명도(worklet 안전 순수 함수) */
export function introAwokeOpacity(t: number, openAt: number, never: number, rm: boolean): number {
  'worklet';
  if (openAt >= never) return 0;
  const dt = t - openAt - INTRO_AWOKE_DELAY_MS;
  if (dt < 0) return 0;
  if (rm) return 1;
  return dt >= 450 ? 1 : dt / 450;
}

/** 자동 완료까지 기다리는 시간(OS Reduce Motion이면 짧게) */
export function introDoneDelayMs(rm: boolean): number {
  'worklet';
  return rm ? INTRO_DONE_RM_MS : INTRO_DONE_DELAY_MS;
}

/** 이름 확정 뒤 닫힘 지연(ms): 강제 지연 없이 인장 반응만 간결하게 */
export function nameConfirmDelayMs(rm: boolean): number {
  return rm ? NAME_CONFIRM_RM_MS : NAME_CONFIRM_DELAY_MS;
}

/** 이름을 지은 직후 인장 아래에 뜨는 다정한 첫 반응 한 줄 */
export function nameFirstReaction(name: string, locale: Locale): string {
  return tIn(locale, 'name.firstReaction', { name });
}
