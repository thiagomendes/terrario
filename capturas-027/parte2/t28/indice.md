# T28 da 027, parte 2: o Castelinho por dentro e a torre (no jogo)

As telas e a câmera são as mesmas da T26 (ver `../t26/indice.md`).

| Foto | O que é |
|---|---|
| `castelo-fora-*`, `castelo-entrando-*`, `castelo-dentro-*` | a fachada, a entrada e a sala: o órgão de canos, a passadeira e os quatro retratos |
| `castelo-vao-escada-dia` | no pé da escada: o vão da sala para a torre, com a escada em caracol |
| `castelo-torre-subindo`, `castelo-torre-descendo` | a torre num toque: a subida por dentro e a descida pelo escorregador, com a câmera de fora |
| `castelo-torre-escorregador-*` | a torre de fora: o escorregador em espiral do lado livre (leste), de dia e de noite |
| `custo-castelo-<tela>.json` | o custo da sala |

## O que entrou
- **A sala na versão A:**
  - o papel roxo de losangos dourados, um tom acima da folha (de noite, o da folha deixava a sala
    escura);
  - o assoalho de madeira e a passadeira de estrelas;
  - o órgão de canos roxos e dourados.
- **Os retratos:**
  - são os moradores de verdade (Dudu, Vovó, Lulu e Bento), fotografados pelo `fotoBoneco`, em
    molduras ovais;
  - no toque, o quadro dá um pulinho e um brilho, só na tela de quem tocou; o rosto não segue a
    criança.
- **O órgão:** a cada nota (o evento `baileOrgao`, para todos na sala), os canos dão um pulinho.
- **O escorregador** é desenhado sobre as amostras do trilho do núcleo (`caminhoDaTorre`), com a
  calha 0,3 abaixo dos pés, e aparece também no sósia de longe da torre.
- **A câmera do passeio da torre** fica de fora, do sul, de cima, e volta ao que era no fim.
