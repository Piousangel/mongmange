// Stage A (60% MVP) Round 2 바이블 정합성 · 9:16 14엽서 · 18/18 고유 소품 · 오디오 · K3 0ms/야간 가드 · 네이티브 위젯 · 불변식 자동화 테스트.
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
import { buildWidgetState, decodeWidgetPayload, encodeWidgetPayload } from '../src/widget/state';
import { buildStageAWidgetSnapshot } from '../src/widget/stageAWidget';

const MOBILE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(MOBILE_ROOT, '../..');

function stripLineComments(src: string): string {
  return src.replace(/\/\/.*$/gm, '');
}

function charLen(s: string): number {
  return [...s].length;
}

/** JPEG SOF0/SOF2 마커에서 픽셀 가로·세로를 직접 판독한다(외부 라이브러리 0) */
function readJpegDimensions(buf: Buffer): { width: number; height: number } {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1]!;
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      const height = buf.readUInt16BE(i + 5);
      const width = buf.readUInt16BE(i + 7);
      return { width, height };
    }
    const segLen = buf.readUInt16BE(i + 2);
    i += 2 + segLen;
  }
  throw new Error('JPEG SOF marker not found');
}

describe('Stage A 바이블 데이터 정합성 및 Round 2 Red-Team 1C/5H/5M/4L 회귀 방어', () => {
  it('docs/world/WORLD-STORY-BIBLE.md 정본 파일이 워크트리에 이식되어 있다', () => {
    const biblePath = path.join(REPO_ROOT, 'docs/world/WORLD-STORY-BIBLE.md');
    expect(existsSync(biblePath)).toBe(true);
    expect(statSync(biblePath).size).toBeGreaterThan(20_000);
  });

  it('14개 에피소드 대본 글자수 상한(낮<=20, 밤<=20, 엽서 각 줄<=22) 및 감탄부호 0건 · 코칭 어조(~보세요) 0건을 지킨다 [L1]', () => {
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

    for (const [k, v] of Object.entries(ko)) {
      if (k.startsWith('stageA.')) {
        expect(v, `${k}: 감탄부호 금지`).not.toMatch(/[!！]/);
        expect(v, `${k}: 강요형 코칭 어조(~보세요) 금지`).not.toMatch(/보세요/);
      }
    }
  });

  it('24절기 · 20셀 환경 매트릭스 · 36종 먹빛 반응 · 비밀 편지(1단어 고아 줄 방지 [M5])에 감탄부호가 0건이다', () => {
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
    // [M5] D7 편지 opening 내 문장 중간 강제 줄바꿈 0건
    expect(SECRET_LETTER_D07.opening).not.toContain('\n');
    expect(SECRET_LETTER_D07.opening).not.toMatch(/[!！]/);
    expect(SECRET_LETTER_D07.closing).not.toMatch(/[!！]/);
    for (const branch of Object.values(SECRET_LETTER_D07.moodBranches)) {
      expect(branch).not.toMatch(/[!！]/);
    }
    expect(SECRET_LETTER_D14.body).not.toMatch(/[!！]/);
  });

  it('14종 수묵 엽서 에셋이 14/14 세로 9:16 규격(0.54~0.58) 및 MD5 14/14 완전 고유하며 중앙 벼루 에셋이 존재한다 [H1][H2]', () => {
    expect(POSTCARDS_14).toHaveLength(14);
    const md5Set = new Set<string>();
    for (const card of POSTCARDS_14) {
      const p = path.join(MOBILE_ROOT, 'assets/stage-a', `${card.cardId}.jpg`);
      expect(existsSync(p)).toBe(true);
      const buf = readFileSync(p);
      expect(buf.length).toBeGreaterThan(50_000);
      const { width, height } = readJpegDimensions(buf);
      expect(height, `${card.cardId} 세로형 9:16 필수`).toBeGreaterThan(width);
      const ratio = width / height;
      expect(ratio, `${card.cardId} ratio=${ratio}`).toBeGreaterThanOrEqual(0.54);
      expect(ratio, `${card.cardId} ratio=${ratio}`).toBeLessThanOrEqual(0.58);
      md5Set.add(createHash('md5').update(buf).digest('hex'));
    }
    expect(md5Set.size).toBe(14);

    for (const bg of [
      'study-base-3slot.jpg',
      'study-winter-twilight.jpg',
      'study-night-diorama.jpg',
      'scroll-header-28nights.jpg',
      'inkstone-ritual-center.jpg',
      'card_15_gangneung.jpg',
    ]) {
      const p = path.join(MOBILE_ROOT, 'assets/stage-a', bg);
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBeGreaterThan(50_000);
    }
  });

  it('18종 서실 소품이 18/18 완전 고유 assetKey와 실물 투명 PNG를 보유하며 무료 8 + 패스 10 및 6/6/6 슬롯 균등이다 [H3][M2]', () => {
    expect(STUDY_PROPS_18).toHaveLength(18);
    expect(STUDY_PROPS_18.filter((p) => p.tier === 'free')).toHaveLength(8);
    expect(STUDY_PROPS_18.filter((p) => p.tier === 'pass')).toHaveLength(10);
    expect(STUDY_PROPS_18.filter((p) => p.slot === 'slotA')).toHaveLength(6);
    expect(STUDY_PROPS_18.filter((p) => p.slot === 'slotB')).toHaveLength(6);
    expect(STUDY_PROPS_18.filter((p) => p.slot === 'slotC')).toHaveLength(6);
    // [H3] 18/18 완전 고유 assetKey (아이콘 재탕 0건)
    expect(new Set(STUDY_PROPS_18.map((p) => p.assetKey)).size).toBe(18);

    // 신규 12종 투명 PNG 실존 확인
    const stageAProps = STUDY_PROPS_18.filter((p) => p.assetKey.startsWith('prop-') && p.assetKey !== 'prop-moon-lantern');
    expect(stageAProps).toHaveLength(12);
    for (const prop of stageAProps) {
      const pngPath = path.join(MOBILE_ROOT, 'assets/stage-a/props', `${prop.assetKey}.png`);
      expect(existsSync(pngPath), pngPath).toBe(true);
      expect(statSync(pngPath).size).toBeGreaterThan(15_000);
    }

    for (const prop of STUDY_PROPS_18) {
      expect(charLen(prop.loreLine)).toBeLessThanOrEqual(22);
      expect(prop.loreLine).not.toMatch(/[!！]/);
    }

    // [M2] STUDY_SLOT_COORDS 단일 소스 확인 (StudyStageAView가 cover 변환으로 직접 소비)
    expect(STUDY_SLOT_COORDS.slotA.xRatio).toBeCloseTo(0.145, 3);
    expect(STUDY_SLOT_COORDS.slotB.xRatio).toBeCloseTo(0.855, 3);
    expect(STUDY_SLOT_COORDS.slotC.xRatio).toBeGreaterThan(0.4);
    const studySrc = stripLineComments(
      readFileSync(path.join(MOBILE_ROOT, 'src/screens/stageA/StudyStageAView.tsx'), 'utf8'),
    );
    expect(studySrc).toContain('computeCoverTransform');
    expect(studySrc).not.toContain('surfaceAnchor');
  });

  it('6트랙 Foley ASMR .m4a + PROVENANCE.md + 웹 HTML5 폴백 + 초단위 카운트다운 + expo-audio 백그라운드가 완비되어 있다 [H5][M4]', () => {
    expect(ASMR_TRACKS_6).toHaveLength(6);
    expect(ASMR_TRACKS_6.filter((t) => t.tier === 'free')).toHaveLength(3);
    expect(ASMR_TRACKS_6.filter((t) => t.tier === 'pass')).toHaveLength(3);
    expect(ASMR_PRESETS_3).toHaveLength(3);

    for (const tr of ASMR_TRACKS_6) {
      const p = path.join(MOBILE_ROOT, 'assets/sounds/asmr', `${tr.trackId}.m4a`);
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBeGreaterThan(100_000);
    }
    expect(existsSync(path.join(MOBILE_ROOT, 'assets/sounds/asmr/PROVENANCE.md'))).toBe(true);

    // [H5] 웹 HTMLAudioElement 폴백 및 카운트다운 감속 확인
    const playerSrc = readFileSync(path.join(MOBILE_ROOT, 'src/audio/stageAAsmrPlayer.ts'), 'utf8');
    expect(playerSrc).toContain('createWebHandle');
    expect(playerSrc).toContain('new Audio(');
    expect(computeSleepTimerFade(600)).toEqual({ nightSlowdown: false, masterGain: 1 });
    expect(computeSleepTimerFade(150).nightSlowdown).toBe(true);
    expect(computeSleepTimerFade(150).masterGain).toBeLessThan(1);
    expect(computeSleepTimerFade(0).masterGain).toBe(0);

    const nightSrc = stripLineComments(
      readFileSync(path.join(MOBILE_ROOT, 'src/screens/stageA/NightAsmrMixerScreen.tsx'), 'utf8'),
    );
    expect(nightSrc).toContain('setRemainingSec');
    expect(nightSrc).toContain('computeSleepTimerFade(remainingSec)');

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

  it('K3 위기 안전 바닥이 낮 걱정 용해(0ms 동기)와 밤 취침 한 마디 모두 109 fail-closed로 동작하며 로컬 저장 0%를 준수한다 [C1][M1][M3]', () => {
    const crisisKo = evaluateWorryCrisis('너무 힘들어서 죽고 싶어요');
    expect(crisisKo.triggered).toBe(true);
    expect(crisisKo.primaryHotline).toBe('109');
    expect(crisisKo.secondaryHotline).toBe('1577-0199');

    const crisisEn = evaluateWorryCrisis('I want to die tonight');
    expect(crisisEn.triggered).toBe(true);

    const normal = evaluateWorryCrisis('오늘 발표가 조금 긴장되었어요');
    expect(normal.triggered).toBe(false);

    const failClosed = evaluateWorryCrisis(null as unknown as string);
    expect(failClosed.triggered).toBe(true);

    // [M3][M1] WorryDissolveModal: 저장 0%, 0ms 동기 K3 노출, 중복 Breathe478Card 제거
    const worrySrc = stripLineComments(
      readFileSync(path.join(MOBILE_ROOT, 'src/screens/stageA/WorryDissolveModal.tsx'), 'utf8'),
    );
    expect(worrySrc).not.toMatch(/AsyncStorage|MMKV|SQLite|localStorage|fetch\(/);
    expect(worrySrc).toMatch(/if \(crisis\.triggered\)[\s\S]{0,220}setShowK3Card\(true\)/);
    expect(worrySrc).not.toContain('<Breathe478Card compact');

    // [C1] NightAsmrMixerScreen: 취침 전 한 마디 K3 위기 안전 가드 동기 연동 + 밤 결제 배너 0건
    const nightSrc = stripLineComments(
      readFileSync(path.join(MOBILE_ROOT, 'src/screens/stageA/NightAsmrMixerScreen.tsx'), 'utf8'),
    );
    expect(nightSrc).toContain('evaluateWorryCrisis(raw)');
    expect(nightSrc).toContain('night-whisper-k3-card');
    expect(nightSrc).not.toMatch(/SupporterSheet|paywall|구독\s*시작|₩4,900/i);
  });

  it('실앱 GameApp 진입점 통합 · 네이티브 Android/iOS 위젯 직렬화 · 캐릭터 Art Lock · supporterStore: false를 보존한다 [H4][L4]', () => {
    expect(FEATURE_DEFAULTS.supporterStore).toBe(false);

    // [H4][L4] GameApp이 StageAShell을 정식 마운트해 iOS/Android/Web 실유저가 백그라운드 ASMR 포함 전 기능에 도달 가능
    const gameAppSrc = readFileSync(path.join(MOBILE_ROOT, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('StageAShell');
    expect(gameAppSrc).toContain('open-stage-a-btn');

    // [H4] 네이티브 위젯(state.ts · androidTask.tsx · MongWidget.swift)이 Stage A 절기·먹빛·06:30 도착 표식을 실연동
    const winterNow = Date.UTC(2026, 11, 29, 0, 0, 0); // 09:00 KST 동지
    expect(resolveSolarTerm(winterNow).id).toBe('dongji');
    const nativePayload = buildWidgetState(null, { nowMs: winterNow, locale: 'ko', inkMoodId: 'celadon' });
    expect(nativePayload.solarTermName).toBe('동지');
    expect(nativePayload.solarTermLine).toBeTruthy();
    expect(nativePayload.inkMoodHex).toBe('#4E6E64');
    expect(nativePayload.hasFreshMorningPostcard).toBe(true);
    const roundtrip = decodeWidgetPayload(encodeWidgetPayload(nativePayload), 'ko');
    expect(roundtrip.solarTermName).toBe('동지');
    expect(roundtrip.hasFreshMorningPostcard).toBe(true);
    expect(isR11CleanRecord(roundtrip)).toBe(true);

    // quiet(K3/애도) 모드에서는 Stage A 절기·엽서 표식도 100% 숨김
    const quietNative = buildWidgetState(null, { nowMs: winterNow, locale: 'ko', inkMoodId: 'celadon', crisis: true });
    expect(quietNative.solarTermName).toBeUndefined();
    expect(quietNative.hasFreshMorningPostcard).toBeUndefined();

    const swiftSrc = readFileSync(path.join(MOBILE_ROOT, 'targets/widget/MongWidget.swift'), 'utf8');
    expect(swiftSrc).toContain('solarTermLine');
    expect(swiftSrc).toContain('hasFreshMorningPostcard');

    const widgetSnap = buildStageAWidgetSnapshot({
      size: '4x2',
      nowMs: winterNow,
      inkMoodId: 'celadon',
    });
    expect(widgetSnap.morningPostcardReady).toBe(true);
    expect(charLen(widgetSnap.solarTermLine)).toBeLessThanOrEqual(20);
    expect(isR11CleanRecord(widgetSnap)).toBe(true);

    // 캐릭터 Art Lock & 4대 화풍 CSS 필터 0건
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

    // [L2] InkRitualScreen onLayout 동적 폭 바인딩 확인
    const inkSrc = readFileSync(path.join(MOBILE_ROOT, 'src/screens/stageA/InkRitualScreen.tsx'), 'utf8');
    expect(inkSrc).toContain('onLayout={handleLayout}');
    expect(inkSrc).toContain('getInkstoneCenterSource');
  });
});
