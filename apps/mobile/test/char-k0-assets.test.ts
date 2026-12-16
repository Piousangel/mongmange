// k0-tail 번들·정적 검사: 감 래스터를 번들에서 뺐고, 렌더·카드 소스에 감 코드 경로가 없고, 귀 안쪽 래스터가 몸 래스터와 같은 판이다.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const DIR = path.join(__dirname, '../assets/character');
const SRC = path.join(__dirname, '../src');
const webpSize = (f: string) => {
  const b = readFileSync(path.join(DIR, f));
  expect(b.subarray(12, 16).toString('ascii')).toBe('VP8X');
  return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
};

describe('k0-tail 에셋·소스', () => {
  it('kaki.webp는 번들에 없고 ear-inner.webp가 있다', () => {
    const files = readdirSync(DIR);
    expect(files).not.toContain('kaki.webp');
    expect(files).toContain('ear-inner.webp');
  });
  it('귀 안쪽 래스터 = 몸 래스터와 같은 크기(같은 자리 상자로 그림)', () => {
    const lay = JSON.parse(readFileSync(path.join(DIR, 'layout.json'), 'utf8'));
    expect(webpSize('body.webp')).toEqual(lay.body.size);
    expect(webpSize('ear-inner.webp')).toEqual(lay.body.size);
  });
  it('정적 검사: charRasters · Mongmangi · DreamCard에 kaki 코드 경로가 없다', () => {
    for (const f of ['render/charRasters.ts', 'render/Mongmangi.tsx', 'render/dreamCard/DreamCard.tsx']) expect(readFileSync(path.join(SRC, f), 'utf8'), f).not.toMatch(/kaki/i);
    expect(readFileSync(path.join(SRC, 'render/charRasters.ts'), 'utf8')).toContain('assets/character/ear-inner.webp');
  });
});
