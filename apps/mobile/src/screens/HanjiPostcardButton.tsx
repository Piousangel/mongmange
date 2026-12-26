// 9:16 한지 엽서 나누기 보조 액션 버튼(MorningScreen · NoteSheet 공용).
// 핵심 흐름('아침 인사 3초 완료' / '밤 3초 취침')을 방해하지 않는 조용한 보조 액션으로 배치한다.
// 중복 탭 잠금(busyRef), 언마운트 가드(mountedRef), 타이머 정리(useLater), VoiceOver/TalkBack, 200% 글자 확대, Reduce Motion 준수.
import { PALETTE, type sim } from '@mong/core';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useFeature } from '../features';
import { sound } from '../audio/sound';
import { triggerHaptic } from '../feedback/haptics';
import { t } from '../i18n';
import { useLater } from '../lib/useLater';
import type { DreamCardInput } from '../render/dreamCard/DreamCard';
import { canExposePostcardShare } from '../share/hanjiPostcard';
import { shareHanjiPostcard } from '../share/hanjiPostcardShare';
import { KText } from '../ui/type';
import { SANS } from './ui';

const NOTE_MS = 4000;

export function HanjiPostcardButton({
  input,
  owner,
  motifTitle,
  poeticLine,
  cardsCount,
  nowMs,
  tzOffsetMin,
  restricted = false,
  dark = false,
  onShared,
}: {
  input: DreamCardInput;
  owner?: Pick<sim.State, 'name'> | null;
  motifTitle: string;
  poeticLine: string;
  cardsCount: number;
  nowMs: number;
  tzOffsetMin: number;
  /** 제한 세션 여부(중립 불리언: true이면 버튼을 노출하지 않는다) */
  restricted?: boolean;
  dark?: boolean;
  /** 엽서 저장/공유 완료 시 누적 카운터 콜백 */
  onShared?: () => void;
}) {
  const shareOn = useFeature('share');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const later = useLater();

  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    [],
  );

  if (!canExposePostcardShare({ restricted, featureEnabled: shareOn })) return null;

  const onPress = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNote('');
    try {
      const outcome = await shareHanjiPostcard(input, owner ?? null, {
        motifTitle,
        poeticLine,
        cardsCount,
        nowMs,
        tzOffsetMin,
        restricted,
      });
      if (!mountedRef.current) return;
      if (outcome.status === 'shared' || outcome.status === 'saved') {
        triggerHaptic('postcardShare');
        if (!restricted) sound.play('postcardShare');
        onShared?.();
      }
      const msg =
        outcome.status === 'failed'
          ? t('postcard.failed')
          : outcome.status === 'saved'
            ? t('postcard.saved')
            : outcome.status === 'shared' && outcome.mode === 'text'
              ? t('postcard.sharedText')
              : '';
      setNote(msg);
      if (Platform.OS === 'ios' && msg) AccessibilityInfo.announceForAccessibility(msg);
      if (msg) {
        later(() => {
          if (mountedRef.current) setNote('');
        }, NOTE_MS);
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => void onPress()}
        style={[styles.btn, dark && styles.btnDark, busy && styles.dim]}
        accessibilityRole="button"
        accessibilityLabel={t('postcard.btn.a11y')}
        accessibilityHint={t('postcard.btn.hint')}
        accessibilityState={{ busy, disabled: busy }}
        testID="share-hanji-postcard"
        hitSlop={6}
      >
        <KText style={[styles.text, dark && styles.textDark]} maxFontSizeMultiplier={1.5}>
          {busy ? t('postcard.busy') : t('postcard.btn')}
        </KText>
      </Pressable>
      {note !== '' && (
        <KText style={[styles.note, dark && styles.textDark]} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.5} testID="postcard-note">
          {note}
        </KText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 6, alignItems: 'center', gap: 4, maxWidth: '100%' },
  btn: {
    minHeight: 46,
    paddingHorizontal: 18,
    paddingVertical: 9,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 15,
    backgroundColor: '#FFFDF8',
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.42)',
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  btnDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
    shadowOpacity: 0,
    elevation: 0,
  },
  dim: { opacity: 0.45 },
  text: { fontFamily: SANS, fontSize: 13, fontWeight: '700', color: '#231F1C', textAlign: 'center' },
  textDark: { color: PALETTE.night.textSub },
  note: { fontFamily: SANS, fontSize: 12, color: PALETTE.day.textSub, textAlign: 'center' },
});
