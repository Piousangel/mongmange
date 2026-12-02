// 사물 48종 에셋(r2)·이음 표 원문 대조(DS-1 objects48, 블라인드 3차 통과): 파일 목록·번들 예산 3MB·코드 목록 일치,
// core 이음 표 = README 7절 '현재 48종 (v3)', 운영(conceptV3 꺼짐)에서는 사물 래스터를 불러오지 않는다.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { cardMongSpec, v3 } from '@mong/core';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@shopify/react-native-skia', () => ({ Skia: { Image: { MakeImageFromEncoded: () => null }, Data: { fromURI: async () => null } } }));
vi.mock('react-native', () => ({ Image: { resolveAssetSource: () => null } }));
vi.mock('react', () => ({ useEffect: (f: () => unknown) => void f(), useState: <T,>(v: T) => [v, () => undefined] })); // 효과를 바로 돌려 훅의 불러오기를 관측한다

const DIR = path.join(__dirname, '../assets/motifs/r2');
const files = readdirSync(DIR).sort();
const ids = v3.OBJECT_IDS;
const RED = ['kite', 'letter-plain', 'persimmon'];
const ROOT = path.join(__dirname, '../../..');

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

describe('사물 48종 에셋(assets/motifs/r2)', () => {
  it('파일 = 48종 × (먹 + 가림 마스크) + 주홍 자리 3장(감·연·편지) — 옛 r1 폴더는 그대로', () => {
    expect(files).toEqual([...ids.flatMap((id) => [`${id}.mask.webp`, `${id}.webp`]), ...RED.map((id) => `${id}.red.webp`)].sort());
    expect(readdirSync(path.join(DIR, '../r1')).filter((f) => f.endsWith('.webp'))).toHaveLength(22);
  });
  it('번들 예산: r2 폴더 합 ≤ 3MB(d-decision README 100행)', () => {
    const total = files.reduce((n, f) => n + statSync(path.join(DIR, f)).size, 0);
    expect(total).toBeLessThanOrEqual(3 * 1024 * 1024);
  });
  it('긴 변 448px(먹·마스크·주홍 자리)', () => {
    for (const f of files) {
      const [w, h] = webpSize(readFileSync(path.join(DIR, f)));
      expect(Math.max(w, h), f).toBe(448);
    }
  });
  it('코드(objectRasters)가 부르는 파일 = 폴더의 webp 전부(먹·마스크 + 주홍 자리 3장), id 목록 = core 이음 표', async () => {
    const src = readFileSync(path.join(__dirname, '../src/render/dreamCard/objectRasters.ts'), 'utf8');
    const req = [...src.matchAll(/assets\/motifs\/r2\/([\w.-]+\.webp)/g)].map((m) => m[1]).sort();
    expect(req).toEqual(files);
    expect([...new Set(req.map((f) => f!.replace(/(\.mask|\.red)?\.webp$/, '')))].sort()).toEqual([...ids].sort());
    const OR = await import('../src/render/dreamCard/objectRasters');
    expect([...OR.OBJECT_RED_IDS].sort()).toEqual(RED); // 주홍 자리 = 감·연·편지 3점뿐
  });
});

describe('core 이음 표 = README 원문', () => {
  it('README 7절 \'현재 48종 (v3)\' 표의 id·말결과 같다(손으로 한쪽만 고치지 못한다)', () => {
    const md = readFileSync(path.join(ROOT, 'docs/design/objects48/README.md'), 'utf8').split('### 현재 48종 (v3)')[1]!;
    const ko = new Map((JSON.parse(readFileSync(path.join(ROOT, 'docs/design/concept-v3/lexicon-v0/senses.json'), 'utf8')) as { senses: { id: string; ko: string }[] }).senses.map((s) => [s.ko, s.id]));
    const rows = [...md.matchAll(/^\| \d+ \| ([a-z0-9-]+) \| [^|]+ \| ([^|]+) \|/gm)];
    expect(rows).toHaveLength(48);
    for (const [, id, senses] of rows) expect(v3.OBJECT_SENSES[id!], id).toEqual(senses!.split(',').map((x) => ko.get(x.trim())));
    expect(rows.map((r) => r[1])).toEqual([...ids]);
  });
  it('license-ledger 1-1에 사물 48종 \'출시 사용: 앱\' 행이 있다', () => {
    const md = readFileSync(path.join(ROOT, 'docs/team/license-ledger.md'), 'utf8');
    const row = md.split('\n').find((l) => l.includes('assets/motifs/r2/'));
    expect(row, 'r2 행').toBeDefined();
    expect(row).toContain('사물 48종');
    expect(row!.trimEnd()).toMatch(/\| \*\*앱\*\*[^|]*\|$/); // 마지막 칸 = 출시 사용
  });
});

describe('운영(conceptV3 꺼짐)·공유·애도 = 사물 불러오기 0', () => {
  it('objectWant: 차림 없음(v2)·공유·애도 날 = null, 평소 v3 카드만 사물 id', async () => {
    const OR = await import('../src/render/dreamCard/objectRasters');
    expect(OR.objectWant(undefined)).toBeNull();
    expect(OR.objectWant(cardMongSpec('share', { grief: false, object: 'persimmon' }))).toBeNull();
    expect(OR.objectWant(cardMongSpec('dream', { grief: true, object: 'persimmon' }))).toBeNull();
    expect(OR.objectWant(cardMongSpec('dream', { grief: false }))).toBeNull();
    expect(OR.objectWant(cardMongSpec('dream', { grief: false, object: 'persimmon' }))).toBe('persimmon');
  });
  it('objectWant 자체의 애도 거름(안쪽 방어 겹): 앞 겹(cardMongSpec)을 지나지 않은 가짜 spec {grief:true, object}도 null — 거름을 지우면 실패', async () => {
    const OR = await import('../src/render/dreamCard/objectRasters');
    const fake = { ...cardMongSpec('dream', { grief: false, object: 'persimmon' }), grief: true };
    expect(fake.object).toBe('persimmon');
    expect(OR.objectWant(fake)).toBeNull();
  });
  it('꺼짐 = 로드 0: 훅이 mong 없음·애도·공유 차림에서 로더를 한 번도 부르지 않고, 평소 차림에서만 그 사물 하나를 부른다(로더 호출 감시)', async () => {
    const OR = await import('../src/render/dreamCard/objectRasters');
    const calls: string[] = [];
    OR.setObjectLoader(async (id) => {
      calls.push(id);
      return null;
    });
    OR.useObjectRaster(OR.objectWant(undefined));
    OR.useObjectRaster(OR.objectWant(cardMongSpec('dream', { grief: true, object: 'persimmon' })));
    OR.useObjectRaster(OR.objectWant(cardMongSpec('share', { grief: false, object: 'persimmon' })));
    OR.useObjectRaster(OR.objectWant({ ...cardMongSpec('dream', { grief: false, object: 'persimmon' }), grief: true }));
    expect(calls).toEqual([]);
    expect(OR.objectLoadCalls()).toBe(0);
    OR.useObjectRaster(OR.objectWant(cardMongSpec('dream', { grief: false, object: 'persimmon' })));
    await Promise.resolve();
    expect(calls).toEqual(['persimmon']);
    OR.setObjectLoader(null);
  });
});
