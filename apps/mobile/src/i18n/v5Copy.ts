// v5.0 Centralized Easy Everyday Korean Copy (D-17 i18n externalization, zero obscure Hanja)
// All v5 Korean copy lives inside src/i18n/ so future locale packs (en/ja/...) plug in cleanly.
import { LINK_PAGE_APP_TITLES } from './brand';
import {
  V5_HERO_ID,
  type HanokZoneId,
  type StoryTags,
  type V5CharacterId,
  type V5CompanionId,
  type V5SnackId,
  type WeatherKind,
} from '../v5/types';

const M_KO = LINK_PAGE_APP_TITLES[0]!.slice(0, 3);

export const BANNED_OBSCURE_HANJA_TERMS = [
  '서실',
  '낙관',
  '\u843D\u6B3E',
  '簷雨',
  '溫爐',
  '온로',
  '五友',
  '오우',
  '다과',
] as const;

export const HANOK_LEXICON = {
  // Core replacements from Master Design Section 10
  studyRoom: '사랑방',
  memorySeal: '기억 도장',
  eavesRain: '처마 끝 비',
  winterClear: '겨울 맑음',
  warmHearth: '따뜻한 아궁이',
  fiveFriends: '다섯 친구',
  snacksAndTea: '간식 · 차',
  outingJourney: '나들이 · 여행길',

  // 7-zone Hanok names (everyday Korean)
  zoneGate: '대문과 여행길',
  zoneYard: '처마와 앞마당',
  zoneMaru: '대청마루',
  zoneKitchen: '부엌과 아궁이',
  zoneSarang: '사랑방',
  zoneJars: '장독대와 텃밭',
  zonePond: '뒤뜰과 연못',

  // 5 weather names
  weatherClear: '맑음',
  weatherRain: '비',
  weatherSnow: '눈',
  weatherFog: '안개',
  weatherWind: '바람',

  // Routine & study labels
  routinePlaqueTitle: '오늘의 온기',
  focusTimerTitle: '사랑방 집중 책상',
  audioMixerTitle: '축음기와 날씨 소리',
  hanokKeyTitle: '한옥 온채 열쇠',
  seasonPassTitle: '뭉실단 사계절 패스',

  // UI labels & accessibility copy
  jarsDefaultHint: '옹기 뚜껑 아래 유자청이 천천히 익어 가고 있어요',
  pondDefaultHint: '고요한 연못 수면 위로 대나무 그림자가 흔들려요',
  stepWestA11y: '서쪽 방으로 이동',
  stepWestLabel: '서쪽 방',
  stepEastA11y: '동쪽 방으로 이동',
  stepEastLabel: '동쪽 방',
  keyPreviewCloseA11y: '미리보기 닫기',
  keyPreviewCloseLabel: '다음에 볼게요',
  keyBadgeSuffix: ' · 열쇠',
  passBadgeSuffix: ' · 패스',
  mixerMultiHint: '날씨 소리 여러 개를 함께 섞어 들을 수 있어요',
  mixerSingleHint: '기본 음악 3곡과 날씨 소리 1가지를 들을 수 있어요',
  mixerBgmSectionTitle: '한옥 배경음악',
  mixerBgmStopLabel: '음악 멈추기',
  mixerBgmStopA11y: '배경음악 멈추기',
  mixerWeatherSectionTitle: '날씨 소리 개별 볼륨',
  mixerChannelSectionTitle: '채널 소리 조절',
  floorplanOpenLabel: '평면도',
  floorplanOpenA11y: '7구역 한옥 평면도 열기',
  floorplanTitle: '한옥 온채 평면도',
  floorplanSubtitle: '이동하고 싶은 방을 눌러 바로 건너가 보세요',
  sheetCloseLabel: '닫기',
  sheetCloseA11y: '창 닫기',
  storyModalBadge: '기억 태그 이야기',
  storyNextLabel: '다음 이야기',
  storyMemoryFriendPrefix: '단짝 · ',
  storyMemorySnackPrefix: '간식 · ',
  storyMemoryWeatherPrefix: '날씨 · ',
  actionChipSirutteok: '꿀시루떡',
  actionChipKitchenHearth: '아궁이 굽기',
  actionChipRoutine: '오늘의 온기',
  actionChipStory: '오늘 이야기',
  actionChipPersimmon: '곶감 건조대',
  actionChipGate: '나들이 대문',
  actionChipStudy: '집중 책상',
  actionChipMixer: '축음기 소리',
  kitchenHearthTitle: '아궁이 불 지피기 · 꿀시루떡 굽기',
  kitchenHearthStepA11y: '아궁이 불길 살리기',
  kitchenHearthMoreLabel: '불길 살리기',
  kitchenHearthDoneLabel: '다시 굽기',
  routineNoPunishmentBanner: '하루 놓쳐도 괜찮아요 · 연속 기록 초기화 없음',
  routineCustomHeaderPrefix: '나만의 온기 습관 ',
  gateDepartureTitle: '대문 열고 나들이 출발',
  gateDepartureOpenA11y: '대문 열기',
  gateDepartureActiveLabel: '나들이 중이에요',
  gateDepartureIdleLabel: '대문 살짝 열기',
  sirutteokTitle: '꿀시루떡 나눠 먹기',
  sirutteokStepA11y: '꿀시루떡 한입 주기',
  sirutteokDoneLabel: '다 먹었어요',
  sirutteokMoreLabel: '한입 더 건네기',
  persimmonTitle: '처마 곶감 건조대',
  persimmonRescueA11y: '비 오는 날 곶감 걷어 들이기',
  persimmonRescueLabel: '비 피해 곶감 걷기 (+간식 재료)',
  persimmonDryHint: '맑은 날 2배, 바람 부는 날 1.5배로 천천히 익어요',
  warmthUnitPrefix: '온기 ',
  focusPauseA11y: '집중 잠시 멈추기',
  focusStartA11y: '집중 시작하기',
  focusFinishA11y: '집중 마치기',
  focusCreditLabel: '온기 적립',
  petWhisper: '따뜻한 손길에 기분이 좋아졌어요.',
  brushWhisper: '고운 털결을 천천히 빗어 주었어요.',
  sirutteokDoneWhisper: '꿀시루떡을 맛있게 나눠 먹었어요.',
  gateDepartedWhisper: '나무 대문을 열고 즐거운 나들이를 떠났어요.',
  kitchenSnackWhisper: '따뜻한 아궁이 옆에서 간식을 나눴어요.',
  focusAwayCaption: `${M_KO}가 나들이 간 사이 졸구가 곁에서 책을 읽고 있어요`,
  focusHomeCaption: `${M_KO}와 졸구가 사랑방 책상 곁을 함께 지켜요`,
  persimmonRescuedToday: '오늘 비 피해 곶감을 안전히 걷어 두었어요',
  focusWaitHint: '집중 시간이 모두 채워지면 온기가 자동으로 쌓여요',
  routineCustomPlaceholder: '나만의 온기 습관 (최대 3개)',
  routineCustomAddLabel: '추가',
  routineCustomAddA11y: '커스텀 습관 추가하기',
  weatherDialLabel: '날씨 미리보기',
  weatherDialAutoLabel: '실제 날씨',
  storyAdvanceLabel: '오늘 이야기 보기',
  storyAdvanceA11y: '오늘의 한옥 이야기 펼치기',
  channelBgmLabel: '배경음악',
  channelWeatherLabel: '날씨 소리',
  channelSfxLabel: '효과음',
  channelHapticsLabel: '진동',
  channelMutedLabel: '꺼짐',
  channelOnLabel: '켜짐',
  v5HanokEntryLabel: '한옥 온채',
  v5HanokEntryA11y: '7구역 한옥 온채로 들어가기',
  v5BackToClassicLabel: '돌아가기',
  v5BackToClassicA11y: '이전 화면으로 돌아가기',
  outingPostcardHeading: '대문 나들이 엽서',
} as const;

