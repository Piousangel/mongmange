# 코드 리뷰 — feat/v3-preflag-gates (롤백 게이트·7점 줄·제목 줄·바탕 신호·몸 모양 고정·한지 스프링)

- 리뷰어: QA-1(코드) + QA-3(안전·접근성). 2026-12-02. 수준: **높음**(세이브 판·서버 계약·이행).
- 대상: `origin/feat/v3-preflag-gates`, main 대비 e757343(판 4 롤백 게이트)·842c7e3(7점 줄·제목 줄)·42f9172(바탕 신호)·c9b4e90(몸 모양 고정)·1802f82(한지 스프링)·972ca44(docs)·f03d40a(주석 글자). 26파일 +502/−61.
- 확인 방법: diff 직접 읽음. 사본 두 개(`mongmange-rv-gates` = 이 브랜치, `mongmange-rv-old` = **main 617e382, 판 3 옛 빌드**)에서 옛 빌드 실측을 재현했다. 변이 8개, 시험(core·server·contract·mobile), 타입체크를 돌렸다. 사본은 끝나고 지웠다. 작성자 worktree는 손대지 않았다.

## 판정: **병합 가능 — 단 배포 순서를 문서·체크에 넣는 것(중간 1)을 서버 첫 배포 전 조건으로**
세이브 판 올림의 핵심 경로는 옛 빌드 실측까지 맞는다. 서버는 아직 원격 자원이 없어(deploy/README 머리) 순서 위험이 지금 당장 터지지는 않는다. 그래서 병합을 막지 않는다.

## ① 판 4 롤백 게이트 — 확인 결과
- **옛 빌드 실측 재현(main 617e382 core, `V3_VERSION = 3`)**: 이 브랜치로 건네기 획이 든 판 4 세이브·업로드 본문을 만들어 옛 core에 넣었다.
  - `readSaveV3` → `futureVersion=true`, state null, error `future`. 기기 세이브 위에 `writeSaveV3`를 하면 → `ok=false`, **원문 바이트 그대로, corrupt 칸 생성 0**. `checkUploadBodyV3`(업로드) → `{kind:'future'}`. 죽지 않는다.
  - 같은 세이브를 판 3으로 바꿔 옛 빌드가 읽고 다음 날 손 획을 그으면 `TypeError: Cannot read properties of undefined (reading 't')`. 게이트가 막으려는 위험이 실제로 있음을 확인했다.
- **새 빌드**: 판 3 기기 세이브·업로드 본문을 읽으면 메모리에서 판 4로 올리고 다음 저장에서 4로 쓴다(`validateV3`·`parseUploadV3`). 판 2는 invalid, 판 5는 future, 판 6+는 `future_too_far`(server `inspectSave`).
- **서버 validated 경로**: `inspectSave`는 core `checkUploadBodyV3`를 그대로 쓴다. 판 3·4는 ok(validated), 판 5는 future(원문 보관, validated=false), 판 6은 422다. 계약 상수 = core 값 시험이 있다(`SAVE_V3_BLOCK_VERSION`·`SAVE_V3_BLOCK_MIN_VERSION`).
- **계약 시험 범위**: 새 쪽(서버 3·4·2·+1·+2)은 저장소 시험이 덮는다. 옛 쪽(판 3 서버·앱이 판 4를 만남)은 '판 +1 흉내'로만 덮는다(`v3-rollback-gate`). 실제 옛 코드 실측은 저장소에 없다(작성자 scratchpad와 이 리뷰의 재현뿐). 아래 낮음 1에 적었다.
- **바이트 고정본 시험 변경의 정당성**: `v3-jeong` M4 이전 sha 비교는 먼저 `version === V3_VERSION`(4)을 확인한 뒤 판 칸만 3으로 되돌린다. 나머지 바이트는 그대로 묶여 정당하다. `v3-meal`·`v3-state`·`v3-cloud`의 3→`V3_VERSION` 치환도 의도와 맞는다.
- 변이:
  - (G1) 판 3을 읽고 판을 올리지 않음 → 실패, 잡힘.
  - (G2) 업로드 판 3 거부 → 실패, 잡힘.
  - (G3) `V3_VERSION` 3으로 되돌림 → 2건 실패, 잡힘.

