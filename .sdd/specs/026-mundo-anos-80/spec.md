---
id: 026-mundo-anos-80
title: 'Festival Trovão: o mundo do rock dos anos 80, de brinquedo, já nascendo completo'
status: DRAFT
base_branch: main
branch: esboco/mundo-anos-80
created_at: 2026-11-13T17:00:00Z
test_command: npx vitest run
checks:
- name: typecheck
  command: npx tsc --noEmit -p .
  blocking: true
- name: build
  command: npm run build
  blocking: true
full_test_command: npx vitest run && scripts/e2e-gpu.sh
---
## Contexto
O dono, em 13 nov 2026, pediu um mundo "voltado aos anos 80, uma pegada dos looks dos anos 80". Os exemplos dele foram o roqueiro cabeludo do heavy metal com faixas no braço, o pessoal do flashdance e um palco colorido, "na pegada infantil, brinquedo".

Em 14 nov 2026 ele pediu mais:
- **Puxar este mundo agora,** antes das missões dos outros mundos: "aí ele já nasce com missões, e tudo mais que os mundos completos já têm, ex: rancho, cidade".
- **Mais heavy metal,** "tipo Rock in Rio, aquelas coisas que estavam acontecendo nos anos 80", com o clima nostálgico da época, mas de brinquedo.
- **Um personagem marcante** inspirado no vocalista de metal dos anos 80: cabelão, faixas no braço, munhequeira, jaqueta de tachinha, calça justa, tênis de cano alto, pose de quem canta com energia. Ele vira o morador-símbolo do mundo e também uma fantasia para a criança. Não pode ser nenhum cantor de verdade.
- **Muitas cores, como nos anos 80.** Pode neon e várias cores na mesma roupa. Só não pode o que lê como arco-íris ou símbolo do orgulho: camiseta listrada de arco-íris, o espectro em ordem (vermelho, laranja, amarelo, verde, azul, roxo) em faixas, bandeira de arco-íris. O arco-íris do céu continua liberado.
- **"Capricha, quero que esse seja o melhor mundo do jogo, o mais caprichado, nostálgico."**

**Rodada 2 (14 nov 2026):** o dono viu a primeira rodada, ouviu uma segunda opinião e decidiu: o nome **Festival Trovão** (o raio é a logo), o Show da Vila com acertos, a f2 como "levar as lhamas para o show", o vocalista com cabelão maior que balança e bate cabeça, mais metal e menos pop (grafite, cromo, brim, vermelho e azul-elétrico; o rosa só na dançarina e na pista), a noite escura de verdade no chão, **patins de graça neste mundo**, 4 brinquedos de tocar no lugar do fliperama jogável, e tudo do tema só neste mundo. Esta versão da spec já traz tudo isso.

Este documento é o **esboço** para o dono aprovar: inventário do que um mundo completo tem, proposta, cortes, impacto na rede, fases e perguntas. Nada do mundo de verdade foi implementado ainda.

**O esboço** (`esboco/mundo-anos-80`, `?esboco=anos80`) roda no motor de verdade, num palco à parte que o jogo nunca baixa:
- `src/esboco/anos80.ts`: o festival;
- `src/esboco/anos80Arte.ts`: os desenhos das missões, da banca e das fantasias;
- `src/esboco/anos80Ui.ts`: o quadro, a banca e a festa, com as peças de verdade da 023 e da 031.

As capturas saem de `e2e/esboco-anos80.spec.ts` (`ESBOCO_80=1`, na placa de vídeo) e ficam em `referencia/imagens/`. A amostra de música está em `referencia/sons/festival-demo.mp3`, e a partitura em `referencia/fontes/compor_festival.py`.

## Pesquisa de atmosfera (como cada coisa vira brinquedo)
De memória da época e da imagem que ficou dos grandes festivais de rock dos anos 80 (o de 1985 no Rio, o primeiro grande do Brasil, é o retrato que os pais guardam). Nada copiado de nenhum festival, banda ou artista.