export const LEGACY_TERM_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/처마의\s*비\s*[·]\s*簷雨/g, HANOK_LEXICON.eavesRain],
  [/簷雨/g, HANOK_LEXICON.eavesRain],
  [/소한\s*[·]\s*맑음/g, HANOK_LEXICON.winterClear],
  [/溫爐/g, HANOK_LEXICON.warmHearth],
  [/온로/g, HANOK_LEXICON.warmHearth],
  [/五友/g, HANOK_LEXICON.fiveFriends],
  [/오우/g, HANOK_LEXICON.fiveFriends],
  [/\u843D\u6B3E/g, HANOK_LEXICON.memorySeal],
  [/낙관/g, HANOK_LEXICON.memorySeal],
  [/서실/g, HANOK_LEXICON.studyRoom],
  [/다과/g, HANOK_LEXICON.snacksAndTea],
  [/보자기\s*여정/g, HANOK_LEXICON.outingJourney],
];

export function hasKoreanBatchim(word: string): boolean {
  const trimmed = word.trim();
  if (!trimmed) return false;
  const code = trimmed.charCodeAt(trimmed.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

export function withKoreanParticle(
  word: string,
  withBatchim: string,
  withoutBatchim: string,
): string {
  return `${word}${hasKoreanBatchim(word) ? withBatchim : withoutBatchim}`;
}

export function formatKeyPreviewDescription(zoneLabelKo: string): string {
  return `${withKoreanParticle(zoneLabelKo, '은', '는')} ₩4,900 한옥 온채 열쇠로 평생 열어 둘 수 있어요.`;
}

export function formatZoneFloorplanA11y(zoneLabelKo: string, unlocked: boolean): string {
  return unlocked ? zoneLabelKo : `${zoneLabelKo}${HANOK_LEXICON.keyBadgeSuffix}`;
}

export function formatZoneDefaultWhisper(zoneLabelKo: string): string {
  return `${zoneLabelKo}에 따뜻한 공기가 머물러요.`;
}

export function formatFocusCompletedWhisper(minutes: number): string {
  return `${minutes}분 집중을 마쳐 한옥 온기가 쌓였어요.`;
}

export function formatPetA11yLabel(characterLabelKo: string): string {
  return `${characterLabelKo} 쓰다듬기`;
}

export function formatStemA11yLabel(stemLabelKo: string): string {
  return `${stemLabelKo} 소리`;
}

export function formatMinuteLabel(minutes: number): string {
  return `${minutes}분`;
}

export function formatFocusPresetA11y(minutes: number): string {
  return `${minutes}분 집중`;
}

export function formatFocusToggleLabel(minutes: number, running: boolean): string {
  return running ? `${minutes}분 집중 중` : `${minutes}분 시작`;
}

export function formatChannelMuteA11y(channelLabelKo: string, muted: boolean): string {
  return `${channelLabelKo} ${muted ? '켜기' : '끄기'}`;
}

export function formatWeatherDialA11y(weatherLabelKo: string): string {
  return `${weatherLabelKo} 날씨 미리보기`;
}

export function formatStoryDayHeading(day: number, titleKo: string): string {
  return `${day}일차 · ${titleKo}`;
}

export const V5_SKU_DISPLAY_NAMES_KO = {
  hanok_key_lifetime: '한옥 온채 열쇠',
  season_pass_monthly: '뭉실단 사계절 패스 (월)',
  season_pass_annual: '뭉실단 사계절 패스 (연)',
  cosmetic_micro_tier1: '계절 꾸미기 소품',
  special_ticket_consumable: '특별 여행 기차표',
} as const;

export const V5_ZONE_COPY_KO: Readonly<
  Record<HanokZoneId, { readonly shortLabelKo: string; readonly themeKo: string }>
> = {
  gate: { shortLabelKo: '대문', themeKo: '설렘과 모험' },
  yard: { shortLabelKo: '마당', themeKo: '계절과 기다림' },
  maru: { shortLabelKo: '마루', themeKo: '온기와 교감' },
  kitchen: { shortLabelKo: '부엌', themeKo: '불꽃과 손맛 조리' },
  sarang: { shortLabelKo: '사랑방', themeKo: '음악과 집중 기록' },
  jars: { shortLabelKo: '장독대', themeKo: '시간과 숙성 수집' },
  pond: { shortLabelKo: '뒤뜰', themeKo: '신비와 희귀 만남' },
};

export const V5_CHARACTER_NAMES_KO: Readonly<Record<V5CharacterId, string>> = {
  [V5_HERO_ID]: M_KO,
  poksom: '폭솜',
  jolgu: '졸구',
  ppogwin: '뽀귄',
  dotolryeong: '도톨령',
  bobusang: '계절 보부상',
};

export const V5_COMPANION_NAMES_KO: Readonly<Record<V5CompanionId, string>> = {
  poksom: '폭솜',
  jolgu: '졸구',
  ppogwin: '뽀귄',
  dotolryeong: '도톨령',
};

export const V5_SNACK_NAMES_KO: Readonly<Record<V5SnackId, string>> = {
  honey_sirutteok: '꿀시루떡',
  yuja_tea: '유자차',
  roasted_sweet_potato: '군고구마',
  gotgam: '곶감',
};

export const V5_WEATHER_MOODS_KO: Readonly<Record<WeatherKind, string>> = {
  clear: '햇살 맑은 날',
  rain: '처마 끝 비 내리는 날',
  snow: '눈이 소복이 쌓인 날',
  fog: '물안개 흐르는 저녁',
  wind: '솔바람 부는 날',
};

export const V5_SIRUTTEOK_CAPTIONS_KO = {
  0: '놋접시에 따뜻한 꿀시루떡을 놓았어요',
  1: `${M_KO}가 앞발을 들썩이며 다가와요`,
  2: '오물오물 꿀시루떡이 한입씩 줄어들어요',
  3: '배를 톡톡 두드리며 포근히 웃어요',
  done: '달콤한 간식을 맛있게 먹었어요',
} as const;

export const V5_KITCHEN_HEARTH_CAPTIONS_KO = {
  0: '아궁이 장작에 불을 지펴 시루를 데워요',
  1: '폭솜이 반죽 위에 달콤한 꿀을 고르게 발라요',
  2: '모락모락 김이 오르며 시루떡이 노릇하게 익어가요',
  3: '따뜻하게 구워진 꿀시루떡을 접시에 담아냈어요',
  done: '방금 구운 꿀시루떡이 완성되었어요',
} as const;

export const V5_GATE_CAPTIONS_KO = {
  0: '나들이 보자기를 단단히 묶고 있어요',
  1: '대문 앞으로 천천히 걸어가요',
  2: '나무 대문 두 짝이 끼익 안쪽으로 열려요',
  3: '손을 흔들고 길 위로 나들이를 떠났어요',
} as const;

export const V5_PERSIMMON_STAGE_LABELS_KO = {
  1: '주황 생감',
  2: '반건 곶감',
  3: '쫀득 곶감',
  4: '분 핀 완성 곶감',
} as const;

export const V5_BGM_TITLES_KO = {
  bgm_01_daecheong_morning: '대청마루 아침 햇살',
  bgm_02_eaves_rain_tea: '처마 끝 빗소리와 유자차',
  bgm_03_sarangbang_focus: '사랑방 등불 집중 시간',
  bgm_04_agungi_winter_hearth: '겨울 아궁이 온돌 밤',
  bgm_05_backyard_bamboo: '뒤뜰 대나무 바람과 연못',
  bgm_06_moonlight_feast: '달빛 한옥의 밤',
} as const;

export const V5_FIXED_ROUTINE_LABELS_KO = {
  drink_water: '물 한 잔 마시기',
  open_window: '창문 열어 환기하기',
  short_walk: '잠깐 바깥 바람 쐬기',
  mind_line: '마음 한 줄 남기기',
} as const;

export const V5_PHASE2_SEALS_COPY_KO = {
  seal_13_hotteok_steam: {
    titleKo: '호떡 김',
    motifKo: '김이 모락모락 오르는 따뜻한 호떡',
    albumLineKo: `따끈한 호떡 김이 모락모락 오르자, 눈 내리는 마루 끝에서 ${M_KO}랑 도톨령이 나란히 고소한 향기를 나눠 맡았어.`,
  },
  seal_14_velvet_ribbon: {
    titleKo: '매듭 리본',
    motifKo: '왼쪽 귀가 접힌 토끼 실루엣과 리본 매듭',
    albumLineKo: '달콤한 알맹이보다 포근히 감긴 폭솜이 더 좋았나 봐. 리본 매듭 풀릴 때까지 마루가 고소한 냄새로 가득했어.',
  },
  seal_15_chestnut_acorn: {
    titleKo: '밤색 도토리',
    motifKo: '벚꽃잎 두 장이 감싸고 있는 밤색 손뜨개 도토리 모자',
    albumLineKo: '도톨령 모자에서 꽃잎이랑 쪽지가 우르르 쏟아졌는데도, 졸구는 눈도 안 뜨고 꽃잎 이불 덮고 그대로 잠들었어.',
  },
  seal_16_warm_teacup: {
    titleKo: '따끈한 찻잔',
    motifKo: '물결 김이 피어오르는 둥근 찻잔',
    albumLineKo: '김 모락모락 나는 찻잔 옆 한 뼘 자리를 두고 슬쩍슬쩍 밀어내더니, 결국 볼을 맞대고 나란히 녹아 버렸네.',
  },
  seal_17_cozy_blanket_hill: {
    titleKo: '포근한 이불산',
    motifKo: '초승달 아래 둥근 이불 언덕 속 잠든 친구',
    albumLineKo: '아침 종소리가 울려도 이불 언덕이 너무 무거웠나 봐. 깨우러 갔던 폭솜까지 쏙 들어가서 귀 끝만 빼꼼 나왔어.',
  },
  seal_18_five_star_tangerine: {
    titleKo: '다섯 별 귤탑',
    motifKo: '작은 별 아래 차곡차곡 쌓인 다섯 개의 귤탑',
    albumLineKo: '작은 재채기 한 번에 다섯 친구가 떼구르르 굴렀는데, 맨 위 귤 하나만 도톨령 모자에 쏙 들어갔지 뭐야. 서른 날의 웃음이 한가득이야.',
  },
} as const;

export const V5_PHASE2_POSTCARDS_COPY_KO = {
  postcard_day10_ondol_hotteok: {
    titleKo: '겨울 마루 호떡 나들이',
    captionKo: `눈 내리는 겨울 대청마루 끝에서 따끈한 호떡을 사이에 둔 ${M_KO}와 도톨령`,
  },
  postcard_day14_velvet_ribbon_gate: {
    titleKo: '벨벳 리본 달콤 나들이',
    captionKo: `눈 쌓인 돌담길 대문 앞에서 리본 보자기를 멘 폭솜과 나란히 걷는 ${M_KO}`,
  },
  postcard_day18_spring_cherry_wall: {
    titleKo: '봄 벚꽃 담장 나들이',
    captionKo: '벚꽃잎이 흩날리는 한옥 흙담길에서 코끝에 꽃잎을 얹은 졸구와 도톨령',
  },
  postcard_day30_moonlight_banquet: {
    titleKo: '서른 날 달빛 잔치',
    captionKo: '보름달과 한지등 아래 다섯 친구가 귤 바구니를 둘러싸고 모인 서른 날의 잔치',
  },
} as const;

export const V5_DEFERRED_POSTCARDS_COPY_KO = {
  postcard_day21_yuja_tea_warmth: {
    titleKo: '유자차 온기 나들이',
    fallbackCaptionKo: '따끈한 찻잔 기억 도장이 먼저 도착했어요. 나들이 엽서는 다음 이야기에서 이어서 열려요.',
  },
  postcard_day25_mist_pond_morning: {
    titleKo: '안개 아침 연못 나들이',
    fallbackCaptionKo: '포근한 이불산 기억 도장이 먼저 도착했어요. 나들이 엽서는 다음 이야기에서 이어서 열려요.',
  },
} as const;

export interface V5StoryBeatCopy {
  readonly day: number;
  readonly act: 1 | 2 | 3 | 4;
  readonly zone: HanokZoneId;
  readonly speaker: V5CharacterId;
  readonly titleKo: string;
  readonly buildBodyKo: (tags: StoryTags) => string;
}

function staticStoryCopy(
  day: number,
  act: 1 | 2 | 3 | 4,
  zone: HanokZoneId,
  speaker: V5CharacterId,
  titleKo: string,
  bodyKo: string,
): V5StoryBeatCopy {
  return { day, act, zone, speaker, titleKo, buildBodyKo: () => bodyKo };
}

export const V5_STORY_BEATS_COPY: readonly V5StoryBeatCopy[] = [
  staticStoryCopy(1, 1, 'maru', V5_HERO_ID, '첫 등불이 켜진 마루', `오래 잠들어 있던 대청마루에 따뜻한 한지 등불이 켜졌어요.\n${M_KO}가 천천히 기지개를 켜며 반가워해요.`),
  staticStoryCopy(2, 1, 'kitchen', 'poksom', '폭솜의 첫 꿀시루떡', '부엌 아궁이에서 달큰한 꿀시루떡 김이 모락모락 올라와요. 폭솜이 접시를 건네며 한입 맛보래요.'),
  staticStoryCopy(3, 1, 'yard', 'dotolryeong', '처마 아래 첫 곶감줄', '밤색 도토리 모자를 쓴 도톨령이 처마에 주황 감을 매달았어요. 햇살과 바람이 감을 천천히 익혀 줄 거예요.'),
  staticStoryCopy(4, 1, 'yard', 'dotolryeong', '비 오는 날의 작은 소동', '처마 끝에서 빗방울이 떨어지자 도톨령이 바구니를 들고 서둘렀어요. 곶감을 걷어 두면 달콤한 재료가 남아요.'),
  staticStoryCopy(5, 1, 'gate', V5_HERO_ID, '대문 밖 첫 나들이', '나무 대문이 끼익 열리며 바깥 골목의 바람이 들어와요. 보자기를 챙겨 첫 나들이를 떠나 볼까요.'),
  staticStoryCopy(6, 1, 'maru', V5_HERO_ID, '기둥에 건 오늘의 온기', '대청마루 기둥에 나무 명패를 걸어 두었어요. 물 한 잔과 환기처럼 작은 하루 온기를 남겨 보세요.'),
  {
    day: 7,
    act: 1,
    zone: 'maru',
    speaker: V5_HERO_ID,
    titleKo: '일곱째 날의 작은 잔치',
    buildBodyKo: (tags) =>
      `${withKoreanParticle(V5_COMPANION_NAMES_KO[tags.closestFriend], '이', '가')} ${withKoreanParticle(V5_SNACK_NAMES_KO[tags.favoriteSnack], '을', '를')} 들고 대청마루에 둘러앉았어요.\n첫 일주일의 온기가 한옥 가득 퍼져요.`,
  },
  staticStoryCopy(8, 2, 'sarang', 'jolgu', '먼지 털어낸 사랑방 축음기', '졸구가 사랑방 구석에서 낡은 축음기를 꺼내 바늘을 얹었어요. 잔잔한 음악과 함께 오래된 편지 한 귀퉁이가 떨어졌어요.'),
  staticStoryCopy(9, 2, 'sarang', 'jolgu', '첫 번째 편지 조각', '집중 책상 위 모래시계가 다 흐르자 첫 번째 편지 조각이 맞춰졌어요. 이 한옥이 예전엔 다섯 친구의 아지트였대요.'),
  {
    day: 10,
    act: 2,
    zone: 'sarang',
    speaker: 'jolgu',
    titleKo: '두 번째 편지와 좋아하는 간식',
    buildBodyKo: (tags) =>
      `${withKoreanParticle(V5_COMPANION_NAMES_KO[tags.closestFriend], '이', '가')} 챙겨 온 ${V5_SNACK_NAMES_KO[tags.favoriteSnack]} 향기 사이로 두 번째 편지가 열렸어요.\n${V5_WEATHER_MOODS_KO[tags.favoriteWeather]}에 다시 모이자는 약속이 적혀 있어요.`,
  },
  staticStoryCopy(11, 2, 'kitchen', 'poksom', '아궁이 불꽃과 옛 주전자', '폭솜이 아궁이에 장작을 넣다 낡은 주전자 밑에서 작은 열쇠 무늬를 찾았어요. 따뜻한 차 한 잔과 함께 기억이 더 선명해져요.'),
  staticStoryCopy(12, 2, 'sarang', 'jolgu', '세 번째 편지 조각', '사랑방 이야기책 갈피에서 세 번째 편지 조각이 나왔어요. 다섯 친구가 함께 심은 유자나무 이야기가 담겨 있어요.'),
  staticStoryCopy(13, 2, 'gate', 'jolgu', '우체부 졸구의 짧은 산책', '졸구가 대문 앞 우편함에서 마지막 편지의 실마리를 주워 왔어요. 내일이면 사랑방 편지가 모두 이어질 거예요.'),
  staticStoryCopy(14, 2, 'sarang', 'jolgu', '완성된 네 조각의 편지', '네 조각의 편지가 한 장으로 맞춰지며 사랑방 등불이 환해졌어요. 장독대 쪽에 숨겨 둔 시간의 항아리를 열어 보래요.'),
  staticStoryCopy(15, 3, 'jars', 'ppogwin', '장독대 뚜껑을 여는 날', '뽀귄이 옹기 뚜껑을 톡 열자 상큼한 유자 향이 마당으로 번졌어요. 오래 기다린 시간만큼 깊은 맛이 깃들어 있어요.'),
  staticStoryCopy(16, 3, 'jars', 'ppogwin', '유자나무에 물 주는 오후', '뽀귄과 함께 마당 한쪽 유자나무에 맑은 물을 주었어요. 잎사귀 끝에서 작은 물방울이 반짝여요.'),
  staticStoryCopy(17, 3, 'yard', 'dotolryeong', '하얀 분이 핀 곶감', '처마 아래 매달아 둔 감에 마침내 고운 하얀 분이 피었어요. 도톨령이 조심스레 바구니에 담아 부엌으로 보냈어요.'),
  staticStoryCopy(18, 3, 'kitchen', 'poksom', '우리 한옥만의 간식 도안', '폭솜이 곶감과 유자청을 섞어 새 간식을 쪄 보고 있어요. 따뜻한 김 사이로 고소한 냄새가 퍼져요.'),
  staticStoryCopy(19, 3, 'jars', 'ppogwin', '작은 방석과 한지 등 도면', '뽀귄이 장독대 옆 상자에서 맞춤 가구 도면을 꺼내 보였어요. 사랑방과 마루를 포근하게 꾸밀 수 있겠어요.'),
  staticStoryCopy(20, 3, 'maru', V5_HERO_ID, '오후 햇살 아래 낮잠', `대청마루에 길게 누운 햇살 위로 ${M_KO}가 동그랗게 말려 잠들었어요. 다섯 친구도 숨소리를 낮춰 곁을 지켜요.`),
  {
    day: 21,
    act: 3,
    zone: 'kitchen',
    speaker: 'poksom',
    titleKo: '시그니처 간식 첫 시식',
    buildBodyKo: (tags) =>
      `${V5_SNACK_NAMES_KO[tags.favoriteSnack]} 곁에 새 유자 곶감 간식상이 차려졌어요.\n${withKoreanParticle(V5_COMPANION_NAMES_KO[tags.closestFriend], '이', '가')} 환하게 웃으며 엄지를 치켜세워요.`,
  },
  staticStoryCopy(22, 4, 'pond', V5_HERO_ID, '처음 열린 뒤뜰 연못길', '장독대 너머 쪽문이 열리며 대나무와 고요한 연못이 모습을 드러냈어요. 수면에 손끝을 대면 동그란 물결이 번져요.'),
  staticStoryCopy(23, 4, 'pond', 'dotolryeong', '물안개와 반딧불이의 저녁', '뒤뜰 연못 위로 옅은 물안개가 흐르며 작은 불빛이 하나둘 떠올랐어요. 안개 낀 저녁엔 먼 길손이 찾아온대요.'),
  staticStoryCopy(24, 4, 'pond', 'bobusang', '안개 너머 떠돌이 보부상', '등짐을 멘 계절 보부상이 대나무 숲길로 조용히 걸어 들어왔어요. 달빛 잔치에 쓸 마지막 등불 심지를 건네주네요.'),
  staticStoryCopy(25, 4, 'sarang', 'jolgu', '회고 책자 묶기 준비', '졸구가 한 달간의 기억 도장과 쪽지를 한 권의 책으로 모으기 시작했어요. 차곡차곡 쌓인 날들이 따뜻해요.'),
  staticStoryCopy(26, 4, 'pond', 'bobusang', '보부상의 마지막 단서', '보부상이 남긴 작은 매듭을 풀자 서른째 날 달빛 잔치의 자리가 나타났어요. 이제 모든 준비가 끝나 가요.'),
  staticStoryCopy(27, 4, 'yard', 'dotolryeong', '마당에 거는 다섯 등불', '도톨령과 함께 처마 끝에 작은 한지 등불을 나란히 걸었어요. 바람이 불 때마다 황동 풍경이 맑게 울려요.'),
  staticStoryCopy(28, 4, 'kitchen', 'poksom', '잔치날 간식 미리 굽기', '부엌 아궁이가 어느 날보다 환하게 타오르며 맛있는 냄새를 피워요. 폭솜과 뽀귄이 잔치 그릇을 정성스레 닦아요.'),
  staticStoryCopy(29, 4, 'maru', V5_HERO_ID, '서른째 밤을 기다리며', `한옥의 일곱 방마다 따뜻한 불빛이 고르게 켜졌어요. ${M_KO}가 마루 끝에 앉아 내일 밤 달빛을 기다려요.`),
  {
    day: 30,
    act: 4,
    zone: 'pond',
    speaker: V5_HERO_ID,
    titleKo: '서른째 날의 달빛 잔치',
    buildBodyKo: (tags) =>
      `${V5_WEATHER_MOODS_KO[tags.favoriteWeather]}의 기억을 안고 ${withKoreanParticle(V5_COMPANION_NAMES_KO[tags.closestFriend], '과', '와')} ${withKoreanParticle(V5_SNACK_NAMES_KO[tags.favoriteSnack], '을', '를')} 나누며 달빛 잔치를 열었어요.\n꺼져 있던 한옥이 이제 우리의 따뜻한 집이 되었어요.`,
  },
];

export const V5_DAY_26_FALLBACK_COPY: V5StoryBeatCopy = {
  day: 26,
  act: 4,
  zone: 'yard',
  speaker: 'dotolryeong',
  titleKo: '도톨령이 전해 온 보부상의 편지',
  buildBodyKo: () =>
    '보부상이 안개 길을 지나며 도톨령에게 편지와 등불 심지를 맡겨 두고 갔어요. 덕분에 서른째 날 달빛 잔치를 무사히 준비할 수 있게 되었어요.',
};

export const V5_ACT1_SIDE_LOOPS_COPY: readonly V5StoryBeatCopy[] = [
  {
    day: 7,
    act: 1,
    zone: 'maru',
    speaker: V5_HERO_ID,
    titleKo: '대청마루의 평온한 오후',
    buildBodyKo: (tags) =>
      `${withKoreanParticle(V5_COMPANION_NAMES_KO[tags.closestFriend], '이', '가')} ${withKoreanParticle(V5_SNACK_NAMES_KO[tags.favoriteSnack], '을', '를')} 나눠 먹자며 마루에 앉았어요.\n오늘도 한옥은 서두르지 않고 따뜻하게 흘러가요.`,
  },
  {
    day: 7,
    act: 1,
    zone: 'yard',
    speaker: 'dotolryeong',
    titleKo: '처마 끝 풍경과 기다림',
    buildBodyKo: () =>
      '도톨령이 처마 끝 풍경 소리를 들으며 곶감줄을 살피고 있어요. 사랑방 너머의 깊은 이야기는 열쇠가 열릴 때 자연스레 이어져요.',
  },
];
