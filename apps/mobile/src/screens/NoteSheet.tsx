import { PALETTE, sim, type CardMongSpec, type MongLook } from '@mong/core';
import { inkChangeAvailable, useMongLook, useStrokeInks } from '../game/look';
import { displayName } from '../game/naming';
import { NameTag } from './NameTag';
import { useFeature } from '../features';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cardWords, morningLine, visibleCaption } from '../game/text';
import { LANGUAGE_NAMES, clockTime, dayName, t, type LanguagePref } from '../i18n';
import { DreamCard } from '../render/dreamCard/DreamCard';
import { DreamCardThumb, strokesForCard } from '../render/dreamCard/DreamCardThumb';
import { ShareBar, cardA11y, cardLabels, nightName } from './cardText';
import { HanjiPostcardButton } from './HanjiPostcardButton';
import type { Meta } from '../game/store';
import { useReduceMotion } from '../render/reduceMotion';
import { KText, track } from '../ui/type';
import { BottomSheet } from '../ui/BottomSheet';
import { SANS, SERIF } from './ui';
import { MONG_COLORS, TactileButton } from '../ui/v2';
import { recordPostcardShared, setMungsilVisitorsEnabled, useDayStudio } from '../dayStudio/dayStudioStore';

/**
 * 공방 노트(아트 7-2, D-08): 평범한 목록 UI. 앨범·설정(소리·진동·알림)·접근성·잠/아침 시각·오늘 상태 한 줄.
 * 시트·배경·제스처는 공통 BottomSheet(ui/BottomSheet): 배경은 제자리에서 페이드, 시트만 아래에서 올라오고(리뷰 U8) 손잡이·내용을 끌어 닫는다. 토글은 먹·한지 색 자체 컴포넌트(청록 금지).
 * 잠·아침 시각 변경은 sim setTimes 이벤트로 보낸다(검증·첫날 재계산은 sim).
 */
