// 15초 인터랙티브 웹 체험판(/try · /en/try) 및 9:16 한지 꿈 엽서 생성기 정적 HTML·CSS.
// 규칙: 인라인 실행 스크립트 0(자체 defer /js/try-preview.js만), 외부 자원·쿠키·저장소·네트워크 0,
// 느낌표·이모지·금지어(죄책감·벌칙·스트릭·매일·연속·낱말) 0, R11 무추적(입력 글자는 엽서에 절대 미노출).

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const TRY_META = {
  ko: {
    title: '15초 한지 꿈 엽서 체험',
    description: '먹을 갈고 오늘의 한 마디를 건네면 15초 안에 9:16 한지 꿈 엽서가 피어나요. 적은 글은 저장되지 않고 브라우저 안에서만 동작해요.',
    navLabel: '체험',
  },
  en: {
    title: '15-Second Hanji Postcard Preview',
    description: 'Grind ink, offer one quiet word, and save a 9:16 hanji dream postcard locally in your browser in 15 seconds. Zero cookies, zero storage.',
    navLabel: 'Try',
  },
};

const COPY = {
  ko: {
    h1: '15초 한지 꿈 엽서 체험',
    lead: '벼루에 먹을 갈고 오늘의 한 마디를 건네면, 아침 한지 엽서가 바로 피어나요.',
    stage1H: '먹을 갈고 오늘의 한 마디 건네기',
    canvasLabel: '한지 위의 몽망이. 누르거나 Enter 키를 눌러 먹을 갈 수 있어요',
    chipsLegend: '마음에 가까운 한 마디 고르기',
    chips: [
      ['고요한 밤', 'moon'],
      ['지친 하루', 'pine'],
      ['먼 바다', 'sea'],
      ['따뜻한 차', 'teacup'],
    ],
    inputLabel: '또는 오늘의 한 마디 직접 적기 (최대 24자)',
    inputPlaceholder: '예: 고요한 밤',
    privacyNote: '적은 글은 어디에도 저장되지 않아요. 엽서에도 적은 글자는 남지 않고 꿈 결만 담겨요.',
    inkTonePrefix: '먹 농도',
    inkTones: ['옅음', '알맞음', '짙음'],
    grindBtn: '벼루 먹 갈기',
    offerBtn: '먹으로 건네기',
    nightCaption: '먹물이 밤의 물결로 천천히 풀리고 있어요…',
    stage2H: '아침 한지 꿈 엽서',
    postcardLabel: '1080×1920 9:16 한지 꿈 엽서 미리보기',
    postcardNote: '적은 글자 없이 수묵 꿈결과 낙관만 담은 1080×1920 한지 엽서예요.',
    saveBtn: '한지 엽서 저장하기 (9:16 PNG)',
    shareBtn: '엽서 공유하기',
    againBtn: '다른 밤 꿈 다시 열기',
    stage3H: '내일 아침에도 이런 한지 엽서를 받아 보려면',
    stage3Lead: '밤에 키보드로 한 마디를 적으면, 아침에 몽망이가 한지 엽서로 답해요. 지금 Android 비공개 테스트와 iOS 출시 알림을 받고 있어요.',
    ctaBtn: 'Android 테스터 · iOS 출시 알림 신청하기',
    ctaNote: '무료로 내려받아요 · 쿠키와 추적 없이 동작해요 · 하루를 걸러도 괜찮아요',
    homeLink: '몽망이 키우기 소개',
  },
  en: {
    h1: '15-Second Hanji Postcard Preview',
    lead: 'Grind a little ink on the stone, offer one quiet word, and open a morning hanji postcard right in your browser.',
    stage1H: 'Grind ink and offer one word',
    canvasLabel: 'Mongmangi on hanji paper. Tap or press Enter to grind ink',
    chipsLegend: 'Choose a quiet phrase',
    chips: [
      ['quiet night', 'moon'],
      ['long day', 'pine'],
      ['distant sea', 'sea'],
      ['warm tea', 'teacup'],
    ],
    inputLabel: 'Or type your own short word (up to 24 characters)',
    inputPlaceholder: 'e.g. quiet night',
    privacyNote: 'Nothing you type is saved or sent. Your words never appear on the postcard, only the dream mood.',
    inkTonePrefix: 'Ink tone',
    inkTones: ['light', 'balanced', 'deep'],
    grindBtn: 'Grind ink',
    offerBtn: 'Offer in ink',
    nightCaption: 'Ink is loosening slowly into tonight’s dream…',
    stage2H: 'Morning hanji dream postcard',
    postcardLabel: '1080 by 1920 9:16 hanji dream postcard preview',
    postcardNote: 'A 1080×1920 hanji postcard carrying only the ink motif and seal, never the words you typed.',
    saveBtn: 'Save Hanji Postcard (9:16 PNG)',
    shareBtn: 'Share postcard',
    againBtn: 'Open another night’s dream',
    stage3H: 'Wake up to a quiet hanji postcard',
    stage3Lead: 'Type one word on the keyboard at night, and Mongmangi leaves a dream card by morning. Android closed testing and iOS launch alerts are open now.',
    ctaBtn: 'Join Android Test · iOS Launch Alert',
    ctaNote: 'Free to download · Zero cookies or tracking · Skip a night anytime',
    homeLink: 'About Mongmangi',
  },
};

