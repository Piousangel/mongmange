# 몽망이 키우기 자체 호스팅 Cloudflare Workers + KV/R2 듀얼 어댑터 OTA 서버 (`v5.0 Phase 1.5b`)

외부 3P SaaS 비용 ₩0 · 무카드(Cloudflare Workers KV 기본 활성 · 25MiB/값, 향후 R2 옵트인 100% 보존) · EAS 로그인 불필요 · 개인키 서버 미보유(오프라인 CLI 사전 서명) 구조의 **Expo Updates Protocol v1** 호환 서버입니다.

## 엔드포인트

| 경로 | 메서드 | 설명 |
|---|---|---|
| `/health` (`/healthz`) | `GET`, `HEAD` | Worker 상태 및 스토리지 바인딩 확인 (`{ storage: "kv" \| "r2" \| null, kvBound, r2Bound }`, `cache-control: no-store`) |
| `/api/manifest` (`/api/v1/ota/manifest`) | `GET`, `HEAD` | Expo Updates v1 매니페스트/지시 서빙 (`multipart/mixed` 또는 `application/expo+json`, `expo-signature` RSA-SHA256) |
| `/assets/<sha256-b64url>` (`/api/v1/ota/assets/<sha256-b64url>`) | `GET`, `HEAD` | 콘텐츠 해시 불변 에셋 스트리밍 (`Cache-Control: public, max-age=31536000, immutable, no-transform`, `encodeBody: 'manual'`, `Accept-Encoding` `q` 정밀 협상, `HEAD`는 KV `.meta` / R2 `head()` 전용 조회로 본문 무읽기) |

## 스토리지 레이아웃 (`OTA_KV` 우선 / `OTA_BUCKET` 옵트인)

- 매니페스트 레코드: `channels/<channel>/<platform>/<runtimeVersion>/latest.json`
- 불변 에셋: `assets/<sha256-b64url>` (+ 선택 `.br`, `.gz`)
- Workers KV `HEAD` 전용 메타데이터: `assets/<sha256-b64url>.meta` (+ `.br.meta`, `.gz.meta`) — `HEAD` 시 에셋 본문 키를 절대 읽지 않고 소형 JSON 메타데이터만 조회

## 개인정보 보호 & Fail-Closed

- `observability.enabled = false` + 코드 내 런타임 로깅(`console.*`) 0건.
- `EAS-Client-ID`, `CF-Connecting-IP`, `X-Forwarded-For`, `User-Agent`, `Expo-Fatal-Error`, `Expo-Extra-Params`를 읽지 않고 저장·로깅·반사하지 않습니다.
- `expo-server-defined-headers` / `expo-manifest-filters`를 절대 전송하지 않습니다.
- 미서명·비정상 Base64 서명·`keyId` 누락/불일치·`alg` 불일치·`(channel, platform, runtimeVersion, seq)` 바인딩 불일치 시 `204 No Content`로 fail-closed 처리합니다.

## 배포 절차 (승인 후 실행 — Workers KV 기본)

1. Workers KV 네임스페이스 생성 (무카드 ₩0):
   ```sh
   wrangler kv namespace create OTA_KV
   ```
   발급된 `id`를 `infra/ota-worker/wrangler.toml`의 `[[kv_namespaces]]` placeholder에 주입합니다.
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
4. 공개 Expo 설정 추출 & 로컬 퍼블리시 (`--backend kv` 기본 · `--expo-config` 필수 · `--dry-run` 선검증 후 `--seq` 명시 실업로드):
   ```sh
   cd apps/mobile
   npx expo export --platform android --platform ios --output-dir /tmp/ota-export
   MONG_OTA_CHANNEL=preview npx expo config --type public --json > /tmp/expo-public.json
   RV_ANDROID=$(MONG_OTA_CHANNEL=preview npx expo-updates runtimeversion:resolve --platform android | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).runtimeVersion)")

   cd ../..
   node scripts/ota-publish-r2.mjs \
     --backend kv --namespace-id "$OTA_KV_NAMESPACE_ID" \
     --dist /tmp/ota-export --platform android --channel preview \
     --runtime-version "$RV_ANDROID" \
     --asset-base-url https://mongmang-ota-worker.<account>.workers.dev/assets \
     --expo-config /tmp/expo-public.json \
     --key ~/mongmang-ota-secrets/preview/private-key.pem \
     --cert apps/mobile/certs/ota-preview.pem \
     --seq 1 --dry-run --json
   ```
5. 비상 롤백 지시(`rollBackToEmbedded`) 발행 (KV/R2 모두 지원):
   ```sh
   node scripts/ota-publish-r2.mjs --backend kv --namespace-id "$OTA_KV_NAMESPACE_ID" \
     --rollback-to-embedded \
     --platform android --channel preview \
     --runtime-version "$RV_ANDROID" --seq 2 \
     --reason "rollback-to-embedded" \
     --key ~/mongmang-ota-secrets/preview/private-key.pem \
     --cert apps/mobile/certs/ota-preview.pem
   ```
6. 추후 R2 옵트인 전환 시: `wrangler.toml`에서 `OTA_STORAGE = "r2"` 및 `[[r2_buckets]]` 주석 해제 후 퍼블리셔 CLI에 `--backend r2 --bucket mongmang-ota` 지정.
