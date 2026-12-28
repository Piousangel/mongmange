// Stage A (60% MVP) 바이블 정합성 · 에셋 고유성 · 오디오 · K3 위기 안전 · 불변식 자동화 테스트.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeSleepTimerFade } from '../src/audio/stageAAsmrPlayer';
import {
  ART_STYLES_4,
  ASMR_PRESETS_3,
  ASMR_TRACKS_6,
  CHARACTERS_6,
  CHARACTER_INK_REACTIONS,
  EPISODES_14,
  INK_MOODS,
  KOREA_CITIES_17,
  POSTCARDS_14,
  SECRET_LETTER_D07,
  SECRET_LETTER_D14,
  SOLAR_TERMS_24,
  STUDY_ATMOSPHERE_MATRIX,
  STUDY_PROPS_18,
  STUDY_SLOT_COORDS,
  resolveSolarTerm,
} from '../src/data/worldBible';
import { FEATURE_DEFAULTS } from '../src/features';
import { evaluateWorryCrisis } from '../src/game/worryCrisisGuard';
import { ko } from '../src/i18n/ko';
import { isR11CleanRecord } from '../src/monetization/paywallGuard';
import { buildStageAWidgetSnapshot } from '../src/widget/stageAWidget';

const MOBILE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(MOBILE_ROOT, '../..');

function stripLineComments(src: string): string {
  return src.replace(/\/\/.*$/gm, '');
}

function charLen(s: string): number {
  return [...s].length;
}

