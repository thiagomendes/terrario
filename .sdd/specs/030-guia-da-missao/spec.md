---
id: 030-guia-da-missao
title: 'Guia da missão: a trilha de pegadinhas até o alvo, a placa do lugar e a mãozinha que mostra o que fazer'
status: DRAFT
base_branch: main
branch: feat/guia-da-missao
created_at: 2026-11-14T12:00:00Z
test_command: npx vitest run
checks:
- name: typecheck
  command: npx tsc --noEmit
  blocking: true
- name: build
  command: npm run build
  blocking: true
full_test_command: npx vitest run && scripts/e2e-gpu.sh
---
## Contexto e problema
O dono, testando a 023 ao vivo com os filhos (14 nov 2026): o cartão da missão mostra só um desenho (um sorvete), e nem ele nem as crianças entenderam **o que fazer** nem **para onde ir**.

**O que o esboço achou (o "sorvete"):**
- **c3 "Passeio"** (padaria, escola e sorveteria): o cartão mostra os três desenhos pequenos, mas a figurinha do álbum e a festa da missão são **o sorvete** (`desenhoDaFigurinha` devolve `sorveteria` para todo passeio). A criança vê um sorvete e não sabe que é "ir a três lugares".
- **c6 "Sorveteria"** (canteiro 4): o cartão mostra a obra em isométrico, que de longe também parece uma casinha de sorvete.
- Nenhum dos dois diz **onde**. O canteiro 4 fica do outro lado do parque, a escola na ponta sul da cidade.
- **Bug achado no esboço:** no passeio, as bolinhas do cartão enchem "na ordem" (a primeira vazia), não a do lugar visitado. A criança vai à sorveteria e acende a bolinha do pão.
- **Achado no esboço:** na obra, o pedreiro fica parado na frente dos blocos azuis. O toque da criança cai nele e abre as trocas (texto, "Inventário").

**Como é hoje:** a 021 já tem a trilha de estrelinhas douradas até o amigo, com o caminho a pé pelos blocos (`src/jogo/caminho.ts`), e a 014 tem a rede de calçadas dos moradores, que atravessa na faixa (`src/world/ruasCidade.ts`). Nada disso é usado pelas missões.

## Objetivo
Uma criança de 3 anos, sem ler, aceita a missão e **chega ao lugar certo e começa a fazer** sem ajuda de adulto.

Medida de sucesso: na rodada em família, a criança chega ao alvo da c3 e da c6 sozinha, sem o pai apontar.

## Decisões do dono (rodada 1, 14 nov 2026)
1. **Tocar no cartão (ou na peça da missão) acende a trilha.** O quadro de missões abre pela **roda do menu** (item "Missões", o quadrinho de cortiça).
2. **A câmera vira devagar** para as primeiras pegadas ao acender, e para o lugar ao chegar (no passeio também, não só na obra).
3. **Pegadinhas verde-água** (não setas).
4. **O pedreiro sai da frente dos blocos:** o posto dele vai para a calçada, do lado de fora do tapume, ao lado da entrada (`POSTO_PEDREIRO = [6, -1]`, depois da placa; do lado esquerdo o teste da colher falhava: o núcleo não achava chão para ele nascer).
5. **A figurinha e a festa da c3** ganham o desenho do **passeio** (um tênis verde-água na frente de duas casinhas, com passinhos), no lugar do sorvete (`arte.ts: passeio`).
6. **Com amigos, a trilha de cada criança só aparece na tela dela** (como a do amigo da 021). Nada vai pela rede.
7. **O quadro NÃO abre sozinho ao entrar no mundo.** "Deixa a criança entrar no mundo, explorar... não jogar a missão na cara." Sem missão escolhida, depois de **~2 min brincando** (contando só com o jogo à vista, sem painel aberto) aparece um **convite pequeno: o baú com um "?"** (desenho, não letra). Ele brilha **uma vez** (estrelinhas e o "plim") e fica quieto. Tocar nele abre o quadro. Com missão escolhida ele some; quando a missão acaba, o relógio volta a zero.

Também tirado na rodada 2: o selinho de pegadinhas do cartão (o toque no cartão já acende a trilha). A bolinha de lado (o alvo fora da tela) só aparece **enquanto a trilha está acesa**.

