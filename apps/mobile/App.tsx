import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppFonts } from './src/ui/type';
import { useLocale } from './src/i18n/react';
import { tIn } from './src/i18n';
import { GameApp } from './src/game/GameApp';
import { kv } from './src/game/storage';
import { PARAMS, readParamsFrom, useDriveClock } from './src/render/clock';
import { useSyncReduceMotion } from './src/render/reduceMotion';
import { HomeScreen } from './src/screens/HomeScreen';
import { IntroScreen } from './src/screens/IntroScreen';
import { StrokeScreen } from './src/screens/StrokeScreen';
import { DreamCardPreview } from './src/render/dreamCard/DreamCardPreview';
import { M1Board } from './src/screens/M1Board';
import { IreFramesBoard } from './src/screens/IreFramesBoard';
import { SheetBoard } from './src/screens/SheetBoard';
import { SupporterSheet } from './src/screens/SupporterSheet';
import { StageAShell, type HealSubTab, type StageATab } from './src/screens/stageA/StageAShell';
import { Phase1RaisingShell, type Phase1ViewMode } from './src/screens/phase1/Phase1RaisingShell';
import {
  OUTING_DURATION_MS,
  V42_OUTING_DESTINATIONS,
  createInitialFirstMeetingState,
  createInitialV42JourneyState,
  createPhase1RaisingStore,
  isInkStoneId,
  parseV42QaDeepLink,
  resolveQaCaptureStatusBarStyle,
  saveFirstMeetingStateSync,
  saveNightRitualEntrySync,
  saveV42JourneyStateSync,
  toLocalDateKey,
  type InkStoneId,
  type KeyValueStore,
  type OutingDestinationId,
  type V42QaDeepLinkParams,
} from './src/raising';
import type { AlbumSubTab } from './src/screens/stageA/DreamAlbumStageAScreen';
import type { ArtStyleId, PostcardId } from './src/data/worldBible';
import {
  HanokEstateScreen,
  getEntitlementState,
  migrateV42ToV5,
  parseV5QaDeepLink,
  type V5QaDeepLinkParams,
} from './src/v5';
import { NetBridge } from './src/net/NetBridge';
import { LinkReceiver } from './src/net/LinkReceiver';
import { registerIreEncoder } from './src/share/ireVideo';
import { nativeIreEncoder } from './src/share/ireNativeEncoder';

// 이레 영상 인코더(C10 로컬 모듈). 모듈이 없는 빌드·웹이면 null → 등록하지 않은 것과 같아 이미지판(C7 폴백)
registerIreEncoder(nativeIreEncoder());

/** 맡겨 두기 확인판(가짜 서버 포함)은 개발 번들에만: 제품 번들에서는 __DEV__ 분기가 접혀 fakeServer가 들어가지 않는다(리뷰 L7) */
function DevCloudBoard() {
  const { CloudBoard } = require('./src/screens/CloudBoard') as typeof import('./src/screens/CloudBoard');
  return <CloudBoard />;
}
/** 통계·링크 시트 확인판(C11)도 개발 번들에만 */
function DevNetBoard() {
  const { NetBoard } = require('./src/screens/NetBoard') as typeof import('./src/screens/NetBoard');
  return <NetBoard />;
}

// 기본 = 앱 흐름(GameApp). 스파이크 캡처용 URL은 그대로: ?screen=day|night|intro|stroke &day=0|7 &attach=1|2|3 &body=A|B &rm=1 &vclock=1 &clean=1
// 네이티브 개발 빌드에서는 개발 메뉴의 '스파이크' 버튼이 같은 화면을 연다. 돌아가기 버튼은 개발 전용이라 영어 고정(i18n 밖).
export default function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}

