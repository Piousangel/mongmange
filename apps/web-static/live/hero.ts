// 첫 화면(/)·영문(/en/) 살아 있는 k0-tail 몽망이(감 0 · 두 가닥 0 · 세모 귀 2 · 붓 꼬리 · 손그림 톤).
// `@mong/core/src/viewer` 경량 진입점의 기하(핵 윤곽·눈·리본·팔레트)만 묶어 2D 캔버스로 그린다.
// 외부 자원·네트워크·저장소·쿠키·innerHTML 0. 동작 줄이기(prefers-reduced-motion: reduce)에서는 정지 포즈 한 프레임만 그린다.
import {
  buildRibbon,
  coreOutline,
  coreParams,
  eyeCenters,
  eyeMix,
  eyeShapeCached,
  PALETTE,
} from '@mong/core/src/viewer';

/** 캐릭터 정본 v2(k0-tail) 실측 몸 비율·윤곽(packages/core/src/visual/charV2.ts와 같은 값) */
export const K0_ASPECT = 1.4582;
const K0_PROFILE: readonly number[] = [
  0.0, 0.186, 0.265, 0.305, 0.335, 0.357, 0.38, 0.396, 0.412, 0.424, 0.437, 0.447, 0.456, 0.462,
  0.468, 0.475, 0.481, 0.484, 0.487, 0.49, 0.493, 0.494, 0.496, 0.497, 0.499, 0.499, 0.5, 0.5,
  0.498, 0.496, 0.494, 0.487, 0.48, 0.466, 0.452, 0.431, 0.41, 0.381, 0.352, 0.305, 0.24,
];

const K0_EYES = { spacing: 0.3766, heightFrac: 0.4138, diameter: 0.1116 } as const;
const K0_EAR = { tipX: 0.33, riseW: 0.164, outX: 0.415, inX: 0.08 } as const;
const K0_TAIL = { rootX: -0.41, rootY: 0.14, length: 0.68, points: 26 } as const;
/** 반가움 두 획 M1(packages/core/src/visual/marks.ts k0-tail 자리와 같은 값) */
const K0_M1 = [
  { cx: -0.4866, cy: -0.0841, len: 0.1433, w: 0.0509, dirDeg: 62 },
  { cx: -0.5668, cy: -0.0155, len: 0.1405, w: 0.0517, dirDeg: 35 },
] as const;

export interface HeroPose {
  breath: number;
  squish: number;
  blink: number;
  tailLift: number;
  tailSwayDeg: number;
  tailTipFlexDeg: number;
  earPerk: number;
  markAlpha: number;
  gazeX: number;
  gazeY: number;
}

