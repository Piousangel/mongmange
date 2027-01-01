// Mongmangi v4.1 Stage 1B — Phase B 14-WebP Production Asset Registry (3.00 MB Mobile Pack).
// - Lazy static Metro require() calls keep Node/Vitest imports safe and Metro bundling 100% deterministic.
// - Covers: 3-TOD 9:16 hanok attic maru (1080x1920), 3 carved walnut/crimson wax seals (1024x1024),
//   5 Art-Lock Mungsildan attic portraits (1024x1024), and 3 Bojagi 9:16 travel postcards (1080x1920).
// - Zero references to legacy stage-a assets, zero raw colors/durations (0 MIDS drift).
import { Image, type ImageSourcePropType } from 'react-native';
import type { MungsilVisitorId, OutingDestinationId } from '../../raising';
import { getPhase1SceneSource } from '../../screens/phase1/phase1Assets';
import type { DioramaStageId } from './MotionAssetManifest';

export type PhaseBMaruTodId = 'morning' | 'sunset' | 'night';
export type PhaseBSealCraftSlot = 'mongmangi' | 'tangerine' | 'lantern_moon';
export type PhaseBFriendPortraitId = 'mongmang' | MungsilVisitorId;

export interface R4DioramaPlaneAsset {
  readonly source: ImageSourcePropType;
  readonly depth: number;
}

export interface PhaseBArtPointPx {
  readonly cxPx: number;
  readonly cyPx: number;
}

export const PHASE_B_PORTRAIT_DIMENSIONS = {
  width: 1080,
  height: 1920,
} as const;

export const PHASE_B_SQUARE_DIMENSIONS = {
  width: 1024,
  height: 1024,
} as const;

/**
 * PIL-measured celadon teacup rim steam origins on maru_morning_9x16.webp (1080x1920).
 * Keeps steam wisps strictly over the celadon teacup on the wooden soban (zero empty-floor float).
 */
export const PHASE_B_MARU_TEA_ART_POINTS: readonly PhaseBArtPointPx[] = [
  { cxPx: 942, cyPx: 1188 },
  { cxPx: 960, cyPx: 1170 },
];

/**
 * PIL-measured soban teacup/tangerine cluster center on maru_morning_9x16.webp (1080x1920)
 * for the first-visit 1-gesture warm teacup ring (comfortably inset inside 390x844 viewport).
 */
export const PHASE_B_MARU_TEACUP_RING_POINT: PhaseBArtPointPx = {
  cxPx: 902,
  cyPx: 1258,
};

/** Maps a 1080x1920 Phase B artwork pixel point into cover-scaled viewport coordinates (dp). */
export function mapPhaseBPointToCoverViewport(
  point: PhaseBArtPointPx,
  viewportWidth: number,
  viewportHeight: number,
): { readonly x: number; readonly y: number; readonly scale: number } {
  const safeW = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 390;
  const safeH = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 844;
  const scale = Math.max(
    safeW / PHASE_B_PORTRAIT_DIMENSIONS.width,
    safeH / PHASE_B_PORTRAIT_DIMENSIONS.height,
  );
  const renderedW = PHASE_B_PORTRAIT_DIMENSIONS.width * scale;
  const renderedH = PHASE_B_PORTRAIT_DIMENSIONS.height * scale;
  const offsetX = (safeW - renderedW) / 2;
  const offsetY = (safeH - renderedH) / 2;
  return {
    x: Math.round((offsetX + point.cxPx * scale) * 10) / 10,
    y: Math.round((offsetY + point.cyPx * scale) * 10) / 10,
    scale,
  };
}

/** Lazy static require for 3-TOD Hanok Attic Maru 9:16 WebPs (1080x1920). */
export function getPhaseBMaruSource(tod: PhaseBMaruTodId): ImageSourcePropType {
  switch (tod) {
    case 'morning':
      return require('../../../assets/phase-b/maru_morning_9x16.webp') as ImageSourcePropType;
    case 'sunset':
      return require('../../../assets/phase-b/maru_sunset_9x16.webp') as ImageSourcePropType;
    case 'night':
      return require('../../../assets/phase-b/maru_night_9x16.webp') as ImageSourcePropType;
  }
}

/**
 * Returns native 9:16 Phase B diorama planes for DioramaStageHost:
 * - depth 0 base + depth 0.5 living plane (with +8dp overbleed in DioramaStageHost -> 0px edge gap).
 * - inkstone-ritual returns [] to preserve 1:1 PIL-calibrated 5-stone/inkwell touch geometry.
 */
