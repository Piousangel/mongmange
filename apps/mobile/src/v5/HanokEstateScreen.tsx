// v5.0 7-Zone Living Hanok Estate Router Screen
// - Strictly 1 mounted zone at a time (RAM/Skia budget + 0% indoor rain leak guarantee).
// - West <-> East navigation + MiniFloorplan jump + 320–420ms SlidingDoorTransition.
// - Full iOS Dynamic Island & Home Indicator SafeArea handling.
// - Wires SkiaWeatherLayer (exterior-only masking), 26% DioramaCharacter, signature animations, Sarang desk/mixer, and RoutinePlaque.
import React, { useCallback, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { getEntitlementState, type EntitlementState } from './entitlements';
import {
  getAdjacentZone,
  getHanokZone,
  resolveZoneNavigation,
  type HanokZoneSpec,
} from './hanokZones';
import {
  HANOK_LEXICON,
  formatFocusCompletedWhisper,
  formatKeyPreviewDescription,
  formatZoneDefaultWhisper,
} from './lexicon';
import { migrateV42ToV5 } from './migration';
import type { HanokZoneId, V5SaveState, WeatherKind } from './types';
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
import { useSafeInsetsSafe } from './components/safeAreaSafe';
import type { V5QaFocusPanel } from './v5QaDeepLink';

export interface HanokEstateScreenProps {
  readonly initialZone?: HanokZoneId;
  readonly initialPreviewLockedZone?: HanokZoneId | null;
  readonly initialWeather?: WeatherKind;
  readonly initialState?: V5SaveState;
  readonly initialPanel?: V5QaFocusPanel;
  readonly lowTierGpu?: boolean;
  readonly entitlements?: EntitlementState;
  readonly onZoneChange?: (zone: HanokZoneId) => void;
  readonly renderZoneContent?: (zone: HanokZoneSpec) => ReactNode;
}

export function HanokEstateScreen({
  initialZone = 'maru',
  initialPreviewLockedZone = null,
  initialWeather = 'clear',
  initialState,
  initialPanel = 'default',
  lowTierGpu = false,
  entitlements = getEntitlementState(),
  onZoneChange,
  renderZoneContent,
}: HanokEstateScreenProps) {
  const insets = useSafeInsetsSafe();
  const dims = useWindowDimensions();
  const [activeZone, setActiveZone] = useState<HanokZoneId>(initialZone);
  const [previewLockedZone, setPreviewLockedZone] = useState<HanokZoneId | null>(
    initialPreviewLockedZone,
  );
  const [doorActive, setDoorActive] = useState(false);
  const [saveState, setSaveState] = useState<V5SaveState>(() => initialState ?? migrateV42ToV5(null));
  const [whisper, setWhisper] = useState<string | null>(null);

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

  const handleCompleteFocus = useCallback(
    (minutes: FocusPresetMinute) => {
      setSaveState((prev) => completeFocusSession(prev, minutes, initialWeather));
      setWhisper(formatFocusCompletedWhisper(minutes));
    },
    [initialWeather],
  );

  const currentSpec = getHanokZone(activeZone);
  const lockedSpec = previewLockedZone ? getHanokZone(previewLockedZone) : null;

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
          onPet={() => setWhisper(HANOK_LEXICON.petWhisper)}
          onBrush={() => setWhisper(HANOK_LEXICON.brushWhisper)}
        />

        {zone.id === 'maru' && (
          <View style={styles.zoneStack}>
            {(showSirutteok || !showRoutine) && (
              <HoneySirutteokAction onComplete={() => setWhisper(HANOK_LEXICON.sirutteokDoneWhisper)} />
            )}
            <RoutinePlaque
              routines={saveState.routines}
              onChangeRoutines={(nextRoutines) =>
                setSaveState((prev) => ({ ...prev, routines: nextRoutines }))
              }
            />
          </View>
        )}

        {zone.id === 'yard' && (
          <PersimmonRack
            persimmon={saveState.persimmon}
            realWeather={initialWeather}
            manualWeatherPreview={null}
            onChangePersimmon={(nextPersimmon) =>
              setSaveState((prev) => ({ ...prev, persimmon: nextPersimmon }))
            }
          />
        )}

        {zone.id === 'gate' && (
          <GateDepartureAction
            companion={saveState.companion}
            destination="gyeongju"
            onTripStarted={(trip) => {
              setSaveState((prev) => ({ ...prev, trip }));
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
              <SarangStudyDesk trip={saveState.trip} onCompleteSession={handleCompleteFocus} />
            )}
            <AudioMixerSheet entitlements={entitlements} initialWeatherStems={[initialWeather]} />
          </View>
        )}

        {zone.id === 'jars' && (
          <View testID="hanok-zone-jars-card" style={styles.defaultRoomCard}>
            <Text style={styles.roomHint} numberOfLines={1}>
              {HANOK_LEXICON.jarsDefaultHint}
            </Text>
          </View>
        )}

        {zone.id === 'pond' && (
          <View testID="hanok-zone-pond-card" style={styles.defaultRoomCard}>
            <Text style={styles.roomHint} numberOfLines={1}>
              {HANOK_LEXICON.pondDefaultHint}
            </Text>
          </View>
        )}
      </ScrollView>
    );
  };

  return (
    <View testID="hanok-estate-screen" style={[styles.root, { backgroundColor: currentSpec.accentBg }]}>
      <SkiaWeatherLayer
        weather={initialWeather}
        isIndoor={currentSpec.isIndoor}
        lowTierGpu={lowTierGpu}
        viewportWidth={dims.width}
        viewportHeight={dims.height}
      />

      <MiniFloorplan
        activeZone={activeZone}
        entitlements={entitlements}
        onSelectZone={navigateTo}
      />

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
          <Text testID="hanok-active-zone-title" style={styles.zoneTitle}>
            {currentSpec.labelKo}
          </Text>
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
            onPress={() => handleStep('west')}
            style={styles.stepButton}
          >
            <Text style={styles.stepButtonText}>{HANOK_LEXICON.stepWestLabel}</Text>
          </Pressable>
          <Pressable
            testID="hanok-step-east"
            accessibilityRole="button"
            accessibilityLabel={HANOK_LEXICON.stepEastA11y}
            onPress={() => handleStep('east')}
            style={styles.stepButton}
          >
            <Text style={styles.stepButtonText}>{HANOK_LEXICON.stepEastLabel}</Text>
          </Pressable>
        </View>
      </View>

      {lockedSpec && (
        <View
          testID="hanok-key-preview-card"
          style={[styles.previewCard, { bottom: Math.max(insets.bottom, 16) + 56 }]}
        >
          <Text style={styles.previewTitle}>{HANOK_LEXICON.hanokKeyTitle}</Text>
          <Text style={styles.previewDesc} numberOfLines={2}>
            {formatKeyPreviewDescription(lockedSpec.labelKo)}
          </Text>
          <Pressable
            testID="hanok-key-preview-close"
            accessibilityRole="button"
            accessibilityLabel={HANOK_LEXICON.keyPreviewCloseA11y}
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
        zoneLabelKo={currentSpec.labelKo}
        onTransitionComplete={() => setDoorActive(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stage: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 10,
    zIndex: 10,
  },
  zoneHeader: {
    alignItems: 'center',
    gap: 2,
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
    paddingBottom: 8,
  },
  zoneStack: {
    width: '100%',
    gap: 10,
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
  },
  edgeNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  stepButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(251, 246, 236, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    justifyContent: 'center',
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
  },
  previewCloseText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B2B1B',
  },
});
