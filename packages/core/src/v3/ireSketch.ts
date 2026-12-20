// V43 이레 그림 배치(roadmap V43, d-decision Q1 #4, c2-revise/tools/compose2.html ireShader의 배치 규칙을 순수 함수로).
// 7밤마다 그 주 일곱 사물을 **한 땅 위 한 장면**에 놓는다. 땅 모양·높이·해(하늘) 자리는 주마다 다르다.
// 그림 문법 = 먹 + 서툰 붓 사물 + 주홍 해 한 점, 사적 그림에는 애도 빛 한 점. 이 모듈은 **자리와 크기만** 낸다(그리기·색·붓은 앱 몫).
// - 결정적이다: (주, 사물 7칸, 시드)가 같으면 출력이 같다. 땅·해는 사물과 무관하게 주 + 시드로만 정한다.
// - 좌표는 폭 1, 높이 IRE_SKETCH_H인 종이 한 장 기준(위 = 0). 사물은 모두 정사각 칸(size)으로 센다.
// - 안전 여백(IRE_SAFE): 위 = 제목 자리, 아래 = 이름 자리, 양옆 여백. 모든 칸(사물·해·애도 빛)은 이 안, 서로 겹침은 IRE_OVERLAP_CAP 이하.
// - 금지(DECISIONS 12-02 '등 안 촛불은 금지 소재와 겹친다'): 남에게 가는 그림이라 불꽃·심지·등 형상 0 — 그런 id는 배치에서 빠진다.
//   출력에 불꽃·심지를 만들 칸 자체가 없다(해 = 원, 애도 빛 = 번짐 한 점).
// - 세이브 칸 0: 사물·애도 여부는 카드 차림(cardScenes)에서 다시 센다(ireWeekObjects).
import { cardScenes } from './cardScene';
import { FORBIDDEN_OBJECT_IDS, FORBIDDEN_OBJECT_WORDS } from './objects';
import { IRE_NIGHTS, foldedNights, type V3State } from './state';

/** 종이 높이(폭 1 기준). 400×500 시안과 같은 4:5 */
export const IRE_SKETCH_H = 1.25;
/** 안전 여백: y0 위 = 제목, y1 아래 = 이름 자리 */
export const IRE_SAFE = { x0: 0.06, x1: 0.94, y0: 0.125, y1: 1.16 } as const;
/** 두 칸이 겹쳐도 되는 상한(겹친 넓이 ÷ 더 작은 칸 넓이). 서툰 붓 그림자·가장자리만 닿는 정도 */
export const IRE_OVERLAP_CAP = 0.2;
/** 하늘에 두는 사물 상한(나머지 하늘 사물은 땅에 놓는다) */
export const IRE_SKY_MAX = 3;

/** 하늘에 걸리는 사물(해 반대편). 나머지는 땅 위 */
export const IRE_SKY_IDS: readonly string[] = ['crescent', 'star', 'paper-crane', 'feather', 'raincloud', 'snowflake', 'kite'];
/** 이레 그림에서 빼는 낱말: 금지 소재 낱말 + 등·불꽃·심지 계열(12-02 결정 3) */
const IRE_EXTRA_BANNED_WORDS: readonly string[] = ['lamp', 'wick', 'fire', 'torch', 'lantern'];

export interface IreBox { x0: number; y0: number; x1: number; y1: number }
export type IreLayer = 'sky' | 'back' | 'front';

export interface IreItem {
  /** 입력 일곱 칸 중 몇 번째 날(0~6) */
  slot: number;
  id: string;
  layer: IreLayer;
  /** 칸 한가운데 */
  x: number;
  y: number;
  /** 정사각 칸의 한 변 */
  size: number;
  /** 땅 사물이 서는 땅 높이(하늘 사물은 null) */
  base: number | null;
  /** 기울기(라디안) */
  rot: number;
}

export interface IreSketch {
  week: number;
  height: number;
  /** 땅선: 점 [x, y]들(왼쪽 → 오른쪽), base = 땅 평균 높이 */
  ground: { shape: IreGroundShape; base: number; points: [number, number][] };
  /** 주홍 해 한 점. tone = 앱이 PALETTE.day.accent로 칠한다 */
  sun: { x: number; y: number; r: number; tone: 'accent' };
  /** 놓일 순서(하늘 → 뒷줄 → 앞줄) */
  items: IreItem[];
  /** 애도 빛 한 점(그 주에 애도 날이 있고 사적 그림일 때만). 사물이 아니다 */
  grief: { slot: number; x: number; y: number; r: number; tone: 'grief' } | null;
}

export type IreGroundShape = 'rise' | 'hill' | 'dip' | 'slope';
const SHAPES: readonly IreGroundShape[] = ['hill', 'slope', 'rise', 'dip'];
/** 주 0~3의 땅 높이(종이 높이 대비)와 해 가로 자리: 서로 달라 네 주가 겹치지 않는다 */
const BASE_FRAC = [0.72, 0.8, 0.76, 0.83] as const;
const SUN_X = [0.3, 0.68, 0.36, 0.62] as const;
const GROUND_AMP = 0.035;
const SUN_R = 0.085;
const SUN_Y = 0.25;

