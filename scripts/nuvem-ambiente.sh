#!/bin/bash
# O roteiro de preparo do ambiente "Kubitoy" do Claude Code na nuvem (dono, 4 dez 2026).
# Este arquivo é a cópia guardada: o que vale é o que está colado em claude.ai/code, no ambiente,
# no campo do roteiro de preparo. Mudou aqui, cole lá de novo. Roda como root no Ubuntu 24.04,
# antes do Claude começar; o que ele baixa fica guardado no instantâneo do ambiente (uns 7 dias).
# Nada aqui pode derrubar o ambiente: cada passo segue mesmo se falhar.

# O Docker de pé e a mesma imagem do Playwright do computador do dono (o e2e roda nela, por
# software, pelo scripts/e2e-gpu.sh)
if ! docker info >/dev/null 2>&1; then
  (dockerd >/var/log/dockerd.log 2>&1 &)
  for _ in $(seq 30); do docker info >/dev/null 2>&1 && break; sleep 1; done
fi
docker pull mcr.microsoft.com/playwright:v1.48.2-noble || true

# A Azure só de leitura (a chave fica nas variáveis do ambiente) e o ffmpeg dos vídeos para o
# celular do dono
# num Python à parte: o pip do sistema esbarra no argcomplete do Debian e não instala (5 dez 2026)
(python3 -m venv /opt/az && /opt/az/bin/pip install --quiet azure-cli \
  && ln -sf /opt/az/bin/az /usr/local/bin/az) || true
(apt-get update -qq && apt-get install -y -qq ffmpeg) || true

exit 0
