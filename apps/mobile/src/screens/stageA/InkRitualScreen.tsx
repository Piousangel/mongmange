// Stage A 모듈 ② 촉감 벼루 먹 갈기 캔버스 (InkRitualScreen).
// - [H1] inkstone-ritual-center.jpg(중앙 부감 벼루·한지 정본) 실장 — 벼루 연지가 정중앙에 선명히 노출.
// - 단순 빈 종이 블러 원 폐기 → 실제 벼루 연지 내부에 광물 안료 먹빛이 둥글게 번지고 파문/광택이 차오르는 다층 수묵 효과.
// - [L2] onLayout 실측 폭으로 네이티브 Skia <Canvas> 및 터치 경계를 동적 바인딩.
import { BlurMask, Canvas, Circle, Oval, RadialGradient, vec } from '@shopify/react-native-skia';
import { useCallback, useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import {
  BIBLE_PALETTE,
  INK_MOODS,
  getInkMoodSpec,
  getInkstoneCenterSource,
  type InkMoodId,
} from '../../data/worldBible';
import { triggerHaptic } from '../../feedback/haptics';
import { t } from '../../i18n';
import { KText, SANS, SERIF, track } from '../../ui/type';

export interface InkRitualScreenProps {
  readonly activeMood: InkMoodId;
  readonly initialGrindProgress?: number;
  readonly onSelectMood: (mood: InkMoodId) => void;
  readonly onDevelopPostcard: (mood: InkMoodId) => void;
}

interface GrindDrop {
  readonly xRatio: number;
  readonly yRatio: number;
  readonly radius: number;
  readonly opacity: number;
}

const CANVAS_HEIGHT = 274;

export function InkRitualScreen({
  activeMood,
  initialGrindProgress = 0.62,
  onSelectMood,
  onDevelopPostcard,
}: InkRitualScreenProps) {
  const moodSpec = getInkMoodSpec(activeMood);
  const [canvasWidth, setCanvasWidth] = useState(354);
  const canvasWidthRef = useRef(354);
  const [progress, setProgress] = useState(initialGrindProgress);
  const [developed, setDeveloped] = useState(false);
  const [drops, setDrops] = useState<readonly GrindDrop[]>([
    { xRatio: 0.49, yRatio: 0.45, radius: 22, opacity: 0.44 },
    { xRatio: 0.52, yRatio: 0.51, radius: 18, opacity: 0.36 },
    { xRatio: 0.47, yRatio: 0.52, radius: 16, opacity: 0.3 },
  ]);
  const lastHapticRef = useRef(0);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 100) {
      canvasWidthRef.current = w;
      setCanvasWidth(w);
    }
  }, []);

  const addInkStroke = useCallback((x: number, y: number) => {
    const now = Date.now();
    if (now - lastHapticRef.current > 180) {
      lastHapticRef.current = now;
      triggerHaptic('pet');
    }
    const w = Math.max(200, canvasWidthRef.current);
    // 벼루 중앙 타원 연지 영역(가로 36~64%, 세로 28~68%) 안쪽으로 먹물 파문을 자연스럽게 수렴
    const rx = Math.max(0.38, Math.min(0.62, x / w));
    const ry = Math.max(0.3, Math.min(0.64, y / CANVAS_HEIGHT));
    setProgress((p) => Math.min(1, +(p + 0.035).toFixed(3)));
    setDeveloped(false);
    setDrops((prev) => [
      ...prev.slice(-10),
      {
        xRatio: rx,
        yRatio: ry,
        radius: 14 + ((prev.length * 5) % 14),
        opacity: 0.28 + ((prev.length % 3) * 0.07),
      },
    ]);
  }, []);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        addInkStroke(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
      },
      onPanResponderMove: (evt) => {
        addInkStroke(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
      },
    }),
  ).current;

  const densityPercent = Math.round(progress * 100);
  const canDevelop = progress >= 0.35;
  const wellCenterX = canvasWidth * 0.5;
  const wellCenterY = CANVAS_HEIGHT * 0.47;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      testID="stage-a-ink-ritual"
    >
      <View style={styles.headerBlock}>
        <KText style={styles.title}>{t('stageA.ink.title')}</KText>
        <KText style={styles.subtitle}>{t('stageA.ink.subtitle')}</KText>
      </View>

      {/* 중앙 부감 흑석 벼루·한지 촉감 캔버스 (벼루 연지 내부 수묵 파문·안료 광택) */}
      <View
        style={styles.canvasFrame}
        onLayout={handleLayout}
        {...panResponder.panHandlers}
        testID="ink-grinding-canvas"
      >
        <Image
          source={getInkstoneCenterSource()}
          style={styles.canvasBgImg}
          resizeMode="cover"
        />

        {/* 벼루 타원 연지 내부 안료 수묵 파문 및 습윤 광택 레이어 */}
        <View pointerEvents="none" style={styles.washStage}>
          {Platform.OS === 'web' ? (
            <>
              {/* 연지 내부 광물 안료 농묵 고임 */}
              <View
                style={[
                  styles.wellPool,
                  {
                    opacity: 0.52 + progress * 0.38,
                    backgroundImage: `radial-gradient(ellipse 64% 72% at 50% 48%, ${moodSpec.hex}DD 0%, ${moodSpec.hex}88 46%, ${moodSpec.washHex}24 78%, rgba(0,0,0,0) 100%)`,
                    mixBlendMode: 'screen',
                  } as ViewStyle,
                ]}
              />
              {/* 둥근 먹 갈기 동심 파문 링 */}
              <View
                style={[
                  styles.wellRippleOuter,
                  {
                    borderColor: `${moodSpec.washHex}88`,
                    opacity: 0.35 + progress * 0.4,
                    transform: [{ scale: 0.86 + progress * 0.16 }],
                  },
                ]}
              />
              <View
                style={[
                  styles.wellRippleInner,
                  {
                    borderColor: `${moodSpec.washHex}AA`,
                    opacity: 0.45 + progress * 0.35,
                  },
                ]}
              />
              {/* 손끝 궤적 안료 방울 */}
              {drops.map((d, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.webDrop,
                    {
                      left: d.xRatio * canvasWidth - d.radius,
                      top: d.yRatio * CANVAS_HEIGHT - d.radius,
                      width: d.radius * 2,
                      height: d.radius * 2,
                      borderRadius: d.radius,
                      opacity: d.opacity,
                      backgroundImage: `radial-gradient(circle, ${moodSpec.washHex}AA 0%, ${moodSpec.hex}36 62%, rgba(0,0,0,0) 92%)`,
                      mixBlendMode: 'screen',
                    } as ViewStyle,
                  ]}
                />
              ))}
            </>
          ) : (
            <Canvas style={{ width: canvasWidth, height: CANVAS_HEIGHT }}>
              <Oval
                x={wellCenterX - 34}
                y={wellCenterY - 48}
                width={68}
                height={96}
                opacity={0.48 + progress * 0.36}
              >
                <RadialGradient
                  c={vec(wellCenterX, wellCenterY)}
                  r={52}
                  colors={[moodSpec.washHex, moodSpec.hex, 'rgba(0,0,0,0)']}
                />
                <BlurMask blur={8} style="normal" />
              </Oval>
              {drops.map((d, idx) => (
                <Circle
                  key={idx}
                  cx={d.xRatio * canvasWidth}
                  cy={d.yRatio * CANVAS_HEIGHT}
                  r={d.radius}
                  color={moodSpec.washHex}
                  opacity={d.opacity}
                >
                  <BlurMask blur={6} style="normal" />
                </Circle>
              ))}
            </Canvas>
          )}
        </View>

        {/* 하단 안료 한 줄 안내 */}
        <View pointerEvents="none" style={styles.canvasFooter}>
          <View style={[styles.footerMoodDot, { backgroundColor: moodSpec.hex }]} />
          <View style={styles.footerTextCol}>
            <KText style={styles.canvasMoodName}>{moodSpec.name}</KText>
            <KText style={styles.canvasPrompt}>{t('stageA.ink.touchPrompt')}</KText>
          </View>
        </View>
      </View>

      {/* 먹물 농담 진행 바 */}
      <View style={styles.densityCard}>
        <View style={styles.densityHeader}>
          <KText style={styles.densityLabel}>{t('stageA.ink.densityLabel')}</KText>
          <KText style={styles.densityValue}>{`${densityPercent}%`}</KText>
        </View>
        <View style={styles.densityTrack}>
          <View
            style={[
              styles.densityFill,
              {
                width: `${densityPercent}%`,
                backgroundColor: moodSpec.hex,
              },
            ]}
          />
        </View>
        <KText style={styles.materialNote}>{moodSpec.materialNote}</KText>
      </View>

      {/* 5대 광물 안료 먹빛 스와치 */}
      <View style={styles.swatchRow} testID="ink-mood-swatches">
        {INK_MOODS.map((mood) => {
          const selected = mood.id === activeMood;
          return (
            <Pressable
              key={mood.id}
              onPress={() => {
                triggerHaptic('meal');
                onSelectMood(mood.id);
                setDeveloped(false);
              }}
              style={[styles.swatchItem, selected && styles.swatchItemSelected]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={mood.name}
              testID={`ink-mood-${mood.id}`}
            >
              <View style={[styles.swatchDrop, { backgroundColor: mood.hex }]}>
                {selected && <View style={styles.swatchInnerDot} />}
              </View>
              <KText style={[styles.swatchName, selected && styles.swatchNameSelected]} numberOfLines={1}>
                {mood.name}
              </KText>
            </Pressable>
          );
        })}
      </View>

      {/* 엽서 현상 직행 CTA */}
      <Pressable
        onPress={() => {
          if (!canDevelop) {
            addInkStroke(wellCenterX, wellCenterY);
            return;
          }
          triggerHaptic('postcardShare');
          setDeveloped(true);
          onDevelopPostcard(activeMood);
        }}
        style={[
          styles.primaryBtn,
          { backgroundColor: canDevelop ? BIBLE_PALETTE.ink : '#7A746B' },
        ]}
        accessibilityRole="button"
        accessibilityLabel={t('stageA.ink.readyAction')}
        testID="ink-develop-postcard-btn"
      >
        <KText style={styles.primaryBtnText}>
          {canDevelop ? t('stageA.ink.readyAction') : t('stageA.ink.keepGrinding')}
        </KText>
      </Pressable>

      {developed && (
        <KText style={styles.developedNotice}>{t('stageA.ink.developedNotice')}</KText>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: BIBLE_PALETTE.hanji,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 12,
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
  canvasFrame: {
    height: CANVAS_HEIGHT,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#EAE4D5',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.22)',
  },
  canvasBgImg: {
    position: 'absolute',
    top: -12,
    right: 0,
    bottom: 24,
    left: 0,
    width: '100%',
    height: CANVAS_HEIGHT,
  },
  washStage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wellPool: {
    position: 'absolute',
    width: 68,
    height: 92,
    borderRadius: 46,
    top: CANVAS_HEIGHT * 0.45 - 46,
  },
  wellRippleOuter: {
    position: 'absolute',
    width: 62,
    height: 84,
    borderRadius: 42,
    borderWidth: 1,
    top: CANVAS_HEIGHT * 0.45 - 42,
  },
  wellRippleInner: {
    position: 'absolute',
    width: 38,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    top: CANVAS_HEIGHT * 0.45 - 26,
  },
  webDrop: {
    position: 'absolute',
  },
  canvasFooter: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(246, 241, 231, 0.92)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.16)',
  },
  footerMoodDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  footerTextCol: {
    flex: 1,
  },
  canvasMoodName: {
    fontFamily: SERIF,
    fontSize: 14,
    color: BIBLE_PALETTE.ink,
    letterSpacing: track.serif(14),
  },
  canvasPrompt: {
    fontFamily: SANS,
    fontSize: 11,
    color: '#5E554B',
    marginTop: 1,
  },
  densityCard: {
    backgroundColor: '#FCF9F2',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.14)',
    gap: 7,
  },
  densityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  densityLabel: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: '#5E554B',
  },
  densityValue: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: BIBLE_PALETTE.ink,
  },
  densityTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(110, 75, 46, 0.14)',
    overflow: 'hidden',
  },
  densityFill: {
    height: 6,
    borderRadius: 3,
  },
  materialNote: {
    fontFamily: SERIF,
    fontSize: 12,
    lineHeight: 18,
    color: '#4B433B',
  },
  swatchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  swatchItem: {
    flex: 1,
    minHeight: 72,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FCF9F2',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.14)',
    gap: 6,
  },
  swatchItemSelected: {
    backgroundColor: '#F3EADF',
    borderColor: BIBLE_PALETTE.walnut,
  },
  swatchDrop: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: BIBLE_PALETTE.hanji,
  },
  swatchName: {
    fontFamily: SANS,
    fontSize: 11,
    color: '#5E554B',
  },
  swatchNameSelected: {
    fontWeight: '700',
    color: BIBLE_PALETTE.ink,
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
  developedNotice: {
    fontFamily: SERIF,
    fontSize: 13,
    color: '#4E6E64',
    textAlign: 'center',
  },
});
