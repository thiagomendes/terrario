# Memória do projeto

Decisões e preferências do dono que valem daqui para a frente e que não estão no `CLAUDE.md` nem numa spec. Saiu da memória local do orquestrador em 4 dez 2026, quando o trabalho foi para a nuvem. Sem dado pessoal: este repositório é público.

**Como usar:** ler no começo de cada sessão. Decisão nova do dono que vale para outras specs entra aqui, numa linha, com a data. Se ela vale só para uma spec, vai para a spec. O histórico de cada spec fica na `tasks.md` dela, e a fila no `.sdd/backlog.md`.

## Como o dono gosta de trabalhar
- **Aperitivos** (12 nov): mandar fotos, trechos de som e vídeos a cada etapa pronta, sem esperar o fim da spec. "Gosto de ir vendo como está ficando, me anima."
- **Vídeo para o celular do dono** (16 nov): o celular dele não abre vídeo de quadro variável, que é o que o Playwright grava. Sempre converter antes de mandar:
  ```
  -vf "fps=30,scale=1280:-2" -c:v libx264 -profile:v main -pix_fmt yuv420p -crf 25 -c:a aac -movflags +faststart
  ```
  Se um vídeo falhar, ele prefere o texto a esperar regravar.
- **Decisões** (26 nov): pela caixa de perguntas, com opções e a recomendada primeiro. Quando ele não consegue descrever o que quer, mostrar opções concretas para ele reagir funciona bem.
- **Horário** (7 dez): das 7h às 23h de Brasília no computador do dono, testes inclusive. A fase de 24 horas na nuvem (4 a 8 dez) acabou.
- **Sem prazos** (1 dez): não dizer "fica para amanhã" nem estimar a hora de terminar. Fazer o que der até o horário combinado e contar o que andou.
- **Relatório visual ao fechar a spec** (6 nov): evidências, números, fotos, decisões e o que falta, no Painel do Terrário.
- **Publicar sem esperar o ok dele** (16 nov): ao fim de cada spec, depois de conferir tudo. Em seguida, mandar o resumo com fotos e o aviso para recarregar.
- **Abrir o site no ar** (20 nov): pode, sempre que precisar. Criar sala de teste na nuvem também pode. Ler registros e mudar algo na Azure continua pedindo.
- **Uma spec por vez** (12 nov). Esboços curtos podem rodar junto quando o dono pede.
- **Entregas mais rápidas** (22 nov): cada entrega leva uma funcionalidade completa, sem pedaços sem valor. A conferência é por área (ver `CLAUDE.md`). Em cada entrega, registrar o tempo da conferência e os defeitos que escaparam, para comparar com o regime antigo.
- **Agente parado à toa** (17 e 21 nov): o dono quer a fila andando. Conferir na hora se o agente que diz "esperando" está mesmo esperando algo. A vigia não escreve no chat.
- **Mandar para a main** (5 dez): na nuvem, o orquestrador pode fazer merge e push na `main` (fim de spec e anotações da Situação). Juntar as anotações num push só, porque cada push publica o site.
- **Azure só de leitura** (5 dez): continua assim; o que muda a Azure vai pelas Actions.
- **Orquestrador livre para conversar** (5 dez): o orquestrador não roda nada demorado (conferência, e2e, repetições, esperas). Tudo isso vai para um agente em segundo plano (operador ou testador), e o orquestrador responde o dono na hora.
- **Autonomia de noite** (6 dez): "pode emendar a próxima spec depois da 042... pode tomar as decisões desde que não tenham muito impacto, você tem autonomia... pode ir publicando". Quando precisar do dono, mandar uma pergunta com opções pelo Claude Code (notifica no celular), sem parar o que não depende dele.
- **Toda spec com número** (6 dez): todo tema do backlog que vai virar spec já recebe o número, mesmo antes de escrita, com a pasta `.sdd/specs/NNN-slug/` e um `spec.md` com `status: DRAFT` (só o número e o resumo, até ser escrita). O número não é a ordem. Conserto solto de defeito não precisa de número.
- **Revisão de spec proporcional** (5 dez): spec pequena, só de cliente e sem visual novo, o orquestrador revisa sozinho; o agente novo revisa quando mexe no núcleo, na rede, no servidor ou traz visual novo. Medir pelo retrabalho no código se algo escapa.
- **Processo mais leve antes de spec nova** (5 dez): "continuar assim é inviável para manutenção e evolução do game". Depois da 040, antes de qualquer spec, otimizar a conferência na nuvem (o plano está no backlog, "Conferência mais rápida").
- **Ciclo de entrega mais curto** (9 dez, depois de um estudo com o Fable). O motivo: na 027 parte 3, a construção levou 12 h e o acabamento depois dos portões passou de 39 h; o portão não liberou de primeira em nenhuma das 8 últimas specs. O dono adotou:
  - o portão visual por peça, assim que ela fica pronta (o portão final continua);
  - desenho novo numa prancha para o dono antes de construir em volta, seguindo com a recomendada até ele responder;
  - dois revisores novos em paralelo na 1ª rodada, um em "a criança entende?" e o outro no acabamento;
  - testes lentos e paridade só no fim da fase ou da spec;
  - agente com 45 min sem avanço devolve o problema;
  - da 2ª rodada em diante, o portão olha só o que mudou: grave segura sempre, e médio em peça que não mudou vai para uma lista consertada logo depois de publicar, que aparece no boletim.

  Não adotou: specs cortadas por atração; as specs continuam inteiras. A régua única das fotos e as medidas em pixels (tamanho do alvo da dica, controles tapando o assunto, claridade à noite) entram aos poucos, dentro das specs, quando o problema aparece.
