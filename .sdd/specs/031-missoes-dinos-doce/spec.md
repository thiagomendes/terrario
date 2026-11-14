---
id: 031-missoes-dinos-doce
title: 'Missões da Era dos Dinos e do Doce Reino: ovinhos, capim, fósseis e bolo, com o guia da 030'
status: DRAFT
base_branch: main
branch: feat/031-missoes-dinos-doce
created_at: 2026-11-14T20:00:00Z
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
A 023 deu missões, moedinhas, nível e banca só a dois mundos: a Cidade Grande (c1…c8, obras e passeio) e o Rancho Alegre (r1…r7, roça e bichos). A 030 fez a criança **chegar** ao lugar sem ler (trilha de pegadinhas, placa, selinho, brilho, mãozinha). Na Era dos Dinos e no Doce Reino a criança entra e não tem nada a buscar: o quadro de missões nem aparece na roda.

**O que existe de verdade nesses mundos** (lido no código, não inventado):

| | Era dos Dinos (`src/temas/era-dos-dinos`) | Doce Reino (`src/temas/doce-reino`) |
| --- | --- | --- |
| Bichos (papel) | pescoçudo-filhote (cervo, come capim-dourado), lagartixa-pula-pula (coelho, come sementes), raptorzinho (raposa, doma com bagas), peixe-couraça, morcegossauro (noite) | ovelha de marshmallow (cervo, come broto-doce), coelho de gelatina (coelho), cãozinho de biscoito (raposa, doma com balinhas), peixe-bala, fantasminha de alcaçuz (noite) |
| Povoado | acampamento dos paleontólogos: tendas, módulo, marco **esqueleto**; ferramenteira, cozinheiro, montadora de tendas | vilarejo dos confeiteiros: casinhas de pão de mel, forno-cúpula, pote redondo, marco **fonte de chocolate**; colhereira, confeiteiro, construtor de casinhas |
| Estrutura rara | **ninho** (anel de pedra com ovos de pedra lisa e o baú) | casinha |
| Blocos do tema | rocha com ossos fósseis, rocha com amonites, veio de âmbar, fardo de capim-dourado, leque de ginkgo, magnólia, tocha de resina, ninho de folhas | bolo com chantilly, fondant (8 cores), vela de aniversário, pote de geleia brilhante, flor de confeito, arbusto de balinhas, tablete de caramelo |
| Itens | ovinho de dino, capim-dourado, bagas, osso fóssil, âmbar | ovinho de chocolate, broto-doce, balinhas de fruta, pão de ló |

A mecânica de baixo já existe: dar comida e criar bicho (013, `criou:<tipo>`), domar o papel raposa, item no chão que vem para a mochila ao chegar perto, quebrar bloco, trocar com morador (`trocou:<profissão>`), o guia da 030 (`criarGuiaMissao`) e a festa da 023.

## Objetivo
Uma criança de 3 a 4 anos, sem ler, entra na Era dos Dinos ou no Doce Reino, abre "Missões" na roda, toca no "brincar", **segue a trilha, faz a coisa e ganha as moedinhas** sem ajuda de adulto, com o mesmo jeito da Cidade e do Rancho. Poucas missões, bem acabadas.

## Esboço (`esboco/missoes-dinos-doce`, `?esboco=missoes`)
Rodou no jogo de verdade (motor, núcleo, bichos, itens e blocos de verdade), com o guia da 030 de verdade e a festa da 023. **O que é de mentirinha no esboço:** a conta das missões e as moedinhas ficam na página (o núcleo não sabe destas missões); o canto das missões é posto perto de onde a criança nasce, aplainando o chão na hora. O resolvedor de alvo do esboço entrou no guia por um gancho opcional (`FonteGuia.alvo`, 5 linhas em `src/render/guiaMissao.ts`); nada no núcleo nem na rede.

Filmadas de ponta a ponta (quadro → trilha → ação → ✓ → festa com moedinhas): **d1, d2, d3** e **e1, e2**. Só na spec (desenho na folha de contato, sem esboço): d4, e3, e4.

## As missões propostas
Mesma escala de moedinhas das de hoje (3 a 5 por missão; a Cidade tem 30 e o Rancho 25). **15 por mundo**, com 4 missões cada. Prêmio só no fim, mostrado antes; nada sorteado, nada de prazo.