## ② 몸 변형 0 — 확인 결과
- v3에서 몸이 그려지는 화면을 모두 찾았다.
  - 홈(`GameHome` — `lockShape(v3On)`이 숨·밤 늘어남·쓰다듬기·대답 몸짓의 sx·sy를 마지막에 덮음)
  - 인트로(`shapeLock={isOn('conceptV3')}`)
  - 아침(`volume` → `shapeLock`)
  - 이름 꼬리표(`NameTag` — 정지 프레임, 변형 없음)
- **StrokeScreen은 v3에서 닿지 않는다**: `onBrush`가 `getV3()`가 null일 때(v2)만 `setMode('stroke')`를 부르고, v3는 낱말 시트 → `handoverEvent`로 바로 건넨다. M1Board는 개발용이다.
- v2는 `lockShape(false)`가 값을 그대로 돌려주고, `petResponse(…, false)`가 옛 식과 같다(시험).

## 중간

### M1. '서버 먼저 배포' 순서가 계약 주석·DECISIONS에만 있고, 배포 문서·체크에는 없다
- 위치: `packages/contract/src/index.ts`(`SAVE_V3_BLOCK_MIN_VERSION` 주석), DECISIONS 972ca44. `apps/server/deploy/README.md`·`deploy.sh check`에는 판 순서 항목이 없다.
- 실패 시나리오: 앱(판 4)이 먼저 나가면 옛 서버는 판 4 본문을 +1 future로 원문 보관만 한다(validated=false). 판 5 앱이 판 3 서버에 닿으면 422 `future_too_far`라 맡겨 두기가 실패한다. future로 보관된 본이 서버를 올린 뒤 다시 검증되는지도 코드에서 찾지 못했다[추정]. 판 올림은 앞으로도 되풀이되므로 사람 기억에 맡기면 언젠가 어긋난다.
- 고칠 방향:
  - deploy/README 배포 절차에 '세이브 판(`SAVE_V3_BLOCK_VERSION`)을 올린 릴리스는 서버를 먼저, 앱·OTA는 서버 smoke 뒤' 한 줄을 넣는다.
  - `smoke`나 `/version`에 서버가 받는 v3 판 상한을 노출하고, 앱 릴리스 체크(verify나 OTA 게시 스크립트)가 그 값 ≥ 앱 `V3_VERSION`을 확인한다.
  - future 보관 본을 서버 업그레이드 뒤 다시 검증할지 정해 적는다.

### M2. 몸 모양 고정의 화면 연결 시험이 '플래그 값'을 보지 않는다 — 아침 화면 변이가 살아남음
- 위치: `apps/mobile/test/v3-shape-lock.test.ts` '화면 연결(정적 검사)'.
- 변이: `MorningScreen`의 `const shapeLock = !!volume;`을 `false`로 바꿔도 6/6 통과(**살아남음**). 정적 검사가 `...lockShape(shapeLock, `라는 글자만 확인하기 때문이다. 홈의 `lockShape(v3On && false, …)` 변이는 잡혔다.
- 실패 시나리오: 나중에 아침 화면의 `volume`·`shapeLock` 연결이 끊겨도 시험이 통과한다. 그러면 v3 아침에서 숨 부풂이 되살아난다. 섭식 안전 결정('말랑 변형 0') 위반이다.
- 고칠 방향: `shapeLock`의 출처까지 확인한다(`/const shapeLock = !!volume;/`). 또는 frame 계산을 순수 함수로 빼서 v3 = 1·v2 = 옛 값을 수치로 시험한다.

### M3. [QA-3·접근성, 이 PR 이전부터] v3 바탕 카드의 스크린리더 설명·앨범 캡션이 그려지지 않은 옛 모티프(사물)를 말한다
- 위치: `screens/cardText.tsx`의 `cardA11y`(motifName·motifScene), `NoteSheet` Album의 `note.thumb`(motifName).
- 실패 시나리오: v3 카드는 바탕(들·물가·언덕 길·애도)에 몸만 앉고, 애도 날은 사물이 0이다. 그런데 스크린리더는 '이불…' 같은 옛 모티프 장면을 읽고, 앨범 썸네일 밑 글도 같은 이름을 보인다. 보는 사람과 듣는 사람이 다른 카드를 받는다. 애도 날에는 G1('사물로 옮기지 않는다')의 뜻이 글자로 새어 나온다. 이번 PR이 제목 줄을 숨긴 것 자체는 정보 손실이 아니다. 이름 세로줄에 날 이름이 있고, 문장은 카드 아래·스크린리더 설명에 남아 있다. 다만 ③을 보다가 발견해 적는다.
- 고칠 방향(conceptV3 켜기 전): v3 바탕 카드면 `cardA11y`·앨범 캡션이 바탕 장면 이름을 말하고, 애도 날은 사물 이름을 빼게 한다.

