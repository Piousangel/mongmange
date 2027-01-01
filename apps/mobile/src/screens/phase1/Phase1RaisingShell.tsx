// Phase 1 뭉실단 통일 수채·과슈 낮 키우기 통합 쉘(Phase1RaisingShell).
// - usePhase1Raising 실제 상태·액션·위젯 스냅샷(toRaisingWidgetSnapshot)에 100% 직결.
// - [M-1] tzOffsetMin · locale을 syncWidgetValue에 전달하고 useEffect 의존성을 안정화한다.
// - [H-2] onOpenPostcard / onKeepPostcard 시 lastReceipt를 명시적으로 초기화해 스테일 영수증을 차단한다.
// - [M-3] quiet(K3 위기/애도 가드)를 전 하위 뷰(Maru · Sheet · Outing · Growth)에 일관 전파한다.
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MIDS_DURATIONS, getMidsTheme, type MidsThemeMode } from '../../design-system';
import { getLocale, t, tIn, type Locale } from '../../i18n';
import {
  INK_STONE_CATALOG,
  OUTING_DESTINATIONS,
  buildHanjiMemoryArchive,
  buildSafeNightRitualEntry,
  createInitialFirstMeetingState,
  createRitualChoreographer,
  loadFirstMeetingStateSync,
  loadNightRitualEntriesSync,
  localEpochDay,
  replaceNightRitualEntriesSync,
  resolveAppliedPostcardSeal,
  resolveDefaultStorage,
  resolveSeasonalMicroMoment,
  restoreHanjiArchiveBackup,
  saveFirstMeetingStateSync,
  saveNightRitualEntrySync,
  toLocalDateKey,
  toRaisingWidgetSnapshot,
  usePhase1Raising,
  type BojagiPropId,
  type DreamPostcardShareHandlerReturn,
  type ExportHanjiBackupResult,
  type GentleCareId,
  type GrowthBranchId,
  type HanjiBackupRestoreMode,
  type HanjiDreamPostcardResult,
  type InkSealId,
  type InkSealState,
  type InkStoneId,
  type KeyValueStore,
  type ManualWeatherMood,
  type MungsilVisitorId,
  type NightAmbientId,
  type NightRitualEntry,
  type OutingDestinationId,
  type OutingPostcardId,
  type OutingReturnReceipt,
  type Phase1RaisingStore,
  type PostcardCornerStamp,
  type PostcardShareExportResult,
  type RefreshmentId,
  type RestoreHanjiBackupResult,
  type RitualChoreographer,
  type SealCornerPosition,
  type SleepTimerOption,
} from '../../raising';
import { FirstMeetingScrollOverlay } from '../../raising/FirstMeetingScrollOverlay';
import { HanjiDreamPostcardSheet } from '../../raising/HanjiDreamPostcardSheet';
import { HanjiMemoryArchiveSheet } from '../../raising/HanjiMemoryArchiveSheet';
import { prefetchR4DioramaAssets } from '../../ui/motion/dioramaR4Assets';
import { getSafeBackHandler, getSafePlatformOS } from '../../ui/rnRuntimeSafe';
import { syncWidgetValue } from '../../widget/sync';
import {
  HanjiCrossfadeStage,
  NightHanjiSlumberView,
  NightInkstoneRitualView,
} from '../phase2';
import { phase2Sensory } from '../phase2/phase2Sensory';
import { BojagiOutingView, OutingReturnPostcardView } from './BojagiOutingView';
import { GrowthBranchesView } from './GrowthBranchesView';
import { InkSealAlbumSheet } from './InkSealAlbumSheet';
import { MaruHomeView, getReturnWelcomeKey } from './MaruHomeView';
import { RefreshmentCareSheet } from './RefreshmentCareSheet';
import { SeosilDrawerSheet, type SeosilTabId } from './SeosilDrawerSheet';
import { prefetchPhaseArtworks } from './phase1Assets';
import {
  localizeActionReaction,
  localizeCastName,
  localizeVisitorReaction,
} from './phase1LocaleText';

export type Phase1ViewMode =
  | 'maru'
  | 'sheet'
  | 'seosil'
  | 'outing'
  | 'postcard'
  | 'growth'
  | 'seals'
  | 'archive'
  | 'dream_postcard'
  | 'night_ritual'
  | 'night_slumber';

export interface Phase1PostcardNavState {
  readonly view: Phase1ViewMode;
  readonly postcardDest: OutingDestinationId;
  readonly lastReceipt: OutingReturnReceipt | null;
}

/** [H-2] 아카이브 엽서 열기 및 간직 시 스테일 lastReceipt를 반드시 초기화하는 순수 전이 함수 */
export function openArchivePostcardTransition(destId: OutingDestinationId): Phase1PostcardNavState {
  return {
    view: 'postcard',
    postcardDest: destId,
    lastReceipt: null,
  };
}

export function keepPostcardTransition(currentDest: OutingDestinationId): Phase1PostcardNavState {
  return {
    view: 'maru',
    postcardDest: currentDest,
    lastReceipt: null,
  };
}

export interface Phase1DialogueTapState {
  readonly dismissedWelcomeKey: string | null;
  readonly recentDialogueIds: readonly string[];
  readonly dialogueSeed: number;
  readonly reactionLine: string | null;
}

/** [L-2] 방문객 유무(primaryVisitor == null 포함)와 무관하게 returnWelcome 대사 띠 탭 시 닫고 다음 대사로 전환하는 순수 전이 함수 */
export function reduceMaruSpeechTap(
  state: Phase1DialogueTapState,
  input: {
    readonly returnWelcomeKey: string | null;
    readonly currentDialogueId: string;
  },
): Phase1DialogueTapState {
  if (input.returnWelcomeKey && state.dismissedWelcomeKey !== input.returnWelcomeKey) {
    return {
      ...state,
      dismissedWelcomeKey: input.returnWelcomeKey,
      reactionLine: null,
    };
  }
  const nextRecent =
    state.recentDialogueIds[state.recentDialogueIds.length - 1] === input.currentDialogueId
      ? state.recentDialogueIds
      : [...state.recentDialogueIds, input.currentDialogueId];
  return {
    ...state,
    recentDialogueIds: nextRecent.slice(-12),
    dialogueSeed: state.dialogueSeed + 1,
    reactionLine: null,
  };
}

/** [M-2] 야간 직행(view !== 'maru') 및 같은 날·같은 날씨 60초 반복 enterMaru 오발동 차단 순수 판정 */
export function shouldDispatchMaruEntry(input: {
  readonly view: Phase1ViewMode;
  readonly dayKey: number;
  readonly weather: ManualWeatherMood;
  readonly lastEvaluatedKey: string | null;
}): string | null {
  if (input.view !== 'maru' || !Number.isFinite(input.dayKey)) return null;
  const key = `${Math.floor(input.dayKey)}:${input.weather}`;
  if (input.lastEvaluatedKey === key) return null;
  return key;
}

