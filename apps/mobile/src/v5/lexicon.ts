// v5.0 Easy Everyday Korean Lexicon (Zero Obscure Hanja)
// Replaces v4.2 Hanja-heavy labels with warm everyday Korean understood in 0.5 seconds.

export const BANNED_OBSCURE_HANJA_TERMS = [
  '서실',
  '낙관',
  '落款',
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
} as const;

export type HanokLexiconKey = keyof typeof HANOK_LEXICON;

const CJK_IDEOGRAPH_RE = /[\u4E00-\u9FFF]/;

export function containsObscureHanja(text: string): boolean {
  if (!text) return false;
  if (CJK_IDEOGRAPH_RE.test(text)) return true;
  return BANNED_OBSCURE_HANJA_TERMS.some((term) => text.includes(term));
}

const LEGACY_TERM_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/처마의\s*비\s*[·・]\s*簷雨/g, HANOK_LEXICON.eavesRain],
  [/簷雨/g, HANOK_LEXICON.eavesRain],
  [/소한\s*[·・]\s*맑음/g, HANOK_LEXICON.winterClear],
  [/溫爐/g, HANOK_LEXICON.warmHearth],
  [/온로/g, HANOK_LEXICON.warmHearth],
  [/五友/g, HANOK_LEXICON.fiveFriends],
  [/오우/g, HANOK_LEXICON.fiveFriends],
  [/落款/g, HANOK_LEXICON.memorySeal],
  [/낙관/g, HANOK_LEXICON.memorySeal],
  [/서실/g, HANOK_LEXICON.studyRoom],
  [/다과/g, HANOK_LEXICON.snacksAndTea],
  [/보자기\s*여정/g, HANOK_LEXICON.outingJourney],
];

export function normalizeToEasyKorean(text: string): string {
  let out = text;
  for (const [re, replacement] of LEGACY_TERM_REPLACEMENTS) {
    out = out.replace(re, replacement);
  }
  return out;
}
