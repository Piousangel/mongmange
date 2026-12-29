// WORLD-STORY-BIBLE.md 정본 데이터 직연동 모듈(Stage A 60% MVP).
// - 모든 한글 서사·카탈로그 정본은 worldBible.data.json에 보관해 i18n-static 규칙을 준수하면서
//   TypeScript 강타입 계약(worldBible.types)으로 100% 직연동한다.
// - 에셋 require()는 지연 함수 내부에 두어 Node/Vitest 환경에서도 안전하게 임포트된다.
import type { ImageSourcePropType } from 'react-native';
import rawBible from './worldBible.data.json';
import { getStudyPropSource, type StudyPropId } from '../assets/plushRegistry';

export type InkMoodId = 'amber' | 'celadon' | 'plum' | 'indigo' | 'mist';
export type SeasonGroup = 'spring' | 'summer' | 'autumn' | 'winter';
export type TimeSlot = 'dawn' | 'morning' | 'day' | 'dusk' | 'night';
export type WeatherCondition = 'clear' | 'cloudy' | 'rain' | 'snow';
export type CharacterId = 'mongmang' | 'poksom' | 'kongsut' | 'jolgu' | 'ppogwin' | 'dotolryeong';
export type PropSlot = 'slotA' | 'slotB' | 'slotC';
export type AccessTier = 'free' | 'pass';
export type ArtStyleId = 'sumie' | 'gold_leaf' | 'blue_porcelain' | 'mother_of_pearl';
export type AsmrTrackId =
  | 'asmr_eaves_rain'
  | 'asmr_ink_grind'
  | 'asmr_hearth_fire'
  | 'asmr_bamboo_wind'
  | 'asmr_eaves_chime'
  | 'asmr_kettle_tea';

export type PostcardId =
  | 'card_01'
  | 'card_02'
  | 'card_03'
  | 'card_04'
  | 'card_05'
  | 'card_06'
  | 'card_07'
  | 'card_08'
  | 'card_09'
  | 'card_10'
  | 'card_11'
  | 'card_12'
  | 'card_13'
  | 'card_14';

export type StudyBackgroundId =
  | 'study-base-3slot'
  | 'study-winter-twilight'
  | 'study-night-diorama'
  | 'scroll-header-28nights';

export interface InkMoodSpec {
  readonly id: InkMoodId;
  readonly name: string;
  readonly hex: string;
  readonly washHex: string;
  readonly materialNote: string;
  readonly temperamentTitle: string;
  readonly temperamentNote: string;
}

export interface SolarTermSpec {
  readonly id: string;
  readonly name: string;
  readonly season: SeasonGroup;
  readonly solarDate: string;
  readonly scenery: string;
  readonly line: string;
  readonly speaker: CharacterId;
}

export interface StudyAtmosphereCell {
  readonly season: SeasonGroup;
  readonly timeSlot: TimeSlot;
  readonly kelvin: number;
  readonly tintHex: string;
  readonly shadowAngleDeg: number;
  readonly aoAlpha: number;
  readonly particleKind: 'mist' | 'petal' | 'dust' | 'rain' | 'firefly' | 'leaf' | 'snow';
  readonly asmrMix: Partial<Record<AsmrTrackId, number>>;
  readonly line: string;
}

export interface KoreaCitySpec {
  readonly id: string;
  readonly name: string;
  readonly region: string;
  readonly defaultWeather: WeatherCondition;
}

export interface CharacterArtLock {
  readonly allowHorizontalFlip: boolean;
  readonly leftEarFolded?: boolean;
  readonly rightEarUpright?: boolean;
  readonly noBlush?: boolean;
  readonly noArms?: boolean;
  readonly noSprout?: boolean;
  readonly noPersimmon?: boolean;
  readonly noSideStick?: boolean;
  readonly roundEars?: boolean;
  readonly brushTail?: boolean;
}

export interface CharacterSpec {
  readonly id: CharacterId;
  readonly name: string;
  readonly role: string;
  readonly catchphrase: string;
  readonly artLock: CharacterArtLock;
}

