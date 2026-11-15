---
id: 026-mundo-anos-80
title: 'Festival Estrela: o mundo do rock dos anos 80, de brinquedo, já nascendo completo'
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
| **Palco gigante ao ar livre:** torres de andaime e treliça de metal dos lados, a grade de luzes por cima, paredes de caixas de som, fumaça, a passarela no meio do povo | O **Palco Estrela**, o prédio-símbolo do mundo: tablado preto fosco com fita no chão e beira rosa-choque, a **passarela** que entra na plateia (onde o vocalista canta), fundo roxo-noite com a estrela de neon, os raios e um arco de lâmpadas redondas de uma cor só, torres de treliça com flâmulas de estrela, 8 holofotes coloridos que varrem e o **siga-me** branco quente no vocalista, caixas de som penduradas (2 × 4 de cada lado). A fumaça vira nuvenzinha lilás e rosa macia, rente ao chão. |
| **Pirotecnia e chuva de papel** | **Faíscas de brinquedo:** chafarizes de estrelinhas frias que sobem e caem, sempre para cima e longe de gente. Confete de seis cores, sem ordem de arco-íris. Nada de fogo apontado para ninguém. |
| **O campo da plateia,** a multidão de braços para o alto, a lama e a chuva | Um gramado com caminho de cascalho do portão ao palco e a grade da plateia. Os moradores pulam com os braços em V. Sem lama nem chuva no show. |
| **O portão do festival,** faixas, bandeiras e barracas | Portão de duas torres roxas e rosa com a estrela no alto, cordões de bandeirinhas (rosa, turquesa, amarelo e branco) e duas barracas: a do lanche (pipoca e refresco) e a das camisetas com estrela, raio e coração. Nenhum nome, nenhuma letra. |
| **O visual do metal:** colete de brim com remendos, jaqueta de couro com tachinhas, faixa no braço, munhequeira, bandana, cabelão armado, calça justa de lycra, tênis de cano alto | As peças das fantasias e dos moradores: jaqueta preta com tachinhas de bolinha prateada e gola alta, colete de brim com remendos de estrela e raio, faixa vermelha no braço, munhequeira de tachinhas, faixa na testa, cabelão de cachos redondos, calça justa com uma listra só, tênis de cano alto com sola branca. |
| **Guitarras pontudas,** bateria de dois bumbos, paredes de amplificador | A **guitarra-raio**: corpo de raio gordinho rosa-choque, braço grosso e tarraxas grandes. É uma forma inventada aqui, porque o "V" e outras silhuetas de guitarra de marca são protegidas. Bateria vermelha num praticável alto, com dois bumbos de pele branca e a estrela amarela; teclado azul-elétrico; uma parede de amplificadores pretos com friso dourado e luzinha de neon. |
| **Os objetos da época:** fita cassete (e o lápis para rebobinar), walkman, rádio gigante no ombro, pôster na parede, fita de vídeo, fliperama | Rádio gigante prateado no campo e um morador com o rádio no ombro. A fita cassete gigante rosa em pé, com a base em trapézio, os parafusinhos e o lápis enfiado no carretel. O **fliperama**, com cinco máquinas acesas (rosa, turquesa e amarelo, alternadas) e telas de jogos inventados (navinha, carrinho, blocos que caem), com linhas de tubo de imagem bem de leve. Pôsteres nossos (estrela, guitarra, fita) e o globo de espelhos num arco de treliça com luzinhas sobre a **pista quadriculada que acende** de noite. O quadriculado fica só na pista, para não virar lanchonete dos anos 50. |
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

**Fechamento (como toda spec de mundo)**
- [ ] Desempenho medido no meio do show, de noite: 60 quadros no computador e 45 no celular com a CPU 4× mais lenta.
- [ ] Capturas de dia, de entardecer e de noite; a vitrine e a foto do cartão.
- [ ] Auditoria independente, publicação do site e do servidor juntos, rodada em família e relatório visual.

## A proposta

