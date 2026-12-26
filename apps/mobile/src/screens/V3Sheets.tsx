// 새 컨셉 v3 세로 조각의 시트 둘(플래그 conceptV3).
// ① 한 마디 시트(C′-키보드 갈래, v0-5-amendments 03 #8 '한 마디' 행): 붓 탭 → 키보드 칸에 낱말 하나(≤ 그날 먹 양 1~6) → '붓으로 한 획'.
//    손글씨 인식(V2·V3 인식부)은 11-30 뒤에 붙는다. 그때까지 이 칸이 같은 자리를 맡는다(버릴 것 없음).
//    R8: 자동 고침·맞춤법 끔. 쓴 글자는 이 화면 밖으로 나가지 않는다 — 판정(core interpretWord) 직후 버리고 말결만 넘긴다.
// ② 벼루 하위 시트(D-27 · care-rituals 2-1): 먹 갈기 / 한 숟갈(먹을 한 칸 이상 갈았을 때) / 작은 것. 숫자·게이지 없음(QA-3 R7).
//    I-230 밥 끌기: 줄을 길게 잡았다가 끌면 시트 판이 걷히고 집은 칸이 손을 따라간다. 놓는 자리 판정·먹이기는 부모(onDrop)가 한다. 탭은 그대로 먹인다.
//    '먹 갈기'는 스크린리더면 한 번에 6칸(H1), 그 밖에는 눌러 시작·눌러 멈춤으로 길게 누르기와 같은 속도로 칸이 차오른다(리뷰 2차 L-d).
import { PALETTE, v3 } from '@mong/core';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Platform, Pressable, StyleSheet, TextInput, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { getStudyPropSource, type StudyPropId } from '../assets/plushRegistry';
import { t, getLocale } from '../i18n';
import { BottomSheet } from '../ui/BottomSheet';
import { KText, SANS, SERIF, track, useFontScale } from '../ui/type';
import { MONG_COLORS, TactileButton } from '../ui/v2';

const PANTRY_PROP: Record<v3.PantryItem, StudyPropId> = {
  clear: 'tool-inkstone',
  pine: 'snack-yuja-tea',
  dew: 'prop-moon-lantern',
  pattern: 'snack-yakgwa',
  ribbon: 'snack-gotgam',
  dewdrop: 'snack-yuja-tea',
};

/** 끌어 낸 줄(밥 또는 작은 것) — offer 이벤트와 같은 모양 */
export type DropPick = { kind: 'meal'; item: v3.MealItem } | { kind: 'treat'; item: v3.TreatItem };

export interface WordPick {
  interpretation: v3.Interpretation;
  chars: number;
}

