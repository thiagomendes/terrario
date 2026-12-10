# Acabamentos da 027 parte 3 (lista 1a do backlog)

Fotos com `E2E_MODO_TESTE=0`, na placa, pelo `e2e/brinquedos-027.spec.ts` ("fotos dos acabamentos", `ACABAMENTOS_SO=<item>`). Telas: `empe` (390×844), `deitado` (844×390), `computador` (1280×720).

## O morceguinho de montar: um bicho só (acerto do dono, 9 dez)

- `antes/morcego/<tela>/`: o corpo de bolha, o pescoço de mangueira (de outro lilás, acinzentado) e as asas soltas.
- `opcoes/pescoco-fino|pescoco-grosso/`: a primeira prancha, do pescoço (fina e grossa), que o dono trocou pela de baixo.
- `prancha/opcao-a|opcao-b/`: a prancha do dono; ele escolheu a `B` (o peito gordinho sem pescoço, a cabeça baixa e as asas abertas como bracinhos).
- `depois/morcego/<tela>/`: a `B` acabada (sem os pezinhos escuros de baixo, a nuca sem emenda, a beira das orelhonas lisa), regravada depois do último ajuste.
- `depois-2/morcego/<tela>/` (os médios da revisão de 9 dez, mesmos nomes): cada morceguinho virado um tico para fora (a cabeça do de trás passa ao lado das costas de quem monta no da frente), a barriga creme como um peitinho de beira limpa, a sela redonda atrás das coxas (e não a bandeja), a bolinha do pulso da asa menor, a beira da orelhona sem degrau; no deitado, a `montada-perto` com o queixo livre da barra e a `de-perto` mais perto, longe dos botões.

| Foto | O que mostra |
|---|---|
| `de-perto-dia`, `de-perto-noite` | o morceguinho de três quartos pela frente |
| `de-lado-dia`, `de-lado-noite` | de lado, na altura dele: o tronco do rabinho à cabeça e o ombro da asa |
| `de-costas-dia`, `de-costas-noite` | de costas, de perto: a nuca, as orelhonas por trás e os ombros das asas |
| `carrossel-dia`, `carrossel-noite` | o carrossel inteiro |
| `montada-dia`, `montada-noite` | ela montada, de fora |
| `montada-perto-dia`, `montada-perto-noite` | ela montada, de perto e de três quartos pela frente (a câmera da foto): o rosto dela, as mãos no guidão e a cabeça do morceguinho dela |
| `montada-a-bordo-dia`, `montada-a-bordo-noite` | ela montada, pela câmera do jogo (de trás, o corpo dela tapa o morceguinho: por isso a `montada-perto`) |

## A abóbora gigante (item 1)

- `antes/abobora/<tela>/` e `depois/abobora/<tela>/`.

| Foto | O que mostra |
|---|---|
| `de-frente-dia`, `de-frente-noite` | de frente, de onde quem nasce a vê |
| `de-lado-dia`, `de-lado-noite` | a três quartos |
| `balanco-noite` | ela no balanço de noite, de fora, com a abóbora atrás |
| `balanco-a-bordo-noite` | ela no balanço de noite, pela câmera do jogo |

## A gola do vampiro e as capas, andando (acerto do dono, 9 dez)

- `antes/gola/` e `depois/gola/`, em `pc` (1280×720) e `empe` (390×844); suíte `e2e/fantasias-027.spec.ts`, teste "a gola andando" (`GOLA_ANDANDO=1`, `GOLA_TELAS`, `GOLA_PASTA`).
- Nome: `<quem>-<tomada>-<quadro>-<tela>.jpg`. Os bonecos andam de verdade pela praça, e a câmera vai junto; os quadros 1 a 5 são uma rajada no meio do passo.

| Quem | O que mostra |
|---|---|
| `vampirinha-andando` | a vampirinha andando (gola alta) |
| `vampirinho-correndo` | o vampirinho correndo (a passada larga, onde a pala subia na nuca) |
| `heroi-correndo` | o herói do relâmpago correndo (a golinha da capa) |