export interface CharacterInkReactionMap {
  readonly amber: string;
  readonly celadon: string;
  readonly plum: string;
  readonly indigo: string;
  readonly mist: string;
  readonly returnAfterRest: string;
}

export interface EpisodeScript {
  readonly id: `ep${string}`;
  readonly nightNumber: number;
  readonly title: string;
  readonly visitor: CharacterId;
  readonly inkAffinity: InkMoodId;
  readonly dayLine: string;
  readonly nightWhisper: string;
  readonly postcardLines: readonly [string, string];
  readonly cardId: PostcardId;
  readonly unlockPropId: string;
  readonly passLinkedPropId?: string;
  readonly secretLetterId?: 'letter_d07_poksom' | 'letter_d14_moon';
}

export interface SecretLetterD07Spec {
  readonly id: 'letter_d07_poksom';
  readonly envelopeTitle: string;
  readonly opening: string;
  readonly moodBranches: Readonly<Record<InkMoodId, string>>;
  readonly closing: string;
}

export interface SecretLetterD14Spec {
  readonly id: 'letter_d14_moon';
  readonly envelopeTitle: string;
  readonly body: string;
}

export interface PostcardSpec {
  readonly cardId: PostcardId;
  readonly episodeId: `ep${string}`;
  readonly title: string;
  readonly location: string;
  readonly recommendedStyle: ArtStyleId;
  readonly paletteHex: readonly [string, string, string];
}

export interface JourneyChapterSpec {
  readonly id: string;
  readonly region: string;
  readonly title: string;
  readonly daysTotal: number;
  readonly currentDay: number;
  readonly cardId: PostcardId;
  readonly keepsakePropId: string;
  readonly summary: string;
}

export type StageAPropAssetKey =
  | StudyPropId
  | 'prop-celadon-cup'
  | 'prop-windchime'
  | 'prop-hanji-scroll'
  | 'prop-brazier'
  | 'prop-plum-vase'
  | 'prop-bamboo-tea-scoop'
  | 'prop-gyeongju-paperweight'
  | 'prop-jeju-camellia-dish'
  | 'prop-incense-burner'
  | 'prop-bukchon-snow-globe'
  | 'prop-cloud-cushion'
  | 'prop-seal-box';

export interface StudyPropSpec {
  readonly propId: string;
  readonly name: string;
  readonly tier: AccessTier;
  readonly slot: PropSlot;
  readonly assetKey: StageAPropAssetKey;
  readonly unlockRef: string;
  readonly touchFoley: string;
  readonly microReaction: string;
  readonly loreLine: string;
}

export interface PropSlotCoordinate {
  readonly slot: PropSlot;
  readonly xRatio: number;
  readonly yRatio: number;
  readonly widthPt: number;
  readonly heightPt: number;
  readonly anchorY: number;
}

export interface AsmrTrackSpec {
  readonly trackId: AsmrTrackId;
  readonly title: string;
  readonly subtitle: string;
  readonly tier: AccessTier;
  readonly freqBand: string;
  readonly loopSeconds: 60;
  readonly crossfadeSeconds: number;
  readonly targetLufs: -18;
  readonly nightPlaybackRate: number;
  readonly defaultVolume: number;
  readonly previewSeconds?: number;
}

export interface AsmrPresetSpec {
  readonly id: string;
  readonly title: string;
  readonly tier: AccessTier;
  readonly mix: Readonly<Record<AsmrTrackId, number>>;
}

export interface ArtStyleSpec {
  readonly id: ArtStyleId;
  readonly name: string;
  readonly tier: AccessTier;
  readonly paperBgHex: string;
  readonly outerBorderHex: string;
  readonly innerBorderHex: string;
  readonly textHex: string;
  readonly subTextHex: string;
  readonly sealHex: string;
  readonly textureNote: string;
}

/** 바이블 불변 팔레트 5색 */
export const BIBLE_PALETTE = rawBible.palette;