| O que marcava | Como fica no jogo, de brinquedo |
| --- | --- |
| **Palco gigante ao ar livre:** torres de andaime e treliça de metal dos lados, a grade de luzes por cima, paredes de caixas de som, fumaça, a passarela no meio do povo | O **Palco Trovão**, o prédio-símbolo do mundo: tablado grafite com fita no chão e beira vermelha, a **passarela** que entra na plateia (onde o vocalista canta), fundo grafite com o **raio de neon da logo** (cromo, vermelho e amarelo) e um arco de lâmpadas redondas de uma cor só, torres de treliça cromada com flâmulas do raio, 8 holofotes coloridos que varrem e o **siga-me** branco quente no vocalista, caixas de som penduradas (2 × 4 de cada lado). A fumaça vira nuvenzinha macia, rente ao chão. |
| **Pirotecnia e chuva de papel** | **Faíscas de brinquedo:** chafarizes de estrelinhas frias que sobem e caem, sempre para cima e longe de gente. Confete de seis cores, sem ordem de arco-íris. Nada de fogo apontado para ninguém. |
| **O campo da plateia,** a multidão de braços para o alto, a lama e a chuva | Um gramado com caminho de cascalho do portão ao palco e a grade da plateia. Os moradores pulam com os braços em V. Sem lama nem chuva no show. |
| **O portão do festival,** faixas, bandeiras e barracas | Portão de duas torres azul-elétrico e vermelho com o raio no alto, cordões de bandeirinhas (vermelho, azul, amarelo e branco) e duas barracas: a do lanche (pipoca e refresco) e a das camisetas com estrela, raio e coração. Nenhum nome, nenhuma letra. |
| **O visual do metal:** colete de brim com remendos, jaqueta de couro com tachinhas, faixa no braço, munhequeira, bandana, cabelão armado, calça justa de lycra, tênis de cano alto | As peças das fantasias e dos moradores: jaqueta grafite com detalhes azuis e tachinhas **redondas** grandes de prata (nunca espeto), colete de brim com remendos de estrela e raio, faixa vermelha no braço, munhequeira de tachinhas, faixa na testa, cabelão de cachos redondos, calça justa com uma listra só, tênis de cano alto com sola branca. |
| **Guitarras pontudas,** bateria de dois bumbos, paredes de amplificador | A **guitarra-raio**: corpo de raio gordinho vermelho, braço grosso e tarraxas grandes. É uma forma inventada aqui, porque o "V" e outras silhuetas de guitarra de marca são protegidas. Bateria vermelha num praticável alto, com dois bumbos de pele branca e a estrela amarela; teclado azul-elétrico; uma parede de amplificadores grafite com friso dourado e luzinha de neon. |
| **Os objetos da época:** fita cassete (e o lápis para rebobinar), walkman, rádio gigante no ombro, pôster na parede, fita de vídeo, fliperama | Rádio gigante prateado no campo e um morador com o rádio no ombro. A fita cassete gigante vermelha em pé, com a base em trapézio, os parafusinhos e o lápis enfiado no carretel. O **fliperama**, com cinco máquinas acesas (vermelho, azul e amarelo, alternadas) e telas de jogos inventados (navinha, carrinho, blocos que caem), com linhas de tubo de imagem bem de leve. Pôsteres nossos (o raio da logo, a guitarra-raio, a fita) e o globo de espelhos num arco de treliça com luzinhas sobre a **pista quadriculada rosa e grafite que acende** sob os pés. O quadriculado fica só na pista, para não virar lanchonete dos anos 50. |
| **O fim de tarde do festival** e as luzes de noite | Céu de entardecer magenta e laranja, noite roxa estrelada. O show fica mais bonito no fim de tarde e de noite. |

**O que fica de fora de propósito:**
- caveira, chifre do diabo, fogo, fumaça escura, bebida, cigarro, briga, roda de empurra-empurra;
- qualquer nome, logotipo ou símbolo de festival, banda ou artista de verdade. Isso inclui o globo com guitarra de um festival conhecido, que é marca registrada.

## O que um mundo completo tem (inventário)
Lista do que a Cidade Grande (014), o Rancho Alegre (013) e as specs de 015 a 031 deram aos mundos. Serve de checklist para a implementação; cada item diz onde mora hoje.

**Tema e registro**
- [ ] `IdTema` novo (`src/temas/tipos.ts`) e a pasta `src/temas/festival-estrela/` com `index.ts`, `ceu.ts`, `criaturas.ts`, `pintores.ts`, `povoado.ts`, `textos.ts` e `vozes.ts`. Registro com `registrarTema` em `src/temas/todos.ts`; a ordem ali é a ordem dos cartões.
- [ ] Nome, lema, convite e cores do cartão (`cores.acento`, `fundoTitulo`, `logo`). A foto do cartão em `public/temas/<id>.jpg` (`e2e/capturas-temas.spec.ts`).
- [ ] O sufixo do nome sugerido do mundo (`DO_TEMA` em `src/cliente/identidade.ts`).
- [ ] Os nomes de todos os blocos, itens, bichos, biomas, estações, climas, capítulos e missões do diário (`TextosTema`), sem palavra da Bruma e com até 26 letras (`tests/temas/cobertura.test.ts`, `legibilidade.test.ts`).
- [ ] Os nomes dos moradores com gênero (`NOMES_GENERO` em `src/temas/nomes.ts`).

**Céu, luz e água**
- [ ] `quadrosCeu` (8 quadros), `ceu` (estrelas, sol, lua, nuvens, faixa do crepúsculo), `agua`, `bruma`, `particulas`, `climaVisual`, `emissivos`.
- [ ] Decidir se a névoa estica até a beira como na cidade (a conta fixa de `'cidade-grande'` em `cena.ts`).

**Terreno, geração e proteção**
- [ ] Um jeito próprio de gerar que o núcleo reconheça (`EstiloMundo.povoado.planta`). Os campos novos passam pelo `estiloSeguro` (`src/world/estiloSeguro.ts`), testado com todos os temas.
- [ ] O planejador do mundo, como `cidade.ts` e `sitio.ts`:
  - onde ficam o palco, o campo, o fliperama, a pista e o portão;
  - terreno plano em volta;
  - a criança nasce vendo o palco.
- [ ] A estrutura rara do tema (`construirEstrutura`).
- [ ] O lugar das missões: o canto da 031 (`src/world/cantoMissoes.ts`) ou um lugar no próprio planejador.
- [ ] A proteção da 016 (`src/world/protecao.ts`): o festival é do mundo e ninguém quebra. Avisos de recusa com a cara do tema (`avisoDaRecusa`).
- [ ] As paridades: os outros temas saem iguais bloco por bloco (`paridade-povoados`, `paridade-bruma`), e as 36 sessões gravadas continuam iguais.

**Blocos e exclusivos**
- [ ] Blocos novos a partir do id **103** (o último é `ESCADA_GRADE: 102`; o limite é 255), com texturas em `src/art/tiles.ts`. **Só sobram 15 lugares no atlas** (`tests/art/atlas.test.ts`).
- [ ] O que é só deste mundo em `src/jogo/exclusivos.ts`. Hoje os exclusivos são por `planta` (`POR_PLANTA = { cidade }`), então o festival ganha uma entrada ali. Valem na geração, nas trocas, no criativo, nas receitas e no núcleo.
- [ ] O item na mão, no chão e no ícone com o formato de verdade (`itensBrinquedo.ts`), como na 012.

