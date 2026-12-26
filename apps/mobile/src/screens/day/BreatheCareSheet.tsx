// 기둥 A: 낮 작은 돌봄 & 30초 먹물 원 호흡 시트(BreatheCareSheet).
// - Reanimated 호흡 원(4초 들숨 / 6초 날숨 · 총 30초) + useReduceMotion 정적 페이드 폴백
// - 97종 정품 데이터팩의 daytimeCareRoutines(16종) + snackAndPetReactions(16종) 직접 연동
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { getStudyPropSource, type StudyPropId } from '../../assets/plushRegistry';
import { sound } from '../../audio/sound';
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
import { PlushMongmangi } from '../../render/PlushMongmangi';
import { useReduceMotion } from '../../render/reduceMotion';
import { BottomSheet } from '../../ui/BottomSheet';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { HanjiCard, MONG_COLORS, SealChip, TactileButton, triggerTactileHaptic } from '../../ui/v2';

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
  const studio = useDayStudio();
  const reducedMotion = useReduceMotion();
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [reactionLine, setReactionLine] = useState<string | null>(null);
  const [snackBounce, setSnackBounce] = useState(0);
  const pulse = useSharedValue(0);

  const dayKey = kstEpochDay(nowMs);
  const todayRoutines = useMemo(() => pickTodayCareRoutines(nowMs), [nowMs]);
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
        if (next >= BREATH_TOTAL_SEC) {
          setRunning(false);
          completeDayBreath(nowMs);
          sound.play('inkDropLand');
          return BREATH_TOTAL_SEC;
        }
        return next;
      });
    }, 1000);
    return () => {
      clearInterval(id);
      cancelAnimation(pulse);
    };
  }, [running, reducedMotion, nowMs, pulse]);

  const ringStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return { opacity: running ? 0.92 : 0.72, transform: [{ scale: 1 }] };
    }
    return {
      opacity: 0.7 + pulse.value * 0.3,
      transform: [{ scale: 0.92 + pulse.value * 0.15 }],
    };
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
    const rx = pickSnackOrPetReaction(action, res.state.snackCount);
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
          <Animated.View style={[styles.ringOuter, ringStyle]} />
          <Animated.View style={[styles.ringMid, ringStyle]} />
          <PlushMongmangi
            pose={snackBounce > 0 && !running ? '03-eat-snack' : '05-day-nap'}
            size={120}
            bounceKey={snackBounce}
            mourn={mourn}
            testID="breath-mong-plush"
          />
        </View>
        <KText style={styles.guideMain} serif="title" testID="breath-phase-text">
          {phaseGuide}
        </KText>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.max(8, progressPct)}%` }]} />
        </View>
        <View style={styles.breathActions}>
          <TactileButton
            label={running ? t('dayStudio.breath.stop') : t('dayStudio.breath.start')}
            tone="drop"
            onPress={() => {
              if (!running && elapsed >= BREATH_TOTAL_SEC) setElapsed(0);
              setRunning((r) => !r);
            }}
            style={styles.flexBtn}
            testID="breath-toggle-btn"
          />
          <TactileButton
            label={t('dayStudio.breath.finish')}
            tier="secondary"
            onPress={onClose}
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
                onPress={() => {
                  triggerTactileHaptic('tonal');
                  onRoutinePress(r.id, r.afterTapReaction);
                }}
                accessibilityRole="button"
                accessibilityLabel={r.title}
                accessibilityState={{ selected: done }}
                testID={`care-routine-${r.id}`}
                style={({ pressed }) => [
                  styles.routineBtn,
                  done && styles.routineBtnDone,
                  pressed && styles.pressed,
                ]}
              >
                <KText style={styles.routineTitle} numberOfLines={2}>
                  {r.title}
                </KText>
                <KText style={styles.routinePrompt} numberOfLines={3}>
                  {r.prompt}
                </KText>
                <View style={[styles.routinePill, done && styles.routinePillDone]}>
                  <KText style={[styles.routinePillText, done && styles.routinePillTextDone]}>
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
          <View style={styles.snackGrid}>
            {SNACK_TRAY.map((sn) => (
              <Pressable
                key={sn.action}
                onPress={() => {
                  triggerTactileHaptic('primary');
                  onSnackPress(sn.action, sn.cost);
                }}
                accessibilityRole="button"
                accessibilityLabel={t(sn.labelKey)}
                testID={`tray-${sn.action}`}
                style={({ pressed }) => [styles.snackTile, pressed && styles.pressed]}
              >
                <Image
                  source={getStudyPropSource(sn.propId)}
                  style={styles.snackImg}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
                <KText style={styles.snackName}>{t(sn.labelKey)}</KText>
              </Pressable>
            ))}
          </View>
        </HanjiCard>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 8, paddingBottom: 28, gap: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  breathCard: { alignItems: 'center', gap: 10 },
  ringStage: { width: 176, height: 176, alignItems: 'center', justifyContent: 'center' },
  ringOuter: {
    position: 'absolute',
    width: 172,
    height: 172,
    borderRadius: 86,
    backgroundColor: 'rgba(58, 90, 120, 0.12)',
    borderWidth: 2,
    borderColor: 'rgba(58, 90, 120, 0.28)',
  },
  ringMid: {
    position: 'absolute',
    width: 138,
    height: 138,
    borderRadius: 69,
    backgroundColor: 'rgba(255, 253, 248, 0.85)',
    borderWidth: 3.5,
    borderColor: 'rgba(58, 90, 120, 0.44)',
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
  breathActions: { width: '100%', flexDirection: 'row', gap: 8, marginTop: 2 },
  flexBtn: { flex: 1 },
  reactionBox: { paddingVertical: 10 },
  reactionText: {
    fontFamily: SERIF,
    fontSize: 14,
    lineHeight: 21,
    color: MONG_COLORS.promiseInk,
    textAlign: 'center',
  },
  sectionCard: { gap: 8 },
  secHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  secTitle: { fontFamily: SERIF, fontSize: 15, color: MONG_COLORS.inkPrimary },
  secSub: { fontFamily: SANS, fontSize: 12, color: MONG_COLORS.inkSecondary },
  routineGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  routineBtn: {
    width: '48%',
    minHeight: 118,
    borderRadius: 14,
    backgroundColor: MONG_COLORS.hanjiBase,
    borderWidth: 1.5,
    borderColor: '#D7C8B2',
    borderBottomWidth: 3.5,
    borderBottomColor: '#BEA98D',
    padding: 10,
    justifyContent: 'space-between',
    gap: 5,
  },
  routineBtnDone: {
    backgroundColor: MONG_COLORS.inkDropSoft,
    borderColor: MONG_COLORS.inkDropBorder,
    borderBottomColor: '#8BAAC6',
  },
  routineTitle: { fontFamily: SANS, fontSize: 13, fontWeight: '700', color: MONG_COLORS.inkPrimary },
  routinePrompt: { fontFamily: SANS, fontSize: 11, lineHeight: 15, color: MONG_COLORS.inkSecondary },
  routinePill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(58, 90, 120, 0.14)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  routinePillDone: { backgroundColor: MONG_COLORS.inkDropBlue },
  routinePillText: { fontFamily: SANS, fontSize: 11, fontWeight: '700', color: MONG_COLORS.inkDropLip },
  routinePillTextDone: { color: MONG_COLORS.hanjiElevated },
  snackGrid: { flexDirection: 'row', gap: 8 },
  snackTile: {
    flex: 1,
    minHeight: 84,
    borderRadius: 15,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1.5,
    borderColor: '#D3C0A5',
    borderBottomWidth: 3.5,
    borderBottomColor: '#B59F82',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 8,
  },
  snackImg: { width: 42, height: 42 },
  snackName: { fontFamily: SANS, fontSize: 12.5, fontWeight: '700', color: MONG_COLORS.inkPrimary },
  pressed: { transform: [{ translateY: 2 }], opacity: 0.92 },
});
