// 테스터 모집 페이지(/recruit · /en/recruit).
// 근거: docs/marketing/tester-recruit/(wave-2026-12-17.md · posts.md · tester-guide.md · README.md)와
//       docs/team/owner-todo.md(12-13 그룹 생성 · 12-17 권한 수정 완료 · 12-17 hello@ 도착 확인).
// 규칙: 자리 표시({…}, […]) 0, 지어낸 링크 0, 느낌표·이모지 0, 날짜·계절 약속 0, 보상·리뷰 요청 0.

import { MIDS_WEB_COLORS, MIDS_WEB_DARK_ROOT_DECLS, MIDS_WEB_MOTION } from './mids-web-tokens.mjs';

/** 확인된 신청 폼 A(미리 채운 링크 src=recruit, wave-2026-12-17.md) */
export const RECRUIT_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLScl2Pio5wLuuKrSMGOD3Ep1wBbqC0d-xpmB59CKWKH5AT9B1A/viewform?usp=pp_url&entry.1933707440=recruit';

/** 확인된 Google 그룹 가입 링크(mongmangi-testers, 12-17 권한 수정 완료) */
export const RECRUIT_GROUP_URL = 'https://groups.google.com/g/mongmangi-testers';

/** /recruit · /en/recruit에서만 허용하는 확인된 외부 주소 목록 */
export const RECRUIT_EXTERNAL_URLS = [RECRUIT_FORM_URL, RECRUIT_GROUP_URL];

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const RECRUIT_META = {
  ko: {
    title: 'Android 비공개 테스트 테스터 모집',
    description: '몽망이 키우기 Android 비공개 테스트 테스터를 모집해요. 하루 1분, 14일 동안 앱을 지우지 않고 함께해 주실 분을 찾고 있어요.',
    navLabel: '테스터 모집',
  },
  en: {
    title: 'Android Closed Test Recruitment',
    description: 'Join the Android closed test for Mongmangi. Keep the app installed for 14 days and spend a minute a day with a drop of ink on paper.',
    navLabel: 'Testers',
  },
};

