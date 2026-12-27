// 무밴딩 밤 달빛 글로우 & 진성 초승달 벡터 공용 컴포넌트.
// - iOS/Android 네이티브: @shopify/react-native-skia RadialGradient + BlurMask로 4단계 밴딩 0% 및 진성 초승달 Path 렌더.
// - 웹: 기존 CSS radial-gradient와 투명 내부 섀도우 초승달을 사용해 WebGL 컨텍스트 낭비 없이 글로우 침범 0% 구현.
import { BlurMask, Canvas, Circle, Path, RadialGradient, vec } from '@shopify/react-native-skia';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';

const CRESCENT_SVG_PATH =
  'M 18.5 3.2 A 13 13 0 1 0 28.6 19.6 A 10.6 10.6 0 1 1 18.5 3.2 Z';

export interface NightRadialGlowProps {
  size: number;
  variant?: 'plush' | 'lantern' | 'moon';
  style?: ViewStyle;
}

const GLOW_COLORS: Record<'plush' | 'lantern' | 'moon', readonly [string, string, string, string]> = {
  plush: [
    'rgba(244, 212, 152, 0.26)',
    'rgba(214, 178, 108, 0.13)',
    'rgba(201, 164, 92, 0.04)',
    'rgba(201, 164, 92, 0)',
  ],
  lantern: [
    'rgba(252, 212, 128, 0.34)',
    'rgba(244, 198, 114, 0.16)',
    'rgba(244, 198, 114, 0.04)',
    'rgba(244, 198, 114, 0)',
  ],
  moon: [
    'rgba(246, 223, 159, 0.22)',
    'rgba(243, 216, 153, 0.1)',
    'rgba(243, 216, 153, 0.025)',
    'rgba(243, 216, 153, 0)',
  ],
};

const WEB_GRADIENTS: Record<'plush' | 'lantern' | 'moon', string> = {
  plush:
    'radial-gradient(circle at 50% 51%, rgba(244, 212, 152, 0.26) 0%, rgba(214, 178, 108, 0.13) 34%, rgba(201, 164, 92, 0.04) 62%, rgba(201, 164, 92, 0) 78%)',
  lantern:
    'radial-gradient(circle at 50% 48%, rgba(252, 212, 128, 0.34) 0%, rgba(244, 198, 114, 0.16) 36%, rgba(244, 198, 114, 0.04) 60%, rgba(244, 198, 114, 0) 76%)',
  moon:
    'radial-gradient(circle at 46% 46%, rgba(246, 223, 159, 0.22) 0%, rgba(243, 216, 153, 0.1) 38%, rgba(243, 216, 153, 0.025) 64%, rgba(243, 216, 153, 0) 76%)',
};

export function NightRadialGlow({ size, variant = 'plush', style }: NightRadialGlowProps) {
  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents="none"
        style={[
          styles.abs,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundImage: WEB_GRADIENTS[variant],
          } as ViewStyle,
          style,
        ]}
      />
    );
  }

  const colors = GLOW_COLORS[variant];
  const r = size * 0.44;
  return (
    <View pointerEvents="none" style={[styles.abs, { width: size, height: size }, style]}>
      <Canvas style={{ width: size, height: size }}>
        <Circle cx={size / 2} cy={size / 2} r={r}>
          <RadialGradient
            c={vec(size / 2, size * 0.51)}
            r={r}
            colors={[colors[0], colors[1], colors[2], colors[3]]}
            positions={[0, 0.34, 0.62, 1]}
          />
          <BlurMask blur={16} style="normal" />
        </Circle>
      </Canvas>
    </View>
  );
}

export function NightCrescentMoon({
  size = 32,
  color = '#F6DF9F',
  style,
}: {
  size?: number;
  color?: string;
  style?: ViewStyle;
}) {
  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents="none"
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: 'transparent',
            boxShadow: `inset ${Math.round(size * 0.3)}px -${Math.round(size * 0.1)}px 0 0 ${color}`,
            transform: [{ rotate: '-18deg' }],
          } as ViewStyle,
          style,
        ]}
      />
    );
  }

  const scale = size / 32;
  return (
    <View pointerEvents="none" style={[{ width: size, height: size }, style]}>
      <Canvas style={{ width: size, height: size }}>
        <Path
          path={CRESCENT_SVG_PATH}
          color={color}
          transform={[{ scale }]}
        />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
});
