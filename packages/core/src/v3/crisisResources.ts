// K3 위기 안전 바닥(heart-grain-48 8-0 · 8-4 · 8-4-1 · 8-5 · 8-6, DECISIONS 11-25).
// 정본 데이터: docs/ops/crisis-resources.v1.json(오프라인 번들 사본: ./data/crisis-resources.v1.json).
// 나라 판정은 기기 지역 설정의 지역 코드(ISO 3166-1 alpha-2)만 쓴다 — 위치(GPS)·IP·SIM·스토어 국가는 읽지 않는다.
// 번호·채널·무료·익명·시간은 문자열 사전에 고정하지 않고 이 데이터에서 조합한다.
import CRISIS_JSON from './data/crisis-resources.v1.json';

export type CrisisLang = 'ko' | 'en';
export type CrisisRegionCode = 'KR' | 'CA' | 'NZ' | 'PH' | '_default';
export type CrisisChannelType = 'call' | 'text' | 'chat';

export interface LocalizedText {
  ko: string;
  en: string;
}

export interface CrisisChannel {
  type: CrisisChannelType;
  value: string;
  dial: string | null;
  url: string | null;
  body: string | null;
  displayHint: LocalizedText | null;
}

export interface CrisisFree {
  call: true | 'conditional' | null;
  text: true | 'conditional' | null;
  chat: true | 'conditional' | null;
  note: string;
}

export interface CrisisResource {
  id: string;
  kind: 'emergency' | 'crisis_line' | 'youth_line' | 'directory';
  primary: boolean;
  name: LocalizedText;
  emergencyPhrase?: LocalizedText;
  audience?: LocalizedText;
  region?: string;
  channels: CrisisChannel[];
  hours: '24/7' | null;
  hoursNote?: string;
  free: CrisisFree | null;
  languages: string[] | null;
  languageNote?: LocalizedText;
  anonymousOk: true | null;
  anonymousNote?: string;
  regionalRouting?: Record<string, string>;
  availability?: string;
  about?: string;
  pendingCheck?: string;
  sources: string[];
  verifiedAt: string;
  unverified: string[];
}

export interface CrisisResourcesDoc {
  schema: 'mongmange.crisis-resources';
  schemaVersion: 1;
  dataVersion: string;
  verifiedAt: string;
  nextCheckDue: string;
  humanDoc?: string;
  regionRule: {
    input: 'device-region-setting-only';
    neverUse: string[];
    whenUnknownOrNotListed: '_default';
    note?: string;
  };
  resources: Record<string, CrisisResource[]>;
}

const DOC = CRISIS_JSON as unknown as CrisisResourcesDoc;

export const CRISIS_RESOURCES_DATA_VERSION = DOC.dataVersion;
export const CRISIS_RESOURCES_VERIFIED_AT = DOC.verifiedAt;
export const CRISIS_RESOURCES_NEXT_CHECK_DUE = DOC.nextCheckDue;
export const CRISIS_KNOWN_REGIONS = ['KR', 'CA', 'NZ', 'PH'] as const;
const KNOWN_SET: ReadonlySet<string> = new Set(CRISIS_KNOWN_REGIONS);

/**
 * BCP-47 기기 로캘 태그에서 ISO 3166-1 alpha-2 지역 코드만 꺼낸다(언어로 나라를 추측하지 않는다).
 * 예: 'ko-KR' → 'KR', 'fr-CA' → 'CA', 'zh-cmn-Hans-KR' → 'KR', 'ko' → '_default', 'x-KR' → '_default'.
 */
