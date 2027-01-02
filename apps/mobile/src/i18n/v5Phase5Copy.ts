// v5.0 Phase 5 Session 1 — Centralized Easy Everyday Korean Copy (D-17 i18n-static compliant)
// 0 obscure Hanja · 0 exclamation marks · 0 AI cliches · 0 developer chrome.
import { LINK_PAGE_APP_TITLES } from './brand';
import type { WeatherKind } from '../v5/types';
import type { V5BgmTrackId } from '../audio/v5BgmRegistry';
import type { TikiTakaTimeOfDay } from '../v5/dialogueTikiTaka';

const DEFAULT_HERO_NAME_KO = LINK_PAGE_APP_TITLES[0]!.slice(0, 3);

export const V5_ONBOARDING_COPY = {
  defaultNickname: DEFAULT_HERO_NAME_KO,
  doorWarmthLine: '따뜻한 한옥 대청마루에 첫 숨이 들어와요',
  doorOpenCta: '문 열어 들어가기',
  doorOpenA11y: '대청마루 미닫이문 열기',
  petPrompt: '가운데 있는 작은 친구를 살며시 쓰다듬어 보세요',
  petTouchA11y: '몽망이 첫 쓰다듬기',
  petCompleteWhisper: '말랑한 온기가 손끝에 전해지며 기분 좋게 골골거려요',
  namePrompt: '이 한옥에서 함께 부를 이름을 정해 주세요',
  namePlaceholder: '별명을 적어 주세요 (최대 12자)',
  nameInputA11y: '반려 친구 별명 입력',
  startCta: '이대로 시작하기',
  startCtaA11y: '설정한 별명으로 대청마루 바로 시작하기',
} as const;

export const V5_SARANG_LP_COPY = {
  title: '사랑방 축음기 LP',
  playingLabel: '돌아가는 중',
  pausedLabel: '잠시 멈춤',
  idleTrackLabel: '들을 곡을 골라 바늘을 얹어 보세요',
  playA11y: '축음기 음악 재생',
  pauseA11y: '축음기 음악 일시정지',
  prevA11y: '이전 LP 곡',
  nextA11y: '다음 LP 곡',
  passLockedBadge: '패스',
  dotolryeongBadge: '도톨령 반응',
  dotolryeongExpressions: {
    idle: '귀 쫑긋',
    playing: '끄덕끄덕',
    paused: '가만히 귀 기울임',
    focusRunning: '차분히 곁 지킴',
    focusDone: '따뜻한 미소',
  } as const,
  dotolryeongByTrack: {
    bgm_01_daecheong_morning: '아침 햇살 선율에 도톨령이 밤색 모자를 살짝 흔들어요.',
    bgm_02_eaves_rain_tea: '빗소리 박자에 맞춰 도톨령이 차분히 고개를 끄덕여요.',
    bgm_03_sarangbang_focus: '등불 아래 집중 선율이 흐르자 도톨령이 조용히 곁을 지켜요.',
    bgm_04_agungi_winter_hearth: '따뜻한 겨울 온돌 가락에 도톨령 눈이 반달처럼 접혀요.',
    bgm_05_backyard_bamboo: '대나무 바람 소리가 나자 도톨령이 귀를 쫑긋 세워요.',
    bgm_06_moonlight_feast: '달빛 잔치 가락이 울리자 도톨령이 작게 발장단을 맞춰요.',
  } as Readonly<Record<V5BgmTrackId, string>>,
  dotolryeongFocusRunning: '집중 시간이 흐르는 동안 도톨령이 조용히 책상 곁을 지켜요.',
  dotolryeongFocusDone: '차분한 집중을 마쳐 도톨령이 따뜻한 박수를 보내요.',
  dotolryeongIdle: '축음기 바늘을 올리면 도톨령이 선율에 맞춰 반응해요.',
} as const;

