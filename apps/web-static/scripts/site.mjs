// mongmang.ink 출시 전 판(마케팅 P0, SE-2·GE-1). 사실은 이 파일의 FACTS 한 곳에서 나와
// 첫 화면·사실 페이지·프레스킷·JSON-LD·llms.txt·sitemap에 똑같이 쓰인다(GEO: 한 사실 = 한 문장).
// 사실마다 정본 출처는 docs/strategy/geo-v1.md 대조표. 정본이 바뀌면 그 표 → 이 파일 순서로 고친다.
//
// 규칙: 스크립트 0(JSON-LD는 실행되지 않는 데이터 블록), 외부 자원 0, 느낌표·이모지 0(몽망이 톤), 날짜 약속 0,
// 정본(D-05)보다 강한 약속 0, 아직 구현되지 않은 동작은 '준비 중인 원칙'으로만(리뷰 2026-11-25 I2·I3).
//
// 모드(SITE_MODE): 'prelaunch'(기본) — /privacy = 빌드 2 테스터판 방침(docs/release/privacy-policy-tester.*.md, README W1).
//                  'launch' — /privacy = 처리방침 정본 전체 렌더.
// 두 모드 모두 내부 메모·기입 칸([ … ])이 렌더 HTML에 남으면 빌드 실패(build.mjs ⑦, W7·K32).
import { readFileSync } from 'node:fs';
import { markdownToHtml, stripInternal } from './markdown.mjs';
import {
  MIDS_WEB_COLORS,
  MIDS_WEB_DARK_ROOT_DECLS,
  MIDS_WEB_LIGHT_ROOT_CSS,
  MIDS_WEB_MOTION,
} from './mids-web-tokens.mjs';
import { RECRUIT_CSS, RECRUIT_META, renderRecruitBody } from './recruit.mjs';
import { renderTryBody, TRY_CSS, TRY_META } from './try-preview.mjs';

/** 사실을 마지막으로 정본과 대조한 날(sitemap lastmod·facts '마지막 확인') */
export const FACTS_CHECKED = '2026-12-30';
export const MODES = ['prelaunch', 'launch'];
/**
 * 빌드 범위(SITE_SCOPE). full(기본) = 앱 링크·서버 의존 산출물까지 전부(Firebase Hosting) /
 * pages = 출시 전 페이지만(R15, Play 비공개 테스트 방침 URL용 Cloudflare Pages 직접 업로드) — AASA·assetlinks·/m·/delete·웹 뷰어·원격 문서 없음.
 * 출시 전 전용이라 SITE_MODE=launch와 함께 쓸 수 없다.
 */
export const SCOPES = ['full', 'pages'];
export const CONTACT = 'hello@mongmang.ink';
/** 뭉실단 공식 마플샵 22종 실물 굿즈 링크(KO 마케팅 푸터 전용 · /privacy·/delete·/recruit·/en 제외) */
export const MARPPLE_GOODS_URL =
  'https://marpple.shop/kr/mungsildan?utm_source=mongmang_web&utm_medium=site_footer&utm_campaign=week1_cash';
export const MARPPLE_GOODS_PAGES = new Set(['/', '/try', '/facts', '/press']);
/** 홈(#mungsil-world) 뭉실단 세계관 무쿠키 크로스 링크 정본(EN은 마플샵 0건 격리 유지) */
export const MUNGSIL_YT_URL_KO =
  'https://www.youtube.com/@mungsildan?utm_source=mongmang_web&utm_medium=home_world&utm_campaign=mungsildan_crosslink&utm_content=yt_channel';
export const MUNGSIL_YT_URL_EN =
  'https://www.youtube.com/@mungsildan?utm_source=mongmang_web_en&utm_medium=home_world&utm_campaign=mungsildan_crosslink&utm_content=yt_channel';
export const MUNGSIL_EXP01_URL_KO =
  'https://mungsil-soulmate-exp01.pages.dev/?utm_source=mongmang_web&utm_medium=home_world&utm_campaign=mungsildan_crosslink&utm_content=exp01_quiz';
export const MUNGSIL_EXP01_URL_EN =
  'https://mungsil-soulmate-exp01.pages.dev/?utm_source=mongmang_web_en&utm_medium=home_world&utm_campaign=mungsildan_crosslink&utm_content=exp01_quiz';
export const MUNGSIL_MARPPLE_WORLD_URL =
  'https://marpple.shop/kr/mungsildan?utm_source=mongmang_web&utm_medium=home_world&utm_campaign=mungsildan_crosslink&utm_content=marpple_shop';
export const MUNGSIL_WORLD_URLS = {
  ko: [MUNGSIL_YT_URL_KO, MUNGSIL_EXP01_URL_KO, MUNGSIL_MARPPLE_WORLD_URL],
  en: [MUNGSIL_YT_URL_EN, MUNGSIL_EXP01_URL_EN],
};

/**
 * 색인 정책 표(빌드 검사의 기준). 여기 없는 HTML이 public/에 생기면 빌드 실패.
 * index: true → 검색 노출(sitemap에 실림, noindex 금지) / false → noindex meta 필수.
 * /m/{코드}는 Cloud Run이 답하고 firebase.json의 X-Robots-Tag noindex로 막는다(정적 파일 없음, 기존 ⑤ 검사).
 */
export const PAGES = [
  { path: '/', file: 'index.html', lang: 'ko', index: true, pair: '/en' },
  { path: '/en', file: 'en/index.html', lang: 'en', index: true, pair: '/' },
  { path: '/facts', file: 'facts/index.html', lang: 'ko', index: true, pair: '/en/facts' },
  { path: '/en/facts', file: 'en/facts/index.html', lang: 'en', index: true, pair: '/facts' },
  { path: '/press', file: 'press/index.html', lang: 'ko', index: true, pair: '/en/press' },
  { path: '/en/press', file: 'en/press/index.html', lang: 'en', index: true, pair: '/press' },
  { path: '/privacy', file: 'privacy/index.html', lang: 'ko', index: true, pair: '/en/privacy' },
  { path: '/en/privacy', file: 'en/privacy/index.html', lang: 'en', index: true, pair: '/privacy' },
  { path: '/recruit', file: 'recruit/index.html', lang: 'ko', index: true, pair: '/en/recruit' },
  { path: '/en/recruit', file: 'en/recruit/index.html', lang: 'en', index: true, pair: '/recruit' },
  { path: '/try', file: 'try/index.html', lang: 'ko', index: true, pair: '/en/try' },
  { path: '/en/try', file: 'en/try/index.html', lang: 'en', index: true, pair: '/try' },
  // /delete · /en/delete: pages 모드에서는 site.mjs가 정적 삭제 안내(스크립트 0)를 생성하고,
  // full 모드에서는 handwritten 폼(src/delete/index.html + en/delete/index.html, API_ORIGIN 연동)을 사용한다.
  { path: '/delete', file: 'delete/index.html', lang: 'ko', index: true, pair: '/en/delete', deletePage: true },
  { path: '/en/delete', file: 'en/delete/index.html', lang: 'en', index: true, pair: '/delete', deletePage: true },
  // 페이지만 모드 전용 404(Cloudflare Pages는 맨 위 404.html이 없으면 없는 주소에 첫 화면을 200으로 준다 — 12-13 총괄 curl).
  // 검색 제외. Firebase(전체 모드)는 기본 404가 있어 싣지 않는다
  { path: '/404', file: '404.html', lang: 'ko', index: false, pair: '/en', notFound: true },
];

/**
 * 페이지의 정본 주소 꼴(canonical·hreflang·og:url·sitemap·llms.txt·내부 링크가 모두 이 한 꼴).
 * full(Firebase, trailingSlash false) = path 그대로 / pages(Cloudflare Pages) = 폴더 주소라 끝 `/`가 붙은 꼴로 308이 오므로 처음부터 그 꼴.
 * Play Console 방침 주소(`/privacy`, 12-13 결정 1)는 canonical이 아니라 308 한 번을 거쳐도 되는 입구라 그대로 둔다.
 */
export const urlOf = (path, scope = 'full') => (scope === 'pages' && path !== '/' && path !== '/404' && !path.endsWith('/') ? `${path}/` : path);

/** 범위에 실리는 페이지 — deletePage는 full 모드에서 handwritten 폼, pages 모드에서 생성 안내 페이지로 동작한다 */
export const pagesOf = (scope = 'full') =>
  PAGES.filter((pg) => (scope === 'pages' ? !pg.appOnly : !pg.notFound)).map((pg) =>
    pg.deletePage ? { ...pg, handwritten: scope === 'full' } : pg,
  );

/** 실제 렌더 캡처(D-04). 원본은 docs/app/ — 출처는 geo-v1.md 4절 */
export const IMAGES = {
  face: { w: 780, h: 520, ko: '한지 위의 몽망이. 세모 귀 둘과 둥근 흰 눈 둘이 있는 작은 먹 덩어리이고, 몸 뒤로 붓 꼬리가 솟아 있다', en: 'Mongmangi on paper: a small blob of ink with two pointed ears and two round white eyes, and a brush for a tail rising behind it' },
  og: {
    w: 1200,
    h: 630,
    ko: '몽망이 키우기. 먹으로 쓴 한 마디, 스물여덟 밤. 한지 위 몽망이와 아침 꿈 엽서',
    en: 'Mongmangi. One Quiet Word in Ink, Twenty-Eight Nights. Ink companion and morning hanji dream postcard',
  },
  ire: {
    w: 724,
    h: 1200,
    ko: '첫 이레 두루마리. 제목 첫 이레, 몽망이의 일곱 밤. 첫날부터 이레째까지 아침 꿈 카드 일곱 장이 지그재그로 이어진다. 카드마다 눈을 감은 몽망이가 번지는 먹 무늬 속에 있고, 닷새째부터는 찻잔 두 개에 몽망이가 잠겨 있다',
    en: 'The first-week scroll, titled The First Seven Days, Mongmangi’s seven nights. Seven morning dream cards from Day 1 to Day 7 zigzag down the page. On each card Mongmangi sleeps with its eyes closed inside spreading ink patterns, and from Day 5 it sits in one of two teacups',
  },
};
const imgSrc = (key, lang) => (key === 'face' ? '/img/face.jpg' : key === 'og' ? `/img/og-home.${lang}.jpg` : `/img/first-ire.${lang}.jpg`);

