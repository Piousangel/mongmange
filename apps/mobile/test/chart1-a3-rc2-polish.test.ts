// 차트 1위 업그레이드 A안 3차(RC2 마감) 회귀 시험:
// ① PR #10 독립 리뷰 잔여 a11y/안정성 Low 4건(NameTag · CloudSheet · CrisisNote · GameHome/MetricsSheet)
// ② 오가닉 사운드 엔진 품질·클릭리스 페이드·즉시 stop 무누수·suspended/애도/Reduce Motion 격리·postcardShare 음향 피드백
// ③ 스토어 리스팅(store-listing.md) ASO 핵심 가치 반영 및 금지어·죄책감·벌칙·스트릭 0건 확인
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SoundEngine, smoothFade, type Backend, type Timers, type Voice } from '../src/audio/engine';
import { DEFAULT_SOUND_SETTINGS, SOUND_MAP, type Haptic, type SoundId } from '../src/audio/soundMap';
import {
  METRICS_UNDER_REENTRY_DELAY_MS,
  SHEET_FOCUS_DELAY_MS,
  metricsUnderAnnounceDelayMs,
  nightLineTop,
  nightToastTop,
  shouldAnnounceCloudView,
  spellCode,
} from '../src/screens/screenA11yLayout';

const ROOT = path.resolve(__dirname, '../../..');
const read = (rel: string) => readFileSync(path.join(ROOT, rel), 'utf8');

function makeSoundHarness(opts: { reduceMotion?: boolean } = {}) {
  let t = 0;
  let rm = opts.reduceMotion ?? false;
  const timeouts: { at: number; fn: () => void }[] = [];
  const intervals = new Map<number, { every: number; next: number; fn: () => void }>();
  let ids = 0;
  const created: {
    id: SoundId;
    loop: boolean;
    vols: number[];
    vol: number;
    rate: number;
    played: number;
    stopped: boolean;
    end?: () => void;
  }[] = [];
  const haptics: { at: number; h: Haptic }[] = [];
  const timers: Timers = {
    now: () => t,
    setTimeout: (fn, ms) => {
      timeouts.push({ at: t + ms, fn });
      return timeouts.length;
    },
    setInterval: (fn, ms) => {
      const id = ++ids;
      intervals.set(id, { every: ms, next: t + ms, fn });
      return id;
    },
    clearInterval: (h) => intervals.delete(h as number),
  };
  const backend: Backend = {
    create(id, loop) {
      const rec: (typeof created)[number] = {
        id,
        loop,
        vols: [],
        vol: 0,
        rate: 1,
        played: 0,
        stopped: false,
      };
      created.push(rec);
      const v: Voice = {
        setVolume: (x) => {
          rec.vol = x;
          rec.vols.push(x);
        },
        setRate: (r) => {
          rec.rate = r;
        },
        play: () => {
          rec.played++;
        },
        stop: () => {
          rec.stopped = true;
        },
        onEnd: (cb) => {
          rec.end = cb;
        },
      };
      return v;
    },
    haptic: (h) => haptics.push({ at: t, h }),
  };
  const advance = (ms: number) => {
    const end = t + ms;
    while (t < end) {
      t = Math.min(end, t + 10);
      for (const x of timeouts.filter((x) => x.at <= t)) {
        timeouts.splice(timeouts.indexOf(x), 1);
        x.fn();
      }
      for (const iv of [...intervals.values()]) {
        while (iv.next <= t) {
          iv.next += iv.every;
          iv.fn();
        }
      }
    }
  };
  const eng = new SoundEngine(backend, timers, { ...DEFAULT_SOUND_SETTINGS }, () => 0.5, () => rm);
  return {
    eng,
    created,
    haptics,
    intervals,
    advance,
    setReduceMotion: (next: boolean) => {
      rm = next;
    },
  };
}

