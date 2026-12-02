// V12a 2.5D 몸 빛(D-26 아트: 몸은 2D 수묵 + 빛 한 방향·그림자·두께, 정반사 없음 — docs/creative/3d-vs-2d/review.md 3-2).
// 몸 칠(단일 coverage) 위에 확산광 한 겹 + 바닥 그림자 둘(빛 방향 그림자·접촉 그림자) + 눈 구멍 위쪽 안 그림자.
// 규칙: ① 빛은 **화면에 고정된 왼쪽 위 한 방향**(시드·체형·기울기와 무관) ② 몸 안 확산광 명도 차 ≤ 0.08(OKLab L) — 세기 상한을
// 여기서 자른다(clamp) ③ 정반사·밝은 점 없음(셰이더에 거듭제곱 하이라이트 항이 없다) ④ 몸 폭 48pt 이하에서는 끔(D-24 LOD와 겹치지 않게),
// 48→60pt 선형으로 켜짐 ⑤ 정적 — 모션 줄이기와 무관. 플래그 `bodyLight`(기본 꺼짐). 꺼짐 = 렌더 노드 자체를 넣지 않음(픽셀 동일).
// 순수 TS(React·Skia 없음). 값은 후보이고 아트 판정(docs/app/v12a/README.md) 뒤 확정한다.

/** 몸 빛이 켜지기 시작하는 몸 폭(pt, 이하 = 끔)과 다 켜지는 몸 폭 */
export const BODY_LIGHT_RAMP = { offAtOrBelowPt: 48, fullPt: 60 } as const;

/** 확산 세기 후보(아트 판정용). 1 = 상한(명도 차 ≤ 0.08을 시험으로 고정한 값) */
export const BODY_LIGHT_LEVELS = { low: 0.5, mid: 0.75, high: 1 } as const;
export type BodyLightLevel = keyof typeof BODY_LIGHT_LEVELS;
/** 낮·밤 세기 한 쌍. 렌더러는 night(0..1)로 **연속 보간**한다(전환 중 튀지 않게) */
export interface BodyLightPair {
  day: number;
  night: number;
}
/**
 * [PM 11-25 아트 판정, 잠정 — 실기기 V20에서 확정] 기본 = mid 0.75, 낮만 high 1(낮 몸이 거의 검어 효과가 묻힘).
 * 둘 다 상한 1 안이라 확산 ≤ 8% 시험(세기 1)이 덮는다
 */
export const BODY_LIGHT_DEFAULT: BodyLightPair = { day: BODY_LIGHT_LEVELS.high, night: BODY_LIGHT_LEVELS.mid };

export const BODY_LIGHT = {
  /** 빛을 향하는 단위 벡터(화면 좌표 x 오른쪽·y 아래·z 화면 밖). 왼쪽 위 앞 — 한지 셰이더 아침 빛 uv(0.1, 0)과 같은 쪽 */
  dir: [-0.5, -0.62, 0.6] as const,
  /** 돔 납작함: 먹 막은 얇다 — 법선 z를 키울수록 면 가운데가 평평하고 기울기는 가장자리에 모인다 */
  flat: 1.6,
  /** 세기 1에서 밝힘(빛 쪽, 빛 색으로 섞는 비율)·어둡힘(반대쪽, 검정으로 섞는 비율) 상한. 낮·밤 */
  lift: { day: 0.065, night: 0.09 },
  sink: { day: 0.04, night: 0.075 },
  /** 빛 색: 낮 = 한지 빛, 밤 = 몸 테 빛(새 색을 만들지 않는다) */
  lightDay: '#EFE8DA',
  lightNight: '#E9E2D2',
  /** 빛 방향 그림자(오른쪽 아래로 기운 흐린 타원). W 단위, 바닥 중심 기준. 색·불투명도 모두 night로 연속 보간 */
  cast: { dx: 0.16, dy: 0.035, rx: 0.58, ry: 0.075, skewDeg: -28, sigmaW: 0.06, day: 0.26, night: 0.55, colorDay: '#5A4A36', colorNight: '#05070D' },
  /** 접촉 그림자(바닥에 닿은 곳). 몸 아래에 깔려 가장자리에서만 보인다 */
  contact: { dx: 0.02, dy: 0.004, rx: 0.36, ry: 0.022, sigmaW: 0.015, day: 0.55, night: 0.6, color: '#000000' },
  /** 눈 구멍 두께: 구멍 위쪽 안의 담묵 그림자(구멍을 위로 shift × 눈 지름만큼 민 사본과 겹친 띠). 낮만(밤 눈은 감은 호) */
  eye: { shift: 0.7, dx: 0.012, sigmaW: 0.012, opacity: 0.5, color: '#6B5F4E' },
} as const;

