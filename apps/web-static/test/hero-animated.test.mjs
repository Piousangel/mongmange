// 3단계: 움직이는 k0-tail 몽망이(/·/en/ 자체 defer 스크립트) + prefers-reduced-motion + 외부 요청 0 + CSP·_headers 일치 + /recruit/ CTA 연결.
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { build, check, HERO_GZIP_BUDGET } from '../scripts/build.mjs';
import { CONTACT } from '../scripts/site.mjs';
import { buildTailSpine, computeHeroPose, createK0Geometry, mountHero } from '../live/hero.ts';

const PAGES_ENV = { SITE_SCOPE: 'pages', PRIVACY_OFFICER: '시험상호', POLICY_EFFECTIVE_DATE: '2026-12-17' };
const ORIGIN = 'https://mongmang.ink';

const dirs = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'web-hero-'));
  dirs.push(d);
  return join(d, 'out');
};
afterAll(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function createFakeCanvasEnv(reduced, { legacyMatchMedia = false, withObserver = true } = {}) {
  let rafCount = 0;
  let cancelCount = 0;
  let drawCalls = 0;
  const rafQueue = new Map();
  const listeners = new Map();
  const docListeners = new Map();
  const winListeners = new Map();
  const mqListeners = new Set();
  const legacyMqListeners = new Set();
  const attrs = new Map([['data-label', '몽망이를 눌러 꼬리 흔들기']]);
  const children = [];
  let ioCallback = null;
  let ioObserved = null;
  let ioDisconnected = false;

  const ctx = {
    clearRect: () => {
      drawCalls++;
    },
    save: () => {},
    restore: () => {},
    translate: () => {},
    scale: () => {},
    rotate: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    closePath: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    setTransform: () => {},
    createRadialGradient: () => ({ addColorStop: () => {} }),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    globalAlpha: 1,
  };

  const canvas = {
    className: '',
    width: 0,
    height: 0,
    attrs: new Map(),
    setAttribute(k, v) {
      this.attrs.set(k, v);
    },
    getAttribute(k) {
      return this.attrs.get(k) ?? null;
    },
    getContext(kind) {
      return kind === '2d' ? ctx : null;
    },
    remove() {
      const i = children.indexOf(this);
      if (i >= 0) children.splice(i, 1);
    },
  };

  const stage = {
    getAttribute: (k) => attrs.get(k) ?? null,
    setAttribute: (k, v) => attrs.set(k, v),
    getBoundingClientRect: () => ({ width: 480, height: 320, left: 0, top: 0 }),
    appendChild: (el) => {
      children.push(el);
      return el;
    },
    addEventListener: (ev, fn) => listeners.set(ev, fn),
    removeEventListener: (ev) => listeners.delete(ev),
  };

  const doc = {
    hidden: false,
    visibilityState: 'visible',
    readyState: 'complete',
    createElement: (tag) => (tag === 'canvas' ? canvas : null),
    addEventListener: (ev, fn) => docListeners.set(ev, fn),
    removeEventListener: (ev) => docListeners.delete(ev),
  };

  const mq = legacyMatchMedia
    ? {
        matches: reduced,
        addListener: (fn) => legacyMqListeners.add(fn),
        removeListener: (fn) => legacyMqListeners.delete(fn),
      }
    : {
        matches: reduced,
        addEventListener: (_ev, fn) => mqListeners.add(fn),
        removeEventListener: (_ev, fn) => mqListeners.delete(fn),
      };

  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', {
    devicePixelRatio: 2,
    matchMedia: () => mq,
    addEventListener: (ev, fn) => winListeners.set(ev, fn),
    removeEventListener: (ev) => winListeners.delete(ev),
  });
  vi.stubGlobal('requestAnimationFrame', (cb) => {
    const id = ++rafCount;
    rafQueue.set(id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id) => {
    cancelCount++;
    rafQueue.delete(id);
  });
  if (withObserver) {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb) {
          ioCallback = cb;
        }
        observe(el) {
          ioObserved = el;
        }
        disconnect() {
          ioDisconnected = true;
        }
      },
    );
  }

  return {
    stage,
    canvas,
    attrs,
    children,
    listeners,
    getRafCount: () => rafCount,
    getCancelCount: () => cancelCount,
    getPendingRafCount: () => rafQueue.size,
    getDrawCalls: () => drawCalls,
    stepRaf: (nowMs) => {
      const entries = [...rafQueue.entries()];
      rafQueue.clear();
      for (const [, cb] of entries) cb(nowMs);
    },
    setIntersecting: (isIntersecting) => {
      ioCallback?.([{ isIntersecting }]);
    },
    setVisibilityState: (state) => {
      doc.visibilityState = state;
      doc.hidden = state === 'hidden';
      docListeners.get('visibilitychange')?.();
    },
    emitMotionChange: (matches) => {
      mq.matches = matches;
      for (const fn of mqListeners) fn({ matches });
      for (const fn of legacyMqListeners) fn({ matches });
    },
    getLegacyMqListenerCount: () => legacyMqListeners.size,
    getIoState: () => ({ ioObserved, ioDisconnected }),
    cleanup: () => vi.unstubAllGlobals(),
  };
}

