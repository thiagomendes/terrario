# 028 · Kubitoy no jogo: tarefas

## Fase 0: a prova no iPhone (antes da fase 3)
- **T00 (P, orquestrador e dono):** a página `public/prova-ios.html`, servida nos dois endereços que já existem (o antigo e o da Azure). O dono a instala no iPhone ou iPad, grava, passa para o outro endereço e confere onde o que gravou aparece: no ícone, no Safari e no ícone novo. Se der, mede também o tamanho dos mundos de verdade num aparelho da família. O resultado decide o caminho da fase 3; se for com o adulto, vai ao dono.

## Fase 1: o nome e a abertura (artista e desenvolvedor)
- **T01 (M, artista): feita (b3f873f0).** A abertura no `index.html`, com a turma, o nome, o slogan e as bolinhas, a fonte em `public/fontes` e o e2e `abertura-028.spec.ts`.
- **T02 (P, artista): feita (b3f873f0).** O ícone A no favicon, no atalho do iPhone, no manifesto e no `compartilhar.jpg`.
- **T03 (P, desenvolvedor):** o nome Kubitoy no título, nas metatags, no manifesto, na interface, nos créditos (a Baloo 2 com a licença OFL, `public/fontes/baloo2-OFL.txt`), no convite de amigos e na resposta 404 do servidor. No manifesto, `"id": "/"`, os ícones `any` e `maskable` separados, e `og:image` e `og:url` absolutos. Inclui os testes de "nada de Terrário que se veja" da spec. A linha do `e2e/capturas-temas.spec.ts` que regrava o `public/compartilhar.jpg` vai para outro arquivo.
- **T04 (P, desenvolvedor):** as fotos das três telas e o portão visual com o revisor.

## Fase 2: o endereço novo (engenheiro de núcleo e rede, orquestrador e dono)
- **T05 (P, engenheiro):** a lista de endereços antigos num lugar só do código. O convite usa a origem atual, ou `https://kubitoy.com` quando ela for antiga. A lista de origens fica no bicep, só para registro, e o teste de unidade de `origemPermitida`.
- **T06 (P, orquestrador e dono):**
  - O `kubitoy.com` como domínio próprio do Static Web App. O dono põe na Cloudflare o TXT e o CNAME achatado, sem proxy.
  - A regra 301 do `www` na Cloudflare e o redirecionamento do `.com.br`, com HTTPS.
  - Pronto quando `https://kubitoy.com` abrir o jogo com cadeado, e o `www` e o `.com.br` levarem a ele.

## Fase 3: a mudança automática (depois da T00)
- **T07 (M, engenheiro):** o guarda-volumes no servidor, como está na spec: as origens por direção, o `OPTIONS`, o código forte no corpo, as 3 entregas e a confirmação, os tetos, o limite, o log e `TERRARIO_MUDANCA`. Num módulo puro, com testes, mais o teste HTTP.
- **T08 (M, desenvolvedor):** o antigo. A lista com tipo do que vai, o `idOrigem`, o pacote comprimido e o caminhãozinho. Manda sempre e só sai depois do código. Preserva `?sala=` e `?mundo=` e nunca repassa fragmento. Inclui o teste de fronteira das chaves `terrario:`.
- **T09a (M, desenvolvedor):** a junção como função pura (`src/jogo/mudanca.ts`), com Vitest por regra: a primeira vez, o reenvio, o mesmo `id`, a identidade dona na nuvem, os desbloqueios, as construções e o mundo vazio do arranque.
- **T09b (M, desenvolvedor):** o novo. Recebe no topo do arranque, com o referrer e tirando o código da barra. Grava com o cadeado e com o `formato`, confirma, avisa as abas, pede armazenamento persistente, para a vigia e volta ao antigo quando falha.
- **T10 (M, testador ou desenvolvedor):** o e2e com duas origens. Cobre o tempo, os dados iguais, o servidor fora, a busca que falha, o reenvio, duas abas, o novo com dados e o link sem referrer. A suíte entra numa área.
- **T10b (P):** a revisão de código da T05 à T09 por um `engenheiro-nucleo-rede` novo.

## Fase 4: publicar e desligar o antigo
- **T11 (P, orquestrador):**
  - a conferência, com a paridade 36/36;
  - ligar na ordem da spec: o cadeado, o servidor com a mudança desligada, o site, a conferência num aparelho de teste e, por fim, `TERRARIO_MUDANCA=1`;
  - conferir o roteiro da família no iPhone de verdade.
- **T12 (P, orquestrador e dono, 4 semanas depois):**
  - tirar o `terrario.tmdevlab.com` do Static Web App e da lista do servidor;
  - tirar do código o guarda-volumes e a recepção;
  - deixar o endereço da Azure só redirecionando;
  - o dono apaga o DNS.

## Situação (29 nov 2026)
| Parte | Estado |
|---|---|
| Nome, marca e prancha | aprovados pelo dono em 28 nov; imagens refeitas com o monstrinho novo em 29 nov |
| Spec | revisada por um `engenheiro-nucleo-rede` novo em 29 nov: 7 altos, 10 médios e 5 baixos, todos com texto na spec. As decisões do dono: a Cloudflare, o ícone no iPhone e "maior saldo, uma vez só". A fase 3 espera a T00 |
| Fase 1 | T01 e T02 feitas pelo artista (b3f873f0, fotos em `capturas-028/fase1/`) |
