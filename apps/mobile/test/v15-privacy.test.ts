// V15 개인정보·안전(앱 몫): 쓴 말(입력 글자)은 기본으로 어디에도 나타나거나 남지 않는다.
// - (a) 기본값에서 쓴 글자가 화면 쪽 가림·세이브·맡겨 두기 업로드·공유 재료·로그에 없다
// - (b) '쓴 말 보이기'(meta.showWritten, 기본 끔)는 입력 시트 안 확인에만 닿는다. 공유·업로드·핑·링크에는 닿지 않는다(1.0은 글자를 저장하지 않으므로 실을 글자도 없다)
// - 핑 차원에 말결 id가 없음은 packages/contract/test/ping-privacy.test.ts
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { v3, type KV } from '@mong/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setFeature } from '../src/features';
import { __configureForTest, boot, dispatch, getSnapshot, getV3, install, setMeta, DEFAULT_META } from '../src/game/store';
import { A11Y_GRIND_MS, handoverEvent } from '../src/game/v3Flow';
import { messages } from '../src/i18n';
import { maskWritten } from '../src/screens/wordMask';

const SRC = path.join(__dirname, '../src');
const KST_NOON = Date.UTC(2026, 10, 25, 3, 0);
// 사전에 없고 어느 문구와도 겹치지 않는 표지 낱말(모르는 말로 판정된다)
const MARK = 'qzxvb';
function memKV(): KV & { m: Map<string, string> } {
  const m = new Map<string, string>();
  return { m, getString: (k) => m.get(k), set: (k, v) => void m.set(k, v), remove: (k) => void m.delete(k) };
}
let t = KST_NOON;
let kv = memKV();
beforeEach(() => {
  t = KST_NOON;
  kv = memKV();
  setFeature('conceptV3', true);
  __configureForTest({ kv, now: () => t });
});
afterEach(() => {
  setFeature('conceptV3', null);
  vi.restoreAllMocks();
});

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(n)) out.push(p);
  }
  return out;
}

describe('(a) 기본값: 쓴 글자는 어디에도 남지 않는다', () => {
  it('판정 결과(Interpretation)·저장 말결에 글자가 없다', () => {
    const a = v3.interpretWord(MARK, 'en');
    expect(JSON.stringify(a)).not.toContain(MARK);
    expect(JSON.stringify(v3.storedWordOf(a))).not.toContain(MARK);
  });

  it('건네고 나면 세이브·메타·맡겨 두기 업로드 본문 어디에도 글자가 없고 로그에도 안 나온다', () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => undefined));
    boot();
    install({ x: 0, y: 0 });
    t += 1000;
    dispatch({ type: 'grind', durationMs: A11Y_GRIND_MS });
    t += 1000;
    const pick = { interpretation: v3.interpretWord(MARK, 'en'), chars: MARK.length };
    dispatch(handoverEvent(pick, { birthShape: false, jeong: false }));
    expect(getV3()!.v3.words).toHaveLength(1);
    for (const [k, v] of kv.m) expect(v, `kv ${k}`).not.toContain(MARK);
    expect(JSON.stringify(getSnapshot())).not.toContain(MARK);
    expect(v3.uploadBodyV3(getV3()!, t)).not.toContain(MARK);
    for (const s of spies) expect(JSON.stringify(s.mock.calls)).not.toContain(MARK);
  });

  it('기본 메타는 쓴 말 보이기 꺼짐이고, 옛 메타(칸 없음)·엉뚱한 값도 꺼짐으로 읽는다(세이브 판 영향 없음)', () => {
    expect(DEFAULT_META.showWritten).toBe(false);
    boot();
    expect(getSnapshot().meta.showWritten).toBe(false);
    for (const raw of [{ v: 1 }, { v: 1, showWritten: 'yes' }, { v: 1, showWritten: 1 }]) {
      const k2 = memKV();
      k2.set('mong.meta', JSON.stringify(raw));
      __configureForTest({ kv: k2, now: () => t });
      boot();
      expect(getSnapshot().meta.showWritten, JSON.stringify(raw)).toBe(false);
    }
  });

  it('입력칸 가림: 꺼짐이면 글자 수만큼의 먹점, 켜짐이면 그대로. 공백은 점으로 바꾸지 않는다', () => {
    expect(maskWritten('포근', false)).toBe('••');
    expect(maskWritten('a b', false)).toBe('• •');
    expect(maskWritten('', false)).toBe('');
    expect(maskWritten('포근', true)).toBe('포근');
    // 코드 포인트 단위(이모지 하나 = 점 하나)
    expect(maskWritten('😀', false)).toBe('•');
  });
});

describe('(b) 쓴 말 보이기는 입력 시트 안에만 닿는다', () => {
  const sheet = readFileSync(path.join(SRC, 'screens/V3Sheets.tsx'), 'utf8');
  it('설정을 켜고 끄면 메타에 저장되고 다시 부팅해도 이어진다', () => {
    boot();
    setMeta({ showWritten: true });
    expect(getSnapshot().meta.showWritten).toBe(true);
    __configureForTest({ kv, now: () => t });
    boot();
    expect(getSnapshot().meta.showWritten).toBe(true);
    setMeta({ showWritten: false });
    expect(JSON.parse(kv.m.get('mong.meta')!).showWritten).toBe(false);
  });

  it('showWritten은 시트·설정 줄·배선·메타 밖에서 읽지 않는다(공유·업로드·핑·링크·위젯·세이브에 닿지 않음)', () => {
    const allowed = new Set(['screens/V3Sheets.tsx', 'screens/NoteSheet.tsx', 'screens/wordMask.ts', 'game/GameApp.tsx', 'game/store.ts']);
    const hits = walk(SRC)
      .map((f) => path.relative(SRC, f))
      .filter((rel) => /(?<![.\w])showWritten\b/.test(readFileSync(path.join(SRC, rel), 'utf8')));
    expect(hits.filter((h) => !allowed.has(h))).toEqual([]);
    expect(hits).toContain('screens/V3Sheets.tsx');
  });

  it('공유·맡겨 두기·핑·위젯 코드는 입력 시트·낱말 해석을 부르지 않는다', () => {
    const dirs = ['share', 'cloud', 'net', 'widget'];
    for (const d of dirs) {
      for (const f of walk(path.join(SRC, d))) {
        const src = readFileSync(f, 'utf8');
        expect(src, f).not.toMatch(/interpretWord|V3Sheets|WordSheet|wordMask|maskWritten/);
      }
    }
  });

  it('R8: 입력칸은 자동 고침·맞춤법 끔이고 secureTextEntry를 쓰지 않으며, 시트는 console을 쓰지 않는다', () => {
    expect(sheet).toContain('autoCorrect={false}');
    expect(sheet).toContain('spellCheck={false}');
    expect(sheet).not.toContain('secureTextEntry');
    expect(sheet).not.toMatch(/console\./);
  });

  it('문구: ko·en 둘 다 있다(쓴 말 보이기 단추·설정 줄·안내)', () => {
    for (const k of ['v3.word.show', 'v3.word.hide', 'note.privacySection', 'note.showWritten', 'note.showWritten.hint']) {
      expect(messages('ko')[k as keyof ReturnType<typeof messages>], `ko ${k}`).toBeTruthy();
      expect(messages('en')[k as keyof ReturnType<typeof messages>], `en ${k}`).toBeTruthy();
    }
  });
});
