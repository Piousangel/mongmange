// Skia 풀컬러 3D 부클 플러시 PNG 디코더(Mongmangi · DreamCard 공용, BlendColor srcIn 미사용).
import { Skia, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image } from 'react-native';
import { PLUSH_POSE_IDS, getPlushPoseSource, type PlushPoseId } from '../assets/plushRegistry';

const skiaPoseCache: Partial<Record<PlushPoseId, SkImage>> = {};
let skiaLoading: Promise<void> | null = null;
const skiaSubs = new Set<() => void>();

function resolveAssetUri(src: unknown): string | null {
  if (typeof src === 'string') return src;
  if (typeof src === 'object' && src !== null) {
    const obj = src as { uri?: string; default?: string };
    return obj.uri ?? obj.default ?? null;
  }
  if (typeof src === 'number') {
    return Image.resolveAssetSource?.(src)?.uri ?? null;
  }
  return null;
}

async function decodePoseToSkia(poseId: PlushPoseId): Promise<SkImage | null> {
  try {
    if (!Skia?.Data?.fromURI || !Skia?.Image?.MakeImageFromEncoded) return null;
    const uri = resolveAssetUri(getPlushPoseSource(poseId));
    if (!uri) return null;
    const data = await Skia.Data.fromURI(uri);
    return Skia.Image.MakeImageFromEncoded(data) ?? null;
  } catch {
    return null;
  }
}

export function getPlushSkiaPose(poseId: PlushPoseId): SkImage | null {
  return skiaPoseCache[poseId] ?? null;
}

export function setPlushSkiaPoseForTest(poseId: PlushPoseId, img: SkImage | null): void {
  if (img) skiaPoseCache[poseId] = img;
  else delete skiaPoseCache[poseId];
  skiaSubs.forEach((fn) => fn());
}

/** 8포즈 풀컬러 PNG를 Skia SkImage로 지연 디코드(CanvasKit 준비 이후 호출) */
export function loadPlushSkiaPoses(): Promise<void> {
  if (PLUSH_POSE_IDS.every((id) => Boolean(skiaPoseCache[id]))) return Promise.resolve();
  if (!skiaLoading) {
    skiaLoading = (async () => {
      await Promise.all(
        PLUSH_POSE_IDS.map(async (id) => {
          if (skiaPoseCache[id]) return;
          const img = await decodePoseToSkia(id);
          if (img) skiaPoseCache[id] = img;
        }),
      );
      skiaLoading = null;
      skiaSubs.forEach((fn) => fn());
    })();
  }
  return skiaLoading;
}

export function usePlushSkiaPose(poseId: PlushPoseId): SkImage | null {
  const [, setTick] = useState(0);
  useEffect(() => {
    const onChange = () => setTick((n) => n + 1);
    skiaSubs.add(onChange);
    void loadPlushSkiaPoses();
    return () => {
      skiaSubs.delete(onChange);
    };
  }, []);
  return skiaPoseCache[poseId] ?? skiaPoseCache['01-idle-welcome'] ?? null;
}
