// 캐릭터 정본 v2 레이어 래스터 번들 예산(12-03 PM 결정, 원료 v9 생성 판 — 오너 승인 · 12-17 k0-tail 귀): assets/character 합계 ≤ 300KB, 래스터 긴 변 ≥ 1024(layout.json),
// 앱 코드가 부르는 파일이 모두 있다(charRasters.ts require와 같은 이름).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const DIR = path.join(__dirname, '../assets/character');
const BUDGET = 300 * 1024;

describe('캐릭터 래스터 에셋', () => {
  it('합계 ≤ 300KB, 파일은 몸 · 질감 · 귀 안쪽 · 꼬리 넷 + layout · tails json', () => {
    const files = readdirSync(DIR).sort();
    expect(files).toEqual(['body.tex.webp', 'body.webp', 'ear-inner.webp', 'layout.json', 'tail-front.webp', 'tail-t1.webp', 'tail-t2.webp', 'tail-t3.webp', 'tails.json']);
    const total = files.reduce((a, f) => a + statSync(path.join(DIR, f)).size, 0);
    expect(total).toBeLessThanOrEqual(BUDGET);
  });

  it('webp 머리말 · 몸 래스터 긴 변 ≥ 1024 · charRasters.ts가 같은 파일을 부른다', () => {
    for (const f of ['body.webp', 'body.tex.webp', 'ear-inner.webp', 'tail-front.webp', 'tail-t1.webp', 'tail-t2.webp', 'tail-t3.webp']) {
      const b = readFileSync(path.join(DIR, f));
      expect(b.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(b.subarray(8, 12).toString('ascii')).toBe('WEBP');
    }
    const lay = JSON.parse(readFileSync(path.join(DIR, 'layout.json'), 'utf8'));
    expect(Math.max(...lay.body.size)).toBeGreaterThanOrEqual(1024);
    // 귀 끝이 잘리지 않음: 정수리(top) 위에 귀가 솟을 만큼 판이 있다(귀 끝 위 여백 ≥ 4px)
    expect(lay.body.top - lay.ears.riseW * lay.body.bodyW).toBeGreaterThanOrEqual(4);
    const src = readFileSync(path.join(__dirname, '../src/render/charRasters.ts'), 'utf8');
    for (const f of ['body.webp', 'body.tex.webp', 'ear-inner.webp', 'tail-front.webp', 'tail-t1.webp', 'tail-t2.webp', 'tail-t3.webp']) expect(src).toContain(`assets/character/${f}`);
  });
});
