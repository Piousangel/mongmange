// V29 밥 알림(로컬) 완료 조건 시험 ①~⑦ (DECISIONS '[PM 11-25] V29 완료 조건 시험', care-rituals 2-3).
// expo-notifications는 모듈 안 지연 로드(require)라 vi.mock이 닿지 않는다 — notify.ts의 __setNotificationsForTest로 가짜(예약 저장소 모사)를 꽂는다.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { SAVE_KEYS, sim, v3, type KV, type RawPoint } from '@mong/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Linking: { openSettings: async () => {} }, Platform: { OS: 'android' }, AppState: { currentState: 'active' } }));

import { isOn, setFeature, setRemoteLayer } from '../src/features';
import { __configureForTest, boot, dispatch, getSnapshot, getV3, goBackground, goForeground, install } from '../src/game/store';
import { MEAL_NUDGE_ID, mealNudgeAt, mealNudgeBodyKey, type MealNudgePlanInput } from '../src/game/mealNudge';
import { cancelMealNudgeOnOpen, syncMealNudgeOnBackground } from '../src/game/mealNudgeFlow';
import { __setNotificationsForTest, cancelMealNudge, scheduleMealNudge } from '../src/game/notify';
import { messages } from '../src/i18n';

const HOUR = 3_600_000;
const KST_NOON = Date.UTC(2026, 10, 25, 3, 0);
/** 설치 첫 낮 → 다음 깸(11-26 06:00 KST), 그다음 깸(11-27 06:00 KST) */
const WAKE1 = Date.UTC(2026, 10, 25, 21, 0);
const WAKE2 = WAKE1 + 24 * HOUR;
/** 아침 시각 + 6h(M4 전 대체값) = 낮 12시 KST */
const NUDGE_NEXT = WAKE1 + 6 * HOUR;
const NUDGE_NEXT_NEXT = WAKE2 + 6 * HOUR;

function memKV(): KV & { m: Map<string, string> } {
  const m = new Map<string, string>();
  return { m, getString: (k) => m.get(k), set: (k, v) => void m.set(k, v), remove: (k) => void m.delete(k) };
}
function handStroke(): RawPoint[] {
  const out: RawPoint[] = [];
  for (let i = 0; i < 90; i++) {
    const u = i / 89;
    const th = 1.4 + u * 1.2;
    out.push({ x: Math.sin(th) * (0.56 + u * 0.2), y: -Math.cos(th) * (0.56 + u * 0.2), t: Math.round(u * 900) });
  }
  return out;
}
const wordOf = (text: string) => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' as const });