- **Faixa azul no pé da tela do iPhone** (9 dez): não consertar na web; some com a casca nativa (020).
- **Arrumação diária do disco** (10 dez, depois de o WSL travar com 30 GB a mais num dia): todo dia, antes do relatório das 22h, rodar `scripts/arrumar-disco.sh --limpar`. Ele apaga sozinho o cache velho do Docker e as worktrees publicadas e paradas há 2 dias. O resto ele só relata, e vai ao dono no relatório do dia. Fechar a worktree de um conserto logo depois de publicar. O disco virtual do WSL no Windows não encolhe sozinho: compactar é com o dono.
- **Máquina com o dono** (10 dez): quando ele pede para segurar, parar agentes, testes e contêineres na hora, e só retomar quando ele avisar.
- **Agentes editam código só com Edit e Write** (16 nov): script de shell que reescreve arquivo é barrado pelo modo automático.

## Como o orquestrador vinha trabalhando (passagem para a nuvem, 4 dez 2026)
- **Agentes:** lançar sempre pelo perfil (`subagent_type`: `artista-voxel`, `desenvolvedor-jogo`, `engenheiro-nucleo-rede`, `testador`, `revisor-visual`, `operador`), nunca pelo general-purpose. Cada perfil já traz o modelo e o esforço. Vale também:
  - cada agente num worktree e ramo próprios (`git worktree add -b <ramo> ../<pasta> main`);
  - o pedido diz o objetivo, as regras e como saber que ficou pronto;
  - continuar o mesmo agente com SendMessage;
  - no máximo 2 ao mesmo tempo.
- **Enquanto um agente trabalha:** `scripts/vigia-agente.sh <worktree>` em segundo plano. Quando ela termina, o agente parou: olhar e cutucar.
- **O operador (Sonnet) está em teste:** cada tarefa dele entra na tabela "O operador (Sonnet), medição", na `tasks.md` da spec (ver a da 041). Ele não decide se uma falha é carga ou defeito: quem decide é o orquestrador, rodando o teste sozinho no ramo e na `main`.
- **Falha na conferência:** rodar sozinho no ramo e na `main`. Se passa nos dois, é carga. Se cai só no ramo, é defeito nosso: achar a causa. Teste que mudou de caminho por decisão de spec é medido de novo pela régua da spec, nunca afrouxado.
- **Publicar com mudança de protocolo:**
  1. conferir `/saude`;
  2. merge na `main` e push;
  3. cancelar o `publicar.yml`;
  4. esperar o `servidor.yml`;
  5. disparar o `publicar.yml` (`gh workflow run publicar.yml`);
  6. conferir que o pacote no ar tem a mudança.
- **Sala de teste da nuvem:** `npx playwright test -c playwright.nuvem.config.ts e2e-nuvem/<suíte>`, contra o kubitoy.com publicado.
- **Painel:** ver `.sdd/painel/LEIA.md`.
- **Conselheiro Fable:** o dono ligou o `/advisor fable` na sessão principal em 1 dez. Na nuvem, é preciso ligar de novo se ele quiser. Os agentes nunca usam Fable.

## O que é capricho para o dono
- **Capricho visual é inegociável** (15 nov). Ele prefere menos recurso e muito mais acabamento (13 nov). Recurso que não fica refinado é cortado, com aviso a ele.
- **O portão visual** (17 nov):
  - fotos em pé de dia e de noite, e deitado, de cada coisa visível;
  - a lista de crítica: estética real dos bonecos; nada atravessando corpo ou cabeça; nada flutuando nem afundado; escala certa; paleta harmônica e sem arco-íris; sem inglês; dica de toque legível e sem cobrir a ação; tela pequena limpa; animação clara para uma criança de 3 anos;
  - pelo menos uma rodada de corrigir e fotografar de novo;
  - um revisor novo só com as fotos;
  - o orquestrador olha as fotos principais antes de publicar.