export const RECRUIT_CSS = [
  '.recruit-inapp{background:var(--card);border:1.5px solid var(--seal);border-radius:1rem;padding:1.125rem 1.25rem;margin:0 0 1rem;box-shadow:0 10px 28px rgba(43,34,25,.045)}',
  '.recruit-inapp[hidden]{display:none}',
  '.recruit-inapp strong{display:block;color:var(--ink);font-size:1rem;margin:0 0 .375rem}',
  '.recruit-inapp p{margin:0 0 .875rem;font-size:.9375rem;color:var(--soft)}',
  '.recruit-timeline{list-style:none;padding:0;margin:.75rem 0 1rem;display:grid;grid-template-columns:minmax(0,1fr);gap:.75rem}',
  '.recruit-timeline li{background:var(--card);border:0;border-radius:.875rem;padding:.875rem 1rem;font-size:.9375rem;color:var(--ink);box-shadow:0 1px 0 rgba(43,34,25,.04),0 8px 22px rgba(43,34,25,.035)}',
  '.recruit-timeline .step-num{display:inline-block;font-size:.8125rem;font-weight:700;letter-spacing:.08em;color:var(--seal);margin-right:.5rem}',
  '.recruit-world{padding-top:1.75rem;margin-top:2.25rem;border-top:1px solid var(--line)}',
  '.recruit-world .sec-kicker{font-size:.8125rem;font-weight:700;letter-spacing:.08em;color:var(--seal);margin:0 0 .375rem}',
  '.recruit-world h2{margin:0 0 .625rem}',
  '.recruit-world .sec-lead{margin:0 0 1.25rem;color:var(--soft)}',
  '.recruit-world .cast-strip{list-style:none;padding:0;margin:0 0 1.25rem;display:grid;grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr));gap:.75rem}',
  '.recruit-world .cast-strip li{background:var(--card);border:0;border-radius:.875rem;padding:.875rem 1rem;box-shadow:0 1px 0 rgba(43,34,25,.04),0 8px 22px rgba(43,34,25,.035)}',
  '.recruit-world .cast-strip strong{display:block;font-size:1rem;color:var(--ink);margin-bottom:.25rem}',
  '.recruit-world .cast-strip span{display:block;font-size:.875rem;line-height:1.5;color:var(--soft)}',
  '.world-links{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:.75rem}',
  '.world-links a{display:inline-flex;align-items:center;justify-content:center;min-height:3rem;min-width:3rem;padding:.5rem 1.25rem;border:1.5px solid var(--ink);border-radius:3rem;background:var(--card);color:var(--ink);font-weight:700;font-size:.9375rem;text-decoration:none;text-align:center}',
  '.world-links a:hover{background:var(--paper-deep)}',
  '.world-links a:focus-visible,.recruit-copy-btn:focus-visible{outline:3px solid var(--focus);outline-offset:3px}',
  '.recruit-share-bar{margin:.875rem 0 0;display:flex;flex-direction:column;align-items:flex-start;gap:.5rem}',
  '.recruit-copy-btn{appearance:none;font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:3rem;min-width:3rem;padding:.5rem 1.25rem;border:1.5px solid var(--ui-border);border-radius:3rem;background:var(--card);color:var(--ink);font-weight:700;font-size:.9375rem;cursor:pointer;max-width:100%}',
  '.recruit-copy-btn:hover{border-color:var(--ink);background:var(--paper-deep)}',
  '.recruit-copy-btn[data-copied="1"]{border-color:var(--seal)}',
  '.copy-icon{flex:0 0 auto;display:block}',
  '.copy-check-path{stroke:var(--seal);stroke-dasharray:24;stroke-dashoffset:24;opacity:0}',
  '.recruit-copy-btn[data-copied="1"] .copy-icon-doc,.recruit-copy-btn[data-copied="1"] .copy-icon-back{opacity:0}',
  '.recruit-copy-btn[data-copied="1"] .copy-check-path{stroke-dashoffset:0;opacity:1}',
  '.recruit-toast{display:inline-flex;align-items:center;min-height:3.375rem;padding:.375rem .875rem;border-radius:.75rem;background:var(--ink);color:var(--paper);font-size:.875rem;line-height:1.45;opacity:0;transform:translateY(8px) scale(.96);pointer-events:none}',
  '.recruit-toast[data-state="visible"],.recruit-toast[data-state="manual"]{opacity:1;transform:none}',
  '.recruit-copy-manual{margin:.25rem 0 0;padding:.625rem .875rem;background:var(--card);border:1.5px solid var(--ui-border);border-radius:.625rem;max-width:100%}',
  '.recruit-copy-manual[hidden]{display:none}',
  '.recruit-copy-manual code{display:block;color:var(--ink);user-select:all;-webkit-user-select:all;overflow-wrap:anywhere}',
  '@media(max-width:39.99rem){header{flex-wrap:nowrap;gap:.75rem;padding-top:.25rem;padding-bottom:.25rem}header .home{flex:0 0 auto;min-height:3rem;min-width:3rem;white-space:nowrap}header nav{flex:1 1 auto;min-width:0;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent);padding-block:.25rem}header nav::-webkit-scrollbar{display:none}header nav ul{flex-wrap:nowrap;gap:.75rem;font-size:.875rem;width:max-content;padding-right:2rem}header nav a{min-height:3rem;min-width:3rem;padding:.25rem .45rem;white-space:nowrap}main{padding-top:.75rem}}',
  '@media(max-width:30rem){.actions .btn,.actions .btn-sub,.recruit-inapp .btn,.world-links a,.recruit-copy-btn{width:100%}}',
  '@media(min-width:44rem){.recruit-timeline{grid-template-columns:repeat(3,minmax(0,1fr));gap:.875rem}}',
  `@media (prefers-color-scheme: dark){:root{${MIDS_WEB_DARK_ROOT_DECLS}}body{background:radial-gradient(120% 70% at 50% 0%,var(--card) 0%,var(--paper) 62%,var(--paper-deep) 100%)}.btn:hover{background:${MIDS_WEB_COLORS.dark.soft.hex}}.btn-sub:hover,.world-links a:hover,.recruit-copy-btn:hover{background:${MIDS_WEB_COLORS.dark.ribbonSolid.hex}}}`,
  `@media (prefers-reduced-motion: no-preference) {.world-links a,.recruit-copy-btn{transition:background-color var(--dur-reduced) ease,color var(--dur-reduced) ease,border-color var(--dur-reduced) ease}.copy-icon-doc,.copy-icon-back{transition:opacity var(--dur-impact) ease}.copy-check-path{transition:stroke-dashoffset var(--dur-check) ${MIDS_WEB_MOTION.easeHanji},opacity var(--dur-settle) ease}.recruit-toast{transition:opacity var(--dur-crossfade) ease,transform var(--dur-check) ${MIDS_WEB_MOTION.easeSeal}}html.js-reveal-ready [data-reveal="pending"]{opacity:0;transform:translateY(14px)}html.js-reveal-ready [data-reveal="visible"]{opacity:1;transform:none;transition:opacity var(--dur-reveal) ${MIDS_WEB_MOTION.easeHanji},transform var(--dur-reveal) ${MIDS_WEB_MOTION.easeHanji}}}`,
  '@media (prefers-reduced-motion: reduce) {.world-links a,.recruit-copy-btn,.copy-icon-doc,.copy-icon-back,.copy-check-path,.recruit-toast,html.js-reveal-ready [data-reveal]{transition:none;animation:none;transform:none}.recruit-copy-btn[data-copied="1"] .copy-check-path{stroke-dashoffset:0;opacity:1}.recruit-toast[data-state="visible"],.recruit-toast[data-state="manual"]{opacity:1;transform:none}html.js-reveal-ready [data-reveal="pending"]{opacity:1;transform:none}}',
].join('');

