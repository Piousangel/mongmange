// 이레 영상 카드 줄 칸 계산(순수). 공유본에서 뺀 날(omit)의 칸은 윤곽도 그리지 않고, 남은 칸을 날짜 순서대로 당겨 줄 가운데를 지킨다.
// 빈 칸·숫자·문구가 남지 않게 하는 것이 목적이다(P1) — 줄이 원래 몇 칸이었는지 보는 사람이 알 수 없다.
export interface CellRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** slot = 원래 슬롯 번호(그리기 타이밍·카드 그림은 이 번호를 따른다), rect = 놓일 자리 */
export function ireCardCells(cells: readonly CellRect[], omit: readonly boolean[] | undefined): { slot: number; rect: CellRect }[] {
  const kept = cells.map((rect, slot) => ({ slot, rect })).filter((c) => !omit?.[c.slot]);
  if (kept.length === cells.length || kept.length === 0 || cells.length < 2) return kept;
  const pitch = cells[1]!.x - cells[0]!.x;
  const shift = ((cells.length - kept.length) / 2) * pitch;
  return kept.map((c, j) => ({ slot: c.slot, rect: { ...cells[j]!, x: cells[j]!.x + shift } }));
}