- **Experiência medida** em toda spec (6 nov): esperas explicadas, nada brusco, festa nos momentos bons, primeira vez guiada, e critérios com número.
- **Objetos vivos e ações de verdade** (16 nov): todo mundo tem muitos objetos que reagem ao toque, com movimento, som ou luz. Trocas viram ações (comprar na barraca, segurar, comer), fugindo da troca de inventário com cara de Minecraft. Toda spec de mundo lista esses objetos e o que cada um faz.
- **Esboço no visual do jogo** (15 nov): blocos voxel e o atlas, o gerador de árvores, props no estilo da Cidade e do Rancho, e o boneco nas proporções do jogo. Nada de formas lisas novas. A variação de cada mundo está na paleta, nas texturas e na decoração.
- **Sem figurante remendo** (15 nov): plateia e figurantes com a estética real dos bonecos. Se o desempenho não deixar, menos gente.
- **Objeto na mão em primeira pessoa** (25 nov): sempre com estudo de geometria, proporção e sentido. Estudo em `.sdd/specs/037-construir-melhor/referencia/estudo-tesouros-primeira-pessoa.md`.
- **Mundo novo nasce completo** (14 nov): checklist "O que um mundo completo tem", na spec da 026. Nada no campo de visão sem desenhar ou parecendo flutuar porque o chão não carregou.

## Regras de produto (além do `CLAUDE.md`)
- **Arte original** (13 nov): nada de modelo ou arte visual pronta, nem CC0, por causa das lojas. Sons CC0 com créditos continuam aceitos (019).
- **Sem arco-íris** (14 nov): nada de faixas na ordem do espectro, camisa listrada de arco-íris ou bandeira em roupas, itens, bichos à venda ou produtos. O arco-íris do céu fica. Muitas cores numa roupa podem.
- **Conteúdo por tema** (12 nov): prédios, veículos, blocos novos, atividade, sons e música de um tema ficam só nele. O que for comum a todos os mundos é perguntado ao dono antes. Os blocos básicos (terra, pedra, madeira, vidro) valem em todos.
- **Tela limpa no celular** (14 e 16 nov):
  - recurso novo vai para a roleta ou para algo que já existe, não para um botão fixo;
  - o HUD é pequeno, aparece só quando serve e some sozinho;
  - medir a área livre de jogo em 844×390 e 390×844;
  - na roleta, preferir item que troca de lugar ou só aparece quando faz sentido a somar itens.
- **Moedinhas e lojinha** (13 nov, 023):
  - moedinhas, nível e habilidades valem entre mundos; missões e prêmios de missão são de cada mundo;
  - a lojinha é universal e premium, com itens que nunca se ganham no progresso;
  - a banca de cada mundo tem só as coisas do tema;
  - **sem pressão de escassez:** nada de tempo limitado, contagem, estoque que gira ou sorteio (ECA Digital, Conanda 163);
  - blocos e itens podem ser dados a amigos; moedinha não;
  - nada de "premium" ou outra palavra em inglês na tela.
- **Missões** (14 nov, 030): só pegadas e plaquinha, sem personagem guia. O quadro nunca abre sozinho, e o convite aparece depois de uns 2 min de brincadeira. As moedinhas se juntam e são entregues no fim, sem moedinha por ação.
- **Bichos na lojinha** (23 nov): não propor mais bichinhos que seguem a criança; o jogo já tem muitos.
- **Multijogador:**
  - frases prontas e gestos, nunca chat livre;
  - até 8 jogadores;
  - a criança nunca digita dado pessoal;
  - o dono prefere estabilidade a economia no servidor.
- **Brincar junto** (041, 1 dez): entrar no mundo de um amigo é só pela lista com o brasão e a batida na porta. Saíram o código, o link e o QR, e não voltam sem o dono pedir. A lista não identifica o dono do mundo nem quem está jogando.
- **Easter egg das moedinhas:** 7 toques no "toy" do logo dão 1000 moedinhas, uma vez por dia por aparelho. É temporário: sai antes das lojas.
- **Kubitoy** (28 nov): nome curto, fácil para crianças de vários países. O slogan é "Vida em modo brinquedo", e o símbolo é a turma de fantasia. O registro no INPI fica para depois (dono, 6 dez: "não vou registrar neste momento").
- **Casca nativa** (020, futuro): Capacitor no celular, e Tauri ou Electron no computador, sem reescrever o jogo. Seguir as regras de jogo infantil das lojas.