const COPY = {
  ko: {
    h1: 'Android 비공개 테스트 테스터 모집',
    lead: '한지 위 작은 먹 덩어리 몽망이를 스물여덟 밤 동안 키우는 모바일 게임이에요. 밤에 오늘의 한 마디를 키보드로 적으면 아침에 꿈 카드로 답해요. 하루를 걸러도 그대로 반겨요.',
    inappTitle: 'Chrome에서 열면 Google Play 참여가 바로 이어집니다',
    inappBody: '카카오톡이나 앱 안 브라우저에서는 구글 그룹 가입 화면이 막힐 수 있어요. 아래 버튼으로 Chrome 브라우저에서 이어서 진행해 주세요.',
    inappBtn: 'Chrome으로 열기',
    timelineLabel: '참여 3단계 요약',
    timeline: ['신청 폼 확인 (30초)', '구글 그룹 가입 (1클릭)', 'Play 설치 뒤 14일 유지'],
    formBtn: '1단계: 신청 폼 작성 (30초)',
    groupBtn: '2단계: 구글 그룹 가입 (필수)',
    copyBtn: '초대 링크 복사하기',
    cond: 'Android 폰 · 만 14세 이상 · 무료로 내려받아요 · 14일 동안 앱을 지우지 않고 두면 돼요',
    stepsH: '참여 방법',
    stepsIntro: '비공개 테스트가 열리기 전에 먼저 참여자를 모으고 있어요. 아래 순서대로 미리 가입해 두시면 테스트가 열리는 날 안내 메일을 보내 드려요.',
    steps: [
      ['신청 폼 확인', '신청 폼에서 참여 안내를 읽고 간단히 답해 주세요. iPhone만 쓰시는 분은 같은 폼에서 출시 알림만 받아 두실 수 있어요.'],
      ['구글 그룹 가입', 'Android 폰에서 쓰는 Google 계정으로 테스터 구글 그룹(mongmangi-testers)에 가입해 주세요. 누르면 바로 가입돼요.'],
      ['안내 메일 받기', '비공개 테스트가 열리는 날 구글 그룹으로 참여 링크가 담긴 메일을 보내 드려요.'],
      ['테스터 되기 및 설치', '메일의 참여 링크에서 테스터 되기를 누르고 Google Play에서 앱을 설치해 주세요.'],
    ],
    guideH: '부탁드리는 것',
    guideItems: [
      ['14일 동안 앱을 지우지 말아 주세요.', '중간에 앱을 지우거나 테스트에서 나가면 14일 연속 참여 인원으로 인정되지 않아요.'],
      ['테스트 기간에는 구글 그룹에 그대로 남아 주세요.', '그룹에서 나가면 테스트 참여 자격이 함께 끊어져요.'],
      ['하루 1분 정도 가끔 앱을 열어 주세요.', '매일이면 가장 좋지만, 하루 빠져도 아무 일도 생기지 않아요.'],
      ['불편한 점이나 버그가 있으면 알려 주세요(선택).', '테스트가 열리면 짧은 피드백 폼도 안내 메일로 함께 전해 드려요.'],
    ],
    noReward: '보상이나 별점, 스토어 리뷰 요청은 없어요. 비공개 테스트 기간에는 스토어 리뷰를 남길 수도 없어요.',
    eligH: '참여 조건',
    eligRows: [
      ['대상 기기', 'Android 휴대폰 (iOS TestFlight 테스트는 준비 중이라 아직 열지 않았어요)'],
      ['대상 연령', '만 14세 이상'],
      ['필요한 계정', 'Google Play에 로그인된 Google 계정 이메일'],
      ['유지 기간', '설치 뒤 14일 연속 옵트인 유지'],
      ['소요 시간', '하루 1분 안팎 (밤에 한 마디, 아침에 꿈 카드)'],
      ['지원 언어', '한국어, 영어'],
    ],
    privacyH: '개인정보 안내',
    privacyItems: [
      '구글 그룹 가입에 쓰는 Google 계정 이메일만 받으며, 테스트 참여 등록과 안내 연락에만 써요.',
      '테스트 참여 이메일은 정식 출시 30일 뒤 지워요. 그 전에 지워 달라고 하시면 바로 지워요.',
      '신청 폼에서 출시 알림을 선택해 남긴 이메일은 정식 출시 알림을 한 번 보낸 뒤 지워요.',
      '한 마디는 키보드로 적어요. 적은 글자는 저장하지 않고 Google이나 운영자에게도 보내지 않아요.',
      '이 사이트와 테스트 빌드는 쿠키, 분석 도구, 계정을 쓰지 않아요.',
    ],
    privacyLink: '테스트 빌드 개인정보처리방침 보기',
    worldKicker: '한옥 마루 뭉실단 세계관',
    worldH: '테스트에서 만나는 다섯 친구',
    worldLead: '낮의 한옥 마루에는 먹 덩어리 몽망이 곁으로 뭉실단 친구들이 찾아와 차와 다과를 나눠요. 설치 전에도 브라우저에서 먼저 만나 볼 수 있어요.',
    worldCastLabel: '뭉실단 다섯 친구 소개',
    worldCast: [
      ['몽망이', '한지 위 먹 한 방울. 붓 꼬리로 오늘의 한 마디에 답해요.'],
      ['폭솜', '정면 왼쪽 귀가 접힌 크림 토끼. 유자차와 다정한 인사를 나눠요.'],
      ['졸구', '카라멜 귀를 덮고 쉬는 강아지. 느긋한 호흡으로 마루를 지켜요.'],
      ['뽀귄', '단정한 하트 얼굴 아기 펭귄. 귤 바구니와 다과 자리를 살피고 챙겨요.'],
      ['도톨령', '밤색 뜨개 도토리 모자를 쓴 꼬마 유령. 조용히 곁을 비춰 줘요.'],
    ],
    worldHubBtn: '홈에서 뭉실단 세계관 더 보기',
    worldTryBtn: '15초 먼저 체험하기',
    contactH: '신청 및 문의',
    contactBody: '위 버튼으로 신청하거나 구글 그룹에 바로 가입할 수 있어요. 설치가 안 되거나 링크가 열리지 않으면 아래 주소로 메일을 보내 주세요. 사정이 생겨 참여가 어려워졌을 때도 편하게 알려 주세요.',
    homeLink: '몽망이 키우기 소개',
  },
  en: {
    h1: 'Android Closed Test Recruitment',
    lead: 'Raise Mongmangi, a small drop of ink on paper, over twenty-eight nights. Type one word on the keyboard in the evening, and check your dream card in the morning. Skip a day anytime.',
    inappTitle: 'Open in Chrome to continue smoothly to Google Play',
    inappBody: 'In-app browsers may block the Google Group sign-in screen. Open this page in Chrome below to continue joining.',
    inappBtn: 'Open in Chrome',
    timelineLabel: 'Three steps to join',
    timeline: ['Review the form (30s)', 'Join the Google Group', 'Keep installed for 14 days'],
    formBtn: 'Step 1: Fill out the form (30s)',
    groupBtn: 'Step 2: Join the Google Group (required)',
    copyBtn: 'Copy invite link',
    cond: 'Android phone · Ages 14 and over · Free to download · Keep the app installed for 14 days',
    stepsH: 'How to join',
    stepsIntro: 'We are gathering testers before the closed test track opens. Sign up in advance using the steps below, and we will email you when the test opens.',
    steps: [
      ['Review the sign-up form', 'Read the short overview in the sign-up form. If you only use an iPhone, you can leave your email in the same form for a one-time launch notice.'],
      ['Join the Google Group', 'Join the mongmangi-testers Google Group with the Google account signed in to Google Play on your Android phone. Membership is immediate.'],
      ['Receive the invitation email', 'When the closed test opens, we will send the opt-in link to the Google Group by email.'],
      ['Opt in and install', 'Open the opt-in link from the email, select Become a tester, and install the app from Google Play.'],
    ],
    guideH: 'What we ask',
    guideItems: [
      ['Do not uninstall the app for 14 days.', 'If you uninstall or leave early, you will not count toward the 14 consecutive days required for testing.'],
      ['Stay in the Google Group during the test.', 'Leaving the group also removes your closed-test access.'],
      ['Open the app now and then for about a minute.', 'Daily is best, but missing a day is fine.'],
      ['Share confusing spots or bugs if you like (optional).', 'A short feedback form will be shared in the invitation email once testing opens.'],
    ],
    noReward: 'We do not offer rewards or ask for ratings or store reviews. Closed test builds cannot be reviewed on the store anyway.',
    eligH: 'Requirements',
    eligRows: [
      ['Device', 'Android phone (iOS TestFlight testing is in preparation and has not opened yet)'],
      ['Age', '14 and over'],
      ['Account', 'Google account email signed in to Google Play'],
      ['Duration', 'Stay opted in for 14 consecutive days after installing'],
      ['Daily time', 'About one minute a day (one word in the evening, a dream card in the morning)'],
      ['Languages', 'Korean, English'],
    ],
    privacyH: 'Privacy',
    privacyItems: [
      'We only collect the Google account email used to join the Google Group, and use it solely to register testers and send test notices.',
      'Test participant emails are deleted 30 days after the official launch, or right away if you ask us to delete them sooner.',
      'If you optionally leave an email in the sign-up form for a launch notice, it is deleted after that single launch notice is sent.',
      'You type your word of the day on the keyboard. The letters you type are not stored and are not sent to Google or to us.',
      'This site and the test build use no cookies, no analytics tools, and no user accounts.',
    ],
    privacyLink: 'Read the test build privacy policy',
    worldKicker: 'The Mungsildan World',
    worldH: 'Five friends you will meet in testing',
    worldLead: 'By day, four Mungsildan companions visit Mongmangi on the hanok veranda to share warm tea and snacks. You can meet the world in your browser before installing.',
    worldCastLabel: 'Five Mungsildan friends',
    worldCast: [
      ['Mongmangi', 'A small drop of ink on hanji paper with a brush tail.'],
      ['Poksom', 'A cream plush rabbit with a folded left ear who shares warm yuja tea.'],
      ['Jolgu', 'A sleepy caramel-eared puppy who keeps the veranda unhurried.'],
      ['Ppogwin', 'A neat baby penguin who watches over the tangerine basket and snacks.'],
      ['Dotolryeong', 'A tiny ghost in a knit acorn cap who quietly lends a warm spot.'],
    ],
    worldHubBtn: 'Explore Mungsildan on Home',
    worldTryBtn: 'Try 15-second preview',
    contactH: 'Sign up and contact',
    contactBody: 'Use the buttons above to fill out the form or join the Google Group directly. If installation fails, a link does not open, or you can no longer participate, please email the address below.',
    homeLink: 'About Mongmangi',
  },
};

