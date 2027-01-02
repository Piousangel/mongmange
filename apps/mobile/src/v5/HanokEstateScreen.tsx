// v5.0 7-Zone Living Hanok Estate Router Screen
// - Strictly 1 mounted zone at a time (RAM/Skia budget + 0% indoor rain leak guarantee).
// - C-01: Live MMKV persistence via loadOrMigrateV5State / saveV5State.
// - H-05: Live Open-Meteo fetchRealWeather + manual 5-weather preview dial (economy isolated via getEffectiveEconomyWeather).
// - H-06: >=44dp touch targets, Dynamic Island & Home Indicator SafeArea, 360dp x 2.0x wrap-safe layout.
// - H-07: Horizontal Gesture.Pan() swipe navigation + accessible edge buttons (L-02 disabled at gate/pond).
// - M-01 / M-05: Preserves trip.active across remounts & wires 30-day advanceStory engine.
import React, { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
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
  formatKeyPreviewDescription,
  formatStoryDayHeading,
  formatWeatherDialA11y,
  formatZoneDefaultWhisper,
} from './lexicon';
import { loadOrMigrateV5State, saveV5State } from './migration';
import { advanceStory } from './storyEngine';
import type { HanokZoneId, StoryBeat, V5SaveState, WeatherKind } from './types';
import {
  fetchRealWeather,
  getDisplayWeather,
  type MinimalFetchImpl,
  type WeatherCoords,
} from './weatherService';
import { AudioMixerSheet } from './components/AudioMixerSheet';
import { DioramaCharacter } from './components/DioramaCharacter';
import { GateDepartureAction } from './components/GateDepartureAction';
import { HoneySirutteokAction } from './components/HoneySirutteokAction';
import { MiniFloorplan } from './components/MiniFloorplan';
import { PersimmonRack } from './components/PersimmonRack';
import { RoutinePlaque } from './components/RoutinePlaque';
import { SarangStudyDesk, completeFocusSession, type FocusPresetMinute } from './components/SarangStudyDesk';
import { SkiaWeatherLayer } from './components/SkiaWeatherLayer';
import { SlidingDoorTransition } from './components/SlidingDoorTransition';
import { SafeGestureDetector, createSafePanGesture } from './components/gestureSafe';
import { useSafeInsetsSafe } from './components/safeAreaSafe';
import { getZoneBackdropLayers, getZoneWeatherWindowRect } from './v5HanokAssets';
import type { V5QaFocusPanel } from './v5QaDeepLink';

const WEATHER_DIAL_ITEMS: ReadonlyArray<{ readonly id: WeatherKind; readonly labelKo: string }> = [
  { id: 'clear', labelKo: HANOK_LEXICON.weatherClear },
  { id: 'rain', labelKo: HANOK_LEXICON.weatherRain },
  { id: 'snow', labelKo: HANOK_LEXICON.weatherSnow },
  { id: 'fog', labelKo: HANOK_LEXICON.weatherFog },
  { id: 'wind', labelKo: HANOK_LEXICON.weatherWind },
];

export interface HanokEstateScreenProps {
  readonly initialZone?: HanokZoneId;
  readonly initialPreviewLockedZone?: HanokZoneId | null;
  readonly initialWeather?: WeatherKind;
  readonly initialState?: V5SaveState;
  readonly initialPanel?: V5QaFocusPanel;
  readonly storage?: KeyValueStore;
  readonly weatherCoords?: WeatherCoords | null;
  readonly fetchWeatherImpl?: MinimalFetchImpl;
  readonly lowTierGpu?: boolean;
  readonly entitlements?: EntitlementState;
  readonly onZoneChange?: (zone: HanokZoneId) => void;
  readonly onBackToClassic?: () => void;
  readonly renderZoneContent?: (zone: HanokZoneSpec) => ReactNode;
}

