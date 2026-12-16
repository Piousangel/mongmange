# S3 처리방침·Data safety 테스터판 최종 대조 (2026-12-16)

- 범위: 처리방침 ko·en(테스터판 + 게시용 v3.3), store-listing 7절(Data safety·App Privacy), play-closed-test-walkthrough 2-10, age-rating-answers, README W8, 사이트 /facts. 이것들을 `origin/main`(7351a7f) 코드와 대조했다.
- 이 문서는 내부용이다(게시하지 않음). 법률 자문이 아니다.
- 코드·DECISIONS·roadmap·사이트 코드는 고치지 않았다. 고친 것은 테스터판 처리방침 ko·en 두 파일뿐이다.

## 0. 코드에서 확인한 1.0 사실(근거)

| 사실 | 근거 |
|---|---|
| 한 마디 입력은 키보드다. ML Kit Digital Ink는 빌드에 없다 | `apps/mobile/app.json` `withInkRecognizer` `enabled:false`, `apps/mobile/modules/`에 ink-recognizer 없음(ire-encoder·session-backup·share-target·widget-bridge뿐), `package.json`에 ML Kit 의존 0 |
| 쓴 글자는 저장 0, 말결만 남음. 업로드 허용 목록에 글자 없음 | `apps/mobile/test/v15-privacy.test.ts`, `packages/core/src/v3/state.ts` `V3_UPLOAD_FIELDS = words·life·meal·pantry·tonightCounted`(말은 `{attachStroke, sense}`) |
| 집계 핑은 테스터 빌드에서 안 나간다 | `apps/mobile/src/net/gate.ts` `METRICS_SETTING_CONNECTED = false` → `metricsConsent`가 늘 false. `EXPO_PUBLIC_API_BASE` 비면 `apiBase=''` |
| 핑 모양(켰을 때) | `packages/contract/src/index.ts` `pingSchema`(strict): cohortDay, dayN, platform, appVer(`1.0`), lang, dims{nt, wg, moon}, events[open + 13종]. 기기 id·글자·결 id 칸 없음. 13종 = 게시용 방침 K3과 일치 |
| 원격 설정·콘텐츠 | `apps/mobile/src/net/remote-public-keys.json` `keys: []` → 어떤 원격 문서도 받아 쓰지 않음. 다만 `STATIC_BASE`가 있으면 요청은 나갈 수 있음(`signedDoc.ts` L131: url이 비면 skipped) |
| 서버 주소 환경 변수 | `apps/mobile/eas.json`(closed-test 포함)에 `EXPO_PUBLIC_*` 없음. EAS 쪽 환경 변수는 읽지 않았다(.env·비밀 금지) → README W8 ①(`eas env` 조회)이 아직 필요 |
| OTA | `apps/mobile/plugins/withSelfHostedUpdates.js` L50-57: `closed-test`·`internal-test` 프로필은 `updates.enabled = false`(채널·서명 제거). `app.json`도 `checkAutomatically: ERROR_RECOVERY_ONLY`. 즉 **비공개 테스트 AAB는 업데이트 요청을 보내지 않는다.** `apps/mobile/src/ota/index.ts`는 `isEnabled !== true`면 시작하지 않음 |
| 크래시·분석·광고 SDK | `apps/mobile/package.json`에 Sentry·Firebase·Crashlytics·Analytics·광고 SDK 없음 |
| 알림 | `expo-notifications` 로컬 예약만, 푸시 토큰 요청 코드 없음. `googleServicesFile` 없음 |
| 앱 링크 | `/m/*` 링크를 열면 `LinkReceiver`가 `STATIC_BASE`로 페이지를 가져옴. `STATIC_BASE`가 비면 못 가져옴(앱은 '보여 드릴 수 없어요') |
| 맡겨 두기·로그인 | 플래그 `cloud:false` 기본, `SUPABASE_URL·KEY`가 비면 로그인 포트 자체가 없음 |
| 나머지 네트워크 호출 | `fetch(` 호출처 = `net/index.ts`, `cloud/index.ts`, `net/LinkReceiver.tsx` 셋뿐(모두 위 주소가 비면 no-op) |