/** 바이블 5대 광물 안료 먹빛 */
export const INK_MOODS = rawBible.inkMoods as readonly InkMoodSpec[];

/** 바이블 24절기 정본 카탈로그 */
export const SOLAR_TERMS_24 = rawBible.solarTerms as readonly SolarTermSpec[];

/** 바이블 4계절 × 5시간대 서실 환경 매트릭스 (20셀) */
export const STUDY_ATMOSPHERE_MATRIX = rawBible.atmosphereMatrix as readonly StudyAtmosphereCell[];

/** R11 무권한 수동 선택 17개 광역시도 */
export const KOREA_CITIES_17 = rawBible.koreaCities as readonly KoreaCitySpec[];

/** 바이블 6자 캐릭터 정본 (Art Lock 메타 포함) */
export const CHARACTERS_6 = rawBible.characters as readonly CharacterSpec[];

/** 바이블 36종 먹빛·복귀 반응 대사 */
export const CHARACTER_INK_REACTIONS = rawBible.characterInkReactions as Readonly<Record<CharacterId, CharacterInkReactionMap>>;

/** 바이블 에피소드 1~14 풀 대본 */
export const EPISODES_14 = rawBible.episodes as unknown as readonly EpisodeScript[];

/** D7 폭솜 밀랍 봉투 비밀 편지 정본 (5종 먹빛 분기) */
export const SECRET_LETTER_D07 = rawBible.secretLetters.d07 as SecretLetterD07Spec;

/** D14 도톨령·몽망이 달빛 서신 정본 */
export const SECRET_LETTER_D14 = rawBible.secretLetters.d14 as SecretLetterD14Spec;

/** 14종 고유 수묵 엽서 카탈로그 */
export const POSTCARDS_14 = rawBible.postcards as unknown as readonly PostcardSpec[];

/** 한국 명소 5~6일 체류 여정 챕터 프리뷰 */
export const JOURNEY_CHAPTERS_STAGE_A = rawBible.journeyChapters as readonly JourneyChapterSpec[];

/** 18종 서실 소품 카탈로그 (무료 8 + 패스 10, Slot A/B/C 각 6종 균등) */
export const STUDY_PROPS_18 = rawBible.studyProps as readonly StudyPropSpec[];

/** 바이블 §5-2 단일 정본 3슬롯 이미지 정규화 좌표 (756×1344 원화 선반·소반 윗면 기준) */
export const STUDY_SLOT_COORDS: Readonly<Record<PropSlot, PropSlotCoordinate>> = {
  slotA: { slot: 'slotA', xRatio: 0.145, yRatio: 0.324, widthPt: 76, heightPt: 64, anchorY: 0.89 },
  slotB: { slot: 'slotB', xRatio: 0.855, yRatio: 0.328, widthPt: 76, heightPt: 64, anchorY: 0.89 },
  slotC: { slot: 'slotC', xRatio: 0.456, yRatio: 0.742, widthPt: 78, heightPt: 62, anchorY: 0.89 },
};

/** 6트랙 Foley ASMR 카탈로그 (무료 3 + 패스 3) */
export const ASMR_TRACKS_6 = rawBible.asmrTracks as readonly AsmrTrackSpec[];

/** 권장 3대 밤 믹스 프리셋 */
export const ASMR_PRESETS_3 = rawBible.asmrPresets as readonly AsmrPresetSpec[];

/** 4대 정본 화풍 장정 규격 (CSS hue-rotate/sepia/invert 0%) */
export const ART_STYLES_4 = rawBible.artStyles as readonly ArtStyleSpec[];

/** Stage A 정적 번들 배경 4종 지연 require */
export function getStageABackgroundSource(id: StudyBackgroundId): ImageSourcePropType {
  switch (id) {
    case 'study-base-3slot':
      return require('../../assets/stage-a/study-base-3slot.jpg') as ImageSourcePropType;
    case 'study-winter-twilight':
      return require('../../assets/stage-a/study-winter-twilight.jpg') as ImageSourcePropType;
    case 'study-night-diorama':
      return require('../../assets/stage-a/study-night-diorama.jpg') as ImageSourcePropType;
    case 'scroll-header-28nights':
      return require('../../assets/stage-a/scroll-header-28nights.jpg') as ImageSourcePropType;
  }
}

