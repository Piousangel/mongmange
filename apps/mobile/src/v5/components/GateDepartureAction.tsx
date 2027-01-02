// v5.0 Wooden Double-Door Gate Departure Action (~3.4s total, M-01 clean side-effect & trip persistence)
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { V5_GATE_CAPTIONS_KO } from '../../i18n/v5Copy';
import { V5_GATE_MAILBOX_COPY, formatGateMailboxBadge } from '../../i18n/v5Phase5Copy';
import { playFoley } from '../../audio/v5FoleyRegistry';
import {
  ReanimatedView,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { HANOK_LEXICON } from '../lexicon';
import { triggerTactileHaptic } from '../motion/reanimatedExtras';
import type { V5CompanionId, V5TripState } from '../types';
import { getPropSource } from '../v5HanokAssets';

export type GateDepartureBeat = 0 | 1 | 2 | 3;

export const GATE_DEPARTURE_BEAT_MS: Readonly<Record<GateDepartureBeat, number>> = {
  0: 750,
  1: 800,
  2: 1000,
  3: 850,
};

export const GATE_DEPARTURE_TOTAL_MS =
  GATE_DEPARTURE_BEAT_MS[0] +
  GATE_DEPARTURE_BEAT_MS[1] +
  GATE_DEPARTURE_BEAT_MS[2] +
  GATE_DEPARTURE_BEAT_MS[3]; // 3400ms

export interface GateDepartureState {
  readonly beat: GateDepartureBeat;
  readonly doubleDoorOpen: boolean;
  readonly trip: V5TripState;
}

export function createInitialGateDepartureState(
  companion: V5CompanionId,
  destination: string,
  initialTrip?: V5TripState,
): GateDepartureState {
  if (initialTrip?.active) {
    return {
      beat: 3,
      doubleDoorOpen: true,
      trip: initialTrip,
    };
  }
  return {
    beat: 0,
    doubleDoorOpen: false,
    trip: {
      active: false,
      destination,
      companion,
      startedAtMs: null,
    },
  };
}

export function advanceGateDepartureBeat(
  state: GateDepartureState,
  nowMs: number,
): GateDepartureState {
  if (state.beat === 0) {
    return { ...state, beat: 1, doubleDoorOpen: false };
  }
  if (state.beat === 1) {
    return { ...state, beat: 2, doubleDoorOpen: true };
  }
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  return {
    beat: 3,
    doubleDoorOpen: true,
    trip: {
      ...state.trip,
      active: true,
      startedAtMs: state.trip.startedAtMs ?? safeNow,
    },
  };
}

const GATE_CAPTION_KO: Readonly<Record<GateDepartureBeat, string>> = V5_GATE_CAPTIONS_KO;

export interface GateDepartureActionProps {
  readonly companion: V5CompanionId;
  readonly destination: string;
  readonly initialTrip?: V5TripState;
  readonly arrivedPostcardCount?: number;
  readonly onOpenMailbox?: () => void;
  readonly onTripStarted?: (trip: V5TripState) => void;
}

export function GateDepartureAction({
  companion,
  destination,
  initialTrip,
  arrivedPostcardCount = 4,
  onOpenMailbox,
  onTripStarted,
}: GateDepartureActionProps) {
  const [state, setState] = useState<GateDepartureState>(() =>
    createInitialGateDepartureState(companion, destination, initialTrip),
  );
  const doorOpen = useSafeSharedValue(state.doubleDoorOpen ? 1 : 0);
  const notifiedTripRef = useRef<boolean>(Boolean(initialTrip?.active));

  useEffect(() => {
    if (initialTrip?.active && !state.trip.active) {
      setState({ beat: 3, doubleDoorOpen: true, trip: initialTrip });
    }
  }, [initialTrip, state.trip.active]);

  useEffect(() => {
    doorOpen.value = safeWithTiming(state.doubleDoorOpen ? 1 : 0, { duration: 420 });
  }, [doorOpen, state.doubleDoorOpen]);

  // M-01: Fire parent callback in useEffect instead of inside React setState updater
  useEffect(() => {
    if (state.trip.active && !notifiedTripRef.current) {
      notifiedTripRef.current = true;
      onTripStarted?.(state.trip);
    }
  }, [onTripStarted, state.trip]);

  const handleAdvance = useCallback(() => {
    const next = advanceGateDepartureBeat(state, Date.now());
    void triggerTactileHaptic(next.beat >= 2 ? 'medium' : 'light');
    if (next.beat === 1) void playFoley('persimmon_cloth', { loop: false });
    if (next.beat === 2) void playFoley('wood_door_slide', { loop: false });
    setState(next);
  }, [state]);

  const leftDoorStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ translateX: doorOpen.value * -28 }],
    };
  });

  const rightDoorStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ translateX: doorOpen.value * 28 }],
    };
  });

  return (
    <View testID="gate-departure-action" style={styles.card}>
      <View style={styles.headerRow}>
        <Text
          style={styles.title}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {HANOK_LEXICON.gateDepartureTitle}
        </Text>
        {onOpenMailbox ? (
          <Pressable
            testID="gate-mailbox-badge-btn"
            accessibilityRole="button"
            accessibilityLabel={V5_GATE_MAILBOX_COPY.chipA11y}
            hitSlop={4}
            onPress={onOpenMailbox}
            style={styles.mailboxBadge}
          >
            <Text style={styles.mailboxBadgeText} maxFontSizeMultiplier={1.2}>
              {formatGateMailboxBadge(arrivedPostcardCount)}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.propStageRow}>
        <View style={styles.gateFrame}>
          <ReanimatedView testID="gate-door-left" style={[styles.doorLeaf, leftDoorStyle]}>
            <Image
              source={getPropSource('gate_leaf_left')}
              resizeMode="contain"
              style={styles.doorImage}
            />
          </ReanimatedView>
          <ReanimatedView testID="gate-door-right" style={[styles.doorLeaf, rightDoorStyle]}>
            <Image
              source={getPropSource('gate_leaf_right')}
              resizeMode="contain"
              style={styles.doorImage}
            />
          </ReanimatedView>
        </View>
        <Image
          testID="gate-prop-bojagi-bundle"
          source={getPropSource('bojagi_bundle')}
          resizeMode="contain"
          style={styles.bojagiImage}
        />
      </View>
      <Text
        style={styles.caption}
        textBreakStrategy="balanced"
        lineBreakStrategyIOS="hangul-word"
      >
        {GATE_CAPTION_KO[state.beat]}
      </Text>
      <Pressable
        testID="gate-departure-btn"
        accessibilityRole="button"
        accessibilityLabel={HANOK_LEXICON.gateDepartureOpenA11y}
        accessibilityState={{ disabled: state.trip.active }}
        disabled={state.trip.active}
        hitSlop={6}
        onPress={handleAdvance}
        style={[styles.button, state.trip.active && styles.buttonDisabled]}
      >
        <Text
          style={[styles.buttonText, state.trip.active && styles.buttonTextDisabled]}
          maxFontSizeMultiplier={1.4}
        >
          {state.trip.active ? HANOK_LEXICON.gateDepartureActiveLabel : HANOK_LEXICON.gateDepartureIdleLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    gap: 6,
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2B1B',
    flexShrink: 1,
  },
  mailboxBadge: {
    minHeight: 30,
    paddingHorizontal: 9,
    borderRadius: 9,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#9A744F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mailboxBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4A3623',
  },
  propStageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  gateFrame: {
    width: 124,
    height: 66,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  doorLeaf: {
    width: 56,
    height: 64,
  },
  doorImage: {
    width: '100%',
    height: '100%',
  },
  bojagiImage: {
    width: 48,
    height: 48,
  },
  caption: {
    fontSize: 13,
    lineHeight: 19,
    color: '#5C4430',
    textAlign: 'center',
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#5B4028',
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#E6DDD0',
    borderWidth: 1,
    borderColor: '#B6A48E',
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FBF6EC',
  },
  buttonTextDisabled: {
    color: '#584533',
  },
});