export interface TailSpinePoint {
  x: number;
  y: number;
  t: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(x: number): number {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

/** 결정적 손그림 가장자리 출렁임(프레임마다 떨리지 않게 각도·위상으로만 계산) */
function inkWobble(theta: number, amp: number, seed: number): number {
  return (
    amp *
    (0.45 * Math.sin(theta * 5 + seed) +
      0.32 * Math.sin(theta * 11 - seed * 1.7) +
      0.23 * Math.cos(theta * 19 + seed * 0.6))
  );
}

/** 시각(초)과 마지막 톡 시각(초, 음수면 없음) → k0-tail 자세. 동작 줄이기(reduced)면 정지 포즈 */
export function computeHeroPose(
  timeSec: number,
  tapSinceSec: number,
  reduced: boolean,
  gazeX = 0,
  gazeY = 0,
): HeroPose {
  if (reduced) {
    const active = tapSinceSec >= 0 && tapSinceSec < 0.6;
    return {
      breath: 0,
      squish: 0,
      blink: 0,
      tailLift: active ? 0.85 : 0.22,
      tailSwayDeg: 0,
      tailTipFlexDeg: 0,
      earPerk: active ? 0.012 : 0,
      markAlpha: active ? 0.92 : 0,
      gazeX: 0,
      gazeY: 0,
    };
  }

  const breath = Math.sin((timeSec * Math.PI * 2) / 3.6);

  // 자연스러운 깜박임(약 4.2초 주기, 세 번에 한 번은 짧은 두 번 깜박임)
  const blinkCycle = 4.2;
  const cycleIdx = Math.floor(timeSec / blinkCycle);
  const phase = timeSec - cycleIdx * blinkCycle;
  let blink = 0;
  if (phase > 0.3 && phase < 0.45) {
    blink = Math.sin(((phase - 0.3) / 0.15) * Math.PI);
  } else if (cycleIdx % 3 === 2 && phase > 0.56 && phase < 0.7) {
    blink = Math.sin(((phase - 0.56) / 0.14) * Math.PI);
  }

  // 기본 T2 편안한 꼬리 흔들림(2.8초 주기)
  const idleSway = 5.2 * Math.sin((timeSec * Math.PI * 2) / 2.8);
  const idleTipFlex = 7.5 * Math.sin((timeSec * Math.PI * 2) / 2.8 - 0.75);

  // 클릭/탭 반응: T1 세움 + 부드러운 꼬리 흔들림 + M1 반가움 두 획
  let tailLift = 0.22;
  let wagDeg = 0;
  let wagTipDeg = 0;
  let squish = 0;
  let earPerk = 0;
  let markAlpha = 0;

  if (tapSinceSec >= 0 && tapSinceSec < 2.6) {
    const rise = tapSinceSec < 0.32 ? smooth(tapSinceSec / 0.32) : 1;
    const fall = tapSinceSec > 1.35 ? 1 - smooth((tapSinceSec - 1.35) / 0.95) : 1;
    const liftEnv = rise * fall;
    tailLift = 0.22 + 0.72 * liftEnv;

    const decay = Math.exp(-tapSinceSec * 1.45);
    wagDeg = 10.5 * Math.sin(tapSinceSec * 12.5) * decay;
    wagTipDeg = 14 * Math.sin(tapSinceSec * 12.5 - 0.85) * decay;
    squish = 0.032 * Math.sin(tapSinceSec * 10.5) * Math.exp(-tapSinceSec * 2.6);
    earPerk = 0.018 * liftEnv;

    // M1 두 획: 0.1초 나타남 → 1.15초 유지 → 0.4초 마름
    if (tapSinceSec < 0.1) markAlpha = tapSinceSec / 0.1;
    else if (tapSinceSec <= 1.25) markAlpha = 1;
    else if (tapSinceSec < 1.65) {
      const d = (tapSinceSec - 1.25) / 0.4;
      markAlpha = 1 - d * d;
    }
  }

  return {
    breath,
    squish,
    blink: clamp01(blink),
    tailLift: clamp01(tailLift),
    tailSwayDeg: idleSway * (1 - 0.4 * (tailLift - 0.22)) + wagDeg,
    tailTipFlexDeg: idleTipFlex + wagTipDeg,
    earPerk,
    markAlpha: clamp01(markAlpha),
    gazeX: Math.max(-0.014, Math.min(0.014, gazeX)),
    gazeY: Math.max(-0.01, Math.min(0.01, gazeY)),
  };
}

/**
 * 붓 꼬리 스파인(W 단위, 핵 중심 원점, y 아래).
 * P1 규칙: 처진 자세 금지 — 모든 점이 뿌리보다 위로만 향한다(각도 45°~158°).
 */
export function buildTailSpine(pose: HeroPose): TailSpinePoint[] {
  const n = K0_TAIL.points;
  const ds = K0_TAIL.length / (n - 1);
  const pts: TailSpinePoint[] = [{ x: K0_TAIL.rootX, y: K0_TAIL.rootY, t: 0 }];
  // 대나무 붓대는 왼쪽 위로 비스듬히(약 132°), 붓목 위 붓털은 하늘을 향해 부드러운 S곡선으로 솟는다(k0-tail 정본)
  const baseAngle = 136 - 14 * pose.tailLift;
  for (let i = 1; i < n; i++) {
    const u = i / (n - 1);
    let bend: number;
    if (u < 0.5) {
      bend = -8 * u;
    } else {
      const v = (u - 0.5) / 0.5;
      bend = -4 - 46 * Math.pow(v, 0.9) + 12 * Math.sin(v * Math.PI);
    }
    const sway = pose.tailSwayDeg * (0.22 + 0.78 * u);
    const tipFlex = u > 0.48 ? pose.tailTipFlexDeg * ((u - 0.48) / 0.52) : 0;
    const deg = Math.max(52, Math.min(156, baseAngle + bend + sway + tipFlex));
    const rad = (deg * Math.PI) / 180;
    const prev = pts[i - 1]!;
    pts.push({
      x: prev.x + Math.cos(rad) * ds,
      y: prev.y - Math.sin(rad) * ds,
      t: i * 10,
    });
  }
  return pts;
}

/** core 기하(coreParams·coreOutline·eyeCenters·eyeShapeCached)로 k0-tail 고정 부품을 미리 만든다 */
export interface K0Geometry {
  bodyParams: ReturnType<typeof coreParams>;
  bodyPts: number[];
  eyePos: { lx: number; rx: number; y: number };
  eyeOpen: number[];
  eyeScale: number;
  poolPts: number[];
}

export function createK0Geometry(): K0Geometry {
  const base = coreParams(K0_ASPECT);
  const bodyParams = { ...base, lean: 0, prof: K0_PROFILE };
  const rawBody = coreOutline(1, 144, bodyParams);
  const bodyPts: number[] = [];
  for (let i = 0; i < rawBody.length; i += 2) {
    const x = rawBody[i]!;
    const y = rawBody[i + 1]!;
    const th = Math.atan2(y, x);
    const w = 1 + inkWobble(th, 0.0085, 1.1);
    bodyPts.push(x * w, y * w);
  }

  const eyePos = eyeCenters(bodyParams, {
    spacing: K0_EYES.spacing,
    heightFrac: K0_EYES.heightFrac,
  });
  const eyeOpen = eyeShapeCached('open');
  const eyeScale = K0_EYES.diameter / 0.16;

  // 바닥 고임(수채 가장자리 출렁임)
  const poolPts: number[] = [];
  const poolN = 72;
  const rx = 1.28 / 2;
  const ry = 0.255 / 2;
  const cy = bodyParams.h / 2 - 0.025;
  for (let i = 0; i < poolN; i++) {
    const a = (i / poolN) * Math.PI * 2;
    const r = 1 + inkWobble(a, 0.048, 2.4);
    poolPts.push(Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r);
  }

  return { bodyParams, bodyPts, eyePos, eyeOpen, eyeScale, poolPts };
}

function tracePoly(ctx: CanvasRenderingContext2D, flat: readonly number[]): void {
  if (flat.length < 4) return;
  ctx.beginPath();
  ctx.moveTo(flat[0]!, flat[1]!);
  for (let i = 2; i < flat.length; i += 2) ctx.lineTo(flat[i]!, flat[i + 1]!);
  ctx.closePath();
}

/** buildRibbon이 만든 삼각형 리본을 2D 캔버스에 칠한다 */
function fillRibbon(
  ctx: CanvasRenderingContext2D,
  positions: readonly number[],
  indices: readonly number[],
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]! * 2;
    const b = indices[i + 1]! * 2;
    const c = indices[i + 2]! * 2;
    ctx.moveTo(positions[a]!, positions[a + 1]!);
    ctx.lineTo(positions[b]!, positions[b + 1]!);
    ctx.lineTo(positions[c]!, positions[c + 1]!);
    ctx.closePath();
  }
  ctx.fill();
}

