# 028 · Kubitoy no jogo: tarefas

## Fase 1: o nome e a abertura (artista e desenvolvedor)
- **T01 (M, artista):** a abertura no `index.html`. São a imagem da turma no parque, o logotipo, o slogan e as três bolinhas, com a fonte Baloo 2 em `public/fontes` e no máximo 150 KB a mais. A imagem e o logotipo vêm do `esboco/028-marca`. Pronto quando aparecer em menos de 1 s no 4G simulado, nas três telas.
- **T02 (P, artista):** o ícone A no favicon, no `apple-touch-icon`, no manifesto (192, 512 e o recortável) e na imagem de compartilhar.
- **T03 (P, desenvolvedor):** o nome Kubitoy no título, nas metatags, no manifesto, na interface, nos créditos (com a Baloo 2 e a licença OFL) e no convite de amigos. Inclui um teste que procura "Terrário" em texto visível.
- **T04 (P, desenvolvedor):** as fotos das três telas, de dia e de noite, e o portão visual com o revisor.

## Fase 2: o endereço novo (engenheiro de núcleo e rede, orquestrador e dono)
- **T05 (P, engenheiro):** `https://kubitoy.com` e `https://www.kubitoy.com` em `origens` (`infra/main.bicep`) e no servidor no ar. O convite de amigos aponta para `https://kubitoy.com`.
- **T06 (P, orquestrador e dono):** o domínio próprio no Static Web App. O orquestrador cria e passa os registros de DNS; o dono os põe no painel do `kubitoy.com` e configura o redirecionamento do `kubitoy.com.br` na Locaweb. Pronto quando `https://kubitoy.com` abrir o jogo com cadeado.

## Fase 3: a mudança automática (engenheiro e desenvolvedor)
- **T07 (M, engenheiro):** o guarda-volumes do servidor. É o `POST` do pacote, que devolve o código, e o `GET` pelo código, que o apaga na hora.
  - Só aceita as origens da lista, tem tamanho máximo, guarda no máximo 10 min, só na memória, e tem limite por endereço.
  - Tem testes de unidade.
  - Se mudar o protocolo, sobe a `VERSAO_REDE`.
- **T08 (M, desenvolvedor):** no endereço antigo, a abertura com o caminhãozinho. Junta o `localStorage` do jogo e o IndexedDB, manda, vai para `kubitoy.com/#mudanca-<código>` e marca "já mudou". Se falhar, joga ali e tenta de novo na próxima abertura.
- **T09 (M, desenvolvedor):** no endereço novo, busca pelo código e junta com o que já existe, sem perder nada. Os mundos dos dois ficam; das moedinhas, o maior saldo; da lojinha, os itens dos dois; das missões, o mais adiantado; o resto só se o novo não tiver.
- **T10 (M, testador ou desenvolvedor):** o e2e com duas origens (as duas portas locais). Prova que tudo chega igual, em no máximo 5 s com 3 mundos médios. Prova também que, se falhar, nada se perde.

## Fase 4: publicar e desligar o antigo
- **T11 (P, orquestrador):** a conferência, a publicação (o servidor antes do site, se mexer no protocolo), a conferência no `kubitoy.com` e a mudança de verdade num aparelho de teste.
- **T12 (P, orquestrador e dono, 4 semanas depois):** tirar o `terrario.tmdevlab.com` do Static Web App e da lista do servidor; o dono apaga o DNS.

## Situação (29 nov 2026)
| Parte | Estado |
|---|---|
| Nome, marca e prancha | aprovados pelo dono em 28 nov; imagens refeitas com o monstrinho novo em 29 nov |
| Spec do jogo (fases 1 a 4) | escrita em 29 nov; falta a revisão do especialista |