export const TRY_CSS = `
.try-head{margin:0 0 1.25rem}
.try-head h1{margin:0 0 .5rem}
.try-head p{margin:0;max-width:36rem}
.try-card{background:#F7F3EC;border:1px solid rgba(207,198,180,.92);border-radius:1rem;padding:1.25rem;box-shadow:0 12px 32px rgba(27,26,24,.045);margin-bottom:1.5rem}
.try-card h2{margin:0 0 .875rem;font-size:clamp(1.25rem,2.4vw,1.5rem)}
.try-stage-wrap{position:relative;margin:0 auto 1rem;width:100%;max-width:25rem;aspect-ratio:5/3;border-radius:.75rem;overflow:hidden;border:1px solid rgba(207,198,180,.85);background:#F7F3EC;cursor:pointer}
.try-stage-wrap:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
.try-stage-canvas{display:block;width:100%;height:100%}
.try-night-veil{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:1rem;background:rgba(25,30,41,.68);color:#F7F3EC;font-size:.9375rem;text-align:center;opacity:0;pointer-events:none}
.try-stage-wrap[data-phase="night"] .try-night-veil{opacity:1}
.try-tone-row{display:flex;align-items:center;justify-content:center;gap:.5rem;margin:0 0 1rem;font-size:.9375rem;color:var(--soft)}
.try-tone-dots{display:inline-flex;align-items:center;gap:.35rem}
.try-tone-dot{width:.55rem;height:.55rem;border-radius:50%;background:var(--line);display:inline-block}
.try-tone-dot[data-on="1"]{background:var(--ink)}
.try-chips-label{display:block;font-size:.9375rem;font-weight:700;color:var(--ink);margin:0 0 .5rem}
.try-chips{display:flex;flex-wrap:wrap;gap:.5rem;margin:0 0 1rem}
.try-chip{appearance:none;font:inherit;font-size:.9375rem;display:inline-flex;align-items:center;justify-content:center;min-height:3rem;min-width:3rem;padding:.5rem 1rem;border-radius:3rem;border:1.5px solid var(--line);background:#FBF8F2;color:var(--ink);cursor:pointer;max-width:100%}
.try-chip:hover{border-color:var(--ink)}
.try-chip[aria-pressed="true"]{background:var(--ink);color:#F7F3EC;border-color:var(--ink)}
.try-chip:focus-visible,.try-input:focus-visible,.try-btn:focus-visible,.try-btn-sub:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
.try-field{margin:0 0 1rem}
.try-field label{display:block;font-size:.9375rem;font-weight:700;color:var(--ink);margin:0 0 .375rem}
.try-input{font:inherit;width:100%;min-height:3rem;padding:.625rem .875rem;border:1.5px solid #8A8172;border-radius:.625rem;background:#FFFDF9;color:var(--ink);font-size:1rem}
.try-input::placeholder{color:#6E675C}
.try-privacy{font-size:.875rem;color:var(--soft);margin:.375rem 0 0}
.try-actions{display:flex;flex-wrap:wrap;gap:.625rem;margin:.75rem 0 0}
.try-btn,.try-btn-sub{appearance:none;font:inherit;display:inline-flex;align-items:center;justify-content:center;min-height:3rem;min-width:3rem;padding:.625rem 1.375rem;border-radius:3rem;font-weight:700;cursor:pointer;text-decoration:none;max-width:100%;text-align:center;overflow-wrap:anywhere}
.try-btn{background:var(--ink);color:var(--paper);border:1.5px solid var(--ink)}
.try-btn:hover{background:#302E2A}
.try-btn-sub{background:#FBF8F2;color:var(--ink);border:1.5px solid var(--ink)}
.try-btn-sub:hover{background:var(--paper)}
.try-btn:disabled,.try-btn-sub:disabled{opacity:.55;cursor:default}
.try-status{min-height:1.5rem;font-size:.9375rem;color:var(--soft);margin:.75rem 0 0}
.try-postcard-frame{margin:0 auto 1rem;width:100%;max-width:21.5rem;border-radius:.625rem;overflow:hidden;box-shadow:0 18px 44px rgba(27,26,24,.12);border:1px solid rgba(207,198,180,.9);background:#EFE8DA}
.try-postcard-canvas{display:block;width:100%;height:auto;aspect-ratio:9/16}
.try-postcard-meta{text-align:center;font-size:.9375rem;color:var(--soft);margin:0 0 1rem}
.try-result-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.625rem}
.try-cta-card{background:var(--card);border:1px solid rgba(207,198,180,.92);border-radius:1rem;padding:1.5rem 1.25rem;box-shadow:0 12px 32px rgba(27,26,24,.045)}
.try-cta-card h2{margin:0 0 .625rem;font-size:clamp(1.25rem,2.4vw,1.5625rem)}
.try-cta-card p{margin:0 0 1rem}
.try-cta-note{font-size:.9375rem;margin:.75rem 0 0!important}
.try-card[hidden],.try-btn-sub[hidden]{display:none}
@media(min-width:44rem){.try-card{padding:1.75rem 2rem}.try-cta-card{padding:2rem}}
@media (prefers-reduced-motion: no-preference) {
.try-night-veil{transition:opacity .65s ease}
.try-chip,.try-btn,.try-btn-sub{transition:background-color .16s ease,border-color .16s ease,color .16s ease}
}
`;

