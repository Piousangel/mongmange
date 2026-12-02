# IP 영상 태스크 · 영상용 몽망이 바이블 초안 (2026-12-02)

DS-1 크리에이티브 디렉터 · CH-1 소셜 콘텐츠. 오너 지시(12-02): "pillo.day처럼 AI 영상을 만들어 인스타·스레드·유튜브에서 홍보할 거다. 몽망이 캐릭터도 이런 영상을 만들 수 있게 잘 나와야 한다."

## 한 장 요약
- **재질 후보 3안(모두 무광)**: A 먹 펠트(니들 펠트 양모) · B 먹 모헤어 봉제 · C 먹 한지 종이공예(빗 = 지승 끈). 안마다 33장 중 11장씩 만들었다(마스터 → 턴어라운드 · 크기 · 몸짓 · 현실 장면 6). **같은 캐릭터로 보이는지는 점수를 매기지 않았다.** 판정용 보드만 만들었다.
- **보드**: [`boards/scenes.jpg`](boards/scenes.jpg)(재질 3 × 마스터 + 장면 6) · [`boards/sheet.jpg`](boards/sheet.jpg)(턴어라운드 · 몸짓 · 손바닥 · 베개).
- **영상 모델**: 우리 Gemini API 키로 지금 부를 수 있는 영상 모델은 Veo가 아니라 **Gemini Omni 1.2 Flash**다. 유료 등급에서만 되고, 720p 기준 약 $0.07/초다. 시험 3편 × 8초는 약 $1.7, 다시 뽑기 3회까지 잡으면 약 $5다. **영상은 이번에 만들지 않았다**(팀 결정 뒤).
- **필로와의 관계**: 콘셉트가 가깝다(밤, 오늘 얘기, 일기). 그러나 필로는 '전화로 말하는 음성 일기 앱'이고, 몽망이는 말하지 않는 먹 방울이다. 겹치는 그림(베개 · 침대 · 밤 통화 · 일기 대필)을 피하고 '먹 · 종이 · 붓 한 획'으로 차별화한다.
- **법률 검토(12-05)**: 11-25 '마케팅 제외' 결정을 개정할지, 플랫폼 AI 라벨, Gemini API 18세 조항, 생성 오디오와 'AI 음악 금지' 원칙의 충돌 등 9개 항목(+ 참고 1).

---

## 1. 리서치 (근거 링크)
조사는 12-02 웹 검색으로 했다. 확인하지 못한 것은 [확인 필요]로 표시했다.

### 1-1. AI 캐릭터 IP는 일관성을 이렇게 지킨다
공통 방법은 네 단계다. ① 단색 배경에 정면 · 측면 · 후면을 담은 **마스터 시트**를 만든다. ② 장면마다 그 시트를 **참조 이미지**로 넣는다. ③ 영상은 글에서 바로 뽑지 않고, 고른 정지 컷을 **첫 프레임으로 고정**해(이미지 → 영상) 만든다. ④ 캐릭터 설명문은 매번 같은 문장을 쓴다.

| 도구 | 방식 | 근거 |
|---|---|---|
| Kling Element Library | 요소 하나에 이미지 2~4장(정면 메인 + 다른 각도). Kling 3.0은 시작/끝 프레임에 요소 최대 3개 | https://kling.ai/quickstart/klingai-element-library-3-user-guide |
| Veo Ingredients to Video (Flow) | 피사체 · 장소 · 사물 참조 최대 3개. 참조 이미지는 분리된 단색 배경 권장. 지원 모델이 플랜마다 다름 [확인 필요] | https://support.google.com/flow/answer/16353334 · https://blog.google/innovation-and-ai/technology/ai/veo-3-1-ingredients-to-video/ |
| Vertex Veo 3.1 GA · Omni 1.2 Flash | Veo는 asset 참조 최대 3장(참조를 쓰면 8초 고정). Omni는 참조 이미지 · 영상과 첫/끝 키프레임 보간 | https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/use-reference-images-to-guide-video-generation |
| Higgsfield Soul ID | 사람 얼굴 사진 여러 장으로 학습한다. 봉제 캐릭터에 맞는지는 [확인 필요]. 우리에게는 참조 이미지 방식이 맞다(추론) | https://higgsfield.ai/blog/keep-ai-character-consistent |

이번 시험도 같은 방식으로 했다. 재질마다 마스터 1장을 먼저 만들고, 나머지 10장은 팀 작성 `ref-mong.png`와 그 마스터를 함께 참조로 넣었다.

