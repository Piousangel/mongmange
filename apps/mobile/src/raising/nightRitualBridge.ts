// Phase 1 낮 키우기 ↔ Phase 2 밤 비-폼 벼루/한지 리추얼 양방향 코어 브리지.
// - Phase1RaisingState의 실제 오늘 기록(teaAroma · heartWarmth · friendVisits · outingArchive · activeOuting · growthBranch)을 읽어
//   밤 한지 서사 1줄을 생성한다(quiet === true 시 완전 중립 고요 문구).
// - K3 109 위기안전 0ms 동기 fail-closed 가드(evaluateWorryCrisis): 위기 감지 시 디스크/스토리지/메모리 저장 0건.
// - saveNightRitualEntryAsync: raisingStore.ts와 동일한 WeakMap 키별 직렬화 + .catch(() => undefined)(unhandledRejection 0건).
import type { InkMoodId } from '../data/worldBible';
import { isCoreAnyCrisisText } from '../game/crisisFlow';
import {
  evaluateWorryCrisis,
  normalizeCrisisProbeVariants,
  type WorryCrisisResult,
} from '../game/worryCrisisGuard';
import { tIn, type Locale } from '../i18n';
import { OUTING_DESTINATIONS, isOutingDestinationId, type OutingDestinationId } from './bojagiOuting';
import type { GrowthBranchId } from './growthBranching';
import { MUNGSIL_CAST, isMungsilVisitorId, type MungsilVisitorId, type RefreshmentId } from './mungsilCast';
import {
  getResolvedGrowth,
  type AsyncKeyValueStore,
  type KeyValueStore,
  type Phase1RaisingState,
} from './raisingStore';
import { REFRESHMENT_CATALOG, isValidEpochMs } from './refreshments';

export const NIGHT_RITUAL_STORAGE_KEY = 'mongmang.phase2.nightRitual.v1';
export const NIGHT_GRIND_MAX_STROKES = 3;
export const NIGHT_WHISPER_MAX_CHARS = 80;
export const NIGHT_RITUAL_HISTORY_LIMIT = 60;

export const INK_STONE_IDS = ['ochre', 'celadon', 'vermilion', 'indigo', 'silver'] as const;
export type InkStoneId = (typeof INK_STONE_IDS)[number];

export const NIGHT_AMBIENT_IDS = ['quiet', 'eaves_rain', 'bamboo_wind'] as const;
export type NightAmbientId = (typeof NIGHT_AMBIENT_IDS)[number];

export interface InkStoneSpec {
  readonly id: InkStoneId;
  readonly widgetMoodId: InkMoodId;
  /** WCAG AA 대비를 충족하는 텍스트/강조용 먹빛 hex */
  readonly inkHex: string;
  /** 벼루 먹물 위 반투명 방사형 수채 번짐용 RGB(r,g,b) */
  readonly washRgb: readonly [number, number, number];
}

export const INK_STONE_CATALOG: Readonly<Record<InkStoneId, InkStoneSpec>> = {
  ochre: {
    id: 'ochre',
    widgetMoodId: 'amber',
    inkHex: '#7A4E18',
    washRgb: [164, 114, 46],
  },
  celadon: {
    id: 'celadon',
    widgetMoodId: 'celadon',
    inkHex: '#2A5045',
    washRgb: [62, 118, 102],
  },
  vermilion: {
    id: 'vermilion',
    widgetMoodId: 'plum',
    inkHex: '#9A3324',
    washRgb: [168, 62, 46],
  },
  indigo: {
    id: 'indigo',
    widgetMoodId: 'indigo',
    inkHex: '#253752',
    washRgb: [46, 68, 102],
  },
  silver: {
    id: 'silver',
    widgetMoodId: 'mist',
    inkHex: '#4E4B47',
    washRgb: [122, 120, 116],
  },
};

export interface NightRitualEntry {
  readonly dateKey: string;
  readonly stoneId: InkStoneId;
  readonly grindStrokes: number;
  readonly whisperText: string;
  readonly ambientId: NightAmbientId;
  readonly linkedFriendId: MungsilVisitorId | null;
  readonly linkedDestinationId: OutingDestinationId | null;
  readonly createdAtMs: number;
}

