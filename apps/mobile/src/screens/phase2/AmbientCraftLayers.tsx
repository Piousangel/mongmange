// Phase 2 딥 크래프트 살아있는 환경 미세 모션("화로 효과") · 아날로그 한지 깊이감 · 촉감 주홍 낙관 공통 레이어.
// - React Native 기본 Animated(useNativeDriver: true) + render/reduceMotion 단일 진실원천(OS 동작 줄이기 + ?rm=1) 자동 존중.
// - 0-누끼 · 0px 캐릭터/두루마리 가림: 780×1688 원화 실측 좌표(mapArtPointToCoverViewport) 기반으로
//   소반 찻잔 위 찻김, 창호지 마당 햇살 티끌, 호롱불 촛불 숨결, 벼루 3중 수채 먹번짐, 창호지 빗방울/바람결만 배치한다.
// - 글래스모피즘/네온/두꺼운 검은 보더 0%: 이중 먹선 + 안쪽 따뜻한 한지 하이라이트 + 미세 종이 그림자만 사용한다.
import { useEffect, useRef, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { NightAmbientId } from '../../raising';
import { DiurnalAtmosphereBreathLayer } from '../../raising/LivingStagingOverlay';
import { useReduceMotion } from '../../render/reduceMotion';
import { KText, SERIF, track } from '../../ui/type';
import { PHASE2_PALETTE, mapArtPointToCoverViewport, type ArtPointPx } from './phase2Assets';
import { phase2Sensory } from './phase2Sensory';

/** 780×1688 원화 기준 환경 모션 앵커 좌표(캐릭터 얼굴/몸통/두루마리 0px 가림 실측 정본) */
export const MARU_STEAM_ART_POINTS: readonly ArtPointPx[] = [
  { cxPx: 336, cyPx: 1018 },
  { cxPx: 378, cyPx: 1002 },
];

export const MARU_SUNLIGHT_MOTE_ART_POINTS: readonly ArtPointPx[] = [
  { cxPx: 542, cyPx: 486 },
  { cxPx: 604, cyPx: 534 },
];

export const NIGHT_LANTERN_ART_POINTS: Readonly<Record<'ritual' | 'slumber', ArtPointPx>> = {
  ritual: { cxPx: 184, cyPx: 576 },
  slumber: { cxPx: 140, cyPx: 868 },
};

/** 달빛 휴식 창호지 상단(y: 468..668, 몽망이/두루마리 y>=810과 0px 겹침) */
export const SLUMBER_SHOJI_RAIN_ART_POINTS: readonly ArtPointPx[] = [
  { cxPx: 312, cyPx: 500 },
  { cxPx: 396, cyPx: 590 },
  { cxPx: 586, cyPx: 486 },
  { cxPx: 682, cyPx: 578 },
];

export const SLUMBER_SHOJI_WIND_ART_POINTS: readonly ArtPointPx[] = [
  { cxPx: 356, cyPx: 544 },
  { cxPx: 626, cyPx: 618 },
];

/** 아날로그 한지 깊이감 공통 스타일 토큰(이중 먹선 + 안쪽 따뜻한 하이라이트 + 미세 종이 그림자 · 글래스모피즘 0%) */
export const HANJI_DEPTH_STYLES = StyleSheet.create({
  ribbonOuter: {
    shadowColor: '#2B2219',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  dockOuter: {
    shadowColor: '#2B2219',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 7,
    elevation: 2,
  },
  innerHighlight: {
    borderTopColor: 'rgba(255, 252, 245, 0.78)',
    backgroundColor: 'rgba(255, 252, 246, 0.22)',
  },
  speechElevation: {
    shadowColor: '#2B2219',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 5,
    elevation: 2,
  },
});

/** 앱 전역 reduceMotion 브릿지(render/reduceMotion.ts) 실시간 동기 훅 */
export function useCraftReduceMotion(override?: boolean): boolean {
  const systemReduced = useReduceMotion();
  return override ?? systemReduced;
}

function createAnimatedVal(initial: number): Animated.Value | null {
  if (typeof Animated?.Value !== 'function') return null;
  return new Animated.Value(initial);
}

/** 1) 낮 마루(MaruHomeView) 화로 효과: 소반 찻김 2가닥(4.4s 호흡) + 열린 마당 햇살 꽃잎 티끌 2개(0px 캐릭터 가림) */
export interface MaruAmbientCraftLayerProps {
  readonly viewportW: number;
  readonly viewportH: number;
  readonly quiet?: boolean;
  readonly reduceMotionOverride?: boolean;
}

export function MaruAmbientCraftLayer({
  viewportW,
  viewportH,
  quiet = false,
  reduceMotionOverride,
}: MaruAmbientCraftLayerProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const steamA = useRef<Animated.Value | null>(createAnimatedVal(0));
  const steamB = useRef<Animated.Value | null>(createAnimatedVal(0));
  const moteA = useRef<Animated.Value | null>(createAnimatedVal(0));
  const moteB = useRef<Animated.Value | null>(createAnimatedVal(0));

  useEffect(() => {
    const a = steamA.current;
    const b = steamB.current;
    const ma = moteA.current;
    const mb = moteB.current;
    if (reduced || !a || !b || !ma || !mb || typeof Animated?.loop !== 'function') {
      a?.setValue(0.35);
      b?.setValue(0.2);
      ma?.setValue(0.4);
      mb?.setValue(0.5);
      return () => undefined;
    }

    const easeInOut = Easing?.inOut ? Easing.inOut(Easing.sin) : undefined;
    const makeBreath = (val: Animated.Value, durationMs: number, delayMs: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delayMs),
          Animated.timing(val, {
            toValue: 1,
            duration: durationMs / 2,
            easing: easeInOut,
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: durationMs / 2,
            easing: easeInOut,
            useNativeDriver: true,
          }),
        ]),
      );

    const anims = [
      makeBreath(a, 4400, 0),
      makeBreath(b, 4400, 1400),
      makeBreath(ma, 5600, 300),
      makeBreath(mb, 6400, 1900),
    ];
    for (const anim of anims) anim.start();
    return () => {
      for (const anim of anims) anim.stop();
    };
  }, [reduced]);

  const steam1Pt = mapArtPointToCoverViewport(MARU_STEAM_ART_POINTS[0]!, viewportW, viewportH);
  const steam2Pt = mapArtPointToCoverViewport(MARU_STEAM_ART_POINTS[1]!, viewportW, viewportH);
  const mote1Pt = mapArtPointToCoverViewport(MARU_SUNLIGHT_MOTE_ART_POINTS[0]!, viewportW, viewportH);
  const mote2Pt = mapArtPointToCoverViewport(MARU_SUNLIGHT_MOTE_ART_POINTS[1]!, viewportW, viewportH);

  const AnimView = Animated?.View ?? View;

  const steam1Style =
    !reduced && steamA.current
      ? {
          opacity: steamA.current.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.32] }),
          transform: [
            { translateY: steamA.current.interpolate({ inputRange: [0, 1], outputRange: [3, -12] }) },
            { translateX: steamA.current.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 2.5, -1] }) },
            { scaleY: steamA.current.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] }) },
          ],
        }
      : { opacity: 0.16 };

  const steam2Style =
    !reduced && steamB.current
      ? {
          opacity: steamB.current.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.28] }),
          transform: [
            { translateY: steamB.current.interpolate({ inputRange: [0, 1], outputRange: [2, -11] }) },
            { translateX: steamB.current.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -2, 1.5] }) },
            { scaleY: steamB.current.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.1] }) },
          ],
        }
      : { opacity: 0.14 };

  const mote1Style =
    !reduced && moteA.current
      ? {
          opacity: moteA.current.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.14, 0.52, 0.18] }),
          transform: [
            { translateY: moteA.current.interpolate({ inputRange: [0, 1], outputRange: [-6, 10] }) },
            { translateX: moteA.current.interpolate({ inputRange: [0, 1], outputRange: [-4, 7] }) },
          ],
        }
      : { opacity: 0.22 };

  const mote2Style =
    !reduced && moteB.current
      ? {
          opacity: moteB.current.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.12, 0.44, 0.14] }),
          transform: [
            { translateY: moteB.current.interpolate({ inputRange: [0, 1], outputRange: [-4, 11] }) },
            { translateX: moteB.current.interpolate({ inputRange: [0, 1], outputRange: [5, -6] }) },
          ],
        }
      : { opacity: 0.18 };

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="phase2-maru-ambient-layer">
      {/* 소반 찻잔 위 투명 찻김 2가닥 (0.10->0.32, 4.4s 호흡) */}
      <AnimView
        style={[
          styles.teaSteamWisp,
          { left: Math.round(steam1Pt.x - 4), top: Math.round(steam1Pt.y - 26) },
          steam1Style,
        ]}
        testID="phase2-maru-tea-steam-1"
      />
      <AnimView
        style={[
          styles.teaSteamWispShort,
          { left: Math.round(steam2Pt.x - 3), top: Math.round(steam2Pt.y - 22) },
          steam2Style,
        ]}
        testID="phase2-maru-tea-steam-2"
      />

      {/* 열린 창호지 마당 상단 미세 햇살 꽃잎 티끌 2개 (quiet 시 비표시, 캐릭터 0px 가림) */}
      {!quiet && (
        <>
          <AnimView
            style={[
              styles.sunlightMote,
              { left: Math.round(mote1Pt.x - 3), top: Math.round(mote1Pt.y - 3) },
              mote1Style,
            ]}
            testID="phase2-maru-sun-mote-1"
          />
          <AnimView
            style={[
              styles.sunlightMoteSmall,
              { left: Math.round(mote2Pt.x - 2), top: Math.round(mote2Pt.y - 2) },
              mote2Style,
            ]}
            testID="phase2-maru-sun-mote-2"
          />
        </>
      )}
    </View>
  );
}

