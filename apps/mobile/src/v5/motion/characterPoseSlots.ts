// v5.0 Deepcraft Axis 1 — Wave A 5-Friend Multi-Pose Transparent Sprite Registry (18 WebP, 512x512, baseline_y_px=464)
// Supports 6 expressive poses (`idle | blink | happy | eat | nap | walk`).
// - Static Metro `require(...)` bindings for all 18 Wave A transparent WebP sprites:
//   * mongmang (6): idle_calm, idle_blink, happy_squint, munch_eat, sleepy_curled, curious_tilt
//   * poksom (3): idle, happy_react (happy/eat), cozy_blink (blink/nap)
//   * dotolryeong (3): idle, happy_react (happy/eat), cozy_blink (blink/nap)
//   * jolgu (3): idle, happy_react (happy/eat), cozy_sleep (blink/nap)
//   * ppogwin (3): idle, happy_react (happy/eat), cozy_blink (blink/nap)
// - Art Lock: `allowHorizontalFlip` is strictly `false`, `baselineYPx: 464` (`anchor: { x: 0.5, y: 0.90625 }`),
//   and `scaleX` is strictly positive (> 0) for all 5 friends.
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

export const V5_MULTIPOSE_RUNTIME_SPEC = {
  canvasPx: [512, 512] as const,
  anchor: { x: 0.5, y: 0.90625 } as const,
  baselineYPx: 464 as const,
  footCenterXPx: 256 as const,
  allowHorizontalFlip: false as const,
  spriteCount: 18 as const,
} as const;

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
  readonly anchor: { readonly x: 0.5; readonly y: 0.90625 };
  readonly baselineYPx: 464;
  readonly procedural: PoseProceduralSpec;
}

// --- Static Metro require() bindings for all 18 Wave A Multi-Pose WebP sprites ---
const MONGMANG_IDLE_CALM = require('../../../assets/v5-hanok/multipose/mongmangi/mongmangi_idle_calm.webp') as ImageSourcePropType;
const MONGMANG_IDLE_BLINK = require('../../../assets/v5-hanok/multipose/mongmangi/mongmangi_idle_blink.webp') as ImageSourcePropType;
const MONGMANG_HAPPY_SQUINT = require('../../../assets/v5-hanok/multipose/mongmangi/mongmangi_happy_squint.webp') as ImageSourcePropType;
const MONGMANG_MUNCH_EAT = require('../../../assets/v5-hanok/multipose/mongmangi/mongmangi_munch_eat.webp') as ImageSourcePropType;
const MONGMANG_SLEEPY_CURLED = require('../../../assets/v5-hanok/multipose/mongmangi/mongmangi_sleepy_curled.webp') as ImageSourcePropType;
const MONGMANG_CURIOUS_TILT = require('../../../assets/v5-hanok/multipose/mongmangi/mongmangi_curious_tilt.webp') as ImageSourcePropType;

const POKSOM_IDLE = require('../../../assets/v5-hanok/multipose/poksom/poksom_idle.webp') as ImageSourcePropType;
const POKSOM_HAPPY_REACT = require('../../../assets/v5-hanok/multipose/poksom/poksom_happy_react.webp') as ImageSourcePropType;
const POKSOM_COZY_BLINK = require('../../../assets/v5-hanok/multipose/poksom/poksom_cozy_blink.webp') as ImageSourcePropType;

const DOTOLRYEONG_IDLE = require('../../../assets/v5-hanok/multipose/dotolryeong/dotolryeong_idle.webp') as ImageSourcePropType;
const DOTOLRYEONG_HAPPY_REACT = require('../../../assets/v5-hanok/multipose/dotolryeong/dotolryeong_happy_react.webp') as ImageSourcePropType;
const DOTOLRYEONG_COZY_BLINK = require('../../../assets/v5-hanok/multipose/dotolryeong/dotolryeong_cozy_blink.webp') as ImageSourcePropType;

const JOLGU_IDLE = require('../../../assets/v5-hanok/multipose/jolgu/jolgu_idle.webp') as ImageSourcePropType;
const JOLGU_HAPPY_REACT = require('../../../assets/v5-hanok/multipose/jolgu/jolgu_happy_react.webp') as ImageSourcePropType;
const JOLGU_COZY_SLEEP = require('../../../assets/v5-hanok/multipose/jolgu/jolgu_cozy_sleep.webp') as ImageSourcePropType;

