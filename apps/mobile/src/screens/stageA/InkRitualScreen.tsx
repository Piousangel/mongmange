// Stage A 모듈 ② 촉감 벼루 먹 갈기 캔버스 (InkRitualScreen).
// - card_06.jpg(오래된 벼루의 결) 실물 한지·벼루 텍스처 위 터치 둥근 먹 갈기.
// - 5대 광물 안료(호박 온기 · 청자 고요 · 주홍 설렘 · 먹남 사유 · 안개 쉼) 실시간 수채 번짐.
// - 웹: 다층 multiply 유기적 수채 번짐 + 붓결 원형 궤적 / 네이티브: Skia BlurMask 방사 번짐.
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
  type ViewStyle,
} from 'react-native';
import {
  BIBLE_PALETTE,
  INK_MOODS,
  getInkMoodSpec,
  getPostcardArtSource,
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
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly opacity: number;
}

export function InkRitualScreen({
  activeMood,
  initialGrindProgress = 0.62,
  onSelectMood,
  onDevelopPostcard,
}: InkRitualScreenProps) {
  const moodSpec = getInkMoodSpec(activeMood);
  const [progress, setProgress] = useState(initialGrindProgress);
  const [developed, setDeveloped] = useState(false);
  const [drops, setDrops] = useState<readonly GrindDrop[]>([
    { x: 148, y: 122, radius: 52, opacity: 0.34 },
    { x: 176, y: 138, radius: 38, opacity: 0.28 },
    { x: 132, y: 142, radius: 34, opacity: 0.24 },
  ]);
  const lastHapticRef = useRef(0);

  const addInkStroke = useCallback((x: number, y: number) => {
    const now = Date.now();
    if (now - lastHapticRef.current > 180) {
      lastHapticRef.current = now;
      triggerHaptic('pet');
    }
    setProgress((p) => Math.min(1, +(p + 0.035).toFixed(3)));
    setDeveloped(false);
    setDrops((prev) => {
      const next = [
        ...prev.slice(-14),
        {
          x: Math.max(44, Math.min(276, x)),
          y: Math.max(44, Math.min(206, y)),
          radius: 26 + ((prev.length * 7) % 24),
          opacity: 0.22 + ((prev.length % 3) * 0.06),
        },
      ];
      return next;
    });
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

      {/* 한지·벼루 촉감 터치 캔버스 (card_06.jpg 텍스처 + 유기적 다층 수채 번짐) */}
      <View
        style={styles.canvasFrame}
        {...panResponder.panHandlers}
        testID="ink-grinding-canvas"
      >
        <Image
          source={getPostcardArtSource('card_06')}
          style={styles.canvasBgImg}
          resizeMode="cover"
        />
        <View pointerEvents="none" style={styles.canvasPaperVeil} />

        {/* 수묵·광물 안료 번짐 레이어 */}
        <View pointerEvents="none" style={styles.washStage}>
          {Platform.OS === 'web' ? (
            <>
              <View
                style={[
                  styles.webBloomOuter,
                  {
                    opacity: 0.45 + progress * 0.45,
                    transform: [{ scale: 0.78 + progress * 0.28 }],
                    backgroundImage: `radial-gradient(ellipse 64% 56% at 48% 50%, ${moodSpec.hex}7A 0%, ${moodSpec.washHex}44 48%, rgba(246,241,231,0) 86%)`,
                    mixBlendMode: 'multiply',
                    filter: 'blur(14px)',
                  } as ViewStyle,
                ]}
              />
              <View
                style={[
                  styles.webBloomInner,
                  {
                    opacity: 0.4 + progress * 0.5,
                    backgroundImage: `radial-gradient(circle at 52% 48%, ${moodSpec.hex}92 0%, ${moodSpec.washHex}36 56%, rgba(246,241,231,0) 84%)`,
                    mixBlendMode: 'multiply',
                    filter: 'blur(8px)',
                  } as ViewStyle,
                ]}
              />
              {drops.map((d, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.webDrop,
                    {
                      left: d.x - d.radius,
                      top: d.y - d.radius,
                      width: d.radius * 2,
                      height: d.radius * 2,
                      borderRadius: d.radius,
                      opacity: d.opacity,
                      backgroundImage: `radial-gradient(circle, ${moodSpec.hex}88 0%, ${moodSpec.washHex}24 58%, rgba(246,241,231,0) 88%)`,
                      mixBlendMode: 'multiply',
                      filter: 'blur(7px)',
                    } as ViewStyle,
                  ]}
                />
              ))}
            </>
          ) : (
            <Canvas style={styles.skiaCanvas}>
              <Oval x={36} y={32} width={248} height={184} opacity={0.45 + progress * 0.4}>
                <RadialGradient
                  c={vec(160, 124)}
                  r={124}
                  colors={[moodSpec.hex, moodSpec.washHex, 'rgba(246,241,231,0)']}
                />
                <BlurMask blur={16} style="normal" />
              </Oval>
              {drops.map((d, idx) => (
                <Circle key={idx} cx={d.x} cy={d.y} r={d.radius} color={moodSpec.hex} opacity={d.opacity}>
                  <BlurMask blur={10} style="normal" />
                </Circle>
              ))}
            </Canvas>
          )}
        </View>

        {/* 중앙 먹빛 안료 인장 정보 */}
        <View pointerEvents="none" style={styles.canvasFooter}>
          <KText style={styles.canvasMoodName}>{moodSpec.name}</KText>
          <KText style={styles.canvasPrompt}>{t('stageA.ink.touchPrompt')}</KText>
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

      {/* 5대 광물 안료 먹빛 스와치 (단일 가로 1행 · 4px 검정 선택 링 0%) */}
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
            addInkStroke(160, 125);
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
  canvasFrame: {
    height: 256,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#EFE8DA',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.22)',
  },
  canvasBgImg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.72,
  },
  canvasPaperVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(246, 241, 231, 0.42)',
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
  skiaCanvas: {
    width: 320,
    height: 256,
  },
  webBloomOuter: {
    position: 'absolute',
    width: 240,
    height: 190,
    borderRadius: 120,
  },
  webBloomInner: {
    position: 'absolute',
    width: 152,
    height: 152,
    borderRadius: 76,
  },
  webDrop: {
    position: 'absolute',
  },
  canvasFooter: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
    backgroundColor: 'rgba(246, 241, 231, 0.88)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.14)',
  },
  canvasMoodName: {
    fontFamily: SERIF,
    fontSize: 15,
    color: BIBLE_PALETTE.ink,
    letterSpacing: track.serif(15),
  },
  canvasPrompt: {
    fontFamily: SANS,
    fontSize: 12,
    color: '#5E554B',
    marginTop: 2,
  },
  densityCard: {
    backgroundColor: '#FCF9F2',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.14)',
    gap: 8,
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
    minHeight: 74,
    borderRadius: 12,
    paddingVertical: 10,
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
