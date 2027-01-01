// Phase 2 딥 크래프트 살아있는 환경 미세 모션("화로 효과") · 아날로그 한지 깊이감 · 촉감 주홍 낙관 공통 레이어.
// - MIDS v1.0 SSOT 토큰(MIDS_COLORS · MIDS_ELEVATION · MIDS_DURATIONS · MIDS_SPRINGS · formatMidsRgba) 100% 정합.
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
import {
  MIDS_COLORS,
  MIDS_COMPONENT_STATES,
  MIDS_DURATIONS,
  MIDS_ELEVATION,
  MIDS_ELEVATION_BY_THEME,
  MIDS_RADIUS,
  MIDS_SPACING,
  formatMidsRgba,
  getMidsTheme,
  resolveMidsEasingFn,
  toMidsAnimatedSpringConfig,
  type MidsThemeMode,
} from '../../design-system';
import type { ManualWeatherMood, NightAmbientId } from '../../raising';
import { DiurnalAtmosphereBreathLayer } from '../../raising/LivingStagingOverlay';
import { useReduceMotion } from '../../render/reduceMotion';
import { KText, SERIF, track } from '../../ui/type';
import { mapArtPointToCoverViewport, type ArtPointPx } from './phase2Assets';
import { phase2Sensory } from './phase2Sensory';

const LIGHT_COLORS = MIDS_COLORS.light;

/** 780×1688 원화 기준 환경 모션 앵커 좌표(캐릭터 얼굴/몸통/두루마리 0px 가림 실측 정본) */
export const MARU_STEAM_ART_POINTS: readonly ArtPointPx[] = [
  { cxPx: 336, cyPx: 1018 },
  { cxPx: 378, cyPx: 1002 },
];

export const MARU_SUNLIGHT_MOTE_ART_POINTS: readonly ArtPointPx[] = [
  { cxPx: 542, cyPx: 486 },
  { cxPx: 604, cyPx: 534 },
];

// [Wave 3.5A] Clear-day sunlit courtyard motes confined strictly inside open shoji aperture (cxPx 364..662, cyPx 282..534; 0px character occlusion)
export const MARU_WEATHER_CLEAR_ART_POINTS: readonly ArtPointPx[] = [
  ...MARU_SUNLIGHT_MOTE_ART_POINTS,
  { cxPx: 364, cyPx: 304 },
  { cxPx: 418, cyPx: 376 },
  { cxPx: 456, cyPx: 282 },
  { cxPx: 492, cyPx: 428 },
  { cxPx: 528, cyPx: 324 },
  { cxPx: 574, cyPx: 398 },
  { cxPx: 632, cyPx: 316 },
  { cxPx: 662, cyPx: 452 },
];

// [Round 3 H-3] Strictly below wooden shoji lintel (cyPx >= 448..582, cxPx 336..668; 0px indoor wall/lintel spill)
export const MARU_WEATHER_RAIN_ART_POINTS: readonly ArtPointPx[] = [
  { cxPx: 340, cyPx: 452 },
  { cxPx: 368, cyPx: 492 },
  { cxPx: 394, cyPx: 460 },
  { cxPx: 418, cyPx: 526 },
  { cxPx: 442, cyPx: 468 },
  { cxPx: 468, cyPx: 544 },
  { cxPx: 492, cyPx: 454 },
  { cxPx: 514, cyPx: 508 },
  { cxPx: 538, cyPx: 464 },
  { cxPx: 558, cyPx: 552 },
  { cxPx: 582, cyPx: 458 },
  { cxPx: 604, cyPx: 518 },
  { cxPx: 626, cyPx: 476 },
  { cxPx: 648, cyPx: 560 },
  { cxPx: 666, cyPx: 462 },
  { cxPx: 486, cyPx: 576 },
];

export const MARU_WEATHER_SNOW_ART_POINTS: readonly ArtPointPx[] = [
  { cxPx: 342, cyPx: 456 },
  { cxPx: 374, cyPx: 504 },
  { cxPx: 406, cyPx: 466 },
  { cxPx: 432, cyPx: 534 },
  { cxPx: 458, cyPx: 472 },
  { cxPx: 486, cyPx: 550 },
  { cxPx: 512, cyPx: 460 },
  { cxPx: 548, cyPx: 524 },
  { cxPx: 576, cyPx: 468 },
  { cxPx: 608, cyPx: 538 },
  { cxPx: 634, cyPx: 484 },
  { cxPx: 658, cyPx: 556 },
  { cxPx: 466, cyPx: 578 },
  { cxPx: 668, cyPx: 498 },
];

// [Wave 3.5A R2 M-3] Layered dawn mist ribbons strictly centered inside open shoji courtyard (cxPx 472..584, 0dp left indoor wall spill)
export const MARU_WEATHER_MIST_ART_POINTS: readonly ArtPointPx[] = [
  { cxPx: 472, cyPx: 304 },
  { cxPx: 536, cyPx: 362 },
  { cxPx: 584, cyPx: 318 },
  { cxPx: 486, cyPx: 446 },
  { cxPx: 558, cyPx: 498 },
  { cxPx: 524, cyPx: 548 },
];

