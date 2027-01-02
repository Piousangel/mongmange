// v5.0 Phase 2 Memory Seals (#13~#18) & Gate Outing Postcards Registry (item:885)
// - 6 red wax memory seals (512x512 RGBA WebP) + 4 gate outing postcards (1080x1920 RGB WebP), total 1,132,468 bytes.
// - Art Lock: allowHorizontalFlip is permanently false across ALL seals and postcards (Poksom left-ear fold preserved).
// - Day 21 & Day 25 deferred postcards resolve to a graceful companion-seal + 3D Hanok backdrop preview (ZERO solid placeholders!).
import type { ImageSourcePropType } from 'react-native';
import {
  V5_DEFERRED_POSTCARDS_COPY_KO,
  V5_PHASE2_POSTCARDS_COPY_KO,
  V5_PHASE2_SEALS_COPY_KO,
} from '../i18n/v5Copy';
import type { HanokZoneId, WeatherKind } from './types';
import { V5_ZONE_BACKDROPS, type V5SpriteFriendId } from './v5HanokAssets';

export type V5Phase2SealId = keyof typeof V5_PHASE2_SEALS_COPY_KO;
export type V5DeliveredPostcardId = keyof typeof V5_PHASE2_POSTCARDS_COPY_KO;
export type V5DeferredPostcardId = keyof typeof V5_DEFERRED_POSTCARDS_COPY_KO;
export type V5OutingPostcardSlotId = V5DeliveredPostcardId | V5DeferredPostcardId;

export interface V5Phase2MemorySealSpec {
  readonly slot: 13 | 14 | 15 | 16 | 17 | 18;
  readonly id: V5Phase2SealId;
  readonly act: 2 | 3 | 4;
  readonly day: 10 | 14 | 18 | 21 | 25 | 30;
  readonly unlockZone: HanokZoneId | 'maru+pond';
  readonly episodeRef: 'EP10' | 'EP11' | 'EP12' | 'EP13' | 'EP14' | 'EP15';
  readonly titleKo: string;
  readonly motifKo: string;
  readonly albumLineKo: string;
  readonly dimensions: readonly [512, 512];
  readonly allowHorizontalFlip: false;
  readonly webpPath: string;
  readonly webpBytes: number;
  readonly webpSha256: string;
  readonly source: ImageSourcePropType;
}

export interface V5DeliveredOutingPostcardSpec {
  readonly status: 'delivered';
  readonly id: V5DeliveredPostcardId;
  readonly day: 10 | 14 | 18 | 30;
  readonly act: 2 | 3 | 4;
  readonly titleKo: string;
  readonly captionKo: string;
  readonly route: 'maru->gate' | 'kitchen->gate' | 'yard->gate' | 'maru+pond';
  readonly weatherTriggers: readonly WeatherKind[];
  readonly characters: readonly V5SpriteFriendId[];
  readonly companionSealId: V5Phase2SealId;
  readonly dimensions: readonly [1080, 1920];
  readonly hudSafeMarginsPx: { readonly top: 160; readonly bottom: 180 };
  readonly allowHorizontalFlip: false;
  readonly webpPath: string;
  readonly webpBytes: number;
  readonly webpSha256: string;
  readonly source: ImageSourcePropType;
}

export interface V5DeferredOutingPostcardSpec {
  readonly status: 'pending_artwork';
  readonly id: V5DeferredPostcardId;
  readonly day: 21 | 25;
  readonly act: 3 | 4;
  readonly titleKo: string;
  readonly fallbackCaptionKo: string;
  readonly companionSealId: V5Phase2SealId;
  readonly fallbackZoneId: HanokZoneId;
  readonly allowHorizontalFlip: false;
  readonly source: null;
}

export type V5OutingPostcardSlot =
  | V5DeliveredOutingPostcardSpec
  | V5DeferredOutingPostcardSpec;

