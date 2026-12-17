/**
 * 웹 뷰어(/w, apps/web-static/live/live.ts) 전용 가벼운 입구.
 * `@mong/core` 본 입구는 `v3`(낱말 사전 ko·en·위기 규칙 JSON)를 통째로 다시 내보내서, 사전을 쓰지 않는 뷰어 번들에도
 * 사전이 딸려 들어간다(K1로 ko 사전이 커지자 live.js gzip 예산 60KB를 넘음, 12-18). 뷰어가 쓰는 그림·스냅숏 모듈만 여기서 내보낸다.
 * 뷰어에 새 이름이 필요하면 여기에 더한다 — v3 사전을 끌어오는 모듈은 더하지 않는다(build.test의 예산·사전 미포함 검사가 막는다).
 */
export { BODY_ASPECTS } from './visual/traits';
export { buildRibbon } from './geometry/ribbon';
export { coreOutline, coreParams, coreRadius1 } from './geometry/core';
export { decodeSnapPoints, parsePublicSnapshot } from './snap/publicSnapshot';
export type { PublicSnapshot } from './snap/publicSnapshot';
export { eyeCenters, eyeMix, eyeShapeCached } from './geometry/eyes';
export { INK_TOKENS } from './visual/ink';
export { PALETTE } from './visual/bodySpec';
export { polarToLocal } from './geometry/attach';