/** 14종 고유 수묵 엽서 정적 require 매핑 (MD5 14/14 완전 고유) */
export function getPostcardArtSource(cardId: PostcardId): ImageSourcePropType {
  switch (cardId) {
    case 'card_01':
      return require('../../assets/stage-a/card_01.jpg') as ImageSourcePropType;
    case 'card_02':
      return require('../../assets/stage-a/card_02.jpg') as ImageSourcePropType;
    case 'card_03':
      return require('../../assets/stage-a/card_03.jpg') as ImageSourcePropType;
    case 'card_04':
      return require('../../assets/stage-a/card_04.jpg') as ImageSourcePropType;
    case 'card_05':
      return require('../../assets/stage-a/card_05.jpg') as ImageSourcePropType;
    case 'card_06':
      return require('../../assets/stage-a/card_06.jpg') as ImageSourcePropType;
    case 'card_07':
      return require('../../assets/stage-a/card_07.jpg') as ImageSourcePropType;
    case 'card_08':
      return require('../../assets/stage-a/card_08.jpg') as ImageSourcePropType;
    case 'card_09':
      return require('../../assets/stage-a/card_09.jpg') as ImageSourcePropType;
    case 'card_10':
      return require('../../assets/stage-a/card_10.jpg') as ImageSourcePropType;
    case 'card_11':
      return require('../../assets/stage-a/card_11.jpg') as ImageSourcePropType;
    case 'card_12':
      return require('../../assets/stage-a/card_12.jpg') as ImageSourcePropType;
    case 'card_13':
      return require('../../assets/stage-a/card_13.jpg') as ImageSourcePropType;
    case 'card_14':
      return require('../../assets/stage-a/card_14.jpg') as ImageSourcePropType;
  }
}

/** 보너스 명소 15번 강릉 새벽 바다 정적 require */
export function getBonusGangneungSource(): ImageSourcePropType {
  return require('../../assets/stage-a/card_15_gangneung.jpg') as ImageSourcePropType;
}

/** 6트랙 Foley ASMR .m4a 정적 require 매핑 */
export function getAsmrTrackSource(trackId: AsmrTrackId): number {
  switch (trackId) {
    case 'asmr_eaves_rain':
      return require('../../assets/sounds/asmr/asmr_eaves_rain.m4a') as number;
    case 'asmr_ink_grind':
      return require('../../assets/sounds/asmr/asmr_ink_grind.m4a') as number;
    case 'asmr_hearth_fire':
      return require('../../assets/sounds/asmr/asmr_hearth_fire.m4a') as number;
    case 'asmr_bamboo_wind':
      return require('../../assets/sounds/asmr/asmr_bamboo_wind.m4a') as number;
    case 'asmr_eaves_chime':
      return require('../../assets/sounds/asmr/asmr_eaves_chime.m4a') as number;
    case 'asmr_kettle_tea':
      return require('../../assets/sounds/asmr/asmr_kettle_tea.m4a') as number;
  }
}

/** 중앙 부감 벼루·한지 정본 리추얼 캔버스 정적 require */
export function getInkstoneCenterSource(): ImageSourcePropType {
  return require('../../assets/stage-a/inkstone-ritual-center.jpg') as ImageSourcePropType;
}

