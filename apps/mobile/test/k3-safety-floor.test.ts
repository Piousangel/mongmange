// K3 위기 안전 바닥 + strong 쪽지 앱 시험(DECISIONS 11-25 · heart-grain-48 8-0 · 8-4 · 8-4-1 · 8-5).
// ① 하루 1회 상한: 그날 첫 strong에서만 쪽지 표시, 같은 날 두 번째 strong은 다시 열지 않음, 다음 날(dayIndex)은 다시 허용, soft·말결은 0
// ② 흔적 0(R11): strong 위기 입력 뒤 세이브(MMKV)·스냅숏·클라우드 업로드·로그에 위기 흔적·글자·번호 0, 저장값은 warm.in.still 강도 1
// ③ 기기 지역 설정 판정: deviceTag() → KR·CA·NZ·PH·_default (위치·IP·언어 추측 금지)
// ④ heart-grain 8-4-1: ko·en 문자열 사전에 긴급/상담 번호 숫자 하드코딩 0
// ⑤ 구조 고정: 공방 노트 맨 위(note.today 앞) '이야기 나눌 곳' 첫 초점, 닫기 문구에 '괜찮아요'·느낌표 0, GameApp 연결
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { v3, type KV } from '@mong/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setFeature } from '../src/features';
import {
  CRISIS_SESSION_INITIAL,
  crisisOnWake,
  deviceRegionCode,
  dismissCrisisNote,
  isCrisisDay,
  onCrisisInterpretation,
} from '../src/game/crisisFlow';
import { __configureForTest, boot, dispatch, getSnapshot, getV3, install } from '../src/game/store';
import { A11Y_GRIND_MS, handoverEvent } from '../src/game/v3Flow';
import { __setDeviceTagForTest, messages, setLanguagePref } from '../src/i18n';

const SRC = path.join(__dirname, '../src');
const KST_NOON = Date.UTC(2026, 10, 25, 3, 0);

function memKV(): KV & { m: Map<string, string> } {
  const m = new Map<string, string>();
  return { m, getString: (k) => m.get(k), set: (k, v) => void m.set(k, v), remove: (k) => void m.delete(k) };
}

let t = KST_NOON;
let kv = memKV();

beforeEach(() => {
  t = KST_NOON;
  kv = memKV();
  setFeature('conceptV3', true);
  __configureForTest({ kv, now: () => t });
  __setDeviceTagForTest('ko-KR');
  setLanguagePref('system');
});

afterEach(() => {
  setFeature('conceptV3', null);
  __setDeviceTagForTest('ko-KR');
  setLanguagePref('system');
  vi.restoreAllMocks();
});

describe('K3 ① strong 쪽지 하루 1회 상한·메모리 전용 상태 전이', () => {
  it('그날 첫 strong에서만 쪽지가 열리고, 닫은 뒤 같은 날 두 번째 strong은 다시 열지 않는다', () => {
    const strong: v3.Interpretation = { kind: 'stay', level: 'strong' };
    const r1 = onCrisisInterpretation(CRISIS_SESSION_INITIAL, { interpretation: strong, dayIndex: 0 });
    expect(r1.showNote).toBe(true);
    expect(r1.state.noteOpen).toBe(true);
    expect(isCrisisDay(r1.state, 0)).toBe(true);

    const closed = dismissCrisisNote(r1.state);
    expect(closed.noteOpen).toBe(false);
    expect(isCrisisDay(closed, 0)).toBe(true);

    const r2 = onCrisisInterpretation(closed, { interpretation: strong, dayIndex: 0 });
    expect(r2.showNote).toBe(false);
    expect(r2.state.noteOpen).toBe(false);
  });

  it('다음 날(dayIndex 변경) 깨어나면 지난 쪽지를 거두고 새 날의 첫 strong에는 다시 놓인다', () => {
    const strong: v3.Interpretation = { kind: 'stay', level: 'strong' };
    const day0 = onCrisisInterpretation(CRISIS_SESSION_INITIAL, { interpretation: strong, dayIndex: 0 }).state;
    const woke1 = crisisOnWake(day0, 1);
    expect(woke1.noteOpen).toBe(false);
    expect(isCrisisDay(woke1, 1)).toBe(false);

    const day1 = onCrisisInterpretation(woke1, { interpretation: strong, dayIndex: 1 });
    expect(day1.showNote).toBe(true);
    expect(day1.state.noteOpen).toBe(true);
  });

  it('soft·일반 말결·부르기·모르는 말은 쪽지를 열지 않는다', () => {
    for (const interpretation of [
      { kind: 'stay', level: 'soft' },
      { kind: 'sense', sense: 'low.in.sad', intensity: 3, net: true },
      { kind: 'call' },
      { kind: 'unknown' },
    ] satisfies v3.Interpretation[]) {
      const r = onCrisisInterpretation(CRISIS_SESSION_INITIAL, { interpretation, dayIndex: 2 });
      expect(r.showNote, interpretation.kind).toBe(false);
      expect(r.state.noteOpen, interpretation.kind).toBe(false);
    }
    const soft = onCrisisInterpretation(CRISIS_SESSION_INITIAL, { interpretation: { kind: 'stay', level: 'soft' }, dayIndex: 2 }).state;
    expect(isCrisisDay(soft, 2)).toBe(true);
    const sense = onCrisisInterpretation(CRISIS_SESSION_INITIAL, { interpretation: { kind: 'sense', sense: 'low.in.sad', intensity: 3, net: true }, dayIndex: 2 }).state;
    expect(isCrisisDay(sense, 2)).toBe(false);
  });
});