/** 한 마디 시트. 확정하면 판정 결과(말결)와 글자 수만 돌려준다. `covered`면 시트(Modal) 안에 가림막(앱 전환 스냅숏, 리뷰 2차 L-b) */
export function WordSheet({
  visible,
  covered,
  ink,
  names,
  onPick,
  onClose,
  chips,
}: {
  visible: boolean;
  covered: boolean;
  ink: number;
  names: string[];
  onPick: (p: WordPick) => void;
  onClose: () => void;
  /** R7: 첫 3밤만 넘기는 예시 칩 낱말(탭하면 입력칸에 채워진다, 바로 건네지 않음) */
  chips?: readonly string[];
}) {
  const fs = useFontScale();
  const [raw, setRaw] = useState('');
  // 시트가 숨겨지면(닫기·잠·아침·앱 전환) 확정하지 않은 글자를 바로 버린다(리뷰 H2)
  useEffect(() => {
    if (!visible) setRaw('');
  }, [visible]);
  const chars = v3.wordChars(raw);
  const over = chars > ink;
  const ok = chars >= 1 && !over;
  // iOS VoiceOver는 accessibilityLiveRegion(Android 전용)을 읽지 않는다 → 글자 수 초과 시 직접 읽어 준다
  useEffect(() => {
    if (visible && over && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(t('v3.word.tooLong', { n: ink }));
  }, [visible, over, ink]);
  const inputSize = 26 * Math.min(Platform.OS === 'web' ? fs : 1, 2);
  const close = () => {
    setRaw('');
    onClose();
  };
  const confirm = () => {
    if (!ok) return;
    const interpretation = v3.interpretWord(raw, getLocale(), names);
    setRaw(''); // 글자는 여기서 버린다(R8)
    onPick({ interpretation, chars });
  };
  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      title={t('v3.word.title')}
      theme="day"
      contentContainerStyle={styles.content}
      // 시트는 앱 화면 위 창(Modal)이라 앱 쪽 가림막이 덮지 못한다 — 같은 창 안에 덮는다. 덮인 동안 스크린리더·뒤로 가기는 가림막이 받는다
      overlay={covered ? <View style={[StyleSheet.absoluteFill, styles.cover]} testID="v3-word-cover" /> : undefined}
      onOverlayBack={noop}
      testID="v3-word-sheet"
    >
      <View style={styles.cells} accessible accessibilityLabel={t('v3.word.ink', { n: ink })} testID="v3-ink-cells">
        {Array.from({ length: v3.WORD_MAX_CHARS }, (_, i) => (
          <View key={i} style={[styles.cell, i < ink ? styles.cellInk : styles.cellDry, i < chars && i < ink && styles.cellUsed]} />
        ))}
      </View>
      <KText style={styles.sub}>{t('v3.word.ink', { n: ink })}</KText>
      <View style={styles.inputRow}>
        <TextInput
          value={raw}
          onChangeText={setRaw}
          onSubmitEditing={confirm}
          autoFocus={visible}
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="none"
          returnKeyType="done"
          maxLength={24}
          maxFontSizeMultiplier={2}
          style={[styles.input, { fontSize: inputSize, lineHeight: Math.round(inputSize * 1.38) }]}
          accessibilityLabel={t('v3.word.input.a11y')}
          accessibilityHint={t('v3.word.hint')}
          testID="v3-word-input"
        />
      </View>
      {chips && chips.length > 0 && (
        <View style={styles.chips} testID="v3-word-chips">
          {chips.map((w, i) => (
            <Pressable key={i} onPress={() => setRaw(w)} style={styles.chip} accessibilityRole="button" accessibilityLabel={t('v3.word.chip.a11y', { word: w })} testID={`v3-word-chip-${i}`}>
              <KText style={styles.chipText}>{w}</KText>
            </Pressable>
          ))}
        </View>
      )}
      <KText style={[styles.sub, over && styles.warn]} accessibilityLiveRegion="polite" testID="v3-word-note">
        {over ? t('v3.word.tooLong', { n: ink }) : t('v3.word.hint')}
      </KText>
      <View style={styles.actions}>
        <TactileButton
          label={t('v3.word.next')}
          tone="ink"
          disabled={!ok}
          onPress={confirm}
          accessibilityLabel={t('v3.word.next')}
          testID="v3-word-next"
          style={styles.actionBtn}
        />
        <TactileButton
          label={t('v3.word.cancel')}
          tier="secondary"
          onPress={close}
          accessibilityLabel={t('v3.word.cancel')}
          testID="v3-word-cancel"
          style={styles.actionBtn}
        />
      </View>
    </BottomSheet>
  );
}

