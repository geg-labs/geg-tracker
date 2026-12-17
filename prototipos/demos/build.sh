#!/usr/bin/env bash
# Constrói uma demonstração da tela do app (apps/web/src/tela) com dados de exemplo.
#   prototipos/demos/build.sh <nome>          → prototipos/demos/<nome>/dist  (React pela CDN; vai para o artifact)
#   LOCAL=1 prototipos/demos/build.sh <nome>  → prototipos/demos/<nome>/local (React embutido; para capturas)
# A pasta é copiada para apps/web/.demo-<nome> só durante o build (os imports usam ../../src/...) e removida
# no fim, para não entrar no lint nem no format:check.
set -euo pipefail
nome="${1:?uso: build.sh <nome>}"
raiz="$(cd "$(dirname "$0")/../.." && pwd)"
origem="$raiz/prototipos/demos/$nome"
copia="$raiz/apps/web/.demo-$nome"
saida="$origem/$([ -n "${LOCAL:-}" ] && echo local || echo dist)"
rm -rf "$copia"
cp -r "$origem" "$copia"
rm -rf "$copia/dist" "$copia/local"
trap 'rm -rf "$copia"' EXIT
(cd "$raiz/apps/web" && SAIDA="$saida" npx vite build --config ".demo-$nome/vite.config.ts" --logLevel warn)
echo "pronto: $saida"
