import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CHRONICLE_ACTS,
  FRIEND_DISPLAY_NAMES_KO,
  HANOK_FRIEND_IDS,
  HANOK_TIME_OF_DAY_IDS,
  HANOK_WEATHER_IDS,
  HANOK_ZONE_IDS,
  OUTING_POSTCARDS,
  THIRTY_DAY_CHRONICLE,
  getChronicleByAct,
  getChronicleEntryByDay,
  getFreeActEntries,
  getOutingPostcardById,
  getOutingPostcardsByFriend,
  getUnlockedOutingPostcards,
  hasKoreanBatchim,
  hasKoreanRieulBatchim,
  withKoreanEuro,
  withKoreanParticle,
  type HanokFriendId,
  type HanokTimeOfDay,
  type HanokWeatherId,
  type HanokZoneId,
} from '../src/v5/story-pod';
import {
  TIKI_TAKA_240_POOL,
  getPodTikiTakaStats,
  normalizePodKoreanParticles,
  selectPodTikiTaka,
} from '../src/v5/dialogue-pod';

const ENGLISH_LATIN_RE = /[A-Za-z]/;
const CJK_HANJA_RE = /[\u4E00-\u9FFF]/;

const BANNED_GUILT_PUNISHMENT_RE =
  /초기화|리셋|실패|벌점|패널티|페널티|놓쳤|왜\s*안\s*왔|어디\s*갔|서운|섭섭|실망|혼자였|버렸|배고파\s*죽|떠났|사라졌|끊겼|끊어졌|마감|카운트다운|서둘러|안\s*오면|게으|죄송|미안해하|반성|잘못/;

const BANNED_LEGACY_OR_OBSCURE_RE =
  /서실|낙관|다과|보자기\s*여정|온로|오우|첨우|부드미|먹동이|솔방울군|도토리군|구름이/;

const BANNED_AI_CLICHE_RE =
  /오늘도\s*수고|수고했어요|수고했어|수고\s*많았|당신은\s*소중|소중한\s*당신|소중한\s*존재|괜찮아질\s*거|다\s*괜찮아|힘내세요|힘내요|응원해요|응원할게요|잘하고\s*있어요|충분히\s*잘|힐링|치유|마음을\s*토닥|포기하지\s*마/;

const BAD_KOREAN_PARTICLE_RE =
  /폭솜가|폭솜는|폭솜를|폭솜와|뽀귄가|뽀귄는|뽀귄를|뽀귄와|도톨령가|도톨령는|도톨령를|도톨령와|졸구이|졸구은|졸구을|졸구과|몽망이이|몽망이은|몽망이을|몽망이과|유자차을|유자차은|군고구마을|꿀시루떡를|곶감를|마루을|부엌를|다락를|마당를|사랑방를|대문를|장독대을|산책길으로|가을으로|마루으로|방석로/;

const REQUIRED_POSTCARD_REGIONS = [
  '경주',
  '안동 하회',
  '제주 동백',
  '담양 대숲',
  '전주 한옥',
  '강릉 바다',
  '설악 단풍',
  '남해 유자',
  '통영 밤바다',
  '보성 차밭',
  '순천 갈대',
  '부여 연꽃',
  '평창 눈꽃',
  '한옥 온채 귀가',
] as const;

