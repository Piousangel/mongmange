import { Canvas, Fill, Group, Oval, Shader } from '@shopify/react-native-skia';
import { CHAR2_BASE_LOOK, PALETTE, day7ClumsyRecords, day7Records, selectVisual } from '@mong/core';
import { useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { getArtV3Source } from '../assets/artV3Registry';
import { PARAMS, clamp01, clock } from '../render/clock';
import { useSyncReduceMotion } from '../render/reduceMotion';
import { nightFx } from '../render/shaders';
import { PlushMongmangi } from '../render/PlushMongmangi';
import { DayStudyHero } from './day/DayStudyHero';
import { SERIF, styles as ui } from './ui';
import { SEAL_GLYPH, dayName, nightName, t } from '../i18n';
import { useLocale } from '../i18n/react';
import { KText, localizeSerif } from '../ui/type';
import { CraftDock, MONG_COLORS, SealChip } from '../ui/v2';
import { pickSnackOrPetReaction, pickTodayMungsilVisit, resolveLocalTzOffsetMin, studyTimeSlotKst, type MongSnackOrPetAction } from '../content/daytimeContent';

export function HomeScreen({ day, startNight }: { day: number; startNight: boolean }) {
  useSyncReduceMotion();
  const locale = useLocale();
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<'day' | 'night'>(startNight ? 'night' : 'day');
  const [petCount, setPetCount] = useState(0);
  const [pose, setPose] = useState<'01-idle-welcome' | '03-eat-snack' | '04-pet-purr'>('01-idle-welcome');
  const [bubble, setBubble] = useState(() => pickSnackOrPetReaction('pet', 0, locale).dialogue);
  const nightAt = useSharedValue(startNight ? 0 : 1e12);
  const nowMs = Date.now();
  // M3: 기기 현지 시계 기준 낮/밤(해외 EN 사용자) · 비정상 오프셋은 fail-closed(밤)
  const localTzMin = resolveLocalTzOffsetMin();
  const daySlot = studyTimeSlotKst(nowMs, localTzMin);
  const visit = useMemo(() => pickTodayMungsilVisit(nowMs, null, locale, localTzMin), [nowMs, locale, localTzMin]);
  const records = useMemo(() => (day >= 7 ? (PARAMS.pose === 'clumsy' ? day7ClumsyRecords : day7Records)(PARAMS.attach) : []), [day]);
  const vis = selectVisual({ phase: 'awake', strokes: records });
  void vis;
  void CHAR2_BASE_LOOK;

  const onPet = () => {
    const next = petCount + 1;
    setPetCount(next);
    setPose('04-pet-purr');
    setBubble(pickSnackOrPetReaction('pet', next, locale).dialogue);
  };

  const onSnack = (action: MongSnackOrPetAction) => {
    const next = petCount + 1;
    setPetCount(next);
    setPose('03-eat-snack');
    setBubble(pickSnackOrPetReaction(action, next, locale).dialogue);
  };

  if (phase === 'night') {
    return (
      <View style={[styles.root, styles.nightRoot]} testID="home">
        <View style={styles.nightHero}>
          <Image
            source={getArtV3Source('bg-study-night-diorama')}
            style={styles.nightHeroBg}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          <View style={[styles.topBarOverlay, { top: insets.top + 10 }]}>
            <SealChip label={nightName(day >= 7 ? 6 : 0)} tone="night" serif />
            <SealChip label={t('dayStudio.sky.night')} tone="night" dotColor={MONG_COLORS.nightAmber} />
          </View>
          <View style={styles.nightPlushSpot}>
            <PlushMongmangi pose="08-night-sleep" size={196} nightGlow testID="night-home-plush" />
          </View>
          <Soothe since={nightAt} />
        </View>
        <View style={[styles.nightLower, { paddingBottom: insets.bottom + 14 }]}>
          <KText style={styles.nightHintText} serif="title">
            {t('dayStudio.walk.quietNotice')}
          </KText>
          <CraftDock
            night
            slots={[
              { id: 'care', label: t('dayStudio.dock.care'), propId: 'tool-inkstone', disabled: true, onPress: () => {} },
              { id: 'mood', label: t('dayStudio.dock.mood'), propId: 'tool-brush', disabled: true, onPress: () => {} },
              { id: 'sleep', label: t('dayStudio.dock.sleep'), propId: 'prop-moon-lantern', active: true, onPress: () => setPhase('day') },
            ]}
          />
        </View>
      </View>
    );
  }

  const headerNode = (
    <View style={styles.topBar}>
      <SealChip
        label={`${day >= 7 ? t('day.title', { day: dayName(6) }) : dayName(0)} · ${t('dayStudio.sky.day')}`}
        tone="hanji"
        dotColor={MONG_COLORS.sealRed}
      />
      <View style={styles.topRight}>
        <SealChip label={t('dayStudio.dropCount', { n: 12 })} tone="hanji" />
        <SealChip label={SEAL_GLYPH} tone="seal" serif compactSquare />
      </View>
    </View>
  );

  return (
    <View style={[styles.root, styles.dayRoot]} testID="home">
      <ScrollView
        contentContainerStyle={[styles.dayContent, { paddingBottom: insets.bottom + 14 }]}
        showsVerticalScrollIndicator={false}
      >
        <DayStudyHero
          timeSlot={daySlot === 'night' ? 'day' : daySlot}
          pose={pose}
          speechText={visit ? visit.friendDialogue : bubble}
          bounceKey={petCount}
          visitorFriendId={visit?.friendId ?? 'poksom'}
          topInset={insets.top}
          headerSlot={headerNode}
          onPet={onPet}
          onSnack={onSnack}
        />

        <View style={styles.dayLower}>
          <CraftDock
            slots={[
              { id: 'care', label: t('dayStudio.dock.care'), propId: 'tool-inkstone', onPress: onPet },
              { id: 'mood', label: t('dayStudio.dock.mood'), propId: 'tool-brush', onPress: () => onSnack('snack_yakgwa') },
              { id: 'friends', label: t('dayStudio.dock.friends'), propId: 'snack-gotgam', onPress: () => onSnack('snack_gotgam') },
              {
                id: 'sleep',
                label: t('dayStudio.dock.sleep'),
                propId: 'prop-moon-lantern',
                onPress: () => {
                  nightAt.value = clock.value;
                  setPhase('night');
                },
              },
            ]}
          />
        </View>
      </ScrollView>
    </View>
  );
}

/** 첫 밤 안심 문구 3초(아트 5절) — 조수가 다 찬 뒤부터 시계 기준 */
function Soothe({ since }: { since: { value: number } }) {
  const st = useAnimatedStyle(() => {
    const dt = clock.value - since.value;
    return { opacity: dt < 0 ? 0 : dt < 400 ? dt / 400 : dt < 3000 ? 1 : Math.max(0, 1 - (dt - 3000) / 400) };
  });
  return (
    <Animated.Text style={[localizeSerif([ui.line, { bottom: '25%', color: PALETTE.night.textSub, fontFamily: SERIF }], 'line'), st]} pointerEvents="none">
      {t('night.soothe')}
    </Animated.Text>
  );
}

/** 밤 수면: 화면 nres(기본 0.5 → 픽셀 1/4) 해상도 별도 캔버스를 늘려 붙인다(D-11 기본값) */
export function NightWater({ width, height, cx, cy }: { width: number; height: number; cx: number; cy: number }) {
  const k = PARAMS.nres;
  const w = Math.ceil(width * k);
  const h = Math.ceil(height * k);
  const u = useDerivedValue(() => ({ res: [w, h], time: clock.value / 1000, center: [cx * k, cy * k], octaves: PARAMS.octaves }));
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      <View style={{ width: w, height: h, transform: [{ translateX: (width - w) / 2 }, { translateY: (height - h) / 2 }, { scale: 1 / k }] }}>
        <Canvas style={{ width: w, height: h }} opaque>
          <Fill>
            <Shader source={nightFx} uniforms={u} />
          </Fill>
        </Canvas>
      </View>
    </View>
  );
}

