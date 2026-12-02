// architecture 3-11 '세이브 형식을 바꾸는 OTA는 서버를 먼저'(v3 판 게이트 — 12-02 preflag 리뷰 M1).
// 운영 /healthz가 알리는 형식 판이 이 번들(core)보다 낮으면 게시를 멈춘다. saveV3가 없는 서버 = v3 판을 모르는 옛 서버(0으로 본다).
export interface ServerSchemas {
  saveSchema?: unknown;
  simSchema?: unknown;
  saveV3?: unknown;
}
export interface BundleSchemas {
  saveSchema: number;
  simSchema: number;
  saveV3: number;
}

/** 서버가 이 번들의 세이브를 받을 수 있으면 null, 아니면 멈출 까닭 */
export function schemaGap(h: ServerSchemas, b: BundleSchemas): string | null {
  if (typeof h.saveSchema !== 'number' || typeof h.simSchema !== 'number') return '/healthz에 saveSchema·simSchema가 없다';
  const v3 = typeof h.saveV3 === 'number' ? h.saveV3 : 0;
  if (h.saveSchema < b.saveSchema || h.simSchema < b.simSchema || v3 < b.saveV3) {
    return `서버가 이 번들의 세이브 형식을 모른다(서버 save ${h.saveSchema}·sim ${h.simSchema}·v3 ${v3} < 번들 save ${b.saveSchema}·sim ${b.simSchema}·v3 ${b.saveV3}) — 서버를 먼저 배포`;
  }
  return null;
}
