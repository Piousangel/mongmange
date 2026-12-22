// 밤↔아침 전환 의례(재우기 물 풀림 · 수면 · 아침 현상 · 이레 아침 · 상태바 밝기) 회귀 시험.
// ① 상태바 밝기(statusBarStyleOf): 밤 수면·물 위 아침·카드 크게 보기 = 'light', 한지 화면·밝은 전면 덮개 = 'dark'
// ② 연적 물 풀림 제어기(createSleepReleaseController): 동기 락, announce 예외 내성(PR #7 L3),
//    백그라운드·화면 잠금·언마운트 즉시 putToSleep 1회 확정(좀비 타이머 방지), 리셋 시 미확정 취소
// ③ 아침 '낮으로'(morningDoneVisible): 물 빠짐 중(cardLive=false) 조기 노출·동일 좌표 연타 오탭 스킵 방지
// ④ 화면·앱 배선: App↔GameApp 상태바 연결, MorningScreen·GameHome 실시간 Reduce Motion 반응(PR #7 L2),
//    IreMorning Android BackHandler + VoiceOver escape, NameTag VoiceOver escape, 밤 전환 시 제스처 소리·타이머 정리
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  createSleepReleaseController,
  morningDoneVisible,
  statusBarStyleOf,
  type AppScreenKind,
} from '../src/game/nightMorningRitual';

const ROOT = path.resolve(__dirname, '../../..');
const read = (rel: string) => readFileSync(path.join(ROOT, rel), 'utf8');

function fakeTimers() {
  let seq = 0;
  const pending = new Map<number, { fn: () => void; ms: number }>();
  const cleared: number[] = [];
  return {
    pending,
    cleared,
    timers: {
      setTimeout: (fn: () => void, ms: number) => {
        const id = ++seq;
        pending.set(id, { fn, ms });
        return id as unknown as ReturnType<typeof setTimeout>;
      },
      clearTimeout: (id: ReturnType<typeof setTimeout>) => {
        const num = id as unknown as number;
        cleared.push(num);
        pending.delete(num);
      },
    },
    runAll() {
      for (const [id, job] of [...pending]) {
        pending.delete(id);
        job.fn();
      }
    },
  };
}

describe('① 상태바 밝기(statusBarStyleOf) — 밤·물 위 아침·카드 뷰어 가시성', () => {
  it('밤 수면과 물 위 아침(현상 전)에서는 밝은 상태바(light), 낮·인트로·긋기·현상 후 아침에서는 어두운 상태바(dark)', () => {
    const base = { futureSave: false, morningDeveloped: false, lightFullCover: false, darkFullCover: false };
    expect(statusBarStyleOf({ ...base, kind: 'night' })).toBe('light');
    expect(statusBarStyleOf({ ...base, kind: 'morning', morningDeveloped: false })).toBe('light');
    expect(statusBarStyleOf({ ...base, kind: 'morning', morningDeveloped: true })).toBe('dark');
    for (const kind of ['intro', 'day', 'stroke'] satisfies AppScreenKind[]) {
      expect(statusBarStyleOf({ ...base, kind })).toBe('dark');
    }
  });

  it('밝은 전면 덮개(NameSheet · 가림막 · futureSave)는 밤 위에서도 dark, 어두운 카드 뷰어(CardViewer)는 낮 위에서도 light', () => {
    expect(statusBarStyleOf({ futureSave: true, kind: 'night', morningDeveloped: false, lightFullCover: false, darkFullCover: true })).toBe('dark');
    expect(statusBarStyleOf({ futureSave: false, kind: 'night', morningDeveloped: false, lightFullCover: true, darkFullCover: false })).toBe('dark');
    expect(statusBarStyleOf({ futureSave: false, kind: 'day', morningDeveloped: false, lightFullCover: false, darkFullCover: true })).toBe('light');
    // 밝은 전면 덮개(앱 전환 가림막)가 어두운 카드 뷰어보다 위(zIndex 100)에 있으므로 dark 우선
    expect(statusBarStyleOf({ futureSave: false, kind: 'day', morningDeveloped: false, lightFullCover: true, darkFullCover: true })).toBe('dark');
  });
});

