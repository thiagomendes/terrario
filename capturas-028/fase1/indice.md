# 028, fase 1: a abertura e o ícone (artista)

Fotos pelo `e2e/abertura-028.spec.ts` na placa, com `FOTOS_ABERTURA=1` (o módulo do jogo segurado:
só o `index.html`, como no primeiro instante da página).

| Arquivo | O que é |
|---|---|
| `abertura-empe.png` | a abertura em pé (390 × 844): a turma no parque do carrossel, o nome Kubitoy com o "toy" em mel, o slogan e as três bolinhas |
| `abertura-deitado.png` | deitado (844 × 390): a foto da capa (a roda-gigante), o nome menor no céu do alto |
| `abertura-pc.png` | no computador (1280 × 720), a mesma da capa |
| `abertura-falhou-empe.png` | quando a abertura falha: o aviso e o "Tentar de novo" num cartão por cima da turma |

## Medidas (4G lento simulado: 150 ms de ida e volta, 1,6 Mbit/s)
- **O nome na letra dele:** de 170 a 530 ms (a meta é menos de 1 s); **a foto da turma:** de 750 a 890 ms.
- **O peso:** a letra (Baloo 2 extranegrito, 18,6 KB) e a foto da tela, 83 KB em pé e 108 KB deitado e no computador (a meta é no máximo 150 KB).

## O que foi feito
- **As fotos** (`public/abertura/`): as imagens aprovadas da marca (`esboco/028-marca`, com o monstrinho novo), em webp, em dois tamanhos cada. O navegador baixa só a da tela: em pé, a do carrossel (720 ou 1080 de largura); deitado e no computador, a da capa (1024 ou 1600).
- **A letra:** `public/fontes/baloo2-800.woff2` (a Baloo 2 extranegrito, só o latim), com a licença OFL em `public/fontes/baloo2-OFL.txt`.
- **O nome em pé** ficou mais alto que na prancha (7,5% da altura em vez de 16,5%): mais embaixo, o slogan passava por cima da pipa.
- **As bolinhas** ganharam um aro da cor Noite: no chão claro do parque, a bolinha branca sozinha sumia.
- **O "Carregando o mundo…"** fica só para o leitor de tela; quando a abertura falha, o aviso aparece num cartão creme.
- **O ícone A** (`icone-3.png`): `icone-48.png` (favicon), `icone-180.png` (atalho do iPhone), `icone-192.png` e `icone-512.png` (manifesto), `icone-recortavel-512.png` (a turma em 84% do quadro, com as beiradas sumindo no céu, para o recorte redondo não comer rosto) e `compartilhar.jpg` (o ícone, o nome e o slogan, 1200 × 630). O `icone.svg` do Terrário saiu.

# 028, fase 1: o nome na interface (T03 e T04, desenvolvedor)

Fotos pelo `e2e/nome-028.spec.ts` na placa, com `FOTOS_NOME=1`, nas três telas (`empe` 390 × 844,
`deitado` 844 × 390 e `computador` 1280 × 720), em `<tela>/`.

| Arquivo | O que é |
|---|---|
| `nome-abertura.jpg` | a abertura, com o módulo do jogo segurado (o nome, o slogan e as bolinhas) |
| `nome-titulo.jpg` | a tela de título: o logotipo Kubitoy na letra da abertura, com o "toy" em mel, o slogan e o rodapé |
| `nome-pausa.jpg` | a pausa, dentro do jogo |
| `nome-creditos.jpg` | Configurações → Áudio → Créditos, com a letra do nome (a Baloo 2 e a licença OFL) |
