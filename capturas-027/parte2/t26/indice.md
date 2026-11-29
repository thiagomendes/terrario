# T26 da 027, parte 2: a Casa da Vovó por dentro (no jogo)

As fotos saem de `e2e/dentro-027b-fotos.spec.ts` (`FOTOS_DENTRO=empe,deitado,pc,vovo`) e ficam
em `empe/` (390 × 844), `deitado/` (844 × 390) e `computador/` (1280 × 720).
- A câmera é a do jogo, menos nas fotos de fora, tiradas com uma câmera de foto.
- Fica de dia na hora 0,42 e de noite na hora 0,96.

| Foto | O que é |
|---|---|
| `vovo-fora-*` | a fachada com a porta aberta (o batente; as folhas ficam por dentro) e a criança no vão |
| `vovo-entrando-*` | a criança na porta: o telhado começa a sumir |
| `vovo-dentro-*` | no meio da sala, olhando a lareira: a câmera olha de cima, como uma casinha de bonecas |
| `vovo-dentro-lado-*` | de lado: o sofá roxo de estrelinhas com o Tufinho no assento |
| `vovo-dentro-outro-lado-*` | do outro lado: a porta, com as folhas encostadas por dentro |
| `custo-vovo-<tela>.json` | as chamadas de desenho da cena e o que a sala soma (malhas e triângulos) |

## O que entrou
- **O acabamento** é o da versão A da folha: o papel lilás de luas, a meia-parede com friso, o
  assoalho de dois tons, o forro com vigas e a moldura no alto. As janelas têm cortininha e a vista
  da festa pintada no vidro.
  - A vista tapa o vidro aceso da parte 1: sem halo.
  - De noite, a lua aparece no vidro.
- **O telhado que some e a câmera de cima:** o corte do desenho dos blocos é o da Casa anos 80,
  generalizado em `render/baile/dentroNaCena.ts` com o `dentroDoBaile`.
  - A câmera nunca fica dentro de parede: o teste confere em quatro rumos, nos três lugares.
  - O forro, as paredes da frente e o que fica nelas (as janelinhas, a teia, o batente) somem juntos.
  - A abóbora pendurada sai com o forro: nada fica pendurado no ar na frente do Tufinho.
- **O morador** a menos de 2,6 blocos da lente, ou entre a câmera e a criança, some num fade rápido.
- **A noite de dentro:** a luz do dia que entra pela sala sem telhado baixa de noite, só nestas
  salas; a Vila fica igual. O brilho médio da tela de noite fica entre 0,22 e 0,33 (o teste pede
  mais de 0,18).
- **O sofá:**
  - todo sofá deste mundo é roxo de estrelinhas douradas, com as cores no modelo da 039;
  - o Tufinho fica no assento e pula para o braço quando alguém senta ou deita (o `tufinhoNoBraco`
    do núcleo).
