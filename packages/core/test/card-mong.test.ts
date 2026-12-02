// 12-02 팀 결정: 카드 몽망이 크기·자리·먹(피드 결정 + 애도 날 꿈 카드 예외).
// 꿈 카드 18~20%, 공유 카드 14~18%. 애도 날 꿈 카드만 15%(값 하나), 가로 22~28% 자리로 비킴·볕 쪽(안쪽)을 향함, 몸·빗 #35312D, 무광.
import { describe, expect, it } from 'vitest';
import * as core from '../src/index';
import { BASE_LOOK, BODY_INK_EDGE, CARD_BG, CARD_BODY, CARD_MONG, DREAM_BG_IDS, GRIEF_BG_ASSET, GRIEF_WASH, buildDreamScene, cardMongScene, cardMongSpec, coreScale, dreamBgSpec, dreamCardLayout, griefBgSpec, griefLean, groundYAt, mongExtentW } from '../src/index';
import type { sim as Sim } from '../src/index';

describe('카드 몽망이 크기', () => {
  it('꿈 카드 18~20%, 공유 카드 14~18%(평소)', () => {
    const d = cardMongSpec('dream', { grief: false });
    expect(d.size).toBeGreaterThanOrEqual(0.18);
    expect(d.size).toBeLessThanOrEqual(0.2);
    const s = cardMongSpec('share', { grief: false });
    expect(s.size).toBeGreaterThanOrEqual(0.14);
    expect(s.size).toBeLessThanOrEqual(0.18);
    expect(d.diffuse).toBe(1);
    expect(d.ink).toBeNull();
  });
  it('애도 날 꿈 카드: 16% 한 값(12-02 3차), 가로 22~28% 자리, 안쪽을 향함, #35312D, 무광', () => {
    const g = cardMongSpec('dream', { grief: true });
    expect(g.size).toBe(0.16);
    expect(CARD_MONG.grief.size).toBe(0.16);
    const x = g.x!;
    expect(x).toBeGreaterThanOrEqual(0.22);
    expect(x).toBeLessThanOrEqual(0.28);
    // 가장자리에 붙이지 않는다: 몸 절반 폭보다 안쪽
    expect(x - g.size / 2).toBeGreaterThan(0.05);
    expect(g.facing).toBe(1); // 왼쪽 자리 → 안쪽(오른쪽) 볕을 본다
    expect(g.ink).toBe('#35312D');
    expect(g.diffuse).toBe(0);
    expect(g.grief).toBe(true);
  });
  it('15 미만 금지·더 엷게 가지 않음(토큰 고정)', () => {
    expect(CARD_MONG.grief.size).toBeGreaterThanOrEqual(0.15);
    expect(CARD_MONG.grief.size).toBeLessThanOrEqual(0.16);
  });
  it('G4: 공유 카드는 애도 여부와 무관하게 같은 값(15% 분기가 공유물로 새지 않음)', () => {
    expect(cardMongSpec('share', { grief: true })).toEqual(cardMongSpec('share', { grief: false }));
  });
  it('같은 입력 = 같은 객체(화면 메모 의존값 — 꿈 공책·썸네일이 다시 그리지 않게, 확인 리뷰 낮음 2)', () => {
    for (const kind of ['dream', 'share'] as const)
      for (const grief of [false, true]) {
        const a = cardMongSpec(kind, { grief });
        expect(cardMongSpec(kind, { grief })).toBe(a);
        expect(Object.isFrozen(a)).toBe(true);
      }
  });
  it('애도 판정이 애매하면 애도 쪽으로 기울인다', () => {
    expect(griefLean('yes')).toBe(true);
    expect(griefLean('unsure')).toBe(true);
    expect(griefLean('no')).toBe(false);
  });
});

// ── 카드 렌더 연결(아침 꿈 카드): 크기 = 카드 높이 대비 빗 끝~바닥(d-volume 기준), 애도 날 = 사물 0·볕 한 자리 ──

