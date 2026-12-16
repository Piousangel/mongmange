// V43 이레 그림(roadmap V43, d-decision Q1 #4): 그 주 일곱 사물을 한 땅 위 한 장면에 그린다. 자리·크기는 core `v3.ireSketchLayout`이 정하고
// 여기는 **그리기만** 한다 — 기존 먹·종이 토큰(PALETTE.day)과 기존 사물 래스터(48종, dreamCard/objectRasters)만 쓴다.
// - 서툰 붓 사물 원화(V41)는 아직 없다: 기존 먹 래스터를 어긋난 겹 셋으로 그려 대신한다(paint.BRUSH_PASSES) — **아트 몫**(원화가 오면 래스터 소스만 바꾼다).
// - 주홍은 해 한 점(+ 감·연·편지의 기존 주홍 자리)뿐. 애도 빛은 번짐 한 점(불꽃·심지 형상 0).
// - 몽망이는 그리지 않는다(사양에 없음). 붓 지나감 연출(V51)은 이 컴포넌트 밖이다.
import { PALETTE, type v3 } from '@mong/core';
import { BlendColor, Canvas, Circle, Fill, Group, Image as SkImageNode, Path, RadialGradient, Skia, vec, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { loadObjectRaster, objectRaster, type ObjectRaster } from '../dreamCard/objectRasters';
import { BRUSH_PASSES, groundWashBottom, itemRect } from './paint';

/** 애도 빛: 땅에 고인 햇살(compose2 시안 rgba(236,170,90)). 앱 색 토큰에 아직 없다 — 아트 몫으로 보고 */
const GRIEF_LIGHT = '#ECAA5A';
const RED_ALPHA = 0.5;
const SUN_ALPHA = 0.85;

/** 그릴 사물 래스터를 불러온다(그림에 쓰이는 id만). 들어오면 다시 그린다 */
export function useIreRasters(ids: readonly string[]): (id: string) => ObjectRaster | null {
  const key = ids.join('|');
  const [, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    for (const id of ids) void loadObjectRaster(id).then(() => alive && setTick((n) => n + 1));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ids 내용(key)이 같으면 다시 불러오지 않는다
  }, [key]);
  return objectRaster;
}

const f = (n: number) => n.toFixed(2);
const svgLine = (points: readonly [number, number][], W: number) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x * W)} ${f(y * W)}`).join(' ');
const pathOf = (svg: string) => Skia.Path.MakeFromSVGString(svg) ?? Skia.Path.Make();

function tinted(img: SkImage, rect: { x: number; y: number; width: number; height: number }, color: string) {
  return (
    <Group layer>
      <SkImageNode image={img} rect={rect} fit="fill">
        <BlendColor color={color} mode="srcIn" />
      </SkImageNode>
    </Group>
  );
}

/** 그리기만(래스터는 밖에서 준다 — 시험·오프스크린이 그대로 넣는다) */
export function IreSketchArt({ sketch, width: W, rasterOf }: { sketch: v3.IreSketch; width: number; rasterOf: (id: string) => ObjectRaster | null }) {
  const ink = PALETTE.day.body;
  const line = useMemo(() => pathOf(svgLine(sketch.ground.points, W)), [sketch, W]);
  const wash = useMemo(() => {
    const pts = sketch.ground.points;
    const first = pts[0]!;
    const last = pts[pts.length - 1]!;
    const bottomOf = (y: number) => groundWashBottom(y, 1.16) * W;
    return pathOf(`${svgLine(pts, W)} L${f(last[0] * W)} ${f(bottomOf(last[1]))} L${f(first[0] * W)} ${f(bottomOf(first[1]))} Z`);
  }, [sketch, W]);
  const { sun, grief } = sketch;
  return (
    <Group>
      <Fill color={PALETTE.day.bg} />
      <Path path={wash} color={PALETTE.day.wash} opacity={0.16} />
      {BRUSH_PASSES.map((b, i) => (
        <Path key={i} path={line} style="stroke" strokeWidth={W * 0.009 * (i === 2 ? 1 : 0.55)} strokeCap="round" strokeJoin="round" color={ink} opacity={b.alpha * 0.85} transform={[{ translateX: b.dx * W }, { translateY: b.dy * W }]} />
      ))}
      <Circle cx={sun.x * W} cy={sun.y * W} r={sun.r * W * 0.92} color={PALETTE.day.accent} opacity={SUN_ALPHA} />
      <Circle cx={sun.x * W} cy={sun.y * W} r={sun.r * W} style="stroke" strokeWidth={W * 0.008} color={PALETTE.day.accent} />
      {grief && (
        <Circle cx={grief.x * W} cy={grief.y * W} r={grief.r * W}>
          <RadialGradient c={vec(grief.x * W, grief.y * W)} r={grief.r * W} colors={[`${GRIEF_LIGHT}99`, `${GRIEF_LIGHT}00`]} />
        </Circle>
      )}
      {sketch.items.map((it) => {
        const r = rasterOf(it.id);
        if (!r) return null; // 불러오기 전·실패하면 그 사물만 비운다(그림은 깨지지 않는다)
        const rect = itemRect(it, r.ink.width() / r.ink.height(), W);
        const pivot = { x: rect.x + rect.width / 2, y: it.base !== null ? rect.y + rect.height : rect.y + rect.height / 2 };
        return (
          <Group key={`${it.slot}-${it.id}`} origin={vec(pivot.x, pivot.y)} transform={[{ rotate: it.rot }]}>
            {r.red && (
              <Group opacity={RED_ALPHA}>{tinted(r.red, rect, PALETTE.day.accent)}</Group>
            )}
            {BRUSH_PASSES.map((b, i) => (
              <Group key={i} opacity={b.alpha * 0.92} transform={[{ translateX: b.dx * W }, { translateY: b.dy * W }]}>
                {tinted(r.ink, rect, ink)}
              </Group>
            ))}
          </Group>
        );
      })}
    </Group>
  );
}

/** 이레 그림 한 장: 폭 width, 높이 width × 1.25. 사물 래스터는 이 장면에 쓰이는 것만 불러온다 */
export function IreSketch({ sketch, width, a11yLabel }: { sketch: v3.IreSketch; width: number; /** 읽어 줄 설명(문구는 부르는 쪽 i18n) */ a11yLabel?: string }) {
  const rasterOf = useIreRasters(sketch.items.map((i) => i.id));
  return (
    <View style={{ width, height: width * sketch.height }} accessible={a11yLabel !== undefined} accessibilityRole="image" accessibilityLabel={a11yLabel} testID="ire-sketch">
      <Canvas style={{ width, height: width * sketch.height }}>
        <IreSketchArt sketch={sketch} width={width} rasterOf={rasterOf} />
      </Canvas>
    </View>
  );
}