export interface IreSketchOpts {
  /** 같은 주에도 아이마다 다른 땅을 쓰려는 소금(예: 카드 시드). 없으면 0 */
  seed?: number;
  /** 남에게 가는 그림: 애도 빛 0(G4) */
  shared?: boolean;
}

function rngOf(week: number, seed: number, salt: number): () => number {
  let a = (Math.imul(week, 0x9e3779b1) ^ Math.imul(seed | 0, 0x85ebca6b) ^ salt) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 이 사물 id를 이레 그림에 그려도 되는가(금지 소재·등·불꽃·심지 형상 제외) */
export function ireDrawable(id: string): boolean {
  if (FORBIDDEN_OBJECT_IDS.includes(id)) return false;
  return ![...FORBIDDEN_OBJECT_WORDS, ...IRE_EXTRA_BANNED_WORDS].some((w) => id.includes(w));
}

/** 칸의 모서리 상자(해·애도 빛은 지름 2r 정사각) */
export function ireBoxOf(o: { x: number; y: number } & ({ size: number } | { r: number })): IreBox {
  const h = 'r' in o ? o.r : o.size / 2;
  return { x0: o.x - h, y0: o.y - h, x1: o.x + h, y1: o.y + h };
}

/** 두 상자의 겹침 비율(겹친 넓이 ÷ 더 작은 상자 넓이) */
export function ireBoxesOverlap(a: IreBox, b: IreBox): number {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (w <= 0 || h <= 0) return 0;
  const small = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
  return small > 0 ? (w * h) / small : 0;
}

function profile(shape: IreGroundShape, t: number): number {
  switch (shape) {
    case 'hill': return Math.sin(t * Math.PI) * 2 - 1; // 가운데가 솟음(y가 작을수록 높음이라 부호는 아래서 뒤집음)
    case 'dip': return 1 - Math.sin(t * Math.PI) * 2;
    case 'rise': return 1 - t * 2;
    case 'slope': return t * 2 - 1;
  }
}

function groundOf(week0: number, rng: () => number): IreSketch['ground'] {
  const shape = SHAPES[(week0 * 3 + 1) % 4]!;
  const base = BASE_FRAC[week0 % 4]! * IRE_SKETCH_H + (rng() - 0.5) * 0.012;
  const N = 13;
  const points: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    // profile: 높음 = 위(작은 y)
    points.push([0.04 + t * 0.92, base - profile(shape, t) * GROUND_AMP * 0.5 + (rng() - 0.5) * 0.008]);
  }
  return { shape, base, points };
}

function groundY(points: readonly [number, number][], x: number): number {
  const first = points[0]!;
  const last = points[points.length - 1]!;
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  for (let i = 1; i < points.length; i++) {
    const b = points[i]!;
    if (x <= b[0]) {
      const a = points[i - 1]!;
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    }
  }
  return last[1];
}

