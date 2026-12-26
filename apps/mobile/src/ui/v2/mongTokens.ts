// 몽망이 UI 키트 v2 정본 토큰(01-UI-COMPONENT-CRAFT-BIBLE.md 1:1 준수).
// 한지 서실 × 3D 부클 플러시 · WCAG AA/AAA 실측 대비율 유지.
export const MONG_COLORS = {
  // 한지 & 원목 서실 서피스 (Day)
  hanjiBase: '#F7F2E8',
  hanjiElevated: '#FFFDF8',
  hanjiWarmTint: '#EFE6D5',
  hanjiCardBorder: '#DDD0BC',
  hanjiCardLip: '#C8B69D',
  woodFrame: '#8C6242',
  woodDeep: '#5C3D28',
  woodRim: '#B98B62',
  woodFloorTop: '#D9BE98',
  woodFloorMid: '#C7A479',

  // 먹빛 텍스트 & 선
  inkPrimary: '#231F1C',
  inkSecondary: '#5F554C',
  inkMuted: '#6B6056',
  hairline: 'rgba(92, 61, 40, 0.14)',
  specularTop: 'rgba(255, 255, 255, 0.72)',

  // 촉각 CTA & 낙관 강조
  sealRed: '#B83B22',
  sealRedLip: '#842614',
  sealRedSoft: '#FBEAE5',
  boucleCharcoal: '#1C1B1A',
  boucleLip: '#090808',
  inkDropBlue: '#3A5A78',
  inkDropLip: '#263E54',
  inkDropSoft: '#E6EFF6',
  inkDropBorder: '#B7CDE0',

  // 약속/안전 포레스트 그린
  promiseBg: '#EEF4EE',
  promiseBorder: '#B3CBB8',
  promiseLip: '#7FB292',
  promiseInk: '#1D4B2E',

  // 밤 서피스 (21:00~05:59 고요한 밤)
  nightSurface: '#141A2C',
  nightCard: '#1D263E',
  nightCardBorder: '#354368',
  nightCardLip: '#0B0F1A',
  nightText: '#EFE8DA',
  nightTextSub: '#A9A295',
  nightGold: '#C9A45C',
  nightGoldDeep: '#96722E',

  // 4시간대 서실 창가 하늘
  windowSky: {
    morning: ['#FDEBD0', '#F7D7B5', '#E8C5A8'],
    day: ['#D9EEF8', '#EDF6EE', '#F5EBDC'],
    sunset: ['#F3B37A', '#E68A6E', '#8F6A7E'],
    night: ['#141A2C', '#1C2540', '#0D1120'],
  },
} as const;
