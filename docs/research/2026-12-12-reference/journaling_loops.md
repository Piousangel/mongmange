# 마이크로 저널링 루프·회고·민감 콘텐츠 처리 (몽망이 벤치마크)

조사 기준일: 2026-12-12. 웹 검색 19회 + 페이지 열람 1회. 앱스토어 페이지·개발사 블로그·논문 초록·보도 중심. 출처 없는 수치는 Gaps로 옮김.

## 1. 입력 마찰: 하루 기록은 얼마나 짧은가, 완료율에 어떤 영향을 주나

### Takeaway
상위 무드 앱은 "탭 2번 + 선택적 글"이 기본형이다(Daylio, 하루콩). 짧은 글쓰기도 효과가 있다는 근거가 있지만(하루 2분 × 2일) 표본이 작다. "한 단어 하루 하나"만 따로 검증한 연구는 찾지 못했다. 기록 빈도와 프롬프트 수는 EMA 완료율을 일관되게 설명하지 못한다.

### Cited Findings
- Daylio는 원탭 기분 기록에 텍스트·사진·음성은 선택 사항이다. 리뷰 기준으로는 5단계 스마일 선택 후 활동을 고르는 "2탭" 기록이며, 글을 전혀 안 써도 된다 — [Google Play: Daylio](https://play.google.com/store/apps/details?id=net.daylio); [Headway 리뷰](https://makeheadway.com/blog/daylio-review/); [Choosing Therapy 리뷰](https://www.choosingtherapy.com/daylio-app-review/)
- "저마찰이 장기 지속을 돕는다"는 주장은 블로그의 해석일 뿐, Daylio의 리텐션을 측정한 자료는 찾지 못했다 — [Headway 리뷰](https://makeheadway.com/blog/daylio-review/)
- 하루콩(블루시그넘)은 다섯 가지 색·표정의 "기분 콩"으로 기록하고 주/월 통계와 활동별 기록을 제공한다. KR 앱스토어 평점 4.8(평가 3.3만 개), 카테고리는 라이프스타일. 비밀번호 잠금, 계정 로그인 보관, 연속기록일 위젯, 최근 버전 기록에 "2026 연말결산"이 있다 — [App Store KR 하루콩](https://apps.apple.com/KR/app/id1553223828)
- 하루콩은 2022년 1월 누적 100만 다운로드(iOS 60만 + Android 40만)를 넘겼다. 80% 이상이 해외 이용자이고 176개국에서 하루 5만 명이 기록한다(2022년 기준 수치) — [와우테일](https://wowtale.net/2022/01/28/33314)
- 짧은 글쓰기 근거: Burton & King(2008)에서는 하루 2분씩 2일, 긍정 경험을 쓴 집단이 추적 시점에 통제군보다 건강 불편 호소가 적었다. 표본은 학생 49명 수준으로 작다 — [PubMed 18230223](https://pubmed.ncbi.nlm.nih.gov/18230223/); [Mental Health Update 요약](https://mentalhealthupdate.blogspot.com/2008/01/brief-words-lasting-effect-for-writing.html)
- 같은 맥락에서 인용되는 메타분석에서는 15분 초과 세션의 효과가 더 컸다. 다만 146개 연구 중 15분 미만 세션은 9개뿐이다 — [Burton & King PDF](https://wholebeinginstitute.com/wp-content/uploads/Burton_King_Effects-Brief-Writing-Healthpdf.pdf)
- EMA 완료율: 일반 성인 메타분석 평균 79%(하루 약 6회 × 7일), 하루 평가 횟수는 완료율·탈락을 예측하지 못했고 금전 보상은 완료율 상승과 관련 있었다 — [PMC9999286](https://pmc.ncbi.nlm.nih.gov/articles/PMC9999286)
- 모바일 EMA 통합 완료율은 81.9%(95% CI 79.1–84.4)다. 하루 프롬프트 수·문항 수는 비임상 표본에서만 완료율과 관련 있었다 — [PMC7970161](https://pmc.ncbi.nlm.nih.gov/articles/PMC7970161)
- 만성통증 IPD 메타분석의 완료율은 85%다. 연구 일수가 지날수록 떨어졌고, 젊은 층의 하락이 더 가팔랐다 — [JMIR 2019 e11398](https://jmir.org/2019/2/e11398/PDF)
- 암 환자 EMA(2026)는 78.55%, 예측구간 48.6–93.4%로 근거 확실성이 매우 낮다 — [JMIR 2026 e87506](https://www.jmir.org/2026/1/e87506)

### Inferences
- EMA 연구의 완료율 80%대는 보상·연구 맥락이 있는 수치라 소비자 앱에 그대로 옮길 수 없다. 다만 "시간이 갈수록 떨어지고 젊은 층이 더 빨리 떨어진다"는 방향성은 몽망이 주 타깃(20~30대)에도 적용될 가능성이 높다.
- 몽망이의 "한 마디"는 Daylio의 탭(최저 마찰)과 Burton & King식 짧은 글(표현 효과) 사이에 있다. 글 입력은 탭보다 무겁다. 그래서 "빈칸 앞에서 막힘"을 줄이는 장치(예시어·직전 기록과 이어지는 제안)가 완료율의 핵심 변수가 될 것으로 추정한다.

### Gaps
- "하루 한 단어" 포맷의 완료율·리텐션을 직접 비교한 공개 연구나 업계 데이터는 찾지 못했다.
- Daylio·Reflectly·Five Minute Journal·Stoic·Jour·Bearable·Moodnotes의 입력 시간과 완료율 공개 수치를 찾지 못했다(이번 조사 범위에서 개별 확인 못 함).

## 2. 회고: 주간·월간 요약, 연말결산, "이날의 기억" — 사용자가 좋아하고 공유하는 것

### Takeaway
리뷰에서 반복되는 가치는 "기억보다 내 한 달이 괜찮았다는 발견"과 "과거를 다시 보는 즐거움"이다(Daylio 월간 리포트, Day One On This Day). 공유는 연말결산 영상·이미지 형식에서 일어났다(BeReal 2022 Recap). 하루콩도 2026 연말결산을 넣었다. 다만 BeReal 사례처럼 결과물이 빈약하면 공유가 실망으로 바뀐다.

### Cited Findings
- Daylio는 주·월·연 통계와 "Year in Pixels"를 제공한다. 한 사용자 리뷰는 "요즘 계속 우울했다고 생각했는데 월간 리포트를 보니 좋은 날이 많았다"고 평가했다 — [App Store AU Daylio](https://apps.apple.com/au/app/daylio-journal/id1194023242)
- Daylio의 리포트를 이미지로 공유하는 기능은 확인하지 못했다. Year in Pixels를 이미지로 내보내는 기능은 다른 앱("Pixels: Mood Tracker & Journal")에 있다 — [App Store Pixels](https://apps.apple.com/app/id1668460700)
- Day One "On This Day"는 과거 기억을 다시 보는 기능으로, 리뷰에서 "과거 기록을 엿보는 게 좋다"는 평이 있다 — [App Store Day One](https://apps.apple.com/us/app/day-one/id1055511498)
- BeReal은 2022년 12월 Memories 화면에 한 해 사진 전부를 짧은 영상으로 엮는 Recap을 넣었다(14개 이상 게시 시 생성된다는 보도). 피드에는 올라가지 않고 다운로드해서 다른 SNS에 올리는 방식이었다. 대기열이 길었고 "생각보다 빈약하다"는 평이 있었다 — [PetaPixel](https://petapixel.com/2022/12/20/bereal-turns-photos-into-2022-recap-video-but-feature-has-waiting-list); [Distractify](https://www.distractify.com/p/how-to-get-bereal-recap); [Bustle](https://www.bustle.com/life/how-to-get-bereal-recap-year-in-review-video)
- BeReal은 2023년에도 연말 Recap을 이어갔다 — [Engadget](https://www.engadget.com/bereal-which-still-exists-gets-tags-private-groups-and-a-2023-recap-120041785.html)
- 1 Second Everyday는 "하루 1초를 1년 모으면 영상 한 편"을 핵심 약속으로 내건다 — [App Store 1SE](https://apps.apple.com/app/id587823548)
- 하루콩 버전 기록에 "2026 연말결산" 기능이 있다 — [App Store KR 하루콩](https://apps.apple.com/KR/app/id1553223828)
- Finch는 펫이 모험에서 돌아와 이야기를 나누며 하루를 감사로 마무리하는 회고 장면을 둔다. 주간 회고도 있다 — [App Store Finch](https://apps.apple.com/app/1528595748); [Headway Finch 리뷰](https://makeheadway.com/blog/finch-app-review/)

### Inferences
- 회고의 감정적 보상은 "숫자 그래프"보다 "모아 보니 괜찮았다"는 재해석에서 나온다. 몽망이의 꿈카드 모음은 숫자 없이 이 재해석을 줄 수 있는 형식이다.
- 공유되는 단위는 "연말·월말 한 장(또는 짧은 영상)"이다. 생성 조건(BeReal 14개)을 두면 기록이 적은 사람은 소외된다. 몽망이는 기록이 적어도 성립하는 회고 문구가 필요하다.
- 공유 이미지에 원문 단어가 노출되면 프라이버시 기본값(숨김)과 충돌한다. 공유물은 물건·감정 계열 색만 담는 편이 안전하다.

### Gaps
- 회고·연말결산 기능이 리텐션이나 재방문에 미친 정량 효과는 어떤 앱도 공개한 자료를 찾지 못했다.
- Apple Journal·Instagram "추억" 기능의 사용률 데이터는 찾지 못했다.

## 3. 연속기록(streak) 대 연속기록 없음: 근거

### Takeaway
연속기록은 단기 행동을 끌어올린다(Duolingo 실험). 하지만 끊긴 streak는 다음 행동 확률을 실제로 낮추고(66%→58%), 복구 기회를 주면 그 효과가 줄어든다. Finch는 "벌 없음"을 표방하면서도 streak·보상을 유지하고, 이 때문에 "앱을 먹여 살리는 느낌"이라는 비판을 받는다.

### Cited Findings
- Silverman & Barasch(JCR 2023): 운동 앱 실험에서 streak가 유지된 집단은 약 66%, 끊긴 집단은 약 58%가 추가 운동을 선택했다. 복구 기회를 주면 효과가 줄었다. INSEAD는 "끊긴 streak를 강조하지 말고, 끊겼다는 알림도 보내지 말라"고 제안한다 — [INSEAD Knowledge](https://knowledge.insead.edu/marketing/consumer-streaks-are-motivating-key-keeping-them-alive); [Psychology Today](https://www.psychologytoday.com/us/blog/ulterior-motives/202306/how-broken-streaks-sap-motivation)
- Duolingo는 일일 목표와 streak를 분리해 D14 리텐션 +3.3%를 얻었고, Streak Wager 실험에서는 D7 리텐션 +14%를 기록했다. Streak Freeze는 하루 쉬어도 유지되도록 하는 장치로, 2개까지 장착할 수 있게 확대했다 — [Duolingo 블로그: improving the streak](https://blog.duolingo.com/improving-the-streak); [Duolingo: how streak builds habit](https://blog.duolingo.com/how-duolingo-streak-builds-habit)
- "Streak Freeze가 이탈 위험 사용자의 churn을 21% 줄였다"는 수치는 출처 불명의 포트폴리오 페이지에만 있어 검증하지 못했다 — [포트폴리오](https://jiwonvyoo.github.io/portfolio/case/duolingo/duo.html)
- Northumbria(Lift 앱 연구): 알림·streak는 반복 행동을 돕지만 의존성도 만든다 — [Northumbria Research Portal](https://researchportal.northumbria.ac.uk/en/publications/dont-kick-the-habit-the-role-of-dependency-in-habit-formation-app/)
- Finch: 목표를 못 채우거나 오래 떠나 있어도 격려만 보내고, 펫은 고통받지 않는다. 하지만 연속 접속 streak 보상과 마일스톤은 있다. Slate 리뷰어는 "나를 돌본다기보다 앱을 먹여 살렸다"고 썼고, 리뷰에서 streak·이벤트·보석이 "잡동사니"라는 평도 나왔다 — [Headway Finch 리뷰](https://makeheadway.com/blog/finch-app-review/); [Internet Matters](https://www.internetmatters.org/advice/apps-and-platforms/wellbeing/finch/); [Slate 2026-09](https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html)
- 하루콩도 연속기록일 위젯을 제공한다 — [App Store KR 하루콩](https://apps.apple.com/KR/app/id1553223828)
- 실무 칼럼(Yu-kai Chou)은 "끊긴 streak는 재시작 순간이 아니라 이탈 순간을 만든다"고 주장한다. 실험 근거가 아닌 의견이다 — [Yu-kai Chou 블로그](https://yukaichou.com/gamification-analysis/streak-design-gamification-motivation-burnout/)

### Inferences
- 근거는 "streak = 단기 리텐션↑, 끊김 = 동기↓"를 함께 가리킨다. 몽망이의 "streak 없음"은 감정 기록이라는 맥락(힘든 날 기록을 빼먹는 게 자연스러움)에 맞다. 다만 streak가 주는 단기 견인력은 다른 장치로 대체해야 한다(누적 수집, 다음 꿈 예고, 캐릭터의 기다림 연출 등).
- INSEAD 권고대로 "빠진 날"을 시각적으로 강조하지 않는 것이 중요하다. 달력 뷰의 빈칸도 일종의 끊긴 streak로 읽힐 수 있다.

### Gaps
- 저널·무드 앱에서 streak 유무를 A/B 테스트한 공개 데이터는 찾지 못했다. Finch의 리텐션 수치도 찾지 못했다.

## 4. 프라이버시: 기본 숨김, 앱 잠금, 로컬 우선, 메시지 방식 / 한국 기대치(개인정보보호법)

### Takeaway
표준은 "앱 잠금(생체·암호) + 기기 내 처리 + 선택적 E2E 암호화 + 연구용 공유는 옵트인"이다. 한국에서는 건강 정보가 개인정보보호법상 민감정보(제23조)여서, 감정·정신 상태 기록을 서버에 저장하면 별도 동의 설계를 검토해야 한다.

### Cited Findings
- Apple Journal: 기기가 잠기면 항목이 암호화되고, 기기 암호·Face ID·Touch ID로 Journal 자체를 잠글 수 있다(재잠금 시간 즉시·1·5·15분). 일기 쓰기 제안은 기기 안에서 만들어지며, 사용자가 고른 순간만 앱으로 넘어간다. 카테고리별로 끄거나 전부 끌 수 있다 — [Apple Newsroom 2023-12](https://www.apple.com/newsroom/2023/12/apple-launches-journal-app-a-new-app-for-reflecting-on-everyday-moments); [Apple 일기 쓰기 제안 및 개인정보 보호(한국어)](https://www.apple.com/legal/privacy/data/ko/journaling-suggestions); [MacRumors](https://www.macrumors.com/how-to/iock-journal-iphone/)
- iCloud 처리 설명이 엇갈린다. Apple UK 페이지는 "전송·저장 시 암호화", TechCrunch는 "Journal 항목은 iCloud에서 E2E 암호화"라고 쓴다 — [Apple UK](https://www.apple.com/uk/legal/privacy/data/en/journaling-suggestions/); [TechCrunch](https://techcrunch.com/2023/12/11/apples-new-journal-app-is-now-available-with-the-release-of-ios-17-2/amp/)
- Day One은 2017년(2.2)부터 저널 단위로 E2E 암호화를 선택할 수 있다. 끄면 표준 암호화이고, 이때는 회사가 키를 보유한다 — [MacRumors 2017](https://www.macrumors.com/2017/06/13/day-one-app-end-to-end-encryption-feature)
- How We Feel(Yale 감성지능센터·Marc Brackett, 비영리): "데이터는 기기에만 저장되고, 연구용 익명 체크인 전송은 옵트인"이라고 앱스토어에 적었다. 다만 개인정보 라벨은 버전마다 "연결된 데이터" 항목이 달라 일관성이 없다 — [App Store How We Feel](https://apps.apple.com/us/app/how-we-feel/id1562706384)
- 하루콩: 비밀번호 잠금, 계정 로그인 보관 — [App Store KR 하루콩](https://apps.apple.com/KR/app/id1553223828)
- Mirror(청소년용 저널)는 고위험 언어를 기기 안에서 선별한다 — [Child Mind Institute](https://childmind.org/blog/how-mirror-helps-keep-you-safe/)
- 한국 개인정보보호법 제23조와 시행령 제18조는 건강을 민감정보로 정의한다. 실제 앱 처리방침에서도 건강정보를 별도 동의로 받고 설정에서 철회할 수 있게 한 사례가 확인된다 — [법률신문](https://www.lawtimes.co.kr/news/195361); [세종(신김) 뉴스레터](https://shinkim.com/kor/media/newsletter/pdf/2510); [삼성 헬스 모니터 처리방침](https://images.samsung.com/kdp/apps/samsung-health-monitor/pdf/PP_KR_20250101.pdf)
- Google Play는 모든 앱에 Health apps declaration 제출을 요구한다. 범주에 "Stress Management, Relaxation"과 "Mental and Behavioral Health"가 있고, 건강 앱은 민감정보 처리를 밝힌 개인정보처리방침을 게시해야 한다 — [Play Console Help: Health apps](https://support.google.com/googleplay/android-developer/answer/13996823); [Health apps declaration](https://support.google.com/googleplay/android-developer/answer/14738291)

### Inferences
- "한 마디" 원문은 감정·정신 상태를 드러낼 수 있어 민감정보 해석 여지가 있다. 원문을 서버에 저장한다면 별도 동의·철회 동선을 두는 것이 보수적인 선택이다. 해석(8계열)만 서버에 두고 원문은 기기에만 두면 리스크가 줄어든다(법률 검토는 필요).
- 몽망이의 "기본 숨김"은 Apple Journal 잠금보다 한 단계 가벼운, 화면 노출 차원의 보호다. 앱 잠금(생체) 옵션과 함께 제공해야 업계 표준에 맞는다.

### Gaps
- "감정 단어 기록"이 PIPA 민감정보에 해당하는지에 대한 개인정보보호위원회의 직접 해석은 찾지 못했다(법률 자문 필요).
- 한국 사용자 대상 프라이버시 기대 설문은 찾지 못했다.

## 5. 위기 처리: 자해·슬픔 표현 감지와 대응, 스토어 정책, 사고 사례

### Takeaway
업계 관행은 "공감 → 전문 자원 안내", 가능하면 기기 내 고위험 언어 선별이다. Rosebud 자체 테스트에서는 주요 LLM 22개가 모두 단순 자해 시나리오에서 최소 1회 실패했다. LLM 응답에 기대는 설계는 위험하다는 뜻이다. 한국의 단일 안내 번호는 109(2024년 1월 통합, 24시간)와 SNS 상담 "마들랜"이다.

### Cited Findings
- Rosebud은 자해 의사가 드러나면 "경험을 인정(validate)한 뒤 전문 자원을 제안"한다 — [KQED](https://kqed.org/science/1996504/ai-replace-therapist-benefits-risks-unsettling-truths)
- Rosebud CARE(Crisis Assessment and Response Evaluator)는 신호 인식·개입 품질·위해 예방·긴 대화에서의 견고성을 평가한다. 자해 방법 제공·조장·정상화는 즉시 0점 처리한다. 22개 주요 모델이 5개 단순 시나리오에서 모두 최소 1회 실패했다(Rosebud 자체 발표) — [Rosebud CARE](https://www.rosebud.app/care); [John Koetsier](https://johnkoetsier.com/fixing-ais-massive-suicide-problem/)
- Mirror는 기기 안에서 고위험 언어를 선별하고, 감지되면 자원 안내와 신뢰할 수 있는 어른·전문가 연결을 "부드럽게" 권한다 — [Child Mind Institute](https://childmind.org/blog/how-mirror-helps-keep-you-safe/)
- 한국 자살예방 상담전화는 2024년 1월 1일부터 1393 등 8개 번호를 109로 통합해 24시간 운영한다. SNS 상담 "마들랜"은 2024년 9월 10일부터 365일 24시간이다 — [정책브리핑](https://www.korea.kr/news/policyNewsView.do?newsId=148921874); [복지로 마들랜](https://www.bokjiro.go.kr/ssis-tbu/cms/pc/news/promotion/1307179_1118.html)
- 109 인입량은 2023년 월 1.83만 건에서 2024년 2.68만 건으로 46.6% 늘었다. 응답률은 2024년 56.7%, 2025년 상반기 49.0%로 낮다 — [노컷뉴스](https://www.nocutnews.co.kr/news/6417559); [세계일보](https://www.segye.com/newsView/20250929517078)
- 2026년 10월 1일부터 요금 미납으로 정지된 휴대전화에서도 109에 걸 수 있다(긴급통신용 지정) — [ZDNet Korea 2026-09](https://zdnet.co.kr/view/?no=20260908120306)
- Apple 가이드라인 1.4.1: 부정확한 정보를 주거나 진단·치료에 쓰일 수 있는 의료 앱은 추가 심사를 받는다. 포럼에는 웰니스 앱이 건강 시각화 때문에 의료 앱으로 분류됐다는 사례, AI 채팅 앱이 일반적인 위로 응답 때문에 "의료 조언"으로 거절됐다는 사례가 있다 — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/); [Dev Forums 807508](https://developer.apple.com/forums/thread/807508)
- Google Play는 자해·자살·섭식장애를 조장하는 앱을 금지한다. 의료 기능에는 규제 증빙이나 면책 고지를 요구한다 — [Play Console Help: Health Content and Services](https://support.google.com/googleplay/android-developer/answer/16679511?hl=en)

### Inferences
- 몽망이의 "곁에 머문다" 응답은 Rosebud·Mirror의 "인정 → 부드러운 자원 안내" 패턴과 맞는다. 다만 109·마들랜 안내를 실제 화면에 노출하는 경로가 있어야 업계 관행과 스토어 심사 기대치를 함께 충족한다.
- 진단처럼 들리는 표현("우울 지수", "위험 점수")을 피하고 숫자를 쓰지 않는 것은 1.4.1 의료 분류 리스크를 줄이는 방향이다.
- LLM 해석을 쓴다면 위기어 판정은 LLM 앞단의 결정적 규칙(키워드·기기 내)으로 먼저 걸러야 한다. CARE 결과가 시사하듯 생성 응답만으로는 실패할 확률이 0이 아니다.

### Gaps
- 저널·무드 앱의 구체적 위기 대응 사고(소송·보도)는 이번 검색에서 찾지 못했다.
- 한국 자살예방법상 앱 사업자의 의무 조항, 방심위 자살유발정보 기준이 일기 앱에 적용되는지는 확인하지 못했다(국가법령정보센터 확인 필요).
- Apple의 정신건강 앱 전용 가이드 문구는 찾지 못했다.

## 6. 평점·DAU·리텐션 공개 수치

### Takeaway
정신건강 앱의 30일 리텐션 중앙값은 3.3%로 매우 낮다. 그중 트래커형은 30일 6.1%로 상대적으로 높다. 개별 앱의 DAU·리텐션 공개치는 드물다.

### Cited Findings
- Baumel et al.(JMIR 2019): 정신건강 앱 93개(설치 수 중앙값 10만)의 15일·30일 리텐션 중앙값은 3.9%, 3.3%다. 30일 기준 트래커 6.1%(IQR 20.4%), 마음챙김 4.7%, 호흡 0% — [JMIR 2019 e14567](https://www.jmir.org/2019/9/e14567)
- 하루콩: KR 평점 4.8(3.3만 평가). 2022년 기준 누적 100만 다운로드, 하루 5만 명 기록 — [App Store KR](https://apps.apple.com/KR/app/id1553223828); [와우테일](https://wowtale.net/2022/01/28/33314)
- Duolingo 실험 수치(D14 +3.3%, D7 +14%)는 3절 참조 — [Duolingo 블로그](https://blog.duolingo.com/improving-the-streak)

### Inferences
- 트래커형 IQR이 20%p로 넓다. 설계에 따라 상위 앱은 30일 리텐션 20%대 이상도 가능하다는 뜻이다. 몽망이의 28일 목표는 이 분포의 상위를 노려야 의미가 있다.

### Gaps
- Daylio·Finch·Reflectly·How We Feel·Stoic의 DAU·리텐션 공개치는 찾지 못했다.
- 한국 감정일기 앱 순위(모바일인덱스·와이즈앱)의 2026년 자료는 검색되지 않았다. "몽글"이라는 앱은 확인하지 못했다. 앱스토어에서는 에모코, 돌로무드(캐릭터형), MyMallow, MoodFlow, Moodturn 등 신규 감정일기 앱만 확인됐다 — [에모코](https://apps.apple.com/kr/app/id6738355260); [돌로무드](https://apps.apple.com/us/app/id6670528641?l=ko); [MyMallow](https://apps.apple.com/kr/app/id6749623599)
- 한 개인 후기에서 데일리오·하루콩·무디·리플렉틀리를 비교 대상으로 들었다. 한국 사용자가 흔히 떠올리는 후보군으로 보인다(순위 근거는 아님) — [브런치 후기](https://brunch.co.kr/@sarayun/92)

### 몽망이 적용 제안
1. [1.0 안 가능] 빈칸 마찰 줄이기: 입력창에 예시 한 마디 2~3개를 칩으로 제공한다(탭하면 채워지고 수정 가능). Daylio의 2탭 수준에 가깝게 만든다. 근거: 1절.
2. [1.0 안 가능] 빠진 날은 표시하지 않는다: 달력·모음에서 빈 날을 회색 칸이 아니라 "건너뛴 채로 이어지는" 레이아웃으로 보여준다. 복귀할 때도 "다시 왔네" 한 줄만 쓰고 공백 일수는 말하지 않는다. 근거: INSEAD·Silverman & Barasch.
3. [1.0 안 가능] streak 대체 견인력: 숫자 대신 꿈카드 누적과 "몽망이가 다음 꿈을 꾸는 중" 예고를 둔다(벌 없는 당기기). Finch처럼 보상 화폐를 겹겹이 쌓지 않는다(Slate 비판). 근거: 3절.
4. [1.0 안 가능] 위기어 처리 순서 고정: 기기·서버 규칙 기반 키워드 판정을 LLM 해석보다 먼저 한다. 걸리면 "곁에 머문다" 카드 + 109(24시간)·마들랜(SNS) 안내를 항상 노출한다. 숫자·진단 언어는 금지한다. 근거: 5절, Rosebud CARE.
5. [1.0 안 가능] 프라이버시 메시지 한 줄: 첫 기록 직후 "네 말은 기본으로 숨겨져. 몽망이만 알아."처럼 쓰고, 설정에 생체 잠금 옵션을 둔다. 원문 서버 저장 여부는 처리방침에 명시하고 민감정보 별도 동의 필요성을 법률 검토한다. 근거: 4절.
6. [1.0 안 가능] Play Health apps declaration은 "Stress Management/Relaxation" 범주로 웰니스임을 일관되게 신고하고, 스토어 문구에서 치료·진단 표현을 피한다. 근거: 4·5절.
7. [1.0 안 가능] 공유 카드는 원문 없이: 꿈카드·월말 모음을 공유할 때 물건과 감정 계열 색만 담고 원문 단어는 빼는 것을 기본값으로 한다. 근거: 2절 추론.
8. [1.0 밖] 월말·연말결산 "모아 보니" 회고: 기록 수 조건 없이 생성하고, "생각보다 괜찮았던 날" 재해석 문구를 넣는다. 하루콩은 이미 2026 연말결산을 넣었다. 근거: Daylio 리뷰, BeReal 빈약 비판.
9. [1.0 밖] "1년 전 오늘의 꿈"(On This Day): 출시 후 1년이 지나야 의미가 생기므로 이후에 둔다. 근거: Day One.
10. [1.0 밖] 원문 로컬 전용 저장·E2E 옵션(Day One식): 아키텍처 변경이 크다. 근거: 4절.
11. [1.0 밖] 리텐션 지표 목표: 30일 트래커 중앙값 6.1%를 하한 비교선으로 삼아 소프트런칭 데이터와 비교한다. 근거: Baumel 2019.
