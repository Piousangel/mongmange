// v5.0 30-Day Offline Main Story Content — 《꺼진 등불의 한옥을 다시 깨우는 30일》
// - 100% everyday warm Korean (zero obscure Hanja, <= 2 short sentences per beat).
// - Acts I–IV span Days 1–30 with deterministic memory-tag personalization and Day 26 도톨령 fallback.
import type { HanokZoneId, StoryTags, V5CharacterId, V5CompanionId, V5SnackId, WeatherKind } from './types';

export interface StoryBeatTemplate {
  readonly id: string;
  readonly day: number;
  readonly act: 1 | 2 | 3 | 4;
  readonly zone: HanokZoneId;
  readonly speaker: V5CharacterId;
  readonly titleKo: string;
  readonly buildBodyKo: (tags: StoryTags) => string;
}

export const COMPANION_NAME_KO: Readonly<Record<V5CompanionId, string>> = {
  poksom: '폭솜',
  jolgu: '졸구',
  ppogwin: '뽀귄',
  dotolryeong: '도톨령',
};

export const SNACK_NAME_KO: Readonly<Record<V5SnackId, string>> = {
  honey_sirutteok: '꿀시루떡',
  yuja_tea: '유자차',
  roasted_sweet_potato: '군고구마',
  gotgam: '곶감',
};

export const WEATHER_MOOD_KO: Readonly<Record<WeatherKind, string>> = {
  clear: '햇살 맑은 날',
  rain: '처마 끝 비 내리는 날',
  snow: '눈이 소복이 쌓인 날',
  fog: '물안개 흐르는 저녁',
  wind: '솔바람 부는 날',
};

function staticBeat(
  day: number,
  act: 1 | 2 | 3 | 4,
  zone: HanokZoneId,
  speaker: V5CharacterId,
  titleKo: string,
  bodyKo: string,
): StoryBeatTemplate {
  return {
    id: `v5_day_${String(day).padStart(2, '0')}`,
    day,
    act,
    zone,
    speaker,
    titleKo,
    buildBodyKo: () => bodyKo,
  };
}

