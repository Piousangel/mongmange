// v5.0 Phase 5 Session 1 — Sarangbang 6-Track Gramophone LP Disc Spinner & Dotolryeong Reaction Feedback
// - 60fps Reanimated LP vinyl disc continuous rotation while playing, cleanly stopped on pause.
// - Supports all 6 canon Hanok BGM tracks (3 free bundled + 3 season_pass CDN) + optional Session 2 monetization slot.
// - Renders Dotolryeong's listening expression & cozy reaction dialogue synced to active LP track / focus state.
// - C1 Bridgeless Worklet Guard: every useSafeAnimatedStyle callback starts with `'worklet';`.
import React, { useCallback, useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  V5_BGM_CATALOG,
  canPlayBgmTrack,
  type V5BgmTrackId,
} from '../../audio/v5BgmRegistry';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { V5_SARANG_LP_COPY } from '../../i18n/v5Phase5Copy';
import {
  ReanimatedView,
  safeCancelAnimation,
  safeWithRepeat,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import type { EntitlementState } from '../entitlements';
import {
  safeEasingLinear,
  safeWithTimingEased,
  triggerTactileHaptic,
} from '../motion/reanimatedExtras';
import { getPropSource } from '../v5HanokAssets';

export const LP_SPIN_PERIOD_MS = 4800 as const;

export interface DotolryeongReactionSpec {
  readonly expressionKo: string;
  readonly lineKo: string;
}

export function resolveDotolryeongSarangReaction(params: {
  readonly activeTrackId: V5BgmTrackId | null;
  readonly focusRunning?: boolean;
  readonly focusCompleted?: boolean;
}): DotolryeongReactionSpec {
  if (params.focusCompleted) {
    return {
      expressionKo: V5_SARANG_LP_COPY.dotolryeongExpressions.focusDone,
      lineKo: V5_SARANG_LP_COPY.dotolryeongFocusDone,
    };
  }
  if (params.activeTrackId) {
    return {
      expressionKo: params.focusRunning
        ? V5_SARANG_LP_COPY.dotolryeongExpressions.focusRunning
        : V5_SARANG_LP_COPY.dotolryeongExpressions.playing,
      lineKo: V5_SARANG_LP_COPY.dotolryeongByTrack[params.activeTrackId],
    };
  }
  if (params.focusRunning) {
    return {
      expressionKo: V5_SARANG_LP_COPY.dotolryeongExpressions.focusRunning,
      lineKo: V5_SARANG_LP_COPY.dotolryeongFocusRunning,
    };
  }
  return {
    expressionKo: V5_SARANG_LP_COPY.dotolryeongExpressions.idle,
    lineKo: V5_SARANG_LP_COPY.dotolryeongIdle,
  };
}

export function getNextPlayableTrackId(
  currentTrackId: V5BgmTrackId | null,
  entitlements: EntitlementState,
  delta: 1 | -1,
): V5BgmTrackId {
  const playable = V5_BGM_CATALOG.filter((t) => canPlayBgmTrack(t.id, entitlements));
  if (playable.length === 0) return V5_BGM_CATALOG[0]!.id;
  const idx = currentTrackId ? playable.findIndex((t) => t.id === currentTrackId) : -1;
  if (idx < 0) return playable[0]!.id;
  const nextIdx = (idx + delta + playable.length) % playable.length;
  return playable[nextIdx]!.id;
}

export interface LpGramophoneBadgeProps {
  readonly playing: boolean;
  readonly testID?: string;
}

export function LpGramophoneBadge({
  playing,
  testID = 'audio-mixer-lp-disc',
}: LpGramophoneBadgeProps) {
  const spinDeg = useSafeSharedValue(0);

  useEffect(() => {
    if (!playing) {
      safeCancelAnimation(spinDeg);
      return;
    }
    spinDeg.value = 0;
    spinDeg.value = safeWithRepeat(
      safeWithTimingEased(360, { duration: LP_SPIN_PERIOD_MS, easing: safeEasingLinear }),
      -1,
      false,
    );
    return () => {
      safeCancelAnimation(spinDeg);
    };
  }, [playing, spinDeg]);

  const badgeSpinStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ rotate: `${spinDeg.value}deg` }],
    };
  });

  return (
    <ReanimatedView testID={testID} style={[styles.compactBadgeWrap, badgeSpinStyle]}>
      <Image
        testID="audio-mixer-prop-gramophone"
        source={getPropSource('gramophone')}
        resizeMode="contain"
        style={styles.compactBadgeIcon}
      />
    </ReanimatedView>
  );
}

