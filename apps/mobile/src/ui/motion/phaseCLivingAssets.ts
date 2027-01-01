// Mongmangi v4.2 — Phase C-1/C-2 28-Slot Living Asset Registry & M-E13 Bounded LRU Cache.
// - Wave C-1 (7 slots): weather maru (rain/snow), sleeping night, empty outing attic, 3 care poses.
// - Wave C-2 (21 slots): Poksom/Jolgu seated visits, Stage 2/3 attic growth, 5 new postcards, 12 mini 3D seals.
// - Unmounted slots always fall back to Phase B 3D wool-felt WebP assets (zero flat CSS boxes, zero legacy 2D art).
// - Zero raw colors/durations (MIDS compliant), zero Hangul literals (i18n-static compliant).
import type { ImageSourcePropType } from 'react-native';
import type { InkSealId } from '../../raising/inkSeals';
import {
  getPhaseBMaruSource,
  resolvePhaseBPostcardSource,
  resolvePhaseBSealCraftSource,
  type R4DioramaPlaneAsset,
} from './dioramaR4Assets';
import {
  MOUNTED_PHASE_C_SLOT_IDS,
  getMountedPhaseCSource,
} from './phaseCMountedSources.generated';

export const PHASE_C_WAVE1_SLOTS = [
  'maru_rain_9x16',
  'maru_snow_9x16',
  'maru_night_sleeping_9x16',
  'maru_empty_outing_9x16',
  'maru_pose_happy_tea_9x16',
  'maru_pose_pet_bliss_9x16',
  'maru_pose_brush_fluffy_9x16',
] as const;

export const PHASE_C_WAVE2_SLOTS = [
  'maru_visit_poksom_9x16',
  'maru_visit_jolgu_9x16',
  'maru_stage2_tea_shelf_9x16',
  'maru_stage3_cozy_attic_9x16',
  'postcard_jeonju_9x16',
  'postcard_gangneung_9x16',
  'postcard_damyang_9x16',
  'postcard_tongyeong_9x16',
  'postcard_seorak_9x16',
  'seal_mini_01',
  'seal_mini_02',
  'seal_mini_03',
  'seal_mini_04',
  'seal_mini_05',
  'seal_mini_06',
  'seal_mini_07',
  'seal_mini_08',
  'seal_mini_09',
  'seal_mini_10',
  'seal_mini_11',
  'seal_mini_12',
] as const;

export const PHASE_C_LIVING_SLOTS = [
  ...PHASE_C_WAVE1_SLOTS,
  ...PHASE_C_WAVE2_SLOTS,
] as const;

export type PhaseCWave1SlotId = (typeof PHASE_C_WAVE1_SLOTS)[number];
export type PhaseCWave2SlotId = (typeof PHASE_C_WAVE2_SLOTS)[number];
export type PhaseCLivingSlotId = (typeof PHASE_C_LIVING_SLOTS)[number];

export type PhaseCSealMiniSlotId =
  | 'seal_mini_01'
  | 'seal_mini_02'
  | 'seal_mini_03'
  | 'seal_mini_04'
  | 'seal_mini_05'
  | 'seal_mini_06'
  | 'seal_mini_07'
  | 'seal_mini_08'
  | 'seal_mini_09'
  | 'seal_mini_10'
  | 'seal_mini_11'
  | 'seal_mini_12';

export interface PhaseCLivingAssetSpec {
  readonly slotId: PhaseCLivingSlotId;
  readonly wave: 'C-1' | 'C-2';
  readonly fileName: string;
  readonly aspect: '9:16' | '1:1';
  readonly fallbackTier: 'phase-b-3d-webp';
  readonly mounted: boolean;
}

export interface ResolvedPhaseCLivingAsset {
  readonly slotId: PhaseCLivingSlotId;
  readonly wave: 'C-1' | 'C-2';
  readonly mounted: boolean;
  readonly fallbackTier: 'phase-b-3d-webp';
  readonly source: ImageSourcePropType;
}

const WAVE1_SET = new Set<string>(PHASE_C_WAVE1_SLOTS);
const MOUNTED_SET = new Set<string>(MOUNTED_PHASE_C_SLOT_IDS);

function buildSpec(slotId: PhaseCLivingSlotId): PhaseCLivingAssetSpec {
  const wave = WAVE1_SET.has(slotId) ? 'C-1' : 'C-2';
  const aspect = slotId.startsWith('seal_mini_') ? '1:1' : '9:16';
  return {
    slotId,
    wave,
    fileName: `${slotId}.webp`,
    aspect,
    fallbackTier: 'phase-b-3d-webp',
    mounted: MOUNTED_SET.has(slotId),
  };
}

