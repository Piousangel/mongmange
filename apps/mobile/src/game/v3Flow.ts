// 새 컨셉 v3 앱 흐름의 순수 규칙(RN·Expo 모듈 없음 — 앱 시험이 직접 부른다).
// ① 판정 → 대답 신호 ② 스크린리더·목록 보기·벼루 시트의 먹 갈기 ③ 한 마디 시트의 앱 전환 처리(쓴 글자 남기지 않기).
import { v3 } from '@mong/core';
import type { MessageKey } from '../i18n';
import { CUE, DRINK_MS, type CueValue } from '../render/answer';

export type V3Cue = Omit<CueValue, 'at'> & { key: number };

/**
 * '몽망이에게 건네기'(12-02 팀 결정 1): 한 마디를 고르면 긋기 단계 없이 바로 이 write 이벤트를 보낸다.
 * 획 필드는 비운다(raw: [] — 화면에 획 자국 0, 점열 저장 0). jeong은 플래그가 켜졌을 때만 싣는다(리뷰 M2: 꺼짐 = M4 이전 모양)
 */
export function handoverEvent(
  pick: { interpretation: v3.Interpretation; chars: number },
  flags: { birthShape: boolean; jeong: boolean },
): { type: 'write'; word: v3.WordInput; chars: number; raw: []; birthShape: boolean; jeong?: true } {
  return {
    type: 'write',
    word: { ...v3.storedWordOf(pick.interpretation), lexVer: v3.LEX_VER, source: 'keyboard' },
    chars: pick.chars,
    raw: [],
    birthShape: flags.birthShape,
    ...(flags.jeong ? { jeong: true as const } : {}),
  };
}

const OUT_CUE: Record<v3.FamilyId, number> = {
  bright: CUE.brightOut,
  warm: CUE.warmOut,
  spiky: CUE.spikyOut,
  low: CUE.lowOut,
  nature: CUE.natureOut,
  home: CUE.homeOut,
  kin: CUE.kinOut,
  days: CUE.daysOut,
};

/**
 * 판정 → 대답 신호(V6c 3초 몸짓 16: 8가족 × in/out + 특수 3).
 * - 곁 대답(위기)은 넓은 그물 가라앉음(low.out.lonely) 대답과 **같은 모양**(강도 1, 곁으로 와서 붙어 앉기)이다. 위기만의 몸짓·숨·알림이 없다(리뷰 M2, heart-grain 8-0 E3).
 * - 배고픔 낱말(사전 표지 hunger: 배고파·꼬르륵·hungry…)은 기쁨 호 없이 제자리에서 유저를 본다(QA-3 R4-3, 리뷰 M1).
 *   음식·맛 낱말(밥·치킨·맛있어·yummy)은 home.in 결 그대로 기쁨을 유지한다(care-rituals 2-5, 리뷰 2차 L-a).
 */
export function cueOf(a: v3.Interpretation, fromX: number, fromY: number, key: number): V3Cue {
  const base = { intensity: 2, net: false, fromX, fromY, key };
  if (a.kind === 'stay') return { ...base, kind: CUE.lowOut, intensity: 1, net: true };
  if (a.kind === 'call') return { ...base, kind: CUE.call };
  if (a.kind === 'unknown') return { ...base, kind: CUE.unknown };
  if (a.hunger) return { ...base, kind: CUE.look, intensity: a.intensity };
  const fam = v3.familyOf(a.sense);
  if (!fam) return { ...base, kind: CUE.unknown, intensity: a.intensity, net: a.net };
  const kind = v3.directionOf(a.sense) === 'out' ? OUT_CUE[fam] : CUE[fam];
  return { ...base, kind, intensity: a.intensity, net: a.net };
}

/**
 * V7 관찰 자막: 이 대답에 자막 키를 보일까(heart-grain 5-1). 말결(sense)일 때만 — 곁 대답·부르기·모르는 말은 자막이 없다(8-0 x.stay).
 * due = core `obsCaptionDue`(그 말결을 아직 세 번 안 보임). 애도 날(홈 애도)은 보이지 않고 횟수도 쓰지 않는다 — 호출부가 보인 뒤에만 `obsCaption`을 보낸다
 */
