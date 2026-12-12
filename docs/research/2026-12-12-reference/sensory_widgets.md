# 코지 모바일 앱의 '게임 필': 모션·마이크로 인터랙션·햅틱·사운드·위젯

> 조사 시점 2026-12-12. 1차 출처(Apple HIG·WWDC·Android Developers)를 우선했다. 사례 앱 다수(Sky, Monument Valley, Neko Atsume, Tamagotchi Uni, Pokémon Sleep, Gentler Streak, Widgetsmith, Headspace/Calm)는 이번 회차에 1차 출처를 확보하지 못해 각 Gaps에 적었다. 출처 없는 내용은 Inferences나 Gaps에만 두었다.

## 1. 아이들 애니메이션과 '살아 있음'의 원칙 (2차 모션, 무작위성, 터치 반응)

### Takeaway
고정 주기 루프는 금방 기계적으로 보인다. 깜빡임과 잔동작을 **무작위 간격으로 겹치고 다른 동작(시선·고개)에 묶어** 루프를 숨기는 것이 업계 공통 원칙이다. 다만 "몇 초 간격"처럼 권위 있는 단일 수치는 찾지 못했다. 피드백 모션은 짧고 정확하게, 자주 일어나는 상호작용에는 모션을 최소화하고, 언제든 끊을 수 있어야 한다(Apple HIG).

