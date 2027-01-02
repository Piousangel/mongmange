// 앱 쪽 순수 로직 테스트(소리 엔진 규칙·문구). RN·Expo 모듈은 불러오지 않는다.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    {
      // 네이티브 저장소(MMKV)는 테스트에서 웹 대체 경로(메모리)로
      name: 'storage-web',
      enforce: 'pre',
      resolveId(source, importer) {
        if (source === './storage' && importer?.endsWith('/game/store.ts')) return importer.replace(/store\.ts$/, 'storage.web.ts');
        return null;
      },
    },
    {
      // soundMap.ts · v5FoleyRegistry.ts · dioramaR4Assets.ts의 Metro 에셋 require('...wav|m4a|webp')를 테스트에서는 안전한 객체/경로로 바꾼다
      name: 'metro-asset-require',
      transform(code, id) {
        if (id.endsWith('soundMap.ts')) {
          return code.replace(/require\((['"][^'"]+\.wav['"])\)/g, '$1');
        }
        if (id.endsWith('v5FoleyRegistry.ts') || id.endsWith('v5BgmRegistry.ts')) {
          return code.replace(/require\((['"][^'"]+\.m4a['"])\)/g, '$1');
        }
        if (
          id.endsWith('dioramaR4Assets.ts') ||
          id.endsWith('v5HanokAssets.ts') ||
          id.endsWith('v5Phase2Assets.ts') ||
          id.endsWith('characterPoseSlots.ts')
        ) {
          return code.replace(/require\((['"][^'"]+\.(?:webp|png|jpg)['"])\)/g, '{ uri: $1 }');
        }
        return null;
      },
    },
  ],
  // 시험은 기기 현지 시각을 서울로 고정한다(시험 고정값이 KST 기준). CI 러너는 UTC라 이것 없이는
  // 재우기 가능 시각 판정이 달라져 깨진다(11-20 첫 ci.yml 실행). 시간대별 동작은 core 시험이 tz 인자로 따로 본다.
  // 시간 제한 60초: 이 기기는 다른 프로젝트와 함께 돌아 load가 수백까지 흔들린다(12-16 밤 704). 기본 5초면 결정적 시험이 부하만으로
  // 실패해 진짜 실패를 가린다(core vitest.config.ts와 같은 값). 개별 시험의 명시 제한(Skia 120~900초)이 이 값보다 우선한다.
  test: { include: ['test/**/*.test.ts', 'test/**/*.test.tsx', 'src/**/__tests__/**/*.test.ts', 'src/**/__tests__/**/*.test.tsx'], environment: 'node', env: { TZ: 'Asia/Seoul' }, testTimeout: 60_000 },
});
