// R5 출시 관문 Q14 위젯 — 있는 만큼만. 1.0 위젯은 '몽망이 이름 한 줄'뿐이다(A4 마무리 · sync.ts): 세 상태 그림 전환·접근성 라벨·틴트/다크는
// 아직 만들어지지 않았다(Swift·Android 파일 머리 주석 "화면은 C3 몫"). 그래서 여기서는
//   ① 지금 있는 값에 재촉·죄책감 낱말이 한 글자도 없고 어떤 몽망이 상태에서도 같은 값(= 상태가 말을 만들지 않음)
//   ② 위젯 소스(Swift·Android·JS) 문자열에 재촉·죄책감·숫자·연속 낱말 0, 스스로 새로 고치지 않는 갱신 정책
//   ③ 아직 없는 것(접근성 라벨·세 상태 전환 함수)은 it.fails로 걸어 둔다 — 만들어지면 이 시험이 빨개져서 진짜 시험으로 바꾸게 한다
// 실기기(틴트·다크 실루엣, 스크린리더 읽기, 크래시 0)는 사람·기기 몫.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { sim } from '@mong/core';
import { describe, expect, it, vi } from 'vitest';
import { messages, setLanguagePref } from '../src/i18n';
import { widgetValueOf } from '../src/widget/sync';

vi.mock('../src/widget/value', () => ({ writeWidgetValue: vi.fn(() => true) }));

const APP = path.resolve(__dirname, '..');
const read = (p: string) => readFileSync(path.join(APP, p), 'utf8');
const strip = (src: string) => src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
const PUSH_KO = /오세요|돌아와|돌봐|챙겨|빨리|어서|놓치|잊지|기다리|보고\s*싶|외로|서운|미안|걱정|굶|시들|말라|죽|연속|\d+\s*일|스트릭|끊/;
const PUSH_EN = /come back|hurry|don'?t (forget|miss)|waiting|miss(ed)? you|lonely|sorry|worr|starv|wither|dying|streak|\d+\s*days?/i;

describe('Q14 ① 위젯 값은 이름 한 줄 — 어떤 상태에서도', () => {
  const KST = 540;
  const T = Date.UTC(2026, 10, 25, 0, 0);
  const H = 3_600_000;
  const base = sim.createInitial(T, KST, 5);
  const states: [string, sim.State][] = [
    ['첫날', base],
    ['이름 있음', { ...base, name: { text: '먹보', at: T } }],
    ['이름 있음 + 재운 뒤', { ...base, name: { text: '먹보', at: T }, phase: 'asleep' as const }],
    ['오래 돌보지 않음(마른 상태)', { ...base, name: { text: '먹보', at: T }, lastCareAt: T - 200 * H }],
    ['애도 날', { ...base, name: { text: '먹보', at: T }, mourning: true } as unknown as sim.State],
  ];
  for (const loc of ['ko', 'en'] as const) {
    it.each(states)(`${loc}: %s → 값은 이름뿐이고 재촉·죄책감·숫자 낱말이 없다`, (_n, st) => {
      setLanguagePref(loc);
      const v = widgetValueOf(st);
      expect(v).toBe(st.name?.text ?? (messages(loc) as Record<string, string>)['name.default']);
      expect(v).not.toMatch(loc === 'ko' ? PUSH_KO : PUSH_EN);
      expect(v.length).toBeLessThanOrEqual(12);
    });
  }
  it('같은 이름이면 상태가 달라도 값이 같다(상태에 따라 말이 바뀌지 않는다)', () => {
    const vals = new Set(states.filter(([n]) => n !== '첫날').map(([, s]) => widgetValueOf(s)));
    expect(vals.size).toBe(1);
  });
});

describe('Q14 ② 위젯 소스 — 재촉·죄책감 낱말 0, 스스로 새로 고치지 않음', () => {
  const swift = strip(read('targets/widget/MongWidget.swift'));
  const android = strip(read('src/widget/androidTask.tsx'));
  const sync = strip(read('src/widget/sync.ts'));
  it('문자열 리터럴에 재촉·죄책감·연속 낱말이 없다', () => {
    for (const [name, src] of [['MongWidget.swift', swift], ['androidTask.tsx', android], ['sync.ts', sync]] as const) {
      const lits = [...src.matchAll(/"([^"\n]*)"|'([^'\n]*)'/g)].map((m) => m[1] ?? m[2] ?? '').filter((x) => /[가-힣A-Za-z]{3,}/.test(x));
      for (const l of lits) {
        expect(l, `${name}: ${l}`).not.toMatch(PUSH_KO);
        expect(l, `${name}: ${l}`).not.toMatch(PUSH_EN);
      }
    }
  });
  it('iOS는 스스로 새로 고치지 않고(.never) 앱이 값을 쓸 때만 다시 그린다 — 알림처럼 재촉하는 갱신 0', () => {
    expect(swift).toMatch(/policy:\s*\.never/);
    expect(swift).not.toMatch(/\.after\(|\.atEnd/);
  });
  it('Android 위젯 값은 한 곳(MMKV mong.widget)에서 읽고, 빈 값·손상 값을 안전 복구하며 숫자·날 수가 없다', () => {
    expect(android).toMatch(/decodeWidgetPayload\(value\)/);
    expect(android).not.toMatch(/\bnight\b|\bstreak\b|dayIndex/);
  });
});

describe('Q14 ③ 한지 위젯 접근성·세 상태·다크/틴트 대응', () => {
  it('스크린리더 라벨: iOS 위젯 뷰에 accessibilityLabel이 있다', () => {
    expect(read('targets/widget/MongWidget.swift')).toMatch(/accessibilityLabel/);
  });
  it('스크린리더 라벨: Android 위젯 렌더에 contentDescription/accessibilityLabel이 있다', () => {
    expect(read('src/widget/androidTask.tsx')).toMatch(/contentDescription|accessibilityLabel/);
  });
  it('세 상태 전환 순수 함수(src/widget/state.ts)가 있다', () => {
    expect(() => readFileSync(path.join(APP, 'src/widget/state.ts'), 'utf8')).not.toThrow();
  });
  it('iOS 틴트·다크 모드 대응(widgetAccentable·colorScheme·widgetRenderingMode)이 위젯 뷰에 있다', () => {
    expect(read('targets/widget/MongWidget.swift')).toMatch(/widgetAccentable|colorScheme|widgetRenderingMode/);
  });
});
