# K1 ko 첫 묶음 — 사람 검수 안내 (2026-12-18)

- 무엇: `ko-sample.json`의 **ko.0334~ko.0644, 표제어 311개·표면형 726개**. 팀 에이전트(`claude-opus-5-5`, `llm-expansion.md` 프롬프트 A 역할)가 쓴 **초안이고, 사람 검수 전**이다. PM 결정 12-18: 외부 API 대신 팀 에이전트가 초안을 쓴다(런타임 호출 0, 결과는 파일로 고정, 사람 검수 전 상태 표시 — D-02 '제작 도구' 줄과 같다).
- 거르는 법: `source == "llm"`이고 `review.notes`에 `batch k1-ko-b1`이 있는 항목. 확신이 낮은 39개는 notes에 `확신 낮음(low) · 대안 <결 id>`가 붙어 있다.
- 검수 기준: `llm-expansion.md` 5절(두 사람이 따로 매겨 같으면 `agreed`, 다르면 `disputed`).
- 결 배분: 결마다 12~13개가 되게 채웠다. 지침(`low.in.weary`, 19개)에는 더하지 않았다.

## 0. 교차 판정 결과 (12-18 01시, 다른 모델 눈가림)

- 방법: 표제어마다 표면형 **하나만** 무작위로 골라 섞은 311개와 말결 목록(`senses.json`)만 `claude-sonnet-5-5` 에이전트에게 주었다. 사전·정답표·notes는 보이지 않았다(`llm-expansion.md` 프롬프트 B 역할). 정답표는 PM만 가졌다.
- 결과: **결 정확 일치 290/311 = 93.2%**(목표 80%), 판정자 대안까지 294/311 = 94.5%, 같은 가족 94.5%. 위기 판정 0(새 항목에 위기로 읽힌 말 없음).
- 아래 21개는 사람 검수에서 **가장 먼저** 본다(1절 목록보다 앞). 판정자가 확신(high)을 두고도 다르게 본 5개를 맨 위에 두었다. `데이트`·`소개팅`은 초안이 애도 판정(kin) 때문에 일부러 설렘으로 보낸 항목이라, 사람이 기준을 정해야 한다.

| id | 표제어 (판정자가 본 표면형) | 초안 결 | 판정자 결 | 비고 |
|---|---|---|---|---|
| ko.0345 | 데이트 (`데이트해`) | `bright.in.flutter` | `kin.in.beloved` | 판정자 확신 high |
| ko.0422 | 성질나 (`성질나네`) | `spiky.out.angry` | `spiky.out.irritated` | 판정자 확신 high |
| ko.0444 | 골치 (`골아파`) | `spiky.in.stuffy` | `low.in.weary` | 판정자 확신 high |
| ko.0413 | 다나았어 (`다나음`) | `warm.out.relief` | `x.unknown` | 판정자 확신 high |
| ko.0346 | 소개팅 (`소개팅`) | `bright.in.flutter` | `kin.in.beloved` | 판정자 확신 high |
| ko.0629 | 덕질 (`덕후`) | `days.out.play` | `kin.in.beloved` | 대안으로 일치 |
| ko.0406 | 복받으세요 (`복받을거야`) | `warm.out.thanks` | `bright.in.joy` | 판정자 확신 low |
| ko.0397 | 힘내 (`힘내자`) | `warm.out.tender` | `bright.out.glee` | 판정자 확신 low |
| ko.0466 | 싸웠어 (`싸움`) | `low.out.hurt` | `spiky.out.angry` | 판정자 확신 low |
| ko.0335 | 흐뭇 (`흐뭇해`) | `bright.in.joy` | `bright.in.pride` | 판정자 확신 low |
| ko.0623 | 수영 (`수영장`) | `days.out.play` | `nature.out.sea` | 대안으로 일치 |
| ko.0435 | 심란 (`심란`) | `spiky.in.worry` | `spiky.in.stuffy` | 대안으로 일치 |
| ko.0374 | 안부 (`안부`) | `bright.out.welcome` | `low.out.longing` | 판정자 확신 low |
| ko.0361 | 결혼 (`결혼식`) | `bright.out.glee` | `kin.in.beloved` | 판정자 확신 low |
| ko.0441 | 망했다 (`폭망`) | `spiky.in.stuffy` | `low.in.sad` | 판정자 확신 low |
| ko.0447 | 헉 (`헐`) | `spiky.in.scared` | `x.unknown` | 판정자 확신 low |
| ko.0458 | 집에가고싶어 (`집가고싶다`) | `low.out.longing` | `home.out.house` | 판정자 확신 low |
| ko.0398 | 화이팅 (`화이팅`) | `warm.out.tender` | `bright.out.glee` | 판정자 확신 low |
| ko.0641 | 동물원 (`수족관`) | `days.out.outing` | `kin.out.wing` | 판정자 확신 low |
| ko.0340 | 상쾌 (`상쾌해`) | `bright.in.joy` | `warm.out.relief` | 대안으로 일치 |
| ko.0336 | 만족 (`만족함`) | `bright.in.joy` | `bright.in.pride` | 판정자 확신 low |

