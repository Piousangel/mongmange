import { Canvas, Circle } from '@shopify/react-native-skia';
import { CHAR2_BASE_LOOK, COMB_REST, PALETTE, grammarOf } from '@mong/core';
import { useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLater } from '../lib/useLater';
import { PARAMS, clamp01, clock, ease, easeOut, springStep } from '../render/clock';
import { reduceMotion, useSyncReduceMotion } from '../render/reduceMotion';
import { NO_GAZE, gazeOffset, type Gaze } from '../render/gaze';
import { blinkAt, blinkShape, breathAt, wobble } from '../render/idle';
import { Mongmangi, REST_FRAME, type BodyFrame } from '../render/Mongmangi';
import { lockShape, petResponse } from '../render/shapeLock';
import { INTRO_AWOKE_DELAY_MS, introAskOpacity, introAskTop, introAwokeOpacity, introDoneDelayMs, introSkipBottom } from './first60';
import { Caption, Paper, SANS, SERIF, layout, styles as ui } from './ui';
import { t } from '../i18n';
import { KText, useFontScale } from '../ui/type';

const GRAMMAR = grammarOf(PARAMS.grammar);
const NEVER = 1e12;

/**
 * 첫 60초 감성 훅(아트 11절): 빈 한지(0~2초) → 방울 낙하 → 숨·먹빛 숨결 → 빗 돋음 → "만져 볼래요?"
 * → 첫 탭에 눈이 처음 열림 → 깜빡 → 탭한 자리 보기 → "먹빛이 눈을 떴어요" → 기쁨.
 * 인터럽트 규칙: 첫 탭이 오면 그 순간이 0이 되고, 원하면 '바로 만나기'로 강제 지연 없이 즉시 낮 홈으로 간다.
 */
export type IntroBeat = 'air' | 'drop' | 'wait' | 'open' | 'joy' | 'pet';

/** 앱 흐름에서 쓸 때의 고리. 없으면 스파이크 화면(?screen=intro) 그대로 */
export interface IntroHooks {
  /** 소리·햅틱 비트(시계 기준으로 한 번씩) */
  onBeat?: (b: IntroBeat) => void;
  /** 첫 탭(눈이 처음 열리는 순간). 탭 좌표(화면 px) */
  onFirstTap?: (x: number, y: number) => void;
  /** 눈 열림 뒤 연타 = 쓰다듬기 */
  onPet?: (x: number, y: number) => void;
  /** 기쁨까지 끝남 또는 즉시 진행 → 낮 홈으로 */
  onDone?: () => void;
}

