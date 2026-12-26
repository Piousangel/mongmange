// 3D 부클 플러시 에셋 레지스트리(8포즈 · 6소품 · 뭉실단 4친구) & 폭솜 좌우반전 절대 금지 & 구형 옆 작대기 제거 검증.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@shopify/react-native-skia', () => ({
  Skia: { Image: { MakeImageFromEncoded: () => null }, Data: { fromURI: async () => null } },
}));
vi.mock('react-native', () => ({ Image: { resolveAssetSource: () => null } }));

import {
  BANNED_PLUSH_FILES,
  MUNGSIL_FRIENDS,
  MUNGSIL_FRIEND_IDS,
  PLUSH_POSE_IDS,
  STUDY_PROP_IDS,
  safeFriendScaleX,
} from '../src/assets/plushRegistry';
import {
  MONG_DAYTIME_PACK,
  MOOD_META,
  MOOD_ORDER,
  pickMoodBridgeById,
  pickSnackOrPetReaction,
  pickTodayCareRoutines,
  pickTodayMungsilVisit,
  pickTodayWalkLetter,
} from '../src/content/daytimeContent';
import {
  toEnCareRoutine,
  toEnMoodBridge,
  toEnMungsilVisit,
  toEnSnackOrPet,
  toEnWalkLetter,
} from '../src/content/daytimeContentEn';
import { en } from '../src/i18n/en';
import { tIn } from '../src/i18n';
import { MONG_COLORS } from '../src/ui/v2/mongTokens';

function contrastRatio(hexA: string, hexB: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(hexA), lum(hexB)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const PLUSH_DIR = path.join(__dirname, '../assets/plush');

function readPngHeader(absPath: string) {
  const buf = readFileSync(absPath);
  expect(buf.subarray(1, 4).toString('ascii'), absPath).toBe('PNG');
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    colorType: buf[25], // 6 = RGBA
  };
}

describe('3D 부클 플러시 에셋 번들 무결성', () => {
  it('몽망이 8포즈 PNG가 모두 512x512 RGBA로 존재한다', () => {
    expect(PLUSH_POSE_IDS).toHaveLength(8);
    for (const id of PLUSH_POSE_IDS) {
      const p = path.join(PLUSH_DIR, 'poses', `${id}.png`);
      expect(existsSync(p), p).toBe(true);
      expect(readPngHeader(p)).toEqual({ width: 512, height: 512, colorType: 6 });
    }
  });

  it('서실 소품 6종 PNG가 모두 256x256 RGBA로 존재한다', () => {
    expect(STUDY_PROP_IDS).toHaveLength(6);
    for (const id of STUDY_PROP_IDS) {
      const p = path.join(PLUSH_DIR, 'props', `${id}.png`);
      expect(existsSync(p), p).toBe(true);
      expect(readPngHeader(p)).toEqual({ width: 256, height: 256, colorType: 6 });
    }
  });

  it('뭉실단 4친구 PNG가 모두 RGBA로 존재하며 금지 에셋 2종은 0건이다', () => {
    expect(MUNGSIL_FRIEND_IDS).toEqual(['poksom', 'jolgu', 'ppogwin', 'dotolryeong']);
    const friendFiles = readdirSync(path.join(PLUSH_DIR, 'friends')).sort();
    expect(friendFiles).toHaveLength(8);
    for (const f of friendFiles) {
      expect(readPngHeader(path.join(PLUSH_DIR, 'friends', f)).colorType).toBe(6);
      for (const banned of BANNED_PLUSH_FILES) {
        expect(f).not.toContain(banned);
      }
    }
  });

  it('폭솜(poksom)은 정면 기준 왼쪽 접힌 귀가 정본이므로 좌우반전(scaleX < 0)이 원천 차단된다', () => {
    expect(MUNGSIL_FRIENDS.poksom.allowHorizontalFlip).toBe(false);
    expect(safeFriendScaleX('poksom', -1)).toBe(1);
    expect(safeFriendScaleX('poksom', -1.5)).toBe(1.5);
    expect(safeFriendScaleX('poksom', 1)).toBe(1);
    expect(safeFriendScaleX('poksom', Number.NaN)).toBe(1);
    // 다른 친구는 양수 기본값을 유지하며 필요 시 부호 보존
    expect(safeFriendScaleX('jolgu', 1)).toBe(1);
  });

  it('MANIFEST.json 정본 AI 생성 에셋 고지 문구(KO/EN)가 포함된다', () => {
    expect(tIn('ko', 'note.aiBody')).toContain('생성형 AI(Nano Banana)');
    expect(tIn('en', 'note.aiBody')).toContain('generative AI (Nano Banana)');
  });
});