### 1-2. 영상 모델과 단가 (12-02 기준)
| 모델 | 접근 | 단가 | 8초 1편 |
|---|---|---|---|
| **Gemini Omni 1.2 Flash** `gemini-omni-1.2-flash` | **우리 Gemini API 키(유료 등급)**. 무료 등급에서는 못 씀. 길이 3~15초 | 360p $0.023/초 · **720p $0.07/초** · 1080p $0.104/초 · 4K $0.209/초 | 720p **$0.56** · 1080p $0.83 |
| Veo 3.1 Preview (Gemini API) | **우리 키로는 못 씀.** 12-02 공식 가격표에 Veo가 없다. 조사 에이전트 보고로는 10-22에 종료됐다 [종료일 확인 필요] | — | — |
| Veo 3.1 / Fast GA (Vertex) | 모델 페이지에 pay-as-you-go 미지원(Provisioned Throughput만)으로 나온다 [확인 필요]. 길이 4/6/8초 | 공식 초당 단가 못 찾음 | — |
| Veo 3.1 (Runway API 경유) | Runway 크레딧 $0.01 | 오디오 포함 40크레딧/초 · 미포함 20 | $3.20 / $1.60 |
| Veo 3.1 Fast (Runway 경유) | 같음 | 포함 15 · 미포함 10 | $1.20 / $0.80 |
| Kling 3.0 Pro (Runway 경유) | 같음 | 포함 17 · 미포함 12 | $1.36 / $0.96 |
| Kling 공식 API | 선불 패키지. 2차 출처만 있음 [확인 필요] | $0.084~$0.42/초 | $0.67~$3.36 |
| Higgsfield | 구독 Plus $59 / 1,200크레딧 | 편당 크레딧 공식 미기재. 2차 출처 'Veo 3 오디오 8초 = 58크레딧' [확인 필요] | 약 $2.85 |
| Runway Gen-4.5 | Runway API | 12크레딧/초 | $0.96 |

출처: https://aistudio.google.com/docs/pricing (12-02 직접 확인: Omni 1.2/1.1 단가, Veo 항목 없음, 이미지 단가) · https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate · https://docs.dev.runwayml.com/guides/pricing/ · https://higgsfield.ai/pricing.md · 2차 출처 https://wavespeed.ai/blog/ai-api-pricing/kling-ai-api-pricing/

**이미지 단가**(같은 가격표): `gemini-nano-banana-2.1` 1K $0.0336(Batch $0.0168), `gemini-3-pro-image` 1K $0.134. **이번 33장 ≈ $1.11.**

## 2. 필로(pillo.day)와 비교
**공개된 사실**(12-02 조회):
- 인스타 표시 이름은 '필로'다. 소개는 '베개 속에 사는 아기 양이 밤에 전화해 하루를 들어 주고 일기를 써 준다'이고, 팔로워 11명 · 팔로잉 0이다.
- https://pillo.day 는 **음성 일기 앱 '필로'의 랜딩 페이지**다. 정해진 시간에 전화가 오고, 통화가 한 쪽짜리 일기로 정리된다. 다운로드는 TestFlight 베타뿐이다.
- 운영사 · 출시일 · 굿즈 · AI 표기는 찾지 못했다.

영상 스타일(실사 봉제 인형을 현실 장면에 합성)은 PM이 직접 본 관찰이다.

| | 필로 | 몽망이 |
|---|---|---|
| 정체 | 앱의 마스코트(음성 AI 통화 · 일기 대필 앱) | 앱 그 자체인 캐릭터(먹으로 그어 키우는 방울) |
| 말 | 전화로 **말한다**(들어 주고 정리해 줌) | **말하지 않는다**(D-02 · D-20). 허밍 · 몸짓 · 빗 |
| 하는 일 | 사용자의 이야기를 받아 글로 만든다 | 사용자가 획을 그어 몸이 바뀐다. 꿈 · 이레 그림 |
| 겉모습 | 크림색 털 · 검은 얼굴 · x자 입의 아기 양 봉제 | 검은 먹 방울 · 흰 눈 둘 · 빗 세 가닥, 입 · 팔다리 없음 |
| 겹치는 자리 | 밤 · 침대 · 베개 · '오늘 얘기' · 일기 | 밤 · 꿈 · 머리맡 장면(우리 장면 6 중 1 · 2 · 6) |

