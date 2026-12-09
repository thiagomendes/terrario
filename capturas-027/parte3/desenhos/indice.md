# Spec 027, parte 3: as alternativas A no jogo (8 dez 2026)

O morceguinho de orelhonas e asas de dedos, a vassoura montada baixa e o capuz de fantasminha sem
aba, com a carinha no alto, agora no desenho normal do jogo. Fotos sem o modo de teste
(`E2E_MODO_TESTE=0`), tiradas na placa com `e2e/desenhos-027p3.spec.ts` (`FOTOS_027P3=empe,deitado,pc`)
e `e2e/bichos-027.spec.ts` (`BICHOS_027=1`).

Pastas: `empe/` (celular em pé, 390×844), `deitado/` (844×390), `computador/` (1280×720) e `bicho/`.
Os mesmos nomes nas três telas.

## O morceguinho do carrossel

Duas fantasias: o fantasminha e a princesa (realeza no corpo feminino, a saia mais larga, o pior caso
da asa).

Segunda rodada (portão do orquestrador, 8 dez): a asa é dobrada no pulso. O braço sai da barriga
por baixo da barra da saia, e a mão da asa sobe aberta para o lado e para cima. O morceguinho subiu
no varão (o assento de 0,75 para 0,9; o sobe e desce de 0,3 para 0,15; o alto de cima é o mesmo).

Terceira rodada (8 dez, à tarde): a mão da asa sobe um pouco menos (a dobra de 1,1 para 1 rad). Mais
em pé, a ponta do dedo de cima encostava no passarinho do ombro e a barra de trás, nas asas de
borboleta (a varredura inteira achou, depois do acerto da asa contra os vizinhos). As fotos do
morceguinho foram tiradas de novo depois dessa mudança.

- `morcego-<fantasia>-montada-dia` / `-noite`: de 3/4 pela frente, parada no carrossel.
- `morcego-<fantasia>-de-lado-dia`, `-de-costas-dia`: as pernas abertas (`pernasAbre` 0,3) e as
  asas levantadas.
- `morcego-<fantasia>-de-frente-dia`: de frente, de fora da roda.
- `morcego-<fantasia>-a-bordo-dia` / `-noite`: pela câmera do jogo, girando.
- `morcego-carrossel-dia` / `-noite`: o carrossel inteiro, com os morceguinhos vazios.

### As medidas (M1, o varão e os vizinhos)

`tests/render/morceguinhoMontado.test.ts` e `tests/render/varaoCarrossel.test.ts`, com a régua do
Vitest (escrita no começo de cada um e em `tests/render/posesDoCarrossel.ts`): uns 22 s e 27 s. A
varredura inteira, rodada uma vez à parte com `CARROSSEL_COMPLETO=1` (8 dez, 4 min 35 s; antes
levava mais de uma hora), deu as mesmas medidas da régua:

| medida | o pior | quem |
|---|---|---|
| pernas contra o corpo do morceguinho (só encosta até 3 cm) | entra 2,5 cm | tecela, corpo feminino, tênis cometa, no fundo do respirar |
| asas contra quem monta (nada encosta) | 1,6 cm de folga | lanterneiro, corpo feminino, asas de borboleta |
| asas contra os braços e a cabeça, nos gestos | mais de 12 cm | todos |
| asas contra os morceguinhos da frente e de trás | 16,3 cm | a cabeça do de trás |
| varão e haste do guidão (nada encosta) | 0,4 cm | o capacete de astronauta |
| a barra da saia na cabeça do morceguinho (até 6 cm) | fora, a 8,8 cm | a princesa das flores |

## A vassoura

A bruxinha (corpo feminino) e o fantasminha (corpo masculino).

- `vassoura-<fantasia>-parada-dia` / `-noite`: de 3/4 pela frente.
- `vassoura-<fantasia>-de-lado-dia`, `-de-costas-dia`, `-de-perto-dia`.
- `vassoura-<fantasia>-jogo-andando-dia` / `-noite`: pela câmera do jogo, andando.
- `porta-vassouras-dia` / `-noite`: o porta-vassouras da varanda da Vovó com a vassoura nova.

## O fantasminha (capuz A)

Menina e menino.

- `fantasminha-<quem>-frente-dia` / `-noite`, `-de-perto-dia`, `-de-lado-dia`, `-de-costas-dia`,
  `-de-longe-dia`.
- `fantasminha-<quem>-jogo-noite`: pela câmera do jogo, de noite.

## O bicho morceguinho (`bicho/`)

O morceguinho que voa no mundo, com a mesma orelhona (o losango de pontas redondas) e a asa de
dedos do de montar, no computador, de entardecer e de noite, junto dos outros bichos da Noite das
Fantasias (`coelho-*` é a foto com ele de perto).

## A contagem (`contagem-t34/`)

As chamadas de desenho e os triângulos olhando o laço do trem, com o trem passando (o teto é 450 mil
triângulos), no mesmo lugar e no mesmo modo da contagem anterior (`t37/contagem-t34`, o modo leve da
042, sem sombra):

| | antes (t37) | 1ª rodada (asa baixa) | agora (asa dobrada) |
|---|---|---|---|
| triângulos, trem passando | 431.507 | 446.309 | 432.386 |
| chamadas de desenho (média / maior) | 94 / 98 | 100 / 104 | 95 / 100 |
| triângulos, parado | 366.484 | 376.123 | 391.037 |

A contagem tira só 3 quadros em 3 segundos (o modo leve desenha um por segundo), e o que entra na
vista muda com o giro do carrossel e o trem: o parado e o passando variam uns 15 mil de uma rodada
para outra. `contagem-ramo.json` é a de agora.
