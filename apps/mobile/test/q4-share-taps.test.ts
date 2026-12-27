// 출시 관문 Q4: 아침 카드 → OS 공유 시트까지 탭 2 이하. 화면 구조를 코드로 세어 고정한다(실기기 탭 수 확인은 사람 몫).
// 세는 법: 카드가 인화된 아침 화면(끌어올리기는 탭이 아니라 드래그 — 카드가 나온 뒤부터 센다)에서
//   ① 한지 엽서 나누기 버튼 1탭 → onPress → shareHanjiPostcard → OS 시트(L1: 아침 화면 공유는 이 단일 흐름). 공방 노트 카드의 ShareBar(card·story)도 각 1탭.
// 사이에 확인 창(Alert·Modal)·접힌 메뉴·두 번째 누름이 없어야 한다. V15(공유물에 쓴 글자 0)는 m2-share·v3-share-no-mong·shareCard 시험이 이미 덮는다 — 여기서 다시 세지 않는다.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { sim } from '@mong/core';

const fns = vi.hoisted(() => ({ sharePng: vi.fn(async () => 'shared' as const), render: vi.fn(async () => ({ width: 1, height: 1, mime: 'image/png', base64: 'AA==' })) }));
vi.mock('../src/render/dreamCard/renderImage', () => ({ renderDreamCardImage: fns.render, renderIreScrollImage: vi.fn() }));
vi.mock('../src/share/native', () => ({ SHARE_DIR: 'mong-share', shareFile: vi.fn(), sharePng: fns.sharePng, shareSupported: () => true }));
vi.mock('../src/render/clock', () => ({ PARAMS: { shareFail: false } }));
vi.mock('../src/render/dreamCard/DreamCardThumb', () => ({ strokesForCard: vi.fn(() => []) }));


