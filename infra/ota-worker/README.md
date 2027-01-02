# 몽망이 키우기 자체 호스팅 Cloudflare Workers + R2 OTA 서버 (`v5.0 Phase 1.5`)

외부 3P SaaS 비용 ₩0 · EAS 로그인 불필요 · 개인키 서버 미보유(오프라인 CLI 사전 서명) 구조의 **Expo Updates Protocol v1** 호환 서버입니다.

## 엔드포인트

| 경로 | 메서드 | 설명 |
|---|---|---|
| `/health` (`/healthz`) | `GET`, `HEAD` | Worker 상태 및 `OTA_BUCKET` R2 바인딩 확인 (`cache-control: no-store`) |
| `/api/manifest` (`/api/v1/ota/manifest`) | `GET`, `HEAD` | Expo Updates v1 매니페스트/지시 서빙 (`multipart/mixed` 또는 `application/expo+json`, `expo-signature` RSA-SHA256) |
| `/assets/<sha256-b64url>` (`/api/v1/ota/assets/<sha256-b64url>`) | `GET`, `HEAD` | 콘텐츠 해시 불변 에셋 스트리밍 (`Cache-Control: public, max-age=31536000, immutable`, `br`/`gzip` 협상) |

## R2 객체 레이아웃 (`OTA_BUCKET`)

- 매니페스트 레코드: `channels/<channel>/<platform>/<runtimeVersion>/latest.json`
- 불변 에셋: `assets/<sha256-b64url>` (+ 선택 `.br`, `.gz`)

## 개인정보 보호 & Fail-Closed

- `observability.enabled = false` + 코드 내 `console.*` 0건.
- `EAS-Client-ID`, `CF-Connecting-IP`, `X-Forwarded-For`, `User-Agent`, `Expo-Fatal-Error`, `Expo-Extra-Params`를 읽지 않고 저장·로깅·반사하지 않습니다.
- `expo-server-defined-headers` / `expo-manifest-filters`를 절대 전송하지 않습니다.
- 미서명 매니페스트, `keyid` 불일치, `(channel, platform, runtimeVersion, seq)` 바인딩 불일치 시 `204 No Content`로 fail-closed 처리합니다.

## 배포 절차 (승인 후 실행)

1. R2 버킷 생성:
   ```sh
   wrangler r2 bucket create mongmang-ota
   ```
2. Worker 배포 (`*.workers.dev` 우선):
   ```sh
   cd infra/ota-worker && wrangler deploy
   ```
3. 채널별 오프라인 RSA 키쌍 생성 (개인키는 반드시 저장소 외부에 보관, 공개 인증서만 `apps/mobile/certs/ota-<channel>.pem`에 커밋):
   ```sh
   cd apps/mobile && npx expo-updates codesigning:generate \
     --key-output-directory ~/mongmang-ota-secrets/preview \
     --certificate-output-directory /tmp/mongmang-cert-preview \
     --certificate-validity-duration-years 10 \
     --certificate-common-name "mongmangE OTA preview"
   ```
4. 로컬 퍼블리시 (`--dry-run` 선검증 후 실업로드):
   ```sh
   node scripts/ota-publish-r2.mjs \
     --dist /tmp/ota-export --platform android --channel preview \
     --runtime-version <fingerprint> \
     --asset-base-url https://mongmang-ota-worker.<account>.workers.dev/assets \
     --key ~/mongmang-ota-secrets/preview/private-key.pem \
     --cert apps/mobile/certs/ota-preview.pem \
     --dry-run --json
   ```
