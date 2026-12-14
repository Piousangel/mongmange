// V8 '세 도구 정식'(rollout-plan V8, concept-review 5절): 벼루 = 먹 양(최소 1자, 막지 않음) · 연적 = 내려놓기(풀림 → 재우기) · 획 씻기 제거.
// 색 토큰 wash(담채 색 이름: C.wash·inkL.wash·PALETTE.*.wash·WASH_FACE·griefWash·layer 'wash')는 '획 씻기'가 아니므로 검사에서 빼고 본다.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { v3 } from '@mong/core';
import { describe, expect, it } from 'vitest';
import { messages } from '../src/i18n';
import { dropperPlan, releaseFrame, releaseMarksOf, RELEASE_MS } from '../src/game/v3Flow';

const ROOT = path.resolve(__dirname, '../../..');
const MIN = 60_000;
const KST = 540;
const kst = (m: number, d: number, h: number, min = 0) => Date.UTC(2026, m - 1, d, h, min) - KST * MIN;
const fresh = () => v3.createV3(kst(11, 25, 9), KST, 7, { birth: { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 } });
const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });
const hand = () => Array.from({ length: 90 }, (_, i) => {
  const u = i / 89;
  const th = 1.4 + u * 1.2;
  return { x: Math.sin(th) * (0.56 + u * 0.2), y: -Math.cos(th) * (0.56 + u * 0.2), t: Math.round(u * 900) };
});

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    if (n === 'node_modules' || n.startsWith('.')) continue;
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(n)) out.push(p);
  }
  return out;
}

