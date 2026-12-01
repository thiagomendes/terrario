# Os ícones novos do título (pedido do dono, 1º dez)

Fotos pelo `e2e/icones-titulo.spec.ts` (`FOTOS_ICONES=1`), a 2× nas três telas. Mostram o título
inteiro e os botões de perto.

| Arquivo | O que é |
|---|---|
| `titulo-empe.jpg`, `botoes-empe.png` | celular em pé (390 × 844) |
| `titulo-deitado.jpg`, `botoes-deitado.png` | celular deitado (844 × 390) |
| `titulo-computador.jpg`, `botoes-computador.png` | computador (1280 × 720) |

## A família nova (`src/ui/iconesTitulo.ts`)
Os ícones são vetor, sem pixel. São silhuetas cheias e gordinhas, de cantos redondos, com no
máximo um detalhe vazado na cor da peça, todos na mesma caixa de 24 × 24 e no mesmo arredondado.
A cor é a do texto do botão: tinta no amarelo e no creme, branco no azul.
- **Jogar:** o triângulo de play gordinho, de pontas redondas.
- **Mundos:** a ilhazinha, com o morro, a casinha (porta vazada e um aro da cor da peça em volta,
  para não virar pirâmide) e a ondinha embaixo.
- **Personagem:** o nosso bonequinho, com a cabeçona redonda e quadradinha, o rostinho vazado e o
  corpo pequeno com bracinhos e perninhas.
- **Configurações:** a engrenagem de oito dentes retos e iguais, com o furo no meio.
- **Entrar com código:** a chave de esguelha, com a argola furada e dois dentes.

O desenho tem 1,2 da letra, mas a caixa continua com 1, a mesma do pixicone (a margem negativa
tira a sobra). Por isso nenhum botão nem o menu crescem. O e2e mede as alturas nas três telas e
cai se elas crescerem, porque a coluna do título foi acertada para acabar acima da turma.

As fotos de perto são a 2×. O título inteiro do computador é a 1×, como num monitor comum.

## O que ficou fraco
- No computador a 1×, o ícone tem uns 17 px: o bonequinho vira uma silhueta com o rostinho
  miúdo, e a porta da casinha quase some. A leitura vem da silhueta.

## Fora desta troca
- O Voltar da tela do Personagem e o resto do jogo seguem com os pixicones.
- O botão "Brincar junto" da 041 ainda não está na `main`. A família foi feita para combinar com
  ele (o mesmo peso e o mesmo arredondado), mas não há foto dos dois juntos.
