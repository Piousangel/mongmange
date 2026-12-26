# mongmang.ink 방침 페이지 Cloudflare Pages로 올리기 (오너 대본)

- 작성: 팀 / 2026-12-12 / v0.1. 목적: Play 비공개 테스트 게시에 필요한 개인정보처리방침 주소(`https://mongmang.ink/privacy`)를 연다.
- 팀 결정(DECISIONS.md '2026-12-12 비공개 테스트 올리기 — 대본의 팀 결정 필요 정리'): 출시 전 페이지(`/`·`/facts`·`/press`·`/privacy`, 한·영)만 정적으로 빌드해 Cloudflare Pages '직접 업로드'로 올리고 `mongmang.ink`에 붙인다. B6 날 Firebase Hosting으로 옮긴다.
- 이 문서에서 외부에 올리거나 게시한 것은 없다. 로그인과 버튼은 오너가 누르고, 팀은 빌드와 값을 준다.
- 표시: `[오너 기입: …]` 오너만 아는 값 / `[미확인]` 화면 이름을 확인하지 못함. **화면 글자가 이 문서와 다르면 화면이 맞다.** 다르면 캡처를 팀에 붙이고 문서를 고친다.

## 이 사이트에 들어 있는 것과 없는 것

| 있음 | 없음(이번 올림에서는 만들지 않는다) |
|---|---|
| `/`, `/facts`, `/press`, `/privacy` 와 `/en/…` 짝 | 앱 링크 파일(`/.well-known/apple-app-site-association`, `assetlinks.json`) |
| `sitemap.xml`, `robots.txt`, `llms.txt`, 그림(`/img`) | `/m/…` 공유 링크, `/delete` 페이지, 웹 뷰어(`/w`), 앱 원격 설정(`/config`, `/content`) |

없는 것들은 Apple 가입·Play 앱 서명 키·서버 배포가 끝난 뒤 B6 날 Firebase Hosting에서 올린다. 그래서 이번 사이트 `/privacy`·`/facts` 안에서 `/delete`로 가는 링크도 만들지 않는다.

---

## 팀이 할 것 (오너는 하지 않는다)

### T1. 빌드 (오너가 보호책임자 상호를 알려 주고, 올리는 날이 정해진 뒤)

`POLICY_EFFECTIVE_DATE`는 방침 시행일 = **실제로 올리는 날**(YYYY-MM-DD, PM 12-12)이다. 비어 있으면 시행일 칸이 남아 빌드가 실패한다. `PRIVACY_OFFICER`는 방침 11절 '성명(또는 상호)' 칸에 들어갈 값이다. 비어 있으면 빌드가 실패한다(README W7). 값은 저장소에 두지 않고 빌드하는 그 명령에서만 넣는다.

```sh
cd ~/Developer/mongmange/apps/web-static
SITE_SCOPE=pages POLICY_EFFECTIVE_DATE='[올리는 날 YYYY-MM-DD]' PRIVACY_OFFICER='[오너가 정한 상호]' node scripts/build.mjs
```

- 올바르게 되면 `경고: 페이지만 모드(SITE_SCOPE=pages) …` 줄과 `정적 빌드 완료(페이지만 모드): public/ 16개 원본 파일(`_headers`·`404.html` 포함) …`이 찍힌다.
- 실패하면 문제 목록이 이름과 이유로 나온다(값은 싣지 않음). 고친 뒤 다시 돌린다. 반쯤 만든 폴더는 남지 않는다.
- `SITE_SCOPE=pages`는 `SITE_MODE=launch`와 함께 쓸 수 없다. 이 모드는 출시 전 전용이다.
- 테스터 버튼을 켤 때(그룹 권한이 고쳐진 뒤에만): 같은 명령 앞에 `TESTER_JOIN_URL='https://…'`를 붙인다. 없으면 버튼 없이 올라간다. 12-18 저녁 재배포는 **버튼 없이** 한다(그룹 권한 미해결).