## Rodada 2: três jeitos de mostrar a missão no celular
A preocupação do dono: no celular, não lotar a área de jogo (a 015 levou os botões para a roda por isso), mas **sem "só esconder tudo"**: uma experiência boa de verdade. O esboço tem os três jeitos atrás de `?esboco=guia&ux=1|2|3` (`src/esboco/guiaUx.ts`), com a mesma trilha, a mesma placa do alvo, o mesmo convite e as mesmas c3 e c6. `&convite=<s>` encurta os 2 min para filmar.

### UX1 "canto vivo"
Uma peça só no canto de cima (onde hoje fica a carteira), que muda com o momento e **mora sempre no mesmo lugar**:
- **Parada, sem missão:** só a estrela do nível (46 px). As moedinhas ficam guardadas.
- **Com missão:** a estrela com um **selinho** do desenho da missão (o passeio na c3, a obra na c6).
- **Missão escolhida no quadro:** o desenho voa do quadro para a peça, e um **balãozinho** desce embaixo dela por ~4 s (no passeio, as três bolinhas com os desenhos dos lugares; na obra, a obra e a barra); depois volta a ser selinho.
- **Moedinhas chegando** (a festa): a peça abre de lado e conta moeda por moeda; fecha ~2,5 s depois.
- **Tocar:** com missão, abre o balãozinho e acende a trilha; com o convite, abre o quadro; sem nada, o baú (como hoje). O baú também foi para a roda.
- **O ✓ do lugar:** o carimbo sai da porta e voa para a bolinha certa do balãozinho, que desce sozinho.
- **O convite:** o baú com "?" no lugar do selinho.

### UX2 "o mundo mostra"
Quase nada na tela:
- **A missão é um balão verde-água amarrado na mochila do boneco** (um fio de verdade, que balança com o andar). Dentro, o desenho de **aonde ir agora** (o sorvete, depois o pão; na obra, a obra); no passeio, três pontinhos embaixo do desenho.
- **O alvo brilha** com o desenho flutuando (a placa e o anel no chão, iguais aos da rodada 1).
- **O ✓ sai do lugar** (da porta) e voa para o balão, que dá um pulinho e troca o desenho.
- **As moedinhas** vão para um **contador pequenininho** no canto (34 px de altura).
- **Tocar no balão:** acende a trilha; com o convite (o balão aparece com o baú e o "?"), abre o quadro.

### UX3 "ajudante"
- **Um vaga-lume** nosso (desenhado no canvas: corpinho creme-dourado, barriguinha de luz, asinhas batendo, rostinho, anteninhas; brilho quente, nada de arco-íris) fica **perto da criança**, ao lado do ombro.
- **Com missão e trilha acesa:** ele leva a bolha com o desenho de aonde ir e **voa na frente, pelas pegadinhas** (uns 5 blocos), e espera se a criança parar. Deixa um rastrinho de luz.
- **Ao chegar:** dá uma voltinha em cima do lugar; o ✓ voa para ele e a bolha troca para o próximo lugar.
- **Sem missão:** descansa perto dela. **Convite:** ele segura o baú com "?" e brilha uma vez.
- **Tocar nele:** acende a trilha / abre o quadro (com o convite).
- As moedinhas vão para o contador pequenininho (como no UX2).

### Quanto da tela o HUD cobre
Medido no esboço (GPU, Cidade Grande, c3 com a escola já vista). Método: o 3D escondido, o fundo magenta, captura da tela e conta dos pixels que não são magenta (`e2e/esboco-guia-ux.spec.ts`, "cobertura"). Conta **todo** o HTML por cima do jogo: botões, bússola, minimapa, mochila, joystick, barra, a peça da missão. O joystick e a bússola, que são meio transparentes, contam inteiros. O ajudante do UX3 é 3D e entra à parte ("no mundo": a caixa do corpinho e da bolha projetadas).

**Celular deitado (844×390)**

| | Sem missão | Sem missão, com o convite | Com missão (calma, trilha acesa) | Momento mais cheio¹ |
| --- | --- | --- | --- | --- |
| **Hoje (main)** | 27,7% (o cartão sempre à vista) | — | 27,7% | 27,7% (+ o quadro abre sozinho na 1ª visita: 100%) |
| **UX1 canto vivo** | 22,6% | 22,9% | 24,0% | 26,9% |
| **UX2 o mundo mostra** | 23,0% | 24,0% | 25,2% | 25,4% |
| **UX3 ajudante** | 23,0% + 0,4% no mundo | 23,0% + 0,7% | 24,1% + 0,8% | 24,4% |

