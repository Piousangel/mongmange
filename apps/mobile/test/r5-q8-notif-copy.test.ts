// R5 출시 관문 Q8 알림 — 정보형만, 관계 문구 0. 실제 예약 함수(scheduleMorning·scheduleMealNudge)에 가짜 expo-notifications를 꽂아
// OS에 넘어가는 문구(제목·본문·data)를 그대로 받아, v3-jeong·a12가 쓰는 관계 문구 금지 규칙(정 자막 BAN)과 밥 알림 금지 규칙(V29)을 함께 건다.
// 알림 종류는 둘뿐(아침 꿈·벼루 소식), 반복 트리거·방치(마름) 알림 0, 말·이름이 문구로 들어가지 않는다.
// 기존: v29-meal-nudge(밥 알림 문구 금지 낱말·예약 한 곳), v3-jeong(정 자막 문구). 여기서 더하는 것: 아침 꿈 알림 + 두 알림을 한 규칙으로, ko·en 모두, 실제 OS 전달 값.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Linking: { openSettings: async () => {} }, Platform: { OS: 'android' }, AppState: { currentState: 'active' } }));

import { __setNotificationsForTest, scheduleMealNudge, scheduleMorning } from '../src/game/notify';
import { messages, setLanguagePref } from '../src/i18n';

const ROOT = path.resolve(__dirname, '../../..');
// v3-jeong.test.ts의 정 자막 금지(관계·감정 호소) — 그대로 가져온 규칙
const BAN_KO = /기다렸|보고\s*싶|그리웠|그리워|외로|서운|미안|섭섭|왜\s*이제|오랜만|드디어|잊|혼자\s*두|떠나|버려|슬퍼|아파|내가|나는|저는|제가|!|\?|\d/;
const BAN_EN = /waited|miss(ed)?\b|lonely|alone|sad|sorry|forgot|where were you|finally|at last|long time|left (me|it)|\bI\b|\bme\b|\bmy\b|!|\?|\d/i;
// 재촉·죄책감·호출(관계 문구의 다른 얼굴). 정보형 = 일어난 일을 알리는 말투(…했어요/…번져요), 사용자에게 시키거나 호소하지 않는다
const PUSH_KO = /오세요|와\s*주|돌아와|돌봐|챙겨|빨리|어서|지금\s*(바로|해)|놓치|잊지|안\s*오|안\s*와|걱정|굶|시들|말라|죽|너를|당신|네가|우리|같이|함께|곁에|\s보고\s|꼭|해\s*주세요|하세요|해요\?/;
const PUSH_EN = /come back|hurry|don'?t (forget|miss)|you (haven|have not|didn)|wait(ing)? for you|starv|wither|dying|worr|we\b|together|with you|\byou\b.*\bneed|must\b|please\b/i;

