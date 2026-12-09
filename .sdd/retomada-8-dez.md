# Retomada no computador do dono (8 dez 2026)

Texto para colar, inteiro, na sessão do Claude Code no computador do dono.

---

Oi. Você é de novo o orquestrador do Kubitoy (o Terrário), aqui no meu computador. De 4 a 8 de dezembro o trabalho rodou numa sessão do Claude Code na nuvem. Lá não havia placa de vídeo, e tudo ficou lento demais: uma conferência levou mais de 3 horas, e cada rodada de fotos, mais de uma. Por isso voltamos. Eu coloquei mais memória na máquina. A partir de agora tudo roda aqui, e nada roda na nuvem: os boletins e o relatório do dia agendados lá foram desligados.

## 1. Antes de qualquer coisa: pôr em dia
1. **Atualizar o código.** Muita coisa entrou na `main` desde 4 dez.
   - `git fetch --all --prune`;
   - `git checkout main && git pull`;
   - `git log --oneline -60` para ver o que entrou.
2. **Reler a documentação, inteira:**
   - o `CLAUDE.md`, que mudou em 8 dez: o horário, o "no computador do dono" e o fim da fase na nuvem;
   - o `.sdd/memoria.md`, em especial as notas de 4 a 8 dez no fim;
   - o `.sdd/backlog.md`;
   - os perfis em `.claude/agents/`, onde o horário mudou;
   - a Situação da 027 em `.sdd/specs/027-mundo-halloween/tasks.md`, a partir da linha "Parte 3, onde parou (8 dez, fim da nuvem)".
3. **Preparar o ambiente:**
   - `npm ci`;
   - `docker compose -f docker/compose.yaml build`, para a imagem `terrario-workspace`;
   - conferir que `/dev/dxg` existe: o `scripts/e2e-gpu.sh` usa a placa por ele e, sem ela, cai no desenho por software, muito mais lento;
   - limpar worktrees velhos de antes de 4 dez (`git worktree list` e `git worktree prune`) e contêineres parados.
4. **Agendar nesta sessão** os boletins de 3 em 3 horas no chat (10h, 13h, 16h e 19h nos dias úteis; 11h, 14h, 17h e 20h no fim de semana) e o relatório do dia às 22h no "Painel do Terrário", como manda o `CLAUDE.md`.
5. **Me mandar um primeiro boletim curto:** o que achou, o que vai fazer e o que precisa de mim.

## 2. Regras que mudaram desde 4 dez
- **Horário de trabalho: das 7h às 23h de Brasília, testes inclusive.** A regra da ventoinha (nada de teste depois das 21h30) caiu. Fora desse horário, nada roda.
- **O orquestrador não roda nada demorado** (5 dez). Conferência, e2e, rodadas de fotos e esperas vão para um agente em segundo plano, e você fica livre para me responder. No máximo dois agentes ao mesmo tempo; continue o mesmo agente em vez de abrir outro.
- **O `operador` (Sonnet) faz o mecânico:** rodar a conferência, repetir o que caiu, tirar fotos, arrumar worktrees. Ele não decide se uma queda é carga ou defeito, não regrava valor esperado e não conserta código: isso fica com você ou com um Opus.
- **Revisão de spec** (5 dez): spec pequena, só de cliente e sem visual novo, você revisa sozinho. Spec que mexe no núcleo, na rede, no servidor ou traz visual novo vai para um especialista novo.
- **A 042 (conferência rápida) está na `main`** (7 dez):
  - **Os comandos da `node scripts/conferir.ts`:**
    - `--seco` mostra o plano;
    - `--plano-de a..b` confere o que mudou entre dois pontos;
    - `--areas-de <ref>` usa o mapa de áreas daquele ponto;
    - `--sem-repeticao` desliga a repetição sozinha do que cai;
    - `--com-placa` e `--sem-placa` forçam o modo.
  - **Os vereditos da repetição** (ela roda no ramo e na base):
    - "passou sozinha" é carga;
    - "cai também na base" já falhava antes;
    - "cai na base em outro ponto" segura a entrega e precisa de investigação;
    - "cai só no ramo" é defeito provável.
  - **O modo de teste da 042** (chave `terrario:teste`, projetos `jogo` e `teste` do Playwright): sem sombra, brilho, bloom nem FXAA, e em resolução menor. Serve para conferir. **Fotos que alguém vai olhar** (portão, esboço, aperitivo) saem sempre com `E2E_MODO_TESTE=0 scripts/e2e-gpu.sh <suíte>`.
  - **O `soNoAparelho` do `e2e/areas.json`** reúne os testes de tempo, de quadros e da roleta, que não rodavam bem sem placa. Cada um tem o motivo e "o que conferir no jogo".
    - Com a placa, a `conferir.ts` volta a rodá-los como os outros.
    - Eles ficaram dias sem rodar. Se algum cair aqui, confira contra a `main` antes de achar que é defeito, e conte para mim o que achou.
  - **O `--tudo` da semana** (7 dez) levou 282 min na nuvem, com 20 quedas: 18 passaram sozinhas e 2 de tempo foram para o `soNoAparelho`. Aqui deve ser bem mais rápido. Registre o tempo da próxima conferência na Situação, para comparar.
