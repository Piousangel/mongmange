// 3D 부클 플러시 몽망이 & 뭉실단 친구 RN 렌더러(v7 촉각 크래프트).
// - 풀컬러 3D PNG 직출력(BlendColor srcIn 절대 미사용, 구형 옆 작대기/검은 덩어리 0%).
// - 3단계 스쿼시-스트레치 Reanimated 4.7.1 스프링 + 접지 그림자(AO) 역연동 + Skia 무밴딩 밤 글로우.
// - 폭솜은 정면 기준 왼쪽 귀 접힘이 정본이므로 scaleX(-1) 좌우반전을 원천 차단한다.
import { BlurMask, Canvas, Oval } from '@shopify/react-native-skia';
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
import { NightRadialGlow } from './NightAmbientSkia';
import { useReduceMotion } from './reduceMotion';

function SoftGroundShadow({
  width,
  height,
  night = false,
}: {
  width: number;
  height: number;
  night?: boolean;
}) {
  if (Platform.OS === 'web') {
    const grad = night
      ? 'radial-gradient(ellipse at 50% 50%, rgba(4, 7, 15, 0.62) 0%, rgba(4, 7, 15, 0.28) 44%, rgba(4, 7, 15, 0) 74%)'
      : 'radial-gradient(ellipse at 50% 50%, rgba(48, 28, 12, 0.30) 0%, rgba(58, 34, 16, 0.13) 48%, rgba(58, 34, 16, 0) 76%)';
    return (
      <View
        pointerEvents="none"
        style={{
          width,
          height,
          backgroundImage: grad,
        } as ViewStyle}
      />
    );
  }
  const pad = 12;
  const cw = width + pad * 2;
  const ch = height + pad * 2;
  return (
    <Canvas style={{ width: cw, height: ch }} pointerEvents="none">
      <Oval
        x={pad}
        y={pad}
        width={width}
        height={height}
        color={night ? 'rgba(4, 7, 15, 0.48)' : 'rgba(48, 28, 12, 0.28)'}
      >
        <BlurMask blur={9} style="normal" />
      </Oval>
    </Canvas>
  );
}