function Root() {
  useDriveClock();
  useSyncReduceMotion();
  useLocale(); // 언어가 바뀌면 화면 전체를 다시 그린다(문구는 t()가 현재 언어로 읽는다)
  const fontsReady = useAppFonts();
  const insets = useSafeAreaInsets();
  const [spike, setSpike] = useState<string | null>(null);
  const [qaLink, setQaLink] = useState<V42QaDeepLinkParams | null>(null);
  const [v5QaLink, setV5QaLink] = useState<V5QaDeepLinkParams | null>(null);
  const [appStatusBar, setAppStatusBar] = useState<'light' | 'dark'>('dark');

  // H-07: Headless QA deep-link listener (mongmangi://qa?...) — zero visible dev chrome
  useEffect(() => {
    let active = true;
    const handleUrl = (url: string | null | undefined) => {
      if (!active) return;
      const parsedV5 = parseV5QaDeepLink(url);
      if (parsedV5) {
        setV5QaLink(parsedV5);
        setQaLink(null);
        return;
      }
      const parsed = parseV42QaDeepLink(url);
      if (parsed) {
        setV5QaLink(null);
        setQaLink(parsed);
      }
    };
    if (typeof Linking?.getInitialURL === 'function') {
      void Linking.getInitialURL().then(handleUrl).catch(() => undefined);
    }
    const sub =
      typeof Linking?.addEventListener === 'function'
        ? Linking.addEventListener('url', (ev) => handleUrl(ev?.url))
        : null;
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  const screen = spike ? readParamsFrom(spike).screen : Platform.OS === 'web' ? PARAMS.screen : 'app';
  const p = spike ? readParamsFrom(spike) : PARAMS;
  if (!fontsReady) return <GestureHandlerRootView style={[styles.root, { backgroundColor: '#EFE8DA' }]} />;
  if (v5QaLink) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <V5QaCaptureRoute params={v5QaLink} />
        <StatusBar style="dark" />
      </GestureHandlerRootView>
    );
  }
  if (qaLink) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <QaCaptureRoute params={qaLink} />
        <StatusBar style={resolveQaCaptureStatusBarStyle(qaLink)} />
      </GestureHandlerRootView>
    );
  }
  return (
    <GestureHandlerRootView style={styles.root}>
      {screen === 'app' && <NetBridge />}
      {screen === 'app' && <GameApp onSpike={setSpike} onStatusBarStyle={setAppStatusBar} />}
      {screen === 'app' && <LinkReceiver />}
      {screen === 'intro' && <IntroScreen />}
      {screen === 'card' && <DreamCardPreview />}
      {screen === 'm1' && <M1Board />}
      {screen === 'ire' && <IreFramesBoard />}
      {screen === 'sheet' && <SheetBoard />}
      {screen === 'stageA' && <StageARoute />}
      {screen === 'phase1' && <Phase1Route />}
      {screen === 'phase2' && <Phase2Route />}
      {screen === 'v5' && <HanokEstateScreen storage={kv} />}
      {screen === 'supporter' && __DEV__ && <SupporterSheet visible onClose={() => undefined} source="user_settings" />}
      {screen === 'cloud' && __DEV__ && <DevCloudBoard />}
      {screen === 'net' && __DEV__ && <DevNetBoard />}
      {screen === 'stroke' && <StrokeScreen initial={p.day} />}
      {(screen === 'day' || screen === 'night') && <HomeScreen day={p.day} startNight={screen === 'night'} />}
      {spike !== null && (
        <Pressable style={[styles.back, { bottom: insets.bottom + 8 }]} onPress={() => setSpike(null)} accessibilityRole="button" accessibilityLabel={'Back to app' /* i18n-ignore: 개발 빌드 스파이크 화면 전용 */}>
          <Text style={styles.backText}>{'← App' /* i18n-ignore: 개발 빌드 스파이크 화면 전용 */}</Text>
        </Pressable>
      )}
      <StatusBar style={screen === 'night' ? 'light' : screen === 'app' ? appStatusBar : 'dark'} />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  back: { position: 'absolute', left: 8, bottom: 8, minHeight: 36, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.5)' },
  backText: { color: '#fff', fontSize: 12 },
});

function V5QaCaptureRoute({ params }: { readonly params: V5QaDeepLinkParams }) {
  const entitlements = getEntitlementState({
    hanokKey: params.hanokKey,
    seasonPassActive: params.seasonPassActive,
  });
  const baseState = migrateV42ToV5(null);
  const seededState = params.tripActive
    ? {
        ...baseState,
        trip: {
          active: true,
          destination: 'gyeongju',
          companion: 'poksom' as const,
          startedAtMs: Date.UTC(2027, 0, 2, 10, 0, 0),
        },
      }
    : baseState;

  return (
    <HanokEstateScreen
      key={JSON.stringify(params)}
      initialZone={params.zone}
      initialFloorplanOpen={params.openFloorplanModal}
      initialPreviewLockedZone={params.previewLockedZone}
      initialWeather={params.weather}
      initialState={seededState}
      initialPanel={params.panel}
      lowTierGpu={params.lowTierGpu}
      entitlements={entitlements}
    />
  );
}