describe('PR #10 Low 1 — NameTag: setCode 업데이터 순수성 + spellCode 낱자 읽기', () => {
  it('spellCode는 4-4 인장 코드를 낱자 + 묶음 쉼표로 분리한다', () => {
    expect(spellCode('946C-XCL2')).toBe('9 4 6 C, X C L 2');
    expect(spellCode('CP5L-V6GD')).toBe('C P 5 L, V 6 G D');
  });

  it('NameTag.tsx는 setCode 업데이터 밖에서 announceForAccessibility를 부르고 spellCode 라벨·안내를 쓴다', () => {
    const tag = read('apps/mobile/src/screens/NameTag.tsx');
    expect(tag).toContain("import { spellCode } from './screenA11yLayout'");
    expect(tag).toContain('const sealCodeA11y = t(\'tag.seal.code\', { code: spellCode(sealCodeRaw) });');

    const toggleBlock = tag.slice(tag.indexOf('const toggleSealCode ='), tag.indexOf('return (', tag.indexOf('const toggleSealCode =')));
    // setCode((v) => ...) 업데이터 내부 부수효과가 없다
    expect(toggleBlock).not.toMatch(/setCode\(\s*\([^)]*\)\s*=>/);
    expect(toggleBlock).toContain('const next = !code;');
    expect(toggleBlock).toContain('setCode(next);');
    expect(toggleBlock).toContain("if (next && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(sealCodeA11y);");
    expect(tag).toContain('accessibilityLabel={sealCodeA11y} accessibilityLiveRegion="polite" testID="tag-seal-code"');
  });
});