export function NoteSheet({
  visible,
  onClose,
  state,
  meta,
  now,
  saveError,
  onMeta,
  onNotif,
  mealNudge,
  onMealNudge,
  onTimes,
  onInkChange,
  onName,
  cloud,
  metrics,
  cardMongOf,
  onCrisis,
  onSupporter,
  onViewerOpenChange,
  onTagOpenChange,
  shareRestricted = false,
  isCardShareRestricted,
}: {
  /** 제한 세션 여부(중립 불리언: 한지 엽서 공유 버튼 노출 가드) */
  shareRestricted?: boolean;
  /** 카드별 한지 엽서 공유 제한 판정(중립 콜백: 밤 구간 포함 여부 판정) */
  isCardShareRestricted?: (card: sim.DreamCard) => boolean;
  /** K3 안전 바닥('이야기 나눌 곳', heart-grain 8-5): 노트를 열면 맨 위 첫 번째 초점에 둔다 */
  onCrisis?: () => void;
  /** 서포터 시트 진입(supporterStore 활성 + 가드 허용 시에만 전달) */
  onSupporter?: () => void;
  /** 지난 카드 크게 보기(어두운 전면 오버레이) 열림 여부 — 상태바 밝기 동기화용 */
  onViewerOpenChange?: (open: boolean) => void;
  /** 이름표(밝은 한지 전면 오버레이) 열림 여부 — 밤 수면 위 상태바 밝기 동기화용 */
  onTagOpenChange?: (open: boolean) => void;
  /**
   * v3 지난 꿈 카드의 몽망이(아침과 같은 차림 — 애도 날이면 사물 0·볕, 리뷰 M1). 카드마다 그 카드의 말로 판정한다(GameApp, core isGriefCard).
   * 없으면(v2) 지금 카드 그대로. 공유 줄(ShareBar)에는 넘기지 않는다(G4)
   */
  cardMongOf?: (card: sim.DreamCard) => CardMongSpec | undefined;
  visible: boolean;
  onClose: () => void;
  state: sim.State;
  meta: Meta;
  now: number;
  saveError: string | null;
  onMeta: (p: Partial<Meta>) => void;
  /** 알림 켬/끔(끄면 예약 취소, 켜면 권한 확인은 GameApp) */
  onNotif: (on: boolean) => void;
  /** V29 밥 알림 줄: on = 지금 켜짐(v3 세이브 nudgeOptIn), offer = 원격 mealNudgeOffer. 없으면(v2) 줄 없음. 제안이 숨겨져도 이미 켠 사람은 끌 수 있다 */
  mealNudge?: { on: boolean; offer: boolean };
  onMealNudge?: (on: boolean) => void;
  onTimes: (bedtimeLocalMin: number, morningLocalMin: number) => void;
  /** M1 '먹 바꾸기'(첫 밤 뒤, 새 획에만): 노트를 닫고 벼루 옆에 네 자루를 놓는다 */
  onInkChange?: () => void;
  /** M2 이름 짓기·바꾸기(플래그 naming): 노트를 닫고 이름 짓기 창을 연다. 없으면 이름 줄·이름표 줄을 그리지 않는다 */
  onName?: () => void;
  /** C12 맡겨 두기(플래그 cloud + 서버·로그인 포트): 노트를 닫고 맡겨 두기 시트를 연다. 없으면 절을 그리지 않는다 */
  cloud?: { state: 'on' | 'off' | 'paused' | 'attention'; open: () => void; /** C12f '서버에 맡긴 것 보기'(처리방침 12절 열람). 켜짐 기록일 때만 — 없으면 행을 그리지 않는다 */ view?: () => void; /** 바꾸기 전 몽망이로 되돌리기(30일, 리뷰 H1). 기한 날짜 표기·열기 */ revert: { until: string; expired: boolean; open: () => void } | null; /** '이 기기'를 골라 기기 칸(30일)에 따로 둔 몽망이들 다시 고르기 */ parked: { id: string; until: string; expired: boolean; open: () => void }[]; /** 확인하지 못한 지우기가 남았을 때 웹 삭제 안내(인장 코드) — 지워졌다는 확인 전까지 늘 남긴다 */ oldNote: string | null };
  /** C11 '이용 통계 보내기'(METRICS_SETTING_CONNECTED일 때만 GameApp이 넘긴다): 노트를 닫고 통계 시트를 연다. 없으면 절을 그리지 않는다 */
  metrics?: { on: boolean; open: () => void };
}) {
  const look = useMongLook(state);
  const dayStudio = useDayStudio();
  const inkFlag = useFeature('inkChoice');
  const namingFlag = useFeature('naming');
  const { width } = useWindowDimensions();
  const [viewing, setViewing] = useState<number | null>(null);
  const [tagOpen, setTagOpen] = useState(false);
  const strokeInks = useStrokeInks(state);
  const announcedSaveErr = useRef<string | null>(null);
  useEffect(() => {
    if (!visible) {
      setViewing(null);
      setTagOpen(false);
    }
  }, [visible]);
  const viewerOpen = visible && viewing !== null;
  const tagShown = visible && tagOpen;
  useEffect(() => {
    onViewerOpenChange?.(viewerOpen);
    return () => onViewerOpenChange?.(false);
  }, [viewerOpen, onViewerOpenChange]);
  useEffect(() => {
    onTagOpenChange?.(tagShown);
    return () => onTagOpenChange?.(false);
  }, [tagShown, onTagOpenChange]);
  // iOS VoiceOver는 accessibilityLiveRegion(Android 전용)을 읽지 않는다 → 저장 오류가 새로 뜰 때 1회 읽어 준다
  useEffect(() => {
    if (!visible || saveError === null) {
      announcedSaveErr.current = null;
      return;
    }
    if (Platform.OS === 'ios' && announcedSaveErr.current !== saveError) {
      announcedSaveErr.current = saveError;
      AccessibilityInfo.announceForAccessibility(t('note.saveError'));
    }
  }, [visible, saveError]);
  const myName = displayName(state);
  const viewerCard = viewing !== null ? state.cards[viewing] : undefined;
  const viewer = viewerCard ? <CardViewer card={viewerCard} strokes={state.strokes} look={look} owner={state} nowMs={now} restricted={isCardShareRestricted ? isCardShareRestricted(viewerCard) : shareRestricted} mong={cardMongOf?.(viewerCard)} onClose={() => setViewing(null)} /> : null;
  const s = meta.sound;
  const dry = sim.dryness(state, now);
  const status = [
    dayName(state.dayIndex),
    state.phase === 'asleep' ? t('note.asleep') : t('note.awake'),
    state.ledger.strokeUsed ? t('note.strokeUsed') : t('note.strokeLeft'),
    dry > 0 ? t('note.dry') : t('note.wet'),
  ].join(' · ');
  const shift = (m: number, d: number) => (m + d + 1440) % 1440;
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('note.title')}
      theme="day"
      contentContainerStyle={{ paddingBottom: 24 }}
      testID="note"
      overlay={
        viewer || tagOpen ? (
          <>
            {viewer}
            {tagOpen && <NameTag state={state} name={myName} look={look} strokeInks={strokeInks} onClose={() => setTagOpen(false)} />}
          </>
        ) : null
      }
      onOverlayBack={() => (tagOpen ? setTagOpen(false) : setViewing(null))}
    >
      {onCrisis && (
        <Pressable style={styles.row} onPress={onCrisis} accessibilityRole="button" accessibilityLabel={t('note.crisis.a11y')} testID="note-crisis">
          <KText style={styles.rowText}>{t('note.crisis')}</KText>
          <KText style={styles.chevron} importantForAccessibility="no">{'>'}</KText>
        </Pressable>
      )}
      <KText style={styles.section} serif="title">{t('note.today')}</KText>
      <KText style={styles.status}>{status}</KText>
      {saveError !== null && (
        <KText style={[styles.status, { color: PALETTE.day.accent, marginTop: 6 }]} accessibilityRole="alert" accessibilityLiveRegion="polite" testID="note-save-error">
          {t('note.saveError')}
        </KText>
      )}
      {onName && (
        <>
          <Pressable style={styles.row} onPress={() => setTagOpen(true)} accessibilityRole="button" accessibilityLabel={t('note.tag.a11y')} testID="note-tag">
            <KText style={styles.rowText}>{t('note.tag')}</KText>
          </Pressable>
          <Pressable style={styles.row} onPress={onName} accessibilityRole="button" accessibilityLabel={myName ? t('note.rename', { name: myName }) : t('note.name')} testID="note-name">
            <KText style={styles.rowText}>{myName ? t('note.rename', { name: myName }) : t('note.name')}</KText>
          </Pressable>
        </>
      )}
      {onInkChange && state.phase === 'awake' && inkChangeAvailable(state, inkFlag) && (
        <Pressable style={styles.row} onPress={onInkChange} accessibilityRole="button" accessibilityLabel={t('note.inkChange.a11y')} testID="note-ink-change">
          <KText style={styles.rowText}>{t('note.inkChange')}</KText>
        </Pressable>
      )}

      <KText style={styles.section} serif="title">{t('note.soundSection')}</KText>
      <Row label={t('note.sound')} value={s.soundEnabled} onChange={(v) => onMeta({ sound: { ...s, soundEnabled: v } })} />
      <Row label={t('note.haptics')} value={s.hapticsEnabled} onChange={(v) => onMeta({ sound: { ...s, hapticsEnabled: v } })} />

      <KText style={styles.section} serif="title">{t('note.notifSection')}</KText>
      <Row label={t('note.notif')} value={meta.notifEnabled} onChange={onNotif} />
      {mealNudge && onMealNudge && (mealNudge.offer || mealNudge.on) && <Row label={t('note.mealNudge')} value={mealNudge.on} onChange={onMealNudge} />}

      <KText style={styles.section} serif="title">{t('note.timesSection')}</KText>
      <Stepper label={t('note.bedtime')} value={clockTime(state.bedtimeLocalMin)} onMinus={() => onTimes(shift(state.bedtimeLocalMin, -30), state.morningLocalMin)} onPlus={() => onTimes(shift(state.bedtimeLocalMin, 30), state.morningLocalMin)} />
      <Stepper label={t('note.morning')} value={clockTime(state.morningLocalMin)} onMinus={() => onTimes(state.bedtimeLocalMin, shift(state.morningLocalMin, -30))} onPlus={() => onTimes(state.bedtimeLocalMin, shift(state.morningLocalMin, 30))} />

      <KText style={styles.section} serif="title">{t('note.visitorsSection')}</KText>
      <Row label={t('note.visitorsToggle')} value={dayStudio.visitors.enabled} onChange={setMungsilVisitorsEnabled} />
      <KText style={styles.subHint}>{t('note.visitorsSub')}</KText>

      {onSupporter && (
        <View style={styles.supporterWrap}>
          <TactileButton
            label={t('note.supporterRow')}
            tier="secondary"
            onPress={onSupporter}
            testID="note-supporter-btn"
          />
        </View>
      )}

      <KText style={styles.section} serif="title">{t('note.a11ySection')}</KText>
      <Row label={t('note.listView')} value={meta.listView} onChange={(v) => onMeta({ listView: v })} />
      <Row label={t('note.assistStroke')} value={meta.assistStroke} onChange={(v) => onMeta({ assistStroke: v })} />

      {cloud && (
        <>
          <KText style={styles.section} serif="title">{t('note.cloudSection')}</KText>
          <Pressable style={[styles.row, styles.rowWrap]} onPress={cloud.open} accessibilityRole="button" accessibilityLabel={t('note.cloud.a11y', { state: t(`note.cloud.${cloud.state}`) })} testID="note-cloud">
            <KText style={styles.rowText}>{t('note.cloud')}</KText>
            <KText style={[styles.rowText, styles.rowValue]}>{t(`note.cloud.${cloud.state}`)}</KText>
          </Pressable>
          {cloud.view && (
            <Pressable style={[styles.row, styles.rowWrap]} onPress={cloud.view} accessibilityRole="button" accessibilityLabel={t('note.cloud.view.a11y')} testID="note-cloud-view">
              <KText style={styles.rowText}>{t('note.cloud.view')}</KText>
            </Pressable>
          )}
          {cloud.oldNote !== null && (
            <KText style={[styles.status, { marginTop: 6 }]} testID="note-cloud-old">
              {t('note.cloud.oldWeb', { code: cloud.oldNote })}
            </KText>
          )}
          {cloud.parked.map((p, i) => (
            <Pressable key={p.id} style={[styles.row, styles.rowWrap]} onPress={p.open} accessibilityRole="button" accessibilityLabel={p.expired ? t('note.cloud.parked.a11yExpired') : t('note.cloud.parked.a11y', { date: p.until })} testID={i === 0 ? 'note-cloud-parked' : `note-cloud-parked-${i}`}>
              <KText style={styles.rowText}>{t('note.cloud.parked')}</KText>
              <KText style={[styles.rowText, styles.rowValue]}>{p.expired ? t('note.cloud.expired') : t('note.cloud.revert.until', { date: p.until })}</KText>
            </Pressable>
          ))}
          {cloud.revert && (
            <Pressable style={[styles.row, styles.rowWrap]} onPress={cloud.revert.open} accessibilityRole="button" accessibilityLabel={cloud.revert.expired ? t('note.cloud.revert.a11yExpired') : t('note.cloud.revert.a11y', { date: cloud.revert.until })} testID="note-cloud-revert">
              <KText style={styles.rowText}>{t('note.cloud.revert')}</KText>
              <KText style={[styles.rowText, styles.rowValue]}>{cloud.revert.expired ? t('note.cloud.expired') : t('note.cloud.revert.until', { date: cloud.revert.until })}</KText>
            </Pressable>
          )}
        </>
      )}

      {metrics && (
        <>
          <KText style={styles.section} serif="title">{t('note.metricsSection')}</KText>
          <Pressable style={[styles.row, styles.rowWrap]} onPress={metrics.open} accessibilityRole="button" accessibilityLabel={t('note.metrics.a11y', { state: t(metrics.on ? 'note.metrics.on' : 'note.metrics.off') })} testID="note-metrics">
            <KText style={styles.rowText}>{t('note.metrics')}</KText>
            <KText style={[styles.rowText, styles.rowValue]}>{t(metrics.on ? 'note.metrics.on' : 'note.metrics.off')}</KText>
          </Pressable>
        </>
      )}

      <KText style={styles.section} serif="title">{t('note.langSection')}</KText>
      <LangPicker value={meta.lang} onChange={(lang) => onMeta({ lang })} />

      <KText style={styles.section} serif="title">{t('note.cards', { n: state.cards.length })}</KText>
      {state.cards.length === 0 && <KText style={styles.status}>{t('note.cardsEmpty')}</KText>}
      <Album cards={state.cards} strokes={state.strokes} width={width} onOpen={setViewing} look={look} sealSeed={namingFlag ? state.birth.sealSeed : undefined} cardMongOf={cardMongOf} />

      <View style={styles.aiCard} testID="note-ai-disclosure">
        <KText style={styles.aiTitle} serif="title">{t('note.aiSection')}</KText>
        <KText style={styles.aiBody}>{t('note.aiBody')}</KText>
      </View>
    </BottomSheet>
  );
}

