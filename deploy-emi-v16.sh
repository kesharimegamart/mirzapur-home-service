#!/usr/bin/env bash
set -euo pipefail
REV="${1:?Release ID required}"
[[ "$REV" =~ ^[a-f0-9]{40}$ ]] || exit 1
PROJECT=mirzapur-home-service
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
BASE="https://raw.githubusercontent.com/kesharimegamart/mirzapur-home-service/$REV"
mkdir -p "$WORK/emi-functions"
for file in package.json index.mjs model.mjs shared.mjs ledger.mjs accounting.mjs; do
  curl -fsSL "$BASE/emi-functions/$file" -o "$WORK/emi-functions/$file"
done
cat > "$WORK/firebase.json" <<'JSON'
{"functions":[{"source":"emi-functions","codebase":"mhs-emi-v3","runtime":"nodejs22","ignore":["node_modules",".git","integration.test.mjs"]}]}
JSON
cd "$WORK"
node --check emi-functions/index.mjs
npm install --prefix emi-functions --no-audit --no-fund
ACCOUNT="$(gcloud config get-value account 2>/dev/null)"
if [ -z "$ACCOUNT" ]; then echo "Google Cloud account not found"; exit 1; fi
firebase deploy --only functions:mhs-emi-v3 --project "$PROJECT" --account "$ACCOUNT" --non-interactive
echo "MHS EMI V16 SERVER READY — installment functions only; no data or rules changed"

