// core 시험 설정. 이 기기는 다른 프로젝트와 함께 돌아 부하(load)가 수백까지 흔들린다(12-16 밤 704).
// 기본 5초 제한에서는 무거운 속성·시드 시험(100명 × 28밤, 25모티프 × 구도)이 부하만으로 실패해 진짜 실패를 가린다 → 60초.
// 개별 시험의 명시 제한이 이 값보다 우선한다.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    testTimeout: 60_000,
  },
});