interface Rec {
  slot: number;
  id: string;
  layer: IreLayer;
  grief: boolean;
  x: number;
  size: number;
  rot: number;
  /** 땅 사물/애도 빛 = 서는 높이, 하늘 = 칸 한가운데 높이 */
  anchor: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const centerY = (r: Rec) => (r.layer === 'sky' ? r.anchor : r.anchor - r.size / 2);
const boxOfRec = (r: Rec): IreBox => ireBoxOf({ x: r.x, y: centerY(r), size: r.size });

/**
 * 그 주 일곱 사물을 한 장면에 놓는다.
 * @param week 1부터 세는 이레(1주 = 1~7번째 밤). 이상한 값은 1로 본다
 * @param objects7 밤 순서의 사물 id, null = 애도 날(사물 없음). 7개 미만(쉰 밤·마지막 주)·빈 배열도 된다. 7개를 넘는 칸은 버린다
 */
export function ireSketchLayout(week: number, objects7: readonly (string | null)[], opts: IreSketchOpts = {}): IreSketch {
  const w = Number.isFinite(week) ? Math.max(1, Math.floor(week)) : 1;
  const week0 = w - 1;
  const seed = opts.seed ?? 0;
  const ground = groundOf(week0, rngOf(w, seed, 0x67726e64));
  const sunRng = rngOf(w, seed, 0x73756e00);
  const sun = { x: SUN_X[week0 % 4]! + (sunRng() - 0.5) * 0.02, y: SUN_Y, r: SUN_R, tone: 'accent' as const };

  const rng = rngOf(w, seed, 0x6974656d);
  const days = objects7.slice(0, IRE_NIGHTS);
  const skyIn: { slot: number; id: string }[] = [];
  const groundIn: { slot: number; id: string | null }[] = [];
  let griefSlot = -1;
  days.forEach((id, slot) => {
    if (id === null) {
      if (griefSlot < 0 && !opts.shared) { griefSlot = slot; groundIn.push({ slot, id: null }); }
      return;
    }
    if (typeof id !== 'string' || !ireDrawable(id)) return;
    if (IRE_SKY_IDS.includes(id) && skyIn.length < IRE_SKY_MAX) skyIn.push({ slot, id });
    else groundIn.push({ slot, id });
  });

  const recs: Rec[] = [];
  // 하늘: 해 반대편 절반에 가로로 나란히
  if (skyIn.length > 0) {
    const [rx0, rx1] = sun.x < 0.5 ? [0.54, 0.92] : [0.08, 0.46];
    const pitch = (rx1 - rx0) / skyIn.length;
    skyIn.forEach((s, i) => {
      const size = Math.min(0.17, pitch * 0.9) * (0.94 + rng() * 0.06);
      recs.push({ slot: s.slot, id: s.id, layer: 'sky', grief: false, x: rx0 + pitch * (i + 0.5), size, rot: (rng() - 0.5) * 0.5, anchor: 0.44 + (i % 2) * 0.015 });
    });
  }
  // 땅: 앞줄(짝수 번째)·뒷줄(홀수 번째) 두 겹. 뒷줄은 작고 위에, 앞줄 사이에
  const fronts = groundIn.filter((_, i) => i % 2 === 0);
  const backs = groundIn.filter((_, i) => i % 2 === 1);
  const span = IRE_SAFE.x1 - IRE_SAFE.x0;
  const place = (g: { slot: number; id: string | null }, layer: 'front' | 'back', cx: number, pitch: number) => {
    const isGrief = g.id === null;
    const cap = layer === 'front' ? 0.2 : 0.17;
    const size = Math.min(cap, pitch * 0.88) * (0.94 + rng() * 0.06) * (isGrief ? 0.85 : 1);
    const half = size / 2;
    const x = clamp(cx + (rng() - 0.5) * 0.012, IRE_SAFE.x0 + half, IRE_SAFE.x1 - half);
    const gy = groundY(ground.points, x);
    recs.push({ slot: g.slot, id: g.id ?? '', layer, grief: isGrief, x, size, rot: isGrief ? 0 : (rng() - 0.5) * 0.2, anchor: layer === 'front' ? gy + 0.02 : gy - 0.12 });
  };
  fronts.forEach((g, i) => place(g, 'front', IRE_SAFE.x0 + (span * (i + 0.5)) / fronts.length, span / fronts.length));
  backs.forEach((g, j) => place(g, 'back', IRE_SAFE.x0 + (span * (j + 1)) / (backs.length + 1), span / (backs.length + 1)));

  // 검증 → 겹침 상한을 넘는 쌍은 둘 다 줄인다(결정적 반복, 칸은 서 있는 자리를 지킨 채 작아진다)
  const sunBox = ireBoxOf(sun);
  for (let pass = 0; pass < 24; pass++) {
    let bad = false;
    for (let i = 0; i < recs.length; i++) {
      const a = boxOfRec(recs[i]!);
      if (ireBoxesOverlap(a, sunBox) > IRE_OVERLAP_CAP) { recs[i]!.size *= 0.9; bad = true; }
      for (let j = i + 1; j < recs.length; j++) {
        if (ireBoxesOverlap(boxOfRec(recs[i]!), boxOfRec(recs[j]!)) > IRE_OVERLAP_CAP) { recs[i]!.size *= 0.92; recs[j]!.size *= 0.92; bad = true; }
      }
    }
    if (!bad) break;
  }

  const order: Record<IreLayer, number> = { sky: 0, back: 1, front: 2 };
  const items: IreItem[] = recs
    .filter((r) => !r.grief)
    .sort((a, b) => order[a.layer] - order[b.layer] || a.slot - b.slot)
    .map((r) => ({ slot: r.slot, id: r.id, layer: r.layer, x: r.x, y: centerY(r), size: r.size, base: r.layer === 'sky' ? null : r.anchor, rot: r.rot }));
  const g = recs.find((r) => r.grief);
  const grief = g ? { slot: g.slot, x: g.x, y: centerY(g), r: g.size / 2, tone: 'grief' as const } : null;
  return { week: w, height: IRE_SKETCH_H, ground, sun, items, grief };
}

/**
 * 세이브에서 그 주(1부터)의 밤 순서 사물: 카드 차림의 사물 id, 애도 날 = null. 아직 카드가 없는 밤(마지막 주·쉰 밤)과
 * 유저가 접어 둔 밤(G3·G5: 애도 날 빛 점·일반 날 사물 모두 이레 그림에서 빠진다)은 건너뛴다.
 * 세이브 칸 0 — cardScenes·foldedNights가 저장된 상태에서만 다시 센다
 */
export function ireWeekObjects(s: V3State, week: number): (string | null)[] {
  const scenes = cardScenes(s);
  const folded = foldedNights(s);
  const out: (string | null)[] = [];
  for (let n = (week - 1) * IRE_NIGHTS + 1; n <= week * IRE_NIGHTS; n++) {
    const sc = scenes.get(n);
    if (!sc || folded.has(n)) continue;
    if (sc.grief) out.push(null);
    else if (sc.object !== null) out.push(sc.object);
  }
  return out;
}