export const V5_PHASE2_MEMORY_SEALS: readonly V5Phase2MemorySealSpec[] = [
  {
    slot: 13,
    id: 'seal_13_hotteok_steam',
    act: 2,
    day: 10,
    unlockZone: 'maru',
    episodeRef: 'EP10',
    titleKo: V5_PHASE2_SEALS_COPY_KO.seal_13_hotteok_steam.titleKo,
    motifKo: V5_PHASE2_SEALS_COPY_KO.seal_13_hotteok_steam.motifKo,
    albumLineKo: V5_PHASE2_SEALS_COPY_KO.seal_13_hotteok_steam.albumLineKo,
    dimensions: [512, 512],
    allowHorizontalFlip: false,
    webpPath: 'seals/seal_13_hotteok_steam.webp',
    webpBytes: 31_022,
    webpSha256: '95ffd285caf7c798697d38feeeffbffeafdb066532bf6309c0dd8777d602e4f6',
    source: require('../../assets/v5-hanok/seals/seal_13_hotteok_steam.webp') as ImageSourcePropType,
  },
  {
    slot: 14,
    id: 'seal_14_velvet_ribbon',
    act: 2,
    day: 14,
    unlockZone: 'kitchen',
    episodeRef: 'EP11',
    titleKo: V5_PHASE2_SEALS_COPY_KO.seal_14_velvet_ribbon.titleKo,
    motifKo: V5_PHASE2_SEALS_COPY_KO.seal_14_velvet_ribbon.motifKo,
    albumLineKo: V5_PHASE2_SEALS_COPY_KO.seal_14_velvet_ribbon.albumLineKo,
    dimensions: [512, 512],
    allowHorizontalFlip: false,
    webpPath: 'seals/seal_14_velvet_ribbon.webp',
    webpBytes: 29_700,
    webpSha256: 'fc39067e057b5289a3766aff698fe785c7af61a63bfaeb26a2f39017bc2add45',
    source: require('../../assets/v5-hanok/seals/seal_14_velvet_ribbon.webp') as ImageSourcePropType,
  },
  {
    slot: 15,
    id: 'seal_15_chestnut_acorn',
    act: 3,
    day: 18,
    unlockZone: 'yard',
    episodeRef: 'EP12',
    titleKo: V5_PHASE2_SEALS_COPY_KO.seal_15_chestnut_acorn.titleKo,
    motifKo: V5_PHASE2_SEALS_COPY_KO.seal_15_chestnut_acorn.motifKo,
    albumLineKo: V5_PHASE2_SEALS_COPY_KO.seal_15_chestnut_acorn.albumLineKo,
    dimensions: [512, 512],
    allowHorizontalFlip: false,
    webpPath: 'seals/seal_15_chestnut_acorn.webp',
    webpBytes: 30_218,
    webpSha256: 'e6a9f41a4f2bc2def49cb25f594a8ef48484219acb1e11962441ac744cf2e504',
    source: require('../../assets/v5-hanok/seals/seal_15_chestnut_acorn.webp') as ImageSourcePropType,
  },
  {
    slot: 16,
    id: 'seal_16_warm_teacup',
    act: 3,
    day: 21,
    unlockZone: 'maru',
    episodeRef: 'EP13',
    titleKo: V5_PHASE2_SEALS_COPY_KO.seal_16_warm_teacup.titleKo,
    motifKo: V5_PHASE2_SEALS_COPY_KO.seal_16_warm_teacup.motifKo,
    albumLineKo: V5_PHASE2_SEALS_COPY_KO.seal_16_warm_teacup.albumLineKo,
    dimensions: [512, 512],
    allowHorizontalFlip: false,
    webpPath: 'seals/seal_16_warm_teacup.webp',
    webpBytes: 27_404,
    webpSha256: '4559d6e0880d7248163c92cf40864ff21fdd4e593d25a1c4397706cbb79d3100',
    source: require('../../assets/v5-hanok/seals/seal_16_warm_teacup.webp') as ImageSourcePropType,
  },
  {
    slot: 17,
    id: 'seal_17_cozy_blanket_hill',
    act: 4,
    day: 25,
    unlockZone: 'sarang',
    episodeRef: 'EP14',
    titleKo: V5_PHASE2_SEALS_COPY_KO.seal_17_cozy_blanket_hill.titleKo,
    motifKo: V5_PHASE2_SEALS_COPY_KO.seal_17_cozy_blanket_hill.motifKo,
    albumLineKo: V5_PHASE2_SEALS_COPY_KO.seal_17_cozy_blanket_hill.albumLineKo,
    dimensions: [512, 512],
    allowHorizontalFlip: false,
    webpPath: 'seals/seal_17_cozy_blanket_hill.webp',
    webpBytes: 31_490,
    webpSha256: '48edd6e2ea1a8c33b84e4a3636819cc5f694f031e80512c22b7538d9de5a5124',
    source: require('../../assets/v5-hanok/seals/seal_17_cozy_blanket_hill.webp') as ImageSourcePropType,
  },
  {
    slot: 18,
    id: 'seal_18_five_star_tangerine',
    act: 4,
    day: 30,
    unlockZone: 'maru+pond',
    episodeRef: 'EP15',
    titleKo: V5_PHASE2_SEALS_COPY_KO.seal_18_five_star_tangerine.titleKo,
    motifKo: V5_PHASE2_SEALS_COPY_KO.seal_18_five_star_tangerine.motifKo,
    albumLineKo: V5_PHASE2_SEALS_COPY_KO.seal_18_five_star_tangerine.albumLineKo,
    dimensions: [512, 512],
    allowHorizontalFlip: false,
    webpPath: 'seals/seal_18_five_star_tangerine.webp',
    webpBytes: 30_308,
    webpSha256: 'e5cacfa337ea33e98768d64fd70aa3dfc5c1fc633307307d6033d3d1d9ed544d',
    source: require('../../assets/v5-hanok/seals/seal_18_five_star_tangerine.webp') as ImageSourcePropType,
  },
] as const;

