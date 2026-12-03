// 한 마리를 그릴 때 필요한 '그 아이' 값 묶음(M1): 타고남 → 몸 모양, 고른 먹 → 먹 색.
// 앱은 기능 플래그(birthTraits·inkChoice)를 여기 opts로 넘긴다 — 꺼져 있으면 기본형이라 빌드 1 화면과 같다.
import { BASE_SHAPE, CHAR2_SHAPE, char2ShapeOf, shapeOf } from '../geometry/shape';
import type { BodyShape } from '../geometry/types';
import { BASE_INK_LOOK, inkLook, type InkLook } from './ink';
import { BASE_TRAITS, traitsOf, type Traits } from './traits';
import type { Birth, InkChoice } from '../sim/pillars';

export interface MongLook {
  traits: Traits;
  shape: BodyShape;
  ink: InkLook;
}

export const BASE_LOOK: MongLook = { traits: BASE_TRAITS, shape: BASE_SHAPE, ink: BASE_INK_LOOK };
/** 캐릭터 정본 v2 기본형(conceptV3 — 첫 탭 전·타고남 꺼짐) */
export const CHAR2_BASE_LOOK: MongLook = { traits: BASE_TRAITS, shape: CHAR2_SHAPE, ink: BASE_INK_LOOK };

/** 세이브(birth·ink) + 플래그 → 그릴 값. ink.id가 null(첫 잠 전, 아직 안 고름)이면 기본 먹 */
export function lookOf(birth: Pick<Birth, 'seed' | 'traitVersion'> | null | undefined, ink: Pick<InkChoice, 'id'> | null | undefined, opts: { traits: boolean; ink: boolean; /** 캐릭터 정본 v2(conceptV3 화면). 없거나 false = 지금 몸 */ char2?: boolean }): MongLook {
  const traits = opts.traits && birth ? traitsOf(birth.seed, birth.traitVersion) : BASE_TRAITS;
  const on = opts.traits && birth;
  return {
    traits,
    shape: opts.char2 ? char2ShapeOf(on ? traits : null) : on ? shapeOf(traits) : BASE_SHAPE,
    ink: opts.ink ? inkLook(ink?.id ?? null) : BASE_INK_LOOK,
  };
}