### O mundo: Festival Estrela
Um parque de festival de rock dos anos 80, de brinquedo, num campo aberto e plano.
- No meio fica o **Palco Estrela**, que se vê de qualquer lugar.
- Do **portão** sai o caminho de cascalho até a grade da plateia.
- De um lado ficam o **fliperama** e a **pista quadriculada** com o globo de espelhos.
- Do outro ficam as barracas e o pastinho das lhamas.
- Espalhados pelo campo estão o **rádio gigante**, a **fita cassete gigante com o lápis** e os pôsteres.

**Poucas peças, cada uma rica** (pedido do dono). O palco é a estrela do mundo; o fliperama é o segundo; o resto são enfeites grandes e fáceis de reconhecer.

**Paleta:**
- rosa-choque `#ff3fae`, turquesa `#16f2e0`, amarelo `#ffe14a`, roxo `#a45cff` e azul-elétrico `#3a8bff`;
- por baixo, o preto-azulado do palco `#1d1830` e o creme `#f4ecdc`;
- grama verde forte;
- céu azul vivo de dia, magenta e laranja no fim de tarde, roxo estrelado de noite.

Muitas cores juntas, sempre misturadas, nunca na ordem do arco-íris.

**Terreno:** campos largos e planos em volta do festival, morros baixinhos e árvores redondas na beira, e um lago pequeno. Nada de caverna funda perto do festival.

### Os prédios e peças (o que o esboço mostra)
1. **Palco Estrela** (o símbolo):
   - tablado de 33 × 15 blocos e 3 de altura, preto fosco com marcas de fita, beira rosa-choque e saia roxa e preta;
   - a passarela de 6 × 5 que entra na plateia, onde o vocalista canta, com a grade em volta;
   - fundo de pano roxo-noite com a estrela de neon (roxa, rosa e amarela), quatro raios e um arco de lâmpadas redondas de uma cor só (dois arcos de cores diferentes, um dentro do outro, liam como arco-íris);
   - torres de treliça com flâmulas de estrela, a grade de luzes por cima, 8 holofotes de feixe que some na ponta e o siga-me no vocalista;
   - parede de amplificadores no fundo, caixas de som penduradas, a bateria no praticável alto vermelho, o teclado e o pedestal do microfone;
   - escadinha para a criança subir.
   - **No show:** os holofotes acendem e varrem, as caixas acendem, cai confete, os chafarizes soltam estrelinhas e a fumaça lilás cobre o chão.
2. **Fliperama:**
   - caixa preta com friso rosa e roxo, frente aberta com colunas, carpete roxo e tubos de neon no teto;
   - dentro, cinco máquinas coloridas com telas de jogos inventados por nós, sem nome, letra nem personagem de jogo de verdade;
   - em cima, o letreiro de neon com o controle e duas estrelas;
   - na parede de fora, três pôsteres nossos.
3. **Pista quadriculada** turquesa e preta, na frente do fliperama, com os ladrilhos turquesa acesos (de noite iluminam em volta) e o globo de espelhos num arco de treliça com luzinhas. É onde moram a dançarina e o patinador.
4. **Portão do festival** com as bandeirinhas, e **duas barracas** (lanche e camisetas).
5. **Enfeites grandes:** o rádio gigante, a fita cassete gigante com o lápis e os estojos dos instrumentos.
6. **Veículo:** a **van da banda**, roxa com o raio rosa, estacionada atrás do palco. Fica parada: é cenário. Assim não reabre o trabalho dos veículos da 014.

### Os moradores
Arquétipos da época, de brinquedo. **Nenhum é pessoa de verdade:** o rosto é o do boneco do jogo, sem nome nem figurino marcante de ninguém.