function fakeNotifications() {
  const scheduled: { identifier: string; content: Record<string, unknown>; trigger: Record<string, unknown> }[] = [];
  const mod = {
    AndroidImportance: { DEFAULT: 3, LOW: 2 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    setNotificationHandler: () => {},
    setNotificationChannelAsync: async () => {},
    getPermissionsAsync: async () => ({ granted: true, canAskAgain: false }),
    requestPermissionsAsync: async () => ({ granted: true, canAskAgain: false }),
    scheduleNotificationAsync: async (r: (typeof scheduled)[number]) => {
      scheduled.push(r);
      return r.identifier;
    },
    cancelScheduledNotificationAsync: async () => {},
    cancelAllScheduledNotificationsAsync: async () => {},
    dismissNotificationAsync: async () => {},
    getAllScheduledNotificationsAsync: async () => scheduled,
  };
  return { mod, scheduled };
}

let fake = fakeNotifications();
beforeEach(() => {
  fake = fakeNotifications();
  __setNotificationsForTest(fake.mod as never);
});
afterEach(async () => {
  setLanguagePref('ko'); // 가짜 모듈이 있을 때 언어를 되돌린다(채널 이름 갱신 구독이 가짜 모듈로 간다)
  await new Promise<void>((r) => queueMicrotask(r));
  __setNotificationsForTest(null);
});

const PUSHED = new Set(['notif.title', 'notif.body', 'notif.meal.body']); // 실제로 OS 알림으로 나가는 문구(나머지는 앱 안 버튼·안내)
const at = Date.now() + 3 * 3_600_000;

describe('Q8 실제로 OS에 넘어가는 알림 문구(ko·en)', () => {
  for (const loc of ['ko', 'en'] as const) {
    it(`${loc}: 아침 꿈 알림·밥 알림 모두 정보형 — 관계·재촉 문구 0, 값은 고정 문구뿐`, async () => {
      setLanguagePref(loc);
      expect(await scheduleMorning(at)).toBe('scheduled');
      expect(await scheduleMealNudge(at + 3_600_000)).toBe('scheduled');
      expect(fake.scheduled.map((x) => x.identifier).sort()).toEqual(['meal-nudge', 'mong-morning']); // 알림 종류는 둘뿐
      const m = messages(loc) as Record<string, string>;
      const morning = fake.scheduled.find((x) => x.identifier === 'mong-morning')!;
      const meal = fake.scheduled.find((x) => x.identifier === 'meal-nudge')!;
      expect(morning.content).toEqual({ title: m['notif.title'], body: m['notif.body'] });
      expect(meal.content).toEqual({ body: m['notif.meal.body'], data: {} });
      for (const x of fake.scheduled) {
        const texts = [x.content.title, x.content.body].filter((v): v is string => typeof v === 'string');
        expect(texts.length).toBeGreaterThan(0);
        for (const tx of texts) {
          expect(tx, `${loc} ${x.identifier}`).not.toMatch(loc === 'ko' ? BAN_KO : BAN_EN);
          expect(tx, `${loc} ${x.identifier} 재촉·호소`).not.toMatch(loc === 'ko' ? PUSH_KO : PUSH_EN);
          expect(tx).not.toMatch(/\{[a-z]+\}/); // 자리표시(이름·말·날 수)가 들어가지 않는다
          expect(tx.length).toBeLessThanOrEqual(60); // 한 줄
        }
        // 반복·즉시·말 정보 0: 날짜 한 번 트리거, data 비움
        expect(x.trigger).toMatchObject({ type: 'date' });
        expect(x.trigger).not.toHaveProperty('repeats');
        expect(Object.keys((x.content.data as object) ?? {})).toEqual([]);
      }
      // 아침 알림은 '일어난 일'(현상됐다/surfaced)만 전한다
      expect(morning.content.body).toMatch(loc === 'ko' ? /현상됐어요$/ : /surfaced$/);
    });
  }

  it('알림 문구 키 전체(제목·본문·채널·사전 문구·노트 줄·밥 제안): ko·en 모두 관계 금지 규칙에 걸리지 않는다(질문형 사전 문구의 ? 만 예외)', () => {
    const keys = Object.keys(messages('ko')).filter((k) => /^(notif\.|note\.notif|note\.mealNudge)/.test(k));
    expect(keys.length).toBeGreaterThanOrEqual(10);
    for (const loc of ['ko', 'en'] as const) {
      const m = messages(loc) as Record<string, string>;
      for (const k of keys) {
        expect(m[k], `${loc} ${k} 있음`).toBeTruthy();
        // 실제로 OS 알림으로 나가는 문구는 정 자막 금지 전체. 앱 안 버튼·안내(사용자 말투의 '알려 줘')는 호소·감정 낱말만(1인칭 대명사는 사용자 쪽이라 제외)
        const ban = PUSHED.has(k) ? (loc === 'ko' ? BAN_KO : BAN_EN) : loc === 'ko' ? /기다렸|보고\s*싶|그리웠|그리워|외로|서운|미안|섭섭|오랜만|드디어|혼자\s*두|떠나|버려|슬퍼|아파|!|\d/ : /waited|miss(ed)?\b|lonely|alone|sad|sorry|forgot|finally|long time|!|\d/i;
        const txt = k === 'notif.ask' ? m[k]!.replace(/\?/g, '') : m[k]!; // 사용자에게 허락을 묻는 앱 안 문구
        expect(txt, `${loc} ${k}`).not.toMatch(ban);
        if (PUSHED.has(k)) expect(txt, `${loc} ${k} 재촉`).not.toMatch(loc === 'ko' ? PUSH_KO : PUSH_EN);
      }
    }
  });
});

describe('Q8 정적 — 알림 예약은 둘뿐, 방치·연속 알림 없음', () => {
  const walk = (p: string): string[] => readdirSync(p, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(p, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(p, e.name)] : []));
  it('scheduleNotificationAsync는 notify.ts 한 파일에 두 번(아침 꿈·밥), 반복 트리거·전체 예약 지우기 없음', () => {
    const files = walk(path.join(ROOT, 'apps/mobile/src'));
    const hits = files.map((f) => ({ f: path.relative(ROOT, f), n: (readFileSync(f, 'utf8').match(/scheduleNotificationAsync\(/g) ?? []).length })).filter((x) => x.n > 0);
    expect(hits).toEqual([{ f: 'apps/mobile/src/game/notify.ts', n: 2 }]);
    const src = readFileSync(path.join(ROOT, 'apps/mobile/src/game/notify.ts'), 'utf8').replace(/^\s*(\/\/|\*).*$/gm, '');
    expect(src).not.toMatch(/repeats\s*:\s*true|SchedulableTriggerInputTypes\.(DAILY|WEEKLY|CALENDAR|TIME_INTERVAL)|cancelAllScheduledNotificationsAsync/);
  });
  it('서버 푸시는 없다: 앱에 expo 푸시 토큰·FCM·APNs 등록 코드 0', () => {
    const files = walk(path.join(ROOT, 'apps/mobile/src'));
    const hit = files.filter((f) => /getExpoPushTokenAsync|getDevicePushTokenAsync|registerForPushNotifications|@react-native-firebase\/messaging/.test(readFileSync(f, 'utf8'))).map((f) => path.relative(ROOT, f));
    expect(hit).toEqual([]);
  });
});
