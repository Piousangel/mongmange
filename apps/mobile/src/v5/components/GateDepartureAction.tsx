// v5.0 Wooden Double-Door Gate Departure Action (~3.4s total)
// Beat 0: tie bojagi -> Beat 1: walk to gate -> Beat 2: double wooden doors creak open -> Beat 3: depart & set trip.active=true
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import {
  ReanimatedView,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { HANOK_LEXICON } from '../lexicon';
import type { V5CompanionId, V5TripState } from '../types';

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
): GateDepartureState {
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

const GATE_CAPTION_KO: Readonly<Record<GateDepartureBeat, string>> = {
  0: '나들이 보자기를 단단히 묶고 있어요',
  1: '대문 앞으로 천천히 걸어가요',
  2: '나무 대문 두 짝이 끼익 안쪽으로 열려요',
  3: '손을 흔들고 길 위로 나들이를 떠났어요',
};

export interface GateDepartureActionProps {
  readonly companion: V5CompanionId;
  readonly destination: string;
  readonly onTripStarted?: (trip: V5TripState) => void;
}

export function GateDepartureAction({
  companion,
  destination,
  onTripStarted,
}: GateDepartureActionProps) {
  const [state, setState] = useState<GateDepartureState>(() =>
    createInitialGateDepartureState(companion, destination),
  );
  const doorOpen = useSafeSharedValue(state.doubleDoorOpen ? 1 : 0);

  useEffect(() => {
    doorOpen.value = safeWithTiming(state.doubleDoorOpen ? 1 : 0, { duration: 420 });
  }, [doorOpen, state.doubleDoorOpen]);

  const handleAdvance = useCallback(() => {
    setState((prev) => {
      const next = advanceGateDepartureBeat(prev, Date.now());
      if (next.beat === 1) void playFoley('persimmon_cloth');
      if (next.beat === 2) void playFoley('wood_door_slide');
      if (next.beat === 3 && !prev.trip.active) {
        onTripStarted?.(next.trip);
      }
      return next;
    });
  }, [onTripStarted]);

  const leftDoorStyle = useSafeAnimatedStyle(() => ({
    transform: [{ translateX: doorOpen.value * -28 }],
  }));

  const rightDoorStyle = useSafeAnimatedStyle(() => ({
    transform: [{ translateX: doorOpen.value * 28 }],
  }));

  return (
    <View testID="gate-departure-action" style={styles.card}>
      <Text style={styles.title}>{HANOK_LEXICON.gateDepartureTitle}</Text>
      <View style={styles.gateFrame}>
        <ReanimatedView testID="gate-door-left" style={[styles.doorLeaf, leftDoorStyle]} />
        <ReanimatedView testID="gate-door-right" style={[styles.doorLeaf, rightDoorStyle]} />
      </View>
      <Text style={styles.caption} numberOfLines={1}>
        {GATE_CAPTION_KO[state.beat]}
      </Text>
      <Pressable
        testID="gate-departure-btn"
        accessibilityRole="button"
        accessibilityLabel={HANOK_LEXICON.gateDepartureOpenA11y}
        onPress={handleAdvance}
        style={styles.button}
      >
        <Text style={styles.buttonText}>
          {state.trip.active ? HANOK_LEXICON.gateDepartureActiveLabel : HANOK_LEXICON.gateDepartureIdleLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(251, 246, 236, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.3)',
    gap: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  gateFrame: {
    width: 112,
    height: 58,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#D6E2E8',
    borderRadius: 8,
    overflow: 'hidden',
  },
  doorLeaf: {
    width: 52,
    height: 56,
    backgroundColor: '#7E5736',
    borderWidth: 1,
    borderColor: '#4A311D',
  },
  caption: {
    fontSize: 13,
    color: '#5C4430',
  },
  button: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#5B4028',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FBF6EC',
  },
});
