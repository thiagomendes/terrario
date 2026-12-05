# 040 · O som de dentro de casa: tarefas

Sem núcleo, rede nem servidor: só o cliente (o som). Sem revisão de `engenheiro-nucleo-rede`. Sem paridade, desde que o abrigo só **leia** os arquivos que o núcleo importa (`blocks.ts`, `portas.ts`, `casa.ts`, `noiteFantasias.ts`); se uma tarefa precisar mudar um deles, a `conferir.ts` liga a paridade sozinha. Quem faz: o `desenvolvedor-jogo`.

## Fase 1: o abrigo (dentro ou fora, pelos blocos)
- **T01 (M):** `src/jogo/abrigo.ts`, puro.
  - `classeDoSom(bloco)` para todo `Bloco` (passa, parede de construção, natural), com o teste que cai em bloco sem classe;
  - `medirAbrigo(leitor, ouvinte)`: a coluna de dentro (teto de construção e 3 de 4 raios), a coluna lembrada, o espalhamento, as aberturas contadas uma vez, os estados (`fora`, `aberto`, `fechado`, `semMedida`) e a região com as paredes de borda;
  - `aberto` com até 3 aberturas ou até 20%;
  - o teto de 400 colunas ou 20 000 leituras (estourar dá `fora`) e a espera de 4 blocos;
  - a camada do chão: mede em pé, sentado, deitado e na água; no ar, não; zera ao teleportar, trocar de mundo ou entrar no carrinho;
  - o arquivo novo num gatilho da área `som` de `e2e/areas.json`, e o núcleo sem importá-lo.
- **T02 (G, era M):** a calibração e os testes do abrigo (`tests/jogo/abrigo.test.ts`), com os mundos de verdade gerados pela semente:
  - o inventário dos lugares prontos dos seis temas, com o tipo de porta;
  - os gabaritos, nos pontos andáveis sem o vão, as paredes e os móveis: `dentroDoBaile` nas três sementes (começando pela Vovó da semente 42), `dentroDaCasa`, cada forma de casa dos povoados, uma casinha da rua da Vila Neon e um prédio da Cidade Grande;
  - as casas da criança em todas as células (1 × 1, 2 × 2, 3 × 3, 5 × 5 e o corredor), a toca de construção, o vidro, a janela vazada, o pergolado, a marquise e a árvore;
  - a cavinha natural e o túnel (D3);
  - o custo: as leituras, o estouro, a espera, as medidas ao andar, a edição longe e a porta;
  - as constantes calibradas, com o motivo de cada mudança; se não fechar, a soma com a região do plano.

## Fase 2: o motor e as fontes
- **T03 (M):** o motor (`src/audio/motor.ts`).
  - o caminho de fora em cada grupo;
  - `definirAbrigo` com a rampa no parâmetro (0,17 s);
  - a voz com `lugar` (`'fora'`, ponto, ponto sem altura pela coluna, ou função), com o par de ganhos que se cruzam;
  - `atualizar(agoraS)`, que revê as vozes com função quando o abrigo muda ou a cada 0,25 s;
  - os números em `ABRIGO`, com o ramo da chuva;
  - o estado e os alvos guardados mesmo sem som ativo;
  - os outros motores e réguas: `tests/audio/falso.ts` (com passa-baixa e `setTargetAtTime`), `reguaVozes.ts`, `reguaTrilha.ts` e `esboco/amigos.ts`;
  - os testes, com as faixas pelo método da seção 4.
- **T04 (M):** o abafador próprio da natureza no `iniciarAmbiente`, depois do `calarNatureza` e antes do envio ao eco, com o ramo próprio da chuva; a trilha não abafa (D2). Com teste.
- **T05 (G, cresceu):** a auditoria das fontes (seção 3 da spec).
  - `src/audio/lugarDosSons.ts`: a tabela e as funções pequenas de cada família da `cena.ts` (`lugarDoBicho`, `lugarDoAmigo`, `lugarDoTrovao` e as outras), com teste;
  - o `lugar` aberto em `tocarSom`, `somEfeito`, `tocarSomDoBloco`, `OpcoesToque`, `OpcoesExtra` e no `extra` do `somBaile`;
  - os pontos da `cena.ts`: o trovão, os bichos, os moradores, os amigos (bloco, porta, refeição, passos e gestos), a rua gravada e as zonas da Noite das Fantasias com `'fora'`;
  - cada módulo manda o `lugar` (`somVila`, `somBaile`, `somRua`, `somParque`, `somVeiculos`, `somObra`, `somCasa` e `casaNaCena`, `somMoveis`), com teste;
  - a TV e o disco da Casa anos 80 normais com a criança dentro (o abafado de quem está fora continua);
  - o `sonsTocados` guardando o lado.
