# 028, fase 1e: os consertos da 4ª revisão

Fotos pelo `e2e/nome-028.spec.ts` (`FOTOS_NOME=1`) e pelo `e2e/abertura-028.spec.ts`
(`FOTOS_ABERTURA=1`), com `FOTOS_RAIZ=capturas-028/fase1e`.

| Arquivo | O que é |
|---|---|
| `<tela>/nome-abertura.jpg` | a abertura |
| `<tela>/nome-passagem.jpg` | a passagem: a abertura sumindo e os botões aparecendo |
| `<tela>/nome-passagem-2.jpg` | a passagem, 0,6 s depois |
| `<tela>/nome-titulo.jpg` | o título |
| `abertura-previo-<tela>.png` | a abertura antes de a foto chegar (com a foto bloqueada): a turma desfocada, nunca o azul vazio |
| `abertura-<tela>.png`, `abertura-falhou-empe.png` | as fotos do teste da abertura |

`<tela>` é `empe` (390 × 844), `deitado` (844 × 390) ou `computador` / `pc` (1280 × 720).

## O que mudou
- **Computador:**
  - a coluna dos botões ficou mais estreita (300 px), e o unicórnio aparece inteiro à esquerda dela;
  - o ícone de cada botão ficou maior: pequeno, o bonequinho do Personagem virava um naipe de paus;
  - a caixa dos créditos e das teclas entra junto com os botões.
- **Deitado:**
  - a foto nítida cobre a tela inteira, como nas outras telas;
  - os botões ficam juntos no alto, com o "Configurações" e o "Entrar com código" lado a lado, e o cartão fica no pé;
  - o unicórnio e o menino da bicicleta aparecem no vão entre os botões e o cartão;
  - o nome e o slogan, na abertura e no título, ficam com o meio em 45% da tela, longe do "Jogar". Mais para a esquerda, cairiam em cima do balão.
- **Em pé:** o menu ficou um tico mais justo, e o cartão ganhou folga do capuz do monstrinho.
- **O prévio:** um teste novo bloqueia a foto da turma e confere que o prévio desfocado aparece no lugar, nas três telas.
