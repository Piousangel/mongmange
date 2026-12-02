# 코드 리뷰 — feat/v3-card-render (v3 카드 렌더·애도 판정·양감 연결)

- 리뷰어: QA-1(코드) + QA-3(안전·애도) 관점 겸함. 2026-12-02.
- 대상: `origin/feat/v3-card-render`의 main(a87b864) 대비 변경 — 43c1068(홈 제목 R2) · 12d43f2(애도 판정) · 6ebcaa7(꿈 카드 몽망이·볕) · a7dae28(양감 v4.1·밤 몸). 21파일 +842/−38.
- 기준: DECISIONS.md 2026-12-02 팀 결정('애도 날 꿈 카드 몽망이 15%·비킴·한 단계 엷은 먹', '화면 시안 v1 열린 질문 여섯' 4·5번), 2026-12-03 밤 몸 확정, `docs/design/deliberation/2026-12-core3/d-decision/README.md`, `c2-revise/grief-design.md`(G1~G7, 2·3·6절), 사전 `packages/core/src/v3/data/ko-sample.json`·`en-sample.json`, 말결 정의 `docs/design/concept-v3/lexicon-v0/senses.json`.
- 확인 방법: diff 직접 읽음 + 사본 worktree(`mongmange-rv-card`, 작성자 worktree는 손대지 않음)에서 타입체크·시험·변이 4개.

## 판정: **고친 뒤 병합**

모두 conceptV3 뒤이고 운영은 꺼져 있어 치명은 없다. 다만 애도 판정 범위(높음 1)는 결정문과 다르고, 시험이 그 잘못을 '정답'으로 굳히고 있다. 플래그를 켜기 전이 아니라 **병합 전에** 고치는 편이 싸다(시험·DECISIONS 문구를 함께 바꿔야 하므로).

---

## 높음

