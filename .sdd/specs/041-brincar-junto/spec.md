---
id: 041-brincar-junto
title: 'Brincar junto: achar um mundo aberto e bater na porta, com o aceite do dono'
status: APPROVED
base_branch: main
created_at: 2026-11-29T20:30:00Z
---
## Contexto
O dono, em 29 nov 2026: os filhos dele (3 e 4 anos, não leem) não conseguem entrar um no mundo do outro. Hoje é preciso digitar um código ou receber um link, e isso é complexo demais para quem não lê. O pedido:
- um fluxo **sem adultos**: facilitar achar o mundo e pedir para entrar;
- **o dono do mundo aceita** quem quer entrar, com ícones e cores sugestivos, sem texto.

## O que existia
- **Entrar num mundo de outra pessoa** (010, 011 e 035): pelo código digitado ("Entrar com código"), pelo link ou pelo QR do convite.
  - A sala na nuvem é aberta: quem tem o código entra.
  - O código vai para todos no `bemvindo` e no `sala` (`servidor/src/salas.ts:177-184`, `:532` e `:592`), e o painel mostra o código, o QR e o "Copiar convite" a qualquer visitante (`src/ui/amigos.ts:362-417`).
  - O dono pode fechar o mundo para visitas novas (`fechado`) e expulsar alguém.
- **Conexão:** uma conexão fora de sala só aceita `entrar` (`salas.ts:656-666`). Quem está na tela de título não tem conexão de jogo.
- **Mundos na nuvem:** "Criar" com "Jogar com amigos" leva o mundo para a nuvem (011). Os mundos que ficam no aparelho não têm sala, e levá-los para a nuvem pede um nome, digitado.
- **A 010 decidiu "sem lista pública"**, por segurança. **O dono mudou isso nesta spec.**
- `VERSAO_REDE` 21. O `protocolo.ts` reserva a 22 para a 027, parte 3.

## Decisões do dono (29 nov 2026)
- **Sem adultos** no fluxo, por enquanto.
- **Achar:** a lista mostra **todos os mundos abertos**, de qualquer pessoa.
- **A lista não identifica ninguém:** nem o dono nem os jogadores. Sem rosto, sem boneco e sem nome de pessoa.
- **O brasão:** um bicho, uma cor e um enfeite, num total de **16 × 8 × 4 = 512** combinações. **Na lista, nunca aparecem dois brasões iguais.** O nome pequeno é para os adultos ("Mundo da Girafa Laranja"), e o brasão aparece também numa bandeirinha dentro do mundo.
- **O aceite:** um cartão por cima do jogo do dono, com a carinha do boneco de quem bateu e a campainha. Tem dois botões grandes, só com ícone e cor: **verde com a porta abrindo** e **vermelho suave com ✗**.
- **O botão de entrada:** dois bonecos de verdade do jogo, a bolinha verde de "online" e a palavra "Brincar junto", no acabamento de brinquedo dos outros botões. É o mesmo selo do alto da lista.
- **O nome de quem entra:** o **apelido de sempre** do aparelho, como hoje.
- **O apelido é filtrado na fonte e no servidor (dono, 1 dez, pela revisão de código):**
  - um filtro só, em `src/jogo/apelido.ts`, tira os números e recusa uma lista de palavras proibidas: palavrão, termos racistas e preconceituosos, e termos de contato. A comparação ignora acento, maiúscula e letra repetida;
  - **ao preencher**, o que não passa é recusado com um balançar gentil e a sugestão de um apelido;
  - **no servidor**, o mesmo filtro corre em toda entrada de apelido e no `nome` do personagem que viaja. Um cliente forjado não pula a tela;
  - se sobrar vazio, vai o apelido sugerido. Assim um estranho não escreve telefone nem palavra feia para a criança.
- **Quem vê o quê (dono, 29 nov):** **o dono do mundo vê o boneco e o nome (apelido) de quem quer entrar**, no cartão do aceite. **Quem quer entrar não sabe quem é o dono nem quem está lá dentro** até ser aceito: a lista e a espera na porta não mostram boneco, nome nem rosto de ninguém do mundo. Depois de entrar, joga junto como hoje.
- **A recusa:** **só o ✗ bloqueia, por 3 min.**
  - Tocar fora do cartão só esconde o cartão num sininho na borda, sem recusar.
  - O prazo vencido (30 s) só devolve a visita à lista, sem bloqueio.