export type ObsKey = Extract<MessageKey, `v3.obs.${string}`>;
export function obsCaptionKey(a: v3.Interpretation, o: { due: boolean; mourn: boolean }): ObsKey | null {
  if (a.kind !== 'sense' || !o.due || o.mourn) return null;
  return `v3.obs.${a.sense}` as ObsKey;
}

/** 스크린리더가 읽을 대답 한 줄: 자막이 나온 대답(처음 세 번)은 그 문장, 그 뒤·곁 대답은 모든 대답이 같은 한 줄(위기 판정이 읽히지 않게, 리뷰 M2) */
export function answerA11yText(caption: string | null, generic: string): string {
  return caption ?? generic;
}

/**
 * 대답 소리: 먹이 몸에 닿는 때(마시기 끝) 먹 방울 소리 한 번. 말결·곁 대답·모르는 말이 모두 같다(소리로 위기 판정이 드러나지 않게).
 * 이름을 쓴 대답(call)은 M2 가락 자리라 여기서 소리를 더하지 않는다. 소리 끔은 엔진(soundEnabled)이 막고, 같은 소리 스로틀이 겹침을 막는다
 */
export function answerSoundPlan(a: v3.Interpretation): { event: 'inkDropLand'; atMs: number }[] {
  return a.kind === 'call' ? [] : [{ event: 'inkDropLand', atMs: DRINK_MS }];
}

/**
 * 스크린리더(두 번 탭)·목록 보기·스크린리더가 켜진 벼루 시트 '먹 갈기'로 가는 양: 한 번에 먹 6칸(그날 쓸 수 있는 글자 수 상한).
 * 길게 누르기를 못 하는 사람도 한 마디까지 갈 수 있어야 한다(리뷰 H1, care-rituals 2-1 '벼루 동작 목록'). 갈기 보상은 없다
 */
export const A11Y_GRIND_MS = v3.INK_CELL_MS * (v3.WORD_MAX_CHARS - 1) + 1;

/**
 * 벼루 시트 '먹 갈기' 방식(리뷰 2차 L-d, DECISIONS v3 절).
 * - 스크린리더: 한 번에 6칸(H1 그대로).
 * - 그 밖: 눌러 시작 → 길게 누르기와 같은 속도로 칸이 차오름 → 다시 누르거나 시트를 닫으면 멈춤(6칸에서 저절로 멈춤).
 *   누르고 있지 않아도 되고(손이 불편해도 됨), 중간에 멈춰도 간 만큼은 남는다(D-03).
 */
export function sheetGrindMode(screenReader: boolean): 'all' | 'flow' {
  return screenReader ? 'all' : 'flow';
}

/** 시트 갈기 한 순간: 이미 간 양(baseMs)에 지난 시간(elapsedMs)을 더한 칸 수, 넘길 갈기 양(6칸 넘는 몫은 버림), 6칸에 닿았는지 */
export function sheetGrindStep(baseMs: number, elapsedMs: number): { cells: number; addMs: number; done: boolean } {
  const room = Math.max(0, A11Y_GRIND_MS - Math.max(0, baseMs));
  const addMs = Math.min(Math.max(0, elapsedMs), room);
  return { cells: v3.inkCellsOfMs(Math.max(0, baseMs) + addMs), addMs, done: addMs >= room };
}

/** 벼루 탭 판정(D-27 PM 11-25): 움직임 8pt 미만 그리고 300ms 미만. 원 그리기(갈기)는 첫 움직임에서, 길게 누르기는 300ms 넘어서 갈라진다 */
export const INKSTONE_TAP_MS = 300;
export const INKSTONE_TAP_MOVE_PT = 8;
export function inkstoneGesture(ms: number, movePt: number): 'tap' | 'press' {
  return ms < INKSTONE_TAP_MS && movePt < INKSTONE_TAP_MOVE_PT ? 'tap' : 'press';
}

/** 벼루의 접근성 동작(D-27): 두 번 탭(activate) = 먹 갈기, 한 숟갈 주기, 작은 것 주기, 벼루 시트 열기 */
export type InkstoneA11yAction = 'activate' | 'spoon' | 'treat' | 'sheet';
export function inkstoneA11yActions(labels: { grind: string; sheet: string; spoon: string; treat: string }): { name: InkstoneA11yAction; label: string }[] {
  return [
    { name: 'activate', label: labels.grind },
    { name: 'spoon', label: labels.spoon },
    { name: 'treat', label: labels.treat },
    { name: 'sheet', label: labels.sheet },
  ];
}