**Moradores e trocas**
- [ ] `PovoadoTema` com as 3 profissões de sempre (`cozinheiro`, `construtor`, `ferreiro`): nome e desenho do tema, peças por profissão, vozes, `obrigado` e textos das trocas.
- [ ] As trocas do tema (`src/jogo/trocas.ts`). Hoje `Troca.planta` só aceita `'cidade'` e precisa aceitar o festival.
- [ ] O morador-símbolo (o vocalista) e as fantasias dos moradores (`FANTASIAS_DE_MORADOR`).
- [ ] Os testes que passam por todos os moradores: `encaixe`, `moradorFundido`, `moradorPele`, `generoMoradores`.

**Bichos**
- [ ] Os 5 papéis com a cara do tema (`cervo`, `coelho`, `raposa`, `peixe`, `espectro`), com corpo, movimento, vozes e as partes que se mexem (`cobertura`, `encaixeBicho`, `juntasBicho`, `bichoBrinquedo`).
- [ ] O bicho da noite manso (`EstiloMundo.noite: 'mansa'`), que nunca ataca.
- [ ] A comida de domar, se não for frutinhas (`EstiloMundo.domar`).
- [ ] Criar bichos (013) continua valendo: o bicho segue quem segura a comida dele.

**Atividade própria do tema**
- [ ] A regra no núcleo autoritativo (`src/nucleo/nucleo.ts`), igual no aparelho e na nuvem.
- [ ] Comandos novos com caso no saneamento (`saneamento.ts`) e teste no modo nuvem (`confiar: false`).
- [ ] Estado novo salvo em `extras`, opcional nos mundos antigos.
- [ ] A previsão no cliente com a mesma função do núcleo, para não piscar.
- [ ] Tudo pelo toque, com o alvo generoso de 80 px da 031.
- [ ] Os sons e a festa da atividade.

**Fantasias (017)**
- [ ] Ao menos uma fantasia "Dos temas" com o `tema` do mundo (`tests/personagem/fantasias.test.ts` exige uma por tema):
  - peças novas (`TipoPeca`) desenhadas em `bonecoFantasia.ts`;
  - nomes por corpo;
  - de 3 a 5 cores.
- [ ] O nome do tema na aba (`NOMES_TEMAS` em `src/ui/abaFantasias.ts`; sem ele, não compila) e a sugestão ao criar mundo ("Quer vestir a fantasia do...?").
- [ ] O teste de encaixe (nada solto, nada atravessando) com as peças novas, em todos os modelos, corpos e cabelos.

**Som e música (019)**
- [ ] A trilha do tema em camadas (base, dia, entardecer, noite, amigos, andar, chuva), gravada da nossa partitura com FluidSynth e FluidR3_GM. Vai em `public/sons/pacotes/<id>-musica.mp3`, com a entrada no `public/sons/indice.json`.
- [ ] As vozes dos bichos e dos moradores (`<id>-vozes.mp3`), com créditos (`creditosSons.ts`).
- [ ] As tabelas de nível (`NIVEL_TRILHA`, `NIVEL_VOZES`, `NIVEL_EXTRAS`). Sem camada de perigo se a noite é mansa, como no Rancho (`trilhaMundo.ts`, `reguaTrilha.ts`, `cena.ts`).
- [ ] A régua de volume da 019: a música abaixo dos efeitos e das vozes. Metas: menos de 15 MB de memória e menos de 2 MB de download.
- [ ] Os testes com a lista de temas: `trilha.test.ts` (8 temas) e `vozesGravadas.test.ts` (`ordem` com 8).

**A alma do jogo (023)**
- [ ] `MundoAlma` novo, e `mundoAlmaDoEstilo` reconhecendo o festival. É o único jeito de o núcleo saber que mundo é.
- [ ] As missões em `MISSOES` (`src/jogo/alma.ts`): `desenho: 'arte'` da 031, conta, moedinhas (15 no mundo) e habilidade. As contas novas em `GANHO_DE_EVENTO` e `HABILIDADES[].mundos`.
- [ ] A banca (`BANCA`), com `conferirBanca` no núcleo.
- [ ] O baú com o desenho e a cor do mundo (hoje `bau.ts` só sabe cidade ou rancho).
- [ ] O ritmo testado em `tests/jogo/alma.test.ts`: nível 2 até a segunda missão, a camiseta em 2 sessões, o unicórnio entre 6 e 8.

**Missões e guia (030, 031)**
- [ ] Os desenhos das missões (`arteCanto.ts` ou um arquivo do tema), legíveis a 28 px.
- [ ] O alvo de cada missão em `alvoDaMissao` (`src/jogo/guia.ts`).
- [ ] A busca de caminho no festival (hoje `guiaMissao.ts` escolhe entre cidade e sítio).
- [ ] A placa, o selinho, a mãozinha, o ✓ do núcleo e as moedinhas no fim.
- [ ] O que é de cada missão volta só quando ela é escolhida de novo, nunca com o tempo.
- [ ] "Missões" aparece na roda sozinha quando `mundoAlmaDoEstilo` reconhece o mundo (`main.ts`).

**Testes com listas escritas à mão**
- [ ] `e2e/temas.ts` (`TEMAS_E2E`, conferido por `listaE2e.test.ts`), `fantasias.test.ts`, `trilha.test.ts`, `vozesGravadas.test.ts`, `alma.test.ts` e `missoes-*.spec.ts`.

