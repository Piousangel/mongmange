// I-230 밥 끌기 최소판(RC1). 순수 규칙(src/game/mealDrop.ts) + 정적 배선.
// 12-16 회의 규칙: 낮 놀이는 정·꿈·먹 양에 새로 쓰지 않는다(기존 offer만 탄다), 모드에 들어간 뒤의 입력만, 푸시 0.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DRAG_MIN_PT, HOLD_EXTRA_MS, RM_FADE_MS, SLIDE_MAX_RATIO, dragEnabled, slideDx, slidePlan, validDrop } from '../src/game/mealDrop';

const src = (p: string) => readFileSync(path.join(__dirname, '..', 'src', p), 'utf8');
const W = 360;
const H = 780;
const base = { startX: 180, startY: 700, width: W, height: H, insetTop: 40, insetBottom: 20, objectsY: H * 0.84 };

describe('끌기 켜짐(스크린리더·애도·위기면 끈다)', () => {
  it('평범한 날은 켜짐', () => expect(dragEnabled({ screenReader: false, mourn: false, crisis: false })).toBe(true));
  it('스크린리더 · 애도 · 위기 중 하나라도 있으면 꺼짐(탭만)', () => {
    expect(dragEnabled({ screenReader: true, mourn: false, crisis: false })).toBe(false);
    expect(dragEnabled({ screenReader: false, mourn: true, crisis: false })).toBe(false);
    expect(dragEnabled({ screenReader: false, mourn: false, crisis: true })).toBe(false);
  });
});

describe('낙하 유효 판정', () => {
  it('한지 가운데쯤은 유효', () => expect(validDrop({ ...base, x: 120, y: 300 })).toBe(true));
  it('사물 줄 근처(위 56pt 안, 아래)는 무효', () => {
    expect(validDrop({ ...base, x: 180, y: base.objectsY })).toBe(false);
    expect(validDrop({ ...base, x: 180, y: base.objectsY - 40 })).toBe(false);
    expect(validDrop({ ...base, x: 180, y: base.objectsY - 57 })).toBe(true);
    expect(validDrop({ ...base, x: 180, y: base.objectsY + 30 })).toBe(false);
  });
  it('안전 영역 밖(위 상태줄·좌우 가장자리·아래 제스처 바)은 무효', () => {
    expect(validDrop({ ...base, x: 180, y: 20 })).toBe(false);
    expect(validDrop({ ...base, x: 4, y: 300 })).toBe(false);
    expect(validDrop({ ...base, x: W - 4, y: 300 })).toBe(false);
    expect(validDrop({ ...base, x: 180, y: H - 5 })).toBe(false);
  });
  it('너무 짧은 끌기(집은 자리에서 48pt 미만)는 무효', () => {
    expect(DRAG_MIN_PT).toBe(48);
    expect(validDrop({ ...base, startX: 150, startY: 330, x: 150 + 30, y: 330 + 30 })).toBe(false); // 42pt
    expect(validDrop({ ...base, startX: 150, startY: 330, x: 150 + 40, y: 330 + 30 })).toBe(true); // 50pt
  });
});

describe('가로 오프셋 제한', () => {
  it('상한은 화면 폭의 28%(몸 중심이 22%~78% 안에 머문다)', () => {
    expect(SLIDE_MAX_RATIO).toBe(0.28);
    expect(slideDx(W / 2, W)).toBe(0);
    expect(slideDx(W * 0.9, W)).toBeCloseTo(W * 0.28);
    expect(slideDx(W * 0.05, W)).toBeCloseTo(-W * 0.28);
    expect(slideDx(W * 0.6, W)).toBeCloseTo(W * 0.1);
  });
});

