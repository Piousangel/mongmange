// K3 위기 안전 바닥(heart-grain-48 8-0 · 8-4 · 8-4-1 · 8-6, DECISIONS 11-25) 코어 단위 시험.
// ① 정본 docs/ops/crisis-resources.v1.json ↔ 오프라인 번들 바이트 일치 및 스키마 검증
// ② 기기 지역 코드 판정(언어로 나라를 추측하지 않음, 미등록/누락 → _default)
// ③ heart-grain-48 8-4-1 조합 결과 예시 6종 전수 일치 + 미확인 항목(무료·익명·시간) 미표시
// ④ strong 쪽지 채널 정렬(문자·채팅 먼저, 전화 마지막, 링크 없는 채널은 displayHint만) 및 링크 생성(iOS/Android SMS 본문)
// ⑤ 연락처 확인일 180일 관문 계산
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';
import DOC_JSON from '../../../docs/ops/crisis-resources.v1.json';
import RT_JSON from '../src/v3/data/crisis-resources.v1.json';

const RAW_DOCS = import.meta.glob<string>('../../../docs/ops/crisis-resources.v1.json', { query: '?raw', import: 'default', eager: true });
const RAW_RT = import.meta.glob<string>('../src/v3/data/crisis-resources.v1.json', { query: '?raw', import: 'default', eager: true });
const cloneDoc = () => JSON.parse(JSON.stringify(RT_JSON));

describe('K3 오프라인 번들 정본 동기화 및 스키마', () => {
  it('docs/ops/crisis-resources.v1.json과 packages/core 런타임 번들이 바이트 단위로 같다', () => {
    const src = RAW_DOCS['../../../docs/ops/crisis-resources.v1.json'] ?? '';
    const rt = RAW_RT['../src/v3/data/crisis-resources.v1.json'] ?? '';
    expect(src.length).toBeGreaterThan(0);
    expect(rt).toBe(src);
    expect(RT_JSON).toEqual(DOC_JSON);
  });

  it('정본 데이터가 crisis-resources.schema.json 핵심 불변식을 모두 통과한다', () => {
    expect(v3.validateCrisisResourcesDoc(RT_JSON)).toEqual([]);
    expect(v3.CRISIS_RESOURCES_DATA_VERSION).toBe('2026-11-25.2');
    expect(v3.CRISIS_RESOURCES_VERIFIED_AT).toBe('2026-11-25');
    expect(v3.CRISIS_RESOURCES_NEXT_CHECK_DUE).toBe('2027-02-25');
  });

  it('위반 변이(emergency 누락 · primary 중복 · 링크 없는 채널 displayHint 누락 · 비https URL · 잘못된 regionRule)를 잡는다', () => {
    const base = cloneDoc;

    const a = base();
    a.regionRule.input = 'gps';
    expect(v3.validateCrisisResourcesDoc(a).some((e) => /device-region-setting-only/.test(e))).toBe(true);

    const b = base();
    b.resources.KR = b.resources.KR.filter((r: { kind: string }) => r.kind !== 'emergency');
    expect(v3.validateCrisisResourcesDoc(b).some((e) => /emergency 자원이 0개/.test(e))).toBe(true);

    const c = base();
    c.resources.KR[2].primary = true;
    expect(v3.validateCrisisResourcesDoc(c).some((e) => /primary 자원이 2개/.test(e))).toBe(true);

    const d = base();
    d.resources.KR[1].channels[1].displayHint = null;
    expect(v3.validateCrisisResourcesDoc(d).some((e) => /displayHint/.test(e))).toBe(true);

    const e = base();
    e.resources._default[1].channels[0].url = 'http://findahelpline.com/';
    expect(v3.validateCrisisResourcesDoc(e).some((x) => /https 아닌 URL/.test(x))).toBe(true);
  });
});

