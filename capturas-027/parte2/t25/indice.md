# T25 da 027, parte 2 (por dentro): as fotos

O esboço roda no mundo de verdade da Noite das Fantasias, só com `?esboco=027b`
(`src/esboco/fantasiasDentro.ts`). Ele mobilia as três casas da parte 1 por dentro. As paredes
da parte 1 são protegidas, e por isso o esboço não abre nem troca parede. Ele só:
- põe o forro onde não havia teto;
- tapa as frestas do alto da parede;
- acende os lampiões de abóbora nos cantos;
- e põe as peças na frente das paredes (o papel, a meia-parede, as cortinas e a vista da janela).

As fotos saem de `e2e/esboco-027b.spec.ts`, com `FOTOS_027B=empe,pc,prancha`.

- `00-prancha.jpg`: a prancha, com tudo junto e as versões com legenda (a recomendada primeiro).
- `empe/`: celular em pé, 390 × 844.
- `computador/`: 1280 × 720.

Em cada pasta, por lugar (`vovo`, `loja`, `castelo`):

| Foto | O que é |
|---|---|
| `<lugar>-fora-dia` / `-noite` | a fachada da parte 1, com a criança na porta (a escala da porta) |
| `<lugar>-dentro-dia` / `-noite` | a sala inteira, vista da porta |
| `vovo-dentro-sofa-*` | perto do sofá: o Tufinho, o relógio de lua e a mesinha do chá |
| `loja-dentro-espelho-*` | o espelho mágico, com a criança no pedestal |
| `castelo-dentro-quadros-*` | os retratos dos moradores e o órgão |
| `<lugar>-versao-a/b/c` | as 3 versões; a `a` é a recomendada |
| `castelo-torre-escorregador` | o escorregador em espiral por fora da torre |
| `castelo-torre-escada` | a escada em caracol (uma amostra no gramado, ver "Fraco") |
| `custo-<lugar>.json` | as medidas da sala e o custo |

## As versões (a recomendada primeiro)

**Casa da Vovó:**
- a: papel lilás de luas e estrelinhas, sofá roxo de estrelinhas douradas;
- b: papel verde-musgo claro, sofá verde-oliva de luas laranja;
- c: papel pêssego de luas roxas, sofá laranja de bolinhas roxas.

**Loja:**
- a: papel creme de listras lilás, espelho em arco com a lua;
- b: papel lilás de listras creme, espelho oval;
- c: papel musgo de listras laranja, espelho retangular.

**Castelinho:**
- a: papel roxo de losangos dourados, canos roxos e dourados, quadros ovais;
- b: papel musgo, canos verde-oliva e laranja;
- c: papel madeira, canos dourados e roxos, quadros retangulares.

## As medidas (em blocos; a criança tem uns 1,4)

| Lugar | Por dentro | Pé-direito | Porta |
|---|---|---|---|
| Casa da Vovó | 9 × 5 | 4 (o forro novo) | 3 × 3 |
| Loja | 13 × 13 | 5 (o forro novo) | 3 × 3 |
| Castelinho | 11 × 12 | 5 (o teto da parte 1) | 3 × 3 |

As câmeras das fotos ficam dentro das salas e nunca atravessam parede. A câmera do jogo dentro
de casa é da T26.

## O custo (o que o esboço soma)

A medida é na placa, no computador, com a sala à vista.

| Lugar | Malhas (cerca de 1 chamada cada) | Triângulos | Chamadas da cena inteira |
|---|---|---|---|
| Casa da Vovó | 7 | 44.736 | 262 (no celular em pé, 219) |
| Loja | 3 | 43.532 | 242 (200) |
| Castelinho | 9 | 25.512 | 194 (158) |

Nas malhas entram as peças juntas, a luz, o papel, a vista da janela, o Tufinho e os 4 retratos.
Os triângulos vêm sobretudo dos tijolinhos da lareira e das peças redondas. Na T26, dá para
cortar um terço sem perder a cara.

## O que cada peça reaproveita e o que é novo

**Reaproveitado da 039 e da parte 1:**
- **Sofá da Vovó:** é o modelo do sofá da 039, recolorido pela cor do vértice, mais a estampa
  por cima. O sentar fica igual ao da 039.
- **Tufinho:** é o gatinho da parte 1 (`desenhoTufinho` e `montar`, de `render/baile/bichos.ts`).
- **Retratos dos moradores:** são os bonecos de verdade, pelo `fotografarBoneco`. As molduras
  são novas.
- **Provador e espelho mágico:** a troca de roupa é a do guarda-roupa da 039, que abre a escolha
  de fantasia; o desenho é novo. O espelho só mostra (não é reflexo de verdade).
- **Araras e cabides:** o pegar e o vestir são os do guarda-roupa da 039; as peças são novas.
- **Lampiões:** é o bloco de lampião de abóbora da parte 1.
- **Escorregador e escada:** novos. O deslizar e o subir são da T28.

**Novo, só deste mundo:**
- da Vovó: a lareira de tijolinho com cornija e fogo de brinquedo, o caldeirão de suco
  borbulhando, as prateleiras de potinhos, o relógio de lua, a vassoura com chapéu, a mesinha
  do chá e a abóbora pendurada;
- da Loja: a estante de chapéus, a parede de chapéus, as máscaras de bichinho (gato, morcego,
  coruja e sapo) e os lençóis de fantasminha;
- do Castelinho: o órgão de canos, o lustre de velas, a passadeira de estrelas e as molduras;
- de todas as salas: o acabamento (papel de parede com desenho miúdo, meia-parede com friso,
  assoalho de outro tom, forro com vigas, moldura no alto da parede, cortinas e a vista da festa
  pintada no vidro).

## Fraco

- **A escada em caracol** não se vê por dentro da torre, que tem 3 × 3 e cujo vão para a sala não
  abre no esboço (a parede da parte 1 é protegida). A foto é de uma amostra no gramado, ao lado
  da torre. Os degraus ainda parecem soltos; o vão e a escada de verdade ficam para a T28.
- **Dois Tufinhos:** o da varanda (parte 1) e o do sofá. Recomendo que, na parte 2, ele mude para
  o sofá.
- **O forro do castelinho** fica bem escuro de noite. A sala não fica escura, mas o teto quase
  some.
- **O espelho** é uma superfície lilás lisa, sem reflexo.
