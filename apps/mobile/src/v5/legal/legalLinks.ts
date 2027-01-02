// v5.0 Phase 5 약관 · 개인정보처리방침 · 고객지원 링크 및 오프라인 핵심 조항 요약
// - 이용약관(https://mongmang.ink/terms), 개인정보처리방침(https://mongmang.ink/privacy), 고객지원(hello@mongmang.ink)
// - 오프라인 환경에서도 수집 항목 최소화 · 구독 해지 · 환불 안내 핵심 조항을 바로 열람 가능
import * as ReactNative from 'react-native';

export type LegalDocumentTab = 'terms' | 'privacy';

export const LEGAL_LINKS = Object.freeze({
  termsUrl: 'https://mongmang.ink/terms',
  privacyUrl: 'https://mongmang.ink/privacy',
  accountDeleteUrl: 'https://mongmang.ink/delete',
  supportEmail: 'hello@mongmang.ink',
  supportMailtoUrl: 'mailto:hello@mongmang.ink',
  iosSubscriptionsUrl: 'https://apps.apple.com/account/subscriptions',
  androidSubscriptionsUrl: 'https://play.google.com/store/account/subscriptions',
});

export const LEGAL_UI_COPY_KO = Object.freeze({
  closeLabel: '닫기',
  closeA11y: '약관 안내 닫기',
  termsTabLabel: '이용약관',
  privacyTabLabel: '개인정보처리방침',
  supportHeading: '고객지원 및 공식 웹 안내',
  canonicalUrlPrefix: '공식 주소: ',
  supportEmailPrefix: '문의 메일: ',
  openFullWebLabel: '웹에서 전문 보기',
  openFullWebA11y: '웹에서 전문 보기',
  contactSupportLabel: '고객지원 문의',
  contactSupportA11y: '고객지원 메일 보내기',
});

export interface LegalSummaryClause {
  readonly id: string;
  readonly headingKo: string;
  readonly bodyKo: string;
}

export interface LegalSummaryDocument {
  readonly id: LegalDocumentTab;
  readonly titleKo: string;
  readonly canonicalUrl: string;
  readonly clauses: readonly LegalSummaryClause[];
}

export const LEGAL_OFFLINE_DOCUMENTS: Readonly<Record<LegalDocumentTab, LegalSummaryDocument>> = Object.freeze({
  terms: Object.freeze({
    id: 'terms' as const,
    titleKo: '이용약관 핵심 안내',
    canonicalUrl: LEGAL_LINKS.termsUrl,
    clauses: Object.freeze([
      Object.freeze({
        id: 'terms_free_scope',
        headingKo: '1. 무료 이용 범위 보장',
        bodyKo:
          '사랑방 집중 타이머, 무료 한옥 배경음악 3곡, 1막(Act I) 기본 체험, 대청마루 쓰다듬기와 일상 교감은 결제 없이 평생 무료로 이용할 수 있어요.',
      }),
      Object.freeze({
        id: 'terms_paid_products',
        headingKo: '2. 유료 상품 구성',
        bodyKo:
          '한옥 열쇠(₩4,900)는 1회 구매로 영구 소장하는 상품이며, 사계절 패스(₩1,900/월)는 매월 자동 갱신되는 월간 구독 상품이에요.',
      }),
      Object.freeze({
        id: 'terms_subscription_cancel',
        headingKo: '3. 구독 자동 갱신 및 해지',
        bodyKo:
          '사계절 패스는 현재 기간이 끝나기 최소 24시간 전에 해지하지 않으면 자동 갱신돼요. App Store(Apple ID > 구독) 또는 Google Play(결제 및 정기 결제 > 정기 결제)에서 언제든 해지할 수 있어요.',
      }),
      Object.freeze({
        id: 'terms_refund_restore',
        headingKo: '4. 환불 및 구매 복원',
        bodyKo:
          '결제와 환불은 Apple App Store 및 Google Play 각 스토어의 환불 정책과 관련 법령을 따르며, 기기를 바꾸거나 재설치해도 앱 안의 구매 복원 버튼으로 기존 권한을 되찾을 수 있어요.',
      }),
    ]),
  }),
  privacy: Object.freeze({
    id: 'privacy' as const,
    titleKo: '개인정보처리방침 핵심 안내',
    canonicalUrl: LEGAL_LINKS.privacyUrl,
    clauses: Object.freeze([
      Object.freeze({
        id: 'privacy_minimal_data',
        headingKo: '1. 수집 항목 최소화',
        bodyKo:
          '이름, 전화번호, 위치, 연락처, 광고 식별자를 수집하지 않으며 기본 게임 기록은 이용자의 기기 안에 안전하게 저장돼요.',
      }),
      Object.freeze({
        id: 'privacy_zero_tracking',
        headingKo: '2. 추적 및 맞춤형 광고 0건',
        bodyKo:
          '다른 앱이나 웹사이트를 넘나드는 이용자 추적(NSPrivacyTracking)과 맞춤형 광고를 전혀 하지 않아요.',
      }),
      Object.freeze({
        id: 'privacy_billing_handling',
        headingKo: '3. 인앱 결제 정보 처리',
        bodyKo:
          '카드 번호와 결제 수단은 Apple 또는 Google 스토어가 직접 처리하며, 운영자는 구매 복원과 권한 확인에 필요한 최소 상태만 확인해요.',
      }),
      Object.freeze({
        id: 'privacy_support_rights',
        headingKo: '4. 열람 · 삭제 및 고객지원',
        bodyKo:
          '개인정보 문의나 삭제 요청은 언제든 hello@mongmang.ink 또는 웹 페이지(mongmang.ink/privacy)로 연락해 주세요.',
      }),
    ]),
  }),
});

export interface OpenLegalUrlResult {
  readonly opened: boolean;
  readonly url: string;
  readonly feedbackKo: string;
}

export type ExternalUrlOpener = (url: string) => Promise<unknown>;

function isAllowedLegalUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('mailto:');
}

export async function openLegalUrl(
  url: string,
  opener?: ExternalUrlOpener,
): Promise<OpenLegalUrlResult> {
  if (!isAllowedLegalUrl(url)) {
    return {
      opened: false,
      url,
      feedbackKo: '안전한 공식 안내 주소만 열 수 있어요.',
    };
  }
  const openFn: ExternalUrlOpener =
    opener ??
    ((target) => {
      const linking = (
        ReactNative as { Linking?: { openURL?: (u: string) => Promise<unknown> } }
      ).Linking;
      if (!linking?.openURL) {
        return Promise.reject(new Error('linking_unavailable'));
      }
      return linking.openURL(target);
    });
  try {
    await openFn(url);
    return {
      opened: true,
      url,
      feedbackKo: '공식 안내 페이지를 열었어요.',
    };
  } catch {
    return {
      opened: false,
      url,
      feedbackKo: `지금은 외부 페이지를 열 수 없어요. 아래 요약 내용을 바로 읽으시거나 연결 후 ${url} 에서 확인해 주세요.`,
    };
  }
}
