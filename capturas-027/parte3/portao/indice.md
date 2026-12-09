# Spec 027, parte 3: as fotos do portão visual (8 e 9 dez)

## 4ª rodada (9 dez, manhã): os ajustes da 3ª revisão

Todas na placa, com `E2E_MODO_TESTE=0`, nas três telas, de dia e de noite, depois do último commit
de jogo (o pescoço em curva). As fotos agora vigiam os olhos e saem de novo se ela piscou
(`e2e/sem-piscar.ts`).

| Apontamento | O que mudou | Fotos |
|---|---|---|
| 0. a janela do túnel da n10 | no núcleo, `JANELA_TUNEL` vai 10,5 blocos depois da saída (pela distância no trilho); o fantasminha da saída vai junto do vagão dela e a câmera chega mais perto na passagem (3,4; deitado 3,0, para a lente ficar a 0,4 das costelas do teto, e não a 0,23). Parado o trecho dele, ele sai voando para dentro do laço e para cima, e não volta mais pelo trilho na frente da câmera (a conferência pegou ele tapando a criança). A carinha grande com a mãozinha fica à vista 4,7 a 5,1 s em pé, 4 s deitado e 5,8 s no computador (era 1,1, 0,75 e 2 s) | `voltas/*/n10-dica`, `n10-tchau`, `n10-carinha.json` |
| 1. o varão no pescoço | a cabeça do morceguinho mais alta, e o pescoço sai baixinho do peito e sobe em curva até ela, como o de um cavalinho de carrossel; o varão passa no meio do pescoço | `brinquedos/*/morceguinho-de-perto-dia`, `carrossel-*`, `../desenhos/computador/morcego-*` |
| 2. o montado em pé no carrossel | a câmera montada em pé mais inclinada (`INCLINA_EM_PE_NO_CARROSSEL`): ela em cima do morceguinho dela | `brinquedos/empe/carrossel-a-bordo-*` |
| 3. a asa na carinha do vizinho | a régua mede a carinha do morceguinho de trás: a asa de quem vai na frente passa a 0,116 dela | `brinquedos/*/carrossel-*` |
| 4. a capa na vassoura | cada capa levanta pelo comprimento dela (`levantaCapaNaVassoura`): a curta da bruxinha 0,2 (cai), a de vampiro 0,76 e a de estrelas 0,9 | `vassoura/*/parada-*`, `andando-*`, `../desenhos/*/vassoura-*` |
| 5. o selo do ícone da n9 | a vassoura sobe para o canto de cima, toda fora do selo; o arco pequeno atrás dela saiu (o selo já é o arco) | `voltas/*/quadro` |
| 6. a costura do capuz | regravado de costas, em pé, no computador e de noite: o alto do capuz sai liso. A linha escura que fica é a sombra da beira do capuz no lençol, embaixo, e não no alto | `../desenhos/*/fantasminha-*-de-costas-dia` |
| 7. os quadradinhos amarelos debaixo das abóboras | era o lampião contado como cubo na malha do chão: o chão em volta ganhava a sombra de canto e o de baixo não, e de noite ficava um quadrado aceso. Agora a luz em volta dele é lisa | `trem/*/laco-noite` |
| 8. piscada e fotos sem o assunto | a foto vigia os olhos; os dois brinquedos em pé de mais longe e do alto; a teia de frente, sem o pé do pórtico; a locomotiva no meio de `passando-noite`; no carrossel de fantasia, a cabeça do morceguinho dela tem que estar na foto, longe da beira | `trem/empe/a-bordo-sentada-dia`, `brinquedos/deitado/balanco-a-bordo-noite`, `trem/computador/passando-noite`, `brinquedos/empe/os-dois-*`, `fantasias/*/carrossel-*`, `brinquedos/computador/teia-de-perto-dia` |
| 9. o carrossel de noite | o chão em oito gomos de dois lilases; o chão, as bolinhas laranja e o babado vão no plástico que as lâmpadas da beira alumiam (escurecem pouco de noite) | `brinquedos/*/carrossel-noite`, `carrossel-a-bordo-noite` |

O pescoço do morceguinho saiu, por último, num tubo liso de 12 anéis pela curva (com uma bolinha
de 10 gomos em cada junta, o laço com o trem passando foi a 456 mil triângulos). As fotos do
carrossel e de `../desenhos/*/morcego-*` são depois disso.

**Contagem** (modo de teste `{"escala":2.5,"leve":true,"desenhoMs":1000}`, vista da T34, em
`contagem/`): os brinquedos 79 mil triângulos em 15 malhas (eram 67,6 mil na T36); o laço parado
390 mil e 84 desenhos; com o trem passando 433,5 mil e 99 desenhos no máximo (teto 450 mil, folga
de 16,5 mil; era 431,5 mil em 8 dez). Teste novo: os brinquedos abaixo de 80 mil.

**Depois da 3ª revisão (9 dez, fim da manhã):** a mãozinha some com o tchau aceito (as três
`voltas/*/n10-tchau` sem ela, conferido no e2e); no computador a carinha tem que chegar a 50 px
para a mãozinha (no celular, 40), e o dedo encosta por baixo do lençol, fora do corpo
(`voltas/computador/n10-dica`); o ícone da n9 é a vassoura em diagonal com a palha aberta
(`voltas/*/quadro`); as fotos `fantasias/*/carrossel-*` refeitas com o pescoço liso.

**Fica fraco:** a orelha do morceguinho de lado continua uma placa (engrossar custa uns 2 mil
triângulos e os brinquedos já estão a 79 de 80 mil); a linha escura embaixo do capuz do fantasminha é a sombra da beira dele (6); de
perto, a junta do pescoço com a bolinha do peito faz uma faixa um pouco mais escura. A contagem
foi antes do tubo liso (o tubo soma 0,4 mil nos brinquedos: o laço passando fica em uns 434 mil).

