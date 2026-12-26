import { BlurMask, Canvas, Oval, RoundedRect } from '@shopify/react-native-skia';
import { COMB_REST, PALETTE, bodyScaleOf, grammarOf, sim, type CardMongSpec, type MongLook, type v3 } from '@mong/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gazeOffset, type Gaze } from '../render/gaze';
import { blinkAt, breathAt } from '../render/idle';
import { lockShape } from '../render/shapeLock';
import { Mongmangi, REST_FRAME, type BodyFrame } from '../render/Mongmangi';
import { KText, track, useFontScale } from '../ui/type';
import { MONG_COLORS, SealChip, TactileButton } from '../ui/v2';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, cancelAnimation } from 'react-native-reanimated';
import { SHEET_RETURN, morningCardLayout, sheetDrag, sheetRelease } from './morningLift';
import { cardWords, firstDreamText, morningLine, visibleCaption } from '../game/text';
import { useFeature } from '../features';
import { displayName } from '../game/naming';
import { dayName, t } from '../i18n';
import { PARAMS, clamp01, clock, easeOut } from '../render/clock';
import { reduceMotion, useSyncReduceMotion } from '../render/reduceMotion';
import { NightWater } from './HomeScreen';
import { Paper, SANS, SERIF, layout, styles as ui } from './ui';
import { DreamCard } from '../render/dreamCard/DreamCard';
import { strokesForCard } from '../render/dreamCard/DreamCardThumb';
import { cardLabels, cardA11y, ShareBar } from './cardText';
import { HanjiPostcardButton } from './HanjiPostcardButton';
import { IreMorning } from './IreMorning';
import { morningNext, type MorningStage } from '../game/ireMorning';
import { morningDoneVisible } from '../game/nightMorningRitual';

/** 물 빠짐 1600ms + 카드 800ms(아트 5·8절). Reduce Motion은 페이드 300ms + 카드 0ms */
const DRAIN_NORMAL_MS = 1600;
const DRAIN_RM_MS = 300;
const CARD_NORMAL_MS = 800;

/**
 * 아침 현상: 수면 위에 한지 한 장이 떠 있다 → 위로 끌어 건져 올림(버튼 대체 "꿈 꺼내기", D-08) → sim developCard
 * → 물이 빠지고 인화 카드 + 아침 문장. 카드·문장은 sim의 cardDeveloped 효과에서 온다.
 */
