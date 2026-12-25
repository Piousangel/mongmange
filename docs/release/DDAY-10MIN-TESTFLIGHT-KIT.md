# D-Day 10분 TestFlight 출시 턴키 키트 (몽망이 `Piousangel/mongmange`)

- 작성: 2026-12-25 / 기준: RC2(`main` `f06d6d4` 이후), iOS 번들 ID `com.piousangel.mongmange`, App Group `group.com.piousangel.mongmange`, 위젯 타깃 `com.piousangel.mongmange.widget` (iOS 16.4+)
- 목적: Apple Developer 승인(`Team ID` 10자리)과 App Store Connect 앱 생성(`ASC App ID`)이 도착한 즉시 **10분 안에 TestFlight 업로드 및 App Store Connect 메타·스크린샷 등록까지 완료**하는 단계별 복붙 실행표.
- 원칙: **실제 저장소에는 오너의 실명·개인정보·Team ID를 미리 넣지 않는다.** D-Day 당일 오너가 아래 1명령 치환 스크립트(`scripts/wire-dday-inputs.mjs`)로 주입하고 검증 통과 후 빌드·업로드한다.

---

## 0. D-Day 전 준비값 및 실제 공란 위치표

### 0-1. 개인정보처리방침(테스터판) 실제 공란 4칸 (`rc1-preflight --target testflight` 필수 게이트)

| # | 파일 경로 | 라인 | 현재 플레이스홀더 | 대응 플래그 / 배포 env | 예시 값 |
|---|---|---:|---|---|---|
| 1 | `docs/release/privacy-policy-tester.ko.md` | 4 | `[게시일 — 오너 기입]` | `--effective-date` / `POLICY_EFFECTIVE_DATE` | `2026-12-26` → `2026년 12월 26일` |
| 2 | `docs/release/privacy-policy-tester.ko.md` | 101 | `[성명 또는 상호 — 오너 기입]` | `--privacy-officer` / `PRIVACY_OFFICER` | `행복가게` 또는 운영자 실명 |
| 3 | `docs/release/privacy-policy-tester.en.md` | 4 | `[Posting date — owner to fill]` | `--effective-date` / `POLICY_EFFECTIVE_DATE` | `2026-12-26` → `December 26, 2026` |
| 4 | `docs/release/privacy-policy-tester.en.md` | 101 | `[Name or business name — owner to fill]` | `--privacy-officer` / `PRIVACY_OFFICER` | `행복가게` 또는 영문 상호 |

> 참고: 연락 이메일은 `hello@mongmang.ink`가 `apps/web-static/scripts/site.mjs:27`(`CONTACT`) 및 `privacy-policy-tester.{ko,en}.md:5, 103`에 이미 연결되어 있다. 정식 출시 전 전체 방침(`privacy-policy.ko.md`, `privacy-policy.en.md`)으로 전환할 때 주소·전화번호 기재 여부는 `docs/release/README.md` A1~C1을 따른다.

### 0-2. Apple Team ID · ASC App ID 실제 위치표 (TestFlight 서명·위젯 전파·자동 제출)

| # | 파일 경로 | 라인 | 현재 값 / 플레이스홀더 | 대응 플래그 | 전파 범위 |
|---|---|---:|---|---|---|
| 5 | `apps/mobile/app.json` | 120 | `"appleTeamId": ""` (`./plugins/withAppLinks`) | `--team-id` | 본 앱(`ios.appleTeamId`), 위젯 확장(`.widget`), AASA(`apple-app-site-association`) |
| 6 | `apps/mobile/eas.json` | 52 | `"submit": { "production": {} }` | `--team-id`, `--asc-app-id`, `--apple-id`(선택) | `submit.closed-test.ios` 및 `submit.production.ios` (`appleTeamId`, `ascAppId`, `appleId`) |

### 0-3. 스토어 등록 문구(`docs/release/store-listing.md` 9절) 콘솔 입력 공란 4칸

| # | 파일 경로 | 라인 | 현재 플레이스홀더 | 대응 플래그 | 기본값 / 권장값 |
|---|---|---:|---|---|---|
| 7 | `docs/release/store-listing.md` | 372 | `[오너 게시 후 기입]` | `--privacy-url` | `https://mongmang.ink/privacy` |
| 8 | `docs/release/store-listing.md` | 375 | `[오너 결정: 방침과 같은 사이트의 문의 페이지 권장]` | `--support-url` | `https://mongmang.ink` |
| 9 | `docs/release/store-listing.md` | 376 | `[연락 이메일 — 오너 기입. FACTS F11은 hello@mongmang.ink]` | `--contact-email` | `hello@mongmang.ink` |
| 10 | `docs/release/store-listing.md` | 379 | `[운영자 실명 — 오너 기입]` | `--privacy-officer` | `© 2026 <운영자 실명 또는 상호>` |

---