결론: 지금 코드·eas.json 그대로면 **테스터 빌드(closed-test)는 기기 밖으로 나가는 요청이 0**이다. 단 EAS 환경 변수(W8 ①)와 실기기 네트워크 캡처(W8)로 확인해야 확정이다.

## 1. 불일치 표

줄 번호는 수정 전(`origin/main`) 기준이다. 상태: 고침 = 이 브랜치에서 테스터판 ko·en을 고침 / 표 = 고치지 않고 고칠 문장을 적음 / 오너·법률 = 뜻이 바뀌어 사람이 결정.

| # | 문서 | 줄 | 지금 문장 | 실제 코드·결정 | 고칠 문장 | 상태 |
|---|---|---|---|---|---|---|
| 1 | privacy-policy-tester.ko.md | 11 | "붓으로 쓴 글씨는 휴대폰 안에서만 읽어요" | 1.0은 키보드 입력, ML Kit 없음 | "'한 마디'는 키보드로 적어요. 적은 글자는 저장하지 않고 어디로도 보내지 않아요." | 고침 |
| 2 | privacy-policy-tester.ko.md | 13 | "나가는 것은 두 가지… 손글씨를 읽는 Google 기능이…" | ML Kit 요청 0 | "휴대폰에서 나가는 것은 앱이 새 버전이 있는지 물어보는 것 하나예요…" | 고침 |
| 3 | privacy-policy-tester.ko.md | 19 | "보내는 정보는 1-1과 1-2뿐" | 1-2 삭제 | "1-1뿐" | 고침 |
| 4 | privacy-policy-tester.ko.md | 33-38 | 1-2절 손글씨 인식(ML Kit 모델 내려받기·진단 정보) | 1.0에 없음(DECISIONS 12-08, privacy-checklist V15 부기) | 절 삭제 | 고침 |
| 5 | privacy-policy-tester.ko.md | 44 | "붓으로 쓴 '한 마디'의 획 좌표와 그 말이 닿은 분류값" | 글자 저장 0, 말결만(12-16 V15). 화면에 그은 획·시간·필압은 저장됨 | "키보드로 적은 '한 마디'가 닿은 말결 값(적은 글자 자체는 저장하지 않습니다), 화면에 그은 획의 좌표·시간·필압, …" | 고침 |
| 6 | privacy-policy-tester.ko.md | 81, 87, 94, 95, 100 | 6절 서문의 ML Kit 예외 문장, ML Kit 표 행, 거부 방법의 '손글씨 인식', ML Kit 진단 단락, 7절 '인식 모델 내려받기' | ML Kit 없음 | 해당 문장·행 삭제, '업데이트 확인'만 남김 | 고침 |
| 7 | privacy-policy-tester.en.md | 11, 13, 19, 33-38, 44, 81, 87, 94, 95, 100 | 위 1~6과 같은 영문 | 같음 | ko와 같은 방식(영문 대응 문장으로) | 고침 |
| 8 | privacy-policy-tester.ko/en.md | 1-1절(L21-31), 5절 표, 6절 Cloud Run·Firebase 행, 8·10절 | "두 번째 실행부터 하루 한 번 업데이트 서버에 묻는다" | closed-test 프로필은 OTA를 일부러 끔(`withSelfHostedUpdates.js` L50-57, 채널 없는 바이너리가 운영 OTA를 받지 않게). 빌드를 바꾸는 일이 아님 | 1-1을 '이 테스트 빌드는 업데이트 확인 요청을 보내지 않습니다'로 줄이고 관련 행·문장 삭제(처리하지 않는 것을 지우는 정정). 정식 1.0에서 OTA를 켤 때 다시 씀 | 고침(PM 승인) |
| 9 | privacy-policy-tester.ko/en.md | 1절 서문 | "링크로 공유·맡겨 두기는 꺼져 있다"만 말함. `/m/*` 링크를 열면 `STATIC_BASE`가 있을 때 mongmang.ink에 페이지 요청이 나감. 원격 설정·콘텐츠도 `STATIC_BASE`가 있으면 요청이 나감 | `STATIC_BASE`가 빈 채로 빌드되면 해당 없음(eas.json엔 없음). EAS 환경 변수에 있으면 1절에 항목을 더해야 함(README W8 ①) | 이 확인 결과에 따라 결정 | **오너 확인**(`eas env` 조회) |
| 10 | privacy-policy.ko.md | 9, 21(K9), 159-161, 256, 263, 275, 377 | ML Kit 손글씨 인식·진단 정보·국외 이전 행을 '출시 시점 사실'로 적음 | 1.0에 없음. 1.x에서 다시 연다 | 3-3의 손글씨 인식·ML Kit 진단·목적 단락, 국외 이전 표 ML Kit 행, 275행 단락, K9 행을 '1.0에 없음, 1.x 도입 때 추가'로 바꾸거나 삭제. 3-3 입력 문장은 "키보드로 적고 글자는 저장하지 않음" | **오너·법률**(게시용 본문의 처리 항목·국외 이전 범위가 바뀜. 고치지 않음) |
| 11 | privacy-policy.en.md | 8, 94-96, 191, 198, 210, 322 | 10과 같은 영문 | 같음 | 같음 | **오너·법률** |
| 12 | store-listing.md | 7-0 L246, 7-1 L264·274·279, 7-2 L297·303, 7-3 L317, v0.3·0.4 머리 | Device ID(설치별 식별자)·진단을 ML Kit 근거로 '필수 수집' 선언 | ML Kit 없음 → 근거 소멸. 선언하면 사실과 다른 과다 선언 | 해당 행 삭제(아래 3절 초안). OTA 쪽 서술도 closed-test는 OTA 꺼짐 반영 | 표(7절 고치기는 출시·정책 몫) |
| 13 | play-closed-test-walkthrough.md | 141, 158, 168-176 | '테스터 빌드 = ML Kit 흐름만', 기기 ID·진단 '예' | 테스터 빌드는 보내는 것 0(OTA 꺼짐, ML Kit 없음, 핑 꺼짐) | 데이터 유형 표 첫 두 행을 '아니요'로, 개요 '수집·공유 = 아니요' | 표(Play Console 입력 전에 고칠 것) |
| 14 | age-rating-answers.md | 64, 99, 101, 182, 204, 220 | ML Kit 진단 전송이 Families·COPPA·연령 확인 전 전송 쟁점 | ML Kit 없음 → 해당 쟁점이 1.0에서 사라짐 | 4a·4c·5 근거와 182행을 '1.0 해당 없음'으로 | 표 |
| 15 | README.md | 68(W8), 70(③④) | "실기기 캡처(업데이트 확인·ML Kit만)", "V2 ML Kit 모듈이 빌드 2에 들어감" | ML Kit 없음, 업데이트 요청도 closed-test는 0 | W8 캡처 기대값을 '요청 0'으로, ④를 '들어가지 않음 → 1-2 제외(이 브랜치가 반영)'로 | 표 |
| 16 | 사이트 /facts '지금' 목록 | `apps/web-static/scripts/site.mjs` L88(ko), L127(en) | "테스트 빌드는 손글씨를 Google ML Kit으로 기기 안에서 읽어요… 진단 정보가 가요…" / 영문 대응 | 1.0 키보드 | ko: "한 마디는 키보드로 적어요. 적은 글자는 저장하지 않고 어디로도 보내지 않아요." / en: "You type your word of the day on the keyboard. The letters you type are not stored and are not sent anywhere." | 고침(site.mjs·site.test.mjs) |
| 17 | 사이트 FAQ | `site.mjs` L104(ko), L142(en) | "글씨를 Google ML Kit으로 기기 안에서 읽고, 쓴 글씨와 인식 결과는 … 보내지 않아요" | 같음 | ko: "아니요. 한 마디는 키보드로 적고, 적은 글자는 저장하지 않으며 Google이나 운영자에게도 보내지 않아요. 정식 출시판의 내용은 출시 때 개인정보처리방침에 적어요." / en: "No. You type your word of the day on the keyboard; the letters are not stored and are not sent to Google or to us. The details for the full release will be in the Privacy Policy at launch." | 고침(site.mjs·site.test.mjs) |
| 18 | 사이트 시험 | `apps/web-static/test/site.test.mjs` L134-147, L179-193 | `/ML Kit으로 기기 안에서 읽어요…/`, `id="s-1-2"`, 외부 링크 '두 곳'(Google ML Kit 데이터 공개 문서 포함) 단언 | 1-2절·ML Kit 링크 삭제됨 | 사이트 문장(16·17)과 같이 단언 수정, s-1-2 단언 제거, 외부 링크 수 재계산. **이 브랜치의 처리방침 md 변경 때문에 `vitest run test/site.test.mjs`가 1건 실패한다**(아래 4절). 사이트 수정이 병합될 때 같이 고쳐야 한다 | 고침(site.mjs·site.test.mjs) |
| 19 | privacy-policy-tester.*.md | 11절(보호책임자) | `[성명 또는 상호 — 오너 기입]`, 시행일 `[게시일 — 오너 기입]` | 오너 몫 | 건드리지 않음. 자리표시자 유지 | 오너 |

