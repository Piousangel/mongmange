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

/** Korean '으로/로' helper: words with no batchim or ㄹ batchim (jongseong === 8) take '로'. */
export function withKoreanEuro(word: string): string {
  const trimmed = word.trim();
  if (!trimmed) return word;
  const code = trimmed.charCodeAt(trimmed.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return `${trimmed}로`;
  const jong = (code - 0xac00) % 28;
  return `${trimmed}${jong === 0 || jong === 8 ? '로' : '으로'}`;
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

export interface V5StoryRenderContext {
  readonly liveWeather?: WeatherKind;
  readonly warmthPoints?: number;
  readonly warmthHabitLabel?: string;
}

export interface V5StoryBeatCopy {
  readonly day: number;
  readonly act: 1 | 2 | 3 | 4;
  readonly zone: HanokZoneId;
  readonly speaker: V5CharacterId;
  readonly titleKo: string;
  readonly buildBodyKo: (tags: StoryTags, context?: V5StoryRenderContext) => string;
}

export const V5_DEFAULT_WARMTH_HABIT_KO = '하루 온기 습관';

export const V5_STORY_WEATHER_BREATH_KO: Readonly<
  Record<WeatherKind, { readonly indoor: string; readonly outdoor: string }>
> = {
  clear: {
    indoor: '창호지 너머 맑은 햇살이 마루 나무결을 천천히 데우고 있어요.',
    outdoor: '맑게 갠 하늘빛이 기와 끝과 앞마당 흙결을 환하게 비춰요.',
  },
  rain: {
    indoor: '처마 끝 빗방울이 나무 창살 너머로 일정한 박자를 두드려요.',
    outdoor: '빗방울이 장독 뚜껑과 댓돌을 적시며 젖은 흙냄새를 일으켜요.',
  },
  snow: {
    indoor: '창밖 눈송이가 소리 없이 쌓이는 동안 방 안 온돌은 더 포근해요.',
    outdoor: '기와지붕과 돌담 위로 하얀 눈이 소복이 내려앉고 있어요.',
  },
  fog: {
    indoor: '창문 밖 물안개가 천천히 흐르며 방 안 등불빛을 부드럽게 감싸요.',
    outdoor: '연못과 대나무 잎 사이로 하얀 물안개가 낮게 깔려 흐르고 있어요.',
  },
  wind: {
    indoor: '문풍지가 가볍게 울릴 때마다 바깥 솔바람 냄새가 틈새로 스며요.',
    outdoor: '처마 끝 황동 풍경이 솔바람에 흔들리며 맑은 소리를 내고 있어요.',
  },
};

export const V5_PHASE1_SEALS_COPY_KO = {
  seal_season_first_breeze: { slot: 1, day: 1, titleKo: '첫 계절의 숨' },
  seal_season_rain_eaves: { slot: 2, day: 2, titleKo: '처마 끝 비' },
  seal_tea_first_cup: { slot: 3, day: 3, titleKo: '첫 시루 김' },
  seal_outing_gyeongju: { slot: 4, day: 4, titleKo: '첫 돌담길 나들이' },
  seal_night_first_ink: { slot: 5, day: 5, titleKo: '첫 먹빛 한 줄' },
  seal_season_three_skies: { slot: 6, day: 6, titleKo: '장독대 세 하늘' },
  seal_tea_mungsil_circle: { slot: 7, day: 7, titleKo: '다섯 친구 찻상' },
  seal_night_quiet_slumber: { slot: 8, day: 8, titleKo: '사랑방 축음기' },
  seal_tea_warm_hearth: { slot: 9, day: 9, titleKo: '식지 않는 아궁이' },
  seal_return_unhurried: { slot: 10, day: 12, titleKo: '다시 온 반가움' },
  seal_outing_andong: { slot: 11, day: 16, titleKo: '솔바람 도토리길' },
  seal_outing_jeju: { slot: 12, day: 22, titleKo: '뒤뜰 연못 물결' },
} as const;

function resolveCompanionName(tags?: Partial<StoryTags> | null): string | null {
  const id = tags?.closestFriend;
  if (!id) return null;
  return V5_COMPANION_NAMES_KO[id] ?? null;
}

function resolveSnackName(tags?: Partial<StoryTags> | null): string | null {
  const id = tags?.favoriteSnack;
  if (!id) return null;
  return V5_SNACK_NAMES_KO[id] ?? null;
}

function resolveWeatherMood(tags?: Partial<StoryTags> | null): string | null {
  const id = tags?.favoriteWeather;
  if (!id) return null;
  return V5_WEATHER_MOODS_KO[id] ?? null;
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
  // Act I (Day 1~7 · 첫 온기와 다섯 친구 만남)
  staticStoryCopy(
    1,
    1,
    'maru',
    V5_HERO_ID,
    '대청마루에 켜진 첫 등불',
    `오래 식어 있던 대청마루에 따뜻한 한지 등불이 켜졌어요.\n${M_KO}가 온돌 나무결에 볼을 비비며 첫 숨을 고르네요.`,
  ),
  staticStoryCopy(
    2,
    1,
    'yard',
    'dotolryeong',
    '비 오는 처마와 주황 곶감줄',
    '처마 끝에서 빗방울이 똑똑 떨어지자 도톨령이 밤색 모자를 눌러쓰고 곶감줄로 뛰었어요.\n젖기 전에 걷어 들인 주황 감에서 달큰한 껍질 냄새가 훅 올라오네요.',
  ),
  staticStoryCopy(
    3,
    1,
    'kitchen',
    'poksom',
    '부엌 시루에서 오른 첫 김',
    '아궁이 장작이 타닥거릴 때 폭솜이 시루 뚜껑을 살짝 열자 하얀 꿀시루떡 김이 부엌에 가득 찼어요.\n접힌 왼쪽 귀가 살짝 흔들릴 만큼 고소한 단내가 손끝까지 스며드네요.',
  ),
  staticStoryCopy(
    4,
    1,
    'gate',
    V5_HERO_ID,
    '나무 대문 밖 첫 나들이',
    `나무 대문 두 짝이 끼익 열리자 골목 끝 솔바람과 젖은 흙냄새가 마당으로 들어왔어요.\n${M_KO}가 보자기 매듭을 꼭 쥔 채 돌담길 너머로 첫 발걸음을 떼어 보네요.`,
  ),
  staticStoryCopy(
    5,
    1,
    'sarang',
    'jolgu',
    '사랑방 졸구와 고요한 책상',
    '사랑방 구석에서 낡은 책장을 넘기던 졸구가 말없이 곁자리 방석을 밀어 주었어요.\n모래시계 모래 떨어지는 소리와 묵은 한지 냄새가 방 안 공기를 차분히 감싸네요.',
  ),
  staticStoryCopy(
    6,
    1,
    'jars',
    'ppogwin',
    '장독대 옹기를 스친 첫 바람',
    '장독대 옹기 뚜껑 틈으로 바람이 지나가자 뽀귄이 눈을 반짝이며 유자 껍질 향을 들이마셨어요.\n햇볕을 머금은 항아리 배에 손을 대 보니 낮 동안 쌓인 온기가 둥글게 전해지네요.',
  ),
  {
    day: 7,
    act: 1,
    zone: 'maru',
    speaker: V5_HERO_ID,
    titleKo: '일곱째 밤의 따뜻한 차',
    buildBodyKo: (tags) => {
      const friend = resolveCompanionName(tags) ?? V5_COMPANION_NAMES_KO.poksom;
      const snack = resolveSnackName(tags) ?? V5_SNACK_NAMES_KO.honey_sirutteok;
      return `일곱째 밤 대청마루 소반 위로 ${withKoreanParticle(friend, '이', '가')} 챙겨 온 ${withKoreanParticle(snack, '이', '가')} 나란히 놓였어요.\n다섯 친구가 찻잔 김을 함께 불며 첫 일주일의 마루 냄새를 오래 기억해 두네요.`;
    },
  },

  // Act II (Day 8~14 · 깊어지는 일상과 호떡·리본)
  staticStoryCopy(
    8,
    2,
    'sarang',
    'jolgu',
    '사랑방 축음기의 첫 바늘',
    '졸구가 먼지 쌓인 축음기 판 위에 바늘을 얹자 사각거리는 소리 끝에 오래된 멜로디가 흘렀어요.\n돌아가는 원판 틈에서 유자 잎 그림이 그려진 누런 쪽지 귀퉁이가 스르르 떨어졌네요.',
  ),
  staticStoryCopy(
    9,
    2,
    'kitchen',
    'poksom',
    '아궁이 잿불과 군고구마 냄새',
    '폭솜이 불씨 꺼진 아궁이 재 속에서 호일 꾸러미를 꺼내자 구수한 껍질 타는 냄새가 번졌어요.\n호호 불어 반으로 가른 노란 속살에서 김이 피어오르며 부엌 창호지가 뿌옇게 서리네요.',
  ),
  {
    day: 10,
    act: 2,
    zone: 'maru',
    speaker: V5_HERO_ID,
    titleKo: '겨울 마루 호떡 나들이',
    buildBodyKo: (tags) => {
      const friend = resolveCompanionName(tags) ?? V5_COMPANION_NAMES_KO.poksom;
      const snack = resolveSnackName(tags) ?? V5_SNACK_NAMES_KO.honey_sirutteok;
      const weatherMood = resolveWeatherMood(tags) ?? V5_WEATHER_MOODS_KO.snow;
      const partner = tags?.closestFriend === 'dotolryeong' ? M_KO : V5_COMPANION_NAMES_KO.dotolryeong;
      return `겨울 대청마루 끝에서 따끈한 호떡 김이 피어오르자 ${withKoreanParticle(friend, '이', '가')} ${withKoreanParticle(snack, '을', '를')} 들고 ${partner} 곁에 나란히 앉았어요.\n${weatherMood}에 호떡 꿀이 흘러내리지 않게 종이컵을 나눠 잡으며 나들이 약속을 적었네요.`;
    },
  },
  staticStoryCopy(
    11,
    2,
    'jars',
    'ppogwin',
    '옹기 옆에 말린 귤껍질',
    '뽀귄이 장독대 돌담 위에 귤껍질을 둥글게 널어 두고 바스락 마르는 소리를 귀 기울여 들어요.\n찬 공기가 스칠 때마다 달콤쌉쌀한 귤 향이 옹기 사이로 번져 부엌 앞까지 닿네요.',
  ),
  staticStoryCopy(
    12,
    2,
    'sarang',
    'jolgu',
    '책갈피 속 오래된 한옥 지도',
    '졸구가 사랑방 이야기책 갈피를 펼치자 장독대 뒤쪽 연못까지 그려진 빛바랜 그림이 나왔어요.\n며칠 쉬었다 돌아와도 방마다 불을 밝혀 두자는 다섯 친구의 옛 메모가 먹빛으로 남아 있네요.',
  ),
  staticStoryCopy(
    13,
    2,
    'gate',
    'ppogwin',
    '대문 우편함에 꽂힌 매듭 쪽지',
    '뽀귄이 대문 앞 우편함을 열어 보자 붉은 실로 묶인 작은 쪽지 한 장이 손에 잡혔어요.\n내일 부엌에서 벨벳 리본을 챙겨 눈 쌓인 돌담길을 걸어 보자는 글씨가 또렷하네요.',
  ),
  {
    day: 14,
    act: 2,
    zone: 'kitchen',
    speaker: 'poksom',
    titleKo: '벨벳 리본 달콤 나들이',
    buildBodyKo: (tags) => {
      const snack = resolveSnackName(tags) ?? V5_SNACK_NAMES_KO.honey_sirutteok;
      return `폭솜이 접힌 왼쪽 귀를 쓰다듬으며 붉은 벨벳 리본으로 ${withKoreanParticle(snack, '을', '를')} 싸서 보자기를 단단히 묶었어요.\n대문 앞 눈 밟히는 뽀드득 소리를 따라 ${M_KO}와 나란히 걸으니 리본 매듭마다 고소한 냄새가 스미네요.`;
    },
  },

  // Act III (Day 15~21 · 봄빛과 도토리·유자차)
  staticStoryCopy(
    15,
    3,
    'jars',
    'ppogwin',
    '유자청 항아리를 여는 아침',
    '뽀귄이 옹기 뚜껑을 톡 들어 올리자 겨우내 숙성된 노란 유자청 향기가 앞마당까지 뻗어 나갔어요.\n나무 숟가락 끝에 걸린 맑은 시럽이 아침 햇살을 받아 꿀빛으로 천천히 흘러내리네요.',
  ),
  staticStoryCopy(
    16,
    3,
    'yard',
    'dotolryeong',
    '댓돌 위를 구르는 도토리 소리',
    '도톨령이 마당 빗질을 하다 주머니에서 도토리 세 알을 놓쳐 댓돌 위로 데구루루 굴려 버렸어요.\n봄바람이 처마 풍경을 건드리는 사이 굴러간 도토리 끝에서 젖은 흙과 솔잎 냄새가 살아나네요.',
  ),
  staticStoryCopy(
    17,
    3,
    'yard',
    'dotolryeong',
    '하얀 분이 핀 처마 곶감',
    '햇살과 바람을 번갈아 맞은 곶감 겉면에 마침내 눈가루처럼 고운 하얀 분이 앉았어요.\n도톨령이 손끝으로 쫀득한 결을 하나씩 살피며 잔치날 쓸 가장 큰 알을 대바구니에 골라 담네요.',
  ),
  staticStoryCopy(
    18,
    3,
    'yard',
    'dotolryeong',
    '봄 벚꽃 담장 나들이',
    '흙담길 너머 벚꽃잎이 흩날리자 도톨령 모자에서 접어 둔 쪽지가 우르르 쏟아졌어요.\n졸구는 코끝에 꽃잎 한 장을 얹은 채 눈도 뜨지 않고 따뜻한 담장 볕 아래 그대로 졸고 있네요.',
  ),
  staticStoryCopy(
    19,
    3,
    'sarang',
    'jolgu',
    '창호지에 번진 늦오후 빛',
    '졸구가 사랑방 창호지 너머로 길게 번지는 살구빛 볕을 바라보며 작은 방석 도면을 접었어요.\n종이 모서리를 손톱으로 꾹 눌러 접을 때마다 고요한 방 안에 사각거리는 소리가 또렷하네요.',
  ),
  staticStoryCopy(
    20,
    3,
    'maru',
    V5_HERO_ID,
    '마루 나무결 위의 오후 낮잠',
    `대청마루 한가운데 네모난 햇살이 내려앉자 ${M_KO}가 앞발을 모으고 동그랗게 몸을 말았어요.\n폭솜이 발소리를 죽여 얇은 면보자를 덮어 주니 마루 전체에 고른 숨소리만 잔잔히 깔리네요.`,
  ),
  {
    day: 21,
    act: 3,
    zone: 'maru',
    speaker: 'poksom',
    titleKo: '유자차 온기 나들이',
    buildBodyKo: (tags) => {
      const friend = resolveCompanionName(tags) ?? V5_COMPANION_NAMES_KO.jolgu;
      const snack = resolveSnackName(tags) ?? V5_SNACK_NAMES_KO.yuja_tea;
      return `김이 모락모락 오르는 유자차 찻잔 옆에 ${withKoreanParticle(snack, '이', '가')} 놓이자 ${withKoreanParticle(friend, '이', '가')} 먼저 자리를 잡았어요.\n따끈한 찻잔 한 뼘 자리를 두고 슬쩍 어깨를 기대다 어느새 볼을 맞대고 나란히 녹아 버렸네요.`;
    },
  },

  // Act IV (Day 22~30 · 이불산과 서른 날 달빛 잔치)
  staticStoryCopy(
    22,
    4,
    'pond',
    V5_HERO_ID,
    '장독대 너머 열린 연못 쪽문',
    `장독대 끝 낡은 나무 쪽문이 열리자 대나무 잎 부딪는 소리와 고요한 뒤뜰 연못이 드러났어요.\n${M_KO}가 연못가에 앞발을 살짝 대 보니 차가운 수면 위로 동그란 물결이 끝없이 번지네요.`,
  ),
  staticStoryCopy(
    23,
    4,
    'pond',
    'dotolryeong',
    '물안개 위로 떠오른 반딧불이',
    '해가 진 뒤뜰 연못 위로 옅은 물안개가 피어오르며 작은 초록 불빛이 하나둘 떠올랐어요.\n도톨령이 숨을 죽이고 물안개 너머 대숲길을 살피며 안개 낀 밤의 길손을 기다리네요.',
  ),
  staticStoryCopy(
    24,
    4,
    'pond',
    'bobusang',
    '대나무 숲길의 계절 보부상',
    '등짐 방울 소리를 낮춘 계절 보부상이 물안개 사이 대나무 숲길로 조용히 걸어 들어왔어요.\n서른째 날 달빛 잔치에 쓰라며 밀랍 냄새가 은은한 마지막 등불 심지를 건네주네요.',
  ),
  staticStoryCopy(
    25,
    4,
    'pond',
    'jolgu',
    '안개 아침 연못과 포근한 이불산',
    '안개 낀 연못 아침 종소리가 울려도 포근한 이불산 속으로 폭솜까지 쏙 들어가 귀 끝만 빼꼼 나왔어요.\n졸구는 그 곁에서 지난 스물다섯 날의 기억 도장과 쪽지를 한지 끈으로 차곡차곡 묶고 있네요.',
  ),
  {
    day: 26,
    act: 4,
    zone: 'pond',
    speaker: 'bobusang',
    titleKo: '보부상이 남긴 마지막 매듭',
    buildBodyKo: (tags) => {
      const friend = resolveCompanionName(tags) ?? V5_COMPANION_NAMES_KO.dotolryeong;
      return `보부상이 연못가 돌등 위에 두고 간 노끈 매듭을 풀자 서른째 날 달빛 자리표가 펼쳐졌어요.\n${withKoreanParticle(friend, '과', '와')} 함께 켤 등불 자리를 손끝으로 짚어 보니 밤공기마저 훈훈하게 느껴지네요.`;
    },
  },
  staticStoryCopy(
    27,
    4,
    'yard',
    'dotolryeong',
    '처마 끝에 내건 다섯 한지등',
    '도톨령과 함께 처마 아래 황동 풍경 옆으로 다섯 친구의 한지등을 나란히 매달았어요.\n저녁 바람이 스칠 때마다 맑은 쇳소리와 함께 마당 흙바닥에 따뜻한 노란 그림자가 흔들리네요.',
  ),
  staticStoryCopy(
    28,
    4,
    'kitchen',
    'poksom',
    '잔치 전날 밤의 아궁이 불빛',
    '폭솜이 장작을 지피는 사이 뽀귄이 놋접시를 반짝이게 닦아 귤과 호떡 놓을 자리를 비워 두었어요.\n부엌 솥에서 오르는 단내와 구수한 불 냄새가 창호지 문틈을 타고 마루까지 천천히 번지네요.',
  ),
  staticStoryCopy(
    29,
    4,
    'maru',
    V5_HERO_ID,
    '일곱 방에 켜진 서른 전야의 빛',
    `대문에서 뒤뜰 연못까지 일곱 방마다 따뜻한 불빛이 고르게 켜져 한옥 전체가 숨을 쉬어요.\n${M_KO}가 마루 끝에 턱을 괸 채 내일 밤 뜰 둥근 보름달을 말없이 기다리고 있네요.`,
  ),
  {
    day: 30,
    act: 4,
    zone: 'maru',
    speaker: V5_HERO_ID,
    titleKo: '서른 날 달빛 한옥 잔치',
    buildBodyKo: (tags, context) => {
      const friend = resolveCompanionName(tags) ?? V5_COMPANION_NAMES_KO.poksom;
      const snack = resolveSnackName(tags) ?? V5_SNACK_NAMES_KO.honey_sirutteok;
      const weatherMood = resolveWeatherMood(tags) ?? V5_WEATHER_MOODS_KO.clear;
      const habit = context?.warmthHabitLabel?.trim() || V5_DEFAULT_WARMTH_HABIT_KO;
      return `${withKoreanParticle(weatherMood, '을', '를')} 지나 ${withKoreanEuro(habit)} 채운 서른 날 끝에, ${withKoreanParticle(friend, '과', '와')} ${withKoreanParticle(snack, '을', '를')} 나눈 달빛 잔치가 열렸어요.\n다섯 친구가 쌓은 귤탑 위로 보름달 빛이 내려앉으며 한옥 마루가 오래 남을 우리의 집이 되었네요.`;
    },
  },
];

export const V5_DAY_26_FALLBACK_COPY: V5StoryBeatCopy = {
  day: 26,
  act: 4,
  zone: 'yard',
  speaker: 'dotolryeong',
  titleKo: '도톨령이 전해 온 안갯길 편지',
  buildBodyKo: (tags) => {
    const friend = resolveCompanionName(tags);
    const snack = resolveSnackName(tags);
    const weatherMood = resolveWeatherMood(tags);
    if (friend && snack && weatherMood) {
      return `도톨령이 안갯길 보부상에게서 받아 온 편지에는 ${withKoreanParticle(friend, '과', '와')} ${withKoreanParticle(snack, '을', '를')} 나누는 자리표가 적혀 있어요.\n${weatherMood}에도 불이 꺼지지 않도록 밀랍 심지까지 봉투에 고이 넣어 두었네요.`;
    }
    return '도톨령이 안갯길 보부상에게서 받아 온 편지에는 다섯 친구가 둘러앉을 달빛 자리표가 적혀 있어요.\n처마 끝 바람에도 불이 꺼지지 않도록 밀랍 심지까지 봉투에 고이 넣어 두었네요.';
  },
};

export const V5_ACT1_SIDE_LOOPS_COPY: readonly V5StoryBeatCopy[] = [
  {
    day: 7,
    act: 1,
    zone: 'maru',
    speaker: V5_HERO_ID,
    titleKo: '대청마루의 느긋한 찻자리',
    buildBodyKo: (tags) => {
      const friend = resolveCompanionName(tags) ?? V5_COMPANION_NAMES_KO.poksom;
      const snack = resolveSnackName(tags) ?? V5_SNACK_NAMES_KO.honey_sirutteok;
      return `${withKoreanParticle(friend, '이', '가')} ${withKoreanParticle(snack, '을', '를')} 소반에 올려 두고 마루 기둥에 기대앉았어요.\n창호지 너머 햇살이 천천히 옮겨 가는 동안 찻잔 김만 부드럽게 피어오르네요.`;
    },
  },
  {
    day: 7,
    act: 1,
    zone: 'yard',
    speaker: 'dotolryeong',
    titleKo: '처마 끝 풍경과 주황 곶감',
    buildBodyKo: () =>
      '도톨령이 처마 끝 황동 풍경 소리를 들으며 곶감줄 매듭을 꼼꼼히 다시 묶고 있어요.\n사랑방 너머의 깊은 이야기는 한옥 열쇠가 열리는 날 자연스레 이어져요.',
  },
];

// --- Situational Tiki-Taka Dialogue Pool (160 unique lines: 32 per friend x 5 friends) ---
export type V5TikiTakaTimeOfDay = 'morning' | 'day' | 'sunset' | 'night';
export type V5TikiTakaFriendId = typeof V5_HERO_ID | V5CompanionId;
export type V5TikiTakaMemoryTagKind = 'closestFriend' | 'favoriteSnack' | 'favoriteWeather';

export interface V5TikiTakaCopyEntry {
  readonly id: string;
  readonly friendId: V5TikiTakaFriendId;
  readonly timeOfDay?: V5TikiTakaTimeOfDay;
  readonly weather?: WeatherKind;
  readonly zoneId?: HanokZoneId;
  readonly memoryTagKind?: V5TikiTakaMemoryTagKind;
  readonly textKo?: string;
  readonly buildTextKo?: (tags: Partial<StoryTags>) => string;
}

function pickOtherFriendName(
  selfId: V5TikiTakaFriendId,
  tags: Partial<StoryTags>,
  fallbackId: V5CompanionId,
): string {
  const cf = tags.closestFriend;
  if (cf && cf !== selfId && V5_COMPANION_NAMES_KO[cf]) {
    return V5_COMPANION_NAMES_KO[cf];
  }
  return fallbackId === selfId ? M_KO : V5_COMPANION_NAMES_KO[fallbackId];
}

function pickSnackNameOrDefault(tags: Partial<StoryTags>, fallback: V5SnackId): string {
  const id = tags.favoriteSnack;
  if (id && V5_SNACK_NAMES_KO[id]) return V5_SNACK_NAMES_KO[id];
  return V5_SNACK_NAMES_KO[fallback];
}

function pickWeatherMoodOrDefault(tags: Partial<StoryTags>, fallback: WeatherKind): string {
  const id = tags.favoriteWeather;
  if (id && V5_WEATHER_MOODS_KO[id]) return V5_WEATHER_MOODS_KO[id];
  return V5_WEATHER_MOODS_KO[fallback];
}

export const V5_TIKI_TAKA_DIALOGUE_COPY: readonly V5TikiTakaCopyEntry[] = [
  // =========================================================================
  // 1. 몽망이 (다정·호기심 · 32 lines)
  // =========================================================================
  // 7 zone lines
  { id: 'tt_mm_z_maru', friendId: V5_HERO_ID, zoneId: 'maru', textKo: '온돌 마루 끝이 유난히 따뜻해서 발끝을 대고 있어요.' },
  { id: 'tt_mm_z_yard', friendId: V5_HERO_ID, zoneId: 'yard', textKo: '처마 아래 곶감줄 그림자가 댓돌 위에서 흔들리네요.' },
  { id: 'tt_mm_z_gate', friendId: V5_HERO_ID, zoneId: 'gate', textKo: '대문 틈으로 바깥 골목 흙냄새가 살짝 스며들어요.' },
  { id: 'tt_mm_z_kitchen', friendId: V5_HERO_ID, zoneId: 'kitchen', textKo: '아궁이 앞 장작 냄새가 코끝을 간질여서 기웃거렸어요.' },
  { id: 'tt_mm_z_sarang', friendId: V5_HERO_ID, zoneId: 'sarang', textKo: '사랑방 창호지에 비친 나뭇가지 그림자가 책상까지 닿아요.' },
  { id: 'tt_mm_z_jars', friendId: V5_HERO_ID, zoneId: 'jars', textKo: '장독 뚜껑에 귀를 대면 유자 익는 소리가 들릴 것 같아요.' },
  { id: 'tt_mm_z_pond', friendId: V5_HERO_ID, zoneId: 'pond', textKo: '연못 수면에 코끝을 비춰 보다가 작은 물결을 만들었어요.' },
  // 5 weather lines
  { id: 'tt_mm_w_clear', friendId: V5_HERO_ID, weather: 'clear', textKo: '맑은 볕이 마루 나뭇결 사이사이를 밝게 비추고 있어요.' },
  { id: 'tt_mm_w_rain', friendId: V5_HERO_ID, weather: 'rain', textKo: '처마 끝 빗방울이 박자 맞추듯 똑똑 떨어지는 소리예요.' },
  { id: 'tt_mm_w_snow', friendId: V5_HERO_ID, weather: 'snow', textKo: '기와 위에 눈이 쌓여서 집 안 소리가 한결 포근해졌어요.' },
  { id: 'tt_mm_w_fog', friendId: V5_HERO_ID, weather: 'fog', textKo: '하얀 물안개가 마당 돌담을 부드럽게 감싸고 지나가네요.' },
  { id: 'tt_mm_w_wind', friendId: V5_HERO_ID, weather: 'wind', textKo: '솔바람이 문풍지를 건드릴 때마다 풍경이 맑게 울려요.' },
  // 4 time-of-day lines
  { id: 'tt_mm_t_morning', friendId: V5_HERO_ID, timeOfDay: 'morning', textKo: '아침 햇살이 문지방을 넘자마자 기지개를 길게 켰어요.' },
  { id: 'tt_mm_t_day', friendId: V5_HERO_ID, timeOfDay: 'day', textKo: '한낮 볕이 가장 따뜻한 자리를 발로 톡톡 찾아 두었어요.' },
  { id: 'tt_mm_t_sunset', friendId: V5_HERO_ID, timeOfDay: 'sunset', textKo: '노을빛이 창호지에 살구색으로 물드는 시간이 제일 좋아요.' },
  { id: 'tt_mm_t_night', friendId: V5_HERO_ID, timeOfDay: 'night', textKo: '한지 등불을 낮추니 방 안 그림자가 둥글게 모여들어요.' },
  // 10 multi-axis combo lines
  { id: 'tt_mm_c_01', friendId: V5_HERO_ID, zoneId: 'maru', weather: 'rain', timeOfDay: 'night', textKo: '밤비 소리를 들으며 마루 끝에 앉아 있으니 마음이 고요해요.' },
  { id: 'tt_mm_c_02', friendId: V5_HERO_ID, zoneId: 'maru', weather: 'snow', timeOfDay: 'morning', textKo: '아침 눈빛이 마루에 반사돼서 나무결이 환하게 빛나네요.' },
  { id: 'tt_mm_c_03', friendId: V5_HERO_ID, zoneId: 'kitchen', weather: 'snow', timeOfDay: 'night', textKo: '눈 오는 밤 아궁이 앞이 제일 따뜻해서 곁을 못 떠나겠어요.' },
  { id: 'tt_mm_c_04', friendId: V5_HERO_ID, zoneId: 'gate', weather: 'clear', timeOfDay: 'morning', textKo: '맑은 아침이라 대문 밖 돌담길에 새 발자국이 궁금해요.' },
  { id: 'tt_mm_c_05', friendId: V5_HERO_ID, zoneId: 'yard', weather: 'wind', timeOfDay: 'sunset', textKo: '노을 바람에 곶감줄이 흔들리는 모습을 한참 구경했어요.' },
  { id: 'tt_mm_c_06', friendId: V5_HERO_ID, zoneId: 'pond', weather: 'fog', timeOfDay: 'morning', textKo: '아침 물안개 사이로 대나무 끝이 살짝 드러나는 게 신기해요.' },
  { id: 'tt_mm_c_07', friendId: V5_HERO_ID, zoneId: 'sarang', weather: 'rain', timeOfDay: 'day', textKo: '비 오는 낮엔 사랑방 책상 소리가 더 또렷하게 들리네요.' },
  { id: 'tt_mm_c_08', friendId: V5_HERO_ID, zoneId: 'jars', weather: 'clear', timeOfDay: 'day', textKo: '낮볕을 쬔 옹기 뚜껑에 손바닥을 얹으면 둥글게 따뜻해요.' },
  { id: 'tt_mm_c_09', friendId: V5_HERO_ID, zoneId: 'gate', weather: 'wind', timeOfDay: 'day', textKo: '바람이 대문을 살짝 밀고 지나가서 골목 소식이 들렸어요.' },
  { id: 'tt_mm_c_10', friendId: V5_HERO_ID, zoneId: 'pond', weather: 'clear', timeOfDay: 'night', textKo: '맑은 밤 연못 물 위에 보름달 조각이 동그랗게 떠 있어요.' },
  // 6 memory-tag lines
  {
    id: 'tt_mm_m_snack1',
    friendId: V5_HERO_ID,
    memoryTagKind: 'favoriteSnack',
    buildTextKo: (tags) =>
      `부엌 쪽에서 ${pickSnackNameOrDefault(tags, 'honey_sirutteok')} 냄새가 나면 꼬리가 먼저 흔들려요.`,
  },
  {
    id: 'tt_mm_m_snack2',
    friendId: V5_HERO_ID,
    memoryTagKind: 'favoriteSnack',
    buildTextKo: (tags) =>
      `따뜻한 ${withKoreanParticle(pickSnackNameOrDefault(tags, 'yuja_tea'), '을', '를')} 소반에 올려 두고 기다렸어요.`,
  },
  {
    id: 'tt_mm_m_friend1',
    friendId: V5_HERO_ID,
    memoryTagKind: 'closestFriend',
    buildTextKo: (tags) =>
      `${withKoreanParticle(pickOtherFriendName(V5_HERO_ID, tags, 'poksom'), '이', '가')} 방금 마루를 지나가며 손 흔들어 줬어요.`,
  },
  {
    id: 'tt_mm_m_friend2',
    friendId: V5_HERO_ID,
    memoryTagKind: 'closestFriend',
    buildTextKo: (tags) =>
      `오늘은 ${withKoreanParticle(pickOtherFriendName(V5_HERO_ID, tags, 'jolgu'), '과', '와')} 나란히 앉아 햇볕을 쬐고 싶어요.`,
  },
  {
    id: 'tt_mm_m_weather1',
    friendId: V5_HERO_ID,
    memoryTagKind: 'favoriteWeather',
    buildTextKo: (tags) =>
      `${pickWeatherMoodOrDefault(tags, 'clear')}의 공기 냄새를 오래 기억해 두었어요.`,
  },
  {
    id: 'tt_mm_m_weather2',
    friendId: V5_HERO_ID,
    memoryTagKind: 'favoriteWeather',
    buildTextKo: (tags) =>
      `${pickWeatherMoodOrDefault(tags, 'rain')}엔 마루 끝 자리가 늘 비어 있어요.`,
  },

  // =========================================================================
  // 2. 폭솜 (느긋·구름결 · 32 lines)
  // =========================================================================
  // 7 zone lines
  { id: 'tt_ps_z_maru', friendId: 'poksom', zoneId: 'maru', textKo: '대청마루 햇살 위에 누우니 구름 이불을 덮은 기분이에요.' },
  { id: 'tt_ps_z_yard', friendId: 'poksom', zoneId: 'yard', textKo: '앞마당 흙결이 느긋하게 데워져서 발바닥이 폭신하네요.' },
  { id: 'tt_ps_z_gate', friendId: 'poksom', zoneId: 'gate', textKo: '벨벳 리본 매듭을 천천히 묶으며 나들이 채비를 해요.' },
  { id: 'tt_ps_z_kitchen', friendId: 'poksom', zoneId: 'kitchen', textKo: '아궁이 불꽃이 잦아들 무렵 부엌 온기가 제일 포근해요.' },
  { id: 'tt_ps_z_sarang', friendId: 'poksom', zoneId: 'sarang', textKo: '사랑방 구석 방석에 기대면 왼쪽 귀가 스르르 내려앉아요.' },
  { id: 'tt_ps_z_jars', friendId: 'poksom', zoneId: 'jars', textKo: '장독대 옆 햇볕 자리에 앉아 유자 향을 천천히 맡아요.' },
  { id: 'tt_ps_z_pond', friendId: 'poksom', zoneId: 'pond', textKo: '뒤뜰 연못가 잔물결을 보고 있으면 숨결도 느려지네요.' },
  // 5 weather lines
  { id: 'tt_ps_w_clear', friendId: 'poksom', weather: 'clear', textKo: '맑은 날 볕에 말린 솜이불처럼 공기가 보송보송해요.' },
  { id: 'tt_ps_w_rain', friendId: 'poksom', weather: 'rain', textKo: '빗소리 들으며 시루 김을 쐬면 서두를 일이 하나 없어요.' },
  { id: 'tt_ps_w_snow', friendId: 'poksom', weather: 'snow', textKo: '하얀 눈송이가 내 귀 끝 솜털이랑 꼭 닮아 보이네요.' },
  { id: 'tt_ps_w_fog', friendId: 'poksom', weather: 'fog', textKo: '안개가 폭신하게 깔린 날엔 차 한 모금도 천천히 넘겨요.' },
  { id: 'tt_ps_w_wind', friendId: 'poksom', weather: 'wind', textKo: '바람이 불어도 이불산 안쪽은 꼼짝없이 따뜻하답니다.' },
  // 4 time-of-day lines
  { id: 'tt_ps_t_morning', friendId: 'poksom', timeOfDay: 'morning', textKo: '아침 종소리가 울려도 이불 끝을 조금 더 쥐고 싶어요.' },
  { id: 'tt_ps_t_day', friendId: 'poksom', timeOfDay: 'day', textKo: '나른한 낮엔 시루떡 한 조각 떼어 두고 쉬어 가는 게 맞죠.' },
  { id: 'tt_ps_t_sunset', friendId: 'poksom', timeOfDay: 'sunset', textKo: '노을 질 녘 아궁이에 장작 두 개만 넣으면 밤까지 훈훈해요.' },
  { id: 'tt_ps_t_night', friendId: 'poksom', timeOfDay: 'night', textKo: '밤공기가 차가워질수록 온돌 아랫목 온기가 또렷해지네요.' },
  // 10 multi-axis combo lines
  { id: 'tt_ps_c_01', friendId: 'poksom', zoneId: 'kitchen', weather: 'rain', timeOfDay: 'day', textKo: '비 오는 낮에 시루 뚜껑을 열면 달큰한 김이 천천히 퍼져요.' },
  { id: 'tt_ps_c_02', friendId: 'poksom', zoneId: 'kitchen', weather: 'snow', timeOfDay: 'night', textKo: '눈 내리는 밤 아궁이 잿불에 고구마를 묻어 두었어요.' },
  { id: 'tt_ps_c_03', friendId: 'poksom', zoneId: 'maru', weather: 'clear', timeOfDay: 'day', textKo: '마루 한낮 볕에 면보자를 펴 두었으니 편히 기대도 좋아요.' },
  { id: 'tt_ps_c_04', friendId: 'poksom', zoneId: 'gate', weather: 'snow', timeOfDay: 'morning', textKo: '눈 쌓인 대문 앞에서 리본 보자기 매듭을 한 번 더 확인해요.' },
  { id: 'tt_ps_c_05', friendId: 'poksom', zoneId: 'sarang', weather: 'fog', timeOfDay: 'morning', textKo: '안개 낀 아침엔 사랑방 이불 언덕이 유난히 무겁게 느껴져요.' },
  { id: 'tt_ps_c_06', friendId: 'poksom', zoneId: 'maru', weather: 'wind', timeOfDay: 'sunset', textKo: '해 질 녘 바람이 불면 따끈한 찻잔을 두 손으로 감싸 쥐어요.' },
  { id: 'tt_ps_c_07', friendId: 'poksom', zoneId: 'yard', weather: 'clear', timeOfDay: 'morning', textKo: '아침 햇살이 처마 밑 솜방석을 보송하게 데워 주고 있네요.' },
  { id: 'tt_ps_c_08', friendId: 'poksom', zoneId: 'pond', weather: 'fog', timeOfDay: 'sunset', textKo: '저녁 물안개가 연못 위로 깔릴 때쯤 부엌 불을 댕겨 두었어요.' },
  { id: 'tt_ps_c_09', friendId: 'poksom', zoneId: 'jars', weather: 'wind', timeOfDay: 'day', textKo: '장독대 사이로 스치는 바람에도 은근한 꿀 냄새가 묻어나요.' },
  { id: 'tt_ps_c_10', friendId: 'poksom', zoneId: 'maru', weather: 'rain', timeOfDay: 'night', textKo: '빗소리 자장가 삼아 마루 끝에서 느긋하게 눈을 감아 봐요.' },
  // 6 memory-tag lines
  {
    id: 'tt_ps_m_snack1',
    friendId: 'poksom',
    memoryTagKind: 'favoriteSnack',
    buildTextKo: (tags) =>
      `방금 구운 ${withKoreanParticle(pickSnackNameOrDefault(tags, 'honey_sirutteok'), '을', '를')} 김 식기 전에 담아 두었어요.`,
  },
  {
    id: 'tt_ps_m_snack2',
    friendId: 'poksom',
    memoryTagKind: 'favoriteSnack',
    buildTextKo: (tags) =>
      `${withKoreanParticle(pickSnackNameOrDefault(tags, 'roasted_sweet_potato'), '이', '가')} 익어 가는 냄새는 늘 느긋해요.`,
  },
  {
    id: 'tt_ps_m_friend1',
    friendId: 'poksom',
    memoryTagKind: 'closestFriend',
    buildTextKo: (tags) =>
      `${withKoreanParticle(pickOtherFriendName('poksom', tags, 'jolgu'), '이', '가')} 올 때쯤 주전자 물을 올려 두었지요.`,
  },
  {
    id: 'tt_ps_m_friend2',
    friendId: 'poksom',
    memoryTagKind: 'closestFriend',
    buildTextKo: (tags) =>
      `${withKoreanParticle(pickOtherFriendName('poksom', tags, 'dotolryeong'), '과', '와')} 이불산 끝에 나란히 기대고 싶네요.`,
  },
  {
    id: 'tt_ps_m_weather1',
    friendId: 'poksom',
    memoryTagKind: 'favoriteWeather',
    buildTextKo: (tags) =>
      `${pickWeatherMoodOrDefault(tags, 'snow')}엔 아궁이 옆자리가 제일 포근해요.`,
  },
  {
    id: 'tt_ps_m_weather2',
    friendId: 'poksom',
    memoryTagKind: 'favoriteWeather',
    buildTextKo: (tags) =>
      `${pickWeatherMoodOrDefault(tags, 'clear')}에 어울리는 보자기를 접어 두었어요.`,
  },

  // =========================================================================
  // 3. 도톨령 (진지한 숲지기·도토리 · 32 lines)
  // =========================================================================
  // 7 zone lines
  { id: 'tt_dt_z_maru', friendId: 'dotolryeong', zoneId: 'maru', textKo: '마루 기둥 결이 튼튼한지 아침마다 손으로 쓸어 봅니다.' },
  { id: 'tt_dt_z_yard', friendId: 'dotolryeong', zoneId: 'yard', textKo: '처마 아래 곶감줄 매듭은 오늘도 단단히 묶여 있어요.' },
  { id: 'tt_dt_z_gate', friendId: 'dotolryeong', zoneId: 'gate', textKo: '대문 빗장 옆에 굴러온 도토리 한 알을 주워 두었습니다.' },
  { id: 'tt_dt_z_kitchen', friendId: 'dotolryeong', zoneId: 'kitchen', textKo: '장작 더미를 높이 쌓아 두었으니 밤까지 넉넉할 거예요.' },
  { id: 'tt_dt_z_sarang', friendId: 'dotolryeong', zoneId: 'sarang', textKo: '사랑방 창틀 틈새로 찬바람이 들지 않게 살펴 두었어요.' },
  { id: 'tt_dt_z_jars', friendId: 'dotolryeong', zoneId: 'jars', textKo: '옹기 뚜껑 위 낙엽을 털어 내니 햇볕이 고르게 닿네요.' },
  { id: 'tt_dt_z_pond', friendId: 'dotolryeong', zoneId: 'pond', textKo: '대숲길 발자국과 연못 수위를 조용히 확인하는 중입니다.' },
  // 5 weather lines
  { id: 'tt_dt_w_clear', friendId: 'dotolryeong', weather: 'clear', textKo: '볕이 쨍한 날엔 곶감에 고운 분이 더 빠르게 피어납니다.' },
  { id: 'tt_dt_w_rain', friendId: 'dotolryeong', weather: 'rain', textKo: '빗방울이 굵어지기 전에 처마 밑 감부터 먼저 살펴야 해요.' },
  { id: 'tt_dt_w_snow', friendId: 'dotolryeong', weather: 'snow', textKo: '밤색 도토리 모자 위로 눈이 소복이 쌓여서 묵직하네요.' },
  { id: 'tt_dt_w_fog', friendId: 'dotolryeong', weather: 'fog', textKo: '물안개 짙은 날엔 뒤뜰 대숲길에서 보부상 방울이 울려요.' },
  { id: 'tt_dt_w_wind', friendId: 'dotolryeong', weather: 'wind', textKo: '솔바람 방향을 보니 내일은 마당 공기가 한결 맑겠어요.' },
  // 4 time-of-day lines
  { id: 'tt_dt_t_morning', friendId: 'dotolryeong', timeOfDay: 'morning', textKo: '이른 아침 마당을 한 바퀴 돌아야 하루가 정돈되는 법이죠.' },
  { id: 'tt_dt_t_day', friendId: 'dotolryeong', timeOfDay: 'day', textKo: '한낮 햇볕 각도를 보며 곶감 채반 자리를 옮겨 두었습니다.' },
  { id: 'tt_dt_t_sunset', friendId: 'dotolryeong', timeOfDay: 'sunset', textKo: '노을이 돌담에 내려앉기 전에 처마 등불 심지를 점검해요.' },
  { id: 'tt_dt_t_night', friendId: 'dotolryeong', timeOfDay: 'night', textKo: '밤이 깊어져도 앞마당 풍경 소리엔 늘 귀를 열어 둡니다.' },
  // 10 multi-axis combo lines
  { id: 'tt_dt_c_01', friendId: 'dotolryeong', zoneId: 'yard', weather: 'rain', timeOfDay: 'day', textKo: '낮비에 곶감이 젖지 않게 대바구니를 처마 안으로 들였어요.' },
  { id: 'tt_dt_c_02', friendId: 'dotolryeong', zoneId: 'yard', weather: 'wind', timeOfDay: 'morning', textKo: '아침 바람에 도토리 두 알이 댓돌 위로 데구루루 굴렀네요.' },
  { id: 'tt_dt_c_03', friendId: 'dotolryeong', zoneId: 'pond', weather: 'fog', timeOfDay: 'night', textKo: '안개 낀 밤 연못가에서 작은 반딧불이 하나를 발견했어요.' },
  { id: 'tt_dt_c_04', friendId: 'dotolryeong', zoneId: 'maru', weather: 'snow', timeOfDay: 'sunset', textKo: '눈 내리는 저녁 마루 끝에서 호떡 김을 함께 쐬고 싶군요.' },
  { id: 'tt_dt_c_05', friendId: 'dotolryeong', zoneId: 'gate', weather: 'clear', timeOfDay: 'sunset', textKo: '노을빛 흙담길로 꽃잎이 흩날리는지 대문 밖을 살폈어요.' },
  { id: 'tt_dt_c_06', friendId: 'dotolryeong', zoneId: 'jars', weather: 'rain', timeOfDay: 'morning', textKo: '아침 빗물이 옹기 턱을 타고 흐르는 모양이 꽤 정갈해요.' },
  { id: 'tt_dt_c_07', friendId: 'dotolryeong', zoneId: 'kitchen', weather: 'wind', timeOfDay: 'night', textKo: '바람 센 밤엔 아궁이 불씨가 오래 가도록 재를 덮어 둡니다.' },
  { id: 'tt_dt_c_08', friendId: 'dotolryeong', zoneId: 'sarang', weather: 'clear', timeOfDay: 'day', textKo: '볕 좋은 낮에 졸구 책상 옆 창문을 잠깐 열어 환기했어요.' },
  { id: 'tt_dt_c_09', friendId: 'dotolryeong', zoneId: 'pond', weather: 'wind', timeOfDay: 'day', textKo: '대나무 잎이 바람에 서걱대는 소리가 숲길처럼 시원하네요.' },
  { id: 'tt_dt_c_10', friendId: 'dotolryeong', zoneId: 'yard', weather: 'snow', timeOfDay: 'night', textKo: '눈 오는 밤 처마 등불을 켜 두니 마당 길이 환하게 열려요.' },
  // 6 memory-tag lines
  {
    id: 'tt_dt_m_snack1',
    friendId: 'dotolryeong',
    memoryTagKind: 'favoriteSnack',
    buildTextKo: (tags) =>
      `마당 순찰을 마치고 ${withKoreanParticle(pickSnackNameOrDefault(tags, 'gotgam'), '을', '를')} 챙겨 왔습니다.`,
  },
  {
    id: 'tt_dt_m_snack2',
    friendId: 'dotolryeong',
    memoryTagKind: 'favoriteSnack',
    buildTextKo: (tags) =>
      `도토리 주머니 옆에 ${withKoreanParticle(pickSnackNameOrDefault(tags, 'yuja_tea'), '이', '가')} 놓일 자리를 비웠어요.`,
  },
  {
    id: 'tt_dt_m_friend1',
    friendId: 'dotolryeong',
    memoryTagKind: 'closestFriend',
    buildTextKo: (tags) =>
      `${withKoreanParticle(pickOtherFriendName('dotolryeong', tags, 'jolgu'), '이', '가')} 남긴 쪽지를 모자 속에 고이 접어 두었어요.`,
  },
  {
    id: 'tt_dt_m_friend2',
    friendId: 'dotolryeong',
    memoryTagKind: 'closestFriend',
    buildTextKo: (tags) =>
      `${withKoreanParticle(pickOtherFriendName('dotolryeong', tags, 'poksom'), '과', '와')} 처마 밑 등불 높이를 같이 맞췄습니다.`,
  },
  {
    id: 'tt_dt_m_weather1',
    friendId: 'dotolryeong',
    memoryTagKind: 'favoriteWeather',
    buildTextKo: (tags) =>
      `${pickWeatherMoodOrDefault(tags, 'wind')}엔 처마 풍경이 유독 맑게 울려요.`,
  },
  {
    id: 'tt_dt_m_weather2',
    friendId: 'dotolryeong',
    memoryTagKind: 'favoriteWeather',
    buildTextKo: (tags) =>
      `${pickWeatherMoodOrDefault(tags, 'fog')}의 숲길 냄새를 잘 기억하고 있어요.`,
  },

  // =========================================================================
  // 4. 졸구 (조용·책냄새 · 32 lines)
  // =========================================================================
  // 7 zone lines
  { id: 'tt_jg_z_maru', friendId: 'jolgu', zoneId: 'maru', textKo: '마루 구석 그늘에 앉아 있으면 종이 냄새가 더 잘 나요.' },
  { id: 'tt_jg_z_yard', friendId: 'jolgu', zoneId: 'yard', textKo: '앞마당 돌담 그늘이 책 한 쪽 읽기에 딱 알맞은 넓이네요.' },
  { id: 'tt_jg_z_gate', friendId: 'jolgu', zoneId: 'gate', textKo: '대문 앞 우편함에 꽂힌 종이 모서리를 조용히 살폈어요.' },
  { id: 'tt_jg_z_kitchen', friendId: 'jolgu', zoneId: 'kitchen', textKo: '부엌 주전자 물 끓는 낮은 소리가 의외로 차분하네요.' },
  { id: 'tt_jg_z_sarang', friendId: 'jolgu', zoneId: 'sarang', textKo: '사랑방 책상 위 모래시계가 소리 없이 절반쯤 흘렀어요.' },
  { id: 'tt_jg_z_jars', friendId: 'jolgu', zoneId: 'jars', textKo: '장독대 뒤편 바람 없는 자리에 잠깐 앉아 숨을 고릅니다.' },
  { id: 'tt_jg_z_pond', friendId: 'jolgu', zoneId: 'pond', textKo: '연못 물결이 잠잠해질 때까지 가만히 바라보고 있었어요.' },
  // 5 weather lines
  { id: 'tt_jg_w_clear', friendId: 'jolgu', weather: 'clear', textKo: '창호지 틈 빛줄기 속에서 작은 먼지가 천천히 떠다녀요.' },
  { id: 'tt_jg_w_rain', friendId: 'jolgu', weather: 'rain', textKo: '비 오는 날엔 먹 냄새가 한지 결에 조금 더 깊게 배어요.' },
  { id: 'tt_jg_w_snow', friendId: 'jolgu', weather: 'snow', textKo: '눈이 소리를 덮어 주어서 책장 넘기는 소리가 또렷하네요.' },
  { id: 'tt_jg_w_fog', friendId: 'jolgu', weather: 'fog', textKo: '안개 낀 창밖을 보며 말 대신 한 줄만 천천히 적어 둡니다.' },
  { id: 'tt_jg_w_wind', friendId: 'jolgu', weather: 'wind', textKo: '바람이 책갈피를 살짝 들추다 조용히 내려놓고 갔어요.' },
  // 4 time-of-day lines
  { id: 'tt_jg_t_morning', friendId: 'jolgu', timeOfDay: 'morning', textKo: '아침엔 아직 아무도 밟지 않은 고요한 공기가 책상에 남아요.' },
  { id: 'tt_jg_t_day', friendId: 'jolgu', timeOfDay: 'day', textKo: '낮볕이 책등 위로 천천히 옮겨 가는 동안 곁을 지킵니다.' },
  { id: 'tt_jg_t_sunset', friendId: 'jolgu', timeOfDay: 'sunset', textKo: '해 질 녘엔 축음기 바늘을 낮게 얹고 종이를 접어 둬요.' },
  { id: 'tt_jg_t_night', friendId: 'jolgu', timeOfDay: 'night', textKo: '등불 하나 켜 둔 밤 책상엔 급할 일이 없어서 좋아요.' },
  // 10 multi-axis combo lines
  { id: 'tt_jg_c_01', friendId: 'jolgu', zoneId: 'sarang', weather: 'rain', timeOfDay: 'night', textKo: '밤비 소리와 축음기 잡음이 겹쳐 사랑방이 아주 고요해요.' },
  { id: 'tt_jg_c_02', friendId: 'jolgu', zoneId: 'sarang', weather: 'clear', timeOfDay: 'morning', textKo: '아침 빛이 한지 공책 첫 장에 길게 누워 반짝이네요.' },
  { id: 'tt_jg_c_03', friendId: 'jolgu', zoneId: 'sarang', weather: 'snow', timeOfDay: 'day', textKo: '눈 내리는 낮에 책상 위 모래시계를 한 번 더 뒤집었어요.' },
  { id: 'tt_jg_c_04', friendId: 'jolgu', zoneId: 'yard', weather: 'wind', timeOfDay: 'day', textKo: '흙담길 벚꽃잎이 코끝에 닿아도 그냥 눈을 감고 있었어요.' },
  { id: 'tt_jg_c_05', friendId: 'jolgu', zoneId: 'pond', weather: 'fog', timeOfDay: 'morning', textKo: '안개 아침 연못가에서 지난 쪽지를 한지 끈으로 묶었어요.' },
  { id: 'tt_jg_c_06', friendId: 'jolgu', zoneId: 'maru', weather: 'clear', timeOfDay: 'sunset', textKo: '노을빛이 마루 나무결에 길게 누울 때 말수가 줄어드네요.' },
  { id: 'tt_jg_c_07', friendId: 'jolgu', zoneId: 'gate', weather: 'rain', timeOfDay: 'sunset', textKo: '비 오는 저녁 우편함 안쪽이 젖지 않게 뚜껑을 닫았어요.' },
  { id: 'tt_jg_c_08', friendId: 'jolgu', zoneId: 'kitchen', weather: 'fog', timeOfDay: 'night', textKo: '안개 밤에 식지 않은 찻잔 하나를 조용히 받아 왔어요.' },
  { id: 'tt_jg_c_09', friendId: 'jolgu', zoneId: 'jars', weather: 'clear', timeOfDay: 'day', textKo: '장독대 그림자 아래 앉으니 오래된 책장 냄새가 겹치네요.' },
  { id: 'tt_jg_c_10', friendId: 'jolgu', zoneId: 'sarang', weather: 'wind', timeOfDay: 'sunset', textKo: '문풍지 울리는 저녁엔 곁자리 방석을 미리 펴 둡니다.' },
  // 6 memory-tag lines
  {
    id: 'tt_jg_m_snack1',
    friendId: 'jolgu',
    memoryTagKind: 'favoriteSnack',
    buildTextKo: (tags) =>
      `책상 모서리에 ${withKoreanParticle(pickSnackNameOrDefault(tags, 'yuja_tea'), '을', '를')} 두면 향이 잔잔해요.`,
  },
  {
    id: 'tt_jg_m_snack2',
    friendId: 'jolgu',
    memoryTagKind: 'favoriteSnack',
    buildTextKo: (tags) =>
      `쪽지 한 장 접을 때마다 ${pickSnackNameOrDefault(tags, 'gotgam')} 생각이 살짝 나요.`,
  },
  {
    id: 'tt_jg_m_friend1',
    friendId: 'jolgu',
    memoryTagKind: 'closestFriend',
    buildTextKo: (tags) =>
      `${withKoreanParticle(pickOtherFriendName('jolgu', tags, 'dotolryeong'), '이', '가')} 두고 간 책갈피를 아직 끼워 뒀어요.`,
  },
  {
    id: 'tt_jg_m_friend2',
    friendId: 'jolgu',
    memoryTagKind: 'closestFriend',
    buildTextKo: (tags) =>
      `${withKoreanParticle(pickOtherFriendName('jolgu', tags, 'poksom'), '과', '와')} 말없이 앉아 있어도 어색하지 않네요.`,
  },
  {
    id: 'tt_jg_m_weather1',
    friendId: 'jolgu',
    memoryTagKind: 'favoriteWeather',
    buildTextKo: (tags) =>
      `${pickWeatherMoodOrDefault(tags, 'rain')}을 공책 여백에 짧게 적어 뒀어요.`,
  },
  {
    id: 'tt_jg_m_weather2',
    friendId: 'jolgu',
    memoryTagKind: 'favoriteWeather',
    buildTextKo: (tags) =>
      `${pickWeatherMoodOrDefault(tags, 'fog')}엔 사랑방 등불이 유난히 차분해요.`,
  },

  // =========================================================================
  // 5. 뽀귄 (반짝·호떡·귤 애호가 · 32 lines)
  // =========================================================================
  // 7 zone lines
  { id: 'tt_pg_z_maru', friendId: 'ppogwin', zoneId: 'maru', textKo: '대청마루 소반 위에 노란 귤 다섯 알을 탑처럼 쌓았어요.' },
  { id: 'tt_pg_z_yard', friendId: 'ppogwin', zoneId: 'yard', textKo: '앞마당 돌담 위에서 바삭 마른 귤껍질 향을 맡고 있어요.' },
  { id: 'tt_pg_z_gate', friendId: 'ppogwin', zoneId: 'gate', textKo: '대문 밖 호떡 굽는 골목 냄새가 여기까지 날아오는 걸요.' },
  { id: 'tt_pg_z_kitchen', friendId: 'ppogwin', zoneId: 'kitchen', textKo: '부엌에서 고소한 기름 냄새가 나면 눈이 먼저 반짝여요.' },
  { id: 'tt_pg_z_sarang', friendId: 'ppogwin', zoneId: 'sarang', textKo: '사랑방에 살금살금 들어와서 귤 한 알만 몰래 두고 가요.' },
  { id: 'tt_pg_z_jars', friendId: 'ppogwin', zoneId: 'jars', textKo: '장독대 유자청 항아리를 살짝 열어 보니 벌써 꿀빛이에요.' },
  { id: 'tt_pg_z_pond', friendId: 'ppogwin', zoneId: 'pond', textKo: '연못 수면이 반짝거려서 귤빛 구슬을 띄워 놓은 것 같아요.' },
  // 5 weather lines
  { id: 'tt_pg_w_clear', friendId: 'ppogwin', weather: 'clear', textKo: '햇살이 반짝여서 옹기 뚜껑마다 작은 별빛이 맺혔어요.' },
  { id: 'tt_pg_w_rain', friendId: 'ppogwin', weather: 'rain', textKo: '비 오는 날엔 따끈한 호떡을 호호 불어 먹는 게 최고죠.' },
  { id: 'tt_pg_w_snow', friendId: 'ppogwin', weather: 'snow', textKo: '눈 오는 날엔 귤 바구니를 온돌 위에 얹어 두면 딱 좋아요.' },
  { id: 'tt_pg_w_fog', friendId: 'ppogwin', weather: 'fog', textKo: '물안개 사이로 유자청 향기가 더 진하게 맴도는 기분이에요.' },
  { id: 'tt_pg_w_wind', friendId: 'ppogwin', weather: 'wind', textKo: '바람이 불어도 귤 까는 손놀림은 끄떡없이 빠르답니다.' },
  // 4 time-of-day lines
  { id: 'tt_pg_t_morning', friendId: 'ppogwin', timeOfDay: 'morning', textKo: '아침부터 귤껍질 까는 소리가 상큼하게 울려 퍼지네요.' },
  { id: 'tt_pg_t_day', friendId: 'ppogwin', timeOfDay: 'day', textKo: '한낮 간식 시간을 기다리며 놋접시를 반짝이게 닦아 뒀어요.' },
  { id: 'tt_pg_t_sunset', friendId: 'ppogwin', timeOfDay: 'sunset', textKo: '노을 색깔이 잘 익은 제주 귤빛이랑 똑 닮아서 반가워요.' },
  { id: 'tt_pg_t_night', friendId: 'ppogwin', timeOfDay: 'night', textKo: '밤에 몰래 꺼내 먹는 호떡 한 조각은 꿀맛이 두 배예요.' },
  // 10 multi-axis combo lines
  { id: 'tt_pg_c_01', friendId: 'ppogwin', zoneId: 'jars', weather: 'clear', timeOfDay: 'morning', textKo: '아침 햇살 받은 유자청이 항아리 안에서 노랗게 반짝여요.' },
  { id: 'tt_pg_c_02', friendId: 'ppogwin', zoneId: 'kitchen', weather: 'snow', timeOfDay: 'sunset', textKo: '눈 오는 저녁 부엌에서 호떡 뒤집는 소리가 지글지글 나요.' },
  { id: 'tt_pg_c_03', friendId: 'ppogwin', zoneId: 'maru', weather: 'snow', timeOfDay: 'night', textKo: '눈 오는 밤 마루에서 귤을 까면 손끝까지 달콤해져요.' },
  { id: 'tt_pg_c_04', friendId: 'ppogwin', zoneId: 'gate', weather: 'clear', timeOfDay: 'day', textKo: '맑은 낮에 대문 우편함을 열었더니 반가운 쪽지가 들었어요.' },
  { id: 'tt_pg_c_05', friendId: 'ppogwin', zoneId: 'jars', weather: 'wind', timeOfDay: 'sunset', textKo: '노을 바람이 장독대를 스칠 때마다 유자 향이 훅 번지네요.' },
  { id: 'tt_pg_c_06', friendId: 'ppogwin', zoneId: 'yard', weather: 'rain', timeOfDay: 'day', textKo: '비 오는 낮엔 처마 밑에서 따끈한 호떡 김만 바라봐도 좋아요.' },
  { id: 'tt_pg_c_07', friendId: 'ppogwin', zoneId: 'pond', weather: 'clear', timeOfDay: 'night', textKo: '맑은 밤 연못에 뜬 달이 꼭 둥근 귤처럼 보여서 웃었어요.' },
  { id: 'tt_pg_c_08', friendId: 'ppogwin', zoneId: 'kitchen', weather: 'rain', timeOfDay: 'night', textKo: '빗소리 들리는 밤엔 유자차 한 숟가락을 듬뿍 떠 넣어요.' },
  { id: 'tt_pg_c_09', friendId: 'ppogwin', zoneId: 'sarang', weather: 'fog', timeOfDay: 'day', textKo: '안개 낀 낮엔 사랑방 문틈으로 귤 향기만 살짝 보내 뒀어요.' },
  { id: 'tt_pg_c_10', friendId: 'ppogwin', zoneId: 'maru', weather: 'wind', timeOfDay: 'morning', textKo: '아침 바람이 선선해서 따끈한 호떡 한 입이 딱 당기네요.' },
  // 6 memory-tag lines
  {
    id: 'tt_pg_m_snack1',
    friendId: 'ppogwin',
    memoryTagKind: 'favoriteSnack',
    buildTextKo: (tags) =>
      `오늘 간식은 ${withKoreanParticle(pickSnackNameOrDefault(tags, 'honey_sirutteok'), '이', '가')} 딱 어울릴 것 같아요.`,
  },
  {
    id: 'tt_pg_m_snack2',
    friendId: 'ppogwin',
    memoryTagKind: 'favoriteSnack',
    buildTextKo: (tags) =>
      `귤 옆에 ${withKoreanParticle(pickSnackNameOrDefault(tags, 'yuja_tea'), '을', '를')} 두면 향기가 배로 좋아요.`,
  },
  {
    id: 'tt_pg_m_friend1',
    friendId: 'ppogwin',
    memoryTagKind: 'closestFriend',
    buildTextKo: (tags) =>
      `${withKoreanParticle(pickOtherFriendName('ppogwin', tags, 'poksom'), '이', '가')} 구워 준 호떡이 제일 고소했어요.`,
  },
  {
    id: 'tt_pg_m_friend2',
    friendId: 'ppogwin',
    memoryTagKind: 'closestFriend',
    buildTextKo: (tags) =>
      `${withKoreanParticle(pickOtherFriendName('ppogwin', tags, 'dotolryeong'), '과', '와')} 귤탑 누가 높이 쌓나 겨뤄 볼까요.`,
  },
  {
    id: 'tt_pg_m_weather1',
    friendId: 'ppogwin',
    memoryTagKind: 'favoriteWeather',
    buildTextKo: (tags) =>
      `${pickWeatherMoodOrDefault(tags, 'clear')}엔 옹기 뚜껑 열기가 더 신나요.`,
  },
  {
    id: 'tt_pg_m_weather2',
    friendId: 'ppogwin',
    memoryTagKind: 'favoriteWeather',
    buildTextKo: (tags) =>
      `${pickWeatherMoodOrDefault(tags, 'snow')}에 먹는 호떡 꿀이 제일 달아요.`,
  },
];
