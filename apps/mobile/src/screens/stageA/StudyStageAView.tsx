// Stage A 모듈 ① 살아있는 3슬롯 한옥 서실 (StudyStageAView / LivingStudyCanvas).
// - 깨끗한 3슬롯 한옥 정본(study-base-3slot.jpg) + 황혼/설경(study-winter-twilight.jpg) + 야간(study-night-diorama.jpg).
// - Slot A(0.145, 0.242) · Slot B(0.855, 0.248) · Slot C(0.560, 0.662 폭솜 좌측 회피) 실소품 배치 및 18종 교체 드로어.
// - UFO 원반 0% (방향성 방사 AO 그림자만), 과녁 핀 0% (4px 반딧불 미세 반짝임), 폭솜 scaleX >= 0 불변.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BIBLE_PALETTE,
  KOREA_CITIES_17,
  STUDY_PROPS_18,
  STUDY_SLOT_COORDS,
  getEpisodeByNight,
  getInkMoodSpec,
  getStageABackgroundSource,
  getStudyPropImage,
  resolveAtmosphere,
  resolveBibleTimeSlot,
  resolveSolarTerm,
  type InkMoodId,
  type KoreaCitySpec,
  type PropSlot,
  type StudyPropSpec,
  type WeatherCondition,
} from '../../data/worldBible';
import { triggerHaptic } from '../../feedback/haptics';
import { t } from '../../i18n';
import { MungsilFriendPlush, PlushMongmangi } from '../../render/PlushMongmangi';
import { useReduceMotion } from '../../render/reduceMotion';
import { KText, SANS, SERIF, track } from '../../ui/type';

export interface PlacedPropsState {
  readonly slotA: string;
  readonly slotB: string;
  readonly slotC: string;
}

export interface StudyStageAViewProps {
  readonly nowMs: number;
  readonly nightCount: number;
  readonly activeMood: InkMoodId;
  readonly selectedCityId: string;
  readonly placedProps: PlacedPropsState;
  readonly initialDrawerOpen?: boolean;
  readonly onSelectCity: (cityId: string) => void;
  readonly onChangeProp: (slot: PropSlot, propId: string) => void;
  readonly onOpenInkRitual: () => void;
  readonly onOpenNightAsmr: () => void;
  readonly onOpenSecretLetter?: () => void;
  readonly onBackToClassic?: () => void;
}

const WEATHER_KEY_MAP: Record<
  WeatherCondition,
  'stageA.study.weather.clear' | 'stageA.study.weather.cloudy' | 'stageA.study.weather.rain' | 'stageA.study.weather.snow'
> = {
  clear: 'stageA.study.weather.clear',
  cloudy: 'stageA.study.weather.cloudy',
  rain: 'stageA.study.weather.rain',
  snow: 'stageA.study.weather.snow',
};

const SLOT_LABEL_KEYS: Record<PropSlot, 'stageA.study.slotA' | 'stageA.study.slotB' | 'stageA.study.slotC'> = {
  slotA: 'stageA.study.slotA',
  slotB: 'stageA.study.slotB',
  slotC: 'stageA.study.slotC',
};

/** 4px 미세 반딧불 어포던스 (과녁 핀·4px 검정 선택 링 0%) */
function FireflyHint({ active }: { active?: boolean }) {
  const reducedMotion = useReduceMotion();
  const glow = useSharedValue(0.45);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(glow);
      glow.value = 0.65;
      return;
    }
    glow.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.32, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(glow);
  }, [glow, reducedMotion]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: active ? 1.25 : 1 }],
  }));

  return <Animated.View pointerEvents="none" style={[styles.fireflyDot, animStyle]} />;
}

/** UFO 원반 0% — 테두리 없는 방향성 방사 AO 그림자만 */
function RadialAoShadow({ width, height }: { width: number; height: number }) {
  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents="none"
        style={[
          styles.aoShadowBase,
          {
            width,
            height,
            backgroundImage:
              'radial-gradient(ellipse at 50% 50%, rgba(34,21,10,0.38) 0%, rgba(34,21,10,0.16) 46%, rgba(34,21,10,0) 74%)',
          } as ViewStyle,
        ]}
      />
    );
  }
  return (
    <View
      pointerEvents="none"
      style={[
        styles.aoShadowBase,
        {
          width,
          height,
          borderRadius: width / 2,
          backgroundColor: 'rgba(34, 21, 10, 0.22)',
        },
      ]}
    />
  );
}

