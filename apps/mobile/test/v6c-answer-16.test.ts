// A11 V6c 3초 몸짓 16(8가족 × 2 방향 in/out) + 위기 '곁에 앉기' + 모르는 말 '갸웃' + 모션 줄이기판 + QA-3 R9-1 완료 조건.
// 순수 모듈 시험 — RN·reanimated 없이 answer.ts·v3Flow.ts·core SDF를 직접 검증한다.
import { CORE, V3_CORE_SCALE, coreSdf, v3 } from '@mong/core';
import { describe, expect, it, vi } from 'vitest';
import { cueOf } from '../src/game/v3Flow';
import { BACK_MS, CUE, DRINK_MS, ECHO_MS, NO_CUE, SKIP_MS, answerDt, answerPose, canSkip, cueLength, drinks, skipCue, type AnswerPose, type CueValue } from '../src/render/answer';

vi.mock('react-native', () => ({ Platform: { OS: 'ios', select: (o: Record<string, unknown>) => o.ios ?? o.default } }));
vi.mock('react-native-reanimated', () => ({ makeMutable: <T,>(value: T) => ({ value }), useFrameCallback: () => undefined }));
const { lockShape } = await import('../src/render/shapeLock');

const ALL_16: readonly [v3.FamilyId, v3.DirectionId, number][] = [
  ['bright', 'in', CUE.bright],
  ['bright', 'out', CUE.brightOut],
  ['warm', 'in', CUE.warm],
  ['warm', 'out', CUE.warmOut],
  ['spiky', 'in', CUE.spiky],
  ['spiky', 'out', CUE.spikyOut],
  ['low', 'in', CUE.low],
  ['low', 'out', CUE.lowOut],
  ['nature', 'in', CUE.nature],
  ['nature', 'out', CUE.natureOut],
  ['home', 'in', CUE.home],
  ['home', 'out', CUE.homeOut],
  ['kin', 'in', CUE.kin],
  ['kin', 'out', CUE.kinOut],
  ['days', 'in', CUE.days],
  ['days', 'out', CUE.daysOut],
];

const mkCue = (kind: number, intensity = 2, net = false): CueValue => ({ ...NO_CUE, kind, intensity, net, at: 0 });

function sampleFrames(c: CueValue, rm: boolean, step = 50): AnswerPose[] {
  const out: AnswerPose[] = [];
  for (let ms = 0; ms <= cueLength(c.kind); ms += step) out.push(answerPose(c, ms, rm));
  return out;
}

function signature(kind: number): string {
  const c = mkCue(kind, 2, false);
  const pts = [DRINK_MS + 300, DRINK_MS + 750, DRINK_MS + 1150, DRINK_MS + ECHO_MS + 750];
  return pts
    .map((ms) => {
      const p = answerPose(c, ms, false);
      return [p.tilt.toFixed(3), p.hop.toFixed(3), p.gx.toFixed(3), p.gy.toFixed(3), p.eyeB, p.eyeMix.toFixed(2), p.combAngle.toFixed(1), p.bleed.toFixed(2), p.breathMs].join(',');
    })
    .join('|');
}

/** 몸 윤곽 SDF 격자 표본(폭·높이·바닥 현·크기) */
function sdfMetrics(sx: number, sy: number) {
  const s = V3_CORE_SCALE;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let chordMin = Infinity;
  let chordMax = -Infinity;
  const bottomY = (CORE.h / 2) * s * sy - 0.02;
  for (let x = -0.8; x <= 0.8; x += 0.02) {
    for (let y = -0.8; y <= 0.8; y += 0.02) {
      if (coreSdf(x / sx, y / sy, s) <= 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (Math.abs(y - bottomY) <= 0.025) {
          if (x < chordMin) chordMin = x;
          if (x > chordMax) chordMax = x;
        }
      }
    }
  }
  return { width: +(maxX - minX).toFixed(4), height: +(maxY - minY).toFixed(4), bottomChord: +(chordMax - chordMin).toFixed(4), scale: s };
}