// [Wave 3.5A R2 M-3] Bamboo-ward wind strokes & drifting leaves strictly inside open courtyard (cxPx 448..638, 0dp left indoor wall spill)
export const MARU_WEATHER_WIND_ART_POINTS: readonly ArtPointPx[] = [
  { cxPx: 448, cyPx: 296 },
  { cxPx: 472, cyPx: 348 },
  { cxPx: 534, cyPx: 284 },
  { cxPx: 604, cyPx: 352 },
  { cxPx: 462, cyPx: 442 },
  { cxPx: 518, cyPx: 488 },
  { cxPx: 596, cyPx: 432 },
  { cxPx: 638, cyPx: 536 },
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

/** 아날로그 한지 깊이감 테마별 스타일 토큰(Light Hanji / Dark Night Ink 양방향 정합 · 글래스모피즘 0%) */
const HANJI_DEPTH_STYLES_BY_THEME = {
  light: StyleSheet.create({
    ribbonOuter: {
      ...MIDS_ELEVATION_BY_THEME.light.paper,
    },
    dockOuter: {
      ...MIDS_ELEVATION_BY_THEME.light.dock,
    },
    innerHighlight: {
      borderTopColor: MIDS_COLORS.light.border.innerHighlightTop.hex,
      backgroundColor: MIDS_COLORS.light.surface.innerHighlight.hex,
    },
    speechElevation: {
      ...MIDS_ELEVATION_BY_THEME.light.speech,
    },
  }),
  dark: StyleSheet.create({
    ribbonOuter: {
      ...MIDS_ELEVATION_BY_THEME.dark.paper,
    },
    dockOuter: {
      ...MIDS_ELEVATION_BY_THEME.dark.dock,
    },
    innerHighlight: {
      borderTopColor: MIDS_COLORS.dark.border.innerHighlightTop.hex,
      backgroundColor: MIDS_COLORS.dark.surface.innerHighlight.hex,
    },
    speechElevation: {
      ...MIDS_ELEVATION_BY_THEME.dark.speech,
    },
  }),
} as const;

export function getHanjiDepthStyles(mode: MidsThemeMode = 'light') {
  return mode === 'dark' ? HANJI_DEPTH_STYLES_BY_THEME.dark : HANJI_DEPTH_STYLES_BY_THEME.light;
}

/** 하위 호환 기본 Light Hanji 깊이감 스타일 */
export const HANJI_DEPTH_STYLES = HANJI_DEPTH_STYLES_BY_THEME.light;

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
  readonly weatherMood?: ManualWeatherMood;
  readonly quiet?: boolean;
  readonly reduceMotionOverride?: boolean;
  readonly themeMode?: MidsThemeMode;
}

