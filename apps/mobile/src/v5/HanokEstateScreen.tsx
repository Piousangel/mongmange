// v5.0 7-Zone Living Hanok Estate Router Screen (Phase 1c Minimal-Chrome Diorama + Dimmed Scrollable Sheets)
// - Strictly 1 mounted zone at a time (RAM/Skia budget + 0% indoor rain leak guarantee).
// - 3-Layer Hanok Sandwich for cutout zones (maru/kitchen/sarang/gate): L0 -> SkiaWeatherLayer -> L1.
// - Minimal-chrome default view (>70% unobstructed 3D Hanok diorama), grounded 24-28% visible-pixel character, zero solid placeholders.
// - Scrollable dimmed-backdrop modals/sheets for 7-zone Mini Floorplan, 30-day Memory-Tag Story, Audio Mixer, Routine Plaque, and Sirutteok.
// - WCAG >= 3.5:1 disabled contrast, Korean word-break strategy, dark-content StatusBar, and 0px clipping at 1.0x & 2.0x font_scale.
import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  canPlayBgmTrack,
  getActiveBgmTrackId,
  playBgmTrack,
  stopBgmTrack,
  type V5BgmTrackId,
} from '../audio/v5BgmRegistry';
import {
  setAmbientZoneAttenuation,
  stopAllAmbientStems,
} from '../audio/v5FoleyRegistry';
import {
  V5_COMPANION_NAMES_KO,
  V5_SNACK_NAMES_KO,
  V5_WEATHER_MOODS_KO,
} from '../i18n/v5Copy';
import {
  V5_ATTIC_SEAL_COPY,
  V5_GATE_MAILBOX_COPY,
  V5_ONBOARDING_COPY,
  V5_SHARE_POSTCARD_COPY,
} from '../i18n/v5Phase5Copy';
import type { KeyValueStore } from '../raising';
import { getEntitlementState, type EntitlementState } from './entitlements';
import {
  HANOK_ZONE_ORDER,
  getAdjacentZone,
  getHanokZone,
  resolveZoneNavigation,
  type HanokZoneSpec,
} from './hanokZones';
import {
  HANOK_LEXICON,
  formatFocusCompletedWhisper,
  formatStoryDayHeading,
  formatWeatherDialA11y,
} from './lexicon';
import {
  resolveTimeOfDayFromHour,
  type TikiTakaTimeOfDay,
  type V5TikiTakaFriendId,
} from './dialogueTikiTaka';
import { selectPodTikiTaka } from './dialogue-pod/tikiTaka240';
import type {
  HanokFriendId as PodHanokFriendId,
  HanokTimeOfDay as PodHanokTimeOfDay,
} from './story-pod/podBusTypes';
import { triggerHanokHaptic } from './motion-pod/hapticEngine';
import {
  computeZoneWeatherAttenuation,
  createHanokCrossfadeMixer,
  normalizeHanokZoneId,
  type HanokCrossfadeMixer,
} from './audio-pod/hanokCrossfadeMixer';
import { formatLocalDateKey } from './retention-pod/gentleLocalNotifications';
import {
  OfflineHanokJournalQueue,
  createInitialCareRhythmState,
  createMemoryStorageAdapter,
  recordCareRhythmAction,
  recordHanokVisit,
  type CareRhythmKind,
  type HanokCareRhythmState,
  type KeyValueStorageAdapter,
} from './retention-pod/hanokCareRhythm';
import { TodayMongmangShareCard } from './share-pod/TodayMongmangShareCard';
import type { TodayMongmangPostcardData } from './share-pod/sharePostcardBridge';
import { loadOrMigrateV5State, saveV5State } from './migration';
import { advanceStory } from './storyEngine';
import type { HanokZoneId, StoryBeat, V5CharacterId, V5SaveState, WeatherKind } from './types';
import {
  fetchRealWeather,
  getDisplayWeather,
  type MinimalFetchImpl,
  type WeatherCoords,
} from './weatherService';
import { AudioMixerSheet } from './components/AudioMixerSheet';
import {
  DioramaCharacter,
  type DioramaTactileBurstPayload,
} from './components/DioramaCharacter';
import { GateDepartureAction } from './components/GateDepartureAction';
import { HoneySirutteokAction } from './components/HoneySirutteokAction';
import { MiniFloorplanModal } from './components/MiniFloorplan';
import { PersimmonRack } from './components/PersimmonRack';
import { RoutinePlaque } from './components/RoutinePlaque';
import { SarangStudyDesk, completeFocusSession, type FocusPresetMinute } from './components/SarangStudyDesk';
import { SkiaWeatherLayer } from './components/SkiaWeatherLayer';
import { SlidingDoorTransition } from './components/SlidingDoorTransition';
import {
  POND_RIPPLE_LIFETIME_MS,
  TACTILE_BURST_LIFETIME_MS,
  TactileJuiceLayer,
  type PondRippleEvent,
  type TactileBurstEvent,
  type TactileBurstKind,
} from './components/TactileJuiceLayer';
import { SafeGestureDetector, createSafePanGesture } from './components/gestureSafe';
import { useSafeInsetsSafe } from './components/safeAreaSafe';
import { LIVING_MOTION_COPY, pickRotatingMotionWhisper } from './motion/motionCopy';
import {
  getZoneBackdropLayers,
  getZoneGroundAnchorRatio,
  getZoneWeatherWindowRect,
} from './v5HanokAssets';
import {
  getPhase2SealByDay,
  resolvePostcardVisualForDay,
  V5_PHASE2_OUTING_POSTCARDS,
} from './v5Phase2Assets';
import type { V5QaFocusPanel } from './v5QaDeepLink';
import {
  FirstTouchOnboarding,
  isFirstTouchCompletedSync,
  loadCompanionNicknameSync,
  type FirstTouchStep,
} from './onboarding/FirstTouchOnboarding';
import { SarangGramophonePlayer } from './zones/SarangGramophonePlayer';
import { YardAtmosphereCard } from './zones/YardAtmosphereCard';
import {
  JangdokFermentationCard,
  createInitialJangdokState,
  type JangdokFermentationState,
} from './zones/JangdokFermentationCard';
import { AtticSealAlbumModal, recordStampedSealId } from './zones/AtticSealAlbumModal';
import { GateMailboxModal } from './zones/GateMailboxModal';
import { HanokPassPreviewSheet } from './monetization/HanokPassPreviewSheet';

type ActiveModalSheet =
  | 'none'
  | 'sirutteok'
  | 'routine'
  | 'mixer'
  | 'story'
  | 'attic'
  | 'mailbox'
  | 'monetization'
  | 'postcard_share';

const JANGDOK_STORAGE_KEY = 'v5_jangdok_state_v1' as const;
const CARE_RHYTHM_STORAGE_KEY = 'v5_care_rhythm_state_v1' as const;

function mapToPodFriendId(id?: V5TikiTakaFriendId | V5CharacterId): PodHanokFriendId {
  if (id === 'poksom' || id === 'jolgu' || id === 'ppogwin' || id === 'dotolryeong') {
    return id;
  }
  return 'mongmangi';
}

function mapToPodTimeOfDay(tod: TikiTakaTimeOfDay): PodHanokTimeOfDay {
  if (tod === 'day') return 'afternoon';
  if (tod === 'sunset') return 'evening';
  return tod;
}

function loadCareRhythmState(storage?: KeyValueStore): HanokCareRhythmState {
  const todayKey = formatLocalDateKey(new Date());
  let base = createInitialCareRhythmState();
  if (storage) {
    try {
      const raw = storage.getString(CARE_RHYTHM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<HanokCareRhythmState>;
        if (parsed && typeof parsed.totalWarmth === 'number' && typeof parsed.totalVisitDays === 'number') {
          base = {
            ...base,
            ...parsed,
            activeDaysInCurrentWeek: Array.isArray(parsed.activeDaysInCurrentWeek)
              ? parsed.activeDaysInCurrentWeek
              : [],
            todayCompletedKinds: Array.isArray(parsed.todayCompletedKinds)
              ? parsed.todayCompletedKinds
              : [],
          };
        }
      }
    } catch {
      // fallback to clean guilt-free care rhythm state
    }
  }
  return recordHanokVisit(base, todayKey);
}

