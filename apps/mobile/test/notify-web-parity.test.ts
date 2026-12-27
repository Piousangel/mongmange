// notify.ts <-> notify.web.ts 공개 export 1:1 정합성 회귀 테스트.
// 웹(GameApp) 부팅 시 누락된 스텁(예: scheduleMealNudge·cancelMealNudge)으로 인한 TypeError 재발을 원천 차단한다.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({
  Linking: { openSettings: async () => {} },
  Platform: { OS: 'web' },
}));

import * as nativeNotify from '../src/game/notify';
import * as webNotify from '../src/game/notify.web';

type PublicKeys<T> = {
  [K in keyof T]: K extends `__${string}` ? never : K;
}[keyof T];
type PublicNotifySurface = Pick<typeof nativeNotify, PublicKeys<typeof nativeNotify>>;

// 컴파일 타임 타입 시그니처 1:1 대조(매개변수·반환형 불일치 시 pnpm typecheck 실패)
const _webSatisfiesNative: PublicNotifySurface = webNotify;
const _nativeSatisfiesWeb: typeof webNotify = nativeNotify;
void _webSatisfiesNative;
void _nativeSatisfiesWeb;

const SRC_ROOT = path.resolve(__dirname, '../src');

function walkTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walkTsFiles(full));
    else if (/\.(ts|tsx)$/.test(full)) out.push(full);
  }
  return out;
}

describe('notify.ts ↔ notify.web.ts 공개 export 정합성', () => {
  it('테스트 전용(__*)을 제외한 모든 공개 런타임 export 이름과 타입이 1:1 일치한다', () => {
    const nativePublic = Object.keys(nativeNotify)
      .filter((k) => !k.startsWith('__'))
      .sort();
    const webPublic = Object.keys(webNotify)
      .filter((k) => !k.startsWith('__'))
      .sort();

    expect(webPublic).toEqual(nativePublic);
    expect(webPublic).toEqual(
      expect.arrayContaining([
        'permission',
        'requestPermission',
        'scheduleMorning',
        'scheduleMealNudge',
        'cancelMealNudge',
        'cancelMorning',
        'openSettings',
      ]),
    );

    for (const key of nativePublic) {
      const k = key as keyof typeof webNotify;
      expect(typeof webNotify[k], key).toBe(typeof nativeNotify[k]);
    }
  });

  it('앱 소스에서 ./notify로부터 import하는 모든 심볼이 notify.web.ts에 존재한다', () => {
    const imported = new Set<string>();
    const importRe = /import\s+(?!type\s)\{([^}]+)\}\s+from\s+['"]\.\/notify['"]/g;
    for (const file of walkTsFiles(SRC_ROOT)) {
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(importRe)) {
        for (const raw of m[1]!.split(',')) {
          const cleaned = raw.replace(/\btype\s+\S+/, '').trim();
          if (!cleaned) continue;
          const name = cleaned.split(/\s+as\s+/)[0]!.trim();
          if (name) imported.add(name);
        }
      }
    }
    expect(imported.size).toBeGreaterThan(0);
    for (const sym of imported) {
      expect(typeof (webNotify as Record<string, unknown>)[sym], `notify.web.ts missing ${sym}`).toBe('function');
    }
  });

  it('notify.web.ts의 모든 공개 함수가 웹 환경에서 예외 없이 안전한 no-op으로 동작한다', async () => {
    await expect(webNotify.permission()).resolves.toBe('undetermined');
    await expect(webNotify.requestPermission()).resolves.toBe('denied');
    await expect(webNotify.scheduleMorning(Date.now() + 60_000)).resolves.toBe('off');
    await expect(webNotify.scheduleMealNudge(Date.now() + 60_000)).resolves.toBe('off');
    await expect(webNotify.cancelMealNudge()).resolves.toBeUndefined();
    await expect(webNotify.cancelMorning()).resolves.toBeUndefined();
    expect(() => webNotify.openSettings()).not.toThrow();
  });
});
