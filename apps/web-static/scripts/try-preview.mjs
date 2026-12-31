// 15초 인터랙티브 웹 체험판(/try · /en/try) 및 9:16 한지 꿈 엽서 생성기 정적 HTML·CSS.
// 규칙: 인라인 실행 스크립트 0(자체 defer /js/try-preview.js만), 외부 자원·쿠키·저장소·네트워크 0,
// 느낌표·이모지·금지어(죄책감·벌칙·스트릭·매일·연속·낱말) 0, R11 무추적(입력 글자는 엽서에 절대 미노출).

import { MIDS_WEB_COLORS, MIDS_WEB_MOTION } from './mids-web-tokens.mjs';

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
    lead: '벼루에 먹을 갈고 오늘의 한 마디를 건네면, 아침 한지 엽서가 피어나요.',
    stage1H: '먹을 갈고 오늘의 한 마디 건네기',
    canvasLabel: '한지 위의 몽망이. 문지르거나 누르거나 Enter 키로 먹을 갈 수 있어요',
    canvasHint: '캔버스를 문지르거나 눌러 먹을 갈아 보세요',
    chipsLegend: '마음에 가까운 한 마디',
    chips: [
      ['고요한 밤', 'moon'],
      ['지친 하루', 'dawn'],
      ['먼 바다', 'sea'],
      ['따뜻한 차', 'teacup'],
    ],
    inputLabel: '또는 한 마디 직접 적기 (최대 24자)',
    inputPlaceholder: '예: 고요한 밤',
    privacyNote: '적은 글은 저장되지 않고 엽서에도 글자 없이 꿈결만 담겨요.',
    inkTonePrefix: '먹 농도',
    inkInitLabel: '0% · 담묵',
    grindBtn: '벼루 먹 갈기',
    offerBtn: '먹으로 건네기',
    nightCaption: '먹물이 밤의 물결로 천천히 풀리고 있어요…',
    stage2H: '아침 한지 꿈 엽서',
    postcardLabel: '1080×1920 9:16 한지 꿈 엽서 미리보기',
    postcardNote: '적은 글자 없이 수묵 먹결과 낙관만 담은 1080×1920 한지 엽서예요.',
    saveBtn: '한지 엽서 저장하기 (9:16 PNG)',
    shareBtn: '엽서 공유하기',
    againBtn: '다른 밤 꿈 다시 열기',
    stage3H: '내일 아침에도 이런 한지 엽서를 받아 보려면',
    stage3Lead: '밤에 키보드로 한 마디를 적으면, 아침에 몽망이가 한지 엽서로 답해요.',
    ctaBtn: 'Android 비공개 테스트 참여하기',
    iosCta: 'iPhone이신가요? 출시 알림 신청 폼 바로 가기',
    ctaNote: '무료로 내려받아요 · 쿠키와 추적 없이 동작해요 · 하루를 걸러도 괜찮아요',
    homeLink: '몽망이 키우기 소개',
  },
  en: {
    h1: '15-Second Hanji Postcard Preview',
    lead: 'Grind a little ink, offer one quiet word, and open a morning hanji postcard.',
    stage1H: 'Grind ink and offer one word',
    canvasLabel: 'Mongmangi on hanji paper. Drag, tap, or press Enter to grind ink',
    canvasHint: 'Drag or tap the inkstone canvas to grind ink',
    chipsLegend: 'Choose a quiet phrase',
    chips: [
      ['quiet night', 'moon'],
      ['long day', 'dawn'],
      ['distant sea', 'sea'],
      ['warm tea', 'teacup'],
    ],
    inputLabel: 'Or type your own short word (up to 24 characters)',
    inputPlaceholder: 'e.g. quiet night',
    privacyNote: 'Nothing you type is saved or printed on the postcard, only the ink mood.',
    inkTonePrefix: 'Ink tone',
    inkInitLabel: '0% · light',
    grindBtn: 'Grind ink',
    offerBtn: 'Offer in ink',
    nightCaption: 'Ink is loosening slowly into tonight’s dream…',
    stage2H: 'Morning hanji dream postcard',
    postcardLabel: '1080 by 1920 9:16 hanji dream postcard preview',
    postcardNote: 'A 1080×1920 hanji postcard carrying only the marbled ink and seal, never the words you typed.',
    saveBtn: 'Save Hanji Postcard (9:16 PNG)',
    shareBtn: 'Share postcard',
    againBtn: 'Open another night’s dream',
    stage3H: 'Wake up to a quiet hanji postcard',
    stage3Lead: 'Type one word on the keyboard at night, and Mongmangi leaves a dream card by morning.',
    ctaBtn: 'Join the Android closed test',
    iosCta: 'On iPhone? Go straight to the launch alert form',
    ctaNote: 'Free to download · Zero cookies or tracking · Skip a night anytime',
    homeLink: 'About Mongmangi',
  },
};