### Era dos Dinos
| | Desenho (cartão) | Alvo (o guia acha) | Ação no lugar | Prêmio | O que já existe / o que é novo |
| --- | --- | --- | --- | --- | --- |
| **d1 Ovinhos do ninho** | o ninho com 3 ovinhos pintados; selo da mãozinha "pegar" | o ovinho mais perto ainda no chão (um por vez); a placa mostra o ovinho | andar até o ovinho: ele vem para a mochila sozinho (✓ em cada um) | 3 moedinhas | o item ovinho e a coleta existem. **Novo:** os 3 ovinhos nascem em volta do ninho do canto das missões (uma vez por criança) e a conta `coletou:ovo:ninho`; **o ovinho pintado de verde** (hoje o modelo é o ovo creme da galinha, não combina com o cartão) |
| **d2 Capim para 2 pescoçudos** | a cabecinha do pescoçudo; selo do capim-dourado | o pescoçudo mais perto ainda sem comida (alvo que anda, como a padeira da c5) | ao chegar, o capim aparece na mão; tocar no pescoçudo: corações e ✓; a trilha pula para o outro | 3 moedinhas | dar comida e `criou:cervo` existem (é a r4 com outro bicho). **Novo:** o capim vem na mão ao chegar (como os blocos da obra), e dois pescoçudos moram no pasto do canto |
| **d3 Fósseis na areia** | a rocha com o osso; selo do pincel | a caixa de areia da escavação | tocar em cada rocha de osso: ela some com um pó, o osso voa para o selinho (✓ em cada uma) | 4 moedinhas | o bloco "rocha com ossos fósseis" existe. **Novo:** a caixa de areia com 3 rochas e a cerquinha de gravetos, e a conta `escavou:fossil` |
| **d4 Amigo de penas** | o raptorzinho azul; selo das bagas | o raptorzinho mais perto (alvo que anda) | ao chegar, as bagas na mão; tocar nele: ele vira amigo e segue | 5 moedinhas e o **capuz de pescoçudo** (fantasia) | domar o raptorzinho existe. **Novo:** a conta `domou:raposa`, um raptorzinho que mora no canto e a fantasia (modelo 3D, como as da 017) |

**Banca da Era dos Dinos** (blocos do tema, preço fixo): magnólias ×6 (3), tochas de resina ×6 (3), leque de ginkgo ×8 (4), ninho de folhas ×1 (4), âmbar que brilha ×4 (5).

### Doce Reino
| | Desenho (cartão) | Alvo (o guia acha) | Ação no lugar | Prêmio | O que já existe / o que é novo |
| --- | --- | --- | --- | --- | --- |
| **e1 Bolo de aniversário** | o bolo de chocolate e chantilly com a vela; selo da colher de pedreiro | a mesa do bolo (de frente, do lado de quem vem) | tocar nos fantasmas: chocolate embaixo (4), chantilly em cima (4), a vela (1); a mãozinha mostra o da camada de baixo | 4 moedinhas | os blocos (fondant de cacau, bolo com chantilly, vela) existem; os fantasmas e a mãozinha são os da obra da 014/030. **Novo:** uma "obra" fora da cidade (a mesa do bolo no canto, 9 blocos) |
| **e2 Broto-doce para 2 ovelhas** | a ovelha de marshmallow; selo do broto-doce | a ovelha mais perto ainda sem comida | igual à d2 | 3 moedinhas | igual à d2. **Novo:** o ícone do broto-doce (hoje a figura do item é o feixe dourado do trigo, igual ao capim dos Dinos) |
| **e3 Passeio doce** | fonte de chocolate, forno-cúpula e pote de biscoitos | o lugar ainda não visto mais perto (como a c3) | chegar em cada um (✓) | 3 moedinhas | o vilarejo existe. **Novo:** os "lugares" de um povoado (hoje só a cidade tem). Depende de o vilarejo estar perto (ver perguntas) |
| **e4 Pão de ló do confeiteiro** | o pão de ló; selo "pegar" | o confeiteiro (alvo que anda; a placa na cabeça dele, como a padeira) | tocar nele: a troca já vem pronta | 5 moedinhas e o **avental de morango** (fantasia) | trocar com morador e `trocou:cozinheiro` existem (é a c5). **Novo:** o confeiteiro mora na barraquinha do canto e a fantasia |

