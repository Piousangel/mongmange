// 테스터 모집 페이지(/recruit · /en/recruit).
// 근거: docs/marketing/tester-recruit/(wave-2026-12-17.md · posts.md · tester-guide.md · README.md)와
//       docs/team/owner-todo.md(12-13 그룹 생성 · 12-17 권한 수정 완료 · 12-17 hello@ 도착 확인).
// 규칙: 자리 표시({…}, […]) 0, 지어낸 링크 0, 느낌표·이모지 0, 날짜·계절 약속 0, 보상·리뷰 요청 0.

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

const COPY = {
  ko: {
    h1: 'Android 비공개 테스트 테스터 모집',
    lead: '한지와 먹의 세계에서 작은 먹 덩어리 몽망이를 스물여덟 밤 동안 키우는 모바일 게임이에요. 밤에 오늘의 한 마디를 키보드로 적으면, 아침에 몽망이가 꿈 카드로 답해요. 하루를 걸러도 괜찮아요. 돌아오면 그대로 반겨요.',
    formBtn: '1단계: 신청 폼 작성 (30초)',
    groupBtn: '2단계: 구글 그룹 가입 (필수)',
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
    contactH: '신청 및 문의',
    contactBody: '위 버튼으로 신청하거나 구글 그룹에 바로 가입할 수 있어요. 설치가 안 되거나 링크가 열리지 않으면 아래 주소로 메일을 보내 주세요. 사정이 생겨 참여가 어려워졌을 때도 편하게 알려 주세요.',
    homeLink: '몽망이 키우기 소개',
  },
  en: {
    h1: 'Android Closed Test Recruitment',
    lead: 'Raise Mongmangi, a small drop of ink on paper, over twenty-eight nights. Type one word on the keyboard in the evening, and check your dream card in the morning. Skip a day anytime. When you return, it welcomes you back.',
    formBtn: 'Step 1: Fill out the form (30s)',
    groupBtn: 'Step 2: Join the Google Group (required)',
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
  return `<section id="top" aria-labelledby="top-h" class="hero recruit-hero">
${fig('face', lang, { eager: true, caption: false })}
<h1 id="top-h">${esc(c.h1)}</h1>
<p class="tagline">${esc(facts.tagline)}</p>
<p>${esc(c.lead)}</p>
${topActions}
<p class="cond">${esc(c.cond)}</p>
</section>
<section id="steps" aria-labelledby="steps-h"><h2 id="steps-h">${esc(c.stepsH)}</h2>
<p>${esc(c.stepsIntro)}</p>
<ol class="steps">${c.steps.map(([head, body]) => `<li><strong>${esc(head)}</strong> ${esc(body)}</li>`).join('')}</ol>
${fig('ire', lang)}
</section>
<section id="guide" aria-labelledby="guide-h"><h2 id="guide-h">${esc(c.guideH)}</h2>
<div class="box"><ul>${c.guideItems.map(([head, body]) => `<li><strong>${esc(head)}</strong> ${esc(body)}</li>`).join('')}</ul></div>
<p class="note">${esc(c.noReward)}</p>
</section>
<section id="eligibility" aria-labelledby="eligibility-h"><h2 id="eligibility-h">${esc(c.eligH)}</h2>
<dl>${c.eligRows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
</section>
<section id="privacy" aria-labelledby="privacy-h"><h2 id="privacy-h">${esc(c.privacyH)}</h2>
<ul>${c.privacyItems.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>
<p><a href="${pathOf('/privacy', lang, scope)}">${esc(c.privacyLink)}</a></p>
</section>
<section id="contact" aria-labelledby="contact-h"><h2 id="contact-h">${esc(c.contactH)}</h2>
${contactActions}
<p>${esc(c.contactBody)}</p>
<p class="mail">${contact}</p>
<ul class="links"><li><a href="${pathOf('/', lang, scope)}">${esc(c.homeLink)}</a></li><li><a href="${pathOf('/facts', lang, scope)}">${esc(ui.factsH)}</a></li><li><a href="${pathOf('/press', lang, scope)}">${esc(ui.pressH)}</a></li><li><a href="${pathOf('/privacy', lang, scope)}">${esc(ui.nav[3][1])}</a></li>${scope === 'pages' ? '' : `<li><a href="/delete">${esc(ui.delete)}</a></li>`}</ul>
</section>`;
}
