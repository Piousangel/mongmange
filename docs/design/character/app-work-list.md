# 몽망이 캐릭터 정본 — 앱 반영 작업 목록 (2026-12-03, DS-3 · DV-1)

> 정본: [README.md](README.md)(아트 바이블) · `owner-front-2026-12-03.png`. 일수는 모두 **[추정]**(앱 = 구현 + 시험, 아트 = 래스터 · 검수). 개발 착수용 목록이다. **12-08 처리량 점검의 입력**으로 쓴다. 이 목록을 쓰는 동안 앱 코드는 고치지 않았다.

## 0. 바탕 사실
- 몸 렌더: `apps/mobile/src/render/Mongmangi.tsx`(Skia, 903줄). 기하 · 수치는 core: `packages/core/src/visual/bodySpec.ts`(BODY · EYE · COMB · RING · `combGrowth`), `geometry/{core,comb,eyes,shape,types}.ts`, `visual/{traits,pose,lod,cardMong,bodyLight}.ts`. 카드 · 썸네일 · 이레 영상(`render/dreamCard/DreamCard.tsx`, `DreamCardThumb.tsx`, `render/ireVideo/IreFrameArt.tsx`)이 같은 함수를 쓴다.
- 몸 렌더는 JS라 OTA로 보낼 수 있다(네이티브 동결 12-19와 무관). 다만 스토어 그림(01-06 제출)과 첫인상을 맞추려면 **몸 · 가닥 · 눈 · 감 · 꼬리 정지**는 RC1(01-05)에 넣는다.
- 세이브 형식: 타고남은 **인덱스**(`Traits {body, comb, ring}`)로 저장되므로 값 표만 바꾸면 마이그레이션은 없다. `TRAIT_VERSION`은 올리지 않는다(축 순서 유지).

## 1. 1.0 RC1(01-05) — 몸 정본
| # | 파일 · 함수 | 할 일 | 앱 |
|---|---|---|---|
| A | `visual/bodySpec.ts` `BODY.aspect`·`aspectMin/Max`·`bottomChord`·`crownRadiusMin`, `visual/traits.ts` `BODY_ASPECTS` | 폭:높이 1.25 → **1.56**(정본 실측). 체형 3단을 [1.46, 1.56, 1.66] 등으로 옮김(아트가 끝값 판정). 정수리 곡률 하한 시험(`body.test.ts`) 재확인, `geometry/core.ts` `coreSdf`/`coreRadius1` 매개 점검 | 1~1.5 |
| B | `bodySpec.ts` `EYE.diameter`·`spacing`·`heightFrac`, `geometry/eyes.ts` `eyeShape`·`eyeCenters` | 0.16 → **0.11**, 0.42 → **0.38**, 0.38 → **0.44**. 기쁨 · 감은 눈 호 두께 · 길이를 지름에 비례해 재조정. LOD `eyeScale`(×1.3) 64 px 판독 확인 | 0.5 |
| C | `bodySpec.ts` `COMB`·`combGrowth`, `geometry/comb.ts` `combStrands`(k < 3 고정 루프 · `wob[3]`), `geometry/types.ts` `combRatios` 튜플, `geometry/shape.ts` 표, `visual/traits.ts` `COMB_SHAPES`(4종), `visual/pose.ts` `CombPose`(wobble2), `Mongmangi.tsx` `combRibbons` | **세 가닥 → 두 가닥**(`COMB.count = 2`), 두께 **0.125 W 고정**(획 수로 자라지 않음 — v3 `V3_CORE_SCALE`와 같이 `combGrowth` 고정), 끝 폭 비 1.0, 돌출 0.25 W, 각 위 45° · 아래 15°. 빗 모양 타고남 4종은 두 가닥 길이비 · 각 변형 4로 재정의(축 유지). 금지 자리 ①은 빗 기하에서 파생되므로 자동(v3는 몸 획 없음). 시험 `body.test.ts` · `traits.test.ts` · `mongmangi-render.test.tsx` 갱신 | 1.5~2 |
| D | 새 `visual/kaki.ts`(KAKI: 폭 0.32 W, 정수리 가운데, 기울기 = 몸짓 기울기, 점프 지연 0.1초), 새 래스터 `apps/mobile/assets/character/kaki.png`(+ 애도 먹색 판 · 밤 톤), `Mongmangi.tsx` 감 레이어(몸 위), `cardMong.ts`·`DreamCard.tsx`·`DreamCardThumb.tsx`·`IreFrameArt.tsx`에 같은 레이어 | 감 얹기. 애도 날 먹색 엷게(`CARD_MONG.grief`와 같은 분기), 밤 = 낮은 채도. 사물 48 '감' 래스터와 다른 그림. 64 px LOD 유지 | 1~1.5 |
| E | 새 `geometry/tail.ts`(`tailSpine(pose, shape)` → 리본 점열, 길이 0.5 W 고정, 뿌리 = 몸 뒤 중간 높이), 새 `TailPose {lift, curl, hook, phase}`(`visual/pose.ts`), `Mongmangi.tsx` 꼬리 레이어(몸 뒤, 같은 coverage), 새 `render/tailMotion.ts`(Reanimated) | 붓털 꼬리 리본(끝 테이퍼 + 비백 — 획 비백 코드 재사용). **T1 세움 · T2 흔듦 · T3 감음**과 트리거(앱 열기 · 이름 부르기 → T1, 홈 대기 → T2, 밤 · 잠 · 쓰다듬은 뒤 → T3). 애도 날 T3 정지, 위기 날 느린 T2, 모션 줄이기 = 자세만. 처진 자세 값은 만들지 않음(시험으로 막음: `lift ≥ 0`) | 2~2.5 |
| F | `bodySpec.ts` `RING`, `Mongmangi.tsx` `ringRect`, `visual/bodyLight.ts` 접지 그림자 | 고임 = 얇은 회색 · 번진 가장자리 · **1.15 W 고정** · 종이 결 알파(12-02 접지 그림자 α 0.18과 하나로). 애도 날 한 단계 엷게 | 0.5~1 |
| G | 새 `visual/marks.ts`(기호 획 정의), `Mongmangi.tsx` 기호 레이어 | **M1 반가움 두 획**만(T1과 짝, 1.2초, 애도 · 위기 날 0, 공유 카드 0) | 0.5 |
| H | 재검수: `cardMong`·꿈 카드 · 썸네일 LOD · 이레 영상 프레임 · 밤 몸(`NIGHT_BODY_V3`) · 양감 v4.1 · 스킨 시험 스냅샷 | 전 화면 캡처 재검, 스토어 그림 · 아이콘 다시 캡처(M-LEAD) | 1~1.5 |
| | **RC1 합계** | | **8~11** |
- 아트: 감 래스터 3판(낮 · 밤 · 애도) 0.5, 꼬리 비백 텍스처 · 자세 키 6 0.5~1, 기호 M1 0.25, 아이콘 · 스토어 1, 검수 1 → **3~4**.
- **12-08 점검 입력**: RC 창 앱 12.5~18일 대 가용 15~18일(Q3)에 8~11일은 넘친다. 줄이는 순서 제안 — ① G(M1)를 OTA로(−0.5) ② E의 T3을 OTA로, RC1은 T1 · T2만(−0.5~1) ③ A 체형 3단 재정의를 1단(기본 1.56)으로 줄이고 3단은 OTA(−0.5) ④ Q3 대기 자르기 5(이레 서툰 붓 한 벌 → 원화)는 아트 쪽 여유. 그래도 넘치면 1.0 다른 항목과 맞바꿀지 PM이 정한다. **최소 RC1 = A · B · C · D · F · H + 꼬리 정지 + T1 · T2 ≈ 7~9일**.