- **T06 (M, era P):** a ligação na cena (`cena.ts`).
  - o leitor sem alocar (o vetor do chunk e as edições do chunk guardados durante a medida);
  - só chunk guardado (`provedor.tem()`), e medir de novo quando o chunk chega (`receber`);
  - medir quando o boneco muda de bloco ou muda a versão de um chunk da área (`versoes`);
  - `definirAbrigo` e `atualizar` a cada quadro;
  - o gancho `__brumaluz.abrigo()`;
  - o alarme de tempo do pior caso, com as `Edicoes` e o provedor de verdade.

## Fase 3: prova e entrega
- **T07 (M, era P):** o e2e curto `e2e/som-abafado-040.spec.ts` (Vila Neon, em pé, uma página, `expect.poll`, porta pelo `editarLote`), com a casinha, a Casa anos 80, o bicho e o trovão `@fora`; na área `som`; as fotos de cada estado em `capturas-040/`, só como prova da montagem.
- **T08 (M, nova):** a régua da chuva no navegador (`OfflineAudioContext`, a natureza de verdade com chuva nos três estados), nas faixas da spec com 1 dB de folga; na área `som`, rodando na nuvem.
- **T09 (P):** um aperitivo de som para o dono, se o áudio ligar no navegador da nuvem: uns 10 s gravados da saída do jogo (`saidaFinal`), com chuva, de fora para dentro e com a porta fechando, em `capturas-040/`.
- **T10 (P, operador e orquestrador):**
  - a conferência por áreas (`node scripts/conferir.ts`);
  - sem portão visual de leiaute: nada muda na tela, e as fotos do T07 servem de prova;
  - a publicação (só o site; o servidor não muda);
  - a Situação, o backlog e a lista "O que conferir jogando" para o dono.

## Situação (5 dez 2026)
| Parte | Estado |
|---|---|
| Levantamento do código | feito em 5 dez (`desenvolvedor-jogo`), com uma sonda da regra do "dentro" sobre o plano da Noite das Fantasias (na spec): Castelinho certo, Loja quase toda, Vovó errada numa semente |
| Decisões | D1 pelo dono (casas prontas sem porta no nível "porta aberta"); D2, D3, D4 e o piso da chuva pelo orquestrador. **Nada espera o dono** |
| Revisão da spec | por um `desenvolvedor-jogo` novo em 5 dez: 20 apontamentos, nenhum bloqueava, todos aceitos (lista na seção "Revisão" da spec). **APPROVED** |
| Fase 1 (T01 e T02) | **feita** em 5 dez: `src/jogo/abrigo.ts` e `src/jogo/abrigoProntos.ts`; 29 testes (casas da criança, natural é fora, custo, e os lugares prontos de verdade nas três sementes). A regra sozinha errava a Vovó (semente 42), 3 cantos da Loja, 6 células da Casa anos 80 e 3 formas de casa de povoado: entrou a soma com o plano (só nos prontos sem porta e com teto de construção). Constantes sem mudança |
| Fase 2 (T03 a T06) | **feita** em 5 dez. T03: o caminho de fora em cada grupo do motor (`ABRIGO`, rampa de 0,17 s, a voz com lugar cruzando perto e fora, `atualizar` a cada 0,25 s, e a saída com lugar que dura, para o barramento do show). T04: o abafador da natureza e o ramo da chuva (a trilha não abafa); pela conta de então, a chuva caía −12,9 dB no aberto e −18,4 dB no fechado (piso −20), mas a régua do navegador (T08) mostrou que a conta lia o Q errado: corrigido na Fase 3. T05: `src/audio/lugarDosSons.ts` (a tabela e as funções de cada família) e o lugar passando por `tocarSom`, `tocarSomDoBloco`, as vozes, a festa, a rua, o parque, os veículos (sempre de fora), a obra, a casa, os móveis e a cena (trovão, rua gravada, bichos, moradores, amigos); o registro dos testes de tela marca `@fora`. T06: o leitor sem alocar (`src/jogo/leitorAbrigo.ts`), o abrigo na cena (mede só apoiado, zera no teleporte e montado) e o gancho `__brumaluz.abrigo()`. Pior caso medido: Casa anos 80 com 8 337 leituras em 0,7 ms; a cobertura grande em 0,9 ms (alarme em 5 ms). Vitest inteiro verde (2 930) |
| Fase 3 (T07 e T08) | **feita** em 5 dez. T07: `e2e/som-abafado-040.spec.ts` (Vila Neon, em pé): a casinha 5 × 5 posta pelas edições dá `aberto` com a porta aberta, `fechado` com ela fechada e `fora` um passo depois, cada um com os alvos do motor; a Casa anos 80 dá `aberto`; com a criança dentro, o Eco-sombra lá fora e o trovão aparecem com `@fora` (o registro dos testes passou a guardar o trovão). Fotos em `capturas-040/`. Passou na nuvem em 2,4 min. T08: `e2e/chuva-regua-040.spec.ts` e `src/audio/reguaChuva.ts`, a natureza de verdade renderizada offline com e sem chuva (a diferença é a chuva com o eco). **A régua achou um defeito:** o Web Audio lê o Q do passa-baixa em dB, e o abafador abafava uns 4 dB menos que a conta (chuva −9,5 e −13,5 dB, fora da faixa do fechado). Consertado o Q do abafador (−3,01 dB, o 0,707 da conta) e a conta do teste (o passa-alta da chuva também em dB); o ganho da chuva foi de −4 e −6 para **−6 e −9 dB** (o corte ficou 4 000 e 2 500 Hz). Medido no navegador: chuva **−12,7 dB** no aberto e **−18,0 dB** no fechado; a conta dá −12,8 e −18,1. A voz de um bicho em 1 kHz agora abafa de verdade os −6,4 e −12 dB da spec (antes, −4,7 e −8,3). A tabela da seção 4 da spec ficou velha na coluna da chuva. Vitest inteiro verde (2 931) |