export const V5_PHASE2_OUTING_POSTCARDS: readonly V5DeliveredOutingPostcardSpec[] = [
  {
    status: 'delivered',
    id: 'postcard_day10_ondol_hotteok',
    day: 10,
    act: 2,
    titleKo: V5_PHASE2_POSTCARDS_COPY_KO.postcard_day10_ondol_hotteok.titleKo,
    captionKo: V5_PHASE2_POSTCARDS_COPY_KO.postcard_day10_ondol_hotteok.captionKo,
    route: 'maru->gate',
    weatherTriggers: ['snow', 'clear'],
    characters: ['mongmang', 'dotolryeong'],
    companionSealId: 'seal_13_hotteok_steam',
    dimensions: [1080, 1920],
    hudSafeMarginsPx: { top: 160, bottom: 180 },
    allowHorizontalFlip: false,
    webpPath: 'postcards/postcard_day10_ondol_hotteok.webp',
    webpBytes: 214_838,
    webpSha256: '8d78fb4aa89e98278548d9e72f6b0238943090f3dc69673fc6a0d402658bd381',
    source: require('../../assets/v5-hanok/postcards/postcard_day10_ondol_hotteok.webp') as ImageSourcePropType,
  },
  {
    status: 'delivered',
    id: 'postcard_day14_velvet_ribbon_gate',
    day: 14,
    act: 2,
    titleKo: V5_PHASE2_POSTCARDS_COPY_KO.postcard_day14_velvet_ribbon_gate.titleKo,
    captionKo: V5_PHASE2_POSTCARDS_COPY_KO.postcard_day14_velvet_ribbon_gate.captionKo,
    route: 'kitchen->gate',
    weatherTriggers: ['snow', 'clear'],
    characters: ['poksom', 'mongmang'],
    companionSealId: 'seal_14_velvet_ribbon',
    dimensions: [1080, 1920],
    hudSafeMarginsPx: { top: 160, bottom: 180 },
    allowHorizontalFlip: false,
    webpPath: 'postcards/postcard_day14_velvet_ribbon_gate.webp',
    webpBytes: 218_010,
    webpSha256: 'bfb45f6bf525f0a7000cbdea7e6d35db093ccdcb201e152e5fb6af7440ad4960',
    source: require('../../assets/v5-hanok/postcards/postcard_day14_velvet_ribbon_gate.webp') as ImageSourcePropType,
  },
  {
    status: 'delivered',
    id: 'postcard_day18_spring_cherry_wall',
    day: 18,
    act: 3,
    titleKo: V5_PHASE2_POSTCARDS_COPY_KO.postcard_day18_spring_cherry_wall.titleKo,
    captionKo: V5_PHASE2_POSTCARDS_COPY_KO.postcard_day18_spring_cherry_wall.captionKo,
    route: 'yard->gate',
    weatherTriggers: ['wind', 'clear'],
    characters: ['dotolryeong', 'jolgu'],
    companionSealId: 'seal_15_chestnut_acorn',
    dimensions: [1080, 1920],
    hudSafeMarginsPx: { top: 160, bottom: 180 },
    allowHorizontalFlip: false,
    webpPath: 'postcards/postcard_day18_spring_cherry_wall.webp',
    webpBytes: 294_104,
    webpSha256: '8a91608c84764435a852dcca1751f822030bb026a6ba14704548755fb7192aaf',
    source: require('../../assets/v5-hanok/postcards/postcard_day18_spring_cherry_wall.webp') as ImageSourcePropType,
  },
  {
    status: 'delivered',
    id: 'postcard_day30_moonlight_banquet',
    day: 30,
    act: 4,
    titleKo: V5_PHASE2_POSTCARDS_COPY_KO.postcard_day30_moonlight_banquet.titleKo,
    captionKo: V5_PHASE2_POSTCARDS_COPY_KO.postcard_day30_moonlight_banquet.captionKo,
    route: 'maru+pond',
    weatherTriggers: ['clear', 'fog'],
    characters: ['mongmang', 'poksom', 'jolgu', 'ppogwin', 'dotolryeong'],
    companionSealId: 'seal_18_five_star_tangerine',
    dimensions: [1080, 1920],
    hudSafeMarginsPx: { top: 160, bottom: 180 },
    allowHorizontalFlip: false,
    webpPath: 'postcards/postcard_day30_moonlight_banquet.webp',
    webpBytes: 225_374,
    webpSha256: '7f50d041d6b798177e8faf3196aa80f36a5d0904dff3ab2b4b8bbafbb0150b92',
    source: require('../../assets/v5-hanok/postcards/postcard_day30_moonlight_banquet.webp') as ImageSourcePropType,
  },
] as const;