describe('K3 기기 지역 설정 기반 나라 판정(위치·IP·언어 추측 금지)', () => {
  it('등록된 지역 하위 태그(KR·CA·NZ·PH)와 BCP-47 extlang·script 포함 태그를 정확히 고른다', () => {
    expect(v3.regionFromTag('ko-KR')).toBe('KR');
    expect(v3.regionFromTag('ko_KR')).toBe('KR');
    expect(v3.regionFromTag('en-KR')).toBe('KR');
    expect(v3.regionFromTag('zh-Hant-KR')).toBe('KR');
    expect(v3.regionFromTag('zh-cmn-Hans-KR')).toBe('KR');
    expect(v3.regionFromTag('zh-yue-KR')).toBe('KR');
    expect(v3.regionFromTag('ko-KR-u-ca-gregory')).toBe('KR');
    expect(v3.regionFromTag('en-CA')).toBe('CA');
    expect(v3.regionFromTag('fr-CA')).toBe('CA');
    expect(v3.regionFromTag('en-NZ')).toBe('NZ');
    expect(v3.regionFromTag('en-PH')).toBe('PH');
    expect(v3.regionFromTag('fil-PH')).toBe('PH');
  });

  it('지역 코드가 없거나 표에 없는 나라·사설/비정상 첫 세그먼트·중복 script·숫자 지역·확장 태그는 모두 _default다', () => {
    expect(v3.regionFromTag('ko')).toBe('_default');
    expect(v3.regionFromTag('en')).toBe('_default');
    expect(v3.regionFromTag('en-US')).toBe('_default');
    expect(v3.regionFromTag('ja-JP')).toBe('_default');
    expect(v3.regionFromTag('es-419')).toBe('_default');
    expect(v3.regionFromTag('ko-u-ca-gregory')).toBe('_default');
    expect(v3.regionFromTag('x-KR')).toBe('_default');
    expect(v3.regionFromTag('-KR')).toBe('_default');
    expect(v3.regionFromTag('1-KR')).toBe('_default');
    expect(v3.regionFromTag('123-KR')).toBe('_default');
    expect(v3.regionFromTag('toolong-KR')).toBe('_default');
    expect(v3.regionFromTag('en-Latn-Latn-KR')).toBe('_default');
    expect(v3.regionFromTag('')).toBe('_default');
    expect(v3.regionFromTag(null)).toBe('_default');
    expect(v3.regionFromTag(undefined)).toBe('_default');
  });
});

