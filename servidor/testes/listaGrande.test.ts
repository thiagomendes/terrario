import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { BATIDAS_PENDENTES_MAX, OLHARES_POR_CONEXAO, criarGerenciador, type Canal } from '../src/salas';
import { armazemMemoria } from '../src/armazem';
import { IDS_TEMAS } from '../../src/temas/tipos';
import {
  CHAVES_MUNDO_ABERTO,
  MAX_JOGADORES,
  MAX_NA_LISTA,
  POR_PAGINA,
  VERSAO_REDE,
  VISITADOS_MAX,
  type FiltroLista,
  type MundoAberto,
  type RespostaServidor,
} from '../../src/rede/protocolo';
import { brasaoDoIndice, chaveDoBrasao, type Brasao } from '../../src/rede/brasao';

/**
 * Spec 041 (T02b): a lista grande no servidor. O filtro por tema, bicho e cor, as páginas de 6,
 * os "já brinquei aqui", o teto de 200, o "ao vivo" só da página aberta e os brasões que não se
 * repetem na página nem nos "já brinquei aqui", com 1000 salas abertas (300 ms e menos de 4 KB).
 *
 * As 1000 salas são de mentira (só o que a lista lê: a sala, o mundo, quem está nela), postas
 * direto na memória do gerenciador: 1000 núcleos de verdade não cabem num teste de unidade. O
 * teste só chama a manutenção (sem o passo do núcleo) e confere que o log não reclamou de nada.
 */
type Lista = Extract<RespostaServidor, { t: 'lista' }>;
let enderecos = 0;
function canal(ip?: string) {
  const e = ++enderecos;
  const recebidas: RespostaServidor[] = [];
  const brutas: string[] = [];
  const c: Canal & { recebidas: RespostaServidor[]; brutas: string[] } = {
    ip: ip ?? `10.${(e >> 16) & 255}.${(e >> 8) & 255}.${e & 255}`,
    enviar: (t) => {
      brutas.push(t);
      recebidas.push(JSON.parse(t) as RespostaServidor);
    },
    fechar: () => undefined,
    recebidas,
    brutas,
  };
  return c;
}
const ident = (id: string) => ({ id, chave: `chave-secreta-de-${id}-123`, apelido: id, aparencia: {} });
const portaDe = (i: number) => `porta${String(i).padStart(7, '0')}`;

function servidorGrande(
  n: number,
  op: { brasao?: (i: number) => Brasao; gente?: (i: number) => number; sorteio?: () => number } = {},
) {
  let t = 1_000_000;
  const linhas: string[] = [];
  const g = criarGerenciador({
    armazem: armazemMemoria(),
    agora: () => t,
    sorteio: op.sorteio ?? (() => 0.5),
    log: (m) => linhas.push(m),
  });
  const presente = (id: string) => ({
    id,
    chave: 'x',
    canal: canal('172.16.0.1'),
    desligadoEm: null,
    esperado: undefined,
    adiantados: new Map(),
    ultimoSalvo: '',
  });
  const salas: { sala: { porta: string; brasao: Brasao; codigo: string; dono: string }; mundo: { tema: string; id: string }; presentes: Map<string, unknown>; expulsos: Set<string> }[] = [];
  for (let i = 0; i < n; i++) {
    const dono = `dono${i}`;
    const presentes = new Map<string, unknown>([[dono, presente(dono)]]);
    for (let k = 1; k < (op.gente?.(i) ?? 1); k++) presentes.set(`v${i}x${k}`, presente(`v${i}x${k}`));
    const s = {
      sala: {
        codigo: `SALA-TESTE-${i}`,
        mundoId: `mundo${i}`,
        dono,
        // (a chave do dono de verdade: o mundo é dele pelo id e pela chave)
        chaveDono: createHash('sha256').update(ident(dono).chave).digest('hex'),
        fechado: false,
        constroem: true,
        criadoEm: 0,
        acessadoEm: 0,
        porta: portaDe(i),
        brasao: op.brasao?.(i) ?? brasaoDoIndice(i % 512),
      },
      mundo: { id: `mundo${i}`, nome: 'x', semente: 1, tema: IDS_TEMAS[i % IDS_TEMAS.length], modo: 'criativo', versaoMundo: 2, estilo: {} },
      nucleo: null,
      presentes,
      regioesSujas: new Set(),
      vaziaDesde: null,
      // nada a gravar nem a dormir: a manutenção só olha a lista
      ultimaGravacao: Number.POSITIVE_INFINITY,
      expulsos: new Set<string>(),
      instancia: 'i',
      erroEm: 0,
    };
    salas.push(s as never);
    g.ativas.set(s.sala.codigo, s as never);
  }
  const andar = async (ms: number) => {
    t += ms;
    await g.manutencao();
    g.manterSaguao();
  };
  return { g, salas, linhas, andar, tempo: () => t };
}
type Grande = ReturnType<typeof servidorGrande>;

