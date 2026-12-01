import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  criarGerenciador,
  INDICE_BRASOES_MS,
  PORTA_VALIDA,
  portaDaSala,
  RESERVA_BRASAO_MS,
  type Canal,
} from '../src/salas';
import { armazemMemoria, type Armazem, type Sala } from '../src/armazem';
import { ESTILO_PADRAO } from '../../src/world/chunk';
import '../../src/temas/todos';
import { gerarCodigo } from '../../src/jogo/codigos';
import { VERSAO_REDE, type RespostaServidor } from '../../src/rede/protocolo';
import { brasaoDoIndice, brasaoValido, chaveDoBrasao, type Brasao } from '../../src/rede/brasao';

/**
 * Spec 041 (T01): a porta e o brasão de cada sala. O índice dos brasões em uso (montado na
 * subida e mantido em criar, devolver, trocar o código e na varredura), as salas de antes que
 * ganham os dois ao serem carregadas, e o brasão que nunca se repete enquanto houver um livre.
 * O relógio é o de mentira do gerenciador.
 */
function canal(ip = '1.2.3.4') {
  const recebidas: RespostaServidor[] = [];
  const c: Canal & { recebidas: RespostaServidor[] } = {
    ip,
    enviar: (t) => recebidas.push(JSON.parse(t) as RespostaServidor),
    fechar: () => undefined,
    recebidas,
  };
  return c;
}
const ident = (id: string) => ({ id, chave: `chave-secreta-de-${id}-123`, apelido: id, aparencia: {} });
const criarMundo = (tema = 'vila-neon') => ({
  nome: 'Mundo da família',
  semente: 1337,
  tema,
  modo: 'criativo' as const,
  versaoMundo: 2,
  estilo: ESTILO_PADRAO,
});

function servidor(armazem: Armazem = armazemMemoria(), sorteio: () => number = Math.random) {
  let t = 1_000_000;
  const g = criarGerenciador({ armazem, agora: () => t, sorteio, depuracao: true });
  // (como o servidor: a manutenção e o relógio próprio do saguão, os dois de 1 em 1 s)
  const avancar = async (ms: number) => {
    for (let i = 0; i < ms; i += 50) {
      t += 50;
      g.passo();
      if (i % 1000 === 0) {
        await g.manutencao();
        g.manterSaguao();
      }
    }
    await g.manutencao();
    g.manterSaguao();
  };
  return { g, armazem, avancar, andarRelogio: (ms: number) => (t += ms) };
}

/** Uma sala nova pelo "levar para a nuvem" de `quem` (cada criança com o seu endereço). */
let enderecos = 0;
const resumo = (c: string) => createHash('sha256').update(c).digest('hex');
async function criarSala(s: ReturnType<typeof servidor>, quem: string, tema = 'vila-neon') {
  const e = ++enderecos;
  const c = canal(`10.${(e >> 16) & 255}.${(e >> 8) & 255}.${e & 255}`);
  await s.g.receber(
    c,
    JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident(quem), criar: criarMundo(tema) }),
  );
  const bv = c.recebidas.find((m) => m.t === 'bemvindo') as Extract<RespostaServidor, { t: 'bemvindo' }>;
  expect(bv, `${quem} criou`).toBeTruthy();
  const sala = (await s.armazem.lerSala(bv.sala.codigo))!;
  return { c, bv, codigo: bv.sala.codigo, sala };
}

/** Uma sala de antes da 041 no armazém (sem porta nem brasão), com o mundo dela. */
let n = 0;
async function salaDeAntes(armazem: Armazem, extra: Partial<Sala> = {}) {
  const id = `mundo-antigo-${++n}`;
  // um código de verdade, que ainda não exista no armazém
  let semente = n * 7919;
  const sortear = () => ((semente = (semente * 16807) % 2147483647) - 1) / 2147483646;
  let codigo = gerarCodigo(sortear);
  while (await armazem.lerSala(codigo)) codigo = gerarCodigo(sortear);
  await armazem.gravarSala({
    codigo,
    mundoId: id,
    dono: 'ana',
    // a dona de verdade (spec 041: o código só abre para ela)
    chaveDono: resumo(ident('ana').chave),
    fechado: false,
    constroem: true,
    criadoEm: 0,
    acessadoEm: 0,
    ...extra,
  });
  await armazem.gravarMundo(id, {
    formato: 2,
    mundo: { ...criarMundo(), id, nome: 'Mundo de antes', tema: 'vila-neon' },
    hora: 0.3,
    extras: {},
  });
  return { id, codigo };
}

