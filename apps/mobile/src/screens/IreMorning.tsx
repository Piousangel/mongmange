// A16 V43: 7번째 아침 카드 뒤의 이레 그림 한 장(PM 추천안 — 12-20 회의에서 렌더 보고 확정).
// 구성: 제목 'N번째 이레' · 그림(IreSketch) · 한 줄 · 채운 [이레 그림 보내기] · 아래 '낮으로'. 몽망이는 그리지 않는다.
// 보내기는 예전 카드 ShareBar의 'ire' 알약이 하던 일 그대로(shareIre — 무엇을 공유하는지 불변). 애도 날도 같은 자리·같은 모양:
// 이 화면은 애도 여부를 보지 않는다(권유 문구·반짝임 0, 애도 빛은 IreSketch가 그린다). 움직임은 옅어짐뿐.
import { PALETTE, type MongLook, type sim, type v3 } from '@mong/core';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Canvas } from '@shopify/react-native-skia';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFeature } from '../features';
import { claimIreWeekKeepsake } from '../dayStudio/dayStudioStore';
import { useStrokeInks } from '../game/look';
import { ireScreenPlan } from '../game/ireMorning';
import { t } from '../i18n';
import { useReduceMotion } from '../render/reduceMotion';
import { IreSketch } from '../render/ireSketch/IreSketch';
import { shareIre, type IreShareResult } from '../share/ireVideo';
import { shareSupported } from '../share/shareCard';
import { KText, track } from '../ui/type';
import { Paper, SANS, SERIF } from './ui';

const NOTE_MS = 4000;