export interface Phase1EveningLinks {
  readonly linkedFriendId: MungsilVisitorId | null;
  readonly linkedDestinationId: OutingDestinationId | null;
  readonly recentRefreshmentId: RefreshmentId | null;
  readonly growthBranch: GrowthBranchId | null;
  readonly teaAroma: number;
  readonly heartWarmth: number;
}

export interface NightRitualCommitResult {
  readonly ok: boolean;
  readonly crisisTriggered: boolean;
  readonly crisis: WorryCrisisResult;
  readonly entry: NightRitualEntry | null;
}

export function isInkStoneId(v: unknown): v is InkStoneId {
  return typeof v === 'string' && (INK_STONE_IDS as readonly string[]).includes(v);
}

export function isNightAmbientId(v: unknown): v is NightAmbientId {
  return typeof v === 'string' && (NIGHT_AMBIENT_IDS as readonly string[]).includes(v);
}

/** 로컬 시각 기준 YYYY-MM-DD 키 생성(결정적, tzOffsetMin 주입) */
export function toLocalDateKey(nowMs: number, tzOffsetMin = 540): string {
  const safeMs = isValidEpochMs(nowMs) ? nowMs : Date.UTC(2026, 11, 29, 12, 0, 0);
  const safeTz = Number.isFinite(tzOffsetMin) ? Math.round(tzOffsetMin) : 540;
  return new Date(safeMs + safeTz * 60_000).toISOString().slice(0, 10);
}

/** 0ms 동기 K3 위기안전 fail-closed 평가(저장 0건) */
export function evaluateNightWhisperSafety(rawText: string): WorryCrisisResult {
  return evaluateWorryCrisis(rawText);
}

/** Phase 1 낮 상태에서 오늘 밤 연계할 친구 · 명소 · 다과 · 성장 분기를 결정적으로 추출한다 */
export function extractPhase1EveningLinks(
  state: Phase1RaisingState,
  quiet = false,
): Phase1EveningLinks {
  const growth = getResolvedGrowth(state);
  if (quiet) {
    return {
      linkedFriendId: null,
      linkedDestinationId: null,
      recentRefreshmentId: null,
      growthBranch: growth.branch,
      teaAroma: state.care.teaAroma,
      heartWarmth: state.care.heartWarmth,
    };
  }

  // 가장 최근 인사한 친구 또는 친밀도가 가장 높은 친구
  let linkedFriendId: MungsilVisitorId | null = null;
  let bestDay = -Infinity;
  for (const [fid, day] of Object.entries(state.friendVisits.lastGreetedDayByFriend)) {
    if (isMungsilVisitorId(fid) && typeof day === 'number' && Number.isFinite(day) && day > bestDay) {
      bestDay = day;
      linkedFriendId = fid;
    }
  }
  if (!linkedFriendId) {
    let bestIntimacy = 0;
    for (const [fid, val] of Object.entries(state.friendVisits.intimacyByFriend)) {
      if (isMungsilVisitorId(fid) && typeof val === 'number' && val > bestIntimacy) {
        bestIntimacy = val;
        linkedFriendId = fid;
      }
    }
  }

  // 진행 중·귀환한 외출 명소 또는 최근 방문 명소
  let linkedDestinationId: OutingDestinationId | null = null;
  if (state.activeOuting && isOutingDestinationId(state.activeOuting.destinationId)) {
    linkedDestinationId = state.activeOuting.destinationId;
  } else if (state.outingArchive.visitedDestinations.length > 0) {
    const last = state.outingArchive.visitedDestinations[state.outingArchive.visitedDestinations.length - 1];
    if (isOutingDestinationId(last)) linkedDestinationId = last;
  }

  return {
    linkedFriendId,
    linkedDestinationId,
    recentRefreshmentId: state.care.recentRefreshmentId,
    growthBranch: growth.branch,
    teaAroma: state.care.teaAroma,
    heartWarmth: state.care.heartWarmth,
  };
}

const EN_REFRESHMENT_SHORT: Readonly<Record<RefreshmentId, string>> = {
  yuja_tea: 'yuja tea',
  yakgwa: 'honey yakgwa',
  gotgam: 'dried persimmon',
  warm_rice_cake: 'warm rice cake',
};

