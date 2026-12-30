// Stage A 모듈 ②-B 낮 치유: 걱정 흘려보내기(Worry Dissolve + K3 109 안전 카드) & 졸구 4-7-8 숨결.
// - 걱정 입력값은 100% React 휘발성 메모리 전용(AsyncStorage · MMKV · SQLite · 네트워크 저장 0%).
// - K3 위기 키워드 감지 시 즉시 자살예방상담전화 109 · 정신건강상담전화 1577-0199 fail-closed 안전 카드 노출.
import { useEffect, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { BIBLE_PALETTE, getInkMoodSpec, type InkMoodId } from '../../data/worldBible';
import { triggerHaptic } from '../../feedback/haptics';
import { evaluateWorryCrisis } from '../../game/worryCrisisGuard';
import { ritualChoreographer } from '../../raising';
import { t } from '../../i18n';
import { MungsilFriendPlush } from '../../render/PlushMongmangi';
import { useReduceMotion } from '../../render/reduceMotion';
import { KText, SANS, SERIF, track } from '../../ui/type';

export interface WorryDissolveViewProps {
  readonly activeMood: InkMoodId;
  readonly initialWorryText?: string;
  readonly initialShowK3?: boolean;
  readonly onReturnStudy?: () => void;
}

type DissolvePhase = 'writing' | 'dissolving' | 'vanished';

export function WorryDissolveModal({
  activeMood,
  initialWorryText = '',
  initialShowK3 = false,
  onReturnStudy,
}: WorryDissolveViewProps) {
  const moodSpec = getInkMoodSpec(activeMood);
  const reducedMotion = useReduceMotion();
  // 휘발성 React state 전용 (저장 0%)
  const [draft, setDraft] = useState(initialWorryText);
  const [phase, setPhase] = useState<DissolvePhase>(initialShowK3 ? 'vanished' : 'writing');
  const [showK3Card, setShowK3Card] = useState(initialShowK3);
  const inkOpacity = useSharedValue(1);
  const inkScale = useSharedValue(1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      cancelAnimation(inkOpacity);
      cancelAnimation(inkScale);
    };
  }, [inkOpacity, inkScale]);

  const handleDissolve = () => {
    const volatileText = draft;
    if (!volatileText.trim()) return;
    // [M3] K3 위기 표현을 메모리에서만 1회 평가 — 위기 시 1.26초 지연 없이 0ms 동기 fail-closed 즉시 노출
    const crisis = evaluateWorryCrisis(volatileText);
    if (crisis.triggered) {
      if (timerRef.current) clearTimeout(timerRef.current);
      cancelAnimation(inkOpacity);
      cancelAnimation(inkScale);
      setDraft('');
      setPhase('vanished');
      setShowK3Card(true);
      ritualChoreographer.onCrisisGuardTriggered();
      return;
    }
    triggerHaptic('sleepSettle');
    setPhase('dissolving');

    const dur = reducedMotion ? 220 : 1200;
    inkOpacity.value = withTiming(0, { duration: dur, easing: Easing.out(Easing.cubic) });
    inkScale.value = withTiming(1.12, { duration: dur, easing: Easing.out(Easing.cubic) });

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setDraft('');
      setPhase('vanished');
    }, dur + 60);
  };

  const handleReset = () => {
    setDraft('');
    setShowK3Card(false);
    setPhase('writing');
    inkOpacity.value = 1;
    inkScale.value = 1;
  };

  const textFadeStyle = useAnimatedStyle(() => ({
    opacity: inkOpacity.value,
    transform: [{ scale: inkScale.value }],
  }));

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      testID="stage-a-worry-dissolve"
    >
      <View style={styles.headerBlock}>
        <KText style={styles.title}>{t('stageA.worry.title')}</KText>
        <KText style={styles.subtitle}>{t('stageA.worry.subtitle')}</KText>
      </View>

      {/* 한지 걱정 용해 지면 */}
      <View style={styles.hanjiSheet}>
        {Platform.OS === 'web' && (
          <View
            pointerEvents="none"
            style={[
              styles.waterWashTint,
              {
                opacity: phase === 'dissolving' ? 0.65 : phase === 'vanished' ? 0.3 : 0.16,
                backgroundImage: `radial-gradient(ellipse 68% 60% at 50% 52%, ${moodSpec.washHex}55 0%, rgba(246,241,231,0) 82%)`,
              } as ViewStyle,
            ]}
          />
        )}

        {phase === 'writing' && (
          <TextInput
            value={draft}
            onChangeText={setDraft}
            multiline
            maxLength={120}
            placeholder={t('stageA.worry.placeholder')}
            placeholderTextColor="#8B8175"
            style={styles.worryInput}
            textAlignVertical="top"
            accessibilityLabel={t('stageA.worry.placeholder')}
            testID="worry-volatile-input"
          />
        )}

        {phase === 'dissolving' && (
          <View style={styles.dissolveCenter}>
            <Animated.View style={textFadeStyle}>
              <KText style={styles.dissolvingDraft}>{draft}</KText>
            </Animated.View>
            <KText style={styles.dissolveStatus}>{t('stageA.worry.dissolving')}</KText>
          </View>
        )}

        {phase === 'vanished' && (
          <View style={styles.dissolveCenter} testID="worry-vanished-state">
            <View style={[styles.clearWaterDrop, { backgroundColor: moodSpec.washHex }]} />
            <KText style={styles.vanishedText}>{t('stageA.worry.vanished')}</KText>
          </View>
        )}
      </View>

      {phase === 'writing' ? (
        <Pressable
          onPress={handleDissolve}
          style={[
            styles.primaryBtn,
            { backgroundColor: draft.trim().length > 0 ? BIBLE_PALETTE.ink : '#8C857C' },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('stageA.worry.dissolveBtn')}
          testID="worry-dissolve-btn"
        >
          <KText style={styles.primaryBtnText}>{t('stageA.worry.dissolveBtn')}</KText>
        </Pressable>
      ) : (
        <Pressable
          onPress={handleReset}
          style={styles.secondaryBtn}
          accessibilityRole="button"
          accessibilityLabel={t('stageA.worry.writeAgain')}
          testID="worry-reset-btn"
        >
          <KText style={styles.secondaryBtnText}>{t('stageA.worry.writeAgain')}</KText>
        </Pressable>
      )}

      {/* K3 위기 안전 카드 (fail-closed · 109 / 1577-0199) */}
      {showK3Card && (
        <View style={styles.k3Card} testID="worry-k3-safety-card">
          <KText style={styles.k3Title}>{t('stageA.worry.k3Title')}</KText>
          <KText style={styles.k3Body}>{t('stageA.worry.k3Body')}</KText>
          <View style={styles.k3ActionList}>
            <Pressable
              onPress={() => void Linking.openURL('tel:109')}
              style={styles.k3PrimaryHotline}
              accessibilityRole="button"
              accessibilityLabel={t('stageA.worry.k3Line109', { num: '109' })}
              testID="worry-k3-call-109"
            >
              <KText style={styles.k3PrimaryHotlineText}>{t('stageA.worry.k3Line109', { num: '109' })}</KText>
            </Pressable>
            <Pressable
              onPress={() => void Linking.openURL('tel:15770199')}
              style={styles.k3SecondaryHotline}
              accessibilityRole="button"
              accessibilityLabel={t('stageA.worry.k3Line1577', { num: '1577-0199' })}
            >
              <KText style={styles.k3SecondaryHotlineText}>{t('stageA.worry.k3Line1577', { num: '1577-0199' })}</KText>
            </Pressable>
            {onReturnStudy && (
              <Pressable
                onPress={onReturnStudy}
                style={styles.k3CloseBtn}
                accessibilityRole="button"
                accessibilityLabel={t('stageA.worry.k3Close')}
              >
                <KText style={styles.k3CloseText}>{t('stageA.worry.k3Close')}</KText>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* [M1] 4-7-8 숨결은 전용 서브탭으로 일원화 — K3 위기 화면 집중도 보존 및 하단 절단 0건 */}
    </ScrollView>
  );
}

type BreathPhase = 'inhale' | 'hold' | 'exhale';
const BREATH_CYCLE_SEC = 19; // 4 + 7 + 8

export function Breathe478Card({
  activeMood,
  compact = false,
}: {
  readonly activeMood: InkMoodId;
  readonly compact?: boolean;
}) {
  const moodSpec = getInkMoodSpec(activeMood);
  const reducedMotion = useReduceMotion();
  const [running, setRunning] = useState(false);
  const [secInCycle, setSecInCycle] = useState(0);
  const ringScale = useSharedValue(1);

  const phase: BreathPhase = secInCycle < 4 ? 'inhale' : secInCycle < 11 ? 'hold' : 'exhale';
  const remain = phase === 'inhale' ? 4 - secInCycle : phase === 'hold' ? 11 - secInCycle : 19 - secInCycle;

  useEffect(() => {
    if (!running) {
      cancelAnimation(ringScale);
      ringScale.value = 1;
      return;
    }
    const id = setInterval(() => {
      setSecInCycle((prev) => {
        const next = (prev + 1) % BREATH_CYCLE_SEC;
        if (!reducedMotion && (next === 0 || next === 4 || next === 11)) {
          triggerHaptic('meal');
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, reducedMotion, ringScale]);

  useEffect(() => {
    if (!running || reducedMotion) return;
    if (phase === 'inhale') {
      ringScale.value = withTiming(1.18, { duration: 4000, easing: Easing.inOut(Easing.sin) });
    } else if (phase === 'exhale') {
      ringScale.value = withTiming(0.92, { duration: 8000, easing: Easing.inOut(Easing.sin) });
    }
    return () => cancelAnimation(ringScale);
  }, [phase, running, reducedMotion, ringScale]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
  }));

  const phaseText =
    phase === 'inhale'
      ? t('stageA.breathe.phase.inhale')
      : phase === 'hold'
        ? t('stageA.breathe.phase.hold')
        : t('stageA.breathe.phase.exhale');

  return (
    <View style={[styles.breatheCard, !compact && styles.breatheCardFull]} testID="stage-a-breathe-478">
      <View style={styles.breatheTop}>
        <View style={styles.breatheHeaderText}>
          <KText style={styles.breatheTitle}>{t('stageA.breathe.title')}</KText>
          <KText style={styles.breatheSub}>{t('stageA.breathe.subtitle')}</KText>
        </View>
        <MungsilFriendPlush friendId="jolgu" size={compact ? 58 : 88} />
      </View>

      <View style={styles.breatheOrbArea}>
        <Animated.View
          style={[
            styles.breatheRing,
            {
              width: compact ? 84 : 132,
              height: compact ? 84 : 132,
              borderRadius: compact ? 42 : 66,
              borderColor: moodSpec.hex,
              backgroundColor: `${moodSpec.washHex}2E`,
            },
            ringStyle,
          ]}
        >
          <KText style={[styles.breatheCount, compact && styles.breatheCountCompact]}>
            {running ? `${remain}` : '4·7·8'}
          </KText>
        </Animated.View>
        <KText style={styles.breathePhaseText}>{phaseText}</KText>
      </View>

      <Pressable
        onPress={() => {
          triggerHaptic('meal');
          setSecInCycle(0);
          setRunning((v) => !v);
        }}
        style={styles.secondaryBtn}
        accessibilityRole="button"
        accessibilityLabel={running ? t('stageA.breathe.stop') : t('stageA.breathe.start')}
        testID="breathe-478-toggle-btn"
      >
        <KText style={styles.secondaryBtnText}>
          {running ? t('stageA.breathe.stop') : t('stageA.breathe.start')}
        </KText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: BIBLE_PALETTE.hanji,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 28,
    gap: 14,
  },
  headerBlock: {
    gap: 4,
  },
  title: {
    fontFamily: SERIF,
    fontSize: 20,
    color: BIBLE_PALETTE.ink,
    letterSpacing: track.serif(20),
  },
  subtitle: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 19,
    color: '#5E554B',
  },
  hanjiSheet: {
    minHeight: 152,
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#FCF9F2',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.18)',
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  waterWashTint: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  worryInput: {
    minHeight: 112,
    fontFamily: SERIF,
    fontSize: 15,
    lineHeight: 24,
    color: BIBLE_PALETTE.ink,
  },
  dissolveCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
  },
  dissolvingDraft: {
    fontFamily: SERIF,
    fontSize: 16,
    lineHeight: 24,
    color: BIBLE_PALETTE.ink,
    textAlign: 'center',
  },
  dissolveStatus: {
    fontFamily: SANS,
    fontSize: 12,
    color: '#5E554B',
  },
  clearWaterDrop: {
    width: 28,
    height: 28,
    borderRadius: 14,
    opacity: 0.45,
  },
  vanishedText: {
    fontFamily: SERIF,
    fontSize: 14,
    color: '#4B433B',
    textAlign: 'center',
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryBtnText: {
    fontFamily: SANS,
    fontSize: 14,
    fontWeight: '600',
    color: BIBLE_PALETTE.hanji,
  },
  secondaryBtn: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: 'rgba(110, 75, 46, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.22)',
  },
  secondaryBtnText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: BIBLE_PALETTE.ink,
  },
  k3Card: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#F9F2EC',
    borderWidth: 1,
    borderColor: 'rgba(194, 73, 43, 0.36)',
    gap: 10,
  },
  k3Title: {
    fontFamily: SERIF,
    fontSize: 16,
    lineHeight: 23,
    color: BIBLE_PALETTE.ink,
  },
  k3Body: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 19,
    color: '#4E463E',
  },
  k3ActionList: {
    gap: 8,
    marginTop: 2,
  },
  k3PrimaryHotline: {
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BIBLE_PALETTE.seal,
  },
  k3PrimaryHotlineText: {
    fontFamily: SANS,
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  k3SecondaryHotline: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FCF9F2',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.26)',
  },
  k3SecondaryHotlineText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: BIBLE_PALETTE.ink,
  },
  k3CloseBtn: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  k3CloseText: {
    fontFamily: SANS,
    fontSize: 12,
    color: '#5E554B',
  },
  breatheCard: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#FCF9F2',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.16)',
    gap: 12,
  },
  breatheCardFull: {
    paddingVertical: 22,
    gap: 18,
  },
  breatheTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  breatheHeaderText: {
    flex: 1,
    gap: 3,
  },
  breatheTitle: {
    fontFamily: SERIF,
    fontSize: 16,
    color: BIBLE_PALETTE.ink,
    letterSpacing: track.serif(16),
  },
  breatheSub: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: '#5E554B',
  },
  breatheOrbArea: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  breatheRing: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breatheCount: {
    fontFamily: SERIF,
    fontSize: 24,
    color: BIBLE_PALETTE.ink,
  },
  breatheCountCompact: {
    fontSize: 18,
  },
  breathePhaseText: {
    fontFamily: SERIF,
    fontSize: 14,
    color: '#4B433B',
    textAlign: 'center',
  },
});