/** 지난 카드 한 장의 글(아침 문장은 sim이 카드와 함께 보관하지 않아 관찰 문장으로 다시 만든다) */
function pastLine(c: sim.DreamCard): string {
  return morningLine({ kind: 'observation', axis: null, keys: [] }, c);
}

/** 인화 카드 앨범(도감 역할, 아트 7-2): 3열 썸네일. 썸네일은 저해상도 오프스크린 캐시(DreamCardThumb) */
function Album({ cards, strokes, width, onOpen, look, sealSeed, cardMongOf }: { cards: sim.DreamCard[]; strokes: sim.Stroke[]; width: number; onOpen: (i: number) => void; look: MongLook; /** M2 그 아이의 인장(naming 켬) */ sealSeed?: number; /** v3 썸네일도 아침·크게 보기와 같은 차림(확인 리뷰 중간 1 — G1·G5). 값은 고정 객체라 렌더마다 불러도 다시 찍지 않는다 */ cardMongOf?: (card: sim.DreamCard) => CardMongSpec | undefined }) {
  const cols = width < 360 ? 2 : 3;
  const gap = 12;
  const tw = Math.floor((Math.min(width, 560) - 40 - gap * (cols - 1)) / cols);
  // 최근 카드가 앞. 카드별 획 목록은 한 번만 자른다(썸네일 캐시 키가 흔들리지 않게)
  const items = useMemo(() => cards.map((c, i) => ({ c, i, strokes: strokesForCard(strokes, c) })).reverse(), [cards, strokes]);
  return (
    <View style={[styles.album, { gap }]}>
      {items.map(({ c, i, strokes: st }) => (
        <Pressable key={i} onPress={() => onOpen(i)} style={{ width: tw }} accessibilityRole="button" accessibilityLabel={t('note.thumb.a11y', { card: cardA11y(c, pastLine(c), [], cardMongOf?.(c)) })} testID={`album-${i}`}>
          <DreamCardThumb card={c} strokes={st} width={tw} look={look} sealSeed={sealSeed} mong={cardMongOf?.(c)} />
          <KText style={styles.thumbText} numberOfLines={2} importantForAccessibility="no">
            {t(c.nightsMerged > 1 ? 'note.thumb.long' : 'note.thumb', { night: nightName(c), motif: cardWords(c, cardMongOf?.(c)).motif })}
          </KText>
        </Pressable>
      ))}
    </View>
  );
}

