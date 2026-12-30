// Wave 9A-2: mongmang.ink & /recruit/ 4대 인터랙티브 웹 연출 회귀 테스트(Node VM 실구동).
// 1. 히어로 몽망이 탭/호버/키보드 반응 (Anticipation -> Impact -> Settle + 먹물 파동 링 + KO/EN 5종 인사 + 연타 쿨다운/타이머 정리)
// 2. 한지 카드 스크롤 리빌 (IntersectionObserver + GPU transform/opacity 0-CLS + No-JS/구형/reduced-motion 가시성 불변 + unobserve)
// 3. /recruit/ & /en/recruit/ 초대 링크 복사 버튼 (3단계 클립보드 폴백 + 체크마크 SVG stroke-dashoffset 드로우 + 스프링 토스트 + utm/inapp 무충돌)
// 4. prefers-reduced-motion: reduce 안전 폴백 + 라이트/다크 WCAG AAA (>=7.0:1) & SC 1.4.11 (>=3.0:1) 명암비 + strict CSP
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { build, visibleText } from '../scripts/build.mjs';
import { RECRUIT_FORM_URL, RECRUIT_GROUP_URL } from '../scripts/recruit.mjs';

const PAGES_ENV = { SITE_SCOPE: 'pages', PRIVACY_OFFICER: '시험상호', POLICY_EFFECTIVE_DATE: '2026-12-30' };
const dirs = [];
const makeBuild = (env = PAGES_ENV) => {
  const d = mkdtempSync(join(tmpdir(), 'web-wave9-'));
  dirs.push(d);
  const out = join(d, 'out');
  build({ env, outDir: out });
  return { out, read: (p) => readFileSync(join(out, p), 'utf8') };
};
afterAll(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const pages = makeBuild();

const lum = (hex) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
const styleOf = (html) => /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '';
const mainOf = (html) => /<main id="main">([\s\S]*?)<\/main>/.exec(html)?.[1] ?? '';

const RC1_BANNED_RULES = [
  { label: '느낌표 금지', re: /[!！]/ },
  { label: '이모지 금지', re: /\p{Extended_Pictographic}/u },
  {
    label: '효능·정신건강 표현 금지',
    re: /힐링|치유|(?<![가-힣])위로(?:하|해|했|합|받|되|됨|될|된|가|를|의|와|\s*$|,)|명상|마음\s*건강|스트레스|불안|우울|감정|일기|\bzen\b|\brelax(?:ing|ation)?\b|\btherapy\b|\bmental\s+health\b|\bmood\b|\bjournal(?:ing)?\b/i,
  },
  { label: '죄책감·벌칙·스트릭 압박 표현 금지', re: /죄책감|벌칙|스트릭|연속\s*기록|\bguilt(?:y)?\b|\bpenalt(?:y|ies)\b|\bpunish(?:ment|ing|ed)?\b|\bstreaks?\b/i },
  {
    label: 'QA-3 코칭 어투 금지',
    re: /잘했어|힘내|화이팅|파이팅|해보세요|잊지\s*마|노력해|할\s*수\s*있|you\s+can\s+do|keep\s+going|great\s+job|don't\s+forget|try\s+harder/i,
  },
];

function makeFakeElement(tag, attrs = {}, rectTop = 0) {
  const attrMap = new Map(Object.entries(attrs));
  const listeners = new Map();
  const classes = new Set((attrs.class ?? '').split(/\s+/).filter(Boolean));
  const children = [];
  const el = {
    tagName: tag.toUpperCase(),
    textContent: '',
    value: '',
    hidden: false,
    style: {},
    children,
    classList: {
      add: (...cs) => cs.forEach((c) => classes.add(c)),
      remove: (...cs) => cs.forEach((c) => classes.delete(c)),
      contains: (c) => classes.has(c),
    },
    getAttribute: (k) => (attrMap.has(k) ? attrMap.get(k) : null),
    setAttribute: (k, v) => {
      attrMap.set(k, String(v));
    },
    removeAttribute: (k) => attrMap.delete(k),
    addEventListener: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    removeEventListener: (ev, fn) => {
      const list = listeners.get(ev) ?? [];
      listeners.set(
        ev,
        list.filter((f) => f !== fn),
      );
    },
    dispatch: (ev, eventObj = {}) => {
      const list = listeners.get(ev) ?? [];
      for (const fn of [...list]) fn(eventObj);
    },
    getBoundingClientRect: () => ({ top: rectTop, bottom: rectTop + 120, left: 0, width: 320, height: 120 }),
    querySelector: (sel) => {
      if (sel === '.hero-ink-ripple') return children.find((c) => c.classList.contains('hero-ink-ripple')) ?? null;
      if (sel === '.copy-btn-label') return children.find((c) => c.classList.contains('copy-btn-label')) ?? null;
      return null;
    },
    appendChild: (c) => {
      children.push(c);
      return c;
    },
    removeChild: (c) => {
      const i = children.indexOf(c);
      if (i >= 0) children.splice(i, 1);
      return c;
    },
    focus: () => {},
    select: () => {},
    setSelectionRange: () => {},
  };
  return el;
}

function createStagingVm({
  lang = 'ko',
  hasHero = true,
  hasRecruitCopy = false,
  revealRects = [100, 900, 1400],
  reducedMotion = false,
  withIntersectionObserver = true,
  locationHref = 'https://mongmang.ink/',
  locationSearch = '',
  canonicalHref = 'https://mongmang.ink/recruit/',
  clipboardImpl = undefined,
  execCommandResult = true,
  execCommandThrows = false,
  ioObserveThrowAt = -1,
  rectNull = false,
  usePerformanceNow = false,
} = {}) {
  let nowMs = 1000;
  let perfNowMs = 1000;
  let nextTimerId = 1;
  const timers = new Map();
  let createdTimers = 0;
  let clearedTimers = 0;

  const setTimeoutFake = (fn, ms = 0) => {
    const id = nextTimerId++;
    createdTimers++;
    timers.set(id, { fn, at: nowMs + ms });
    return id;
  };
  const clearTimeoutFake = (id) => {
    if (timers.has(id)) {
      timers.delete(id);
      clearedTimers++;
    }
  };
  const advanceTime = (ms) => {
    const target = nowMs + ms;
    while (true) {
      let earliestId = null;
      let earliestAt = Infinity;
      for (const [id, entry] of timers.entries()) {
        if (entry.at <= target && entry.at < earliestAt) {
          earliestAt = entry.at;
          earliestId = id;
        }
      }
      if (earliestId === null) break;
      const entry = timers.get(earliestId);
      timers.delete(earliestId);
      const delta = entry.at - nowMs;
      nowMs = entry.at;
      perfNowMs += delta;
      entry.fn();
    }
    perfNowMs += target - nowMs;
    nowMs = target;
  };
  const shiftWallClock = (deltaMs) => {
    nowMs += deltaMs;
  };

  const docEl = makeFakeElement('html', { lang });
  const body = makeFakeElement('body');
  const stage = hasHero ? makeFakeElement('figure', { class: 'hero-stage', 'data-mongmangi': '', 'data-lang': lang }) : null;
  const ripple = hasHero ? makeFakeElement('span', { class: 'hero-ink-ripple' }) : null;
  if (stage && ripple) stage.appendChild(ripple);
  const greeting = hasHero ? makeFakeElement('p', { id: 'hero-greeting', class: 'hero-greeting', role: 'status', 'aria-live': 'polite', 'data-visible': '0' }) : null;

  const copyBtn = hasRecruitCopy ? makeFakeElement('button', { id: 'recruit-copy-btn', class: 'recruit-copy-btn', 'data-copy-invite': '', 'data-copied': '0' }) : null;
  const copyLabel = hasRecruitCopy ? makeFakeElement('span', { class: 'copy-btn-label' }) : null;
  if (copyBtn && copyLabel) {
    copyLabel.textContent = lang === 'en' ? 'Copy invite link' : '초대 링크 복사하기';
    copyBtn.appendChild(copyLabel);
  }
  const copyToast = hasRecruitCopy ? makeFakeElement('span', { id: 'recruit-copy-toast', class: 'recruit-toast', role: 'status', 'aria-live': 'polite', 'data-state': 'idle' }) : null;
  const copyManual = hasRecruitCopy ? makeFakeElement('div', { id: 'recruit-copy-manual', class: 'recruit-copy-manual' }) : null;
  if (copyManual) copyManual.hidden = true;
  const copyManualCode = hasRecruitCopy ? makeFakeElement('code', { id: 'recruit-copy-url' }) : null;

  const revealNodes = revealRects.map((top, i) => {
    const node = makeFakeElement('li', { 'data-reveal': '', id: `rev-${i}` }, top);
    if (rectNull) node.getBoundingClientRect = () => null;
    return node;
  });
  const canonicalEl = makeFakeElement('link', { rel: 'canonical', href: canonicalHref });

  const winListeners = new Map();
  const mqListeners = new Set();
  const mq = {
    matches: reducedMotion,
    addEventListener: (_ev, fn) => mqListeners.add(fn),
    removeEventListener: (_ev, fn) => mqListeners.delete(fn),
  };

  let ioCallback = null;
  const ioObserved = new Set();
  const ioUnobserved = [];
  let ioDisconnected = false;

  let observeCallCount = 0;
  const FakeIO = withIntersectionObserver
    ? class {
        constructor(cb) {
          ioCallback = cb;
        }
        observe(el) {
          if (ioObserveThrowAt >= 0 && observeCallCount === ioObserveThrowAt) {
            throw new Error('Simulated IO.observe failure');
          }
          observeCallCount++;
          ioObserved.add(el);
        }
        unobserve(el) {
          ioObserved.delete(el);
          ioUnobserved.push(el);
        }
        disconnect() {
          ioObserved.clear();
          ioDisconnected = true;
        }
      }
    : undefined;

  let execCommandCalls = 0;
  let lastTextareaValue = null;
  const doc = {
    readyState: 'complete',
    documentElement: docEl,
    body,
    getElementById: (id) => {
      if (id === 'hero-greeting') return greeting;
      if (id === 'recruit-copy-btn') return copyBtn;
      if (id === 'recruit-copy-toast') return copyToast;
      if (id === 'recruit-copy-manual') return copyManual;
      if (id === 'recruit-copy-url') return copyManualCode;
      return null;
    },
    querySelector: (sel) => {
      if (sel === '[data-mongmangi]') return stage;
      if (sel === 'link[rel="canonical"]') return canonicalEl;
      if (sel === '[data-copy-invite]') return copyBtn;
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel === '[data-reveal]') return revealNodes;
      return [];
    },
    createElement: (tag) => {
      const created = makeFakeElement(tag);
      if (tag === 'textarea') {
        const origSelect = created.select;
        created.select = () => {
          lastTextareaValue = created.value;
          origSelect();
        };
      }
      return created;
    },
    execCommand: (cmd) => {
      if (cmd !== 'copy') return false;
      execCommandCalls++;
      if (execCommandThrows) throw new Error('execCommand blocked');
      return execCommandResult;
    },
    addEventListener: () => {},
  };

  const win = {
    innerHeight: 700,
    matchMedia: () => mq,
    addEventListener: (ev, fn) => {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    },
    removeEventListener: () => {},
    dispatch: (ev) => {
      for (const fn of winListeners.get(ev) ?? []) fn();
    },
  };

  const ctx = {
    URL,
    URLSearchParams,
    Date: { now: () => nowMs },
    ...(usePerformanceNow ? { performance: { now: () => perfNowMs } } : {}),
    setTimeout: setTimeoutFake,
    clearTimeout: clearTimeoutFake,
    document: doc,
    window: win,
    navigator: clipboardImpl ? { clipboard: clipboardImpl } : {},
    location: { href: locationHref, search: locationSearch },
    IntersectionObserver: FakeIO,
  };
  ctx.globalThis = ctx;

  return {
    ctx,
    docEl,
    body,
    stage,
    ripple,
    greeting,
    copyBtn,
    copyLabel,
    copyToast,
    copyManual,
    copyManualCode,
    revealNodes,
    advanceTime,
    shiftWallClock,
    getActiveTimers: () => timers.size,
    getTimerStats: () => ({ createdTimers, clearedTimers, active: timers.size }),
    getExecCommandCalls: () => execCommandCalls,
    getLastTextareaValue: () => lastTextareaValue,
    getIoState: () => ({ observed: [...ioObserved], unobserved: [...ioUnobserved], disconnected: ioDisconnected }),
    triggerIntersect: (el) => ioCallback?.([{ target: el, isIntersecting: true }]),
    emitReducedMotion: (matches) => {
      mq.matches = matches;
      for (const fn of mqListeners) fn({ matches });
    },
    dispatchPageHide: () => win.dispatch('pagehide'),
    run: (code) => vm.runInNewContext(code, ctx),
  };
}

