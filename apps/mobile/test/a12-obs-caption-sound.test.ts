// A12(V7 마무리): 관찰 자막(처음 세 번·애도 날·스크린리더) + 대답 소리(소리 끔 0 · 한 대답에 한 번)
import { v3 } from '@mong/core';
import { describe, expect, it } from 'vitest';
import { SoundEngine, type Backend, type Timers } from '../src/audio/engine';
import { DEFAULT_SOUND_SETTINGS, type SoundId } from '../src/audio/soundMap';
import { DRINK_MS } from '../src/render/answer';
import { answerA11yText, answerSoundPlan, obsCaptionKey } from '../src/game/v3Flow';
import { en } from '../src/i18n/en';
import { ko } from '../src/i18n/ko';

const sense = (id: string, intensity: 1 | 2 | 3 = 2): v3.Interpretation => ({ kind: 'sense', sense: id, intensity, net: false });

describe('관찰 자막 — 보일 조건', () => {
  it('처음에는 말결 키를 돌려주고, 이미 세 번 보였으면(due false) null', () => {
    expect(obsCaptionKey(sense('bright.in.joy'), { due: true, mourn: false })).toBe('v3.obs.bright.in.joy');
    expect(obsCaptionKey(sense('bright.in.joy'), { due: false, mourn: false })).toBeNull();
  });
  it('애도 날은 0 — 횟수도 쓰지 않으니 호출부가 due를 그대로 두면 된다', () => {
    expect(obsCaptionKey(sense('low.in.sad'), { due: true, mourn: true })).toBeNull();
  });
  it('곁 대답·부르기·모르는 말에는 자막이 없다', () => {
    for (const a of [{ kind: 'stay', level: 'strong' }, { kind: 'stay', level: 'soft' }, { kind: 'call' }, { kind: 'unknown' }] as v3.Interpretation[])
      expect(obsCaptionKey(a, { due: true, mourn: false }), JSON.stringify(a)).toBeNull();
  });
  it('48칸 모두 ko·en 문구가 있고, 느낌표·숫자·속마음 낱말이 없다(heart-grain 5-1)', () => {
    for (const id of v3.SENSE_IDS) {
      const key = `v3.obs.${id}` as keyof typeof ko;
      for (const [lang, dict] of [['ko', ko], ['en', en]] as const) {
        const s = (dict as Record<string, string>)[key];
        expect(s, `${lang} ${key}`).toBeTruthy();
        expect(s, `${lang} ${key}`).not.toMatch(/[!！0-9]/);
      }
      expect(ko[key]).toMatch(/한 (방울이|송이가) 스며/);
      expect(ko[key]).not.toMatch(/화났|슬퍼|기뻐|속상/);
      // 오너 방향(12-13)·캐릭터 c1: 빗(오른쪽 두 가닥) 없음
      expect(ko[key]).not.toMatch(/빗|가닥/);
      expect((en as Record<string, string>)[key]).not.toMatch(/comb|strand|tuft/i);
    }
  });
});

describe('스크린리더 라벨', () => {
  it('처음 세 번은 자막 문장 그대로, 그 뒤는 모든 대답이 같은 한 줄(곁 대답과 구별되지 않게)', () => {
    expect(answerA11yText('자막 문장', 'v3.answer.a11y')).toBe('자막 문장');
    expect(answerA11yText(null, 'v3.answer.a11y')).toBe('v3.answer.a11y');
  });
});

describe('대답 소리', () => {
  it('말결 대답은 한 번만, 먹이 몸에 닿는 때(마시기 끝)에', () => {
    const p = answerSoundPlan(sense('bright.in.joy'));
    expect(p).toEqual([{ event: 'inkDropLand', atMs: DRINK_MS }]);
  });
  it('곁 대답도 같은 소리(위기 판정이 들리지 않게), 모르는 말도 같다', () => {
    expect(answerSoundPlan({ kind: 'stay', level: 'strong' })).toEqual(answerSoundPlan(sense('low.in.sad')));
    expect(answerSoundPlan({ kind: 'unknown' })).toEqual(answerSoundPlan(sense('low.in.sad')));
  });
  it('이름을 쓴 대답(call)은 여기서 소리를 더하지 않는다(M2 가락은 별도 몫)', () => {
    expect(answerSoundPlan({ kind: 'call' })).toEqual([]);
  });

  function engine(soundEnabled: boolean) {
    const created: SoundId[] = [];
    const timers: Timers = { now: () => 0, setTimeout: () => 0, setInterval: () => 0, clearInterval: () => {} };
    const backend: Backend = {
      create: (id) => {
        created.push(id);
        return { setVolume() {}, setRate() {}, play() {}, stop() {}, onEnd() {} };
      },
      haptic: () => {},
    };
    return { created, eng: new SoundEngine(backend, timers, { ...DEFAULT_SOUND_SETTINGS, soundEnabled }, () => 0.5) };
  }
  it('소리 끔이면 한 소리도 나지 않는다', () => {
    const { created, eng } = engine(false);
    for (const s of answerSoundPlan(sense('bright.in.joy'))) eng.play(s.event);
    expect(created).toEqual([]);
  });
  it('소리 켬이면 한 대답에 ink_drop 한 번, 같은 대답을 두 번 처리해도(스로틀) 두 번 나지 않는다', () => {
    const { created, eng } = engine(true);
    for (let i = 0; i < 2; i++) for (const s of answerSoundPlan(sense('bright.in.joy'))) eng.play(s.event);
    expect(created).toEqual(['ink_drop']);
  });
});