/** [M-2] night_slumber 진입당 1회만 recordNightSlumber를 기록하도록 제어하는 순수 판정 */
export function shouldDispatchNightSlumber(input: {
  readonly view: Phase1ViewMode;
  readonly recordedForCurrentEntry: boolean;
}): boolean {
  return input.view === 'night_slumber' && !input.recordedForCurrentEntry;
}

/** [Phase 8 M-1] quiet 해제 후 동적 세션 래치를 유지하여 Step 2 쓰다듬기 직후 0ms 조기 언마운트를 차단하는 순수 판정 */
export function resolveFirstMeetingSessionState(input: {
  readonly enableOnboarding: boolean;
  readonly effectiveQuiet: boolean;
  readonly view: Phase1ViewMode;
  readonly onboardingSessionOpen: boolean;
  readonly latched: boolean;
  readonly isFreshUser: boolean;
}): { readonly showOverlay: boolean; readonly nextLatched: boolean } {
  if (!input.enableOnboarding || !input.onboardingSessionOpen) {
    return { showOverlay: false, nextLatched: false };
  }
  if (input.effectiveQuiet) {
    return { showOverlay: false, nextLatched: input.latched };
  }
  const canOpenNow = input.view === 'maru' && (input.latched || input.isFreshUser);
  return {
    showOverlay: canOpenNow,
    nextLatched: input.latched || canOpenNow,
  };
}

/** [Wave 2A R2 M-1] 첫 만남 두루마리 노출 중에는 낙관 해금 알림 자동 소멸 타이머를 보류한다 */
export function shouldArmSealUnlockDismissTimer(input: {
  readonly effectiveQuiet: boolean;
  readonly view: Phase1ViewMode;
  readonly showOnboardingOverlay: boolean;
  readonly latestUnlockedSealId: InkSealId | null;
}): boolean {
  return (
    !input.effectiveQuiet &&
    input.view === 'maru' &&
    !input.showOnboardingOverlay &&
    input.latestUnlockedSealId !== null
  );
}

export type Phase1HardwareBackAction =
  | 'close_replay_onboarding'
  | 'return_to_maru'
  | 'passthrough';

/** [Wave 2A R2 M-3] Android 하드웨어 뒤로가기 동작 판정: 리플레이 닫기 -> 하위 뷰에서 마루 복귀 -> 마루에서 OS 전달 */
export function resolvePhase1HardwareBackAction(input: {
  readonly view: Phase1ViewMode;
  readonly replayOnboardingOpen: boolean;
}): Phase1HardwareBackAction {
  if (input.replayOnboardingOpen) return 'close_replay_onboarding';
  if (input.view !== 'maru') return 'return_to_maru';
  return 'passthrough';
}

export interface Phase1RaisingShellProps {
  readonly store?: Phase1RaisingStore;
  readonly nightStorage?: KeyValueStore;
  readonly onboardingStorage?: KeyValueStore;
  readonly enableOnboarding?: boolean;
  readonly initialView?: Phase1ViewMode;
  readonly initialDestination?: OutingDestinationId;
  readonly initialNightStone?: InkStoneId;
  readonly initialNightWhisper?: string;
  readonly initialShowK3?: boolean;
  readonly initialNowMs?: number;
  readonly quiet?: boolean;
  readonly mongName?: string;
  readonly tzOffsetMin?: number;
  readonly locale?: Locale;
  readonly weatherMood?: ManualWeatherMood;
  readonly onSelectWeatherMood?: (mood: ManualWeatherMood) => void;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly nightThemeMode?: MidsThemeMode;
  readonly isSubmittingNightRitual?: boolean;
  readonly nightRitualError?: boolean;
  readonly choreographer?: RitualChoreographer;
  readonly onSharePostcard?: (result: PostcardShareExportResult) => void;
  readonly onShareDreamPostcard?: (
    result: HanjiDreamPostcardResult,
  ) => DreamPostcardShareHandlerReturn;
  readonly onInkSealUnlocked?: (sealIds: readonly InkSealId[]) => void;
  readonly onStampPostcard?: (stamp: PostcardCornerStamp) => void;
  readonly onExportArchiveBackup?: (
    result: ExportHanjiBackupResult,
  ) => boolean | Promise<boolean> | void;
  readonly onRestoreArchiveBackup?: (result: RestoreHanjiBackupResult) => void;
  readonly onCrisisTriggered?: () => void;
  readonly onActiveViewChange?: (view: Phase1ViewMode) => void;
  readonly onBackToClassic?: () => void;
}

