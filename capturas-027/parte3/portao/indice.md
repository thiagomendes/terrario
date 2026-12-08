# Spec 027, parte 3: as fotos do portão visual (8 dez)

Todas na placa de vídeo, com `E2E_MODO_TESTE=0`: sombra, brilho e resolução cheia. Foram tiradas depois do
último commit de jogo (9ec07d5f, a faixa sem árvore em volta do laço). Há uma pasta por tela:
`empe` (390 × 844), `deitado` (844 × 390) e `computador` (1280 × 720).

## trem/ (`e2e/trem-027.spec.ts`, `FOTOS_TREM`)

- `estacao-dia` e `estacao-noite`: o arco da estação com o trem parado, de quem chega da praça.
- `tunel-dia` e `tunel-noite`: o túnel do miolo do laço, com os fantasminhas nas janelinhas e a
  arruela clara em volta delas (M9).
- `laco-dia` e `laco-noite`: o laço inteiro de cima (M8). O enquadramento se ajusta sozinho até
  caberem fora dos controles, da barra, da bússola e do mapinha:
  - ela, dos pés à cabeça;
  - as duas pontas de cada vagão;
  - as duas bocas do túnel.
- `a-bordo-sentada-dia`, `a-bordo-chegando-no-tunel-dia`, `a-bordo-no-tunel-dia` e
  `a-bordo-no-tunel-noite`: pela câmera do jogo, sentada no trem.
  - As luzinhas das bocas agora ficam na beira de fora do arco.
  - As lanterninhas de dentro ficam do lado das janelas.
- `passando-noite`: o trem passando, de fora.

## voltas/ (`e2e/voltas-027.spec.ts`, `FOTOS_VOLTAS`)

- `quadro`: o quadro de missões com a n9 e a n10.
- `n9-arco-dia` e `n9-arco-noite`: de vassoura, por baixo do arco de lanternas.
- `n10-dica`: no túnel, a mãozinha no fantasminha da janelinha de dentro, só com ele à vista.
- `n10-tchau`: o fantasminha acena de volta.
- O `n10-tchau-de-fora` saiu: o M10 se resolveu com o G2.

## fantasias/ (`e2e/brinquedos-027.spec.ts`, `FOTOS_FANTASIAS`)

- A princesa, o fantasminha, o caipira, o astronauta e a bruxinha nos três passeios:
  `carrossel-*`, `balanco-*` e `trem-*`. O carrossel já vem com o morceguinho novo, depois do
  merge dos desenhos.
- No trem, a foto só sai com o corpo dela à vista até a cintura. Nas três telas, nenhum ponto do
  corpo ficou tapado (`corpo: []`).
- `trem-bruxinha-tunel`: a bruxinha entrando no túnel.

## brinquedos/ (`e2e/brinquedos-027.spec.ts`, `FOTOS_BRINQUEDOS`)

- `carrossel-*`, `balanco-*` e `os-dois-*`: de fora, de dia e de noite.
- `*-a-bordo-*`: pela câmera do jogo.
- `morceguinho-de-perto-dia` e `teia-de-perto-dia`: de perto.

## vassoura/ (`e2e/vassoura-027.spec.ts`, `FOTOS_VASSOURA`)

- `parada-*`, `andando-*` e `na-mao-dentro-noite`.
- `porta-vassouras-dia` e `porta-vassouras-noite`: de 3/4 (M7). A câmera é a melhor de 3
  candidatas, e a vassoura fica 60% ou mais à vista.

## contagem/ (`e2e/trem-027.spec.ts`, `CONTAGEM_TREM=-7,76,-141,-1.8207963267948966`)

Na mesma vista da T34, olhando o laço.

| Arquivo | Modo | Parado | Com o trem passando |
|---|---|---|---|
| `contagem-ramo.json` | modo de teste, como as contagens de antes | 390,7 mil triângulos e 86 desenhos | 443,3 mil triângulos e 99 desenhos (103 no máximo) |
| `contagem-ramo-desenho-cheio.json` | desenho cheio, com sombra; não comparável às de antes | 723 mil triângulos e 154 desenhos | 819 mil triângulos e 175 desenhos |

- No modo de teste, o teto é de 450 mil. No ramo dos desenhos, antes do merge, eram 432,4 mil.
- As malhas do trem foram de 200.952 para 206.424 triângulos, por causa da arruela das janelinhas.
- A folga até o teto ficou em 6,7 mil.

## A varredura inteira das réguas (`CARROSSEL_COMPLETO=1`, 8 dez, 7 min 48 s)

`tests/render/cordasBalanco.test.ts` e `tests/jogo/tremFolga.test.ts` passaram inteiros.

**Cordas do balanço** (7560 cabeças paradas):

| Medida | A menor folga | Onde |
|---|---|---|
| rosto | 0,165 | lanterneiro masculino, dançar 2,6 s |
| cabelo | 0,024 | lanterneiro feminino, cabelo 2, acenar 1,6 s |
| braços | 0,138 | ferreiro masculino, dançar 1,5 s |
| chapéu, parado | 0,042 | lanterneiro feminino, roqueira-palco |
| chapéu, com gesto | 0,024 | lanterneiro feminino, acenar 1,6 s |

- O pior caso é do boneco da régua (`MAIS_PERTO_DAS_CORDAS`).

**Folga do trem** (7770 aparências e 38 casos com 218 poses):

- O teto ficou a 0,636 (musgueira feminino, bruxinha da festa, pulo-estrela 1,1 s).
- A parede ficou a 0,243 (ferreiro masculino sem enfeite, dançar 2,5 s, com vassoura).
  - A régua dá 0,311 nesse caso, porque o quadro de 2,5 s fica entre os quadros-chave. A garantia
    é de mais de 0,1, e vale nos dois.
- O mais alto e o mais largo do catálogo parado são da régua.

## fecho/

São os vídeos antigos do carrossel e do balanço, de antes do merge. Não foram refeitos nesta rodada.
