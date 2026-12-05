#!/bin/bash
# O começo de cada sessão do Claude Code na nuvem (dono, 4 dez 2026): as dependências, a imagem
# do e2e e a entrada na Azure só de leitura. Pode rodar de novo à vontade: só faz o que falta.
set -u
cd "$(dirname "$0")/.."

[ -d node_modules ] || npm ci --no-audit --no-fund

if ! docker info >/dev/null 2>&1; then
  (dockerd >/tmp/dockerd.log 2>&1 &)
  for _ in $(seq 30); do docker info >/dev/null 2>&1 && break; sleep 1; done
fi
docker image inspect terrario-workspace:latest >/dev/null 2>&1 \
  || docker compose -f docker/compose.yaml build

# o az, se o preparo do ambiente não deixou (o mesmo jeito do scripts/nuvem-ambiente.sh)
if ! command -v az >/dev/null 2>&1; then
  (python3 -m venv /opt/az && /opt/az/bin/pip install --quiet azure-cli \
    && ln -sf /opt/az/bin/az /usr/local/bin/az) >/dev/null 2>&1 \
    || echo "Azure: o az não instalou; a Azure fica sem leitura nesta sessão"
fi
if [ -n "${AZURE_CLIENT_ID:-}" ] && command -v az >/dev/null 2>&1; then
  az login --service-principal -u "$AZURE_CLIENT_ID" -p "$AZURE_CLIENT_SECRET" \
    --tenant "$AZURE_TENANT_ID" --output none && echo "Azure: entrou só para ler"
fi

echo "node $(node -v), docker $(docker --version | cut -d' ' -f3 | tr -d ,), placa: $([ -e /dev/dxg ] && echo sim || echo 'não (SwiftShader)')"