const EN_CAST_SHORT: Readonly<Record<MungsilVisitorId, string>> = {
  poksom: 'Poksom',
  jolgu: 'Jolgu',
  ppogwin: 'Ppogwin',
  dotolryeong: 'Dotolryeong',
};

const EN_DEST_SHORT: Readonly<Record<OutingDestinationId, string>> = {
  gyeongju: 'Gyeongju',
  andong: 'Andong Hahoe',
  jeju: 'Jeju Camellia Path',
};

const BRANCH_PROMPT_KEY: Readonly<Record<GrowthBranchId, `phase2.prompt.branch.${GrowthBranchId}`>> = {
  amber_teahouse: 'phase2.prompt.branch.amber_teahouse',
  celadon_wanderer: 'phase2.prompt.branch.celadon_wanderer',
  plum_poet: 'phase2.prompt.branch.plum_poet',
  indigo_stargazer: 'phase2.prompt.branch.indigo_stargazer',
};

/**
 * Phase 1 낮 기록을 밤 벼루 서사 1줄로 자연스럽게 연결한다.
 * - quiet === true 시 완전 중립 고요 문구 반환(방문/외출/다과 미노출).
 * - QA-3 금지어 · 느낌표(!) · 코칭 어조 · en 로캘 한글 0건.
 */
export function buildEveningPromptFromPhase1(
  state: Phase1RaisingState,
  locale: Locale,
  quiet: boolean,
): string {
  if (quiet) {
    return tIn(locale, 'phase2.prompt.quiet');
  }

  const links = extractPhase1EveningLinks(state, false);
  const friendName = links.linkedFriendId
    ? locale === 'en'
      ? EN_CAST_SHORT[links.linkedFriendId]
      : MUNGSIL_CAST[links.linkedFriendId].name
    : null;
  const destName = links.linkedDestinationId
    ? locale === 'en'
      ? EN_DEST_SHORT[links.linkedDestinationId]
      : (OUTING_DESTINATIONS[links.linkedDestinationId].region.split(' ').pop() ??
        OUTING_DESTINATIONS[links.linkedDestinationId].region)
    : null;
  const treatName = links.recentRefreshmentId
    ? locale === 'en'
      ? EN_REFRESHMENT_SHORT[links.recentRefreshmentId]
      : REFRESHMENT_CATALOG[links.recentRefreshmentId].name
    : null;

  if (destName && friendName) {
    return tIn(locale, 'phase2.prompt.destFriend', { dest: destName, friend: friendName });
  }
  if (friendName && treatName) {
    return tIn(locale, 'phase2.prompt.friendTreat', { friend: friendName, treat: treatName });
  }
  if (destName) {
    return tIn(locale, 'phase2.prompt.destOnly', { dest: destName });
  }
  if (treatName && links.teaAroma > 0) {
    return tIn(locale, 'phase2.prompt.treatOnly', { treat: treatName });
  }
  if (links.growthBranch) {
    return tIn(locale, BRANCH_PROMPT_KEY[links.growthBranch]);
  }
  if (links.heartWarmth > 0) {
    return tIn(locale, 'phase2.prompt.warmth');
  }
  return tIn(locale, 'phase2.prompt.default');
}

/** 달빛 휴식 상단 리본용 짧은 낮 마루 연계 요약(390px 한 줄 무생략) */
export function buildEveningShortSummaryFromPhase1(
  state: Phase1RaisingState,
  locale: Locale,
  quiet: boolean,
): string {
  if (quiet) {
    return tIn(locale, 'phase2.slumber.quietSummary');
  }
  const links = extractPhase1EveningLinks(state, false);
  const friendName = links.linkedFriendId
    ? locale === 'en'
      ? EN_CAST_SHORT[links.linkedFriendId]
      : MUNGSIL_CAST[links.linkedFriendId].name
    : null;
  const destName = links.linkedDestinationId
    ? locale === 'en'
      ? EN_DEST_SHORT[links.linkedDestinationId]
      : (OUTING_DESTINATIONS[links.linkedDestinationId].region.split(' ').pop() ??
        OUTING_DESTINATIONS[links.linkedDestinationId].region)
    : null;
  const treatName = links.recentRefreshmentId
    ? locale === 'en'
      ? EN_REFRESHMENT_SHORT[links.recentRefreshmentId]
      : REFRESHMENT_CATALOG[links.recentRefreshmentId].name
    : null;

  if (destName && friendName) {
    return tIn(locale, 'phase2.slumber.pairSummary', { first: destName, second: friendName });
  }
  if (friendName && treatName) {
    return tIn(locale, 'phase2.slumber.pairSummary', { first: friendName, second: treatName });
  }
  if (destName) return destName;
  if (friendName) return friendName;
  if (treatName) return treatName;
  return tIn(locale, 'phase2.slumber.quietSummary');
}

