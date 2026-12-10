// V6a 마음 벡터 heart[8] → 빗 자세 · 먹 기미 · 버릇(숫자는 화면·문구·접근성 라벨에 0 — 이 모듈은 값만 돌려주고 글자를 만들지 않는다).
// 근거: heart-grain-48 5-2(heart = 가족 +1 누적, 감쇠 없음) · 3절 가족별 빗 기울기(들뜸 +6°·가라앉음 −8°까지) · rollout V6a ·
// concept-review 118행(이레 스냅숏마다) · 03-design-7-9 28밤 표(첫 이레 7 = 빗 자세, 둘째 이레 14 = 첫 버릇, 셋째 이레 21 = 먹 기미).
// 12-02 결정(몸 모양·크기 날마다 불변)이 이긴다: 윤곽·크기는 건드리지 않고 ① 정지 빗 각도 ±LEAN_MAX_DEG ② 고임 먹의 엷은 색 기운(OKLab 크로마 ≤ TINT_MAX_C,
// 명도 그대로) ③ 이미 있는 가족 몸짓 하나를 가끔 보이는 것만 허용한다. 애도 날은 ②③을 끈다(기존 애도 규칙이 이긴다).
// 값은 이레 경계(스냅숏 시점)의 heart로만 계산해 날마다 흔들리지 않는다(heartAtIre).
import { FAMILIES, familyOf, type FamilyId } from './lexicon';
import { IRE_NIGHTS, boundaryProgress, type V3State, type Word } from './state';

/** 빗 자세가 열리는 이레(첫 이레 아침 = 스냅숏 1) */
export const LEAN_FROM_IRE = 1;
/** 첫 버릇이 열리는 이레(14번째 아침) */
export const HABIT_FROM_IRE = 2;
/** 먹 기미가 보이기 시작하는 이레(21번째 아침) */
export const TINT_FROM_IRE = 3;
/** 정지 빗 각도 상한(도). 설계 3절 몸짓 값(+6·−8)의 절반쯤 — 쉬는 자세는 몸짓보다 작아야 한다 */
export const LEAN_MAX_DEG = 4;
/** 먹 기미 상한(OKLab 크로마). 먹 토큰의 C 0.035보다 훨씬 작은 '기운'이다 */
export const TINT_MAX_C = 0.012;
/** 기미를 얹는 정해진 먹 = CHAR2 고임 먹(중성 회색). 앱은 이 값 대신 tint를 쓴다 */
export const TINT_BASE = '#3E3E3E';
/** 버릇으로 되풀이하지 않는 가족(PM 리뷰 12-10): 가라앉음 몸짓이 47초마다 돌아오면 '슬픔이 깊어졌다'로 읽힌다(heart-grain M4). 기울기·기미에는 그대로 센다 */
const NO_HABIT: ReadonlySet<FamilyId> = new Set<FamilyId>(['low']);
/** 말이 이만큼 쌓이면 기울기·기미가 상한에 닿는다(적을 땐 비례해서 약하다) */
const SATURATE_WORDS = 14;

/** 가족별 쉬는 빗 기울기 목표(도, 위가 +). 설계 3절 표의 방향: 들뜸 위로 · 가라앉음 아래로 · 뾰족·나날은 곧게(살짝 위) */
const LEAN_DEG: Record<FamilyId, number> = { bright: 6, warm: -2, spiky: 2, low: -8, nature: 3, home: 0, kin: -1, days: 1 };
/** 가족별 먹 기미 방향(OKLab a·b, 단위 길이로 맞춤). 가족마다 다르다 */
const TINT_DIR: Record<FamilyId, [number, number]> = {
  bright: [0.2, 1],
  warm: [0.8, 0.6],
  spiky: [1, -0.15],
  low: [-0.3, -1],
  nature: [-1, 0.4],
  home: [0.45, 0.2],
  kin: [0.7, -0.7],
  days: [-1, -0.25],
};

export interface HeartLook {
  /** 정지 빗 각도에 더할 도(±LEAN_MAX_DEG). 0 = 기본 자세 */
  lean: number;
  /** 고임 먹 색(#RRGGBB, TINT_BASE에서 아주 조금 다름). null = 기본 먹 */
  tint: string | null;
  /** 버릇 = 보이는 몸짓의 가족(앱이 기존 몸짓 CUE로 옮긴다). null = 없음 */
  habit: FamilyId | null;
}