## Fatos técnicos que não estão no código
- **E2e na placa de vídeo** (computador do dono): 7x mais rápido que o SwiftShader. Medidas de quadros por segundo só valem lá ou no aparelho.
- **Na nuvem, sem placa** (dono, 4 dez 2026): os testes de tempo, de quadros e da roleta valem só no aparelho. Eles saem da conferência da nuvem, com o motivo anotado em `e2e/areas.json`, e são conferidos na rodada em família.
- **Publicação:** `publicar.yml` publica o site a cada push na `main`. Um push de documentação com uma publicação em andamento cancela a anterior, então juntar as anotações. `servidor.yml` espera `/saude` mostrar 0 jogadores, até 2 h, e `agora=true` publica na hora.
- **Domínios:** kubitoy.com no Static Web App. O www e o kubitoy.com.br redirecionam pela Cloudflare, porque o plano Free aceita só 2 domínios. O terrario.tmdevlab.com só redireciona e será apagado quando o dono quiser.
- **Mudar a origem aceita pelo servidor:** a variável `TERRARIO_ORIGENS` do Container App. Conferir com um pedido de WebSocket em `/jogo` com o cabeçalho Origin (101 é aceito, 401 é recusado).
- **Commit tardio no núcleo, no plano ou nos testes** (29 nov), depois da conferência: rodar o Vitest inteiro de novo. A paridade da festa guarda o hash do plano.
- **Paradas pelo dono:** a 022 (câmera apertada, 13 nov). A 029 (WebGPU) foi **declinada** em 6 dez, sem ganho que valesse; a página escondida `?medir=webgpu` sai numa limpeza.

## No radar do dono (sem ordem decidida)
- Contas da família (024): o adulto é o dono e as crianças são perfis sem e-mail. Levar em conta a LGPD art. 14, a regra de Kids/Families das lojas e o Sign in with Apple obrigatório se houver login do Google.
- Riqueza nos mundos antigos (Lua, Doce Reino, Rancho), um por vez, com lugares por dentro, objetos vivos, moradores com nome, comprar e comer, missões com história e móveis temáticos.
- **043 declinada (dono, 6 dez 2026):** os ícones de dentro do jogo ficam em pixel, como estão; só a tela de título tem os ícones em vetor (o que incomodava). Não propor de novo trocar os ícones do jogo.
- **Sem VM com placa na Azure (dono, 6 dez 2026):** "não vai rolar subir a VM, muito cara". A conferência continua na nuvem sem placa; a 042 só entra se provar o resultado (spec como a 040 conferida por área em até 90 min com a repetição, e nada caindo só no ramo); senão, entram só as partes independentes (o conserto da roda, o Vitest mais rápido, as réguas de som fora do mundo 3D).
- **042 integrada (7 dez 2026):** a régua passou (o plano da 040 em 84 min, mais 46 min para tirar duas dúvidas; nada só no ramo). Fotos que alguém vai olhar saem com `E2E_MODO_TESTE=0 scripts/e2e-gpu.sh <suíte>`.
- **027 parte 3, decisões do dono (7 dez 2026):** a vassoura vem só do porta-vassouras (a Bruxinha não vem montada, como os patins); a parte 3 sai numa publicação só (`VERSAO_REDE` 23); na n10, qualquer toque na passagem do túnel conta; o trem espera na estação e sai uns 3 s depois de a primeira criança sentar.
- **Volta para o computador do dono (7 dez 2026):** "tá muito inviável manter nessa máquina de nuvem, tá demorando demais". A 027 parte 3 fecha e publica na nuvem; depois o trabalho volta para a sessão do Claude Code no computador do dono (WSL, com a placa e mais memória). **Nada continua rodando na nuvem:** os boletins e o relatório do dia da nuvem foram desligados em 7 dez. **Horário de trabalho no computador: das 7h às 23h** (Brasília), testes inclusive: a antiga regra de nada de teste depois das 21h30 (a ventoinha) caiu (dono, 7 dez).
- **027 parte 3, miolo do laço do trem (dono, 7 dez 2026):** o que a criança construiu no miolo cercado do trilho volta inteiro à mochila na conversão (como no trilho); o miolo fica só como jardim. As moedinhas da n9 e da n10: 4 cada (o mundo soma 45).
- **027 parte 3, o portão de 8 dez e a volta ao computador (dono, 8 dez 2026):** a nuvem ficou lenta demais e o trabalho parou lá antes de publicar ("comita tudo, entrega tudo... ele termina lá"). O orquestrador do computador **faz todos os ajustes antes de publicar**: os graves do trem (a câmera dentro da parede com fantasia e a criança translúcida no túnel), os médios e, também, o que o portão apontou e ficaria com o dono: o morceguinho do carrossel que parece um gatinho, a vassoura que parece patinete e o capuz do fantasminha que parece capacete (levar as alternativas ao dono, com a recomendada primeiro). Tudo na Situação de 8 dez da 027.
