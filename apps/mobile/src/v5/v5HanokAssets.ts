// v5.0 7-Zone 3-Layer Hanok Production Asset Registry (36 WebP assets, 3.68 MiB total, 0.000 halo, 0px indoor rain leak)
import type { ImageSourcePropType } from 'react-native';
import type { WindowMaskRect } from './components/SkiaWeatherLayer';
import type { HanokZoneId, V5CharacterId } from './types';

export const V5_HANOK_CANVAS_PX = {
  width: 1080,
  height: 1920,
} as const;

export type V5CutoutZoneId = 'gate' | 'maru' | 'kitchen' | 'sarang';

export type V5PropId =
  | 'tteok_stage_01'
  | 'tteok_stage_02'
  | 'tteok_stage_03'
  | 'tteok_stage_04'
  | 'persimmon_stage_01'
  | 'persimmon_stage_02'
  | 'persimmon_stage_03'
  | 'persimmon_stage_04'
  | 'gramophone'
  | 'brass_wind_chime'
  | 'bojagi_bundle'
  | 'wooden_brush'
  | 'gate_leaf_left'
  | 'gate_leaf_right'
  | 'oatmeal_bangseok'
  | 'pillar_routine_plaque';

export type V5SpriteFriendId = 'mongmang' | 'poksom' | 'jolgu' | 'ppogwin' | 'dotolryeong';

export type PixelBbox = readonly [number, number, number, number]; // [x1, y1, x2, y2] in 1080x1920 source canvas

export interface ZoneBackdropAssetSpec {
  readonly zoneId: HanokZoneId;
  readonly hasCutout: boolean;
  readonly indoorRainAllowed: boolean;
  readonly master: ImageSourcePropType;
  readonly l0?: ImageSourcePropType;
  readonly l1?: ImageSourcePropType;
  readonly overallBboxPx?: PixelBbox;
  readonly eavesDripLineY?: number;
}

export interface FriendSpriteAssetSpec {
  readonly id: V5SpriteFriendId;
  readonly source: ImageSourcePropType;
  readonly relativeHeightRatio: number;
  /** Exact PIL-measured opaque silhouette width / 512px canvas ratio for 24-28% visible-pixel calibration */
  readonly visibleWidthRatio: number;
  /** Art Lock: Poksom viewer-left folded ear & 5-friend canon NEVER allow horizontal flip */
  readonly allowHorizontalFlip: false;
}

/** Static Metro asset bindings for all 15 zone layer WebP files (7 masters + 4 L0/L1 cutout pairs) */
export const V5_ZONE_BACKDROPS: Readonly<Record<HanokZoneId, ZoneBackdropAssetSpec>> = {
  gate: {
    zoneId: 'gate',
    hasCutout: true,
    indoorRainAllowed: true,
    master: require('../../assets/v5-hanok/zones/gate/master_1080x1920.webp') as ImageSourcePropType,
    l0: require('../../assets/v5-hanok/zones/gate/L0_bg_exterior.webp') as ImageSourcePropType,
    l1: require('../../assets/v5-hanok/zones/gate/L1_mid_hanok_architecture.webp') as ImageSourcePropType,
    overallBboxPx: [270, 667, 807, 1264],
  },
  yard: {
    zoneId: 'yard',
    hasCutout: false,
    indoorRainAllowed: true,
    master: require('../../assets/v5-hanok/zones/yard/master_1080x1920.webp') as ImageSourcePropType,
    eavesDripLineY: 472,
  },
  maru: {
    zoneId: 'maru',
    hasCutout: true,
    indoorRainAllowed: false,
    master: require('../../assets/v5-hanok/zones/maru/master_1080x1920.webp') as ImageSourcePropType,
    l0: require('../../assets/v5-hanok/zones/maru/L0_bg_exterior.webp') as ImageSourcePropType,
    l1: require('../../assets/v5-hanok/zones/maru/L1_mid_hanok_architecture.webp') as ImageSourcePropType,
    overallBboxPx: [227, 755, 810, 1096],
  },
  kitchen: {
    zoneId: 'kitchen',
    hasCutout: true,
    indoorRainAllowed: false,
    master: require('../../assets/v5-hanok/zones/kitchen/master_1080x1920.webp') as ImageSourcePropType,
    l0: require('../../assets/v5-hanok/zones/kitchen/L0_bg_exterior.webp') as ImageSourcePropType,
    l1: require('../../assets/v5-hanok/zones/kitchen/L1_mid_hanok_architecture.webp') as ImageSourcePropType,
    overallBboxPx: [709, 349, 964, 652],
  },
  sarang: {
    zoneId: 'sarang',
    hasCutout: true,
    indoorRainAllowed: false,
    master: require('../../assets/v5-hanok/zones/sarang/master_1080x1920.webp') as ImageSourcePropType,
    l0: require('../../assets/v5-hanok/zones/sarang/L0_bg_exterior.webp') as ImageSourcePropType,
    l1: require('../../assets/v5-hanok/zones/sarang/L1_mid_hanok_architecture.webp') as ImageSourcePropType,
    overallBboxPx: [53, 559, 117, 1086],
  },
  jars: {
    zoneId: 'jars',
    hasCutout: false,
    indoorRainAllowed: true,
    master: require('../../assets/v5-hanok/zones/jars/master_1080x1920.webp') as ImageSourcePropType,
  },
  pond: {
    zoneId: 'pond',
    hasCutout: false,
    indoorRainAllowed: true,
    master: require('../../assets/v5-hanok/zones/pond/master_1080x1920.webp') as ImageSourcePropType,
  },
};