**Celular em pé (390×844)**

| | Sem missão | Sem missão, com o convite | Com missão (calma, trilha acesa) | Momento mais cheio¹ |
| --- | --- | --- | --- | --- |
| **Hoje (main)** | 22,4% | — | 22,4% | 22,4% (+ quadro na 1ª visita) |
| **UX1 canto vivo** | 18,0% | 18,3% | 19,6% | 22,1% |
| **UX2 o mundo mostra** | 18,4% | 19,4% | 20,8% | 20,7% |
| **UX3 ajudante** | 18,4% + 1,8% no mundo | 18,4% + 3,4% | 19,7% + 3,9% | 19,6% |

¹ O alvo fora da tela (a bolinha de lado acesa) e, no UX1, a peça aberta com o balãozinho.

Leitura:
- **O grosso (~22% deitado, ~18% em pé) é o HUD de base** (joystick, barra, pular/correr, bússola, minimapa, mochila, informações, roda), igual nos três. A parte da missão e da carteira custa hoje **~5 pontos** (deitado) e ~4 (em pé), e fica sempre à vista; nos três jeitos ela cai para **~0,5 a 2 pontos** na maior parte do tempo, e só sobe por alguns segundos (UX1 aberto, a bolinha de lado).
- O ganho de verdade não é só a porcentagem: é **o quadro não abrir sozinho** (hoje cobre 100% da tela na primeira visita) e **o cartão não ficar o tempo todo no canto**.
- Se quisermos ganhar mais área, o próximo passo é o HUD de base (fora desta spec): a barra de 9 lugares (~10% deitado) e a bússola (~3%), contas de caixa aproximadas.

### Leitura do esboço (recomendação)
- **UX3 "ajudante"** é o que mais conversa com quem tem 3 anos: um bichinho que vai na frente é "seguir alguém", não "ler um mapa". Ele leva o desenho de aonde ir, espera quando ela para e comemora no lugar. Custa quase nada fixo na tela. Os riscos: fica por cima de tudo (passa na frente de morador e da cabeça do boneco quando a trilha vai reto para a frente da câmera; no esboço ele voa mais alto e mais longe por isso) e, na obra, tinha que sair de cima dos blocos (agora sobe para cima da cabeça e a mãozinha desvia dele).
- **UX1 "canto vivo"** é o mais previsível e o melhor para as moedinhas (a peça abre e conta no mesmo lugar de sempre); mas é um canto, e a criança pequena olha para o meio da tela.
- **UX2 "o mundo mostra"** lê bem (o balão amarrado é bonito e diz "é seu"), mas fica sempre colado no boneco, balança junto e faz o papel do ajudante com menos graça.
- **Sugestão:** o **ajudante (UX3) para guiar** e o **canto vivo (UX1) só para a estrela e as moedinhas** (parado: só a estrela; abre para contar). O convite fica com o ajudante.

## Rodada 3: a mistura escolhida e o vaga-lume novo (esboço curto, `?esboco=guia&ux=4`)
O dono escolheu, depois da rodada 2 (com uma segunda opinião de acordo): **o vaga-lume guia** e **o canto do UX1 só para a estrela e as moedinhas**. Ele achou que o ajudante "parece uma abelha" e que quase some contra as árvores amarelas da cidade. Este esboço é só da mistura final, para ver o vaga-lume novo antes de implementar de verdade. Os UX1 a UX3 ficaram como estavam.