export const HEART_LOOK_NEUTRAL: HeartLook = { lean: 0, tint: null, habit: null };

export interface HeartLookOpts {
  /** 지금까지 지난 이레 경계(0~4) = floor(깬 밤 수 / 7) */
  ire: number;
  /** 애도 날: 기미·버릇 끔 */
  mourn?: boolean;
}

/** 이레 경계(밤 수) 이하에 쓴 말만 센 마음 벡터. 저장된 sense로만 계산한다(R5) */
export function heartAtIre(words: readonly Pick<Word, 'night' | 'sense'>[], ire: number): Record<FamilyId, number> {
  const out = Object.fromEntries(FAMILIES.map((f) => [f, 0])) as Record<FamilyId, number>;
  for (const w of words) {
    if (w.night > ire * IRE_NIGHTS) continue;
    const f = familyOf(w.sense);
    if (f) out[f] += 1;
  }
  return out;
}

// ── OKLab ↔ sRGB(먹 기미 계산용 최소판) ──
const toLin = (u: number) => (u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4);
const fromLin = (u: number) => (u <= 0.0031308 ? u * 12.92 : 1.055 * u ** (1 / 2.4) - 0.055);

function tintedHex(base: string, da: number, db: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => toLin(parseInt(base.slice(i, i + 2), 16) / 255)) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s + da;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s + db;
  const l3 = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m3 = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s3 = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const lin = [4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3, -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3, -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3];
  return '#' + lin.map((u) => Math.round(Math.min(1, Math.max(0, fromLin(u))) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/**
 * 마음 벡터 → 보이는 값. 순수·결정적. 가족 비율이 방향을, 쌓인 말 수가 세기(상한 있음)를 정한다.
 * 동수 최다 가족은 FAMILIES 순서가 먼저다(이레 경계라 '더 최근' 비교는 쓰지 않는다)
 */
export function heartLookOf(heart: Readonly<Record<FamilyId, number>>, opts: HeartLookOpts): HeartLook {
  let total = 0;
  for (const f of FAMILIES) total += Math.max(0, heart[f] ?? 0);
  if (total <= 0 || opts.ire < LEAN_FROM_IRE) return HEART_LOOK_NEUTRAL;
  const sat = Math.min(1, total / SATURATE_WORDS);
  let lean = 0;
  let da = 0;
  let db = 0;
  let top: FamilyId | null = null;
  let topN = 0;
  for (const f of FAMILIES) {
    const n = Math.max(0, heart[f] ?? 0);
    if (n > topN && !NO_HABIT.has(f)) {
      topN = n;
      top = f;
    }
    const share = n / total;
    lean += share * LEAN_DEG[f];
    da += share * TINT_DIR[f][0] / Math.hypot(...TINT_DIR[f]);
    db += share * TINT_DIR[f][1] / Math.hypot(...TINT_DIR[f]);
  }
  const leanOut = Math.round(Math.max(-LEAN_MAX_DEG, Math.min(LEAN_MAX_DEG, lean * sat * (LEAN_MAX_DEG / 8))) * 10) / 10;
  const mourn = !!opts.mourn;
  return {
    lean: leanOut,
    tint: !mourn && opts.ire >= TINT_FROM_IRE ? tintedHex(TINT_BASE, da * TINT_MAX_C * sat, db * TINT_MAX_C * sat) : null,
    habit: !mourn && opts.ire >= HABIT_FROM_IRE ? top : null,
  };
}

/** 세이브 → 지금 보일 값: 마지막 깸 경계의 깬 밤 수로 이레를 센다(공방·정과 같은 경계 — 이번 깸에 쓴 말은 다음 이레부터) */
export function heartLookOfState(s: V3State, mourn = false): HeartLook {
  const ire = Math.floor(boundaryProgress(s.v3, s.sim).slept / IRE_NIGHTS);
  return heartLookOf(heartAtIre(s.v3.words, ire), { ire, mourn });
}
