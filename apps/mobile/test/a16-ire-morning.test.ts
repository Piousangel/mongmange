// A16 V43: 이레 그림을 7번째 아침 카드 뒤 한 장으로 붙인다(PM 추천안, 12-20 회의에서 렌더 보고 확정).
// 순수 분기(morningNext·ireMorningWeek·ireScreenPlan) + 정적 배선.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ireMorningWeek, ireScreenPlan, morningNext } from '../src/game/ireMorning';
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

describe('ireMorningWeek', () => {
  it('깬 밤 수(slept) → 이레(1~4). 7밤 = 1, 8밤 = 2, 28밤 = 4', () => {
    expect([1, 7, 8, 14, 15, 28].map(ireMorningWeek)).toEqual([1, 1, 2, 2, 3, 4]);
  });
  it('0·이상한 값은 1', () => {
    expect(ireMorningWeek(0)).toBe(1);
    expect(ireMorningWeek(Number.NaN)).toBe(1);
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
});
