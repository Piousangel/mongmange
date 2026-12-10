import {
  BlendColor,
  BlendMode,
  BlurMask,
  ColorMatrix,
  Morphology,
  Circle,
  DashPathEffect,
  Group,
  Oval,
  Path,
  RadialGradient,
  Rect,
  Shader,
  Skia,
  TileMode,
  Vertices,
  type SkImageFilter,
  type SkPaint,
  type SkPoint,
} from '@shopify/react-native-skia';
import {
  BASE_LOOK,
  COMB_REST,
  CORE,
  EDGE,
  PALETTE,
  RING,
  buildRibbon,
  combStrands,
  coreOutline,
  eyeCenters,
  eyeMix,
  eyeShapeCached,
  STROKE,
  simplifyStroke,
  inkLook,
  bodyEdgePt,
  bodyLod,
  lodInkLook,
  maskSigmaW,
  blurFloorPt,
  BODY_LIGHT,
  BODY_LIGHT_DEFAULT,
  BODY_VOLUME,
  NIGHT_BODY_V3,
  volumeOutline,
  bodyLightLevelAt,
  bodyLightPair,
  type BodyLightPair,
  bodyLightDir,
  bodyLightT,
  type BodyLightLevel,
  sim,
  strokeInkOf,
  strokeSpine,
  type BodyShape,
  type CombPose,
  type MongLook,
  type StrokeGrammar,
  type EyeKind,
  type Ribbon,
  type StrokeRecord,
  CHAR2,
  CHAR2_RASTER,
  KAKI,
  TAIL_REST,
  TAIL_T3,
  eyeSizeK,
  kakiAnchor,
  kakiShape,
  kakiTone,
  m1Strokes,
  tailBrush,
  type TailPose,
} from '@mong/core';
import { useMemo, useState } from 'react';
import { PixelRatio } from 'react-native';
import { useFeature } from '../features';
import { runOnJS, useAnimatedReaction, useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { MAX_SEGS, bodyLightFx, bodySdfFx, hexToRgb, inkFillFx, strokeInkFx } from './shaders';
import { strokeInkUniforms, strokeTexId } from './strokeInkSrc';
import { useCharRasters } from './charRasters';
import { rasterTailState } from './brushMotion';
import { Image as SkImageNode } from '@shopify/react-native-skia';

/** 한 프레임의 몸 상태(화면이 시계에서 계산해 넘긴다) */
export interface BodyFrame {
  /** 핵 중심(px) */
  ox: number;
  oy: number;
  /** 1W = px */
  wpx: number;
  /** 지금 핵 크기 */
  s: number;
  /** 빗 성장 단계(획 수) */
  combN: number;
  comb: CombPose;
  tilt: number;
  sx: number;
  sy: number;
  /** 바닥에서 뜬 높이(W) */
  hop: number;
  eyeA: EyeKind;
  eyeB: EyeKind;
  eyeMix: number;
  /** 0 뜸 .. 1 덮임 */
  blink: number;
  gx: number;
  gy: number;
  /** 몸 먹 농도(나타남·페이드) */
  ink: number;
  bleed: number;
  night: number;
  ringScale: number;
  ringAlpha: number;
  hint: number;
  /** 기록별 부착 진행(0..1), 길이는 records와 같다. 음수면 아직 안 보임 */
  attachK: number[];
  /** 기록별 갓 그은 번짐(0..1) */
  fresh: number[];
  /** 붓 꼬리 자세(캐릭터 정본 v2 몸에만 그린다 — core tailPoseAt). 없으면 T2 쉬는 자세 */
  tail?: TailPose;
  /** M1 반가움 두 획 농도 0..1(캐릭터 정본 v2 몸만 · 애도 날 0 — core m1Alpha). 없으면 0 */
  mark?: number;
}

export const REST_FRAME: Omit<BodyFrame, 'ox' | 'oy' | 'wpx'> = {
  s: 1,
  combN: 0,
  comb: COMB_REST,
  tilt: 0,
  sx: 1,
  sy: 1,
  hop: 0,
  eyeA: 'open',
  eyeB: 'open',
  eyeMix: 0,
  blink: 0,
  gx: 0,
  gy: 0,
  ink: 1,
  bleed: 1,
  night: 0,
  ringScale: 1,
  ringAlpha: 1,
  hint: 0,
  attachK: [],
  fresh: [],
};

interface Props {
  frame: SharedValue<BodyFrame>;
  records: StrokeRecord[];
  /** 그리는 중인 획(화면 px, t ms) */
  live?: SharedValue<{ x: number; y: number; t: number }[]>;
  mode: 'A' | 'B';
  /** render-03 획 문법(폭·틈·담묵·비백) */
  grammar: StrokeGrammar;
  /** M1 그 아이(체형·빗 모양 → 몸 기하, 고른 먹 → 번짐 고리·담묵 획·밤 몸). 없으면 기본형(빌드 1과 같음) */
  look?: MongLook;
  /** 획마다 먹(records와 같은 순서, core inkOfStroke). 첫 밤 뒤 '먹 바꾸기'는 새 획에만(H2). 없으면 모두 몸의 먹 */
  strokeInks?: readonly (sim.InkId | null)[];
  /** 썸네일 LOD(D-24). 없으면 플래그 thumbLod. 켜져 있어도 몸 폭(1W) 48pt 초과면 정본 그대로 */
  lod?: boolean;
  /** pt → 장치 px(블러 하한용). 기본 = 화면 밀도. 오프스크린(px 단위로 그림)은 1 */
  pixelRatio?: number;
  /**
   * V12a 2.5D 몸 빛 세기(후보 이름·0..1·낮밤 쌍, 각각 1에서 자름). 없으면 플래그 bodyLight(켜면 core BODY_LIGHT_DEFAULT = 낮 1·밤 0.75,
   * night로 연속 보간). 낮밤 모두 0·꺼짐 = 빛 노드를 넣지 않음(픽셀 동일). 켜져 있어도 몸 폭 48pt 이하는 끔(core bodyLightT)
   */
  light?: BodyLightLevel | number | BodyLightPair;
  /**
   * 양감 v4.1 + 12-03 확정 밤 몸(v3 홈만 — 플래그 conceptV3). 켜면: 몸 빛을 기본으로 켜고 빛 쪽 밝힘 ×0.35, 바닥 그림자 알파  ≤ 0.18,
   * 갈필 근사(낮: 안쪽 윤곽 두께 0.5~2.2단위 출렁 + 붓 뗀 끊김 + 엷은 바깥 번짐), 밤 몸 #211F1D·테 #E6D3AE 알파  .75·눈 #C9B999·몸 뒤 남색 밝힘.
   * 없거나 false = 지금 렌더와 픽셀 동일(v2 운영)
   */
  volume?: boolean;
  /**
   * 애도 날(캐릭터 정본 v2 몸만): 감 = 먹색으로 엷게, 꼬리 = T3 정지, 고임 한 단계 엷게. 없거나 false = 평소.
   * 공유 이미지 경로는 이 값을 넘기지 않는다(G4)
   */
  mourn?: boolean;
  /** V6a 먹 기미: 고임 먹 색(core heartLookOf.tint, 중성 회색에서 OKLab 0.012 안). 없으면 기본 먹. 캐릭터 정본 v2 몸만 · 애도 날은 넘기지 않는다 */
  ringTint?: string;
}

/** 붓 꼬리 래스터: 뿌리를 원점으로 둔 상자(W, 몸 래스터와 같은 축척) */
const TAIL_IDS = ['front', 't1', 't2', 't3'] as const;
/** char2 없음(v2 운영)일 때 감 · 꼬리 파생 값이 돌려줄 상수(프레임을 읽지 않음 — 리뷰 7) */
const TAIL_IDLE = { w: [0, 0, 0, 0], a1: 0, a2: 0 };
const IDENTITY_MATRIX = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
const NO_XF = [{ translateX: 0 }];
const NO_PATH = Skia.Path.Make();
const KAKI_COL_IDLE = { fruit: Float32Array.of(0, 0, 0, 1), shade: Float32Array.of(0, 0, 0, 1), leaf: Float32Array.of(0, 0, 0, 1), leafDark: Float32Array.of(0, 0, 0, 1) };
const TAIL_RECT = Object.fromEntries(
  TAIL_IDS.map((id) => {
    const t = CHAR2_RASTER.tails[id];
    const k = CHAR2_RASTER.body.bodyW;
    return [id, { x: -t.root[0] / k, y: -t.root[1] / k, width: t.size[0] / k, height: t.size[1] / k }];
  }),
) as Record<(typeof TAIL_IDS)[number], { x: number; y: number; width: number; height: number }>;

/** 감 모양(W, 감 바닥 가운데 원점) — 경로는 한 번만 만든다 */
let KAKI_PATHS: { fruit: ReturnType<typeof polyPathOf>; leaves: ReturnType<typeof polyPathOf>; stem: ReturnType<typeof polyPathOf> } | null = null;
function polyPathOf(flats: readonly (readonly number[])[]) {
  const p = Skia.PathBuilder.Make();
  for (const o of flats) {
    p.moveTo(o[0]!, o[1]!);
    for (let i = 2; i < o.length; i += 2) p.lineTo(o[i]!, o[i + 1]!);
    p.close();
  }
  return p.build();
}
function kakiPaths() {
  if (!KAKI_PATHS) {
    const k = kakiShape();
    KAKI_PATHS = { fruit: polyPathOf([k.fruit]), leaves: polyPathOf(k.leaves), stem: polyPathOf([k.stem]) };
  }
  return KAKI_PATHS;
}
const KAKI_DAY = kakiTone('day');
const KAKI_NIGHT = kakiTone('night');
const KAKI_GRIEF = kakiTone('grief');

const LIGHT_DIR = bodyLightDir();
const LIGHT_DAY = hexToRgb(BODY_LIGHT.lightDay);
const LIGHT_NIGHT = hexToRgb(BODY_LIGHT.lightNight);
const CAST_SKEW = (BODY_LIGHT.cast.skewDeg * Math.PI) / 180;
const CAST_DAY = hexToRgb(BODY_LIGHT.cast.colorDay);
const CAST_NIGHT = hexToRgb(BODY_LIGHT.cast.colorNight);

/** 바닥 그림자 변환(화면 pt): 바닥 중심 + (dx, dy)·W·s, skewX. 모듈 최상위 worklet — 렌더마다 새 클로저를 만들지 않는다(매퍼 재시작 방지) */
function shadowXform(f: BodyFrame, coreH: number, dx: number, dy: number, skew: number) {
  'worklet';
  const w = f.wpx * f.s;
  const gy = f.oy + (coreH / 2) * f.s * f.wpx;
  return [{ translateX: f.ox + dx * w }, { translateY: gy + dy * w }, { skewX: skew }];
}

/** 획 칠 덧칠 리본을 몸 마스크보다 이만큼(pt) 넓힌다 — 0이면 닫힘·블러로 넓어진 몸 마스크의 검은 띠가 겹친 획 사이에 등고선처럼 남는다 */
const OVERLAY_PAD_PT = 1.6;
/** 빗 가닥의 텍스처 획 번호 시작(셰이더: ≥ 40 = 빗) */
const COMB_TEX_ID = 40;

/** 후보 B를 쓰지 않을 때 넘기는 고정 uniform(매 프레임 768칸 배열을 채우지 않음) */
const SDF_IDLE = {
  origin: [0, 0],
  wpx: 1,
  s: 1,
  core: [CORE.a, CORE.b, CORE.c, CORE.h],
  coreK: [CORE.lean, CORE.round],
  k: 0.03,
  nseg: 0,
  segs: new Array(MAX_SEGS * 4).fill(0),
  rads: new Array(MAX_SEGS * 2).fill(0),
  soft: 1.6,
};
const PAPER_DAY = hexToRgb(PALETTE.day.bg);
const PAPER_NIGHT = hexToRgb(PALETTE.night.bg);

/** 핵 윤곽 경로(크기 1)는 체형 셋뿐이라 체형별로 한 번만 만든다 */
const CORE_PATHS = new Map<number, ReturnType<ReturnType<typeof Skia.PathBuilder.Make>['build']>>();
function corePathOf(sh: BodyShape) {
  const hit = CORE_PATHS.get(sh.aspect);
  if (hit) return hit;
  const o = coreOutline(1, 160, sh.core);
  const p = Skia.PathBuilder.Make();
  p.moveTo(o[0]!, o[1]!);
  for (let i = 2; i < o.length; i += 2) p.lineTo(o[i]!, o[i + 1]!);
  p.close();
  const built = p.build();
  CORE_PATHS.set(sh.aspect, built);
  return built;
}

function ribbonsToVerts(rs: Ribbon[], ids?: number[]): { vertices: SkPoint[]; indices: number[]; textures: SkPoint[] } {
  'worklet';
  const vertices: SkPoint[] = [];
  const indices: number[] = [];
  const textures: SkPoint[] = [];
  for (let r = 0; r < rs.length; r++) {
    const rb = rs[r]!;
    const base = vertices.length;
    const id = ids ? ids[r]! : r;
    for (let i = 0; i < rb.positions.length; i += 2) {
      vertices.push({ x: rb.positions[i]!, y: rb.positions[i + 1]! });
      if (ids) textures.push({ x: rb.uvs[i]! + 2 * id, y: rb.uvs[i + 1]! });
    }
    for (let i = 0; i < rb.indices.length; i++) indices.push(rb.indices[i]! + base);
  }
  if (vertices.length === 0) {
    vertices.push({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 });
    indices.push(0, 1, 2);
    if (ids) textures.push({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 });
  }
  return { vertices, indices, textures };
}

function eyePath(pts: number[], cxs: number[], cy: number) {
  'worklet';
  const p = Skia.PathBuilder.Make();
  for (let e = 0; e < cxs.length; e++) {
    const cx = cxs[e]!;
    p.moveTo(cx + pts[0]!, cy + pts[1]!);
    for (let i = 2; i < pts.length; i += 2) p.lineTo(cx + pts[i]!, cy + pts[i + 1]!);
    p.close();
  }
  return p.build();
}

/** 알파 램프 색 행렬: rgb = 1, a' = clamp(k·a + b) */
function ramp(k: number, b: number) {
  return Skia.ColorFilter.MakeMatrix([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, k, b]);
}
function tint(hex: string | number[], input: SkImageFilter, alpha = 1) {
  const c0 = typeof hex === 'string' ? Skia.Color(hex) : Float32Array.of(hex[0]!, hex[1]!, hex[2]!, 1);
  const c = alpha === 1 ? c0 : Float32Array.of(c0[0]!, c0[1]!, c0[2]!, alpha);
  return Skia.ImageFilter.MakeColorFilter(Skia.ColorFilter.MakeBlend(c, BlendMode.SrcIn), input);
}

/**
 * 칠 레이어 페인트(D-13 단일 coverage): 레이어 안의 흰 마스크(핵 + 획 + 빗, 겹치면 1에서 포화)를
 * 블러 → 알파 램프로 가장자리·안쪽 테·바깥 번짐을 **한 번만** 만든다. 웹·네이티브 공통 필터만 쓴다.
 */
function makeBodyPaint(night: number, bleed: number, ink: number, blurPt: number, closePt: number, dayBody: string, nightBody: string, grain = 1, nightRim: { hex: string; alpha: number } = { hex: PALETTE.night.bodyRim, alpha: 1 }): SkPaint {
  // M1: 낮 몸은 늘 같은 검정, 밤 몸(풀린 먹)은 고른 먹의 토큰(D-20)
  const b = hexToRgb(dayBody);
  const nb = hexToRgb(nightBody);
  const body = [0, 1, 2].map((i) => b[i]! + (nb[i]! - b[i]!) * night);
  // 닫힘(팽창 → 침식): 획과 몸 사이 작은 틈이 종이 점(셋째 눈처럼 읽힘)으로 남지 않게 메운다.
  // render-03: 반경은 획 문법이 정한다 — 일부러 연 틈(0.03W 안팎)보다 작아야 틈이 산다
  const closed = Skia.ImageFilter.MakeErode(closePt, closePt, Skia.ImageFilter.MakeDilate(closePt, closePt, null));
  const m = Skia.ImageFilter.MakeBlur(blurPt, blurPt, TileMode.Decal, closed);
  const edge = Skia.ImageFilter.MakeColorFilter(ramp(5, -2), m); // c 0.4→0.6
  const inner = Skia.ImageFilter.MakeColorFilter(ramp(6, -4.6), m); // c 0.77→0.93: 안쪽 면
  const fill = Skia.ImageFilter.MakeShader(inkFillFx.makeShader([...body, 0.1 * (1 - night) * grain]));
  const innerCol = Skia.ImageFilter.MakeBlend(BlendMode.SrcIn, inner, fill);
  // 낮: 바깥(테) = 더 진한 먹, 안쪽 = 질감 먹. 밤: 테 = #E9E2D2 밝은 선, 안쪽 = 풀린 먹 #7E7973
  // v3 밤 몸(12-03 확정): 테 #E6D3AE 알파  .75 — nightRim으로 받는다(옛 #E9E2D2 불투명은 기본값)
  const rimCol = night > 0.5 ? tint(nightRim.hex, edge, nightRim.alpha) : tint(body.map((v) => v * 0.5), edge);
  let col = Skia.ImageFilter.MakeBlend(BlendMode.SrcOver, rimCol, innerCol);
  if (night > 0.5) {
    const innerN = Skia.ImageFilter.MakeColorFilter(ramp(5, -2.75), m); // 테 1.5~2pt만 남김
    col = Skia.ImageFilter.MakeBlend(BlendMode.SrcOver, rimCol, Skia.ImageFilter.MakeBlend(BlendMode.SrcIn, innerN, fill));
  }
  // 바깥 번짐 2~4pt(블러 꼬리, 34%)
  const feather = tint(body, Skia.ImageFilter.MakeColorFilter(ramp(0.8 * bleed, 0), m));
  const all = Skia.ImageFilter.MakeBlend(BlendMode.SrcOver, feather, col);
  const paint = Skia.Paint();
  paint.setImageFilter(all);
  paint.setAlphaf(ink);
  return paint;
}

/** 몽망이 = 핵 + 빗 + 획을 하나의 coverage 마스크로 합친 뒤 한 번 칠하고, 눈을 뺀다(D-13·아트 12절) */
export function Mongmangi({ frame, records, live, mode, grammar: grammarIn, look: lookIn, strokeInks, lod: lodProp, pixelRatio, light: lightProp, volume, mourn, ringTint }: Props) {
  const volumeOn = volume === true;
  const mournOn = mourn === true;
  const look = lookIn ?? BASE_LOOK;
  const dpr = pixelRatio ?? PixelRatio.get();
  // 기본 = 기능 플래그(모든 화면이 같은 규칙). 캡처 보드·테스트는 직접 넘긴다
  const lodFlag = useFeature('thumbLod');
  const lodOn = lodProp ?? lodFlag;
  // V12a 몸 빛: 0이면 노드를 아예 넣지 않는다(꺼짐 = 지금과 픽셀 동일)
  const lightFlag = useFeature('bodyLight');
  // 양감 v4.1은 V12a 몸 빛 위의 값이라 v3 홈에서는 몸 빛을 기본으로 켠다(prop이 있으면 prop)
  const lightPair = bodyLightPair(lightProp ?? (lightFlag || volumeOn ? BODY_LIGHT_DEFAULT : 0));
  const lightDayLv = lightPair.day;
  const lightNightLv = lightPair.night;
  const shape = look.shape;
  const coreH = shape.core.h;
  // 체형 uniform은 BodyShape에 미리 만든 배열(렌더마다 새 배열 → worklet 재직렬화 방지, 리뷰 M3)
  const coreU = shape.coreU;
  const coreKU = shape.coreKU;
  const shapeKey = `${shape.aspect}|${shape.combRatios.join(',')}`;
  const CORE_PATH = useMemo(() => corePathOf(shape), [shape]);
  // 캐릭터 정본 v2(shape.char2): 눈 간격 0.38 · 높이 0.44 · 지름 0.11, 두 가닥 · 감 · 붓 꼬리 · 얇은 고임. 없으면 지금 몸 그대로
  const char2 = shape.char2;
  const EYE_C = useMemo(() => eyeCenters(shape.core, shape.char2), [shape]);
  // 정본 레이어 래스터(몸 + 두 가닥 · 질감 · 감). 들어오기 전 · 후보 B 모드는 벡터 몸(실측 윤곽)
  const ras = useCharRasters(!!char2);
  const rasOn = !!ras && mode === 'A';
  // 붓 꼬리 래스터(정면 붓끝 · T1 · T2 · T3): 있으면 벡터 꼬리 대신 — 몸 뒤에 회전 · 교체
  const rasTails = rasOn && !!ras?.tails;
  // 칠 페인트·LOD는 값이 바뀔 때만 다시 만든다(양자화 키, JS 스레드). 넷째 칸 = LOD용 몸 폭(0.5pt 단위, 48 초과는 48 한 키 = t 0, 꺼져 있으면 0)
  const keyOf = (f: BodyFrame) => {
    'worklet';
    return `${Math.round(f.night * 20)}|${Math.round(f.bleed * 10)}|${Math.round(f.ink * 20)}|${lodOn ? Math.min(Math.round(f.wpx * 2) / 2, 48) : 0}`;
  };
  const [key, setKey] = useState(() => keyOf(frame.value));
  useAnimatedReaction(
    () => keyOf(frame.value),
    (k, prev) => {
      if (k !== prev) runOnJS(setKey)(k);
    },
  );
  const bodyPt = Number(key.split('|')[3]);
  // 썸네일 LOD(D-24): 48pt 초과·플래그 꺼짐이면 문법·먹·배율이 입력 그대로(같은 객체)
  const L = useMemo(() => bodyLod(bodyPt, grammarIn, lodOn), [bodyPt, grammarIn, lodOn]);
  const grammar = L.grammar;
  const inkL = useMemo(() => lodInkLook(look.ink, L), [look.ink, L]);
  // 획 칠 색(문법 농도에 맞춘 먹 토큰, core strokeInkOf): 슬롯 0 = 몸의 먹, 1..4 = 먹 바꾸기로 그은 획(INK_IDS 순서)
  const slotRgb = useMemo(() => {
    const looks = [inkL, ...sim.INK_IDS.map((id) => lodInkLook(inkLook(id), L))];
    return {
      day: looks.map((lk) => hexToRgb(strokeInkOf(grammar, lk, false))),
      night: looks.map((lk) => hexToRgb(strokeInkOf(grammar, lk, true))),
    };
  }, [grammar, inkL, L]);
  // 획마다 슬롯(몸의 먹과 같으면 0). 기본 먹(고르기 전·플래그 꺼짐)은 모두 0 + 빌드 1 식
  const slots = useMemo(() => records.map((_, i) => {
    const id = strokeInks?.[i] ?? null;
    return id === null || id === inkL.id ? 0 : 1 + sim.INK_IDS.indexOf(id);
  }), [records, strokeInks, inkL]);
  const useStroke = inkL.id !== null;
  // v3 밤 몸 = 12-03 확정 짙은 먹(고른 먹과 무관 — 회색 몸 유령 읽힘 4/6로 은퇴). v2는 고른 먹의 밤 몸 그대로
  const nightBody = volumeOn ? NIGHT_BODY_V3.body : inkL.nightBody;
  const bodyRgb = useMemo(() => ({ day: hexToRgb(inkL.dayBody), night: hexToRgb(nightBody) }), [inkL, nightBody]);
  const paint = useMemo(() => {
    const [n, b, i] = key.split('|').map(Number) as [number, number, number];
    // 가장자리 효과: 정본은 pt 고정, LOD에서는 W 단위(블러 0.004W·닫힘 ≤ 틈/3, 블러 장치 0.5px 하한)
    // 캐릭터 정본 v2: 가장자리 수채 번짐을 조금 더(정본 쪽)
    const e = bodyEdgePt(mode === 'A' ? EDGE.bleedPx * (char2 ? 0.75 : 0.4) : 0.8, grammar.closePt, bodyPt, L, dpr);
    return makeBodyPaint(n / 20, b / 10, i / 20, e.blurPt, e.closePt, inkL.dayBody, nightBody, L.grain, volumeOn ? { hex: NIGHT_BODY_V3.rim, alpha: NIGHT_BODY_V3.rimAlpha } : undefined);
  }, [key, mode, grammar, inkL, L, bodyPt, dpr, nightBody, volumeOn, char2]);

  const base = useDerivedValue(() => {
    const f = frame.value;
    return [{ translateX: f.ox }, { translateY: f.oy }, { scale: f.wpx }];
  });
  // 몸 애니메이션: 바닥 중심을 축으로 기울기·눌림, hop만큼 뜸
  const anim = useDerivedValue(() => {
    const f = frame.value;
    const pivot = (coreH / 2) * f.s;
    return [
      { translateY: pivot - f.hop },
      { rotate: f.tilt },
      { scaleX: f.sx },
      { scaleY: f.sy },
      { translateY: -pivot },
    ];
  });
  const coreT = useDerivedValue(() => [{ scale: frame.value.s }]);

  // 획별 캐시(리뷰 2-5): 단순화 점열은 raw가 불변이라 기록당 한 번(JS), 리본은 그 획의 (핵 크기, 부착 진행)이
  // 바뀔 때만 다시 만든다 → 한 획이 정착하는 동안 나머지 획은 다시 계산하지 않는다.
  const simplified = useMemo(() => records.map((r) => simplifyStroke(r.raw, STROKE.simplifiedMax, r.meshVersion)), [records]);
  // base = 받침 라벨(render-03): 몸 마스크에 넣지 않고 바닥에 번진 담묵으로 몸 아래에 그린다(평평한 바닥 유지, 발·부스러기 금지)
  const strokeCache = useSharedValue<{ key: string; rb: Ribbon | null; ov: Ribbon | null; base: boolean }[]>([]);
  const strokeRibbons = useDerivedValue(() => {
    const f = frame.value;
    const prev = strokeCache.value;
    const out: { key: string; rb: Ribbon | null; ov: Ribbon | null; base: boolean }[] = [];
    const pad = (2 * OVERLAY_PAD_PT) / f.wpx;
    let changed = prev.length !== records.length;
    for (let i = 0; i < records.length; i++) {
      const k = f.attachK[i] ?? 1;
      const key = `${grammar.id}|${grammar.gap}|${grammar.baseWidth}|${shapeKey}|${f.s.toFixed(5)}|${k.toFixed(4)}`;
      const old = prev[i];
      if (old && old.key === key) {
        out.push(old);
        continue;
      }
      changed = true;
      if (k < 0) {
        out.push({ key, rb: null, ov: null, base: false });
        continue;
      }
      const sp = strokeSpine(records[i]!, f.s, k, simplified[i], grammar, shape);
      const wide: number[] = [];
      for (let j = 0; j < sp.widths.length; j++) wide.push(sp.widths[j]! + pad);
      out.push({
        key,
        rb: buildRibbon(sp.pts, { ...sp.opts, widths: sp.widths }),
        ov: buildRibbon(sp.pts, { ...sp.opts, widths: wide }),
        base: sp.label === 'base',
      });
    }
    if (changed) strokeCache.value = out;
    return out;
  });
  // 빗은 프레임당 한 번만(리뷰 7번): 자세 키가 같으면 지난 프레임 것을 쓰고, 마스크 리본·덧칠 리본을 함께 만든다
  const combCache = useSharedValue<{ key: string; mask: Ribbon[]; ink: Ribbon[] }>({ key: '', mask: [], ink: [] });
  const combScale = L.combScale;
  const combRibbons = useDerivedValue(() => {
    const f = frame.value;
    const c = f.comb;
    // 꼬리(캐릭터 정본 v2만): 애도 날은 T3 정지
    const tp = char2 ? (mournOn ? TAIL_T3 : f.tail ?? TAIL_REST) : null;
    const tk = tp ? `|${tp.lift.toFixed(3)}|${tp.curl.toFixed(3)}|${tp.hook.toFixed(3)}|${tp.phase.toFixed(3)}|${tp.sway.toFixed(2)}` : '';
    const key = `${rasOn ? 'R' : 'V'}${rasTails ? 'T' : ''}|${shapeKey}|${combScale}|${f.combN}|${f.s.toFixed(5)}|${f.wpx}|${c.angle.toFixed(3)}|${c.spread.toFixed(3)}|${c.grow.toFixed(4)}|${c.wobble0.toFixed(3)}|${c.wobble1.toFixed(3)}|${c.wobble2.toFixed(3)}${tk}`;
    const prev = combCache.value;
    if (prev.key === key) return prev;
    const mask: Ribbon[] = [];
    const ink: Ribbon[] = [];
    // 래스터 몸이면 두 가닥은 래스터에 들어 있다(벡터 가닥 0)
    if (c.grow > 0.001 && !rasOn) {
      const strands = combStrands(f.combN, f.s, c, shape);
      const pad = (2 * OVERLAY_PAD_PT) / f.wpx;
      for (let i = 0; i < strands.length; i++) {
        // LOD: 빗 굵기 ×1.3(22px에서 2px 이상 → 블러 뒤 안쪽 문턱을 넘는다). 정본은 배율 1(같은 배열)
        const sw = combScale === 1 ? strands[i]!.widths : strands[i]!.widths.map((x) => x * combScale);
        // render-03: 빗 끝도 붓을 뗀 둥근 끝(실 테이퍼 금지)
        mask.push(buildRibbon(strands[i]!.pts, { widths: sw, roundStart: true, roundEnd: true }));
        const w: number[] = [];
        for (let j = 0; j < sw.length; j++) w.push(sw[j]! + pad);
        ink.push(buildRibbon(strands[i]!.pts, { widths: w, roundStart: true, roundEnd: true }));
      }
    }
    if (tp && !rasTails) {
      // 붓 꼬리: 붓대 + 끝 붓털 세 갈래를 몸 coverage에 합쳐 한 덩어리 먹(뿌리는 몸 뒤에 묻힘). 64pt 아래 LOD 굵기는 빗과 같은 배율
      const parts = tailBrush(f.s, tp, shape);
      for (let i = 0; i < parts.length; i++) {
        const tw = combScale === 1 ? parts[i]!.widths : parts[i]!.widths.map((x) => x * combScale);
        mask.push(buildRibbon(parts[i]!.pts, { widths: tw, roundStart: true, roundEnd: true }));
      }
    }
    // 캐릭터 정본 v2: 가닥 · 꼬리는 몸과 같은 먹 한 덩어리(덧칠 비백 줄무늬 없음 — 정본은 번진 붓 획)
    if (char2) ink.length = 0;
    const out = { key, mask, ink };
    combCache.value = out;
    return out;
  });
  const ribbons = useDerivedValue(() => {
    const all: Ribbon[] = [];
    const sr = strokeRibbons.value;
    for (let i = 0; i < sr.length; i++) if (sr[i]!.rb && !sr[i]!.base) all.push(sr[i]!.rb!);
    const cr = combRibbons.value.mask;
    for (let i = 0; i < cr.length; i++) all.push(cr[i]!);
    return all;
  });
  const maskVerts = useDerivedValue(() => ribbonsToVerts(ribbons.value));
  const vtx = useDerivedValue(() => maskVerts.value.vertices);
  const idx = useDerivedValue(() => maskVerts.value.indices);
  // 획 칠 덧칠(render-03): 유저 획 = 문법 농도·비백, 빗 = 몸 먹 + 끝 비백. 몸 칠 위에 srcATop, 핵 밖에서만
  const inkVerts = useDerivedValue(() => {
    const rs: Ribbon[] = [];
    const ids: number[] = [];
    const sr = strokeRibbons.value;
    for (let i = 0; i < sr.length; i++) {
      if (!sr[i]!.ov || sr[i]!.base) continue;
      rs.push(sr[i]!.ov!);
      ids.push(strokeTexId(i, slots[i] ?? 0));
    }
    const ci = combRibbons.value.ink;
    for (let i = 0; i < ci.length; i++) {
      rs.push(ci[i]!);
      ids.push(COMB_TEX_ID + i);
    }
    return ribbonsToVerts(rs, ids);
  });
  const inkV = useDerivedValue(() => inkVerts.value.vertices);
  const inkI = useDerivedValue(() => inkVerts.value.indices);
  const inkT = useDerivedValue(() => inkVerts.value.textures);
  const inkU = useDerivedValue(() =>
    // 밤 농도는 문법의 toneNight(밤 몸과 1.5:1 이상 떨어지게, 아트 4절 stroke-ink 밤)
    strokeInkUniforms(frame.value.night, bodyRgb.day, bodyRgb.night, PAPER_DAY, PAPER_NIGHT, grammar.tone, grammar.toneNight, grammar.dry, useStroke, slotRgb.day, slotRgb.night),
  );

  const invS = useDerivedValue(() => [{ scale: 1 / frame.value.s }]);
  // 받침 = 바닥 담묵 한 띠(리뷰 2-①-1): 받침 획들의 가로 범위를 하나로 합친 낮은 타원. 획별 구슬 금지, 밤에도 남는다
  const groundRect = useDerivedValue(() => {
    const f = frame.value;
    const sr = strokeRibbons.value;
    let x0 = 1e9;
    let x1 = -1e9;
    for (let i = 0; i < sr.length; i++) {
      const rb = sr[i]!.rb;
      if (!rb || !sr[i]!.base) continue;
      for (let j = 0; j < rb.positions.length; j += 2) {
        x0 = Math.min(x0, rb.positions[j]!);
        x1 = Math.max(x1, rb.positions[j]!);
      }
    }
    if (x1 < x0) return { x: 0, y: 0, width: 0, height: 0 };
    const gy = (coreH / 2) * f.s;
    const h = 0.09;
    return { x: x0, y: gy - h * 0.35, width: x1 - x0, height: h };
  });
  const groundOpacity = useDerivedValue(() => (0.5 + 0.35 * frame.value.night) * frame.value.ink);
  const groundColor = useDerivedValue(() => (frame.value.night > 0.5 ? inkL.strokeNight : inkL.strokeDay));

  // 갓 그은 획 번짐(1200ms): 넓힌 리본을 담묵으로 몸 아래에
  const freshVerts = useDerivedValue(() => {
    const f = frame.value;
    const rs: Ribbon[] = [];
    for (let i = 0; i < records.length; i++) {
      const fr = f.fresh[i] ?? 0;
      const k = f.attachK[i] ?? 1;
      const r = strokeRibbons.value[i]?.rb;
      if (fr <= 0.01 || k < 0 || !r) continue;
      // 중심에서 바깥으로 1.9배
      const c = r.positions;
      if (c.length === 0) continue; // 건네기 획(점열 0개)은 리본이 비어 있다 — 0으로 나누지 않는다(리뷰 L5)
      let mx = 0;
      let my = 0;
      for (let j = 0; j < c.length; j += 2) {
        mx += c[j]!;
        my += c[j + 1]!;
      }
      mx /= c.length / 2;
      my /= c.length / 2;
      const pos: number[] = [];
      for (let j = 0; j < c.length; j += 2) pos.push(mx + (c[j]! - mx) * (1 + 0.25 * fr), my + (c[j + 1]! - my) * (1 + 0.25 * fr));
      rs.push({ positions: pos, indices: r.indices, uvs: r.uvs });
    }
    return ribbonsToVerts(rs);
  });
  const freshV = useDerivedValue(() => freshVerts.value.vertices);
  const freshI = useDerivedValue(() => freshVerts.value.indices);
  const freshOpacity = useDerivedValue(() => {
    let m = 0;
    for (let i = 0; i < frame.value.fresh.length; i++) m = Math.max(m, frame.value.fresh[i]!);
    return m * 0.35;
  });

  const liveVerts = useDerivedValue(() => {
    const f = frame.value;
    const pts = live?.value ?? [];
    if (pts.length === 0) return ribbonsToVerts([]);
    // 그리는 중 리본은 최대 160점으로 솎는다(마지막 점은 늘 포함 → 손가락 0ms 추종). 정본 raw는 그대로 다 저장
    const step = Math.max(1, Math.ceil(pts.length / 160));
    const local: { x: number; y: number; t: number }[] = [];
    for (let i = 0; i < pts.length; i += step) local.push({ x: (pts[i]!.x - f.ox) / f.wpx, y: (pts[i]!.y - f.oy) / f.wpx, t: pts[i]!.t });
    const last = pts[pts.length - 1]!;
    if ((pts.length - 1) % step !== 0) local.push({ x: (last.x - f.ox) / f.wpx, y: (last.y - f.oy) / f.wpx, t: last.t });
    return ribbonsToVerts([buildRibbon(local, { roundStart: true, roundEnd: true, width: grammar.baseWidth })]);
  });
  const liveV = useDerivedValue(() => liveVerts.value.vertices);
  const liveI = useDerivedValue(() => liveVerts.value.indices);

  // 눈 배율 = LOD × 캐릭터 정본 v2 지름(0.11 / 0.16)
  const eyeScale = L.eyeScale * eyeSizeK(shape.char2);
  const eyes = useDerivedValue(() => {
    const f = frame.value;
    const sh0 = eyeMix(eyeShapeCached(f.eyeA), eyeShapeCached(f.eyeB), f.eyeMix, f.blink);
    // LOD: 눈 지름 ×1.3(22px에서 5.7px). 눈 중심 기준 배율이라 자리는 그대로
    const sh = eyeScale === 1 ? sh0 : sh0.map((v) => v * eyeScale);
    const ey = EYE_C.y * f.s + f.gy;
    return eyePath(sh, [EYE_C.lx * f.s + f.gx, EYE_C.rx * f.s + f.gx], ey);
  });
  const eyeHoleOpacity = useDerivedValue(() => 1 - frame.value.night);
  // 눈 소실 결함(D-24 조사): GPU Skia는 경로의 블러 마스크 장치 sigma가 약 0.33px 미만이면 경로를 아예 안 그린다.
  // 0.006W는 몸 폭 22pt·2x에서 0.26px → 눈이 통째로 사라졌다. W 단위 블러는 모두 장치 0.5px 하한을 건다(core maskSigmaW)
  // 캐릭터 정본 v2: 테 없는 또렷한 미색 원(블러를 하한 가까이)
  const eyeBlurW = char2 ? 0.0015 : 0.006;
  const eyeBlur = useDerivedValue(() => maskSigmaW(eyeBlurW, frame.value.wpx, dpr));
  const freshBlur = useDerivedValue(() => maskSigmaW(0.05, frame.value.wpx, dpr));
  const groundBlur = useDerivedValue(() => maskSigmaW(0.02, frame.value.wpx, dpr));
  const eyeNightOpacity = useDerivedValue(() => frame.value.night);

  // 번짐 고리(바닥 아래 담묵 타원 1.3W × 0.18W @25%), 첫 획 안내 젖은 자국(1.6W, 12%)
  // 캐릭터 정본 v2 = 얇은 회색 고임(1.15W · 높이 0.14W · 몸 먹 알파 0.18 = 접지 그림자와 하나, 애도 날 0.12)
  const ringH = char2 ? CHAR2.ring.height : RING.height;
  const ringDy = char2 ? CHAR2.ring.dy : 0;
  const ringRect = useDerivedValue(() => {
    const f = frame.value;
    const w = shape.ringWidth * f.s * f.wpx * f.ringScale;
    const h = ringH * f.wpx * (0.6 + 0.4 * f.ringScale);
    const gy = f.oy + ((coreH / 2) * f.s + ringDy) * f.wpx;
    return { x: f.ox - w / 2, y: gy - h / 2, width: w, height: h };
  });
  // 번짐 고리 = 고른 먹의 wash 토큰(아트 1-1 v1.3). 기본형은 몸 먹 25%(기존)
  const ringA = char2 ? (mournOn ? CHAR2.ring.alphaGrief : CHAR2.ring.alpha) : null;
  const ringOpacity = useDerivedValue(() => (ringA ?? inkL.ringOpacity) * frame.value.ringAlpha * (1 - frame.value.night));
  // 고임 = 중성 회색 먹(정본 고임 픽셀 실측: 종이 대비 채널별 어두워진 양 26 · 28 · 28 — 갈색 · 올리브 기미 없음)
  const ringColor = char2 ? (ringTint ?? CHAR2.ring.ink) : inkL.ring;
  // 수채 번짐 가장자리: 타원 둘레를 저주파 잡음으로 출렁이게(정본 고임의 손맛 있는 경계, 비용 = 점 64개 경로 하나)
  const ringWobble = (r: { x: number; y: number; width: number; height: number }, k: number) => {
    'worklet';
    const p = Skia.PathBuilder.Make();
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;
    const n = 64;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const w = 1 + CHAR2.ring.wobble * (Math.sin(7 * t + 0.7 + k) * 0.5 + Math.sin(11 * t + 2.1 * k) * 0.3 + Math.sin(17 * t + 4.2 + k) * 0.2);
      const x = cx + Math.cos(t) * (r.width / 2) * w;
      const y = cy + Math.sin(t) * (r.height / 2) * (1 + (w - 1) * 0.6);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.close();
    return p.build();
  };
  const ringCoreRect = useDerivedValue(() => {
    const r = ringRect.value;
    const k = CHAR2.ring.coreScale;
    return { x: r.x + (r.width * (1 - k)) / 2, y: r.y + (r.height * (1 - k)) / 2, width: r.width * k, height: r.height * k };
  });
  const ringPath = useDerivedValue(() => (char2 ? ringWobble(ringRect.value, 0) : NO_PATH));
  const ringCorePath = useDerivedValue(() => (char2 ? ringWobble(ringCoreRect.value, 1.9) : NO_PATH));
  const ringCoreOpacity = useDerivedValue(() => (char2 && !mournOn ? CHAR2.ring.coreAlpha * frame.value.ringAlpha * (1 - frame.value.night) : 0));
  const hintRect = useDerivedValue(() => {
    const f = frame.value;
    const w = RING.hintWidth * f.s * f.wpx;
    const h = w * 0.62;
    return { x: f.ox - w / 2, y: f.oy - h / 2 + 0.05 * f.wpx, width: w, height: h };
  });
  const hintOpacity = useDerivedValue(() => RING.hintOpacity * frame.value.hint);
  const ringBlurW = char2 ? CHAR2.ring.blurW : 0.05;
  const blurRing = useDerivedValue(() => frame.value.wpx * ringBlurW);

  // 후보 B: SDF 셰이더 uniforms(획·빗 스파인 → 캡슐)
  const sdfU = useDerivedValue(() => {
    const f = frame.value;
    if (mode !== 'B') return SDF_IDLE;
    const segs: number[] = [];
    const rads: number[] = [];
    let n = 0;
    const addLine = (pts: { x: number; y: number }[], ws: number[]) => {
      const step = Math.max(1, Math.ceil(pts.length / 14));
      for (let i = 0; i + step < pts.length + step - 1 && n < MAX_SEGS; i += step) {
        const j = Math.min(i + step, pts.length - 1);
        if (j === i) break;
        segs.push(pts[i]!.x, pts[i]!.y, pts[j]!.x, pts[j]!.y);
        rads.push(ws[i]! / 2, ws[j]! / 2);
        n++;
      }
    };
    if (mode === 'B') {
      for (let i = 0; i < records.length; i++) {
        const k = f.attachK[i] ?? 1;
        if (k < 0) continue;
        const sp = strokeSpine(records[i]!, f.s, k, simplified[i], undefined, shape);
        addLine(sp.pts, sp.widths);
      }
      const strands = combStrands(f.combN, f.s, f.comb, shape);
      for (let i = 0; i < strands.length; i++) addLine(strands[i]!.pts, strands[i]!.widths);
    }
    while (segs.length < MAX_SEGS * 4) segs.push(0, 0, 0, 0);
    while (rads.length < MAX_SEGS * 2) rads.push(0, 0);
    return {
      origin: [f.ox, f.oy],
      wpx: f.wpx,
      s: f.s,
      core: coreU,
      coreK: coreKU,
      k: 0.03,
      nseg: n,
      segs,
      rads,
      soft: 1.6,
    };
  });
  const sdfRect = useDerivedValue(() => {
    const f = frame.value;
    const R = 1.4 * f.s * f.wpx;
    return { x: f.ox - R, y: f.oy - R, width: R * 2, height: R * 2 };
  });

  // ── V12a 몸 빛(core bodyLight): 확산광 uniform·바닥 그림자 둘·눈 구멍 두께. 빛은 화면 고정 왼쪽 위 ──
  // 확산광 사각은 몸 변환(anim) 안에 그린다 — 돔(법선)은 몸과 함께 기울고, 빛 벡터는 −tilt만큼 되돌려 화면에 고정한다(리뷰 L4)
  const coreGeo = shape.core;
  const liftK = volumeOn ? BODY_VOLUME.liftScale : 1;
  const lightU = useDerivedValue(() => {
    const f = frame.value;
    const n = f.night;
    // 세기는 낮밤 쌍을 night로 연속 보간(전환 중 튀지 않게, PM 11-25: 낮 1·밤 0.75)
    const t = bodyLightT(f.wpx) * bodyLightLevelAt(lightDayLv, lightNightLv, n);
    const B = BODY_LIGHT;
    const c = Math.cos(f.tilt);
    const sn = Math.sin(f.tilt);
    return {
      ctr: [0, coreGeo.c * f.s],
      ab: [coreGeo.a * f.s, coreGeo.b * f.s],
      // 화면 빛 → 몸 좌표: 회전 −tilt
      L: [c * LIGHT_DIR[0] + sn * LIGHT_DIR[1], -sn * LIGHT_DIR[0] + c * LIGHT_DIR[1], LIGHT_DIR[2]],
      flatK: B.flat,
      // 양감 v4.1: 빛 쪽 밝힘만 0.35배(위쪽 하이라이트를 줄이고 어둡힘은 그대로)
      lift: t * liftK * (B.lift.day + (B.lift.night - B.lift.day) * n),
      sink: t * (B.sink.day + (B.sink.night - B.sink.day) * n),
      lightCol: [LIGHT_DAY[0] + (LIGHT_NIGHT[0] - LIGHT_DAY[0]) * n, LIGHT_DAY[1] + (LIGHT_NIGHT[1] - LIGHT_DAY[1]) * n, LIGHT_DAY[2] + (LIGHT_NIGHT[2] - LIGHT_DAY[2]) * n],
    };
  });
  // 셰이더 사각 = 몸 경계 상자(채움 비용, 리뷰 L2, 몸 좌표): 핵 + 몸 마스크 리본(획·빗) + 그리는 중 획(몸 좌표로 되돌림),
  // 가장자리 번짐만큼 넓힌다. 상자 밖에 몸이 남으면 빛이 끊기므로 몸 마스크와 같은 리본을 쓴다(램버트 잔차 시험이 끊김을 잡는다)
  const lightRect = useDerivedValue(() => {
    const f = frame.value;
    let x0 = (-coreGeo.a - Math.abs(coreGeo.lean)) * f.s;
    let x1 = (coreGeo.a + Math.abs(coreGeo.lean)) * f.s;
    let y0 = (coreGeo.c - coreGeo.b) * f.s;
    let y1 = (coreGeo.h / 2) * f.s;
    const rs = ribbons.value;
    for (let r = 0; r < rs.length; r++) {
      const p = rs[r]!.positions;
      for (let j = 0; j < p.length; j += 2) {
        x0 = Math.min(x0, p[j]!);
        x1 = Math.max(x1, p[j]!);
        y0 = Math.min(y0, p[j + 1]!);
        y1 = Math.max(y1, p[j + 1]!);
      }
    }
    // 그리는 중 획(몸 변환 밖, base 좌표)을 몸 좌표로 되돌려 넣는다: 역변환 = − (pivot − hop) → 회전 −tilt → ÷ (sx, sy) → + pivot
    const lv = liveV.value;
    if (lv.length > 3) {
      const pivot = (coreH / 2) * f.s;
      const c = Math.cos(f.tilt);
      const sn = Math.sin(f.tilt);
      for (let i = 0; i < lv.length; i++) {
        const px = lv[i]!.x;
        const py = lv[i]!.y - pivot + f.hop;
        const ax = (c * px + sn * py) / f.sx;
        const ay = (-sn * px + c * py) / f.sy + pivot;
        x0 = Math.min(x0, ax);
        x1 = Math.max(x1, ax);
        y0 = Math.min(y0, ay);
        y1 = Math.max(y1, ay);
      }
    }
    const pad = Math.max(0.06, 4 / f.wpx);
    return { x: x0 - pad, y: y0 - pad, width: x1 - x0 + 2 * pad, height: y1 - y0 + 2 * pad };
  });
  // 그림자는 바닥에 남는다(hop에 따라 뜨지 않음). 몸 먹(ink)과 함께 나타나고, 세기 후보와 무관(빛 램프만)
  const castT = useDerivedValue(() => shadowXform(frame.value, coreH, BODY_LIGHT.cast.dx, BODY_LIGHT.cast.dy, CAST_SKEW));
  const contactT = useDerivedValue(() => shadowXform(frame.value, coreH, BODY_LIGHT.contact.dx, BODY_LIGHT.contact.dy, 0));
  const castRect = useDerivedValue(() => {
    const w = frame.value.wpx * frame.value.s;
    const c = BODY_LIGHT.cast;
    return { x: -c.rx * w, y: -c.ry * w, width: 2 * c.rx * w, height: 2 * c.ry * w };
  });
  const contactRect = useDerivedValue(() => {
    const w = frame.value.wpx * frame.value.s;
    const c = BODY_LIGHT.contact;
    return { x: -c.rx * w, y: -c.ry * w, width: 2 * c.rx * w, height: 2 * c.ry * w };
  });
  // 양감 v4.1 접지 그림자 최고 알파  0.18(빛 방향·접촉 그림자 모두). 꺼짐 = 상한 없음(V12a 그대로)
  const groundCap = volumeOn ? BODY_VOLUME.groundShadowAlpha : 1;
  const castBlur = useDerivedValue(() => blurFloorPt(BODY_LIGHT.cast.sigmaW * frame.value.wpx * frame.value.s, dpr));
  const contactBlur = useDerivedValue(() => blurFloorPt(BODY_LIGHT.contact.sigmaW * frame.value.wpx * frame.value.s, dpr));
  const castOpacity = useDerivedValue(() => {
    const f = frame.value;
    const c = BODY_LIGHT.cast;
    return bodyLightT(f.wpx) * f.ink * Math.min(groundCap, c.day + (c.night - c.day) * f.night);
  });
  // 색도 night로 연속 보간(리뷰 M2: 0.5에서 갈색 → 검정으로 튀던 것)
  const castColor = useDerivedValue(() => {
    const n = Math.min(1, Math.max(0, frame.value.night));
    return Float32Array.of(CAST_DAY[0] + (CAST_NIGHT[0] - CAST_DAY[0]) * n, CAST_DAY[1] + (CAST_NIGHT[1] - CAST_DAY[1]) * n, CAST_DAY[2] + (CAST_NIGHT[2] - CAST_DAY[2]) * n, 1);
  });
  const contactOpacity = useDerivedValue(() => {
    const f = frame.value;
    const c = BODY_LIGHT.contact;
    return bodyLightT(f.wpx) * f.ink * Math.min(groundCap, c.day + (c.night - c.day) * f.night);
  });
  // 눈 구멍 두께: 구멍을 위로 민 사본의 아래 끝(구멍 위쪽 안)만 남긴 담묵. 밤(감은 호)에는 없음
  const eyeShadowT = useDerivedValue(() => [{ translateX: BODY_LIGHT.eye.dx }, { translateY: -BODY_LIGHT.eye.shift * 0.16 * eyeScale * frame.value.s }]);
  // 캐릭터 정본 v2는 고임이 곧 접지 그림자다(알파 0.18 하나로) — 빛 방향·접촉 그림자 타원은 그리지 않는다
  const groundShadows = !char2;
  const eyeShadowOpacity = useDerivedValue(() => {
    const f = frame.value;
    return bodyLightT(f.wpx) * (1 - f.night) * f.ink * BODY_LIGHT.eye.opacity;
  });
  const eyeShadowBlur = useDerivedValue(() => maskSigmaW(BODY_LIGHT.eye.sigmaW, frame.value.wpx, dpr));
  const lightOn = lightDayLv > 0 || lightNightLv > 0;

  // ── 양감 v4.1 갈필 근사·확정 밤 몸(volume) ──
  // 갈필 윤곽: 핵 윤곽 경로를 안쪽으로만 칠하는 선 셋(클립 = 핵 → 실루엣 그대로). 무늬는 몸마다 고정(체형 키 시드 — 깜빡임 0)
  const outline = useMemo(() => {
    if (!volumeOn || rasOn) return null;
    const o = coreOutline(1, 160, shape.core);
    let per = 0;
    for (let i = 2; i <= o.length; i += 2) per += Math.hypot(o[i % o.length]! - o[i - 2]!, o[(i + 1) % o.length]! - o[i - 1]!);
    let seed = 0;
    for (let i = 0; i < shapeKey.length; i++) seed = Math.imul(seed ^ shapeKey.charCodeAt(i), 16777619);
    return volumeOutline(seed, per);
  }, [volumeOn, shape, shapeKey, rasOn]);
  // 낮 테 = 몸 먹을 한 단계 짙게(젖은 먹 테 — 안쪽 띠가 살짝 짙음). 밤은 makeBodyPaint의 확정 테(1.6단위)가 맡아 갈필 선은 사라진다
  const outlineRim = useMemo(() => {
    const b = hexToRgb(inkL.dayBody);
    return Float32Array.of(b[0]! * 0.55, b[1]! * 0.55, b[2]! * 0.55, 1);
  }, [inkL]);
  const outlineOpacity = useDerivedValue(() => frame.value.ink * (1 - Math.min(1, Math.max(0, frame.value.night))));
  const bleedOpacity = useDerivedValue(() => (outline ? outline.bleedAlpha : 0) * frame.value.ink);
  const bleedColor = useDerivedValue(() => {
    const n = Math.min(1, Math.max(0, frame.value.night));
    return Float32Array.of(bodyRgb.day[0]! + (bodyRgb.night[0]! - bodyRgb.day[0]!) * n, bodyRgb.day[1]! + (bodyRgb.night[1]! - bodyRgb.day[1]!) * n, bodyRgb.day[2]! + (bodyRgb.night[2]! - bodyRgb.day[2]!) * n, 1);
  });
  const bleedBlur = useDerivedValue(() => maskSigmaW(outline ? outline.bleedSigma : 0.005, frame.value.wpx, dpr));
  // 몸 뒤 남색 밝힘(12-03): 핵 중심, 가운데 알파  .6 → 가장자리 0. 밤에만(night로 연속), 흰 빛 아님
  const glowT = useDerivedValue(() => {
    const f = frame.value;
    return [{ translateX: f.ox }, { translateY: f.oy + coreGeo.c * f.s * f.wpx }, { scale: f.wpx * f.s }];
  });
  const glowOpacity = useDerivedValue(() => NIGHT_BODY_V3.glowAlpha * Math.min(1, Math.max(0, frame.value.night)) * frame.value.ink);
  const eyeNightColor = volumeOn ? NIGHT_BODY_V3.eye : PALETTE.night.eye;

  // ── 정본 레이어 래스터 자리(몸 좌표, 크기 1 핵): 래스터 몸 폭 = 1W, 정수리 = −h/2. 체형이 다르면 세로만 늘인다 ──
  const RB = CHAR2_RASTER.body;
  const rasSy = shape.core.h / ((RB.bottom - RB.top) / RB.bodyW);
  const rasRect = { x: -RB.cx / RB.bodyW, y: -shape.core.h / 2 - (RB.top / RB.bodyW) * rasSy, width: RB.size[0] / RB.bodyW, height: (RB.size[1] / RB.bodyW) * rasSy };
  const rasOpacity = useDerivedValue(() => (char2 ? frame.value.ink : 0));
  const rasTexOpacity = useDerivedValue(() => (char2 ? 0.45 * (1 - Math.min(1, Math.max(0, frame.value.night))) * frame.value.ink : 0));
  const rasRimOpacity = useDerivedValue(() => (char2 ? NIGHT_BODY_V3.rimAlpha * Math.min(1, Math.max(0, frame.value.night)) * frame.value.ink : 0));
  // 밤 테 두께 = 1.6pt(벡터 밤 몸 테와 같은 굵기) — 몸 좌표 단위로
  const rasRimR = useDerivedValue(() => (char2 ? 1.6 / Math.max(frame.value.wpx * frame.value.s, 1) : 0));
  // 감 래스터 상자: 감 자리(kakiAnchor = 정수리 + KAKI.sink)에서 실측 가로 자리 · 내려앉음만큼
  const KR = CHAR2_RASTER.kaki;
  const kakiRect = { x: KR.dx - KR.wOfBody / 2, y: KR.sink - KAKI.sink - KR.hOfBody, width: KR.wOfBody, height: KR.hOfBody };
  // 붓 꼬리 래스터 자세: 가중(정면 · T1 · T2 · T3)과 회전(도 — 뿌리 축). 애도 날 = T3만 · 움직임 0, 자세 값이 없으면 정면 붓끝
  // 64pt 아래는 흔들림 끔 · 가중 × 먹 농도(인트로 낙하 전 꼬리만 허공에 뜨지 않게, 리뷰 2). char2 없음(v2 운영) = 상수 — 프레임을 읽지 않아 다시 돌지 않는다
  const tailState = useDerivedValue(() => {
    if (!char2) return TAIL_IDLE;
    const f = frame.value;
    const r = rasterTailState(f.tail, mournOn, f.wpx * f.s < 64);
    const k = f.ink;
    return { w: [r.w[0] * k, r.w[1] * k, r.w[2] * k, r.w[3] * k], a1: r.a1, a2: r.a2 };
  });
  const tailBase = (id: (typeof TAIL_IDS)[number]) => [CHAR2_RASTER.tails[id].rootW[0], shape.core.h / 2 + CHAR2_RASTER.tails[id].rootW[1]] as const;
  const tf = tailBase('front');
  const t1b = tailBase('t1');
  const t2b = tailBase('t2');
  const t3b = tailBase('t3');
  const tailXfFront = [{ translateX: tf[0] }, { translateY: tf[1] }];
  const tailXfT1 = useDerivedValue(() => [{ translateX: t1b[0] }, { translateY: t1b[1] }, { rotate: (tailState.value.a1 * Math.PI) / 180 }]);
  const tailXfT2 = useDerivedValue(() => [{ translateX: t2b[0] }, { translateY: t2b[1] }, { rotate: (tailState.value.a2 * Math.PI) / 180 }]);
  const tailXfT3 = [{ translateX: t3b[0] }, { translateY: t3b[1] }];
  const tailXf = { front: tailXfFront, t1: tailXfT1, t2: tailXfT2, t3: tailXfT3 };
  const tailOpFront = useDerivedValue(() => tailState.value.w[0]!);
  const tailOpT1 = useDerivedValue(() => tailState.value.w[1]!);
  const tailOpT2 = useDerivedValue(() => tailState.value.w[2]!);
  const tailOpT3 = useDerivedValue(() => tailState.value.w[3]!);
  const tailOp = { front: tailOpFront, t1: tailOpT1, t2: tailOpT2, t3: tailOpT3 };
  // 밤 꼬리: 몸처럼 어둡게(채도 0.5 · 밝기 0.55까지)
  const tailMatrix = useDerivedValue(() => {
    if (!char2) return IDENTITY_MATRIX;
    const n = Math.min(1, Math.max(0, frame.value.night));
    // 애도 날: 갈색 붓대 · 털을 몸 먹과 같은 무채로(채도 0.15, 명도 그대로 — 붓 형태는 남긴다)
    const sat = mournOn ? 0.15 : 1 - 0.5 * n;
    const br = 1 - 0.45 * n;
    const lr = 0.2126 * (1 - sat);
    const lg = 0.7152 * (1 - sat);
    const lb = 0.0722 * (1 - sat);
    return [(lr + sat) * br, lg * br, lb * br, 0, 0, lr * br, (lg + sat) * br, lb * br, 0, 0, lr * br, lg * br, (lb + sat) * br, 0, 0, 0, 0, 0, 1, 0];
  });
  // 애도 날 감 = 채도 0 + 루미넌스 보존(gray = gain·Y + bias): 명암 · 꼭지 윤곽이 남는 먹색. 알파는 그대로
  const kakiGriefMatrix = (() => {
    const g = KAKI.griefRaster.gain;
    const b = KAKI.griefRaster.bias;
    const r = [0.2126 * g, 0.7152 * g, 0.0722 * g];
    return [r[0]!, r[1]!, r[2]!, 0, b, r[0]!, r[1]!, r[2]!, 0, b, r[0]!, r[1]!, r[2]!, 0, b, 0, 0, 0, 1, 0];
  })();
  // 밤 감 = 채도를 낮추고 어둡게(night로 연속): 회색축으로 0.55만큼, 밝기 ×0.62
  const kakiMatrix = useDerivedValue(() => {
    if (!char2) return IDENTITY_MATRIX;
    const n = Math.min(1, Math.max(0, frame.value.night));
    const sat = 1 - 0.55 * n;
    const br = 1 - 0.38 * n;
    const lr = 0.2126 * (1 - sat);
    const lg = 0.7152 * (1 - sat);
    const lb = 0.0722 * (1 - sat);
    return [(lr + sat) * br, lg * br, lb * br, 0, 0, lr * br, (lg + sat) * br, lb * br, 0, 0, lr * br, lg * br, (lb + sat) * br, 0, 0, 0, 0, 0, 1, 0];
  });

  // ── M1 반가움 두 획(README 4절): 몸과 같은 먹, 끝이 둥근 짧은 획 둘, 머리 왼쪽 위. 애도 날 0(공유 카드는 Mongmangi를 쓰지 않음) ──
  const m1Path = useMemo(() => {
    if (!char2) return null;
    const p = Skia.PathBuilder.Make();
    for (const k of m1Strokes(shape)) {
      p.moveTo(k.x0, k.y0);
      p.lineTo(k.x1, k.y1);
    }
    return { path: p.build(), w: m1Strokes(shape)[0]!.w };
  }, [char2, shape]);
  const markOpacity = useDerivedValue(() => (char2 && !mournOn ? Math.min(1, Math.max(0, frame.value.mark ?? 0)) * frame.value.ink : 0));
  const markBleedBlur = useDerivedValue(() => (char2 ? maskSigmaW(0.016, frame.value.wpx, dpr) : 0));
  const markBlur = useDerivedValue(() => (char2 ? maskSigmaW(0.006, frame.value.wpx, dpr) : 0));

  // ── 감(캐릭터 정본 v2): 정수리 가운데에 얹힘, 크기·자리 고정, 몸짓 기울기를 따름(몸 변환 안). 애도 날 먹색 엷게, 밤 낮은 채도 ──
  const kaki = char2 ? kakiPaths() : null;
  const kakiT = useDerivedValue(() => {
    if (!char2) return NO_XF;
    const f = frame.value;
    const a = kakiAnchor(f.s, shape);
    return [{ translateX: a.x }, { translateY: a.y }, { scale: f.s }];
  });
  const kakiCol = useDerivedValue(() => {
    if (!char2) return KAKI_COL_IDLE;
    const n = Math.min(1, Math.max(0, frame.value.night));
    const mix = (k: 'fruit' | 'shade' | 'leaf' | 'leafDark') => {
      if (mournOn) return hexToRgb(KAKI_GRIEF[k]);
      const d = hexToRgb(KAKI_DAY[k]);
      const m = hexToRgb(KAKI_NIGHT[k]);
      return [d[0]! + (m[0]! - d[0]!) * n, d[1]! + (m[1]! - d[1]!) * n, d[2]! + (m[2]! - d[2]!) * n];
    };
    const c = (v: number[]) => Float32Array.of(v[0]!, v[1]!, v[2]!, 1);
    return { fruit: c(mix('fruit')), shade: c(mix('shade')), leaf: c(mix('leaf')), leafDark: c(mix('leafDark')) };
  });
  const kakiFruit = useDerivedValue(() => kakiCol.value.fruit);
  const kakiShade = useDerivedValue(() => kakiCol.value.shade);
  const kakiLeaf = useDerivedValue(() => kakiCol.value.leaf);
  const kakiLeafDark = useDerivedValue(() => kakiCol.value.leafDark);
  const kakiOpacity = useDerivedValue(() => (char2 ? (mournOn ? KAKI_GRIEF.alpha : 1) * frame.value.ink : 0));
  const kakiRasterOpacity = useDerivedValue(() => (char2 ? frame.value.ink : 0));
  const kakiBlur = useDerivedValue(() => (char2 ? maskSigmaW(0.004, frame.value.wpx, dpr) : 0));

  return (
    <Group>
      {volumeOn && (
        <Group transform={glowT} opacity={glowOpacity}>
          <Circle cx={0} cy={0} r={NIGHT_BODY_V3.glowR}>
            <RadialGradient c={{ x: 0, y: 0 }} r={NIGHT_BODY_V3.glowR} colors={[NIGHT_BODY_V3.glow, `${NIGHT_BODY_V3.glow}00`]} />
          </Circle>
        </Group>
      )}
      {lightOn && groundShadows && (
        <>
          <Group transform={castT}>
            <Oval rect={castRect} color={castColor} opacity={castOpacity}>
              <BlurMask blur={castBlur} style="normal" />
            </Oval>
          </Group>
          <Group transform={contactT}>
            <Oval rect={contactRect} color={BODY_LIGHT.contact.color} opacity={contactOpacity}>
              <BlurMask blur={contactBlur} style="normal" />
            </Oval>
          </Group>
        </>
      )}
      <Oval rect={hintRect} color={inkL.wash} opacity={hintOpacity}>
        <BlurMask blur={8} style="normal" />
      </Oval>
      {char2 ? (
        <Path path={ringPath} color={ringColor} opacity={ringOpacity}>
          <BlurMask blur={blurRing} style="normal" />
        </Path>
      ) : (
        <Oval rect={ringRect} color={ringColor} opacity={ringOpacity}>
          <BlurMask blur={blurRing} style="normal" />
        </Oval>
      )}
      {char2 && (
        // 수채 고임의 진한 가운데(몸 바로 아래) — 정본 바닥 줄 농도
        <Path path={ringCorePath} color={ringColor} opacity={ringCoreOpacity}>
          <BlurMask blur={blurRing} style="normal" />
        </Path>
      )}
      <Group transform={base} opacity={freshOpacity}>
        <Group transform={anim}>
          <Vertices vertices={freshV} indices={freshI} mode="triangles" color={inkL.wash}>
            <BlurMask blur={freshBlur} style="normal" />
          </Vertices>
        </Group>
      </Group>
      {/* 받침 획 = 바닥에 번진 담묵 한 띠(몸 마스크 밖, 몸 아래, 밤에도) */}
      <Group transform={base} opacity={groundOpacity}>
        <Group transform={anim}>
          <Oval rect={groundRect} color={groundColor}>
            <BlurMask blur={groundBlur} style="normal" />
          </Oval>
        </Group>
      </Group>
      {/* 양감 v4.1 짧은 먹 물듦: 핵 경로 바깥으로만(등방, 섬유 0) 엷게 — 몸 아래 */}
      {outline && (
        <Group transform={base}>
          <Group transform={anim}>
            <Group transform={coreT}>
              <Path path={CORE_PATH} color={bleedColor} opacity={bleedOpacity}>
                <BlurMask blur={bleedBlur} style="outer" />
              </Path>
            </Group>
          </Group>
        </Group>
      )}
      {/* 바깥 레이어: 눈 구멍(dstOut)을 칠한 몸에서만 빼기 위해 분리 */}
      <Group layer>
        <Group layer={paint}>
          {mode === 'A' ? (
            <Group transform={base}>
              <Group transform={anim}>
                {!rasOn && (
                  <Group transform={coreT}>
                    <Path path={CORE_PATH} color="white" />
                  </Group>
                )}
                <Vertices vertices={vtx} indices={idx} mode="triangles" color="white" />
              </Group>
              <Vertices vertices={liveV} indices={liveI} mode="triangles" color="white" />
            </Group>
          ) : (
            <>
              <Rect rect={sdfRect}>
                <Shader source={bodySdfFx} uniforms={sdfU} />
              </Rect>
              <Group transform={base}>
                <Vertices vertices={liveV} indices={liveI} mode="triangles" color="white" />
              </Group>
            </>
          )}
        </Group>
        {ras && rasOn && (
          // 정본 래스터 몸(꼬리 칠 위 — 꼬리는 몸 뒤): 밤 테(팽창한 같은 알파) → 몸 먹 → 수채 농담
          <Group transform={base}>
            <Group transform={anim}>
              <Group transform={coreT}>
                {ras.tails &&
                  TAIL_IDS.map((id) => (
                    // 붓 꼬리(몸 뒤): 뿌리 축으로 회전 · 자세마다 래스터 교체(가중 겹침)
                    <Group key={id} transform={tailXf[id]} opacity={tailOp[id]}>
                      <SkImageNode image={ras.tails![id]} rect={TAIL_RECT[id]} fit="fill">
                        <ColorMatrix matrix={tailMatrix} />
                      </SkImageNode>
                    </Group>
                  ))}
                <Group opacity={rasRimOpacity}>
                  <SkImageNode image={ras.body} rect={rasRect} fit="fill">
                    <Morphology radius={rasRimR} operator="dilate" />
                    <BlendColor color={NIGHT_BODY_V3.rim} mode="srcIn" />
                  </SkImageNode>
                </Group>
                <Group opacity={rasOpacity}>
                  <SkImageNode image={ras.body} rect={rasRect} fit="fill">
                    <BlendColor color={bleedColor} mode="srcIn" />
                  </SkImageNode>
                </Group>
                {ras.tex && <SkImageNode image={ras.tex} rect={rasRect} fit="fill" opacity={rasTexOpacity} blendMode="srcATop" />}
              </Group>
            </Group>
          </Group>
        )}
        {mode === 'A' && (
          <Group transform={base}>
            <Group transform={anim}>
              <Group transform={coreT} clip={CORE_PATH} invertClip>
                <Group transform={invS}>
                  <Vertices vertices={inkV} indices={inkI} textures={inkT} mode="triangles" blendMode="srcATop">
                    <Shader source={strokeInkFx} uniforms={inkU} />
                  </Vertices>
                </Group>
              </Group>
            </Group>
          </Group>
        )}
        {outline && mode === 'A' && (
          // 갈필 근사: 안쪽 윤곽 두께가 0.5(끊김 있음)~2.2단위로 출렁(선 폭은 클립 때문에 절반만 보여 2배로 준다). srcATop = 칠한 몸 안에서만
          <Group transform={base} opacity={outlineOpacity}>
            <Group transform={anim}>
              <Group transform={coreT} clip={CORE_PATH}>
                <Path path={CORE_PATH} style="stroke" strokeWidth={outline.widths[0] * 2} color={outlineRim} blendMode="srcATop">
                  <DashPathEffect intervals={outline.thin} />
                </Path>
                <Path path={CORE_PATH} style="stroke" strokeWidth={outline.widths[1] * 2} color={outlineRim} blendMode="srcATop">
                  <DashPathEffect intervals={outline.mid} />
                </Path>
                <Path path={CORE_PATH} style="stroke" strokeWidth={outline.widths[2] * 2} color={outlineRim} blendMode="srcATop">
                  <DashPathEffect intervals={outline.thick} />
                </Path>
              </Group>
            </Group>
          </Group>
        )}
        {lightOn && (
          <Group transform={base}>
            <Group transform={anim}>
              <Rect rect={lightRect} blendMode="srcATop">
                <Shader source={bodyLightFx} uniforms={lightU} />
              </Rect>
            </Group>
          </Group>
        )}
        <Group transform={base}>
          <Group transform={anim}>
            <Path path={eyes} color="black" blendMode="dstOut" opacity={eyeHoleOpacity}>
              <BlurMask blur={eyeBlur} style="normal" />
            </Path>
            {lightOn && !char2 && (
              // dstOver: 몸이 칠해진 곳에는 안 보이고 방금 뺀 구멍(투명)에만 깔린다 — 위로 민 사본이 구멍과 겹친 위쪽 띠만 남는다.
              // 눈 구멍 경로로 클립(리뷰 M3): 먹이 덜 찬 동안(ink < 1) 몸 전체가 반투명이라 dstOver가 구멍 밖 몸에도 비치던 것을 막는다
              <Group clip={eyes}>
                <Group transform={eyeShadowT}>
                  <Path path={eyes} color={BODY_LIGHT.eye.color} opacity={eyeShadowOpacity} blendMode="dstOver">
                    <BlurMask blur={eyeShadowBlur} style="normal" />
                  </Path>
                </Group>
              </Group>
            )}
            <Path path={eyes} color={eyeNightColor} opacity={eyeNightOpacity} />
          </Group>
        </Group>
      </Group>
      {m1Path && (
        <Group transform={base}>
          <Group transform={anim}>
            <Group transform={coreT} opacity={markOpacity}>
              {/* 붓 번짐: 같은 획을 두 배 굵게 엷고 부드럽게 한 겹 깔아 가장자리가 종이에 스민다 */}
              <Path path={m1Path.path} style="stroke" strokeWidth={m1Path.w * 2.1} strokeCap="round" color={bleedColor} opacity={0.16}>
                <BlurMask blur={markBleedBlur} style="normal" />
              </Path>
              <Path path={m1Path.path} style="stroke" strokeWidth={m1Path.w} strokeCap="round" color={bleedColor}>
                <BlurMask blur={markBlur} style="solid" />
              </Path>
            </Group>
          </Group>
        </Group>
      )}
      {kaki && ras?.kaki && (
        <Group transform={base}>
          <Group transform={anim}>
            <Group transform={kakiT} opacity={kakiRasterOpacity}>
              <SkImageNode image={ras.kaki} rect={kakiRect} fit="fill">
                <ColorMatrix matrix={mournOn ? kakiGriefMatrix : kakiMatrix} />
              </SkImageNode>
            </Group>
          </Group>
        </Group>
      )}
      {kaki && !ras?.kaki && (
        <Group transform={base}>
          <Group transform={anim}>
            <Group transform={kakiT} opacity={kakiOpacity}>
              <Path path={kaki.fruit} color={kakiFruit}>
                <BlurMask blur={kakiBlur} style="solid" />
              </Path>
              {/* 수채 번짐 테: 열매 안쪽 아래로 짙은 띠(광택 0) */}
              <Group clip={kaki.fruit}>
                <Path path={kaki.fruit} style="stroke" strokeWidth={0.03} color={kakiShade} opacity={0.7}>
                  <BlurMask blur={0.01} style="normal" />
                </Path>
              </Group>
              <Path path={kaki.stem} color={kakiLeafDark} />
              <Path path={kaki.leaves} color={kakiLeaf} />
              <Path path={kaki.leaves} style="stroke" strokeWidth={0.008} color={kakiLeafDark} opacity={0.8} />
            </Group>
          </Group>
        </Group>
      )}
    </Group>
  );
}