export function regionFromTag(tag: string | null | undefined): CrisisRegionCode {
  if (!tag) return '_default';
  const parts = tag.trim().split(/[-_]/);
  // 첫 칸은 2~3글자 언어 하위 태그여야 한다(x-KR·-KR·1-KR 등 사설/비정상 태그 차단)
  if (!/^[A-Za-z]{2,3}$/.test(parts[0] ?? '')) return '_default';
  let extlangs = 0;
  let seenScript = false;
  // 이후 확장(-u-, -t-, -x-) 전에서 extlang(최대 3개, 3글자)·script(1개, 4글자)를 건너뛰고 2글자 지역 코드만 읽는다
  for (let i = 1; i < parts.length; i++) {
    const seg = parts[i]!;
    if (seg.length === 1) break; // BCP-47 singleton extension(u/t/x) 시작
    if (!seenScript && extlangs < 3 && /^[A-Za-z]{3}$/.test(seg)) {
      extlangs++;
      continue; // BCP-47 extlang(예: zh-cmn-Hans-KR) 건너뜀
    }
    if (!seenScript && /^[A-Za-z]{4}$/.test(seg)) {
      seenScript = true;
      continue; // script(Latn/Hans/Hant 등) 건너뜀
    }
    if (/^[A-Za-z]{2}$/.test(seg)) {
      const code = seg.toUpperCase();
      return KNOWN_SET.has(code) ? (code as CrisisRegionCode) : '_default';
    }
    break;
  }
  return '_default';
}

export interface RegionBundle {
  region: CrisisRegionCode;
  emergency: CrisisResource;
  primary: CrisisResource;
  /** emergency를 뺀 일반 상담 자원(primary가 첫 번째) */
  contacts: CrisisResource[];
  /** 다른 나라에 있을 때 늘 두는 Find A Helpline 디렉터리 자원 */
  directoryFallback: CrisisResource;
}

/** 나라별 위기 연락처 묶음(오프라인 번들) */
export function crisisResourcesFor(region: CrisisRegionCode): RegionBundle {
  const key = region in DOC.resources ? region : '_default';
  const all = DOC.resources[key] ?? DOC.resources._default!;
  const def = DOC.resources._default!;
  const emergency = all.find((r) => r.kind === 'emergency') ?? def.find((r) => r.kind === 'emergency')!;
  const primary = all.find((r) => r.primary) ?? def.find((r) => r.primary)!;
  const nonEmergency = all.filter((r) => r.kind !== 'emergency');
  const contacts = [primary, ...nonEmergency.filter((r) => r.id !== primary.id)];
  const directoryFallback = def.find((r) => r.kind === 'directory') ?? def.find((r) => r.primary)!;
  return { region: key as CrisisRegionCode, emergency, primary, contacts, directoryFallback };
}

/** 채널에서 열 수 있는 링크(tel:/sms:/https://). 링크가 없으면 null(버튼 대신 displayHint 문장만) */
export function channelHref(ch: CrisisChannel, platform: 'ios' | 'android' | 'web' = 'android'): string | null {
  if (ch.type === 'call') return ch.dial ? `tel:${ch.dial}` : null;
  if (ch.type === 'text') {
    if (!ch.dial) return null;
    if (!ch.body) return `sms:${ch.dial}`;
    const sep = platform === 'ios' ? '&' : '?';
    return `sms:${ch.dial}${sep}body=${encodeURIComponent(ch.body)}`;
  }
  if (ch.type === 'chat') return ch.url && ch.url.startsWith('https://') ? ch.url : null;
  return null;
}

const CHANNEL_ORDER: Record<CrisisChannelType, number> = { text: 0, chat: 1, call: 2 };

/**
 * strong 쪽지 채널 정리(heart-grain 8-4):
 * - actions: 링크(dial·url)가 있는 채널만, 문자·채팅 먼저·전화 마지막
 * - hints: 링크가 없어 안내 문장(displayHint)으로만 보여 주는 채널
 */
export function partitionStrongChannels(channels: readonly CrisisChannel[]): {
  actions: CrisisChannel[];
  hints: CrisisChannel[];
} {
  const actions: CrisisChannel[] = [];
  const hints: CrisisChannel[] = [];
  for (const ch of channels) {
    if (channelHref(ch) !== null) actions.push(ch);
    else if (ch.displayHint) hints.push(ch);
  }
  actions.sort((a, b) => CHANNEL_ORDER[a.type] - CHANNEL_ORDER[b.type]);
  return { actions, hints };
}

