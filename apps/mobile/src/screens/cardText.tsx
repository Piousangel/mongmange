// 인화 카드의 글(카드 위 라벨·스크린리더 설명)과 공유 버튼. 문장은 앱이 언어별로 만든다(시스템 2.6).
import { PALETTE, sim, type CardMongSpec } from '@mong/core';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { DreamCardInput, DreamCardLabels } from '../render/dreamCard/DreamCard';
import { useFeature } from '../features';
import { cardNameLabel } from '../share/shareName';
export { cardNameLabel };
import { shareDreamCard, shareSupported } from '../share/shareCard';
import { appendA11y, cardWords, motifName } from '../game/text';
import { nightName as nightOf, t } from '../i18n';
import { KText } from '../ui/type';
import { SANS } from './ui';

/** card.night = 현상한 아침의 dayIndex → 그 전날 밤의 꿈(리뷰 U12-④) */
export function nightName(card: sim.DreamCard): string {
  return nightOf(Math.max(0, card.night - 1));
}

/**
 * 카드 글. name = **앱 안** 이름(displayName — naming 꺼짐이면 null). 공유 이미지는 이 값을 쓰지 않고 shareInput이
 * 이름 줄을 공유 이름(sharedName)으로 다시 쓴다.
 */
export function cardLabels(card: sim.DreamCard, line: string, name: string | null = null): DreamCardLabels {
  const motif = motifName(card.motifId, sim.dreamArtRevOf(card)) ?? t('motif.fallback');
  return { name: cardNameLabel(card, name), line, sub: t('card.sub', { motif, night: nightName(card) }) };
}

/**
 * 스크린리더 설명: 무엇이 그려졌나(모티프) + 아침 문장. 꿈 콘텐츠(dreamContent)가 켜져 있으면 끝에 카드 캡션과
 * '처음 꾼 꿈'을 붙인다(dreams-30days 3-2·1-7 — 시각 표시와 같은 때만).
 */
export function cardA11y(card: sim.DreamCard, line: string, extra: readonly (string | null | undefined)[] = [], mong?: CardMongSpec): string {
  // v3 바탕 카드는 그려진 것(바탕 장면 + 중립 문구)만 — 옛 모티프·애도 날 사물 이름 0(preflag 리뷰 M3)
  const { motif, scene } = cardWords(card, mong);
  const merged = card.nightsMerged > 1 ? t('card.a11y.merged', { n: card.nightsMerged }) : '';
  return appendA11y(t('card.a11y', { night: nightName(card), motif, scene, merged, line }).trim(), extra);
}

type ShareKind = 'card' | 'story';
const NOTE_MS = 4000;

/**
 * 공유(빌드 1): 꿈 카드 4:5 / 9:16 PNG. 이레 두루마리는 A16부터 이레 그림 화면(IreMorning)에서 보낸다. 그리는 동안 버튼에 '인화하는 중', 실패하면 한 줄 안내.
 * 기능 플래그(share)가 꺼졌거나 네이티브 모듈이 없는 옛 빌드면 아무것도 그리지 않는다(기능만 꺼짐).
 */
export function ShareBar({
  input,
  owner,
  dark = false,
  subtle = false,
}: {
  input: DreamCardInput;
  /** 이 카드의 몽망이. 공유 이름은 shareDreamCard가 이 값으로 sharedName을 거쳐 정한다(없으면 이름 없음) */
  owner?: Pick<sim.State, 'name'> | null;
  dark?: boolean;
  /** 9:16 한지 엽서가 대표 보조 액션일 때 시각적으로 가벼운 보조 텍스트 행으로 축약 */
  subtle?: boolean;
}) {
  const on = useFeature('share');
  const [busy, setBusy] = useState<ShareKind | null>(null);
  const [note, setNote] = useState('');
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 연타 잠금: state(busy)는 다시 그리기 전까지 옛 값이라 같은 틱의 두 번째 누름을 못 막는다(리뷰 M-4)
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
      if (noteTimer.current) clearTimeout(noteTimer.current);
    },
    [],
  );
  if (!on || !shareSupported()) return null;
  const run = async (kind: ShareKind) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(kind);
    setNote('');
    let r;
    try {
      r = await shareDreamCard(input, kind === 'story' ? '9:16' : '4:5', owner ?? null);
    } finally {
      lock.current = false;
    }
    if (!mounted.current) return;
    setBusy(null);
    const msg = r === 'failed' || r === 'unavailable' ? t('share.failed') : r === 'saved' ? t('share.saved') : '';
    setNote(msg);
    if (Platform.OS === 'ios' && msg) AccessibilityInfo.announceForAccessibility(msg);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    if (msg) noteTimer.current = setTimeout(() => setNote(''), NOTE_MS);
  };
  const pill = (kind: ShareKind, label: string, a11y: string) => (
    <Pressable
      key={kind}
      onPress={() => void run(kind)}
      style={[
        subtle ? styles.subtleBtn : styles.btn,
        !subtle && dark && styles.btnDark,
        busy !== null && busy !== kind && styles.dim,
      ]}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ busy: busy === kind, disabled: busy !== null }}
      testID={`share-${kind}`}
      hitSlop={6}
    >
      <KText style={[subtle ? styles.subtleText : styles.text, dark && { color: PALETTE.night.textSub }]} maxFontSizeMultiplier={1.5}>
        {busy === kind ? t('share.busy') : label}
      </KText>
    </Pressable>
  );
  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        {pill('card', t('share.card'), t('share.card.a11y'))}
        {pill('story', t('share.story'), t('share.story.a11y'))}
      </View>
      {note !== '' && (
        <KText style={[styles.note, dark && { color: PALETTE.night.textSub }]} accessibilityLiveRegion="polite" testID="share-note">
          {note}
        </KText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { marginTop: 10, alignItems: 'center', gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  btn: {
    minHeight: 46,
    paddingHorizontal: 16,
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
  subtleBtn: {
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subtleText: {
    fontFamily: SANS,
    fontSize: 12.5,
    color: PALETTE.day.textSub,
    textDecorationLine: 'underline',
  },
  text: { fontFamily: SANS, fontSize: 13, fontWeight: '700', color: '#231F1C' },
  note: { fontFamily: SANS, fontSize: 12, color: PALETTE.day.textSub, textAlign: 'center' },
});