function createOfflineQueueStorageAdapter(storage?: KeyValueStore): KeyValueStorageAdapter {
  if (!storage) return createMemoryStorageAdapter();
  return {
    getItem: (key: string) => {
      try {
        return storage.getString(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem: (key: string, value: string) => {
      try {
        storage.set(key, value);
      } catch {
        // ignore storage write error
      }
    },
    removeItem: (key: string) => {
      try {
        storage.remove?.(key);
      } catch {
        // ignore storage remove error
      }
    },
  };
}

function loadJangdokState(storage?: KeyValueStore): JangdokFermentationState {
  if (storage) {
    try {
      const raw = storage.getString(JANGDOK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as JangdokFermentationState;
        if (parsed && parsed.crocks && parsed.crocks.yuja_tea && parsed.crocks.plum_syrup && parsed.crocks.doenjang) {
          return parsed;
        }
      }
    } catch {
      // fallback to clean initial state
    }
  }
  return createInitialJangdokState();
}

const WEATHER_DIAL_ITEMS: ReadonlyArray<{ readonly id: WeatherKind; readonly labelKo: string }> = [
  { id: 'clear', labelKo: HANOK_LEXICON.weatherClear },
  { id: 'rain', labelKo: HANOK_LEXICON.weatherRain },
  { id: 'snow', labelKo: HANOK_LEXICON.weatherSnow },
  { id: 'fog', labelKo: HANOK_LEXICON.weatherFog },
  { id: 'wind', labelKo: HANOK_LEXICON.weatherWind },
];

function resolveInitialSheet(panel: V5QaFocusPanel): ActiveModalSheet {
  if (panel === 'story' || panel === 'mixer' || panel === 'routine' || panel === 'sirutteok') {
    return panel;
  }
  return 'none';
}

/**
 * Releases persistent Hanok BGM & ambient weather stems when leaving HanokEstateScreen (M-1).
 */
export function disposeHanokEstateAudio(): void {
  stopBgmTrack();
  stopAllAmbientStems();
}

/**
 * Ensures any visible milestone story beat's memorySealId is consistently recorded in `state.stamps`
 * as soon as the story modal opens, while ignoring Act I side-loops and avoiding redundant copies (L-2).
 */
export function syncVisibleStoryBeatSeal(
  state: V5SaveState,
  beat: StoryBeat | null,
): V5SaveState {
  if (!beat || beat.isSideLoop || !beat.memorySealId) return state;
  if (state.stamps.includes(beat.memorySealId)) return state;
  return {
    ...state,
    stamps: [...state.stamps, beat.memorySealId],
  };
}

export interface HanokEstateScreenProps {
  readonly initialZone?: HanokZoneId;
  readonly initialFloorplanOpen?: boolean;
  readonly initialPreviewLockedZone?: HanokZoneId | null;
  readonly initialWeather?: WeatherKind;
  readonly initialTimeOfDay?: 'morning' | 'day' | 'sunset' | 'night';
  readonly initialState?: V5SaveState;
  readonly initialPanel?: V5QaFocusPanel;
  readonly initialMonetizationPreviewOpen?: boolean;
  readonly enableFirstTouchOnboarding?: boolean;
  readonly initialOnboardingStep?: FirstTouchStep;
  readonly storage?: KeyValueStore;
  readonly weatherCoords?: WeatherCoords | null;
  readonly fetchWeatherImpl?: MinimalFetchImpl;
  readonly lowTierGpu?: boolean;
  readonly entitlements?: EntitlementState;
  readonly onZoneChange?: (zone: HanokZoneId) => void;
  readonly onBackToClassic?: () => void;
  readonly onOpenMonetizationPreview?: () => void;
  readonly renderZoneContent?: (zone: HanokZoneSpec) => ReactNode;
}

export function HanokEstateScreen({
  initialZone = 'maru',
  initialFloorplanOpen = false,
  initialPreviewLockedZone = null,
  initialWeather = 'clear',
  initialTimeOfDay,
  initialState,
  initialPanel = 'default',
  initialMonetizationPreviewOpen = false,
  enableFirstTouchOnboarding = true,
  initialOnboardingStep = 'door',
  storage,
  weatherCoords = null,
  fetchWeatherImpl,
  lowTierGpu = false,
  entitlements = getEntitlementState(),
  onZoneChange,
  onBackToClassic,
  onOpenMonetizationPreview,
  renderZoneContent,
}: HanokEstateScreenProps) {
  const insets = useSafeInsetsSafe();
  const dims = useWindowDimensions();
  const [activeZone, setActiveZone] = useState<HanokZoneId>(initialZone);
  const [floorplanOpen, setFloorplanOpen] = useState<boolean>(
    Boolean(initialFloorplanOpen || initialPreviewLockedZone),
  );
  const [previewLockedZone, setPreviewLockedZone] = useState<HanokZoneId | null>(
    initialPreviewLockedZone,
  );
  const [resolvedEntitlements, setResolvedEntitlements] = useState<EntitlementState>(entitlements);
  useEffect(() => {
    setResolvedEntitlements(entitlements);
  }, [entitlements]);
  const [activeSheet, setActiveSheet] = useState<ActiveModalSheet>(() =>
    initialMonetizationPreviewOpen ? 'monetization' : resolveInitialSheet(initialPanel),
  );
  const [doorActive, setDoorActive] = useState(false);
  const [doorDirection, setDoorDirection] = useState<'west' | 'east'>('east');
  const [tactileBursts, setTactileBursts] = useState<readonly TactileBurstEvent[]>([]);
  const [pondRipples, setPondRipples] = useState<readonly PondRippleEvent[]>([]);
  const [eatTriggerSeq, setEatTriggerSeq] = useState(0);
  const [isCharacterEating, setIsCharacterEating] = useState(false);
  const [windChimeTriggerSeq, setWindChimeTriggerSeq] = useState(0);
  const [sarangFocusRunning, setSarangFocusRunning] = useState(false);
  const [sarangFocusCompleted, setSarangFocusCompleted] = useState(false);
  const [jangdokState, setJangdokState] = useState<JangdokFermentationState>(() =>
    loadJangdokState(storage),
  );
  const [careRhythm, setCareRhythm] = useState<HanokCareRhythmState>(() =>
    loadCareRhythmState(storage),
  );
  const offlineQueueRef = useRef<OfflineHanokJournalQueue | null>(null);
  const getOfflineQueue = useCallback((): OfflineHanokJournalQueue => {
    if (!offlineQueueRef.current) {
      offlineQueueRef.current = new OfflineHanokJournalQueue(
        createOfflineQueueStorageAdapter(storage),
      );
    }
    return offlineQueueRef.current;
  }, [storage]);
  const crossfadeMixerRef = useRef<HanokCrossfadeMixer | null>(null);
  const [companionNickname, setCompanionNickname] = useState<string>(() =>
    loadCompanionNicknameSync(storage),
  );
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(() =>
    Boolean(
      enableFirstTouchOnboarding &&
        initialZone === 'maru' &&
        initialPanel === 'default' &&
        !initialFloorplanOpen &&
        !initialPreviewLockedZone &&
        !initialMonetizationPreviewOpen &&
        !isFirstTouchCompletedSync(storage),
    ),
  );
  const burstIdRef = useRef(0);
  const rippleIdRef = useRef(0);
  const brushSeqRef = useRef(0);
  const tikiTakaSeedRef = useRef(1);
  const transientTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const [realWeather, setRealWeather] = useState<WeatherKind>(initialWeather);
  const [manualWeatherPreview, setManualWeatherPreview] = useState<WeatherKind | null>(null);
  const [selectedBgmTrackId, setSelectedBgmTrackId] = useState<V5BgmTrackId | null>(() =>
    getActiveBgmTrackId(),
  );
  const [activeWeatherStems, setActiveWeatherStems] = useState<readonly WeatherKind[]>(() => [
    initialWeather,
  ]);
  const [initialStoryBootstrap] = useState(() => {
    const seed = initialState ?? loadOrMigrateV5State(storage);
    const beat = advanceStory(seed, Date.now(), entitlements).beat;
    const syncedSeed =
      resolveInitialSheet(initialPanel) === 'story'
        ? syncVisibleStoryBeatSeal(seed, beat)
        : seed;
    const initialZoneSpec = getHanokZone(initialZone);
    const initialTod = initialTimeOfDay ?? resolveTimeOfDayFromHour(new Date().getHours());
    const initialTikiTaka = selectPodTikiTaka({
      friendId: mapToPodFriendId(initialZoneSpec.owner),
      zoneId: normalizeHanokZoneId(initialZone),
      weather: initialWeather,
      timeOfDay: mapToPodTimeOfDay(initialTod),
      streakDays: careRhythm.totalVisitDays,
      returningAfterDays: careRhythm.lastAwayDays,
      seed: 1,
    });
    return {
      seed: syncedSeed,
      beat,
      initialTikiTaka,
      needsInitialStampPersist: syncedSeed !== seed,
    };
  });
  const [saveState, setSaveState] = useState<V5SaveState>(initialStoryBootstrap.seed);
  const [activeStoryBeat, setActiveStoryBeat] = useState<StoryBeat | null>(
    initialStoryBootstrap.beat,
  );
  const recentTikiTakaIdsRef = useRef<string[]>([initialStoryBootstrap.initialTikiTaka.id]);
  const [whisper, setWhisper] = useState<string>(initialStoryBootstrap.initialTikiTaka.textKo);
  const activeZoneRef = useRef<HanokZoneId>(activeZone);
  const manualWeatherPreviewRef = useRef<WeatherKind | null>(manualWeatherPreview);
  activeZoneRef.current = activeZone;
  manualWeatherPreviewRef.current = manualWeatherPreview;

  const displayWeather = getDisplayWeather(realWeather, manualWeatherPreview);
  const currentTimeOfDay = initialTimeOfDay ?? resolveTimeOfDayFromHour(new Date().getHours());

  const recordCareAction = useCallback(
    (kind: CareRhythmKind) => {
      const todayKey = formatLocalDateKey(new Date());
      setCareRhythm((prev) => {
        const next = recordCareRhythmAction(prev, todayKey, kind);
        if (next === prev) return prev;
        if (storage) {
          try {
            storage.set(CARE_RHYTHM_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore storage write error
          }
        }
        return next;
      });
    },
    [storage],
  );

  const pickNextTikiTakaWhisper = useCallback(
    (params: {
      readonly zoneId: HanokZoneId;
      readonly weather: WeatherKind;
      readonly friendId?: V5TikiTakaFriendId;
    }): string => {
      tikiTakaSeedRef.current += 1;
      const zoneSpec = getHanokZone(params.zoneId);
      const tod = initialTimeOfDay ?? resolveTimeOfDayFromHour(new Date().getHours());
      const result = selectPodTikiTaka({
        friendId: mapToPodFriendId(params.friendId ?? zoneSpec.owner),
        zoneId: normalizeHanokZoneId(params.zoneId),
        weather: params.weather,
        timeOfDay: mapToPodTimeOfDay(tod),
        streakDays: careRhythm.totalVisitDays,
        returningAfterDays: careRhythm.lastAwayDays,
        recentIds: recentTikiTakaIdsRef.current,
        seed: tikiTakaSeedRef.current,
      });
      recentTikiTakaIdsRef.current = [...recentTikiTakaIdsRef.current.slice(-7), result.id];
      return result.textKo;
    },
    [careRhythm.lastAwayDays, careRhythm.totalVisitDays, initialTimeOfDay],
  );

  // Sync per-room acoustic weather attenuation (indoor 0.35x / outdoor 1.0x) via audio-pod crossfade mixer
  useEffect(() => {
    if (!crossfadeMixerRef.current) {
      crossfadeMixerRef.current = createHanokCrossfadeMixer({ initialZone: activeZone });
    } else {
      crossfadeMixerRef.current.setZone(activeZone);
    }
    setAmbientZoneAttenuation(computeZoneWeatherAttenuation(activeZone));
  }, [activeZone]);

  // M-1: Hoisted Hanok audio lifecycle — BGM & weather stems keep playing across sheet close & room walks,
  // and dispose cleanly ONLY when unmounting HanokEstateScreen (e.g. returning to Classic mode).
  useEffect(() => {
    const timers = transientTimersRef.current;
    return () => {
      for (const id of timers) clearTimeout(id);
      timers.clear();
      crossfadeMixerRef.current?.dispose();
      crossfadeMixerRef.current = null;
      setAmbientZoneAttenuation(1.0);
      disposeHanokEstateAudio();
    };
  }, []);

  const scheduleTransientTimer = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      transientTimersRef.current.delete(id);
      fn();
    }, ms);
    transientTimersRef.current.add(id);
  }, []);

  const spawnTactileBurst = useCallback(
    (kind: TactileBurstKind, x: number, y: number, intensity = 1) => {
      burstIdRef.current += 1;
      const id = burstIdRef.current;
      const createdAtMs = Date.now();
      setTactileBursts((prev) => [...prev.slice(-11), { id, kind, x, y, createdAtMs, intensity }]);
      scheduleTransientTimer(() => {
        setTactileBursts((prev) => prev.filter((item) => item.id !== id));
      }, TACTILE_BURST_LIFETIME_MS + 80);
    },
    [scheduleTransientTimer],
  );

  const handleCharacterTactileBurst = useCallback(
    (payload: DioramaTactileBurstPayload) => {
      const charCenterX = Math.round(dims.width * 0.5);
      const charCenterY =
        activeSheet === 'sirutteok'
          ? Math.round(dims.height * 0.28)
          : Math.round(dims.height * getZoneGroundAnchorRatio(activeZone) - payload.spriteBoxSize * 0.35);

      const x =
        typeof payload.absoluteX === 'number' && Number.isFinite(payload.absoluteX)
          ? payload.absoluteX
          : typeof payload.localX === 'number' && Number.isFinite(payload.localX)
            ? charCenterX + (payload.localX - payload.spriteBoxSize / 2)
            : charCenterX;
      const y =
        typeof payload.absoluteY === 'number' && Number.isFinite(payload.absoluteY)
          ? payload.absoluteY
          : typeof payload.localY === 'number' && Number.isFinite(payload.localY)
            ? charCenterY + (payload.localY - payload.spriteBoxSize / 2)
            : charCenterY;

      spawnTactileBurst(payload.kind, x, y, payload.intensity ?? 1);
    },
    [activeSheet, activeZone, dims.height, dims.width, spawnTactileBurst],
  );

  const handleSirutteokBite = useCallback(() => {
    void triggerHanokHaptic('warm_tap');
    recordCareAction('sirutteok_share');
    setEatTriggerSeq((seq) => seq + 1);
    setIsCharacterEating(true);
    spawnTactileBurst(
      'eat',
      Math.round(dims.width * 0.5),
      Math.round(dims.height * (activeSheet === 'sirutteok' ? 0.32 : 0.48)),
      1.05,
    );
    setWhisper(LIVING_MOTION_COPY.kitchenMunchWhisper);
    scheduleTransientTimer(() => {
      setIsCharacterEating(false);
    }, 850);
  }, [activeSheet, dims.height, dims.width, recordCareAction, scheduleTransientTimer, spawnTactileBurst]);

  const handleWindChimeRing = useCallback(() => {
    void triggerHanokHaptic('chime_gentle');
    recordCareAction('weather_listen');
    setWindChimeTriggerSeq((seq) => seq + 1);
    spawnTactileBurst('chime', Math.max(24, dims.width - 44), Math.max(insets.top, 10) + 144, 1);
    setWhisper(LIVING_MOTION_COPY.windChimeWhisper);
  }, [dims.width, insets.top, recordCareAction, spawnTactileBurst]);

  const handleChangeJangdok = useCallback(
    (next: JangdokFermentationState) => {
      void triggerHanokHaptic('soft_purr');
      setJangdokState(next);
      spawnTactileBurst('pat', Math.round(dims.width * 0.5), Math.round(dims.height * 0.56), 0.9);
      if (storage) {
        try {
          storage.set(JANGDOK_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage write error
        }
      }
    },
    [dims.height, dims.width, spawnTactileBurst, storage],
  );

  const handlePondSurfaceTap = useCallback(
    (x: number, y: number) => {
      rippleIdRef.current += 1;
      const id = rippleIdRef.current;
      const createdAtMs = Date.now();
      setPondRipples((prev) => [...prev.slice(-5), { id, x, y, createdAtMs }]);
      setWhisper(LIVING_MOTION_COPY.pondRippleWhisper);
      scheduleTransientTimer(() => {
        setPondRipples((prev) => prev.filter((item) => item.id !== id));
      }, POND_RIPPLE_LIFETIME_MS + 80);
    },
    [scheduleTransientTimer],
  );

  const handleNapStateChange = useCallback((isNapping: boolean) => {
    setWhisper(isNapping ? LIVING_MOTION_COPY.napWhisper : LIVING_MOTION_COPY.wakeWhisper);
  }, []);

  // L-2: Persist initial story-modal milestone seal sync when opened directly via initialPanel='story'
  useEffect(() => {
    if (initialStoryBootstrap.needsInitialStampPersist && storage) {
      saveV5State(storage, initialStoryBootstrap.seed);
    }
  }, [initialStoryBootstrap, storage]);

  // H-05: Sync keyless Open-Meteo real weather when city coordinates are provided
  useEffect(() => {
    if (!weatherCoords) return;
    let alive = true;
    void fetchRealWeather(weatherCoords, fetchWeatherImpl, { cachedKind: realWeather }).then((res) => {
      if (!alive) return;
      setRealWeather(res.kind);
      if (manualWeatherPreviewRef.current === null && res.kind !== realWeather) {
        setWhisper(
          pickNextTikiTakaWhisper({
            zoneId: activeZoneRef.current,
            weather: res.kind,
          }),
        );
      }
    });
    return () => {
      alive = false;
    };
  }, [fetchWeatherImpl, pickNextTikiTakaWhisper, realWeather, weatherCoords]);

  const updateSaveState = useCallback(
    (updater: (prev: V5SaveState) => V5SaveState) => {
      setSaveState((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        if (storage) saveV5State(storage, next);
        return next;
      });
    },
    [storage],
  );

  const handleSelectBgmTrack = useCallback(
    (trackId: V5BgmTrackId | null) => {
      if (trackId === null) {
        stopBgmTrack();
        setSelectedBgmTrackId(null);
        return;
      }
      if (!canPlayBgmTrack(trackId, resolvedEntitlements)) return;
      setSelectedBgmTrackId(trackId);
      void playBgmTrack(trackId, resolvedEntitlements);
    },
    [resolvedEntitlements],
  );

  const handleOpenMonetizationPreview = useCallback(() => {
    setPreviewLockedZone(null);
    setFloorplanOpen(false);
    setActiveSheet('monetization');
    onOpenMonetizationPreview?.();
  }, [onOpenMonetizationPreview]);

  const handleOpenStory = useCallback(() => {
    void triggerHanokHaptic('warm_tap');
    updateSaveState((prev) => syncVisibleStoryBeatSeal(prev, activeStoryBeat));
    setActiveSheet('story');
  }, [activeStoryBeat, updateSaveState]);

  const handleOpenPostcardShare = useCallback(() => {
    void triggerHanokHaptic('warm_tap');
    setActiveSheet('postcard_share');
  }, []);

  const handleStampAtticSeal = useCallback(
    (sealId: string) => {
      void triggerHanokHaptic('wax_stamp');
      recordCareAction('stamp_press');
      getOfflineQueue().enqueueStamp({
        dateKey: formatLocalDateKey(new Date()),
        stampId: sealId,
      });
      updateSaveState((prev) => ({
        ...prev,
        stamps: recordStampedSealId(prev.stamps, sealId),
      }));
      setWhisper(V5_ATTIC_SEAL_COPY.stampedWhisper);
    },
    [getOfflineQueue, recordCareAction, updateSaveState],
  );

  const handleGateMailboxFarewell = useCallback(() => {
    const trip = {
      active: true,
      destination: 'gyeongju',
      companion: saveState.companion,
      startedAtMs: Date.now(),
    };
    updateSaveState((prev) => ({ ...prev, trip }));
    spawnTactileBurst('pat', Math.round(dims.width * 0.5), Math.round(dims.height * 0.52), 1.15);
    setWhisper(V5_GATE_MAILBOX_COPY.farewellWhisper);
    setActiveSheet('none');
  }, [dims.height, dims.width, saveState.companion, spawnTactileBurst, updateSaveState]);

  const navigateTo = useCallback(
    (target: HanokZoneId) => {
      const outcome = resolveZoneNavigation(activeZone, target, resolvedEntitlements);
      setPreviewLockedZone(outcome.previewLockedZone);
      if (outcome.previewLockedZone) {
        setFloorplanOpen(true);
        return;
      }
      if (outcome.shouldSlideDoor) {
        void triggerHanokHaptic('warm_tap');
        const curIdx = HANOK_ZONE_ORDER.indexOf(activeZone);
        const nextIdx = HANOK_ZONE_ORDER.indexOf(outcome.activeZone);
        setDoorDirection(nextIdx < curIdx ? 'west' : 'east');
        setFloorplanOpen(false);
        setActiveSheet('none');
        setDoorActive(true);
        setActiveZone(outcome.activeZone);
        setTactileBursts([]);
        setPondRipples([]);
        setWhisper(
          pickNextTikiTakaWhisper({
            zoneId: outcome.activeZone,
            weather: displayWeather,
          }),
        );
        onZoneChange?.(outcome.activeZone);
      } else {
        setFloorplanOpen(false);
      }
    },
    [activeZone, displayWeather, resolvedEntitlements, onZoneChange, pickNextTikiTakaWhisper],
  );

  const handleStep = useCallback(
    (direction: 'west' | 'east') => {
      const next = getAdjacentZone(activeZone, direction);
      navigateTo(next);
    },
    [activeZone, navigateTo],
  );

  // H-07 + C2: Horizontal swipe left/right between adjacent Hanok rooms (.runOnJS(true) + failOffsetY)
  const roomSwipeGesture = useMemo(
    () =>
      createSafePanGesture({
        minDistance: 24,
        activeOffsetX: [-24, 24],
        failOffsetY: [-18, 18],
        onEnd: (ev) => {
          if (ev.translationX >= 48) {
            handleStep('west');
          } else if (ev.translationX <= -48) {
            handleStep('east');
          }
        },
      }),
    [handleStep],
  );

  const handleCompleteFocus = useCallback(
    (minutes: FocusPresetMinute) => {
      updateSaveState((prev) => completeFocusSession(prev, minutes, realWeather));
      setSarangFocusCompleted(true);
      setWhisper(formatFocusCompletedWhisper(minutes));
    },
    [realWeather, updateSaveState],
  );

  const handleAdvanceStory = useCallback(() => {
    void triggerHanokHaptic('warm_tap');
    const res = advanceStory(saveState, Date.now(), resolvedEntitlements);
    setActiveStoryBeat(res.beat);
    updateSaveState(() => res.nextState);
  }, [resolvedEntitlements, saveState, updateSaveState]);

  const currentSpec = getHanokZone(activeZone);
  const currentLayers = getZoneBackdropLayers(activeZone);
  const zoneWindowRect = getZoneWeatherWindowRect(activeZone, dims.width, dims.height);
  const activeStorySeal =
    activeStoryBeat && !activeStoryBeat.isSideLoop
      ? getPhase2SealByDay(activeStoryBeat.day)
      : null;
  const activeStoryPostcard =
    activeStoryBeat && !activeStoryBeat.isSideLoop
      ? resolvePostcardVisualForDay(activeStoryBeat.day)
      : null;
  const isAtWestEdge = activeZone === HANOK_ZONE_ORDER[0];
  const isAtEastEdge = activeZone === HANOK_ZONE_ORDER[HANOK_ZONE_ORDER.length - 1];
  const hasBlockingModal = floorplanOpen || activeSheet !== 'none';
  const hasInlineActionCard =
    !hasBlockingModal &&
    (activeZone === 'yard' ||
      activeZone === 'kitchen' ||
      activeZone === 'gate' ||
      activeZone === 'sarang' ||
      activeZone === 'jars');

  // Grounding:
  // - Minimal-chrome zones (maru/jars/pond): push character naturally onto 3D floor plane.
  // - Inline-card zones (gate/yard/kitchen/sarang): compact 10dp top spacer so bottom card + '오늘 이야기' chip NEVER clip (0px overflow!).
  // - Sheet open (e.g. kitchen sirutteok): shift character cleanly upward so Poksom's full body & folded left ear stay 100% above sheet!
  const groundAnchorY = Math.round(dims.height * getZoneGroundAnchorRatio(activeZone));
  const stageTopAllowance = Math.max(insets.top, 10) + 104;
  const characterTopSpacer =
    activeSheet === 'sirutteok'
      ? 8
      : hasInlineActionCard
        ? 10
        : Math.max(24, Math.round((groundAnchorY - stageTopAllowance) * 0.42));

  const zoneWhisper = whisper;
  const todayPostcardData = useMemo<TodayMongmangPostcardData>(
    () => ({
      dateKey: formatLocalDateKey(new Date()),
      weather: displayWeather,
      memoryStampTitleKo: activeStorySeal?.titleKo ?? V5_SHARE_POSTCARD_COPY.defaultStampTitle,
      memoryStampDay: activeStoryBeat?.day ?? saveState.dayCount,
      mongmangQuoteKo: zoneWhisper,
      zoneNameKo: currentSpec.labelKo,
      companionId: mapToPodFriendId(currentSpec.owner),
    }),
    [
      activeStoryBeat?.day,
      activeStorySeal?.titleKo,
      currentSpec.labelKo,
      currentSpec.owner,
      displayWeather,
      saveState.dayCount,
      zoneWhisper,
    ],
  );

  const renderZoneBottomAction = (zone: HanokZoneSpec): ReactNode => {
    // When a fullscreen dimmed modal is open, keep underlying interactive cards unmounted -> 0px CTA bleed-through!
    if (hasBlockingModal) return null;

    if (zone.id === 'yard') {
      return (
        <View style={styles.zoneCardStack}>
          <YardAtmosphereCard
            displayWeather={displayWeather}
            isManualPreview={manualWeatherPreview !== null}
            timeOfDay={currentTimeOfDay}
            onRingWindChime={handleWindChimeRing}
          />
          <PersimmonRack
            persimmon={saveState.persimmon}
            realWeather={realWeather}
            manualWeatherPreview={manualWeatherPreview}
            onChangePersimmon={(nextPersimmon) =>
              updateSaveState((prev) => ({ ...prev, persimmon: nextPersimmon }))
            }
          />
        </View>
      );
    }

    if (zone.id === 'kitchen') {
      return (
        <HoneySirutteokAction
          mode="kitchen_hearth"
          onBite={handleSirutteokBite}
          onEmberBurst={(stage) => {
            spawnTactileBurst(
              'eat',
              Math.round(dims.width * 0.5),
              Math.round(dims.height * 0.5),
              stage === 'bake' ? 1.25 : 1.05,
            );
          }}
          onComplete={() => setWhisper(HANOK_LEXICON.kitchenSnackWhisper)}
        />
      );
    }

    if (zone.id === 'gate') {
      return (
        <GateDepartureAction
          companion={saveState.companion}
          destination="gyeongju"
          initialTrip={saveState.trip}
          arrivedPostcardCount={V5_PHASE2_OUTING_POSTCARDS.length}
          onOpenMailbox={() => setActiveSheet('mailbox')}
          onTripStarted={(trip) => {
            updateSaveState((prev) => ({ ...prev, trip }));
            spawnTactileBurst(
              'pat',
              Math.round(dims.width * 0.5),
              Math.round(dims.height * 0.52),
              1.1,
            );
            setWhisper(HANOK_LEXICON.gateDepartedWhisper);
          }}
        />
      );
    }

    if (zone.id === 'sarang') {
      return (
        <View style={styles.zoneCardStack}>
          <SarangStudyDesk
            trip={saveState.trip}
            ambientStem={displayWeather}
            onRunningChange={setSarangFocusRunning}
            onCompleteSession={handleCompleteFocus}
          />
          <SarangGramophonePlayer
            entitlements={resolvedEntitlements}
            activeTrackId={selectedBgmTrackId}
            focusRunning={sarangFocusRunning}
            focusCompleted={sarangFocusCompleted}
            onSelectTrack={handleSelectBgmTrack}
            onOpenMonetizationPreview={handleOpenMonetizationPreview}
          />
        </View>
      );
    }

    if (zone.id === 'jars') {
      return (
        <JangdokFermentationCard
          state={jangdokState}
          onChangeState={handleChangeJangdok}
          onPpogwinReact={setWhisper}
        />
      );
    }

    // Minimal-chrome default maru / pond: compact action chips only (>70% unobstructed 3D diorama!)
    return (
      <View testID="hanok-action-chips" style={styles.chipRow}>
        {zone.id === 'maru' && (
          <>
            <Pressable
              testID="hanok-open-sirutteok-btn"
              accessibilityRole="button"
              accessibilityLabel={HANOK_LEXICON.sirutteokTitle}
              hitSlop={4}
              onPress={() => setActiveSheet('sirutteok')}
              style={styles.actionChipPrimary}
            >
              <Text style={styles.actionChipPrimaryText} maxFontSizeMultiplier={1.4}>
                {HANOK_LEXICON.actionChipSirutteok}
              </Text>
            </Pressable>
            <Pressable
              testID="hanok-open-routine-btn"
              accessibilityRole="button"
              accessibilityLabel={HANOK_LEXICON.routinePlaqueTitle}
              hitSlop={4}
              onPress={() => setActiveSheet('routine')}
              style={styles.actionChip}
            >
              <Text style={styles.actionChipText} maxFontSizeMultiplier={1.4}>
                {HANOK_LEXICON.actionChipRoutine}
              </Text>
            </Pressable>
          </>
        )}
        <Pressable
          testID="hanok-open-attic-btn"
          accessibilityRole="button"
          accessibilityLabel={V5_ATTIC_SEAL_COPY.chipA11y}
          hitSlop={4}
          onPress={() => setActiveSheet('attic')}
          style={styles.actionChip}
        >
          <Text style={styles.actionChipText} maxFontSizeMultiplier={1.4}>
            {V5_ATTIC_SEAL_COPY.chipLabel}
          </Text>
        </Pressable>
        <Pressable
          testID="hanok-open-story-btn"
          accessibilityRole="button"
          accessibilityLabel={HANOK_LEXICON.storyAdvanceA11y}
          hitSlop={4}
          onPress={handleOpenStory}
          style={styles.actionChip}
        >
          <Text style={styles.actionChipText} maxFontSizeMultiplier={1.4}>
            {HANOK_LEXICON.actionChipStory}
          </Text>
        </Pressable>
      </View>
    );
  };

  const renderDefaultZone = (zone: HanokZoneSpec): ReactNode => (
    <ScrollView
      contentContainerStyle={[
        styles.zoneScrollContent,
        activeSheet === 'sirutteok' && styles.zoneScrollContentTopAligned,
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Grounded 3D character plane: sits on room floor/stone path, or lifts cleanly above open sirutteok/hearth sheet */}
      <View style={[styles.characterGroundSlot, { paddingTop: characterTopSpacer }]}>
        <DioramaCharacter
          characterId={zone.owner}
          displayNameOverride={zone.owner === 'mongmang' ? companionNickname : null}
          viewportWidth={dims.width}
          whisperText={zoneWhisper}
          hideWhisper
          showBrushProp={zone.id === 'maru' && !hasBlockingModal}
          isEating={isCharacterEating}
          eatTriggerSeq={eatTriggerSeq}
          onPet={() => {
            void triggerHanokHaptic('soft_purr');
            recordCareAction('friend_pat');
            const ownerFriend: V5TikiTakaFriendId =
              zone.owner === 'bobusang' ? 'mongmang' : zone.owner;
            setWhisper(
              pickNextTikiTakaWhisper({
                zoneId: zone.id,
                weather: displayWeather,
                friendId: ownerFriend,
              }),
            );
          }}
          onBrush={() => {
            brushSeqRef.current += 1;
            setWhisper(
              brushSeqRef.current === 1
                ? HANOK_LEXICON.brushWhisper
                : pickRotatingMotionWhisper(LIVING_MOTION_COPY.brushWhispers, brushSeqRef.current),
            );
          }}
          onTactileBurst={handleCharacterTactileBurst}
          onNapStateChange={handleNapStateChange}
        />
      </View>

      {/* Bottom 1-line whisper bar (<= 14sp) — hidden while modal/sheet is open so zero ghost text bleeds through */}
      {!hasBlockingModal && (
        <View testID="hanok-whisper-bar" style={styles.whisperBar}>
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.35}
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="hangul-word"
            style={styles.whisperBarText}
          >
            {zoneWhisper}
          </Text>
        </View>
      )}

      {/* Zone interactive dock or minimal action chips */}
      <View style={styles.bottomDock}>{renderZoneBottomAction(zone)}</View>

      {/* Secondary quick-open chips for sarang/yard/kitchen/gate/jars so story, mailbox & mixer remain 1 tap away */}
      {!hasBlockingModal &&
        (zone.id === 'sarang' ||
          zone.id === 'yard' ||
          zone.id === 'kitchen' ||
          zone.id === 'gate' ||
          zone.id === 'jars') && (
        <View style={styles.secondaryChipRow}>
          {zone.id === 'sarang' && (
            <Pressable
              testID="hanok-open-mixer-btn"
              accessibilityRole="button"
              accessibilityLabel={HANOK_LEXICON.audioMixerTitle}
              hitSlop={4}
              onPress={() => setActiveSheet('mixer')}
              style={styles.actionChip}
            >
              <Text style={styles.actionChipText} maxFontSizeMultiplier={1.35}>
                {HANOK_LEXICON.actionChipMixer}
              </Text>
            </Pressable>
          )}
          {zone.id === 'gate' && (
            <Pressable
              testID="gate-open-mailbox-btn"
              accessibilityRole="button"
              accessibilityLabel={V5_GATE_MAILBOX_COPY.chipA11y}
              hitSlop={4}
              onPress={() => setActiveSheet('mailbox')}
              style={styles.actionChip}
            >
              <Text style={styles.actionChipText} maxFontSizeMultiplier={1.35}>
                {V5_GATE_MAILBOX_COPY.chipLabel}
              </Text>
            </Pressable>
          )}
          <Pressable
            testID="hanok-open-story-btn"
            accessibilityRole="button"
            accessibilityLabel={HANOK_LEXICON.storyAdvanceA11y}
            hitSlop={4}
            onPress={handleOpenStory}
            style={styles.actionChip}
          >
            <Text style={styles.actionChipText} maxFontSizeMultiplier={1.35}>
              {HANOK_LEXICON.actionChipStory}
            </Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );

  return (
    <SafeGestureDetector gesture={roomSwipeGesture}>
      <View testID="hanok-estate-screen" style={[styles.root, { backgroundColor: currentSpec.accentBg }]}>
        {/* P2-10: Explicit dark-content status bar over light hanji header so icons stay crisp at 1.0x and 2.0x */}
        <StatusBar barStyle="dark-content" />

        {/* 3-Layer Hanok Sandwich for cutout zones (maru/kitchen/sarang/gate): L0 -> SkiaWeatherLayer -> L1 */}
        {currentLayers.hasCutout && currentLayers.l0 ? (
          <Image
            testID="hanok-layer-l0"
            source={currentLayers.l0}
            resizeMode="cover"
            style={styles.backdropLayerL0}
          />
        ) : (
          <Image
            testID="hanok-layer-master"
            source={currentLayers.master}
            resizeMode="cover"
            style={styles.backdropLayerL0}
          />
        )}

        <SkiaWeatherLayer
          weather={displayWeather}
          isIndoor={currentSpec.isIndoor}
          timeOfDay={currentTimeOfDay}
          lowTierGpu={lowTierGpu}
          viewportWidth={dims.width}
          viewportHeight={dims.height}
          windowRect={currentSpec.isIndoor ? zoneWindowRect : undefined}
        />

        {currentLayers.hasCutout && currentLayers.l1 ? (
          <Image
            testID="hanok-layer-l1"
            source={currentLayers.l1}
            resizeMode="cover"
            style={styles.backdropLayerL1}
          />
        ) : null}

        {/* Deepcraft Axis 1: Tactile Skia particle bursts, kitchen embers/steam, indoor lantern glow, yard chime, pond ripples */}
        <TactileJuiceLayer
          zoneId={activeZone}
          viewportWidth={dims.width}
          viewportHeight={dims.height}
          topInset={insets.top}
          lowTierGpu={lowTierGpu}
          interactiveEnabled={!hasBlockingModal}
          bursts={tactileBursts}
          pondRipples={pondRipples}
          windChimeTriggerSeq={windChimeTriggerSeq}
          onWindChimeRing={handleWindChimeRing}
          onPondSurfaceTap={handlePondSurfaceTap}
        />

        {/* P0-2 & P0-4: Slim 1-line compact header with right-hand 7-zone Mini Floorplan button (0px clipped tabs!) */}
        <View
          testID="hanok-compact-header"
          style={[
            styles.compactHeader,
            {
              paddingTop: Math.max(insets.top, 10) + 4,
              paddingLeft: Math.max(insets.left, 12),
              paddingRight: Math.max(insets.right, 12),
            },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              {onBackToClassic ? (
                <Pressable
                  testID="hanok-back-to-classic"
                  accessibilityRole="button"
                  accessibilityLabel={HANOK_LEXICON.v5BackToClassicA11y}
                  hitSlop={6}
                  onPress={onBackToClassic}
                  style={styles.backBtn}
                >
                  <Text style={styles.backBtnText} maxFontSizeMultiplier={1.3}>
                    {HANOK_LEXICON.v5BackToClassicLabel}
                  </Text>
                </Pressable>
              ) : null}
              <View style={styles.titleBlock}>
                <Text
                  testID="hanok-active-zone-title"
                  style={styles.zoneTitle}
                  maxFontSizeMultiplier={1.35}
                  textBreakStrategy="balanced"
                  lineBreakStrategyIOS="hangul-word"
                >
                  {currentSpec.labelKo}
                </Text>
                <Text
                  style={styles.zoneTheme}
                  maxFontSizeMultiplier={1.3}
                  textBreakStrategy="balanced"
                  lineBreakStrategyIOS="hangul-word"
                >
                  {currentSpec.themeKo}
                </Text>
              </View>
            </View>

            <Pressable
              testID="hanok-floorplan-open-btn"
              accessibilityRole="button"
              accessibilityLabel={HANOK_LEXICON.floorplanOpenA11y}
              hitSlop={6}
              onPress={() => setFloorplanOpen(true)}
              style={styles.floorplanBtn}
            >
              <Text style={styles.floorplanBtnText} maxFontSizeMultiplier={1.35}>
                {HANOK_LEXICON.floorplanOpenLabel}
              </Text>
            </Pressable>
          </View>

          {/* Compact top weather preview strip placed strictly ABOVE all room window cutouts */}
          <View testID="hanok-weather-dial" style={styles.weatherDialRow}>
            {WEATHER_DIAL_ITEMS.map((item) => {
              const selected = displayWeather === item.id;
              return (
                <Pressable
                  key={item.id}
                  testID={`weather-dial-${item.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={formatWeatherDialA11y(item.labelKo)}
                  accessibilityState={{ selected }}
                  hitSlop={4}
                  onPress={() => {
                    void triggerHanokHaptic('warm_tap');
                    recordCareAction('weather_listen');
                    getOfflineQueue().enqueueWeatherCache({
                      dateKey: formatLocalDateKey(new Date()),
                      weather: item.id,
                    });
                    setManualWeatherPreview(item.id);
                    setWhisper(
                      pickNextTikiTakaWhisper({
                        zoneId: activeZone,
                        weather: item.id,
                      }),
                    );
                  }}
                  style={[styles.weatherChip, selected && styles.weatherChipActive]}
                >
                  <Text
                    style={[styles.weatherChipText, selected && styles.weatherChipTextActive]}
                    maxFontSizeMultiplier={1.3}
                  >
                    {item.labelKo}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Strictly 1 mounted zone at a time */}
        <View
          key={currentSpec.id}
          testID={`hanok-zone-mounted-${currentSpec.id}`}
          style={[
            styles.stage,
            {
              paddingLeft: Math.max(insets.left, 12),
              paddingRight: Math.max(insets.right, 12),
              paddingBottom: Math.max(insets.bottom, 16) + 8,
            },
          ]}
        >
          <View style={styles.zoneBody}>
            {renderZoneContent ? renderZoneContent(currentSpec) : renderDefaultZone(currentSpec)}
          </View>

          {/* R2 P0-1: Unmount bottom edge navigation bar while any sheet/modal is open (0px sheet-nav overlap!) */}
          {!hasBlockingModal && (
            <View style={styles.edgeNavRow}>
              <Pressable
                testID="hanok-step-west"
                accessibilityRole="button"
                accessibilityLabel={HANOK_LEXICON.stepWestA11y}
                accessibilityState={{ disabled: isAtWestEdge }}
                disabled={isAtWestEdge}
                hitSlop={6}
                onPress={() => handleStep('west')}
                style={[styles.stepButton, isAtWestEdge && styles.stepButtonDisabled]}
              >
                <Text
                  style={[styles.stepButtonText, isAtWestEdge && styles.stepButtonTextDisabled]}
                  maxFontSizeMultiplier={1.35}
                >
                  {HANOK_LEXICON.stepWestLabel}
                </Text>
              </Pressable>
              <Pressable
                testID="hanok-step-east"
                accessibilityRole="button"
                accessibilityLabel={HANOK_LEXICON.stepEastA11y}
                accessibilityState={{ disabled: isAtEastEdge }}
                disabled={isAtEastEdge}
                hitSlop={6}
                onPress={() => handleStep('east')}
                style={[styles.stepButton, isAtEastEdge && styles.stepButtonDisabled]}
              >
                <Text
                  style={[styles.stepButtonText, isAtEastEdge && styles.stepButtonTextDisabled]}
                  maxFontSizeMultiplier={1.35}
                >
                  {HANOK_LEXICON.stepEastLabel}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* P0-4 (v5-09): Fullscreen dimmed 7-Zone Mini Hanok Floorplan Modal + Integrated Hanok Key Preview */}
        {floorplanOpen && (
          <MiniFloorplanModal
            activeZone={activeZone}
            entitlements={resolvedEntitlements}
            previewLockedZone={previewLockedZone}
            onSelectZone={navigateTo}
            onDismissLockedPreview={() => {
              setPreviewLockedZone(null);
              setFloorplanOpen(false);
            }}
            onClose={() => {
              setPreviewLockedZone(null);
              setFloorplanOpen(false);
            }}
            onOpenMonetizationPreview={handleOpenMonetizationPreview}
          />
        )}

        {/* Phase 5 S1+S2: Integrated Hanok Pass Preview Sheet (Restore, LegalInfoModal, Forever-Free) */}
        {activeSheet === 'monetization' && (
          <HanokPassPreviewSheet
            visible
            entitlements={resolvedEntitlements}
            onClose={() => setActiveSheet('none')}
            onEntitlementsUpdated={(next) => setResolvedEntitlements(next)}
          />
        )}

        {/* Phase 5 Session 1: Attic 18-Seal Red Wax Stamp & Outing Postcard Modal */}
        {activeSheet === 'attic' && (
          <AtticSealAlbumModal
            stampedSealIds={saveState.stamps}
            onStampSeal={handleStampAtticSeal}
            onOpenTodayPostcardShare={handleOpenPostcardShare}
            onClose={() => setActiveSheet('none')}
          />
        )}

        {/* M-S6 Share Pod: 1-Tap "오늘의 몽망이 엽서" Share Modal */}
        {activeSheet === 'postcard_share' && (
          <View
            testID="hanok-postcard-share-modal"
            style={[
              styles.sheetBackdrop,
              {
                paddingTop: Math.max(insets.top, 12) + 8,
                paddingBottom: Math.max(insets.bottom, 16) + 8,
                paddingLeft: Math.max(insets.left, 14),
                paddingRight: Math.max(insets.right, 14),
              },
            ]}
          >
            <View testID="hanok-postcard-share-card-shell" style={styles.storyModalCard}>
              <View style={styles.sheetHeaderRow}>
                <Text style={styles.storyBadge}>{V5_SHARE_POSTCARD_COPY.modalTitle}</Text>
                <Pressable
                  testID="hanok-postcard-share-close-btn"
                  accessibilityRole="button"
                  accessibilityLabel={HANOK_LEXICON.sheetCloseA11y}
                  hitSlop={6}
                  onPress={() => {
                    void triggerHanokHaptic('warm_tap');
                    setActiveSheet('none');
                  }}
                  style={styles.sheetCloseBtn}
                >
                  <Text style={styles.sheetCloseText} maxFontSizeMultiplier={1.35}>
                    {HANOK_LEXICON.sheetCloseLabel}
                  </Text>
                </Pressable>
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                <TodayMongmangShareCard
                  testID="hanok-today-postcard-card"
                  data={todayPostcardData}
                  onShareResult={() => {
                    void triggerHanokHaptic('warm_tap');
                  }}
                />
              </ScrollView>
            </View>
          </View>
        )}

        {/* Phase 5 Session 1: Gate Outing Mailbox Modal */}
        {activeSheet === 'mailbox' && (
          <GateMailboxModal
            trip={saveState.trip}
            onSendNewOuting={handleGateMailboxFarewell}
            onClose={() => setActiveSheet('none')}
          />
        )}

        {/* P0-5 (v5-11): Dedicated 30-Day Personalized Memory-Tag Story Modal */}
        {activeSheet === 'story' && activeStoryBeat && (
          <View
            testID="hanok-story-modal"
            style={[
              styles.sheetBackdrop,
              {
                paddingTop: Math.max(insets.top, 12) + 8,
                paddingBottom: Math.max(insets.bottom, 16) + 8,
                paddingLeft: Math.max(insets.left, 14),
                paddingRight: Math.max(insets.right, 14),
              },
            ]}
          >
            <View testID="hanok-story-card" style={styles.storyModalCard}>
              <View style={styles.sheetHeaderRow}>
                <Text style={styles.storyBadge}>{HANOK_LEXICON.storyModalBadge}</Text>
                <Pressable
                  testID="hanok-story-close-btn"
                  accessibilityRole="button"
                  accessibilityLabel={HANOK_LEXICON.sheetCloseA11y}
                  hitSlop={6}
                  onPress={() => setActiveSheet('none')}
                  style={styles.sheetCloseBtn}
                >
                  <Text style={styles.sheetCloseText} maxFontSizeMultiplier={1.35}>
                    {HANOK_LEXICON.sheetCloseLabel}
                  </Text>
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.storyScroll}>
                {/* Personalized Memory Tag Pills */}
                <View testID="hanok-story-memory-tags" style={styles.memoryTagRow}>
                  <View style={styles.memoryTagChip}>
                    <Text style={styles.memoryTagText} maxFontSizeMultiplier={1.3}>
                      {`${HANOK_LEXICON.storyMemoryFriendPrefix}${V5_COMPANION_NAMES_KO[saveState.storyTags.closestFriend]}`}
                    </Text>
                  </View>
                  <View style={styles.memoryTagChip}>
                    <Text style={styles.memoryTagText} maxFontSizeMultiplier={1.3}>
                      {`${HANOK_LEXICON.storyMemorySnackPrefix}${V5_SNACK_NAMES_KO[saveState.storyTags.favoriteSnack]}`}
                    </Text>
                  </View>
                  <View style={styles.memoryTagChip}>
                    <Text style={styles.memoryTagText} maxFontSizeMultiplier={1.3}>
                      {`${HANOK_LEXICON.storyMemoryWeatherPrefix}${V5_WEATHER_MOODS_KO[saveState.storyTags.favoriteWeather]}`}
                    </Text>
                  </View>
                </View>

                <Text
                  style={styles.storyTitle}
                  textBreakStrategy="balanced"
                  lineBreakStrategyIOS="hangul-word"
                >
                  {formatStoryDayHeading(activeStoryBeat.day, activeStoryBeat.titleKo)}
                </Text>
                <Text
                  style={styles.storyBody}
                  textBreakStrategy="balanced"
                  lineBreakStrategyIOS="hangul-word"
                >
                  {activeStoryBeat.bodyKo}
                </Text>

                {activeStorySeal ? (
                  <View
                    testID={`story-memory-seal-${activeStorySeal.id}`}
                    style={styles.storySealRow}
                  >
                    <Image
                      source={activeStorySeal.source}
                      resizeMode="contain"
                      style={styles.storySealImage}
                    />
                    <View style={styles.storySealMeta}>
                      <Text style={styles.storySealBadge} maxFontSizeMultiplier={1.3}>
                        {HANOK_LEXICON.memorySeal}
                      </Text>
                      <Text
                        style={styles.storySealTitle}
                        textBreakStrategy="balanced"
                        lineBreakStrategyIOS="hangul-word"
                      >
                        {activeStorySeal.titleKo}
                      </Text>
                      <Text
                        style={styles.storySealLine}
                        textBreakStrategy="balanced"
                        lineBreakStrategyIOS="hangul-word"
                      >
                        {activeStorySeal.albumLineKo}
                      </Text>
                    </View>
                  </View>
                ) : null}

                {activeStoryPostcard?.kind === 'postcard' ? (
                  <View
                    testID={`story-outing-postcard-${activeStoryPostcard.id}`}
                    style={styles.storyPostcardCard}
                  >
                    <View
                      testID="story-outing-postcard-frame"
                      style={styles.storyPostcardFrame}
                    >
                      <Image
                        testID="story-outing-postcard-image"
                        source={activeStoryPostcard.source}
                        resizeMode="contain"
                        style={styles.storyPostcardImage}
                      />
                    </View>
                    <View style={styles.storyPostcardHeaderRow}>
                      <Text style={styles.storySealBadge} maxFontSizeMultiplier={1.25}>
                        {HANOK_LEXICON.outingPostcardHeading}
                      </Text>
                      <Text
                        style={styles.storySealTitle}
                        maxFontSizeMultiplier={1.25}
                        textBreakStrategy="balanced"
                        lineBreakStrategyIOS="hangul-word"
                      >
                        {activeStoryPostcard.titleKo}
                      </Text>
                    </View>
                    <Text
                      style={[styles.storySealLine, styles.storyPostcardCaption]}
                      maxFontSizeMultiplier={1.25}
                      textBreakStrategy="balanced"
                      lineBreakStrategyIOS="hangul-word"
                    >
                      {activeStoryPostcard.captionKo}
                    </Text>
                  </View>
                ) : null}

                {activeStoryPostcard?.kind === 'seal_preview_fallback' ? (
                  <View
                    testID={`story-postcard-fallback-day${activeStoryPostcard.day}`}
                    style={styles.storyPostcardCard}
                  >
                    <View style={styles.storyFallbackPreviewWrap}>
                      <Image
                        source={activeStoryPostcard.fallbackZoneBackdrop}
                        resizeMode="cover"
                        style={styles.storyFallbackBackdrop}
                      />
                      <Image
                        source={activeStoryPostcard.sealSource}
                        resizeMode="contain"
                        style={styles.storyFallbackSeal}
                      />
                    </View>
                    <Text style={styles.storySealBadge} maxFontSizeMultiplier={1.3}>
                      {HANOK_LEXICON.outingPostcardHeading}
                    </Text>
                    <Text
                      style={styles.storySealTitle}
                      textBreakStrategy="balanced"
                      lineBreakStrategyIOS="hangul-word"
                    >
                      {activeStoryPostcard.titleKo}
                    </Text>
                    <Text
                      style={styles.storySealLine}
                      textBreakStrategy="balanced"
                      lineBreakStrategyIOS="hangul-word"
                    >
                      {activeStoryPostcard.fallbackCaptionKo}
                    </Text>
                  </View>
                ) : null}
              </ScrollView>

              <View style={styles.storyFooterActions}>
                <Pressable
                  testID="hanok-story-share-postcard-btn"
                  accessibilityRole="button"
                  accessibilityLabel={V5_SHARE_POSTCARD_COPY.openShareA11y}
                  hitSlop={4}
                  onPress={handleOpenPostcardShare}
                  style={styles.storyShareBtn}
                >
                  <Text style={styles.storyShareBtnText} maxFontSizeMultiplier={1.35}>
                    {V5_SHARE_POSTCARD_COPY.openShareCta}
                  </Text>
                </Pressable>
                <Pressable
                  testID="hanok-story-advance-btn"
                  accessibilityRole="button"
                  accessibilityLabel={HANOK_LEXICON.storyAdvanceA11y}
                  hitSlop={4}
                  onPress={handleAdvanceStory}
                  style={styles.storyAdvanceBtn}
                >
                  <Text style={styles.storyAdvanceBtnText} maxFontSizeMultiplier={1.4}>
                    {HANOK_LEXICON.storyNextLabel}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        {/* P0-1 & P0-3 (v5-04 / v5-07 / v5-08): Dimmed Scrollable Bottom Sheet with 0px nav overlap & <=42% cap for sirutteok/hearth */}
        {(activeSheet === 'mixer' || activeSheet === 'routine' || activeSheet === 'sirutteok') && (
          <View
            testID={`hanok-sheet-modal-${activeSheet}`}
            style={[
              styles.sheetBackdropBottom,
              {
                paddingTop:
                  activeSheet === 'mixer'
                    ? Math.max(insets.top, 12) + 6
                    : Math.max(insets.top, 20) + 12,
                paddingBottom:
                  activeSheet === 'mixer'
                    ? Math.max(insets.bottom, 20) + 8
                    : Math.max(insets.bottom, 24) + 12,
                paddingLeft: Math.max(insets.left, 12),
                paddingRight: Math.max(insets.right, 12),
              },
            ]}
          >
            <View
              style={[
                styles.sheetContainer,
                activeSheet === 'mixer' && styles.sheetContainerMixer,
                activeSheet === 'sirutteok' && styles.sheetContainerCompact,
              ]}
            >
              <View style={styles.sheetCloseBar}>
                <Pressable
                  testID="hanok-sheet-close-btn"
                  accessibilityRole="button"
                  accessibilityLabel={HANOK_LEXICON.sheetCloseA11y}
                  hitSlop={6}
                  onPress={() => setActiveSheet('none')}
                  style={styles.sheetCloseBtn}
                >
                  <Text style={styles.sheetCloseText} maxFontSizeMultiplier={1.35}>
                    {HANOK_LEXICON.sheetCloseLabel}
                  </Text>
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sheetScrollContent}
              >
                {activeSheet === 'mixer' && (
                  <AudioMixerSheet
                    entitlements={resolvedEntitlements}
                    activeZone={activeZone}
                    selectedTrackId={selectedBgmTrackId}
                    onSelectTrack={handleSelectBgmTrack}
                    initialWeatherStems={activeWeatherStems}
                    onChangeWeatherStems={setActiveWeatherStems}
                    onOpenMonetizationPreview={handleOpenMonetizationPreview}
                  />
                )}
                {activeSheet === 'routine' && (
                  <RoutinePlaque
                    routines={saveState.routines}
                    onChangeRoutines={(nextRoutines) =>
                      updateSaveState((prev) => ({ ...prev, routines: nextRoutines }))
                    }
                  />
                )}
                {activeSheet === 'sirutteok' && (
                  <HoneySirutteokAction
                    mode={activeZone === 'kitchen' ? 'kitchen_hearth' : 'maru_share'}
                    onBite={handleSirutteokBite}
                    onComplete={() =>
                      setWhisper(
                        activeZone === 'kitchen'
                          ? HANOK_LEXICON.kitchenSnackWhisper
                          : HANOK_LEXICON.sirutteokDoneWhisper,
                      )
                    }
                  />
                )}
              </ScrollView>
            </View>
          </View>
        )}

        {/* Phase 5 Session 1: First 60s Zero-Explanation Translucent Hanji First-Touch Onboarding */}
        {onboardingOpen && !hasBlockingModal && activeZone === 'maru' ? (
          <FirstTouchOnboarding
            storage={storage}
            initialStep={initialOnboardingStep}
            onPetBurst={(x, y) => {
              void triggerHanokHaptic('soft_purr');
              recordCareAction('friend_pat');
              spawnTactileBurst('pat', x, y, 1.2);
              setWhisper(V5_ONBOARDING_COPY.petCompleteWhisper);
            }}
            onComplete={({ nickname }) => {
              void triggerHanokHaptic('warm_tap');
              getOfflineQueue().enqueueNickname({
                dateKey: formatLocalDateKey(new Date()),
                nickname,
              });
              setCompanionNickname(nickname);
              setOnboardingOpen(false);
            }}
          />
        ) : null}

        <SlidingDoorTransition
          active={doorActive}
          durationMs={currentSpec.doorTransitionMs}
          viewportWidth={dims.width}
          direction={doorDirection}
          zoneLabelKo={currentSpec.labelKo}
          onTransitionComplete={() => setDoorActive(false)}
        />
      </View>
    </SafeGestureDetector>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdropLayerL0: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: 1,
  },
  backdropLayerL1: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: 3,
  },
  compactHeader: {
    zIndex: 14,
    paddingBottom: 8,
    backgroundColor: 'rgba(248, 242, 232, 0.9)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 104, 71, 0.2)',
    gap: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  titleBlock: {
    flexShrink: 1,
  },
  backBtn: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  zoneTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  zoneTheme: {
    fontSize: 11,
    color: '#5C4430',
  },
  floorplanBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#5B4028',
    justifyContent: 'center',
    alignItems: 'center',
  },
  floorplanBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FBF6EC',
  },
  weatherDialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  weatherChip: {
    minHeight: 44,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    backgroundColor: 'rgba(251, 246, 236, 0.94)',
    justifyContent: 'center',
  },
  weatherChipActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  weatherChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  weatherChipTextActive: {
    color: '#FBF6EC',
  },
  stage: {
    flex: 1,
    justifyContent: 'flex-end',
    zIndex: 10,
  },
  zoneBody: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  zoneScrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 8,
  },
  zoneScrollContentTopAligned: {
    justifyContent: 'flex-start',
  },
  characterGroundSlot: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  whisperBar: {
    maxWidth: '94%',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(43, 33, 24, 0.82)',
  },
  whisperBarText: {
    fontSize: 13,
    lineHeight: 18,
    color: '#FBF6EC',
    textAlign: 'center',
  },
  bottomDock: {
    width: '100%',
    alignItems: 'center',
  },
  zoneCardStack: {
    width: '100%',
    gap: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  actionChipPrimary: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#5B4028',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionChipPrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FBF6EC',
  },
  actionChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(251, 246, 236, 0.94)',
    borderWidth: 1,
    borderColor: '#9A744F',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  edgeNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 4,
  },
  stepButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(251, 246, 236, 0.94)',
    borderWidth: 1,
    borderColor: '#8B6847',
    justifyContent: 'center',
  },
  // P2-10: Solid high-contrast disabled styling (#584533 on #E6DDD0 = 6.3:1 WCAG AA/AAA, never low-contrast opacity)
  stepButtonDisabled: {
    backgroundColor: '#E6DDD0',
    borderColor: '#B6A48E',
  },
  stepButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  stepButtonTextDisabled: {
    color: '#584533',
  },
  sheetBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(26, 20, 15, 0.56)',
    justifyContent: 'center',
    zIndex: 40,
  },
  sheetBackdropBottom: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(26, 20, 15, 0.54)',
    justifyContent: 'flex-end',
    zIndex: 40,
  },
  sheetContainer: {
    maxHeight: '84%',
    gap: 6,
  },
  sheetContainerMixer: {
    maxHeight: '96%',
  },
  sheetContainerCompact: {
    maxHeight: '42%',
  },
  sheetCloseBar: {
    alignItems: 'flex-end',
  },
  sheetScrollContent: {
    paddingBottom: 6,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sheetCloseBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: '#9A744F',
    justifyContent: 'center',
  },
  sheetCloseText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  storyModalCard: {
    maxHeight: '94%',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: '#9A744F',
    gap: 8,
  },
  storyBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7A3E1D',
  },
  storyScroll: {
    gap: 8,
    paddingBottom: 2,
  },
  memoryTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  memoryTagChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#C5B39B',
  },
  memoryTagText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4A3623',
  },
  storyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  storyBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#4A3623',
  },
  storySealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 14,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: '#D4C2A8',
  },
  storySealImage: {
    width: 52,
    height: 52,
  },
  storySealMeta: {
    flex: 1,
    gap: 2,
  },
  storySealBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7A3E1D',
  },
  storySealTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  storySealLine: {
    fontSize: 11.5,
    lineHeight: 16.5,
    color: '#5C4430',
  },
  storyPostcardCard: {
    gap: 4,
    padding: 8,
    borderRadius: 14,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: '#D4C2A8',
    alignItems: 'center',
  },
  storyPostcardFrame: {
    width: 126,
    height: 224,
    aspectRatio: 9 / 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    backgroundColor: '#EFE4D0',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  storyPostcardImage: {
    width: 126,
    height: 224,
    aspectRatio: 9 / 16,
    maxHeight: 224,
    borderRadius: 12,
    alignSelf: 'center',
  },
  storyPostcardHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  storyPostcardCaption: {
    textAlign: 'center',
  },
  storyFallbackPreviewWrap: {
    width: '100%',
    height: 120,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyFallbackBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.45,
  },
  storyFallbackSeal: {
    width: 72,
    height: 72,
  },
  storyFooterActions: {
    gap: 8,
  },
  storyShareBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#9A744F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyShareBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  storyAdvanceBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#5B4028',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyAdvanceBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FBF6EC',
  },
});