일치 확인된 것(고칠 것 없음): 이용 통계·계정·광고·결제 없음(핑 꺼짐, SDK 없음), 로컬 알림만·푸시 토큰 0, 꿈 카드 저장·공유는 사용자가 누를 때만, 평가 창은 Google Play가 띄움, 핑 13종·차원(게시용 K3·K4), 쿠키·추적 없음.

## 2. 고친 것

- `docs/release/privacy-policy-tester.ko.md`, `privacy-policy-tester.en.md`
  - ML Kit 손글씨 인식 문장 전부 삭제(1-2절, 서문 요약, 6절 표 행과 설명, 7절 문장).
  - '한 마디는 키보드, 글자는 저장·전송 0' 문장으로 교체. 기기 안 정보에서 '획 좌표·분류값'을 '말결 값(글자는 저장 안 함)'으로 정정.
  - 1-1 업데이트 확인, 운영자·보호책임자 칸, 시행일 자리표시자는 그대로 둠.
- 2차 커밋: 테스터판 1-1·5·6·8·10절의 OTA 문구를 '요청 보내지 않음'으로 정정. `apps/web-static/scripts/site.mjs`(/facts '지금' 목록·FAQ ko·en)와 `test/site.test.mjs`(s-1-2 기대 제거, ML Kit·손글씨 인식 문장 0 단언, 외부 링크 한 곳)를 새 사실에 맞춤.
- 게시용 방침·store-listing·walkthrough·age-rating·README는 고치지 않았다(표 10~15).