export const TRY_CSS = [
  'main:has(#try-app){padding-top:.45rem}',
  '.try-head,.try-tone-row,.try-chips,.try-field{margin:0 0 .4rem}',
  '.try-head h1{font-size:clamp(1.375rem,4.2vw,2.25rem);line-height:1.2;margin:0 0 .125rem}',
  '.try-head p{margin:0;max-width:36rem;font-size:.875rem;line-height:1.4}',
  '.try-card,.try-cta-card{border:1px solid var(--line);border-radius:1rem;box-shadow:0 12px 32px rgba(43,34,25,.045)}',
  '.try-card{background:var(--card);padding:.7rem .875rem .8rem;margin-bottom:1.125rem}',
  '.try-card h2{margin:0 0 .35rem;font-size:clamp(1.05rem,2.2vw,1.375rem)}',
  '.try-stage-wrap{position:relative;margin:0 auto .35rem;width:100%;max-width:19.5rem;aspect-ratio:11/5;border-radius:.75rem;overflow:hidden;border:1px solid var(--line);background:var(--card);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}',
  '.try-stage-wrap[data-dragging="1"]{cursor:grabbing}',
  '.try-stage-wrap:focus-visible,.try-chip:focus-visible,.try-input:focus-visible,.try-btn:focus-visible,.try-btn-sub:focus-visible{outline:3px solid var(--focus);outline-offset:3px}',
  '.try-stage-canvas{display:block;width:100%;height:100%}',
  '.try-canvas-hint{position:absolute;left:.625rem;right:.625rem;bottom:.375rem;text-align:center;font-size:.75rem;color:var(--muted);pointer-events:none;opacity:.88}',
  '.try-stage-wrap[data-phase="night"] .try-canvas-hint,.try-stage-wrap[data-ground="1"] .try-canvas-hint{opacity:0}',
  `.try-night-veil{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:.875rem;background:rgba(18,24,38,.78);color:${MIDS_WEB_COLORS.light.card.hex};font-size:.9375rem;text-align:center;opacity:0;pointer-events:none}`,
  '.try-stage-wrap[data-phase="night"] .try-night-veil{opacity:1}',
  '.try-tone-row{display:flex;align-items:center;justify-content:center;gap:.5rem;font-size:.875rem;color:var(--soft)}',
  '.try-meter{position:relative;width:5.5rem;height:.4rem;border-radius:999px;background:var(--line);overflow:hidden;display:inline-block}',
  '.try-meter-fill{position:absolute;inset:0 auto 0 0;width:0%;background:var(--ink);border-radius:999px}',
  '.try-chips-label,.try-field label{display:block;font-size:.8125rem;line-height:1.35;font-weight:700;color:var(--ink);margin:0 0 .2rem}',
  '.try-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.375rem}',
  '.try-chip,.try-btn,.try-btn-sub{appearance:none;font:inherit;font-size:.9375rem;display:inline-flex;align-items:center;justify-content:center;min-height:3rem;min-width:3rem;border-radius:3rem;cursor:pointer;max-width:100%}',
  '.try-chip{padding:.375rem .75rem;border:1.5px solid var(--ui-border);background:var(--card);color:var(--ink)}',
  '.try-chip:hover{border-color:var(--ink)}',
  '.try-chip[aria-pressed="true"]{background:var(--ink);color:var(--card);border-color:var(--ink)}',
  '.try-input{font:inherit;width:100%;min-height:3rem;padding:.5rem .875rem;border:1.5px solid var(--ui-border);border-radius:.625rem;background:var(--card);color:var(--ink);font-size:1rem}',
  '.try-input::placeholder{color:var(--muted)}',
  '.try-privacy{font-size:.75rem;line-height:1.35;color:var(--soft);margin:.15rem 0 0}',
  '.try-actions{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:.5rem;margin:.35rem 0 0}',
  '.try-btn,.try-btn-sub{padding:.5rem .875rem;font-weight:700;border:1.5px solid var(--ink);text-decoration:none;text-align:center;overflow-wrap:anywhere}',
  '.try-btn{background:var(--ink);color:var(--paper)}',
  `.try-btn:hover{background:${MIDS_WEB_COLORS.light.warmInkShadow.hex}}`,
  '.try-btn-sub{background:var(--card);color:var(--ink)}',
  '.try-btn-sub:hover{background:var(--paper)}',
  '.try-btn:disabled,.try-btn-sub:disabled{opacity:.56;cursor:default}',
  '.try-status{min-height:1.35rem;font-size:.875rem;color:var(--soft);margin:.375rem 0 .75rem}',
  '.try-postcard-frame{margin:0 auto .875rem;width:100%;max-width:21.5rem;border-radius:.625rem;overflow:hidden;box-shadow:0 18px 44px rgba(43,34,25,.12);border:1px solid var(--line);background:var(--paper)}',
  '.try-postcard-canvas{display:block;width:100%;height:auto;aspect-ratio:9/16}',
  '.try-postcard-meta{text-align:center;font-size:.9375rem;color:var(--soft);margin:0 0 .875rem}',
  '.try-result-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.625rem}',
  '.try-cta-card{background:var(--card);padding:1.375rem 1.125rem}',
  '.try-cta-card h2{margin:0 0 .5rem;font-size:clamp(1.25rem,2.4vw,1.5rem)}',
  '.try-cta-card p{margin:0 0 .875rem}',
  '.try-cta-card .ios-alt{margin:.25rem 0}',
  '.try-cta-note{font-size:.875rem;margin:.625rem 0 0!important}',
  '.try-card[hidden],.try-btn-sub[hidden]{display:none}',
  '@media(max-width:43.99rem){body:has(#try-app) header{flex-wrap:nowrap;padding:.125rem min(1rem,3.5vw);gap:.375rem}body:has(#try-app) .home{flex:0 0 auto;white-space:nowrap;font-size:.9375rem}body:has(#try-app) nav{min-width:0;flex:1 1 auto;overflow-x:auto;scrollbar-width:none;mask-image:linear-gradient(90deg,#000 88%,transparent)}body:has(#try-app) nav::-webkit-scrollbar{display:none}body:has(#try-app) nav ul{flex-wrap:nowrap;gap:.125rem;font-size:.875rem;width:max-content;padding-right:.75rem}body:has(#try-app) nav a{white-space:nowrap;padding:.25rem .4375rem}}',
  '@media(min-width:44rem){body:has(#try-app) header{max-width:58rem;flex-wrap:nowrap;padding-top:.5rem;padding-bottom:.5rem}body:has(#try-app) .home,body:has(#try-app) nav a{white-space:nowrap}body:has(#try-app) nav ul{flex-wrap:nowrap;gap:0 .5rem}main:has(#try-app){padding-top:1.75rem}.try-head{margin-bottom:.75rem}.try-head p{font-size:.9375rem;line-height:1.55}.try-card{padding:1.5rem 1.875rem}.try-stage-wrap{max-width:24rem;aspect-ratio:2/1;margin-bottom:.5rem}.try-chips{display:flex;flex-wrap:wrap;gap:.5rem}.try-actions{display:flex;flex-wrap:wrap;gap:.625rem}.try-btn,.try-btn-sub{padding:.625rem 1.375rem}.try-cta-card{padding:1.875rem 2rem}}',
  `@media(prefers-reduced-motion:no-preference){.try-night-veil,.try-canvas-hint{transition:opacity var(--dur-reveal) ease}.try-meter-fill{transition:width var(--dur-settle) ${MIDS_WEB_MOTION.easeHanji}}.try-chip,.try-btn,.try-btn-sub{transition:background-color var(--dur-impact) ease,border-color var(--dur-impact) ease,color var(--dur-impact) ease}.try-card.try-bloom-enter{opacity:0;transform:translateY(12px) scale(.985)}.try-card.try-bloom-ready{opacity:1;transform:none;transition:opacity var(--dur-ripple) ${MIDS_WEB_MOTION.easeHanji},transform var(--dur-ripple) ${MIDS_WEB_MOTION.easeHanji}}}`,
].join('');

