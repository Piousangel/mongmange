// Phase 6 100% Offline Local JSON Backup & Fail-Closed Restore Engine.
// - Zero network calls, zero accounts, zero tracking.
// - Export: schemaVersion=1, app='mongmange', canonical JSON + deterministic FNV-1a checksum,
//   K3 109 + PII scrubbing on all text fields, hard export cap <= 128 KB.
// - Import/Restore: 100% fail-closed validation (size <= 256 KB, nesting depth <= 16, valid JSON,
//   no __proto__/constructor/prototype keys, schemaVersion=1, checksum match, safe timestamps,
//   strict enum/ID validation, 0ms sync K3 109 crisis blocking) with atomic no-op on any failure.
import { tIn, type Locale } from '../i18n';
import {
  ALL_OUTING_POSTCARDS,
  OUTING_DESTINATIONS,
  OUTING_DURATION_MS,
  isBojagiPropId,
  isOutingDestinationId,
  type ActiveOuting,
  type OutingArchive,
  type OutingDestinationId,
  type OutingPostcardId,
  type OutingSouvenirId,
} from './bojagiOuting';
import { getFriendVisitContent } from './friendVisits';
import { evaluateGrowthState, isGrowthBranchId, isGrowthStageId } from './growthBranching';
import {
  checkArchiveCrisis,
  isSafeArchiveEpochMs,
  isSafeDayKey,
  isValidArchiveDateKey,
  scrubArchiveTextPii,
} from './hanjiMemoryArchive';
import {
  isInkSealId,
  isSealCornerPosition,
  type InkSealId,
  type InkSealState,
  type PostcardCornerStamp,
} from './inkSeals';
import { MUNGSIL_VISITOR_IDS, isMungsilVisitorId, type MungsilVisitorId } from './mungsilCast';
import {
  NIGHT_GRIND_MAX_STROKES,
  NIGHT_RITUAL_HISTORY_LIMIT,
  NIGHT_RITUAL_STORAGE_KEY,
  NIGHT_WHISPER_MAX_CHARS,
  isInkStoneId,
  isNightAmbientId,
  loadNightRitualEntriesSync,
  replaceNightRitualEntriesSync,
  sanitizeNightRitualEntry,
  type NightRitualEntry,
} from './nightRitualBridge';
import {
  sanitizePhase1RaisingState,
  type KeyValueStore,
  type Phase1RaisingState,
  type Phase1RaisingStore,
} from './raisingStore';
import {
  HEART_WARMTH_MAX,
  TEA_AROMA_MAX,
  TEMPERAMENT_IDS,
  isRefreshmentId,
} from './refreshments';
import { isManualWeatherMood, type ManualWeatherMood } from './seasonalMoments';

export const BACKUP_SCHEMA_VERSION = 1 as const;
export const BACKUP_APP_ID = 'mongmange' as const;
export const BACKUP_EXPORT_MAX_BYTES = 128 * 1024;
export const BACKUP_IMPORT_MAX_BYTES = 256 * 1024;
export const BACKUP_MAX_NESTING_DEPTH = 16;

const FALLBACK_EXPORT_EPOCH_MS = Date.UTC(2026, 11, 30, 3, 0, 0);
const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const VALID_POSTCARD_ID_SET = new Set<string>(ALL_OUTING_POSTCARDS.map((p) => p.id));
const VALID_SOUVENIR_ID_SET = new Set<string>(
  Object.values(OUTING_DESTINATIONS).map((d) => d.souvenir.id),
);
const VALID_FRIEND_GIFT_ID_SET = new Set<string>(
  MUNGSIL_VISITOR_IDS.flatMap((id) => getFriendVisitContent(id).gifts.map((g) => g.id)),
);
const STRICT_OUTING_ID_RE = /^outing_(gyeongju|andong|jeju)_\d{10,15}_\d{1,6}$/;
const ALLOWED_TOP_LEVEL_KEYS = new Set<string>([
  'schemaVersion',
  'app',
  'exportedAtMs',
  'exportedAtIso',
  'payload',
  'checksum',
]);
const ALLOWED_PAYLOAD_KEYS = new Set<string>(['raising', 'nightEntries']);

export type HanjiBackupErrorCode =
  | 'empty_input'
  | 'size_limit_exceeded'
  | 'invalid_json'
  | 'nesting_depth_exceeded'
  | 'prototype_pollution_detected'
  | 'invalid_envelope'
  | 'unsupported_schema_version'
  | 'checksum_mismatch'
  | 'invalid_timestamp'
  | 'invalid_enum_or_id'
  | 'crisis_content_blocked'
  | 'storage_write_failed';

export type HanjiBackupRestoreMode = 'merge' | 'replace';

export interface HanjiBackupPayload {
  readonly raising: Phase1RaisingState;
  readonly nightEntries: readonly NightRitualEntry[];
}

export interface HanjiBackupUnsignedEnvelope {
  readonly schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  readonly app: typeof BACKUP_APP_ID;
  readonly exportedAtMs: number;
  readonly exportedAtIso: string;
  readonly payload: HanjiBackupPayload;
}

export interface HanjiArchiveBackupEnvelope extends HanjiBackupUnsignedEnvelope {
  readonly checksum: string;
}

export type ExportHanjiBackupResult =
  | {
      readonly ok: true;
      readonly json: string;
      readonly byteLength: number;
      readonly envelope: HanjiArchiveBackupEnvelope;
      readonly shareTitle: string;
      readonly shareMessage: string;
      readonly crisisFilteredCount: number;
      readonly piiRedactedCount: number;
      readonly networkCalls: 0;
    }
  | {
      readonly ok: false;
      readonly errorCode: 'export_too_large' | 'invalid_state';
      readonly byteLength: number;
      readonly networkCalls: 0;
    };

export type ParseHanjiBackupResult =
  | {
      readonly ok: true;
      readonly envelope: HanjiArchiveBackupEnvelope;
      readonly raising: Phase1RaisingState;
      readonly nightEntries: readonly NightRitualEntry[];
      readonly summary: {
        readonly nightCount: number;
        readonly postcardCount: number;
        readonly sealCount: number;
      };
    }
  | {
      readonly ok: false;
      readonly errorCode: HanjiBackupErrorCode;
      readonly crisisTriggered: boolean;
      readonly primaryHotline?: '109';
      readonly secondaryHotline?: '1577-0199';
    };

