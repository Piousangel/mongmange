# 스토어 등록 문구 초안 (Google Play · App Store, 한·영)

- 작성: 출시·정책 담당 / 2026-11-19 / 초안 v0.1 → v0.2(2026-11-20): 6-1·6-3 공유 링크 문항, 7절 데이터 라벨을 서버 도입(D-21·D-23, 서버 아키텍처 v2.1 5절, 처리방침 v2)에 맞춰 갱신 → v0.5(2026-11-25, 마케팅 ASO·카피): 1~6절·8~9절을 컨셉 v3(D-26 먹으로 쓴 한 마디 × 스물여덟 밤, D-27 밥·간식)에 맞춰 다시 씀 → v0.6(2026-12-22, iOS TestFlight·App Store 심사 사전 감사): 1.0 키보드 입력판(`withInkRecognizer.enabled=false`, ML Kit 미포함) 기준으로 3·4·6-2·7절의 잔존 손글씨/ML Kit 표현을 정리하고, iOS `PrivacyInfo.xcprivacy` 선언을 반영 → v0.7(2026-12-25, RC2 스토어 전환율·ASO 정합화): 2·3·4·10·11·12절에 1.0 실제 구현 핵심 가치(손그림 한지·먹 반려, 로그인·긴 안내 없는 시작, 어두운 밤 물결 취침, 마이크·카메라·위치·추적 권한 0, 무죄책감, 9:16 한지 엽서 공유, 홈 화면(및 iOS 잠금 화면) 한지 위젯)를 절제 톤·정본 규칙 안에서 반영 → **v0.8(2026-12-27, v3 ASO v2 정본 동기화): 1·2·3·4·10·11절에 한옥 서실 3D 부클 플러시 몽망이, 뭉실단 4친구(폭솜·졸구·뽀귄·도톨령) 낮 방문·선물, 30일 산책 편지·5색 기분 먹빛·간식 3종·30초 숨고르기, 밤 아홉 시 단둘의 고요 분리를 ASO v2 정본 및 `rc1-preflight.mjs`·`check-store-kit.mjs` 규칙(FACTS 태그라인 선행·EN `mood`/`calm` 배제)에 맞춰 동기화.** 바꾼 문장별 근거는 10절, 글자 수는 11절, 자체 점검은 12절.
- 근거: DECISIONS D-26(컨셉 v3)·D-27(돌봄, 잠정)·D-03(처벌 없음)·D-05(수익 [잠정] — 금지 목록)·D-06(영·한, 만 14세 이상, 아동 카테고리 미참여, 영문명 R5)·D-07(하루 = 잠 한 번)·D-04(스크린샷은 실제 렌더), `apps/web-static/scripts/site.mjs` FACTS(F1~F14, 2026-11-25 확인), 처리방침 ko v3.2(1·2·3-3·3-5·11절), `docs/marketing/launch-4weeks/aso-geo.md`(v3 키워드안·Q1)·`risk-check.md`(1·4절), `docs/design/concept-v3/concept-review.md`(3·5·6절)
- 정본 순서(aso-geo 머리): 사실은 **FACTS → 이 문서 → 채널 원고**. 이 문서가 FACTS와 다르면 이 문서가 틀린 것이다.
- **게시 조건**: ① 11-30 컨셉 V0-5에서 손글씨 인식이 떨어져 C′-키보드가 되면 '붓으로 낱말을 쓴다'·'글씨의 가장 긴 획' 문장(1·2·3·8절)을 다시 쓴다(risk-check R11) ② D-27은 잠정이다. 밥·간식이 1.0에서 빠지거나 바뀌면 3절 '밥과 간식' 문단을 고친다 ③ 3절 '글씨와 기록' 문단은 처리방침 v3.2 K9·K11(손글씨 기기 안 인식, 맡겨 두기 업로드 모양)이 RC에서 '일치'가 된 뒤에만 콘솔에 넣는다(처리방침 머리 체크리스트).
- 톤 규칙(아트 바이블): 절제·우아. **광고체 금지** — 느낌표, "지금 바로", "무료!", "최고의", 이모지, 과장 형용사, 순위·수상 주장, 아이에게 말 거는 말투("친구들아") 금지. 문장은 짧고 사실만. 귀여움은 형용사로 말하지 않고 장면으로 보인다. 말투는 FACTS와 같은 해요체.
- 글자 수 상한(2026-11-25 공식 도움말 확인, 11절): Apple 앱 이름 30자·부제 30자·홍보 문구 170자·설명 4000자·**키워드 100바이트**(쉼표 구분, 낱말마다 '2자 초과' 문구 있음) / Google Play 앱 이름 30자·짧은 설명 80자·자세한 설명 4000자(전각·반각 같은 수로 셈). **입력 때 콘솔 카운터로 다시 확인**한다.
- 쓰지 않는 말:
  - 타사 상표·앱 이름: 다마고치·Tamagotchi, Finch, Calm 등(키워드 칸 포함. Apple은 키워드에 다른 앱·회사 이름을 금지)
  - 효능·정신건강: 힐링, 치유, 위로, 명상, 마음 건강, 스트레스·불안 해소, zen, relaxing, therapy, mental health, mood, journal, 감정, 일기(risk-check 1-4·1-5, aso-geo 1-3)
  - 위기 대응 기능('곁에 와 주는 말', 이야기 나눌 곳)과 그 화면 — 소개하지 않는다(risk-check 1-1)
  - 아동 대상 오인: '아이들', '어린이', '키즈', 'kids'(D-06, 03 문서 4-4)
  - 'AI'·'인공지능'(앱 안 생성형 AI 없음, FACTS F13), '방치형', '망(忘)'·'잊음' 해석(D-10)
  - v2 문구: '하루 한 획', '한 획이 옷·결·둘레가 된다', '이레(7일)의 이야기', 'One stroke a day'(D-26 대체)
  - 정본보다 강한 약속: '광고 없음'·'결제 없음'·'완전 무료'(D-05는 [잠정]이고 1.0 후보에 유료 해금·보상 광고 1곳이 있음 — PM 11-25 '사이트 문구에서 D-05보다 강한 약속 금지'), '어디로도 보내지 않음'·'서버로 절대 안 감'(7-0: 정식 출시판에는 업데이트 확인·맡겨 두기·링크가 있음), 출시 날짜(FACTS F9), 28밤 뒤 '곁에 남음/떠남'(팀 결정 전, FACTS 없음)

---

## 1. 앱 이름과 부제

### 1-1. 한국어
| 자리 | 문구 | 글자 수 | 근거 |
|---|---|---|---|
| 앱 이름(양 스토어) | **몽망이 키우기** | 7 | D-06·FACTS F1·런처 이름 정본 |
| 대안(Play 이름에 태그라인을 붙일 때) | 몽망이 키우기: 한옥 서실과 뭉실단 | 19 | ASO v2 정본(Play·App Store 타이틀 확장안, 19자) |
| App Store 부제(Subtitle) | **낮엔 4친구 방문, 밤엔 고요한 한 마디** | 22 | ASO v2 정본. 낮 서실 뭉실단 4친구 방문과 밤 고요 분리를 한 줄에 담음 |
| 부제 대안 | 먹으로 쓴 한 마디, 스물여덟 밤 | 18 | FACTS F1 태그라인. 사이트·SNS와 같은 한 줄 |

### 1-2. 영어 — D-06 R5 후보 (이름 테스트 전까지 확정하지 않는다)
| 후보 | 앱 이름 | 상태 |
|---|---|---|
| ① | **Mongmangi: Cozy Ink Companion** (29자) | 1순위 (ASO v2 정본) |
| ② | Mongmangi: A Drop of Ink (24자) | 후보 (v0.7 원안) |
| ③ | mongmangE: A Drop of Ink (24자) | 오너 원안 |

- **판정 규칙(D-06)**: `name-test-survey.md` 1부의 "첫인상 단어 한 개" 자유응답에서 **피부병·mange 연상이 10명 중 1명 이상이면 탈락**. 남은 후보 중 발음 일치율이 높은 것을 고른다. 확정 직후 상표 검색(KIPRIS, USPTO, EUIPO)을 출시·정책 담당이 한다.
- 1순위 `Mongmangi: Cozy Ink Companion`(29자)은 ASO v2 정본으로 낮 서실의 포근한 동반자 톤과 `ink` 검색어를 함께 담는다. ②③ 후보의 `: A Drop of Ink` 꼬리는 기존 v0.7 원안을 보존한다.
- App Store 부제: **`Day visits, quiet nights`(24자)** 권장(ASO v2 정본). 대안 `One word in ink, 28 nights`(26자 — FACTS 태그라인을 숫자로 줄인 것, 숫자 표기는 원어민 검수 때 판단). v0.7 안 `Raise it with one word a day`(28자)를 낮·밤 대비가 드러나는 v2 부제로 갱신.

---

## 2. 짧은 설명 (Google Play, 80자 이내) · 홍보 문구 (App Store, 170자 이내)

