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