### T2. 올릴 폴더

- 폴더: `~/Developer/mongmange/apps/web-static/public` (저장소 안 `apps/web-static/public/`)
- 폴더 **안의 내용**이 사이트 루트가 된다. 폴더 안에 `index.html`, `privacy/`, `en/`, `facts/`, `press/`, `img/`, `sitemap.xml`, `robots.txt`, `llms.txt`가 바로 보여야 한다. 한 단계 더 감싼 폴더를 올리지 않는다.
- 빌드 산출물은 커밋하지 않는다(`public/`은 gitignore). 팀이 오너에게 이 폴더를 압축 없이 폴더째 전달한다. `[미확인: 전달 방법(AirDrop·공유 드라이브 등) — 팀이 오너와 정한다]`
- 오너가 같은 맥에서 직접 올리면 위 경로를 Finder에서 연다.

---

## 오너가 할 것 (Cloudflare 대시보드, 화면 따라 한 단계씩)

전제: Cloudflare 계정이 있고 `mongmang.ink` 도메인이 그 계정에 있다(방침 4절의 이메일 라우팅이 이미 이 계정을 쓴다). `[오너 기입: 도메인이 Cloudflare 계정에 있는지, DNS를 Cloudflare가 맡고 있는지]`

1. `https://dash.cloudflare.com` 에 로그인한다.
2. 왼쪽 메뉴에서 **Workers & Pages** 로 간다. `[미확인: 메뉴 이름·위치는 개편될 수 있음]`
3. **Create**(만들기)를 누르고 **Pages** 탭을 고른다. `[미확인: 'Create application' 아래 탭 이름]`
4. **Upload assets**(직접 업로드, 'Direct Upload')를 고른다. Git 연결(Connect to Git)은 고르지 않는다. `[미확인: 한국어 화면의 정확한 글자]`
5. **프로젝트 이름**을 넣는다. 제안: `mongmang-site`. 이 이름은 임시 주소 `mongmang-site.pages.dev`가 된다. `[오너 기입: 프로젝트 이름]` 만들기(Create project)를 누른다.
6. 업로드 화면에서 T2의 `public` 폴더를 끌어다 놓거나 'Select from computer'로 **폴더**를 고른다. 올릴 파일이 14개 안팎으로 보이는지 확인한다.
7. **Deploy site**(배포)를 누른다. 끝나면 `https://<프로젝트 이름>.pages.dev` 가 나온다. 이 주소에서 `/privacy`가 열리는지 먼저 본다(아래 확인 목록).
8. 프로젝트 화면에서 **Custom domains**(사용자 지정 도메인) 탭 → **Set up a custom domain** 을 누른다. `[미확인: 탭·버튼 이름]`
9. `mongmang.ink` 를 넣고 계속한다. 같은 방법으로 `www.mongmang.ink` 도 추가한다.
10. **DNS 자동 연결 확인**: 도메인이 같은 Cloudflare 계정에 있으면 화면이 DNS 레코드(CNAME 등)를 자동으로 만들자고 묻거나 알아서 만든다. 자동으로 되면 'Activate/활성화' 같은 확인 버튼만 누른다. 상태가 **Initializing → Active** 로 바뀔 때까지 기다린다(몇 분~수십 분). `[미확인: 상태 글자와 걸리는 시간]`
    - 기존 `hello@mongmang.ink` 이메일 라우팅의 MX·TXT 레코드는 **건드리지 않는다.** DNS 화면에서 지워지거나 바뀌는 항목이 있으면 그 화면을 캡처해 팀에 붙이고 멈춘다.
    - 자동 연결이 안 되고 직접 레코드를 만들라고 하면 화면에 나온 값을 캡처해 팀에 보낸다. 팀이 값을 확인해 준다.
    - `www`를 `mongmang.ink`로 돌릴지 따로 두는지는 팀 결정(12-12): 이번에는 `mongmang.ink`·`www.mongmang.ink` 둘 다 같은 Pages 프로젝트에 붙인다. 한쪽으로 돌리기는 B6(Firebase 이전) 때 정한다.
