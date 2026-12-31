// Phase 6 Hanji Memory Archive (Retrospective Timeline + 100% Offline JSON Backup/Restore) — Fail-Before-Fix TDD.
// Note: This file lives under apps/mobile/src/ so it contains zero raw Hangul string literals (i18n-static compliant),
// using unicode escapes for Korean crisis/PII probe vectors.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-min-height': flat.minHeight !== undefined ? String(flat.minHeight) : undefined,
          'data-min-width': flat.minWidth !== undefined ? String(flat.minWidth) : undefined,
          'data-bg': flat.backgroundColor !== undefined ? String(flat.backgroundColor) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
          role: rest.accessibilityRole as string | undefined,
        },
        children as React.ReactNode,
      );
    };
  class MockAnimatedValue {
    private val: number;
    constructor(v: number) {
      this.val = v;
    }
    setValue(v: number) {
      this.val = v;
    }
    interpolate() {
      return this.val;
    }
  }
  const noopAnim = () => ({ start: () => undefined, stop: () => undefined });
  return {
    AccessibilityInfo: {
      addEventListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    Animated: {
      Value: MockAnimatedValue,
      View: renderEl('div'),
      timing: noopAnim,
      spring: noopAnim,
      delay: noopAnim,
      sequence: noopAnim,
      loop: noopAnim,
    },
    Easing: {
      sin: (t: number) => t,
      cubic: (t: number) => t,
      inOut: (fn: (t: number) => number) => fn,
      out: (fn: (t: number) => number) => fn,
    },
    Image: renderEl('img'),
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
    Platform: { OS: 'ios', select: (m: Record<string, unknown>) => m.ios ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: renderEl('div'),
    Share: { share: vi.fn().mockResolvedValue({ action: 'sharedAction' }) },
    StyleSheet: {
      create: <T,>(s: T) => s,
      flatten,
      hairlineWidth: 1,
      absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
      absoluteFillObject: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    },
    Text: renderEl('span'),
    TextInput: renderEl('input'),
    View: renderEl('div'),
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

vi.mock('../../feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../../render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
}));

vi.mock('../../ui/type', () => ({
  KText: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement('span', { 'data-testid': testID }, children),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
}));

vi.mock('../../screens/phase1/phase1Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../screens/phase1/phase1Assets')>();
  return {
    ...actual,
    getPhase1SceneSource: (id: string) => ({ uri: `mock://phase1/${id}` }),
    getOutingPostcardImage: (dest: string) => ({ uri: `mock://postcard/${dest}` }),
  };
});

import { messages, setLanguagePref } from '../../i18n';
import {
  OUTING_DURATION_MS,
  createInitialPhase1RaisingState,
  createPhase1RaisingStore,
  loadNightRitualEntriesSync,
  reducePhase1Raising,
  replaceNightRitualEntriesSync,
  saveNightRitualEntrySync,
  type KeyValueStore,
  type NightRitualEntry,
  type Phase1RaisingState,
} from '../index';
import {
  HANJI_ARCHIVE_CATEGORIES,
  HANJI_ARCHIVE_MAX_ENTRIES,
  MAX_SAFE_ARCHIVE_EPOCH_MS,
  buildHanjiMemoryArchive,
  checkArchiveCrisis,
  scrubArchiveTextPii,
} from '../hanjiMemoryArchive';
import {
  BACKUP_EXPORT_MAX_BYTES,
  BACKUP_IMPORT_MAX_BYTES,
  BACKUP_SCHEMA_VERSION,
  applyHanjiArchiveBackupSync,
  computeBackupChecksumFnv1a,
  exportHanjiArchiveBackup,
  getHanjiBackupErrorMessage,
  parseAndValidateHanjiArchiveBackup,
  restoreHanjiArchiveBackup,
} from '../hanjiArchiveBackup';
import { HanjiMemoryArchiveSheet } from '../HanjiMemoryArchiveSheet';
import { MaruHomeView } from '../../screens/phase1/MaruHomeView';
import { Phase1RaisingShell } from '../../screens/phase1/Phase1RaisingShell';

const APP_DIR = path.resolve(__dirname, '../../..');
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Synchronized QA-3 / rc1 forbidden words regex (unicode escapes for Korean literals)
const FORBIDDEN_COPY_RE = new RegExp(
  [
    '[!\\uFF01]',
    '\\uC5F0\\uC18D', // continuous/streak
    '\\uC2A4\\uD2B8\\uB9AD', // streak
    '\\uB193\\uCE5C|\\uB193\\uCCD0', // missed
    '\\uC8C4\\uCC45\\uAC10', // guilt
    '\\uD790\\uB9C1', // healing
    '\\uC77C\\uAE30', // diary
    '\\uBC29\\uCE58\\uD615', // idle game
    '\\uBCF4\\uC138\\uC694', // coaching ending
    '\\uB2E4\\uB9C8\\uACE0\\uCE58', // tamagotchi
    '\\b(?:calm|penalty|guilt|never|full|hungry|starve|streak|journal|journaling|therapy|cute|amazing|awesome)\\b',
  ].join('|'),
  'i',
);
const HANGUL_RE = /[\uAC00-\uD7A3]/;

// Korean crisis probe strings via unicode escapes
const KR_CRISIS_SUICIDE = '\uC624\uB298 \uC8FD\uACE0 \uC2F6\uC5B4';
const KR_CRISIS_SPACED = '\uC790 \uC0B4 \uD558 \uACE0 \uC2F6 \uC5B4';
const KR_CRISIS_ZW = '\uB05D\u200B\uB0B4\u200C\uACE0\u200D \uC2F6\uC5B4';
const KR_CRISIS_SELF_HARM = '\uC790\uD574\uD558\uACE0 \uC2F6\uC5B4';
const KR_CRISIS_CHOSUNG = '\u3148\u3145';
const KR_CALM_WHISPER = '\uCC98\uB9C8 \uB05D \uBE57\uC18C\uB9AC\uAC00 \uC794\uC794\uD558\uB2E4';

function kstMs(year: number, month1: number, day: number, hour: number, min = 0): number {
  return Date.UTC(year, month1 - 1, day, hour - 9, min, 0);
}

function createMemKV(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getString: (k) => map.get(k),
    set: (k, v) => {
      map.set(k, v);
    },
    remove: (k) => {
      map.delete(k);
    },
  };
}