describe('② 연적 물 풀림 제어기(createSleepReleaseController) — 동기 락 · 예외 내성 · 백그라운드 즉시 확정', () => {
  it('정상 2초 완료: 동기 락이 연타를 막고 타이머 만료 시 UI 종료 + putToSleep을 딱 한 번 실행한다', () => {
    const ft = fakeTimers();
    const ctrl = createSleepReleaseController(ft.timers);
    const events: string[] = [];

    expect(ctrl.isActive()).toBe(false);
    const started = ctrl.start({
      ms: 2000,
      onStartUi: () => events.push('startUi'),
      onAnnounce: () => events.push('announce'),
      onEndUi: () => events.push('endUi'),
      onCommit: () => events.push('commit'),
    });
    expect(started).toBe(true);
    expect(ctrl.isActive()).toBe(true);
    expect(events).toEqual(['startUi', 'announce']);

    // 진행 중 중복 호출(연타)은 즉시 무시
    const dup = ctrl.start({
      ms: 2000,
      onStartUi: () => events.push('dupStart'),
      onEndUi: () => events.push('dupEnd'),
      onCommit: () => events.push('dupCommit'),
    });
    expect(dup).toBe(false);

    ft.runAll();
    expect(ctrl.isActive()).toBe(false);
    expect(events).toEqual(['startUi', 'announce', 'endUi', 'commit']);
    // 완료 후 flush는 중복 commit을 일으키지 않는다
    expect(ctrl.flush()).toBe(false);
    expect(events).toEqual(['startUi', 'announce', 'endUi', 'commit']);
  });

  it('연적 탭 직후 화면 잠금·백그라운드 진입 시 flush()가 타이머를 취소하고 putToSleep을 즉시 1회 확정한다', () => {
    const ft = fakeTimers();
    const ctrl = createSleepReleaseController(ft.timers);
    const commits = vi.fn();
    const endUi = vi.fn();

    ctrl.start({
      ms: 2000,
      onStartUi: () => undefined,
      onEndUi: endUi,
      onCommit: commits,
    });
    expect(ft.pending.size).toBe(1);

    // 사용자가 2초 안에 화면을 잠금 → background flush
    expect(ctrl.flush()).toBe(true);
    expect(ctrl.isActive()).toBe(false);
    expect(ft.pending.size).toBe(0);
    expect(ft.cleared).toHaveLength(1);
    expect(endUi).toHaveBeenCalledTimes(1);
    expect(commits).toHaveBeenCalledTimes(1);

    // 이후 언마운트·두 번째 flush·남은 타이머 실행 모두 무해(중복 putToSleep 0)
    expect(ctrl.flush()).toBe(false);
    ft.runAll();
    expect(commits).toHaveBeenCalledTimes(1);
  });

  it('PR #7 L3 방어: onAnnounce()가 동기 예외를 던져도 타이머 등록과 락 해제가 정상 동작한다', () => {
    const ft = fakeTimers();
    const ctrl = createSleepReleaseController(ft.timers);
    const commits = vi.fn();
    const endUi = vi.fn();

    const started = ctrl.start({
      ms: 2000,
      onStartUi: () => undefined,
      onAnnounce: () => {
        throw new Error('AccessibilityInfo native failure');
      },
      onEndUi: endUi,
      onCommit: commits,
    });
    expect(started).toBe(true);
    expect(ctrl.isActive()).toBe(true);
    expect(ft.pending.size).toBe(1);

    ft.runAll();
    expect(ctrl.isActive()).toBe(false);
    expect(endUi).toHaveBeenCalledTimes(1);
    expect(commits).toHaveBeenCalledTimes(1);
  });

  it('onStartUi가 예외를 던지면 락이 고착되지 않고 다음 시도가 가능하다', () => {
    const ft = fakeTimers();
    const ctrl = createSleepReleaseController(ft.timers);

    expect(() =>
      ctrl.start({
        ms: 2000,
        onStartUi: () => {
          throw new Error('ui error');
        },
        onEndUi: () => undefined,
        onCommit: () => undefined,
      }),
    ).toThrow('ui error');
    expect(ctrl.isActive()).toBe(false);
    expect(ft.pending.size).toBe(0);

    // 다음 호출이 정상 동작
    expect(
      ctrl.start({
        ms: 2000,
        onStartUi: () => undefined,
        onEndUi: () => undefined,
        onCommit: () => undefined,
      }),
    ).toBe(true);
  });

  it('cancel()은 개발 리셋 등에서 타이머·UI만 정리하고 putToSleep을 호출하지 않는다', () => {
    const ft = fakeTimers();
    const ctrl = createSleepReleaseController(ft.timers);
    const commits = vi.fn();
    const endUi = vi.fn();

    ctrl.start({
      ms: 2000,
      onStartUi: () => undefined,
      onEndUi: endUi,
      onCommit: commits,
    });
    expect(ctrl.cancel()).toBe(true);
    expect(ctrl.isActive()).toBe(false);
    expect(ft.pending.size).toBe(0);
    expect(endUi).toHaveBeenCalledTimes(1);
    expect(commits).toHaveBeenCalledTimes(0);
  });
});