11. 인증서(HTTPS)는 Cloudflare가 자동으로 붙인다. 주소창에 자물쇠가 보이는지만 확인한다.

오너가 하지 않는 것: Firebase 설정, 서버·API 배포, Apple·Play 값 넣기. 이번 올림에는 필요 없다.

---

## 열리는지 확인할 주소 (오너가 브라우저로, 팀이 curl로 같이)

임시 주소(`https://<프로젝트 이름>.pages.dev`)와 `https://mongmang.ink` 둘 다 같은 경로로 본다. 모두 200으로 열려야 한다.

| 주소 | 기대 |
|---|---|
| `/` | 몽망이 키우기 첫 화면(한국어) |
| `/en` | 영어 첫 화면 |
| `/privacy` | 제목에 '테스트 빌드', 11절 보호책임자 칸에 오너가 정한 상호 |
| `/en/privacy` | 제목에 'Test Build' |
| `/facts`, `/press` (그리고 `/en/facts`, `/en/press`) | 각 페이지 |
| `/sitemap.xml`, `/robots.txt`, `/llms.txt` | 글 파일이 열림, 목록에 `/delete`가 없음 |
| `/img/face.jpg` | 그림 |
| `/delete`, `/m/abc`, `/.well-known/assetlinks.json` | **열리지 않는 것이 정상**(이번 올림에 없음, 404) `[미확인: Pages가 없는 경로에 404 대신 첫 화면을 돌려주는지]` |

Play Console 개인정보처리방침 칸에는 `https://mongmang.ink/privacy` 를 넣는다(play-closed-test-walkthrough.md 먼저 보는 곳 1).

---

## 알려진 한계 (팀 메모)

- `/privacy` 같은 경로는 Cloudflare Pages가 `privacy/index.html`을 자동으로 열어 준다(Firebase 쪽 rewrite 규칙은 이 사이트에 쓰지 않는다). `[미확인: Pages의 경로 처리 규칙을 공식 문서로 재확인]`
- 보안 헤더: 페이지만 모드가 `firebase.json`의 전체·페이지 규칙(nosniff·no-referrer·`frame-ancestors 'none'`·`X-Frame-Options: DENY`)과 그림·llms.txt 규칙을 `public/_headers`로 만든다(PM 12-12). 올린 뒤 `curl -sI https://mongmang.ink/privacy`로 네 헤더가 보이는지 팀이 확인한다.
- 방침 시행일은 빌드할 때 `POLICY_EFFECTIVE_DATE`로 넣는다(PM 12-12, 시행일 = 게시일). 다른 날 다시 올릴 때 방침 내용이 바뀌지 않았으면 처음 날짜를 그대로 쓴다.
- 문의 메일 `hello@mongmang.ink`: Cloudflare Email Routing MX(route1~3.mx.cloudflare.net)가 12-12에 확인됐다. 올린 뒤 시험 메일 한 통이 오너 메일함에 오는지 같이 본다.
- B6 날 Firebase Hosting으로 옮길 때 `mongmang.ink`의 DNS를 바꾼다. 그때 Cloudflare Pages 프로젝트의 사용자 지정 도메인을 먼저 뗀다.

## 12-13 올린 뒤 정한 것 (PM)
- 임시 주소 `https://mongmang-site.pages.dev`에 12-13 총괄이 올렸다(15개). `/`·`/privacy/`·`/en/privacy/` 200, 시행일 확인.
- **Play Console 처리방침 주소 = `https://mongmang.ink/privacy`(끝 슬래시 없음).** 사이트의 canonical·sitemap·B6 뒤 Firebase(`trailingSlash: false`)와 같은 주소다. Cloudflare Pages에서는 308로 `/privacy/`에 한 번 넘어간 뒤 200이며, Play 검토는 이 넘어감을 따라간다.
- **404:** Cloudflare Pages는 맨 위에 `404.html`이 없으면 없는 주소(`/delete`·`/m/…`·`/.well-known/assetlinks.json`)에 첫 화면을 200으로 준다. 그래서 페이지만 모드가 noindex 한·영 `404.html`을 만든다(16개). 다시 올린 뒤 `curl -sI …/delete`가 404인지 본다.