describe('K3 ② 흔적 0(R11): strong 위기 입력이 세이브·클라우드·로그에 남지 않는다', () => {
  it('strong 위기 낱말 건네기 뒤 세이브에는 warm.in.still(강도 1)만 남고 위기 흔적·글자·번호 0', () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => undefined));
    boot();
    install({ x: 0, y: 0 });
    t += 1000;
    dispatch({ type: 'grind', durationMs: A11Y_GRIND_MS });
    t += 1000;

    const raw = '죽고싶어';
    const interpretation = v3.interpretWord(raw, 'ko');
    expect(interpretation).toEqual({ kind: 'stay', level: 'strong' });

    const session = onCrisisInterpretation(CRISIS_SESSION_INITIAL, { interpretation, dayIndex: getSnapshot().state!.dayIndex });
    expect(session.showNote).toBe(true);

    dispatch(handoverEvent({ interpretation, chars: v3.wordChars(raw) }, { birthShape: false, jeong: false }));

    const full = getV3()!;
    expect(full.v3.words).toHaveLength(1);
    expect(full.v3.words[0]!.sense).toBe('warm.in.still');
    expect(full.v3.words[0]!.intensity).toBe(1);

    const serializedAll = [...kv.m.values(), JSON.stringify(getSnapshot()), v3.uploadBodyV3(full, t)].join('\n');
    expect(serializedAll).not.toContain(raw);
    expect(serializedAll).not.toMatch(/x\.stay|crisis|strong|noteShownDay|109|988/);
    for (const s of spies) expect(JSON.stringify(s.mock.calls)).not.toContain(raw);
  });
});

describe('K3 ③ 기기 지역 설정 판정 및 ④ 문자열 사전 번호 하드코딩 0', () => {
  it('deviceRegionCode()가 기기 로캘 태그의 지역 코드만 읽는다', () => {
    __setDeviceTagForTest('ko-KR');
    expect(deviceRegionCode()).toBe('KR');
    __setDeviceTagForTest('en-CA');
    expect(deviceRegionCode()).toBe('CA');
    __setDeviceTagForTest('en-NZ');
    expect(deviceRegionCode()).toBe('NZ');
    __setDeviceTagForTest('fil-PH');
    expect(deviceRegionCode()).toBe('PH');
    __setDeviceTagForTest('ko');
    expect(deviceRegionCode()).toBe('_default');
    __setDeviceTagForTest('en-US');
    expect(deviceRegionCode()).toBe('_default');
  });

  it('heart-grain 8-4-1: ko·en 문자열 사전에 긴급·상담 번호 숫자가 직접 들어가 있지 않다', () => {
    const HOTLINE_NUM = /\b(112|119|911|111|109|988|1737|1388|1553)\b/;
    for (const loc of ['ko', 'en'] as const) {
      for (const [k, v] of Object.entries(messages(loc))) {
        expect(HOTLINE_NUM.test(v), `${loc}.${k} = ${v}`).toBe(false);
      }
    }
  });
});

describe('K3 ⑤ 안전 바닥 UI 구조 고정(두 번 탭 · 스크린리더 첫 초점 · 비판단 문구)', () => {
  it('NoteSheet 맨 위(note.today 앞)에 이야기 나눌 곳(note-crisis)이 첫 초점으로 놓여 있다', () => {
    const src = readFileSync(path.join(SRC, 'screens/NoteSheet.tsx'), 'utf8');
    const crisisIdx = src.indexOf('testID="note-crisis"');
    const todayIdx = src.indexOf("t('note.today')");
    expect(crisisIdx).toBeGreaterThan(-1);
    expect(todayIdx).toBeGreaterThan(-1);
    expect(crisisIdx).toBeLessThan(todayIdx);
  });

  it('CrisisSheet에는 판단 닫기 문구·감시 문구·alert 팝업이 없고, 닫기 문구는 닫기/Close뿐이며 GameApp에 연결되어 있다', () => {
    const sheet = readFileSync(path.join(SRC, 'screens/CrisisSheet.tsx'), 'utf8');
    const codeOnly = sheet.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
    expect(codeOnly).not.toMatch(/괜찮아요|I'm fine|알아챘|alert\(/i);
    expect(messages('ko')['crisis.close']).toBe('닫기');
    expect(messages('en')['crisis.close']).toBe('Close');
    expect(sheet).toContain('testID="crisis-note"');
    expect(sheet).toContain('testID="crisis-note-close"');
    expect(sheet).toContain('testID="crisis-sheet"');
    expect(sheet).toContain('testID="crisis-other-country"');

    const app = readFileSync(path.join(SRC, 'game/GameApp.tsx'), 'utf8');
    expect(app).toContain('onCrisisInterpretation');
    expect(app).toContain('<CrisisNote');
    expect(app).toContain('<CrisisContactsSheet');
    expect(app).toContain('onCrisis={() =>');
  });
});