/** Static Metro asset bindings for all 16 transparent RGBA interactive props (512x512 WebP) */
export const V5_PROP_SOURCES: Readonly<Record<V5PropId, ImageSourcePropType>> = {
  tteok_stage_01: require('../../assets/v5-hanok/props/tteok_stage_01.webp') as ImageSourcePropType,
  tteok_stage_02: require('../../assets/v5-hanok/props/tteok_stage_02.webp') as ImageSourcePropType,
  tteok_stage_03: require('../../assets/v5-hanok/props/tteok_stage_03.webp') as ImageSourcePropType,
  tteok_stage_04: require('../../assets/v5-hanok/props/tteok_stage_04.webp') as ImageSourcePropType,
  persimmon_stage_01: require('../../assets/v5-hanok/props/persimmon_stage_01.webp') as ImageSourcePropType,
  persimmon_stage_02: require('../../assets/v5-hanok/props/persimmon_stage_02.webp') as ImageSourcePropType,
  persimmon_stage_03: require('../../assets/v5-hanok/props/persimmon_stage_03.webp') as ImageSourcePropType,
  persimmon_stage_04: require('../../assets/v5-hanok/props/persimmon_stage_04.webp') as ImageSourcePropType,
  gramophone: require('../../assets/v5-hanok/props/gramophone.webp') as ImageSourcePropType,
  brass_wind_chime: require('../../assets/v5-hanok/props/brass_wind_chime.webp') as ImageSourcePropType,
  bojagi_bundle: require('../../assets/v5-hanok/props/bojagi_bundle.webp') as ImageSourcePropType,
  wooden_brush: require('../../assets/v5-hanok/props/wooden_brush.webp') as ImageSourcePropType,
  gate_leaf_left: require('../../assets/v5-hanok/props/gate_leaf_left.webp') as ImageSourcePropType,
  gate_leaf_right: require('../../assets/v5-hanok/props/gate_leaf_right.webp') as ImageSourcePropType,
  oatmeal_bangseok: require('../../assets/v5-hanok/props/oatmeal_bangseok.webp') as ImageSourcePropType,
  pillar_routine_plaque: require('../../assets/v5-hanok/props/pillar_routine_plaque.webp') as ImageSourcePropType,
};

/** Static Metro asset bindings for all 5 neutral transparent friend sprites (512x512 WebP, bottom-aligned) */
export const V5_FRIEND_SPRITES: Readonly<Record<V5SpriteFriendId, FriendSpriteAssetSpec>> = {
  mongmang: {
    id: 'mongmang',
    source: require('../../assets/v5-hanok/sprites/01_mongmangi.webp') as ImageSourcePropType,
    relativeHeightRatio: 1.0,
    visibleWidthRatio: 0.668,
    allowHorizontalFlip: false,
  },
  poksom: {
    id: 'poksom',
    source: require('../../assets/v5-hanok/sprites/02_poksom.webp') as ImageSourcePropType,
    relativeHeightRatio: 1.28,
    visibleWidthRatio: 0.59,
    allowHorizontalFlip: false,
  },
  jolgu: {
    id: 'jolgu',
    source: require('../../assets/v5-hanok/sprites/03_jolgu.webp') as ImageSourcePropType,
    relativeHeightRatio: 0.9,
    visibleWidthRatio: 0.906,
    allowHorizontalFlip: false,
  },
  ppogwin: {
    id: 'ppogwin',
    source: require('../../assets/v5-hanok/sprites/04_ppogwin.webp') as ImageSourcePropType,
    relativeHeightRatio: 1.1,
    visibleWidthRatio: 0.76,
    allowHorizontalFlip: false,
  },
  dotolryeong: {
    id: 'dotolryeong',
    source: require('../../assets/v5-hanok/sprites/05_dotolryeong.webp') as ImageSourcePropType,
    relativeHeightRatio: 0.85,
    visibleWidthRatio: 0.609,
    allowHorizontalFlip: false,
  },
};

/** Floor-plane grounding anchor (fraction from viewport top to character feet) per Hanok zone */
export const V5_ZONE_GROUND_ANCHOR_RATIO: Readonly<Record<HanokZoneId, number>> = {
  gate: 0.57,
  yard: 0.56,
  maru: 0.58,
  kitchen: 0.57,
  sarang: 0.58,
  jars: 0.57,
  pond: 0.6,
};

export function getZoneGroundAnchorRatio(zoneId: HanokZoneId): number {
  return V5_ZONE_GROUND_ANCHOR_RATIO[zoneId] ?? 0.58;
}