/**
 * Contextual slumber header line (Round 2 A-H2 / B-M1):
 * - Outing destination present -> "{dest} 다녀온 밤" / "Night After {dest}"
 * - Friend or refreshment present (no outing) -> "{summary} 머문 밤" / "Quiet Night with {summary}"
 * - Neither (fresh day or quiet) -> "고요한 밤의 서실" / "Quiet night study" standalone (0 malformed suffix)
 */
export function buildSlumberHeaderSummaryFromPhase1(
  state: Phase1RaisingState,
  locale: Locale,
  quiet: boolean,
): string {
  if (quiet) {
    return tIn(locale, 'phase2.slumber.quietSummary');
  }
  const links = extractPhase1EveningLinks(state, false);
  const friendName = links.linkedFriendId
    ? locale === 'en'
      ? EN_CAST_SHORT[links.linkedFriendId]
      : MUNGSIL_CAST[links.linkedFriendId].name
    : null;
  const destName = links.linkedDestinationId
    ? locale === 'en'
      ? EN_DEST_SHORT[links.linkedDestinationId]
      : (OUTING_DESTINATIONS[links.linkedDestinationId].region.split(' ').pop() ??
        OUTING_DESTINATIONS[links.linkedDestinationId].region)
    : null;
  const treatName = links.recentRefreshmentId
    ? locale === 'en'
      ? EN_REFRESHMENT_SHORT[links.recentRefreshmentId]
      : REFRESHMENT_CATALOG[links.recentRefreshmentId].name
    : null;

  if (destName) {
    return tIn(locale, 'phase2.slumber.dayPrefix', { summary: destName });
  }
  if (friendName && treatName) {
    const pair = tIn(locale, 'phase2.slumber.pairSummary', { first: friendName, second: treatName });
    return tIn(locale, 'phase2.slumber.stayPrefix', { summary: pair });
  }
  if (friendName) {
    return tIn(locale, 'phase2.slumber.stayPrefix', { summary: friendName });
  }
  if (treatName) {
    return tIn(locale, 'phase2.slumber.stayPrefix', { summary: treatName });
  }
  return tIn(locale, 'phase2.slumber.quietSummary');
}

export function sanitizeNightRitualEntry(raw: unknown): NightRitualEntry | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.dateKey)) return null;
  if (!isInkStoneId(o.stoneId)) return null;
  if (!isNightAmbientId(o.ambientId)) return null;
  if (!isValidEpochMs(o.createdAtMs)) return null;
  const rawWhisper = typeof o.whisperText === 'string' ? o.whisperText : '';
  // 디스크에서 복원 시에도 80자 절단 이전 전체 원본으로 위기 문구를 fail-closed 방어
  if (rawWhisper.length > 0 && evaluateWorryCrisis(rawWhisper).triggered) return null;
  const whisperText = rawWhisper.trim().slice(0, NIGHT_WHISPER_MAX_CHARS);

  const grindStrokes =
    typeof o.grindStrokes === 'number' && Number.isFinite(o.grindStrokes)
      ? Math.max(0, Math.min(NIGHT_GRIND_MAX_STROKES, Math.floor(o.grindStrokes)))
      : 0;

  return {
    dateKey: o.dateKey,
    stoneId: o.stoneId,
    grindStrokes,
    whisperText,
    ambientId: o.ambientId,
    linkedFriendId:
      typeof o.linkedFriendId === 'string' && isMungsilVisitorId(o.linkedFriendId) ? o.linkedFriendId : null,
    linkedDestinationId:
      typeof o.linkedDestinationId === 'string' && isOutingDestinationId(o.linkedDestinationId)
        ? o.linkedDestinationId
        : null,
    createdAtMs: Math.floor(o.createdAtMs),
  };
}