export interface CrisisCopy {
  /** 긴급 번호 표현(예: '112나 119', '911', '지금 있는 곳의 긴급 번호') */
  emergencyPhrase: string;
  /** 긴급 줄 */
  emergencyLine: string;
  /** 도움말(상담 대체 아님 + 노트 안내 + 긴급 줄) */
  helpLine: string;
  /** 늘 있는 항목('이야기 나눌 곳') 본문 — heart-grain 8-4-1 조합 규칙 */
  alwaysBody: string;
  /** strong 쪽지 {지금 줄} */
  nowLine: string;
  /** strong 쪽지 머리 문장 */
  strongLead: string;
  /** strong 쪽지 버튼 아래 {대안 줄}(없으면 null) */
  altLine: string | null;
}

/**
 * heart-grain-48 8-4 · 8-4-1 규칙대로 나라별 문구를 조합한다.
 * 공식 출처로 확인된 값(true, '24/7')만 절이 되고, null(확인 못 함)은 뺀다.
 */
export function composeCrisisCopy(region: CrisisRegionCode, lang: CrisisLang): CrisisCopy {
  return composeCrisisCopyFromBundle(crisisResourcesFor(region), lang);
}

/** 한국어 조사 '(으)로도': 받침 없거나 ㄹ 받침이면 '로도', 그 밖 받침이면 '으로도' */
function koEurodo(word: string): '로도' | '으로도' {
  const last = word.at(-1);
  if (!last) return '으로도';
  const code = last.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return '으로도';
  const jong = (code - 0xac00) % 28;
  return jong === 0 || jong === 8 ? '로도' : '으로도';
}