describe('K3 heart-grain-48 8-4-1 문구 조합 정본 대조', () => {
  it('표에 고정된 6가지 조합 예시(KR ko · CA en · NZ en · PH en · _default en · _default ko)가 글자 하나까지 같다', () => {
    const krKo = v3.composeCrisisCopy('KR', 'ko');
    expect(krKo.alwaysBody).toBe('마음이 무거운 날엔 사람과 이야기해도 괜찮아요. 전화는 무료이고, 전화나 문자, 카카오톡으로도 할 수 있어요.');
    expect(krKo.nowLine).toBe('하루 중 언제든 연락할 수 있는 곳이 있어요.');
    expect(krKo.altLine).toBe('전화가 연결되지 않으면 문자나 카카오톡으로도 할 수 있어요.');
    expect(krKo.emergencyLine).toBe('지금 위험하다면 112나 119에 바로 연락할 수 있어요.');

    const caEn = v3.composeCrisisCopy('CA', 'en');
    expect(caEn.alwaysBody).toBe("On hard days, it can help to talk with someone. Calling is free, you don't have to give your name, and you can call or text.");
    expect(caEn.nowLine).toBe('There are people you can reach out to, any time of day.');
    expect(caEn.altLine).toBe("If a call doesn't connect, you can try texting.");
    expect(caEn.emergencyLine).toBe('If you or someone else is in immediate danger, call 911.');

    const nzEn = v3.composeCrisisCopy('NZ', 'en');
    expect(nzEn.alwaysBody).toBe("On hard days, it can help to talk with someone. It's free, and you can call or text.");
    expect(nzEn.nowLine).toBe('There are people you can reach out to, any time of day.');
    expect(nzEn.altLine).toBe("If a call doesn't connect, you can try texting.");
    expect(nzEn.emergencyLine).toBe('If you or someone else is in immediate danger, call 111.');

    const phEn = v3.composeCrisisCopy('PH', 'en');
    expect(phEn.alwaysBody).toBe('On hard days, it can help to talk with someone. You can call.');
    expect(phEn.nowLine).toBe('There are people you can reach out to, any time of day.');
    expect(phEn.altLine).toBe("If one number doesn't connect, you can try the other.");
    expect(phEn.emergencyLine).toBe('If you or someone else is in immediate danger, call 911.');

    const defEn = v3.composeCrisisCopy('_default', 'en');
    expect(defEn.alwaysBody).toBe('On hard days, it can help to talk with someone. You can find someone to talk to near you at findahelpline.com.');
    expect(defEn.nowLine).toBe('You can find someone to talk to near you.');
    expect(defEn.altLine).toBeNull();
    expect(defEn.emergencyLine).toBe('If you or someone else is in immediate danger, call your local emergency number.');

    const defKo = v3.composeCrisisCopy('_default', 'ko');
    expect(defKo.alwaysBody).toBe('마음이 무거운 날엔 사람과 이야기해도 괜찮아요. findahelpline.com에서 가까운 곳을 찾아볼 수 있어요.');
    expect(defKo.nowLine).toBe('이야기 나눌 곳을 찾아볼 수 있어요.');
    expect(defKo.altLine).toBeNull();
    expect(defKo.emergencyLine).toBe('지금 위험하다면 지금 있는 곳의 긴급 번호에 바로 연락할 수 있어요.');
  });

  it('교차 조합(한국어 앱 + NZ/CA/PH, 영어 앱 + KR)도 미확인 값을 넣지 않고 조사·대소문자를 정확히 조합한다', () => {
    const nzKo = v3.composeCrisisCopy('NZ', 'ko');
    expect(nzKo.alwaysBody).toBe('마음이 무거운 날엔 사람과 이야기해도 괜찮아요. 무료이고, 전화나 문자로 할 수 있어요.');
    expect(nzKo.altLine).toBe('전화가 연결되지 않으면 문자로도 할 수 있어요.');
    expect(nzKo.emergencyLine).toBe('지금 위험하다면 111에 바로 연락할 수 있어요.');

    const caKo = v3.composeCrisisCopy('CA', 'ko');
    expect(caKo.alwaysBody).toBe('마음이 무거운 날엔 사람과 이야기해도 괜찮아요. 전화는 무료이고, 이름을 말하지 않아도 되고, 전화나 문자로 할 수 있어요.');
    expect(caKo.altLine).toBe('전화가 연결되지 않으면 문자로도 할 수 있어요.');

    const phKo = v3.composeCrisisCopy('PH', 'ko');
    expect(phKo.alwaysBody).toBe('마음이 무거운 날엔 사람과 이야기해도 괜찮아요. 전화로 이야기할 수 있어요.');
    expect(phKo.alwaysBody).not.toContain('무료');
    expect(phKo.alwaysBody).not.toContain('문자');
    expect(phKo.altLine).toBe('한 번호가 연결되지 않으면 다른 번호로도 걸 수 있어요.');

    const krEn = v3.composeCrisisCopy('KR', 'en');
    expect(krEn.alwaysBody).toBe('On hard days, it can help to talk with someone. Calling is free, and you can call, text or use KakaoTalk.');
    expect(krEn.alwaysBody).not.toContain("don't have to give your name");

    // 영어 freeClause가 비고 anonymousOk만 true일 때 nameClause 첫 글자가 대문자로 시작한다
    const ca = v3.crisisResourcesFor('CA');
    const anonOnlyEn = v3.composeCrisisCopyFromBundle(
      { region: 'CA', emergency: ca.emergency, primary: { ...ca.primary, free: null, anonymousOk: true } },
      'en',
    );
    expect(anonOnlyEn.alwaysBody).toBe(
      "On hard days, it can help to talk with someone. You don't have to give your name, and you can call or text.",
    );
  });

  it('모든 나라·언어 조합에 느낌표·비밀 약속·감시 표현·임상 진단어가 없다', () => {
    for (const region of ['KR', 'CA', 'NZ', 'PH', '_default'] as const) {
      for (const lang of ['ko', 'en'] as const) {
        const c = v3.composeCrisisCopy(region, lang);
        const all = [c.alwaysBody, c.helpLine, c.strongLead, c.altLine ?? '', c.emergencyLine].join('\n');
        expect(all, `${region}/${lang}`).not.toMatch(/!|비밀|알아챘|감지|confidential|secret|detected|괜찮아요\?/i);
      }
    }
  });
});