export const V5_KITCHEN_BAKING_COPY = {
  stages: {
    knead: {
      stepLabel: '1단계 · 반죽 톡톡',
      caption: '말랑한 시루 반죽을 손끝으로 톡톡 두드려 공기를 빼요',
      cta: '반죽 톡톡 두드리기',
      poksomMood: '폭솜 · 귀 쫑긋',
      poksomReaction: '폭솜이 접힌 왼쪽 귀를 까딱이며 반죽 결을 살펴봐요.',
    },
    bake: {
      stepLabel: '2단계 · 화로 굽기',
      caption: '아궁이 불씨와 하얀 김 사이로 시루떡이 노릇하게 익어가요',
      cta: '화로 불길 살리기',
      poksomMood: '폭솜 · 군침 꿀꺽',
      poksomReaction: '모락모락 피어오른 고소한 김에 폭솜 코끝이 들썩여요.',
    },
    glaze: {
      stepLabel: '3단계 · 꿀 바르기',
      caption: '노릇하게 구운 시루떡 위에 황금빛 꿀을 반짝이게 발라요',
      cta: '황금 꿀 발라 완성하기',
      poksomMood: '폭솜 · 감탄 반짝',
      poksomReaction: '폭솜이 황금빛 꿀 윤기를 보며 눈을 동그랗게 반짝여요.',
    },
  } as const,
  doneMood: '폭솜 · 뿌듯한 웃음',
  doneReaction: '방금 구운 꿀시루떡 향기에 폭솜이 두 앞발을 모아 반겨요.',
  reBakeCta: '새 반죽으로 다시 굽기',
} as const;

export const V5_YARD_ATMOSPHERE_COPY = {
  title: '앞마당 실시간 날씨와 처마 풍경',
  liveSourceLabel: '실시간 연동',
  previewSourceLabel: '미리보기 중',
  chimeButtonLabel: '처마 풍경 흔들기',
  chimeButtonA11y: '처마 끝 황동 풍경 흔들어 맑은 소리 듣기',
  timeOfDayLabels: {
    morning: '아침 햇살',
    day: '한낮 볕',
    sunset: '노을빛 저녁',
    night: '고요한 밤',
  } as Readonly<Record<TikiTakaTimeOfDay, string>>,
  jolguBadge: '졸구 반응',
  jolguByWeather: {
    clear: '맑은 앞마당 볕 아래 졸구가 나른하게 기지개를 켜요.',
    rain: '처마 끝 빗방울 소리에 졸구가 처마 밑으로 몸을 기대요.',
    snow: '하얀 눈송이가 내리자 졸구가 코끝에 닿은 눈을 바라봐요.',
    fog: '낮게 깔린 물안개 사이로 졸구가 천천히 숨을 고르고 있어요.',
    wind: '솔바람이 스칠 때마다 졸구가 풍경 소리에 귀를 기울여요.',
  } as Readonly<Record<WeatherKind, string>>,
  jolguSunsetReaction: '노을빛이 마당 흙결을 물들이자 졸구가 포근히 눈을 감아요.',
  jolguChimeReaction: '황동 풍경이 맑게 울리자 졸구가 졸린 눈을 살짝 떠요.',
} as const;

export const V5_JANGDOK_COPY = {
  title: '장독대 온기 숙성',
  noPunishmentBadge: '시간이 지나도 쉬지 않아요 · 0-처벌 온기 숙성',
  crockTapCta: '옹기 뚜껑 톡톡 살피기',
  crockTapA11y: '장독대 옹기 뚜껑을 살짝 두드려 숙성 온기 더하기',
  ppogwinBadge: '뽀귄 반응',
  crocks: {
    yuja_tea: {
      label: '유자청 항아리',
      aroma: '달콤하고 상큼한 황금빛 유자 향',
    },
    plum_syrup: {
      label: '꿀매실 항아리',
      aroma: '맑고 청량한 초록 매실 향',
    },
    doenjang: {
      label: '전통 장 항아리',
      aroma: '햇볕을 오래 머금은 구수한 장 향',
    },
  } as const,
  stageLabels: {
    1: '갓 담근 온기',
    2: '은은히 익는 중',
    3: '깊어지는 향기',
    4: '온기 숙성 완성',
  } as const,
  ppogwinByStage: {
    1: '뽀귄이 옹기 배에 귀를 대고 첫 숨 소리를 들어요.',
    2: '뚜껑 틈으로 달큰한 향이 스며 나오자 뽀귄이 반짝 웃어요.',
    3: '햇볕 온기가 항아리마다 고르게 배어 뽀귄이 신이 났어요.',
    4: '부드럽게 잘 익은 향기에 뽀귄이 작은 나무 숟가락을 챙겨요.',
  } as const,
} as const;