- 판정자가 말한 결 정의가 애매한 쌍: 슬픔↔서운(울컥·실망·혼났어), 외로움↔그리움↔심심(허전·공허·어릴적·혼밥), 고요↔안도↔뿌듯(후련·개운·흐뭇), 답답↔걱정↔짜증(심란·멘붕·차막힘), 억울↔짜증↔화(어이없다·분함), 가족 걸침(명절·결혼식·남편), 바다↔날개(거북이·수족관), 마실 것↔단것(버블티·핫초코), 일↔집↔놀이(청소·현장학습·수영장). 다음 묶음 전에 PL-2가 `heart-grain-48.md` 정의에 경계 예를 한 줄씩 더하면 갈림이 준다.

## 1. 먼저 볼 애매한 항목 (결이 두 갈래)

kin 다섯 결(`kin.in.family`·`friend`·`beloved`·`kin.out.furry`·`baby`)은 애도 판정(`GRIEF_SENSES`)에 들어가고, low 다섯 결은 넓은 그물(곁으로 와서 붙어 앉기)을 탄다. 그래서 이 결들이 걸린 갈래를 앞에 두었다.

| # | id | 표제어 (표면형 예) | 지금 결 | 대안 | 볼 점 |
|---|---|---|---|---|---|
| 1 | ko.0361 | 결혼 (결혼식) | `bright.out.glee` | `kin.in.beloved` | 행사 말이라 신남에 뒀다. beloved로 옮기면 그날 카드가 애도 판정을 받는다 |
| 2 | ko.0629 | 덕질 (덕후) | `days.out.play` | `kin.in.beloved` | 최애를 좋아하는 활동. 1번과 같은 까닭으로 놀이에 뒀다 |
| 3 | ko.0345·0346 | 데이트·소개팅 | `bright.in.flutter` | `kin.in.beloved` | 기다리는 일이라 설렘에 뒀다. 1번과 같은 갈래 |
| 4 | ko.0579 | 남편 (아내, 와이프) | `kin.in.beloved` | `kin.in.family` | 배우자는 애인 쪽인가 가족 쪽인가. 둘 다 애도 판정 안이다 |
| 5 | ko.0600 | 막내 (막둥이) | `kin.out.baby` | `kin.in.family` | 둘 다 애도 판정 안. 몸짓만 다르다 |
| 6 | ko.0570 | 선배 (후배) | `kin.in.friend` | `days.in.work` | 사람 말이라 친구에 뒀다(애도 판정 안) |
| 7 | ko.0458 | 집에가고싶어 (집가고싶다) | `low.out.longing` | `home.out.house` | 학교·일터에서 흔한 말. 그리움(넓은 그물)으로 받는 것이 맞는지. 지침으로 볼 수도 있다 |
| 8 | ko.0474 | 공허 (공허해) | `low.out.lonely` | `low.in.sad` | 둘 다 넓은 그물. 위기 대조에는 걸리지 않지만 무망감과 가까운 말이라 **K3(위기 전문가) 확인 권장** |
| 9 | ko.0472 | 혼밥 (혼밥중) | `low.out.lonely` | `home.in.meal` | 생활 말로 흔하다. 외로움이면 넓은 그물을 탄다 |
| 10 | ko.0475 | 솔로 (모태솔로) | `low.out.lonely` | `kin.in.beloved` | 농담으로 많이 쓴다. 외로움이면 넓은 그물을 탄다 |
| 11 | ko.0480 | 울컥 (울컥해) | `low.in.sad` | `spiky.out.angry` | 눈물이 치밀 때와 화가 치밀 때 둘 다 쓴다 |
| 12 | ko.0367 | 웃프다 (웃퍼) | `bright.out.laugh` | `low.in.sad` | 웃기면서 슬프다 |
| 13 | ko.0465·0466 | 혼났어·싸웠어 | `low.out.hurt` | `spiky.out.wronged`·`spiky.out.angry` | 서운(넓은 그물)과 억울·화 중 어느 쪽인가 |
| 14 | ko.0441 | 망했다 (망했어, 폭망) | `spiky.in.stuffy` | `low.in.sad` | 답답인가 슬픔인가 |
| 15 | ko.0442 | 멘붕 (멘탈붕괴) | `spiky.in.stuffy` | `spiky.in.worry` | |
| 16 | ko.0416·0431 | 어이없어·말도안돼 | 짜증·억울 | 서로 반대 | 두 말을 같은 결로 맞출지 |
| 17 | ko.0447 | 헉 (허걱, 헐) | `spiky.in.scared` | `spiky.out.irritated` | '헐'은 어이없음에 가깝다. 떼어 낼지 |
| 18 | ko.0450 | 벌레 (바퀴벌레, 거미) | `spiky.in.scared` | `kin.out.wing` | 한 마디로는 무서움·싫음이 흔하다고 봤다 |
| 19 | ko.0355 | 꺄 (꺄아, 꺅) | `bright.out.glee` | `spiky.in.scared` | '꺅'은 비명으로도 쓴다 |
| 20 | ko.0380 | 따뜻해 (따뜻하다) | `warm.in.still` | `warm.out.tender` | 날씨 뜻(하늘)도 있다 |
| 21 | ko.0397·0398 | 힘내·화이팅 | `warm.out.tender` | `bright.in.pride`·`bright.out.glee` | 남에게 건네면 다정, 스스로에게 쓰면 신남 |
| 22 | ko.0337 | 감동 (감동이야) | `bright.in.joy` | `warm.out.thanks` | |
| 23 | ko.0554 | 택배 (택배왔다) | `home.out.thing` | `bright.in.flutter` | |
| 24 | ko.0549 | 방콕 (방콕중) | `home.out.house` | `warm.in.languid` | `homonym` — 도시 이름과 겹친다 |

