// 감(까치밥, 캐릭터 정본 v2 README 6절): 정수리 가운데에 얹힌 작은 감 한 알. 폭 0.32W · 높이(꼭지 포함) 0.2W, 크기 · 자리 고정.
// 먹지 않음 — 먹는 연출 · 줄어듦 · 개수 변화 0(이 모듈에는 크기를 바꾸는 입력이 없다). 애도 날 = 먹색으로 엷게, 밤 = 낮은 채도.
// 사물 48의 '감' 래스터와 다른 그림(벡터 · 꼭지 네 잎을 정면에서 본 납작한 꼴). 순수 TS.
import type { BodyShape } from '../geometry/types';

export const KAKI = {
  /** 감 폭 · 전체 높이(꼭지 포함, W) */
  width: 0.32,
  height: 0.2,
  /** 열매 몸 높이(W) — 나머지는 꼭지 잎 */
  fruitH: 0.15,
  /** 정수리에 살짝 내려앉는 깊이(W) — 몸에 박히지 않고 얹힌 정도 */
  sink: 0.012,
  /**
   * 애도 날 감 래스터: 먹색 채도 0 + 명도 유지(루미넌스 보존) — 감의 명암 · 꼭지 윤곽이 남는다. gray = gain × 루미넌스 + bias(0..1).
   * 주홍 열매(루미넌스 약 0.5)는 중간 회색, 꼭지 · 잎(약 0.25)은 짙은 먹, 하이라이트는 엷은 회색. 너무 밝지 않게 상한 0.72
   */
  griefRaster: { gain: 0.62, bias: 0.12 },
  tones: {
    day: { fruit: '#D8732F', shade: '#B4541F', leaf: '#6F8A52', leafDark: '#4E6639', alpha: 1 },
    night: { fruit: '#8E6B55', shade: '#6C5244', leaf: '#59644E', leafDark: '#40493A', alpha: 1 },
    /** 애도 날: 먹색으로 엷게(제사 과일 연상 차단 — 주홍 0) */
    grief: { fruit: '#55504B', shade: '#45413D', leaf: '#55504B', leafDark: '#45413D', alpha: 0.5 },
  },
} as const;

export type KakiMode = keyof typeof KAKI.tones;
export type KakiTone = (typeof KAKI.tones)[KakiMode];

export function kakiTone(mode: KakiMode): KakiTone {
  return KAKI.tones[mode];
}

/** 감 자리(W, 핵 중심 원점): 정수리 꼭대기의 가로 자리 x, 감 바닥 y. s = 핵 크기 */
export function kakiAnchor(s: number, shape: BodyShape): { x: number; y: number; w: number; h: number } {
  'worklet';
  const p = shape.core;
  const top = p.c - p.b;
  // 앞 기울기만큼 정수리가 앞으로 가 있다(core coreSdf1의 lean 보정과 같은 식)
  const x = (p.lean * (p.h / 2 - top)) / p.h;
  return { x: x * s, y: (top + KAKI.sink) * s, w: KAKI.width * s, h: KAKI.height * s };
}

/**
 * 감 모양(감 바닥 가운데 원점, W, y 아래, 폭 KAKI.width 기준). fruit = 열매(위아래가 눌린 둥근 네모),
 * leaves = 꼭지 네 잎(정면: 양옆 둘 · 비스듬히 위 둘), stem = 꼭지 줄기. 모두 [x0, y0, x1, y1, …] 닫힌 다각형
 */
export function kakiShape(): { fruit: number[]; leaves: number[][]; stem: number[] } {
  const a = KAKI.width / 2;
  const b = KAKI.fruitH / 2;
  const fruit: number[] = [];
  const n = 48;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const sn = Math.sin(t);
    // 초타원(지수 2.3): 감처럼 어깨가 넓고 위아래가 납작
    const e = 2 / 2.3;
    const x = a * Math.sign(c) * Math.pow(Math.abs(c), e);
    let y = -b + b * Math.sign(sn) * Math.pow(Math.abs(sn), e);
    // 위쪽 가운데가 살짝 꺼짐(꼭지 자리)
    if (sn < 0) y += 0.012 * Math.exp(-((x / (a * 0.35)) ** 2));
    fruit.push(x, y);
  }
  const top = -KAKI.fruitH + 0.008;
  const leaf = (ang: number, len: number, wid: number) => {
    const out: number[] = [];
    const m = 16;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (let i = 0; i < m; i++) {
      const t = (i / m) * Math.PI * 2;
      // 잎: 뿌리 쪽이 좁고 끝이 둥근 물방울
      const lx = (len / 2) * (1 + Math.cos(t));
      const lw = (wid / 2) * Math.sin(t) * (0.55 + 0.45 * (lx / len));
      out.push(lx * ca - lw * sa, top + lx * sa + lw * ca);
    }
    return out;
  };
  const D = Math.PI / 180;
  const leaves = [leaf(180 * D + 8 * D, 0.088, 0.05), leaf(-8 * D, 0.088, 0.05), leaf(-130 * D, 0.062, 0.046), leaf(-50 * D, 0.062, 0.046)];
  // 줄기 끝 = 감 전체 높이(KAKI.height) — kakiAnchor의 h와 같은 값
  const stem = [-0.009, top + 0.004, 0.009, top + 0.004, 0.007, -KAKI.height, -0.007, -KAKI.height];
  return { fruit, leaves, stem };
}
