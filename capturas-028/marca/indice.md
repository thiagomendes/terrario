# 028: a marca do Kubitoy, renderizada no nosso motor

Esboço `?esboco=marca` (`src/esboco/marca.ts`, o estúdio) e `?esboco=marca&mundo=<id>`
(`src/esboco/marcaCena.ts`, a capa e a abertura no cenário de verdade do jogo). Fotos pelo
`e2e/marca-028.spec.ts` na placa (`FOTOS_MARCA=<peças>`). Sem texto em nenhuma imagem (o logo entra
por cima). A linha é "brinquedo" e "a turma toda" (dono, 28 nov): os bonecos de verdade com as
fantasias, a moto dourada, o unicórnio, o balão e a pipa.

| Arquivo | Tamanho | O que é |
|---|---|---|
| `capa.png` | 2048 × 1000 | a capa da loja no parque da Vila Neon, no fim de tarde: o dragãozinho grande à frente, acenando, com o balão; atrás, sobrepostos no passeio, o monstrinho pulando, a bruxinha e a fantasminha de mão dada e o menino na moto dourada; o unicórnio à direita; a barraca de argolas, as árvores, a roda-gigante e a pipa; a faixa do alto, no meio, só de céu para o logo |
| `abertura.png` | 1290 × 2796, em pé | o fundo da tela de abertura, no mesmo passeio olhando para o carrossel: a turma em fileiras (a câmera um pouco acima das cabeças, todos os rostos à vista), o balão e a pipa; o terço de cima só de céu, para o logo |
| `icone-2.png` | 1024 × 1024 | o ícone com dois bonecos de perto (o dragãozinho e a bruxinha), no céu chapado |
| `icone-3.png` | 1024 × 1024 | o ícone com três (a bruxinha, o dragãozinho e a fantasminha) |
| `retrato-turma.png` | 1024 × 1024, fundo transparente | o retrato da turma (quatro bonecos) para a prancha |
| `*-pequeno.png` | | o ícone e o retrato a 48 e 96 px, no claro e no escuro |

## A capa e a abertura (4ª volta, 28 nov)
O dono pediu a imagem nítida, sem estouro, e o cenário igual ao do jogo:
- **O cenário é o do jogo:** um mundo da Vila Neon (semente 1337) aberto de verdade; o chão, a
  barraca, as árvores, a roda-gigante, o carrossel, os bancos e o céu são os que o jogo gera.
  Nada de morro liso, árvore de bolinha ou casinha inventada. Os moradores e a criança somem
  do quadro; o resto fica como o jogo desenha.
- **A luz de capa por cima da do jogo:** o fim de tarde do tema (hora 0,62), o sol morno de lado
  e por trás do ombro esquerdo de quem olha, o céu azul de preenchimento um pouco mais alto e a
  sombra macia (a da roda e das árvores cai para longe da turma).
- **Sem estouro:** a exposição a 0,94, o brilho (bloom) só acima de 1,15 e com peso 0,08, o
  brilho do neon a 0,25, e o branco dos bonecos com teto de 86% (o lençol da fantasminha e a
  crina guardam o volume). Sem desfoque nenhum: os bonecos e o fundo nítidos.
- **Bordas limpas:** desenhado no dobro dos pixels (4096 × 2000 na capa) com MSAA por cima, e
  reduzido pelo navegador na foto.

## O monstrinho novo (29 nov)
O `retrato-turma`, a `capa` e a `abertura` refeitos só com o monstrinho redesenhado (decisão do
dono): o macacão fofinho verde vivo e o capuz de rosto à mostra, com os olhinhos bordados e os
dentinhos de feltro na beira; sem tufos nem chifrinhos. O enquadramento, a luz e o cenário são
os da 4ª volta, sem mudança: a roda-gigante e o carrossel giram e por isso aparecem um tico em
outra posição. O desenho veio do `feat/027-parte-2` (`personagem/bonecoPeludo.ts`:
`macacaoFofinho` e `capuzMonstroFofinho`). Os ícones não têm o monstrinho e ficam como estavam.