export function renderRecruitBody({ lang, scope, facts, ui, contact, fig, pathOf }) {
  const c = COPY[lang];
  const actionsHtml = `<a class="btn" href="${esc(RECRUIT_FORM_URL)}" rel="noopener">${esc(c.formBtn)}</a><a class="btn-sub" href="${esc(RECRUIT_GROUP_URL)}" rel="noopener">${esc(c.groupBtn)}</a>`;
  const topActions = `<div id="apply" class="actions">${actionsHtml}</div>`;
  const contactActions = `<div class="actions">${actionsHtml}</div>`;
  const inappHtml = `<div id="recruit-inapp" class="recruit-inapp" role="status" hidden><strong>${esc(c.inappTitle)}</strong><p>${esc(c.inappBody)}</p><a id="recruit-open-chrome" class="btn" href="#">${esc(c.inappBtn)}</a></div>`;
  const timelineHtml = `<ol class="recruit-timeline" aria-label="${esc(c.timelineLabel)}">${c.timeline.map((step, i) => `<li data-reveal><span class="step-num">0${i + 1}</span>${esc(step)}</li>`).join('')}</ol>`;
  const copyHtml = `<div class="recruit-share-bar"><button type="button" id="recruit-copy-btn" class="recruit-copy-btn" data-copy-invite data-copied="0"><svg class="copy-icon" viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><rect class="copy-icon-doc" x="7" y="3" width="10" height="12" rx="2" stroke="currentColor" stroke-width="1.8"/><path class="copy-icon-back" d="M5 7H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="copy-check-path" d="M4.5 10.5L8.2 14.2L15.8 6.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="copy-btn-label">${esc(c.copyBtn)}</span></button><span id="recruit-copy-toast" class="recruit-toast" role="status" aria-live="polite" data-state="idle"></span><div id="recruit-copy-manual" class="recruit-copy-manual" hidden><code id="recruit-copy-url"></code></div></div>`;
  const worldHtml = `<section id="mungsil-world" aria-labelledby="mungsil-world-h" class="recruit-world"><p class="sec-kicker">${esc(c.worldKicker)}</p><h2 id="mungsil-world-h">${esc(c.worldH)}</h2><p class="sec-lead">${esc(c.worldLead)}</p><ul class="cast-strip" aria-label="${esc(c.worldCastLabel)}">${c.worldCast.map(([name, desc]) => `<li data-reveal><strong>${esc(name)}</strong><span>${esc(desc)}</span></li>`).join('')}</ul><ul class="world-links"><li><a href="${pathOf('/', lang, scope)}#mungsil-world">${esc(c.worldHubBtn)}</a></li><li><a href="${pathOf('/try', lang, scope)}">${esc(c.worldTryBtn)}</a></li></ul></section>`;
  return `<section id="top" aria-labelledby="top-h" class="hero recruit-hero">
${fig('face', lang, { eager: true, caption: false })}
<h1 id="top-h">${esc(c.h1)}</h1>
<p class="tagline">${esc(facts.tagline)}</p>
<p>${esc(c.lead)}</p>
${inappHtml}
${timelineHtml}
${topActions}
<p class="cond">${esc(c.cond)}</p>
${copyHtml}
</section>
<section id="steps" aria-labelledby="steps-h" data-reveal><h2 id="steps-h">${esc(c.stepsH)}</h2>
<p>${esc(c.stepsIntro)}</p>
<ol class="steps">${c.steps.map(([head, body]) => `<li><strong>${esc(head)}</strong> ${esc(body)}</li>`).join('')}</ol>
${fig('ire', lang)}
</section>
<section id="guide" aria-labelledby="guide-h"><h2 id="guide-h">${esc(c.guideH)}</h2>
<div class="box" data-reveal><ul>${c.guideItems.map(([head, body]) => `<li><strong>${esc(head)}</strong> ${esc(body)}</li>`).join('')}</ul></div>
<p class="note">${esc(c.noReward)}</p>
</section>
<section id="eligibility" aria-labelledby="eligibility-h" data-reveal><h2 id="eligibility-h">${esc(c.eligH)}</h2>
<dl>${c.eligRows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
</section>
<section id="privacy" aria-labelledby="privacy-h" data-reveal><h2 id="privacy-h">${esc(c.privacyH)}</h2>
<ul>${c.privacyItems.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>
<p><a href="${pathOf('/privacy', lang, scope)}">${esc(c.privacyLink)}</a></p>
</section>
${worldHtml}
<section id="contact" aria-labelledby="contact-h" data-reveal><h2 id="contact-h">${esc(c.contactH)}</h2>
${contactActions}
<p>${esc(c.contactBody)}</p>
<p class="mail">${contact}</p>
<ul class="links"><li><a href="${pathOf('/', lang, scope)}">${esc(c.homeLink)}</a></li><li><a href="${pathOf('/facts', lang, scope)}">${esc(ui.factsH)}</a></li><li><a href="${pathOf('/press', lang, scope)}">${esc(ui.pressH)}</a></li><li><a href="${pathOf('/privacy', lang, scope)}">${esc(ui.nav[3][1])}</a></li>${scope === 'pages' ? '' : `<li><a href="/delete">${esc(ui.delete)}</a></li>`}</ul>
</section>`;
}