## 3. Data safety 양식 칸별 답 초안

입력은 하지 않았다(오너 몫). 근거는 0절이다.

### 3-1. 비공개 테스트 빌드(closed-test AAB, 지금 코드 기준)

| 칸 | 답 초안 | 비고 |
|---|---|---|
| 필수 사용자 데이터를 수집하거나 공유하는가 | **아니요(수집 안 함)** | 앱이 기기 밖으로 보내는 요청 0. W8 ①(`eas env`)·실기기 네트워크 캡처로 확정한 뒤. 표 8·9가 '요청 있음'으로 뒤집히면 3-2로 |
| 전송 중 암호화 | (수집 안 함이면 해당 칸 없음). 모든 서버 통신은 HTTPS | |
| 데이터 삭제 요청 | 수집 안 함이면 칸 없음. 방침 8절 삭제는 `hello@mongmang.ink` 메일 | walkthrough 2-10의 '삭제 URL' 결정은 불필요해짐 |
| 데이터 유형별 수집·공유·목적·선택 여부 | 전부 **수집 안 함·공유 안 함** | 기기 또는 기타 ID, 진단 행은 ML Kit 근거라 삭제 |
| 개인정보처리방침 URL | `https://mongmang.ink/privacy`(테스터판) | 게시는 오너 |
| Families·독립 보안 검토 | 해당 없음·아니요 | 타깃 연령 결정은 age-rating-answers 따름 |

### 3-2. 업데이트 확인을 켠 채 내는 경우(표 8 (a)) 또는 `STATIC_BASE`가 켜진 경우(표 9)