describe('구형 옆 작대기(combStrands) 영구 제거 정적 검사', () => {
  it('Mongmangi.tsx와 DreamCard.tsx가 더 이상 combStrands()를 호출하지 않는다', () => {
    const mongSrc = readFileSync(path.join(__dirname, '../src/render/Mongmangi.tsx'), 'utf8');
    const cardSrc = readFileSync(path.join(__dirname, '../src/render/dreamCard/DreamCard.tsx'), 'utf8');
    expect(mongSrc).not.toMatch(/\bcombStrands\s*\(/);
    expect(cardSrc).not.toMatch(/\bcombStrands\s*\(/);
    expect(cardSrc).not.toContain('art.seal.combs');
  });
});

describe('v7 WCAG AA+ 색채 대비 & 한국어 조사 자동 교정 검증', () => {
  it('5색 기분 먹물 · 뭉실단 4친구 배지 · inkMuted · sealRed 모두 WCAG AA(>= 4.5:1) 이상이다', () => {
    for (const moodId of MOOD_ORDER) {
      const ratio = contrastRatio(MOOD_META[moodId].inkHex, MONG_COLORS.hanjiElevated);
      expect(ratio, `mood:${moodId}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const fid of MUNGSIL_FRIEND_IDS) {
      const ratio = contrastRatio(MUNGSIL_FRIENDS[fid].badgeColor, MONG_COLORS.hanjiElevated);
      expect(ratio, `friend:${fid}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrastRatio(MONG_COLORS.inkMuted, MONG_COLORS.hanjiBase)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(MONG_COLORS.sealRed, MONG_COLORS.hanjiElevated)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#6E6358', MONG_COLORS.hanjiElevated)).toBeGreaterThanOrEqual(4.5);
  });

  it('받침 유무에 따른 한국어 조사 교정: 졸구가 · 폭솜이 · 뽀귄이 · 도톨령이 · 곶감을 · 약과를 · 유자차를', () => {
    expect(tIn('ko', 'dayStudio.visitorBanner', { name: '졸구' })).toBe('졸구가 서실에 놀러 왔어요');
    expect(tIn('ko', 'dayStudio.visitorBanner', { name: '폭솜' })).toBe('폭솜이 서실에 놀러 왔어요');
    expect(tIn('ko', 'dayStudio.visitorBanner', { name: '뽀귄' })).toBe('뽀귄이 서실에 놀러 왔어요');
    expect(tIn('ko', 'dayStudio.visitorBanner', { name: '도톨령' })).toBe('도톨령이 서실에 놀러 왔어요');
    expect(tIn('ko', 'dayStudio.walk.giftDone', { gift: '곶감' })).toBe('곶감을 소중히 받았어요');
    expect(tIn('ko', 'dayStudio.walk.giftDone', { gift: '약과' })).toBe('약과를 소중히 받았어요');
    expect(tIn('ko', 'dayStudio.walk.giftDone', { gift: '유자차' })).toBe('유자차를 소중히 받았어요');
  });
});

describe('v7 M-1 EN 현지화 · 금지어 0건 & L-1 간식 햅틱 검증', () => {
  const HANGUL_RE = /[가-힣]/;
  const BANNED_EN_RE = /\b(?:calm\w*|moods?|relax\w*|zen|therapy|journal\w*|guilt\w*|streaks?|finch|tamagotchi)\b/i;
  const EXCL_RE = /[!！]/;

  it('en.ts 전체 사용자 문구에 금지어(calm/mood)가 0건이다', () => {
    for (const [key, val] of Object.entries(en)) {
      const rendered = val.replace(/\{[^}]+\}/g, '');
      expect(rendered, `en.${key}`).not.toMatch(/\bcalm\w*\b/i);
      expect(rendered, `en.${key}`).not.toMatch(/\bmoods?\b/i);
    }
    expect(tIn('en', 'dayStudio.mood.calm.label')).toBe('Still');
    expect(tIn('en', 'dayStudio.moodStripLabel')).toBe('3-sec ink tone');
    expect(tIn('en', 'dayStudio.mood.title')).toBe('3-Second Ink Tone');
  });

  it('97종 낮 콘텐츠 전체의 EN 번역에 한글·느낌표·금지어(calm/mood 등)가 0건이다', () => {
    const checkAllStrings = (label: string, obj: unknown) => {
      const text = JSON.stringify(obj);
      expect(text, `${label} hangul`).not.toMatch(HANGUL_RE);
      expect(text, `${label} excl`).not.toMatch(EXCL_RE);
      expect(text, `${label} banned`).not.toMatch(BANNED_EN_RE);
    };

    for (const w of MONG_DAYTIME_PACK.walkLetters) checkAllStrings(w.id, toEnWalkLetter(w));
    for (const v of MONG_DAYTIME_PACK.mungsilVisits) checkAllStrings(v.id, toEnMungsilVisit(v));
    for (const m of MONG_DAYTIME_PACK.moodBridges) {
      // moodId 내부 키('calm')를 제외한 사용자 노출 필드만 검증
      const tr = toEnMoodBridge(m);
      checkAllStrings(m.id, {
        moodColorKr: tr.moodColorKr,
        suggestedWordChips: tr.suggestedWordChips,
        dayAck: tr.dayAck,
        nightWhisper: tr.nightWhisper,
        morningHanjiScroll: tr.morningHanjiScroll,
      });
    }
    for (const c of MONG_DAYTIME_PACK.daytimeCareRoutines) checkAllStrings(c.id, toEnCareRoutine(c));
    for (const s of MONG_DAYTIME_PACK.snackAndPetReactions) checkAllStrings(s.id, toEnSnackOrPet(s));

    // pick* 함수의 locale='en' 경로 검증 (낮 시간대 2026-12-26 15:00 KST)
    const dayMs = Date.parse('2026-12-26T06:00:00Z');
    const enWalk = pickTodayWalkLetter(dayMs, 0, 'en');
    const enVisit = pickTodayMungsilVisit(dayMs, 'poksom', 'en');
    const enBridge = pickMoodBridgeById('calm', dayMs, 'en');
    const enCare = pickTodayCareRoutines(dayMs, 'en');
    const enSnack = pickSnackOrPetReaction('snack_gotgam', 1, 'en');
    expect(enWalk?.title).not.toMatch(HANGUL_RE);
    expect(enVisit?.friendNameKr).toBe('Poksom');
    expect(enVisit?.friendDialogue).not.toMatch(HANGUL_RE);
    expect(enBridge.moodColorKr).toBe('Still');
    expect(enBridge.nightWhisper).not.toMatch(HANGUL_RE);
    expect(enCare.every((r) => !HANGUL_RE.test(r.title))).toBe(true);
    expect(enSnack.actionLabelKr).toBe('Persimmon');
    expect(enSnack.dialogue).not.toMatch(HANGUL_RE);
  });

  it('L-1: GameHome handleDaySnack에서 간식 햅틱 triggerTactileHaptic(primary/medium)이 연동된다', () => {
    const src = readFileSync(path.join(__dirname, '../src/screens/GameHome.tsx'), 'utf8');
    const fnMatch = src.match(/const handleDaySnack = [\s\S]*?\n\s*\};/);
    expect(fnMatch?.[0] ?? '').toContain("triggerTactileHaptic('primary')");
  });
});