/** 부탁 몸짓(D-27): 반김이 끝나고 30초 뒤. 시각은 저장하지 않는다(메모리 ref만) */
export const MEAL_ASK_AFTER_GREET_MS = 30_000;
/** 반김 시작 시각 + 반김 길이 = 끝, 거기서 30초 뒤 = 부탁 몸짓이 나올 수 있는 때 */
export function mealAskAt(greetStartAt: number, greetMs: number): number {
  return greetStartAt + greetMs + MEAL_ASK_AFTER_GREET_MS;
}
/**
 * 부탁 몸짓을 낼 때인가. 밥 때 = 그 깸에 아직 한 숟갈도 안 줬을 때(spoons 0). 방문당 1번(asked), 그 깸에 한 마디(word)가 있으면 0, 애도 날 0.
 * 간식·시트 상태·정은 입력이 아니다 — 간식에는 부탁이 없다
 */
export function mealAskDue(a: { spoons: number; hasWord: boolean; mourn: boolean; asked: boolean; asleep: boolean; now: number; greetEndAt: number }): boolean {
  if (a.asked || a.hasWord || a.mourn || a.asleep || a.spoons > 0) return false;
  return a.now >= mealAskAt(a.greetEndAt, 0);
}

/** 시트 갈기 사건: 누름(시작·멈춤) / 0.1초 tick(6칸 자동 멈춤) / 시트 숨김 / 앱 상태 */
export type SheetGrindEvent =
  | { type: 'press'; at: number }
  | { type: 'tick'; at: number }
  | { type: 'hide'; at: number }
  | { type: 'appState'; state: string; at: number };

/**
 * 시트 갈기 멈춤 규칙(L 리뷰 N2·N3). startAt = 갈기 시작 시각(null = 멈춤), baseMs = 이 깸에 이미 간 양.
 * 다시 누름·6칸 닿음·시트 숨김·앱 background(알 수 없는 상태 포함)에서 멈추고 그때까지 간 양(commitMs)을 넘긴다 — 그 깸 장부에 남고
 * 다음 깸으로 넘어가지 않는다. inactive(iOS 제어 센터 등)에서는 계속 간다
 */
export function sheetGrindOn(startAt: number | null, ev: SheetGrindEvent, baseMs: number): { startAt: number | null; started: boolean; commitMs: number | null } {
  if (startAt == null) return ev.type === 'press' ? { startAt: ev.at, started: true, commitMs: null } : { startAt: null, started: false, commitMs: null };
  const step = sheetGrindStep(baseMs, ev.at - startAt);
  const keep = (ev.type === 'tick' && !step.done) || (ev.type === 'appState' && (ev.state === 'active' || ev.state === 'inactive'));
  return keep ? { startAt, started: false, commitMs: null } : { startAt: null, started: false, commitMs: step.addMs };
}

/** 한 마디 시트 상태. key가 바뀌면 시트가 새로 그려져 입력칸이 빈다 */
export interface WordSheetState {
  open: boolean;
  key: number;
  /** 앱 전환 스냅숏 가림막(iOS가 앱 전환기 그림을 찍기 전 inactive에서 켠다). 앱 화면과 시트(Modal) 안 두 곳에 씌운다 */
  cover: boolean;
}
export const WORD_SHEET_INITIAL: WordSheetState = { open: false, key: 0, cover: false };

/**
 * 앱 상태 → 한 마디 시트(리뷰 H2, 2차 L-b).
 * - inactive(iOS 제어 센터·알림 끌어내리기·붙여넣기 허용 창, 앱 전환기로 가는 첫 단계): 쓰던 글자는 두고 가림막만 씌운다.
 *   가림막 덕에 앱 전환기 스냅숏에 글자가 찍히지 않는다. 그대로 active로 돌아오면 가림막만 내린다(같은 입력칸).
 * - background(그 밖 알 수 없는 상태 포함, Android는 inactive 없이 바로 온다): 확정하지 않은 글자를 버린다 — 시트를 닫고 입력칸을 새로 만든다.
 *   돌아오면 가림막만 내린다(시트는 닫힌 채)
 */
export function wordSheetOnAppState(cur: WordSheetState, appState: string): WordSheetState {
  if (appState === 'active') return cur.cover ? { ...cur, cover: false } : cur;
  if (appState === 'inactive') return cur.open && !cur.cover ? { ...cur, cover: true } : cur;
  return { open: false, key: cur.key + 1, cover: cur.open || cur.cover };
}

