export * from './types';
export * from './lexicon';
export * from './entitlements';
export * from './migration';
export * from './storyContent30d';
export * from './storyEngine';
export * from './hanokZones';
export * from './weatherService';
export * from './v5QaDeepLink';
export * from './v5HanokAssets';
export * from './v5Phase2Assets';
export * from './HanokEstateScreen';
export * from './components/MiniFloorplan';
export * from './components/SlidingDoorTransition';
export * from './components/SkiaWeatherLayer';
export * from './components/DioramaCharacter';
export * from './components/HoneySirutteokAction';
export * from './components/GateDepartureAction';
export * from './components/PersimmonRack';
export * from './components/SarangStudyDesk';
export * from './components/AudioMixerSheet';
export * from './components/RoutinePlaque';
export * from './onboarding/FirstTouchOnboarding';
export * from './zones/SarangGramophonePlayer';
export * from './zones/YardAtmosphereCard';
export * from './zones/JangdokFermentationCard';
export * from './zones/AtticSealAlbumModal';
export * from './zones/GateMailboxModal';
export * from './monetization';
export * from './legal';

// M-S3..M-S6 Specialist Pod Namespace Barrels (zero symbol collisions)
export * as motionPod from './motion-pod';
export * as storyPod from './story-pod';
export * as dialoguePod from './dialogue-pod';
export * as themePod from './theme-pod';
export * as audioPod from './audio-pod';
export * as retentionPod from './retention-pod';
export * as sharePod from './share-pod';

// Direct top-level exports for primary cross-pod synergy APIs
export {
  HANOK_HAPTIC_PRESETS,
  HAPTIC_PRESET_SPECS,
  WAVE_A_18_SPRITE_REGISTRY,
  WAVE_A_ALLOW_HORIZONTAL_FLIP,
  createHapticEngine,
  evaluateWaxStampFrame,
  getHapticPresetSpec,
  getWaxStampSpringConfig,
  sampleBreathingCurve,
  stepAutonomousMotion,
  triggerHanokHaptic,
  verifyZeroIndoorRainLeak,
  type HanokHapticEngine,
  type HanokHapticPreset,
  type HapticTriggerResult,
} from './motion-pod';
export {
  CHRONICLE_ACTS,
  OUTING_POSTCARDS,
  THIRTY_DAY_CHRONICLE,
  getChronicleEntryByDay,
  getOutingPostcardForDay,
  withKoreanEuro,
  withKoreanParticle,
} from './story-pod';
export {
  TIKI_TAKA_240_POOL,
  getPodTikiTakaStats,
  normalizePodKoreanParticles,
  selectPodTikiTaka,
  type PodTikiTakaQuery,
  type PodTikiTakaSelection,
} from './dialogue-pod';
export {
  HANOK_CRAFT_COLORS,
  HANOK_RADII,
  HANOK_SAFE_LIMITS,
  HANOK_SPACING,
  HanokSheetChrome,
  computeHanokSafeChrome,
  resolveChromeSeparationState,
} from './theme-pod';
export {
  HANOK_BGM_6_REGISTRY,
  HANOK_SPATIAL_TACTILE_FOLEY_7,
  HANOK_WEATHER_FOLEY_5,
  HANOK_ZONE_ACOUSTICS,
  INDOOR_WEATHER_ATTENUATION,
  OUTDOOR_WEATHER_ATTENUATION,
  computeCrossfadeGains,
  computeZoneWeatherAttenuation,
  createHanokCrossfadeMixer,
  type HanokCrossfadeMixer,
} from './audio-pod';
export {
  OfflineHanokJournalQueue,
  createInitialCareRhythmState,
  createMemoryStorageAdapter,
  formatLocalDateKey,
  mergeHanokSnapshotsIdempotently,
  planGentleNotification,
  recordCareRhythmAction,
  recordHanokVisit,
  scheduleGentleNotification,
  summarizeWeeklyCareRhythm,
  type CareRhythmKind,
  type HanokCareRhythmState,
} from './retention-pod';
export {
  POSTCARD_ASPECT_SPECS,
  TodayMongmangShareCard,
  buildTodayPostcardSharePayload,
  containsPersonalIdentifier,
  shareTodayMongmangPostcard,
  stripPersonalIdentifiers,
  type PostcardAspectRatio,
  type SharePostcardOutcome,
  type TodayMongmangPostcardData,
} from './share-pod';
