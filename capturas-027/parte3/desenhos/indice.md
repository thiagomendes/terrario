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

- `morcego-<fantasia>-montada-dia` / `-noite`: de 3/4 pela frente, parada no carrossel.
- `morcego-<fantasia>-de-lado-dia`, `-de-costas-dia`, `-de-frente-dia`: as pernas abertas
  (`pernasAbre` 0,3), a asa baixa por baixo da barra da saia.
- `morcego-<fantasia>-a-bordo-dia` / `-noite`: pela câmera do jogo, girando.
- `morcego-carrossel-dia` / `-noite`: o carrossel inteiro, com os morceguinhos vazios.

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

| | antes (t37) | agora |
|---|---|---|
| triângulos, trem passando | 431.507 | 446.309 |
| chamadas de desenho (média / maior) | 94 / 98 | 100 / 104 |
| triângulos, parado | 366.484 | 376.123 |

`contagem-ramo.json` é essa. `contagem-ramo-completo.json` é a mesma conta na placa com sombra e brilho
(cada malha desenha também a sombra: 814 mil triângulos e 173 chamadas), só para referência; ela não se
compara com o teto.
