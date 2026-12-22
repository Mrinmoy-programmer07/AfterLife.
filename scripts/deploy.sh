#!/usr/bin/env bash
# Build, deploy and wire up the AfterLife contract.
#
#   scripts/deploy.sh <stellar-cli identity> [testnet|mainnet]
#
# The identity is a key stored by `stellar keys generate <name> --fund`.
# Its secret never leaves the Stellar CLI's keystore; nothing is written to git.
set -euo pipefail

IDENTITY="${1:?usage: scripts/deploy.sh <identity> [testnet|mainnet]}"
NETWORK="${2:-testnet}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# Treasury that receives the 10% claim fee (defaults to the deployer)
PLATFORM_WALLET="${PLATFORM_WALLET:-$(stellar keys address "$IDENTITY")}"

echo "Building contract (wasm32v1-none)…"
(cd "$ROOT/contracts" && stellar contract build --package afterlife)
WASM="$ROOT/contracts/target/wasm32v1-none/release/afterlife.wasm"

echo "Resolving the native XLM asset contract on $NETWORK…"
NATIVE_TOKEN="$(stellar contract id asset --asset native --network "$NETWORK")"

echo "Deploying with constructor (token, treasury)…"
CONTRACT_ID="$(stellar contract deploy \
  --wasm "$WASM" \
  --source "$IDENTITY" \
  --network "$NETWORK" \
  -- \
  --native_token "$NATIVE_TOKEN" \
  --platform_wallet "$PLATFORM_WALLET")"

echo
echo "Contract:  $CONTRACT_ID"
echo "Token:     $NATIVE_TOKEN"
echo "Treasury:  $PLATFORM_WALLET"

ENV_FILE="$ROOT/.env"
[ -f "$ENV_FILE" ] || cp "$ROOT/.env.example" "$ENV_FILE"
set_var() { # portable in-place replace-or-append
  if grep -q "^$1=" "$ENV_FILE"; then
    sed -i.bak "s#^$1=.*#$1=$2#" "$ENV_FILE" && rm -f "$ENV_FILE.bak"
  else
    echo "$1=$2" >> "$ENV_FILE"
  fi
}
set_var VITE_STELLAR_NETWORK "$NETWORK"
set_var VITE_CONTRACT_ID "$CONTRACT_ID"
set_var VITE_NATIVE_TOKEN_ID "$NATIVE_TOKEN"
set_var VITE_PLATFORM_WALLET "$PLATFORM_WALLET"
echo "Wrote $ENV_FILE. Restart \`pnpm dev\` to pick it up."