export const V5_DEFERRED_OUTING_POSTCARDS: readonly V5DeferredOutingPostcardSpec[] = [
  {
    status: 'pending_artwork',
    id: 'postcard_day21_yuja_tea_warmth',
    day: 21,
    act: 3,
    titleKo: V5_DEFERRED_POSTCARDS_COPY_KO.postcard_day21_yuja_tea_warmth.titleKo,
    fallbackCaptionKo: V5_DEFERRED_POSTCARDS_COPY_KO.postcard_day21_yuja_tea_warmth.fallbackCaptionKo,
    companionSealId: 'seal_16_warm_teacup',
    fallbackZoneId: 'maru',
    allowHorizontalFlip: false,
    source: null,
  },
  {
    status: 'pending_artwork',
    id: 'postcard_day25_mist_pond_morning',
    day: 25,
    act: 4,
    titleKo: V5_DEFERRED_POSTCARDS_COPY_KO.postcard_day25_mist_pond_morning.titleKo,
    fallbackCaptionKo: V5_DEFERRED_POSTCARDS_COPY_KO.postcard_day25_mist_pond_morning.fallbackCaptionKo,
    companionSealId: 'seal_17_cozy_blanket_hill',
    fallbackZoneId: 'pond',
    allowHorizontalFlip: false,
    source: null,
  },
] as const;