describe('(a) 획 씻기 경로 0 — v3 경로', () => {
  // v3 경로 = core v3/·앱의 v3 흐름·시트·한 마디/긋기 화면. 색 토큰 이름(griefWash·WASH_FACE·.wash)은 패턴에 걸리지 않는다
  const STROKE_WASH = /washStroke|strokeWashed|WASH_WINDOW|washOpen|washUsed|applyWash|onJarTap|line\.wash|stroke\.wash|testID="wash"|씻/;
  const v3Only = [
    ...walk(path.join(ROOT, 'packages/core/src/v3')),
    path.join(ROOT, 'apps/mobile/src/game/v3Flow.ts'),
    path.join(ROOT, 'apps/mobile/src/screens/V3Sheets.tsx'),
    path.join(ROOT, 'apps/mobile/src/render/WaterRelease.tsx'),
  ];
  const hitsOf = (files: string[]) =>
    files.flatMap((f) =>
      readFileSync(f, 'utf8')
        .split('\n')
        .map((l, i) => ({ f: path.relative(ROOT, f), i: i + 1, l: l.trim() }))
        // 주석과, v3 이벤트 열에서 씻기를 '빼는' 형(Exclude) 한 줄, 런타임에 씻기를 '버리는' 심층 방어 한 줄(reduceV3 첫 줄)은 제외
        .filter((x) => STROKE_WASH.test(x.l) && !/^(\/\/|\*|\/\*)/.test(x.l) && !/Exclude<SimEvent/.test(x.l) && !/type === 'washStroke'\) return tickV3\(/.test(x.l)),
    );
  it('v3 전용 소스(core v3/·v3Flow·벼루/한 마디 시트·풀림 연출)에 씻기 함수·상태·문구 키가 없다', () => {
    expect(hitsOf(v3Only)).toEqual([]);
  });
  it('v3와 옛 v2가 같이 쓰는 파일(GameApp·StrokeScreen)의 씻기 잔재는 v2 전용 자리에만 있다(v3 갈래는 닿지 않음)', () => {
    const stroke = readFileSync(path.join(ROOT, 'apps/mobile/src/screens/StrokeScreen.tsx'), 'utf8');
    // v3면 되돌리기 없는 라벨만, v2면 V2WashJar
    expect(stroke).toMatch(/game\.v3 \? \([\s\S]*?testID="dropper"[\s\S]*?\) : \(\s*<V2WashJar/);
    const app = readFileSync(path.join(ROOT, 'apps/mobile/src/game/GameApp.tsx'), 'utf8');
    expect(app).toMatch(/washOpen: v3On \? false : washOpen/);
    expect(app).toMatch(/onJarTap: \(\) => !v3On && /);
    // v3 갈래(strokeAccepted의 isV3Mode 안)는 씻기 창을 열지 않는다
    const v3Branch = app.slice(app.indexOf("case 'strokeAccepted':"), app.indexOf("sound.play('strokeAttach')"));
    expect(v3Branch).not.toMatch(/setWashOpen|WASH_WINDOW/);
  });
  it('v3 이벤트 열은 씻기 이벤트를 아예 모른다(형 수준) — 실행 시에도 v3 상태의 획을 지우지 않는다', () => {
    const src = readFileSync(path.join(ROOT, 'packages/core/src/v3/state.ts'), 'utf8');
    expect(src).toMatch(/V3Event =\s*\n?\s*\| Exclude<SimEvent, \{ type: 'washStroke' \}>/);
  });
  it('v3에서 보이는 문구(v3.* · 연적 · 긋기 화면 연적 라벨)에 씻기 문구가 없다', () => {
    for (const loc of ['ko', 'en'] as const) {
      const m = messages(loc) as Record<string, string>;
      const keys = Object.keys(m).filter((k) => /^v3\./.test(k) || /dropper/.test(k) || k === 'stroke.dropper.a11y');
      expect(keys.length).toBeGreaterThan(5);
      for (const k of keys) expect(m[k], `${loc}:${k}`).not.toMatch(/씻|wash/i);
    }
  });
});

describe('(b) 벼루 = 먹 양 — D-05(막지 않음)', () => {
  const at = kst(11, 25, 10);
  it('0초 갈아도 1자는 쓸 수 있다 — 막는 사유가 없다', () => {
    const s = fresh();
    expect(v3.inkCells(s)).toBe(1);
    expect(v3.writeBlock(s)).toBeNull();
    const r = v3.reduceV3(s, { type: 'write', at, word: word('비'), chars: 1, raw: hand() });
    expect(r.effects.some((e) => e.type === 'writeRejected')).toBe(false);
    expect(r.state.v3.words).toHaveLength(1);
  });
  it('0초 갈고는 2자 이상을 쓸 수 없다(먹 양이 1)', () => {
    const r = v3.reduceV3(fresh(), { type: 'write', at, word: word('행복해'), chars: 3, raw: hand() });
    expect(r.effects).toContainEqual({ type: 'writeRejected', reason: 'tooLong' });
  });
  it('간 시간에 따라 1~6자로 단조 증가하고 6을 넘지 않는다', () => {
    let prev = 0;
    for (let ms = 0; ms <= 60_000; ms += 250) {
      const c = v3.inkCellsOfMs(ms);
      expect(c).toBeGreaterThanOrEqual(prev);
      expect(c).toBeGreaterThanOrEqual(1);
      expect(c).toBeLessThanOrEqual(6);
      prev = c;
    }
    expect(v3.inkCellsOfMs(0)).toBe(1);
    expect(v3.inkCellsOfMs(1e9)).toBe(6);
    const s = v3.reduceV3(fresh(), { type: 'grind', at, durationMs: 1e9 }).state;
    expect(v3.inkCells(s)).toBe(6);
  });
  it('쓰기·연적을 막는 사유 목록에 먹이 없다(noInk 없음) — 갈기 양과 무관하게 쓰기 가능·재우기 가능', () => {
    expect(readFileSync(path.join(ROOT, 'packages/core/src/v3/state.ts'), 'utf8')).not.toMatch(/WriteBlock = [^;]*noInk/);
    for (const ms of [0, 1, 800, 1500, 4000, 9000]) {
      let s = fresh();
      if (ms > 0) s = v3.reduceV3(s, { type: 'grind', at, durationMs: ms }).state;
      expect(v3.writeBlock(s)).toBeNull();
      const night = v3.reduceV3(s, { type: 'putToSleep', at: kst(11, 25, 22) });
      expect(night.effects.some((e) => e.type === 'slept')).toBe(true);
    }
  });
});

describe('(c) 연적 = 내려놓기 — 풀림 → 재우기, 막지 않음, 복귀 물방울 유지', () => {
  it('오늘 쓴 말이 있으면 풀림 → 재우기 순서, 없어도 재우기는 된다', () => {
    expect(dropperPlan({ canSleep: true, wordToday: true, reduceMotion: false }).steps).toEqual(['release', 'sleep']);
    expect(dropperPlan({ canSleep: true, wordToday: false, reduceMotion: false }).steps).toEqual(['sleep']);
    expect(dropperPlan({ canSleep: true, wordToday: false, reduceMotion: true }).steps).toEqual(['sleep']);
    // 졸리지 않은 때 = 풀림 없이 곧장 보내 '아직 안 졸려요' 안내(sim이 답한다). 연출이 재우기를 늦추지 않는다
    expect(dropperPlan({ canSleep: false, wordToday: true, reduceMotion: false })).toMatchObject({ steps: ['sleep'], releaseMs: 0 });
  });
  it('풀림은 2초 안팎, 모션 줄이기판도 같은 순서(길이만 페이드)', () => {
    expect(RELEASE_MS).toBeGreaterThanOrEqual(1500);
    expect(RELEASE_MS).toBeLessThanOrEqual(2500);
    const p = dropperPlan({ canSleep: true, wordToday: true, reduceMotion: true });
    expect(p.steps).toEqual(['release', 'sleep']);
    expect(p.motion).toBe('fade');
    expect(dropperPlan({ canSleep: true, wordToday: true, reduceMotion: false }).motion).toBe('water');
  });
  it('풀림 연출: 글자 흔적은 사라지고 수면 무늬가 번진다. 모션 줄이기판은 페이드만(번짐·이동 0). 글자는 그리지 않는다', () => {
    const marks = releaseMarksOf('stroke-1');
    expect(marks.length).toBeGreaterThanOrEqual(1);
    expect(marks.length).toBeLessThanOrEqual(6);
    expect(releaseMarksOf('stroke-1')).toEqual(marks); // 결정적
    for (const m of marks) expect(Object.keys(m).sort()).toEqual(['r', 'x', 'y']); // 글자·문자열 필드 없음
    const f0 = releaseFrame(0, 'water');
    const f1 = releaseFrame(RELEASE_MS * 0.5, 'water');
    const f2 = releaseFrame(RELEASE_MS, 'water');
    expect(f0.mark).toBeGreaterThan(f1.mark);
    expect(f1.mark).toBeGreaterThan(f2.mark);
    expect(f2.mark).toBe(0);
    expect(f1.ring).toBeGreaterThan(f0.ring);
    expect(f1.ringAlpha).toBeGreaterThan(0);
    expect(f2.ringAlpha).toBe(0);
    for (const t of [0, 400, 900, RELEASE_MS]) {
      const r = releaseFrame(t, 'fade');
      expect(r.ring).toBe(0); // 번지지 않는다
      expect(r.ringAlpha).toBe(0);
    }
    expect(releaseFrame(0, 'fade').mark).toBeGreaterThan(releaseFrame(RELEASE_MS, 'fade').mark);
  });
  it('쓴 말이 있든 없든 sim은 재우고, 연적으로 재운 밤만 센다', () => {
    const t0 = kst(11, 25, 10);
    let s = fresh();
    s = v3.reduceV3(s, { type: 'grind', at: t0, durationMs: 3000 }).state;
    s = v3.reduceV3(s, { type: 'write', at: t0 + MIN, word: word('비'), chars: 1, raw: hand() }).state;
    expect(v3.todaysWord(s)).not.toBeNull();
    const slept = v3.reduceV3(s, { type: 'putToSleep', at: kst(11, 25, 22) });
    expect(slept.effects.some((e) => e.type === 'slept')).toBe(true);
    const none = v3.reduceV3(fresh(), { type: 'putToSleep', at: kst(11, 25, 22) });
    expect(none.effects.some((e) => e.type === 'slept')).toBe(true);
    expect(v3.todaysWord(fresh())).toBeNull();
  });
  it('복귀 물방울(rehydrated)은 v3에서도 그대로 — 오래 비운 뒤 첫 터치', () => {
    let s = v3.reduceV3(fresh(), { type: 'appBackground', at: kst(11, 25, 9, 30) }).state;
    s = v3.reduceV3(s, { type: 'appForeground', at: kst(11, 27, 14), tzOffsetMin: KST }).state;
    const r = v3.reduceV3(s, { type: 'tap', at: kst(11, 27, 14) + 1000, target: 'body', holdMs: 0, x: 0, y: 0 });
    expect(r.effects.some((e) => e.type === 'rehydrated')).toBe(true);
  });
});

describe('(d) 문구 — 연적은 지우개가 아니고 치유 효능을 말하지 않는다', () => {
  const BAD = /지우|없애|씻|erase|wash away|washed|heal|치유|낫게|치료/i;
  it('ko·en 연적(v3.dropper·obj.dropper·stroke.dropper)·재우기 문구에 금지어가 없다', () => {
    for (const loc of ['ko', 'en'] as const) {
      const m = messages(loc) as Record<string, string>;
      const keys = Object.keys(m).filter((k) => /dropper|^v3\.(night|sleep|release|line\.firstWord)/.test(k));
      expect(keys.length).toBeGreaterThan(3);
      for (const k of keys) expect(m[k], `${loc}:${k}`).not.toMatch(BAD);
    }
  });
  it('연적 풀림 문구 키(v3.release.a11y)가 두 언어에 있고 금지어가 없다', () => {
    for (const loc of ['ko', 'en'] as const) {
      const s = (messages(loc) as Record<string, string>)['v3.release.a11y'];
      expect(s).toBeTruthy();
      expect(s).not.toMatch(BAD);
    }
  });
});

describe('V8 PM 리뷰: 런타임 씻기 이벤트 심층 방어', () => {
  it('reduceV3에 옛 washStroke가 들어와도 획이 그대로이고 효과가 없다', () => {
    const s0 = fresh();
    const w = v3.reduceV3(s0, { type: 'write', at: kst(11, 25, 10), word: word('비'), chars: 1, raw: hand() }).state;
    expect(w.sim.strokes.length).toBe(1); // 전제: 씻을 획이 있다(없으면 시험이 비어 버린다)
    const strokes = JSON.stringify(w.sim.strokes);
    // 옛 sim 씻기 창(WASH_WINDOW_MS 5초) 안 — 방어가 없으면 sim이 마지막 획을 지운다
    const r = v3.reduceV3(w, { type: 'washStroke', at: kst(11, 25, 10) + 2000 } as unknown as v3.V3Event);
    expect(JSON.stringify(r.state.sim.strokes)).toBe(strokes);
    expect(r.effects).toEqual([]);
  });
});