/** captions = 개발용 소리·햅틱 자막(기본 끔, 개발 메뉴 또는 ?cap=1). art-bible 11절 0~2초는 '글자 없음' */
export function IntroScreen({
  hooks,
  captions = PARAMS.cap,
  shapeLock = false,
}: {
  hooks?: IntroHooks;
  captions?: boolean;
  /** 새 컨셉 v3(conceptV3): 몸 모양 변형 0 — 착지·숨·쓰다듬기·기쁨 눌림 없이 고개·번짐·빗·뜀·눈으로만(12-02 '말랑 변형 0', render/shapeLock) */
  shapeLock?: boolean;
} = {}) {
  const openedRef = useRef(false);
  const doneRef = useRef(false);
  const later = useLater();
  const fire = (b: IntroBeat) => hooks?.onBeat?.(b);
  const first = (x: number, y: number) => {
    if (openedRef.current) return;
    openedRef.current = true;
    hooks?.onFirstTap?.(x, y);
    later(() => {
      if (!doneRef.current) AccessibilityInfo.announceForAccessibility(t('intro.awoke'));
    }, INTRO_AWOKE_DELAY_MS);
  };
  const pet = (x: number, y: number) => hooks?.onPet?.(x, y);
  const done = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    hooks?.onDone?.();
  };
  const { width, height } = useWindowDimensions();
  useSyncReduceMotion();
  const insets = useSafeAreaInsets();
  const fs = useFontScale();
  const L = layout(width, height);
  // 새 컨셉 v3(shapeLock)는 캐릭터 정본 v2 몸(1.46 · 두 가닥 · 감 · 붓 꼬리) — 바닥선을 그 몸 높이로 맞춘다
  const look = shapeLock ? CHAR2_BASE_LOOK : undefined;
  const oy = L.oyFor(1, look?.shape.core.h);
  const t0 = useSharedValue(-1);
  const dropAt = useSharedValue(NEVER);
  const dropX = useSharedValue(L.cx);
  const openAt = useSharedValue(NEVER);
  const lastTap = useSharedValue({ x: L.cx, y: oy, at: -NEVER });
  const petAt = useSharedValue(-NEVER);
  const gaze = useSharedValue<Gaze>(NO_GAZE);
  const [caption, setCaption] = useState('');

  // 시작 시각 고정 + 기본 일정(탭이 없을 때)
  useAnimatedReaction(
    () => clock.value,
    (t) => {
      if (t0.value < 0) {
        t0.value = t;
        dropAt.value = t + 2000;
      }
    },
  );

  const landAt = useDerivedValue(() => dropAt.value + (reduceMotion.value ? 300 : 400));

  // 탭 처리(제스처 worklet과 스크린리더 동작이 같이 쓴다)
  const handleTap = (ex: number, ey: number, onUI: boolean) => {
    'worklet';
    const e = { x: ex, y: ey };
    const t = clock.value;
    lastTap.value = { x: e.x, y: e.y, at: t };
    if (openAt.value < NEVER) {
      // 눈 열림 뒤 연타: 비트를 앞당기지 않고 쓰다듬기 반응 + 그쪽 보기만
      petAt.value = t;
      gaze.value = { x: e.x, y: e.y, at: t, holdMs: 1500 };
      if (onUI) runOnJS(pet)(e.x, e.y);
      else pet(e.x, e.y);
      return;
    }
    if (onUI) runOnJS(first)(e.x, e.y);
    else first(e.x, e.y);
    if (t < dropAt.value) {
      // 빈 한지에 탭: 탭한 자리 위에서 바로 떨어진다(가로 가운데 ±20%로 보정)
      dropAt.value = t;
      dropX.value = Math.min(Math.max(e.x, width * 0.3), width * 0.7);
    }
    openAt.value = Math.max(t, dropAt.value + (reduceMotion.value ? 300 : 400));
  };
  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      handleTap(e.x, e.y, true);
    },
  });

  // 먹물 깨어남 숨결 번짐(한지 위 미세한 원형 기운, OS 동작 줄이기면 정지)
  const auraR = useDerivedValue(() => {
    const rm = reduceMotion.value;
    const t = clock.value;
    const land = landAt.value;
    const open = openAt.value;
    if (t < land) return L.wpx * 0.5;
    const base = L.wpx * 1.05;
    if (rm) return open < NEVER ? base * 1.1 : base;
    const b = breathAt(t - land, 3200);
    const bloom = t >= open ? 0.18 * Math.sin(clamp01((t - open) / 1400) * Math.PI) : 0;
    return base * (1 + 0.05 * b + bloom);
  });
  const auraOpacity = useDerivedValue(() => {
    const t = clock.value;
    const land = landAt.value;
    if (t < land) return 0;
    const k = clamp01((t - land) / 700);
    return 0.075 * k;
  });

  const frame = useDerivedValue<BodyFrame>(() => {
    const rm = reduceMotion.value;
    const t = clock.value;
    const land = landAt.value;
    const open = openAt.value;
    // 낙하(400ms, 가속) — 화면 위쪽에서
    let y = oy;
    let sx = 1;
    let sy = 1;
    let ink = 1;
    if (t < dropAt.value) ink = 0;
    else if (t < land) {
      const k = (t - dropAt.value) / 400;
      if (rm) {
        ink = clamp01((t - dropAt.value) / 300);
      } else {
        y = -0.1 * height + (oy + 0.1 * height) * k * k;
        sx = 0.82;
        sy = 1.18;
      }
    } else if (!rm) {
      // 착지: 눌렸다가 감쇠하며 돌아옴
      const d = t - land;
      const sq = Math.exp(-d / 140) * Math.cos(d / 55);
      sx = 1 + 0.16 * sq;
      sy = 1 - 0.2 * sq;
    }
    const alive = t >= land;
    const b = alive && !rm ? breathAt(t - land, 2800) : 0;
    sx *= 1 - 0.01 * b;
    sy *= 1 + 0.02 * b;
    // 기다림 떨림(6초, 9초): 진폭 0.02W, 짧게
    if (!rm && open >= NEVER) {
      const w6 = wobble(t - t0.value - 6000, 9, 5) + wobble(t - t0.value - 9000, 9, 5);
      sx += 0.02 * w6;
    }
    // 쓰다듬기: v2 = 눌림 0.9 · 100ms → 복원, v3 = 몸 모양 그대로 고개·번짐·빗(shapeLock)
    const petR = petResponse(t - petAt.value, rm, shapeLock);
    sx *= petR.sx;
    sy *= petR.sy;
    // 빗: 착지 0.8초 뒤 0.6초에 걸쳐 돋음
    const combStart = Math.max(land + 800, t0.value + 3200);
    const grow = rm ? (t >= combStart ? 1 : 0) : ease((t - combStart) / 600);
    // 눈: 처음엔 먹이 덮고 있다. 열림 = 먹이 갈라지는 시작 120ms + 완성 900ms
    let blink = 1;
    if (t >= open) {
      const d = t - open;
      blink = rm ? 1 - clamp01(d / 200) : 1 - (d < 120 ? 0.25 * easeOut(d / 120) : 0.25 + 0.75 * easeOut((d - 120) / 900));
      // 열린 뒤 한 번 깜빡(80/40/120) → 그다음은 아이들 깜빡임
      blink = Math.max(blink, blinkShape(d - 1150));
      if (d > 6000) blink = Math.max(blink, blinkAt(t, open + 3500));
    }
    // 시선: 열림 뒤 깜빡 다음, 방금 탭한 지점을 본다(200ms 지연) → 1.5초 뒤 정면
    let g = gaze.value;
    if (open < NEVER && g.at < open) g = { x: lastTap.value.x, y: lastTap.value.y, at: open + 1300, holdMs: 1500 };
    const go = gazeOffset(g, t, dropX.value, y, L.wpx);
    // 기쁨: 열림 + 4.4초, 눈 ^ ^, 눌림 0.85 → 1.08 → 1.0, 0.1W 뜸, 빗 2회 튕김(+120ms). v3는 눌림 없이 뜸·빗·눈만(lockShape)
    const joyAt = open + 4400;
    const jd = t - joyAt;
    let eyeMix = 0;
    let hop = 0;
    let combAngle = COMB_REST.angle;
    let w0 = b * 1.2 + petR.combWobble;
    let w1 = b;
    let w2 = b * 0.8;
    if (jd >= 0 && jd < 2200) {
      eyeMix = jd < 120 ? jd / 120 : jd < 1800 ? 1 : 1 - (jd - 1800) / 400;
      if (!rm) {
        const press = jd < 120 ? jd / 120 : 0;
        const rel = jd >= 120 ? springStep(jd - 120, 10, 260) : 0;
        const squash = jd < 120 ? 1 - 0.15 * press : 0.85 + 0.15 * rel + 0.08 * Math.sin(Math.min((jd - 120) / 450, 1) * Math.PI);
        sy *= squash;
        sx *= 1 + (1 - squash) * 0.6;
        const hk = (jd - 160) / 520;
        hop = hk > 0 && hk < 1 ? 0.1 * 4 * hk * (1 - hk) : 0;
        const cd = jd - 120;
        const flick = wobble(cd, 3.2, 2.2);
        combAngle += 20 * Math.max(flick, 0) + 6 * flick;
        w0 += 8 * wobble(cd, 3.2, 2.2);
        w1 += 8 * wobble(cd - 30, 3.2, 2.2);
        w2 += 8 * wobble(cd - 60, 3.2, 2.2);
      }
    }
    // 번짐 고리: 착지 800ms 퍼짐, 눈 열림 1400ms 한 번 더
    let ringScale = alive ? (rm ? 1 : 0.35 + 0.65 * easeOut((t - land) / 800)) : 0.3;
    if (t >= open && !rm) ringScale *= 1 + 0.22 * Math.sin(clamp01((t - open) / 1400) * Math.PI);
    if (hop > 0) ringScale *= 1 - hop * 1.5;
    return {
      ...REST_FRAME,
      ox: dropX.value,
      oy: y,
      wpx: L.wpx,
      s: 1,
      combN: 0,
      comb: { ...COMB_REST, grow, angle: combAngle, wobble0: w0, wobble1: w1, wobble2: w2 },
      ...lockShape(shapeLock, sx, sy),
      hop,
      tilt: go.tilt + petR.tilt,
      bleed: petR.bleed,
      gx: go.gx,
      gy: go.gy,
      blink,
      eyeA: 'open',
      eyeB: 'joy',
      eyeMix,
      ink,
      ringScale,
      ringAlpha: alive ? 1 : 0,
    };
  });

  // 자막(소리·햅틱 타이밍) — 시계 기준으로 고른다
  useAnimatedReaction(
    () => {
      const t = clock.value;
      const land = landAt.value;
      const open = openAt.value;
      const t00 = t0.value;
      if (t >= open + 4400 && t < open + 5800) return "light 햅틱 ×2 · 허밍 3도 위"; // i18n-ignore: 개발 자막
      if (t >= open + 1300 && t < open + 2400) return "허밍 '응'"; // i18n-ignore: 개발 자막
      if (t >= open && t < open + 1300) return "soft 햅틱 · 허밍 '응?'"; // i18n-ignore: 개발 자막
      if (open >= NEVER && t >= t00 + 6000) return "낮은 허밍 '음…'"; // i18n-ignore: 개발 자막
      const combStart = Math.max(land + 800, t00 + 3200);
      if (t >= combStart && t < combStart + 900) return "아주 작은 '스—'"; // i18n-ignore: 개발 자막
      if (t >= land && t < land + 900) return "물방울 '톡' · soft 햅틱"; // i18n-ignore: 개발 자막
      if (t < (dropAt.value > t00 ? dropAt.value : t00 + 2000)) return '종이 위 공기음'; // i18n-ignore: 개발 자막
      return '';
    },
    (c, prev) => {
      if (c !== prev) runOnJS(setCaption)(c);
    },
  );

  // 소리 비트(자막과 같은 시각표). 같은 비트는 한 번만
  useAnimatedReaction(
    () => {
      const t = clock.value;
      const land = landAt.value;
      const open = openAt.value;
      const t00 = t0.value;
      if (t00 < 0) return '';
      if (open < NEVER && t >= open + introDoneDelayMs(reduceMotion.value)) return 'done';
      if (t >= open + 4400) return 'joy';
      if (t >= open) return 'open';
      if (t >= t00 + 9000) return 'wait2';
      if (t >= t00 + 6000) return 'wait';
      if (t >= land) return 'drop';
      return 'air';
    },
    (c, prev) => {
      if (c === prev || c === '') return;
      if (c === 'done') runOnJS(done)();
      else runOnJS(fire)((c === 'wait2' ? 'wait' : c) as IntroBeat);
    },
  );

  // 큰 글씨(200%)·소형 화면(320×568)에서도 안내 문장이 몽망이 머리·노치와 겹치지 않게 위로 비킨다
  const askTop = Math.max(insets.top + 24, introAskTop({ insetTop: insets.top, oy, wpx: L.wpx, fontScale: fs }));
  const skipBottom = introSkipBottom(insets.bottom);
  const askStyle = useAnimatedStyle(() => ({
    opacity: introAskOpacity(clock.value, t0.value, openAt.value, NEVER, reduceMotion.value),
    top: askTop,
  }));
  const awokeStyle = useAnimatedStyle(() => ({
    opacity: introAwokeOpacity(clock.value, openAt.value, NEVER, reduceMotion.value),
    top: askTop,
  }));

  const skipIntro = () => {
    if (!openedRef.current) first(L.cx, oy);
    done();
  };

  return (
    <View style={styles.root}>
      <GestureDetector gesture={tap}>
        <View
          style={styles.root}
          testID="intro"
          accessible
          accessibilityRole="button"
          accessibilityLabel={t('intro.a11y')}
          accessibilityHint={t('intro.a11yHint')}
          accessibilityActions={[{ name: 'activate', label: t('intro.a11yAction') }]}
          onAccessibilityAction={() => handleTap(L.cx, oy, false)}
        >
          <Canvas style={StyleSheet.absoluteFill} opaque>
            <Paper width={width} height={height} />
            <Circle cx={dropX} cy={oy} r={auraR} color={PALETTE.day.wash} opacity={auraOpacity} />
            <Mongmangi frame={frame} records={[]} mode={PARAMS.body} grammar={GRAMMAR} look={look} />
          </Canvas>
          <Animated.View style={[styles.ask, askStyle]} pointerEvents="none">
            <KText style={[ui.line, styles.askText]} maxFontSizeMultiplier={2}>
              {t('intro.ask')}
            </KText>
          </Animated.View>
          <Animated.View style={[styles.ask, awokeStyle]} pointerEvents="none">
            <KText style={[ui.line, styles.askText]} maxFontSizeMultiplier={2} testID="intro-awoke">
              {t('intro.awoke')}
            </KText>
          </Animated.View>
          {captions && <Caption text={caption} color={PALETTE.day.textSub} />}
        </View>
      </GestureDetector>
      {hooks?.onDone && (
        <View style={[styles.skipWrap, { bottom: skipBottom }]} pointerEvents="box-none">
          <Pressable
            onPress={skipIntro}
            style={styles.skipBtn}
            accessibilityRole="button"
            accessibilityLabel={t('intro.skip.a11y')}
            testID="intro-skip"
            hitSlop={8}
          >
            <KText style={styles.skipText} maxFontSizeMultiplier={2}>
              {t('intro.skip')}
            </KText>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  ask: { position: 'absolute', left: 0, right: 0 },
  askText: { position: 'relative', color: PALETTE.day.textSub, fontFamily: SERIF, fontSize: 14 },
  skipWrap: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  skipBtn: { minHeight: 44, minWidth: 116, paddingHorizontal: 18, paddingVertical: 10, justifyContent: 'center', alignItems: 'center', borderRadius: 22 },
  skipText: { fontFamily: SANS, fontSize: 13, color: PALETTE.day.textSub, opacity: 0.78, textAlign: 'center' },
});