export function MaruAmbientCraftLayer({
  viewportW,
  viewportH,
  weatherMood = 'clear',
  quiet = false,
  reduceMotionOverride,
  themeMode = 'light',
}: MaruAmbientCraftLayerProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const ambientColors = getMidsTheme(themeMode).colors.ambient;
  const steamA = useRef<Animated.Value | null>(createAnimatedVal(0));
  const steamB = useRef<Animated.Value | null>(createAnimatedVal(0));
  const moteA = useRef<Animated.Value | null>(createAnimatedVal(0));
  const moteB = useRef<Animated.Value | null>(createAnimatedVal(0));

  useEffect(() => {
    const a = steamA.current;
    const b = steamB.current;
    const ma = moteA.current;
    const mb = moteB.current;
    if (reduced || quiet || !a || !b || !ma || !mb || typeof Animated?.loop !== 'function') {
      a?.setValue(0.35);
      b?.setValue(0.2);
      ma?.setValue(0.4);
      mb?.setValue(0.5);
      return () => undefined;
    }

    const easeInOut = resolveMidsEasingFn('breathInOut', Easing);
    const makeBreath = (val: Animated.Value, halfDurationMs: number, delayMs: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delayMs),
          Animated.timing(val, {
            toValue: 1,
            duration: halfDurationMs,
            easing: easeInOut,
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: halfDurationMs,
            easing: easeInOut,
            useNativeDriver: true,
          }),
        ]),
      );

    const anims = [
      makeBreath(a, MIDS_DURATIONS.steamHalf, MIDS_DURATIONS.instant),
      makeBreath(b, MIDS_DURATIONS.steamHalf, MIDS_DURATIONS.steamDelay),
      makeBreath(ma, MIDS_DURATIONS.moteHalfA, MIDS_DURATIONS.moteDelayA),
      makeBreath(mb, MIDS_DURATIONS.moteHalfB, MIDS_DURATIONS.moteDelayB),
    ];
    for (const anim of anims) anim.start();
    return () => {
      for (const anim of anims) anim.stop();
    };
  }, [reduced, quiet]);

  const steam1Pt = mapArtPointToCoverViewport(MARU_STEAM_ART_POINTS[0]!, viewportW, viewportH);
  const steam2Pt = mapArtPointToCoverViewport(MARU_STEAM_ART_POINTS[1]!, viewportW, viewportH);
  const shojiLeftPx = Math.max(
    0,
    Math.round(mapArtPointToCoverViewport({ cxPx: 332, cyPx: 442 }, viewportW, viewportH).x),
  );
  const shojiRightPx = Math.min(
    viewportW,
    Math.round(mapArtPointToCoverViewport({ cxPx: 682, cyPx: 442 }, viewportW, viewportH).x),
  );
  const shojiTopPx = Math.max(
    0,
    Math.round(mapArtPointToCoverViewport({ cxPx: 500, cyPx: 442 }, viewportW, viewportH).y),
  );
  const shojiWidthPx = Math.max(1, shojiRightPx - shojiLeftPx);

  const AnimView = Animated?.View ?? View;

  const renderEdgeToEdgeVeil = (
    testIdPrefix: string,
    tintHex: string,
    tierOpacities: readonly [number, number, number, number],
  ) => (
    <View pointerEvents="none" style={styles.rainVeilStrip} testID={testIdPrefix}>
      {/* [v3 M3-01/C-2] Seamless 8-step micro-feathered entire-viewport veil (0px shoji lintel horizontal seam) */}
      <View
        style={[
          styles.rainVeilTier,
          { height: '14%', backgroundColor: tintHex, opacity: Number((tierOpacities[0] * 0.36).toFixed(3)) },
        ]}
        testID={`${testIdPrefix}-tier-0`}
      />
      <View
        style={[
          styles.rainVeilTier,
          { height: '26%', backgroundColor: tintHex, opacity: Number((tierOpacities[0] * 0.28).toFixed(3)) },
        ]}
      />
      <View
        style={[
          styles.rainVeilTier,
          { height: '39%', backgroundColor: tintHex, opacity: Number((tierOpacities[1] * 0.28).toFixed(3)) },
        ]}
        testID={`${testIdPrefix}-tier-1`}
      />
      <View
        style={[
          styles.rainVeilTier,
          { height: '53%', backgroundColor: tintHex, opacity: Number((tierOpacities[1] * 0.24).toFixed(3)) },
        ]}
      />
      <View
        style={[
          styles.rainVeilTier,
          { height: '67%', backgroundColor: tintHex, opacity: Number((tierOpacities[2] * 0.24).toFixed(3)) },
        ]}
        testID={`${testIdPrefix}-tier-2`}
      />
      <View
        style={[
          styles.rainVeilTier,
          { height: '81%', backgroundColor: tintHex, opacity: Number((tierOpacities[2] * 0.2).toFixed(3)) },
        ]}
      />
      <View
        style={[
          styles.rainVeilTier,
          { height: '92%', backgroundColor: tintHex, opacity: Number((tierOpacities[3] * 0.22).toFixed(3)) },
        ]}
      />
      <View
        style={[
          styles.rainVeilTier,
          { height: '100%', backgroundColor: tintHex, opacity: Number((tierOpacities[3] * 0.25).toFixed(3)) },
        ]}
        testID={`${testIdPrefix}-tier-3`}
      />
    </View>
  );

  const steam1Style =
    !reduced && !quiet && steamA.current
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
    !reduced && !quiet && steamB.current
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
    !reduced && !quiet && moteA.current
      ? {
          opacity: moteA.current.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.14, 0.52, 0.18] }),
          transform: [
            { translateY: moteA.current.interpolate({ inputRange: [0, 1], outputRange: [-6, 10] }) },
            { translateX: moteA.current.interpolate({ inputRange: [0, 1], outputRange: [-4, 7] }) },
          ],
        }
      : { opacity: 0.22 };

  const mote2Style =
    !reduced && !quiet && moteB.current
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
          {
            left: Math.round(steam1Pt.x - 4),
            top: Math.round(steam1Pt.y - 26),
            backgroundColor: ambientColors.teaSteam.hex,
          },
          steam1Style,
        ]}
        testID="phase2-maru-tea-steam-1"
      />
      <AnimView
        style={[
          styles.teaSteamWispShort,
          {
            left: Math.round(steam2Pt.x - 3),
            top: Math.round(steam2Pt.y - 22),
            backgroundColor: ambientColors.teaSteamSoft.hex,
          },
          steam2Style,
        ]}
        testID="phase2-maru-tea-steam-2"
      />

      {/* 열린 창호지 마당 상단 날씨 연동 미세 자연 결 (quiet 시 비표시, 캐릭터 0px 가림, 전 5날씨 4단 에지투에지 무경계) */}
      {!quiet && weatherMood === 'clear' && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="phase2-maru-weather-clear">
          {renderEdgeToEdgeVeil('phase2-maru-clear-veil', ambientColors.sunlightVeil.hex, [0.28, 0.21, 0.14, 0.08])}
          {MARU_WEATHER_CLEAR_ART_POINTS.map((artPt, idx) => {
            const pt = mapArtPointToCoverViewport(artPt, viewportW, viewportH);
            const sizeVariant = idx % 3;
            const moteStyle = idx % 2 === 0 ? mote1Style : mote2Style;
            const offset = sizeVariant === 0 ? 4 : sizeVariant === 1 ? 3 : 2;
            return (
              <AnimView
                key={idx}
                style={[
                  sizeVariant === 0
                    ? styles.sunlightMoteLarge
                    : sizeVariant === 1
                      ? styles.sunlightMote
                      : styles.sunlightMoteSmall,
                  {
                    left: Math.round(pt.x - offset),
                    top: Math.round(pt.y - offset),
                    backgroundColor:
                      idx % 2 === 0 ? ambientColors.sunlightMote.hex : ambientColors.sunlightMoteSoft.hex,
                  },
                  moteStyle,
                ]}
                testID={
                  idx === 0
                    ? 'phase2-maru-sun-mote-1'
                    : idx === 1
                      ? 'phase2-maru-sun-mote-2'
                      : undefined
                }
              />
            );
          })}
        </View>
      )}

      {!quiet && weatherMood === 'rain' && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="phase2-maru-weather-rain">
          {/* Seamless edge-to-edge feathered rain mist veil (0px status-bar vertical seam, 0px bottom edge) */}
          {renderEdgeToEdgeVeil('phase2-maru-rain-veil', ambientColors.rainVeil.hex, [0.34, 0.26, 0.2, 0.14])}
          <View
            pointerEvents="none"
            style={[
              styles.courtyardClip,
              { left: shojiLeftPx, top: shojiTopPx, width: shojiWidthPx },
            ]}
            testID="phase2-maru-rain-courtyard-clip"
          >
            {MARU_WEATHER_RAIN_ART_POINTS.map((artPt, idx) => {
              const pt = mapArtPointToCoverViewport(artPt, viewportW, viewportH);
              const driver = idx % 2 === 0 ? moteA.current : moteB.current;
              const rainAnimStyle =
                !reduced && driver
                  ? {
                      opacity: driver.interpolate({
                        inputRange: [0, 0.35, 0.85, 1],
                        outputRange: [0.36, 0.76, 0.56, 0.28],
                      }),
                      transform: [
                        { translateY: driver.interpolate({ inputRange: [0, 1], outputRange: [-14, 34] }) },
                        { translateX: driver.interpolate({ inputRange: [0, 1], outputRange: [4, -8] }) },
                        { rotate: '10deg' },
                      ],
                    }
                  : { opacity: 0.56, transform: [{ rotate: '10deg' }] };
              return (
                <AnimView
                  key={idx}
                  style={[
                    styles.rainStreakRich,
                    {
                      left: Math.round(pt.x - shojiLeftPx),
                      top: Math.round(pt.y - shojiTopPx),
                      height: idx % 3 === 0 ? 38 : idx % 2 === 0 ? 30 : 24,
                      backgroundColor: ambientColors.rainStreakRich.hex,
                    },
                    rainAnimStyle,
                  ]}
                />
              );
            })}
          </View>
        </View>
      )}

      {!quiet && weatherMood === 'snow' && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="phase2-maru-weather-snow">
          {renderEdgeToEdgeVeil('phase2-maru-snow-veil', ambientColors.snowVeil.hex, [0.36, 0.27, 0.19, 0.11])}
          <View
            pointerEvents="none"
            style={[
              styles.courtyardClip,
              { left: shojiLeftPx, top: shojiTopPx, width: shojiWidthPx },
            ]}
            testID="phase2-maru-snow-courtyard-clip"
          >
            {MARU_WEATHER_SNOW_ART_POINTS.map((artPt, idx) => {
              const pt = mapArtPointToCoverViewport(artPt, viewportW, viewportH);
              const driver = idx % 2 === 0 ? moteA.current : moteB.current;
              const flakeVariant = idx % 3;
              const snowAnimStyle =
                !reduced && driver
                  ? {
                      opacity: driver.interpolate({
                        inputRange: [0, 0.4, 0.85, 1],
                        outputRange: [0.38, 0.9, 0.68, 0.3],
                      }),
                      transform: [
                        { translateY: driver.interpolate({ inputRange: [0, 1], outputRange: [-12, 32] }) },
                        {
                          translateX: driver.interpolate({
                            inputRange: [0, 0.5, 1],
                            outputRange: [idx % 2 === 0 ? -8 : 8, idx % 2 === 0 ? 9 : -9, idx % 2 === 0 ? -5 : 5],
                          }),
                        },
                      ],
                    }
                  : { opacity: 0.66 };
              return (
                <AnimView
                  key={idx}
                  style={[
                    flakeVariant === 0
                      ? styles.snowFlakeLarge
                      : flakeVariant === 1
                        ? styles.snowFlakeMid
                        : styles.snowFlakeFine,
                    {
                      left: Math.round(pt.x - shojiLeftPx),
                      top: Math.round(pt.y - shojiTopPx),
                      backgroundColor:
                        flakeVariant === 2 ? ambientColors.snowFlakeSoft.hex : ambientColors.snowFlake.hex,
                    },
                    snowAnimStyle,
                  ]}
                />
              );
            })}
          </View>
        </View>
      )}

      {!quiet && weatherMood === 'mist' && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="phase2-maru-weather-mist">
          {renderEdgeToEdgeVeil('phase2-maru-mist-veil', ambientColors.mistVeil.hex, [0.42, 0.32, 0.22, 0.12])}
          <View
            pointerEvents="none"
            style={[styles.courtyardClip, { left: shojiLeftPx }]}
            testID="phase2-maru-mist-courtyard-clip"
          >
            {MARU_WEATHER_MIST_ART_POINTS.map((artPt, idx) => {
              const pt = mapArtPointToCoverViewport(artPt, viewportW, viewportH);
              const driver = idx % 2 === 0 ? moteA.current : moteB.current;
              const bandWidth = idx % 3 === 0 ? 116 : idx % 2 === 0 ? 104 : 96;
              const bandHeight = idx % 2 === 0 ? 26 : 20;
              const mistAnimStyle =
                !reduced && driver
                  ? {
                      opacity: driver.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [0.24, 0.52, 0.26],
                      }),
                      transform: [
                        {
                          translateX: driver.interpolate({
                            inputRange: [0, 1],
                            outputRange: idx % 2 === 0 ? [-10, 12] : [10, -10],
                          }),
                        },
                      ],
                    }
                  : { opacity: 0.38 };
              return (
                <AnimView
                  key={idx}
                  style={[
                    styles.mistRibbon,
                    {
                      left: Math.round(pt.x - shojiLeftPx - bandWidth / 2),
                      top: Math.round(pt.y - bandHeight / 2),
                      width: bandWidth,
                      height: bandHeight,
                      backgroundColor: ambientColors.mistBand.hex,
                    },
                    mistAnimStyle,
                  ]}
                  testID={`phase2-maru-mist-ribbon-${idx + 1}`}
                />
              );
            })}
          </View>
        </View>
      )}

      {!quiet && weatherMood === 'breeze' && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="phase2-maru-weather-breeze">
          {renderEdgeToEdgeVeil('phase2-maru-breeze-veil', ambientColors.breezeVeil.hex, [0.26, 0.19, 0.13, 0.07])}
          <View
            pointerEvents="none"
            style={[styles.courtyardClip, { left: shojiLeftPx }]}
            testID="phase2-maru-breeze-courtyard-clip"
          >
            {MARU_WEATHER_WIND_ART_POINTS.map((artPt, idx) => {
              const pt = mapArtPointToCoverViewport(artPt, viewportW, viewportH);
              const driver = idx % 2 === 0 ? moteA.current : moteB.current;
              const isLeaf = idx % 3 === 1;
              const leafNumber = Math.floor(idx / 3) + 1;
              const strokeWidth = idx % 2 === 0 ? 64 : 52;
              const breezeAnimStyle =
                !reduced && driver
                  ? {
                      opacity: driver.interpolate({
                        inputRange: [0, 0.4, 0.85, 1],
                        outputRange: isLeaf ? [0.26, 0.78, 0.58, 0.2] : [0.16, 0.54, 0.36, 0.14],
                      }),
                      transform: [
                        {
                          translateX: driver.interpolate({
                            inputRange: [0, 1],
                            outputRange: isLeaf ? [-12, 20] : [-14, 20],
                          }),
                        },
                        {
                          translateY: driver.interpolate({
                            inputRange: [0, 0.5, 1],
                            outputRange: isLeaf ? [-4, 6, 12] : [0, -5, 2],
                          }),
                        },
                        { rotate: isLeaf ? '-18deg' : '-6deg' },
                      ],
                    }
                  : { opacity: isLeaf ? 0.52 : 0.34, transform: [{ rotate: isLeaf ? '-18deg' : '-6deg' }] };
              return (
                <AnimView
                  key={idx}
                  style={[
                    isLeaf ? styles.bambooLeaf : styles.windStreakRich,
                    isLeaf
                      ? {
                          left: Math.round(pt.x - shojiLeftPx - 5),
                          top: Math.round(pt.y - 2),
                          backgroundColor: ambientColors.bambooLeaf.hex,
                        }
                      : {
                          left: Math.round(pt.x - shojiLeftPx - strokeWidth / 2),
                          top: Math.round(pt.y),
                          width: strokeWidth,
                          backgroundColor: ambientColors.windStreakRich.hex,
                        },
                    breezeAnimStyle,
                  ]}
                  testID={
                    isLeaf
                      ? `phase2-maru-breeze-leaf-${leafNumber}`
                      : `phase2-maru-breeze-streak-${idx + 1}`
                  }
                />
              );
            })}
          </View>
        </View>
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
  readonly crisisHalted?: boolean;
  readonly reduceMotionOverride?: boolean;
  readonly themeMode?: MidsThemeMode;
}