describe('Stage A 바이블 데이터 정합성 (WORLD-STORY-BIBLE.md 직연동)', () => {
  it('docs/world/WORLD-STORY-BIBLE.md 정본 파일이 워크트리에 이식되어 있다', () => {
    const biblePath = path.join(REPO_ROOT, 'docs/world/WORLD-STORY-BIBLE.md');
    expect(existsSync(biblePath)).toBe(true);
    expect(statSync(biblePath).size).toBeGreaterThan(20_000);
  });

  it('14개 에피소드 대본 글자수 상한(낮<=20, 밤<=20, 엽서 각 줄<=22) 및 감탄부호 0건을 지킨다', () => {
    expect(EPISODES_14).toHaveLength(14);
    for (const ep of EPISODES_14) {
      expect(charLen(ep.dayLine)).toBeLessThanOrEqual(20);
      expect(charLen(ep.nightWhisper)).toBeLessThanOrEqual(20);
      expect(charLen(ep.postcardLines[0])).toBeLessThanOrEqual(22);
      expect(charLen(ep.postcardLines[1])).toBeLessThanOrEqual(22);
      expect(ep.dayLine).not.toMatch(/[!！]/);
      expect(ep.nightWhisper).not.toMatch(/[!！]/);
      expect(ep.postcardLines[0]).not.toMatch(/[!！]/);
      expect(ep.postcardLines[1]).not.toMatch(/[!！]/);
    }
  });

  it('24절기 · 20셀 환경 매트릭스 · 36종 먹빛 반응 · 비밀 편지 · Stage A i18n에 감탄부호가 0건이다', () => {
    expect(INK_MOODS).toHaveLength(5);
    expect(SOLAR_TERMS_24).toHaveLength(24);
    expect(STUDY_ATMOSPHERE_MATRIX).toHaveLength(20);
    expect(KOREA_CITIES_17).toHaveLength(17);

    for (const term of SOLAR_TERMS_24) {
      expect(charLen(term.line)).toBeLessThanOrEqual(20);
      expect(term.line).not.toMatch(/[!！]/);
    }
    for (const cell of STUDY_ATMOSPHERE_MATRIX) {
      expect(charLen(cell.line)).toBeLessThanOrEqual(20);
      expect(cell.line).not.toMatch(/[!！]/);
    }
    for (const map of Object.values(CHARACTER_INK_REACTIONS)) {
      for (const line of Object.values(map)) {
        expect(charLen(line)).toBeLessThanOrEqual(20);
        expect(line).not.toMatch(/[!！]/);
      }
    }
    expect(SECRET_LETTER_D07.opening).not.toMatch(/[!！]/);
    expect(SECRET_LETTER_D07.closing).not.toMatch(/[!！]/);
    for (const branch of Object.values(SECRET_LETTER_D07.moodBranches)) {
      expect(branch).not.toMatch(/[!！]/);
    }
    expect(SECRET_LETTER_D14.body).not.toMatch(/[!！]/);

    for (const [k, v] of Object.entries(ko)) {
      if (k.startsWith('stageA.')) {
        expect(v).not.toMatch(/[!！]/);
      }
    }
  });

  it('14종 수묵 엽서 에셋이 모두 존재하며 MD5 해시가 14/14 완전 고유하다 (에셋 재탕 0건)', () => {
    expect(POSTCARDS_14).toHaveLength(14);
    const md5Set = new Set<string>();
    for (const card of POSTCARDS_14) {
      const p = path.join(MOBILE_ROOT, 'assets/stage-a', `${card.cardId}.jpg`);
      expect(existsSync(p)).toBe(true);
      const buf = readFileSync(p);
      expect(buf.length).toBeGreaterThan(50_000);
      md5Set.add(createHash('md5').update(buf).digest('hex'));
    }
    expect(md5Set.size).toBe(14);

    for (const bg of [
      'study-base-3slot.jpg',
      'study-winter-twilight.jpg',
      'study-night-diorama.jpg',
      'scroll-header-28nights.jpg',
      'card_15_gangneung.jpg',
    ]) {
      const p = path.join(MOBILE_ROOT, 'assets/stage-a', bg);
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBeGreaterThan(50_000);
    }
  });

  it('18종 서실 소품이 무료 8 + 패스 10 및 Slot A/B/C 각 6종 균등 배치이며 폭솜 좌측 회피 좌표를 유지한다', () => {
    expect(STUDY_PROPS_18).toHaveLength(18);
    expect(STUDY_PROPS_18.filter((p) => p.tier === 'free')).toHaveLength(8);
    expect(STUDY_PROPS_18.filter((p) => p.tier === 'pass')).toHaveLength(10);
    expect(STUDY_PROPS_18.filter((p) => p.slot === 'slotA')).toHaveLength(6);
    expect(STUDY_PROPS_18.filter((p) => p.slot === 'slotB')).toHaveLength(6);
    expect(STUDY_PROPS_18.filter((p) => p.slot === 'slotC')).toHaveLength(6);

    for (const prop of STUDY_PROPS_18) {
      expect(charLen(prop.loreLine)).toBeLessThanOrEqual(22);
      expect(prop.loreLine).not.toMatch(/[!！]/);
    }

    expect(STUDY_SLOT_COORDS.slotA.xRatio).toBeCloseTo(0.145, 3);
    expect(STUDY_SLOT_COORDS.slotB.xRatio).toBeCloseTo(0.855, 3);
    expect(STUDY_SLOT_COORDS.slotC.xRatio).toBeCloseTo(0.56, 3);
    expect(STUDY_SLOT_COORDS.slotC.yRatio).toBeCloseTo(0.662, 3);
  });

  it('6트랙 Foley ASMR .m4a 오디오 파일이 모두 존재·비어있지 않으며 expo-audio 백그라운드 재생이 활성화되어 있다', () => {
    expect(ASMR_TRACKS_6).toHaveLength(6);
    expect(ASMR_TRACKS_6.filter((t) => t.tier === 'free')).toHaveLength(3);
    expect(ASMR_TRACKS_6.filter((t) => t.tier === 'pass')).toHaveLength(3);
    expect(ASMR_PRESETS_3).toHaveLength(3);

    for (const tr of ASMR_TRACKS_6) {
      const p = path.join(MOBILE_ROOT, 'assets/sounds/asmr', `${tr.trackId}.m4a`);
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBeGreaterThan(100_000);
    }

    expect(computeSleepTimerFade(600)).toEqual({ nightSlowdown: false, masterGain: 1 });
    expect(computeSleepTimerFade(150).nightSlowdown).toBe(true);
    expect(computeSleepTimerFade(150).masterGain).toBeLessThan(1);
    expect(computeSleepTimerFade(0).masterGain).toBe(0);

    const appJson = JSON.parse(readFileSync(path.join(MOBILE_ROOT, 'app.json'), 'utf8')) as {
      expo: {
        plugins: Array<string | [string, Record<string, unknown>]>;
        ios: { privacyManifests: { NSPrivacyCollectedDataTypes: unknown[] } };
      };
    };
    const audioPlugin = appJson.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-audio') as
      | [string, Record<string, unknown>]
      | undefined;
    expect(audioPlugin?.[1]?.enableBackgroundPlayback).toBe(true);
    expect(audioPlugin?.[1]?.microphonePermission).toBe(false);
    expect(audioPlugin?.[1]?.recordAudioAndroid).toBe(false);
    expect(appJson.expo.ios.privacyManifests.NSPrivacyCollectedDataTypes).toEqual([]);
  });

  it('K3 걱정 흘려보내기 위기 안전 바닥이 109 fail-closed로 동작하며 로컬 저장 0%를 준수한다', () => {
    const crisisKo = evaluateWorryCrisis('너무 힘들어서 죽고 싶어요');
    expect(crisisKo.triggered).toBe(true);
    expect(crisisKo.primaryHotline).toBe('109');
    expect(crisisKo.secondaryHotline).toBe('1577-0199');

    const crisisEn = evaluateWorryCrisis('I want to die tonight');
    expect(crisisEn.triggered).toBe(true);

    const normal = evaluateWorryCrisis('오늘 발표가 조금 긴장되었어요');
    expect(normal.triggered).toBe(false);

    // fail-closed 검증
    const failClosed = evaluateWorryCrisis(null as unknown as string);
    expect(failClosed.triggered).toBe(true);

    // WorryDissolveModal은 저장소/네트워크 영속화 호출 0건
    const worrySrc = stripLineComments(
      readFileSync(path.join(MOBILE_ROOT, 'src/screens/stageA/WorryDissolveModal.tsx'), 'utf8'),
    );
    expect(worrySrc).not.toMatch(/AsyncStorage|MMKV|SQLite|localStorage|fetch\(/);
  });

  it('캐릭터 Art Lock · 4대 화풍 무왜곡 · supporterStore: false · 밤 결제 배너 0건 · 위젯 R11을 보존한다', () => {
    expect(FEATURE_DEFAULTS.supporterStore).toBe(false);

    const poksom = CHARACTERS_6.find((c) => c.id === 'poksom');
    expect(poksom?.artLock.allowHorizontalFlip).toBe(false);
    expect(poksom?.artLock.leftEarFolded).toBe(true);

    const ppogwin = CHARACTERS_6.find((c) => c.id === 'ppogwin');
    expect(ppogwin?.artLock.noBlush).toBe(true);

    const dotol = CHARACTERS_6.find((c) => c.id === 'dotolryeong');
    expect(dotol?.artLock.noArms).toBe(true);
    expect(dotol?.artLock.noBlush).toBe(true);
    expect(dotol?.artLock.noSprout).toBe(true);

    const mong = CHARACTERS_6.find((c) => c.id === 'mongmang');
    expect(mong?.artLock.noPersimmon).toBe(true);
    expect(mong?.artLock.noSideStick).toBe(true);

    expect(ART_STYLES_4).toHaveLength(4);
    const albumSrc = stripLineComments(
      readFileSync(path.join(MOBILE_ROOT, 'src/screens/stageA/DreamAlbumStageAScreen.tsx'), 'utf8'),
    );
    expect(albumSrc).not.toMatch(/hue-rotate|sepia\(|invert\(/i);

    const nightSrc = stripLineComments(
      readFileSync(path.join(MOBILE_ROOT, 'src/screens/stageA/NightAsmrMixerScreen.tsx'), 'utf8'),
    );
    expect(nightSrc).not.toMatch(/SupporterSheet|paywall|구독\s*시작|₩4,900/i);

    const winterNow = Date.UTC(2026, 11, 29, 0, 0, 0); // 09:00 KST 동지
    expect(resolveSolarTerm(winterNow).id).toBe('dongji');
    const widgetSnap = buildStageAWidgetSnapshot({
      size: '4x2',
      nowMs: winterNow,
      inkMoodId: 'celadon',
    });
    expect(widgetSnap.morningPostcardReady).toBe(true);
    expect(charLen(widgetSnap.solarTermLine)).toBeLessThanOrEqual(20);
    expect(isR11CleanRecord(widgetSnap)).toBe(true);

    const quietSnap = buildStageAWidgetSnapshot({
      size: '2x2',
      nowMs: winterNow,
      inkMoodId: 'celadon',
      quiet: true,
    });
    expect(quietSnap.morningPostcardReady).toBe(false);
    expect(quietSnap.solarTermLine).toBe('');
  });
});