export function IreMorning({
  state,
  week,
  sketch,
  look,
  omitNights,
  onOpenSupporter,
  onDone,
}: {
  state: sim.State;
  /** 이레(1부터) — 제목·읽어 주는 설명 */
  week: number;
  /** core ireSketchLayout 결과(GameApp이 만든다) */
  sketch: v3.IreSketch;
  look?: MongLook;
  /** 이레 공유본에서 뺄 카드의 밤(GameApp shareOmitNights). 이유는 이 화면이 모른다 */
  omitNights?: ReadonlySet<number>;
  /** 서포터 가드 허용 시에만 전달(기본 supporterStore: false 시 undefined) */
  onOpenSupporter?: () => void;
  onDone: () => void;
}) {
  useEffect(() => {
    claimIreWeekKeepsake(week);
  }, [week]);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fadeMs = useReduceMotion() ? 300 : 700;
  const plan = ireScreenPlan({ mourn: false });
  const shareOn = useFeature('share') && shareSupported();
  const strokeInks = useStrokeInks(state);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const lock = useRef(false);
  const mounted = useRef(true);
  // 영상 인코딩(최대 15초) 중에 화면을 떠나면 펌프를 멈추고 시트도 열지 않는다(C7 리뷰 M-2)
  const abort = useRef<AbortController | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      mounted.current = false;
      abort.current?.abort();
      if (noteTimer.current) clearTimeout(noteTimer.current);
    },
    [],
  );
  // Modal이 아닌 전체 덮개 View라 Android 하드웨어 뒤로 가기를 직접 받아 낮으로 넘긴다(공유 인코딩 중이면 언마운트 정리로 중단)
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onDone();
      return true;
    });
    return () => sub.remove();
  }, [onDone]);
  const send = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNote('');
    let r: IreShareResult;
    const ac = new AbortController();
    abort.current = ac;
    try {
      r = await shareIre(state, look, { strokeInks, signal: ac.signal, omitNights });
    } finally {
      lock.current = false;
      if (abort.current === ac) abort.current = null;
    }
    if (!mounted.current) return;
    setBusy(false);
    const msg = r === 'failed' || r === 'unavailable' ? t('share.failed') : r === 'saved' ? t('share.saved') : '';
    setNote(msg);
    if (Platform.OS === 'ios' && msg) AccessibilityInfo.announceForAccessibility(msg);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    if (msg) noteTimer.current = setTimeout(() => setNote(''), NOTE_MS);
  };

  // 그림 + 글 덩이(제목·한 줄·버튼·'낮으로')가 한 화면에 들어가게 그림 폭을 정한다
  const sketchW = Math.max(160, Math.min(width - 40, 360, (height - insets.top - insets.bottom - 330) / sketch.height));
  return (
    <Animated.View entering={FadeIn.duration(fadeMs)} style={[StyleSheet.absoluteFill, { backgroundColor: PALETTE.day.bg }]} testID="ire-morning" accessibilityViewIsModal onAccessibilityEscape={onDone}>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Paper width={width} height={height} />
      </Canvas>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.col, { paddingTop: insets.top + 24, paddingBottom: 16 }]}
        bounces={false}
        showsVerticalScrollIndicator={false}
        testID="ire-morning-scroll"
      >
        <KText style={styles.title} serif="title" maxFontSizeMultiplier={1.5} accessibilityRole="header">
          {t('v3.ire', { n: week })}
        </KText>
        <View style={styles.keepsakeBadge} testID="ire-keepsake-badge">
          <KText style={styles.keepsakeText} maxFontSizeMultiplier={1.4}>
            {t('dayStudio.ire.keepsakeBadge', { n: week })}
          </KText>
        </View>
        <IreSketch sketch={sketch} width={sketchW} a11yLabel={t(plan.sketchA11yKey, { n: week })} />
        <KText style={styles.line} maxFontSizeMultiplier={1.5}>
          {t(plan.lineKey)}
        </KText>
        {shareOn && (
          <Pressable
            onPress={() => void send()}
            style={[styles.send, busy && styles.dim]}
            accessibilityRole="button"
            accessibilityLabel={t(plan.sendA11yKey)}
            accessibilityState={{ busy, disabled: busy }}
            testID="share-ire"
            hitSlop={6}
          >
            <KText style={styles.sendText} maxFontSizeMultiplier={1.5}>
              {busy ? t('share.busy') : t(plan.sendKey)}
            </KText>
          </Pressable>
        )}
        {onOpenSupporter && (
          <Pressable
            onPress={onOpenSupporter}
            style={styles.supporterHint}
            accessibilityRole="button"
            accessibilityLabel={t('dayStudio.ire.supporterHint')}
            testID="ire-supporter-hint"
            hitSlop={6}
          >
            <KText style={styles.supporterHintText} maxFontSizeMultiplier={1.4}>
              {t('dayStudio.ire.supporterHint')}
            </KText>
          </Pressable>
        )}
        {note !== '' && (
          <KText style={styles.note} maxFontSizeMultiplier={1.5} accessibilityLiveRegion="polite" testID="share-note">
            {note}
          </KText>
        )}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 18 }]}>
        <Pressable style={styles.link} onPress={onDone} accessibilityRole="button" accessibilityLabel={t('morning.done.a11y')} testID="card-done" hitSlop={8}>
          <KText style={styles.linkText} maxFontSizeMultiplier={1.5}>{t('morning.done')}</KText>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  col: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 16, gap: 14 },
  title: { fontFamily: SERIF, fontSize: 18, color: PALETTE.day.text, letterSpacing: track.serif(18), textAlign: 'center' },
  keepsakeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFFDF8',
    borderWidth: 1,
    borderColor: '#DDD0BC',
  },
  keepsakeText: { fontFamily: SANS, fontSize: 12, color: '#5C3D28', textAlign: 'center' },
  supporterHint: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  supporterHintText: { fontFamily: SANS, fontSize: 13, color: '#5C3D28', textDecorationLine: 'underline', textAlign: 'center' },
  line: { fontFamily: SERIF, fontSize: 16, lineHeight: 26, color: PALETTE.day.text, letterSpacing: track.serif(16), textAlign: 'center' },
  send: { minHeight: 48, minWidth: 160, maxWidth: '100%', paddingHorizontal: 24, paddingVertical: 10, borderRadius: 24, justifyContent: 'center', alignItems: 'center', backgroundColor: PALETTE.day.body },
  sendText: { fontFamily: SANS, fontSize: 15, color: PALETTE.day.bg, textAlign: 'center' },
  dim: { opacity: 0.6 },
  note: { fontFamily: SANS, fontSize: 12, color: PALETTE.day.textSub, textAlign: 'center' },
  footer: { alignItems: 'center', paddingTop: 4 },
  link: { minHeight: 44, minWidth: 88, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  linkText: { fontFamily: SANS, fontSize: 14, color: PALETTE.day.textSub, textDecorationLine: 'underline' },
});
