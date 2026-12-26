# Play Console 비공개 테스트 올리기 함께하기

> **12-12 PM 결정 반영**: 이 문서의 `[팀 결정 필요]` 항목은 DECISIONS.md '2026-12-12 비공개 테스트 올리기 — 대본의 팀 결정 필요 정리'에서 정했다. 함께할 때는 그 결정값을 쓴다. 아이콘·그래픽·스크린샷은 `docs/release/store-assets/`.


- 작성: 팀 / 2026-12-12 / v0.1. 오너가 Play Console 화면을 보며 한 단계씩 따라 하는 **대본**이다.
- 이 문서에서 외부에 제출·게시한 것은 없다. 화면은 오너가 누르고, 팀은 값과 순서를 준다.
- 표시: `[오너 기입: …]` 오너만 아는 값 / `[팀 결정 필요: …]` 문서끼리 답이 다르거나 비어 있음 / `[팀 준비 필요: …]` 팀이 만들어 줄 파일 / `[미확인]` 도움말·화면에서 확인 못 함.
- **화면 글자가 이 문서와 다르면 화면이 맞다.** 다르면 캡처를 팀에 붙이고 문서를 고친다.
- 값은 코드 블록 안에 있다. 복사해서 붙여 넣는다.
- 상황(2026-12-12): Play Console 개인 계정은 11-20에 가입했다. 앱(패키지 `com.piousangel.mongmange`)을 Console에 만들었는지는 **미확인**이다. Play에 올라간 빌드는 아직 없다(EAS 기록은 11-25 내부 시험 APK뿐). 팀이 곧 `closed-test` 프로필로 AAB를 만든다(진짜 패키지, v3 켜짐). 파일은 팀이 준다.

---

## 먼저 보는 곳: 막히는 의존 (이게 안 되면 아래 단계가 멈춘다)