/** 세모 귀(끝이 둥근 손그림 삼각형 — k0-tail 열림 반경 0.06W 반영) 경로 */
function traceEar(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  crownY: number,
  perk: number,
  inset = 0,
): void {
  const ox = side * (K0_EAR.outX - inset * 0.58);
  const oy = -0.075 - inset * 0.62;
  const ix = side * (K0_EAR.inX + inset * 0.78);
  const iy = crownY + 0.032 + inset * 0.34;
  const tx = side * (K0_EAR.tipX - inset * 0.2);
  const ty = crownY - K0_EAR.riseW - perk + inset * 0.8;
  const r = Math.max(0.032, 0.072 - inset * 0.28);

  const innerShoulderX = tx - side * r * 0.84;
  const innerShoulderY = ty + r * 0.72;
  const outerShoulderX = tx + side * r * 0.72;
  const outerShoulderY = ty + r * 0.88;

  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.quadraticCurveTo(
    side * (K0_EAR.outX + 0.015 - inset * 0.58),
    (oy + outerShoulderY) * 0.5 - 0.01,
    outerShoulderX,
    outerShoulderY,
  );
  ctx.quadraticCurveTo(tx, ty - 0.022, innerShoulderX, innerShoulderY);
  ctx.quadraticCurveTo(
    (innerShoulderX + ix) * 0.5,
    (innerShoulderY + iy) * 0.5 - 0.008,
    ix,
    iy,
  );
  ctx.quadraticCurveTo((ix + ox) * 0.5, Math.max(oy, iy) + 0.025, ox, oy);
  ctx.closePath();
}

