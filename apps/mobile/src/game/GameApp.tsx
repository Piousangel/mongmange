// 하루를 플레이하는 앱 흐름(MVP): 첫 실행 인트로 → 낮 홈(붓·벼루·연적) → 한 획 → 재우기 → 밤 → 아침 현상.
// 화면은 sim 상태에서 고르고, 손이 한 일은 모두 sim 이벤트로 보낸다. 효과(effects)는 소리·햅틱·한 줄 문구·알림으로 나눈다.
import { PALETTE, bodyScaleOf, cardMongSpec, sim, v3, type AttachLevel, type RawPoint, type StrokeRecord } from '@mong/core';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, BackHandler, Platform, Pressable, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sound, useSoundSettings } from '../audio/sound';
import { haptics, triggerHaptic } from '../feedback/haptics';
import { gentleVariationOf } from './gentleVariation';
import { GameHome, type RevealStage } from '../screens/GameHome';
import { IntroScreen, type IntroBeat } from '../screens/IntroScreen';
import { MorningScreen } from '../screens/MorningScreen';
import { NoteSheet } from '../screens/NoteSheet';
import { SupporterSheet } from '../screens/SupporterSheet';
import { BreatheCareSheet } from '../screens/day/BreatheCareSheet';
import { MoodInkSheet } from '../screens/day/MoodInkSheet';
import { WalkMungsilSheet } from '../screens/day/WalkMungsilSheet';
import { StageAShell } from '../screens/stageA/StageAShell';
import { Phase1RaisingShell, type Phase1ViewMode } from '../screens/phase1/Phase1RaisingShell';
import { HANOK_LEXICON, HanokEstateScreen } from '../v5';
import {
  ritualChoreographer,
  type ExportHanjiBackupResult,
  type HanjiDreamPostcardResult,
  type InkSealId,
  type ManualWeatherMood,
  type PostcardCornerStamp,
  type PostcardShareExportResult,
  type RestoreHanjiBackupResult,
} from '../raising';
import { getStageAState } from '../screens/stageA/stageAStore';
import { evaluateDayStudioGuard } from '../dayStudio/dayStudioGuard';
import {
  isSupporterDismissedRecently,
  markFirstMorningSeen,
  recordCrisisOrMournAt,
  recordPostcardShared,
  recordSupporterDismissed,
  selectDayMoodInk,
  useDayStudio,
} from '../dayStudio/dayStudioStore';
import { MOOD_META, kstEpochDay, pickMoodBridgeById, resolveLocalTzOffsetMin } from '../content/daytimeContent';
import {
  evaluatePaywallGuard,
  setSupporterStoreOverride,
  useSupporterStoreEnabled,
  type SupporterPromptSource,
} from '../monetization';
import { CloudSheetHost, cloudRowState } from '../screens/CloudSheet';
import { MyDataSheet } from '../screens/MyDataSheet';
import { useCloudDeps } from '../cloud';
import { PARKED_DAYS, PRE_RESTORE_DAYS, readParkedList, readPreRestore, readRecord, readUnconfirmedDelete } from '../cloud/record';
import type { CloudEntry } from '../cloud/useCloud';
import { recordNotifOk } from '../net/NetBridge';
import { phase2Sensory } from '../screens/phase2/phase2Sensory';
import { METRICS_SETTING_CONNECTED, metricsSetting } from '../net/gate';
import { MetricsSheet } from '../screens/MetricsSheet';
import { bornDate } from '../screens/NameTag';
import { kv } from './storage';
import { NameSheet, type NameSheetMode } from '../screens/NameSheet';
import { displayName, namePromptNow } from './naming';
import { nameMelodySound } from '../audio/soundMap';
import { StrokeScreen } from '../screens/StrokeScreen';
import { SANS, SERIF, layout, styles as ui } from '../screens/ui';
import { KText, track } from '../ui/type';
import { PARAMS } from '../render/clock';
import { isReduceMotion, useReduceMotion, useSyncReduceMotion } from '../render/reduceMotion';
import { WaterRelease } from '../render/WaterRelease';
import { useLater } from '../lib/useLater';
import { syncWidgetValue } from '../widget/sync';
import { DevPanel } from './DevPanel';
import { INTERNAL_TEST, devMenuMode } from '../buildKind';
import { cancelMealNudge, cancelMorning, openSettings, permission, requestPermission, scheduleMorning } from './notify';
import { cancelMealNudgeOnOpen, syncMealNudgeOnBackground } from './mealNudgeFlow';
import { boot, devSleepCycle, dispatch, getSnapshot, getV3, goBackground, goForeground, install, isV3Mode, now, onEffects, readBusyOpenNow, saveBusyOpenNow, setMeta, takeBootGreeting, tickNow, tzOffsetNow, useGame } from './store';
import { InkstoneSheet, WordSheet, type WordPick } from '../screens/V3Sheets';
import { CrisisContactsSheet, CrisisNote } from '../screens/CrisisSheet';
import { CRISIS_SESSION_INITIAL, crisisOnWake, dismissCrisisNote, isCrisisDay, isCrisisRestrictedCard, markCrisisDay, onCrisisInterpretation, type CrisisSessionState } from './crisisFlow';
import { CUE, DRINK_MS, ECHO_MS, cueLength } from '../render/answer';
import type { V3Home } from '../screens/GameHome';
import {
  CAPTION_FADE_MS,
  CAPTION_HOLD_MS,
  JEONG_CAPTION_KEYS,
  captionShown,
  emptyGreetQueue,
  greetPlan,
  leanIntensity,
  queueCaption,
  queueGreet,
  QUIET_NONE,
  quietStep,
  textAllowed,
  type GreetCue,
  type GreetQueue,
} from './v3Flow';
import { GREET_MS } from '../render/answer';
import { BUSY_CUE, busyScheduleOf, planBusy, type BusyPlan } from '../render/busyTurn';
import { useMealAsk } from './useMealAsk';
import { dragEnabled, slidePlan, validDrop } from './mealDrop';
import { A11Y_GRIND_MS, WORD_SHEET_INITIAL, answerA11yText, answerSoundPlan, obsCaptionKey, type ObsKey, dropperPlan, cueOf, firstObjectCue, handoverEvent, homeMournOf, shareOmitNights, sheetGrindMode, sheetGrindOn, sheetGrindStep, wordSheetClose, wordSheetOnAppState, WORD_CHIP_KEYS, chipsThatFit, tomorrowNoteShown, wordChipsShown, type SheetGrindEvent, type V3Cue } from './v3Flow';
import { rejectText } from './text';
import { requestReview } from './review';
import { createReviewAsker, firstDayNotifOf } from './reviewPolicy';
import { seventhMorningIre } from './ireMorning';
import { createSleepReleaseController, statusBarStyleOf } from './nightMorningRitual';
import { isOn, useFeature } from '../features';
import { useMongLook, useStrokeInks } from './look';
import { t, tIn } from '../i18n';
import { useLocale } from '../i18n/react';

const TICK_MS = 20_000;
/** v3: 한 마디가 몸에 붙은 뒤 홈으로(씻기 창 없음 — V8) */
const V3_RETURN_MS = 700;
/** 획을 받은 뒤 낮 홈으로 돌아가기까지(씻기 창 + 여유) */
const STROKE_RETURN_MS = sim.WASH_WINDOW_MS + 600;
const HOLD_MIN_MS = sim.LEDGER.holdMinMs;
const INTRO_BEAT_SOUND: Record<IntroBeat, Parameters<typeof sound.play>[0]> = {
  air: 'paperAir',
  drop: 'inkDropLand',
  wait: 'mongWait',
  open: 'firstEyeOpen',
  joy: 'mongJoy',
  pet: 'pet',
};

/** 평점 요청 1회 보장(앱 전체에 하나) */
const reviewAsker = createReviewAsker({
  getAsked: () => getSnapshot().meta.reviewAsked,
  markAsked: () => setMeta({ reviewAsked: true }),
  featureOn: () => isOn('review'),
  isActive: () => AppState.currentState === 'active' || AppState.currentState == null,
  isAsleep: () => getSnapshot().state?.phase === 'asleep',
  getSevenShown: () => getSnapshot().meta.sevenShown,
  markSevenShown: () => setMeta({ sevenShown: true }),
  request: requestReview,
  setTimer: (fn, ms) => setTimeout(fn, ms),
});

let booted = false;
function ensureBoot() {
  if (booted) return;
  booted = true;
  // 세이브가 없으면 설치 전(인트로). 설치 = 첫 탭 순간. 설치됨의 판정은 세이브 하나로만(리뷰 C7)
  boot();
}

type Kind = 'intro' | 'morning' | 'stroke' | 'day' | 'night';

/** 지금 알림을 예약할 시각(sim이 깨는 시각을 정한다). 개발 메뉴 시간 오프셋은 실제 시계로 되돌린다 */
function wakeAtReal(st: sim.State) {
  return sim.wakeableAt(st) - getSnapshot().meta.devOffsetMs;
}

/** 개발 메뉴: 개발 빌드 = 전부, 내부 시험판 = 새 컨셉 v3 단추만(buildKind.ts), 운영·preview = 없음 */
const DEV_MENU = devMenuMode({ dev: __DEV__, internalTest: INTERNAL_TEST });

