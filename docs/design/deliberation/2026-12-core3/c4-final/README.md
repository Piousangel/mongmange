# 숙의 C4 · 색·주인공 최종 시험 (2026-12-01)

## 한 장 요약
**한 줄: 색은 이겼고 피드는 못 이겼다.** 우리 넷 중 쪽·주홍 계열(F1·F4)이 8/9, F1이 1위 표 5/9, 64px 몽망이 찾기가 100%다. 하지만 피드 8장에서 F 안은 0표다(클레이 6 · C3 M1 2 · 콜라주 1, 클레이 이유는 입체감 6/6). Q2 최종 화풍은 **F1 담묵 담채(쪽·주홍)**다. 합격선은 64px만 통과했고, 피드·낡음(56%)·애도(2/9)는 실패했다. **오너 판단이 필요하다.** 모두 [추정]이다.

| | 결과 |
|---|---|
| 후보 | F1 쪽·주홍 · F2 쪽·송화·연두 · F3 주홍 한 점(대조) · F4 F1 + 사물 7 + 몽망이 28%. 공통 바탕은 M3 종이 물성 + M1 겹 그림자, 노화 0, 길 끝 = 해, 흰 항아리 0. 장면: (가) 28밤 공유 (나) 아침 꿈 '연' (다) 이레 그림 (라) '할머니' 날 꿈. `variants.md` |
| 생성 | **27장**(상한 50). 2.1 23장(1차 13 · 애도 다시 뽑기 4 · 일관성 6), Pro 4장(채택 F1만). 402 없음. 장부에 '탐색' 2행 |
| 패널 | 새 판정자 9명(C3와 같은 구성), 피드 8장(F1~F4 + 클레이·콜라주 + C3 M1 + 일반 앱). `panel/scores.md` |
| 제작 검토 | 일관성 시험(같은 프롬프트 4회 × F1·F2) + Pro 재생성. `review.md` |
| 결론 | `conclusion.md` |

| (25점) | H = F1 | L = F2 | T = F3 | W = F4 |
|---|---|---|---|---|
| 합 · 1위 표 | 19.3 · **5** | 17.3 · 2 | 17.1 · 0 | **19.7** · 2 |
| 우리 넷 중 피드 | **5** | 1 | 0 | 3 |
| 낡음·무서움 | 5/9 (청회색 애도 바탕·먹 웅덩이) | **0/9** | 9/9 (무채) | 5/9 |
| 애도 날 불쾌 | 2/9 | **0/9** | 9/9 | 2/9 |
| 64px 몽망이 찾기 | 9/9 | 9/9 | 9/9 | 9/9 |
| 몽망이 같음 · 크기 | 4.0 · 과함 9/9 (네 안 모두) | | | |

## 한계
- 판정자는 모두 AI 역할극이다. '5초'는 '첫눈 답'으로 대신했다. 영어권 판정자도 한국어로 답했다.
- 판정은 2.1 바탕본으로 했다. 고친 최종 제안(`boards/final-F1.jpg`: Pro 바탕, 몽망이 18~20%, 송화 볕 애도 바탕)은 **패널이 보지 않았다.**
- 몽망이 22~28%는 PM 규칙대로 넣었고, 패널이 9/9 과하다고 했다. 크기 효과와 색 효과가 한 판에 섞였다.
- 아트·앱 리드 검토는 의장이 그 관점으로 썼다. 별도 리드는 띄우지 않았다.
- 코드·DECISIONS·roadmap은 고치지 않았고 커밋하지 않았다. 문서 작업이라 타입체크·테스트는 돌리지 않았다.

## 파일
| 경로 | 내용 |
|---|---|
| `variants.md` | 후보 정의, 공통 규칙, 생성 기록·다시 뽑기 이유 |
| `panel/scores.md`, `panel/brief.md`, `panel/answers/*.md` | 집계, 판정 안내, 판정자 9명 원문 |
| `review.md` | 담채 일관성 시험, Pro 재생성, 제작 가능성·일정 |
| `conclusion.md` | Q2 최종 화풍, 합격선, 남은 차이, 오너 판단 요청 |
| `boards/feed.jpg`·`tiny.jpg`·`team-F1~F4.jpg`·`mongs.jpg`·`consistency.jpg`·`final-F1.jpg` | 압축 보드(JPG q78~80, 장당 ≤ 220KB) |
| `tools/` | `gen4.mjs`(50장 상한·402 멈춤·`--rep` 일관성), `mkspec.py`(작업 명세 생성) → `*.json`, `compose4.html`(합성), `board4.html`(보드), `sheet.html`(검수), `serve.mjs`(캡처), `shots*.json` |
| 저장소 밖 `/Users/hyunseok/Developer/mongmange-assets/deliberation/c4/` | `gen/`(생성 원본·프롬프트·`log.jsonl`·`count.json`), `sets/`(낱장 PNG), `blind/`(판정자에게 준 자료) |

## 다시 만들기 (저장소 루트)
```
T=docs/design/deliberation/2026-12-core3/c4-final/tools
node $T/serve.mjs $T/shots.json && node $T/serve.mjs $T/shots-final.json
node $T/serve.mjs $T/shots-boards.json && node $T/serve.mjs $T/shots-cons.json && node $T/serve.mjs $T/shots-finalboard.json
```
