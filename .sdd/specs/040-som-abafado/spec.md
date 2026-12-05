---
id: 040-som-abafado
title: 'O som de dentro de casa: o som de fora fica abafado e mais baixo'
status: DRAFT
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
- **A paisagem sonora** (`iniciarAmbiente`): uma voz só, de prioridade alta, com dois barramentos.
  - **Natureza:** o vento (ruído em passa-banda de 380 Hz), a chuva (ruído em passa-alta de 900 Hz, `gChuva = chuva × 0,55`), os passarinhos, os grilos, a rua e a roça. Ela passa pelo `calarNatureza` (o show da Vila Neon, 026) e manda um envio ao eco.
  - **Trilha:** a sintetizada e a gravada, com o `abaixar` (carrinho perto, 014) e o `calar` (show, 026).
- **Os bichos** soam no grupo `vozes`, com o volume pela distância, calculado por quem chama. O trovão é efeito.
- **Dentro de lugares prontos, hoje:**
  - **Casa anos 80** (Vila Neon, 026 parte 3): `dentroDaCasa` (`src/jogo/casa.ts:83`). A TV e o disco, ouvidos **do lado de fora**, saem abafados (`ABAFADO_HZ` 650, `ABAFADO_DB` −7, com rampa de 0,2 s). É o espelho do que esta spec pede. Com a TV ou o disco perto, dentro, a trilha cala (`aoCalarTrilha`).
  - **Noite das Fantasias** (027 parte 2): `dentroDoBaile(p, x, y, z)` (`src/world/noiteFantasias.ts:484`) diz se a criança está na Casa da Vovó, na Loja ou no Castelinho. Ele segura a câmera e escolhe o ambiente de cada sala (`criarSomBaile`, opção `dentro`). O som de fora **não** abafa.
  - **Teto em cima** (`cena.ts:5511-5529`): uma varredura da coluna acima da câmera (blocos `opaco`), só quando a câmera muda de bloco. Ela tira a chuva da tela e escurece o boneco na caverna. Não serve para o som: vê a câmera (que na terceira pessoa fica acima do telhado cortado), não conta o vidro nem a porta, e uma marquise ou uma caverna também passam.
- **Portas:** `Bloco.PORTA` (fechada) e `Bloco.PORTA_ABERTA` (`src/world/portas.ts`); abrir e fechar é uma edição de bloco que já chega a todos pela rede.
  - **Têm porta de bloco:** as casinhas da rua da Vila Neon (`vilaNeon.ts:672`), os prédios da Cidade Grande (`cidade.ts`) e o que a criança constrói.
  - **Não têm porta que fecha:** a Casa anos 80 (um vão, `vilaCasa.ts`), a Casa da Vovó, a Loja e o Castelinho (portas abertas de enfeite, `batenteAberto`), e as casas dos povoados de todos os mundos (uma passagem, `construcoes.ts:61`).
- **O que roda por quadro:** `blocoEm(x, y, z)` (`cena.ts:3967`) lê o bloco no cliente (as edições e o chunk), sem ir ao núcleo.

## Decisões do dono
(a confirmar no próximo boletim; cada uma com a recomendada primeiro)
- **D1. As casas prontas sem porta que fecha** (Casa anos 80, Vovó, Loja, Castelinho e as casas dos povoados):
  - **recomendada:** ficam sempre no nível "porta aberta" (abafa, mas menos). Nada muda na cara dos mundos;
  - outra: ganhar portas de verdade, que abrem e fecham. Muda o visual de cinco mundos e vira spec à parte.
- **D2. A trilha do mundo** (a música de fundo):
  - **recomendada:** não abafa. Ela não vem de um lugar lá fora; é a música do jogo. Continua calando com a TV ou o disco perto, como hoje;
  - outra: abafa junto com o resto, e a casa fica mais quietinha.
- **D3. Caverna, túnel e cobertura grande** (marquise, ponte, debaixo da árvore):
  - **recomendada:** contam como fora, e nada muda. A caverna já tem a trilha dela (`caverna` na 019);
  - outra: a caverna conta como "dentro", e a chuva e o vento abafam lá também.
- **D4. A chuva de dentro:**
  - **recomendada:** só a chuva de fora abafada, nas medidas da seção 4 (baixinha, mas dá para ouvir);
  - outra: somar um tamborilar macio no telhado enquanto chove (som novo, feito em código). É mais gostoso, e é mais trabalho.