| 데이터 유형 | 수집 | 공유 | 목적 | 선택 여부 | 비고 |
|---|---|---|---|---|---|
| 기기 또는 기타 ID | 아니요 | 아니요 | — | — | 설치 id(`EAS-Client-ID`)는 상수로 덮어 보냄(`PRIVACY_HEADERS`). ML Kit 근거도 없음 |
| 앱 정보 및 성능 > 진단 | 아니요 | 아니요 | — | — | 크래시 SDK 없음, 오류 텍스트는 `-`로 덮음 |
| 앱 활동 > 앱 상호작용 | 아니요 | 아니요 | — | — | 핑 꺼짐(`METRICS_SETTING_CONNECTED=false`) |
| IP 주소·요청 정보 | 저장 0(메모리에서 약 1분 속도 제한 + Google 접속 기록 미수신) | 아니요 | 앱 기능 | 필수 | Play가 '일시 처리(ephemeral)'로 볼지는 **오너·법률 확인 필요**. 보수적으로 선언하려면 법률 회신 뒤 |

### 3-3. 정식 출시 1.0 Data safety에서 바뀌는 것(store-listing 7-1 대비)

- 삭제: '기기 또는 기타 ID'(ML Kit 설치별 식별자), '진단'(ML Kit). 두 행의 선택 여부는 '필수'였다.
- 유지: 앱 상호작용(선택, 기본 꺼짐, 분석), 사용자 ID(선택, 앱 기능·계정 관리), 기타 사용자 생성 콘텐츠(선택, 앱 기능), 기타 작업(선택, 앱 기능). 맡겨 두기·링크를 1.0에 켤 때만. 공유 칸은 모두 '아니요'(법률 H-1 회신 전).
- App Privacy(iOS): Device ID(Linked)·Diagnostics(Linked) 행 삭제. Product Interaction(Not Linked), User ID·Other User Content·Gameplay Content·Other Usage Data(Linked)는 맡겨 두기·링크를 켤 때 유지.
- Families 정책 5번 쟁점('연령 확인 전 ML Kit 전송')은 1.0에서 사라진다. 1.x에서 손글씨 인식을 넣을 때 다시 연다.

## 4. 시험

- 사이트 빌드가 `docs/release/privacy-policy-tester.*.md`를 읽어 시험한다(`apps/web-static/test/helpers.mjs` L20, `site.test.mjs`).
- 2차 커밋 뒤 `apps/web-static`에서 `npx vitest run`(전체) 147건 전부 통과(home.test.mjs 포함), `npx tsc --noEmit` 오류 없음.
- 1차 커밋 시점에는 site.test.mjs 1건이 실패했으나(s-1-2 기대) 2차에서 고침.

## 5. 오너 몫과 확인이 필요한 것

오너 몫
1. 운영자 성명(또는 상호)·보호책임자 칸, 시행일 입력. `{{…}}`·`[… — 오너 기입]` 자리표시자는 그대로 둠.
2. 테스터판 게시(W1~W8), Play Console 방침 URL·Data safety·삭제 URL 입력. 이 브랜치는 어느 것도 입력·게시하지 않았다.
3. `eas env` 조회로 `EXPO_PUBLIC_API_BASE`·`STATIC_BASE`·`SUPABASE_*`가 closed-test에 없음을 확인(표 9).

오너·법률 확인 필요
1. 표 8(OTA): 정정함. 정식 1.0에서 OTA를 켤 때 업데이트 확인 문장·Cloud Run·Firebase 국외 이전 행을 다시 써야 한다.
2. 표 10·11: 게시용 방침 v3.3의 ML Kit 항목(처리 항목·국외 이전 행·위탁 아님 설명) 삭제 또는 '1.x' 이월 문구.
3. 표 12~14: Data safety·App Privacy 예상 답과 Families 쟁점 정리.
4. 3-2 마지막 행: IP를 Play 분류에서 어떻게 볼지(일시 처리 여부).
5. `expo-notifications`가 Android에 끌어오는 Firebase 메시징 구성요소가 `google-services.json` 없이 설치 id를 만들지 않는지(AAB 병합 매니페스트·네트워크 캡처로 확인 — 코드만으로는 확정 못 함).