/** 번들(region·emergency·primary)에서 heart-grain-48 8-4-1 문구를 직접 조합한다(원격 팩·단위 시험 공용) */
export function composeCrisisCopyFromBundle(
  bundle: Pick<RegionBundle, 'region' | 'emergency' | 'primary'>,
  lang: CrisisLang,
): CrisisCopy {
  const { emergency, primary } = bundle;
  const emergencyPhrase = (emergency.emergencyPhrase ?? emergency.name)[lang];
  const emergencyLine =
    lang === 'ko'
      ? `지금 위험하다면 ${emergencyPhrase}에 바로 연락할 수 있어요.`
      : `If you or someone else is in immediate danger, call ${emergencyPhrase}.`;
  const helpLine =
    lang === 'ko'
      ? `몽망이는 상담을 대신하지 않아요. 이야기 나눌 곳은 노트에 늘 있어요. ${emergencyLine}`
      : `Mongmangi can't take the place of support from real people. "Someone to talk to" is always in your Studio Notebook. ${emergencyLine}`;

  const types = new Set<CrisisChannelType>(primary.channels.map((c) => c.type));
  const hasCall = types.has('call');
  const hasText = types.has('text');
  const hasChat = types.has('chat');
  const isKrKakao = bundle.region === 'KR' && hasChat;
  const callChannels = primary.channels.filter((c) => c.type === 'call');

  const prefix =
    lang === 'ko'
      ? '마음이 무거운 날엔 사람과 이야기해도 괜찮아요.'
      : 'On hard days, it can help to talk with someone.';

  let alwaysBody: string;
  if (primary.kind === 'directory') {
    alwaysBody =
      lang === 'ko'
        ? `${prefix} findahelpline.com에서 가까운 곳을 찾아볼 수 있어요.`
        : `${prefix} You can find someone to talk to near you at findahelpline.com.`;
  } else {
    const presentTypes = [...types];
    const allFree =
      presentTypes.length > 0 &&
      primary.free !== null &&
      presentTypes.every((tp) => primary.free?.[tp] === true);
    const callFree = primary.free?.call === true;
    const freeClause = allFree
      ? lang === 'ko'
        ? '무료이고,'
        : "It's free,"
      : callFree
        ? lang === 'ko'
          ? '전화는 무료이고,'
          : 'Calling is free,'
        : '';
    const nameClause =
      primary.anonymousOk === true
        ? lang === 'ko'
          ? '이름을 말하지 않아도 되고,'
          : freeClause
            ? "you don't have to give your name,"
            : "You don't have to give your name,"
        : '';
    const hasLead = Boolean(freeClause || nameClause);
    const channelClause = composeChannelsClause({ hasCall, hasText, hasChat, isKrKakao, hasLead, lang });
    alwaysBody = [prefix, freeClause, nameClause, channelClause].filter(Boolean).join(' ');
  }

  let nowLine: string;
  if (primary.kind === 'directory') {
    nowLine = lang === 'ko' ? '이야기 나눌 곳을 찾아볼 수 있어요.' : 'You can find someone to talk to near you.';
  } else if (primary.hours === '24/7') {
    nowLine =
      lang === 'ko'
        ? '하루 중 언제든 연락할 수 있는 곳이 있어요.'
        : 'There are people you can reach out to, any time of day.';
  } else {
    nowLine = lang === 'ko' ? '연락할 수 있는 곳이 있어요.' : 'There are people you can reach out to.';
  }

  const strongLead =
    lang === 'ko'
      ? `힘든 날을 혼자 견디지 않아도 돼요. ${nowLine}`
      : `You don't have to get through hard days alone. ${nowLine}`;

  let altLine: string | null = null;
  if (primary.kind !== 'directory') {
    if (hasCall && (hasText || hasChat)) {
      if (lang === 'ko') {
        const alt =
          hasText && hasChat
            ? isKrKakao
              ? '문자나 카카오톡'
              : '문자나 채팅'
            : hasText
              ? '문자'
              : isKrKakao
                ? '카카오톡'
                : '채팅';
        altLine = `전화가 연결되지 않으면 ${alt}${koEurodo(alt)} 할 수 있어요.`;
      } else {
        const alt =
          hasText && hasChat
            ? isKrKakao
              ? 'texting or KakaoTalk'
              : 'texting or chatting'
            : hasText
              ? 'texting'
              : isKrKakao
                ? 'KakaoTalk'
                : 'chatting';
        altLine = `If a call doesn't connect, you can try ${alt}.`;
      }
    } else if (hasCall && callChannels.length >= 2) {
      altLine =
        lang === 'ko'
          ? '한 번호가 연결되지 않으면 다른 번호로도 걸 수 있어요.'
          : "If one number doesn't connect, you can try the other.";
    }
  }

  return { emergencyPhrase, emergencyLine, helpLine, alwaysBody, nowLine, strongLead, altLine };
}

function composeChannelsClause(o: {
  hasCall: boolean;
  hasText: boolean;
  hasChat: boolean;
  isKrKakao: boolean;
  hasLead: boolean;
  lang: CrisisLang;
}): string {
  const { hasCall, hasText, hasChat, isKrKakao, hasLead, lang } = o;
  if (lang === 'ko') {
    if (hasCall && hasText && hasChat) {
      return isKrKakao ? '전화나 문자, 카카오톡으로도 할 수 있어요.' : '전화나 문자, 채팅으로도 할 수 있어요.';
    }
    if (hasCall && hasText) return '전화나 문자로 할 수 있어요.';
    if (hasCall && hasChat) return isKrKakao ? '전화나 카카오톡으로 할 수 있어요.' : '전화나 채팅으로 할 수 있어요.';
    if (hasText && hasChat) return isKrKakao ? '문자나 카카오톡으로 할 수 있어요.' : '문자나 채팅으로 할 수 있어요.';
    if (hasCall) return '전화로 이야기할 수 있어요.';
    if (hasText) return '문자로 이야기할 수 있어요.';
    return isKrKakao ? '카카오톡으로 이야기할 수 있어요.' : '채팅으로 이야기할 수 있어요.';
  }
  const head = hasLead ? 'and you can' : 'You can';
  if (hasCall && hasText && hasChat) {
    return isKrKakao ? `${head} call, text or use KakaoTalk.` : `${head} call, text or chat.`;
  }
  if (hasCall && hasText) return `${head} call or text.`;
  if (hasCall && hasChat) return isKrKakao ? `${head} call or use KakaoTalk.` : `${head} call or chat.`;
  if (hasText && hasChat) return isKrKakao ? `${head} text or use KakaoTalk.` : `${head} text or chat.`;
  if (hasCall) return `${head} call.`;
  if (hasText) return `${head} text.`;
  return isKrKakao ? `${head} use KakaoTalk.` : `${head} chat.`;
}

