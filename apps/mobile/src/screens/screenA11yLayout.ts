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

/**
 * 수면 중 일회성 안내(home-line) y:
 * 노치 + 200% 큰 글씨에서 night.stillAsleep / night.soothe가 여러 줄로 래핑돼도 겹치지 않도록
 * 측정된 부제 높이(subHeight) 아래에 14pt 여유를 두고, 측정 전에는 fs 비례 안전 간격을 둔다.
 */
export function nightToastTop(o: { height: number; nightLineY: number; subHeight: number; fs: number }): number {
  const scale = Math.min(Math.max(1, Number.isFinite(o.fs) ? o.fs : 1), 2);
  const fallbackGap = Math.round(52 * scale);
  const afterSub = o.nightLineY + (o.subHeight > 0 ? o.subHeight + 14 : fallbackGap);
  return Math.max(o.height * 0.3, afterSub);
}

/** 스크린리더용 코드 낱자 읽기: 글자를 하나씩, 묶음 사이는 쉼표(CloudSheet · NameTag 공용) */
export function spellCode(code: string): string {
  return code
    .split('-')
    .map((g) => g.split('').join(' '))
    .join(', ');
}

/**
 * CloudSheet 갈래·오류 음성 안내 결정(순수 함수):
 * - 시트가 닫혀 있거나(visible=false) 재오픈 직후 reopen()이 새 view로 교체하는 첫 커밋(skipNext=true)이면
 *   발화하지 않고 prev를 null로 초기화한다(홈 위 오발화·stale failed/deleted 오발화 차단).
 * - Android에서 accessibilityLiveRegion="polite"가 있는 갈래(입력 오류·busy)의 최초/변경 문구는
 *   TalkBack liveRegion이 이미 읽으므로 announceForAccessibility 중복 발화를 건너뛴다.
 * - 같은 입력 오류를 재제출한 경우(line === prev && isInputError)는 liveRegion이 다시 읽지 않으므로 양 플랫폼 모두 재안내한다.
 */
export function shouldAnnounceCloudView(o: {
  visible: boolean;
  line: string | null;
  prev: string | null;
  isInputError: boolean;
  hasLiveRegion: boolean;
  os: string;
  skipNext?: boolean;
}): { announce: boolean; nextPrev: string | null } {
  if (o.skipNext || !o.visible || !o.line) return { announce: false, nextPrev: null };
  if (o.line === o.prev) {
    return { announce: o.isInputError, nextPrev: o.line };
  }
  const androidLiveHandles = o.os === 'android' && o.hasLiveRegion;
  return { announce: !androidLiveHandles, nextPrev: o.line };
}

/** BottomSheet 첫 제목 포커스 지연(ms, BottomSheet FOCUS_DELAY_MS와 동기화) */
export const SHEET_FOCUS_DELAY_MS = 350;
/** 이미 연령 미달(under) 상태로 MetricsSheet에 재진입할 때 제목 포커스 뒤로 미루는 지연(ms) */
export const METRICS_UNDER_REENTRY_DELAY_MS = SHEET_FOCUS_DELAY_MS + 150;

/**
 * MetricsSheet iOS VoiceOver 연령 미달 안내 지연(ms):
 * - 이미 열린 시트에서 needAge → under로 전환되면 0ms(즉시 발화)
 * - 이미 under 상태로 시트에 재진입(wasVisible=false → visible=true)하면 BottomSheet 제목 포커스(FOCUS_DELAY_MS) 뒤로 미뤄 경합 해소
 */
export function metricsUnderAnnounceDelayMs(o: {
  visible: boolean;
  wasVisible: boolean;
  kind: string;
  os: string;
}): number | null {
  if (!o.visible || o.kind !== 'under' || o.os !== 'ios') return null;
  return o.wasVisible ? 0 : METRICS_UNDER_REENTRY_DELAY_MS;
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