/** 지난 카드 크게 다시 보기(앨범 위에 겹침). 카드 그림은 아침 화면과 같은 DreamCard */
function CardViewer({ card, strokes, onClose, look, owner, nowMs, restricted = false, mong }: { card: sim.DreamCard; strokes: sim.Stroke[]; onClose: () => void; look: MongLook; owner: sim.State; nowMs: number; restricted?: boolean; mong?: CardMongSpec }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const w = Math.max(160, Math.min(width - 40, 380, (height - insets.top - insets.bottom - 150) / 1.25));
  const st = useMemo(() => strokesForCard(strokes, card), [strokes, card]);
  const line = pastLine(card);
  // 꿈 캡션(dreams-30days 3-2 '공방 노트 카드 보기'). '처음 꾼 꿈'은 노트에 남기지 않는다(1-7)
  const dreamOn = useFeature('dreamContent');
  const moonOn = useFeature('moonNight');
  const caption = visibleCaption(card, { dream: dreamOn, moon: moonOn });
  // M2: 앱 안 카드는 이름(공개 설정과 무관), 낙관은 그 아이의 인장. 공유는 ShareBar가 공유 이름으로 다시 쓴다
  const namingOn = useFeature('naming');
  const labels = cardLabels(card, line, displayName(owner));
  const sealSeed = namingOn ? owner.birth.sealSeed : undefined;
  return (
    <View style={[StyleSheet.absoluteFill, styles.viewer]} accessibilityViewIsModal onAccessibilityEscape={onClose} testID="card-viewer">
      <ScrollView
        style={styles.viewerScroll}
        contentContainerStyle={[styles.viewerContent, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}
        bounces={false}
        showsVerticalScrollIndicator={false}
        testID="card-viewer-scroll"
      >
        <DreamCard card={card} strokes={st} labels={labels} width={w} a11yLabel={cardA11y(card, line, [caption], mong)} look={look} sealSeed={sealSeed} mong={mong} />
        {/* v3 바탕 카드는 카드 위 문장을 그리지 않는다(몸·땅 무대와 겹침) → 아침 화면처럼 카드 아래에 단다. 스크린리더는 카드 설명에서 읽는다 */}
        {mong?.bg && (
          <KText style={[styles.viewerLine, { maxWidth: w }]} maxFontSizeMultiplier={1.5} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden testID="viewer-line">
            {line}
          </KText>
        )}
        {caption && (
          <KText style={[styles.viewerCaption, { maxWidth: w }]} maxFontSizeMultiplier={1.5} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden testID="viewer-caption">
            {caption}
          </KText>
        )}
        <View style={styles.viewerActions}>
          <ShareBar dark input={{ card, strokes: st, labels, look, sealSeed }} owner={owner} />
          <HanjiPostcardButton
            dark
            input={{ card, strokes: st, labels, look, sealSeed }}
            owner={owner}
            motifTitle={cardWords(card, mong).motif}
            poeticLine={line}
            cardsCount={owner.cards.length}
            nowMs={nowMs}
            tzOffsetMin={owner.clock.tzOffsetMin}
            restricted={restricted}
            onShared={() => recordPostcardShared()}
          />
          <Pressable onPress={onClose} style={styles.viewerClose} accessibilityRole="button" accessibilityLabel={t('note.viewer.back.a11y')} testID="viewer-close">
            <KText style={[styles.closeText, { color: PALETTE.night.text, textDecorationLine: 'underline' }]}>{t('note.viewer.back')}</KText>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

/** 먹·한지 토글: 켜짐 = 먹색 바탕 + 한지색 알, 꺼짐 = 한지 바탕 + 담묵 테 */
export function InkToggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const rm = useReduceMotion();
  const k = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    k.value = withTiming(value ? 1 : 0, { duration: rm ? 0 : 180 });
  }, [value, rm, k]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: 3 + k.value * 20 }] }));
  const track_ = useAnimatedStyle(() => ({ backgroundColor: k.value > 0.5 ? PALETTE.day.text : PALETTE.day.bgShade }));
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      hitSlop={8}
      style={styles.toggleHit}
    >
      <Animated.View style={[styles.toggle, track_]}>
        <Animated.View style={[styles.knob, knob, { backgroundColor: value ? PALETTE.day.bg : PALETTE.day.textSub }]} />
      </Animated.View>
    </Pressable>
  );
}

