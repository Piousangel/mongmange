import { describe, expect, it } from 'vitest';
import { getEntitlementState } from '../src/v5/entitlements';
import { containsObscureHanja } from '../src/v5/lexicon';
import { migrateV42ToV5 } from '../src/v5/migration';
import {
  DAY_26_DOTOLRYEONG_FALLBACK,
  STORY_BEATS_30D,
  V5_MEMORY_SEAL_SLOTS_18,
  getMemorySealSlotByDay,
  getStoryWeatherBreathKo,
} from '../src/v5/storyContent30d';
import { advanceStory } from '../src/v5/storyEngine';
import type { StoryTags, V5CompanionId, V5SaveState, V5SnackId, WeatherKind } from '../src/v5/types';

const LEGACY_ALIAS_RE =
  /서실|낙관|다과|보자기\s*여정|온로|오우|첨우|부드미|먹동이|솔방울|도토리군|구름이/;

const BANNED_AI_CLICHE_RE =
  /오늘도\s*수고|수고했어요|수고했어|수고\s*많았|당신은\s*소중|소중한\s*당신|소중한\s*존재|괜찮아질\s*거|다\s*괜찮아|괜찮아요|힘내세요|힘내요|응원해요|응원할게요|잘했어요|잘하고\s*있어요|충분히\s*잘|힐링|치유|마음을\s*토닥|포기하지\s*마/;

const BAD_PARTICLE_RE =
  /폭솜가|뽀귄가|도톨령가|졸구이|몽망이이|폭솜와|뽀귄와|도톨령와|졸구과|몽망이과|유자차을|군고구마을|꿀시루떡를|곶감를|폭솜는|뽀귄는|도톨령는|졸구은|몽망이은|폭솜를|뽀귄를|도톨령를|졸구을|몽망이을|마시기으로|산책길으로|습관로/;

const FRIENDS: readonly V5CompanionId[] = ['poksom', 'jolgu', 'ppogwin', 'dotolryeong'];
const SNACKS: readonly V5SnackId[] = [
  'honey_sirutteok',
  'yuja_tea',
  'roasted_sweet_potato',
  'gotgam',
];
const WEATHERS: readonly WeatherKind[] = ['clear', 'rain', 'snow', 'fog', 'wind'];

