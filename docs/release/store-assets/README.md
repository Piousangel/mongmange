# 스토어·아이콘 임시 자산 (12-12, PM)

> **12-17 갱신 — k0-tail 판(오너 기본 판 결정, 감 0·두 가닥 0, 후보 A '꼬리 보임')**: `icon.png`, `android-icon-foreground.png`(모든 픽셀이 안전 원 반지름 0.31 안), `android-icon-monochrome.png`(흰 실루엣·눈 구멍), 새 `notification-icon.png`(96, 흰 실루엣·꼬리 없음 — app.json expo-notifications `icon`), `play-icon-512.png`, `play-feature-1024x500.png`를 다시 만들었다. 만드는 곳: `python3 docs/design/character/k0-app/make_app_icons.py`. 후보 비교는 `docs/design/character/k0-app/icon-candidates.jpg`. 아래는 12-12 판 기록이다. 스크린샷(`screens/`)은 아직 옛 캐릭터 — 12-22~24 다시 찍는다.

- 왜: 12-12 확인 결과 앱 아이콘이 Expo 기본 아이콘(파란 'A')이었다. 비공개 테스트 첫 빌드 전에 바꾼다.
- 원본: `docs/design/character/owner-front-2026-12-03.png`(12-03 오너 확정 정본, 512×438). 한지색 `#F9F3E8` 바탕에 올렸다.
- 앱: `apps/mobile/assets/icon.png`(1024, 불투명), `android-icon-foreground.png`(투명, 안전 영역 안 폭 58%), `android-icon-background.png`(한지색), `android-icon-monochrome.png`(먹 몸통 흰 실루엣 — 테마 아이콘).
- Play: `play-icon-512.png`, `play-feature-1024x500.png`(글자 없음), `screens/*.png`.
  - 스크린샷은 `docs/app/v3-slice` 780×1688에 양옆 여백을 붙여 844×1688로 만들었다. Play 규칙상 긴 변이 짧은 변의 2배를 넘으면 안 된다.
  - `10a-stay-close`(위기 대응 화면)는 넣지 않는다.
- 다시 만들기: `python3 docs/release/store-assets/make-interim-assets.py docs/design/character/owner-front-2026-12-03.png .`. 저장소 뿌리에서 실행한다. 단색 아이콘은 PM이 잡티를 지우는 보정을 한 번 더 했다.
- 정식 아이콘은 R1/V19(12-24, DS-1)에서 다시 만든다. 원본 해상도가 512라 1024 아이콘은 조금 흐리다.