/** 벼루 하위 시트(V27: 공방에 열린 종류마다 한 줄 — 정식 시트 UI는 V28). 시트 갈기 상태·멈춤 규칙은 앱이 쥔다(앱 상태로도 멈춰야 해서, v3Flow `sheetGrindOn`) */
export function InkstoneSheet({
  visible,
  sheet,
  grindMode,
  grinding,
  grindCells,
  onGrindRow,
  onSpoon,
  onTreat,
  onDrop,
  onClose,
}: {
  visible: boolean;
  sheet: v3.MealSheet;
  /** 'all' = 한 번에 6칸(스크린리더), 'flow' = 눌러 시작·눌러 멈춤 */
  grindMode: 'all' | 'flow';
  /** 시트 갈기 중인가('flow'에서만) */
  grinding: boolean;
  /** 갈기 중 보이는 칸 수(이미 간 양 + 지금까지) */
  grindCells: number;
  onGrindRow: () => void;
  onSpoon: (item: v3.MealItem) => void;
  onTreat: (item: v3.TreatItem) => void;
  /**
   * I-230 끌기: 집은 칸을 놓았다(창 좌표 = 손가락 위로 들린 칸의 중심). 받아들여 먹였으면 true(부모가 시트를 닫는다),
   * 무효면 false(시트가 다시 올라온다). 없으면 끌기 꺼짐(스크린리더·애도 날·위기 날 — 탭만)
   */
  onDrop?: (pick: DropPick, at: { x: number; y: number; startX: number; startY: number }) => boolean;
  onClose: () => void;
}) {
  const [lifted, setLifted] = useState<v3.PantryItem | null>(null);
  const fx = useSharedValue(0);
  const fy = useSharedValue(0);
  const start = useSharedValue({ x: 0, y: 0 });
  const dropRef = useRef(onDrop);
  dropRef.current = onDrop;
  useEffect(() => {
    if (!visible) setLifted(null);
  }, [visible]);
  const dragFor = (pick: DropPick): RowDrag | undefined =>
    onDrop
      ? {
          fx,
          fy,
          start,
          onLift: () => setLifted(pick.item),
          onRelease: (canceled, x, y, sx, sy) => {
            const accepted = !canceled && !!dropRef.current?.(pick, { x, y, startX: sx, startY: sy });
            if (!accepted) setLifted(null); // 무효 낙하·끊김: 조용히 시트가 다시 올라온다(문구 0)
          },
        }
      : undefined;
  const chipSt = useAnimatedStyle(() => ({ transform: [{ translateX: fx.value - CHIP_HALF }, { translateY: fy.value - CHIP_HALF }] }));
  const spoonNote = sheet.spoon === 'noInk' ? t('v3.inkstone.spoonNoInk') : sheet.spoon === 'cap' ? t('v3.inkstone.again') : '';
  const treatNote = sheet.treat === 'cap' ? t('v3.inkstone.treatAgain') : '';
  const grindNote = grindMode === 'all' ? t('v3.inkstone.grindHint') : grinding ? t('v3.inkstone.grinding') : t('v3.inkstone.grindTap');
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('v3.inkstone.title')}
      theme="day"
      contentContainerStyle={styles.content}
      stowed={lifted !== null}
      // 집은 칸은 시트가 걷힌 같은 창(Modal) 안에서 손을 따라간다. 손에 붙어 있는 동안만 낙하 판정(한지 톡·쓸기와 섞이지 않음)
      overlay={
        lifted !== null ? (
          <Animated.View pointerEvents="none" style={[styles.liftedChip, chipSt]} testID="v3-sheet-lifted">
            <View style={ITEM_DOT[lifted]} />
          </Animated.View>
        ) : undefined
      }
      onOverlayBack={noop}
      testID="v3-inkstone-sheet"
    >
      <Row label={grinding ? t('v3.inkstone.grindStop') : t('v3.inkstone.grind')} note={grindNote} onPress={onGrindRow} testID="v3-sheet-grind" />
      {grinding && (
        <View style={styles.cells} accessible accessibilityLabel={t('v3.word.ink', { n: grindCells })} accessibilityLiveRegion="polite" testID="v3-sheet-grind-cells">
          {Array.from({ length: v3.WORD_MAX_CHARS }, (_, i) => (
            <View key={i} style={[styles.cell, i < grindCells ? styles.cellInk : styles.cellDry]} />
          ))}
        </View>
      )}
      {sheet.meals.map((item) => (
        <Row key={item} label={`${t('v3.inkstone.spoon')} · ${t(`v3.item.${item}`)}`} note={spoonNote} disabled={grinding || sheet.spoon !== 'ok'} onPress={() => onSpoon(item)} testID={item === 'clear' ? 'v3-sheet-spoon' : `v3-sheet-spoon-${item}`} dot={item} drag={dragFor({ kind: 'meal', item })} />
      ))}
      {sheet.treats.map((item) => (
        <Row key={item} label={`${t('v3.inkstone.treat')} · ${t(`v3.item.${item}`)}`} note={treatNote} disabled={grinding || sheet.treat !== 'ok'} onPress={() => onTreat(item)} testID={item === 'pattern' ? 'v3-sheet-treat' : `v3-sheet-treat-${item}`} dot={item} drag={dragFor({ kind: 'treat', item })} />
      ))}
    </BottomSheet>
  );
}