export const phaseCLivingAssets: Readonly<Record<PhaseCLivingSlotId, PhaseCLivingAssetSpec>> =
  Object.fromEntries(PHASE_C_LIVING_SLOTS.map((slotId) => [slotId, buildSpec(slotId)])) as Readonly<
    Record<PhaseCLivingSlotId, PhaseCLivingAssetSpec>
  >;

const SEAL_ID_TO_MINI_SLOT: Readonly<Record<InkSealId, PhaseCSealMiniSlotId>> = {
  seal_season_first_breeze: 'seal_mini_01',
  seal_season_rain_eaves: 'seal_mini_02',
  seal_season_three_skies: 'seal_mini_03',
  seal_tea_first_cup: 'seal_mini_04',
  seal_tea_mungsil_circle: 'seal_mini_05',
  seal_tea_warm_hearth: 'seal_mini_06',
  seal_outing_gyeongju: 'seal_mini_07',
  seal_outing_andong: 'seal_mini_08',
  seal_outing_jeju: 'seal_mini_09',
  seal_night_first_ink: 'seal_mini_10',
  seal_night_quiet_slumber: 'seal_mini_11',
  seal_return_unhurried: 'seal_mini_12',
};

const SEAL_GLYPH_TO_MINI_SLOT: Readonly<Record<string, PhaseCSealMiniSlotId>> = {
  '\u521D\u98A8': 'seal_mini_01',
  '\u7C37\u96E8': 'seal_mini_02',
  '\u4E09\u7A7A': 'seal_mini_03',
  '\u521D\u8336': 'seal_mini_04',
  '\u4E94\u53CB': 'seal_mini_05',
  '\u6EAB\u7210': 'seal_mini_06',
  '\u6176\u5DDE': 'seal_mini_07',
  '\u5B89\u6771': 'seal_mini_08',
  '\u6FDF\u5DDE': 'seal_mini_09',
  '\u521D\u58A8': 'seal_mini_10',
  '\u6708\u4F11': 'seal_mini_11',
  '\u518D\u6703': 'seal_mini_12',
};

export function getPhaseCSealMiniSlotForSealId(sealId: InkSealId): PhaseCSealMiniSlotId {
  return SEAL_ID_TO_MINI_SLOT[sealId] ?? 'seal_mini_01';
}

export function getPhaseCSealMiniSlotForGlyph(glyph: string): PhaseCSealMiniSlotId {
  return SEAL_GLYPH_TO_MINI_SLOT[glyph] ?? 'seal_mini_01';
}

/** Lossless Phase B 3D WebP fallback per Phase C slot (zero flat CSS, zero legacy 2D art). */
function resolvePhaseBFallbackForSlot(slotId: PhaseCLivingSlotId): ImageSourcePropType {
  switch (slotId) {
    case 'maru_night_sleeping_9x16':
      return getPhaseBMaruSource('night');
    case 'maru_rain_9x16':
    case 'maru_snow_9x16':
    case 'maru_empty_outing_9x16':
    case 'maru_pose_happy_tea_9x16':
    case 'maru_pose_pet_bliss_9x16':
    case 'maru_pose_brush_fluffy_9x16':
    case 'maru_visit_poksom_9x16':
    case 'maru_visit_jolgu_9x16':
      return getPhaseBMaruSource('morning');
    case 'maru_stage2_tea_shelf_9x16':
    case 'maru_stage3_cozy_attic_9x16':
      return getPhaseBMaruSource('sunset');
    case 'postcard_jeonju_9x16':
    case 'postcard_damyang_9x16':
      return resolvePhaseBPostcardSource('andong');
    case 'postcard_gangneung_9x16':
    case 'postcard_tongyeong_9x16':
      return resolvePhaseBPostcardSource('jeju');
    case 'postcard_seorak_9x16':
      return resolvePhaseBPostcardSource('gyeongju');
    case 'seal_mini_01':
    case 'seal_mini_02':
    case 'seal_mini_03':
    case 'seal_mini_04':
      return resolvePhaseBSealCraftSource('mongmangi');
    case 'seal_mini_05':
    case 'seal_mini_06':
    case 'seal_mini_07':
    case 'seal_mini_08':
      return resolvePhaseBSealCraftSource('tangerine');
    case 'seal_mini_09':
    case 'seal_mini_10':
    case 'seal_mini_11':
    case 'seal_mini_12':
      return resolvePhaseBSealCraftSource('lantern_moon');
  }
}