| Profissão (núcleo) | No festival | Visual |
| --- | --- | --- |
| nenhuma (é o símbolo) | **O Vocalista** (ou a Vocalista), na ponta da passarela | juba comprida descendo pelas costas, com duas mechas na frente e volume em cima; faixa vermelha fina e lisa na testa (sem pontas soltas); jaqueta preta com tachinhas grandes de prata e gola alta; camiseta rosa-choque; faixa vermelha no braço; munhequeira de tachinhas; calça justa azul-elétrico com uma listra branca; tênis vermelho de cano alto; o microfone de grade cinza numa mão e a outra aberta para o lado |
| construtor | **Roadie** (técnica ou técnico de palco): monta o palco e entrega os instrumentos | boné amarelo virado para trás, fone de técnico, camiseta preta, bermuda verde-oliva e a fita crepe no cinto |
| ferreiro | **Guitarrista** (afina e conserta instrumentos) | cabelão loiro, colete de brim com remendos de estrela e raio por cima da camiseta roxa lisa, calça rosa, faixa turquesa no braço e a guitarra-raio |
| cozinheiro | **Moça ou moço do lanche** | viseira vermelha e avental branco; pipoca e refresco |
| nenhuma (plateia e pista) | **Dançarina** e **patinador** | a dançarina com faixa turquesa na testa, polainas e moletom rosa; o patinador com viseira laranja, joelheiras e patins de rodinhas rosa |

O vocalista não faz troca: ele canta no palco e acena para a criança. No show, a plateia de moradores se junta na grade e pula com os braços em V.

### Os bichos
| Papel | No festival | Jeito |
| --- | --- | --- |
| cervo | **Lhama de franja** | lã creme, franja de cabelão roxa ou rosa, mantinha de duas cores (turquesa e a cor da franja); come feno (a comida do cervo) e segue quem segura feno; o fardo dourado de cintas rosa fica no pastinho |
| coelho | **Coelhinho de topete** | topete armado; come semente |
| raposa | **Cachorrinho de bandana** | domado com frutinhas, como hoje |
| peixe | **Peixinho-dourado** do lago | |
| espectro (noite) | **Ouricinho do moicano** | moicano de 5 barbatanas grossas rosa-choque que brilha de leve no escuro, espinhos curtos no contorno, pezinhos e bochechas rosadas. É **manso** (`noite: 'mansa'`): faz um "tsc-tsc" de chocalho, enrola numa bolinha e rola para longe. Nunca ataca. |

### A atividade do tema: o Show da Vila
Uma criança de 3 ou 4 anos faz tudo só tocando:
1. **Achar os instrumentos.** Há três estojos brilhando no campo: guitarra, teclado e baquetas. É só andar até eles: o estojo vem para a mochila sozinho, e o instrumento aparece no palco com um "plim".
2. **Ligar o som.** No palco há três caixas de som apagadas. Cada toque acende uma caixa e soma uma camada da música do festival: a bateria, depois o baixo e a guitarra, depois o teclado com a melodia. Não existe ordem errada.
3. **O show.** Com as três acesas, acontece tudo junto:
   - o vocalista começa a cantar;
   - os holofotes acendem;
   - a plateia vem para a grade e pula;
   - caem confete e estrelinhas.

   A criança pode subir no palco. Com a guitarra de brinquedo na mão, **cada toque toca um acorde no tempo da música**: o jogo encaixa o toque no tempo e sempre na nota certa, então não dá para errar. O show dura uma volta da música (~40 s) e termina com o acorde final e o aplauso.

Dá para fazer de novo sempre que quiser, sem moedinha por ação. Com amigos, todo mundo vê o mesmo show e cada um toca a sua guitarra.

**Alternativas descartadas:**
- montar o palco bloco por bloco: repete o canteiro da cidade;
- karaokê, ou ritmo com acerto e erro: parece prova e frustra quem tem 3 anos.

### As missões (3, só moedinhas, 15 no mundo)
No jeito da 031:
- o cartão mostra o que fazer à esquerda e o resultado à direita;
- o selo mostra a ação;
- as moedinhas aparecem antes e só são pagas no fim.

| | Cartão (esquerda → direita) | Alvo do guia | No lugar | Conta (núcleo) | Moedinhas |
| --- | --- | --- | --- | --- | --- |
| **f1 Os instrumentos da banda** | guitarra-raio + selo da lupa (achar) → os três instrumentos no palco | o estojo mais perto ainda no chão | andar até ele: vem para a mochila, ✓. Bolinhas: guitarra, teclado, baquetas | `achou:instrumento` × 3 | **4** |
| **f2 Feno para 2 lhamas** | lhama + selo do fardo de feno → lhama feliz com coração | a lhama do pastinho ainda sem comida | o feno aparece na mão ao chegar; tocar na lhama: corações e ✓ | `criou:cervo` × 2 (a regra de 1 minuto da 023) | **5** |
| **f3 O grande show** | caixa de som apagada + selo do dedinho que toca → o palco aceso com confete | a escadinha do palco | tocar nas 3 caixas: cada uma acende (a bolinha é a caixa acesa); o show começa sozinho e a festa vem no fim | `show:caixa` × 3 | **6** |