/** [M2] 756×1344 원화의 resizeMode="cover" 변환 행렬 순수 계산 (기기 화면비 무관 3슬롯 정밀 고정) */
export function computeCoverTransform(containerW: number, containerH: number, srcW = 756, srcH = 1344) {
  const scale = Math.max(containerW / srcW, containerH / srcH);
  const imgW = srcW * scale;
  const imgH = srcH * scale;
  const offsetX = (containerW - imgW) / 2;
  const offsetY = (containerH - imgH) / 2;
  return { imgW, imgH, offsetX, offsetY };
}

/** [L3] Reanimated 창호지 영역 내부 저부하 계절·날씨 입자 (Reduced Motion 시 정지) */
function AnimatedParticleDot({
  leftPct,
  topPct,
  size,
  opacity,
  weather,
  durationMs,
  delayMs,
}: {
  readonly leftPct: `${number}%`;
  readonly topPct: `${number}%`;
  readonly size: number;
  readonly opacity: number;
  readonly weather: WeatherCondition;
  readonly durationMs: number;
  readonly delayMs: number;
}) {
  const reducedMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }
    const timer = setTimeout(() => {
      progress.value = withRepeat(
        withTiming(1, { duration: durationMs, easing: Easing.linear }),
        -1,
        false,
      );
    }, delayMs);
    return () => {
      clearTimeout(timer);
      cancelAnimation(progress);
    };
  }, [progress, reducedMotion, durationMs, delayMs]);

  const animStyle = useAnimatedStyle(() => {
    const travelY = weather === 'rain' ? 96 : weather === 'snow' ? 76 : 22;
    const driftX = weather === 'snow' ? Math.sin(progress.value * Math.PI * 2) * 8 : weather === 'rain' ? -14 * progress.value : 0;
    const alpha = Math.sin(progress.value * Math.PI) * opacity;
    return {
      opacity: reducedMotion ? opacity * 0.7 : alpha,
      transform: [{ translateX: driftX }, { translateY: progress.value * travelY }],
    };
  });

  return (
    <Animated.View
      style={[
        weather === 'rain' ? styles.rainStreak : styles.snowFlake,
        {
          left: leftPct,
          top: topPct,
          width: weather === 'rain' ? 1.5 : size,
          height: weather === 'rain' ? 14 : size,
          backgroundColor:
            weather === 'snow'
              ? 'rgba(255, 252, 245, 0.90)'
              : weather === 'rain'
                ? 'rgba(218, 232, 242, 0.58)'
                : 'rgba(248, 228, 186, 0.65)',
        },
        animStyle,
      ]}
    />
  );
}

function AmbientWeatherParticles({ weather }: { weather: WeatherCondition }) {
  const seeds = useMemo(
    () => [
      { left: '14%' as const, top: '6%' as const, size: 4, opacity: 0.72, dur: 4600, delay: 0 },
      { left: '26%' as const, top: '18%' as const, size: 3, opacity: 0.56, dur: 5200, delay: 600 },
      { left: '37%' as const, top: '10%' as const, size: 4.5, opacity: 0.66, dur: 4900, delay: 1100 },
      { left: '48%' as const, top: '24%' as const, size: 3, opacity: 0.48, dur: 5500, delay: 300 },
      { left: '72%' as const, top: '12%' as const, size: 3.5, opacity: 0.58, dur: 4700, delay: 900 },
      { left: '84%' as const, top: '20%' as const, size: 4, opacity: 0.64, dur: 5100, delay: 1400 },
    ],
    [],
  );

  if (weather === 'cloudy') return null;

  return (
    <View pointerEvents="none" style={styles.windowClipLayer}>
      {seeds.map((s, idx) => (
        <AnimatedParticleDot
          key={idx}
          leftPct={s.left}
          topPct={s.top}
          size={s.size}
          opacity={s.opacity}
          weather={weather}
          durationMs={s.dur}
          delayMs={s.delay}
        />
      ))}
    </View>
  );
}

