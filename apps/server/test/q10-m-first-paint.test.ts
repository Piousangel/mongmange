// 출시 관문 Q10(서버 없이 보이는 몫, R5b): /m/{code} 공유 링크 페이지의 미리보기 메타·첫 페인트 예산 대리 지표.
// renderLivePage는 순수 함수라 서버·DB 없이 그린다. 실제 카카오톡·X·iMessage 미리보기와 인앱 브라우저 3종 1초 실측은 사람·기기 몫.
import { describe, expect, it } from 'vitest';
import { renderGonePage, renderLivePage, type LivePageValues, type PageConfig } from '../src/pages/m-html';

const CFG: PageConfig = {
  siteOrigin: 'https://mongmang.ink',
  publicOrigin: 'https://proj.supabase.co',
  storeIosUrl: 'https://apps.apple.com/app/id6739012345?ct=m_link',
  storeAndroidUrl: 'https://play.google.com/store/apps/details?id=com.piousangel.mongmange',
};
const PUB = 'https://proj.supabase.co/storage/v1/object/public/public-pages/AbCdEfGhIjKlMnOpQrStUv';
const V: LivePageValues = {
  code: 'K7M3QX9P',
  lang: 'ko',
  title: '몽망이의 아침',
  auxKo: '먹이 번진 자리',
  auxEn: 'Where the ink spread',
  posterUrl: `${PUB}/poster.jpg?v=1`,
  ogUrl: `${PUB}/og.jpg?v=1`,
  loopUrl: `${PUB}/loop.mp4?v=1`,
  snapUrl: `${PUB}/snap.json?v=1`,
};
const head = (h: string) => /<head>([\s\S]*?)<\/head>/.exec(h)![1]!;
const meta = (h: string, key: string) => new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`).exec(head(h))?.[1];

describe('Q10 /m 미리보기 메타(살아 있는 링크)', () => {
  const h = renderLivePage(V, CFG);
  it('og:title·og:description·og:image(절대 https, 공개 출처)·크기·twitter:card', () => {
    expect(meta(h, 'og:title')).toBe(V.title);
    expect(meta(h, 'og:description')).toBe(V.auxKo);
    expect(meta(h, 'og:image')).toMatch(/^https:\/\/proj\.supabase\.co\/.+og\.jpg/);
    expect(meta(h, 'og:image:width')).toBe('1200');
    expect(meta(h, 'og:image:height')).toBe('630');
    expect(meta(h, 'twitter:card')).toBe('summary_large_image');
    expect(meta(h, 'og:type')).toBe('website');
  });
  it('en 판은 설명·locale이 영어 쪽', () => {
    const en = renderLivePage({ ...V, lang: 'en' }, CFG);
    expect(meta(en, 'og:description')).toBe(V.auxEn);
    expect(meta(en, 'og:locale')).toBe('en_US');
  });
  it('사라진 링크도 og:title을 갖는다(이름·값 0 — 카톡에 빈 미리보기가 뜨지 않게)', () => {
    expect(meta(renderGonePage(CFG), 'og:title')).toBeTruthy();
  });
  it('[잠금 틈] 사라진 링크 페이지에는 og:image·twitter:card가 없다 — 지금 동작을 고정(바뀌면 의도 확인)', () => {
    const g = renderGonePage(CFG);
    expect(meta(g, 'og:image')).toBeUndefined();
    expect(meta(g, 'twitter:card')).toBeUndefined();
  });
});

describe('Q10 /m 첫 페인트 예산 대리 지표(실측 아님)', () => {
  const h = renderLivePage(V, CFG);
  it('첫 HTML 바이트 상한 12KB(12-17 실측 6.9KB·사라진 링크 4.5KB, 여유 약 70%; 틀+값. 기존 시험은 30KB 상한)', () => {
    expect(Buffer.byteLength(h)).toBeLessThan(12 * 1024);
    expect(Buffer.byteLength(renderGonePage(CFG))).toBeLessThan(12 * 1024);
  });
  it('렌더를 막는 외부 자원 0: <script src> 없음, 외부 stylesheet·@import 없음', () => {
    expect(h).not.toMatch(/<script[^>]*\ssrc=/i);
    expect(h).not.toMatch(/<link[^>]*rel=["']stylesheet["']/i);
    expect(h).not.toMatch(/@import/);
  });
  it('웹폰트 0: @font-face·폰트 파일 없음(시스템 글꼴), 있다면 font-display: swap', () => {
    expect(h).not.toMatch(/fonts\.(googleapis|gstatic)|\.woff2?|\.ttf|\.otf/i);
    for (const [face] of h.matchAll(/@font-face\s*{[^}]*}/g)) expect(face).toMatch(/font-display:\s*swap/);
  });
  it('포스터는 preload(high) + 가로·세로 명시, 그림 태그마다 크기가 있다', () => {
    expect(h).toMatch(/<link rel="preload" as="image" href="[^"]+poster\.jpg[^"]*" fetchpriority="high">/);
    for (const [tag] of h.matchAll(/<img\b[^>]*>/g)) {
      expect(tag).toMatch(/\swidth="\d+"/);
      expect(tag).toMatch(/\sheight="\d+"/);
    }
  });
  it('스크립트는 끝(body 맨 아래) 인라인 하나 — 파서를 막는 앞쪽 스크립트 없음', () => {
    expect(h.match(/<script/g)).toHaveLength(1);
    expect(h.indexOf('<script')).toBeGreaterThan(h.indexOf('</main>'));
  });
});
