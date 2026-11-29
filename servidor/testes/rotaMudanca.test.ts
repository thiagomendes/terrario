import { createServer, request, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { criarGuardaVolumes, type GuardaVolumes } from '../src/guardaVolumes';
import { tratarMudanca, type ContextoMudanca } from '../src/rotaMudanca';
import { ENDERECO_NOVO, ENDERECOS_ANTIGOS } from '../../src/rede/enderecos';

/**
 * Spec 028 (T07): as rotas HTTP do guarda-volumes num servidor de verdade (porta sorteada): o
 * `OPTIONS` com a origem exata, as origens por direção, o 503 desligado, o 413 cortando a leitura,
 * o cheio, o limite por endereço e o log sem código.
 */
const ANTIGO = ENDERECOS_ANTIGOS[0];
const NOVO = ENDERECO_NOVO;
const MAX = 4096;

let servidor: Server;
let porta = 0;
let guarda: GuardaVolumes;
let ligada = true;
let linhas: string[] = [];
const ctx = (): ContextoMudanca => ({
  guarda,
  ligada: () => ligada,
  antigas: ENDERECOS_ANTIGOS,
  nova: [NOVO],
  log: (m) => linhas.push(m),
  prazoPedidoMs: 2000,
});

beforeAll(async () => {
  servidor = createServer((req, res) => {
    if (tratarMudanca(req, res, ctx())) return;
    res.writeHead(404);
    res.end('outra rota');
  });
  await new Promise<void>((pronto) => servidor.listen(0, '127.0.0.1', pronto));
  porta = (servidor.address() as AddressInfo).port;
});
afterAll(
  () =>
    new Promise<void>((pronto) => {
      servidor.closeAllConnections();
      servidor.close(() => pronto());
    }),
);
beforeEach(() => {
  guarda = criarGuardaVolumes({ maxPacote: MAX, maxTotal: 3 * MAX, enviosPorEndereco: 4 });
  ligada = true;
  linhas = [];
});

interface Resposta {
  status: number;
  headers: IncomingHttpHeaders;
  corpo: Buffer;
}

interface Pedido {
  metodo?: string;
  caminho: string;
  origem?: string;
  corpo?: Uint8Array | string;
  cabecalhos?: Record<string, string>;
  /** Manda o corpo aos pedaços, sem tamanho no cabeçalho, até a resposta chegar. */
  aosPedacos?: { tamanho: number; ate: number };
  /** Manda só estes bytes e espera a resposta sem terminar o pedido. */
  parcial?: Uint8Array;
}

function pedir(p: Pedido): Promise<Resposta> {
  return new Promise((resolve, reject) => {
    const cabecalhos: Record<string, string> = { ...p.cabecalhos };
    if (p.origem) cabecalhos.origin = p.origem;
    let respondeu = false;
    const req = request(
      { host: '127.0.0.1', port: porta, method: p.metodo ?? 'POST', path: p.caminho, headers: cabecalhos },
      (res) => {
        respondeu = true;
        const pedacos: Buffer[] = [];
        res.on('data', (c: Buffer) => pedacos.push(c));
        res.on('end', () =>
          resolve({ status: res.statusCode ?? 0, headers: res.headers, corpo: Buffer.concat(pedacos) }),
        );
        res.on('error', () =>
          resolve({ status: res.statusCode ?? 0, headers: res.headers, corpo: Buffer.concat(pedacos) }),
        );
      },
    );
    // depois da resposta, o servidor fecha a conexão: escrever ali dá erro, e tudo bem
    req.on('error', (e) => (respondeu ? undefined : reject(e)));
    if (p.aosPedacos) {
      const { tamanho, ate } = p.aosPedacos;
      let mandado = 0;
      const mandar = () => {
        if (respondeu || req.destroyed) return;
        if (mandado >= ate) return void req.end();
        req.write(new Uint8Array(tamanho).fill(1));
        mandado += tamanho;
        setTimeout(mandar, 2);
      };
      mandar();
    } else if (p.parcial) {
      req.write(p.parcial);
    } else req.end(p.corpo);
  });
}

const guardarDe = (origem: string, corpo: Uint8Array) =>
  pedir({
    caminho: '/mudanca/guardar',
    origem,
    corpo,
    cabecalhos: { 'content-type': 'application/octet-stream' },
  });
const codigoDe = (r: Resposta) => (JSON.parse(r.corpo.toString()) as { codigo: string }).codigo;

describe('a rota do guarda-volumes (HTTP)', () => {
  it('o OPTIONS responde com a origem exata de quem pode, na direção certa', async () => {
    for (const [caminho, origem] of [
      ['/mudanca/guardar', ANTIGO],
      ['/mudanca/guardar', ENDERECOS_ANTIGOS[1]],
      ['/mudanca/buscar', NOVO],
      ['/mudanca/pronto', NOVO],
      ['/mudanca/guardar', 'http://127.0.0.1:4173'],
      ['/mudanca/buscar', 'http://localhost:4174'],
    ]) {
      const r = await pedir({
        metodo: 'OPTIONS',
        caminho,
        origem,
        cabecalhos: {
          'access-control-request-method': 'POST',
          'access-control-request-headers': 'content-type',
        },
      });
      expect(r.status, `${caminho} ${origem}`).toBe(204);
      expect(r.headers['access-control-allow-origin']).toBe(origem);
      expect(r.headers['access-control-allow-methods']).toBe('POST');
      expect(r.headers['access-control-allow-headers']).toBe('content-type');
      expect(r.headers.vary).toBe('Origin');
    }
  });

  it('403 sem a origem de volta: a direção trocada, outro site, o www e sem origem', async () => {
    for (const [caminho, origem] of [
      ['/mudanca/guardar', NOVO],
      ['/mudanca/buscar', ANTIGO],
      ['/mudanca/pronto', ANTIGO],
      ['/mudanca/guardar', 'https://outro.example'],
      ['/mudanca/buscar', 'https://www.kubitoy.com'],
      ['/mudanca/guardar', undefined],
    ] as const) {
      for (const metodo of ['OPTIONS', 'POST']) {
        const r = await pedir({ metodo, caminho, origem, corpo: 'x' });
        expect(r.status, `${metodo} ${caminho} ${origem}`).toBe(403);
        expect(r.headers['access-control-allow-origin']).toBeUndefined();
      }
    }
    expect(guarda.resumo.pacotes).toBe(0);
  });

  it('desligada (sem TERRARIO_MUDANCA=1): 503 com a origem, para o antigo seguir jogando', async () => {
    ligada = false;
    const g = await guardarDe(ANTIGO, Uint8Array.from([1, 2, 3]));
    expect(g.status).toBe(503);
    expect(g.headers['access-control-allow-origin']).toBe(ANTIGO);
    const b = await pedir({ caminho: '/mudanca/buscar', origem: NOVO, corpo: 'A'.repeat(22) });
    expect(b.status).toBe(503);
    expect(guarda.resumo.pacotes).toBe(0);
    // o OPTIONS continua respondendo (senão o navegador nem leria o 503)
    const o = await pedir({ metodo: 'OPTIONS', caminho: '/mudanca/guardar', origem: ANTIGO });
    expect(o.status).toBe(204);
  });

  it('guarda do antigo, entrega ao novo os mesmos bytes, confirma e some', async () => {
    const pacote = Uint8Array.from({ length: 3000 }, (_, i) => (i * 31) & 255);
    const g = await guardarDe(ANTIGO, pacote);
    expect(g.status).toBe(200);
    expect(g.headers['content-type']).toBe('application/json');
    expect(g.headers['cache-control']).toBe('no-store');
    const codigo = codigoDe(g);
    expect(codigo).toMatch(/^[A-Za-z0-9_-]{22}$/);
    const b = await pedir({ caminho: '/mudanca/buscar', origem: NOVO, corpo: codigo });
    expect(b.status).toBe(200);
    expect(b.headers['content-type']).toBe('application/octet-stream');
    expect(b.headers['access-control-allow-origin']).toBe(NOVO);
    expect(Buffer.compare(b.corpo, Buffer.from(pacote))).toBe(0);
    // a busca que caiu pode tentar de novo
    const b2 = await pedir({ caminho: '/mudanca/buscar', origem: NOVO, corpo: `${codigo}\n` });
    expect(b2.status).toBe(200);
    expect((await pedir({ caminho: '/mudanca/pronto', origem: NOVO, corpo: codigo })).status).toBe(204);
    expect((await pedir({ caminho: '/mudanca/buscar', origem: NOVO, corpo: codigo })).status).toBe(404);
    expect((await pedir({ caminho: '/mudanca/pronto', origem: NOVO, corpo: codigo })).status).toBe(404);
    expect(guarda.resumo).toEqual({ pacotes: 0, bytes: 0, reservado: 0 });
    // o log tem contagem e tamanho, nunca o código
    expect(linhas.some((l) => l.includes('3000 bytes'))).toBe(true);
    expect(linhas.filter((l) => l.includes(codigo))).toEqual([]);
    expect(linhas.filter((l) => l.includes('127.0.0.1'))).toEqual([]);
  });

  it('o código vai no corpo: na URL, a rota não existe; mal formado é 400', async () => {
    const codigo = codigoDe(await guardarDe(ANTIGO, Uint8Array.from([9])));
    const naUrl = await pedir({ caminho: `/mudanca/buscar/${codigo}`, origem: NOVO });
    expect(naUrl.status).toBe(404);
    expect(naUrl.corpo.toString()).toBe('outra rota');
    for (const ruim of ['', codigo.slice(1), `${codigo}x`, JSON.stringify({ codigo })]) {
      const r = await pedir({ caminho: '/mudanca/buscar', origem: NOVO, corpo: ruim });
      expect(r.status, ruim).toBe(400);
    }
    expect(guarda.resumo.pacotes).toBe(1);
  });

  it('só POST: GET numa rota da mudança é 405', async () => {
    const r = await pedir({ metodo: 'GET', caminho: '/mudanca/buscar', origem: NOVO });
    expect(r.status).toBe(405);
  });

  it('413 pelo tamanho no cabeçalho, antes de ler o corpo, fechando a conexão', async () => {
    const r = await pedir({
      caminho: '/mudanca/guardar',
      origem: ANTIGO,
      cabecalhos: { 'content-length': String(MAX + 1), 'content-type': 'application/octet-stream' },
      parcial: new Uint8Array(100),
    });
    expect(r.status).toBe(413);
    expect(r.headers.connection).toBe('close');
    expect(r.headers['access-control-allow-origin']).toBe(ANTIGO);
    expect(guarda.resumo).toEqual({ pacotes: 0, bytes: 0, reservado: 0 });
    expect(linhas).toContain('mudanca: recusado (grande)');
  });

  it('413 aos pedaços (sem tamanho no cabeçalho), cortando a leitura no teto', async () => {
    const r = await pedir({
      caminho: '/mudanca/guardar',
      origem: ANTIGO,
      cabecalhos: { 'content-type': 'application/octet-stream' },
      aosPedacos: { tamanho: 512, ate: 64 * MAX },
    });
    expect(r.status).toBe(413);
    expect(r.headers.connection).toBe('close');
    expect(guarda.resumo).toEqual({ pacotes: 0, bytes: 0, reservado: 0 });
  });

  it('aos pedaços dentro do teto, guarda', async () => {
    const r = await pedir({
      caminho: '/mudanca/guardar',
      origem: ANTIGO,
      cabecalhos: { 'content-type': 'application/octet-stream' },
      aosPedacos: { tamanho: 512, ate: MAX },
    });
    expect(r.status).toBe(200);
    expect(guarda.resumo).toEqual({ pacotes: 1, bytes: MAX, reservado: 0 });
  });

  it('cheio: 503, e o que já estava continua lá', async () => {
    const cheio = new Uint8Array(MAX);
    for (let i = 0; i < 3; i++) expect((await guardarDe(ANTIGO, cheio)).status).toBe(200);
    const r = await guardarDe(ANTIGO, Uint8Array.from([1]));
    expect(r.status).toBe(503);
    expect(r.headers['access-control-allow-origin']).toBe(ANTIGO);
    expect(guarda.resumo).toEqual({ pacotes: 3, bytes: 3 * MAX, reservado: 0 });
    expect(linhas).toContain('mudanca: recusado (cheio)');
  });

  it('o limite por endereço (o do fim do x-forwarded-for, como no ar): 429', async () => {
    const de = (ip: string) =>
      pedir({
        caminho: '/mudanca/guardar',
        origem: ANTIGO,
        corpo: Uint8Array.from([1]),
        cabecalhos: { 'x-forwarded-for': `9.9.9.9, ${ip}` },
      });
    for (let i = 0; i < 4; i++) expect((await de('1.1.1.1')).status).toBe(200);
    expect((await de('1.1.1.1')).status).toBe(429);
    // o começo do cabeçalho é do navegador: trocá-lo não fura o limite
    expect((await de('1.1.1.1')).status).toBe(429);
    expect((await de('2.2.2.2')).status).toBe(200);
    expect(linhas.filter((l) => l.includes('1.1.1.1') || l.includes('2.2.2.2'))).toEqual([]);
  });

  it('corpo vazio não vira pacote', async () => {
    const r = await guardarDe(ANTIGO, new Uint8Array(0));
    expect(r.status).toBe(400);
    expect(guarda.resumo).toEqual({ pacotes: 0, bytes: 0, reservado: 0 });
  });

  it('quem some no meio do envio devolve a reserva', async () => {
    await new Promise<void>((pronto) => {
      const req = request({
        host: '127.0.0.1',
        port: porta,
        method: 'POST',
        path: '/mudanca/guardar',
        headers: { origin: ANTIGO, 'content-length': String(MAX) },
      });
      req.on('error', () => undefined);
      req.write(new Uint8Array(100));
      setTimeout(() => {
        expect(guarda.resumo.reservado).toBe(MAX);
        req.destroy();
        setTimeout(pronto, 50);
      }, 50);
    });
    expect(guarda.resumo).toEqual({ pacotes: 0, bytes: 0, reservado: 0 });
  });

  it('o pedido que demora passa do prazo (408) e devolve a reserva', async () => {
    const r = await pedir({
      caminho: '/mudanca/guardar',
      origem: ANTIGO,
      cabecalhos: { 'content-length': '1000' },
      parcial: new Uint8Array(10),
    });
    expect(r.status).toBe(408);
    await new Promise((p) => setTimeout(p, 50));
    expect(guarda.resumo).toEqual({ pacotes: 0, bytes: 0, reservado: 0 });
  });
});