### Cited Findings
- "최소 2초마다 깜빡여야 살아 보인다"는 규칙은 낡은 개념이다. 깜빡임은 고개 돌림의 중간이나 끝에 두는 편이 자연스럽고, 아예 깜빡이지 않아야 할 때도 있다. — [Animation Mentor](https://www.animationmentor.com/?p=10065)
- 루프 애니메이션은 눈이 반복 패턴을 알아채는 순간 인공적으로 느껴진다. 목적 있는 무작위성을 아이들 사이클에 넣으라. — [DEV: Programming natural idle character animations](https://dev.to/arkfuldodger/programming-natural-idle-character-animations-4l0g)
- Adobe Character Animator는 깜빡임 '무작위성' 파라미터를 따로 둔다. 0%면 일정 간격, 값이 높을수록 주기가 불규칙해진다. — [Adobe Help: Behaviors](https://helpx.adobe.com/adobe-character-animator/desktop/behaviors/learn-more-about-behaviors/body--auto-animating-.html)
- 잔동작(fidget)을 블렌딩·오버랩해 캐릭터가 완전히 멈추지 않게 하면 루프 이음매가 숨는다. — [AnimSchool blog: Breathing Life into Idle Animations](https://blog.animschool.edu/2024/06/14/breathing-life-into-idle-animations)
- Duolingo 캐릭터 시스템은 아이들 상태에서 고개 끄덕임·깜빡임·눈썹 움직임을 재생한다. 단어를 탭하면 캐릭터가 그 단어를 말하며 입모양을 맞추고, 사용자가 먼저 문제를 끝내면 말을 제때 멈춘다. 사용자 행동이 캐릭터 동작보다 우선한다. — [Duolingo Blog: World character visemes](https://blog.duolingo.com/world-character-visemes)
- Apple HIG(Motion): "모션을 위한 모션을 넣지 말 것", "피드백 애니메이션은 짧고 정확하게", "앱에서 자주 일어나는 UI 상호작용에는 모션을 넣지 말 것", "사람이 애니메이션 종료를 기다리지 않게, 모션을 취소할 수 있게 할 것". 게임은 30~60fps 유지를 권한다. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Apple HIG(visionOS 항목): 약 0.2Hz(주기 약 5초) 지속 진동에 사람이 특히 민감하니 피하고, 필요하면 진폭을 낮게 유지하라. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- (Not Boring) Habits의 접근은 게임에서 쓰는 햅틱·사운드·파티클 같은 원칙과 기법을 체크박스 같은 기본 동작에 가져오는 것이다. — [Apple Developer: Behind the Design (Not Boring) Habits](https://developer.apple.com/news/?id=9ab1g4r3)

### Inferences
- 몽망이의 호흡 아이들은 주기가 일정한 사인파라 '루프 감지'에 가장 취약하다. 호흡 주기를 ±10~20% 범위에서 매 사이클 흔들고, 깜빡임은 시선 이동 직후에 일어날 확률을 높이는 '사건 연동형'으로 바꾸는 편이 원칙에 맞다(수치는 추정이며 실기 튜닝 필요).
- 호흡 주기가 약 5초면 HIG가 짚은 0.2Hz 대역에 걸친다. visionOS 맥락의 경고이고 진폭이 작은 2D라 위험은 낮지만, 진폭을 작게 유지할 근거는 된다.
- Duolingo의 "사용자가 끝내면 캐릭터가 멈춘다"는 원칙은 몽망이의 3초 답 제스처에도 그대로 쓸 수 있다. 사용자가 탭하면 즉시 끊고 넘어가야 한다.

### Gaps
- "Juice it or lose it"(Jonasson & Purho) 원문이나 정리본을 검색으로 확보하지 못했다. 트위닝·스쿼시·화면 흔들림의 구체 수치는 인용하지 않았다.
- Sky, Monument Valley, Neko Atsume, Tamagotchi Uni, Pokémon Sleep의 아이들·터치 반응 타이밍(ms)을 다룬 1차 자료를 찾지 못했다.
- Duolingo의 Rive 상태 머신 구조(입력 수, 블렌드 방식): 상위 노출 자료는 대부분 Duolingo와 무관한 프리랜서 홍보 글이라 제외했다.

## 2. 햅틱 설계 (Apple HIG/Core Haptics, Android, 시그니처 햅틱, 강도·주파수, 배터리·피로)

### Takeaway
양 플랫폼의 공통 원칙은 다섯 가지다. (1) 인과가 분명한 곳에만 쓴다. (2) 같은 의미에는 같은 패턴을 쓴다. (3) 애니메이션의 강도·날카로움과 맞춘다. (4) 빈번한 이벤트는 아주 약하게, 중요한 이벤트는 강하게 한다. (5) 짧은 transient를 우선하고 길게 이어지는 진동은 피한다. Android는 "윙윙거리는(buzzy) 햅틱을 쓸 바에는 아예 쓰지 말라"고 못박는다.

### Cited Findings
- HIG 원칙: 시스템 패턴은 문서상의 의미대로만 쓸 것, 일관된 인과 관계를 만들 것, 다른 피드백을 보완할 것("햅틱의 강도·날카로움을 동반 애니메이션의 강도·날카로움과 맞춘다"), 남용 금지("가장 좋은 햅틱은 의식하지 못하지만 끄면 아쉬운 것"), 앱에서는 이산 이벤트에 짧은 햅틱을 우선할 것, 끌 수 있게 할 것, 카메라·자이로·마이크 사용 중에는 방해하지 않을 것. — [Apple HIG: Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics.md)
- Core Haptics의 구성 요소는 transient(짧은 탭)와 continuous(지속 진동)이고, 각각 intensity(세기)와 sharpness(날카로움)를 갖는다. sharpness가 낮으면 "부드럽고 둥글고 유기적", 높으면 "또렷하고 정밀하고 기계적"인 느낌이다. — [Apple HIG: Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics.md)
- iOS 기본 생성기: Notification(success/warning/error), Impact(light/medium/heavy/rigid/soft; soft는 "부드럽거나 유연한 객체의 충돌"), Selection(값 변경 중). — [Apple HIG: Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics.md)
- WWDC19 「Designing Audio-Haptic Experiences」의 3원칙은 Causality(원인이 분명할 것), Harmony(보이는 대로 느껴질 것), Utility(가치가 있을 때만)다. 동기화가 "마법이 일어나는 곳"이고, 지연을 주면 착시가 깨진다(수치 임계값은 제시하지 않음). 사운드와 햅틱이 같은 걸 연주할 필요는 없지만 템포는 같아야 한다. 연속 transient는 첫 번째가 잘 지각되지 않는다(4번 친 것을 3번으로 인지하는 'ghosting'). 램프업 후 사운드 직전에 끊으면 '작용-반작용' 느낌이 난다(Apple Watch 알람). 차분한 심장박동형 요소와 주의를 끄는 맥동형 요소에는 다른 피드백이 어울린다. — [WWDC19 Session 810](https://developer.apple.com/videos/play/wwdc2019/810)
- Apple Pay 확인음은 "너무 행복"하거나 "너무 거친" 후보를 걸러 "심각하지 않으면서 분명히 확인인" 소리로 골랐다. — [WWDC19 Session 810](https://developer.apple.com/videos/play/wwdc2019/810)
- WWDC21 「Practice audio haptic design」은 방패 획득 예시로 transient와 continuous 에셋을 비교해 시청각과 햅틱을 맞추는 실습을 다룬다. — [WWDC21 Session 10278](https://developer.apple.com/videos/play/wwdc2021/10278)
- Android: "적을수록 좋다. 과도한 진동은 손을 무감각하게 만들고 사용자가 햅틱을 통째로 끄게 만든다." 햅틱을 clear / rich / buzzy로 분류하고, "터치 피드백에서 buzzy와 무햅틱 중 하나라면 무햅틱을 택하라"고 한다. — [Android Developers: Haptics design principles](https://developer.android.com/develop/ui/views/haptics/haptics-principles)
- Android: 가능하면 `HapticFeedbackConstants`(시스템 일관성, 기기별 fallback)를 쓰고, 그다음은 `VibrationEffect.Composition` 프리미티브를 쓴다. 레거시 `createOneShot`/`vibrate(long)`은 피하라. 좋은 키클릭 햅틱은 10~20ms인데, 액추에이터는 입력이 끝난 뒤에도 20~50ms 더 울릴 수 있다. — [Android Developers: Haptics design principles](https://developer.android.com/develop/ui/views/haptics/haptics-principles)
- Android: 빈번한 이벤트(스크롤 등)는 아주 미세하게, 중요한 이벤트는 더 강하게 하고, 목표에 가까워질수록 tick 진폭을 점점 키우는 패턴을 권장한다. 시각·오디오와 어긋난 햅틱은 "액추에이터가 고장 난 것"처럼 느껴질 수 있다. rich 햅틱은 지원 기기가 적으니 fallback이 필수다. — [Android Developers: Haptics design principles](https://developer.android.com/develop/ui/views/haptics/haptics-principles)
- (Not Boring) Weather: App Store 에디터가 "겨우 알아챌 만한(just-noticeable) 햅틱"과 고음질 효과음을 칭찬했다. 최근 버전은 사운드를 '항상 켬(무음 모드 무시) / 켬(무음 모드면 재생 안 함) / 끔' 3단계로 고르게 한다. — [App Store: (Not Boring) Weather](https://apps.apple.com/us/app/id1531063436?l=en-us); [App Store Story](https://apps.apple.com/us/story/id1556321408)

### Inferences
- 몽망이의 '햅틱 문법'은 HIG와 WWDC19 원칙에 그대로 대응한다. 먹 갈기(롱프레스)는 continuous 성격이고, 쓰다듬기·인사 획은 transient 성격이다. 수묵·유기체 콘셉트라면 sharpness를 낮게(soft/light 계열) 가져가는 것이 Harmony 원칙에 맞다.
- 먹 갈기 롱프레스는 Android의 "목표에 가까워질수록 강해지는 tick" 패턴의 전형적인 적용처다. 갈수록 진하게, 완성 시점에만 한 번 또렷하게 주는 식이다.
- ghosting 때문에 연속 쓰다듬기 tick은 첫 tick이 묻힌다. 의미 있는 단발은 앞에 약한 프라이머를 두거나, 연속 tick 간격을 넓히는 쪽을 검토할 만하다.
- 배터리 소모에 대한 수치 자료는 찾지 못했다(Gaps). 가이드라인이 경고하는 비용은 배터리보다 '피로 → 사용자가 꺼버림'이다.

### Gaps
- 햅틱이 배터리에 미치는 영향에 대한 Apple/Google 공식 수치는 찾지 못했다.
- 정량 기준(초당 최대 햅틱 횟수, 최소 간격 ms)을 제시한 공식 문서는 없다. HIG는 "사용자 테스트로 균형을 찾으라"고만 한다.
- Sky·Alto·Pokémon Sleep의 시그니처 햅틱 사례는 1차 자료를 확보하지 못했다.
- expo-haptics가 Android `HapticFeedbackConstants`와 Composition 프리미티브를 어디까지 노출하는지는 이번에 문서로 확인하지 않았다(개발실 확인 필요).

## 3. 사운드 (앰비언트 루프, 음소거 비율, 시각 단서로 대체)

### Takeaway
모바일 사용자 상당수가 소리를 끄고 쓴다. 다만 비율은 출처에 따라 약 50%에서 90% 이상까지 벌어지고 방법론도 불투명하다. 설계 기본값은 "소리 없이도 완결되는 경험 + 사운드는 보너스"로 두는 것이 안전하다. 양질의 사례(Not Boring, Alto)는 사운드를 별도 작곡가가 이벤트마다 설계하되, 무음 모드 존중 옵션을 둔다.

### Cited Findings
- TapResearch 설문(2022, 약 2,400명)에서는 "게임 사운드를 켜고 한다"는 응답이 8%에 그쳤다. 같은 회사의 다른 글은 "91% 이상이 소리를 끄고 한다"고 써서 수치가 서로 다르고, 방법론은 확인하지 못했다. — [TapResearch: How Sound Preferences Impact Player Engagement](https://blog.tapresearch.com/how-sound-preferences-impact-player-engagement)
- 반대 방향 데이터도 있다. 2013년 무렵 Appington 데이터로는 73%가 볼륨 10% 이상으로 게임을 했다(미국 78%, 영국 58%, 중국·한국 90%). 오래된 자료이고 '음소거' 정의도 다르다. — [Destructoid](https://destructoid.com/73-of-mobile-gamers-play-with-the-volume-on); [TouchArcade](https://toucharcade.com/?p=144198)
- Apple HIG: 모션을 정보 전달의 유일한 수단으로 쓰지 말고 햅틱·오디오로 보완하라(역으로 사운드도 유일 수단이 되면 안 된다는 같은 논리). — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- (Not Boring) Weather는 사운드 디자이너 Thomas Williams가 비·눈·천둥·우박 등 날씨 이벤트마다 오리지널 오디오를 만들었다. — [App Store Story](https://apps.apple.com/us/story/id1556321408)
- Alto's Odyssey: Todd Baker가 코어 사운드스케이프·효과음·메인 테마를, Torin Borrowdale이 Zen Mode 음악을 맡았다. Zen Mode 트랙 "A Moment of Tranquility"와 휴식용 앰비언트 "Window to a World"가 있다. 리뷰어는 Zen Mode가 명상처럼 작동한다고 평했다. — [CGMagazine 인터뷰](https://www.cgmagonline.com/interviews/interview-with-the-team-behind-altos-odyssey); [Tools and Toys](https://toolsandtoys.net/?p=34707)
- Todd Baker는 음악과 사운드 디자인을 하나의 '총체적(holistic)' 분야로 다룬다(Monument Valley 2 인터뷰). — [Audiokinetic blog](https://audiokinetic.com/en/blog/behind-the-beautiful-sound-of-monument-valley-2-with-todd-baker)

### Inferences
- 사운드가 꺼진 다수에게는 햅틱과 시각이 '소리'를 대신해야 한다. 예컨대 먹 갈기의 사각거림은 미세한 먹 번짐 파티클과 저-sharpness 연속 햅틱으로, 잉크 방울 마시기의 '꿀꺽'은 몸통 표면 잔물결 한 번으로 표현할 수 있다. 단, 몸 형태·크기 불변 제약 안에서 표면 텍스처나 농담만 쓴다.
- Not Boring처럼 '무음 모드 존중'을 기본값으로 두면 사운드를 켠 소수에게만 보너스를 주면서 불쾌감을 피할 수 있다.

### Gaps
- King의 GDC 2024 발표에서 "오디오를 쓰지 않는 플레이어가 약 50%"였다는 언급은 검색 요약으로만 확인했고 원문 URL은 확보하지 못했다.
- 코지·웰니스 앱(Finch, Headspace/Calm) 한정 음소거 비율은 찾지 못했다.
- Headspace/Calm의 앰비언트 루프 길이·크로스페이드 수치는 찾지 못했다.

## 4. 위젯과 Live Activities (바이럴 사례, iOS 갱신 예산, 인터랙티브 위젯, Android, 홈 화면에 남는 콘텐츠)

### Takeaway
위젯이 홈 화면에 남는 이유는 "매번 볼 때마다 달라져 있음"(Finch의 살아 있는 펫, Locket의 친구 사진)이다. 이름만 보여주는 정적 위젯은 Android 품질 기준으로도 저품질(Tier 3: 콘텐츠가 늘 낡음)에 해당한다. iOS는 자주 보는 위젯이 하루 약 40~70회 갱신 예산을 받는데, 이 값은 고정이 아니라 동적이다. 그래서 '실시간 애니메이션'이 아니라 **타임라인에 미리 심어둔 하루 상태 변화**로 살아 있음을 연출해야 한다.

### Cited Findings
- **Locket Widget**: Matt Moss가 여자친구 선물로 만들어 2022-01-01에 출시했다. TikTok UI 시연 영상이 바이럴되면서 미국 App Store 전체 1위에 올랐고, 약 2주 만에 200만 명 이상이 가입했다. 이후 다운로드 2,000만 이상, 누적 투자 1,250만 달러. — [TechCrunch 2022-01](https://techcrunch.com/2022/01/11/locket-an-app-for-sharing-photos-to-friends-homescreens-hits-the-top-of-the-app-store); [TechCrunch 2022-08](https://techcrunch.com/2022/08/02/locket-app-that-lets-yor-post-photos-to-your-loved-ones-homescreens-raises-12-5m); [TechCrunch 2025-11](https://techcrunch.com/2025/11/03/lockets-social-app-is-picking-up-steam-with-gen-alpha). 2022 App Store Award(Cultural Impact). — [App Store Awards 2022](https://apps.apple.com/us/story/id1647059807)
- **Finch 위젯**: 사용자가 꾸민 펫(옷·소품·방·환경)이 위젯 안에서 '살아 있고', 진화·계절에 따라 모습이 바뀐다. 상태는 세 가지다. "In Progress"(6시간 타이머 모험 중), "Completed"(돌아와 보상 수령), 하루 셀프케어 진행 바. 아침 체크인, 저녁 'Chat'(펫이 발견한 것 듣기), 무작위 친구 방문 이벤트도 있다. Sensor Tower 추정 D1/D7 리텐션은 54%/37%로, 같은 글이 인용한 Duolingo 51%/35%와 비슷하다. MAU 추정 약 1,000만. — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl) (2차 분석·추정치)
- **Dynamic Island·위젯 펫 앱들**: "Pixel Pals Widget Pet Game"은 홈 화면·잠금 화면·Live Activities에 펫을 띄우는 구독형(Premium) 앱이다. 비슷한 이름의 "Pixel Pet Widget: Island Pet"은 다운로드 약 40.8만, 평점 4.5(약 8천 건)이다(서드파티 집계). 이름이 비슷한 앱이 여럿이라 Pixel Pals 자체 수치는 확인하지 못했다. — [App Store: Pixel Pals](https://apps.apple.com/ca/app/id6443919232); [mwm.ai: Pixel Pet Widget](https://mwm.ai/apps/pixel-pet-widget-island-pet/6445975134)
- **iOS 갱신 예산**: 자주 보는 위젯은 하루 40~70회 정도 백그라운드 갱신을 기대할 수 있다(WWDC21 10048, DTS 포럼). 예산은 24시간 단위로 동적으로 배분되고, 정확히 자정에 리셋되지 않을 수 있다. 앱이 포그라운드일 때의 reload는 예산에서 빠지고, DTS 답변에 따르면 App Intent에서 일으킨 reload도 차감되지 않는다. — [Apple: Keeping a widget up to date](https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date.md); [WWDC21 10048](https://developer.apple.com/videos/play/wwdc2021/10048?time=946); [Apple Forums 766241](https://developer.apple.com/forums/thread/766241)
- **Live Activities(HIG, 2026-10 개정)**: 시작과 끝이 분명하고 8시간을 넘지 않는 활동용이다. 광고·프로모션 금지. 시스템·커스텀 애니메이션은 최대 2초이고, 저휘도 Always-On에서는 애니메이션이 돌지 않는다. 새 콘텐츠가 있을 때만 업데이트하고, 알림(alert)은 꼭 필요한 업데이트에만 쓴다. 종료 후 잠금 화면에는 최대 4시간 남으며, 대개 15~30분 커스텀 dismissal이면 충분하다. minimal 프레젠테이션에는 로고 대신 갱신 정보를 넣으라(Timer 앱 예시). 제한 폭에서는 28pt 원 안에 들어가야 한다. "앱 안에 Dynamic Island로 시선을 끄는 요소를 넣지 말 것", "예상치 못하게 뜨는 Live Activity는 사용자가 설정에서 통째로 끄게 만든다." — [Apple HIG: Live Activities](https://developer.apple.com/design/human-interface-guidelines/live-activities.md)
- **Android 위젯 품질 기준**: Tier 3(저품질)은 콘텐츠가 늘 낡았거나, 위젯·앱에서 한 행동 뒤에 갱신되지 않거나, 미리보기 이미지가 없는 경우다. Tier 1(Differentiated)은 2x1과 1x1/2x2/4x2/4x4 중 두 가지 이상 크기 지원, 기기·앱 맥락 기반 색 테마(다이내믹 컬러)와 라이트/다크, 사용자 콘텐츠가 담긴 미리보기, 시스템 코너 반경, 로딩·에러 상태, 시스템 구성 UI, 시스템 런치 전환을 요구한다. 터치 타깃은 48x48dp. — [Android Developers: Widget quality](https://developer.android.com/docs/quality-guidelines/widget-quality)
- **Android 갱신**: `updatePeriodMillis`는 30분 미만을 지원하지 않는다. 더 잦은 갱신은 WorkManager로 하되 App Standby Bucket 전력 제한을 받는다. BroadcastReceiver는 10초를 넘기면 ANR이다. Compose 방식인 Jetpack Glance를 권장한다. Android 17부터는 partial update로 비트맵을 교체하면 메모리 한도를 넘길 수 있다고 경고한다. — [Android Developers: Advanced widgets](https://developer.android.com/develop/ui/views/appwidgets/advanced)

### Inferences
- Locket과 Finch의 공통분모는 "위젯을 볼 때마다 누군가(친구, 펫)가 무언가를 하고 있다"는 감각이다. 몽망이 위젯에 이름만 있으면 Android 기준으로도 Tier 3에 가깝다. 01-26 풀 위젯의 최소 요건은 시간대별 상태(아침 기지개 / 낮 먹 갈기 / 밤 잠듦)를 타임라인 엔트리로 미리 심고, 사용자 행동 직후 앱에서 reload하는 것이다. 포그라운드 reload는 예산에서 빠진다.
- Finch의 "In Progress → Completed" 두 상태 구조(타이머 기반)는 서버 없이 타임라인만으로 구현할 수 있다. 예산을 쓰지 않으면서 "돌아올 이유"를 위젯에 심는 가장 싼 방법이다(daily-return-reason 메모와 연결).
- Live Activities는 8시간 제한과 "끝이 있는 활동" 원칙 때문에 상시 펫 표시용으로는 HIG 취지와 어긋난다. Pixel Pals류가 하고 있긴 하지만, 몽망이는 "먹 갈기 30분 집중" 같은 시작·끝이 있는 의식에만 쓰는 편이 리젝·사용자 차단 위험이 낮다.
- iOS 17 이상 인터랙티브 위젯(Button/Toggle + AppIntent)으로 "위젯에서 쓰다듬기" 같은 1탭 상호작용이 가능하다. AppIntent reload가 예산에서 빠진다는 DTS 답변과 합치면 탭할 때마다 상태 변화를 보여줄 수 있다.

### Gaps
- 인터랙티브 위젯 공식 문서 페이지 본문을 가져오지 못했다. Button/Toggle + AppIntent, iOS 17 이상이라는 점은 일반 지식 수준이니 개발실 재확인이 필요하다.
- Widgetsmith, Widgy 펫, Tamagotchi Uni, Pokémon Sleep 위젯의 바이럴 지표는 찾지 못했다.
- 위젯 설치 유지율(홈 화면에 며칠 남는지)에 대한 공개 데이터는 찾지 못했다.
- iOS 26의 위젯 관련 변경(Liquid Glass 틴트 모드 등)은 이번에 1차 문서로 확인하지 않았다. HIG Live Activities 리소스에 WWDC2026 세션 223이 있으나 내용은 미확인.

## 5. 동작 줄이기(Reduce Motion)와 애니메이션 캐릭터 접근성

### Takeaway
Apple의 핵심 원칙은 "모션을 선택 사항으로 만들고, 모션만으로 정보를 전달하지 말 것"이다. 피드백 모션은 짧고 취소할 수 있어야 하고, 지속 진동형 모션은 진폭을 낮게 둔다. 햅틱도 끌 수 있어야 한다. 캐릭터 아이들을 Reduce Motion에서 어디까지 남길지에 대한 공식 수치 가이드는 없다.

### Cited Findings
- "모션을 선택 사항으로 만들라. 중요한 정보를 모션만으로 전달하지 말고 햅틱·오디오로 보완하라." "과하거나 불필요한 애니메이션은 주의를 흩트리고 신체적 불편을 줄 수 있다." — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- "모션을 취소할 수 있게 하라. 특히 여러 번 겪는 애니메이션이라면 끝날 때까지 기다리게 하지 말라." — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- 약 0.2Hz 지속 진동을 피하고, 필요하면 진폭을 낮추고 반투명하게 하라(visionOS 맥락). — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- "햅틱을 선택 사항으로 만들라. 끌 수 있게 하고, 꺼도 즐길 수 있게 하라." — [Apple HIG: Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics.md)
- Live Activities 애니메이션은 저휘도 Always-On에서 시스템이 재생하지 않는다. — [Apple HIG: Live Activities](https://developer.apple.com/design/human-interface-guidelines/live-activities.md)
- Android 햅틱 가이드는 시스템 상수 사용을 "특히 접근성 측면에서 가치 있다"고 한다(일관된 의미). — [Android Developers: Haptics design principles](https://developer.android.com/develop/ui/views/haptics/haptics-principles)

### Inferences
- Reduce Motion 모드에서 몽망이는 '정지'가 아니라 '최소 생명 신호'를 남기는 편이 원칙과 정체성 둘 다 지킨다. 깜빡임(작은 영역·짧은 지속)은 유지하고, 호흡은 진폭을 크게 줄이거나 농담 변화로 대체하고, 시선 추적과 인사 획은 끄거나 즉시 전환으로 바꾼다. 이 구분은 HIG의 "불필요한 모션 제거, 정보는 다른 채널로" 원칙을 적용한 추정이다.
- 3초 답 제스처는 탭으로 건너뛸 수 있어야 한다(HIG "모션 취소").
- 동시 모션 2개 이하라는 기존 제약은 HIG의 "모션이 경험을 압도하지 않게" 원칙과 맞는다.

### Gaps
- 캐릭터 아이들 애니메이션을 Reduce Motion에서 어떻게 처리했는지 공개한 앱 사례(Duolingo, Finch 등)는 찾지 못했다.
- Android '애니메이션 제거' 설정(전역 animator duration scale)과 앱 내 커스텀 애니메이션의 관계를 다룬 공식 지침은 이번에 확인하지 않았다.

## 몽망이 적용 제안

**[1.0 안 가능: JS·OTA]**
1. **아이들 무작위화**: 호흡 주기를 매 사이클 ±10~20% 흔들고, 깜빡임은 고정 타이머에서 "무작위 간격 + 시선 이동 직후 확률 상승"으로 바꾼다. 가끔 두 번 연속 깜빡임도 넣는다. 근거는 Animation Mentor, Adobe 무작위성 파라미터, AnimSchool. 수치는 실기 튜닝 대상이다.
2. **호흡 진폭 상한 문서화**: 0.2Hz 근방 지속 진동 경고(HIG)를 근거로 호흡 진폭을 작게 고정하고, 몸 형태·크기 불변 원칙과 함께 DECISIONS.md에 적는다.
3. **햅틱 문법 점검표**: 각 햅틱을 HIG 3원칙(인과·조화·유용)과 Android "빈도↑ → 강도↓"로 검사한다. 쓰다듬기처럼 반복되는 이벤트는 `Soft`/`Light` 임팩트로만, 의미 있는 단발(답 제스처 완료, 먹 다 갈림)만 `success` 등 한 단계 강하게 준다. 시스템 notification 패턴은 문서상 의미(성공·경고·오류)로만 쓴다.
4. **먹 갈기 점층 햅틱**: 롱프레스 동안 일정 간격 tick을 Light로 시작해 Medium으로 점층하고, 완성 순간에만 1회 강조한다(Android "목표에 가까워질수록 강해짐"). tick 간격을 넉넉히 둬 ghosting과 피로를 줄인다.
5. **사운드 오프 기본 설계**: 모든 사운드 이벤트에 시각(번짐·잔물결·농담)과 햅틱 대응물을 짝지어 표로 관리한다. 사운드 설정은 Not Boring식 3단계(무음 모드 존중을 기본값)를 검토한다.
6. **Reduce Motion 프로필**: Reanimated의 reduce-motion 감지로 깜빡임만 유지하고, 호흡은 농담 변화로, 시선 추적·인사 획은 끈다. 3초 답 제스처는 탭으로 건너뛸 수 있게 한다.
7. **햅틱 끄기 옵션**: 설정에 햅틱 on/off를 두고, 꺼도 모든 피드백이 시각으로 완결되는지 QA한다(HIG "햅틱을 선택 사항으로").

**[1.0 밖: 네이티브 변경 필요 → 다음 스토어 업데이트]**
1. **풀 위젯(01-26)**: 이름만 보이는 위젯은 Android 기준 Tier 3이다. 시간대별 상태(아침·낮·밤)를 타임라인 엔트리로 미리 심고, 앱 포그라운드에서 행동 직후 reload한다(예산 미차감). Finch식 "진행 중 → 완료" 2상태로 돌아올 이유를 위젯에 심는다. 갱신은 40~70회/일 예산 안에서 계획한다.
2. **iOS 17 이상 인터랙티브 위젯**: "쓰다듬기" 1탭 Button + AppIntent로 위젯 안에서 반응 컷이 바뀌게 한다. AppIntent reload는 예산 미차감(DTS)이다. 플랫폼 문서 재확인이 필요하다.
3. **Android Glance 위젯 Tier 1 요건**: 2x1, 2x2, 4x2 리사이즈, 다이내믹 컬러와 라이트/다크(수묵 팔레트를 시스템 톤에 맞게), 사용자 몽망이가 들어간 미리보기, 시스템 코너 반경, 48dp 터치 타깃. 비트맵 교체는 full update로 한다(Android 17 메모리 경고).
4. **Core Haptics 커스텀 패턴(AHAP)**: 먹 갈기 continuous(낮은 sharpness)와 잉크 방울 '꿀꺽' transient처럼 expo-haptics 프리셋으로 안 되는 질감은 네이티브 모듈이나 AHAP 파일로 구현한다. Android는 `VibrationEffect.Composition` 프리미티브와 fallback을 쓴다. 단, buzzy 기기에서는 무햅틱이 낫다.
5. **Live Activity(선택)**: 상시 펫 표시가 아니라 "먹 갈기 집중 N분"처럼 시작·끝이 있는 의식에 한정한다. 애니메이션은 2초 이내, alert는 쓰지 않고, 종료 후 15~30분 뒤 dismiss한다. 상시 Dynamic Island 펫(Pixel Pals류)은 HIG 취지("끝이 있는 활동", "예상치 못하게 뜨면 꺼버림")와 충돌하니 보류한다.
