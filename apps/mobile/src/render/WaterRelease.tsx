// V8 연적 풀림(concept-review 5절): 물이 오늘의 말을 풀어 수면 무늬가 된다(2초 안팎). 그 끝에서 재운다.
// 글자는 그리지 않는다(쓴 글자 저장 0, R1) — 먹 자국 몇 점이 흐려지고 같은 자리에서 수면 고리가 번진다. 연적은 지우개가 아니다: 말을 없애는 그림이 아니라 풀어 보내는 그림.
// 모션 줄이기판(motion 'fade')은 자국이 페이드만 하고 고리·이동이 없다. 몸·모양은 건드리지 않는다(몸 위가 아니라 화면 위 얇은 층, 터치 통과).
import { Canvas, Circle, Group } from '@shopify/react-native-skia';
import { PALETTE } from '@mong/core';
import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { RELEASE_MS, releaseFrame, releaseMarksOf } from '../game/v3Flow';
import { clock } from './clock';

const RING_RATIOS = [0.5, 0.8, 1.1] as const;

export function WaterRelease({ strokeId, motion }: { strokeId: string; motion: 'water' | 'fade' }) {
  const { width, height } = useWindowDimensions();
  const startedAt = useSharedValue(clock.value);
  const marks = useMemo(() => releaseMarksOf(strokeId), [strokeId]);
  const frame = useDerivedValue(() => releaseFrame(Math.min(RELEASE_MS, clock.value - startedAt.value), motion));
  const markOpacity = useDerivedValue(() => frame.value.mark * 0.5);
  const maxR = Math.min(width, height) * 0.34;
  const cx = width / 2;
  const cy = height * 0.46;
  const unit = Math.min(width, height);
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none" testID="v3-water-release" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Group opacity={markOpacity}>
        {marks.map((m, i) => (
          <Circle key={i} cx={m.x * width} cy={cy + (m.y - 0.5) * height} r={m.r * unit} color={PALETTE.day.text} />
        ))}
      </Group>
      {motion === 'water' &&
        RING_RATIOS.map((k, i) => <Ring key={i} cx={cx} cy={cy} maxR={maxR * k} frame={frame} fade={1 - i * 0.28} />)}
    </Canvas>
  );
}

function Ring({ cx, cy, maxR, frame, fade }: { cx: number; cy: number; maxR: number; frame: { value: { ring: number; ringAlpha: number } }; fade: number }) {
  const r = useDerivedValue(() => 4 + frame.value.ring * maxR);
  const opacity = useDerivedValue(() => frame.value.ringAlpha * fade);
  return <Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={1.2} color={PALETTE.day.textSub} opacity={opacity} />;
}