- **Os mundos do aparelho:** dentro de um mundo do aparelho, um **botão só de ícone (a porta aberta)** leva o mundo para a nuvem num toque, sem pedir nome. Aí o irmão já acha o mundo na lista.
- **Sai o "Entrar com código" (dono, 1 dez):** com o "Brincar junto" no ar, o botão "Entrar com código" sai da tela de título; foi a complexidade dele que motivou esta spec. **Saem também o link e o QR do convite** (dono, 1 dez): entrar num mundo de outra pessoa passa a ser só pelo "Brincar junto" (achar na lista, bater e o dono aceitar). O painel de amigos não mostra mais o código, o link, o QR nem o "Copiar convite" a ninguém. Um link antigo com `?sala=` abre a tela de título com a lista do "Brincar junto", sem entrar direto.
- **Esboço:** `esboco/041-brincar-junto` (`?esboco=041`), com o fluxo em duas raias (a visita e o dono) em `capturas-041/esboco/fluxo-empe.png` e `fluxo-deitado.png`.

## Decidi sozinho (técnico e de segurança, pela revisão de 29 nov)
- **O verde nunca entrega o código.** Ele vale enquanto a visita está no mundo e por até 15 min fora (uma queda ou uma recarga). Depois disso, ela bate de novo.
- A `VERSAO_REDE` desta spec é a **22**, e a parte 3 da 027 passa para a 23 (o comentário do protocolo é atualizado).

## O que muda
### 1. A porta e o brasão de cada sala
- **A porta:** cada sala ganha um id (`Sala.porta`). É o único jeito de achar a sala pela lista. Ele nunca é o código, o `mundo.id` nem o `mundo.nome`.
  - Pela revisão de código (B6), a porta é derivada, não sorteada: os 12 primeiros caracteres, em base64url, do sha256 do `mundoId` com o resumo da chave do dono. Ela é a mesma em qualquer réplica e para a sala de antes, e não deixa adivinhar nem o mundo nem o dono.
- **O brasão:** `Sala.brasao { bicho, cor, enfeite }`, sorteado entre os que nenhuma sala conhecida usa.
  - O servidor monta esse índice na subida, pela mesma leitura das salas que a varredura da 034 já faz.
  - O índice é mantido em `criar`, `devolver`, `trocarCodigo` e na varredura.
  - Pela revisão de código: o índice conta só as salas acessadas nos últimos 30 dias (M6), e o brasão que a lista mostra emprestado também conta como em uso (B1).
  - **Ao devolver** o mundo ao aparelho (M5), o brasão fica reservado por 30 dias para o mesmo dono (o resumo da chave), gravado na tabela das salas. Ninguém mais o ganha, nem pedindo; o mesmo dono o pede de volta ao levar o mundo para a nuvem.
- **As salas de antes** ganham porta e brasão ao serem carregadas, gravados na gravação seguinte.
- **O mundo do aparelho** guarda o brasão na `MetaMundo` e o pede de volta quando volta para a nuvem.
- **`trocarCodigo` não muda a porta nem o brasão.**
- **Na lista nunca há dois iguais:** se o brasão de uma sala que abre já está na lista, ela usa por esta vez um brasão livre, e a bandeirinha acompanha pelo `sala`. O brasão dela volta quando o outro sair.
- **Onde ficam os ids:** os ids dos 16 bichos, das 8 cores e dos 4 enfeites (nenhum, chapéu, laço e estrelinha) ficam num arquivo puro, `src/rede/brasao.ts`, que o servidor importa. Todos são originais e sem arco-íris.

### 2. O saguão e a lista
- **Conexão do saguão:** antes de entrar numa sala, a conexão aceita `olhar { versao, jogador }`, `bater { porta }` e `desistir`. `Entrar` encerra a batida dessa conexão.
  - **`desistir`** (orquestrador, 1 dez): a visita que toca em voltar na espera tira a batida na hora. Se o cartão já estava com o dono, ele recebe `batidaSaiu` e o cartão some; se ainda estava na fila, o dono não vê nada.
- **A lista:** o servidor responde `lista { mundos }`.
  - Ele manda de novo só quando a lista muda, no máximo uma vez por segundo, por um contador de versão avaliado na manutenção.
  - A lista é montada só com as salas ativas na memória (nunca lê o armazém, nem acorda uma sala que dorme).
  - Cada item traz **exatamente** `{ porta, bicho, cor, enfeite, tema, gente }`.
