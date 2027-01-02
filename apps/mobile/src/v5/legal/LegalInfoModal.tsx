// v5.0 Phase 5 인앱 약관 · 개인정보처리방침 · 고객지원 모달
// - 오프라인에서도 핵심 조항(수집 항목 최소화·구독 해지·환불 안내)을 즉시 열람 가능
// - 공식 웹 링크(https://mongmang.ink/terms, https://mongmang.ink/privacy) 및 고객지원 메일 연결
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeInsetsSafe } from '../components/safeAreaSafe';
import {
  LEGAL_LINKS,
  LEGAL_OFFLINE_DOCUMENTS,
  LEGAL_UI_COPY_KO,
  openLegalUrl,
  type ExternalUrlOpener,
  type LegalDocumentTab,
} from './legalLinks';

export type { LegalDocumentTab } from './legalLinks';

export interface LegalInfoModalProps {
  readonly visible: boolean;
  readonly initialTab?: LegalDocumentTab;
  readonly onClose: () => void;
  readonly urlOpener?: ExternalUrlOpener;
}

export function LegalInfoModal({
  visible,
  initialTab = 'terms',
  onClose,
  urlOpener,
}: LegalInfoModalProps) {
  const insets = useSafeInsetsSafe();
  const [activeTab, setActiveTab] = useState<LegalDocumentTab>(initialTab);
  const [linkFeedbackKo, setLinkFeedbackKo] = useState<string | null>(null);

  const activeDoc = LEGAL_OFFLINE_DOCUMENTS[activeTab];

  const handleOpenExternal = useCallback(
    async (url: string) => {
      const res = await openLegalUrl(url, urlOpener);
      setLinkFeedbackKo(res.feedbackKo);
    },
    [urlOpener],
  );

  if (!visible) return null;

  return (
    <View
      testID="legal-info-modal"
      style={[
        styles.backdrop,
        {
          paddingTop: Math.max(insets.top, 16) + 8,
          paddingBottom: Math.max(insets.bottom, 20) + 8,
          paddingLeft: Math.max(insets.left, 16),
          paddingRight: Math.max(insets.right, 16),
        },
      ]}
    >
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>{activeDoc.titleKo}</Text>
          <Pressable
            testID="legal-modal-close-btn"
            accessibilityRole="button"
            accessibilityLabel={LEGAL_UI_COPY_KO.closeA11y}
            hitSlop={8}
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Text style={styles.closeBtnText}>{LEGAL_UI_COPY_KO.closeLabel}</Text>
          </Pressable>
        </View>

        <View style={styles.tabRow}>
          <Pressable
            testID="legal-tab-terms"
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'terms' }}
            onPress={() => {
              setActiveTab('terms');
              setLinkFeedbackKo(null);
            }}
            style={[styles.tabBtn, activeTab === 'terms' && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, activeTab === 'terms' && styles.tabTextActive]}>
              {LEGAL_UI_COPY_KO.termsTabLabel}
            </Text>
          </Pressable>
          <Pressable
            testID="legal-tab-privacy"
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'privacy' }}
            onPress={() => {
              setActiveTab('privacy');
              setLinkFeedbackKo(null);
            }}
            style={[styles.tabBtn, activeTab === 'privacy' && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, activeTab === 'privacy' && styles.tabTextActive]}>
              {LEGAL_UI_COPY_KO.privacyTabLabel}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View testID="legal-offline-summary" style={styles.clauseList}>
            {activeDoc.clauses.map((clause) => (
              <View key={clause.id} testID={`legal-clause-${clause.id}`} style={styles.clauseCard}>
                <Text style={styles.clauseHeading}>{clause.headingKo}</Text>
                <Text style={styles.clauseBody}>{clause.bodyKo}</Text>
              </View>
            ))}
          </View>

          <View testID="legal-support-card" style={styles.supportCard}>
            <Text style={styles.supportHeading}>{LEGAL_UI_COPY_KO.supportHeading}</Text>
            <Text style={styles.supportMeta}>
              {`${LEGAL_UI_COPY_KO.canonicalUrlPrefix}${activeDoc.canonicalUrl}`}
            </Text>
            <Text style={styles.supportMeta}>
              {`${LEGAL_UI_COPY_KO.supportEmailPrefix}${LEGAL_LINKS.supportEmail}`}
            </Text>

            <View style={styles.actionRow}>
              <Pressable
                testID="legal-open-canonical-btn"
                accessibilityRole="button"
                accessibilityLabel={LEGAL_UI_COPY_KO.openFullWebA11y}
                onPress={() => {
                  void handleOpenExternal(activeDoc.canonicalUrl);
                }}
                style={styles.actionBtn}
              >
                <Text style={styles.actionBtnText}>{LEGAL_UI_COPY_KO.openFullWebLabel}</Text>
              </Pressable>
              <Pressable
                testID="legal-open-support-btn"
                accessibilityRole="button"
                accessibilityLabel={LEGAL_UI_COPY_KO.contactSupportA11y}
                onPress={() => {
                  void handleOpenExternal(LEGAL_LINKS.supportMailtoUrl);
                }}
                style={styles.actionBtn}
              >
                <Text style={styles.actionBtnText}>{LEGAL_UI_COPY_KO.contactSupportLabel}</Text>
              </Pressable>
            </View>

            {linkFeedbackKo ? (
              <Text testID="legal-link-feedback" style={styles.feedbackText}>
                {linkFeedbackKo}
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(30, 21, 15, 0.62)',
    justifyContent: 'center',
  },
  card: {
    flex: 1,
    maxHeight: '88%',
    backgroundColor: '#FAF5EB',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#DCCEB6',
    padding: 18,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#3B2A1F',
  },
  closeBtn: {
    minHeight: 44,
    minWidth: 52,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: '#EFE6D5',
    borderWidth: 1,
    borderColor: '#D6C5A9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4D372A',
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: '#EFE6D5',
    borderWidth: 1,
    borderColor: '#D6C5A9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#4D372A',
    borderColor: '#4D372A',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4D372A',
  },
  tabTextActive: {
    color: '#FAF5EB',
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 12,
  },
  clauseList: {
    gap: 10,
  },
  clauseCard: {
    backgroundColor: '#FFFBF3',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2D4BD',
    padding: 14,
    gap: 4,
  },
  clauseHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2A1F',
  },
  clauseBody: {
    fontSize: 13,
    lineHeight: 19,
    color: '#5A4636',
  },
  supportCard: {
    backgroundColor: '#F3ECE0',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DFD2BC',
    padding: 14,
    gap: 6,
  },
  supportHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2A1F',
  },
  supportMeta: {
    fontSize: 12,
    color: '#6B5543',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  actionBtn: {
    flexGrow: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#4D372A',
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FAF5EB',
  },
  feedbackText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#5A4636',
    marginTop: 4,
  },
});