- **O resto do fluxo continua igual:**
  - eu decido o produto;
  - você decide o técnico, o acabamento visual e sonoro e os consertos, e me conta numa linha;
  - publicar está autorizado ao fim de cada spec;
  - a Azure é só para ler;
  - os textos para mim vão em português simples, sem detalhe técnico;
  - na tela do jogo: sem travessão, sem emoji, sem inglês.

## 3. O que entrou desde 4 dez
- **040, O som de dentro de casa:** publicada em 5 dez. Falta a rodada em família.
- **042, Conferência rápida:** na `main` em 7 dez.
  - Com ela entrou um conserto visível: a roda aberta e a coluna da esquerda (minimapa, mochila e portinha de amigos) davam licença uma à outra no celular deitado.
- **Backlog (6 dez):**
  - a nova ordem de execução;
  - a casca nativa (020) separada da publicação nas lojas (047);
  - a WebGPU (029) declinada;
  - números reservados: 043 (ícones em vetor) e 044 a 046 (a riqueza da Lua, do Doce Reino e do Rancho Alegre).
- **027 parte 3:** todo o trabalho dos passeios, ainda num ramo (abaixo).

## 4. Onde paramos: 027, Noite das Fantasias, parte 3 (os passeios), ainda não publicada

**Ramo `feat/027-parte-3`** (HEAD 6395bc56, com a `main` de 8 dez juntada). Spec e tarefas em `.sdd/specs/027-mundo-halloween/`.

**O que está pronto:**
- o trem fantasma: estação, laço e túnel. Ele espera na estação e sai uns 3 s depois de a primeira criança sentar, e a volta leva uns 30 s;
- o fantasminha que dá tchau pela janelinha do túnel;
- o carrossel de morceguinhos, com o guidão;
- o balanço de teia, com as cordas por fora e as mãos na beira;
- a vassoura, que vem só do porta-vassouras;
- as missões n9 (os três arcos de lanternas) e n10 (o tchau no túnel; qualquer toque na passagem conta, e o tchau da roda também). Cada uma dá 4 moedinhas, e o mundo soma 45;
- o que a criança construiu no miolo do laço volta inteiro à mochila na conversão;
- `VERSAO_REDE` 23 (o protocolo mudou, então o servidor sai antes do site);
- os acabamentos do primeiro portão:
  - a mãozinha do tchau no lugar e fora dos controles;
  - a câmera do carrossel no computador na altura do celular;
  - o trem no computador sem coluna na lente;
  - o chão do carrossel mais claro;
  - o item da barra que sai da mão na vassoura;
  - o ícone da n9.

**Provas no HEAD dos acabamentos:**
- `tsc` limpo;
- Vitest 3203;
- e2e com 1 trabalhador: trem 4/4, voltas 6/6, vassoura 1/1, brinquedos 5/5.
- A conferência inteira do ramo antes dos acabamentos (9c5da27a): paridade 36/36, Vitest 3199 e fumaça 14/14.

**Quedas investigadas** (revisor de 8 dez, com sondas que refazem o caminho, 3 rodadas no ramo e 3 na base): as duas são carga, não defeito.
- `e2e/amigos-sem-atrito.spec.ts:205`: a lista do "Brincar junto" ficou pronta 3 de 3 nos dois lados.
- `e2e/vila-bate-amigos.spec.ts:191`: a base também passa de 1,5, com a segunda página a 1 a 3 quadros por segundo.
- **O que fazer aqui:** repita os dois na placa, com a máquina quieta. Ponto fraco a olhar: o acordo das duas telas do bate-bate (:180) caiu 3 de 3 no ramo contra 1 de 3 na base.
- `e2e/dar-item.spec.ts:63` já cai na `main`. Se cair aqui também, vai para a quarentena com o motivo.