export function HanokEstateScreen({
  initialZone = 'maru',
  initialPreviewLockedZone = null,
  initialWeather = 'clear',
  initialState,
  initialPanel = 'default',
  storage,
  weatherCoords = null,
  fetchWeatherImpl,
  lowTierGpu = false,
  entitlements = getEntitlementState(),
  onZoneChange,
  onBackToClassic,
  renderZoneContent,
}: HanokEstateScreenProps) {
  const insets = useSafeInsetsSafe();
  const dims = useWindowDimensions();
  const [activeZone, setActiveZone] = useState<HanokZoneId>(initialZone);
  const [previewLockedZone, setPreviewLockedZone] = useState<HanokZoneId | null>(
    initialPreviewLockedZone,
  );
  const [doorActive, setDoorActive] = useState(false);
  const [realWeather, setRealWeather] = useState<WeatherKind>(initialWeather);
  const [manualWeatherPreview, setManualWeatherPreview] = useState<WeatherKind | null>(null);
  const [saveState, setSaveState] = useState<V5SaveState>(
    () => initialState ?? loadOrMigrateV5State(storage),
  );
  const [activeStoryBeat, setActiveStoryBeat] = useState<StoryBeat | null>(() => {
    const initialSeed = initialState ?? loadOrMigrateV5State(storage);
    return advanceStory(initialSeed, Date.now(), entitlements).beat;
  });
  const [whisper, setWhisper] = useState<string | null>(null);

  const displayWeather = getDisplayWeather(realWeather, manualWeatherPreview);

  // H-05: Sync keyless Open-Meteo real weather when city coordinates are provided
  useEffect(() => {
    if (!weatherCoords) return;
    let alive = true;
    void fetchRealWeather(weatherCoords, fetchWeatherImpl, { cachedKind: realWeather }).then((res) => {
      if (alive) setRealWeather(res.kind);
    });
    return () => {
      alive = false;
    };
  }, [fetchWeatherImpl, realWeather, weatherCoords]);

  const updateSaveState = useCallback(
    (updater: (prev: V5SaveState) => V5SaveState) => {
      setSaveState((prev) => {
        const next = updater(prev);
        if (storage) saveV5State(storage, next);
        return next;
      });
    },
    [storage],
  );

  const navigateTo = useCallback(
    (target: HanokZoneId) => {
      const outcome = resolveZoneNavigation(activeZone, target, entitlements);
      setPreviewLockedZone(outcome.previewLockedZone);
      if (outcome.shouldSlideDoor) {
        setDoorActive(true);
        setActiveZone(outcome.activeZone);
        setWhisper(null);
        onZoneChange?.(outcome.activeZone);
      }
    },
    [activeZone, entitlements, onZoneChange],
  );

  const handleStep = useCallback(
    (direction: 'west' | 'east') => {
      const next = getAdjacentZone(activeZone, direction);
      navigateTo(next);
    },
    [activeZone, navigateTo],
  );

  // H-07 + C2: Horizontal swipe left/right between adjacent Hanok rooms (.runOnJS(true) + failOffsetY so ScrollView scrolls smoothly)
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
      setWhisper(formatFocusCompletedWhisper(minutes));
    },
    [realWeather, updateSaveState],
  );

  const handleAdvanceStory = useCallback(() => {
    const res = advanceStory(saveState, Date.now(), entitlements);
    setActiveStoryBeat(res.beat);
    updateSaveState(() => res.nextState);
  }, [entitlements, saveState, updateSaveState]);

  const currentSpec = getHanokZone(activeZone);
  const currentLayers = getZoneBackdropLayers(activeZone);
  const zoneWindowRect = getZoneWeatherWindowRect(activeZone, dims.width, dims.height);
  const lockedSpec = previewLockedZone ? getHanokZone(previewLockedZone) : null;
  const isAtWestEdge = activeZone === HANOK_ZONE_ORDER[0];
  const isAtEastEdge = activeZone === HANOK_ZONE_ORDER[HANOK_ZONE_ORDER.length - 1];

  const renderDefaultZone = (zone: HanokZoneSpec): ReactNode => {
    const showMixer = initialPanel === 'mixer';
    const showRoutine = initialPanel === 'routine';
    const showSirutteok = initialPanel === 'sirutteok';

    return (
      <ScrollView
        contentContainerStyle={styles.zoneScrollContent}
        showsVerticalScrollIndicator={false}
      >
        <DioramaCharacter
          characterId={zone.owner}
          viewportWidth={dims.width}
          whisperText={whisper ?? formatZoneDefaultWhisper(zone.labelKo)}
          showBangseok={zone.id === 'maru'}
          showBrushProp={zone.id === 'maru'}
          onPet={() => setWhisper(HANOK_LEXICON.petWhisper)}
          onBrush={() => setWhisper(HANOK_LEXICON.brushWhisper)}
        />

        {/* H-05: Compact manual weather preview dial (visual/ASMR only; economy obeys realWeather) */}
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
                onPress={() => setManualWeatherPreview(item.id)}
                style={[styles.weatherChip, selected && styles.weatherChipActive]}
              >
                <Text style={[styles.weatherChipText, selected && styles.weatherChipTextActive]}>
                  {item.labelKo}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* M-05: 30-day memory-tag offline story card wired directly into HanokEstateScreen */}
        {activeStoryBeat && (
          <View testID="hanok-story-card" style={styles.storyCard}>
            <Text style={styles.storyTitle}>
              {formatStoryDayHeading(activeStoryBeat.day, activeStoryBeat.titleKo)}
            </Text>
            <Text style={styles.storyBody}>{activeStoryBeat.bodyKo}</Text>
            <Pressable
              testID="hanok-story-advance-btn"
              accessibilityRole="button"
              accessibilityLabel={HANOK_LEXICON.storyAdvanceA11y}
              hitSlop={4}
              onPress={handleAdvanceStory}
              style={styles.storyBtn}
            >
              <Text style={styles.storyBtnText}>{HANOK_LEXICON.storyAdvanceLabel}</Text>
            </Pressable>
          </View>
        )}

        {zone.id === 'maru' && (
          <View style={styles.zoneStack}>
            {(showSirutteok || !showRoutine) && (
              <HoneySirutteokAction onComplete={() => setWhisper(HANOK_LEXICON.sirutteokDoneWhisper)} />
            )}
            <RoutinePlaque
              routines={saveState.routines}
              onChangeRoutines={(nextRoutines) =>
                updateSaveState((prev) => ({ ...prev, routines: nextRoutines }))
              }
            />
          </View>
        )}

        {zone.id === 'yard' && (
          <PersimmonRack
            persimmon={saveState.persimmon}
            realWeather={realWeather}
            manualWeatherPreview={manualWeatherPreview}
            onChangePersimmon={(nextPersimmon) =>
              updateSaveState((prev) => ({ ...prev, persimmon: nextPersimmon }))
            }
          />
        )}

        {zone.id === 'gate' && (
          <GateDepartureAction
            companion={saveState.companion}
            destination="gyeongju"
            initialTrip={saveState.trip}
            onTripStarted={(trip) => {
              updateSaveState((prev) => ({ ...prev, trip }));
              setWhisper(HANOK_LEXICON.gateDepartedWhisper);
            }}
          />
        )}

        {zone.id === 'kitchen' && (
          <HoneySirutteokAction onComplete={() => setWhisper(HANOK_LEXICON.kitchenSnackWhisper)} />
        )}

        {zone.id === 'sarang' && (
          <View style={styles.zoneStack}>
            {!showMixer && (
              <SarangStudyDesk
                trip={saveState.trip}
                ambientStem={displayWeather}
                onCompleteSession={handleCompleteFocus}
              />
            )}
            <AudioMixerSheet entitlements={entitlements} initialWeatherStems={[displayWeather]} />
          </View>
        )}

        {zone.id === 'jars' && (
          <View testID="hanok-zone-jars-card" style={styles.defaultRoomCard}>
            <Text style={styles.roomHint}>
              {HANOK_LEXICON.jarsDefaultHint}
            </Text>
          </View>
        )}

        {zone.id === 'pond' && (
          <View testID="hanok-zone-pond-card" style={styles.defaultRoomCard}>
            <Text style={styles.roomHint}>
              {HANOK_LEXICON.pondDefaultHint}
            </Text>
          </View>
        )}
      </ScrollView>
    );
  };

  return (
    <SafeGestureDetector gesture={roomSwipeGesture}>
      <View testID="hanok-estate-screen" style={[styles.root, { backgroundColor: currentSpec.accentBg }]}>
        {/* 3-Layer Hanok Sandwich for cutout zones (maru/kitchen/sarang/gate): L0 exterior -> SkiaWeatherLayer -> L1 opaque architecture cutout */}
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

        <View style={styles.floorplanLayer}>
          <MiniFloorplan
            activeZone={activeZone}
            entitlements={entitlements}
            onSelectZone={navigateTo}
          />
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
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={styles.zoneHeader}>
            <View style={styles.headerTopRow}>
              {onBackToClassic ? (
                <Pressable
                  testID="hanok-back-to-classic"
                  accessibilityRole="button"
                  accessibilityLabel={HANOK_LEXICON.v5BackToClassicA11y}
                  hitSlop={6}
                  onPress={onBackToClassic}
                  style={styles.backBtn}
                >
                  <Text style={styles.backBtnText}>{HANOK_LEXICON.v5BackToClassicLabel}</Text>
                </Pressable>
              ) : null}
              <Text testID="hanok-active-zone-title" style={styles.zoneTitle}>
                {currentSpec.labelKo}
              </Text>
            </View>
            <Text style={styles.zoneTheme}>{currentSpec.themeKo}</Text>
          </View>

          <View style={styles.zoneBody}>
            {renderZoneContent ? renderZoneContent(currentSpec) : renderDefaultZone(currentSpec)}
          </View>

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
              <Text style={styles.stepButtonText}>{HANOK_LEXICON.stepWestLabel}</Text>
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
              <Text style={styles.stepButtonText}>{HANOK_LEXICON.stepEastLabel}</Text>
            </Pressable>
          </View>
        </View>

        {lockedSpec && (
          <View
            testID="hanok-key-preview-card"
            style={[styles.previewCard, { bottom: Math.max(insets.bottom, 16) + 60 }]}
          >
            <Text style={styles.previewTitle}>{HANOK_LEXICON.hanokKeyTitle}</Text>
            <Text style={styles.previewDesc}>
              {formatKeyPreviewDescription(lockedSpec.labelKo)}
            </Text>
            <Pressable
              testID="hanok-key-preview-close"
              accessibilityRole="button"
              accessibilityLabel={HANOK_LEXICON.keyPreviewCloseA11y}
              hitSlop={6}
              onPress={() => setPreviewLockedZone(null)}
              style={styles.previewClose}
            >
              <Text style={styles.previewCloseText}>{HANOK_LEXICON.keyPreviewCloseLabel}</Text>
            </Pressable>
          </View>
        )}

        <SlidingDoorTransition
          active={doorActive}
          durationMs={currentSpec.doorTransitionMs}
          viewportWidth={dims.width}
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
  floorplanLayer: {
    zIndex: 12,
  },
  stage: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 10,
    zIndex: 10,
  },
  zoneHeader: {
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(251, 246, 236, 0.84)',
    gap: 2,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  backBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(251, 246, 236, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A3623',
  },
  zoneTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  zoneTheme: {
    fontSize: 12,
    color: '#6E563E',
  },
  zoneBody: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  zoneScrollContent: {
    alignItems: 'center',
    gap: 12,
    paddingBottom: 12,
  },
  zoneStack: {
    width: '100%',
    gap: 10,
  },
  weatherDialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  weatherChip: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    backgroundColor: 'rgba(251, 246, 236, 0.9)',
    justifyContent: 'center',
  },
  weatherChipActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  weatherChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A3623',
  },
  weatherChipTextActive: {
    color: '#FBF6EC',
  },
  storyCard: {
    width: '100%',
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(251, 246, 236, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.28)',
    gap: 6,
  },
  storyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  storyBody: {
    fontSize: 12,
    lineHeight: 18,
    color: '#5C4430',
  },
  storyBtn: {
    alignSelf: 'flex-end',
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
    justifyContent: 'center',
  },
  storyBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  defaultRoomCard: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(251, 246, 236, 0.85)',
  },
  roomHint: {
    fontSize: 13,
    color: '#4A3623',
    textAlign: 'center',
  },
  edgeNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  stepButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(251, 246, 236, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    justifyContent: 'center',
  },
  stepButtonDisabled: {
    opacity: 0.4,
  },
  stepButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4A3623',
  },
  previewCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    maxHeight: '55%',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: '#8B6847',
    gap: 8,
    zIndex: 25,
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  previewDesc: {
    fontSize: 13,
    color: '#5C4430',
  },
  previewClose: {
    alignSelf: 'flex-end',
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
    justifyContent: 'center',
  },
  previewCloseText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B2B1B',
  },
});
