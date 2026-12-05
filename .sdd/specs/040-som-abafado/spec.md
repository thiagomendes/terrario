---
id: 040-som-abafado
title: 'O som de dentro de casa: o som de fora fica abafado e mais baixo'
status: APPROVED
base_branch: main
created_at: 2026-12-05T12:00:00Z
---
## Contexto
O dono, em 28 nov 2026 (backlog, item 5a), liberado em 5 dez:
- dentro de casa, o som de fora (a chuva, a música e o burburinho da festa, os bichos, o vento) fica **abafado e mais baixo**, e **com a porta fechada abafa mais**;
- vale **em todos os mundos**: nas casas prontas (Casa anos 80, Casa da Vovó, Loja, Castelinho e as outras) e nas **casas que a criança constrói** (teto em cima e paredes em volta);
- **o som de dentro continua normal** (a lareira, a TV, o som da 039);
- a passagem leva **uns 0,5 s, sem corte seco**, e **de dentro ainda dá para ouvir que chove**, baixinho;
- a parte 2 da 027 já traz o `dentroDoBaile`, que esta spec generaliza.

Não há máquina com placa (dono, 5 dez): tudo o que se mede aqui se confere pelo Vitest e por um e2e curto que roda bem na nuvem. O que só se confere ouvindo fica na lista "O que conferir jogando".