## Decidi sozinho (técnico, para a revisão da spec)
- **Não é regra do jogo, e não toca no núcleo nem na rede.** "Dentro" serve só ao som de quem ouve: cada aparelho decide pelo próprio boneco, com os blocos que já tem. Não há mensagem nova, a `VERSAO_REDE` não muda, e o servidor não publica. Portanto, sem revisão de `engenheiro-nucleo-rede` e sem paridade.
  - O arquivo novo (`src/jogo/abrigo.ts`) é puro, não importa áudio, DOM nem Babylon, e **o núcleo não o importa** (assim a paridade não dispara pelo fecho dos imports). Ele importa só `src/world/blocks.ts` e `src/world/portas.ts`.
- **Quem ouve é o boneco, não a câmera:** a cabeça do boneco (`controle.jogador`, os pés mais 1,6). Na terceira pessoa, dentro de casa, a câmera fica acima do telhado cortado.
- **O vidro e a janela contam como parede.** O vão sem nada conta como abertura.
- **Três estados**, e não uma escala contínua: `fora`, `aberto` (dentro, com porta ou vão aberto) e `fechado` (dentro, sem nenhuma abertura). É o que o dono descreveu, e cada um tem um teste.

## O que muda
### 1. O abrigo: dentro ou fora, pelos blocos
Uma função pura, `medirAbrigo(bloco, ouvinte)`, em `src/jogo/abrigo.ts`, que recebe a leitura de bloco (`(x, y, z) => número`) e a posição dos pés do boneco, e devolve `{ estado: 'fora' | 'aberto' | 'fechado', regiao }`.
- **O que deixa o som passar:** o ar, a água, as plantas, a tocha, a porta aberta, a porteira aberta e as cercas e treliças. Todo o resto (inclusive o vidro, a janela, a laje, as folhas e a porta fechada) é parede ou teto. A lista fica numa função (`deixaPassar(bloco)`) com teste próprio.
- **Coluna de dentro:** a coluna (x, z) tem teto (parede ou teto a até 12 blocos acima da cabeça) **e** paredes em volta: dos 4 raios retos na altura da cabeça (norte, sul, leste e oeste), pelo menos 3 batem em parede a até 12 blocos.
  - Só o teto não basta: o beiral do telhado cobre uma faixa do lado de fora, em volta da casa. Na sonda de 5 dez (abaixo), só com o teto a Vovó e a Loja vazavam pelo beiral e davam `fora` lá dentro; com os raios, a faixa do beiral fica de fora (só um raio bate, o da parede da casa).
- **Como mede:**
  1. Se a coluna do boneco não é de dentro, é **fora** (uns 14 a 60 leituras).
  2. Senão, ela se espalha em 2D pela camada do boneco (os pés e a cabeça), de coluna em coluna: passa para a vizinha se o som passa nos pés ou na cabeça **e** a vizinha é de dentro. Vizinha por onde o som passa mas que não é de dentro é uma **abertura**. Vizinha toda parede é **parede**.
  3. O resultado:
     - **fechado:** nenhuma abertura;
     - **aberto:** as aberturas são no máximo 20% da borda (aberturas mais paredes);
     - **fora:** mais que 20% de aberturas (alpendre, debaixo da árvore, pergolado), ou a região passou de **900 colunas** (30 × 30: caverna e cobertura grande, ver D3).
  - **As constantes** (12 blocos de teto, 12 de raio, 3 de 4 raios, 20% e 900 colunas) são o ponto de partida da sonda e **se calibram no T02** contra os gabaritos. Mudar uma delas é mudar o teste junto, com o motivo.
- **A camada é a do chão:** a medida usa o bloco do chão sob os pés. No ar (pulo, queda, escada), não mede e fica o último estado; assim, pular dentro de casa não troca `aberto` por `fechado` duas vezes.

