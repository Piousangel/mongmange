// 기둥 B: 3초 5색 기분 먹물 수채 리추얼 시트(MoodInkSheet v3).
// - 설문 라디오 리스트 · 3단 분리 카드 · 다크 네이비 카드 100% 폐기.
// - art-mood-hanji-canvas.jpg 풀블리드 배경: 상단 0~18% 흑석 벼루·대나무 붓 구도는 시트 헤더 아래에 0px 겹침으로 온전히 보존.
// - 중앙 InkWashCanvas: 한지 닥나무 결이 비쳐 보이는 반투명 멀티 레이어 유기적 수채·먹물 번짐(웹 multiply 비대칭 블러 로브 / 네이티브 저투명 Skia BlurMask).
// - 하단 5개 유기적 먹물 방울 스와치(단일 가로 1행) + 단일 조용한 CTA 1개.
import { BlurMask, Canvas, Circle, Oval, RadialGradient, vec } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, View, useWindowDimensions, type ImageStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getArtV3Source } from '../../assets/artV3Registry';
import { sound } from '../../audio/sound';
import {
  MOOD_META,
  MOOD_ORDER,
  pickMoodBridgeById,
  type MongMoodId,
} from '../../content/daytimeContent';
import { selectDayMoodInk, useDayStudio } from '../../dayStudio/dayStudioStore';
import { t } from '../../i18n';
import { useLocale } from '../../i18n/react';
import { PlushMongmangi } from '../../render/PlushMongmangi';
import { useReduceMotion } from '../../render/reduceMotion';
import { BottomSheet } from '../../ui/BottomSheet';
import { KText, SANS, SERIF, track, useFontScale } from '../../ui/type';
import { MONG_COLORS, MoodChip, TactileButton } from '../../ui/v2';

