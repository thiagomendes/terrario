# 040 · O som de dentro de casa: tarefas

Sem núcleo, rede nem servidor: só o cliente (o som). Sem revisão de `engenheiro-nucleo-rede` e sem paridade (ver "Decidi sozinho", na spec). Quem faz: o `desenvolvedor-jogo`.

## Fase 1: o abrigo (dentro ou fora, pelos blocos)
- **T01 (M):** `src/jogo/abrigo.ts`, puro.
  - `deixaPassar(bloco)` e `medirAbrigo(bloco, ouvinte)`, com os três estados, a coluna de dentro (teto e 3 de 4 raios), a região e o contador de leituras;
  - a camada do chão, sem medir no ar;
  - o teto de 900 colunas e de 20 000 leituras, e a espera de 4 blocos depois de um `fora` por tamanho;
  - o arquivo novo num gatilho da área `som` de `e2e/areas.json`, e o núcleo sem importá-lo.
- **T02 (M):** a calibração e os testes do abrigo (`tests/jogo/abrigo.test.ts`), com os mundos de verdade gerados pela semente:
  - o inventário dos lugares prontos dos seis temas, com o tipo de porta;
  - os gabaritos (`dentroDoBaile` nas três sementes, começando pela Vovó da semente 42; `dentroDaCasa`; cada forma de casa dos povoados; uma casinha da rua da Vila Neon e um prédio da Cidade Grande);
  - as constantes calibradas, com o motivo de cada mudança;
  - as casas da criança (porta fechada e aberta, sem teto, vidro, janela vazada, pergolado, árvore, caverna);
  - o custo (as leituras por medida e as medidas ao andar).
  - Se um lugar pronto tiver teto ou parede só de peça, somar a região do plano e escrever isso no código.

## Fase 2: o motor e as fontes
- **T03 (M):** o motor (`src/audio/motor.ts`).
  - o caminho de fora em cada grupo;
  - `definirAbrigo` com a rampa no parâmetro (0,17 s);
  - a voz com `lugar` (`'fora'`, ponto ou função), com o par de ganhos que se cruzam;
  - os números em `ABRIGO`;
  - o estado e os alvos guardados mesmo sem som ativo;
  - os testes com o contexto falso ganhando passa-baixa e `setTargetAtTime` (`tests/audio/falso.ts`), e as faixas da chuva pela `respostaBiquad`.
- **T04 (M):** o abafador próprio da natureza no `iniciarAmbiente`, com os alvos e a rampa do `definirAbrigo`, depois do `calarNatureza` e antes do envio ao eco; a trilha conforme D2. Com teste.
- **T05 (G):** a auditoria das fontes (seção 3 da spec).
  - a tabela em `src/audio/lugarDosSons.ts`, com teste;
  - cada módulo manda o `lugar` (`somVila`, `somBaile`, `somRua`, `somParque`, `somVeiculos`, `somObra`, `somCasa`, `somMoveis`, `somAgua`, as vozes dos bichos e dos moradores, os amigos e o trovão);
  - a TV e o disco da Casa anos 80 normais com a criança dentro (o abafado de quem está fora continua).
- **T06 (P):** a ligação na cena (`cena.ts`): medir quando o boneco muda de bloco ou quando `edicoes.versaoGeral` muda, `definirAbrigo` e o gancho `__brumaluz.abrigo()`.

## Fase 3: prova e entrega
- **T07 (P):** o e2e curto `e2e/som-abafado-040.spec.ts` (só em pé, sem medir tempo nem som), na área `som`; as fotos de cada estado em `capturas-040/`.
- **T08 (P):** um aperitivo de som para o dono, se o áudio ligar no navegador da nuvem: uns 10 s gravados da saída do jogo (`saidaFinal`), com chuva, de fora para dentro e com a porta fechando, em `capturas-040/`.
- **T09 (P, operador e orquestrador):**
  - a conferência por áreas (`node scripts/conferir.ts`);
  - sem portão visual de leiaute: nada muda na tela, e as fotos do T07 servem de prova;
  - a publicação (só o site; o servidor não muda);
  - a Situação, o backlog e a lista "O que conferir jogando" para o dono.

## Situação (5 dez 2026)
| Parte | Estado |
|---|---|
| Levantamento do código | feito em 5 dez (`desenvolvedor-jogo`), com uma sonda da regra do "dentro" sobre o plano da Noite das Fantasias (na spec): Castelinho certo, Loja quase toda, Vovó errada numa semente |
| Spec | **DRAFT**. Faltam as decisões do dono (D1 a D4) e a revisão por um `desenvolvedor-jogo` novo |
| Código | não começou |

**Áreas de `e2e/areas.json` que a spec toca:**
- `som`: o motor, o `sons.ts`, as vozes, a suíte nova e o gatilho do `src/jogo/abrigo.ts` e do `src/audio/lugarDosSons.ts`;
- `mundo-vila-neon` (`somVila`, `somCasa`, `somParque`, `somRua`);
- `mundo-noite-das-fantasias` (`somBaile`);
- `mundo-cidade-grande` (`somVeiculos`, `somObra`);
- `andar-construir` (`somMoveis`);
- `temas-e-mundos` (`somAgua`);
- e a fumaça, pelo `cena.ts` (comuns).
- Não toca: `nucleo-rede` nem a paridade.