function drawBrushTail(ctx: CanvasRenderingContext2D, pose: HeroPose): void {
  const spine = buildTailSpine(pose);
  const splitIdx = 12; // 0..12 대나무 붓대, 11..25 붓털

  // 1) 대나무 붓대 (외곽 먹선 → 따뜻한 대나무 몸 → 은은한 결 하이라이트)
  const handlePts = spine.slice(0, splitIdx + 1);
  const handleWidths = handlePts.map((_, i) => {
    const u = i / (handlePts.length - 1);
    const knot =
      0.01 * Math.exp(-Math.pow((u - 0.34) / 0.07, 2)) +
      0.011 * Math.exp(-Math.pow((u - 0.84) / 0.08, 2));
    return 0.074 - 0.006 * u + knot;
  });
  const handleOuter = buildRibbon(handlePts, {
    widths: handleWidths.map((w) => w + 0.016),
    roundStart: true,
    roundEnd: true,
  });
  fillRibbon(ctx, handleOuter.positions, handleOuter.indices, '#2B231A');

  const handleCore = buildRibbon(handlePts, {
    widths: handleWidths,
    roundStart: true,
    roundEnd: true,
  });
  fillRibbon(ctx, handleCore.positions, handleCore.indices, '#574530');

  const handleLight = buildRibbon(handlePts, {
    widths: handleWidths.map((w) => w * 0.35),
    roundStart: false,
    roundEnd: false,
  });
  fillRibbon(ctx, handleLight.positions, handleLight.indices, 'rgba(138, 118, 88, 0.58)');

  // 대나무 마디 & 붓목(고리)
  for (const idx of [4, 10, splitIdx]) {
    const a = spine[Math.max(0, idx - 1)]!;
    const b = spine[Math.min(spine.length - 1, idx + 1)]!;
    const p = spine[idx]!;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    ctx.fillStyle = idx === splitIdx ? '#241E18' : '#35291D';
    const w = idx === splitIdx ? 0.038 : 0.016;
    const h = idx === splitIdx ? 0.098 : 0.088;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // 2) 붓털(물기 있는 옅은 회색 바탕 → 풍성한 진한 먹 붓배 → 가늘게 말린 끝 붓털)
  const hairPts = spine.slice(splitIdx - 1);
  const hairOuterWidths = hairPts.map((_, i) => {
    const u = i / (hairPts.length - 1);
    const belly = Math.sin(Math.pow(u, 0.68) * Math.PI);
    const tip = Math.pow(1 - u, 1.15);
    return 0.01 + 0.185 * belly * (0.48 + 0.52 * tip);
  });
  const hairGrey = buildRibbon(hairPts, {
    widths: hairOuterWidths,
    roundStart: true,
    roundEnd: false,
  });
  fillRibbon(ctx, hairGrey.positions, hairGrey.indices, '#6F6A62');

  const inkHairPts = hairPts.slice(1);
  const inkHairWidths = inkHairPts.map((_, i) => {
    const u = (i + 1) / (hairPts.length - 1);
    const belly = Math.sin(Math.pow(u, 0.82) * Math.PI);
    return 0.008 + 0.155 * belly * (0.56 + 0.44 * (1 - u));
  });
  const hairInk = buildRibbon(inkHairPts, {
    widths: inkHairWidths,
    roundStart: true,
    roundEnd: false,
  });
  fillRibbon(ctx, hairInk.positions, hairInk.indices, PALETTE.day.body);

  // 비백(붓털 하이라이트 — 붓목 위 옅은 결)
  const bibaekPts = hairPts.slice(1, -4).map((pt, i) => ({
    x: pt.x - 0.02 + i * 0.0015,
    y: pt.y + 0.01,
    t: pt.t,
  }));
  if (bibaekPts.length >= 2) {
    const bibaek = buildRibbon(bibaekPts, {
      widths: bibaekPts.map((_, i) => 0.026 * Math.sin(((i + 0.5) / bibaekPts.length) * Math.PI)),
      roundStart: true,
      roundEnd: false,
    });
    fillRibbon(ctx, bibaek.positions, bibaek.indices, 'rgba(239, 232, 218, 0.46)');
  }
}

function drawM1Marks(ctx: CanvasRenderingContext2D, crownY: number, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha * 0.9;
  ctx.strokeStyle = '#252320';
  ctx.lineCap = 'round';
  for (const s of K0_M1) {
    const a = (s.dirDeg * Math.PI) / 180;
    const half = (s.len - s.w) / 2;
    const cx = s.cx;
    const cy = crownY + s.cy;
    ctx.lineWidth = s.w;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(a) * half, cy - Math.sin(a) * half);
    ctx.lineTo(cx + Math.cos(a) * half, cy + Math.sin(a) * half);
    ctx.stroke();
  }
  ctx.restore();
}