- **Ordem:** a f1 vem primeiro, porque é ela que põe os instrumentos no palco. A f2 pode ser feita a qualquer hora. A f3 só depois da f1: sem instrumentos não tem show.
- **Volta só quando escolhida de novo:** os estojos voltam para o campo e as caixas se apagam quando a criança escolhe a missão outra vez (o "brincar"), nunca com o tempo.
- **Sem pressão:** nada de prazo, contagem, estoque que gira ou sorteio.
- **Desenhos** (`anos80Arte.ts`): conferidos a 96, 48 e 28 px na folha `referencia/imagens/desenhos-folha.jpg`.

### As fantasias (Dos temas, livres como na 017)
1. **Roqueira do Palco / Roqueiro do Palco:** o look do vocalista, ajustado ao corpo da criança.
   - Peças: jaqueta de tachinhas com gola alta, faixa no braço, munhequeira, faixa na testa, tênis de cano alto e calça justa com uma listra.
   - O cabelo da criança fica como é. O cabelão de cachos é uma peça opcional: sai e volta com um toque.
   - Cores principais: vermelho, rosa-choque, turquesa e roxo.
2. **Dançarina do Neon / Dançarino do Neon:** moletom de ombro caído, legging, polainas e faixa na testa. Cores: rosa-choque, turquesa, amarelo e roxo.
3. **Patinadora / Patinador:** viseira, joelheiras, cotoveleiras e patins de rodinhas coloridas, que são só de enfeite (não mudam a velocidade). Cores: laranja, turquesa e rosa.

Cada fantasia pode ter várias cores ao mesmo tempo. Nenhuma tem listras na ordem do arco-íris.

### A banca do festival (só do tema, preço fixo, sempre à venda)
| Item | Quantidade | Preço |
| --- | --- | --- |
| Piso de pista que acende (turquesa e preto) | 12 | 3 |
| Banco de fita cassete | 2 | 3 |
| Letreiro de neon (estrela com raio) | 4 | 4 |
| Holofote | 4 | 4 |
| Globo de espelhos | 1 | 5 |
| Rádio gigante | 1 | 5 |

O toldo da banca é roxo e branco, de duas cores, como nos outros mundos.

### A música e os sons
**A amostra** (`referencia/sons/festival-demo.mp3`, ~22 s) é composta aqui, sem nada de música existente:
- a introdução com arpejo de sintetizador e a contagem nas baquetas;
- o riff galopando na guitarra abafada;
- o refrão:
  - a melodia no sintetizador, dobrada pelo glockenspiel (é o que dá o jeito de brinquedo);
  - o bumbo duplo macio em semicolcheias;
  - acordes de quinta numa guitarra com drive leve;
- a subida e o acorde final, com a caixinha de música brilhando por cima.

O caminho é o mesmo da 019: partitura em código, FluidSynth com FluidR3_GM (MIT) e ffmpeg.

**A trilha do jogo** (na implementação, com a régua da 019) vai em camadas:
- base: baixo de sintetizador e bateria eletrônica bem baixinha;
- dia: a melodia, em duas versões;
- entardecer: guitarra limpa com eco;
- noite: sintetizador macio, mais lento, sem bateria;
- amigos: palmas;
- andar: chimbal;
- chuva: sintetizador agudo em gotinhas;
- o show: a música inteira, com as três camadas que as caixas acendem.

Não há camada de perigo, porque a noite é mansa. A trilha fica mais baixa que os efeitos e as vozes, no volume da régua; a amostra está mais alta só para dar para ouvir.

**Sons:**
- aplauso e "uhuu" de plateia de brinquedo, curtos;
- o "plim" do estojo, o "tum" da caixa acendendo e a chuva de confete;
- o chocalho do ouricinho e o "bé" da lhama;
- o fliperama ao longe, com bipes nossos e raros.