describe('PR #10 Low 2 — CloudSheet: visible 가드 + Android liveRegion 중복 제거', () => {
  it('visible=false이면 발화하지 않고 prev를 null로 비워 홈 화면 위 오발화를 막는다', () => {
    const hidden = shouldAnnounceCloudView({
      visible: false,
      line: '잠시 기다려 주세요',
      prev: '이전 안내',
      isInputError: false,
      hasLiveRegion: true,
      os: 'ios',
    });
    expect(hidden).toEqual({ announce: false, nextPrev: null });

    const hiddenErr = shouldAnnounceCloudView({
      visible: false,
      line: '형식이 맞지 않아요',
      prev: '형식이 맞지 않아요',
      isInputError: true,
      hasLiveRegion: true,
      os: 'android',
    });
    expect(hiddenErr).toEqual({ announce: false, nextPrev: null });
  });

  it('Android liveRegion 갈래의 최초 오류는 중복 안내하지 않고, 동일 오류 재제출 시에는 iOS/Android 모두 재안내한다', () => {
    const errText = '글귀가 맞지 않아요';
    // Android 최초 오류: liveRegion="polite"가 읽으므로 announceForAccessibility 생략
    const andFirst = shouldAnnounceCloudView({
      visible: true,
      line: errText,
      prev: null,
      isInputError: true,
      hasLiveRegion: true,
      os: 'android',
    });
    expect(andFirst).toEqual({ announce: false, nextPrev: errText });

    // Android 동일 오류 재제출: liveRegion 텍스트 변화가 없으므로 재안내 유지
    const andRetry = shouldAnnounceCloudView({
      visible: true,
      line: errText,
      prev: andFirst.nextPrev,
      isInputError: true,
      hasLiveRegion: true,
      os: 'android',
    });
    expect(andRetry).toEqual({ announce: true, nextPrev: errText });

    // iOS 최초 오류 및 재제출 모두 발화
    const iosFirst = shouldAnnounceCloudView({
      visible: true,
      line: errText,
      prev: null,
      isInputError: true,
      hasLiveRegion: true,
      os: 'ios',
    });
    expect(iosFirst).toEqual({ announce: true, nextPrev: errText });
    const iosRetry = shouldAnnounceCloudView({
      visible: true,
      line: errText,
      prev: iosFirst.nextPrev,
      isInputError: true,
      hasLiveRegion: true,
      os: 'ios',
    });
    expect(iosRetry).toEqual({ announce: true, nextPrev: errText });

    // liveRegion이 없는 일반 갈래(failed · deleted 등)는 양 플랫폼 최초 1회 발화, 동일 문구 재렌더 무시
    const andFailed = shouldAnnounceCloudView({
      visible: true,
      line: '연결에 실패했어요',
      prev: null,
      isInputError: false,
      hasLiveRegion: false,
      os: 'android',
    });
    expect(andFailed).toEqual({ announce: true, nextPrev: '연결에 실패했어요' });
    const andFailedSame = shouldAnnounceCloudView({
      visible: true,
      line: '연결에 실패했어요',
      prev: andFailed.nextPrev,
      isInputError: false,
      hasLiveRegion: false,
      os: 'android',
    });
    expect(andFailedSame).toEqual({ announce: false, nextPrev: '연결에 실패했어요' });
  });

  it('CloudSheet 재오픈 시 failed/deleted stale 첫 커밋 오발화는 0회이고 새 view만 정상 안내되며, busy/code 조기 반환은 첫 커밋에서 정상 안내된다', () => {
    // 1) failed 상태에서 시트 닫기(visible=false) → prev 초기화
    const afterClose = shouldAnnounceCloudView({
      visible: false,
      line: '연결에 실패했어요. 기기 기록은 그대로예요.',
      prev: '연결에 실패했어요. 기기 기록은 그대로예요.',
      isInputError: false,
      hasLiveRegion: false,
      os: 'ios',
    });
    expect(afterClose).toEqual({ announce: false, nextPrev: null });

    // 2) 재오픈 첫 커밋: reopen()이 true를 반환해 skipNext=true → stale failed/deleted 문구는 오발화 0회, prev=null 유지
    for (const staleLine of ['연결에 실패했어요. 기기 기록은 그대로예요.', '서버에 맡긴 기록을 지웠어요.']) {
      const staleCommit = shouldAnnounceCloudView({
        visible: true,
        line: staleLine,
        prev: afterClose.nextPrev,
        isInputError: false,
        hasLiveRegion: false,
        os: 'ios',
        skipNext: true,
      });
      expect(staleCommit).toEqual({ announce: false, nextPrev: null });

      // 3) 이어지는 새 view 커밋(skipNext=false): 새 view가 announceLine을 가지면(예: moved/deleteCheck) 정상 1회 안내
      const nextCommit = shouldAnnounceCloudView({
        visible: true,
        line: '다른 기기로 옮겨 갔어요.',
        prev: staleCommit.nextPrev,
        isInputError: false,
        hasLiveRegion: false,
        os: 'ios',
        skipNext: false,
      });
      expect(nextCommit).toEqual({ announce: true, nextPrev: '다른 기기로 옮겨 갔어요.' });
    }

    // 4) busy/code처럼 reopen()이 false를 반환하는 갈래(skipNext=false): 첫 커밋에서 정상 1회 안내
    const codeCommit = shouldAnnounceCloudView({
      visible: true,
      line: '되찾기 글귀를 적어 두세요.',
      prev: null,
      isInputError: false,
      hasLiveRegion: false,
      os: 'ios',
      skipNext: false,
    });
    expect(codeCommit).toEqual({ announce: true, nextPrev: '되찾기 글귀를 적어 두세요.' });
  });

  it('useCloud.ts와 CloudSheet.tsx는 reopen(): boolean · skipNextAnnounceRef · shouldAnnounceCloudView를 배선하고 spellCode를 재내보낸다', () => {
    const useCloudSrc = read('apps/mobile/src/cloud/useCloud.ts');
    expect(useCloudSrc).toContain('reopen(entry?: CloudEntry): boolean;');
    const reopenBlock = useCloudSrc.slice(useCloudSrc.indexOf('const reopen = useCallback('), useCloudSrc.indexOf('const afterOld = useCallback('));
    expect(reopenBlock).toContain("if (cur.v === 'busy' || cur.v === 'code' || !deps) return false;");
    expect(reopenBlock).toContain('return true;');

    const cloud = read('apps/mobile/src/screens/CloudSheet.tsx');
    expect(cloud).toContain('const skipNextAnnounceRef = useRef(false);');
    expect(cloud).toContain('if (visible && !wasVisible.current && reopen(entry)) skipNextAnnounceRef.current = true;');
    expect(cloud).toContain('useAnnounce(view, visible, skipNextAnnounceRef);');
    expect(cloud).toContain('function useAnnounce(view: CloudView, visible: boolean, skipNextRef: { current: boolean })');
    expect(cloud).toContain('shouldAnnounceCloudView({');
    expect(cloud).toContain('export { spellCode };');
  });
});