## 1. 10분 타임라인 복붙 실행표

### [00:00 ~ 01:30] 1단계 — 사전 게이트 및 잔여 공란 확인 (읽기 전용)

```sh
cd /Users/hyunseok/Developer/mongmange

# 1) RC1/RC2 기본 사전 게이트 (6/6 PASS 확인)
node scripts/rc1-preflight.mjs

# 2) 스토어 키트 · ASO 정본 · 12장 스크린샷 규격 게이트 (PASS 확인)
node scripts/check-store-kit.mjs

# 3) 현재 미기입 공란 목록 확인 (개인정보 4칸 + Team ID + ASC App ID + 9절 4칸)
node scripts/wire-dday-inputs.mjs --check
```

### [01:30 ~ 03:00] 2단계 — 1명령 공란 치환 (먼저 `--dry-run`, 확인 후 `--apply`)

Apple Developer Portal → **Membership Details**에서 10자리 `Team ID`를, App Store Connect → **내 앱 → 몽망이 키우기 → 앱 정보 → Apple ID**에서 순수 숫자 `ASC App ID`를 확인해 아래 값만 바꿔 넣는다.

```sh
export TEAM_ID="여기에10자리팀ID"          # 예: K7M9P2Q4R8 (대문자+숫자 10자)
export ASC_APP_ID="여기에순수숫자ASCID"    # 예: 6741928305 (6~12자리 숫자)
export PRIVACY_OFFICER="여기에성명또는상호" # 예: 행복가게
export EFFECTIVE_DATE="$(date +%Y-%m-%d)"  # 예: 2026-12-26
export APPLE_ID="여기에AppleID이메일"      # 선택(EAS 자동 제출용)

# A) 드라이런 (디스크 무변경 — 형식·인젝션·위젯 서명 전파·잔여 공란 0건 검증)
node scripts/wire-dday-inputs.mjs \
  --team-id "$TEAM_ID" \
  --asc-app-id "$ASC_APP_ID" \
  --privacy-officer "$PRIVACY_OFFICER" \
  --effective-date "$EFFECTIVE_DATE" \
  --apple-id "$APPLE_ID" \
  --dry-run

# B) 실제 적용 (5개 파일 일괄 반영 + 적용 직후 잔여 공란 0건 재검증)
node scripts/wire-dday-inputs.mjs \
  --team-id "$TEAM_ID" \
  --asc-app-id "$ASC_APP_ID" \
  --privacy-officer "$PRIVACY_OFFICER" \
  --effective-date "$EFFECTIVE_DATE" \
  --apple-id "$APPLE_ID" \
  --apply

# C) Day-0 TestFlight 전체 게이트 7/7 PASS 확인
node scripts/rc1-preflight.mjs --target testflight
node scripts/wire-dday-inputs.mjs --check
node scripts/check-store-kit.mjs
```

> 참고: Team ID 단독 전파만 재검증할 때는 `node scripts/apply-apple-team-id.mjs "$TEAM_ID" --dry-run`을 사용할 수 있다.

### [03:00 ~ 04:30] 3단계 — 개인정보처리방침 정적 페이지(`https://mongmang.ink/privacy`) 갱신 확인

TestFlight / App Store Connect에 등록할 `https://mongmang.ink/privacy`가 최신 테스터판(iOS TestFlight · Apple Inc. 포함)으로 올라가 있는지 확인하고, 필요 시 `apps/web-static` 페이지만 모드로 빌드한다(`docs/release/site-cloudflare-pages.md` 참조).

```sh
cd /Users/hyunseok/Developer/mongmange/apps/web-static
SITE_SCOPE=pages \
  POLICY_EFFECTIVE_DATE="$EFFECTIVE_DATE" \
  PRIVACY_OFFICER="$PRIVACY_OFFICER" \
  node scripts/build.mjs

# 배포 후 응답 및 보안 헤더 확인
curl -sI https://mongmang.ink/privacy | grep -iE 'HTTP/|location:|x-frame-options|x-content-type-options'
```

### [04:30 ~ 07:30] 4단계 — TestFlight iOS 빌드 및 업로드

#### 방법 A (권장): EAS Build + EAS Submit (`closed-test` 프로필)

- `closed-test` 프로필은 `MONG_CLOSED_TEST=1`, `distribution: store`, `autoIncrement: true`, OTA 꺼짐, 외부 주소 0, `associatedDomains` 자동 제거(AASA 미배포 차단 방지)가 이미 구성되어 있다.

```sh
cd /Users/hyunseok/Developer/mongmange/apps/mobile

# 1) 로그인 및 프로젝트 확인
npx eas-cli whoami

# 2) iOS TestFlight용 스토어 빌드 (본 앱 + .widget 확장 자동 서명)
npx eas-cli build --platform ios --profile closed-test

# 3) 빌드 완료 후 App Store Connect / TestFlight 업로드
npx eas-cli submit --platform ios --profile closed-test --latest
```