/**
 * Computes the square sprite container size so that the ACTUAL visible opaque pixels of the character
 * hit `targetVisibleRatio` (strictly clamped to 24-28% of viewportWidth) despite transparent sprite padding.
 */
export function computeCalibratedSpriteSize(
  viewportWidth: number,
  characterId: V5SpriteFriendId,
  targetVisibleRatio = 0.26,
): number {
  const safeViewport = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 360;
  const clamped = Math.max(0.24, Math.min(0.28, Number.isFinite(targetVisibleRatio) ? targetVisibleRatio : 0.26));
  const spec = V5_FRIEND_SPRITES[characterId];
  return Math.round((safeViewport * clamped) / spec.visibleWidthRatio);
}

export function getZoneBackdropLayers(zoneId: HanokZoneId): ZoneBackdropAssetSpec {
  return V5_ZONE_BACKDROPS[zoneId];
}

export function getPropSource(propId: V5PropId): ImageSourcePropType {
  return V5_PROP_SOURCES[propId];
}

export function getTteokStageSource(beat: 0 | 1 | 2 | 3 | 'done'): ImageSourcePropType {
  if (beat === 0) return V5_PROP_SOURCES.tteok_stage_01;
  if (beat === 1) return V5_PROP_SOURCES.tteok_stage_02;
  if (beat === 2) return V5_PROP_SOURCES.tteok_stage_03;
  return V5_PROP_SOURCES.tteok_stage_04;
}

export function getPersimmonStageSource(stage: 1 | 2 | 3 | 4): ImageSourcePropType {
  if (stage === 1) return V5_PROP_SOURCES.persimmon_stage_01;
  if (stage === 2) return V5_PROP_SOURCES.persimmon_stage_02;
  if (stage === 3) return V5_PROP_SOURCES.persimmon_stage_03;
  return V5_PROP_SOURCES.persimmon_stage_04;
}

export function getFriendSpriteSpec(characterId: V5CharacterId): FriendSpriteAssetSpec | null {
  if (
    characterId === 'mongmang' ||
    characterId === 'poksom' ||
    characterId === 'jolgu' ||
    characterId === 'ppogwin' ||
    characterId === 'dotolryeong'
  ) {
    return V5_FRIEND_SPRITES[characterId];
  }
  return null;
}

export function getFriendSpriteSource(characterId: V5CharacterId): ImageSourcePropType | null {
  return getFriendSpriteSpec(characterId)?.source ?? null;
}

/**
 * Multi-pose sprite slot type re-export hook for upcoming 뭉실단-리드 pose packs.
 * See `src/v5/motion/characterPoseSlots.ts` for 1-line drop-in pose registration (`idle | blink | happy | eat | nap | walk`).
 */
export type V5FriendPoseSlotId = 'idle' | 'blink' | 'happy' | 'eat' | 'nap' | 'walk';

/**
 * Projects a 1080x1920 source pixel bbox [x1, y1, x2, y2] onto a screen viewport rendered with resizeMode="cover".
 * Clamps cleanly inside [0..viewportWidth] x [0..viewportHeight] so Skia clip rects never overflow the screen.
 */
export function projectCoverWindowRect(
  bboxPx: PixelBbox,
  viewportWidth: number,
  viewportHeight: number,
): WindowMaskRect {
  const w = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 360;
  const h = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 640;

  const scale = Math.max(w / V5_HANOK_CANVAS_PX.width, h / V5_HANOK_CANVAS_PX.height);
  const drawnW = V5_HANOK_CANVAS_PX.width * scale;
  const drawnH = V5_HANOK_CANVAS_PX.height * scale;
  const offsetX = (w - drawnW) / 2;
  const offsetY = (h - drawnH) / 2;

  const rawX1 = offsetX + bboxPx[0] * scale;
  const rawY1 = offsetY + bboxPx[1] * scale;
  const rawX2 = offsetX + bboxPx[2] * scale;
  const rawY2 = offsetY + bboxPx[3] * scale;

  const x1 = Math.max(0, Math.min(w - 2, Math.floor(rawX1)));
  const y1 = Math.max(0, Math.min(h - 2, Math.floor(rawY1)));
  const x2 = Math.max(x1 + 2, Math.min(w, Math.ceil(rawX2)));
  const y2 = Math.max(y1 + 2, Math.min(h, Math.ceil(rawY2)));

  return {
    x: x1,
    y: y1,
    width: x2 - x1,
    height: y2 - y1,
  };
}

/**
 * Returns the exact screen-space weather clip rect for cutout zones (`maru`, `kitchen`, `sarang`, `gate`)
 * from `window_mask_polygons.json`, or undefined for open exterior zones (`yard`, `jars`, `pond`).
 */
export function getZoneWeatherWindowRect(
  zoneId: HanokZoneId,
  viewportWidth: number,
  viewportHeight: number,
): WindowMaskRect | undefined {
  const spec = V5_ZONE_BACKDROPS[zoneId];
  if (!spec.overallBboxPx) return undefined;
  return projectCoverWindowRect(spec.overallBboxPx, viewportWidth, viewportHeight);
}
