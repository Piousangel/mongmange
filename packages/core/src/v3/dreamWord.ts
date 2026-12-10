// V6b 그날 말 → 꿈 모티프 가중의 입력(말결만 — 글자는 어디에도 없다).
// sim은 말을 모른다(말은 v3 블록에 있다). v3가 이벤트마다 이 힌트를 sim에 넘기고, 깸이 그 깸의 말결을 읽어 `pickNightCard`에 싣는다.
// 세이브 칸 0: 말·획·쓴 밤은 이미 저장돼 있고 힌트는 그것에서 다시 센다. 이미 현상한 카드(sim.cards·pendingCard)의 motifId는
// 저장값이라 새 규칙이 건드리지 못한다 — 새 규칙은 이 변경 뒤 새로 깨는 밤부터(C7 고정과 같은 결론, 사물 고정 칸은 그대로).
import type { WakeHint } from '../sim/types';
import { motifFamilyOfSense } from '../sim/dreamMotifs';
import { isGriefSense } from './grief';
import type { V3State } from './state';

/** 가중에 쓸 수 있는 말결인가: 모티프 가족 표에 있고 애도 말결이 아니다(애도·고요·모르는 말은 기존 규칙이 이긴다) */
const usable = (sense: string): boolean => motifFamilyOfSense(sense) !== null && !isGriefSense(sense);

function mix(a: number, b: number): number {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b) ^ 0x6477726d) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * 그 깸(day = sim dayIndex)의 꿈 가중 말결 또는 null.
 * - 그날 쓴 말이 있으면 그 말결(쓸 수 있을 때만).
 * - 말이 없고 28밤을 채운 아이(완성)면 **쓴 말 가운데서** 하나를 날짜로 결정적으로 고른다(새 말은 못 쓰므로 꿈이 쓴 말을 되살린다).
 * - 그 밖(말 없음·애도·고요·모르는 말)은 null.
 */
export function daySenseOf(s: V3State, day: number): string | null {
  const ids = new Set(s.sim.strokes.filter((x) => x.day === day).map((x) => x.id));
  const today = s.v3.words.find((w) => ids.has(w.strokeId));
  if (today) return usable(today.sense) ? today.sense : null;
  if (s.v3.life.final === null) return null;
  const pool = s.v3.words.filter((w) => usable(w.sense));
  if (pool.length === 0) return null;
  return pool[mix(day, s.sim.birth.seed) % pool.length]!.sense;
}

/** sim.reduce·tick에 넘길 힌트(저장하지 않음) */
export function wakeHintOf(s: V3State): WakeHint {
  return { senseOfDay: (day) => daySenseOf(s, day) };
}