/** 시트를 닫거나 화면이 낮 홈이 아니게 되면(잠·아침) 입력칸을 새로 만든다 */
export function wordSheetClose(cur: WordSheetState): WordSheetState {
  return { ...cur, open: false, key: cur.key + 1 };
}

// ── M4 정·반김·머뭇거림(시스템 3.6·3.8, C-integrated 2-4) ──

/** 반김 몸짓 종류(answer.ts CUE의 반김 칸) */
export type GreetCue = 'glance' | 'joy' | 'wait' | 'big' | 'hesitate';

export interface GreetPlan {
  /** 돌아온 순간의 몸짓 */
  open: GreetCue;
  /** 첫 터치에 이어지는 몸짓(null = 없음). 72h 이상은 큰 반김(기쁨 1.5배 + 이름 가락 2회) */
  firstTouch: GreetCue | null;
}

/**
 * core `greeted` → 화면 몸짓 계획(결정적). 72h 이상(long): 머뭇거림 0.8초 → 첫 터치 → 물 한 방울(sim rehydrated) → 큰 반김.
 * 플래그 hesitation이 꺼져 있으면(비네트 '찔렸다' 미달 때 끄는 스위치) 머뭇거림 대신 기다림 자세만(C 2-4).
 * 정 4 기다림(익숙한 시각)은 72h 미만일 때 여는 몸짓을 기다림 자세로 바꾸고, 첫 터치에 그 단계의 기쁨으로 잇는다.
 * 어떤 단계에도 글·알림·비켜 앉기·몸 돌리기·크기 줄이기가 없다(그 몸짓은 answer.ts가 만들지 않는다).
 */
export function greetPlan(g: { tier: v3.GreetTier; waiting: boolean }, o: { hesitation: boolean }): GreetPlan {
  if (g.tier === 'long') return { open: o.hesitation ? 'hesitate' : 'wait', firstTouch: 'big' };
  if (g.tier === 'wait') return { open: 'wait', firstTouch: 'joy' };
  if (g.waiting) return { open: 'wait', firstTouch: g.tier === 'joy' ? 'joy' : 'glance' };
  return { open: g.tier === 'joy' ? 'joy' : 'glance', firstTouch: null };
}

/** closeness 구간 → 대답 강도 칸(near 3 · mid 2 · alone 1). 반김 몸짓은 강도 칸으로 구간 버릇을 받는다 */
export function leanIntensity(lean: v3.Lean): 1 | 2 | 3 {
  return lean === 'near' ? 3 : lean === 'alone' ? 1 : 2;
}

/** 정 자막 문구 키(관찰자 3인칭 한 줄, 시스템 3.8). 머뭇거림에는 문구가 없다 */
export const JEONG_CAPTION_KEYS = {
  recognize: 'v3.jeong.recognize',
  wait: 'v3.jeong.wait',
  offer: 'v3.jeong.offer',
  reply: 'v3.jeong.reply',
} as const satisfies Record<v3.JeongSignal, string>;

/** 정 자막을 보일까: 플래그 jeong·jeongCaptions 둘 다 켜짐 + core가 아직 세 번을 다 보이지 않았다고 함 */
export function captionShown(sig: { caption: boolean }, flags: { jeong: boolean; jeongCaptions: boolean }): boolean {
  return flags.jeong && flags.jeongCaptions && sig.caption;
}

/** 정 자막 띠: 1.6초 뒤 흐려지기 시작해 0.6초에 걸쳐 사라진다(아트 7-5 '흐려짐') */
export const CAPTION_HOLD_MS = 1600;
export const CAPTION_FADE_MS = 600;

// ── 첫날 경험(R7·R11, DECISIONS 2026-12-12 레퍼런스 조사) ──

