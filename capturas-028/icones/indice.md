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

No computador, o título aumentava o ícone para 1,4 por causa da massinha dos pixicones. Com o
vetor, isso não é preciso, e o tamanho voltou ao dos outros (grande, o "Personagem" quebrava a linha).

## Fora desta troca
- O Voltar da tela do Personagem e o resto do jogo seguem com os pixicones.
- O botão "Brincar junto" da 041 ainda não está na `main`. A família foi feita para combinar com
  ele (o mesmo peso e o mesmo arredondado), mas não há foto dos dois juntos.