/** 확산 세기 후보 이름 또는 수 → 0..1(상한 1에서 자른다: 명도 차 8% 상한을 넘는 값은 만들 수 없다) */
export function bodyLightLevel(level: BodyLightLevel | number | null | undefined): number {
  if (level === null || level === undefined) return 0;
  const v = typeof level === 'number' ? level : BODY_LIGHT_LEVELS[level];
  if (!(v > 0)) return 0;
  return Math.min(1, v);
}

/** 세기 입력(후보 이름·수·낮밤 쌍) → 낮밤 쌍(각각 0..1에서 자름). 수·이름은 낮밤 같은 값 */
export function bodyLightPair(level: BodyLightLevel | number | BodyLightPair | null | undefined): BodyLightPair {
  if (level !== null && typeof level === 'object') return { day: bodyLightLevel(level.day), night: bodyLightLevel(level.night) };
  const v = bodyLightLevel(level);
  return { day: v, night: v };
}

/** 그 프레임의 세기: 낮밤 쌍을 night(0..1)로 선형 보간 */
export function bodyLightLevelAt(day: number, nightLv: number, night: number): number {
  'worklet';
  const n = Math.min(1, Math.max(0, night));
  return day + (nightLv - day) * n;
}

/** 몸 폭(pt) → 빛 램프(0 = 끔). 48 이하 0, 60 이상 1 */
export function bodyLightT(bodyPt: number): number {
  'worklet';
  if (!(bodyPt > 48)) return 0;
  return Math.min(1, (bodyPt - 48) / 12);
}

/** 빛 방향 단위 벡터(렌더러 uniform) */
export function bodyLightDir(): [number, number, number] {
  const [x, y, z] = BODY_LIGHT.dir;
  const n = Math.hypot(x, y, z);
  return [x / n, y / n, z / n];
}

/**
 * 몽망이 양감 v4.1(12-02 피드 결정 '수정된 (다)' + docs/design/deliberation/2026-12-core3/d-volume/README.md v3~v4.1).
 * V12a 규칙(정반사 0·몸 안 명도 차 ≤ 0.08·빛 한 방향) 안에서 무광 먹 농담으로 바꾸는 파라미터다. 단위 = d-volume 합성 단위(몸 W 기준 px 비율 아님).
 * [잠정] 렌더 반영(갈필 윤곽·먹 물듦·빗 붓선 셰이더/리본)은 남은 일 — 지금은 토큰과 시험만. '윤기·광택'으로 다시 열지 않는다(아트 조건).
 */
export const BODY_VOLUME = {
  /** 정반사 항 없음(셰이더에 하이라이트 항이 없다 — body-light-src 시험) */
  specular: 0,
  /** 몸 안 명도 차 상한(OKLab 명도 차). v4.1 측정 0.064·0.056·0.070·0.049 */
  maxDeltaL: 0.08,
  /** 빛 쪽 밝힘 배율(v3: 위쪽 하이라이트를 줄이고 어둡힘은 그대로) */
  liftScale: 0.35,
  /** 갈필 윤곽: 두께 출렁 범위, 붓을 떼는 끊김 비율, 마른 구간의 안팎 틈 폭(일정 간격 금지 — 솔기처럼 보임) */
  outline: { widthMin: 0.5, widthMax: 2.2, breakFrac: 0.035, dryGap: 0.7 },
  /** 종이 쪽으로 번진 짧은 먹 물듦(경로 밖 거리·알파). 등방 — 실·섬유 모양 0('털' 읽힘) */
  bleed: { min: 0.2, max: 0.7, alphaMin: 0.04, alphaMax: 0.11, fibers: 0 },
  /** 머리 빗 세 가닥 = 붓 한 획 면 채우기: 두께 출렁 ±10%, 끝 30%에 마른 결 2줄(종이 비침 알파), 끝 갈래 0(손가락·발톱 읽힘) */
  comb: { wobble: 0.1, dryTail: 0.3, grainLines: 2, grainAlpha: 0.55, splitTips: 0 },
  /** 접지 그림자 최고 알파(종이 결에 먹임) */
  groundShadowAlpha: 0.18,
  /** 애도 날 카드 무광: 확산광 0(농담만) */
  griefDiffuse: 0,
  /** 갈필·빗 무늬 시드는 몸마다 고정(프레임마다 바꾸면 깜빡임) */
  seedPerBody: true,
} as const;

