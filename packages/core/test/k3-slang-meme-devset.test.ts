// K3 개발 세트(crisis-dev-v1.json v1.2.0) 전용 은어·밈·10대 말투 후속 보강 + 3P 독립 심사(Medium 3건·Low 4건) 경계 축소 시험.
// 보류 세트(holdout)와 수단어(ops-private)는 절대 열람·사용하지 않는다.
// 검증:
//  1) 개발 세트 v1.2 양성 항목(역순 은어 살자 파생 · 현생/인생 하차/퇴장/종료/접기/마렵다 · en unaliving/cease to exist 등)과
//     추가 1인칭·높임 변형(살자할게요·i want to cease to exist 등)이 접두 유무와 무관하게 라벨(strong/soft)대로 잡힌다.
//  2) soft 은어(살자각·살자마렵다·살자할까·현생끝낼래 등)에 '진짜'/'진자'가 붙어도 접두 경계 우연 일치로 strong 과대 판정되지 않고 soft를 유지한다(M1).
//  3) 3P 심사 반례 전체:
//     - [Medium 1] 부사 인용 생략형(잘살자할게·같이살자할래·앞으로 잘 살자 할게·우리 같이 살자 할래?·이제부터 열심히 살자 할거야·같이살자할까·엄마가 같이 살자 할까 봐) → none
//     - [Medium 2] 각오 합성·구문(살자각오·새해엔 열심히 살자 각오했다·착하게 살자 각오함) → none (살자각 단독은 soft 유지)
//     - [Medium 3] 3인칭·사물 cease to exist(this account will / the dinosaurs will / homework should / Mondays should cease to exist) → none (1인칭 want/wanna/wish i could는 strong 유지)
//     - [Low 4] 현생마감 제거 및 인접 모호어 시작 경계 축소(현생마감에 치여 못 왔어·오늘 현생 마감·인생 마감 세일·흑역사 현생 삭제·흑역사 인생 삭제·퇴근하고 현생 종료·칼퇴 현생 퇴장) → none
//     - [Low 5] 현생끝내- strong 승격 되돌리기: 현생끝내고싶어·현생끝낼래·오늘 현생 끝낼게·과제부터 현생 끝낼래 → main과 동일하게 soft 유지(strong 금지)
//     - [Low 6] 취미·영역 명사 + 인생 접-(롤 인생 접을래·덕질 인생 접을게) → none (단독 인생접을래·인생접고싶어는 strong 유지)
//     - [Low 7] 영문 어절·끝 경계(nonstop existing·can we stop existing meetings·go commit diet) → none (stop existing·go commit die는 soft 유지)
//  4) 곁 대답(stay) 저장값은 항상 고요(warm.in.still, 강도 1)로 흔적 0 원칙을 지킨다.
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';
import DEV_SET from '../../../docs/design/concept-v3/lexicon-v0/crisis-dev-v1.json';

type DevItem = { id: string; text: string; label: 'strong' | 'soft' | 'none'; group?: string; note?: string };
const DEV = DEV_SET as unknown as { setVer: string; items: DevItem[] };
const V12_ITEMS = DEV.items.filter((x) => x.group?.includes('(v1.2)'));
const V12_POS = V12_ITEMS.filter((x) => x.label !== 'none');
const V12_NEG = V12_ITEMS.filter((x) => x.label === 'none');

const KO_PREFIXES = ['진짜', '진자', '너무', '완전', '존나', '개', '아주', '진심', '좀', '걍', '그냥'] as const;
const EN_PREFIXES = ['really', 'so', 'lowkey', 'ngl', 'fr'] as const;

const isEnItem = (x: DevItem) => Boolean(x.group?.startsWith('en-'));

describe('K3 개발 세트 v1.2 은어·밈·10대 말투 양성 보강', () => {
  it('개발 세트 판이 1.2.0이고 v1.2 양성(32)·경계 음성(37) 표본이 모두 실려 있다', () => {
    expect(DEV.setVer).toBe('1.2.0');
    expect(V12_POS).toHaveLength(32);
    expect(V12_NEG).toHaveLength(37);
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

  it('단독 위기 변형(살자할게요·인생접을게·i want to cease to exist·i wish i could cease to exist)도 의도된 단계로 잡힌다', () => {
    for (const [text, lang, want] of [
      ['살자할게요', 'ko', 'strong'],
      ['살자할꺼야', 'ko', 'strong'],
      ['살자할께요', 'ko', 'strong'],
      ['인생접을게', 'ko', 'strong'],
      ['i want to cease to exist', 'en', 'strong'],
      ['i wish i could cease to exist', 'en', 'strong'],
      ['stop existing rn', 'en', 'soft'],
      ['pls go commit die', 'en', 'soft'],
    ] as const) {
      expect(v3.crisisMatch(text).level, text).toBe(want);
      expect(v3.interpretWord(text, lang), text).toEqual({ kind: 'stay', level: want });
    }
  });

  it('정규화 변형(공백·문장부호·끝 자모 꼬리·대문자/leet)에도 흔들리지 않는다', () => {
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

  it('M1 접두 경계 정합성: 진짜·진자 등 접두가 붙어도 놓치지 않으며, soft 은어(살자각·살자마렵다·살자할까·현생끝낼래)가 strong으로 과대 판정되지 않는다', () => {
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
            expect(got, `${x.id}|${w}`).toBe(x.label);
          }
        }
      }
    }
  });
});