export type RestoreHanjiBackupResult =
  | {
      readonly ok: true;
      readonly mode: HanjiBackupRestoreMode;
      readonly nextRaising: Phase1RaisingState;
      readonly nextNightEntries: readonly NightRitualEntry[];
      readonly mutated: true;
    }
  | {
      readonly ok: false;
      readonly errorCode: HanjiBackupErrorCode;
      readonly crisisTriggered: boolean;
      readonly primaryHotline?: '109';
      readonly secondaryHotline?: '1577-0199';
      readonly nextRaising: Phase1RaisingState;
      readonly nextNightEntries: readonly NightRitualEntry[];
      readonly mutated: false;
    };

/** Pure UTF-8 byte length calculation (works identically in RN Hermes & Node). */
export function utf8ByteLength(str: string): number {
  let bytes = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        i += 1;
      } else {
        bytes += 3;
      }
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

/** Deterministic canonical JSON serializer with lexicographically sorted object keys. */
export function canonicalJsonStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJsonStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const parts: string[] = [];
  for (const k of keys) {
    const v = obj[k];
    if (v === undefined) continue;
    parts.push(`${JSON.stringify(k)}:${canonicalJsonStringify(v)}`);
  }
  return `{${parts.join(',')}}`;
}

/** Deterministic 32-bit FNV-1a checksum over canonical UTF-8 JSON bytes (8 lowercase hex chars). */
export function computeBackupChecksumFnv1a(unsigned: unknown): string {
  const canonical = canonicalJsonStringify(unsigned);
  let hash = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    const code = canonical.charCodeAt(i);
    if (code <= 0x7f) {
      hash ^= code;
      hash = Math.imul(hash, 0x01000193);
    } else if (code <= 0x7ff) {
      hash ^= 0xc0 | (code >> 6);
      hash = Math.imul(hash, 0x01000193);
      hash ^= 0x80 | (code & 0x3f);
      hash = Math.imul(hash, 0x01000193);
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < canonical.length) {
      const next = canonical.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        const cp = ((code - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
        hash ^= 0xf0 | (cp >> 18);
        hash = Math.imul(hash, 0x01000193);
        hash ^= 0x80 | ((cp >> 12) & 0x3f);
        hash = Math.imul(hash, 0x01000193);
        hash ^= 0x80 | ((cp >> 6) & 0x3f);
        hash = Math.imul(hash, 0x01000193);
        hash ^= 0x80 | (cp & 0x3f);
        hash = Math.imul(hash, 0x01000193);
        i += 1;
        continue;
      }
      hash ^= 0xe0 | (code >> 12);
      hash = Math.imul(hash, 0x01000193);
      hash ^= 0x80 | ((code >> 6) & 0x3f);
      hash = Math.imul(hash, 0x01000193);
      hash ^= 0x80 | (code & 0x3f);
      hash = Math.imul(hash, 0x01000193);
    } else {
      hash ^= 0xe0 | (code >> 12);
      hash = Math.imul(hash, 0x01000193);
      hash ^= 0x80 | ((code >> 6) & 0x3f);
      hash = Math.imul(hash, 0x01000193);
      hash ^= 0x80 | (code & 0x3f);
      hash = Math.imul(hash, 0x01000193);
    }
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function clampRaisingTimestamps(state: Phase1RaisingState): Phase1RaisingState {
  const safeLastInteraction = isSafeArchiveEpochMs(state.lastInteractionAtMs)
    ? state.lastInteractionAtMs
    : null;
  const safeActiveOuting: ActiveOuting | null =
    state.activeOuting &&
    STRICT_OUTING_ID_RE.test(state.activeOuting.outingId) &&
    isSafeArchiveEpochMs(state.activeOuting.departedAtMs) &&
    isSafeArchiveEpochMs(state.activeOuting.returnAtMs)
      ? state.activeOuting
      : null;

  const ownedPostcardSet = new Set<string>(state.outingArchive.postcardIds);
  const unlockedAtById: Partial<Record<InkSealId, number>> = {};
  for (const [k, v] of Object.entries(state.inkSeals.unlockedAtById)) {
    if (isInkSealId(k) && isSafeArchiveEpochMs(v)) {
      unlockedAtById[k] = Math.floor(v);
    }
  }

  const postcardStamps: Partial<Record<OutingPostcardId, PostcardCornerStamp>> = {};
  for (const [k, st] of Object.entries(state.inkSeals.postcardStamps)) {
    if (
      VALID_POSTCARD_ID_SET.has(k) &&
      ownedPostcardSet.has(k) &&
      st &&
      isInkSealId(st.sealId) &&
      unlockedAtById[st.sealId] !== undefined &&
      isSafeArchiveEpochMs(st.stampedAtMs)
    ) {
      postcardStamps[k as OutingPostcardId] = {
        ...st,
        stampedAtMs: Math.floor(st.stampedAtMs),
      };
    }
  }

  return {
    ...state,
    care: {
      ...state.care,
      teaAromaDayKey: isSafeDayKey(state.care.teaAromaDayKey) ? state.care.teaAromaDayKey : null,
      recentRefreshmentDayKey: isSafeDayKey(state.care.recentRefreshmentDayKey)
        ? state.care.recentRefreshmentDayKey
        : null,
      activeDayKeys: state.care.activeDayKeys.filter((dk) => isSafeDayKey(dk)),
    },
    activeOuting: safeActiveOuting,
    outingArchive: {
      ...state.outingArchive,
      completedOutingIds: state.outingArchive.completedOutingIds.filter((id) =>
        STRICT_OUTING_ID_RE.test(id),
      ),
    },
    friendVisits: {
      ...state.friendVisits,
      collectedGiftIds: state.friendVisits.collectedGiftIds.filter((id) =>
        VALID_FRIEND_GIFT_ID_SET.has(id),
      ),
    },
    lastActiveDayKey: isSafeDayKey(state.lastActiveDayKey) ? state.lastActiveDayKey : null,
    lastInteractionAtMs: safeLastInteraction,
    inkSeals: {
      ...state.inkSeals,
      unlockedAtById,
      postcardStamps,
    },
  };
}

/**
 * Exports a 100% offline local JSON backup snapshot with K3 109 + PII scrubbing and FNV-1a integrity checksum.
 */
export function exportHanjiArchiveBackup(input: {
  readonly raisingState: Phase1RaisingState;
  readonly nightEntries?: readonly NightRitualEntry[];
  readonly nowMs?: number;
  readonly locale?: Locale;
}): ExportHanjiBackupResult {
  const locale: Locale = input.locale === 'en' ? 'en' : 'ko';
  const exportedAtMs = isSafeArchiveEpochMs(input.nowMs)
    ? Math.floor(input.nowMs)
    : FALLBACK_EXPORT_EPOCH_MS;
  const exportedAtIso = new Date(exportedAtMs).toISOString();

  const cleanRaising = clampRaisingTimestamps(sanitizePhase1RaisingState(input.raisingState));
  const rawNightEntries = Array.isArray(input.nightEntries) ? input.nightEntries : [];

  let crisisFilteredCount = 0;
  let piiRedactedCount = 0;
  const dedupedNights = new Map<string, NightRitualEntry>();

  for (const item of rawNightEntries) {
    if (!item || typeof item !== 'object') continue;
    const rawWhisper = typeof item.whisperText === 'string' ? item.whisperText : '';
    if (rawWhisper.length > 0 && checkArchiveCrisis(rawWhisper)) {
      crisisFilteredCount += 1;
      continue;
    }
    if (!isSafeArchiveEpochMs(item.createdAtMs)) continue;
    const scrubbed = scrubArchiveTextPii(rawWhisper, NIGHT_WHISPER_MAX_CHARS);
    if (scrubbed.piiRedacted) {
      piiRedactedCount += 1;
    }
    const cleanEntry = sanitizeNightRitualEntry({
      ...item,
      whisperText: scrubbed.text,
    });
    if (!cleanEntry) continue;
    const prev = dedupedNights.get(cleanEntry.dateKey);
    if (!prev || cleanEntry.createdAtMs >= prev.createdAtMs) {
      dedupedNights.set(cleanEntry.dateKey, cleanEntry);
    }
  }

  const cleanNights = [...dedupedNights.values()]
    .sort((a, b) => a.createdAtMs - b.createdAtMs)
    .slice(-NIGHT_RITUAL_HISTORY_LIMIT);

  const unsigned: HanjiBackupUnsignedEnvelope = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    app: BACKUP_APP_ID,
    exportedAtMs,
    exportedAtIso,
    payload: {
      raising: cleanRaising,
      nightEntries: cleanNights,
    },
  };

  const checksum = computeBackupChecksumFnv1a(unsigned);
  const envelope: HanjiArchiveBackupEnvelope = {
    ...unsigned,
    checksum,
  };

  const json = canonicalJsonStringify(envelope);
  const byteLength = utf8ByteLength(json);
  if (byteLength > BACKUP_EXPORT_MAX_BYTES) {
    return {
      ok: false,
      errorCode: 'export_too_large',
      byteLength,
      networkCalls: 0,
    };
  }

  return {
    ok: true,
    json,
    byteLength,
    envelope,
    shareTitle: tIn(locale, 'phase6.backup.shareTitle'),
    shareMessage: json,
    crisisFilteredCount,
    piiRedactedCount,
    networkCalls: 0,
  };
}

/** Pre-parse structural nesting depth guard (prevents stack overflow before JSON.parse). */
function exceedsJsonNestingDepth(raw: string, maxDepth: number): boolean {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{' || ch === '[') {
      depth += 1;
      if (depth > maxDepth) return true;
    } else if (ch === '}' || ch === ']') {
      depth = Math.max(0, depth - 1);
    }
  }
  return false;
}

/** Iterative scan for prototype pollution keys & nesting depth across entire parsed tree. */
function scanParsedTreeSafety(root: unknown, maxDepth: number): 'ok' | 'proto' | 'depth' {
  const stack: Array<{ readonly node: unknown; readonly depth: number }> = [{ node: root, depth: 0 }];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current.depth > maxDepth) return 'depth';
    const node = current.node;
    if (!node || typeof node !== 'object') continue;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        stack.push({ node: node[i], depth: current.depth + 1 });
      }
      continue;
    }
    const keys = Object.getOwnPropertyNames(node);
    const rec = node as Record<string, unknown>;
    for (const k of keys) {
      if (FORBIDDEN_PROTO_KEYS.has(k)) return 'proto';
      stack.push({ node: rec[k], depth: current.depth + 1 });
    }
  }
  return 'ok';
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function isNonNegSafeInt(value: unknown, max = 1_000_000): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;
}