- **Quem aparece:** a sala ativa, sem `encerrada`, sem `fechado`, com o dono presente e conectado. **A sala lotada (8 de 8) também aparece** (dono, 1 dez), marcada como lotada. **O mundo da própria criança nunca aparece.** Os mundos em que ela levou ✗ há menos de 3 min aparecem esmaecidos, e tocar neles não faz nada.
- **O cartão da lista:** o brasão grande, a miniatura do tema e o nome pequeno, para os adultos.
  - **Quantos estão lá, sem dizer quem (dono, 1 dez):** 8 bolinhas sem rosto, acesas para cada criança no mundo e apagadas para as vagas, mais o número pequeno para os adultos ("2/8"). Só com o dono lá, é 1 de 8.
  - **Lotado:** com 8 de 8, o cartão aparece mais apagado, com as 8 bolinhas acesas e um cadeadinho na porta. Tocar nele não bate: a porta balança de leve e nada acontece, porque o mundo não aceita pedido para entrar naquele momento. Quando abre vaga, o cartão volta ao normal, ao vivo. Os lotados vão para o fim da página.
- **Ordem:** a ordem vale só ao abrir, com os mundos de menos gente primeiro. Depois, quem chega entra no fim e quem sai some com um fade. A contagem que muda não reordena.
- **Lista vazia:** um desenho gentil e o botão de voltar, sem texto. Um servidor antigo ignora o `olhar`, e depois de 5 s o navegador mostra a lista vazia.
- **Fim da conexão:** uma conexão do saguão sem batida fecha depois de 10 min.

### 2b. A lista grande: achar rápido (dono, 1 dez)
A lista pode crescer muito, então entram quatro jeitos de achar, todos sem ler:
- **"Já brinquei aqui":** no alto, uma fileira com os mundos onde a criança já entrou pela porta, quando estão abertos agora.
  - O aparelho guarda só as portas visitadas (`terrario:brincar-visitados`, as 20 mais recentes) e as manda no `olhar`. O servidor responde quais estão abertas, com o mesmo item da lista.
  - Nada disso diz quem está lá.
- **Achar pelo brasão:** um botão com lupa abre os 16 bichos. Tocar num bicho mostra as 8 cores dele, e tocar numa cor filtra a lista só para aquele bicho e aquela cor. O "x" volta a mostrar tudo.
  - Funciona com o irmão dizendo "o meu é a girafa laranja".
  - O enfeite não entra no filtro: aparecem os 4 enfeites da combinação.
- **Abas por tipo de mundo:** uma fileira com as miniaturas dos temas (Vila Neon, Noite das Fantasias, Cidade Grande, Rancho Alegre, Doce Reino e Exploração Lunar). Tocar mostra só aquele tema.
  - Só aparecem as abas de temas com algum mundo aberto. A primeira aba é "todos".
- **Páginas de 6:** a lista mostra 6 cartões por vez. A criança desliza para o lado para ver mais, com bolinhas embaixo, como o cartão de criar mundo.
- **No servidor:**
  - o `olhar` leva o filtro (`tema`, `bicho`, `cor`) e a página;
  - a `lista` traz só os itens daquela página, o total de páginas e os "já brinquei aqui";
  - o "ao vivo" vale só para a página aberta;
  - no máximo 200 mundos entram na conta da lista, os de menos gente primeiro;
  - os brasões nunca se repetem dentro da mesma página nem nos "já brinquei aqui".
- **Experiência medida:** com 1000 salas abertas no teste, a troca de página, de filtro ou de aba responde em no máximo 300 ms (servidor local), e a mensagem da lista fica abaixo de 4 KB.

### 3. Bater na porta
- **Na visita:** tocar num cartão manda `bater { porta }`. O boneco da criança aparece diante de uma porta com o brasão, a campainha toca e a porta balança de leve.
- **No dono:** o servidor manda `batida { id, aparencia }`.
  - A aparência passa pelo `sanearAparencia`. A carinha é montada com o modelo, a pele, o cabelo, a roupa e os premium.
  - **O cartão mostra o apelido** de quem bateu (decisão do dono), o mesmo apelido saneado que já aparece no mundo (011). O `nome` livre do personagem não vai: só o apelido.
  - O `id` é só da batida: não é o id do jogador.
- **Fila:** um cartão de cada vez em cada mundo e no máximo 2 na fila. Mais que isso, "agora não" na hora, sem bloqueio. Entre um cartão e outro, pelo menos 3 s.
- **Prazo:** 30 s contados de quando o cartão chega ao dono. A espera total da visita é de no máximo 60 s. Se o dono responde no limite, vale o que o servidor recebeu primeiro, e o dono recebe `batidaSaiu`.
- **A visita recebe** `porta { estado: 'esperando' | 'aceito' | 'agoraNao' }`.
- **Expulsos:** quem foi expulso daquele mundo (`expulsos`) recebe "agora não" na hora, sem cartão, e vê o mundo esmaecido.