export const V5_ATTIC_SEAL_COPY = {
  chipLabel: '다락방 도장함',
  chipA11y: '다락방 18종 기억도장 밀랍 찍기 및 엽서함 열기',
  modalTitle: '다락방 기억도장 · 엽서함',
  modalSubtitle: '도장을 고른 뒤 밀랍을 꾹 눌러 한옥의 하루를 남겨 보세요',
  tabSeals: '기억 도장 18종',
  tabPostcards: '나들이 엽서함',
  stampButtonIdle: '밀랍 꾹 찍기',
  stampButtonStamped: '밀랍 다시 꾹 찍기',
  stampButtonA11y: '선택한 기억도장을 밀랍에 꾹 찍기',
  stampedBadge: '밀랍 인장 완료',
  readyBadge: '찍어 보기 가능',
  progressPrefix: '남긴 기억도장 ',
  phase1MotifFallback: '한옥의 따뜻한 하루를 담아낸 붉은 밀랍 인장',
  stampedWhisper: '붉은 밀랍 위에 선명한 기억도장 무늬가 포근히 새겨졌어요.',
  postcardArrivedBadge: '도착한 엽서',
  postcardPendingBadge: '도장 먼저 도착',
} as const;

export const V5_GATE_MAILBOX_COPY = {
  chipLabel: '나들이 우편함',
  chipA11y: '대문 나들이 우편함 열어 도착한 엽서 보기',
  badgePrefix: '우편함 ',
  badgeSuffix: '통',
  modalTitle: '대문 나들이 우편함',
  modalSubtitle: '길 위에서 보내온 엽서를 꺼내 보고 새 나들이를 배웅해 보세요',
  farewellCta: '따뜻하게 새 나들이 배웅하기',
  farewellA11y: '대문에서 새 나들이 배웅하기',
  farewellDoneLabel: '이미 나들이 배웅을 마쳤어요',
  farewellWhisper: '보자기 매듭을 꼭 여며 주고 대문 밖 돌담길까지 손을 흔들었어요.',
  postcardCountLabel: '도착한 엽서',
  emptyFallback: '첫 나들이를 배웅하면 돌담길 너머에서 엽서가 도착해요.',
} as const;

export function formatAtticProgressLabel(stampedCount: number, totalCount: number): string {
  return `${V5_ATTIC_SEAL_COPY.progressPrefix}${stampedCount}/${totalCount}`;
}

export function formatGateMailboxBadge(count: number): string {
  return `${V5_GATE_MAILBOX_COPY.badgePrefix}${count}${V5_GATE_MAILBOX_COPY.badgeSuffix}`;
}

export const V5_SHARE_POSTCARD_COPY = {
  cardBrandTitle: '오늘의 몽망이 엽서',
  weatherPrefix: '한옥 날씨 · ',
  stampLabel: '기억 도장',
  stampDaySuffix: '일째 머문 기록',
  speakerSuffix: ' 한마디',
  dateSealLabel: '날짜 도장',
  shareButtonIdle: '한 번 눌러 엽서 나누기',
  shareButtonBusy: '엽서를 준비하고 있어요',
  shareButtonA11y: '오늘의 몽망이 엽서 한 번 눌러 나누기',
  ratioA11yPrefix: '엽서 비율 ',
  openShareCta: '오늘의 몽망이 엽서 나누기',
  openShareA11y: '오늘의 몽망이 엽서 공유 카드 열기',
  modalTitle: '오늘의 몽망이 엽서',
  defaultStampTitle: '오늘의 한옥 온기 도장',
} as const;

export function formatPostcardRatioA11y(labelKo: string): string {
  return `${V5_SHARE_POSTCARD_COPY.ratioA11yPrefix}${labelKo}`;
}

export function formatPostcardWeatherPill(weatherLabelKo: string): string {
  return `${V5_SHARE_POSTCARD_COPY.weatherPrefix}${weatherLabelKo}`;
}

export function formatPostcardStampDay(day: number): string {
  return `${day}${V5_SHARE_POSTCARD_COPY.stampDaySuffix}`;
}

export function formatPostcardSpeakerLabel(friendLabelKo: string): string {
  return `${friendLabelKo}${V5_SHARE_POSTCARD_COPY.speakerSuffix}`;
}

export const V5_SHEET_CHROME_COPY = {
  backdropCloseA11y: '바깥 영역을 눌러 닫기',
} as const;

export const V5_AUDIO_ACOUSTIC_COPY = {
  indoorHint: '실내 방에서는 바깥 날씨 소리가 잔잔하게 줄어들어요',
  outdoorHint: '바깥 마당에서는 처마 바람과 날씨 소리가 생생하게 들려요',
} as const;
