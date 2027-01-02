import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  TIKI_TAKA_DIALOGUE_POOL,
  TIKI_TAKA_MAX_LINE_CHARS,
  getSituationalTikiTaka,
  resolveTimeOfDayFromHour,
  selectSituationalTikiTaka,
  type TikiTakaTimeOfDay,
  type V5TikiTakaFriendId,
} from '../src/v5/dialogueTikiTaka';
import { containsObscureHanja } from '../src/v5/lexicon';
import type { HanokZoneId, StoryTags, V5CompanionId, V5SnackId, WeatherKind } from '../src/v5/types';

const TIMES: readonly TikiTakaTimeOfDay[] = ['morning', 'day', 'sunset', 'night'];
const WEATHERS: readonly WeatherKind[] = ['clear', 'rain', 'snow', 'fog', 'wind'];
const ZONES: readonly HanokZoneId[] = ['maru', 'yard', 'gate', 'kitchen', 'sarang', 'jars', 'pond'];
const FRIENDS: readonly V5TikiTakaFriendId[] = [
  'mongmang',
  'poksom',
  'dotolryeong',
  'jolgu',
  'ppogwin',
];
const COMPANIONS: readonly V5CompanionId[] = ['poksom', 'jolgu', 'ppogwin', 'dotolryeong'];
const SNACKS: readonly V5SnackId[] = [
  'honey_sirutteok',
  'yuja_tea',
  'roasted_sweet_potato',
  'gotgam',
];

const LEGACY_ALIAS_RE =
  /서실|낙관|다과|보자기\s*여정|온로|오우|첨우|부드미|먹동이|솔방울|도토리군|구름이/;

const BANNED_AI_CLICHE_RE =
  /오늘도\s*수고|수고했어요|수고했어|수고\s*많았|당신은\s*소중|소중한\s*당신|소중한\s*존재|괜찮아질\s*거|다\s*괜찮아|괜찮아요|힘내세요|힘내요|응원해요|응원할게요|잘했어요|잘하고\s*있어요|충분히\s*잘|힐링|치유|마음을\s*토닥|포기하지\s*마/;

const BAD_PARTICLE_RE =
  /폭솜가|뽀귄가|도톨령가|졸구이|몽망이이|폭솜와|뽀귄와|도톨령와|졸구과|몽망이과|유자차을|군고구마을|꿀시루떡를|곶감를|폭솜는|뽀귄는|도톨령는|졸구은|몽망이은|폭솜를|뽀귄를|도톨령를|졸구을|몽망이을/;

function charLen(text: string): number {
  return [...text].length;
}

