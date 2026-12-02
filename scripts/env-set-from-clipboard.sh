#!/usr/bin/env bash
# 클립보드에 복사한 값을 .env.local의 한 변수로 넣는다. 값은 화면에 출력하지 않는다.
# 사용: scripts/env-set-from-clipboard.sh SUPABASE_SERVICE_ROLE_KEY
set -euo pipefail
NAME="${1:?변수 이름을 주세요}"
[[ "$NAME" =~ ^[A-Z][A-Z0-9_]*$ ]] || { echo "이름 형식이 아닙니다: $NAME" >&2; exit 2; }
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FILE="$ROOT/.env.local"
VAL="$(pbpaste | tr -d '\r\n')"
[ -n "$VAL" ] || { echo "클립보드가 비어 있습니다" >&2; exit 3; }
touch "$FILE"; chmod 600 "$FILE"
TMP="$(mktemp)"
grep -v "^${NAME}=" "$FILE" > "$TMP" || true
printf '%s=%s\n' "$NAME" "$VAL" >> "$TMP"
mv "$TMP" "$FILE"; chmod 600 "$FILE"
printf '' | pbcopy   # 클립보드 비우기
echo "넣음: $NAME (길이 ${#VAL}자, 값은 출력하지 않음 · 클립보드 비움)"
