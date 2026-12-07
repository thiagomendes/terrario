# 042 · Conferência mais rápida: tarefas

Só ferramenta de teste: sem núcleo, rede, servidor nem nada que a criança vê. Revisão pelo orquestrador (revisão proporcional, dono 5 dez). Quem faz: o `testador`; a conferência final, o `operador`.

## Fase 1: a causa
- **T01 (M):** medir quadros, lógica e desenho em 3 suítes que caíram, na resolução de hoje e numa mínima; escrever na spec o caminho escolhido.
- **T02 (M ou G, pelo T01):** o caminho escolhido, só de teste, ligado nos e2e de estado; no desenho normal, só pixels, desempenho e resolução (ver a spec); as fotos que alguém vai olhar, com `E2E_MODO_TESTE=0`.

## Fase 2: a conferência
- **T03 (M):** a repetição das falhas dentro da `conferir.ts`, com o relatório separado.
- **T04 (P):** o mapa mais fino para os arquivos de som e as fotos regravadas fora do plano; `tests/e2e-areas.test.ts` verde.

## Fase 3: o que demora
- **T05 (M):** `trilha-regua` e `vozes-regua` fora do mundo 3D, com as mesmas faixas.
- **T06 (P a M):** os 6 arquivos lentos do Vitest.
- **T07 (P):** a lista de achados visuais repetidos nos perfis.

## Fase 4: a prova
- **T08 (P, operador):** a conferência do ramo e um `--tudo`, com os tempos, comparados com a 040.

