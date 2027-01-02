// v5.0 7-Zone Living Hanok Estate Metadata & Navigation Rules (West -> East)
import { V5_ZONE_COPY_KO } from '../i18n/v5Copy';
import type { EntitlementState } from './entitlements';
import { HANOK_LEXICON } from './lexicon';
import type { HanokZoneId, V5CharacterId } from './types';

export type ZoneAccessTier = 'free' | 'sarang_core_free' | 'hanok_key';

export interface HanokZoneSpec {
  readonly id: HanokZoneId;
  readonly labelKo: string;
  readonly shortLabelKo: string;
  readonly themeKo: string;
  readonly owner: V5CharacterId;
  readonly isIndoor: boolean;
  readonly accessTier: ZoneAccessTier;
  readonly doorTransitionMs: number;
  readonly accentBg: string;
}

export const HANOK_ZONE_ORDER: readonly HanokZoneId[] = [
  'gate',
  'yard',
  'maru',
  'kitchen',
  'sarang',
  'jars',
  'pond',
] as const;

export const HANOK_ZONES: readonly HanokZoneSpec[] = [
  {
    id: 'gate',
    labelKo: HANOK_LEXICON.zoneGate,
    shortLabelKo: V5_ZONE_COPY_KO.gate.shortLabelKo,
    themeKo: V5_ZONE_COPY_KO.gate.themeKo,
    owner: 'mongmang',
    isIndoor: false,
    accessTier: 'free',
    doorTransitionMs: 360,
    accentBg: '#EAE0D0',
  },
  {
    id: 'yard',
    labelKo: HANOK_LEXICON.zoneYard,
    shortLabelKo: V5_ZONE_COPY_KO.yard.shortLabelKo,
    themeKo: V5_ZONE_COPY_KO.yard.themeKo,
    owner: 'dotolryeong',
    isIndoor: false,
    accessTier: 'free',
    doorTransitionMs: 360,
    accentBg: '#E6DEC8',
  },
  {
    id: 'maru',
    labelKo: HANOK_LEXICON.zoneMaru,
    shortLabelKo: V5_ZONE_COPY_KO.maru.shortLabelKo,
    themeKo: V5_ZONE_COPY_KO.maru.themeKo,
    owner: 'mongmang',
    isIndoor: true,
    accessTier: 'free',
    doorTransitionMs: 360,
    accentBg: '#F1E6D4',
  },
  {
    id: 'kitchen',
    labelKo: HANOK_LEXICON.zoneKitchen,
    shortLabelKo: V5_ZONE_COPY_KO.kitchen.shortLabelKo,
    themeKo: V5_ZONE_COPY_KO.kitchen.themeKo,
    owner: 'poksom',
    isIndoor: true,
    accessTier: 'free',
    doorTransitionMs: 360,
    accentBg: '#EFE0CE',
  },
  {
    id: 'sarang',
    labelKo: HANOK_LEXICON.zoneSarang,
    shortLabelKo: V5_ZONE_COPY_KO.sarang.shortLabelKo,
    themeKo: V5_ZONE_COPY_KO.sarang.themeKo,
    owner: 'jolgu',
    isIndoor: true,
    accessTier: 'sarang_core_free',
    doorTransitionMs: 360,
    accentBg: '#EAE2D2',
  },
  {
    id: 'jars',
    labelKo: HANOK_LEXICON.zoneJars,
    shortLabelKo: V5_ZONE_COPY_KO.jars.shortLabelKo,
    themeKo: V5_ZONE_COPY_KO.jars.themeKo,
    owner: 'ppogwin',
    isIndoor: false,
    accessTier: 'hanok_key',
    doorTransitionMs: 380,
    accentBg: '#E5DCCB',
  },
  {
    id: 'pond',
    labelKo: HANOK_LEXICON.zonePond,
    shortLabelKo: V5_ZONE_COPY_KO.pond.shortLabelKo,
    themeKo: V5_ZONE_COPY_KO.pond.themeKo,
    owner: 'bobusang',
    isIndoor: false,
    accessTier: 'hanok_key',
    doorTransitionMs: 380,
    accentBg: '#DCE4DD',
  },
] as const;

export function getHanokZone(id: HanokZoneId): HanokZoneSpec {
  return HANOK_ZONES.find((z) => z.id === id) ?? HANOK_ZONES[2]!;
}

export function isHanokZoneId(v: unknown): v is HanokZoneId {
  return typeof v === 'string' && (HANOK_ZONE_ORDER as readonly string[]).includes(v);
}

export function getAdjacentZone(current: HanokZoneId, direction: 'west' | 'east'): HanokZoneId {
  const idx = HANOK_ZONE_ORDER.indexOf(current);
  if (idx < 0) return 'maru';
  const nextIdx = direction === 'west' ? Math.max(0, idx - 1) : Math.min(HANOK_ZONE_ORDER.length - 1, idx + 1);
  return HANOK_ZONE_ORDER[nextIdx] ?? current;
}

export function canEnterZone(zoneId: HanokZoneId, entitlements: EntitlementState): boolean {
  const spec = getHanokZone(zoneId);
  if (spec.accessTier === 'free') return true;
  if (spec.accessTier === 'sarang_core_free') return entitlements.canEnterSarangCore;
  return (entitlements.keyUnlockedZones as readonly string[]).includes(zoneId);
}

export interface ZoneNavigationOutcome {
  readonly activeZone: HanokZoneId;
  readonly previewLockedZone: HanokZoneId | null;
  readonly shouldSlideDoor: boolean;
}

export function resolveZoneNavigation(
  current: HanokZoneId,
  target: HanokZoneId,
  entitlements: EntitlementState,
): ZoneNavigationOutcome {
  if (target === current) {
    return { activeZone: current, previewLockedZone: null, shouldSlideDoor: false };
  }
  if (!canEnterZone(target, entitlements)) {
    return { activeZone: current, previewLockedZone: target, shouldSlideDoor: false };
  }
  return { activeZone: target, previewLockedZone: null, shouldSlideDoor: true };
}