**판단**
- 규모로 보면 지금 필로는 경쟁 계정이라기보다 베타 앱의 초기 마케팅 계정이다. 그래도 **콘셉트 문장은 거의 같은 자리에 있다.** '밤마다 오늘 얘기를 들어 주는 작은 존재'라는 카피를 쓰면 누가 먼저냐는 비교를 부른다. 어느 쪽이 따라 했다는 근거는 없고, 단정하지 않는다.
- **피할 것**: 베개 속 · 전화 · '일기를 써 준다' · 대화 자막 · 크림색 털.
  - 재질 B(모헤어 봉제)는 '털 봉제 인형'이라는 점에서 필로와 시각 범주가 가장 가깝다.
  - 장면 s1(침대 머리맡)과 s2(노트 옆)는 필로의 침대 · 일기 장면과 겹치기 쉽다.
- **차별점으로 밀 것**:
  - 먹 · 한지 · 붓 한 획(재질 C, 손이 획을 긋고 몸이 바뀌는 앱 동사).
  - 말 없는 몸짓.
  - '물건으로서의 먹'(물에 젖지 않는 한지 · 먹 냄새 같은 감각 묘사).
  - 밤보다 '아침 꿈 한 장'(앱의 아침 꿈 카드).

## 3. 영상용 몽망이 바이블 초안
### 3-1. 앱과 같아야 하는 것(불변)
- 몸: 검은 먹 방울 하나, 폭이 높이보다 큼(앱 100:80). 바닥은 평평하게 놓인다.
- 눈: 흰 원 둘, 몸 앞쪽 아래. **눈동자 · 하이라이트 · 속눈썹 없음.**
- 빗: 머리 오른쪽 위에 세 가닥, 뒤로 쓸림. 개수 · 위치 고정.
- 없음: 팔 · 다리 · 입 · 코 · 귀 · 꼬리 · 옷 · 소품 착용. **말하지 않는다**(자막 대사 · 말풍선 · 립싱크 금지).
- 몸 크기 · 모양 불변(섭식 안전): 눌림 · 늘어남 · 녹음 · 팽창 없음. 장면 사이에서 크기 기준이 바뀌지 않는다.
- 무광: 정반사 0, 광택 · 젖은 윤기 · 플라스틱 · 비닐 · 유약 금지(DECISIONS 12-02, d-volume v4.1과 같은 조건).

### 3-2. 현실판에서만 달라지는 것
- 재질: 아래 3안 중 하나(팀 결정).
- 크기: **폭 약 6cm · 높이 약 5cm**(달걀을 눕힌 정도). 손바닥 절반을 채우고, 베개 폭의 약 1/10이다. 장면마다 이 크기를 지킨다.
- 빛: 장면 조명을 받되 몸은 빛을 먹는다. 밝은 점이 생기면 그 컷은 버린다.

### 3-3. 재질 후보 3안
| | A 먹 펠트 | B 먹 모헤어 봉제 | C 먹 한지 종이공예 |
|---|---|---|---|
| 설명 | 먹물 머금은 메리노 양모 니들 펠트. 촘촘한 잔털 · 보풀 약간. 눈 = 흰 양모 펠트 원. 빗 = 펠트 끈 | 짧은 모헤어(약 4mm) 결, 빛을 먹는 털. 눈 = 흰 펠트 아플리케. 빗 = 짧은 모헤어 술 | 먹 들인 한지를 여러 겹 붙인 종이공예. 닥 섬유가 보이고 아래쪽에 먹이 고인다. 눈 = 흰 한지 원. 빗 = 꼰 한지 끈(지승) |
| 앱 화풍과의 연결 | 먹색 · 무광 — 중간 | 먹색 · 무광, 털 질감은 앱에 없다 — 약함 | 먹 · 종이 · 번짐을 그대로 '물건'으로 만든 것 — 강함 |
| 필로와의 거리 | 털 인형 범주와 가깝다 | **가장 가깝다**(봉제 털) | 가장 멀다 |
| 실물 굿즈로 만들기 [추정] | 수작업 니들 펠트로 소량 가능 | 봉제 공장 양산에 가장 쉬움 | 물 · 눌림에 약해 굿즈로는 어렵다 |
| 프롬프트 원문 | `mongmange-assets/marketing/ip-video/tools/jobs.json` `materials.A` | `materials.B` | `materials.C` |

버린 후보: 벨벳은 결(파일) 방향에 따라 번들거려 '광택 금지'와 충돌할 위험이 있어 이번에 빼었다.

