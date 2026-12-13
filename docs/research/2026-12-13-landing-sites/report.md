# 잘 만든 앱 사이트는 덜어 낸다: 랜딩 60여 곳 조사와 mongmang.ink 개선안

조사일 2026-12-13. 다섯 갈래 조사 노트(pillo.day와 한국 앱·스튜디오 14곳, 가상 펫 16곳, 코지·인디 게임 14곳, 저널·웰니스 19곳, mongmang.ink 감사)를 하나로 합쳤다. 새 조사는 하지 않았다.

읽는 법: 따로 표시가 없는 사실은 조사자가 페이지·응답·공식 문서에서 직접 확인한 관찰이다. "추론", "평가", "내 판단"이라고 쓴 문장은 관찰에서 끌어낸 판단이다. 문구 예시는 모두 "예시"라고 적었다. 팀 문서가 이미 계획한 일은 "이미 계획됨"으로 표시했다.

## 1. 결론 요약

잘 만든 앱 사이트는 더 넣어서가 아니라 덜어 내서 좋아 보인다. 첫 화면에는 캐릭터 한 마리, 한 줄, 부제 한 줄, 버튼 하나만 두고, pillo.day는 아홉 장면 전체의 고정 문구가 약 570자, 색은 미색·먹색·도장 붉은색 세 가지뿐이다. 첫 화면 아래는 기능 목록이 아니라 "내가 하는 일 → 기다림 → 돌아오는 것"의 시간 순서로 2~3단계 40~65단어 안에서 끝내고, 후기와 평점이 없는 새 앱은 "하지 않는 것"과 "글이 어디에 남는지"를 적어 신뢰를 만든다. mongmang.ink는 사실이 정확하고 가볍고(약 156KB) 접근성 기본도 갖췄지만, 버튼이 하나도 없고 유일한 행동 수단인 메일 주소가 라이브에서 가려져 있으며 그마저 화면 약 2.4장 아래에 있다. 하루 흐름과 사용 중 화면은 /facts로 넘어가야 나오고, 첫 화면 그림은 두 장뿐이다. 라이브에는 Cloudflare가 스크립트 태그 두 개를 넣고 있어 사이트 원칙과 어긋나므로, 디자인보다 이 결함을 먼저 고쳐야 한다. 팀이 이미 계획한 7섹션 개편안은 조사 결과와 방향이 같고, 보강할 곳은 네 가지다: 주 버튼을 무엇으로 둘지, 하루 3단계가 아침 꿈 카드로 끝나게 하는 것, 낱말과 꿈 카드를 한 쌍으로 보여 주는 것, 글자 크기 대비와 낙관 색 쓰기. pillo.day의 3D 캐릭터와 스크롤 연동은 조사 당시 "스크립트 0" 조건과 충돌해 뺐다. 오너가 12-13 저녁에 이 조건을 고쳐도 된다고 해서, 달라지는 것을 5절 끝에 덧붙였다.

## 2. 먼저 할 일

| 순서 | 무엇을 | 왜(근거 사례) | 팀 조건 | 새 자산 | 크기 |
|---|---|---|---|---|---|
| 1 | 라이브 결함 수리: 메일 주소 가림, Cloudflare 스크립트 주입, canonical 끝 슬래시, 아이콘 404 | 지금은 테스트에 참여할 방법이 사실상 없다. /facts의 "분석 도구를 쓰지 않아요"와도 어긋난다(3절) | 안. 원칙을 되찾는 일 | 없음(아이콘만 임시 그림 결정 필요) | 작음 |
| 2 | 첫 화면 안에 버튼 하나, 맨 끝에 한 번 더. 버튼 아래 조건 한 줄 | 한국 앱 7곳의 첫 버튼은 문서 높이 3~14% 지점, 끝 버튼은 78~95% 지점이다. mongmang은 유일한 행동 수단이 약 78% 지점에 한 번 있다(내 계산) | 안(버튼 모양 링크). 폼·그룹 링크 교체는 이미 계획됨. 주 버튼을 출시 알림으로 둘지는 오너 결정 | 없음 | 작음 |
| 3 | 하루 3단계와 아침 꿈 카드를 첫 화면 바로 아래로. 낱말과 꿈 카드를 한 쌍으로 | Finch 3단계 약 63단어, Neko Atsume 2문장 37단어, Daygram 3단계, pillo의 시간 순서 장면. 입력과 결과를 한 쌍으로 보여 준 펫 사이트는 없었다 | 안. 하루 3컷은 이미 계획됨(문장은 /facts에 있음) | 세로 캡처 3~4장(계획 M3, ~01-12). 앞당길지 결정 필요 | 중간 |
| 4 | 개인정보 3줄, 하지 않는 것, 짧은 FAQ를 첫 화면 페이지로 | Day One, Daylio, Stoic, Gentler Streak, Daygram, pillo가 전용 섹션으로 다룬다. 낱말을 손으로 써서 건네는 앱이라 평점만큼 중요하다(추론) | 안. 이미 계획됨(⑤⑥). 문장은 /facts 정본만 | 없음 | 작음~중간 |
| 5 | 품질감: 제목 크기 대비, 섹션 여백, 낙관 색 한 곳, 한지 결, 설명형 캡션, 전용 공유 그림 | 완성도 높은 쪽은 제목이 본문의 3.5~5배, 여백 90~130px. mongmang은 제목 28px에 본문 17px로 약 1.6배이고 낙관 색은 정의만 돼 있다 | 안(CSS). 웹폰트·영상은 설정 변경 필요 | 1200×630 공유 그림(이미 계획됨 Q5), 아이콘, 제목 붓글씨 그림(계획 없음) | 중간 |

## 3. 지금 라이브에서 고쳐야 하는 결함

