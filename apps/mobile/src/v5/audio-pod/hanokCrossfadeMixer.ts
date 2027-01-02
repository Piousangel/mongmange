// M-S5 Audio Pod — CC0 12-Foley (5 Weather + 7 Spatial/Tactile) + 6 Hanok BGM Equal-Power Crossfade Mixer
// - Equal-power crossfade curve (`computeCrossfadeGains`, 800ms~1500ms) for 0% abrupt cut / loudness dip
// - Automatic outdoor weather attenuation across Hanok rooms (indoor 0.35x / outdoor yard 1.0x)
// - Background resume, phone-call interruption recovery, and safe silent-mode fallback
// - Strict 0 banned synth WAV guard (all assets verified CC0/PD AAC-LC .m4a, -16 LUFS, TP <= -1.5 dBTP)

// ---------------------------------------------------------------------------
// Pod-Bus Shared Identifiers (mongmang-v5-pod-bus.md)
// ---------------------------------------------------------------------------

export const HANOK_POD_ZONE_IDS = [
  'daecheongmaru',
  'sarangbang',
  'kitchen',
  'yard',
  'jangdok',
  'attic',
  'gate',
] as const;
export type HanokZoneId = (typeof HANOK_POD_ZONE_IDS)[number];

/** Optional legacy zone IDs from pre-pod HanokEstateScreen mapped safely to pod-bus IDs */
export type LegacyHanokZoneId = 'maru' | 'sarang' | 'jars' | 'pond';
export type AnyHanokZoneId = HanokZoneId | LegacyHanokZoneId;

export const HANOK_POD_WEATHER_IDS = ['clear', 'rain', 'snow', 'fog', 'wind'] as const;
export type HanokWeatherId = (typeof HANOK_POD_WEATHER_IDS)[number];

export const HANOK_POD_TIME_OF_DAY_IDS = ['morning', 'afternoon', 'evening', 'night'] as const;
export type HanokTimeOfDay = (typeof HANOK_POD_TIME_OF_DAY_IDS)[number];

export type HanokAudioChannel = 'master' | 'bgm' | 'weather' | 'sfx' | 'haptics';
export type HanokAudioEnvironment = 'indoor' | 'outdoor';
export type HanokAudioCodec = 'aac-lc';

export const HANOK_AUDIO_SPEC = {
  codec: 'aac-lc' as const,
  extension: '.m4a' as const,
  sampleRateHz: 48_000 as const,
  bitrateKbps: 96 as const,
  targetLufs: -16 as const,
  maxTruePeakDbtp: -1.5 as const,
} as const;

export const HANOK_AUDIO_SESSION_POLICY = {
  playsInSilentModeIOS: true,
  shouldPlayInBackground: true,
  interruptionMode: 'mixWithOthers' as const,
  allowsRecording: false,
  silentFallbackStrategy: 'visual_and_haptic' as const,
} as const;

// ---------------------------------------------------------------------------
// Room Acoustics & Outdoor Weather Attenuation (Indoor 0.35x / Outdoor 1.0x)
// ---------------------------------------------------------------------------

export const INDOOR_WEATHER_ATTENUATION = 0.35 as const;
export const OUTDOOR_WEATHER_ATTENUATION = 1.0 as const;

export interface HanokZoneAcousticProfile {
  readonly zoneId: HanokZoneId;
  readonly labelKo: string;
  readonly environment: HanokAudioEnvironment;
  readonly weatherAttenuation: number;
}

export const HANOK_ZONE_ACOUSTICS: Readonly<Record<HanokZoneId, HanokZoneAcousticProfile>> = {
  daecheongmaru: {
    zoneId: 'daecheongmaru',
    labelKo: '대청마루',
    environment: 'indoor',
    weatherAttenuation: INDOOR_WEATHER_ATTENUATION,
  },
  sarangbang: {
    zoneId: 'sarangbang',
    labelKo: '사랑방',
    environment: 'indoor',
    weatherAttenuation: INDOOR_WEATHER_ATTENUATION,
  },
  kitchen: {
    zoneId: 'kitchen',
    labelKo: '부엌',
    environment: 'indoor',
    weatherAttenuation: INDOOR_WEATHER_ATTENUATION,
  },
  attic: {
    zoneId: 'attic',
    labelKo: '다락방',
    environment: 'indoor',
    weatherAttenuation: INDOOR_WEATHER_ATTENUATION,
  },
  yard: {
    zoneId: 'yard',
    labelKo: '앞마당',
    environment: 'outdoor',
    weatherAttenuation: OUTDOOR_WEATHER_ATTENUATION,
  },
  jangdok: {
    zoneId: 'jangdok',
    labelKo: '장독대',
    environment: 'outdoor',
    weatherAttenuation: OUTDOOR_WEATHER_ATTENUATION,
  },
  gate: {
    zoneId: 'gate',
    labelKo: '대문',
    environment: 'outdoor',
    weatherAttenuation: OUTDOOR_WEATHER_ATTENUATION,
  },
} as const;

const LEGACY_ZONE_ALIAS_MAP: Readonly<Record<LegacyHanokZoneId, HanokZoneId>> = {
  maru: 'daecheongmaru',
  sarang: 'sarangbang',
  jars: 'jangdok',
  pond: 'yard',
};

export function normalizeHanokZoneId(zone: AnyHanokZoneId): HanokZoneId {
  if (zone in HANOK_ZONE_ACOUSTICS) {
    return zone as HanokZoneId;
  }
  return LEGACY_ZONE_ALIAS_MAP[zone as LegacyHanokZoneId] ?? 'daecheongmaru';
}

export function computeZoneWeatherAttenuation(zone: AnyHanokZoneId): number {
  const normalized = normalizeHanokZoneId(zone);
  return HANOK_ZONE_ACOUSTICS[normalized].weatherAttenuation;
}

// ---------------------------------------------------------------------------
// CC0 12-Foley Registry (5 Weather Channels + 7 Spatial/Tactile Channels)
// ---------------------------------------------------------------------------

export type HanokWeatherFoleyId =
  | 'weather_clear_chime'
  | 'weather_rain_eaves'
  | 'weather_snow_hearth'
  | 'weather_fog_kettle'
  | 'weather_wind_bamboo';

export type HanokSpatialTactileFoleyId =
  | 'tactile_wool_pat'
  | 'tactile_gentle_purr'
  | 'tactile_wood_comb'
  | 'tactile_soft_nibble'
  | 'spatial_door_slide'
  | 'spatial_ceramic_tea'
  | 'spatial_pond_jar';

