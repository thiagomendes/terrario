/**
 * Spec 028 (T07): as rotas HTTP do guarda-volumes da mudança de endereço.
 * - `POST /mudanca/guardar`: o endereço antigo manda o pacote (bytes comprimidos, que o servidor
 *   não abre) e recebe `{"codigo": "…"}`;
 * - `POST /mudanca/buscar`: o `kubitoy.com` manda o código no corpo e recebe os bytes;
 * - `POST /mudanca/pronto`: o `kubitoy.com` gravou; o pacote sai.
 *
 * Guardar só das origens antigas; buscar e confirmar só da nova (a própria máquina vale nas duas
 * direções, para o desenvolvimento e os testes). O código vai no corpo, nunca na URL, e o log tem
 * só contagem e tamanho. Sem `TERRARIO_MUDANCA=1`, tudo responde 503 (a mudança desliga sem
 * publicar o site). O `OPTIONS` responde com a origem exata, para o navegador deixar mandar.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { ORIGEM_LOCAL } from '../../src/rede/enderecos';
import { CODIGO_VALIDO, type GuardaVolumes } from './guardaVolumes';
import { ipDe } from './origens';

export interface ContextoMudanca {
  guarda: GuardaVolumes;
  /** A mudança está ligada (no ar: `TERRARIO_MUDANCA=1`). */
  ligada(): boolean;
  /** Quem pode guardar (os endereços antigos). */
  antigas: readonly string[];
  /** Quem pode buscar e confirmar (o endereço novo). */
  nova: readonly string[];
  log(m: string): void;
  /** Prazo de um pedido inteiro (ms); padrão 30 s. */
  prazoPedidoMs?: number;
}

/** Corpo da busca e da confirmação: só o código (com folga). */
const MAX_CORPO_CODIGO = 256;
export const PRAZO_PEDIDO_MS = 30_000;

type Rota = 'guardar' | 'buscar' | 'pronto';
const ROTAS: Record<string, Rota> = {
  '/mudanca/guardar': 'guardar',
  '/mudanca/buscar': 'buscar',
  '/mudanca/pronto': 'pronto',
};

const mb = (b: number) => (b / (1024 * 1024)).toFixed(1);

/** Trata o pedido se for de uma rota da mudança (verdadeiro) ou deixa para as outras (falso). */
export function tratarMudanca(
  req: IncomingMessage,
  res: ServerResponse,
  ctx: ContextoMudanca,
): boolean {
  const caminho = (req.url ?? '').split('?')[0];
  const rota = ROTAS[caminho];
  if (!rota) return false;
  const origem = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  const lista = rota === 'guardar' ? ctx.antigas : ctx.nova;
  const permitida = !!origem && (lista.includes(origem) || ORIGEM_LOCAL.test(origem));
  const cabecalhos: Record<string, string> = { 'cache-control': 'no-store', vary: 'Origin' };
  if (permitida) cabecalhos['access-control-allow-origin'] = origem;

  /** Responde e, se o corpo não foi lido inteiro, fecha a conexão (corta a leitura). */
  let respondeu = false;
  const responder = (
    status: number,
    corpo: string | Uint8Array = '',
    tipo = 'application/json',
    cortar = false,
  ) => {
    if (respondeu || res.headersSent) return;
    respondeu = true;
    clearTimeout(prazo);
    const h: Record<string, string | number> = { ...cabecalhos };
    if (corpo.length) h['content-type'] = tipo;
    if (cortar) h.connection = 'close';
    res.writeHead(status, h);
    res.end(corpo);
    // o resto do corpo não é lido: a conexão fecha (e, se quem manda não parar, cai em 1 s)
    if (cortar)
      res.once('finish', () => {
        req.socket.end();
        setTimeout(() => req.destroy(), 1000).unref();
      });
  };

  const prazo = setTimeout(
    () => responder(408, '', 'text/plain', true),
    ctx.prazoPedidoMs ?? PRAZO_PEDIDO_MS,
  );
  res.once('close', () => clearTimeout(prazo));

  if (!permitida) {
    responder(403, '', 'text/plain', true);
    return true;
  }
  if (req.method === 'OPTIONS') {
    res.setHeader('access-control-allow-methods', 'POST');
    res.setHeader('access-control-allow-headers', 'content-type');
    res.setHeader('access-control-max-age', '600');
    responder(204);
    return true;
  }
  if (req.method !== 'POST') {
    responder(405, '', 'text/plain', true);
    return true;
  }
  if (!ctx.ligada()) {
    responder(503, '', 'text/plain', true);
    return true;
  }
  if (rota === 'guardar') guardar(req, res, ctx, responder);
  else lerCodigo(req, rota, ctx, responder);
  return true;
}

