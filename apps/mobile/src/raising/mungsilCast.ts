// Phase 1 뭉실단 5인 정본 메타데이터 & Art Lock 계약 (Canon 1안 통합 세계관: 다락방 본명 콩숯 · 마루 애칭 몽망이).
// - 오너 확정 정본 5인(몽망이/콩숯 + 폭솜·졸구·뽀귄·도톨령) 및 MSDS v1.0 전원 scaleX > 0 Art Lock을 고정한다.
// - HANDOFF.md 및 STYLE-GUIDE.md 불변 외형 규칙을 타입·데이터 계약으로 고정한다.
import rawContent from './raisingContent.data.json';

export const MUNGSIL_CAST_IDS = ['mongmang', 'poksom', 'jolgu', 'ppogwin', 'dotolryeong'] as const;
export type MungsilCastId = (typeof MUNGSIL_CAST_IDS)[number];

export const MUNGSIL_VISITOR_IDS = ['poksom', 'jolgu', 'ppogwin', 'dotolryeong'] as const;
export type MungsilVisitorId = (typeof MUNGSIL_VISITOR_IDS)[number];

export type RaisingDaySlot = 'morning' | 'day' | 'dusk';
export type RefreshmentId = 'yuja_tea' | 'yakgwa' | 'gotgam' | 'warm_rice_cake';

export interface MungsilArtLock {
  readonly allowHorizontalFlip: boolean;
  readonly artLockScaleXPositive: boolean;
  readonly manduShape: boolean;
  readonly roundEars: boolean;
  readonly brushTail: boolean;
  readonly hasPersimmon: boolean;
  readonly hasSideBars: boolean;
  readonly leftEarFoldedFromFront: boolean;
  readonly hasBlush: boolean;
  readonly hasArms: boolean;
  readonly hasAcornCap: boolean;
  readonly hasSprout: boolean;
  readonly paletteHex: readonly string[];
  readonly materialKey: string;
}

export interface MungsilCharacterSpec {
  readonly id: MungsilCastId;
  readonly name: string;
  /** Unified Canon 1 real attic/goods name (mongmang -> Kongsut). */
  readonly atticRealName: string;
  readonly species: string;
  readonly role: string;
  readonly personality: string;
  readonly favoriteRefreshment: RefreshmentId;
  readonly visitSlots: readonly RaisingDaySlot[];
  readonly signatureLines: readonly string[];
  readonly artLock: MungsilArtLock;
}

interface CastCopyEntry {
  readonly name: string;
  readonly atticRealName: string;
  readonly species: string;
  readonly role: string;
  readonly personality: string;
  readonly signatureLines: readonly string[];
}

const CAST_COPY = rawContent.cast as Readonly<Record<MungsilCastId, CastCopyEntry>>;

export const MUNGSIL_CAST: Readonly<Record<MungsilCastId, MungsilCharacterSpec>> = {
  mongmang: {
    id: 'mongmang',
    ...CAST_COPY.mongmang,
    favoriteRefreshment: 'yuja_tea',
    visitSlots: ['morning', 'day', 'dusk'],
    artLock: {
      allowHorizontalFlip: true,
      artLockScaleXPositive: true,
      manduShape: true,
      roundEars: true,
      brushTail: true,
      hasPersimmon: false,
      hasSideBars: false,
      leftEarFoldedFromFront: false,
      hasBlush: false,
      hasArms: false,
      hasAcornCap: false,
      hasSprout: false,
      paletteHex: ['#1C1B1A', '#B88A8E', '#F7F5F2', '#5A4238'],
      materialKey: 'ink_cat_boucle_brush',
    },
  },
  poksom: {
    id: 'poksom',
    ...CAST_COPY.poksom,
    favoriteRefreshment: 'yuja_tea',
    visitSlots: ['morning', 'dusk'],
    artLock: {
      allowHorizontalFlip: false,
      artLockScaleXPositive: true,
      manduShape: false,
      roundEars: false,
      brushTail: false,
      hasPersimmon: false,
      hasSideBars: false,
      leftEarFoldedFromFront: true,
      hasBlush: true,
      hasArms: true,
      hasAcornCap: false,
      hasSprout: false,
      paletteHex: ['#F5EFE6', '#E4D9C8', '#EBC4BA', '#EAB7B0', '#2B221E'],
      materialKey: 'cream_wool_plush',
    },
  },
  jolgu: {
    id: 'jolgu',
    ...CAST_COPY.jolgu,
    favoriteRefreshment: 'warm_rice_cake',
    visitSlots: ['day', 'dusk'],
    artLock: {
      allowHorizontalFlip: true,
      artLockScaleXPositive: true,
      manduShape: false,
      roundEars: true,
      brushTail: false,
      hasPersimmon: false,
      hasSideBars: false,
      leftEarFoldedFromFront: false,
      hasBlush: true,
      hasArms: true,
      hasAcornCap: false,
      hasSprout: false,
      paletteHex: ['#EFE1CC', '#B98B62', '#3B2A22', '#E6BEB4'],
      materialKey: 'oatmeal_two_tone_plush',
    },
  },
  ppogwin: {
    id: 'ppogwin',
    ...CAST_COPY.ppogwin,
    favoriteRefreshment: 'yakgwa',
    visitSlots: ['morning', 'day'],
    artLock: {
      allowHorizontalFlip: true,
      artLockScaleXPositive: true,
      manduShape: false,
      roundEars: false,
      brushTail: false,
      hasPersimmon: false,
      hasSideBars: false,
      leftEarFoldedFromFront: false,
      hasBlush: false,
      hasArms: true,
      hasAcornCap: false,
      hasSprout: false,
      paletteHex: ['#5C5B5D', '#F4EFE8', '#E6B84C', '#231F1E'],
      materialKey: 'charcoal_velvet_plush',
    },
  },
  dotolryeong: {
    id: 'dotolryeong',
    ...CAST_COPY.dotolryeong,
    favoriteRefreshment: 'gotgam',
    visitSlots: ['morning', 'dusk'],
    artLock: {
      allowHorizontalFlip: true,
      artLockScaleXPositive: true,
      manduShape: false,
      roundEars: false,
      brushTail: false,
      hasPersimmon: false,
      hasSideBars: false,
      leftEarFoldedFromFront: false,
      hasBlush: false,
      hasArms: false,
      hasAcornCap: true,
      hasSprout: false,
      paletteHex: ['#F6F2EB', '#8C5A37', '#6D4326', '#26211F'],
      materialKey: 'cream_ghost_knitted_acorn',
    },
  },
};