function InkWashCanvas({
  moodId,
  bloomKey,
  bounce,
}: {
  moodId: MongMoodId;
  bloomKey: number;
  bounce: number;
}) {
  const meta = MOOD_META[moodId];
  const reducedMotion = useReduceMotion();
  const bloomScale = useSharedValue(1);
  const bloomOpacity = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(bloomScale);
      cancelAnimation(bloomOpacity);
      bloomScale.value = 1;
      bloomOpacity.value = 1;
      return;
    }
    bloomScale.value = 0.42;
    bloomOpacity.value = 0.15;
    bloomScale.value = withTiming(1, { duration: 640, easing: Easing.out(Easing.cubic) });
    bloomOpacity.value = withTiming(1, { duration: 540, easing: Easing.out(Easing.cubic) });
  }, [moodId, bloomKey, reducedMotion, bloomScale, bloomOpacity]);

  const bloomStyle = useAnimatedStyle(() => ({
    opacity: bloomOpacity.value,
    transform: [{ scale: bloomScale.value }],
  }));

  return (
    <View style={styles.washStage} testID="mood-ink-wash-canvas">
      <Animated.View style={[styles.washLayersWrap, bloomStyle]} pointerEvents="none">
        {Platform.OS === 'web' ? (
          <>
            {/* 1층: 넓은 수채 번짐 외곽 (한지 닥나무 결이 투과되는 multiply 저투명 비대칭 로브) */}
            <View
              style={[
                styles.webLobeOuter,
                {
                  backgroundImage: `radial-gradient(ellipse 66% 58% at 44% 52%, ${meta.washHex}5A 0%, ${meta.inkHex}36 44%, ${meta.washHex}16 70%, rgba(246,240,228,0) 92%)`,
                  mixBlendMode: 'multiply',
                  filter: 'blur(13px)',
                } as ViewStyle,
              ]}
            />
            {/* 2층: 좌상~우하 비대칭 먹물 확산 로브 */}
            <View
              style={[
                styles.webLobeMidA,
                {
                  backgroundImage: `radial-gradient(ellipse 60% 72% at 56% 44%, ${meta.inkHex}50 0%, ${meta.washHex}2C 54%, rgba(246,240,228,0) 86%)`,
                  mixBlendMode: 'multiply',
                  filter: 'blur(9px)',
                } as ViewStyle,
              ]}
            />
            {/* 3층: 우상~좌하 붓결 번짐 로브 */}
            <View
              style={[
                styles.webLobeMidB,
                {
                  backgroundImage: `radial-gradient(ellipse 72% 54% at 42% 58%, ${meta.washHex}48 0%, ${meta.inkHex}26 52%, rgba(246,240,228,0) 86%)`,
                  mixBlendMode: 'multiply',
                  filter: 'blur(10px)',
                } as ViewStyle,
              ]}
            />
            {/* 4층: 중앙 농묵 심지 (은은하게 퍼지며 종이결 유지) */}
            <View
              style={[
                styles.webLobeCore,
                {
                  backgroundImage: `radial-gradient(circle at 48% 50%, ${meta.inkHex}52 0%, ${meta.washHex}2A 50%, rgba(246,240,228,0) 84%)`,
                  mixBlendMode: 'multiply',
                  filter: 'blur(7px)',
                } as ViewStyle,
              ]}
            />
          </>
        ) : (
          <Canvas style={styles.skiaWashCanvas}>
            <Oval x={16} y={24} width={224} height={192} opacity={0.34}>
              <RadialGradient
                c={vec(124, 118)}
                r={116}
                colors={[`${meta.washHex}88`, `${meta.inkHex}44`, `${meta.washHex}00`]}
                positions={[0, 0.56, 1]}
              />
              <BlurMask blur={24} style="normal" />
            </Oval>
            <Oval x={44} y={32} width={178} height={168} opacity={0.32}>
              <RadialGradient
                c={vec(136, 112)}
                r={92}
                colors={[`${meta.inkHex}80`, `${meta.washHex}38`, `${meta.washHex}00`]}
                positions={[0, 0.58, 1]}
              />
              <BlurMask blur={18} style="normal" />
            </Oval>
            <Circle cx={116} cy={126} r={74} opacity={0.28}>
              <RadialGradient
                c={vec(116, 126)}
                r={74}
                colors={[`${meta.inkHex}75`, `${meta.washHex}26`, `${meta.washHex}00`]}
                positions={[0, 0.52, 1]}
              />
              <BlurMask blur={16} style="normal" />
            </Circle>
          </Canvas>
        )}
      </Animated.View>

      {/* 수채 먹물 번짐 한가운데 조용히 고개 끄덕이는 3D 몽망이 */}
      <PlushMongmangi
        pose="07-ink-cheer"
        size={96}
        bounceKey={bounce}
        groundShadow={false}
        testID="mood-mong-plush"
      />
    </View>
  );
}

