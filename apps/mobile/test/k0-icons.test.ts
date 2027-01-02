// k0-tail 앱 아이콘(PM 12-17, 후보 A 꼬리 보임) — 파일 규격과 app.json 배선. 그림 생성: docs/design/character/k0-app/make_app_icons.py
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');
const app = JSON.parse(readFileSync(join(ROOT, 'app.json'), 'utf8')).expo;
/** PNG IHDR: 너비 · 높이 · 색 형식(2 = RGB, 6 = RGBA) */
const ihdr = (rel: string) => {
  const b = readFileSync(join(ROOT, rel));
  expect(b.subarray(1, 4).toString('ascii')).toBe('PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), color: b[25] };
};

describe('k0-tail 앱 아이콘 규격', () => {
  it('icon = 1024 정사각 불투명(RGB) — iOS는 알파를 받지 않는다', () => {
    expect(app.icon).toBe('./assets/brand-v5/ios_appicon_1024.png');
    expect(ihdr(app.icon)).toEqual({ w: 1024, h: 1024, color: 2 });
  });

  it('Android 적응형 전경·단색 = 1024 RGBA, 바탕 = 1024 RGB + 따뜻한 한옥 나무색(#4D372A)', () => {
    const a = app.android.adaptiveIcon;
    expect(a.foregroundImage).toBe('./assets/brand-v5/android_adaptive_foreground.png');
    expect(a.backgroundImage).toBe('./assets/brand-v5/android_adaptive_background.png');
    expect(a.monochromeImage).toBe('./assets/brand-v5/android_adaptive_monochrome.png');
    expect(ihdr(a.foregroundImage)).toEqual({ w: 1024, h: 1024, color: 6 });
    expect(ihdr(a.backgroundImage)).toEqual({ w: 1024, h: 1024, color: 2 });
    expect(ihdr(a.monochromeImage)).toEqual({ w: 1024, h: 1024, color: 6 });
    expect(a.backgroundColor).toBe('#4D372A');
  });

  it('알림 작은 아이콘: expo-notifications에 96px 흰 실루엣(RGBA)을 건다 — 없으면 Android가 앱 아이콘을 흰 네모로 그린다', () => {
    const p = (app.plugins as unknown[]).find((x) => Array.isArray(x) && x[0] === 'expo-notifications') as [string, { icon?: string; color?: string }];
    expect(p, 'expo-notifications 플러그인 설정').toBeTruthy();
    expect(p[1].icon).toBe('./assets/notification-icon.png');
    expect(p[1].color).toBe('#2B2A28');
    expect(existsSync(join(ROOT, 'assets/notification-icon.png'))).toBe(true);
    expect(ihdr('assets/notification-icon.png')).toEqual({ w: 96, h: 96, color: 6 });
  });
});