function QaCaptureRoute({ params }: { readonly params: V42QaDeepLinkParams }) {
  const hourUtc = params.tod === 'sunset' ? 9 : params.tod === 'night' ? 13 : 1; // 18:00 / 22:00 / 10:00 KST
  const fixedNowMs = Date.UTC(2027, 0, 8, hourUtc, 0, 0);
  const baseDest: OutingDestinationId = V42_OUTING_DESTINATIONS[params.postcard].baseDestinationId;

  const [{ store, onboardingKv, nightKv, v42Kv }] = useState(() => {
    const mkMem = (): KeyValueStore => {
      const m = new Map<string, string>();
      return {
        getString: (k) => m.get(k),
        set: (k, v) => {
          m.set(k, v);
        },
        remove: (k) => {
          m.delete(k);
        },
      };
    };
    const kv = mkMem();
    const obKv = mkMem();
    const nKv = mkMem();
    const jKv = mkMem();
    const s = createPhase1RaisingStore({ storage: kv, now: () => fixedNowMs });
    if (params.onboarding) {
      const stepIds = ['stretch_greet', 'first_pet', 'first_tea_to_maru'] as const;
      saveFirstMeetingStateSync(obKv, {
        ...createInitialFirstMeetingState(),
        stepIndex: params.onboardingStep,
        stepId: stepIds[params.onboardingStep],
        phase: 'active',
        completed: false,
        petCompleted: params.onboardingStep >= 2,
      });
    } else {
      saveFirstMeetingStateSync(obKv, {
        ...createInitialFirstMeetingState(),
        completed: true,
        phase: 'completed',
      });
      const dayMs = 86_400_000;
      const totalDays = params.stage === 3 ? 7 : params.stage === 2 ? 3 : 1;
      const originMs = fixedNowMs - (totalDays - 1) * dayMs - params.absenceDays * dayMs;
      for (let d = 0; d < totalDays; d += 1) {
        const ts = originMs + d * dayMs;
        s.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: ts });
        s.dispatch({ type: 'gentleCare', careId: 'pat_head', nowMs: ts + 60_000 });
      }
      s.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: originMs });
      if (params.stage >= 2) {
        s.dispatch({ type: 'greetVisitor', friendId: 'jolgu', nowMs: originMs + dayMs });
      }
      // P1-2: Dismiss historical seal unlock toast & completed 1-time tooltips on non-fresh captures
      const isFreshMorningTooltipCapture =
        params.view === 'maru' &&
        params.weather === 'clear' &&
        params.tod === 'morning' &&
        params.pose === null &&
        params.visitor === null &&
        params.stage === 1 &&
        params.absenceDays === 0;
      if (!isFreshMorningTooltipCapture) {
        s.dispatch({ type: 'dismissSealNotice' });
      } else {
        s.dispatch({ type: 'enterMaru', nowMs: fixedNowMs, weather: 'clear' });
      }
      saveV42JourneyStateSync(jKv, {
        ...createInitialV42JourneyState('ko'),
        lanternLit: true,
        maruTooltipsDismissed: {
          weather: !isFreshMorningTooltipCapture,
          care: !isFreshMorningTooltipCapture,
          bojagi: !isFreshMorningTooltipCapture,
          night: !isFreshMorningTooltipCapture,
        },
        celebratedStage2: params.stageModal !== 2 && params.stage >= 2,
        celebratedStage3: params.stageModal !== 3 && params.stage >= 3,
        jolguVisited: params.stage >= 2,
        selectedCompanion: params.companion,
        activeV42DestinationId: params.postcard,
        collectedV42Destinations:
          params.view === 'seosil' || params.view === 'weekly_recap' || params.view === 'postcard'
            ? ['gyeongju', params.postcard]
            : [],
      });

      if (params.view === 'empty_attic' || params.empty) {
        s.dispatch({
          type: 'departOuting',
          snackId: 'yuja_tea',
          propId: 'hanji_lantern',
          destinationOverride: baseDest,
          nowMs: fixedNowMs - 1_800_000,
        });
      } else if (params.view === 'postcard' || params.view === 'weekly_recap' || params.view === 'seosil') {
        const outStart = fixedNowMs - OUTING_DURATION_MS - 600_000;
        s.dispatch({
          type: 'departOuting',
          snackId: 'gotgam',
          propId: 'hanji_lantern',
          destinationOverride: baseDest,
          nowMs: outStart,
        });
        s.dispatch({ type: 'claimOuting', nowMs: outStart + OUTING_DURATION_MS });
        s.dispatch({ type: 'dismissSealNotice' });
      }

      // P2-5: Seed a real night whisper entry on weekly_recap / night views so recap shows >= 1 night line excerpt
      if (params.view === 'weekly_recap' || params.recap || params.view === 'night_slumber') {
        saveNightRitualEntrySync(nKv, {
          dateKey: toLocalDateKey(fixedNowMs - dayMs, 540),
          stoneId: 'celadon',
          grindStrokes: 2,
          whisperText: tIn('ko', 'v42.maru.todLine.sunset'),
          ambientId: 'quiet',
          linkedFriendId: 'poksom',
          linkedDestinationId: baseDest,
          createdAtMs: fixedNowMs - dayMs,
        });
      }
    }
    return { store: s, onboardingKv: obKv, nightKv: nKv, v42Kv: jKv };
  });

  return (
    <Phase1RaisingShell
      key={JSON.stringify(params)}
      store={store}
      onboardingStorage={onboardingKv}
      nightStorage={nightKv}
      v42JourneyStorage={v42Kv}
      notificationPermission={params.notifDenied ? 'denied' : 'granted'}
      enableOnboarding={params.onboarding}
      initialView={params.view}
      initialSeosilTab={params.seosilTab}
      initialLockedSealHint={params.lockedHint}
      initialStageCelebrationModal={params.stageModal}
      initialDestination={baseDest}
      initialV42Destination={params.postcard}
      initialCompanion={params.companion}
      initialReactionPose={params.pose}
      initialSeatedVisitor={params.visitor}
      initialAtticStageOverride={params.stage}
      initialKeyboardLiftPx={params.kbd}
      initialShowK3={params.k3}
      initialNowMs={fixedNowMs}
      weatherMood={params.weather}
      nightThemeMode="dark"
      tzOffsetMin={540}
      locale="ko"
    />
  );
}