**O piso de luz da noite (rodada 2)**
- [ ] Hoje o chão do mundo nunca escurece de verdade: o material dos blocos (`matSolido` e `matPlanta` em `cena.ts`) tem `emissiveColor` branco, um piso de luz do visual de brinquedo. O festival precisa de noite escura no chão para os feixes "pousarem" nele. Proposta: um campo do tema (`ceu.pisoNoite`, 0 a 1, padrão 1 = como hoje) que baixa esse piso conforme a noite; no festival, 0,3. Os outros temas não mudam (paridade de imagem das capturas).

**Fechamento (como toda spec de mundo)**
- [ ] Desempenho medido no meio do show, de noite: 60 quadros no computador e 45 no celular com a CPU 4× mais lenta.
- [ ] Capturas de dia, de entardecer e de noite; a vitrine e a foto do cartão.
- [ ] Auditoria independente, publicação do site e do servidor juntos, rodada em família e relatório visual.

## A proposta

### O mundo: Festival Trovão
Um parque de festival de rock dos anos 80, de brinquedo, num campo aberto e plano. **O raio é a logo**: está no fundo do palco, no portão, nas flâmulas, nos estojos, nos pôsteres e nos desenhos das missões. Nenhum nome escrito na tela (o nome aparece só no cartão do mundo, como os outros temas).
- No meio fica o **Palco Trovão**, que se vê de qualquer lugar.
- Do **portão** sai o caminho de cascalho até a grade da plateia.
- De um lado ficam o **fliperama**, a **pista quadriculada** com o globo de espelhos e o **suporte dos patins**.
- Do outro ficam as barracas e o pastinho com os fardos de feno.
- Espalhados pelo campo estão o **rádio gigante**, a **fita cassete gigante com o lápis** e a parede de pôsteres.

**Poucas peças, cada uma rica** (pedido do dono). O palco é a estrela do mundo; o fliperama e a pista são o segundo; o resto são enfeites grandes e fáceis de reconhecer.

**Paleta (rodada 2: mais metal, menos pop):**
- base **grafite** `#2e2d36` e `#3a3944` no palco, nos amplificadores e na jaqueta (preto puro vira mancha na tela do celular), **cromo** `#d4d8e2` na treliça e no microfone, **brim** `#3a6fb8` nos coletes;
- destaques **vermelho** `#e8302a` e **azul-elétrico** `#2f8cff`, com amarelo `#ffe14a` e branco quente nas luzes;
- **rosa só na dançarina e na pista de dança**;
- grama verde forte de dia; de noite o chão escurece de verdade e a luz vem do palco, do fliperama e da pista.

Muitas cores dos anos 80 continuam valendo; o que não pode é o espectro em ordem como faixas, nem bandeira.

**Terreno:** campos largos e planos em volta do festival, morros baixinhos e árvores redondas na beira, e um lago pequeno. Nada de caverna funda perto do festival.

### Os prédios e peças (o que o esboço mostra)
1. **Palco Trovão** (o símbolo):
   - tablado de 33 × 15 blocos e 3 de altura, grafite com marcas de fita e beira vermelha; saia grafite e azul;
   - a passarela de 6 × 5 que entra na plateia, onde o vocalista canta, com a grade em volta;
   - fundo grafite com o raio de neon da logo (cromo, vermelho e amarelo), raios menores azuis e amarelos e um arco de lâmpadas redondas de uma cor só;
   - torres de treliça cromada com flâmulas do raio, a grade de luzes por cima, 8 holofotes (vermelho, azul, branco quente e amarelo) de feixe que some na ponta e o siga-me no vocalista;
   - parede de amplificadores grafite, caixas de som penduradas 2 × 4 de cada lado, a bateria no praticável alto vermelho, o teclado e o pedestal do microfone;
   - escadinha para a criança subir.
   - **No show:** os holofotes acendem e varrem, as caixas acendem, cai confete (sem rosa), os chafarizes soltam estrelinhas frias e a fumaça cobre o chão. **No acorde final**, uma explosão de estrelinhas sai da passarela e a plateia pula de braços para o alto.
2. **Fliperama:** caixa grafite com friso vermelho e azul, frente aberta com colunas, tubos de neon no teto, cinco máquinas com telas de jogos inventados por nós, o letreiro de neon do controle e a parede de pôsteres.
3. **Pista quadriculada** rosa e grafite que acende **sob os pés**, com o globo de espelhos num arco de treliça com luzinhas. É onde moram a dançarina e o patinador, e onde fica o **suporte dos patins**.
4. **Portão do festival** com o raio e as bandeirinhas, e **duas barracas** (lanche e camisetas).
5. **Enfeites grandes:** o rádio gigante, a fita cassete gigante com o lápis, os estojos dos instrumentos e os fardos de feno.
6. **Veículo:** a **van da banda**, grafite com o raio vermelho, estacionada atrás do palco (cenário; não anda).

### Os moradores
Arquétipos da época, de brinquedo. **Nenhum é pessoa de verdade:** o rosto é o do boneco do jogo, sem nome nem figurino marcante de ninguém.