Decisões (rodada 3):
1. **O vaga-lume novo** (desenho nosso, no canvas): cabecinha escura com olhos grandes e claros, o colarinho laranja dos vaga-lumes de verdade, as costas escuras e fininhas, a **lanterninha verde-amarela** embaixo, que pulsa devagar (e acende forte no ✓), asinhas transparentes batendo, anteninhas finas **sem bolinha**. Nada de listra nem de corpo amarelo. Para ler no celular: **maior** (um tamanho fixo de tela, ~25% do lado menor, entre 86 e 128 px, de perto e de longe), **halo próprio** que pulsa com a lanterna e um **aro claro** por fora do contorno escuro (lê no amarelo, no verde e no cinza).
2. **Sons dele** (sintetizados no esboço, WebAudio, `src/esboco/somVagalume.ts`): **chama** (a trilha acende, e o convite), **chegou** (no lugar) e **certo** (o ✓ com a moedinha); mais a **entrega** (no fim). Curtos, de sininho, com passa-baixa; seguem o volume dos efeitos.
3. **O canto** é só a estrela do nível (parado) e abre de lado para contar quando as moedinhas chegam. O baú e o quadro moram na roda (como na rodada 2).
4. **Sem a bolinha de lado.** As pegadinhas ficam mais quietas (menores, 1,4 em vez de 1,85, e meio transparentes): quem guia é o vaga-lume.
5. **Moedinhas:** a cada ✓ uma moedinha voa do lugar com o carimbo e **fica girando em volta da lanterna**; na festa, **todas vão de uma vez** para o meio da tela, e a festa conta como hoje. O total não muda (modelo da 023 intacto; nada de moeda por ação).
6. **Nunca atravessa parede:** ele voa **pela linha da trilha** (do ombro, pelas pegadinhas, até uns 6 blocos à frente), e uma trava final não deixa entrar em bloco (escorrega pelo eixo livre). Se a criança anda **para o outro lado** (mais de meio segundo contra a trilha), ele **volta ao ombro pela própria trilha, sem insistir**, e volta a guiar quando ela anda a favor (ou toca nele).
7. **No lugar, ele mostra o gesto:** na obra (c6), ele vai para **cima do bloco azul** que a mãozinha toca e dá um "toquinho" junto com ela (a bolha some nessa hora, e ele não pega o toque: o dedo é do bloco). **Bug da rodada 2 corrigido** (em pé, a mãozinha apontava um piso entre os fantasmas e 0 de 2 blocos entravam no UX1): a mãozinha só escolhe um fantasma se o raio do dedo naquele ponto pega **esse** fantasma, a mesma conta do jogo (`fantasmaNoRaio`), sem outro fantasma na frente nem bloco no caminho.
8. **A câmera vira uma vez só**, quando a criança acende a trilha (no "brincar" ou no toque nele), devagar (1,5 s, entra e sai macio). Nada de virar ao chegar, nem quando a trilha pula sozinha para o próximo lugar.
9. **Com amigos:** cada um vê o vaga-lume do amigo **só descansando no ombro** dele (como um bichinho de estimação). O voo, a bolha, as pegadas e a trilha aparecem **só na tela de quem tem a missão** (como a trilha da rodada 1). Fica para a implementação (vai pela rede só "tem vaga-lume", nada da missão).

Continua: o quadro não abre sozinho; o convite de ~2 min com o vaga-lume segurando o baú com "?", que brilha uma vez (agora com o som "chama"); o desenho do passeio na c3; o posto do pedreiro fora do tapume.

### O que o esboço da rodada 3 mostrou (GPU, Cidade Grande, `e2e/esboco-guia-ux.spec.ts` com `GUIA_UX=4`)
- **c3, celular deitado (844×390), do começo ao fim:** entra, nada abre; o convite com o vaga-lume aos 9 s (encurtado); o quadro pela roda; "brincar" acende a trilha (a câmera vira uma vez); a criança anda **para o outro lado** e ele **volta ao ombro** (`guia > volta`), depois volta a guiar; sorveteria em 7,3 s e padaria em 13,7 s (a escola já vista); uma moedinha junta nele a cada ✓; na festa, as que ele juntou vão de uma vez e o canto abre e conta (0 → 3, o mesmo total de hoje). **0 quadros com ele dentro de bloco** (medido a cada quadro).
- **c6, celular em pé (390×844):** chegou ao canteiro 4 em 24,5 s. Sem a virada da câmera ao chegar, os blocos de baixo ficaram fora da tela: o vaga-lume **foi para cima do bloco** mais perto; no teste a criança "olha para ele" (arrasta a câmera até ele, 1,2 s) e aí a mãozinha aparece **embaixo dele**, no mesmo bloco. **2 de 2 blocos postos** nos toques onde ele mostrou.
- **Tamanho:** 98 px de tela nos dois jeitos do celular (o da rodada 2 tinha ~30 px de corpinho). Contra as árvores amarelas ele lê pelo corpo escuro e pelo aro claro (`vagalume-cidade.jpg`).
- **Trilha para trás da câmera** (quando ela pula sozinha para o próximo lugar, sem virar a câmera): ele não some; para na beirada da tela, do lado da trilha, e espera ela virar.
- **Som:** os quatro sons tocam nos momentos certos (o vídeo leva o som renderizado nos mesmos instantes; amostra separada em `vagalume-sons.mp3`).

