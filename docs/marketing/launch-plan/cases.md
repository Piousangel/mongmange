# 다른 앱들은 실제로 어떻게 했나 — 출시 홍보 사례 분석

- 작성: M-LEAD(마케팅 리서치) / 2026-12-12 / v0.1 — 조사만 했다. 게시·계정·외부 전송 없음, 커밋 없음.
- 범위: ① 랜딩·사전 페이지 ② 국내외 '비공개 테스트 12명' 실제 후기 ③ 커뮤니티 홍보(성공·역풍) ④ 캐릭터 계정 운영 ⑤ 보도·인디 지원 창구.
- 겹치지 않게: 테스터 모집 **게시글·안내문·채널 표**는 `../tester-recruit/`가 맡는다. 여기서는 사례와 거기서 나온 판단만 쓴다. 피처링 양식은 `../featuring/`, 보도 자료는 `../press-kit/`, 01-11~02-07 콘텐츠는 `../launch-4weeks/`에 있다.
- 표기: 날짜는 글 작성일(알 수 있을 때) / 조회일 2026-12-12. **[업체]** = 테스터 대행·도구 판매 업체 글(이해관계 있음, 가중치 낮게). **[1명]** = 한 사람 경험담. **[확인 필요]** = 공식 확인 못 함.

---

## 0. 한 장 요약 — 가장 배울 만한 사례 5개