export const V5_OUTING_POSTCARD_SLOTS: readonly V5OutingPostcardSlot[] = [
  ...V5_PHASE2_OUTING_POSTCARDS,
  ...V5_DEFERRED_OUTING_POSTCARDS,
].sort((a, b) => a.day - b.day);

const SEAL_BY_ID: Readonly<Record<V5Phase2SealId, V5Phase2MemorySealSpec>> = Object.fromEntries(
  V5_PHASE2_MEMORY_SEALS.map((s) => [s.id, s]),
) as Readonly<Record<V5Phase2SealId, V5Phase2MemorySealSpec>>;

const SEAL_BY_DAY = new Map<number, V5Phase2MemorySealSpec>(
  V5_PHASE2_MEMORY_SEALS.map((s) => [s.day, s]),
);

const POSTCARD_BY_DAY = new Map<number, V5OutingPostcardSlot>(
  V5_OUTING_POSTCARD_SLOTS.map((p) => [p.day, p]),
);

export function getPhase2SealById(id: V5Phase2SealId): V5Phase2MemorySealSpec {
  return SEAL_BY_ID[id];
}

export function getPhase2SealByDay(day: number): V5Phase2MemorySealSpec | null {
  return SEAL_BY_DAY.get(day) ?? null;
}

export function getOutingPostcardSlotByDay(day: number): V5OutingPostcardSlot | null {
  return POSTCARD_BY_DAY.get(day) ?? null;
}

export type ResolvedPostcardVisual =
  | {
      readonly kind: 'postcard';
      readonly id: V5DeliveredPostcardId;
      readonly day: number;
      readonly titleKo: string;
      readonly captionKo: string;
      readonly source: ImageSourcePropType;
      readonly seal: V5Phase2MemorySealSpec;
      readonly allowHorizontalFlip: false;
    }
  | {
      readonly kind: 'seal_preview_fallback';
      readonly id: V5DeferredPostcardId;
      readonly day: number;
      readonly titleKo: string;
      readonly fallbackCaptionKo: string;
      readonly source: null;
      readonly seal: V5Phase2MemorySealSpec;
      readonly sealSource: ImageSourcePropType;
      readonly fallbackZoneBackdrop: ImageSourcePropType;
      readonly allowHorizontalFlip: false;
    };

/**
 * Resolves the safe visual for a story day's gate outing postcard:
 * - Days 10/14/18/30 return the real 9:16 WebP postcard + companion wax seal.
 * - Days 21/25 return the companion 3D wax seal WebP + 3D Hanok zone backdrop (zero solid placeholder box, zero crash).
 */
export function resolvePostcardVisualForDay(day: number): ResolvedPostcardVisual | null {
  const slot = POSTCARD_BY_DAY.get(day);
  if (!slot) return null;
  const seal = SEAL_BY_ID[slot.companionSealId];
  if (!seal) return null;

  if (slot.status === 'delivered') {
    return {
      kind: 'postcard',
      id: slot.id,
      day: slot.day,
      titleKo: slot.titleKo,
      captionKo: slot.captionKo,
      source: slot.source,
      seal,
      allowHorizontalFlip: false,
    };
  }

  return {
    kind: 'seal_preview_fallback',
    id: slot.id,
    day: slot.day,
    titleKo: slot.titleKo,
    fallbackCaptionKo: slot.fallbackCaptionKo,
    source: null,
    seal,
    sealSource: seal.source,
    fallbackZoneBackdrop: V5_ZONE_BACKDROPS[slot.fallbackZoneId].master,
    allowHorizontalFlip: false,
  };
}