/** R7 예시 칩: 첫 3밤(꿈 카드 0·1·2장)만. 낱말은 i18n(사전의 따뜻·자연 말결 — 시험이 고정), 4번째 밤부터 없다 */
export const WORD_CHIP_NIGHTS = 3;
export const WORD_CHIP_KEYS = ['v3.word.chip.1', 'v3.word.chip.2', 'v3.word.chip.3'] as const;
export function wordChipsShown(cards: number): boolean {
  return cards < WORD_CHIP_NIGHTS;
}
/** 오늘 먹 칸에 들어가는 칩만(넘치는 칩을 누르면 첫날부터 '먹이 모자라요' 안내가 뜬다 — PM 리뷰 12-12). 글자 수는 낱자 기준 */
export function chipsThatFit(words: readonly string[], ink: number): string[] {
  return words.filter((w) => [...w].length <= ink);
}

/** R11 건넨 직후 '내일 꿈' 예고 한 줄: 첫 7밤만, 애도 날·곁 대답(그물)에는 없다. 쓴 글자는 받지 않는다(기본 숨김) */
export const TOMORROW_NOTE_NIGHTS = 7;
export function tomorrowNoteShown(a: { cards: number; mourn: boolean; net: boolean }): boolean {
  return a.cards < TOMORROW_NOTE_NIGHTS && !a.mourn && !a.net;
}

// ── M4 리뷰 H1: 머뭇거림부터 첫 터치 뒤 큰 반김이 끝날 때까지 글 0(자막·안내 한 줄·스크린리더 알림) ──

/** 큰 반김 길이(answer.ts GREET_MS[greetBig]와 같아야 한다 — 시험) */
export const BIG_GREET_MS = 3000;

/** 72h 반김이 시작된 뒤 첫 터치를 기다리며 조용히 두는 최대 시간(ms). 머뭇거림 0.8초 + 이만큼이 지나면 글이 다시 된다(리뷰 2차 H2) */
export const QUIET_TOUCH_WAIT_MS = 10_000;
/** 조용한 구간이 아무리 길어도 이 시간(ms)을 넘지 않는다(첫 터치 뒤 큰 반김 포함) */
export const QUIET_MAX_MS = 20_000;

/**
 * 조용한 구간 상태(리뷰 H1 + 2차 H2). until = 이 시각(Date.now) 전에는 글 0, started = 구간을 연 시각(상한 기준).
 * - greet: 72h 이상(첫 터치 = 큰 반김)이면 머뭇거림 + 첫 터치 대기 상한까지 조용. 그 밖 반김은 구간을 **푼다**(새 반김이 앞 반김을 덮음)
 * - touch: 큰 반김을 기다리던 첫 터치 — 머뭇거림이 끝난 때부터 큰 반김 길이만큼(상한 안)
 * - background·woke: 앱을 닫거나 깸이 바뀌면 푼다
 */
export interface QuietState {
  until: number;
  started: number;
  waitingTouch: boolean;
}
export const QUIET_NONE: QuietState = { until: 0, started: 0, waitingTouch: false };
export type QuietEvent =
  | { type: 'greet'; plan: GreetPlan; now: number }
  | { type: 'touch'; now: number; notBefore: number }
  | { type: 'background' }
  | { type: 'woke' };
export function quietStep(q: QuietState, ev: QuietEvent): QuietState {
  switch (ev.type) {
    case 'greet':
      if (ev.plan.firstTouch !== 'big') return QUIET_NONE;
      return { until: ev.now + GREET_HESITATE_MS + QUIET_TOUCH_WAIT_MS, started: ev.now, waitingTouch: true };
    case 'touch': {
      if (!q.waitingTouch || ev.now >= q.until) return q.until > ev.now ? q : QUIET_NONE;
      const until = Math.min(Math.max(ev.now, ev.notBefore) + BIG_GREET_MS, q.started + QUIET_MAX_MS);
      return { until, started: q.started, waitingTouch: false };
    }
    default:
      return QUIET_NONE;
  }
}
/** 머뭇거림 길이(answer.ts GREET_MS[hesitate]·core GREET.hesitateMs와 같아야 한다 — 시험) */
export const GREET_HESITATE_MS = 800;

/** 지금 글(자막·안내 한 줄·스크린리더 알림)을 내도 되는가 */
export function textAllowed(now: number, quietUntil: number): boolean {
  return now >= quietUntil;
}