export function GameApp({ onSpike, onStatusBarStyle }: { onSpike: (screen: string) => void; onStatusBarStyle?: (style: 'light' | 'dark') => void }) {
  ensureBoot();
  useSyncReduceMotion();
  const reduceMotionEnabled = useReduceMotion();
  const [phase3WeatherMood, setPhase3WeatherMood] = useState<ManualWeatherMood>('clear');
  const [notifPermission, setNotifPermission] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');
  useEffect(() => {
    let active = true;
    void permission()
      .then((p) => {
        if (active) setNotifPermission(p);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  const handlePhase3SharePostcard = useCallback((result: PostcardShareExportResult) => {
    if (!result.ok) return;
    recordPostcardShared();
    if (typeof Share?.share === 'function') {
      void Share.share({
        title: result.card.shareSheet.title,
        message: result.card.shareSheet.message,
      }).catch(() => undefined);
    }
  }, []);
  // Phase 9 한지 꿈 엽서 오프라인 OS 공유 (단일 Phase 5 seal_stamp 촉각은 HanjiDreamPostcardSheet 1회로 단일화)
  const handlePhase9ShareDreamPostcard = useCallback(
    async (result: HanjiDreamPostcardResult): Promise<boolean | 'dismissed'> => {
      if (!result.ok) return false;
      if (typeof Share?.share !== 'function') return false;
      try {
        const res = await Share.share({
          title: result.card.shareTitle,
          message: result.card.sharePayloadText,
        });
        if (
          res &&
          typeof res === 'object' &&
          (res.action === 'dismissedAction' ||
            (Share.dismissedAction !== undefined && res.action === Share.dismissedAction))
        ) {
          return 'dismissed';
        }
        recordPostcardShared();
        return true;
      } catch {
        return false;
      }
    },
    [],
  );
  const lastStampedPostcardRef = useRef<PostcardCornerStamp | null>(null);
  const lastUnlockedSealsRef = useRef<readonly InkSealId[]>([]);
  // [H-3] 낙관 해금 시 다과/돌보기/밤 한 줄 리추얼과 동기 이중 햅틱이 겹치지 않도록 Phase 5 코레오그래퍼 단일 경로로 유지한다
  const handlePhase4SealUnlocked = useCallback((sealIds: readonly InkSealId[]) => {
    if (sealIds.length === 0) return;
    lastUnlockedSealsRef.current = sealIds;
  }, []);
  // [L-2] 낙관 찍기 촉각 피드백은 BojagiOutingView의 phase2Sensory('seal_stamp') 1회로 단일화한다
  const handlePhase4StampPostcard = useCallback((stamp: PostcardCornerStamp) => {
    if (!stamp.sealId) return;
    lastStampedPostcardRef.current = stamp;
  }, []);
  const handlePhase6ExportBackup = useCallback(
    async (result: ExportHanjiBackupResult): Promise<boolean> => {
      if (!result.ok) return false;
      if (typeof Share?.share !== 'function') return false;
      try {
        await Share.share({
          title: result.shareTitle,
          message: result.shareMessage,
        });
        return true;
      } catch {
        return false;
      }
    },
    [],
  );
  const handlePhase6RestoreBackup = useCallback((result: RestoreHanjiBackupResult) => {
    if (!result.ok) return;
    triggerHaptic('pet');
  }, []);
  const locale = useLocale();
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const snap = useGame();
  const { state, meta } = snap;
  const look = useMongLook(state);
  const strokeInks = useStrokeInks(state);
  const [inkChanging, setInkChanging] = useState(false);
  const inkChoiceOn = useFeature('inkChoice');
  const namingOn = useFeature('naming');
  const v5HanokOn = useFeature('v5Hanok');
  const [v5HanokOpen, setV5HanokOpen] = useState(() => {
    if (__DEV__ && Platform.OS === 'web' && typeof window !== 'undefined') {
      const demo = new URLSearchParams(window.location.search).get('demo');
      if (demo) return false;
    }
    return v5HanokOn;
  });
  // M2 이름 짓기 창. then = 닫힌 뒤 이어서 할 일(A 시점: 이름 → 인장 '탁' → 잠, D-20 개정 줄)
  const [nameSheet, setNameSheet] = useState<{ mode: NameSheetMode; then: 'sleep' | null } | null>(null);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const L = layout(width, height);
  const [mode, setMode] = useState<'home' | 'stroke'>('home');
  // ── 새 컨셉 v3(플래그 conceptV3로 부팅했을 때만 snap.v3가 있다) ──
  const v3On = !!snap.v3;
  // 한 마디 시트: 앱이 앞에서 벗어나거나 시트가 닫히면 입력칸을 새로 만든다(쓴 글자를 남기지 않음, 리뷰 H2)
  const [wordSheet, setWordSheet] = useState(WORD_SHEET_INITIAL);
  const [inkSheetOpen, setInkSheetOpen] = useState(false);
  /** 판정이 끝난 한 마디(글자는 이미 버림) — 붓 한 획을 기다린다. 메모리에만 */
  const pendingWord = useRef<WordPick | null>(null);
  const [cue, setCue] = useState<V3Cue | null>(null);
  /** I-230: 끌어 놓은 자리(메모리에만, 저장 0). offer가 받아들여지는 순간 'received'가 가져간다 */
  const mealDrop = useRef<{ x: number; y: number } | null>(null);
  const [mealSlide, setMealSlide] = useState<NonNullable<V3Home['mealSlide']> | null>(null);
  const cueSeq = useRef(0);
  // ── M4 반김·정 자막(플래그 jeong, v3만) ──
  /** 정 자막 띠 한 줄(key가 바뀔 때마다 한 번). 메모리에만 — 보인 횟수는 core captionsShown(세이브) */
  const [caption, setCaption] = useState<{ text: string; key: number } | null>(null);
  const captionBusyUntil = useRef(0);
  /** 72h 이상·기다림: 첫 터치에 이어질 몸짓(메모리에만 — 앱을 닫으면 다음 돌아옴이 새로 정한다) */
  /** I-262 하던 일 하다 돌아보기: 열림 직후 1.2초 안의 하던 일 → 돌아봄 → 반김. 메모리에만(터치·앱 닫기·깸에서 거둔다) */
  const busyRun = useRef<{ plan: BusyPlan; openAt: number; timers: ReturnType<typeof setTimeout>[]; greet: () => void } | null>(null);
  const firstTouch = useRef<{ cue: GreetCue; intensity: number; notBefore: number } | null>(null);
  /** 낮 홈이 아닐 때(아침 카드·인트로) 난 반김은 낮 홈에 들어갈 때 보인다 — 반김은 마지막 한 번만(리뷰 L2) */
  const greetQueue = useRef<GreetQueue<() => void>>(emptyGreetQueue());
  /** 머뭇거림부터 큰 반김이 끝날 때까지 글 0(리뷰 H1): 이 시각 전에는 자막·안내 한 줄·스크린리더 알림을 내지 않는다 */
  /** 조용한 구간(순수 규칙 quietStep) — 72h 반김·첫 터치·앱 닫기·깸으로만 바뀐다 */
  const quiet = useRef(QUIET_NONE);
  const [quietUntil, setQuietUntil] = useState(0);
  const showCaptionRef = useRef<((signal: v3.JeongSignal) => void) | null>(null);
  const kindRef = useRef<string>('intro');
  const [introPlaying, setIntroPlaying] = useState(false);
  const [developed, setDeveloped] = useState<{ card: sim.DreamCard; line: sim.MorningLine } | null>(null);
  const developedRef = useRef<{ card: sim.DreamCard; line: sim.MorningLine } | null>(null);
  developedRef.current = developed;
  const [line, setLine] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteViewerOpen, setNoteViewerOpen] = useState(false);
  const [noteTagOpen, setNoteTagOpen] = useState(false);
  const [careSheetOpen, setCareSheetOpen] = useState(false);
  const [moodSheetOpen, setMoodSheetOpen] = useState(false);
  const [walkSheetOpen, setWalkSheetOpen] = useState(false);
  const [stageAOpen, setStageAOpen] = useState(false);
  const [phase1Open, setPhase1Open] = useState(() => {
    if (__DEV__ && Platform.OS === 'web' && typeof window !== 'undefined') {
      const demo = new URLSearchParams(window.location.search).get('demo');
      if (demo) return false;
    }
    return !v5HanokOn;
  });
  const v5HanokActive = v5HanokOn && v5HanokOpen && !snap.futureSave;
  const [phase1InitialView, setPhase1InitialView] = useState<Phase1ViewMode>('maru');
  const [phase1ActiveView, setPhase1ActiveView] = useState<Phase1ViewMode>('maru');
  const [phase1CrisisTriggered, setPhase1CrisisTriggered] = useState(false);
  const phase1CrisisTriggeredRef = useRef(false);
  phase1CrisisTriggeredRef.current = phase1CrisisTriggered;
  const supporterFlagOn = useSupporterStoreEnabled();
  const [supporterSheet, setSupporterSheet] = useState<{ open: boolean; source: SupporterPromptSource }>({
    open: false,
    source: 'milestone',
  });
  const sessionStartRef = useRef(Date.now());
  const dayStudio = useDayStudio();
  const demoApplied = useRef(false);
  /** K3 위기 안전 바닥 · strong 쪽지(메모리 전용, 세이브·클라우드 흔적 0) */
  const [crisisSession, setCrisisSession] = useState<CrisisSessionState>(CRISIS_SESSION_INITIAL);
  const crisisSessionRef = useRef<CrisisSessionState>(CRISIS_SESSION_INITIAL);
  const [crisisSheetOpen, setCrisisSheetOpen] = useState(false);
  const closeCrisisNote = useCallback(() => {
    const next = dismissCrisisNote(crisisSessionRef.current);
    crisisSessionRef.current = next;
    setCrisisSession(next);
  }, []);
  const openCrisisContactsFromNote = useCallback(() => {
    const next = dismissCrisisNote(crisisSessionRef.current);
    crisisSessionRef.current = next;
    setCrisisSession(next);
    setCrisisSheetOpen(true);
  }, []);
  const [cloudOpen, setCloudOpen] = useState<false | 'default' | CloudEntry>(false);
  const [dataOpen, setDataOpen] = useState(false);
  const cloudFlag = useFeature('cloud');
  const cloudDeps = useCloudDeps();
  const [metricsOpen, setMetricsOpen] = useState(false);
  const [nowT, setNowT] = useState(() => now());
  const [washOpen, setWashOpen] = useState(false);
  const washOpenRef = useRef(false);
  washOpenRef.current = washOpen;
  const [strokeKey, setStrokeKey] = useState(0);
  const [notifPrompt, setNotifPrompt] = useState(false);
  // V29 사전 문구 화면의 '벼루 쪽을 볼 때도' 선택(기본 꺼짐, D-15·D-27)
  const [mealOpt, setMealOpt] = useState(false);
  const mealOfferOn = useFeature('mealNudgeOffer');
  const [screenReader, setScreenReader] = useState(false);
  /** V8 연적 풀림 연출 중(오늘 말이 물에 풀리는 2초). 끝나거나 앱이 백그라운드로 가면 즉시 재운다 */
  const [release, setRelease] = useState<{ key: number; strokeId: string; motion: 'water' | 'fade' } | null>(null);
  const sleepRelease = useRef<ReturnType<typeof createSleepReleaseController> | null>(null);
  if (!sleepRelease.current) sleepRelease.current = createSleepReleaseController();
  // 벼루 시트 갈기(눌러 시작·눌러 멈춤, 리뷰 2차 L-d). 앱 상태로도 멈춰야 해서 앱이 쥔다(L 리뷰 N3). ref = 이벤트 처리용 정본, state = 그리기용
  const sheetGrindAt = useRef<number | null>(null);
  const [sheetGrindStart, setSheetGrindStart] = useState<number | null>(null);
  const [grindNow, setGrindNow] = useState(0);
  /** 멈춤 규칙(v3Flow sheetGrindOn)을 적용하고, 멈추면 그때까지 간 양을 이 깸 장부에 넣는다 */
  const sheetGrind = useCallback((ev: SheetGrindEvent) => {
    const r = sheetGrindOn(sheetGrindAt.current, ev, getV3()?.sim.ledger.grindMs ?? 0);
    if (r.startAt === sheetGrindAt.current && !r.started && r.commitMs == null) return;
    sheetGrindAt.current = r.startAt;
    setSheetGrindStart(r.startAt);
    if (r.started) {
      setGrindNow(ev.at);
      sound.play('inkGrind');
    }
    if (r.commitMs != null) {
      sound.stop('inkGrind');
      if (r.commitMs > 0) dispatch({ type: 'grind', durationMs: r.commitMs });
    }
  }, []);
  const lineTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const returnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** 알림 권한 사전 문구가 오늘 아침 큐에서 뽑혔다 — 카드를 닫고 낮 홈에 들어서면 띄운다 */
  const notifDue = useRef(false);
  /** I-265 돌아온 날(72h 이상 비운 뒤 첫 열림): 권함·이름 묻기·합친 밤 줄 0. 앱이 뒤로 가면 꺼진다 — 그다음 열림부터는 평소 */
  const lightReturn = useRef(false);

  // 꿈 공책(앨범·크게 보기): 카드마다 처음부터 다시 세지 않게 한 번에 센다. 카드·말이 바뀔 때만 다시
  const cardScenes = useMemo(() => (state && snap.v3 ? v3.cardScenes({ sim: state, v3: snap.v3 }) : null), [state, snap.v3]);
  // V48: 애도 날(홈 애도 = 마지막 꿈 카드 차림이 애도, v3Flow homeMournOf)은 햅틱 0. 소리는 그대로.
  // AppState·onEffects 구독보다 먼저 동기화해 초기 마운트·재개 효과에서 햅틱이 누수되지 않게 한다.
  const mournNow = homeMournOf(state?.cards ?? [], cardScenes);
  const crisisNow = phase1CrisisTriggered || (state ? isCrisisDay(crisisSession, state.dayIndex) : false);

  useSoundSettings(meta.sound);
  useEffect(() => {
    haptics.setEnabled(meta.sound.hapticsEnabled);
  }, [meta.sound.hapticsEnabled]);
  useEffect(() => {
    sound.setHapticsQuiet(mournNow);
    haptics.setQuiet(mournNow);
  }, [mournNow]);
  useEffect(() => {
    ritualChoreographer.setQuietMode(mournNow || crisisNow);
  }, [mournNow, crisisNow]);
  useEffect(() => {
    if (!Number.isFinite(quietUntil) || quietUntil <= 0) return;
    const wait = quietUntil - Date.now();
    if (wait <= 0) {
      setQuietUntil(0);
      return;
    }
    const id = setTimeout(() => setQuietUntil(0), wait + 20);
    return () => clearTimeout(id);
  }, [quietUntil]);
  const later = useLater();
  // V28 부탁 몸짓: 밥 때인 깸 방문당 1번(반김 끝 + 30초). 규칙은 v3Flow mealAskDue
  const mealAsk = useMealAsk({
    inputs: () => {
      const f = getV3();
      if (!f || kindRef.current !== 'day' || (AppState.currentState !== 'active' && AppState.currentState != null)) return null;
      return { spoons: f.v3.meal.spoons, hasWord: v3.todaysWord(f) !== null, mourn: homeMournOf(f.sim.cards, v3.cardScenes(f)), asleep: f.sim.phase === 'asleep' };
    },
    ask: () => setCue({ kind: CUE.mealAsk, intensity: 2, net: false, fromX: 0, fromY: 0, key: ++cueSeq.current }),
  });
  useEffect(() => mealAsk.arm(0), [mealAsk]);

  /** 스크린리더 알림도 머뭇거림~큰 반김 동안 0(리뷰 H1·M1) */
  const announce = useCallback((text: string) => {
    if (textAllowed(Date.now(), quiet.current.until)) AccessibilityInfo.announceForAccessibility(text);
  }, []);
  const flash = useCallback((text: string, ms = 3400) => {
    if (!textAllowed(Date.now(), quiet.current.until)) return; // 머뭇거림~큰 반김 동안 안내 한 줄 0(리뷰 H1)
    if (lineTimer.current) clearTimeout(lineTimer.current);
    setLine(text);
    // Android는 home-line의 accessibilityLiveRegion이 읽고, iOS VoiceOver는 알림으로 한 번(첫 60초·오류 복구 동등성)
    if (Platform.OS === 'ios' && text) announce(text);
    lineTimer.current = setTimeout(() => setLine(''), ms);
  }, [announce]);

  useEffect(() => {
    // 웹은 스크린리더 감지가 믿을 수 없어 노트 설정으로만 켠다(캡처는 ?sr=1)
    if (Platform.OS === 'web') {
      if (PARAMS.sr) setScreenReader(true);
      return;
    }
    AccessibilityInfo.isScreenReaderEnabled()
      .then(setScreenReader)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => sub.remove();
  }, []);

  // ── 앱 앞/뒤 전환 → sim. 백그라운드는 sim에 알린 뒤 저장(store). 돌아오면 엔진이 환경음을 되살린다 ──
  useEffect(() => {
    void cancelMealNudgeOnOpen(); // 콜드 스타트로 열려도 남은 밥 알림을 치운다
    const sub = AppState.addEventListener('change', (st) => {
      setWordSheet((cur) => wordSheetOnAppState(cur, st));
      // 시트 갈기는 background에서 멈춰 그 깸에 남긴다(sim에 백그라운드를 알리기 전, 다음 깸으로 넘어가지 않게)
      sheetGrind({ type: 'appState', state: st, at: Date.now() });
      if (st === 'active') {
        void cancelMealNudgeOnOpen();
        void permission()
          .then((p) => setNotifPermission(p))
          .catch(() => undefined);
        goForeground();
        mealAsk.arm(0);
        reviewAsker.onActive();
        sound.resume();
        setNowT(now());
      } else if (st === 'background') {
        // 연적 풀림(2초) 중 바로 화면을 잠그거나 백그라운드로 가면 즉시 재우기를 확정해 알림 예약·다음 날 정산이 어긋나지 않게 한다
        sleepRelease.current?.flush();
        // 앱을 닫으면 조용한 구간·첫 터치 대기를 푼다(다시 열면 새 반김이 정한다, 리뷰 2차 H2)
        quiet.current = quietStep(quiet.current, { type: 'background' });
        firstTouch.current = null;
        setQuietUntil(quiet.current.until);
        goBackground();
        // M1: sleepRelease flush + goBackground 직후 최신 상태로 위젯을 동기 1회 갱신해 잠금화면·홈 위젯에 asleep가 바로 반영되게 한다
        {
          const bgSnap = getSnapshot();
          const bgSt = bgSnap.state;
          const bgFull = bgSt && bgSnap.v3 ? { sim: bgSt, v3: bgSnap.v3 } : null;
          const bgActiveCard = developedRef.current?.card ?? bgSt?.pendingCard ?? null;
          const bgMourn = bgSt
            ? homeMournOf(bgSt.cards, bgFull ? v3.cardScenes(bgFull) : null) ||
              !!(bgFull && bgSt.pendingCard && v3.cardSceneOf(bgFull, bgSt.pendingCard).grief)
            : false;
          const bgCrisis =
            phase1CrisisTriggeredRef.current ||
            (bgSt ? isCrisisRestrictedCard(crisisSessionRef.current, bgSt.dayIndex, bgActiveCard) : false);
          const bgNow = now();
          syncWidgetValue(bgSt, {
            nowMs: bgNow,
            sleepy: !!bgSt && bgSt.phase === 'awake' && sim.canPutToSleep(bgSt, bgNow),
            mourn: bgMourn,
            crisis: bgCrisis,
            locale: localeRef.current,
          });
        }
        mealAsk.reset();
        sound.suspend();
        ritualChoreographer.stopAll();
        phase2Sensory.disposeAllOneshots();
        scheduleForBackground();
        void syncMealNudgeOnBackground();
      }
    });
    const iv = setInterval(() => {
      if (AppState.currentState !== 'active' && AppState.currentState !== undefined) return;
      tickNow();
      setNowT(now());
    }, TICK_MS);
    return () => {
      sub.remove();
      clearInterval(iv);
    };
  }, [sheetGrind, mealAsk]);

  // ── sim 효과 → 소리·문구·알림 ──
  useEffect(() => {
    /** 반김 몸짓 하나(마시기 없음). 강도 칸 = closeness 구간 */
    const greetCue = (g: GreetCue, intensity: number, spot = 0) => {
      const kind = { glance: CUE.greetGlance, joy: CUE.greetJoy, wait: CUE.greetWait, big: CUE.greetBig, hesitate: CUE.hesitate }[g];
      setCue({ kind, intensity, net: false, fromX: spot, fromY: 0, key: ++cueSeq.current });
    };
    /** I-262: 하던 일을 거두고(타이머 해제) 반김을 지금 시작한다 */
    const finishBusy = () => {
      const r = busyRun.current;
      if (!r) return;
      busyRun.current = null;
      r.timers.forEach(clearTimeout);
      r.greet();
    };
    const dropBusy = () => {
      busyRun.current?.timers.forEach(clearTimeout);
      busyRun.current = null;
    };
    /**
     * 열림 직후 반김 앞에 하던 일 한 가지(72h 이상 쉼·애도·위기·모션 줄이기면 0 → 곧장 반김). 처음 터치하거나 1.2초가 지나면 돌아보고 이어서 반김.
     * 정 값은 보지 않는다(반김 계획 greet만 받아 그대로 부른다)
     */
    const startBusyThen = (greet: () => void, longAway: boolean) => {
      dropBusy();
      const b = getSnapshot().v3;
      const st = getSnapshot().state;
      const mourn = b && st ? homeMournOf(st.cards, v3.cardScenes({ sim: st, v3: b })) : false;
      const open = readBusyOpenNow();
      const crisisNow = st ? isCrisisDay(crisisSessionRef.current, st.dayIndex) : false;
      const plan = planBusy({ lightReturn: longAway, mourn, crisis: crisisNow, reduceMotion: isReduceMotion(), seed: open.seed, prev: open.prev });
      if (!plan) return greet();
      if (plan.busy) saveBusyOpenNow(open.seed, plan.busy);
      const openAt = Date.now();
      const sched = busyScheduleOf(plan, openAt, null);
      const mk = (kind: number) => setCue({ kind, intensity: 2, net: false, fromX: 0, fromY: 0, key: ++cueSeq.current });
      const timers: ReturnType<typeof setTimeout>[] = [];
      if (plan.busy) mk(BUSY_CUE[plan.busy]);
      else mk(BUSY_CUE.turn);
      if (plan.busy && sched.turnAt !== null) timers.push(setTimeout(() => mk(BUSY_CUE.turn), sched.turnAt - openAt));
      timers.push(setTimeout(finishBusy, sched.greetAt - openAt));
      busyRun.current = { plan, openAt, timers, greet };
    };
    /** 낮 홈에서만 몸짓·자막을 보인다(아침 카드 위에 겹치지 않게) */
    const onDayGreet = (f: () => void) => (kindRef.current === 'day' ? f() : (greetQueue.current = queueGreet(greetQueue.current, f)));
    const onDayCaption = (signal: v3.JeongSignal) => (kindRef.current === 'day' ? showCaption(signal) : (greetQueue.current = queueCaption(greetQueue.current, signal)));
    /** 정 자막: 한 번에 한 줄, 앞 줄이 흐려진 뒤 다음 줄. 보인 순간 core에 알린다(처음 세 번만 — captionsShown) */
    const showCaption = (signal: v3.JeongSignal) => {
      const wait = Math.max(0, captionBusyUntil.current - Date.now());
      captionBusyUntil.current = Date.now() + wait + CAPTION_HOLD_MS + CAPTION_FADE_MS + 200;
      later(() => {
        const st = getSnapshot().state;
        // 머뭇거림~큰 반김 동안은 자막을 내지 않고 횟수도 쓰지 않는다(리뷰 H1)
        if (!st || !textAllowed(Date.now(), quiet.current.until)) return;
        const text = t(JEONG_CAPTION_KEYS[signal], { name: displayName(st) ?? t('name.default') });
        setCaption({ text, key: ++cueSeq.current });
        // 스크린리더: Android는 자막 띠의 liveRegion(polite)이 읽고, iOS는 알림으로 한 번(정보 동등성, 리뷰 M1)
        if (Platform.OS === 'ios') announce(text);
        dispatch({ type: 'jeongCaption', signal });
      }, wait);
    };
    showCaptionRef.current = showCaption;
    /** R11 '내일 꿈' 예고: 대답 몸짓이 끝난 뒤 같은 자막 띠에 한 줄(앞 줄과 겹치지 않게 같은 대기열). 쓴 글자는 넣지 않는다. 횟수는 세이브에 쓰지 않는다 */
    const showTomorrowNote = (delay: number) => {
      const wait = Math.max(delay, captionBusyUntil.current - Date.now());
      captionBusyUntil.current = Date.now() + wait + CAPTION_HOLD_MS + CAPTION_FADE_MS + 200;
      later(() => {
        if (kindRef.current !== 'day' || !textAllowed(Date.now(), quiet.current.until)) return;
        const text = t('v3.tomorrow.note');
        setCaption({ text, key: ++cueSeq.current });
        if (Platform.OS === 'ios') announce(text);
      }, wait);
    };
    /** V7 관찰 자막: 따라 하기가 끝날 즈음 같은 자막 띠에 한 줄. 보인 순간에만 횟수를 센다(애도 날·건너뛴 경우는 세지 않음) */
    const showObsCaption = (key: ObsKey, sense: string, delay: number) => {
      const wait = Math.max(delay, captionBusyUntil.current - Date.now());
      captionBusyUntil.current = Date.now() + wait + CAPTION_HOLD_MS + CAPTION_FADE_MS + 200;
      later(() => {
        if (kindRef.current !== 'day' || !textAllowed(Date.now(), quiet.current.until)) return;
        const text = t(key);
        setCaption({ text, key: ++cueSeq.current });
        // 스크린리더: 대답 알림(announce)이 이미 이 문장을 읽는다 — 여기서 다시 읽지 않는다
        dispatch({ type: 'obsCaption', sense });
      }, wait);
    };
    const handle = (effects: v3.V3Effect[], ev: Parameters<Parameters<typeof onEffects>[0]>[1], st: sim.State) => {
        setNowT(now());
        lightReturn.current = v3.returnDayStep(lightReturn.current, effects, ev);
        const jeongOn = isV3Mode() && isOn('jeong');
        for (const e of effects) {
          switch (e.type) {
            case 'greeted': {
              if (!jeongOn) break;
              const plan = greetPlan(e, { hesitation: isOn('hesitation') });
              const intensity = leanIntensity(e.lean);
              const longAway = v3.lightReturnOf([e]);
              mealAsk.arm(1200 + (GREET_MS[plan.open === 'glance' ? CUE.greetGlance : plan.open === 'joy' ? CUE.greetJoy : plan.open === 'wait' ? CUE.greetWait : plan.open === 'big' ? CUE.greetBig : CUE.hesitate] ?? 0) + (plan.firstTouch ? GREET_MS[CUE.greetBig]! : 0));
              onDayGreet(() => startBusyThen(() => {
                // 새 반김은 앞 반김의 조용한 구간을 덮는다(72h가 아니면 푼다 — 리뷰 2차 H2)
                quiet.current = quietStep(quiet.current, { type: 'greet', plan, now: Date.now() });
                if (quiet.current.waitingTouch) {
                  // 72h 이상: 지금 떠 있는 안내 한 줄·자막도 거둔다 — 머뭇거림 동안 화면에 글 0
                  if (lineTimer.current) clearTimeout(lineTimer.current);
                  setLine('');
                  setCaption(null);
                }
                setQuietUntil(quiet.current.until);
                greetCue(plan.open, intensity);
                // 머뭇거림과 물방울(첫 터치)은 같은 프레임에 겹치지 않는다 — 큰 반김은 머뭇거림이 끝난 뒤에
                firstTouch.current = plan.firstTouch ? { cue: plan.firstTouch, intensity, notBefore: Date.now() + (plan.open === 'hesitate' ? GREET_MS[CUE.hesitate]! : 0) } : null;
              }, longAway));
              break;
            }
            case 'jeongSignal': {
              if (!jeongOn) break;
              if (e.signal === 'offer' && e.spot !== undefined) {
                const spot = e.spot;
                // 첫 터치 큰 반김이 있으면 그 뒤에 내민다
                const after = firstTouch.current ? GREET_MS[CUE.greetBig]! : 0;
                later(() => setCue({ kind: CUE.offerSpot, intensity: 2, net: false, fromX: spot, fromY: 0, key: ++cueSeq.current }), after);
              }
              if (captionShown(e, { jeong: jeongOn, jeongCaptions: isOn('jeongCaptions') })) onDayCaption(e.signal);
              break;
            }
            case 'called':
              if (jeongOn && e.near !== null) later(() => setCue({ kind: e.near ? CUE.replyNear : CUE.replyFar, intensity: 2, net: false, fromX: 0, fromY: 0, key: ++cueSeq.current }), 600);
              break;
            case 'wordAccepted': {
              // 한 마디 + 붓 한 획이 몸에 붙음 → 홈으로 돌아가 마시고 대답(먹 방울은 붓 쪽에서)
              const pick = pendingWord.current;
              pendingWord.current = null;
              if (pick) {
                const w = layout(width, height);
                const answer = cueOf(pick.interpretation, width * 0.5, w.objectsY, ++cueSeq.current);
                setCue(answer); // v3 붓 = 가운데 칸
                // R11: 애도 날(홈 애도)·곁 대답(그물)이 아니고 첫 7밤이면, 대답 몸짓이 끝난 뒤 '내일 꿈' 한 줄
                const b = getSnapshot().v3;
                const mourn = b ? homeMournOf(st.cards, v3.cardScenes({ sim: st, v3: b })) : false;
                // V7: 관찰 자막(그 말결 처음 세 번, 애도 날 제외) → 다음에 '내일 꿈' 한 줄. 같은 띠라 자막이 먼저 자리를 잡는다
                const due = pick.interpretation.kind === 'sense' && !!b && v3.obsCaptionDue({ sim: st, v3: b }, pick.interpretation.sense);
                const obsKey = obsCaptionKey(pick.interpretation, { due, mourn });
                if (obsKey && pick.interpretation.kind === 'sense') showObsCaption(obsKey, pick.interpretation.sense, DRINK_MS + ECHO_MS);
                if (tomorrowNoteShown({ cards: st.cards.length, mourn, net: answer.net })) showTomorrowNote(cueLength(answer.kind) + 300);
                // 소리: 먹이 몸에 닿을 때 한 번(소리 끔은 엔진이 막는다)
                for (const snd of answerSoundPlan(pick.interpretation)) later(() => sound.play(snd.event), snd.atMs);
                // 대답 알림 한 줄: 자막이 나오는 대답은 그 문장, 나머지는 모두 같은 줄(곁 대답만 다르면 위기 판정이 들린다, 리뷰 M2)
                announce(answerA11yText(obsKey ? t(obsKey) : null, t('v3.answer.a11y')));
                // K3: 그날 첫 strong이면 닫을 수 있는 한지 쪽지(하루 1회 상한, 메모리 전용, 모션 줄이기에서도 표시)
                const crisisNext = onCrisisInterpretation(crisisSessionRef.current, { interpretation: pick.interpretation, dayIndex: st.dayIndex });
                if (isCrisisDay(crisisNext.state, st.dayIndex)) {
                  ritualChoreographer.onCrisisGuardTriggered();
                }
                if (crisisNext.state !== crisisSessionRef.current) {
                  crisisSessionRef.current = crisisNext.state;
                  setCrisisSession(crisisNext.state);
                }
                if (crisisNext.showNote) later(() => announce(t('crisis.note.a11y')), 800);
              }
              if (st.strokesTotal === 1) later(() => flash(t('v3.line.firstWord'), 4000), 4400);
              break;
            }
            case 'writeRejected':
              if (e.reason !== 'tooShort') {
                pendingWord.current = null;
                setMode('home');
              }
              flash(
                e.reason === 'done'
                  ? t('v3.line.done')
                  : e.reason === 'asleep'
                    ? rejectText('asleep')
                    : e.reason === 'tooShort'
                      ? rejectText('tooShort')
                      : t('v3.line.used'),
              );
              break;
            case 'received': {
              triggerHaptic('meal');
              const w = layout(width, height);
              const cueKind = e.kind === 'treat' ? CUE.treat : e.bow ? CUE.mealBow : CUE.meal;
              const drop = mealDrop.current;
              mealDrop.current = null;
              const playMealArrival = () => {
                const active = AppState.currentState === 'active' || AppState.currentState == null;
                if (active && !sleepRelease.current?.isActive() && kindRef.current === 'day') {
                  sound.playAudioOnly('inkDropLand');
                }
              };
              if (drop) {
                // I-230: 놓은 자리로 가로 이동 → 도착하면 같은 대답(먹 방울은 놓은 자리에서). 같은 offer 규칙을 탔으므로 정·꿈·먹 양에 새로 쓰는 것 0
                const plan = slidePlan({ dropX: drop.x, width, cueMs: cueLength(cueKind), rm: isReduceMotion() });
                const key = ++cueSeq.current;
                setMealSlide({ key, x: drop.x, y: drop.y, item: e.item, ...plan });
                // 다 돌아오면 비운다: 붓 화면에 다녀와 홈이 다시 마운트돼도 지난 이동·놓은 점을 다시 재생하지 않는다(PM 리뷰)
                later(() => setMealSlide((cur) => (cur && cur.key === key ? null : cur)), plan.moveMs + plan.holdMs + plan.returnMs);
                later(() => setCue({ kind: cueKind, intensity: 2, net: false, fromX: drop.x, fromY: drop.y, key: ++cueSeq.current }), plan.moveMs);
                later(playMealArrival, plan.moveMs + DRINK_MS);
              } else {
                setCue({ kind: cueKind, intensity: 2, net: false, fromX: width * 0.2, fromY: w.objectsY, key: ++cueSeq.current }); // v3 벼루 = 왼쪽 칸
                later(playMealArrival, DRINK_MS);
              }
              announce(t('v3.fed.a11y', { item: t(`v3.item.${e.item}`) }));
              break;
            }
            case 'ireReached':
              later(() => flash(t('v3.line.ire', { n: e.ire }), 4000), 2600);
              break;
            case 'lifeComplete':
              later(() => flash(t('v3.line.complete'), 6000), 1200);
              break;
            case 'strokeAccepted':
              if (isV3Mode()) {
                // V8: 획 씻기 없음. 마시고 대답은 홈에서. 12-02 결정 1: 건네기는 몸에 붙는 획이 없어 획 붙는 소리를 내지 않는다(리뷰 L1)
                if (returnTimer.current) clearTimeout(returnTimer.current);
                returnTimer.current = setTimeout(() => setMode('home'), V3_RETURN_MS);
                break;
              }
              sound.play('strokeAttach');
              later(() => sound.play('mongJoy'), 900);
              setWashOpen(true);
              later(() => setWashOpen(false), sim.WASH_WINDOW_MS);
              if (returnTimer.current) clearTimeout(returnTimer.current);
              returnTimer.current = setTimeout(() => setMode('home'), STROKE_RETURN_MS);
              if (st.strokesTotal === 1) later(() => flash(t('line.firstStroke'), 4000), 1800);
              break;
            case 'strokeRejected':
              flash(e.reason === 'used' && washOpenRef.current ? t('line.washHint') : rejectText(e.reason));
              break;
            case 'strokeWashed':
              if (returnTimer.current) clearTimeout(returnTimer.current);
              setWashOpen(false);
              setStrokeKey((k) => k + 1);
              flash(t('line.washed'));
              break;
            case 'notSleepy':
              flash(t('line.notSleepy'));
              break;
            case 'rehydrated':
              flash(t('line.rehydrated'));
              break;
            case 'slept':
              // 연적으로 재웠을 때만(정산 중 잠에서는 묻지도 예약하지도 않는다, 리뷰 C2)
              if (ev?.type === 'putToSleep') {
                sound.play('sleepDrop');
                onPutToSleep(st);
              }
              break;
            case 'woke':
              quiet.current = quietStep(quiet.current, { type: 'woke' });
              setQuietUntil(quiet.current.until);
              {
                const nextCrisis = crisisOnWake(crisisSessionRef.current, st.dayIndex);
                if (nextCrisis !== crisisSessionRef.current) {
                  crisisSessionRef.current = nextCrisis;
                  setCrisisSession(nextCrisis);
                }
              }
              setNotifPrompt(false);
              if (AppState.currentState === 'active') void cancelMorning();
              break;
            case 'named':
              // 인장 '탁'은 이름 인장 순간 한 곳에서만(D-14 개정, sound-v0 8절)
              sound.play('sealTak');
              break;
            case 'cardDeveloped': {
              const b = getSnapshot().v3;
              const cardMourn = b ? v3.cardSceneOf({ sim: st, v3: b }, e.card).grief : false;
              if (cardMourn) {
                sound.setHapticsQuiet(true);
                haptics.setQuiet(true);
              }
              sound.play('morningLift');
              setDeveloped({ card: e.card, line: e.line });
              // V58: 이 아이의 밤에서 처음 나온 말 사물이 곁에 놓인 아침이면, 카드를 닫고 낮 홈에 들어갈 때 몽망이가 한 번 고개를 돌린다(기존 반김 몸짓,
              // 글자·소리·햅틱 0). 이미 줄 선 반김이 있으면 그 반김이 고개 돌림이므로 겹치지 않는다. 판정은 core(중립 풀·애도 날·두 번째 사물은 null)
              {
                const f = getV3();
                const first = f ? v3.firstObjectOf(f, e.card) : null;
                if (first && greetQueue.current.greet === null) {
                  greetQueue.current = { ...greetQueue.current, greet: () => {
                    const c = firstObjectCue(first, ++cueSeq.current);
                    if (c) setCue(c);
                  } };
                }
              }
              // V50 한 아침 권함 하나: 공유(이레 아침 앱 안 공유 줄) > 평점(이레 다음 아침 이후 딱 한 번, 먼저 기록) > 알림 권한 사전 문구. 애도 날·잠든 동안은 미룸/0
              {
                const m0 = getSnapshot().meta;
                // 아직 꿈 공책(st.cards)에 없는 카드도 다루는 cardSceneOf — cardScenes().get()은 없으면 undefined라 애도 날 권함이 샐 수 있다
                const ask = reviewAsker.onCardDeveloped(e.line, {
                  mourn: cardMourn,
                  notifPending: m0.notifEnabled && !m0.notifAsked,
                  lightReturn: lightReturn.current,
                });
                if (ask === 'notif') notifDue.current = true;
              }
              break;
            }
            default:
              break;
          }
        }
        // 72h 이상·기다림 뒤 첫 터치(몸): 큰 반김 또는 그 단계의 기쁨(머뭇거림이 끝난 뒤)
        if (jeongOn && ev?.type === 'tap' && ev.target === 'body' && firstTouch.current) {
          const f = firstTouch.current;
          firstTouch.current = null;
          if (f.cue === 'big') quiet.current = quietStep(quiet.current, { type: 'touch', now: Date.now(), notBefore: f.notBefore });
          if (f.cue === 'big') setQuietUntil(quiet.current.until);
          later(() => {
            greetCue(f.cue, f.intensity);
            if (f.cue === 'big') {
              // 큰 반김 = 기쁨 1.5배 + 이름 가락 2회(가락이 꺼져 있으면 기쁨 소리 한 번)
              const s2 = getSnapshot().state;
              if (s2 && isOn('nameMelody')) {
                const m = sim.melodyOfState(s2);
                sound.playMelody(nameMelodySound(m.id), m.rate);
                later(() => sound.playMelody(nameMelodySound(m.id), m.rate), 1200);
              } else sound.play('mongJoy');
            }
          }, Math.max(0, f.notBefore - Date.now()));
        }
        // I-262 하던 일 중 처음 터치 = 즉시 반김(위 첫 터치 몸짓과 한 터치로 겹치지 않게 맨 뒤에). 앱을 닫으면 하던 일을 거둔다
        if (ev?.type === 'tap') finishBusy();
        else if (ev?.type === 'appBackground') dropBusy();
    };
    const off = onEffects(handle);
    // 콜드 스타트의 반김은 구독 전에 났다 — 한 번 꺼내 같은 길로 보낸다
    const booted = takeBootGreeting();
    const st0 = getSnapshot().state;
    if (booted.length > 0 && st0) handle(booted, null, st0);
    return () => {
      dropBusy();
      off();
    };
  }, [flash, announce, later, width, height, mealAsk]);


  /** 재우기 직후: 권한이 있으면 바로 예약. 처음이면 묻지 않는다 — 잠든 뒤 ~ 깸 사이 권한 요청 0(V49). 사전 문구는 다음 아침 권함 큐(V50)가 낮 홈에서 띄운다 */
  const onPutToSleep = (st: sim.State) => {
    const m = getSnapshot().meta;
    if (!m.notifEnabled) return;
    void permission().then((p) => {
      if (p === 'granted') void scheduleMorning(wakeAtReal(st));
    });
  };
  const answerPrompt = useCallback((yes: boolean) => {
    setNotifPrompt(false);
    if (!yes) {
      setMeta({ notifAsked: true, notifEnabled: false });
      return;
    }
    setMeta({ notifAsked: true });
    if (mealOpt && v3On) dispatch({ type: 'mealNudge', on: true });
    void requestPermission().then((p) => {
      if (p === 'granted') recordNotifOk();
      const st = getSnapshot().state;
      if (p === 'granted' && st?.phase === 'asleep') void scheduleMorning(wakeAtReal(st));
    });
  }, [mealOpt, v3On]);
  /** 공방 노트 밥 알림 토글(V29): 켤 때는 onNotif와 같은 권한 규칙, 끌 때는 예약을 바로 지운다. 예약 자체는 다음 백그라운드 때 건다 */
  const onMealNudge = (on: boolean) => {
    dispatch({ type: 'mealNudge', on });
    if (!on) {
      void cancelMealNudge();
      return;
    }
    void permission().then(async (p) => {
      if (p === 'undetermined') {
        p = await requestPermission();
        if (p === 'granted') recordNotifOk();
      }
      if (p === 'denied') {
        flash(t('line.notifDenied'));
        openSettings();
      }
    });
  };
  /** 공방 노트 알림 토글: 끄면 예약 취소, 켜면 권한 확인(영구 거절이면 기기 설정 안내) */
  const onNotif = (on: boolean) => {
    setMeta({ notifEnabled: on });
    if (!on) {
      void cancelMorning();
      return;
    }
    void permission().then(async (p) => {
      if (p === 'undetermined') {
        p = await requestPermission();
        if (p === 'granted') recordNotifOk(); // 창에서 허용한 때만(이미 허용된 채 켜는 것은 세지 않는다)
      }
      setMeta({ notifAsked: true });
      if (p === 'denied') {
        flash(t('line.notifDenied'));
        openSettings();
        return;
      }
      const st = getSnapshot().state;
      if (st?.phase === 'asleep') void scheduleMorning(wakeAtReal(st));
    });
  };

  /** 이름 짓기 창을 저절로 연다(묻기 기록을 먼저 남긴다 — 건너뛰어도 한 번으로 센다) */
  const openNameAsk = (st: sim.State, then: 'sleep' | null) => {
    setMeta({ nameAsk: sim.recordNameAsk(getSnapshot().meta.nameAsk, st.dayIndex) });
    setNameSheet({ mode: 'ask', then });
  };
  const closeName = (named: boolean) => {
    const then = nameSheet?.then ?? null;
    setNameSheet(null);
    // 이름을 지었으면 인장 '탁' → 몽망이가 이름 쪽을 바라본 뒤 잠든다. 건너뛰면 그대로 잔다
    if (then === 'sleep') later(() => dispatch({ type: 'putToSleep' }), named ? 1400 : 0);
  };
  /** 세로 이름 탭 = 부르기(C 3-1). 대답은 core callReply: 정 0~1·이름 지은 날 = '응?', 정 2부터 = 가락 */
  const callName = (): 'turn' | 'melody' => {
    if (sleepRelease.current?.isActive()) return 'turn';
    const st = getSnapshot().state;
    if (!st) return 'turn';
    // v3: 부르기도 정 한 칸 — 대답은 core가 공방과 같은 정 값으로 정한다(called 효과). v2는 그대로 sim.callReply
    // 플래그 jeong이 꺼져 있으면 M4 이전 v3 그대로(부르기 이벤트 없음 — 정에 세지 않고 대답은 sim.callReply, 리뷰 M2)
    const called = isV3Mode() && isOn('jeong') ? dispatch({ type: 'call', melody: isOn('nameMelody') }).find((e) => e.type === 'called') : undefined;
    const reply = called && called.type === 'called' ? called.reply : sim.callReply(st, { melody: isOn('nameMelody') });
    const who = displayName(st) ?? t('name.default');
    if (reply === 'melody') {
      const m = sim.melodyOfState(st);
      sound.playMelody(nameMelodySound(m.id), m.rate);
      announce(t('name.reply.melody.a11y', { name: who }));
    } else {
      sound.play('mongWait');
      announce(t('name.reply.turn.a11y', { name: who }));
    }
    return reply;
  };

  const kind: Kind = !state || introPlaying
    ? 'intro'
    : developed || (state.phase === 'awake' && state.pendingCard)
      ? 'morning'
      : state.phase === 'asleep'
        ? 'night'
        : mode === 'stroke'
          ? 'stroke'
          : 'day';

  // V50: 뽑힌 알림 권한 사전 문구는 낮 홈에 들어선 뒤에 띄운다(애도·잠든 동안은 큐가 이미 거름)
  useEffect(() => {
    if (kind === 'day' && notifDue.current) {
      notifDue.current = false;
      setNotifPrompt(true);
    }
    if (kind === 'night') notifDue.current = false;
  }, [kind]);
  // 낮 홈에 들어가면 미뤄 둔 반김·정 자막을 보인다(아침 카드를 닫은 뒤 등)
  kindRef.current = kind;
  useEffect(() => {
    const q = greetQueue.current;
    if (kind !== 'day' || (q.greet === null && q.captions.length === 0)) return;
    greetQueue.current = emptyGreetQueue();
    later(() => {
      q.greet?.();
      q.captions.forEach((sig) => showCaptionRef.current?.(sig));
    }, 600);
  }, [kind, later]);

  // 언마운트 시 진행 중인 연적 풀림 확정 및 일회성 문구·복귀 타이머 정리
  useEffect(
    () => () => {
      sleepRelease.current?.flush();
      if (lineTimer.current) clearTimeout(lineTimer.current);
      if (returnTimer.current) clearTimeout(returnTimer.current);
    },
    [],
  );

  // ── 환경음: 낮 = 종이 공기, 밤·아침 물 = 밤 물소리(조수가 다 찬 2400ms 뒤). 엔진이 원하는 환경음을 기억한다 ──
  const prevKind = useRef<Kind>('intro');
  useEffect(() => {
    if (phase1Open || v5HanokActive) {
      sound.stop('paperAir');
      sound.stop('nightAmbience');
      return;
    }
    const wet = kind === 'night' || (kind === 'morning' && !developed);
    let t: ReturnType<typeof setTimeout> | null = null;
    if (wet) {
      t = setTimeout(
        () => {
          sound.stop('paperAir');
          sound.play('nightAmbience');
        },
        prevKind.current === 'day' ? 2400 : 0,
      );
    } else if (kind !== 'intro') {
      sound.stop('nightAmbience');
      sound.play('paperAir');
    }
    prevKind.current = kind;
    return () => {
      if (t) clearTimeout(t);
    };
  }, [kind, developed, phase1Open, v5HanokActive]);

  // 낮 홈을 벗어나면(밤·아침·긋기 전환) 누르고 있던 문지르기·갈기 루프 소리가 남지 않게 멈춘다
  useEffect(() => {
    if (kind !== 'day') {
      sound.stop('rub');
      sound.stop('inkGrind');
    }
  }, [kind]);

  // 실제 기기 상태바 밝기 동기화(밤 수면·물 위 아침·어두운 카드 크게 보기 = 'light', 한지 화면·덮개 = 'dark')
  const baseStatusBarStyle = statusBarStyleOf({
    futureSave: snap.futureSave,
    kind,
    morningDeveloped: developed !== null,
    lightFullCover: nameSheet !== null || wordSheet.cover || (noteOpen && noteTagOpen),
    darkFullCover: noteOpen && noteViewerOpen,
  });
  // Dark attic / night sky views (night_ritual, night_slumber, empty_attic, outing, postcard) use light status bar text for CR >= 7:1.
  // v5.0 Hanok Estate default home preserves 'dark' status bar style on warm hanji/daecheongmaru chrome.
  const statusBarStyle = v5HanokActive
    ? 'dark'
    : phase1Open
      ? phase1ActiveView === 'night_ritual' ||
        phase1ActiveView === 'night_slumber' ||
        phase1ActiveView === 'empty_attic' ||
        phase1ActiveView === 'outing' ||
        phase1ActiveView === 'postcard'
        ? 'light'
        : 'dark'
      : baseStatusBarStyle;
  useEffect(() => {
    if (phase1Open) {
      setPhase1ActiveView(phase1InitialView);
    }
    return () => undefined;
  }, [phase1Open, phase1InitialView]);
  useEffect(() => {
    onStatusBarStyle?.(statusBarStyle);
  }, [statusBarStyle, onStatusBarStyle]);

  // 벼루 시트 갈기: 0.1초마다 칸을 다시 그리고 6칸에 닿으면 저절로 멈춘다. 시트가 안 보이면(닫기·잠·아침·화면 내림) 멈춘다(간 만큼 남음, D-03)
  const inkSheetShown = inkSheetOpen && kind === 'day';
  useEffect(() => {
    if (sheetGrindStart == null) return;
    const iv = setInterval(() => {
      setGrindNow(Date.now());
      sheetGrind({ type: 'tick', at: Date.now() });
    }, 100);
    return () => clearInterval(iv);
  }, [sheetGrindStart, sheetGrind]);
  useEffect(() => {
    if (!inkSheetShown) sheetGrind({ type: 'hide', at: Date.now() });
  }, [inkSheetShown, sheetGrind]);
  useEffect(() => () => sheetGrind({ type: 'hide', at: Date.now() }), [sheetGrind]);

  // 낮 홈이 아니게 되면(잠·아침) 열려 있던 한 마디 시트를 닫고 입력칸을 새로 만든다(다음 날 어제 글자가 다시 보이지 않게, 리뷰 H2)
  useEffect(() => {
    if (kind !== 'day' && kind !== 'stroke') setWordSheet((cur) => (cur.open ? wordSheetClose(cur) : cur));
  }, [kind]);

  // 첫 밤 안심 문구(한 번): 밤 화면에 들어가면 표시하고 기록
  const soothe = kind === 'night' && !meta.firstNightShown;
  useEffect(() => {
    if (soothe) {
      const t = setTimeout(() => setMeta({ firstNightShown: true }), 4000);
      return () => clearTimeout(t);
    }
  }, [soothe]);

  // '이름을 눌러 불러 보세요' — 이름을 지은 뒤 처음 보는 낮 홈에서 한 번(밤에 지었으면 다음 낮에)
  const hintNow = kind === 'day' && namingOn && !!state?.name && !meta.callHintShown && nameSheet === null;
  useEffect(() => {
    if (!hintNow) return;
    const tm = setTimeout(() => {
      flash(t('name.callHint'), 4000);
      setMeta({ callHintShown: true });
    }, 2200);
    return () => clearTimeout(tm);
  }, [hintNow, flash]);

  // 첫날(꿈 카드 0장) 낮 홈: 잠들기 전에 알림 사전 문구 한 번. 이름 묻기 창·부르기 힌트·한 마디 입력·위기 쪽지/위기 날과 겹치면 미룬다
  const firstDayNotif = firstDayNotifOf({
    cards: state?.cards.length ?? 0,
    asleep: state?.phase === 'asleep',
    notifPending: meta.notifEnabled && !meta.notifAsked,
    kind,
    busy:
      nameSheet !== null ||
      hintNow ||
      wordSheet.open ||
      inkSheetOpen ||
      noteOpen ||
      crisisSheetOpen ||
      cloudOpen !== false ||
      dataOpen ||
      metricsOpen ||
      release !== null ||
      crisisSession.noteOpen ||
      (state ? isCrisisDay(crisisSession, state.dayIndex) : false),
  });
  useEffect(() => {
    if (!firstDayNotif) return;
    const tm = setTimeout(() => setNotifPrompt(true), 3000);
    return () => clearTimeout(tm);
  }, [firstDayNotif]);

  // 알림 사전 문구는 Modal이 아닌 덮개 View라 Android 하드웨어 뒤로 가기를 직접 받아 닫는다
  const notifPromptShown = notifPrompt && !phase1Open && !v5HanokActive && kind === 'day' && nameSheet === null && !crisisSession.noteOpen && !noteOpen && !crisisSheetOpen && !wordSheet.open && !inkSheetOpen && cloudOpen === false && !dataOpen && !metricsOpen && !release;
  useEffect(() => {
    if (Platform.OS !== 'android' || !notifPromptShown) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      answerPrompt(false);
      return true;
    });
    return () => sub.remove();
  }, [notifPromptShown, answerPrompt]);

  // 사물 등장 순서: 단계가 바뀐 뒤 처음 그리는 낮 홈에서만 차례로 나타난다
  // v3: 하루 의례가 벼루부터라 사물 셋이 처음부터 다 나온다
  const reveal: RevealStage = !v3On && state && state.strokesTotal === 0 && state.dayIndex === 0 ? 'first' : 'all';
  const seenReveal = useRef<RevealStage | null>(null);
  const animateReveal = kind === 'day' && seenReveal.current !== reveal;
  useEffect(() => {
    if (kind === 'day' || kind === 'night') seenReveal.current = reveal;
  }, [kind, reveal]);

  const toW = (x: number, y: number) => ({ x: (x - L.cx) / L.wpx, y: (y - L.oyFor(bodyScaleOf(state?.strokesTotal ?? 0, v3On), look.shape.core.h)) / L.wpx });

  const full = state && snap.v3 ? { sim: state, v3: snap.v3 } : null;
  // v3 아침 꿈 카드 몽망이(12-02 결정): 그 카드의 말(전날 밤)이 사람·관계면 애도 날 값(15%·비킴·엷은 먹·볕 한 자리).
  // 카드가 나올 때 한 번 정한다(카드 뒤 판정이 바뀌어도 다시 그리지 않음). 판정은 화면 카드에만 — 공유·핑·세이브에 싣지 않는다.
  // 전제(리뷰 L4): developed는 v3 dispatch의 cardDeveloped 효과로만 세팅되어 같은 렌더에서 fullRef가 최신이다. v3가 늦게 들어오는
  // 경로(세이브에서 developed 복원 등)가 생겨도 한 번은 다시 정하게 v3 유무를 의존값에 둔다(말결은 안 바뀌므로 결과는 흔들리지 않음)
  const fullRef = useRef(full);
  fullRef.current = full;
  const cardMong = useMemo(() => {
    const f = fullRef.current;
    // 그날 차림: 애도 여부·변주·v3 바탕(같은 바탕 이틀 금지·애도 뒤 이틀 물가 제외 — 저장된 카드·말결로 다시 센다, 세이브 칸 0)
    return developed && f ? cardMongSpec('dream', v3.cardSceneOf(f, developed.card)) : undefined;
  }, [developed, v3On]); // eslint-disable-line react-hooks/exhaustive-deps -- v3On은 fullRef 안의 v3 유무 신호(리뷰 L4)
  // V45 접어 둔 밤(기기 전용 칸) — 공유 제외와 아침 카드 '접어 두기' 표시에 쓴다
  const foldedNights = useMemo(() => (state && snap.v3 ? v3.foldedNights({ sim: state, v3: snap.v3 }) : new Set<number>()), [state, snap.v3]);
  // A16 V43: 7번째 아침(seven-day) 카드 뒤 이레 그림 한 장. 애도 날도 같은 그림(애도 빛은 IreSketch) — shared 옵션 안 씀. v3 세이브가 아니면 없음 → 바로 낮
  const ireMorning = useMemo(() => {
    if (!full || developed?.line.kind !== 'seven-day') return undefined;
    const week = seventhMorningIre(full.v3.life);
    if (week === null) return undefined;
    return { week, sketch: v3.ireSketchLayout(week, v3.ireWeekObjects(full, week)) };
  }, [developed, state, snap.v3]); // eslint-disable-line react-hooks/exhaustive-deps -- full은 state·snap.v3에서 만든다
  const shareRestricted = phase1CrisisTriggered || (state ? isCrisisDay(crisisSession, state.dayIndex) : false);
  // H1: 다음 날 아침 pendingCard/developed.card의 K3 위기 off-by-one 및 애도 아침(pendingCard)까지 위젯 중립 가드로 포함
  const activeMorningCard = developed?.card ?? state?.pendingCard ?? null;
  const widgetCrisis = state ? isCrisisRestrictedCard(crisisSession, state.dayIndex, activeMorningCard) : false;
  const pendingMourn = !!(full && state?.pendingCard && v3.cardSceneOf(full, state.pendingCard).grief);
  const widgetMourn = mournNow || pendingMourn;
  // 위젯 동기화: 시간대·계절 한지 상태 + K3 위기/애도 중립 가드(같은 페이로드는 sync가 중복 차단)
  useEffect(() => {
    syncWidgetValue(state, {
      nowMs: nowT,
      sleepy: !!state && state.phase === 'awake' && sim.canPutToSleep(state, nowT),
      mourn: widgetMourn,
      crisis: widgetCrisis || phase1CrisisTriggered,
      locale,
    });
  }, [state, nowT, widgetMourn, widgetCrisis, phase1CrisisTriggered, locale]);
  const quietActive = !textAllowed(nowT, quietUntil);
  const gentleVariation = useMemo(() => {
    if (!state || kind !== 'day' || reveal !== 'all' || mournNow || shareRestricted || lightReturn.current) return null;
    if (!textAllowed(nowT, quietUntil)) return null;
    return gentleVariationOf({
      nowMs: nowT,
      tzOffsetMin: state.clock.tzOffsetMin,
      cardsCount: state.cards.length,
      dayIndex: state.dayIndex,
    });
  }, [state, kind, reveal, mournNow, shareRestricted, nowT, quietUntil]);
  const gentleNote = gentleVariation ? tIn(locale, gentleVariation.whisperKey) : null;
  /** 스크린리더·목록 보기·스크린리더가 켜진 벼루 시트의 먹 갈기: 한 번에 6칸(H1) */
  const grindForA11y = () => {
    sound.play('inkGrind');
    later(() => sound.stop('inkGrind'), 700, { flushOnUnmount: true });
    dispatch({ type: 'grind', durationMs: A11Y_GRIND_MS });
    const f = getV3();
    if (f) announce(t('v3.word.ink', { n: v3.inkCells(f) }));
  };
  const v3Home: V3Home | null = full
    ? {
        night: v3.nightOf(full),
        ire: v3.nightOf(full) % v3.IRE_NIGHTS === 0 ? v3.nightOf(full) / v3.IRE_NIGHTS : null,
        complete: v3.isComplete(full),
        ink: v3.inkCells(full),
        cue,
        mealSlide,
        onInkstoneTap: () => {
          if (sleepRelease.current?.isActive()) return;
          setInkSheetOpen(true);
        },
        // 스크린리더 벼루 동작: 시트를 열지 않고 첫 열린 종류를 바로 건넨다. 못 건네는 때는 시트와 같은 한 줄만 읽어 준다
        onInkstoneFeed: (kind) => {
          if (sleepRelease.current?.isActive()) return;
          const sh = v3.mealSheet(full);
          const block = kind === 'meal' ? sh.spoon : sh.treat;
          if (block !== 'ok') return announce(block === 'noInk' ? t('v3.inkstone.spoonNoInk') : t(kind === 'meal' ? 'v3.inkstone.again' : 'v3.inkstone.treatAgain'));
          if (kind === 'meal' && sh.meals[0]) dispatch({ type: 'offer', kind: 'meal', item: sh.meals[0] });
          if (kind === 'treat' && sh.treats[0]) dispatch({ type: 'offer', kind: 'treat', item: sh.treats[0] });
        },
        onGrindA11y: () => {
          if (sleepRelease.current?.isActive()) return;
          grindForA11y();
        },
        caption,
        mourn: homeMournOf(state?.cards ?? [], cardScenes),
        heart: v3.heartLookOfState(full, homeMournOf(state?.cards ?? [], cardScenes)),
      }
    : null;

  // 개발 웹 프리뷰(?demo=day|care|mood|walk|night|morning|supporter|settings): 캡처·육안 검수용 결정적 진입(운영 빌드에서는 0 동작)
  useEffect(() => {
    if (!__DEV__ || Platform.OS !== 'web' || typeof window === 'undefined' || demoApplied.current) return;
    const demo = new URLSearchParams(window.location.search).get('demo');
    if (!demo) return;
    demoApplied.current = true;
    if (!getSnapshot().state) {
      install({ x: 0, y: 0 });
    }
    setMeta({ notifAsked: true });
    if (demo === 'care') setCareSheetOpen(true);
    else if (demo === 'mood') setMoodSheetOpen(true);
    else if (demo === 'walk') setWalkSheetOpen(true);
    else if (demo === 'settings') setNoteOpen(true);
    else if (demo === 'supporter') {
      sessionStartRef.current = now() - 120_000;
      setSupporterStoreOverride(true);
      setSupporterSheet({ open: true, source: 'user_settings' });
    } else if (demo === 'night') {
      selectDayMoodInk('calm', now());
      dispatch({ type: 'putToSleep' });
    } else if (demo === 'morning') {
      selectDayMoodInk('warm', now());
      devSleepCycle();
      dispatch({ type: 'developCard' });
    }
    return undefined;
  }, []);

  // K3 위기·애도 관측 시각을 로컬 스토어(mong.dayStudio.v1)에 기록해 이후 72시간 fail-closed 가드를 유지한다
  useEffect(() => {
    if (crisisNow || mournNow) {
      recordCrisisOrMournAt(nowT);
    }
    return undefined;
  }, [crisisNow, mournNow, nowT]);

  const dayStudioGuardDecision = useMemo(
    () =>
      evaluateDayStudioGuard({
        nowMs: nowT,
        phase: state?.phase === 'asleep' ? 'asleep' : 'awake',
        isCrisis: crisisNow,
        isMourn: mournNow,
        lastCrisisOrMournAtMs: dayStudio.lastCrisisOrMournAtMs,
        visitorsEnabled: dayStudio.visitors.enabled,
        isOnboarding: kind === 'intro',
        tzOffsetMin: resolveLocalTzOffsetMin(state?.clock.tzOffsetMin),
      }),
    [nowT, state, crisisNow, mournNow, dayStudio.lastCrisisOrMournAtMs, dayStudio.visitors.enabled, kind],
  );

  const activeMoodBridge = useMemo(() => {
    if (!dayStudio.moodInk) return null;
    const bridge = pickMoodBridgeById(dayStudio.moodInk.moodId, nowT, locale);
    const metaMood = MOOD_META[dayStudio.moodInk.moodId];
    return {
      bridge,
      moodLabel: t(metaMood.labelKey),
    };
  }, [dayStudio.moodInk, nowT, locale]);

  const scroll28Done = Boolean(state && snap.v3 && v3.isComplete({ sim: state, v3: snap.v3 }));

  const supporterGuardFor = useCallback(
    (source: SupporterPromptSource) =>
      evaluatePaywallGuard({
        supporterStore: supporterFlagOn,
        sessionAgeMs: Math.max(0, nowT - sessionStartRef.current),
        screen: kind === 'intro' ? 'IntroScreen' : kind === 'morning' ? 'MorningScreen' : 'GameHome',
        phase: state?.phase === 'asleep' ? 'sleeping' : 'day',
        isCrisis: crisisNow,
        isMourn: mournNow,
        lastCrisisOrMournAtMs: dayStudio.lastCrisisOrMournAtMs,
        nowMs: nowT,
        tzOffsetMin: resolveLocalTzOffsetMin(state?.clock.tzOffsetMin),
        dayIndex: state?.dayIndex ?? 0,
        postcardsShared: dayStudio.postcardsSharedCount,
        scroll28Completed: scroll28Done,
        source,
        dismissedRecently: isSupporterDismissedRecently(dayStudio, nowT),
      }),
    [supporterFlagOn, nowT, kind, state, crisisNow, mournNow, dayStudio, scroll28Done],
  );

  const openSupporterFrom = useCallback(
    (source: SupporterPromptSource) => {
      if (!supporterGuardFor(source).allowed) return;
      setNoteOpen(false);
      setWalkSheetOpen(false);
      setSupporterSheet({ open: true, source });
    },
    [supporterGuardFor],
  );

  let body: ReactNode = null;
  if (snap.futureSave) {
    // 옛 빌드로 내려감: 인트로(첫 탭 = 설치)로 가면 본 세이브를 덮어쓴다 → 안내만(리뷰 M-5)
    return (
      <View style={[styles.fill, styles.update, { backgroundColor: PALETTE.day.bg }]} testID="update-required" accessibilityRole="alert">
        <KText style={styles.updateTitle} serif="title" accessibilityRole="header">
          {t('update.title')}
        </KText>
        <KText style={styles.updateBody}>{t('update.body')}</KText>
      </View>
    );
  }
  if (!phase1Open && !v5HanokActive) {
  if (kind === 'intro') {
    body = (
      <IntroScreen
        captions={__DEV__ && meta.devCaptions}
        shapeLock={isOn('conceptV3')}
        hooks={{
          onBeat: (b) => sound.play(INTRO_BEAT_SOUND[b]),
          onFirstTap: (x, y) => {
            setIntroPlaying(true);
            const lost = getSnapshot().lostSave;
            if (!getSnapshot().state) install(toW(x, y));
            if (lost) later(() => flash(t('line.lostSave'), 6000), 9000);
            dispatch({ type: 'tap', target: 'body', holdMs: 0, ...toW(x, y) });
          },
          onPet: (x, y) => {
            sound.play('pet');
            dispatch({ type: 'tap', target: 'body', holdMs: 0, ...toW(x, y) });
          },
          onDone: () => {
            setIntroPlaying(false);
            flash(isV3Mode() ? t('v3.firstPrompt') : t('line.firstPrompt'), 4500);
          },
        }}
      />
    );
  } else if (!state) {
    body = null;
  } else if (kind === 'morning') {
    body = (
      <MorningScreen
        state={state}
        developed={developed}
        cardMong={cardMong}
        omitNights={shareOmitNights(cardScenes, foldedNights)}
        folded={developed ? foldedNights.has(developed.card.night) : false}
        onFold={developed ? (on) => dispatch({ type: 'fold', night: developed.card.night, on }) : undefined}
        lightReturn={lightReturn.current}
        ire={ireMorning}
        volume={v3On}
        shareRestricted={isCrisisRestrictedCard(crisisSession, state.dayIndex, developed?.card)}
        nowMs={nowT}
        moodBridge={activeMoodBridge ? { moodLabel: activeMoodBridge.moodLabel, scrollLine: activeMoodBridge.bridge.morningHanjiScroll } : null}
        postcardsSharedCount={dayStudio.postcardsSharedCount}
        onPostcardShared={() => recordPostcardShared()}
        onOpenSupporterPostcard={
          supporterGuardFor('postcard_share').allowed ? () => openSupporterFrom('postcard_share') : undefined
        }
        onOpenSupporterIre={
          supporterGuardFor('milestone').allowed ? () => openSupporterFrom('milestone') : undefined
        }
        look={look}
        strokeInks={strokeInks}
        title={full ? (v3.isComplete(full) ? t('v3.complete') : t('v3.morning', { n: Math.max(1, full.v3.life.slept) })) : undefined}
        onDevelop={() => dispatch({ type: 'developCard' })}
        onDone={() => {
          if (state.cards.length === 1) markFirstMorningSeen();
          setDeveloped(null);
          setMode('home');
          // 이름 묻는 때: A 두 번째(첫 재우기에 건너뛴 다음 아침)·B(둘째 날 아침) — 규칙은 core namePromptDue
          const st = getSnapshot().state;
          if (st && !lightReturn.current && namePromptNow(st, 'morning')) openNameAsk(st, null);
        }}
      />
    );
  } else if (kind === 'stroke') {
    const onStroke = (raw: RawPoint[], level: AttachLevel): StrokeRecord | null => {
      const pick = pendingWord.current;
      // v3: 한 마디(판정 끝난 말결) + 붓 한 획을 한 이벤트로(R1 — 판정 뒤에만 영속화)
      const eff =
        v3On && pick
          ? dispatch({
              type: 'write',
              word: { ...v3.storedWordOf(pick.interpretation), lexVer: v3.LEX_VER, source: 'keyboard' },
              chars: pick.chars,
              raw,
              level,
              birthShape: isOn('birthTraits'),
              // M4: 켜졌을 때만 싣는다(꺼짐 = M4 이전 v3 이벤트와 같은 모양 — 한 마디가 정에 세지 않음, 리뷰 M2)
              ...(isOn('jeong') ? { jeong: true } : {}),
            })
          : // M1: 타고남 플래그가 켜져 있으면 그 개체의 체형으로 부착(D-12 개정 ①)
            dispatch({ type: 'stroke', raw, level, birthShape: isOn('birthTraits') });
      if (!eff.some((e) => e.type === 'strokeAccepted')) return null;
      return getSnapshot().state!.strokes.at(-1) ?? null;
    };
    body = (
      <StrokeScreen
        key={strokeKey}
        initial={0}
        game={{
          records: state.strokes,
          onStroke,
          onBrushTap: () => {
            if (returnTimer.current) clearTimeout(returnTimer.current);
            pendingWord.current = null;
            setMode('home');
          },
          v3: v3On,
          washOpen: v3On ? false : washOpen,
          onJarTap: () => !v3On && dispatch({ type: 'washStroke' }),
          assist: screenReader || meta.assistStroke,
          screenReader,
          wetMark: !state.ledger.strokeUsed,
          look,
          strokeInks,
          overlay:
            line !== '' ? (
              <KText style={[ui.line, styles.strokeLine, { top: insets.top + height * 0.16 }]} accessibilityLiveRegion="polite" pointerEvents="none">
                {line}
              </KText>
            ) : null,
        }}
      />
    );
  } else {
    body = (
      <GameHome
        state={state}
        now={nowT}
        line={line}
        listView={meta.listView}
        soothe={soothe}
        reveal={reveal}
        animateReveal={animateReveal}
        look={look}
        inkChoice={inkChoiceOn}
        inkChanging={inkChanging}
        strokeInks={strokeInks}
        naming={namingOn ? { name: displayName(state), onCall: callName } : null}
        v3={v3Home}
        gentleNote={gentleNote}
        quietActive={quietActive}
        releasing={release !== null}
        dayStudio={{
          onOpenCare: () => setCareSheetOpen(true),
          onOpenMood: () => setMoodSheetOpen(true),
          onOpenWalk: () => setWalkSheetOpen(true),
          showVisitors: dayStudioGuardDecision.showMungsilVisitors,
          nightIsolated: dayStudioGuardDecision.nightIsolated,
          moodHint: activeMoodBridge ? { moodLabel: activeMoodBridge.moodLabel, whisper: activeMoodBridge.bridge.nightWhisper } : null,
        }}
        actions={{
          onBrush: () => {
            if (sleepRelease.current?.isActive()) return;
            const f = getV3();
            if (!f) {
              setMode('stroke');
              return;
            }
            const block = v3.writeBlock(f);
            if (block === 'done') flash(t('v3.line.done'), 4000);
            else if (block === 'used') flash(t('v3.line.used'), 4000);
            else if (!block) setWordSheet((cur) => ({ ...cur, open: true }));
          },
          // v3에서는 '획' 문구(12-02 몸 획 폐기) 대신 한 마디 문구 — 웹 미리보기 12-09에서 발견
          onBrushBlocked: () => {
            if (sleepRelease.current?.isActive()) return;
            flash(t(getV3() ? 'v3.line.used' : 'line.brushBlocked'), 4000);
          },
          onGrindStart: () => {
            if (sleepRelease.current?.isActive()) return;
            sound.play('inkGrind');
          },
          onGrindEnd: (ms) => {
            sound.stop('inkGrind');
            if (sleepRelease.current?.isActive()) return;
            dispatch({ type: 'grind', durationMs: ms });
          },
          onSleep: () => {
            if (sleepRelease.current?.isActive()) return;
            // A 시점: 연적을 탭하면 물이 오기 전에 이름 자리가 열린다(잘 수 있을 때만 — 졸리지 않으면 지금처럼 '아직 안 졸려요')
            if (state.phase === 'awake' && sim.canPutToSleep(state, now()) && namePromptNow(state, 'sleep')) {
              openNameAsk(state, 'sleep');
              return;
            }
            // V8 연적 = 내려놓기: 오늘 쓴 말이 있으면 물이 풀어 수면 무늬가 된 뒤(2초) 재운다. 말이 없거나 졸리지 않으면 곧장 보낸다(막지 않음)
            const f = getV3();
            const word = f ? v3.todaysWord(f) : null;
            if (f && state.phase === 'awake') {
              const plan = dropperPlan({ canSleep: sim.canPutToSleep(state, now()), wordToday: word !== null, reduceMotion: isReduceMotion() });
              if (plan.steps[0] !== 'release' || !word) {
                dispatch({ type: 'putToSleep' });
                return;
              }
              sleepRelease.current?.start({
                ms: plan.releaseMs,
                onStartUi: () => setRelease({ key: ++cueSeq.current, strokeId: word.strokeId, motion: plan.motion }),
                onAnnounce: () => announce(t('v3.release.a11y')),
                onEndUi: () => setRelease(null),
                onCommit: () => dispatch({ type: 'putToSleep' }),
              });
              return;
            }
            dispatch({ type: 'putToSleep' });
          },
          onPet: (x, y, holdMs, moveSpeed) => {
            sound.stop('rub');
            if (sleepRelease.current?.isActive()) return;
            if (holdMs < HOLD_MIN_MS) {
              sound.play('pet');
              dispatch({ type: 'tap', target: 'body', holdMs, ...toW(x, y) });
            } else dispatch({ type: 'tap', target: 'body', holdMs, moveSpeed, ...toW(x, y) });
          },
          onRubStart: () => {
            if (sleepRelease.current?.isActive()) return;
            sound.play('rub');
          },
          onPaper: (x, y) => {
            if (sleepRelease.current?.isActive()) return;
            setInkChanging(false); // 먹 바꾸기 중 종이를 누르면 네 자루를 거둔다(그대로 둠)
            dispatch({ type: 'tap', target: 'paper', holdMs: 0, ...toW(x, y) });
          },
          onNote: () => {
            if (sleepRelease.current?.isActive()) return;
            setNoteOpen(true);
          },
          onChooseInk: (ink) => {
            if (sleepRelease.current?.isActive()) return;
            // 먹 고르기(M1, H2): 첫날(첫 밤 전) = 몸의 먹(이미 그은 획도 다시 스밈), 그 뒤 = 먹 바꾸기(새 획에만). 규칙은 sim chooseInk.
            // 이름은 화면에 쓰지 않고 스크린리더에만
            const firstDay = state.dayIndex === 0;
            sound.play('inkGrind');
            later(() => sound.stop('inkGrind'), 700, { flushOnUnmount: true }); // 루프 소리 — 화면이 사라져도 반드시 멈춘다
            dispatch({ type: 'chooseInk', ink });
            setInkChanging(false);
            const name = t('ink.name', { ink });
            announce(firstDay ? t('ink.chosen.a11y', { name }) : t('ink.changed.a11y', { name }));
          },
          onInkName: (ink) => flash(t('ink.name', { ink }), 2400),
        }}
      />
    );
  }
  }

  return (
    <View style={[styles.fill, { backgroundColor: PALETTE.day.bg }]}>
      {!phase1Open && !v5HanokActive && body}
      {release && <WaterRelease key={release.key} strokeId={release.strokeId} motion={release.motion} />}
      {full && (
        <>
          <WordSheet
            key={wordSheet.key}
            visible={wordSheet.open && kind === 'day'}
            covered={wordSheet.cover}
            ink={v3.inkCells(full)}
            names={state?.name?.text ? [state.name.text] : []}
            chips={wordChipsShown(state?.cards.length ?? 0)
              ? activeMoodBridge && dayStudio.moodInk?.dayKey === kstEpochDay(nowT)
                ? chipsThatFit(activeMoodBridge.bridge.suggestedWordChips, v3.inkCells(full))
                : chipsThatFit(WORD_CHIP_KEYS.map((k) => t(k)), v3.inkCells(full))
              : activeMoodBridge
                ? chipsThatFit(activeMoodBridge.bridge.suggestedWordChips, v3.inkCells(full))
                : undefined}
            onClose={() => setWordSheet(wordSheetClose)}
            onPick={(p) => {
              // 12-02 결정 1: 긋기 단계 없음 — 시트를 닫고 바로 건넨다. 붓이 스스로 몽망이에게 닿는 연출은 wordAccepted의 대답 신호(붓 칸에서)
              pendingWord.current = p;
              setWordSheet(wordSheetClose);
              sound.play('handover'); // V48: 건네기 light 한 번(소리 없음)
              dispatch(handoverEvent(p, { birthShape: isOn('birthTraits'), jeong: isOn('jeong') }));
            }}
          />
          <InkstoneSheet
            visible={inkSheetShown}
            sheet={v3.mealSheet(full)}
            grindMode={sheetGrindMode(screenReader)}
            grinding={sheetGrindStart != null}
            grindCells={sheetGrindStep(full.sim.ledger.grindMs, sheetGrindStart == null ? 0 : grindNow - sheetGrindStart).cells}
            onClose={() => setInkSheetOpen(false)}
            onGrindRow={() => {
              if (sheetGrindMode(screenReader) === 'all') {
                // 스크린리더: 시트의 '먹 갈기'는 한 번에 6칸(길게 누르기를 못 해도 한 마디까지, 리뷰 H1)
                setInkSheetOpen(false);
                grindForA11y();
                return;
              }
              // 보는 사용자: 눌러 시작·눌러 멈춤, 길게 누르기와 같은 속도로 칸이 차오른다(리뷰 2차 L-d). 시트는 열린 채라 이어서 한 숟갈을 뜰 수 있다
              sheetGrind({ type: 'press', at: Date.now() });
            }}
            onSpoon={(item) => {
              setInkSheetOpen(false);
              dispatch({ type: 'offer', kind: 'meal', item });
            }}
            onTreat={(item) => {
              setInkSheetOpen(false);
              dispatch({ type: 'offer', kind: 'treat', item });
            }}
            // I-230: 끌기는 스크린리더·애도 날·위기 날(메모리 전용)에 끈다(탭만)
            onDrop={
              dragEnabled({ screenReader, mourn: mournNow, crisis: state ? isCrisisDay(crisisSession, state.dayIndex) : false })
                ? (pick, at) => {
                    const w = layout(width, height);
                    if (!validDrop({ ...at, width, height, insetTop: insets.top, insetBottom: insets.bottom, objectsY: w.objectsY })) return false;
                    mealDrop.current = { x: at.x, y: at.y };
                    setInkSheetOpen(false);
                    dispatch({ type: 'offer', ...pick });
                    mealDrop.current = null; // 받아들여지지 않았으면(규칙 그대로) 남기지 않는다
                    return true;
                  }
                : undefined
            }
          />
        </>
      )}
      {wordSheet.cover && <View style={[StyleSheet.absoluteFill, { backgroundColor: PALETTE.day.bg, zIndex: 100 }]} pointerEvents="none" testID="v3-privacy-cover" />}
      {crisisSession.noteOpen &&
        kind === 'day' &&
        !noteOpen &&
        !crisisSheetOpen &&
        !wordSheet.open &&
        !inkSheetOpen &&
        nameSheet === null &&
        cloudOpen === false &&
        !dataOpen &&
        !metricsOpen &&
        !release && (
          <CrisisNote onOpenContacts={openCrisisContactsFromNote} onClose={closeCrisisNote} />
        )}
      {notifPromptShown && (
        <View
          style={[styles.prompt, { bottom: insets.bottom + 28, maxHeight: Math.max(160, height - insets.top - insets.bottom - 56) }]}
          accessibilityViewIsModal
          onAccessibilityEscape={() => answerPrompt(false)}
          testID="notif-prompt"
        >
          <ScrollView style={styles.promptScroll} contentContainerStyle={styles.promptScrollContent} bounces={false} showsVerticalScrollIndicator={false} testID="notif-prompt-scroll">
            <KText style={styles.promptText}>{t('notif.ask')}</KText>
            <KText style={styles.promptSub}>{t('notif.askSub')}</KText>
            {v3On && mealOfferOn && (
              <Pressable onPress={() => setMealOpt((v) => !v)} style={[styles.promptBtn, styles.mealOptBtn]} accessibilityRole="checkbox" accessibilityState={{ checked: mealOpt }} accessibilityLabel={t('notif.mealOffer')} testID="notif-meal-opt">
                <View style={styles.mealOptRow}>
                  <View style={[styles.mealOptBox, mealOpt && styles.mealOptBoxOn]} />
                  <KText style={[styles.promptSub, styles.mealOptText]}>{t('notif.mealOffer')}</KText>
                </View>
              </Pressable>
            )}
            <View style={styles.promptRow}>
              <Pressable onPress={() => answerPrompt(false)} style={styles.promptBtn} accessibilityRole="button" accessibilityLabel={t('notif.no')} testID="notif-no">
                <KText style={styles.promptBtnText}>{t('notif.no')}</KText>
              </Pressable>
              <Pressable onPress={() => answerPrompt(true)} style={styles.promptBtn} accessibilityRole="button" accessibilityLabel={t('notif.yes')} testID="notif-yes">
                <KText style={[styles.promptBtnText, { color: PALETTE.night.text }]}>{t('notif.yes')}</KText>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      )}
      {kind !== 'intro' && state && (
        <NoteSheet
          visible={noteOpen}
          onClose={() => setNoteOpen(false)}
          onViewerOpenChange={setNoteViewerOpen}
          onTagOpenChange={setNoteTagOpen}
          onCrisis={() => {
            setNoteOpen(false);
            setCrisisSheetOpen(true);
          }}
          onSupporter={
            supporterGuardFor('user_settings').allowed ? () => openSupporterFrom('user_settings') : undefined
          }
          shareRestricted={shareRestricted}
          isCardShareRestricted={(c) => isCrisisRestrictedCard(crisisSession, state.dayIndex, c)}
          state={state}
          cardMongOf={cardScenes && full ? (c) => cardMongSpec('dream', cardScenes.get(c.night) ?? v3.cardSceneOf(full, c)) : undefined}
          meta={meta}
          now={nowT}
          saveError={snap.saveError}
          onMeta={(p) => {
            setMeta(p);
            // 언어를 바꾸면 이미 예약한 아침 알림 문구도 새 언어로(권한이 있을 때만, scheduleMorning이 확인)
            const st = getSnapshot().state;
            if (p.lang !== undefined && getSnapshot().meta.notifEnabled && st?.phase === 'asleep') void scheduleMorning(wakeAtReal(st));
          }}
          onNotif={onNotif}
          mealNudge={full ? { on: full.v3.meal.nudgeOptIn, offer: mealOfferOn } : undefined}
          onMealNudge={onMealNudge}
          onTimes={(b, m) => dispatch({ type: 'setTimes', bedtimeLocalMin: b, morningLocalMin: m })}
          onInkChange={() => {
            setNoteOpen(false);
            setMode('home');
            setInkChanging(true);
          }}
          cloud={
            cloudFlag && cloudDeps
              ? {
                  state: cloudRowState(readRecord(kv)),
                  open: () => {
                    setNoteOpen(false);
                    setCloudOpen('default');
                  },
                  // C12f 맡긴 것 보기: 켜짐 기록일 때만(옮겨 감·지우기 확인 중에는 맡겨 두기 시트가 먼저다)
                  view: readRecord(kv)?.state === 'on'
                    ? () => {
                        setNoteOpen(false);
                        setDataOpen(true);
                      }
                    : undefined,
                  oldNote: (() => {
                    const m = readUnconfirmedDelete(kv);
                    return m ? (m.creature ?? '?') : null;
                  })(),
                  parked: readParkedList(kv, nowT).map((p) => ({
                    id: p.id,
                    until: bornDate(p.at + PARKED_DAYS * 86_400_000, tzOffsetNow()),
                    expired: p.expired,
                    open: () => {
                      setNoteOpen(false);
                      setCloudOpen(`parked:${p.id}`);
                    },
                  })),
                  revert: (() => {
                    const pre = readPreRestore(kv, nowT);
                    if (!pre) return null;
                    return {
                      until: bornDate(pre.at + PRE_RESTORE_DAYS * 86_400_000, tzOffsetNow()),
                      expired: pre.expired,
                      open: () => {
                        setNoteOpen(false);
                        setCloudOpen('revert');
                      },
                    };
                  })(),
                }
              : undefined
          }
          metrics={
            METRICS_SETTING_CONNECTED
              ? {
                  on: metricsSetting(kv, now(), tzOffsetNow()).kind === 'on',
                  open: () => {
                    setNoteOpen(false);
                    setMetricsOpen(true);
                  },
                }
              : undefined
          }
          onName={
            namingOn
              ? () => {
                  setNoteOpen(false);
                  setNameSheet({ mode: state.name ? 'rename' : 'ask', then: null });
                }
              : undefined
          }
        />
      )}
      <CrisisContactsSheet visible={crisisSheetOpen} onClose={() => setCrisisSheetOpen(false)} />
      {kind === 'day' && state && (
        <>
          <BreatheCareSheet
            visible={careSheetOpen}
            nowMs={nowT}
            mourn={mournNow || dayStudioGuardDecision.crisisOrMournQuiet}
            onClose={() => setCareSheetOpen(false)}
          />
          <MoodInkSheet
            visible={moodSheetOpen}
            nowMs={nowT}
            onClose={() => setMoodSheetOpen(false)}
          />
          <WalkMungsilSheet
            visible={walkSheetOpen}
            nowMs={nowT}
            allowVisitors={dayStudioGuardDecision.showMungsilVisitors}
            allowWalkLetters={dayStudioGuardDecision.showWalkLetters}
            onOpenSupporter={
              supporterGuardFor('milestone').allowed ? () => openSupporterFrom('milestone') : undefined
            }
            onClose={() => setWalkSheetOpen(false)}
          />
        </>
      )}
      {supporterFlagOn && (
        <SupporterSheet
          visible={supporterSheet.open}
          source={supporterSheet.source}
          guardDecision={supporterGuardFor(supporterSheet.source)}
          onDismissFree={() => recordSupporterDismissed(nowT)}
          onClose={() => setSupporterSheet((cur) => ({ ...cur, open: false }))}
        />
      )}
      {METRICS_SETTING_CONNECTED && <MetricsSheet visible={metricsOpen} onClose={() => setMetricsOpen(false)} kv={kv} now={now} tzOffsetMin={tzOffsetNow} />}
      {cloudFlag && cloudDeps && (
        <MyDataSheet
          visible={dataOpen}
          onClose={() => setDataOpen(false)}
          onDelete={() => {
            setDataOpen(false);
            setCloudOpen('delete');
          }}
          deps={cloudDeps}
          tzOffsetMin={tzOffsetNow}
        />
      )}
      {cloudFlag && cloudDeps && <CloudSheetHost visible={cloudOpen !== false} entry={cloudOpen === false || cloudOpen === 'default' ? undefined : cloudOpen} onClose={() => setCloudOpen(false)} deps={cloudDeps} tzOffsetMin={tzOffsetNow} />}
      {nameSheet && state && (
        <NameSheet
          mode={nameSheet.mode}
          sealSeed={state.birth.sealSeed}
          initial={nameSheet.mode === 'rename' ? (state.name?.text ?? undefined) : undefined}
          onConfirm={(text) => dispatch({ type: 'setName', text })}
          onClose={closeName}
        />
      )}
      {(kind === 'day' || kind === 'night') &&
        state &&
        !stageAOpen &&
        !phase1Open &&
        !v5HanokActive &&
        !noteOpen &&
        !wordSheet.open &&
        !inkSheetOpen &&
        !crisisSheetOpen &&
        !careSheetOpen &&
        !moodSheetOpen &&
        !walkSheetOpen && (
          <View style={[styles.entryBtnGroup, { top: Math.max(insets.top + 10, 14) }]}>
            <Pressable
              onPress={() => setStageAOpen(true)}
              style={[
                styles.stageAEntryBtn,
                kind === 'night' && styles.stageAEntryBtnNight,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('stageA.study.enterStageA')}
              testID="open-stage-a-btn"
            >
              <KText style={[styles.stageAEntryText, kind === 'night' && styles.stageAEntryTextNight]}>
                {t('stageA.study.enterStageA')}
              </KText>
            </Pressable>
            {kind === 'day' && (
              <Pressable
                onPress={() => {
                  setPhase1InitialView('maru');
                  setPhase1Open(true);
                }}
                style={styles.stageAEntryBtn}
                accessibilityRole="button"
                accessibilityLabel={t('phase1.entry.openMaru')}
                testID="open-phase1-maru-btn"
              >
                <KText style={styles.stageAEntryText}>{t('phase1.entry.openMaru')}</KText>
              </Pressable>
            )}
            {kind === 'night' && (
              <Pressable
                onPress={() => {
                  setPhase1InitialView('night_ritual');
                  setPhase1Open(true);
                }}
                style={[styles.stageAEntryBtn, styles.stageAEntryBtnNight]}
                accessibilityRole="button"
                accessibilityLabel={t('phase2.entry.openNight')}
                testID="open-phase2-night-btn"
              >
                <KText style={[styles.stageAEntryText, styles.stageAEntryTextNight]}>
                  {t('phase2.entry.openNight')}
                </KText>
              </Pressable>
            )}
            {v5HanokOn && (
              <Pressable
                onPress={() => setV5HanokOpen(true)}
                style={[styles.stageAEntryBtn, kind === 'night' && styles.stageAEntryBtnNight]}
                accessibilityRole="button"
                accessibilityLabel={HANOK_LEXICON.v5HanokEntryA11y}
                testID="open-v5-hanok-btn"
              >
                <KText style={[styles.stageAEntryText, kind === 'night' && styles.stageAEntryTextNight]}>
                  {HANOK_LEXICON.v5HanokEntryLabel}
                </KText>
              </Pressable>
            )}
          </View>
        )}
      {v5HanokActive && (
        <View style={styles.stageAHost} testID="gameapp-v5-hanok-host">
          <HanokEstateScreen
            storage={kv}
            onBackToClassic={() => setV5HanokOpen(false)}
          />
        </View>
      )}
      {phase1Open && !snap.futureSave && (
        <View style={styles.stageAHost} testID="gameapp-phase1-host">
          <Phase1RaisingShell
            initialView={phase1InitialView}
            enableOnboarding
            notificationPermission={notifPermission}
            quiet={mournNow || crisisNow}
            mongName={state?.name?.text ?? undefined}
            tzOffsetMin={tzOffsetNow()}
            locale={locale}
            weatherMood={phase3WeatherMood}
            onSelectWeatherMood={setPhase3WeatherMood}
            reduceMotion={reduceMotionEnabled}
            audioEnabled={meta.sound.soundEnabled}
            hapticsEnabled={meta.sound.hapticsEnabled}
            nightThemeMode="dark"
            choreographer={ritualChoreographer}
            onSharePostcard={handlePhase3SharePostcard}
            onShareDreamPostcard={handlePhase9ShareDreamPostcard}
            onInkSealUnlocked={handlePhase4SealUnlocked}
            onStampPostcard={handlePhase4StampPostcard}
            onExportArchiveBackup={handlePhase6ExportBackup}
            onRestoreArchiveBackup={handlePhase6RestoreBackup}
            onActiveViewChange={setPhase1ActiveView}
            onCrisisTriggered={() => {
              ritualChoreographer.onCrisisGuardTriggered();
              phase1CrisisTriggeredRef.current = true;
              setPhase1CrisisTriggered(true);
              recordCrisisOrMournAt(now());
              if (state) {
                const nextCrisis = markCrisisDay(crisisSessionRef.current, state.dayIndex);
                if (nextCrisis !== crisisSessionRef.current) {
                  crisisSessionRef.current = nextCrisis;
                  setCrisisSession(nextCrisis);
                }
              }
            }}
            onBackToClassic={() => {
              setPhase1Open(false);
              if (state) {
                syncWidgetValue(state, {
                  nowMs: nowT,
                  mourn: mournNow,
                  crisis: phase1CrisisTriggered || isCrisisDay(crisisSessionRef.current, state.dayIndex),
                  locale,
                  inkMoodId: getStageAState().activeMood,
                });
              }
            }}
          />
        </View>
      )}
      {stageAOpen && state && (
        <View style={styles.stageAHost} testID="gameapp-stage-a-host">
          <StageAShell
            initialTab={kind === 'night' ? 'night' : 'study'}
            initialNightCount={Math.max(1, state.dayIndex + 1)}
            mongName={state.name?.text ?? undefined}
            onBackToClassic={() => {
              setStageAOpen(false);
              syncWidgetValue(state, {
                nowMs: nowT,
                mourn: mournNow,
                crisis: isCrisisDay(crisisSession, state.dayIndex),
                locale,
                inkMoodId: getStageAState().activeMood,
              });
            }}
          />
        </View>
      )}
      {DEV_MENU && (
        <DevPanel
          v3Only={DEV_MENU === 'v3'}
          onSpike={onSpike}
          onReset={() => {
            sleepRelease.current?.cancel();
            setDeveloped(null);
            setMode('home');
            setIntroPlaying(false);
            seenReveal.current = null;
          }}
        />
      )}
    </View>
  );
}

/** 앱이 뒤로 갈 때: 오늘 밤 자동 잠 → 깨는 시각을 sim으로 투영해 예약(권한이 이미 있을 때만, 묻지 않는다) */
function scheduleForBackground() {
  const { state, meta } = getSnapshot();
  if (!state || !meta.notifEnabled) return;
  let s = state;
  if (s.phase === 'awake') {
    const tr = sim.nextTransition(s);
    if (!tr || tr.kind !== 'sleep') return;
    s = sim.tick(s, tr.at + 1).state;
  }
  if (s.phase !== 'asleep') return;
  void scheduleMorning(wakeAtReal(s));
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  update: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32, gap: 14 },
  updateTitle: { fontFamily: SERIF, fontSize: 20, color: PALETTE.day.text, textAlign: 'center', letterSpacing: track.serif(20) },
  updateBody: { fontFamily: SANS, fontSize: 15, lineHeight: 23, color: PALETTE.day.textSub, textAlign: 'center' },
  strokeLine: { color: PALETTE.day.textSub },
  prompt: { position: 'absolute', left: 20, right: 20, zIndex: 15, paddingVertical: 18, paddingHorizontal: 18, borderRadius: 12, backgroundColor: 'rgba(13,17,32,0.82)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(233,226,210,0.35)' },
  promptScroll: { flexShrink: 1 },
  promptScrollContent: { alignItems: 'stretch' },
  promptText: { fontFamily: SERIF, fontSize: 16, color: PALETTE.night.text, textAlign: 'center', letterSpacing: track.serif(16) },
  promptSub: { marginTop: 6, fontFamily: SANS, fontSize: 13, color: PALETTE.night.textSub, textAlign: 'center' },
  mealOptBtn: { marginTop: 8, paddingVertical: 6 },
  mealOptRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  mealOptBox: { width: 16, height: 16, flexShrink: 0, borderRadius: 3, borderWidth: 1, borderColor: 'rgba(233,226,210,0.6)' },
  mealOptBoxOn: { backgroundColor: 'rgba(233,226,210,0.85)' },
  mealOptText: { marginTop: 0, flexShrink: 1, textAlign: 'left' },
  promptRow: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 24, rowGap: 6 },
  promptBtn: { minHeight: 44, minWidth: 88, paddingHorizontal: 10, paddingVertical: 8, justifyContent: 'center', alignItems: 'center' },
  promptBtnText: { fontFamily: SANS, fontSize: 15, color: PALETTE.night.textSub, textAlign: 'center' },
  entryBtnGroup: {
    position: 'absolute',
    left: 16,
    zIndex: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stageAEntryBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: 'rgba(246, 241, 231, 0.90)',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.22)',
  },
  stageAEntryBtnNight: {
    backgroundColor: 'rgba(25, 34, 52, 0.86)',
    borderColor: 'rgba(201, 164, 107, 0.34)',
  },
  stageAEntryText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE.day.text,
  },
  stageAEntryTextNight: {
    color: PALETTE.night.text,
  },
  stageAHost: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 60,
  },
});
