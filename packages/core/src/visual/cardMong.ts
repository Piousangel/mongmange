// 카드 속 몽망이 크기·자리·먹(12-02 팀 결정 두 건: 피드 목표 '수정된 (다)', 애도 날 꿈 카드 15%·비킴·한 단계 엷은 먹).
// 순수 TS. 크기 = 카드 대비 몽망이 비율(d-volume 합성과 같은 기준), x = 화면 가로 비율(0 왼쪽 … 1 오른쪽, 몸 중심).
// 아침 꿈 카드(v3, 플래그 conceptV3) 연결: `cardMongScene`이 크기·자리를 기존 꿈 카드 장면(buildDreamScene `mong`)으로 넘기고,
// v3 바탕(들·물가·언덕 길·애도)은 `bg`(visual/dreamBg)로 싣는다. 애도 날 볕은 바탕 빛 마스크 자리에만 칠한다(12-02 3차 — 앱 볕 점 끔).
// 공유 카드(F1)는 바탕·애도 차림을 받지 않는다(G4).
import { combStrands, COMB_REST } from '../geometry/comb';
import { coreOutline } from '../geometry/core';
import type { BodyShape } from '../geometry/types';
import { coreScale } from './bodySpec';
import { CHAR2_RASTER } from './charV2';
import { dreamCardLayout, type DreamAspect } from './dreamCard';
import type { CardBgSpec, GriefWashId } from './dreamBg';
export type { GriefWashId } from './dreamBg';

export const CARD_MONG = {
  /** 공유 카드 14~18% */
  share: { min: 0.14, max: 0.18, size: 0.16 },
  /** 꿈 카드 18~20% */
  dream: { min: 0.18, max: 0.2, size: 0.19 },
  /**
   * 애도 날(사람·관계를 쓴 날) 꿈 카드만의 예외: 앱은 값 하나 15%(허용 15~16, 15 미만 금지), 가로 22~28% 자리(24),
   * 몸·빗 한 단계 엷은 먹(더 엷게 가지 않음), 무광. 12-27 사람 시험 '쓸쓸함' > 1/8이면 16으로 올리고 다시 연다
   */
  // 12-02 3차: 15% → 16%(스티커처럼 혼자 작음 2/6 — 결정 범위 15~16 안)
  grief: { size: 0.16, x: 0.24, xMin: 0.22, xMax: 0.28, ink: '#35312D' },
} as const;

export type CardMongKind = 'share' | 'dream';

export interface CardMongSpec {
  size: number;
  /** 몸 중심 가로 자리(null = 장면 규칙이 정함 — 평소 카드) */
  x: number | null;
  /** 몸이 향하는 쪽(1 = 오른쪽, -1 = 왼쪽, 0 = 정면) */
  facing: -1 | 0 | 1;
  /** 몸·빗 먹 색 덮어쓰기(null = 그 몸의 먹 그대로) */
  ink: string | null;
  /** 확산광 배율(1 = V12a 그대로, 0 = 무광) */
  diffuse: number;
  /** 애도 날 꿈 카드(사물 0·바탕 = 애도). 공유 카드는 늘 false(G4) */
  grief: boolean;
  /** 애도 날 담채 변주(GRIEF_WASH 번호). 평소·공유 카드 = null */
  wash: GriefWashId | null;
  /** v3 바탕 차림(null = 옛 마블링 카드 — 공유 카드는 늘 null, G4) */
  bg: CardBgSpec | null;
  /** 오늘의 사물 id(core v3 objects 이음 표). 애도 날·공유 카드는 늘 null — 사물 0(G1·G4) */
  object: string | null;
}

/**
 * 카드 종류 + 그날 애도 여부 → 몽망이 값.
 * G4: 공유 카드는 애도 여부를 받지 않는다(애도 분기가 남에게 가는 그림으로 새지 않게) — 같은 값을 돌려준다.
 * 판정이 카드 생성 뒤 바뀌어도 다시 그리지 않는다(다음 날부터) — 호출하는 쪽이 카드 만들 때 한 번만 부른다
 */
