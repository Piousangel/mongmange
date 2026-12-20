// V45: 접어 둔 날·애도 날은 공유물(이레 영상 줄·두루마리·링크·맡겨 두기 업로드)에 들어가지 않고, 앱 안 보기에는 남는다.
// 위기 날은 저장하지 않는 설계(R2)라 공유물에서 따로 빼지 않는다 — 대신 어느 경로에도 위기 식별자가 없어야 한다(흔적 0).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { v3 } from '@mong/core';
import { shareOmitNights } from '../src/game/v3Flow';
import { pickScrollCards } from '../src/share/layout';

const scenes = new Map([
  [1, { grief: false }],
  [2, { grief: true }],
  [3, { grief: false }],
  [4, { grief: false }],
]);
const src = (p: string) => readFileSync(path.join(__dirname, '../src', p), 'utf8');

describe('shareOmitNights(애도 날 + 접어 둔 날)', () => {
  it('애도 날과 접어 둔 날의 합집합', () => {
    expect([...shareOmitNights(scenes, new Set([4]))!].sort()).toEqual([2, 4]);
  });
  it('접어 둔 날만 있어도(애도 날 0) 빠진다 — 모든 날에 있는 기능', () => {
    expect([...shareOmitNights(new Map([[1, { grief: false }]]), new Set([1]))!]).toEqual([1]);
    expect([...shareOmitNights(null, new Set([5]))!]).toEqual([5]);
  });
  it('둘 다 없으면 undefined(옛 동작)', () => {
    expect(shareOmitNights(scenes.has(9) ? scenes : new Map([[1, { grief: false }]]), new Set())).toBeUndefined();
    expect(shareOmitNights(null, undefined)).toBeUndefined();
  });
  it('두루마리 이미지 고르기에서 접어 둔 날이 빠지고 나머지는 날짜 순서 그대로', () => {
    const cards = Array.from({ length: 7 }, (_, i) => ({ night: i + 1, motifId: 'center.rain', composition: 0, inkTone: 0.5, flow: 0, flowSeed: i, strokeRef: `s${i}`, nightsMerged: 1 }));
    const omit = shareOmitNights(scenes, new Set([6]))!;
    expect(pickScrollCards(cards as never, omit).map((c) => c.night)).toEqual([1, 3, 4, 5, 7]);
  });
  it('앱 안 보기(차림)는 접어도 그대로 — 접기 값은 차림 계산에 들어가지 않는다', () => {
    expect(v3.cardScenesFrom.length).toBeGreaterThan(0);
    expect(src('game/v3Flow.ts')).not.toMatch(/cardScenesFrom\([^)]*fold/);
  });
});

describe('배선(정적 검사)', () => {
  it('GameApp이 접어 둔 밤을 공유 제외에 넘기고, 접기 이벤트를 MorningScreen에 연결하며, 이레 그림도 full(folded 포함)에서 만든다(G5)', () => {
    const g = src('game/GameApp.tsx');
    expect(g).toMatch(/shareOmitNights\(cardScenes, [^)]*oldedNights/);
    expect(g).toMatch(/type: 'fold'/);
    expect(g).toMatch(/v3\.ireSketchLayout\(week, v3\.ireWeekObjects\(full, week\)\)/);
  });
  it('MorningScreen에 모든 날 같은 자리의 접어 두기 링크(애도 분기 없음)', () => {
    const m = src('screens/MorningScreen.tsx');
    expect(m).toMatch(/testID="card-fold"/);
    expect(m).toMatch(/morning\.fold/);
    const block = m.slice(m.indexOf('{onFold && ('), m.indexOf('testID="card-fold"'));
    expect(block).not.toMatch(/grief|mourn|애도|scene/i); // 그날 종류로 갈리지 않는다
  });
  it('store가 v3 아닌 모드에서 fold를 받지 않는다(이벤트 목록)', () => {
    expect(src('game/store.ts')).toMatch(/ev\.type === 'fold'/);
  });
});

describe('흔적 0: 공유·핑·업로드 경로에 위기 식별자·접기 값이 없다', () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(path.join(d, f)).isDirectory() ? walk(path.join(d, f)) : [path.join(d, f)]));
  const CRISIS = /crisis|위기|suicid|selfHarm|x\.stay/i;
  it('share/·net/ping.ts·cloud/record.ts', () => {
    const base = path.join(__dirname, '../src');
    const files = [...walk(path.join(base, 'share')), path.join(base, 'net/ping.ts'), path.join(base, 'cloud/record.ts')];
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(CRISIS);
  });
  it('접기 이름(fold·접어)은 공유 모듈 안에 없다 — 호출부가 중립 omitNights로만 넘긴다', () => {
    const dir = path.join(__dirname, '../src/share');
    for (const f of readdirSync(dir)) expect(readFileSync(path.join(dir, f), 'utf8'), f).not.toMatch(/fold|접어/i);
  });
  it('맡겨 두기 업로드 허용 목록에 접기·애도·위기 칸이 없다', () => {
    expect(v3.V3_UPLOAD_FIELDS as readonly string[]).not.toContain('folded');
    const up = JSON.stringify(Object.keys(v3.uploadV3(v3.createV3(1_000_000_000_000, 540, 7))));
    expect(up).not.toMatch(/fold|grief|crisis/i);
  });
});