describe('움직이는 k0-tail 기하·동작·prefers-reduced-motion', () => {
  it('k0-tail 기하: 몸 윤곽·둥근 두 눈·바닥 고임을 만들고, 붓 꼬리는 어떤 자세에서도 뿌리보다 처지지 않는다(P1)', () => {
    const geo = createK0Geometry();
    expect(geo.bodyPts.length).toBe(288);
    expect(geo.eyePos.lx).toBeLessThan(0);
    expect(geo.eyePos.rx).toBeGreaterThan(0);
    expect(Math.abs(geo.eyePos.lx + geo.eyePos.rx)).toBeLessThan(1e-6);

    for (const [t, tap, rm] of [
      [0, -1, false],
      [1.2, 0.25, false],
      [2.1, 0.8, false],
      [0, -1, true],
      [0, 0.2, true],
    ]) {
      const pose = computeHeroPose(t, tap, rm);
      const spine = buildTailSpine(pose);
      const root = spine[0];
      expect(spine.length).toBeGreaterThanOrEqual(20);
      for (const pt of spine) {
        expect(pt.y).toBeLessThanOrEqual(root.y + 1e-6);
      }
    }
  });

  it('일반 동작: 숨쉬기·깜박임·탭 시 꼬리 세움(T1)+흔들림+반가움 두 획(M1)이 동작한다', () => {
    const idle = computeHeroPose(0.9, -1, false);
    expect(Math.abs(idle.breath)).toBeGreaterThan(0.5);
    expect(idle.markAlpha).toBe(0);

    const blinking = computeHeroPose(0.375, -1, false);
    expect(blinking.blink).toBeGreaterThan(0.8);

    const tapped = computeHeroPose(5.0, 0.35, false);
    expect(tapped.tailLift).toBeGreaterThan(0.8);
    expect(tapped.markAlpha).toBe(1);
    expect(Math.abs(tapped.tailSwayDeg)).toBeGreaterThan(0);
  });

  it('prefers-reduced-motion: reduce에서는 정지 포즈 한 프레임만 그리고 requestAnimationFrame을 부르지 않는다', () => {
    const env = createFakeCanvasEnv(true);
    try {
      const handle = mountHero(env.stage);
      expect(handle).not.toBeNull();
      expect(env.children).toContain(env.canvas);
      expect(env.canvas.getAttribute('aria-hidden')).toBe('true');
      expect(env.attrs.get('data-ready')).toBe('1');
      expect(env.attrs.get('data-motion')).toBe('reduced');
      expect(env.getDrawCalls()).toBe(1);
      expect(env.getRafCount()).toBe(0);

      // 스크롤 밖/안·탭 숨김/복귀가 일어나도 정지 포즈를 유지하고 rAF를 시작하지 않는다
      env.setIntersecting(false);
      env.setIntersecting(true);
      env.setVisibilityState('hidden');
      env.setVisibilityState('visible');
      expect(env.getDrawCalls()).toBe(1);
      expect(env.getRafCount()).toBe(0);

      // 탭 시에도 rAF 루프 없이 정지 반가움 포즈만 다시 그림
      handle.triggerTap();
      expect(env.getDrawCalls()).toBe(2);
      expect(env.getRafCount()).toBe(0);
      handle.destroy();
    } finally {
      env.cleanup();
    }
  });

  it('일반 마운트: 캔버스 생성·data-ready="1"·rAF 시작·클릭/키보드 반응 후 destroy로 정리된다', () => {
    const env = createFakeCanvasEnv(false);
    try {
      const handle = mountHero(env.stage);
      expect(handle).not.toBeNull();
      expect(env.attrs.get('data-ready')).toBe('1');
      expect(env.attrs.get('data-motion')).toBe('animated');
      expect(env.attrs.get('role')).toBe('button');
      expect(env.attrs.get('tabindex')).toBe('0');
      expect(env.getDrawCalls()).toBe(1);
      expect(env.getRafCount()).toBe(1);
      expect(env.getIoState().ioObserved).toBe(env.stage);
      handle.destroy();
      expect(env.getIoState().ioDisconnected).toBe(true);
      expect(env.children).toHaveLength(0);
    } finally {
      env.cleanup();
    }
  });

  it('배터리 절약: 화면 밖 스크롤(IntersectionObserver) 또는 탭 숨김(visibilityState) 시 rAF를 멈추고 다시 보일 때만 재개한다', () => {
    const env = createFakeCanvasEnv(false);
    try {
      const handle = mountHero(env.stage);
      expect(env.getPendingRafCount()).toBe(1);

      // 한 프레임 진행 뒤 화면 밖으로 스크롤 → rAF 취소
      env.stepRaf(1000);
      expect(env.getDrawCalls()).toBe(2);
      expect(env.getPendingRafCount()).toBe(1);

      env.setIntersecting(false);
      expect(env.getPendingRafCount()).toBe(0);
      expect(env.getCancelCount()).toBe(1);

      // 화면 밖인 상태에서 탭이 숨겨졌다가 다시 보여도 화면 밖이면 rAF를 재개하지 않는다
      env.setVisibilityState('hidden');
      env.setVisibilityState('visible');
      expect(env.getPendingRafCount()).toBe(0);

      // 다시 화면 안으로 들어오면 자연스럽게 루프 재개
      env.setIntersecting(true);
      expect(env.getPendingRafCount()).toBe(1);
      env.stepRaf(30_000);
      env.stepRaf(30_016);
      expect(env.getDrawCalls()).toBe(4);

      // 화면 안이어도 탭이 숨겨지면(visibilityState === 'hidden') 일시정지, 돌아오면 재개
      env.setVisibilityState('hidden');
      expect(env.getPendingRafCount()).toBe(0);
      env.setVisibilityState('visible');
      expect(env.getPendingRafCount()).toBe(1);

      handle.destroy();
      expect(env.getPendingRafCount()).toBe(0);
    } finally {
      env.cleanup();
    }
  });

  it('구형 Safari 폴백: matchMedia에 addEventListener가 없으면 addListener/removeListener로 동작 줄이기 전환을 구독·해제한다', () => {
    const env = createFakeCanvasEnv(false, { legacyMatchMedia: true });
    try {
      const handle = mountHero(env.stage);
      expect(env.getLegacyMqListenerCount()).toBe(1);
      expect(env.attrs.get('data-motion')).toBe('animated');
      expect(env.getPendingRafCount()).toBe(1);

      // 동작 줄이기 켜짐 → 루프 정지 및 정지 포즈 렌더
      env.emitMotionChange(true);
      expect(env.attrs.get('data-motion')).toBe('reduced');
      expect(env.getPendingRafCount()).toBe(0);

      // 동작 줄이기 해제 → 다시 루프 재개
      env.emitMotionChange(false);
      expect(env.attrs.get('data-motion')).toBe('animated');
      expect(env.getPendingRafCount()).toBe(1);

      handle.destroy();
      expect(env.getLegacyMqListenerCount()).toBe(0);
    } finally {
      env.cleanup();
    }
  });
});