1. **개인정보처리방침 URL `https://mongmang.ink/privacy` 가 실제로 열려야 한다.** Console의 개인정보처리방침 칸, Data safety 제출이 모두 이 주소를 요구한다(Play 도움말 https://support.google.com/googleplay/android-developer/answer/9859455?hl=en , https://support.google.com/googleplay/android-developer/answer/10787469?hl=en). 지금 막는 것:
   - **도메인 `mongmang.ink`는 12-17 오너 결제 뒤에 쓸 수 있다고 plan.md ②가 적었다.** DECISIONS에는 '도메인 11-20 구매'로 적혀 있다. 어느 쪽이 맞는지 `[오너 기입: 도메인이 지금 내 이름으로 살아 있는지, 결제는 무엇인지]`.
   - 사이트 배포 전에 **보호책임자 칸(`PRIVACY_OFFICER`)을 채우지 않으면 빌드가 실패**한다(plan.md ②, `apps/web-static/README.md`).
   - 테스터판 방침(`docs/release/privacy-policy-tester.ko.md`)에는 오너가 채울 칸이 있다: **운영자 실명(A1), 연락 이메일(A2), 방침·지원 페이지 올릴 곳(A4), 시행일(A5)**(`docs/release/README.md` 'A. 지금 바로'). 방침 11절에는 `[성명 또는 상호 — 오너 기입]`이 비어 있고, 이 괄호 글자가 남아 있으면 사이트 빌드가 실패하도록 만들 계획이다(W7).
   - 출시 전 모드 `/privacy`가 테스터판을 보여 주게 하는 사이트 작업 W1~W5가 끝나야 한다(README 작업 목록). 상태 `[팀 확인 필요: W1~W5 완료 여부]`.
   - `[팀 결정 필요: 시행일]` 테스터판 방침 머리는 "**2026년 12월 19일부터 배포하는** 테스트 빌드"라고 적는다. 그런데 비공개 테스트 모집은 12-15 시작이라 트랙에 올릴 빌드가 12-19보다 이르다. 방침 시행일을 앞당기거나(A5) 적용 대상 문구를 고쳐야 한다. 안 맞는 채로 URL을 넣으면 방침과 배포 빌드가 어긋난다.
2. **구글 그룹이 먼저 있어야 한다.** 4단계의 '테스터'에 그룹 주소를 넣는다. 그룹 만드는 순서는 `docs/marketing/tester-recruit/owner-setup-12-13.md` 1절이다. `[오너 기입: 그룹 주소 …@googlegroups.com]`
3. **새 개인 계정의 첫 검토는 며칠 걸릴 수 있다.** 도움말은 "일부 개발자 계정은 검토가 **최대 7일 이상**, 예외적으로 더 길 수 있다"고 적는다(https://support.google.com/googleplay/android-developer/answer/9859751?hl=en). 새 계정·첫 앱이 여기에 들어가는지, 테스트 트랙의 검토 시간이 따로 있는지는 도움말에 **없다** `[미확인]`. tester-recruit `README.md`는 12-14 Published를 전제로 일정을 짰다. 검토가 길어지면 옵트인 링크가 늦어지고 모든 일정이 밀린다. 그래서 **앱 만들기부터 4단계 제출까지 12-13~14에 몰아서 끝내는 것이 목표**다.
4. **개인 계정 규칙(정확한 표현)**: 2023-11-13 이후 만든 개인 계정은 프로덕션 신청 전에 비공개 테스트에서 "최소 **12명**이 **최소 14일 연속** 옵트인"해야 한다. 나갔다 다시 들어오면 그 사람은 14일을 처음부터 다시 센다. 조건을 채울 때까지 프로덕션·사전 등록(Pre-registration)은 꺼져 있고, 채우면 대시보드에서 **Apply for production**을 눌러 3부분(비공개 테스트·앱/게임·출시 준비)에 답한다. 심사는 "보통 7일 이하, 가끔 더 길다"(https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). 우리 계정이 이 규칙에 들어가는지(11-20 가입이므로 해당)는 대시보드 카드로 0단계에서 확인한다.
5. **앱 서명 키 값을 넘겨 줘야 한다**(DECISIONS 11-25 C10, 오너 몫). 첫 AAB를 올리면 Console이 Play 앱 서명 키를 만든다. 그 **SHA-256 지문**을 팀에 알려 줘야 앱 링크(assetlinks)가 맞는다. 4단계 끝에 적었다.

---

## 0단계. 현황 확인 (5분, 화면만 본다. 아무것도 누르지 않는다)

1. 브라우저에서 `https://play.google.com/console` 을 열고 개발자 계정으로 로그인한다.
2. **홈**(Home 또는 '모든 앱')을 본다.
   - [ ] **앱 목록**에 `몽망이 키우기` 또는 패키지 `com.piousangel.mongmange` 앱이 있나? `[오너 기입: 있음 / 없음]`
   - [ ] 있으면 앱 이름 아래에 보이는 **상태 글자**(예: 초안 / 비공개 테스트 / 게시됨)를 캡처한다. 도움말: 앱 이름과 패키지 이름 아래에 최근 게시 상태가 보인다(9859751).
3. 홈에서 **계정 확인 상태**를 본다. 도움말: 대기 중인 확인은 Play Console 홈에서 본다(https://support.google.com/googleplay/android-developer/answer/10841920?hl=en).
   - [ ] **신원(법적 이름·주소, 정부 신분증)** 확인 완료?
   - [ ] **개발자 이메일** 6자리 코드 확인 완료?
   - [ ] **한국 개인 계정은 개발자 전화번호도 필요**하다(없으면 게시가 막힌다고 도움말에 있음).
   - [ ] **기기 확인**: 새 개인 계정은 **Play Console 모바일 앱**으로 실제 Android 기기 접근을 확인해야 한다. 오너 Android 폰에 'Play Console' 앱을 깔아 로그인하면 된다.
   - 도움말에 "확인을 마치기 전에는 앱을 Google Play에 제출할 수 없다"고 있다. 하나라도 미완료면 **그것부터** 끝낸다. `[오너 기입: 남은 확인 항목]`
4. 앱이 있으면 왼쪽 메뉴 **대시보드(Dashboard)** 를 연다. **'프로덕션 접근 권한' 조건 카드**(12명·14일 테스트 조건을 보여 주는 카드)를 찾는다.
   - 도움말(14151465)은 카드 이름을 적지 않고 "Dashboard의 Apply for production 버튼"만 적는다 → 카드 이름은 `[미확인]`. 보이는 이름 그대로 팀에 캡처로 준다. `[오너 기입: 카드 글자와 진행 숫자]`
5. 결과에 따라: 앱이 **없으면** 1단계부터, **있으면** 2단계부터.

---

## 1단계. 앱 만들기 (앱이 없을 때만)

도움말: https://support.google.com/googleplay/android-developer/answer/9859152?hl=en

1. 홈 오른쪽 위 **앱 만들기(Create app)** 를 누른다.
2. 아래 값을 넣는다.

| 칸 | 넣을 값 | 근거 |
|---|---|---|
| 앱 이름(App name) | 아래 코드 블록 | store-listing 1-1 (기본: 태그라인 붙이지 않음) |
| 패키지 이름 | `com.piousangel.mongmange` | `apps/mobile/app.json` android.package. 도움말: 패키지 이름은 **한 번 정하면 못 바꾸고 삭제·재사용도 안 된다** |
| 기본 언어(Default language) | **한국어 – ko-KR** | 한국 우선 소프트런칭 |
| 앱 또는 게임(App or game) | **게임(Game)** | store-listing 6-1 카테고리 '게임' |
| 무료 또는 유료(Free or paid) | **무료(Free)** | `/facts` '무료로 내려받아요'(aso-geo 2절). 도움말: 한 번 무료로 하면 유료로 못 바꾼다는 문구가 있는지는 `[미확인]`. 지금 앱은 무료·결제 없음(D-05) |
| 연락 이메일(Contact email) | `[오너 기입: 사용자에게 공개되는 연락 이메일]` | 공개된다. 개인 메일과 분리 권장(README A2). 테스터판 방침 문의처는 `hello@mongmang.ink`지만 도메인 메일이 실제로 되는지 확인 못 함 `[팀 결정 필요]` |

```
몽망이 키우기
```
- 도움말 1단계 목록에는 '패키지 이름' 칸이 있다. 현재 화면에 이 칸이 **없으면**(첫 AAB를 올릴 때 정해지는 화면일 수 있음) 건너뛰고 4단계 AAB 업로드 때 확인한다 `[미확인]`.
- 앱 이름은 앱 `app.json`의 `name`이 `mongmangE`로 적혀 있다. Play에 보이는 이름은 이 칸의 값이다. 둘이 다른 것이 문제인지는 `[팀 확인 필요]`.

3. **선언(Declarations)** 칸 — 오너가 **직접 읽고 직접 체크**한다. 대신 눌러 주지 않는다.
   - [ ] 개발자 프로그램 정책(Developer Program Policies) 선언
   - [ ] 미국 수출법(US export laws) 선언
   - [ ] **Play 앱 서명 서비스 약관(Play App Signing Terms of Service)** 동의
   - 읽다가 모르는 문장은 캡처해서 팀에 묻는다. 팀이 뜻만 풀어 준다.
4. **앱 만들기(Create app)** 를 누른다.
5. 만들어지면 왼쪽 **대시보드**로 간다.

---

## 2단계. 대시보드 '앱 설정' 과제 전부

대시보드의 설정 과제는 **앱 콘텐츠(App content)** → **스토어 등록정보(Store listing)** → **앱 릴리스** 순서다(9859152). 도움말: 앱 설정을 끝내야 비공개 테스트를 시작할 수 있다(14151465), **Create new release 버튼이 회색이면 대시보드 설정 과제를 먼저 끝내라**(https://support.google.com/googleplay/android-developer/answer/9859348?hl=en).

과제 위치: 왼쪽 메뉴 **정책 및 프로그램(Policy and programs) > 앱 콘텐츠(App content)** (도움말 경로: Monitor and improve > Policy and programs > App content). 탭 둘: **조치 필요(Needs attention)** / **조치 완료(Actioned)**.

**답 근거는 모두 팀 문서에 있다. 문서끼리 다르면 둘 다 적고 `[팀 결정 필요]`로 표시했다.**

### 2-1. 개인정보처리방침 (Privacy Policy)
1. 앱 콘텐츠 > **개인정보처리방침** > **선언 시작(Start declaration)** 또는 **관리(Manage)**.
2. 입력:
```
https://mongmang.ink/privacy
```
3. 저장.
- 근거: README W6, store-listing 7-3(빌드 2 제출 전 이 URL을 넣는다), store-listing 9절. 위 '막히는 의존' 1번이 풀려야 의미가 있다. **주소가 열리지 않는 채로 저장하지 않는다**(깨진 링크는 거절 사유).
- 도움말: 스토어 등록정보와 **앱 안**에도 방침 링크가 있어야 한다(9859455). 앱 안 링크는 공방 노트 설정 안에 있어야 한다(privacy-checklist 머리). `[팀 확인 필요: 이 AAB에 방침 링크가 있는지]`

### 2-2. 앱 액세스 (App access) — 영문 도움말 이름: Sign-in details
- 답: **로그인 없이 모든 기능을 쓸 수 있다.** 이 빌드에는 계정·로그인이 없다(테스터판 방침 요약, privacy-policy-tester 1절).
- 고를 값: `All functionality is available without special access`(특별한 접근 없이 모든 기능 이용 가능) 계열 `[미확인: 정확한 한국어 글자]`.
- **심사용 설명을 적을지**: 하루 경계가 '잠 한 번'이라 심사자가 아침 꿈 카드를 보려면 시간이 필요하다(store-listing 9절 '심사 메모'). 설명을 적을 수 있는 칸(**Any other instructions**)이 있으면 팀이 준 문구를 붙인다 `[팀 준비 필요: 심사자가 아침 화면을 바로 볼 수 있는 방법 한 줄 — 테크 담당. 방법이 없으면 비운다]`. 그리고 첫 한 마디를 쓸 때 손글씨 인식 모델을 한 번 내려받으므로 인터넷이 필요하다(못 받으면 키보드 입력, store-listing 9절 ①)는 문장은 넣어도 된다.

### 2-3. 광고 (Ads)
- 답: **아니요(No)** — 광고 없음(store-listing 6-2 '광고 포함 아니요(지금 빌드)', age-rating-answers T5, 테스터판 방침 9절). 이 답이 스토어 '광고 포함' 라벨을 정한다(9859455).
- D-05 1.0 후보 (나) '보상 광고'가 채택되면 '예'로 다시 낸다.

### 2-4. 콘텐츠 등급 (Content ratings, IARC 설문)
1. 앱 콘텐츠 > **콘텐츠 등급** > 설문 시작. 이메일 입력, 카테고리 **게임**을 고른다.
2. 문항 원문은 공개 도움말에 없다. `age-rating-answers.md` 1절 표(G1~G11)에 **묶음 단위 답**이 있다. 아래가 요약이다. 화면 문장이 다르면 **그 화면 글자를 `age-rating-answers.md` 1절에 옮겨 적고 날짜를 붙인다**(그 문서가 요구하는 일).

| 묶음 | 답 | 근거(`age-rating-answers.md` 1절) |
|---|---|---|
| 폭력·유혈 | 아니요 | G1 |
| 공포 | 아니요 | G2 |
| 성적 내용·노출 | 아니요 | G3 |
| 비속어·혐오·조잡한 유머 | 아니요 | G4 |
| 약물·술·담배 | 아니요 | G5 |
| 도박·모의 도박·확률형 | 아니요 | G6 |
| 민감 주제(자살·자해 언급 — 문항이 있으면) | **아니요 + 문항 원문 확인.** 문항이 '언급'까지 넓게 물으면 **예**로 답하고 결과 등급을 기록 | G7. store-listing 6-1 |
| 사용자 간 상호작용·콘텐츠 공유 | **예(보수적)** | G8 |
| 위치 공유 | 아니요 | G9 |
| 디지털 상품 구매 | 아니요 | G10 |
| 무제한 인터넷 접근 | 아니요 | G11 |

- 예상 결과: 한국(게임) **GRAC 전체이용가**, 그 밖 지역 IARC Generic 3+. 'Users Interact' 표시가 붙을 수 있다.
- 3. 설문을 저장하고 등급 결과를 확인한 뒤 제출한다. 결과 캡처를 팀에 준다.
- 엇갈림: **상호작용 '예'의 이유**는 '링크로 공유' 코드가 이 빌드에 들어 있기 때문이다(store-listing 6-1). 그런데 테스터판 방침은 "링크로 공유는 이 빌드에서 꺼져 있다"고 적는다. 보수적으로 '예'로 가는 것이 문서 방침이다. `[팀 결정 필요: 꺼진 기능도 '예'로 답할지 — 지금 문서는 '예']`

### 2-5. 타깃층 및 콘텐츠 (Target audience and content)
- 타깃 연령: **13~15, 16~17, 18세 이상**이 권장안이다(store-listing 6-2, age-rating-answers T1). **다만 이 선택은 아직 확정되지 않았다**(PM 11-25: 콘솔에서 먼저 확인).
- **13~15를 고르면 Families 정책 질문이 따라붙을 수 있다.** 그래서 문서가 정한 **확인 절차**를 그대로 한다(age-rating-answers 2-1):
  1. 앱 콘텐츠 > **타깃층 및 콘텐츠** > 관리/시작.
  2. 13~15·16~17·18+ 체크 > **다음**. **마지막 '저장'은 누르지 않는다.**
  3. 다음 화면부터 화면마다 **전체 캡처**: Families 안내 문구, '아동에게 어필하는가' 질문, 광고 단계 질문, 스토어 등록 관련 추가 단계.
  4. 같은 방법으로 **16~17·18+만** 체크했을 때도 캡처.
  5. 뒤로 가기·변경 삭제로 **저장 없이** 나온다.
  6. 캡처를 `docs/release/evidence/d9-target-age/`(로컬)에 두고 팀에 알린다.
- 판정은 팀: Families 질문이 안 뜨면 13~15·16~17·18+로 저장. 뜨면 요건 표(age-rating-answers 2-2)를 보고 결정한다. `[팀 결정 필요: 13~15 포함 여부. 오너 캡처를 받은 뒤]` **이 항목만은 캡처를 받기 전에 저장하지 않는다.**
- 아동에게 어필하는가(물으면): **아니요** `[오너 확인]`. 근거: age-rating-answers T4(문구·스크린샷에 아동 표현 없음). 캐릭터가 귀여워 Google이 아동 어필로 볼 위험은 남는다.
- 도움말: Families는 13~15·16~17에도 'may be considered to include children in some locales'(age-rating-answers S4 출처. https://support.google.com/googleplay/android-developer/answer/9867159).
- 엇갈림 아님, 미해결 하나: ML Kit이 14세 미만 포함 모든 설치자에게 식별자를 Google에 보낸다. Families 요건 5번 쟁점(age-rating-answers 2-2 #5). `[팀 결정 필요]`

### 2-6. 뉴스 앱 (News apps)
- 답: **뉴스 앱이 아니다(아니요)**. 도움말 검색 결과: 뉴스·잡지 앱만 스스로 선언한다. 정확한 화면 글자 `[미확인]`.

### 2-7. 정부 앱 (Government apps)
- 답: **정부 앱이 아니다(아니요)**. store-listing 6-2 '정부 앱·금융 등 해당 없음'. 도움말(https://support.google.com/googleplay/android-developer/answer/9514050?hl=en)에 이 선언이 앱 콘텐츠 페이지에 있다고만 나오고 선택지 글자는 없다 `[미확인: 정확한 한국어 글자]`.

### 2-8. 금융 기능 (Financial features)
- 답: **"My app doesn't provide any financial features"**(금융 기능 없음) 고르고 **다음 → 저장**. 도움말: 모든 앱이 이 선언을 해야 하고, 금융 기능이 없어도 없다고 확인해야 한다(https://support.google.com/googleplay/android-developer/answer/13849271?hl=en). 근거: 결제 0(D-05, age-rating-answers G10).

### 2-9. 건강 앱 (Health apps)
- 답: **"My app doesn't provide any health features"**(건강 기능 없음) 고르고 **다음 → 저장**(https://support.google.com/googleplay/android-developer/answer/14738291?hl=en). 근거: store-listing 6-2 '건강·의료 앱 여부: 아니요', age-rating-answers T6.
- 엇갈림: Apple 쪽 설문은 'Health or Wellness Topics 예(보수적)'로 답한다(age-rating-answers 3-3, 위기 쪽지 때문). Play는 '건강 기능 없음'. 두 스토어 답이 다르다. 의도된 것이다(store-listing 6-2 / 6-3). `[팀 확인: Play 쪽도 같은 위기 쪽지 때문에 건강 앱 선언이 달라져야 하는지 — 법률 질문 E-7 회신 대기]`

### 2-10. 데이터 보안 (Data safety)
1. 앱 콘텐츠 > **데이터 보안(Data safety)** > **시작(Start)**. 순서: 개요 → **데이터 수집 및 보안** → **데이터 유형** → **데이터 사용 및 처리** → 스토어 등록정보 미리보기 → **제출(Submit)** (도움말 10787469). 중간 저장은 **초안으로 저장(Save as draft)**.
2. **무엇을 따르나**: `store-listing.md` 7-1은 서버 기능이 모두 켜진 판을 기준으로 표를 길게 적고 있다. 그러나 7-3의 **PM 판정(11-25)** 은 "**빌드 2는 테스터판 방침과 같은 범위(기기 ID·진단 — ML Kit)만 선언한다**"이다. 이 문서는 **그 PM 판정 = 테스터판 방침 기준**을 따른다.

**개요 질문**
| 질문 | 답 | 근거 |
|---|---|---|
| 필수 사용자 데이터 유형을 수집하거나 공유하는가 | **예(수집)** | 7-1 개요 |
| 수집하는 모든 데이터가 전송 중 암호화되는가 | **예** | 7-1 개요(HTTPS). 테스터판 방침 10절 |
| 사용자가 데이터 삭제를 요청할 수 있는가 | **예** (v7 해소) | 12-26 v7 패치로 `SITE_SCOPE=pages` 배포에서도 `https://mongmang.ink/delete/` 및 `https://mongmang.ink/en/delete/` 정적 삭제 안내 페이지가 HTTP 200으로 제공되도록 정합화 완료(기기 안 기록 즉시 삭제·`hello@mongmang.ink` 이메일 삭제·정식 출시 후 앱 내/웹 삭제 안내 일괄 기재). Cloudflare Pages 재배포 승인 직후 라이브 200 활성화 |
| 공유(제3자 전송) | **아니요** | 7-1 공유 줄(서비스 제공자 전송은 공유가 아니라고 봄. 법률 H-1 회신 전) |

**데이터 유형** (테스터 빌드 = ML Kit 흐름만)
| Play 분류 | 수집 | 공유 | 필수/선택 | 목적 | 근거 |
|---|---|---|---|---|---|
| **기기 또는 기타 ID** | 예 | 아니요 | **필수** | 분석(Google의 SDK 진단) | 7-1 표, 7-0 ML Kit 행. 처리 방식: 일시적 아님 |
| 앱 정보 및 성능 > **진단(Diagnostics)** | 예 | 아니요 | **필수** | 분석(Google의 SDK 진단) | 7-1 표. 크래시 로그는 '아니요'(크래시 SDK 없음) |
| 그 밖의 유형(위치·연락처·금융·건강·메시지·사진·파일·이메일 등) | **아니요** | — | — | — | 테스터판 방침 2절: 이름·전화·위치·사진 안 받음, 계정·이용 통계·광고·결제 없음 |

- **엇갈림**(같은 7-1 표 안): 표는 '앱 상호작용·사용자 ID·기타 사용자 생성 콘텐츠·기타 작업'도 `[빌드 2]`로 '예'라고 적지만, 같은 문서 7-3 PM 판정(11-25)은 빌드 2에서 이 항목들을 선언하지 않는다고 한다. 테스터판 방침도 "이용 통계·링크로 공유·클라우드 보관은 이 빌드에서 꺼져 있고 계정이 만들어지지 않는다"고 적는다. **이 문서는 7-3·테스터판 방침(2개 항목)을 따랐다.** 7-1 표의 [빌드 2] 태그와 7-1 머리의 "빌드 2부터 전부 선언" 문장이 낡았다. `[팀 결정 필요: 7-1 표를 7-3 PM 판정에 맞춰 고칠지 — 출시·정책]`
- 테스터 빌드는 `closed-test` 프로필(v3 켜짐)이다. **v3 기능이 켜진 빌드가 실제로 새로 보내는 것이 있으면** 위 답이 바뀐다. `[팀 확인 필요: 빌드 2 네트워크 기록 대조(로드맵 B8·W8) — 업데이트 확인·ML Kit 외 요청 0]`
- 도움말: 트랙이 비공개 테스트여도 Data safety를 **작성해야 한다**(내부 테스트만이면 면제)(10787469). 방침이 없으면 제출이 안 된다.
- 삭제 URL/계정 삭제 칸이 따로 나오면: `https://mongmang.ink/delete/` (store-listing 9절, 영문 `/en/delete/` 동시 지원 — v7 패치 반영 완료, 오너 승인 배포 후 활성).

### 2-11. 광고 ID (Advertising ID)
- 답: **광고 ID를 쓰지 않는다(아니요)**. 광고 SDK 0(age-rating-answers T5, 테스터판 방침 9절).
- Console의 정확한 화면 이름과 선택지는 공식 도움말에서 확인하지 못했다 `[미확인]`. 도움말(https://support.google.com/googleplay/android-developer/answer/6048248?hl=en)은 Android 13+ 앱이 `AD_ID` 권한을 매니페스트에 선언해야 한다고만 말한다.
- **함께 확인**: AAB의 병합 매니페스트에 `com.google.android.gms.permission.AD_ID` 가 **없는지**. 라이브러리가 끌고 올 수 있다(age-rating-answers 2-2 #4c). `[팀 확인 필요: 빌드 2 병합 매니페스트]` 있으면 팀이 제거하거나, Advertising ID 답을 '쓴다'로 바꾼다.

### 2-12. 그 밖에 나올 수 있는 칸
- **계정 삭제 URL**: 2-10 참고.
- **앱 카테고리·태그·연락처**: 3단계. 
- 새로 생긴 항목이 대시보드에 더 있으면 이름과 캡처를 팀에 준다. 문서에 답이 없으면 **오너가 지어내 답하지 않는다.**
- 모두 끝나면 앱 콘텐츠의 **조치 필요** 탭이 비어야 한다. 비었는지 캡처를 준다.

---

## 3단계. 스토어 등록정보 최소 항목

위치: **성장(Grow users) > 스토어 입점 정보(Store presence) > 스토어 등록정보(Store listing)**(도움말: Grow users > Store presence > Store listing, 9859152). 연락처는 같은 곳 **스토어 설정(Store settings) > 연락처 세부정보(Contact Details)**에서 이메일이 **필수**다.

이미지 규격(도움말 https://support.google.com/googleplay/android-developer/answer/9866151?hl=en):
- **앱 아이콘** 512×512, 32비트 PNG(알파 가능), 1024KB 이하
- **그래픽 이미지(피처 그래픽)** 1024×500, JPEG 또는 24비트 PNG(알파 없음)
- **휴대전화 스크린샷** 2~8장, PNG/JPEG, 각 8MB 이하, 각 변 320~3840px, 세로 9:16 또는 가로 16:9, 긴 변이 짧은 변의 2.3배 이하(게임·앱은 1080px 이상 4장 이상을 추천, 필수는 2장)

| 칸 | 한도 | 넣을 값 | 문구 위치 |
|---|---|---|---|
| 앱 이름 | 30자 | `몽망이 키우기` | store-listing 1-1 |
| 간단한 설명(Short description) | 80자 | 아래 코드 블록(52자) | store-listing 2절 |
| 자세한 설명(Full description) | 4000자 | store-listing 3-1 코드 블록(915자). 아래 주의 | store-listing 3-1 |
| 앱 아이콘 | 512×512 | `[팀 준비 필요]` | — |
| 그래픽 이미지 | 1024×500 | `[팀 준비 필요]` | — |
| 휴대전화 스크린샷 | 2~8장 | 아래 후보 | store-listing 8절 |
| 카테고리 | — | 게임 > **시뮬레이션** | store-listing 5절 |
| 연락처 이메일 | 필수 | `[오너 기입: 공개 연락 이메일]` | README A2 |

```
먹으로 쓴 한 마디, 스물여덟 밤. 날마다 붓으로 낱말 하나를 쓰면 몽망이가 몸으로 대답해요.
```
- 자세한 설명 전체는 `docs/release/store-listing.md` 3-1 코드 블록을 복사한다. **그대로 붙이기 전에 팀 확인이 필요한 점**:
  - 3-1 '글씨와 기록' 문단은 "'맡겨 두기'를 켜면 서버에 보관해요"라고 말한다. 테스터 빌드에서는 맡겨 두기가 꺼져 있다(테스터판 방침 1절). store-listing 머리 게시 조건 ③도 이 문단은 RC에서 방침 확인이 '일치'가 된 뒤에만 콘솔에 넣으라고 한다. `[팀 결정 필요: 테스터 단계 설명에서 그 문단을 빼는지]`
  - 3-1 '밥과 간식' 문단은 D-27 잠정이다(store-listing 머리 조건 ②). `[팀 결정 필요: 이 빌드에 밥·간식이 있는지]`
  - 3-1 '넣지 않은 것'의 "화면을 가리는 광고는 없어요" 등은 aso-geo Q1이 개정을 요청한 문장이다. `[팀 결정 필요]`
- **언어**: 기본 한국어만 먼저. 영어 문구(store-listing 2·3-2)는 영문명이 확정되기 전이라 지금 넣지 않는다 `[팀 결정 필요]`.
- **스크린샷 후보**(저장소 실제 파일, 모두 780×1688 세로. 긴 변/짧은 변 = 2.16배로 2.3배 이하라 규격에 들어간다):
  - `docs/app/v3-slice/12-complete.png` (다 자란 몽망이 — store-listing 8절이 첫 장으로 권하는 화면)
  - `docs/app/v3-slice/01-day1-home.png`, `02-ink-ground.png`, `03-word-sheet.png`, `05b-answer.png`, `06-inkstone-sheet.png`, `08-night1.png`, `11-night7-ire.png`
  - **쓰지 않는다**: `10a-stay-close.png`(위기 대응 '곁에 와 주는 말' 화면 — store-listing 8절·risk-check 1-1 금지).
  - 문제: 이 캡처가 실기기·에뮬레이터 캡처인지, 그림에 글자·상태 표시줄이 섞였는지 `[팀 확인 필요]`. store-listing 8절은 "v3 RC(01-05) 이후 실기기 캡처로 만든다"고 한다. 비공개 테스트에는 **임시 캡처로 충분한지** `[팀 결정 필요]`. 그 전까지 위 파일은 후보다.
  - 규칙: 실제 게임 화면만, 감정 낱말·공방 노트 설정·알림 권한 화면은 찍지 않는다(store-listing 8절).
- **아이콘 `[팀 준비 필요]`**: `apps/mobile/assets/icon.png`(1024×1024)는 **Expo 기본 아이콘(파란 갈매기)** 이다. 몽망이가 아니다. 아이콘 3안 결정(aso-geo 3절·number-one 3-3)이 끝나기 전이다. 정본 캐릭터 그림은 `docs/design/character/owner-front-2026-12-03.png`(512×438, 정사각 아님). 512×512 PNG가 필요하다.
- **그래픽 이미지 `[팀 준비 필요]`**: 1024×500. 저장소에서 찾지 못했다.
- 위 3개(아이콘·그래픽·스크린샷)는 **대시보드 과제를 막을 수 있다**(스토어 등록정보 과제). 팀이 파일을 주기 전에는 3단계를 끝낼 수 없다.
- 각 칸을 채운 뒤 **저장**. 아직 **게시하지 않는다.**

---

## 4단계. 비공개 테스트 트랙

도움말: https://support.google.com/googleplay/android-developer/answer/9845334?hl=en , https://support.google.com/googleplay/android-developer/answer/9859348?hl=en

### 4-1. 트랙과 테스터
1. 왼쪽 **테스트 및 출시(Test and release) > 테스트(Testing) > 비공개 테스트(Closed testing)**. 도움말은 기존 트랙의 **트랙 관리(Manage track)** 를 누르라고 한다. 트랙이 없으면 **트랙 만들기(Create track)** 가 있다 `[미확인: 지금 화면에서 새 트랙 만들기 버튼 이름]`.
2. 트랙 이름(만들 때): 
```
비공개 테스트 1
```
`[미확인: 트랙 이름 입력 단계]`
3. **국가/지역(Countries/regions)**: 
   - 위치는 도움말(9845334)이 'Distribute app releases to specific countries' 문서를 가리킨다. 화면에서 **국가/지역 탭**을 찾는다 `[미확인: 도움말 본문은 읽지 못함]`.
   - **한국은 포함한다.** 팀·지인 모집(8명)과 한국 커뮤니티가 몸통이다(README 1절 표).
   - Reddit(영어)·해외 교환 그룹의 테스터가 있는 나라는 그 나라가 목록에 있어야 설치할 수 있다 → **테스터가 사는 나라를 넣어야 한다.** `[팀 결정 필요: 한국 외 포함 국가]`. 단 법률 검토 범위는 한국·캐나다 퀘벡·필리핀·뉴질랜드(DECISIONS 11-25 '법률 검토 범위')이고 테스터판 방침 영어판이 어느 나라까지 다루는지 확인이 필요하다 `[팀 확인 필요: privacy-policy-tester.en.md 대상 국가]`. 미국을 넣을지는 정해진 바 없다.
4. **테스터(Testers) 탭** > 테스터 접근 방식: **Google 그룹(Google Groups)** 선택 > 그룹 주소를 입력한다.
```
[오너 기입: 그룹 주소, 예: mongmangi-testers@googlegroups.com]
```
   - 이메일 목록 방식도 있다(CSV, BOM 없는 UTF-8, 목록당 2,000명). **우리는 그룹을 쓴다**(README 4절 권장).
   - **그룹은 크기 제한이 없다. 테스터는 먼저 그룹에 가입한 뒤 옵트인해야 한다**(9845334).
5. **피드백 채널(Feedback)**: URL 또는 이메일 중 하나. 테스터의 옵트인 페이지에 보인다.
```
[오너 기입: 피드백 폼 B 링크]
```
   - 폼 B 만드는 순서: `owner-setup-12-13.md` 3절. 폼이 없으면 이메일 `[오너 기입: 문의 이메일]`.
   - 테스터는 테스트 트랙에서 공개 리뷰를 쓸 수 없어 이 채널이 필요하다(README 0절).
6. **변경사항 저장(Save changes)**. 옵트인 링크 **복사 버튼**이 이 화면에 있지만 **링크는 앱이 게시됨(Published) 상태가 되어야 보인다**(9845334). 지금은 비어 있어도 정상이다.

### 4-2. 새 출시 만들기
1. 비공개 테스트 > **새 출시 만들기(Create new release)**. 도움말: 이 버튼이 비활성이면 대시보드 설정 과제를 먼저 끝낸다.
2. **앱 서명**: 첫 출시면 **Play 앱 서명**을 켠다(1단계에서 약관을 이미 동의했다). 업로드 키는 EAS가 가진다 `[팀 확인 필요: 이번 AAB의 업로드 키]`.
3. **앱 번들 업로드**: `[팀 준비 필요: closed-test 프로필 AAB 파일 — 팀이 건넴]`을 끌어다 놓거나 **업로드**.
   - 오류가 나면 **오류 요약(Errors summary)** 을 캡처해 팀에 준다. 경고만 있으면 진행은 되지만 팀이 확인한다.
4. **출시 이름(Release name)** — 콘솔 안에서만 보인다.
```
비공개 테스트 1 (빌드 [팀 기입: 빌드 번호])
```
5. **출시 노트(Release notes)** — 언어 태그로 감싼다. 한 언어당 500자 이내(도움말 9859348). 제안:
```
<ko-KR>
몽망이 키우기 첫 비공개 테스트 빌드예요.
· 밤에 한 마디를 건네면 아침에 꿈 카드가 도착해요.
· 테스트 기간 14일 동안은 앱을 지우지 말고 가끔 열어 주세요.
· 헷갈린 곳이나 버그는 피드백 폼으로 알려 주세요.
</ko-KR>
```
   - 신청서에서 "테스트 뒤 바꾼 점"의 근거가 되므로, 빌드마다 **바뀐 점을 구체적으로** 쓴다(production-access-answers 체크리스트). 두 번째 빌드(12-24 전후, DECISIONS 결정 ②)부터는 바꾼 것을 한 줄씩 더한다.
   - 이 노트는 한국어만 넣었다. 영어 테스터용 노트가 필요하면 `<en-US>` 블록을 더한다 `[팀 결정 필요]`.
6. **초안으로 저장(Save as draft)** > **다음(Next)**.
7. 검토 화면에서 오류가 없으면 **출시 시작(Start rollout)**(처음 출시는 비율 선택 없음)을 누른다. 도움말은 이 줄을 "Start rollout"이라 적는다. 첫 비공개 테스트의 화면이 **검토 제출(Send changes for review)** 으로 나뉘는지 `[미확인]`.

### 4-3. 관리형 게시(Managed publishing) 권장값
- **권장: 끈다(기본값 그대로).**
- 켜면 대부분의 변경(출시·스토어 등록정보·앱 콘텐츠)이 검토 뒤에도 **오너가 직접 '변경사항 게시(Publish changes)'를 눌러야** 나간다. 위치: **게시 개요(Publishing overview) > 관리형 게시 상태(Managed publishing status) > 관리형 게시 켜기(Turn on managed publishing)**(https://support.google.com/googleplay/android-developer/answer/9859654?hl=en).
- 끄는 이유: 12-14 안에 옵트인 링크가 필요하다. 켜 두면 검토가 끝나도 한 번 더 눌러야 해서 하루를 놓칠 수 있다. 테스터 목록(그룹) 멤버 변경은 켜져 있어도 면제라 영향은 작지만, 트랙 설정 변경은 보류된다(9859654).
- 도움말은 비공개 테스트 트랙에 관리형 게시가 적용되는지 **직접 말하지 않는다** `[미확인]`. 켜진 것을 발견하면 4-2 이후 "게시 개요" 화면에서 보류된 변경이 있는지 본다. **내부 테스트(Internal)는 관리형 게시 대상이 아니다**(9859654).

### 4-4. 검토 제출 뒤
- [ ] 홈 앱 이름 아래 상태와 **게시 개요(Publishing overview)** 의 **검토 중(In review)** 을 하루 두 번 확인한다.
- [ ] 거절·경고 메일이 오면 본문을 **통째로 팀에 붙인다.** 요약하지 않는다.
- [ ] Play 앱 서명 키의 SHA-256: **테스트 및 출시 > 앱 무결성(App integrity) > 앱 서명(App signing)** 에서 '앱 서명 키 인증서'의 SHA-256 지문을 복사해 팀에 준다 `[미확인: 메뉴 이름 — Play 도움말 읽지 못함]`. 팀이 `app.json`의 앱 링크 값과 사이트 배포 환경변수(`ANDROID_CERT_SHA256`)에 같은 값을 넣는다(DECISIONS 11-25 C10 '오너 몫'). `[오너 기입: SHA-256 값]`

---

## 5단계. 검토 통과 뒤: 옵트인 링크와 오너 폰 확인

### 5-1. 옵트인 링크가 나오는 곳
1. 앱 상태가 **게시됨(Published)** 이 되면 **테스트 및 출시 > 테스트 > 비공개 테스트 > 해당 트랙 > 테스터 탭**에 **링크 복사(Copy link)** 가 나타난다(9845334: 옵트인 링크는 앱 상태가 Published일 때만 보인다).
2. 그 링크가 테스터가 누르는 **옵트인 링크**다(`play.google.com/apps/testing/com.piousangel.mongmange` 꼴 `[미확인: 정확한 주소 형식]`).
3. 복사해서 팀 채팅에 붙인다. 팀이 `tester-guide.md`·`posts.md`의 `{옵트인링크}`에 넣는다.
```
[오너 기입: 옵트인 링크]
```
- **스토어 검색에는 안 나온다.** 링크 공유가 필수다(README 0절).

### 5-2. 오너 본인 폰에서 확인 (15분, 12-14 예정 — README 일정)
준비: **Android 폰**, Play 스토어에 로그인된 **테스터로 등록할 구글 계정**. 이 계정이 **구글 그룹 멤버**여야 한다.
1. 폰에서 **구글 그룹 가입**: 그룹 페이지 링크를 열고 **그룹 가입 요청**. 승인은 오너가 노트북의 그룹 화면에서 한다(`owner-setup-12-13.md` 1-3).
2. 승인되면 폰 브라우저(Chrome)에서 **옵트인 링크**를 연다. 구글 로그인 계정이 위 계정인지 확인한다.
3. **테스터 되기(Become a tester)** 를 누른다. (같은 화면에 '테스트 나가기' 단추가 생기면 참가 상태다.)
4. 화면의 **Google Play 에서 다운로드** 링크를 눌러 설치한다. 몇 분 걸릴 수 있다.
5. 앱을 열어 첫 화면까지 본다. 앱이 **뜨는지, 바로 꺼지지 않는지**만 확인한다.
6. 같은 폰에서 **앱을 지우지 않는다.** 옵트인한 날이 Day 1이고 14일 연속이 필요하다(14151465).
7. 확인 결과를 팀에 알린다: `[오너 기입: 옵트인됨 / 설치됨 / 앱 열림 / 막힌 화면]`.
- 안 보이거나 설치가 안 되면: 화면 캡처 + 사용한 구글 계정이 그룹 멤버인지 먼저 확인한다. 그룹 가입 직후에는 몇 분~몇 시간 걸릴 수 있다 `[미확인]`.

### 5-3. 끝나면 (프로덕션 신청까지)
- 12명 이상이 14일 연속 옵트인하면 대시보드에서 **프로덕션 신청(Apply for production)** 을 누르고 3부분 질문에 답한다. 초안은 `docs/marketing/tester-recruit/production-access-answers.md`. 신청일은 README 일정상 12-29.
- 도움말 14151465: 신청 심사는 "보통 7일 이하, 가끔 더 길다". README는 01-06 제출 전 승인 여부를 위험으로 보고 있다.

---

## 끝나면 팀에 넘길 것
- [ ] 0단계 결과: 앱 있음/없음, 계정 확인 남은 항목, 대시보드 '프로덕션 접근 권한' 카드 캡처
- [ ] 2-5 타깃 연령 확인 캡처(Families 질문이 뜨는지)
- [ ] 2-4 콘텐츠 등급 결과 캡처, 문항 원문
- [ ] 앱 콘텐츠 '조치 필요' 탭이 비었는지 캡처
- [ ] 4-1 트랙 설정 화면 캡처, 4-2 오류 요약(있으면)
- [ ] 검토 결과(통과/거절)와 시각
- [ ] 옵트인 링크, 앱 서명 키 SHA-256
- [ ] 오너 폰 옵트인·설치 결과(5-2)

---

## 부록. 확인한 Play 도움말 (2026-12-12)

| 주제 | 주소 |
|---|---|
| 12명·14일, 프로덕션 신청 | https://support.google.com/googleplay/android-developer/answer/14151465?hl=en |
| 테스트 설정(그룹·이메일·피드백·옵트인 링크) | https://support.google.com/googleplay/android-developer/answer/9845334?hl=en |
| 앱 만들기·대시보드·스토어 등록정보 | https://support.google.com/googleplay/android-developer/answer/9859152?hl=en |
| 출시 만들기·출시 노트 | https://support.google.com/googleplay/android-developer/answer/9859348?hl=en |
| 앱 콘텐츠 선언(방침·광고·로그인·타깃·등급) | https://support.google.com/googleplay/android-developer/answer/9859455?hl=en |
| Data safety | https://support.google.com/googleplay/android-developer/answer/10787469?hl=en |
| 금융 기능 | https://support.google.com/googleplay/android-developer/answer/13849271?hl=en |
| 건강 앱 | https://support.google.com/googleplay/android-developer/answer/14738291?hl=en |
| 정부 앱 | https://support.google.com/googleplay/android-developer/answer/9514050?hl=en |
| 광고 ID | https://support.google.com/googleplay/android-developer/answer/6048248?hl=en (화면 이름은 없음) |
| 관리형 게시 | https://support.google.com/googleplay/android-developer/answer/9859654?hl=en |
| 계정 확인 | https://support.google.com/googleplay/android-developer/answer/10841920?hl=en |
| 검토 시간 | https://support.google.com/googleplay/android-developer/answer/9859751?hl=en |
| 이미지 규격 | https://support.google.com/googleplay/android-developer/answer/9866151?hl=en |
| 타깃층(age-rating-answers에서 인용, 이번에 다시 읽지 않음) | https://support.google.com/googleplay/android-developer/answer/9867159 |

확인 못 한 것은 본문의 `[미확인]`에 적었다. 주요 항목: 뉴스 앱·정부 앱·광고 ID 선언의 화면 글자, 새 비공개 트랙 만들기 버튼 이름, 국가 선택 화면, 검토 제출 순서, 새 계정의 첫 검토 시간, 앱 서명 메뉴 이름, 대시보드 '프로덕션 접근 권한' 카드 이름.
