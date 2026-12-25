// 9차 출시 품질 고도화 회귀 시험:
// ① PR #7 L1: InkSticks useSyncReduceMotion 부모 승격(자식 StickButton 4회 중복 구독 제거) + 320px/390px v3 좌측 잘림 클램프 + InkList radiogroup
// ② PR #9 후속: 밤 NoteSheet → NameTag(밝은 한지) 상태바 대조, sleepRelease 중 onPet/onPaper/callName 차단, 밤 화면 200% 노치 문구 겹침 방지
// ③ 낮 교감·공방 노트·설정/계정 삭제(CloudSheet deleteConfirm · RecoverForm · AgeForm · RevertConfirm · MetricsSheet · NameTag · CrisisNote · notifPrompt)
//    320×568 · 200% 큰 글씨 · iOS VoiceOver 무음 알림 · Android BackHandler 회귀 차단
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  INK_STICKS_MARGIN,
  INK_STICK_HIT_W,
  cloudSidesStacked,
  inkSticksLeft,
  isCloudInputErrorView,
  nightLineTop,
  recoverErrorKey,
  recoverInputFontSize,
  textInputFontSize,
} from '../src/screens/screenA11yLayout';

const ROOT = path.resolve(__dirname, '../../..');
const read = (rel: string) => readFileSync(path.join(ROOT, rel), 'utf8');

describe('① InkSticks: PR #7 L1 부모 승격 · 320px/390px v3 좌측 잘림 방지 · 목록 보기 radiogroup', () => {
  it('inkSticksLeft는 320px/390px v3 좌측 벼루(width*0.2)에서도 화면 밖으로 나가지 않고 안전 여백 안에 맞춘다', () => {
    const rowW = INK_STICK_HIT_W * 4;
    // v3 320px: cx = 64 → 기존 64 - 88 = -24px 잘림 → 8px로 클램프
    const left320 = inkSticksLeft(320 * 0.2, 320);
    expect(left320).toBe(INK_STICKS_MARGIN);
    expect(left320 + rowW).toBeLessThanOrEqual(320 - INK_STICKS_MARGIN);

    // v3 390px: cx = 78 → 기존 78 - 88 = -10px 잘림 → 8px로 클램프
    const left390 = inkSticksLeft(390 * 0.2, 390);
    expect(left390).toBe(INK_STICKS_MARGIN);
    expect(left390 + rowW).toBeLessThanOrEqual(390 - INK_STICKS_MARGIN);

    // v2 가운데 벼루(390 * 0.5 = 195): 기존 중앙 정렬 그대로
    expect(inkSticksLeft(390 * 0.5, 390)).toBe(195 - rowW / 2);

    // 오른쪽 끝 치우침도 오른쪽 안전 여백 안에 머문다
    expect(inkSticksLeft(310, 320) + rowW).toBe(320 - INK_STICKS_MARGIN);
  });

  it('InkSticks.tsx는 useSyncReduceMotion을 부모 InkSticks에서만 1회 호출하고 InkList에 radiogroup을 둔다', () => {
    const src = read('apps/mobile/src/screens/InkSticks.tsx');
    expect(src.match(/\buseSyncReduceMotion\(\)/g)).toHaveLength(1);
    const parentBody = src.slice(src.indexOf('export function InkSticks('), src.indexOf('function StickButton('));
    const childBody = src.slice(src.indexOf('function StickButton('), src.indexOf('export function KeptStick('));
    expect(parentBody).toContain('useSyncReduceMotion()');
    expect(parentBody).toContain('inkSticksLeft(cx, width, INK_ORDER.length)');
    expect(childBody).not.toContain('useSyncReduceMotion()');
    const listBody = src.slice(src.indexOf('export function InkList('));
    expect(listBody).toContain('accessibilityRole="radiogroup"');
    expect(listBody).toContain("accessibilityLabel={t('ink.sticks.a11y')}");
  });
});