/** 2) 밤 벼루 · 달빛 휴식 좌측 한지 호롱불 촛불 숨결 글로우 (opacity 0.10->0.24, 3.8s 호흡) */
export interface NightLanternBreathLayerProps {
  readonly variant: 'ritual' | 'slumber';
  readonly viewportW: number;
  readonly viewportH: number;
  readonly quiet?: boolean;
  readonly reduceMotionOverride?: boolean;
}

export function NightLanternBreathLayer({
  variant,
  viewportW,
  viewportH,
  quiet = false,
  reduceMotionOverride,
}: NightLanternBreathLayerProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const pulse = useRef<Animated.Value | null>(createAnimatedVal(0));

  useEffect(() => {
    const p = pulse.current;
    if (reduced || !p || typeof Animated?.loop !== 'function') {
      p?.setValue(0.3);
      return () => undefined;
    }
    const easeInOut = Easing?.inOut ? Easing.inOut(Easing.sin) : undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(p, {
          toValue: 1,
          duration: 1900,
          easing: easeInOut,
          useNativeDriver: true,
        }),
        Animated.timing(p, {
          toValue: 0,
          duration: 1900,
          easing: easeInOut,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [reduced]);

  const pt = mapArtPointToCoverViewport(NIGHT_LANTERN_ART_POINTS[variant], viewportW, viewportH);
  const haloSize = variant === 'ritual' ? 136 : 116;
  const coreSize = variant === 'ritual' ? 74 : 64;
  const AnimView = Animated?.View ?? View;

  const maxOpacity = quiet ? 0.14 : 0.24;
  const minOpacity = quiet ? 0.08 : 0.1;

  const haloStyle =
    !reduced && pulse.current
      ? {
          opacity: pulse.current.interpolate({ inputRange: [0, 1], outputRange: [minOpacity, maxOpacity] }),
          transform: [{ scale: pulse.current.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.05] }) }],
        }
      : { opacity: minOpacity + 0.04 };

  const coreStyle =
    !reduced && pulse.current
      ? {
          opacity: pulse.current.interpolate({
            inputRange: [0, 1],
            outputRange: [minOpacity * 0.9, maxOpacity * 0.92],
          }),
          transform: [{ scale: pulse.current.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.04] }) }],
        }
      : { opacity: minOpacity + 0.02 };

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} testID={`phase2-lantern-breath-${variant}`}>
      <AnimView
        style={[
          styles.lanternHaloOuter,
          {
            left: Math.round(pt.x - haloSize / 2),
            top: Math.round(pt.y - haloSize / 2),
            width: haloSize,
            height: haloSize,
            borderRadius: haloSize / 2,
          },
          haloStyle,
        ]}
      />
      <AnimView
        style={[
          styles.lanternHaloCore,
          {
            left: Math.round(pt.x - coreSize / 2),
            top: Math.round(pt.y - coreSize / 2),
            width: coreSize,
            height: coreSize,
            borderRadius: coreSize / 2,
          },
          coreStyle,
        ]}
      />
    </View>
  );
}

