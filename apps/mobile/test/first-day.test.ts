// 첫날 경험 묶음(R7 예시 칩 · R11 '내일 꿈' 예고 · R8 알림 문구 금지 목록).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { v3 } from '@mong/core';
import { describe, expect, it } from 'vitest';
import { WORD_CHIP_KEYS, WORD_CHIP_NIGHTS, TOMORROW_NOTE_NIGHTS, tomorrowNoteShown, wordChipsShown } from '../src/game/v3Flow';
import { messages } from '../src/i18n';

const M = (l: 'ko' | 'en') => messages(l) as Record<string, string>;
const src = (p: string) => readFileSync(path.join(__dirname, '..', 'src', p), 'utf8');

describe('R7 첫 한 마디 예시 칩', () => {
  it('첫 3밤(꿈 카드 0·1·2장)만 보이고 4번째 밤부터 없다', () => {
    expect(WORD_CHIP_NIGHTS).toBe(3);
    expect([0, 1, 2].map(wordChipsShown)).toEqual([true, true, true]);
    expect([3, 4, 30].map(wordChipsShown)).toEqual([false, false, false]);
  });
  it('칩 3개: 두 언어 모두 문구가 있고 사전에서 따뜻·자연 말결(위기·그물·부름·모름 아님)로 읽힌다', () => {
    expect(WORD_CHIP_KEYS).toHaveLength(3);
    for (const lang of ['ko', 'en'] as const) {
      for (const k of WORD_CHIP_KEYS) {
        const text = M(lang)[k];
        expect(text, `${lang}:${k}`).toBeTruthy();
        const a = v3.interpretWord(text, lang);
        expect(a.kind, `${lang}:${text}`).toBe('sense');
        if (a.kind !== 'sense') continue;
        expect(a.net, text).toBe(false);
        expect(['warm', 'nature', 'bright', 'home'], text).toContain(v3.familyOf(a.sense));
        expect(v3.wordChars(text), text).toBeLessThanOrEqual(v3.WORD_MAX_CHARS);
      }
    }
  });
  it('시트가 칩을 입력칸에 채우고(바로 건네지 않음), 스크린리더 라벨이 있다', () => {
    const s = src('screens/V3Sheets.tsx');
    expect(s).toMatch(/chips\?:/);
    expect(s).toMatch(/onPress=\{\(\) => setRaw\(/);
    expect(s).toMatch(/v3\.word\.chip\.a11y/);
    expect(M('ko')['v3.word.chip.a11y']).toBeTruthy();
    expect(M('en')['v3.word.chip.a11y']).toBeTruthy();
    const g = src('game/GameApp.tsx');
    expect(g).toMatch(/chips=\{wordChipsShown\(/);
  });
});

describe('R11 건넨 직후 내일 꿈 예고', () => {
  const base = { cards: 0, mourn: false, net: false };
  it('첫 7밤만, 애도 날·곁 대답(그물)은 없다', () => {
    expect(TOMORROW_NOTE_NIGHTS).toBe(7);
    expect(tomorrowNoteShown(base)).toBe(true);
    expect(tomorrowNoteShown({ ...base, cards: 6 })).toBe(true);
    expect(tomorrowNoteShown({ ...base, cards: 7 })).toBe(false);
    expect(tomorrowNoteShown({ ...base, mourn: true })).toBe(false);
    expect(tomorrowNoteShown({ ...base, net: true })).toBe(false);
  });
  it('문구는 두 언어 모두 있고 쓴 말 글자 자리가 없다', () => {
    for (const lang of ['ko', 'en'] as const) {
      const m = M(lang)['v3.tomorrow.note'];
      expect(m).toBeTruthy();
      expect(m).not.toMatch(/[{}○]/);
    }
    expect(M('ko')['v3.tomorrow.note']).toBe('내일 아침, 오늘 건넨 한 마디로 꿈을 꿔요');
  });
  it('GameApp은 대답 몸짓이 끝난 뒤(cueLength) 기존 자막 띠로 보이고 글자를 넘기지 않는다', () => {
    const g = src('game/GameApp.tsx');
    expect(g).toMatch(/tomorrowNoteShown\(/);
    expect(g).toMatch(/cueLength\(/);
    expect(g).toMatch(/v3\.tomorrow\.note/);
  });
});

describe('R8 알림 문구 금지 목록', () => {
  const FORBIDDEN_KO = ['그리워', '그립', '보고 싶', '보고싶', '기다리', '기다려', '외로', '슬퍼', '슬프', '잊었', '잊지', '연속', '놓쳤', '놓치', '왜 안', '벌써', '심심'];
  const FORBIDDEN_EN = ['miss you', 'missing you', 'waiting', 'waits for', 'lonely', 'streak', 'forgot', 'forget', 'missed', "don't miss", 'come back', 'sad'];
  const keys = Object.keys(M('ko')).filter((k) => k.startsWith('notif.'));
  it('알림 키가 있고 ko·en 짝이 맞다', () => {
    expect(keys.length).toBeGreaterThanOrEqual(6);
    for (const k of keys) expect(M('en')[k], k).toBeTruthy();
  });
  it('모든 알림·알림 사전 문구에 금지 표현이 없다', () => {
    for (const k of keys) {
      const ko = M('ko')[k]!;
      const en = M('en')[k]!.toLowerCase();
      for (const w of FORBIDDEN_KO) expect(ko, `${k} ko`).not.toContain(w);
      for (const w of FORBIDDEN_EN) expect(en, `${k} en`).not.toContain(w);
    }
  });
  it('알림 본문은 결과만 알린다(수·이름 호출 없음)', () => {
    expect(M('ko')['notif.body']).toBe('간밤의 꿈이 현상됐어요');
    expect(M('en')['notif.body']).toBe('Last night’s dream has surfaced');
  });
  it('예약은 한 곳·고정 id·예약 전 취소 — 하루 1통 이하', () => {
    // 아침 꿈 알림 한 곳(밥 알림 `scheduleMealNudge`는 v29-meal-nudge 시험이 같은 규칙으로 따로 본다)
    const all = src('game/notify.ts');
    expect(all.match(/scheduleNotificationAsync\(/g)).toHaveLength(2);
    const n = all.slice(0, all.indexOf('/**\n * 밥 알림(V29'));
    expect(n.match(/scheduleNotificationAsync\(/g)).toHaveLength(1);
    expect(n).toMatch(/const ID = 'mong-morning'/);
    expect(n).toMatch(/identifier: ID/);
    expect(n.indexOf('cancelScheduledNotificationAsync(ID)')).toBeLessThan(n.indexOf('scheduleNotificationAsync('));
    expect(n).toMatch(/type: Notifications\.SchedulableTriggerInputTypes\.DATE/); // 반복 트리거 아님
    expect(n).not.toMatch(/REPEAT|repeats:\s*true|DAILY|WEEKLY/);
  });
});

describe('R7 칩은 오늘 먹 칸에 들어가는 것만(PM 리뷰 12-12)', () => {
  it('먹 1칸이면 한 글자 칩만, 3칸이면 셋 다', async () => {
    const { chipsThatFit } = await import('../src/game/v3Flow');
    expect(chipsThatFit(['포근', '비', '괜찮아'], 1)).toEqual(['비']);
    expect(chipsThatFit(['포근', '비', '괜찮아'], 2)).toEqual(['포근', '비']);
    expect(chipsThatFit(['포근', '비', '괜찮아'], 3)).toEqual(['포근', '비', '괜찮아']);
  });
  it('GameApp은 칩을 먹 칸으로 거른다', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync(new URL('../src/game/GameApp.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/chipsThatFit\(WORD_CHIP_KEYS\.map\(\(k\) => t\(k\)\), v3\.inkCells\(full\)\)/);
  });
});