### 3-4. 몸짓(표정 대신) — 크기 · 모양 불변 안에서
| 몸짓 | 판단 | 이유 · 조건 |
|---|---|---|
| 기울기(통째로 ≤ 15°) | **OK** | 형태가 그대로인 강체 회전이다. 앱도 6~9° 기울인다 |
| 기대기(컵 · 책에 기울여 닿기) | **OK** | 기울기 + 접촉이다. 기대는 쪽 몸이 눌려 보이면 그 컷은 버린다 |
| 숨기 · 엿보기(물건 뒤에서 위쪽 · 눈만) | **OK** | 가림일 뿐 크기는 변하지 않는다. 다만 '등 돌림 · 비켜 앉기'로 읽히는 연출은 앱의 서운 규칙(D-20)과 섞이지 않게 피한다 |
| 흔들기(제자리 앞뒤 ≤ 15°) | **OK** | 강체. 첫 영상 동작으로 가장 안전하다 |
| 미끄러져 다가가기 | 조건부 | 몸이 통통 튀거나 늘어나면 안 된다. 영상 모델이 squash & stretch를 넣기 쉬워 검수가 필요하다 |
| **굴러가기** | **이번 판단: 넣지 않는다** | 강체라면 모양은 그대로다. 그러나 ① 평평한 바닥 · 눈 · 빗이 뒤집혀 '넘어진 물건'으로 읽힌다(몸짓 보드 3번째 컷, 특히 C는 바닥 원판이 드러남) ② 영상 모델이 구를 때 몸을 찌그러뜨릴 위험이 커서 섭식 안전의 '모양 불변'을 지키기 어렵다. 옆으로 ≤ 30° 넘어갔다 돌아오는 흔들기까지만 허용 |
| 점프 · 튕김 · 납작해짐 · 부풀기 | **금지** | 크기 · 모양 변화 |

### 3-5. 시험 이미지와 보드(33장, 재시도 0)
- 재질마다 11장: 마스터 1 · 턴어라운드 1(앞 · 3/4 · 옆 · 뒤를 한 장에) · 손바닥 1 · 베개 1 · 몸짓 1(기대기 · 숨기 · 옆으로 눕기 한 장에) · 현실 장면 6.
- 현실 장면 6: 침대 머리맡 · 책상 노트 옆 · 카페 · 지하철 창가 · 눈 오는 창틀 · 밤 스탠드 아래. 모두 9:16(영상 첫 프레임 후보).
- 모델: `gemini-nano-banana-2.1` 1K. 402는 없었다.

**규칙 점검 메모**(일관성 점수가 아니라, 보이는 사실만 적었다. 판정은 팀이 보드로):
- 마스터에서 A · B는 폭:높이가 1:1에 가깝게 나왔다. 앱은 100:80이다.
- B는 일부 장면(카페 · 스탠드)에서 빗 가닥이 몸 옆으로 내려와 다리처럼 보일 여지가 있다.
- 33장 모두 눈동자 · 입 · 팔다리는 보이지 않았다.

![장면](boards/scenes.jpg)
![시트](boards/sheet.jpg)

## 4. 영상 시험 3편 — 예상 비용과 프롬프트 초안(이번에는 만들지 않음)
**방식**: 팀이 고른 재질의 장면 컷을 첫 프레임으로, 마스터와 턴어라운드를 참조로 넣는다. 오디오는 생성하지 않는다(4-3 · 5절 ⑦).

| 경로 | 1편(8초) | 3편 | 3편 × 다시 뽑기 3회 |
|---|---|---|---|
| **Gemini Omni 1.2 Flash 720p**(우리 키) | $0.56 | **$1.68** | **$5.04** |
| Omni 1.2 Flash 1080p | $0.83 | $2.50 | $7.49 |
| Veo 3.1 Fast(Runway 경유, 오디오 없음) | $0.80 | $2.40 | $7.20 |
| Veo 3.1(Runway 경유, 오디오 없음) | $1.60 | $4.80 | $14.40 |
| 첫 프레임 이미지(2.1, 이미 있음) | — | $0 | 새로 뽑으면 장당 $0.034 |

권고: 첫 시험은 Omni 1.2 Flash 720p로 3편 × 최대 3회(**상한 $6**)로 잡는다. 'Veo'라는 이름을 꼭 써야 하면 Runway 계정이 따로 필요하다(새 결제처, 오너 승인).

