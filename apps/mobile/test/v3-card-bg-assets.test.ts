// v3 꿈 카드 바탕 에셋(12-02 팀 결정 2차·3차·4차): 파일 목록·번들 예산(≤ 0.7MB)·코드 목록 일치, 앞 풀은 꿈 바탕만, 애도 = 컬러 972×1125.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const DIR = path.join(__dirname, '../assets/cardbg');
const files = readdirSync(DIR).sort();

/** WebP(VP8/VP8L/VP8X) 머리글에서 폭·높이 */
function webpSize(buf: Buffer): [number, number] {
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  if (kind === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)];
  }
  return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
}

describe('v3 꿈 카드 바탕 에셋', () => {
  it('파일 = 꿈 4장(들·물가·언덕 길·마당 흙 — 바탕·앞 풀·땅 선) + 애도 1장(바탕·땅 선) — 빛 마스크·애도 앞 풀 없음(4차)', () => {
    expect(files).toEqual(['field.front.webp', 'field.ground.json', 'field.webp', 'grief.ground.json', 'grief.webp', 'path.front.webp', 'path.ground.json', 'path.webp', 'shore.front.webp', 'shore.ground.json', 'shore.webp', 'yard.front.webp', 'yard.ground.json', 'yard.webp']);
  });
  it('번들 합 ≤ 0.7MB(마당 흙 반입 뒤 약 0.47MB — 마당 바탕 111KB + 앞 풀 3KB + 땅 선)', () => {
    const total = files.reduce((n, f) => n + statSync(path.join(DIR, f)).size, 0);
    expect(total).toBeLessThanOrEqual(0.7 * 1024 * 1024);
  });
  it('크기: 꿈 바탕·앞 풀 900×1125, 애도 972×1125(가운데 900 창)', () => {
    for (const f of files.filter((x) => x.endsWith('.webp'))) expect(webpSize(readFileSync(path.join(DIR, f))), f).toEqual(f.startsWith('grief') ? [972, 1125] : [900, 1125]);
  });
  it('코드(cardBgRasters)가 부르는 파일 = 있는 webp 전부', () => {
    const src = readFileSync(path.join(__dirname, '../src/render/dreamCard/cardBgRasters.ts'), 'utf8');
    const req = [...src.matchAll(/assets\/cardbg\/([\w.]+\.webp)/g)].map((m) => m[1]).sort();
    expect(req).toEqual(files.filter((x) => x.endsWith('.webp')));
  });
});