디자인 개선과 별개다. 모두 2026-12-13에 라이브 응답과 360×740 렌더링으로 확인한 상태이고 ([mongmang.ink](https://mongmang.ink/)), "고치는 곳"의 일부는 추론이다.

| 결함 | 확인된 상태 | 왜 문제인가 | 고치는 곳 | 크기 |
|---|---|---|---|---|
| 메일 주소 가림 | 모든 페이지에서 주소가 "[email protected]"로 보이고 링크는 `/cdn-cgi/l/email-protection`이다 | 테스트 신청의 유일한 수단이 읽히지 않는다 | Cloudflare 메일 난독화 끄기. 로컬 빌드에는 `email_off` 주석이 이미 있어 다시 배포하면 고쳐질 가능성이 높다(추론) | 작음 |
| 스크립트 태그 주입 | Cloudflare가 `email-decode.min.js`와 Web Analytics `beacon.min.js` 태그를 넣는다. CSP가 둘 다 막아 콘솔 오류 2건 | "스크립트 0·추적 0" 원칙, /facts의 "분석 도구를 쓰지 않아요"와 어긋난다. 실제 전송은 CSP가 막는다 | Cloudflare 대시보드에서 Web Analytics 끄기(사이트 파일로는 못 고침) | 작음 |
| 끝 슬래시와 canonical 불일치 | `/en`, `/facts`, `/press`, `/privacy`가 308로 끝에 `/`가 붙은 주소로 넘어간다. canonical·hreflang·og:url·sitemap은 `/` 없는 주소다 | 검색 신호가 약해진다(추론) | 한쪽으로 통일. 빌드에서 주소 끝에 `/`를 붙이는 편이 호스팅 설정에 덜 기댄다(내 판단) | 작음 |
| 아이콘 404 | `/favicon.ico`, `/apple-touch-icon.png`가 404. 아이콘 링크·`theme-color` 없음 | 탭·홈 화면·검색 결과에서 식별이 안 되고 콘솔 오류 1건 | 아이콘 추가. 정식 아이콘은 선택 대기(M8)라 임시 그림을 쓸지 결정 필요 | 작음 |
| 공유 그림(OG) | 780×520 한 장을 전 페이지가 함께 쓴다. `og:image:width/height`, `twitter:image` 없음 | Meta 권장은 1200×630 이상·1.91:1·크기 태그 명시다 ([Meta](https://developers.facebook.com/docs/sharing/webmasters/images/)) | 크기 태그와 `twitter:image`는 지금 추가. 전용 그림은 이미 계획됨(Q5, 01-11) | 작음 |
| JSON-LD `offers` | `SoftwareApplication`에 가격 0원 `offers`가 들어 있다 | 팀 문서(`web-press.md`)는 넣지 않기로 했다. 리뷰가 없어 앱 리치 결과 자격도 없다 ([Google](https://developers.google.com/search/docs/appearance/structured-data/software-app)) | `offers` 삭제(이미 내린 결정의 미반영) | 작음 |
| 한국어 "겨울에 만나요" | 한국어 제목은 계절을 말하고 영어는 "Still in the making"이다 | "날짜 약속 0" 원칙과 긴장이 있고 두 언어가 어긋난다(추론) | 시기를 뺀 문장으로 맞추기. 시기를 말할지는 오너 결정(6절 C) | 작음 |
| 메일이 링크가 아님 | `mailto:` 없이 글자만 있고 페이지에 버튼이 0개다 | 누를 곳이 없다 | `mailto:` 링크 또는 버튼 모양 링크(2절 2번) | 작음 |
| 설명문 중복 | 한국어 첫 화면과 /facts의 description이 같은 95자. 영어는 208자 | Google은 같은 설명문을 여러 페이지에 쓰는 것이 도움이 되지 않는다고 한다 ([Google](https://developers.google.com/search/docs/appearance/snippet)) | 페이지별 문장, 영어 줄이기 | 작음 |
| 내비 터치 영역 | 내비 링크 높이 18px | WCAG 2.2의 24px 권고에 못 미칠 수 있다(추론, 줄 간격 예외 확인 필요) ([WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)) | 링크 안쪽 여백 늘리기 | 작음 |
| 빠진 내용 | 손가락으로 쓴다는 문장이 사이트 어디에도 없다(요청 Q4 미반영). /facts 최신 확인일은 2026-11-25 | 처음 온 사람이 입력 방법을 알 수 없다 | 하루 3단계 문장에 넣기, 테스트 시작 뒤 날짜 갱신 | 작음 |

## 4. 잘 만든 사이트들이 하는 것

### 첫 화면: 한 마리, 한 줄, 버튼 하나

정이 가는 첫 화면은 구성이 같다. 캐릭터 한 마리가 한 가지 일을 하고, 관계를 말하는 한 줄과 부제 한 줄, 버튼이 붙는다. Finch 소개 페이지는 새 한 마리가 하트 모양 새싹에 물을 주는 그림 옆에 "A little friend for you."와 스토어 배지 2개, 작은 글씨 "Core self-care is free"를 둔다 ([Finch About](https://finchcare.com/about-finch)). pillo.day는 자는 캐릭터 옆에 두 줄 제목, 한 문장, 버튼 하나다 ([pillo.day](https://pillo.day/)). Tiny Glade는 로고, 18단어 한 문장, 버튼 3개가 페이지의 전부다 ([Tiny Glade](https://pouncelight.games/tiny-glade/)). **헤드라인은 저널·웰니스 19곳에서 3~7단어, 부제는 4~20단어**였고 ([Day One](https://dayoneapp.com/), [Oniri](https://www.oniri.io/)), 게임 태그라인은 4~12단어였다 ([A Short Hike](https://ashorthike.com/)). 한국 감성 앱도 폰 화면보다 캐릭터를 첫 화면에 세운다. pillo, 하루콩, 루빗, 썸원, 코끼리가 그렇고 기기 목업을 첫 화면에 쓴 곳은 마보, Daygram, 열품타 세 곳이다 ([썸원](https://www.sumone.co/ko), [코끼리](https://kokkiri.kr/)). 반대로 Widgetable의 위젯 콜라주와 Tamagotchi의 수십 마리 키아트는 누구를 돌보는지 알 수 없다 ([Widgetable](https://widgetable.net/), [Tamagotchi](https://tamagotchi-official.com/us/)). 조사자의 추론으로는 첫 화면에서 마음이 가는 정도가 캐릭터 수와 반비례한다. 메뉴도 줄인다. pillo·썸원·마이루틴은 내비 메뉴가 아예 없다. mongmang은 360px 폭에서 내비 5개가 두 줄로 접혀 위 80px를 쓰고, 얼굴 그림은 328×219로 작게 나온다.

### 섹션 순서와 분량: 길이는 글이 아니라 여백이 만든다

한국 앱 10곳의 공통 순서는 헤더, 히어로, 기능 3~6개, 후기, 마지막 다운로드, 푸터다. 본문 글자 수는 분위기 중심(코끼리 약 600자, Daygram 약 1,200자, 썸원 약 1,500자)과 후기·요금 중심(하루콩 약 4,400자, 마이루틴 약 7,200자)으로 갈리고, 차이의 대부분은 후기가 만든다(추론) ([Daygram](https://daygram.app/ko), [하루콩](https://dailybean.app/ko)). 저널·웰니스 쪽은 8~15섹션이 많고 짧은 쪽은 How We Feel의 6~7섹션이다 ([How We Feel](https://howwefeel.org/)). 긴 페이지도 글은 적다. (Not Boring)은 약 19화면에 약 360단어, Structured는 약 20화면에 약 584단어다 ([(Not Boring)](https://notbor.ing/), [Structured](https://structured.app/)). 게임 사이트는 전체 20~350단어가 주류다. **pillo.day는 9장면, 약 14화면 높이에 고정 문구 약 570자**다. 팀이 계획한 7섹션은 이 범위 안에 있다.

### 문구: 하는 일, 기다림, 돌아오는 것

하루에 무엇을 하는지 잘 설명한 곳은 2~3단계로 끝낸다. Finch는 3단계 약 63단어이고 마지막 단계가 "your birb returns with a story to share"다. Neko Atsume는 두 문장 37단어로 할 일과 기다림·보상을 말한다 ([Neko Atsume](https://www.nekoatsume.com/en/)). Pokémon Sleep은 방법 대신 아침의 기대를 한 문장으로 말한다 ([Pokémon Sleep](https://www.pokemonsleep.net/en/)). 100단어를 넘긴 Pikmin Bloom(약 108단어)은 접기 버튼이, Dustbunny(약 194단어)는 6칸 격자가 필요해졌다 ([Pikmin Bloom](https://pikminbloom.com/), [Dustbunny](https://www.dustbunnygame.com/)). 조사자는 이를 "내가 하는 일 → 기다림 → 돌아오는 것"의 3박자로 정리했고, 마지막 박자가 빠지면 기능 목록으로 읽힌다고 봤다(추론). 노력이 적다는 점을 문장으로 내세우는 것도 반복된다. Neko Atsume는 "You only need to stare at the screen"이라 쓰고, Daygram의 제목은 "하루 한 장. 하루 한 줄."이다. 좋은 문구는 그 앱에만 쓸 수 있다. Voidpet의 "No limbs, just rage."는 다른 앱에 붙일 수 없지만 Widgetable의 "a vibrant space for love and connection"은 어디에나 붙는다 ([Voidpet](https://voidpet.com/)). 마지막 버튼 앞에는 첫 화면 문구를 되풀이하지 않고 새 한 줄을 쓴다. Oniri는 "Start your dream journal tonight.", pillo는 "오늘 밤부터 필로가 전화할게"다.

### 앱을 보여 주는 방식: 캐릭터가 앞, 화면은 증거

펫 장르의 상위 사례는 앱 스크린샷을 앞세우지 않는다. Finch 소개 페이지는 기능 카드 4장마다 그 기능을 하고 있는 같은 새를 그렸고, Kinder World와 Cats & Soup은 그림 한 세계로 페이지를 채운다 ([Kinder World](https://www.playkinderworld.com/), [Cats & Soup](https://www.catsnsoup.com/)). 스크린샷 9장을 늘어놓은 Adorable Home은 스토어 페이지의 반복처럼 읽힌다는 것이 조사자의 평가다 ([Adorable Home](https://hyperbeard.com/game/adorable-home/)). 한국 앱은 실제 화면을 기기 테두리 없이 옅은 그림자 카드로 띄운다(썸원, 마이루틴, 하루콩). 움직임은 작다. **한국 앱 10곳에서 GIF는 0개, 영상은 루티너리 한 곳**이었고 ([루티너리](https://www.routinery.app/ko)), 펫 사이트의 움직임도 떠다니는 나뭇잎이나 벌 정도였다. 게임 사이트는 다르다. 트레일러가 첫째나 둘째 블록에 오고 스크린샷은 4~9장으로 제한한다. Spiritfarer는 캐릭터별 짧은 무음 반복 영상에 정지 그림을 함께 둔다 ([Spiritfarer](https://thunderlotusgames.com/games/spiritfarer/)). pillo.day의 화면 전체 3D와 스크롤 연동은 60여 곳 가운데 예외에 가깝다. 펫 갈래 조사자가 본 범위에서는 실제 입력과 그에 대한 펫의 반응 결과물을 한 쌍으로 보여 준 곳이 없었다. 몽망이는 입력(낱말)과 출력(꿈 카드)이 분명해서 이 한 쌍만으로 제품을 설명할 여지가 있다(추론). 몽망이는 앱 화면 자체가 먹 그림이라, 실제 캡처를 테두리 없이 크게 쓰면 "캐릭터가 앞"과 팀 원칙 "실제 화면만"을 함께 지킬 수 있다(내 판단).

### 버튼: 위에 한 번, 끝에 한 번

한국 앱의 버튼 위치는 일정하다. 첫 버튼은 문서 높이 3~14% 지점(루빗 3%, 하루콩 7%, 루티너리 14%), 끝 버튼은 78~95% 지점이고, 헤더의 작은 버튼까지 2~3곳이다 ([루빗](https://www.roubit.me/ko)). 모바일 화면 아래에 붙어 다니는 고정 띠는 9곳 모두 없었다. 저널·웰니스 쪽은 무료로 시작하는 앱이 스토어 배지를, 구독 체험 중심 앱이 문구 버튼을 쓴다(추론). 버튼 옆에는 가격을 안심시키는 한 줄이 붙는다. Day One은 "Free to use. Better with the Gold plan."이다. **출시 전 사례는 거의 없다.** 조사한 앱이 모두 출시된 상태라 대기 명단이나 사전 등록을 랜딩에 둔 곳이 없었다. 직접 쓸 수 있는 선례는 pillo.day의 Android 안내 페이지 하나로, "구글 그룹 가입 → 테스터 되기 → 플레이 스토어 설치" 3단계로 베타 참여를 안내한다 ([pillo.day/android](https://pillo.day/android)). 인접 사례인 Habident의 베타 신청 양식은 메일을 무엇에 쓰는지와 글이 기기에 남는다는 점을 신청 지점에서 먼저 말한다(요약 도구로만 확인) ([Habident](https://tally.so/r/obpOEx)).

### 신뢰 요소와 프라이버시: 숫자가 없으면 방식으로 말한다

숫자가 있는 앱은 숫자 하나를 버튼 아래에 둔다(Finch "5.0 / 500k+ ratings"). 한국 앱 10곳 중 8곳에 후기 섹션이 있다. 후기도 숫자도 없이 버티는 쪽은 pillo, Daygram, How We Feel, (Not Boring)이다. Daygram은 "연속 기록, 피드, 팔로워가 없습니다"와 "기록은, 당신의 iPhone에"로, pillo는 "안심하고 이야기해요" 세 줄로 신뢰를 만든다. 사적인 글을 다루는 앱 가운데 설득력 있는 곳은 프라이버시를 전용 섹션으로 두고 작동 방식을 적는다. Daylio는 "We don't send your data to our servers", Gentler Streak는 "No user accounts. No servers.", Day One은 암호화와 언제든 내보내기를 적는다 ([Daylio](https://daylio.net/), [Gentler Streak](https://gentlerstories.com/gentlerstreak/)). Stoic은 예외를 숨기지 않는다. AI 기능을 켜면 글이 제공사로 간다고 랜딩에서 밝힌다 ([Stoic](https://www.getstoic.com/)). 조사자는 안심 문구가 네 질문에 답할 때 구체적으로 읽힌다고 정리했다(추론): 어디에 저장되나, 누가 읽을 수 있나, 팔거나 광고·AI 학습에 쓰나, 내보내기와 삭제가 되나. "secure data handling" 같은 방식 없는 표현은 오히려 틀에 찍은 인상을 준다 ([Dreams](https://getdreams.ai/)). 펫 사이트 가운데 이것을 첫 화면 근처에서 말하는 곳은 없었고, 대부분 푸터의 Privacy 링크로만 처리했다. 프라이버시를 내세우는 페이지의 첫 화면에 쿠키 동의 창이 뜨는 일도 흔했다(How We Feel, Stoic, Daylio, Tiimo). mongmang은 추적이 없어 창 자체가 없고, 이것은 그대로 장점이다(내 평가).

### FAQ: 5~7문항, 본문이 답하지 못한 질문만

저널·웰니스 19곳 중 8곳이 랜딩 안에 FAQ를 두고 문항 수는 5~11개다. 반복되는 주제는 많은 순서로 무료인가, 내 데이터는 안전한가, 나에게 맞는가, 기존 도구와 무엇이 다른가, 어떤 기기에서 되는가다 ([Bearable](https://bearable.app/), [Tiimo](https://www.tiimoapp.com/)). 가격 답의 좋은 틀은 "네, 무료입니다 + 무료로 되는 것 + 유료에서 더해지는 것"이다(추론). Day One, Stoic, Gentler Streak는 FAQ가 없지만 본문에서 이미 답한다. 한국 쪽에서는 루빗이 4문항과 "모두 보기"를 두고, pillo는 문의 페이지에 6개를 둔다. Google은 2026-05-07부터 FAQ 리치 결과를 검색에 표시하지 않으므로 ([Google](https://developers.google.com/search/docs/appearance/structured-data/faqpage)), FAQ의 값은 읽는 사람과 기계 판독에 있다.

### 푸터와 사업자 표기: 한국은 세 단계

한국 사이트의 푸터는 세 단계로 나뉜다. 마보·마이루틴·코끼리·열품타는 상호, 대표, 사업자등록번호, 주소, 통신판매업 신고번호까지 적는다. 루빗·썸원은 통신판매업 신고번호 없이 일부만 적는다. pillo·하루콩·Daygram은 약관, 개인정보처리방침, 문의 메일만 둔다 ([마보](https://www.mabopractice.com/), [열품타](https://www.yeolpumta.com/)). pillo는 사업자 정보(상호·대표자명·주소)를 랜딩이 아니라 문의 페이지 아래와 처리방침 본문에 둔다 ([pillo.day/support](https://pillo.day/support)). 해외 소규모 팀의 푸터는 Privacy, Terms, 문의, 소셜 1~2개가 기본이다. 언어 전환은 pillo·썸원·Daygram처럼 푸터의 글자 링크로 충분하다. 전자상거래법의 초기 화면 표시 의무가 물건을 팔지 않는 앱 소개 사이트에 적용되는지는 두 노트 모두 "분명하지 않다"고 적었다(9절).

### 품질감을 만드는 것: 크기 대비, 좁은 색, 한 가지 세계

저널·웰니스 조사는 1440px 화면에서 수치를 쟀다. **완성도 높은 쪽은 제목 60~88px에 본문 15~20px(3.5~5배), 섹션 위 여백 약 90~130px**이고, 평범한 쪽은 제목 28~48px에 본문 18~20px(1.5~2.5배), 여백 50~80px이다 ([Oniri](https://www.oniri.io/), [Daylio](https://daylio.net/)). 내밀한 주제에서는 세리프 제목 글꼴이 반복된다(How We Feel, Tiimo, Oniri, Elsewhere). 색은 좁다. pillo 3색, Tiny Glade 기본색 하나와 흰색, Old Man's Journey 면색 2개다. 그림은 붙이는 것이 아니라 페이지의 구조가 된다. **Tiny Glade(HTML 3.2KB)와 Old Man's Journey(6.6KB)는 스크립트 0개**로 배경 그림 한 장과 글자 몇 줄만 쓴다 ([Old Man's Journey](http://www.oldmansjourney.com/)). 반례는 Gris다. 게임의 미술 평판과 달리 사이트는 범용 템플릿이다 ([Gris](https://nomada.studio/gris-game/)). 펫 갈래 조사자의 평가로는 고급스러움이 그림의 화려함보다 일관성에서 온다. Kinder World는 메일 폼을 우체국 소품으로, Cats & Soup은 다운로드 버튼에 고양이를 매달아 버튼과 전환부까지 같은 손으로 그린 것처럼 보인다. 솔직한 한계 고지(Stoic의 AI 예외, Voidpet의 숫자 기준일 "as of December 2026")도 완성도 신호로 작동한다(추론).

### 흔한 실수: 방치와 도구 의존

유명한 앱의 사이트에서도 같은 실수가 나온다. 첫째는 방치다. Kinder World는 "© 2023"과 Early Access 문구가 그대로이고 HTML이 약 10.5MB다. Gris는 "now available"과 "later this year"가 한 페이지에 있다. Old Man's Journey는 HTTPS 인증서가 만료됐고, Bird Alone은 도메인이 사라졌다. 둘째는 도구 의존이다. Monument Valley는 스크립트 없이는 "Loading..."만 보이고, Hoa는 약 20단어를 보여 주는 데 HTML 432KB와 스크립트 53개를 쓴다 ([Hoa](https://www.hoathegame.com/)). 셋째는 생물보다 다른 것이 앞서는 것이다. Pikmin Bloom은 뉴스와 이벤트가, Sleepagotchi는 토큰과 투자사가 먼저 나온다. 넷째는 어긋난 숫자다. Rosebud는 히어로와 후기 섹션의 평점·사용자 수가 다르다 ([Rosebud](https://www.rosebud.app/)). 다섯째는 분위기만 있고 설명이 없는 것이다. Kinder World와 Cats & Soup은 그림은 뛰어나지만 매일 무엇을 하는지 홈에서 알 수 없다. 조사자의 추론으로는, 날짜가 드러나는 요소(연도, 출시 단계 문구, 글 목록)를 처음부터 홈에 두지 않는 편이 안전하다.

## 5. pillo.day 자세히 보기

pillo.day는 매일 밤 먼저 전화해 주는 음성 일기 앱 "필로"의 사이트다. 한국어·일본어·영어 세 판이 있다 ([pillo.day](https://pillo.day/)).

**구조.** 화면에 고정된 캐릭터 무대 위로 9장면이 지나간다. 데스크톱에서는 캐릭터가 왼쪽 절반, 문구가 오른쪽 절반이고, 모바일에서는 캐릭터가 화면 위 44%에 고정되고 문구가 그 아래 붙는다. 분기점은 900px 하나다.

| # | 장면 | 제목 | 화면에 놓인 것 |
|---|---|---|---|
| 1 | hero | 매일 밤, 필로가 먼저 전화해요 | 자는 캐릭터, 한 문장, 버튼 "App Store에서 받기" |
| 2 | ring | 정한 시간에 필로가 전화를 걸어요 | 수신 전화 카드. 캐릭터가 눈을 뜬다 |
| 3 | talk | 말하면, 들어 줘요 | 말풍선 4개가 차례로 나타난다 |
| 4 | diary | 통화가 끝나면, 일기가 돼요 | 일기 카드에 붉은 도장이 기울어 찍힌다 |
| 5 | pillog | 하루하루가 필로그에 쌓여요 | 달력에 도장이 0개에서 14개까지 찬다 |
| 6 | voices | 목소리를 골라 보세요 | 목소리 카드 3개와 듣기 버튼 |
| 7 | trial | 필로와 직접 이야기해 볼까요? | 웹 체험. 배경이 어두워진다 |
| 8 | safe | 안심하고 이야기해요 | 세 줄: 암호화·원본 미보관, 삭제, 힘든 날 안내 |
| 9 | end | 오늘 밤부터 필로가 전화할게 | 같은 버튼. 여기서만 반말 |

**왜 좋아 보이는가.** 조사자의 추론은 "장식이 아니라 뺀 것"이다. 폰 목업, 스크린샷, 스토어 배지 그림, 후기, 평점, 숫자, SNS 링크가 없다. 한 화면에는 캐릭터, 제목, 보조문, 카드 하나만 있다. 장면 순서는 기능 나열이 아니라 하룻밤의 시간 순서여서 스크롤이 곧 사용 시연이 된다. 색 변수는 배경 `#f4f2ed`, 카드 `#fffdf8`, 글자 `#2f2e33`, 보조 글자 `#8b8a8f`, 선 `#e2dfd8`, 도장 `#b84a3c`다. 글꼴은 Pretendard 하나, 제목은 굵기 800에 `clamp(30px, 8.4vw, 54px)`이고 보조문은 16~19px 회색이다 ([pillo.day CSS](https://pillo.day/assets/main-Cd4RDZpn.css)). 버튼은 헤더·첫 장면·끝 장면 세 곳에 있고 모두 자체 알약 모양이다. 동작 줄이기 설정을 CSS와 스크립트 양쪽에서 따른다.

mongmang의 색 변수 6개(종이, 카드, 먹, 옅은 먹, 선, 낙관)는 pillo의 6개와 역할이 같다. 다른 점은 pillo가 도장 색을 일기 카드와 달력에 실제로 쓰고, mongmang은 정의만 해 두었다는 것이다(두 노트를 견준 내 판단).

| 그대로 가져올 수 있는 것 | 조사 당시 조건으로는 가져올 수 없던 것과 이유 |
|---|---|
| 시간 순서 장면 구성(낱말 건넴 → 밤 → 아침 카드 → 쌓임) | three.js 3D 캐릭터: 약 575KB 스크립트. "스크립트 0"과 충돌 |
| 한 화면에 캐릭터, 제목, 보조문, 카드 하나 | 스크롤 진행도 연동 연출: 스크립트로 계산한다. CSS `animation-timeline: view()`로 일부만 대신할 수 있다(6절 A) |
| 장면당 40~140자, 전체 약 570자, 자랑 문구 없는 평서문 | 목소리 듣기와 웹 체험: 스크립트와 서버 호출 |
| 종이·먹·도장 3색과 도장 모티프(낙관) | 테마 전환 버튼과 기억: 스크립트와 저장소 사용 |
| "안심하고 이야기해요" 세 줄 | 쿠키 없는 방문 통계(Vercel Insights): "추적 0"과 충돌 |
| 버튼을 위와 끝에 반복, 끝에는 새 한 줄 | 자체 호스팅 웹폰트: `font-src 'self'`가 필요(6절 B) |
| Android 베타 3단계 안내 페이지 | UI 조각을 HTML로 다시 만들기: 몽망이 화면은 먹 그림이라 맞지 않고 "실제 화면만" 원칙과도 부딪힌다(내 판단) |
| 링크 3개와 언어 전환만 있는 푸터, 정지 그림 대비책 | 기기별 버튼 분기: 스크립트 |

### 12-13 추가: 스크립트 조건을 고치면 달라지는 것

오너가 12-13 저녁에 "팀이 지키는 조건 수정해도 좋아"라고 답했다. 위 표의 오른쪽 칸 가운데 스크립트 때문에 막혔던 것이 열린다. 아래는 총괄의 제안이고, 어디까지 쓸지는 몽망이 팀이 정한다.

| 항목 | 조건을 고친 뒤 | 드는 것 |
|---|---|---|
| 스크롤 연동 연출 | 할 수 있다. 장면마다 먹이 번지고, 낮에서 밤과 아침으로 배경이 바뀌고, 몽망이 자세가 바뀌는 식이다 | 자체 스크립트 작은 것 하나(크기는 만들기 전이라 모른다)와 장면 그림. CSP에 `script-src 'self'` 추가 |
| 움직이는 캐릭터 | 할 수 있다. 길은 둘이다. ① pillo처럼 3D 모델을 돌린다 ② 앱의 먹 그림을 그대로 쓰는 2D 프레임 애니메이션 | ①은 three.js 약 575KB(pillo 실측)와 몽망이 3D 모델이 필요하다. 모델이 있는지는 확인하지 못했다. ②는 앱과 같은 그림이라 화풍이 어긋나지 않는다 |
| 기기별 버튼 분기, 테마 전환 | 할 수 있다 | 작다 |
| 방문 통계 | 그대로 쓰지 않는다. /facts의 "분석 도구를 쓰지 않아요"는 방문자에게 한 약속이다 | 없음 |
| 목소리 듣기와 웹 체험 | 서버 호출이 필요해 이번 범위 밖이다 | 없음 |

**권하는 새 조건.** "스크립트 0"을 "자체 스크립트만, 외부 자원 0, 추적 0"으로 바꾼다. 스크립트를 꺼도 글과 그림이 다 보이고, 동작 줄이기 설정을 따르고, 첫 화면 그림이 스크립트를 기다리지 않게 한다. 이 세 가지를 지키면 지금의 가벼움과 개인정보 약속이 그대로 남는다(총괄 판단).

**순서.** 2절의 1~4번(결함 수리, 버튼, 하루 흐름, 안심시키는 말)은 그대로 먼저 한다. 연출은 5번(품질감)과 함께 간다. 화려한 연출이 있어도 누를 버튼이 없으면 방문자가 할 수 있는 일이 없기 때문이다.

## 6. mongmang.ink 개선안

### A. 팀 고정 조건 안에서 바로 되는 것

| 개선 | 구체 내용 | 계획 여부 |
|---|---|---|
| 라이브 결함 수리 | 3절 표 전체 | 일부(OG 그림, `offers`) |
| 버튼 모양 링크 | 첫 화면 안과 맨 끝에 `<a>` 하나씩. 낙관 색 `--seal`을 여기 한 곳에만 쓴다. 외부 주소 이동은 CSP가 막지 않는다(추론, 미시험) | 새 제안. 폼·그룹 링크 교체는 이미 계획됨 |
| 테스트 참여 3단계 | pillo처럼 "구글 그룹 가입 → 테스터 되기 → 설치" 순서를 글로 안내. 조건(14일, 만 14세, Play에 로그인된 Gmail)은 버튼 바로 아래 한 줄 | 보강 |
| 섹션 다시 짜기(7절 표) | 하루 3단계를 첫 화면 페이지로 옮기고 아침 꿈 카드를 넷째 박자로 잇는다(지금 3단계는 "재우기"에서 끝난다). 손가락으로 쓴다는 문장을 넣는다. 개인정보 3줄은 /facts 문장만 쓰되 네 질문(어디에 남나, 누가 읽나, 다른 데 쓰나, 지울 수 있나) 가운데 답할 수 있는 것을 고르고, 손글씨 인식이 어디서 처리되는지는 Stoic처럼 숨기지 않는다. FAQ는 `<details>` 4~5개 | 이미 계획됨(②⑤⑥, Q4). 아침 박자와 네 질문 틀이 보강점 |
| 낱말과 꿈 카드 한 쌍 | 실제 낱말 하나와 그날 아침의 카드 한 장을 나란히. 감정 낱말은 찍지 않는다는 팀 원칙을 따른다 | 새 제안 |
| 설명형 캡션 | "실제 앱 화면" 대신 alt에 있는 설명을 눈에 보이게 | 새 제안 |
| 글자 크기와 여백 | 제목을 pillo처럼 `clamp(30px, 8.4vw, 54px)` 수준으로 키우고 섹션 사이 여백을 넓힌다. 여백 수치(90~130px)는 데스크톱 측정값이라 모바일은 줄여서 시험한다 | 새 제안 |
| 머리 줄이기 | 머리에는 이름, 언어 전환, 작은 버튼만. 사실·프레스킷·개인정보 링크는 바닥으로 | 새 제안 |
| 한지 결과 느린 등장 | 작은 반복 타일 또는 CSS 그라디언트. 등장은 `@keyframes` 0.8~1.5초를 `prefers-reduced-motion: no-preference` 안에서만. 스크롤 등장은 `@supports (animation-timeline: view())`로 감싼다 ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline/view)) | 새 제안. 아트 검수 필요 |
| 얼굴 그림 크게 | `object-fit`으로 캐릭터가 크게 보이게 자르고 느린 숨쉬기 | 새 제안. RC 렌더 교체는 이미 계획됨(Q5) |
| 메타 | `og:image` 크기 태그, `twitter:image`, 페이지별 description, 첫 그림 `fetchpriority="high"` | 새 제안 |
| 바닥 | 링크 이름을 "개인정보처리방침"으로, 메일은 `mailto:`, 언어 전환 유지 | 보강. SNS 링크 2개는 이미 계획됨(⑦) |
| 프레스킷 | 12섹션 개편안은 조사한 프레스킷 틀(사실표, 설명, 배경, 특징, 영상, 그림 묶음, 로고, 제작진, 문의)과 같다. 밝은·어두운 배경용 로고와 1인 개발 배경 한 문단이 보강점 ([A Short Hike press](https://ashorthike.com/press/), [Usagi Shima presskit](https://usagishima.net/presskit/)) | 이미 계획됨 |

### B. 설정이나 조건을 조금 바꿔야 되는 것

| 개선 | 바꿀 것 | 메모 |
|---|---|---|
| 자체 호스팅 `<video>` | CSP에 `media-src 'self'`, 빌드에 영상 예산 검사 | /press용은 이미 계획됨. 첫 화면 페이지에 "글씨 → 몸" 클립을 쓰는 것은 계획에 없다. `poster`와 누르면 재생, 자동 재생 없음(Old Man's Journey 방식) |
| 움직이는 WebP/AVIF | 조건 변경 없음(`img-src 'self'`). 한 장 160KB 예산이 빠듯 | 실제 소재로 인코딩해 봐야 안다 |
| 붓글씨 제목 글꼴 | CSP에 `font-src 'self'` | 한글 글꼴은 서브셋 없이는 무겁다(출처 미확인). 제목 한두 줄만 그림이나 SVG로 두고 alt를 붙이면 A 안에서 된다. Sky는 한국어 손글씨 글꼴을 강조에만 쓴다 ([Sky](https://www.thatskygame.com/)) |
| 그림 예산 | 한 장 160KB·페이지 400KB 검사 | 캡처 3~4장을 더하면 걸릴 수 있다(추론). WebP/AVIF와 `srcset`을 먼저 |
| 출시 모드 묶기 | `SITE_MODE=launch`가 지금은 /privacy만 바꾼다 | 첫 화면 버튼·배지·문구 전환을 같은 스위치에 묶는다(추론) |

### C. 오너 결정이 필요한 것

| 결정 | 선택지와 근거 |
|---|---|
| 출시 시기 문구 | 지금 한국어판 "겨울에 만나요", 계획 초안의 "1월에 만나요"와 "2027년 1월 12일"은 "날짜 약속 0"과 부딪힌다. Apple도 날짜가 밀릴 수 있으면 마케팅에 넣지 말라고 권한다 ([Apple](https://developer.apple.com/app-store/pre-orders/)) |
| 주 버튼 | 계획안은 [출시 알림 받기]가 주 버튼이고 테스트 참여가 작은 글씨다. 감사 노트는 반대로 테스트 참여를 주 버튼으로 권한다. 테스터 12명·14일 연속이 출시의 선행 조건이고, 출시 알림 메일을 받으면 처리방침과 /facts를 고쳐야 하기 때문이다(추론). 메일을 받지 않는 대안은 채널 팔로우 링크다 |
| 방문 측정 | 추적 0을 지키면 계획의 `?src=` 링크는 어디에도 기록되지 않는다(추론). 경로를 세려면 채널 글이 폼의 미리 채운 주소로 바로 가거나 채널별 정적 페이지를 둔다. pillo는 쿠키 없는 통계를 쓴다 |
| 사용자 글 인용 | 한국 앱 10곳 중 8곳에 후기가 있지만 pillo와 Daygram은 없이 버틴다. 넣는다면 Voidpet처럼 다듬었다고 밝히는 각주를 붙인다 |
| 사업자 표기 | pillo 방식(랜딩 바닥은 최소, 문의·처리방침에 운영 주체)이 관찰된 최소선이다. 법 적용은 법률 확인이 필요하고 "실제 사람 정보 0"과 부딪힌다 |
| 만든 사람 이야기 | Usagi Shima는 1인 개발 배경 한 문단을 프레스킷에 둔다. 계획의 "만드는 손" 사진과 함께 "실제 사람 정보 0"의 경계다 |
| "벌 없음" 문장 | "빠진 밤이 있어도 괜찮아요."는 이미 계획됨(③). 약속 금지와의 경계라 /facts 정본에 있는 말만 쓴다 |
| 테스트 빌드 캡처 앞당기기 | 스토어 규격 7장(~01-12)을 기다리지 않고 웹용 캡처 3~4장을 먼저 쓸지. 지금 빌드 화면이 공개해도 되는 상태인지는 확인되지 않았다 |
| 임시 아이콘, SNS 채널, TestFlight 링크 | 얼굴 정사각 크롭을 임시 아이콘으로 쓸지, 채널 핸들(`sameAs`, 바닥 링크), TestFlight 공개 링크를 웹에 둘지(계획에서 확인 대기) |

## 7. 제안하는 첫 화면과 섹션 순서

계획된 7섹션을 바탕으로 둘을 더하고(3번, 8번) 순서 하나를 바꿨다(벌 없음을 두루마리 뒤로). 낮, 밤, 아침, 이레의 시간 순서를 먼저 끝내고 안심시키는 말로 넘어가기 위해서다(내 판단, pillo의 순서와 같다). 문구는 모두 예시이고, 앱의 정본 표현 "낱말 하나"를 썼다.

| # | 섹션 | 목적 | 그림·자산 | 문구 예시 | 근거 사례 | 계획 |
|---|---|---|---|---|---|---|
| 0 | 머리 | 이름과 언어 전환만 | 없음 | 예시: "몽망이 키우기 · English · 테스트 참여" | pillo, 썸원(메뉴 없음) | 새 제안 |
| 1 | 첫 화면 | 누구인지, 무엇을 하는지, 누를 곳 | 얼굴 그림을 크게(지금 `face.jpg`, 이후 RC 렌더) | 예시: "낮에 낱말 하나를 건네면, 몽망이가 밤사이 꿈을 꿔요." / "아침에 꿈 카드 한 장을 받아요." / 버튼 "Android 테스트에 함께하기" / 아래 한 줄 "Android 폰과 Play에 로그인된 Gmail이 필요해요. 만 14세부터, 14일 동안 함께해 주세요." | Finch About, pillo hero, Day One의 버튼 아래 한 줄 | 이미 계획됨(①). 계획 문구는 "오늘 밤 한 마디를 건네면, 아침에 꿈 한 장." |
| 2 | 하루는 이렇게 흘러요 | 하는 일과 기다림 | 세로 캡처 3장: 먹 갈기, 글씨, 밤 | 예시: "벼루에 먹을 갈아요." / "붓으로 낱말 하나를 써요. 손가락으로 쓰면 돼요." / "연적 물 한 방울로 재워요." | Finch 3단계 약 63단어, Daygram 3단계, Oniri 1·2·3 | 이미 계획됨(②) |
| 3 | 낱말 하나, 꿈 카드 한 장 | 돌아오는 것. 입력과 결과 한 쌍 | 아침 카드 캡처 1장과 그 전날의 낱말 | 예시: "어제 건넨 낱말" / "아침에 받은 꿈 카드" / "실제 앱 화면이에요." | Pokémon Sleep의 아침 문장, 펫 16곳에 없던 구성 | 새 제안 |
| 4 | 꿈 카드 두루마리 | 쌓이는 것 | `first-ire` 그림(이미 있음) | 예시: "첫 이레의 꿈 카드 일곱 장이 두루마리로 이어져요." | pillo pillog(도장 달력) | 이미 계획됨(④) |
| 5 | 빠진 밤 | 벌이 없다는 것 | 밤 화면 1장 | 계획 문구: "빠진 밤이 있어도 괜찮아요." | Gentler Streak "Streaks that celebrate rest.", Aloe Bud | 이미 계획됨(③). 순서만 뒤로 |
| 6 | 낱말은 어디에 남나요 | 프라이버시와 하지 않는 것 | 없음 | 예시: "이 사이트는 분석 도구를 쓰지 않아요." 나머지 줄은 /facts 문장 그대로 | Day One, Daylio, Gentler Streak, pillo safe, Daygram | 이미 계획됨(⑤) |
| 7 | 자주 묻는 것 | 남은 의문 4~5개 | 없음 | 예시 질문: "서예를 몰라도 되나요" / "무료인가요" / "iPhone에서도 되나요" | Bearable, Tiimo, 루빗 4문항 | 이미 계획됨(⑥) |
| 8 | 테스트에 함께해 주세요 | 참여 방법 3단계와 끝 버튼 | 없음 | 예시: "몽망이의 첫 밤들을 함께 지켜봐 주세요." / 같은 버튼 / "iPhone 테스트는 아직 준비하고 있어요." | pillo /android 3단계, 끝 버튼 앞 새 한 줄(Oniri, pillo) | 보강 |
| 9 | 바닥 | 법적 링크와 연락 | 없음 | 예시: "사실 · 프레스킷 · 개인정보처리방침 · 문의 · English" | pillo, Daygram | 이미 계획됨(⑦) |

**주 버튼이 바뀌는 순서.** 감사 노트의 추론을 옮겼다.

| 단계 | 주 버튼(하나) | 보조 | 공식 배지 | 출시 상태 문구 |
|---|---|---|---|---|
| 지금~비공개 테스트 | "Android 테스트에 함께하기" 글자 버튼. 첫 화면과 끝. 폼 링크 전에는 `mailto:`나 `#tester` | 사실·프레스킷 글자 링크 | 없음 | "준비 중" |
| 테스트 정원이 찼을 때 | 버튼을 내리거나 "테스트 모집은 마쳤어요" | 채널 팔로우 링크 | 없음 | "준비 중" |
| 사전 등록을 열 수 있을 때 | "Pre-register on Google Play" 공식 배지 | "iPhone은 준비 중" 글자 | Google 사전 등록 배지만 | 날짜 문구는 오너 결정 |
| 1.0(Android 먼저) | "Get it on Google Play" 배지 | "iPhone은 준비 중" 글자 | Google만 | 정본 문장 |
| iPhone도 출시 | 두 배지 나란히 | 프레스킷·사실 | 둘 다, Apple 상표 고지 한 줄 | — |

배지 규정에서 지켜야 할 것은 다음과 같다.

- 지금은 두 배지 모두 쓰지 않는다. Apple은 배지 허가를 "다운로드할 수 있는 앱"으로 한정하고, 비공개 테스트 앱은 Play 검색에도 나오지 않는다 ([Apple](https://developer.apple.com/app-store/marketing/guidelines/), [Play 테스트 트랙](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en)).
- 최소 높이는 Apple 40px, Google 28px이고 여백은 둘 다 배지 높이의 1/4 이상이다 ([Google 배지](https://partnermarketinghub.withgoogle.com/brands/google-play/google-play/lockups-icons-badges/)).
- 나란히 둘 때는 App Store 배지를 앞에, 둘 다 검은 판, 같은 높이(40px 이상)로 두면 두 회사 규정을 함께 만족한다(추론). 색을 바꾸거나 한지 톤으로 다시 그리는 것은 금지 사항이다. 배지 파일을 자체 호스팅하면 `img-src 'self'` 안이다(추론).
- 사전 등록은 나라별 최대 90일이고, 개인 새 계정은 테스터 12명·14일 연속 요건을 채운 뒤에야 연다. 테스트판을 설치한 사람은 출시 푸시 알림을 받지 못하므로 테스터에게는 따로 알린다 ([Play 사전 등록](https://support.google.com/googleplay/android-developer/answer/9859047?hl=en), [Play 테스트 요건](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)).
- Apple 문구 지침은 OS 이름 대신 "iPhone"을 쓰라고 한다. /facts의 "iOS, Android" 표기를 함께 본다.

## 8. 본보기로 삼을 사이트

| 사이트 | 배울 것 |
|---|---|
| [pillo.day](https://pillo.day/) | 시간 순서 장면, 종이·먹·도장 3색, 장면당 문구 분량, Android 베타 3단계 안내 |
| [Finch 소개 페이지](https://finchcare.com/about-finch) | 한 마리가 한 가지 일을 하는 첫 화면, 3단계 약 63단어, 기능마다 같은 캐릭터의 다른 자세 |
| [Daygram](https://daygram.app/ko) | 후기와 숫자 없이 "없는 것"과 저장 위치로 신뢰를 만드는 문장, 최소 푸터 |
| [썸원](https://www.sumone.co/ko) | 펫을 두 문장으로 소개하는 분량, 테두리 없는 화면 카드, 약 1,500자 구성 |
| [Tiny Glade](https://pouncelight.games/tiny-glade/) | 스크립트 0, HTML 3.2KB. 그림 한 장, 한 문장, 버튼 3개로 끝내는 한 화면 |
| [Old Man's Journey](http://www.oldmansjourney.com/) | 스크립트 0, 바닥에 고정한 그림 한 장, 포스터가 있는 누르면 재생 영상. HTTPS 인증서가 만료돼 있어 관리 실수의 예이기도 하다 |
| [Gentler Streak](https://gentlerstories.com/gentlerstreak/) | "All Data Stays on Your Device" 전용 섹션, 벌을 주지 않는다는 관점을 섹션 제목으로 쓰는 법 |
| [Stoic](https://www.getstoic.com/) | 프라이버시를 작동 방식으로 적고 예외(AI 처리)를 먼저 밝히는 문장 |

## 9. 확인하지 못한 것과 한계

- **모바일 폭.** 모바일로 본 것은 pillo·한국 앱 노트(390×844)와 mongmang 감사(360×740, 한 번)뿐이다. 펫 노트는 1280px, 저널 노트는 1440px 데스크톱만 봤다. 글자 크기·여백·버튼 위치 수치는 데스크톱 값이다.
- **렌더링.** 코지·인디 게임 노트는 서버 HTML과 CSS만 읽었고 화면을 보지 않았다. 첫 화면 구도, 색, 움직임의 체감은 추론이다. Monument Valley, Calm 등은 일부만 읽혔다.
- **품질 평가.** "좋다", "약하다"는 조사자의 주관이다. 전환율 같은 성과 자료와 외부 디자인 비평은 거의 찾지 못했다(One Page Love의 Alto's Odyssey 한 건).
- **수묵풍 사례 없음.** 수묵·동양화풍으로 만든 앱 랜딩은 한 곳도 찾지 못했다. 펫이 꿈을 꾼다는 설정을 내세운 랜딩도 없었다. 화풍 관련 제안은 다른 화풍에서 유추한 것이다.
- **출시 전 사례 없음.** 조사한 앱은 거의 모두 출시된 상태다. 비공개 테스트 신청을 랜딩에서 받는 사례는 pillo의 Android 안내와 요약으로만 본 Habident 양식뿐이다.
- **법률.** 전자상거래법 표시 의무가 이 사이트에 적용되는지는 법률 판단이 필요하다. 조문은 위키문헌 사본과 2차 자료로만 확인했고 국가법령정보센터 원문과 대조하지 않았다. 1.0의 수익 모델과 운영 주체에 따라 달라진다.
- **배지.** Google Play 배지의 현행 사용 조건과 상표 고지 문장을 현 공식 페이지에서 찾지 못했다. 사전 등록에 프로덕션 접근 승인까지 필요한지도 확정하지 못했다. 배지 파일을 프레스킷에 넣어도 되는지 확인이 필요하다.
- **미시험 추론.** `<a>` 이동과 `mailto:`가 현재 CSP에서 막히지 않는다는 판단, 움직이는 WebP가 160KB 안에 들어가는지, 실제 LCP, iOS Safari와 카카오톡 인앱 브라우저의 렌더, 공유 미리보기 모양은 시험하지 않았다. 카카오톡 미리보기 규격은 포럼 답변만 있다.
- **수치의 기준.** 한국 노트는 글자 수, 해외 노트는 단어 수로 셌고 내비·푸터 포함 여부도 다르다. 갈래끼리 직접 견주기 어렵다. 저널 노트의 일부 항목(후기 수, 로고 수 등)은 요약 도구의 집계다. 사이트가 스스로 적은 평점·다운로드 수는 스토어와 대조하지 않았다.
- **노트끼리 어긋난 곳.** ① 감사 노트(팀 `cases.md` 인용)는 pillo를 "출시 전, TestFlight 링크 두 번"으로 적지만, 12-13에 직접 본 pillo 노트에서는 버튼이 App Store로 간다. pillo는 이제 출시 전 사례가 아니다. ② 펫 노트의 제안은 "하루 한 문장"을 전제로 썼지만 사이트 정본은 "낱말 하나"(태그라인은 "한 마디")다. 이 보고서는 "낱말 하나"로 바꿔 옮겼다. ③ 펫·저널 노트는 출시 전 버튼으로 메일 한 칸 폼을 권하지만, 감사 노트는 메일 수집이 팀 조건과 처리방침에 걸린다고 본다. 6절 C로 넘겼다. ④ pillo 노트는 "스크롤에 따라 먹이 번지는 장면"을 권하고, 게임 노트는 스크롤 연동을 위험 쪽에 둔다. 이 보고서는 스크립트 없는 작은 등장만 권했다.
- **읽지 않은 것.** /privacy 본문, mongmang의 `/delete`와 `/m/{코드}` 뷰어는 범위 밖이다.

## 10. 출처

본문에 단 출처를 갈래별로 모았다. mongmang.ink 내부 사실은 감사 노트가 저장소 파일(`apps/web-static/…`, `docs/marketing/…`)과 라이브 응답에서 확인한 것이다.

- **mongmang.ink와 규정:** [mongmang.ink](https://mongmang.ink/) · [Apple 마케팅 지침](https://developer.apple.com/app-store/marketing/guidelines/) · [Apple 예약 주문](https://developer.apple.com/app-store/pre-orders/) · [Google Play 배지](https://partnermarketinghub.withgoogle.com/brands/google-play/google-play/lockups-icons-badges/) · [Play 사전 등록](https://support.google.com/googleplay/android-developer/answer/9859047?hl=en) · [Play 테스트 요건](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) · [Play 테스트 트랙](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en) · [Google 설명문](https://developers.google.com/search/docs/appearance/snippet) · [Google 앱 구조화 데이터](https://developers.google.com/search/docs/appearance/structured-data/software-app) · [Google FAQPage](https://developers.google.com/search/docs/appearance/structured-data/faqpage) · [Meta 공유 그림](https://developers.facebook.com/docs/sharing/webmasters/images/) · [WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) · [MDN animation-timeline: view()](https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline/view) · [web.dev 동작 줄이기](https://web.dev/articles/prefers-reduced-motion) · [전자상거래법 사본(위키문헌)](<https://ko.wikisource.org/wiki/전자상거래_등에서의_소비자보호에_관한_법률_(제21312호)>) · [볼타 인사이트](https://bolta.io/insight/website-footer-business-information)
- **pillo.day와 한국 앱:** [pillo.day](https://pillo.day/) · [pillo Android 안내](https://pillo.day/android) · [pillo 문의](https://pillo.day/support) · [pillo CSS](https://pillo.day/assets/main-Cd4RDZpn.css) · [하루콩](https://dailybean.app/ko) · [루빗](https://www.roubit.me/ko) · [썸원](https://www.sumone.co/ko) · [루티너리](https://www.routinery.app/ko) · [마보](https://www.mabopractice.com/) · [마이루틴](https://myroutine.today/ko) · [코끼리](https://kokkiri.kr/) · [Daygram](https://daygram.app/ko) · [알라미](https://alar.my/) · [열품타](https://www.yeolpumta.com/)
- **가상 펫·동반자:** [Finch](https://finchcare.com/) · [Finch About](https://finchcare.com/about-finch) · [Neko Atsume](https://www.nekoatsume.com/en/) · [Kinder World](https://www.playkinderworld.com/) · [Cats & Soup](https://www.catsnsoup.com/) · [Usagi Shima](https://usagishima.net/) · [Voidpet](https://voidpet.com/) · [Dustbunny](https://www.dustbunnygame.com/) · [Pokémon Sleep](https://www.pokemonsleep.net/en/) · [Pikmin Bloom](https://pikminbloom.com/) · [Tamagotchi](https://tamagotchi-official.com/us/) · [Widgetable](https://widgetable.net/) · [Adorable Home](https://hyperbeard.com/game/adorable-home/) · [Aloe Bud](https://aloebud.app/) · [Sleepagotchi](https://sleepagotchi.com/)
- **코지·인디 게임:** [Tiny Glade](https://pouncelight.games/tiny-glade/) · [A Short Hike](https://ashorthike.com/) · [Alto's Odyssey](https://altosodyssey.com/) · [Old Man's Journey](http://www.oldmansjourney.com/) · [Sky](https://www.thatskygame.com/) · [Gris](https://nomada.studio/gris-game/) · [Unpacking](https://www.unpackinggame.com/) · [Spiritfarer](https://thunderlotusgames.com/games/spiritfarer/) · [Kind Words](https://popcannibal.com/kindwords/) · [Monument Valley](https://www.monumentvalleygame.com/) · [Hoa](https://www.hoathegame.com/) · [CSS-Tricks 질감](https://css-tricks.com/grainy-gradients/)
- **저널·웰니스:** [Day One](https://dayoneapp.com/) · [Stoic](https://www.getstoic.com/) · [How We Feel](https://howwefeel.org/) · [Daylio](https://daylio.net/) · [Bearable](https://bearable.app/) · [Oniri](https://www.oniri.io/) · [Gentler Streak](https://gentlerstories.com/gentlerstreak/) · [Opal](https://opalapp.com/) · [Structured](https://structured.app/) · [(Not Boring)](https://notbor.ing/) · [Tiimo](https://www.tiimoapp.com/) · [Rosebud](https://www.rosebud.app/) · [Elsewhere](https://elsewhere.to/) · [Dreams](https://getdreams.ai/) · [Habident 베타 양식](https://tally.so/r/obpOEx)
