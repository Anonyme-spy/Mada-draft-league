#!/usr/bin/env bash
# Test the sheet-refresh webhook against the Vercel preview deployment.
# Usage: bash scripts/test-revalidate.sh [--draftbot] [url]
set -euo pipefail

cd "$(dirname "$0")/.."

draftbot=false
if [ "${1:-}" = "--draftbot" ]; then
  draftbot=true
  shift
fi

url="${1:-https://mdg-draft-league-git-preview-anonyme-spys-projects.vercel.app/api/revalidate}"

read_secret() {
  local name="$1" env_value file line value
  env_value="${!name:-}"
  if [ -n "$env_value" ]; then
    printf '%s' "$env_value"
    return
  fi
  for file in .env.local .env; do
    [ -f "$file" ] || continue
    line="$(grep -E "^${name}=" "$file" | tail -n 1 || true)"
    [ -n "$line" ] || continue
    value="${line#*=}"
    value="${value%$'\r'}"
    value="${value#\"}"
    value="${value%\"}"
    value="${value#\'}"
    value="${value%\'}"
    if [ -n "$value" ] && [ "$value" != "[SENSITIVE]" ]; then
      printf '%s' "$value"
      return
    fi
  done
  echo "$name not found in env, .env.local, or .env" >&2
  exit 1
}

if [ "$draftbot" = true ]; then
  secret_name="DRAFTBOT_WEBHOOK_SECRET"
else
  secret_name="REVALIDATE_SECRET"
fi

secret="$(read_secret "$secret_name")"
if [ -z "$secret" ] || [ "$secret" = "[SENSITIVE]" ]; then
  echo "$secret_name is empty or a placeholder" >&2
  exit 1
fi

if ! command -v vercel >/dev/null 2>&1; then
  echo "vercel CLI not found" >&2
  exit 1
fi

if [ "$draftbot" = true ]; then
  sent_at="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  payload="$(printf '{"version":1,"event":"sheet_changed","pool":"A","sent_at":"%s"}' "$sent_at")"
  signed="$(DRAFTBOT_WEBHOOK_SECRET="$secret" BODY="$payload" node -e '
    const crypto = require("node:crypto");
    const timestamp = String(Math.floor(Date.now() / 1000));
    const sig = crypto.createHmac("sha256", process.env.DRAFTBOT_WEBHOOK_SECRET)
      .update(`${timestamp}.`)
      .update(process.env.BODY, "utf8")
      .digest("hex");
    process.stdout.write(`${timestamp}\nsha256=${sig}`);
  ')"
  timestamp="${signed%%$'\n'*}"
  signature="${signed#*$'\n'}"
  response="$(vercel curl "$url" -- -sS -w $'\n%{http_code}' -X POST \
    -H "Content-Type: application/json" \
    -H "X-DraftBot-Timestamp: $timestamp" \
    -H "X-DraftBot-Signature: $signature" \
    --data-binary "$payload")"
else
  response="$(vercel curl "$url" -- -sS -w $'\n%{http_code}' -X POST -H "Authorization: Bearer $secret")"
fi

status="${response##*$'\n'}"
body="${response%$'\n'*}"

printf 'POST %s -> HTTP %s\n%s\n' "$url" "$status" "$body"

if [ "$status" != "200" ]; then
  echo >&2
  echo "Hint: 401 usually means $secret_name changed after the preview deployment was built. Redeploy preview:" >&2
  echo "  vercel redeploy <preview-deployment-url> --environment preview" >&2
  if [ "$draftbot" = true ]; then
    echo "Also verify DRAFTBOT_WEBHOOK_SECRET matches the secret shared with the Fandry DraftBot." >&2
  fi
  exit 1
fi