Nada toca em laço contínuo.

## A revisão do consultor de experiência (uma rodada, 14 nov 2026)
O consultor olhou as fotos da primeira rodada. O que foi aplicado nesta rodada do esboço:
- **Regras:**
  - a guitarra em V virou a guitarra-raio (forma inventada; o V lembra silhueta de marca);
  - os dois arcos de neon, rosa e turquesa, viraram um arco de lâmpadas de uma cor só (liam como arco-íris);
  - as máquinas do fliperama ficaram em três cores alternadas;
  - a camiseta da guitarrista ficou lisa;
  - a faixa da testa ficou fina, lisa e sem pontas;
  - os avisos de texto somem nas fotos do quadro.
- **O vocalista:** juba comprida em vez de bolinhas, calça inteira à vista, tachinhas maiores, microfone de grade cinza e cabo escuro. Ele canta na ponta da passarela, com o siga-me.
- **O palco:** parede de amplificadores, caixas penduradas 2 × 4, flâmulas nas torres, praticável mais alto, fumaça visível, feixes que somem na ponta e mais fracos no entardecer.
- **A noite:** luz e ambiente mais baixos, e a pista acesa espalha luz. O gramado ainda fica claro demais de noite no esboço (o motor tem um piso de luz para o chão); acertar isso é da F1.
- **O quadriculado** fica só na pista; o palco virou preto fosco, e o fliperama ganhou carpete roxo.
- **O globo** fica num arco de treliça com luzinhas (antes parecia trave de futebol).
- **O ouricinho** ganhou moicano de barbatanas, espinhos e pezinhos.
- **A lhama:** fardo de feno dourado com cintas rosa no mundo e no desenho, e pastinho menor.
- **Desenhos:**
  - baquetas viraram tambor com baquetas (o X confundia com o fechar);
  - teclado com teclas gordas;
  - f1 com a lupa e f3 com o dedinho que toca (o selo é a ação);
  - a banda pronta simplificada;
  - o holofote inclinado com o cone de luz.
- **A fita cassete** ficou rosa no mundo e no desenho, com a base em trapézio e os parafusos.
- **Fotos novas:** os pôsteres, a barraca do lanche e o rádio.

Ficou para a implementação:
- poças de luz colorida no chão embaixo de cada feixe;
- a pista que acende sob os pés;
- o gramado escuro de verdade à noite;
- o lápis girando na fita.

## O que fica de fora (cortado de propósito)
- A van andando pelo campo, ônibus da turnê ou qualquer veículo que se mexa.
- Rinque de patinação de verdade (patinar mais rápido, cair). Os patins são só de enfeite.
- Fliperama jogável. As máquinas são de enfeite: um toque faz um som e um brilho.
- Fita de vídeo e videolocadora.
- Karaokê, pontuação e acertar o ritmo.
- Mais missões e fantasias de prêmio. Como na 031, vêm depois, juntas.
- Lama, chuva no show, fogo e multidão apertada.

## Impacto na rede (`VERSAO_REDE`)
Hoje é **7**. **Precisa subir para 8**, uma vez só, com o site e o servidor publicados juntos, porque:
- o festival é gerado por um planejador próprio (uma `planta` nova no `EstiloMundo`, que o `estiloSeguro` precisa deixar passar), e um navegador de antes veria outro chão que o servidor;
- os blocos novos (103 em diante) entram na geração;
- `MundoAlma` ganha o festival, e ele vai dentro da vista da alma, da banca e das recusas;
- o show tem estado no núcleo e mensagens novas:
  - o estado: as caixas acesas, os instrumentos no palco, o show tocando;
  - os eventos: `achou:instrumento`, `show:caixa` e `show`, com o tempo da música para todo mundo ouvir junto;
  - o toque na guitarra vai como comando, com saneamento e limite por segundo;
- as fantasias novas vão na aparência (`sanearAparencia`).

As 36 sessões gravadas não mudam: o planejador só existe com os povoados ligados, como o canto da 031.