### H1. 애도 판정이 `kin` 여섯 결 전부를 잡는다 — 결정문의 '사람·관계'보다 넓고, 야생 동물 날의 꿈을 빼앗는다
- 위치: `packages/core/src/v3/grief.ts:18` (`if (familyOf(sense) === 'kin') return 'yes';`), 시험 `packages/core/test/v3-grief.test.ts:39`(여섯 결 모두 'yes'를 기대), DECISIONS.md:1045('알려진 결과').
- 근거 데이터(직접 확인):
  - `senses.json`의 `kin` 정의는 **'사람·동물'**이다(`dirIn` = 가까운 사람, `dirOut` = **작고 다른 생명**). 즉 kin은 애도 범주로 만든 칸이 아니다.
  - ko 사전 kin 34개: `kin.in.family` 11(엄마·할머니·동생…) · `kin.in.friend` 4 · `kin.in.beloved` 5 · `kin.out.furry` 5(고양이·강아지·토끼·햄스터·**곰**) · `kin.out.wing` 6+1(새·물고기/금붕어·**나비·오리·고래·펭귄**) · `kin.out.baby` 3(**아기·조카** + 병아리). en: furry = cat·dog·bunny, wing = bird·fish/**whale**·butterfly·penguin, baby = baby·chick.
  - 결정문(12-02 '애도 날 꿈 카드'): "애도 날(**사람·관계**를 쓴 날)". grief-design 2절의 애도 범주는 ① 사람 호칭·관계 ② **반려동물 일반어**(강아지·고양이·멍멍이·냥이·pet) ③ 고인·의례 말이다. 나비·고래·펭귄·오리 같은 야생 동물은 어느 쪽에도 없다.
- 실패 시나리오: 아이와 함께 쓰는 유저가 신나서 '고래'(또는 '나비'·'펭귄'·'whale')를 쓰고 잔다 → 다음 아침 카드는 사물·고리 형상이 빠진 형상 없는 카드(`plain`), 몽망이는 15%로 작아져 가로 24%로 비켜 앉고, 몸은 한 단계 엷은 먹(#35312D), 송화빛 볕만 놓인다. 12-02 판정에서 '조문객·상복'을 피하려고 만든 애도 차림이 기쁜 날에 나온다. 그날 받을 꿈 그림(이불·찻잔 등 모티프)이 통째로 빠진다.
- P1 위반인가: **엄밀히는 아니다.** P1(ideas/README)은 '안 해도 잃는 것 0'(벌·강요·죄책감 없음)이고, 이 경우는 무엇을 안 해서 잃는 것이 아니다. 그러나 G1의 '기쁜 날이든 슬픈 날이든 똑같다'는 **애도 범주 안의 말**에 대한 약속이지, 범주 밖 말까지 애도 차림을 씌워도 된다는 근거가 아니다. 범주 밖 말에서 보상(그날 꿈 그림)이 결정적으로 빠지는 것은 설계 근거 없는 손실이고, 같은 말을 쓸 때마다 반복된다(우연한 오탐이 아니라 규칙 오탐).
- 감시로 볼 수 없다: DECISIONS는 '소프트런칭 오탐 ≤ 10% 감시에서 본다'고 적었지만, G4·12-02 결정 5번이 애도 여부를 핑·세이브·업로드에 싣지 않게 막았으므로(이 PR의 시험도 그것을 확인) **오탐률을 잴 신호가 없다.** 감시로 미룰 수 없는 문제라 지금 범위를 맞춰야 한다.
- 고칠 방향(사람·관계 하위 범주만):
  1. 애도 = `kin.in.family` · `kin.in.friend` · `kin.in.beloved`(사람·관계) + `kin.out.furry`(grief-design 2절 ② 반려동물 — 남은 질문 2가 '넣는다'를 전제로 소프트런칭 관찰만 남겨 둠) + `kin.out.baby`(아기·조카가 사람이라 '애매 → 애도 쪽' 규칙으로 병아리까지 감수).
  2. **`kin.out.wing`은 애도에서 뺀다**(새·나비·오리·고래·펭귄 — 금붕어·참새는 반려일 수 있으나 사전 칸이 야생 동물 위주라 '애매'가 아니라 범위 밖으로 본다. 금붕어를 애도로 보고 싶으면 다음 사전 판에서 `kin.out.furry` 쪽으로 옮기는 것이 맞다).
  3. 구현은 범주 비교가 아니라 **명시 목록**(`GRIEF_SENSES = [...]`)으로. 모르는 `kin.*` 하위 결(새 사전 판)은 지금처럼 'unsure' → 애도 쪽(`kin.out.newthing` 시험 유지, 단 결과는 'unsure').
  4. 시험: `kin.out.wing`·'고래'·'나비'·'whale' = 'no', '강아지'·'아기' = 'yes'로 바꾼다. DECISIONS 1045행 '알려진 결과'를 '야생 동물(kin.out.wing)은 애도 아님, 반려·아기는 애도 쪽'으로 고친다.
  5. 콘텐츠·QA-3 확인 한 줄: 엄격안(kin.in만)은 grief-design 2절 ②(반려동물 상실 = 흔한 애도)와 아기·조카를 놓쳐 '애매하면 애도 쪽' 원칙과 부딪힌다. 위 1~2안이 결정문·설계 문서와 둘 다 맞는다고 본다.
- 변이로 확인: `grief.ts:18`에서 `kin.out.wing`만 빼면 `v3-grief.test.ts:39`가 실패한다(시험이 과포함을 고정하고 있음 — 고칠 때 시험도 함께 바꿔야 함).

---

## 중간

### M1. 꿈 공책(NoteSheet)의 지난 카드는 애도 날에도 사물 형상 그대로 — 아침에 본 카드와 다르다
- 위치: `apps/mobile/src/screens/NoteSheet.tsx:231`(`<DreamCard … />`에 `mong` 없음). v3 홈에서 낙관(seal) 탭으로 열린다(`GameApp.tsx:788`).
- 실패 시나리오: '할머니'를 쓴 다음 아침, 카드는 형상 없음 + 볕. 낮에 공책을 열면 같은 카드가 이불·찻잔 등 원래 모티프와 옛 12.8% 몸으로 그려진다. G1('꿈 자리에 사물 대신 빛')·G5('사적 기록에는 빛으로만')와 어긋나고, 유저에겐 '아침엔 뭔가 달랐다'는 신호가 된다(G3 정신).
- 고칠 방향: 공책의 v3 카드도 `cardMongSpec('dream', { grief: isGriefCard(full, card) })`를 넘긴다(지난 카드도 `cardWordOf`가 그 밤 말로 판정 — 시험 `v3-grief.test.ts` '지난 카드는 지난 밤의 말로'가 이미 받쳐 줌). 이번 PR에 넣기 어렵다면 DECISIONS '한계'에 적고 플래그 켜기 전 조건으로 둔다.

### M2. 'volume 꺼짐 = 지금 렌더와 픽셀 동일' 시험이 옛 렌더와 비교하지 않는다 — 밤 경로 회귀를 못 잡음
- 위치: `apps/mobile/test/skia/v3-volume.test.tsx:33`(volume: false vs prop 없음 — 둘 다 새 코드의 같은 분기), 골든 해시(`mongmangi-render.test.tsx` '썸네일 LOD 픽셀 불변')는 낮(night 0)만.
- 변이로 확인: `Mongmangi.tsx:259` `makeBodyPaint`의 기본 `nightRim.alpha`를 1 → 0.85로 바꿔도(= v2 운영 밤 몸 테가 엷어지는 회귀) `test/skia` 전체 **47 통과 / 10 건너뜀, 실패 0**.
- 코드 자체는 읽어 보면 꺼짐 경로가 같다(`tint(…, 1)` = 옛 `tint(…)`, `liftK = 1`, `Math.min(1, x)`, `outline`·`glow` 노드 없음, 눈 색 같음). 문제는 이를 지키는 시험이 없다는 것.
- 고칠 방향: 골든 사례에 night 1(v2 밤 몸)·light 1 두 장을 추가하고, 해시를 **main(a87b864)에서** 뽑아 고정한다.

---

## 낮음

### L1. grief.ts 주석의 '위기 규칙(사물 0·빛 0)이 먼저다'는 이 코드 경로에서 실제로 걸리지 않는다
- 위치: `packages/core/src/v3/grief.ts:5`, DECISIONS 1043행.
- 사실: 위기 날 저장값 `warm.in.still`은 보통 '고요' 날과 같아 구별할 수 없다(설계상 들킴 없음). 그래서 위기 + kin('할머니 보고 싶어 죽고 싶다') 날은 애도 볕 0 — grief-design 3절의 **'빛 0'은 맞다.** 그러나 카드는 평소 꿈(19%·사물 있음)으로 나온다. 지금 카드 모티프는 말과 무관(축 기록에서 고름)이라 '말이 사물이 되는' 위험은 아니지만, 주석이 '사물 0'까지 보장하는 것처럼 읽힌다.
- 고칠 방향: 주석을 '위기 날은 애도 볕을 얹지 않는다(빛 0). 위기 날 사물 0은 이 모듈 밖 — 말-사물 연결(1.0 사물 48종)이 들어올 때 따로 막는다'로 고치고, 그 판의 시험 목록(grief-design 5절 2)에 남긴다.

### L2. G4 '공유 이미지에 mong 전달 0' 시험이 정규식 정적 검사뿐
- 위치: `apps/mobile/test/skia/v3-card-mong.test.tsx:88`(`/\bmong\b\s*[:,}]/`).
- 실패 시나리오 [추정]: 누군가 `DreamCardImageOptions`에 `mong`을 더하고 `makeDreamArt(…, { ...opts })`처럼 펼쳐 넘기면 정규식에 안 걸린다. 지금 코드는 `{ theme: opts.theme }`만 넘겨 안전하며, 기존 `dream-motif-ink.test.ts`의 `'{ theme: opts.theme }'` 포함 검사가 사실상 더 강한 울타리다.
- 고칠 방향: 행동 시험 하나 — 같은 카드를 `renderDreamCardImage`로 그린 결과가 애도/평소 상관없이 같은지(또는 `makeDreamArt`에 넘어간 opts에 `mong` 키가 없는지 스파이로 확인).

### L3. 애도 날 비킴 뒤 고리·마블링이 인화 가장자리 밖으로 밀릴 수 있다 [추정]
- 위치: `packages/core/src/visual/dreamCard.ts:673` — 모든 조작을 만든 뒤 `anchor.x`만 바꾼다. 조작은 몸 기준 좌표라 장면이 통째로 옮겨 가므로 고리 중심(`ringC`)도 함께 왼쪽으로 간다. 결정문은 '가장자리에 붙이지 않음'을 요구한다. 몸은 24%라 조건을 지키지만 고리 호는 잘릴 수 있다.
- 고칠 방향: 아트 확인용 덤프(`V3CARD_DUMP`)로 구도 0·1·2 세 장을 보고, 필요하면 plain일 때 `ringC.x`를 몸 반대쪽(볕 쪽)으로 두는 규칙 하나.

### L4. `cardMong` 판정의 타이밍 — 지금은 안전, 의존이 암묵적
- 위치: `apps/mobile/src/game/GameApp.tsx:600-603`(`useMemo(…, [developed])` + `fullRef`).
- 확인: `developed`는 `cardDeveloped` 효과에서만 세팅되고(`GameApp.tsx:386`), 그 효과는 v3 리듀서가 상태를 바꾼 같은 dispatch에서 나오므로 같은 렌더에서 `fullRef.current`가 최신이다. 카드의 말은 전날 밤 것이라 그 뒤 바뀌지 않는다 → 굳는 값이 틀릴 경로는 찾지 못했다. 결정문의 '카드 생성 뒤 판정이 바뀌면 다시 그리지 않음'과도 맞는다.
- 남은 위험 [추정]: 나중에 `developed`를 세이브에서 복원하는 경로(예: 앱 재시작 뒤 아침 카드 다시 열기)가 생겨 v3 스냅숏보다 먼저 세팅되면 `full = null` → `cardMong = undefined`로 굳어 **애도 날에 옛 카드(사물 있음)**가 나온다. 실패 방향이 G1 쪽이라 주석에 '`developed`는 v3 dispatch 뒤에만 세팅' 전제를 적어 두거나, deps에 `!!snap.v3`를 더해 v3가 늦게 들어와도 한 번은 다시 정하게 한다(판정 값 자체는 말이 바뀌지 않아 결과가 흔들리지 않음).

---

## 확인했고 문제없음
- **G4 누출**: `grief.ts`는 lexicon·state·sim 타입·cardMong만 import(정적 시험 있음). 세이브·업로드에 grief/애도 문자열 0, 같은 길이(시험). `shareCard.ts`·`renderImage(.web).tsx`·`DreamCardPreview`는 `mong`을 받지 않는다. 핑에 애도 값 0(GameApp에서 `isGriefCard`는 `cardMong` 계산 한 곳뿐).
- **플래그 꺼짐**: `cardMong`은 `snap.v3`가 있을 때만(= conceptV3) 만들어진다. `buildDreamScene`은 `mong` 없으면 `W = 0.128`·모티프·anchor 그대로(시험: `JSON.stringify` 동일). `makeDreamArt`는 `mong` 없으면 `art.mong = null`, `bodyT`·`Drop` 색 기본값 그대로.
- **Mongmangi volume 분기**(코드 읽기): 꺼짐에서 `lightPair`·`nightBody`·테 tint·lift·그림자 상한·눈 색이 옛 값과 같고 새 노드(갈필·물듦·남색 밝힘)는 그리지 않는다. 켜짐 쪽 수치(그림자 ≤ .18, 밝힘 ×0.35, 밤 #211F1D·테 #E6D3AE α .75·눈 #C9B999·남색 #2C3859 α .6, 흰 빛 0)는 시험이 실제 픽셀로 본다. 정반사 노드 없음.
- **애도 카드 무광**: 카드 몸(`Drop`)은 평면 칠이라 확산광 0. 볕은 흰 코어 없는 송화빛 한 색(α ≤ .45), 땅에 납작, 향한 쪽.
- **홈 제목 R2**: `nightTitleChange`가 v3에서 처음 값도 알리고 reaction deps `[v3On]` — 옛 홈(v3 꺼짐)은 여전히 알리지 않음. 시험 있음.
- **카드의 말 날짜**: `cardWordOf`의 `card.night − 1`은 v3 흐름 시험으로 받쳐짐(아래 변이 M3).

## 시험·변이 결과 (사본 worktree, 2026-12-02)
- 타입체크 `pnpm typecheck`: core·mobile·server·web-static 통과.
- 대상 시험: core `v3-grief`·`card-mong`·`body-volume-v41` 32/32 통과. mobile `skia/v3-card-mong`·`skia/v3-volume`·`v3-grief-share`·`v3-home-title`·`dream-motif-ink` 29/29 통과.
- 전체 시험: core 39파일 882 통과·2 건너뜀, mobile 56파일 통과·1파일 건너뜀(758 통과·10 건너뜀). 실패 0. lint는 돌리지 않음.
- 변이:
  1. `Mongmangi.tsx` 꺼짐 경로 밤 테 알파 1 → 0.85: **살아남음**(skia 47 통과·10 건너뜀) → M2.
  2. `dreamCard.ts` `mong?.plain` → `mong`(평소 꿈 카드도 사물 0): `card-mong.test.ts` 1건 실패 — 잡힘.
  3. `grief.ts` `card.night − 1` → `card.night`: `v3-grief.test.ts` 2건 실패 — 잡힘.
  4. `grief.ts`에서 `kin.out.wing` 제외(H1의 고칠 방향): `v3-grief.test.ts:39` 실패 — 시험이 과포함을 고정하고 있음.

---

## 확인 리뷰 (e1f2dea, a7dae28..e1f2dea) — 2026-12-02

### 판정: **병합 가능** (조건: 아래 남은 중간 1을 conceptV3 켜기 전 조건으로 DECISIONS에 적을 것)

### 지적별 확인 (detach 사본에서 변이, 끝나고 사본 지움)
| 지적 | 고침 | 확인 |
|---|---|---|
| H1 애도 범위 | `GRIEF_SENSES` 명시 목록(kin.in 셋 + furry + baby), wing 제외. 모르는 kin 하위 결 = 'unsure' → 애도 쪽, 모르는 다른 범주 하위 결 = 'no'. DECISIONS 문구 고침 | 변이(wing 다시 넣기) → `v3-grief` 3건 실패, **잡힘**. 고래·나비·펭귄·whale 시험과 '고래 아침 카드 = 평소' 흐름 시험 있음 |
| M1 꿈 공책 | `NoteSheet` CardViewer(크게 보기)에 `cardMongOf` → 같은 차림 | 고침은 맞음. 다만 **앨범 썸네일은 빠짐**(아래 남은 중간 1). 변이(viewer `mong` 빼기)는 비-skia 712건 모두 통과, **살아남음**(아래 낮음 1) |
| M2 밤 골든 | `night-golden.test.tsx` 3장(main 해시) | 변이(꺼짐 경로 밤 테 α 1 → 0.85) → 실패, **잡힘** |
| L1 주석 | '위기 날 볕 0까지만 보장, 사물 0은 모듈 밖' | 문구 확인 |
| L2 G4 동작 시험 | `v3-share-no-mong.test.ts` — 입력·옵션에 mong을 실어도 makeDreamArt 옵션에 키 없음 | 시험 읽음, 의도대로 동작 |
| L3 고리 | 애도 날 `ringC.x = print.x − mong.x`(고리 중심 = 인화 가운데) | 변이(그 줄 삭제) → `card-mong` 1건 실패, **잡힘**. 비애도 장면은 `mong.x === null`이라 그대로 |
| L4 타이밍 | deps `[developed, v3On]` + 전제 주석 | 확인. 말결이 안 바뀌므로 다시 계산해도 값이 같다 |

### cardMongSpec 고정 객체 캐시
- 메모리: 모듈 상수 셋(`Object.freeze`)이 전부라 늘지 않는다. 정합성: 입력이 (kind, grief) 둘뿐이고 값이 상수라 같은 입력 = 같은 값. 쓰는 곳(`cardMongScene`·`cardMongArt`·`griefSunSpots`)은 읽기만 하고 고치지 않는다(freeze 때문에 고치면 strict 모드에서 바로 던짐 — 안전한 쪽). `griefSunSpots`는 매번 새 배열이라 공유 상수가 새지 않는다.
- 효과: GameApp의 `cardMongOf` 클로저가 렌더마다 새로 만들어져도 결과 객체가 같아서 `DreamCard` useMemo가 다시 그리지 않는다.
- 다만 이 동일성을 지키는 시험이 없다. 변이(`{ ...SPEC_GRIEF }` 새 객체 반환)는 core 24/24 통과, **살아남음**(아래 낮음 2).

### 새 회귀
- 찾지 못함. 타입체크 전부 통과. 전체 시험: core 885 통과·2 건너뜀, mobile 58파일·761 통과·10 건너뜀. 실패 0. lint는 안 돌림.
- 볕을 9조각 + 회록 그늘(#A9AE92 α .18)로 바꾼 것(색 #EBD27E, α ≤ .5, 주황 금지)은 결정문에 수치가 없는 아트 값이다 [추정 — 12-27 사람 시험 대상]. 흰 코어 0, 땅 위, 향한 쪽이라는 G2 조건은 시험이 지킨다.

### 남은 지적
- **중간 1. 꿈 공책 앨범 썸네일(`NoteSheet.tsx` Album → `DreamCardThumb`)은 mong을 받지 않는다.** 애도 날 카드가 썸네일에서는 옛 모티프·옛 12.8% 몸으로 보이고, 누르면 볕 카드로 열린다. G1·G5와 어긋난다. 고칠 방향: `DreamCardThumb`에 `mong`을 넘기고 썸네일 캐시 키에 `sunFollows`를 넣는다. 지금 고치지 않으면 플래그 켜기 전 조건으로 적는다. 참고: 이레 영상(`ireVideo/prepare.ts`의 `thumbImage`)도 같은 경로라 애도 날이 사물 그대로 들어간다. 이 PR 범위 밖이며 G4 '공유물에서 그날 빠짐'은 이레 그림 작업 몫이다.
- **낮음 1.** CardViewer에 `mong`이 넘어가는지 지키는 시험이 없다(변이 V5 살아남음). 정적 검사든 렌더 시험이든 하나 두길 권한다.
- **낮음 2.** `cardMongSpec` 동일성 시험이 없다(`expect(cardMongSpec('dream',{grief:true})).toBe(cardMongSpec('dream',{grief:true}))` 한 줄이면 된다). 깨져도 결과는 그대로이고 공책을 연 동안 다시 그리는 비용만 는다.
