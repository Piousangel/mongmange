// Mongmangi v4.1 Stage 1A — Real R4 Wool-Felt 3D Diorama Mobile Asset Registry & Phase B Single-Manifest Swap.
// - Lazy require() inside functions keeps Node/Vitest imports safe without binary asset bundler failures.
// - 100% offline bundled WebP (1280x720, crisp wool-felt texture + clean feathered RGBA depth plates).
// - Zero references to legacy stage-a assets, zero raw colors/durations (0 MIDS drift).
import { Image, type ImageSourcePropType } from 'react-native';
import type { OutingDestinationId } from '../../raising';
import { getOutingPostcardImage, getPhase1SceneSource } from '../../screens/phase1/phase1Assets';
import type { DioramaStageId } from './MotionAssetManifest';

export type R4DioramaAssetId =
  | 'hanok_attic_hero'
  | 'macro_mongmangi'
  | 'macro_tangerine_seal'
  | 'attic_bg'
  | 'mongmangi_mg'
  | 'soban_fg';

export type R4MacroArtId = 'hanok_attic_hero' | 'macro_mongmangi' | 'macro_tangerine_seal';

export interface R4DioramaPlaneAsset {
  readonly source: ImageSourcePropType;
  readonly depth: number;
}

export const R4_DIORAMA_DIMENSIONS = {
  width: 1280,
  height: 720,
} as const;

/** Lazy require for mobile-optimized R4 real 3D wool-felt diorama WebP assets. */
export function getR4DioramaAssetSource(id: R4DioramaAssetId): ImageSourcePropType {
  switch (id) {
    case 'hanok_attic_hero':
      return require('../../../assets/diorama-r4/r4-hanok-attic-hero.webp') as ImageSourcePropType;
    case 'macro_mongmangi':
      return require('../../../assets/diorama-r4/r4-macro-mongmangi.webp') as ImageSourcePropType;
    case 'macro_tangerine_seal':
      return require('../../../assets/diorama-r4/r4-macro-tangerine-seal.webp') as ImageSourcePropType;
    case 'attic_bg':
      return require('../../../assets/diorama-r4/r4-attic-bg.webp') as ImageSourcePropType;
    case 'mongmangi_mg':
      return require('../../../assets/diorama-r4/r4-mongmangi-mg.webp') as ImageSourcePropType;
    case 'soban_fg':
      return require('../../../assets/diorama-r4/r4-soban-fg.webp') as ImageSourcePropType;
  }
}

/**
 * Returns real 3D wool-felt depth planes for DioramaStageHost.
 * - maru-day / maru-rain / maru-night: 3 registered layers (BG attic -> MG wool Mongmangi -> FG wooden soban)
 * - bojagi-outing: macro wool-felt Mongmangi on linen cushion with snowy hanok window
 * - inkstone-ritual: uses pixel-calibrated 5-stone inkwell plate via staticSource (returns empty array)
 */
export function getR4DioramaStageLayers(
  stageId: DioramaStageId,
): readonly R4DioramaPlaneAsset[] {
  switch (stageId) {
    case 'maru-day':
    case 'maru-rain':
    case 'maru-night':
      return [
        { source: getR4DioramaAssetSource('attic_bg'), depth: 0 },
        { source: getR4DioramaAssetSource('mongmangi_mg'), depth: 0.5 },
        { source: getR4DioramaAssetSource('soban_fg'), depth: 1 },
      ];
    case 'bojagi-outing':
      return [{ source: getR4DioramaAssetSource('macro_mongmangi'), depth: 0.45 }];
    case 'inkstone-ritual':
      return [];
  }
}

/** Real R4 macro craft plates for Seosil / InkSealAlbumSheet / Refreshment / Friends. */
export function getR4MacroArtSource(id: R4MacroArtId): ImageSourcePropType {
  return getR4DioramaAssetSource(id);
}

/**
 * Single-manifest Bojagi 9:16 postcard resolver ready for Phase B full-pack 1-file drop-in swap.
 */
export function resolvePhaseBPostcardSource(
  destinationId: OutingDestinationId,
): ImageSourcePropType {
  return getOutingPostcardImage(destinationId);
}

/**
 * Single-manifest 5-friend frieze / portrait resolver ready for Phase B 5-friend portrait drop-in swap.
 */
export function resolvePhaseBFriendFriezeSource(): ImageSourcePropType {
  return getPhase1SceneSource('mungsil_frieze');
}

let prefetchedR4Once = false;

/** Non-blocking local prefetch so real R4 wool-felt depth planes & macro plates decode instantaneously. */
export function prefetchR4DioramaAssets(): void {
  if (prefetchedR4Once) return;
  prefetchedR4Once = true;
  try {
    if (typeof Image?.resolveAssetSource !== 'function' || typeof Image?.prefetch !== 'function') {
      return;
    }
    const sources: ImageSourcePropType[] = [
      getR4DioramaAssetSource('attic_bg'),
      getR4DioramaAssetSource('mongmangi_mg'),
      getR4DioramaAssetSource('soban_fg'),
      getR4DioramaAssetSource('macro_mongmangi'),
      getR4DioramaAssetSource('macro_tangerine_seal'),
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