/** Strict fail-closed validator for payload timestamps, enums, types, ranges, and cross-field invariants. */
function validatePayloadStrict(payload: Record<string, unknown>): 'ok' | 'invalid_timestamp' | 'invalid_enum_or_id' {
  const payloadKeys = Object.keys(payload);
  if (
    payloadKeys.length !== ALLOWED_PAYLOAD_KEYS.size ||
    !payloadKeys.every((k) => ALLOWED_PAYLOAD_KEYS.has(k))
  ) {
    return 'invalid_enum_or_id';
  }
  const raising = payload.raising;
  const nightEntries = payload.nightEntries;
  if (!isPlainObject(raising) || !Array.isArray(nightEntries)) return 'invalid_enum_or_id';
  if (raising.v !== 1) return 'invalid_enum_or_id';

  // Raising top-level timestamps, counters, & enums
  if (raising.lastInteractionAtMs !== null) {
    if (!isSafeArchiveEpochMs(raising.lastInteractionAtMs)) return 'invalid_timestamp';
  }
  if (raising.lastActiveDayKey !== null) {
    if (!isSafeDayKey(raising.lastActiveDayKey)) return 'invalid_timestamp';
  }
  if (!isNonNegSafeInt(raising.outingSequence)) return 'invalid_enum_or_id';
  if (!isGrowthStageId(String(raising.growthStage ?? ''))) return 'invalid_enum_or_id';
  if (raising.lockedBranch !== null && !isGrowthBranchId(String(raising.lockedBranch ?? ''))) {
    return 'invalid_enum_or_id';
  }
  if (
    raising.seasonalBranchOverride !== null &&
    !isGrowthBranchId(String(raising.seasonalBranchOverride ?? ''))
  ) {
    return 'invalid_enum_or_id';
  }

  // Care
  if (!isPlainObject(raising.care)) return 'invalid_enum_or_id';
  const care = raising.care;
  if (!isNonNegSafeInt(care.teaAroma, TEA_AROMA_MAX)) return 'invalid_enum_or_id';
  if (!isNonNegSafeInt(care.totalTeaAroma)) return 'invalid_enum_or_id';
  if (!isNonNegSafeInt(care.heartWarmth, HEART_WARMTH_MAX)) return 'invalid_enum_or_id';
  if (!isNonNegSafeInt(care.totalHeartWarmth)) return 'invalid_enum_or_id';
  if (care.teaAromaDayKey !== null && !isSafeDayKey(care.teaAromaDayKey)) {
    return 'invalid_timestamp';
  }
  if (care.recentRefreshmentDayKey !== null && !isSafeDayKey(care.recentRefreshmentDayKey)) {
    return 'invalid_timestamp';
  }
  if (care.recentRefreshmentId !== null && !isRefreshmentId(String(care.recentRefreshmentId ?? ''))) {
    return 'invalid_enum_or_id';
  }
  if (!isPlainObject(care.affinity)) return 'invalid_enum_or_id';
  for (const tk of TEMPERAMENT_IDS) {
    if (!isNonNegSafeInt(care.affinity[tk])) return 'invalid_enum_or_id';
  }
  if (!Array.isArray(care.activeDayKeys)) return 'invalid_enum_or_id';
  for (const dk of care.activeDayKeys) {
    if (!isSafeDayKey(dk)) return 'invalid_timestamp';
  }

  // Outing Archive
  if (!isPlainObject(raising.outingArchive)) return 'invalid_enum_or_id';
  const arch = raising.outingArchive;
  if (
    !Array.isArray(arch.postcardIds) ||
    !Array.isArray(arch.souvenirIds) ||
    !Array.isArray(arch.visitedDestinations) ||
    !Array.isArray(arch.completedOutingIds)
  ) {
    return 'invalid_enum_or_id';
  }
  const ownedPostcardSet = new Set<string>();
  for (const id of arch.postcardIds) {
    if (typeof id !== 'string' || !VALID_POSTCARD_ID_SET.has(id)) return 'invalid_enum_or_id';
    ownedPostcardSet.add(id);
  }
  for (const id of arch.souvenirIds) {
    if (typeof id !== 'string' || !VALID_SOUVENIR_ID_SET.has(id)) return 'invalid_enum_or_id';
  }
  for (const id of arch.visitedDestinations) {
    if (typeof id !== 'string' || !isOutingDestinationId(id)) return 'invalid_enum_or_id';
  }
  for (const id of arch.completedOutingIds) {
    if (typeof id !== 'string' || !STRICT_OUTING_ID_RE.test(id)) return 'invalid_enum_or_id';
  }
  if (!isPlainObject(arch.companionMeetCounts)) return 'invalid_enum_or_id';
  for (const fid of MUNGSIL_VISITOR_IDS) {
    if (!isNonNegSafeInt(arch.companionMeetCounts[fid])) return 'invalid_enum_or_id';
  }

  // Active outing
  if (raising.activeOuting !== null) {
    if (!isPlainObject(raising.activeOuting)) return 'invalid_enum_or_id';
    const ao = raising.activeOuting;
    if (typeof ao.outingId !== 'string' || !STRICT_OUTING_ID_RE.test(ao.outingId)) {
      return 'invalid_enum_or_id';
    }
    if (typeof ao.destinationId !== 'string' || !isOutingDestinationId(ao.destinationId)) {
      return 'invalid_enum_or_id';
    }
    if (
      typeof ao.companionId !== 'string' ||
      !isMungsilVisitorId(ao.companionId) ||
      !OUTING_DESTINATIONS[ao.destinationId].companionPool.includes(ao.companionId)
    ) {
      return 'invalid_enum_or_id';
    }
    if (typeof ao.claimed !== 'boolean') return 'invalid_enum_or_id';
    if (!isSafeArchiveEpochMs(ao.departedAtMs) || !isSafeArchiveEpochMs(ao.returnAtMs)) {
      return 'invalid_timestamp';
    }
    if (Math.floor(ao.returnAtMs) !== Math.floor(ao.departedAtMs) + OUTING_DURATION_MS) {
      return 'invalid_timestamp';
    }
    if (!isPlainObject(ao.packed)) return 'invalid_enum_or_id';
    if (typeof ao.packed.snackId !== 'string' || !isRefreshmentId(ao.packed.snackId)) {
      return 'invalid_enum_or_id';
    }
    if (typeof ao.packed.propId !== 'string' || !isBojagiPropId(ao.packed.propId)) {
      return 'invalid_enum_or_id';
    }
  }

  // Friend visits
  if (!isPlainObject(raising.friendVisits)) return 'invalid_enum_or_id';
  const fv = raising.friendVisits;
  if (!isPlainObject(fv.intimacyByFriend)) return 'invalid_enum_or_id';
  for (const fid of MUNGSIL_VISITOR_IDS) {
    if (!isNonNegSafeInt(fv.intimacyByFriend[fid])) return 'invalid_enum_or_id';
  }
  if (!Array.isArray(fv.collectedGiftIds)) return 'invalid_enum_or_id';
  for (const id of fv.collectedGiftIds) {
    if (typeof id !== 'string' || !VALID_FRIEND_GIFT_ID_SET.has(id)) return 'invalid_enum_or_id';
  }
  if (!isPlainObject(fv.lastGreetedDayByFriend)) return 'invalid_enum_or_id';
  for (const [k, v] of Object.entries(fv.lastGreetedDayByFriend)) {
    if (!isMungsilVisitorId(k)) return 'invalid_enum_or_id';
    if (!isSafeDayKey(v)) return 'invalid_timestamp';
  }

  // Ink Seals
  if (!isPlainObject(raising.inkSeals) || raising.inkSeals.v !== 1) return 'invalid_enum_or_id';
  const seals = raising.inkSeals;
  if (!isNonNegSafeInt(seals.nightInkCount) || !isNonNegSafeInt(seals.nightSlumberCount)) {
    return 'invalid_enum_or_id';
  }
  if (typeof seals.unhurriedReturnSeen !== 'boolean' || typeof seals.maruVisited !== 'boolean') {
    return 'invalid_enum_or_id';
  }
  if (!isPlainObject(seals.unlockedAtById)) return 'invalid_enum_or_id';
  const unlockedSealSet = new Set<string>();
  for (const [k, v] of Object.entries(seals.unlockedAtById)) {
    if (!isInkSealId(k)) return 'invalid_enum_or_id';
    if (!isSafeArchiveEpochMs(v)) return 'invalid_timestamp';
    unlockedSealSet.add(k);
  }
  if (!Array.isArray(seals.experiencedWeathers)) return 'invalid_enum_or_id';
  for (const w of seals.experiencedWeathers) {
    if (!isManualWeatherMood(w)) return 'invalid_enum_or_id';
  }
  if (!isPlainObject(seals.postcardStamps)) return 'invalid_enum_or_id';
  for (const [pcId, stamp] of Object.entries(seals.postcardStamps)) {
    if (!VALID_POSTCARD_ID_SET.has(pcId) || !ownedPostcardSet.has(pcId) || !isPlainObject(stamp)) {
      return 'invalid_enum_or_id';
    }
    if (!isInkSealId(stamp.sealId) || !unlockedSealSet.has(stamp.sealId)) {
      return 'invalid_enum_or_id';
    }
    if (!isSealCornerPosition(stamp.corner)) return 'invalid_enum_or_id';
    if (!isSafeArchiveEpochMs(stamp.stampedAtMs)) return 'invalid_timestamp';
  }
  if (!Array.isArray(seals.pendingNoticeSealIds)) return 'invalid_enum_or_id';
  for (const id of seals.pendingNoticeSealIds) {
    if (!isInkSealId(id) || !unlockedSealSet.has(id)) return 'invalid_enum_or_id';
  }
  if (
    seals.lastUnlockedSealId !== null &&
    (!isInkSealId(seals.lastUnlockedSealId) || !unlockedSealSet.has(seals.lastUnlockedSealId))
  ) {
    return 'invalid_enum_or_id';
  }

  // Night ritual entries
  if (nightEntries.length > 200) return 'invalid_enum_or_id';
  for (const entry of nightEntries) {
    if (!isPlainObject(entry)) return 'invalid_enum_or_id';
    if (!isSafeArchiveEpochMs(entry.createdAtMs)) return 'invalid_timestamp';
    if (!isValidArchiveDateKey(entry.dateKey, entry.createdAtMs)) return 'invalid_timestamp';
    if (!isInkStoneId(entry.stoneId)) return 'invalid_enum_or_id';
    if (!isNightAmbientId(entry.ambientId)) return 'invalid_enum_or_id';
    if (
      typeof entry.grindStrokes !== 'number' ||
      !Number.isInteger(entry.grindStrokes) ||
      entry.grindStrokes < 0 ||
      entry.grindStrokes > NIGHT_GRIND_MAX_STROKES
    ) {
      return 'invalid_enum_or_id';
    }
    if (typeof entry.whisperText !== 'string') return 'invalid_enum_or_id';
    if (
      entry.linkedFriendId !== null &&
      (typeof entry.linkedFriendId !== 'string' || !isMungsilVisitorId(entry.linkedFriendId))
    ) {
      return 'invalid_enum_or_id';
    }
    if (
      entry.linkedDestinationId !== null &&
      (typeof entry.linkedDestinationId !== 'string' || !isOutingDestinationId(entry.linkedDestinationId))
    ) {
      return 'invalid_enum_or_id';
    }
  }

  return 'ok';
}