export function getR4DioramaStageLayers(stageId: DioramaStageId): readonly R4DioramaPlaneAsset[] {
  switch (stageId) {
    case 'maru-day':
    case 'maru-rain':
    case 'bojagi-outing': {
      const src = getPhaseBMaruSource('morning');
      return [
        { source: src, depth: 0 },
        { source: src, depth: 0.5 },
      ];
    }
    case 'maru-sunset': {
      const src = getPhaseBMaruSource('sunset');
      return [
        { source: src, depth: 0 },
        { source: src, depth: 0.5 },
      ];
    }
    case 'maru-night': {
      const src = getPhaseBMaruSource('night');
      return [
        { source: src, depth: 0 },
        { source: src, depth: 0.5 },
      ];
    }
    case 'inkstone-ritual':
      return [];
  }
}

/** Lazy static require for Phase B 3 Carved Walnut & Crimson Wax Seal real art (1024x1024). */
export function resolvePhaseBSealCraftSource(slot: PhaseBSealCraftSlot): ImageSourcePropType {
  switch (slot) {
    case 'mongmangi':
      return require('../../../assets/phase-b/seal_walnut_wax_set/seal_01_mongmangi_walnut_wax.webp') as ImageSourcePropType;
    case 'tangerine':
      return require('../../../assets/phase-b/seal_walnut_wax_set/seal_02_tangerine_crimson_wax.webp') as ImageSourcePropType;
    case 'lantern_moon':
      return require('../../../assets/phase-b/seal_walnut_wax_set/seal_03_lantern_moon_wax.webp') as ImageSourcePropType;
  }
}

/** Lazy static require for Phase B 5 Art-Lock Mungsildan Attic Portraits (1024x1024). */
export function resolvePhaseBFriendPortraitSource(
  friendId: PhaseBFriendPortraitId,
): ImageSourcePropType {
  switch (friendId) {
    case 'mongmang':
      return require('../../../assets/phase-b/friends/01_kongsut_mongmangi.webp') as ImageSourcePropType;
    case 'poksom':
      return require('../../../assets/phase-b/friends/02_poksom.webp') as ImageSourcePropType;
    case 'jolgu':
      return require('../../../assets/phase-b/friends/03_jolgu.webp') as ImageSourcePropType;
    case 'ppogwin':
      return require('../../../assets/phase-b/friends/04_ppogwin.webp') as ImageSourcePropType;
    case 'dotolryeong':
      return require('../../../assets/phase-b/friends/05_dotolryeong.webp') as ImageSourcePropType;
  }
}

/** Lazy static require for Phase B 3 Bojagi Travel 9:16 Stop-Motion Postcards (1080x1920). */
export function resolvePhaseBPostcardSource(
  destinationId: OutingDestinationId,
): ImageSourcePropType {
  switch (destinationId) {
    case 'gyeongju':
      return require('../../../assets/phase-b/postcards/postcard_gyeongju_9x16.webp') as ImageSourcePropType;
    case 'andong':
      return require('../../../assets/phase-b/postcards/postcard_andong_9x16.webp') as ImageSourcePropType;
    case 'jeju':
      return require('../../../assets/phase-b/postcards/postcard_jeju_9x16.webp') as ImageSourcePropType;
  }
}

/** Preserved frieze accessor for backward compatibility. */
export function resolvePhaseBFriendFriezeSource(): ImageSourcePropType {
  return getPhase1SceneSource('mungsil_frieze');
}

let prefetchedPhaseBOnce = false;

/** Non-blocking local prefetch so all 14 Phase B WebP plates decode instantaneously on first view. */
export function prefetchR4DioramaAssets(): void {
  if (prefetchedPhaseBOnce) return;
  prefetchedPhaseBOnce = true;
  try {
    if (typeof Image?.resolveAssetSource !== 'function' || typeof Image?.prefetch !== 'function') {
      return;
    }
    const sources: ImageSourcePropType[] = [
      getPhaseBMaruSource('morning'),
      getPhaseBMaruSource('sunset'),
      getPhaseBMaruSource('night'),
      resolvePhaseBSealCraftSource('mongmangi'),
      resolvePhaseBSealCraftSource('tangerine'),
      resolvePhaseBSealCraftSource('lantern_moon'),
      resolvePhaseBFriendPortraitSource('mongmang'),
      resolvePhaseBFriendPortraitSource('poksom'),
      resolvePhaseBFriendPortraitSource('jolgu'),
      resolvePhaseBFriendPortraitSource('ppogwin'),
      resolvePhaseBFriendPortraitSource('dotolryeong'),
      resolvePhaseBPostcardSource('gyeongju'),
      resolvePhaseBPostcardSource('andong'),
      resolvePhaseBPostcardSource('jeju'),
    ];
    for (const src of sources) {
      const resolved = Image.resolveAssetSource(src);
      if (resolved?.uri) {
        void Promise.resolve(Image.prefetch(resolved.uri)).catch(() => undefined);
      }
    }
  } catch {
    // Non-fatal in headless / Node test environments
  }
}
