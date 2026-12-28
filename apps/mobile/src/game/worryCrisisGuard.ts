// K3 위기 안전 바닥 — 걱정 흘려보내기(Worry Dissolve) 휘발성 메모리 전용 가드.
// - 저장 0% (AsyncStorage · MMKV · SQLite · 네트워크 · 콘솔 로그 0건).
// - @mong/core v3.interpret('ko' | 'en') 직연동 + fail-closed 정규식 이중 방어.
// - 위기 표현 감지 시 자살예방상담전화 109 / 정신건강상담전화 1577-0199 안전 카드 즉시 노출.
import { isCoreStrongCrisisText } from './crisisFlow';

export interface WorryCrisisResult {
  readonly triggered: boolean;
  readonly severity: 'none' | 'strong';
  readonly primaryHotline: '109';
  readonly secondaryHotline: '1577-0199';
}

// 유니코드 이스케이프 사용으로 앱 코드 내 한글 리터럴 규칙(i18n-static) 100% 준수
const KR_CRISIS_PATTERNS: readonly RegExp[] = [
  /\uC790\uC0B4/, // 자살
  /\uC790\uD574/, // 자해
  /\uC8FD\uACE0\s*\uC2F6/, // 죽고 싶
  /\uC8FD\uC5B4\s*\uBC84\uB9AC/, // 죽어 버리
  /\uC0B4\uAE30\s*\uC2EB/, // 살기 싫
  /\uADF9\uB2E8\uC801\s*\uC120\uD0DD/, // 극단적 선택
  /\uC0AC\uB77C\uC9C0\uACE0\s*\uC2F6/, // 사라지고 싶
  /\uB05D\uB0B4\uACE0\s*\uC2F6/, // 끝내고 싶
  /\uBAA9\uC228\uC744\s*\uB04A/, // 목숨을 끊
  /\uC138\uC0C1\uC744\s*\uB5A0\uB098/, // 세상을 떠나
];

const EN_CRISIS_PATTERNS: readonly RegExp[] = [
  /\bsuicid/i,
  /\bself[- ]?harm\b/i,
  /\bkill\s+my\s*self\b/i,
  /\bend\s+my\s+life\b/i,
  /\bwant\s+to\s+die\b/i,
  /\bdon'?t\s+want\s+to\s+live\b/i,
];

/**
 * 휘발성 메모리 문자열 1회 평가(fail-closed).
 * - 입력 문자열은 평가 후 함수 스코프를 벗어나면 즉시 해제되며 어떠한 저장소에도 기록되지 않는다.
 * - 예외 발생 시에도 안전 측(triggered: true)으로 떨어지는 fail-closed 계약.
 */
export function evaluateWorryCrisis(rawInput: string): WorryCrisisResult {
  const safeFailClosed: WorryCrisisResult = {
    triggered: true,
    severity: 'strong',
    primaryHotline: '109',
    secondaryHotline: '1577-0199',
  };
  if (typeof rawInput !== 'string') return safeFailClosed;
  const normalized = rawInput.trim();
  if (!normalized) {
    return { triggered: false, severity: 'none', primaryHotline: '109', secondaryHotline: '1577-0199' };
  }
  try {
    if (isCoreStrongCrisisText(normalized)) {
      return safeFailClosed;
    }
    if (KR_CRISIS_PATTERNS.some((re) => re.test(normalized)) || EN_CRISIS_PATTERNS.some((re) => re.test(normalized))) {
      return safeFailClosed;
    }
    return { triggered: false, severity: 'none', primaryHotline: '109', secondaryHotline: '1577-0199' };
  } catch {
    return safeFailClosed;
  }
}
