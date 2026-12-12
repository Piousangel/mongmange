# 첫 5분·첫 세션·첫 3일 경험과 애착 설계 (코지·힐링·컴패니언 앱/게임 벤치마크)

조사일: 2026-12-12. 대상: 몽망이 키우기(2027-01-12 한국 소프트런치). 웹 검색 16회. 1차 출처(First Round, Lenny's, Apple 개발자 문서, Norton et al. 논문)를 우선하고, 벤더 블로그·추정치는 그렇다고 적었다.
범위 한계: 요청 앱 18개 중 실제 출처를 확보한 것은 Finch, Duolingo, Pokémon Sleep, Sky, Neko Atsume, Kind Words, Headspace다. Spiritfarer, Unpacking, Alto's Odyssey, Monument Valley, Gris, Florence, A Short Hike, Tamagotchi Uni, Animal Crossing Pocket Camp/Complete, Calm, BeReal은 이번 회차에 출처를 찾지 못했다. 이 앱들에 대한 서술은 출처 없는 일반 지식이므로 Inferences에만 "미검증"으로 적었다.

## 1. 첫 기쁨까지의 시간: 처음 30초·2분·5분에 무슨 일이 일어나고, 텍스트·튜토리얼·권한 요청은 언제 나오나

### Takeaway
잘 만든 앱은 첫 화면에서 설명 대신 행동과 감각을 먼저 준다(Sky는 2분 안에 "날기", Finch는 알 고르기 → 부화 → 이름). 설명과 질문은 그 뒤로 미룬다. Finch처럼 온보딩이 40단계를 넘는 앱도 앞부분은 애착 행동(부화·이름·성격)으로 채우고, 목표 설문은 뒤로 보낸다.

### Cited Findings
- Finch 온보딩 화면 순서: 스플래시 → 펫 알 고르기(금 간 연두색 알) → 방사형 햇살 축하 화면 → 갓 부화한 "birb"의 대명사 선택 → 이름 짓기 → 성격 특성 고르기 → 펫(예: Piper)이 대화체로 사용자 이름을 물어봄 — [ScreensDesign: Finch onboarding](https://screensdesign.com/articles/finch-app-onboarding-design/)
- Finch 온보딩 길이는 출처마다 40단계 또는 46단계다. 이름을 짓고 꾸민 뒤에도 질문이 이어진다는 비판이 있고, 마찰이 크면 이탈한다는 지적이 함께 나온다 — [Pratt IXD 디자인 비평 2026-02](https://ixd.prattsi.org/2026/02/design-critique-finch-self-care-pet-ios-app/), [Pratt IXD 2025-09](https://ixd.prattsi.org/2025/09/design-critique-finch-ios-app-2/)
- Finch는 이름을 지은 뒤 펫과 셀프케어 대화를 하고, "목표를 만드는 중" 로딩 화면을 거쳐 쉬운 일일 체크리스트를 준다 — [Disha Bhatia Substack](https://dishabhatia.substack.com/p/the-self-care-bird-app-finch)
- Sky: 플레이어는 해변에 혼자 있는 Child of Shadow로 시작한다. 한 리뷰어는 "2분이 안 되어 특별한 게임임을 알았다"고 썼고, 탭하면 점프하고 길게 누르면 날개를 펴고 난다 — [Gamezebo 리뷰](https://www.gamezebo.com/reviews/sky-children-of-the-light-review-an-auditory-and-visual-masterpiece-that-were-blessed-to-have-on-mobile/)
- Sky는 텍스트 채팅을 특정 장소·시간(벤치)으로 제한하고 대부분의 소통을 몸짓으로 한다. 제노바 첸의 설명은 "사회적 힘을 쓸 권리는 얻어야 한다"이다 — [Sky Wikipedia](https://en.Wikipedia.com/wiki/Sky_(video_game)), [PC Gamer 인터뷰](https://pcgamer.com/games/mmo/nobody-is-born-toxic-says-journeys-creative-director-while-preparing-to-launch-the-kindest-mmo-on-pc)
- 제노바 첸 본인이 "많은 사람이 첫 세션만 하고 다시 열지 않는다"고 인정했다. 놀라운 첫 경험만으로는 재방문이 보장되지 않는다는 뜻이다 — [Yahoo/Variety: Sky as conversion tool](https://news.yahoo.com/journey-sky-serve-conversion-tool-173052555.html)
- Pokémon Sleep은 Neroli 박사 인트로로 시작한다. 본격적인 "꽤 긴" 튜토리얼은 첫 수면 세션을 마친 다음 아침에 나오므로 첫날 아침에 시간을 비워 두라는 프리뷰 조언이 있다 — [iMore 핸즈온](https://imore.com/gaming/pokemon-sleep-hands-on-preview-this-might-actually-be-what-gets-me-into-a-healthy-sleep-pattern)
- Kind Words는 튜토리얼 뒤에 이름을 묻지만 다른 사람에게는 첫 글자만 보여 준다 — [Goomba Stomp](https://goombastomp.com/kind-words-indie-snippet/), [CheatCC](https://www.cheatcc.com/?p=162507)
- Headspace 반례: 첫 명상 세션을 다운로드 직후 흐름에 묶고 시작을 선택 사항으로 두었더니 첫 세션 조회와 홈 조회는 늘었지만 2주차 리텐션은 그대로였다. 다이어리 스터디 뒤 첫 세션 명상을 흐름에서 뺐다 — [Raw.studio Headspace 케이스](https://raw.studio/?p=1771)
- Headspace 온보딩에 퀴즈를 넣자 코스 시작이 2배가 됐지만 실제 명상량은 늘지 않았다 — [Irrational Labs](https://irrationallabs.com/case-studies/headspace-doubled-course-starts/)

### Inferences
- 공통 패턴: 0~30초에는 텍스트 없이 감각(소리·빛·손으로 하는 한 번의 행동)을, 30초~2분에는 "내 것"이 생기는 순간(부화, 이름)을 준다. 질문·설정·권한은 2분 이후 또는 다음 날로 미룬다. 몽망이의 "먹물 한 방울이 한지에 떨어져 생명이 됨" 인트로는 이 0~30초 구간에 그대로 들어맞는다.
- Headspace와 Irrational Labs 사례를 보면 첫 세션 지표(시작 수)를 올려도 D7·D14가 따라오지 않을 수 있다. 첫 5분은 "완료"보다 "다시 보고 싶은 이유"를 남기는 데 써야 한다.
- 미검증 일반 지식: Monument Valley, Gris, Florence, Alto's Odyssey, A Short Hike는 텍스트 튜토리얼을 거의 쓰지 않고 첫 화면부터 조작하게 하는 것으로 알려져 있다. Florence는 대사 대신 퍼즐 조작으로 감정을 표현한다. 출처를 확인하지 못했다.

### Gaps
- 요청한 앱들의 초 단위 첫 화면 타임라인(30초/2분/5분)은 직접 플레이 녹화 없이는 확인할 수 없었다.
- 권한 팝업 전에 "무료 체험·결제 화면"을 띄우는 시점(Finch 등)은 이번에 확인하지 못했다.

## 2. 이름·계정·알림 권한은 어떻게, 언제 묻나(사전 프라이밍 포함). 보고된 효과는?

### Takeaway
계정 가입은 가치를 경험한 뒤로 미루는 것이 가장 강한 증거를 가진 개선이다(Duolingo DAU 약 +20%). 알림 권한은 첫 실행에 바로 묻지 말고 맥락에서 묻는다(Apple 공식 권고). iOS에는 팝업 없이 조용히 알림을 보내는 provisional 권한이 있다. 사전 프라이밍의 "2~3배" 효과는 벤더 주장일 뿐 검증된 수치가 아니다.

### Cited Findings
- Duolingo: 가입 화면을 몇 단계 뒤로 옮기자 DAU가 약 20% 늘었다. 이후 hard wall과 soft wall을 다듬어 DAU가 8.2% 더 늘었다. soft wall 없이 hard wall만 두면 "상당히 나쁘다" — [First Round Review: Gina Gotthilf](https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker)
- Duolingo 알림: 마지막 세션 후 23.5시간에 보내는 것으로 정착했다. "Hi, it's Duo" 개인화 문구 하나로 DAU +5%, 앱 아이콘 빨간 점(코드 약 6줄)으로 DAU +6%, 빨간 점 v2로 +1.6% — [First Round Review](https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker)
- Duolingo는 "알림 채널 보호"를 규칙으로 삼았다. 알림 수를 늘리려면 강한 근거와 CEO 승인이 필요했다. 한 번 수신을 끈 사용자는 "영원히 꺼진 상태로 남는다"고 경고했다 — [Lenny's Newsletter: Jorge Mazal](https://lennysnewsletter.com/p/how-duolingo-reignited-user-growth)
- Duolingo는 스트릭이 끊기면 관련 알림도 멈춘다. 푸시는 재활성화보다 유지용이고, 재활성화에는 이메일을 더 쓴다 — [Lenny's Newsletter](https://www.lennysnewsletter.com/i/104096876/push-notifications-vector)
- Apple: 첫 실행에 자동으로 권한을 요청하기보다 맥락에서 요청하는 편이 낫다. 사용자가 알림의 목적을 볼 수 있기 때문이다 — [Apple: Asking permission to use notifications](https://developer.apple.com/tutorials/data/documentation/usernotifications/asking-permission-to-use-notifications.md)
- Apple provisional authorization: `provisional` 옵션을 주면 팝업 없이 자동 허용되고, 알림이 알림센터에 조용히 쌓인다. 사용자는 실제 알림을 받았을 때 "유지/끄기"를 고른다. 첫 실행에 요청해도 된다 — [Apple 문서](https://developer.apple.com/tutorials/data/documentation/usernotifications/asking-permission-to-use-notifications.md), [Use Your Loaf](https://useyourloaf.com/blog/provisional-authorization-of-user-notificatons/)
- iOS에서 거절한 시스템 팝업은 다시 띄울 수 없다. 그래서 언제, 어떻게 묻느냐가 문구보다 중요하다 — [OneSignal 문서](https://documentation.onesignal.com/docs/en/prompt-for-push-permissions)
- 사전 프라이밍을 하면 옵트인이 "2~3배" 오른다는 주장, 평균 옵트인 약 67.5%(iOS 약 54%, Android 약 85%)라는 수치는 방법론 없는 벤더 블로그 수치다 — [Plotline 블로그](https://www.plotline.so/blog/how-to-improve-push-notification-opt-in-rates). 미검증으로 다룬다.
- Finch는 펫 이름을 먼저 짓게 하고, 펫이 대화체로 사용자 이름을 묻는다(질문 주체가 앱이 아니라 캐릭터) — [ScreensDesign](https://screensdesign.com/articles/finch-app-onboarding-design/)
- Kind Words는 이름을 받아도 첫 글자만 노출해 부담을 낮춘다 — [Goomba Stomp](https://goombastomp.com/kind-words-indie-snippet/)

### Inferences
- 몽망이가 소셜 로그인을 8일째 아침으로 미룬 것은 Duolingo 증거와 방향이 같다. 다만 Duolingo는 hard wall만 두면 나빴다. 8일째에도 "나중에"(soft)를 남기고, 데이터 보존 이유를 캐릭터 맥락으로 설명해야 한다.
- 알림은 (a) 첫날 "건네기" 직후에 "내일 아침 꿈 카드가 오면 알려줄까?"라고 맥락 프라이밍한 뒤 시스템 팝업을 띄우거나, (b) iOS provisional로 첫 꿈 카드 알림을 조용히 보내 가치를 보여 준 다음 유지 여부를 묻는 방식이 Apple 권고와 맞는다.
- Duolingo의 "Hi, it's Duo"(+5%)는 앱이 아닌 캐릭터가 말하는 문구의 효과를 보여 준다. 몽망이 알림도 몽망이 1인칭이 유리할 가능성이 높다. 단, Duolingo식 죄책감 문구는 "벌 없음" 원칙과 충돌하므로 따라 하면 안 된다.

### Gaps
- 컴패니언 앱에서 사전 프라이밍 A/B 실측 수치(1차 출처)는 찾지 못했다. Airship의 3,000개 앱 벤치마크 원문 수치도 확보하지 못했다.
- 한국 시장(카카오·네이버 로그인) 지연 가입의 효과 수치는 찾지 못했다.
- Android 13+ POST_NOTIFICATIONS 런타임 권한 가이드는 이번에 따로 확인하지 않았다.

## 3. 이름 짓기·부화·첫 선물·"나를 알아봤다" 순간: 무엇이 애착을 가장 빨리 만드나 (다마고치 효과, 의사사회적 애착, IKEA 효과)

### Takeaway
애착을 만드는 재료는 두 가지다. 하나는 내가 들인 수고(IKEA 효과: 완성했을 때만 효과가 있다), 다른 하나는 내가 없을 때도 살아 있는 듯한 자율성(다마고치 효과, Finch의 잠·모험, Neko Atsume의 왔다 간 고양이)이다. 부화와 이름은 짧고 실패할 수 없게 하고, 이후 캐릭터가 사용자를 기억하고 반응해야 애착이 이어진다.

### Cited Findings
- IKEA 효과(Norton, Mochon, Ariely, 2012, Journal of Consumer Psychology): 사람은 직접 만든 것을 더 높게 평가한다. 이 효과는 노동이 성공적으로 완성됐을 때만 나타났고, 만든 것을 부수거나 완성하지 못하면 사라졌다 — [Harvard DASH 원문 PDF](https://dash.harvard.edu/bitstream/handle/1/12136084/norton%20mochon%20ariely%20third%20round[1].pdf), [IKEA effect Wikipedia](https://www.wikipedia.com/wiki/IKEA_effect)
- 다마고치 효과: 기계·소프트웨어 에이전트에 정서적 애착을 갖는 경향이다. Furby 연구에서 아이들은 장난감을 "어느 정도 살아 있다"고 분류했다. 다마고치는 2010년 기준 7,600만 대 이상 팔렸다(위키 출처 일부에 "citation needed" 표시) — [Tamagotchi effect Wikipedia](https://en.wikipedia.org/wiki/Tamagotchi_effect)
- 2026 Zenodo 설계 논문은 디지털 펫 메커니즘을 돌봄·성장·소유·연속성·복귀 동기의 상호작용 신호로 정리했다. 실증 연구가 아니라 프레임워크다 — [Zenodo 2026](https://zenodo.org/records/20552328)
- Finch 부화 직후 순서: 대명사 → 이름 → 성격 특성 → 펫이 사용자 이름을 물음. 즉 사용자가 펫을 정의한 직후 펫이 사용자를 알아가려 한다 — [ScreensDesign](https://screensdesign.com/articles/finch-app-onboarding-design/)
- Finch 펫은 밤에 자고, 일과를 채우면 약 6시간 모험을 떠나며, 위젯에 "진행 중/완료"가 보인다. 사용자가 없을 때도 살아 있는 것처럼 보이게 하는 설계이고, 글은 이를 "anti-nag"라고 부른다 — [Deconstructor of Fun: Finch widgets](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl)
- Neko Atsume는 앱을 닫았다 다시 열어야 고양이가 왔는지 알 수 있다. 푸시 알림조차 보내지 않으며, 다시 열면 고양이가 이미 왔다 간 경우가 많다 — [Ludus Novus](https://ludusnovus.net/2015/07/30/the-feline-grace-of-neko-atsume)
- 리즈 대학 연구는 Neko Atsume 참여를 "확인 빈도" 같은 습관 형성 관점으로 측정했고, 방치형 게임의 참여는 획득되고 유지되는 습관으로 보자고 제안했다 — [White Rose eprints](https://eprints.whiterose.ac.uk/id/document/1238777)
- Pokémon Sleep: 잠자는 잠만보(Snorlax)는 음식과 수면으로 자란다. 사용자의 수면 점수에 Strength를 곱한 "Drowsy Power"가 보상을 결정한다. 사용자의 밤이 곧 캐릭터의 성장이 되는 구조다 — [Pokémon 공식](https://www.pokemon.com/uk/app/pokemon-sleep), [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Pokémon_Sleep)
- Kind Words: 짧은 편지를 종이비행기로 보내고, 다른 사람의 비행기를 잡아 읽는다 — [Engadget](https://www.engadget.com/2020-03-28-kind-words-social-network-nice.html)

### Inferences
- 몽망이의 "한 마디를 건넴 → 다음 날 꿈 카드"는 내 수고가 완성된 결과물로 돌아오는 구조라 IKEA 효과 조건(완성)을 충족한다. 단 첫날 꿈 카드에 사용자의 단어가 눈에 보이게 반영돼야 "내가 만든 것"이 된다. 단어가 반영되지 않으면 효과가 약해진다고 추정한다.
- "나를 알아봤다" 순간은 Finch처럼 정의 직후 펫이 역질문하는 것(이름 지은 뒤 몽망이가 "너는 뭐라고 부를까?")과, 다음 날 어제의 단어를 기억해 말하는 것으로 만들 수 있다.
- 이름 짓기는 선택으로 두되 기본 이름을 미리 채워 두면 IKEA 효과의 "완성" 조건을 놓치지 않는다(빈칸에서 막히지 않게).
- 미검증 일반 지식: Spiritfarer는 영혼과 포옹하는 행동, Unpacking은 대사 없이 물건 배치만으로 인물을 알게 하는 방식으로 애착을 만든다고 알려져 있다. 출처 미확인.

### Gaps
- 가상 펫에 대한 IKEA 효과를 직접 실험한 연구는 찾지 못했다.
- 의사사회적 애착(parasocial) 실증 문헌, 그리고 Replika·Character AI류 컴패니언의 애착 연구는 이번 회차에 다루지 못했다.
- Tamagotchi Uni의 첫 세션 설계 출처는 찾지 못했다.

## 4. 첫 "내일 훅"은 어떻게 심나 (클리프행어, 알 타이머, 밤사이 결과)

### Takeaway
최고의 컴패니언 앱은 "내가 없는 동안 무슨 일이 일어난다"는 기대를 심는다. Finch의 6시간 모험, Pokémon Sleep의 아침 결과, Neko Atsume의 빈자리, Duolingo의 23.5시간 알림이 그 예다. 기대를 심는 방식은 죄책감이 아니라 궁금증이어야 한다.

### Cited Findings
- Finch: 일과를 채우면 약 6시간 모험이 시작되고, 저녁에 돌아와 펫이 찾아온 것을 본다. 아침 체크인과 랜덤한 친구 방문이 하루 단위 미세 이벤트다 — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl)
- Pokémon Sleep: 첫 수면 세션 다음에 튜토리얼과 결과가 나온다. 첫 밤 자체가 첫 훅이다 — [iMore](https://imore.com/gaming/pokemon-sleep-hands-on-preview-this-might-actually-be-what-gets-me-into-a-healthy-sleep-pattern)
- Pokémon Sleep에는 "매주 잠만보를 키우는 잡일이 계속 돌아올 만큼 매력적인가"라는 비판이 있다(리뷰어 한 명의 의견) — [Nintendo Life](https://www.nintendolife.com/reviews/mobile/pokemon-sleep)
- Neko Atsume는 푸시 없이 "왔다 간 고양이"로 재방문 동기를 만든다 — [Ludus Novus](https://ludusnovus.net/2015/07/30/the-feline-grace-of-neko-atsume)
- Duolingo: 10일 스트릭에 도달하면 이탈 확률이 "상당히" 줄었다. 첫 큰 성과는 스트릭을 잃기 직전에 알리는 streak-saver 알림이었다 — [Lenny's Newsletter](https://lennysnewsletter.com/p/how-duolingo-reignited-user-growth)
- Duolingo: 7일 이상 스트릭 보유 DAU 비중이 약 3배로 늘어 DAU의 절반을 넘었다 — [Lenny's Newsletter](https://lennysnewsletter.com/p/how-duolingo-reignited-user-growth)
- Duolingo Weekend Amulet(주말 보호)으로 D7 +2.1%, D14 +4% — [First Round Review](https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker)

### Inferences
- 몽망이는 구조 자체가 "밤사이 결과"형(꿈 카드)이라 이 훅을 이미 갖고 있다. 관건은 첫날 세션 끝에서 그 결과를 구체적으로 예고하는 것이다. 예: 잠든 몽망이 위에 어렴풋한 꿈 실루엣, "내일 아침 7시쯤 꿈이 도착해요".
- Duolingo 10일 스트릭 데이터는 초반 1~2주 연속성이 장기 유지를 예측한다는 근거다. 몽망이 28밤 구조에서는 첫 7밤 동안 "회차마다 새로 열리는 것"이 가장 촘촘해야 한다. 다만 스트릭을 끊었을 때의 손실 프레임은 쓰지 않는다. Weekend Amulet식 "쉬어도 괜찮음"을 기본값으로 둔다.
- 미검증 일반 지식: Animal Crossing은 실시간 시계(가게 공사가 다음 날 완료됨, 너굴의 "내일 다시 와")로 첫날의 훅을 만든다. 관련 글로 [uxdesign.cc: The value of time in Animal Crossing](https://uxdesign.cc/the-value-of-time-in-animal-crossing-14f80dfcde8d)이 검색에 나왔지만 본문은 확인하지 않았다.

### Gaps
- 밤사이 결과형 훅과 즉시 보상형 훅의 D1 차이를 비교한 A/B 수치는 찾지 못했다.
- BeReal의 무작위 알림 타이밍이 첫날에 미친 효과는 출처를 확보하지 못했다.

## 5. 캐주얼·코지·헬스 앱 D1 리텐션 벤치마크와, D1을 움직인 온보딩 변경

### Takeaway
게임 중앙값 D1은 약 22%, 상위 10%는 약 40%다. 헬스·피트니스는 약 20~27%다. Finch는 D1 54%·D7 37%로 추정되며(Sensor Tower, 제3자 추정) Duolingo(51%/35%)보다 높다. 공개된 개선 수치는 대부분 D1이 아니라 DAU·D7·D14 기준이다.

### Cited Findings
- GameAnalytics 2025: 모바일 게임 D1 중앙값(P50) 약 22%, P75 30% 남짓, 상위 10% 약 40% — [GameDevReports 요약](https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks), [원문 PDF](https://investgame.net/wp-content/uploads/2025/02/2025-GameAnalytics-Mobile-Gaming-Benchmarks.pdf)
- 헬스·피트니스 D1: Phiture 약 20%, Sendbird 인용 가이드 20~27%(D7 약 7%, D30 약 3%), UXCam 중앙값 25%·우수 35~45%. 출처마다 모집단이 달라 단일 벤치마크는 없다 — [Phiture](https://phiture.com/mobilegrowthstack/managing-retention-rate-benchmarks-and-expectations/), [UXCam](https://uxcam.com/blog/mobile-app-retention-benchmarks/), [Lovable 가이드](https://lovable.dev/ko/guides/what-is-a-good-retention-rate-for-an-app)
- Finch D1/D7 54%/37%, MAU 약 1,000만(Sensor Tower, Sam Aune 공유). 같은 글에서 Duolingo 51%/35%, Royal Match 40%/25% — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl). 다른 글은 Finch D1을 약 60%로 인용한다 — [Monterail](https://www.monterail.com/blog/how-to-make-your-app-attract-users-every-day). 둘 다 회사 공시가 아니다.
- Headspace: 첫 명상 완료를 유도하는 0→1 캠페인(팩별 아트를 쓴 리치 푸시, 콘텐츠 딥링크, 인앱 메시지)을 받은 사용자의 1주차 리텐션이 대조군보다 평균 109% 높았다. 신규 활성화는 6%에 이어 추가 20%가 올랐다. 대조군 정의와 표본 크기는 공개되지 않았다 — [Phiture Headspace](https://phiture.com/success-stories/headspace-retention/)
- Duolingo: 가입 지연 DAU +20%, wall 최적화 +8.2%, 성장 마인드셋 코칭 메시지 D14 +7.2% — [First Round Review](https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker)
- Duolingo는 CURR(기존 사용자 유지)에 집중하면서 신규 사용자 리텐션 작업을 의도적으로 후순위에 뒀다. 4년간 DAU 4.5배, CURR +21% — [Lenny's Newsletter](https://lennysnewsletter.com/p/how-duolingo-reignited-user-growth)

### Inferences
- 몽망이는 게임과 웰니스의 중간이므로, 현실적인 목표는 D1 35~45%(게임 상위 25% 이상), 도전 목표는 Finch급 50% 이상이다. 소프트런치 표본이 작으면 수치가 크게 흔들리므로 D1만 보지 말고 "첫 꿈 카드 열람률"(밤사이 훅의 직접 지표)을 함께 봐야 한다.
- Headspace 109%는 "첫 핵심 행동 완료"를 끝까지 밀어주는 CRM이 D7을 크게 바꾼다는 사례다. 몽망이의 첫 핵심 행동은 "첫 한 마디 건네기"와 "첫 꿈 카드 열기" 두 가지다.

### Gaps
- 코지 게임(Neko Atsume, Pocket Camp 등)의 장르별 D1 공식 수치는 찾지 못했다.
- 한국 시장 헬스·힐링 앱의 D1 벤치마크는 찾지 못했다.
- GameAnalytics 2026 보고서 수치는 이번에 열람하지 않았다.

## 6. D1을 죽이는 흔한 온보딩 실수

### Takeaway
증거가 있는 실수는 네 가지다. 가치 경험 전 가입 강요, 첫 실행 즉시 알림 팝업, soft 선택지 없는 hard wall, 알림 남발로 인한 채널 소실. 긴 설문형 온보딩은 비판은 많지만 수치 증거는 약하다.

### Cited Findings
- 가입을 앞에 두는 것: 뒤로 미루기만 해도 DAU +20%였다 — [First Round Review](https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker)
- soft wall 없는 hard wall은 "상당히 나쁘다" — 같은 출처
- 첫 실행 자동 권한 요청보다 맥락 요청이 낫다 — [Apple 문서](https://developer.apple.com/tutorials/data/documentation/usernotifications/asking-permission-to-use-notifications.md)
- iOS 시스템 팝업은 한 번 거절되면 다시 띄울 수 없다 — [OneSignal](https://documentation.onesignal.com/docs/en/prompt-for-push-permissions)
- 알림 과다: Groupon 이메일 실험(하루 최대 5통)이 채널을 망쳤고, 옵트아웃한 사용자는 영구히 이탈한다 — [Lenny's Newsletter](https://lennysnewsletter.com/p/how-duolingo-reignited-user-growth)
- 긴 온보딩 질문: Finch의 40~46단계 온보딩에 마찰 비판이 있다(정량 데이터 없음) — [Pratt IXD](https://ixd.prattsi.org/2026/02/design-critique-finch-self-care-pet-ios-app/). Headspace 첫 세션까지의 탭 수에 대한 비판도 있다 — [Tear Them Down](https://tearthemdown.substack.com/p/headspace)
- 첫 세션 지표만 최적화하는 것: 시작 수 2배에도 실제 행동은 늘지 않았고, 첫 세션 조회가 늘어도 W2 리텐션은 그대로였다 — [Irrational Labs](https://irrationallabs.com/case-studies/headspace-doubled-course-starts/), [Raw.studio](https://raw.studio/?p=1771)

### Inferences
- Finch는 40단계가 넘는데도 D1이 높다. 질문 수 자체보다 앞쪽 2분이 애착 행동으로 채워져 있는지가 더 중요하다는 해석이 가능하다(추정).
- 몽망이 특유의 위험: (1) 첫날 "한 마디" 입력창 앞에서 무엇을 써야 할지 몰라 멈추는 빈칸 공포, (2) 꿈 카드가 아침에 왔는데 알림이 없어 모르고 지나가는 것, (3) 하루를 건너뛴 날의 복귀 화면이 손실 프레임으로 읽히는 것.

### Gaps
- 리뷰·이탈 설문에서 "첫날 지웠다" 사유를 정량으로 분석한 자료는 찾지 못했다.

---

## 몽망이 적용 제안

첫 5분
1. 0~30초 무텍스트 인트로 유지. 먹물이 떨어지는 소리와 번지는 모션만 쓰고, 처음 30초 동안 버튼·문구·권한을 두지 않는다. 마지막에 화면을 한 번 탭하면 몽망이가 눈을 뜨게 해서 첫 행동을 사용자 손으로 끝내게 한다(IKEA 효과의 "완성" 조건, Sky식 첫 조작). [1.0 안 가능: 소규모 JS/문구/콘텐츠]
2. 이름 짓기에 기본 이름을 미리 채운다(예: "몽망이"). "그대로 둘래요"를 1급 선택지로 둬서 빈칸에서 막히지 않게 한다. 이름을 정하면 몽망이가 역질문한다: "너는 뭐라고 불러줄까?"(선택, 건너뛰기 가능, Finch 패턴). [1.0 안 가능: 소규모 JS/문구/콘텐츠]
3. 첫 "한 마디" 입력창 빈칸 공포를 줄인다. 오늘의 단어 예시 칩 3개(예: "포근", "비", "괜찮아")를 탭 한 번에 넣을 수 있게 하고, 글자 수 제한을 아주 짧게 보여 준다. [1.0 안 가능: 소규모 JS/문구/콘텐츠]
4. "건네기" 직후 즉각 반응을 준다. 단어가 먹물 글씨로 몽망이에게 스며드는 모션과 짧은 반응 한 줄("…따뜻한 냄새가 나")로 "알아봤다"를 1초 안에 보여 준다. [1.0 안 가능: 소규모 JS/문구/콘텐츠]
5. 내일 훅을 명시한다. 잠든 몽망이 위에 흐릿한 꿈 실루엣을 띄우고 "내일 아침, 오늘 건넨 '○○'로 꿈을 꿔서 보여줄게"라고 사용자의 단어를 넣은 예고를 보여 준다. [1.0 안 가능: 소규모 JS/문구/콘텐츠]
6. 알림 권한은 5번 바로 뒤에 맥락 프라이밍으로 묻는다. 몽망이 1인칭 커스텀 화면("꿈이 도착하면 살짝 깨워줄까?" / "괜찮아, 내가 찾아갈게")을 먼저 보여 주고, 예를 눌렀을 때만 OS 팝업을 띄운다. 첫 실행 즉시 요청은 금지. [1.0 안 가능: 소규모 JS/문구/콘텐츠]
7. iOS provisional 권한으로 첫 꿈 카드 알림을 조용히 보내고, 그 다음에 유지 여부를 묻는 방식. 네이티브 권한 옵션 설정이 필요하다(Expo·네이티브 설정 범위 확인 필요). [1.0 밖]

첫 3일
8. 2일차 아침 꿈 카드에 1일차 단어를 눈에 보이게 넣는다(글씨·오브젝트). 카드 하단에 "어제 네가 준 '○○'"을 표시한다. 내 수고가 결과물로 완성되는 체감이다. [1.0 안 가능: 소규모 JS/문구/콘텐츠]
9. 꿈 카드 알림 시각은 첫 세션 시각을 기준으로 잡는다(Duolingo 23.5시간 원리). 아침 카드라도 사용자가 주로 여는 시간대에 맞추고, 하루 1통 상한을 지킨다. 끊긴 날에는 다음 날 1통만 보내고 그 뒤로는 멈춘다(채널 보호). [1.0 안 가능: 소규모 JS/문구/콘텐츠] (서버 개인화 스케줄링이 필요하면 [1.0 밖])
10. 알림 문구는 몽망이 1인칭 궁금증 프레임으로 쓴다("꿈에서 이상한 걸 주워왔어"). "기다리고 있어 ㅠ", "잊었어?" 같은 죄책감 문구는 금지 목록으로 명문화한다. [1.0 안 가능: 소규모 JS/문구/콘텐츠]
11. 2~3일차에 "내가 없을 때의 몽망이" 흔적을 하나씩 둔다(Neko Atsume·Finch식). 예: 앱을 열면 한지 구석에 몽망이가 남긴 작은 얼룩이나 낙서가 있다. 정적 이미지 몇 장과 랜덤 노출 로직이면 된다. [1.0 안 가능: 소규모 JS/문구/콘텐츠]
12. 건너뛴 날의 복귀 화면은 손실 대신 환영으로 처리한다. 카운터 리셋이나 빈칸 강조 없이 "그동안 꿈을 모아뒀어" 식으로 보여 준다(Weekend Amulet식 쉼 허용을 기본값으로). [1.0 안 가능: 소규모 JS/문구/콘텐츠]
13. 8일째 소셜 로그인은 soft wall로 둔다. "나중에"를 항상 남기고, 이유는 "몽망이 꿈 앨범을 잃지 않게"처럼 캐릭터 맥락으로 설명한다. hard wall 단독은 Duolingo에서 크게 나빴다. [1.0 안 가능: 소규모 JS/문구/콘텐츠]
14. 계측: D1과 함께 "첫 꿈 카드 열람률", "1일차 건네기 완료율", "알림 프라이밍 수락률"을 이벤트로 남긴다. 소프트런치 표본이 작으므로 이 세 가지를 주 지표로 쓴다. [1.0 안 가능: 소규모 JS/문구/콘텐츠]
15. 홈 화면 위젯(잠든 몽망이와 "꿈 도착" 상태 표시)은 Finch 리텐션의 핵심 도구로 꼽히지만 네이티브 위젯 개발이 필요하다. [1.0 밖]
16. 첫 7밤 동안 회차마다 새로 열리는 요소(첫 꿈 카드, 3일차 첫 표정 변화, 7일차 첫 앨범 등)를 촘촘하게 배치하는 콘텐츠 일정 재설계(Duolingo 10일 스트릭 데이터 근거). 문구·콘텐츠 수준이면 [1.0 안 가능], 새 성장 단계 에셋이 필요하면 [1.0 밖].
