# 027 parte 3: as alternativas para o dono escolher (8 dez 2026)

O portão visual de 8 dez achou três peças com a cara errada. Aqui estão 2 ou 3 jeitos de cada uma, todos
no jogo de verdade (Noite das Fantasias), com a criança montada ou vestida, de dia e de noite, no celular
em pé (390×844). A recomendada vem primeiro.

- **Esboço:** `src/esboco/passeiosAlternativas.ts`. Abre com
  `?esboco=027alt&morcego=A&vassoura=A&fantasminha=A`, e `hoje` mostra o desenho de agora. O jogo normal
  não muda.
- **Fotos:** `e2e/esboco-027alt.spec.ts`, com `E2E_MODO_TESTE=0`, `FOTOS_027ALT=empe` e
  `ALT_SO=morcego,vassoura,fantasminha` para tirar só algumas peças.
- **Pranchas:** uma linha por versão e uma coluna por foto, em `prancha-morcego.jpg`,
  `prancha-vassoura.jpg` e `prancha-fantasminha.jpg`.
- **Triângulos:** `triangulos.json`. O mundo com o trem passando tem 431,5 mil, e o teto é 450 mil.

## M2, o morceguinho do carrossel (`morcego/`)

Hoje parece um gatinho roxo de orelha rosa, a asa parece uma pá com uma vareta, e a boca de bolinhas
parece costurada.

| Versão | Em uma linha | Melhor foto | Triângulos (um morcego; o carrossel tem 8) |
|---|---|---|---|
| **A (recomendada)** | Orelhonas largas abrindo para o lado, os olhos dos bonecos do jogo, um focinho clarinho, o sorriso aberto com a linguinha e as asas de membrana com três dedos e a beira recortada entre as pontas. | `morcego/A-de-perto-dia.jpg`, `morcego/A-carrossel-dia.jpg` | 5.960 (hoje 6.164; nos 8, 1,6 mil a menos) |
| B | De bloquinhos: a cabeça de cubo arredondado, como a dos bonecos, e as orelhas e as asas em degraus. | `morcego/B-carrossel-dia.jpg` | 4.392 (nos 8, 14,2 mil a menos) |
| C | A `A` com as asas levantadas em V: de lado e de longe, a silhueta já é de morcego. | `morcego/C-carrossel-dia.jpg` | 5.960 (nos 8, 1,6 mil a menos) |

**As fotos de cada versão:**
- `montada-dia` e `montada-noite`: a criança no lugar 1, de 3/4 pela frente;
- `de-lado-dia`;
- `de-perto-dia`: a carinha;
- `carrossel-dia`: o carrossel inteiro;
- `a-bordo-dia`: pela câmera do jogo.

## M4, a vassoura (`vassoura/`)

Hoje a criança vai em pé numa tábua, com o cabo em pé, e parece um patinete.

| Versão | Em uma linha | Melhor foto | Triângulos (só a vassoura) |
|---|---|---|---|
| **A (recomendada)** | Montada, voando baixinho: o cabo comprido passa deitado debaixo dela e entorta para cima na frente, até as mãos; a palha é cheia, com duas amarras roxas e um lacinho laranja. | `vassoura/A-parada-dia.jpg`, `vassoura/A-de-lado-dia.jpg` | 5.440 (hoje 7.876) |
| B | O cavalinho de vassoura, a pé: a criança anda com o cabo entre as pernas e a palha arrastando atrás, como brinca de verdade. | `vassoura/B-de-lado-dia.jpg` | 3.704 |
| C | Montada como a `A`, com uma selinha roxa e as pernas para trás, a pose de voo. | `vassoura/C-de-lado-dia.jpg` | 5.656 |

**As fotos de cada versão:**
- `parada-dia` e `parada-noite`: de 3/4 pela frente;
- `de-lado-dia`: um tico pela frente, porque bem de lado o cabelo tapa o rosto;
- `de-perto-dia`: as mãos no cabo;
- `jogo-andando-dia`: andando, pela câmera do jogo, de costas, como a criança vê.

## M5, o fantasminha (`fantasminha/`)

Hoje o aro em volta do rosto parece o capacete do astronauta visto de frente.

| Versão | Em uma linha | Melhor foto | Triângulos (o boneco inteiro, vestido) |
|---|---|---|---|
| **A (recomendada)** | O capuz sem o aro: a beira faz ondinhas de pano na testa, o queixo fica livre, e a carinha de fantasma (olhos, bochechas e a boquinha em "o") vai no alto do capuz. | `fantasminha/A-frente-dia.jpg`, `fantasminha/A-de-longe-dia.jpg` | 22.296 (hoje 19.448: 2,8 mil a mais por criança vestida) |
| B | A touquinha de pano: cobre o alto e a nuca, com a beira em ondinhas, e a carinha de fantasma vai no peito do lençol. | `fantasminha/B-frente-dia.jpg`, `fantasminha/B-de-longe-dia.jpg` | 23.292 (3,8 mil a mais por criança vestida) |

**As fotos de cada versão:**
- `frente-dia` e `frente-noite`;
- `de-perto-dia`: o rosto;
- `de-lado-dia`;
- `de-costas-dia`;
- `de-longe-dia`: de 3/4, para ver se lê como fantasminha de longe.

## A conta do mundo

Com as três recomendadas e uma criança de fantasminha na vassoura:
- o morcego: 1,6 mil a menos;
- a vassoura: 2,4 mil a menos;
- o lençol: 2,8 mil a mais.

O mundo fica em uns 430 mil, abaixo dos 431,5 mil de hoje. Mesmo com quatro crianças de fantasminha, ele
fica abaixo do teto de 450 mil.

## O que ficou fraco

- **Morcego A e C, bem de perto e de frente:** ainda têm um tico de raposinha, por causa da orelha grande
  e da bochecha. De longe e no carrossel, a asa de membrana já diz "morcego".
- **Morcego B:** é a mais fraca. As orelhas em degraus parecem pilhas de bloquinhos, e a asa em degraus
  parece um ancinho.
- **Fantasminha B, de costas:** a beira da touquinha faz uma volta inteira e lembra de novo um capacete.
- **Algumas fotos de frente:** o baú com "?" da missão aparece no alto da tela, por cima da carinha do
  capuz da `A`. É a interface do jogo, não da peça.
- **Fotos de lado da vassoura:** a abóbora gigante da praça enche o fundo.
- **Fora destas alternativas:**
  - o morceguinho bicho do mundo (`criaturas.ts`) tem a mesma orelha de gato de hoje;
  - o porta-vassouras e a vassoura na mão não foram redesenhados.