export function resolvePhaseCLivingAsset(slotId: PhaseCLivingSlotId): ResolvedPhaseCLivingAsset {
  const spec = phaseCLivingAssets[slotId];
  let mountedSource: ImageSourcePropType | undefined;
  if (spec.mounted) {
    try {
      mountedSource = getMountedPhaseCSource(slotId);
    } catch {
      mountedSource = undefined;
    }
  }
  return {
    slotId,
    wave: spec.wave,
    mounted: spec.mounted && mountedSource !== undefined,
    fallbackTier: 'phase-b-3d-webp',
    source: mountedSource ?? resolvePhaseBFallbackForSlot(slotId),
  };
}

export function getPhaseCLivingDioramaLayers(
  slotId: PhaseCLivingSlotId,
): readonly R4DioramaPlaneAsset[] {
  const { source } = resolvePhaseCLivingAsset(slotId);
  return [
    { source, depth: 0 },
    { source, depth: 0.5 },
  ];
}

export function resolvePhaseCSealMiniSourceBySealId(sealId: InkSealId): ImageSourcePropType {
  return sharedPhaseCAssetCache.get(getPhaseCSealMiniSlotForSealId(sealId)).source;
}

export function resolvePhaseCSealMiniSourceByGlyph(glyph: string): ImageSourcePropType {
  return sharedPhaseCAssetCache.get(getPhaseCSealMiniSlotForGlyph(glyph)).source;
}

export type V42PostcardDestinationKey =
  | 'gyeongju'
  | 'andong'
  | 'jeju'
  | 'jeonju'
  | 'gangneung'
  | 'damyang'
  | 'tongyeong'
  | 'seorak';

export function resolveV42PostcardSource(destId: V42PostcardDestinationKey): ImageSourcePropType {
  switch (destId) {
    case 'gyeongju':
    case 'andong':
    case 'jeju':
      return resolvePhaseBPostcardSource(destId);
    case 'jeonju':
      return sharedPhaseCAssetCache.get('postcard_jeonju_9x16').source;
    case 'gangneung':
      return sharedPhaseCAssetCache.get('postcard_gangneung_9x16').source;
    case 'damyang':
      return sharedPhaseCAssetCache.get('postcard_damyang_9x16').source;
    case 'tongyeong':
      return sharedPhaseCAssetCache.get('postcard_tongyeong_9x16').source;
    case 'seorak':
      return sharedPhaseCAssetCache.get('postcard_seorak_9x16').source;
  }
}

export interface PhaseCAssetCache {
  readonly maxEntries: number;
  get: (slotId: PhaseCLivingSlotId) => ResolvedPhaseCLivingAsset;
  has: (slotId: PhaseCLivingSlotId) => boolean;
  size: () => number;
  retainOnly: (activeSlots: readonly PhaseCLivingSlotId[]) => void;
  clear: () => void;
}

/**
 * M-E13: Screen-scoped bounded LRU cache for Phase C high-res WebP assets.
 * Prevents decode memory spikes / OOM on mid- and entry-tier Android devices during rapid weather/pose transitions.
 */
export function createPhaseCAssetCache(maxEntries = 10): PhaseCAssetCache {
  const safeMax = Number.isFinite(maxEntries) && maxEntries >= 1 ? Math.floor(maxEntries) : 10;
  const lru = new Map<PhaseCLivingSlotId, ResolvedPhaseCLivingAsset>();

  const get = (slotId: PhaseCLivingSlotId): ResolvedPhaseCLivingAsset => {
    const hit = lru.get(slotId);
    if (hit) {
      lru.delete(slotId);
      lru.set(slotId, hit);
      return hit;
    }
    const resolved = resolvePhaseCLivingAsset(slotId);
    lru.set(slotId, resolved);
    while (lru.size > safeMax) {
      const oldestKey = lru.keys().next().value;
      if (oldestKey === undefined) break;
      lru.delete(oldestKey);
    }
    return resolved;
  };

  return {
    maxEntries: safeMax,
    get,
    has: (slotId) => lru.has(slotId),
    size: () => lru.size,
    retainOnly: (activeSlots) => {
      const keep = new Set<PhaseCLivingSlotId>(activeSlots);
      for (const key of Array.from(lru.keys())) {
        if (!keep.has(key)) lru.delete(key);
      }
    },
    clear: () => lru.clear(),
  };
}

export const sharedPhaseCAssetCache = createPhaseCAssetCache(10);