function Row({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <KText style={styles.rowText}>{label}</KText>
      <InkToggle value={value} onChange={onChange} label={label} />
    </View>
  );
}

/** 언어 고르기(D-17): 기기 따름 / 한국어 / English. 라디오 묶음 — 언어 이름은 늘 그 언어 글자로 */
function LangPicker({ value, onChange }: { value: LanguagePref; onChange: (v: LanguagePref) => void }) {
  const opts: { v: LanguagePref; label: string }[] = [
    { v: 'system', label: t('note.lang.system') },
    { v: 'ko', label: LANGUAGE_NAMES.ko },
    { v: 'en', label: LANGUAGE_NAMES.en },
  ];
  return (
    <View accessibilityRole="radiogroup">
      {opts.map((o) => {
        const on = o.v === value;
        return (
          <Pressable key={o.v} onPress={() => onChange(o.v)} style={styles.row} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={o.label} testID={`lang-${o.v}`}>
            <KText style={styles.rowText}>{o.label}</KText>
            <View style={[styles.radio, on && styles.radioOn]}>{on && <View style={styles.radioDot} />}</View>
          </Pressable>
        );
      })}
    </View>
  );
}

function Stepper({ label, value, onMinus, onPlus }: { label: string; value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={[styles.row, styles.rowWrap]}>
      <KText style={styles.rowText}>{label}</KText>
      {/* 글자 200%·영어 12시간제에서 한 줄에 안 들어가면 조절 묶음이 다음 줄 오른쪽으로 내려간다(i18n-v1 캡처) */}
      <View style={styles.stepGroup}>
        <Pressable onPress={onMinus} style={styles.step} accessibilityRole="button" accessibilityLabel={t('note.earlier.a11y', { label })}>
          <KText style={styles.stepText}>{t('note.earlier')}</KText>
        </Pressable>
        <KText style={[styles.rowText, styles.time]}>{value}</KText>
        <Pressable onPress={onPlus} style={styles.step} accessibilityRole="button" accessibilityLabel={t('note.later.a11y', { label })}>
          <KText style={styles.stepText}>{t('note.later')}</KText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  closeText: { fontFamily: SANS, fontSize: 15, color: PALETTE.day.textSub },
  section: { marginTop: 20, marginBottom: 2, fontFamily: SERIF, fontSize: 14, color: PALETTE.day.textSub, letterSpacing: track.serif(14) },
  status: { fontFamily: SANS, fontSize: 15, color: PALETTE.day.text, lineHeight: 22 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: PALETTE.day.wash },
  rowText: { fontFamily: SANS, fontSize: 15, color: PALETTE.day.text, flexShrink: 1 },
  rowWrap: { flexWrap: 'wrap' },
  rowValue: { color: PALETTE.day.textSub, textAlign: 'right' },
  chevron: { fontFamily: SANS, fontSize: 18, color: MONG_COLORS.inkSecondary, paddingLeft: 4 },
  stepGroup: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', marginLeft: 'auto', maxWidth: '100%', gap: 6 },
  time: { minWidth: 88, textAlign: 'center', fontVariant: ['tabular-nums'] },
  step: {
    minWidth: 52,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: 11,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1.5,
    borderColor: MONG_COLORS.hanjiCardBorder,
    borderBottomWidth: 3,
    borderBottomColor: MONG_COLORS.hanjiCardLip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontFamily: SANS, fontSize: 12.5, fontWeight: '700', color: MONG_COLORS.inkPrimary },
  toggleHit: { minHeight: 44, justifyContent: 'center' },
  subHint: { fontFamily: SANS, fontSize: 12, lineHeight: 17, color: MONG_COLORS.inkSecondary, marginTop: 6, marginBottom: 8 },
  supporterWrap: { marginTop: 12 },
  aiCard: {
    marginTop: 22,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: MONG_COLORS.hanjiWarmTint,
    borderWidth: 1.5,
    borderColor: MONG_COLORS.hanjiCardBorder,
    borderBottomWidth: 3,
    borderBottomColor: MONG_COLORS.hanjiCardLip,
    gap: 5,
  },
  aiTitle: { fontFamily: SERIF, fontSize: 13, color: MONG_COLORS.woodDeep },
  aiBody: { fontFamily: SANS, fontSize: 11.5, lineHeight: 18, color: MONG_COLORS.inkSecondary },
  album: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  thumbText: { marginTop: 6, fontFamily: SANS, fontSize: 12, lineHeight: 16, color: PALETTE.day.textSub },
  viewer: { backgroundColor: 'rgba(12,16,29,0.96)' },
  viewerScroll: { flex: 1 },
  viewerContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  viewerActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 8, maxWidth: '100%' },
  viewerLine: { marginTop: 12, textAlign: 'center', fontFamily: SERIF, fontSize: 15, lineHeight: 23, color: PALETTE.night.text, letterSpacing: track.serif(15) },
  viewerCaption: { marginTop: 12, textAlign: 'center', fontFamily: SERIF, fontSize: 14, lineHeight: 22, color: PALETTE.night.textSub, letterSpacing: track.serif(14) },
  viewerClose: { minHeight: 44, minWidth: 88, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: MONG_COLORS.hanjiCardBorder,
    borderBottomWidth: 3,
    borderBottomColor: MONG_COLORS.hanjiCardLip,
    justifyContent: 'center',
  },
  knob: { width: 19, height: 19, borderRadius: 10 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: PALETTE.day.textSub, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  radioOn: { borderColor: PALETTE.day.text },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: PALETTE.day.text },
});