/** 사실(한 곳). 문장은 정본에서 옮김 — 출처는 geo-v1.md 3절 대조표의 번호(F1…) */
export const FACTS = {
  ko: {
    name: '몽망이 키우기',
    tagline: '먹으로 쓴 한 마디, 스물여덟 밤.', // F1 D-26
    lead: '날마다 한 마디를 키보드로 적으면 몽망이가 그 말을 마시고 몸으로 대답해요.', // F2의 둘째 문장(첫 화면 부제)
    morning: '아침마다 꿈 카드가 한 장 남아요.', // F14 첫 답의 뒷절(하루 3단계의 '돌아오는 것')
    summary: '한지 위의 먹 한 방울, 몽망이를 키우는 모바일 게임이에요. 날마다 한 마디를 키보드로 적으면 몽망이가 그 말을 마시고 몸으로 대답해요. 스물여덟 밤 동안 그렇게 자라요.', // F2 D-26
    day: ['벼루에 먹을 갈아요. 간 만큼 먹의 양과 진하기가 정해져요.', '키보드로 오늘의 한 마디를 적어요. 몽망이가 그 말을 마시고 몸으로 대답해요.', '밤에는 연적에서 물 한 방울을 떨어뜨려 재워요. 물이 말을 풀어 그날 밤 꿈이 돼요.'], // F3 D-26 (스토어 v0.5 3-1과 같은 문장)
    rows: [
      ['플랫폼', 'iOS, Android'], // F5
      ['언어', '한국어, 영어'], // F6
      ['가격', '무료로 내려받아요'], // F7 (D-05 [잠정] — 결제·광고 여부는 약속하지 않음)
      ['대상 연령', '만 14세 이상'], // F8
      ['출시', '준비 중. 날짜는 테스트를 마친 뒤 정해요'], // F9
      ['만든 사람', '1인 개발'], // F10
      ['문의', CONTACT], // F11
    ],
    // F12: 지금 사실(이 사이트·빌드 2 테스터판 방침 1-1·4절). 사이트 게시일 = 빌드 2 배포일 전제
    privacyNow: [
      '이 사이트는 쿠키와 분석 도구를 쓰지 않아요.',
      '테스트 빌드는 업데이트 확인 요청을 보내지 않아요. 새 버전은 Google Play로 받아요.',
      '한 마디는 키보드로 적어요. 적은 글자는 저장하지 않고 Google이나 운영자에게도 보내지 않아요.',
      '이용 통계, 링크로 공유, 맡겨 두기는 테스트 빌드에서 꺼져 있어 계정이 만들어지지 않아요.',
      '테스트 신청 메일은 테스터 등록과 연락에만 쓰고, 정식 출시 30일 뒤 지워요.',
    ],
    // F12b: 준비 중인 원칙(처리방침 v3.1 1절 — 구현 확인 K1·K9·K11·K25 전이라 현재형 사실로 쓰지 않음)
    privacyPlan: [
      '날마다 쓰는 한 마디는 기기 안에서 읽도록 만들고 있어요.',
      '이용 통계는 기본으로 꺼 두고, 만 14세 확인을 통과한 분이 직접 켰을 때만 보내도록 만들고 있어요.',
      '공유 링크와 클라우드 보관은 켠 분에게만 생기고, 앱 안에서 지울 수 있게 만들고 있어요.',
    ],
    not: ['확률형 아이템', '화면을 가리는 광고', '에너지 제한', '키운 결과(모습·먹·결)를 파는 것', '모르는 사람의 그림이 흐르는 피드', '앱 안에서 생성형 AI가 그림이나 글을 만드는 것'], // F13 D-05 금지 목록 + 피드·AI
    faq: [
      ['몽망이 키우기는 어떤 게임인가요?', '한지 위의 먹 한 방울을 스물여덟 밤 동안 키우는 모바일 게임이에요. 날마다 한 마디를 키보드로 적으면 몽망이가 그 말을 마시고 몸으로 대답하고, 아침마다 꿈 카드가 한 장 남아요.'],
      ['언제 나오나요?', '준비 중이에요. 날짜는 테스트를 마친 뒤 정해요. 지금은 Android 비공개 테스트를 준비하고 있어요.'],
      ['무료인가요?', '무료로 내려받아요. 확률형 아이템과 화면을 가리는 광고는 넣지 않아요.'],
      ['어떤 기기에서 할 수 있나요?', 'iPhone(iOS)과 Android 폰이에요. 한국어와 영어를 지원해요.'],
      ['제가 적은 글자가 서버로 가나요?', '아니요. 한 마디는 키보드로 적고, 적은 글자는 저장하지 않으며 Google이나 운영자에게도 보내지 않아요. 정식 출시판의 내용은 출시 때 개인정보처리방침에 적어요.'],
      ['AI가 그림을 그려 주나요?', '아니요. 몽망이의 몸과 꿈은 앱이 정해진 규칙으로 그려요.'],
      ['몇 살부터 할 수 있나요?', '만 14세 이상을 대상으로 만들어요.'],
      ['누가 만드나요?', '혼자 만들고 있어요. 문의는 hello@mongmang.ink로 보내 주세요.'],
    ], // F14 = 위 사실의 묶음
  },
  en: {
    name: 'Mongmangi',
    tagline: 'One word in ink, twenty-eight nights.',
    lead: 'Each day you type one word on the keyboard, and Mongmangi drinks it in and answers with its body.',
    morning: 'Each morning leaves a dream card.',
    summary: 'A mobile game about raising Mongmangi, a drop of ink on paper. Each day you type one word on the keyboard, and Mongmangi drinks it in and answers with its body. It grows this way over twenty-eight nights.',
    day: ['Grind ink on the inkstone. How long you grind sets how much ink there is and how dark it is.', 'Type the word of the day on the keyboard. Mongmangi drinks it in and answers with its body.', 'At night, let a drop of water fall from the water dropper to put it to sleep. The water loosens the word into that night’s dream.'],
    rows: [
      ['Platforms', 'iOS, Android'],
      ['Languages', 'Korean, English'],
      ['Price', 'Free to download'],
      ['Age', '14 and over'],
      ['Release', 'In development. The date is set after testing'],
      ['Made by', 'One independent developer'],
      ['Contact', CONTACT],
    ],
    privacyNow: [
      'This site uses no cookies and no analytics tools.',
      'The test build does not send update checks. New versions come through Google Play.',
      'You type your word of the day on the keyboard. The letters you type are not stored and are not sent to Google or to us.',
      'Usage statistics, Share by link and Keep it safe are off in the test build, so no account is created.',
      'Test sign-up email is used only to register and contact testers, and is deleted 30 days after the official launch.',
    ],
    privacyPlan: [
      'The word you write each day is being built to be read on your device.',
      'Usage statistics are being built to be off by default and sent only if you pass the age check and turn them on yourself.',
      'Share links and cloud backup are being built to exist only if you turn them on, and to be deletable in the app.',
    ],
    not: ['Loot boxes', 'Ads that cover the screen', 'Energy limits', 'Selling looks or growth (its body, ink or nature)', 'A feed of strangers’ drawings', 'Generative AI making pictures or text in the app'],
    faq: [
      ['What is Mongmangi?', 'A mobile game about raising a drop of ink on paper for twenty-eight nights. Each day you type one word on the keyboard, Mongmangi drinks it in and answers with its body, and each morning leaves a dream card.'],
      ['When does it come out?', 'It is in development. The date is set after testing. Right now we are preparing a closed test on Android.'],
      ['Is it free?', 'It is free to download. We do not put in loot boxes or ads that cover the screen.'],
      ['Which devices does it run on?', 'iPhone (iOS) and Android phones. It is available in Korean and English.'],
      ['Do the letters I type go to a server?', 'No. You type your word of the day on the keyboard; the letters are not stored and are not sent to Google or to us. The details for the full release will be in the Privacy Policy at launch.'],
      ['Does AI draw the pictures?', 'No. The app draws Mongmangi’s body and dreams by fixed rules.'],
      ['What age is it for?', 'It is made for people aged 14 and over.'],
      ['Who makes it?', 'One person makes it. Please write to hello@mongmang.ink.'],
    ],
  },
};