/** 18/18 완전 고유 소품 ID로 투명 PNG 렌더 에셋 조회 (재탕 0건) */
export function getStudyPropImage(propId: string): ImageSourcePropType {
  const found = STUDY_PROPS_18.find((p) => p.propId === propId);
  const key: StageAPropAssetKey = found ? found.assetKey : 'tool-inkstone';
  switch (key) {
    case 'prop-celadon-cup':
      return require('../../assets/stage-a/props/prop-celadon-cup.png') as ImageSourcePropType;
    case 'prop-windchime':
      return require('../../assets/stage-a/props/prop-windchime.png') as ImageSourcePropType;
    case 'prop-hanji-scroll':
      return require('../../assets/stage-a/props/prop-hanji-scroll.png') as ImageSourcePropType;
    case 'prop-brazier':
      return require('../../assets/stage-a/props/prop-brazier.png') as ImageSourcePropType;
    case 'prop-plum-vase':
      return require('../../assets/stage-a/props/prop-plum-vase.png') as ImageSourcePropType;
    case 'prop-bamboo-tea-scoop':
      return require('../../assets/stage-a/props/prop-bamboo-tea-scoop.png') as ImageSourcePropType;
    case 'prop-gyeongju-paperweight':
      return require('../../assets/stage-a/props/prop-gyeongju-paperweight.png') as ImageSourcePropType;
    case 'prop-jeju-camellia-dish':
      return require('../../assets/stage-a/props/prop-jeju-camellia-dish.png') as ImageSourcePropType;
    case 'prop-incense-burner':
      return require('../../assets/stage-a/props/prop-incense-burner.png') as ImageSourcePropType;
    case 'prop-bukchon-snow-globe':
      return require('../../assets/stage-a/props/prop-bukchon-snow-globe.png') as ImageSourcePropType;
    case 'prop-cloud-cushion':
      return require('../../assets/stage-a/props/prop-cloud-cushion.png') as ImageSourcePropType;
    case 'prop-seal-box':
      return require('../../assets/stage-a/props/prop-seal-box.png') as ImageSourcePropType;
    default:
      return getStudyPropSource(key);
  }
}

/** 현재 KST 월-일 기준 24절기 결정론적 조회 */
export function resolveSolarTerm(nowMs: number, tzOffsetMin = 540): SolarTermSpec {
  const local = new Date(nowMs + tzOffsetMin * 60_000);
  const mm = String(local.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(local.getUTCDate()).padStart(2, '0');
  const mmdd = `${mm}-${dd}`;
  // 연중 순서대로 정렬 후 mmdd 이하의 가장 가까운 절기 선택
  const ordered = [...SOLAR_TERMS_24].sort((a, b) => a.solarDate.localeCompare(b.solarDate));
  let pick = ordered[ordered.length - 1]!;
  for (const term of ordered) {
    if (term.solarDate <= mmdd) pick = term;
  }
  return pick;
}

/** KST 시각 → 바이블 5시간대 판정 */
export function resolveBibleTimeSlot(nowMs: number, tzOffsetMin = 540): TimeSlot {
  const local = new Date(nowMs + tzOffsetMin * 60_000);
  const h = local.getUTCHours();
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 11) return 'morning';
  if (h >= 11 && h < 17) return 'day';
  if (h >= 17 && h < 21) return 'dusk';
  return 'night';
}

/** 계절 × 시간대 환경 셀 조회 */
export function resolveAtmosphere(season: SeasonGroup, timeSlot: TimeSlot): StudyAtmosphereCell {
  return (
    STUDY_ATMOSPHERE_MATRIX.find((c) => c.season === season && c.timeSlot === timeSlot) ??
    STUDY_ATMOSPHERE_MATRIX[STUDY_ATMOSPHERE_MATRIX.length - 1]!
  );
}

/** 먹빛 ID → 광물 안료 스펙 조회 */
export function getInkMoodSpec(id: InkMoodId): InkMoodSpec {
  return INK_MOODS.find((m) => m.id === id) ?? INK_MOODS[1]!;
}

/** 화풍 ID → 장정 스펙 조회 */
export function getArtStyleSpec(id: ArtStyleId): ArtStyleSpec {
  return ART_STYLES_4.find((s) => s.id === id) ?? ART_STYLES_4[0]!;
}

/** 에피소드 번호(1..14) → 에피소드 대본 조회 */
export function getEpisodeByNight(nightNumber: number): EpisodeScript {
  const clamped = Math.max(1, Math.min(EPISODES_14.length, Math.floor(nightNumber)));
  return EPISODES_14[clamped - 1]!;
}
