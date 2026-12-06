# 042 · Conferência mais rápida: tarefas

Só ferramenta de teste: sem núcleo, rede, servidor nem nada que a criança vê. Revisão pelo orquestrador (revisão proporcional, dono 5 dez). Quem faz: o `testador`; a conferência final, o `operador`.

## Fase 1: a causa
- **T01 (M):** medir quadros, lógica e desenho em 3 suítes que caíram, na resolução de hoje e numa mínima; escrever na spec o caminho escolhido.
- **T02 (M ou G, pelo T01):** o caminho escolhido, só de teste, ligado nos e2e de estado; fotos, leiaute e fumaça no desenho normal.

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
| T03 a T06 | em andamento (`testador`) |