describe('이동·복귀 시간', () => {
  const rmOff = { dropX: W * 0.8, width: W, cueMs: 3000, rm: false };
  it('거리 비례, 하한 500 · 상한 1400', () => {
    const near = slidePlan({ ...rmOff, dropX: W / 2 + 4 });
    const mid = slidePlan({ ...rmOff, dropX: W / 2 + 60 });
    const far = slidePlan({ ...rmOff, dropX: W * 0.99 });
    expect(near.moveMs).toBe(500);
    expect(far.moveMs).toBeGreaterThan(mid.moveMs);
    expect(far.moveMs).toBeLessThanOrEqual(1400);
    expect(far.dx).toBeCloseTo(W * 0.28);
  });
  it('복귀는 이동보다 느리고(하한 1200 · 상한 2400), 대답이 끝난 뒤에 시작한다', () => {
    const p = slidePlan(rmOff);
    expect(p.returnMs).toBeGreaterThanOrEqual(1200);
    expect(p.returnMs).toBeLessThanOrEqual(2400);
    expect(p.returnMs).toBeGreaterThan(p.moveMs);
    expect(p.holdMs).toBe(3000 + HOLD_EXTRA_MS);
    expect(p.mode).toBe('slide');
  });
  it('모션 줄이기: 미끄러지지 않고 0.3초에 옅어졌다 나타나며 옮겨 앉는다(복귀도)', () => {
    const p = slidePlan({ ...rmOff, rm: true });
    expect(RM_FADE_MS).toBe(300);
    expect(p).toMatchObject({ mode: 'fade', moveMs: 300, returnMs: 300 });
    expect(p.dx).toBeCloseTo(W * 0.28);
  });
});

describe('정적 배선', () => {
  const sheets = src('screens/V3Sheets.tsx');
  const app = src('game/GameApp.tsx');
  const home = src('screens/GameHome.tsx');
  const sheet = src('ui/BottomSheet/BottomSheet.tsx');
  it('시트: 줄마다 RNGH 팬(길게 잡은 뒤 끌기)이 붙고 막힌 줄은 끌리지 않는다', () => {
    expect(sheets).toContain('usePanGesture');
    expect(sheets).toContain('activateAfterLongPress');
    expect(sheets).toMatch(/enabled:\s*[^,\n]*!disabled/);
    expect(sheets).toContain('stowed=');
    expect(sheet).toMatch(/stowed\??:\s*boolean/);
  });
  it('앱: 낙하는 기존과 같은 offer dispatch를 타고, 끌기 켜짐은 스크린리더·애도로 정한다', () => {
    expect(app).toMatch(/onDrop=\{/);
    expect(app).toMatch(/dispatch\(\{ type: 'offer', \.\.\.pick \}\)/);
    expect(app).toContain('dragEnabled(');
    expect(app).toMatch(/dragEnabled\(\{[^}]*screenReader[^}]*mourn/);
    expect(app).toMatch(/fromX: drop\.x/);
  });
  it('앱: 이동 계획이 끝나면 mealSlide를 비운다 — 붓 화면에 다녀와 홈이 다시 마운트돼도 지난 이동·놓은 점을 다시 재생하지 않는다(PM 리뷰)', () => {
    expect(app).toMatch(/later\(\(\) => setMealSlide\(\(cur\) => \(cur && cur\.key === key \? null : cur\)\), plan\.moveMs \+ plan\.holdMs \+ plan\.returnMs\)/);
  });
  it('홈: 가로 오프셋 공유값 하나가 frame·시선·방울·몸 누르는 칸에 같이 쓰이고 몸 모양 잠금이 유지된다', () => {
    expect(home).toMatch(/const slide = useSharedValue\(0\)/);
    expect(home).toMatch(/ox \+ slide\.value/);
    expect(home).toContain('...lockShape(v3On, sx, sy)');
    expect(home).toMatch(/gazeOffset\(gaze\.value, t, oxLive/);
    expect(home).toMatch(/ink: bodyInk\.value/);
  });
  it('세이브·지표·핑 0: 순수 모듈은 저장·core를 가져오지 않고, store에는 흔적이 없다', () => {
    const pure = src('game/mealDrop.ts');
    expect(pure).not.toMatch(/from '@mong\/core'|mmkv|persist|SAVE_KEYS|track|ping/i);
    const store = src('game/store.ts');
    expect(store).not.toMatch(/mealDrop|mealSlide/);
    expect(app).not.toMatch(/mealDrop\.(save|persist)/);
  });
  it('새 문구 0: 끌기 코드가 t(...) 키를 새로 부르지 않는다', () => {
    const pure = src('game/mealDrop.ts');
    expect(pure).not.toMatch(/\bt\(/);
  });
});