export type HanokFoleyChannelId = HanokWeatherFoleyId | HanokSpatialTactileFoleyId;

export interface HanokFoleyChannelSpec {
  readonly id: HanokFoleyChannelId;
  readonly category: 'weather' | 'spatial_tactile';
  readonly weatherId: HanokWeatherId | null;
  readonly labelKo: string;
  readonly fileName: `${string}.m4a`;
  readonly assetRelativePath: `assets/sounds/${string}.m4a`;
  readonly codec: HanokAudioCodec;
  readonly sampleRateHz: typeof HANOK_AUDIO_SPEC.sampleRateHz;
  readonly targetLufs: typeof HANOK_AUDIO_SPEC.targetLufs;
  readonly truePeakDbtp: number;
  readonly license: 'CC0 1.0 Universal' | 'Public Domain';
  readonly loop: boolean;
  readonly defaultVolume: number;
  readonly spatialized: boolean;
}

export const HANOK_WEATHER_FOLEY_5: readonly HanokFoleyChannelSpec[] = [
  {
    id: 'weather_clear_chime',
    category: 'weather',
    weatherId: 'clear',
    labelKo: '맑은 처마 풍경',
    fileName: 'asmr_eaves_chime.m4a',
    assetRelativePath: 'assets/sounds/asmr/asmr_eaves_chime.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -2.4,
    license: 'CC0 1.0 Universal',
    loop: true,
    defaultVolume: 0.62,
    spatialized: true,
  },
  {
    id: 'weather_rain_eaves',
    category: 'weather',
    weatherId: 'rain',
    labelKo: '처마 끝 빗소리',
    fileName: 'asmr_eaves_rain.m4a',
    assetRelativePath: 'assets/sounds/asmr/asmr_eaves_rain.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -2.1,
    license: 'CC0 1.0 Universal',
    loop: true,
    defaultVolume: 0.74,
    spatialized: true,
  },
  {
    id: 'weather_snow_hearth',
    category: 'weather',
    weatherId: 'snow',
    labelKo: '눈 내리는 날 아궁이 불꽃',
    fileName: 'firewood_crackle_loop.m4a',
    assetRelativePath: 'assets/sounds/v5/firewood_crackle_loop.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -2.2,
    license: 'CC0 1.0 Universal',
    loop: true,
    defaultVolume: 0.58,
    spatialized: true,
  },
  {
    id: 'weather_fog_kettle',
    category: 'weather',
    weatherId: 'fog',
    labelKo: '안개 아침 주전자 김',
    fileName: 'asmr_kettle_tea.m4a',
    assetRelativePath: 'assets/sounds/asmr/asmr_kettle_tea.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -2.2,
    license: 'Public Domain',
    loop: true,
    defaultVolume: 0.56,
    spatialized: true,
  },
  {
    id: 'weather_wind_bamboo',
    category: 'weather',
    weatherId: 'wind',
    labelKo: '뒤뜰 대나무 바람',
    fileName: 'asmr_bamboo_wind.m4a',
    assetRelativePath: 'assets/sounds/asmr/asmr_bamboo_wind.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -2.5,
    license: 'CC0 1.0 Universal',
    loop: true,
    defaultVolume: 0.66,
    spatialized: true,
  },
] as const;

export const HANOK_SPATIAL_TACTILE_FOLEY_7: readonly HanokFoleyChannelSpec[] = [
  {
    id: 'tactile_wool_pat',
    category: 'spatial_tactile',
    weatherId: null,
    labelKo: '보송한 털 쓰다듬기',
    fileName: 'soft_wool_pat.m4a',
    assetRelativePath: 'assets/sounds/v5/soft_wool_pat.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -1.8,
    license: 'CC0 1.0 Universal',
    loop: false,
    defaultVolume: 0.7,
    spatialized: false,
  },
  {
    id: 'tactile_gentle_purr',
    category: 'spatial_tactile',
    weatherId: null,
    labelKo: '몽망이 고롱고롱 숨소리',
    fileName: 'gentle_purr_loop.m4a',
    assetRelativePath: 'assets/sounds/v5/gentle_purr_loop.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -2.9,
    license: 'Public Domain',
    loop: true,
    defaultVolume: 0.45,
    spatialized: false,
  },
  {
    id: 'tactile_wood_comb',
    category: 'spatial_tactile',
    weatherId: null,
    labelKo: '참빗 빗질 소리',
    fileName: 'wood_comb_brush.m4a',
    assetRelativePath: 'assets/sounds/v5/wood_comb_brush.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -3.8,
    license: 'CC0 1.0 Universal',
    loop: false,
    defaultVolume: 0.65,
    spatialized: false,
  },
  {
    id: 'tactile_soft_nibble',
    category: 'spatial_tactile',
    weatherId: null,
    labelKo: '간식 오물오물',
    fileName: 'soft_nibble.m4a',
    assetRelativePath: 'assets/sounds/v5/soft_nibble.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -2.8,
    license: 'CC0 1.0 Universal',
    loop: false,
    defaultVolume: 0.72,
    spatialized: false,
  },
  {
    id: 'spatial_door_slide',
    category: 'spatial_tactile',
    weatherId: null,
    labelKo: '한옥 미닫이문 여닫기',
    fileName: 'wood_door_slide.m4a',
    assetRelativePath: 'assets/sounds/v5/wood_door_slide.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -2.6,
    license: 'CC0 1.0 Universal',
    loop: false,
    defaultVolume: 0.74,
    spatialized: true,
  },
  {
    id: 'spatial_ceramic_tea',
    category: 'spatial_tactile',
    weatherId: null,
    labelKo: '찻잔과 다기 부딪힘',
    fileName: 'ceramic_clink.m4a',
    assetRelativePath: 'assets/sounds/v5/ceramic_clink.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -3.0,
    license: 'CC0 1.0 Universal',
    loop: false,
    defaultVolume: 0.68,
    spatialized: true,
  },
  {
    id: 'spatial_pond_jar',
    category: 'spatial_tactile',
    weatherId: null,
    labelKo: '연못 물방울과 장독대 울림',
    fileName: 'pond_ripple_plop.m4a',
    assetRelativePath: 'assets/sounds/v5/pond_ripple_plop.m4a',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    targetLufs: HANOK_AUDIO_SPEC.targetLufs,
    truePeakDbtp: -1.7,
    license: 'CC0 1.0 Universal',
    loop: false,
    defaultVolume: 0.66,
    spatialized: true,
  },
] as const;