function Phase1Route() {
  const q = new URLSearchParams(Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.search : '');
  const rawView = q.get('view');
  const initialView: Phase1ViewMode =
    rawView === 'sheet' || rawView === 'outing' || rawView === 'postcard' || rawView === 'growth'
      ? rawView
      : 'maru';
  const rawDest = q.get('dest');
  const initialDestination: OutingDestinationId =
    rawDest === 'andong' || rawDest === 'jeju' ? rawDest : 'gyeongju';
  const stageSeed = q.get('stage');
  const fixedNowMs = Date.UTC(2026, 11, 29, 5, 30, 0); // 2026-12-29 14:30 KST

  const [seededStore] = useState(() => {
    if (stageSeed !== 'd7' && stageSeed !== 'd21') return undefined;
    const mem = new Map<string, string>();
    const kv: KeyValueStore = {
      getString: (k) => mem.get(k),
      set: (k, v) => {
        mem.set(k, v);
      },
      remove: (k) => {
        mem.delete(k);
      },
    };
    const store = createPhase1RaisingStore({ storage: kv, now: () => fixedNowMs });
    const dayMs = 86_400_000;
    const totalDays = stageSeed === 'd21' ? 21 : 7;
    const originMs = fixedNowMs - (totalDays - 1) * dayMs;
    for (let d = 0; d < totalDays; d++) {
      const ts = originMs + d * dayMs;
      store.dispatch({ type: 'serveRefreshment', refreshmentId: 'gotgam', nowMs: ts });
      store.dispatch({ type: 'gentleCare', careId: 'brush_fur', nowMs: ts + 60_000 });
    }
    store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: originMs });
    store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: originMs + dayMs });
    store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: originMs + 2 * dayMs });
    store.dispatch({ type: 'greetVisitor', friendId: 'jolgu', nowMs: originMs });
    store.dispatch({ type: 'greetVisitor', friendId: 'jolgu', nowMs: originMs + dayMs });
    store.dispatch({ type: 'greetVisitor', friendId: 'ppogwin', nowMs: originMs });
    store.dispatch({ type: 'greetVisitor', friendId: 'dotolryeong', nowMs: originMs });
    if (initialView === 'postcard' || initialView === 'growth') {
      const outingStart = fixedNowMs - OUTING_DURATION_MS - 600_000;
      store.dispatch({
        type: 'departOuting',
        snackId: 'gotgam',
        propId: 'hanji_lantern',
        destinationOverride: initialDestination,
        nowMs: outingStart,
      });
      store.dispatch({ type: 'claimOuting', nowMs: outingStart + OUTING_DURATION_MS });
    }
    return store;
  });

  return (
    <Phase1RaisingShell
      store={seededStore}
      initialView={initialView}
      initialDestination={initialDestination}
      initialNowMs={fixedNowMs}
      tzOffsetMin={540}
      quiet={q.get('quiet') === '1'}
    />
  );
}