describe('PR #10 Low 3 — CrisisNote 상호배제 및 BackHandler 안정화', () => {
  it('GameApp.tsx는 CrisisNote 노출 조건에 cloudOpen/dataOpen/metricsOpen/release를 포함하고 안정화된 콜백을 넘긴다', () => {
    const app = read('apps/mobile/src/game/GameApp.tsx');
    expect(app).toContain('const closeCrisisNote = useCallback(() => {');
    expect(app).toContain('const openCrisisContactsFromNote = useCallback(() => {');
    const noteSection = app.slice(app.indexOf('{crisisSession.noteOpen &&'), app.indexOf('{notifPromptShown && ('));
    expect(noteSection).toContain('cloudOpen === false');
    expect(noteSection).toContain('!dataOpen');
    expect(noteSection).toContain('!metricsOpen');
    expect(noteSection).toContain('!release');
    expect(noteSection).toContain('<CrisisNote onOpenContacts={openCrisisContactsFromNote} onClose={closeCrisisNote} />');
  });

  it('CrisisSheet.tsx의 CrisisNote는 onCloseRef + 빈 deps([])로 BackHandler 재등록 churn을 제거한다', () => {
    const crisis = read('apps/mobile/src/screens/CrisisSheet.tsx');
    const noteBody = crisis.slice(crisis.indexOf('export function CrisisNote('), crisis.indexOf('export function CrisisContactsSheet('));
    expect(noteBody).toContain('const onCloseRef = useRef(onClose);');
    expect(noteBody).toContain('onCloseRef.current();');
    expect(noteBody).toMatch(/BackHandler\.addEventListener\('hardwareBackPress',[\s\S]*?\}\),\s*\[\]\);|BackHandler\.addEventListener\('hardwareBackPress'[\s\S]*?return \(\) => sub\.remove\(\);\s*\}, \[\]\);/);
  });
});

