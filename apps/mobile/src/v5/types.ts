// v5.0 Core Types for Living 7-Zone Hanok Estate, Save Migration & 30-Day Story Engine

export const V5_HERO_ID = 'mongmang' as const;
export type V5CompanionId = 'poksom' | 'jolgu' | 'ppogwin' | 'dotolryeong';
export type V5CharacterId = typeof V5_HERO_ID | V5CompanionId | 'bobusang';
export type V5SnackId = 'honey_sirutteok' | 'yuja_tea' | 'roasted_sweet_potato' | 'gotgam';
export type WeatherKind = 'clear' | 'rain' | 'snow' | 'fog' | 'wind';
export type HanokZoneId = 'gate' | 'yard' | 'maru' | 'kitchen' | 'sarang' | 'jars' | 'pond';

export interface V5DiaryNote {
  readonly dateKey: string;
  readonly text: string;
}

export interface V5AffinityMap {
  readonly poksom: number;
  readonly jolgu: number;
  readonly ppogwin: number;
  readonly dotolryeong: number;
}

export interface StoryTags {
  readonly closestFriend: V5CompanionId;
  readonly favoriteSnack: V5SnackId;
  readonly favoriteWeather: WeatherKind;
  readonly focusHours: number;
  readonly recentMood: 'calm' | 'warm' | 'tired' | 'joyful';
  readonly storyChoices: Readonly<Record<string, string>>;
  readonly completedTrips: readonly string[];
}

export interface V5StoryProgress {
  readonly currentDay: number;
  readonly completedBeatIds: readonly string[];
  readonly seenBobusangVisit: boolean;
  readonly lastAdvanceMs: number;
}

export interface V5TripState {
  readonly active: boolean;
  readonly destination: string | null;
  readonly companion: V5CompanionId;
  readonly startedAtMs: number | null;
}

export interface V5PersimmonState {
  readonly stage: 1 | 2 | 3 | 4;
  readonly dryingProgress: number;
  readonly pausedForRain: boolean;
  readonly bonusIngredients: number;
  /** Daily 1x rain-rescue guard (H-05) */
  readonly lastRainRescueDayKey?: string | null;
}

export interface V5CustomRoutine {
  readonly id: string;
  readonly label: string;
  readonly completedToday: boolean;
}

export interface V5RoutineState {
  readonly fixedCompletedIds: readonly string[];
  readonly customRoutines: readonly V5CustomRoutine[];
  readonly warmthPoints: number;
  /** Daily 1x reward guard preventing toggle-spam farming (M-02) */
  readonly rewardedTodayIds?: readonly string[];
}

export interface V5SaveState {
  readonly schemaVersion: 5;
  readonly stamps: readonly string[];
  readonly diaryNotes: readonly V5DiaryNote[];
  readonly affinity: V5AffinityMap;
  readonly dayCount: number;
  readonly companion: V5CompanionId;
  readonly storyTags: StoryTags;
  readonly storyProgress: V5StoryProgress;
  readonly trip: V5TripState;
  readonly persimmon: V5PersimmonState;
  readonly routines: V5RoutineState;
}

export interface StoryBeat {
  readonly id: string;
  readonly day: number;
  readonly act: 1 | 2 | 3 | 4;
  readonly zone: HanokZoneId;
  readonly speaker: V5CharacterId;
  readonly titleKo: string;
  readonly bodyKo: string;
  readonly isSideLoop: boolean;
  readonly isFallbackRoute: boolean;
  readonly gatedAct?: 2 | 3 | 4;
  readonly memorySealId?: string;
  readonly outingPostcardId?: string;
}