/** 몸 둘레 물결 고리(6초 주기, 그날 획 수만큼 최대 3개) + 터치 잔물결 */
export function NightRings({
  frameOx,
  frameOy,
  wpx,
  s,
  nightK,
  ripple,
  strokes,
}: {
  frameOx: number;
  frameOy: number;
  wpx: number;
  s: number;
  nightK: { value: number };
  ripple: { value: { x: number; y: number; at: number } };
  strokes: number;
}) {
  const n = Math.max(1, Math.min(3, strokes || 1));
  const groundY = frameOy + 0.4 * s * wpx;
  const rings = Array.from({ length: n }, (_, i) => i);
  return (
    <Group>
      {rings.map((i) => (
        <Ring key={i} i={i} n={n} cx={frameOx} cy={groundY - 0.05 * wpx} wpx={wpx * s} nightK={nightK} gold={i === 0} />
      ))}
      <TouchRipple ripple={ripple} wpx={wpx} />
    </Group>
  );
}

function Ring({ i, n, cx, cy, wpx, nightK, gold }: { i: number; n: number; cx: number; cy: number; wpx: number; nightK: { value: number }; gold: boolean }) {
  const ph = useDerivedValue(() => (((clock.value / 6000 + i / n) % 1) + 1) % 1);
  const rect = useDerivedValue(() => {
    const r = (0.75 + 1.3 * ph.value) * wpx;
    return { x: cx - r, y: cy - r * 0.26, width: r * 2, height: r * 0.52 };
  });
  const op = useDerivedValue(() => nightK.value * Math.sin(ph.value * Math.PI) * (gold ? 0.55 : 0.7));
  return <Oval rect={rect} style="stroke" strokeWidth={gold ? 0.8 : 1} color={gold ? PALETTE.night.gold : '#5A6282'} opacity={op} />;
}

function TouchRipple({ ripple, wpx }: { ripple: { value: { x: number; y: number; at: number } }; wpx: number }) {
  const rect = useDerivedValue(() => {
    const k = clamp01((clock.value - ripple.value.at) / 1400);
    const r = (0.1 + 0.9 * k) * wpx;
    return { x: ripple.value.x - r, y: ripple.value.y - r * 0.3, width: r * 2, height: r * 0.6 };
  });
  const op = useDerivedValue(() => {
    const k = clamp01((clock.value - ripple.value.at) / 1400);
    return k >= 1 ? 0 : (1 - k) * 0.7;
  });
  return <Oval rect={rect} style="stroke" strokeWidth={1} color="#6A7294" opacity={op} />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  dayRoot: { backgroundColor: MONG_COLORS.hanjiBase },
  dayContent: { flexGrow: 1 },
  dayLower: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  nightRoot: { backgroundColor: MONG_COLORS.nightSurface, justifyContent: 'space-between' },
  nightHero: { flex: 1, position: 'relative', overflow: 'hidden' },
  nightHeroBg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  topBarOverlay: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 10 },
  nightPlushSpot: { position: 'absolute', bottom: 18, right: '10%', zIndex: 4 },
  nightLower: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  nightHintText: { fontFamily: SERIF, fontSize: 13.5, lineHeight: 20, color: MONG_COLORS.nightTextSub, textAlign: 'center' },
});