/** 캔버스 한 프레임 렌더 */
export function renderK0Frame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  geo: K0Geometry,
  pose: HeroPose,
): void {
  ctx.clearRect(0, 0, width, height);

  const unit = Math.min(width * 0.49, height * 0.73);
  const cx = width * 0.55;
  const cy = height * 0.585;
  const crownY = -geo.bodyParams.h / 2;
  const bottomY = geo.bodyParams.h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(unit, unit);

  // 1) 바닥 먹 고임(접지 그림자 — 몸 숨쉬기와 반대로 아주 살짝 숨쉼)
  const poolScale = 1 - pose.breath * 0.012 + pose.squish * 0.35;
  ctx.save();
  ctx.scale(poolScale, 1);
  tracePoly(ctx, geo.poolPts);
  ctx.fillStyle = 'rgba(62, 62, 62, 0.135)';
  ctx.fill();
  ctx.save();
  ctx.translate(0, 0.008);
  ctx.scale(0.84, 0.78);
  tracePoly(ctx, geo.poolPts);
  ctx.fillStyle = 'rgba(42, 40, 36, 0.065)';
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // 2) 몸 바닥을 기준점으로 숨쉬기·톡 반응 변형
  const sy = 1 + pose.breath * 0.019 - pose.squish;
  const sx = 1 - pose.breath * 0.008 + pose.squish * 0.75;
  ctx.save();
  ctx.translate(0, bottomY);
  ctx.scale(sx, sy);
  ctx.translate(0, -bottomY);

  // 3) 붓 꼬리(몸 뒤에서 왼쪽 위로 — 감 0, 두 가닥 0)
  drawBrushTail(ctx, pose);

  // 4) 먹 번짐 바깥 테(손그림 수묵 번짐)
  ctx.save();
  ctx.fillStyle = 'rgba(27, 26, 24, 0.2)';
  ctx.scale(1.026, 1.028);
  tracePoly(ctx, geo.bodyPts);
  ctx.fill();
  traceEar(ctx, -1, crownY, pose.earPerk);
  ctx.fill();
  traceEar(ctx, 1, crownY, pose.earPerk);
  ctx.fill();
  ctx.restore();

  // 5) 몸 + 세모 귀 둘(한 덩어리 진한 먹)
  ctx.fillStyle = PALETTE.day.body;
  tracePoly(ctx, geo.bodyPts);
  ctx.fill();
  traceEar(ctx, -1, crownY, pose.earPerk);
  ctx.fill();
  traceEar(ctx, 1, crownY, pose.earPerk);
  ctx.fill();

  // 몸 안 은은한 수묵 농담(평면 검정이 아닌 먹 덩어리 질감)
  const shade = ctx.createRadialGradient(-0.08, -0.1, 0.05, 0, 0.02, 0.56);
  shade.addColorStop(0, 'rgba(66, 62, 56, 0.24)');
  shade.addColorStop(0.58, 'rgba(27, 26, 24, 0)');
  shade.addColorStop(1, 'rgba(12, 11, 10, 0.22)');
  ctx.fillStyle = shade;
  tracePoly(ctx, geo.bodyPts);
  ctx.fill();

  // 6) 세모 귀 안쪽 엷은 분홍 담채(k0-tail — 부드러운 수채 번짐, 주홍 아님)
  for (const side of [-1, 1] as const) {
    ctx.save();
    traceEar(ctx, side, crownY, pose.earPerk, 0.056);
    const earG = ctx.createRadialGradient(
      side * 0.25,
      crownY - 0.045,
      0.01,
      side * 0.25,
      crownY - 0.045,
      0.16,
    );
    earG.addColorStop(0, 'rgba(166, 114, 102, 0.62)');
    earG.addColorStop(0.65, 'rgba(138, 92, 82, 0.42)');
    earG.addColorStop(1, 'rgba(27, 26, 24, 0)');
    ctx.fillStyle = earG;
    ctx.fill();
    ctx.restore();
  }

  // 7) 둥근 흰 점 눈 둘(눈동자·테두리·반달 없음 — core eyeMix로 위에서 아래로 깜박임)
  const mixedEye = eyeMix(geo.eyeOpen, geo.eyeOpen, 0, pose.blink);
  ctx.fillStyle = '#F4EFE4';
  for (const ex of [geo.eyePos.lx, geo.eyePos.rx]) {
    ctx.beginPath();
    for (let i = 0; i < mixedEye.length; i += 2) {
      const px = ex + pose.gazeX + mixedEye[i]! * geo.eyeScale;
      const py = geo.eyePos.y + pose.gazeY + mixedEye[i + 1]! * geo.eyeScale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 8) 반가움 두 획(M1 — 톡 쳤을 때만)
  drawM1Marks(ctx, crownY, pose.markAlpha);

  ctx.restore();
  ctx.restore();
}

export interface MountHandle {
  canvas: HTMLCanvasElement;
  triggerTap: () => void;
  destroy: () => void;
}

/** `[data-mongmangi]` 무대에 k0-tail 캔버스를 얹는다. 캔버스 컨텍스트가 없으면 폴백 그림(face.jpg) 그대로 둔다 */
export function mountHero(stage: HTMLElement): MountHandle | null {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const geo = createK0Geometry();
  const mq = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  let reduced = Boolean(mq?.matches);
  let rafId: number | null = null;
  let animSec = 0;
  let lastFrameMs: number | null = null;
  let tapAtSec = -10;
  let reducedTimer: ReturnType<typeof setTimeout> | null = null;
  let inView = true;
  let gazeX = 0;
  let gazeY = 0;

  canvas.className = 'hero-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);

  const label = stage.getAttribute('data-label') ?? '';
  if (label) {
    stage.setAttribute('role', 'button');
    stage.setAttribute('tabindex', '0');
    stage.setAttribute('aria-label', label);
  }
  stage.setAttribute('data-motion', reduced ? 'reduced' : 'animated');

  let logicalW = 780;
  let logicalH = 520;

  const resize = () => {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 520));
    const h = Math.round((w * 2) / 3);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    logicalW = w;
    logicalH = h;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const isTabHidden = () =>
    document.visibilityState === 'hidden' || Boolean(document.hidden);

  const canAnimate = () => !reduced && inView && !isTabHidden();

  const drawFrame = () => {
    const since = tapAtSec >= 0 ? animSec - tapAtSec : -1;
    const pose = computeHeroPose(animSec, since, reduced, gazeX, gazeY);
    renderK0Frame(ctx, logicalW, logicalH, geo, pose);
  };

  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastFrameMs = null;
  };

  const tick = (nowMs: number) => {
    rafId = null;
    if (!canAnimate()) {
      lastFrameMs = null;
      return;
    }
    if (lastFrameMs !== null) {
      const dtMs = nowMs - lastFrameMs;
      if (dtMs > 0) {
        animSec += Math.min(dtMs, 100) / 1000;
      }
    }
    lastFrameMs = nowMs;
    drawFrame();
    rafId = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (!canAnimate() || rafId !== null) return;
    rafId = requestAnimationFrame(tick);
  };

  const syncLoop = () => {
    if (canAnimate()) startLoop();
    else stopLoop();
  };

  const triggerTap = () => {
    tapAtSec = animSec;
    if (reduced) {
      drawFrame();
      if (reducedTimer !== null) clearTimeout(reducedTimer);
      reducedTimer = setTimeout(() => {
        reducedTimer = null;
        tapAtSec = -10;
        drawFrame();
      }, 600);
    } else {
      syncLoop();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerTap();
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (reduced) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.54;
    const ny = (e.clientY - rect.top) / rect.height - 0.56;
    gazeX = nx * 0.022;
    gazeY = ny * 0.014;
  };

  const onPointerLeave = () => {
    gazeX = 0;
    gazeY = 0;
  };

  const onVisibility = () => {
    syncLoop();
  };

  const onResize = () => {
    resize();
    drawFrame();
  };

  const onMotionChange = (e: MediaQueryListEvent) => {
    reduced = e.matches;
    stage.setAttribute('data-motion', reduced ? 'reduced' : 'animated');
    if (reducedTimer !== null) {
      clearTimeout(reducedTimer);
      reducedTimer = null;
    }
    tapAtSec = -10;
    if (reduced) {
      stopLoop();
      gazeX = 0;
      gazeY = 0;
      drawFrame();
    } else {
      syncLoop();
    }
  };

  const unbindMotion = (() => {
    if (!mq) return () => {};
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onMotionChange);
      return () => mq.removeEventListener?.('change', onMotionChange);
    }
    if (typeof mq.addListener === 'function') {
      mq.addListener(onMotionChange);
      return () => mq.removeListener?.(onMotionChange);
    }
    return () => {};
  })();

  const io =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((entries) => {
          for (const entry of entries) {
            inView = entry.isIntersecting;
          }
          syncLoop();
        })
      : null;

  stage.addEventListener('click', triggerTap);
  stage.addEventListener('keydown', onKeyDown);
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerleave', onPointerLeave);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('resize', onResize);
  io?.observe(stage);

  resize();
  drawFrame();
  stage.setAttribute('data-ready', '1');
  syncLoop();

  return {
    canvas,
    triggerTap,
    destroy: () => {
      stopLoop();
      io?.disconnect();
      if (reducedTimer !== null) clearTimeout(reducedTimer);
      stage.removeEventListener('click', triggerTap);
      stage.removeEventListener('keydown', onKeyDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      unbindMotion();
      canvas.remove();
    },
  };
}

/** 문서의 `[data-mongmangi]` 무대를 찾아 자동으로 붙인다 */
export function bootHero(): void {
  if (typeof document === 'undefined') return;
  const stage = document.querySelector<HTMLElement>('[data-mongmangi]');
  if (stage) mountHero(stage);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootHero, { once: true });
  } else {
    bootHero();
  }
}