## 추가(12-16 밤 V15 남은 문구)

앱의 맡겨 두기 문구를 실제 업로드 칸에 맞췄다(브랜치 `fix/v15-cloud-copy`). 1.0의 한 마디는 키보드 입력이고 '건네기'는 획 점열이 비어 있다(`raw: []`, DECISIONS 12-16 V15). 업로드 본문의 봉투 획은 점열이 빈 문자열이고, v3 칸은 `words`(날마다 `attachStroke`·`sense`만)·`life`·`meal`·`pantry`·`tonightCounted`뿐이다. 쓴 글자와 획 좌표는 올라가지 않는다.

테스터판(`privacy-policy-tester.*.md`)은 맡겨 두기가 꺼진 빌드라 맡겨 두기 업로드 문장이 없어 고칠 곳이 없다(19행 ko / 19행 en 모두 '꺼져 있어 서버로 가지 않음').

게시용 v3.3은 고치지 않았다. 게시 전에 고칠 문장(ko·en 12-16 현재 줄 기준, 시험 `apps/mobile/test/cloud-v3.test.ts`의 `FIELD_WORDS.words`와 같이 고쳐야 한다):

| 위치 | 지금 | 고칠 방향 |
|---|---|---|
| ko 2절 한 마디 행(104행) | '맡겨 두기를 켜면 날마다 몸에 붙은 한 획의 좌표와 분류값만 보관합니다(3-5). 나머지 글씨는 기기에만 남습니다' | '맡겨 두기를 켜면 날마다 건넨 한 마디가 닿은 말결(분류값)과 그날의 기록만 보관합니다(3-5). 쓴 글자와 획은 올리지 않습니다' |
| ko 3-5 한 마디(176행) | '날마다 몽망이 몸에 붙은 한 획의 좌표와 그 말의 분류값만 보관합니다. 나머지 글씨는 기기에만 남습니다. … 지난날 쓴 글씨 전체는 볼 수 없습니다' | '날마다 건넨 한 마디가 닿은 말결(분류값)과 말마다 쓴 날(몇 번째 날·쓴 시각)만 보관합니다. 쓴 글자와 획 좌표는 올리지 않습니다. 그래서 되찾아도 지난날 쓴 말의 글자는 볼 수 없습니다' (뒤의 '말마다 쓴 날…' 문장은 시험이 요구하는 현행 문장을 유지) |
| ko 12절 열람 행(295행) | '게임 기록의 날 수·획 수·크기' | '날 수·한 마디 수·크기'(앱 화면 줄이 '한 마디 N개'로 바뀜) |
| ko 12-x(328행) | '날짜 수·획 수·버전 외의 값을 꺼내 저장하지 않으며' | '날짜 수·한 마디 수·버전'(서버 필드명 strokesTotal은 그대로, 뜻은 말 수) |
| en 서문(24행) | 'we keep only the single stroke that became part of your Mongmangi's body each day and the word's category' | 'we keep only the word category each day's word fell into and that day's record; the letters you type and any stroke points are not uploaded' |
| en 2절(39행) | 'If you turn on Keep it safe, we keep only the stroke coordinates … and category' 대응 문장 | 위와 같은 사실로 |
| en 3-5(111행) | 'for each day, we keep only the single stroke that became part of Mongmangi's body and the word's category' | 'for each day, we keep only the category the word fell into and the day it was written; no letters or stroke points' |
| en 12절 열람 행(230행) | 'number of strokes' | 'number of words' |

시험 연동: `cloud-v3.test.ts`의 `FIELD_WORDS.words`(ko '한 획의 좌표와 그 말의 분류값', en 'single stroke that became part of')와 `cloud-mydata.test.ts`의 `TERMS.save`('획 수'/'number of strokes')는 게시용 v3.3 문장을 읽으므로, 방침을 고칠 때 같은 커밋에서 바꿔야 한다. 이번 커밋은 방침을 건드리지 않아 둘 다 그대로 통과한다. 또 `V3_DEVICE_ONLY_FIELDS` 단언(`obsShown`·`folded` 누락)은 origin/main에서 이미 실패 중이다(이번 변경과 무관).