## O que existia
- **O motor de som** (`src/audio/motor.ts`): quatro grupos (`efeitos`, `passos`, `ambiente`, `vozes`), cada um um ganho que vai ao mestre; do mestre, um passa-baixa e o compressor.
  - O `definirAbafado` (debaixo d'água, `cena.ts:2116`) fecha esse passa-baixa do mestre em 600 Hz, **de uma vez e para tudo** (até a interface e os passos da criança). Não serve para esta spec: abafaria o som de dentro e não tem rampa.
- **O grupo `ambiente` não é só de fora:** nele vão a natureza e a trilha (`iniciarAmbiente`, `sons.ts`), mas também os laços da TV e do disco da Casa anos 80 (`somCasa.ts:710`), a musiquinha do aparelho de som da 039 (`somMoveis.ts:250`), os laços do show (`somVila.ts:649`), do parque e dos veículos. Abafar o grupo inteiro abafaria a TV de dentro.
- **Uma voz por som:** `somCasa`, `somRua`, `somParque`, `somVila` e `somMoveis` fazem um `motor.tocar` para cada som (`somCasa.ts:683`, `somRua.ts:768`, `somParque.ts:243`, `somVila.ts:650`, `somMoveis.ts:234`), então cada voz pode levar o seu lugar.
- **A paisagem sonora** (`iniciarAmbiente`): uma voz só, de prioridade alta, com dois barramentos.
  - **Natureza:** o vento (ruído em passa-banda de 380 Hz), a chuva (ruído em passa-alta de 900 Hz, `gChuva = chuva × 0,55`), os passarinhos, os grilos e a roça. Ela passa pelo `calarNatureza` (o show da Vila Neon, 026) e manda um envio ao eco.
  - **Trilha:** a sintetizada e a gravada, com o `abaixar` (carrinho perto, 014) e o `calar` (show, 026).
  - **A rua gravada da Cidade Grande** não passa pela natureza: vai por `definirSonsDaRua` → `vozes.extra('ambiente', …)` (`cena.ts:7023`). O mesmo vale para o ambiente das zonas da Noite das Fantasias, pelo `extra` do `somBaile`.
- **Os sons tocados na `cena.ts`:** uns 19 `somEfeito` (entre eles o trovão, `cena.ts:9514`, e a refeição dos amigos, `5972`), uns 25 `tocarSom` (entre eles o bloco dos amigos, `9357`, e a porta, `9361`), e os `vozes.bicho`, `vozes.morador`, `vozes.golpe` e `vozes.derrota` (`6980`, `6993`, `9378` a `9442`). Hoje levam só o volume pela distância. A rede já manda a posição dos eventos dos amigos (`quebra`, `colocacao` e `porta` vêm com x, y e z, `nucleo.ts:2507`).
- **Dentro de lugares prontos, hoje:**
  - **Casa anos 80** (Vila Neon, 026 parte 3): `dentroDaCasa` (`src/jogo/casa.ts:83`). A TV e o disco, ouvidos **do lado de fora**, saem abafados (`ABAFADO_HZ` 650, `ABAFADO_DB` −7, com rampa de 0,2 s). É o espelho do que esta spec pede. Com a TV ou o disco perto, dentro, a trilha cala (`aoCalarTrilha`).
  - **Noite das Fantasias** (027 parte 2): `dentroDoBaile(p, x, y, z)` (`src/world/noiteFantasias.ts:484`) diz se a criança está na Casa da Vovó, na Loja ou no Castelinho. Ele segura a câmera e escolhe o ambiente de cada sala (`criarSomBaile`, opção `dentro`). O som de fora **não** abafa.
  - **Teto em cima** (`cena.ts:5511-5529`): uma varredura da coluna acima da câmera (blocos `opaco`), só quando a câmera muda de bloco. Ela tira a chuva da tela e escurece o boneco na caverna. Não serve para o som: vê a câmera (que na terceira pessoa fica acima do telhado cortado), não conta o vidro nem a porta, e uma marquise ou uma caverna também passam.
- **Portas:** `Bloco.PORTA` (fechada) e `Bloco.PORTA_ABERTA` (`src/world/portas.ts`); abrir e fechar é uma edição de bloco que já chega a todos pela rede.
  - **Têm porta de bloco:** as casinhas da rua da Vila Neon (`vilaNeon.ts:672`), os prédios da Cidade Grande (`cidade.ts`) e o que a criança constrói.
  - **Não têm porta que fecha:** a Casa anos 80 (um vão, `vilaCasa.ts`), a Casa da Vovó, a Loja e o Castelinho (portas abertas de enfeite, `batenteAberto`), e as casas dos povoados de todos os mundos (uma passagem, `construcoes.ts:61`).
- **A leitura de bloco no cliente:** `blocoEm(x, y, z)` (`cena.ts:3967`) lê as edições e o chunk, sem ir ao núcleo. Ela **aloca**: `edicoes.obter` → `localizar` cria um objeto e a string `${cx},${cz}` a cada leitura (`edicoes.ts:66` e `177-183`). E, se o chunk não está guardado, `provedor.obter` o gera na hora, no quadro (`provedor.ts:35-42`). As edições têm versão por chunk (`versoes`, `edicoes.ts:174`) e uma geral (`versaoGeral`), que sobe a cada edição em qualquer lugar do mundo.

## Decisões
- **D1 (dono, 5 dez):** as casas prontas sem porta que fecha (Casa anos 80, Vovó, Loja, Castelinho e as casas dos povoados) abafam **sempre no nível "porta aberta"**. Nada muda na cara dos mundos.
- **D2 (orquestrador, 5 dez):** a trilha de fundo **não abafa**: não vem de um lugar lá fora, é a música do jogo. Continua calando com a TV ou o disco perto, como hoje.
- **D3 (orquestrador, 5 dez):** caverna, túnel e cobertura grande **contam como fora**. **Teto de bloco natural do terreno não conta como teto**, para valer também na cavinha e no túnel. A toca que a criança constrói com bloco de construção é casa.
- **D4 (orquestrador, 5 dez):** de dentro, **só a chuva de fora, abafada**, sem som novo.
- **A chuva audível (orquestrador, 5 dez, revisão item 13):** a chuva de dentro tem que continuar audível no alto-falante do celular: calibrada pela conta, com o método escrito, e **no `fechado` nunca abaixo de uns −20 dB**.

## Decidi sozinho (técnico)
- **Não é regra do jogo, e não toca no núcleo nem na rede.** "Dentro" serve só ao som de quem ouve: cada aparelho decide pelo próprio boneco, com os blocos que já tem. Não há mensagem nova, a `VERSAO_REDE` não muda, e o servidor não publica. Sem revisão de `engenheiro-nucleo-rede`.
  - O arquivo novo (`src/jogo/abrigo.ts`) é puro, não importa áudio, DOM nem Babylon, e **o núcleo não o importa**. Ele só lê `src/world/blocks.ts`, `src/world/portas.ts`, `src/jogo/casa.ts` e `src/world/noiteFantasias.ts`.
  - **Sem paridade, desde que só leia** esses arquivos. Se uma tarefa precisar **mudar** um arquivo de `src/world/` ou `src/jogo/` que o núcleo importa, a `conferir.ts` liga a paridade sozinha, e ela roda. A lista do que deixa o som passar mora no `abrigo.ts`, e não como propriedade nova em `blocks.ts`, por isso.
- **Quem ouve é o boneco, não a câmera:** a cabeça do boneco (`controle.jogador`, os pés mais 1,6). Na terceira pessoa, dentro de casa, a câmera fica acima do telhado cortado.
- **O vidro e a janela contam como parede.** O vão sem nada conta como abertura.
- **Três estados**, e não uma escala contínua: `fora`, `aberto` (dentro, com porta ou vão aberto) e `fechado` (dentro, sem nenhuma abertura).

## O que muda
### 1. O abrigo: dentro ou fora, pelos blocos
Uma função pura, `medirAbrigo(leitor, ouvinte)`, em `src/jogo/abrigo.ts`, que recebe um leitor de bloco e a posição dos pés do boneco, e devolve `{ estado: 'fora' | 'aberto' | 'fechado' | 'semMedida', regiao, leituras }`.

**A classificação dos blocos** (`classeDoSom(bloco)`, no `abrigo.ts`): cada valor de `Bloco` tem uma classe explícita, e um teste passa por todos e cai se aparecer bloco sem classe.
- **Passa:** o ar, a água, as plantas, a tocha, a porta aberta, a porteira aberta, as cercas, as treliças, as grades e o alambrado (`GRADE_FERRO`, `ALAMBRADO`, `GRADE_PLATEIA`, `LAJE_GRADE`, `ESCADA_GRADE`), a escada de mão, a teia de barbante, o poste, a placa, os toldos e o tapete.
- **Parede de construção:** o resto dos blocos de construir (madeira, tábuas, tijolo, `TIJOLOS_PEDRA`, vidro, janela, laje, porta fechada, lã, os móveis da 039 que ocupam o bloco).
- **Natural:** os blocos do terreno (terra, grama, pedra, rocha, areia, cascalho, neve, os minérios e as folhas). **Fazem parede, mas não fazem teto** (D3).
- A primeira lista fecha no T01 com o teste; o caso duvidoso fica escrito com o motivo. O tronco é o primeiro: é da árvore, mas a criança também constrói com ele; a recomendação é contar como construção, porque a copa (folhas) já deixa a árvore de fora.

**Coluna de dentro:** a coluna (x, z) tem teto (bloco de construção a até 12 blocos acima da cabeça) **e** paredes em volta: dos 4 raios retos na altura da cabeça (norte, sul, leste e oeste), pelo menos 3 batem em parede (de construção ou natural) a até 12 blocos.
- Só o teto não basta: o beiral do telhado cobre uma faixa do lado de fora, em volta da casa. Na sonda de 5 dez (abaixo), só com o teto a Vovó e a Loja vazavam pelo beiral e davam `fora` lá dentro; com os raios, a faixa do beiral fica de fora (só um raio bate, o da parede da casa).
- O resultado de cada coluna fica lembrado durante a medida (a vizinha é testada de até 4 lados).

**Como mede:**
1. Se a coluna do boneco não é de dentro, é **fora** (de 14 a 60 leituras). Na caverna e no túnel naturais, o teto é natural: dá fora logo, de graça.
2. Senão, ela se espalha em 2D pela camada do boneco (os pés e a cabeça), de coluna em coluna: passa para a vizinha se o som passa nos pés ou na cabeça **e** a vizinha é de dentro. Vizinha por onde o som passa mas que não é de dentro é uma **abertura**; vizinha toda parede é **parede**. Cada célula de borda conta uma vez só.
3. O resultado:
   - **fechado:** nenhuma abertura;
   - **aberto:** até 3 aberturas, ou no máximo 20% da borda (aberturas mais paredes). As 3 garantem a casinha de miolo 1 × 1 ou 2 × 2 com porta, que passaria dos 20%;
   - **fora:** mais que isso (alpendre, pergolado de 4 pilares, marquise), ou a medida passou de **400 colunas** ou de **20 000 leituras**, o que vier primeiro (cobertura grande).
4. **A região** guarda as colunas de dentro **e as de borda** (as paredes), com o piso e o teto: é ela que diz se uma fonte de som está do lado de dentro (seção 3). Assim, a TV encostada na parede conta como de dentro.
- **As constantes** (12 de teto, 12 de raio, 3 de 4 raios, 3 aberturas, 20%, 400 colunas e 20 000 leituras) são o ponto de partida da sonda e **se calibram no T02** contra os gabaritos. Mudar uma delas é mudar o teste junto, com o motivo.

**A camada e quando o boneco não está em pé no chão:**
- a medida usa o bloco do chão sob os pés;
- **sentado, deitado ou na água** (o sofá e a cama da 039, nadando), mede pelo bloco sob os pés, como em pé;
- **no ar** (pulo, queda, escada) não mede e fica o último estado: pular dentro de casa não troca `aberto` por `fechado` duas vezes;
- **ao se teleportar, trocar de mundo ou entrar no carrinho**, a região zera e mede de novo no primeiro quadro no chão (ou no assento).

**A sonda de 5 dez** (`vite-node`, fora do repositório, sobre o plano de verdade da Noite das Fantasias, sementes 1337, 42 e 7, gabarito `dentroDoBaile`, com a regra de "coluna de dentro" e 20%, sem as 3 aberturas e sem a classe natural):
| Lugar | Pontos de dentro que deram `aberto` | Leituras por medida (máximo) |
|---|---|---|
| Castelinho | 128 de 128 nas três sementes | 4 700 |
| Casa da Vovó | 41 de 41 em duas sementes; 0 de 41 na semente 42 (15 aberturas em 52 de borda: 29%, a achar no T02) | 2 400 |
| Loja | 159 de 165; os 6 que dão `fora` são as células do vão da porta | 5 800 |
| O nascimento, na praça | `fora` | 12 |
- O vão da porta dar `fora` é aceitável (é a passagem). A Vovó da semente 42 é o primeiro caso do T02.
- Se, calibrada, a regra ainda errar um lugar pronto, o abrigo soma a região do plano (`dentroDoBaile`, `dentroDaCasa`) à dele, e isso fica escrito no código.

**A calibração do T02 (5 dez):** as constantes ficaram como estão, e entrou a soma com o plano (`src/jogo/abrigoProntos.ts`), só para os lugares prontos sem porta que fecha (D1) e só com teto de construção em cima da criança.
- Só pela regra: a Vovó da semente 42 dá `fora` (8 aberturas em 33 de borda: uma janelinha vazada a mais); 3 cantos da Loja (a sala tem 13 de largura, e os raios de 12 não alcançam); 6 células de uma fileira da Casa anos 80; e, nos povoados, a cúpula do Doce Reino e a casa da Lua (9 aberturas em 16: as janelinhas na altura da cabeça) e uma oficina do Rancho.
- Com a soma do plano, todos os pontos de dentro dão `aberto`, nas três sementes; os de fora continuam `fora`.
- Aumentar o raio ou a razão consertaria a Loja, mas faria o pergolado e a marquise da criança virarem casa: a soma do plano é mais segura.
- As portas de bloco (as casinhas da rua da Vila Neon e os prédios da Cidade Grande) acertam só pela regra: fechada, `fechado`; aberta, `aberto`; do outro lado, `fora`.
- Custo medido: a Casa anos 80, até 8 300 leituras por medida; a Loja, 5 000; o Castelinho, 3 600; as casas dos povoados e as da criança de até 10 × 10, abaixo de 4 000; ao ar livre e na caverna natural, abaixo de 60.
- Um efeito pequeno: o nicho de uma só coluna na frente de alguns prédios da Cidade (teto em cima e parede dos dois lados) conta como `aberto`, como uma casinha de 1 × 1. Fica assim.
- O corredor de 1 de largura com abertura nas duas pontas dá `fora` inteiro (os dois raios do comprido escapam): é quase um túnel aberto, e não troca de estado no meio.

**Quando mede, e o custo:**
- **Só quando precisa:** o boneco mudou de bloco, ou mudou a versão de algum chunk da área da última medida (`versoes` por chunk, e não o `versaoGeral`: um amigo construindo longe ou a horta replantada não fazem medir de novo). Abrir ou fechar a porta muda a versão do chunk dela. Parado, zero.
- **O leitor sem alocar:** o abrigo não usa o `blocoEm`. Ele ganha um leitor próprio, que guarda o vetor do chunk e o mapa de edições daquele chunk durante a medida e lê por índice, sem criar objeto nem string por leitura.
- **Só chunks guardados:** o leitor pergunta `provedor.tem()` antes; se falta um chunk da área (nascer, teleporte, entrar no mundo de um amigo), a medida dá `semMedida` (que soa como o último estado, ou `fora` no começo) e mede de novo quando o chunk chega (`receber`, `cena.ts:3439`). Nunca gera chunk no quadro. Isso também resolve nascer dentro de casa e ficar `fora` até andar.
- **Teto por medida:** 20 000 leituras ou 400 colunas, o que vier primeiro; estourar dá `fora`. Na sonda, os lugares prontos ficaram entre 1 300 e 5 800 leituras, com uns 37 por coluna no Castelinho.
- **A espera depois do estouro:** depois de um `fora` por tamanho, a medida só volta a se espalhar quando o boneco anda 4 blocos ou muda a versão de um chunk da área. Andando (uns 4 blocos por segundo), são até 4 medidas por segundo dentro de casa, e uma por segundo, no máximo, numa cobertura grande.
- **Alarme de tempo:** um teste do Vitest mede o pior caso (a medida que estoura, com as `Edicoes` e o provedor de verdade) e cai se passar de uma folga larga (5 ms). É só alarme; a régua de verdade são as leituras.
- Se a medida de um lugar grande pesar no aparelho (rodada em família), ela se divide em pedaços por quadro; o teto de leituras já deixa isso pronto.

**Generaliza o `dentroDoBaile`:** o teste usa os lugares prontos como gabarito (seção "Experiência medida"). O `dentroDoBaile`, o `dentroDaCasa` e a varredura de teto de hoje continuam como estão, para a câmera e a luz.

### 2. O motor: o caminho de fora
- **Cada grupo ganha um caminho de fora:** um passa-baixa e um ganho, entre a entrada "de fora" do grupo e o ganho do grupo. Fora de casa, ele fica transparente (passa-baixa em 20 kHz e 0 dB).
- **`definirAbrigo(estado)`** muda o corte e o ganho de todos os caminhos de fora com rampa no próprio parâmetro do Web Audio (`setTargetAtTime`, constante de 0,17 s: 95% em 0,5 s). Nada é feito quadro a quadro, e trocar de ideia no meio da rampa só muda o alvo, sem salto.
- **A voz com lugar:** `tocar(desenho, { grupo, lugar })`, onde `lugar` é:
  - `'fora'`: sempre pelo caminho de fora;
  - um ponto, ou uma função que devolve o ponto (para o que anda ou dura): a voz sai por um par de ganhos (perto e fora) que se cruzam conforme o ponto está dentro ou fora da região do abrigo, com a mesma rampa. **Ponto sem altura** (`{ x, z }`, como os do `somBaile` e do `somRua`) vale pela coluna;
  - sem `lugar`: como hoje (os sons da própria criança e a interface).
- **Quem revê as vozes com função:** `motor.atualizar(agoraS)`, chamado pela cena a cada quadro; o motor só revê quando o abrigo mudou ou quando passaram 0,25 s desde a última vez, pelo tempo que recebe. Assim o teste passa o tempo na mão, sem relógio de verdade.
- **O lugar passa por todos os caminhos de tocar:** `tocarSom` e `somEfeito` (`sons.ts`), `tocarSomDoBloco` (`ligador.ts`), as `OpcoesToque` e `OpcoesExtra` do `vozesGravadas.ts` e o callback `extra` do `somBaile`, que hoje não leva o ponto.
- **A natureza** (`iniciarAmbiente`) é uma voz só, com a trilha junto, e manda o seu eco ao mesmo reverb da trilha. Por isso ela não usa o caminho de fora do grupo: ganha **um abafador próprio**, logo depois do `calarNatureza` e **antes** do envio ao eco. Assim o vento, os bichos do campo e o eco deles abafam juntos, e a trilha fica fora disso (D2).
  - **A chuva tem um ramo próprio nesse abafador**, com números próprios (seção 4): como ela já passa por um passa-alta de 900 Hz, o corte da natureza a apagaria.
- **Os outros motores:** a interface `MotorAudio` nova chega aos motores falsos e às réguas (`tests/audio/falso.ts`, `src/audio/reguaVozes.ts`, `src/audio/reguaTrilha.ts`, `src/esboco/amigos.ts`), com o caminho de fora transparente onde não há abrigo.
- **Como se soma ao que já existe:**
  - **debaixo d'água:** o filtro do mestre continua igual e vale por cima;
  - **o show da Vila Neon** (`calarNatureza`, `calar`): multiplica;
  - **a TV e o disco da Casa anos 80:** são voz com lugar dentro da casa; com a criança dentro, soam normais. O abafado de hoje, para quem está do lado de fora, continua, com os números dele (650 Hz e −7 dB, mais fechado que o nosso `aberto`): de fora, a TV soa de dentro de uma sala; de dentro, a rua soa por uma porta aberta, que deixa passar mais. Os dois ficam como estão;
  - **o `aoCalarTrilha`** não muda.
- O motor guarda o estado e os alvos mesmo **sem som ativo** (antes do primeiro toque, ou `bloqueado`), para o teste e para quando o som ligar.

### 3. De onde vem cada som (a auditoria)
Cada `motor.tocar`, `vozes.*`, `somEfeito` e `tocarSom` do jogo, **inclusive os da `cena.ts`**, entra numa tabela no código (`src/audio/lugarDosSons.ts`, com teste), com o lado dele. A decisão de cada família que mora na `cena.ts` vira uma função pequena e testável nesse arquivo (por exemplo, `lugarDoBicho(criatura)`, `lugarDoAmigo(evento)`, `lugarDoTrovao()`), e a `cena.ts` só a chama.
| Família | Onde | Lado |
|---|---|---|
| vento, chuva, passarinhos, grilos e roça | `iniciarAmbiente` | fora (abafador próprio) |
| a rua gravada da Cidade Grande | `definirSonsDaRua` → `vozes.extra('ambiente', …)` (`cena.ts:7023`) | `'fora'` |
| o ambiente de cada zona da Noite das Fantasias (praça, rua, bosque, horta) | `extra` do `somBaile` | `'fora'` |
| o ambiente das salas da Vovó, da Loja e do Castelinho | `somBaile`, parte 2 | sem lugar: é de dentro |
| o trovão | `somEfeito` (`cena.ts:9514`) | `'fora'` |
| os bichos e os moradores | `vozes.bicho`, `vozes.morador`, `vozes.golpe`, `vozes.derrota` (`cena.ts:6980`, `6993`, `9378` a `9442`) e os pios sintetizados | o lugar do bicho ou do morador |
| os amigos: bloco, porta, refeição, passos e gestos | `tocarSom` (`cena.ts:9357`, `9361`), `somEfeito` (`5972`) e o resto da auditoria | o lugar do amigo ou do evento |
| o show, o público e o tecladista da Vila Neon | `somVila` | o lugar do palco |
| a festa da Noite das Fantasias (os toques com lugar) | `somBaile` | o lugar do toque |
| a rua e o parque da Vila Neon | `somRua`, `somParque` | o lugar do som |
| os veículos e a obra da Cidade Grande | `somVeiculos`, `somObra` | o lugar do veículo ou da obra |
| a TV, o disco e os toques da Casa anos 80 | `somCasa`, `casaNaCena` | o lugar da TV, do disco ou do toque |
| o aparelho de som e os móveis da 039 | `somMoveis` | o lugar do móvel |
| a água da própria criança (o chuá e a braçada) | `somAgua` | sem lugar: normal |
| os passos, as ações, os itens e a voz da própria criança; a interface; o guia | | sem lugar: normal |
- **Fora de `src/audio/` e da `cena.ts`**, os que chamam `.tocar(` (`src/ui/alma/`, `src/ui/toque.ts`, `src/ui/carinhasAmigos.ts`, `src/render/acharAmigo.ts`) são da interface ou da própria criança e ficam **sem lugar, sem mexer**. A `src/render/vila/casaNaCena.ts` passa o lugar dos toques da casa.
- Uma fonte que ficar sem lado na auditoria soa como hoje: nada piora.
- Bicho, amigo ou rádio **dentro** da mesma casa soa normal; o de fora abafa.
- **O registro dos sons tocados** (`sonsTocados`, `cena.ts:6621`, dos testes de tela) passa a guardar o lado de cada som (`efeito:trovao@fora`), para o e2e conferir.

### 4. O quanto abafa
Os números ficam num lugar só (`ABRIGO`, em `src/audio/motor.ts`), e o teste trava as faixas.
| Estado | Caminho de fora (e o resto da natureza) | Ramo da chuva |
|---|---|---|
| fora | 20 kHz, 0 dB | 20 kHz, 0 dB |
| aberto (porta ou vão aberto) | 1 800 Hz, −6 dB | 4 000 Hz, −6 dB |
| fechado | 1 000 Hz, −9 dB | 2 500 Hz, −9 dB |

**O método da conta** (o mesmo no teste): a potência do ruído branco que passa, numa grade de 20 Hz a 20 kHz de 5 em 5 Hz, multiplicando o módulo ao quadrado de cada filtro (`respostaBiquad`, Q 0,707 no passa-baixa) e somando; a perda é `10·log10` da soma com o caminho de fora sobre a soma sem ele, mais o ganho.
- **A chuva** (passa-alta de 900 Hz, Q 0,4), pela conta: uns **−13 dB** no `aberto` (−12,8: o corte de 4 000 Hz mais −6) e uns **−18 dB** no `fechado` (−18,1: o corte de 2 500 Hz mais −9); a régua no navegador mediu −12,7 e −18,0.
  - **Ajuste na implementação (orquestrador, 5 dez):** o Web Audio lê o Q do passa-baixa e do passa-alta em dB. Com 0,707 lido em dB, o abafador tinha pico no corte e abafava uns 4 dB a menos que a conta. O abafador passou a usar Q −3,01 dB (o 0,707 da conta, `Q_ABAFADOR_DB`), a conta lê o Q como o Web Audio, e o ganho da chuva foi de −4 e −6 para −6 e −9 dB, para cair nos mesmos −13 e −18 dB. Fica acima do piso de −20 dB, e o `fechado` abafa mais que o `aberto`.
  - Com o corte da natureza (1 000 Hz e −9 dB), a chuva cairia uns −30 dB, abaixo do piso: por isso o ramo próprio.
- **O vento** (passa-banda de 380 Hz) perde quase só o ganho: −6 dB e −9 dB.
- **A voz de um bicho** em 1 kHz: uns −7 dB no aberto e uns −12 dB no fechado.
- Nada sobe de volume: o caminho de fora só tira.
- **A régua no grafo de verdade:** além da conta, uma régua curta no navegador (`OfflineAudioContext`, como as réguas de som que já rodam na nuvem) liga a natureza de verdade com chuva e mede o RMS da chuva nos três estados. O contexto falso do Vitest prova a conta, mas não a ligação.

### 5. O gancho para o teste
`__brumaluz.abrigo()` devolve `{ estado, colunas, leituras, alvo: { corteHz, ganhoDb, chuvaCorteHz, chuvaGanhoDb } }`. O e2e lê o estado e o alvo, nunca o tempo nem o som.

## Experiência medida
Tudo pelo Vitest, menos o e2e curto e a régua; nada mede tempo de quadro.
- **Dentro ou fora, nos lugares prontos** (a função pura, com o mundo de verdade gerado pela semente). **Os pontos conferidos** são os pontos andáveis do gabarito (o som passa nos pés e na cabeça), menos as células a até 1 bloco do vão da porta, e sem as células de parede e de móvel (o `dentroDaCasa` é 2D e com folga, e inclui parede):
  - **Noite das Fantasias**, nas três sementes: nas três salas (gabarito `dentroDoBaile`), `aberto`; a 3 blocos da porta, do lado de fora, `fora`; na praça e no bosque, `fora`;
  - **Casa anos 80:** nos pontos de `dentroDaCasa`, `aberto`; na calçada, `fora`;
  - **as casas dos povoados** (um lote de cada forma de casa, oficina e depósito de `construcoes.ts`, inclusive a cúpula, pelo `Lote`): no miolo, `aberto`; na frente da porta, `fora`;
  - **o inventário dos lugares prontos de cada mundo** (os seis temas: Vila Neon, Noite das Fantasias, Cidade Grande, Rancho Alegre, Doce Reino e Exploração Lunar), com o tipo de porta de cada um (de bloco, vão ou enfeite), fica numa tabela no teste; cada lugar dela tem um ponto de dentro e um de fora;
  - **uma casinha da rua da Vila Neon e um prédio da Cidade Grande** (com porta de bloco): com a porta fechada, `fechado`; aberta, `aberto`.
- **Casas da criança** (montadas no teste, bloco a bloco), **em todas as células de dentro**, não num ponto só:
  - miolo de 1 × 1, 2 × 2, 3 × 3 e 5 × 5 com teto: porta fechada, `fechado`; porta aberta, `aberto`; sem teto, `fora`;
  - com janela de vidro, igual a sem janela; com janela vazada pequena, `aberto`;
  - um corredor de 1 × 6 com porta numa ponta e janela vazada na outra: todas as células dão o mesmo estado, e andar por ele não troca de estado no meio;
  - a toca de bloco de construção (paredes e teto de tábua): casa;
  - quatro pilares e teto (pergolado): `fora`; uma marquise: `fora`; debaixo de uma árvore: `fora`.
- **Natural é fora (D3):** uma cavinha natural de 3 × 3 e um túnel de 2 × 10 cavado num morro dão `fora`, de cara (sem espalhar), mesmo com a boca tapada com terra.
- **A classificação dos blocos:** o teste passa por todo valor de `Bloco` e cai se algum ficar sem classe.
- **O custo:**
  - nas casas de até 100 colunas, no máximo 4 000 leituras por medida; nos lugares prontos, no máximo 20 000; ao ar livre e na caverna natural, no máximo 60;
  - uma cobertura grande de bloco de construção, montada no teste, **estoura o teto e dá `fora`**, e andar 20 blocos debaixo dela se espalha no máximo 5 vezes;
  - andar 100 blocos em linha reta por um povoado mede no máximo 101 vezes; parado, zero; no ar, zero;
  - uma edição num chunk longe da área medida não faz medir de novo; abrir a porta faz;
  - o leitor não cria objeto por leitura (o teste conta as chamadas ao mapa de edições: uma por chunk por medida);
  - com um chunk da área faltando, a medida dá `semMedida` e não chama a geração;
  - o alarme de tempo do pior caso (5 ms de folga).
- **A passagem:** o motor, com o contexto falso ganhando passa-baixa e `setTargetAtTime`, manda `setTargetAtTime` com constante de 0,17 s ao corte e ao ganho a cada troca de estado (95% do caminho em 0,5 s); nenhum `value =` direto depois de ligado. Trocar de estado no meio da rampa só agenda o alvo novo. O `atualizar(agoraS)` revê as vozes com função só quando o abrigo muda ou a cada 0,25 s do tempo recebido.
- **Quanto abafa** (o método da seção 4): a chuva fica entre −10 e −16 dB no `aberto` e entre −16 e −20 dB no `fechado`, nunca abaixo de −20; o `fechado` sempre abafa mais que o `aberto`, para a chuva e para o resto. No `fora`, o caminho de fora fica a menos de 0,5 dB do de hoje até 10 kHz.
- **A régua no navegador** (na nuvem, sem placa): o RMS da chuva no `aberto` e no `fechado`, contra o `fora`, cai dentro das mesmas faixas, com 1 dB de folga.
- **O de dentro fica normal:** uma voz com lugar dentro da região (ou na parede dela) não passa pelo filtro; a mesma voz com lugar fora passa; uma voz sem lugar nunca passa. A TV da Casa anos 80, com a criança dentro, soa como hoje.
- **A auditoria:** o teste das funções de `lugarDosSons.ts` confere cada família da tabela da seção 3, e o teste de cada módulo de som (`somVila`, `somBaile`, `somRua` e os outros) confere que ele manda o `lugar`.
- **E2e curto** (`e2e/som-abafado-040.spec.ts`, na Vila Neon, só no celular em pé, uma página só; sem medir tempo nem som; cada espera por `expect.poll` sobre o gancho, sem depender do ritmo de quadros, porque a medida só sai com o boneco no chão):
  - monta uma casinha de 5 × 5 com porta pelo `editarLote`, leva o boneco para dentro pelo `teleportar` e confere `abrigo().estado` e o `alvo`: `aberto` com a porta aberta, `fechado` com a porta fechada (abrir e fechar pelo `editarLote`, não pelo gesto), `fora` um passo para fora;
  - leva o boneco à Casa anos 80 e confere `aberto`;
  - com o boneco dentro, confere no `sonsTocados` um bicho de fora e o trovão marcados `@fora`;
  - uma foto de cada estado para `capturas-040/`. As fotos não mostram diferença (nada muda na tela): servem só de prova da montagem.

### O que conferir jogando (rodada em família)
- dentro de casa, com chuva: dá para ouvir que chove, baixinho, no alto-falante do celular, e não some;
- a porta fechando abafa mais, sem estalo;
- entrar e sair pela porta: a passagem é macia (uns 0,5 s), sem corte seco, e nada sobe de volume;
- a TV, o disco, o som da 039 e a lareira da Vovó soam iguais dentro;
- a festa da Noite das Fantasias e o show da Vila Neon, ouvidos de dentro de uma casa, ficam abafados e mais baixos;
- um bichinho que entra junto em casa soa normal; o do quintal, abafado;
- na caverna e no túnel, nada muda;
- nada assusta: nenhum som novo, e nada fica mais alto.

## Fora desta spec
- Portas de verdade nas casas prontas (a D1 ficou no nível "porta aberta").
- Caverna como "dentro" (D3), e o eco de sala (reverberação de dentro de casa).
- O som de dentro ouvido do lado de fora para outras casas além da Casa anos 80 (o espelho desta spec).
- A direção do som (esquerda e direita) para as fontes que ainda não têm.
- O tamborilar no telhado (a D4 fechou sem som novo).

## Riscos
- **A regra do "dentro" ainda não foi calibrada:** a sonda acertou o Castelinho e quase toda a Loja, mas errou a Vovó numa semente. O T02 calibra contra todos os gabaritos; se não fechar, entra a soma com a região do plano.
- **Teto natural não conta (D3):** um lugar pronto ou uma casa da criança com o teto de terra, pedra ou folha conta como fora. O T02 confere os prontos; a criança que cobrir a casa com terra ouve como fora.
- **A chuva de dentro é conta e régua, não ouvido:** a régua no navegador prova a ligação, mas o alto-falante do celular só a rodada em família confirma. Os números ficam num lugar só.
- **Sem placa e sem ouvido na nuvem:** o e2e confere o estado e os alvos, não o som. O que só se ouve fica na lista "O que conferir jogando".
- **Uma fonte esquecida na auditoria** soa como hoje (sem abafar): não piora nada, mas a casa fica "vazando" aquele som.
- **Cobertura grande de construção** (os prédios grandes da Cidade, uma construção enorme da criança): é onde a medida mais custa; o teto de leituras e a espera de 4 blocos seguram, e o aparelho confirma na rodada em família.

## Revisão (5 dez 2026, por um `desenvolvedor-jogo` novo: 20 apontamentos, nenhum bloqueava)
1. Aceito: os pontos da `cena.ts` entram na tabela da seção 3 e no T05, e o `lugar` passa por `tocarSom`, `somEfeito`, `tocarSomDoBloco`, `OpcoesToque`, `OpcoesExtra` e o `extra` do `somBaile`.
2. Aceito: a decisão de cada família vira função testável em `lugarDosSons.ts`, o `sonsTocados` guarda o lado, e o e2e confere um bicho e o trovão.
3. Aceito: a rua gravada e as zonas da Noite das Fantasias saem com `lugar: 'fora'` (tabela e T05).
4. Aceito: `somAgua` é da própria criança, sem lugar; `temas-e-mundos` sai das áreas.
5. Aceito: o texto diz que o `blocoEm` aloca; o abrigo ganha um leitor sem alocar com a coluna lembrada, e o Vitest tem um alarme de tempo com folga larga.
6. Aceito: o teto é 400 colunas ou 20 000 leituras, o que vier primeiro; estourar dá `fora` com a mesma espera, e um teste força o estouro.
7. Aceito: a medida só lê chunk guardado (`provedor.tem()`), dá `semMedida` se faltar e mede de novo quando o chunk chega.
8. Aceito: medir de novo pela versão dos chunks da área (`versoes`), e não pelo `versaoGeral`.
9. Aceito (decisão do orquestrador): teto de bloco natural não conta como teto; testes da cavinha e do túnel; a toca de bloco de construção é casa.
10. Aceito: `aberto` com até 3 aberturas mesmo acima de 20%, borda contada uma vez, e o teste em todas as células de 1 × 1, 2 × 2, 3 × 3, 5 × 5 e de um corredor, sem trocar de estado no meio.
11. Aceito: os pontos conferidos são os andáveis do gabarito, menos o vão da porta (1 bloco), as paredes e os móveis.
12. Aceito: classificação explícita de todo `Bloco` no `abrigo.ts`, com teste que cai em bloco sem classe; nada novo em `blocks.ts`.
13. Aceito (com a decisão do orquestrador): o método da conta escrito, a chuva com ramo próprio (−13 dB no aberto e −18 dB no fechado, piso de −20 dB) e a régua no `OfflineAudioContext`. A minha conta (−21 e −30 dB) usava o corte da natureza na chuva; a "grosseira" da revisão (−17 e −24) usava só a largura de banda. Com o ramo próprio, as duas deixam de valer.
14. Aceito: `motor.atualizar(agoraS)`, chamado pela cena, com o tempo injetado.
15. Aceito: a região inclui as paredes de borda, e ponto sem altura vale pela coluna.
16. Aceito: mede sentado, deitado e na água pelo bloco sob os pés; zera ao teleportar, trocar de mundo ou entrar no carrinho.
17. Aceito: na Vila Neon, uma página, porta pelo `editarLote`, `expect.poll`, e as fotos só como prova da montagem.
18. Aceito: os motores falsos e as réguas entram no T03, e "sem paridade, desde que só leia" os arquivos que o núcleo importa.
19. Aceito: a frase da TV de fora (650 Hz e −7 dB) contra o nosso `aberto` está na seção 2; ficam os dois.
20. Aceito: D2, D3 e D4 fechadas, o tamborilar fora, a Situação com nada esperando o dono, e as áreas com `src/render/vila/` e sem `temas-e-mundos`.