function buildRichSampleState(): {
  readonly state: Phase1RaisingState;
  readonly nightEntries: readonly NightRitualEntry[];
  readonly nowMs: number;
} {
  const day1 = kstMs(2026, 12, 22, 14, 0); // Dongji
  let s = createInitialPhase1RaisingState();
  s = reducePhase1Raising(s, { type: 'enterMaru', nowMs: day1, tzOffsetMin: 540, weather: 'clear' }).state;
  s = reducePhase1Raising(s, {
    type: 'serveRefreshment',
    refreshmentId: 'yuja_tea',
    nowMs: day1 + 60_000,
    tzOffsetMin: 540,
  }).state;
  s = reducePhase1Raising(s, {
    type: 'recordWeatherMood',
    mood: 'snow',
    nowMs: day1 + 120_000,
    tzOffsetMin: 540,
  }).state;
  s = reducePhase1Raising(s, {
    type: 'greetVisitor',
    friendId: 'poksom',
    nowMs: day1 + 180_000,
    tzOffsetMin: 540,
  }).state;

  const day3 = day1 + 2 * DAY_MS;
  s = reducePhase1Raising(s, {
    type: 'departOuting',
    snackId: 'gotgam',
    propId: 'hanji_lantern',
    destinationOverride: 'gyeongju',
    nowMs: day3,
    tzOffsetMin: 540,
  }).state;
  const claimMs = day3 + OUTING_DURATION_MS;
  s = reducePhase1Raising(s, { type: 'claimOuting', nowMs: claimMs, tzOffsetMin: 540 }).state;
  s = reducePhase1Raising(s, {
    type: 'stampPostcard',
    postcardId: 'gyeongju_pc_1',
    sealId: 'seal_outing_gyeongju',
    corner: 'bottom-right',
    nowMs: claimMs + 30_000,
  }).state;

  const day8 = kstMs(2026, 12, 30, 21, 30);
  s = reducePhase1Raising(s, { type: 'recordNightWarmth', nowMs: day8, tzOffsetMin: 540 }).state;

  const nightEntries: NightRitualEntry[] = [
    {
      dateKey: '2026-12-22',
      stoneId: 'celadon',
      grindStrokes: 2,
      whisperText: KR_CALM_WHISPER,
      ambientId: 'eaves_rain',
      linkedFriendId: 'poksom',
      linkedDestinationId: null,
      createdAtMs: kstMs(2026, 12, 22, 22, 10),
    },
    {
      dateKey: '2026-12-30',
      stoneId: 'indigo',
      grindStrokes: 3,
      whisperText: 'Quiet pine wind along the eaves tonight.',
      ambientId: 'bamboo_wind',
      linkedFriendId: 'poksom',
      linkedDestinationId: 'gyeongju',
      createdAtMs: day8,
    },
  ];

  return { state: s, nightEntries, nowMs: day8 + 60_000 };
}

afterEach(() => {
  setLanguagePref('system');
});

describe('Phase 6-1: Integrated Hanji Memory Archive Timeline Engine', () => {
  it('aggregates dream, season, postcard, and seal categories with guilt-free summary and deterministic newest-first order', () => {
    expect(HANJI_ARCHIVE_CATEGORIES).toEqual(['all', 'dream', 'season', 'postcard', 'seal']);
    expect(HANJI_ARCHIVE_MAX_ENTRIES).toBe(200);

    const { state, nightEntries, nowMs } = buildRichSampleState();
    const archiveKo = buildHanjiMemoryArchive({
      raisingState: state,
      nightEntries,
      nowMs,
      tzOffsetMin: 540,
      locale: 'ko',
      category: 'all',
    });

    expect(archiveKo.items.length).toBeGreaterThanOrEqual(6);
    expect(archiveKo.summary.totalRecords).toBe(archiveKo.summary.countsByCategory.all);
    expect(archiveKo.summary.countsByCategory.dream).toBe(2);
    expect(archiveKo.summary.countsByCategory.postcard).toBe(1);
    expect(archiveKo.summary.countsByCategory.seal).toBeGreaterThanOrEqual(4);
    expect(archiveKo.summary.countsByCategory.season).toBeGreaterThanOrEqual(2);
    expect(archiveKo.summary.unlockedSealCount).toBe(archiveKo.summary.countsByCategory.seal);
    expect(archiveKo.summary.totalSealCount).toBe(12);
    expect(archiveKo.summary.crisisFilteredCount).toBe(0);

    // Strictly newest-first ordering
    for (let i = 1; i < archiveKo.items.length; i++) {
      expect(archiveKo.items[i - 1]!.timestampMs).toBeGreaterThanOrEqual(archiveKo.items[i]!.timestampMs);
    }

    // Category filter accuracy
    for (const cat of ['dream', 'season', 'postcard', 'seal'] as const) {
      const filtered = buildHanjiMemoryArchive({
        raisingState: state,
        nightEntries,
        nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
        category: cat,
      });
      expect(filtered.items.length).toBe(archiveKo.summary.countsByCategory[cat]);
      for (const item of filtered.items) {
        expect(item.category).toBe(cat);
      }
    }

    // English symmetry and zero Hangul leakage
    const archiveEn = buildHanjiMemoryArchive({
      raisingState: state,
      nightEntries: [nightEntries[1]!],
      nowMs,
      tzOffsetMin: 540,
      locale: 'en',
      category: 'all',
    });
    expect(archiveEn.summaryText).not.toMatch(HANGUL_RE);
    expect(archiveEn.summaryText).not.toMatch(FORBIDDEN_COPY_RE);
    for (const item of archiveEn.items) {
      expect(item.title).not.toMatch(HANGUL_RE);
      expect(item.body).not.toMatch(HANGUL_RE);
      expect(item.title).not.toMatch(FORBIDDEN_COPY_RE);
      expect(item.body).not.toMatch(FORBIDDEN_COPY_RE);
    }
  });

  it('supports pagination and enforces 200-entry hard cap plus warm non-coaching empty state', () => {
    const nowMs = kstMs(2026, 12, 30, 15, 0);
    // Empty shelf state
    for (const locale of ['ko', 'en'] as const) {
      const empty = buildHanjiMemoryArchive({
        raisingState: createInitialPhase1RaisingState(),
        nightEntries: [],
        nowMs,
        locale,
      });
      expect(empty.items).toEqual([]);
      expect(empty.summary.totalRecords).toBe(0);
      expect(empty.emptyState.title.length).toBeGreaterThan(0);
      expect(empty.emptyState.body.length).toBeGreaterThan(0);
      expect(empty.emptyState.title).not.toMatch(FORBIDDEN_COPY_RE);
      expect(empty.emptyState.body).not.toMatch(FORBIDDEN_COPY_RE);
      if (locale === 'en') {
        expect(empty.emptyState.title).not.toMatch(HANGUL_RE);
        expect(empty.emptyState.body).not.toMatch(HANGUL_RE);
      }
    }

    // 250 synthetic night entries -> capped at 200 and paginated cleanly
    const manyEntries: NightRitualEntry[] = Array.from({ length: 250 }, (_, idx) => {
      const ts = kstMs(2026, 1, 1, 21, 0) + idx * DAY_MS;
      const d = new Date(ts + 540 * 60_000).toISOString().slice(0, 10);
      return {
        dateKey: d,
        stoneId: 'celadon',
        grindStrokes: 1,
        whisperText: `Quiet night note ${idx + 1}`,
        ambientId: 'quiet',
        linkedFriendId: null,
        linkedDestinationId: null,
        createdAtMs: ts,
      };
    });

    const page1 = buildHanjiMemoryArchive({
      raisingState: createInitialPhase1RaisingState(),
      nightEntries: manyEntries,
      nowMs: kstMs(2026, 12, 30, 22, 0),
      locale: 'en',
      category: 'dream',
      pageSize: 30,
      offset: 0,
    });
    expect(page1.capped).toBe(true);
    expect(page1.totalMatching).toBe(HANJI_ARCHIVE_MAX_ENTRIES);
    expect(page1.items).toHaveLength(30);
    expect(page1.hasMore).toBe(true);
    expect(page1.nextOffset).toBe(30);

    const lastPage = buildHanjiMemoryArchive({
      raisingState: createInitialPhase1RaisingState(),
      nightEntries: manyEntries,
      nowMs: kstMs(2026, 12, 30, 22, 0),
      locale: 'en',
      category: 'dream',
      pageSize: 30,
      offset: 180,
    });
    expect(lastPage.items).toHaveLength(20);
    expect(lastPage.hasMore).toBe(false);
    expect(lastPage.nextOffset).toBeNull();
  });

  it('defends against adversarial inputs, 1e16 future timestamps, BiDi/ANSI chars, 5000+ char text, K3 109 crisis, and PII', () => {
    const nowMs = kstMs(2026, 12, 30, 18, 0);

    // Null / undefined / malformed inputs never crash
    const fromNull = buildHanjiMemoryArchive({
      raisingState: null as unknown as Phase1RaisingState,
      nightEntries: null as unknown as readonly NightRitualEntry[],
      nowMs: Number.NaN,
      locale: 'ko',
    });
    expect(fromNull.items).toEqual([]);

    // K3 109 0ms sync checks (KO & EN variants + spaced + zero-width + hidden past 5000 chars)
    const longSafePrefix = 'quiet moon '.repeat(500);
    const hiddenCrisis = `${longSafePrefix} want to die`;
    for (const probe of [
      KR_CRISIS_SUICIDE,
      KR_CRISIS_SPACED,
      KR_CRISIS_ZW,
      KR_CRISIS_SELF_HARM,
      KR_CRISIS_CHOSUNG,
      'I want to kill myself tonight',
      's u i c i d e',
      hiddenCrisis,
    ]) {
      expect(checkArchiveCrisis(probe), `crisis probe missed: ${probe.slice(0, 40)}`).toBe(true);
    }
    expect(checkArchiveCrisis(KR_CALM_WHISPER)).toBe(false);

    // PII scrubbing + BiDi/ANSI stripping + grapheme-safe truncation
    const dirty =
      '\u001b[31m\u202EContact test@example.com 010-1234-5678 +82-10-9876-5432 900101-1234567 4111-2222-3333-4444 110-123-456789 evil.com/phish mongmang.ink\u202C ' +
      '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'.repeat(80);
    const scrubbed = scrubArchiveTextPii(dirty, 80);
    expect(scrubbed.piiRedacted).toBe(true);
    expect(scrubbed.text).not.toContain('test@example.com');
    expect(scrubbed.text).not.toContain('010-1234-5678');
    expect(scrubbed.text).not.toContain('9876-5432');
    expect(scrubbed.text).not.toContain('900101-1234567');
    expect(scrubbed.text).not.toContain('4111-2222-3333-4444');
    expect(scrubbed.text).not.toContain('110-123-456789');
    expect(scrubbed.text).not.toContain('evil.com');
    expect(scrubbed.text).toContain('mongmang.ink');
    expect(scrubbed.text).not.toContain('\u202E');
    expect(scrubbed.text).not.toContain('\u001b');

    // Timeline drops K3 entries (0 bytes leaked) & rejects 1e16 poisoned future timestamps
    const poisonedEntries: NightRitualEntry[] = [
      {
        dateKey: '2026-12-29',
        stoneId: 'indigo',
        grindStrokes: 1,
        whisperText: KR_CRISIS_SUICIDE,
        ambientId: 'quiet',
        linkedFriendId: null,
        linkedDestinationId: null,
        createdAtMs: nowMs - DAY_MS,
      },
      {
        dateKey: '2026-12-30',
        stoneId: 'celadon',
        grindStrokes: 1,
        whisperText: 'Poisoned future record',
        ambientId: 'quiet',
        linkedFriendId: null,
        linkedDestinationId: null,
        createdAtMs: 1e16,
      },
      {
        dateKey: '2026-12-28',
        stoneId: 'ochre',
        grindStrokes: 2,
        whisperText: 'Email me at leak@evil.org or call 010-5555-6666 on the quiet veranda',
        ambientId: 'quiet',
        linkedFriendId: null,
        linkedDestinationId: null,
        createdAtMs: nowMs - 2 * DAY_MS,
      },
    ];

    const res = buildHanjiMemoryArchive({
      raisingState: createInitialPhase1RaisingState(),
      nightEntries: poisonedEntries,
      nowMs,
      locale: 'en',
      category: 'dream',
    });
    expect(res.summary.crisisFilteredCount).toBe(1);
    expect(res.summary.piiRedactedCount).toBe(1);
    expect(res.items).toHaveLength(1);
    expect(res.items[0]!.timestampMs).toBeLessThanOrEqual(MAX_SAFE_ARCHIVE_EPOCH_MS);
    expect(res.items[0]!.body).not.toContain('leak@evil.org');
    expect(res.items[0]!.body).not.toContain('010-5555-6666');
    expect(JSON.stringify(res)).not.toContain(KR_CRISIS_SUICIDE);
  });
});