| T09, aperitivo de som | **feito** em 5 dez: `capturas-040/aperitivo-chuva-040.mp4` (e o `.m4a`), 15 s na Vila Neon com chuva: fora −18,6 LUFS, porta aberta −32,0 (−13,4), fechada −36,8 (−18,2), rampas de 0,5 s sem estalo. **O dono ouviu e aprovou** ("ficou ótimo o som") |
| T10, conferência | 5 dez, na nuvem sem placa, pelo `operador` (Sonnet). Vitest 2 931 verdes (13 min 20 s), build ok, fumaça 12 de 14 (as 2 passaram sozinhas), áreas 47 passaram e 54 caíram (162 min); total 198 min, mais 185 min de repetições sozinhas e 114 min na `main`. Das 56 quedas: 15 passaram sozinhas, 36 caem também na `main` (lentidão: o jogo anda em câmera lenta a 1 ou 2 quadros por segundo), e 4 caíram só no ramo; o `desenvolvedor-jogo` separou as 4: `vozes:75` cai igual na `main`, `dentro-027b:64` e `moveis-039b:187` passaram no ramo, e `abraco-027:174` (duas páginas, prazo de 2 s; main 3 de 7, ramo 1 de 9, o som não liga nesse teste) foi para `soNoAparelho`, com o que conferir jogando. **O operador:** rodou tudo, relatou certo e arrumou as fotos; um engano corrigido sozinho (a primeira rodada na `main` montava o worktree do ramo); nada escapou. Sem portão visual (nada muda na tela) |
| Publicação | site só (o servidor não muda) |

**O que conferir jogando (rodada em família):**
1. Dentro de casa, com a porta aberta, a chuva e a rua soam mais baixas e abafadas; com a porta fechada, mais ainda, mas a chuva continua audível no alto-falante do celular.
2. Fechar e abrir a porta muda o som suave, em uns meio segundo, sem estalo.
3. Sair de casa volta tudo ao normal; subir num brinquedo ou no skate, ou se teleportar, também.
4. Na Casa anos 80, a TV e o disco soam normais com a criança dentro.
5. Os bichos e as amigas lá fora soam de fora; uma amiga dentro da mesma casa soa normal. O trovão, com a criança dentro, soa abafado.
6. Numa casinha do Rancho e na casa da Lua, com chuva ou bicho por perto (a régua do som só rodou na Vila Neon).
7. No iPhone, a chuva dentro de casa (a régua só roda no Chromium).
8. Sem tranco ao andar dentro das casas grandes (Casa anos 80, Loja, Castelinho).
9. O abraço com dois aparelhos: abraçar e sair andando, e no outro aparelho o abraço se desfaz na hora.

**Áreas de `e2e/areas.json` que a spec toca:**
- `som`: o motor, o `sons.ts`, o `ligador.ts`, as vozes, as réguas, a suíte nova, a régua nova e o gatilho do `src/jogo/abrigo.ts` e do `src/audio/lugarDosSons.ts`;
- `mundo-vila-neon` (`somVila`, `somCasa`, `somParque`, `somRua` e `src/render/vila/casaNaCena.ts`);
- `mundo-noite-das-fantasias` (`somBaile`);
- `mundo-cidade-grande` (`somVeiculos`, `somObra`);
- `andar-construir` (`somMoveis`);
- e a fumaça, pelo `cena.ts` (comuns).
- Não toca: `nucleo-rede`, `temas-e-mundos` (o `somAgua` fica sem lugar, sem mexer) e, se só ler, a paridade.
