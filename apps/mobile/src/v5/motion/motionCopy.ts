// v5.0 Deepcraft Axis 1 — Warm Everyday Korean Motion & Tactile Micro-Copy
// Separated cleanly from src/i18n/v5Copy.ts to guarantee 0-conflict parallel ownership with Axis 2.

export const LIVING_MOTION_COPY = {
  petWhispers: [
    '몽실몽실, 손길이 따뜻해요.',
    '기분 좋아서 골골거려요.',
    '볼이 말랑하게 들려요.',
  ] as const,
  brushWhispers: [
    '나무 빗이 살살 지나가요.',
    '털결이 보송하게 정리돼요.',
    '빗질에 눈이 사르르 감겨요.',
  ] as const,
  napWhisper: '포근하게 새근새근 낮잠 중이에요.',
  wakeWhisper: '귀가 쫑긋, 반갑게 일어났어요.',
  windChimeWhisper: '처마 황동 풍경이 맑게 울려요.',
  pondRippleWhisper: '연못 수면에 잔잔한 물결이 퍼져요.',
  kitchenMunchWhisper: '따뜻한 꿀시루떡을 오물오물 맛봐요.',
  windChimeA11y: '처마 황동 풍경 울리기',
  pondRippleA11y: '연못 수면 톡 건드려 물결 만들기',
  lanternGlowA11y: '은은한 한지 등불',
  napBreathMark: 'z',
} as const;

export function pickRotatingMotionWhisper(list: readonly string[], seq: number): string {
  if (list.length === 0) return '';
  const idx = ((Math.floor(seq) % list.length) + list.length) % list.length;
  return list[idx] ?? list[0]!;
}
