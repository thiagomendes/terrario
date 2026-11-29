# 027 parte 2, t38: a rodada inteira de fotos para a 5ª revisão do portão

Fotos tiradas na placa em 29 nov, com `FOTOS_RAIZ=capturas-027/parte2/t38/rodada`:
- `e2e/dentro-027b-fotos.spec.ts`, com `FOTOS_DENTRO=empe,deitado,pc`;
- `e2e/festa-027b-fotos.spec.ts`, com `FOTOS_TOQUE` e `FOTOS_FESTA` nas três telas.

Telas: celular em pé (`empe`, 390 × 844), deitado (`deitado`, 844 × 390) e computador (`computador`, 1280 × 720).
Os mesmos nomes de foto se repetem nas três telas.

## Os três lugares (`vovo/`, `loja/`, `castelo/`)

| Foto | O que mostra |
|---|---|
| `*-fora-dia`, `*-fora-noite` | O lugar por fora, com a porta aberta e a criança no vão (câmera de foto). |
| `*-entrando-dia`, `*-entrando-noite` | A criança logo depois da porta, olhando o fundo (câmera do jogo). |
| `*-dentro-dia`, `*-dentro-noite` | A criança no meio da sala, olhando o fundo (câmera do jogo). |
| `*-dentro-lado-*`, `*-dentro-outro-lado-*` | A criança no meio da sala, virada para um lado e para o outro (câmera do jogo). |
| `loja-vestiu-gatinha`, `loja-vestiu-morceguinho` | A criança já vestida pela arara, de frente, com a arara atrás (câmera de foto). |
| `loja-espelho-gatinha`, `loja-espelho-morceguinho` | O espelho mágico: a câmera do jogo virada para a criança vestida. |
| `castelo-vao-escada-dia` | A criança no pé da escada da torre, olhando o vão (câmera do jogo). |
| `castelo-torre-subindo`, `-subindo-2`, `-subindo-3` | A subida da torre num toque, em três momentos (câmera do jogo). |
| `castelo-torre-descendo` | A descida pelo escorregador (câmera do jogo). |
| `castelo-torre-chegada` | A chegada no gramado, no fim do escorregador (câmera do jogo). |
| `castelo-torre-escorregador-dia`, `-noite` | A torre e o escorregador por fora, com a criança na saída (câmera de foto). |

Os arquivos `custo-<lugar>-<tela>.json` trazem as chamadas de desenho de cada sala, de dentro, de dia.

## A festa, desenhada direto (`festa/<tela>/`)

| Foto | O que mostra |
|---|---|
| `instrumento-pandeiro`, `-chocalho`, `-xilofone` | Cada instrumento no lugar dele, de perto (câmera de foto). |
| `caldeirao-blub`, `caldeirao-pocao` | O caldeirão da Vovó borbulhando e com a poção pronta (câmera de foto). |
| `palco-desfile`, `palco-show` | O palco na festa do desfile e na do show (câmera de foto, de frente). |
| `palco-show-bumbo`, `palco-show-bumbo-2` | O Bento batendo no bumbo, de perto, em duas batidas (câmera de foto). |

## As missões n6 a n8 jogadas com o dedo (`festa/toque/<tela>/`)

No computador, com a mira. Câmera do jogo, salvo onde diz "câmera de foto".

| Foto | O que mostra |
|---|---|
| `n6-0-parreira` | A criança na frente da parreira. |
| `n6-1-macieira` | A criança perto da macieira do quintal da Vovó. |
| `n6-2-caldeirao-antes` | A criança perto do caldeirão com as três frutas, antes de pôr. |
| `n6-3-caldeirao-blub`, `n6-4-caldeirao-pocao` | O caldeirão borbulhando e a poção saindo. |
| `n6-5-cartao-depois` | O cartão da missão feita. |
| `n6-6-caldeirao-perto` | O caldeirão de perto, borbulhando de novo (câmera de foto). |
| `n7-1-arara`, `n7-2-vestiu` | A criança na arara da loja e logo depois de vestir. |
| `n7-3-espelho` | O espelho mágico, com a criança colada nele. |
| `n7-4-desfile` | O desfile no palco. |
| `n7-5-desfile-de-longe` | O desfile visto de longe, da praça (câmera de foto). |
| `n7-6-cartao-depois` | O cartão da missão feita. |
| `n8-0-orgao` | O órgão do castelinho depois de três notas. |
| `n8-1-*`, `n8-2-*`, `n8-3-*` | Cada instrumento antes de pegar e na mão depois de pegar. |
| `n8-4-show` | O show no palco, com a criança e o Bento. |
| `n8-5-show-de-longe` | O show visto de longe, da praça (câmera de foto). |
| `n8-6-bumbo`, `n8-7-bumbo-da-plateia` | O Bento no bumbo com a criança tocando ao lado: de cima e da altura dos olhos da plateia (câmera de foto). |
| `n8-8-cartao-depois` | O cartão da missão feita. |