| 자리 | 언어 | 문구 | 글자 수 |
|---|---|---|---|
| Play 짧은 설명 | 한국어 | **먹으로 쓴 한 마디, 스물여덟 밤. 낮엔 뭉실단 친구 방문과 5색 기분, 밤엔 몽망이와 단둘의 고요와 아침 한지 엽서.** | 66 |
| Play 짧은 설명 | 영어 | **One word in ink, twenty-eight nights. Mungsildan visits, daylight ink & cards.** | 78 |
| App Store 홍보 문구 | 한국어 | 먹으로 쓴 한 마디, 스물여덟 밤. 부드러운 털실 몽망이와 뭉실단 네 친구가 한옥 서실에서 기다려요. 낮에는 간식·30일 산책 편지와 5색 기분 먹빛을 모으고, 밤 아홉 시부턴 단둘이 잠들어 9:16 한지 엽서와 위젯으로 함께해요. 로그인·점수 없이 하루 쉬어도 그대로예요. | 153 |
| App Store 홍보 문구 | 영어 | One word in ink, twenty-eight nights. Share snacks, five ink shades, and tiny Mungsildan gifts with Mongmangi by day, then wake to a 9:16 hanji card. No sign-in. | 161 |

- 첫 문장은 FACTS F1 태그라인(`먹으로 쓴 한 마디, 스물여덟 밤.` / `One word in ink, twenty-eight nights.`), 둘째 문장은 ASO v2 정본의 낮 서실(뭉실단 4친구 방문·간식·5색 먹빛)과 밤 고요·9:16 아침 한지 엽서를 압축해 담았다(EN은 스토어 금지어 규칙에 맞춰 `mood` 대신 `daylight ink`·`five ink shades`로 정제).
- 영어 짧은 설명은 FACTS 태그라인(37자) 뒤에 ASO v2 핵심어를 붙여 78자(상한 80자)로 맞췄다. 영어 홍보 문구의 'Mongmangi'는 영문명 확정 시 최종 표기로 교체한다(③이면 `mongmangE`).
- 홍보 문구는 심사 없이 바꿀 수 있는 자리다. 소프트런칭·계절에 바꿔 쓰되 **날짜 약속·'광고 없음'·효능 말은 넣지 않는다**.

---

## 3. 긴 설명 (양 스토어 4000자 이내)

### 3-1. 한국어 (1,352자)

```
한지 위에 먹 한 방울이 떨어져요.
손끝으로 건드리면 먹이 갈라지며 두 눈이 열려요.

몽망이는 한옥 서실의 손그림 한지 결 위에서 자라는 보들보들한 털실 먹 방울이에요.
낮에는 뭉실단 네 친구와 다정하게 머물고, 밤에는 한 마디를 건네며 고요히 하루를 닫아요.
스물여덟 밤 동안 그렇게 자라요.

■ 낮 한옥 서실과 뭉실단 네 친구
낮에는 폭솜·졸구·뽀귄·도톨령 네 친구가 창가 방석에 들러 작은 선물과 방문 인장을 남겨요.
서른 날 동안 열리는 산책 편지를 읽고, 다섯 가지 기분 먹빛(따뜻·고요·설렘·복잡·흐림) 중 오늘의 빛깔을 골라 둘 수 있어요.
곶감·약과·유자차 같은 작은 간식을 건네거나 쓰다듬어 주고, 먹물 원을 따라 서른 초 숨고르기로 잠시 쉬어 갈 수 있어요.
주지 않거나 쉬어 가도 몽망이는 똑같이 자라요.

■ 밤 아홉 시부턴 단둘의 고요
밤 아홉 시가 지나면 친구 방문과 알림은 잠시 쉬고, 한옥 서실은 단둘만의 조용한 밤으로 바뀌어요.
벼루에 먹을 갈아요. 간 만큼 먹의 양과 진하기가 정해져요.
오늘의 한 마디를 적어 몽망이에게 건네요.
연적에서 물 한 방울을 떨어뜨리면 어두운 밤 물결이 차오르며 몇 초 만에 바로 잠들고, 물이 말을 풀어 그날 밤 꿈이 돼요.
아침에는 물 위에 뜬 한지를 건져 올려 낮의 먹빛이 스민 꿈을 카드로 받아요.

■ 쓴 말로 자라요
건넨 한 마디의 뜻이 몽망이의 몸짓과 먹빛과 꿈에 스며요.
이레마다 그 무렵의 모습이 한 장씩 남고, 스물여덟째 아침에는 다 자란 몽망이에게 낙관이 찍혀요.
화면에 점수나 수치는 보이지 않아요.

■ 밤은 함께 잔 잠으로 세요
스물여덟 밤은 달력 날짜가 아니라 함께 잔 잠의 수예요. 하루를 걸러도 줄어들지 않아요.
오래 비워 두어도 아프거나 사라지지 않아요. 돌아오면 반겨요.

■ 한지 엽서와 위젯
아침 꿈 카드는 9:16 한지 엽서로 저장해 나눌 수 있어요. 공유물에는 적은 글자나 개인 시각을 남기지 않아요.
홈 화면(및 iOS 잠금 화면) 한지 위젯으로 낮과 밤, 계절에 따라 달라지는 몽망이의 모습을 조용히 볼 수 있어요.

■ 알림
꿈이 현상되면 알려 드려요. 그 밖의 알림은 직접 켠 것만 와요.

■ 글씨와 기록
로그인 화면이나 긴 안내 없이 바로 시작해요.
마이크·카메라·위치·추적 권한을 요구하지 않아요.
적은 한 마디는 기기 안에서만 읽어요. '맡겨 두기'를 켜면 날마다 몸에 붙은 한 획과 그 말의 분류만 서버에 보관해요. 자세한 내용은 개인정보처리방침에 있어요.

■ 넣지 않은 것
확률형 아이템, 화면을 가리는 광고, 에너지 제한은 없어요. 키운 결과는 팔지 않아요.

만 14세 이상을 대상으로 만들었어요.
한옥 서실의 낮과 붓·벼루·연적의 밤, 먹 한 방울로 시작하는 스물여덟 밤의 이야기예요.
```

### 3-2. English (2,886자)

```
A single drop of ink falls onto hanji paper.
Touch it, and the ink parts to open two small eyes.

Mongmangi is a soft wool ink companion growing on textured hanji paper in a hanok study.
By day you share gentle visits with four Mungsildan friends, and at night you hand over one quiet word.
That is how it grows, over twenty-eight nights.

- Daytime hanok study and Mungsildan friends
During the day, Poksom, Jolgu, Ppogwin, and Dotolryeong stop by the window cushion with tiny gifts and visit stamps.
Open thirty walk letters and pick one of five daylight ink shades to tint the study.
Offer small treats like persimmon, yakgwa, or yuja tea, pet Mongmangi, or take a gentle thirty-second breath around an ink circle.
It grows just the same if you skip them.

- Quiet nights from nine until dawn
From nine at night until dawn, daytime visits and alerts pause so the study stays quiet for just the two of you.
Grind ink on the inkstone. How long you grind sets how much ink there is and how dark it is.
Type the word of the day and hand it to Mongmangi.
Let a drop of water fall from the water dropper. Dark water rises so it settles to sleep in seconds, and the water loosens the word into that night's dream.
In the morning, lift the paper from the water and keep last night's dream, tinted by your daylight ink, as a card.

- It grows from the words you write
The meaning of the word you type seeps into how it moves, the shade of its ink, and what it dreams.
Each seven nights leaves a picture of who it is becoming, and on the twenty-eighth morning the grown Mongmangi receives its seal.
No scores or numbers appear on screen.

- Nights are counted in sleeps
The twenty-eight nights are counted in sleeps you share, not calendar days. Skipping a day doesn't shorten them.
Leave it for a while and it won't fall ill or disappear. It's glad when you come back.

- Hanji postcards and widgets
Save and share your morning dream card as a 9:16 hanji postcard. Shared cards leave out the words you typed and personal times.
Home screen (and iOS lock screen) hanji widgets quietly show Mongmangi shifting with day, night, and the seasons.

- Notifications
You'll hear when a dream has developed. Any other notification comes only if you turn it on.

- Your writing and your record
No sign-in screen or long tutorial. Just start.
It asks for no microphone, camera, location, or tracking permissions.
The words you type are read only on your device. If you turn on Keep it safe, only the one stroke that joined its body each day and the word's category are stored on our server. The Privacy Policy has the details.

- What it leaves out
No loot boxes, no ads that cover the screen, no energy limits. What you raise is not for sale.

Made for people aged 14 and over.
Warm daytime visits in a hanok study, and quiet nights with a brush, an inkstone, a water dropper, and a single drop of ink.
```

