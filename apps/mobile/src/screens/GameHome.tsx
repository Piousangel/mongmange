import { Canvas, Circle, Group, Path, Rect, Shader } from '@shopify/react-native-skia';
import { BASE_LOOK, COMB_REST, EYE, PALETTE, bodyScaleOf, grammarOf, sim, type MongLook, type v3 as core3 } from '@mong/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, cancelAnimation, runOnJS, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PARAMS, clamp01, clock, ease, easeOut } from '../render/clock';
import { reduceMotion, useSyncReduceMotion } from '../render/reduceMotion';
import { lockShape, petResponse } from '../render/shapeLock';
import { habitCueAt, restLean } from '../render/habit';
import { NO_GAZE, gazeOffset, type Gaze } from '../render/gaze';
import { blinkAt, breathAt, wobble } from '../render/idle';
import { Mongmangi, REST_FRAME, type BodyFrame } from '../render/Mongmangi';
import { tideFx } from '../render/shaders';
import { SEAL_GLYPH, dayName, nightName, t, wakeClock } from '../i18n';
import { useLocale } from '../i18n/react';
import { KText, track, useFontScale } from '../ui/type';
import { NightRings, NightWater } from './HomeScreen';
import { ObjectIcons, Paper, SANS, SERIF, VerticalTitle, inkPool, layout, styles as ui } from './ui';
import { InkList, InkSticks, KeptStick } from './InkSticks';
import { NameTitle } from './NameTitle';
import { inkPickerOpen } from '../game/look';
import { BUSY_RUN_MS, busyDropPath } from '../render/busyTurn';
import { CUE, DRINK_MS, NO_CUE, answerDt, answerPose, drinks, skipCue, type CueValue } from '../render/answer';
import { homeBrushField, homeMarkAlpha } from '../render/brushMotion';
import { microAliveAt } from '../render/microAlive';
import type { SlidePlan } from '../game/mealDrop';
import { ITEM_DOT } from './V3Sheets';
import { nightLineTop, nightToastTop } from './screenA11yLayout';
import { CAPTION_FADE_MS, CAPTION_HOLD_MS, NIGHT_TITLE_K, inkstoneA11yActions, inkstoneGesture, nightTitleChange, v3HomeTitle } from '../game/v3Flow';
import { sound } from '../audio/sound';
import { MUNGSIL_FRIENDS, getStudyPropSource, type PlushPoseId } from '../assets/plushRegistry';
import {
  MOOD_META,
  MOOD_ORDER,
  kstEpochDay,
  pickMoodBridgeById,
  pickSnackOrPetReaction,
  pickTodayCareRoutines,
  pickTodayMungsilVisit,
  resolveTodayMungsilFriend,
  studyTimeSlotKst,
  type MongMoodId,
  type MongSnackOrPetAction,
} from '../content/daytimeContent';
import {
  completeDayCareRoutine,
  dismissFirst60Guide,
  ensureTodayAssignedFriend,
  giveDaySnack,
  recordDayPet,
  selectDayMoodInk,
  useDayStudio,
} from '../dayStudio/dayStudioStore';
import { NightRadialGlow } from '../render/NightAmbientSkia';
import { MungsilFriendPlush, PlushMongmangi } from '../render/PlushMongmangi';
import { CraftDock, HanjiCard, MONG_COLORS, MoodChip, SealChip, triggerTactileHaptic } from '../ui/v2';
import { DayStudyHero } from './day/DayStudyHero';

const TIDE_NORMAL_MS = 2400;
const TIDE_RM_MS = 400;
const HOLD_MIN_MS = sim.LEDGER.holdMinMs;

export interface HomeActions {
  onBrush: () => void;
  /** 붓이 막혀 있을 때(오늘 이미 그음) — 긋기 모드에 들어가지 않는다(리뷰 U5) */
  onBrushBlocked: () => void;
  onGrindStart: () => void;
  onGrindEnd: (ms: number) => void;
  onSleep: () => void;
  /** 몽망이 탭(holdMs < holdMinMs) 또는 문지르기. moveSpeed = 누르는 동안 미세 이동 W/s(리뷰 C5) */
  onPet: (x: number, y: number, holdMs: number, moveSpeed: number) => void;
  onRubStart: () => void;
  onPaper: (x: number, y: number) => void;
  onNote: () => void;
  /** M1 먹 고르기: 네 자루 중 하나를 집음 */
  onChooseInk?: (ink: sim.InkId) => void;
  /** 먹 자루를 길게 누름 = 이름 한 줄 */
  onInkName?: (ink: sim.InkId) => void;
}

/** 새 컨셉 v3 홈(플래그 conceptV3): 'n번째 밤' 제목, 먹 양, 마시고 대답, 벼루 탭 = 벼루 시트 */
export interface V3Home {
  /** 애도 날(그날 꿈 카드 차림이 애도 — GameApp homeMournOf, 아침 카드와 같은 소스): 감 먹색 · 꼬리 T3 정지 · 고임 엷게(README 7절) */
  mourn?: boolean;
  /** V6a 마음 벡터가 낸 값(core heartLookOfState): 정지 빗 기울기 · 고임 먹 기미 · 버릇 가족. 없으면 기본 자세 */
  heart?: { lean: number; tint: string | null; habit: core3.FamilyId | null };
  /** 1~28 */
  night: number;
  /** 이레 밤(7·14·21·28)이면 그 이레 번호 */
  ire: number | null;
  complete: boolean;
  /** 먹 양 0~6 */
  ink: number;
  /** 대답 신호(key가 바뀔 때마다 한 번) */
  cue: (Omit<CueValue, 'at'> & { key: number }) | null;
  /** 벼루 탭(8pt 미만·300ms 미만) */
  onInkstoneTap: () => void;
  /** 스크린리더 벼루 동작: 한 숟갈 주기·작은 것 주기(시트를 열지 않고 바로) */
  onInkstoneFeed: (kind: 'meal' | 'treat') => void;
  /** 스크린리더 두 번 탭·목록 보기 = 먹 갈기(길게 누르기 대신, 리뷰 H1) */
  onGrindA11y: () => void;
  /** M4 정 자막 한 줄(관찰자 3인칭, 화면 아래 자막 띠 — 1.6초 뒤 흐려짐). key가 바뀔 때마다 한 번. null = 없음 */
  caption?: { text: string; key: number } | null;
  /**
   * I-230 밥 끌기: 놓은 자리로 몽망이가 가로로만 옮겨 앉았다가 돌아온다(key가 바뀔 때마다 한 번, 저장 0). x·y = 놓은 창 좌표(한지에 남는 점 자리).
   * 몸 모양·크기는 그대로 — 움직임은 자리(ox)뿐. 모션 줄이기(mode 'fade')는 옅어졌다 나타나며 옮겨 앉는다
   */
  mealSlide?: ({ key: number; x: number; y: number; item: core3.PantryItem } & SlidePlan) | null;
}
/** 첫 30초 뒤 사물이 차례로 나온다(아트 11절, 리뷰 U6): 'first' = 첫 획 전(붓만), 'all' = 그 뒤 */
export type RevealStage = 'first' | 'all';

/**
 * 낮 홈 ↔ 밤(앱 흐름판). 보이는 것은 모두 sim 상태에서 읽는다: 획 = state.strokes, 낮/밤 = state.phase,
 * 붓 = sim.strokeBlock, 벼루 먹물 = sim.grindLevel, 연적 졸림 = sim.canPutToSleep. 규칙 판정은 sim이 한다.
 */