## Fases
| # | Fase | O que entra |
| --- | --- | --- |
| F1 | **Pele e terreno** | o tema registrado (nomes, céu, água, cores, cartão); os blocos 103+ com as texturas; os exclusivos por planta; o planejador do festival (palco, campo, fliperama, pista, portão, barracas); proteção; nascer vendo o palco; `estiloSeguro`; paridades |
| F2 | **Gente e bichos** | os moradores (vocalista, roadie, guitarrista, lanche, dançarina, patinador) e as trocas; os 5 bichos, com a lhama e o ouricinho manso; testes de encaixe e dos bichos |
| F3 | **O show no núcleo** | instrumentos, caixas, o show com o tempo da música e a guitarra que toca no tempo; comandos com saneamento, teste no modo nuvem, salvar e reabrir; `VERSAO_REDE` 8 |
| F4 | **Alma e missões** | o `MundoAlma` do festival, f1–f3, a banca, o guia da 030 (alvos e busca de caminho no festival), os desenhos e o baú |
| F5 | **Fantasias** | as 3 fantasias do tema, as peças novas, o encaixe e a sugestão ao criar mundo |
| F6 | **Som** | a trilha em camadas gravada, as vozes, a plateia e a régua de volume |
| F7 | **Acabamento e fechamento** | desempenho no meio do show, capturas, vitrine, auditoria, publicação, rodada em família e relatório visual |

Uma fase por vez (o computador do dono é um só). As fases F1 e F2 já dão um mundo para passear; F3 e F4 são o coração.

## Experiência medida (para não frustrar)
- **Ver o que fazer em 10 s:** ao nascer, o palco está à vista (20 de 20 sementes testadas).
- **Primeiro instrumento em até 1 minuto** com o guia, e as três missões em até 6 minutos no ritmo de criança.
- **Nenhum toque perdido no show:** todo toque na guitarra toca, encaixado no tempo em até 1/8 de compasso, e nunca desafina.
- **O show começa em até 1 s** depois da terceira caixa e dura uma volta da música (~40 s). O controle continua livre.
- **Desempenho:** 45 quadros no celular, de noite, no meio do show (8 holofotes, confete, faíscas, 12 moradores).
  - Os feixes de luz usam um material só; o confete e as faíscas são instâncias.
  - Se não couber, primeiro saem a fumaça e metade do confete.
- **Volume:** a música do show fica abaixo dos efeitos e das vozes (régua da 019), e o aplauso nunca passa do teto.
- **Nada tapa o HUD** com o quadro, a banca e a festa abertos (1280×720, 844×390 e 390×844).
- **Rodada em família** antes de publicar.

## Cuidados legais (ver `.sdd/cuidados-legais.md`)
- **Pessoas e marcas reais:** só arquétipos da época.
  - Nenhum rosto, nome, assinatura, figurino de palco, logotipo, mascote, capa de disco ou música de alguém de verdade. O vocalista é o boneco do jogo com peças genéricas da época.
  - O festival não usa o nome, o logotipo nem o símbolo de nenhum festival de verdade. "Rock in Rio" é marca registrada; o mundo diz só "festival".
- **Fliperama:** telas de jogos inventados, sem nenhum personagem, nome ou forma de jogo conhecido (nada de bolinha amarela comendo pontos, nada de nave de jogo famoso).
- **Música:** composta aqui, nota por nota, sem nenhuma frase de música conhecida, nem curta. Galope, acordes de quinta e o modo mixolídio são a linguagem comum do gênero, não obra de ninguém. Antes de publicar, alguém que conheça o rock da época ouve a amostra para conferir que ela não lembra nenhum riff ou refrão famoso.
- **Para crianças:** sem caveira, chifre, fogo, bebida, cigarro, briga ou susto. A pirotecnia são estrelinhas frias.
- **Sem arco-íris em roupa e objeto:** cores fortes à vontade, mas nunca o espectro em ordem como faixas, nem bandeira.
- **Moedinhas:** só no fim da missão e mostradas antes; banca com preço fixo; nada de pressa nem sorteio.
- **Arte original:** tudo feito aqui, em código. Nada de modelo baixado, nem CC0.