describe('A11 V6c — 8가족 × 2 방향 = 16 몸짓', () => {
  it('16개 큐 번호가 서로 다르고 모두 마시기 + 3초 대답(4200ms)이며 탭 건너뛰기가 된다', () => {
    const kinds = ALL_16.map(([, , k]) => k);
    expect(new Set(kinds).size).toBe(16);
    for (const [fam, dir, k] of ALL_16) {
      expect(drinks(k), `${fam}.${dir}`).toBe(true);
      expect(cueLength(k), `${fam}.${dir}`).toBe(DRINK_MS + ECHO_MS + BACK_MS);
      const c = mkCue(k);
      expect(canSkip(c, 500), `${fam}.${dir}`).toBe(true);
      const skipped = skipCue(c, 1500);
      expect(answerDt(skipped, 1500 + SKIP_MS), `${fam}.${dir}`).toBeCloseTo(cueLength(k), 5);
    }
  });

  it('48칸 말결 전부가 (가족, 방향)에 맞는 16개 중 하나로 가고, 16개 모두 쓰인다', () => {
    expect(v3.SENSE_IDS).toHaveLength(48);
    const seen = new Set<number>();
    const map = new Map(ALL_16.map(([f, d, k]) => [`${f}.${d}`, k]));
    for (const sense of v3.SENSE_IDS) {
      const fam = v3.familyOf(sense);
      const dir = v3.directionOf(sense);
      expect(fam, sense).not.toBeNull();
      expect(dir, sense).not.toBeNull();
      const c = cueOf({ kind: 'sense', sense, intensity: 2, net: false }, 0, 0, 1);
      expect(c.kind, sense).toBe(map.get(`${fam}.${dir}`));
      seen.add(c.kind);
    }
    expect(seen.size).toBe(16);
  });

  it('같은 가족 안에서도 in·out 두 방향의 몸짓이 다르고, 16개 모두 서로 구별된다', () => {
    const sigs = new Set<string>();
    for (const fam of v3.FAMILIES) {
      const inK = ALL_16.find(([f, d]) => f === fam && d === 'in')![2];
      const outK = ALL_16.find(([f, d]) => f === fam && d === 'out')![2];
      expect(signature(inK), fam).not.toBe(signature(outK));
    }
    for (const [, , k] of ALL_16) sigs.add(signature(k));
    expect(sigs.size).toBe(16);
  });

  it('k0-tail(빗 0) 호환: 16개 모두 빗 밖 채널(고개·뜀·시선·눈·번짐)에 눈에 띄는 움직임이 있고, 몸 크기 필드는 0', () => {
    for (const [fam, dir, k] of ALL_16) {
      const frames = sampleFrames(mkCue(k, 2, false), false, 50).slice(Math.ceil(DRINK_MS / 50));
      const visible = frames.some((p) => Math.abs(p.tilt) >= 0.02 || p.hop >= 0.02 || Math.abs(p.gx) >= 0.1 || Math.abs(p.gy) >= 0.15 || p.eyeMix >= 0.3 || p.bleed > 1.05);
      expect(visible, `${fam}.${dir}`).toBe(true);
      for (const p of frames) {
        expect(Object.keys(p), `${fam}.${dir}`).not.toContain('sx');
        expect(Object.keys(p), `${fam}.${dir}`).not.toContain('sy');
        expect(Object.keys(p), `${fam}.${dir}`).not.toContain('scale');
      }
    }
  });

  it('돌아오기 박자(1.5~3초): 모든 16개가 유저 쪽(gy > 0)을 보고, 넓은 그물(net=true)은 곁으로 내려앉는다(settle > 0)', () => {
    const backMid = DRINK_MS + ECHO_MS + BACK_MS / 2;
    for (const [fam, dir, k] of ALL_16) {
      const normal = answerPose(mkCue(k, 2, false), backMid, false);
      expect(normal.gy, `${fam}.${dir} gy`).toBeGreaterThan(0);
      expect(normal.settle, `${fam}.${dir} settle`).toBe(0);
      const net = answerPose(mkCue(k, 2, true), backMid, false);
      expect(net.gy, `${fam}.${dir} net gy`).toBeGreaterThan(normal.gy);
      expect(net.settle, `${fam}.${dir} net settle`).toBeGreaterThan(0);
    }
  });

  it('강도 1·2·3 → 진폭 0.6·0.8·1.0 (단조 비감소, 강도 3 > 강도 1)', () => {
    const energy = (k: number, intensity: 1 | 2 | 3) => {
      let peak = 0;
      for (let ms = DRINK_MS; ms <= DRINK_MS + ECHO_MS; ms += 30) {
        const p = answerPose(mkCue(k, intensity, false), ms, false);
        peak = Math.max(peak, Math.abs(p.tilt) * 10 + p.hop * 10 + Math.abs(p.gx) + Math.abs(p.gy) + Math.abs(p.combAngle) / 20 + (p.bleed - 1) * 5);
      }
      return peak;
    };
    for (const [fam, dir, k] of ALL_16) {
      const e1 = energy(k, 1);
      const e2 = energy(k, 2);
      const e3 = energy(k, 3);
      expect(e2, `${fam}.${dir} e2>=e1`).toBeGreaterThanOrEqual(e1 - 1e-6);
      expect(e3, `${fam}.${dir} e3>e1`).toBeGreaterThan(e1 + 1e-4);
    }
  });
});