| Profissão (núcleo) | No festival | Visual |
| --- | --- | --- |
| nenhuma (é o símbolo) | **O Vocalista** (ou a Vocalista), na ponta da passarela | **cabelão em camadas**, bem maior e mais comprido que o dos outros, descendo até a cintura, com mechas na frente e volume armado em cima; faixa vermelha fina e lisa na testa; jaqueta grafite com gola e lapelas azuis e **tachinhas redondas grandes de prata**; camiseta vermelha; faixa vermelha no braço; munhequeira de tachinhas; calça justa de brim escuro com uma listra branca; tênis vermelho de cano alto. **Pose-símbolo:** pernas bem abertas e o microfone erguido no alto. No show, **bate cabeça no tempo** e o cabelão balança junto. |
| construtor | **Roadie** (técnica ou técnico de palco) | boné amarelo virado para trás, fone de técnico, camiseta grafite, bermuda verde-oliva e a fita crepe no cinto. **Troca peças de palco:** caixa de som, treliça e holofote. |
| ferreiro | **Guitarrista** | cabelão loiro, colete de brim com remendos de estrela e raio por cima da camiseta azul lisa, calça vermelha, faixa azul no braço e a guitarra-raio vermelha |
| cozinheiro | **Moça ou moço do lanche** | viseira vermelha e avental branco. **Troca a comida:** pipoca, cachorro-quente e suco. |
| nenhuma (plateia e pista) | **Dançarina** e **patinador** | a dançarina é a única de rosa (moletom, faixa e polainas); o patinador de azul e branco, com viseira laranja, joelheiras e patins |

**O vocalista dá um presente:** um toque nele (uma vez por mundo) dá o **pôster da banda do festival** (banda inventada, sem nome escrito: o desenho do raio, a guitarra-raio e a bateria), que a criança pendura em qualquer parede.

No show, a plateia de moradores se junta na grade e pula com os braços em V; no acorde final, pula mais alto com os braços para cima.

### Os bichos
| Papel | No festival | Jeito |
| --- | --- | --- |
| cervo | **Lhama de franja** | lã creme, franja de cabelão vermelha ou azul, mantinha de duas cores; come **feno** e segue quem segura feno. Levada até a grade do show, **balança no ritmo da música**. |
| coelho | **Coelhinho de topete** | topete armado; come semente |
| raposa | **Cachorrinho de bandana** | domado com frutinhas, como hoje |
| peixe | **Peixinho-dourado** do lago | |
| espectro (noite) | **Ouricinho do moicano** | moicano de barbatanas azuis que brilha de leve no escuro. **Nada de espinho pontudo:** o corpo é uma bolinha de pelúcia com carocinhos redondos, bochechas rosadas e pezinhos. É **manso** (`noite: 'mansa'`): faz um "tsc-tsc" de chocalho, enrola numa bolinha e rola para longe. Nunca ataca. |

### A atividade do tema: o Show da Vila (com os acertos da rodada 2)
Uma criança de 3 ou 4 anos faz tudo só tocando:
1. **Achar os instrumentos.** Três estojos com o raio brilham no campo: guitarra, teclado e baquetas. É só andar até eles: o estojo vem para a mochila sozinho, e o instrumento aparece no palco com um "plim".
2. **Ligar o som.** No palco há três caixas de som apagadas. Cada toque acende uma caixa e soma uma camada da música do festival: a bateria, depois o baixo e a guitarra, depois o teclado com a melodia. Não existe ordem errada.
3. **O show.** Com as três acesas, o vocalista começa, os holofotes acendem, a plateia vem para a grade e pula, e caem confete e estrelinhas.
   - **Qualquer toque no palco toca um acorde** (não precisa estar segurando a guitarra): o jogo encaixa o toque no tempo e sempre na nota certa, então não dá para errar.
   - **O fim é o ponto alto:** no último compasso, o palco pisca chamando, e **o toque da criança dispara o acorde final**: explosão de estrelinhas da passarela, a plateia vibra e o aplauso. Se ela não tocar em 4 s, o acorde vem sozinho (nunca fica esperando).
   - O show dura uma volta da música (~40 s).
4. **Depois do show, as três caixas ficam como brinquedo livre:** cada toque liga e desliga a camada dela, para sempre, sem moedinha.

Dá para fazer de novo sempre que quiser (sem moedinha por ação). Com amigos, todo mundo vê o mesmo show e cada um toca.

### Os brinquedos de tocar (no lugar do fliperama jogável)
Quatro toques que fazem algo bonito, sem regra, sem prêmio:
- **A máquina de fliperama:** toca uma musiquinha de 8 bits nossa e a tela anima (a navinha, o carrinho ou os blocos).
- **O lápis da fita gigante:** um toque no lápis rebobina a fita (os carretéis giram e sai o "zzzzip").
- **O rádio gigante:** liga e desliga uma batida.
- **A pista:** os ladrilhos acendem sob os pés de quem anda (a criança, os amigos, a dançarina).

### Os patins (de graça, só neste mundo)
- **Ganhar:** um toque no **suporte dos patins**, ao lado da pista, calça; outro toque tira. Também vêm com a fantasia Patinadora/Patinador. **Não são vendidos na loja.**
- **Andar:** remada alternada com o corpo inclinado e faíscas nas rodinhas; **a mesma velocidade máxima de andar**; ao soltar o controle, desliza ~0,5 s **só nos ladrilhos da pista** (fora dela para na hora); virar é direto (nunca escorrega como gelo); parar tem um giro pequeno e **nunca cai**; escada e degrau ele sobe andando normal.
- **Rede:** o deslize é só animação no aparelho por cima do movimento autoritativo de sempre. O único estado novo na rede é a aparência (`patins: true`, com saneamento).
- **Sai do mundo:** os patins ficam neste mundo (o personagem sai descalço deles nos outros temas, como os itens do tema).

### O que é só deste mundo (regra da 014 e da 018)
- **Blocos básicos** (terra, pedra, madeira, vidro) continuam como em todo mundo. **Todo o resto é só daqui.**
- **Blocos próprios:** piso de palco que acende, caixa de som e parede de amplificador, treliça cromada, pista quadriculada, letreiro de neon (raio ou estrela), parede de pôster (com pôsteres inventados), veludo de palco e grade da plateia. São até **8 texturas** (o atlas tem 15 lugares livres).
- **Itens:** guitarra-raio, baquetas e microfone (cada um faz um som ao usar), fita cassete, walkman, patins, lança-confete e pulseira que brilha.
- **Sem roça neste mundo.** A comida vem da barraca do lanche (pipoca, cachorro-quente e suco). O feno sai dos fardos de enfeite e serve para chamar as lhamas.
- **Trocas:** o roadie troca peças de palco (caixa de som, treliça, holofote); a moça do lanche troca a comida; o vocalista dá o pôster da banda do festival.
- **Nada do Rancho, da Cidade ou do Doce Reino entra aqui**, e nada daqui sai.

