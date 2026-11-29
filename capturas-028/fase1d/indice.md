# 028, fase 1d: os consertos da 3ª revisão

Fotos pelo `e2e/nome-028.spec.ts` (`FOTOS_NOME=1`) e pelo `e2e/abertura-028.spec.ts`
(`FOTOS_ABERTURA=1`), com `FOTOS_RAIZ=capturas-028/fase1d`.

| Arquivo | O que é |
|---|---|
| `<tela>/nome-abertura.jpg` | a abertura |
| `<tela>/nome-passagem.jpg` | a passagem, com a abertura sumindo e os botões aparecendo |
| `<tela>/nome-passagem-2.jpg` | a passagem, 0,6 s depois |
| `<tela>/nome-titulo.jpg` | o título |
| `<tela>/nome-pausa.jpg`, `nome-creditos.jpg` | a pausa e os créditos (sem mudança) |
| `abertura-<tela>.png`, `abertura-falhou-empe.png` | as fotos do teste da abertura |

`<tela>` é `empe` (390 × 844), `deitado` (844 × 390) ou `computador` (1280 × 720).

## O que mudou
- **O fundo fica parado da abertura ao título nas três telas.** O enquadramento da foto é um só, no `index.html`, para as duas telas.
  - Em pé: a foto 8% mais perto, ancorada no céu, e o menu do título mais justo, acabando acima dos rostos. A turma fica inteira, com os pés.
  - No computador: a foto encostada à direita, a turma à esquerda da coluna.
  - Deitado: a foto 10% mais perto e para a esquerda, a turma toda à esquerda da coluna. A beira da direita some macia no prévio desfocado.
- **O prévio:** a mesma foto, bem pequena (1,8 KB por foto), embutida no `index.html` e desfocada por baixo da foto. Nunca mais o azul vazio.
- **As três bolinhas, em pé,** foram para o céu, logo abaixo do slogan; embaixo, ficavam nos pés do dragãozinho.
- **Deitado, o cartão "Criar mundo novo"** tem a altura fixa, o nome numa linha e a descrição inteira, a 12 px da borda de baixo.
- **No computador, o rodapé dos créditos e as teclas** foram para a coluna da direita, embaixo do cartão, numa faixa azul-noite macia, longe da turma.
- **O pontinho amarelo solto no céu da foto em pé** (um confete) saiu das fotos em pé.

## Medidas
- A letra e a foto da abertura somam 85 KB em pé e 108 KB deitado e no computador. Os prévios embutidos somam uns 3,5 KB ao `index.html`.

## O que ficou fraco
- **Deitado, na abertura:** a faixa da direita, sem os botões por cima, mostra o prévio desfocado.
- **Em pé:** a cunha da pipa ainda aparece entre o "Jogar" e o "Mundos".
