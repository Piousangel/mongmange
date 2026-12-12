# 가상 펫·육성 앱의 '벌 없이 매일 돌아오게 하는' 설계와 성과 (조사일 2026-12-12)

> 범위: Finch, Tamagotchi(오리지널·Uni·Paradise), 네코아츠메 1·2, Pokémon Sleep, Tsuki, Pou, Forest, 한국 펫 앱, 참고 비교군으로 Duolingo 스트릭 실험.
> 조사 한계: 도구 호출 약 20회. Plant Nanny, Kinder World, Bird Buddy, Hamster Town/Life류는 출처를 찾지 못해 Gaps로 넘겼다. 모든 수치는 추정치인지 회사 공식 발표인지 함께 적었다.

## 1. 앱별 핵심 하루 루프와 다시 오게 만드는 힘

### Takeaway
상위 앱들은 공통으로 '앱을 닫아 둔 동안 무언가 일어나고, 다시 열면 결과를 확인하는' 구조로 돌아오게 만든다. 예로 Finch의 모험, 네코아츠메의 고양이 방문, Pokémon Sleep의 밤사이 수면 리서치가 있다. 세션은 짧고(5~10분 수준), 당기는 힘은 호기심(무엇이 왔나), 수집(도감·앨범), 관계(펫과의 대화)다. 몽망이의 '밤사이 꿈 카드'는 이 구조와 정확히 같다.