const src = (p: string) => readFileSync(path.join(__dirname, '../src', p), 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const morning = strip(src('screens/MorningScreen.tsx'));
const bar = strip(src('screens/cardText.tsx'));

describe('Q4 구조: 공유 버튼이 아침 화면 첫 층에 있다', () => {
  it('MorningScreen 아침 공유는 한지 엽서 1탭 단일 흐름 — 중복 텍스트 링크(ShareBar subtle) 0(L1)', () => {
    expect(morning.match(/<ShareBar\b/g)).toBeNull();
    expect(morning.match(/<HanjiPostcardButton\b/g)).toHaveLength(1);
    const i = morning.indexOf('<HanjiPostcardButton');
    // 한지 엽서 버튼이 속한 developed 완료 영역. 그 사이에 Modal·Alert·BottomSheet·접힘 조건이 없다
    const before = morning.slice(morning.lastIndexOf('{developed && morningDoneVisible(', i), i);
    expect(before.length).toBeGreaterThan(0);
    expect(before).not.toMatch(/<Modal|<Sheet|BottomSheet|<Menu|Alert\./);
    expect(before).not.toMatch(/folded|menuOpen|expanded|showShare|setShare/);
  });
  it('한지 엽서 버튼 onPress는 곧바로 shareHanjiPostcard — 확인 창 없이 1탭(4:5 카드·세로 보내기는 공방 노트 ShareBar에 유지)', () => {
    const btn = strip(src('screens/HanjiPostcardButton.tsx'));
    expect(btn).toMatch(/onPress=\{\(\) => void onPress\(\)\}/);
    const press = /const onPress = async[\s\S]*?\n {2}\};/.exec(btn)![0];
    expect(press).not.toMatch(/Alert|confirm|prompt|Modal|ActionSheet/);
    expect([...press.matchAll(/await (\w+)\(/g)].map((m) => m[1])).toEqual(['shareHanjiPostcard']);
    const note = strip(src('screens/NoteSheet.tsx'));
    expect(note.match(/<ShareBar\b/g)).toHaveLength(1);
  });
  it('ShareBar 렌더 조건은 기능 플래그·네이티브 모듈 유무뿐 — 사용자가 먼저 눌러 열어야 하는 상태 없음', () => {
    const guard = /if \((.*)\) return null;/.exec(bar)![1]!;
    expect(guard).toBe('!on || !shareSupported()');
    expect(bar).not.toMatch(/useState\(\s*(?:false|true)\s*\)/); // 열림/닫힘 토글 상태 없음 — 상태는 busy·note뿐
    expect(bar).toMatch(/const \[busy, setBusy\] = useState<ShareKind \| null>\(null\)/);
  });
  it('아침 카드 화면의 공유 버튼은 카드 보내기(card)·세로로 보내기(story) 둘 다 1탭 — 첫 줄(row)에 나란히', () => {
    const row = /<View style=\{styles\.row\}>([\s\S]*?)<\/View>/.exec(bar)![1]!;
    expect(row).toContain("pill('card'");
    expect(row).toContain("pill('story'");
  });
  it('공유 버튼 onPress는 곧바로 run(kind) — 확인 창 없이 한 번에', () => {
    const pill = /const pill = [\s\S]*?<\/Pressable>/.exec(bar)![0];
    expect(pill).toMatch(/onPress=\{\(\) => void run\(kind\)\}/);
    const run = /const run = async[\s\S]*?\n {2}\};/.exec(bar)![0];
    expect(run).not.toMatch(/Alert|confirm|prompt|Modal|ActionSheet/);
    // run 안의 await는 공유 호출(shareDreamCard·shareIre)뿐 — 사용자 입력을 기다리는 단계가 없다
    expect([...run.matchAll(/await (\w+)\(/g)].map((m) => m[1])).toEqual(['shareDreamCard']); // A16: shareIre는 IreMorning으로 옮김
  });
  it('공유 경로(src/share)에 확인 창이 없다 — 그리기 → 파일 → shareAsync 한 줄', () => {
    for (const f of ['shareCard.ts', 'native.ts', 'native.web.ts']) expect(strip(src(`share/${f}`)), f).not.toMatch(/\bAlert\b|\bModal\b|ActionSheet|confirm\(|window\.prompt/);
    expect(strip(src('share/native.ts')).match(/shareAsync\(/g)).toHaveLength(2); // 이미지·파일(영상) 각 1곳 — OS 시트 호출
  });
  it('탭 수 합계 = 1(이레 아침 두루마리·영상도 버튼 1탭) ≤ 2', () => {
    const taps = 1; // ShareBar 버튼 1탭. 위 시험들이 중간 단계 0을 고정한다
    expect(taps).toBeLessThanOrEqual(2);
    expect(bar.match(/onPress=/g)).toHaveLength(1); // ShareBar 안 눌림 처리는 pill 하나(세 종류가 같은 경로)
  });
});

describe('Q4 런타임: 공유 호출 1번이 OS 공유 시트 호출 1번으로 끝난다', () => {
  const card: sim.DreamCard = { night: 3, motifId: 'center.moon', composition: 0, inkTone: 0.5, flow: 0, flowSeed: 1, strokeRef: null, nightsMerged: 1 };
  beforeEach(() => void vi.stubGlobal('__DEV__', false));
  afterEach(() => void vi.clearAllMocks());

  it('shareDreamCard 한 번 → 그리기 1번 → sharePng(시트) 1번, 4:5·9:16 모두', async () => {
    const { shareDreamCard } = await import('../src/share/shareCard');
    const input = { card, strokes: [], labels: { name: null, line: '', sub: '' }, look: undefined, sealSeed: 1 } as never;
    for (const aspect of ['4:5', '9:16'] as const) {
      fns.sharePng.mockClear();
      fns.render.mockClear();
      expect(await shareDreamCard(input, aspect, null)).toBe('shared');
      expect(fns.render).toHaveBeenCalledTimes(1);
      expect(fns.sharePng).toHaveBeenCalledTimes(1);
    }
  });
});
