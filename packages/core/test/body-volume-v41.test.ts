// 12-02 피드 결정 + d-volume v4.1: V12a 몸 빛 규칙 안의 몽망이 양감 파라미터(렌더 세부는 남은 일).
import { describe, expect, it } from 'vitest';
import { BODY_LIGHT, BODY_VOLUME, volumeLift } from '../src/index';

describe('양감 v4.1 토큰', () => {
  it('정반사 0·몸 안 명도 차 ≤ 8%·접지 그림자 α 0.18', () => {
    expect(BODY_VOLUME.specular).toBe(0);
    expect(BODY_VOLUME.maxDeltaL).toBe(0.08);
    expect(BODY_VOLUME.groundShadowAlpha).toBe(0.18);
  });
  it('빛 쪽 밝힘은 V12a lift의 0.35배(낮·밤, 어둡힘 sink는 그대로) — 위쪽 하이라이트만 줄인다', () => {
    expect(BODY_VOLUME.liftScale).toBe(0.35);
    for (const k of ['day', 'night'] as const) {
      expect(volumeLift(k)).toBeCloseTo(BODY_LIGHT.lift[k] * 0.35, 10);
      expect(volumeLift(k)).toBeLessThan(BODY_LIGHT.lift[k]);
    }
  });
  it('갈필 윤곽: 두께 0.5~2.2 단위, 끊김 약 3.5%, 마른 틈 0.7 단위', () => {
    expect(BODY_VOLUME.outline).toEqual({ widthMin: 0.5, widthMax: 2.2, breakFrac: 0.035, dryGap: 0.7 });
  });
  it('짧은 먹 물듦: 경로 밖 0.2~0.7 단위, α 0.04~0.11, 등방(섬유 0)', () => {
    expect(BODY_VOLUME.bleed).toEqual({ min: 0.2, max: 0.7, alphaMin: 0.04, alphaMax: 0.11, fibers: 0 });
  });
  it('머리 빗 붓선: 두께 출렁 ±10%, 끝 30% 마른 결 2줄 α 0.55, 끝 갈래 0', () => {
    expect(BODY_VOLUME.comb).toEqual({ wobble: 0.1, dryTail: 0.3, grainLines: 2, grainAlpha: 0.55, splitTips: 0 });
  });
  it('애도 날 무광 = 확산광 0, 무늬 시드는 몸마다 고정', () => {
    expect(BODY_VOLUME.griefDiffuse).toBe(0);
    expect(BODY_VOLUME.seedPerBody).toBe(true);
  });
});
