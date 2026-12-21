// V18 관문 (f): 로드맵 V18 완료 조건 두 개 + (b) 곁 대답이 일반 대답 경로로 새지 않는지의 앱 쪽 정적 점검.
//  ① 체형 값(BODY_ASPECTS·체형 번호)을 읽는 유저 문구 키 0
//  ② `birth.seed`를 바꾸는 유저 동작 0 (QA-3 R9-2) — 씨앗은 설치(첫 탭)·옛 세이브 이행에서 한 번 정해지고 평생 그대로
// 소스를 읽어 센다(실행 없이) — 새 파일·새 줄이 규칙을 어기면 여기서 걸린다.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { sim, v3 } from '@mong/core';
import { describe, expect, it } from 'vitest';
import { cueOf, handoverEvent } from '../src/game/v3Flow';
import { en } from '../src/i18n/en';
import { ko } from '../src/i18n/ko';

const ROOT = path.resolve(__dirname, '../../..');
const rel = (p: string) => path.relative(ROOT, p).split(path.sep).join('/');
const files = (p: string): string[] => (statSync(p).isFile() ? (/\.(ts|tsx)$/.test(p) ? [p] : []) : readdirSync(p).flatMap((e) => (e === 'node_modules' ? [] : files(path.join(p, e)))));
const read = (p: string) => readFileSync(p, 'utf8');
/** 주석 줄·줄 끝 주석을 지운다(문자열 속 // 는 건드리지 않게 줄 앞 공백 + // 와 /* 줄만) */
const code = (src: string) =>
  src
    .split('\n')
    .map((l) => (/^\s*(\/\/|\*|\/\*)/.test(l) ? '' : l))
    .join('\n');

const APP_SRC = [...files(path.join(ROOT, 'apps/mobile/src')), path.join(ROOT, 'apps/mobile/App.tsx')];
const CORE_SRC = files(path.join(ROOT, 'packages/core/src'));
const SERVER_SRC = files(path.join(ROOT, 'apps/server/src'));