Para a implementação (achados):
- **Ao chegar na obra sem virar a câmera**, a criança precisa olhar para o vaga-lume. Se na rodada em família ela não olhar, a saída é ele "puxar" o olhar (voar um pouco para o lado da obra e voltar) ou uma virada só de alguns graus; nada de virar a câmera inteira.
- **A mãozinha só mostra bloco da camada de baixo** e só onde o raio do dedo pega aquele bloco (era o bug da rodada 2: ela mostrava um bloco de cima, sem nada embaixo, e o toque não fazia nada).
- **Em pé**, a bolha com o desenho fica perto da cabeça do boneco; na versão de verdade, a bolha pode ir para o lado do vaga-lume quando ele está no ombro.

## Esboço, rodada 1 (14 nov 2026, `?esboco=guia`, `src/esboco/guiaMissao.ts`)
Rodou no jogo de verdade (motor, mundo, núcleo, cartão e quadro da 023), na Cidade Grande, com a c3 e a c6. Vídeos e capturas no relatório visual.

1. **Trilha de pegadinhas** verde-água, deitadas no chão, pé esquerdo e pé direito, com borda escura (lê na calçada clara e na grama). Diferente das estrelinhas douradas do amigo (021): outra cor, outra forma, no chão e não no ar. Nada de arco-íris.
   - **Acende** quando a criança aceita a missão no quadro ("brincar") ou toca no cartão.
   - **Uma onda de passinhos** corre para a frente (o sentido); as de trás somem enquanto ela anda.
   - **Some** quando ela chega; um toque no cartão acende de novo.
   - **Vai pelas calçadas e atravessa na faixa** (a rede dos moradores da 014). Da criança até a calçada mais perto, a busca a pé da 021 (contorna prédio, morro e água).
2. **Placa do alvo:** o mesmo desenho do cartão (o pão, a escola, o sorvete, a obra) num balão com rabinho, flutuando em cima do lugar, sempre à vista (por cima dos prédios). Fora da tela, uma bolinha com o desenho e uma setinha fica na lateral, do lado do alvo.
3. **Ao chegar:**
   - **c3:** o carimbo verde de "feito" pula na porta e voa para a bolinha **daquele** lugar no cartão (com ✓); a trilha pula para o próximo lugar.
   - **c6:** a câmera vira para a obra e a **mãozinha** (desenho nosso) vem, toca num bloco azul alcançável e uma ondinha verde-água sai do dedo. Mostra duas vezes; volta com calma se a criança ficar ~8 s parada sem pôr bloco. Nunca trava nada, nunca aponta para o pedreiro nem para o próprio boneco.
4. **O cartão:** um brilho verde-água enquanto a trilha está acesa (o selinho de pegadinhas saiu na rodada 2).

## Experiência medida (para não frustrar)
Medido no esboço (Cidade Grande, semente 1337, nascimento na praça, celular deitado 844×390, placa de vídeo):

**Andando de verdade pela trilha** (controle de verdade, joystick inteiro, sem correr, a partir do toque em "brincar"):

| Missão | Trecho | Tempo |
| --- | --- | --- |
| c3 | praça → sorveteria | 7 s |
| c3 | sorveteria → padaria | 14 s |
| c3 | padaria → escola | 31 s |
| c3 | missão inteira, com os carimbos e a festa | 72 s |
| c6 | praça → canteiro 4 | 25 s |
| c6 | chegou → mãozinha | 1,2 s |
| c6 | 4 toques onde a mãozinha mostrou | 4 blocos postos |

