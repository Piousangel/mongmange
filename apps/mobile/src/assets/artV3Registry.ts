// v3 전면 아트 디렉션 정본 에셋 레지스트리 (Nano Banana 실사·디오라마 4종).
// - require()는 지연 함수 내부에 두어 Node/Vitest 환경에서도 안전하게 임포트된다.
// - 모든 에셋은 apps/mobile/assets/art-v3/에 정적 번들링되어 오프라인 100% 동작한다.
import type { ImageSourcePropType } from 'react-native';

export const ART_V3_IDS = [
  'bg-study-day-diorama',
  'bg-study-night-diorama',
  'art-mood-hanji-canvas',
  'art-28nights-scroll-preview',
] as const;

export type ArtV3Id = (typeof ART_V3_IDS)[number];

export function getArtV3Source(id: ArtV3Id): ImageSourcePropType {
  switch (id) {
    case 'bg-study-day-diorama':
      return require('../../assets/art-v3/bg-study-day-diorama.jpg') as ImageSourcePropType;
    case 'bg-study-night-diorama':
      return require('../../assets/art-v3/bg-study-night-diorama.jpg') as ImageSourcePropType;
    case 'art-mood-hanji-canvas':
      return require('../../assets/art-v3/art-mood-hanji-canvas.jpg') as ImageSourcePropType;
    case 'art-28nights-scroll-preview':
      return require('../../assets/art-v3/art-28nights-scroll-preview.jpg') as ImageSourcePropType;
  }
}