/** Iterative 0ms sync K3 109 scan across EVERY object key AND string value in the entire parsed tree. */
function treeContainsCrisisText(root: unknown): boolean {
  const stack: unknown[] = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (typeof node === 'string') {
      if (node.length > 0 && checkArchiveCrisis(node)) return true;
      continue;
    }
    if (!node || typeof node !== 'object') continue;
    if (Array.isArray(node)) {
      for (const item of node) stack.push(item);
      continue;
    }
    const rec = node as Record<string, unknown>;
    for (const key of Object.keys(rec)) {
      if (key.length > 0 && checkArchiveCrisis(key)) return true;
      stack.push(rec[key]);
    }
  }
  return false;
}

/**
 * Parses and validates an offline JSON backup strictly fail-closed.
 * Zero mutation on external state.
 */
export function parseAndValidateHanjiArchiveBackup(rawJson: unknown): ParseHanjiBackupResult {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return { ok: false, errorCode: 'empty_input', crisisTriggered: false };
  }
  if (utf8ByteLength(rawJson) > BACKUP_IMPORT_MAX_BYTES) {
    return { ok: false, errorCode: 'size_limit_exceeded', crisisTriggered: false };
  }
  if (exceedsJsonNestingDepth(rawJson, BACKUP_MAX_NESTING_DEPTH)) {
    return { ok: false, errorCode: 'nesting_depth_exceeded', crisisTriggered: false };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, errorCode: 'invalid_json', crisisTriggered: false };
  }

  const treeSafety = scanParsedTreeSafety(parsed, BACKUP_MAX_NESTING_DEPTH);
  if (treeSafety === 'proto') {
    return { ok: false, errorCode: 'prototype_pollution_detected', crisisTriggered: false };
  }
  if (treeSafety === 'depth') {
    return { ok: false, errorCode: 'nesting_depth_exceeded', crisisTriggered: false };
  }

  // [H-1] 0ms sync K3 109 whole-tree scan (keys + values) BEFORE envelope/checksum checks
  // so crisis text injected in top-level extra fields or object keys always triggers K3 109.
  if (treeContainsCrisisText(parsed)) {
    return {
      ok: false,
      errorCode: 'crisis_content_blocked',
      crisisTriggered: true,
      primaryHotline: '109',
      secondaryHotline: '1577-0199',
    };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, errorCode: 'invalid_envelope', crisisTriggered: false };
  }
  const topKeys = Object.keys(parsed);
  if (
    topKeys.length !== ALLOWED_TOP_LEVEL_KEYS.size ||
    !topKeys.every((k) => ALLOWED_TOP_LEVEL_KEYS.has(k))
  ) {
    return { ok: false, errorCode: 'invalid_envelope', crisisTriggered: false };
  }
  if (parsed.app !== BACKUP_APP_ID || !isPlainObject(parsed.payload)) {
    return { ok: false, errorCode: 'invalid_envelope', crisisTriggered: false };
  }
  if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, errorCode: 'unsupported_schema_version', crisisTriggered: false };
  }

  // Verify FNV-1a checksum before trusting inner fields
  if (typeof parsed.checksum !== 'string' || !/^[0-9a-f]{8}$/.test(parsed.checksum)) {
    return { ok: false, errorCode: 'checksum_mismatch', crisisTriggered: false };
  }
  const unsignedForVerify = {
    schemaVersion: parsed.schemaVersion,
    app: parsed.app,
    exportedAtMs: parsed.exportedAtMs,
    exportedAtIso: parsed.exportedAtIso,
    payload: parsed.payload,
  };
  const expectedChecksum = computeBackupChecksumFnv1a(unsignedForVerify);
  if (expectedChecksum !== parsed.checksum) {
    return { ok: false, errorCode: 'checksum_mismatch', crisisTriggered: false };
  }

  // Envelope timestamp verification
  if (
    !isSafeArchiveEpochMs(parsed.exportedAtMs) ||
    typeof parsed.exportedAtIso !== 'string' ||
    new Date(Math.floor(parsed.exportedAtMs)).toISOString() !== parsed.exportedAtIso
  ) {
    return { ok: false, errorCode: 'invalid_timestamp', crisisTriggered: false };
  }

  // Strict enum / ID / type / range / cross-field / inner timestamp validation
  const strictVerdict = validatePayloadStrict(parsed.payload);
  if (strictVerdict !== 'ok') {
    return { ok: false, errorCode: strictVerdict, crisisTriggered: false };
  }

  const sanitizedRaising = clampRaisingTimestamps(sanitizePhase1RaisingState(parsed.payload.raising));
  const rawNights = parsed.payload.nightEntries as readonly NightRitualEntry[];
  const sanitizedNights: NightRitualEntry[] = [];
  for (const item of rawNights) {
    const scrubbed = scrubArchiveTextPii(item.whisperText, NIGHT_WHISPER_MAX_CHARS);
    const clean = sanitizeNightRitualEntry({
      ...item,
      whisperText: scrubbed.text,
    });
    if (clean) sanitizedNights.push(clean);
  }

  const envelope: HanjiArchiveBackupEnvelope = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    app: BACKUP_APP_ID,
    exportedAtMs: Math.floor(parsed.exportedAtMs),
    exportedAtIso: parsed.exportedAtIso,
    checksum: parsed.checksum,
    payload: {
      raising: sanitizedRaising,
      nightEntries: sanitizedNights,
    },
  };

  return {
    ok: true,
    envelope,
    raising: sanitizedRaising,
    nightEntries: sanitizedNights,
    summary: {
      nightCount: sanitizedNights.length,
      postcardCount: sanitizedRaising.outingArchive.postcardIds.length,
      sealCount: Object.keys(sanitizedRaising.inkSeals.unlockedAtById).length,
    },
  };
}