/** 낮 홈이 아닐 때 미뤄 둔 반김: 반김은 마지막 한 번만, 자막 신호는 그 반김 뒤에 난 것만(중복 없이) — 리뷰 L2 */
export interface GreetQueue<F> {
  greet: F | null;
  captions: v3.JeongSignal[];
}
export function emptyGreetQueue<F>(): GreetQueue<F> {
  return { greet: null, captions: [] };
}
export function queueGreet<F>(q: GreetQueue<F>, greet: F): GreetQueue<F> {
  return { greet, captions: [] };
}
export function queueCaption<F>(q: GreetQueue<F>, signal: v3.JeongSignal): GreetQueue<F> {
  return q.captions.includes(signal) ? q : { ...q, captions: [...q.captions, signal] };
}

/** 밤 팔레트 문턱(12-02 팀 결정 6): 홈 밤 보간이 이 값 이상이면 제목도 밤으로 바뀐다 */
export const NIGHT_TITLE_K = 0.5;

/**
 * v3 홈 제목(12-02 팀 결정 6): 낮 '{n}번째 날', 밤 '{n}번째 밤'. n은 같은 값(함께 잔 밤 + 1, M6) — '{n}번째 밤을 맞는 날'.
 * 깨어 있을 때는 밤 팔레트 문턱(nightK ≥ 0.5)에 묶는다(깸 전환 중 팔레트와 함께 바뀜). 재운 순간부터는 밤 머리글이 곧장 밤이다
 * (문턱 전 약 1초 '날'이 보이지 않게, 리뷰 L2). 완성('다 여문 몽망이')은 낮·밤 그대로
 */
export function v3HomeTitle(h: { night: number; complete: boolean }, at: { asleep: boolean; nightK: number }): { key: 'v3.day' | 'v3.night' | 'v3.complete'; n: number } {
  if (h.complete) return { key: 'v3.complete', n: h.night };
  return { key: at.asleep || at.nightK >= NIGHT_TITLE_K ? 'v3.night' : 'v3.day', n: h.night };
}

/**
 * 밤 보간 문턱 넘김 → JS 제목 상태로 알릴 값(null = 알리지 않음). useAnimatedReaction 안에서 부른다.
 * 같은 값·v3 꺼짐(옛 홈)이면 알리지 않는다 — 옛 홈 렌더 횟수를 늘리지 않게(리뷰 L3).
 * 처음 값(prev null)은 v3에서 **지금 문턱 상태를 그대로 알린다**(리뷰 R2): reaction이 같은 마운트 안에서 다시 등록되면(v3On이 바뀜 등)
 * 그 순간 이미 문턱을 넘어 있던 상태를 놓치지 않게. 같은 값을 다시 넣는 setState는 React가 렌더 없이 넘긴다
 */
export function nightTitleChange(now: boolean, prev: boolean | null, v3On: boolean): boolean | null {
  'worklet';
  if (!v3On || now === prev) return null;
  return now;
}

/**
 * V58 처음 만난 사물 알아봄: 아침 카드가 이 아이의 28밤에서 처음 나온 말 사물을 놓았을 때(core firstObjectOf가 id를 줌) 낮 홈에서 한 번 고개를 돌린다.
 * 새 몸짓 0 — 기존 반김 '고개 돌림'(greetGlance, 강도 2 = 고개만·빗·기쁨 눈 없음). 모션 줄이기에서는 answerPose가 눈·빗만 쓰므로 그려지는 것이 없다(생략).
 * 글자·수·소리·햅틱·배지 0. 중립 풀·애도 날은 core가 null을 주므로 여기서 따로 거르지 않는다
 */
export function firstObjectCue(firstObjectId: string | null, key: number): V3Cue | null {
  return firstObjectId ? { kind: CUE.greetGlance, intensity: 2, net: false, fromX: 0, fromY: 0, key } : null;
}

/**
 * 홈 애도 날(PM 12-03: README 7절 애도 규칙을 홈에도): 아침 카드와 같은 소스 — 마지막 꿈 카드의 그날 차림(core v3 cardScenes)이 애도면 참.
 * 다음 아침 카드가 나올 때까지 그 하루. 카드가 없거나 차림이 없으면 거짓
 */
export function homeMournOf(cards: readonly { night: number }[], scenes: ReadonlyMap<number, { grief: boolean }> | null | undefined): boolean {
  const last = cards[cards.length - 1];
  if (!last || !scenes) return false;
  return scenes.get(last.night)?.grief === true;
}