describe('② 밤↔아침·낮 교감 잔여 엣지 케이스(상태바 · sleepRelease · 200% 밤 문구 · 목록/수면 a11y · 벼루 줄 정렬)', () => {
  it('nightLineTop은 노치(59pt)·200% 큰 글씨 밤 제목 아래로 충분히 내려가 겹침을 막는다', () => {
    // 노치 iPhone 390×844, 제목이 y=143..187일 때 기존 21%(177.2)는 겹쳤음 → 최소 201
    expect(nightLineTop({ height: 844, insetTop: 59, titleBottom: 187 })).toBeGreaterThanOrEqual(201);
    // 레이아웃 측정 전(titleBottom=0)에도 노치 + 10% + 56 이상 보장
    expect(nightLineTop({ height: 844, insetTop: 59, titleBottom: 0 })).toBeGreaterThanOrEqual(59 + 84.4 + 56);
    // 320×568 노치 없음
    expect(nightLineTop({ height: 568, insetTop: 0, titleBottom: 96 })).toBeGreaterThanOrEqual(568 * 0.21);
  });

  it('GameApp·NoteSheet는 밤 NameTag 열림 시 상태바를 dark로 동기화하고, sleepRelease 중 pet/paper/callName을 막는다', () => {
    const app = read('apps/mobile/src/game/GameApp.tsx');
    expect(app).toContain('onTagOpenChange={setNoteTagOpen}');
    expect(app).toContain('lightFullCover: nameSheet !== null || wordSheet.cover || (noteOpen && noteTagOpen)');
    const callBody = app.slice(app.indexOf('const callName ='), app.indexOf('const kind: Kind'));
    expect(callBody).toContain('if (sleepRelease.current?.isActive()) return');
    const petBlock = app.slice(app.indexOf('onPet: ('), app.indexOf('onNote: () =>'));
    expect(petBlock.match(/if \(sleepRelease\.current\?\.isActive\(\)\) return;/g)?.length).toBeGreaterThanOrEqual(3);

    const note = read('apps/mobile/src/screens/NoteSheet.tsx');
    expect(note).toContain('onTagOpenChange?.(tagShown)');
    expect(note).toMatch(/stepGroup:\s*\{[^}]*flexWrap:\s*'wrap'[^}]*maxWidth:\s*'100%'/);
  });

  it('GameHome은 밤 제목 아래에 문구를 배치하고, 수면 중 mong-body 액션을 숨기며, listView에서 shown[i]를 존중한다', () => {
    const home = read('apps/mobile/src/screens/GameHome.tsx');
    expect(home).toContain('nightLineTop({ height, insetTop: insets.top, titleBottom: nightTitleBottom })');
    expect(home).toMatch(/accessibilityActions=\{\s*asleep\s*\?\s*undefined\s*:/);
    const listSection = home.slice(home.indexOf('testID="home-list"'), home.indexOf('{!asleep && title !=='));
    expect(listSection).toContain('shown[i] ?');
  });

  it('V3Sheets InkstoneSheet Row 부제는 왼쪽 정렬(rowNote)을 써 제목과 어긋나지 않는다', () => {
    const sheets = read('apps/mobile/src/screens/V3Sheets.tsx');
    expect(sheets).toContain('<KText style={styles.rowNote}>{note}</KText>');
    expect(sheets).toMatch(/rowNote:\s*\{[^}]*textAlign:\s*'left'/);
  });
});