| # | 사례 | 한 줄 교훈 | 출처 |
|---|---|---|---|
| 1 | **Locket**(2022-01) — 개발자가 직접 운영한 TikTok 계정이 앱 쓰는 모습을 보여 주고, 그 소리를 쓴 사용자 영상이 퍼져 미국 앱스토어 1위 | 캐릭터나 광고 말고 **"앱이 실제로 하는 일"을 찍은 짧은 영상**이 남이 따라 만들기 쉬운 형식이 될 때 퍼진다. 몽망이는 '아침 꿈 카드'가 그 장면 | [TechCrunch 2022-01-11](https://techcrunch.com/2022/01/11/locket-an-app-for-sharing-photos-to-friends-homescreens-hits-the-top-of-the-app-store) |
| 2 | **두쫀쿠맵·그늘로·야장맵**(2026) — 스레드에 '내가 겪은 불편 + 실제 캡처 + 무료/광고 없음 + 의견 주세요'로 올린 글이 퍼짐. 두쫀쿠맵은 한 달 MAU 108만 | 한국 스레드에서는 **다듬은 홍보 이미지보다 폰으로 찍은 실제 화면**, 링크는 맨 뒤, "써 주세요" 대신 "의견 주세요" | [앱인토스 블로그 2026-10-26](https://toss.im/apps-in-toss/blog/mini-app-threads-post-guide) |
| 3 | **스펠봄버**(디시 인디게임 개발 갤, 2025-10) — 지인·가족 + 갤러리 2명 + 품앗이 카페로 33명, 2주 동안 업데이트 10회 이상, 신청 2일 만에 통과 | 테스터는 **12명이 아니라 30명대**, 테스트 중 **업데이트 2~3회 이상**, 구글 폼 피드백을 신청서 근거로 | [디시 game_dev 196914, 2025-10-24](https://gall.dcinside.com/m/game_dev/196914) |
| 4 | **안드메이트 개발자 후기**(2026-12-09) — 12명을 채우고도 '추가 테스트 필요'로 2개 앱 반려. 앱마다 그룹 가입을 시키니 대거 이탈 → 공용 구글 그룹 하나로 바꿈 | 숫자만으로 통과 못 한다. **실제 사용 + 받은 의견 + 고친 것**을 신청서에 써야 한다. 그룹 가입 단계를 줄여야 이탈이 준다 | [GPTers 2026-12-09](https://www.gpters.org/vibe-coding/post/ai와-열흘-동안-만든-구글-플레이-테스터-품앗이-만든-과정과-시행착오-네-가지-mxfdfchk) |
| 5 | **Gentler Streak** — 첫 화면부터 "죄책감 없는 기록"과 "데이터는 기기에만"을 앞세운 랜딩, 상 받은 뒤엔 수상 배지를 첫 화면에 | 몽망이와 결이 가장 가까운 랜딩. **'벌 없음'을 가치 문장 셋 중 하나로**, 개인정보를 독립 섹션으로 둔다 | [gentlerstories.com/gentlerstreak](https://gentlerstories.com/gentlerstreak/) (조회 12-12) |

---

## 1. 랜딩·사전 페이지 사례 (12개)

직접 열어 본 것은 '직접'으로 적었다. 전환 수치를 공개한 곳은 거의 없다.

| # | 앱(확인) | 첫 화면 문장 | 캐릭터 | CTA | SNS·FAQ | 개인정보 문구 | 수치 |
|---|---|---|---|---|---|---|---|
| L1 | **Finch**(직접, [finchcare.com](https://finchcare.com/)) | "Your new self-care best friend." / 부제 "Daily self-care is finally fun — take care of your pet by taking care of yourself!" | 문장에만 '펫'. 페이지 본문은 아주 짧다 | 앱스토어·플레이 배지 2개. 이메일 없음 | SNS 링크 없음, FAQ는 바닥 링크 | 바닥 링크만 | 평점 블록 "5.0 · 500k+ ratings" |
| L2 | **Gentler Streak**(직접, [gentlerstories.com](https://gentlerstories.com/gentlerstreak/)) | "Award-winning Health and Fitness Tracker" / "meets you where you are each day" | 마스코트 Yorhart를 한 번 "your gentle companion"으로 | 앱스토어 배지(위·맨 끝 2번). 이메일 없음 | 사용자 X·인스타·Reddit 글을 그대로 박음, FAQ 없음 | 독립 섹션 "All Data Stays on Your Device" · "No user accounts. No servers." | 수상·에디터 선정 배지 |
| L3 | **(Not Boring)**(직접, [notbor.ing](https://notbor.ing/)) | "Playful software for life's boring routines." 위에 "Stop optimizing. Start Living." | 손그림 'Andy' 낙서 로고 | "Get Apps" 1개 + **뉴스레터 "Get occasional but never boring announcements & thoughts."** | SNS 없음, 글(Words) 연재 | 바닥 링크만 | 없음 |
| L4 | **pillo.day**(직접, [pillo.day](https://pillo.day)) — 몽망이와 결이 가까운 한국어 밤 일기 앱, 출시 전 | "매일 밤, 필로가 먼저 전화해요" | 캐릭터가 섹션마다, 누르면 인사·귀 움직임 | TestFlight 링크(첫 화면·맨 끝). 이메일 사전 신청 없음 | SNS·FAQ 없음 | 섹션: 암호화 저장, 녹음 원본 안 남김, 언제든 삭제, **힘든 날 도움받을 곳 안내** | 없음. 인스타 팔로워 11(12-02 우리 조사, `../ip-video/README.md`) |
| L5 | **How We Feel** | 페이지 본문을 못 읽음(스크립트 렌더). 대신 스토어·예일 소개 | — | — | — | 스토어 설명 "all of your data is kept on your device unless you opt-in…" 비영리·기부 운영 | 2022 앱스토어 Cultural Impact 수상 ([Yale 2023](https://medicine.yale.edu/news-article/the-how-we-feel-app-helping-emotions-work-for-us-not-against-us/), [App Store](https://apps.apple.com/app/id1562706384)) |
| L6 | **Locket** | 제목 "Locket - Best friends first"만 읽힘 | — | — | 랜딩보다 TikTok이 주 무대(사례 C1) | — | [TechCrunch 2022-01-11](https://techcrunch.com/2022/01/11/locket-an-app-for-sharing-photos-to-friends-homescreens-hits-the-top-of-the-app-store) |
| L7 | **안드메이트**(직접, [andmate.app](https://andmate.app)) — 한국 1인 개발, GitHub Pages + Supabase 정적 랜딩 | 문제("12명이 14일") → 방식 → 4단계 | 없음 | 등록 1개 | — | — | 회원 50(12-09 기준, GPTers 글) |
| L8 | **Neko Atsume 2**(2024-10) | 스토어 사전 등록 + 공식 X 계정 안내 | 고양이가 전부 | 앱스토어·플레이 사전 등록 | X 공식 | — | [Siliconera](https://www.siliconera.com/neko-atsume-2-will-come-out-on-first-games-10th-anniversary/), [팬 위키](https://nekoatsume.fandom.com/wiki/Neko_Atsume_2) |
| L9 | **Nexon FAITH**(Play 사전 등록 사례, 2019) | — | — | Play 사전 등록 + 사전 등록 보상 | — | — | **Play 사전 등록의 약 50%가 설치로 이어졌고**, 보상을 걸자 전환율 20% 상승, 사전 등록자 D60 잔존 약 50% 높음 — Google이 낸 사례라 홍보성 ([Android Developers Blog 2019-08](https://android-developers.googleblog.com/2019/08/nexon-increases-day-60-retention-and.html)) |
| L10 | **Whimscope**(Product Hunt, 2026) | 생활 앱. 일요일 00:01 PDT 출시 | — | 스토어 버튼 | — | — | 22위, 웹 방문 47명(평소 3명), Play 다운로드 91 vs 가입 13 — **스토어 버튼 클릭을 안 재서 퍼널을 못 봄** ([PH 글](https://www.producthunt.com/p/whimscope/we-launched-on-a-sunday-on-purpose-here-s-what-that-actually-got-us-2)) |
| L11 | **텀블벅 게임·IP 펀딩**(플랫폼 통계) | — | — | 펀딩 페이지 | — | — | 2023~25 후원자 약 95만 명, **여성 69.8%, 20대 46.7%**, 게임 펀딩 2025년 134.4억 원 ([바이라인 2026-08-18](https://byline.network/2026/08/18_92827172/)). 개별 힐링 앱 펀딩 사례는 못 찾음 |
| L12 | **대기 명단 업계 수치**(업체) | — | — | 이메일 | — | — | 방문 → 이메일 신청 일반 2~5%, 잘된 곳 10~15%, '따뜻한' 유입 25~45% [업체] ([LaunchList 벤치마크](https://app.getlaunchlist.com/tools/waitlist-benchmark), [Medium 정리](https://medium.com/@soyzamudio/maximizing-waitlist-conversion-rates-data-driven-strategies-6856cb91f83b)) |

### 배울 점
1. **첫 문장 하나 + 부제 하나 + 버튼 하나.** Finch·pillo는 첫 화면에 이 셋뿐이다. 첫 문장은 "누가 무엇을 해 준다"(pillo "필로가 먼저 전화해요", Finch "best friend")로 캐릭터를 주어로 쓴다.
2. **'벌 없음'은 가치 문장으로 승격.** Gentler Streak의 가치 셋 중 둘이 "Built for the long game", "Streaks that celebrate rest"다. 몽망이 '벌·죄책감 없음'이 같은 자리에 들어갈 수 있다.
3. **개인정보는 바닥 링크가 아니라 독립 섹션.** Gentler Streak·pillo는 짧은 문장 3~4개로 "기기에만 / 원본 안 남김 / 언제든 삭제"를 말한다. pillo는 **"힘든 날엔 도움받을 곳을 알려 준다"**까지 쓴다 — 우리 위기 대응 원칙과 같은 결.
4. **출시 전 랜딩의 CTA는 하나만.** pillo는 TestFlight 하나, (Not Boring)은 뉴스레터 하나. 두 가지(설치 + 알림)를 같이 두면 위계를 정해야 한다.
5. **잴 수 있게 만든다.** Whimscope는 스토어 버튼 클릭을 안 재서 Play 91 다운로드와 13 가입의 차이를 설명 못 했다. 랜딩 버튼마다 이벤트·UTM이 필수.
6. 사전 등록자는 질이 좋다(Nexon D60 잔존 +50%, 단 Google 홍보 사례).

### 피할 점
- 기능 나열식 긴 페이지(Gentler Streak은 12섹션 — 수상 앱이니 가능). 출시 전 작은 앱은 5~6섹션이 적당하다 [팀 판단].
- 사전 등록 **보상**(Nexon식 재화) — 우리는 재화가 없고, 보상형은 정책상 리뷰·설치 대가와 헷갈릴 수 있다. 쓰지 않는다.
- FAQ 없음은 큰 앱에선 괜찮지만, 우리처럼 "Android만 테스트 / iPhone은 언제?" 질문이 반드시 나오는 앱은 짧은 FAQ가 필요하다.

---

## 2. '비공개 테스트 12명' 실제 후기 (국내 중심 + 해외)

공식 요건(12명·14일 연속·2023-11-13 이후 개인 계정)은 `../tester-recruit/README.md` 0절에 정리돼 있어 반복하지 않는다.

| # | 누가·언제 | 어떻게 구했나 | 기간·업데이트 | 이탈·거절 | 출처 |
|---|---|---|---|---|---|
| T1 | 스펠봄버(1인), 2025-08~10 | 지인·가족·친구 + **디시 인디게임 갤 2명** + 품앗이 카페 → **33명** | 2주, 업데이트 10회+, 신청 후 **약 2일** 통과 | 탈락 사유로 들은 것: 업데이트 없음, 실행 부족, 설명 부실, 비공개 의견 없음. 의견은 구글 폼 1건이라도 있으면 됐다 | [디시 2025-10-24](https://gall.dcinside.com/m/game_dev/196914) [1명] |
| T2 | 안드메이트 개발자, 2026-12 | 자기 품앗이 서비스(공용 구글 그룹) | 테스트 검토 20회 이상 제출 | **12명 채우고도 2개 앱 '추가 테스트 필요' 반려.** 앱마다 그룹 가입 → 대거 이탈 | [GPTers 2026-12-09](https://www.gpters.org/vibe-coding/post/ai와-열흘-동안-만든-구글-플레이-테스터-품앗이-만든-과정과-시행착오-네-가지-mxfdfchk) [1명] |
| T3 | 클리앙 앱개발 게시판, 2026-07 | **레딧**에서 모집 | 14일 | **두 번 거절**. 댓글: ① 품앗이 앱 '스몰뎁피드백허브'로 한 번에 통과 ② **50명+ 모집, 약 20일** 돌려 통과 ③ 테스트 중 업데이트 약 6회 ④ 품앗이 앱은 누가 설치·삭제했는지 보여서 레딧보다 낫다 ⑤ 중간 업데이트·종료 설문이 중요 | [클리앙 19231016, 2026-07-20](https://www.clien.net/service/board/cm_app/19231016) [댓글 다수] |
| T4 | 맘스맘(1인), 2026-01 | 품앗이 카페(devsharing) 가입했다가 오래 걸릴 것 같아 **유료 대행 5만 원** | 14일 | 결과 미기재 | [GPTers 2026-01-27](https://www.gpters.org/dev/post/260128-closed-test-entrusted-r7s4kPu6XRBsHA9) [1명] |
| T5 | 지인 부탁형(1인) | 지인에게 부탁, **커피 쿠폰 15만 원어치**. 한 명이 지우면 처음부터 | — | 이탈로 재시작 | [eopla](https://eopla.net/magazines/34387) (검색 요약으로만 확인 [확인 필요]) |
| T6 | 패턴 스튜디오(브런치), 2026-05~06 | 친구 1~2명으로 먼저, 오픈 베타 직전에 12명 | 2주에 업데이트 **13회** | 기재 없음 | [브런치 2026-06-09](https://brunch.co.kr/@chunja07/197) [1명] |
| T7 | 해외 종합(DEV·RevenueCat·업체 글) | — | — | "2025년 전엔 숫자만 맞으면 대개 통과, 지금은 참여도도 본다"(검증 불가), 가짜 계정 판매는 반려·계정 정지 위험 | [DEV](https://dev.to/tizoc_araujo_3cd9fb67191f/google-play-closed-testing-rejected-for-insufficient-engagement-what-that-actually-means-in-2026-ion), [RevenueCat](https://www-docs.revenuecat.com/blog/engineering/google-play-14-day), [ProAndroidDev](https://proandroiddev.com/how-to-get-12-testers-for-google-play-closed-testing-and-actually-pass-6a2ab52a0779) [일부 업체] |
| T8 | 클리앙 댓글 | **개인사업자 + D-U-N-S**로 조직 계정이면 테스트 요건 없음 | — | 우리는 이미 개인 계정·일정상 해당 없음(기록만) | T3과 같음 |

- 해외 r/androiddev 원문 스레드는 이번 검색에서 직접 열리지 않았다(검색이 업체 글로만 감). → 해외 쪽은 T7처럼 2차 자료로만 판단했다 [확인 필요].

### 배울 점
1. **목표 인원은 25~35명.** 실제로 통과한 국내 사례(T1 33명, T3 50명+)는 모두 12명의 2~4배였다. 키트의 20~25명은 하한으로 보고, 첫 주에 30명까지 받아도 된다.
2. **업데이트 2~3회는 넣는다.** 공식 요건은 아니지만 국내 후기 셋(T1·T3·T6)이 모두 테스트 중 업데이트를 했다. 키트의 '중간 빌드 최소화'와 충돌하지 않게 **작은 수정 빌드 2회(Day 5 전후·Day 10 전후)**를 미리 계획한다 — 바꾼 것이 곧 신청서 "테스트에서 배워 바꾼 것" 근거가 된다.
3. **품앗이는 '설치 여부가 보이는' 도구로.** 오픈카톡보다 안드메이트·스몰뎁피드백허브 같은 도구형이 이탈 관리에 낫다는 의견(T3). 대신 **받은 만큼 2일 안에 갚아야** 한다(andmate 규칙) → 팀 Android 기기 담당자를 정해야 한다.
4. **가입 단계를 줄인다.** 앱마다 그룹 가입을 시키면 이탈(T2). 우리는 그룹 하나·링크 하나·3단계 그림(키트 5절)으로.
5. 피드백 폼 응답 **최소 1건 이상, 가능하면 테스터 절반 이상**을 받아 신청서에 숫자로 쓴다.

### 피할 점
- 유료 대행(T4)·커피 쿠폰(T5): 쿠폰은 Play 정책의 '대가 제공'과 경계가 애매하고, 대행은 실기기·실사용 여부를 우리가 증명할 수 없다. 키트 원칙(대가 없음) 유지.
- 레딧 단독 모집(T3 두 번 거절) — 해외 테스터는 한국어 앱을 실제로 쓸 동기가 약하다 [팀 판단]. 보조 채널로만.

---

## 3. 커뮤니티 홍보 사례 (성공·역풍)

| # | 채널 | 사례 | 형식·타이밍 | 결과 | 출처 |
|---|---|---|---|---|---|
| C1 | TikTok | Locket(2022-01-01 출시) | 개발자가 회사 계정으로 사용 장면 영상 → 사용자들이 같은 소리로 따라 만듦. 영국 사용자 영상 하루 500만 뷰 | 1월 둘째 주 미국 앱스토어 1위, 1월 11일까지 200만 가입. 2월엔 42위로 내려옴 | [TechCrunch 2022-01-11](https://techcrunch.com/2022/01/11/locket-an-app-for-sharing-photos-to-friends-homescreens-hits-the-top-of-the-app-store), [Appfigures 2022-01-14](https://appfigures.com/resources/insights/20220114/5-new-year-new-widget-same-growth-strategy) |
| C2 | TikTok | Finch | 사용자가 스스로 만든 새(펫) 영상이 성장 대부분이라는 분석. 유료 광고·인플루언서 계약 없음이라는 주장 | 리뷰 50만+ ([Bustle](https://www.bustle.com/wellness/finch-app-review-features-price)) | 분석 글 [growthmap 팀 분석](https://growthmap-www.pages.dev/blog/finch-growth-teardown/) — 2차 분석, 창업자 이름도 출처마다 달라 신뢰 낮음 |
| C3 | 스레드 | 두쫀쿠맵(2026-01) | **일요일 밤**에 캡처 여러 장 + 만든 계기를 담담히 쓴 긴 글, 부족한 점(입점 카페 적음)도 솔직히 | 다음 날 퍼짐, 한 달 MAU 108만(토스 내부) | [앱인토스 2026-10-26](https://toss.im/apps-in-toss/blog/mini-app-threads-post-guide) |
| C4 | 스레드 | 야장맵·그늘로(2026) | 네 줄 글 + 캡처, "무료, 광고 없음" / 자기소개로 시작 + 동작 영상, "의견이 듣고 싶다" | 수치 비공개 | 같음 |
| C5 | 인스타 릴스 | 엔진 시뮬레이터(2026-10) | **개발 중 화면 녹화** + 짧은 피드백 요청(화면 구석에 개발용 주소가 보일 만큼 날것) | 65만 뷰+ | 같음 |
| C6 | 디시 인디게임 개발 갤 | 스펠봄버·이세계 모험가 길드 등 | **개발일지 연재**(번호 붙인 '#5') + 데모·출시 알림. 갤 공지: **"일지 없는 출시·홍보·테스트 요청 글 금지"** | 일지형은 추천 13~18, 조회 785~1,774 수준. 테스터 2명 확보(T1) | [196914](https://gall.dcinside.com/m/game_dev/196914), [182999](https://gall.dcinside.com/m/game_dev/182999). 공지 문구는 검색 요약으로 확인 [원문 확인 필요] |
| C7 | 디시 인디게임 개발 갤 | 달봄, '7일 만에 만든 모바일 게임' 1년 지표(2024-09) | 지표 공개형 정보글 | 조회 6,263·추천 25·댓글 52. 본문: 구글 광고 550만 원으로 약 3,000 다운로드(설치당 약 1,800원), **광고 끊으니 유입·매출 급감** | [168999](https://gall.dcinside.com/m/game_dev/168999) |
| C8 | Reddit r/CozyGamers | 규칙 스냅숏 | 개발자 홍보는 **주간 자기 홍보 스레드에 주 1회 댓글**, 그 밖 홍보는 삭제. 30일 1회 글 허용은 스냅숏마다 달라 불확실 | — | [미러 스냅숏](https://redlib.astrial.org/r/CozyGamers/comments/1jce5at/weekly_selfpromotion_thread) [공식 사이드바 확인 필요] |
| C9 | Reddit 전반 | '10% 규칙'(내 링크는 활동의 10% 이하)은 비공식 관행, 부계정·같은 글 여러 서브 도배 금지, 반복 위반은 계정 정지 | — | 업체 글 "계정 4개 정지당한 뒤 알게 된 것" | [Indie Hackers](https://www.indiehackers.com/post/i-got-4-reddit-accounts-banned-before-i-figured-this-out-c223ec73d6), [gleam 90/10](https://gleam.io/faq/marketing-and-growth-strategies/promotion/reddit-90-10-rule-explained) [업체] |
| C10 | Product Hunt | Whimscope(일요일 출시 22위), JobPilot(71위·업보트 4) 등 | 생활 앱은 PH 방문자와 대상이 다름 | 첫날 반짝 후 급감 | [Whimscope](https://www.producthunt.com/p/whimscope/we-launched-on-a-sunday-on-purpose-here-s-what-that-actually-got-us-2), [DEV JobPilot](https://dev.to/dmytrooriekhov/what-i-learned-launching-jobpilot-ai-in-7-days-as-a-solo-indie-maker-3blh) |
| C11 | 대학 앰배서더 | **BeReal**(2022) — 학생에게 돈 주고 파티·행사로 다운로드 유도, 추천 1명당 30달러 사례 | — | 성장 견인, 그러나 "바이럴처럼 보이게 만들어졌다"는 보도 | [TechCrunch 2022-04-22](https://techcrunch.com/2022/04/22/bereal-hype-or-hit-what-to-know-about-the-gen-z-photo-sharing-app-climbing-the-charts/amp), [Brown Daily Herald 2022-02](https://www.browndailyherald.com/article/2022/02/new-social-media-app-tells-students-to-bereal) |
| C12 | 더쿠(여초) | 공지: **바이럴 등 광고성 게시물 금지, 위반 시 영구 차단** | 회원들이 "주어 없이 올라온 광고 글"을 바로 의심 | 특정 앱 적발 기사는 못 찾음 | [더쿠 ktalk](https://theqoo.net/ktalk/4280203742) (검색 요약 [원문 확인 필요]) |
| C13 | 리뷰 조작(역풍) | Dash 개발자(2016) 리뷰 약 1,000건 조작 판정 → 앱·계정 삭제 | — | 계정 정지 | [MacRumors 2016-10-10](https://www.macrumors.com/2016/10/10/apple-dash-developer-fraudulent-reviews/) |

### 배울 점
1. **형식은 '만든 사람의 고백 + 실제 화면'.** 한국 스레드(C3~C5)·디시(C6) 모두 공통. "제가 만들었어요, 이런 이유로, 이게 실제 화면, 의견 주세요."
2. **디시 인디게임 개발 갤은 '개발일지'로만 들어간다.** 테스터 모집 글도 일지 안에 녹여야 규칙 위반이 아니다.
3. **일요일 밤**이 한국 스레드에서 잘 된 사례가 있다(C3, 1건이라 일반화 금지). Product Hunt도 일요일이 경쟁 낮음(C10).
4. 남이 따라 만들 수 있는 '틀'(Locket의 소리, Finch의 펫 자랑)을 주면 퍼진다 → **아침 꿈 카드 공유 틀**이 우리 몫.
5. 광고로 산 유입은 끊으면 끝난다(C7). 예산 0원 결정과 맞다.

### 피할 점
- **여초 커뮤니티(더쿠·인스티즈·네이트판)에 우리가 직접 쓰는 것.** 광고 영구 차단 규칙(C12) + "광고 냄새"에 민감. 거기는 **사용자가 스스로 올려 주는 곳**이지 우리가 올리는 곳이 아니다. 팀원·지인에게 "올려 달라" 부탁도 바이럴 조작으로 보일 수 있어 금지.
- 대가 주고 퍼뜨리기(C11 BeReal식) — 들키면 평판이 무너지고, 우리 세계관('벌·죄책감 없음', 정직)과 충돌.
- 같은 글을 여러 서브레딧·갤러리에 한꺼번에(C9).
- 생활·힐링 앱의 Product Hunt(C10) — 한국 소프트런칭에는 의미가 거의 없다. 세계 출시 때 다시 판단.

---

## 4. 캐릭터 계정 운영 사례

| # | 사례 | 빈도·형식 | 결과 | 배울 점 / 피할 점 | 출처 |
|---|---|---|---|---|---|
| K1 | **Duolingo 'Duo'** TikTok | 2023-01~10 표본 135편(대략 주 3~4편). 첫 대박은 **39번째 영상**(2021-09). 처음엔 마스코트 없이 여러 방식을 시험하다 마스코트로 정착 | 팔로워 약 800만 | 배울 점: **40편쯤은 반응 없을 각오**, 형식 실험. 피할 점: Duo의 '수동공격·죄책감' 톤은 몽망이 원칙과 정반대 — 절대 따라 하지 않는다 | [Elon Univ. 연구](https://www.elon.edu/u/academics/communications/journal/?p=4947), [Marketing Brew 2022-02-07](https://www.marketingbrew.com/stories/2022/02/07/mascots-might-be-the-key-to-a-successful-tiktok-strategy-for-brands), [Fast Company](https://www.fastcompany.com/90963949/duolingo-duo-owl-gen-z-obsessed) |
| K2 | **망그러진 곰**(인스타툰) | 힘을 뺀 낙서체 연재 | 단행본 소개 기준 팔로워 약 40만 | 캐릭터 그림체를 '편하게 그릴 수 있게' 단순화해야 오래 연재 가능 | [왓챠피디아 도서 소개](https://pedia.watcha.com/en/contents/b4MWanG) (성장 과정 자료는 못 찾음) |
| K3 | **심드렁큰**(인스타툰) | 직장인 공감 연재 → 콘진원 지원 전시·인터랙티브 콘텐츠·굿즈로 확장 | 오프라인 전시 | 캐릭터 계정이 '보는 것 → 해 보는 것'으로 넘어간 국내 예 | [벤처스퀘어](https://www.venturesquare.net/1075387/) |
| K4 | **Finch** | 앱스토어 설명이 'finchfam' 페이스북 그룹으로 안내, 미리보기·피드백 모으기 | 사용자끼리 펫 자랑 | 공식 계정보다 **사용자 모임**이 중심 | [App Store](https://apps.apple.com/app/id1528595748) |
| K5 | **필로**(pillo) 인스타 | 캐릭터 계정 | 12-02 기준 팔로워 11 | 출시 전 캐릭터 계정만으로는 사람이 모이지 않는다 | `../ip-video/README.md` 2절 |
| K6 | 스레드 운영 경험담 | 고정 글이 팔로우 전환에 좋다는 주장(근거 없음), 약 2개월 주기로 조회 등락 | — | 고정 글은 둔다, 수치 기대는 낮게 | [eopla 22739](https://eopla.net/magazines/22739) [1명] |

- 출시 전 인스타툰 팔로워를 먼저 모은 뒤 앱·게임을 낸 **국내 소규모 사례는 찾지 못했다.** 반대 방향(앱 → 캐릭터)도 수치가 공개된 사례가 없다.

### 배울 점
- 빈도는 **주 3~5회, 짧게, 같은 틀**. Duo도 "첫 대박 39편째"였다 → 출시 전 3주(약 12편)는 '틀 찾기' 기간으로 본다.
- 캐릭터는 말보다 **장면**으로. 우리 결정(몽망이 1인칭 대사 금지, 관찰자 시점)과 맞다.

### 피할 점
- 출시 전 캐릭터 계정에서 팔로워 수를 목표로 삼는 것(K5). 목표는 **알림 신청 수**와 **테스터 수**.
- 죄책감 유발 유머(K1의 'Duo가 너를 찾아간다' 류).

### AI 제작 표기 — 확인한 규칙
| 항목 | 내용 | 출처 |
|---|---|---|
| Meta(인스타·스레드) | 사실적인(photorealistic) AI 이미지·영상·소리는 **AI 라벨을 요구할 수 있고, 없으면 제재 가능**. 2026-12-02 보도: 실제 사진으로 오인될 수 있는 AI 콘텐츠는 공개 표시 필요 | [Meta 도움말](https://www.meta.com/help/artificial-intelligence/1783222608822690/), [TechCrunch 2026-12-02](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/) |
| 한국 AI기본법(2026-01-22 시행) | 표시 의무 주체는 **AI 사업자**, 결과물을 게시하는 일반 이용자는 대상 아님(보도). 딥페이크형은 명확히, 애니·웹툰형은 비가시 표시도 허용 | [뉴시스 2026-01-28](https://mobile.newsis.com/view/NISX20260128_0003493963), [뉴시스 2026-01-21](https://www.newsis.com/view/NISX20260121_0003485509) |
| 팀 결정 | 홍보용 AI 영상은 'AI 제작' 표기 기본(DECISIONS 1480행), 웹 랜딩 'AI로 그린 뒤 손질' 표시는 오너 보류(976행) | `DECISIONS.md` |

→ 우리 '현실 버전 몽망이'(펠트·봉제 재질 AI 영상)는 **실물 사진으로 오인될 수 있는 쪽**이라 Meta 라벨 대상이 될 가능성이 높다. 법 의무가 없어도 **매번 표기**하는 쪽이 안전하다(plan.md 3절 규칙).

---

## 5. 보도·인디 지원 창구

| 창구 | 지금 상태(조회 12-12) | 우리와 맞는가 | 출처 |
|---|---|---|---|
| **구글플레이 창구** | 8기 모집 2026-02-27~03-16(K-Startup), 업력 7년 미만 **개발사**, 100개사 선정, 최대 2억 원 | 9기가 비슷한 일정이면 **2027-02~03**. 사업자 필요 여부 [확인 필요] | [Google 코리아 블로그 모집](https://blog.google/intl/ko-kr/company-news/outreach-initiatives/2026changgooapplication/), [선정](https://blog.google/intl/ko-kr/company-news/outreach-initiatives/changgoo-program-2026-kickoff-kr/) |
| Google Play 인디 코너·Apple 피처링 추천 | 상시 양식 | 이미 초안 있음: Apple 01-19, Google 01-26~02-09 | `../featuring/README.md` |
| BIC·인디크래프트 2027 | 공고 전(예년 4~5월) | 봄 | `../featuring/korea-indie-events.md` |
| 국내 게임 매체 | 게임메카 하단 메일은 '고충처리'용(보도 제보용 아님). 인디 전용 제보 창구는 못 찾음 | 매체별 '보도자료' 주소는 오너가 사이트 하단에서 직접 확인 [확인 필요] | [게임메카](https://www.gamemeca.com/game.php) |
| 앱인토스 블로그 류 '메이커 인터뷰' | 토스는 미니앱 메이커를 인터뷰함 | 우리 앱은 앱인토스가 아니라 해당 없음. 같은 결의 '1인 개발 인터뷰' 뉴스레터(왓더앱 등)는 출시 뒤 제보 후보 | [앱인토스 인터뷰](https://toss.im/apps-in-toss/blog/jiwonnnnieee), [왓더앱](https://maily.so/whattheapp/posts/knrj1vd5rld) |
| 콘텐츠진흥원 | 이번 검색에서 2027 앱·인디 지원 공고 못 찾음 | 01월 공고 감시 [확인 필요] | — |

### 배울 점 / 피할 점
- 지원 사업은 모두 **봄**이다. 01-12 출시 주에는 언론보다 **플랫폼 편집팀(피처링 양식)**이 유일하게 바로 쓸 수 있는 공짜 창구다.
- 보도자료를 '고충처리' 메일 같은 엉뚱한 주소로 보내지 않는다.