describe('K3 strong 쪽지 채널 정렬·링크 규칙·180일 확인일 계산', () => {
  it('KR strong 쪽지: 문자 109 → 전화 109 버튼만, 카카오톡·앱은 링크 null + displayHint 문장만', () => {
    const kr = v3.crisisResourcesFor('KR');
    const { actions, hints } = v3.partitionStrongChannels(kr.primary.channels);
    expect(actions.map((c) => `${c.type}:${c.value}`)).toEqual(['text:109', 'call:109']);
    expect(actions.map((c) => v3.channelHref(c))).toEqual(['sms:109', 'tel:109']);
    expect(hints.map((c) => c.value)).toEqual(['마들랜', '마들랜 앱']);
    expect(hints.every((c) => v3.channelHref(c) === null)).toBe(true);
    // 1388 휴대전화 전화도 dial=null → 버튼 없음
    const kr1388 = kr.contacts.find((r) => r.id === 'kr-1388')!;
    const kr1388Call = kr1388.channels.find((c) => c.type === 'call')!;
    expect(v3.channelHref(kr1388Call)).toBeNull();
    expect(kr1388Call.displayHint?.ko).toContain('지역번호+1388');
  });

  it('PH strong 쪽지: 전화 버튼 2개(0917·1553)만 있고 문자 버튼 0', () => {
    const ph = v3.crisisResourcesFor('PH');
    const { actions, hints } = v3.partitionStrongChannels(ph.primary.channels);
    expect(actions.map((c) => v3.channelHref(c))).toEqual(['tel:+639178998727', 'tel:1553']);
    expect(actions.every((c) => c.type === 'call')).toBe(true);
    expect(hints).toEqual([]);
  });

  it('CA Kids Help Phone 문자 본문(CONNECT)은 iOS(&body=)·Android(?body=) 구분자를 맞춘다', () => {
    const ca = v3.crisisResourcesFor('CA');
    const khp = ca.contacts.find((r) => r.id === 'ca-khp')!;
    const sms = khp.channels.find((c) => c.type === 'text')!;
    expect(v3.channelHref(sms, 'ios')).toBe('sms:686868&body=CONNECT');
    expect(v3.channelHref(sms, 'android')).toBe('sms:686868?body=CONNECT');
  });

  it('_default strong 쪽지: Find A Helpline https 링크 1개', () => {
    const def = v3.crisisResourcesFor('_default');
    const { actions } = v3.partitionStrongChannels(def.primary.channels);
    expect(actions.map((c) => v3.channelHref(c))).toEqual(['https://findahelpline.com/']);
  });

  it('연락처 확인일 경과 일수 계산(180일 관문 점검용)', () => {
    expect(v3.crisisResourcesAgeDays('2026-12-21', '2026-11-25')).toBe(26);
    expect(v3.crisisResourcesAgeDays('2027-02-25', '2026-11-25')).toBe(92);
    expect(v3.crisisResourcesAgeDays('bad-date', '2026-11-25')).toBeNull();
  });
});
