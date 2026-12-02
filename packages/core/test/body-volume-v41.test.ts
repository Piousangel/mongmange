// 12-02 피드 결정 + d-volume v4.1: V12a 몸 빛 규칙 안의 몽망이 양감 파라미터(렌더 세부는 남은 일).
import { describe, expect, it } from 'vitest';
import { BODY_LIGHT, BODY_VOLUME, NIGHT_BODY_V3, PALETTE, VOLUME_UNIT_W, hexRgb, volumeLift, volumeOutline } from '../src/index';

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

// ── 렌더 연결(앱 Mongmangi volume): 갈필 근사 = 윤곽 두께 변화(안쪽, 실루엣 그대로) + 붓 뗀 끊김 + 엷은 바깥 번짐, 확정 밤 몸 ──

describe('갈필 윤곽 근사(앱 렌더 값)', () => {
  const P = 2.6; // 핵 둘레(W) 대략
  it('두께는 0.5~2.2 단위(W/100) 사이 세 단계, 굵은 구간은 고르지 않은 간격(솔기 금지)', () => {
    const o = volumeOutline(7, P);
    expect(VOLUME_UNIT_W).toBe(0.01);
    expect(o.widths[0]).toBeCloseTo(0.5 * VOLUME_UNIT_W, 10);
    expect(o.widths[2]).toBeCloseTo(2.2 * VOLUME_UNIT_W, 10);
    expect(o.widths[1]).toBeGreaterThan(o.widths[0]);
    expect(o.widths[1]).toBeLessThan(o.widths[2]);
    for (const d of [o.mid, o.thick]) {
      expect(d.length % 2).toBe(0);
      expect(d.reduce((a, b) => a + b, 0)).toBeCloseTo(P, 6);
      expect(new Set(d.map((x) => x.toFixed(4))).size).toBeGreaterThan(d.length / 2); // 같은 간격 반복 아님
    }
  });
  it('붓 뗀 끊김 = 둘레의 약 3.5%(2~3곳)', () => {
    const o = volumeOutline(7, P);
    const gaps = o.thin.filter((_, i) => i % 2 === 1);
    expect(gaps.length).toBeGreaterThanOrEqual(2);
    expect(gaps.length).toBeLessThanOrEqual(3);
    expect(gaps.reduce((a, b) => a + b, 0) / P).toBeCloseTo(0.035, 6);
    expect(o.thin.reduce((a, b) => a + b, 0)).toBeCloseTo(P, 6);
  });
  it('바깥 번짐: 0.2~0.7 단위 안 시그마, α 0.04~0.11 안', () => {
    const o = volumeOutline(7, P);
    expect(o.bleedSigma).toBeGreaterThanOrEqual(0.2 * VOLUME_UNIT_W);
    expect(o.bleedSigma).toBeLessThanOrEqual(0.7 * VOLUME_UNIT_W);
    expect(o.bleedAlpha).toBeGreaterThanOrEqual(0.04);
    expect(o.bleedAlpha).toBeLessThanOrEqual(0.11);
  });
  it('시드 고정 = 같은 무늬(깜빡임 0), 몸마다 시드가 다르면 다른 무늬', () => {
    expect(volumeOutline(7, P)).toEqual(volumeOutline(7, P));
    expect(volumeOutline(8, P).thick).not.toEqual(volumeOutline(7, P).thick);
  });
});

describe('12-03 확정 밤 몸 토큰(v3 밤 — 옛 PALETTE.night 회색 몸은 v2 화면 그대로)', () => {
  it('몸 #211F1D, 테 #E6D3AE α .75 · 1.6단위, 눈 #C9B999, 몸 뒤 남색 밝힘 #2C3859 α .6 → 0, 흰 빛 0', () => {
    expect(NIGHT_BODY_V3.body).toBe('#211F1D');
    expect(NIGHT_BODY_V3.rim).toBe('#E6D3AE');
    expect(NIGHT_BODY_V3.rimAlpha).toBe(0.75);
    expect(NIGHT_BODY_V3.rimW).toBeCloseTo(1.6 * VOLUME_UNIT_W, 10);
    expect(NIGHT_BODY_V3.eye).toBe('#C9B999');
    expect(NIGHT_BODY_V3.glow).toBe('#2C3859');
    expect(NIGHT_BODY_V3.glowAlpha).toBe(0.6);
    // 흰 빛 0: 밤 몸 둘레 색 어느 것도 흰색(모든 채널 ≥ 240)이 아니다
    for (const c of [NIGHT_BODY_V3.rim, NIGHT_BODY_V3.eye, NIGHT_BODY_V3.glow]) expect(Math.min(...hexRgb(c))).toBeLessThan(240);
    expect(PALETTE.night.body).toBe('#7E7973'); // v2 그대로(운영 꺼짐 유지)
  });
});