/**
 * 이레 공유본(영상 카드 줄·두루마리 이미지)에서 뺄 카드의 밤(C4, G4 '애도 날 공유본 제외'): 꿈 공책 차림이 애도인 날.
 * 앱 안 보기(아침 카드·꿈 공책·크게 보기)는 이 값을 쓰지 않는다. 뺄 날이 없으면 undefined — 공유 쪽은 옛 동작 그대로.
 */
export function shareOmitNights(scenes: ReadonlyMap<number, { grief: boolean }> | null | undefined, folded?: ReadonlySet<number>): ReadonlySet<number> | undefined {
  const out = new Set<number>();
  if (scenes) for (const [night, sc] of scenes) if (sc.grief) out.add(night);
  // V45 접어 두기: 유저가 접은 날(모든 날 같은 기능)도 같은 중립 omitNights로 합친다 — 공유 쪽은 이유를 모른다
  if (folded) for (const n of folded) out.add(n);
  return out.size > 0 ? out : undefined;
}

// ── V8 연적 = 내려놓기(concept-review 5절): 물이 오늘 글자를 풀어 수면 무늬 → 재우기 ──

/** 풀림 연출 길이(2초 안팎). 재우기는 그 끝에 이어진다 */
export const RELEASE_MS = 2000;

export interface DropperPlan {
  /** 'release' = 글자가 물에 풀림, 'sleep' = 재우기(sim putToSleep). 오늘 쓴 말이 없으면 풀림 없이 곧장 재운다 */
  steps: ('release' | 'sleep')[];
  /** 풀림 길이(풀림이 없으면 0) */
  releaseMs: number;
  /** 'water' = 먹 자국이 흐려지며 수면 고리가 번짐, 'fade' = 모션 줄이기(페이드만, 번짐·이동 0) */
  motion: 'water' | 'fade';
}

/**
 * 연적을 눌렀을 때 순서. 막는 사유가 없다 — 쓴 말이 없어도 재운다. 졸리지 않을 때(canSleep=false)는
 * 연출 없이 바로 sim에 보내 '아직 안 졸려요' 안내를 받는다(연출이 재우기를 늦추거나 막지 않는다)
 */
export function dropperPlan(o: { canSleep: boolean; wordToday: boolean; reduceMotion: boolean }): DropperPlan {
  const motion = o.reduceMotion ? 'fade' : 'water';
  if (!o.canSleep || !o.wordToday) return { steps: ['sleep'], releaseMs: 0, motion };
  return { steps: ['release', 'sleep'], releaseMs: RELEASE_MS, motion };
}

/** 풀리는 먹 자국 하나(0..1 화면 비율의 중심, r = 반지름 비율). 글자·문자열은 담지 않는다(R1: 쓴 글자 저장 0) */
export interface ReleaseMark {
  x: number;
  y: number;
  r: number;
}

/** 오늘 말(획 id)에서 결정적으로 뽑는 1~6개의 먹 자국. 글자 수는 저장하지 않으므로 id에서만 정한다 */
export function releaseMarksOf(strokeId: string): ReleaseMark[] {
  let h = 0x811c9dc5;
  for (let i = 0; i < strokeId.length; i++) h = Math.imul(h ^ strokeId.charCodeAt(i), 0x01000193) >>> 0;
  const next = () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return h / 0x100000000;
  };
  const n = 1 + (h % 6);
  const out: ReleaseMark[] = [];
  for (let i = 0; i < n; i++) out.push({ x: 0.5 + (i - (n - 1) / 2) * 0.1 + (next() - 0.5) * 0.02, y: 0.5 + (next() - 0.5) * 0.04, r: 0.022 + next() * 0.012 });
  return out;
}

/** 풀림의 한 순간(ms) → 먹 자국 불투명도(1→0), 수면 고리 반지름 비율(0→1), 고리 불투명도(0→봉우리→0). fade는 고리 0·자국 페이드만 */
export function releaseFrame(ms: number, motion: 'water' | 'fade'): { mark: number; ring: number; ringAlpha: number } {
  'worklet';
  const p = Math.min(1, Math.max(0, ms / RELEASE_MS));
  const mark = p >= 1 ? 0 : (1 - p) * (1 - p * 0.5);
  if (motion === 'fade') return { mark: p >= 1 ? 0 : 1 - p, ring: 0, ringAlpha: 0 };
  const ring = 1 - (1 - p) * (1 - p);
  return { mark, ring, ringAlpha: p >= 1 ? 0 : Math.sin(Math.PI * p) * 0.45 };
}