| Tomada | Câmera |
|---|---|
| `lado` | de lado |
| `tres-quartos` | três quartos pela frente |
| `costas` | três quartos por trás |

### Depois da revisão de 9 dez (`depois-2/`)

- `depois-2/gola/`: a gola alta em V atrás (baixa na nuca, alta dos lados) e com uma beira em rolinho, que dá espessura de lado; mesmos nomes de cima.
- `depois-2/gola/jogo-vampirinha-andando-<n>-<tela>.jpg`: a vampirinha andando pela câmera do jogo de verdade, de costas, com a interface (`GOLA_JOGO=1`, teste "a gola pela câmera do jogo, andando").
- `depois-2/capas/` (`GOLA_QUEM=capas`), as três capas que faltavam, andando, nas mesmas tomadas e telas:

| Quem | O que mostra |
|---|---|
| `capa-estrelas-andando` | a capa de estrelas da lojinha (premium nas costas) |
| `bruxinha-andando` | a capa curta da bruxinha da festa |
| `principe-andando` | a capa curta da realeza (só o príncipe a usa; a princesa não tem capa) |

## A lista 1a do backlog (item 4, 9 dez): `item4/`

- `item4/capa-curta/` (`GOLA_QUEM=capas`, mesmos nomes de `depois-2/capas/`): a capa curta da bruxinha e do príncipe, que de costas parecia babador, agora abre dos ombros até a barra, mais larga que as costas, com três pontas redondas na barra.
- `item4/trem/<tela>/` (`e2e/trem-027.spec.ts`, `FOTOS_TREM`, `TREM_PASTA`): as fotos do trem regravadas; a que mudou é `laco-dia` e `laco-noite`, o laço mais baixo e de mais longe (de noite, o céu roxo aparece em cima e o ar não clareia o chão), com ela a 30 px dos controles.
- `item4/vampirinha/<tela>/` (`ACABAMENTOS_SO=vampirinha`): a vampirinha montada no carrossel, de três quartos por trás (`montada-tres-quartos-costas-dia|noite`: a gola alta e a orelhona do morceguinho de trás) e pela câmera do jogo (`montada-a-bordo-dia|noite`).
- `item4/morcego/<tela>/`: o morceguinho regravado; a que mudou é `montada-a-bordo` deitado e no computador, a câmera montada mais perto na tela deitada.
- `item4/brinquedos/empe/` (`FOTOS_BRINQUEDOS=empe`, `BRINQUEDOS_PASTA`): as fotos dos brinquedos em pé; a que mudou é `os-dois-dia|noite`, de mais longe e olhando mais para baixo, os dois entre o mapinha e os botões.

## A gola montada (revisão do item 4, 9 dez): `gola-montada/`

A gola da vampirinha, montada no carrossel, passava do alto da cabeça e as pontas pareciam chifres. Agora ela vai até a altura dos olhos, baixa em toda a volta de trás, e a frente de cada lado é redonda; o alto dela fica pelo menos 4 cm abaixo do alto da cabeça em 419 poses (andando, correndo, gestos, carrossel, trem, balanço e vassoura; `golaAcompanhaCorpo.test.ts`).

- `gola-montada/vampirinha/<tela>/` (`ACABAMENTOS_SO=vampirinha`, `ACABAMENTOS_PASTA=capturas-027/acabamentos/gola-montada`): montada, de três quartos por trás (`montada-tres-quartos-costas-dia|noite`) e pela câmera do jogo (`montada-a-bordo-dia|noite`), nas três telas.
- `gola-montada/andando/` (`GOLA_ANDANDO=1`, `GOLA_PASTA`): as rajadas de 5 quadros andando e correndo (`<quem>-<costas|lado|tres-quartos>-<n>-<empe|pc>`): a vampirinha, o vampirinho e o herói.
- `gola-montada/jogo/` (`GOLA_ANDANDO=1 GOLA_JOGO=1`): a vampirinha andando, pela câmera do jogo (`jogo-vampirinha-andando-<n>-<empe|pc>`).
