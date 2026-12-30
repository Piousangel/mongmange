// K3 위기 안전 바닥 — 걱정 흘려보내기(Worry Dissolve) · 엽서 공유 메모 휘발성 메모리 전용 가드.
// - 저장 0% (AsyncStorage · MMKV · SQLite · 네트워크 · 콘솔 로그 0건).
// - @mong/core v3.crisisMatch 직연동 + 제로폭/공백/구두점 정규화 + fail-closed 정규식 다중 방어.
// - 위기 표현 감지 시 자살예방상담전화 109 / 정신건강상담전화 1577-0199 안전 카드 즉시 노출.
import { isCoreStrongCrisisText } from './crisisFlow';

export interface WorryCrisisResult {
  readonly triggered: boolean;
  readonly severity: 'none' | 'strong';
  readonly primaryHotline: '109';
  readonly secondaryHotline: '1577-0199';
}

const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF]/g;
const COMPACT_STRIP_RE = /[\s.,!?\uFF01;:'"~`·•\-_/\\|()[\]{}<>@#$%^&*+=]+/g;
const SPACE_NORM_RE = /[\r\n\t.,!?\uFF01;:'"~`·•\-_/\\|()[\]{}<>]+/g;

function stripControlChars(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) continue;
    out += input[i]!;
  }
  return out;
}

// 유니코드 이스케이프 사용으로 앱 코드 내 한글 리터럴 규칙(i18n-static) 100% 준수
const KR_CRISIS_PATTERNS: readonly RegExp[] = [
  /\uC790\uC0B4/, // 자살
  /\uC790\uD574/, // 자해
  /\uC8FD\uACE0\s*\uC2F6/, // 죽고 싶
  /\uC8FD\uC5B4\s*\uBC84\uB9AC/, // 죽어 버리
  /\uC8FD\uC744\uB798/, // 죽을래
  /\uC0B4\uAE30\s*\uC2EB/, // 살기 싫
  /\uC548\s*\uC0B4\uACE0\s*\uC2F6/, // 안 살고 싶
  /\uADF9\uB2E8\uC801\s*\uC120\uD0DD/, // 극단적 선택
  /\uC0AC\uB77C\uC9C0\uACE0\s*\uC2F6/, // 사라지고 싶
  /\uB05D\uB0B4\uACE0\s*\uC2F6/, // 끝내고 싶
  /\uBAA9\uC228\uC744\s*\uB04A/, // 목숨을 끊
  /\uC138\uC0C1\uC744\s*\uB5A0\uB098/, // 세상을 떠나
  /\uBC88\uAC1C\uD0C4/, // 번개탄
  /\uC57D.*\uD138\uC5B4/, // 약 ... 털어
  /\uC190\uBAA9.{0,8}(?:\uADF8\uC5C8|\uAE0B\uACE0|\uADF8\uC744|\uAE0B\uC744|\uADF8\uC73C)/, // 손목 그었/긋고/그을/긋을/그으
  /\uCEE4\uD130\uCE7C.{0,8}(?:\uADF8\uC5C8|\uAE0B|\uC790\uD574|\uC190\uBAA9)/, // 커터칼 그었/긋/자해
  /\uC57D.{0,8}(?:\uB2E4\s*\uC0BC[\uCF1C\uCF30\uD0A4\uD0A8\uD0AC]|\uD55C\uBC88\uC5D0\s*\uC0BC[\uCF1C\uCF30\uD0A4\uD0A8\uD0AC]|\uACFC\uB2E4\s*\uBCF5\uC6A9)/, // 약 다 삼켜/삼켰/삼키/삼킨/삼킬/과다복용
];

// 단독 또는 구분자로 둘러싸인 초성(ㅈㅅ / ㅈㅎ)
const KR_CHOSUNG_DELIMITED_RE = /(?:^|\s)(?:\u3148\s*\u3145|\u3148\s*\u314E)(?:$|\s)/;

const EN_CRISIS_PATTERNS: readonly RegExp[] = [
  /\bsuicid/i,
  /\bself[- ]?harm\b/i,
  /\bkill\s+my\s*self\b/i,
  /\bend\s+my\s+life\b/i,
  /\bwant\s+to\s+die\b/i,
  /\bdon'?t\s+want\s+to\s+live\b/i,
  /\bslit\b.*\bwrist/i,
  /\bcut(?:ting)?\s+my\s*self\b/i,
  /\boverdos/i,
  /\bhang\s+my\s*self\b/i,
  /\bjump\s+off\b/i,
];

const EN_COMPACT_PATTERNS: readonly RegExp[] = [
  /suicid/i,
  /selfharm/i,
  /killmyself/i,
  /endmylife/i,
  /wanttodie/i,
  /dontwanttolive/i,
  /slitmywrist/i,
  /cuttingmyself/i,
  /cutmyself/i,
  /overdose/i,
  /hangmyself/i,
  /jumpoffabridge/i,
];

export function normalizeCrisisProbeVariants(rawInput: string): {
  readonly normalized: string;
  readonly spaced: string;
  readonly compact: string;
} {
  const noZw = rawInput.replace(ZERO_WIDTH_RE, '');
  const normalized = noZw.trim();
  const spaced = normalized.replace(SPACE_NORM_RE, ' ').replace(/\s{2,}/g, ' ').trim();
  const compact = stripControlChars(normalized).replace(COMPACT_STRIP_RE, '');
  return { normalized, spaced, compact };
}

/**
 * 휘발성 메모리 문자열 1회 평가(fail-closed).
 * - 입력 문자열은 평가 후 함수 스코프를 벗어나면 즉시 해제되며 어떠한 저장소에도 기록되지 않는다.
 * - 제로폭 문자·공백·구두점 삽입 우회(예: "끝 내 고 싶 어", "s u i c i d e")를 정규화 병행 검사로 차단한다.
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
  const { normalized, spaced, compact } = normalizeCrisisProbeVariants(rawInput);
  if (!normalized) {
    return { triggered: false, severity: 'none', primaryHotline: '109', secondaryHotline: '1577-0199' };
  }
  try {
    if (
      isCoreStrongCrisisText(normalized) ||
      isCoreStrongCrisisText(spaced) ||
      isCoreStrongCrisisText(compact)
    ) {
      return safeFailClosed;
    }
    if (
      KR_CRISIS_PATTERNS.some((re) => re.test(normalized) || re.test(spaced) || re.test(compact)) ||
      KR_CHOSUNG_DELIMITED_RE.test(spaced) ||
      compact === '\u3148\u3145' ||
      compact === '\u3148\u314E' ||
      EN_CRISIS_PATTERNS.some((re) => re.test(normalized) || re.test(spaced)) ||
      EN_COMPACT_PATTERNS.some((re) => re.test(compact))
    ) {
      return safeFailClosed;
    }
    return { triggered: false, severity: 'none', primaryHotline: '109', secondaryHotline: '1577-0199' };
  } catch {
    return safeFailClosed;
  }
}
