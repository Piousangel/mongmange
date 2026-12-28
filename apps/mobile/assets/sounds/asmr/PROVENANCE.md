# Stage A 6트랙 Foley ASMR 오디오 출처 · 마스터링 매니페스트 (`PROVENANCE.md`)

- **적용 단계**: Stage A (60% MVP, 오프라인 번들 전용)
- **권리 상태**: 자체 물리 모델링 어쿠스틱 DSP 생성물(100% 프로젝트 자체 저작, 외부 샘플·저작권 침해 0건, 오프라인 100% 번들)
- **공통 기술 규격**: `48kHz Stereo · 128kbps AAC (.m4a)` · 길이 `60.0s` 심리스 루프(`3.5s ~ 4.5s` 등전력 코사인/사인 크로스페이드) · `ffmpeg loudnorm=I=-18:TP=-1.5:LRA=7` (`-18.0 LUFS` 목표) · 치찰음/고역 피크 사전 소프트 LPF 롤오프(`4.0kHz ~ 5.2kHz`)

| `trackId` | 파일명 | 등급 | 대역 및 사전 LPF | 크로스페이드 | 음향 모델링 구성 | Stage B 실녹음 교체 계획 |
|---|---|---|---|---|---|---|
| `asmr_eaves_rain` | `asmr_eaves_rain.m4a` | 무료 | `180Hz ~ 4.2kHz` · LPF `5.2kHz` | `3.5s` | 기와 지붕 핑크 노이즈 빗줄기 + 돌확 낙수 피치 감쇠 340개 | CC0 한옥 처마 빗소리 필드 레코딩(48kHz) 드롭인 교체 |
| `asmr_ink_grind` | `asmr_ink_grind.m4a` | 무료 | `320Hz ~ 3.4kHz` · LPF `4.4kHz` | `4.0s` | 2.65초 원형 회전 압력 LFO + 젖은 돌결 마찰 필터 | CC0/자체 스튜디오 흑석 벼루 먹 갈기 실녹음 교체 |
| `asmr_hearth_fire` | `asmr_hearth_fire.m4a` | 무료 | `110Hz ~ 2.8kHz` · LPF `4.0kHz` | `3.5s` | 브라운 노이즈 저역 화로 공명 + 참숯 미세 파치클 420개 | CC0 참숯 화로 장작 실녹음 교체 |
| `asmr_bamboo_wind` | `asmr_bamboo_wind.m4a` | 패스 | `240Hz ~ 3.8kHz` · LPF `4.8kHz` | `4.5s` | 이중 저주파 돌풍 LFO + 댓잎 고역 대역통과 스침 | CC0 담양 대숲 산바람 필드 레코딩 교체 |
| `asmr_eaves_chime` | `asmr_eaves_chime.m4a` | 패스 | `650Hz ~ 3.2kHz` · LPF `4.6kHz` | `4.0s` | 미풍 베이스 + 10~14초 간격 청동 풍경 4배음 감쇠(4.5s) | CC0/자체 청동 풍경 실녹음 교체 |
| `asmr_kettle_tea` | `asmr_kettle_tea.m4a` | 패스 | `150Hz ~ 3.0kHz` · LPF `4.2kHz` | `3.5s` | 무쇠 주전자 저역 끓음 + 기포 버블 620개 + 찻물 김 | CC0/자체 무쇠 주전자 찻물 끓임 실녹음 교체 |

> 모든 파일은 Stage B에서 동일한 `trackId`·`60.0s`·`-18.0 LUFS` 규격의 CC0/상업 라이선스 실녹음 필드 레코딩 원본으로 코드 변경 없이 무중단 교체할 수 있도록 설계되어 있습니다.