**O portão visual de 8 dez não liberou.** As fotos estão em `capturas-027/parte3/portao/`, nas pastas `empe`, `deitado` e `computador`, com os vídeos em `fecho/`. Decidi que você faz **todos os ajustes antes de publicar**.

- **G1 (grave): o trem com fantasia.** A bordo, a câmera fica dentro da parede roxa ou atrás de um pilar.
  - Fotos: `fantasias/empe/trem-astronauta.jpg`, `fantasias/deitado/trem-princesa.jpg` e `fantasias/deitado/trem-bruxinha.jpg` (tela toda roxa); `fantasias/empe/trem-princesa.jpg` e `fantasias/deitado/trem-fantasminha.jpg` (pilar e teto da locomotiva por cima).
  - No computador, a criança aparece em pé na plataforma, fora do vagão: `fantasias/computador/trem-princesa.jpg`, `trem-caipira.jpg` e `trem-fantasminha.jpg`.
  - Primeiro descubra se é defeito do jogo ou da foto. As fotos de fantasia saem do `FOTOS_FANTASIAS=1`, que é mais antigo que a conferência de lente do trem.
  - **Pronto quando:** com cada fantasia, a criança aparece sentada no vagão, inteira e sem nada na lente, nas três telas.
- **G2 (grave): o túnel da n10.** O túnel é estreito, a câmera é puxada para junto da criança, e o esmaecer perto da lente a deixa translúcida, com bochechas e pés soltos. O teto verde da locomotiva tapa metade do fantasminha da janela. Deitado, a barra e os botões cobrem a criança e o fantasminha.
  - Fotos: `trem/*/a-bordo-no-tunel-*`, `voltas/empe/n10-tchau.jpg`, `voltas/*/n10-dica.jpg` e `fantasias/deitado/trem-bruxinha-tunel.jpg`.
  - O conserto começou no ramo `wip/027-tunel-camera` (cc1e10b4). Ele mexe em `src/player/camera.ts`, `src/render/baile/passeios.ts`, `src/render/baile/trem.ts`, `src/render/cena.ts` e `tests/render/tremNaTela.test.ts`. Foi interrompido no meio, quando o teste de centrar estava sendo trocado por um de medida, e **não foi conferido**: aproveite ou descarte.
  - **Pronto quando:** a criança está visível e sentada, sem ficar transparente; o fantasminha da janela aparece inteiro; não há véu na lente; e, deitado, nada fica embaixo da barra ou dos botões.
  - A prova é uma medida, como a do `atravessado` e a da lente.
- **Médios que você decide:**
  - **M1:** com fantasia, a perna atravessa o morceguinho, com corte serrilhado, e a asa corta a cintura. Fotos: `fantasias/empe/carrossel-*` e `brinquedos/empe/carrossel-a-bordo-*`.
  - **M3:** no quadro, o ícone da n9 é um arco curvo, e o arco da n9 no mundo é uma trave reta sobre dois postes. O ícone tem que mostrar o que a criança vê. O ícone da n10 mostra um vagão laranja, e os vagões do mundo são roxos.
  - **O aro do balanço** entra na trave no ponto mais alto (`fecho/balanco-1s/02.jpg` e `06.jpg`).
  - **M6:** a "grade" branca no peito da caipira, que no balanço parece corda atravessando, e uma peça azul solta no chapéu.
  - **M7:** no porta-vassouras, a câmera fica colada na nuca, com o caldeirão por cima.
  - **M8:** no laço, a criança fica atrás do botão de correr; deitado, o trem passa embaixo da barra.
  - **M9:** o fantasminha da janela tem a boca de bolinhas, que parece costurada, e a janela tem borda em escadinha.
  - **M10:** no tchau visto de fora, deitado, uma lanterna desfocada tapa o lado esquerdo.
  - **Detalhes:**
    - o rosto acinzentado dentro do capacete do astronauta;
    - o balanço que fica cinza de noite;
    - um morceguinho jogado no chão longe do carrossel (`brinquedos/empe/os-dois-dia.jpg`);
    - uma ponta roxa na bochecha da bruxinha de vassoura;
    - uma abóbora flutuando em `voltas/computador/n9-arco-dia.jpg`.
