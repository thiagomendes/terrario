---
id: 041-brincar-junto
title: 'Brincar junto: achar um mundo aberto e bater na porta, com o aceite do dono'
status: DRAFT
base_branch: main
created_at: 2026-11-29T20:30:00Z
---
## Contexto
O dono, em 29 nov 2026: os filhos dele (3 e 4 anos, não leem) não conseguem entrar um no mundo do outro. Hoje é preciso digitar um código ou receber um link, e isso é complexo demais para quem não lê. O pedido:
- um fluxo **sem adultos**: facilitar achar o mundo e pedir para entrar;
- **o dono do mundo aceita** quem quer entrar, com ícones e cores sugestivos, sem texto.

## O que existia
- **Entrar num mundo de outra pessoa** (010, 011 e 035): pelo código digitado ("Entrar com código"), pelo link ou pelo QR do convite. A sala na nuvem é aberta: quem tem o código entra. O dono pode fechar o mundo para visitas novas (`fechado`, `servidor/src/salas.ts`) e expulsar alguém (`expulsar`, `src/ui/amigos.ts`).
- **Mundos na nuvem:** "Criar" com "Jogar com amigos" leva o mundo direto para a nuvem (011). Os mundos que ficam no aparelho não têm sala.
- **A 010 decidiu "sem lista pública"**, por segurança das crianças. **O dono mudou isso nesta spec** (ver Decisões).
- `VERSAO_REDE` 21.

## Decisões do dono (29 nov 2026)
- **Sem adultos** no fluxo, por enquanto.
- **Achar:** a lista mostra **todos os mundos abertos**, de qualquer pessoa (o dono escolheu isso, e não "só a mesma casa").
- **A lista não identifica ninguém:** nem o dono nem os jogadores. Não mostra rosto, boneco nem nome de pessoa.
- **Cada mundo tem um nome único**, que na tela vira um **brasão**: um bicho com uma cor (a girafa laranja, o peixe azul...). Ele aparece grande no cartão, com o nome pequeno para os adultos ("Mundo da Girafa Laranja"), e numa bandeirinha dentro do mundo.
- **O aceite do dono:** um cartão por cima do jogo, com a carinha do boneco de quem bateu e a campainha. Tem dois botões grandes, só com ícone e cor: **verde com a porta abrindo** e **vermelho suave com ✗**.
- **O botão de entrada** (ajuste no esboço): ícone com palavra e cara de jogo em rede. São dois bonecos de verdade do jogo, um sinal de "online" e o texto "Brincar junto". Nada de carinhas chapadas.
- **Esboço:** `esboco/041-brincar-junto` (`?esboco=041`), com o fluxo em duas raias (a visita e o dono) em `capturas-041/esboco/fluxo-empe.png` e `fluxo-deitado.png`.

## O que muda
### 1. O botão e a lista
- **O botão:** na tela de título entra o botão "Brincar junto", com os dois bonecos e o sinal de online. Ele abre a lista.
- **A lista:** os mundos da nuvem com o dono dentro agora e abertos para visitas (`fechado` desligado).
  - **O cartão:** o brasão grande, a miniatura do tema e o nome pequeno. Pode ter bolinhas sem rosto, uma por criança no mundo, até 8.
  - **A ordem:** os mundos com menos gente primeiro, e o mundo da própria criança nunca aparece.
  - **Ao vivo:** a lista se atualiza enquanto está aberta, sem pulos. Os cartões novos entram no fim, e os que fecham saem com um fade.
  - **Lista vazia:** um desenho gentil (o parque vazio com um passarinho) e o botão de voltar. Sem texto.
- **O brasão:** cada sala ganha um bicho e uma cor quando vai para a nuvem, sorteados entre os que não estão em uso por nenhum mundo aberto. Eles ficam com a sala para sempre (o nome guardado no servidor).
  - **A paleta:** uns 8 bichos × 6 cores, todos originais, sem arco-íris.
  - **Se acabarem as combinações:** ganha um número pequeno ("Girafa Laranja 2"), e o número só aparece no nome dos adultos.
- **A bandeirinha:** um mastro perto do ponto de chegada do mundo, com o brasão.

### 2. Bater na porta
- Tocar num cartão: o boneco da criança aparece diante de uma porta com o brasão, a campainha toca e a porta balança de leve. Para a criança, é só a espera.
- O servidor leva o pedido ao dono do mundo, com a aparência de quem bateu, para o cartão. **Nada de nome.**
- **Uma batida por vez** em cada mundo: se outra criança já está esperando, a segunda espera na fila, sem saber disso.
- **Prazo:** 30 s sem resposta valem como "agora não".

### 3. O aceite do dono
- Por cima do jogo do dono: o cartão com a carinha do boneco de quem bateu, a campainha e os dois botões.
- **O cartão não pausa o jogo nem prende a criança:** dá para fechar tocando fora, e isso vale como "agora não".
- **Verde:** quem bateu entra direto, pelo mesmo caminho de hoje (o servidor dá a entrada sem código). Na visita, a porta se abre e ela chega com um brilho; no dono, o amigo aparece perto.
- **✗ ou o prazo:** na visita, a tela gentil (a porta fechada com um coração) e, depois de uns 3 s, a volta à lista. **Quem levou ✗ não aparece de novo para aquele dono por 10 min:** a lista desse mundo fica esmaecida para essa criança, e tocar não faz nada.

### 4. Segurança (cuidados por padrão)
- A lista não mostra pessoa nenhuma: sem rosto, sem boneco e sem nome.
- Não há conversa livre; as frases prontas da 011 continuam iguais.
- **Limite de batidas:** cada aparelho tem no máximo umas 6 batidas por minuto, no total, e uma de cada vez.
- O dono continua com o expulsar e com o fechar para visitas. **Mundo fechado sai da lista.**
- O servidor não guarda quem bateu onde, além dos 10 min do ✗.
- **Para as lojas (020):** uma lista pública num app infantil pesa nas regras de família da Google e da Apple, e isso será revisto lá.

### 5. Protocolo e servidor
- Entram mensagens novas: a lista (pedir, receber e atualizar), bater, o pedido chegando ao dono, a resposta do dono e o resultado na visita.
- A `VERSAO_REDE` sobe para 22, e o servidor publica antes do site.
- **A lista pode vir por HTTP**, sem sala (quem está na tela de título ainda não está em nenhuma). A batida e a resposta passam pela conexão de jogo.
- Revisão de código por um `engenheiro-nucleo-rede` novo.

## Experiência medida
- **Do toque no "Brincar junto" até a lista na tela:** no máximo 1,5 s no celular com 4G simulado.
- **Da batida até o cartão aparecer para o dono:** no máximo 1 s, na sala de teste da nuvem.
- **Do verde até a visita jogando no mundo:** no máximo 4 s.
- **Um e2e com dois jogadores**, sem nenhum texto digitado:
  - a visita acha o mundo pelo brasão, bate, o dono toca no verde e ela entra;
  - outra rodada com o ✗ e com o prazo vencido;
  - a terceira batida em menos de 10 min depois de um ✗ não chega ao dono.
- **Nada identifica pessoas na lista:** um teste confere que a resposta da lista não traz nome, aparência nem id de jogador.
- **Portão visual nas três telas:** o botão, a lista, a espera, o cartão do dono, o aceito e o recusado.

## Fora desta spec
- Amigos guardados e contas da família (024).
- Conversa por texto ou voz.
- Convidar alguém de dentro do mundo para outro mundo.
- Mundos que ficam no aparelho: só os da nuvem aparecem.