const chave = (b: Brasao | undefined) => (b ? chaveDoBrasao(b) : '');

describe('a porta e o brasão de cada sala (spec 041)', () => {
  it('a sala nova nasce com porta e brasão, e nenhum dos dois é o código, o id ou o nome do mundo', async () => {
    const s = servidor();
    const { sala, bv } = await criarSala(s, 'ana');
    expect(sala.porta).toMatch(PORTA_VALIDA);
    expect(brasaoValido(sala.brasao)).toBe(true);
    expect(sala.porta).not.toBe(sala.codigo);
    expect(sala.porta).not.toBe(sala.mundoId);
    expect(sala.porta).not.toContain('Mundo');
    // o estado da sala que vai para quem está nela não leva a porta; leva o brasão (a bandeirinha)
    expect(Object.keys(bv.sala).sort()).toEqual(['brasao', 'codigo', 'constroem', 'dono', 'fechado']);
    expect(bv.sala.brasao).toEqual(sala.brasao);
    expect(s.g.brasoesEmUso.get(sala.mundoId)).toBe(chave(sala.brasao));
  });

  it('com brasão livre, nunca se repete: 60 salas, 60 brasões e 60 portas diferentes', async () => {
    const s = servidor();
    const brasoes = new Set<string>();
    const portas = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const { sala } = await criarSala(s, `crianca${i}`);
      brasoes.add(chave(sala.brasao));
      portas.add(sala.porta!);
    }
    expect(brasoes.size).toBe(60);
    expect(portas.size).toBe(60);
  });

  it('na subida, a varredura monta o índice: a sala nova evita o brasão das que dormem no armazém', async () => {
    const armazem = armazemMemoria();
    // o sorteio sempre no primeiro livre: sem índice, a sala nova pegaria o brasão 0
    const antes = servidor(armazem, () => 0);
    const a = await criarSala(antes, 'ana');
    expect(chave(a.sala.brasao)).toBe(chaveDoBrasao(brasaoDoIndice(0)));
    // o servidor reinicia (a memória some; o armazém fica)
    const depois = servidor(armazem, () => 0);
    expect(depois.g.brasoesEmUso.size).toBe(0);
    await depois.g.varrerTemasQueSairam();
    expect(depois.g.brasoesEmUso.get(a.sala.mundoId)).toBe(chave(a.sala.brasao));
    const b = await criarSala(depois, 'bia');
    expect(chave(b.sala.brasao)).toBe(chaveDoBrasao(brasaoDoIndice(1)));
  });

  it('sem a varredura ter passado, o criar lê as salas antes de sortear', async () => {
    const armazem = armazemMemoria();
    const a = await criarSala(servidor(armazem, () => 0), 'ana');
    const depois = servidor(armazem, () => 0);
    const b = await criarSala(depois, 'bia');
    expect(chave(b.sala.brasao)).not.toBe(chave(a.sala.brasao));
  });

  it('a sala de antes ganha porta e um brasão livre ao ser carregada, gravados na gravação seguinte', async () => {
    const s = servidor(armazemMemoria(), () => 0);
    // uma sala com o brasão 0 já existe (dormindo) e outra de antes, sem nada
    const usada = await salaDeAntes(s.armazem, { brasao: brasaoDoIndice(0), porta: 'portaUsada01' });
    const velha = await salaDeAntes(s.armazem);
    expect((await s.armazem.lerSala(velha.codigo))!.porta).toBeUndefined();
    // a dona volta a ela (spec 041: o código é só dela)
    const b = canal('5.6.7.8');
    await s.g.receber(b, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('ana'), codigo: velha.codigo }));
    expect(b.recebidas[0]).toMatchObject({ t: 'bemvindo' });
    const ativa = s.g.ativas.get(velha.codigo)!;
    expect(ativa.sala.porta).toMatch(PORTA_VALIDA);
    // o brasão 0 é da outra sala (que dorme): esta pega o primeiro livre
    expect(chave(ativa.sala.brasao)).toBe(chaveDoBrasao(brasaoDoIndice(1)));
    // a gravação seguinte (a cada 5 s) leva os dois para o armazém
    await s.avancar(6000);
    const guardada = (await s.armazem.lerSala(velha.codigo))!;
    expect(guardada.porta).toBe(ativa.sala.porta);
    expect(guardada.brasao).toEqual(ativa.sala.brasao);
    // a outra continua como estava
    expect((await s.armazem.lerSala(usada.codigo))!.porta).toBe('portaUsada01');
  });

  it('a sala que dorme e acorda volta com a mesma porta e o mesmo brasão', async () => {
    const s = servidor();
    const { c, codigo, sala } = await criarSala(s, 'ana');
    s.g.caiu(c);
    // a queda passa da tolerância (30 s), a sala fica vazia e dorme (60 s)
    await s.avancar(100_000);
    expect(s.g.ativas.has(codigo)).toBe(false);
    const de_novo = canal('5.6.7.8');
    await s.g.receber(de_novo, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('ana'), codigo }));
    const acordada = s.g.ativas.get(codigo)!;
    expect(acordada.sala.porta).toBe(sala.porta);
    expect(acordada.sala.brasao).toEqual(sala.brasao);
    expect(s.g.brasoesEmUso.get(sala.mundoId)).toBe(chave(sala.brasao));
  });

  it('trocar o código não muda a porta nem o brasão', async () => {
    const s = servidor();
    const { c, codigo, sala } = await criarSala(s, 'ana');
    await s.g.receber(c, JSON.stringify({ t: 'dono', acao: 'trocarCodigo' }));
    const ativa = [...s.g.ativas.values()].find((a) => a.mundo.id === sala.mundoId)!;
    expect(ativa.sala.codigo).not.toBe(codigo);
    expect(ativa.sala.porta).toBe(sala.porta);
    expect(ativa.sala.brasao).toEqual(sala.brasao);
    const guardada = (await s.armazem.lerSala(ativa.sala.codigo))!;
    expect(guardada.porta).toBe(sala.porta);
    expect(guardada.brasao).toEqual(sala.brasao);
    expect(await s.armazem.lerSala(codigo)).toBeNull();
    expect(s.g.brasoesEmUso.get(sala.mundoId)).toBe(chave(sala.brasao));
    expect(s.g.brasoesEmUso.size).toBe(1);
  });

  it('devolver ao aparelho tira o brasão do índice e o reserva para o dono por 30 dias (M5)', async () => {
    const armazem = armazemMemoria();
    const s = servidor(armazem, () => 0);
    const a = await criarSala(s, 'ana');
    const b = await criarSala(s, 'bia');
    expect(chave(b.sala.brasao)).toBe(chaveDoBrasao(brasaoDoIndice(1)));
    await s.g.receber(a.c, JSON.stringify({ t: 'dono', acao: 'devolver' }));
    expect(a.c.recebidas.some((m) => m.t === 'devolvido')).toBe(true);
    expect(s.g.brasoesEmUso.has(a.sala.mundoId)).toBe(false);
    // a reserva fica gravada
    expect((await armazem.listarReservas()).map((r) => r.brasao)).toEqual([chave(a.sala.brasao)]);
    // outra criança não ganha o brasão, nem pedindo
    const c = await criarSala(s, 'caio');
    expect(chave(c.sala.brasao)).not.toBe(chave(a.sala.brasao));
    const estranho = await levarComBrasao(s, 'duda', a.sala.brasao);
    expect(chave(estranho.sala.brasao)).not.toBe(chave(a.sala.brasao));
    // depois de um reinício, a reserva continua valendo
    const depois = servidor(armazem, () => 0);
    expect(chave((await levarComBrasao(depois, 'eva', a.sala.brasao)).sala.brasao)).not.toBe(chave(a.sala.brasao));
    // a dona pede de volta e ganha (e a reserva sai)
    const volta = await levarComBrasao(depois, 'ana', a.sala.brasao);
    expect(chave(volta.sala.brasao)).toBe(chave(a.sala.brasao));
    expect(await armazem.listarReservas()).toEqual([]);
  });

  it('a reserva vence em 30 dias: depois, o brasão volta a ser de qualquer um (M5)', async () => {
    const armazem = armazemMemoria();
    const s = servidor(armazem, () => 0);
    const a = await criarSala(s, 'ana');
    await s.g.receber(a.c, JSON.stringify({ t: 'dono', acao: 'devolver' }));
    // um dia antes de vencer, ainda reservado
    s.andarRelogio(RESERVA_BRASAO_MS - 24 * 60 * 60_000);
    expect(chave((await levarComBrasao(s, 'bia', a.sala.brasao)).sala.brasao)).not.toBe(chave(a.sala.brasao));
    // vencida, outra criança ganha (o sorteio no primeiro livre, e também pedindo)
    s.andarRelogio(2 * 24 * 60 * 60_000);
    expect(chave((await levarComBrasao(s, 'caio', a.sala.brasao)).sala.brasao)).toBe(chave(a.sala.brasao));
  });

  it('a varredura tira do índice o brasão do mundo de tema que saiu', async () => {
    const s = servidor(armazemMemoria(), () => 0);
    const id = 'mundo-que-saiu';
    const codigo = gerarCodigo(() => 0.42);
    await s.armazem.gravarSala({
      codigo,
      mundoId: id,
      dono: 'ana',
      chaveDono: 'x',
      fechado: false,
      constroem: true,
      criadoEm: 0,
      acessadoEm: 0,
      porta: 'portaDoQueSa',
      brasao: brasaoDoIndice(0),
    });
    await s.armazem.gravarMundo(id, {
      formato: 2,
      mundo: { ...criarMundo(), id, tema: 'bruma-e-luz' },
      hora: 0.3,
      extras: {},
    });
    expect(await s.g.varrerTemasQueSairam()).toBe(1);
    expect(s.g.brasoesEmUso.has(id)).toBe(false);
    const nova = await criarSala(s, 'ana');
    expect(chave(nova.sala.brasao)).toBe(chaveDoBrasao(brasaoDoIndice(0)));
  });

  it('um brasão estragado no armazém é trocado por um livre; uma porta estragada, por uma nova', async () => {
    const s = servidor(armazemMemoria(), () => 0);
    const velha = await salaDeAntes(s.armazem, {
      porta: 'curta',
      brasao: { bicho: 'unicornio', cor: 'arco-iris', enfeite: 'coroa' } as unknown as Brasao,
    });
    const b = canal('5.6.7.8');
    await s.g.receber(b, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('ana'), codigo: velha.codigo }));
    const ativa = s.g.ativas.get(velha.codigo)!;
    expect(ativa.sala.porta).toMatch(PORTA_VALIDA);
    expect(brasaoValido(ativa.sala.brasao)).toBe(true);
    expect(chave(ativa.sala.brasao)).toBe(chaveDoBrasao(brasaoDoIndice(0)));
  });

  it('com os 512 em uso, a sala nova ainda ganha um brasão (repetido; a lista é que não mostra dois iguais)', async () => {
    const armazem = armazemMemoria();
    for (let i = 0; i < 512; i++) await salaDeAntes(armazem, { brasao: brasaoDoIndice(i), porta: `p${String(i).padStart(11, '0')}` });
    const s = servidor(armazem, () => 0.5);
    const { sala } = await criarSala(s, 'ana');
    expect(brasaoValido(sala.brasao)).toBe(true);
    expect(s.g.brasoesEmUso.size).toBe(513);
  });
});