나머지 확신 낮음 항목(상쾌·개운·그저그래·태풍·흐림·깜깜해·눈싸움·썰매·물놀이·첫사랑·휴가)과 `homonym` 항목(분하다·훌쩍·이사)은 notes·note에 대안과 까닭이 있다.

## 2. 일부러 넣지 않은 말

| 말 | 까닭 |
|---|---|
| 위기·곁 대답(`x.stay`) 새 항목, `crisis_*` 표지 | K3(전문가 검수) 몫 |
| 배고픔 말(출출해 등) | `hunger` 표지 항목이 시험(`v3-lexicon` 배고픔 표지)으로 고정돼 있다. 표지 없이 넣으면 기쁨 호가 붙는다(QA-3 R4-3). 다음 묶음에서 시험과 함께 |
| 섭식 행동·몸·체중 말(V26 영역), 돼지 | V26 갈래 A·B와 겹친다 |
| 장난침 | 위기 대조가 soft로 잡는다(오탐). 표면형에서 뺐고 `장난`·`장난이야`만 넣었다 |
| 개강 | README 경계 시범('개강' → 모르는 말)을 지키려고. `개학`(ko.0608)은 넣었다 |
| 집밥·밥집·빵집·맛집·치킨집 | README 4절 13번 합성 분할 시험 표본 |
| 이별·작별·잘 가 류, 화장(火葬과 겹침) | 위기 범주(작별)·죽음과 가까운 말 |
| 새끼, 원숭이 | 욕·비하로 쓰이는 말(`새끼`는 작가 + QA-3이 정한다) |
| 은혜·소라 등 사람 이름으로 흔한 말, 브랜드(레고·에어팟·야쿠르트 등) | 규칙 |

## 3. 관찰 (이 묶음과 무관, 기록만)

- 기존 항목에 강조 접두 `진짜`를 붙인 `진짜사랑해`·`진짜살았다`가 위기 strong으로 잡힌다(main에서도 같다). 시험은 `완전`·`조금`만 보므로 드러나지 않았다. 오탐이고 놓침 0 원칙과 충돌하지 않으니 기록만 한다(5절 '오탐은 기록만').
- `새해`는 전에 어미 벗기기('해')로 `새`(날개·지느러미)로 읽혔다. 이번에 때(`days.in.time`)로 바로잡혔다.
