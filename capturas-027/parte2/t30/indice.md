# T30 da 027, parte 2: o desenho das n6 a n8

As fotos saem de `e2e/festa-027b-fotos.spec.ts` (`FOTOS_FESTA=empe,deitado,pc`). O desenho é
chamado direto por `estado.festaBaile`; nas missões, quem chama são os eventos do núcleo (T29).

| Foto | O que é |
|---|---|
| `instrumento-pandeiro` | o pandeiro da Vovó, no banquinho de almofada roxa perto da porta da sala |
| `instrumento-chocalho` | o chocalho de abóbora sorrindo, no meio do balcão da Loja |
| `instrumento-xilofone` | o xilofone de teclas na paleta, no chão do Castelinho, do lado do órgão |
| `caldeirao-blub` | o "blub": a fruta caiu, e as bolhas roxas e douradas sobem do caldeirão e estouram |
| `caldeirao-pocao` | o copo de poção saiu: as estrelinhas douradas em volta do caldeirão |
| `palco-desfile` | a festa do desfile: o confete na paleta caindo em cima do palco |
| `palco-show` | o show: o confete e o bumbo roxo do Bento, na frente dele, pulsando no compasso |

## O que entrou
- `render/baile/festaNaTela.ts`: o desenho, ligado pelos eventos com quatro chamadas:
  - `caldeirao(fim?)`;
  - `instrumentoPego(i, pego)`;
  - `festa(tipo, desde)`;
  - `estado()`.
- As cópias dos instrumentos balançam de leve até esta criança pegar e somem só na tela dela.
- Os instrumentos na mão (`itensBrinquedo.ts`): `pandeiro`, `chocalho_abobora` e `xilofone`.
- Os cartões do quadro de missões (`ui/alma/arteFesta.ts`):
  - o caldeirão, o espelho e o bumbo ficaram com a cara dos do jogo (o caldeirão roxo no fogo
    manso, o espelho em arco com a lua e o bumbo roxo de aro dourado);
  - os outros cartões, como vieram da T29.
- O balcão da Loja ficou com o meio livre para o chocalho (a sacolinha tapava ele).

## Pelo toque de verdade (`toque/empe`, `toque/deitado`, `toque/computador`)

As n6 a n8 jogadas com o dedo, como a criança joga (`FOTOS_TOQUE=empe,deitado,pc`): no celular, o
toque no ponto da tela de cada coisa; no computador, a vista gira até a mira cair na coisa e o
clique vale na mira (com o mouse preso, como no jogo). Os eventos vêm do núcleo (o servidor local).
A câmera é a do jogo, a não ser nas fotos "de longe", "perto" e do bumbo.

| Foto | O que é |
|---|---|
| `n6-0-parreira` a `n6-2-caldeirao-antes` | as três frutas (a uva da parreirinha, a hortelã e a maçã) e o caldeirão antes |
| `n6-3-caldeirao-blub`, `n6-4-caldeirao-pocao` | o toque no caldeirão: as bolhas e as estrelinhas, sem nada por cima |
| `n6-5-cartao-depois` | o cartão da n6, que agora espera o "blub" (1,5 s) |
| `n6-6-caldeirao-perto` | de perto, mexendo de novo: as bolhas |
| `n7-1-arara`, `n7-2-vestiu` | o toque na arara e a criança vestida (a bruxinha) |
| `n7-3-espelho` | o espelho com a criança colada nele: a câmera vem de três quartos, o rosto à vista |
| `n7-4-desfile`, `n7-5-desfile-de-longe` | o desfile inteiro à vista (o cartão espera a festa acabar) |
| `n7-6-cartao-depois` | o cartão da n7, depois do desfile |
| `n8-0-orgao` | três notas no órgão com o dedo (os canos dão o pulinho) |
| `n8-1` a `n8-3`, `-antes` e `-pegou` | os três instrumentos antes e depois do toque (somem e vão para a barrinha) |
| `n8-4-show`, `n8-5-show-de-longe` | o show: a criança no palco, o Bento no bumbo e o confete |
| `n8-6-bumbo`, `n8-7-bumbo-da-plateia` | o bumbo de perto e da plateia, na altura dos olhos: o rosto do Bento por cima do bumbo |
| `n8-8-cartao-depois` | o cartão da n8, depois do show |

O que mudou com estas fotos:
- **O cartão da missão** (decisão do orquestrador) espera a festa: o da n6, o "blub" (1,5 s); o
  da n7 e o da n8, a festa do palco acabar (no máximo 15 s). O cartão espera fora da fila: a
  criança continua com os controles e vê a festa; só a carteira espera.
- **O espelho**, com a criança colada nele: a câmera chega mais perto (até 1,3) e só abre o ângulo
  que falta, para o lado de dentro da sala. A criança fica inteira (nunca transparente) enquanto o
  espelho está virado.
- **O bumbo do Bento**, 0,15 mais baixo e com pés curtos: da plateia, o rosto dele aparece.