/** Leva para a nuvem pedindo um brasão (o que o aparelho guardou). */
async function levarComBrasao(s: ReturnType<typeof servidor>, quem: string, brasao: unknown) {
  const c = canal(`11.0.0.${++enderecos & 255}`);
  await s.g.receber(
    c,
    JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident(quem), criar: { ...criarMundo(), brasao } }),
  );
  const bv = c.recebidas.find((m) => m.t === 'bemvindo') as Extract<RespostaServidor, { t: 'bemvindo' }>;
  return { c, bv, sala: (await s.armazem.lerSala(bv.sala.codigo))! };
}

describe('o brasão que vai e volta com o mundo do aparelho (spec 041)', () => {
  it('devolver manda o brasão do mundo ao dono; levado de novo, o mundo pede e ganha o mesmo', async () => {
    const s = servidor();
    const { c, sala } = await criarSala(s, 'ana');
    await s.g.receber(c, JSON.stringify({ t: 'dono', acao: 'devolver' }));
    const dev = c.recebidas.find((m) => m.t === 'devolvido') as Extract<RespostaServidor, { t: 'devolvido' }>;
    expect(dev.brasao).toEqual(sala.brasao);
    const volta = await levarComBrasao(s, 'ana', dev.brasao);
    expect(volta.sala.brasao).toEqual(sala.brasao);
    expect(volta.bv.sala.brasao).toEqual(sala.brasao);
  });

  it('o brasão pedido que outra sala pegou nesse meio tempo não vale: ganha um livre', async () => {
    const s = servidor(armazemMemoria(), () => 0);
    const outra = await criarSala(s, 'bia');
    const pedido = outra.sala.brasao!;
    const { sala } = await levarComBrasao(s, 'ana', pedido);
    expect(chave(sala.brasao)).not.toBe(chave(pedido));
    // e um pedido que não é brasão é ignorado
    const lixo = await levarComBrasao(s, 'caio', { bicho: 'unicornio', cor: 'arco-iris', enfeite: 'x' });
    expect(brasaoValido(lixo.sala.brasao)).toBe(true);
  });

  it('o dono que caiu ao devolver recebe o brasão junto quando volta', async () => {
    const s = servidor();
    const { c, codigo, sala } = await criarSala(s, 'ana');
    await s.g.receber(c, JSON.stringify({ t: 'dono', acao: 'devolver' }));
    const volta = canal();
    await s.g.receber(volta, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('ana'), codigo }));
    const dev = volta.recebidas.find((m) => m.t === 'devolvido') as Extract<RespostaServidor, { t: 'devolvido' }>;
    expect(dev.brasao).toEqual(sala.brasao);
  });
});

