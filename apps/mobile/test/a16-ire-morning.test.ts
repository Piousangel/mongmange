// A16 V43: 이레 그림을 7번째 아침 카드 뒤 한 장으로 붙인다(PM 추천안, 12-20 회의에서 렌더 보고 확정).
// 순수 분기(morningNext·seventhMorningIre·ireScreenPlan) + 정적 배선.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { seventhMorningIre, ireScreenPlan, morningNext } from '../src/game/ireMorning';
import { ko } from '../src/i18n/ko';
import { en } from '../src/i18n/en';

const src = (p: string) => readFileSync(join(__dirname, '..', 'src', p), 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('morningNext — 카드 뒤 어디로', () => {
  it('7번째 아침(seven-day)이고 그림이 있으면 카드 → 이레 그림 → 낮', () => {
    expect(morningNext('seven-day', 'card', true)).toBe('ire');
    expect(morningNext('seven-day', 'ire', true)).toBe('day');
  });
  it('평일(change·deepen·observation)은 바로 낮', () => {
    for (const k of ['change', 'deepen', 'observation'] as const) expect(morningNext(k, 'card', true)).toBe('day');
  });
  it('그림을 만들 수 없으면(v3 아님) 7번째여도 바로 낮 — 막히는 길 0', () => {
    expect(morningNext('seven-day', 'card', false)).toBe('day');
  });
});

describe('seventhMorningIre — seven-day 줄은 첫 이레에 한 번(PM 리뷰)', () => {
  const at = { night: 7, at: 0 };
  it('첫 이레(7번째 밤)에 닿았으면 1 — 잔 밤 수가 9여도(연적으로 재운 밤) 2번째 이레로 틀어지지 않는다', () => {
    expect(seventhMorningIre({ snapshots: [at, null, null, null] })).toBe(1);
    expect(seventhMorningIre({ snapshots: [at, { night: 14, at: 0 }, null, null] })).toBe(1);
  });
  it('아직 7번째 밤 전(스냅숏 없음)이면 null → 그림 없이 바로 낮', () => {
    expect(seventhMorningIre({ snapshots: [null, null, null, null] })).toBeNull();
  });
  it('GameApp은 잔 밤 수(slept)로 이레 번호를 세지 않는다', () => {
    const g = strip(src('game/GameApp.tsx'));
    expect(g).toMatch(/seventhMorningIre\(full\.v3\.life\)/);
    expect(g).not.toMatch(/ceil\([^)]*slept/);
  });
});

describe('애도 날도 같은 자리·같은 모양, 권유·반짝임 0 (12-02 결정 5)', () => {
  it('ireScreenPlan은 애도 여부로 달라지지 않는다', () => {
    expect(ireScreenPlan({ mourn: true })).toEqual(ireScreenPlan({ mourn: false }));
    expect(ireScreenPlan({ mourn: true }).sparkle).toBe(false);
  });
  it('문구(ko·en)에 권유·벌·연속기록 표현이 없다', () => {
    const plan = ireScreenPlan({ mourn: false });
    for (const m of [ko, en] as Record<string, string>[]) {
      for (const k of [plan.lineKey, plan.sendKey, plan.sendA11yKey, plan.sketchA11yKey]) {
        expect(m[k], k).toBeTruthy();
        expect(m[k]).not.toMatch(/놓치|잊|벌써|연속|꼭|지금 바로|친구|자랑|공유해|miss|streak|don.t forget|friends|show off|share it/i);
      }
    }
  });
  it('en 새 문구는 원어민 검수 전 초안이라고 en.ts에 적혀 있다', () => {
    expect(src('i18n/en.ts')).toMatch(/A16 이레 그림[^\n]*원어민 검수 전 초안/);
  });
});

describe('정적 배선', () => {
  const morning = strip(src('screens/MorningScreen.tsx'));
  const ire = strip(src('screens/IreMorning.tsx'));
  const bar = strip(src('screens/cardText.tsx'));
  it("카드 ShareBar에서 'ire' 알약이 빠졌다 — 카드 공유(card·story)만", () => {
    expect(morning).not.toMatch(/ireState=/);
    expect(bar).not.toMatch(/pill\('ire'/);
    expect(bar).not.toMatch(/share\.ire/);
  });
  it('이레 화면에만 shareIre(ireState, look, {strokeInks, signal, omitNights}) — 지금 알약과 같은 호출', () => {
    expect(ire).toMatch(/shareIre\(state, look, \{[^}]*strokeInks[^}]*signal[^}]*omitNights/);
  });
  it('카드 아래 card-done은 morningNext를 거치고, 이레 화면에도 card-done이 있어 낮으로 간다', () => {
    expect(morning).toMatch(/morningNext\(developed\.line\.kind, stage, !!ire\)/);
    expect(morning).toMatch(/<IreMorning\b/);
    expect(ire).toMatch(/testID="card-done"/);
    expect(ire).toMatch(/onPress=\{onDone\}/);
  });
  it('그림은 core ireSketchLayout + ireWeekObjects(애도 날 포함, shared 아님)로 GameApp이 만든다', () => {
    const g = strip(src('game/GameApp.tsx'));
    expect(g).toMatch(/v3\.ireSketchLayout\(week, v3\.ireWeekObjects\(full, week\)\)/);
    expect(g).toMatch(/<MorningScreen[^]*?ire=\{/);
  });
  it('IreSketch에 a11yLabel(i18n), 큰 글씨 1.5, 새 모션은 옅어짐뿐', () => {
    expect(ire).toMatch(/<IreSketch[^>]*a11yLabel=\{t\(/);
    expect(ire).toMatch(/maxFontSizeMultiplier=\{1\.5\}/);
    expect(ire).toMatch(/FadeIn|opacity/);
    expect(ire).not.toMatch(/withSpring|withRepeat|translateY|scale:/);
  });
  it('몽망이는 그리지 않는다', () => {
    expect(ire).not.toMatch(/Mongmangi/);
  });
  it('이레 그림이 덮인 동안 아래 카드 층은 TalkBack도 읽지 않는다(카드·공유 줄 두 층, PM 리뷰)', () => {
    expect(morning).toMatch(/stage === 'ire' \? \(\{ importantForAccessibility: 'no-hide-descendants', accessibilityElementsHidden: true \}/);
    expect(morning).toMatch(/testID="dream-card" \{\.\.\.underIre\}/);
    expect(morning).toMatch(/pointerEvents="box-none" \{\.\.\.underIre\}/);
  });
});
