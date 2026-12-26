// 기둥 A: 낮 작은 돌봄 & 30초 먹물 원 호흡 시트(BreatheCareSheet).
// - Reanimated 호흡 원(4초 들숨 / 6초 날숨 · 총 30초) + useReduceMotion 정적 페이드 폴백
// - 97종 정품 데이터팩의 daytimeCareRoutines(16종) + snackAndPetReactions(16종) 직접 연동
import { BlurMask, Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { getStudyPropSource, type StudyPropId } from '../../assets/plushRegistry';
import { sound } from '../../audio/sound';
import { triggerHaptic } from '../../feedback/haptics';
import {
  kstEpochDay,
  pickSnackOrPetReaction,
  pickTodayCareRoutines,
  type MongSnackOrPetAction,
} from '../../content/daytimeContent';
import {
  completeDayBreath,
  completeDayCareRoutine,
  giveDaySnack,
  useDayStudio,
} from '../../dayStudio/dayStudioStore';
import { t } from '../../i18n';
import { useLocale } from '../../i18n/react';
import { PlushMongmangi } from '../../render/PlushMongmangi';
import { useReduceMotion } from '../../render/reduceMotion';
import { BottomSheet } from '../../ui/BottomSheet';
import { KText, SANS, SERIF, track, useFontScale } from '../../ui/type';
import { HanjiCard, MONG_COLORS, SealChip, TactileButton } from '../../ui/v2';

const BREATH_TOTAL_SEC = 30;

const SNACK_TRAY: readonly { action: MongSnackOrPetAction; propId: StudyPropId; labelKey: 'dayStudio.snack.gotgam' | 'dayStudio.snack.yakgwa' | 'dayStudio.snack.yuja'; cost: number }[] = [
  { action: 'snack_gotgam', propId: 'snack-gotgam', labelKey: 'dayStudio.snack.gotgam', cost: 2 },
  { action: 'snack_yakgwa', propId: 'snack-yakgwa', labelKey: 'dayStudio.snack.yakgwa', cost: 3 },
  { action: 'snack_yujacha', propId: 'snack-yuja-tea', labelKey: 'dayStudio.snack.yuja', cost: 4 },
];

export function BreatheCareSheet({
  visible,
  nowMs,
  mourn = false,
  onClose,
}: {
  visible: boolean;
  nowMs: number;
  mourn?: boolean;
  onClose: () => void;
}) {
  const locale = useLocale();
  const { width } = useWindowDimensions();
  const fs = useFontScale();
  const stackLayout = fs >= 1.45 || width < 360;
  const studio = useDayStudio();
  const reducedMotion = useReduceMotion();
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [reactionLine, setReactionLine] = useState<string | null>(null);
  const [snackBounce, setSnackBounce] = useState(0);
  const pulse = useSharedValue(0);

  const dayKey = kstEpochDay(nowMs);
  const todayRoutines = useMemo(() => pickTodayCareRoutines(nowMs, locale), [nowMs, locale]);
  const completedIds = studio.careDayKey === dayKey ? studio.completedCareIds : [];
  const breathDoneToday = studio.breathDayKey === dayKey;

  useEffect(() => {
    if (!visible) {
      setRunning(false);
      setElapsed(0);
      return;
    }
    return undefined;
  }, [visible]);

  useEffect(() => {
    if (!running) {
      cancelAnimation(pulse);
      pulse.value = 0;
      return;
    }
    if (!reducedMotion) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
    }
    const id = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        // 들숨→날숨 전환(4s·14s·24s) 시 부드러운 햅틱 틱(Reduce Motion·애도 제외)
        if (!reducedMotion && !mourn && (next === 4 || next === 14 || next === 24)) {
          triggerHaptic('meal');
        }
        if (next >= BREATH_TOTAL_SEC) {
          setRunning(false);
          completeDayBreath(nowMs);
          sound.play('inkDropLand');
          if (!reducedMotion) {
            pulse.value = withSequence(
              withSpring(1.04, { damping: 14, stiffness: 200, mass: 1.0 }),
              withSpring(0, { damping: 14, stiffness: 200, mass: 1.0 }),
            );
          }
          return BREATH_TOTAL_SEC;
        }
        return next;
      });
    }, 1000);
    return () => {
      clearInterval(id);
      cancelAnimation(pulse);
    };
  }, [running, reducedMotion, mourn, nowMs, pulse]);

  const skiaOuterR = useDerivedValue(() => (reducedMotion ? 74 : 68 + pulse.value * 16));
  const skiaMidR = useDerivedValue(() => (reducedMotion ? 58 : 54 + pulse.value * 11));

  const ringStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return { opacity: running ? 0.92 : 0.72, transform: [{ scale: 1 }] };
    }
    return {
      opacity: 0.7 + pulse.value * 0.3,
      transform: [{ scale: 0.88 + pulse.value * 0.24 }],
    };
  });

  const mongBreathStyle = useAnimatedStyle(() => {
    if (reducedMotion || !running) {
      return { transform: [{ scale: 1 }] };
    }
    return { transform: [{ scale: 0.99 + pulse.value * 0.042 }] };
  });

  const cycleSec = elapsed % 10;
  const phaseGuide =
    elapsed >= BREATH_TOTAL_SEC || breathDoneToday
      ? t('dayStudio.breath.done')
      : !running
        ? t('dayStudio.breath.idle')
        : cycleSec < 4
          ? t('dayStudio.breath.inhale')
          : t('dayStudio.breath.exhale');

  const progressPct = Math.min(100, Math.round((elapsed / BREATH_TOTAL_SEC) * 100));

  const onRoutinePress = (routineId: string, reaction: string) => {
    completeDayCareRoutine(routineId, nowMs, 2);
    sound.play('inkDropLand');
    setReactionLine(reaction);
    setSnackBounce((n) => n + 1);
  };

  const onSnackPress = (action: MongSnackOrPetAction, cost: number) => {
    const res = giveDaySnack(cost);
    const rx = pickSnackOrPetReaction(action, res.state.snackCount, locale);
    triggerHaptic('meal');
    sound.play(rx.soundCue);
    setReactionLine(rx.dialogue);
    setSnackBounce((n) => n + 1);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('dayStudio.breath.title')}
      theme="day"
      contentContainerStyle={styles.content}
      testID="breathe-care-sheet"
    >
      <View style={styles.topRow}>
        <SealChip label={t('dayStudio.breath.badge')} tone="drop" />
        <SealChip label={t('dayStudio.dropCount', { n: studio.inkDrops })} tone="hanji" testID="breath-drop-count" />
      </View>

      {/* 30초 먹물 원 호흡 무대 */}
      <HanjiCard style={styles.breathCard} testID="breath-circle-card">
        <View style={styles.ringStage}>
          {Platform.OS === 'web' ? (
            <>
              <Animated.View style={[styles.ringWashWeb, ringStyle]} />
              <Animated.View style={[styles.ringMid, ringStyle]} />
            </>
          ) : (
            <Canvas style={styles.skiaRingCanvas} pointerEvents="none">
              <Circle cx={92} cy={92} r={skiaOuterR}>
                <RadialGradient
                  c={vec(92, 92)}
                  r={84}
                  colors={['rgba(58, 90, 120, 0.22)', 'rgba(58, 90, 120, 0.12)', 'rgba(58, 90, 120, 0)']}
                  positions={[0, 0.6, 1]}
                />
                <BlurMask blur={14} style="normal" />
              </Circle>
              <Circle cx={92} cy={92} r={skiaMidR} color="rgba(58, 90, 120, 0.34)" style="stroke" strokeWidth={3.5} />
              <Circle cx={92} cy={92} r={52} color="rgba(255, 253, 248, 0.88)" />
            </Canvas>
          )}
          <Animated.View style={mongBreathStyle}>
            <PlushMongmangi
              pose={
                elapsed >= BREATH_TOTAL_SEC
                  ? '02-happy-smile'
                  : snackBounce > 0 && !running
                    ? '03-eat-snack'
                    : '05-day-nap'
              }
              size={118}
              bounceKey={snackBounce}
              mourn={mourn}
              groundShadow={false}
              testID="breath-mong-plush"
            />
          </Animated.View>
        </View>
        <KText style={styles.guideMain} serif="title" testID="breath-phase-text">
          {phaseGuide}
        </KText>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.max(8, progressPct)}%` }]} />
        </View>
        <KText style={styles.rhythmCaption} maxFontSizeMultiplier={1.45} testID="breath-rhythm-caption">
          {t('dayStudio.breath.rhythmCaption')}
        </KText>
        <View style={[styles.breathActions, stackLayout && styles.breathActionsStacked]}>
          <TactileButton
            label={running ? t('dayStudio.breath.stop') : t('dayStudio.breath.start')}
            tone="drop"
            onPress={() => {
              if (!running && elapsed >= BREATH_TOTAL_SEC) setElapsed(0);
              setRunning((r) => !r);
            }}
            style={stackLayout ? styles.fullBtn : styles.flexBtn}
            testID="breath-toggle-btn"
          />
          <TactileButton
            label={t('dayStudio.breath.finish')}
            tier="secondary"
            onPress={onClose}
            style={stackLayout ? styles.fullBtn : undefined}
            testID="breath-close-btn"
          />
        </View>
      </HanjiCard>

      {reactionLine ? (
        <HanjiCard tone="promise" style={styles.reactionBox} testID="care-reaction-box">
          <KText style={styles.reactionText} serif="title">
            {reactionLine}
          </KText>
        </HanjiCard>
      ) : null}

      {/* 낮 작은 돌봄 4가지 (16종 데이터팩 순환) */}
      <HanjiCard style={styles.sectionCard}>
        <View style={styles.secHead}>
          <KText style={styles.secTitle} serif="title">
            {t('dayStudio.breath.routinesTitle')}
          </KText>
          <KText style={styles.secSub}>{t('dayStudio.careCardBadge')}</KText>
        </View>
        <View style={styles.routineGrid}>
          {todayRoutines.map((r) => {
            const done = completedIds.includes(r.id);
            return (
              <Pressable
                key={r.id}
                onPress={() => onRoutinePress(r.id, r.afterTapReaction)}
                accessibilityRole="button"
                accessibilityLabel={r.title}
                accessibilityState={{ selected: done }}
                testID={`care-routine-${r.id}`}
                style={({ pressed }) => [
                  styles.routineBtn,
                  stackLayout && styles.routineBtnFull,
                  done && styles.routineBtnDone,
                  pressed && styles.pressed,
                ]}
              >
                <KText style={styles.routineTitle} numberOfLines={2} maxFontSizeMultiplier={1.5}>
                  {r.title}
                </KText>
                <KText style={styles.routinePrompt} numberOfLines={3} maxFontSizeMultiplier={1.45}>
                  {r.prompt}
                </KText>
                <View style={[styles.routinePill, done && styles.routinePillDone]}>
                  <KText style={[styles.routinePillText, done && styles.routinePillTextDone]} maxFontSizeMultiplier={1.35}>
                    {done ? t('dayStudio.careDone') : r.buttonLabel}
                  </KText>
                </View>
              </Pressable>
            );
          })}
        </View>
      </HanjiCard>

      {/* 원목 간식 쟁반 (3D PNG 3종, 애도/K3 고요 모드에서는 숨김) */}
      {!mourn ? (
        <HanjiCard tone="wood" style={styles.sectionCard} testID="snack-wooden-tray">
          <KText style={styles.secTitle} serif="title">
            {t('dayStudio.breath.snackTitle')}
          </KText>
          <KText style={styles.secSub}>{t('dayStudio.breath.snackSub')}</KText>
          <View style={[styles.snackGrid, stackLayout && styles.snackGridWrap]}>
            {SNACK_TRAY.map((sn) => (
              <Pressable
                key={sn.action}
                onPress={() => onSnackPress(sn.action, sn.cost)}
                accessibilityRole="button"
                accessibilityLabel={t(sn.labelKey)}
                testID={`tray-${sn.action}`}
                style={({ pressed }) => [
                  styles.snackTile,
                  stackLayout && styles.snackTileWrap,
                  pressed && styles.pressed,
                ]}
              >
                <Image
                  source={getStudyPropSource(sn.propId)}
                  style={styles.snackImg}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
                <KText
                  style={styles.snackName}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  maxFontSizeMultiplier={1.35}
                >
                  {t(sn.labelKey)}
                </KText>
              </Pressable>
            ))}
          </View>
        </HanjiCard>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 8, paddingBottom: 32, gap: 14 },
  topRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  breathCard: { alignItems: 'center', gap: 10 },
  ringStage: { width: 184, height: 184, alignItems: 'center', justifyContent: 'center' },
  skiaRingCanvas: { position: 'absolute', width: 184, height: 184 },
  ringWashWeb: {
    position: 'absolute',
    width: 178,
    height: 178,
    borderRadius: 89,
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage:
            'radial-gradient(circle at 50% 50%, rgba(58, 90, 120, 0.22) 0%, rgba(58, 90, 120, 0.14) 56%, rgba(58, 90, 120, 0.04) 76%, rgba(58, 90, 120, 0) 92%)',
        } as ViewStyle)
      : { backgroundColor: 'rgba(58, 90, 120, 0.12)' }),
  },
  ringMid: {
    position: 'absolute',
    width: 138,
    height: 138,
    borderRadius: 69,
    backgroundColor: 'rgba(255, 253, 248, 0.88)',
    borderWidth: 3.5,
    borderColor: 'rgba(58, 90, 120, 0.36)',
  },
  guideMain: {
    fontFamily: SERIF,
    fontSize: 16,
    lineHeight: 23,
    color: MONG_COLORS.inkPrimary,
    textAlign: 'center',
    letterSpacing: track.serif(16),
  },
  progressTrack: {
    width: '100%',
    height: 10,
    borderRadius: 999,
    backgroundColor: '#E2D6C3',
    overflow: 'hidden',
    padding: 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: MONG_COLORS.inkDropBlue,
  },
  rhythmCaption: {
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '600',
    color: MONG_COLORS.inkSecondary,
    textAlign: 'center',
  },
  breathActions: { width: '100%', flexDirection: 'row', gap: 8, marginTop: 2 },
  breathActionsStacked: { flexDirection: 'column' },
  flexBtn: { flex: 1 },
  fullBtn: { width: '100%' },
  reactionBox: { paddingVertical: 10 },
  reactionText: {
    fontFamily: SERIF,
    fontSize: 14,
    lineHeight: 21,
    color: MONG_COLORS.promiseInk,
    textAlign: 'center',
  },
  sectionCard: { gap: 8 },
  secHead: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  secTitle: { fontFamily: SERIF, fontSize: 15, color: MONG_COLORS.inkPrimary, flexShrink: 1 },
  secSub: { fontFamily: SANS, fontSize: 12, color: MONG_COLORS.inkSecondary },
  routineGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  routineBtn: {
    width: '48%',
    minHeight: 116,
    borderRadius: 15,
    backgroundColor: MONG_COLORS.hanjiBase,
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.34)',
    padding: 11,
    justifyContent: 'space-between',
    gap: 5,
  },
  routineBtnFull: {
    width: '100%',
  },
  routineBtnDone: {
    backgroundColor: MONG_COLORS.inkDropSoft,
    borderColor: 'rgba(58, 90, 120, 0.34)',
  },
  routineTitle: { fontFamily: SANS, fontSize: 13, fontWeight: '700', color: MONG_COLORS.inkPrimary },
  routinePrompt: { fontFamily: SANS, fontSize: 11, lineHeight: 15, color: MONG_COLORS.inkSecondary },
  routinePill: {
    alignSelf: 'flex-start',
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1,
    borderColor: 'rgba(58, 90, 120, 0.28)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  routinePillDone: {
    backgroundColor: MONG_COLORS.inkDropBlue,
    borderColor: MONG_COLORS.inkDropBlue,
  },
  routinePillText: { fontFamily: SANS, fontSize: 11, fontWeight: '700', color: MONG_COLORS.inkDropLip },
  routinePillTextDone: { color: MONG_COLORS.hanjiElevated },
  snackGrid: { flexDirection: 'row', gap: 8 },
  snackGridWrap: { flexWrap: 'wrap' },
  snackTile: {
    flex: 1,
    minHeight: 84,
    borderRadius: 15,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.36)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 8,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },
  snackTileWrap: {
    minWidth: '46%',
  },
  snackImg: { width: 42, height: 42 },
  snackName: { fontFamily: SANS, fontSize: 12.5, fontWeight: '700', color: MONG_COLORS.inkPrimary },
  pressed: { transform: [{ scale: 0.975 }], opacity: 0.9 },
});
