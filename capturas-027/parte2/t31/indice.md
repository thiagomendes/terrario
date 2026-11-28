# 027 parte 2, T31: os sons de dentro (para ouvir)

Gravados na saída do jogo (`gravarSom`, volume padrão, de noite, com a trilha do tema por baixo),
no teste `e2e/noite-fantasias-som.spec.ts` (T31). A régua: nenhum acima de -12 LUFS momentâneo
(as medidas em `medidas-lufs.json`; no arquivo do pacote, o mais alto dos novos fica em -16,9).

| Arquivo | O que é |
|---|---|
| `dentro-blub.mp3` | o "blub" do caldeirão: três bolhas redondas e um sininho baixinho, a 2 blocos |
| `dentro-orgao-melodia.mp3` | a musiquinha do órgão (as 12 notas da `MELODIA_ORGAO`, Dó maior, flauta de brinquedo), uma a cada 0,35 s |
| `dentro-escorregador.mp3` | o "uiii" alegre do escorregador (a voz de brinquedo subindo e o ventinho) |
| `dentro-arara.mp3` | o "plim" de vestir na arara (o "fuf" do pano e dois sininhos em terça) |
| `dentro-espelho.mp3` | o brilho do espelho (quatro sininhos subindo e o brilho fininho) |
| `sala-vovo.mp3` | 18 s na sala da Vovó: a chaleira mansinha e o fogo manso da lareira |
| `sala-loja.mp3` | 18 s na loja: só a trilha (a loja fica em silêncio) |
| `sala-castelo.mp3` | 18 s no castelinho: o eco suave (uma nota de sininho grave que fica soando) |

A afinação do órgão foi conferida no pacote (a frequência de cada nota): 72, 74, 76, 77, 79, 81, 83
e 84 (MIDI), exatas.