export function GameHome({
  state,
  now,
  actions,
  line,
  listView,
  soothe,
  reveal,
  animateReveal,
  look: mong = BASE_LOOK,
  inkChoice = false,
  inkChanging = false,
  strokeInks,
  naming = null,
  v3 = null,
  gentleNote = null,
  quietActive = false,
  releasing = false,
  dayStudio = null,
}: {
  dayStudio?: {
    onOpenCare: () => void;
    onOpenMood: () => void;
    onOpenWalk: () => void;
    showVisitors: boolean;
    nightIsolated: boolean;
    moodHint?: { moodLabel: string; whisper: string } | null;
  } | null;
  state: sim.State;
  now: number;
  actions: HomeActions;
  /** 잠깐 보이는 한 줄(안내·반응). 빈 문자열이면 없음 */
  line: string;
  listView: boolean;
  /** 첫 밤 안심 문구를 보일까(systems 3.7) */
  soothe: boolean;
  reveal: RevealStage;
  /** 이 단계에 처음 들어왔으면 차례로 나타나는 연출 */
  animateReveal: boolean;
  /** M1 그 아이(체형·빗 모양·고른 먹). 없으면 기본형 */
  look?: MongLook;
  /** M1 먹 고르기 플래그 */
  inkChoice?: boolean;
  /** 공방 노트 '먹 바꾸기'로 네 자루를 연 상태(첫 밤 뒤, 새 획에만) */
  inkChanging?: boolean;
  /** 획마다 먹(useStrokeInks) */
  strokeInks?: readonly (sim.InkId | null)[];
  /**
   * M2 이름(플래그 naming). 있으면 세로 제목이 부르기 단추가 된다. name = 지은 이름(null = 아직),
   * onCall = 대답 종류(core callReply)를 돌려준다 — 고개 돌림은 늘, 가락이면 빗 튕김(+120ms)
   */
  naming?: { name: string | null; onCall: () => 'turn' | 'melody' } | null;
  v3?: V3Home | null;
  /** 무죄책감 계절·달 위상·누적 만남 붓끝 한 줄(조용한 낮 홈 보조 인사) */
  gentleNote?: string | null;
  /** M4 72h 조용한 구간 활성 여부(마이크로 생명감 비간섭 가드) */
  quietActive?: boolean;
  /** V8 연적 2초 풀림 구간 활성 여부(마이크로 생명감 비간섭 가드) */
  releasing?: boolean;
}) {
  const { width, height } = useWindowDimensions();
  useSyncReduceMotion();
  const insets = useSafeAreaInsets();
  const fs = useFontScale();
  const L = layout(width, height);
  const asleep = state.phase === 'asleep';
  const records = state.strokes;
  const grammar = useMemo(() => grammarOf(PARAMS.grammar), []);
  // v3: 몸 핵 크기 고정(획 수 무관 — Q1 '몸 크기·모양은 바뀌지 않음'), v2: 획 수로 자람(core coreScale)
  const s = bodyScaleOf(records.length, !!v3);
  const ox = L.cx;
  // 목록으로 보기: 버튼 목록이 길어지면(글자 200%·영어) 몽망이가 목록 위로 비켜 앉는다(리뷰 P1-3, 320×568에서 첫 버튼을 덮었음)
  const [listTop, setListTop] = useState<number | null>(null);
  const baseOy = L.oyFor(s, mong.shape.core.h);
  const bodyBottom = baseOy + 0.75 * s * L.wpx;
  const lift = listView && !asleep && listTop !== null ? Math.max(0, bodyBottom + 14 - listTop) : 0;
  const oy = Math.max(insets.top + height * 0.2, baseOy - lift);

  // 조수: 마운트 때 이미 자고 있으면 다 찬 상태, 낮 → 밤으로 바뀌면 그때부터 2400ms
  const tideAt = useSharedValue(asleep ? -1e9 : 1e12);
  const nightAt = useSharedValue(asleep ? clock.value : 1e12);
  // I-230: 몸 중심의 가로 오프셋 공유값 하나(frame·시선·방울·몸 누르는 칸이 같이 따라간다) + 모션 줄이기용 몸 농도
  const slide = useSharedValue(0);
  const bodyInk = useSharedValue(1);
  const wasAsleep = useRef(asleep);
  useEffect(() => {
    if (asleep) {
      cancelAnimation(slide);
      cancelAnimation(bodyInk);
      slide.value = 0;
      bodyInk.value = 1;
    }
  }, [asleep, slide, bodyInk]);
  useEffect(() => {
    if (asleep && !wasAsleep.current) {
      tideAt.value = clock.value;
      nightAt.value = 1e12;
    }
    if (!asleep) {
      tideAt.value = 1e12;
      nightAt.value = 1e12;
    }
    wasAsleep.current = asleep;
  }, [asleep, tideAt, nightAt]);

  const gaze = useSharedValue<Gaze>(NO_GAZE);
  const petAt = useSharedValue(-1e9);
  const shakeAt = useSharedValue(-1e9);
  const rubbing = useSharedValue(0);
  const ripple = useSharedValue({ x: 0, y: 0, at: -1e9 });
  const mountAt = useSharedValue(animateReveal ? clock.value : -1e9);
  // 첫날 먹을 고른 순간(다시 스밈 번짐). 첫 밤 뒤 바꾸기는 새 획에만이라 번짐 없음
  const soakAt = useSharedValue(-1e9);
  // M2 부르기 대답의 빗 튕김 시각(가락일 때만)
  const flickAt = useSharedValue(-1e9);
  // 붓 꼬리 T1(반가움, 캐릭터 정본 v2 몸만): 홈에 들어올 때(앱 열기) 한 번 — 이름 부르기 대답·반가운 반김에서도 다시 세운다(render/brushMotion)
  const enterAt = useSharedValue(clock.value);
  const brushOn = !!mong.shape.char2;
  const mournHome = !!v3?.mourn;
  const heartLean = v3?.heart?.lean ?? 0;
  const heartHabit = mournHome ? null : (v3?.heart?.habit ?? null);
  const heartTint = mournHome ? undefined : (v3?.heart?.tint ?? undefined);
  // v3 마시고 대답(V7 최소판): 신호가 올 때마다 시작 시각을 잡는다
  const cue = useSharedValue<CueValue>(NO_CUE);
  const feedAt = useSharedValue(-1e9);
  const quietSV = useSharedValue(quietActive);
  const releasingSV = useSharedValue(releasing);
  useEffect(() => {
    quietSV.value = quietActive;
  }, [quietActive, quietSV]);
  useEffect(() => {
    releasingSV.value = releasing;
  }, [releasing, releasingSV]);
  const cueKey = v3?.cue?.key ?? -1;
  useEffect(() => {
    const c = v3?.cue;
    if (c) {
      const at = clock.value;
      cue.value = { ...c, at };
      if (c.kind === CUE.meal || c.kind === CUE.mealBow || c.kind === CUE.treat) feedAt.value = at;
    }
  }, [cueKey]); // eslint-disable-line react-hooks/exhaustive-deps -- key가 바뀔 때만 한 번(같은 신호로 다시 그릴 때 재생하지 않는다)
  // R9: 대답이 도는 동안 화면(종이·몽망이)을 탭하면 남은 연출을 짧게 마친다 — 연출만, 상태·소리·진동은 그대로(진동 0)
  const skipAnswer = () => {
    cue.value = skipCue(cue.value, clock.value);
  };
  const soakKey = state.dayIndex === 0 && state.ink.id !== null && !state.ink.seeded ? `${state.ink.id}|${state.ink.chosenAt}` : '';
  const prevSoak = useRef(soakKey);
  useEffect(() => {
    if (soakKey !== '' && soakKey !== prevSoak.current) soakAt.value = clock.value;
    prevSoak.current = soakKey;
  }, [soakKey, soakAt]);

  const level = useDerivedValue(() => {
    const rm = reduceMotion.value;
    const tideMs = rm ? TIDE_RM_MS : TIDE_NORMAL_MS;
    return rm ? clamp01((clock.value - tideAt.value) / tideMs) : ease((clock.value - tideAt.value) / tideMs);
  });
  // 조수가 다 찬 순간을 UI 스레드에서 바로 기록해 전환 중 OS 동작 줄이기를 토글해도 nightAt 시차가 없게 한다
  useAnimatedReaction(
    () => level.value >= 1,
    (done, prev) => {
      if (done && !prev && nightAt.value > 1e11) nightAt.value = clock.value;
    },
    [],
  );
  const nightK = useDerivedValue(() => (reduceMotion.value ? level.value : clamp01((level.value - 0.3) / 0.35)));
  // 12-02 결정 6: 제목 낮/밤은 밤 팔레트 문턱(nightK ≥ 0.5)을 넘는 순간에만 JS로 알린다(프레임마다 렌더하지 않음)
  const [nightTitle, setNightTitle] = useState(asleep);
  const v3On = !!v3;
  useAnimatedReaction(
    () => nightK.value >= NIGHT_TITLE_K,
    (now, prev) => {
      const c = nightTitleChange(now, prev, v3On);
      if (c !== null) runOnJS(setNightTitle)(c);
    },
    [v3On],
  );

  const frame = useDerivedValue<BodyFrame>(() => {
    const rm = reduceMotion.value;
    const t = clock.value;
    const sd0 = t - soakAt.value;
    const soakK = rm || sd0 < 0 || sd0 > 1200 ? 0 : sd0 < 150 ? sd0 / 150 : 1 - (sd0 - 150) / 1050;
    const nk = nightK.value;
    // V6a 버릇: 쉬는 낮에만, 이미 있는 가족 몸짓 하나를 마시기 없이(애도 날·밤·문지르는 중 없음)
    const habit = heartHabit && nightK.value === 0 && rubbing.value === 0 ? habitCueAt(heartHabit, t, cue.value) : null;
    const ac = habit ?? cue.value;
    const ap = answerPose(ac, answerDt(ac, t), rm);
    const b = rm ? 0 : breathAt(t, ap.breathMs > 0 ? ap.breathMs : nk > 0.5 ? 4400 : 3200);
    const oxLive = ox + slide.value;
    const g = gazeOffset(gaze.value, t, oxLive, oy, L.wpx);
    // 대답 시선은 gazeMax 비율(몸 크기·비율은 건드리지 않는다 — QA-3 R8·R9)
    const agx = Math.max(-1, Math.min(1, ap.gx)) * EYE.gazeMax;
    const agy = Math.max(-1, Math.min(1, ap.gy)) * EYE.gazeMax;
    const bl = nk > 0.5 ? 0 : blinkAt(t);
    const bob = nk * Math.sin(t / 1400) * 0.012;
    let sx = 1 - 0.01 * b + 0.04 * nk;
    let sy = 1 + 0.02 * b - 0.04 * nk;
    // 쓰다듬기: v2 = 눌림 0.9 · 100ms → 복원(아트 8절), v3 = 몸 모양 그대로 고개·번짐·빗(12-02 '말랑 변형 0' — shapeLock)
    const pet = petResponse(t - petAt.value, rm, v3On);
    sx *= pet.sx;
    sy *= pet.sy;
    // 붓이 막혔을 때: 붓 쪽을 보고 작게 고개를 젓는다(700ms)
    const sd = t - shakeAt.value;
    const shake = !rm && sd >= 0 && sd < 700 ? 0.07 * wobble(sd, 3, 4) : 0;
    // 문지르기: 번짐이 1.2초 주기로 숨 쉼, 눈은 기쁨 호
    const rub = rubbing.value;
    const bleed = 1 + rub * (rm ? 0.15 : 0.15 + 0.15 * Math.sin((t / 1200) * Math.PI * 2));
    // 부르기 대답(가락): 빗 튕김 +120ms(아트 8절). 모션 줄이기도 빗은 움직인다('눈·빗만')
    const fd = t - flickAt.value - 120;
    const fl = fd >= 0 && fd < 1400 ? wobble(fd, 3.2, 2.2) : 0;
    const answering = ap.eyeMix > 0 && nk === 0 && rub === 0;
    const micro = microAliveAt({
      t,
      petAt: petAt.value,
      feedAt: feedAt.value,
      night: nk,
      rm,
      mourn: mournHome,
      quiet: quietSV.value,
      releasing: releasingSV.value,
      rubbing: rub,
      answering,
    });
    return {
      ...REST_FRAME,
      ox: oxLive,
      ink: bodyInk.value,
      oy: oy - bob * L.wpx + ap.settle * L.wpx,
      wpx: L.wpx,
      s,
      combN: records.length,
      comb: {
        ...COMB_REST,
        angle: COMB_REST.angle + restLean(heartLean, nk) - 18 * nk + 14 * Math.max(fl, 0) + ap.combAngle,
        wobble0: b * 1.2 + micro.combBreath + 8 * fl + ap.combWobble + pet.combWobble,
        wobble1: b * 0.9 + micro.combBreath * 0.75 + 8 * (fd >= 30 ? wobble(fd - 30, 3.2, 2.2) : 0) + ap.combWobble * 0.8,
        wobble2: b * 0.6 + micro.combBreath * 0.5 + 8 * (fd >= 60 ? wobble(fd - 60, 3.2, 2.2) : 0) + ap.combWobble * 0.6,
      },
      // v3: 몸 sx·sy 변형 0(숨·밤 늘어남·쓰다듬기 눌림 모두 — 12-02 실루엣·크기 고정)
      ...lockShape(v3On, sx, sy),
      hop: ap.hop,
      tilt: g.tilt + shake + ap.tilt + pet.tilt + micro.microTilt,
      gx: Math.max(-EYE.gazeMax, Math.min(EYE.gazeMax, g.gx + agx + micro.microGx)) * (1 - nk),
      gy: Math.max(-EYE.gazeMax, Math.min(EYE.gazeMax, g.gy + agy + micro.microGy)) * (1 - nk),
      blink: answering || micro.petEyeMix > 0.2 ? 0 : bl,
      eyeA: 'open',
      eyeB: nk > 0 ? 'closed' : answering ? ap.eyeB : 'joy',
      eyeMix: nk > 0 ? nk : answering ? ap.eyeMix : Math.max(rub, micro.petEyeMix),
      night: nk,
      bleed: bleed * ap.bleed * pet.bleed * micro.petGlow * micro.feedGlow,
      ringScale: micro.breathRing * (1 + (micro.petGlow - 1) * 0.6) * (1 + (micro.feedGlow - 1) * 0.5),
      ringAlpha: 1 - nk,
      attachK: records.map(() => 1),
      // 첫날 먹 고르기 = 이미 그은 획이 고른 먹으로 다시 스민다: 짧은 번짐 1200ms 한 번(아트 판정 항목, 모션 줄이기면 없음)
      fresh: records.map(() => soakK),
      // 붓 꼬리(README 3절): T1 세움 → T2 천천히 흔듦(대기) → 밤 T3 감음
      ...homeBrushField(brushOn, t, enterAt.value, flickAt.value, cue.value, nk, rm, mournHome, petAt.value),
      // M1 반가움 두 획: 꼬리 T1과 같은 계기 · 10초 안 다시 띄우지 않음 · 애도 0
      mark: homeMarkAlpha(brushOn, t, enterAt.value, flickAt.value, cue.value, rm, mournHome) * (1 - nk),
    };
  });

  // 등장 순서(첫 획 전: 붓만 / 그 뒤: 낙관 '탁' → 제목 → 벼루 → 연적). 등장이 끝나기 전에는 누를 수 없다
  const DELAYS = reveal === 'first' ? [300, Infinity, Infinity] : [0, 1200, 2000];
  const shown = [0, 1, 2].map((i) => DELAYS[i]! !== Infinity);
  const blocked = sim.strokeBlock(state) !== null;
  const alpha = useDerivedValue(() => {
    const rm = reduceMotion.value;
    const t = clock.value - mountAt.value;
    return DELAYS.map((d, i) => {
      if (d === Infinity) return 0;
      const k = rm ? (t >= d ? 1 : 0) : easeOut((t - d) / 600);
      // 오늘 획을 그었으면 붓은 옅게(라벨 글자 대신 상태를 그림으로)
      return k * (i === 0 && blocked ? 0.45 : 1);
    });
  });
  const sealSt = useAnimatedStyle(() => {
    const rm = reduceMotion.value;
    const d = clock.value - mountAt.value - 400;
    const k = rm ? (d >= 0 ? 1 : 0) : clamp01(d / 160);
    return { opacity: reveal === 'first' ? 0 : k, transform: [{ scale: reveal === 'first' ? 1 : 1.35 - 0.35 * k }] };
  });
  const titleSt = useAnimatedStyle(() => ({ opacity: reveal === 'first' ? 0 : reduceMotion.value ? 1 : easeOut((clock.value - mountAt.value - 600) / 600) }));

  const tideU = useDerivedValue(() => ({ res: [width, height], level: level.value, time: clock.value / 1000 }));
  const dim = useDerivedValue(() => nightK.value);
  const grindK = v3 ? v3.ink / 6 : sim.grindLevel(state);
  // 사물 자리: v3는 하루 흐름대로 왼쪽부터 벼루(먹 갈기) → 붓(한 마디) → 연적(재우기). 그 밖은 붓·벼루·연적(D-08 지금 배치)
  const order: readonly number[] = v3 ? [1, 0, 2] : [0, 1, 2];
  const xs = [0, 1, 2].map((i) => width * (0.2 + 0.3 * order[i]!));
  // 사물 중심 간격 = 폭 30% → 터치 영역이 겹치지 않게(폭 320에서 92)
  const objW = Math.min(116, width * 0.3 - 4);
  const sleepy = !asleep && sim.canPutToSleep(state, now);
  // v3 제목은 짧게('n번째 밤', 이레 밤이면 '· 이레') — 세로 제목이 길어 안내 문장·몸에 닿지 않게
  // 이레 표기는 제목에 넣지 않고 낙관 아래 작은 표지로(세로 제목이 길어져 안내 한 줄·몸에 닿지 않게, 리뷰 M3·L6)
  const v3Title = v3 ? v3HomeTitle(v3, { asleep, nightK: nightTitle ? 1 : 0 }) : null;
  const v3Label = v3Title ? t(v3Title.key, { n: v3Title.n }) : null;
  const title = v3 ? v3Label! : (reveal === 'all' ? t('day.title', { day: dayName(state.dayIndex) }) : '');
  const bodyR = 0.75 * s * L.wpx;

  const look = (x: number, y: number, holdMs = 1500) => {
    gaze.value = { x, y, at: clock.value, holdMs };
  };
  // I-230: 놓은 자리로 가로 이동(→ 대답 → 복귀). 점은 먹는 순간(도착) 사라진다
  const [placed, setPlaced] = useState<{ x: number; y: number; item: core3.PantryItem } | null>(null);
  const slideKey = v3?.mealSlide?.key ?? -1;
  useEffect(() => {
    const m = v3?.mealSlide;
    if (!m || asleep) return;
    setPlaced({ x: m.x, y: m.y, item: m.item });
    look(m.x, m.y, m.moveMs);
    const timer = setTimeout(() => setPlaced(null), m.moveMs);
    const inOut = Easing.inOut(Easing.cubic);
    if (m.mode === 'slide') {
      bodyInk.value = 1;
      slide.value = withSequence(withTiming(m.dx, { duration: m.moveMs, easing: inOut }), withDelay(m.holdMs, withTiming(0, { duration: m.returnMs, easing: inOut })));
    } else {
      const h = m.moveMs / 2;
      const r = m.returnMs / 2;
      bodyInk.value = withSequence(withTiming(0, { duration: h }), withTiming(1, { duration: h }), withDelay(m.holdMs, withTiming(0, { duration: r })), withTiming(1, { duration: r }));
      slide.value = withSequence(withDelay(h, withTiming(m.dx, { duration: 1 })), withDelay(h + m.holdMs + r - 1, withTiming(0, { duration: 1 })));
    }
    return () => clearTimeout(timer);
  }, [slideKey]); // eslint-disable-line react-hooks/exhaustive-deps -- key가 바뀔 때만 한 번(같은 신호로 다시 그릴 때 재생하지 않는다)
  const bodyHitSt = useAnimatedStyle(() => ({ transform: [{ translateX: slide.value }] }));
  const grindT = useRef(0);
  const grindAt = useRef({ x: 0, y: 0 });
  const grindActive = useRef(false);
  const listScrolling = useRef(false);
  // 세로 이름 자리(바라보기 대상). 레이아웃 전에는 제목이 놓이는 대략의 자리
  const titleAt = useRef({ x: width / 2, y: insets.top + height * 0.16 });
  // 제목 아래 끝: 안내 한 줄은 늘 그 아래에 놓는다(세로 제목 길이·글자 크기와 상관없이 겹침 0)
  const [titleBottom, setTitleBottom] = useState(0);
  const [nightTitleBottom, setNightTitleBottom] = useState(0);
  const [nightSootheH, setNightSootheH] = useState(0);
  const [nightWakeH, setNightWakeH] = useState(0);
  // 이레 표지(7·14·21·28)는 제목 바로 아래 작은 글자 — 안내 한 줄은 그 아래로
  const showIre = !!v3?.ire && !v3.complete;
  const [ireH, setIreH] = useState(0);
  const below = titleBottom > 0 ? titleBottom + 16 + (showIre ? ireH + 6 : 0) : height * 0.3;
  const lineTop = below;
  const nightLineY = nightLineTop({ height, insetTop: insets.top, titleBottom: nightTitleBottom });
  const nightToastY = nightToastTop({ height, nightLineY, subHeight: Math.max(soothe ? nightSootheH : 0, nightWakeH), fs });
  // 정 자막 띠: 몸 받침(바닥)과 사물 줄(아이콘 위 끝 = objectsY − 44) 사이 가운데
  const captionTop = Math.round((L.groundY + L.objectsY - 44) / 2 - 10);
  // 이름을 지은 순간: 몽망이가 세로 이름 쪽으로 고개를 돌려 바라본다(2-2 '부르기와 발견')
  const namedKey = naming?.name ? `${naming.name}|${state.name?.at ?? 0}` : '';
  const prevNamed = useRef(namedKey);
  useEffect(() => {
    if (namedKey !== '' && namedKey !== prevNamed.current) gaze.value = { x: titleAt.current.x, y: titleAt.current.y, at: clock.value + 300, holdMs: 1800 };
    prevNamed.current = namedKey;
  }, [namedKey, gaze]);
  // 몽망이 누르기: 응답자 이벤트로 누른 시간과 미세 이동을 잰다(Pressable은 이동을 주지 않는다)
  const press = useRef<{ t0: number; x: number; y: number; dist: number; rub: boolean; timer: ReturnType<typeof setTimeout> | null } | null>(null);
  // 밤 전환·언마운트 시 누르고 있던 문지르기 타이머·갈기 상태를 즉시 정리한다
  useEffect(() => {
    if (!asleep) return;
    if (press.current?.timer) clearTimeout(press.current.timer);
    press.current = null;
    rubbing.value = 0;
    grindActive.current = false;
  }, [asleep, rubbing]);
  useEffect(
    () => () => {
      if (press.current?.timer) clearTimeout(press.current.timer);
      press.current = null;
      rubbing.value = 0;
      grindActive.current = false;
    },
    [rubbing],
  );
  const onBodyGrant = (e: GestureResponderEvent) => {
    const { pageX: x, pageY: y } = e.nativeEvent;
    const p = { t0: Date.now(), x, y, dist: 0, rub: false, timer: null as ReturnType<typeof setTimeout> | null };
    p.timer = setTimeout(() => {
      if (asleep) return;
      p.rub = true;
      rubbing.value = 1;
      actions.onRubStart();
    }, HOLD_MIN_MS);
    press.current = p;
  };
  const onBodyMove = (e: GestureResponderEvent) => {
    const p = press.current;
    if (!p) return;
    const { pageX: x, pageY: y } = e.nativeEvent;
    p.dist += Math.hypot(x - p.x, y - p.y);
    p.x = x;
    p.y = y;
  };
  const onBodyRelease = () => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    if (p.timer) clearTimeout(p.timer);
    rubbing.value = 0;
    const hold = Date.now() - p.t0;
    if (asleep) {
      ripple.value = { x: p.x, y: p.y, at: clock.value };
      actions.onPaper(p.x, p.y);
      return;
    }
    if (hold < HOLD_MIN_MS) {
      skipAnswer();
      petAt.value = clock.value;
      look(p.x, p.y, 800);
    }
    const moveSpeed = hold > 0 ? p.dist / L.wpx / (hold / 1000) : 0;
    actions.onPet(p.x, p.y, hold, moveSpeed);
  };

  const onBrushPress = () => {
    if (blocked) {
      look(xs[0]!, L.objectsY, 900);
      shakeAt.value = clock.value + 150;
      actions.onBrushBlocked();
    } else actions.onBrush();
  };

  const objs = v3
    ? [
        { id: 'brush', name: t('obj.brush'), label: t('v3.brush.label'), a11y: blocked ? t('v3.brush.a11yDone') : t('v3.brush.a11y') },
        { id: 'inkstone', name: t('obj.inkstone'), label: t('v3.inkstone.label'), a11y: t('v3.inkstone.a11y') },
        { id: 'dropper', name: t('obj.dropper'), label: t('v3.dropper.label'), a11y: sleepy ? t('obj.dropper.a11ySleepy') : t('obj.dropper.a11y') },
      ]
    : [
        { id: 'brush', name: t('obj.brush'), label: t('obj.brush.label'), a11y: blocked ? t('obj.brush.a11yDone') : t('obj.brush.a11y') },
        { id: 'inkstone', name: t('obj.inkstone'), label: t('obj.inkstone.label'), a11y: t('obj.inkstone.a11y') },
        { id: 'dropper', name: t('obj.dropper'), label: t('obj.dropper.label'), a11y: sleepy ? t('obj.dropper.a11ySleepy') : t('obj.dropper.a11y') },
      ];
  const grindHandlers = {
    onPressIn: (e: GestureResponderEvent) => {
      if (listScrolling.current) return;
      grindActive.current = true;
      grindT.current = Date.now();
      grindAt.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      look(xs[1]!, L.objectsY, 1e9);
      actions.onGrindStart();
    },
    onPressOut: (e: GestureResponderEvent) => {
      if (!grindActive.current) return;
      grindActive.current = false;
      look(xs[1]!, L.objectsY, 600);
      const ms = Date.now() - grindT.current;
      const movePt = Math.hypot(e.nativeEvent.pageX - grindAt.current.x, e.nativeEvent.pageY - grindAt.current.y);
      // v3: 짧게 누름(움직임 8pt 미만·300ms 미만) = 벼루 시트(갈기·한 숟갈·작은 것). 갈기는 길게 누르거나 움직일 때만(D-27 PM 결정)
      if (v3 && inkstoneGesture(ms, movePt) === 'tap') {
        actions.onGrindEnd(0);
        v3.onInkstoneTap();
        return;
      }
      actions.onGrindEnd(ms);
    },
  };
  // 벼루 접근성 동작: 두 번 탭 = 먹 갈기, 동작 목록 = 벼루 시트
  const inkstoneA11y = v3
    ? {
        accessibilityActions: inkstoneA11yActions({ grind: t('v3.inkstone.grind'), sheet: t('v3.inkstone.sheet'), spoon: t('v3.inkstone.spoonAct'), treat: t('v3.inkstone.treatAct') }),
        onAccessibilityAction: (e: { nativeEvent: { actionName: string } }) => {
          const a = e.nativeEvent.actionName;
          if (a === 'activate') v3.onGrindA11y();
          else if (a === 'spoon') v3.onInkstoneFeed('meal');
          else if (a === 'treat') v3.onInkstoneFeed('treat');
          else v3.onInkstoneTap();
        },
      }
    : {};
  // 마시기: 먹 방울이 사물(붓·벼루)에서 몸으로 빨려 든다(1.2초)
  const drop = useDerivedValue(() => {
    const rm = reduceMotion.value;
    const c = cue.value;
    const dt = answerDt(c, clock.value);
    // I-262 하던 일(먹 방울 좇기): 방울이 몸 앞을 건너가고 눈이 따라간다(마시기 아님 — 몸으로 빨려 들지 않는다). 모션 줄이기는 하던 일 0
    if (!rm && c.kind === CUE.busyDrop && dt >= 0 && dt < BUSY_RUN_MS) {
      const bp = busyDropPath(dt / BUSY_RUN_MS);
      return { x: ox + slide.value + bp.x * L.wpx, y: oy + bp.y * L.wpx, r: 8, o: bp.o };
    }
    // 모션 줄이기면 먹 방울이 날아가지 않는다(리뷰 L7)
    if (rm || !drinks(c.kind) || dt < 0 || dt >= DRINK_MS) return { x: -99, y: -99, r: 0, o: 0 };
    const e = ease(dt / DRINK_MS);
    return { x: c.fromX + (ox + slide.value - c.fromX) * e, y: c.fromY + (oy - c.fromY) * e - Math.sin(Math.PI * e) * L.wpx * 0.6, r: 9 * (1 - 0.65 * e), o: 0.85 * (1 - 0.3 * e) };
  });
  const dropX = useDerivedValue(() => drop.value.x);
  const dropY = useDerivedValue(() => drop.value.y);
  const dropR = useDerivedValue(() => drop.value.r);
  const dropO = useDerivedValue(() => drop.value.o);

  const soothSt = useAnimatedStyle(() => {
    const dt = clock.value - nightAt.value;
    return { opacity: !soothe || dt < 0 ? 0 : dt < 400 ? dt / 400 : dt < 3000 ? 1 : Math.max(0, 1 - (dt - 3000) / 400) };
  });
  const wakeSt = useAnimatedStyle(() => {
    const dt = clock.value - nightAt.value - (soothe ? 3600 : 0);
    return { opacity: reduceMotion.value ? (dt >= 0 ? 1 : 0) : clamp01(dt / 600) };
  });
  const objTop = L.objectsY - 32;
  const bigText = fs >= 1.5;
  // M1 먹 고르기(아트 11절 v1.3): 첫 획 뒤 사물이 다 나온 낮, 아직 유저가 고르지 않았으면(씨앗 먹이어도 = '바꾸기') 벼루 옆에 네 자루
  // M1 먹 고르기(H2): 첫날(첫 밤 전) 아직 안 골랐으면 벼루 옆에 네 자루, 그 뒤에는 공방 노트 '먹 바꾸기'로 연 때만
  const pickInk = reveal === 'all' && shown[1] && !!actions.onChooseInk && inkPickerOpen(state, { flag: inkChoice, changing: inkChanging });
  const currentInk = sim.currentInk(state.ink);
  const keptInk = inkChoice && !asleep && reveal === 'all' && !pickInk ? currentInk : null;
  const sticksAt = useMemo(() => clock.value + (animateReveal ? 2400 : 0), [pickInk, animateReveal]); // eslint-disable-line react-hooks/exhaustive-deps -- clock.value는 공유값(렌더 의존 아님): 먹 자루가 나타나는 순간의 시각만 잡는다

  // ── v2 낮 서실 3기둥 + 뭉실단 4친구 라이브 인터랙션 상태 ──
  const locale = useLocale();
  const studio = useDayStudio();
  const [heroPose, setHeroPose] = useState<PlushPoseId>('01-idle-welcome');
  const [heroBounce, setHeroBounce] = useState(0);
  const [heroLine, setHeroLine] = useState<string | null>(null);
  const [heroSpeaker, setHeroSpeaker] = useState<'mong' | 'visitor'>('mong');
  const [nightSoundMode, setNightSoundMode] = useState<'rain' | 'wind' | 'off'>('rain');
  const dayKey = kstEpochDay(now);
  const todayCareRoutines = useMemo(() => pickTodayCareRoutines(now, locale), [now, locale]);
  const completedCareIds = studio.careDayKey === dayKey ? studio.completedCareIds : [];
  const skySlot = asleep ? 'night' : studyTimeSlotKst(now);
  const nightAwake = !asleep && skySlot === 'night';
  const allowVisitors = (dayStudio?.showVisitors ?? true) && !asleep && !nightAwake && !mournHome && !quietActive && studio.visitors.enabled;

  useEffect(() => {
    if (allowVisitors) {
      ensureTodayAssignedFriend(now);
    }
  }, [allowVisitors, now]);

  const assignedFriendId = useMemo(
    () => (allowVisitors ? resolveTodayMungsilFriend(now, studio.visitors) : null),
    [allowVisitors, now, studio.visitors],
  );
  const todayVisit = useMemo(
    () => (assignedFriendId ? pickTodayMungsilVisit(now, assignedFriendId, locale) : null),
    [assignedFriendId, now, locale],
  );
  const currentMoodId = studio.moodInk?.dayKey === dayKey ? studio.moodInk.moodId : null;
  const currentMoodLabel = currentMoodId ? t(MOOD_META[currentMoodId].labelKey) : null;
  const showFirst60Ribbon =
    state.cards.length === 0 && !asleep && !nightAwake && !mournHome && !quietActive && studio.first60GuideStep !== 'done';

  const handleDayPet = () => {
    const next = recordDayPet();
    const rx = pickSnackOrPetReaction('pet', next.petCount, locale);
    setHeroPose('04-pet-purr');
    setHeroBounce((n) => n + 1);
    setHeroSpeaker('mong');
    setHeroLine(rx.dialogue);
    actions.onPet(ox, oy, 0, 0);
  };

  const handleDaySnack = (action: MongSnackOrPetAction) => {
    const res = giveDaySnack(2);
    const rx = pickSnackOrPetReaction(action, res.state.snackCount, locale);
    setHeroPose('03-eat-snack');
    setHeroBounce((n) => n + 1);
    setHeroSpeaker('mong');
    setHeroLine(rx.dialogue);
    triggerTactileHaptic('primary');
    sound.play(rx.soundCue);
  };

  const handleQuickCare = (routineId: string, reaction: string) => {
    completeDayCareRoutine(routineId, now, 2);
    setHeroPose('02-happy-smile');
    setHeroBounce((n) => n + 1);
    setHeroSpeaker('mong');
    setHeroLine(reaction);
    sound.play('inkDropLand');
  };

  const handleQuickMood = (moodId: MongMoodId) => {
    const wasFirst60Mood = state.cards.length === 0 && studio.first60GuideStep === 'mood';
    selectDayMoodInk(moodId, now);
    const bridge = pickMoodBridgeById(moodId, now, locale);
    setHeroPose('07-ink-cheer');
    setHeroBounce((n) => n + 1);
    setHeroSpeaker('mong');
    setHeroLine(wasFirst60Mood ? t('dayStudio.first60.doneToast') : bridge.dayAck);
    sound.play('inkDropLand');
  };

  const firstMorningTease =
    state.cards.length === 1 && studio.firstMorningSeen && todayVisit
      ? t('dayStudio.firstMorning.dayTease', { name: todayVisit.friendNameKr })
      : null;
  const showingVisitorSpeech = line === '' && heroLine === null && firstMorningTease === null && todayVisit !== null;
  const activeSpeaker: 'mong' | 'visitor' = showingVisitorSpeech ? 'visitor' : heroSpeaker;
  const activeSpeechText =
    line !== ''
      ? line
      : heroLine ??
        firstMorningTease ??
        (todayVisit ? todayVisit.friendDialogue : gentleNote ?? pickSnackOrPetReaction('pet', 0, locale).dialogue);

  if (!listView) {
    const narrowOrLarge = width < 365 || fs >= 1.35;
    const singleColCare = width < 350 || fs >= 1.45;
    if (asleep) {
      const wakeMsg = t('night.stillAsleep', { time: wakeClock(sim.wakeableAt(state), state.clock.tzOffsetMin) });
      const nightWhisper = dayStudio?.moodHint
        ? t('dayStudio.nightMoodHint', { mood: dayStudio.moodHint.moodLabel, whisper: dayStudio.moodHint.whisper })
        : soothe
          ? t('night.soothe')
          : t('dayStudio.nightSleep.subline');
      const compactNight = height < 700 || fs >= 1.4;
      const soundActive = nightSoundMode !== 'off';
      const soundModes: readonly { id: 'rain' | 'wind' | 'off'; label: string }[] = [
        { id: 'rain', label: t('dayStudio.nightSound.rain') },
        { id: 'wind', label: t('dayStudio.nightSound.wind') },
        { id: 'off', label: t('dayStudio.nightSound.off') },
      ];
      return (
        <View style={[styles.root, styles.v2NightRootBg]} testID="game-home">
          <ScrollView
            contentContainerStyle={[
              styles.v2NightScrollContent,
              { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 14 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.v2TopBar}>
              <SealChip label={v3Label ?? nightName(state.dayIndex)} tone="night" serif />
              <View style={styles.v2TopRight}>
                <SealChip label={t('dayStudio.sky.night')} tone="night" dotColor={MONG_COLORS.nightGold} />
                {reveal === 'all' && (
                  <SealChip
                    label={SEAL_GLYPH}
                    tone="seal"
                    serif
                    compactSquare
                    onPress={actions.onNote}
                    accessibilityLabel={t('home.seal.a11y')}
                    testID="seal"
                  />
                )}
              </View>
            </View>

            {/* 고요한 밤 수면 무대 (평면 초승달·원형 별·z·z·z·UFO 타원 받침 0%, 절제된 호흡광 + 무테 AO 그림자) */}
            <View
              style={[styles.v2NightWindow, compactNight && styles.v2NightWindowCompact]}
              testID="night-study-window"
            >
              <NightRadialGlow size={260} variant="moon" style={styles.v2NightMoonGlowPos} />

              {/* 우측 상단 절제된 원목 선반 호롱불 */}
              <View pointerEvents="none" style={styles.v2NightShelfWrap}>
                <NightRadialGlow size={120} variant="lantern" style={styles.v2NightLanternHaloPos} />
                <Image
                  source={getStudyPropSource('prop-moon-lantern')}
                  style={styles.v2NightLanternImg}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
                <View style={styles.v2NightShelfBar} />
              </View>

              {/* 일관된 해요체 밤 수면 머리글 */}
              <View style={styles.v2NightHeaderCopy} testID="night-sleep-header">
                <KText style={styles.v2NightHeadline} serif="title" maxFontSizeMultiplier={1.45}>
                  {t('dayStudio.nightSleep.headline')}
                </KText>
                <KText style={styles.v2NightWhisperText} maxFontSizeMultiplier={1.45} testID="night-sleep-subline">
                  {nightWhisper}
                </KText>
              </View>

              {/* 서실 밤 마루 (테두리 있는 타원 받침 0%, 3D 몽망이 아래 무테 방사형 AO 그림자만) */}
              <View pointerEvents="none" style={styles.v2NightFloor} />

              <Pressable
                onPress={() => actions.onPaper(ox, oy)}
                accessibilityRole="button"
                accessibilityLabel={t('home.mong.a11y', { day: v3Label ?? dayName(state.dayIndex), state: 'asleep' })}
                testID="mong-body"
                style={styles.v2NightPlushSpot}
              >
                <PlushMongmangi
                  pose="08-night-sleep"
                  size={compactNight ? 186 : 216}
                  nightGlow
                  mourn={mournHome}
                  testID="night-plush-mong"
                />
              </Pressable>
            </View>

            {/* 잔잔한 밤 소리 다크 글래스 바 (중첩 테두리·금색 3D 립·투박한 '켜짐' 알약 0%) */}
            <View style={styles.v2NightGlassCard} testID="night-ambient-bar">
              <View style={styles.v2NightSoundHead}>
                <View style={styles.v2NightSoundCopy}>
                  <KText style={styles.v2NightSoundTitle} maxFontSizeMultiplier={1.4}>
                    {t('dayStudio.nightSound.title')}
                  </KText>
                  <KText style={styles.v2NightSoundSub} maxFontSizeMultiplier={1.35}>
                    {t('dayStudio.nightSound.sub')}
                  </KText>
                </View>
                <Pressable
                  onPress={() => {
                    triggerTactileHaptic('tonal');
                    setNightSoundMode((cur) => (cur === 'off' ? 'rain' : 'off'));
                  }}
                  hitSlop={8}
                  accessibilityRole="switch"
                  accessibilityLabel={t('dayStudio.nightSound.toggleA11y')}
                  accessibilityState={{ checked: soundActive }}
                  testID="night-sound-toggle"
                  style={[styles.v2NightSwitch, soundActive && styles.v2NightSwitchOn]}
                >
                  <View style={[styles.v2NightSwitchThumb, soundActive && styles.v2NightSwitchThumbOn]} />
                </Pressable>
              </View>
              <View style={styles.v2NightSegmentTrack} accessibilityRole="radiogroup">
                {soundModes.map((m) => {
                  const active = nightSoundMode === m.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => {
                        triggerTactileHaptic('tonal');
                        setNightSoundMode(m.id);
                      }}
                      accessibilityRole="radio"
                      accessibilityLabel={m.label}
                      accessibilityState={{ selected: active, checked: active }}
                      testID={`night-sound-${m.id}`}
                      style={({ pressed }) => [
                        styles.v2NightSegmentBtn,
                        active && styles.v2NightSegmentBtnActive,
                        pressed && styles.v2Pressed,
                      ]}
                    >
                      <KText
                        style={[styles.v2NightSegmentText, active && styles.v2NightSegmentTextActive]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                        maxFontSizeMultiplier={1.3}
                      >
                        {m.label}
                      </KText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <HanjiCard tone="night" style={styles.v2NightCard}>
              <KText style={styles.v2NightWake} serif="title" maxFontSizeMultiplier={1.45}>
                {wakeMsg}
              </KText>
              <KText style={styles.v2NightQuiet} maxFontSizeMultiplier={1.45}>
                {t('dayStudio.walk.quietNotice')}
              </KText>
            </HanjiCard>

            <CraftDock
              night
              slots={[
                { id: 'care', label: t('dayStudio.dock.care'), propId: 'tool-inkstone', disabled: true, onPress: () => {} },
                { id: 'word', label: t('dayStudio.dock.study'), propId: 'tool-brush', disabled: true, onPress: () => {} },
                { id: 'sleep', label: t('dayStudio.dock.sleep'), propId: 'prop-moon-lantern', active: true, onPress: actions.onNote },
              ]}
            />
          </ScrollView>
        </View>
      );
    }

    return (
      <View style={[styles.root, nightAwake ? styles.v2NightRoot : styles.v2DayRoot]} testID="game-home">
        <ScrollView
          contentContainerStyle={[
            styles.v2DayContent,
            { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 14 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* 상단 서실 헤더 바 */}
          <View style={styles.v2TopBar}>
            <SealChip
              label={title !== '' ? title : dayName(state.dayIndex)}
              tone={nightAwake ? 'night' : 'hanji'}
              dotColor={nightAwake ? MONG_COLORS.nightGold : '#E89B4F'}
              testID="v-title"
            />
            <View style={styles.v2TopRight}>
              <SealChip
                label={t('dayStudio.dropCount', { n: studio.inkDrops })}
                tone={nightAwake ? 'night' : 'drop'}
                onPress={() => dayStudio?.onOpenCare()}
                testID="header-drop-count"
              />
              {reveal === 'all' && (
                <SealChip
                  label={SEAL_GLYPH}
                  tone="seal"
                  serif
                  compactSquare
                  onPress={actions.onNote}
                  accessibilityLabel={t('home.seal.a11y')}
                  testID="seal"
                />
              )}
            </View>
          </View>

          {showIre && (
            <KText style={styles.v2IreMark} serif="title" testID="v3-ire-mark">
              {t('v3.ire', { n: v3!.ire! })}
            </KText>
          )}

          {/* 살아있는 4시간대 서실 창가 + 3D 몽망이 + 뭉실단 방문 친구 (밤 21:00~05:59 고요 분리) */}
          <View testID="mong-body">
            <DayStudyHero
              timeSlot={skySlot}
              pose={mournHome ? '05-day-nap' : heroPose}
              speechText={activeSpeechText}
              speaker={activeSpeaker}
              bounceKey={heroBounce}
              mourn={mournHome}
              shelfProps={studio.shelfPropIds}
              visitorFriendId={todayVisit?.friendId ?? null}
              visitorBounceKey={heroBounce}
              onPet={handleDayPet}
              onSnack={handleDaySnack}
              onVisitorPress={() => dayStudio?.onOpenWalk()}
            />
          </View>

          {/* Day-1 첫 60초 부드러운 1줄 한지 안내 리본 (모달·잠금 0%, 1탭 닫기) */}
          {showFirst60Ribbon ? (
            <View style={styles.v2First60Ribbon} testID="home-first60-ribbon">
              <KText style={styles.v2First60Text}>
                {studio.first60GuideStep === 'pet'
                  ? t('dayStudio.first60.stepPet')
                  : t('dayStudio.first60.stepMood')}
              </KText>
              <Pressable
                onPress={() => dismissFirst60Guide()}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t('dayStudio.first60.dismissA11y')}
                testID="home-first60-dismiss"
                style={styles.v2First60Close}
              >
                <KText style={styles.v2First60CloseText} maxFontSizeMultiplier={1.3}>×</KText>
              </Pressable>
            </View>
          ) : null}

          {/* 뭉실단 오늘의 손님 빠른 배너 (낮 + 방문 허용 시에만) */}
          {todayVisit ? (
            <Pressable
              onPress={() => {
                triggerTactileHaptic('tonal');
                dayStudio?.onOpenWalk();
              }}
              accessibilityRole="button"
              accessibilityLabel={t('dayStudio.visitorBanner', { name: todayVisit.friendNameKr })}
              testID="home-visitor-banner"
              style={({ pressed }) => [
                styles.v2VisitorBanner,
                singleColCare && styles.v2VisitorBannerWrap,
                {
                  backgroundColor: MUNGSIL_FRIENDS[todayVisit.friendId].surfaceColor,
                  borderColor: MUNGSIL_FRIENDS[todayVisit.friendId].lipColor,
                },
                pressed && styles.v2Pressed,
              ]}
            >
              <MungsilFriendPlush friendId={todayVisit.friendId} variant="secondary" size={40} scaleX={1} />
              <View style={styles.v2VisitorCopy}>
                <KText style={styles.v2VisitorTitle} serif="title" maxFontSizeMultiplier={1.45}>
                  {t('dayStudio.visitorBanner', { name: todayVisit.friendNameKr })}
                </KText>
                <KText style={styles.v2VisitorSub} numberOfLines={1} maxFontSizeMultiplier={1.35}>
                  {todayVisit.giftItem.name}
                </KText>
              </View>
              <View
                style={[
                  styles.v2VisitorPill,
                  { backgroundColor: MUNGSIL_FRIENDS[todayVisit.friendId].badgeColor },
                ]}
              >
                <KText style={styles.v2VisitorPillText} maxFontSizeMultiplier={1.3}>
                  {t('dayStudio.visitorTap')}
                </KText>
              </View>
            </Pressable>
          ) : null}

          {/* 오늘의 작은 돌봄 2x2 촉각 카드 (낮 시간대 전용) */}
          {!nightAwake ? (
            <HanjiCard style={styles.v2CareCard} testID="home-care-card">
              <View style={styles.v2CardHead}>
                <KText style={styles.v2CardTitle} serif="title" maxFontSizeMultiplier={1.5}>
                  {t('dayStudio.careCardTitle')}
                </KText>
                <Pressable onPress={() => dayStudio?.onOpenCare()} hitSlop={6} accessibilityRole="button" testID="open-breath-pill">
                  <KText style={styles.v2CarePill} maxFontSizeMultiplier={1.35}>
                    {t('dayStudio.breath.badge')}
                  </KText>
                </Pressable>
              </View>
              <View style={styles.v2CareGrid}>
                {todayCareRoutines.map((r) => {
                  const done = completedCareIds.includes(r.id);
                  return (
                    <Pressable
                      key={r.id}
                      onPress={() => handleQuickCare(r.id, r.afterTapReaction)}
                      accessibilityRole="button"
                      accessibilityLabel={r.title}
                      accessibilityState={{ selected: done }}
                      testID={`home-care-${r.id}`}
                      style={({ pressed }) => [
                        styles.v2CareTile,
                        singleColCare && styles.v2CareTileFull,
                        done && styles.v2CareTileDone,
                        pressed && styles.v2Pressed,
                      ]}
                    >
                      <KText style={styles.v2CareTileText} numberOfLines={2} maxFontSizeMultiplier={1.45}>
                        {r.title}
                      </KText>
                      <KText
                        style={[styles.v2CareTileBadge, done && styles.v2CareTileBadgeDone]}
                        numberOfLines={1}
                        maxFontSizeMultiplier={1.3}
                      >
                        {done ? t('dayStudio.careDone') : '+2'}
                      </KText>
                    </Pressable>
                  );
                })}
              </View>
            </HanjiCard>
          ) : (
            <HanjiCard tone="night" style={styles.v2NightCard}>
              <KText style={styles.v2NightQuiet}>{t('dayStudio.walk.quietNotice')}</KText>
            </HanjiCard>
          )}

          {/* 3초 5색 기분 먹물 빠른 띠 (1탭 인라인 반영 · 예고 보기 링크 분리) */}
          <HanjiCard tone={nightAwake ? 'night' : 'day'} style={styles.v2MoodCard} testID="home-mood-strip">
            <View style={styles.v2CardHead}>
              <KText style={[styles.v2CardTitle, nightAwake && styles.v2NightTitleText]} serif="title" maxFontSizeMultiplier={1.45}>
                {currentMoodLabel
                  ? t('dayStudio.moodStripSelected', { mood: currentMoodLabel })
                  : t('dayStudio.moodStripLabel')}
              </KText>
              <Pressable
                onPress={() => dayStudio?.onOpenMood()}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t('dayStudio.moodStripMore')}
                testID="home-mood-more"
              >
                <KText style={[styles.v2MoodMore, nightAwake && styles.v2NightMoodMore]} maxFontSizeMultiplier={1.35}>
                  {t('dayStudio.moodStripMore')}
                </KText>
              </Pressable>
            </View>
            <View style={[styles.v2MoodRow, narrowOrLarge && styles.v2MoodRowWrap]}>
              {MOOD_ORDER.map((m) => (
                <MoodChip
                  key={m}
                  moodId={m}
                  compact
                  wrapped={narrowOrLarge}
                  night={nightAwake}
                  selected={currentMoodId === m}
                  onPress={handleQuickMood}
                />
              ))}
            </View>
          </HanjiCard>

          {/* 완성형 원목·한지 하단 도구 독 (밤 깨어있음에는 먹 갈기·한 마디·재우기만 고요히 표시) */}
          <CraftDock
            night={nightAwake}
            slots={
              nightAwake
                ? [
                    {
                      id: 'inkstone',
                      label: t('dayStudio.dock.inkstone'),
                      propId: 'tool-inkstone',
                      onPress: () => v3?.onInkstoneTap(),
                    },
                    {
                      id: 'word',
                      label: t('dayStudio.dock.study'),
                      propId: 'tool-brush',
                      onPress: onBrushPress,
                    },
                    {
                      id: 'sleep',
                      label: t('dayStudio.dock.sleep'),
                      propId: 'prop-moon-lantern',
                      active: true,
                      onPress: actions.onSleep,
                    },
                  ]
                : [
                    {
                      id: 'care',
                      label: t('dayStudio.dock.care'),
                      propId: 'tool-inkstone',
                      onPress: () => (dayStudio ? dayStudio.onOpenCare() : v3?.onInkstoneTap()),
                      onLongPress: () => v3?.onInkstoneTap(),
                    },
                    {
                      id: 'word',
                      label: t('dayStudio.dock.study'),
                      propId: 'tool-brush',
                      onPress: onBrushPress,
                    },
                    {
                      id: 'friends',
                      label: t('dayStudio.dock.friends'),
                      propId: 'snack-gotgam',
                      onPress: () => (dayStudio ? dayStudio.onOpenWalk() : actions.onNote()),
                    },
                    {
                      id: 'sleep',
                      label: t('dayStudio.dock.sleep'),
                      propId: 'prop-moon-lantern',
                      onPress: actions.onSleep,
                    },
                  ]
            }
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: PALETTE.night.bg }]} testID="game-home">
      {asleep && <NightWater width={width} height={height} cx={ox} cy={oy} />}
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Group layer>
          <Paper width={width} height={height} />
          <Rect x={0} y={0} width={width} height={height} blendMode="dstIn">
            <Shader source={tideFx} uniforms={tideU} />
          </Rect>
        </Group>
        {asleep && <NightRings frameOx={ox} frameOy={oy} wpx={L.wpx} s={s} nightK={nightK} ripple={ripple} strokes={records.length} />}
        <Mongmangi frame={frame} records={records} mode={PARAMS.body} grammar={grammar} look={mong} strokeInks={strokeInks} volume={!!v3} mourn={mournHome} ringTint={heartTint} />
        {v3 && <Circle cx={dropX} cy={dropY} r={dropR} color={PALETTE.day.body} opacity={dropO} />}
        {!listView && <ObjectIcons width={width} y={L.objectsY} color={PALETTE.day.text} dim={dim} alpha={alpha} order={order} />}
        {!listView && !asleep && grindK > 0 && shown[1] && (
          <Group transform={[{ translateX: xs[1]! - 18 }, { translateY: L.objectsY - 18 }]}>
            <Path path={inkPool} color={PALETTE.day.body} opacity={0.15 + 0.7 * grindK} />
          </Group>
        )}
      </Canvas>

      {/* 종이(바탕) 탭 = 그쪽을 봄. 밤에는 잔물결만 */}
      <Pressable
        style={StyleSheet.absoluteFill}
        accessible={false}
        onPress={(e) => {
          const { locationX: x, locationY: y } = e.nativeEvent;
          skipAnswer();
          if (asleep) ripple.value = { x, y, at: clock.value };
          else look(x, y);
          actions.onPaper(x, y);
        }}
      />

      {/* 몽망이: 탭 = 쓰다듬기, 길게 누르기 = 문지르기(sim holdMinMs) */}
      <Animated.View
        testID="mong-body"
        style={[{ position: 'absolute', left: ox - bodyR * 1.3, top: oy - bodyR, width: bodyR * 2.6, height: bodyR * 2 }, bodyHitSt]}
        accessible
        accessibilityRole="button"
        accessibilityLabel={t('home.mong.a11y', { day: v3Label ?? dayName(state.dayIndex), state: asleep ? 'asleep' : sleepy ? 'sleepy' : 'awake' })}
        accessibilityHint={asleep ? t('home.mong.hintAsleep') : t('home.mong.hint')}
        accessibilityActions={
          asleep
            ? undefined
            : [
                { name: 'activate', label: t('home.mong.pet') },
                { name: 'longpress', label: t('home.mong.rub') },
              ]
        }
        onAccessibilityAction={(e) => {
          if (asleep) return;
          if (e.nativeEvent.actionName === 'longpress') actions.onPet(ox + slide.value, oy, HOLD_MIN_MS * 2, 0);
          else {
            skipAnswer();
            petAt.value = clock.value;
            actions.onPet(ox + slide.value, oy, 0, 0);
          }
        }}
        onStartShouldSetResponder={() => true}
        onResponderGrant={onBodyGrant}
        onResponderMove={onBodyMove}
        onResponderRelease={onBodyRelease}
        onResponderTerminate={onBodyRelease}
      />

      {/* I-230 놓은 칸: 한지에 작은 점으로 남았다가 먹는 순간 사라진다(저장 0) */}
      {placed && (
        <View pointerEvents="none" style={{ position: 'absolute', left: placed.x - 10, top: placed.y - 10, width: 20, height: 20, alignItems: 'center', justifyContent: 'center', transform: [{ scale: 0.6 }] }} testID="meal-placed">
          <View style={ITEM_DOT[placed.item]} />
        </View>
      )}

      {/* 사물 3개(D-08). 밤에는 흐릿하게 잠김. 라벨은 한 줄, 상태는 그림과 스크린리더 문구로 */}
      {!listView &&
        objs.map((o, i) =>
          shown[i] ? (
            <Pressable
              key={o.id}
              testID={`obj-${o.id}`}
              disabled={asleep}
              style={[styles.obj, { width: objW, left: xs[i]! - objW / 2, top: objTop }]}
              accessibilityRole="button"
              accessibilityLabel={o.a11y}
              accessibilityState={{ disabled: asleep }}
              {...(i === 1 ? { ...grindHandlers, ...inkstoneA11y } : {})}
              onPress={() => {
                if (i === 0) onBrushPress();
                if (i === 2) actions.onSleep();
              }}
            >
              <View style={{ height: 64, alignItems: 'center', justifyContent: 'center' }}>{i === 2 && sleepy && <Breath />}</View>
              <ObjLabel text={o.label} i={i} alpha={alpha} asleep={asleep} small={bigText} />
            </Pressable>
          ) : null,
        )}

      {pickInk && !listView && (
        <InkSticks cx={xs[1]!} top={objTop - 56} shownAt={sticksAt} current={currentInk} onChoose={actions.onChooseInk!} onName={(ink) => actions.onInkName?.(ink)} />
      )}
      {keptInk && !listView && <KeptStick ink={keptInk} x={xs[1]! + Math.min(objW / 2, 40)} y={objTop + 8} />}

      {/* 목록으로 보기(D-08): 사물 UI 대신 평범한 버튼. 320×568·200%에서 먹 네 자루가 함께 열려도 위 제목을 덮지 않게 스크롤 상한을 둔다 */}
      {listView && !asleep && (
        <ScrollView
          style={[styles.list, { bottom: insets.bottom + 24, maxHeight: Math.max(160, height - insets.top - insets.bottom - 140) }]}
          contentContainerStyle={styles.listContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          onScrollBeginDrag={() => {
            listScrolling.current = true;
            if (grindActive.current) {
              grindActive.current = false;
              look(xs[1]!, L.objectsY, 600);
              actions.onGrindEnd(0);
            }
          }}
          onScrollEndDrag={() => {
            listScrolling.current = false;
          }}
          onMomentumScrollEnd={() => {
            listScrolling.current = false;
          }}
          onLayout={(e) => setListTop(e.nativeEvent.layout.y)}
          testID="home-list"
        >
          {pickInk && <InkList current={currentInk} onChoose={actions.onChooseInk!} />}
          {objs.map((o, i) =>
            shown[i] ? (
              <Pressable
                key={o.id}
                style={styles.listBtn}
                accessibilityRole="button"
                accessibilityLabel={o.a11y}
                {...(i === 1 ? { ...grindHandlers, ...inkstoneA11y } : {})}
                onPress={() => {
                  if (i === 0) onBrushPress();
                  if (i === 2) actions.onSleep();
                }}
              >
                <KText style={styles.listText}>{t(i === 1 ? 'obj.list.hold' : 'obj.list', { name: o.name, label: o.label })}</KText>
              </Pressable>
            ) : null,
          )}
        </ScrollView>
      )}

      {!asleep && title !== '' && !naming && (
        <Animated.View style={[StyleSheet.absoluteFill, titleSt]} pointerEvents="none">
          <VerticalTitle text={title} color={PALETTE.day.text} seal={false} top={insets.top + height * 0.1} onBottom={setTitleBottom} />
        </Animated.View>
      )}
      {/* M2: 세로 이름 = 부르기(탭 대상 추가, 새 제스처 없음 — C 3-1) */}
      {!asleep && reveal === 'all' && naming && (
        <Animated.View style={[StyleSheet.absoluteFill, titleSt]} pointerEvents="box-none">
          <NameTitle
            name={naming.name}
            day={v3Label ?? dayName(state.dayIndex)}
            color={PALETTE.day.text}
            top={insets.top + height * 0.1}
            onLayoutCenter={(x, y) => {
              titleAt.current = { x, y };
            }}
            onBottom={setTitleBottom}
            onCall={() => {
              const reply = naming.onCall();
              const c = titleAt.current;
              look(c.x, c.y, 1500);
              if (reply === 'melody') flickAt.value = clock.value;
            }}
          />
        </Animated.View>
      )}
      {/* 공방 노트 입구 = 주사 낙관(첫 획 뒤 '탁' 찍힘) */}
      {reveal === 'all' && (
        <Animated.View style={[styles.seal, { top: insets.top + 14 }, sealSt, asleep && { opacity: 0.55 }]}>
          <Pressable onPress={actions.onNote} style={styles.sealHit} accessibilityRole="button" accessibilityLabel={t('home.seal.a11y')} testID="seal" hitSlop={10}>
            <KText style={ui.sealText} maxFontSizeMultiplier={1} serif="title">
              {SEAL_GLYPH}
            </KText>
          </Pressable>
        </Animated.View>
      )}

      {showIre && !asleep && titleBottom > 0 && (
        <KText style={[styles.ire, { top: titleBottom + 10, color: PALETTE.day.textSub }]} pointerEvents="none" testID="v3-ire-mark" serif="title" onLayout={(e) => setIreH(e.nativeEvent.layout.height)}>
          {t('v3.ire', { n: v3!.ire! })}
        </KText>
      )}
      {asleep && (
        <>
          <KText
            style={[ui.line, { top: insets.top + height * 0.1, color: PALETTE.night.text, fontSize: 17, letterSpacing: track.serif(17) }]}
            pointerEvents="none"
            accessibilityRole="header"
            serif="title"
            onLayout={(e) => setNightTitleBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}
          >
            {v3Label ?? nightName(state.dayIndex)}
          </KText>
          <Animated.View
            style={[styles.nightLine, { top: nightLineY }, soothSt]}
            pointerEvents="none"
            onLayout={(e) => setNightSootheH(e.nativeEvent.layout.height)}
          >
            <KText style={[ui.line, styles.nightText]}>{t('night.soothe')}</KText>
          </Animated.View>
          <Animated.View
            style={[styles.nightLine, { top: nightLineY }, wakeSt]}
            pointerEvents="none"
            onLayout={(e) => setNightWakeH(e.nativeEvent.layout.height)}
          >
            <KText style={[ui.line, styles.nightText]}>{t('night.stillAsleep', { time: wakeClock(sim.wakeableAt(state), state.clock.tzOffsetMin) })}</KText>
          </Animated.View>
        </>
      )}
      {!asleep && v3?.caption && <CaptionBand key={v3.caption.key} text={v3.caption.text} top={captionTop} />}
      {line !== '' && (
        <KText style={[ui.line, { top: asleep ? nightToastY : lineTop, color: asleep ? PALETTE.night.textSub : PALETTE.day.textSub }]} pointerEvents="none" accessibilityLiveRegion="polite" testID="home-line">
          {line}
        </KText>
      )}
      {!asleep && !listView && line === '' && !v3?.caption && gentleNote && (
        <KText
          style={[ui.line, styles.gentleNote, { top: lineTop }]}
          pointerEvents="none"
          maxFontSizeMultiplier={1.5}
          numberOfLines={2}
          testID="home-gentle-note"
        >
          {gentleNote}
        </KText>
      )}
    </View>
  );
}

/**
 * M4 정 자막 띠(시스템 3.8, D-20 개정 줄): 화면 아래(몸 받침과 사물 줄 사이) 가운데 한 줄, text-sub 색.
 * 1.6초 머문 뒤 0.6초에 걸쳐 흐려진다(모션 줄이기면 들고 나는 페이드 없이 같은 시간만 보인다). 말풍선·꼬리 없음 — 몽망이가 하는 말이 아니다
 */
function CaptionBand({ text, top }: { text: string; top: number }) {
  const at = useSharedValue(clock.value);
  const st = useAnimatedStyle(() => {
    const dt = clock.value - at.value;
    const k = dt < 0 ? 0 : reduceMotion.value ? (dt < CAPTION_HOLD_MS + CAPTION_FADE_MS ? 1 : 0) : dt < 240 ? dt / 240 : dt < CAPTION_HOLD_MS ? 1 : 1 - clamp01((dt - CAPTION_HOLD_MS) / CAPTION_FADE_MS);
    return { opacity: k };
  });
  return (
    <Animated.View style={[styles.caption, { top }, st]} pointerEvents="none" testID="jeong-caption">
      <KText style={[styles.captionText, { color: PALETTE.day.textSub }]} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.6}>
        {text}
      </KText>
    </Animated.View>
  );
}

function ObjLabel({ text, i, alpha, asleep, small }: { text: string; i: number; alpha: { value: number[] }; asleep: boolean; small: boolean }) {
  const st = useAnimatedStyle(() => ({ opacity: Math.min(alpha.value[i] ?? 1, 1) * (asleep ? 0.4 : 1) }));
  return (
    <Animated.View style={st}>
      {/* 라벨은 한 줄(리뷰 P2: 'Grind ink'가 두 줄로 꺾여 화면 아래 끝·홈 인디케이터에 닿음). 큰 글자는 150%에서 멈추고 넘치면 줄인다 */}
      <KText
        style={[styles.objLabel, { color: asleep ? PALETTE.night.textSub : PALETTE.day.textSub }, small && { fontSize: 12 }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        maxFontSizeMultiplier={1.5}
      >
        {text}
      </KText>
    </Animated.View>
  );
}

/** 졸릴 때 연적이 숨 쉬듯 밝아짐(2.4초) */
function Breath() {
  const st = useAnimatedStyle(() => ({ opacity: reduceMotion.value ? 0.4 : 0.15 + 0.3 * (0.5 + 0.5 * Math.sin((clock.value / 2400) * Math.PI * 2)) }));
  return <Animated.View pointerEvents="none" style={[styles.breath, st]} />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  obj: { position: 'absolute', minHeight: 88, alignItems: 'center' },
  objLabel: { fontFamily: SANS, fontSize: 13, letterSpacing: track.sans, textAlign: 'center' },
  gentleNote: { color: PALETTE.day.textSub, opacity: 0.72, fontSize: 13 },
  breath: { width: 52, height: 52, borderRadius: 26, backgroundColor: PALETTE.day.wash },
  list: { position: 'absolute', left: 16, right: 16 },
  listContent: { gap: 8 },
  listBtn: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, backgroundColor: 'rgba(43,42,40,0.07)' },
  listText: { fontFamily: SANS, fontSize: 15, color: PALETTE.day.text },
  ire: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: SERIF, fontSize: 13, letterSpacing: track.serif(13) },
  seal: { position: 'absolute', right: 22, width: 30, height: 30, backgroundColor: PALETTE.day.accent, borderRadius: 3 },
  sealHit: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  nightLine: { position: 'absolute', left: 0, right: 0, top: '21%' },
  caption: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
  captionText: { fontFamily: SERIF, fontSize: 14, lineHeight: 20, letterSpacing: track.serif(14), textAlign: 'center' },
  nightText: { position: 'relative', color: PALETTE.night.textSub, fontFamily: SERIF },
  v2DayRoot: { backgroundColor: MONG_COLORS.hanjiBase },
  v2DayContent: { paddingHorizontal: 16, gap: 10 },
  v2NightRootBg: { backgroundColor: '#0E1424' },
  v2NightRoot: { backgroundColor: '#0E1424', paddingHorizontal: 16, gap: 12 },
  v2NightScrollContent: { flexGrow: 1, paddingHorizontal: 16, gap: 12 },
  v2NightTitleText: { color: MONG_COLORS.nightText },
  v2NightWindow: {
    flex: 1,
    minHeight: 356,
    borderRadius: 24,
    backgroundColor: '#141D33',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 28,
    paddingBottom: 18,
    paddingHorizontal: 20,
  },
  v2NightWindowCompact: {
    minHeight: 288,
    paddingTop: 22,
    paddingBottom: 14,
    gap: 8,
  },
  v2NightMoonGlowPos: {
    top: -64,
    left: -44,
  },
  v2NightShelfWrap: {
    position: 'absolute',
    top: 18,
    right: 18,
    alignItems: 'center',
    zIndex: 3,
  },
  v2NightLanternHaloPos: {
    top: -32,
  },
  v2NightLanternImg: { width: 38, height: 38, marginBottom: -3 },
  v2NightShelfBar: {
    width: 72,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(134, 98, 66, 0.72)',
  },
  v2NightHeaderCopy: {
    width: '100%',
    paddingRight: 52,
    paddingTop: 4,
    gap: 6,
    zIndex: 5,
  },
  v2NightHeadline: {
    fontFamily: SERIF,
    fontSize: 20,
    lineHeight: 28,
    color: MONG_COLORS.nightText,
    letterSpacing: track.serif(20),
  },
  v2NightFloor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 108,
    backgroundColor: '#101729',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  v2NightPlushSpot: { zIndex: 4, marginTop: 4, marginBottom: -8 },
  v2NightWhisperText: {
    fontFamily: SANS,
    fontSize: 13.5,
    lineHeight: 21,
    color: 'rgba(229, 223, 211, 0.82)',
  },
  v2NightGlassCard: {
    width: '100%',
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 14,
    gap: 12,
  },
  v2NightSoundHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  v2NightSoundCopy: { flex: 1, gap: 2 },
  v2NightSoundTitle: {
    fontFamily: SANS,
    fontSize: 14,
    fontWeight: '700',
    color: MONG_COLORS.nightText,
  },
  v2NightSoundSub: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    color: 'rgba(210, 204, 192, 0.72)',
  },
  v2NightSwitch: {
    width: 44,
    height: 26,
    borderRadius: 13,
    padding: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    justifyContent: 'center',
  },
  v2NightSwitchOn: {
    backgroundColor: 'rgba(218, 192, 134, 0.5)',
  },
  v2NightSwitchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(240, 236, 228, 0.85)',
    transform: [{ translateX: 0 }],
  },
  v2NightSwitchThumbOn: {
    backgroundColor: '#FFFDF8',
    transform: [{ translateX: 18 }],
  },
  v2NightSegmentTrack: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  v2NightSegmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  v2NightSegmentBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
  },
  v2NightSegmentText: {
    fontFamily: SANS,
    fontSize: 12.5,
    fontWeight: '600',
    color: 'rgba(210, 204, 192, 0.76)',
  },
  v2NightSegmentTextActive: {
    color: MONG_COLORS.nightText,
    fontWeight: '700',
  },
  v2NightCard: { width: '100%', gap: 5, padding: 14 },
  v2NightWake: { fontFamily: SERIF, fontSize: 14.5, color: MONG_COLORS.nightText, textAlign: 'center' },
  v2NightQuiet: { fontFamily: SANS, fontSize: 12, lineHeight: 18, color: 'rgba(210, 204, 192, 0.74)', textAlign: 'center' },
  v2TopBar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  v2TopRight: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  v2IreMark: { fontFamily: SERIF, fontSize: 13, color: MONG_COLORS.woodDeep, textAlign: 'center' },
  v2VisitorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  v2VisitorBannerWrap: { flexWrap: 'wrap' },
  v2VisitorCopy: { flex: 1, minWidth: 120, gap: 2 },
  v2VisitorTitle: { fontFamily: SERIF, fontSize: 13.5, color: MONG_COLORS.inkPrimary },
  v2VisitorSub: { fontFamily: SANS, fontSize: 11.5, color: MONG_COLORS.inkSecondary },
  v2VisitorPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, flexShrink: 0 },
  v2VisitorPillText: { fontFamily: SANS, fontSize: 11, fontWeight: '700', color: MONG_COLORS.hanjiElevated },
  v2CareCard: { gap: 8, padding: 13 },
  v2CardHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  v2CardTitle: { fontFamily: SERIF, fontSize: 14, color: MONG_COLORS.inkPrimary, flexShrink: 1 },
  v2CarePill: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: MONG_COLORS.inkDropLip,
    backgroundColor: MONG_COLORS.inkDropSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  v2CareGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  v2First60Ribbon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.34)',
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  v2First60Text: {
    flex: 1,
    fontFamily: SANS,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
    color: MONG_COLORS.woodDeep,
  },
  v2First60Close: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  v2First60CloseText: { fontFamily: SANS, fontSize: 18, color: MONG_COLORS.inkSecondary },
  v2CareTile: {
    width: '48.5%',
    minHeight: 56,
    borderRadius: 14,
    backgroundColor: MONG_COLORS.hanjiBase,
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.34)',
    paddingHorizontal: 11,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  v2CareTileFull: {
    width: '100%',
  },
  v2CareTileDone: {
    backgroundColor: MONG_COLORS.inkDropSoft,
    borderColor: 'rgba(58, 90, 120, 0.3)',
  },
  v2CareTileText: { fontFamily: SANS, fontSize: 11.5, lineHeight: 15.5, fontWeight: '700', color: MONG_COLORS.inkPrimary, flex: 1, flexShrink: 1 },
  v2CareTileBadge: {
    fontFamily: SANS,
    fontSize: 10.5,
    fontWeight: '700',
    color: MONG_COLORS.inkDropLip,
    backgroundColor: 'rgba(58, 90, 120, 0.14)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
    flexShrink: 0,
  },
  v2CareTileBadgeDone: { backgroundColor: MONG_COLORS.inkDropBlue, color: MONG_COLORS.hanjiElevated },
  v2MoodCard: { gap: 8, padding: 11 },
  v2MoodHint: { fontFamily: SANS, fontSize: 11, color: MONG_COLORS.inkSecondary },
  v2MoodMore: {
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '700',
    color: MONG_COLORS.woodDeep,
    textDecorationLine: 'underline',
  },
  v2NightMoodMore: {
    color: MONG_COLORS.nightGold,
  },
  v2MoodRow: { flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: 4 },
  v2MoodRowWrap: { flexWrap: 'wrap', gap: 6 },
  v2Pressed: { transform: [{ translateY: 2 }], opacity: 0.92 },
});