describe('Wave 9A-2 보안 · CSP · 번들 예산 · 정적 헤더 검증', () => {
  it('/js/hero-staging.js가 존재하고 <=12KB·금지 API 0·외부 URL 0이며 /, /en/, /recruit/, /en/recruit/에 defer 로드 및 _headers 캐시 규칙이 적용된다', () => {
    const jsPath = join(pages.out, 'js/hero-staging.js');
    expect(existsSync(jsPath), 'js/hero-staging.js built').toBe(true);
    expect(statSync(jsPath).size).toBeLessThanOrEqual(12 * 1024);
    const js = pages.read('js/hero-staging.js');
    expect(js).not.toMatch(/document\.cookie|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|document\.write|\beval\(|new Function|https?:\/\//);

    for (const f of ['index.html', 'en/index.html', 'recruit/index.html', 'en/recruit/index.html']) {
      const h = pages.read(f);
      expect(h, f).toContain('<script src="/js/hero-staging.js" defer></script>');
      expect(h, f).toContain("script-src 'self'");
      expect(h, f).not.toMatch(/\son[a-z]+=/i);
      expect(h, f).not.toMatch(/fonts\.(?:googleapis|gstatic)|cloudflareinsights|beacon\.min\.js|googletagmanager/i);
    }

    const cf = pages.read('_headers');
    expect(cf).toContain('/js/hero-staging.js\n  ! Cache-Control\n  Cache-Control: public, max-age=3600');
  });
});

describe('축 1: 히어로 몽망이 탭/호버/키보드 반응 (Anticipation -> Impact -> Settle + 5종 인사 + 연타 쿨다운)', () => {
  it('홈 HTML(/ · /en/): role="button"·tabindex="0"·aria-label·.hero-ink-ripple·#hero-greeting(role="status" aria-live="polite" 고정 높이 0-CLS) 완비', () => {
    for (const f of ['index.html', 'en/index.html']) {
      const h = pages.read(f);
      const css = styleOf(h);
      expect(h, f).toMatch(/<figure[^>]*class="hero-stage"[^>]*role="button"[^>]*tabindex="0"[^>]*aria-label="[^"]+"/);
      expect(h, f).toContain('class="hero-ink-ripple"');
      expect(h, f).toMatch(/id="hero-greeting"[^>]*role="status"[^>]*aria-live="polite"/);
      // 0-CLS 고정 예약 영역 & 부피 보존 스쿼시&스트레치 GPU transform
      expect(css, f).toMatch(/\.hero-greeting\{[^}]*min-height:\s*[2-9](?:\.\d+)?rem/);
      expect(css, f).toContain('data-stage-phase="anticipation"');
      expect(css, f).toContain('data-stage-phase="impact"');
      expect(css, f).toContain('data-stage-phase="settle"');
      expect(css, f).toContain('scale(');
    }
  });

  it('VM 실구동: 탭/Enter/Space 시 Anticipation -> Impact(파동 링) -> Settle -> Rest 순환, KO/EN 5종 인사 대칭(금지어·코칭어투·EN한글 0건)', () => {
    const js = pages.read('js/hero-staging.js');

    for (const lang of ['ko', 'en']) {
      const env = createStagingVm({ lang, hasHero: true, reducedMotion: false });
      env.run(js);

      const seen = [];
      // 1) Click triggers Anticipation -> Impact -> Settle -> Rest
      env.stage.dispatch('click');
      expect(env.stage.getAttribute('data-stage-phase'), `${lang}: anticipation`).toBe('anticipation');

      env.advanceTime(95);
      expect(env.stage.getAttribute('data-stage-phase'), `${lang}: impact`).toBe('impact');
      expect(env.ripple.getAttribute('data-ripple'), `${lang}: ripple active`).toBe('active');
      expect(env.greeting.getAttribute('data-visible'), `${lang}: greeting visible`).toBe('1');
      seen.push(env.greeting.textContent);

      env.advanceTime(190);
      expect(env.stage.getAttribute('data-stage-phase'), `${lang}: settle`).toBe('settle');

      env.advanceTime(260);
      expect(env.stage.getAttribute('data-stage-phase'), `${lang}: rest`).toBe('rest');

      // 2) Keyboard Enter & Space advance through remaining greetings (5 total, then wraps)
      for (let i = 0; i < 4; i++) {
        env.advanceTime(500);
        let prevented = false;
        env.stage.dispatch('keydown', {
          key: i % 2 === 0 ? 'Enter' : ' ',
          preventDefault: () => {
            prevented = true;
          },
        });
        expect(prevented, `${lang}: key preventDefault`).toBe(true);
        env.advanceTime(120);
        seen.push(env.greeting.textContent);
      }

      // 5 distinct greetings, then 6th wraps back to 1st
      expect(new Set(seen).size, `${lang}: 5 distinct greetings`).toBe(5);
      env.advanceTime(500);
      env.stage.dispatch('click');
      env.advanceTime(120);
      expect(env.greeting.textContent, `${lang}: cycles back to first`).toBe(seen[0]);

      // Tone & zero-Hangul-in-EN check
      for (const line of seen) {
        expect(line.trim().length, `${lang}: non-empty`).toBeGreaterThan(6);
        for (const rule of RC1_BANNED_RULES) {
          expect(line, `${lang}: ${rule.label} -> ${line}`).not.toMatch(rule.re);
        }
        if (lang === 'en') {
          expect(line, `EN greeting zero Hangul: ${line}`).not.toMatch(/[가-힣ㄱ-ㅎㅏ-ㅣ]/);
        }
      }

      // Hover state toggles cleanly on mouse pointer only
      env.stage.dispatch('pointerenter', { pointerType: 'mouse' });
      expect(env.stage.getAttribute('data-stage-hover'), `${lang}: hover on`).toBe('1');
      env.stage.dispatch('pointerleave', { pointerType: 'mouse' });
      expect(env.stage.getAttribute('data-stage-hover'), `${lang}: hover off`).toBe('0');

      env.dispatchPageHide();
      expect(env.getActiveTimers(), `${lang}: zero timers leaked on pagehide`).toBe(0);
    }
  });

  it('연타(rapid spam) 시 쿨다운으로 중복 트리거를 차단하고 이전 타이머를 정리해 메모리 누수가 0건이다', () => {
    const js = pages.read('js/hero-staging.js');
    const env = createStagingVm({ lang: 'ko', hasHero: true, reducedMotion: false });
    env.run(js);

    env.stage.dispatch('click');
    env.advanceTime(100);
    const firstGreeting = env.greeting.textContent;
    expect(firstGreeting).toBeTruthy();

    // 5 rapid clicks within 120ms (all inside cooldown)
    for (let i = 0; i < 5; i++) {
      env.advanceTime(20);
      env.stage.dispatch('click');
    }
    expect(env.greeting.textContent, 'greeting must not jump during cooldown').toBe(firstGreeting);
    expect(env.getActiveTimers(), 'bounded active timers').toBeLessThanOrEqual(3);

    // After cooldown expires, next click advances exactly once and cleans prior hide timers
    env.advanceTime(500);
    env.stage.dispatch('click');
    env.advanceTime(100);
    expect(env.greeting.textContent).not.toBe(firstGreeting);

    // Let all animations & greeting auto-hide finish
    env.advanceTime(6000);
    expect(env.getActiveTimers(), 'all timers settled').toBe(0);
  });
});

describe('축 2: 한지 카드 스크롤 리빌 (IntersectionObserver + GPU transform/opacity · 0-CLS · No-JS 가시성 불변)', () => {
  it('홈(/·/en/)과 모집(/recruit/·/en/recruit/) 주요 한지 카드에 data-reveal이 있고 기본 CSS는 opacity:1(No-JS 은닉 0)이며 GPU 속성만 애니메이션한다', () => {
    for (const f of ['index.html', 'en/index.html', 'recruit/index.html', 'en/recruit/index.html']) {
      const h = pages.read(f);
      const css = styleOf(h);
      const count = (h.match(/\bdata-reveal\b/g) ?? []).length;
      expect(count, `${f}: data-reveal elements`).toBeGreaterThanOrEqual(6);
      expect(css, f).toContain('html.js-reveal-ready [data-reveal="pending"]');
      expect(css, f).toContain('html.js-reveal-ready [data-reveal="visible"]');
      // Base CSS outside js-reveal-ready must NOT hide [data-reveal]
      expect(css, f).not.toMatch(/(?:^|[}])\[data-reveal[^\]]*\]\{[^}]*opacity:\s*0/);
      // Transition on reveal only uses GPU composited opacity + transform
      const revRule = /html\.js-reveal-ready \[data-reveal="visible"\]\{([^}]+)\}/.exec(css)?.[1] ?? '';
      expect(revRule, f).toContain('opacity');
      expect(revRule, f).toContain('transform');
      expect(revRule, f).not.toMatch(/height|margin|padding|top|left|width/);
    }
  });

  it('VM 실구동: 뷰포트 아래 카드만 pending 관찰 -> 교차 시 visible 전환 및 unobserve() 해제 -> 전부 완료 시 disconnect()', () => {
    const js = pages.read('js/hero-staging.js');
    const env = createStagingVm({ hasHero: false, revealRects: [120, 950, 1450], reducedMotion: false, withIntersectionObserver: true });
    env.run(js);

    expect(env.docEl.classList.contains('js-reveal-ready')).toBe(true);
    // Above-the-fold node stays immediately visible and is not observed
    expect(env.revealNodes[0].getAttribute('data-reveal')).toBe('visible');
    expect(env.revealNodes[1].getAttribute('data-reveal')).toBe('pending');
    expect(env.revealNodes[2].getAttribute('data-reveal')).toBe('pending');
    expect(env.getIoState().observed).toEqual([env.revealNodes[1], env.revealNodes[2]]);

    // Reveal first below-the-fold card
    env.triggerIntersect(env.revealNodes[1]);
    expect(env.revealNodes[1].getAttribute('data-reveal')).toBe('visible');
    expect(env.getIoState().unobserved).toContain(env.revealNodes[1]);
    expect(env.getIoState().disconnected).toBe(false);

    // Reveal last card -> observer disconnects
    env.triggerIntersect(env.revealNodes[2]);
    expect(env.revealNodes[2].getAttribute('data-reveal')).toBe('visible');
    expect(env.getIoState().unobserved).toContain(env.revealNodes[2]);
    expect(env.getIoState().disconnected).toBe(true);
  });

  it('No-JS/구형 브라우저(IntersectionObserver 미지원) 및 prefers-reduced-motion: reduce에서는 카드를 절대 숨기지 않는다', () => {
    const js = pages.read('js/hero-staging.js');

    // 1) No IntersectionObserver
    const oldEnv = createStagingVm({ hasHero: false, revealRects: [950, 1450], withIntersectionObserver: false, reducedMotion: false });
    oldEnv.run(js);
    expect(oldEnv.docEl.classList.contains('js-reveal-ready')).toBe(false);
    for (const n of oldEnv.revealNodes) expect(n.getAttribute('data-reveal')).not.toBe('pending');

    // 2) Reduced motion enabled on load
    const rmEnv = createStagingVm({ hasHero: false, revealRects: [950, 1450], withIntersectionObserver: true, reducedMotion: true });
    rmEnv.run(js);
    expect(rmEnv.docEl.classList.contains('js-reveal-ready')).toBe(false);
    for (const n of rmEnv.revealNodes) expect(n.getAttribute('data-reveal')).not.toBe('pending');

    // 3) Switching to reduced motion mid-session reveals all pending nodes and disconnects observer
    const midEnv = createStagingVm({ hasHero: false, revealRects: [950, 1450], withIntersectionObserver: true, reducedMotion: false });
    midEnv.run(js);
    expect(midEnv.revealNodes[0].getAttribute('data-reveal')).toBe('pending');
    midEnv.emitReducedMotion(true);
    expect(midEnv.docEl.classList.contains('js-reveal-ready')).toBe(false);
    expect(midEnv.revealNodes[0].getAttribute('data-reveal')).toBe('visible');
    expect(midEnv.revealNodes[1].getAttribute('data-reveal')).toBe('visible');
    expect(midEnv.getIoState().disconnected).toBe(true);
  });
});