### As missões (3, só moedinhas, 15 no mundo)
No jeito da 031: o que fazer à esquerda, o resultado à direita, o selo da ação e as moedinhas mostradas antes e pagas só no fim.

| | Cartão (esquerda → direita) | Alvo do guia | No lugar | Conta (núcleo) | Moedinhas |
| --- | --- | --- | --- | --- | --- |
| **f1 Os instrumentos da banda** | guitarra-raio + selo da lupa → os três instrumentos no palco | o estojo mais perto ainda no chão | andar até ele: vem para a mochila, ✓. Bolinhas: guitarra, teclado, baquetas | `achou:instrumento` × 3 | **4** |
| **f2 Levar as lhamas para o show** | lhama + selo do fardo de feno → lhama na grade do show com as notinhas | a lhama ainda no pastinho | o feno aparece na mão ao chegar; a lhama segue o feno até a grade da plateia e fica ali balançando no ritmo, ✓ | `levou:lhama` × 2 | **5** |
| **f3 O grande show** | caixa de som apagada + selo do dedinho que toca → o palco aceso com confete | a escadinha do palco | tocar nas 3 caixas (bolinha: caixa acesa); o show começa e a festa vem depois do acorde final | `show:caixa` × 3 | **6** |

- **Ordem:** f1 primeiro (põe os instrumentos no palco); f2 a qualquer hora; f3 depois da f1.
- **Volta só quando escolhida de novo:** os estojos voltam ao campo, as lhamas voltam ao pastinho e as caixas se apagam quando a criança escolhe a missão outra vez, nunca com o tempo.
- **Sem pressão:** nada de prazo, contagem, estoque que gira ou sorteio.
- **O quadro em pé (390 × 844):** as três missões cabem inteiras, sem cortar a terceira nem o selo das moedinhas; numa tela menor a lista rola. Deitado continua o pedacinho da próxima, da 031. Isto muda o quadro de verdade para todos os mundos (o corte em pé da 031 escondia o selo).
- **Desenhos** (`anos80Arte.ts`): conferidos a 96, 48 e 28 px na folha `referencia/imagens/desenhos-folha.jpg`.

### As fantasias (Dos temas, livres como na 017)
1. **Roqueira do Palco / Roqueiro do Palco:** o look do vocalista ajustado à criança: jaqueta grafite de tachinhas redondas com detalhes azuis, faixa no braço, munhequeira, faixa na testa, tênis de cano alto e calça justa. **O cabelão em camadas vem LIGADO** e sai com um toque (peça opcional).
2. **Dançarina do Neon / Dançarino do Neon:** moletom de ombro caído, legging, polainas e faixa na testa (aqui o rosa vale).
3. **Patinadora / Patinador:** viseira, joelheiras e **os patins de verdade** (os mesmos do suporte).

### A banca do festival (só do tema, preço fixo, sempre à venda)
| Item | Quantidade | Preço |
| --- | --- | --- |
| Piso de pista que acende (rosa e grafite) | 12 | 3 |
| Banco de fita cassete | 2 | 3 |
| Letreiro de neon (raio) | 4 | 4 |
| Holofote | 4 | 4 |
| Globo de espelhos | 1 | 5 |
| Rádio gigante | 1 | 5 |

Os patins **não** estão à venda: são de graça no suporte da pista.

### A música e os sons
**A amostra** (`referencia/sons/festival-demo.mp3`, ~24 s, composta aqui): introdução com arpejo e a contagem nas baquetas; o riff galopando na guitarra abafada; o refrão com a melodia no sintetizador e no glockenspiel, **dobrada uma oitava abaixo pela guitarra com distorção** (rodada 2: mais metal), bumbo duplo macio e acordes de quinta; a subida e o **acorde final** com a caixinha de música por cima. Caminho da 019: partitura em código, FluidSynth com FluidR3_GM (MIT) e ffmpeg.

**A trilha do jogo** (com a régua da 019) vai em camadas: base (baixo e bateria eletrônica baixinha), dia (a melodia em duas versões), entardecer (guitarra limpa com eco), noite (sintetizador macio, sem bateria), amigos (palmas), andar (chimbal), chuva (gotinhas), o show (as três camadas das caixas) e o acorde final. Sem camada de perigo (a noite é mansa).

**Sons:** aplauso e "uhuu" curtos; o "plim" do estojo; o "tum" da caixa; o acorde de cada toque no palco; o "zzzzip" da fita; a batida do rádio; a musiquinha de 8 bits; o chocalho do ouricinho; o "bé" da lhama; as rodinhas dos patins. Nada em laço contínuo.

## As revisões do consultor de experiência
**Rodada 1 (aplicada):** guitarra-raio no lugar do V; arco de lâmpadas de uma cor; juba longa; passarela e siga-me; quadriculado só na pista; selos de ação (lupa, dedinho); fita com base em trapézio; ouricinho com moicano de barbatanas.

