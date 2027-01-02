# v5.0 사랑방 축음기 한옥 BGM 6곡 오디오 매니페스트 (`PROVENANCE.md`)

- **적용 단계:** v5.0 Phase 2 (Android + iOS 동시 병행 · `item:879`)
- **원본 소스:** `youtube-team/deliverables/mongmang-v5-hanok-bgm/manifest.json` (총괄 직접청음 6/6 PASS · SHA-256 6/6 일치)
- **공통 기술 규격:** `AAC-LC (.m4a)` · `48 kHz Stereo` · `96~105 kbps` · `+faststart` · 심리스 3.0s 크로스페이드 루프 · `-16.0 LUFS` · True Peak 전량 `<= -1.5 dBTP`

## 1. 무료 기본 번들 3곡 (앱 내 탑재 · 총 `4.850 MB <= 6.5 MB`)

| 번호 | 트랙 ID | 제목 | 길이 | 용량 | 실측 LUFS | True Peak | SHA-256 (`.m4a`) |
|---:|---|---|---:|---:|---:|---:|---|
| 1 | `bgm_01_daecheong_morning` | 대청마루 아침 햇살 | `133.36s` | `1,626,731 B` (`1.551 MB`) | `-15.88` | `-2.27 dBTP` | `89ebede2d4b843c0ff5cc274b6beec15dcf6abeccad4b345b410ed0dd734012a` |
| 2 | `bgm_02_eaves_rain_tea` | 처마 끝 빗소리와 유자차 | `137.64s` | `1,678,991 B` (`1.601 MB`) | `-15.89` | `-2.36 dBTP` | `4fdd8709d89a7d1966161d45bf8dc67f4b5530701c3caa493600ecd5e7e4caf1` |
| 3 | `bgm_03_sarangbang_focus` | 사랑방 등불 집중 시간 | `145.94s` | `1,780,200 B` (`1.698 MB`) | `-16.07` | `-1.82 dBTP` | `3c44046cbefc09e5451a87e2e120e51286dacda61b63937d2a47edfacc5c2416` |

## 2. 뭉실단 사계절 패스 3곡 (온디맨드 정적 CDN 스테이징 · 총 `4.948 MB`, 앱 번들 제외)

| 번호 | 트랙 ID | 제목 | 길이 | 용량 | 실측 LUFS | True Peak | SHA-256 (`.m4a`) |
|---:|---|---|---:|---:|---:|---:|---|
| 4 | `bgm_04_agungi_winter_hearth` | 겨울 아궁이 온돌 밤 | `131.26s` | `1,741,979 B` (`1.661 MB`) | `-15.98` | `-2.13 dBTP` | `3f9541c8dd935facd2aa35b8772549d9905664101a9e3ca18729e1a2bb4424c6` |
| 5 | `bgm_05_backyard_bamboo` | 뒤뜰 대나무 바람과 연못 | `137.17s` | `1,674,036 B` (`1.596 MB`) | `-16.03` | `-2.31 dBTP` | `b6f381bbc3057ff9e714bad255791e982d86944c05ae540f9e76c8eacbea060d` |
| 6 | `bgm_06_moonlight_feast` | 달빛 한옥의 밤 | `145.26s` | `1,772,510 B` (`1.690 MB`) | `-16.00` | `-2.03 dBTP` | `1e4d5a19bc66f86a40ff642bcf0b17ed232073c1160141155cd521c65cab9a83` |
