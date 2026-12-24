// 낮 교감(먹 고르기 · 밤 문구) · 설정/맡겨 두기(200% 글자 · 320×568 · iOS VoiceOver) 순수 규칙(RN 비의존 — Vitest 직접 검증).
import type { View as CloudView } from '../cloud/model';

/** 먹 자루 한 칸 터치 폭(pt, D-08 44pt 이상) */
export const INK_STICK_HIT_W = 44;
/** 먹 자루 줄 화면 좌우 안전 여백(pt) */
export const INK_STICKS_MARGIN = 8;

/**
 * 벼루 위 먹 네 자루의 가로 시작 x(px).
 * v3(벼루 = 왼쪽 20%)에서 320px/390px 화면일 때 첫 자루가 왼쪽 밖(-24px/-10px)으로 잘리지 않도록 안전 여백 안에 맞춘다.
 */
export function inkSticksLeft(cx: number, width: number, count = 4): number {
  const rowW = INK_STICK_HIT_W * count;
  const maxLeft = Math.max(INK_STICKS_MARGIN, width - rowW - INK_STICKS_MARGIN);
  return Math.max(INK_STICKS_MARGIN, Math.min(maxLeft, cx - rowW / 2));
}

/** 밤 화면 안심·깸 시각 문구 y: 노치(insetTop) + 큰 글씨(200%) 밤 제목 아래로 내려 겹침을 막는다 */
export function nightLineTop(o: { height: number; insetTop: number; titleBottom: number }): number {
  const fallback = Math.max(o.height * 0.21, o.insetTop + o.height * 0.1 + 56);
  return o.titleBottom > 0 ? Math.max(fallback, o.titleBottom + 14) : fallback;
}

/** 맡겨 두기 나란히 비교 카드(Choose · RevertConfirm): 320px 또는 큰 글씨(200%)에서 2열이 넘치면 세로로 쌓는다 */
export function cloudSidesStacked(width: number, fs: number): boolean {
  return Math.min(width, 560) - 40 < 2 * 150 * Math.min(fs, 2) + 12;
}

/**
 * 네이티브 TextInput은 OS fontScale을 maxFontSizeMultiplier까지 자동 적용한다(웹은 미적용).
 * 네이티브에서 fs를 한 번 더 곱하면 200% 때 60~68pt로 이중 확대되므로 웹에서만 fs를 곱한다.
 */
export function textInputFontSize(o: { base: number; fs: number; maxScale: number; isWeb: boolean }): number {
  return o.base * Math.min(o.isWeb ? o.fs : 1, o.maxScale);
}

/**
 * 되찾기 글귀 19자(XXXX-XXXX-XXXX-XXXX) 입력칸 글자 크기:
 * 좁은 폭(320px)·큰 글씨(200%)에서도 실제 렌더 크기가 칸 폭을 넘지 않도록 네이티브는 OS 배율(min(fs, maxScale))을 미리 나눠 준다.
 */
export function recoverInputFontSize(o: { width: number; fs: number; isWeb: boolean; maxScale?: number }): number {
  const maxScale = o.maxScale ?? 1.5;
  const scale = Math.min(Math.max(1, o.fs), maxScale);
  const cap = (Math.min(o.width, 560) - 40 - 60) / (19 * 0.72);
  return o.isWeb ? Math.min(18 * scale, cap) : Math.min(18, cap / scale);
}

/** 맡겨 두기 입력 검증 실패(재시도 시 같은 오류라도 VoiceOver가 매번 다시 읽어야 하는 갈래) */
export function isCloudInputErrorView(view: CloudView): boolean {
  if (view.v === 'deleteConfirm') return view.mismatch;
  if (view.v === 'code') return view.mismatch;
  if (view.v === 'recoverInput') return view.error !== null;
  return false;
}

/** 되찾기 입력 오류별 문구 키(네 가지 전부 VoiceOver가 읽도록 빠짐없이 매핑) */
export function recoverErrorKey(
  error: Extract<CloudView, { v: 'recoverInput' }>['error'],
): 'cloud.recover.format' | 'cloud.recover.sealFormat' | 'cloud.recover.ownSeal' | 'cloud.recover.notFound' | null {
  switch (error) {
    case 'format':
      return 'cloud.recover.format';
    case 'seal':
      return 'cloud.recover.sealFormat';
    case 'ownSeal':
      return 'cloud.recover.ownSeal';
    case 'notFound':
      return 'cloud.recover.notFound';
    default:
      return null;
  }
}