#### 방법 B (로컬 Xcode / Transporter 대체 경로)

로컬 macOS에서 직접 아카이브해 Apple Transporter 앱 또는 `xcrun altool`로 업로드할 경우:

```sh
cd /Users/hyunseok/Developer/mongmange/apps/mobile
MONG_CLOSED_TEST=1 npx expo prebuild --platform ios --clean

xcodebuild -workspace ios/mongmangE.xcworkspace \
  -scheme mongmangE \
  -configuration Release \
  -archivePath /tmp/mongmange-tf.xcarchive \
  archive

xcodebuild -exportArchive \
  -archivePath /tmp/mongmange-tf.xcarchive \
  -exportPath /tmp/mongmange-ipa \
  -exportOptionsPlist /path/to/ExportOptions.plist

# Transporter GUI로 /tmp/mongmange-ipa/mongmangE.ipa 업로드 또는:
xcrun altool --upload-app --type ios \
  --file /tmp/mongmange-ipa/mongmangE.ipa \
  --apiKey "$ASC_API_KEY_ID" --apiIssuer "$ASC_API_ISSUER_ID"
```

### [07:30 ~ 09:00] 5단계 — App Store Connect 메타데이터 및 12장 스크린샷 등록

`docs/release/store-listing.md` 정본 문구와 `docs/release/screenshots/{ko,en}/01..06*.png` 12장(`1290×2796` RGB PNG)을 그대로 올린다.

| 등록 항목 | 한국어 (`ko`) | 영어 (`en-US`) | 원본 위치 |
|---|---|---|---|
| 앱 이름 (≤30자) | `몽망이 키우기` (7자) | `Mongmangi: A Drop of Ink` (24자) | `docs/release/store-listing.md` 1절 |
| 부제 (≤30자) | `붓글씨 한 마디로 키우는 먹 방울` (18자) | `Raise it with one word a day` (28자) | `docs/release/store-listing.md` 1절 |
| 홍보 문구 (≤170자) | 100자 정본 | 163자 정본 | `docs/release/store-listing.md` 2절 |
| 설명 (≤4,000자) | 1,088자 정본 | 2,402자 정본 | `docs/release/store-listing.md` 3절 |
| 키워드 (≤100B) | 99B 정본 (3자+ 대안 78B) | 99B 정본 | `docs/release/store-listing.md` 4절 |
| 6.7" 스크린샷 6장 (`1290×2796`) | `docs/release/screenshots/ko/` (`01-grown-morning.png` ~ `06-offline-private.png`) | `docs/release/screenshots/en/` (`01-grown-morning.png` ~ `06-offline-private.png`) | `scripts/render-store-screenshots.py` |
| 개인정보처리방침 URL | `https://mongmang.ink/privacy` | `https://mongmang.ink/en/privacy` | 3단계 배포 확인 |
| 지원 URL / 마케팅 URL | `https://mongmang.ink` | `https://mongmang.ink/en` | `docs/release/store-listing.md` 9절 |
| App Privacy (TestFlight) | **Data Not Collected** (`NSPrivacyTracking: false`) | 동일 | `docs/release/store-listing.md` 7-2절 |
| 연령 등급 | **9+** (한국 All, Kids 미참여) | 동일 | `docs/release/store-listing.md` 6-3절 |

### [09:00 ~ 10:00] 6단계 — TestFlight / App Review 제출 최종 체크리스트

- [ ] **수출 규정**: `ITSAppUsesNonExemptEncryption = false` 확인 (추가 암호화 서류 없음).
- [ ] **PrivacyInfo.xcprivacy**: 본 앱(`CA92.1`, `1C8F.1`) + 위젯 확장(`1C8F.1`) 모두 `NSPrivacyTracking = false` (ITMS-91053 방지).
- [ ] **권한 최소화**: 쓰기 전용 사진 저장(`NSPhotoLibraryAddUsageDescription`)만 존재, 마이크·카메라·위치·모션·ATT·전체 사진첩 읽기 0건.
- [ ] **심사 메모(App Review Information)**: `docs/release/store-listing.md` 9절 심사 메모 복붙 (로그인 없음, 1.0 키보드판 완전 오프라인, 28밤 구조, 연령 확인은 선택 계정 기능에만 존재).
- [ ] **TestFlight 베타 정보**: 베타 앱 설명, 피드백 이메일(`hello@mongmang.ink`), 테스트 안내(첫 60초 깨어남 → 먹 갈기 → 한 마디 → 재우기 → 아침 엽서 확인) 입력 후 내부/외부 그룹에 빌드 배정.
- [ ] **민감정보 커밋 주의**: 오너 실명·개인 Apple ID가 담긴 변경사항은 배포 브랜치에서만 관리하거나, 공개 저장소 푸시 전 개인정보 포함 여부를 다시 확인한다.