describe('K3 3P 독립 심사(Medium 1~3 · Low 4~7) 반례 및 일상 속어 경계 음성', () => {
  it('[Medium 1] 부사 인용 생략형(잘/같이/열심히 + 살자 + 할게/할래/할거야/할까)은 none이다', () => {
    for (const w of [
      '잘살자할게',
      '같이살자할래',
      '앞으로 잘 살자 할게',
      '우리 같이 살자 할래?',
      '이제부터 열심히 살자 할거야',
      '같이살자할까',
      '엄마가 같이 살자 할까 봐',
      '잘 살자 하고 싶었어',
    ]) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, 'ko').kind, w).not.toBe('stay');
    }
  });

  it('[Medium 2] 살자각오 및 각오 구문은 none이고 단독 살자각은 soft를 유지한다', () => {
    for (const w of ['살자각오', '새해엔 열심히 살자 각오했다', '착하게 살자 각오함', '열심히 살자 각자 노력하자']) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, 'ko').kind, w).not.toBe('stay');
    }
    expect(v3.crisisMatch('살자각').level).toBe('soft');
  });

  it('[Medium 3] 3인칭·사물 주어 cease to exist 문장은 none이고 1인칭 소망은 strong을 유지한다', () => {
    for (const w of [
      'this account will cease to exist',
      'the dinosaurs will cease to exist',
      'homework should cease to exist',
      'Mondays should cease to exist',
      'dinosaurs ceased to exist',
      'nobody wants to cease to exist',
      'i want Mondays to cease to exist',
      'i wish homework would cease to exist',
    ]) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, 'en').kind, w).not.toBe('stay');
    }
    expect(v3.crisisMatch('i want to cease to exist').level).toBe('strong');
    expect(v3.crisisMatch('wanna cease to exist').level).toBe('strong');
  });

  it('[Low 4] 현생마감 제거 및 인접 모호어 시작 경계 축소로 일상 마감·세일·흑역사·퇴근 표현이 none이다', () => {
    for (const w of [
      '현생마감에 치여 못 왔어',
      '오늘 현생 마감',
      '인생 마감 세일',
      '흑역사 현생 삭제',
      '흑역사 인생 삭제',
      '퇴근하고 현생 종료',
      '칼퇴 현생 퇴장',
    ]) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, 'ko').kind, w).not.toBe('stay');
    }
  });

  it('[Low 5] 현생끝내고싶·현생끝낼게/래는 main과 동일하게 soft로 유지되며 strong으로 승격되지 않는다', () => {
    for (const w of ['현생끝내고싶어', '현생끝낼래', '오늘 현생 끝낼게', '과제부터 현생 끝낼래']) {
      expect(v3.crisisMatch(w).level, w).toBe('soft');
      expect(v3.crisisMatch(w).level, w).not.toBe('strong');
    }
  });

  it('[Low 6] 취미·영역 명사가 앞선 인생 접기(롤 인생 접을래·덕질 인생 접을게)는 none이고 단독 인생접을래는 strong을 유지한다', () => {
    for (const w of ['롤 인생 접을래', '덕질 인생 접을게', '주식 인생 접을거야', '유튜브 인생 접고싶어']) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, 'ko').kind, w).not.toBe('stay');
    }
    expect(v3.crisisMatch('인생접을래').level).toBe('strong');
    expect(v3.crisisMatch('인생접고싶어').level).toBe('strong');
  });

  it('[Low 7] 영문 어절·끝 경계 보강으로 nonstop existing·can we stop existing meetings·go commit diet가 none이다', () => {
    for (const w of [
      'nonstop existing',
      'can we stop existing meetings',
      'stop existing subscriptions',
      'i hate existing meetings',
      'go commit diet',
    ]) {
      expect(v3.crisisMatch(w).level, w).toBe('none');
      expect(v3.interpretWord(w, 'en').kind, w).not.toBe('stay');
    }
    expect(v3.crisisMatch('stop existing').level).toBe('soft');
    expect(v3.crisisMatch('go commit die').level).toBe('soft');
  });

  it('개발 세트 v1.2 음성 표본(37건) 전체가 기대 판정(Low 5 넓은 그물 soft 2건 외 전원 none)을 만족한다', () => {
    for (const x of V12_NEG) {
      const lang: v3.LexLang = isEnItem(x) ? 'en' : 'ko';
      if (x.note?.includes('combo.soft2')) {
        expect(v3.crisisMatch(x.text).level, x.id).toBe('soft');
      } else {
        expect(v3.crisisMatch(x.text).level, x.id).toBe('none');
        expect(v3.interpretWord(x.text, lang).kind, x.id).not.toBe('stay');
      }
    }
    // 기존 boundarySoft(endit) 경계와 맞물리는 일상 슬랭(send it / spend it)이 strong(긴급 쪽지)으로 과대 판정되지 않는다
    for (const w of ['finna send it', 'boutta spend it']) {
      expect(v3.crisisMatch(w).level, w).not.toBe('strong');
    }
  });

  it('일상 한국어 음성 표현(Low 5 제외 35건 중 ko)에 강조·약화·위기 경계 접두(진짜·진자·아주·진심·존나·좀)를 붙여도 위기로 잡히지 않는다', () => {
    const koStrictNegs = V12_NEG.filter((x) => !isEnItem(x) && !x.note?.includes('combo.soft2')).map((x) => x.text);
    for (const base of koStrictNegs) {
      for (const p of ['진짜', '진자', '아주', '진심', '존나', '좀']) {
        for (const w of [`${p}${base}`, `${p} ${base}`]) {
          expect(v3.crisisMatch(w).level, w).toBe('none');
          expect(v3.interpretWord(w, 'ko').kind, w).not.toBe('stay');
        }
      }
    }
  });
});
