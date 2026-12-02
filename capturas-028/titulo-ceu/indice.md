# A abertura e o título no céu da marca (pedido do dono, 1º dez)

Fotos pelo `e2e/titulo-ceu.spec.ts` (`FOTOS_TITULO_CEU=1`), nas três telas: em pé (390 × 844),
deitado (844 × 390) e computador (1280 × 720).

| Arquivo | O que é |
|---|---|
| `abertura-*.jpg` | a abertura do index.html, com o jogo ainda carregando |
| `passagem-*.jpg` | a abertura sumindo por cima do título |
| `titulo-*.jpg` | o título com os botões |
| `personagem-*.jpg` | a tela do Personagem, no mesmo céu |

## O que mudou
- **O fundo:** é o azul-céu liso da marca (#5BB6F0), com quatro nuvens macias e arredondadas,
  desenhadas em CSS e SVG, sem pixel e sem degrau. Não há mais cenário, roda-gigante nem confete,
  e o prévio borrado da capa saiu: o fundo agora é a própria cor.
- **O logotipo com a turma**, a variação "comTurma" da prancha:
  - deitado e no computador, a turma e o "Kubitoy" numa linha, com o slogan embaixo do nome, no
    meio do espaço à esquerda dos botões;
  - em pé, a turma em cima do nome, e os botões embaixo.
- **A abertura e o título** usam o mesmo fundo e o mesmo bloco da marca, com o CSS no
  index.html valendo para os dois. Da abertura para o título, só os botões aparecem. O
  `abertura-028` mede as caixas da turma, do nome e do slogan nas duas telas, a meio pixel.
- **O prévio da turma:** a caixa dela já nasce no tamanho certo, com um prévio de 32 px embutido
  e desfocado, então o nome não pula quando a foto chega.
- **O rodapé** das teclas e dos créditos saiu do título, também no computador. Os créditos
  continuam em Configurações. O cartão de criar mundo desceu para o pé da coluna.
- **O peso:** a letra e a foto da abertura somam 60,8 KB (o teto é 150 KB). A foto da turma
  (`public/abertura/turma-ceu.webp`, 800 × 459, com transparência) pesa 42 KB. As quatro fotos da
  capa antiga saíram.

## A turma
Ela foi renderizada do jogo de hoje no estúdio da marca da 028, com a peça nova `turma-ceu`: os
quatro lado a lado, de corpo inteiro, e o monstrinho na frente, acenando, para os olhinhos
bordados e os dentinhos de feltro aparecerem. No retrato da prancha ele ficava atrás, só com a
cabeça à vista. O monstrinho vai sem o bigode do modelo do ferreiro.

O estúdio está no ramo provisório `tmp/retrato-turma-ceu` (worktree `mb-retrato`):

    E2E_ENV="-u 1000:1000 -e HOME=/tmp -e FOTOS_MARCA=turma-ceu" scripts/e2e-gpu.sh e2e/marca-028.spec.ts --workers 1 --trace off

O recorte, o webp (largura 800, qualidade 0,82) e o prévio de 32 px saem do PNG transparente,
no navegador, pelo canvas.

Observação: renderizado hoje, o retrato antigo da prancha (`retrato-turma`) sai idêntico, byte a
byte, ao da prancha. O monstrinho dela já era o de hoje, só que escondido atrás dos outros.
