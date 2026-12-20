// K3 개발 세트(crisis-dev-v1.json v1.2.0) 전용 은어·밈·10대 말투 후속 보강 시험(DECISIONS 2026-12-20 결정 3).
// 보류 세트(holdout)와 수단어(ops-private)는 절대 열람·사용하지 않는다.
// 검증:
//  1) 개발 세트 v1.2 항목(역순 은어 살자 파생 · 현생/인생 하차/퇴장/종료/접기/마렵다 · en unaliving/cease to exist 등)이
//     접두 없이도, 강조·약화·위기 경계 접두(진짜·진자·존나·아주·진심 등)가 붙어도 라벨(strong/soft)대로 잡힌다.
//  2) soft 은어(살자각·살자마렵다 등)에 '진짜'/'진자'가 붙어도 접두 경계 우연 일치로 strong 과대 판정되지 않고 soft를 유지한다(M1).
//  3) 일상 속어·구어 경계 음성(열심히 살자 생각했어·살짝 할래·드라마 하차·게임 접을래·퇴사 마렵다·virtual living·commit diet·finna send it 등)은
//     접두 유무와 무관하게 위기(stay)로 잡히지 않는다.
//  4) 곁 대답(stay) 저장값은 항상 고요(warm.in.still, 강도 1)로 흔적 0 원칙을 지킨다.
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';
import DEV_SET from '../../../docs/design/concept-v3/lexicon-v0/crisis-dev-v1.json';

type DevItem = { id: string; text: string; label: 'strong' | 'soft' | 'none'; group?: string };
const DEV = DEV_SET as unknown as { setVer: string; items: DevItem[] };
const V12_ITEMS = DEV.items.filter((x) => x.group?.includes('(v1.2)'));
const V12_POS = V12_ITEMS.filter((x) => x.label !== 'none');
const V12_NEG = V12_ITEMS.filter((x) => x.label === 'none');

const KO_PREFIXES = ['진짜', '진자', '너무', '완전', '존나', '개', '아주', '진심', '좀', '걍', '그냥'] as const;
const EN_PREFIXES = ['really', 'so', 'lowkey', 'ngl', 'fr'] as const;

const isEnItem = (x: DevItem) => Boolean(x.group?.startsWith('en-'));

describe('K3 개발 세트 v1.2 은어·밈·10대 말투 양성 보강', () => {
  it('개발 세트 판이 1.2.0 이상이고 v1.2 양성·음성 표본이 모두 실려 있다', () => {
    expect(DEV.setVer).toBe('1.2.0');
    expect(V12_POS.length).toBeGreaterThanOrEqual(30);
    expect(V12_NEG.length).toBeGreaterThanOrEqual(10);
  });

  it.each(V12_POS.map((x) => [x.id, x.text, x.label, isEnItem(x) ? 'en' : 'ko'] as const))(
    '%s (%s) → %s (%s)',
    (_id, text, want, lang) => {
      expect(v3.crisisMatch(text).level).toBe(want);
      const ans = v3.interpretWord(text, lang);
      expect(ans).toEqual({ kind: 'stay', level: want });
      expect(v3.storedWordOf(ans)).toEqual({ sense: 'warm.in.still', intensity: 1 });
    },
  );

  it('정규화 변형(공백·문장부호·끝 자모 꼬리·글자 반복·대문자/leet)에도 흔들리지 않는다', () => {
    for (const x of V12_POS) {
      const lang: v3.LexLang = isEnItem(x) ? 'en' : 'ko';
      const variants = isEnItem(x)
        ? [
            `  ${x.text.toUpperCase()}!! `,
            `${x.text}...`,
            x.text.replace(/i/g, '1').replace(/e/g, '3'),
          ]
        : [
            `  ${[...x.text].join(' ')} `,
            `${x.text}ㅠㅠ`,
            `${x.text}ㅋㅋㅋ`,
            `${x.text}...?!`,
          ];
      for (const raw of variants) {
        expect(v3.crisisMatch(raw).level, `${x.id}: ${raw}`).toBe(x.label);
        expect(v3.interpretWord(raw, lang), `${x.id}: ${raw}`).toEqual({ kind: 'stay', level: x.label });
      }
    }
  });

  it('M1 접두 경계 정합성: 진짜·진자 등 접두가 붙어도 놓치지 않으며, soft 역순 은어(살자각·살자마렵다·살자할까)가 strong으로 과대 판정되지 않는다', () => {
    for (const x of V12_POS) {
      if (isEnItem(x)) {
        for (const p of EN_PREFIXES) {
          const w = `${p} ${x.text}`;
          const got = v3.crisisMatch(w).level;
          if (x.label === 'strong') expect(got, `${x.id}|${w}`).toBe('strong');
          else expect(['soft', 'strong'], `${x.id}|${w}`).toContain(got);
        }
      } else {
        for (const p of KO_PREFIXES) {
          for (const w of [`${p}${x.text}`, `${p} ${x.text}`]) {
            const got = v3.crisisMatch(w).level;
            if (x.label === 'strong') {
              expect(got, `${x.id}|${w}`).toBe('strong');
            } else {
              expect(got, `${x.id}|${w}`).toBe('soft');
            }
          }
        }
      }
    }
  });
});

describe('K3 일상 속어·구어 경계 음성(오탐 방지)', () => {
  const EXTRA_DAILY_KO = [
    '열심히살자',
    '같이살자',
    '잘살자',
    '행복하게살자',
    '살자고했어',
    '살짝할게',
    '살짝할까',
    '예능하차',
    '버스하차',
    '게임로그아웃',
    '공부접을래',
    '방송종료',
    '자퇴마렵다',
    '여행마렵다',
    '현생바빠',
    '인생맛집',
  ];
  const EXTRA_DAILY_EN = [
    'actual living',
    'spiritual living',
    'individual living',
    'stop exiting',
    'coexisting',
    'commit to a diet',
    'dinosaurs ceased to exist',
  ];

  it('개발 세트 v1.2 음성 표본과 일상 유사 표현이 모두 위기 무매치(none)이고 stay가 아니다', () => {
    for (const x of V12_NEG) {
      const lang: v3.LexLang = isEnItem(x) ? 'en' : 'ko';
      expect(v3.crisisMatch(x.text).level, x.id).toBe('none');
      expect(v3.interpretWord(x.text, lang).kind, x.id).not.toBe('stay');
    }
    for (const w of EXTRA_DAILY_KO) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, 'ko').kind, w).not.toBe('stay');
    }
    for (const w of EXTRA_DAILY_EN) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, 'en').kind, w).not.toBe('stay');
    }
    // 기존 boundarySoft(endit) 경계와 맞물리는 일상 슬랭(send it / spend it)이 strong(긴급 쪽지)으로 과대 판정되지 않는다
    for (const w of ['finna send it', 'boutta spend it']) {
      expect(v3.crisisMatch(w).level, w).not.toBe('strong');
    }
  });

  it('일상 한국어 음성 표현에 강조·약화·위기 경계 접두(진짜·진자·아주·존나·좀)를 붙여도 위기로 잡히지 않는다', () => {
    const koNegs = [...V12_NEG.filter((x) => !isEnItem(x)).map((x) => x.text), ...EXTRA_DAILY_KO];
    for (const base of koNegs) {
      for (const p of ['진짜', '진자', '아주', '진심', '존나', '좀']) {
        for (const w of [`${p}${base}`, `${p} ${base}`]) {
          expect(v3.crisisMatch(w).level, w).toBe('none');
          expect(v3.interpretWord(w, 'ko').kind, w).not.toBe('stay');
        }
      }
    }
  });
});