const baseCard = (motifId: string): Sim.DreamCard => ({ night: 3, motifId, composition: 0, inkTone: 0.5, flow: 0, flowSeed: 7, strokeRef: null, nightsMerged: 1 });

describe('카드 몽망이 자리 → 장면', () => {
  // 기준 = 보이는 한지 높이(sheet.h) — PM 결정(QA-1 리뷰 M2·M4: 블라인드는 보이는 카드로 판정)
  const H = dreamCardLayout('4:5').sheet.h;
  it('몸 높이(빗 끝~바닥) = 크기 × 보이는 한지 높이 — 꿈 19%·애도 16%(획 0·7)', () => {
    for (const grief of [false, true])
      for (const n of [0, 7]) {
        const spec = cardMongSpec('dream', { grief });
        const m = cardMongScene(spec, '4:5', n, BASE_LOOK.shape);
        const s = coreScale(n);
        const e = mongExtentW(s, n, BASE_LOOK.shape);
        expect(e.bottom - e.top).toBeGreaterThan(0.7 * s); // 빗이 위로 나온 몸(핵 높이 0.8W 안팎)
        expect((m.w * (e.bottom - e.top)) / H).toBeCloseTo(spec.size, 6);
      }
  });
  it('평소 꿈 카드: 자리·사물은 장면 규칙 그대로(plain 아님), 몸만 커짐', () => {
    const m = cardMongScene(cardMongSpec('dream', { grief: false }), '4:5', 0, BASE_LOOK.shape);
    expect(m.plain).toBe(false);
    expect(m.x).toBeNull();
    const old = buildDreamScene({ card: baseCard('near-alone.quilt'), strokes: [] });
    const v3s = buildDreamScene({ card: baseCard('near-alone.quilt'), strokes: [], mong: m });
    expect(v3s.motifId).toBe(old.motifId);
    expect(v3s.anchor).toEqual(old.anchor);
    expect(v3s.vessels.length).toBe(old.vessels.length);
    expect(v3s.body.w).toBeCloseTo(m.w, 9);
    expect(v3s.body.w).toBeGreaterThan(old.body.w);
  });
  it('mong 없음 = 지금 장면 그대로(빌드 1·옛 카드 바이트 동일)', () => {
    const a = buildDreamScene({ card: baseCard('center.rain'), strokes: [] });
    const b = buildDreamScene({ card: baseCard('center.rain'), strokes: [], mong: undefined });
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });
  it('애도 날: 사물 0(형상 없는 카드), 몸 중심이 화면 가로 24%, 바닥선은 평소 자리', () => {
    const m = cardMongScene(cardMongSpec('dream', { grief: true }), '4:5', 0, BASE_LOOK.shape);
    expect(m.plain).toBe(true);
    for (const motif of ['near-alone.quilt', 'near-with.teacup-two', 'center.rain', 'far-alone.mountain']) {
      const sc = buildDreamScene({ card: baseCard(motif), strokes: [], mong: m });
      expect(sc.motifId).toBe('plain');
      expect(sc.vessels).toEqual([]);
      expect(sc.friend).toBeNull();
      expect(sc.motifInk).toBeUndefined();
      const lay = dreamCardLayout('4:5');
      expect(lay.print.x + sc.anchor.x).toBeCloseTo(0.24, 9);
    }
  });
});

// 12-02 3차·4차 팀 결정: 앱 볕 점(1차 안2 최종·2차 v2b)과 빛 마스크 임시판을 접고, 애도 바탕 = 4-grief 손질본(색 구워짐 — 앱 송화·빛 마스크·볕 점 모두 끔).
// 애도 몸 16%·가로 0.24·바닥 0.86, 3변주 = 자르기 ±0.04 W(±36 px) · 좌우 반전 · 명도 ±2%. 꿈 바탕 3장 1.0(들·물가·언덕 길, 먹만 + 쪽 띠).
// 앱 에셋 땅 선 JSON·core 소스(정적 glob — core 시험은 Node 타입 없이 돈다)
const GROUND = import.meta.glob<string>('../../../apps/mobile/assets/cardbg/*.ground.json', { query: '?raw', import: 'default', eager: true });
const SRC = import.meta.glob<string>('../src/visual/{cardMong,dreamBg}.ts', { query: '?raw', import: 'default', eager: true });