async function olhar(
  s: Grande,
  quem: string,
  op: { filtro?: FiltroLista; pagina?: number; visitados?: string[] } = {},
  c = canal(),
) {
  await s.g.receber(c, JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: ident(quem), ...op }));
  return c;
}
const listas = (c: ReturnType<typeof canal>) => c.recebidas.filter((m) => m.t === 'lista') as Lista[];
const ultima = (c: ReturnType<typeof canal>) => listas(c).at(-1)!;
const brasaoDe = (m: MundoAberto) => chaveDoBrasao({ bicho: m.bicho, cor: m.cor, enfeite: m.enfeite });
const semRepetir = (ms: MundoAberto[]) => new Set(ms.map(brasaoDe)).size === ms.length;

describe('a lista grande (spec 041, T02b)', () => {
  it('com 1000 salas: a primeira página em menos de 300 ms, menos de 4 KB, 6 por página e o teto de 200', async () => {
    const s = servidorGrande(1000);
    const t0 = performance.now();
    const bia = await olhar(s, 'bia');
    const ms = performance.now() - t0;
    expect(ms, `${ms.toFixed(0)} ms`).toBeLessThan(300);
    const l = ultima(bia);
    expect(l.mundos).toHaveLength(POR_PAGINA);
    expect(bia.brutas.at(-1)!.length).toBeLessThan(4096);
    // 200 mundos na conta: 34 páginas de 6 (a última com 2)
    expect(l.paginas).toBe(Math.ceil(MAX_NA_LISTA / POR_PAGINA));
    for (const m of l.mundos) expect(Object.keys(m).sort()).toEqual([...CHAVES_MUNDO_ABERTO].sort());
    expect([...l.temas].sort()).toEqual([...IDS_TEMAS].sort());
    expect(s.linhas.filter((x) => /manutenção|erro/.test(x))).toEqual([]);
  });

  it('com mais de 512 na lista, nenhuma página repete brasão, e cada troca de página responde em menos de 300 ms', async () => {
    // brasões de um conjunto pequeno: passados 512 na lista, os repetidos ficam repetidos; e são
    // eles (as salas 512 em diante, com menos gente) que entram nas 200 de quem olha
    const s = servidorGrande(1000, {
      brasao: (i) => brasaoDoIndice(i % 40),
      gente: (i) => (i < 512 ? 2 : 1),
    });
    const bia = await olhar(s, 'bia');
    // (as 200 da conta têm brasões repetidos entre si: a página é que não repete)
    const todas: MundoAberto[] = [];
    const paginas = ultima(bia).paginas;
    const portas = new Set<string>();
    let pior = 0;
    for (let p = 0; p < paginas; p++) {
      // (a troca de página tem limite por conexão: o relógio anda entre um lote e outro)
      if (p && p % (OLHARES_POR_CONEXAO - 1) === 0) await s.andar(10_001);
      const t0 = performance.now();
      await olhar(s, 'bia', { pagina: p }, bia);
      pior = Math.max(pior, performance.now() - t0);
      const l = ultima(bia);
      expect(l.pagina, `página ${p}`).toBe(p);
      expect(semRepetir(l.mundos), `página ${p} sem brasão repetido`).toBe(true);
      for (const m of l.mundos) portas.add(m.porta);
      todas.push(...l.mundos);
    }
    expect(semRepetir(todas), 'há repetidos na conta, para o teste valer').toBe(false);
    expect(pior, `${pior.toFixed(0)} ms`).toBeLessThan(300);
    // os 200 da conta aparecem, cada um uma vez
    expect(portas.size).toBe(MAX_NA_LISTA);
  });

  it('o brasão emprestado fica o mesmo: duas manutenções sem nada mudar não mandam nada', async () => {
    // os repetidos (sem brasão livre para emprestar) são os que quem olha vê, e o sorteio varia
    const s = servidorGrande(1000, {
      brasao: (i) => brasaoDoIndice(i % 40),
      gente: (i) => (i < 512 ? 2 : 1),
      sorteio: Math.random,
    });
    const bia = await olhar(s, 'bia');
    await s.andar(1500);
    const n = listas(bia).length;
    await s.andar(1500);
    await s.andar(1500);
    expect(listas(bia).length).toBe(n);
    expect(s.linhas.filter((x) => /manutenção|erro/.test(x))).toEqual([]);
  });

  it('o filtro por bicho e cor traz os 4 enfeites daquela combinação; o de tema, só aquele tema', async () => {
    const s = servidorGrande(1000);
    const bia = await olhar(s, 'bia');
    const t0 = performance.now();
    await olhar(s, 'bia', { filtro: { bicho: 'girafa', cor: 'laranja' } }, bia);
    expect(performance.now() - t0).toBeLessThan(300);
    const l = ultima(bia);
    expect(l.mundos.length).toBeGreaterThan(0);
    for (const m of l.mundos) expect([m.bicho, m.cor]).toEqual(['girafa', 'laranja']);
    expect(new Set(l.mundos.map((m) => m.enfeite)).size).toBe(4);
    // há 8 girafas laranja (1000 salas para 512 brasões): as 4 repetidas vão para a página 2
    expect(l.paginas).toBe(2);
    await olhar(s, 'bia', { filtro: { bicho: 'girafa', cor: 'laranja' }, pagina: 1 }, bia);
    for (const m of ultima(bia).mundos) expect([m.bicho, m.cor]).toEqual(['girafa', 'laranja']);
    expect(ultima(bia).mundos).toHaveLength(4);
    await olhar(s, 'bia', { filtro: { tema: 'rancho-alegre' } }, bia);
    const r = ultima(bia);
    for (const m of r.mundos) expect(m.tema).toBe('rancho-alegre');
    // as abas continuam todas (os temas com algum mundo aberto, sem o filtro de tema)
    expect([...r.temas].sort()).toEqual([...IDS_TEMAS].sort());
    // filtro estranho é ignorado (volta tudo)
    await olhar(s, 'bia', { filtro: { tema: 'ANA_MARCA', bicho: 'unicornio' } as never }, bia);
    expect(ultima(bia).paginas).toBe(Math.ceil(MAX_NA_LISTA / POR_PAGINA));
  });

  it('as abas são só os temas com mundo aberto', async () => {
    const s = servidorGrande(3);
    const bia = await olhar(s, 'bia');
    expect([...ultima(bia).temas].sort()).toEqual([...IDS_TEMAS.slice(0, 3)].sort());
    // o mundo da própria criança não conta para as abas
    const dono0 = await olhar(s, 'dono0');
    expect(ultima(dono0).temas).not.toContain(IDS_TEMAS[0]);
  });

  it('"já brinquei aqui": só as portas visitadas abertas agora, sem o mundo dela, sem brasão repetido, até 20', async () => {
    const s = servidorGrande(1000, { brasao: (i) => brasaoDoIndice(i % 600) });
    // 25 portas: abertas, uma que não existe, o mundo dela (dono5) e duas com o mesmo brasão
    const visitados = [portaDe(5), 'portaQueNaoE', portaDe(10), portaDe(610), ...Array.from({ length: 21 }, (_, i) => portaDe(100 + i))];
    const dono5 = await olhar(s, 'dono5', { visitados });
    const ja = ultima(dono5).jaBrinquei;
    expect(ja.map((m) => m.porta)).not.toContain(portaDe(5));
    expect(ja.map((m) => m.porta)).not.toContain('portaQueNaoE');
    // as portas 10 e 610 têm o mesmo brasão (i % 600): só a primeira
    expect(ja.map((m) => m.porta)).toContain(portaDe(10));
    expect(ja.map((m) => m.porta)).not.toContain(portaDe(610));
    expect(semRepetir(ja)).toBe(true);
    // só as 20 primeiras visitadas contam (a 21ª e as seguintes ficam de fora)
    expect(ja.length).toBeLessThanOrEqual(VISITADOS_MAX);
    expect(ja.map((m) => m.porta)).not.toContain(portaDe(117));
    for (const m of ja) expect(Object.keys(m).sort()).toEqual([...CHAVES_MUNDO_ABERTO].sort());
  });

  it('o pior caso de tamanho (6 itens, 20 "já brinquei aqui", todos esmaecidos) fica abaixo de 4 KB', async () => {
    const s = servidorGrande(1000);
    // a bia foi expulsa de todos: tudo esmaecido
    const chaveDaBia = createHash('sha256').update(ident('bia').chave).digest('hex');
    for (const sala of s.salas) {
      sala.expulsos.add('bia');
      (sala as unknown as { expulsoChave: Map<string, string> }).expulsoChave = new Map([['bia', chaveDaBia]]);
    }
    const visitados = Array.from({ length: VISITADOS_MAX }, (_, i) => portaDe(500 + i));
    const bia = await olhar(s, 'bia', { visitados });
    const l = ultima(bia);
    expect(l.mundos).toHaveLength(POR_PAGINA);
    expect(l.jaBrinquei).toHaveLength(VISITADOS_MAX);
    expect(l.esmaecidos).toHaveLength(POR_PAGINA + VISITADOS_MAX);
    expect(bia.brutas.at(-1)!.length, `${bia.brutas.at(-1)!.length} bytes`).toBeLessThan(4096);
  });

  it('a ordem: os de menos gente primeiro ao abrir; a contagem que muda não reordena; quem chega entra no fim', async () => {
    const s = servidorGrande(10, { gente: (i) => (i < 5 ? 3 : 1) });
    const bia = await olhar(s, 'bia');
    const ordem0 = [...ultima(bia).mundos, ...(await olhar(s, 'bia', { pagina: 1 }, bia), ultima(bia).mundos)].map((m) => m.porta);
    // os de 1 pessoa (5 a 9) antes dos de 3 (0 a 4)
    expect(ordem0.slice(0, 5)).toEqual([5, 6, 7, 8, 9].map(portaDe));
    // a sala 5 enche de gente: na mesma página, mesmo lugar
    const sala5 = s.salas[5];
    for (let k = 0; k < 4; k++) sala5.presentes.set(`novo${k}`, sala5.presentes.get('dono5'));
    await olhar(s, 'bia', { pagina: 0 }, bia);
    await s.andar(1500);
    expect(ultima(bia).mundos[0].porta).toBe(portaDe(5));
    expect(ultima(bia).mundos[0].gente).toBe(5);
  });

  it('na página, os lotados vão para o fim (a página não muda por isso)', async () => {
    const s = servidorGrande(6);
    const bia = await olhar(s, 'bia');
    const antes = ultima(bia).mundos.map((m) => m.porta);
    const primeira = s.salas.find((x) => x.sala.porta === antes[0])!;
    for (let k = 1; k < MAX_JOGADORES; k++) primeira.presentes.set(`cheio${k}`, primeira.presentes.get(primeira.sala.dono));
    await s.andar(1500);
    const depois = ultima(bia).mundos;
    expect(new Set(depois.map((m) => m.porta))).toEqual(new Set(antes));
    expect(depois.at(-1)!.porta).toBe(antes[0]);
    expect(depois.at(-1)!.gente).toBe(MAX_JOGADORES);
  });

  it('o "ao vivo" é só da página aberta: mudar outra página não manda nada', async () => {
    const s = servidorGrande(30);
    const bia = await olhar(s, 'bia');
    const n = listas(bia).length;
    // muda a gente de uma sala da página 3 (a bia está na 0)
    await olhar(s, 'bia', { pagina: 3 }, bia);
    const naTres = ultima(bia).mundos[0].porta;
    await olhar(s, 'bia', { pagina: 0 }, bia);
    const m = listas(bia).length;
    const sala = s.salas.find((x) => x.sala.porta === naTres)!;
    sala.presentes.set('mais1', sala.presentes.get(sala.sala.dono));
    await s.andar(1500);
    expect(listas(bia).length).toBe(m);
    // e mudar a página aberta manda
    const naZero = s.salas.find((x) => x.sala.porta === ultima(bia).mundos[0].porta)!;
    naZero.presentes.set('mais1', naZero.presentes.get(naZero.sala.dono));
    await s.andar(1500);
    expect(listas(bia).length).toBe(m + 1);
    expect(n).toBe(1);
  });

  it('trocar de página tem limite por conexão, e a identidade é sempre a do primeiro olhar', async () => {
    const s = servidorGrande(30);
    const dono0 = await olhar(s, 'dono0');
    expect(ultima(dono0).mundos.map((m) => m.porta)).not.toContain(portaDe(0));
    // um olhar de novo com outra identidade não troca quem olha (o mundo dela continua fora)
    await s.g.receber(dono0, JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: ident('outra'), pagina: 0 }));
    const todas = [];
    for (let p = 0; p < 5; p++) {
      await olhar(s, 'outra', { pagina: p }, dono0);
      todas.push(...ultima(dono0).mundos.map((m) => m.porta));
    }
    expect(todas).not.toContain(portaDe(0));
    // o limite: mais que OLHARES_POR_CONEXAO em 10 s não responde
    const n = listas(dono0).length;
    for (let i = 0; i < OLHARES_POR_CONEXAO + 5; i++) await olhar(s, 'dono0', { pagina: 0 }, dono0);
    expect(listas(dono0).length).toBeLessThan(n + OLHARES_POR_CONEXAO + 5);
    await s.andar(10_001);
    const m = listas(dono0).length;
    await olhar(s, 'dono0', { pagina: 1 }, dono0);
    expect(listas(dono0).length).toBe(m + 1);
  });

  it('o teto de batidas pendentes no servidor todo: a batida 201 ouve "agora não"', async () => {
    const s = servidorGrande(70);
    let aceitas = 0;
    let ultima201: string | undefined;
    for (let i = 0; i < BATIDAS_PENDENTES_MAX + 1; i++) {
      const v = await olhar(s, `crianca${i}`);
      await s.g.receber(v, JSON.stringify({ t: 'bater', porta: portaDe(Math.floor(i / 3)) }));
      const estado = (v.recebidas.find((m) => m.t === 'porta') as { estado: string }).estado;
      if (estado === 'esperando') aceitas++;
      if (i === BATIDAS_PENDENTES_MAX) ultima201 = estado;
    }
    expect(aceitas).toBe(BATIDAS_PENDENTES_MAX);
    expect(ultima201).toBe('agoraNao');
  });

  it('o "ao vivo" de 500 conexões olhando 1000 salas cabe numa manutenção curta', async () => {
    const s = servidorGrande(1000);
    const olhando = [];
    for (let i = 0; i < 500; i++) olhando.push(await olhar(s, `crianca${i}`, { pagina: i % 34 }));
    // muda a gente em muitas salas: quase todo mundo tem a página mexida
    for (const sala of s.salas.slice(0, 300)) sala.presentes.set('mais1', sala.presentes.get(sala.sala.dono));
    const t0 = performance.now();
    await s.andar(1500);
    const ms = performance.now() - t0;
    // (o relógio de 20 passos por segundo divide a linha com a manutenção)
    expect(ms, `${ms.toFixed(0)} ms`).toBeLessThan(250);
    expect(olhando.filter((c) => listas(c).length > 1).length).toBeGreaterThan(100);
  });
});