**공통 부정어**(모든 프롬프트 끝): `The character never changes shape or size: no squash, no stretch, no bounce, no inflation. No mouth, no arms, no legs, no pupils, no talking, no subtitles, no text. Completely matte, no shine. Camera handheld-subtle, real-time speed.`

1. **눈 오는 창틀 (6초)** — 첫 프레임 `s5-snow`
   `A small ink-black [재질] object sits on a wooden window sill while snow falls outside. It slowly tilts about 10 degrees toward the window as if looking out, holds, then returns upright. Snowflakes drift past the glass; soft grey winter light. Static camera.`
2. **붓 한 획 (8초)** — 첫 프레임: 한지 위 몽망이(새로 1장 필요). 앱 동사 '획 → 몸'과 연결되고, 필로의 '일기 대필'과 겹치지 않는다.
   `On a sheet of Korean hanji paper, a person's hand draws one slow black ink brush stroke beside the small ink-black [재질] object. The object stays still, then gently rocks once as the stroke finishes, as if pleased. Ink soaks into the paper fibers. Warm daylight, close shot.`
3. **지하철 창가 (8초)** — 첫 프레임 `s4-subway`
   `The small ink-black [재질] object sits on the window ledge of a moving Seoul subway car. Tunnel lights streak past the window and slide across its matte body without any reflection. It stays still; at the end the car brakes softly and the object rocks forward 5 degrees and back. Ambient, no people in focus.`

## 5. 12-05 법률 검토 항목
1. **11-25 결정과의 관계**
   - 11-25 결정은 '생성 이미지는 앱 에셋 허용, **스토어 스크린샷 · 마케팅 제외**'(오너가 '마케팅까지 허용' 안을 고르지 않음)다. 12-02 지시는 사실상 그 개정이다.
   - 팀 결정으로 범위를 적어야 한다(예: SNS 홍보 영상 · 이미지만 허용, 스토어 스크린샷 · 미리보기는 D-04대로 실제 화면만). 그때까지 이번 33장은 **탐색(게시 금지)**이다.
2. **Instagram · Threads(Meta)**
   - **사실적인 영상 · 오디오**를 디지털로 생성 · 변경했으면 게시자가 직접 'AI 정보' 라벨을 붙여야 하고, 안 붙이면 제재를 받을 수 있다. 이미지는 의무 대상이 아니다.
   - 현실 장면에 합성한 봉제 캐릭터는 '사실적'으로 볼 여지가 크다. **항상 라벨을 붙이는 안**을 권고한다.
   - 출처: https://www.meta.com/en-gb/help/artificial-intelligence/1783222608822690/ · https://about.fb.com/news/2024/02/labeling-ai-generated-images-on-facebook-instagram-and-threads/
3. **YouTube(쇼츠 포함)**
   - '일어나지 않은 현실적 장면'은 공개 대상이다. 명백히 비현실적인 것은 예외다.
   - 쇼츠에서 사실적 콘텐츠의 라벨은 영상 위에 겹쳐 표시된다.
   - 2026-05부터는 표시하지 않아도 시스템이 사실적 AI를 감지하면 자동으로 라벨을 붙이고, 계속 공개하지 않으면 삭제나 YPP 정지가 가능하다.
   - 우리 영상은 '현실 실내 + 실재하지 않는 물건'이라 경계에 있으므로 공개하는 쪽을 권고한다.
   - 출처: https://support.google.com/youtube/answer/14328491 · https://blog.youtube/news-and-events/improving-ai-labels-viewers-creators/ · https://support.google.com/youtube/blog/424874071/updates-to-ai-content-disclosure-and-labels?hl=en
   - 이 항목은 11-25에 보류한 'AI 생성 표시를 안 넣을 수 없나'(공유 루프 ⓒ)와 함께 판단한다.