export const HANOK_FOLEY_12_REGISTRY: readonly HanokFoleyChannelSpec[] = [
  ...HANOK_WEATHER_FOLEY_5,
  ...HANOK_SPATIAL_TACTILE_FOLEY_7,
] as const;

const FOLEY_BY_ID: Readonly<Record<HanokFoleyChannelId, HanokFoleyChannelSpec>> = Object.fromEntries(
  HANOK_FOLEY_12_REGISTRY.map((slot) => [slot.id, slot]),
) as Readonly<Record<HanokFoleyChannelId, HanokFoleyChannelSpec>>;

const WEATHER_FOLEY_BY_WEATHER: Readonly<Record<HanokWeatherId, HanokFoleyChannelSpec>> = Object.fromEntries(
  HANOK_WEATHER_FOLEY_5.map((slot) => [slot.weatherId!, slot]),
) as Readonly<Record<HanokWeatherId, HanokFoleyChannelSpec>>;

// ---------------------------------------------------------------------------
// 6 Hanok BGM Registry (3 Free Bundled + 3 Season Pass On-Demand)
// ---------------------------------------------------------------------------

export const HANOK_BGM_FREE_IDS = [
  'bgm_01_daecheong_morning',
  'bgm_02_eaves_rain_tea',
  'bgm_03_sarangbang_focus',
] as const;

export const HANOK_BGM_SEASON_PASS_IDS = [
  'bgm_04_agungi_winter_hearth',
  'bgm_05_backyard_bamboo',
  'bgm_06_moonlight_feast',
] as const;

export const HANOK_BGM_6_IDS = [
  ...HANOK_BGM_FREE_IDS,
  ...HANOK_BGM_SEASON_PASS_IDS,
] as const;

export type HanokBgmFreeId = (typeof HANOK_BGM_FREE_IDS)[number];
export type HanokBgmSeasonPassId = (typeof HANOK_BGM_SEASON_PASS_IDS)[number];
export type HanokBgmTrackId = (typeof HANOK_BGM_6_IDS)[number];

export interface HanokBgmTrackMetadata {
  readonly id: HanokBgmTrackId;
  readonly index: 1 | 2 | 3 | 4 | 5 | 6;
  readonly titleKo: string;
  readonly fileName: `${HanokBgmTrackId}.m4a`;
  readonly tier: 'free' | 'season_pass';
  readonly delivery: 'bundled' | 'cdn_on_demand';
  readonly codec: HanokAudioCodec;
  readonly sampleRateHz: typeof HANOK_AUDIO_SPEC.sampleRateHz;
  readonly integratedLufs: number;
  readonly truePeakDbtp: number;
  readonly defaultVolume: number;
  readonly recommendedTimeOfDay: HanokTimeOfDay;
  readonly recommendedZone: HanokZoneId;
}

export const HANOK_BGM_6_REGISTRY: readonly HanokBgmTrackMetadata[] = [
  {
    id: 'bgm_01_daecheong_morning',
    index: 1,
    titleKo: '대청마루 아침 햇살',
    fileName: 'bgm_01_daecheong_morning.m4a',
    tier: 'free',
    delivery: 'bundled',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    integratedLufs: -15.88,
    truePeakDbtp: -2.27,
    defaultVolume: 0.72,
    recommendedTimeOfDay: 'morning',
    recommendedZone: 'daecheongmaru',
  },
  {
    id: 'bgm_02_eaves_rain_tea',
    index: 2,
    titleKo: '처마 끝 빗소리와 유자차',
    fileName: 'bgm_02_eaves_rain_tea.m4a',
    tier: 'free',
    delivery: 'bundled',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    integratedLufs: -15.89,
    truePeakDbtp: -2.36,
    defaultVolume: 0.72,
    recommendedTimeOfDay: 'afternoon',
    recommendedZone: 'kitchen',
  },
  {
    id: 'bgm_03_sarangbang_focus',
    index: 3,
    titleKo: '사랑방 등불 집중 시간',
    fileName: 'bgm_03_sarangbang_focus.m4a',
    tier: 'free',
    delivery: 'bundled',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    integratedLufs: -16.07,
    truePeakDbtp: -1.82,
    defaultVolume: 0.7,
    recommendedTimeOfDay: 'evening',
    recommendedZone: 'sarangbang',
  },
  {
    id: 'bgm_04_agungi_winter_hearth',
    index: 4,
    titleKo: '겨울 아궁이 온돌 밤',
    fileName: 'bgm_04_agungi_winter_hearth.m4a',
    tier: 'season_pass',
    delivery: 'cdn_on_demand',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    integratedLufs: -15.98,
    truePeakDbtp: -2.13,
    defaultVolume: 0.72,
    recommendedTimeOfDay: 'night',
    recommendedZone: 'sarangbang',
  },
  {
    id: 'bgm_05_backyard_bamboo',
    index: 5,
    titleKo: '뒤뜰 대나무 바람과 연못',
    fileName: 'bgm_05_backyard_bamboo.m4a',
    tier: 'season_pass',
    delivery: 'cdn_on_demand',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    integratedLufs: -16.03,
    truePeakDbtp: -2.31,
    defaultVolume: 0.72,
    recommendedTimeOfDay: 'afternoon',
    recommendedZone: 'yard',
  },
  {
    id: 'bgm_06_moonlight_feast',
    index: 6,
    titleKo: '달빛 한옥의 밤',
    fileName: 'bgm_06_moonlight_feast.m4a',
    tier: 'season_pass',
    delivery: 'cdn_on_demand',
    codec: HANOK_AUDIO_SPEC.codec,
    sampleRateHz: HANOK_AUDIO_SPEC.sampleRateHz,
    integratedLufs: -16.0,
    truePeakDbtp: -2.03,
    defaultVolume: 0.72,
    recommendedTimeOfDay: 'night',
    recommendedZone: 'yard',
  },
] as const;

const BGM_BY_ID: Readonly<Record<HanokBgmTrackId, HanokBgmTrackMetadata>> = Object.fromEntries(
  HANOK_BGM_6_REGISTRY.map((track) => [track.id, track]),
) as Readonly<Record<HanokBgmTrackId, HanokBgmTrackMetadata>>;

// ---------------------------------------------------------------------------
// Forbidden Synth WAV Guard (0 banned legacy WAVs allowed)
// ---------------------------------------------------------------------------