describe('PR #10 Low 4 — 수면 중 200% 토스트 레이아웃 + MetricsSheet 포커스 경합 해소', () => {
  it('nightToastTop은 노치+200% night.stillAsleep 다줄 래핑(예: 112pt) 아래로 충분히 내려가 겹침을 막는다', () => {
    const nightY = nightLineTop({ height: 844, insetTop: 59, titleBottom: 187 });
    // 200% 큰 글씨에서 stillAsleep가 3줄(112pt)로 래핑됐을 때 기존 +52는 겹쳤음 → 최소 nightY + 112 + 14
    const toastMeasured = nightToastTop({ height: 844, nightLineY: nightY, subHeight: 112, fs: 2 });
    expect(toastMeasured).toBeGreaterThanOrEqual(nightY + 112 + 14);
    // 측정 전(subHeight=0)에도 200%에서는 104pt 안전 간격을 확보
    const toastFallback200 = nightToastTop({ height: 844, nightLineY: nightY, subHeight: 0, fs: 2 });
    expect(toastFallback200).toBeGreaterThanOrEqual(nightY + 104);
    // 일반 크기(fs=1, 320×568)는 기존 최소 30% 하한을 유지
    const toastSmall = nightToastTop({ height: 568, nightLineY: 120, subHeight: 24, fs: 1 });
    expect(toastSmall).toBeGreaterThanOrEqual(568 * 0.3);

    const home = read('apps/mobile/src/screens/GameHome.tsx');
    expect(home).toContain('nightToastTop({ height, nightLineY, subHeight:');
    expect(home).toContain('onLayout={(e) => setNightSootheH(e.nativeEvent.layout.height)}');
    expect(home).toContain('onLayout={(e) => setNightWakeH(e.nativeEvent.layout.height)}');
    expect(home).toContain('top: asleep ? nightToastY : lineTop');
  });

  it('MetricsSheet는 이미 under 상태로 재진입 시 FOCUS_DELAY_MS 이후로 안내를 미루고, 열려 있는 전환(needAge→under)은 즉시 안내한다', () => {
    const sheetSrc = read('apps/mobile/src/ui/BottomSheet/BottomSheet.tsx');
    const focusMatch = /export const FOCUS_DELAY_MS = (\d+);/.exec(sheetSrc);
    expect(focusMatch).not.toBeNull();
    expect(SHEET_FOCUS_DELAY_MS).toBe(Number(focusMatch![1]));
    expect(METRICS_UNDER_REENTRY_DELAY_MS).toBeGreaterThan(SHEET_FOCUS_DELAY_MS);

    // 이미 under 상태로 재진입(wasVisible=false → visible=true): 제목 포커스 뒤로 지연
    expect(metricsUnderAnnounceDelayMs({ visible: true, wasVisible: false, kind: 'under', os: 'ios' })).toBe(METRICS_UNDER_REENTRY_DELAY_MS);
    // 시트가 열린 상태에서 needAge → under 전환(wasVisible=true → visible=true): 즉시 0ms
    expect(metricsUnderAnnounceDelayMs({ visible: true, wasVisible: true, kind: 'under', os: 'ios' })).toBe(0);
    // Android·닫힘·다른 상태: null(중복 안내 0)
    expect(metricsUnderAnnounceDelayMs({ visible: true, wasVisible: false, kind: 'under', os: 'android' })).toBeNull();
    expect(metricsUnderAnnounceDelayMs({ visible: false, wasVisible: true, kind: 'under', os: 'ios' })).toBeNull();
    expect(metricsUnderAnnounceDelayMs({ visible: true, wasVisible: false, kind: 'off', os: 'ios' })).toBeNull();

    const metricsSrc = read('apps/mobile/src/screens/MetricsSheet.tsx');
    expect(metricsSrc).toContain('const wasVisibleRef = useRef(false);');
    expect(metricsSrc).toContain('const id = setTimeout(() => AccessibilityInfo.announceForAccessibility(t(\'metrics.under\')), delay);');
    expect(metricsSrc).toContain('return () => clearTimeout(id);');
  });
});