/** 3) Gris 영감 벼루 3중 동심원 수채 먹번짐(Watercolor Ink Bloom) 레이어 */
export interface InkstoneWatercolorBloomLayerProps {
  readonly washRgb: readonly [number, number, number];
  readonly grindStrokes: number;
  readonly bloomPulseKey: number;
  readonly quiet?: boolean;
  readonly reduceMotionOverride?: boolean;
}

export function InkstoneWatercolorBloomLayer({
  washRgb,
  grindStrokes,
  bloomPulseKey,
  quiet = false,
  reduceMotionOverride,
}: InkstoneWatercolorBloomLayerProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const ripple = useRef<Animated.Value | null>(createAnimatedVal(1));
  const tide = useRef<Animated.Value | null>(createAnimatedVal(0));

  useEffect(() => {
    const r = ripple.current;
    if (reduced || !r || bloomPulseKey <= 0 || typeof Animated?.timing !== 'function') {
      r?.setValue(1);
      return () => undefined;
    }
    r.setValue(0);
    const easeOut = Easing?.out ? Easing.out(Easing.cubic) : undefined;
    const anim = Animated.timing(r, {
      toValue: 1,
      duration: 640,
      easing: easeOut,
      useNativeDriver: true,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [bloomPulseKey, reduced]);

  useEffect(() => {
    const td = tide.current;
    if (reduced || quiet || grindStrokes <= 0 || !td || typeof Animated?.loop !== 'function') {
      td?.setValue(0.35);
      return () => undefined;
    }
    const easeInOut = Easing?.inOut ? Easing.inOut(Easing.sin) : undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(td, {
          toValue: 1,
          duration: 2100,
          easing: easeInOut,
          useNativeDriver: true,
        }),
        Animated.timing(td, {
          toValue: 0,
          duration: 2100,
          easing: easeInOut,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [grindStrokes, quiet, reduced]);

  const [r, g, b] = washRgb;
  const AnimView = Animated?.View ?? View;

  const bloomRingStyle =
    !reduced && ripple.current && bloomPulseKey > 0
      ? {
          opacity: ripple.current.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.44, 0.28, 0.08] }),
          transform: [
            { scaleX: ripple.current.interpolate({ inputRange: [0, 1], outputRange: [0.68, 1.14] }) },
            { scaleY: ripple.current.interpolate({ inputRange: [0, 1], outputRange: [0.64, 1.12] }) },
          ],
        }
      : { opacity: bloomPulseKey > 0 ? 0.12 : 0 };

  const gentleTideStyle =
    !reduced && !quiet && tide.current
      ? {
          transform: [{ scale: tide.current.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.03] }) }],
        }
      : undefined;

  return (
    <View pointerEvents="none" style={styles.inkBloomHost} testID="phase2-inkwell-bloom-layer">
      {/* 원석 선택 · 벼루 탭 시 겹쳐 번지는 Gris 수채 동심원 */}
      {bloomPulseKey > 0 && (
        <AnimView
          style={[
            styles.inkBloomWave,
            {
              backgroundColor: `rgba(${r}, ${g}, ${b}, 0.24)`,
              borderColor: `rgba(${r}, ${g}, ${b}, 0.32)`,
            },
            bloomRingStyle,
          ]}
          testID="phase2-inkwell-bloom-wave"
        />
      )}

      {grindStrokes >= 1 && (
        <AnimView
          style={[
            styles.inkWashCore,
            { backgroundColor: `rgba(${r}, ${g}, ${b}, 0.38)` },
            gentleTideStyle,
          ]}
          testID="phase2-inkwell-wash-1"
        />
      )}
      {grindStrokes >= 2 && (
        <AnimView
          style={[
            styles.inkWashMid,
            {
              backgroundColor: `rgba(${r}, ${g}, ${b}, 0.24)`,
              borderColor: `rgba(${r}, ${g}, ${b}, 0.20)`,
            },
            gentleTideStyle,
          ]}
          testID="phase2-inkwell-wash-2"
        />
      )}
      {grindStrokes >= 3 && (
        <AnimView
          style={[
            styles.inkWashOuter,
            {
              backgroundColor: `rgba(${r}, ${g}, ${b}, 0.16)`,
              borderColor: `rgba(${r}, ${g}, ${b}, 0.14)`,
            },
            gentleTideStyle,
          ]}
          testID="phase2-inkwell-wash-3"
        />
      )}
    </View>
  );
}

