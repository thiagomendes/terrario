# 041 · Brincar junto: tarefas

## Fase 1: servidor e protocolo (engenheiro de núcleo e rede)
- **T00 (P):** `src/rede/brasao.ts`, com os ids dos 16 bichos, das 8 cores e dos 4 enfeites. É um arquivo puro, que o servidor importa (e que liga o `servidor.yml`).
- **T01 (M):** a porta e o brasão de cada sala.
  - o índice dos brasões em uso;
  - as salas de antes ganham porta e brasão;
  - o brasão nunca se repete na lista;
  - `trocarCodigo` não muda a porta nem o brasão.
- **T02 (M):** o saguão (`olhar`, `lista` ao vivo e `bater`) e a lista só com as chaves permitidas.
- **T03a (M):** a batida.
  - a fila, de no máximo 2;
  - o prazo de 30 s;
  - os 3 s entre cartões;
  - `batidaSaiu`;
  - as quedas da seção 5.
- **T03b (M):** os `convidados` e `entrar { porta }`.
  - o `EstadoSala` sem código para a visita;
  - a reconexão e a recarga pela porta;
  - a chegada ao lado do dono.
- **T02b (M, engenheiro):** a lista grande no servidor: o filtro por tema, bicho e cor, as páginas de 6, os "já brinquei aqui" pelas portas visitadas, o teto de 200 e o teste de 1000 salas (300 ms, menos de 4 KB).
- **T03c (P):** os limites e o bloqueio de 3 min, com testes de unidade com o relógio trocado.
- **T03d (P):** a `VERSAO_REDE` 22 e o comentário (a 027, parte 3, passa para a 23), mais o `ARCHITECTURE.md` (o saguão) e a paridade.
- **T04 (P):** a revisão de código por um `engenheiro-nucleo-rede` novo, cobrindo também `src/nuvem.ts` e `src/cliente/conexaoNuvem.ts`.

## Fase 2: a tela (artista e desenvolvedor)
- **T05 (M, artista):**
  - o botão "Brincar junto";
  - os 512 brasões (16 bichos, 8 cores e 4 enfeites);
  - a bandeirinha;
  - a porta;
  - a espera, o aceito e o recusado;
  - o sininho do cartão escondido.
- **T06 (G, desenvolvedor):**
  - a lista ligada ao saguão;
  - a batida e as respostas na visita;
  - a lista grande na tela: a fileira "já brinquei aqui", a lupa com os bichos e as cores, as abas dos temas e as páginas de 6 com bolinhas;
  - o cartão do aceite no dono, com o sininho;
  - o painel sem código para quem entrou pela porta;
  - o apelido sem perguntar;
  - o botão de porta no mundo do aparelho.
- **T07 (M):**
  - o teste de privacidade;
  - o teste do `EstadoSala` da visita;
  - o e2e com dois jogadores (todos os casos da Experiência medida);
  - as medidas de tempo;
  - a suíte numa área e os gatilhos.

## Fase 3: portão e publicação
- **T08 (P):** as fotos nas três telas, um revisor visual novo e o orquestrador.
- **T09 (P, orquestrador):**
  - a conferência e a paridade;
  - a publicação, com o servidor antes do site;
  - a sala de teste da nuvem, com a medida da batida;
  - a Situação e o backlog.

## Situação (29 nov 2026)
| Parte | Estado |
|---|---|
| Esboço | feito em 29 nov (`esboco/041-brincar-junto`); o botão foi refeito com bonecos de verdade e a palavra (pedido do dono) |
| Spec | revisada por um `engenheiro-nucleo-rede` novo em 29 nov: 4 altos (o verde entregava o código, a batida sem conexão, o nome vazando, as quedas), 9 médios e 6 baixos, todos com texto na spec. Decisões do dono: 512 brasões sem repetir, o apelido de sempre, só o ✗ bloqueia por 3 min, e o botão de porta no mundo do aparelho. **APPROVED** |

## O operador (Sonnet), medição
| Data | Tarefa | Resultado | Tempo | Escapou algo? |
|---|---|---|---|---|
| 1 dez | paridade 36/36 no bee084a2 (worktree próprio, sem tocar no do engenheiro) | 36/36, relatório limpo, arrumou o chown e o worktree | ~10 min | não |
| 1 dez | áreas nucleo-rede e nuvem-amigos no bb8de0fa (16 suítes, worktree próprio) | 28 passaram, 3 caíram no lote; as 3 passaram sozinhas no ramo e na main (carga, classificado pelo orquestrador); relatório com asserção e linha de cada uma | 17 min + as repetições | não |
| 1 dez | paridade 36/36 no d95a4c45 | 36/36, arrumação feita | 15,6 min | não (só avisou que o timeout 590 do comando não bastava; a rodada terminou bem) |
| 1 dez | conferência completa da 041 com 1 trabalhador (20460fef) e a repetição sozinha das 6 falhas, no ramo e na main | Vitest, build e paridade ok; 6 falhas relatadas com linha e asserção; 4 passaram sozinhas (carga), 2 caem sozinhas no ramo e passam na main (amigos-sem-atrito e redirecionar-028), classificadas pelo orquestrador | 156 min + 30 min | um `--help` disparou uma conferência por engano, que ele matou; e apagou 4 fotos soltas não rastreadas de outra suíte ao limpar o worktree |

## Publicação (1 dez 2026, por volta das 22h45)
- Merge do feat/041-tela na `main` (0e783329), com o Vitest inteiro na `main` (2870/2870), o tsc do projeto e do servidor.
- O servidor saiu primeiro (`servidor:0e78332`, sem ninguém jogando, `/saude` ok); o site depois (o `publicar.yml` cancelado e disparado de novo). No ar: o pacote do `kubitoy.com` tem o "Brincar junto", e o WebSocket com `Origin: https://kubitoy.com` dá 101.
- **Conferência** (operador, 1 trabalhador, 156 min): Vitest, build e paridade 36/36 ok. Das 6 falhas, 4 eram carga (passam sozinhas no ramo e na main). 2 eram do caminho novo da 041 (amigos-sem-atrito e redirecionar-028), que passaram a medir o caminho da porta com a régua da spec (dc541e2b); as duas passaram depois (4/4).
- **Portão visual:** 5 rodadas; a última (tela5) conferida pelo orquestrador, com o brincar-junto-041 7/7.
- **Faltam:** a sala de teste da nuvem pelo `kubitoy.com` com dois jogadores; a rodada em família; o defeito da câmera de chegada dentro de construção (backlog, fora da 041); tirar do código a função `linkDoMundo` e o modal "Entrar com código", que ficaram sem uso.

## Sala de teste da nuvem (2 dez, 7h05)
- `e2e-nuvem/brincar-junto.spec.ts` contra o kubitoy.com publicado: 1/1 em 56 s. A Ana (computador) num mundo novo com amigos; a Bia (celular em pé) acha pelo brasão da bandeirinha, bate, a Ana dá o verde, a Bia entra e as duas se veem; um bloco da Ana chega à Bia; nenhuma mensagem técnica.
- No ar: da batida ao cartão 420 ms, do verde ao aceito 77 ms, a porta até a página sair 1334 ms, da saída até jogando 9850 ms.
- O `e2e-nuvem/convite.spec.ts` (pelo código) saiu, coberto pelo novo.
- As duas suítes reescritas em dc541e2b (amigos-sem-atrito e redirecionar-028) já tinham passado em 1 dez (4/4).