function splitSentences(text: string): string[] {
  return text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function assertCleanKoreanCopy(label: string, text: string): void {
  expect(text.trim().length, `${label} must be non-empty`).toBeGreaterThan(0);
  expect(ENGLISH_LATIN_RE.test(text), `${label} contains English letters: ${text}`).toBe(false);
  expect(CJK_HANJA_RE.test(text), `${label} contains Hanja: ${text}`).toBe(false);
  expect(
    BANNED_GUILT_PUNISHMENT_RE.test(text),
    `${label} contains guilt/punishment copy: ${text}`,
  ).toBe(false);
  expect(
    BANNED_LEGACY_OR_OBSCURE_RE.test(text),
    `${label} contains legacy/obscure term: ${text}`,
  ).toBe(false);
  expect(BANNED_AI_CLICHE_RE.test(text), `${label} contains AI cliche: ${text}`).toBe(false);
  expect(
    BAD_KOREAN_PARTICLE_RE.test(text),
    `${label} contains Korean particle typo: ${text}`,
  ).toBe(false);
}

describe('M-S4 Story & Dialogue Pod — 30-Day Chronicle, 14 Outing Postcards, 260 Tiki-Taka Lines', () => {
  it('provides 30 unique Day 1~30 narrative entries across Act I~IV with Act I free flag and unique sensory details', () => {
    expect(THIRTY_DAY_CHRONICLE).toHaveLength(30);
    expect(CHRONICLE_ACTS).toHaveLength(4);
    expect(CHRONICLE_ACTS[0]?.isFreeAct).toBe(true);
    expect(CHRONICLE_ACTS[1]?.isFreeAct).toBe(false);
    expect(CHRONICLE_ACTS[2]?.isFreeAct).toBe(false);
    expect(CHRONICLE_ACTS[3]?.isFreeAct).toBe(false);

    const freeEntries = getFreeActEntries();
    expect(freeEntries).toHaveLength(7);
    expect(freeEntries.map((e) => e.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);

    expect(getChronicleByAct(1)).toHaveLength(7);
    expect(getChronicleByAct(2)).toHaveLength(7);
    expect(getChronicleByAct(3)).toHaveLength(8);
    expect(getChronicleByAct(4)).toHaveLength(8);

    const ids = new Set<string>();
    const titles = new Set<string>();
    const bodies = new Set<string>();
    const sentences = new Set<string>();
    const sounds = new Set<string>();
    const scents = new Set<string>();
    const warmths = new Set<string>();
    const whispers = new Set<string>();

    for (let i = 0; i < 30; i += 1) {
      const entry = THIRTY_DAY_CHRONICLE[i]!;
      const expectedDay = i + 1;
      expect(entry.day).toBe(expectedDay);
      expect(getChronicleEntryByDay(expectedDay)?.id).toBe(entry.id);

      const expectedAct =
        expectedDay <= 7 ? 1 : expectedDay <= 14 ? 2 : expectedDay <= 22 ? 3 : 4;
      expect(entry.act).toBe(expectedAct);
      expect(entry.isFreeAct).toBe(expectedDay <= 7);

      expect(HANOK_ZONE_IDS).toContain(entry.zoneId);
      expect(HANOK_FRIEND_IDS).toContain(entry.featuredFriendId);
      expect(HANOK_WEATHER_IDS).toContain(entry.weather);
      expect(HANOK_TIME_OF_DAY_IDS).toContain(entry.timeOfDay);

      expect(ids.has(entry.id), `Duplicate chronicle ID: ${entry.id}`).toBe(false);
      expect(titles.has(entry.title), `Duplicate title on Day ${entry.day}`).toBe(false);
      expect(bodies.has(entry.body), `Duplicate body on Day ${entry.day}`).toBe(false);
      expect(sounds.has(entry.sensory.sound), `Duplicate sound on Day ${entry.day}`).toBe(false);
      expect(scents.has(entry.sensory.scent), `Duplicate scent on Day ${entry.day}`).toBe(false);
      expect(warmths.has(entry.sensory.warmth), `Duplicate warmth on Day ${entry.day}`).toBe(false);
      expect(whispers.has(entry.closingWhisper), `Duplicate whisper on Day ${entry.day}`).toBe(
        false,
      );

      ids.add(entry.id);
      titles.add(entry.title);
      bodies.add(entry.body);
      sounds.add(entry.sensory.sound);
      scents.add(entry.sensory.scent);
      warmths.add(entry.sensory.warmth);
      whispers.add(entry.closingWhisper);

      const bodySentences = splitSentences(entry.body);
      expect(bodySentences.length).toBeGreaterThanOrEqual(2);
      for (const s of bodySentences) {
        expect(sentences.has(s), `Duplicate chronicle sentence on Day ${entry.day}: ${s}`).toBe(
          false,
        );
        sentences.add(s);
      }

      assertCleanKoreanCopy(`Day ${entry.day} actTitle`, entry.actTitleKo);
      assertCleanKoreanCopy(`Day ${entry.day} title`, entry.title);
      assertCleanKoreanCopy(`Day ${entry.day} body`, entry.body);
      assertCleanKoreanCopy(`Day ${entry.day} sound`, entry.sensory.sound);
      assertCleanKoreanCopy(`Day ${entry.day} scent`, entry.sensory.scent);
      assertCleanKoreanCopy(`Day ${entry.day} warmth`, entry.sensory.warmth);
      assertCleanKoreanCopy(`Day ${entry.day} closingWhisper`, entry.closingWhisper);

      if (entry.postcardId) {
        expect(getOutingPostcardById(entry.postcardId)).not.toBeNull();
      }
    }
  });

  it('computes Korean batchim particles accurately via withKoreanParticle across all 5 friends and rieul words', () => {
    expect(hasKoreanBatchim('몽망이')).toBe(false);
    expect(hasKoreanBatchim('도톨령')).toBe(true);
    expect(hasKoreanBatchim('폭솜')).toBe(true);
    expect(hasKoreanBatchim('졸구')).toBe(false);
    expect(hasKoreanBatchim('뽀귄')).toBe(true);
    expect(hasKoreanRieulBatchim('산책길')).toBe(true);
    expect(hasKoreanRieulBatchim('방석')).toBe(false);

    expect(withKoreanParticle('몽망이', '이/가')).toBe('몽망이가');
    expect(withKoreanParticle('몽망이', '은/는')).toBe('몽망이는');
    expect(withKoreanParticle('몽망이', '을/를')).toBe('몽망이를');
    expect(withKoreanParticle('몽망이', '과/와')).toBe('몽망이와');

    expect(withKoreanParticle('폭솜', '이/가')).toBe('폭솜이');
    expect(withKoreanParticle('폭솜', '은/는')).toBe('폭솜은');
    expect(withKoreanParticle('폭솜', '을/를')).toBe('폭솜을');
    expect(withKoreanParticle('폭솜', '과/와')).toBe('폭솜과');

    expect(withKoreanParticle('뽀귄', '이', '가')).toBe('뽀귄이');
    expect(withKoreanParticle('도톨령', '이', '가')).toBe('도톨령이');
    expect(withKoreanParticle('졸구', '이', '가')).toBe('졸구가');

    expect(withKoreanEuro('산책길')).toBe('산책길로');
    expect(withKoreanEuro('가을')).toBe('가을로');
    expect(withKoreanEuro('마루')).toBe('마루로');
    expect(withKoreanEuro('방석')).toBe('방석으로');
    expect(withKoreanParticle('산책길', '으로/로')).toBe('산책길로');
    expect(withKoreanParticle('사랑방', '으로/로')).toBe('사랑방으로');

    expect(normalizePodKoreanParticles('폭솜가 뽀귄와 졸구을 불렀어요')).toBe(
      '폭솜이 뽀귄과 졸구를 불렀어요',
    );
  });

  it('provides >= 12 unique gate outing postcards (14 delivered) covering all required regions with complete metadata', () => {
    expect(OUTING_POSTCARDS.length).toBeGreaterThanOrEqual(12);
    expect(OUTING_POSTCARDS).toHaveLength(14);

    const ids = new Set<string>();
    const regions = new Set<string>();
    const titles = new Set<string>();
    const notes = new Set<string>();
    const keepsakes = new Set<string>();
    const fallbackKeys = new Set<string>();

    for (const card of OUTING_POSTCARDS) {
      expect(card.dayHint).toBeGreaterThanOrEqual(1);
      expect(card.dayHint).toBeLessThanOrEqual(30);
      expect(HANOK_FRIEND_IDS).toContain(card.senderFriendId);
      expect(card.assetFallbackKey.trim().length).toBeGreaterThan(0);

      expect(ids.has(card.id), `Duplicate postcard ID: ${card.id}`).toBe(false);
      expect(regions.has(card.region), `Duplicate region: ${card.region}`).toBe(false);
      expect(titles.has(card.title), `Duplicate postcard title: ${card.title}`).toBe(false);
      expect(notes.has(card.handwrittenNote), `Duplicate postcard note: ${card.id}`).toBe(false);
      expect(keepsakes.has(card.keepsakeTag), `Duplicate keepsakeTag: ${card.keepsakeTag}`).toBe(
        false,
      );
      expect(
        fallbackKeys.has(card.assetFallbackKey),
        `Duplicate assetFallbackKey: ${card.assetFallbackKey}`,
      ).toBe(false);

      ids.add(card.id);
      regions.add(card.region);
      titles.add(card.title);
      notes.add(card.handwrittenNote);
      keepsakes.add(card.keepsakeTag);
      fallbackKeys.add(card.assetFallbackKey);

      const noteSentences = splitSentences(card.handwrittenNote);
      expect(noteSentences.length, `${card.id} note should have 2~3 sentences`).toBeGreaterThanOrEqual(
        2,
      );
      expect(noteSentences.length, `${card.id} note should have 2~3 sentences`).toBeLessThanOrEqual(
        3,
      );

      assertCleanKoreanCopy(`Postcard ${card.id} region`, card.region);
      assertCleanKoreanCopy(`Postcard ${card.id} title`, card.title);
      assertCleanKoreanCopy(`Postcard ${card.id} handwrittenNote`, card.handwrittenNote);
      assertCleanKoreanCopy(`Postcard ${card.id} keepsakeTag`, card.keepsakeTag);
    }

    for (const requiredRegion of REQUIRED_POSTCARD_REGIONS) {
      expect(regions.has(requiredRegion), `Missing required region: ${requiredRegion}`).toBe(true);
    }

    for (const friendId of HANOK_FRIEND_IDS) {
      expect(getOutingPostcardsByFriend(friendId).length).toBeGreaterThanOrEqual(2);
    }

    expect(getUnlockedOutingPostcards(7)).toHaveLength(3);
    expect(getUnlockedOutingPostcards(30)).toHaveLength(14);
  });

  it('provides >= 240 unique situational tiki-taka lines with 100% 5-friend x 7-zone x 5-weather x 4-time x streak/return coverage and 0 banned copy', () => {
    expect(TIKI_TAKA_240_POOL.length).toBeGreaterThanOrEqual(240);

    const stats = getPodTikiTakaStats();
    expect(stats.totalLines).toBe(TIKI_TAKA_240_POOL.length);
    expect(stats.coveredZonesCount).toBe(7);
    expect(stats.coveredWeathersCount).toBe(5);
    expect(stats.coveredTimesCount).toBe(4);
    expect(stats.streakLinesCount).toBeGreaterThanOrEqual(20);
    expect(stats.returningLinesCount).toBeGreaterThanOrEqual(15);

    const ids = new Set<string>();
    const texts = new Set<string>();

    const zonesByFriend = new Map<HanokFriendId, Set<HanokZoneId>>();
    const weathersByFriend = new Map<HanokFriendId, Set<HanokWeatherId>>();
    const timesByFriend = new Map<HanokFriendId, Set<HanokTimeOfDay>>();
    const streakByFriend = new Map<HanokFriendId, number>();
    const returningByFriend = new Map<HanokFriendId, number>();

    for (const friendId of HANOK_FRIEND_IDS) {
      zonesByFriend.set(friendId, new Set());
      weathersByFriend.set(friendId, new Set());
      timesByFriend.set(friendId, new Set());
      streakByFriend.set(friendId, 0);
      returningByFriend.set(friendId, 0);
    }

    for (const entry of TIKI_TAKA_240_POOL) {
      expect(ids.has(entry.id), `Duplicate tiki-taka ID: ${entry.id}`).toBe(false);
      expect(texts.has(entry.textKo), `Duplicate tiki-taka text (${entry.id}): ${entry.textKo}`).toBe(
        false,
      );
      ids.add(entry.id);
      texts.add(entry.textKo);

      if (entry.zoneId) zonesByFriend.get(entry.friendId)?.add(entry.zoneId);
      if (entry.weather) weathersByFriend.get(entry.friendId)?.add(entry.weather);
      if (entry.timeOfDay) timesByFriend.get(entry.friendId)?.add(entry.timeOfDay);
      if (entry.category === 'streak') {
        streakByFriend.set(entry.friendId, (streakByFriend.get(entry.friendId) ?? 0) + 1);
      }
      if (entry.category === 'returning') {
        returningByFriend.set(entry.friendId, (returningByFriend.get(entry.friendId) ?? 0) + 1);
      }

      assertCleanKoreanCopy(`TikiTaka ${entry.id}`, entry.textKo);
    }

    for (const friendId of HANOK_FRIEND_IDS) {
      expect(stats.perFriend[friendId]).toBeGreaterThanOrEqual(48);
      expect(zonesByFriend.get(friendId)?.size, `${friendId} must cover all 7 zones`).toBe(7);
      expect(weathersByFriend.get(friendId)?.size, `${friendId} must cover all 5 weathers`).toBe(5);
      expect(timesByFriend.get(friendId)?.size, `${friendId} must cover all 4 times`).toBe(4);
      expect(streakByFriend.get(friendId)).toBeGreaterThanOrEqual(4);
      expect(returningByFriend.get(friendId)).toBeGreaterThanOrEqual(3);
    }
  });

  it('selects situational tiki-taka cleanly across all 700 combinations, prioritizes warm returning greets, and avoids recentIds repeats', () => {
    // 1. All 5 x 7 x 5 x 4 = 700 combinations resolve cleanly & avoid immediate repeat
    for (const friendId of HANOK_FRIEND_IDS) {
      for (const zoneId of HANOK_ZONE_IDS) {
        for (const weather of HANOK_WEATHER_IDS) {
          for (const timeOfDay of HANOK_TIME_OF_DAY_IDS) {
            const first = selectPodTikiTaka({
              friendId,
              zoneId,
              weather,
              timeOfDay,
              seed: 7,
            });
            expect(first.friendId).toBe(friendId);
            expect(first.speakerNameKo).toBe(FRIEND_DISPLAY_NAMES_KO[friendId]);
            expect(first.speakerSubjectKo).toBe(
              withKoreanParticle(FRIEND_DISPLAY_NAMES_KO[friendId], 'i_ga'),
            );
            expect(first.textKo.length).toBeGreaterThan(0);

            const second = selectPodTikiTaka({
              friendId,
              zoneId,
              weather,
              timeOfDay,
              recentIds: [first.id],
              seed: 7,
            });
            expect(second.friendId).toBe(friendId);
            expect(second.id).not.toBe(first.id);
          }
        }
      }
    }

    // 2. 12 consecutive turns per friend with recentIds tracking yield 12 distinct lines
    for (const friendId of HANOK_FRIEND_IDS) {
      const recentIds: string[] = [];
      for (let turn = 0; turn < 12; turn += 1) {
        const picked = selectPodTikiTaka({
          friendId,
          zoneId: 'daecheongmaru',
          weather: 'clear',
          timeOfDay: 'morning',
          streakDays: 5,
          recentIds,
          seed: turn,
        });
        expect(recentIds.includes(picked.id), `Repeated line on turn ${turn}: ${picked.id}`).toBe(
          false,
        );
        recentIds.push(picked.id);
      }
    }

    // 3. Returning after absence prioritizes warm 0-guilt returning greeting
    for (const friendId of HANOK_FRIEND_IDS) {
      const welcome = selectPodTikiTaka({
        friendId,
        zoneId: 'gate',
        weather: 'clear',
        timeOfDay: 'evening',
        returningAfterDays: 9,
      });
      expect(welcome.category).toBe('returning');
      expect(welcome.matchedDimensions).toContain('returning');
      assertCleanKoreanCopy(`Returning welcome (${friendId})`, welcome.textKo);
    }

    // 4. Multi-day care streak surfaces warm streak recognition
    const streakPick = selectPodTikiTaka({
      friendId: 'mongmangi',
      zoneId: 'daecheongmaru',
      weather: 'clear',
      timeOfDay: 'afternoon',
      streakDays: 7,
    });
    expect(streakPick.category).toBe('streak');
    expect(streakPick.matchedDimensions).toContain('streak');
  });

  it('keeps executable .ts files inside story-pod and dialogue-pod Hangul-free (D-17 i18n-static compliance)', () => {
    const podDirs = [
      path.resolve(__dirname, '../src/v5/story-pod'),
      path.resolve(__dirname, '../src/v5/dialogue-pod'),
    ];
    for (const dir of podDirs) {
      for (const file of readdirSync(dir)) {
        if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
        const src = readFileSync(path.join(dir, file), 'utf8');
        const stripped = src
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/\/\/.*$/gm, '');
        expect(/[ᄀ-ᇿ㄰-㆏가-힣]/.test(stripped), `Hangul found in ${file}`).toBe(false);
      }
    }
  });
});