describe('축 3: /recruit/ & /en/recruit/ 초대 링크 복사 체크마크 SVG 드로우 + 스프링 토스트 + 3단계 클립보드 폴백', () => {
  it('/recruit/ & /en/recruit/ HTML/CSS: 복사 버튼(>=48px)·인라인 SVG 체크마크(stroke-dashoffset)·스프링 토스트(role="status" aria-live="polite") 완비', () => {
    for (const f of ['recruit/index.html', 'en/recruit/index.html']) {
      const h = pages.read(f);
      const css = styleOf(h);
      expect(h, f).toContain('id="recruit-copy-btn"');
      expect(h, f).toContain('data-copy-invite');
      expect(h, f).toContain('class="copy-check-path"');
      expect(h, f).toMatch(/id="recruit-copy-toast"[^>]*role="status"[^>]*aria-live="polite"/);
      expect(h, f).toContain('id="recruit-copy-manual"');
      expect(css, f).toMatch(/\.recruit-copy-btn\{[^}]*min-height:\s*3rem/);
      expect(css, f).toContain('stroke-dasharray');
      expect(css, f).toContain('stroke-dashoffset');
      expect(css, f).toMatch(/\.recruit-toast[^}]*cubic-bezier\(/);
    }
  });

  it('VM 실구동: 3단계 클립보드 복사(Tier 1 Clipboard API -> Tier 2 execCommand -> Tier 3 수동 선택 안내) KO/EN 모두 정상 동작한다', async () => {
    const js = pages.read('js/hero-staging.js');

    for (const [lang, canon] of [
      ['ko', 'https://mongmang.ink/recruit/'],
      ['en', 'https://mongmang.ink/en/recruit/'],
    ]) {
      // Tier 1: navigator.clipboard.writeText succeeds (and preserves valid utm_source)
      let copiedText = '';
      const t1 = createStagingVm({
        lang,
        hasHero: false,
        hasRecruitCopy: true,
        canonicalHref: canon,
        locationHref: `${canon}?utm_source=mungsildan_exp01`,
        locationSearch: '?utm_source=mungsildan_exp01',
        clipboardImpl: {
          writeText: async (txt) => {
            copiedText = txt;
          },
        },
      });
      t1.run(js);
      t1.copyBtn.dispatch('click');
      await Promise.resolve();
      await Promise.resolve();
      expect(copiedText, `${lang} Tier 1 URL`).toBe(`${canon}?utm_source=mungsildan_exp01`);
      expect(t1.copyBtn.getAttribute('data-copied'), `${lang} Tier 1 copied`).toBe('1');
      expect(t1.copyToast.getAttribute('data-state'), `${lang} Tier 1 toast`).toBe('visible');
      expect(t1.copyToast.textContent.length, `${lang} Tier 1 toast text`).toBeGreaterThan(5);
      for (const rule of RC1_BANNED_RULES) expect(t1.copyToast.textContent, `${lang}: ${rule.label}`).not.toMatch(rule.re);
      if (lang === 'en') expect(t1.copyToast.textContent).not.toMatch(/[가-힣ㄱ-ㅎㅏ-ㅣ]/);

      // Resets cleanly after timeout
      t1.advanceTime(3200);
      expect(t1.copyBtn.getAttribute('data-copied'), `${lang} reset`).toBe('0');
      expect(t1.getActiveTimers()).toBe(0);

      // Tier 2: navigator.clipboard throws -> falls back to document.execCommand('copy')
      const t2 = createStagingVm({
        lang,
        hasHero: false,
        hasRecruitCopy: true,
        canonicalHref: canon,
        locationHref: canon,
        clipboardImpl: {
          writeText: () => Promise.reject(new Error('NotAllowedError')),
        },
        execCommandResult: true,
      });
      t2.run(js);
      t2.copyBtn.dispatch('click');
      await Promise.resolve();
      await Promise.resolve();
      expect(t2.getExecCommandCalls(), `${lang} Tier 2 execCommand`).toBe(1);
      expect(t2.getLastTextareaValue(), `${lang} Tier 2 copied value`).toBe(canon);
      expect(t2.copyBtn.getAttribute('data-copied'), `${lang} Tier 2 copied`).toBe('1');
      expect(t2.copyToast.getAttribute('data-state'), `${lang} Tier 2 toast`).toBe('visible');
      expect(t2.body.children.length, `${lang} Tier 2 textarea cleaned up`).toBe(0);

      // Tier 3: both fail -> manual copy guidance & visible selectable URL
      const t3 = createStagingVm({
        lang,
        hasHero: false,
        hasRecruitCopy: true,
        canonicalHref: canon,
        locationHref: canon,
        clipboardImpl: {
          writeText: () => Promise.reject(new Error('Blocked')),
        },
        execCommandResult: false,
      });
      t3.run(js);
      t3.copyBtn.dispatch('click');
      await Promise.resolve();
      await Promise.resolve();
      expect(t3.copyBtn.getAttribute('data-copied'), `${lang} Tier 3 not marked copied`).toBe('0');
      expect(t3.copyToast.getAttribute('data-state'), `${lang} Tier 3 manual toast`).toBe('manual');
      expect(t3.copyManual.hidden, `${lang} Tier 3 manual box shown`).toBe(false);
      expect(t3.copyManualCode.textContent, `${lang} Tier 3 manual URL`).toBe(canon);
      if (lang === 'en') expect(t3.copyToast.textContent).not.toMatch(/[가-힣ㄱ-ㅎㅏ-ㅣ]/);
    }
  });

  it('recruit-utm.js + recruit-inapp.js + hero-staging.js 3중 파이프라인 무충돌 검증(Android KakaoTalk + 뭉실단 UTM)', async () => {
    const utmJs = pages.read('js/recruit-utm.js');
    const inappJs = pages.read('js/recruit-inapp.js');
    const stagingJs = pages.read('js/hero-staging.js');

    let copied = '';
    const box = { hidden: true };
    let openHref = '#';
    const openBtn = {
      getAttribute: (k) => (k === 'href' ? openHref : null),
      setAttribute: (k, v) => {
        if (k === 'href') openHref = v;
      },
    };
    const anchors = [RECRUIT_FORM_URL, RECRUIT_GROUP_URL].map((href) => {
      let cur = href;
      return {
        getAttribute: (k) => (k === 'href' ? cur : null),
        setAttribute: (k, v) => {
          if (k === 'href') cur = v;
        },
        get href() {
          return cur;
        },
      };
    });

    const copyBtn = makeFakeElement('button', { id: 'recruit-copy-btn', 'data-copy-invite': '', 'data-copied': '0' });
    const copyLabel = makeFakeElement('span', { class: 'copy-btn-label' });
    copyBtn.appendChild(copyLabel);
    const copyToast = makeFakeElement('span', { id: 'recruit-copy-toast', role: 'status', 'aria-live': 'polite', 'data-state': 'idle' });
    const copyManual = makeFakeElement('div', { id: 'recruit-copy-manual' });
    copyManual.hidden = true;
    const copyManualCode = makeFakeElement('code', { id: 'recruit-copy-url' });
    const canonEl = makeFakeElement('link', { rel: 'canonical', href: 'https://mongmang.ink/recruit/' });

    const ctx = {
      URL,
      URLSearchParams,
      encodeURIComponent,
      Date,
      setTimeout,
      clearTimeout,
      navigator: {
        userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918N) KAKAOTALK 11.0.0',
        clipboard: {
          writeText: async (t) => {
            copied = t;
          },
        },
      },
      location: {
        href: 'https://mongmang.ink/recruit/?utm_source=mungsildan_exp01',
        search: '?utm_source=mungsildan_exp01',
      },
      window: {
        innerHeight: 700,
        matchMedia: () => ({ matches: false, addEventListener: () => {} }),
        addEventListener: () => {},
      },
      document: {
        readyState: 'complete',
        documentElement: makeFakeElement('html', { lang: 'ko' }),
        body: makeFakeElement('body'),
        getElementById: (id) => {
          if (id === 'recruit-inapp') return box;
          if (id === 'recruit-open-chrome') return openBtn;
          if (id === 'recruit-copy-btn') return copyBtn;
          if (id === 'recruit-copy-toast') return copyToast;
          if (id === 'recruit-copy-manual') return copyManual;
          if (id === 'recruit-copy-url') return copyManualCode;
          return null;
        },
        querySelector: (sel) => {
          if (sel === 'link[rel="canonical"]') return canonEl;
          if (sel === '[data-copy-invite]') return copyBtn;
          return null;
        },
        querySelectorAll: (sel) => (sel === 'a[href]' ? anchors : []),
      },
    };
    ctx.globalThis = ctx;

    vm.runInNewContext(utmJs, ctx);
    vm.runInNewContext(inappJs, ctx);
    vm.runInNewContext(stagingJs, ctx);

    // 1) In-app Chrome Intent & UTM preserved
    expect(box.hidden).toBe(false);
    expect(anchors[0].href).toMatch(/^intent:\/\/docs\.google\.com\/forms\/.*entry\.1933707440=mungsildan_exp01/);
    expect(anchors[1].href).toMatch(/^intent:\/\/groups\.google\.com\/g\/mongmangi-testers#Intent;/);

    // 2) Copy button works cleanly alongside both scripts
    copyBtn.dispatch('click');
    await Promise.resolve();
    await Promise.resolve();
    expect(copied).toBe('https://mongmang.ink/recruit/?utm_source=mungsildan_exp01');
    expect(copyBtn.getAttribute('data-copied')).toBe('1');
    expect(copyToast.getAttribute('data-state')).toBe('visible');
  });
});