/** 화면 문구(사실이 아닌 안내·제목) */
const UI = {
  ko: {
    nav: [['/', '소개'], ['/facts', '사실'], ['/press', '프레스킷'], ['/privacy', '개인정보'], ['/recruit', RECRUIT_META.ko.navLabel], ['/try', TRY_META.ko.navLabel]],
    other: 'English', skip: '본문으로 건너뛰기', navLabel: '사이트',
    mongLabel: '몽망이를 눌러 꼬리 흔들기',
    real: '실제 앱 화면',
    winter: '아직 만들고 있어요', winterBody: '테스트를 마치면 스토어에서 만날 수 있어요.',
    testerH: '테스트에 함께해 주세요',
    btn: 'Android 테스트에 함께하기', tryBtn: '15초 먼저 체험하기', cond: 'Android 폰 · 무료로 내려받아요 · 14일 동안 앱을 지우지 않고 두면 돼요', iosAlt: 'iPhone이신가요? 출시 알림만 받아 두기',
    steps: ['내가 하는 일', '기다림', '돌아오는 것'], faqMore: '질문 전체 보기',
    testerBtn: '버튼을 누르거나 아래 주소로 메일을 보내 주세요. 받은 주소는 테스터 등록과 연락에만 쓰고, 정식 출시 30일 뒤 지워요.',
    tester: ['Android 비공개 테스트에 함께할 분을 찾고 있어요. 14일 동안 앱을 지우지 않고 두면 돼요. 하루 한 번 열어 주면 더 좋아요.', '만 14세 이상이고, Android 폰과 Google Play에 로그인된 Gmail 주소가 있으면 돼요.'],
    iphone: 'iPhone(iOS TestFlight) 테스트는 준비 중이라 아직 열지 않았어요.',
    delete: '맡겨 둔 것 지우기',
    factsH: '몽망이 키우기에 대한 사실', checked: '마지막 확인', what: '무엇인가요', how: '하루는 이렇게 흘러요', howNote: '28밤이 지나면 그동안 쓴 말로 자란 몽망이가 남아요. 화면에 점수나 수치는 보이지 않아요. 개발 중이라 세부는 테스트로 다듬고 있어요.', basics: '기본 정보', privacyH: '개인정보', privacyNowH: '지금', privacyPlanH: '준비 중인 원칙', privacyMore: '테스트 빌드 개인정보처리방침 보기', privacyMoreLaunch: '개인정보처리방침 보기', notH: '하지 않는 것', faqH: '자주 묻는 질문', source: '이 페이지의 사실은 개발 기록에서 옮겼어요. 사실이 바뀌면 이 페이지를 먼저 고쳐요.',
    pressH: '프레스킷', pressLead: '기사와 소개에 필요한 자료를 한곳에 모았어요.', shots: '스크린샷', shotsNote: '모두 실제 앱 화면이에요. 그림을 눌러 원본을 받을 수 있어요.', logoH: '로고와 아이콘', logoBody: '준비 중이에요. 아이콘은 테스트에서 고른 뒤 이곳에 올려요.', videoH: '영상', videoBody: '준비 중이에요.', makerH: '만든 사람', makerBody: '1인 개발이에요.', contactH: '연락처', contactBody: '취재와 자료 요청은 아래 주소로 보내 주세요.',
    toc: '목차',
    descHome: '한지 위의 먹 한 방울, 몽망이를 키우는 모바일 게임이에요. 날마다 한 마디를 적고 스물여덟 밤을 함께해요.',
    descFacts: '몽망이 키우기의 사실 모음이에요. 하루가 흐르는 방식, 기본 정보, 개인정보, 하지 않는 것, 자주 묻는 질문을 담았어요.',
    descPrivacy: '몽망이 키우기가 모으지 않는 정보, 기기 안에만 남는 기록, 맡긴 기록을 지우는 방법을 차근차근 적은 테스트 빌드 개인정보처리방침이에요.',
    descPrivacyLaunch: '몽망이 키우기가 모으지 않는 정보, 기기 안에만 남는 기록, 맡긴 기록을 지우는 방법을 차근차근 적은 개인정보처리방침이에요.',
    download: '원본 받기',
    footer: '몽망이 키우기',
    goods: '뭉실단 공식 굿즈',
  },
  en: {
    nav: [['/en', 'About'], ['/en/facts', 'Facts'], ['/en/press', 'Press kit'], ['/en/privacy', 'Privacy'], ['/en/recruit', RECRUIT_META.en.navLabel], ['/en/try', TRY_META.en.navLabel]],
    other: '한국어', skip: 'Skip to content', navLabel: 'Site',
    mongLabel: 'Tap Mongmangi to wag its brush tail',
    real: 'Actual app screen',
    winter: 'Still in the making', winterBody: 'Once testing is done, it will be on the stores.',
    testerH: 'Help us test',
    btn: 'Join the Android test', tryBtn: 'Try 15-second preview', cond: 'Android phone · Free to download · Keep the app installed for 14 days', iosAlt: 'On iPhone? Join the launch alert list',
    steps: ['What I do', 'Waiting', 'What comes back'], faqMore: 'See all questions',
    testerBtn: 'Press the button or email the address below. We use your address only to register you as a tester and to contact you, and delete it 30 days after the official launch.',
    tester: ['We are looking for people to join a closed test on Android. Keep the app installed for 14 days. Opening it once a day helps even more.', 'You need to be 14 or over, with an Android phone and a Gmail address signed in to Google Play.'],
    iphone: 'iPhone (iOS TestFlight) testing is in preparation and has not opened yet.',
    delete: 'Delete what you stored',
    factsH: 'Facts about Mongmangi', checked: 'Last checked', what: 'What it is', how: 'How a day goes', howNote: 'After 28 nights, you have a Mongmangi grown from the words you wrote. No scores or numbers appear on screen. It is still in development, so the details are being refined through testing.', basics: 'Basics', privacyH: 'Privacy', privacyNowH: 'Now', privacyPlanH: 'Principles we are building to', privacyMore: 'Read the test build privacy policy', privacyMoreLaunch: 'Read the Privacy Policy', notH: 'What it does not have', faqH: 'Frequently asked questions', source: 'The facts on this page come from our development records. When a fact changes, this page is updated first.',
    pressH: 'Press kit', pressLead: 'Materials for articles and features, in one place.', shots: 'Screenshots', shotsNote: 'All are actual app screens. Select an image to download the original.', logoH: 'Logo and icon', logoBody: 'In preparation. The icon will be posted here after it is chosen in testing.', videoH: 'Video', videoBody: 'In preparation.', makerH: 'Who makes it', makerBody: 'One independent developer.', contactH: 'Contact', contactBody: 'Send interview and material requests to the address below.',
    toc: 'Contents',
    descHome: 'A mobile game about raising Mongmangi, a drop of ink on paper. Type one word a day for twenty-eight nights.',
    descFacts: 'Facts about Mongmangi: how a day goes, the basics, privacy, what it will not do, and the FAQ.',
    descPrivacy: 'What Mongmangi does not collect, what stays only on your device, and how to delete anything you stored with us. Test build privacy policy.',
    descPrivacyLaunch: 'What Mongmangi does not collect, what stays only on your device, and how to delete anything you stored with us. Privacy policy.',
    download: 'Download original',
    footer: 'Mongmangi',
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CSS = [
  MIDS_WEB_LIGHT_ROOT_CSS,
  '*{box-sizing:border-box}',
  'html{-webkit-text-size-adjust:100%}',
  'html,body{margin:0;background:var(--paper);color:var(--ink)}',
  'body{font:1.0625rem/1.75 "Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR","Source Han Serif K","AppleMyungjo","Batang","Iowan Old Style",Georgia,serif;background:radial-gradient(120% 70% at 50% 0%,var(--card) 0%,var(--paper) 62%,var(--paper-deep) 100%);overflow-wrap:break-word;word-break:keep-all}',
  '.skip{position:absolute;left:-9999px}',
  '.skip:focus{left:1rem;top:1rem;display:inline-flex;align-items:center;min-height:3rem;background:var(--ink);color:var(--paper);padding:.5rem 1rem;border-radius:.375rem;z-index:100;text-decoration:none}',
  'header,main,footer{max-width:42rem;margin:0 auto;padding:0 min(1.25rem,4vw)}',
  'header{padding-top:.5rem;padding-bottom:.5rem;display:flex;flex-wrap:wrap;gap:0 .75rem;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line)}',
  'header .home{font-weight:700;text-decoration:none;letter-spacing:-.01em;display:inline-flex;align-items:center;min-height:3rem;min-width:3rem}',
  'nav ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:0 .5rem;font-size:.9375rem}',
  'header nav a, footer ul a {display:inline-flex;align-items:center;justify-content:center;min-height:3rem;min-width:3rem;padding:.25rem .5rem}',
  'a{color:var(--ink);text-underline-offset:.22em}',
  'a:focus-visible,.skip:focus-visible,.table:focus-visible{outline:3px solid var(--focus);outline-offset:2px}',
  'a[aria-current="page"]{text-decoration-thickness:2px}',
  'main{padding-top:1.5rem;padding-bottom:4rem}',
  '@media(min-width:40rem){header{padding-top:.75rem;padding-bottom:.75rem;gap:0 1.25rem}nav ul{gap:0 .875rem}main{padding-top:2.25rem}}',
  'h1{font-size:clamp(1.875rem,4.4vw,2.5rem);line-height:1.24;margin:0 0 .85rem;font-weight:700;letter-spacing:-.02em}',
  'h2{font-size:clamp(1.375rem,2.8vw,1.875rem);line-height:1.32;margin:2.75rem 0 1rem;font-weight:700;letter-spacing:-.015em}',
  'h3{font-size:1.0625rem;margin:1.75rem 0 .5rem}',
  'p,li,dd,td{color:var(--soft)}',
  'strong{color:var(--ink)}',
  '.tagline{font-size:clamp(1.25rem,2.2vw,1.5rem);line-height:1.48;color:var(--ink);margin:0 0 1rem;letter-spacing:-.01em}',
  'figure{margin:1.5rem 0}',
  'figure img{display:block;width:100%;height:auto;background:var(--card);border-radius:.375rem}',
  'figcaption{font-size:.875rem;margin-top:.625rem;color:var(--soft)}',
  'figcaption a{display:inline-flex;align-items:center;min-height:3rem;padding:.25rem}',
  '.mail{font-size:1.0625rem;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:.625rem;padding:.75rem 1.125rem;display:inline-block;user-select:all;-webkit-user-select:all;letter-spacing:.02em;max-width:100%;overflow-wrap:anywhere}',
  '.mailtext,dd,td,code{overflow-wrap:anywhere}',
  '.note{font-size:.9375rem}',
  'dl{display:grid;grid-template-columns:minmax(6rem,auto) minmax(0,1fr);gap:.5rem 1rem;margin:0}',
  'dt{color:var(--ink);font-weight:700}',
  'dd{margin:0}',
  '@media(max-width:26rem){dl{grid-template-columns:minmax(0,1fr);gap:0}dd{margin-bottom:.75rem}}',
  '.box{border:1px dashed var(--line);border-radius:.625rem;padding:1.125rem 1.25rem;background:var(--card)}',
  '.shots{display:grid;gap:1.5rem}',
  '.toc{list-style:none;padding:0;margin:0 0 1.5rem}',
  '.toc li{margin:0}',
  '.toc a{display:inline-flex;align-items:center;min-height:3rem;padding:.375rem 0;overflow-wrap:anywhere}',
  '.table{overflow-x:auto;margin:1rem 0;border-radius:.375rem}',
  'table{border-collapse:collapse;width:100%;font-size:.9375rem}',
  'th,td{border-top:1px solid var(--line);padding:.5rem .5rem .5rem 0;text-align:left;vertical-align:top}',
  'th{color:var(--ink)}',
  'article a{display:inline-flex;align-items:center;min-height:3rem;padding:.25rem 0;overflow-wrap:anywhere;word-break:break-word;max-width:100%}',
  'code{font-family:ui-monospace,Menlo,monospace;font-size:.875em}',
  'blockquote{margin:1rem 0;padding:0 0 0 1rem;border-left:3px solid var(--line)}',
  '.hero figure{margin:.5rem 0 1.25rem}',
  '.hero figure img{max-height:15rem;object-fit:contain}',
  '.recruit-hero figure{margin:0 0 .625rem}',
  '.recruit-hero figure img{max-height:7.5rem;width:auto;max-width:100%;margin:0 auto}',
  '.recruit-hero h1{font-size:clamp(1.5rem,4.2vw,2.25rem);margin:0 0 .375rem}',
  '.recruit-hero .tagline{margin:0 0 .375rem}',
  '.recruit-hero p{margin:0 0 .625rem}',
  '.ios-alt{font-size:.9375rem;margin:.25rem 0 0}',
  '.btn{display:inline-flex;align-items:center;justify-content:center;min-height:3rem;padding:.625rem min(1.75rem,5vw);background:var(--ink);color:var(--paper);border-radius:3rem;font-weight:700;text-decoration:none;max-width:100%;text-align:center;overflow-wrap:anywhere}',
  `.btn:hover{background:${MIDS_WEB_COLORS.light.warmInkShadow.hex}}`,
  '.btn:focus-visible,.btn-sub:focus-visible{outline:3px solid var(--focus);outline-offset:3px}',
  '.btn-sub{display:inline-flex;align-items:center;justify-content:center;min-height:3rem;padding:.625rem min(1.375rem,5vw);background:var(--card);color:var(--ink);border:1.5px solid var(--ink);border-radius:3rem;font-weight:700;text-decoration:none;max-width:100%;text-align:center;overflow-wrap:anywhere}',
  '.btn-sub:hover{background:var(--paper-deep)}',
  '.actions{display:flex;flex-wrap:wrap;gap:.75rem;margin:1rem 0 .75rem}',
  '.box ul{margin:0;padding-left:1.25rem}',
  '.box li{margin-bottom:.5rem}',
  '.box li:last-child{margin-bottom:0}',
  '.cond{font-size:.9375rem;margin:.625rem 0 0}',
  '.steps{padding-left:1.25rem}',
  '.steps li{margin-bottom:.75rem}',
  'section figure img{max-width:22rem;margin:0 auto}',
  '.links{list-style:none;padding:0;margin:1.5rem 0 0;display:flex;flex-wrap:wrap;gap:.5rem 1.25rem}',
  '.links a{display:inline-flex;align-items:center;min-height:3rem;padding:.25rem 0}',
  'main section p a,main > p a{display:inline-flex;align-items:center;min-height:3rem;padding:.25rem 0;overflow-wrap:anywhere}',
  '@media (prefers-reduced-motion: no-preference) {.btn,.btn-sub{transition:background-color var(--dur-reduced) ease,transform var(--dur-reduced) ease}.btn:active,.btn-sub:active{transform:translateY(1px)}}',
  '@media (prefers-reduced-motion: reduce) {*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}',
  'footer{padding-bottom:3rem;border-top:1px solid var(--line);padding-top:1.5rem;font-size:.9375rem;color:var(--soft)}',
  'footer ul{list-style:none;padding:0;margin:.5rem 0 0;display:flex;flex-wrap:wrap;gap:.25rem .75rem}',
].join('');

const HOME_CSS = [
  'body:has(.hero-stage) header,body:has(.hero-stage) main,body:has(.hero-stage) footer{max-width:58rem}',
  '.hero-actions{display:flex;flex-wrap:wrap;gap:.75rem;margin:0 0 .375rem}',
  '.hero-home{display:grid;grid-template-columns:minmax(0,1fr);gap:1.75rem;align-items:center;padding:.75rem 0 3.25rem}',
  '.hero-visual{display:flex;flex-direction:column;align-items:center;width:100%}',
  '.hero-stage{position:relative;margin:0 auto;width:100%;max-width:28rem;min-height:3rem;min-width:3rem;aspect-ratio:3/2;border-radius:1rem;overflow:hidden;transform-origin:50% 85%}',
  '.hero-stage[role="button"]{cursor:pointer}',
  '.hero-stage:focus-visible{outline:3px solid var(--focus);outline-offset:4px}',
  '.hero-stage img{display:block;width:100%;height:100%;max-height:none;object-fit:contain;background:transparent;border-radius:0}',
  '.hero-stage[data-ready="1"] img{opacity:0}',
  '.hero-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}',
  '.hero-ink-ripple{position:absolute;left:50%;top:56%;width:52%;aspect-ratio:1/1;border-radius:50%;border:2px solid var(--seal);opacity:0;transform:translate(-50%,-50%) scale(.45);pointer-events:none}',
  '.hero-greeting{min-height:2.75rem;margin:.625rem auto 0;padding:.5rem 1rem;width:100%;max-width:26rem;display:flex;align-items:center;justify-content:center;text-align:center;font-size:.9375rem;line-height:1.45;color:var(--ink);background:var(--card);border:1.5px solid var(--ui-border);border-radius:1.25rem;opacity:0;transform:translateY(6px);pointer-events:none}',
  '@media(max-width:24rem){.hero-greeting{min-height:3.25rem}}',
  '.hero-greeting[data-visible="1"]{opacity:1;transform:none}',
  '@keyframes inkRipple{0%{opacity:.52;transform:translate(-50%,-50%) scale(.45)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.65)}}',
  '.hero-copy h1{font-size:clamp(2.25rem,5.4vw,3.375rem);line-height:1.14;margin:0 0 1rem;letter-spacing:-.028em}',
  '.hero-copy .tagline{font-size:clamp(1.25rem,2.3vw,1.5625rem);margin:0 0 .875rem}',
  '.hero-lead{margin:0 0 1.625rem;max-width:30rem}',
  '.home-sec{padding:3.25rem 0;border-top:1px solid var(--line)}',
  '.home-sec h2{margin-top:0;margin-bottom:1.5rem}',
  '.steps-cards{list-style:none;padding:0;margin:0 0 2.5rem;counter-reset:daystep;display:grid;grid-template-columns:minmax(0,1fr);gap:1rem}',
  '.steps-cards li{counter-increment:daystep;background:var(--card);border:0;border-radius:1rem;padding:1.5rem;margin:0;box-shadow:0 1px 0 rgba(27,26,24,.04),0 10px 28px rgba(27,26,24,.035)}',
  '.steps-cards li::before{content:"0" counter(daystep);display:inline-block;font-size:.8125rem;font-weight:700;letter-spacing:.08em;color:var(--seal);margin-bottom:.5rem}',
  '.steps-cards li strong{display:block;font-size:1.125rem;margin-bottom:.5rem;color:var(--ink)}',
  '.ire-frame{background:var(--card);border:0;border-radius:1rem;padding:1.5rem 1.25rem 1.25rem;box-shadow:0 1px 0 rgba(27,26,24,.04),0 12px 32px rgba(27,26,24,.045)}',
  '.ire-frame figure{margin:0;text-align:center}',
  '.ire-frame figure img{max-width:23rem;margin:0 auto;border-radius:.375rem}',
  '.trust-grid{list-style:none;padding:0;margin:0 0 1.25rem;display:grid;grid-template-columns:minmax(0,1fr);gap:.875rem}',
  '.trust-grid li{background:var(--card);border:0;border-radius:.875rem;padding:1.25rem;color:var(--ink);box-shadow:0 1px 0 rgba(27,26,24,.04),0 8px 22px rgba(27,26,24,.035)}',
  '.not-grid{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:minmax(0,1fr);gap:.625rem 1.5rem}',
  '.not-grid li{padding:.625rem 0 .625rem 1.25rem;position:relative;border-bottom:1px solid var(--line);color:var(--ink)}',
  '.not-grid li::before{content:"";position:absolute;left:0;top:1.25rem;width:.55rem;height:1.5px;background:var(--seal)}',
  '.faq-list{border-top:1px solid var(--line);margin-bottom:1.25rem}',
  '.faq-item{padding:1.25rem 0;border-bottom:1px solid var(--line)}',
  '.faq-item h3{margin:0 0 .5rem;color:var(--ink)}',
  '.faq-item p{margin:0;max-width:44rem}',
  '.mungsil-world .sec-kicker{font-size:.8125rem;font-weight:700;letter-spacing:.08em;color:var(--seal);margin:0 0 .5rem}',
  '.mungsil-world h2{margin:0 0 .75rem}',
  '.mungsil-world .sec-lead{margin:0 0 1.5rem;max-width:42rem;color:var(--soft)}',
  '.cast-strip{list-style:none;padding:0;margin:0 0 1.75rem;display:grid;grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr));gap:.75rem}',
  '.cast-strip li{background:var(--card);border:0;border-radius:.875rem;padding:.9375rem 1rem;box-shadow:0 1px 0 rgba(27,26,24,.04),0 8px 22px rgba(27,26,24,.035)}',
  '.cast-strip strong{display:block;font-size:1rem;color:var(--ink);margin-bottom:.25rem}',
  '.cast-strip span{display:block;font-size:.875rem;line-height:1.5;color:var(--soft)}',
  '.world-cards{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:minmax(0,1fr);gap:1rem}',
  '.world-cards li{background:var(--card);border:0;border-radius:1rem;padding:1.5rem;display:flex;flex-direction:column;justify-content:space-between;gap:1rem;box-shadow:0 1px 0 rgba(27,26,24,.04),0 10px 28px rgba(27,26,24,.035)}',
  '.world-cards .card-tag{display:inline-block;font-size:.8125rem;font-weight:700;letter-spacing:.06em;color:var(--seal);margin-bottom:.375rem}',
  '.world-cards h3{margin:0 0 .5rem;font-size:1.125rem;color:var(--ink)}',
  '.world-cards p{margin:0;font-size:.9375rem;line-height:1.65;color:var(--soft)}',
  '.world-cards .card-link{display:inline-flex;align-items:center;justify-content:center;min-height:3rem;min-width:3rem;padding:.5rem 1.25rem;border:1.5px solid var(--ink);border-radius:3rem;color:var(--ink);background:var(--paper);font-weight:700;font-size:.9375rem;text-decoration:none;align-self:flex-start;text-align:center}',
  '.world-cards .card-link:hover{background:var(--ink);color:var(--paper)}',
  '.world-cards .card-link:focus-visible{outline:3px solid var(--focus);outline-offset:3px}',
  '.world-note{margin:1.25rem 0 0;font-size:.9375rem;color:var(--soft)}',
  '.join-panel{background:var(--card);border:0;border-radius:1.125rem;padding:2rem 1.375rem;margin-top:2rem;box-shadow:0 1px 0 rgba(27,26,24,.04),0 14px 36px rgba(27,26,24,.045)}',
  '.join-panel h2{margin-top:0}',
  '.join-lead{font-size:1.125rem;color:var(--ink);margin:0 0 1rem}',
  '.join-panel .mail{background:var(--paper)}',
  '@media(max-width:39.99rem){header{flex-wrap:nowrap;gap:.75rem;padding-top:.25rem;padding-bottom:.25rem}header .home{flex:0 0 auto;min-height:3rem;min-width:3rem;white-space:nowrap}header nav{flex:1 1 auto;min-width:0;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent);padding-block:.25rem}header nav::-webkit-scrollbar{display:none}header nav ul{flex-wrap:nowrap;gap:.75rem;font-size:.875rem;width:max-content;padding-right:2rem}header nav a{min-height:3rem;min-width:3rem;padding:.25rem .45rem;white-space:nowrap}main{padding-top:.75rem}.hero-home{gap:1rem;padding:.25rem 0 2.25rem}.hero-stage{max-width:16.5rem;max-height:11rem}.hero-copy h1{margin:0 0 .45rem}.hero-copy .tagline{margin:0 0 .5rem}.hero-lead{margin:0 0 .75rem}.ios-alt,.try-alt{margin:.125rem 0 0}}',
  '@media(max-width:30rem){.hero-actions .btn,.hero-actions .btn-sub,.actions .btn,.actions .btn-sub,.world-cards .card-link{width:100%}}',
  '@media(min-width:52rem){.hero-home{grid-template-columns:minmax(0,1.06fr) minmax(0,.94fr);gap:3.25rem;padding:3rem 0 4.75rem}.hero-stage{max-width:none}.home-sec{padding:4.5rem 0}.steps-cards,.trust-grid,.world-cards{grid-template-columns:repeat(3,minmax(0,1fr));gap:1.25rem}.not-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.ire-frame{padding:2.25rem}.join-panel{padding:3rem 3rem 2.5rem;margin-top:2.5rem}}',
  `@media (prefers-color-scheme: dark){:root{${MIDS_WEB_DARK_ROOT_DECLS}}body{background:radial-gradient(120% 70% at 50% 0%,var(--card) 0%,var(--paper) 62%,var(--paper-deep) 100%)}.hero-stage{background:${MIDS_WEB_COLORS.light.paper.hex};box-shadow:0 12px 36px rgba(7,10,18,.42)}.hero-ink-ripple{border-color:${MIDS_WEB_COLORS.light.seal.hex}}.btn:hover{background:${MIDS_WEB_COLORS.dark.soft.hex}}.btn-sub:hover{background:${MIDS_WEB_COLORS.dark.ribbonSolid.hex}}}`,
  `@media (prefers-reduced-motion: no-preference) {.world-cards .card-link{transition:background-color var(--dur-reduced) ease,color var(--dur-reduced) ease}.hero-stage{transition:transform var(--dur-impact) ${MIDS_WEB_MOTION.easeHanji}}.hero-stage[data-stage-phase="rest"]{transform:none}.hero-stage[data-stage-phase="anticipation"]{transform:scale(1.035,.962) translateY(2px)}.hero-stage[data-stage-phase="impact"]{transform:scale(.955,1.052) translateY(-3px)}.hero-stage[data-stage-phase="settle"]{transform:scale(1.014,.988)}.hero-ink-ripple[data-ripple="active"]{animation:inkRipple var(--dur-ripple) ${MIDS_WEB_MOTION.easeInk} forwards}.hero-greeting{transition:opacity var(--dur-crossfade) ease,transform var(--dur-crossfade) ${MIDS_WEB_MOTION.easeHanji}}html.js-reveal-ready [data-reveal="pending"]{opacity:0;transform:translateY(14px)}html.js-reveal-ready [data-reveal="visible"]{opacity:1;transform:none;transition:opacity var(--dur-reveal) ${MIDS_WEB_MOTION.easeHanji},transform var(--dur-reveal) ${MIDS_WEB_MOTION.easeHanji}}}`,
  '@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference){.hero-stage[data-stage-phase="rest"][data-stage-hover="1"]{transform:translateY(-2px) scale(1.012)}}',
  '@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: reduce){.hero-stage[data-stage-hover="1"]{box-shadow:0 0 0 2px var(--ui-border)}}',
  '@media (prefers-reduced-motion: reduce) {.world-cards .card-link,.hero-stage,.hero-greeting,html.js-reveal-ready [data-reveal]{transition:none;animation:none;transform:none}.hero-ink-ripple{display:none}.hero-greeting[data-visible="1"],html.js-reveal-ready [data-reveal="pending"]{opacity:1;transform:none}}',
].join('');

// 12-16 회의 D절: '스크립트 0' → '자체 스크립트만, 외부 자원 0, 추적 0'. 첫 화면(/·/en/)만 자체 k0-tail 캔버스 스크립트(defer)를 붙인다
// (스크립트가 없어도 face.jpg·글이 다 보이고, 동작 줄이기를 따르며, 첫 화면 그림이 스크립트를 기다리지 않는다)
export const CSP = "default-src 'none'; script-src 'self'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";

/** 같은 사실로 만드는 JSON-LD(개인정보 없음 — 사람 이름·주소·전화 없음, 연락은 도메인 메일 하나) */
export function jsonLd(kind, lang, origin, scope = 'full') {
  const f = FACTS[lang];
  const org = { '@type': 'Organization', '@id': `${origin}/#org`, name: FACTS.ko.name, alternateName: FACTS.en.name, url: `${origin}/`, email: CONTACT };
  // 언어마다 다른 노드(@id) — 한 노드에 두 언어 설명이 겹치지 않게(리뷰 L6). Organization은 두 언어가 같은 값이라 하나
  const home = `${origin}${urlOf(lang === 'ko' ? '/' : '/en', scope)}`;
  const app = {
    '@type': 'SoftwareApplication',
    '@id': `${home}#app`,
    name: FACTS.ko.name,
    alternateName: FACTS.en.name,
    description: f.summary,
    applicationCategory: 'GameApplication',
    operatingSystem: 'iOS, Android',
    inLanguage: lang,
    typicalAgeRange: '14-',
    image: `${origin}${imgSrc('face', lang)}`,
    screenshot: ['face', 'ire'].map((k) => `${origin}${imgSrc(k, lang)}`),
    publisher: { '@id': `${origin}/#org` },
    url: home,
  };
  const graph = [org, app];
  if (kind === 'home') graph.unshift({ '@type': 'WebSite', '@id': `${home}#site`, name: f.name, url: home, inLanguage: lang, publisher: { '@id': `${origin}/#org` } });
  if (kind === 'facts') {
    graph.push({
      '@type': 'FAQPage',
      inLanguage: lang,
      url: `${origin}${urlOf(lang === 'ko' ? '/facts' : '/en/facts', scope)}`,
      dateModified: FACTS_CHECKED,
      mainEntity: f.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    });
  }
  // `</`가 데이터 블록을 닫지 못하게
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

// 본문 전체를 <!--email_off-->로 감싼다: Cloudflare 이메일 가림(Scrape Shield 기본 켜짐)이 메일 주소를 '[email protected]' +
// 외부 decode 스크립트로 바꾸는데, 우리 CSP(default-src 'none')가 그 스크립트를 막아 처리방침 문의 메일이 안 보였다(12-13 실서버). Firebase에는 영향 없음
function layout({ page, title, description, body, ld, origin, scope = 'full', scriptSrc = '', extraCss = '', darkTheme = false }) {
  const u = UI[page.lang];
  const pair = PAGES.find((p) => p.path === page.pair);
  const ko = page.lang === 'ko' ? page : pair;
  const en = page.lang === 'en' ? page : pair;
  const navHtml = u.nav.map(([href, label]) => `<li><a href="${urlOf(href, scope)}"${href === page.path ? ' aria-current="page"' : ''}>${esc(label)}</a></li>`).join('');
  const otherLang = page.lang === 'ko' ? 'en' : 'ko';
  const scriptTags = (Array.isArray(scriptSrc) ? scriptSrc : scriptSrc ? [scriptSrc] : [])
    .filter(Boolean)
    .map((s) => `\n<script src="${esc(s)}" defer></script>`)
    .join('');
  const goodsLi =
    page.lang === 'ko' && MARPPLE_GOODS_PAGES.has(page.path)
      ? `<li><a href="${esc(MARPPLE_GOODS_URL)}" target="_blank" rel="noopener noreferrer">${esc(u.goods)}</a></li>`
      : '';
  return `<!doctype html>
<!-- generated(scripts/site.mjs) -->
<html lang="${page.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="no-referrer">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${page.index ? 'index, follow, max-image-preview:large' : 'noindex'}">
<link rel="canonical" href="${origin}${urlOf(page.path, scope)}">
<link rel="alternate" hreflang="ko" href="${origin}${urlOf(ko.path, scope)}">
<link rel="alternate" hreflang="en" href="${origin}${urlOf(en.path, scope)}">
<link rel="alternate" hreflang="x-default" href="${origin}${urlOf(ko.path, scope)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(FACTS[page.lang].name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${origin}${urlOf(page.path, scope)}">
<meta property="og:locale" content="${page.lang === 'ko' ? 'ko_KR' : 'en_US'}">
<meta property="og:image" content="${origin}${imgSrc('og', page.lang)}">
<meta property="og:image:alt" content="${esc(IMAGES.og[page.lang])}">
<meta property="og:image:width" content="${IMAGES.og.w}">
<meta property="og:image:height" content="${IMAGES.og.h}">
<meta property="og:image:type" content="image/jpeg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${origin}${imgSrc('og', page.lang)}">
<meta name="twitter:image:alt" content="${esc(IMAGES.og[page.lang])}">
<meta name="theme-color" content="${MIDS_WEB_COLORS.light.paper.hex}">${darkTheme ? `\n<meta name="theme-color" content="${MIDS_WEB_COLORS.dark.paper.hex}" media="(prefers-color-scheme: dark)">` : ''}
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icon.png" type="image/png" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${ld ? `<script type="application/ld+json">${ld}</script>\n` : ''}<style>${CSS}${extraCss}</style>${scriptTags}
</head>
<body>
<!--email_off-->
<a class="skip" href="#main">${esc(u.skip)}</a>
<header>
  <a class="home" href="${urlOf(page.lang === 'ko' ? '/' : '/en', scope)}">${esc(FACTS[page.lang].name)}</a>
  <nav aria-label="${esc(u.navLabel)}"><ul>${navHtml}<li><a href="${urlOf(pair.path, scope)}" hreflang="${otherLang}" lang="${otherLang}">${esc(u.other)}</a></li></ul></nav>
</header>
<main id="main">
${body}
</main>
<footer>
  <p>${esc(u.footer)} · <span class="mailtext">${CONTACT}</span></p>
  <ul>${u.nav.slice(1).map(([href, label]) => `<li><a href="${urlOf(href, scope)}">${esc(label)}</a></li>`).join('')}<li><a href="${p('/delete', page.lang, scope)}">${esc(u.delete)}</a></li>${goodsLi}</ul>
</footer>
<!--/email_off-->
</body>
</html>
`;
}

const fig = (key, lang, { caption = true, eager = false, link = false } = {}) => {
  const img = `<img src="${imgSrc(key, lang)}" width="${IMAGES[key].w}" height="${IMAGES[key].h}" alt="${esc(IMAGES[key][lang])}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
  return `<figure>${link ? `<a href="${imgSrc(key, lang)}" download>${img}</a>` : img}${caption ? `<figcaption>${esc(UI[lang].real)}${link ? ` · <a href="${imgSrc(key, lang)}" download>${esc(UI[lang].download)}</a>` : ''}</figcaption>` : ''}</figure>`;
};
const factsDl = (lang) => `<dl>${FACTS[lang].rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v === CONTACT ? `<span class="mailtext">${v}</span>` : esc(v)}</dd>`).join('')}</dl>`;
const p = (path, lang, scope = 'full') => urlOf(lang === 'ko' ? path : `/en${path === '/' ? '' : path}`, scope);

/** 테스터 + 15초 체험 2-CTA 쌍: Primary(.btn) = TESTER_JOIN_URL 또는 /recruit/, Secondary(.btn-sub) = /try/ */
const joinCtaPair = (u, ctaUrl, tryUrl, external = false, cls = 'actions') =>
  `<div class="${cls}"><a class="btn" href="${esc(ctaUrl)}"${external ? ' rel="noopener"' : ''}>${esc(u.btn)}</a><a class="btn-sub" href="${esc(tryUrl)}">${esc(u.tryBtn)}</a></div>`;

/** 홈 #mungsil-world 뭉실단 세계관 크로스 링크 섹션(KO/EN 대칭 · EN 마플샵 0건 격리 · R11 무쿠키 고정 UTM) */
function renderMungsilWorldHome(lang, scope) {
  const recruitHref = p('/recruit', lang, scope);
  if (lang === 'en') {
    return `<section id="mungsil-world" aria-labelledby="mungsil-world-h" class="home-sec mungsil-world">
<p class="sec-kicker">Beyond the Hanok Veranda</p>
<h2 id="mungsil-world-h">Five friends who share the world of Mongmangi</h2>
<p class="sec-lead">By day, four Mungsildan companions visit Mongmangi on the hanok veranda to share warm tea and snacks. Outside the app, the same world continues through music, short stories, and interactive previews.</p>
<ul class="cast-strip" aria-label="Five Mungsildan friends">
<li><strong>Mongmangi</strong><span>A small drop of ink on hanji paper with a brush tail.</span></li>
<li><strong>Poksom</strong><span>A cream plush rabbit with a folded left ear who shares warm yuja tea.</span></li>
<li><strong>Jolgu</strong><span>A sleepy caramel-eared puppy who keeps the veranda unhurried.</span></li>
<li><strong>Ppogwin</strong><span>A neat baby penguin who watches over the tangerine basket and snacks.</span></li>
<li><strong>Dotolryeong</strong><span>A tiny ghost in a knit acorn cap who quietly lends a warm spot.</span></li>
</ul>
<ul class="world-cards">
<li data-reveal><div><span class="card-tag">Music and Shorts</span><h3>YouTube @mungsildan</h3><p>Listen to quiet attic piano and acoustic sessions alongside short everyday clips featuring the Mungsildan friends.</p></div><a class="card-link" href="${esc(MUNGSIL_YT_URL_EN)}" target="_blank" rel="noopener noreferrer">Open YouTube channel</a></li>
<li data-reveal><div><span class="card-tag">Web Preview · EXP01</span><h3>Find your Mungsildan companion</h3><p>Answer five short questions to meet your matching Mungsildan friend and save a 9:16 keepsake card with no sign-up required.</p></div><a class="card-link" href="${esc(MUNGSIL_EXP01_URL_EN)}" target="_blank" rel="noopener noreferrer">Open EXP01 preview</a></li>
<li data-reveal><div><span class="card-tag">15-Second Web Preview</span><h3>Try grinding ink right here</h3><p>Grind ink on the inkstone, write one quiet word, and save a 9:16 hanji postcard directly in your browser before installing.</p></div><a class="card-link" href="${p('/try', 'en', scope)}">Try the 15-second preview</a></li>
</ul>
<p class="world-note">This site uses no cookies or tracking scripts when you open an external link. Want to join testing? <a href="${recruitHref}">Read the 14-day closed test guide</a></p>
</section>`;
  }
  return `<section id="mungsil-world" aria-labelledby="mungsil-world-h" class="home-sec mungsil-world">
<p class="sec-kicker">한옥 마루 밖 뭉실단 세계관</p>
<h2 id="mungsil-world-h">몽망이와 한옥 마루를 함께 채우는 다섯 친구</h2>
<p class="sec-lead">낮의 한옥 마루에는 먹 덩어리 몽망이 곁으로 뭉실단 친구들이 찾아와 차와 다과를 나눠요. 앱 밖에서도 음악과 짧은 이야기, 작은 소품으로 같은 세계를 이어가고 있어요.</p>
<ul class="cast-strip" aria-label="뭉실단 다섯 친구 소개">
<li><strong>몽망이</strong><span>한지 위 먹 한 방울. 붓 꼬리로 오늘의 한 마디에 답해요.</span></li>
<li><strong>폭솜</strong><span>정면 왼쪽 귀가 접힌 크림 토끼. 유자차와 다정한 인사를 나눠요.</span></li>
<li><strong>졸구</strong><span>카라멜 귀를 덮고 쉬는 강아지. 느긋한 호흡으로 마루를 지켜요.</span></li>
<li><strong>뽀귄</strong><span>단정한 하트 얼굴 아기 펭귄. 귤 바구니와 다과 자리를 살피고 챙겨요.</span></li>
<li><strong>도톨령</strong><span>밤색 뜨개 도토리 모자를 쓴 꼬마 유령. 조용히 곁을 비춰 줘요.</span></li>
</ul>
<ul class="world-cards">
<li data-reveal><div><span class="card-tag">음악과 짧은 이야기</span><h3>유튜브 @mungsildan</h3><p>다락방 피아노와 어쿠스틱 연주, 다섯 친구의 짧은 일상 영상을 올려요. 작업하거나 쉴 때 틀어 두기 좋아요.</p></div><a class="card-link" href="${esc(MUNGSIL_YT_URL_KO)}" target="_blank" rel="noopener noreferrer">유튜브 채널 열기</a></li>
<li data-reveal><div><span class="card-tag">웹 체험 · EXP01</span><h3>나와 닮은 뭉실단 친구 찾기</h3><p>다섯 질문에 답하면 나와 어울리는 뭉실단 친구와 9:16 부적 카드를 바로 받아 볼 수 있어요. 가입 없이 바로 열려요.</p></div><a class="card-link" href="${esc(MUNGSIL_EXP01_URL_KO)}" target="_blank" rel="noopener noreferrer">EXP01 체험 열기</a></li>
<li data-reveal><div><span class="card-tag">실물 소품 · 22종</span><h3>뭉실단 공식 마플샵</h3><p>아크릴 키링과 스티커, 탁상 캘린더와 노트까지 뭉실단 친구들을 담은 실물 소품 22종을 모아 두었어요.</p></div><a class="card-link" href="${esc(MUNGSIL_MARPPLE_WORLD_URL)}" target="_blank" rel="noopener noreferrer">공식 굿즈 둘러보기</a></li>
</ul>
<p class="world-note">외부 채널로 이동할 때도 이 페이지는 쿠키나 추적 스크립트를 쓰지 않아요. 테스트에 참여하려면 <a href="${recruitHref}">14일 비공개 테스트 안내 보기</a></p>
</section>`;
}

/**
 * 첫 화면(개편 3단계): 움직이는 k0-tail 무대(폴백 face.jpg 즉시 로드) · 제목 · 한 줄 · 부제 · 2-CTA(/recruit/ + /try/) + 조건 한 줄
 * → 하루 3단계(+ 아침 꿈 카드) → 개인정보 3줄 → 하지 않는 것 → 짧은 FAQ → 뭉실단 세계관(#mungsil-world) → 끝(2-CTA 한 번 더, 메일, 지금 상태).
 * 모든 문장은 FACTS·UI에서 온다(새 사실 0). 개인정보 3줄은 privacyNow의 0·3·4번 — 손글씨(ML Kit) 문장은 1.0이 키보드라 홈에 올리지 않는다.
 */
function home(lang, scope = 'full', testerJoinUrl = '') {
  const f = FACTS[lang];
  const u = UI[lang];
  const ctaUrl = testerJoinUrl || p('/recruit', lang, scope);
  const tryUrl = p('/try', lang, scope);
  const ctaExternal = Boolean(testerJoinUrl);
  const sentences = f.day.map((d) => d.split(/(?<=[.])\s+/));
  // 내가 하는 일 → 기다림 → 돌아오는 것
  const steps = [
    [sentences[0][0], sentences[1][0]],
    [sentences[1][1], sentences[2][0]],
    [sentences[2][1], f.morning],
  ];
  const faqPick = [1, 2, 3, 6].map((i) => f.faq[i]);
  const line = (t) => `<li>${esc(t)}</li>`;
  const heroImg = `<img src="${imgSrc('face', lang)}" width="${IMAGES.face.w}" height="${IMAGES.face.h}" alt="${esc(IMAGES.face[lang])}" decoding="async" fetchpriority="high">`;
  return `<section id="top" aria-labelledby="top-h" class="hero hero-home">
<div class="hero-visual">
<figure class="hero-stage" data-mongmangi data-lang="${lang}" data-label="${esc(u.mongLabel)}" role="button" tabindex="0" aria-label="${esc(u.mongLabel)}">${heroImg}<span class="hero-ink-ripple" aria-hidden="true"></span></figure>
<p id="hero-greeting" class="hero-greeting" role="status" aria-live="polite" data-visible="0"></p>
</div>
<div class="hero-copy">
<h1 id="top-h">${esc(f.name)}</h1>
<p class="tagline">${esc(f.tagline)}</p>
<p class="hero-lead">${esc(f.lead)}</p>
${joinCtaPair(u, ctaUrl, tryUrl, ctaExternal, 'hero-actions')}
<p class="cond">${esc(u.cond)}</p>
<p class="ios-alt"><a href="${p('/recruit', lang, scope)}#steps">${esc(u.iosAlt)}</a></p>
</div>
</section>
<section id="how" aria-labelledby="how-h" class="home-sec"><h2 id="how-h">${esc(u.how)}</h2>
<ol class="steps steps-cards" data-reveal>${steps.map((st, i) => `<li><strong>${esc(u.steps[i])}</strong> ${esc(st.join(' '))}</li>`).join('')}</ol>
<div class="ire-frame" data-reveal>${fig('ire', lang)}</div>
</section>
<section id="privacy" aria-labelledby="privacy-h" class="home-sec"><h2 id="privacy-h">${esc(u.privacyH)}</h2>
<ul class="trust-grid" data-reveal>${[0, 3, 4].map((i) => line(f.privacyNow[i])).join('')}</ul>
<p><a href="${p('/privacy', lang, scope)}">${esc(u.privacyMore)}</a></p></section>
<section id="not" aria-labelledby="not-h" class="home-sec"><h2 id="not-h">${esc(u.notH)}</h2>
<ul class="not-grid" data-reveal>${f.not.map(line).join('')}</ul></section>
<section id="faq" aria-labelledby="faq-h" class="home-sec"><h2 id="faq-h">${esc(u.faqH)}</h2>
<div class="faq-list">${faqPick.map(([q, a]) => `<div class="faq-item" data-reveal><h3>${esc(q)}</h3>\n<p>${esc(a)}</p></div>`).join('\n')}</div>
<p><a href="${p('/facts', lang, scope)}#faq">${esc(u.faqMore)}</a></p></section>
${renderMungsilWorldHome(lang, scope)}
<section id="join" aria-labelledby="join-h" class="join-panel" data-reveal><h2 id="join-h">${esc(u.testerH)}</h2>
<p class="join-lead">${esc(u.winter)}. ${esc(u.winterBody)}</p>
<p>${esc(u.tester[0])}</p>
<p>${esc(u.tester[1])}</p>
${joinCtaPair(u, ctaUrl, tryUrl, ctaExternal, 'actions')}
<p>${esc(u.testerBtn)}</p>
<p class="mail">${CONTACT}</p>
<p class="note">${esc(u.iphone)}</p>
<ul class="links"><li><a href="${p('/facts', lang, scope)}">${esc(u.factsH)}</a></li><li><a href="${p('/press', lang, scope)}">${esc(u.pressH)}</a></li><li><a href="${p('/privacy', lang, scope)}">${esc(u.nav[3][1])}</a></li><li><a href="${p('/delete', lang, scope)}">${esc(u.delete)}</a></li></ul></section>`;
}

function facts(lang, mode, scope = 'full') {
  const f = FACTS[lang];
  const u = UI[lang];
  return `<h1>${esc(u.factsH)}</h1>
<p class="note">${esc(u.checked)}: <time datetime="${FACTS_CHECKED}">${FACTS_CHECKED}</time></p>
<section aria-labelledby="what"><h2 id="what">${esc(u.what)}</h2><p class="tagline">${esc(f.tagline)}</p><p>${esc(f.summary)}</p></section>
<section aria-labelledby="how"><h2 id="how">${esc(u.how)}</h2><ol>${f.day.map((d) => `<li>${esc(d)}</li>`).join('')}</ol><p>${esc(u.howNote)}</p></section>
<section aria-labelledby="basics"><h2 id="basics">${esc(u.basics)}</h2>${factsDl(lang)}</section>
<section aria-labelledby="privacy"><h2 id="privacy">${esc(u.privacyH)}</h2>
<h3>${esc(u.privacyNowH)}</h3><ul>${f.privacyNow.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
<h3>${esc(u.privacyPlanH)}</h3><ul>${f.privacyPlan.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
<p><a href="${p('/privacy', lang, scope)}">${esc(mode === 'launch' ? u.privacyMoreLaunch : u.privacyMore)}</a></p></section>
<section aria-labelledby="not"><h2 id="not">${esc(u.notH)}</h2><ul>${f.not.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></section>
<section aria-labelledby="faq"><h2 id="faq">${esc(u.faqH)}</h2>${f.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}</section>
<p class="note">${esc(u.source)}</p>`;
}

function press(lang, scope = 'full') {
  const f = FACTS[lang];
  const u = UI[lang];
  return `<h1>${esc(u.pressH)}</h1>
<p>${esc(u.pressLead)}</p>
<p class="tagline">${esc(f.tagline)}</p>
<p>${esc(f.summary)}</p>
<section aria-labelledby="basics"><h2 id="basics">${esc(u.basics)}</h2>${factsDl(lang)}<p><a href="${p('/facts', lang, scope)}">${esc(u.factsH)}</a></p></section>
<section aria-labelledby="shots"><h2 id="shots">${esc(u.shots)}</h2><p class="note">${esc(u.shotsNote)}</p>
<div class="shots">${['face', 'ire'].map((k) => fig(k, lang, { link: true })).join('')}</div></section>
<section aria-labelledby="logo"><h2 id="logo">${esc(u.logoH)}</h2><p class="box">${esc(u.logoBody)}</p></section>
<section aria-labelledby="video"><h2 id="video">${esc(u.videoH)}</h2><p class="box">${esc(u.videoBody)}</p></section>
<section aria-labelledby="maker"><h2 id="maker">${esc(u.makerH)}</h2><p>${esc(u.makerBody)}</p></section>
<section aria-labelledby="contact"><h2 id="contact">${esc(u.contactH)}</h2><p>${esc(u.contactBody)}</p><p class="mail">${CONTACT}</p></section>`;
}

/** 페이지만 모드(SITE_SCOPE=pages) 정적 데이터·계정 삭제 안내(스크립트 0 · 이메일 가림 해제 · KO/EN 대칭) */
function deleteGuide(lang, scope = 'pages') {
  const privacyHref = p('/privacy', lang, scope);
  if (lang === 'en') {
    return {
      title: 'Delete your data and account',
      description: 'How to delete on-device Mongmangi data and closed-test or launch-alert email addresses.',
      body: `<h1>Delete your data and account</h1>
<p><strong>Mongmangi</strong> does not require sign-in in the closed test build and keeps your progress quietly on your device.</p>
<section aria-labelledby="del-device"><h2 id="del-device">Current closed test build</h2>
<p>The closed test build does not create an account or send game data to a server. One quiet word typed each day is not stored, and all local data on your device (name, ink, strokes, daytime study records, and dream cards) is <strong>removed immediately when you uninstall the app</strong> or clear app storage in device settings.</p></section>
<section aria-labelledby="del-email"><h2 id="del-email">Delete test sign-up or launch alert email</h2>
<p>Email addresses submitted for closed testing or launch alerts are used only to register and contact testers, and are deleted automatically 30 days after the official launch. To delete yours earlier, send a request to the address below and we will remove it within 7 business days.</p>
<p class="mail">${CONTACT}</p></section>
<section aria-labelledby="del-cloud"><h2 id="del-cloud">After launch, if cloud backup is enabled</h2>
<p>Once cloud backup or link sharing is available and turned on, you can delete server data right away inside the app (<strong>Studio Notebook → Delete what’s kept on the server</strong>) or from the web deletion form hosted at this URL without the app. Backup copies are cleared within 7 days.</p>
<p><a href="${privacyHref}">Test Build Privacy Policy</a></p></section>`,
    };
  }
  return {
    title: '데이터 및 계정 삭제 안내',
    description: '몽망이 키우기 앱의 기기 안 기록과 테스트 신청·출시 알림 이메일 삭제 방법을 안내해요.',
    body: `<h1>데이터 및 계정 삭제 안내</h1>
<p><strong>몽망이 키우기</strong> 테스트 빌드는 별도 가입이나 계정을 만들지 않고 기기 안에서 조용히 기록을 보관해요.</p>
<section aria-labelledby="del-device"><h2 id="del-device">지금(비공개 테스트 빌드)</h2>
<p>이 테스트 빌드는 계정을 만들지 않고 게임 기록을 서버로 보내지 않아요. 날마다 적는 한 마디 글자는 저장되지 않으며, 기기 안의 기록(몽망이 이름·먹·획·낮 서실 기록·꿈 카드)은 <strong>앱을 지우면 즉시 모두 삭제</strong>돼요.</p></section>
<section aria-labelledby="del-email"><h2 id="del-email">테스트 신청 및 출시 알림 이메일 지우기</h2>
<p>테스트 신청이나 출시 알림으로 남긴 이메일 주소는 테스터 등록과 연락에만 쓰고, 별도로 요청하지 않아도 정식 출시 30일 뒤 자동으로 파기돼요. 그 전에 먼저 지우고 싶으시면 아래 주소로 요청해 주세요. 확인 후 영업일 기준 7일 안에 지우고 안내해 드려요.</p>
<p class="mail">${CONTACT}</p></section>
<section aria-labelledby="del-cloud"><h2 id="del-cloud">정식 출시 후 클라우드 보관 기능을 켠 경우</h2>
<p>정식 출시 이후 ‘맡겨 두기’나 ‘링크로 공유’를 켠 경우에는 앱 안 <strong>공방 노트 → 서버에 맡긴 것 지우기</strong>에서 즉시 삭제할 수 있고, 앱이 없을 때를 위한 웹 삭제 폼이 바로 이 주소에서 열려요. 서버 백업 사본은 최대 7일 안에 사라져요.</p>
<p><a href="${privacyHref}">테스트 빌드 개인정보처리방침</a></p></section>`,
  };
}

/** 출시 전 모드 /privacy 제목(llms.txt 링크 글) — 테스터판 H1과 같은 뜻 */
export const TESTER_TITLE = { ko: '테스트 빌드 개인정보처리방침', en: 'Test build privacy policy' };

/**
 * 테스터판 보호책임자 칸(README W7, DECISIONS PM 11-25: 값은 저장소에 두지 않고 게시 직전 오너가 채운다).
 * 배포 환경 변수 PRIVACY_OFFICER가 있으면 이 칸만 그 값으로 바꾼다. 없으면 칸이 그대로 렌더되어 ⑦ 검사가 빌드를 멈춘다.
 */
export const OFFICER_SLOT_RE = /\[(?:성명 또는 상호 — 오너 기입|Name or business name — owner to fill)\]/g;
/**
 * 정본 17절 보호책임자 칸(PM 11-25 R5: 출시 모드도 같은 PRIVACY_OFFICER로 채운다). 정본은 칸 글자가 운영자 실명 칸
 * (`[Operator — owner to fill]` — 머리·10행에도 쓰임)과 같아서 **17절 표의 보호책임자 행만** 골라 바꾼다.
 * 정본 칸이 테스터판과 같은 문구(OFFICER_SLOT_RE)로 바뀌면 그쪽으로도 채워진다.
 */
export const CANON_OFFICER_ROW_RE = /^(\| (?:성명(?:\(또는 상호\))?|Privacy officer) \| )\[(?:운영자 기입|Operator — owner to fill)\]( \|)\s*$/gm;
/**
 * 테스터판 시행일 칸(PM 12-12: 시행일 = 게시일). 배포 환경 변수 POLICY_EFFECTIVE_DATE(YYYY-MM-DD)가 있으면 ko·en 날짜 표기로 채운다.
 * 없으면 칸이 그대로 렌더되어 ⑦ 검사가 빌드를 멈춘다 — 게시일을 정하기 전에는 배포할 수 없다(보호책임자 칸과 같은 방식).
 */
export const EFFECTIVE_SLOT_RE = /\[(?:게시일 — 오너 기입|Posting date — owner to fill)\]/g;
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** 'YYYY-MM-DD' → { ko: '2026년 12월 14일', en: 'December 14, 2026' } (검사는 build.mjs readInjected) */
export const effectiveLabels = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { ko: `${y}년 ${m}월 ${d}일`, en: `${EN_MONTHS[m - 1]} ${d}, ${y}` };
};
export const fillEffective = (md, label) => (label ? md.replace(EFFECTIVE_SLOT_RE, () => label) : md);
/** 보호책임자 칸이 남아 있는가(채울 자리가 있는가) */
export const hasOfficerSlot = (md) => new RegExp(OFFICER_SLOT_RE.source).test(md) || new RegExp(CANON_OFFICER_ROW_RE.source, 'm').test(md);
export const fillOfficer = (md, officer) => (officer ? md.replace(OFFICER_SLOT_RE, () => officer).replace(CANON_OFFICER_ROW_RE, (_, a, b) => `${a}${officer}${b}`) : md);

/** 처리방침 렌더(출시 모드 = 정본 전체에서 체크리스트 상자 제외, 출시 전 모드 = 테스터판). 내부 메모 검사는 build.mjs ⑦이 렌더 HTML에서 */
function privacy(lang, md) {
  // 정본의 H1은 맨 위에 따로 두고(제목 → 안내 → 목차 → 본문 순서), 목차는 H2만
  const src = stripInternal(md);
  const h1 = /^#\s+(.*)$/m.exec(src)?.[1] ?? '';
  const { html, headings } = markdownToHtml(src.replace(/^#\s+.*$/m, ''), { tableLabel: lang === 'en' ? 'Table' : '표' });
  const u = UI[lang];
  const toc = headings.filter((h) => h.level === 2);
  return {
    title: h1,
    body: `<h1>${esc(h1)}</h1>
<nav aria-label="${esc(u.toc)}"><h2>${esc(u.toc)}</h2><ol class="toc">${toc.map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}</ol></nav>
<article>
${html}
</article>`,
  };
}

/**
 * 생성 페이지 전부. @returns {Record<string,string>} public/ 상대 경로 → 내용
 * @param {{ origin: string, privacyMd: { ko: string, en: string, tester: { ko: string, en: string } }, mode?: 'prelaunch'|'launch', scope?: 'full'|'pages' }} o
 */
export function renderSite({ origin, privacyMd, mode = 'prelaunch', scope = 'full', testerJoinUrl = '', heroScript = '' }) {
  if (!MODES.includes(mode)) throw new Error(`SITE_MODE는 ${MODES.join('·')} 중 하나`);
  if (!SCOPES.includes(scope)) throw new Error(`SITE_SCOPE는 ${SCOPES.join('·')} 중 하나`);
  if (scope === 'pages' && mode === 'launch') throw new Error('SITE_SCOPE=pages는 출시 전 전용이다(SITE_MODE=launch와 함께 쓸 수 없다)');
  const out = {};
  for (const page of pagesOf(scope).filter((pg) => !pg.handwritten)) {
    const lang = page.lang;
    const f = FACTS[lang];
    const u = UI[lang];
    let title;
    let description;
    let body;
    let ld = null;
    let scriptSrc = '';
    let extraCss = '';
    let darkTheme = false;
    if (page.notFound) {
      title = `페이지를 찾을 수 없어요 · ${f.name}`;
      description = '페이지를 찾을 수 없어요';
      body = `<h1>페이지를 찾을 수 없어요</h1>
<p>주소가 바뀌었거나 아직 없는 페이지예요. <a href="/">처음으로 돌아가기</a></p>
<p lang="en">Page not found. <a href="${urlOf('/en', scope)}">Go to the English home</a></p>`;
    } else if (page.path.endsWith('/facts')) {
      title = `${u.factsH} · ${f.name}`;
      description = u.descFacts;
      body = facts(lang, mode, scope);
      ld = jsonLd('facts', lang, origin, scope);
    } else if (page.path.endsWith('/press')) {
      title = `${u.pressH} · ${f.name}`;
      description = `${f.tagline} ${u.pressLead}`;
      body = press(lang, scope);
      ld = jsonLd('press', lang, origin, scope);
    } else if (page.path.endsWith('/recruit')) {
      title = `${RECRUIT_META[lang].title} · ${f.name}`;
      description = RECRUIT_META[lang].description;
      body = renderRecruitBody({ lang, scope, facts: f, ui: u, contact: CONTACT, fig, pathOf: p });
      ld = jsonLd('recruit', lang, origin, scope);
      scriptSrc = ['/js/recruit-utm.js', '/js/recruit-inapp.js', '/js/hero-staging.js'];
      extraCss = RECRUIT_CSS;
      darkTheme = true;
    } else if (page.path.endsWith('/try')) {
      title = `${TRY_META[lang].title} · ${f.name}`;
      description = TRY_META[lang].description;
      body = renderTryBody({ lang, scope, ui: u, pathOf: p });
      ld = jsonLd('try', lang, origin, scope);
      scriptSrc = '/js/try-preview.js';
      extraCss = TRY_CSS;
    } else if (page.deletePage) {
      const d = deleteGuide(lang, scope);
      title = `${d.title} · ${f.name}`;
      description = d.description;
      body = d.body;
      ld = jsonLd('delete', lang, origin, scope);
    } else if (page.path.endsWith('/privacy')) {
      const md = mode === 'launch' ? privacyMd[lang] : privacyMd.tester?.[lang];
      if (typeof md !== 'string') throw new Error(`${mode === 'launch' ? '처리방침 정본' : '테스터판 방침'}(${lang})이 없다`);
      const r = privacy(lang, md);
      title = `${r.title} · ${f.name}`;
      // L3: 제목 복사본이 아니라 무엇을 담았는지 알려 주는 설명문(검색·공유 미리보기)
      description = mode === 'launch' ? u.descPrivacyLaunch : u.descPrivacy;
      body = r.body;
    } else {
      title = `${f.name} · ${f.tagline}`;
      description = u.descHome;
      body = home(lang, scope, testerJoinUrl);
      ld = jsonLd('home', lang, origin, scope);
      scriptSrc = [heroScript, '/js/recruit-utm.js', '/js/hero-staging.js'].filter(Boolean);
      extraCss = HOME_CSS;
      darkTheme = true;
    }
    out[page.file] = layout({ page, title, description, body, ld, origin, scope, scriptSrc, extraCss, darkTheme });
  }
  out['sitemap.xml'] = sitemap(origin, scope);
  out['llms.txt'] = llms(origin, mode, scope);
  return out;
}


export function sitemap(origin, scope = 'full') {
  const urls = pagesOf(scope).filter((pg) => pg.index)
    .map((pg) => {
      const pair = PAGES.find((q) => q.path === pg.pair);
      const alt = pair
        ? [pg, pair].map((q) => `\n    <xhtml:link rel="alternate" hreflang="${q.lang}" href="${origin}${urlOf(q.path, scope)}"/>`).join('')
        : '';
      return `  <url>\n    <loc>${origin}${urlOf(pg.path, scope)}</loc>\n    <lastmod>${FACTS_CHECKED}</lastmod>${alt}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}

/**
 * llms.txt(llmstxt.org 형식): H1 · `>` 요약 · 제목 없는 본문(사실 목록) · H2마다 링크 목록만(리뷰 L6)
 */
export function llms(origin, mode = 'prelaunch', scope = 'full') {
  const ko = FACTS.ko;
  const en = FACTS.en;
  const list = (rows) => rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
  const pv = mode === 'launch' ? ['Privacy Policy', '개인정보처리방침'] : [TESTER_TITLE.en, TESTER_TITLE.ko];
  return `# ${ko.name} (${en.name})

> ${en.summary} Korean title: ${ko.name}. ${en.tagline}

${ko.summary}

Facts in English:

${list(en.rows)}
- Not in the app: ${en.not.join('; ')}
- Last checked: ${FACTS_CHECKED}

한국어 사실:

${list(ko.rows)}
- 하지 않는 것: ${ko.not.join(', ')}
- 마지막 확인: ${FACTS_CHECKED}

## Pages

- [Facts](${origin}${urlOf('/en/facts', scope)}): what it is, how a day goes, basics, privacy, FAQ
- [사실](${origin}${urlOf('/facts', scope)}): 한국어 사실 페이지와 자주 묻는 질문
- [Press kit](${origin}${urlOf('/en/press', scope)}): one-line description, facts, actual screenshots, contact
- [프레스킷](${origin}${urlOf('/press', scope)}): 한국어 프레스킷
- [${pv[0]}](${origin}${urlOf('/en/privacy', scope)}): ${mode === 'launch' ? 'privacy policy for the app' : 'privacy policy for the Android closed test build and test sign-up email'}
- [${pv[1]}](${origin}${urlOf('/privacy', scope)}): ${mode === 'launch' ? '앱 개인정보처리방침' : 'Android 비공개 테스트 빌드와 테스트 신청 메일의 개인정보처리방침'}
- [Tester recruitment](${origin}${urlOf('/en/recruit', scope)}): how to join the Android closed test, requirements, and privacy notice
- [테스터 모집](${origin}${urlOf('/recruit', scope)}): Android 비공개 테스트 참여 안내, 신청 링크, 구글 그룹과 개인정보 안내
- [15-second ink preview](${origin}${urlOf('/en/try', scope)}): interactive browser preview and 9:16 hanji dream postcard generator
- [15초 한지 꿈 엽서 체험](${origin}${urlOf('/try', scope)}): 브라우저 안에서 즐기는 15초 체험과 9:16 한지 꿈 엽서 생성기
- [Delete your data](${origin}${urlOf('/en/delete', scope)}): how to delete on-device data, test emails, or server records
- [데이터 삭제 안내](${origin}${urlOf('/delete', scope)}): 기기 안 기록·테스트 이메일·서버 보관 기록 삭제 안내

## Optional

- [Home](${origin}${urlOf('/en', scope)}): pre-launch page and closed test information
- [첫 화면](${origin}${urlOf('/', scope)}): 출시 전 안내와 테스트 신청 방법
`;
}

/** 처리방침 정본(출시 모드)과 빌드 2 테스터판(출시 전 모드). officer = PRIVACY_OFFICER(두 방침의 보호책임자 칸만 채움) */
export const readPrivacy = (docsDir, { officer = '', effective = null } = {}) => ({
  ko: fillOfficer(readFileSync(`${docsDir}/privacy-policy.ko.md`, 'utf8'), officer),
  en: fillOfficer(readFileSync(`${docsDir}/privacy-policy.en.md`, 'utf8'), officer),
  tester: {
    ko: fillEffective(fillOfficer(readFileSync(`${docsDir}/privacy-policy-tester.ko.md`, 'utf8'), officer), effective?.ko),
    en: fillEffective(fillOfficer(readFileSync(`${docsDir}/privacy-policy-tester.en.md`, 'utf8'), officer), effective?.en),
  },
});