export function parseNightRitualEntries(raw: string | null | undefined): readonly NightRitualEntry[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const entries: NightRitualEntry[] = [];
    for (const item of parsed) {
      const clean = sanitizeNightRitualEntry(item);
      if (clean) entries.push(clean);
    }
    return entries.slice(-NIGHT_RITUAL_HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function mergeNightRitualEntry(
  prev: readonly NightRitualEntry[],
  nextEntry: NightRitualEntry,
): readonly NightRitualEntry[] {
  const filtered = prev.filter((e) => e.dateKey !== nextEntry.dateKey);
  return [...filtered, nextEntry].slice(-NIGHT_RITUAL_HISTORY_LIMIT);
}

/**
 * 0ms 동기 K3 위기 가드 + NightRitualEntry 검증 생성.
 * - [M-1] 80자 절단(slice) 이전의 전체 원본 입력(rawWhisper)에 대해 먼저 evaluateWorryCrisis를 실행한다(비문자열 포함 fail-closed).
 * - 위기 문구 감지 시 ok=false, crisisTriggered=true, entry=null 반환(저장 절대 금지).
 */
export function buildSafeNightRitualEntry(input: {
  readonly state: Phase1RaisingState;
  readonly stoneId: InkStoneId;
  readonly grindStrokes: number;
  readonly whisperText: string;
  readonly ambientId: NightAmbientId;
  readonly nowMs: number;
  readonly tzOffsetMin?: number;
  readonly quiet?: boolean;
}): NightRitualCommitResult {
  if (typeof input.whisperText !== 'string') {
    return {
      ok: false,
      crisisTriggered: false,
      crisis: evaluateWorryCrisis(''),
      entry: null,
    };
  }
  const rawWhisper = input.whisperText;
  const crisis = evaluateWorryCrisis(rawWhisper);
  if (crisis.triggered) {
    return {
      ok: false,
      crisisTriggered: true,
      crisis,
      entry: null,
    };
  }
  const trimmed = rawWhisper.trim().slice(0, NIGHT_WHISPER_MAX_CHARS);

  const safeNowMs = isValidEpochMs(input.nowMs) ? Math.floor(input.nowMs) : Date.UTC(2026, 11, 29, 13, 0, 0);
  const links = extractPhase1EveningLinks(input.state, Boolean(input.quiet));
  const entry: NightRitualEntry = {
    dateKey: toLocalDateKey(safeNowMs, input.tzOffsetMin),
    stoneId: isInkStoneId(input.stoneId) ? input.stoneId : 'celadon',
    grindStrokes: Math.max(0, Math.min(NIGHT_GRIND_MAX_STROKES, Math.floor(input.grindStrokes || 0))),
    whisperText: trimmed,
    ambientId: isNightAmbientId(input.ambientId) ? input.ambientId : 'quiet',
    linkedFriendId: links.linkedFriendId,
    linkedDestinationId: links.linkedDestinationId,
    createdAtMs: safeNowMs,
  };

  return {
    ok: true,
    crisisTriggered: false,
    crisis,
    entry,
  };
}

/** 동기 KV 저장(K3 fail-closed: 위기 문구는 절대 저장하지 않는다) */
export function saveNightRitualEntrySync(
  storage: KeyValueStore,
  entry: NightRitualEntry,
  key = NIGHT_RITUAL_STORAGE_KEY,
): { readonly saved: boolean; readonly crisisTriggered: boolean } {
  const crisis = evaluateWorryCrisis(entry.whisperText);
  if (crisis.triggered) {
    return { saved: false, crisisTriggered: true };
  }
  const clean = sanitizeNightRitualEntry(entry);
  if (!clean) {
    return { saved: false, crisisTriggered: false };
  }
  const prev = parseNightRitualEntries(storage.getString(key));
  const merged = mergeNightRitualEntry(prev, clean);
  storage.set(key, JSON.stringify(merged));
  return { saved: true, crisisTriggered: false };
}

export function loadNightRitualEntriesSync(
  storage: KeyValueStore,
  key = NIGHT_RITUAL_STORAGE_KEY,
): readonly NightRitualEntry[] {
  try {
    return parseNightRitualEntries(storage.getString(key));
  } catch {
    return [];
  }
}

function hasAnyNightCrisis(rawText: string): boolean {
  if (rawText.trim().length === 0) return false;
  if (evaluateWorryCrisis(rawText).triggered) return true;
  const variants = normalizeCrisisProbeVariants(rawText);
  return (
    isCoreAnyCrisisText(variants.normalized) ||
    isCoreAnyCrisisText(variants.spaced) ||
    isCoreAnyCrisisText(variants.compact)
  );
}

/**
 * 원자적 복원용 밤 기록 전체 교체 저장(K3 109 strong+soft 0ms fail-closed + storage.set 예외 시 원자적 no-op).
 */
export function replaceNightRitualEntriesSync(
  storage: KeyValueStore,
  entries: readonly NightRitualEntry[],
  key = NIGHT_RITUAL_STORAGE_KEY,
): { readonly saved: boolean; readonly crisisTriggered: boolean; readonly entries: readonly NightRitualEntry[] } {
  const cleaned: NightRitualEntry[] = [];
  for (const rawEntry of entries) {
    if (typeof rawEntry?.whisperText === 'string' && hasAnyNightCrisis(rawEntry.whisperText)) {
      return { saved: false, crisisTriggered: true, entries: loadNightRitualEntriesSync(storage, key) };
    }
    const clean = sanitizeNightRitualEntry(rawEntry);
    if (clean) cleaned.push(clean);
  }
  const deduped = new Map<string, NightRitualEntry>();
  for (const entry of cleaned) {
    const prev = deduped.get(entry.dateKey);
    if (!prev || entry.createdAtMs >= prev.createdAtMs) {
      deduped.set(entry.dateKey, entry);
    }
  }
  const normalized = [...deduped.values()]
    .sort((a, b) => a.createdAtMs - b.createdAtMs)
    .slice(-NIGHT_RITUAL_HISTORY_LIMIT);
  try {
    storage.set(key, JSON.stringify(normalized));
    return { saved: true, crisisTriggered: false, entries: normalized };
  } catch {
    return { saved: false, crisisTriggered: false, entries: loadNightRitualEntriesSync(storage, key) };
  }
}

export async function loadNightRitualEntriesAsync(
  storage: AsyncKeyValueStore,
  key = NIGHT_RITUAL_STORAGE_KEY,
): Promise<readonly NightRitualEntry[]> {
  try {
    const raw = await storage.getItem(key);
    return parseNightRitualEntries(raw);
  } catch {
    return [];
  }
}

const asyncNightSaveQueues = new WeakMap<AsyncKeyValueStore, Map<string, Promise<void>>>();

/**
 * 키별 직렬화 큐 + `.catch(() => undefined)`(unhandledRejection 0건) 비동기 영속 저장.
 * - K3 109 fail-closed: 위기 문구가 포함된 entry는 0ms 동기로 차단하며 setItem을 절대 호출하지 않는다.
 */
export function saveNightRitualEntryAsync(
  storage: AsyncKeyValueStore,
  entry: NightRitualEntry,
  key = NIGHT_RITUAL_STORAGE_KEY,
): Promise<{ readonly saved: boolean; readonly crisisTriggered: boolean }> {
  // 0ms 동기 K3 위기 가드: 저장소에 단 1바이트도 기록하지 않음
  const crisis = evaluateWorryCrisis(entry.whisperText);
  if (crisis.triggered) {
    return Promise.resolve({ saved: false, crisisTriggered: true });
  }
  const clean = sanitizeNightRitualEntry(entry);
  if (!clean) {
    return Promise.resolve({ saved: false, crisisTriggered: false });
  }

  let byKey = asyncNightSaveQueues.get(storage);
  if (!byKey) {
    byKey = new Map<string, Promise<void>>();
    asyncNightSaveQueues.set(storage, byKey);
  }

  const prev = byKey.get(key) ?? Promise.resolve();
  const next = prev
    .catch(() => undefined)
    .then(async () => {
      const existing = await loadNightRitualEntriesAsync(storage, key);
      const merged = mergeNightRitualEntry(existing, clean);
      await storage.setItem(key, JSON.stringify(merged));
      return { saved: true as const, crisisTriggered: false as const };
    });

  const settled: Promise<void> = next
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      if (byKey?.get(key) === settled) {
        byKey.delete(key);
      }
    });
  byKey.set(key, settled);
  return next;
}