export function NightLanternBreathLayer({
  variant,
  viewportW,
  viewportH,
  quiet = false,
  crisisHalted = false,
  reduceMotionOverride,
  themeMode = 'light',
}: NightLanternBreathLayerProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const lanternColors = getMidsTheme(themeMode).colors.ambient;
  const pulse = useRef<Animated.Value | null>(createAnimatedVal(0));

  useEffect(() => {
    const p = pulse.current;
    if (reduced || crisisHalted || !p || typeof Animated?.loop !== 'function') {
      p?.setValue(0.3);
      return () => undefined;
    }
    const easeInOut = resolveMidsEasingFn('breathInOut', Easing);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(p, {
          toValue: 1,
          duration: MIDS_DURATIONS.lanternHalf,
          easing: easeInOut,
          useNativeDriver: true,
        }),
        Animated.timing(p, {
          toValue: 0,
          duration: MIDS_DURATIONS.lanternHalf,
          easing: easeInOut,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [reduced, crisisHalted]);

  const pt = mapArtPointToCoverViewport(NIGHT_LANTERN_ART_POINTS[variant], viewportW, viewportH);
  const haloSize = variant === 'ritual' ? 136 : 116;
  const coreSize = variant === 'ritual' ? 74 : 64;
  const AnimView = Animated?.View ?? View;

  const maxOpacity = quiet || crisisHalted ? 0.14 : 0.24;
  const minOpacity = quiet || crisisHalted ? 0.08 : 0.1;

  const haloStyle =
    !reduced && !crisisHalted && pulse.current
      ? {
          opacity: pulse.current.interpolate({ inputRange: [0, 1], outputRange: [minOpacity, maxOpacity] }),
          transform: [{ scale: pulse.current.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.05] }) }],
        }
      : { opacity: minOpacity + 0.02 };

  const coreStyle =
    !reduced && !crisisHalted && pulse.current
      ? {
          opacity: pulse.current.interpolate({
            inputRange: [0, 1],
            outputRange: [minOpacity * 0.9, maxOpacity * 0.92],
          }),
          transform: [{ scale: pulse.current.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.04] }) }],
        }
      : { opacity: minOpacity };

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
            backgroundColor: lanternColors.lanternHaloOuter.hex,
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
            backgroundColor: lanternColors.lanternHaloCore.hex,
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
  readonly crisisHalted?: boolean;
  readonly reduceMotionOverride?: boolean;
}