**Simulação nos blocos de verdade, do nascimento até cada alvo.** Uma criança a 70% da velocidade de andar (3 blocos/s), teto de 5 min, 40 crianças "sem nada" por alvo:
- **com a trilha:** o caminho pelas calçadas;
- **só a placa:** vai reto para ela e escorrega de lado quando bate;
- **sem nada:** passeia reto, vira de vez em quando e quando bate, e vai ao lugar quando chega a 12 blocos dele.

| Alvo | Com a trilha | Só a placa | Sem nada: acharam em 5 min | Sem nada: mediana |
| --- | --- | --- | --- | --- |
| padaria (atrás da praça) | 21 s | não chega (empaca no prédio) | 4 de 40 (50 a 83 s) | mais de 5 min |
| escola (ponta sul) | 42 s | não chega | 3 de 40 (158 a 244 s) | mais de 5 min |
| sorveteria (vizinha da praça) | 13 s | 14 s | 25 de 40 | 155 s |
| canteiro 4 (outro lado do parque) | 39 s | 29 s | 20 de 40 | mais de 5 min |

Leitura: sem guia, a criança acha a sorveteria vizinha por sorte e quase nunca a padaria (que fica atrás da praça, do outro lado do quarteirão) ou a escola. Só a placa, sem pegadas, empaca atrás dos prédios. A trilha leva a todos em menos de 45 s.

Medidas que precisam passar antes de fechar:
- **A trilha nasce em até 300 ms** do toque em "brincar" ou no cartão (a busca anda em fatias de 4 ms, como a 021).
- **Tempo até o alvo com a trilha** no ritmo de criança (joystick, sem correr): c3 inteira em até 2 min; c6 em até 45 s. Teste de tela andando pelo controle de verdade.
- **Sem trilha, para comparar:** a simulação nos blocos de verdade (criança que passeia e vira quando bate) mostra quantas vezes ela acha o lugar em 5 min. A trilha tem que reduzir o tempo mediano em pelo menos 5×.
- **Mãozinha:** aparece em até 1,5 s depois de chegar, num bloco azul que o dedo alcança, longe do HUD (nada embaixo da bússola, do minimapa, do cartão ou da barra); o toque onde ela mostrou põe o bloco (teste de tela: 3 toques, 3 blocos).
- **Nada tapa o HUD:** a bolinha de lado e a mãozinha nas três telas (1280×720, 844×390, 390×844), teste de caixas como na 021 e na 023.
- **Legível sem ler:** revisão jogando com o texto escondido, c3 e c6, celular e computador.
- **Desempenho:** a trilha custa 2 chamadas de desenho (pegada e borda, instâncias finas) e a placa 2; até 420 pegadas. Meta da 012 no celular de teste.
- **Rodada em família** antes de fechar.

## O resolvedor de alvo (todas as missões)
Cada missão diz **aonde** e **o que fazer lá**. O esboço fez só "obra" e "lugares"; a spec generaliza com uma peça pura (`alvoDaMissao`), que devolve um **lugar a pé** (a frente na calçada e os passos até a porta, como os moradores) ou um ponto no mundo, mais a **dica de chegada**:

| Tipo | Alvo | Dica ao chegar |
| --- | --- | --- |
| **obra** (c1, c2, c4, c6–c8) | entrada do tapume do canteiro n | câmera para a obra, mãozinha tocando um bloco azul |
| **lugares** (c3) | o lugar ainda não visto mais perto **pela calçada** | carimbo ✓ na porta, voa para a bolinha certa |
| **item: colher** (r1, r7) | a planta madura mais perto (o núcleo sabe a lavoura; r7: só a da criança) | mãozinha segurando na planta |
| **item: plantar** (r3) | a terra arada livre mais perto, ou o sitiante | mãozinha com a semente tocando a terra |
| **item: pegar ovo** (r6) | o ninho com ovo mais perto (galinheiro) | mãozinha pegando o ovo |
| **item: fazer pão** (r5) | a bancada mais perto (ou a do sitiante) | a bancada pisca, mãozinha abrindo |
| **bicho** (r2, r4) | o bicho do tipo mais perto que ainda não comeu (60 s) | mãozinha dando a comida da mão |
| **evento: troca** (c5 com a padeira) | a padeira (morador que anda): alvo que se move, a trilha refaz a cada 1,2 s, como a do amigo | mãozinha tocando na padeira |