## 3ª rodada (8 dez, noite)

Regravadas depois do commit 523a8fd6, na placa, com `E2E_MODO_TESTE=0`:
- `voltas/*`: a n9 (o desenho da vassoura no `quadro`) e a n10. Na n10, a mãozinha só aparece com
  a carinha de 40 px de largura ou mais (de uma bochecha à outra). A largura ficou assim, na dica e
  no tchau: 40 e 57 px em pé, 41 e 87 px deitado, 41 e 57 px no computador (`n10-carinha.json`).
- `trem/*`: os halos apagam perto da lente (a mancha rosa e a placa bege), os fantasminhas das
  janelas cabem na moldura e as luzinhas das bocas têm bocal.
- As outras pastas ainda são da 2ª rodada (abaixo).

## 2ª rodada (8 dez, noite): o que mudou e onde ver

Todas na placa, com `E2E_MODO_TESTE=0`.
- As de `vassoura/` e as de `../desenhos/computador/vassoura-*` saíram depois do commit 71d7f401 (a capa na vassoura).
- As outras saíram depois do commit af0062d1. O 71d7f401 só mexe na capa montada na vassoura.

| Apontamento | O que mudou | Fotos |
|---|---|---|
| 1. n10: a carinha à vista e a mão do lado | o fantasminha da saída mais alto e virado para o trem; a câmera vira um tico para ele | `voltas/*/n10-dica`, `n10-tchau` e `n10-carinha.json` (a área da carinha e a mão em cima dela, em px²) |
| 2. o lençol de noite | o pano pega o luar (`LUAR_DO_LENCOL`) | `luar/<tela>/` e `medidas.json` (o lençol contra o macacão branco do astronauta, de dia e de noite, de frente e de costas) |
| 3. as janelinhas do túnel | os dois fantasminhas olham para fora; nenhuma janela vazia | `trem/*/tunel-*`, `a-bordo-no-tunel-*` |
| 4. `morcego-princesa-montada-dia` | era a câmera da foto (dentro de um varão), e não a do jogo: a foto só sai com a lente livre e sem piscada | `../desenhos/computador/morcego-*` |
| 5. carrossel com a cabeça cortada | era a câmera da foto. Agora de três quartos, pelo lado de fora e baixa; só sai com a cabeça, o pé, o morceguinho e a sela na tela | `fantasias/*/carrossel-*` |
| 6. porta-vassouras tapado pela nuca | a câmera da foto, de lado; nenhum raio da lente até ele bate em nada | `vassoura/*/porta-vassouras-*` |
| 7. a capa dura | quatro dobras em leque no lugar do forro dourado liso; na vassoura ela voa menos e cai | `../desenhos/computador/vassoura-bruxinha-de-costas-dia`, `vassoura/*/parada-*`, `fantasias/computador/trem-bruxinha-tunel` |
| 8. o retângulo claro na abóbora | era o contorno da mira em volta da abóbora no caminho dela, visto da câmera solta. Sai das fotos de câmera solta, como nas dos moradores; no jogo, fica | `vassoura/computador/andando-noite` |
| 9. o túnel sem teto visto de cima | as costelas roxas do teto, com as lanterninhas nelas | `trem/*/a-bordo-no-tunel-*`, `tunel-*` |
| 10. a barra tapando o carrossel deitado | na tela deitada a vista montada baixa mais 0,1 da distância (`VISTA_DEITADA_NO_CARROSSEL`): ela e o morceguinho sobem na tela, e a câmera fica mais longe do babado | `brinquedos/deitado/carrossel-a-bordo-*` |

Detalhes:
- **Ícones** (`voltas/*/quadro`):
  - a vassoura da n9 ocupa três quartos do cartão;
  - o resultado da n10 é a parede de tábuas com as duas janelinhas redondas, com um fantasminha em cada.
- **Carrossel** (`brinquedos/*`):
  - o toldo ganhou um forro lilás por baixo;
  - de noite, os gomos creme do babado escurecem menos.
- **Sela do morceguinho:** uma cinta creme em volta do corpo, no lugar da beirada creme (`brinquedos/empe/morceguinho-de-perto-dia`).
- **Lanternas da n9 apagadas:** vidro lilás claro, com a velinha apagada em cada face.
- **Capuz do fantasminha:** sem a costura de costas (`../desenhos/computador/fantasminha-*-de-costas-dia`).
- **A princesa piscando:** as fotos de perto esperam a piscada acabar.
- **A corda do balanço no chapéu:** a corda passa atrás da aba, sem encostar. A régua dá 0,042 de folga no pior chapéu parado. Não mexi.

Contagem (`contagem/`), na mesma vista de antes:

| Arquivo | Modo | Parado | Com o trem passando |
|---|---|---|---|
| `contagem-ramo.json` | modo de teste | 362,0 mil triângulos e 82 desenhos | 434,7 mil triângulos e 95 desenhos (99 no máximo) |
| `contagem-ramo-desenho-cheio.json` | desenho cheio | 730,2 mil e 156 desenhos | 830,8 mil e 178 desenhos |
| `contagem-brinquedos.json` | modo de teste, na vista da T35 | 324,2 mil e 94 desenhos | até 325,7 mil e 79 desenhos |

- **Trem:** as malhas foram de 206.424 para 200.680 triângulos. Saiu um fantasminha e entraram as costelas.
- **Brinquedos:** foram de 14 para 15 malhas, com o babado à parte. Os triângulos foram de 61.500 para 74.560, com a cinta da sela e o forro do toldo.
- **Teto:** o do modo de teste é de 450 mil, e a folga ficou em 15,3 mil.

## 1ª rodada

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