export const STORY_BEATS_30D: readonly StoryBeatTemplate[] = [
  // Act I (Day 1–7 · Free)
  staticBeat(1, 1, 'maru', 'mongmang', '첫 등불이 켜진 마루', '오래 잠들어 있던 대청마루에 따뜻한 한지 등불이 켜졌어요. 몽망이가 천천히 기지개를 켜며 반가워해요.'),
  staticBeat(2, 1, 'kitchen', 'poksom', '폭솜의 첫 꿀시루떡', '부엌 아궁이에서 달큰한 꿀시루떡 김이 모락모락 올라와요. 폭솜이 접시를 건네며 한입 맛보래요.'),
  staticBeat(3, 1, 'yard', 'dotolryeong', '처마 아래 첫 곶감줄', '밤색 도토리 모자를 쓴 도톨령이 처마에 주황 감을 매달았어요. 햇살과 바람이 감을 천천히 익혀 줄 거예요.'),
  staticBeat(4, 1, 'yard', 'dotolryeong', '비 오는 날의 작은 소동', '처마 끝에서 빗방울이 떨어지자 도톨령이 바구니를 들고 서둘렀어요. 곶감을 걷어 두면 달콤한 재료가 남아요.'),
  staticBeat(5, 1, 'gate', 'mongmang', '대문 밖 첫 나들이', '나무 대문이 끼익 열리며 바깥 골목의 바람이 들어와요. 보자기를 챙겨 첫 나들이를 떠나 볼까요.'),
  staticBeat(6, 1, 'maru', 'mongmang', '기둥에 건 오늘의 온기', '대청마루 기둥에 나무 명패를 걸어 두었어요. 물 한 잔과 환기처럼 작은 하루 온기를 남겨 보세요.'),
  {
    id: 'v5_day_07',
    day: 7,
    act: 1,
    zone: 'maru',
    speaker: 'mongmang',
    titleKo: '일곱째 날의 작은 잔치',
    buildBodyKo: (tags) =>
      `${COMPANION_NAME_KO[tags.closestFriend]}가 ${SNACK_NAME_KO[tags.favoriteSnack]}을 들고 대청마루에 둘러앉았어요. 첫 일주일의 온기가 한옥 가득 퍼져요.`,
  },

  // Act II (Day 8–14 · Key Unlocked — 사랑방 축음기와 사라진 편지 4조각)
  staticBeat(8, 2, 'sarang', 'jolgu', '먼지 털어낸 사랑방 축음기', '졸구가 사랑방 구석에서 낡은 축음기를 꺼내 바늘을 얹었어요. 잔잔한 음악과 함께 오래된 편지 한 귀퉁이가 떨어졌어요.'),
  staticBeat(9, 2, 'sarang', 'jolgu', '첫 번째 편지 조각', '집중 책상 위 모래시계가 다 흐르자 첫 번째 편지 조각이 맞춰졌어요. 이 한옥이 예전엔 다섯 친구의 아지트였대요.'),
  {
    id: 'v5_day_10',
    day: 10,
    act: 2,
    zone: 'sarang',
    speaker: 'jolgu',
    titleKo: '두 번째 편지와 좋아하는 간식',
    buildBodyKo: (tags) =>
      `${COMPANION_NAME_KO[tags.closestFriend]}가 챙겨 온 ${SNACK_NAME_KO[tags.favoriteSnack]} 향기 사이로 두 번째 편지가 열렸어요. ${WEATHER_MOOD_KO[tags.favoriteWeather]}에 다시 모이자는 약속이 적혀 있어요.`,
  },
  staticBeat(11, 2, 'kitchen', 'poksom', '아궁이 불꽃과 옛 주전자', '폭솜이 아궁이에 장작을 넣다 낡은 주전자 밑에서 작은 열쇠 무늬를 찾았어요. 따뜻한 차 한 잔과 함께 기억이 더 선명해져요.'),
  staticBeat(12, 2, 'sarang', 'jolgu', '세 번째 편지 조각', '사랑방 이야기책 갈피에서 세 번째 편지 조각이 나왔어요. 다섯 친구가 함께 심은 유자나무 이야기가 담겨 있어요.'),
  staticBeat(13, 2, 'gate', 'jolgu', '우체부 졸구의 짧은 산책', '졸구가 대문 앞 우편함에서 마지막 편지의 실마리를 주워 왔어요. 내일이면 사랑방 편지가 모두 이어질 거예요.'),
  staticBeat(14, 2, 'sarang', 'jolgu', '완성된 네 조각의 편지', '네 조각의 편지가 한 장으로 맞춰지며 사랑방 등불이 환해졌어요. 장독대 쪽에 숨겨 둔 시간의 항아리를 열어 보래요.'),

  // Act III (Day 15–21 · Key Unlocked — 장독대의 시간과 시그니처 간식)
  staticBeat(15, 3, 'jars', 'ppogwin', '장독대 뚜껑을 여는 날', '뽀귄이 옹기 뚜껑을 톡 열자 상큼한 유자 향이 마당으로 번졌어요. 오래 기다린 시간만큼 깊은 맛이 깃들어 있어요.'),
  staticBeat(16, 3, 'jars', 'ppogwin', '유자나무에 물 주는 오후', '뽀귄과 함께 마당 한쪽 유자나무에 맑은 물을 주었어요. 잎사귀 끝에서 작은 물방울이 반짝여요.'),
  staticBeat(17, 3, 'yard', 'dotolryeong', '하얀 분이 핀 곶감', '처마 아래 매달아 둔 감에 마침내 고운 하얀 분이 피었어요. 도톨령이 조심스레 바구니에 담아 부엌으로 보냈어요.'),
  staticBeat(18, 3, 'kitchen', 'poksom', '우리 한옥만의 간식 도안', '폭솜이 곶감과 유자청을 섞어 새 간식을 쪄 보고 있어요. 따뜻한 김 사이로 고소한 냄새가 퍼져요.'),
  staticBeat(19, 3, 'jars', 'ppogwin', '작은 방석과 한지 등 도면', '뽀귄이 장독대 옆 상자에서 맞춤 가구 도면을 꺼내 보였어요. 사랑방과 마루를 포근하게 꾸밀 수 있겠어요.'),
  staticBeat(20, 3, 'maru', 'mongmang', '오후 햇살 아래 낮잠', '대청마루에 길게 누운 햇살 위로 몽망이가 동그랗게 말려 잠들었어요. 다섯 친구도 숨소리를 낮춰 곁을 지켜요.'),
  {
    id: 'v5_day_21',
    day: 21,
    act: 3,
    zone: 'kitchen',
    speaker: 'poksom',
    titleKo: '시그니처 간식 첫 시식',
    buildBodyKo: (tags) =>
      `${SNACK_NAME_KO[tags.favoriteSnack]} 곁에 새 유자 곶감 간식상이 차려졌어요. ${COMPANION_NAME_KO[tags.closestFriend]}가 환하게 웃으며 엄지를 치켜세워요.`,
  },

  // Act IV (Day 22–30 · Key Unlocked — 안개 낀 뒤뜰 연못과 30일 달빛 잔치)
  staticBeat(22, 4, 'pond', 'mongmang', '처음 열린 뒤뜰 연못길', '장독대 너머 쪽문이 열리며 대나무와 고요한 연못이 모습을 드러냈어요. 수면에 손끝을 대면 동그란 물결이 번져요.'),
  staticBeat(23, 4, 'pond', 'dotolryeong', '물안개와 반딧불이의 저녁', '뒤뜰 연못 위로 옅은 물안개가 흐르며 작은 불빛이 하나둘 떠올랐어요. 안개 낀 저녁엔 먼 길손이 찾아온대요.'),
  staticBeat(24, 4, 'pond', 'bobusang', '안개 너머 떠돌이 보부상', '등짐을 멘 계절 보부상이 대나무 숲길로 조용히 걸어 들어왔어요. 달빛 잔치에 쓸 마지막 등불 심지를 건네주네요.'),
  staticBeat(25, 4, 'sarang', 'jolgu', '회고 책자 묶기 준비', '졸구가 한 달간의 기억 도장과 쪽지를 한 권의 책으로 모으기 시작했어요. 차곡차곡 쌓인 날들이 따뜻해요.'),
  staticBeat(26, 4, 'pond', 'bobusang', '보부상의 마지막 단서', '보부상이 남긴 작은 매듭을 풀자 서른째 날 달빛 잔치의 자리가 나타났어요. 이제 모든 준비가 끝나 가요.'),
  staticBeat(27, 4, 'yard', 'dotolryeong', '마당에 거는 다섯 등불', '도톨령과 함께 처마 끝에 작은 한지 등불을 나란히 걸었어요. 바람이 불 때마다 황동 풍경이 맑게 울려요.'),
  staticBeat(28, 4, 'kitchen', 'poksom', '잔치날 간식 미리 굽기', '부엌 아궁이가 어느 날보다 환하게 타오르며 맛있는 냄새를 피워요. 폭솜과 뽀귄이 잔치 그릇을 정성스레 닦아요.'),
  staticBeat(29, 4, 'maru', 'mongmang', '서른째 밤을 기다리며', '한옥의 일곱 방마다 따뜻한 불빛이 고르게 켜졌어요. 몽망이가 마루 끝에 앉아 내일 밤 달빛을 기다려요.'),
  {
    id: 'v5_day_30',
    day: 30,
    act: 4,
    zone: 'pond',
    speaker: 'mongmang',
    titleKo: '서른째 날의 달빛 잔치',
    buildBodyKo: (tags) =>
      `${WEATHER_MOOD_KO[tags.favoriteWeather]}의 기억을 안고 ${COMPANION_NAME_KO[tags.closestFriend]}와 ${SNACK_NAME_KO[tags.favoriteSnack]}을 나누며 달빛 잔치를 열었어요. 꺼져 있던 한옥이 이제 우리의 따뜻한 집이 되었어요.`,
  },
];