describe('a bandeirinha: o brasão no estado da sala acompanha o emprestado (spec 041)', () => {
  it('na lista com outro igual, o segundo mostra um emprestado e avisa quem está nele; o próprio volta depois', async () => {
    const armazem = armazemMemoria();
    const mesmo = brasaoDoIndice(5);
    const a = await salaDeAntes(armazem, { brasao: mesmo, porta: 'portaDaAna01', dono: 'ana', chaveDono: resumo('chave-secreta-de-ana-123') });
    const b = await salaDeAntes(armazem, { brasao: mesmo, porta: 'portaDoCaio1', dono: 'caio', chaveDono: resumo('chave-secreta-de-caio-123') });
    const s = servidor(armazem, () => 0);
    const ana = canal();
    await s.g.receber(ana, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('ana'), codigo: a.codigo }));
    await s.avancar(1000);
    const caio = canal();
    await s.g.receber(caio, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('caio'), codigo: b.codigo }));
    // o bem-vindo do caio pode ter saído antes de a lista emprestar: o "sala" seguinte acerta
    await s.avancar(1000);
    const estadosDoCaio = caio.recebidas.filter((m) => m.t === 'bemvindo' || m.t === 'sala') as {
      sala: { brasao?: Brasao };
    }[];
    const agora = estadosDoCaio.at(-1)!.sala.brasao!;
    expect(chave(agora)).not.toBe(chave(mesmo));
    // o da ana é o dela
    const daAna = (ana.recebidas.filter((m) => m.t === 'bemvindo' || m.t === 'sala') as { sala: { brasao?: Brasao } }[]).at(-1)!;
    expect(daAna.sala.brasao).toEqual(mesmo);
    // a ana cai: o mundo dela sai da lista, e a bandeirinha do caio volta ao próprio
    s.g.caiu(ana);
    await s.avancar(1000);
    const depois = (caio.recebidas.filter((m) => m.t === 'sala') as { sala: { brasao?: Brasao } }[]).at(-1)!;
    expect(depois.sala.brasao).toEqual(mesmo);
    // sem nada mudar, não chega outro "sala"
    const n = caio.recebidas.filter((m) => m.t === 'sala').length;
    await s.avancar(3000);
    expect(caio.recebidas.filter((m) => m.t === 'sala').length).toBe(n);
  });
});

