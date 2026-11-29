# 041, esboço "Brincar junto"

Fotos pelo `e2e/esboco-041.spec.ts` (`FOTOS_041=empe,deitado,pc`), com `?esboco=041`
(`src/esboco/brincarJunto.ts`). Sem servidor: os mundos abertos e a batida na porta são de
mentirinha, por cima do jogo de verdade. Pastas: `empe/` (390 × 844), `deitado/` (844 × 390) e
`computador/` (1280 × 720).

## O fluxo (as pranchas)
- `fluxo-empe.png` e `fluxo-deitado.png`: duas raias lado a lado, com o tempo correndo de cima para baixo.
  - **A raia da visita** (quem quer entrar): título, escolhe, bate, entra; ou, por fora, volta (e a seta de volta à lista).
  - **A raia do dono:** brinca, campainha, sim, chegou; ou não.
  - **As pontes pontilhadas, em mel:** a batida vira a campainha no dono; o verde vira a porta abrindo para a visita; a entrada vira o amigo chegando no mundo do dono (os brilhinhos); o ✗ (ou o relógio, sem resposta) vira a porta com o coração.

## As fotos de cada tela
| Arquivo | O que é |
|---|---|
| `1-titulo.jpg` | o título com o botão "Brincar junto" (a marca abaixo) logo embaixo do "Jogar", e a bandeirinha com o brasão do mundo (o Peixe Azul) |
| `2-lista.jpg` | "quem está jogando agora": no alto, o selo com a mesma marca do botão (deitado no celular, na coluna do voltar, com o nome em duas linhas); seis mundos, cada um com o brasão grande (bicho e cor), a miniatura do tema, bolinhas sem rosto para quantos brincam e o nome pequeno para os adultos; nenhum rosto de ninguém |
| `2b-lista-toque.jpg` | o toque no cartão do Peixe Azul |
| `3-espera.jpg` | a criança diante da porta do mundo (o brasão na plaquinha), a porta balançando de leve e a campainha tocando |
| `4-aceito.jpg` | a porta aberta, o mundo lá dentro e a criança entrando, com brilhinhos |
| `5-recusado.jpg` | a porta fechada com um coraçãozinho e o botão redondo das duas carinhas para voltar à lista |
| `6-mundo-bandeirinha.jpg` | o dono brincando no mundo dele: o mastro de gomos com a bandeira do brasão, perto do ponto de chegada |
| `7-dono.jpg` | por cima do jogo do dono: a carinha de quem bateu, a campainha, o botão verde (a porta abrindo) e o coral (✗) |
| `8-dono-nao.jpg`, `9-dono-sim.jpg` | o toque no ✗ e no verde |
| `10-dono-amigo-chegou.jpg` | o amigo aparecendo no mundo do dono, com o puf de brilhinhos |

## A marca do "Brincar junto" (pedido do dono, 29 nov)
No botão do título e no selo da lista, igual nos dois, na peça verde-água dos botões de brinquedo
(o mesmo degradê, degrau e brilho do "Jogar" e dos outros):
- **Os dois amigos:** dois bonecos de verdade do jogo, fotografados pelo `fotografarBoneco` no
  recorte de retrato (o da turma), de perto, lado a lado e um tico virados um para o outro (uma
  menina de pele clara e cabelo castanho, um menino de pele morena).
- **O sinal de online:** uma bolinha verde acesa, de plástico, com aro creme, e duas ondinhas creme
  subindo para o lado do nome; parada (nada pisca nem treme).
- **O nome:** "Brincar junto", na Baloo 2 ExtraBold da marca, branco com a sombra verde-escura,
  para os adultos; a criança se guia pelos dois amigos.
- No computador, a coluna do título subiu um tico e ficou mais justa (antes, o "Entrar com código"
  descia para baixo do cartão de criar mundo).

As pranchas do fluxo ganharam as fotos novas do título e da lista.

## Os brasões (`brasoes.png`, com `FOTOS_041_BRASOES=1`)
16 bichos × 8 cores × 4 enfeites = 512 (spec aprovada), com os ids de `src/rede/brasao.ts`:
- **Bichos:** girafa, peixe, dragao, tartaruga, coelho, passarinho, elefante, caracol, urso, gato,
  cachorro, leao, pinguim, joaninha, polvo e coruja. Os 8 novos seguem o traço dos 8 do esboço
  (creme com os detalhes em azul-noite e um toque da cor do selo).
- **Cores:** vermelho, laranja, amarelo, verde, turquesa, azul, lilas e rosa; uma por brasão.
- **Enfeites:** nenhum; o chapeuzinho de festa (cone azul-noite com bolinhas e pompom em mel) em
  cima da cabeça do bicho; o laço de fita creme embaixo do selo, como numa medalha; a estrelinha
  dourada presa na borda, no alto à direita. Cada um num lugar diferente, para ler pequeno.
- A prancha: os 16 bichos em azul, as 8 cores no urso e os 4 enfeites na girafa laranja e no
  pinguim rosa, cada um grande, no cartão (66 px) e na bandeirinha (42 px).

Selo redondo de brinquedo, sem arco-íris e sem rosto de personagem conhecido; nenhum repete
entre os mundos abertos. Na lista, nenhum rosto de
quem está lá (decisão do dono); só o cartão do dono mostra quem bateu.

## O que ficou fraco
- Brasões (depois dos ajustes): na bandeirinha de 42 px o chapéu, a estrelinha e o laço vêm bem
  maiores (`svgBrasao(..., pequeno)`); o turquesa virou o turquesa fundo, de mar (`#0d8f8f`), mais
  escuro que o verde e o azul; a coruja perdeu as orelhas e ganhou os olhões de óculos e as
  asinhas abertas. Ainda miúdo: o laço da bandeirinha, que lê, mas é o menor dos três.
- Deitado, no recusado, o botão de voltar encosta no degrau da porta.
- Os amigos da marca são pequenos no botão (uns 50 px de altura em pé, 36 deitado): os rostos se
  leem, mas o cabelo de bloco do menino parece um bonezinho.
- O botão redondo de voltar à lista, no recusado (`5-recusado.jpg` e a "Volta" das pranchas),
  ainda tem as duas carinhas antigas, em vetor (fora do pedido; troca quando o esboço voltar).
