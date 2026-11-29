# 027 parte 2, t36: a rodada inteira de fotos depois da 3ª revisão do portão

Fotos tiradas na placa em 28 nov, depois dos acertos da 3ª rodada (os do desenvolvedor e os do artista), pelos
mesmos testes de foto da parte 2, com `FOTOS_RAIZ=capturas-027/parte2/t36`:
- `e2e/dentro-027b-fotos.spec.ts`, com `FOTOS_DENTRO=empe,deitado,pc`;
- `e2e/festa-027b-fotos.spec.ts`, com `FOTOS_TOQUE` e `FOTOS_FESTA` nas três telas.

Telas: celular em pé (`empe`, 390 × 844), deitado (`deitado`, 844 × 390) e computador (`computador`, 1280 × 720).
Os lugares por dentro aparecem de dia e de noite.

| Pasta | O que tem |
|---|---|
| `vovo/`, `loja/`, `castelo/` (`empe`, `deitado`, `computador`) | Cada lugar por fora, entrando e lá dentro, de dia e de noite, olhando o fundo e os dois lados. Na loja, a prova da arara e o espelho. No castelinho, a subida da torre, a descida, o vão da escada, o escorregador por fora e a chegada. |
| `festa/<tela>/` | O desenho das n6 a n8 chamado direto: os instrumentos, o caldeirão, o palco e o bumbo. |
| `festa/toque/<tela>/` | As n6 a n8 jogadas com o dedo (no computador, com a mira), da parreira ao cartão de cada missão. |

## Os acertos da 3ª rodada, e onde conferir

**Arte** (artista):
- **ALTO, o desfile:** ninguém fica mais dentro da criança. O Monstrinho do meio sai do quadro quando ela desfila no palco (`festa/toque/*/n7-4-desfile.jpg`, `n7-5-desfile-de-longe.jpg`).
- **O caldeirão:** o caldo roxo da poção pronta fica dentro da boca, com a beira escura em volta (`festa/*/caldeirao-pocao.jpg`, `festa/toque/*/n6-6-caldeirao-perto.jpg`).
- **O cartão da n6:** a poção é desenhada, limpa como os cartões da n7 e da n8 (`festa/toque/*/n6-5-cartao-depois.jpg`).
- **As orelhas de morceguinho:** grossas, de ponta redonda, com o miolo rosa dos dois lados (`castelo/*/castelo-dentro-*.jpg`, `castelo-vao-escada-dia.jpg`).
- **A noite dentro da loja e do castelinho:** a luz de lugar fechado, quase a do dia (`loja/*/loja-dentro-noite.jpg`, `castelo/*/castelo-dentro-noite.jpg`).
- **Perto da lente:** o pedaço das peças e dos blocos colado na lente some, acima do chão. Vale para o batente, as abóboras e a copa (`*/*/*-entrando-*.jpg`, `castelo/*/castelo-fora-dia.jpg`).
- **Os instrumentos:** o chocalho de cabo comprido, com o anel de contas douradas, maior; o pandeiro maior, à vista por cima da criança (`festa/*/instrumento-chocalho.jpg`, `festa/toque/*/n8-1-pandeiro-antes.jpg`).
- **As maçãs:** vermelhas, de cabinho e folhinha, nos lados da copa da macieira e penduradas debaixo dela (`festa/toque/*/n6-1-macieira.jpg`).
- **A Vovó:** rosto de sorriso, com as sobrancelhas mansas.
- **A abóbora saltitante:** mais clara, com um tico de luz própria. De noite, não parece mais um bichinho marrom (`loja/*/loja-fora-noite.jpg`).

**Câmera e interface** (desenvolvedor):
- a dica e o foco no caldeirão;
- o rosto de três quartos lá dentro;
- a descida do escorregador;
- a moldura do espelho;
- a câmera e a foto da macieira.

## Pendências, já anotadas na Situação
- A mesa roxa da loja em pé e o Bento cortado no show em pé.
- Os baixos que ficaram:
  - a faixa granulada nos cortes de parede;
  - a mancha clara sob a porta da Vovó de noite.