export function Phase1RaisingShell({
  store,
  nightStorage,
  onboardingStorage,
  enableOnboarding = true,
  initialView = 'maru',
  initialDestination = 'gyeongju',
  initialNightStone = 'celadon',
  initialNightWhisper = '',
  initialShowK3 = false,
  initialNowMs,
  quiet = false,
  mongName,
  tzOffsetMin,
  locale,
  weatherMood,
  onSelectWeatherMood,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  nightThemeMode = 'light',
  isSubmittingNightRitual = false,
  nightRitualError = false,
  choreographer: injectedChoreographer,
  onSharePostcard,
  onShareDreamPostcard,
  onInkSealUnlocked,
  onStampPostcard,
  onExportArchiveBackup,
  onRestoreArchiveBackup,
  onCrisisTriggered,
  onActiveViewChange,
  onBackToClassic,
}: Phase1RaisingShellProps) {
  const [view, setView] = useState<Phase1ViewMode>(initialView);
  const [liveNowMs, setLiveNowMs] = useState<number>(() => initialNowMs ?? Date.now());
  const [reactionLine, setReactionLine] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<OutingReturnReceipt | null>(null);
  const [postcardDest, setPostcardDest] = useState<OutingDestinationId>(initialDestination);
  const [selectedStone, setSelectedStone] = useState<InkStoneId>(initialNightStone);
  const [nightQuietGuard, setNightQuietGuard] = useState<boolean>(initialShowK3);
  const [nightSleepTimer, setNightSleepTimer] = useState<SleepTimerOption>('off');
  const [localWeather, setLocalWeather] = useState<ManualWeatherMood>(weatherMood ?? 'clear');
  const [recentDialogueIds, setRecentDialogueIds] = useState<readonly string[]>([]);
  const [dialogueSeed, setDialogueSeed] = useState<number>(0);
  const [dismissedWelcomeKey, setDismissedWelcomeKey] = useState<string | null>(null);
  const [refreshmentPulseKey, setRefreshmentPulseKey] = useState<number>(0);
  const [carePulseKey, setCarePulseKey] = useState<number>(0);
  const [directPetCount, setDirectPetCount] = useState<number>(0);
  const [quietRestMode, setQuietRestMode] = useState<boolean>(false);
  const [seosilInitialTab, setSeosilInitialTab] = useState<SeosilTabId>('memory');
  const [replayOnboardingSession, setReplayOnboardingSession] = useState<{
    readonly key: number;
    readonly storage: KeyValueStore;
  } | null>(null);

  const effectiveReduceMotion = reduceMotion || quietRestMode;
  const effectiveAudioEnabled = audioEnabled && !quietRestMode;
  const effectiveHapticsEnabled = hapticsEnabled && !quietRestMode;

  const reduceMotionRef = useRef(effectiveReduceMotion);
  reduceMotionRef.current = effectiveReduceMotion;
  const ownedChoreographerRef = useRef<RitualChoreographer | null>(null);
  if (!injectedChoreographer && !ownedChoreographerRef.current) {
    ownedChoreographerRef.current = createRitualChoreographer({
      isReduceMotion: () => reduceMotionRef.current,
    });
  }
  const activeChoreographer = injectedChoreographer ?? ownedChoreographerRef.current!;

  const activeLocale: Locale = locale ?? getLocale();
  const activeWeather: ManualWeatherMood = onSelectWeatherMood ? (weatherMood ?? localWeather) : localWeather;
  const resolvedTzOffsetMin =
    tzOffsetMin !== undefined && Number.isFinite(tzOffsetMin)
      ? Math.round(tzOffsetMin)
      : -(new Date(liveNowMs).getTimezoneOffset());
  const effectiveQuiet = quiet || nightQuietGuard;

  useEffect(() => {
    onActiveViewChange?.(view);
    return () => undefined;
  }, [view, onActiveViewChange]);

  useEffect(() => {
    activeChoreographer.setQuietMode(effectiveQuiet);
    return () => undefined;
  }, [activeChoreographer, effectiveQuiet]);

  // Phase 9 K3 109 / quietMode 0ms immediate sheet close when dream_postcard is open
  useEffect(() => {
    if (effectiveQuiet && view === 'dream_postcard') {
      setView('maru');
    }
    return () => undefined;
  }, [effectiveQuiet, view]);

  // [Wave 2A R2 H-3] Clear replay onboarding session immediately when quiet/K3 activates (no zombie re-appearance)
  useEffect(() => {
    if (effectiveQuiet && replayOnboardingSession !== null) {
      setReplayOnboardingSession(null);
    }
    return () => undefined;
  }, [effectiveQuiet, replayOnboardingSession]);

  // [Wave 2A R2 M-3] Android hardware BackHandler: close replay or return from subviews to maru without exiting app
  const backStateRef = useRef<{
    readonly view: Phase1ViewMode;
    readonly replayOpen: boolean;
  }>({ view, replayOpen: replayOnboardingSession !== null });
  backStateRef.current = { view, replayOpen: replayOnboardingSession !== null };

  useEffect(() => {
    if (getSafePlatformOS() !== 'android') {
      return () => undefined;
    }
    const bh = getSafeBackHandler();
    if (!bh) {
      return () => undefined;
    }
    const sub = bh.addEventListener('hardwareBackPress', () => {
      const action = resolvePhase1HardwareBackAction({
        view: backStateRef.current.view,
        replayOnboardingOpen: backStateRef.current.replayOpen,
      });
      if (action === 'close_replay_onboarding') {
        setReplayOnboardingSession(null);
        return true;
      }
      if (action === 'return_to_maru') {
        if (backStateRef.current.view === 'postcard') {
          setLastReceipt(null);
        }
        setView('maru');
        return true;
      }
      return false;
    });
    return () => {
      sub.remove();
    };
  }, []);

  useEffect(
    () => () => {
      phase2Sensory.disposeAllOneshots();
      if (ownedChoreographerRef.current) {
        ownedChoreographerRef.current.dispose();
        ownedChoreographerRef.current = null;
      } else {
        injectedChoreographer?.stopAll();
      }
    },
    [injectedChoreographer],
  );

  // LOW-1: Non-blocking local artwork pre-warm after shell settles so postcards & night scenes open instantly
  useEffect(() => {
    const id = setTimeout(() => {
      prefetchPhaseArtworks();
      prefetchR4DioramaAssets();
    }, 120);
    return () => {
      clearTimeout(id);
    };
  }, []);
  const resolvedNightStorage = useMemo(
    () => nightStorage ?? resolveDefaultStorage(),
    [nightStorage],
  );
  const resolvedOnboardingStorage = useMemo(
    () => onboardingStorage ?? resolveDefaultStorage(),
    [onboardingStorage],
  );

  const [hasCompletedFirstMeeting, setHasCompletedFirstMeeting] = useState<boolean>(
    () => loadFirstMeetingStateSync(resolvedOnboardingStorage).completed,
  );

  const [nightEntries, setNightEntries] = useState<readonly NightRitualEntry[]>(() =>
    loadNightRitualEntriesSync(resolvedNightStorage),
  );

  const [nightEntry, setNightEntry] = useState<NightRitualEntry | null>(() => {
    const latest = nightEntries[nightEntries.length - 1] ?? null;
    if (latest) return latest;
    if (initialView === 'night_slumber') {
      return {
        dateKey: toLocalDateKey(initialNowMs ?? Date.now(), resolvedTzOffsetMin),
        stoneId: initialNightStone,
        grindStrokes: 2,
        whisperText: initialNightWhisper,
        ambientId: 'quiet',
        linkedFriendId: null,
        linkedDestinationId: null,
        createdAtMs: initialNowMs ?? Date.now(),
      };
    }
    return null;
  });

  useEffect(() => {
    if (initialNowMs !== undefined) return;
    const id = setInterval(() => setLiveNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [initialNowMs]);

  const raising = usePhase1Raising({
    store,
    nowMs: liveNowMs,
    quiet: effectiveQuiet,
    tzOffsetMin: resolvedTzOffsetMin,
    weatherMood: activeWeather,
    reduceMotion,
    locale: activeLocale,
    recentDialogueIds,
    dialogueSeed,
  });

  const onInkSealUnlockedRef = useRef(onInkSealUnlocked);
  onInkSealUnlockedRef.current = onInkSealUnlocked;

  const notifyNewlyUnlocked = (prev: InkSealState, next: InkSealState) => {
    if (effectiveQuiet || !onInkSealUnlockedRef.current || prev.unlockedAtById === next.unlockedAtById) {
      return;
    }
    const newlyUnlocked = (Object.keys(next.unlockedAtById) as InkSealId[]).filter(
      (id) => prev.unlockedAtById[id] === undefined,
    );
    if (newlyUnlocked.length > 0) {
      onInkSealUnlockedRef.current(newlyUnlocked);
    }
  };

  const { enterMaru, recordNightSlumber, dismissSealNotice } = raising;
  const latestUnlockedSealId = raising.latestUnlockedSeal?.id ?? null;
  const liveNowMsRef = useRef(liveNowMs);
  liveNowMsRef.current = liveNowMs;
  const lastMaruEvalKeyRef = useRef<string | null>(null);
  const slumberRecordedRef = useRef<boolean>(false);
  const maruDayKey = localEpochDay(liveNowMs, resolvedTzOffsetMin);

  // [M-2] view === 'maru'일 때만 일자·날씨 조합당 1회 한지 낙관 자동 해금 평가(야간 직행 오해금·60초 폭주 0건)
  useEffect(() => {
    const evalKey = shouldDispatchMaruEntry({
      view,
      dayKey: maruDayKey,
      weather: activeWeather,
      lastEvaluatedKey: lastMaruEvalKeyRef.current,
    });
    if (!evalKey) return;
    lastMaruEvalKeyRef.current = evalKey;
    const tr = enterMaru(liveNowMsRef.current, activeWeather);
    if (
      !effectiveQuiet &&
      tr.effect.type === 'inkSealsEvaluated' &&
      tr.effect.newlyUnlockedIds.length > 0
    ) {
      onInkSealUnlockedRef.current?.(tr.effect.newlyUnlockedIds);
    }
  }, [view, maruDayKey, activeWeather, enterMaru, effectiveQuiet]);

  // [M-2] night_slumber 진입당 1회만 달빛 휴식 낙관 해금 평가(liveNowMs 60초 타이머 의존 제거 -> 폭주 쓰기 0건)
  useEffect(() => {
    if (view !== 'night_slumber') {
      slumberRecordedRef.current = false;
      return;
    }
    if (!shouldDispatchNightSlumber({ view, recordedForCurrentEntry: slumberRecordedRef.current })) {
      return;
    }
    slumberRecordedRef.current = true;
    const tr = recordNightSlumber(liveNowMsRef.current);
    if (
      !effectiveQuiet &&
      tr.effect.type === 'inkSealsEvaluated' &&
      tr.effect.newlyUnlockedIds.length > 0
    ) {
      onInkSealUnlockedRef.current?.(tr.effect.newlyUnlockedIds);
    }
  }, [view, recordNightSlumber, effectiveQuiet]);

  const handleSelectWeatherMood = (mood: ManualWeatherMood) => {
    const nowTs = actionNow();
    setLocalWeather(mood);
    onSelectWeatherMood?.(mood);
    const tr = raising.recordWeatherMood(mood, nowTs);
    if (
      !effectiveQuiet &&
      tr.effect.type === 'inkSealsEvaluated' &&
      tr.effect.newlyUnlockedIds.length > 0
    ) {
      onInkSealUnlockedRef.current?.(tr.effect.newlyUnlockedIds);
    }
    if (!effectiveQuiet) {
      const nextMoment = resolveSeasonalMicroMoment({
        nowMs: nowTs,
        tzOffsetMin: resolvedTzOffsetMin,
        weather: mood,
        locale: activeLocale,
        reduceMotion,
        quietMode: false,
      });
      setReactionLine(nextMoment.poeticLine);
    }
  };

  const PET_REACTION_KEYS = [
    'phase1.maru.petReaction.1',
    'phase1.maru.petReaction.2',
    'phase1.maru.petReaction.3',
    'phase1.maru.petReaction.4',
    'phase1.maru.petReaction.5',
    'phase1.maru.petReaction.6',
  ] as const;

  const completeFirstMeetingInline = (nowTs: number, grantWelcomeTea: boolean) => {
    if (hasCompletedFirstMeeting) return;
    setHasCompletedFirstMeeting(true);
    saveFirstMeetingStateSync(resolvedOnboardingStorage, {
      ...createInitialFirstMeetingState(),
      stepIndex: 2,
      stepId: 'first_tea_to_maru',
      phase: 'completed',
      completed: true,
      skipped: false,
      completedAtMs: nowTs,
      petCompleted: true,
      teaOffered: true,
      offeredRefreshmentId: 'yuja_tea',
    });
    if (grantWelcomeTea && raising.state.care.totalTeaAroma === 0) {
      setRefreshmentPulseKey((k) => k + 1);
      const prevSeals = raising.inkSeals;
      const teaTr = raising.serveRefreshment('yuja_tea', nowTs);
      notifyNewlyUnlocked(prevSeals, teaTr.state.inkSeals);
    }
  };

  const handleDirectPetMongmangi = () => {
    if (effectiveQuiet) return;
    const nowTs = actionNow();
    const wasFirstVisit = !hasCompletedFirstMeeting;
    const prevSeals = raising.inkSeals;
    const tr = raising.gentleCare('pat_head', nowTs);
    notifyNewlyUnlocked(prevSeals, tr.state.inkSeals);
    if (wasFirstVisit) {
      completeFirstMeetingInline(nowTs, true);
    }
    const nextIdx = directPetCount % PET_REACTION_KEYS.length;
    setDirectPetCount((c) => c + 1);
    setReactionLine(tIn(activeLocale, PET_REACTION_KEYS[nextIdx]!));
  };

  const handleFirstVisitTeaGreet = () => {
    if (effectiveQuiet) return;
    const nowTs = actionNow();
    activeChoreographer.triggerRitual('tea_pour', {
      quietMode: effectiveQuiet,
      reduceMotion: effectiveReduceMotion,
      audioEnabled: effectiveAudioEnabled,
      hapticsEnabled: effectiveHapticsEnabled,
    });
    setCarePulseKey((k) => k + 1);
    const prevSeals = raising.inkSeals;
    const petTr = raising.gentleCare('pat_head', nowTs);
    notifyNewlyUnlocked(prevSeals, petTr.state.inkSeals);
    completeFirstMeetingInline(nowTs, true);
    setReactionLine(localizeActionReaction('yuja_tea', activeLocale));
  };

  const handleReplayFirstMeeting = () => {
    if (effectiveQuiet) return;
    const mem = new Map<string, string>();
    const replayStorage: KeyValueStore = {
      getString: (k) => mem.get(k),
      set: (k, v) => {
        mem.set(k, v);
      },
      remove: (k) => {
        mem.delete(k);
      },
    };
    setReplayOnboardingSession((prev) => ({
      key: (prev?.key ?? 0) + 1,
      storage: replayStorage,
    }));
    setView('maru');
  };

  const currentWelcomeKey = getReturnWelcomeKey(raising.returnWelcome);
  const effectiveReturnWelcome =
    raising.returnWelcome && dismissedWelcomeKey !== currentWelcomeKey ? raising.returnWelcome : null;

  const handleDismissReturnWelcome = () => {
    if (currentWelcomeKey) {
      setDismissedWelcomeKey(currentWelcomeKey);
    }
    setReactionLine(null);
  };

  const handleCycleDialogue = () => {
    const next = reduceMaruSpeechTap(
      {
        dismissedWelcomeKey,
        recentDialogueIds,
        dialogueSeed,
        reactionLine,
      },
      {
        returnWelcomeKey: currentWelcomeKey,
        currentDialogueId: raising.featuredDialogue.id,
      },
    );
    setDismissedWelcomeKey(next.dismissedWelcomeKey);
    setRecentDialogueIds(next.recentDialogueIds);
    setDialogueSeed(next.dialogueSeed);
    setReactionLine(next.reactionLine);
  };

  const mountedWallMsRef = useRef<number>(Date.now());
  const isFreshUser =
    raising.state.lastInteractionAtMs === null && raising.state.care.activeDayKeys.length === 0;
  const isFirstVisitOnMaru =
    enableOnboarding && !effectiveQuiet && !hasCompletedFirstMeeting && isFreshUser;

  // [v3 M3-01] Cold boot opens living Hanok Maru immediately (0-step depth);
  // FirstMeetingScrollOverlay is reserved exclusively for explicit replay from Seosil / Memory Archive.
  const showOnboardingOverlay =
    !effectiveQuiet && view === 'maru' && replayOnboardingSession !== null;

  // [Wave 2A R2 M-1] Auto-settle hanji ink seal unlock ribbon after calm viewing window (4.6s),
  // paused while FirstMeetingScrollOverlay is open so the first seal notice never evaporates behind the scroll.
  useEffect(() => {
    if (
      !shouldArmSealUnlockDismissTimer({
        effectiveQuiet,
        view,
        showOnboardingOverlay,
        latestUnlockedSealId,
      })
    ) {
      return () => undefined;
    }
    const id = setTimeout(() => {
      dismissSealNotice();
    }, MIDS_DURATIONS.webGreetingHold);
    return () => {
      clearTimeout(id);
    };
  }, [effectiveQuiet, view, showOnboardingOverlay, latestUnlockedSealId, dismissSealNotice]);

  const firstMeetingClockNow = (): number =>
    initialNowMs !== undefined
      ? initialNowMs + Math.max(0, Date.now() - mountedWallMsRef.current)
      : Date.now();

  const handleFirstMeetingPet = (nowTs: number) => {
    setCarePulseKey((k) => k + 1);
    const prevSeals = raising.inkSeals;
    const tr = raising.gentleCare('pat_head', nowTs);
    notifyNewlyUnlocked(prevSeals, tr.state.inkSeals);
    if (tr.effect.type === 'actionApplied' && tr.effect.ok && tr.effect.result) {
      setReactionLine(localizeActionReaction('pat_head', activeLocale));
    }
  };

  const handleFirstMeetingTea = (id: RefreshmentId, nowTs: number) => {
    setRefreshmentPulseKey((k) => k + 1);
    const prevSeals = raising.inkSeals;
    const tr = raising.serveRefreshment(id, nowTs);
    notifyNewlyUnlocked(prevSeals, tr.state.inkSeals);
    if (tr.effect.type === 'actionApplied' && tr.effect.ok && tr.effect.result) {
      setReactionLine(localizeActionReaction(id, activeLocale));
    }
  };

  // [Wave 2A R2 H-3] Pure replay-mode callbacks: preserve visual & dialogue delight without mutating store
  const handleReplayFirstMeetingPet = () => {
    if (effectiveQuiet) return;
    setCarePulseKey((k) => k + 1);
    setReactionLine(localizeActionReaction('pat_head', activeLocale));
  };

  const handleReplayFirstMeetingTea = (id: RefreshmentId) => {
    if (effectiveQuiet) return;
    setRefreshmentPulseKey((k) => k + 1);
    setReactionLine(localizeActionReaction(id, activeLocale));
  };

  // [M-1] toRaisingWidgetSnapshot -> syncWidgetValue 실제 위젯 동기화(clock.tzOffsetMin · locale · quiet · 밤 먹빛 유지)
  useEffect(() => {
    const snap = toRaisingWidgetSnapshot(raising.state, {
      size: '4x2',
      nowMs: liveNowMs,
      tzOffsetMin: resolvedTzOffsetMin,
      quiet: effectiveQuiet,
    });
    const inkMoodId =
      nightEntry && !effectiveQuiet
        ? INK_STONE_CATALOG[nightEntry.stoneId].widgetMoodId
        : snap.stageA.inkMoodId;
    syncWidgetValue(
      {
        name: mongName ? { text: mongName, at: liveNowMs } : null,
        clock: { tzOffsetMin: resolvedTzOffsetMin },
      },
      {
        nowMs: liveNowMs,
        mourn: snap.quiet,
        locale: activeLocale,
        inkMoodId,
        forcePostcardReady: snap.stageA.morningPostcardReady,
      },
    );
  }, [raising.state, effectiveQuiet, liveNowMs, mongName, resolvedTzOffsetMin, activeLocale, nightEntry]);

  const actionNow = (): number => initialNowMs ?? Date.now();

  const handleServeRefreshment = (id: RefreshmentId) => {
    const nowTs = actionNow();
    activeChoreographer.triggerRitual('tea_pour', {
      quietMode: effectiveQuiet,
      reduceMotion: effectiveReduceMotion,
      audioEnabled: effectiveAudioEnabled,
      hapticsEnabled: effectiveHapticsEnabled,
    });
    setRefreshmentPulseKey((k) => k + 1);
    const prevSeals = raising.inkSeals;
    const tr = raising.serveRefreshment(id, nowTs);
    notifyNewlyUnlocked(prevSeals, tr.state.inkSeals);
    completeFirstMeetingInline(nowTs, false);
    if (tr.effect.type === 'actionApplied' && tr.effect.ok && tr.effect.result) {
      const visitor = effectiveQuiet ? null : (raising.dayVisits.visitors[0] ?? null);
      if (visitor) {
        setReactionLine(
          t('phase1.sheet.friendEcho', {
            name: localizeCastName(visitor.friendId, activeLocale),
            line: localizeVisitorReaction(visitor.friendId, id, activeLocale),
          }),
        );
      } else {
        setReactionLine(localizeActionReaction(id, activeLocale));
      }
    }
  };

  const handleGentleCare = (id: GentleCareId) => {
    const nowTs = actionNow();
    activeChoreographer.triggerRitual('brush_pet', {
      quietMode: effectiveQuiet,
      reduceMotion: effectiveReduceMotion,
      audioEnabled: effectiveAudioEnabled,
      hapticsEnabled: effectiveHapticsEnabled,
    });
    setCarePulseKey((k) => k + 1);
    const prevSeals = raising.inkSeals;
    const tr = raising.gentleCare(id, nowTs);
    notifyNewlyUnlocked(prevSeals, tr.state.inkSeals);
    completeFirstMeetingInline(nowTs, false);
    if (tr.effect.type === 'actionApplied' && tr.effect.ok && tr.effect.result) {
      setReactionLine(localizeActionReaction(id, activeLocale));
    }
  };

  const handleGreetVisitor = (friendId: MungsilVisitorId) => {
    if (effectiveQuiet) return;
    const prevSeals = raising.inkSeals;
    const tr = raising.greetVisitor(friendId, actionNow());
    notifyNewlyUnlocked(prevSeals, tr.state.inkSeals);
    const friendName = localizeCastName(friendId, activeLocale);
    if (tr.effect.type === 'visitorGreeted' && tr.effect.result) {
      setReactionLine(t('phase1.maru.helloDone', { name: friendName }));
    }
  };

  const handleDepartOuting = (
    snackId: RefreshmentId,
    propId: BojagiPropId,
    destinationId: OutingDestinationId,
  ) => {
    const tr = raising.departOuting(snackId, propId, actionNow(), destinationId);
    if (tr.effect.type === 'outingDeparted' && tr.effect.ok) {
      setPostcardDest(destinationId);
    }
  };

  const handleClaimOuting = () => {
    const prevSeals = raising.inkSeals;
    const tr = raising.claimOuting(actionNow());
    notifyNewlyUnlocked(prevSeals, tr.state.inkSeals);
    if (tr.effect.type === 'outingClaimed' && tr.effect.result.ok) {
      setLastReceipt(tr.effect.result.receipt);
      setPostcardDest(tr.effect.result.receipt.destinationId);
      setView('postcard');
    }
  };

  const handleWelcomeOutingNow = () => {
    if (effectiveQuiet) return;
    const prevSeals = raising.inkSeals;
    const tr = raising.welcomeOutingHome(actionNow());
    notifyNewlyUnlocked(prevSeals, tr.state.inkSeals);
    if (tr.effect.type === 'outingClaimed' && tr.effect.result.ok) {
      setLastReceipt(tr.effect.result.receipt);
      setPostcardDest(tr.effect.result.receipt.destinationId);
      setView('postcard');
    }
  };

  const handleOpenPostcard = (destId: OutingDestinationId) => {
    const next = openArchivePostcardTransition(destId);
    setLastReceipt(next.lastReceipt);
    setPostcardDest(next.postcardDest);
    setView(next.view);
  };

  const handleKeepPostcard = () => {
    const next = keepPostcardTransition(postcardDest);
    setLastReceipt(next.lastReceipt);
    setView(next.view);
  };

  const currentPostcardDest = lastReceipt?.destinationId ?? postcardDest;
  const currentPostcardId: OutingPostcardId =
    lastReceipt?.postcard.id ??
    OUTING_DESTINATIONS[currentPostcardDest].postcards.find((pc) =>
      raising.state.outingArchive.postcardIds.includes(pc.id),
    )?.id ??
    OUTING_DESTINATIONS[currentPostcardDest].postcards[0].id;

  const currentAppliedSeal =
    resolveAppliedPostcardSeal(raising.inkSeals, currentPostcardId, activeLocale)?.appliedSeal ?? null;

  const handleStampCurrentPostcard = (sealId: InkSealId, corner: SealCornerPosition) => {
    if (effectiveQuiet) return;
    const tr = raising.stampPostcard(currentPostcardId, sealId, corner, actionNow());
    if (tr.effect.type === 'postcardStamped' && tr.effect.ok && tr.effect.stamp) {
      onStampPostcard?.(tr.effect.stamp);
    }
  };

  const handleClearCurrentPostcardStamp = () => {
    if (effectiveQuiet) return;
    raising.clearPostcardStamp(currentPostcardId);
  };

  const handleShareCurrentPostcard = onSharePostcard
    ? () => {
        const res = raising.buildPostcardShare({
          destinationId: currentPostcardDest,
          postcardId: currentPostcardId,
          aspect: '9:16',
          companionId: lastReceipt?.companionId ?? null,
          nowMs: actionNow(),
        });
        if (!res.ok && res.crisisTriggered) {
          triggerNightCrisisGuard();
        }
        onSharePostcard(res);
      }
    : undefined;

  const handleSwitchBranch = (branchId: GrowthBranchId) => {
    if (effectiveQuiet) return;
    raising.switchSeasonalBranch(branchId, actionNow());
  };

  const triggerNightCrisisGuard = () => {
    activeChoreographer.onCrisisGuardTriggered();
    setNightSleepTimer('off');
    setNightQuietGuard(true);
    onCrisisTriggered?.();
  };

  const handleBackToClassic = onBackToClassic
    ? () => {
        if (nightQuietGuard) {
          onCrisisTriggered?.();
        }
        onBackToClassic();
      }
    : undefined;

  const handleCompleteNightRitual = (payload: {
    readonly stoneId: InkStoneId;
    readonly grindStrokes: number;
    readonly whisperText: string;
  }) => {
    const nowTs = actionNow();
    const built = buildSafeNightRitualEntry({
      state: raising.state,
      stoneId: payload.stoneId,
      grindStrokes: payload.grindStrokes,
      whisperText: payload.whisperText,
      ambientId: nightEntry?.ambientId ?? 'quiet',
      nowMs: nowTs,
      tzOffsetMin: resolvedTzOffsetMin,
      quiet: effectiveQuiet,
    });
    if (!built.ok || !built.entry) {
      if (built.crisisTriggered) {
        triggerNightCrisisGuard();
      }
      return;
    }
    const persisted = saveNightRitualEntrySync(resolvedNightStorage, built.entry);
    if (!persisted.saved) {
      if (persisted.crisisTriggered) {
        triggerNightCrisisGuard();
      }
      return;
    }
    setSelectedStone(built.entry.stoneId);
    setNightEntry(built.entry);
    setNightEntries(loadNightRitualEntriesSync(resolvedNightStorage));
    const prevSeals = raising.inkSeals;
    const nightTr = raising.recordNightWarmth(nowTs);
    notifyNewlyUnlocked(prevSeals, nightTr.state.inkSeals);
    setView('night_slumber');
  };

  const handleSelectNightAmbient = (ambientId: NightAmbientId) => {
    if (!nightEntry) return;
    const updated: NightRitualEntry = { ...nightEntry, ambientId };
    saveNightRitualEntrySync(resolvedNightStorage, updated);
    setNightEntry(updated);
    setNightEntries(loadNightRitualEntriesSync(resolvedNightStorage));
  };

  const archiveSummaryCount = useMemo(
    () =>
      buildHanjiMemoryArchive({
        raisingState: raising.state,
        nightEntries,
        nowMs: liveNowMs,
        tzOffsetMin: resolvedTzOffsetMin,
        locale: activeLocale,
        pageSize: 1,
        quietMode: effectiveQuiet,
      }).summary.totalRecords,
    [raising.state, nightEntries, liveNowMs, resolvedTzOffsetMin, activeLocale, effectiveQuiet],
  );

  const handleRestoreArchiveBackup = (
    rawJson: string,
    mode: HanjiBackupRestoreMode,
  ): RestoreHanjiBackupResult => {
    const restored = restoreHanjiArchiveBackup({
      rawJson,
      currentRaising: raising.state,
      currentNightEntries: nightEntries,
      mode,
    });
    if (!restored.ok) {
      if (restored.crisisTriggered) {
        triggerNightCrisisGuard();
      }
      onRestoreArchiveBackup?.(restored);
      return restored;
    }
    const persisted = replaceNightRitualEntriesSync(resolvedNightStorage, restored.nextNightEntries);
    if (!persisted.saved) {
      const failRes: RestoreHanjiBackupResult = {
        ok: false,
        errorCode: persisted.crisisTriggered ? 'crisis_content_blocked' : 'storage_write_failed',
        crisisTriggered: persisted.crisisTriggered,
        primaryHotline: persisted.crisisTriggered ? '109' : undefined,
        secondaryHotline: persisted.crisisTriggered ? '1577-0199' : undefined,
        nextRaising: raising.state,
        nextNightEntries: nightEntries,
        mutated: false,
      };
      if (persisted.crisisTriggered) triggerNightCrisisGuard();
      onRestoreArchiveBackup?.(failRes);
      return failRes;
    }
    raising.restoreRaisingState(restored.nextRaising);
    setNightEntries(persisted.entries);
    setNightEntry(persisted.entries[persisted.entries.length - 1] ?? null);
    onRestoreArchiveBackup?.(restored);
    return restored;
  };

  const stageKey = view === 'sheet' ? 'maru' : view;
  const resolvedDayThemeMode: MidsThemeMode = getMidsTheme(themeMode).mode;
  const shellBgHex = getMidsTheme(
    view === 'night_ritual' || view === 'night_slumber' ? nightThemeMode : resolvedDayThemeMode,
  ).colors.surface.paper.hex;
  const localHour = useMemo(() => {
    const shifted = new Date(liveNowMs + resolvedTzOffsetMin * 60_000);
    return shifted.getUTCHours() + shifted.getUTCMinutes() / 60;
  }, [liveNowMs, resolvedTzOffsetMin]);

  return (
    <View style={[styles.root, { backgroundColor: shellBgHex }]} testID="phase1-raising-shell">
      <HanjiCrossfadeStage stageKey={stageKey} reduceMotionOverride={effectiveReduceMotion}>
        {(view === 'maru' || view === 'sheet') && (
          <View style={styles.fill}>
            <MaruHomeView
              growth={raising.growth}
              teaAroma={raising.state.care.teaAroma}
              heartWarmth={raising.state.care.heartWarmth}
              dayVisits={raising.dayVisits}
              outingStatus={raising.outingStatus}
              activeReactionLine={reactionLine}
              seasonalMoment={raising.seasonalMoment}
              featuredDialogue={raising.featuredDialogue}
              returnWelcome={effectiveReturnWelcome}
              lastNightStoneId={nightEntry?.stoneId ?? null}
              weatherMood={activeWeather}
              isFirstVisit={isFirstVisitOnMaru}
              reduceMotion={effectiveReduceMotion}
              quiet={effectiveQuiet}
              quietRestMode={quietRestMode}
              audioEnabled={effectiveAudioEnabled}
              hapticsEnabled={effectiveHapticsEnabled}
              themeMode={resolvedDayThemeMode}
              choreographer={activeChoreographer}
              diurnalHourOrPhase={localHour}
              refreshmentPulseKey={refreshmentPulseKey}
              carePulseKey={carePulseKey}
              overlayOpen={view === 'sheet' || showOnboardingOverlay}
              locale={activeLocale}
              onOpenRefreshment={() => setView('sheet')}
              onOpenCare={() => setView('sheet')}
              onOpenOuting={() => setView('outing')}
              onOpenGrowth={() => {
                setSeosilInitialTab('friends');
                setView('seosil');
              }}
              onOpenSeosil={() => {
                setSeosilInitialTab('memory');
                setView('seosil');
              }}
              onOpenNightRitual={() => setView('night_ritual')}
              unlockedSealCount={raising.unlockedSealCount}
              totalSealCount={raising.totalSealCount}
              latestUnlockedSeal={raising.latestUnlockedSeal}
              onOpenSeals={() => {
                setSeosilInitialTab('seals');
                setView('seosil');
              }}
              onDismissSealNotice={() => {
                raising.dismissSealNotice();
              }}
              archiveRecordCount={archiveSummaryCount}
              onOpenArchive={() => {
                setSeosilInitialTab('memory');
                setView('seosil');
              }}
              onOpenDreamPostcard={
                effectiveQuiet
                  ? undefined
                  : () => {
                      setSeosilInitialTab('postcard');
                      setView('seosil');
                    }
              }
              onGreetVisitor={handleGreetVisitor}
              onPetMongmangi={handleDirectPetMongmangi}
              onFirstVisitTeaGreet={handleFirstVisitTeaGreet}
              onCycleDialogue={handleCycleDialogue}
              onDismissReturnWelcome={handleDismissReturnWelcome}
              onSelectWeatherMood={handleSelectWeatherMood}
              onBackToClassic={handleBackToClassic}
            />
            {showOnboardingOverlay && (
              <FirstMeetingScrollOverlay
                key={replayOnboardingSession ? `replay-${replayOnboardingSession.key}` : 'initial-onboarding'}
                storage={replayOnboardingSession ? replayOnboardingSession.storage : resolvedOnboardingStorage}
                choreographer={activeChoreographer}
                locale={activeLocale}
                reduceMotion={effectiveReduceMotion}
                quiet={effectiveQuiet}
                audioEnabled={effectiveAudioEnabled}
                hapticsEnabled={effectiveHapticsEnabled}
                themeMode={resolvedDayThemeMode}
                now={firstMeetingClockNow}
                onApplyFirstPet={
                  replayOnboardingSession ? handleReplayFirstMeetingPet : handleFirstMeetingPet
                }
                onApplyFirstTea={
                  replayOnboardingSession ? handleReplayFirstMeetingTea : handleFirstMeetingTea
                }
                onComplete={() => {
                  if (replayOnboardingSession) {
                    setReplayOnboardingSession(null);
                  } else {
                    setHasCompletedFirstMeeting(true);
                  }
                }}
              />
            )}
            {view === 'sheet' && (
              <RefreshmentCareSheet
                teaAroma={raising.state.care.teaAroma}
                heartWarmth={raising.state.care.heartWarmth}
                recentRefreshmentId={raising.state.care.recentRefreshmentId}
                dayVisits={raising.dayVisits}
                reactionLine={reactionLine}
                quiet={effectiveQuiet}
                reduceMotion={effectiveReduceMotion}
                audioEnabled={effectiveAudioEnabled}
                hapticsEnabled={effectiveHapticsEnabled}
                themeMode={resolvedDayThemeMode}
                locale={activeLocale}
                onServeRefreshment={handleServeRefreshment}
                onGentleCare={handleGentleCare}
                onClose={() => setView('maru')}
              />
            )}
          </View>
        )}

        {view === 'seosil' && (
          <SeosilDrawerSheet
            initialTab={seosilInitialTab}
            raisingState={raising.state}
            growth={raising.growth}
            nightEntries={nightEntries}
            nowMs={liveNowMs}
            tzOffsetMin={resolvedTzOffsetMin}
            weatherMood={activeWeather}
            featuredDialogue={raising.featuredDialogue}
            unlockedSealCount={raising.unlockedSealCount}
            totalSealCount={raising.totalSealCount}
            latestUnlockedSeal={raising.latestUnlockedSeal}
            quiet={effectiveQuiet}
            quietRestMode={quietRestMode}
            reduceMotion={effectiveReduceMotion}
            audioEnabled={effectiveAudioEnabled}
            hapticsEnabled={effectiveHapticsEnabled}
            themeMode={resolvedDayThemeMode}
            locale={activeLocale}
            onSwitchSeasonalBranch={handleSwitchBranch}
            onGreetVisitor={handleGreetVisitor}
            onExportBackup={onExportArchiveBackup}
            onRestoreBackup={handleRestoreArchiveBackup}
            onShareDreamPostcard={onShareDreamPostcard}
            onDismissSealNotice={() => {
              raising.dismissSealNotice();
            }}
            onOpenNightRitual={() => setView('night_ritual')}
            onOpenBojagi={() => setView('outing')}
            onReplayFirstMeeting={effectiveQuiet ? undefined : handleReplayFirstMeeting}
            onToggleQuietRest={() => setQuietRestMode((prev) => !prev)}
            onBackToClassic={handleBackToClassic}
            onCrisisTriggered={triggerNightCrisisGuard}
            onClose={() => setView('maru')}
          />
        )}

        {view === 'outing' && (
          <BojagiOutingView
            outingStatus={raising.outingStatus}
            outingArchive={raising.state.outingArchive}
            initialDestination={postcardDest}
            quiet={effectiveQuiet}
            quietRestMode={quietRestMode}
            reduceMotion={effectiveReduceMotion}
            audioEnabled={effectiveAudioEnabled}
            hapticsEnabled={effectiveHapticsEnabled}
            themeMode={resolvedDayThemeMode}
            choreographer={activeChoreographer}
            diurnalHourOrPhase={localHour}
            locale={activeLocale}
            onDepartOuting={handleDepartOuting}
            onClaimOuting={handleClaimOuting}
            onWelcomeOutingNow={handleWelcomeOutingNow}
            onOpenPostcard={handleOpenPostcard}
            onBackToMaru={() => setView('maru')}
          />
        )}

        {view === 'postcard' && (
          <OutingReturnPostcardView
            receipt={lastReceipt}
            fallbackDestinationId={postcardDest}
            quiet={effectiveQuiet}
            reduceMotion={effectiveReduceMotion}
            audioEnabled={effectiveAudioEnabled}
            hapticsEnabled={effectiveHapticsEnabled}
            themeMode={resolvedDayThemeMode}
            locale={activeLocale}
            appliedSeal={currentAppliedSeal}
            unlockedSeals={raising.unlockedSeals}
            onStampPostcard={handleStampCurrentPostcard}
            onClearPostcardStamp={handleClearCurrentPostcardStamp}
            onSharePostcard={handleShareCurrentPostcard}
            onOpenDreamPostcard={
              effectiveQuiet
                ? undefined
                : () => {
                    setSeosilInitialTab('postcard');
                    setView('seosil');
                  }
            }
            onBackToMaru={() => setView('maru')}
            onKeepPostcard={handleKeepPostcard}
          />
        )}

        {view === 'seals' && (
          <InkSealAlbumSheet
            inkSeals={raising.inkSeals}
            locale={activeLocale}
            reduceMotion={effectiveReduceMotion}
            quiet={effectiveQuiet}
            audioEnabled={effectiveAudioEnabled}
            hapticsEnabled={effectiveHapticsEnabled}
            themeMode={resolvedDayThemeMode}
            onBackToMaru={() => setView('maru')}
          />
        )}

        {view === 'archive' && (
          <HanjiMemoryArchiveSheet
            raisingState={raising.state}
            nightEntries={nightEntries}
            nowMs={liveNowMs}
            tzOffsetMin={resolvedTzOffsetMin}
            locale={activeLocale}
            reduceMotion={effectiveReduceMotion}
            quiet={effectiveQuiet}
            audioEnabled={effectiveAudioEnabled}
            hapticsEnabled={effectiveHapticsEnabled}
            themeMode={resolvedDayThemeMode}
            onExportBackup={onExportArchiveBackup}
            onRestoreBackup={handleRestoreArchiveBackup}
            onCrisisTriggered={triggerNightCrisisGuard}
            onOpenDreamPostcard={effectiveQuiet ? undefined : () => setView('dream_postcard')}
            onOpenNightRitual={() => setView('night_ritual')}
            onOpenBojagi={() => setView('outing')}
            onReplayFirstMeeting={effectiveQuiet ? undefined : handleReplayFirstMeeting}
            onBackToMaru={() => setView('maru')}
          />
        )}

        {view === 'dream_postcard' && !effectiveQuiet && (
          <HanjiDreamPostcardSheet
            raisingState={raising.state}
            nowMs={liveNowMs}
            tzOffsetMin={resolvedTzOffsetMin}
            weatherMood={activeWeather}
            featuredDialogue={raising.featuredDialogue}
            locale={activeLocale}
            reduceMotion={effectiveReduceMotion}
            quiet={effectiveQuiet}
            audioEnabled={effectiveAudioEnabled}
            hapticsEnabled={effectiveHapticsEnabled}
            themeMode={resolvedDayThemeMode}
            onSharePostcard={onShareDreamPostcard}
            onCrisisTriggered={triggerNightCrisisGuard}
            onBackToMaru={() => setView('maru')}
          />
        )}

        {view === 'growth' && (
          <GrowthBranchesView
            growth={raising.growth}
            friendVisits={raising.state.friendVisits}
            outingArchive={raising.state.outingArchive}
            quiet={effectiveQuiet}
            reduceMotion={effectiveReduceMotion}
            audioEnabled={effectiveAudioEnabled}
            hapticsEnabled={effectiveHapticsEnabled}
            themeMode={resolvedDayThemeMode}
            locale={activeLocale}
            onSwitchSeasonalBranch={handleSwitchBranch}
            onGreetVisitor={handleGreetVisitor}
            onBackToMaru={() => setView('maru')}
          />
        )}

        {view === 'night_ritual' && (
          <NightInkstoneRitualView
            raisingState={raising.state}
            selectedStone={selectedStone}
            initialWhisperText={initialNightWhisper}
            initialShowK3={initialShowK3}
            quiet={effectiveQuiet}
            quietRestMode={quietRestMode}
            reduceMotion={effectiveReduceMotion}
            audioEnabled={effectiveAudioEnabled}
            hapticsEnabled={effectiveHapticsEnabled}
            themeMode={nightThemeMode}
            isSubmitting={isSubmittingNightRitual}
            ritualError={nightRitualError}
            choreographer={activeChoreographer}
            locale={activeLocale}
            onSelectStone={setSelectedStone}
            onCompleteRitual={handleCompleteNightRitual}
            onCrisisTriggered={triggerNightCrisisGuard}
            onBackToMaru={() => setView('maru')}
          />
        )}

        {view === 'night_slumber' && (
          <NightHanjiSlumberView
            raisingState={raising.state}
            entry={
              nightEntry ?? {
                dateKey: toLocalDateKey(liveNowMs, resolvedTzOffsetMin),
                stoneId: selectedStone,
                grindStrokes: 1,
                whisperText: '',
                ambientId: 'quiet',
                linkedFriendId: null,
                linkedDestinationId: null,
                createdAtMs: liveNowMs,
              }
            }
            quiet={effectiveQuiet}
            quietRestMode={quietRestMode}
            reduceMotion={effectiveReduceMotion}
            audioEnabled={effectiveAudioEnabled}
            hapticsEnabled={effectiveHapticsEnabled}
            themeMode={nightThemeMode}
            choreographer={activeChoreographer}
            sleepTimer={nightSleepTimer}
            onSelectSleepTimer={setNightSleepTimer}
            locale={activeLocale}
            onSelectAmbient={handleSelectNightAmbient}
            onBackToMaru={() => setView('maru')}
          />
        )}
      </HanjiCrossfadeStage>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  fill: {
    flex: 1,
  },
});