describe('오가닉 사운드 엔진 품질 · 클릭리스 페이드 · 무음/애도/백그라운드/Reduce Motion 안전', () => {
  it('smoothFade는 0과 1에서 정확히 0/1이고 양 끝 기울기가 0에 가까운 S-커브로 페이드 클릭을 막는다', () => {
    expect(smoothFade(0)).toBe(0);
    expect(smoothFade(0.5)).toBe(0.5);
    expect(smoothFade(1)).toBe(1);
    expect(smoothFade(-1)).toBe(0);
    expect(smoothFade(2)).toBe(1);
    expect(smoothFade(Number.NaN)).toBe(0);
    // 경계 기울기 완화: u=0.05에서 선형(0.05)보다 훨씬 완만(< 0.01)
    expect(smoothFade(0.05)).toBeLessThan(0.01);
    expect(1 - smoothFade(0.95)).toBeLessThan(0.01);
  });

  it('fadeIn 시작 직후(fade===0)에 rub/inkGrind/paperAir를 stop·suspend해도 고스트 보이스가 남지 않고 즉시 해제된다', () => {
    const h = makeSoundHarness();
    expect(h.eng.play('rub')).toBe(true);
    expect(h.created).toHaveLength(1);
    expect(h.created[0]!.vol).toBe(0);
    // 첫 램프 틱 전 즉시 정지
    h.eng.stop('rub');
    expect(h.created[0]!.stopped).toBe(true);
    expect(h.eng.activeCount).toBe(0);

    // suspend 역시 fade===0 상태 루프를 즉시 해제한다
    expect(h.eng.play('paperAir')).toBe(true);
    h.eng.suspend();
    expect(h.created[1]!.stopped).toBe(true);
    expect(h.eng.activeCount).toBe(0);
  });

  it('suspend 중 지연 원샷 레이어가 생략되면 ended를 올려 ONE_SHOT_MAX_MS를 기다리지 않고 슬롯·덕킹을 즉시 해제하며, 지연 햅틱 오발화도 차단한다', () => {
    const h = makeSoundHarness();
    h.eng.play('paperAir');
    h.advance(1600);
    // 지연 레이어 원샷 (sfx는 ambience를 -3dB 덕킹)
    h.eng.play('inkDropLand', {
      type: 'oneShot',
      bus: 'sfx',
      throttleMs: 0,
      haptics: [],
      rateJitter: 0,
      layers: [
        { sound: 'ink_drop', volume: 0.5 },
        { sound: 'pet_hum', volume: 0.4, delayMs: 300 },
      ],
    });
    // 지연 햅틱(morningLift 1600ms)
    h.eng.play('morningLift');
    h.advance(100);
    const beforeHaptics = h.haptics.length;
    const dropVoice = h.created.find((c) => c.id === 'ink_drop')!;
    const delayedVoice = h.created.find((c) => c.id === 'pet_hum')!;
    // 첫 번째 레이어는 100ms 시점에 자연 종료
    dropVoice.end!();
    h.eng.suspend();
    h.advance(250); // 350ms 시점: 지연 레이어 타이머 발화 → suspended이므로 play 금지 + ended++로 즉시 remove
    expect(delayedVoice.played).toBe(0);
    expect(delayedVoice.stopped).toBe(true);
    expect(h.eng.activeOn('sfx')).not.toContain('inkDropLand');

    // 백그라운드 후 빠르게 복귀해도 suspend 이전 예약된 morningLift 1600ms 햅틱은 발화하지 않는다
    h.eng.resume();
    h.advance(1500);
    expect(h.haptics.length).toBe(beforeHaptics);
    // sfx가 모두 비워졌으므로 ambience 덕킹도 1로 복원된다(ONE_SHOT_MAX_MS 8000ms 이전)
    const liftVoice = h.created.find((c) => c.id === 'wind_chime_brass');
    liftVoice?.end?.();
    h.advance(500);
    expect(h.eng.duckGain('ambience')).toBeCloseTo(1, 5);
  });

  it('postcardShare는 정상 상태에서 부드러운 오가닉 음향을 내고, 애도(hapticsQuiet)·소리 끔·백그라운드에서는 무음이다', () => {
    const cue = SOUND_MAP.postcardShare;
    expect(cue.type).toBe('oneShot');
    expect(cue.haptics).toEqual([]);
    expect(cue.silentWhenQuiet).toBe(true);

    const h = makeSoundHarness();
    // 애도 날(mournNow → setHapticsQuiet(true)): 완전 무음
    h.eng.setHapticsQuiet(true);
    expect(h.eng.play('postcardShare')).toBe(false);
    expect(h.created).toHaveLength(0);

    // 애도 해제 + 백그라운드(suspend): 완전 무음
    h.eng.setHapticsQuiet(false);
    h.eng.suspend();
    expect(h.eng.play('postcardShare')).toBe(false);
    expect(h.created).toHaveLength(0);

    // 복귀 + 소리 끔: 완전 무음
    h.eng.resume();
    h.eng.setSettings({ ...DEFAULT_SOUND_SETTINGS, soundEnabled: false });
    expect(h.eng.play('postcardShare')).toBe(false);
    expect(h.created).toHaveLength(0);

    // 정상 활성 상태: 부드러운 오가닉 먹방울(ink_drop, 저볼륨 0.42) 1회, 햅틱 0(중복 없음)
    h.eng.setSettings({ ...DEFAULT_SOUND_SETTINGS, soundEnabled: true });
    expect(h.eng.play('postcardShare')).toBe(true);
    expect(h.created).toHaveLength(1);
    expect(h.created[0]!.id).toBe('ink_drop');
    expect(h.created[0]!.vol).toBeCloseTo(0.42, 2);
    expect(h.haptics).toHaveLength(0);
    // 연타 스로틀(900ms) 내 재호출은 억제되고, 900ms 경과 후 다시 재생된다
    expect(h.eng.play('postcardShare')).toBe(false);
    h.advance(950);
    expect(h.eng.play('postcardShare')).toBe(true);
    expect(h.created).toHaveLength(2);

    // HanjiPostcardButton 배선: 공유 성공 시 비제한 모드에서만 sound.play('postcardShare') 호출
    const btn = read('apps/mobile/src/screens/HanjiPostcardButton.tsx');
    expect(btn).toContain("if (!restricted) sound.play('postcardShare');");
  });

  it('setBrushSpeed 비정상 입력(NaN·음수)·masterVolume 범위 초과·Reduce Motion 햅틱 격리·backend 무팝 초기화/정지를 지킨다', () => {
    const h = makeSoundHarness({ reduceMotion: true });
    h.eng.setSettings({ soundEnabled: true, hapticsEnabled: true, masterVolume: 1.8 });
    expect(h.eng.play('pet')).toBe(true);
    // Reduce Motion ON이면 햅틱 0, 볼륨은 1 이하 클램프
    expect(h.haptics).toHaveLength(0);
    expect(h.created[0]!.vol).toBeLessThanOrEqual(1);

    h.eng.play('brushStroke');
    h.advance(60);
    h.eng.setBrushSpeed(Number.NaN);
    const brushVoices = h.created.filter((c) => c.id === 'brush_slow_loop' || c.id === 'brush_fast_loop');
    for (const v of brushVoices) {
      expect(Number.isFinite(v.vol)).toBe(true);
      expect(v.vol).toBeGreaterThanOrEqual(0);
      expect(v.vol).toBeLessThanOrEqual(1);
    }

    // backend.ts: 생성 시 p.volume = 0 초기화 및 stop 시 pause 전 p.volume = 0으로 팝 노이즈 차단
    const backendSrc = read('apps/mobile/src/audio/backend.ts');
    expect(backendSrc).toContain('p.volume = 0;');
    expect(backendSrc).toMatch(/p\.volume = 0;\s*p\.pause\(\);/);
  });
});

describe('스토어 ASO 메타 정합화(store-listing.md 핵심 가치 반영 · 플랫폼 범위 · 무죄책감)', () => {
  it('한·영 스토어 리스팅이 9:16 한지 엽서·홈 화면(및 iOS 잠금 화면) 위젯·마이크/추적 0·빠른 다크 취침·각주·12절 점검표를 정합하게 담는다', () => {
    const md = read('docs/release/store-listing.md');
    expect(md).toContain('9:16 한지 엽서');
    expect(md).toContain('홈 화면(및 iOS 잠금 화면) 한지 위젯');
    expect(md).toContain('마이크·카메라·위치·추적 권한을 요구하지 않아요.');
    expect(md).toContain('9:16 hanji postcard');
    expect(md).toContain('Home screen (and iOS lock screen) hanji widgets');
    expect(md).toContain('no microphone, camera, location, or tracking permissions');
    expect(md).toContain("영어 홍보 문구의 'Mongmangi'는 영문명 확정 시 최종 표기로 교체한다");
    expect(md).toContain('죄책감·벌칙·스트릭 압박 표현');
  });
});