export function renderTryBody({ lang, scope, ui, pathOf }) {
  const c = COPY[lang];
  const recruitHref = pathOf('/recruit', lang, scope);
  const chipsHtml = c.chips
    .map(
      ([label, motif], i) =>
        `<button type="button" class="try-chip" data-chip="${esc(label)}" data-motif="${esc(motif)}" aria-pressed="${i === 0 ? 'true' : 'false'}">${esc(label)}</button>`,
    )
    .join('');

  return `<section class="try-head" aria-labelledby="try-h1">
<h1 id="try-h1">${esc(c.h1)}</h1>
<p>${esc(c.lead)}</p>
</section>
<div id="try-app" data-lang="${lang}" data-recruit-base="${esc(recruitHref)}">
<section id="try-stage" class="try-card" aria-labelledby="try-stage-h">
<h2 id="try-stage-h">${esc(c.stage1H)}</h2>
<div id="try-canvas-wrap" class="try-stage-wrap" role="button" tabindex="0" aria-label="${esc(c.canvasLabel)}" data-phase="idle">
  <canvas id="try-mong-canvas" class="try-stage-canvas" width="600" height="360" aria-hidden="true"></canvas>
  <div class="try-night-veil" aria-hidden="true">${esc(c.nightCaption)}</div>
</div>
<p class="try-tone-row">
  <span>${esc(c.inkTonePrefix)}:</span>
  <span class="try-tone-dots" aria-hidden="true"><span class="try-tone-dot" data-dot="1" data-on="1"></span><span class="try-tone-dot" data-dot="2" data-on="0"></span><span class="try-tone-dot" data-dot="3" data-on="0"></span></span>
  <strong id="try-tone-label">${esc(c.inkTones[0])}</strong>
</p>
<p class="try-chips-label" id="try-chips-legend">${esc(c.chipsLegend)}</p>
<div class="try-chips" role="group" aria-labelledby="try-chips-legend">${chipsHtml}</div>
<div class="try-field">
  <label for="try-word">${esc(c.inputLabel)}</label>
  <input id="try-word" class="try-input" type="text" maxlength="24" autocomplete="off" spellcheck="false" placeholder="${esc(c.inputPlaceholder)}">
  <p class="try-privacy">${esc(c.privacyNote)}</p>
</div>
<div class="try-actions">
  <button type="button" id="try-grind-btn" class="try-btn-sub">${esc(c.grindBtn)}</button>
  <button type="button" id="try-offer-btn" class="try-btn">${esc(c.offerBtn)}</button>
</div>
</section>
<section id="try-result" class="try-card" aria-labelledby="try-result-h" hidden>
<h2 id="try-result-h">${esc(c.stage2H)}</h2>
<div class="try-postcard-frame">
  <canvas id="try-postcard" class="try-postcard-canvas" width="1080" height="1920" role="img" aria-label="${esc(c.postcardLabel)}"></canvas>
</div>
<p class="try-postcard-meta" id="try-postcard-caption">${esc(c.postcardNote)}</p>
<div class="try-result-actions">
  <button type="button" id="try-save-btn" class="try-btn">${esc(c.saveBtn)}</button>
  <button type="button" id="try-share-btn" class="try-btn-sub" hidden>${esc(c.shareBtn)}</button>
  <button type="button" id="try-again-btn" class="try-btn-sub">${esc(c.againBtn)}</button>
</div>
</section>
<p id="try-status" class="try-status" role="status" aria-live="polite"></p>
<section id="try-cta" class="try-cta-card" aria-labelledby="try-cta-h">
<h2 id="try-cta-h">${esc(c.stage3H)}</h2>
<p>${esc(c.stage3Lead)}</p>
<p><a id="try-recruit-cta" class="btn" href="${esc(recruitHref)}">${esc(c.ctaBtn)}</a></p>
<p class="try-cta-note">${esc(c.ctaNote)}</p>
<ul class="links"><li><a href="${pathOf('/', lang, scope)}">${esc(c.homeLink)}</a></li><li><a href="${pathOf('/facts', lang, scope)}">${esc(ui.factsH)}</a></li><li><a href="${pathOf('/privacy', lang, scope)}">${esc(ui.nav[3][1])}</a></li></ul>
</section>
</div>`;
}