describe('os consertos da revisão nos índices (spec 041)', () => {
  it('B6: a porta é derivada do mundo e do dono: a mesma ao recarregar e em outro servidor', async () => {
    const armazem = armazemMemoria();
    const s = servidor(armazem);
    const { sala } = await criarSala(s, 'ana');
    expect(sala.porta).toBe(portaDaSala(sala));
    expect(sala.porta).toMatch(PORTA_VALIDA);
    // uma sala gravada sem porta (por um servidor de antes) ganha a mesma porta
    const semPorta = { ...sala, porta: undefined };
    await armazem.gravarSala(semPorta);
    const outro = servidor(armazem);
    const b = canal();
    await outro.g.receber(b, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('ana'), codigo: sala.codigo }));
    expect(outro.g.ativas.get(sala.codigo)!.sala.porta).toBe(sala.porta);
  });

  it('M6: a sala esquecida (sem acesso há mais de 30 dias) não segura o brasão', async () => {
    const armazem = armazemMemoria();
    // o relógio de mentira começa em 1 000 000: "mais de 30 dias" antes é negativo
    await salaDeAntes(armazem, { brasao: brasaoDoIndice(0), acessadoEm: 1_000_000 - INDICE_BRASOES_MS - 1 });
    await salaDeAntes(armazem, { brasao: brasaoDoIndice(1), acessadoEm: 1_000_000 - 1000 });
    const s = servidor(armazem, () => 0);
    await s.g.varrerTemasQueSairam();
    const { sala } = await criarSala(s, 'ana');
    expect(chave(sala.brasao)).toBe(chaveDoBrasao(brasaoDoIndice(0)));
  });

  it('B7: uma leitura de salas velha (de antes do devolver) não põe o brasão de volta no índice', async () => {
    const armazem = armazemMemoria();
    const s = servidor(armazem, () => 0);
    const a = await criarSala(s, 'ana');
    const velha = await armazem.listarSalas();
    await s.g.receber(a.c, JSON.stringify({ t: 'dono', acao: 'devolver' }));
    // a varredura lê a lista velha (a sala da ana ainda nela)
    armazem.listarSalas = async () => velha;
    await s.g.varrerTemasQueSairam();
    expect(s.g.brasoesEmUso.has(a.sala.mundoId)).toBe(false);
  });

  it('B1: o brasão que a lista mostra emprestado não vai para um mundo novo como próprio', async () => {
    const armazem = armazemMemoria();
    const mesmo = brasaoDoIndice(5);
    const a = await salaDeAntes(armazem, { brasao: mesmo, dono: 'ana', chaveDono: resumo('chave-secreta-de-ana-123') });
    const b = await salaDeAntes(armazem, { brasao: mesmo, dono: 'caio', chaveDono: resumo('chave-secreta-de-caio-123') });
    // o sorteio sempre no primeiro livre (o 0, depois o 1...)
    const s = servidor(armazem, () => 0);
    const caio = canal();
    for (const [quem, codigo, c] of [['ana', a.codigo, canal()], ['caio', b.codigo, caio]] as const)
      await s.g.receber(c, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident(quem), codigo }));
    await s.avancar(1000);
    // o caio mostra um emprestado (o primeiro livre: o 0)
    const doCaio = (caio.recebidas.filter((m) => m.t === 'sala' || m.t === 'bemvindo') as { sala: { brasao?: Brasao } }[]).at(-1)!;
    expect(chave(doCaio.sala.brasao)).toBe(chaveDoBrasao(brasaoDoIndice(0)));
    // um mundo novo não ganha como próprio o 0 que a lista mostra emprestado
    const { sala } = await criarSala(s, 'duda');
    expect(chave(sala.brasao)).not.toBe(chaveDoBrasao(brasaoDoIndice(0)));
    expect(chave(sala.brasao)).not.toBe(chave(mesmo));
  });
});