describe('빌드 산출물: 자체 hero JS · CSP · _headers · /recruit/ CTA · 외부 요청 0', () => {
  const out = tmp();
  const built = build({ env: PAGES_ENV, outDir: out });
  const read = (p) => readFileSync(join(out, p), 'utf8');

  it('SITE_SCOPE=pages: /js/hero.<sha256>.js가 gzip 예산 안이고 금지 API·사전·외부 URL이 0건이다', () => {
    expect(built.hero.hero).toMatch(/^\/js\/hero\.[0-9a-f]{10}\.js$/);
    expect(built.hero.heroGzip).toBeLessThanOrEqual(HERO_GZIP_BUDGET);
    const file = join(out, built.hero.hero.slice(1));
    expect(existsSync(file)).toBe(true);
    const buf = readFileSync(file);
    expect(built.hero.hero).toBe(`/js/hero.${createHash('sha256').update(buf).digest('hex').slice(0, 10)}.js`);
    const js = buf.toString('utf8');
    expect(js).not.toMatch(/innerHTML|document\.write|sendBeacon|XMLHttpRequest|fetch\(|localStorage|document\.cookie|\beval\(|new Function|https?:\/\//);
    expect(js).not.toMatch(/\b(ko|en)\.0001\b/);
  });

  it('/·/en/: 인라인 실행 스크립트 0, 자체 defer hero 스크립트와 폴백 face.jpg, /recruit/ CTA 둘, 기존 페이지 링크·평문 메일 보존', () => {
    for (const [file, recruitHref, privacyHref, factsHref, pressHref] of [
      ['index.html', '/recruit/', '/privacy/', '/facts/', '/press/'],
      ['en/index.html', '/en/recruit/', '/en/privacy/', '/en/facts/', '/en/press/'],
    ]) {
      const html = read(file);
      expect(html).toContain(`<script src="${built.hero.hero}" defer></script>`);
      expect(html).toContain('data-mongmangi');
      expect(html).toContain('src="/img/face.jpg"');
      expect(html).toContain('fetchpriority="high"');
      expect(html).toContain("script-src 'self'");
      expect(html).toContain("default-src 'none'");
      expect(html).toContain(`<p class="mail">${CONTACT}</p>`);
      expect(html).not.toContain('mailto:');

      const ctaHrefs = [...html.matchAll(/<a class="btn" href="([^"]+)"/g)].map((m) => m[1]);
      expect(ctaHrefs).toEqual([recruitHref, recruitHref]);
      for (const href of [recruitHref, privacyHref, factsHref, pressHref]) {
        expect(html, `${file} -> ${href}`).toContain(`href="${href}"`);
      }
      // 외부 자원 요청 0
      expect(html).not.toMatch(/\s(?:src|srcset)="(?:https?:)?\/\//);
    }
  });

  it('_headers 보안 헤더 유지 + /js/* immutable 캐시 규칙이 들어 있다', () => {
    const h = read('_headers');
    for (const line of [
      'X-Content-Type-Options: nosniff',
      'Referrer-Policy: no-referrer',
      "Content-Security-Policy: frame-ancestors 'none'",
      'X-Frame-Options: DENY',
      '/js/*',
      'Cache-Control: public, max-age=31536000, immutable',
    ]) {
      expect(h).toContain(line);
    }
  });

  it('변이 검사: hero JS에 외부 URL·fetch를 넣거나 defer를 빼거나 인라인 스크립트를 넣으면 check()가 실패한다', () => {
    const v = { origin: ORIGIN, scope: 'pages', mode: 'prelaunch' };
    const idxPath = join(out, 'index.html');
    const origIdx = readFileSync(idxPath, 'utf8');
    const jsPath = join(out, built.hero.hero.slice(1));
    const origJs = readFileSync(jsPath, 'utf8');

    try {
      // 1) defer 제거 → 실패
      writeFileSync(idxPath, origIdx.replace(`src="${built.hero.hero}" defer`, `src="${built.hero.hero}"`));
      expect(() => check(out, v)).toThrow(/실행되는 스크립트/);

      // 2) 인라인 스크립트 주입 → 실패
      writeFileSync(idxPath, origIdx.replace('</main>', '<script>alert(1)</script></main>'));
      expect(() => check(out, v)).toThrow(/실행되는 스크립트/);

      // 3) 외부 스크립트 주입 → 실패
      writeFileSync(idxPath, origIdx.replace('</head>', '<script src="https://cdn.example/x.js" defer></script></head>'));
      expect(() => check(out, v)).toThrow(/외부 스크립트/);

      // 복구 후 hero JS 변조 → 해시 불일치 및 금지 API 감지
      writeFileSync(idxPath, origIdx);
      writeFileSync(jsPath, origJs + ';fetch("https://evil.example/track");');
      expect(() => check(out, v)).toThrow(/금지 API|이름의 해시가 내용과 다르다/);
    } finally {
      writeFileSync(idxPath, origIdx);
      writeFileSync(jsPath, origJs);
    }
    expect(() => check(out, v)).not.toThrow();
  });
});