**A sonda de 5 dez** (`vite-node`, fora do repositório, sobre o plano de verdade da Noite das Fantasias, sementes 1337, 42 e 7, gabarito `dentroDoBaile`, com a regra de cima):
| Lugar | Pontos de dentro que deram `aberto` | Leituras por medida (máximo) |
|---|---|---|
| Castelinho | 128 de 128 nas três sementes | 4 700 |
| Casa da Vovó | 41 de 41 em duas sementes; 0 de 41 na semente 42 (15 aberturas em 52 de borda: 29%, a achar no T02) | 2 400 |
| Loja | 159 de 165; os 6 que dão `fora` são as células do vão da porta | 5 800 |
| O nascimento, na praça | `fora`, com 12 leituras | 12 |
- O vão da porta dar `fora` é aceitável (é a passagem). A Vovó da semente 42 é o primeiro caso do T02.
- Se, calibrada, a regra ainda errar um lugar pronto, o abrigo soma a região do plano (`dentroDoBaile`, `dentroDaCasa`) à dele, e isso fica escrito no código.
- **A região** (as colunas de dentro, com o piso e o teto) fica guardada: é ela que diz se uma fonte de som está do lado de dentro (seção 3).
- **Quando mede (o custo):** só quando o boneco muda de bloco ou quando `edicoes.versaoGeral` muda (abrir ou fechar a porta é uma edição). Parado, custa zero.
  - **Teto por medida:** no máximo 20 000 leituras de bloco. O Vitest conta as leituras. O `blocoEm` é uma consulta a um mapa e a um vetor, sem alocar.
  - Na sonda, os lugares prontos ficaram entre 1 300 e 5 800 leituras; uma casa pequena da criança, bem menos. Andando (uns 4 blocos por segundo), são até 4 medidas por segundo, só dentro de casa. Ao ar livre, a medida para na primeira coluna. Parado, zero.
  - **O pior caso é a caverna e a floresta fechada:** lá a medida só dá `fora` ao passar de 900 colunas, e paga o teto inteiro a cada passo. Para não pagar isso andando, depois de um `fora` por tamanho, a medida seguinte só volta a se espalhar quando o boneco anda 4 blocos ou o mundo muda. O Vitest confere isso.
  - Se a medida de um lugar grande pesar no aparelho (rodada em família), ela se divide em pedaços por quadro; o teto de leituras já deixa isso pronto.
- **Generaliza o `dentroDoBaile`:** o teste usa os lugares prontos como gabarito (seção "Experiência medida").
- O `dentroDoBaile`, o `dentroDaCasa` e a varredura de teto de hoje continuam como estão, para a câmera e a luz.

### 2. O motor: o caminho de fora
- **Cada grupo ganha um caminho de fora:** um passa-baixa e um ganho, entre a entrada "de fora" do grupo e o ganho do grupo. Fora de casa, ele fica transparente (passa-baixa em 20 kHz e 0 dB).
- **`definirAbrigo(estado)`** muda o corte e o ganho de todos os caminhos de fora com rampa no próprio parâmetro do Web Audio (`setTargetAtTime`, constante de 0,17 s: 95% em 0,5 s). Nada é feito quadro a quadro, e trocar de ideia no meio da rampa só muda o alvo, sem salto.
- **A voz com lugar:** `tocar(desenho, { grupo, lugar })`, onde `lugar` é:
  - `'fora'`: sempre pelo caminho de fora (a natureza);
  - um ponto, ou uma função que devolve o ponto (para o que anda ou dura): a voz sai por um par de ganhos (perto e fora) que se cruzam conforme o ponto está dentro ou fora da região do abrigo, com a mesma rampa. As vozes com função são revistas quando o abrigo muda e a cada 0,25 s;
  - sem `lugar`: como hoje (os sons da própria criança e a interface).
- **A natureza** (`iniciarAmbiente`) é uma voz só, com a trilha junto, e hoje manda o seu eco ao mesmo reverb da trilha. Por isso ela não usa o caminho de fora do grupo: ganha **um abafador próprio** (o mesmo passa-baixa e o mesmo ganho, com os mesmos alvos e a mesma rampa do `definirAbrigo`), logo depois do `calarNatureza` e **antes** do envio ao eco. Assim a chuva e o eco dela abafam juntos, e a trilha fica fora disso (D2).
- **Como se soma ao que já existe:**
  - **debaixo d'água:** o filtro do mestre continua igual e vale por cima;
  - **o show da Vila Neon** (`calarNatureza`, `calar`): multiplica;
  - **a TV e o disco da Casa anos 80:** são voz com lugar dentro da casa; com a criança dentro, soam normais. O abafado de hoje, para quem está do lado de fora, continua;
  - **o `aoCalarTrilha`** não muda.
- O motor guarda o estado e os alvos mesmo **sem som ativo** (antes do primeiro toque, ou `bloqueado`), para o teste e para quando o som ligar.