describe('축 4: prefers-reduced-motion: reduce 폴백 · WCAG AAA/SC 1.4.11 명암비 · EN 한글 0자', () => {
  it('prefers-reduced-motion: reduce에서 스쿼시/파동/리빌/스트로크/스프링 이동 없이 정적 온기·말풍선·체크마크·토스트를 즉시 표시한다', async () => {
    const js = pages.read('js/hero-staging.js');

    // Hero reduced motion: immediate greeting without squash/ripple phase animation
    const heroRm = createStagingVm({ lang: 'ko', hasHero: true, reducedMotion: true });
    heroRm.run(js);
    heroRm.stage.dispatch('click');
    expect(heroRm.stage.getAttribute('data-stage-phase')).toBe('rest');
    expect(heroRm.ripple.getAttribute('data-ripple')).not.toBe('active');
    expect(heroRm.greeting.getAttribute('data-visible')).toBe('1');
    expect(heroRm.greeting.textContent.length).toBeGreaterThan(5);

    // CSS reduced-motion rules ensure static visibility with zero movement
    for (const f of ['index.html', 'en/index.html', 'recruit/index.html', 'en/recruit/index.html']) {
      const css = styleOf(pages.read(f));
      expect(css, f).toContain('@media (prefers-reduced-motion: reduce)');
      // Verify no animation/transition leaked outside prefers-reduced-motion blocks
      const outside = css
        .replace(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\}\s*\}/g, '')
        .replace(/@media \(prefers-reduced-motion: no-preference\)\s*\{[\s\S]*?\}\s*\}/g, '');
      expect(outside, `${f}: no motion outside reduced-motion query`).not.toMatch(/animation|transition|scroll-behavior\s*:\s*smooth/);
    }
  });

  it('라이트 모드 및 다크 모드: 모든 텍스트 WCAG AAA (>=7.0:1) & 비텍스트 UI 경계/포커스/체크마크 SC 1.4.11 (>=3.0:1) 충족', () => {
    for (const f of ['index.html', 'recruit/index.html']) {
      const css = styleOf(pages.read(f));
      const rootBlock = /:root\{([^}]+)\}/.exec(css)?.[1] ?? '';
      const darkBlock = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{:root\{([^}]+)\}/.exec(css)?.[1] ?? '';
      expect(darkBlock, `${f}: dark block`).toBeTruthy();

      const pick = (block, name) => new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(block)?.[1];
      for (const [mode, block] of [
        ['light', rootBlock],
        ['dark', darkBlock],
      ]) {
        const paper = pick(block, 'paper');
        const card = pick(block, 'card');
        const ink = pick(block, 'ink');
        const soft = pick(block, 'soft');
        const seal = pick(block, 'seal');
        const focus = pick(block, 'focus');
        const uiBorder = pick(block, 'ui-border');

        expect(uiBorder, `${f} ${mode}: --ui-border token defined`).toBeTruthy();
        // Text AAA >= 7.0:1 (including toast: paper on ink)
        expect(contrast(ink, card), `${f} ${mode}: ink on card`).toBeGreaterThanOrEqual(7.0);
        expect(contrast(soft, card), `${f} ${mode}: soft on card`).toBeGreaterThanOrEqual(7.0);
        expect(contrast(seal, card), `${f} ${mode}: seal on card`).toBeGreaterThanOrEqual(7.0);
        expect(contrast(paper, ink), `${f} ${mode}: toast paper on ink`).toBeGreaterThanOrEqual(7.0);
        // Non-text SC 1.4.11 >= 3.0:1
        expect(contrast(uiBorder, paper), `${f} ${mode}: ui-border on paper`).toBeGreaterThanOrEqual(3.0);
        expect(contrast(uiBorder, card), `${f} ${mode}: ui-border on card`).toBeGreaterThanOrEqual(3.0);
        expect(contrast(focus, paper), `${f} ${mode}: focus on paper`).toBeGreaterThanOrEqual(3.0);
        expect(contrast(focus, card), `${f} ${mode}: focus on card`).toBeGreaterThanOrEqual(3.0);
      }
    }
  });

  it('EN 페이지(/en/ · /en/recruit/) 본문(<main>)에 한글이 단 1자도 없다', () => {
    for (const f of ['en/index.html', 'en/recruit/index.html']) {
      const visMain = visibleText(mainOf(pages.read(f)));
      expect(visMain, `${f}: zero Hangul in <main>`).not.toMatch(/[가-힣ㄱ-ㅎㅏ-ㅣ]/);
    }
  });
});