Regras:
- **Alvo que se move** (bicho, morador): refaz como a 021 (saiu da trilha, ou o alvo andou mais de 6 blocos).
- **Sem alvo** (nenhuma planta madura, nenhum ovo): a trilha vai para quem ajuda (o sitiante, o pedreiro), e a placa mostra a ampulheta; nada de trilha para lugar nenhum.
- **Missão "devagar"** (r6, r7): a trilha só acende pelo cartão, nunca sozinha.
- **Dois alvos abertos:** a trilha é sempre da missão do cartão (a fixada).

## Cuidados legais (ver `.sdd/cuidados-legais.md`)
- **Sem dado novo:** a trilha usa só a posição de jogo no aparelho; nada sai do jogo. Os lugares vistos já são do núcleo (`extras.alma`); a spec só manda a lista deles na vista do cartão (hoje só vai o número).
- **Sem pressão:** a trilha nunca acende sozinha fora do "brincar" e do toque no cartão; o quadro não abre sozinho; o convite só aparece depois de ~2 min brincando, brilha uma vez e fica quieto; nada pisca para chamar a criança de volta, nada de contagem.
- **Arte original:** pegadas, placa, carimbo e mãozinha desenhados no projeto.
- **Atravessar a rua:** a trilha cruza na faixa (a rede dos moradores). É de brincadeira, mas não ensina o contrário.

## Testes
- **Unidade (Vitest):** `alvoDaMissao` para cada tipo; lugar mais perto pela calçada; bolinha certa no passeio; mãozinha nunca fora da área segura (a conta pura); a rota pelas calçadas começa e termina dentro do lote certo.
- **Rodada 2 (esboço):** `e2e/esboco-guia-ux.spec.ts`: o roteiro inteiro em cada jeito (nada abre ao entrar; convite; quadro; c3 com ✓ e moedinhas), a c6 pela roda do menu em pé (2 blocos postos onde a mãozinha mostrou, nos três), e a medida da cobertura.
- **Tela (Playwright, GPU):** c3 inteira e c6 até 3 blocos no toque, andando pelo controle de verdade; trilha nasce em até 300 ms; nada tapa o HUD; a trilha some ao chegar e volta com o toque no cartão.
- **Capturas e vídeos** para o relatório visual.

## Perguntas para o dono (rodada 2, respondidas na rodada 3)
Vídeos e folha de contato no relatório visual da rodada 2 (`030b`).
1. **Qual jeito?** (recomendação do esboço: **UX3 "ajudante", com a peça do UX1 no canto no lugar do contador**; ver abaixo). Ou um jeito só, como está?
2. **O baú** (a carteira) foi também para a roda do menu, porque no UX1 tocar na peça com missão acende a trilha. Pode?
3. **Moedinhas "saindo da coisa que ela fez"** (UX2): hoje (023) a moeda só vem quando a missão acaba, então elas saem do último lugar/da festa. Quer moedinhas pequenas por ação (cada bloco da obra, cada trigo colhido)? Isso mexe no modelo da alma (023) e na conta de 3,6 moedas por missão.
4. **O vaga-lume:** a cara está boa? Com antenas e corpo amarelo ele lembra um pouco uma abelhinha; dá para puxar mais para vaga-lume (corpo escuro e a barriguinha de luz maior).
5. **O convite** conta 2 min só com o jogo à vista (painel aberto não conta) e zera quando a missão acaba. Assim?
6. **O balão (UX2) e o vaga-lume (UX3) com amigos:** só na tela de cada um (como a trilha), ou os amigos veem o ajudante dos outros?

## Fora desta parte
- Os outros mundos (026, 027): o resolvedor vale para eles, mas cada um entra com a sua spec.
- Voz ("vamos à padaria!"): sem texto nem voz nesta parte.

## Riscos
- **Rota pelas calçadas fora da cidade** (Rancho): o Rancho não tem rede de calçadas; ali vale a busca a pé da 021 (e a trilha pode cortar pela roça). Esboçar no Rancho antes de fechar.
- **Moradores parados na calçada** emperram a criança (visto no esboço com a busca pelos blocos, que entrava num beco). A rota pelas calçadas resolveu; ainda pode acontecer na porta da loja.
- **Câmera apertada** dentro do tapume (pedreiro, tapume e boneco juntos): ver a pergunta 4.