**Banca do Doce Reino:** flor de confeito ×6 (3), velas de aniversário ×4 (3), bolo com chantilly ×8 (4), arbusto de balinhas ×4 (4), pote de geleia que brilha ×4 (5). Nada de fondant de várias cores junto (sem arco-íris em produto).

## Onde as missões moram: o canto das missões (proposta)
Hoje o acampamento e o vilarejo ficam em regiões de 128 blocos e podem estar a mais de 100 blocos do nascer. O esboço mostrou que trilhas curtas (8 a 15 blocos) são o que a criança acompanha. Proposta: **um canto das missões gerado junto do nascer** (de 10 a 18 blocos dele, sempre o mesmo para a mesma semente, protegido como os canteiros da cidade pela 016):
- **Era dos Dinos, "acampamento-mirim":** o ninho (anel de fardos de capim-dourado com fundo de ginkgo), a caixa de escavação com 3 rochas de osso e o pasto dos dois pescoçudos;
- **Doce Reino, "confeitaria ao ar livre":** a mesa do bolo (tablete de caramelo 4 × 4), o pasto das ovelhas e a barraquinha do confeiteiro.

A outra saída é levar o nascer para perto do acampamento e do vilarejo (como o Rancho faz com o sítio), mas isso muda onde nasce quem já tem mundo salvo.

## O resolvedor de alvo
`alvoDaMissao` ganha o canto das missões (o resto do guia da 030 não muda: a busca a pé da 021 alisada, as pegadas, a placa, a virada macia, o brilho):

| Missão | Alvo | Chegou |
| --- | --- | --- |
| d1 ovinhos | o ovinho mais perto ainda no chão; fica até ser pego | a 1,3 bloco (o item já veio para a mochila) |
| d2, e2 dar comida | o bicho do pasto ainda sem comida (alvo que anda, refaz a trilha depois de 4 blocos) | a 3 blocos (a comida aparece na mão) |
| d3 fósseis | a caixa de escavação, na beira do lado de quem vem | dentro da caixa ou a 2,4 blocos |
| e1 bolo | a mesa do bolo, na beira do lado de quem vem | dentro da caixa da mesa ou a 2,4 blocos |
| d4, e4 | o raptorzinho / o confeiteiro (alvo que anda) | a 3 blocos |
| e3 passeio | o lugar do vilarejo ainda não visto mais perto | dentro do lote |

## O que muda no núcleo (por isso é spec, não esboço)
- **O núcleo precisa saber que mundo é:** hoje `mundoAlmaDaPlanta` só reconhece a planta do povoado (cidade e sítio). Dinos e Doce usam a planta "vila" como Bruma, Mata e as outras. Proposta: um campo `alma` no estilo do mundo (`'era-dos-dinos' | 'doce-reino'`), passado pelo `estiloSeguro` como as outras formas. É estilo que vem da nuvem: **confirmar se mexe na paridade e no `VERSAO_REDE`**.
- **Contas novas:** `coletou:ovo:ninho`, `escavou:fossil`, `domou:raposa` e a obra do bolo fora da cidade. As de dar comida e trocar já existem.
- **O canto das missões na geração do mundo**, com a proteção da 016 (ninguém quebra o ninho nem a mesa; a escavação e o bolo aceitam só a missão).
- **A comida e as bagas na mão ao chegar** vêm do núcleo (como os blocos da obra), só para quem tem a missão.

## Experiência medida no esboço
Celulares deitados (844×390), placa de vídeo, andando pela trilha com o joystick de verdade:
- Do primeiro toque na roda até a festa acabar: **d1 + d2 juntas em 36 s**, **d3 em 18 s**, **e1 + e2 juntas em 44 s** (com o quadro, as duas festas e os toques no ritmo de criança). O canto fica a 8–17 blocos do nascer: cada trecho de trilha levou de 0,5 a 2 s andando.
- O que o esboço mostrou de ruim: na mesa do bolo a cabeça do boneco tapava os fantasmas (resolvido com uma virada macia de 1 s que deixa a mesa à direita e um pouco de cima); a placa fica em cima do bolo e tapa a vela (na de verdade, a placa sobe ou some ao chegar); a segunda ovelha às vezes fica atrás da primeira e o toque pega a que já comeu.
- A trilha nasce e a placa aparece em todas; com amigos, nada muda da 030 (só na tela de quem tem a missão).

