# Backlog

Ideias e pedidos do dono que ainda não viraram spec, e a fila combinada. A ordem é combinada com o dono na hora; o número da spec não é a ordem. Atualizar ao fechar cada spec.

## Fila combinada (23 nov 2026; a 037 entrou em 24 nov)

**Ordem de execução (dono, 6 dez 2026; vale sobre a numeração abaixo, que é histórica):**
1. ~~**027** Noite das Fantasias, parte 3 (os passeios)~~ **publicada em 9 dez** (ver "Feitas"). Falta a rodada em família.
1a. ~~Acabamentos da 027 parte 3~~ **publicados em 9 dez à noite** (merge 3deff29d, ramo `fix/027-acabamentos`):
   - a abóbora gigante simpática;
   - o morceguinho refeito gordinho (prancha B, escolha do dono), virado um tico para fora, para não encostar em quem monta na frente;
   - a gola do vampiro e as golinhas das capas presas no tronco, sem entrar na cabeça, e abaixo do alto da cabeça em toda pose;
   - a capa curta sem cara de babador;
   - sem barulho de passo na vassoura (pedido do dono);
   - a câmera montada no carrossel com a tela deitada mais perto;
   - fotos regravadas.
   - **Conferência:** 85 min e mais 47 min, com a paridade 36/36; nada caiu só no ramo.
1a'. **Lista de depois dos acabamentos** (médios e detalhes dos revisores de 9 dez, conserto solto antes da 020). **10 dez:** feitos no ramo `fix/027-depois`, falta a conferência e publicar (ver a Situação da 027). Sobram para uma próxima: a capa de estrelas de lado que lembra varinha, a "prateleira" da capa do vampiro de lado, o vampiro escuro à noite sobre o morceguinho, o príncipe que parece careca de costas, a manchinha no queixo e a tira na nuca do morceguinho, e o pedreiro grande atrás do joystick na foto da chegada.
   - a capa vista de lado vira uma vara ou tábua dura (vampiro, herói, estrelas, bruxinha, príncipe);
   - a vampirinha montada, vista de três quartos por trás: a aba da gola cruza a bochecha;
   - a aba da gola de perfil parece tapa-orelha;
   - na câmera do jogo montada, o morceguinho da própria criança quase não aparece, e o de trás parece colado no quadril dela;
   - o príncipe passa por dentro das abóboras do chão;
   - a capa de estrelas sem estrelas visíveis no tecido;
   - na foto do laço, a criança minúscula atrás da abóbora do arco;
   - o morceguinho: a mancha cinza sob o queixo de noite e a tira clara na nuca;
   - as réguas exatas que não fecham: a coxa de quem monta entra de 4 a 10 cm no corpo do morceguinho, e a gola alta encosta uns 4 cm na orelhona do de trás. Os testes seguem com a conta antiga e registram a exata.
   - **Quarentena:** `lampioes-027:174` (um bicho nasceu ou sumiu na medida) e `premium-presentes:298` (1101 ms, com teto de 1000) caíram na conferência de 9 dez.