/** expo-notifications 가짜: 예약 저장소(Android 재부팅 복구용 SharedPreferences 모사) + 알림 센터 */
function fakeNotifications(opts: { granted?: boolean } = {}) {
  const store = new Map<string, { identifier: string; content: Record<string, unknown>; trigger: Record<string, unknown> }>();
  const presented = new Set<string>();
  const calls: string[] = [];
  let granted = opts.granted ?? true;
  const mod = {
    AndroidImportance: { DEFAULT: 3 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    setNotificationHandler: () => {},
    setNotificationChannelAsync: async () => {},
    getPermissionsAsync: async () => ({ granted, canAskAgain: !granted }),
    requestPermissionsAsync: async () => ({ granted, canAskAgain: !granted }),
    scheduleNotificationAsync: async (r: { identifier: string; content: Record<string, unknown>; trigger: Record<string, unknown> }) => {
      calls.push(`schedule:${r.identifier}`);
      store.set(r.identifier, r);
      return r.identifier;
    },
    cancelScheduledNotificationAsync: async (id: string) => {
      calls.push(`cancel:${id}`);
      store.delete(id);
    },
    cancelAllScheduledNotificationsAsync: async () => {
      calls.push('cancelAll');
      store.clear();
    },
    dismissNotificationAsync: async (id: string) => {
      calls.push(`dismiss:${id}`);
      presented.delete(id);
    },
    getAllScheduledNotificationsAsync: async () => [...store.values()],
  };
  return { mod, store, presented, calls, setGranted: (g: boolean) => (granted = g) };
}

let t = KST_NOON;
let kv = memKV();
let fake = fakeNotifications();
beforeEach(() => {
  t = KST_NOON;
  kv = memKV();
  fake = fakeNotifications();
  __setNotificationsForTest(fake.mod as never);
  setFeature('conceptV3', true);
  __configureForTest({ kv, now: () => t });
  boot();
  install({ x: 0, y: 0 });
});
afterEach(() => {
  __setNotificationsForTest(null);
  setFeature('conceptV3', null);
});

function writeWord(text: string) {
  t += 1000;
  dispatch({ type: 'grind', durationMs: 4000 });
  t += 1000;
  const eff = dispatch({ type: 'write', word: wordOf(text), chars: [...text].length, raw: handStroke() });
  expect(eff.some((e) => e.type === 'wordAccepted'), text).toBe(true);
}
/** 앱이 뒤로 갈 때(GameApp 리스너와 같은 순서: sim에 알린 뒤 예약) */
async function closeApp() {
  goBackground();
  await syncMealNudgeOnBackground();
}
const optIn = (on = true) => dispatch({ type: 'mealNudge', on });
const meal = () => [...fake.store.values()].filter((r) => r.identifier === MEAL_NUDGE_ID);
const dateOf = (r: { trigger: Record<string, unknown> }) => r.trigger.date as number;

describe('① 곁 대답 깸 = 같은 한 획의 고요 깸 → 예약 시각 같음 (대조군)', () => {
  // 쪽지·숨 맞추기(strong)·위기 soft·섭식 soft·고요·모르는 말·이름 부르기 등 — 예약은 hasWord 하나로만 정해진다
  const CASES = ['행복해', '죽고싶', '먹토', '...', 'ㅋㅋㅋ', '몽망아', 'qwx'];
  it('말 종류와 상관없이 예약 시각·id·내용이 같다', async () => {
    const seen: string[] = [];
    for (const text of CASES) {
      kv.m.clear();
      fake.store.clear();
      boot();
      install({ x: 0, y: 0 });
      optIn();
      writeWord(text);
      await closeApp();
      expect(meal(), text).toHaveLength(1);
      const r = meal()[0]!;
      seen.push(JSON.stringify({ at: dateOf(r), id: r.identifier, content: r.content }));
    }
    expect(new Set(seen).size).toBe(1);
    expect(JSON.parse(seen[0]!).at).toBe(NUDGE_NEXT_NEXT);
  });
  it('순수 함수 입력 = hasWord·옵트인·권한·시각 설정뿐(말결·위기 칸이 없다)', () => {
    const i: MealNudgePlanInput = { hasWord: true, nudgeOptIn: true, osPermission: true, firstWakeAt: WAKE1, bedtimeLocalMin: 1380, morningLocalMin: 360, tzOffsetMin: 540, now: KST_NOON };
    expect(Object.keys(i).sort()).toEqual(['bedtimeLocalMin', 'firstWakeAt', 'hasWord', 'morningLocalMin', 'now', 'nudgeOptIn', 'osPermission', 'tzOffsetMin']);
    expect(mealNudgeAt(i)).toBe(NUDGE_NEXT_NEXT);
  });
});

describe('① 구조(정적): 예약 경로는 위기 대조·사전·sense를 가져오지 않는다', () => {
  const src = (f: string) => readFileSync(path.join(__dirname, '../src/game', f), 'utf8');
  const code = (f: string) => src(f).replace(/\/\/.*$/gm, '').replace(/\/\*[^]*?\*\//g, '');
  for (const f of ['mealNudge.ts', 'mealNudgeFlow.ts']) {
    it(`${f}: import는 허용 목록뿐이고 sense·위기·사전 낱말이 없다`, () => {
      const imports = [...src(f).matchAll(/from '([^']+)'/g)].map((m) => m[1]);
      const allowed = new Set(['@mong/core', './store', './notify', './mealNudge', 'react-native']);
      for (const i of imports) expect(allowed.has(i!), `${f} import ${i}`).toBe(true);
      expect(code(f)).not.toMatch(/\bsense\b|interpretWord|lexicon|crisis|위기|grief|\.word\b|\.text\b|familyOf/);
    });
  }
  it('core v3/nudge.ts는 import 0 그대로', () => {
    const n = readFileSync(path.join(__dirname, '../../../packages/core/src/v3/nudge.ts'), 'utf8');
    expect(n).not.toMatch(/^\s*import\b/m);
  });
});

describe('② 쓰지 않은 깸 → 다음 깸, 쓴 깸 → 다음다음 깸 (늘 하나)', () => {
  it('안 쓴 깸: 다음 깸(익숙한 시각 = 아침 + 6h) 하나', async () => {
    optIn();
    await closeApp();
    expect(meal()).toHaveLength(1);
    expect(dateOf(meal()[0]!)).toBe(NUDGE_NEXT);
  });
  it('쓴 깸: 다음다음 깸 하나', async () => {
    optIn();
    writeWord('행복해');
    await closeApp();
    expect(meal()).toHaveLength(1);
    expect(dateOf(meal()[0]!)).toBe(NUDGE_NEXT_NEXT);
  });
  it('백그라운드를 거듭해도 늘 하나만(덮어씀)', async () => {
    optIn();
    await closeApp();
    await closeApp();
    await closeApp();
    expect(meal()).toHaveLength(1);
    expect(fake.store.size).toBe(1);
  });
  it('조용한 시간(잠 시각 ~ 아침 + 1h)은 피하고, 꿈 알림(깰 수 있는 시각)과 4h 이상 떨어진다', () => {
    const base: MealNudgePlanInput = { hasWord: false, nudgeOptIn: true, osPermission: true, firstWakeAt: WAKE1, bedtimeLocalMin: 1380, morningLocalMin: 360, tzOffsetMin: 540, now: KST_NOON };
    // 잠 시각이 낮 12시(= 아침 + 6h가 조용한 시간 안) → 아침 + 1h 뒤로 미룬다
    const at = mealNudgeAt({ ...base, bedtimeLocalMin: 12 * 60 })!;
    const local = (at / 60_000 + 540) % 1440;
    expect(local >= 7 * 60 && local < 12 * 60).toBe(true);
    expect(at).toBeGreaterThan(WAKE1);
    // 아침 시각 변경(밤 시프트 등)에도 꿈 알림과 4h 이상
    for (const morning of [0, 180, 360, 540, 720, 1200]) {
      const w1 = Date.UTC(2026, 10, 26, 0, 0) + ((morning - 540 + 1440) % 1440) * 60_000;
      const a = mealNudgeAt({ ...base, morningLocalMin: morning, firstWakeAt: w1, bedtimeLocalMin: (morning + 1020) % 1440 })!;
      expect(a - w1, `morning ${morning}`).toBeGreaterThanOrEqual(4 * HOUR);
    }
  });
});

describe('③ 앱 열기 → meal-nudge 취소(꿈 알림은 그대로) + 알림 센터에 남은 것도 치움', () => {
  it('id로만 지운다(cancelAll 아님)', async () => {
    optIn();
    fake.store.set('mong-morning', { identifier: 'mong-morning', content: {}, trigger: { date: WAKE1 } });
    await closeApp();
    expect(meal()).toHaveLength(1);
    fake.presented.add(MEAL_NUDGE_ID);
    await cancelMealNudgeOnOpen();
    expect(meal()).toHaveLength(0);
    expect(fake.store.has('mong-morning')).toBe(true);
    expect(fake.presented.has(MEAL_NUDGE_ID)).toBe(false);
    expect(fake.calls).toContain(`cancel:${MEAL_NUDGE_ID}`);
    expect(fake.calls).toContain(`dismiss:${MEAL_NUDGE_ID}`);
    expect(fake.calls).not.toContain('cancelAll');
  });
  it('GameApp: 앞으로 돌아올 때·부팅 때 취소하고, 뒤로 갈 때 예약한다(최소 줄)', () => {
    const app = readFileSync(path.join(__dirname, '../src/game/GameApp.tsx'), 'utf8');
    expect(app).toMatch(/void cancelMealNudgeOnOpen\(\)/);
    expect(app).toMatch(/void syncMealNudgeOnBackground\(\)/);
    const listener = app.slice(app.indexOf("AppState.addEventListener('change'"), app.indexOf('const iv = setInterval'));
    expect(listener.indexOf('cancelMealNudgeOnOpen')).toBeGreaterThan(listener.indexOf("st === 'active'"));
    expect(listener.indexOf('cancelMealNudgeOnOpen')).toBeLessThan(listener.indexOf("st === 'background'"));
    expect(listener.indexOf('syncMealNudgeOnBackground')).toBeGreaterThan(listener.indexOf("st === 'background'"));
  });
});

describe('④ 꺼짐·OS 권한 없음 → 0개', () => {
  it('기본 꺼짐: 예약 0', async () => {
    expect(getV3()!.v3.meal.nudgeOptIn).toBe(false);
    await closeApp();
    expect(fake.store.size).toBe(0);
    expect(fake.calls.filter((c) => c.startsWith('schedule'))).toEqual([]);
  });
  it('켰어도 OS 권한이 없으면 0, 껐다 켜도 흔적 없음', async () => {
    fake.setGranted(false);
    optIn();
    await closeApp();
    expect(fake.store.size).toBe(0);
    fake.setGranted(true);
    optIn(false);
    await closeApp();
    expect(fake.store.size).toBe(0);
  });
  it('켰다가 끄면 남은 예약도 지운다', async () => {
    optIn();
    await closeApp();
    expect(meal()).toHaveLength(1);
    optIn(false);
    await closeApp();
    expect(meal()).toHaveLength(0);
  });
  it('순수 함수: 꺼짐·권한 없음·이미 지난 시각은 null', () => {
    const i: MealNudgePlanInput = { hasWord: false, nudgeOptIn: true, osPermission: true, firstWakeAt: WAKE1, bedtimeLocalMin: 1380, morningLocalMin: 360, tzOffsetMin: 540, now: KST_NOON };
    expect(mealNudgeAt({ ...i, nudgeOptIn: false })).toBeNull();
    expect(mealNudgeAt({ ...i, osPermission: false })).toBeNull();
    expect(mealNudgeAt({ ...i, now: WAKE2 + 20 * HOUR })).toBeNull();
  });
});

describe('⑤ 세이브 바이트가 알림 경로 전후로 같음', () => {
  it('예약·취소·권한 없음 경로 모두 저장소를 건드리지 않는다', async () => {
    optIn();
    writeWord('행복해');
    goBackground(); // sim이 백그라운드를 아는 저장은 알림 경로 밖(기존 동작) — 그 뒤 바이트를 기준으로 삼는다
    const before = JSON.stringify([...kv.m.entries()]);
    await syncMealNudgeOnBackground();
    expect(meal()).toHaveLength(1);
    expect(JSON.stringify([...kv.m.entries()])).toBe(before);
    await cancelMealNudgeOnOpen();
    expect(JSON.stringify([...kv.m.entries()])).toBe(before);
    fake.setGranted(false);
    await syncMealNudgeOnBackground();
    expect(JSON.stringify([...kv.m.entries()])).toBe(before);
    expect(kv.m.has(SAVE_KEYS.main)).toBe(false);
  });
  it('알림 모듈·흐름 모듈은 저장·set 호출이 없다(정적)', () => {
    for (const f of ['mealNudge.ts', 'mealNudgeFlow.ts']) {
      const s = readFileSync(path.join(__dirname, '../src/game', f), 'utf8').replace(/\/\/.*$/gm, '');
      expect(s, f).not.toMatch(/setMeta|writeSave|kv\.|storage|dispatch\(/);
    }
  });
});

describe('⑥ Android 예약 저장소: 취소 뒤 비어 있다(실기기 재부팅은 별도)', () => {
  it('예약 → 취소 → 저장소에 밥 알림 0, 백그라운드마다 먼저 지우고 새로 하나', async () => {
    optIn();
    await closeApp();
    expect(fake.store.size).toBe(1);
    await cancelMealNudgeOnOpen();
    expect([...fake.store.keys()]).toEqual([]);
    // 예약 직전 같은 id를 먼저 지운다(재부팅 복구 저장소에 둘이 남지 않게)
    fake.calls.length = 0;
    await closeApp();
    expect(fake.calls.indexOf(`cancel:${MEAL_NUDGE_ID}`)).toBeGreaterThanOrEqual(0);
    expect(fake.calls.indexOf(`cancel:${MEAL_NUDGE_ID}`)).toBeLessThan(fake.calls.indexOf(`schedule:${MEAL_NUDGE_ID}`));
  });
  it('스케줄러 직접: 같은 id로 두 번 걸어도 하나, 취소하면 0', async () => {
    await scheduleMealNudge(Date.now() + 5 * HOUR);
    await scheduleMealNudge(Date.now() + 6 * HOUR);
    expect(fake.store.size).toBe(1);
    await cancelMealNudge();
    expect(fake.store.size).toBe(0);
  });
});

describe('⑦ 한 마디를 쓴 직후 1.5초 안에 앱을 닫는 경계값', () => {
  it('word 확정 전(write 전)에 닫으면 안 쓴 깸(다음 깸), 확정되면 다음다음 깸', async () => {
    optIn();
    t += 1000;
    dispatch({ type: 'grind', durationMs: 4000 });
    await closeApp(); // 인식·대조 중 = 아직 word 없음
    expect(dateOf(meal()[0]!)).toBe(NUDGE_NEXT);
    goForeground();
    await cancelMealNudgeOnOpen();
    t += 1000;
    dispatch({ type: 'write', word: wordOf('행복해'), chars: 3, raw: handStroke() });
    await closeApp();
    expect(dateOf(meal()[0]!)).toBe(NUDGE_NEXT_NEXT);
  });
  it('같은 경계(같은 ms)에서 위기 말과 고요 말이 같은 결과', async () => {
    const results: number[] = [];
    for (const text of ['행복해', '죽고싶', '...']) {
      kv.m.clear();
      fake.store.clear();
      boot();
      install({ x: 0, y: 0 });
      optIn();
      t = KST_NOON + 5000;
      dispatch({ type: 'grind', durationMs: 4000 });
      await closeApp(); // 확정 전 닫기
      const pre = dateOf(meal()[0]!);
      goForeground();
      await cancelMealNudgeOnOpen();
      dispatch({ type: 'write', word: wordOf(text), chars: [...text].length, raw: handStroke() });
      await closeApp(); // 확정과 같은 ms에 닫기
      results.push(pre, dateOf(meal()[0]!));
    }
    expect(results).toEqual([NUDGE_NEXT, NUDGE_NEXT_NEXT, NUDGE_NEXT, NUDGE_NEXT_NEXT, NUDGE_NEXT, NUDGE_NEXT_NEXT]);
  });
});

describe('⑧ 문구 선택·알림 내용 정적 고정', () => {
  const notify = readFileSync(path.join(__dirname, '../src/game/notify.ts'), 'utf8');
  it('identifier 고정 문자열, data 비움, 문구 키는 말과 무관', () => {
    expect(MEAL_NUDGE_ID).toBe('meal-nudge');
    expect(notify).toMatch(/identifier: MEAL_NUDGE_ID/);
    expect(notify).toMatch(/data: \{\}/);
    expect(mealNudgeBodyKey(0)).toMatch(/^notif\.meal/);
  });
  it('밥 알림 예약은 한 곳, 반복 트리거 없음', () => {
    const body = notify.slice(notify.indexOf('export function scheduleMealNudge'));
    expect(body.match(/scheduleNotificationAsync\(/g)).toHaveLength(1);
    expect(body).not.toMatch(/REPEAT|repeats:\s*true|DAILY|WEEKLY|cancelAllScheduledNotificationsAsync/);
  });
});

describe('문구(3인칭 관찰, 금지 낱말 0) · ko·en', () => {
  const BAN_KO = ['오랜만', '며칠 만', '사흘', '기다렸', '서운', '보고 싶', '보고싶', '기다려', '그리워', '같이', '밥', '식사', '배고', '먹어', '먹은', '먹을', '먹고', '먹자', '먹이', '!', '?'];
  const BAN_EN = ['been a while', 'days away', 'waited', 'missed you', 'eat', 'meal', 'food', 'hungry', 'supper', 'snack', 'feed', '!', '?'];
  const keys = Object.keys(messages('ko')).filter((k) => k.startsWith('notif.meal') || k === 'note.mealNudge' || k === 'notif.mealOffer');
  it('새 키가 있고 ko·en 짝이 있다', () => {
    expect(keys).toEqual(expect.arrayContaining(['notif.meal.body', 'notif.meal.channel', 'notif.mealOffer', 'note.mealNudge']));
    for (const k of keys) expect((messages('en') as Record<string, string>)[k], k).toBeTruthy();
  });
  it('금지 낱말이 없다', () => {
    for (const k of keys) {
      const ko = (messages('ko') as Record<string, string>)[k]!;
      const en = (messages('en') as Record<string, string>)[k]!.toLowerCase();
      for (const w of BAN_KO) expect(ko, `${k} ko ${w}`).not.toContain(w);
      for (const w of BAN_EN) expect(en.replace(/\bmeal\b/, 'meal'), `${k} en ${w}`).not.toMatch(new RegExp(`\\b${w.replace(/[?!]/g, '\\$&')}`));
    }
  });
  it('QA-3 승인 후보 3번(기본)을 그대로 쓴다', () => {
    expect(messages('ko')['notif.meal.body' as never]).toBe('벼루에서 먹 향이 은은하게 번져요');
    expect(messages('en')['notif.meal.body' as never]).toBe('A faint scent of ink drifts from the inkstone');
  });
});

describe('켜기: 사전 문구 화면·공방 노트·원격 mealNudgeOffer', () => {
  const src = (f: string) => readFileSync(path.join(__dirname, '../src', f), 'utf8');
  it('mealNudgeOffer는 원격 키이고 기본값은 conceptV3와 같은 규칙(원격은 끌 수만 있다)', async () => {
    const { REMOTE_FLAG_KEYS } = await import('@mong/contract');
    expect(REMOTE_FLAG_KEYS).toContain('mealNudgeOffer');
    expect(src('features.ts')).toMatch(/\n {2}mealNudgeOffer: conceptV3Default\(/);
    // 개발·시험판에서 conceptV3가 켜질 때 제안도 켜지고, 원격이 false를 주면 숨는다
    setRemoteLayer((k) => (k === 'mealNudgeOffer' ? false : undefined));
    setFeature('mealNudgeOffer', null);
    expect(isOn('mealNudgeOffer')).toBe(false);
    setRemoteLayer(null);
  });
  it('사전 문구 화면에 기본 꺼짐 선택 한 줄, 승낙할 때만 켠다', () => {
    const app = src('game/GameApp.tsx');
    expect(app).toMatch(/useState\(false\)[^\n]*\n?[^\n]*mealOpt|\[mealOpt, setMealOpt\] = useState\(false\)/);
    expect(app).toMatch(/testID="notif-meal-opt"/);
    expect(app).toMatch(/type: 'mealNudge', on: true/);
    expect(app).toMatch(/useFeature\('mealNudgeOffer'\)/);
  });
  it('공방 노트에 켜고 끄는 줄(제안이 숨겨져도 이미 켠 사람은 끌 수 있다)', () => {
    const note = src('screens/NoteSheet.tsx');
    expect(note).toMatch(/t\('note\.mealNudge'\)/);
    expect(note).toMatch(/onMealNudge/);
  });
  it('노트에서 켤 때 권한 경로는 onNotif와 같은 규칙, 끌 때는 예약을 바로 지운다(정적)', () => {
    const app = src('game/GameApp.tsx');
    const fn = app.slice(app.indexOf('const onMealNudge = '), app.indexOf('const onNotif = '));
    expect(fn.length).toBeGreaterThan(200);
    expect(fn).toMatch(/dispatch\(\{ type: 'mealNudge', on \}\)/);
    expect(fn).toMatch(/if \(!on\) \{\s*void cancelMealNudge\(\);\s*return;/);
    expect(fn).toMatch(/permission\(\)\.then/);
    expect(fn).toMatch(/p === 'undetermined'[^]*requestPermission\(\)/);
    expect(fn).toMatch(/p === 'granted'\) recordNotifOk\(\)/);
    expect(fn).toMatch(/p === 'denied'[^]*flash\(t\('line\.notifDenied'\)\)[^]*openSettings\(\)/);
    expect(app).toMatch(/onMealNudge=\{onMealNudge\}/);
  });
  it('mealNudge 이벤트가 v3 세이브 nudgeOptIn만 바꾼다', () => {
    optIn();
    expect(getV3()!.v3.meal.nudgeOptIn).toBe(true);
    optIn(false);
    expect(getV3()!.v3.meal.nudgeOptIn).toBe(false);
    expect(getSnapshot().state!.phase).toBe('awake');
    void sim;
  });
});