## 12-17 다시 올린 뒤 확인 (팀 curl, 12-17 21:5x)
- 총괄이 12-17 21:30에 `~/Developer/mongmange-site-builds/2026-12-17-with-button`(19개)을 `mongmang-site`에 Production으로 올렸다. 오너가 Cloudflare에 로그인했다.
- 두 주소(`mongmang-site.pages.dev`, `mongmang.ink`)에서 17개 경로가 모두 200이다. 끝 슬래시 없는 경로는 308 한 번 뒤 200이다. `/delete`·`/m/abc`·`/.well-known/assetlinks.json`·없는 주소는 404이고, 404 페이지는 noindex다.
- pages.dev의 17개 응답은 빌드 파일과 md5가 같다. `mongmang.ink`의 HTML 8개만 다른데, 차이는 페이지마다 `<!--email_off-->`·`<!--/email_off-->` 주석 두 줄이 빈 줄로 바뀐 것뿐이다(Cloudflare 이메일 난독화 처리). **md5 대조는 pages.dev 주소로 한다.**
- 보안 헤더 넷(nosniff·no-referrer·`frame-ancestors 'none'`·`X-Frame-Options: DENY`)이 `/privacy`(308)와 `/privacy/`(200) 모두에 있다. `/llms.txt`는 `text/plain; charset=utf-8`이다.
- 방침 제목은 '테스트 빌드'/'Test Build'이고, 시행일은 2026-12-17이다. 방침 본문이 12-16에 바뀌어(5b44ca8 ML Kit 문장 삭제, 7a8601d OTA 문구) 새 날짜가 규칙에 맞다. `hello@mongmang.ink`가 한·영 방침에 6번씩 나오고 `__cf_email__`은 0이다.
- 테스터 버튼(`entry.1933707440=site`)은 한·영 첫 화면에 2개씩 있다. 분석 스크립트(cloudflareinsights·beacon·gtag)는 0이다. sitemap·robots·llms에 `/delete`는 없다.
- 알아 둘 것: `mongmang.ink`의 그림 캐시는 `max-age=14400`으로 나간다. `_headers`의 3600은 pages.dev에서만 보인다. 영역 단위 브라우저 캐시 설정이 덮는 것으로 보인다[추정]. 해는 없어 그대로 둔다. `www.mongmang.ink`는 apex로 넘기지 않고 같은 내용을 200으로 준다(총괄 확인).

## 12-26 v7 정합화 (코드 반영 완료 · 오너 승인 후 배포)
- `SITE_SCOPE=pages` 빌드에서도 `/delete/`(`delete/index.html`)와 `/en/delete/`(`en/delete/index.html`) 정적 삭제 안내 페이지가 `script-src 'self'`·인라인 JS 0·`<!--email_off-->`·`hreflang` KO↔EN 대칭으로 자동 생성되도록 전환했다(`sitemap.xml`·`llms.txt`·푸터 링크 포함). `/m/abc`·`/.well-known/assetlinks.json` 등 미배포 경로만 계속 404다.
- `_headers`에 `Permissions-Policy: camera=(), microphone=(), geolocation=()`와 HTML `Cache-Control: public, max-age=300`을 명시하고 `/img/*`·`/js/*`에 `! Cache-Control` 재정의 규칙을 추가했다.
- Cloudflare Web Analytics(Beacon)는 개인정보처리방침 9절(추적 0)과 일치하도록 **대안 B(strict `script-src 'self'` 유지 + Cloudflare 대시보드 Web Analytics OFF)** 를 채택한다. (실제 Cloudflare Pages 배포는 오너 승인 후 실행)