describe('③ 아침 낮으로(morningDoneVisible) — 물 빠짐 중 오탭 카드 스킵 방지', () => {
  it('현상 직후 물 빠짐 중(cardLive=false)에는 낮으로 버튼을 숨기고, 카드가 마운트된 뒤(cardLive=true · stage=card)에만 보인다', () => {
    expect(morningDoneVisible({ developed: false, cardLive: false, stage: 'card' })).toBe(false);
    expect(morningDoneVisible({ developed: true, cardLive: false, stage: 'card' })).toBe(false);
    expect(morningDoneVisible({ developed: true, cardLive: true, stage: 'card' })).toBe(true);
    expect(morningDoneVisible({ developed: true, cardLive: true, stage: 'ire' })).toBe(false);
  });
});

describe('④ 화면·앱 배선 회귀 가드(상태바 · 실시간 Reduce Motion · Back/VoiceOver · 타이머/소리 정리)', () => {
  it('App.tsx와 GameApp.tsx가 statusBarStyleOf + NoteSheet CardViewer 열림 상태를 StatusBar에 연결한다', () => {
    const app = read('apps/mobile/App.tsx');
    expect(app).toContain('onStatusBarStyle={setAppStatusBar}');
    expect(app).toContain("screen === 'night' ? 'light' : screen === 'app' ? appStatusBar : 'dark'");

    const game = read('apps/mobile/src/game/GameApp.tsx');
    expect(game).toContain('statusBarStyleOf({');
    expect(game).toContain('onStatusBarStyle?.(statusBarStyle)');
    expect(game).toContain('onViewerOpenChange={setNoteViewerOpen}');

    const note = read('apps/mobile/src/screens/NoteSheet.tsx');
    expect(note).toContain('onViewerOpenChange?.(viewerOpen)');
  });

  it('GameApp.tsx는 백그라운드 진입·언마운트 시 sleepRelease.flush()를 goBackground() 전에 호출하고, 풀림 중 중복 도구 입력을 차단하며 타이머·루프 소리를 정리한다', () => {
    const game = read('apps/mobile/src/game/GameApp.tsx');
    expect(game).toContain('createSleepReleaseController()');
    const bgBlock = game.slice(game.indexOf("else if (st === 'background')"), game.indexOf('const iv = setInterval'));
    expect(bgBlock.indexOf('sleepRelease.current?.flush()')).toBeGreaterThan(-1);
    expect(bgBlock.indexOf('sleepRelease.current?.flush()')).toBeLessThan(bgBlock.indexOf('goBackground()'));
    expect(game).toContain('if (lineTimer.current) clearTimeout(lineTimer.current)');
    expect(game).toContain('if (returnTimer.current) clearTimeout(returnTimer.current)');
    expect(game).toContain("sound.stop('rub')");
    expect(game).toContain("sound.stop('inkGrind')");
    expect(game).toContain('sleepRelease.current?.cancel()');
  });

  it('MorningScreen.tsx와 GameHome.tsx는 전환 중 OS Reduce Motion 실시간 토글 시차를 없애고, MorningScreen은 cardLive 전 card-done을 노출하지 않는다', () => {
    const morning = read('apps/mobile/src/screens/MorningScreen.tsx');
    expect(morning).toContain('morningDoneVisible({ developed: true, cardLive, stage })');
    expect(morning).toContain('() => k.value >= 1');
    expect(morning).toContain('() => cardK.value >= 1');
    // 구식 1회 스냅숏 setTimeout(drainMs) 제거 확인
    expect(morning).not.toContain('const drainMs = isReduceMotion()');
    expect(morning).not.toContain('const delayMs = isReduceMotion()');

    const home = read('apps/mobile/src/screens/GameHome.tsx');
    expect(home).toContain('() => level.value >= 1');
    expect(home).not.toContain('isReduceMotion() ? TIDE_RM_MS');
    expect(home).toContain('if (press.current?.timer) clearTimeout(press.current.timer)');
  });

  it('IreMorning.tsx는 Android BackHandler와 VoiceOver onAccessibilityEscape를 갖추고, NameTag.tsx도 onAccessibilityEscape를 갖춘다', () => {
    const ire = read('apps/mobile/src/screens/IreMorning.tsx');
    expect(ire).toContain("BackHandler.addEventListener('hardwareBackPress'");
    expect(ire).toContain('onAccessibilityEscape={onDone}');

    const tag = read('apps/mobile/src/screens/NameTag.tsx');
    expect(tag).toContain('onAccessibilityEscape={onClose}');
  });
});