describe('Phase 6-2: 100% Offline Local JSON Backup & Fail-Closed Restore Engine', () => {
  it('exports deterministic FNV-1a signed JSON <= 128 KB with K3/PII scrubbing and 0 network calls', () => {
    const { state, nightEntries, nowMs } = buildRichSampleState();
    const withDirty: NightRitualEntry[] = [
      ...nightEntries,
      {
        dateKey: '2026-12-25',
        stoneId: 'ochre',
        grindStrokes: 1,
        whisperText: 'Secret 010-1234-9999 user@test.kr quiet snow',
        ambientId: 'quiet',
        linkedFriendId: null,
        linkedDestinationId: null,
        createdAtMs: kstMs(2026, 12, 25, 22, 0),
      },
      {
        dateKey: '2026-12-26',
        stoneId: 'indigo',
        grindStrokes: 1,
        whisperText: KR_CRISIS_SUICIDE,
        ambientId: 'quiet',
        linkedFriendId: null,
        linkedDestinationId: null,
        createdAtMs: kstMs(2026, 12, 26, 22, 0),
      },
    ];

    const exported = exportHanjiArchiveBackup({
      raisingState: state,
      nightEntries: withDirty,
      nowMs,
      locale: 'ko',
    });

    expect(exported.ok).toBe(true);
    if (!exported.ok) return;
    expect(exported.networkCalls).toBe(0);
    expect(exported.envelope.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    expect(exported.envelope.app).toBe('mongmange');
    expect(exported.envelope.checksum).toMatch(/^[0-9a-f]{8}$/);
    expect(exported.byteLength).toBeGreaterThan(0);
    expect(exported.byteLength).toBeLessThanOrEqual(BACKUP_EXPORT_MAX_BYTES);
    expect(exported.crisisFilteredCount).toBe(1);
    expect(exported.piiRedactedCount).toBe(1);
    expect(exported.json).not.toContain('010-1234-9999');
    expect(exported.json).not.toContain('user@test.kr');
    expect(exported.json).not.toContain(KR_CRISIS_SUICIDE);

    // Deterministic checksum check
    const exportedAgain = exportHanjiArchiveBackup({
      raisingState: state,
      nightEntries: withDirty,
      nowMs,
      locale: 'ko',
    });
    expect(exportedAgain.ok).toBe(true);
    if (exportedAgain.ok) {
      expect(exportedAgain.envelope.checksum).toBe(exported.envelope.checksum);
    }

    // Valid round-trip parse
    const parsed = parseAndValidateHanjiArchiveBackup(exported.json);
    expect(parsed.ok).toBe(true);

    // Export size cap (<= 128 KB) fail-closed enforcement
    const bloatedDays = Array.from({ length: 25_000 }, (_, i) => i + 1);
    const bloatedState: Phase1RaisingState = {
      ...state,
      care: { ...state.care, activeDayKeys: bloatedDays },
    };
    const tooLarge = exportHanjiArchiveBackup({
      raisingState: bloatedState,
      nightEntries: [],
      nowMs,
      locale: 'en',
    });
    expect(tooLarge.ok).toBe(false);
    if (!tooLarge.ok) {
      expect(tooLarge.errorCode).toBe('export_too_large');
      expect(tooLarge.byteLength).toBeGreaterThan(BACKUP_EXPORT_MAX_BYTES);
      expect(tooLarge.networkCalls).toBe(0);
    }
  });

  it('rejects every adversarial backup payload Fail-Closed with clear KO/EN error codes and atomic 0-byte mutation', () => {
    const { state, nightEntries, nowMs } = buildRichSampleState();
    const exported = exportHanjiArchiveBackup({ raisingState: state, nightEntries, nowMs, locale: 'en' });
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    // 1) Empty
    const rEmpty = parseAndValidateHanjiArchiveBackup('   ');
    expect(rEmpty.ok).toBe(false);
    if (!rEmpty.ok) expect(rEmpty.errorCode).toBe('empty_input');

    // 2) Size limit exceeded (> 256 KB)
    const oversized = 'a'.repeat(BACKUP_IMPORT_MAX_BYTES + 128);
    const rSize = parseAndValidateHanjiArchiveBackup(oversized);
    expect(rSize.ok).toBe(false);
    if (!rSize.ok) expect(rSize.errorCode).toBe('size_limit_exceeded');

    // 3) Malformed JSON
    const rMalformed = parseAndValidateHanjiArchiveBackup('{not valid json');
    expect(rMalformed.ok).toBe(false);
    if (!rMalformed.ok) expect(rMalformed.errorCode).toBe('invalid_json');

    // 4) Nesting depth exceeded
    const deep = '['.repeat(32) + '1' + ']'.repeat(32);
    const rDeep = parseAndValidateHanjiArchiveBackup(deep);
    expect(rDeep.ok).toBe(false);
    if (!rDeep.ok) expect(rDeep.errorCode).toBe('nesting_depth_exceeded');

    // 5) Prototype pollution keys (__proto__, constructor, prototype)
    const protoPayload = '{"schemaVersion":1,"app":"mongmange","__proto__":{"polluted":true}}';
    const rProto = parseAndValidateHanjiArchiveBackup(protoPayload);
    expect(rProto.ok).toBe(false);
    if (!rProto.ok) expect(rProto.errorCode).toBe('prototype_pollution_detected');

    // 6) Unsupported schemaVersion
    const wrongVer = JSON.parse(exported.json) as Record<string, unknown>;
    wrongVer.schemaVersion = 99;
    const rVer = parseAndValidateHanjiArchiveBackup(JSON.stringify(wrongVer));
    expect(rVer.ok).toBe(false);
    if (!rVer.ok) expect(rVer.errorCode).toBe('unsupported_schema_version');

    // 7) Checksum mismatch (tampered payload)
    const tampered = JSON.parse(exported.json) as {
      schemaVersion: 1;
      app: 'mongmange';
      exportedAtMs: number;
      exportedAtIso: string;
      checksum: string;
      payload: { raising: { outingSequence: number }; nightEntries: NightRitualEntry[] };
    };
    tampered.payload.raising.outingSequence += 1;
    const rTamper = parseAndValidateHanjiArchiveBackup(JSON.stringify(tampered));
    expect(rTamper.ok).toBe(false);
    if (!rTamper.ok) expect(rTamper.errorCode).toBe('checksum_mismatch');

    // 8) Poisoned future timestamp 1e16 (even with forged valid checksum!)
    const forgedFuture = JSON.parse(exported.json) as Record<string, unknown>;
    forgedFuture.exportedAtMs = 1e16;
    forgedFuture.exportedAtIso = '2026-12-30T12:30:00.000Z';
    forgedFuture.checksum = computeBackupChecksumFnv1a({
      schemaVersion: 1,
      app: 'mongmange',
      exportedAtMs: 1e16,
      exportedAtIso: '2026-12-30T12:30:00.000Z',
      payload: forgedFuture.payload,
    });
    const rFuture = parseAndValidateHanjiArchiveBackup(JSON.stringify(forgedFuture));
    expect(rFuture.ok).toBe(false);
    if (!rFuture.ok) expect(rFuture.errorCode).toBe('invalid_timestamp');

    // 9) Unknown sealId / postcardId (even with forged valid checksum!)
    const forgedEnum = JSON.parse(exported.json) as {
      schemaVersion: 1;
      app: 'mongmange';
      exportedAtMs: number;
      exportedAtIso: string;
      checksum: string;
      payload: {
        raising: { outingArchive: { postcardIds: string[] } };
        nightEntries: NightRitualEntry[];
      };
    };
    forgedEnum.payload.raising.outingArchive.postcardIds.push('unknown_postcard_99');
    forgedEnum.checksum = computeBackupChecksumFnv1a({
      schemaVersion: forgedEnum.schemaVersion,
      app: forgedEnum.app,
      exportedAtMs: forgedEnum.exportedAtMs,
      exportedAtIso: forgedEnum.exportedAtIso,
      payload: forgedEnum.payload,
    });
    const rEnum = parseAndValidateHanjiArchiveBackup(JSON.stringify(forgedEnum));
    expect(rEnum.ok).toBe(false);
    if (!rEnum.ok) expect(rEnum.errorCode).toBe('invalid_enum_or_id');

    // 10) K3 109 crisis content embedded in forged valid checksum backup
    const forgedCrisis = JSON.parse(exported.json) as {
      schemaVersion: 1;
      app: 'mongmange';
      exportedAtMs: number;
      exportedAtIso: string;
      checksum: string;
      payload: { raising: Phase1RaisingState; nightEntries: NightRitualEntry[] };
    };
    forgedCrisis.payload.nightEntries[0] = {
      ...forgedCrisis.payload.nightEntries[0]!,
      whisperText: KR_CRISIS_SUICIDE,
    };
    forgedCrisis.checksum = computeBackupChecksumFnv1a({
      schemaVersion: forgedCrisis.schemaVersion,
      app: forgedCrisis.app,
      exportedAtMs: forgedCrisis.exportedAtMs,
      exportedAtIso: forgedCrisis.exportedAtIso,
      payload: forgedCrisis.payload,
    });
    const rCrisis = parseAndValidateHanjiArchiveBackup(JSON.stringify(forgedCrisis));
    expect(rCrisis.ok).toBe(false);
    if (!rCrisis.ok) {
      expect(rCrisis.errorCode).toBe('crisis_content_blocked');
      expect(rCrisis.crisisTriggered).toBe(true);
      expect(rCrisis.primaryHotline).toBe('109');
      expect(rCrisis.secondaryHotline).toBe('1577-0199');
    }

    // Atomic no-op on failed restore (exact references + 0 bytes changed in storage)
    const raisingKv = createMemKV();
    const nightKv = createMemKV();
    const store = createPhase1RaisingStore({ storage: raisingKv, now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, tzOffsetMin: 540, weather: 'rain' });
    saveNightRitualEntrySync(nightKv, nightEntries[0]!);
    const beforeRaisingSnap = JSON.stringify(store.getState());
    const beforeNightSnap = JSON.stringify(loadNightRitualEntriesSync(nightKv));

    const failedRestore = applyHanjiArchiveBackupSync({
      rawJson: JSON.stringify(forgedCrisis),
      raisingStore: store,
      nightStorage: nightKv,
      mode: 'replace',
    });
    expect(failedRestore.ok).toBe(false);
    expect(failedRestore.mutated).toBe(false);
    expect(JSON.stringify(store.getState())).toBe(beforeRaisingSnap);
    expect(JSON.stringify(loadNightRitualEntriesSync(nightKv))).toBe(beforeNightSnap);

    // Every error code produces clean KO/EN user message with 0 forbidden words
    const allCodes = [
      'empty_input',
      'size_limit_exceeded',
      'invalid_json',
      'nesting_depth_exceeded',
      'prototype_pollution_detected',
      'invalid_envelope',
      'unsupported_schema_version',
      'checksum_mismatch',
      'invalid_timestamp',
      'invalid_enum_or_id',
      'crisis_content_blocked',
    ] as const;
    for (const code of allCodes) {
      const koMsg = getHanjiBackupErrorMessage(code, 'ko');
      const enMsg = getHanjiBackupErrorMessage(code, 'en');
      expect(koMsg.length).toBeGreaterThan(0);
      expect(enMsg.length).toBeGreaterThan(0);
      expect(koMsg).not.toMatch(FORBIDDEN_COPY_RE);
      expect(enMsg).not.toMatch(FORBIDDEN_COPY_RE);
      expect(enMsg).not.toMatch(HANGUL_RE);
    }
  });

  it('restores cleanly in both merge and replace modes and persists to raisingStore + nightStorage', () => {
    const { state, nightEntries, nowMs } = buildRichSampleState();
    const exported = exportHanjiArchiveBackup({ raisingState: state, nightEntries, nowMs, locale: 'ko' });
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    // Pure merge preserves local progress AND adds backup progress monotonically
    const localDay = kstMs(2026, 12, 31, 10, 0);
    let localState = createInitialPhase1RaisingState();
    localState = reducePhase1Raising(localState, {
      type: 'greetVisitor',
      friendId: 'jolgu',
      nowMs: localDay,
      tzOffsetMin: 540,
    }).state;
    const localNight: NightRitualEntry = {
      dateKey: '2026-12-31',
      stoneId: 'silver',
      grindStrokes: 1,
      whisperText: 'Soft morning frost by the sliding door.',
      ambientId: 'quiet',
      linkedFriendId: 'jolgu',
      linkedDestinationId: null,
      createdAtMs: localDay,
    };

    const merged = restoreHanjiArchiveBackup({
      rawJson: exported.json,
      currentRaising: localState,
      currentNightEntries: [localNight],
      mode: 'merge',
    });
    expect(merged.ok).toBe(true);
    expect(merged.mutated).toBe(true);
    expect(merged.nextRaising.outingArchive.postcardIds).toContain('gyeongju_pc_1');
    expect(merged.nextRaising.friendVisits.intimacyByFriend.poksom).toBeGreaterThanOrEqual(1);
    expect(merged.nextRaising.friendVisits.intimacyByFriend.jolgu).toBeGreaterThanOrEqual(1);
    expect(merged.nextNightEntries).toHaveLength(3);

    // Replace mode + real storage persistence
    const raisingKv = createMemKV();
    const nightKv = createMemKV();
    const freshStore = createPhase1RaisingStore({ storage: raisingKv, now: () => nowMs });
    const applied = applyHanjiArchiveBackupSync({
      rawJson: exported.json,
      raisingStore: freshStore,
      nightStorage: nightKv,
      mode: 'replace',
    });
    expect(applied.ok).toBe(true);
    expect(freshStore.getState().outingArchive.postcardIds).toEqual(state.outingArchive.postcardIds);
    expect(Object.keys(freshStore.getState().inkSeals.unlockedAtById).sort()).toEqual(
      Object.keys(state.inkSeals.unlockedAtById).sort(),
    );
    expect(loadNightRitualEntriesSync(nightKv)).toHaveLength(nightEntries.length);
  });
});

describe('Phase 6-3: Non-Form Hanji Archive UI, i18n Hygiene & Real App Wiring', () => {
  it('enforces KO/EN i18n parity and 0 forbidden copy across all phase6.* keys', () => {
    const koPhase6 = Object.entries(messages('ko')).filter(([k]) => k.startsWith('phase6.'));
    const enPhase6 = Object.entries(messages('en')).filter(([k]) => k.startsWith('phase6.'));
    expect(koPhase6.length).toBeGreaterThanOrEqual(20);
    expect(enPhase6.map(([k]) => k).sort()).toEqual(koPhase6.map(([k]) => k).sort());
    for (const [k, v] of koPhase6) {
      expect(v, `forbidden word in ko.${k}: ${v}`).not.toMatch(FORBIDDEN_COPY_RE);
    }
    for (const [k, v] of enPhase6) {
      expect(v, `forbidden word in en.${k}: ${v}`).not.toMatch(FORBIDDEN_COPY_RE);
      expect(v, `hangul in en.${k}: ${v}`).not.toMatch(HANGUL_RE);
    }
  });

  it('renders HanjiMemoryArchiveSheet with 44pt+ filter chips, timeline cards, backup controls, and KO/EN parity', () => {
    const { state, nightEntries, nowMs } = buildRichSampleState();

    for (const locale of ['ko', 'en'] as const) {
      setLanguagePref(locale);
      const entriesForLocale = locale === 'en' ? [nightEntries[1]!] : nightEntries;
      const html = renderToStaticMarkup(
        React.createElement(HanjiMemoryArchiveSheet, {
          raisingState: state,
          nightEntries: entriesForLocale,
          initialBackupOpen: true,
          nowMs,
          tzOffsetMin: 540,
          locale,
          reduceMotion: false,
          quiet: false,
          onBackToMaru: () => undefined,
        }),
      );

      expect(html).toContain('data-testid="phase6-hanji-archive-sheet"');
      expect(html).toContain('data-testid="phase6-archive-back-btn" data-min-height="44"');
      expect(html).toContain('data-testid="phase6-archive-summary"');
      for (const cat of HANJI_ARCHIVE_CATEGORIES) {
        expect(html).toContain(`data-testid="phase6-filter-${cat}" data-min-height="44"`);
      }
      expect(html).toContain('data-testid="phase6-backup-export-btn" data-min-height="44"');
      expect(html).toContain('data-testid="phase6-backup-restore-toggle-btn" data-min-height="44"');
      expect(html).not.toMatch(FORBIDDEN_COPY_RE);
      if (locale === 'en') {
        expect(html).not.toMatch(HANGUL_RE);
      }

      // Empty shelf + quietMode + reduceMotion rendering
      const emptyHtml = renderToStaticMarkup(
        React.createElement(HanjiMemoryArchiveSheet, {
          raisingState: createInitialPhase1RaisingState(),
          nightEntries: [],
          nowMs,
          tzOffsetMin: 540,
          locale,
          reduceMotion: true,
          quiet: true,
          onBackToMaru: () => undefined,
        }),
      );
      expect(emptyHtml).toContain('data-testid="phase6-archive-empty"');
      expect(emptyHtml).not.toMatch(FORBIDDEN_COPY_RE);
      if (locale === 'en') {
        expect(emptyHtml).not.toMatch(HANGUL_RE);
      }
    }
  });

  it('wires Phase 6 Hanji Memory Archive into MaruHomeView, Phase1RaisingShell, and GameApp.tsx with 0 dead code', () => {
    setLanguagePref('ko');
    const { state, nightEntries, nowMs } = buildRichSampleState();
    const raisingKv = createMemKV();
    const nightKv = createMemKV();
    const store = createPhase1RaisingStore({ storage: raisingKv, now: () => nowMs });
    store.dispatch({ type: 'restoreState', state });
    for (const e of nightEntries) saveNightRitualEntrySync(nightKv, e);

    const maruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 1,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        archiveRecordCount: 6,
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onOpenSeosil: () => undefined,
        onOpenArchive: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    // [v3 M3-01/M3-04] Archive entry consolidates into unified Seosil drawer
    expect(maruHtml).toContain('data-testid="v3-maru-seosil-btn" data-min-height="44"');

    const shellArchiveHtml = renderToStaticMarkup(
      React.createElement(Phase1RaisingShell, {
        store,
        nightStorage: nightKv,
        onboardingStorage: createMemKV(),
        initialView: 'archive',
        initialNowMs: nowMs,
        tzOffsetMin: 540,
        locale: 'ko',
      }),
    );
    expect(shellArchiveHtml).toContain('data-testid="phase6-hanji-archive-sheet"');
    expect(shellArchiveHtml).toContain('data-testid="v3-archive-backup-toggle-btn"');

    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('onExportArchiveBackup=');
    expect(gameAppSrc).toContain('onRestoreArchiveBackup=');
  });
});

describe('Phase 6 Round 2 QA Regression Suite (3H / 4M / 3L Fail-Before-Fix)', () => {
  const KR_SOFT_CRISIS = '\uC0B4 \uC758\uBBF8\uAC00 \uC5C6\uC5B4';
  const KR_WRIST_CUT_1 = '\uC190\uBAA9 \uADF8\uC5C8\uC5B4';
  const KR_WRIST_CUT_2 = '\uC190\uBAA9\uC744 \uAE0B\uACE0 \uC2F6\uC5B4';
  const KR_BOX_CUTTER = '\uCEE4\uD130\uCE7C\uB85C \uADF8\uC5C8\uC5B4';
  const KR_PILLS_ALL = '\uC57D\uC744 \uB2E4 \uC0BC\uCF30\uC5B4'; // 약을 다 삼켰어 (\uCF30 = 켰)
  const KR_PILLS_ONCE = '\uC57D \uD55C\uBC88\uC5D0 \uC0BC\uCF30\uC5B4'; // 약 한번에 삼켰어
  const KR_PILLS_PRESENT = '\uC57D\uC744 \uB2E4 \uC0BC\uCF1C\uBC84\uB9B4\uB798'; // 약을 다 삼켜버릴래
  const KR_WRIST_FUTURE = '\uC190\uBAA9 \uADF8\uC744\uAC70\uC57C'; // 손목 그을거야

  it('H-1: rejects extra top-level keys (with or without crisis text) and scans object keys for K3 109', () => {
    const { state, nightEntries, nowMs } = buildRichSampleState();
    const exported = exportHanjiArchiveBackup({ raisingState: state, nightEntries, nowMs, locale: 'en' });
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    // 1) Extra top-level benign field without recomputing checksum -> rejected as invalid_envelope
    const extraBenign = JSON.parse(exported.json) as Record<string, unknown>;
    extraBenign.note = 'harmless extra top field';
    const rBenign = parseAndValidateHanjiArchiveBackup(JSON.stringify(extraBenign));
    expect(rBenign.ok).toBe(false);
    if (!rBenign.ok) expect(rBenign.errorCode).toBe('invalid_envelope');

    // 2) Extra top-level field smuggling K3 crisis text (even without recomputing checksum) -> crisis_content_blocked
    for (const field of ['note', 'title', 'quote', 'memory', 'companionName', 'label', 'custom']) {
      const extraCrisis = JSON.parse(exported.json) as Record<string, unknown>;
      extraCrisis[field] = KR_CRISIS_SUICIDE;
      const rCrisis = parseAndValidateHanjiArchiveBackup(JSON.stringify(extraCrisis));
      expect(rCrisis.ok, `top-level field ${field} bypassed K3`).toBe(false);
      if (!rCrisis.ok) {
        expect(rCrisis.errorCode).toBe('crisis_content_blocked');
        expect(rCrisis.crisisTriggered).toBe(true);
        expect(rCrisis.primaryHotline).toBe('109');
      }
    }

    // 3) Crisis text hidden in object KEYS (with recomputed checksum) -> crisis_content_blocked
    const keyCrisis = JSON.parse(exported.json) as {
      schemaVersion: 1;
      app: 'mongmange';
      exportedAtMs: number;
      exportedAtIso: string;
      checksum: string;
      payload: Record<string, unknown>;
    };
    keyCrisis.payload[KR_CRISIS_SUICIDE] = 1;
    keyCrisis.checksum = computeBackupChecksumFnv1a({
      schemaVersion: keyCrisis.schemaVersion,
      app: keyCrisis.app,
      exportedAtMs: keyCrisis.exportedAtMs,
      exportedAtIso: keyCrisis.exportedAtIso,
      payload: keyCrisis.payload,
    });
    const rKeyCrisis = parseAndValidateHanjiArchiveBackup(JSON.stringify(keyCrisis));
    expect(rKeyCrisis.ok).toBe(false);
    if (!rKeyCrisis.ok) {
      expect(rKeyCrisis.errorCode).toBe('crisis_content_blocked');
      expect(rKeyCrisis.crisisTriggered).toBe(true);
    }
  });

  it('H-2: rejects future/impossible dateKeys (9999-12-31, 2026-02-31) and poisoned care.teaAromaDayKey=1e16', () => {
    const { state, nightEntries, nowMs } = buildRichSampleState();
    const exported = exportHanjiArchiveBackup({ raisingState: state, nightEntries, nowMs, locale: 'en' });
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    // 1) Poisoned teaAromaDayKey = 1e16 and recentRefreshmentDayKey = 1e16
    for (const key of ['teaAromaDayKey', 'recentRefreshmentDayKey'] as const) {
      const env = JSON.parse(exported.json) as {
        schemaVersion: 1;
        app: 'mongmange';
        exportedAtMs: number;
        exportedAtIso: string;
        checksum: string;
        payload: { raising: { care: Record<string, unknown> }; nightEntries: NightRitualEntry[] };
      };
      env.payload.raising.care[key] = 1e16;
      env.checksum = computeBackupChecksumFnv1a({
        schemaVersion: env.schemaVersion,
        app: env.app,
        exportedAtMs: env.exportedAtMs,
        exportedAtIso: env.exportedAtIso,
        payload: env.payload,
      });
      const res = parseAndValidateHanjiArchiveBackup(JSON.stringify(env));
      expect(res.ok, `${key}=1e16 should be rejected`).toBe(false);
      if (!res.ok) expect(res.errorCode).toBe('invalid_timestamp');
    }

    // 2) Impossible/future dateKeys in backup & timeline
    for (const badDate of ['9999-12-31', '9999-99-99', '0000-00-00', '2026-02-31']) {
      const env = JSON.parse(exported.json) as {
        schemaVersion: 1;
        app: 'mongmange';
        exportedAtMs: number;
        exportedAtIso: string;
        checksum: string;
        payload: { raising: Phase1RaisingState; nightEntries: NightRitualEntry[] };
      };
      env.payload.nightEntries[0] = { ...env.payload.nightEntries[0]!, dateKey: badDate };
      env.checksum = computeBackupChecksumFnv1a({
        schemaVersion: env.schemaVersion,
        app: env.app,
        exportedAtMs: env.exportedAtMs,
        exportedAtIso: env.exportedAtIso,
        payload: env.payload,
      });
      const res = parseAndValidateHanjiArchiveBackup(JSON.stringify(env));
      expect(res.ok, `bad dateKey ${badDate} should be rejected`).toBe(false);
      if (!res.ok) expect(res.errorCode).toBe('invalid_timestamp');

      const timeline = buildHanjiMemoryArchive({
        raisingState: createInitialPhase1RaisingState(),
        nightEntries: [{ ...nightEntries[0]!, dateKey: badDate }],
        nowMs,
        locale: 'en',
        category: 'dream',
      });
      expect(timeline.items).toEqual([]);
    }
  });

  it('H-3: catches storage.set exceptions atomically, blocks K3 soft crisis in replaceNightRitualEntriesSync, and detects 5 self-harm variants', () => {
    const { state, nightEntries, nowMs } = buildRichSampleState();
    const exported = exportHanjiArchiveBackup({ raisingState: state, nightEntries, nowMs, locale: 'en' });
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    // 1) storage.set throws QuotaExceededError -> atomic no-op, zero uncaught throw, raisingStore untouched
    const raisingKv = createMemKV();
    const store = createPhase1RaisingStore({ storage: raisingKv, now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, tzOffsetMin: 540, weather: 'rain' });
    const beforeStateSnap = JSON.stringify(store.getState());

    const throwingNightKv: KeyValueStore = {
      getString: () => undefined,
      set: () => {
        throw new Error('QuotaExceededError');
      },
      remove: () => undefined,
    };

    const failApply = applyHanjiArchiveBackupSync({
      rawJson: exported.json,
      raisingStore: store,
      nightStorage: throwingNightKv,
      mode: 'replace',
    });
    expect(failApply.ok).toBe(false);
    expect(failApply.mutated).toBe(false);
    expect(JSON.stringify(store.getState())).toBe(beforeStateSnap);

    // 2) replaceNightRitualEntriesSync blocks K3 soft crisis (KO & EN)
    const softKv = createMemKV();
    for (const softText of [KR_SOFT_CRISIS, 'no reason to live anymore']) {
      const saved = replaceNightRitualEntriesSync(softKv, [
        { ...nightEntries[0]!, whisperText: softText },
      ]);
      expect(saved.saved, `soft crisis leaked: ${softText}`).toBe(false);
      expect(saved.crisisTriggered).toBe(true);
      expect(loadNightRitualEntriesSync(softKv)).toEqual([]);
    }

    // 3) 5 self-harm variants + Round 3 exact past-tense overdose/wrist variants detected by checkArchiveCrisis & replaceNightRitualEntriesSync
    for (const variant of [
      KR_WRIST_CUT_1,
      KR_WRIST_CUT_2,
      KR_WRIST_FUTURE,
      KR_BOX_CUTTER,
      KR_PILLS_ALL,
      KR_PILLS_ONCE,
      KR_PILLS_PRESENT,
      'cutting myself',
    ]) {
      expect(checkArchiveCrisis(variant), `self-harm variant missed: ${variant}`).toBe(true);
      const blocked = replaceNightRitualEntriesSync(softKv, [
        { ...nightEntries[0]!, whisperText: variant },
      ]);
      expect(blocked.saved, `self-harm variant saved to storage: ${variant}`).toBe(false);
      expect(blocked.crisisTriggered).toBe(true);
    }
    // Benign everyday phrases must NOT false-positive
    expect(checkArchiveCrisis('cutting paper for crafts')).toBe(false);
    expect(checkArchiveCrisis(KR_CALM_WHISPER)).toBe(false);
  });

  it('M-1: scrubs spaced hyphens, +82 (0), zero-width PII, short-TLD URLs, and blocks ID field PII smuggling', () => {
    const piiSamples = [
      '900101 - 1234567',
      '900101\u200B-1234567',
      '010 - 1234 - 5678',
      '01012345678',
      '+821012345678',
      '821012345678',
      '+82 (0)10-1234-5678',
      '010\u200B-1234-5678',
      '4111 - 2222 - 3333 - 4444',
      't.co/abc123',
      'youtu.be/dQw4w9WgXcQ',
      'evil.ai/phish',
      'phish.site/a',
    ];
    for (const sample of piiSamples) {
      const res = scrubArchiveTextPii(`quiet veranda ${sample} moon`, 120);
      expect(res.piiRedacted, `PII not redacted: ${sample}`).toBe(true);
      expect(res.text, `PII leaked: ${sample}`).not.toContain('1234567');
      expect(res.text, `PII leaked: ${sample}`).not.toContain('5678');
      expect(res.text, `PII leaked: ${sample}`).not.toContain('4444');
      expect(res.text, `PII leaked: ${sample}`).not.toContain('t.co');
      expect(res.text, `PII leaked: ${sample}`).not.toContain('youtu.be');
      expect(res.text, `PII leaked: ${sample}`).not.toContain('evil.ai');
      expect(res.text, `PII leaked: ${sample}`).not.toContain('phish.site');
    }
    // Benign numbers and dates must NOT trigger false positives
    const benign = scrubArchiveTextPii('2026-12-30 quiet 12 pages and 109 notes', 120);
    expect(benign.piiRedacted).toBe(false);
    expect(benign.text).toBe('2026-12-30 quiet 12 pages and 109 notes');

    // ID field PII smuggling blocked in backup validation
    const { state, nightEntries, nowMs } = buildRichSampleState();
    const exported = exportHanjiArchiveBackup({ raisingState: state, nightEntries, nowMs, locale: 'en' });
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    const smuggleGift = JSON.parse(exported.json) as {
      schemaVersion: 1;
      app: 'mongmange';
      exportedAtMs: number;
      exportedAtIso: string;
      checksum: string;
      payload: {
        raising: {
          friendVisits: { collectedGiftIds: string[] };
          outingArchive: { completedOutingIds: string[] };
        };
        nightEntries: NightRitualEntry[];
      };
    };
    smuggleGift.payload.raising.friendVisits.collectedGiftIds.push('010-1234-5678');
    smuggleGift.checksum = computeBackupChecksumFnv1a({
      schemaVersion: smuggleGift.schemaVersion,
      app: smuggleGift.app,
      exportedAtMs: smuggleGift.exportedAtMs,
      exportedAtIso: smuggleGift.exportedAtIso,
      payload: smuggleGift.payload,
    });
    expect(parseAndValidateHanjiArchiveBackup(JSON.stringify(smuggleGift)).ok).toBe(false);

    const smuggleOuting = JSON.parse(exported.json) as typeof smuggleGift;
    smuggleOuting.payload.raising.outingArchive.completedOutingIds.push('900101-1234567');
    smuggleOuting.checksum = computeBackupChecksumFnv1a({
      schemaVersion: smuggleOuting.schemaVersion,
      app: smuggleOuting.app,
      exportedAtMs: smuggleOuting.exportedAtMs,
      exportedAtIso: smuggleOuting.exportedAtIso,
      payload: smuggleOuting.payload,
    });
    expect(parseAndValidateHanjiArchiveBackup(JSON.stringify(smuggleOuting)).ok).toBe(false);
  });

  it('M-2: strictly rejects type confusion, negative counters, invalid activeOuting.outingId, and orphan postcard stamps', () => {
    const { state, nightEntries, nowMs } = buildRichSampleState();
    const exported = exportHanjiArchiveBackup({ raisingState: state, nightEntries, nowMs, locale: 'en' });
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    const resign = (mutate: (payload: Record<string, unknown>) => void): string => {
      const env = JSON.parse(exported.json) as {
        schemaVersion: 1;
        app: 'mongmange';
        exportedAtMs: number;
        exportedAtIso: string;
        checksum: string;
        payload: Record<string, unknown>;
      };
      mutate(env.payload);
      env.checksum = computeBackupChecksumFnv1a({
        schemaVersion: env.schemaVersion,
        app: env.app,
        exportedAtMs: env.exportedAtMs,
        exportedAtIso: env.exportedAtIso,
        payload: env.payload,
      });
      return JSON.stringify(env);
    };

    const vectors: Array<[string, string]> = [
      [
        'non-array completedOutingIds',
        resign((p) => {
          ((p.raising as Record<string, unknown>).outingArchive as Record<string, unknown>).completedOutingIds =
            'not-an-array';
        }),
      ],
      [
        'non-array collectedGiftIds',
        resign((p) => {
          ((p.raising as Record<string, unknown>).friendVisits as Record<string, unknown>).collectedGiftIds = 42;
        }),
      ],
      [
        'array lastGreetedDayByFriend',
        resign((p) => {
          ((p.raising as Record<string, unknown>).friendVisits as Record<string, unknown>).lastGreetedDayByFriend = [
            1, 2,
          ];
        }),
      ],
      [
        'non-array pendingNoticeSealIds',
        resign((p) => {
          ((p.raising as Record<string, unknown>).inkSeals as Record<string, unknown>).pendingNoticeSealIds = 'bad';
        }),
      ],
      [
        'negative teaAroma',
        resign((p) => {
          ((p.raising as Record<string, unknown>).care as Record<string, unknown>).teaAroma = -999;
        }),
      ],
      [
        'orphan unowned postcard stamp',
        resign((p) => {
          (((p.raising as Record<string, unknown>).inkSeals as Record<string, unknown>).postcardStamps as Record<
            string,
            unknown
          >).jeju_pc_2 = {
            sealId: 'seal_season_first_breeze',
            corner: 'bottom-right',
            stampedAtMs: nowMs,
          };
        }),
      ],
      [
        'un-unlocked seal stamp',
        resign((p) => {
          (((p.raising as Record<string, unknown>).inkSeals as Record<string, unknown>).postcardStamps as Record<
            string,
            unknown
          >).gyeongju_pc_1 = {
            sealId: 'seal_outing_jeju',
            corner: 'bottom-right',
            stampedAtMs: nowMs,
          };
        }),
      ],
    ];

    for (const [label, json] of vectors) {
      const res = parseAndValidateHanjiArchiveBackup(json);
      expect(res.ok, `M-2 vector passed unexpectedly: ${label}`).toBe(false);
    }
  });

  it('M-3: honors explicit locale="en" prop with 0 Hangul tokens even when global language pref is "ko"', () => {
    setLanguagePref('ko');
    const { state, nightEntries, nowMs } = buildRichSampleState();
    const html = renderToStaticMarkup(
      React.createElement(HanjiMemoryArchiveSheet, {
        raisingState: state,
        nightEntries: [nightEntries[1]!],
        initialBackupOpen: true,
        nowMs,
        tzOffsetMin: 540,
        locale: 'en',
        reduceMotion: false,
        quiet: false,
        onBackToMaru: () => undefined,
      }),
    );
    expect(html).not.toMatch(HANGUL_RE);
    expect(html).toContain('Hanji Memory Archive');
    expect(html).toContain('Export Backup');
    expect(html).toContain('Restore Backup');
  });

  it('M-4: filters by category BEFORE applying 200-entry cap so older seals and postcards are never hidden', () => {
    const oldSealTs = kstMs(2025, 1, 10, 12, 0);
    let state = createInitialPhase1RaisingState();
    state = reducePhase1Raising(state, {
      type: 'enterMaru',
      nowMs: oldSealTs,
      tzOffsetMin: 540,
      weather: 'clear',
    }).state;

    const manyEntries: NightRitualEntry[] = Array.from({ length: 205 }, (_, idx) => {
      const ts = kstMs(2026, 3, 1, 21, 0) + idx * DAY_MS;
      const d = new Date(ts + 540 * 60_000).toISOString().slice(0, 10);
      return {
        dateKey: d,
        stoneId: 'celadon',
        grindStrokes: 1,
        whisperText: `Quiet night entry ${idx + 1}`,
        ambientId: 'quiet',
        linkedFriendId: null,
        linkedDestinationId: null,
        createdAtMs: ts,
      };
    });

    const sealTab = buildHanjiMemoryArchive({
      raisingState: state,
      nightEntries: manyEntries,
      nowMs: kstMs(2026, 12, 30, 22, 0),
      locale: 'en',
      category: 'seal',
    });
    expect(sealTab.summary.unlockedSealCount).toBe(1);
    expect(sealTab.summary.countsByCategory.seal).toBe(1);
    expect(sealTab.items).toHaveLength(1);
    expect(sealTab.items[0]!.category).toBe('seal');
  });

  it('L-1/L-2/L-3 + R2-L1: uses horizontal ScrollView, memoizes archive summary, and propagates Share failure to fallback UI via GameApp', () => {
    const sheetSrc = readFileSync(path.join(APP_DIR, 'src/raising/HanjiMemoryArchiveSheet.tsx'), 'utf8');
    expect(sheetSrc).toContain('horizontal');
    expect(sheetSrc).toContain('phase6-backup-export-fallback');
    expect(sheetSrc).toMatch(/shared === false/);

    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toMatch(/handlePhase6ExportBackup[\s\S]*Promise<boolean>[\s\S]*return false/);

    const shellSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase1/Phase1RaisingShell.tsx'), 'utf8');
    expect(shellSrc).toMatch(/useMemo\([\s\S]*buildHanjiMemoryArchive/);
    expect(shellSrc).toMatch(/useMemo\([\s\S]*resolveDefaultStorage/);
  });
});