export function MorningScreen({
  state,
  developed,
  onDevelop,
  onDone,
  look,
  strokeInks,
  title,
  cardMong,
  volume,
  omitNights,
  folded = false,
  onFold,
  lightReturn = false,
  ire,
  shareRestricted = false,
  nowMs,
  moodBridge = null,
  onPostcardShared,
  onOpenSupporterPostcard,
  onOpenSupporterIre,
  postcardsSharedCount = 0,
}: {
  /** 어제 낮 기분 먹물에서 이어진 아침 한지 두루마리 연결 문구(기둥 B) */
  moodBridge?: { moodLabel: string; scrollLine: string } | null;
  /** 제한 세션 여부(중립 불리언: 한지 엽서 공유 버튼 노출 가드) */
  shareRestricted?: boolean;
  /** 계절·달 위상 변주 계산용 현재 시각(epoch ms) */
  nowMs?: number;
  /** 한지 엽서 저장/공유 완료 시 호출 */
  onPostcardShared?: () => void;
  /** 엽서 3회+ 공유 후 서포터 가드 허용 시에만 전달 */
  onOpenSupporterPostcard?: () => void;
  /** 이레 완성 시 서포터 가드 허용 시에만 전달 */
  onOpenSupporterIre?: () => void;
  /** 누적 엽서 저장/공유 횟수 */
  postcardsSharedCount?: number;
  /** A16: 7번째 아침이면 카드 뒤에 보일 이레 그림 한 장(GameApp이 core ireSketchLayout으로 만든다). 없으면 7번째여도 바로 낮 */
  ire?: { week: number; sketch: v3.IreSketch };
  /** v3 몸 양감 v4.1 + 확정 밤 몸(Mongmangi volume). 없으면 지금 몸 그대로 */
  volume?: boolean;
  /** 이레 공유본에서 뺄 카드의 밤(GameApp shareOmitNights). 앱 안 보기에는 쓰지 않는다 */
  omitNights?: ReadonlySet<number>;
  /** V45 접어 두기: 모든 날 카드에 같은 자리·같은 모양(날 종류를 보지 않는다). 접은 날은 보내는 그림에서 빠진다 */
  folded?: boolean;
  onFold?: (on: boolean) => void;
  /** I-265 돌아온 날: 합친 밤 수 줄을 보이지 않는다(밀린 것 0) */
  lightReturn?: boolean;
  state: sim.State;
  /** v3 아침 꿈 카드 몽망이(core cardMongSpec — 크기·자리·먹, 애도 날 볕). 없으면 지금 카드 그대로 */
  cardMong?: CardMongSpec;
  /** 제목을 바꿔 쓸 때(새 컨셉 v3: 'n번째 밤 뒤 아침'). 없으면 '{날} 아침' */
  title?: string;
  /** M1 그 아이(없으면 기본형) */
  look?: MongLook;
  /** 획마다 먹(H2) */
  strokeInks?: readonly (sim.InkId | null)[];
  /** 현상된 카드(sim 효과). null이면 아직 물 위 */
  developed: { card: sim.DreamCard; line: sim.MorningLine } | null;
  onDevelop: () => void;
  onDone: () => void;
}) {
  const { width, height } = useWindowDimensions();
  useSyncReduceMotion();
  const drag = useSharedValue(0);
  const dragBase = useSharedValue(0);
  const liftAt = useSharedValue(developed ? -1e9 : 1e12);
  const [lifted, setLifted] = useState(!!developed);
  const [stage, setStage] = useState<MorningStage>('card');
  const [justSharedPostcard, setJustSharedPostcard] = useState(false);
  // 이레 그림이 덮인 동안 아래 카드 층(카드·공유 줄·접어 두기)은 읽지 않는다 — iOS는 IreMorning의 accessibilityViewIsModal, Android(TalkBack)는 이것(PM 리뷰)
  const underIre = stage === 'ire' ? ({ importantForAccessibility: 'no-hide-descendants', accessibilityElementsHidden: true } as const) : {};
  // 라이브 카드(마블링 셰이더 2~3개 + makeDreamArt)는 물 빠짐 연출이 끝난 뒤에 마운트한다 — 셰이더 컴파일이 물 빠짐 프레임을 잡지 않게(v1.2 리뷰 ①).
  // 타이머 스냅숏 대신 UI 스레드 k·cardK 완료 반응으로 이어, 물 빠짐 중 OS 동작 줄이기를 실시간 토글해도 시차가 없다.
  const [cardLive, setCardLive] = useState(!!developed);
  const [cardSettled, setCardSettled] = useState(!!developed);
  useEffect(() => {
    if (!developed) {
      setLifted(false);
      setStage('card');
      setCardLive(false);
      setCardSettled(false);
      liftAt.value = 1e12;
      return;
    }
    if (liftAt.value > 1e11) {
      setLifted(true);
      liftAt.value = clock.value;
    }
  }, [developed, liftAt]);

  const lift = () => {
    if (lifted) return;
    setLifted(true);
    liftAt.value = clock.value;
    onDevelop();
  };

  const pan = usePanGesture({
    // 스프링으로 돌아오는 중 다시 잡으면 그 자리에서 이어받는다(리뷰 L3)
    onBegin: () => {
      'worklet';
      cancelAnimation(drag);
      dragBase.value = drag.value;
    },
    onUpdate: (e) => {
      'worklet';
      if (liftAt.value < 1e11) return;
      drag.value = sheetDrag(dragBase.value, e.translationY);
    },
    onFinalize: () => {
      'worklet';
      if (liftAt.value < 1e11) return;
      const r = sheetRelease(drag.value, reduceMotion.value);
      if (r === 'lift') runOnJS(lift)();
      // 문턱 전에 놓음: 한 프레임에 튀지 않고 스프링으로 제자리(모션 줄이기면 바로)
      else drag.value = r === 'spring' ? withSpring(0, SHEET_RETURN) : 0;
    },
  });

  const k = useDerivedValue(() => {
    const drainMs = reduceMotion.value ? DRAIN_RM_MS : DRAIN_NORMAL_MS;
    return clamp01((clock.value - liftAt.value) / drainMs);
  });
  const cardK = useDerivedValue(() => {
    const rm = reduceMotion.value;
    if (rm) return k.value >= 1 ? 1 : 0;
    return easeOut((clock.value - liftAt.value - DRAIN_NORMAL_MS) / CARD_NORMAL_MS);
  });
  useAnimatedReaction(
    () => k.value >= 1,
    (done, prev) => {
      if (done && !prev) runOnJS(setCardLive)(true);
    },
    [],
  );
  useAnimatedReaction(
    () => cardK.value >= 1,
    (done, prev) => {
      if (done && !prev) runOnJS(setCardSettled)(true);
    },
    [],
  );
  const waterSt = useAnimatedStyle(() => ({ opacity: 1 - easeOut(k.value) }));
  const sheetSt = useAnimatedStyle(() => {
    const bob = reduceMotion.value ? 0 : Math.sin(clock.value / 1300) * 4;
    const up = liftAt.value < 1e11 ? -height * 0.08 * easeOut(k.value) : drag.value;
    return { transform: [{ translateY: bob * (1 - k.value) + up }], opacity: 1 - cardK.value };
  });

  const insets = useSafeAreaInsets();
  // v3(conceptV3 — GameApp이 volume = v3On으로 넘김): 몸 모양 변형 0
  const shapeLock = !!volume;
  const L = layout(width, height);
  const sheetW = Math.min(width * 0.5, 240, height * 0.24);
  const sheetH = sheetW * 1.25;
  const sheetTop = insets.top + height * 0.17;
  // 카드 아래 글 덩이(문장·긴 잠·보내기)의 실제 높이를 재서 카드 크기를 정한다 — 글자 200%·영어에서 문장이 3줄이 되면
  // 카드를 줄이고, 남은 띠(글 덩이 아래 ~ '낮으로' 위)에 몽망이를 맞춰 앉힌다(리뷰 P1-3: 320×568·200% 겹침)
  const fs = Math.min(useFontScale(), 1.5);
  const [textH, setTextH] = useState(110 + (fs - 1) * 120);
  const { cardTop, cardW, cardH, cardTextTop, maxTextH, textBottom, free } = morningCardLayout({
    width,
    height,
    insetTop: insets.top,
    insetBottom: insets.bottom,
    textH,
  });
  const text = developed ? morningLine(developed.line, developed.card) : '';
  // 꿈 콘텐츠(C6): 카드 캡션 + '처음 꾼 꿈'. 아침 문장과 별개의 카드 아래 줄이다(dreams-30days 3-2·1-7). 보름 캡션은 moonNight만으로도. 둘 다 꺼짐이면 빌드 1 그대로
  const dreamOn = useFeature('dreamContent');
  const moonOn = useFeature('moonNight');
  const caption = developed ? visibleCaption(developed.card, { dream: dreamOn, moon: moonOn }) : null;
  const firstDream = developed && dreamOn ? firstDreamText(state.cards, developed.card) : null;
  const a11y = developed ? cardA11y(lightReturn ? { ...developed.card, nightsMerged: 1 } : developed.card, text, [caption, firstDream], cardMong) : '';
  const cardStrokes = useMemo(() => (developed ? strokesForCard(state.strokes, developed.card) : []), [developed, state.strokes]);
  // M2: 앱 안 카드의 이름 줄은 이름(공개 설정과 무관), 낙관은 그 아이의 인장. 공유는 ShareBar(owner)가 공유 이름으로 다시 쓴다
  const namingOn = useFeature('naming');
  const myName = displayName(state);
  const sealSeed = namingOn ? state.birth.sealSeed : undefined;
  const labels = useMemo(() => (developed ? cardLabels(developed.card, text, myName) : undefined), [developed, text, myName]);
  // 건져 올린 한지가 그대로 인화 카드가 된다: 물 빠짐 끝의 한지 자리·크기에서 카드 자리로 커지며 옮겨 간다(크로스페이드)
  const sheetEndCy = sheetTop + sheetH / 2 - height * 0.08;
  const cardCy = cardTop + cardH / 2;
  const s0 = sheetW / cardW;
  const cardSt = useAnimatedStyle(() => {
    const c = cardK.value;
    return { opacity: Math.min(1, c * 1.6), transform: [{ translateY: (sheetEndCy - cardCy) * (1 - c) }, { scale: s0 + (1 - s0) * c }] };
  });
  const textSt = useAnimatedStyle(() => ({ opacity: clamp01((cardK.value - 0.55) / 0.45) }));
  // 스크린리더: 카드가 다 놓인 순간(cardK >= 1) 모티프·아침 문장을 한 번 읽어 준다(OS 동작 줄이기 실시간 토글과 시차 없음)
  const announcedNight = useRef<number | null>(null);
  useEffect(() => {
    if (!developed) {
      announcedNight.current = null;
      return;
    }
    if (!cardSettled || announcedNight.current === developed.card.night) return;
    announcedNight.current = developed.card.night;
    AccessibilityInfo.announceForAccessibility(a11y);
  }, [developed, cardSettled, a11y]);

  // 몽망이: 수면 위에서 깨어나 한지를 함께 본다(리뷰 U7). 물이 빠지면 낮 먹색으로
  const grammar = useMemo(() => grammarOf(PARAMS.grammar), []);
  // v3: 몸 핵 크기 고정(획 수 무관), v2: 획 수로 자람
  const s = bodyScaleOf(state.strokes.length, shapeLock);
  // 현상 뒤: 글 덩이와 '낮으로' 사이 띠에 맞춘다(넉넉하면 원래 자리·크기 그대로)
  const fitK = developed ? Math.max(0.4, Math.min(1, free / (1.5 * L.wpx * 0.8))) : 1;
  const mongY = developed ? Math.min(height * 0.83, textBottom + Math.max(free, 0) * 0.58) : height * 0.83;
  const wpx = L.wpx * 0.8 * fitK;
  const mountAt = useSharedValue(clock.value);
  const gaze = useDerivedValue<Gaze>(() => ({ x: width / 2, y: developed ? insets.top + cardH * 0.5 : sheetTop + sheetH / 2, at: mountAt.value + 1200, holdMs: 1e9 }));
  const frame = useDerivedValue<BodyFrame>(() => {
    const rm = reduceMotion.value;
    const t = clock.value;
    const dk = k.value;
    const night = liftAt.value > 1e11 ? 1 : 1 - easeOut(dk);
    const b = rm ? 0 : breathAt(t, 3400);
    const g = gazeOffset(gaze.value, t, width / 2, mongY, wpx);
    const wake = t - mountAt.value;
    const blink = rm ? (wake < 200 ? 1 : 0) : Math.max(wake < 900 ? 1 - easeOut(wake / 900) : 0, blinkAt(t));
    return {
      ...REST_FRAME,
      ox: width / 2,
      oy: mongY - Math.sin(t / 1400) * 0.012 * wpx * night,
      wpx,
      s,
      combN: state.strokes.length,
      comb: { ...COMB_REST, wobble0: b * 1.2, wobble1: b, wobble2: b * 0.8 },
      // v3(volume = conceptV3): 숨 부풂도 몸 모양 변형이라 0(12-02 '말랑 변형 0', render/shapeLock)
      ...lockShape(shapeLock, 1 - 0.01 * b, 1 + 0.02 * b),
      tilt: g.tilt,
      gx: g.gx,
      gy: g.gy,
      blink,
      night,
      ringAlpha: 1 - night,
      attachK: state.strokes.map(() => 1),
      fresh: state.strokes.map(() => 0),
    };
  });

  return (
    <View style={[styles.root, { backgroundColor: PALETTE.day.bg }]} testID="morning">
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Paper width={width} height={height} />
      </Canvas>
      <Animated.View style={[StyleSheet.absoluteFill, waterSt]} pointerEvents="none">
        <NightWater width={width} height={height} cx={width / 2} cy={mongY} />
      </Animated.View>
      {!developed && (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Mongmangi frame={frame} records={state.strokes} mode={PARAMS.body} grammar={grammar} look={look} strokeInks={strokeInks} volume={volume} mourn={cardMong?.grief === true} />
        </Canvas>
      )}

      {!developed && (
        <KText style={[ui.line, { top: insets.top + height * 0.07, color: PALETTE.night.text, fontSize: 17, letterSpacing: track.serif(17) }]} pointerEvents="none" accessibilityRole="header" serif="title">
          {title ?? t('morning.title', { day: dayName(state.dayIndex) })}
        </KText>
      )}

      <GestureDetector gesture={pan}>
        <Animated.View
          style={[styles.sheet, { width: sheetW, height: sheetH, left: (width - sheetW) / 2, top: sheetTop }, sheetSt]}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('morning.sheet.a11y')}
          accessibilityHint={t('morning.sheet.hint')}
          accessibilityActions={[{ name: 'increment', label: t('morning.sheet.action') }, { name: 'activate', label: t('morning.sheet.action') }]}
          onAccessibilityAction={lift}
          testID="dream-sheet"
        >
          <WetSheet w={sheetW} h={sheetH} />
        </Animated.View>
      </GestureDetector>

      {!lifted && (
        <>
          <KText style={[ui.line, { top: sheetTop + sheetH + 28, color: PALETTE.night.textSub, fontFamily: SERIF }]} pointerEvents="none">
            {t('morning.lift')}
          </KText>
          <Pressable style={[styles.link, { bottom: insets.bottom + 18 }]} onPress={lift} accessibilityRole="button" accessibilityLabel={t('morning.develop')} testID="develop" hitSlop={8}>
            <KText style={[styles.linkText, { color: PALETTE.night.textSub }]}>{t('morning.develop')}</KText>
          </Pressable>
        </>
      )}

      {developed && (
        <Animated.View style={[styles.card, { top: cardTop, left: (width - cardW) / 2, width: cardW, height: cardH }, cardSt]} testID="dream-card" {...underIre}>
          {cardLive && <DreamCard card={developed.card} strokes={cardStrokes} labels={labels} width={cardW} a11yLabel={a11y} look={look} sealSeed={sealSeed} mong={cardMong} />}
        </Animated.View>
      )}
      {developed && (
        <Animated.View
          style={[styles.cardText, { top: cardTextTop, maxHeight: maxTextH }, textSt]}
          pointerEvents="box-none" {...underIre}
        >
          <ScrollView
            style={styles.cardTextScroll}
            contentContainerStyle={styles.cardTextContent}
            bounces={false}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={(_, h) => {
              const next = Math.ceil(h);
              if (next > 0) setTextH((prev) => (Math.abs(next - prev) >= 2 ? next : prev));
            }}
            testID="morning-card-scroll"
          >
            {/* 카드 위 글은 인화(공유용)라 작다. 읽는 글은 여기 — 스크린리더는 카드 설명에서 같은 문장을 읽으므로 숨긴다 */}
            {caption && (
              <KText style={[styles.caption, { maxWidth: width - 32 }]} maxFontSizeMultiplier={1.5} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden testID="dream-caption">
                {caption}
              </KText>
            )}
            {firstDream && (
              <KText style={[styles.sub, { marginTop: 0, marginBottom: 8 }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden testID="dream-first">
                {firstDream}
              </KText>
            )}
            {state.cards.length === 1 && !shareRestricted && (
              <View style={styles.firstMorningWrap} testID="morning-first-badge">
                <SealChip label={t('dayStudio.firstMorning.badge')} tone="hanji" style={styles.flatSealChip} />
              </View>
            )}
            {moodBridge && (
              <View style={styles.moodCarryBox} testID="morning-mood-bridge">
                <SealChip label={t('dayStudio.morningMoodTag', { mood: moodBridge.moodLabel })} tone="hanji" style={styles.flatSealChip} />
                <KText style={styles.moodCarryLine} serif="title">
                  {moodBridge.scrollLine}
                </KText>
              </View>
            )}
            <KText style={[styles.lineText, { maxWidth: width - 32 }]} maxFontSizeMultiplier={1.5} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              {text}
            </KText>
            {!lightReturn && developed.card.nightsMerged > 1 && <KText style={styles.sub}>{t('morning.merged', { n: developed.card.nightsMerged })}</KText>}
            {labels && (
              <HanjiPostcardButton
                input={{ card: developed.card, strokes: cardStrokes, labels, look, sealSeed }}
                owner={state}
                motifTitle={cardWords(developed.card, cardMong).motif}
                poeticLine={text}
                cardsCount={state.cards.length}
                nowMs={nowMs ?? Date.now()}
                tzOffsetMin={state.clock.tzOffsetMin}
                restricted={shareRestricted}
                onShared={() => {
                  setJustSharedPostcard(true);
                  onPostcardShared?.();
                }}
              />
            )}
            {justSharedPostcard && postcardsSharedCount >= 3 && onOpenSupporterPostcard && (
              <Pressable
                style={styles.supporterHintLink}
                onPress={onOpenSupporterPostcard}
                accessibilityRole="button"
                accessibilityLabel={t('dayStudio.morning.supporterHint')}
                testID="morning-supporter-hint"
              >
                <KText style={styles.supporterHintText} maxFontSizeMultiplier={1.4}>
                  {t('dayStudio.morning.supporterHint')}
                </KText>
              </Pressable>
            )}
            {labels && <ShareBar subtle input={{ card: developed.card, strokes: cardStrokes, labels, look, sealSeed }} owner={state} />}
            {onFold && (
              <Pressable style={styles.foldLink} onPress={() => onFold(!folded)} accessibilityRole="button" accessibilityLabel={folded ? t('morning.unfold.a11y') : t('morning.fold.a11y')} accessibilityState={{ selected: folded }} testID="card-fold" hitSlop={8}>
                <KText style={styles.linkText} maxFontSizeMultiplier={1.5}>{folded ? t('morning.unfold') : t('morning.fold')}</KText>
              </Pressable>
            )}
          </ScrollView>
        </Animated.View>
      )}
      {developed && morningDoneVisible({ developed: true, cardLive, stage }) && (
        <Animated.View style={[styles.doneWrap, { bottom: insets.bottom + 14 }, textSt]} pointerEvents="box-none" {...underIre}>
          <TactileButton
            label={t('morning.done')}
            tone="seal"
            onPress={() => (morningNext(developed.line.kind, stage, !!ire) === 'ire' ? setStage('ire') : onDone())}
            accessibilityLabel={t('morning.done.a11y')}
            testID="card-done"
            style={styles.doneBtn}
          />
        </Animated.View>
      )}
      {developed && ire && stage === 'ire' && (
        <IreMorning
          state={state}
          week={ire.week}
          sketch={ire.sketch}
          look={look}
          omitNights={omitNights}
          onOpenSupporter={onOpenSupporterIre}
          onDone={onDone}
        />
      )}
    </View>
  );
}

/** 물 위의 젖은 한지: 한지 셰이더 + 젖어 어두운 가장자리 + 물 반사 한 줄(평평한 사각형 대신, 리뷰 U7) */
function WetSheet({ w, h }: { w: number; h: number }) {
  return (
    <Canvas style={{ width: w, height: h }}>
      <Paper width={w} height={h} />
      <RoundedRect x={1} y={1} width={w - 2} height={h - 2} r={3} style="stroke" strokeWidth={7} color="#8F8676" opacity={0.45}>
        <BlurMask blur={6} style="normal" />
      </RoundedRect>
      <Oval x={w * 0.1} y={h * 0.08} width={w * 0.5} height={h * 0.05} color="#FFFFFF" opacity={0.18}>
        <BlurMask blur={5} style="normal" />
      </Oval>
    </Canvas>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  sheet: { position: 'absolute', borderRadius: 3, overflow: 'hidden' },
  link: { position: 'absolute', alignSelf: 'center', minHeight: 44, minWidth: 88, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  doneWrap: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  doneBtn: { width: '100%', maxWidth: 280 },
  firstMorningWrap: { marginBottom: 8, alignItems: 'center' },
  flatSealChip: { shadowOpacity: 0, elevation: 0, borderBottomWidth: 2 },
  supporterHintLink: {
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  supporterHintText: {
    fontFamily: SANS,
    fontSize: 12.5,
    color: MONG_COLORS.woodDeep,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  moodCarryBox: {
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1.5,
    borderColor: MONG_COLORS.hanjiCardBorder,
    borderBottomWidth: 3.5,
    borderBottomColor: MONG_COLORS.hanjiCardLip,
    alignItems: 'center',
    gap: 6,
    maxWidth: 340,
  },
  moodCarryLine: {
    fontFamily: SERIF,
    fontSize: 13.5,
    lineHeight: 20,
    color: MONG_COLORS.inkPrimary,
    textAlign: 'center',
  },
  doneLink: { minHeight: 44, minWidth: 88, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  foldLink: { minHeight: 44, minWidth: 88, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center', alignSelf: 'center' },
  linkText: { fontFamily: SANS, fontSize: 14, color: PALETTE.day.textSub, textDecorationLine: 'underline' },
  btn: {
    position: 'absolute',
    bottom: 56,
    alignSelf: 'center',
    minHeight: 48,
    minWidth: 140,
    paddingHorizontal: 20,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(233,226,210,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(233,226,210,0.5)',
  },
  btnInline: { position: 'relative', bottom: 0, marginTop: 20, backgroundColor: 'rgba(43,42,40,0.06)', borderColor: 'rgba(43,42,40,0.25)' },
  btnText: { fontFamily: SANS, fontSize: 15, color: PALETTE.day.textSub, letterSpacing: 1 },
  card: { position: 'absolute', borderRadius: 3, overflow: 'hidden' },
  cardText: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  cardTextScroll: { width: '100%' },
  cardTextContent: { alignItems: 'center', paddingHorizontal: 16 },
  lineText: { marginTop: 0, textAlign: 'center', fontFamily: SERIF, fontSize: 16, lineHeight: 26, color: PALETTE.day.text, letterSpacing: track.serif(16) },
  /** 꿈 캡션(dreams-30days 3-2: text-sub, 명조) — 아침 문장보다 한 단계 옅고 작게 */
  caption: { marginBottom: 6, textAlign: 'center', fontFamily: SERIF, fontSize: 14, lineHeight: 22, color: PALETTE.day.textSub, letterSpacing: track.serif(14) },
  sub: { marginTop: 8, fontFamily: SANS, fontSize: 12, color: PALETTE.day.textSub },
});