export function renderTryBody({ lang, scope, ui, pathOf }) {
  const c = COPY[lang];
  const recruitHref = pathOf('/recruit', lang, scope);
  const chipsHtml = c.chips
    .map(
      ([label, motif], i) =>
        `<button type="button" class="try-chip" data-chip="${esc(label)}" data-motif="${esc(motif)}" aria-pressed="${i === 0 ? 'true' : 'false'}">${esc(label)}</button>`,
    )
    .join('');

  return `<section class="try-head" aria-labelledby="try-h1"><h1 id="try-h1">${esc(c.h1)}</h1><p>${esc(c.lead)}</p></section>
<div id="try-app" data-lang="${lang}" data-recruit-base="${esc(recruitHref)}">
<section id="try-stage" class="try-card" aria-labelledby="try-stage-h"><h2 id="try-stage-h">${esc(c.stage1H)}</h2>
<div id="try-canvas-wrap" class="try-stage-wrap" role="button" tabindex="0" aria-label="${esc(c.canvasLabel)}" data-phase="idle" data-ground="0" data-dragging="0"><canvas id="try-mong-canvas" class="try-stage-canvas" width="600" height="300" aria-hidden="true"></canvas><div class="try-canvas-hint" aria-hidden="true">${esc(c.canvasHint)}</div><div class="try-night-veil" aria-hidden="true">${esc(c.nightCaption)}</div></div>
<p class="try-tone-row"><span>${esc(c.inkTonePrefix)}</span><span class="try-meter" aria-hidden="true"><span id="try-meter-fill" class="try-meter-fill"></span></span><strong id="try-tone-label">${esc(c.inkInitLabel)}</strong></p>
<p class="try-chips-label" id="try-chips-legend">${esc(c.chipsLegend)}</p>
<div class="try-chips" role="group" aria-labelledby="try-chips-legend">${chipsHtml}</div>
<div class="try-field"><label for="try-word">${esc(c.inputLabel)}</label><input id="try-word" class="try-input" type="text" maxlength="24" autocomplete="off" spellcheck="false" placeholder="${esc(c.inputPlaceholder)}"><p class="try-privacy">${esc(c.privacyNote)}</p></div>
<div class="try-actions"><button type="button" id="try-grind-btn" class="try-btn-sub">${esc(c.grindBtn)}</button><button type="button" id="try-offer-btn" class="try-btn">${esc(c.offerBtn)}</button></div>
</section>
<section id="try-result" class="try-card" aria-labelledby="try-result-h" hidden><h2 id="try-result-h">${esc(c.stage2H)}</h2>
<div class="try-postcard-frame"><canvas id="try-postcard" class="try-postcard-canvas" width="1080" height="1920" role="img" aria-label="${esc(c.postcardLabel)}"></canvas></div>
<p class="try-postcard-meta" id="try-postcard-caption">${esc(c.postcardNote)}</p>
<div class="try-result-actions"><button type="button" id="try-save-btn" class="try-btn">${esc(c.saveBtn)}</button><button type="button" id="try-share-btn" class="try-btn-sub" hidden>${esc(c.shareBtn)}</button><button type="button" id="try-again-btn" class="try-btn-sub">${esc(c.againBtn)}</button></div>
</section>
<p id="try-status" class="try-status" role="status" aria-live="polite"></p>
<section id="try-cta" class="try-cta-card" aria-labelledby="try-cta-h"><h2 id="try-cta-h">${esc(c.stage3H)}</h2>
<p>${esc(c.stage3Lead)}</p>
<p><a id="try-recruit-cta" class="btn" href="${esc(recruitHref)}">${esc(c.ctaBtn)}</a></p>
<p class="ios-alt"><a id="try-ios-cta" href="${esc(recruitHref)}#apply">${esc(c.iosCta)}</a></p>
<p class="try-cta-note">${esc(c.ctaNote)}</p>
<ul class="links"><li><a href="${pathOf('/', lang, scope)}">${esc(c.homeLink)}</a></li><li><a href="${pathOf('/facts', lang, scope)}">${esc(ui.factsH)}</a></li><li><a href="${pathOf('/privacy', lang, scope)}">${esc(ui.nav[3][1])}</a></li></ul>
</section>
</div>`;
}