Medidas que precisam passar na de verdade (além das da 030):
- **Cada missão em até 2 min** no ritmo de criança, contando do "brincar".
- **A mãozinha** aparece em até 1,5 s ao chegar no bolo, na escavação e no bicho, num ponto que o dedo alcança, longe do HUD; o toque onde ela mostrou funciona.
- **O ovinho e a rocha de osso** se veem de 10 blocos (tamanho e brilho), de dia e no fim da tarde.
- **Nada tapa o HUD** nas três telas, a tela fica limpa (o selinho e a estrela).
- **Rodada em família** antes de fechar.

## Com amigos
Como a 030: trilha, placa, selinho e mãozinha só na tela de quem escolheu. Os ovinhos e as rochas são **de cada criança** (cada uma tem os seus 3); a mesa do bolo é uma por mundo e conta para quem pôs os blocos (como a obra da 014). Os bichos do pasto são do mundo: alimentar o que o amigo já alimentou não conta de novo antes de 1 minuto (a regra da 023).

## Cuidados legais (ver `.sdd/cuidados-legais.md`)
- **Sem pressão:** nada de prazo, contagem, estoque que gira ou prêmio sorteado; o prêmio é mostrado antes e chega só no fim da missão. Nada pisca para chamar a criança.
- **Sem dado novo:** nada sai do aparelho além do que a 023 já manda.
- **Arte e som originais:** os desenhos (ninho, ovinho pintado, pescoçudo, rocha com osso, pincel, raptorzinho, bolo, ovelha, fonte, forno, pote, pão de ló, confeiteiro, capuz, avental) foram feitos aqui; os modelos novos também serão. Nada de arco-íris (o fondant colorido não vai à banca em pacote de cores).
- **Conteúdo do tema:** nada destes mundos vai para os outros (o capim e o broto-doce são o mesmo item por baixo, mas cada mundo mostra o seu).

## Riscos
- **O núcleo saber o mundo** (o campo novo no estilo) pode tocar a paridade e a versão da rede.
- **O canto das missões perto do nascer** muda a geração em volta do nascer dos mundos já salvos (árvores e mato somem ali). Pode valer só para mundos novos, ou aparecer só na primeira vez que a criança abre "Missões".
- **Bicho que anda:** sem comida na mão ele passeia; com a comida ele segue a criança (bom), mas antes da comida a trilha persegue o bicho. No esboço ficou bem porque a comida só aparece ao chegar.
- **O toque no bicho** precisa da mira certa no celular; quando a criança erra, o toque vira "pôr bloco" ou "bater" (bater com a mão vazia). Por isso a comida já vem na mão.
- **Ovinho genérico:** o modelo do ovo no chão é o da galinha; sem o ovinho pintado, o cartão e o mundo não batem.

## Perguntas para o dono
1. **Quatro missões por mundo** (como no esboço) ou três (tirar d4 e e3, que precisam de mais coisa nova)?
2. **Onde moram:** o canto das missões perto do nascer (trilha curta) ou dentro do acampamento e do vilarejo (mais longe, e o nascer muda de lugar)?
3. **A comida na mão ao chegar** (o esboço) ou a criança pega o capim na moita antes (mais um passo)?
4. **Escavar:** um toque tira a rocha (o esboço) ou segurar o dedo, como quebrar bloco no jogo?
5. **Fantasias de prêmio:** o capuz de pescoçudo e o avental de morango (uma por mundo, na última missão), ou só moedinhas por enquanto?
6. **e3 passeio pelo vilarejo:** fica (se o vilarejo estiver longe, a trilha fica comprida) ou troca por outra coisa da confeitaria?
7. **Os ovinhos voltam?** Depois de pegos, aparecem de novo (bis) ou a d1 é uma vez só?

## Fora desta parte
- Os outros mundos (Bruma e Luz, Mata Encantada, Planeta Vivo, Lua, 026, 027, 028).
- A confeitaria completa da 018 (forno de doces, receitas): aqui só o bolo de montar.
- Voz e texto: nada de palavra na tela.