/** 4) 달빛 휴식(NightHanjiSlumberView) 밤 소리 토글 연동 창호지 환경 리듬(z·z·z 0건 · 캐릭터/두루마리 0px 가림) */
export interface SlumberAtmosphereLayerProps {
  readonly ambientId: NightAmbientId;
  readonly viewportW: number;
  readonly viewportH: number;
  readonly quiet?: boolean;
  readonly reduceMotionOverride?: boolean;
}

export function SlumberAtmosphereLayer({
  ambientId,
  viewportW,
  viewportH,
  quiet = false,
  reduceMotionOverride,
}: SlumberAtmosphereLayerProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const flowA = useRef<Animated.Value | null>(createAnimatedVal(0));
  const flowB = useRef<Animated.Value | null>(createAnimatedVal(0));

  useEffect(() => {
    const a = flowA.current;
    const b = flowB.current;
    if (reduced || quiet || ambientId === 'quiet' || !a || !b || typeof Animated?.loop !== 'function') {
      a?.setValue(0.35);
      b?.setValue(0.5);
      return () => undefined;
    }

    const durationA = ambientId === 'eaves_rain' ? 2400 : 4800;
    const durationB = ambientId === 'eaves_rain' ? 2900 : 5400;
    const easeInOut = Easing?.inOut ? Easing.inOut(Easing.sin) : undefined;

    const animA = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: durationA, easing: easeInOut, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    const animB = Animated.loop(
      Animated.sequence([
        Animated.delay(700),
        Animated.timing(b, { toValue: 1, duration: durationB, easing: easeInOut, useNativeDriver: true }),
        Animated.timing(b, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    animA.start();
    animB.start();
    return () => {
      animA.stop();
      animB.stop();
    };
  }, [ambientId, quiet, reduced]);

  if (quiet || ambientId === 'quiet') {
    return null;
  }

  const AnimView = Animated?.View ?? View;

  if (ambientId === 'eaves_rain') {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="phase2-slumber-rain-layer">
        {SLUMBER_SHOJI_RAIN_ART_POINTS.map((artPt, idx) => {
          const pt = mapArtPointToCoverViewport(artPt, viewportW, viewportH);
          const driver = idx % 2 === 0 ? flowA.current : flowB.current;
          const animStyle =
            !reduced && driver
              ? {
                  opacity: driver.interpolate({
                    inputRange: [0, 0.25, 0.85, 1],
                    outputRange: [0.06, 0.36, 0.24, 0.04],
                  }),
                  transform: [
                    { translateY: driver.interpolate({ inputRange: [0, 1], outputRange: [-10, 26] }) },
                    { translateX: driver.interpolate({ inputRange: [0, 1], outputRange: [2, -4] }) },
                    { rotate: '8deg' },
                  ],
                }
              : { opacity: 0.22, transform: [{ rotate: '8deg' }] };

          return (
            <AnimView
              key={idx}
              style={[
                styles.rainStreak,
                {
                  left: Math.round(pt.x),
                  top: Math.round(pt.y),
                  height: idx % 2 === 0 ? 18 : 14,
                },
                animStyle,
              ]}
              testID={`phase2-slumber-rain-drop-${idx + 1}`}
            />
          );
        })}
      </View>
    );
  }

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="phase2-slumber-wind-layer">
      {SLUMBER_SHOJI_WIND_ART_POINTS.map((artPt, idx) => {
        const pt = mapArtPointToCoverViewport(artPt, viewportW, viewportH);
        const driver = idx === 0 ? flowA.current : flowB.current;
        const animStyle =
          !reduced && driver
            ? {
                opacity: driver.interpolate({
                  inputRange: [0, 0.45, 1],
                  outputRange: [0.08, 0.28, 0.08],
                }),
                transform: [
                  { translateX: driver.interpolate({ inputRange: [0, 1], outputRange: [-14, 18] }) },
                  { translateY: driver.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -3, 1] }) },
                ],
              }
            : { opacity: 0.18 };

        return (
          <AnimView
            key={idx}
            style={[
              styles.windRibbon,
              {
                left: Math.round(pt.x - 28),
                top: Math.round(pt.y),
                width: idx === 0 ? 58 : 48,
              },
              animStyle,
            ]}
            testID={`phase2-slumber-wind-gleam-${idx + 1}`}
          />
        );
      })}
    </View>
  );
}

