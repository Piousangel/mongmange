// v5.0 Deepcraft Axis 1 — Multi-Pose Sprite Slot Architecture (1-Line Drop-In Ready)
// Supports 6 expressive poses (`idle | blink | happy | eat | nap | walk`).
// - When dedicated multi-pose sprites arrive from the art pack, bind each pose in `V5_MULTI_POSE_SPRITE_SLOTS`
//   (1-line drop-in per pose) or register dynamically via `registerCharacterPosePack`.
// - Until dedicated pose sprites are present, gracefully falls back to the neutral transparent sprite paired with
//   refined procedural Reanimated pose transforms + soft wink/cheek highlights.
// - Art Lock: `allowHorizontalFlip` is strictly `false` and `scaleX` is strictly positive (> 0) for all 5 friends.
import type { ImageSourcePropType } from 'react-native';
import { V5_FRIEND_SPRITES, type V5SpriteFriendId } from '../v5HanokAssets';

export type CharacterPoseId = 'idle' | 'blink' | 'happy' | 'eat' | 'nap' | 'walk';

export const CHARACTER_POSE_IDS: readonly CharacterPoseId[] = [
  'idle',
  'blink',
  'happy',
  'eat',
  'nap',
  'walk',
] as const;

export type CharacterPoseSlotPack = Readonly<Partial<Record<CharacterPoseId, ImageSourcePropType>>>;

export interface PoseProceduralSpec {
  readonly scaleX: number;
  readonly scaleY: number;
  readonly rotateDeg: number;
  readonly translateY: number;
  readonly winkHighlightOpacity: number;
}

export interface ResolvedCharacterPoseSlot {
  readonly characterId: V5SpriteFriendId;
  readonly pose: CharacterPoseId;
  readonly source: ImageSourcePropType;
  readonly isDedicatedSprite: boolean;
  /** Art Lock: Poksom viewer-left folded ear & 5-friend canon NEVER allow horizontal flip */
  readonly allowHorizontalFlip: false;
  readonly procedural: PoseProceduralSpec;
}

/**
 * 1-Line Drop-In Multi-Pose Sprite Slot Registry.
 * Add dedicated `blink`, `happy`, `eat`, `nap`, or `walk` static `require(...)` bindings directly per friend.
 */
export const V5_MULTI_POSE_SPRITE_SLOTS: Readonly<Record<V5SpriteFriendId, CharacterPoseSlotPack>> = {
  mongmang: {
    idle: V5_FRIEND_SPRITES.mongmang.source,
  },
  poksom: {
    idle: V5_FRIEND_SPRITES.poksom.source,
  },
  jolgu: {
    idle: V5_FRIEND_SPRITES.jolgu.source,
  },
  ppogwin: {
    idle: V5_FRIEND_SPRITES.ppogwin.source,
  },
  dotolryeong: {
    idle: V5_FRIEND_SPRITES.dotolryeong.source,
  },
};

/** Refined fallback procedural motion offsets when a dedicated pose sprite is not yet slotted */
export const POSE_PROCEDURAL_FALLBACKS: Readonly<Record<CharacterPoseId, PoseProceduralSpec>> = {
  idle: {
    scaleX: 1,
    scaleY: 1,
    rotateDeg: 0,
    translateY: 0,
    winkHighlightOpacity: 0,
  },
  blink: {
    scaleX: 1.016,
    scaleY: 0.976,
    rotateDeg: 0.8,
    translateY: 1.5,
    winkHighlightOpacity: 0.52,
  },
  happy: {
    scaleX: 1.042,
    scaleY: 0.96,
    rotateDeg: -2.2,
    translateY: -2.5,
    winkHighlightOpacity: 0.82,
  },
  eat: {
    scaleX: 1.048,
    scaleY: 0.945,
    rotateDeg: 1.6,
    translateY: 1,
    winkHighlightOpacity: 0.42,
  },
  nap: {
    scaleX: 1.05,
    scaleY: 0.92,
    rotateDeg: -1.8,
    translateY: 6,
    winkHighlightOpacity: 0,
  },
  walk: {
    scaleX: 0.988,
    scaleY: 1.022,
    rotateDeg: 2.6,
    translateY: -2,
    winkHighlightOpacity: 0,
  },
};

const runtimePoseOverrides = new Map<V5SpriteFriendId, CharacterPoseSlotPack>();

/**
 * Registers or merges a multi-pose sprite pack at runtime (1-line drop-in adapter for upcoming art packs).
 */
export function registerCharacterPosePack(
  characterId: V5SpriteFriendId,
  pack: CharacterPoseSlotPack,
): void {
  const existing = runtimePoseOverrides.get(characterId) ?? {};
  runtimePoseOverrides.set(characterId, { ...existing, ...pack });
}

export function clearCharacterPosePackOverrides(): void {
  runtimePoseOverrides.clear();
}

export function hasDedicatedPoseSprite(
  characterId: V5SpriteFriendId,
  pose: CharacterPoseId,
): boolean {
  const overridePack = runtimePoseOverrides.get(characterId);
  if (overridePack && overridePack[pose] !== undefined) return true;
  const staticPack = V5_MULTI_POSE_SPRITE_SLOTS[characterId];
  return staticPack[pose] !== undefined && pose !== 'idle';
}

export function resolveCharacterPoseSlot(
  characterId: V5SpriteFriendId,
  pose: CharacterPoseId,
): ResolvedCharacterPoseSlot {
  const overridePack = runtimePoseOverrides.get(characterId);
  const staticPack = V5_MULTI_POSE_SPRITE_SLOTS[characterId];
  const fallbackSource = V5_FRIEND_SPRITES[characterId].source;

  const dedicatedSource = overridePack?.[pose] ?? (pose !== 'idle' ? staticPack[pose] : undefined);
  const source = dedicatedSource ?? overridePack?.idle ?? staticPack.idle ?? fallbackSource;
  const isDedicatedSprite = Boolean(dedicatedSource);

  return {
    characterId,
    pose,
    source,
    isDedicatedSprite,
    allowHorizontalFlip: false,
    procedural: isDedicatedSprite ? POSE_PROCEDURAL_FALLBACKS.idle : POSE_PROCEDURAL_FALLBACKS[pose],
  };
}