const noop = () => {};

/** 길게 잡은 뒤 끌기를 시작하는 시간(ms): 이보다 먼저 움직이면 시트 쪽 끌기·스크롤이 이긴다 */
const LIFT_HOLD_MS = 180;
/** 집은 칸 중심을 손가락 위로 띄우는 높이(pt): 손가락이 칸을 가리지 않게. 놓는 자리 = 칸 중심 */
const LIFT_PT = 36;
const CHIP = 44;
const CHIP_HALF = CHIP * 0.5;
/** 시트 → 줄로 내려 주는 끌기 연결(I-230) */
interface RowDrag {
  fx: SharedValue<number>;
  fy: SharedValue<number>;
  start: SharedValue<{ x: number; y: number }>;
  onLift: () => void;
  onRelease: (canceled: boolean, x: number, y: number, startX: number, startY: number) => void;
}

function Row({ label, note, disabled, onPress, testID, dot, drag }: { label: string; note: string; disabled?: boolean; onPress: () => void; testID: string; dot?: v3.PantryItem; drag?: RowDrag }) {
  const fx = drag?.fx;
  const fy = drag?.fy;
  const start = drag?.start;
  const onLift = drag?.onLift;
  const onRelease = drag?.onRelease;
  // 막힌 줄(noInk·cap·갈기 중)은 끌리지 않는다. 길게 잡은 뒤 4pt만 움직이면 시작 — 시트 끌기(8pt)보다 먼저 잡는다
  const pan = usePanGesture({
    enabled: !!drag && !disabled,
    activateAfterLongPress: LIFT_HOLD_MS,
    minDistance: 4,
    onActivate: (e) => {
      'worklet';
      if (!fx || !fy || !start || !onLift) return;
      start.value = { x: e.absoluteX - e.translationX, y: e.absoluteY - e.translationY };
      fx.value = e.absoluteX;
      fy.value = e.absoluteY - LIFT_PT;
      runOnJS(onLift)();
    },
    onUpdate: (e) => {
      'worklet';
      if (!fx || !fy) return;
      fx.value = e.absoluteX;
      fy.value = e.absoluteY - LIFT_PT;
    },
    onDeactivate: (e) => {
      'worklet';
      if (!fx || !fy || !start || !onRelease) return;
      runOnJS(onRelease)(e.canceled, e.absoluteX, e.absoluteY - LIFT_PT, start.value.x, start.value.y);
    },
  });
  const body = (
    <Pressable
      onPress={() => !disabled && onPress()}
      style={[styles.row, disabled && styles.dim]}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={note ? `${label}. ${note}` : label}
      testID={testID}
    >
      <View style={styles.rowIcon}>
        <Image
          source={getStudyPropSource(dot ? PANTRY_PROP[dot] : 'tool-inkstone')}
          style={styles.propThumb}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </View>
      <View style={styles.rowText}>
        <KText style={styles.rowLabel}>{label}</KText>
        {note !== '' && <KText style={styles.rowNote}>{note}</KText>}
      </View>
    </Pressable>
  );
  return drag ? (
    <GestureDetector gesture={pan}>
      <View collapsable={false}>{body}</View>
    </GestureDetector>
  ) : (
    body
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 12, gap: 10 },
  cells: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 4 },
  cell: { width: 22, height: 22, borderRadius: 4, borderWidth: 1, borderColor: 'rgba(43,42,40,0.25)' },
  cellInk: { backgroundColor: 'rgba(43,42,40,0.28)' },
  cellDry: { backgroundColor: 'transparent' },
  cellUsed: { backgroundColor: PALETTE.day.text },
  cover: { backgroundColor: PALETTE.day.bg },
  inputRow: { alignSelf: 'center', width: '100%', maxWidth: 260, borderBottomWidth: 1, borderColor: PALETTE.day.textSub },
  input: { fontFamily: SERIF, fontSize: 26, lineHeight: 36, color: PALETTE.day.text, textAlign: 'center', paddingVertical: 8, minHeight: 52 },
  chips: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    minWidth: 68,
    paddingHorizontal: 16,
    paddingVertical: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1.5,
    borderColor: MONG_COLORS.hanjiCardBorder,
    borderBottomWidth: 3.5,
    borderBottomColor: MONG_COLORS.hanjiCardLip,
  },
  chipText: { fontFamily: SERIF, fontSize: 16, color: PALETTE.day.text, textAlign: 'center' },
  sub: { fontFamily: SANS, fontSize: 13, lineHeight: 19, color: PALETTE.day.textSub, textAlign: 'center' },
  warn: { color: PALETTE.day.text },
  actions: { marginTop: 8, alignItems: 'center', gap: 8, width: '100%' },
  actionBtn: { width: '100%', maxWidth: 260 },
  btn: { minHeight: 48, minWidth: 180, maxWidth: '100%', paddingHorizontal: 20, paddingVertical: 10, justifyContent: 'center', alignItems: 'center', borderRadius: 24 },
  propThumb: { width: 32, height: 32 },
  dim: { opacity: 0.4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    gap: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1.5,
    borderColor: MONG_COLORS.hanjiCardBorder,
    borderBottomWidth: 3.5,
    borderBottomColor: MONG_COLORS.hanjiCardLip,
  },
  rowIcon: { width: 36, alignItems: 'center' },
  liftedChip: { position: 'absolute', left: 0, top: 0, width: CHIP, height: CHIP, borderRadius: CHIP_HALF, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(239,232,218,0.92)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(43,42,40,0.25)' },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontFamily: SERIF, fontSize: 16, color: PALETTE.day.text, letterSpacing: track.serif(16) },
  rowNote: { fontFamily: SANS, fontSize: 13, lineHeight: 19, color: PALETTE.day.textSub, textAlign: 'left' },
  dotStone: { width: 28, height: 18, borderRadius: 9, backgroundColor: 'rgba(43,42,40,0.75)' },
  dotClear: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(43,42,40,0.35)' },
  dotPattern: { width: 18, height: 18, borderRadius: 3, backgroundColor: 'rgba(43,42,40,0.7)', transform: [{ rotate: '45deg' }] },
  // 임시 점(V30 아트 전). 갈기 줄(dotStone)과 겹치지 않게 종류마다 모양을 다르게 둔다(V27 리뷰 L1)
  dotPine: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(43,42,40,0.35)', borderWidth: 3, borderColor: 'rgba(214,170,60,0.85)' },
  dotDew: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(43,42,40,0.15)', borderWidth: 1, borderColor: 'rgba(43,42,40,0.45)' },
  dotRibbon: { width: 26, height: 6, borderRadius: 3, backgroundColor: 'rgba(43,42,40,0.7)' },
  dotDewdrop: { width: 12, height: 16, borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, backgroundColor: 'rgba(120,150,170,0.55)' },
});

/** 종류별 임시 점 — 공방에 열릴 수 있는 여섯 가지 전부(빠지면 타입 오류) */
export const ITEM_DOT: Record<v3.PantryItem, ViewStyle> = {
  clear: styles.dotClear,
  pattern: styles.dotPattern,
  pine: styles.dotPine,
  dew: styles.dotDew,
  ribbon: styles.dotRibbon,
  dewdrop: styles.dotDewdrop,
};
