// 3D 부클 플러시 에셋 레지스트리(8포즈 · 6소품 · 뭉실단 4친구) & 폭솜 좌우반전 절대 금지 & 구형 옆 작대기 제거 검증.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@shopify/react-native-skia', () => ({
  Skia: { Image: { MakeImageFromEncoded: () => null }, Data: { fromURI: async () => null } },
}));
vi.mock('react-native', () => ({ Image: { resolveAssetSource: () => null } }));

import {
  BANNED_PLUSH_FILES,
  MUNGSIL_FRIENDS,
  MUNGSIL_FRIEND_IDS,
  PLUSH_POSE_IDS,
  STUDY_PROP_IDS,
  safeFriendScaleX,
} from '../src/assets/plushRegistry';
import { tIn } from '../src/i18n';

const PLUSH_DIR = path.join(__dirname, '../assets/plush');

function readPngHeader(absPath: string) {
  const buf = readFileSync(absPath);
  expect(buf.subarray(1, 4).toString('ascii'), absPath).toBe('PNG');
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    colorType: buf[25], // 6 = RGBA
  };
}

describe('3D 부클 플러시 에셋 번들 무결성', () => {
  it('몽망이 8포즈 PNG가 모두 512x512 RGBA로 존재한다', () => {
    expect(PLUSH_POSE_IDS).toHaveLength(8);
    for (const id of PLUSH_POSE_IDS) {
      const p = path.join(PLUSH_DIR, 'poses', `${id}.png`);
      expect(existsSync(p), p).toBe(true);
      expect(readPngHeader(p)).toEqual({ width: 512, height: 512, colorType: 6 });
    }
  });

  it('서실 소품 6종 PNG가 모두 256x256 RGBA로 존재한다', () => {
    expect(STUDY_PROP_IDS).toHaveLength(6);
    for (const id of STUDY_PROP_IDS) {
      const p = path.join(PLUSH_DIR, 'props', `${id}.png`);
      expect(existsSync(p), p).toBe(true);
      expect(readPngHeader(p)).toEqual({ width: 256, height: 256, colorType: 6 });
    }
  });

  it('뭉실단 4친구 PNG가 모두 RGBA로 존재하며 금지 에셋 2종은 0건이다', () => {
    expect(MUNGSIL_FRIEND_IDS).toEqual(['poksom', 'jolgu', 'ppogwin', 'dotolryeong']);
    const friendFiles = readdirSync(path.join(PLUSH_DIR, 'friends')).sort();
    expect(friendFiles).toHaveLength(8);
    for (const f of friendFiles) {
      expect(readPngHeader(path.join(PLUSH_DIR, 'friends', f)).colorType).toBe(6);
      for (const banned of BANNED_PLUSH_FILES) {
        expect(f).not.toContain(banned);
      }
    }
  });

  it('폭솜(poksom)은 정면 기준 왼쪽 접힌 귀가 정본이므로 좌우반전(scaleX < 0)이 원천 차단된다', () => {
    expect(MUNGSIL_FRIENDS.poksom.allowHorizontalFlip).toBe(false);
    expect(safeFriendScaleX('poksom', -1)).toBe(1);
    expect(safeFriendScaleX('poksom', -1.5)).toBe(1.5);
    expect(safeFriendScaleX('poksom', 1)).toBe(1);
    expect(safeFriendScaleX('poksom', Number.NaN)).toBe(1);
    // 다른 친구는 양수 기본값을 유지하며 필요 시 부호 보존
    expect(safeFriendScaleX('jolgu', 1)).toBe(1);
  });

  it('MANIFEST.json 정본 AI 생성 에셋 고지 문구(KO/EN)가 포함된다', () => {
    expect(tIn('ko', 'note.aiBody')).toContain('생성형 AI(Nano Banana)');
    expect(tIn('en', 'note.aiBody')).toContain('generative AI (Nano Banana)');
  });
});

describe('구형 옆 작대기(combStrands) 영구 제거 정적 검사', () => {
  it('Mongmangi.tsx와 DreamCard.tsx가 더 이상 combStrands()를 호출하지 않는다', () => {
    const mongSrc = readFileSync(path.join(__dirname, '../src/render/Mongmangi.tsx'), 'utf8');
    const cardSrc = readFileSync(path.join(__dirname, '../src/render/dreamCard/DreamCard.tsx'), 'utf8');
    expect(mongSrc).not.toMatch(/\bcombStrands\s*\(/);
    expect(cardSrc).not.toMatch(/\bcombStrands\s*\(/);
    expect(cardSrc).not.toContain('art.seal.combs');
  });
});
