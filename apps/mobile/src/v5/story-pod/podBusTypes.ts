// Shared M-S4 Role Pod types aligned 1:1 with mongmang-v5-pod-bus.md
import rawChronicle from './thirtyDayChronicle.data.json';

export const HANOK_ZONE_IDS = [
  'daecheongmaru',
  'sarangbang',
  'kitchen',
  'yard',
  'jangdok',
  'attic',
  'gate',
] as const;

export type HanokZoneId = (typeof HANOK_ZONE_IDS)[number];

export const HANOK_FRIEND_IDS = [
  'mongmangi',
  'dotolryeong',
  'poksom',
  'jolgu',
  'ppogwin',
] as const;

export type HanokFriendId = (typeof HANOK_FRIEND_IDS)[number];

export const HANOK_WEATHER_IDS = ['clear', 'rain', 'snow', 'fog', 'wind'] as const;

export type HanokWeatherId = (typeof HANOK_WEATHER_IDS)[number];

export const HANOK_TIME_OF_DAY_IDS = ['morning', 'afternoon', 'evening', 'night'] as const;

export type HanokTimeOfDay = (typeof HANOK_TIME_OF_DAY_IDS)[number];

export const HANOK_HAPTIC_PRESETS = [
  'soft_purr',
  'warm_tap',
  'wax_stamp',
  'chime_gentle',
] as const;

export type HanokHapticPreset = (typeof HANOK_HAPTIC_PRESETS)[number];

export const FRIEND_DISPLAY_NAMES_KO: Readonly<Record<HanokFriendId, string>> =
  rawChronicle.friendNamesKo;

export const ZONE_DISPLAY_NAMES_KO: Readonly<Record<HanokZoneId, string>> =
  rawChronicle.zoneNamesKo;

export const WEATHER_DISPLAY_NAMES_KO: Readonly<Record<HanokWeatherId, string>> =
  rawChronicle.weatherNamesKo;

export const TIME_DISPLAY_NAMES_KO: Readonly<Record<HanokTimeOfDay, string>> =
  rawChronicle.timeNamesKo;
