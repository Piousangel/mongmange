// 몽망이 UI 키트 v3 단일 절제 팔레트 정본(v3-holistic-redesign-spec.md Part A.1).
// 낮 = 한지(#F6F0E4)·표면(#FCF9F2)·먹빛(#241F1B)·유일 포인트 인주(#A83E2B).
// 밤 = 밤먹(#121826)·다크 글래스·밤 한지(#EFE9DC)·유일 포인트 등불 호박빛(#C9A46B).
// 파랑(inkDropBlue)·민트(promiseBg)·오렌지 점·CSS 바닥/하늘 그라데이션 0% 완전 제거.
export const MONG_COLORS = {
  // 낮 서피스 (Day — 한지·원목 절제)
  hanjiBase: '#F6F0E4',
  hanjiElevated: '#FCF9F2',
  hanjiWarmTint: '#EFE7D8',
  hanjiHairline: 'rgba(36, 31, 27, 0.10)',
  hanjiGlass: 'rgba(252, 249, 242, 0.86)',
  hanjiCardBorder: '#DFD4C2',
  hanjiCardLip: '#CBBCA5',
  woodFrame: '#8C6242',
  woodDeep: '#5C3D28',
  woodRim: '#B98B62',

  // 먹빛 텍스트 & 선
  inkPrimary: '#241F1B',
  inkSecondary: '#6A6056',
  inkMuted: '#6A6056',
  hairline: 'rgba(36, 31, 27, 0.10)',
  specularTop: 'rgba(255, 255, 255, 0.72)',

  // 낮 유일 포인트 — 인주 낙관 (AA+ 5.89:1 / Deep AAA 7.92:1)
  sealRed: '#A83E2B',
  sealRedDeep: '#8B2F1E',
  sealRedLip: '#8B2F1E',
  sealRedSoft: '#F7ECE8',
  boucleCharcoal: '#241F1B',
  boucleLip: '#151210',

  // 밤 서피스 (21:00~05:59 고요한 밤 — 밤먹 + 다크 글래스 + 등불 호박빛)
  nightSurface: '#121826',
  nightGlass: 'rgba(255, 255, 255, 0.06)',
  nightGlassActive: 'rgba(201, 164, 107, 0.16)',
  nightGlassBorder: 'rgba(255, 255, 255, 0.10)',
  nightCard: '#1A2236',
  nightCardBorder: 'rgba(255, 255, 255, 0.10)',
  nightCardLip: '#0B0F1A',
  nightText: '#EFE9DC',
  nightTextSub: '#B5ADA0',
  nightAmber: '#C9A46B',
  nightGold: '#C9A46B',
  nightGoldDeep: '#96722E',
} as const;