const PPOGWIN_IDLE = require('../../../assets/v5-hanok/multipose/ppogwin/ppogwin_idle.webp') as ImageSourcePropType;
const PPOGWIN_HAPPY_REACT = require('../../../assets/v5-hanok/multipose/ppogwin/ppogwin_happy_react.webp') as ImageSourcePropType;
const PPOGWIN_COZY_BLINK = require('../../../assets/v5-hanok/multipose/ppogwin/ppogwin_cozy_blink.webp') as ImageSourcePropType;

/**
 * 18-Sprite Wave A Multi-Pose Sprite Slot Registry (all 5 friends, baseline_y_px=464, allowHorizontalFlip=false).
 */
export const V5_MULTI_POSE_SPRITE_SLOTS: Readonly<Record<V5SpriteFriendId, CharacterPoseSlotPack>> = {
  mongmang: {
    idle: MONGMANG_IDLE_CALM,
    blink: MONGMANG_IDLE_BLINK,
    happy: MONGMANG_HAPPY_SQUINT,
    eat: MONGMANG_MUNCH_EAT,
    nap: MONGMANG_SLEEPY_CURLED,
    walk: MONGMANG_CURIOUS_TILT,
  },
  poksom: {
    idle: POKSOM_IDLE,
    happy: POKSOM_HAPPY_REACT,
    eat: POKSOM_HAPPY_REACT,
    blink: POKSOM_COZY_BLINK,
    nap: POKSOM_COZY_BLINK,
  },
  jolgu: {
    idle: JOLGU_IDLE,
    happy: JOLGU_HAPPY_REACT,
    eat: JOLGU_HAPPY_REACT,
    blink: JOLGU_COZY_SLEEP,
    nap: JOLGU_COZY_SLEEP,
  },
  ppogwin: {
    idle: PPOGWIN_IDLE,
    happy: PPOGWIN_HAPPY_REACT,
    eat: PPOGWIN_HAPPY_REACT,
    blink: PPOGWIN_COZY_BLINK,
    nap: PPOGWIN_COZY_BLINK,
  },
  dotolryeong: {
    idle: DOTOLRYEONG_IDLE,
    happy: DOTOLRYEONG_HAPPY_REACT,
    eat: DOTOLRYEONG_HAPPY_REACT,
    blink: DOTOLRYEONG_COZY_BLINK,
    nap: DOTOLRYEONG_COZY_BLINK,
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
  return staticPack[pose] !== undefined;
}

export function resolveCharacterPoseSlot(
  characterId: V5SpriteFriendId,
  pose: CharacterPoseId,
): ResolvedCharacterPoseSlot {
  const overridePack = runtimePoseOverrides.get(characterId);
  const staticPack = V5_MULTI_POSE_SPRITE_SLOTS[characterId];
  const fallbackSource = V5_FRIEND_SPRITES[characterId].source;

  const dedicatedSource = overridePack?.[pose] ?? staticPack[pose];
  const source = dedicatedSource ?? overridePack?.idle ?? staticPack.idle ?? fallbackSource;
  const isDedicatedSprite = Boolean(dedicatedSource);

  return {
    characterId,
    pose,
    source,
    isDedicatedSprite,
    allowHorizontalFlip: false,
    anchor: V5_MULTIPOSE_RUNTIME_SPEC.anchor,
    baselineYPx: V5_MULTIPOSE_RUNTIME_SPEC.baselineYPx,
    procedural: isDedicatedSprite ? POSE_PROCEDURAL_FALLBACKS.idle : POSE_PROCEDURAL_FALLBACKS[pose],
  };
}

/**
 * Returns the deduplicated list of pose sprite sources for a friend so DioramaCharacter can pre-mount
 * them inside a single fixed 512x512 baseline-locked frame (0px layout jump, 0-frame blink flicker).
 */
export function getUniqueCharacterPoseSources(
  characterId: V5SpriteFriendId,
): readonly ImageSourcePropType[] {
  const sources: ImageSourcePropType[] = [];
  for (const pose of CHARACTER_POSE_IDS) {
    const src = resolveCharacterPoseSlot(characterId, pose).source;
    if (!sources.includes(src)) {
      sources.push(src);
    }
  }
  return sources;
}
