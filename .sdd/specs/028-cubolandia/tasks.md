# 028 · Kubitoy no jogo: tarefas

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

## Fase 3: a troca de uma vez (dono, 29 nov: "big bang")
- **T07 (P, engenheiro):** o redirecionamento dos endereços antigos no começo do `index.html` (mesmo caminho, consulta e fragmento), atrás da lista de endereços antigos, desligável no e2e, e o e2e dele.
- **T08 (P):** a revisão de código do que mexe no servidor (T03 e T05) por um `engenheiro-nucleo-rede` novo.
- (A mudança automática, o guarda-volumes e a prova no iPhone saíram: decisão do dono.)

## Fase 4: publicar
- **T11 (P, orquestrador):** a conferência, com a paridade 36/36. Depois, na ordem: o `https://kubitoy.com` com cadeado; o servidor com a origem nova (`az containerapp update`, com a permissão do dono); o site; a conferência no `kubitoy.com` e no endereço antigo redirecionando.
- **T12 (P, dono e orquestrador, quando o dono quiser):** o dono apaga o DNS do `terrario.tmdevlab.com`; o orquestrador tira o domínio do Static Web App e da lista do servidor.

## Situação (29 nov 2026)
| Parte | Estado |
|---|---|
| Nome, marca e prancha | aprovados pelo dono em 28 nov; imagens refeitas com o monstrinho novo em 29 nov |
| Spec | revisada por um `engenheiro-nucleo-rede` novo em 29 nov: 7 altos, 10 médios e 5 baixos, todos com texto na spec. As decisões do dono: a Cloudflare, o ícone no iPhone e "maior saldo, uma vez só". Depois o dono escolheu o "big bang": sem mudança automática |
| Fase 1 | T01 e T02 feitas pelo artista (b3f873f0, fotos em `capturas-028/fase1/`) |
| Conferência (29 nov) | `node scripts/conferir.ts --base main` no ramo (60a3d08d), em **42 min 8 s**, mais 2 min para repetir sozinhas as que caíram. Vitest 2721/2721 (3 pulados), build, **paridade 36/36**, quarentena 1 de 1. Caíram 4: `fumaca.spec.ts:21` nas três telas era **nosso** (o teste esperava "Terrário" na tela de título: agora espera "Kubitoy"; 3 de 3 sozinho); `multiplayer.spec.ts:33` (na fumaça) passou sozinho no ramo e na `main`: carga |
| Conferência de novo (29 nov, depois do título com a arte da marca) | `node scripts/conferir.ts --base main` no `feat/028-kubitoy` (47792700), das 16:40 às 17:20, em **39 min 57 s**. Áreas: nucleo-rede, temas-e-mundos, nuvem-amigos, leiaute-interface, som e desempenho. Passaram o Vitest (2721/2721, 3 pulados), o build, a fumaça (26/26), as áreas (66 passaram, 147 pulados, 0 falharam), a **paridade 36/36** e a quarentena (1 de 1). Nada voltou para trás. As duas fotos antigas regravadas (`capturas-027/parte1/missoes/t18-n*`) voltaram ao que eram |
| Título, 4ª revisão (29 nov) | no `feat/028-titulo`, fotos em `capturas-028/fase1e/`: o unicórnio inteiro à esquerda da coluna no computador; deitado, a foto nítida na tela toda, com o unicórnio no vão entre os botões e o cartão; o prévio desfocado provado por teste nas três telas; o ícone do Personagem maior no computador; o rodapé entrando junto com os botões; folga do cartão em pé |
| Conferência do título (29 nov) | `--base 47792700` em 7e373291, 20 min 22 s: Vitest 2721/2721, build, fumaça 26/26, áreas leiaute-interface, temas-e-mundos e nucleo-rede (43, nenhuma falha), quarentena 1/1. 5ª revisão das fotos (fase1e): **libera**. Os retoques que ela apontou (ícones parecidos e pequenos, a caixa cinza das teclas no computador, a letra desigual no deitado) foram para o backlog |
| **Publicada (29 nov, por volta das 18h15)** | Antes de publicar, a `TERRARIO_ORIGENS` do servidor no ar ganhou `https://kubitoy.com` (`az containerapp update`, com 0 jogadores, WebSocket 101 conferido). Depois, o merge na `main` (e33c7530), o Vitest inteiro na `main` (2721/2721) e o push. O site e o servidor (`servidor:e33c753`, com a variável mantida) saíram. No ar: `kubitoy.com` com o título "Kubitoy" e o manifesto novo; o `terrario.tmdevlab.com` leva ao `kubitoy.com`; o 404 do servidor diz "Kubitoy: nada aqui."; o `www.kubitoy.com`, o `kubitoy.com.br` (com e sem https) e o `www.kubitoy.com.br` dão 301 para o `kubitoy.com`, com caminho e consulta. A sala de teste da nuvem, pelo `kubitoy.com`, passou na fase "depois". **Falta:** o dono reinstalar o ícone pelo `kubitoy.com`, a rodada em família e, quando o dono quiser, a T12 (apagar o DNS do `terrario.tmdevlab.com` e tirá-lo do Static Web App e da lista do servidor) |