describe('v5.0 Deep-Craft Axis 2 — Situational Tiki-Taka Dialogue Engine (140+ lines)', () => {
  it('provides >= 140 unique lines with 100% coverage across 4 times x 5 weathers x 7 zones x 5 friends', () => {
    expect(TIKI_TAKA_DIALOGUE_POOL.length).toBeGreaterThanOrEqual(140);

    const ids = new Set<string>();
    const staticTexts = new Set<string>();

    const coveredTimes = new Map<V5TikiTakaFriendId, Set<TikiTakaTimeOfDay>>();
    const coveredWeathers = new Map<V5TikiTakaFriendId, Set<WeatherKind>>();
    const coveredZones = new Map<V5TikiTakaFriendId, Set<HanokZoneId>>();

    for (const f of FRIENDS) {
      coveredTimes.set(f, new Set());
      coveredWeathers.set(f, new Set());
      coveredZones.set(f, new Set());
    }

    const sampleTags: StoryTags = {
      closestFriend: 'poksom',
      favoriteSnack: 'honey_sirutteok',
      favoriteWeather: 'rain',
      focusHours: 2,
      recentMood: 'warm',
      storyChoices: {},
      completedTrips: [],
    };

    for (const entry of TIKI_TAKA_DIALOGUE_POOL) {
      expect(ids.has(entry.id), `Duplicate dialogue ID: ${entry.id}`).toBe(false);
      ids.add(entry.id);

      if (entry.timeOfDay) coveredTimes.get(entry.friendId)?.add(entry.timeOfDay);
      if (entry.weather) coveredWeathers.get(entry.friendId)?.add(entry.weather);
      if (entry.zoneId) coveredZones.get(entry.friendId)?.add(entry.zoneId);

      const rendered = entry.buildTextKo ? entry.buildTextKo(sampleTags) : (entry.textKo ?? '');
      expect(rendered.length, `Empty line for ${entry.id}`).toBeGreaterThan(0);
      expect(staticTexts.has(rendered), `Duplicate dialogue text (${entry.id}): ${rendered}`).toBe(
        false,
      );
      staticTexts.add(rendered);
    }

    for (const f of FRIENDS) {
      expect(coveredTimes.get(f)?.size, `${f} must cover all 4 times of day`).toBe(4);
      expect(coveredWeathers.get(f)?.size, `${f} must cover all 5 weathers`).toBe(5);
      expect(coveredZones.get(f)?.size, `${f} must cover all 7 zones`).toBe(7);
    }
  });

  it('enforces <= 42 chars, 0 Hanja, 0 legacy aliases, 0 AI cliches, 0 exclamation marks, and 0 Korean particle typos across every expansion', () => {
    for (const entry of TIKI_TAKA_DIALOGUE_POOL) {
      if (entry.textKo) {
        expect(
          charLen(entry.textKo),
          `${entry.id} exceeds ${TIKI_TAKA_MAX_LINE_CHARS} chars (${charLen(entry.textKo)}): ${entry.textKo}`,
        ).toBeLessThanOrEqual(TIKI_TAKA_MAX_LINE_CHARS);
        expect(containsObscureHanja(entry.textKo), `${entry.id} Hanja`).toBe(false);
        expect(LEGACY_ALIAS_RE.test(entry.textKo), `${entry.id} legacy alias`).toBe(false);
        expect(BANNED_AI_CLICHE_RE.test(entry.textKo), `${entry.id} AI cliche`).toBe(false);
        expect(BAD_PARTICLE_RE.test(entry.textKo), `${entry.id} bad particle`).toBe(false);
        expect(entry.textKo, `${entry.id} exclamation`).not.toMatch(/[!！]/);
      }

      if (entry.buildTextKo) {
        for (const friend of COMPANIONS) {
          for (const snack of SNACKS) {
            for (const weather of WEATHERS) {
              const line = entry.buildTextKo({
                closestFriend: friend,
                favoriteSnack: snack,
                favoriteWeather: weather,
              });
              expect(
                charLen(line),
                `${entry.id} (${friend}/${snack}/${weather}) exceeds ${TIKI_TAKA_MAX_LINE_CHARS} chars (${charLen(line)}): ${line}`,
              ).toBeLessThanOrEqual(TIKI_TAKA_MAX_LINE_CHARS);
              expect(containsObscureHanja(line), `${entry.id} Hanja`).toBe(false);
              expect(LEGACY_ALIAS_RE.test(line), `${entry.id} legacy alias`).toBe(false);
              expect(BANNED_AI_CLICHE_RE.test(line), `${entry.id} AI cliche`).toBe(false);
              expect(BAD_PARTICLE_RE.test(line), `${entry.id} bad particle: ${line}`).toBe(false);
              expect(line, `${entry.id} exclamation`).not.toMatch(/[!！]/);
            }
          }
        }
      }
    }
  });

  it('resolves all 700 (4x5x7x5) context combinations cleanly and avoids repeating recentIds', () => {
    const memoryTags: Partial<StoryTags> = {
      closestFriend: 'poksom',
      favoriteSnack: 'yuja_tea',
      favoriteWeather: 'rain',
    };

    for (const timeOfDay of TIMES) {
      for (const weather of WEATHERS) {
        for (const zoneId of ZONES) {
          for (const friendId of FRIENDS) {
            const first = selectSituationalTikiTaka({
              timeOfDay,
              weather,
              zoneId,
              friendId,
              memoryTags,
              seed: 1,
            });
            expect(first.friendId).toBe(friendId);
            expect(first.score).toBeGreaterThan(0);
            expect(first.textKo.length).toBeGreaterThan(0);
            expect(charLen(first.textKo)).toBeLessThanOrEqual(TIKI_TAKA_MAX_LINE_CHARS);

            // Second call with recentIds=[first.id] must NOT repeat the immediately previous line
            const second = selectSituationalTikiTaka({
              timeOfDay,
              weather,
              zoneId,
              friendId,
              memoryTags,
              recentIds: [first.id],
              seed: 1,
            });
            expect(second.friendId).toBe(friendId);
            expect(second.id).not.toBe(first.id);

            // Alias getSituationalTikiTaka matches selectSituationalTikiTaka identically
            const alias = getSituationalTikiTaka({
              timeOfDay,
              weather,
              zoneId,
              friendId,
              memoryTags,
              seed: 1,
            });
            expect(alias).toEqual(first);
          }
        }
      }
    }
  });

  it('maps 0..23 hours deterministically via resolveTimeOfDayFromHour and keeps src/v5/dialogueTikiTaka.ts Hangul-free (D-17 i18n-static)', () => {
    expect(resolveTimeOfDayFromHour(6)).toBe('morning');
    expect(resolveTimeOfDayFromHour(10)).toBe('morning');
    expect(resolveTimeOfDayFromHour(11)).toBe('day');
    expect(resolveTimeOfDayFromHour(16)).toBe('day');
    expect(resolveTimeOfDayFromHour(17)).toBe('sunset');
    expect(resolveTimeOfDayFromHour(20)).toBe('sunset');
    expect(resolveTimeOfDayFromHour(21)).toBe('night');
    expect(resolveTimeOfDayFromHour(2)).toBe('night');

    const src = readFileSync(
      path.resolve(__dirname, '../src/v5/dialogueTikiTaka.ts'),
      'utf8',
    );
    // Strip comments then verify 0 Hangul in executable code
    const stripped = src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(/[가-힣]/.test(stripped)).toBe(false);
  });
});