## 낮음
- **L1.** 옛 빌드 실측(판 4 세이브를 판 3 core에 넣기)이 저장소 시험에 없다. 이 리뷰에서 재현했지만 다음 판 올림 때 다시 해야 한다. 고칠 방향: 옛 판 core 고정 사본이나 실측 스크립트(`scripts/rollback-probe.mjs`: git archive → 옛 core로 판 N+1 본문 검사)를 둔다.
- **L2.** 게이트는 **이 빌드가 한 번 쓴 뒤부터** 지켜진다. 건네기가 있지만 판 3을 쓰던 빌드(현재 main)가 이미 쓴 세이브는, 이 빌드가 다시 쓰기 전에 옛 빌드로 롤백하면 여전히 죽는다. 내부 기기뿐이고 첫 저장이 곧 일어나므로 위험은 작다. DECISIONS 위험에 한 줄 적기를 권한다.
- **L3.** 한지 스프링이 도는 중에 다시 잡으면 `onUpdate`가 `drag.value = translationY`(0부터)를 넣는다. 그래서 되돌아오던 한지가 첫 프레임에 제자리로 튄다. 이번 PR이 고친 '한 프레임 튐'이 재진입 때 되살아나는 것이다. 상태가 꼬이지는 않는다: `lift`는 `liftAt` 가드로 한 번만 불리고, 연타(이동 0)는 `snap`이다. 고칠 방향: `onStart`에서 `cancelAnimation(drag)` 뒤 시작값을 기억해 `base + translationY`로 쓴다. 감쇠비는 26/(2√190) ≈ 0.94라 넘침이 0.01% 미만이다(시험 맞음).
- **L4. [추정, 범위 밖]** '실루엣·크기 고정'을 내걸었지만 v3 홈·아침의 몸 크기 `s`는 여전히 `selectVisual(...).coreScale`로 획 수에 따라 자란다(카드 계산에서 획 0 → 28일 때 핵 배율이 약 1.5배). R8 '몸 불변'과 같은 결정인지 기획 확인이 필요하다. 이레 영상(`IreFrameArt`)의 `frame.scale`도 같다.

## 확인했고 문제없음
- **7점 줄**: 한지 오림 밖에서 그린다. 바탕 없는 카드는 `dotsStyle` null로 옛 경로 그대로다. 대비 ≥ 3:1을 렌더 화소로 재는 시험이 있다.
- **바탕 신호**: 그날 바탕 0/1만 신호로 준다. 밤 테마면 `cardBgWant`가 null이다(시험).
- **제목 줄 숨김(③)**:
  - 남는 이름 세로줄에 날 이름이 들어 있다(`card.name`). 숨긴 'sub'은 날 이름이라 정보 손실이 없다.
  - 문장은 아침 화면이 카드 아래 큰 글(`lineText`, 글자 크기 배율 적용)로 보이고, 크게 보기는 `viewer-line`(배율 상한 1.5, 스크린리더 중복을 막으려 숨김)으로 보인다. 스크린리더 설명(`cardA11y`)에는 문장이 그대로 있다. 공유 이미지는 옛 배치(글 있음) 그대로다.
- **한지 놓기(④)**: 문턱 밖 → lift(한 번), 문턱 안 → spring, 모션 줄이기·0 → snap. 연타에서 상태가 꼬이지 않는다(L3의 시각 튐만 남음).

## 시험·변이 (사본)
- 변이 8개:
  - 잡힘: G1·G2·G3(판 게이트), S2(홈 lockShape).
  - **살아남음**: S1(아침 shapeLock = false) → M2.
  - 옛 빌드 실측 3종: 읽기 future, 덮어쓰기 0, 업로드 future. 판 3 사고 재현 1종.
- 전체 실행: 타입체크 전부 통과. core 40파일 916 통과·2 건너뜀, contract 5파일 140 통과, mobile 64파일·798 통과·10 건너뜀, **server 26파일 325 통과**(처음엔 다른 시험과 동시에 돌려 14파일이 실패했다. 혼자 다시 돌리니 전부 통과해 환경 부하로 본다[추정]). lint는 안 돌림.