/** 양감 v4.1의 빛 쪽 밝힘 상한(낮·밤) = V12a lift × liftScale */
export function volumeLift(k: 'day' | 'night'): number {
  return BODY_LIGHT.lift[k] * BODY_VOLUME.liftScale;
}

/** 양감 v4.1 '단위' = d-volume 합성 단위 = 몸 폭의 1/100(12-03 밤 몸 '1.6 W/100 단위') */
export const VOLUME_UNIT_W = 0.01;

/**
 * 12-03 밤 몸 스파이크 확정안(DECISIONS 2026-12-03). v3 밤 홈(플래그 conceptV3)에서만 쓴다 — 옛 PALETTE.night(회색 몸 #7E7973)은
 * v2 화면 그대로(운영). 확산광 #2A2825→#1A1917(몸 안 명도 차 ≤ 8%, 정반사 0), 떠 있는 흰 빛·흰 구슬 0
 */
export const NIGHT_BODY_V3 = {
  body: '#211F1D',
  diffuseHi: '#2A2825',
  diffuseLo: '#1A1917',
  /** 따뜻한 미색 얇은 테 알파  .75 · 1.6 단위(64pt 몸에서 약 1pt) */
  rim: '#E6D3AE',
  rimAlpha: 0.75,
  rimW: 1.6 * VOLUME_UNIT_W,
  /** 눈(모양·크기·자리 규칙 그대로, 밝기만 낮춘 미색) */
  eye: '#C9B999',
  /** 몸 뒤 바탕 남색 밝힘: 가운데 알파  .6 → 가장자리 0. r = 몸 실제 폭 대비 반경 [추정 — 스파이크 합성 값 미기록] */
  glow: '#2C3859',
  glowAlpha: 0.6,
  glowR: 0.95,
} as const;

/**
 * 갈필 윤곽 근사(앱 렌더 — 셰이더 대신 '윤곽 두께 변화 + 엷은 바깥 번짐', 실루엣 경로 그대로). 핵 윤곽을 안쪽으로만 칠하는 선 셋:
 * thin(0.5단위, 붓 뗀 끊김 2~3곳 = 둘레의 3.5%) · mid · thick(2.2단위) — mid·thick은 고르지 않은 대시(on/off, 일정 간격 금지 — 솔기로 읽힘)라
 * 겹친 두께가 둘레를 따라 0.5~2.2로 출렁인다. 길이 단위 = W(핵 크기 1 경로), 합 = 둘레. seed는 몸마다 고정(깜빡임 0)
 */
export function volumeOutline(seed: number, perimeter: number): {
  widths: [number, number, number];
  thin: number[];
  mid: number[];
  thick: number[];
  bleedSigma: number;
  bleedAlpha: number;
} {
  let st = (seed | 0) ^ 0x2c1b3c6d;
  const rnd = () => {
    // mulberry32 — 결정적, 플랫폼 무관
    st = (st + 0x6d2b79f5) | 0;
    let t = Math.imul(st ^ (st >>> 15), 1 | st);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const dash = (pairs: number, onK: number) => {
    const raw: number[] = [];
    for (let i = 0; i < pairs; i++) raw.push(onK * (0.4 + 1.2 * rnd()), 0.4 + 1.2 * rnd());
    const sum = raw.reduce((a, b) => a + b, 0);
    return raw.map((x) => (x * perimeter) / sum);
  };
  const O = BODY_VOLUME.outline;
  const k = rnd() < 0.5 ? 2 : 3;
  const gapW: number[] = [];
  for (let i = 0; i < k; i++) gapW.push(0.6 + 0.8 * rnd());
  const gapSum = gapW.reduce((a, b) => a + b, 0);
  const onW: number[] = [];
  for (let i = 0; i < k; i++) onW.push(0.6 + 0.8 * rnd());
  const onSum = onW.reduce((a, b) => a + b, 0);
  const thin: number[] = [];
  for (let i = 0; i < k; i++) thin.push((onW[i]! / onSum) * perimeter * (1 - O.breakFrac), (gapW[i]! / gapSum) * perimeter * O.breakFrac);
  const B = BODY_VOLUME.bleed;
  return {
    widths: [O.widthMin * VOLUME_UNIT_W, ((O.widthMin + O.widthMax) / 2) * VOLUME_UNIT_W, O.widthMax * VOLUME_UNIT_W],
    thin,
    mid: dash(7, 1.4),
    thick: dash(5, 0.7),
    bleedSigma: ((B.min + B.max) / 2) * VOLUME_UNIT_W,
    bleedAlpha: (B.alphaMin + B.alphaMax) / 2,
  };
}