export const MUNGSIL_CAST_LIST: readonly MungsilCharacterSpec[] = MUNGSIL_CAST_IDS.map((id) => MUNGSIL_CAST[id]);

export const MUNGSIL_VISITORS: readonly MungsilCharacterSpec[] = MUNGSIL_VISITOR_IDS.map((id) => MUNGSIL_CAST[id]);

export function getMungsilCharacter(id: MungsilCastId): MungsilCharacterSpec {
  return MUNGSIL_CAST[id];
}

export function isMungsilVisitorId(id: string): id is MungsilVisitorId {
  return (MUNGSIL_VISITOR_IDS as readonly string[]).includes(id);
}

/** MSDS v1.0 Art-Lock: 5인 전원 좌우반전(음수 scaleX)을 차단해 항상 scaleX > 0을 유지한다 */
export function resolveSafeHorizontalScale(id: MungsilCastId, requestedScaleX = 1): number {
  const safe = Number.isFinite(requestedScaleX) && requestedScaleX !== 0 ? requestedScaleX : 1;
  const lock = MUNGSIL_CAST[id].artLock;
  if (lock.artLockScaleXPositive || !lock.allowHorizontalFlip) {
    return Math.abs(safe);
  }
  return safe;
}

/** 뭉실단 5인 정본 Art Lock 불변식 자가 검증(빈 배열이면 모든 계약 준수) */
export function validateArtLockIntegrity(spec: MungsilCharacterSpec): readonly string[] {
  const errors: string[] = [];
  const lock = spec.artLock;
  if (!lock.artLockScaleXPositive) errors.push(`${spec.id}.artLockScaleXPositive`);
  if (spec.id === 'mongmang') {
    if (!lock.manduShape) errors.push('mongmang.manduShape');
    if (!lock.roundEars) errors.push('mongmang.roundEars');
    if (!lock.brushTail) errors.push('mongmang.brushTail');
    if (lock.hasPersimmon) errors.push('mongmang.hasPersimmon');
    if (lock.hasSideBars) errors.push('mongmang.hasSideBars');
  }
  if (spec.id === 'poksom') {
    if (lock.allowHorizontalFlip) errors.push('poksom.allowHorizontalFlip');
    if (!lock.leftEarFoldedFromFront) errors.push('poksom.leftEarFoldedFromFront');
  }
  if (spec.id === 'ppogwin') {
    if (lock.hasBlush) errors.push('ppogwin.hasBlush');
  }
  if (spec.id === 'dotolryeong') {
    if (lock.hasArms) errors.push('dotolryeong.hasArms');
    if (lock.hasBlush) errors.push('dotolryeong.hasBlush');
    if (lock.hasSprout) errors.push('dotolryeong.hasSprout');
    if (!lock.hasAcornCap) errors.push('dotolryeong.hasAcornCap');
  }
  return errors;
}