4. **Gemini API 추가 약관**(2026-03-23 시행, https://aistudio.google.com/docs/terms)
   - **18세 이상만 API를 쓸 수 있다.** 18세 미만을 대상으로 하거나 18세 미만이 접근할 가능성이 큰 API 클라이언트에서는 쓸 수 없다.
   - 우리 앱은 14세 확인(S5)이라 18세 미만 사용자가 있다. 따라서 **생성은 성인 팀원의 제작 도구에서만 하고, 앱 · 웹 뷰어에 API를 넣지 않는다**는 선을 문서로 남긴다.
   - 생성물을 18세 미만도 보는 SNS에 올리는 것이 이 조항에 걸리는지는 [확인 필요]다.
5. **소유권 · 상업 사용**
   - 약관에 생성물 소유권을 Google이 주장하지 않는다는 문구가 있고, 서비스는 업무 목적을 전제로 한다.
   - 그러나 '마케팅 사용'을 명시한 문구는 찾지 못했다 [확인 필요]. 유료 등급 키를 쓰는지도 확인한다. 무료 등급은 입력과 출력을 제품 개선에 쓴다(Omni는 유료 전용).
6. **Google 생성형 AI 금지 사용 정책**
   - 기만할 목적으로 생성물을 '사람이 단독으로 만들었다'고 주장하는 것을 금지한다.
   - 캡션에 '손으로 만든 인형'처럼 쓰지 않는다. 굿즈가 없는 상태에서 '실제 판매 인형'으로 읽히는 문구도 피한다.
   - 출처: https://policies.google.com/terms/generative-ai/use-policy
7. **소리**
   - Omni · Veo는 오디오를 함께 만들 수 있다. 그러나 팀 원칙(04-art-sound)은 **AI 음악 금지**다.
   - 영상은 오디오 없이 만들고 팀 효과음 · 사람 허밍(license-ledger 4절)을 얹는다.
8. **워터마크**
   - Omni 출력에는 비가시 SynthID가, Vertex Veo에는 C2PA가 붙는다.
   - 편집 · 재인코딩으로 일부러 지우지 않는다. 가시 워터마크가 붙는지는 [확인 필요]다.
9. **한국**
   - AI 기본법(2026-01-22 시행)의 표시 의무 주체는 AI 서비스를 제공하는 사업자이고, '도구로 쓰는 이용자는 대상 아님'이라는 정부 설명이 보도됐다. 우리가 이용자로 분류되는지 확인한다.
   - 공정위 추천 · 보증 심사지침 개정('AI 가상인물' 표시, 시행 2026-06-01 보도)과 「AI 관련 표시 · 광고 가이드라인(안)」(의견 수렴 11-11 종료)이 **자사 앱을 홍보하는 캐릭터 영상**에 적용되는지 확인한다 [확인 필요].
   - 출처: https://www.newsis.com/view/NISX20260121_0003485509 · https://korea.kr/news/policyNewsView.do?newsId=148958380 · https://www.ddaily.co.kr/page/view/2026040811563569528 · https://www.lawtimes.co.kr/news/articleViewAmp.html?idxno=229271
10. (참고) '필로'와 콘셉트 문구가 겹치지 않는지 검토한다(2절 '피할 것'). '몽망이' 이름 · 형상의 상표 출원 여부도 함께 본다.

## 6. 팀이 정할 것
1. 재질 1안(또는 A+C 혼합. 예: 한지 결 + 펠트 몸).
2. 11-25 결정 개정 범위(5절 1).
3. 영상 시험 예산 상한($6 권고)과 경로(Omni 우리 키 / Runway 경유 Veo).
4. 굴러가기 제외 판단(3-4) 동의 여부.

## 파일 · 다시 만들기
- 저장소에는 이 문서와 `boards/*.jpg`(scenes ≈ 158KB · sheet ≈ 94KB)만 있다.
- 원본은 `/Users/hyunseok/Developer/mongmange-assets/marketing/ip-video/`에 있다.
  - `gen/*.png` 33장, 각 장의 `.prompt.txt`
  - `tools/gen.mjs`(상한 40 · 402 멈춤 · 키 출력 없음), `tools/jobs.json`(프롬프트 · 재질 원문), `tools/ref-mong.png`, `tools/board.mjs`
  - `boards/*.png`(원본 해상도), `log.jsonl`, `count.json`(33)

```
cd /Users/hyunseok/Developer/mongmange-assets/marketing/ip-video/tools
node gen.mjs jobs.json          # 이미 있는 파일은 건너뜀
node board.mjs                  # boards/scenes.png · sheet.png
```

## 한계
- 장면마다 한 번씩만 뽑았다(재시도 0). 그래서 재질 간 차이와 모델의 우연한 편차가 섞여 있다.
- 리서치 중 Kling 공식 가격, Vertex Veo 가격, Higgsfield 편당 크레딧은 공식 페이지 본문을 읽지 못해 2차 출처를 썼다.
- Veo가 Gemini API에서 종료됐다는 날짜는 조사 에이전트의 보고다. 12-02 가격표에 Veo가 없다는 것까지만 직접 확인했다.
- 앱 코드는 고치지 않았다. 문서 작업이라 타입체크 · 테스트는 돌리지 않았다.
