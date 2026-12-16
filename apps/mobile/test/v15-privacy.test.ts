// V15 개인정보·안전(앱 몫): 쓴 말(입력 글자)은 기본으로 어디에도 나타나거나 남지 않는다.
// - (a) 기본값에서 쓴 글자가 화면 쪽 가림·세이브·맡겨 두기 업로드·공유 재료·로그에 없다
// - (b) 쓴 말은 입력 시트 밖으로 나가지 않는다(1.0 "쓴 말 보이기"는 기능 0, 되돌림 고정)
// - 핑 차원에 말결 id가 없음은 packages/contract/test/ping-privacy.test.ts
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { v3, type KV } from '@mong/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setFeature } from '../src/features';
import { __configureForTest, boot, dispatch, getSnapshot, getV3, install } from '../src/game/store';
import { A11Y_GRIND_MS, handoverEvent } from '../src/game/v3Flow';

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
});

describe('(b) 쓴 말은 입력 시트 밖으로 나가지 않는다', () => {
  const sheet = readFileSync(path.join(SRC, 'screens/V3Sheets.tsx'), 'utf8');

  it('공유·맡겨 두기·핑·위젯 코드는 입력 시트·낱말 해석을 부르지 않는다', () => {
    for (const d of ['share', 'cloud', 'net', 'widget']) {
      for (const f of walk(path.join(SRC, d))) {
        expect(readFileSync(f, 'utf8'), f).not.toMatch(/interpretWord|V3Sheets|WordSheet/);
      }
    }
  });

  it('R8(기존 동작): 입력칸은 자동 고침·맞춤법 끔이고 secureTextEntry를 쓰지 않으며, 시트는 console을 쓰지 않는다', () => {
    expect(sheet).toContain('autoCorrect={false}');
    expect(sheet).toContain('spellCheck={false}');
    expect(sheet).not.toContain('secureTextEntry');
    expect(sheet).not.toMatch(/console\./);
  });

  it("'쓴 말 보이기'(공유에 글자 넣기)는 1.0 기능 0 — showWritten·wordMask 같은 이름이 앱 소스에 없다(되돌림 고정)", () => {
    for (const f of walk(SRC)) expect(readFileSync(f, 'utf8'), f).not.toMatch(/showWritten|wordMask|maskWritten/);
  });
});
