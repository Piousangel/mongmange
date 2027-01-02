// v5.0 Phase 5 Session 1 — Jangdokdae Traditional Crock Fermentation & Ppogwin Interaction Card
// - Strictly 0-punishment gentle warmth aging: progresses smoothly over time AND with each cozy crock tap (never spoils or resets!).
// - Reanimated 60fps crock lid hop + `jar_lid_pop` CC0 foley + haptic + Ppogwin stage reaction dialogue.
// - C1 Bridgeless Worklet Guard: every useSafeAnimatedStyle callback starts with `'worklet';`.
import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { V5_JANGDOK_COPY } from '../../i18n/v5Phase5Copy';
import {
  ReanimatedView,
  safeWithSpring,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import {
  safeEasingOutCubic,
  safeWithSequence,
  safeWithTimingEased,
  triggerTactileHaptic,
} from '../motion/reanimatedExtras';

export type JangdokCrockId = 'yuja_tea' | 'plum_syrup' | 'doenjang';
export type JangdokStage = 1 | 2 | 3 | 4;

export const JANGDOK_CROCK_IDS: readonly JangdokCrockId[] = [
  'yuja_tea',
  'plum_syrup',
  'doenjang',
] as const;

export interface JangdokCrockProgress {
  readonly progress: number;
  readonly stage: JangdokStage;
  readonly tapCount: number;
}

export interface JangdokFermentationState {
  readonly selectedCrock: JangdokCrockId;
  readonly crocks: Readonly<Record<JangdokCrockId, JangdokCrockProgress>>;
  readonly lastUpdatedMs: number;
}

export function jangdokStageFromProgress(progress: number): JangdokStage {
  if (progress >= 100) return 4;
  if (progress >= 66) return 3;
  if (progress >= 33) return 2;
  return 1;
}

export function createInitialJangdokState(nowMs: number = Date.now()): JangdokFermentationState {
  return {
    selectedCrock: 'yuja_tea',
    crocks: {
      yuja_tea: { progress: 24, stage: 1, tapCount: 0 },
      plum_syrup: { progress: 12, stage: 1, tapCount: 0 },
      doenjang: { progress: 38, stage: 2, tapCount: 0 },
    },
    lastUpdatedMs: Number.isFinite(nowMs) ? nowMs : Date.now(),
  };
}

/**
 * Gently advances fermentation over elapsed hours with strictly 0-punishment (never decreases, never spoils).
 */
export function advanceJangdokByTime(
  state: JangdokFermentationState,
  elapsedHours: number,
  nowMs: number = Date.now(),
): JangdokFermentationState {
  const safeHours = Number.isFinite(elapsedHours) && elapsedHours > 0 ? elapsedHours : 0;
  if (safeHours <= 0) return state;

  const delta = Math.round(safeHours * 4.5 * 10) / 10;
  const nextCrocks = { ...state.crocks };
  for (const id of JANGDOK_CROCK_IDS) {
    const prev = state.crocks[id];
    const nextProgress = Math.min(100, Math.round((prev.progress + delta) * 10) / 10);
    nextCrocks[id] = {
      ...prev,
      progress: nextProgress,
      stage: jangdokStageFromProgress(nextProgress),
    };
  }
  return {
    ...state,
    crocks: nextCrocks,
    lastUpdatedMs: Number.isFinite(nowMs) ? nowMs : state.lastUpdatedMs,
  };
}

/**
 * Tapping an earthenware crock adds gentle warmth (+8% aging) and never penalizes or resets progress.
 */
export function tapJangdokCrock(
  state: JangdokFermentationState,
  crockId: JangdokCrockId = state.selectedCrock,
  nowMs: number = Date.now(),
): JangdokFermentationState {
  const prev = state.crocks[crockId];
  const nextProgress = Math.min(100, Math.round((prev.progress + 8) * 10) / 10);
  return {
    ...state,
    selectedCrock: crockId,
    crocks: {
      ...state.crocks,
      [crockId]: {
        progress: nextProgress,
        stage: jangdokStageFromProgress(nextProgress),
        tapCount: prev.tapCount + 1,
      },
    },
    lastUpdatedMs: Number.isFinite(nowMs) ? nowMs : state.lastUpdatedMs,
  };
}

export interface JangdokFermentationCardProps {
  readonly state: JangdokFermentationState;
  readonly onChangeState: (next: JangdokFermentationState) => void;
  readonly onPpogwinReact?: (lineKo: string) => void;
}

export function JangdokFermentationCard({
  state,
  onChangeState,
  onPpogwinReact,
}: JangdokFermentationCardProps) {
  const lidHopY = useSafeSharedValue(0);
  const lidScaleX = useSafeSharedValue(1);
  const activeCrock = state.crocks[state.selectedCrock];
  const activeCopy = V5_JANGDOK_COPY.crocks[state.selectedCrock];
  const stageLabel = V5_JANGDOK_COPY.stageLabels[activeCrock.stage];
  const ppogwinLine = V5_JANGDOK_COPY.ppogwinByStage[activeCrock.stage];

  const handleSelectCrock = useCallback(
    (crockId: JangdokCrockId) => {
      void triggerTactileHaptic('selection');
      void playFoley('soft_wool_pat', { loop: false });
      onChangeState({ ...state, selectedCrock: crockId });
    },
    [onChangeState, state],
  );

  const handleTapCrock = useCallback(() => {
    void triggerTactileHaptic('light');
    void playFoley('jar_lid_pop', { loop: false });
    lidHopY.value = safeWithSequence(
      safeWithTimingEased(-8, { duration: 110, easing: safeEasingOutCubic }),
      safeWithSpring(0, { damping: 12, stiffness: 220 }),
    );
    lidScaleX.value = safeWithSequence(
      safeWithTimingEased(1.07, { duration: 110, easing: safeEasingOutCubic }),
      safeWithSpring(1, { damping: 12, stiffness: 220 }),
    );
    const next = tapJangdokCrock(state, state.selectedCrock);
    onChangeState(next);
    const nextStage = next.crocks[state.selectedCrock].stage;
    onPpogwinReact?.(V5_JANGDOK_COPY.ppogwinByStage[nextStage]);
  }, [lidHopY, lidScaleX, onChangeState, onPpogwinReact, state]);

  const crockAnimStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ translateY: lidHopY.value }, { scaleX: lidScaleX.value }],
    };
  });

  const pct = Math.round(activeCrock.progress);

  return (
    <View testID="jangdok-fermentation-card" style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title} maxFontSizeMultiplier={1.3}>
          {V5_JANGDOK_COPY.title}
        </Text>
        <Text testID="jangdok-stage-label" style={styles.stageBadge} maxFontSizeMultiplier={1.2}>
          {`${stageLabel} · ${pct}%`}
        </Text>
      </View>

      <Text
        testID="jangdok-no-punishment-note"
        style={styles.noPunishText}
        maxFontSizeMultiplier={1.2}
        textBreakStrategy="balanced"
        lineBreakStrategyIOS="hangul-word"
      >
        {V5_JANGDOK_COPY.noPunishmentBadge}
      </Text>

      {/* 3 Traditional Crock Tabs */}
      <View style={styles.crockRow}>
        {JANGDOK_CROCK_IDS.map((id) => {
          const selected = id === state.selectedCrock;
          const pctItem = Math.round(state.crocks[id].progress);
          return (
            <Pressable
              key={id}
              testID={`jangdok-crock-${id}`}
              accessibilityRole="button"
              accessibilityLabel={V5_JANGDOK_COPY.crocks[id].label}
              accessibilityState={{ selected }}
              hitSlop={4}
              onPress={() => handleSelectCrock(id)}
              style={[styles.crockTab, selected && styles.crockTabActive]}
            >
              <Text
                style={[styles.crockTabText, selected && styles.crockTabTextActive]}
                maxFontSizeMultiplier={1.2}
              >
                {V5_JANGDOK_COPY.crocks[id].label}
              </Text>
              <Text
                style={[styles.crockPctText, selected && styles.crockTabTextActive]}
                maxFontSizeMultiplier={1.15}
              >
                {`${pctItem}%`}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Warmth Fermentation Progress Track */}
      <ReanimatedView style={[styles.progressCard, crockAnimStyle]}>
        <Text style={styles.aromaText} maxFontSizeMultiplier={1.25}>
          {activeCopy.aroma}
        </Text>
        <View style={styles.progressTrack}>
          <View
            testID="jangdok-progress-fill"
            style={[styles.progressFill, { width: `${pct}%` }]}
          />
        </View>
      </ReanimatedView>

      <Pressable
        testID="jangdok-tap-crock-btn"
        accessibilityRole="button"
        accessibilityLabel={V5_JANGDOK_COPY.crockTapA11y}
        hitSlop={5}
        onPress={handleTapCrock}
        style={styles.tapBtn}
      >
        <Text style={styles.tapBtnText} maxFontSizeMultiplier={1.3}>
          {V5_JANGDOK_COPY.crockTapCta}
        </Text>
      </Pressable>

      {/* Ppogwin Reaction Dialogue */}
      <View testID="jangdok-ppogwin-reaction" style={styles.ppogwinBox}>
        <Text style={styles.ppogwinBadge} maxFontSizeMultiplier={1.2}>
          {V5_JANGDOK_COPY.ppogwinBadge}
        </Text>
        <Text
          style={styles.ppogwinLine}
          maxFontSizeMultiplier={1.25}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {ppogwinLine}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(251, 246, 236, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.32)',
    gap: 7,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  stageBadge: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#7A3E1D',
  },
  noPunishText: {
    fontSize: 11,
    color: '#5C4430',
  },
  crockRow: {
    flexDirection: 'row',
    gap: 6,
  },
  crockTab: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  crockTabActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  crockTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3B2B1B',
    textAlign: 'center',
  },
  crockPctText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6E553E',
  },
  crockTabTextActive: {
    color: '#FBF6EC',
  },
  progressCard: {
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F5EDE0',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.2)',
  },
  aromaText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#4A3623',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2D4BE',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#B56E2D',
  },
  tapBtn: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#5B4028',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  tapBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FBF6EC',
  },
  ppogwinBox: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.22)',
    gap: 2,
  },
  ppogwinBadge: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#7A3E1D',
  },
  ppogwinLine: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#4A3623',
  },
});