1b. **(Consertado em 10 dez no ramo `fix/guia-chegada-c6`, junto com a 1a'.) Defeito antigo: a mãozinha da dica na chegada** (`guia-chegada` c6, `e2e/guia-chegada.spec.ts:212`): a mãozinha não aparece em até 4 s. Cai também na `main` (achado na conferência da 027, 9 dez).
1c. **Limpeza:**
   - o `Ref.barra` espelha a caixa e deixa as varetas quase transparentes; é usado em 206 lugares de outros mundos;
   - `encaixeFantasias` e `encaixeFantasiasFesta` com uns 200 s no Vitest: passar para a régua com chave;
   - suítes antigas de e2e (`capturas-037`, `noite-fantasias-fotos`) que chamam o `pick` sem a escala da página.
2. **020** Casca nativa (o app nos aparelhos da família, sem loja)
3. **045** Riqueza do Doce Reino
4. **046** Riqueza do Rancho Alegre
5. **044** Riqueza da Exploração Lunar
6. **024** Conta da família
7. **025** Comprar com dinheiro de verdade (pelos pais, na conta da família; testada no modo de teste das lojas, antes de publicar)
8. **047** Publicar nas lojas (a última)
- Consertos soltos entram entre as specs.

**Saíram do backlog (dono, 6 dez 2026):**
- **029, WebGPU:** declinada, porque a medida no iPhone (13 nov) não mostrou ganho que valesse. A página escondida `?medir=webgpu` sai numa limpeza.
- **Mundo de criaturas de Halloween fofas:** já é a Noite das Fantasias (027); era a ideia original que ficou no radar.
- **Primeira pessoa no carro e nos brinquedos de andar** (pedido do filho, 26 nov): não vamos fazer.
- **Faixa azul embaixo no iPhone pelo ícone da tela de início:** deixa de existir com a casca nativa (020).
- **Registro da marca no INPI:** não agora.
- **043, Ícones em vetor no jogo inteiro:** declinada depois do esboço (dono, 6 dez: "não vamos mudar os do jogo, somente os do menu inicial que já ajustamos, que era o que incomodava"). Os ícones de dentro do jogo ficam como estão. Saem junto os ícones parecidos da tela de título: o que incomodava já foi ajustado na 028 e na 041.

**Conferência mais rápida (042):** feita e integrada em 7 dez (ver "Feitas").
1. ~~**Lojinha maior**~~ **publicada em 24 nov** (ver "Feitas"). (decisão do dono em 22 nov; spec nova, 036): o filho já comprou os 6 itens da lojinha premium.
   - **12 itens novos**, com preço fixo, sem nada que some ou é sorteado;
   - a ideia do filho é um brinquedo de andar (patinete, carrinho), diferente da vassoura-patinete da festa;
   - primeiro vai um **esboço com uma foto de cada item candidato**, para o dono escolher com o filho;
   - junto vai o conserto do **Unicórnio-pônei**, que tem borda estranha, brilho forte demais e treme quando voa (é defeito, e o orquestrador decide).
2. ~~**037, Construir melhor**~~ **publicada em 26 nov** (ver "Feitas"). (pedido do dono em 24 nov, vindo do filho; logo depois da lojinha):
   - **câmera em primeira pessoa num botão de trocar** (olho), com transição suave, as mãozinhas segurando o bloco, a escolha guardada no aparelho; volta sozinha à terceira pessoa ao comprar ou vestir na lojinha. Esboço primeiro;
   - **bloco nunca em cima de corpo** (defeito): hoje o núcleo só olha os jogadores, numa caixa menor que o corpo, e deixa pôr bloco em cima de bicho e de amigo, que ficam presos. Recusar onde houver criança, amigo, bicho ou morador, e soltar quem ficar preso;
   - **bloco só encostado**, em todos os modos: o bloco só entra encostado em outro bloco ou no chão (lado, embaixo ou em cima), com o tremor de mão das outras recusas.
3. ~~**038, retoques e a moto dourada**~~ **publicada em 26 nov** (ver "Feitas"). (antes: "Redesenho de dois itens antigos") (decisão do dono em 24 nov, pelo portão visual da 036; spec pequena logo depois da 037). Os dois continuam com quem já comprou e só mudam de desenho:
   - a camiseta de aquário: o peixe laranja de listras brancas pode lembrar um personagem de filme conhecido;
   - o tênis de 20 moedinhas: as listras rosa, amarela e azul ficam perto de arco-íris.
   - **e os pés no pedal** (dono, 25 nov): na bicicletinha (e no carrinho de pedal), o pedal gira mas os pés pedalam flutuando em cima, sem encostar. É o mesmo problema que as mãos tinham no guidão (resolvido na 036 apontando o braço para o ponto de segurar): apontar a perna para o pedal, com teste de distância.
   - **a moto dourada na lojinha** (pedido do filho, 25 nov): mais um brinquedo de andar, de criança, original (nada de marca), dourada com brilho contido e sem arco-íris; mesmas regras dos brinquedos da 036 (só enfeite, comprar já monta, as mãos no guidão e os pés nos pedais). Esboço primeiro, com 2 ou 3 versões e o preço proposto para o dono.
4. **039, Móveis e utensílios, em duas partes** (**as duas partes publicadas em 27 nov**; falta a rodada em família) (o dono decidiu dividir em 26 nov, depois da revisão: a parte 1 é a cama nova, sentar e deitar, sofá, cadeira, criado-mudo, abajur, tapete, pia e guarda-roupa, com as receitas e as abas; a parte 2 é fogão, geladeira, mesa, TV e som, o que todos veem junto) (ideia do dono em 26 nov, logo depois da 038): a casa por dentro está pobre. Móveis de verdade, com relevo e no estilo dos nossos brinquedos, e não cubos pintados. Original: nada copiado de outro jogo.
   - **A cama nova** (saiu da 038): dois blocos de comprimento, com cabeceira, travesseiro e cobertor em relevo, com a cara do ícone da barra ("o ícone fica bonitinho, mas na hora que você coloca é um terror"). Pôr e quebrar como a porta (duas partes); o que acontece com as camas que já existem; dormir com os amigos.
   - **Ideias do dono:** cozinha, sala, TV, aparelho de som; "pensar fora da caixa".
   - **Geral, valendo em todos os mundos** (dono, 26 nov): o conjunto básico de casa de criança (cama, mesa, cadeira, sofá, geladeira, fogão, pia, TV, aparelho de som, guarda-roupa, abajur, tapete), como os blocos e as ferramentas. As versões temáticas ficam para a "Riqueza nos mundos antigos" e para cada mundo novo.
   - **Começa por um estudo e um esboço:** o que entra em cada cômodo; o que cada móvel faz ao toque (interações realistas: a TV liga com desenho original, o som toca uma musiquinha do jogo, a geladeira abre); de onde a criança tira os móveis (criação, criativo, lojinha); o custo de desenho; nada que assuste. 2 ou 3 caminhos para o dono escolher.
5. **027, Noite das Fantasias, partes 2 e 3** (`.sdd/specs/027-mundo-halloween/`, branch `feat/027-noite-das-fantasias`). A parte 1 está no ar desde 22 nov. Faltam:
   - ~~a parte 2, por dentro~~: **publicada em 29 nov** (os três lugares por dentro e as missões n6 a n8, `VERSAO_REDE` 21, com o balão da Vila); falta a rodada em família;
   - **Conserto da torre do Castelinho (achado do dono jogando, 29 nov):** não dá para subir a escada em caracol (o boneco atravessa os degraus) e não dá para descer pelo escorregador. Investigar no aparelho dele (o toque na torre, a subida num toque, a colisão da escada, a saída pela janela). Entra na sequência, sem parar a 028.
- **Pausa e créditos que cortam sem mostrar que rolam** (2ª revisão das fotos da 028, 29 nov; já era assim na main): no celular deitado, a pausa termina no meio da fileira Inventário/Mapa/Diário, e no computador o "Tela inicial" fica de fora, sem sinal de rolagem. Nos créditos, uma caixa rola dentro do painel, que também rola, e corta linhas ao meio ("Vozes" pela metade). Dar um sinal de que há mais, ou caber sem rolagem dupla.
   - a parte 3, os passeios: a vassoura-patinete, os brinquedos e as missões n9 e n10 (em andamento; onde parou, na Situação de 8 dez).
- **Soltar o balão de presente da Vila Neon** (achado do filho do dono, 28 nov; o dono decidiu "solta e pega outro"): hoje o balão de presente da Dona Flor (f6) fica na mão para sempre. Na roda de gestos aparece "Soltar balão" só enquanto a criança está com ele. Ao soltar, o balão sobe devagar com um brilhinho e some no céu. Depois, tocar na Dona Flor dá outro, de graça, quantas vezes a criança quiser. Mexe no núcleo (`nucleo/vilaMissoes.ts`, o salvo de quem leva o balão) e no protocolo: vai junto da `VERSAO_REDE` 21 da 027, parte 2, como conserto à parte, para não subir o protocolo duas vezes.
5a00. **~~Defeito no ar: o "Personagem" da tela de título não mostra nada~~ (consertado e publicado em 29 nov: o fundo da marca atrás de tudo, com o e2e titulo-telas de guarda)** (achado do filho do dono em 29 nov, depois da 028): só aparece o "Jogar", sem os ícones, sem as roupas e sem o boneco. A suspeita é a tela de título nova, com a arte da marca no fundo. Prioridade acima da 041.
5a0. **Truque das 500 moedinhas** (**publicado em 29 nov**) (pedido do dono em 29 nov, para o filho testar a lojinha): 7 toques no "toy" do logo na tela de título dão 500 moedinhas, **uma vez só por aparelho, para sempre** (correção do dono, 29 nov), sem nada na tela que ensine. Feito no ramo `feat/truque-moedas` (`src/ui/truqueMoedas.ts`, a marca em `terrario:alma-crianca-truque`); a conferência foi reduzida a pedido do dono (tsc, Vitest inteiro, build, o e2e dos 7 toques e o `nome-028`). Temporário: **sai antes das lojas (020)**: tirar o `truqueMoedas.ts`, a ligação no título (`src/ui/interface.ts`), os dois testes e a linha do `e2e/areas.json`.
5b0. **Defeito: a câmera de chegada nasce dentro de construção** (achado no portão da 041, 1 dez): na Cidade Grande, no Doce Reino e no Rancho (mundo na nuvem), a câmera de terceira pessoa de quem chega fica colada no boneco ou dentro do canteiro ou de um andaime, porque bate na construção atrás do nascimento. O boneco aparece como "cabeça enterrada". Mexe no ponto de nascimento ou na câmera de chegada (núcleo e câmera), fora da 041.
5b. **041, Brincar junto: achar e bater na porta** (**publicada em 1 dez 2026**; falta a rodada em família) (pedido do dono em 29 nov, antes da 040). Os filhos não leem e não conseguem entrar um no mundo do outro. O fluxo é sem adultos: Esboço feito em 29 nov (esboco/041-brincar-junto, fluxo em duas raias em capturas-041/esboco/). **Ajuste do dono no esboço:** o botão de "brincar junto" com as duas carinhas chapadas não tem a cara do jogo; trocar por um botão com ícone e palavra, com mais cara de jogo em rede (por exemplo, dois bonecos de verdade do jogo e o texto "Brincar junto"). **Spec revisada e APPROVED em 29 nov.** Fora dela, para o backlog: **mandar embora sem texto** (a carinha do amigo no painel com um ✗; as lojas pedem denunciar e bloquear).
   - na tela de título, o botão de duas carinhas mostra todos os mundos abertos (de qualquer pessoa, decisão do dono), cada um com a carinha do boneco do dono e o tema;
   - tocar bate na porta;
   - o dono do mundo vê a carinha de quem chegou com um ✓ verde e um ✗ grandes, com campainha, sem texto.
   
   Muda a decisão da 010 ("sem lista pública"). Cuidados padrão: sem nome nem texto na lista, sem conversa livre, limite de batidas e quem levou ✗ não bate de novo naquele mundo por um tempo. Rever nas lojas (020): lista pública num app infantil pesa nas regras de família da Google e da Apple. Esboço com o artista em 29 nov.
5c. **020, Casca nativa** (a ida às lojas virou a 047, a última da fila; dono, 6 dez) (dono, 6 dez: "precisa acontecer antes da loja de aplicativos"; spec em rascunho em `.sdd/specs/020-lojas/`): o jogo dentro de um app de verdade, sem reescrever (Capacitor no celular, Tauri ou Electron no computador), com as regras de jogo infantil das lojas. Antes de ir às lojas: tirar o truque das 500 moedinhas, desligar o contador de quadros de fábrica e fechar o repositório público. A faixa azul do iPhone pelo ícone da tela de início deixa de existir com o app. Ordem a combinar com o dono.
> **Parada combinada (dono, 1 dez):** ao concluir a 041, segurar; a 040 só começa quando o dono avisar.
5a. **040, O som de dentro de casa** (**publicada em 5 dez 2026**; falta a rodada em família) (pedido do dono em 28 nov, "quando fizer sentido, sem parar o que está fazendo"; entra logo depois da parte 2 da 027, antes da parte 3). Dentro de casa, o som de fora (a chuva, a música e o burburinho da festa, os bichos, o vento) fica abafado e mais baixo, e com a porta fechada abafa mais. Vale em todos os mundos: nas casas prontas (a Casa anos 80, a Casa da Vovó, a Loja, o Castelinho e as outras) e nas casas que a criança constrói (teto em cima e paredes em volta). O som de dentro (a lareira, a TV, o som da 039) continua normal. A experiência medida: a passagem leva uns 0,5 s, sem corte seco; e de dentro ainda dá para ouvir que chove, baixinho. A parte 2 da 027 já traz o `dentroDoBaile`, que esta spec generaliza.
6. **Riqueza nos mundos antigos**: **044 (Exploração Lunar), 045 (Doce Reino) e 046 (Rancho Alegre)**, um por spec, depois da 027, na ordem que o dono escolher. Cada um ganha:
   - lugares por dentro;
   - objetos, brinquedos e veículos de toque;
   - moradores com nome e missões com história;
   - barracas de comprar e comer com as comidas do tema (o que a 032 deixou para depois).
   - **os móveis do tema**, versões temáticas dos móveis gerais da 039 (dono, 26 nov), só no seu mundo. Exemplos: no Doce Reino, sofá de bolo e geladeira de sorvete; na Lua, cama-cápsula e TV de painel de nave; no Rancho, fogão a lenha e cadeira de balanço. Também valem para a Vila Neon (TV e som com luzinhas), a Cidade Grande e a Noite das Fantasias (abajur de abóbora fofinha), quando cada uma ganhar a sua spec de riqueza.

## Jeito de testar (decisão do dono em 22 nov 2026)
- **A conferência passa a ser por área**, escolhida pelo que mudou:
  - uma suíte curta de fumaça, de uns 15 min;
  - a paridade só quando mexer no núcleo ou na rede;
  - as três telas só nos testes de leiaute;
  - os testes instáveis consertados, ou tirados do caminho que bloqueia a entrega.
- **Nada de testes à noite** (a ventoinha), e nada de entregas em pedaços sem valor.
- **Medir a qualidade:** em cada entrega, registrar o tempo da conferência e os defeitos achados depois de publicar. A referência do jeito antigo é a parte 1 da 027, com 4 a 6 h de conferência. Se a qualidade piorar, revemos.
- **Feito em 24 nov 2026** (main fb35dff): `node scripts/conferir.ts`, o mapa `e2e/areas.json`, a fumaça de uns 11 min e a quarentena. Uma mudança típica conferida em uns 30 min, contra 2 h 17 min do regime antigo. O passo 6 do `CLAUDE.md` já cita o script.

## Repositório público
- Em 22 nov, o dono abriu o repositório `terrario` para contornar o limite de gastos das Actions.
- **Fechar antes do lançamento nas lojas (020).**
- A varredura de segredos de 22 nov não achou nada no histórico (chaves da Azure, SAS, tokens do GitHub, Anthropic e AWS, chaves privadas, senhas).
- Os workflows só usam `secrets.*` e rodam em push na `main` e `workflow_dispatch`, nunca em `pull_request`.

## Esperando o dono
- **028, Kubitoy: publicada em 29 nov 2026.** O jogo está em `kubitoy.com` (o `.com.br` e os `www` redirecionam; o endereço antigo leva ao novo). Faltam a rodada em família, o dono reinstalar o ícone, e, quando o dono quiser, apagar o `terrario.tmdevlab.com` (T12). Depois dela: 024 (conta da família), 020 (lojas), 025 (loja do jogo).
- **Rodadas em família pendentes:**
  - 010 (15 minutos em dois aparelhos);
  - 013 (Rancho);
  - 015;
  - 023;
  - 026 (Vila Neon);
  - 032;
  - 033;
  - 034 (os cinco mundos, a escolha de mundos, os ícones dos gestos, e quem cria o mundo vendo o amigo);
  - 035 (levar o mundo para a nuvem, o amigo entrar, cair e voltar, e sair para outro mundo);
  - 027 parte 1 (a festa inteira, com o celular deitado também, por causa da perda do contexto WebGL vista só na ponte da placa do WSL). Para olhar com as crianças: o pelo do Monstrinho de noite (parece musgo?), a gola do vampirinho (parece orelha?) e o lençol do fantasminha, mais cinza de noite;
  - a 023 também pede: fps com 4 amigos de premium, o provador girando e se a criança de 3 a 4 anos entende a troca dragão e capa e o pote de moedas.

## Paradas
- **022, Câmera em lugar apertado:** "deixa isso aí parado" (13 nov). O recorte de adereços continua fora.
- **033, terceiro nível da roleta:** depois (ex.: "Festa" dentro de Gestos).

## Testes instáveis e defeitos achados nos testes (24 nov 2026)
- **A quarentena** fica em `e2e/areas.json`, com o motivo de cada teste (9 em 24 nov). Ela roda à parte e não segura a entrega. Instável novo entra lá com o motivo e só sai consertado.
- **Defeitos do jogo achados pelos testes, ainda abertos:**
  - **Nuvem, tirar e pôr na mesma célula com a conexão morrendo** (25 nov, do conserto dos blocos que somem): se os dois já entraram e a confirmação se perdeu, o reenvio pode deixar a célula vazia, calada. Precisa do núcleo ignorar o comando repetido (mexe no servidor).
  - **Nuvem, a página recarregada em menos de 30 s não confere nada** (25 nov): os ids dos comandos recomeçam do 1. Começar o id de `Date.now()` ou zerar o `ack` em página nova.
  - **Instável:** `amigos-sem-atrito.spec.ts:41` mostrou o nome sugerido em vez do digitado (1 vez; passou 4 de 4 sozinho).
  - **A tela trava ao ver um premium pela primeira vez:** quando a amiga veste um premium (capa de estrelas, pinguim, camiseta), a tela de quem vê para de 730 a 870 ms, provavelmente compilando os materiais. A amiga aparece em 1,1 a 3,5 s, e o limite é 1 s. Pesa na 036 (itens novos): conferir na T08.
  - **c6 no celular em pé:** a mãozinha da obra não aparece; a criança chega pela trilha de lado e os blocos azuis de baixo ficam fora da tela ou atrás do boneco.
  - **c3, a conferir:** às vezes a criança para na porta da padaria, o cliente diz que chegou, o ✓ do núcleo não vem e ela fica sem pegadas.
  - **`cidade-grande:242`:** os 12 tijolos soltos não voltam para a mochila (o concreto e o asfalto voltam); 2 de 3 na `main` (achado na 027).
- **Defeitos visuais antigos, vistos pelo revisor das fotos na 037** (25 nov; não vêm da 037):
  - a agulha laranja da bússola passa por cima do "S" e forma um "$", e a casinha cruza o meio da bússola, no celular deitado e no computador;
  - com o celular em pé, a pílula da estrela com as moedinhas tapa a casinha;
  - visto de cima, com a câmera olhando para baixo, o boneco fica translúcido, com dois olhos escuros, como um vulto sob o chão;
  - o ícone da colher do pedreiro na barra parece machadinha ou cutelo;
  - a dica "Toque para comer" cai em cima da cabeça do boneco;
  - a câmera de fora entra na grade dos blocos-guia da obra (eles não têm colisão desde a 014);
  - a tocha do Doce Reino parece um palito laranja da cor do chão;
  - a placa da obra, vista de trás em cima do tapume, parece um caixote solto flutuando.
- **Achados pelo filho do dono (26 nov, à noite; "deixa no radar, encaixa no momento certo"):**
  - **Comer na primeira pessoa:** a comida só balança um pouquinho na mão. Ela precisa ir até a boca (para baixo do quadro, como quem leva à boca), com farelinhos saindo e o som de comer no ritmo. É defeito pequeno da 037, para o artista.
  - **A motoquinha sem rodinhas de apoio** (pedido do filho, 26 nov, à noite: "gostou, mas queria sem rodinha"). As rodinhas saem; parada, a moto fica em pé num descansinho lateral de ouro escuro. Vai junto do conserto do comer e da nuvem (`fix/comer-e-nuvem`). Também tira uma chamada de desenho por moto.
  - **A nuvem fofa some no modo de voo:** montado na nuvem, ao ligar o voo, o brinquedo some. É defeito: conferir se o voo desmonta (o `montado`) ou só esconde o brinquedo, e decidir se a nuvem pode voar junto (ela já flutua).
- **Defeitos antigos vistos na 038** (26 nov):
  - a ponta do sapato fura a barra do vestido com a menina parada (o vestido de 14 lados);
  - com a fantasia da Roqueira e o tênis-cometa, os dois tênis ficam um dentro do outro (o cometa só tira o sapato e a bota);
  - pedalando, a barra da jaqueta da Roqueira fica como um bastão em cima da coxa;
  - de noite, o brilho do neon do cenário passa por cima do rosto do boneco (parece uma venda ou dentinhos);
  - de dia, os vagalumes e o pólen fazem bolinhas verdes nas bochechas;
  - a roleta às vezes fecha sozinha em 7,0 s em vez de ~8,9 s (está na quarentena);
  - o `servidor.yml` não dispara com `src/personagem/**`, `src/player/**` e `src/art/**`, que o servidor importa;
  - na "Meus tesouros", a criança do mundo aparece atrás da prévia.
- **Vistos na 039b (27 nov):** a cena da mesa fica à esquerda da tela (a câmera centrada na criança, não na mesa); o anel do fogão puxa para o amarelo à noite; a cozinha sem lâmpada fica na penumbra à noite; o fantasma do móvel é translúcido e de perto mostra a traseira através da tela; os quadros caem uns 13% com a TV, o som e o fogão ligados (conferir no aparelho); o ícone da geladeira ainda parece um bloquinho verde.
- **Achado na conferência da 039b (27 nov):** o `vila-patins.spec.ts:295` já cai na `main`. Na Vila Neon em pé, a plaquinha do "sair" dos patins encosta no minimapa e no botão da mochila.
- **Vistos na 039 (27 nov):** as bochechas escuras de quem dorme no sofá à noite (pede bochecha separada no boneco); o tapete fica flutuando se o chão embaixo sair; o colar põe um tapete por comando (fora do alcance fica de fora); as miniaturas das camisetas cortam o topo da cabeça; o fantasma do móvel aparece através da parede; o `mineracao.spec.ts:180` e o `canteiro.spec.ts:288` caem com a placa ocupada.
- **Consertado:** a velocidade do carrinho de quem guia o bate-bate dobrava sem controle para refazer (`src/cliente/bate.ts`); vai ao ar com a próxima publicação.
- **A página deitada perde o contexto WebGL** na ponte da placa do WSL (a placa trava uns 2 min). Esses testes só rodam no `--tudo`; conferir no aparelho de verdade.

## Ideias soltas
- **Sobras da parte 1 da 027** (o orquestrador decide e encaixa):
  - **a volta ao lugar de nascer depois do teleporte:** com a máquina carregada, o teste da T23 viu a criança voltar ao ponto de nascer logo depois do teleporte; foi contornado no teste. Conferir se uma criança que anda logo depois do `pronto` é puxada de volta (defeito, se for);
  - **o custo do véu:** o pior caso em pé ficou em 255 a 264 chamadas de desenho (a régua é 250), com 47 a 55 quadros. Para baixar, tapar o halo só nos bonecos perto de um lampião aceso;
  - **o halo do lampião de abóbora** ficou fora: com 100 lampiões, somava 5 chamadas por pedaço;
  - **a abóbora de bloco posta** continua cubo; virar peça redonda mexe em todos os mundos;
  - **o `?tema=` no compartilhar:** abrir para os amigos um mundo aberto com `?tema=` leva a vila da festa à nuvem com a cara da Vila Neon (vinha de antes);
  - **a Vila Neon, no pior caso, faz 29 quadros com a CPU 4× mais lenta** (a meta é 45), medida na T00 da 027;
  - **o abraço do Bento de frente,** com os braços nas costas, pede a junta de cotovelo no braço dele (M); ficou o abraço de lado, bochecha com bochecha;
  - **o cartão da festa de três-quartos:** a criança ficou de costas, mais perto (bom o bastante);
  - **detalhes do revisor do portão:** as barracas em pé com metade de chão vazio; o forro da varanda da Vovó esticado; a Vovó acinzentada de noite sob a varanda; o morceguinho a 15 blocos aparece baixo.
- **Acabamento do Rancho** (entra na spec de riqueza do Rancho):
  - refazer a foto da vitrine (um morro tapa o sítio);
  - girar as pás do moinho;
  - quebrar porta numa pilha de duas.
- **Leite e balde, filhotes, colmeia e mel** (fora da 013).
- **Contador de FPS ligado para todos** (decisão do dono, 20 nov): fica ligado durante o desenvolvimento, para acompanhar o desempenho; desligar de fábrica antes de ir para as lojas (020).
- **Balão do gesto com a cara de quem gesticula** (achado no portão visual da 034): hoje o balão e a carinha do amigo mostram sempre o boneco padrão de azul; ficaria melhor com o boneco de quem faz o gesto (o pipoqueiro, o amigo de chapéu).
- **Toque da roleta em aparelho travando:** usar o `e.timeStamp` do evento em vez de `performance.now()`, para um toque de criança contar mesmo num aparelho lento (achado na 034).
- **Acabamento do cartão do mundo salvo** (visto no ar, depois da 034):
  - a miniatura do "Meu primeiro mundo" é um degradê genérico, e não a cara da Vila Neon;
  - no computador, o nome quebra em 3 linhas;
  - a data começa com um "·" solto.
- **Amigos nascem no mesmo ponto** (visto no ar, na conferência da 035): quem entra na sala nasce exatamente onde o dono está, e um boneco fica dentro do outro; a criança vê só o nome flutuando sobre a própria cabeça até alguém andar. Nascer lado a lado, a 1 ou 2 blocos. É conserto de defeito: o orquestrador decide e encaixa.
- **Na sala da nuvem** (visto na conferência da 035):
  - quem sai normalmente (fecha a aba, vai para outro mundo) continua contado na sala por 30 s, e a prévia mostra "No mundo agora" com ele;
  - no celular, a chave "Fechar para novas visitas" fica abaixo da dobra do painel;
  - a recusa da sala fechada fecha sem código (aparece como 1005 no registro) e não registra o nome de quem foi barrado;
  - a miniatura do mundo da sala na lista é só um degradê.
- **Dica "trocar" nos fãs da plateia da Vila** (achado na revisão da 027): a dica da mira oferece "Toque em <nome> para trocar" também aos fãs, que não trocam.
- **Voz do orelhão:** o dono achou rápida demais, mas fica como está por enquanto (18 nov).
- **A dica "trocar" nos fãs da plateia da Vila** (achado na revisão da 027, 21 nov): o defeito da dica de trocar nos fãs da plateia, a conferir e consertar numa spec própria. Fora da 027.

## Feitas e publicadas (resumo)
- **027, Noite das Fantasias, parte 3, os passeios (9 dez 2026):**
  - **O que entrou:** o trenzinho no laço com o túnel e os fantasminhas nas janelinhas; o carrossel de morceguinhos; o balanço de teia; as vassouras de montar com o porta-vassouras; as missões n9 (passar de vassoura sob os arcos) e n10 (dar tchau ao fantasminha na saída do túnel); `VERSAO_REDE` 23.
  - **Desenhos:** o dono escolheu a alternativa A do morceguinho, da vassoura e do capuz.
  - **Portão visual:** quatro rodadas no computador, mais a da nuvem. A última já seguiu as regras novas do ciclo (ver `.sdd/memoria.md`, 9 dez).
  - **Conferência:** 85 min, com a paridade 36/36. Escapou um defeito só do ramo, a lente no túnel no computador, consertado antes de publicar.
  - **Falta:** a rodada em família e os acabamentos da lista 1a.
- **042, Conferência mais rápida (7 dez 2026):** só ferramenta de teste; o jogo da criança fica igual. Na nuvem, o navegador de teste liga um modo de teste (escala 2,5, sem sombra e brilho, as malhas na tela a cada 1 s, a lógica em tempo real); a `conferir.ts` repete sozinha o que caiu, no ramo e na base; o mapa de som mais fino; as réguas de som fora do mundo 3D; o Vitest 2,3 vezes mais rápido. A régua do dono: o tamanho da 040 conferido em 84 min com a repetição (na 040: 198 min, mais 185 de repetições e 114 na `main`), nada caindo só no ramo. 9 testes de prazo foram para o "só no aparelho" e 1 para a quarentena, com o que conferir jogando. De quebra: na roda aberta no celular deitado, a coluna da esquerda dá licença.
- **040, O som de dentro de casa (5 dez 2026):** dentro de casa, o som de fora abafa (porta aberta: a chuva uns −13 dB; fechada: uns −18 dB, nunca abaixo de −20), com passagem de uns 0,5 s, em todos os mundos: casas que a criança constrói, portas de bloco e casas prontas (estas no nível "porta aberta"). Só cliente, sem `VERSAO_REDE`. A régua da chuva no navegador achou e corrigiu o Q do abafador. Primeira spec toda na nuvem.
- **039, Móveis e utensílios, parte 2 (27 nov 2026):** fogão (cozinha sem carvão, com o anel na panela e vapor), geladeira (guarda comida, abre com luz), mesa (até 4 em volta comem juntas, com pratinhos; a cadeira posta colada vira de frente para a mesa; a câmera de lado mostra a amiga), TV de rack (quatro desenhos nossos: joaninha, barquinho, trenzinho e ovelhinhas) e aparelho de som (musiquinha de 20 s), com os painéis e as receitas na aba Casa. `VERSAO_REDE` 20 (a 027 passou para 21 e 22). Paridade 36 de 36; duas rodadas do portão visual; a sala de teste da nuvem com a geladeira e o fogão voltando depois de a sala dormir.
- **039, Móveis e utensílios, parte 1 (27 nov 2026):** a cama nova de dois blocos (as antigas viram a nova ou a curtinha, nos mundos salvos e nas casas prontas), sentar e deitar de verdade (o sofá também vale para dormir; a noite passa com todos deitados), sofá, cadeira, criado-mudo com a lua, abajur, tapete de pista por baixo dos móveis, pia com água e guarda-roupa que abre a troca de roupa. Receitas na aba Casa, abas de ícone no criativo, fantasma do móvel inteiro. `VERSAO_REDE` 19 (a 027 passou para 20 e 21). Paridade 36 de 36; duas rodadas do portão visual. De quebra: o colar girado e a fila de malhas (o mundo que travava no carregamento).
- **038, Retoques e a moto dourada (26 nov 2026):** a Motoquinha dourada na lojinha (140, com o "vrum" e a estrelinha de novo); o joelho que dobra, com os pés no pedal da bicicletinha e do carrinho (pedais novos) e nos apoios da moto, nos 7 modelos; a bandeirinha do carrinho ao vento; a camiseta de aquário com peixinhos de bolinhas; o tênis-cometa violeta e ouro; o convite das missões aparece uns 8 s e some; no celular deitado, as pílulas e o selinho ao lado da mochila. `VERSAO_REDE` 18. Paridade 36 de 36; duas rodadas do portão visual.
- **037, Construir melhor (26 nov 2026):** a primeira pessoa no olhinho da roda ("Ver de dentro" e "Ver de fora"), com os olhos na altura de verdade, o braço curto de uma mão só e os itens de frente; no celular a mira segue o toque, no computador o mouse travado com a mira do meio. Os tesouros na mão: o guarda-chuva de verdade por cima, a pipa no céu da frente, a varinha com bolhas. No celular deitado, o mapinha e a mochila foram para a esquerda. O bloco nunca entra em cima de gente ou bicho, e só encostado num bloco ou no chão (a obra, o bolo e o lote do criativo sem a regra do apoio); quem ficou preso sai sozinho. `VERSAO_REDE` 18 (o núcleo mudou, o protocolo não). Medidas: +10% de quadros na primeira pessoa; paridade 36 de 36; cinco rodadas do portão visual e o estudo dos tesouros.
- **036, Lojinha maior (24 nov 2026):** 12 itens novos: os 4 brinquedos de andar (patinete-luz, carrinho de pedal, bicicletinha, nuvem fofa; só enfeite, comprar já monta, 2 toques na roda para montar e descer), o passarinho voando perto do ombro, o boné de hélice, o pijama de nuvem, as asas de borboleta, a mochila-foguete, a varinha de bolhas, o guarda-chuva e a pipa; a vitrine com abas só de desenho e a estrelinha de novo; o provador montado; os sons; o Unicórnio-pônei e o pinguim sem tremer. `VERSAO_REDE` 18. Conferência por área (79 min e a final de 38 min); dois portões visuais. Pendências pequenas na Situação da spec.
- **007 a 017, 019, 021, 023, 026, 030 a 035:** ver cada spec.
- **027 parte 1, Noite das Fantasias (22 nov 2026):** o sexto mundo, a vila da festa: os lugares, os moradores com fantasia, os bichos, comprar e comer as comidas de festa, a varinha, as missões n1 a n5, a música e os sons (aprovados pelo dono). `VERSAO_REDE` 18. Também valem em todo mundo: a dica "Toque para comer" some depois de 8 s; os moradores e os bichos de longe com menos peças. Conferida no ar; fotos e vídeo em `capturas-027/parte1/no-ar/`.
- **035, Entrada na nuvem (21 nov 2026):** quem leva o mundo para a nuvem vê o amigo na hora; quem cai volta vendo os blocos e as obras que mudaram; a sala fechada deixa voltar quem caiu (até 30 s); sair da nuvem abre o outro mundo, e o da sala mostra "Continuar". Conferida no ar; fotos em `capturas-035/no-ar/`.
- **034 (20 nov 2026):**
  - saíram Bruma e Luz, Planeta Vivo, Mata Encantada e Era dos Dinos;
  - ficaram Vila Neon (o padrão), Cidade Grande, Rancho Alegre, Doce Reino e Exploração Lunar.
- **018:** juntou-se à 023.
- **A 031 perde a Era dos Dinos na 034;** as missões do Doce Reino ficam.
- **As mãos dos ícones dos gestos sem dedos (20 nov 2026, 19c8808):** a mão de bolinha do boneco em todos os ícones; o aplauso com as mãos lado a lado e o "plac" entre elas, o tchau com o braço dobrado. Conferido no ar. Fotos em `capturas-034/maos/`.
