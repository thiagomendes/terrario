#!/usr/bin/env bash
# Arrumação diária do disco (dono, 10 dez 2026: o WSL travou depois de crescer 30 GB num dia).
#
#   scripts/arrumar-disco.sh            só mostra o que está acumulando (não apaga nada)
#   scripts/arrumar-disco.sh --limpar   faz também a parte que não tem impacto:
#       - contêineres parados, imagens sem nome e o cache de build com mais de 3 dias;
#       - worktrees deste repositório paradas há mais de 2 dias, cujo ramo já está na main
#         e sem mudança em arquivo versionado (o que sobra nelas são fotos e restos de teste).
#
# Nunca apaga: imagens com nome, volumes, worktree com trabalho não publicado, a pasta
# temporária de outras sessões, nem arquivos de root (esses vão para o relatório, para o dono decidir).
set -u
LIMPAR=0
[ "${1:-}" = "--limpar" ] && LIMPAR=1
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
TMP_PROJETO="/tmp/claude-$(id -u)/-home-thiago-NantsProjects-mine-browser"

echo "== Disco"
df -h / | tail -1 | awk '{print "usado " $3 " de " $2 " (" $5 ")"}'

echo
echo "== Docker"
docker system df 2>/dev/null || echo "docker fora do ar"
DE_PE=$(docker ps -q 2>/dev/null | wc -l)
echo "contêineres de pé: $DE_PE"
if [ "$LIMPAR" = 1 ]; then
  docker container prune -f >/dev/null 2>&1
  docker image prune -f 2>/dev/null | tail -1
  docker builder prune -f --filter until=72h 2>/dev/null | tail -1
fi

echo
echo "== Worktrees"
AGORA=$(date +%s)
git -C "$RAIZ" worktree list --porcelain | awk '/^worktree /{print $2}' | while read -r W; do
  [ "$W" = "$RAIZ" ] && continue
  [ -d "$W" ] || continue
  TAM=$(du -sh "$W" 2>/dev/null | cut -f1)
  HEAD=$(git -C "$W" rev-parse HEAD 2>/dev/null)
  if git -C "$RAIZ" merge-base --is-ancestor "$HEAD" main 2>/dev/null; then NA_MAIN=sim; else NA_MAIN=nao; fi
  MUDOU=$(git -C "$W" status --short 2>/dev/null | grep -vc '^??')
  ULTIMO=$(find "$W" -path "$W/node_modules" -prune -o -type f -newermt '-2 days' -print -quit 2>/dev/null)
  ROOT=$(find "$W" -maxdepth 3 -user root -print -quit 2>/dev/null)
  ESTADO="$TAM, ramo na main: $NA_MAIN, mudanças versionadas: $MUDOU${ULTIMO:+, mexida nos últimos 2 dias}${ROOT:+, tem arquivo de root}"
  if [ "$LIMPAR" = 1 ] && [ "$NA_MAIN" = sim ] && [ "$MUDOU" = 0 ] && [ -z "$ULTIMO" ] && [ "$DE_PE" = 0 ]; then
    if git -C "$RAIZ" worktree remove --force "$W" 2>/dev/null; then
      echo "apagada: $W ($ESTADO)"
    else
      echo "não deu para apagar (arquivo de root?): $W ($ESTADO)"
    fi
  else
    echo "fica: $W ($ESTADO)"
  fi
done
git -C "$RAIZ" worktree prune

echo
echo "== Pastas temporárias das sessões (só relatório)"
if [ -d "$TMP_PROJETO" ]; then
  du -sh "$TMP_PROJETO"/* 2>/dev/null | sort -h | awk '$1 ~ /G$/' | while read -r T P; do
    IDADE=$(( (AGORA - $(stat -c %Y "$P")) / 86400 ))
    echo "$T  $P  (mexida há $IDADE dias)"
  done
fi

echo
echo "== Outras coisas grandes (só relatório)"
du -sh "$RAIZ/.git" "$HOME/.claude/projects" "$HOME/.cache/ms-playwright" "$HOME/.npm" 2>/dev/null
find "$RAIZ" -maxdepth 2 -user root -print -quit 2>/dev/null | sed 's/^/arquivo de root na main: /'