## 2. 01-26 OTA — 꼬리 언어 · 기호 · 손 · 물결
| # | 파일 · 함수 | 할 일 | 앱 |
|---|---|---|---|
| I | `render/tailMotion.ts`, `visual/pose.ts` | **T4 끝 톡 · T5 먹 점(1초 뒤 마름, 쌓이지 않음) · T6 휘돌림**, (RC1에서 미뤘다면 T3) | 1.5~2 |
| J | `visual/marks.ts`, `Mongmangi.tsx` | 기호 **M2 갈고리 · M3 물결 · M4 반짝 점**, 한 번에 하나 · 10초 재사용 금지 · T5와 동시 금지 | 0.5~1 |
| K | 새 `geometry/hands.ts`(둥근 먹 방울 팔: 뿌리 0.16 W · 손 0.2 W · 몸 밖 ≤ 0.15 W), `Mongmangi.tsx` 손 레이어(몸 coverage에 합침), 장면별 연출 — 7번째 아침(H1), 28번째 아침(H2), 공유 미리보기(H3), 점프 뒤 감 기울기(H4) | 손 특수 상황 H1~H4. 손이 얼굴로 가지 않음 · 밥 경로 손 0을 시험으로 고정 | 2~3 |
| L | `Mongmangi.tsx` 고임 위 물결 고리 | 착지 2개 · 쓰다듬기 1개 · 깸 1개, 고임 안에서만, 애도 날 1개 · 점프 없음, 모션 줄이기 = 테 밝기만 | 0.5~1 |
| | **OTA 합계** | | **4.5~7** |
- 아트: 손 자세 키 4 · 기호 M2~M4 · 검수 → 1.5~2.

## 3. 1.x
H5 첫날 손 · 발(지름 0.18 W) · 이레 그림을 꼬리 붓으로 그리는 연출 · 펠트판(마케팅) 재제작(감 · 두 가닥 · 붓 꼬리 · 털 없는 질감).

## 4. 시험으로 묶을 불변식(QA-3)
- 몸 · 감 · 꼬리 · 가닥 · 고임 크기가 날짜 · 먹이 · 정 · 동작으로 변하지 않음(`cardMong`·홈 · 꿈 · 이레 프레임에서 같은 값).
- 가닥 = 2, 꼬리 = 1 · 길이 0.5 W, 감 = 1 · 0.32 W, 눈동자 0.
- 꼬리 `lift < 0`(처진 자세) 값 없음. 애도 날: 감 먹색 · 기호 0 · 손 0 · 점프 0. 위기 날: 기호 0 · 먹 점 0.
- 밥 경로(offer)에서 손 · 감 움직임 0. 몸 근처(고임 · 기호) 주홍 0.