const SYNTH_WAV_EXT_RE = /\.(wav|wave)(?:$|[?#])/i;
const SYNTH_DATA_URI_RE = /^data:audio\/(?:x-)?wav/i;
const SYNTH_PATTERN_RE = /(?:^|[/._-])(synth|oscillator|sine_beep|square_beep|tone_gen)(?:$|[/._-])/i;

export interface AudioAssetGuardResult {
  readonly allowed: boolean;
  readonly reason: string | null;
}

/**
 * Guards every audio source path or identifier against forbidden synthesized WAV files
 * and unapproved legacy synth patterns.
 */
export function inspectAudioSourceForBannedSynth(
  sourceIdOrPath: string,
  extraBannedIds?: readonly string[],
): AudioAssetGuardResult {
  const trimmed = sourceIdOrPath.trim();
  if (!trimmed) {
    return { allowed: false, reason: 'empty_audio_source' };
  }
  if (SYNTH_WAV_EXT_RE.test(trimmed) || SYNTH_DATA_URI_RE.test(trimmed)) {
    return { allowed: false, reason: 'banned_wav_format' };
  }
  if (SYNTH_PATTERN_RE.test(trimmed)) {
    return { allowed: false, reason: 'banned_synth_pattern' };
  }
  if (extraBannedIds && extraBannedIds.length > 0) {
    const normalized = trimmed.toLowerCase();
    for (const banned of extraBannedIds) {
      if (banned && normalized.includes(banned.toLowerCase())) {
        return { allowed: false, reason: 'banned_legacy_id' };
      }
    }
  }
  return { allowed: true, reason: null };
}

/** Validates the entire 12-foley + 6-BGM registry for 0 banned synth WAVs and valid audio specs. */
export function validateHanokAudioRegistry(extraBannedIds?: readonly string[]): {
  readonly valid: boolean;
  readonly violations: readonly string[];
  readonly foleyCount: number;
  readonly weatherFoleyCount: number;
  readonly spatialTactileFoleyCount: number;
  readonly bgmCount: number;
  readonly freeBgmCount: number;
  readonly seasonPassBgmCount: number;
} {
  const violations: string[] = [];

  for (const foley of HANOK_FOLEY_12_REGISTRY) {
    const g1 = inspectAudioSourceForBannedSynth(foley.fileName, extraBannedIds);
    const g2 = inspectAudioSourceForBannedSynth(foley.assetRelativePath, extraBannedIds);
    if (!g1.allowed) violations.push(`foley:${foley.id}:${g1.reason}`);
    if (!g2.allowed) violations.push(`foley_path:${foley.id}:${g2.reason}`);
    if (!foley.fileName.endsWith('.m4a')) violations.push(`foley_ext:${foley.id}`);
    if (foley.truePeakDbtp > HANOK_AUDIO_SPEC.maxTruePeakDbtp) {
      violations.push(`foley_tp:${foley.id}`);
    }
  }

  for (const bgm of HANOK_BGM_6_REGISTRY) {
    const g = inspectAudioSourceForBannedSynth(bgm.fileName, extraBannedIds);
    if (!g.allowed) violations.push(`bgm:${bgm.id}:${g.reason}`);
    if (!bgm.fileName.endsWith('.m4a')) violations.push(`bgm_ext:${bgm.id}`);
    if (bgm.truePeakDbtp > HANOK_AUDIO_SPEC.maxTruePeakDbtp) {
      violations.push(`bgm_tp:${bgm.id}`);
    }
  }

  const freeBgmCount = HANOK_BGM_6_REGISTRY.filter((t) => t.tier === 'free').length;
  const seasonPassBgmCount = HANOK_BGM_6_REGISTRY.filter((t) => t.tier === 'season_pass').length;

  return {
    valid: violations.length === 0,
    violations,
    foleyCount: HANOK_FOLEY_12_REGISTRY.length,
    weatherFoleyCount: HANOK_WEATHER_FOLEY_5.length,
    spatialTactileFoleyCount: HANOK_SPATIAL_TACTILE_FOLEY_7.length,
    bgmCount: HANOK_BGM_6_REGISTRY.length,
    freeBgmCount,
    seasonPassBgmCount,
  };
}

// ---------------------------------------------------------------------------
// Equal-Power Crossfade Math (`computeCrossfadeGains`, 800ms ~ 1500ms)
// ---------------------------------------------------------------------------

export const MIN_CROSSFADE_MS = 800 as const;
export const DEFAULT_CROSSFADE_MS = 1200 as const;
export const MAX_CROSSFADE_MS = 1500 as const;

export interface CrossfadeGains {
  /** Normalized progress in [0, 1] */
  readonly progress: number;
  /** Outgoing track linear gain: cos(progress * PI / 2) */
  readonly outgoingGain: number;
  /** Incoming track linear gain: sin(progress * PI / 2) */
  readonly incomingGain: number;
  /** Constant power sum: outgoingGain^2 + incomingGain^2 === 1.0 */
  readonly powerSum: number;
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/** Clamps crossfade duration strictly into [800ms, 1500ms] to guarantee smooth transitions without cuts. */
export function clampCrossfadeDurationMs(durationMs?: number): number {
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs)) {
    return DEFAULT_CROSSFADE_MS;
  }
  return Math.round(Math.max(MIN_CROSSFADE_MS, Math.min(MAX_CROSSFADE_MS, durationMs)));
}

/**
 * Computes equal-power crossfade gains using the trigonometric sine/cosine law:
 *   outgoing = cos(t * pi/2), incoming = sin(t * pi/2)
 *   outgoing^2 + incoming^2 = 1.0 for every t in [0, 1] (zero loudness dip, 0% abrupt cut).
 */
export function computeCrossfadeGains(progress: number): CrossfadeGains {
  const clamped = clampUnit(progress);
  if (clamped === 0) {
    return { progress: 0, outgoingGain: 1, incomingGain: 0, powerSum: 1 };
  }
  if (clamped === 1) {
    return { progress: 1, outgoingGain: 0, incomingGain: 1, powerSum: 1 };
  }
  const theta = clamped * (Math.PI / 2);
  const outgoingGain = Math.cos(theta);
  const incomingGain = Math.sin(theta);
  const powerSum = outgoingGain * outgoingGain + incomingGain * incomingGain;
  return {
    progress: clamped,
    outgoingGain,
    incomingGain,
    powerSum,
  };
}

export interface CrossfadeEnvelopeFrame {
  readonly elapsedMs: number;
  readonly progress: number;
  readonly outgoingGain: number;
  readonly incomingGain: number;
  readonly powerSum: number;
}

/** Samples discrete frames across a crossfade window [800ms..1500ms] for schedulers or verification. */
export function sampleCrossfadeEnvelope(
  durationMs: number = DEFAULT_CROSSFADE_MS,
  stepMs = 100,
): readonly CrossfadeEnvelopeFrame[] {
  const clampedDuration = clampCrossfadeDurationMs(durationMs);
  const safeStep = Math.max(16, Math.round(stepMs));
  const frames: CrossfadeEnvelopeFrame[] = [];
  for (let elapsed = 0; elapsed < clampedDuration; elapsed += safeStep) {
    const gains = computeCrossfadeGains(elapsed / clampedDuration);
    frames.push({ elapsedMs: elapsed, ...gains });
  }
  const endGains = computeCrossfadeGains(1);
  frames.push({ elapsedMs: clampedDuration, ...endGains });
  return frames;
}

// ---------------------------------------------------------------------------
// Multi-Channel Hanok Crossfade Mixer Engine
// ---------------------------------------------------------------------------

export interface HanokAudioPlayerHandle {
  setVolume: (volume: number) => void;
  pause?: () => void;
  resume?: () => void;
  dispose: () => void;
}

export interface HanokAudioBackend {
  configureAudioSession?: () => Promise<boolean> | boolean;
  createPlayer: (request: {
    readonly kind: 'bgm' | 'weather' | 'foley';
    readonly id: string;
    readonly fileName: string;
    readonly loop: boolean;
    readonly volume: number;
  }) => HanokAudioPlayerHandle | null;
  onSilentFallback?: (reason: string) => void;
}

export type HanokMixerLifecycleState =
  | 'running'
  | 'interrupted'
  | 'background_paused'
  | 'silent_fallback'
  | 'disposed';

export type HanokInterruptionReason = 'phone_call' | 'system_alarm' | 'route_change' | 'other';
export type HanokAppState = 'active' | 'background' | 'inactive';

export interface HanokMixerChannelState {
  readonly volume: number;
  readonly muted: boolean;
}

export interface HanokCrossfadeMixerState {
  readonly zone: HanokZoneId;
  readonly zoneEnvironment: HanokAudioEnvironment;
  readonly currentWeatherAttenuation: number;
  readonly targetWeatherAttenuation: number;
  readonly activeBgmId: HanokBgmTrackId | null;
  readonly outgoingBgmId: HanokBgmTrackId | null;
  readonly bgmCrossfadeProgress: number;
  readonly activeWeatherIds: readonly HanokWeatherId[];
  readonly channels: Readonly<Record<HanokAudioChannel, HanokMixerChannelState>>;
  readonly lifecycleState: HanokMixerLifecycleState;
  readonly isSilentFallbackActive: boolean;
  readonly lastInterruptionReason: HanokInterruptionReason | null;
  readonly keepBackgroundPlayback: boolean;
}

export interface HanokCrossfadeMixerOptions {
  readonly initialZone?: AnyHanokZoneId;
  readonly keepBackgroundPlayback?: boolean;
  readonly respectsHardwareSilentSwitch?: boolean;
  readonly extraBannedIds?: readonly string[];
  readonly backend?: HanokAudioBackend;
}

interface ActiveBgmDeck {
  readonly trackId: HanokBgmTrackId;
  readonly baseVolume: number;
  readonly handle: HanokAudioPlayerHandle;
}

interface BgmCrossfadeJob {
  readonly outgoing: ActiveBgmDeck;
  readonly durationMs: number;
  elapsedMs: number;
}

interface ActiveWeatherDeck {
  readonly weatherId: HanokWeatherId;
  readonly foleyId: HanokWeatherFoleyId;
  readonly baseVolume: number;
  readonly handle: HanokAudioPlayerHandle;
}

interface ZoneAttenuationRamp {
  readonly from: number;
  readonly to: number;
  readonly durationMs: number;
  elapsedMs: number;
}

interface ResumeRamp {
  readonly durationMs: number;
  elapsedMs: number;
}

interface InterruptedSnapshot {
  readonly bgmTrackId: HanokBgmTrackId | null;
  readonly weatherIds: readonly HanokWeatherId[];
}

export interface HanokCrossfadeMixer {
  getState: () => HanokCrossfadeMixerState;
  subscribe: (listener: (state: HanokCrossfadeMixerState) => void) => () => void;
  setZone: (zone: AnyHanokZoneId, transitionMs?: number) => void;
  playBgm: (
    trackId: HanokBgmTrackId,
    opts?: { readonly crossfadeMs?: number; readonly hasSeasonPass?: boolean; readonly volume?: number },
  ) => Promise<boolean>;
  stopBgm: () => boolean;
  setActiveWeather: (weatherId: HanokWeatherId, opts?: { readonly volume?: number }) => Promise<boolean>;
  toggleWeatherChannel: (
    weatherId: HanokWeatherId,
    enabled: boolean,
    opts?: { readonly volume?: number },
  ) => Promise<boolean>;
  triggerSpatialFoley: (
    foleyId: HanokSpatialTactileFoleyId,
    opts?: { readonly volume?: number },
  ) => Promise<boolean>;
  setChannelVolume: (channel: HanokAudioChannel, volume: number) => void;
  setChannelMuted: (channel: HanokAudioChannel, muted: boolean) => void;
  handleInterruptionBegin: (reason?: HanokInterruptionReason) => void;
  handleInterruptionEnd: (opts?: { readonly shouldResume?: boolean; readonly fadeInMs?: number }) => Promise<boolean>;
  handleAppStateChange: (nextState: HanokAppState) => Promise<void>;
  setHardwareSilentMode: (isHardwareSilent: boolean) => void;
  advanceTime: (deltaMs: number) => void;
  dispose: () => void;
}

function createNoopPlayer(): HanokAudioPlayerHandle {
  return {
    setVolume: () => undefined,
    pause: () => undefined,
    resume: () => undefined,
    dispose: () => undefined,
  };
}

const DEFAULT_NOOP_BACKEND: HanokAudioBackend = {
  configureAudioSession: () => true,
  createPlayer: () => createNoopPlayer(),
};

function safeDisposeHandle(handle: HanokAudioPlayerHandle | null | undefined): void {
  if (!handle) return;
  try {
    handle.setVolume(0);
    handle.pause?.();
  } catch {
    // ignore pause errors
  }
  try {
    handle.dispose();
  } catch {
    // ignore disposal errors
  }
}

export function createHanokCrossfadeMixer(
  options: HanokCrossfadeMixerOptions = {},
): HanokCrossfadeMixer {
  const backend = options.backend ?? DEFAULT_NOOP_BACKEND;
  const keepBackgroundPlayback = options.keepBackgroundPlayback ?? true;
  const respectsHardwareSilentSwitch = options.respectsHardwareSilentSwitch ?? false;
  const extraBannedIds = options.extraBannedIds;

  let zone: HanokZoneId = normalizeHanokZoneId(options.initialZone ?? 'daecheongmaru');
  let currentWeatherAttenuation = computeZoneWeatherAttenuation(zone);
  let targetWeatherAttenuation = currentWeatherAttenuation;
  let zoneRamp: ZoneAttenuationRamp | null = null;

  let activeBgm: ActiveBgmDeck | null = null;
  let crossfadeJob: BgmCrossfadeJob | null = null;
  const activeWeathers = new Map<HanokWeatherId, ActiveWeatherDeck>();
  const activeLoopFoleys = new Map<HanokSpatialTactileFoleyId, HanokAudioPlayerHandle>();

  let lifecycleState: HanokMixerLifecycleState = 'running';
  let isSilentFallbackActive = false;
  let hardwareSilent = false;
  let lastInterruptionReason: HanokInterruptionReason | null = null;
  let interruptedSnapshot: InterruptedSnapshot | null = null;
  let resumeRamp: ResumeRamp | null = null;
  let disposed = false;

  const channels: Record<HanokAudioChannel, HanokMixerChannelState> = {
    master: { volume: 1.0, muted: false },
    bgm: { volume: 0.75, muted: false },
    weather: { volume: 0.65, muted: false },
    sfx: { volume: 0.8, muted: false },
    haptics: { volume: 1.0, muted: false },
  };

  const listeners = new Set<(state: HanokCrossfadeMixerState) => void>();

  function getResumeRampMultiplier(): number {
    if (!resumeRamp || resumeRamp.durationMs <= 0) return 1;
    const progress = clampUnit(resumeRamp.elapsedMs / resumeRamp.durationMs);
    return computeCrossfadeGains(progress).incomingGain;
  }

  function isAudioOutputSuppressed(): boolean {
    if (disposed) return true;
    if (lifecycleState === 'interrupted' || lifecycleState === 'background_paused') return true;
    if (isSilentFallbackActive) return true;
    if (respectsHardwareSilentSwitch && hardwareSilent) return true;
    if (channels.master.muted) return true;
    return false;
  }

  function computeBgmBaseGain(baseVolume: number): number {
    if (isAudioOutputSuppressed() || channels.bgm.muted) return 0;
    return clampUnit(baseVolume * channels.bgm.volume * channels.master.volume * getResumeRampMultiplier());
  }

  function computeWeatherEffectiveGain(baseVolume: number): number {
    if (isAudioOutputSuppressed() || channels.weather.muted) return 0;
    return clampUnit(
      baseVolume *
        channels.weather.volume *
        channels.master.volume *
        currentWeatherAttenuation *
        getResumeRampMultiplier(),
    );
  }

  function computeSfxEffectiveGain(baseVolume: number): number {
    if (isAudioOutputSuppressed() || channels.sfx.muted) return 0;
    return clampUnit(baseVolume * channels.sfx.volume * channels.master.volume);
  }

  function syncAllGains(): void {
    if (activeBgm) {
      const targetGain = computeBgmBaseGain(activeBgm.baseVolume);
      if (crossfadeJob) {
        const progress = clampUnit(crossfadeJob.elapsedMs / crossfadeJob.durationMs);
        const gains = computeCrossfadeGains(progress);
        const outgoingBase = computeBgmBaseGain(crossfadeJob.outgoing.baseVolume);
        try {
          activeBgm.handle.setVolume(clampUnit(targetGain * gains.incomingGain));
        } catch {
          // ignore
        }
        try {
          crossfadeJob.outgoing.handle.setVolume(clampUnit(outgoingBase * gains.outgoingGain));
        } catch {
          // ignore
        }
      } else {
        try {
          activeBgm.handle.setVolume(targetGain);
        } catch {
          // ignore
        }
      }
    }

    for (const deck of activeWeathers.values()) {
      const vol = computeWeatherEffectiveGain(deck.baseVolume);
      try {
        deck.handle.setVolume(vol);
      } catch {
        // ignore
      }
    }
  }

  function getState(): HanokCrossfadeMixerState {
    const profile = HANOK_ZONE_ACOUSTICS[zone];
    return {
      zone,
      zoneEnvironment: profile.environment,
      currentWeatherAttenuation,
      targetWeatherAttenuation,
      activeBgmId: activeBgm?.trackId ?? null,
      outgoingBgmId: crossfadeJob?.outgoing.trackId ?? null,
      bgmCrossfadeProgress: crossfadeJob
        ? clampUnit(crossfadeJob.elapsedMs / crossfadeJob.durationMs)
        : 1,
      activeWeatherIds: [...activeWeathers.keys()],
      channels: {
        master: { ...channels.master },
        bgm: { ...channels.bgm },
        weather: { ...channels.weather },
        sfx: { ...channels.sfx },
        haptics: { ...channels.haptics },
      },
      lifecycleState,
      isSilentFallbackActive,
      lastInterruptionReason,
      keepBackgroundPlayback,
    };
  }

  function emit(): void {
    const snap = getState();
    for (const listener of listeners) {
      try {
        listener(snap);
      } catch {
        // isolate subscriber errors
      }
    }
  }

  function enterSilentFallback(reason: string): void {
    isSilentFallbackActive = true;
    if (!disposed) {
      lifecycleState = 'silent_fallback';
    }
    syncAllGains();
    try {
      backend.onSilentFallback?.(reason);
    } catch {
      // ignore callback error
    }
    emit();
  }

  async function ensureAudioSession(): Promise<boolean> {
    if (disposed) return false;
    if (respectsHardwareSilentSwitch && hardwareSilent) {
      enterSilentFallback('hardware_silent_switch');
      return false;
    }
    if (!backend.configureAudioSession) return true;
    try {
      const ok = await backend.configureAudioSession();
      if (!ok) {
        enterSilentFallback('audio_session_unavailable');
        return false;
      }
      if (isSilentFallbackActive && !(respectsHardwareSilentSwitch && hardwareSilent)) {
        isSilentFallbackActive = false;
        if (lifecycleState === 'silent_fallback') {
          lifecycleState = 'running';
        }
      }
      return true;
    } catch {
      enterSilentFallback('audio_session_error');
      return false;
    }
  }

  function createSafePlayer(request: {
    readonly kind: 'bgm' | 'weather' | 'foley';
    readonly id: string;
    readonly fileName: string;
    readonly loop: boolean;
    readonly volume: number;
  }): HanokAudioPlayerHandle | null {
    const guard = inspectAudioSourceForBannedSynth(request.fileName, extraBannedIds);
    if (!guard.allowed) {
      throw new Error(`Blocked banned audio asset (${guard.reason}): ${request.fileName}`);
    }
    try {
      const handle = backend.createPlayer(request);
      if (!handle) {
        enterSilentFallback(`player_null:${request.id}`);
        return null;
      }
      return handle;
    } catch {
      enterSilentFallback(`player_error:${request.id}`);
      return null;
    }
  }

  function setZone(nextZoneInput: AnyHanokZoneId, transitionMs = 0): void {
    if (disposed) return;
    const nextZone = normalizeHanokZoneId(nextZoneInput);
    const nextTarget = computeZoneWeatherAttenuation(nextZone);
    zone = nextZone;
    targetWeatherAttenuation = nextTarget;

    if (transitionMs <= 0 || Math.abs(currentWeatherAttenuation - nextTarget) < 0.0001) {
      zoneRamp = null;
      currentWeatherAttenuation = nextTarget;
    } else {
      zoneRamp = {
        from: currentWeatherAttenuation,
        to: nextTarget,
        durationMs: Math.max(16, Math.round(transitionMs)),
        elapsedMs: 0,
      };
    }
    syncAllGains();
    emit();
  }

  async function playBgm(
    trackId: HanokBgmTrackId,
    opts?: { readonly crossfadeMs?: number; readonly hasSeasonPass?: boolean; readonly volume?: number },
  ): Promise<boolean> {
    if (disposed) return false;
    const spec = BGM_BY_ID[trackId];
    if (!spec) return false;
    if (spec.tier === 'season_pass' && !opts?.hasSeasonPass) {
      return false;
    }

    const guard = inspectAudioSourceForBannedSynth(spec.fileName, extraBannedIds);
    if (!guard.allowed) {
      return false;
    }

    const sessionReady = await ensureAudioSession();
    if (!sessionReady) return false;

    if (activeBgm && activeBgm.trackId === trackId) {
      syncAllGains();
      return true;
    }

    const baseVolume = clampUnit(opts?.volume ?? spec.defaultVolume);
    const shouldCrossfade = activeBgm !== null;
    const crossfadeMs = clampCrossfadeDurationMs(opts?.crossfadeMs);

    // If a previous crossfade is still in flight, cleanly dispose its outgoing deck first (0 leaks)
    if (crossfadeJob) {
      safeDisposeHandle(crossfadeJob.outgoing.handle);
      crossfadeJob = null;
    }

    const initialGain = shouldCrossfade ? 0 : computeBgmBaseGain(baseVolume);
    const handle = createSafePlayer({
      kind: 'bgm',
      id: spec.id,
      fileName: spec.fileName,
      loop: true,
      volume: initialGain,
    });
    if (!handle) return false;

    const previous = activeBgm;
    activeBgm = { trackId, baseVolume, handle };

    if (previous) {
      crossfadeJob = {
        outgoing: previous,
        durationMs: crossfadeMs,
        elapsedMs: 0,
      };
    }

    syncAllGains();
    emit();
    return true;
  }

  function stopBgm(): boolean {
    let stopped = false;
    if (crossfadeJob) {
      safeDisposeHandle(crossfadeJob.outgoing.handle);
      crossfadeJob = null;
      stopped = true;
    }
    if (activeBgm) {
      safeDisposeHandle(activeBgm.handle);
      activeBgm = null;
      stopped = true;
    }
    if (stopped) emit();
    return stopped;
  }

  async function toggleWeatherChannel(
    weatherId: HanokWeatherId,
    enabled: boolean,
    opts?: { readonly volume?: number },
  ): Promise<boolean> {
    if (disposed) return false;
    const spec = WEATHER_FOLEY_BY_WEATHER[weatherId];
    if (!spec) return false;

    if (!enabled) {
      const existing = activeWeathers.get(weatherId);
      if (!existing) return false;
      activeWeathers.delete(weatherId);
      safeDisposeHandle(existing.handle);
      emit();
      return true;
    }

    const sessionReady = await ensureAudioSession();
    if (!sessionReady) return false;

    const existing = activeWeathers.get(weatherId);
    if (existing) {
      safeDisposeHandle(existing.handle);
      activeWeathers.delete(weatherId);
    }

    const baseVolume = clampUnit(opts?.volume ?? spec.defaultVolume);
    const effectiveVolume = computeWeatherEffectiveGain(baseVolume);
    const handle = createSafePlayer({
      kind: 'weather',
      id: spec.id,
      fileName: spec.fileName,
      loop: true,
      volume: effectiveVolume,
    });
    if (!handle) return false;

    activeWeathers.set(weatherId, {
      weatherId,
      foleyId: spec.id as HanokWeatherFoleyId,
      baseVolume,
      handle,
    });
    syncAllGains();
    emit();
    return true;
  }

  async function setActiveWeather(
    weatherId: HanokWeatherId,
    opts?: { readonly volume?: number },
  ): Promise<boolean> {
    if (disposed) return false;
    for (const [id, deck] of activeWeathers.entries()) {
      if (id !== weatherId) {
        safeDisposeHandle(deck.handle);
        activeWeathers.delete(id);
      }
    }
    return toggleWeatherChannel(weatherId, true, opts);
  }

  async function triggerSpatialFoley(
    foleyId: HanokSpatialTactileFoleyId,
    opts?: { readonly volume?: number },
  ): Promise<boolean> {
    if (disposed) return false;
    const spec = FOLEY_BY_ID[foleyId];
    if (!spec || spec.category !== 'spatial_tactile') return false;

    if (channels.sfx.muted || channels.master.muted || isAudioOutputSuppressed()) {
      return false;
    }

    const sessionReady = await ensureAudioSession();
    if (!sessionReady) return false;

    const baseVolume = clampUnit(opts?.volume ?? spec.defaultVolume);
    const effectiveVolume = computeSfxEffectiveGain(baseVolume);

    if (spec.loop) {
      const prev = activeLoopFoleys.get(foleyId);
      if (prev) {
        safeDisposeHandle(prev);
        activeLoopFoleys.delete(foleyId);
      }
    }

    const handle = createSafePlayer({
      kind: 'foley',
      id: spec.id,
      fileName: spec.fileName,
      loop: spec.loop,
      volume: effectiveVolume,
    });
    if (!handle) return false;

    if (spec.loop) {
      activeLoopFoleys.set(foleyId, handle);
    }
    return true;
  }

  function setChannelVolume(channel: HanokAudioChannel, volume: number): void {
    if (disposed) return;
    channels[channel] = { ...channels[channel], volume: clampUnit(volume) };
    syncAllGains();
    emit();
  }

  function setChannelMuted(channel: HanokAudioChannel, muted: boolean): void {
    if (disposed) return;
    channels[channel] = { ...channels[channel], muted: Boolean(muted) };
    syncAllGains();
    emit();
  }

  function pauseAllActivePlayers(): void {
    if (activeBgm) {
      try {
        activeBgm.handle.setVolume(0);
        activeBgm.handle.pause?.();
      } catch {
        // ignore
      }
    }
    if (crossfadeJob) {
      safeDisposeHandle(crossfadeJob.outgoing.handle);
      crossfadeJob = null;
    }
    for (const deck of activeWeathers.values()) {
      try {
        deck.handle.setVolume(0);
        deck.handle.pause?.();
      } catch {
        // ignore
      }
    }
  }

  function resumeAllActivePlayers(): void {
    if (activeBgm) {
      try {
        activeBgm.handle.resume?.();
      } catch {
        // ignore
      }
    }
    for (const deck of activeWeathers.values()) {
      try {
        deck.handle.resume?.();
      } catch {
        // ignore
      }
    }
  }

  function handleInterruptionBegin(reason: HanokInterruptionReason = 'phone_call'): void {
    if (disposed) return;
    lastInterruptionReason = reason;
    interruptedSnapshot = {
      bgmTrackId: activeBgm?.trackId ?? null,
      weatherIds: [...activeWeathers.keys()],
    };
    lifecycleState = 'interrupted';
    resumeRamp = null;
    pauseAllActivePlayers();
    emit();
  }

  async function handleInterruptionEnd(opts?: {
    readonly shouldResume?: boolean;
    readonly fadeInMs?: number;
  }): Promise<boolean> {
    if (disposed) return false;
    const shouldResume = opts?.shouldResume ?? true;
    const snapshot = interruptedSnapshot;
    interruptedSnapshot = null;

    if (!shouldResume) {
      lifecycleState = 'running';
      emit();
      return false;
    }

    const sessionReady = await ensureAudioSession();
    if (!sessionReady) {
      return false;
    }

    lifecycleState = 'running';
    const fadeInMs = opts?.fadeInMs ?? MIN_CROSSFADE_MS;
    resumeRamp = fadeInMs > 0 ? { durationMs: fadeInMs, elapsedMs: 0 } : null;
    resumeAllActivePlayers();
    syncAllGains();
    emit();
    return Boolean(snapshot?.bgmTrackId || (snapshot?.weatherIds.length ?? 0) > 0 || activeBgm || activeWeathers.size > 0);
  }

  async function handleAppStateChange(nextState: HanokAppState): Promise<void> {
    if (disposed) return;
    if (nextState === 'background') {
      if (!keepBackgroundPlayback) {
        interruptedSnapshot = {
          bgmTrackId: activeBgm?.trackId ?? null,
          weatherIds: [...activeWeathers.keys()],
        };
        lifecycleState = 'background_paused';
        pauseAllActivePlayers();
        emit();
      }
      return;
    }

    if (nextState === 'active') {
      if (lifecycleState === 'background_paused' || lifecycleState === 'interrupted') {
        await handleInterruptionEnd({ shouldResume: true, fadeInMs: MIN_CROSSFADE_MS });
      } else {
        await ensureAudioSession();
        syncAllGains();
        emit();
      }
    }
  }

  function setHardwareSilentMode(isHardwareSilent: boolean): void {
    if (disposed) return;
    hardwareSilent = Boolean(isHardwareSilent);
    if (respectsHardwareSilentSwitch && hardwareSilent) {
      enterSilentFallback('hardware_silent_switch');
      return;
    }
    if (!hardwareSilent && isSilentFallbackActive) {
      isSilentFallbackActive = false;
      if (lifecycleState === 'silent_fallback') {
        lifecycleState = 'running';
      }
      syncAllGains();
      emit();
    }
  }

  function advanceTime(deltaMs: number): void {
    if (disposed || !Number.isFinite(deltaMs) || deltaMs <= 0) return;

    let changed = false;

    if (crossfadeJob) {
      crossfadeJob.elapsedMs += deltaMs;
      changed = true;
      if (crossfadeJob.elapsedMs >= crossfadeJob.durationMs) {
        const finished = crossfadeJob;
        crossfadeJob = null;
        safeDisposeHandle(finished.outgoing.handle);
      }
    }

    if (zoneRamp) {
      zoneRamp.elapsedMs += deltaMs;
      changed = true;
      const t = clampUnit(zoneRamp.elapsedMs / zoneRamp.durationMs);
      currentWeatherAttenuation = zoneRamp.from + (zoneRamp.to - zoneRamp.from) * t;
      if (t >= 1) {
        currentWeatherAttenuation = zoneRamp.to;
        zoneRamp = null;
      }
    }

    if (resumeRamp) {
      resumeRamp.elapsedMs += deltaMs;
      changed = true;
      if (resumeRamp.elapsedMs >= resumeRamp.durationMs) {
        resumeRamp = null;
      }
    }

    if (changed) {
      syncAllGains();
      emit();
    }
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    lifecycleState = 'disposed';
    if (crossfadeJob) {
      safeDisposeHandle(crossfadeJob.outgoing.handle);
      crossfadeJob = null;
    }
    if (activeBgm) {
      safeDisposeHandle(activeBgm.handle);
      activeBgm = null;
    }
    for (const deck of activeWeathers.values()) {
      safeDisposeHandle(deck.handle);
    }
    activeWeathers.clear();
    for (const handle of activeLoopFoleys.values()) {
      safeDisposeHandle(handle);
    }
    activeLoopFoleys.clear();
    listeners.clear();
  }

  return {
    getState,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setZone,
    playBgm,
    stopBgm,
    setActiveWeather,
    toggleWeatherChannel,
    triggerSpatialFoley,
    setChannelVolume,
    setChannelMuted,
    handleInterruptionBegin,
    handleInterruptionEnd,
    handleAppStateChange,
    setHardwareSilentMode,
    advanceTime,
    dispose,
  };
}