export function cardMongSpec(kind: CardMongKind, day: { grief: boolean; wash?: GriefWashId | null; bg?: CardBgSpec | null; object?: string | null }): CardMongSpec {
  // 같은 입력 = 같은 객체(화면이 카드 그림을 다시 만들지 않게 — 메모 의존값으로 쓴다)
  if (kind === 'share') return SPEC_SHARE;
  const grief = day.grief;
  const wash = grief ? (day.wash ?? 0) : null;
  const bg = day.bg ?? null;
  const object = grief ? null : (day.object ?? null);
  const k = `${wash ?? '-'}|${bg ? JSON.stringify(bg) : '-'}|${object ?? '-'}`;
  const hit = SPECS.get(k);
  if (hit) return hit;
  const spec: CardMongSpec = grief
    ? // 왼쪽 자리로 비키고 안쪽(오른쪽)을 향한다
      Object.freeze({ size: CARD_MONG.grief.size, x: CARD_MONG.grief.x, facing: 1, ink: CARD_MONG.grief.ink, diffuse: 0, grief: true, wash, bg, object: null })
    : Object.freeze({ size: CARD_MONG.dream.size, x: null, facing: 0, ink: null, diffuse: 1, grief: false, wash: null, bg, object });
  // 상한(QA-1 리뷰 L3): 꿈 바탕 몸 자리가 카드 시드의 연속 값이라 카드마다 새 키다. 넘치면 비운다 — 같은 객체 보장은
  // 화면 메모 최적화일 뿐이라 비운 직후 한 번 다시 그려지는 것 말고 영향 없음
  if (SPECS.size >= SPECS_MAX) SPECS.clear();
  SPECS.set(k, spec);
  return spec;
}
const SPEC_SHARE: CardMongSpec = Object.freeze({ size: CARD_MONG.share.size, x: null, facing: 0, ink: null, diffuse: 1, grief: false, wash: null, bg: null, object: null });
const SPECS = new Map<string, CardMongSpec>();
const SPECS_MAX = 512;

/** 애도 판정이 애매하면 애도 쪽으로 기울인다(12-02 결정) */
export function griefLean(judged: 'yes' | 'no' | 'unsure'): boolean {
  return judged !== 'no';
}

/**
 * 몽망이 위아래 끝(W 단위, 핵 중심 원점·y 아래): 빗 끝(가닥 스파인 − 반폭) ~ 바닥. 크기 비율 = (bottom − top) × W / 카드 높이
 * (d-volume '카드 높이 대비 빗 끝~바닥'). s = 핵 크기, n = 획 수(빗 성장)
 */
export function mongExtentW(s: number, n: number, shape?: BodyShape): { top: number; bottom: number } {
  const o = coreOutline(s, 160, shape?.core);
  let top = Infinity;
  let bottom = -Infinity;
  for (let i = 1; i < o.length; i += 2) {
    top = Math.min(top, o[i]!);
    bottom = Math.max(bottom, o[i]!);
  }
  for (const st of combStrands(n, s, COMB_REST, shape))
    for (let i = 0; i < st.pts.length; i++) top = Math.min(top, st.pts[i]!.y - st.widths[i]! / 2);
  // 캐릭터 정본 v2(k0-tail): 맨 위는 귀 끝 — 정수리 위로 솟은 높이(래스터 몸 세로 늘임을 따름)
  if (shape?.char2) {
    const h = shape.core.h;
    top = Math.min(top, (-h / 2 - CHAR2_RASTER.ears.riseW * h * CHAR2_RASTER.aspect) * s);
  }
  return { top, bottom };
}

/** 꿈 카드 장면에 넘기는 몽망이 값(buildDreamScene `mong`). w = 몸 폭 W(카드 폭 단위), x = 몸 중심 가로 자리(null = 장면 규칙), plain = 사물 0 */
export interface CardMongScene {
  w: number;
  x: number | null;
  plain: boolean;
}

/**
 * spec → 장면 값. 핵 크기 coreScale(n)까지 든 몸 높이(빗 끝~바닥) × W가 보이는 한지 높이 × size가 되게 W를 정한다.
 * 애도 날은 형상 없는 카드(plain)로 그린다(G1 — 사람·관계 말은 사물로 옮기지 않는다). v3 바탕 카드도 plain이다 — 옛 꿈 모티프(그릇·창가 손·곁 방울)를 그리지 않고 오늘 사물 하나만 둔다(QA-1 M-3). v3 바탕이면 몸 가로 자리 = 바탕 차림의 자리
 */
export function cardMongScene(spec: CardMongSpec, aspect: DreamAspect, n: number, shape?: BodyShape): CardMongScene {
  const e = mongExtentW(coreScale(n), n, shape);
  // 기준 = 보이는 한지 높이(sheet.h, 캔버스의 남색 테 제외) — PM 결정(QA-1 리뷰 M2·M4, 블라인드는 보이는 카드로 판정)
  return { w: (spec.size * dreamCardLayout(aspect).sheet.h) / (e.bottom - e.top), x: spec.bg ? spec.bg.body.x : spec.x, plain: spec.grief || spec.bg !== null };
}
