# 041 · Brincar junto: tarefas

## Fase 1: servidor e protocolo (engenheiro de núcleo e rede)
- **T01 (M):** o brasão de cada sala. Sorteado entre os livres quando a sala vai para a nuvem, guardado com a sala, e as salas que já existem ganham um na primeira abertura.
- **T02 (M):** a lista dos mundos abertos (com o dono dentro e sem `fechado`), sem nada que identifique pessoas, e a atualização ao vivo.
- **T03 (G):** bater na porta.
  - O pedido vai ao dono.
  - A fila tem uma batida por vez em cada mundo.
  - O prazo é de 30 s.
  - O verde dá a entrada sem código.
  - O ✗ bloqueia por 10 min.
  - O limite é por aparelho.
  - Sobe a `VERSAO_REDE` para 22.
  - Inclui os testes de unidade e a paridade.
- **T04 (P):** a revisão de código por um `engenheiro-nucleo-rede` novo.

## Fase 2: a tela (artista e desenvolvedor)
- **T05 (M, artista):** o botão "Brincar junto" com os dois bonecos e o sinal de online, os brasões (8 bichos × 6 cores), a bandeirinha no mundo, a porta e as telas de espera, aceito e recusado.
- **T06 (M, desenvolvedor):** a lista ligada ao servidor, a batida e as respostas na visita, e o cartão do aceite no dono, com o fechar tocando fora.
- **T07 (M, desenvolvedor ou testador):** o e2e com dois jogadores (o verde, o ✗, o prazo e o bloqueio de 10 min), o teste de que a lista não identifica ninguém e as medidas de tempo.

## Fase 3: portão e publicação
- **T08 (P):** as fotos nas três telas, um revisor visual novo e o orquestrador.
- **T09 (P, orquestrador):**
  - a conferência e a paridade;
  - a publicação, com o servidor antes do site;
  - a sala de teste da nuvem;
  - a Situação e o backlog.

## Situação (29 nov 2026)
| Parte | Estado |
|---|---|
| Esboço | feito em 29 nov (`esboco/041-brincar-junto`, fluxo em duas raias); o botão está sendo refeito com bonecos de verdade e a palavra "Brincar junto" (pedido do dono) |
| Spec | rascunho em 29 nov; falta a aprovação do dono e a revisão do especialista |
