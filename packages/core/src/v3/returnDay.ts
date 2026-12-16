// I-265 돌아온 날은 가벼운 하루: 72h 이상 비운 뒤 첫 열림에는 밀린 것도 권함도 0.
// 이 파일은 '돌아온 날인가'만 판정한다(읽기 전용). 정·꿈·먹 양·밥 간격을 건드리지 않고, 비운 시간 숫자를 밖으로 내지 않는다.
// 앱은 이 불값 하나로 그날의 아침 권함·이름 묻기·'합친 밤' 줄을 거둔다. 반김(큰 반김)·머뭇거림은 D-20 그대로.
import { GREET } from './jeong';
import type { V3Effect } from './state';

/** 쉰 간격 기준은 반김 4단계의 'long'(72h)과 같은 값을 쓴다 — 새 상수를 만들지 않는다 */
export function isLightReturn(awayMs: number): boolean {
  return awayMs >= GREET.longMs;
}

/** 이번 열림의 효과에 72h 이상 반김(greeted long)이 있는가 */
export function lightReturnOf(effects: readonly V3Effect[]): boolean {
  return effects.some((e) => e.type === 'greeted' && e.tier === 'long');
}

/**
 * 돌아온 날 상태기계(앱의 ref 하나). 반김이 오면 그 반김이 정한다(long이면 켬, 아니면 끔) · 앱이 뒤로 가면 끈다 ·
 * 그 밖에는 유지(그 열림 동안). 그래서 그다음 열림부터는 평소 규칙이다
 */
export function returnDayStep(prev: boolean, effects: readonly V3Effect[], ev: { type: string } | null): boolean {
  if (ev?.type === 'appBackground') return false;
  if (effects.some((e) => e.type === 'greeted')) return lightReturnOf(effects);
  return prev;
}