function splitKoreanSentences(text: string): string[] {
  return text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

describe('v5.0 Deep-Craft Axis 2 — 30-Day Full Story (Day 1~30 · Act I~IV)', () => {
  it('contains 30 unique hand-crafted beats across Acts I~IV with zero duplicate titles or sentences', () => {
    expect(STORY_BEATS_30D).toHaveLength(30);

    const tags: StoryTags = {
      closestFriend: 'poksom',
      favoriteSnack: 'honey_sirutteok',
      favoriteWeather: 'rain',
      focusHours: 4,
      recentMood: 'warm',
      storyChoices: {},
      completedTrips: ['gyeongju'],
    };

    const titles = new Set<string>();
    const bodies = new Set<string>();
    const sentences = new Set<string>();

    for (let i = 0; i < 30; i += 1) {
      const beat = STORY_BEATS_30D[i]!;
      const expectedDay = i + 1;
      expect(beat.day).toBe(expectedDay);

      const expectedAct =
        expectedDay <= 7 ? 1 : expectedDay <= 14 ? 2 : expectedDay <= 21 ? 3 : 4;
      expect(beat.act).toBe(expectedAct);

      expect(titles.has(beat.titleKo), `Duplicate title on Day ${beat.day}: ${beat.titleKo}`).toBe(
        false,
      );
      titles.add(beat.titleKo);

      const body = beat.buildBodyKo(tags, {
        liveWeather: 'clear',
        warmthPoints: 12,
        warmthHabitLabel: '물 한 잔 마시기',
      });
      expect(bodies.has(body), `Duplicate body on Day ${beat.day}`).toBe(false);
      bodies.add(body);

      const sents = splitKoreanSentences(body);
      expect(sents.length, `Day ${beat.day} must be 1~2 sentences`).toBeGreaterThanOrEqual(1);
      expect(sents.length, `Day ${beat.day} must be <=2 sentences: ${body}`).toBeLessThanOrEqual(2);
      for (const s of sents) {
        expect(sentences.has(s), `Duplicate sentence on Day ${beat.day}: ${s}`).toBe(false);
        sentences.add(s);
      }

      for (const txt of [beat.titleKo, body]) {
        expect(containsObscureHanja(txt), `Hanja found on Day ${beat.day}: ${txt}`).toBe(false);
        expect(LEGACY_ALIAS_RE.test(txt), `Legacy alias found on Day ${beat.day}: ${txt}`).toBe(
          false,
        );
        expect(BANNED_AI_CLICHE_RE.test(txt), `AI cliche found on Day ${beat.day}: ${txt}`).toBe(
          false,
        );
        expect(txt, `Exclamation mark found on Day ${beat.day}: ${txt}`).not.toMatch(/[!！]/);
      }
    }

    // Preserves R2 P2-2 Day 1 clean sentence break
    expect(STORY_BEATS_30D[0]!.buildBodyKo(tags)).toContain('켜졌어요.\n');
  });

  it('enforces 100% Korean batchim particle agreement across every friend, snack, weather, and habit ending', () => {
    const habitSamples = [
      '물 한 잔 마시기', // no batchim -> 로
      '하루 온기 습관', // ㄴ batchim -> 으로
      '저녁 산책길', // ㄹ batchim -> 로
      '스트레칭 5분', // ㄴ batchim -> 으로
    ];

    for (const friend of FRIENDS) {
      for (const snack of SNACKS) {
        for (const weather of WEATHERS) {
          const tags: StoryTags = {
            closestFriend: friend,
            favoriteSnack: snack,
            favoriteWeather: weather,
            focusHours: 3,
            recentMood: 'calm',
            storyChoices: {},
            completedTrips: [],
          };

          for (const habit of habitSamples) {
            const ctx = { liveWeather: weather, warmthPoints: 7, warmthHabitLabel: habit };
            for (const beat of STORY_BEATS_30D) {
              const body = beat.buildBodyKo(tags, ctx);
              expect(
                body,
                `Day ${beat.day} (${friend}/${snack}/${weather}/${habit}) bad particle: ${body}`,
              ).not.toMatch(BAD_PARTICLE_RE);
              expect(splitKoreanSentences(body).length).toBeLessThanOrEqual(2);
            }

            const fb = DAY_26_DOTOLRYEONG_FALLBACK.buildBodyKo(tags, ctx);
            expect(fb, `Day 26 fallback bad particle: ${fb}`).not.toMatch(BAD_PARTICLE_RE);
            expect(containsObscureHanja(fb)).toBe(false);
            expect(BANNED_AI_CLICHE_RE.test(fb)).toBe(false);
          }
        }
      }
    }
  });

  it('maps all 18 memory seals (#1~#18) and Phase 2 outing postcards cleanly across Day 1~30', () => {
    expect(V5_MEMORY_SEAL_SLOTS_18).toHaveLength(18);
    const seenSlots = new Set<number>();
    const seenIds = new Set<string>();
    const seenDays = new Set<number>();

    for (const seal of V5_MEMORY_SEAL_SLOTS_18) {
      expect(seal.slot).toBeGreaterThanOrEqual(1);
      expect(seal.slot).toBeLessThanOrEqual(18);
      expect(seenSlots.has(seal.slot)).toBe(false);
      expect(seenIds.has(seal.id)).toBe(false);
      expect(seenDays.has(seal.day)).toBe(false);
      seenSlots.add(seal.slot);
      seenIds.add(seal.id);
      seenDays.add(seal.day);

      expect(containsObscureHanja(seal.titleKo)).toBe(false);
      expect(LEGACY_ALIAS_RE.test(seal.titleKo)).toBe(false);
      expect(getMemorySealSlotByDay(seal.day)?.id).toBe(seal.id);

      const template = STORY_BEATS_30D.find((b) => b.day === seal.day);
      expect(template?.memorySealId).toBe(seal.id);
    }

    // Full 30-day walkthrough with Hanok Key unlocks all 18 seals
    const keyEnt = getEntitlementState({ hanokKey: true });
    let state: V5SaveState = {
      ...migrateV42ToV5({ dayCount: 1 }),
      storyProgress: {
        currentDay: 1,
        completedBeatIds: [],
        seenBobusangVisit: true,
        lastAdvanceMs: 0,
      },
    };
    const baseMs = Date.UTC(2027, 0, 1, 9, 0, 0);
    for (let day = 1; day <= 30; day += 1) {
      const res = advanceStory(state, baseMs + day * 86_400_000, keyEnt, {
        liveWeather: WEATHERS[day % WEATHERS.length],
      });
      expect(res.beat?.day).toBe(day);
      expect(res.weatherBreathKo.length).toBeGreaterThan(0);
      expect(containsObscureHanja(res.weatherBreathKo)).toBe(false);
      expect(BANNED_AI_CLICHE_RE.test(res.weatherBreathKo)).toBe(false);
      state = res.nextState;
    }

    for (const seal of V5_MEMORY_SEAL_SLOTS_18) {
      expect(state.stamps, `Expected seal #${seal.slot} (${seal.id}) after 30-day run`).toContain(
        seal.id,
      );
    }
  });

  it('personalizes Day 26 도톨령 letter fallback with memory tags and falls back naturally when tags are unset', () => {
    const keyEnt = getEntitlementState({ hanokKey: true });
    const baseState = {
      ...migrateV42ToV5({ dayCount: 26, companion: 'ppogwin' }),
      storyTags: {
        ...migrateV42ToV5(null).storyTags,
        closestFriend: 'ppogwin' as const,
        favoriteSnack: 'gotgam' as const,
        favoriteWeather: 'snow' as const,
      },
      storyProgress: {
        currentDay: 26,
        completedBeatIds: [],
        seenBobusangVisit: false,
        lastAdvanceMs: 0,
      },
    };

    const personalized = advanceStory(baseState, Date.UTC(2027, 0, 26, 12, 0, 0), keyEnt);
    expect(personalized.beat?.isFallbackRoute).toBe(true);
    expect(personalized.beat?.bodyKo).toContain('도톨령');
    expect(personalized.beat?.bodyKo).toContain('편지');
    expect(personalized.beat?.bodyKo).toContain('뽀귄과');
    expect(personalized.beat?.bodyKo).toContain('곶감을');
    expect(personalized.beat?.bodyKo).toContain('눈이 소복이 쌓인 날');

    // Graceful natural fallback when tags are unset / empty
    const unsetFallback = DAY_26_DOTOLRYEONG_FALLBACK.buildBodyKo({} as StoryTags);
    expect(unsetFallback).toContain('도톨령');
    expect(unsetFallback).toContain('편지');
    expect(unsetFallback).not.toContain('undefined');
    expect(unsetFallback).not.toMatch(BAD_PARTICLE_RE);
    expect(splitKoreanSentences(unsetFallback).length).toBeLessThanOrEqual(2);
  });

  it('synthesizes closestFriend, favoriteSnack, favoriteWeather, and user warmth habit in Day 30 moonlight banquet finale', () => {
    const keyEnt = getEntitlementState({ hanokKey: true });
    const base = migrateV42ToV5({ dayCount: 30, companion: 'dotolryeong' });
    const state = {
      ...base,
      storyTags: {
        ...base.storyTags,
        closestFriend: 'dotolryeong' as const,
        favoriteSnack: 'roasted_sweet_potato' as const,
        favoriteWeather: 'wind' as const,
      },
      routines: {
        ...base.routines,
        fixedCompletedIds: ['drink_water'],
        customRoutines: [{ id: 'c1', label: '저녁 산책길', completedToday: true }],
        warmthPoints: 18,
      },
      storyProgress: {
        currentDay: 30,
        completedBeatIds: [],
        seenBobusangVisit: true,
        lastAdvanceMs: 0,
      },
    };

    const res = advanceStory(state, Date.UTC(2027, 0, 30, 21, 0, 0), keyEnt, {
      liveWeather: 'clear',
    });
    expect(res.beat?.day).toBe(30);
    expect(res.beat?.memorySealId).toBe('seal_18_five_star_tangerine');
    expect(res.beat?.outingPostcardId).toBe('postcard_day30_moonlight_banquet');
    expect(res.beat?.bodyKo).toContain('도톨령과');
    expect(res.beat?.bodyKo).toContain('군고구마를');
    expect(res.beat?.bodyKo).toContain('솔바람 부는 날');
    expect(res.beat?.bodyKo).toContain('저녁 산책길로');
    expect(splitKoreanSentences(res.beat?.bodyKo ?? '').length).toBeLessThanOrEqual(2);
  });

  it('provides live Open-Meteo sensory weather breath for all 5 weathers across indoor and outdoor zones', () => {
    const indoorBreath = new Set<string>();
    const outdoorBreath = new Set<string>();
    for (const w of WEATHERS) {
      const iText = getStoryWeatherBreathKo(w, 'maru');
      const oText = getStoryWeatherBreathKo(w, 'yard');
      expect(iText).not.toBe(oText);
      expect(containsObscureHanja(iText)).toBe(false);
      expect(containsObscureHanja(oText)).toBe(false);
      expect(BANNED_AI_CLICHE_RE.test(iText)).toBe(false);
      expect(BANNED_AI_CLICHE_RE.test(oText)).toBe(false);
      indoorBreath.add(iText);
      outdoorBreath.add(oText);
    }
    expect(indoorBreath.size).toBe(5);
    expect(outdoorBreath.size).toBe(5);
  });
});
