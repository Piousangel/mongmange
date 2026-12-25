// K3 위기 안전 바닥 UI(heart-grain-48 8-0 · 8-4 · 8-5 · 8-6, DECISIONS 11-25):
// ① CrisisNote: 그날 첫 strong 때 한지 아래에 조용히 놓이는 닫을 수 있는 쪽지(팝업·차단·경고·판단 문구 0, 모션 줄이기에서도 표시).
//    작은 화면(320×568)·큰 글씨(200%)에서도 닫기 버튼이 상단에 고정되고 본문이 스크롤되도록 maxHeight + ScrollView를 둔다.
// ② CrisisContactsSheet: 공방 노트 맨 위('이야기 나눌 곳', 주 화면에서 2탭·스크린리더 첫 초점)에서 여는 오프라인 연락처 시트.
// 번호·채널·무료·익명·시간은 모두 @mong/core v3 정본 데이터(crisis-resources.v1.json)에서 조합한다.
import { PALETTE, v3 } from '@mong/core';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, Linking, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocale, t } from '../i18n';
import { crisisChannelButtonLabel, deviceRegionCode } from '../game/crisisFlow';
import { BottomSheet } from '../ui/BottomSheet';
import { KText, SANS, SERIF, track } from '../ui/type';

const linkPlatform = (): 'ios' | 'android' | 'web' => (Platform.OS === 'ios' ? 'ios' : Platform.OS === 'web' ? 'web' : 'android');

/** 링크가 있는 채널 버튼 + 짝지어진 displayHint(예: PH Globe/TM · 전국, KR 마들랜 문자 상담, QC 1 866 APPELLE) */
function ChannelActionButton({
  ch,
  href,
  lang,
  onPress,
  testID,
}: {
  ch: v3.CrisisChannel;
  href: string;
  lang: v3.CrisisLang;
  onPress: (url: string) => void;
  testID?: string;
}) {
  const label = crisisChannelButtonLabel(ch, lang);
  const pairedHint = ch.displayHint?.[lang];
  return (
    <View style={styles.actionItem}>
      <Pressable
        onPress={() => onPress(href)}
        style={styles.actionBtn}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={pairedHint}
        testID={testID}
      >
        <KText style={styles.actionBtnText}>{label}</KText>
      </Pressable>
      {pairedHint && <KText style={styles.actionHint}>{pairedHint}</KText>}
    </View>
  );
}