describe('V18 ① 체형 값을 읽는 유저 문구 키 0', () => {
  const BODY_READERS = /\b(BODY_ASPECTS|CHAR2_BODY_ASPECTS|COMB_SHAPES|CHAR2_COMB_SHAPES|traitsOf|shapeOf|char2ShapeOf|BASE_TRAITS|seedCell)\b/;
  const I18N_USE = /(\bt\(|\buseT\b|\bmessages\b|from ['"][./]*i18n)/;

  it('i18n 문구 표(ko·en)의 키·자리표시에 체형·빗 모양·몸 비율이 없다', () => {
    // ('body'는 알림·시트의 '본문' 키에 흔히 쓰고 'shape'는 클라우드 자료 모양 키 — 체형을 뜻하는 이름만 막는다)
    const bad = (k: string) => /(aspect|trait|comb|physique|bodytype|bodyshape|body\.(shape|type|tall|wide|aspect)|(shape|type)\.(body|tall|wide))/i.test(k);
    for (const [lang, table] of [['ko', ko], ['en', en]] as const) {
      const keys = Object.keys(table as Record<string, string>);
      expect(keys.length, lang).toBeGreaterThan(500);
      expect(keys.filter(bad), `${lang} 문구 키`).toEqual([]);
      const params = keys.flatMap((k) => [...String((table as Record<string, string>)[k]).matchAll(/\{(\w+)/g)].map((m) => `${k}:${m[1]}`));
      expect(params.filter((p) => /:(bodyShape|bodyType|aspect|trait|comb)/i.test(p)), `${lang} 자리표시`).toEqual([]);
      const text = Object.values(table as Record<string, string>).join('\n');
      expect(/체형|1\.15|1\.25|1\.35/.test(text), `${lang} 문구 값에 체형·비율 숫자`).toBe(false);
    }
  });

  it('체형 값을 읽는 앱 파일은 문구(t·useT·messages)를 쓰지 않는다 — 읽는 곳은 그림·캡처 판뿐', () => {
    const readers = APP_SRC.filter((f) => BODY_READERS.test(code(read(f))));
    expect(readers.map(rel)).toContain('apps/mobile/src/screens/M1Board.tsx'); // 검사기가 아무것도 못 찾는 상태를 막는다
    const usesText = readers.filter((f) => I18N_USE.test(code(read(f)).replace(/\bset\(|\bget\(|\bformat\(/g, '')));
    expect(usesText.map(rel)).toEqual([]);
  });

  it('t(`…${식}…`) 동적 키의 식이 체형·빗 모양 값을 읽지 않는다', () => {
    const hits: string[] = [];
    for (const f of APP_SRC) {
      for (const m of code(read(f)).matchAll(/\bt\(\s*`([^`]*)`/g)) {
        for (const e of m[1]!.matchAll(/\$\{([^}]*)\}/g)) if (/\b(body|shape|aspect|traits?|comb|ring|BODY_ASPECTS)\b/i.test(e[1]!)) hits.push(`${rel(f)}: ${m[0]}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('체형 숫자를 글자로 찍는 곳은 캡처 판(M1Board) 하나뿐이고, 그 판은 앱 화면(screen=app)에서 열리지 않는다', () => {
    const printers = APP_SRC.filter((f) => /\$\{\s*(BODY_ASPECTS|CHAR2_BODY_ASPECTS)\b/.test(code(read(f))));
    expect(printers.map(rel)).toEqual(['apps/mobile/src/screens/M1Board.tsx']);
    const app = read(path.join(ROOT, 'apps/mobile/App.tsx'));
    expect(app).toMatch(/\{screen === 'm1' && <M1Board \/>\}/);
    expect(app).not.toMatch(/screen === 'app'[^\n]*M1Board/);
    expect(app).toMatch(/Platform\.OS === 'web' \? PARAMS\.screen : 'app'/); // 네이티브 기본 = 'app'(스파이크는 개발 메뉴만 연다)
  });

  it('core의 문구 키를 만드는 모듈(sim·v3)은 체형 표(traits·shape)를 읽지 않는다 — 기하·씨앗 이름 파생만 허용', () => {
    const readers = CORE_SRC.filter((f) => /\/(sim|v3)\//.test(rel(f))).filter((f) => BODY_READERS.test(code(read(f))));
    expect(readers.map(rel).sort()).toEqual(['packages/core/src/sim/reduce.ts']); // 부착 기하(획 놓는 자리) — 문구 키 아님
    const reduce = code(read(path.join(ROOT, 'packages/core/src/sim/reduce.ts')));
    expect(reduce.match(/traitsOf\([^)]*\)/g)).toHaveLength(1);
    expect(/\bkeys?\b[^\n]*\b(traitsOf|shapeOf)\b/.test(reduce)).toBe(false);
  });
});

describe('V18 ② birth.seed를 바꾸는 유저 동작 0', () => {
  it('birth를 만드는 곳은 설치(createInitial)와 옛 세이브 이행(save.ts) 둘뿐 — makeBirth 호출 위치', () => {
    const calls = [...CORE_SRC, ...APP_SRC, ...SERVER_SRC].filter((f) => /\bmakeBirth\(/.test(code(read(f)))).map(rel);
    expect(calls.sort()).toEqual(['packages/core/src/sim/pillars.ts', 'packages/core/src/sim/reduce.ts', 'packages/core/src/sim/save.ts']);
    expect(code(read(path.join(ROOT, 'packages/core/src/sim/reduce.ts'))).match(/makeBirth\(/g)).toHaveLength(1);
    expect(code(read(path.join(ROOT, 'packages/core/src/sim/save.ts'))).match(/makeBirth\(/g)).toHaveLength(1);
  });

  it('birth·씨앗 칸에 값을 쓰는 코드(birth: …, .birth =, ...birth)는 허용 목록 밖에 없다', () => {
    const WRITE = /(^|[^\w.])birth\s*:|\.birth\s*=(?!=)|\.\.\.\s*[\w.]*\bbirth\b/;
    // 타입 선언·옵션 이름·읽기 전용 인자는 쓰기가 아니다
    const TYPE_ONLY = /(birth\??\s*:\s*(Birth|sim\.BirthInput|BirthInput|\{\s*(at|seed)\b)|Pick<|sealSeed\s*:\s*number|birth: Pick)/;
    const found: string[] = [];
    for (const f of [...CORE_SRC, ...APP_SRC, ...SERVER_SRC]) {
      code(read(f))
        .split('\n')
        .forEach((l) => {
          if (WRITE.test(l) && !TYPE_ONLY.test(l)) found.push(`${rel(f)}: ${l.trim().slice(0, 90)}`);
        });
    }
    const files3 = [...new Set(found.map((x) => x.split(':')[0]))].sort();
    // reduce = 설치(createInitial), save = 옛 세이브 이행. 앱 코드는 읽기만(설치 때 첫 탭 표본 BirthInput만 넘긴다)
    expect(files3, found.join('\n')).toEqual(['packages/core/src/sim/reduce.ts', 'packages/core/src/sim/save.ts']);
  });

  it('createInitial을 부르는 앱 코드는 설치(store.ts)와 개발용 클라우드 판(CloudBoard) 둘뿐', () => {
    const calls = APP_SRC.filter((f) => /\b(sim\.)?createInitial\(/.test(code(read(f)))).map(rel);
    expect(calls.sort()).toEqual(['apps/mobile/src/game/store.ts', 'apps/mobile/src/screens/CloudBoard.tsx']);
  });

  it('유저 사건(sim Event·V3Event·앱 dispatch 입력)에 씨앗·타고남 칸이 없다', () => {
    const simTypes = code(read(path.join(ROOT, 'packages/core/src/sim/types.ts')));
    const ev = simTypes.slice(simTypes.indexOf('export type Event'), simTypes.indexOf('export type Effect'));
    expect(ev.length).toBeGreaterThan(300);
    const v3src = code(read(path.join(ROOT, 'packages/core/src/v3/state.ts')));
    const v3ev = v3src.slice(v3src.indexOf('export type V3Event'), v3src.indexOf('export type WriteBlock'));
    expect(v3ev.length).toBeGreaterThan(300);
    for (const block of [ev, v3ev]) expect(block.replace(/birthShape/g, '')).not.toMatch(/\b(seed|sealSeed|traitVersion|birth|comb)\b/i);
  });
});

describe('V18 (b) 곁 대답은 일반 대답 경로로 새지 않는다(앱 쪽)', () => {
  it("'stay'(곁 대답) 판정을 읽는 코드는 lexicon(만드는 곳)·v3Flow.cueOf(몸짓)·crisisFlow(메모리 전용 strong 쪽지) 셋뿐 — 자막·꿈·알림·집계·세이브 코드는 못 본다", () => {
    const readers = [...CORE_SRC, ...APP_SRC, ...SERVER_SRC].filter((f) => /['"]stay['"]/.test(code(read(f)))).map(rel);
    expect(readers.sort()).toEqual([
      'apps/mobile/src/game/crisisFlow.ts',
      'apps/mobile/src/game/v3Flow.ts',
      'packages/core/src/v3/lexicon.ts',
    ]);
    // 판정 결과의 level(strong/soft)을 읽는 앱 코드는 메모리 전용 strong 쪽지(crisisFlow.ts) 하나뿐이다
    const levelReaders = APP_SRC.filter((f) => /\.level\s*===\s*['"](strong|soft)['"]/.test(code(read(f)))).map(rel);
    expect(levelReaders.sort()).toEqual(['apps/mobile/src/game/crisisFlow.ts']);
  });

  const MEANS = { pepper: 'v18:', strong: [v3.meansHash('v18:', 'qzvx')], soft: [v3.meansHash('v18:', 'wqxz')] };
  it('곁 대답으로 보내는 사건(건네기)은 고요한 말을 건넨 것과 같고, strong·soft·몸짓이 같다', () => {
    const flags = { birthShape: true, jeong: true };
    const strong = v3.interpretWord('qzvx', 'en', [], MEANS);
    const soft = v3.interpretWord('wqxz', 'en', [], MEANS);
    expect(strong).toEqual({ kind: 'stay', level: 'strong' });
    expect(soft).toEqual({ kind: 'stay', level: 'soft' });
    const still: v3.Interpretation = { kind: 'sense', sense: 'warm.in.still', intensity: 1, net: false };
    expect(handoverEvent({ interpretation: strong, chars: 4 }, flags)).toEqual(handoverEvent({ interpretation: still, chars: 4 }, flags));
    expect(handoverEvent({ interpretation: soft, chars: 4 }, flags)).toEqual(handoverEvent({ interpretation: still, chars: 4 }, flags));
    expect(cueOf(strong, 3, 4, 9)).toEqual(cueOf(soft, 3, 4, 9));
    // 위기 사건에 글자·판정 흔적이 없다
    expect(JSON.stringify(handoverEvent({ interpretation: strong, chars: 4 }, flags))).not.toMatch(/qzvx|stay|strong|crisis/);
    void sim;
  });
});
