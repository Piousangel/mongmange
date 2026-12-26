// 3D 부클 플러시 몽망이 & 뭉실단 친구 RN 렌더러.
// - 풀컬러 3D PNG 직출력(BlendColor srcIn 절대 미사용, 구형 옆 작대기/검은 덩어리 0%).
// - react-native-reanimated 4.7.1 스프링 호흡 · 쓰다듬기 바운스 모션(useReduceMotion 존중).
// - 폭솜은 정면 기준 왼쪽 귀 접힘이 정본이므로 scaleX(-1) 좌우반전을 원천 차단한다.
import { useEffect } from 'react';
import { Image, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  getFriendPoseSource,
  getPlushPoseSource,
  safeFriendScaleX,
  type MungsilFriendId,
  type PlushPoseId,
} from '../assets/plushRegistry';
import { useReduceMotion } from './reduceMotion';

export interface PlushMongmangiProps {
  pose?: PlushPoseId;
  size?: number;
  /** 쓰다듬기·간식 등 바운스 트리거 키(바뀔 때마다 스프링 점프) */
  bounceKey?: number;
  /** 고요한 호흡 모션 ON/OFF */
  breathing?: boolean;
  /** 밤 모드 은은한 달빛 후광 */
  nightGlow?: boolean;
  /** 애도/K3 저채도 고요 모드 */
  mourn?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
}

export function PlushMongmangi({
  pose = '01-idle-welcome',
  size = 176,
  bounceKey = 0,
  breathing = true,
  nightGlow = false,
  mourn = false,
  accessibilityLabel,
  testID = 'plush-mongmangi',
  style,
}: PlushMongmangiProps) {
  const reducedMotion = useReduceMotion();
  const breath = useSharedValue(0);
  const hop = useSharedValue(0);
  const squish = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion || !breathing || mourn) {
      cancelAnimation(breath);
      breath.value = 0;
      return;
    }
    breath.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(breath);
    };
  }, [reducedMotion, breathing, mourn, breath]);

  useEffect(() => {
    if (bounceKey <= 0 || reducedMotion || mourn) return;
    hop.value = withSequence(
      withSpring(-10, { damping: 12, stiffness: 280 }),
      withSpring(0, { damping: 14, stiffness: 220 }),
    );
    squish.value = withSequence(
      withTiming(1.05, { duration: 110 }),
      withSpring(1, { damping: 14, stiffness: 240 }),
    );
  }, [bounceKey, reducedMotion, mourn, hop, squish]);

  const animStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return { transform: [{ translateY: 0 }, { scale: 1 }] };
    }
    const breathY = -breath.value * 3.5;
    const breathScale = 1 + breath.value * 0.018;
    return {
      transform: [
        { translateY: breathY + hop.value },
        { scale: breathScale * squish.value },
      ],
    };
  });

  return (
    <View
      style={[styles.wrap, { width: size, height: size }, style]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {nightGlow &&
        (Platform.OS === 'web' ? (
          <View
            pointerEvents="none"
            style={[
              styles.nightGlowWeb,
              {
                width: size * 1.46,
                height: size * 1.46,
                borderRadius: size * 0.73,
              },
            ]}
          />
        ) : (
          <>
            <View
              pointerEvents="none"
              style={[
                styles.nightGlowStep1,
                { width: size * 1.32, height: size * 1.32, borderRadius: size * 0.66 },
              ]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.nightGlowStep2,
                { width: size * 1.12, height: size * 1.12, borderRadius: size * 0.56 },
              ]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.nightGlowStep3,
                { width: size * 0.92, height: size * 0.92, borderRadius: size * 0.46 },
              ]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.nightGlowStep4,
                { width: size * 0.72, height: size * 0.72, borderRadius: size * 0.36 },
              ]}
            />
          </>
        ))}
      <Animated.View style={[styles.imgWrap, animStyle, mourn && styles.mournTone]}>
        <Image
          source={getPlushPoseSource(pose)}
          style={{ width: size, height: size }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
    </View>
  );
}

export interface MungsilFriendPlushProps {
  friendId: MungsilFriendId;
  variant?: 'welcome' | 'secondary';
  size?: number;
  bounceKey?: number;
  /** 폭솜은 내부 가드로 음수 스케일이 원천 차단된다 */
  scaleX?: number;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
}

export function MungsilFriendPlush({
  friendId,
  variant = 'welcome',
  size = 112,
  bounceKey = 0,
  scaleX = 1,
  accessibilityLabel,
  testID,
  style,
}: MungsilFriendPlushProps) {
  const reducedMotion = useReduceMotion();
  const safeX = safeFriendScaleX(friendId, scaleX);
  const floatY = useSharedValue(0);
  const pop = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(floatY);
      floatY.value = 0;
      return;
    }
    floatY.value = withRepeat(
      withSequence(
        withTiming(-3, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(floatY);
    };
  }, [reducedMotion, floatY]);

  useEffect(() => {
    if (bounceKey <= 0 || reducedMotion) return;
    pop.value = withSequence(
      withSpring(-8, { damping: 12, stiffness: 280 }),
      withSpring(0, { damping: 14, stiffness: 220 }),
    );
  }, [bounceKey, reducedMotion, pop]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: reducedMotion ? 0 : floatY.value + pop.value },
      { scaleX: safeX },
    ],
  }));

  const src = getFriendPoseSource(friendId, variant);

  return (
    <View
      style={[styles.wrap, { width: size, height: size }, style]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      testID={testID ?? `mungsil-friend-${friendId}`}
    >
      <Animated.View style={[styles.imgWrap, animStyle]}>
        <Image
          source={src}
          style={{ width: size, height: size }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  imgWrap: { alignItems: 'center', justifyContent: 'center' },
  mournTone: { opacity: 0.78 },
  nightGlowWeb: {
    position: 'absolute',
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage:
            'radial-gradient(circle at 50% 52%, rgba(244, 212, 152, 0.24) 0%, rgba(214, 178, 108, 0.14) 34%, rgba(201, 164, 92, 0.05) 56%, rgba(201, 164, 92, 0) 74%)',
        } as ViewStyle)
      : {}),
  },
  nightGlowStep1: {
    position: 'absolute',
    backgroundColor: 'rgba(201, 164, 92, 0.025)',
  },
  nightGlowStep2: {
    position: 'absolute',
    backgroundColor: 'rgba(214, 178, 108, 0.04)',
  },
  nightGlowStep3: {
    position: 'absolute',
    backgroundColor: 'rgba(232, 198, 132, 0.055)',
  },
  nightGlowStep4: {
    position: 'absolute',
    backgroundColor: 'rgba(244, 212, 152, 0.075)',
  },
});