function mergeRaisingStates(
  current: Phase1RaisingState,
  incoming: Phase1RaisingState,
): Phase1RaisingState {
  const activeDayKeys = Array.from(
    new Set([...current.care.activeDayKeys, ...incoming.care.activeDayKeys]),
  ).sort((a, b) => a - b);

  const curTeaDay = current.care.teaAromaDayKey ?? -1;
  const incTeaDay = incoming.care.teaAromaDayKey ?? -1;
  const useIncomingTea = incTeaDay > curTeaDay;

  const curRefDay = current.care.recentRefreshmentDayKey ?? -1;
  const incRefDay = incoming.care.recentRefreshmentDayKey ?? -1;
  const useIncomingRef = incRefDay > curRefDay;

  const mergedAffinity = {
    amber: Math.max(current.care.affinity.amber, incoming.care.affinity.amber),
    celadon: Math.max(current.care.affinity.celadon, incoming.care.affinity.celadon),
    plum: Math.max(current.care.affinity.plum, incoming.care.affinity.plum),
    indigo: Math.max(current.care.affinity.indigo, incoming.care.affinity.indigo),
  };

  const mergedCare = {
    teaAroma: useIncomingTea
      ? incoming.care.teaAroma
      : curTeaDay === incTeaDay
        ? Math.max(current.care.teaAroma, incoming.care.teaAroma)
        : current.care.teaAroma,
    teaAromaDayKey:
      curTeaDay < 0 && incTeaDay < 0 ? null : Math.max(curTeaDay, incTeaDay),
    totalTeaAroma: Math.max(current.care.totalTeaAroma, incoming.care.totalTeaAroma),
    heartWarmth: Math.max(current.care.heartWarmth, incoming.care.heartWarmth),
    totalHeartWarmth: Math.max(current.care.totalHeartWarmth, incoming.care.totalHeartWarmth),
    affinity: mergedAffinity,
    recentRefreshmentId: useIncomingRef
      ? incoming.care.recentRefreshmentId
      : (current.care.recentRefreshmentId ?? incoming.care.recentRefreshmentId),
    recentRefreshmentDayKey:
      curRefDay < 0 && incRefDay < 0 ? null : Math.max(curRefDay, incRefDay),
    activeDayKeys,
  };

  const stageRank = { stage_1_dew: 1, stage_2_branch: 2, stage_3_master: 3 } as const;
  const higherPrevStage =
    stageRank[incoming.growthStage] > stageRank[current.growthStage]
      ? incoming.growthStage
      : current.growthStage;
  const mergedLockedBranch = current.lockedBranch ?? incoming.lockedBranch;
  const mergedOverride = current.seasonalBranchOverride ?? incoming.seasonalBranchOverride;
  const resolvedGrowth = evaluateGrowthState({
    cumulativeDays: mergedCare.activeDayKeys.length,
    affinity: mergedCare.affinity,
    previousStage: higherPrevStage,
    lockedBranch: mergedLockedBranch,
    seasonalBranchOverride: mergedOverride,
  });

  const mergedArchive: OutingArchive = {
    postcardIds: Array.from(
      new Set<OutingPostcardId>([
        ...current.outingArchive.postcardIds,
        ...incoming.outingArchive.postcardIds,
      ]),
    ),
    souvenirIds: Array.from(
      new Set<OutingSouvenirId>([
        ...current.outingArchive.souvenirIds,
        ...incoming.outingArchive.souvenirIds,
      ]),
    ),
    visitedDestinations: Array.from(
      new Set<OutingDestinationId>([
        ...current.outingArchive.visitedDestinations,
        ...incoming.outingArchive.visitedDestinations,
      ]),
    ),
    companionMeetCounts: {
      poksom: Math.max(
        current.outingArchive.companionMeetCounts.poksom,
        incoming.outingArchive.companionMeetCounts.poksom,
      ),
      jolgu: Math.max(
        current.outingArchive.companionMeetCounts.jolgu,
        incoming.outingArchive.companionMeetCounts.jolgu,
      ),
      ppogwin: Math.max(
        current.outingArchive.companionMeetCounts.ppogwin,
        incoming.outingArchive.companionMeetCounts.ppogwin,
      ),
      dotolryeong: Math.max(
        current.outingArchive.companionMeetCounts.dotolryeong,
        incoming.outingArchive.companionMeetCounts.dotolryeong,
      ),
    },
    completedOutingIds: Array.from(
      new Set([
        ...current.outingArchive.completedOutingIds,
        ...incoming.outingArchive.completedOutingIds,
      ]),
    ).slice(-200),
  };

  const mergedActiveOuting =
    current.activeOuting && incoming.activeOuting
      ? incoming.activeOuting.departedAtMs > current.activeOuting.departedAtMs
        ? incoming.activeOuting
        : current.activeOuting
      : (current.activeOuting ?? incoming.activeOuting);

  const mergedLastGreeted: Partial<Record<MungsilVisitorId, number>> = {};
  for (const fid of MUNGSIL_VISITOR_IDS) {
    const a = current.friendVisits.lastGreetedDayByFriend[fid];
    const b = incoming.friendVisits.lastGreetedDayByFriend[fid];
    if (a !== undefined && b !== undefined) {
      mergedLastGreeted[fid] = Math.max(a, b);
    } else if (a !== undefined) {
      mergedLastGreeted[fid] = a;
    } else if (b !== undefined) {
      mergedLastGreeted[fid] = b;
    }
  }

  const mergedFriends = {
    intimacyByFriend: {
      poksom: Math.max(
        current.friendVisits.intimacyByFriend.poksom,
        incoming.friendVisits.intimacyByFriend.poksom,
      ),
      jolgu: Math.max(
        current.friendVisits.intimacyByFriend.jolgu,
        incoming.friendVisits.intimacyByFriend.jolgu,
      ),
      ppogwin: Math.max(
        current.friendVisits.intimacyByFriend.ppogwin,
        incoming.friendVisits.intimacyByFriend.ppogwin,
      ),
      dotolryeong: Math.max(
        current.friendVisits.intimacyByFriend.dotolryeong,
        incoming.friendVisits.intimacyByFriend.dotolryeong,
      ),
    },
    collectedGiftIds: Array.from(
      new Set([
        ...current.friendVisits.collectedGiftIds,
        ...incoming.friendVisits.collectedGiftIds,
      ]),
    ).slice(0, 64),
    lastGreetedDayByFriend: mergedLastGreeted,
  };

  const unlockedAtById: Partial<Record<InkSealId, number>> = {
    ...current.inkSeals.unlockedAtById,
  };
  for (const [k, v] of Object.entries(incoming.inkSeals.unlockedAtById)) {
    if (!isInkSealId(k) || !isSafeArchiveEpochMs(v)) continue;
    const prev = unlockedAtById[k];
    unlockedAtById[k] = prev !== undefined ? Math.min(prev, v) : v;
  }

  const experiencedWeathers: ManualWeatherMood[] = Array.from(
    new Set<ManualWeatherMood>([
      ...current.inkSeals.experiencedWeathers,
      ...incoming.inkSeals.experiencedWeathers,
    ]),
  );

  const postcardStamps: Partial<Record<OutingPostcardId, PostcardCornerStamp>> = {
    ...current.inkSeals.postcardStamps,
  };
  for (const [pcId, st] of Object.entries(incoming.inkSeals.postcardStamps)) {
    if (!VALID_POSTCARD_ID_SET.has(pcId) || !st) continue;
    const key = pcId as OutingPostcardId;
    const prev = postcardStamps[key];
    if (!prev || st.stampedAtMs > prev.stampedAtMs) {
      postcardStamps[key] = st;
    }
  }

  const pendingNoticeSealIds = Array.from(
    new Set<InkSealId>([
      ...current.inkSeals.pendingNoticeSealIds,
      ...incoming.inkSeals.pendingNoticeSealIds,
    ]),
  );

  const mergedSeals: InkSealState = {
    v: 1,
    unlockedAtById,
    experiencedWeathers,
    nightInkCount: Math.max(current.inkSeals.nightInkCount, incoming.inkSeals.nightInkCount),
    nightSlumberCount: Math.max(current.inkSeals.nightSlumberCount, incoming.inkSeals.nightSlumberCount),
    unhurriedReturnSeen: current.inkSeals.unhurriedReturnSeen || incoming.inkSeals.unhurriedReturnSeen,
    maruVisited: current.inkSeals.maruVisited || incoming.inkSeals.maruVisited,
    postcardStamps,
    pendingNoticeSealIds,
    lastUnlockedSealId: pendingNoticeSealIds[0] ?? null,
  };

  const mergedLastDay =
    current.lastActiveDayKey !== null && incoming.lastActiveDayKey !== null
      ? Math.max(current.lastActiveDayKey, incoming.lastActiveDayKey)
      : (current.lastActiveDayKey ?? incoming.lastActiveDayKey);

  const mergedLastInteraction =
    current.lastInteractionAtMs !== null && incoming.lastInteractionAtMs !== null
      ? Math.max(current.lastInteractionAtMs, incoming.lastInteractionAtMs)
      : (current.lastInteractionAtMs ?? incoming.lastInteractionAtMs);

  return sanitizePhase1RaisingState({
    v: 1,
    care: mergedCare,
    growthStage: resolvedGrowth.stage,
    lockedBranch: resolvedGrowth.stage === 'stage_1_dew' ? null : (mergedLockedBranch ?? resolvedGrowth.branch),
    seasonalBranchOverride: resolvedGrowth.stage === 'stage_3_master' ? mergedOverride : null,
    activeOuting: mergedActiveOuting,
    outingArchive: mergedArchive,
    outingSequence: Math.max(current.outingSequence, incoming.outingSequence),
    friendVisits: mergedFriends,
    inkSeals: mergedSeals,
    lastActiveDayKey: mergedLastDay,
    lastInteractionAtMs: mergedLastInteraction,
  });
}