export interface PlushMongmangiProps {
  pose?: PlushPoseId;
  size?: number;
  /** 쓰다듬기·간식 등 바운스 트리거 키(바뀔 때마다 3단계 플러시 스프링) */
  bounceKey?: number;
  /** 고요한 호흡 모션 ON/OFF */
  breathing?: boolean;
  /** 밤 모드 은은한 Skia 달빛 후광 & 5.6초 깊은 수면 호흡 */
  nightGlow?: boolean;
  /** 접지 그림자(AO) 표시 여부(기본 true) */
  groundShadow?: boolean;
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
  groundShadow = true,
  mourn = false,
  accessibilityLabel,
  testID = 'plush-mongmangi',
  style,
}: PlushMongmangiProps) {
  const reducedMotion = useReduceMotion();
  const breath = useSharedValue(0);
  const hop = useSharedValue(0);
  const scaleXVal = useSharedValue(1);
  const scaleYVal = useSharedValue(1);
  const tiltDeg = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion || !breathing || mourn) {
      cancelAnimation(breath);
      breath.value = 0;
      return;
    }
    const halfDuration = nightGlow ? 2800 : 1900;
    breath.value = withRepeat(
      withSequence(
        withTiming(1, { duration: halfDuration, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: halfDuration, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(breath);
    };
  }, [reducedMotion, breathing, mourn, nightGlow, breath]);

  useEffect(() => {
    if (bounceKey <= 0 || reducedMotion || mourn) return;
    // Phase A (눌림 95ms) → Phase B (보들 반동) → Phase C (안착)
    hop.value = withSequence(
      withTiming(4, { duration: 95, easing: Easing.out(Easing.quad) }),
      withSpring(-8, { damping: 11, stiffness: 300, mass: 0.85 }),
      withSpring(0, { damping: 15, stiffness: 210, mass: 0.9 }),
    );
    scaleYVal.value = withSequence(
      withTiming(0.91, { duration: 95, easing: Easing.out(Easing.quad) }),
      withSpring(1.04, { damping: 11, stiffness: 300, mass: 0.85 }),
      withSpring(1, { damping: 15, stiffness: 210, mass: 0.9 }),
    );
    scaleXVal.value = withSequence(
      withTiming(1.07, { duration: 95, easing: Easing.out(Easing.quad) }),
      withSpring(0.97, { damping: 11, stiffness: 300, mass: 0.85 }),
      withSpring(1, { damping: 15, stiffness: 210, mass: 0.9 }),
    );
    tiltDeg.value = withSequence(
      withTiming(-2.2, { duration: 95, easing: Easing.out(Easing.quad) }),
      withSpring(1.8, { damping: 11, stiffness: 300, mass: 0.85 }),
      withSpring(0, { damping: 15, stiffness: 210, mass: 0.9 }),
    );
  }, [bounceKey, reducedMotion, mourn, hop, scaleXVal, scaleYVal, tiltDeg]);

  const animStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return { transform: [{ translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }, { rotate: '0deg' }] };
    }
    const breathY = nightGlow ? -breath.value * 2.2 : -breath.value * 3.2;
    const bScaleX = 1 + breath.value * (nightGlow ? 0.008 : 0.012);
    const bScaleY = 1 + breath.value * (nightGlow ? 0.016 : 0.018);
    return {
      transform: [
        { translateY: breathY + hop.value },
        { scaleX: bScaleX * scaleXVal.value },
        { scaleY: bScaleY * scaleYVal.value },
        { rotate: `${tiltDeg.value}deg` },
      ],
    };
  });

  const shadowStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return { opacity: 1, transform: [{ scaleX: 1 }] };
    }
    const sx = Math.max(0.82, Math.min(1.14, 1 + hop.value * 0.015 - breath.value * 0.025));
    const op = Math.max(0.55, Math.min(1.15, 1 + hop.value * 0.035));
    return { opacity: op, transform: [{ scaleX: sx }] };
  });

  const shadowW = Math.round(size * 0.78);
  const shadowH = Math.max(16, Math.round(size * 0.16));

  return (
    <View
      style={[styles.wrap, { width: size, height: size }, style]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {nightGlow ? <NightRadialGlow size={Math.round(size * 1.42)} variant="plush" /> : null}
      {groundShadow && !mourn ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shadowWrap,
            { bottom: Math.max(0, Math.round(size * 0.02)) },
            shadowStyle,
          ]}
        >
          <SoftGroundShadow width={shadowW} height={shadowH} night={nightGlow} />
        </Animated.View>
      ) : null}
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
  groundShadow?: boolean;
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
  groundShadow = true,
  accessibilityLabel,
  testID,
  style,
}: MungsilFriendPlushProps) {
  const reducedMotion = useReduceMotion();
  const safeX = safeFriendScaleX(friendId, scaleX);
  const floatY = useSharedValue(0);
  const pop = useSharedValue(0);
  const tilt = useSharedValue(0);
  const squishY = useSharedValue(1);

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
    if (friendId === 'poksom') {
      // 폭솜: 왼쪽 접힌 귀 강조 갸우뚱 (scaleX >= 0 불변)
      pop.value = withSequence(
        withSpring(-6, { damping: 13, stiffness: 240, mass: 0.9 }),
        withSpring(0, { damping: 14, stiffness: 220, mass: 0.9 }),
      );
      tilt.value = withSequence(
        withTiming(-2.5, { duration: 110, easing: Easing.out(Easing.quad) }),
        withSpring(1.5, { damping: 13, stiffness: 240, mass: 0.9 }),
        withSpring(0, { damping: 15, stiffness: 210, mass: 0.9 }),
      );
    } else if (friendId === 'jolgu') {
      // 졸구: 느긋한 좌우 흔들림
      tilt.value = withSequence(
        withSpring(-3, { damping: 16, stiffness: 150, mass: 1.15 }),
        withSpring(3, { damping: 16, stiffness: 150, mass: 1.15 }),
        withSpring(0, { damping: 16, stiffness: 160, mass: 1.1 }),
      );
    } else if (friendId === 'ppogwin') {
      // 뽀귄: 딱 떨어지는 배달 점프
      pop.value = withSequence(
        withSpring(-9, { damping: 12, stiffness: 310, mass: 0.8 }),
        withSpring(0, { damping: 13, stiffness: 260, mass: 0.85 }),
      );
    } else {
      // 도톨령: 둥근 포근 안착
      squishY.value = withSequence(
        withTiming(0.93, { duration: 95, easing: Easing.out(Easing.quad) }),
        withSpring(1.03, { damping: 14, stiffness: 220, mass: 1.0 }),
        withSpring(1, { damping: 15, stiffness: 210, mass: 1.0 }),
      );
    }
  }, [bounceKey, reducedMotion, friendId, pop, tilt, squishY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: reducedMotion ? 0 : floatY.value + pop.value },
      { scaleX: safeX },
      { scaleY: reducedMotion ? 1 : squishY.value },
      { rotate: reducedMotion ? '0deg' : `${tilt.value}deg` },
    ],
  }));

  const shadowStyle = useAnimatedStyle(() => {
    if (reducedMotion) return { opacity: 1, transform: [{ scaleX: 1 }] };
    const lift = floatY.value + pop.value;
    const sx = Math.max(0.82, Math.min(1.08, 1 + lift * 0.018));
    return { opacity: Math.max(0.55, 1 + lift * 0.03), transform: [{ scaleX: sx }] };
  });

  const src = getFriendPoseSource(friendId, variant);
  const shadowW = Math.round(size * 0.72);
  const shadowH = Math.max(12, Math.round(size * 0.16));

  return (
    <View
      style={[styles.wrap, { width: size, height: size }, style]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      testID={testID ?? `mungsil-friend-${friendId}`}
    >
      {groundShadow && size >= 64 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shadowWrap,
            { bottom: Math.max(0, Math.round(size * 0.01)) },
            shadowStyle,
          ]}
        >
          <SoftGroundShadow width={shadowW} height={shadowH} />
        </Animated.View>
      ) : null}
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
  shadowWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