- 영문의 'Mongmangi'는 이름 테스트 결과로 바꾼다(③이면 `mongmangE`). 영문은 번역이 아니라 따로 쓴다는 D-06·D-17 원칙에 따라 리듬만 맞췄다. **영어 원어민 검수 1회 필요**(특히 'receives its seal', 'Keep it safe' 기능명 — 앱 en 문구와 같게).
- 하루 흐름 세 줄은 FACTS F3 문장을 그대로 옮겼고, v3에서 추가된 낮 한옥 서실(뭉실단 4친구 방문·30일 산책 편지·5색 먹빛·간식 3종·30초 숨고르기)과 밤 아홉 시 고요 분리를 1.0 실구현에 맞춰 반영했다. 'Keep it safe'는 처리방침 en v3.2의 기능 이름이다.
- 알림 문장: 꿈 현상 알림은 시스템 v1 3.6(D-03, 앱 `notif.body` '간밤의 꿈이 현상됐어요')이 정본이다. 졸림 알림(선택)·밥 알림(D-27, 선택·기본 꺼짐)은 '직접 켠 것'으로 묶었다. 정본이 바뀌면 이 문장도 고친다.
- 간식(곶감·약과·유자차)과 숨고르기는 주지 않거나 쉬어 가도 똑같이 자란다는 D-27·R11 무죄책감 원칙을 명시했다. 배고픔·결핍 말(배고프다·안 먹으면·굶다)은 쓰지 않았다(D-27 문구 금지 목록·risk-check 1-7). 실제 걸음(01-26 업데이트 또는 1.1)은 그 업데이트 때 처리방침 U6과 함께 더한다 — 지금 문구에는 넣지 않는다.
- '넣지 않은 것'은 D-05 금지 목록(확률형 뽑기·에너지 제한·전면 광고·키운 결과 판매)과 FACTS F13 문장 그대로다. **'광고 없음'·'결제 없음'으로 넓히지 않는다** — 1.0 수익 모델이 정해지면(D-05 확정 조건: 소프트런칭 지표) 이 문단을 다시 본다.
- '28밤 뒤 몽망이가 곁에 남는다'는 쓰지 않았다(팀 결정 전, FACTS에도 없음). '스물여덟째 아침에 다 자란 몽망이에게 낙관이 찍힌다'까지만 쓴다(D-26).

---

## 4. 키워드 (App Store, 100바이트 이내, 쉼표 구분·공백 없음)