### 4. O aceite do dono
- **O cartão:** por cima do jogo, com a carinha e o apelido de quem bateu, a campainha e os dois botões. O jogo não pausa.
- **Tocar fora:** esconde o cartão num **sininho na borda**. O sininho reabre o cartão até o prazo, e no prazo vencido some.
- **A resposta:** `{ t: 'dono', acao: 'porta', id, abrir }`. Ela não passa pelo fim de `dono()` que grava e avisa todos, a não ser no verde, que grava `convidados`.
- **Verde:**
  - quem bateu entra em `convidados` da sala (id e resumo da chave, com prazo);
  - a visita recebe `aceito` e vai para `?porta=<id>&direto=1`;
  - o servidor só aceita `entrar { porta }` de quem está em `convidados` com a mesma chave;
  - **quem entra pela porta recebe o `EstadoSala` sem `codigo`**, e o painel não mostra a essa criança o código, o QR nem o copiar;
  - a reconexão e a recarga usam a porta;
  - na primeira entrada, a visita chega ao lado do dono (`pularPerto` da 021);
  - **a visita nunca vê campo de texto:** o apelido é o do aparelho ou o sugerido (`apelidoOuSugerido`), sem perguntar.
- **✗:** na visita, a tela gentil (a porta fechada com um coração) e a volta à lista em uns 3 s. Aquele mundo fica bloqueado para ela **por 3 min**. O bloqueio é por id com o resumo da chave e pelo `mundoId`, só na memória.
- **Prazo vencido:** a tela gentil, sem bloqueio.
- **O verde quando a sala ficou cheia, fechada ou devolvida:** a tela gentil, sem bloqueio.

### 5. Quedas
- **A visita:**
  - uma queda de até 10 s retoma no mesmo lugar da fila;
  - depois disso, ou com a aba fechada, a batida sai, e o dono recebe `batidaSaiu` (o cartão some).
- **O dono:**
  - se cai, a batida continua pendente e o prazo corre;
  - ao voltar (o ramo `ja` do `entrar`), ele recebe de novo o `batida` pendente;
  - com o dono caído, a sala sai da lista na hora.
- **Fechar, devolver ou a sala encher com batida pendente:** "agora não", sem bloqueio. **O dono sair:** a batida sai.
- **O servidor reinicia:** a fila e os bloqueios se perdem. A visita que esperava vê "agora não", sem bloqueio. Os `convidados` ficam gravados com a sala e continuam valendo pelo prazo.
- **Troca de revisão:** duas réplicas podem conviver um instante. A batida que ficou na outra vence pelo prazo, sem bloqueio.

### 6. O botão de porta no mundo do aparelho
- Dentro de um mundo que só existe no aparelho, um botão **só de ícone**, a porta aberta, leva o mundo para a nuvem num toque, sem pedir nome.
- É o mesmo caminho de "Jogar com amigos", com o apelido do aparelho ou o sugerido.
- O mundo ganha porta e brasão, e a bandeirinha aparece.

### 7. Limites e privacidade
- **Por identidade** (id com o resumo da chave): uma batida por vez, 6 por minuto.
- **Por endereço:** 3 batidas ao mesmo tempo, 30 em 10 min e 6 conexões de saguão. O `olhar` conta como as prévias: 60 em 10 min.
  - Pela revisão de código (M4): **uma batida pendente por endereço em cada mundo**, e o ✗ bloqueia por 3 min também o endereço naquele mundo (além do id com a chave). Assim, trocar de identidade no mesmo aparelho não repete a campainha para o dono.
  - **Endereço compartilhado (B11):** numa operadora com CGNAT, ou numa escola, muitas famílias saem pelo mesmo endereço. Os limites por endereço (as 3 batidas, as 30 em 10 min, as 6 conexões do saguão, a batida por mundo e o bloqueio do ✗) passam a valer para todas elas juntas: uma criança do mesmo endereço pode ouvir "agora não" por causa de outra. Fica assim nesta spec; se aparecer na rodada em família ou no ar, vira ajuste.
- **Por mundo:** como na seção 3.
- **Global:** 500 conexões de saguão e 200 batidas pendentes.
  - **O teto de 200 pode ser esgotado (M4):** com muitos endereços diferentes batendo ao mesmo tempo, as batidas novas ouvem "agora não" até alguma sair (pelo prazo de 60 s, no máximo). Ninguém fica bloqueado, e a criança tenta de novo; é o preço de não deixar o servidor crescer sem fim.
- **O que fica guardado:**
  - na tabela, `brasao` e `porta`, enquanto a sala existir;
  - `convidados`, com o id resumido e o prazo, apagado ao vencer;
  - na memória, os bloqueios (3 min), os limites por endereço (10 min) e a fila, até a resposta.