/** 5) Phase1RaisingShell 자연스러운 220ms 한지 화면 크로스페이드 + 낮->황혼->밤 유기적 빛 전환(reduceMotion 시 즉시 전환) */
export interface HanjiCrossfadeStageProps {
  readonly stageKey: string;
  readonly children: ReactNode;
  readonly diurnalHourOrPhase?: number | string;
  readonly quiet?: boolean;
  readonly reduceMotionOverride?: boolean;
}

export function HanjiCrossfadeStage({
  stageKey,
  children,
  diurnalHourOrPhase,
  quiet = false,
  reduceMotionOverride,
}: HanjiCrossfadeStageProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const opacity = useRef<Animated.Value | null>(createAnimatedVal(1));
  const prevStageRef = useRef<string>(stageKey);

  useEffect(() => {
    const val = opacity.current;
    if (prevStageRef.current === stageKey) {
      return () => undefined;
    }
    prevStageRef.current = stageKey;
    if (reduced || !val || typeof Animated?.timing !== 'function') {
      val?.setValue(1);
      return () => undefined;
    }
    val.setValue(0.82);
    const easeOut = Easing?.out ? Easing.out(Easing.cubic) : undefined;
    const anim = Animated.timing(val, {
      toValue: 1,
      duration: 240,
      easing: easeOut,
      useNativeDriver: true,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [stageKey, reduced]);

  const AnimView = Animated?.View ?? View;

  return (
    <AnimView
      style={[styles.crossfadeFill, !reduced && opacity.current ? { opacity: opacity.current } : null]}
      testID="phase2-hanji-crossfade-stage"
    >
      {children}
      {diurnalHourOrPhase !== undefined && (
        <DiurnalAtmosphereBreathLayer
          hourOrPhase={diurnalHourOrPhase}
          quiet={quiet}
          reduceMotion={reduced}
        />
      )}
    </AnimView>
  );
}

export { DiurnalAtmosphereBreathLayer };

/** 6) 공통 촉감 주홍 낙관 프레스 버튼(scale 1.0 -> 0.94 -> 1.0 · >= 48×48px 보장 · quiet 시 음소거) */
export interface VermilionSealButtonProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly accessibilityLabel: string;
  readonly testID?: string;
  readonly size?: number;
  readonly fontSize?: number;
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly skipSensory?: boolean;
  readonly reduceMotionOverride?: boolean;
  readonly style?: StyleProp<ViewStyle>;
}

export function VermilionSealButton({
  label,
  onPress,
  accessibilityLabel,
  testID,
  size = 48,
  fontSize = 13,
  quiet = false,
  audioEnabled = true,
  hapticsEnabled = true,
  skipSensory = false,
  reduceMotionOverride,
  style,
}: VermilionSealButtonProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const scale = useRef<Animated.Value | null>(createAnimatedVal(1));
  const safeSize = Math.max(48, Math.round(size));

  const animateTo = (target: number) => {
    const s = scale.current;
    if (reduced || !s || typeof Animated?.spring !== 'function') {
      s?.setValue(1);
      return;
    }
    Animated.spring(s, {
      toValue: target,
      friction: 7,
      tension: 260,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    if (!skipSensory) {
      phase2Sensory.triggerSensory('seal_stamp', { quiet, audioEnabled, hapticsEnabled });
    }
    onPress();
  };

  const AnimView = Animated?.View ?? View;

  return (
    <AnimView
      style={[
        styles.sealAnimWrap,
        !reduced && scale.current ? { transform: [{ scale: scale.current }] } : null,
        style,
      ]}
    >
      <Pressable
        onPress={handlePress}
        onPressIn={() => animateTo(0.94)}
        onPressOut={() => animateTo(1)}
        style={[styles.sealBtn, { width: safeSize, height: safeSize }]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
      >
        <View style={styles.sealInnerBorder}>
          <KText
            style={[styles.sealText, { fontSize, letterSpacing: track.serif(fontSize) }]}
            serif="title"
          >
            {label}
          </KText>
        </View>
      </Pressable>
    </AnimView>
  );
}

const styles = StyleSheet.create({
  crossfadeFill: {
    flex: 1,
  },
  teaSteamWisp: {
    position: 'absolute',
    width: 7,
    height: 26,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 252, 244, 0.85)',
  },
  teaSteamWispShort: {
    position: 'absolute',
    width: 6,
    height: 21,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 252, 244, 0.8)',
  },
  sunlightMote: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(250, 218, 202, 0.82)',
  },
  sunlightMoteSmall: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 244, 218, 0.85)',
  },
  lanternHaloOuter: {
    position: 'absolute',
    backgroundColor: 'rgba(248, 198, 118, 0.78)',
  },
  lanternHaloCore: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 232, 168, 0.72)',
  },
  inkBloomHost: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inkBloomWave: {
    position: 'absolute',
    width: 94,
    height: 44,
    borderRadius: 46,
    borderWidth: 1,
  },
  inkWashCore: {
    position: 'absolute',
    width: 44,
    height: 24,
    borderRadius: 22,
  },
  inkWashMid: {
    position: 'absolute',
    width: 74,
    height: 36,
    borderRadius: 36,
    borderWidth: StyleSheet.hairlineWidth,
  },
  inkWashOuter: {
    position: 'absolute',
    width: 98,
    height: 47,
    borderRadius: 49,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rainStreak: {
    position: 'absolute',
    width: 1.5,
    borderRadius: 1,
    backgroundColor: 'rgba(220, 232, 242, 0.82)',
  },
  windRibbon: {
    position: 'absolute',
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'rgba(224, 236, 232, 0.72)',
  },
  sealAnimWrap: {
    flexShrink: 0,
  },
  sealBtn: {
    backgroundColor: PHASE2_PALETTE.seal,
    borderRadius: 4,
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#5C1B12',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  sealInnerBorder: {
    width: '100%',
    height: '100%',
    borderRadius: 2,
    borderWidth: 1,
    borderColor: PHASE2_PALETTE.sealBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sealText: {
    fontFamily: SERIF,
    fontWeight: '700',
    color: PHASE2_PALETTE.sealText,
  },
});
