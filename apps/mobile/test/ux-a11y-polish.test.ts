// 첫 60초 온보딩·낮 교감·320×568 소형 화면·큰 글씨 200%·오류 복구·접근성 회귀 시험.
// 실제 코드 구조에서 발견된 레이아웃 잘림·겹침·시트 중첩·iOS VoiceOver 누락·잠듦 오안내 회귀를 막는다.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MORNING_MONG_BAND, morningCardLayout } from '../src/screens/morningLift';

const SRC = path.join(__dirname, '../src');
const read = (rel: string) => readFileSync(path.join(SRC, rel), 'utf8');

describe('320×568 · 200% 큰 글씨 · 노치 잘림/겹침 방지', () => {
  it('GameApp notifPrompt는 maxHeight·ScrollView·줄바꿈(flexWrap/flexShrink)·다른 시트 중첩 차단을 갖춘다', () => {
    const app = read('game/GameApp.tsx');
    expect(app).toContain('testID="notif-prompt-scroll"');
    expect(app).toMatch(/styles\.prompt,\s*\{\s*bottom:\s*insets\.bottom\s*\+\s*28,\s*maxHeight:/);
    expect(app).toContain('onAccessibilityEscape={() => answerPrompt(false)}');
    expect(app).toMatch(/mealOptText:\s*\{[^}]*flexShrink:\s*1/);
    expect(app).toMatch(/promptRow:\s*\{[^}]*flexWrap:\s*'wrap'/);
    // 다른 시트(노트·벼루·한 마디·위기·클라우드·통계)가 열려 있으면 알림 권유가 겹쳐 뜨지 않는다
    expect(app).toContain(
      "notifPrompt && kind === 'day' && nameSheet === null && !crisisSession.noteOpen && !noteOpen && !crisisSheetOpen && !wordSheet.open && !inkSheetOpen && cloudOpen === false && !dataOpen && !metricsOpen",
    );
    expect(app).toMatch(/firstDayNotifOf\(\{[\s\S]*?inkSheetOpen[\s\S]*?noteOpen[\s\S]*?crisisSheetOpen/);
  });

  it('NoteSheet CardViewer는 ScrollView와 줄바꿈(flexWrap)으로 320×568·200%에서도 닫기(앨범으로)가 밀리지 않는다', () => {
    const note = read('screens/NoteSheet.tsx');
    const viewer = note.slice(note.indexOf('function CardViewer('));
    expect(viewer).toContain('testID="card-viewer-scroll"');
    expect(viewer).toContain('onAccessibilityEscape={onClose}');
    expect(viewer).toMatch(/viewerActions:\s*\{[^}]*flexWrap:\s*'wrap'/);
    // saveError 경고 접근성(Android liveRegion + iOS VoiceOver 1회 알림) + 좁은 화면 행 줄바꿈
    expect(note).toMatch(/testID="note-save-error"/);
    expect(note).toMatch(/accessibilityRole="alert"\s+accessibilityLiveRegion="polite"\s+testID="note-save-error"/);
    expect(note).toContain("AccessibilityInfo.announceForAccessibility(t('note.saveError'))");
    expect(note).toContain('announcedSaveErr.current !== saveError');
    expect(note).toMatch(/style=\{\[styles\.row,\s*styles\.rowWrap\]\}\s+onPress=\{cloud\.open\}/);
    expect(note).toMatch(/style=\{\[styles\.row,\s*styles\.rowWrap\]\}\s+onPress=\{metrics\.open\}/);
  });

  it('MorningScreen과 IreMorning은 320×568·큰 글씨에서도 몽망이 띠(MONG_BAND)와 하단 낮으로(card-done)를 침범하지 않고 카드 폭과 글 폭을 분리한다', () => {
    // 320×568·200% 긴 글(textH=340): ScrollView 상한이 MONG_BAND+8을 비우고 textBottom이 Math.min(textH, maxTextH)로 고정
    const se200 = morningCardLayout({ width: 320, height: 568, insetTop: 0, insetBottom: 0, textH: 340 });
    expect(se200.cardW).toBe(140);
    expect(se200.maxTextH).toBe(se200.linkTop - se200.cardTextTop - MORNING_MONG_BAND - 8);
    expect(se200.textBottom).toBe(se200.cardTextTop + Math.min(340, se200.maxTextH));
    expect(se200.free).toBeGreaterThanOrEqual(MORNING_MONG_BAND);
    expect(se200.cardTextTop + se200.maxTextH + MORNING_MONG_BAND).toBeLessThanOrEqual(se200.linkTop);

    // 390×844 일반 화면(노치 47/34, textH=110): 기존 넉넉한 카드 폭과 몽망이 띠를 그대로 유지
    const phone = morningCardLayout({ width: 390, height: 844, insetTop: 47, insetBottom: 34, textH: 110 });
    expect(phone.cardW).toBe(350);
    expect(phone.textBottom).toBe(phone.cardTextTop + 110);
    expect(phone.free).toBeGreaterThan(MORNING_MONG_BAND);

    const morning = read('screens/MorningScreen.tsx');
    expect(morning).toContain('morningCardLayout({');
    expect(morning).toContain('testID="morning-card-scroll"');
    expect(morning).toContain('maxHeight: maxTextH');
    // caption·lineText maxWidth가 cardW에 의존하지 않아 onContentSizeChange ↔ cardW 양성 피드백 축소 루프가 없다
    expect(morning).not.toContain('cardW + 40');
    expect(morning).toContain('maxWidth: width - 32');
    expect(morning).toMatch(/if \(next > 0\) setTextH\(\(prev\) => \(Math\.abs\(next - prev\) >= 2 \? next : prev\)\)/);

    const ire = read('screens/IreMorning.tsx');
    expect(ire).toContain('testID="ire-morning-scroll"');
    expect(ire).toMatch(/styles\.footer/);
    // card-done이 position: 'absolute'로 본문을 덮지 않는다
    const linkStyle = /\blink:\s*\{[^}]*\}/.exec(ire)?.[0] ?? '';
    expect(linkStyle).not.toContain("position: 'absolute'");
  });

  it('V3Sheets는 이중 가로 패딩 없이 TextInput maxFontSizeMultiplier=2와 반응형 폭·버튼 세로 여백을 갖춘다', () => {
    const sheets = read('screens/V3Sheets.tsx');
    // BottomSheet가 이미 paddingHorizontal: 20을 주므로 styles.content는 중복 paddingHorizontal을 두지 않는다
    const contentStyle = /\bcontent:\s*\{[^}]*\}/.exec(sheets)?.[0] ?? '';
    expect(contentStyle).not.toContain('paddingHorizontal');
    expect(sheets).toContain('maxFontSizeMultiplier={2}');
    expect(sheets).toMatch(/inputRow:\s*\{[^}]*width:\s*'100%'[^}]*maxWidth:/);
    expect(sheets).toMatch(/\bchip:\s*\{[^}]*paddingVertical:/);
    expect(sheets).toMatch(/\bbtn:\s*\{[^}]*paddingVertical:/);
  });

  it('NameSheet는 Android 뒤로 가기·iOS escape·TextInput maxFontSizeMultiplier=2·버튼 세로 여백을 갖춘다', () => {
    const name = read('screens/NameSheet.tsx');
    expect(name).toContain("BackHandler.addEventListener('hardwareBackPress'");
    expect(name).toContain('onAccessibilityEscape={() => !stamped && onClose(false)}');
    expect(name).toContain('maxFontSizeMultiplier={2}');
    expect(name).toMatch(/\bbtn:\s*\{[^}]*paddingVertical:/);
  });

  it('GameHome 목록 보기(listView)·InkList와 IntroScreen 첫 안내 문장은 320×568·200%에서 잘림·겹침·스크롤 중 오갈기를 막는다', () => {
    const home = read('screens/GameHome.tsx');
    expect(home).toContain('testID="home-list"');
    expect(home).toMatch(/testID="home-list"[\s\S]*?<InkList/);
    expect(home).toMatch(/<ScrollView[\s\S]*?maxHeight:\s*Math\.max\(160/);
    expect(home).toContain('onScrollBeginDrag={() => {');
    expect(home).toContain('if (listScrolling.current) return;');
    expect(home).toMatch(/pointerEvents="none"\s+accessibilityLiveRegion="polite"\s+testID="home-line"/);

    const sticks = read('screens/InkSticks.tsx');
    expect(sticks).toMatch(/listBtn:\s*\{[^}]*paddingVertical:\s*8/);
    expect(sticks).toMatch(/listText:\s*\{[^}]*flexShrink:\s*1/);

    const intro = read('screens/IntroScreen.tsx');
    expect(intro).toContain('useSafeAreaInsets');
    expect(intro).toContain('useFontScale');
    expect(intro).toMatch(/Math\.max\(insets\.top\s*\+\s*24/);
  });
});

describe('첫 60초 온보딩 · 오류 복구 · iOS VoiceOver 음성 안내 동등성', () => {
  it('GameApp flash는 iOS VoiceOver에도 안내·오류 문구를 읽고, writeRejected asleep는 잠듦 문구로 안내한다', () => {
    const app = read('game/GameApp.tsx');
    const flashBlock = app.slice(app.indexOf('const flash = useCallback'), app.indexOf('useEffect(() => {', app.indexOf('const flash = useCallback')));
    expect(flashBlock).toContain("if (Platform.OS === 'ios' && text) announce(text)");

    const rejectBlock = app.slice(app.indexOf("case 'writeRejected'"), app.indexOf("case 'received'"));
    expect(rejectBlock).toContain("e.reason === 'asleep'");
    expect(rejectBlock).toContain("rejectText('asleep')");
  });

  it('WordSheet·ShareBar·IreMorning은 Android liveRegion 외에 iOS VoiceOver announceForAccessibility도 호출한다', () => {
    const sheets = read('screens/V3Sheets.tsx');
    expect(sheets).toContain("if (visible && over && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(t('v3.word.tooLong', { n: ink }))");

    const cardText = read('screens/cardText.tsx');
    expect(cardText).toContain("if (Platform.OS === 'ios' && msg) AccessibilityInfo.announceForAccessibility(msg)");

    const ire = read('screens/IreMorning.tsx');
    expect(ire).toContain("if (Platform.OS === 'ios' && msg) AccessibilityInfo.announceForAccessibility(msg)");
  });
});