## Riscos
- **Atlas:** só há 15 lugares livres. O tema tem que caber em até 8 texturas novas: piso quadriculado, pano do palco, neon rosa, neon turquesa, tablado, cascalho do festival, grade de luz e letreiro. O resto vira peça de brinquedo.
- **Desempenho do show:** os feixes transparentes e o confete são o maior custo. Entram em instâncias e com teto. No esboço, foram conferidos só de olho, sem medida.
- **A música sincronizada com amigos:** o núcleo manda o tempo do show, e cada aparelho toca a música do pacote a partir dali. Um atraso de rede pequeno não importa, porque o toque encaixa no tempo de cada aparelho.
- **Fantasia de cabelão:** não pode atravessar capuz, chapéu ou o cabelo da criança. Por isso o cabelão é uma peça opcional, e o teste de encaixe da 017 cobre.
- **Cabeça grande do boneco:** o braço levantado não passa da altura da cabeça. No esboço, a pose de show ficou com o microfone perto da boca e o outro braço aberto, e a plateia com os braços em V.

## O que o esboço tem de provisório
- **Céu e texturas:** o céu foi trocado por um entardecer magenta e uma noite roxa. Duas lãs foram repintadas (rosa-choque e turquesa) e o vidro virou só moldura. Na F1, isso vira o céu do tema e os blocos 103+.
- **Mundo-base:** o palco nasce num mundo do Rancho Alegre aplainado, por isso as árvores da beira são do Rancho.
- **Peças:** palco, torres, holofotes, caixas, bateria, guitarra, fliperama, rádio, fita, barracas, van, lhamas e ouricinho foram montados peça por peça, sem fundir. Na implementação, viram peças fundidas e instanciadas, dentro do orçamento.
- **Missões, banca e festa:** são as peças de verdade da 023 e da 031 com dados do esboço. Nada vai ao núcleo nem à rede.
- **O palco do esboço** não entra no jogo: `src/esboco/anos80*.ts`, `?esboco=anos80` e `e2e/esboco-anos80.spec.ts`.

## Perguntas ao dono
1. **O nome do mundo.** Recomendo **Festival Estrela**: a estrela de neon é o símbolo do palco e de tudo no mundo. Outras opções: "Vila do Rock" e "Rock Neon". Evitei "Cidade do Rock", que é o nome do lugar do festival de verdade.
2. **A atividade é o Show da Vila** (achar os instrumentos, ligar as caixas, tocar a guitarra no tempo sem errar)? Recomendo que sim: é só tocar, sempre dá certo e é diferente do canteiro e da roça.
3. **As três missões e as moedinhas** (f1 instrumentos 4, f2 feno para as lhamas 5, f3 o grande show 6)? Recomendo assim. A f2 repete de propósito o jeito de dar comida da 031: é a mais fácil e a criança já conhece.
4. **O vocalista como morador-símbolo e como fantasia (Roqueira/Roqueiro do Palco), com o cabelão opcional?** Recomendo que sim, com o cabelão como peça que se tira e põe.
5. **O bicho da noite é o ouricinho do moicano, e a lhama de franja é o bicho grande?** Recomendo os dois. O moicano brilhando de leve leva o neon do mundo para os bichos.
6. **Os cortes desta rodada:** van parada, patins de enfeite, fliperama de enfeite e nada de fita de vídeo. Recomendo cortar, para caprichar no palco, no show e no fliperama. Se o senhor quiser só uma coisa a mais, a melhor candidata é a máquina de fliperama que toca um joguinho de 10 s com um toque.

## Decisões do dono
- 13 nov 2026: aprovado como ideia. Entra intercalado na sequência (022 → 023 → 024 → 020 → 025). Começa por esboço, como os mundos da 013 e da 014.
- 14 nov 2026:
  - puxar agora, já nascendo completo: missões, banca, fantasias, sons e tudo o que o Rancho e a Cidade têm;
  - mais heavy metal, no clima dos grandes festivais dos anos 80;
  - um vocalista marcante inspirado no estilo da época, nunca uma pessoa de verdade;
  - muitas cores, sem arco-íris em roupa e objeto;
  - "o melhor mundo do jogo, o mais caprichado, nostálgico".