- **O log da batida** traz só contagens, sem apelido, id, endereço nem código.
- **Não há conversa livre;** as frases prontas da 011 continuam iguais.
- **Para as lojas (020):** uma lista pública num app infantil pesa nas regras de família da Google e da Apple, e isso será revisto lá.

### 8. A bandeirinha
- É só enfeite do navegador: sem bloco, sem colisão, fora da geração e do núcleo. Fica num mastro perto do ponto de chegada.
- Os hashes de `tests/temas/paridade-*.test.ts` não mudam; se mudarem, é defeito. A paridade 36/36 roda mesmo assim.

### 9. Protocolo e publicação
- Entram as mensagens novas: `olhar`, `lista`, `bater`, `desistir`, `porta`, `batida`, `batidaSaiu`, `entrar { porta }` e a resposta do dono.
- **A trava do código (M2 da revisão, orquestrador, 1 dez):** o `entrar { codigo }` só vale para o dono (id e resumo da chave do dono) e para quem já está na sala e volta de uma queda, dentro da tolerância. Qualquer outro ouve `recusado: codigo`, a mesma resposta de um código que não existe, sem acordar a sala nem ler o mundo. A visita nova entra só pela porta, depois do verde.
  - **Sai o `/previa`** do servidor (a prévia do mundo pelo código): ela entregava o nome do mundo e os apelidos de quem estava lá a quem soubesse o código.
  - Os e2e que punham o segundo jogador por `?sala=<código>` passam a entrar pela porta (T06).
- `VERSAO_REDE` 22. O servidor publica antes do site. O `servidor.yml` espera pelos `jogadores`, e quem só olha a lista não conta, porque a lista se reconecta sozinha.
- Revisão de código por um `engenheiro-nucleo-rede` novo, cobrindo também `src/nuvem.ts` e `src/cliente/conexaoNuvem.ts`.
- `ARCHITECTURE.md` com o saguão. A suíte nova entra numa área de `e2e/areas.json`, e os arquivos novos nos gatilhos.

## Experiência medida
- **Do toque no "Brincar junto" ao primeiro cartão** (ou ao desenho vazio): no máximo 1,5 s, com a rede do Chrome em 150 ms de atraso e 1,6 Mbps, contra o servidor local.
- **Da batida ao cartão do dono:** no máximo 1 s no e2e local; na nuvem, medido na publicação, com a permissão do dono.
- **Do verde ao `aceito` na visita:** no máximo 1 s.
- **Do `aceito` até jogando**, em duas partes (ajustado em 1 dez, para a criança ver a porta abrir):
  - a animação da porta abrindo, antes de sair da página: no máximo 1 s;
  - da saída da página até a visita pronta e o dono vendo o amigo: no máximo o tempo da entrada por código de antes mais 0,5 s, página com página, as duas medidas na mesma rodada e na mesma máquina.
- **Privacidade:** o teste cria uma sala com o apelido `ANA_MARCA`, o `mundo.nome` `CASA_MARCA`, um personagem com `nome` e ids conhecidos. Ele confere que:
  - a lista, a `porta` e tudo o que a visita recebe antes de entrar não contêm nenhum desses textos (do dono e de quem está no mundo), nem o código, nem o `mundo.id`;
  - a `batida` que chega ao dono traz o apelido de quem bateu e não traz o `nome` do personagem, o id do jogador nem o código;
  - cada item tem exatamente as chaves permitidas.
- **A visita que entra pela porta** nunca recebe o código: um teste confere o `EstadoSala` dela.
- **Testes de unidade, com o relógio trocado:** a fila, o prazo, o bloqueio de 3 min, os limites e os brasões sem repetir na lista.
- **E2e com dois jogadores, sem texto digitado:**
  - o verde;
  - o ✗ e a nova batida bloqueada;
  - o prazo de 30 s;
  - o tocar fora que vira sininho;
  - a aba fechada esperando;
  - o dono que cai com o cartão aberto;
  - o botão de porta num mundo do aparelho.
- **Portão visual nas três telas:** o botão, a lista, a espera, o cartão do dono, o sininho, o aceito, o recusado e a bandeirinha.

## Fora desta spec
- Amigos guardados e contas da família (024).
- Conversa por texto ou voz.
- **Mandar embora sem texto** (a carinha do amigo no painel com um ✗): vai para o backlog, porque hoje o "Pedir para sair" é com texto. As lojas pedem "denunciar e bloquear".
- Convidar alguém, de dentro do mundo, para outro mundo.