### 3. De onde vem cada som (a auditoria)
Cada `motor.tocar`, `vozes.*` e `somEfeito` do jogo entra numa tabela no código (`src/audio/lugarDosSons.ts`, com teste), com o lado dele:
| Família | Lado |
|---|---|
| vento, chuva, passarinhos, grilos, sons da rua e da roça (`iniciarAmbiente`) | fora |
| trovão | fora |
| o ambiente de cada zona da Noite das Fantasias (praça, rua, bosque, horta) | fora |
| o ambiente das salas da Vovó, da Loja e do Castelinho (`somBaile`, parte 2) | sem lugar: é de dentro |
| os bichos e os moradores (vozes sintetizadas e gravadas) | o lugar do bicho |
| os amigos (passos, blocos e gestos de outros jogadores) | o lugar do amigo |
| o show, o público e o tecladista da Vila Neon (`somVila`) | o lugar do palco |
| a festa da Noite das Fantasias (`somBaile`, os toques com lugar) | o lugar do toque |
| a rua e o parque da Vila Neon (`somRua`, `somParque`) | o lugar do som |
| os veículos e a obra da Cidade Grande (`somVeiculos`, `somObra`) | o lugar do veículo ou da obra |
| a TV, o disco e os toques da Casa anos 80 (`somCasa`) | o lugar da TV, do disco ou do toque |
| o aparelho de som e os móveis da 039 (`somMoveis`) | o lugar do móvel |
| a água (`somAgua`) | o lugar da água |
| os passos, as ações, os itens e a voz da própria criança; a interface; o guia | sem lugar: normal |
- **Fora de `src/audio/`**, os que chamam `.tocar(` (`src/ui/alma/`, `src/ui/toque.ts`, `src/ui/carinhasAmigos.ts`, `src/render/acharAmigo.ts` e `src/render/vila/casaNaCena.ts`) são da interface ou da própria criança e ficam **sem lugar, sem mexer**, menos o que a auditoria achar com lugar no mundo (a casaNaCena passa o lugar dos toques da casa).
- Uma fonte que ficar sem lado na auditoria soa como hoje: nada piora.
- Bicho, amigo ou rádio **dentro** da mesma casa soa normal; o de fora abafa.

### 4. O quanto abafa
Os números ficam num lugar só (`ABRIGO`, em `src/audio/motor.ts`), e o teste trava as faixas:
| Estado | Corte do passa-baixa | Ganho |
|---|---|---|
| fora | 20 kHz | 0 dB |
| aberto (porta ou vão aberto) | 1 800 Hz | −6 dB |
| fechado | 1 000 Hz | −9 dB |
- **A chuva** (o chiado de hoje: ruído em passa-alta de 900 Hz) perde, pela conta dos filtros: uns −21 dB no aberto e uns −30 dB no fechado. Baixinha, mas não muda (D4).
- **O vento** (passa-banda de 380 Hz) perde quase só o ganho: −6 dB e −9 dB.
- **A voz de um bicho** em 1 kHz: uns −7 dB no aberto e uns −12 dB no fechado.
- Nada sobe de volume: o caminho de fora só tira.

### 5. O gancho para o teste
`__brumaluz.abrigo()` devolve `{ estado, colunas, leituras, alvo: { corteHz, ganhoDb } }`. O teste do e2e lê o estado e o alvo, nunca o tempo nem o som.

## Experiência medida
Tudo pelo Vitest, menos o e2e curto; nada mede tempo de quadro.
- **Dentro ou fora, nos lugares prontos** (a função pura, com o mundo de verdade gerado pela semente):
  - **Noite das Fantasias:** em todos os pontos andáveis das três salas (gabarito: `dentroDoBaile`), o abrigo diz `aberto`; a 3 blocos da porta, do lado de fora, `fora`; na praça e no bosque, `fora`;
  - **Casa anos 80:** em todos os pontos de `dentroDaCasa`, `aberto`; na calçada, `fora`;
  - **as casas dos povoados** (um lote de cada forma de casa, oficina e depósito de `construcoes.ts`, inclusive a cúpula, pelo `Lote`): no miolo, `aberto`; na frente da porta, `fora`;
  - **o inventário dos lugares prontos de cada mundo** (os seis temas: Vila Neon, Noite das Fantasias, Cidade Grande, Rancho Alegre, Doce Reino e Exploração Lunar), com o tipo de porta de cada um (de bloco, vão ou enfeite), fica numa tabela no teste; cada lugar dela tem um ponto de dentro e um de fora;
  - **uma casinha da rua da Vila Neon e um prédio da Cidade Grande** (com porta de bloco): com a porta fechada, `fechado`; aberta, `aberto`.