export function LivingStudyCanvas({
  nowMs,
  nightCount,
  activeMood,
  selectedCityId,
  placedProps,
  initialDrawerOpen = false,
  onSelectCity,
  onChangeProp,
  onOpenInkRitual,
  onOpenNightAsmr,
  onOpenSecretLetter,
  onBackToClassic,
}: StudyStageAViewProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [petBounce, setPetBounce] = useState(0);
  const [poksomBounce, setPoksomBounce] = useState(0);
  const [mongPose, setMongPose] = useState<'01-idle-welcome' | '04-pet-purr'>('01-idle-welcome');
  const [speechOverride, setSpeechOverride] = useState<string | null>(null);
  const [propDrawerSlot, setPropDrawerSlot] = useState<PropSlot | null>(initialDrawerOpen ? 'slotA' : null);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const petTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (petTimerRef.current) clearTimeout(petTimerRef.current);
    };
  }, []);

  const solarTerm = useMemo(() => resolveSolarTerm(nowMs), [nowMs]);
  const timeSlot = useMemo(() => resolveBibleTimeSlot(nowMs), [nowMs]);
  const atmosphere = useMemo(() => resolveAtmosphere(solarTerm.season, timeSlot), [solarTerm.season, timeSlot]);
  const episode = useMemo(() => getEpisodeByNight(nightCount), [nightCount]);
  const moodSpec = useMemo(() => getInkMoodSpec(activeMood), [activeMood]);
  const city: KoreaCitySpec = useMemo(
    () => KOREA_CITIES_17.find((c) => c.id === selectedCityId) ?? KOREA_CITIES_17[0]!,
    [selectedCityId],
  );

  // 낮/겨울황혼/야간 배경 자동 선택 (정본 3슬롯 한옥 우선)
  const bgSource = useMemo(() => {
    if (timeSlot === 'night') return getStageABackgroundSource('study-night-diorama');
    if (timeSlot === 'dusk' && city.defaultWeather === 'snow') {
      return getStageABackgroundSource('study-winter-twilight');
    }
    return getStageABackgroundSource('study-base-3slot');
  }, [timeSlot, city.defaultWeather]);

  const stageHeight = Math.max(430, Math.min(545, Math.round(height * 0.62)));
  const cover = useMemo(() => computeCoverTransform(width, stageHeight, 756, 1344), [width, stageHeight]);

  const handlePetMong = () => {
    triggerHaptic('pet');
    setPetBounce((k) => k + 1);
    setMongPose('04-pet-purr');
    setSpeechOverride(t('stageA.study.mongPurr'));
    if (petTimerRef.current) clearTimeout(petTimerRef.current);
    petTimerRef.current = setTimeout(() => {
      setMongPose('01-idle-welcome');
      setSpeechOverride(null);
    }, 2400);
  };

  const handleTapPoksom = () => {
    triggerHaptic('meal');
    setPoksomBounce((k) => k + 1);
    setSpeechOverride(t('stageA.study.poksomLine'));
  };

  const handleTapSlot = (slot: PropSlot) => {
    triggerHaptic('pet');
    const prop = STUDY_PROPS_18.find((p) => p.propId === placedProps[slot]);
    if (prop) setSpeechOverride(prop.loreLine);
    setPropDrawerSlot(slot);
  };

  const slotsList: readonly PropSlot[] = ['slotA', 'slotB', 'slotC'];
  const drawerProps: readonly StudyPropSpec[] = useMemo(
    () => (propDrawerSlot ? STUDY_PROPS_18.filter((p) => p.slot === propDrawerSlot) : []),
    [propDrawerSlot],
  );

  const activeLine = speechOverride ?? episode.dayLine;

  return (
    <View style={styles.container} testID="stage-a-study-view">
      {/* 상단 풀블리드 3슬롯 살아있는 한옥 서실 스테이지 */}
      <View style={[styles.stageWrap, { height: stageHeight }]}>
        <Image source={bgSource} style={styles.stageBgImage} resizeMode="cover" />

        {/* 창밖 계절·날씨 미세 파티클 */}
        <AmbientWeatherParticles weather={city.defaultWeather} />

        {/* 하단 한지 자연 페더링 (단절선 0%) */}
        {Platform.OS === 'web' && (
          <View
            pointerEvents="none"
            style={[
              styles.bottomFeather,
              {
                backgroundImage: `linear-gradient(to bottom, rgba(246,241,231,0) 0%, ${BIBLE_PALETTE.hanji} 94%)`,
              } as ViewStyle,
            ]}
          />
        )}

        {/* 최상단 정갈한 메타 헤더 (절기 · 수동 도시 날씨 · 누적 밤) */}
        <View style={[styles.topHeader, { paddingTop: Math.max(insets.top + 10, 18) }]}>
          <Pressable
            onPress={() => setCityPickerOpen(true)}
            style={styles.metaPill}
            accessibilityRole="button"
            accessibilityLabel={t('stageA.study.citySelectA11y')}
            testID="study-city-weather-btn"
          >
            <View style={[styles.moodDot, { backgroundColor: moodSpec.hex }]} />
            <KText style={styles.metaText}>
              {`${solarTerm.name} · ${city.name} ${t(WEATHER_KEY_MAP[city.defaultWeather])}`}
            </KText>
          </Pressable>

          <View style={styles.topRightRow}>
            {onBackToClassic && (
              <Pressable
                onPress={onBackToClassic}
                style={styles.classicBtn}
                accessibilityRole="button"
                accessibilityLabel={t('stageA.study.enterClassic')}
                testID="study-back-classic-btn"
              >
                <KText style={styles.classicBtnText}>{t('stageA.study.enterClassic')}</KText>
              </Pressable>
            )}
            <View style={styles.nightsPill} testID="study-nights-badge">
              <KText style={styles.nightsText}>{t('stageA.study.nightsBadge', { n: nightCount })}</KText>
            </View>
          </View>
        </View>

        {/* 절제된 한지 말풍선 (상단 좌·중앙 여백 배치, 캐릭터 귀 0px 겹침) */}
        <View style={styles.speechArea} pointerEvents="none">
          <View style={styles.speechBubble}>
            <KText style={styles.speechText} numberOfLines={2}>
              {activeLine}
            </KText>
          </View>
        </View>

        {/* [M2] 3슬롯 실소품 배치 — STUDY_SLOT_COORDS 단일 소스 + 756×1344 cover 변환 행렬 정밀 고정 */}
        {slotsList.map((slot) => {
          const coord = STUDY_SLOT_COORDS[slot];
          const propId = placedProps[slot];
          const propSpec = STUDY_PROPS_18.find((p) => p.propId === propId) ?? STUDY_PROPS_18[0]!;
          const boxW = coord.widthPt;
          const boxH = coord.heightPt;
          const anchorX = cover.offsetX + cover.imgW * coord.xRatio;
          const anchorY = cover.offsetY + cover.imgH * coord.yRatio;
          const leftPx = Math.round(anchorX - boxW / 2);
          const topPx = Math.round(anchorY - boxH * coord.anchorY);
          return (
            <Pressable
              key={slot}
              onPress={() => handleTapSlot(slot)}
              style={[
                styles.propAnchor,
                {
                  left: Math.max(8, Math.min(width - boxW - 8, leftPx)),
                  top: Math.max(72, Math.min(stageHeight - boxH - 22, topPx)),
                  width: boxW,
                  height: boxH,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('stageA.study.slotPropA11y', { slot: t(SLOT_LABEL_KEYS[slot]), name: propSpec.name })}
              testID={`study-prop-${slot}`}
            >
              <View style={styles.propShadowWrap}>
                <RadialAoShadow width={Math.round(boxW * 0.68)} height={11} />
              </View>
              <Image
                source={getStudyPropImage(propId)}
                style={{ width: boxW * 0.84, height: boxH * 0.86 }}
                resizeMode="contain"
              />
              <View style={styles.propFireflyPos}>
                <FireflyHint active={propDrawerSlot === slot} />
              </View>
            </Pressable>
          );
        })}

        {/* 좌측 방문 친구 폭솜 (정면 기준 왼쪽 귀 접힘 불변 · scaleX >= 0) */}
        <Pressable
          onPress={handleTapPoksom}
          style={[
            styles.poksomWrap,
            {
              left: Math.round(width * 0.14),
              bottom: 24,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('dayStudio.friend.poksom')}
          testID="study-friend-poksom"
        >
          <MungsilFriendPlush friendId="poksom" size={114} bounceKey={poksomBounce} />
        </Pressable>

        {/* 중앙-우측 리빙 몽망이 (호흡 · 쓰다듬기 · 붓 꼬리 반응 · 방사 AO 그림자) */}
        <Pressable
          onPress={handlePetMong}
          style={[
            styles.mongWrap,
            {
              right: Math.round(width * 0.12),
              bottom: 18,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('stageA.study.petHint')}
          testID="study-plush-mong"
        >
          <PlushMongmangi pose={mongPose} size={156} bounceKey={petBounce} breathing />
        </Pressable>
      </View>

      {/* 하단 한지 카드: 오늘의 절기·기억 한 줄 + 원탭 진입 문 2개 */}
      <View style={styles.lowerPanel}>
        <View style={styles.memoryCard}>
          <View style={styles.memoryTopRow}>
            <View style={[styles.inkSwatchSmall, { backgroundColor: moodSpec.hex }]} />
            <KText style={styles.memoryMoodTitle} numberOfLines={1}>{moodSpec.name}</KText>
            {onOpenSecretLetter && nightCount >= 7 && (
              <Pressable
                onPress={onOpenSecretLetter}
                style={styles.letterEntryChip}
                accessibilityRole="button"
                accessibilityLabel={t('stageA.study.letterChip')}
                testID="study-secret-letter-btn"
              >
                <KText style={styles.letterEntryChipText}>{t('stageA.study.letterChip')}</KText>
              </Pressable>
            )}
            <Pressable
              onPress={() => setPropDrawerSlot('slotA')}
              style={styles.propOpenChip}
              accessibilityRole="button"
              accessibilityLabel={t('stageA.study.propDrawerTitle')}
              testID="study-open-props-btn"
            >
              <KText style={styles.propOpenChipText}>{t('stageA.study.propDrawerTitle')}</KText>
            </Pressable>
          </View>
          <KText style={styles.memoryQuote} numberOfLines={2}>
            {`${solarTerm.line} ${atmosphere.line}`}
          </KText>

          <View style={styles.doorRow}>
            <Pressable
              onPress={() => {
                triggerHaptic('pet');
                onOpenInkRitual();
              }}
              style={[styles.doorPrimary, { backgroundColor: BIBLE_PALETTE.ink }]}
              accessibilityRole="button"
              accessibilityLabel={t('stageA.study.door.ink')}
              testID="study-door-ink"
            >
              <KText style={styles.doorPrimaryText}>{t('stageA.study.door.ink')}</KText>
            </Pressable>

            <Pressable
              onPress={() => {
                triggerHaptic('meal');
                onOpenNightAsmr();
              }}
              style={styles.doorSecondary}
              accessibilityRole="button"
              accessibilityLabel={t('stageA.study.door.night')}
              testID="study-door-night"
            >
              <KText style={styles.doorSecondaryText}>{t('stageA.study.door.night')}</KText>
            </Pressable>
          </View>
        </View>
      </View>

      {/* 18종 3슬롯 서실 소품 교체 드로어 */}
      <Modal
        visible={propDrawerSlot !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPropDrawerSlot(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.drawerSheet} testID="study-prop-drawer">
            <View style={styles.drawerHeader}>
              <View>
                <KText style={styles.drawerTitle}>{t('stageA.study.propDrawerTitle')}</KText>
                <KText style={styles.drawerSub}>{t('stageA.study.propDrawerSub')}</KText>
              </View>
              <Pressable
                onPress={() => setPropDrawerSlot(null)}
                style={styles.closeBtn}
                accessibilityRole="button"
                accessibilityLabel={t('stageA.study.close')}
              >
                <KText style={styles.closeBtnText}>{t('stageA.study.close')}</KText>
              </Pressable>
            </View>

            <View style={styles.slotTabs}>
              {slotsList.map((s) => {
                const active = propDrawerSlot === s;
                return (
                  <Pressable
                    key={s}
                    onPress={() => setPropDrawerSlot(s)}
                    style={[styles.slotTab, active && styles.slotTabActive]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                  >
                    <KText style={[styles.slotTabText, active && styles.slotTabTextActive]}>
                      {t(SLOT_LABEL_KEYS[s])}
                    </KText>
                  </Pressable>
                );
              })}
            </View>

            <ScrollView style={styles.propList} contentContainerStyle={styles.propListContent}>
              {drawerProps.map((item) => {
                const isPlaced = propDrawerSlot ? placedProps[propDrawerSlot] === item.propId : false;
                return (
                  <Pressable
                    key={item.propId}
                    onPress={() => {
                      if (!propDrawerSlot) return;
                      triggerHaptic('meal');
                      onChangeProp(propDrawerSlot, item.propId);
                      setSpeechOverride(item.loreLine);
                    }}
                    style={[styles.propRow, isPlaced && styles.propRowSelected]}
                    accessibilityRole="button"
                    accessibilityLabel={item.name}
                  >
                    <Image source={getStudyPropImage(item.propId)} style={styles.propRowThumb} resizeMode="contain" />
                    <View style={styles.propRowBody}>
                      <View style={styles.propRowTitleLine}>
                        <KText style={styles.propRowName}>{item.name}</KText>
                        <KText style={item.tier === 'free' ? styles.tierTagFree : styles.tierTagPass}>
                          {isPlaced
                            ? t('stageA.study.propPlaced')
                            : item.tier === 'free'
                              ? t('stageA.study.propFree')
                              : t('stageA.study.propPass')}
                        </KText>
                      </View>
                      <KText style={styles.propRowLore} numberOfLines={1}>
                        {item.loreLine}
                      </KText>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* R11 무권한 17개 광역시도 수동 날씨 선택 모달 */}
      <Modal
        visible={cityPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCityPickerOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.drawerSheet} testID="study-city-picker">
            <View style={styles.drawerHeader}>
              <View style={styles.headerTextWrap}>
                <KText style={styles.drawerTitle}>{t('stageA.study.cityPickerTitle')}</KText>
                <KText style={styles.drawerSub}>{t('stageA.study.cityPickerSub')}</KText>
              </View>
              <Pressable
                onPress={() => setCityPickerOpen(false)}
                style={styles.closeBtn}
                accessibilityRole="button"
                accessibilityLabel={t('stageA.study.close')}
              >
                <KText style={styles.closeBtnText}>{t('stageA.study.close')}</KText>
              </Pressable>
            </View>
            <ScrollView style={styles.cityGridWrap} contentContainerStyle={styles.cityGrid}>
              {KOREA_CITIES_17.map((c) => {
                const selected = c.id === city.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => {
                      triggerHaptic('pet');
                      onSelectCity(c.id);
                      setCityPickerOpen(false);
                    }}
                    style={[styles.cityChip, selected && styles.cityChipSelected]}
                    accessibilityRole="button"
                    accessibilityLabel={c.name}
                  >
                    <KText style={[styles.cityChipName, selected && styles.cityChipNameSelected]}>{c.name}</KText>
                    <KText style={[styles.cityChipWeather, selected && styles.cityChipNameSelected]}>
                      {t(WEATHER_KEY_MAP[c.defaultWeather])}
                    </KText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export const StudyStageAView = LivingStudyCanvas;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BIBLE_PALETTE.hanji,
  },
  stageWrap: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#E7DEC9',
  },
  stageBgImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  windowClipLayer: {
    position: 'absolute',
    top: '27%',
    left: '6%',
    right: '6%',
    height: '38%',
    overflow: 'hidden',
  },
  topRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  classicBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: 'rgba(246, 241, 231, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.20)',
  },
  classicBtnText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: BIBLE_PALETTE.ink,
  },
  letterEntryChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(194, 73, 43, 0.12)',
  },
  letterEntryChipText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: BIBLE_PALETTE.seal,
  },
  snowFlake: {
    position: 'absolute',
    borderRadius: 99,
  },
  rainStreak: {
    position: 'absolute',
    borderRadius: 2,
    transform: [{ rotate: '12deg' }],
  },
  bottomFeather: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 76,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 4,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    borderRadius: 999,
    backgroundColor: 'rgba(246, 241, 231, 0.90)',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.20)',
  },
  moodDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  metaText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: BIBLE_PALETTE.ink,
  },
  nightsPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: 'rgba(26, 35, 50, 0.86)',
  },
  nightsText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: BIBLE_PALETTE.hanji,
  },
  speechArea: {
    marginTop: 4,
    paddingHorizontal: 22,
    alignItems: 'center',
    zIndex: 3,
  },
  speechBubble: {
    maxWidth: 224,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(252, 249, 242, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.16)',
  },
  speechText: {
    fontFamily: SERIF,
    fontSize: 14,
    lineHeight: 20,
    color: BIBLE_PALETTE.ink,
    textAlign: 'center',
    letterSpacing: track.serif(14),
  },
  propAnchor: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 3,
  },
  propShadowWrap: {
    position: 'absolute',
    bottom: 2,
    alignItems: 'center',
  },
  aoShadowBase: {
    alignSelf: 'center',
  },
  propFireflyPos: {
    position: 'absolute',
    bottom: 6,
    right: 6,
  },
  fireflyDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E5BE74',
  },
  poksomWrap: {
    position: 'absolute',
    zIndex: 4,
  },
  mongWrap: {
    position: 'absolute',
    zIndex: 5,
  },
  lowerPanel: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
    justifyContent: 'flex-start',
  },
  memoryCard: {
    backgroundColor: '#FCF9F2',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.16)',
    gap: 10,
  },
  memoryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inkSwatchSmall: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  memoryMoodTitle: {
    flex: 1,
    fontFamily: SERIF,
    fontSize: 14,
    color: BIBLE_PALETTE.ink,
    letterSpacing: track.serif(14),
  },
  propOpenChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(110, 75, 46, 0.10)',
  },
  propOpenChipText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: BIBLE_PALETTE.walnut,
  },
  memoryQuote: {
    fontFamily: SERIF,
    fontSize: 13,
    lineHeight: 20,
    color: '#4B433B',
  },
  doorRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  doorPrimary: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  doorPrimaryText: {
    fontFamily: SANS,
    fontSize: 14,
    fontWeight: '600',
    color: BIBLE_PALETTE.hanji,
  },
  doorSecondary: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    backgroundColor: 'rgba(110, 75, 46, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.24)',
  },
  doorSecondaryText: {
    fontFamily: SANS,
    fontSize: 14,
    fontWeight: '600',
    color: BIBLE_PALETTE.ink,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.56)',
    justifyContent: 'flex-end',
  },
  drawerSheet: {
    maxHeight: '72%',
    backgroundColor: BIBLE_PALETTE.hanji,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 26,
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.18)',
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  headerTextWrap: {
    flex: 1,
  },
  drawerTitle: {
    fontFamily: SERIF,
    fontSize: 18,
    color: BIBLE_PALETTE.ink,
    letterSpacing: track.serif(18),
  },
  drawerSub: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: '#5E554B',
    marginTop: 4,
  },
  closeBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: 'rgba(110, 75, 46, 0.10)',
  },
  closeBtnText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: BIBLE_PALETTE.ink,
  },
  slotTabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  slotTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(110, 75, 46, 0.08)',
  },
  slotTabActive: {
    backgroundColor: BIBLE_PALETTE.ink,
  },
  slotTabText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: '#5E554B',
  },
  slotTabTextActive: {
    color: BIBLE_PALETTE.hanji,
  },
  propList: {
    maxHeight: 320,
  },
  propListContent: {
    gap: 8,
    paddingBottom: 8,
  },
  propRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#FCF9F2',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.14)',
  },
  propRowSelected: {
    borderColor: BIBLE_PALETTE.seal,
    backgroundColor: '#F8EFE6',
  },
  propRowThumb: {
    width: 44,
    height: 44,
  },
  propRowBody: {
    flex: 1,
    gap: 3,
  },
  propRowTitleLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  propRowName: {
    fontFamily: SERIF,
    fontSize: 14,
    color: BIBLE_PALETTE.ink,
  },
  tierTagFree: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: '#4E6E64',
  },
  tierTagPass: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: BIBLE_PALETTE.walnut,
  },
  propRowLore: {
    fontFamily: SANS,
    fontSize: 12,
    color: '#5E554B',
  },
  cityGridWrap: {
    maxHeight: 320,
  },
  cityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 12,
  },
  cityChip: {
    width: '31%',
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#FCF9F2',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityChipSelected: {
    backgroundColor: BIBLE_PALETTE.ink,
    borderColor: BIBLE_PALETTE.ink,
  },
  cityChipName: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: BIBLE_PALETTE.ink,
  },
  cityChipWeather: {
    fontFamily: SANS,
    fontSize: 11,
    color: '#6A6056',
    marginTop: 2,
  },
  cityChipNameSelected: {
    color: BIBLE_PALETTE.hanji,
  },
});