export interface SarangGramophonePlayerProps {
  readonly entitlements: EntitlementState;
  readonly activeTrackId: V5BgmTrackId | null;
  readonly focusRunning?: boolean;
  readonly focusCompleted?: boolean;
  readonly onSelectTrack: (trackId: V5BgmTrackId | null) => void;
  readonly onOpenMonetizationPreview?: () => void;
}

export function SarangGramophonePlayer({
  entitlements,
  activeTrackId,
  focusRunning = false,
  focusCompleted = false,
  onSelectTrack,
  onOpenMonetizationPreview,
}: SarangGramophonePlayerProps) {
  const discAngleDeg = useSafeSharedValue(0);
  const isPlaying = activeTrackId !== null;
  const activeSpec = activeTrackId
    ? V5_BGM_CATALOG.find((t) => t.id === activeTrackId) ?? null
    : null;
  const reaction = resolveDotolryeongSarangReaction({
    activeTrackId,
    focusRunning,
    focusCompleted,
  });

  useEffect(() => {
    if (!isPlaying) {
      safeCancelAnimation(discAngleDeg);
      return;
    }
    discAngleDeg.value = 0;
    discAngleDeg.value = safeWithRepeat(
      safeWithTimingEased(360, { duration: LP_SPIN_PERIOD_MS, easing: safeEasingLinear }),
      -1,
      false,
    );
    return () => {
      safeCancelAnimation(discAngleDeg);
    };
  }, [discAngleDeg, isPlaying]);

  const handleTogglePlay = useCallback(() => {
    void triggerTactileHaptic('light');
    void playFoley('wind_chime_brass', { loop: false });
    if (activeTrackId) {
      onSelectTrack(null);
      return;
    }
    onSelectTrack(V5_BGM_CATALOG[0]!.id);
  }, [activeTrackId, onSelectTrack]);

  const handlePickTrack = useCallback(
    (trackId: V5BgmTrackId) => {
      if (!canPlayBgmTrack(trackId, entitlements)) {
        void triggerTactileHaptic('selection');
        onOpenMonetizationPreview?.();
        return;
      }
      void triggerTactileHaptic('light');
      void playFoley('soft_wool_pat', { loop: false });
      onSelectTrack(activeTrackId === trackId ? null : trackId);
    },
    [activeTrackId, entitlements, onOpenMonetizationPreview, onSelectTrack],
  );

  const handleStepTrack = useCallback(
    (delta: 1 | -1) => {
      void triggerTactileHaptic('selection');
      void playFoley('soft_wool_pat', { loop: false });
      onSelectTrack(getNextPlayableTrackId(activeTrackId, entitlements, delta));
    },
    [activeTrackId, entitlements, onSelectTrack],
  );

  const discAnimStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ rotate: `${discAngleDeg.value}deg` }],
    };
  });

  return (
    <View testID="sarang-gramophone-player" style={styles.card}>
      <View style={styles.topRow}>
        {/* 60fps Spinning LP Vinyl Disc */}
        <Pressable
          testID="sarang-lp-toggle-btn"
          accessibilityRole="button"
          accessibilityLabel={
            isPlaying ? V5_SARANG_LP_COPY.pauseA11y : V5_SARANG_LP_COPY.playA11y
          }
          accessibilityState={{ selected: isPlaying }}
          hitSlop={4}
          onPress={handleTogglePlay}
          style={styles.discTouchWrap}
        >
          <ReanimatedView
            testID="sarang-lp-disc"
            style={[styles.lpDisc, isPlaying && styles.lpDiscPlaying, discAnimStyle]}
          >
            <View style={styles.lpGrooveOuter} />
            <View style={styles.lpGrooveInner} />
            <View style={styles.lpCenterLabel}>
              <Image
                source={getPropSource('gramophone')}
                resizeMode="contain"
                style={styles.lpCenterIcon}
              />
            </View>
          </ReanimatedView>
        </Pressable>

        <View style={styles.metaWrap}>
          <View style={styles.titleRow}>
            <Text style={styles.title} maxFontSizeMultiplier={1.25}>
              {V5_SARANG_LP_COPY.title}
            </Text>
            <View
              testID="sarang-lp-state-badge"
              style={[styles.stateBadge, isPlaying && styles.stateBadgePlaying]}
            >
              <Text
                style={[styles.stateBadgeText, isPlaying && styles.stateBadgeTextPlaying]}
                maxFontSizeMultiplier={1.2}
              >
                {isPlaying ? V5_SARANG_LP_COPY.playingLabel : V5_SARANG_LP_COPY.pausedLabel}
              </Text>
            </View>
          </View>
          <Text
            testID="sarang-lp-track-title"
            numberOfLines={1}
            style={styles.trackTitle}
            maxFontSizeMultiplier={1.25}
          >
            {activeSpec ? activeSpec.titleKo : V5_SARANG_LP_COPY.idleTrackLabel}
          </Text>
          <View style={styles.stepRow}>
            <Pressable
              testID="sarang-lp-prev-btn"
              accessibilityRole="button"
              accessibilityLabel={V5_SARANG_LP_COPY.prevA11y}
              hitSlop={4}
              onPress={() => handleStepTrack(-1)}
              style={styles.stepBtn}
            >
              <Text style={styles.stepBtnText}>{'‹'}</Text>
            </Pressable>
            <Pressable
              testID="sarang-lp-next-btn"
              accessibilityRole="button"
              accessibilityLabel={V5_SARANG_LP_COPY.nextA11y}
              hitSlop={4}
              onPress={() => handleStepTrack(1)}
              style={styles.stepBtn}
            >
              <Text style={styles.stepBtnText}>{'›'}</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* 6-Track Quick LP Selector */}
      <View testID="sarang-lp-track-grid" style={styles.trackGrid}>
        {V5_BGM_CATALOG.map((track) => {
          const active = track.id === activeTrackId;
          const locked = !canPlayBgmTrack(track.id, entitlements);
          return (
            <Pressable
              key={track.id}
              testID={`sarang-lp-track-${track.index}`}
              accessibilityRole="button"
              accessibilityLabel={track.titleKo}
              accessibilityState={{ selected: active, disabled: locked && !onOpenMonetizationPreview }}
              hitSlop={3}
              onPress={() => handlePickTrack(track.id)}
              style={[
                styles.trackChip,
                active && styles.trackChipActive,
                locked && styles.trackChipLocked,
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.trackChipText,
                  active && styles.trackChipTextActive,
                  locked && styles.trackChipTextLocked,
                ]}
                maxFontSizeMultiplier={1.2}
              >
                {`${track.index}. ${track.titleKo}`}
              </Text>
              {locked ? (
                <Text style={styles.lockedTag} maxFontSizeMultiplier={1.15}>
                  {V5_SARANG_LP_COPY.passLockedBadge}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {/* Dotolryeong Listening Expression & Reaction Feedback */}
      <View testID="sarang-dotolryeong-reaction" style={styles.reactionRow}>
        <View style={styles.reactionMoodPill}>
          <Text style={styles.reactionMoodText} maxFontSizeMultiplier={1.2}>
            {`${V5_SARANG_LP_COPY.dotolryeongBadge} · ${reaction.expressionKo}`}
          </Text>
        </View>
        <Text
          style={styles.reactionLine}
          maxFontSizeMultiplier={1.25}
          textBreakStrategy="balanced"
          lineBreakStrategyIOS="hangul-word"
        >
          {reaction.lineKo}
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
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  discTouchWrap: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lpDisc: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#2B221B',
    borderWidth: 2,
    borderColor: '#7A5638',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lpDiscPlaying: {
    borderColor: '#C78A42',
  },
  lpGrooveOuter: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(218, 189, 148, 0.28)',
  },
  lpGrooveInner: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(218, 189, 148, 0.22)',
  },
  lpCenterLabel: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#D6A15A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lpCenterIcon: {
    width: 14,
    height: 14,
  },
  compactBadgeWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2B221B',
    borderWidth: 1.5,
    borderColor: '#9A744F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactBadgeIcon: {
    width: 28,
    height: 28,
  },
  metaWrap: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  stateBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#E6DDD0',
  },
  stateBadgePlaying: {
    backgroundColor: '#5B4028',
  },
  stateBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#584533',
  },
  stateBadgeTextPlaying: {
    color: '#FBF6EC',
  },
  trackTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5C4430',
  },
  stepRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  stepBtn: {
    minWidth: 36,
    minHeight: 30,
    borderRadius: 8,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#C5B39B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  trackGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 5,
  },
  trackChip: {
    width: '48.8%',
    minHeight: 34,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  trackChipActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  trackChipLocked: {
    backgroundColor: '#E6DDD0',
    borderColor: '#B6A48E',
  },
  trackChipText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  trackChipTextActive: {
    color: '#FBF6EC',
  },
  trackChipTextLocked: {
    color: '#584533',
  },
  lockedTag: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#6E553E',
  },
  reactionRow: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.24)',
    gap: 3,
  },
  reactionMoodPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: '#E5D5BC',
  },
  reactionMoodText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#4A3623',
  },
  reactionLine: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#4A3623',
  },
});
