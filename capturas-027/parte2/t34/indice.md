# 027 parte 2, t34: a rodada inteira de fotos para a 3ª revisão do portão

Fotos tiradas na placa em 28 nov, depois dos acertos da t33 (os do desenvolvedor e os do artista), pelos mesmos
testes de foto da parte 2, com `FOTOS_RAIZ=capturas-027/parte2/t34`:
- `e2e/dentro-027b-fotos.spec.ts`, com `FOTOS_DENTRO=empe,deitado,pc`;
- `e2e/festa-027b-fotos.spec.ts`, com `FOTOS_TOQUE` e `FOTOS_FESTA` nas três telas.

Telas: celular em pé (`empe`, 390 × 844), deitado (`deitado`, 844 × 390) e computador (`computador`, 1280 × 720).
Os lugares por dentro aparecem de dia e de noite.

| Pasta | O que tem |
|---|---|
| `vovo/`, `loja/`, `castelo/` (`empe`, `deitado`, `computador`) | Cada lugar por fora, entrando e lá dentro, de dia e de noite, olhando o fundo e os dois lados. Na loja, a prova da arara (a Gatinha e o Morceguinho) e o espelho. No castelinho, a subida da torre (`subindo`, `-2`, `-3`), a descida, o vão da escada, o escorregador por fora e a chegada. |
| `festa/<tela>/` | O desenho das n6 a n8 chamado direto: os instrumentos, o caldeirão, o palco e o bumbo. |
| `festa/toque/<tela>/` | As n6 a n8 jogadas com o dedo (no computador, com a mira), da parreira ao cartão de cada missão. |

## O que mudou desde a t32, e onde conferir

**Câmera, interface e dicas** (desenvolvedor):
- A prova da fantasia vem de frente.
- No espelho, na prova e na chegada do escorregador, a criança fica inteira acima da interface.
- Lá dentro, a lente nunca passa de uns 92° na tela deitada e no computador.
- A dica de comer fica calada a n6 inteira, e o guia leva ao lado do quintal da macieira.
- No espelho, a moldura dourada é desenhada em volta da tela (`loja/*/loja-espelho-*.jpg`, `festa/toque/*/n7-3-espelho.jpg`).

**Arte** (artista):
- **O Conde Dudu** tem cabelo roxo de topete e rosto fixo, sem a franja escura nem o bigodinho. As cópias do desfile acenam com o braço baixo (`festa/toque/*/n7-4-desfile.jpg`, `n7-5-desfile-de-longe.jpg`).
- **O Bento** tem rosto fixo. As baquetas ficam na altura da barriga, longe do rosto (`festa/toque/*/n8-6-bumbo.jpg`, `n8-7-bumbo-da-plateia.jpg`).
- **No show**, os moradores dançam sem o balão do gesto em cima da cabeça (`festa/toque/*/n8-4-show.jpg`, `n8-5-show-de-longe.jpg`). A câmera da festa fica a 5 blocos deitado e no computador, e a 7 em pé.
- **A escada da torre** segue a mesma conta do trilho da subida, e a criança pisa nos degraus. Tem patamar no alto (`castelo/*/castelo-torre-subindo*.jpg`).
- **O escorregador** virou uma calha lisa (`castelo/*/castelo-torre-escorregador-*.jpg`, `castelo-torre-descendo.jpg`).
- **O pandeiro** mostra a pele creme dos dois lados, na barrinha e na mão (`festa/toque/*/n8-1-pandeiro-pegou.jpg`).
- **O caldeirão**, com a poção pronta, fica com o caldo roxo de uva e três bolinhas lilás boiando (`festa/toque/*/n6-4-caldeirao-pocao.jpg`, `n6-6-caldeirao-perto.jpg`).
- **No espelho**, o telhado volta, e o céu cor de pêssego sumiu do alto da tela.
- **Lá dentro**, a rua de fora das paredes fica na penumbra, e o pedaço das peças colado na lente some.
- **Desempenho**: lá dentro, o que fica atrás das paredes de pé não é desenhado. A loja de noite fica igual (`../t33/artista/desempenho/`).

## Pendências pequenas, já anotadas na Situação
- Em `loja/empe/loja-dentro-outro-lado-*.jpg`, a mesa roxa da loja ainda enche o pé da tela em pé. O orquestrador aceitou assim nesta parte.
- Em pé, no `festa/toque/empe/n8-4-show.jpg`, o Bento fica cortado na beirada esquerda.