**Rodada 2 (aplicada nas fotos finais):**
- **Vocalista:** pernas bem abertas e o microfone mais alto e para fora; as mechas da frente foram para trás dos ombros (a jaqueta e as tachinhas aparecem); as pontas do cabelão afinam em três mechas com um reflexo claro (antes formavam um monte no chão).
- **Brim com remendos nas costas** do vocalista e da guitarrista (raio, estrela e coração), que é o que a plateia vê.
- **Acorde final inconfundível:** estrelinhas maiores, douradas e brancas, todos os feixes brancos por um instante e a plateia pulando de braços para cima; o confete fica só para o acorde final (o show normal fica mais limpo, e o fim se destaca).
- **Sem rosa no palco:** fumaça branco-gelo, faíscas douradas, a logo só com contorno cromado e o raio vermelho (o miolo amarelo deslocado lembrava capa de disco famosa).
- **Globo de espelhos** com facetas que contrastam e pontinhos de luz no chão da pista.
- **Suporte dos patins** com botas maiores, listra colorida e o patins de neon em cima (o desenho diz o que é).
- **Lhamas** na ponta da grade, sem atravessar a plateia, com notinhas no ar, e a foto de noite.
- **Fica para a implementação:** a pilha de cabelo vista de trás, na plateia, pode ganhar a mesma ponta em mechas; o quadro deitado continua com o pedacinho da próxima (decisão da 031) e só o em pé mostra as três.

## O que fica de fora (cortado de propósito)
- Qualquer veículo que se mexa (a van fica parada).
- Rinque de patinação com corrida, tombo ou manobra.
- Fliperama jogável (a máquina é um brinquedo de tocar).
- Fita de vídeo e videolocadora.
- Karaokê, pontuação e acertar o ritmo.
- Roça, plantio e colheita neste mundo.
- Mais missões e fantasias de prêmio (vêm depois, juntas, como na 031).
- Lama, chuva no show, fogo e multidão apertada.

## Impacto na rede (`VERSAO_REDE`)
Hoje é **7**. **Precisa subir para 8**, uma vez só, com o site e o servidor publicados juntos, porque:
- o festival é gerado por um planejador próprio (uma `planta` nova no `EstiloMundo`, que o `estiloSeguro` deixa passar), e um navegador de antes veria outro chão que o servidor;
- os blocos novos (103 em diante) entram na geração e nos exclusivos;
- `MundoAlma` ganha o festival (vista da alma, banca, recusas);
- o show tem estado no núcleo (caixas acesas, instrumentos no palco, show tocando, o acorde final) e eventos novos (`achou:instrumento`, `levou:lhama`, `show:caixa`, `show` com o tempo da música); o toque no palco vai como comando, com saneamento e limite por segundo;
- a aparência ganha as fantasias novas e o `patins` (o deslize é só no aparelho).

As 36 sessões gravadas não mudam: o planejador só existe com os povoados ligados, como o canto da 031.

## Fases
| # | Fase | O que entra |
| --- | --- | --- |
| F1 | **Pele e terreno** | o tema registrado (nome Festival Trovão, céu, água, cores, cartão); `ceu.pisoNoite`; os blocos 103+ e os exclusivos; o planejador do festival; proteção; nascer vendo o palco; `estiloSeguro`; paridades |
| F2 | **Gente e bichos** | moradores e trocas (roadie, lanche, o pôster do vocalista); a lhama e o ouricinho fofo; a comida da barraca; o feno dos fardos |
| F3 | **O show no núcleo** | instrumentos, caixas, o show no tempo, o toque no palco, o acorde final, as caixas como brinquedo depois; comandos com saneamento, teste no modo nuvem; `VERSAO_REDE` 8 |
| F4 | **Alma e missões** | o `MundoAlma` do festival, f1–f3 (com a lhama que segue até a grade), banca, guia da 030 no festival, desenhos, baú; o quadro em pé sem corte |
| F5 | **Fantasias e patins** | as 3 fantasias, o cabelão em camadas ligado por padrão, os patins (suporte, animação, deslize só na pista) e a aparência na rede |
| F6 | **Som e brinquedos de tocar** | trilha em camadas, acorde final, aplauso; fliperama, fita, rádio e pista |
| F7 | **Acabamento e fechamento** | desempenho no meio do show, capturas, vitrine, auditoria, publicação, rodada em família e relatório visual |

Uma fase por vez (o computador do dono é um só).

## Experiência medida (para não frustrar)
- **Ver o que fazer em 10 s:** ao nascer, o palco está à vista (20 de 20 sementes testadas).
- **Primeiro instrumento em até 1 minuto** com o guia; as três missões em até 6 minutos no ritmo de criança.
- **Nenhum toque perdido no show:** todo toque no palco toca, encaixado no tempo em até 1/8 de compasso, e nunca desafina.
- **O acorde final** sai em até 100 ms do toque; sem toque, vem sozinho em 4 s.
- **Patins:** velocidade máxima igual à de andar (medida); deslize de 0,5 ± 0,1 s só na pista; nenhum tombo; degrau e escada como andando.
- **A lhama** segue o feno até a grade sem se perder (no máximo 25 blocos do pastinho à grade, caminho livre).
- **Desempenho:** 45 quadros no celular de noite no meio do show (8 holofotes, confete, faíscas, 12 moradores, 2 lhamas); se não couber, primeiro saem a fumaça e metade do confete.
- **Volume:** a música do show abaixo dos efeitos e das vozes (régua da 019).
- **Nada tapa o HUD** com o quadro, a banca e a festa abertos (1280×720, 844×390 e 390×844); o quadro em pé mostra as três missões inteiras.
- **Rodada em família** antes de publicar.