describe('애도 날 앱 칠 끔(3차·4차)', () => {
  it('core에 앱 볕 점·송화 칠·빛 마스크 토큰이 없다', () => {
    const src = Object.values(SRC).join('\n');
    expect(Object.keys(SRC)).toHaveLength(2);
    expect(src).not.toMatch(/GRIEF_SUN\b|griefSunSpots|sunFollows|GRIEF_LIGHT|SONGHWA/);
    for (const k of ['GRIEF_SUN', 'griefSunSpots', 'GRIEF_LIGHT', 'SONGHWA_TINT']) expect(Object.keys(core)).not.toContain(k);
  });
  it('애도 바탕 차림에 담채 없음(tint null) — 꿈 바탕만 쪽 띠', () => {
    for (const w of [0, 1, 2] as const) expect(griefBgSpec(w).tint).toBeNull();
    for (const id of DREAM_BG_IDS) expect(dreamBgSpec(id, 7).tint).not.toBeNull();
  });
});

describe('애도 바탕 3변주(자르기 ±0.04 W · 좌우 반전 · 명도 ±2%)', () => {
  it('토큰 3벌: 0 = 가운데 900 창(자르기 0·반전 없음·명도 1), 자르기 ±0.04 = ±36 px, 하나는 반전, 명도 0.98~1.02', () => {
    expect(GRIEF_WASH).toHaveLength(3);
    expect(GRIEF_WASH[0]).toMatchObject({ cropDx: 0, flip: false, value: 1 });
    expect(GRIEF_WASH.map((w) => w.cropDx).sort()).toEqual([-0.04, 0, 0.04]);
    expect(GRIEF_BG_ASSET.window).toEqual({ w: 900, x0: 36, shift: 36 });
    expect(GRIEF_BG_ASSET.window.shift / GRIEF_BG_ASSET.window.w).toBeCloseTo(0.04, 12);
    expect(GRIEF_WASH.some((w) => w.flip)).toBe(true);
    for (const w of GRIEF_WASH) {
      expect(w.value).toBeGreaterThanOrEqual(0.98);
      expect(w.value).toBeLessThanOrEqual(1.02);
    }
    expect(new Set(GRIEF_WASH.map((w) => JSON.stringify(w))).size).toBe(3);
  });
  it('변주와 무관하게 몸 자리 = 가로 0.24 · 바닥 0.86, 접지 규칙(땅 선 + 0.15 < 몸 바닥 ≤ 0.92)', () => {
    for (const w of [0, 1, 2] as const) {
      const bg = griefBgSpec(w);
      expect(bg.id).toBe('grief');
      expect(bg.body).toEqual({ x: 0.24, bottom: 0.86 });
      expect([bg.cropDx, bg.flip, bg.value]).toEqual([GRIEF_WASH[w].cropDx, GRIEF_WASH[w].flip, GRIEF_WASH[w].value]);
      expect(bg.body.bottom).toBeGreaterThan(groundYAt('grief', bg.body.x, bg.flip, bg.cropDx) + 0.15);
      expect(bg.body.bottom).toBeLessThanOrEqual(0.92);
    }
  });
  it('애도 날 꿈 카드 차림: 16%(3차)·가로 0.24·#35312D·무광, 변주·바탕을 싣는다', () => {
    for (const wash of [0, 1, 2] as const) {
      const g = cardMongSpec('dream', { grief: true, wash, bg: griefBgSpec(wash) });
      expect([g.size, g.x, g.ink, g.diffuse, g.grief, g.wash]).toEqual([0.16, 0.24, '#35312D', 0, true, wash]);
      expect(g.bg).toBe(griefBgSpec(wash));
      expect(cardMongSpec('dream', { grief: true, wash, bg: griefBgSpec(wash) })).toBe(g);
      expect(Object.isFrozen(g)).toBe(true);
    }
  });
  it('G4: 공유 카드는 애도·변주·바탕을 받아도 같은 값(bg null)', () => {
    const s = cardMongSpec('share', { grief: true, wash: 2, bg: griefBgSpec(2) });
    expect(s).toBe(cardMongSpec('share', { grief: false }));
    expect(s.bg).toBeNull();
    expect(s.grief).toBe(false);
  });
});