export function MoodInkSheet({
  visible,
  nowMs,
  onClose,
}: {
  visible: boolean;
  nowMs: number;
  onClose: () => void;
}) {
  const locale = useLocale();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const fs = useFontScale();
  const studio = useDayStudio();
  const [picked, setPicked] = useState<MongMoodId>(studio.moodInk?.moodId ?? 'calm');
  const [bounce, setBounce] = useState(0);

  const bridge = pickMoodBridgeById(picked, nowMs, locale);
  const wrapSwatches = fs >= 1.5 || width < 330;
  // 상단 0~18% 흑석 벼루·대나무 붓 구도를 0px 침범 없이 온전히 보존하기 위한 상단 여백(캔버스 폭 기준 9:16 비율)
  const inkstoneClearance = Math.round(Math.min(width, 430) * 0.31);
  const bgImgHeight = Math.round(Math.min(width, 480) * (1344 / 756));

  const handleSelect = (moodId: MongMoodId) => {
    setPicked(moodId);
    setBounce((n) => n + 1);
    selectDayMoodInk(moodId, nowMs);
    sound.play('inkDropLand');
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('dayStudio.mood.title')}
      theme="day"
      fullBleedContent
      contentContainerStyle={styles.scrollContent}
      testID="mood-ink-sheet"
    >
      {/* 시트 헤더 아래로 100% 분리 배치된 풀블리드 한지·흑석 벼루 캔버스 */}
      <View style={styles.canvasShell}>
        <Image
          source={getArtV3Source('art-mood-hanji-canvas')}
          style={[
            styles.canvasBgImg,
            { height: Math.max(bgImgHeight, 720) },
            Platform.OS === 'web' ? ({ objectPosition: 'center top' } as unknown as ImageStyle) : null,
          ]}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />

        <View
          style={[
            styles.ritualBody,
            {
              paddingTop: inkstoneClearance,
              paddingBottom: Math.max(24, insets.bottom + 18),
            },
          ]}
        >
          {/* 중앙 수채 먹물 번짐 캔버스 (카드 테두리 0%) */}
          <InkWashCanvas moodId={picked} bloomKey={bounce} bounce={bounce} />

          {/* 시적 1줄 응답 + 조용한 밤 연결 1줄 (상자·다크 카드 0%) */}
          <View style={styles.poeticBlock}>
            <KText style={styles.dayAckText} serif="title" testID="mood-day-ack" maxFontSizeMultiplier={1.4}>
              {bridge.dayAck}
            </KText>
            <KText style={styles.nightWhisperText} testID="mood-night-whisper" maxFontSizeMultiplier={1.35}>
              {bridge.nightWhisper}
            </KText>
          </View>

          {/* 하단 5색 유기적 먹물 방울 스와치 바 (설문 라디오 0%) */}
          <View
            style={[styles.swatchRow, wrapSwatches && styles.swatchRowWrapped]}
            accessibilityRole="radiogroup"
            testID="mood-ink-swatch-row"
          >
            {MOOD_ORDER.map((m) => (
              <MoodChip
                key={m}
                moodId={m}
                selected={picked === m}
                wrapped={wrapSwatches}
                onPress={handleSelect}
              />
            ))}
          </View>

          {/* 단일 조용한 CTA 1개 */}
          <View style={styles.ctaWrap}>
            <TactileButton
              label={t('dayStudio.mood.applyBtn')}
              tone="seal"
              onPress={() => {
                selectDayMoodInk(picked, nowMs);
                onClose();
              }}
              testID="mood-apply-btn"
            />
          </View>
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  canvasShell: {
    width: '100%',
    minHeight: 620,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: MONG_COLORS.hanjiBase,
  },
  canvasBgImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    width: '100%',
  },
  ritualBody: {
    width: '100%',
    paddingHorizontal: 22,
    alignItems: 'center',
    gap: 18,
  },
  washStage: {
    width: 256,
    height: 216,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  washLayersWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skiaWashCanvas: {
    width: 256,
    height: 216,
  },
  webLobeOuter: {
    position: 'absolute',
    width: 236,
    height: 186,
    borderRadius: 108,
    transform: [{ rotate: '-9deg' }],
  },
  webLobeMidA: {
    position: 'absolute',
    width: 178,
    height: 158,
    left: 28,
    top: 22,
    borderRadius: 88,
    transform: [{ rotate: '14deg' }],
  },
  webLobeMidB: {
    position: 'absolute',
    width: 168,
    height: 138,
    right: 22,
    bottom: 24,
    borderRadius: 82,
    transform: [{ rotate: '-18deg' }],
  },
  webLobeCore: {
    position: 'absolute',
    width: 126,
    height: 118,
    borderRadius: 62,
  },
  poeticBlock: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 6,
  },
  dayAckText: {
    fontFamily: SERIF,
    fontSize: 17,
    lineHeight: 26,
    color: MONG_COLORS.inkPrimary,
    letterSpacing: track.serif(17),
    textAlign: 'center',
  },
  nightWhisperText: {
    fontFamily: SANS,
    fontSize: 12.5,
    lineHeight: 19,
    color: MONG_COLORS.inkSecondary,
    textAlign: 'center',
  },
  swatchRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 4,
  },
  swatchRowWrapped: {
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  ctaWrap: {
    width: '100%',
    marginTop: 4,
  },
});