## Cuidados legais (ver `.sdd/cuidados-legais.md`)
- **Pessoas e marcas reais:** só arquétipos da época. Nenhum rosto, nome, assinatura, figurino de palco, logotipo, mascote, capa de disco ou música de alguém de verdade. O vocalista é o boneco do jogo com peças genéricas da época; a pose de microfone erguido e o bater cabeça são gestos comuns do gênero. "Rock in Rio" é marca registrada: o mundo diz só "festival" e o símbolo é o nosso raio. A "banda do festival" do pôster é inventada e não tem nome escrito.
- **Fliperama:** jogos inventados, sem personagem, nome ou forma de jogo conhecido.
- **Música:** composta aqui, nota por nota. Antes de publicar, alguém que conheça o rock da época ouve a amostra para conferir que não lembra nenhum riff ou refrão famoso.
- **Para crianças:** sem caveira, chifre, fogo, bebida, cigarro, briga ou susto; tachinhas sempre redondas (nunca espeto); o ouricinho é de pelúcia, sem espinho pontudo; pirotecnia são estrelinhas frias.
- **Sem arco-íris em roupa e objeto:** cores fortes à vontade, nunca o espectro em ordem como faixas, nem bandeira.
- **Moedinhas:** só no fim da missão, mostradas antes; banca com preço fixo; os patins são de graça (nada de "compre para patinar").
- **Arte original:** tudo feito aqui, em código.

## Riscos
- **Atlas:** só 15 lugares livres; o tema cabe em até 8 texturas novas.
- **Piso de luz da noite:** mexer no material do chão é global; o campo do tema tem padrão 1 e as capturas dos outros temas conferem que nada mudou.
- **Desempenho do show:** feixes transparentes, confete e a explosão do acorde final em instâncias e com teto (no esboço, conferidos só de olho).
- **A música sincronizada com amigos:** o núcleo manda o tempo do show; cada aparelho toca a música do pacote dali.
- **Patins:** o deslize no aparelho não pode divergir da posição autoritativa; por isso só 0,5 s, só na pista e corrigido suavemente.
- **Cabelão grande:** não pode atravessar capuz, chapéu ou ombro; o teste de encaixe da 017 cobre. O balanço no tempo é só na cabeça (o cabelo é preso nela), sem física.
- **Cabeça grande do boneco:** o braço levantado não passa da cabeça; a pose-símbolo usa o microfone erguido à frente e as pernas abertas.

## O que o esboço tem de provisório
- **Céu, texturas e o piso de luz:** o céu foi trocado por um entardecer magenta e uma noite roxa; lãs repintadas (vermelho, azul-elétrico, grafite) e o vidro como moldura; o piso de luz do chão foi baixado na hora pelo esboço (na F1 vira `ceu.pisoNoite`).
- **Mundo-base:** um mundo do Rancho Alegre aplainado (árvores da beira são do Rancho).
- **Peças** montadas peça por peça, sem fundir; na implementação, fundidas e instanciadas.
- **Missões, banca e festa:** as peças de verdade da 023 e da 031 com dados do esboço; nada vai ao núcleo nem à rede.
- **Patins:** só a pose da remada, as faíscas e o suporte (sem o movimento de verdade).
- **O palco do esboço** não entra no jogo: `src/esboco/anos80*.ts`, `?esboco=anos80` e `e2e/esboco-anos80.spec.ts`.

## Perguntas ao dono
Todas as perguntas da rodada 1 foram respondidas em 14 nov 2026 (ver "Decisões do dono"). Sobram três, pequenas:
1. **O acorde final vem sozinho se a criança não tocar em 4 s?** Recomendo que sim: o show nunca fica parado esperando.
2. **Os patins ficam só neste mundo** (ao ir para outro tema, o personagem sai sem eles)? Recomendo que sim, pela regra da 014 e da 018; dentro do festival eles ficam calçados até a criança tirar.
3. **O quadro em pé sem o corte da próxima vale para todos os mundos?** Recomendo que sim: a mudança é pequena e tira o selo cortado também na Cidade, no Rancho, nos Dinos e no Doce.

## Decisões do dono
- 13 nov 2026: aprovado como ideia. Começa por esboço, como os mundos da 013 e da 014.
- 14 nov 2026 (pedido): puxar agora, já nascendo completo; mais heavy metal, no clima dos grandes festivais dos anos 80; um vocalista marcante, nunca uma pessoa de verdade; muitas cores, sem arco-íris em roupa e objeto; "o melhor mundo do jogo, o mais caprichado, nostálgico".
- 14 nov 2026 (rodada 2, depois de uma segunda opinião):
  1. Nome **Festival Trovão**; o raio é a logo.
  2. **Show da Vila: sim**, com qualquer toque no palco tocando, o acorde final disparado pela criança (estrelinhas e plateia) e as caixas como brinquedo livre depois.
  3. **Missões:** f1 instrumentos (4), f2 levar as lhamas para o show (5), f3 o grande show (6); o quadro em pé sem corte.
  4. **Vocalista:** cabelão bem maior, comprido e em camadas que balança no tempo; pose-símbolo (pernas abertas, microfone no alto) e bater cabeça; na fantasia, o cabelão vem ligado.
  5. **Bichos:** o ouricinho do moicano (fofo, nada de espinho) e a lhama de franja.
  6. **Cortes mantidos**, sem minijogo de fliperama; no lugar, 4 brinquedos de tocar (fliperama, lápis da fita, rádio, pista que acende).
  7. **Mais metal:** grafite, cromo, brim, tachinhas redondas, vermelho e azul-elétrico; rosa só na dançarina e na pista; noite escura de verdade no chão.
  8. **Patins** de graça neste mundo (suporte na pista e fantasia Patinadora), fora da loja, com o movimento descrito acima.
  9. **Tudo do tema só neste mundo**, com os blocos, itens, comida, feno, trocas e banca listados acima.