type Responder = (status: number, corpo?: string | Uint8Array, tipo?: string, cortar?: boolean) => void;

function guardar(
  req: IncomingMessage,
  res: ServerResponse,
  ctx: ContextoMudanca,
  responder: Responder,
): void {
  const { guarda, log } = ctx;
  const max = guarda.opcoes.maxPacote;
  if (!guarda.entrar(ipDe(req))) {
    log('mudanca: recusado (limite do endereço)');
    responder(429, '', 'text/plain', true);
    return;
  }
  const declarado = Number(req.headers['content-length']);
  let reservado = 0;
  let recebido = 0;
  const pedacos: Buffer[] = [];
  let acabou = false;
  const parar = (status: number, motivo: string) => {
    if (acabou) return;
    acabou = true;
    guarda.liberar(reservado);
    reservado = 0;
    pedacos.length = 0;
    log(`mudanca: recusado (${motivo})`);
    responder(status, '', 'text/plain', true);
    req.pause();
  };
  // com o tamanho no cabeçalho, a conta fecha antes de ler um byte
  if (req.headers['content-length'] !== undefined) {
    if (!Number.isFinite(declarado) || declarado < 0) return parar(400, 'tamanho inválido');
    const r = guarda.reservar(declarado);
    if (r !== true) return parar(r === 'grande' ? 413 : 503, r);
    reservado = declarado;
  }
  req.on('data', (p: Buffer) => {
    if (acabou) return;
    recebido += p.length;
    if (recebido > max) return parar(413, 'grande');
    if (recebido > reservado) {
      const falta = recebido - reservado;
      const r = guarda.reservar(falta);
      if (r !== true) return parar(r === 'grande' ? 413 : 503, r);
      reservado += falta;
    }
    pedacos.push(p);
  });
  req.on('end', () => {
    if (acabou) return;
    acabou = true;
    const dados = Buffer.concat(pedacos);
    pedacos.length = 0;
    // a reserva vira o pacote guardado na mesma volta (os bytes não contam duas vezes)
    guarda.liberar(reservado);
    reservado = 0;
    if (!dados.length) {
      log('mudanca: recusado (vazio)');
      responder(400, '', 'text/plain');
      return;
    }
    const r = guarda.guardar(dados);
    if ('recusa' in r) {
      log(`mudanca: recusado (${r.recusa})`);
      responder(r.recusa === 'grande' ? 413 : 503, '', 'text/plain');
      return;
    }
    const s = guarda.resumo;
    log(`mudanca: guardado ${dados.length} bytes (${s.pacotes} na memória, ${mb(s.bytes)} MB)`);
    responder(200, JSON.stringify({ codigo: r.codigo }));
  });
  const caiu = () => {
    if (acabou) return;
    acabou = true;
    guarda.liberar(reservado);
    reservado = 0;
    pedacos.length = 0;
  };
  req.on('aborted', caiu);
  req.on('error', caiu);
  req.on('close', caiu);
  // respondeu antes do fim do corpo (o prazo de 30 s): a reserva volta na hora
  res.once('finish', caiu);
  res.once('close', caiu);
}

function lerCodigo(
  req: IncomingMessage,
  rota: 'buscar' | 'pronto',
  ctx: ContextoMudanca,
  responder: Responder,
): void {
  const pedacos: Buffer[] = [];
  let recebido = 0;
  let acabou = false;
  req.on('data', (p: Buffer) => {
    if (acabou) return;
    recebido += p.length;
    if (recebido > MAX_CORPO_CODIGO) {
      acabou = true;
      pedacos.length = 0;
      responder(413, '', 'text/plain', true);
      req.pause();
      return;
    }
    pedacos.push(p);
  });
  req.on('end', () => {
    if (acabou) return;
    acabou = true;
    const codigo = Buffer.concat(pedacos).toString('utf8').trim();
    if (!CODIGO_VALIDO.test(codigo)) {
      responder(400, '', 'text/plain');
      return;
    }
    if (rota === 'pronto') {
      const ok = ctx.guarda.confirmar(codigo);
      ctx.log(ok ? 'mudanca: confirmado' : 'mudanca: confirmação sem pacote');
      responder(ok ? 204 : 404);
      return;
    }
    const dados = ctx.guarda.buscar(codigo);
    if (!dados) {
      ctx.log('mudanca: busca sem pacote');
      responder(404);
      return;
    }
    ctx.log(`mudanca: entregue ${dados.byteLength} bytes`);
    responder(200, dados, 'application/octet-stream');
  });
  req.on('error', () => (acabou = true));
}