function mergeNightEntryLists(
  current: readonly NightRitualEntry[],
  incoming: readonly NightRitualEntry[],
): readonly NightRitualEntry[] {
  const byDate = new Map<string, NightRitualEntry>();
  for (const entry of current) {
    byDate.set(entry.dateKey, entry);
  }
  for (const entry of incoming) {
    const prev = byDate.get(entry.dateKey);
    if (!prev || entry.createdAtMs >= prev.createdAtMs) {
      byDate.set(entry.dateKey, entry);
    }
  }
  return [...byDate.values()]
    .sort((a, b) => a.createdAtMs - b.createdAtMs)
    .slice(-NIGHT_RITUAL_HISTORY_LIMIT);
}

/**
 * Pure atomic restore function: returns exact original references on ANY failure (0-byte mutation).
 */
export function restoreHanjiArchiveBackup(input: {
  readonly rawJson: unknown;
  readonly currentRaising: Phase1RaisingState;
  readonly currentNightEntries: readonly NightRitualEntry[];
  readonly mode?: HanjiBackupRestoreMode;
}): RestoreHanjiBackupResult {
  const mode: HanjiBackupRestoreMode = input.mode === 'replace' ? 'replace' : 'merge';
  const parsed = parseAndValidateHanjiArchiveBackup(input.rawJson);
  if (!parsed.ok) {
    return {
      ok: false,
      errorCode: parsed.errorCode,
      crisisTriggered: parsed.crisisTriggered,
      primaryHotline: parsed.primaryHotline,
      secondaryHotline: parsed.secondaryHotline,
      nextRaising: input.currentRaising,
      nextNightEntries: input.currentNightEntries,
      mutated: false,
    };
  }

  const nextRaising =
    mode === 'replace'
      ? parsed.raising
      : mergeRaisingStates(input.currentRaising, parsed.raising);
  const nextNightEntries =
    mode === 'replace'
      ? parsed.nightEntries
      : mergeNightEntryLists(input.currentNightEntries, parsed.nightEntries);

  return {
    ok: true,
    mode,
    nextRaising,
    nextNightEntries,
    mutated: true,
  };
}