/** strong 쪽지: 한지 위에 조용히 놓이고 '닫기'로 닫는다(팝업·알림음·판단 닫기 문구 없음) */
export function CrisisNote({
  onOpenContacts,
  onClose,
}: {
  onOpenContacts: () => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [openFailed, setOpenFailed] = useState(false);
  const lang = getLocale();
  const region = deviceRegionCode();
  const bundle = v3.crisisResourcesFor(region);
  const copy = v3.composeCrisisCopy(region, lang);
  const { actions, hints } = v3.partitionStrongChannels(bundle.primary.channels);
  const plat = linkPlatform();
  const maxCardHeight = Math.max(160, height - insets.top - insets.bottom - 40);

  // Modal이 아닌 덮개 View라 Android 하드웨어 뒤로 가기를 직접 받아 쪽지를 닫는다(onCloseRef로 틱 리렌더 재등록 churn 차단)
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onCloseRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const openHref = (href: string) => {
    setOpenFailed(false);
    void Linking.openURL(href).catch(() => {
      setOpenFailed(true);
      AccessibilityInfo.announceForAccessibility(t('crisis.openFailed'));
    });
  };

  return (
    <View style={[styles.noteCard, { bottom: insets.bottom + 20, maxHeight: maxCardHeight }]} accessibilityViewIsModal={false} onAccessibilityEscape={onClose} testID="crisis-note">
      <View style={styles.noteHeader}>
        <KText style={styles.noteTitle} serif="title">
          {bundle.primary.name[lang]}
        </KText>
        <Pressable onPress={onClose} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel={t('crisis.close')} testID="crisis-note-close">
          <KText style={styles.closeText}>{t('crisis.close')}</KText>
        </Pressable>
      </View>
      <ScrollView style={styles.noteScroll} contentContainerStyle={styles.noteScrollContent} showsVerticalScrollIndicator={false} testID="crisis-note-scroll">
        <KText style={styles.body}>{copy.strongLead}</KText>
        {actions.length > 0 && (
          <View style={styles.btnRow}>
            {actions.map((ch, i) => {
              const href = v3.channelHref(ch, plat);
              if (!href) return null;
              return <ChannelActionButton key={`${ch.type}-${ch.value}-${i}`} ch={ch} href={href} lang={lang} onPress={openHref} testID={`crisis-note-btn-${i}`} />;
            })}
          </View>
        )}
        {hints.map((ch, i) => (
          <KText key={`hint-${i}`} style={styles.hint}>
            {ch.displayHint![lang]}
          </KText>
        ))}
        {copy.altLine && <KText style={styles.hint}>{copy.altLine}</KText>}
        {openFailed && (
          <KText style={styles.hint} accessibilityLiveRegion="polite" testID="crisis-note-open-failed">
            {t('crisis.openFailed')}
          </KText>
        )}
        <KText style={styles.emergency}>{copy.emergencyLine}</KText>
        <Pressable onPress={onOpenContacts} style={styles.moreBtn} accessibilityRole="button" accessibilityLabel={t('crisis.more')} testID="crisis-note-more">
          <KText style={styles.moreText}>{t('crisis.more')}</KText>
        </Pressable>
      </ScrollView>
    </View>
  );
}

/** '이야기 나눌 곳' 전체 연락처 시트(공방 노트 맨 위 또는 strong 쪽지에서 연다 — 100% 오프라인 번들) */
export function CrisisContactsSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [failedSection, setFailedSection] = useState<string | null>(null);
  useEffect(() => {
    if (!visible) setFailedSection(null);
  }, [visible]);

  const lang = getLocale();
  const region = deviceRegionCode();
  const bundle = v3.crisisResourcesFor(region);
  const copy = v3.composeCrisisCopy(region, lang);
  const plat = linkPlatform();
  const fallbackHref = bundle.directoryFallback.channels[0] ? v3.channelHref(bundle.directoryFallback.channels[0], plat) : null;

  const openHref = (href: string, sectionId: string) => {
    setFailedSection(null);
    void Linking.openURL(href).catch(() => {
      setFailedSection(sectionId);
      AccessibilityInfo.announceForAccessibility(t('crisis.openFailed'));
    });
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('crisis.title')} theme="day" contentContainerStyle={styles.sheetContent} testID="crisis-sheet">
      <KText style={styles.body}>{copy.alwaysBody}</KText>
      <KText style={styles.help}>{copy.helpLine}</KText>

      {bundle.contacts.map((res) => {
        const textOnlyHints = res.channels.filter((ch) => v3.channelHref(ch, plat) === null && ch.displayHint !== null);
        return (
          <View key={res.id} style={styles.card} testID={`crisis-res-${res.id}`}>
            <View style={styles.resHead}>
              <KText style={styles.resName} serif="title">
                {res.name[lang]}
              </KText>
              {res.hours === '24/7' && <KText style={styles.hours}>{t('crisis.hours24')}</KText>}
            </View>
            {res.audience && <KText style={styles.hint}>{res.audience[lang]}</KText>}
            <View style={styles.btnRow}>
              {res.channels.map((ch, i) => {
                const href = v3.channelHref(ch, plat);
                if (!href) return null;
                return <ChannelActionButton key={`${res.id}-${ch.type}-${i}`} ch={ch} href={href} lang={lang} onPress={(url) => openHref(url, res.id)} />;
              })}
            </View>
            {textOnlyHints.map((ch, i) => (
              <KText key={`${res.id}-hint-${i}`} style={styles.hint}>
                {ch.displayHint![lang]}
              </KText>
            ))}
            {failedSection === res.id && (
              <KText style={styles.hint} accessibilityLiveRegion="polite" testID={`crisis-open-failed-${res.id}`}>
                {t('crisis.openFailed')}
              </KText>
            )}
          </View>
        );
      })}

      <View style={styles.card} testID="crisis-emergency">
        <KText style={styles.resName} serif="title">
          {t('crisis.emergencySection')}
        </KText>
        <KText style={styles.emergency}>{copy.emergencyLine}</KText>
        {bundle.emergency.channels.length > 0 && (
          <View style={styles.btnRow}>
            {bundle.emergency.channels.map((ch, i) => {
              const href = v3.channelHref(ch, plat);
              if (!href) return null;
              return <ChannelActionButton key={`em-${i}`} ch={ch} href={href} lang={lang} onPress={(url) => openHref(url, 'emergency')} />;
            })}
          </View>
        )}
        {failedSection === 'emergency' && (
          <KText style={styles.hint} accessibilityLiveRegion="polite" testID="crisis-open-failed-emergency">
            {t('crisis.openFailed')}
          </KText>
        )}
      </View>

      {bundle.region !== '_default' && fallbackHref && (
        <View style={styles.otherBox} testID="crisis-other-country">
          <KText style={styles.hint}>{t('crisis.otherCountry')}</KText>
          <Pressable
            onPress={() => openHref(fallbackHref, 'other-country')}
            style={styles.moreBtn}
            accessibilityRole="button"
            accessibilityLabel={bundle.directoryFallback.name[lang]}
          >
            <KText style={styles.moreText}>{bundle.directoryFallback.name[lang]}</KText>
          </Pressable>
          {failedSection === 'other-country' && (
            <KText style={styles.hint} accessibilityLiveRegion="polite" testID="crisis-open-failed-other-country">
              {t('crisis.openFailed')}
            </KText>
          )}
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  noteCard: {
    position: 'absolute',
    left: 18,
    right: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: PALETTE.day.bg,
    borderWidth: 1,
    borderColor: 'rgba(43,42,40,0.22)',
    gap: 8,
  },
  noteHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  noteTitle: { flex: 1, fontFamily: SERIF, fontSize: 16, color: PALETTE.day.text, letterSpacing: track.serif(16) },
  noteScroll: { flexShrink: 1 },
  noteScrollContent: { gap: 8, paddingBottom: 2 },
  closeBtn: { minHeight: 44, minWidth: 56, justifyContent: 'center', alignItems: 'flex-end', paddingHorizontal: 4 },
  closeText: { fontFamily: SANS, fontSize: 14, color: PALETTE.day.textSub },
  sheetContent: { paddingBottom: 28, gap: 12 },
  body: { fontFamily: SANS, fontSize: 14, lineHeight: 21, color: PALETTE.day.text },
  help: { fontFamily: SANS, fontSize: 13, lineHeight: 20, color: PALETTE.day.textSub },
  card: { paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(43,42,40,0.16)', gap: 6 },
  resHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  resName: { flex: 1, fontFamily: SERIF, fontSize: 16, color: PALETTE.day.text, letterSpacing: track.serif(16) },
  hours: { fontFamily: SANS, fontSize: 12, color: PALETTE.day.textSub },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  actionItem: { alignItems: 'flex-start', gap: 3, maxWidth: '100%' },
  actionBtn: {
    minHeight: 44,
    maxWidth: '100%',
    paddingHorizontal: 14,
    paddingVertical: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(43,42,40,0.35)',
  },
  actionBtnText: { fontFamily: SANS, fontSize: 14, color: PALETTE.day.text },
  actionHint: { fontFamily: SANS, fontSize: 12, lineHeight: 16, color: PALETTE.day.textSub, paddingHorizontal: 4 },
  hint: { fontFamily: SANS, fontSize: 13, lineHeight: 19, color: PALETTE.day.textSub },
  emergency: { fontFamily: SANS, fontSize: 13, lineHeight: 19, color: PALETTE.day.text },
  moreBtn: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', paddingRight: 8 },
  moreText: { fontFamily: SANS, fontSize: 14, color: PALETTE.day.textSub, textDecorationLine: 'underline' },
  otherBox: { paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(43,42,40,0.16)', gap: 2 },
});