function Phase2Route() {
  const q = new URLSearchParams(Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.search : '');
  const rawView = q.get('view');
  const initialView: Phase1ViewMode = rawView === 'slumber' ? 'night_slumber' : 'night_ritual';
  const initialShowK3 = rawView === 'k3' || q.get('k3') === '1';
  const rawStone = q.get('stone');
  const initialNightStone: InkStoneId = isInkStoneId(rawStone) ? rawStone : 'celadon';
  const fixedNowMs = Date.UTC(2026, 11, 29, 13, 15, 0); // 2026-12-29 22:15 KST

  const [{ seededStore, nightKv }] = useState(() => {
    const mem = new Map<string, string>();
    const kv: KeyValueStore = {
      getString: (k) => mem.get(k),
      set: (k, v) => {
        mem.set(k, v);
      },
      remove: (k) => {
        mem.delete(k);
      },
    };
    const nightMem = new Map<string, string>();
    const nightStorage: KeyValueStore = {
      getString: (k) => nightMem.get(k),
      set: (k, v) => {
        nightMem.set(k, v);
      },
      remove: (k) => {
        nightMem.delete(k);
      },
    };
    const store = createPhase1RaisingStore({ storage: kv, now: () => fixedNowMs });
    const dayMs = 86_400_000;
    const originMs = fixedNowMs - 6 * dayMs;
    for (let d = 0; d < 7; d++) {
      const ts = originMs + d * dayMs;
      store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: ts });
      store.dispatch({ type: 'gentleCare', careId: 'brush_fur', nowMs: ts + 60_000 });
    }
    store.dispatch({ type: 'greetVisitor', friendId: 'poksom', nowMs: fixedNowMs - 3_600_000 });
    const outingStart = fixedNowMs - OUTING_DURATION_MS - 3_600_000;
    store.dispatch({
      type: 'departOuting',
      snackId: 'gotgam',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs: outingStart,
    });
    store.dispatch({ type: 'claimOuting', nowMs: outingStart + OUTING_DURATION_MS });
    return { seededStore: store, nightKv: nightStorage };
  });

  return (
    <Phase1RaisingShell
      store={seededStore}
      nightStorage={nightKv}
      initialView={initialView}
      initialNightStone={initialNightStone}
      initialShowK3={initialShowK3}
      initialNowMs={fixedNowMs}
      tzOffsetMin={540}
      quiet={q.get('quiet') === '1'}
    />
  );
}

function StageARoute() {
  const q = new URLSearchParams(Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.search : '');
  const rawTab = q.get('tab');
  const initialTab: StageATab =
    rawTab === 'heal' || rawTab === 'album' || rawTab === 'night' || rawTab === 'study' ? rawTab : 'study';
  const rawSub = q.get('sub');
  const initialHealSub: HealSubTab = rawSub === 'worry' || rawSub === 'breathe' ? rawSub : 'ink';
  const initialAlbumSub: AlbumSubTab = rawSub === 'journey' || rawSub === 'scroll' ? rawSub : 'postcards';
  const rawLetter = q.get('letter');
  const initialLetterOpen = rawLetter === 'd07' || rawLetter === 'd14' ? rawLetter : null;
  const rawCard = q.get('card') as PostcardId | null;
  const rawStyle = q.get('style') as ArtStyleId | null;
  return (
    <StageAShell
      initialTab={initialTab}
      initialHealSub={initialHealSub}
      initialAlbumSub={initialAlbumSub}
      initialShowK3={q.get('k3') === '1'}
      initialLetterOpen={initialLetterOpen}
      initialCardId={rawCard ?? 'card_09'}
      initialArtStyle={rawStyle ?? 'gold_leaf'}
      initialDrawerOpen={q.get('drawer') === '1'}
      initialNowMs={Date.UTC(2026, 11, 29, 5, 30, 0)}
    />
  );
}
