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

## Esboço (14 nov 2026, `?esboco=guia`, `src/esboco/guiaMissao.ts`)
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
4. **O cartão:** um selinho de pegadinhas no canto (tocar = trilha) e um brilho verde-água enquanto a trilha está acesa.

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
- **Sem pressão:** a trilha nunca acende sozinha fora do "brincar" e do toque no cartão; nada pisca para chamar a criança de volta, nada de contagem.
- **Arte original:** pegadas, placa, carimbo e mãozinha desenhados no projeto.
- **Atravessar a rua:** a trilha cruza na faixa (a rede dos moradores). É de brincadeira, mas não ensina o contrário.

## Testes
- **Unidade (Vitest):** `alvoDaMissao` para cada tipo; lugar mais perto pela calçada; bolinha certa no passeio; mãozinha nunca fora da área segura (a conta pura); a rota pelas calçadas começa e termina dentro do lote certo.
- **Tela (Playwright, GPU):** c3 inteira e c6 até 3 blocos no toque, andando pelo controle de verdade; trilha nasce em até 300 ms; nada tapa o HUD; a trilha some ao chegar e volta com o toque no cartão.
- **Capturas e vídeos** para o relatório visual.

## Perguntas para o dono
1. **Tocar no cartão acende a trilha**, e o quadro de missões passa a abrir só pela roda do menu (e sozinho na primeira visita). Ou o toque no cartão abre o quadro e a trilha acende ao fechar?
2. **A câmera vira sozinha** para as primeiras pegadas (ao acender) e para a obra (ao chegar). Ajuda muito a quem tem 3 anos, mas mexe na câmera que a 022 deixou firme. Pode?
3. **Pegadinhas verde-água** ou setinhas no chão? (o esboço usou pegadinhas: "anda por aqui" sem ler.)
4. **O pedreiro na frente da obra:** mudar o posto dele para o lado do tapume (fora da frente dos blocos), ou deixar e só fazer a mãozinha desviar dele?
5. **A figura da c3:** trocar o sorvete do álbum e da festa por um desenho de "passeio" (os três lugares juntos ou um mapinha), para não confundir com a c6?
6. **Trilha também na nuvem** (com amigos): a de cada criança só na tela dela, como a do amigo?

## Fora desta parte
- Os outros mundos (026, 027): o resolvedor vale para eles, mas cada um entra com a sua spec.
- Voz ("vamos à padaria!"): sem texto nem voz nesta parte.

## Riscos
- **Rota pelas calçadas fora da cidade** (Rancho): o Rancho não tem rede de calçadas; ali vale a busca a pé da 021 (e a trilha pode cortar pela roça). Esboçar no Rancho antes de fechar.
- **Moradores parados na calçada** emperram a criança (visto no esboço com a busca pelos blocos, que entrava num beco). A rota pelas calçadas resolveu; ainda pode acontecer na porta da loja.
- **Câmera apertada** dentro do tapume (pedreiro, tapume e boneco juntos): ver a pergunta 4.
