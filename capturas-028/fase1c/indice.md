# 028, fase 1c: o título com a arte da marca no fundo (3ª revisão)

Fotos pelo `e2e/abertura-028.spec.ts` (`FOTOS_ABERTURA=1`) e pelo `e2e/nome-028.spec.ts`
(`FOTOS_NOME=1`), as duas com `FOTOS_RAIZ=capturas-028/fase1c`.

| Arquivo | O que é |
|---|---|
| `abertura-empe.png`, `abertura-deitado.png`, `abertura-pc.png` | a abertura do `index.html`, com o slogan no contorno azul-noite firme |
| `abertura-falhou-empe.png` | o cartão de quando a abertura falha |
| `<tela>/nome-abertura.jpg` | a abertura na mesma rodada do título |
| `<tela>/nome-passagem.jpg` e `nome-passagem-2.jpg` | a passagem: a abertura sumindo por cima do título, e 0,6 s depois |
| `<tela>/nome-titulo.jpg` | o título com a arte da marca no fundo |
| `<tela>/nome-pausa.jpg`, `nome-creditos.jpg` | a pausa e os créditos (sem mudança) |

`<tela>` é `empe` (390 × 844), `deitado` (844 × 390) ou `computador` (1280 × 720).

## O que mudou (pedido do dono)
- **O fundo do título é a mesma foto da abertura:** em pé, a do carrossel; deitado e no computador, a da capa. O título copia a `<picture>` do `index.html`, então o navegador usa o mesmo arquivo, que já está na memória. O mundo 3D continua carregando por baixo, sem aparecer, e o "Jogar" entra como antes.
- **O nome e o slogan ficam parados:** no título, eles têm o mesmo lugar, o mesmo tamanho e o mesmo contorno da abertura. Na passagem, só os botões aparecem, subindo um tico e acendendo.
- **Em pé:** a foto chega um pouco mais perto, devagar (×1,16, ancorada no céu), e a turma desce para baixo dos botões.
- **Deitado e no computador:** os botões e o cartão de criar mundo vão numa coluna à direita. A foto desliza devagar para a direita, para a turma ficar à esquerda da coluna. Por baixo da coluna, um degradê azul-noite macio.
- **Deitado:** o slogan fica colado no nome, como nas outras telas.
- **A abertura:** o slogan ganhou o mesmo contorno azul-noite firme do slogan do título.
- **Sombra e véu:** a sombra borrada do nome e o véu escuro atrás dele saíram.

## O que ficou fraco
- **Em pé:** o rodapé dos créditos passa por cima do queixo do dragãozinho, e o rosto da fantasminha encosta na beira direita.
- **Deitado:** o cartão de criar mundo tapa o menino da moto e o unicórnio, à direita.