- **Casas da criança** (montadas no teste, bloco a bloco):
  - 5 × 5 com teto, porta fechada: `fechado`; porta aberta: `aberto`; sem teto: `fora`;
  - com janela de vidro: igual a sem janela; com janela vazada pequena: `aberto`;
  - quatro pilares e teto (pergolado): `fora`; debaixo de uma árvore: `fora`; numa caverna (região maior que 900 colunas): `fora`.
- **O custo:** em todos os casos acima, no máximo 20 000 leituras por medida, e nas casas de até 100 colunas (as dos povoados, as da rua e as da criança) no máximo 4 000; ao ar livre, no máximo 60. Andar 100 blocos em linha reta por um povoado mede no máximo 101 vezes (só quando muda de bloco), parado, zero, e no ar, zero. Andar 20 blocos numa caverna grande se espalha no máximo 5 vezes.
- **A passagem:** o motor, com um contexto de áudio falso que registra as rampas, manda `setTargetAtTime` com constante de 0,17 s ao corte e ao ganho a cada troca de estado (95% do caminho em 0,5 s); nenhum `value =` direto depois de ligado. Trocar de estado no meio da rampa só agenda o alvo novo.
- **Quanto abafa:** pela resposta dos filtros (`respostaBiquad`), a chuva de hoje fica entre −18 e −24 dB no `aberto` e entre −26 e −32 dB no `fechado`, e o `fechado` sempre abafa mais que o `aberto`. No `fora`, o caminho de fora fica a menos de 0,5 dB do de hoje até 10 kHz.
- **O de dentro fica normal:** uma voz com lugar dentro da região não passa pelo filtro; a mesma voz com lugar fora passa; uma voz sem lugar nunca passa. A TV da Casa anos 80, com a criança dentro, soa como hoje.
- **A auditoria:** o teste da tabela confere que cada módulo de som da lista da seção 3 manda `lugar` onde a tabela diz.
- **E2e curto** (`e2e/som-abafado-040.spec.ts`, só no celular em pé, que roda bem na nuvem; sem medir tempo nem som):
  - num mundo novo, monta uma casinha de 5 × 5 com porta pelo `editarLote`, leva o boneco para dentro pelo `teleportar` e confere `abrigo().estado`: `aberto` com a porta aberta, `fechado` com a porta fechada, `fora` um passo para fora; e o `alvo` de cada um;
  - leva o boneco à Casa anos 80 da Vila Neon e confere `aberto`;
  - uma foto de cada estado para `capturas-040/`.

### O que conferir jogando (rodada em família)
- dentro de casa, com chuva: dá para ouvir que chove, baixinho, e não some;
- a porta fechando abafa mais, sem estalo;
- entrar e sair pela porta: a passagem é macia (uns 0,5 s), sem corte seco, e nada sobe de volume;
- a TV, o disco, o som da 039 e a lareira da Vovó soam iguais dentro;
- a festa da Noite das Fantasias e o show da Vila Neon, ouvidos de dentro de uma casa, ficam abafados e mais baixos;
- um bichinho que entra junto em casa soa normal; o do quintal, abafado;
- nada assusta: nenhum som novo, e nada fica mais alto.

## Fora desta spec
- Portas de verdade nas casas prontas (D1, se o dono quiser).
- Caverna como "dentro" (D3), e o eco de sala (reverberação de dentro de casa).
- O som de dentro ouvido do lado de fora para outras casas além da Casa anos 80 (o espelho desta spec).
- A direção do som (esquerda e direita) para as fontes que ainda não têm.
(O tamborilar no telhado da D4, se o dono quiser, entra nesta spec, numa tarefa a mais.)

## Riscos
- **A regra do "dentro" ainda não foi calibrada:** a sonda acertou o Castelinho e quase toda a Loja, mas errou a Vovó numa semente. O T02 calibra contra todos os gabaritos; se não fechar, entra a soma com a região do plano.
- **A chuva do `fechado` (uns −30 dB) é conta, não ouvido:** ninguém ouviu ainda. Pode ficar baixa demais ou alta demais no alto-falante do celular; os números ficam num lugar só para ajustar depois da rodada em família.
- **Sem placa e sem ouvido na nuvem:** o e2e confere o estado e os alvos, não o som. O que só se ouve fica na lista "O que conferir jogando".
- **Uma fonte esquecida na auditoria** soa como hoje (sem abafar): não piora nada, mas a casa fica "vazando" aquele som.
- **Caverna e floresta fechada:** é onde a medida mais custa; o teto de leituras e a espera de 4 blocos seguram, e o aparelho confirma na rodada em família.