export function InkstoneWatercolorBloomLayer({
  washRgb,
  grindStrokes,
  bloomPulseKey,
  quiet = false,
  crisisHalted = false,
  reduceMotionOverride,
}: InkstoneWatercolorBloomLayerProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const ripple = useRef<Animated.Value | null>(createAnimatedVal(1));
  const tide = useRef<Animated.Value | null>(createAnimatedVal(0));

  useEffect(() => {
    const r = ripple.current;
    if (reduced || crisisHalted || !r || bloomPulseKey <= 0 || typeof Animated?.timing !== 'function') {
      r?.setValue(1);
      return () => undefined;
    }
    r.setValue(0);
    const easeOut = resolveMidsEasingFn('hanjiOut', Easing);
    const anim = Animated.timing(r, {
      toValue: 1,
      duration: MIDS_DURATIONS.inkBloomWave,
      easing: easeOut,
      useNativeDriver: true,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [bloomPulseKey, reduced, crisisHalted]);

  useEffect(() => {
    const td = tide.current;
    if (reduced || quiet || crisisHalted || grindStrokes <= 0 || !td || typeof Animated?.loop !== 'function') {
      td?.setValue(0.35);
      return () => undefined;
    }
    const easeInOut = resolveMidsEasingFn('breathInOut', Easing);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(td, {
          toValue: 1,
          duration: MIDS_DURATIONS.inkTideHalf,
          easing: easeInOut,
          useNativeDriver: true,
        }),
        Animated.timing(td, {
          toValue: 0,
          duration: MIDS_DURATIONS.inkTideHalf,
          easing: easeInOut,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [grindStrokes, quiet, reduced, crisisHalted]);

  const AnimView = Animated?.View ?? View;

  const bloomRingStyle =
    !reduced && !crisisHalted && ripple.current && bloomPulseKey > 0
      ? {
          opacity: ripple.current.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.44, 0.28, 0.08] }),
          transform: [
            { scaleX: ripple.current.interpolate({ inputRange: [0, 1], outputRange: [0.68, 1.14] }) },
            { scaleY: ripple.current.interpolate({ inputRange: [0, 1], outputRange: [0.64, 1.12] }) },
          ],
        }
      : { opacity: !crisisHalted && bloomPulseKey > 0 ? 0.12 : 0 };

  const gentleTideStyle =
    !reduced && !quiet && !crisisHalted && tide.current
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
              backgroundColor: formatMidsRgba(washRgb, 0.24),
              borderColor: formatMidsRgba(washRgb, 0.32),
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
            { backgroundColor: formatMidsRgba(washRgb, 0.38) },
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
              backgroundColor: formatMidsRgba(washRgb, 0.24),
              borderColor: formatMidsRgba(washRgb, 0.2),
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
              backgroundColor: formatMidsRgba(washRgb, 0.16),
              borderColor: formatMidsRgba(washRgb, 0.14),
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
  readonly themeMode?: MidsThemeMode;
}

export function SlumberAtmosphereLayer({
  ambientId,
  viewportW,
  viewportH,
  quiet = false,
  reduceMotionOverride,
  themeMode = 'light',
}: SlumberAtmosphereLayerProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const ambientColors = getMidsTheme(themeMode).colors.ambient;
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

    const durationA = ambientId === 'eaves_rain' ? MIDS_DURATIONS.rainCycleA : MIDS_DURATIONS.windCycleA;
    const durationB = ambientId === 'eaves_rain' ? MIDS_DURATIONS.rainCycleB : MIDS_DURATIONS.windCycleB;
    const easeInOut = resolveMidsEasingFn('breathInOut', Easing);

    const animA = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: durationA, easing: easeInOut, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration: MIDS_DURATIONS.instant, useNativeDriver: true }),
      ]),
    );
    const animB = Animated.loop(
      Animated.sequence([
        Animated.delay(MIDS_DURATIONS.rainDelayB),
        Animated.timing(b, { toValue: 1, duration: durationB, easing: easeInOut, useNativeDriver: true }),
        Animated.timing(b, { toValue: 0, duration: MIDS_DURATIONS.instant, useNativeDriver: true }),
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
                  backgroundColor: ambientColors.rainStreak.hex,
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
                backgroundColor: ambientColors.windRibbon.hex,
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

/** 5) Phase1RaisingShell 자연스러운 240ms 한지 화면 크로스페이드(reduceMotion 시 즉시 전환 · HUD 위 베일 0건) */
export interface HanjiCrossfadeStageProps {
  readonly stageKey: string;
  readonly children: ReactNode;
  readonly reduceMotionOverride?: boolean;
}

export function HanjiCrossfadeStage({
  stageKey,
  children,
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
    const easeOut = resolveMidsEasingFn('hanjiOut', Easing);
    const anim = Animated.timing(val, {
      toValue: 1,
      duration: MIDS_DURATIONS.crossfade,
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
  readonly disabled?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly skipSensory?: boolean;
  readonly reduceMotionOverride?: boolean;
  readonly themeMode?: MidsThemeMode;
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
  disabled = false,
  audioEnabled = true,
  hapticsEnabled = true,
  skipSensory = false,
  reduceMotionOverride,
  themeMode = 'light',
  style,
}: VermilionSealButtonProps) {
  const reduced = useCraftReduceMotion(reduceMotionOverride);
  const sealTheme = getMidsTheme(themeMode);
  const scale = useRef<Animated.Value | null>(createAnimatedVal(1));
  const activeSpringRef = useRef<Animated.CompositeAnimation | null>(null);
  const safeSize = Math.max(48, Math.round(size));

  // [M-1] 언마운트(K3 109 발동 포함) · disabled · reduceMotion 전환 시 진행 중 스프링 즉시 정지
  useEffect(() => {
    if (disabled || reduced) {
      activeSpringRef.current?.stop();
      activeSpringRef.current = null;
      scale.current?.setValue(1);
    }
    return () => {
      activeSpringRef.current?.stop();
      activeSpringRef.current = null;
    };
  }, [disabled, reduced]);

  const animateTo = (target: number) => {
    const s = scale.current;
    activeSpringRef.current?.stop();
    activeSpringRef.current = null;
    if (reduced || disabled || !s || typeof Animated?.spring !== 'function') {
      s?.setValue(1);
      return;
    }
    const springAnim = Animated.spring(s, toMidsAnimatedSpringConfig('sealStamp', target));
    activeSpringRef.current = springAnim;
    springAnim.start();
  };

  const handlePress = () => {
    if (disabled) return;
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
        disabled={disabled}
        onPress={handlePress}
        onPressIn={() => animateTo(0.94)}
        onPressOut={() => animateTo(1)}
        onResponderTerminate={() => animateTo(1)}
        style={[
          styles.sealBtn,
          {
            width: safeSize,
            height: safeSize,
            backgroundColor: sealTheme.colors.surface.sealStamp.hex,
            ...sealTheme.elevation.seal,
          },
          disabled ? styles.sealBtnDisabled : null,
        ]}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityLabel={accessibilityLabel}
        testID={testID}
      >
        <View style={[styles.sealInnerBorder, { borderColor: LIGHT_COLORS.border.sealInner.hex }]}>
          <KText
            style={[
              styles.sealText,
              {
                fontSize,
                letterSpacing: track.serif(fontSize),
                color: sealTheme.colors.ink.onSealStamp.hex,
              },
            ]}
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
    borderRadius: MIDS_RADIUS.chip - 2,
    backgroundColor: LIGHT_COLORS.ambient.teaSteam.hex,
  },
  teaSteamWispShort: {
    position: 'absolute',
    width: 6,
    height: 21,
    borderRadius: MIDS_RADIUS.seal + 1,
    backgroundColor: LIGHT_COLORS.ambient.teaSteamSoft.hex,
  },
  sunlightMoteLarge: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: MIDS_RADIUS.seal,
    backgroundColor: LIGHT_COLORS.ambient.sunlightMote.hex,
  },
  sunlightMote: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: MIDS_RADIUS.action,
    backgroundColor: LIGHT_COLORS.ambient.sunlightMote.hex,
  },
  sunlightMoteSmall: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: MIDS_RADIUS.sealInner,
    backgroundColor: LIGHT_COLORS.ambient.sunlightMoteSoft.hex,
  },
  snowFlakeLarge: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: MIDS_RADIUS.seal,
    backgroundColor: LIGHT_COLORS.ambient.snowFlake.hex,
  },
  snowFlakeMid: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: MIDS_RADIUS.action,
    backgroundColor: LIGHT_COLORS.ambient.snowFlake.hex,
  },
  snowFlakeFine: {
    position: 'absolute',
    width: 3.5,
    height: 3.5,
    borderRadius: MIDS_RADIUS.sealInner,
    backgroundColor: LIGHT_COLORS.ambient.snowFlakeSoft.hex,
  },
  lanternHaloOuter: {
    position: 'absolute',
    backgroundColor: LIGHT_COLORS.ambient.lanternHaloOuter.hex,
  },
  lanternHaloCore: {
    position: 'absolute',
    backgroundColor: LIGHT_COLORS.ambient.lanternHaloCore.hex,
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
    borderRadius: MIDS_RADIUS.hair,
    backgroundColor: LIGHT_COLORS.ambient.rainStreak.hex,
  },
  rainStreakRich: {
    position: 'absolute',
    width: 2,
    borderRadius: MIDS_RADIUS.hair,
    backgroundColor: LIGHT_COLORS.ambient.rainStreakRich.hex,
  },
  rainVeilStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  rainVeilTier: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  courtyardClip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  windRibbon: {
    position: 'absolute',
    height: 3,
    borderRadius: MIDS_RADIUS.sealInner,
    backgroundColor: LIGHT_COLORS.ambient.windRibbon.hex,
  },
  windStreakRich: {
    position: 'absolute',
    height: 2,
    borderRadius: MIDS_RADIUS.hair,
    backgroundColor: LIGHT_COLORS.ambient.windStreakRich.hex,
  },
  bambooLeaf: {
    position: 'absolute',
    width: 10,
    height: 4.5,
    borderRadius: MIDS_RADIUS.action,
    backgroundColor: LIGHT_COLORS.ambient.bambooLeaf.hex,
  },
  mistRibbon: {
    position: 'absolute',
    height: 24,
    borderRadius: MIDS_RADIUS.inkwell,
    backgroundColor: LIGHT_COLORS.ambient.mistBand.hex,
  },
  sealAnimWrap: {
    flexShrink: 0,
  },
  sealBtn: {
    backgroundColor: LIGHT_COLORS.accent.vermilion.hex,
    borderRadius: MIDS_RADIUS.seal,
    padding: MIDS_SPACING.hair + 1,
    justifyContent: 'center',
    alignItems: 'center',
    ...MIDS_ELEVATION.seal,
  },
  sealBtnDisabled: {
    opacity: MIDS_COMPONENT_STATES.light.disabled.opacity,
  },
  sealInnerBorder: {
    width: '100%',
    height: '100%',
    borderRadius: MIDS_RADIUS.sealInner,
    borderWidth: 1,
    borderColor: LIGHT_COLORS.border.sealInner.hex,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sealText: {
    fontFamily: SERIF,
    fontWeight: '700',
    color: LIGHT_COLORS.ink.onAccent.hex,
  },
});
