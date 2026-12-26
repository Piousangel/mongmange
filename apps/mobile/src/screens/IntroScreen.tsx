import { CHAR2_BASE_LOOK, COMB_REST, PALETTE } from '@mong/core';
import { useRef, useState } from 'react';
import { AccessibilityInfo, Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { runOnJS, useAnimatedReaction, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getStudyPropSource } from '../assets/plushRegistry';
import { useLater } from '../lib/useLater';
import { PARAMS, clamp01, clock, ease, easeOut, springStep } from '../render/clock';
import { reduceMotion, useSyncReduceMotion } from '../render/reduceMotion';
import { NO_GAZE, gazeOffset, type Gaze } from '../render/gaze';
import { blinkAt, blinkShape, breathAt, wobble } from '../render/idle';
import { REST_FRAME, type BodyFrame } from '../render/Mongmangi';
import { PlushMongmangi } from '../render/PlushMongmangi';
import { lockShape, petResponse } from '../render/shapeLock';
import { INTRO_AWOKE_DELAY_MS, introDoneDelayMs } from './first60';
import { Caption, SANS, SERIF, layout } from './ui';
import { t } from '../i18n';
import { KText, track, useFontScale } from '../ui/type';
import { HanjiCard, MONG_COLORS, SealChip, TactileButton, WarmBubble } from '../ui/v2';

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
  const look = CHAR2_BASE_LOOK;
  const oy = L.oyFor(1, look.shape.core.h);
  const [awoke, setAwoke] = useState(false);
  const [petBounce, setPetBounce] = useState(0);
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

  const handleTap = (ex: number, ey: number) => {
    const tNow = clock.value;
    lastTap.value = { x: ex, y: ey, at: tNow };
    if (openAt.value < NEVER) {
      petAt.value = tNow;
      gaze.value = { x: ex, y: ey, at: tNow, holdMs: 1500 };
      setPetBounce((n) => n + 1);
      pet(ex, ey);
      return;
    }
    setAwoke(true);
    setPetBounce((n) => n + 1);
    first(ex, ey);
    if (tNow < dropAt.value) {
      dropAt.value = tNow;
      dropX.value = Math.min(Math.max(ex, width * 0.3), width * 0.7);
    }
    openAt.value = Math.max(tNow, dropAt.value + (reduceMotion.value ? 300 : 400));
  };

  const _frame = useDerivedValue<BodyFrame>(() => {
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

  void _frame;
  const skipIntro = () => {
    if (!openedRef.current) first(L.cx, oy);
    done();
  };

  return (
    <View
      style={[
        styles.root,
        { paddingTop: Math.max(insets.top + 24, 24), paddingBottom: insets.bottom + 18 },
      ]}
      testID="intro"
    >
      <View style={styles.topHeader}>
        <SealChip label={t('dayStudio.sky.morning')} tone="hanji" dotColor="#E89B4F" />
        <Image
          source={getStudyPropSource('prop-moon-lantern')}
          style={styles.lanternProp}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </View>

      <Pressable
        onPress={() => handleTap(L.cx, oy)}
        accessible
        accessibilityRole="button"
        accessibilityLabel={t('intro.a11y')}
        accessibilityHint={t('intro.a11yHint')}
        accessibilityActions={[{ name: 'activate', label: t('intro.a11yAction') }]}
        onAccessibilityAction={() => handleTap(L.cx, oy)}
        style={styles.stageCard}
      >
        <View pointerEvents="none" style={styles.stageGlow} />
        <View pointerEvents="none" style={styles.stageFloor} />
        <View pointerEvents="none" style={styles.stageCushion} />
        <WarmBubble
          text={awoke ? t('intro.awoke') : t('intro.v2.welcomeTitle')}
          tailAlign="center"
          style={styles.welcomeBubble}
          testID={awoke ? 'intro-awoke' : 'intro-welcome-bubble'}
        />
        <PlushMongmangi
          pose={awoke ? (petBounce > 1 ? '04-pet-purr' : '02-happy-smile') : '01-idle-welcome'}
          size={196}
          bounceKey={petBounce}
          testID="intro-plush-mong"
        />
      </Pressable>

      <HanjiCard style={styles.bottomCard}>
        <KText style={[styles.subCopy, fs >= 1.5 && styles.subCopyBig]} serif="title">
          {t('intro.v2.welcomeSub')}
        </KText>
        <KText style={styles.askCopy} testID="intro-awoke">
          {awoke ? t('intro.awoke') : t('intro.ask')}
        </KText>
        <TactileButton
          label={hooks?.onDone ? t('intro.v2.openStudy') : t('intro.skip')}
          tone="seal"
          onPress={hooks?.onDone ? skipIntro : () => handleTap(L.cx, oy)}
          accessibilityLabel={t('intro.skip.a11y')}
          testID="intro-skip"
          style={styles.openBtn}
        />
      </HanjiCard>
      {captions && <Caption text={caption} color={PALETTE.day.textSub} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: MONG_COLORS.hanjiBase,
    paddingHorizontal: 18,
    justifyContent: 'space-between',
    gap: 14,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lanternProp: { width: 40, height: 40 },
  stageCard: {
    flex: 1,
    minHeight: 320,
    borderRadius: 26,
    backgroundColor: '#EFE4D1',
    borderWidth: 3,
    borderColor: MONG_COLORS.woodFrame,
    borderBottomWidth: 6,
    borderBottomColor: MONG_COLORS.woodDeep,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 22,
    paddingHorizontal: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  stageGlow: {
    position: 'absolute',
    top: -16,
    left: 24,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255, 250, 232, 0.72)',
  },
  stageFloor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 82,
    backgroundColor: MONG_COLORS.woodFloorMid,
    borderTopWidth: 3,
    borderTopColor: '#E9D5B7',
  },
  stageCushion: {
    position: 'absolute',
    bottom: 24,
    width: 174,
    height: 30,
    borderRadius: 18,
    backgroundColor: '#D6BE9B',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 61, 40, 0.24)',
  },
  welcomeBubble: { maxWidth: 280, zIndex: 4 },
  bottomCard: { gap: 10 },
  subCopy: {
    fontFamily: SERIF,
    fontSize: 15,
    lineHeight: 22,
    color: MONG_COLORS.inkPrimary,
    textAlign: 'center',
    letterSpacing: track.serif(15),
  },
  subCopyBig: { fontSize: 14, lineHeight: 20 },
  askCopy: {
    fontFamily: SANS,
    fontSize: 12.5,
    color: MONG_COLORS.inkSecondary,
    textAlign: 'center',
  },
  openBtn: { minHeight: 44 },
});
