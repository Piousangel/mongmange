// Phase 1 뭉실단 5인 통일 수채·과슈 원화 에셋 & 한지 팔레트 정본.
// - Node/Vitest 환경에서도 안전하게 임포트되도록 require()는 지연 함수 내부에만 둔다.
// - 모든 텍스트 조합은 WCAG AA 4.5:1 이상(기본 먹색 15.4:1 · 보조 먹색 8.8:1 · 주홍 낙관 6.0:1).
// - 외출 귀환 엽서 3종은 Gate 0 통일 수채·과슈 19.5:9 정본(postcard-gyeongju/andong/jeju.jpg)만 직접 참조한다.
import { Image, type ImageSourcePropType } from 'react-native';
import type { GrowthBranchId, OutingDestinationId } from '../../raising';

export type Phase1SceneAssetId = 'maru_friends' | 'maru_bojagi' | 'mungsil_frieze';

export const PHASE1_PALETTE = {
  hanji: '#F6F1E7',
  hanjiRibbon: 'rgba(247, 242, 232, 0.92)',
  hanjiSolid: 'rgba(247, 242, 232, 0.96)',
  hanjiSheet: 'rgba(248, 244, 235, 0.96)',
  ink: '#1F1B18',
  inkSub: '#4A4036',
  inkRule: 'rgba(43, 36, 30, 0.26)',
  inkRuleSoft: 'rgba(43, 36, 30, 0.14)',
  seal: '#A63424',
  sealBorder: 'rgba(250, 246, 238, 0.55)',
  sealText: '#FAF6EE',
  celadon: '#2E5248',
  amber: '#8C5820',
  indigo: '#24364E',
  plum: '#A63424',
} as const;

export const PHASE1_BRANCH_COLORS: Readonly<Record<GrowthBranchId, string>> = {
  amber_teahouse: PHASE1_PALETTE.amber,
  celadon_wanderer: PHASE1_PALETTE.celadon,
  plum_poet: PHASE1_PALETTE.plum,
  indigo_stargazer: PHASE1_PALETTE.indigo,
};

/** Gate 0 확정 통일 수채·과슈 원화 3종 지연 require */
export function getPhase1SceneSource(id: Phase1SceneAssetId): ImageSourcePropType {
  switch (id) {
    case 'maru_friends':
      return require('../../../assets/phase1/maru-friends-visit.jpg') as ImageSourcePropType;
    case 'maru_bojagi':
      return require('../../../assets/phase1/maru-bojagi-outing.jpg') as ImageSourcePropType;
    case 'mungsil_frieze':
      return require('../../../assets/phase1/mungsil-5char-frieze.jpg') as ImageSourcePropType;
  }
}

/** 보자기 3시간 한국 명소 귀환 19.5:9 통일 수채·과슈 엽서 정본(경주 · 안동 · 제주) */
export function getOutingPostcardImage(destinationId: OutingDestinationId): ImageSourcePropType {
  switch (destinationId) {
    case 'gyeongju':
      return require('../../../assets/phase1/postcard-gyeongju.jpg') as ImageSourcePropType;
    case 'andong':
      return require('../../../assets/phase1/postcard-andong.jpg') as ImageSourcePropType;
    case 'jeju':
      return require('../../../assets/phase1/postcard-jeju.jpg') as ImageSourcePropType;
  }
}

let prefetchedOnce = false;

/** LOW-1: Non-blocking local asset prefetch so high-res postcards & night scenes decode instantly on entry */
export function prefetchPhaseArtworks(): void {
  if (prefetchedOnce) return;
  prefetchedOnce = true;
  try {
    if (typeof Image?.resolveAssetSource !== 'function' || typeof Image?.prefetch !== 'function') {
      return;
    }
    const sources: ImageSourcePropType[] = [
      getPhase1SceneSource('mungsil_frieze'),
      getPhase1SceneSource('maru_bojagi'),
      getOutingPostcardImage('gyeongju'),
      getOutingPostcardImage('andong'),
      getOutingPostcardImage('jeju'),
      require('../../../assets/phase2/night-inkstone-ritual.jpg') as ImageSourcePropType,
      require('../../../assets/phase2/night-hanji-slumber.jpg') as ImageSourcePropType,
    ];
    for (const src of sources) {
      const resolved = Image.resolveAssetSource(src);
      if (resolved?.uri) {
        void Promise.resolve(Image.prefetch(resolved.uri)).catch(() => undefined);
      }
    }
  } catch {
    // Non-fatal in headless / Node test environments
  }
}
