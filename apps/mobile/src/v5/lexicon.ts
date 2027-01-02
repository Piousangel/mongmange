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

  // UI labels & accessibility copy (centralized for easy Korean & i18n separation)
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
  mixerSingleHint: '기본 배경음악 3곡과 날씨 소리 1가지를 자유롭게 들을 수 있어요',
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
} as const;

export function formatKeyPreviewDescription(zoneLabelKo: string): string {
  return `${zoneLabelKo}은 ₩4,900 한옥 온채 열쇠로 평생 열어 둘 수 있어요.`;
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