describe('③ 설정·계정 삭제(CloudSheet deleteConfirm · AgeForm · RecoverForm · RevertConfirm · Metrics · NameTag · Crisis · notifPrompt)', () => {
  it('textInputFontSize · recoverInputFontSize는 네이티브 200% 이중 확대를 막고 320px에서 19자 글귀가 잘리지 않는다', () => {
    // 네이티브 200%: base 그대로 두고 OS maxFontSizeMultiplier(2 / 1.5)가 한 번만 확대
    expect(textInputFontSize({ base: 17, fs: 2, maxScale: 2, isWeb: false })).toBe(17);
    expect(textInputFontSize({ base: 20, fs: 2, maxScale: 1.5, isWeb: false })).toBe(20);
    // 웹 200%: RNW는 fontScale 미적용이므로 명시 확대
    expect(textInputFontSize({ base: 17, fs: 2, maxScale: 2, isWeb: true })).toBe(34);
    expect(textInputFontSize({ base: 20, fs: 2, maxScale: 1.5, isWeb: true })).toBe(30);

    // 되찾기 글귀 19자(320px · 200%): 네이티브 실제 렌더 크기(fontSize * 1.5)가 칸 상한을 넘지 않는다
    const native320 = recoverInputFontSize({ width: 320, fs: 2, isWeb: false, maxScale: 1.5 });
    const web320 = recoverInputFontSize({ width: 320, fs: 2, isWeb: true, maxScale: 1.5 });
    expect(native320 * 1.5).toBeCloseTo(web320, 5);
    expect(native320 * 1.5 * 19 * 0.72).toBeLessThanOrEqual(320 - 40 - 60 + 0.01);
  });

  it('cloudSidesStacked는 320×568(100%·200%)에서 두 비교 카드를 세로로 쌓고, 넓은 화면(100%)에서는 가로로 둔다', () => {
    expect(cloudSidesStacked(320, 1)).toBe(true);
    expect(cloudSidesStacked(320, 2)).toBe(true);
    expect(cloudSidesStacked(390, 2)).toBe(true);
    expect(cloudSidesStacked(390, 1)).toBe(false);
  });

  it('recoverErrorKey와 isCloudInputErrorView는 모든 입력 오류(seal·ownSeal·deleteConfirm mismatch 포함)를 VoiceOver 대상으로 잡는다', () => {
    expect(recoverErrorKey('format')).toBe('cloud.recover.format');
    expect(recoverErrorKey('seal')).toBe('cloud.recover.sealFormat');
    expect(recoverErrorKey('ownSeal')).toBe('cloud.recover.ownSeal');
    expect(recoverErrorKey('notFound')).toBe('cloud.recover.notFound');
    expect(recoverErrorKey(null)).toBeNull();

    expect(isCloudInputErrorView({ v: 'deleteConfirm', token: 'ABCD', mismatch: true })).toBe(true);
    expect(isCloudInputErrorView({ v: 'deleteConfirm', token: 'ABCD', mismatch: false })).toBe(false);
    expect(isCloudInputErrorView({ v: 'code', code: 'AAAA-BBBB-CCCC-DDDD', step: 'confirm', then: 'on', mismatch: true })).toBe(true);
    expect(isCloudInputErrorView({ v: 'recoverInput', error: 'ownSeal' })).toBe(true);
    expect(isCloudInputErrorView({ v: 'recoverInput', error: null })).toBe(false);
    expect(isCloudInputErrorView({ v: 'on' })).toBe(false);
  });

  it('CloudSheet·MetricsSheet·NameTag·CrisisNote·GameApp notifPrompt가 200%·VoiceOver·Android BackHandler 배선을 갖춘다', () => {
    const cloud = read('apps/mobile/src/screens/CloudSheet.tsx');
    expect(cloud).toContain('recoverErrorKey(view.error)');
    expect(cloud).toContain('isCloudInputErrorView(view)');
    expect(cloud).toContain('style={[styles.sides, revertStacked && styles.sidesStacked]}');
    expect(cloud).toContain("accessibilityLabel={t('cloud.delete.type', { token: spellCode(token) })}");
    expect(cloud).toContain("if (nextErr && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(t('cloud.age.range'))");
    expect(cloud).toContain("if (ok) AccessibilityInfo.announceForAccessibility(t('cloud.code.copied'))");
    // 5개 TextInput 모두 maxFontSizeMultiplier 지정(네이티브 200% 이중 확대 차단)
    expect(cloud.match(/maxFontSizeMultiplier=\{/g)?.length).toBeGreaterThanOrEqual(5);
    expect(cloud).toMatch(/month:\s*\{[^}]*paddingVertical:\s*6/);

    const metrics = read('apps/mobile/src/screens/MetricsSheet.tsx');
    expect(metrics).toContain('metricsUnderAnnounceDelayMs({');
    expect(metrics).toContain("AccessibilityInfo.announceForAccessibility(t('metrics.under'))");

    const tag = read('apps/mobile/src/screens/NameTag.tsx');
    // styles.card 전체가 accessible로 자식을 삼키지 않고, tag-summary만 요약으로 묶어 tag-seal이 VoiceOver 초점에 잡힌다
    expect(tag).not.toMatch(/style=\{styles\.card\}\s+accessible/);
    expect(tag).toContain('testID="tag-summary"');
    expect(tag).toContain('accessibilityLabel={sealCodeA11y} accessibilityLiveRegion="polite" testID="tag-seal-code"');
    expect(tag).toContain("if (next && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(sealCodeA11y)");

    const crisis = read('apps/mobile/src/screens/CrisisSheet.tsx');
    expect(crisis).toContain("BackHandler.addEventListener('hardwareBackPress'");
    expect(crisis).toContain('onAccessibilityEscape={onClose}');
    expect(crisis).toMatch(/actionBtn:\s*\{[^}]*paddingVertical:\s*8/);

    const app = read('apps/mobile/src/game/GameApp.tsx');
    expect(app).toContain("BackHandler.addEventListener('hardwareBackPress'");
    expect(app).toContain('answerPrompt(false)');
  });
});