- 앱 이름·부제에 있는 낱말(몽망이, 키우기, 4친구, 방문, 고요, 한 마디 / Mongmangi, cozy, ink, companion, day, visits, quiet, nights)은 이미 검색 색인에 들어가므로 되풀이하지 않는다(단, 영어 `cozy`·`quiet`·`night`는 ASO v2 핵심 검색어를 유지하되 100바이트 상한과 금지어 규칙에 맞춰 정제). **타사 앱 이름·상표는 넣지 않는다**(Apple 키워드 규칙 원문 'Names of other apps or companies aren't allowed').
- Apple 공식 도움말은 **100바이트**로 적는다. 한글은 UTF-8로 한 글자 3바이트라, 아래 바이트 수를 기준으로 했다. 콘솔이 글자 수로 세면 남는 칸에 `위젯,동양화`를 더한다.

| 언어 | 키워드 | 글자 수 | 바이트 |
|---|---|---|---|
| 한국어(권장) | `뭉실단,먹방울,한지,반려,산책편지,기분,꿈엽서,간식,수묵,한옥,다락방` | 38 | 94 |
| 한국어(낱말마다 3자 이상 판) | `뭉실단,먹방울,산책편지,꿈엽서,다락방,가상펫,한옥서실,수묵화` | 33 | 85 |
| 영어 | `hanji,plush,pet,mungsildan,letters,ink shades,postcard,quiet,night,cozy,snacks,scroll,widget,hanok` | 98 | 98 |

- **[확인 필요]** Apple 원문의 'each greater than two characters'가 한글 1~2자 낱말(한지·반려·기분·간식·수묵·한옥)을 거부하는지 콘솔에서 확인한다. 거부되면 '3자 이상 판'을 쓴다.
- v0.8 ASO v2 정본 보정 내역: KO 권장 키워드는 `launch-copy-v2` 정본 그대로(`뭉실단,먹방울,한지,반려,산책편지,기분,꿈엽서,간식,수묵,한옥,다락방`, 38자·94B) 채택했다. EN 키워드는 `launch-copy-v2` 초안에서 금지어 규칙(`check-store-kit.mjs`·`rc1-preflight.mjs`)에 걸리는 `mood`(정신건강 효능 금지)와 `calm`(타사 상표 금지)을 제거하고 `ink shades`, `widget`, `hanok`으로 치환해 98B로 맞췄다.
- 기존 안에서 뺀 낱말: `하루한획`(D-26 대체), `힐링`·`명상`·`zen`·`relaxing`·`calm`·`mood`(효능 연상 및 타사 앱 이름), `루틴`·`일상`(습관 앱으로 읽힘 [팀 추정]), `sumi`(일본 수묵 용어 — 한국 수묵·한지 정체성이 흐려짐, aso-geo 1-2), `doodle`·`drawing`(v2 획 그리기), `daily`(부제에 'day').

---

## 5. 카테고리

| 스토어 | 제안 | 이유 |
|---|---|---|
| Google Play | 게임 > **시뮬레이션** | 키우기(가상 펫)가 주로 놓이는 곳 |
| App Store | 기본: **게임**, 하위: **시뮬레이션** + **캐주얼** | 게임은 하위 장르 두 개를 고를 수 있다 [콘솔에서 확인] |
| 쓰지 않음 | Apple **Kids**, Google **Families(아동 포함 타깃)** | D-06, 03 문서 4-4 |

- 태그(Google Play 게임 태그, 최대 개수는 콘솔에서 확인): 가상 펫, 캐주얼, 시뮬레이션, 글씨·그리기 계열에서 고른다. **'힐링'·'편안함'류 태그는 고르지 않는다**(효능 연상, risk-check 1-4).

---

## 6. 콘텐츠 등급 설문 예상 답

> 빌드 2·RC 기준. 실제 빌드에 맞춰 답한다. 거짓 답은 등급 취소·삭제 사유가 될 수 있다. **v0.6(2026-11-25, 로드맵 D9 타깃 만 14세 이상)**: 질문별 답·근거(파일:줄)·공식 문서 출처는 **`age-rating-answers.md`가 정본**이고, 이 절은 그 요약이다. 둘이 다르면 그 문서를 먼저 고치고 이 절을 맞춘다. 공유·데이터 줄은 7절과 같은 판단을 따른다.

### 6-1. Google Play (IARC)
| 질문 묶음 | 예상 답 | 메모 |
|---|---|---|
| 카테고리 | 게임 | |
| 폭력·유혈 | 아니요 | 다치거나 죽는 표현 없음(D-03) |
| 공포 | 아니요 | 밤 수면 연출은 잠듦이다. 눈은 감은 호(아트 1-4) |
| 성적 내용·노출 | 아니요 | |
| 비속어·혐오 | 아니요 | 유저가 직접 쓰는 낱말은 기기 안에서만 쓰이고 다른 사람에게 보이지 않는다. 공유물에는 글자·말결을 넣지 않는다(PM 11-24 '공유물의 마음 흔적', 처리방침 3-4) |
| 약물·술·담배 | 아니요 | |
| 도박·모의 도박 | 아니요 | 확률형 뽑기 금지(D-05) |
| 민감 주제(자살·자해 언급 — 문항이 있으면) | 아니요 [콘솔 원문 확인] | 앱은 자살·자해를 그리거나 주제로 삼지 않는다. 위기 낱말에 대한 지지 쪽지·연락처 안내뿐. 문항이 '언급'까지 넓게 묻으면 '예'로 답한다(`age-rating-answers.md` 1절 G7·4절 A-1) |
| 사용자 간 소통·콘텐츠 교환 | **예(보수적 기본)** — 공개 페이지 코드가 든 빌드 2부터 | 앱 안 피드·채팅·자유 글 없음. 1.0 '링크로 공유'가 그림·이름(선택)을 공개 웹 페이지에 올린다. 방문자는 미리 정한 반응·신고 4사유뿐. 등급 변화 없음, 'Users Interact' 표시가 붙을 수 있다 |
| 위치 공유 | 아니요 | 위치 권한 0 |
| 디지털 상품 구매 | 아니요 | 1.0 전 수익 없음. D-05 1.0 후보(가) '공방 열쇠'가 들어가면 '예'로 다시 제출(법률 검토 v1 A-2·A-3) |
| 무제한 웹 접근 | 아니요 | 앱 안 브라우저 없음 |
| **예상 등급** | 한국(게임) **GRAC 전체이용가**, 그 밖 IARC Generic 3+ 또는 각 기관 최저 등급 | IARC 문항 원문은 공개 도움말에 없다 — 12-19 콘솔 입력 때 `age-rating-answers.md` 1절에 옮겨 적는다 |

### 6-2. Google Play 타깃층·콘텐츠
| 항목 | 예상 답 |
|---|---|
| 타깃 연령 | **콘솔 확인 뒤 결정(PM 11-25, D9 리뷰 2절)** — 권장안 **13~15, 16~17, 18세 이상**. 타깃 만 14세 이상(D-06·D-23)이라 14~15세가 설계 대상 안이고, Play는 타깃을 '앱이 설계된 대상'으로 묻는다(9867159, 2026-11-25 확인). '일부 지역에서 아동을 포함할 수 있다'는 문장은 13~15와 16~17에 똑같이 붙어 있다. 다만 13~15를 고르면 Families 요건이 붙을 수 있어, 오너가 13~15를 체크한 채(저장 전) Families 질문이 뜨는지 캡처한 뒤 정한다 — 절차·요건 표는 `age-rating-answers.md` 2-1·2-2(1.0은 키보드 입력판·ML Kit 미포함이라 SDK 사전 진단 전송 쟁점 해소). 법률 질문 I-1에 캡처를 첨부 |
| 아동에게 어필할 수 있는가 | **아니요**(출시 담당 안, 오너 확인) — 콘텐츠 등급(전체이용가·iOS 9+)은 '누가 봐도 되는가'이고, Kids 미참여·타깃 만 14세 이상 선언은 '누구를 겨냥하는가'라 서로 별개다(03 문서 4-4). 캐릭터가 귀여워 Google이 아동 어필로 볼 위험은 남는다(Families 도움말: 아동을 겨냥한 것으로 볼 수 있는 그림·말은 타깃 판단에 영향). 스토어 문구·스크린샷에 아동 대상 표현을 넣지 않고, 스크린샷의 손은 성인 손, 쓰는 낱말은 세상 가족 낱말로 한다(risk-check 2-1) |
| Families 정책 | **콘솔 확인 뒤 결정** — 13~15를 포함하면 붙을 수 있다. 지금 빌드는 광고·위치·결제 0, 계정 기능은 중립형 연령 확인 뒤이며 1.0은 키보드 입력판(ML Kit 미포함, `withInkRecognizer.enabled=false`)으로 연령 확인 전 외부 SDK 전송도 0이다(`age-rating-answers.md` 2-2) |
| 광고 포함 | 아니요(지금 빌드). D-05 1.0 후보(나) '보상 광고 1곳'이 채택되면 '예'로 바꾸고 3절 '넣지 않은 것' 문단도 다시 본다. 그때 14세 미만·연령 미확인 이용자에게는 비맞춤 광고만(처리방침 ko A1) |
| 건강·의료 앱 여부 | 아니요. 위기 낱말에 몽망이가 곁에 오고 쪽지를 두는 기능은 상담·의료 기능이 아니며 스토어 문구로 소개하지 않는다(처리방침 2절 '몽망이는 상담을 대신하지 않습니다', 법률 검토 E-7 회신 대기) |
| 정부 앱·금융 등 | 해당 없음 |

### 6-3. App Store 연령 등급 (개정 설문 — 2026-01-31부터 답이 없으면 업데이트 제출 불가, 4+/9+/13+/16+/18+)
| 항목 | 예상 답 |
|---|---|
| In-App Controls | Parental Controls 아니요 / **Age Assurance 예**(계정 기능·이용 통계 앞의 중립형 연령 확인) — 등급 영향 없음 |
| Capabilities | Unrestricted Web Access 아니요 / **User-Generated Content 예**('링크로 공유'의 공개 페이지, 신고·자동 숨김·이름 가리기·링크 끄기 있음 — 4+) / Social Media·Messaging and Chat·Shared Location 아니요 / Advertising 아니요(지금 빌드) |
| Medical or Wellness | **Health or Wellness Topics 예(보수적)** — 위기 낱말 쪽지의 '사람과 이야기해도 괜찮아요'가 자기 돌봄 권유로 읽힐 수 있음 → **9+**(빈도 구분 없음) / **Medical or Treatment Information 아니요** — 쪽지의 긴급 줄은 공공 긴급 번호로 연결을 안내할 뿐 진료·응급 처치 지도가 아니다(예로 답하면 13+·한국 12+로 GRAC 전체이용가와 어긋남, `age-rating-answers.md` 3-3) |
| Mature Themes·Sexuality·Violence·Chance-Based | 모두 없음(Mature or Suggestive Themes는 없음 — 앱이 자살·자해를 주제로 다루지 않음, `age-rating-answers.md` 4절 A-1) |
| **예상 등급** | **9+**(v0.5의 4+에서 바뀜. Health or Wellness를 '아니요'로 답하면 4+). 한국 지역 등급은 어느 쪽이든 **All** |
| Override to Higher Age Rating | 하지 않음 — 앱 전체의 최소 연령이 없다(기기 안 게임은 누구나, 14세 기준은 계정 기능만). 이용약관에 '앱 이용 최소 14세'를 쓰면 16+로 올려야 하므로 약관은 '계정 기능 14세 이상'으로만 쓴다(법률 질문 I-3) |
| 한국 | GRAC/GCRB 등급이 Apple 등급과 다르면 App Review가 연락하고 Republic of Korea 옆에 등급분류번호(RCN)를 넣는다(03 문서 3-1) |
| Kids Category(Made for Kids) | 참여 안 함(Not Applicable). 한 번 승인되면 바꿀 수 없다 |

---

## 7. 데이터 보안(Google) · App Privacy(Apple) 예상 답 — v0.6 1.0 키보드 입력판 정합 (2026-12-22)

> **v0.6(2026-12-22, 1.0 키보드 입력판·iOS TestFlight 사전 감사 반영)**: ① 1.0은 키보드 입력판(`withInkRecognizer.enabled=false`, ML Kit 미포함)이므로, 기존 초안에서 외부 인식 SDK를 유일한 근거로 선언했던 `기기 또는 기타 ID(Device ID)`와 `진단(Diagnostics / Performance Data·Other Diagnostic Data)`을 **아니요**로 정리했다(실제 바이너리·`privacy-policy-tester.ko/en.md`와 일치, App Store 허위/불일치 리젝 사전 차단). ② 빌드 2(`closed-test`, Play 비공개 테스트·iOS TestFlight)는 `MONG_CLOSED_TEST=1`·OTA 꺼짐·서버 기능 꺼짐·외부 SDK 0이므로 테스터판 방침과 같이 **외부 전송 0(Play '수집 안 함' · Apple 'Data Not Collected')**으로 맞춘다. ③ iOS `PrivacyInfo.xcprivacy`(`app.json ios.privacyManifests` + `targets/widget/PrivacyInfo.xcprivacy`)에 `NSPrivacyTracking: false` 및 `NSPrivacyAccessedAPICategoryUserDefaults`(`CA92.1`·`1C8F.1`)를 선언했다.

> **이전 이력(v0.3~v0.5 요약)**: 맡겨 두기 `saves.device_id` 미수신(v0.3), 자체 OTA `EAS-Client-ID`·`Expo-Fatal-Error` 상수 덮어쓰기(v0.4, 472bcc5), 밥 알림 로컬 예약·테스터판 방침 우선 게시(v0.5). 정식 출시(서버 기능·집계 핑 플래그 켜기 전) 시점에 아래 7-1·7-2 표의 선택 항목(집계 핑·익명 계정·세이브·공유 링크)을 전체 방침 게시와 함께 선언한다.
> 원칙: 분류가 애매하면 **넓게(보수적으로) 선언**한다. 실제와 다르면 업데이트 차단·삭제 사유다(03 문서 4-2). 빌드마다 의존성·네트워크 기록을 대조하고(로드맵 B8), 바뀌면 이 절과 처리방침 ko·en을 같은 커밋에 고친다.
> 시점 구분: **[테스트 빌드(closed-test / TestFlight)]** = 외부 전송 0(Play '수집 안 함' · Apple 'Data Not Collected') / **[정식 1.0(서버 기능 ON 전)]** = 아래 7-1·7-2 표의 선택 항목 선언 / **[1.0.x]** = Apple·Google 계정 연결 때 이메일 추가.
> IP 메모: 정식 1.0 앱 API 요청 로그에 IP가 7일 남고, Supabase Auth 세션·감사 기록에도 IP·User-Agent가 남을 수 있다 [확인 필요]. Play는 IP를 별도 유형으로 두지 않으나 심사에서 식별자로 볼 수 있다 → 집계 핑은 '앱 상호작용', 계정 쪽은 '사용자 ID'(Linked)로 이미 선언하므로 따로 더하지 않되, Auth 기록이 확인되면 '기기 또는 기타 ID'(Linked) 추가를 다시 본다.

### 7-0. 무엇이 어디로 가나(답의 바탕)

| 흐름 | 누구 | 항목 | 식별 | 선택 여부 |
|---|---|---|---|---|
| 한 마디 입력(1.0 키보드판) | 모든 설치자 [1.0] | **외부 전송 0** — ML Kit 미포함(`withInkRecognizer.enabled=false`), 모델 내려받기 0, 기기 안 오프라인 사전으로만 분류(적은 글자 저장 0) | 없음 | 기기 전용 |
| 집계 핑 | **켠 사람만**(기본 꺼짐) [정식 1.0] | 코호트 날짜·n일째·플랫폼·버전·언어·`nt`·`wg`·`moon`·이벤트 13종(R6 12-12) | 식별자 없음. 요청 UA는 `Mongmangi` 고정, Cloud Run 요청 로그는 받지 않음(B6) | 선택(켜야 보냄, 14세 확인 통과자만 — 2d08504). B4 대조 완료(3cd00f8) |
| OTA 확인(**자체 업데이트 서버**, V21·V24) | 정식 1.0(`closed-test`에서는 `updates.enabled=false`로 꺼짐), 둘째 실행부터 기기 날짜로 하루 1회(예외: 시작 직후 치명 오류 때 네이티브 1회, 연속 비정상 종료 2회면 즉시) | 플랫폼·런타임 버전·채널·현재·내장 업데이트 id(같은 판 공통)·IP·UA. `EAS-Client-ID`(설치 id)·실패한 업데이트 id·오류 텍스트는 **앱이 상수로 덮어 보내지 않음**(472bcc5). 받은 값 저장 0·로그 0. 경로: Firebase Hosting(전 세계 엣지) → Cloud Run 서울 | 식별자 없음(IP는 요청 로그 7일, Firebase 경유 플랫폼 기록은 B6 실측) | 정식 1.0에서 끌 수 없음(`closed-test`는 0) |
| 플래그·모티프 정적 파일 | 정식 1.0(`closed-test`는 API 주소 비어 있어 0) | IP만(Firebase 엣지) | 없음 | 정식 1.0에서 끌 수 없음 |
| 링크 켜기 | 선택한 사람 [정식 1.0] | 익명 계정 id, 연령 확인 통과 기록, 공개 스냅숏(파생 획·타고남 요약·먹·결·날짜·이름 선택), 포스터·OG·루프 | 계정 id로 연결 | 선택 |
| 맡겨 두기 | 선택한 사람 [정식 1.0] | 위 + 저장 시각·해시 + 세이브 전체 — **기기 값은 받지 않음**(아키텍처 v2.2 3-1·부록 I2). 세이브: 쓴 글씨는 **날마다 몸에 붙은 한 획 + 말결 id만**(PM 11-24 ①, 세기·사전 판·나머지 글씨는 올리지 않음), (획 좌표·**시간·필압**, 잠 시각, 정·손 기억, **이용 시간대 패턴·부재 길이·마지막 방문 시각·설치 시각·시간대**, 이름, 밥·간식 `meal{spoons, treats, nudgeOptIn}`·`pantry` — 시각·횟수 없음, 꿈 카드 장식 기록 `cardObjects`). **`walk.day`(마실 날)는 올리지 않음**(D-27, 처리방침 K35) | 계정 id로 연결 | 선택 |
| 링크 손님(웹) | 앱 밖 | 페이지 로드 수, 신고 가명 값 7일 | — | 앱 라벨 대상 아님 [팀 추정] |
| 위젯 | — | 서버로 보내는 것 없음(iOS App Group `UserDefaults`만 사용, `1C8F.1` 선언) | — | — |
| 밥 알림(D-27) | 켠 사람만(기본 꺼짐) [RC] | 기기 안 로컬 예약(expo-notifications), 푸시 토큰 0. 예약은 울리거나 취소될 때까지 OS 알림 예약(Android 재부팅 복구용 저장소 포함)에만 잠시 있고 앱을 열면 지움, 게임 기록(세이브)에는 0 — 서버로 보내는 것 없음(기기 안 처리라 Data safety 대상 아님) | — | 선택 |
| 화면 안 마실(D-27) | 모든 설치자 [RC] | 화면 터치만, 권한 0. '마실 날' 예/아니오 기기 전용(다음 아침 삭제) — 서버로 보내는 것 없음 | — | — |

### 7-1. Google Play 데이터 보안(Data safety)

**개요 질문**

| 질문 | 예상 답 | 메모 |
|---|---|---|
| 필수 사용자 데이터 유형을 수집하거나 공유하는가 | **아니요(closed-test) / 예(정식 1.0 서버 기능 ON 시)** | closed-test 빌드는 외부 전송 0(테스터판 방침과 일치). 정식 1.0에서 집계 핑·링크·맡겨 두기 플래그를 켜기 전에 '예(수집)'로 넓힘 |
| 수집하는 모든 사용자 데이터가 전송 중 암호화되는가 | **예** | 정식 1.0 앱 API·자체 OTA·Firebase·Supabase 모두 HTTPS |
| 사용자가 데이터 삭제를 요청할 수 있는가 | **예** | 앱 안 '서버에 맡긴 것 지우기' + 웹 `https://mongmang.ink/delete`(링크 코드 + 되찾기 글귀). 계정 삭제 웹 URL 입력란에도 같은 주소. 설명란에 '식별자 없는 집계 통계는 사람별로 찾을 수 없어 삭제 대상이 아님'을 적는다 |
| 공유(제3자 전송) | **아니요** | 수탁사(Supabase·Google·메일 서비스, 도입 시 Cloudflare) 전송은 '서비스 제공자'라 공유가 아니고, 링크 공개는 사용자가 시작한 전송이라 공유가 아니라고 본다. 1.0은 ML Kit 미포함. 남는 질문은 처리방침 9절의 위탁 대 제3자 제공 하나(`legal-review-questions.md` H-1) — 제3자 제공으로 회신되면 이 칸을 다시 본다 |
| 독립 보안 검토(MASA) | 아니요 | |
| Families 정책 | 해당 없음(예상) — 6-2 '아동 어필' 결정 대기 | 타깃 연령에 13세 미만 없음 |
| 개인정보처리방침 URL | `https://mongmang.ink/privacy` | 빌드 2(closed-test)는 테스터판, 정식 출시 시 전체 방침 게시 |

**데이터 유형별 (정식 1.0 서버 기능 ON 기준 — closed-test는 전부 '아니요')**

| 데이터 유형(Play 분류) | 수집 | 공유 | 처리 방식 | 필수/선택 | 목적 | 근거 흐름 | 메모 |
|---|---|---|---|---|---|---|---|
| 앱 활동 > **앱 상호작용** | 예 [정식 1.0] | 아니요 | 일시적 아님 | **선택**(기본 꺼짐, 켜야 보냄 — 오너 결정 11-24) | 분석 | 집계 핑 | 식별자 없는 집계라 '수집' 대상인지 [확인 필요] → 보수적으로 선언 |
| 기기 또는 기타 ID | **아니요** | — | — | — | — | 1.0은 ML Kit 미포함(`withInkRecognizer.enabled=false`) | 맡겨 두기 기기 값(`saves.device_id`) 미수신(v0.3), 자체 OTA `EAS-Client-ID` 상수 덮어쓰기(v0.4, 472bcc5) → 기기·설치 식별자 전송 0 |
| 개인 정보 > **사용자 ID** | 예 [정식 1.0] | 아니요 | 일시적 아님 | 선택 | 앱 기능, 계정 관리 | 링크·맡겨 두기의 익명 계정 id | 이메일·이름은 수집 안 함 |
| 앱 활동 > **기타 사용자 생성 콘텐츠** | 예 [정식 1.0] | 아니요 | 일시적 아님 | 선택 | 앱 기능 | 공개 스냅숏·포스터·OG·루프, 세이브의 획·이름·꿈 카드 장식 기록 | |
| 앱 활동 > **기타 작업(Other actions)** | 예 [정식 1.0] | 아니요 | 일시적 아님 | 선택 | 앱 기능 | 세이브 안의 **이용 시간대 패턴·부재 길이·마지막 방문·설치 시각**, 잠 시각, 획 시간·필압 | 빌드 1 리뷰 #10. 서버 아키텍처는 '기타 앱 활동'으로 적음 — Play 분류 이름 원문 확인 [확인 필요] |
| 사진·동영상 | 아니요 | — | — | — | — | 포스터·루프는 앱이 그린 게임 화면이지 사용자 사진이 아님 | [확인 필요: 앱이 렌더한 이미지를 '사진·동영상'으로 보는지] |
| 앱 정보 및 성능 > **진단** | **아니요** | — | — | — | — | 1.0은 ML Kit 미포함, 크래시 SDK 없음 | 비정상 종료 로그도 **아니요** — 크래시 SDK 없음, OTA 요청의 오류 텍스트(`Expo-Fatal-Error`)는 앱이 `-`로 덮어 보내지 않음(v0.4, 472bcc5). 앱이 기기에 세는 연속 비정상 종료 수(`mong.ota`)는 기기 밖으로 나가지 않음 |
| 위치(대략·정확) | 아니요 | — | — | — | — | IP로 위치를 추정·저장하지 않음 | |
| 개인 정보 > 이메일 | 아니요 [1.0.x에 예] | — | — | 선택 | 계정 관리 | Apple·Google 계정 연결 | 1.0.x 때 다시 제출 |
| 그 밖(연락처·금융·건강·메시지·검색 기록·설치된 앱·웹 기록·오디오·파일) | 아니요 | | | | | | |

### 7-2. Apple App Privacy

| 질문 | 예상 답 | 메모 |
|---|---|---|
| 데이터 수집 여부 | **아니요(TestFlight closed-test = Data Not Collected) / 예(정식 1.0 심사 시)** | closed-test 빌드는 서버·OTA·통계 꺼짐 + 외부 SDK 0(테스터판 방침과 일치). 정식 1.0 심사(서버 기능 ON)부터 아래 표 선언 |
| Tracking | **없음** → ATT 동의 창 불필요(03 문서 4-3) | 다른 회사 데이터와 연결·광고 없음, `PrivacyInfo.xcprivacy` `NSPrivacyTracking: false` |
| Privacy Policy URL | `https://mongmang.ink/privacy` (필수) | |

**데이터 유형별 (정식 1.0 서버 기능 ON 기준 — closed-test TestFlight는 Data Not Collected)**

| Apple 분류 | 수집 | Linked to You | Tracking | 목적 | 근거 흐름 | 메모 |
|---|---|---|---|---|---|---|
| Usage Data > **Product Interaction** | 예 [정식 1.0] | **Not Linked** | 아니요 | Analytics | 집계 핑 | B4 대조 완료(3cd00f8) — 식별자 칸 없음 |
| Identifiers > **Device ID** | **아니요** | — | — | — | 1.0은 ML Kit 미포함 | 맡겨 두기 기기 값 미수신(v0.3), 자체 OTA `EAS-Client-ID` 상수 덮어쓰기(v0.4, 472bcc5) → 기기·설치 식별자 전송 0 |
| Identifiers > **User ID** | 예 [정식 1.0] | Linked | 아니요 | App Functionality | 익명 계정 id | |
| User Content > **Other User Content** | 예 [정식 1.0] | Linked | 아니요 | App Functionality | 획·이름·공개 스냅숏·포스터·OG·루프·꿈 카드 장식 기록 | |
| **Gameplay Content** | 예 [정식 1.0] | Linked | 아니요 | App Functionality | 세이브(게임 진행) | |
| Usage Data > **Other Usage Data** | 예 [정식 1.0, 분류 확인] | Linked | 아니요 | App Functionality | 세이브 안 이용 시간대 패턴·부재 길이·방문·설치 시각 | Product Interaction(Linked)로도 볼 수 있음 — 넓게 둘 다 선언 검토 |
| Contact Info > Email | 아니요 [1.0.x에 예] | Linked | 아니요 | App Functionality | 계정 연결 | |
| Diagnostics > **Performance Data**·**Other Diagnostic Data** | **아니요** | — | — | — | 1.0은 ML Kit 미포함, 크래시 SDK 없음 | Crash Data도 아니요(크래시 SDK 없음, OTA 오류 텍스트 `-` 덮어쓰기 — v0.4) |
| Location·Contacts·Health·Financial·Browsing·Search·Sensitive Info | 아니요 | | | | | 획 시간·필압의 'Sensitive Info' 여부는 법률 검토 B-6 결과로 다시 본다. 1.0 화면 마실은 센서·걸음을 읽지 않아 Health & Fitness 아님(D-27). 실제 걸음은 처리방침 ko 01-26 개정 목록 U6 |

- '선택적 공개(optional disclosure)' 예외로 링크·맡겨 두기를 빼는 길은 쓰지 않는다 — 두 기능이 정식 1.0의 주요 기능이기 때문이다 [팀 추정].

**권한 사용 설명(Info.plist) 및 Apple Privacy Manifest(`PrivacyInfo.xcprivacy`)**:
- 알림은 앱 내 요청 문구(D-27: 같은 사전 문구 화면에 '밥 알림'(기본 꺼짐) 선택 한 줄 — 새 OS 권한 아님).
- 1.0에는 움직임·걸음·마이크·카메라·위치·ATT·전체 사진첩 읽기 권한(`NSMotionUsageDescription`, `NSMicrophoneUsageDescription`, `NSCameraUsageDescription`, `NSLocation*`, `NSUserTrackingUsageDescription`, `NSPhotoLibraryUsageDescription`, `ACTIVITY_RECOGNITION`)이 **없다**(자동 게이트 검증).
- 사진 저장 권한은 쓰기 전용 `NSPhotoLibraryAddUsageDescription`만 선언 완료(`apps/mobile/app.json` 영 "Saves your morning card to Photos." · `apps/mobile/plugins/withLauncherName.js` 한 "아침 인화 카드를 사진 앱에 저장해요.").
- Apple Privacy Manifest(`PrivacyInfo.xcprivacy`): 본 앱(`apps/mobile/app.json` `ios.privacyManifests`)에 `NSPrivacyTracking: false` 및 `NSPrivacyAccessedAPICategoryUserDefaults`(`CA92.1`·`1C8F.1`), iOS 위젯 확장(`apps/mobile/targets/widget/PrivacyInfo.xcprivacy`)에 `NSPrivacyTracking: false` 및 `NSPrivacyAccessedAPICategoryUserDefaults`(`1C8F.1`) 선언 완료.

### 7-3. 콘솔 답을 바꾸는 순서(체크)

| 시점 | 할 일 | 담당 |
|---|---|---|
| 12-05 | 법률 검토 회신(`legal-review-questions.md`) 반영 → 처리방침 v3.2·이 절 확정 | 출시·정책·오너 |
| 12-15 | **12-19 전 게시본 = 테스터판 방침**(`privacy-policy-tester.ko.md`·`en.md`, 법률 리뷰 H1·PM 11-25). web-static 출시 전 모드 `/privacy`가 이 판을 보여 주게 함(`docs/release/README.md` 작업 목록 W1~W6) | 출시·정책·web-static |
| 빌드 2 제출 전 | 테스터판 URL(`https://mongmang.ink/privacy`)을 Play Console·App Store Connect에 기입. 전체 방침은 메모가 모두 풀린 뒤(소프트런칭 OTA·플래그 전) 출시 모드로 게시 | 오너 |
| 빌드 2(closed-test · TestFlight) 제출 전 | 1.0은 키보드 입력판(ML Kit 미포함)이고 closed-test는 서버·OTA·통계가 모두 꺼져 있으므로, **테스터판 방침과 동일하게 외부 전송 0(Play '수집 안 함' · Apple 'Data Not Collected')**으로 선언한다. **OTA·원격 플래그를 포함한 모든 배포 전에** 데이터 흐름이 늘어나면 Data safety·App Privacy와 게시 방침을 먼저 넓힌다(아래 '플래그 켜기 전' 행에서 전체 방침 게시와 함께) | 출시·정책 |
| 맡겨 두기·링크 플래그 켜기 전(게이트) | 콘솔 답이 7-1·7-2 정식 1.0 표와 같은지, `/delete`·`/privacy`가 살아 있는지 확인. 아니면 플래그를 켜지 않는다 | 출시·정책(승인 오너) |
| Cloudflare Worker·R2 도입 전 | 처리방침 7·8절·3-6, 이 절 공유 메모 갱신 | 출시·정책·서버 |
| 1.0.x 계정 연결 전 | 이메일 추가 | 출시·정책 |

---

## 8. 스크린샷·영상 문구 계획

- **실제 게임 화면만** 쓴다(D-04, 라이선스 원장). AI 시안 금지. v3 화면이 모두 든 RC(01-05) 이후 실기기 캡처로 만든다(calendar 0-2).
- **첫 장은 0일차가 아니라 다 자란(또는 이레를 지난) 몽망이 + 아침 카드**(아트 바이블 14절 3: 0일차 단독은 흔한 블랙 슬라임으로 보일 수 있음). 최종 몽망이가 RC에 없으면(02-02 OTA) 넷째 이레 스냅숏으로 대신한다.
- 화면에 쓰는 낱말은 **세상 가족 낱말만**(자연·살림 — 예: 바다, 눈송이, 녹차). 감정 낱말·위기 대응 화면(곁에 와 주는 말·이야기 나눌 곳)·공방 노트 설정·알림 권한 화면은 찍지 않는다(risk-check 1-1·1-2, calendar 2절).
- 손이 나오면 성인 손. 캡션은 한 장에 한 줄, 본명조/Cormorant(아트 6절). 느낌표 없음. 캡션은 그 장의 화면이 실제로 보여 주는 것만 말한다.

| # | 화면 | 한국어 캡션 | English caption |
|---|---|---|---|
| 1 | 다 자란 몽망이(낙관) + 아침 꿈 카드 | 쓴 말로 자란 몽망이 | Grown from the words you wrote |
| 2 | 첫 터치, 눈이 열리는 순간 | 손끝이 닿으면 눈을 떠요 | Touch it, and it opens its eyes |
| 3 | 벼루에 먹을 가는 중 | 벼루에 먹을 갈아요 | Grind ink on the inkstone |
| 4 | 한 마디를 적어 건네는 중 | 오늘의 한 마디를 건네요 | Hand over the word of the day |
| 5 | 글자를 마시고 몸짓으로 대답하는 순간 | 글자를 마시고 몸으로 대답해요 | It drinks the letters and answers with its body |
| 6 | 밤, 연적의 물 위에서 잠든 몽망이 | 물이 말을 풀어 꿈이 돼요 | The water loosens the word into a dream |
| 7 | 아침, 물 위의 한지를 건져 올림 | 아침마다 간밤의 꿈 한 장 | Each morning, last night's dream |

### 8-1. 스토어 등록용 6종 스크린샷 키트 (`1290×2796` RGB PNG, 한·영 총 12장)

- 생성 스크립트: `scripts/render-store-screenshots.py` · 자동 검증: `scripts/check-store-kit.mjs`
- 규격: Apple App Store 공식 6.7" 세로 `1290×2796` 무알파 RGB PNG (`docs/release/screenshots/{ko,en}/`, 총 12장). Google Play 9:16 세로 세트(`docs/release/store-assets/screens/`), 피처 그래픽 `1024×500`, 미리보기 영상 25초 안팎 1편과 함께 운용한다.

| 코드 | 화면 | 한국어 헤드라인 | English headline | 파일 (`docs/release/screenshots/{ko,en}/`) |
|---|---|---|---|---|
| S1 | 3D 부클 플러시 몽망이 & 한옥 서실 낮 홈 | 보들보들 한옥 서실 털실 몽망이 | Soft Wool Companion in a Hanok Study | `01-grown-morning.png` |
| S2 | 밤 아홉 시 고요한 수면 서실 | 밤 아홉 시부턴 단둘의 고요 | Quiet Nights from Nine Until Dawn | `02-night-water.png` |
| S3 | 뭉실단 4친구 낮 방문 & 산책 편지 | 뭉실단 친구들의 낮 서실 방문 | Daytime Visits from Four Cozy Friends | `03-inkstone-word.png` |
| S4 | 5색 먹물과 아침 9:16 한지 꿈 엽서 | 낮 먹빛이 번지는 아침 한지 엽서 | Daylight Ink Tints Your Morning Card | `04-hanji-postcard.png` |
| S5 | 간식·30초 먹물 원 숨고르기 및 한지 위젯(숫자·카운트 0) | 간식 한 조각과 서른 초 숨고르기 | One Tap for Snacks and Gentle Care | `05-quiet-widget.png` |
| S6 | 4친구 도감·서실 선반·오프라인 로컬 신뢰 | 하루 쉬어도 그대로인 스물여덟 밤 | Skip a Day. Nothing Resets Here. | `06-offline-private.png` |
- 미리보기 영상 흐름(25초 안팎): 눈 열림(3초) → 먹 갈기(4초) → 낱말 쓰기·마시기·몸짓(8초) → 연적·잠(4초) → 아침 카드(4초) → 태그라인 한 줄. 자막은 위 캡션에서만 고른다. 음악·성우 없음(risk-check 3 TikTok 음원 판단과 같음).

---

## 9. 그 밖의 입력란

| 항목 | 값 |
|---|---|
| 개인정보처리방침 URL | [오너 게시 후 기입] — 서버 아키텍처 2-1 그림의 `https://mongmang.ink/privacy` 권장(v0.2). 출시 전 사이트의 /privacy는 '출시 전 안내'이므로 스토어에 넣는 시점에는 '출시 모드' 빌드가 게시되어 있어야 한다(PM 11-25 웹 리뷰) |
| 계정 삭제 URL(Google Play 필수, v0.2) | `https://mongmang.ink/delete` — 링크 코드 + 되찾기 글귀가 맞을 때만 처리(처리방침 v3.2 12절). 맡겨 두기·링크를 켜는 OTA 전에 페이지가 살아 있어야 함 |
| 마케팅 URL(Apple 선택) | `https://mongmang.ink`(ko) · `https://mongmang.ink/en`(en) — FACTS가 있는 곳 |
| 지원 URL(Apple 필수) | [오너 결정: 방침과 같은 사이트의 문의 페이지 권장] |
| 개발자 이메일(Google 공개) | [연락 이메일 — 오너 기입. FACTS F11은 hello@mongmang.ink] |
| 판매자명 | 오너 실명(양 스토어 개인 계정, 03 문서 1·2절) |
| Apple 연령 적합성 URL(Age Suitability URL, 선택) | 비움(`age-rating-answers.md` 3-4). 필요해지면 `https://mongmang.ink`의 '몇 살부터' FAQ |
| 저작권(Apple Copyright) | `© 2026 [운영자 실명 — 오너 기입]` |
| 심사 메모(App Review Information) | 로그인 없음. 하루 경계가 '잠 한 번'(D-07)이라 심사자가 아침 화면을 보려면 시간이 필요하다 → 심사용 안내 또는 빌드 설정을 준비할지 [테크·출시 결정]. v3 추가: ① 1.0은 키보드 입력판(ML Kit 미포함, withInkRecognizer.enabled=false)이므로 첫 한 마디 입력에 모델 내려받기·네트워크가 필요하지 않다(기기 안 완전 오프라인 동작) ② 28밤 전체를 심사 중에 볼 수 없으므로 스크린샷 1번(다 자란 몽망이)이 실제 빌드에서 나오는 화면이라는 설명을 적는다(D-04) ③ (D9) '링크로 공유'·'맡겨 두기'를 켜기 전에 태어난 해·달을 묻는 연령 확인이 있다 — 심사자는 만 14세 이상이 되는 해·달을 고르면 된다. 기기 안 게임은 연령 확인 없이 쓸 수 있다 ④ (D9 리뷰, 1.0 제출 때) UGC 대비: '공유 링크 페이지에는 글이 없고, 방문자는 미리 정한 반응만 남긴다. 신고(사유 4개)·서로 다른 3명 신고 시 자동 숨김·운영자 확인, 주인의 링크 끄기, 운영자의 이름 가리기·페이지 내리기가 있다(B5). 문의 hello@mongmang.ink.' 차단은 1:1 소통이 없어 대상이 없다는 점을 적고, 반응 숨기기를 차단 대용으로 둘 수 있는지 1.0 전에 확인 [확인 필요]. Medical None 근거: '위기 쪽지의 긴급 줄은 연락처 안내이며 의료 정보·응급 처치 지도가 아님' 한 줄 |

---

## 10. 바꾼 문장과 근거 (v0.2 → v0.5)

| # | 자리 | 이전(v2) | 이번(v3) | 근거 |
|---|---|---|---|---|
| 1 | 머리 '쓰지 않는 말' | 방치형·다마고치·아이들·망(忘) | + 효능·정신건강 말, 위기 기능, AI, v2 문구, 정본보다 강한 약속, 타사 앱 이름 | risk-check 1·4절, aso-geo 1-3, FACTS F13, PM 11-25(D-05보다 강한 약속 금지) |
| 2 | 1-1 대안 이름 | 몽망이 키우기: 먹 한 방울 | 몽망이 키우기: 먹으로 쓴 한 마디 | D-26, FACTS F1 |
| 3 | 1-1 App Store 부제 | 하루 한 획, 아침마다 꿈 한 장 | 붓글씨 한 마디로 키우는 먹 방울 | D-26 '대체: 하루 한 획 → 하루 한 마디', aso-geo 1-1 |
| 4 | 1-2 영문 부제 | Draw one stroke a day | Raise it with one word a day | D-26, aso-geo 1-2 |
| 5 | 2 Play 짧은 설명 ko | 매일 그어 주는 한 획이 옷·결·둘레 | 먹으로 쓴 한 마디, 스물여덟 밤. 날마다 붓으로 낱말 하나… 몸으로 대답해요 | D-26, FACTS F1·F2 |
| 6 | 2 Play 짧은 설명 en | One stroke a day becomes part of who it is | One word in ink, twenty-eight nights. Write a word; it answers with its body. | D-26, FACTS en tagline·summary, aso-geo 1-2(80자 상한) |
| 7 | 2 홍보 문구 | 오늘의 한 획은 아직 남아 있어요 / Today's stroke is still waiting | 태그라인 + 요약 한 문장 | D-26, FACTS F1·F2. 옛 문구는 '남아 있다'는 재촉 뉘앙스도 있어 버림(D-03 재촉 금지 취지) |
| 8 | 3 첫 단락 '하루에 한 번 한 획을 그어 주세요… 옷·결·둘레' | 한 획 동사 | 날마다 붓으로 낱말 하나 → 글자를 마시고 몸으로 대답, 스물여덟 밤 | D-26 선택 줄, FACTS F2 |
| 9 | 3 '하루는 잠 한 번' 단락 | 연적 물 한 방울로 재움, 오늘의 획으로 꿈 | '벼루, 붓, 연적' 단락: 먹 양·진하기 / 한 마디·가장 긴 획은 몸에 / 물이 말을 풀어 꿈 / 아침 카드 | D-26(벼루 → 붓 → 연적), FACTS F3, concept-review 5-2 |
| 10 | 3 '어떻게 대해 주었는지가 결이 됩니다' | 획 속도·먹·쓰다듬기 → 숨은 성향, 아침 한 줄 까닭 | '쓴 말로 자라요': 글씨 모양은 몸, 뜻은 몸짓·먹빛·꿈, 이레마다 한 장, 스물여덟째 아침 낙관, 점수·수치 없음 | D-26(말결 → 몸짓·빗·먹빛·꿈, 이레 스냅숏, 낙관, 점수 안 보임), FACTS howNote |
| 11 | 3 '서두르지 않아도 됩니다' | 오래 비워도 아프거나 사라지지 않음 | '밤은 함께 잔 잠으로 세요': 28밤 = 함께 잔 잠, 걸러도 줄지 않음 + 아프거나 사라지지 않음 | D-26 생애 줄(D-07 함께 잔 잠), D-03 |
| 12 | 3 '밥과 간식' (새 단락) | — | 먹 한 숟갈이나 작은 간식, 주지 않아도 똑같이 자람 | D-27 [팀] 밥 = 한 숟갈·간식 = 작은 것·안 줘도 변화 0, 처리방침 11절 끝 줄 |
| 13 | 3 알림 | 하루 한 번 + 원하면 잠 시각 전 한 번 | 꿈이 현상되면 알림, 그 밖은 직접 켠 것만 | D-03, D-27 밥 알림 선택·기본 꺼짐, 처리방침 11절 |
| 14 | 3 '이런 것은 없습니다' | 로그인·광고·게이지·코인 없음 / 기록은 기기 안에만, 어디로도 보내지 않음 | '글씨와 기록': 로그인 화면 없음, 쓴 글씨는 기기 안에서 읽음, 맡겨 두기를 켜면 한 획 + 분류만 보관 | D-06(로그인 없이 시작), D-26 AI 줄·DECISIONS 11-24 '맡겨 두기 업로드 = 한 획 + 말결 id', 처리방침 1·3-3·3-5, 이 문서 7-0(업데이트 확인·ML Kit 진단이 있어 '어디로도' 거짓) |
| 15 | 3 '넣지 않은 것' (새 단락) | 광고·코인 없음 | 확률형 아이템·화면을 가리는 광고·에너지 제한 없음, 키운 결과는 팔지 않음 | D-05 금지 목록, FACTS F13·F7, PM 11-25 |
| 16 | 3 끝 | 이레(7일)의 이야기 | 만 14세 이상 대상 + 스물여덟 밤의 이야기 | D-26 생애 28밤, D-06(타깃 14+), 6-2 '앱 설명에 14세 이상 적기' |
| 17 | 3-2 English 전체 | v2 획 문장 | 3-1과 같은 구조로 따로 씀, 기능 이름 'Keep it safe' | D-06·D-17(언어별 원작), 처리방침 en v3.2 |
| 18 | 4 키워드 ko | 펫,수묵,한지,붓,서예,힐링,잔잔한,하루한획,…,명상,일상,루틴,귀여운 | 가상펫,펫,수묵,한지,붓,서예,손글씨,캘리그라피,낱말,꿈,한글,동양화 | aso-geo 1-1, risk-check 1-4, Apple 100바이트 규칙 |
| 19 | 4 키워드 en | …,sumi,zen,relaxing,cozy,drawing,doodle,daily,…,calm,cute | virtual pet,calligraphy,brush,handwriting,hangul,korean,inkwash,cozy,dream,hanji,cute,letters,tiny | aso-geo 1-2(`calm`도 뺌 — 효능 연상·타사 앱 이름) |
| 20 | 5 태그 | 가상 펫, 캐주얼, 힐링, 손그림 | 가상 펫, 캐주얼, 시뮬레이션, 글씨·그리기, '힐링' 태그 금지 | risk-check 1-4 |
| 21 | 6-1·6-2·6-3 | MVP 기준 | 쓴 낱말은 기기 안·공유물에 글자 없음, 건강·의료 앱 아님 줄, 수익 모델 바뀌면 다시 답함 | PM 11-24 공유물의 마음 흔적, 처리방침 2·3-4, 법률 검토 E-7·A-3, D-05 |
| 22 | 8 캡션 7장 | 매일 한 획이 이 아이가 됩니다 등 5장 | 쓴 말로 자란 몽망이 / 눈 열림 / 벼루 / 한 마디 / 마시고 대답 / 물이 말을 풀어 꿈 / 아침 꿈 | D-26 하루 의례, FACTS F3, D-04, risk-check 1-1·2-1 |
| 23 | 9 심사 메모 | 로그인 없음·하루 경계 | + 1.0 키보드판 오프라인 안내, 28밤 화면 설명 | 처리방침 3-3, D-04·D-26 |
| 24 | 2·3·4절 (v0.7 RC2 ASO) | 위젯·9:16 엽서·권한 0·다크 취침 미반영 | 손그림 한지·먹 반려, 어두운 밤 물결 빠른 취침, 마이크·카메라·위치·추적 권한 0, 9:16 한지 엽서 공유(원문·시각 미포함), 홈 화면(및 iOS 잠금 화면) 한지 위젯, 키워드 `위젯`/`widget` 추가 | PR #11(9:16 한지 엽서), PR #12(홈/잠금화면 한지 위젯), `app.json` 권한 0·`PrivacyInfo.xcprivacy` 정합 |
| 25 | 1·2·3·4·11절 (v0.8 ASO v2 동기화) | v0.7 붓글씨·밤 단일 루프 중심 메타 | 한옥 서실 털실 몽망이, 뭉실단 4친구 낮 방문·선물, 30일 산책 편지·5색 기분 먹빛·간식·30초 숨고르기, 밤 아홉 시 단둘의 고요 분리, ASO v2 부제·짧은 설명·홍보 문구·키워드(EN `mood`/`calm` 배제·`ink shades`/`hanok`/`widget` 치환) | `mobile-sprint-1227-launch-copy-v2` Part B, Phase 4 전환 감사 P1, `rc1-preflight.mjs`·`check-store-kit.mjs` 정합 |

---

## 11. 글자 수 표 (2026-12-27, python `len()` = 글자, UTF-8 = 바이트, 공백·문장부호 포함)

| 자리 | 상한(공식) | 한국어 | 영어 | 판정 |
|---|---|---|---|---|
| Apple 앱 이름 | 30자 | 7 | 24~29(후보 ①~③) | 통과 |
| Play 앱 이름 | 30자 | 7 (대안 19) | 24~29 | 통과 |
| Apple 부제 | 30자 | 22 (대안 18) | 24 (대안 26) | 통과 |
| Play 짧은 설명 | 80자 | 66 | 78 | 통과 |
| Apple 홍보 문구 | 170자 | 153 | 161 | 통과 |
| 긴 설명(양 스토어) | 4000자 | 1,352 | 2,886 | 통과 |
| Apple 키워드 | **100바이트** | 94B(38자) / 3자 이상 판 85B(33자) | 98B | 통과 — 낱말 '2자 초과' 문구는 [확인 필요] |

- 공식 출처: Apple App Store Connect 도움말 'Platform version information'(홍보 문구 170자, 설명 4000자, 키워드 100바이트·다른 앱/회사 이름 금지) https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information · 'App information'(이름 30자, 부제 30자) https://developer.apple.com/help/app-store-connect/reference/app-information/app-information · Google Play Console 도움말 9859152(앱 이름 30자, 짧은 설명 80자, 자세한 설명 4000자, 전각·반각 같은 수) https://support.google.com/googleplay/android-developer/answer/9859152
- 센 방법: 이 절의 문구를 그대로 문자열로 넣어 `len(s)`·`len(s.encode('utf-8'))`. 긴 설명은 코드 블록 안 본문(끝 줄바꿈 제외).

---

## 12. 자체 점검 — 과장·거짓·금지어 (작성 뒤 다른 눈으로 한 번 더)

| 검사 | 대상 | 결과 |
|---|---|---|
| 느낌표·이모지 | 1~4·8절 문구 | 0 |
| 금지어(힐링·치유·위로·명상·감정·일기·마음 건강·스트레스·불안·우울·zen·relax·calm·therapy·mental·mood·journal·AI·인공지능·kids·아이들·어린이·키즈·방치형·다마고치·Tamagotchi·최초·유일·1위·최고·완전 무료·광고 없·no ads·never·어디로도) | 1~4·8절 문구 | 0. '광고'는 D-05 범위 문장('화면을 가리는 광고'·'no ads that cover the screen') 한 곳씩만 — 'no ads'로 끝나는 단독 약속 아님 (설명 문장·10절 근거 표의 '이전' 칸은 규칙을 설명하느라 포함 — 제외) |
| 죄책감·벌칙·스트릭 압박 표현(죄책감·벌칙·스트릭·연속 기록·guilt·guilty·penalty·penalties·punish·punishment·punishing·punished·streak·streaks) | 1~4·8절 문구 | 0 (`rc1-preflight.mjs` 자동 게이트로 상시 차단) |
| v2 문구('한 획' 동사, '하루 한 획', '이레(7일)', 'stroke a day') | 1~4·8절 문구 | 0. '획'은 '글씨의 가장 긴 획'(D-26 '획은 글씨 안의 획으로 남음')과 맡겨 두기 '한 획'(처리방침 3-5)에만 남음 |
| 사실과 다른 약속 | 3절 | '어디로도 보내지 않음' → '적은 한 마디는 기기 안에서만 읽음 + 맡겨 두기는 한 획·분류만'(처리방침 1·3-3·3-5와 같은 범위). '광고 없음' → D-05 금지 목록 범위('화면을 가리는 광고')로 좁힘. '무료' 문구는 쓰지 않음(가격 칸이 말함) |
| 아직 정해지지 않은 것을 사실처럼 | 3절 | 28밤 뒤 처리·출시일·실제 걸음·보름 기능은 쓰지 않음. 밥·간식(D-27 잠정)은 머리 '게시 조건 ②'로 묶음 |
| 과장 | 3·8절 | '모두 다른'·'세상에 하나뿐' 같은 유일성 주장 없음. 1.0 키보드 입력판 전환에 맞춰 손글씨 고유성 문구도 제거 |
| 감정 단정 | 3·8절 | '기뻐해요'·'행복해해요' 없음. '반겨요'만 — D-03 '돌아오면 반긴다' 정본 문장 |
| 위기·정신건강 소재 | 전체 | 위기 대응 기능은 6-2 '건강·의료 앱 여부' 메모(콘솔 답 근거)에만 있고 공개 문구 0 |
| 아동 대상 | 전체 | 아동 말 0, '만 14세 이상' 명시, 스크린샷 성인 손 |
| 타사 상표 | 4절 키워드 | 0(`calm` 뺌) |

- 남은 위험 [확인 필요]: ① 'answers with its body'·'receives its seal'의 영어 자연스러움(원어민 검수) ② 부제 '붓글씨'가 실물 붓 게임으로 읽힐 여지 — 1.0 키보드 입력판에서는 스크린샷 4번이 한 마디 입력 화면을 보여 줘 막는다(risk-check 4절 형식 B 주의와 같은 취지) ③ 처리방침 ko v3.2 1절은 '광고·추적·결제가 없습니다'로 이 문서·FACTS(D-05 범위)보다 강하다 — 처리방침 담당에게 넘김(이 작업에서 고치지 않음).
