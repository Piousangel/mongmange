// Phase 2 밤 비-폼 벼루/한지 리추얼 원화 에셋 & 실측 픽셀 좌표 정본(780×1688 19.5:9).
// - Python/PIL로 night-inkstone-ritual.jpg(780×1688)의 5원석 · 중앙 벼루 먹물 실제 픽셀 중심을 실측해 1:1 정합.
// - Node/Vitest 안전 임포트를 위해 require()는 지연 함수 내부에만 둔다(구형 에셋 참조 0건).
import type { ImageSourcePropType } from 'react-native';
import type { InkStoneId } from '../../raising';

export type Phase2SceneAssetId = 'night_ritual' | 'night_slumber';

export const PHASE2_ART_WIDTH = 780;
export const PHASE2_ART_HEIGHT = 1688;

export const PHASE2_PALETTE = {
  hanjiBg: '#F3ECE0',
  hanjiRibbon: 'rgba(247, 242, 232, 0.93)',
  hanjiSolid: 'rgba(247, 242, 232, 0.96)',
  hanjiOverlay: 'rgba(248, 244, 236, 0.98)',
  ink: '#1F1B18',
  inkSub: '#4A4036',
  inkPlaceholder: '#5A4F44',
  inkRule: 'rgba(43, 36, 30, 0.28)',
  inkRuleSoft: 'rgba(43, 36, 30, 0.14)',
  seal: '#A63424',
  sealBorder: 'rgba(250, 246, 238, 0.58)',
  sealText: '#FAF6EE',
  k3Backdrop: 'rgba(24, 20, 18, 0.42)',
  k3PrimaryBg: '#1F1B18',
  k3PrimaryText: '#FAF6EE',
  k3SecondaryBg: '#EFE7D8',
  k3SecondaryBorder: 'rgba(43, 36, 30, 0.34)',
} as const;

export interface ArtPointPx {
  readonly cxPx: number;
  readonly cyPx: number;
}

export interface ArtRectPx extends ArtPointPx {
  readonly widthPx: number;
  readonly heightPx: number;
}

/** night-inkstone-ritual.jpg (780×1688) PIL 실측 중앙 벼루 먹물 좌표 */
export const NIGHT_INKWELL_ART_RECT: ArtRectPx = {
  cxPx: 372.8,
  cyPx: 899.5,
  widthPx: 209,
  heightPx: 109,
};

/** night-inkstone-ritual.jpg (780×1688) PIL 실측 5개 천연 안료 원석 중심 좌표 */
export const NIGHT_STONE_ART_POINTS: Readonly<Record<InkStoneId, ArtPointPx>> = {
  ochre: { cxPx: 164.2, cyPx: 1037.9 },
  celadon: { cxPx: 273.3, cyPx: 1064.4 },
  vermilion: { cxPx: 381.9, cyPx: 1080.3 },
  indigo: { cxPx: 492.7, cyPx: 1102.3 },
  silver: { cxPx: 609.0, cyPx: 1123.0 },
};

export interface MappedCoverPoint {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

/**
 * resizeMode="cover" 배경(780×1688) 위 원화 픽셀 좌표를 현재 뷰포트 좌표(pt)로 1:1 매핑한다.
 * - 390×844 뷰포트에서 scale=0.5, offset=(0,0)으로 0.0px 편차 정합.
 */
export function mapArtPointToCoverViewport(
  point: ArtPointPx,
  viewportWidth: number,
  viewportHeight: number,
): MappedCoverPoint {
  const safeW = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 390;
  const safeH = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 844;
  const scale = Math.max(safeW / PHASE2_ART_WIDTH, safeH / PHASE2_ART_HEIGHT);
  const renderedW = PHASE2_ART_WIDTH * scale;
  const renderedH = PHASE2_ART_HEIGHT * scale;
  const offsetX = (safeW - renderedW) / 2;
  const offsetY = (safeH - renderedH) / 2;
  return {
    x: Math.round((offsetX + point.cxPx * scale) * 10) / 10,
    y: Math.round((offsetY + point.cyPx * scale) * 10) / 10,
    scale,
  };
}

/** Gate 0 확정 통일 수채·과슈 밤 원화 2종 지연 require */
export function getPhase2SceneSource(id: Phase2SceneAssetId): ImageSourcePropType {
  switch (id) {
    case 'night_ritual':
      return require('../../../assets/phase2/night-inkstone-ritual.jpg') as ImageSourcePropType;
    case 'night_slumber':
      return require('../../../assets/phase2/night-hanji-slumber.jpg') as ImageSourcePropType;
  }
}