### Cited Findings
- **Finch**: 하루 루프는 '자기 돌봄 과제(기분 기록·저널·목표) 달성 → 에너지·옷·방 꾸미기 보상 → 펫 성장, 새 지역 해금, 모험 완료'다. 하루 과제 진행 바를 다 채우면 펫이 타이머로 도는 모험을 떠난다. 위젯은 '진행 중 → 완료' 상태를 보여 주고, 6시간 모험이 끝나면 펫과의 'Chat'이 열린다. 위젯은 펫이 낮에는 모험하고 밤에는 자는 '존재감'을 표현하고, 진화와 계절에 따라 모습이 바뀐다. 친구 방문은 무작위 서프라이즈일 뿐 핵심 루프에 들어가지 않는다. 글쓴이는 이를 "anti-nag" 접근이라 부른다 — [Deconstructor of Fun, "How Wellness App Finch Uses Gamified Widgets to Drive Retention"](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl) (날짜 표기는 "Mar 31", 연도는 본문에 없음)
- Finch는 영화 개봉 같은 현실의 시기에 맞춘 한정 모험을 연다. 예로 *Wicked: For Good* 개봉 때 *Wizard of Oz* 스토리를 냈다 — [Slate, 2026-09-06](https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html)
- **네코아츠메**: 마당에 먹이와 장난감을 두면 고양이가 왔다 간다. 고양이는 떠날 때 멸치(통화)를 남기고, 가끔 '보은품(mementos)'도 남긴다. 사진은 앨범에 모은다. 엔드게임은 없으며 먹이만 있으면 고양이는 계속 온다. 하루 암호를 입력하면 멸치를 주고, 5일분을 모으면 고급 캔을 준다 — [Wikipedia: Neko Atsume](https://en.wikipedia.org/wiki/Neko_Atsume)
- 고양이가 앱을 닫은 동안 오갔다 하는 구조다 — [Fanlore: Neko Atsume](https://fanlore.org/wiki/Neko_Atsume)
- 개발자 Yutaka Takazaki는 "아이도 실력이나 시간 없이 즐길 수 있게", "치트나 복잡함은 넣지 않겠다"고 말했다. 원래 '고양이 애호가가 바라보며 즐기는' 게임으로 만들었다 — [Wikipedia: Neko Atsume](https://en.wikipedia.org/wiki/Neko_Atsume)
- 목표치는 연 5만 다운로드 정도로 낮게 잡았고, 다른 프로젝트 사이사이에 만들었다(Weekly ASCII Plus 인터뷰 재인용) — [Nippon.com](https://nippon.com/en/nipponblog/m00083)
- **Pokémon Sleep**: 밤 수면을 측정하면 아침에 수면 점수와 'Snorlax 힘'을 곱한 Drowsy Power가 계산되고, 그 값으로 모이는 포켓몬과 희귀 잠자는 모습이 정해진다. Drowsy Power는 한 주 동안 쌓여 주 후반일수록 희귀 조우 확률이 오른다 — [Game8](https://game8.co/games/Pokemon-Sleep/archives/418682)
- 주간 리서치는 월요일 04:00에 초기화된다 — [Bulbapedia: Mission (Sleep)](https://bulbapedia.bulbagarden.net/wiki/Mission_(Sleep))
- 보름달 이벤트 배율은 월 x4, 화 x3처럼 주 초반일수록 높다. 축적 시간이 짧은 주 초반을 보정하려는 장치다 — [Game8](https://game8.co/games/Pokemon-Sleep/archives/418690); [TV Tropes: Pokémon Sleep](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/PokemonSleep)
- **Tsuki Adventure / Odyssey**: 리뷰어들은 "방치형의 정의"라 부르고, 당근 농장이 거의 알아서 돌아간다고 본다. 알림은 당근 수확 하나뿐이고 세션은 "길어야 5~10분"이라는 평이다. "며칠 하다 보니 자꾸 확인하고 싶어졌다"는 후기가 있고, 불만은 반복성과 콘텐츠 부족, 타이머 버그에 모인다 — [App Store: Tsuki Adventure 리뷰](https://apps.apple.com/us/app/id1436776211); [App Store: Tsuki's Odyssey](https://apps.apple.com/gb/app/tsukis-odyssey/id1564146071) (사용자 리뷰라 일화 수준)
- **Forest**: 집중 세션 동안 나무가 자라고, 중간에 앱을 나가면 나무가 시든다. 그룹 방에서는 한 명만 나가도 모두의 나무가 죽는다. 실제 나무 200만 그루 이상을 심었다고 밝힌다 — [App Store: Forest](https://apps.apple.com/au/app/forest-focus-for-productivity/id866450515); [Wikipedia: Forest](https://en.wikipedia.org/wiki/Forest_(application))
- **한국 시장 펫 앱**: 차별점은 AI 대화(리티, 펭구), 함께 키우기(펭구), 운동 연동(딴딴: 7000kcal마다 펫 성장), 먹이·날씨·시간에 따른 분기 성장(띠용띠용 동물 친구들, 평점 4.9/247건)이다 — [App Store KR: 리티](https://apps.apple.com/kr/app/id6743311040); [띠용띠용 동물 친구들](https://apps.apple.com/KR/app/id6476317381); [딴딴](https://apps.apple.com/us/app/id6736588896?l=ko); [펭구](https://apps.apple.com/us/app/id6462927800?l=ko) (스토어 소개문으로 성과 지표는 없음)

### Inferences
- 세 대표작(Finch 모험, 네코아츠메 방문, Pokémon Sleep 밤사이 리서치)은 모두 '부재 중에 일이 일어나고 돌아와서 확인'하는 약속형(appointment) 구조다. 몽망이의 '한 마디 → 밤 → 아침 꿈 카드'는 이 구조에 이미 들어맞는다. 차이를 만드는 것은 아침에 여는 순간의 '무엇이 나왔나' 호기심을 얼마나 키우느냐다.
- 네코아츠메의 '보은품'처럼 드물게 오는 보상이 '확인하러 가는' 동기를 만든다. 몽망이에서는 꿈 카드 안의 드문 변주(희귀 배경·소품)로 옮길 수 있다.
- Pokémon Sleep의 주간 축적 구조는 몽망이의 '7일마다 주간 그림'과 거의 같다. 다만 Sleep은 리셋 때 보상이 사라지는 손실 요소가 있으므로 몽망이는 축적만 가져오는 편이 원칙에 맞다.

### Gaps
- 앱별 실측 세션 길이와 하루 세션 수 통계는 찾지 못했다. Tsuki의 5~10분은 리뷰어 일화다.
- Finch의 이야기 공개 방식(편지·대화 콘텐츠 분량)을 다룬 1차 자료는 없었다.
- Plant Nanny, Kinder World, Bird Buddy, Hamster Town/Life류는 이번 조사에서 출처를 확보하지 못했다.

## 2. 빠진 날 처리: 벌 없는 설계 vs 벌 주는 설계, 무엇이 더 붙잡나

### Takeaway
업계 흐름은 분명히 '벌 없는 쪽'이다. Tamagotchi조차 2009년부터 '사망'을 '편지 남기고 떠남'으로 바꿨고, 2025년 Paradise는 "스트레스 받는 육아"를 걷어냈다는 평을 들었다. Finch는 벌 없이도 Duolingo보다 높은 D1/D7을 보인다는 추정이 있다. 다만 Finch도 스트릭을 유지하고, 돈이 드는 스트릭 복구(Rainbow Stones)가 있다. "놓치면 아프다"를 완전히 버린 사례는 네코아츠메가 가장 가깝다.

### Cited Findings
- **Finch**: 목표를 못 채우거나 오래 떠나 있어도 격려만 보내는 "no-punishment philosophy"를 쓴다. 기자는 이를 "gentle parenting"에 빗댔다 — [Slate, 2026-09-06](https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html)
- 그러나 Finch에도 스트릭이 있다. 앱을 연 날을 세고, Rainbow Stones로 끊긴 스트릭을 복구할 수 있으며, Pause Mode로 스트릭을 얼릴 수 있다 — [Finch Help Center: Understanding Streaks](https://help.finchcare.com/hc/en-us/articles/37780736136205-Understanding-Streaks) (직접 열람은 403으로 실패해 검색 요약을 인용)
- Finch의 아침 체크인은 "스트릭 유지"를 내세운다 — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl)
- **Finch의 역효과 사례**: Slate 기자는 약 6주 차에 '새가 너를 그리워한다'는 알림을 받고 앱을 지웠다. 다른 사용자는 4개월쯤 "매일 기록하는 게 일이 됐다"며 그만뒀다. 기자는 쇼핑·친구 방문·퀘스트 알림 때문에 "새가 실제 반려동물보다 손이 더 간다"고 느꼈다 — [Slate](https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html)
- **Tamagotchi 사망과 죄책감**: 초기 일본 모델은 방치하면 유령과 묘비를 보여 줬다. 영국에서는 펫 묘지가 아이들이 방치해 죽은 다마고치용 구역을 따로 두었다. "죽음에 대한 책임감은 장난감 역사상 가장 이상한 특성"이라는 평도 있다 — [Vice, "The Tamagotchi Cemetery"](https://vice.com/en/article/the-tamagotchi-cemetery)
- 방치 뒤 "짓누르는 죄책감"을 회고한 에세이가 있고, 일부 아이들이 극심한 죄책감을 겪었을 수 있다는 평가도 있다 — [Unwinnable](https://unwinnable.com/?p=95803); [TES archive, "Dead Tamagotchi"](https://www.tes.com/magazine/archive/dead-tamagotchi)
- 학술 쪽에서는 Block & Lemish(1999) "Disposable Love: The Rise and Fall of a Virtual Pet"(*New Media & Society*)이 반복 인용된다. 내용은 직접 확인하지 못했다 — [The Tamagotchi Project bibliography](https://cctp506m.github.io/tamagotchi/bibliography)
- **Tamagotchi의 완화 흐름**: 2009년 Tamagotchi iD부터 방치하면 유령 대신 작별 편지를 남기고 '가출'하도록 바뀌었다 — [TV Tropes: Tamagotchi](https://www.tvtropes.org/pmwiki/pmwiki.php/Toys/Tamagotchi)
- Uni는 매칭(결혼) 기능 덕에 "외로운 죽음에 대한 두려움 없이" 대를 이을 수 있다는 리뷰가 있다 — [GamesHub](https://www.gameshub.com/?p=2623376)
- 2025년 Tamagotchi Paradise에는 "스트레스 받는 가상 펫 육아를 자연과 평온으로 바꿨다"는 리뷰가 붙었다 — [Engadget](https://www.engadget.com/gaming/tamagotchi-paradise-trades-stressful-virtual-pet-parenting-for-nature-and-tranquility-130049511.html) (제목 기준 인용, 본문 미열람)
- 같은 Paradise의 예약 판매량은 Uni의 400% 이상이었다(Bandai 2025-07 보도자료 재인용) — [gamebiz.jp](https://gamebiz.jp/news/411504); [Oricon](https://us.oricon-group.com/news/5941/)
- **Forest**는 반대로 '나가면 나무가 죽는' 손실을 핵심 동기로 쓴다. 다만 목적이 매일 귀환이 아니라 세션 중 집중이다 — [App Store: Forest](https://apps.apple.com/au/app/forest-focus-for-productivity/id866450515)
- **비교군 Duolingo(스트릭 압박 완화 실험)**: 하루 목표와 스트릭을 분리하자(스트릭 유지 문턱 낮춤) D14 리텐션이 +3.3%, DAU가 +1%, 20일 뒤 스트릭 보유 학습자가 +10.5%(신규 +19%, 모두 상대 변화) 늘었다. 7일 이상 스트릭 보유자는 40% 넘게 늘었다 — [Duolingo Blog, "Improving the streak"](https://blog.duolingo.com/improving-the-streak)
- Streak Freeze가 이탈을 21% 줄였다는 주장은 출처 불명의 포트폴리오 글이라 검증되지 않았다 — [jiwonvyoo portfolio](https://jiwonvyoo.github.io/portfolio/case/duolingo/duo.html)

### Inferences
- '벌 vs 비벌'을 직접 A/B로 비교한 공개 데이터는 없다. 다만 다음 세 가지가 같은 방향을 가리킨다.
  - Duolingo는 '유지 문턱 낮추기'로 리텐션을 올렸다.
  - Tamagotchi는 30년 동안 사망을 계속 완화했고, 가장 완화된 Paradise가 가장 강한 예약 성적을 냈다.
  - Finch는 벌 없이 높은 D1/D7을 보인다.
- Finch 이탈 사례가 주는 교훈이 있다. 펫이 슬퍼하거나 그리워한다는 알림은 벌이 없어도 죄책감을 만든다. 몽망이 원칙(죄책감 없음)대로라면 '몽망이가 기다려요'류 문구도 피해야 한다.
- 네코아츠메식 부재 처리가 몽망이에 가장 맞는다. 안 와도 상태는 그대로이고, 오면 그동안 쌓인 작은 흔적을 볼 수 있다.

### Gaps
- 벌 없는 설계와 벌 주는 설계의 리텐션을 직접 비교한 실험이나 공개 수치는 찾지 못했다.
- Tamagotchi Uni의 케어 미스와 사망 규칙의 공식 설명은 찾지 못했다(Reddit 질문 수준).
- Block & Lemish 논문의 실제 결론은 확인하지 못했다.

## 3. 장기 아크: 메인 기간 이후, 7·14·30일 이탈 방지

### Takeaway
장기 유지 장치는 다음 다섯 가지다. 수집 완성(네코아츠메 도감·보은품), 주 단위 리듬(Pokémon Sleep 월요일 리셋, 주말 축적), 현실 달력 이벤트(Finch 개봉 연계, Sleep 기념일·연말 이벤트), 세대 잇기(Tamagotchi 매칭), 끝없는 수집이다. 반대로 엔드게임이 없는 방치형은 반복성 불만으로 빠진다(Tsuki 리뷰). 몽망이는 28밤이라는 '끝'이 있으므로 그다음 경험을 설계하는 것이 핵심이다.

### Cited Findings
- 네코아츠메에는 엔드게임이 없고 먹이만 두면 고양이가 계속 온다. 원작은 2024년 말 이후 업데이트가 없고, 10주년에 맞춰 2024-10에 후속작 *Neko Atsume 2*를 냈다 — [Wikipedia](https://en.wikipedia.org/wiki/Neko_Atsume); [Siliconera](https://www.siliconera.com/neko-atsume-2-will-come-out-on-first-games-10th-anniversary/)
- Tamagotchi는 돌봄 품질에 따라 성체 결과가 갈리고(잘 돌보면 더 똑똑하고 행복한 성체), 결혼과 다음 세대로 이어진다 — [Wikipedia: Mametchi](https://wikipedia.com/wiki/Mametchi); [GamesHub](https://www.gameshub.com/?p=2623376)
- Pokémon Sleep은 주간 리셋, 시즌·타입 주간 이벤트, 기념일 이벤트, 다운로드 마일스톤 선물(2000만 돌파 때 전원에게 아이템 지급)로 리듬을 만든다 — [Pokémon Press Release, 2024-07-10](https://press.pokemon.com/en/Pokemon-Sleep-Celebrates-One-Year-Anniversary-and-Twenty-Million-Downl); [Bulbapedia: 이벤트 목록](https://bulbapedia.bulbagarden.net/wiki/List_of_events_in_Pok%C3%A9mon_Sleep)
- Pokémon Sleep의 3년 차 월 최고 매출은 2025-12(약 $6.7M)와 2026-06(약 $6.6M)이었다. 하루 최고는 2026-06-09의 $543K였다. 이벤트·시즌 피크가 매출을 끌어올린다 — [PocketGamer.biz, 2026-07](https://www.pocketgamer.biz/pokmon-sleep-surpasses-230m-in-three-years/)
- Finch는 펫 진화, 새 지역 해금, 계절별 위젯 변화로 장기 변화를 준다 — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl)
- Finch 이탈 시점의 일화로는 약 6주(기자), 약 4개월(사용자 Maya)이 있다. 1년 넘게 쓰는 사용자(Georgia)도 있었다 — [Slate](https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html)
- Tsuki 계열 불만은 "반복적이다", "새 지역·상호작용이 더 필요하다"는 콘텐츠 부족에 모인다 — [App Store: Tsuki Adventure](https://apps.apple.com/us/app/id1436776211)

### Inferences
- 몽망이의 7일 주간 그림은 D7 지점에 '첫 완성 보상'을 놓는 셈이라 좋은 배치다. D14와 D21에도 같은 크기의 '완성' 순간이 있어 14일 이탈 구간을 덮는다.
- 28밤 이후가 가장 큰 공백이다. Tamagotchi처럼 다음 세대로 잇거나, 네코아츠메처럼 다음 계절판으로 다시 시작하게 하는 장치가 필요하다. 다만 몸의 모양과 크기가 변하지 않는다는 원칙 아래에서는 '진화'가 아니라 '배경, 계절, 두루마리 권수'로 변화를 줘야 한다.
- Finch와 Pokémon Sleep 모두 현실 달력(계절·명절·기념일)으로 리듬을 만든다. 2027-01-12 출시라면 첫 28밤 안에 설날(2027-02-06 전후)이 들어올 가능성이 높다(날짜는 별도 확인 필요).

### Gaps
- 앱별 D30 리텐션 공식 수치는 찾지 못했다.
- Finch '성인기(adulthood)' 이후 콘텐츠의 공식 설명은 확보하지 못했다.

## 4. 공개된 성과 지표 (리텐션·다운로드·매출·순위)

### Takeaway
리텐션 수치가 공개된 것은 Finch(Sensor Tower 추정 D1 54% / D7 37%)뿐이다. 나머지는 다운로드와 매출만 확인된다. 대표 수치는 Pokémon Sleep 3000만 DL과 누적 $234.9M, 네코아츠메 시리즈 3300만 DL+, Tamagotchi 누적 1억 개 출하, Pou 안드로이드 5억 DL+다.

### Cited Findings
| 앱 | 지표 | 값 | 시점·출처 |
|---|---|---|---|
| Finch | MAU | 약 1000만 (추정) | [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl), Sensor Tower Sam Aune 제공 |
| Finch | D1 / D7 | 54% / 37% (비교: Duolingo 51/35, Royal Match 40/25) | 같은 글 (연도 미표기) |
| Finch | D1 | 약 60% | [Monterail](https://www.monterail.com/blog/how-to-make-your-app-attract-users-every-day) (2차 인용, 원출처 불명) |
| Finch | 월 매출, 월 DL | 약 $1M, 약 60만 (모델 추정) | [Adapty paywall library](https://adapty.io/paywall-library/finch/) |
| Finch | 90일 DL | 234만 | [FoxData](https://foxdata.com/en/blogs/finch-as-app-store-editors-choice-a-self-care-companion/) |
| Finch | 가격 | Plus $9.99/월, $69.99/년 | [Slate, 2026-09](https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html) |
| Finch | 창업 | 2021-05, Nino Aquinas·Stephanie Yuan | [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl); [Tracxn](https://tracxn.com/d/companies/finch/__99z2MJO89MAslUr0tpn8B2DTu6Z1evn8ivWQ1RpCRpc) |
| Pokémon Sleep | DL | 2000만 (2024-07, 공식) → 3000만 (2026-04) | [Pokémon Press](https://press.pokemon.com/en/Pokemon-Sleep-Celebrates-One-Year-Anniversary-and-Twenty-Million-Downl); [Wikipedia](https://en.wikipedia.org/wiki/Pok%C3%A9mon_Sleep) |
| Pokémon Sleep | 매출 | 누적 $234.9M (3주년). 1년 차 약 $100M, 3년 차 $68.2M(전년 대비 -3.2%, AppMagic). 월평균 약 $5.7M | [PocketGamer.biz, 2026-07](https://www.pocketgamer.biz/pokmon-sleep-surpasses-230m-in-three-years/) |
| Pokémon Sleep | 시장 구성 | 2023-07~2024-07에 일본이 DL의 약 37%, 매출의 약 70%. 일본 평균 MAU 약 100만 (Sensor Tower) | [Famitsu](https://www.famitsu.com/article/202409/16512); [Dengeki Online](https://dengekionline.com/article/202409/16497) |
| 네코아츠메 | DL | 400만 (2015-05) → 1000만 (2015-12-04). 시리즈 3300만+ (App Store 표기). Meta 블로그는 3000만 | [Wikipedia](https://en.wikipedia.org/wiki/Neko_Atsume); [App Store: Neko Atsume 2](https://apps.apple.com/us/app/neko-atsume-2/id6499131935); [Meta blog](https://www.meta.com/blog/neko-atsume-interview/) |
| 네코아츠메 | 수상 | CEDEC Awards 게임 디자인상 (2015-08-20) | [Wikipedia](https://en.wikipedia.org/wiki/Neko_Atsume) |
| Tamagotchi | 누적 출하 | 1억 개 (2025-07 말 기준, 해외 51%). 30주년은 2026-11 | [Bandai Namco IR newsletter 82](https://www.bandainamco.co.jp/en/ir/library/newsletter82_special.html); [gamebiz.jp](https://gamebiz.jp/news/411504) |
| Tamagotchi Paradise | 예약 | Uni 대비 400% 이상 (2025-07-12 발매) | [gamebiz.jp](https://gamebiz.jp/news/411504) |
| Pou | DL | 안드로이드 5억+ (2017-05), 100M+ (2013-12) | [Android Police](https://www.androidpolice.com/2017/05/15/pou-lebanese-developed-tamagotchi-like-game-reaches-500-million-downloads-play-store/); [Wikipedia: Pou](https://en.wikipedia.org/wiki/Pou_(video_game)) |
| Forest | 실제 식재 | 200만 그루+ | [Wikipedia: Forest](https://en.wikipedia.org/wiki/Forest_(application)) |

### Inferences
- Finch의 D1 54% / D7 37%가 몽망이의 현실적 상한 벤치마크다(웰니스 펫 + 하루 과제 + 벌 없음). 다만 연도 미표기 3자 추정이므로 '목표 범위' 정도로만 쓴다.
- Pokémon Sleep 매출이 일본에 크게 쏠린 것(70%)은 동아시아 시장에서 '잠·밤·아침 확인' 루프가 강하다는 신호다. 한국 시장 수치는 확인하지 못했다.

### Gaps
- Finch의 D30, 공식 매출, 한국 다운로드는 찾지 못했다.
- Pokémon Sleep, 네코아츠메 2, Tamagotchi Uni의 리텐션 공개 수치가 없다.
- Tsuki, Plant Nanny, Kinder World, Hamster류의 다운로드·매출 1차 자료를 찾지 못했다.
- 한국 매체(인벤, 게임메카, 디스이즈게임)의 펫 앱 반응 기사는 이번 검색에 걸리지 않았다.

## 5. 몽망이 적용 제안

### Takeaway
몽망이는 이미 '부재 중 생성 → 아침 확인' 구조이므로 새 시스템보다 다음 네 가지가 효과적이다. ① 아침 공개의 호기심 키우기 ② 7·14·21·28 완성 리듬 강화 ③ 그리움이나 죄책감 문구 제거 ④ 28밤 이후 다음 권으로 잇기. 아래 태그는 출시 범위 기준이다.

### Cited Findings (근거 매핑)
- 부재 중 진행과 확인 구조: Finch 모험 위젯, 네코아츠메 방문 — [DoF](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl); [Fanlore](https://fanlore.org/wiki/Neko_Atsume)
- 주 단위 축적과 주 초반 보정: Pokémon Sleep — [Game8](https://game8.co/games/Pokemon-Sleep/archives/418682); [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/PokemonSleep)
- 유지 문턱 낮추기의 효과: Duolingo D14 +3.3% — [Duolingo Blog](https://blog.duolingo.com/improving-the-streak)
- 그리움 알림 때문에 앱을 지운 사례: [Slate](https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html)

### Inferences (제안 목록)
1. **아침 공개 연출 '봉투 열기' 1탭** [1.0 안 가능: 소규모 JS/콘텐츠]: 꿈 카드를 바로 보여 주지 말고, 한지 봉투나 먹물 번짐이 걷히는 1~2초 연출 뒤에 공개한다. 네코아츠메와 Finch의 '확인하러 오는' 순간을 의례로 만드는 장치다.
2. **드문 변주(희귀 꿈) 확률 콘텐츠** [1.0 안 가능: 소규모 JS/콘텐츠]: 꿈 카드 배경이나 낙관을 낮은 확률로 특별판(달밤, 눈, 금박)으로 낸다. 네코아츠메 보은품처럼 '오늘은 뭐가 나올까' 기대를 만든다. 확률은 비공개로 하고 보상 경쟁은 넣지 않는다.
3. **주 후반 꿈이 점점 풍성해지는 축적 표현** [1.0 안 가능: 소규모 JS/콘텐츠]: Pokémon Sleep의 Drowsy Power처럼 한 주 안에서 꿈 카드의 여백 소품이나 먹 농도가 조금씩 늘다가 7일째 주간 그림으로 모인다. 빠진 날은 줄이지 않고 그대로 유지한다(손실 없음). 몸 크기와 모양은 건드리지 않는다.
4. **빠진 날은 '몽망이 혼자 꾼 꿈' 빈 카드로 채우기** [1.0 안 가능: 소규모 JS/콘텐츠]: 네코아츠메의 '없을 때도 세계는 돌아간다' 패턴이다. 빠진 밤에는 한 마디 없이 몽망이만 있는 담백한 카드를 남겨 28칸 두루마리에 구멍이 생기지 않게 한다. "놓쳤어요" 표기는 넣지 않는다.
5. **알림 문구 원칙: 펫의 결핍 표현 금지** [1.0 안 가능: 소규모 JS/콘텐츠]: Finch 이탈 사례의 교훈이다. "몽망이가 기다려요/보고 싶어해요"는 쓰지 않고 "어젯밤 꿈이 도착했어요"처럼 결과만 알린다. 알림은 하루 1회(아침), 끄기 쉽게 둔다.
6. **스트릭 숫자 대신 '모인 밤 수'만 표시** [1.0 안 가능: 소규모 JS/콘텐츠]: Duolingo조차 유지 문턱을 낮춰 리텐션을 올렸다. 연속일 수가 아니라 누적 '함께한 밤 N/28'만 보여 주고, 끊겨도 숫자가 줄지 않게 한다.
7. **D7 주간 그림 전날의 예고** [1.0 안 가능: 소규모 JS/콘텐츠]: 6일째 꿈 카드 끝에 "내일 아침, 한 주의 그림이 펼쳐져요" 한 줄을 넣는다. 약속형 귀환 동기다(Finch 모험 '진행 중' 상태와 같은 역할).
8. **현실 달력 꿈** [1.0 안 가능: 콘텐츠] / [본격 이벤트는 1.0 밖: 01-26/02 OTA 이후]: 출시 첫 28밤 안에 설날이 들어오면 설 전용 꿈 소품을 콘텐츠로 미리 넣는다(날짜 고정 분기 정도). 시즌 이벤트 체계는 OTA 이후로 미룬다. 근거는 Finch 개봉 연계와 Pokémon Sleep 연말·기념일 피크다.
9. **슬픈 날 모드의 '한 마디 생략 허용'** [1.0 안 가능: 소규모 JS/콘텐츠]: Finch Pause Mode의 변형이다. 한 마디 없이 "오늘은 그냥 곁에 있을게" 선택만으로 밤을 넘기고, 카드는 조용한 톤으로 낸다.
10. **홈 화면 위젯 '몽망이가 지금 꿈꾸는 중'** [1.0 밖: 01-26/02 OTA 이후]: Finch 위젯 '존재감' 패턴이다. 밤에는 자는 중, 아침에는 꿈 도착 상태를 보여 준다. 네이티브 위젯 작업이 필요해 OTA로는 안 될 수 있다(스토어 빌드 필요 여부 확인).
11. **28밤 이후 '두 번째 두루마리' 이어 쓰기** [1.0 밖: 01-26/02 OTA 이후]: Tamagotchi 세대 잇기와 네코아츠메 2의 '새 판'을 결합한다. 같은 몽망이(몸 불변)로 계절이나 배경 테마가 다른 다음 권을 시작하고, 첫 두루마리는 서재에 보관한다. 1.0에서는 28밤 완료 화면에 "다음 두루마리는 곧" 예고 문구만 둔다[1.0 안 가능].
12. **보은품식 '꿈 조각' 수집 도감** [1.0 밖: 01-26/02 OTA 이후]: 사용자 한 마디에서 나온 소품들을 도감 형태로 모아 보게 한다. 네코아츠메 앨범과 보은품 패턴이다. 경쟁이나 완성률 압박 없이 '모인 것'만 보여 준다.

### 함정 (피할 것)
- 손실 기반 동기(Forest 나무 죽음, Pokémon Sleep 미수령 보상 소멸, Finch 유료 스트릭 복구)는 몽망이 원칙과 충돌한다.
- 알림과 퀘스트가 늘면 "펫이 실제 반려동물보다 손이 간다"는 피로가 생긴다(Slate).
- 엔드게임이 없는 방치형은 반복성 불만으로 빠진다(Tsuki 리뷰). 28밤 이후 계획이 없으면 '완주 = 이탈'이 될 위험이 크다.
- 통화가 두 종류 이상이면 신규 사용자가 혼란을 겪는다(Finch 에너지와 Rainbow Stones 혼동 리뷰 — [search summary of App Store reviews](https://apps.apple.com/app/1528595748)).

### Gaps
- 위 제안의 리텐션 효과는 몽망이에서 직접 검증된 것이 아니다. 소프트 런칭 때 D1/D7/D14/D28 코호트로 확인해야 한다.
- 위젯이 OTA로 배포 가능한지는 빌드 구조를 확인해야 한다.
- 2027 설날 날짜는 별도 확인이 필요하다.