## Situação (6 dez 2026)
| Parte | Estado |
|---|---|
| Spec | rascunho do orquestrador; combinada com o dono em 5 dez ("segue com esse plano") |
| T01 | **feita (6 dez, `testador`).** A causa: o desenho no SwiftShader custa 100 a 600 ms por quadro, e o passo do jogo tem teto, então o jogo andava a 0,06 a 0,13 do tempo real (2,4 voltas/s na Vila em pé; 1,2 com duas páginas). A lógica custa 3 a 7 ms. O custo fixo vem dos triângulos (360 a 740 mil no computador), e a sombra e o brilho desenham tudo de novo |
| T02 | **feita (6 dez, `testador`), commits ad43c332, 8537e105, 53511635.** O modo de teste liga na página pela chave `terrario:teste` (sem ela, o jogo da criança fica igual): escala 2,5, sem sombra, brilho, bloom e FXAA, e as malhas vão para a tela a cada 1 s; entre um desenho e outro o quadro roda inteiro, sem malha e sem tocar a tela. Resultado: 60 voltas/s, tempo real, em todas as cenas da régua. Dois projetos no Playwright: `jogo` (70 suítes de fotos, vídeos, leiaute, pixels e desempenho, lista `modoNormal` com o porquê) e `teste` (o resto). Prova: 13 de 19 dos testes que caíam (na 040, 1 de 19); fumaça 14 de 14 em 4,1 min (na 040, 12 de 14 em 17,3 min). Nenhuma asserção mudou. Ficou para a fase 2: a torre no computador (o assador de ícones trava a página nos primeiros segundos; o teste vai esperar os ícones), `veiculos:465` (duas páginas disputando a CPU), três que caem só com dois trabalhadores, e a `vila-patins:295` deitada (a plaquinha "sair" encosta no botão de amigos: provável defeito da 041, a conferir). Rodadas de fotos para o dono usam `E2E_MODO_TESTE=0` |
| T07 | **feita (6 dez, orquestrador):** a lista dos achados que mais voltam do portão visual (034 a 041) no perfil do `artista-voxel` e do `desenvolvedor-jogo` |
| T03 | **feita (6 dez, `testador`), commits c5f7bf51, 59438acc.** A `conferir.ts` repete sozinha o que caiu: tudo numa chamada no ramo (1 trabalhador) e outra na base. Os vereditos são "passou sozinha", "cai também na base" (mesmo ponto), "cai na base em outro ponto" (segura a entrega) e "cai só no ramo". `--sem-repeticao` desliga. Ela para logo se o contêiner não enxerga o `node_modules` (código 3). As `capturas-*` regravadas voltam ao fim |
| T04 | **feita (6 dez, `testador`), commit 4b66639f.** O mapa ficou mais fino para os arquivos de som (a área `som` com `tambem`), e as fotos regravadas não entram no plano. Mexer em `playwright.config.ts` ou `e2e/modo-teste.ts` liga o `--tudo` |
| T05 | **feita (6 dez, `testador`), commit b5c8c63a.** As réguas de som rodam fora do mundo 3D (`?medir=regua&tema=<id>`, `src/audio/paginaRegua.ts`), com as mesmas faixas |
| T06 | **feita (6 dez, `testador`), commit e1ff1668.** O Vitest ficou 2,3 vezes mais rápido (4,7 min com a conferência) |
| Ajustes | **6 dez, `testador`, commits 5f2e6fa9, 1609ec1a, 5511e40b.** O `modoNormal` ficou só com pixels, desempenho e resolução (32 suítes); fotos, vídeos e leiaute passaram para o modo de teste. Os 9 que caem também na `main` por prazo na nuvem foram para o `soNoAparelho`, com o motivo e o que conferir jogando: dentro-027b:64 e :149, moto-038:150 e :315, construcoes:181 e :448, inventario:285 e :413 (dedo), e a lojinha:107 (pc e deitado). Novas opções: `--plano-de <ini>..<fim>` e `--areas-de <ref>`. A roda: a coluna da esquerda dá licença só no celular deitado (orquestrador, 91535966; conferido 30/30) |
| T08 | **feita (7 dez, `operador`).** O plano da 040 no ramo (`--plano-de 74938e30^..a0576e25 --areas-de origin/main`: 5 áreas, 81 suítes, 2 trabalhadores) levou **84 min**, com a repetição: Vitest 4,7, build 0,2, fumaça 3,9 (14/14), áreas 57,6 (88 passaram, 5 caíram) e repetição 13,0. Na 040 foram 198 min de conferência, mais 185 min de repetições e 114 min na `main`. Das 5 falhas, 3 passaram sozinhas e 2 caem também na base, em outro ponto (varinha-027:16 e vila-missoes:515); nenhuma cai só no ramo. A quarentena, à parte, levou 4,9 min (2 de 6). Os dois de outro ponto, repetidos 3 vezes em cada jeito (46 min): a varinha passa 3 de 3 no ramo com o modo de teste, sozinha, e cai 3 de 3 sem ele e na `main`; com 2 trabalhadores ela tinha caído duas vezes, então entrou no `duasPaginas` (desenho a cada 3 s); os balões em pé caem 3 de 3 na roleta sem o modo de teste e na `main`, e com ele passam da roleta e caem 2 de 3 no enquadramento do `balao-2`, depois do ponto em que a `main` já caía: foram para a quarentena com o motivo. O `--tudo` ficou para a medida da semana. Operador (Sonnet): a rodada foi limpa; a primeira tentativa, no dia 6, perdeu 28 min com o link relativo do `node_modules`, e a `conferir.ts` agora confere isso |
| Semana (7 dez) | **O `--tudo` da semana na `main` f3028d58 (`operador`):** 174 suítes, 2 trabalhadores, **282 min** (Vitest 4,6; build 0,2; e2e com a fumaça 190; paridade 16,6, 36/36; repetição 41,5; quarentena 28,7, 9 de 20 passaram, à parte). Caíram 20, todos no modo de teste e nenhum na quarentena: 18 passaram sozinhos (carga com 2 trabalhadores), e os 2 que caem também na base são prazos de tempo: `amigos-sem-atrito` (a porta até a página sair, 2,9 a 4,4 s contra 1,6) e as medidas da `brincar-junto-041`. Os dois foram para o `soNoAparelho` (orquestrador), com o que conferir jogando. Defeito que as áreas deixaram passar: nenhum. Operador (Sonnet): rodou do começo ao fim sem tropeço e arrumou as fotos regravadas; não separou quais quedas eram das suítes que mudaram para o modo de teste (5f2e6fa9) |
| Régua | Para integrar (dono, 6 dez: "Se não tivermos um resultado bom nessa spec nem vamos integra-la"): uma spec como a 040 conferida em até 90 min com a repetição, nada caindo só no ramo e o jogo da criança igual |
