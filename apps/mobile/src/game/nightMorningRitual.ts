// 밤↔아침 전환 의례(재우기 물 풀림 · 수면 · 아침 현상 · 상태바 가시성)의 순수 규칙(RN·Expo 비의존 — Vitest에서 직접 검증).
// ① 상태바 밝기: 밤 수면·물 위 아침·어두운 카드 크게 보기에서는 밝은 아이콘('light'), 한지 화면·덮개에서는 어두운 아이콘('dark').
// ② 연적 물 풀림(WaterRelease) 제어기: 동기 재진입 락, announce 예외 내성, 백그라운드/언마운트 즉시 확정(putToSleep 1회 보장), 리셋 취소.
// ③ 아침 '낮으로'(card-done) 노출 조건: 물 빠짐이 끝나 카드가 마운트된 뒤에만 노출해 '꿈 꺼내기' 연타 오탭으로 카드를 건너뛰지 않는다.

export type AppScreenKind = 'intro' | 'morning' | 'stroke' | 'day' | 'night';

export interface StatusBarInput {
  /** 옛 빌드 업데이트 안내 화면(밝은 한지) */
  futureSave: boolean;
  kind: AppScreenKind;
  /** 아침 현상 카드가 펼쳐졌는가(true = 한지·이레 아침, false = 어두운 밤 수면) */
  morningDeveloped: boolean;
  /** 화면 전체를 밝은 한지로 덮는 층(NameSheet · 앱 전환 가림막)이 열렸는가 */
  lightFullCover: boolean;
  /** 화면 전체를 어두운 수면 색으로 덮는 층(NoteSheet CardViewer)이 열렸는가 */
  darkFullCover: boolean;
}

/** 실제 기기 상단 상태바 아이콘 색: 어두운 밤/수면/뷰어 위에서는 'light', 밝은 한지 위에서는 'dark' */
export function statusBarStyleOf(i: StatusBarInput): 'light' | 'dark' {
  if (i.futureSave || i.lightFullCover) return 'dark';
  if (i.darkFullCover) return 'light';
  if (i.kind === 'night') return 'light';
  if (i.kind === 'morning' && !i.morningDeveloped) return 'light';
  return 'dark';
}

export interface MorningDoneInput {
  developed: boolean;
  cardLive: boolean;
  stage: 'card' | 'ire';
}

/**
 * 아침 카드 아래 '낮으로'(card-done) 버튼 표시 여부.
 * 물이 빠지기 전(cardLive=false)에는 '꿈 꺼내기'와 같은 하단 자리에 '낮으로'가 미리 올라오지 않게 막아,
 * 두 번 누름 오탭으로 꿈 카드를 보지 못한 채 건너뛰는 사고와 어두운 수면 위 저대비 노출을 방지한다.
 */
export function morningDoneVisible(i: MorningDoneInput): boolean {
  return i.developed && i.cardLive && i.stage === 'card';
}

export interface SleepReleaseTimers {
  setTimeout: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimeout: (id: ReturnType<typeof setTimeout>) => void;
}

export interface SleepReleaseStart {
  ms: number;
  onStartUi: () => void;
  onAnnounce?: () => void;
  onEndUi: () => void;
  onCommit: () => void;
}

export interface SleepReleaseController {
  /** 지금 물 풀림이 진행 중인가(동기 락) */
  isActive: () => boolean;
  /** 풀림 시작. 이미 진행 중이면 false. 타이머 등록 전/후 announce 예외가 나도 락이 영구 고착되지 않는다 */
  start: (opts: SleepReleaseStart) => boolean;
  /** 진행 중인 풀림을 즉시 끝내고 putToSleep을 딱 한 번 확정한다(백그라운드·화면 잠금·언마운트용) */
  flush: () => boolean;
  /** 진행 중인 풀림을 확정 없이 취소한다(개발 메뉴 초기화용) */
  cancel: () => boolean;
}

export function createSleepReleaseController(
  timers: SleepReleaseTimers = {
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id),
  },
): SleepReleaseController {
  let pending: { timer: ReturnType<typeof setTimeout>; onEndUi: () => void; onCommit: () => void } | null = null;
  let starting = false;

  const finish = (commit: boolean): boolean => {
    const cur = pending;
    if (!cur) return false;
    pending = null;
    timers.clearTimeout(cur.timer);
    try {
      cur.onEndUi();
    } finally {
      if (commit) cur.onCommit();
    }
    return true;
  };

  return {
    isActive: () => starting || pending !== null,
    start(opts) {
      if (starting || pending !== null) return false;
      starting = true;
      let timer: ReturnType<typeof setTimeout> | null = null;
      try {
        opts.onStartUi();
        timer = timers.setTimeout(() => {
          finish(true);
        }, Math.max(0, opts.ms));
        pending = { timer, onEndUi: opts.onEndUi, onCommit: opts.onCommit };
      } catch (e) {
        if (timer !== null) timers.clearTimeout(timer);
        pending = null;
        throw e;
      } finally {
        starting = false;
      }
      if (opts.onAnnounce) {
        try {
          opts.onAnnounce();
        } catch {
          // 스크린리더 알림 예외가 재우기 완료 타이머·락을 깨지 않도록 격리한다
        }
      }
      return true;
    },
    flush: () => finish(true),
    cancel: () => finish(false),
  };
}
