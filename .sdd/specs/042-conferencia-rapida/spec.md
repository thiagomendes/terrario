---
status: APPROVED
---
# 042 · Conferência mais rápida

## Contexto
Desde 4 dez 2026 o trabalho roda na nuvem, sem placa de vídeo, e não haverá máquina com placa (dono, 5 dez). Na 040, a conferência levou 198 min, e as repetições das falhas mais 5 h: 54 quedas em 101 suítes, 36 delas também na `main`. O dono (5 dez): "continuar assim é inviável para manutenção e evolução do game"; esta spec entra antes de qualquer outra. Não muda nada que a criança vê ou ouve.

## O que existia
- `node scripts/conferir.ts` planeja pelo `git diff` do ramo e pelo mapa `e2e/areas.json` (áreas, comuns, fumaça, quarentena e, desde 5 dez, `soNoAparelho`): sempre o Vitest inteiro, o build e a fumaça; depois as áreas tocadas, em rodadas de 2 trabalhadores.
- A repetição das falhas (sozinha e na `main`) é feita à mão por um agente, depois da conferência.
- O jogo roda a lógica dentro do laço de desenho (`cena.ts`), com o passo de tempo limitado a 1/30 s (`DT_MAXIMO_QUADRO`) e 0,05 s no controle. A 1 ou 2 quadros por segundo, o jogo anda em câmera lenta e o relógio do teste não.
- Já existem `?escala=N` (resolução fixa), `__brumaluz.fps` e `logicaQuadroMs`.
- Medido na 040: Vitest 13 min 20 s, dos quais 6 arquivos (`tests/personagem/encaixe*`, `balanco*`, `tests/render/guardaChuvaCabeca.test.ts`) somam uns 23 min de trabalhador; as réguas antigas de som (`trilha-regua`, `vozes-regua`) gastaram 43 min abrindo o mundo 3D, contra 42 s da `chuva-regua-040`, que mede fora dele.

## Decisões do dono
- **Revisão proporcional** (5 dez): spec só de cliente e sem visual novo, o orquestrador revisa. Esta spec é de teste e ferramenta: o orquestrador revisa.
- Não vale: mais prazo nos testes, mais testes para fora da conferência, mais trabalhadores.
- Testar o que mudou, com o `--tudo` semanal medindo o que escapou (22 nov), continua.

## O que muda
1. **A causa da câmera lenta, medida antes de escolher** (T01): quadros por segundo, lógica e desenho em 3 suítes que caíram, na resolução de hoje e numa mínima. O caminho escolhido (resolução mínima nos testes de estado, desenho espaçado com a lógica em tempo real, ou passos de lógica que alcançam o relógio) fica escrito aqui com o motivo. Qualquer gancho só de teste fica desligado para a criança. Na conferência, só os testes que leem pixels, medem desempenho ou conferem a resolução seguem no desenho normal (lista `modoNormal`); fotos, vídeos, leiaute e fumaça conferem estado e rodam no modo de teste (orquestrador, 6 dez, para caber na régua). As fotos que alguém vai olhar (portão visual, esboços, aperitivos) saem sempre com `E2E_MODO_TESTE=0`.
2. **A repetição das falhas dentro da `conferir.ts`:** cada falha fora da quarentena roda de novo sozinha; a que cai de novo roda na `main` (worktree à parte); o relatório final separa "passou sozinha", "cai também na `main`" e "cai só no ramo". Mesmo critério de hoje, sem agente.
3. **O mapa de áreas mais fino:** arquivo só de som (`src/audio/som*.ts`) dispara a área `som` e as suítes que leem `sonsTocados` (`vozes`, `sons-resto`, `moto-038`, `noite-fantasias-som`), não o mundo inteiro. Fotos regravadas em `capturas-*/` não contam como mudança no plano.
4. **As réguas antigas de som fora do mundo 3D**, como a `chuva-regua-040`, com as mesmas faixas (conferir os números antes e depois).
5. **Os 6 arquivos lentos do Vitest:** achar a causa e acelerar, sem mudar o que conferem.
6. **A lista de achados visuais repetidos** (área segura, sobreposição, botão fora da barra) no perfil dos especialistas que desenham tela, para o portão visual pegar menos.

## Experiência medida
- Uma spec como a 040 conferida em **até 90 min** na nuvem, com a repetição incluída (meta; a medida final fica na Situação).
- Das suítes que caíam por lentidão, a maioria passa sem prazo novo; as que ainda não passam ficam listadas com o motivo.
- As faixas das réguas de som e as asserções dos testes iguais (o diff não afrouxa nada).
- O `--tudo` da semana seguinte, comparado com o da `main` de hoje, mede o que escapou com o mapa mais fino.

## Fora desta spec
- A referência semanal do que já falha na `main` (escondia defeito com tantas quedas; voltar a pensar depois do item 1).
- Partir a `cena.ts` em módulos.
- Mudar o laço do jogo para a criança (se a medida apontar a lógica, vira conversa com o dono).