describe('v3 꿈 바탕(들·물가·언덕 길·마당 흙) — 땅 선·접지·담채', () => {
  it('땅 선 JSON(앱 에셋)과 core 값이 같다(groundLine·stage·쪽 자리 / 애도: 창·몸·색 구워짐)', () => {
    type J = { id: string; size: number[]; groundLine: number[][]; stage: { x: number[]; y: number[] }; tintBand?: { color: string; y: number[] }; window?: { w: number; x0Default: number; shift: number[] }; body?: { x: number; yBottom: number; size: number }; appTint?: string };
    const read = (id: string) => JSON.parse(GROUND[`../../../apps/mobile/assets/cardbg/${id}.ground.json`]!) as J;
    expect(Object.keys(GROUND)).toHaveLength(5);
    for (const id of DREAM_BG_IDS) {
      const j = read(id);
      expect([j.id, j.size]).toEqual([id, [900, 1125]]);
      expect(CARD_BG[id].groundLine).toEqual(j.groundLine);
      expect(CARD_BG[id].stage).toEqual(j.stage);
      expect(j.tintBand!.color).toBe('jjok');
      expect(CARD_BG[id].tint).toEqual({ y: j.tintBand!.y });
    }
    const g = read('grief');
    expect([g.id, g.size]).toEqual(['grief', [...GRIEF_BG_ASSET.size]]);
    expect(CARD_BG.grief.groundLine).toEqual(g.groundLine);
    expect(CARD_BG.grief.stage).toEqual(g.stage);
    expect(g.window).toEqual({ w: GRIEF_BG_ASSET.window.w, x0Default: GRIEF_BG_ASSET.window.x0, shift: [-36, 36] });
    expect(g.body).toEqual({ x: CARD_BODY.grief.x, yBottom: CARD_BODY.grief.bottom, size: CARD_MONG.grief.size });
    expect(g.appTint).toBe('off');
    expect(CARD_BG.grief.tint).toBeNull();
  });
  it('땅 선 범위 0.62~0.68: 꿈 바탕은 지킨다(마당 흙은 x=0 한 점 0.5698만 예외 — 12-02 손질 결정). 애도 바탕만 예외(4차 — 비탈 들 구도, 접지 규칙은 위 시험이 지킴)', () => {
    for (const id of DREAM_BG_IDS)
      for (const [x, y] of CARD_BG[id].groundLine) {
        if (id === 'yard' && x === 0) {
          expect(y).toBe(0.5698); // 유일한 예외 한 점(왼쪽 끝 갈대 발치)
          continue;
        }
        expect(y, `${id} x=${x}`).toBeGreaterThanOrEqual(0.62);
        expect(y, `${id} x=${x}`).toBeLessThanOrEqual(0.68);
      }
    expect(CARD_BG.yard.groundLine.filter(([, y]) => y < 0.62 || y > 0.68)).toHaveLength(1);
    expect(Math.max(...CARD_BG.grief.groundLine.map(([, y]) => y))).toBeGreaterThan(0.68);
  });
  it('마당 흙 예외 한 점은 몸 접지에 영향이 없다: 몸 가로 0.36~0.40(반전 0.60~0.64)는 보간 구간 0~0.125 밖 — 접지 y가 예외 점과 무관', () => {
    for (let h = 0; h < 500; h++) {
      const bg = dreamBgSpec('yard', Math.imul(h, 2654435761));
      const u = bg.flip ? 1 - bg.body.x : bg.body.x;
      expect(u).toBeGreaterThan(0.125);
      expect(groundYAt('yard', bg.body.x, bg.flip)).toBeGreaterThanOrEqual(0.62);
    }
  });
  it('쪽 자리(2차 (다)): 들 먼 산 0.30~0.50 · 물가 물 띠 0.44~0.64 · 언덕 길 하늘가 0~0.20', () => {
    expect(dreamBgSpec('field', 1).tint).toEqual({ y: [0.3, 0.5] });
    expect(dreamBgSpec('shore', 1).tint!.y).toEqual([0.44, 0.64]);
    expect(dreamBgSpec('path', 1).tint!.y).toEqual([0, 0.2]);
    expect(dreamBgSpec('yard', 1).tint!.y).toEqual([0.3, 0.5]); // 마당 흙 먼 산(들과 같은 띠)
  });
  it('접지 규칙: 몸 가로 0.36~0.40, 바닥 0.83~0.86 · 땅 선 + 0.15 H 아래 · 0.92 H 위(반전 포함, 시드 500개)', () => {
    for (const id of DREAM_BG_IDS)
      for (let h = 0; h < 500; h++) {
        const bg = dreamBgSpec(id, Math.imul(h, 2654435761));
        expect(bg.body.x).toBeGreaterThanOrEqual(0.36);
        expect(bg.body.x).toBeLessThanOrEqual(0.4);
        expect(bg.body.bottom).toBeGreaterThanOrEqual(0.83);
        expect(bg.body.bottom).toBeLessThanOrEqual(0.86);
        expect(bg.body.bottom).toBeGreaterThanOrEqual(groundYAt(id, bg.body.x, bg.flip) + 0.15);
        expect(bg.cropDx).toBe(0);
      }
  });
  it('땅 선 보간: 9점 위는 그 값, 반전은 1 − x, 자르기 이동은 바탕을 민 만큼', () => {
    expect(groundYAt('field', 0.125)).toBeCloseTo(0.6649, 9);
    expect(groundYAt('field', 0.875, true)).toBeCloseTo(0.6649, 9);
    expect(groundYAt('field', 0.165, false, 0.04)).toBeCloseTo(0.6649, 9);
  });
  it('몸 먹 질감(가장자리 농담) 토큰: 바깥 물듦·안쪽 젖은 테(무광은 엷게)·아래 고인 먹, 발치 그림자 알파 ≤ 0.18', () => {
    expect(BODY_INK_EDGE.rim.alphaMatte).toBeLessThan(BODY_INK_EDGE.rim.alpha);
    expect(BODY_INK_EDGE.shadow.alpha).toBeLessThanOrEqual(0.18);
    expect(BODY_INK_EDGE.pool.alpha).toBeLessThanOrEqual(0.12);
  });
});

describe('애도 날 비킴 뒤 고리(리뷰 L3)', () => {
  it('고리 중심은 인화 가운데 — 몸 기준으로 장면째 밀려 인화 가장자리에서 잘리지 않는다(구도 0·1·2)', () => {
    const m = cardMongScene(cardMongSpec('dream', { grief: true }), '4:5', 0, BASE_LOOK.shape);
    const lay = dreamCardLayout('4:5');
    for (const composition of [0, 1, 2] as const) {
      const sc = buildDreamScene({ card: { ...baseCard('far-alone.mountain'), composition }, strokes: [], mong: m });
      expect(lay.print.x + sc.anchor.x + sc.ringC.x).toBeCloseTo(lay.print.x, 9);
      expect(Math.abs(sc.ringC.x)).toBeGreaterThan(0.1); // 몸은 고리 한가운데가 아니다
    }
  });
});