export const DAY_26_DOTOLRYEONG_FALLBACK: StoryBeatTemplate = {
  id: 'v5_day_26_dotol_fallback',
  day: 26,
  act: 4,
  zone: 'yard',
  speaker: 'dotolryeong',
  titleKo: '도톨령이 전해 온 보부상의 편지',
  buildBodyKo: () =>
    '보부상이 안개 길을 지나며 도톨령에게 편지와 등불 심지를 맡겨 두고 갔어요. 덕분에 서른째 날 달빛 잔치를 무사히 준비할 수 있게 되었어요.',
};

export const ACT1_WARM_SIDE_LOOPS: readonly StoryBeatTemplate[] = [
  {
    id: 'v5_act1_loop_a',
    day: 7,
    act: 1,
    zone: 'maru',
    speaker: 'mongmang',
    titleKo: '대청마루의 평온한 오후',
    buildBodyKo: (tags) =>
      `${COMPANION_NAME_KO[tags.closestFriend]}가 ${SNACK_NAME_KO[tags.favoriteSnack]}을 나눠 먹자며 마루에 앉았어요. 오늘도 한옥은 서두르지 않고 따뜻하게 흘러가요.`,
  },
  {
    id: 'v5_act1_loop_b',
    day: 7,
    act: 1,
    zone: 'yard',
    speaker: 'dotolryeong',
    titleKo: '처마 끝 풍경과 기다림',
    buildBodyKo: () =>
      '도톨령이 처마 끝 풍경 소리를 들으며 곶감줄을 살피고 있어요. 사랑방 너머의 깊은 이야기는 열쇠가 열릴 때 자연스레 이어져요.',
  },
];