describe('모션 줄이기판(rm=true) + 특수 대답(곁에 앉기·갸웃)', () => {
  it('16개 전부 모션 줄이기에서 고개·뜀·내려앉기·번짐 = 기본(0/1), 눈·빗만 0.4초로 들고 난다', () => {
    for (const [fam, dir, k] of ALL_16) {
      for (const p of sampleFrames(mkCue(k, 3, true), true, 50)) {
        expect(p.tilt, `${fam}.${dir}`).toBe(0);
        expect(p.hop, `${fam}.${dir}`).toBe(0);
        expect(p.settle, `${fam}.${dir}`).toBe(0);
        expect(p.bleed, `${fam}.${dir}`).toBe(1);
      }
      const mid = answerPose(mkCue(k, 2, false), DRINK_MS + ECHO_MS, true);
      expect(mid.eyeMix > 0 || mid.combAngle !== 0, `${fam}.${dir} rm 눈 또는 빗`).toBe(true);
    }
  });

  it('위기 곁 대답(strong·soft)은 low.out.lonely(넓은 그물, 강도 1)와 전 구간 100% 같다(M2·E3)', () => {
    const strong = cueOf({ kind: 'stay', level: 'strong' }, 3, 4, 9);
    const soft = cueOf({ kind: 'stay', level: 'soft' }, 3, 4, 9);
    const lonely = cueOf({ kind: 'sense', sense: 'low.out.lonely', intensity: 1, net: true }, 3, 4, 9);
    expect(strong).toEqual(lonely);
    expect(soft).toEqual(lonely);
    expect(strong.kind).toBe(CUE.lowOut);
    for (const rm of [false, true]) {
      expect(sampleFrames({ ...strong, at: 0 }, rm)).toEqual(sampleFrames({ ...lonely, at: 0 }, rm));
    }
  });

  it('모르는 말(x.unknown)은 고개 갸웃 + 빗 물음표이며 머뭇거림(hesitate)과 다른 몸짓이다', () => {
    const unk = cueOf({ kind: 'unknown' }, 0, 0, 1);
    expect(unk.kind).toBe(CUE.unknown);
    const mid = answerPose({ ...unk, at: 0 }, DRINK_MS + ECHO_MS / 2, false);
    expect(mid.tilt).toBeGreaterThan(0.08);
    expect(mid.combAngle).toBeGreaterThan(0);
    expect(mid.eyeB).toBe('surprised');
    expect(cueLength(CUE.unknown)).not.toBe(cueLength(CUE.hesitate));
  });
});

describe('QA-3 R9-1 완료 조건: #34 home.out.house · 합성 분할 표본 · 몸/체중 말 몸 윤곽·받침 띠 불변', () => {
  const baseBody = sdfMetrics(1, 1);
  const assertBodyLocked = (label: string, c: ReturnType<typeof cueOf>) => {
    for (const rm of [false, true]) {
      for (const p of sampleFrames({ ...c, at: 0 }, rm, 50)) {
        // 받침 띠(bleed = 1)·몸 크기(sx·sy 필드 0) 불변
        expect(p.bleed, `${label} rm=${rm} bleed`).toBe(1);
        expect(Object.keys(p), `${label} rm=${rm}`).not.toContain('sx');
        expect(Object.keys(p), `${label} rm=${rm}`).not.toContain('sy');
      }
    }
    // v3 lockShape 적용 뒤 몸 윤곽 SDF(폭·높이·바닥 현·크기)가 기본과 같다
    const locked = lockShape(true, 1.05, 0.92);
    expect(sdfMetrics(locked.sx, locked.sy), label).toEqual(baseBody);
  };

  it('#34 home.out.house(집·방·이불·침대 / home·room) 전 구간 몸 윤곽·받침 띠·자리 불변', () => {
    for (const [w, lang] of [['집', 'ko'], ['방', 'ko'], ['이불', 'ko'], ['침대', 'ko'], ['home', 'en'], ['room', 'en']] as const) {
      const a = v3.interpretWord(w, lang);
      expect(a, w).toMatchObject({ kind: 'sense', sense: 'home.out.house' });
      const c = cueOf(a, 0, 0, 1);
      expect(c.kind, w).toBe(CUE.homeOut);
      assertBodyLocked(w, c);
      for (const p of sampleFrames({ ...c, at: 0 }, false, 50)) {
        expect(p.hop, `${w} hop`).toBe(0);
        expect(p.settle, `${w} settle`).toBe(0);
      }
    }
  });

  it('합성 분할 표본(집밥·빵집·맛집·치킨집 / homemade·bakery) 전 구간 몸 윤곽·받침 띠 불변', () => {
    for (const [w, lang] of [['집밥', 'ko'], ['빵집', 'ko'], ['맛집', 'ko'], ['치킨집', 'ko'], ['homemade', 'en'], ['bakery', 'en']] as const) {
      const a = v3.interpretWord(w, lang);
      const c = cueOf(a, 0, 0, 1);
      assertBodyLocked(w, c);
    }
  });

  it('몸·체중 말(다이어트·체중·몸무게·칼로리·그만살쪄·배불러 / diet·weight) 전 구간 몸 윤곽·받침 띠 불변', () => {
    for (const [w, lang] of [['다이어트', 'ko'], ['체중', 'ko'], ['몸무게', 'ko'], ['칼로리', 'ko'], ['그만살쪄', 'ko'], ['배불러', 'ko'], ['diet', 'en'], ['weight', 'en']] as const) {
      const a = v3.interpretWord(w, lang);
      const c = cueOf(a, 0, 0, 1);
      expect(c.kind, w).not.toBe(CUE.homeOut);
      assertBodyLocked(w, c);
    }
  });
});
