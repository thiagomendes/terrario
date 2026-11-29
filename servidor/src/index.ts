/**
 * Servidor do Terrário na nuvem (spec 010): WebSocket em /jogo, verificação de saúde em
 * /saude. As salas rodam o mesmo núcleo do jogo. Configuração por ambiente:
 * - PORT: porta (padrão 8080);
 * - TERRARIO_CONTA: Storage Account (sem ela, guarda em memória: desenvolvimento);
 * - TERRARIO_ORIGENS: sites que podem conectar, separados por vírgula;
 * - TERRARIO_DEPURACAO=1: aceita os atalhos de teste do núcleo (só em testes);
 * - TERRARIO_MUDANCA=1: liga o guarda-volumes da mudança de endereço (spec 028); sem ela, 503.
 */
import { createServer, type IncomingMessage } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { criarGerenciador, type Canal } from './salas';
import { armazemMemoria } from './armazem';
import { armazemAzure } from './armazemAzure';
import { criarLimitador, MAX_POR_SEGUNDO } from './limitador';
import { ipDe, lerOrigens, origemPermitida as origemNaLista } from './origens';
import { criarGuardaVolumes } from './guardaVolumes';
import { tratarMudanca, type ContextoMudanca } from './rotaMudanca';
import { PASSO } from '../../src/nucleo/protocolo';
import { ENDERECO_NOVO, ENDERECOS_ANTIGOS } from '../../src/rede/enderecos';

const PORTA = Number(process.env.PORT ?? 8080);
const ORIGENS = lerOrigens();
/** Mensagem maior que isto fecha a conexão (levar um mundo grande para a nuvem cabe). */
const MAX_MENSAGEM = 8 * 1024 * 1024;

const log = (m: string) => console.log(`[${new Date().toISOString()}] ${m}`);
const conta = process.env.TERRARIO_CONTA;
const armazem = conta ? armazemAzure(conta) : armazemMemoria();
const salas = criarGerenciador({ armazem, depuracao: process.env.TERRARIO_DEPURACAO === '1', log });

const origemPermitida = (req: IncomingMessage) => origemNaLista(req.headers.origin, ORIGENS);

// spec 028: o guarda-volumes da mudança (guardar dos antigos; buscar e confirmar do novo)
const guarda = criarGuardaVolumes();
const mudanca: ContextoMudanca = {
  guarda,
  ligada: () => process.env.TERRARIO_MUDANCA === '1',
  antigas: ENDERECOS_ANTIGOS,
  nova: [ENDERECO_NOVO],
  log,
};

const http = createServer((req, res) => {
  if (tratarMudanca(req, res, mudanca)) return;
  if (req.url === '/saude') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, ...salas.resumo }));
    return;
  }
  // prévia do mundo para a tela "Entrar no mundo de…" (spec 011): só para os sites do jogo
  const previa = /^\/previa\/([A-Za-z0-9-]{3,40})$/.exec(req.url ?? '');
  if (previa && req.method === 'GET') {
    const cabecalhos: Record<string, string> = {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      vary: 'Origin',
    };
    if (!origemPermitida(req)) {
      res.writeHead(403, cabecalhos);
      res.end('{}');
      return;
    }
    cabecalhos['access-control-allow-origin'] = String(req.headers.origin);
    salas
      .previa(previa[1], ipDe(req))
      .then((p) => {
        if (p === 'limite') {
          res.writeHead(429, cabecalhos);
          res.end('{}');
          return;
        }
        res.writeHead(p ? 200 : 404, cabecalhos);
        res.end(JSON.stringify(p ?? {}));
      })
      .catch(() => {
        res.writeHead(500, cabecalhos);
        res.end('{}');
      });
    return;
  }
  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('Kubitoy: nada aqui.');
});

const wss = new WebSocketServer({
  server: http,
  path: '/jogo',
  maxPayload: MAX_MENSAGEM,
  // JSON comprime muito bem: bem menos banda para quem joga pelo celular
  perMessageDeflate: { threshold: 256 },
  verifyClient: ({ req }: { req: IncomingMessage }) => origemPermitida(req),
});

wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
  // a entrada do Container Apps acrescenta o endereço de verdade no fim (o começo quem
  // escreve é o próprio navegador, então não vale para limitar tentativas)
  const ip = ipDe(req);
  const canal: Canal = {
    ip,
    enviar: (t) => {
      if (ws.readyState === ws.OPEN) ws.send(t);
    },
    fechar: () => ws.close(),
  };
  const limite = criarLimitador();
  ws.on('message', (dados) => {
    // excesso fecha a conexão: o navegador reconecta e renumera (ignorar uma mensagem
    // deixaria um buraco na ordem e o jogador parado esperando por ela)
    const v = limite();
    if (v !== 'passa') {
      if (v === 'fechar') {
        log(`conexão fechada: mais de ${MAX_POR_SEGUNDO} mensagens por segundo`);
        ws.close(4008, 'devagar');
      }
      return;
    }
    void salas.receber(canal, dados.toString()).catch((e) => log(`erro: ${String(e)}`));
  });
  const aberta = Date.now();
  ws.on('close', (codigo: number) => {
    // 1000/1001: saiu normalmente (fechou a aba, trocou de página); o resto é queda
    if (codigo !== 1000 && codigo !== 1001)
      log(
        `conexão caiu (código ${codigo}, depois de ${Math.round((Date.now() - aberta) / 1000)} s)`,
      );
    salas.caiu(canal);
  });
  ws.on('error', (e) => {
    log(`erro na conexão: ${String(e)}`);
    salas.caiu(canal);
  });
});

// relógio: 20 passos por segundo para todas as salas
let ultimo = performance.now();
let acumulado = 0;
setInterval(
  () => {
    const agora = performance.now();
    acumulado += (agora - ultimo) / 1000;
    ultimo = agora;
    let k = 0;
    while (acumulado >= PASSO && k < 5) {
      acumulado -= PASSO;
      try {
        salas.passo();
      } catch (e) {
        log(`passo: ${String(e)}`);
      }
      k++;
    }
    if (k === 5) acumulado = 0;
  },
  (PASSO * 1000) / 2,
);
// gravação e salas que dormem
// (uma de cada vez: com o Storage lento, a próxima espera a anterior terminar)
let emManutencao = false;
setInterval(() => {
  if (emManutencao) return;
  emManutencao = true;
  void salas
    .manutencao()
    .catch((e) => log(`manutenção: ${String(e)}`))
    .finally(() => (emManutencao = false));
}, 1000);
process.on('unhandledRejection', (e) => log(`promessa sem tratamento: ${String(e)}`));
process.on('uncaughtException', (e) => {
  // estado incerto: grava o que der e sai (o Container Apps sobe de novo)
  log(`erro inesperado: ${e.stack ?? String(e)}`);
  void salas
    .gravarTudo()
    .catch(() => undefined)
    .finally(() => process.exit(1));
});

// uma linha de métricas por minuto (vai para o Log Analytics): salas, jogadores e ritmo
setInterval(() => {
  const r = salas.resumo;
  const mem = Math.round(process.memoryUsage().rss / 1e6);
  // spec 028: o guarda-volumes também sai do prazo aqui (o que ninguém buscou libera a memória)
  guarda.varrer();
  const g = guarda.resumo;
  log(
    `metricas salas=${r.salas} jogadores=${r.jogadores} passoMs=${r.passoMs} passoMaxMs=${r.passoMaxMs} memMB=${mem} mudancas=${g.pacotes} mudancaMB=${(g.bytes / 1e6).toFixed(1)}`,
  );
  salas.zerarPior();
}, 60_000);

http.listen(PORTA, () => {
  log(`Terrário no ar na porta ${PORTA} (${conta ? 'Azure' : 'memória'})`);
  // spec 034: os mundos dos quatro temas que saíram são apagados. Depois do listen, sem segurar
  // a /saude; e de novo uns 10 minutos depois (pega o que a réplica antiga regravou ao sair).
  // Os erros vão só para o log.
  const varrer = () =>
    void salas.varrerTemasQueSairam().catch((e) => log(`varredura: ${String(e)}`));
  setTimeout(varrer, 1_000);
  setTimeout(varrer, 10 * 60_000);
});

// nova versão sendo publicada: grava tudo antes de sair
for (const sinal of ['SIGTERM', 'SIGINT'] as const)
  process.on(sinal, () => {
    log(`${sinal}: gravando tudo`);
    void salas
      .gravarTudo()
      .catch(() => undefined)
      .finally(() => process.exit(0));
  });
