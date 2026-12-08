# Retomada no computador do dono (8 dez 2026)

Texto para colar na sessão do Claude Code no computador do dono, ao voltar da nuvem.

---

Voltamos para o computador. De 4 a 8 de dezembro o trabalho rodou numa sessão do Claude Code na nuvem, que ficou lenta demais (sem placa de vídeo, conferência de mais de 3 h). Agora tudo segue aqui. Nada roda mais na nuvem: os boletins e o relatório do dia agendados lá foram desligados.

**Antes de tudo:**
1. `git fetch --all --prune` e `git checkout main && git pull`. Muita coisa entrou desde 4 dez.
2. Leia de novo o `CLAUDE.md` (mudou em 8 dez), o `.sdd/memoria.md` (as notas de 4 a 8 dez no fim) e o `.sdd/backlog.md`.
3. Confira o ambiente:
   - `npm ci`;
   - `docker compose -f docker/compose.yaml build`, para a imagem `terrario-workspace`;
   - se `/dev/dxg` existe, o `scripts/e2e-gpu.sh` usa a placa.
4. Retome os boletins de 3 em 3 horas no chat e o relatório do dia às 22h, agendados nesta sessão.

**Regras novas desde 4 dez:**
- **Horário de trabalho:** das 7h às 23h de Brasília, testes inclusive. A regra da ventoinha (nada de teste depois das 21h30) caiu.
- **O orquestrador não roda nada demorado:** conferência, e2e e esperas vão para um agente em segundo plano, no máximo dois agentes ao mesmo tempo.
- **A 042 (conferência rápida) está na `main`:**
  - `node scripts/conferir.ts` tem `--plano-de a..b`, `--areas-de` e `--sem-repeticao`, e repete sozinha o que cai, no ramo e na base.
  - Os testes de `soNoAparelho` do `e2e/areas.json` ficam fora da conferência sem placa. Com a placa, voltam a rodar como os outros. Se algum cair aqui, confira contra a `main` antes de achar que é defeito: eles ficaram uns dias sem rodar.
- **Fotos que alguém vai olhar:** `E2E_MODO_TESTE=0 scripts/e2e-gpu.sh <suíte>`.
- **O `operador` (Sonnet) roda o mecânico:** conferência, fotos, arrumação. Quem decide se uma queda é carga ou defeito é o orquestrador ou um Opus.

**Onde paramos: 027, Noite das Fantasias, parte 3 (os passeios), ainda não publicada.**
- **Ramo e estado:** `feat/027-parte-3` (HEAD 6395bc56, com a `main` juntada). Leia a linha "Parte 3, onde parou (8 dez, fim da nuvem)" na Situação de `.sdd/specs/027-mundo-halloween/tasks.md`. Lá está tudo: o feito, as provas, o portão e o que falta.
- **Pronto:**
  - o trem fantasma, o túnel com o fantasminha, o carrossel de morceguinhos, o balanço de teia, a vassoura do porta-vassouras e as missões n9 e n10 (4 moedinhas cada);
  - `VERSAO_REDE` 23;
  - os acabamentos do primeiro portão;
  - as fotos em `capturas-027/parte3/portao/`.
- **As duas quedas que seguravam a entrega são carga, não defeito:**
  - `amigos-sem-atrito:205`;
  - `vila-bate-amigos:191`.
  - Repita as duas com a máquina quieta, na placa.
  - O `dar-item:63` já cai na `main`.
- **O portão visual de 8 dez não liberou.** O dono decidiu que você faz **todos os ajustes antes de publicar**:
  - **G1 (grave):** com fantasia, a bordo do trem, a câmera fica dentro da parede ou atrás de um pilar. No computador, a criança aparece fora do vagão. Descubra se o defeito é do jogo ou da foto.
  - **G2 (grave):** no túnel (n10), a câmera é puxada para junto da criança, que fica translúcida, e a locomotiva tapa o fantasminha. O conserto começou no ramo `wip/027-tunel-camera` (cc1e10b4). Foi interrompido no meio e não foi conferido: aproveite ou descarte.
  - **Médios que você decide** (estão na Situação):
    - a perna com fantasia atravessando o morceguinho;
    - o ícone da n9, curvo, contra o arco reto do mundo;
    - o aro do balanço na trave;
    - e os outros da lista.
  - **Do dono:**
    - o morceguinho do carrossel, que parece um gatinho roxo;
    - a vassoura, que parece patinete;
    - o capuz do fantasminha, que de frente parece o capacete do astronauta.
    - Leve as alternativas ao dono, com a recomendada primeiro, antes de mexer.
- **Depois dos ajustes:**
  1. Fotos novas e um `revisor-visual` novo.
  2. `node scripts/conferir.ts --plano-de 9c5da27a..HEAD`, com a paridade, porque a parte 3 mexe no núcleo.
  3. Publicar com `VERSAO_REDE` 23, o servidor (`servidor.yml`) antes do site.
  4. Rodar `e2e-nuvem/baile-027c.spec.ts` contra o `kubitoy.com`.
  5. Avisar o dono com fotos, vídeo e o que conferir na rodada em família.
  6. Fechar a Situação e passar a 027 para Feitas no backlog.

**Depois da 027, a fila (dono, 6 dez):**
1. 020, Casca nativa
2. 045, Riqueza do Doce Reino
3. 046, Riqueza do Rancho Alegre
4. 044, Riqueza da Exploração Lunar
5. 024, Conta da família
6. 025, Comprar com dinheiro de verdade
7. 047, Publicar nas lojas (a última)

**Ramos no GitHub:**
- `feat/027-parte-3`: o trabalho;
- `feat/027-parte-3-acab`: já juntado, pode apagar;
- `wip/027-tunel-camera`: o conserto do túnel pela metade;
- `feat/042-conferencia-rapida`: já na `main`, pode apagar.
