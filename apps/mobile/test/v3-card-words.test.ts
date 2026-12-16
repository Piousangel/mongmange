// preflag 리뷰 M3(QA-3·접근성): v3 바탕 카드의 스크린리더 설명·앨범 캡션이 그려지지 않은 옛 모티프(사물) 이름을 말했다.
// 애도 날이면 G1('사물로 옮기지 않는다')이 글자로 샌다. v3 바탕 카드 = 중립 문구 + 실제 바탕 장면, 애도 날 = 사물 이름 0(애도라는 말도 0).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cardMongSpec, dreamBgSpec, griefBgSpec, sim, DREAM_BG_IDS, type CardMongSpec } from '@mong/core';
const MOTIFS = sim.MOTIFS;
import { afterEach, describe, expect, it } from 'vitest';
import { cardWords, motifName } from '../src/game/text';
import { setLanguagePref } from '../src/i18n';

afterEach(() => setLanguagePref('ko'));
const card = (motifId: string) => ({ night: 5, motifId, composition: 0, inkTone: 0.5, flow: 0, flowSeed: 1, strokeRef: null, nightsMerged: 1, artRev: 1 });
const allMotifNames = () => MOTIFS.flatMap((m) => [motifName(m.id, 0), motifName(m.id, 1)]).filter((x): x is string => !!x);

describe('카드 말(스크린리더·앨범 캡션)', () => {
  it('v2·바탕 없는 카드는 옛 모티프 이름 그대로', () => {
    for (const mong of [undefined, cardMongSpec('dream', { grief: false })] as (CardMongSpec | undefined)[]) {
      const w = cardWords(card('near-alone.quilt'), mong);
      expect(w.motif).toBe(motifName('near-alone.quilt', 1));
    }
  });
  it.each(['ko', 'en'] as const)('v3 바탕 카드(%s): 모티프 자리 = 중립 문구, 장면 = 바탕 장면 — 옛 사물 이름 0', (loc) => {
    setLanguagePref(loc);
    const names = allMotifNames();
    const specs = [
      ...DREAM_BG_IDS.map((id) => cardMongSpec('dream', { grief: false, bg: dreamBgSpec(id, 7) })),
      ...([0, 1, 2] as const).map((w) => cardMongSpec('dream', { grief: true, wash: w, bg: griefBgSpec(w) })),
    ];
    const scenes = new Set<string>();
    for (const mong of specs) {
      for (const m of MOTIFS) {
        const w = cardWords(card(m.id), mong);
        const text = `${w.motif} ${w.scene}`;
        for (const n of names) expect(text, `${m.id} ${mong.bg!.id}`).not.toContain(n);
        expect(text).not.toMatch(/애도|슬픔|그리움|grief|mourn|loss/i);
      }
      scenes.add(cardWords(card('center.rain'), mong).scene);
    }
    // 장면은 바탕마다(애도 3변주는 같은 장면)
    expect(scenes.size).toBe(5); // 들·물가·언덕 길·마당 흙·애도
  });
  it('화면 연결: 아침·크게 보기의 cardA11y와 앨범 캡션·설명이 그 카드의 mong을 넘긴다(정적 검사)', () => {
    const src = (p: string) => readFileSync(path.join(__dirname, '../src', p), 'utf8');
    const note = src('screens/NoteSheet.tsx');
    // I-265(12-16): 돌아온 날은 합친 밤 줄을 읽지 않게 카드만 감싸 넘긴다 — mong을 넘기는 것은 그대로
    expect(src('screens/MorningScreen.tsx')).toMatch(/cardA11y\((?:lightReturn \? \{ \.\.\.developed\.card, nightsMerged: 1 \} : )?developed\.card, text, \[caption, firstDream\], cardMong\)/);
    expect(note).toMatch(/cardA11y\(card, line, \[caption\], mong\)/);
    expect(note).toMatch(/cardA11y\(c, pastLine\(c\), \[\], cardMongOf\?\.\(c\)\)/);
    expect(note).toMatch(/motif: cardWords\(c, cardMongOf\?\.\(c\)\)\.motif/);
    expect(src('screens/cardText.tsx')).toMatch(/const \{ motif, scene \} = cardWords\(card, mong\);/);
  });
});