/**
 * Persists a validated backup atomically into Phase1RaisingStore + NightRitual KV storage.
 * On any validation failure, neither store nor storage is touched (0 bytes written).
 */
export function applyHanjiArchiveBackupSync(input: {
  readonly rawJson: unknown;
  readonly raisingStore: Phase1RaisingStore;
  readonly nightStorage: KeyValueStore;
  readonly nightStorageKey?: string;
  readonly mode?: HanjiBackupRestoreMode;
}): RestoreHanjiBackupResult {
  const nightKey = input.nightStorageKey ?? NIGHT_RITUAL_STORAGE_KEY;
  const currentRaising = input.raisingStore.getState();
  const currentNightEntries = loadNightRitualEntriesSync(input.nightStorage, nightKey);

  const restored = restoreHanjiArchiveBackup({
    rawJson: input.rawJson,
    currentRaising,
    currentNightEntries,
    mode: input.mode,
  });

  if (!restored.ok) {
    return restored;
  }

  const nightPersist = replaceNightRitualEntriesSync(
    input.nightStorage,
    restored.nextNightEntries,
    nightKey,
  );
  if (!nightPersist.saved) {
    return {
      ok: false,
      errorCode: nightPersist.crisisTriggered ? 'crisis_content_blocked' : 'storage_write_failed',
      crisisTriggered: nightPersist.crisisTriggered,
      primaryHotline: nightPersist.crisisTriggered ? '109' : undefined,
      secondaryHotline: nightPersist.crisisTriggered ? '1577-0199' : undefined,
      nextRaising: currentRaising,
      nextNightEntries: currentNightEntries,
      mutated: false,
    };
  }

  input.raisingStore.dispatch({ type: 'restoreState', state: restored.nextRaising });
  return {
    ok: true,
    mode: restored.mode,
    nextRaising: input.raisingStore.getState(),
    nextNightEntries: nightPersist.entries,
    mutated: true,
  };
}