describe('Wave 9A-2 Round 2 QA 회귀 검증 (H1 · H2 · M1 · M2 · M3 · L1)', () => {
  it('[H1] 시계 역행(Date.now() -60s) 발생 시 히어로 쿨다운이 영구 잠금되지 않고 즉시 재동기화되어 반응한다', () => {
    const js = pages.read('js/hero-staging.js');
    const env = createStagingVm({ lang: 'ko', hasHero: true, reducedMotion: false, usePerformanceNow: false });
    env.run(js);

    // 1st click succeeds
    env.stage.dispatch('click');
    expect(env.stage.getAttribute('data-stage-phase')).toBe('anticipation');
    env.advanceTime(600);
    expect(env.stage.getAttribute('data-stage-phase')).toBe('rest');

    // Wall clock jumps backward by 60 seconds (NTP / sleep wake / manual clock rollback)
    env.shiftWallClock(-60_000);
    env.stage.dispatch('click');
    expect(env.stage.getAttribute('data-stage-phase'), 'clock regression must not lock hero').toBe('anticipation');
  });

  it('[H2] initScrollReveal() 도중 IO.observe() 예외가 나도 js-reveal-ready 롤백·전 카드 visible 복구 및 initRecruitCopy() 정상 동작', async () => {
    const js = pages.read('js/hero-staging.js');
    let copied = '';
    const env = createStagingVm({
      lang: 'ko',
      hasHero: false,
      hasRecruitCopy: true,
      revealRects: [950, 1200, 1500],
      ioObserveThrowAt: 1,
      canonicalHref: 'https://mongmang.ink/recruit/',
      clipboardImpl: {
        writeText: async (txt) => {
          copied = txt;
        },
      },
    });
    expect(() => env.run(js)).not.toThrow();
    expect(env.docEl.classList.contains('js-reveal-ready'), 'rollback js-reveal-ready').toBe(false);
    for (const node of env.revealNodes) {
      expect(node.getAttribute('data-reveal'), 'all nodes recovered to visible').toBe('visible');
    }
    expect(env.getIoState().disconnected, 'observer disconnected on error').toBe(true);

    // Copy button listener was still initialized independently
    env.copyBtn.dispatch('click');
    await Promise.resolve();
    await Promise.resolve();
    expect(copied).toBe('https://mongmang.ink/recruit/');
    expect(env.copyBtn.getAttribute('data-copied')).toBe('1');

    // Also: rect === null must never leave cards hidden as pending
    const nullRectEnv = createStagingVm({ hasHero: false, revealRects: [950, 1400], rectNull: true });
    nullRectEnv.run(js);
    expect(nullRectEnv.docEl.classList.contains('js-reveal-ready')).toBe(false);
    for (const node of nullRectEnv.revealNodes) {
      expect(node.getAttribute('data-reveal')).toBe('visible');
    }
  });

  it('[M1] HOME_CSS: [data-stage-phase="rest"]가 [data-stage-hover="1"]를 덮어쓰지 않고 @media (hover: hover) and (pointer: fine)로 격리된다', () => {
    for (const f of ['index.html', 'en/index.html']) {
      const css = styleOf(pages.read(f));
      expect(css, f).toContain('@media (hover: hover) and (pointer: fine)');
      expect(css, f).toContain('.hero-stage[data-stage-phase="rest"][data-stage-hover="1"]');
      const restIdx = css.indexOf('.hero-stage[data-stage-phase="rest"]{transform:none}');
      const hoverIdx = css.indexOf('.hero-stage[data-stage-phase="rest"][data-stage-hover="1"]');
      expect(restIdx, f).toBeGreaterThan(-1);
      expect(hoverIdx, f).toBeGreaterThan(restIdx);
    }
  });

  it('[M2] /recruit/ 복사 버튼 2800ms 내 재클릭 시 체크마크·토스트가 idle->visible 재트리거되고, 만료 시 toast.textContent 정리 및 정적 aria-describedby 제거', async () => {
    for (const f of ['recruit/index.html', 'en/recruit/index.html']) {
      expect(pages.read(f), `${f}: no static aria-describedby on copy btn`).not.toContain('aria-describedby="recruit-copy-toast"');
    }

    const js = pages.read('js/hero-staging.js');
    const env = createStagingVm({
      lang: 'ko',
      hasHero: false,
      hasRecruitCopy: true,
      canonicalHref: 'https://mongmang.ink/recruit/',
      clipboardImpl: { writeText: async () => {} },
    });
    const toastStates = [];
    const origSetAttr = env.copyToast.setAttribute;
    env.copyToast.setAttribute = (k, v) => {
      if (k === 'data-state') toastStates.push(String(v));
      origSetAttr(k, v);
    };

    env.run(js);
    env.copyBtn.dispatch('click');
    await Promise.resolve();
    await Promise.resolve();
    expect(env.copyBtn.getAttribute('data-copied')).toBe('1');
    expect(env.copyToast.getAttribute('data-state')).toBe('visible');

    // Re-click within 2800ms -> must cycle idle -> visible to re-trigger SVG draw & spring toast
    env.advanceTime(500);
    toastStates.length = 0;
    env.copyBtn.dispatch('click');
    await Promise.resolve();
    await Promise.resolve();
    expect(toastStates[0], 'resets to idle first').toBe('idle');
    env.advanceTime(30);
    expect(toastStates, 'cycles idle -> visible on re-click').toEqual(['idle', 'visible']);
    expect(env.copyBtn.getAttribute('data-copied')).toBe('1');

    // After 2800ms timeout -> toast returns to idle AND clears textContent so no stale SR text remains
    env.advanceTime(2900);
    expect(env.copyBtn.getAttribute('data-copied')).toBe('0');
    expect(env.copyToast.getAttribute('data-state')).toBe('idle');
    expect(env.copyToast.textContent, 'cleared toast textContent').toBe('');
    expect(env.getActiveTimers()).toBe(0);
  });

  it('[M3] 마우스 호버 직후(240ms) 클릭이 호버 쿨다운에 삼켜지지 않고 즉시 발동하며, 터치 pointerenter는 sticky hover를 세팅하지 않는다', () => {
    const js = pages.read('js/hero-staging.js');
    const env = createStagingVm({ lang: 'ko', hasHero: true, reducedMotion: false });
    env.run(js);

    // 1) Touch pointerenter must NOT set sticky hover
    env.stage.dispatch('pointerenter', { pointerType: 'touch' });
    expect(env.stage.getAttribute('data-stage-hover'), 'touch must not stick hover').toBe('0');

    // 2) Mouse pointerenter shows warm hover + greeting, then click 240ms later MUST NOT be swallowed
    env.stage.dispatch('pointerenter', { pointerType: 'mouse' });
    expect(env.stage.getAttribute('data-stage-hover')).toBe('1');
    expect(env.greeting.getAttribute('data-visible')).toBe('1');
    const hoverGreeting = env.greeting.textContent;

    env.advanceTime(240);
    env.stage.dispatch('click');
    expect(env.stage.getAttribute('data-stage-phase'), 'click right after hover must fire').toBe('anticipation');
    env.advanceTime(100);
    expect(env.greeting.textContent, 'click advances greeting').not.toBe(hoverGreeting);
  });

  it('[L1] .recruit-toast 390px 2줄 대응 min-height >= 3.25rem 및 hero-staging.js 12KB 상한 내 1KB+ 여유 유지', () => {
    for (const f of ['recruit/index.html', 'en/recruit/index.html']) {
      const css = styleOf(pages.read(f));
      const minH = Number(/\.recruit-toast\{[^}]*min-height:\s*(\d+(?:\.\d+)?)rem/.exec(css)?.[1] ?? 0);
      expect(minH, `${f}: .recruit-toast min-height >= 3.25rem`).toBeGreaterThanOrEqual(3.25);
    }
    const jsBytes = statSync(join(pages.out, 'js/hero-staging.js')).size;
    expect(jsBytes, `hero-staging.js (${jsBytes}B) <= 11264B (1KB+ headroom under 12KB)`).toBeLessThanOrEqual(11264);
  });
});