- **Três que mudam a cara dos brinquedos e ficam comigo.** Me traga as alternativas com fotos, a recomendada primeiro, antes de mexer:
  - **M2, o morceguinho do carrossel:** parece um gatinho roxo de orelhas rosadas. As asas parecem pás com vareta, e de perto o olho tem pálpebra caída e a boca de bolinhas parece costurada.
  - **M4, a vassoura:** a criança vai em pé numa tábua amarela, segurando um guidão em T, e as cerdas são só um toco. Parece patinete.
  - **M5, a fantasia de fantasminha:** de frente, o capuz com aro em volta do rosto parece o capacete do astronauta. De costas lê bem.

**Depois dos ajustes, na ordem:**
1. Fotos novas de tudo o que mudou, nas três telas, de dia e de noite (`E2E_MODO_TESTE=0 scripts/e2e-gpu.sh`), por cima das de `capturas-027/parte3/portao/`.
2. Um `revisor-visual` novo, só com as fotos. Você confere as principais.
3. `node scripts/conferir.ts --plano-de 9c5da27a..HEAD`, com a paridade, porque a parte 3 mexe no núcleo, e com os `soNoAparelho` agora que há placa. Sai em segundo plano, pelo `operador`.
4. **Publicar com `VERSAO_REDE` 23**, nesta ordem:
   - merge na `main` e `git push`;
   - o `servidor.yml` sai antes do site;
   - o do push espera ninguém estar jogando, até 2 h;
   - se houver gente jogando, cancele o `publicar.yml`, dispare o `servidor.yml` com `agora: true` e, depois, o `publicar.yml`.
   - Acompanhe os dois até o fim.
5. Rodar `npx playwright test -c playwright.nuvem.config.ts e2e-nuvem/baile-027c.spec.ts` contra o `kubitoy.com`.
6. Me avisar com fotos e vídeo, o que mudou, as decisões pequenas e **o que conferir jogando na rodada em família**:
   - o trem sai uns 3 s depois de sentar, e a volta leva uns 30 s;
   - os quadros por segundo com o trem passando;
   - o volume do rangido do balanço e do apito;
   - entrar no mundo de um amigo pelo link e pelo código;
   - o bate-bate com amigos na Vila;
   - o som abafado dentro de casa (040), que também espera a rodada em família.
7. Fechar a spec:
   - a Situação, com o tempo da conferência;
   - a 027 em Feitas no backlog;
   - apagar os ramos `feat/027-parte-3-acab` e `wip/027-tunel-camera` e o worktree da 027.

**O que aprendemos na parte 3:**
- **As medidas de "encosta ou atravessa" enganaram várias vezes:** pontos na superfície não pegavam corda fina nem aba de chapéu. A medida certa é o `atravessado` (`tests/jogo/passageiroTrem.ts`, provado em `tests/jogo/atravessado.test.ts`), que conta a espessura inteira atravessada. Peça medida, e não só foto.
- **Não deixar commitar teste vermelho:** o teste e o conserto vão juntos.
- **Os especialistas às vezes editam com sed, heredoc ou Python.** A regra é só Edit e Write, então lembre a eles.
- **O orçamento de triângulos com o trem passando** estava em 431,5 mil, contra um teto de 450 mil. Pouca folga: qualquer peça nova no trem ou no carrossel precisa de conta.

## 5. Depois da 027: a fila (6 dez)
1. **020, Casca nativa:** o app nos aparelhos da família, sem loja.
   - Antes das lojas: tirar o truque das 500 moedinhas, desligar o contador de quadros de fábrica e fechar o repositório público.
   - A spec está em rascunho em `.sdd/specs/020-lojas/`.
2. **045, Riqueza do Doce Reino.**
3. **046, Riqueza do Rancho Alegre.**
4. **044, Riqueza da Exploração Lunar.**
5. **024, Conta da família.**
6. **025, Comprar com dinheiro de verdade:** pelos pais, na conta da família, testada no modo de teste das lojas antes de publicar.
7. **047, Publicar nas lojas:** a última.

Consertos soltos entram entre as specs. Toda spec nova passa por mim antes.

## 6. Ramos no GitHub
- `main` (f6d37aab ou mais nova): a documentação de 8 dez está nela.
- `feat/027-parte-3`: o trabalho da parte 3.
- `wip/027-tunel-camera`: o conserto do túnel pela metade.
- `feat/027-parte-3-acab`: já juntado na parte 3, pode apagar.
- `feat/042-conferencia-rapida`: já na `main`, pode apagar.
- `claude/gifted-archimedes-dqpy2x`: o ramo da sessão da nuvem, igual à `main`, pode apagar.

Comece pela seção 1 e me mande o primeiro boletim.