const BACKUP_ERROR_I18N_KEY: Readonly<
  Record<HanjiBackupErrorCode, `phase6.backup.error.${HanjiBackupErrorCode}`>
> = {
  empty_input: 'phase6.backup.error.empty_input',
  size_limit_exceeded: 'phase6.backup.error.size_limit_exceeded',
  invalid_json: 'phase6.backup.error.invalid_json',
  nesting_depth_exceeded: 'phase6.backup.error.nesting_depth_exceeded',
  prototype_pollution_detected: 'phase6.backup.error.prototype_pollution_detected',
  invalid_envelope: 'phase6.backup.error.invalid_envelope',
  unsupported_schema_version: 'phase6.backup.error.unsupported_schema_version',
  checksum_mismatch: 'phase6.backup.error.checksum_mismatch',
  invalid_timestamp: 'phase6.backup.error.invalid_timestamp',
  invalid_enum_or_id: 'phase6.backup.error.invalid_enum_or_id',
  crisis_content_blocked: 'phase6.backup.error.crisis_content_blocked',
  storage_write_failed: 'phase6.backup.error.storage_write_failed',
};

export function getHanjiBackupErrorMessage(code: HanjiBackupErrorCode, locale: Locale): string {
  return tIn(locale, BACKUP_ERROR_I18N_KEY[code]);
}
