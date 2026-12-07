#!/bin/sh
# Roda os testes e2e no contêiner, desenhando na placa de vídeo do Windows pela ponte do
# WSL (/dev/dxg + Mesa d3d12). Uso: scripts/e2e-gpu.sh [argumentos do playwright test]
# Precisa da imagem do workspace (terrario-workspace: docker compose -f docker/compose.yaml build) e do node_modules em ../mine-browser.
# Sem a ponte do WSL (/dev/dxg), como na sessão do Claude Code na nuvem (dono, 4 dez 2026), roda no
# mesmo contêiner desenhando por software (SwiftShader): mais devagar, e os testes de tempo e de
# quadros não valem (eles valem só no aparelho).
set -e
AQUI=$(cd "$(dirname "$0")/.." && pwd)
MODULOS=$(cd "$AQUI" && readlink -f node_modules)
if [ -e /dev/dxg ]; then
  PLACA="--device /dev/dxg -v /usr/lib/wsl:/usr/lib/wsl:ro -e LD_LIBRARY_PATH=/usr/lib/wsl/lib -e GALLIUM_DRIVER=d3d12 -e MESA_D3D12_DEFAULT_ADAPTER_NAME=NVIDIA -e E2E_GPU=1"
else
  PLACA=""
  echo "e2e-gpu.sh: sem a placa de vídeo (/dev/dxg); desenhando por software (SwiftShader)" >&2
fi
# (spec 042) E2E_MODO_TESTE, se estiver definida aqui fora (ex.: E2E_MODO_TESTE=0 nas rodadas de
# fotos para o dono), passa para dentro do contêiner com o mesmo valor.
# (spec 042) o node_modules do worktree tem que aparecer no contêiner: um atalho relativo
# (../terrario/node_modules) aponta para fora da pasta montada e some lá dentro. Sem ele, sai
# na hora com o código 3, antes de o npx tentar baixar o Playwright.
SEM_MODULOS="e2e-gpu.sh: o node_modules não aparece no contêiner (/work/node_modules); num worktree, use um atalho absoluto: ln -s $MODULOS node_modules"
exec docker run --rm --shm-size 1g -w /work \
  -v "$AQUI":/work \
  -v "$MODULOS":/mine-browser/node_modules -v "$MODULOS":"$MODULOS" \
  $PLACA -e FORCE_COLOR=0 \
  ${E2E_ENV:-} \
  ${E2E_MODO_TESTE+-e E2E_MODO_TESTE} \
  terrario-workspace:latest sh -lc "test -x node_modules/.bin/playwright || { echo '$SEM_MODULOS' >&2; exit 3; }; npx playwright test $*"