function parseIsoDayUtc(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return Date.UTC(y, mo - 1, d);
}

/** 정본 연락처 확인일로부터 지난 일수(순수 계산 — 180일 관문 점검용) */
export function crisisResourcesAgeDays(nowIsoDate: string, verifiedAt: string = DOC.verifiedAt): number | null {
  const a = parseIsoDayUtc(verifiedAt);
  const b = parseIsoDayUtc(nowIsoDate);
  if (a === null || b === null) return null;
  return Math.floor((b - a) / 86_400_000);
}

/** docs/ops/crisis-resources.schema.json 핵심 불변식 검증(원격 팩·프리플라이트 공용) */
export function validateCrisisResourcesDoc(doc: unknown): string[] {
  const errors: string[] = [];
  if (!doc || typeof doc !== 'object') return ['문서가 객체가 아님'];
  const d = doc as Partial<CrisisResourcesDoc>;
  if (d.schema !== 'mongmange.crisis-resources') errors.push(`schema 불일치: ${String(d.schema)}`);
  if (d.schemaVersion !== 1) errors.push(`schemaVersion 불일치: ${String(d.schemaVersion)}`);
  if (d.regionRule?.input !== 'device-region-setting-only') errors.push('regionRule.input은 device-region-setting-only여야 함');
  if (d.regionRule?.whenUnknownOrNotListed !== '_default') errors.push('regionRule.whenUnknownOrNotListed는 _default여야 함');
  if (!d.verifiedAt || parseIsoDayUtc(d.verifiedAt) === null) errors.push(`verifiedAt 형식 오류: ${String(d.verifiedAt)}`);
  if (!d.resources || typeof d.resources !== 'object') return [...errors, 'resources 객체 누락'];
  if (!Array.isArray(d.resources._default)) errors.push('resources._default 누락');
  for (const [country, list] of Object.entries(d.resources)) {
    if (!/^([A-Z]{2}|_default)$/.test(country)) errors.push(`잘못된 나라 키: ${country}`);
    if (!Array.isArray(list) || list.length < 2) {
      errors.push(`${country}: 자원 배열은 최소 2개(emergency + primary)여야 함`);
      continue;
    }
    const ems = list.filter((r) => r.kind === 'emergency');
    const prs = list.filter((r) => r.primary === true);
    if (ems.length !== 1) errors.push(`${country}: emergency 자원이 ${ems.length}개(정확히 1개여야 함)`);
    if (prs.length !== 1) errors.push(`${country}: primary 자원이 ${prs.length}개(정확히 1개여야 함)`);
    for (const r of list) {
      if (r.kind === 'emergency' && (!r.emergencyPhrase?.ko || !r.emergencyPhrase?.en)) {
        errors.push(`${country}/${r.id}: emergencyPhrase.{ko,en} 누락`);
      }
      if (r.kind !== 'emergency' && (!Array.isArray(r.channels) || r.channels.length === 0)) {
        errors.push(`${country}/${r.id}: channels 누락`);
      }
      for (const ch of r.channels ?? []) {
        if (ch.dial === null && ch.url === null && (!ch.displayHint?.ko || !ch.displayHint?.en)) {
          errors.push(`${country}/${r.id}: 링크 없는 채널(${ch.value})에 displayHint.{ko,en} 누락`);
        }
        if (ch.url !== null && !ch.url.startsWith('https://')) {
          errors.push(`${country}/${r.id}: https 아닌 URL(${ch.url})`);
        }
      }
    }
  }
  return errors;
}
