import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  BATIDAS_PENDENTES_MAX,
  BLOQUEIO_DO_X,
  criarGerenciador,
  PRAZO_CONVITE,
  type Canal,
} from '../src/salas';
import { armazemMemoria, type Armazem } from '../src/armazem';
import { ESTILO_PADRAO, alturaTerreno } from '../../src/world/chunk';
import type { Quadro } from '../../src/nucleo/protocolo';
import { nomeSugerido } from '../../src/jogo/apelido';
import { normalizarAparencia, rotuloDoModelo } from '../../src/personagem/aparencia';
import '../../src/temas/todos';
import { gerarCodigo } from '../../src/jogo/codigos';
import {
  CHAVES_MUNDO_ABERTO,
  MAX_JOGADORES,
  VERSAO_REDE,
  type MundoAberto,
  type RespostaServidor,
} from '../../src/rede/protocolo';
import { brasaoDoIndice, chaveDoBrasao, type Brasao } from '../../src/rede/brasao';
import { convidarEEntrar } from './ajudaPorta';

/**
 * Spec 041 (T02): o saguão do "Brincar junto". O `olhar` recebe a lista dos mundos abertos (só
 * as salas na memória, com o dono nela), ela volta a chegar quando muda (até 1 por segundo), cada
 * item tem só as chaves permitidas, o brasão nunca se repete na lista e o mundo da própria
 * criança não aparece. Relógio de mentira.
 */
let enderecos = 0;
function canal(ip?: string) {
  const e = ++enderecos;
  const recebidas: RespostaServidor[] = [];
  let fechado = false;
  const c: Canal & { recebidas: RespostaServidor[]; fechado: () => boolean } = {
    ip: ip ?? `10.${(e >> 16) & 255}.${(e >> 8) & 255}.${e & 255}`,
    enviar: (t) => recebidas.push(JSON.parse(t) as RespostaServidor),
    fechar: () => {
      fechado = true;
    },
    recebidas,
    fechado: () => fechado,
  };
  return c;
}
const ident = (id: string, apelido = id) => ({
  id,
  chave: `chave-secreta-de-${id}-123`,
  apelido,
  aparencia: { nome: `NOME_DE_${id.toUpperCase()}` },
});
const resumo = (chave: string) => createHash('sha256').update(chave).digest('hex');
const criarMundo = (nome = 'Mundo da família', tema = 'vila-neon') => ({
  nome,
  semente: 1337,
  tema,
  modo: 'criativo' as const,
  versaoMundo: 2,
  estilo: ESTILO_PADRAO,
});

function servidor(
  armazem: Armazem = armazemMemoria(),
  sorteio: () => number = Math.random,
  depuracao = true,
) {
  let t = 1_000_000;
  const g = criarGerenciador({ armazem, agora: () => t, sorteio, depuracao });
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
  return { g, armazem, avancar, tempo: () => t, andarRelogio: (ms: number) => (t += ms) };
}
type Servidor = ReturnType<typeof servidor>;

async function criarSala(s: Servidor, quem: string, op: { apelido?: string; nome?: string; tema?: string } = {}) {
  const c = canal();
  await s.g.receber(
    c,
    JSON.stringify({
      t: 'entrar',
      versao: VERSAO_REDE,
      jogador: ident(quem, op.apelido),
      criar: criarMundo(op.nome, op.tema),
    }),
  );
  const bv = c.recebidas.find((m) => m.t === 'bemvindo') as Extract<RespostaServidor, { t: 'bemvindo' }>;
  expect(bv, `${quem} criou`).toBeTruthy();
  return { c, bv, codigo: bv.sala.codigo, ativa: s.g.ativas.get(bv.sala.codigo)! };
}

/** O dono volta ao mundo dele pelo código (spec 041, M2: o código é só do dono). */
async function donoPeloCodigo(s: Servidor, quem: string, codigo: string) {
  const c = canal();
  await s.g.receber(c, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident(quem), codigo }));
  expect(c.recebidas[0], `${quem} entrou`).toMatchObject({ t: 'bemvindo' });
  return c;
}

/**
 * A visita entra pela porta (spec 041, M2): olhar, bater, o verde do dono (na conexão `dono`)
 * e o entrar { porta }.
 */
async function convidarEEntrarNa(s: Servidor, dono: ReturnType<typeof canal>, codigo: string, quem: string) {
  const c = canal();
  await convidarEEntrar(s.g, { dono, codigo, jogador: ident(quem), canal: c, avancar: s.avancar });
  expect(c.recebidas[0], `${quem} entrou`).toMatchObject({ t: 'bemvindo' });
  return c;
}

async function olhar(s: Servidor, quem: string, c = canal()) {
  await s.g.receber(c, JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: ident(quem) }));
  return c;
}
const listas = (c: ReturnType<typeof canal>) =>
  c.recebidas.filter((m) => m.t === 'lista') as Extract<RespostaServidor, { t: 'lista' }>[];
const ultima = (c: ReturnType<typeof canal>): MundoAberto[] => listas(c).at(-1)?.mundos ?? [];
const brasaoDe = (m: MundoAberto) => chaveDoBrasao({ bicho: m.bicho, cor: m.cor, enfeite: m.enfeite });

/** Uma sala guardada (de outro dono) com um brasão escolhido, para o dono abrir pelo código. */
let n = 0;
async function salaGuardada(armazem: Armazem, dono: string, brasao: Brasao, tema = 'vila-neon') {
  const id = `mundo-guardado-${++n}`;
  let semente = n * 104729;
  const sortear = () => ((semente = (semente * 16807) % 2147483647) - 1) / 2147483646;
  let codigo = gerarCodigo(sortear);
  while (await armazem.lerSala(codigo)) codigo = gerarCodigo(sortear);
  await armazem.gravarSala({
    codigo,
    mundoId: id,
    dono,
    chaveDono: resumo(ident(dono).chave),
    fechado: false,
    constroem: true,
    criadoEm: 0,
    acessadoEm: 0,
    porta: `porta${String(n).padStart(7, '0')}`,
    brasao,
  });
  await armazem.gravarMundo(id, {
    formato: 2,
    mundo: { ...criarMundo(), id, nome: 'Mundo guardado', tema },
    hora: 0.3,
    extras: {},
  });
  return codigo;
}

describe('o saguão do "Brincar junto" (spec 041)', () => {
  it('olhar recebe a lista com o mundo aberto, só com as chaves permitidas', async () => {
    const s = servidor();
    const { ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    expect(listas(bia)).toHaveLength(1);
    const [item] = ultima(bia);
    expect(Object.keys(item).sort()).toEqual([...CHAVES_MUNDO_ABERTO].sort());
    expect(item).toEqual({
      porta: ativa.sala.porta,
      bicho: ativa.sala.brasao!.bicho,
      cor: ativa.sala.brasao!.cor,
      enfeite: ativa.sala.brasao!.enfeite,
      tema: 'vila-neon',
      gente: 1,
    });
    // quem só olha não conta como jogador (o servidor.yml espera por eles)
    expect(s.g.resumo.jogadores).toBe(1);
    expect(s.g.noSaguao).toBe(1);
  });

  it('privacidade: nada do dono, de quem está lá, do código nem do id do mundo chega a quem olha', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana', { apelido: 'ANA_MARCA', nome: 'CASA_MARCA' });
    await convidarEEntrarNa(s, ana, codigo, 'caio');
    const bia = await olhar(s, 'bia');
    await s.avancar(3000);
    const tudo = JSON.stringify(bia.recebidas);
    expect(listas(bia).length).toBeGreaterThan(0);
    for (const segredo of [
      'ANA_MARCA',
      'CASA_MARCA',
      'NOME_DE_ANA',
      'NOME_DE_CAIO',
      'chave-secreta',
      '"ana"',
      '"caio"',
      codigo,
      ativa.mundo.id,
    ])
      expect(tudo, segredo).not.toContain(segredo);
    for (const m of ultima(bia)) expect(Object.keys(m).sort()).toEqual([...CHAVES_MUNDO_ABERTO].sort());
  });

  it('só com o dono jogando: ele cai ou sai e o mundo some na hora (com visitas dentro); ele volta e o mundo reaparece', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    await convidarEEntrarNa(s, ana, codigo, 'caio');
    const bia = await olhar(s, 'bia');
    expect(ultima(bia).map((m) => m.porta)).toEqual([ativa.sala.porta]);
    // o dono cai: na manutenção seguinte (até 1 s) o mundo some, mesmo com o caio lá dentro
    s.g.caiu(ana);
    await s.avancar(1000);
    expect(ultima(bia)).toEqual([]);
    // o dono volta: o mundo reaparece
    const anaDeNovo = await donoPeloCodigo(s, 'ana', codigo);
    await s.avancar(1000);
    expect(ultima(bia).map((m) => m.porta)).toEqual([ativa.sala.porta]);
    // o dono sai de vez (passa da tolerância da queda) e o caio continua: o mundo não volta
    s.g.caiu(anaDeNovo);
    await s.avancar(40_000);
    expect(s.g.ativas.get(codigo)!.presentes.has('ana')).toBe(false);
    expect(s.g.ativas.get(codigo)!.presentes.has('caio')).toBe(true);
    expect(ultima(bia)).toEqual([]);
    // um mundo vazio (sem ninguém, nem o dono) também não aparece
    const vazio = await criarSala(s, 'duda');
    s.g.caiu(vazio.c);
    await s.avancar(1000);
    expect(ultima(bia).map((m) => m.porta)).not.toContain(vazio.ativa.sala.porta);
  });

  it('o mundo da própria criança nunca aparece para ela', async () => {
    const s = servidor();
    await criarSala(s, 'ana');
    await criarSala(s, 'caio');
    const anaOlhando = await olhar(s, 'ana');
    expect(ultima(anaOlhando)).toHaveLength(1);
    const bia = await olhar(s, 'bia');
    expect(ultima(bia)).toHaveLength(2);
  });

  it('a lista chega de novo quando muda, no máximo uma vez por segundo', async () => {
    const s = servidor();
    const bia = await olhar(s, 'bia');
    expect(ultima(bia)).toEqual([]);
    await criarSala(s, 'ana');
    // ainda não: a lista muda na manutenção
    expect(listas(bia)).toHaveLength(1);
    await s.avancar(1000);
    expect(listas(bia)).toHaveLength(2);
    expect(ultima(bia)).toHaveLength(1);
    // nada mudou: não chega de novo
    await s.avancar(3000);
    expect(listas(bia)).toHaveLength(2);
    // duas mudanças no mesmo segundo chegam juntas, uma vez só
    await criarSala(s, 'caio');
    await criarSala(s, 'duda');
    await s.avancar(1000);
    expect(listas(bia)).toHaveLength(3);
    expect(ultima(bia)).toHaveLength(3);
  });

  it('a gente que entra muda a contagem; os de menos gente vêm primeiro', async () => {
    const s = servidor();
    const a = await criarSala(s, 'ana');
    const c = await criarSala(s, 'caio');
    await convidarEEntrarNa(s, a.c, a.codigo, 'gil');
    const bia = await olhar(s, 'bia');
    expect(ultima(bia).map((m) => [m.porta, m.gente])).toEqual([
      [c.ativa.sala.porta, 1],
      [a.ativa.sala.porta, 2],
    ]);
  });

  it('fechado, dono caído, tema estranho e sala que dorme saem da lista; o lotado fica, no fim da página', async () => {
    const s = servidor();
    const fechada = await criarSala(s, 'ana');
    const cheia = await criarSala(s, 'caio');
    const caida = await criarSala(s, 'duda');
    // o criar já recusa tema que não é do jogo; um guardado assim (de antes) não vai para a lista
    const codigoEstranho = await salaGuardada(s.armazem, 'eva', brasaoDoIndice(77), 'ANA_MARCA');
    const eva = canal();
    await s.g.receber(eva, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('eva'), codigo: codigoEstranho }));
    expect(eva.recebidas[0], 'a sala de tema estranho abre').toMatchObject({ t: 'bemvindo' });
    const fica = await criarSala(s, 'fabio');
    const bia = await olhar(s, 'bia');
    expect(ultima(bia)).toHaveLength(4);
    expect(JSON.stringify(bia.recebidas)).not.toContain('ANA_MARCA');
    expect(ultima(bia).map((m) => m.porta)).not.toContain(s.g.ativas.get(codigoEstranho)!.sala.porta);
    await s.g.receber(fechada.c, JSON.stringify({ t: 'dono', acao: 'fechar', fechado: true }));
    for (let i = 1; i < MAX_JOGADORES; i++) await convidarEEntrarNa(s, cheia.c, cheia.codigo, `amigo${i}`);
    const cartoesDosAmigos = batidasDe(cheia.c).length;
    s.g.caiu(caida.c);
    await s.avancar(1000);
    // o lotado (8 de 8) continua na lista (dono, 1 dez), no fim da página, com o `gente` cheio
    expect(ultima(bia).map((m) => [m.porta, m.gente])).toEqual([
      [fica.ativa.sala.porta, 1],
      [cheia.ativa.sala.porta, MAX_JOGADORES],
    ]);
    // bater no lotado: "agora não" na hora, sem cartão e sem bloqueio
    await bater(s, bia, cheia.ativa.sala.porta!);
    expect(portas(bia).map((p) => p.estado)).toEqual(['agoraNao']);
    expect(batidasDe(cheia.c)).toHaveLength(cartoesDosAmigos);
    // a sala que fica vazia dorme e sai da memória: a lista não lê o armazém
    s.g.caiu(fica.c);
    await s.avancar(100_000);
    expect(s.g.ativas.has(fica.codigo)).toBe(false);
    expect(ultima(bia).map((m) => m.porta)).toEqual([cheia.ativa.sala.porta]);
    // abre vaga: o cartão volta ao normal, ao vivo, e a porta atende
    await s.g.receber(cheia.c, JSON.stringify({ t: 'dono', acao: 'expulsar', id: 'amigo1' }));
    await s.avancar(1000);
    expect(ultima(bia)[0].gente).toBe(MAX_JOGADORES - 1);
    await bater(s, bia, cheia.ativa.sala.porta!);
    expect(portas(bia).map((p) => p.estado)).toEqual(['agoraNao', 'esperando']);
  });

  it('dois mundos com o mesmo brasão nunca aparecem iguais; o próprio volta quando o outro sai', async () => {
    const armazem = armazemMemoria();
    const mesmo = brasaoDoIndice(5);
    const codigoAna = await salaGuardada(armazem, 'ana', mesmo);
    const codigoCaio = await salaGuardada(armazem, 'caio', mesmo);
    const s = servidor(armazem, () => 0);
    const ana = await donoPeloCodigo(s, 'ana', codigoAna);
    await donoPeloCodigo(s, 'caio', codigoCaio);
    const bia = await olhar(s, 'bia');
    const [primeiro, segundo] = ultima(bia);
    expect(brasaoDe(primeiro)).toBe(chaveDoBrasao(mesmo));
    expect(brasaoDe(segundo)).not.toBe(chaveDoBrasao(mesmo));
    // na lista de cada um, também diferentes; e o brasão guardado do caio não muda
    expect(s.g.ativas.get(codigoCaio)!.sala.brasao).toEqual(mesmo);
    // a ana sai da lista (o dono caiu): o caio volta ao dele
    s.g.caiu(ana);
    await s.avancar(1000);
    expect(ultima(bia).map(brasaoDe)).toEqual([chaveDoBrasao(mesmo)]);
  });

  it('o brasão emprestado fica o mesmo enquanto o mundo está na lista', async () => {
    const armazem = armazemMemoria();
    const mesmo = brasaoDoIndice(9);
    const s = servidor(armazem, Math.random);
    await donoPeloCodigo(s, 'ana', await salaGuardada(armazem, 'ana', mesmo));
    await donoPeloCodigo(s, 'caio', await salaGuardada(armazem, 'caio', mesmo));
    const bia = await olhar(s, 'bia');
    const antes = ultima(bia).map(brasaoDe);
    await criarSala(s, 'duda');
    await s.avancar(3000);
    expect(ultima(bia).slice(0, 2).map(brasaoDe)).toEqual(antes);
    expect(new Set(ultima(bia).map(brasaoDe)).size).toBe(3);
  });

  it('versão errada e identidade estranha: recusado e fechado', async () => {
    const s = servidor();
    const a = canal();
    await s.g.receber(a, JSON.stringify({ t: 'olhar', versao: VERSAO_REDE - 1, jogador: ident('bia') }));
    expect(a.recebidas).toEqual([{ t: 'recusado', motivo: 'versao' }]);
    expect(a.fechado()).toBe(true);
    const b = canal();
    await s.g.receber(b, JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: { id: 'a/b', chave: 'x' } }));
    expect(b.recebidas).toEqual([{ t: 'recusado', motivo: 'identidade' }]);
    expect(s.g.noSaguao).toBe(0);
  });

  it('limites: 6 conexões de saguão por endereço e o olhar contando como as prévias (60 em 10 min)', async () => {
    const s = servidor();
    const doMesmo = [];
    for (let i = 0; i < 6; i++) doMesmo.push(await olhar(s, `bia${i}`, canal('9.9.9.9')));
    const setima = await olhar(s, 'bia6', canal('9.9.9.9'));
    expect(setima.recebidas).toEqual([{ t: 'recusado', motivo: 'limite' }]);
    // olhar de novo na mesma conexão não conta outra vez: só manda a lista
    await olhar(s, 'bia0', doMesmo[0]);
    expect(listas(doMesmo[0])).toHaveLength(2);
    // as prévias: 60 olhares do mesmo endereço em 10 min (cada um fecha antes do próximo)
    for (let i = 0; i < 54; i++) {
      const c = await olhar(s, `gil${i}`, canal('8.8.8.8'));
      expect(c.recebidas[0]?.t, `olhar ${i}`).toBe('lista');
      s.g.caiu(c);
    }
    for (const c of doMesmo) s.g.caiu(c);
    const c55 = await olhar(s, 'gil55', canal('8.8.8.8'));
    expect(c55.recebidas[0]?.t).toBe('lista');
    s.g.caiu(c55);
    // 6 de 9.9.9.9 não contam aqui; 55 de 8.8.8.8: mais 5 cabem, o 61º não
    for (let i = 0; i < 5; i++) {
      const c = await olhar(s, `hum${i}`, canal('8.8.8.8'));
      expect(c.recebidas[0]?.t).toBe('lista');
      s.g.caiu(c);
    }
    const demais = await olhar(s, 'lia', canal('8.8.8.8'));
    expect(demais.recebidas).toEqual([{ t: 'recusado', motivo: 'limite' }]);
    // 10 min depois, volta
    await s.avancar(10 * 60_000 + 1000);
    const depois = await olhar(s, 'lia', canal('8.8.8.8'));
    expect(depois.recebidas[0]?.t).toBe('lista');
  });

  it('o saguão fecha depois de 10 min só olhando; entrar e cair tiram a conexão dele', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    const caio = await olhar(s, 'caio');
    const duda = await olhar(s, 'duda');
    expect(s.g.noSaguao).toBe(3);
    // o caio bate, a ana abre, e ele entra pela porta na mesma conexão
    await bater(s, caio, ativa.sala.porta);
    await responder(s, ana, batidasDe(ana)[0].id, true);
    await s.g.receber(
      caio,
      JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('caio'), porta: ativa.sala.porta }),
    );
    expect(caio.recebidas.at(-1)).toMatchObject({ t: 'bemvindo' });
    s.g.caiu(duda);
    expect(s.g.noSaguao).toBe(1);
    await s.avancar(10 * 60_000 + 2000);
    expect(bia.fechado()).toBe(true);
    expect(s.g.noSaguao).toBe(0);
    // quem entrou recebe o jogo, não a lista
    const depoisDeEntrar = caio.recebidas.slice(caio.recebidas.findIndex((m) => m.t === 'bemvindo'));
    expect(depoisDeEntrar.some((m) => m.t === 'lista')).toBe(false);
  });
});

const portas = (c: ReturnType<typeof canal>) =>
  c.recebidas.filter((m) => m.t === 'porta') as Extract<RespostaServidor, { t: 'porta' }>[];
const batidasDe = (c: ReturnType<typeof canal>) =>
  c.recebidas.filter((m) => m.t === 'batida') as Extract<RespostaServidor, { t: 'batida' }>[];
const saidas = (c: ReturnType<typeof canal>) =>
  c.recebidas.filter((m) => m.t === 'batidaSaiu') as Extract<RespostaServidor, { t: 'batidaSaiu' }>[];
const bater = (s: Servidor, c: ReturnType<typeof canal>, porta: unknown) =>
  s.g.receber(c, JSON.stringify({ t: 'bater', porta }));

describe('o apelido filtrado no servidor (spec 041, A1)', () => {
  it('o cartão mostra o apelido sem números nem palavra proibida; vazio, vai o sugerido do tema', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const bater1 = canal();
    await s.g.receber(
      bater1,
      JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: { ...ident('bia'), apelido: 'Bia zaaap 11 99999 8888' } }),
    );
    await s.g.receber(bater1, JSON.stringify({ t: 'bater', porta: ativa.sala.porta }));
    expect(batidasDe(ana)[0].apelido).toBe('Bia');
    // um cliente forjado com só palavra proibida e número: vira o sugerido do boneco e do tema
    await responder(s, ana, batidasDe(ana)[0].id, false);
    await s.avancar(4000);
    const bater2 = canal();
    await s.g.receber(
      bater2,
      JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: { ...ident('caio'), apelido: 'porra 119999' } }),
    );
    await s.g.receber(bater2, JSON.stringify({ t: 'bater', porta: ativa.sala.porta }));
    const cartao = batidasDe(ana).at(-1)!;
    expect(cartao.apelido).toBe(nomeSugerido(rotuloDoModelo(normalizarAparencia({})), 'vila-neon'));
    expect(JSON.stringify(ana.recebidas)).not.toMatch(/porra|99999|zaaap/i);
  });

  it('entrar também filtra o apelido, e o nome do boneco que viaja', async () => {
    const s = servidor();
    const { c: ana, codigo } = await criarSala(s, 'ana');
    await convidarEEntrar(s.g, {
      dono: ana,
      codigo,
      jogador: { ...ident('caio'), apelido: 'Caio insta 1199', aparencia: { nome: 'zap 11999 Leo' } },
      canal: canal(),
      avancar: s.avancar,
    });
    const perfil = s.g.ativas.get(codigo)!.nucleo.estado.jogadores.get('caio')!.perfil;
    expect(perfil.apelido).toBe('Caio');
    expect((perfil.aparencia as { nome?: string }).nome).toBe('Leo');
  });
});

describe('bater na porta (spec 041, T02)', () => {
  it('quem bate espera; o dono recebe o apelido e o boneco, sem o nome do personagem nem ids', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana', { apelido: 'ANA_MARCA', nome: 'CASA_MARCA' });
    const bia = canal();
    await s.g.receber(
      bia,
      JSON.stringify({
        t: 'olhar',
        versao: VERSAO_REDE,
        jogador: { ...ident('bia', 'Bia da Vila'), aparencia: { nome: 'NOME_DE_BIA', modelo: 1 } },
      }),
    );
    await bater(s, bia, ativa.sala.porta);
    expect(portas(bia)).toEqual([{ t: 'porta', estado: 'esperando', porta: ativa.sala.porta }]);
    const [b] = batidasDe(ana);
    expect(Object.keys(b).sort()).toEqual(['aparencia', 'apelido', 'id', 't']);
    expect(b.apelido).toBe('Bia da Vila');
    expect(b.aparencia.nome).toBeUndefined();
    const doCartao = JSON.stringify(b);
    for (const segredo of ['NOME_DE_BIA', 'chave-secreta', '"bia"', codigo]) expect(doCartao, segredo).not.toContain(segredo);
    expect(b.id).not.toBe('bia');
    // e quem bateu continua sem saber nada de quem está lá dentro
    const daVisita = JSON.stringify(bia.recebidas);
    for (const segredo of ['ANA_MARCA', 'CASA_MARCA', 'NOME_DE_ANA', '"ana"', codigo, ativa.mundo.id])
      expect(daVisita, segredo).not.toContain(segredo);
  });

  it('porta que não está na lista, mal formada, o próprio mundo ou quem foi expulso: "agora não", sem cartão', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, 'portaQueNaoE');
    await bater(s, bia, { porta: ativa.sala.porta });
    // o próprio mundo (ele não está na lista dela, mas a porta pode ter vazado)
    const anaOlhando = await olhar(s, 'ana');
    await bater(s, anaOlhando, ativa.sala.porta);
    expect(portas(bia).map((p) => p.estado)).toEqual(['agoraNao', 'agoraNao']);
    expect(portas(anaOlhando).map((p) => p.estado)).toEqual(['agoraNao']);
    // a caio foi expulsa: bate e ouve "agora não" na hora, sem o dono ver o cartão
    const caioNoMundo = await convidarEEntrarNa(s, ana, codigo, 'caio');
    const cartoesAntes = batidasDe(ana).length;
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'expulsar', id: 'caio' }));
    expect(caioNoMundo.recebidas.some((m) => m.t === 'expulso')).toBe(true);
    const caio = await olhar(s, 'caio');
    await bater(s, caio, ativa.sala.porta);
    await s.avancar(4000);
    expect(portas(caio).map((p) => p.estado)).toEqual(['agoraNao']);
    expect(batidasDe(ana)).toHaveLength(cartoesAntes);
  });

  it('sem olhar antes, bater não faz nada; uma batida por vez em cada conexão', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const solta = canal();
    await bater(s, solta, ativa.sala.porta);
    expect(solta.recebidas).toEqual([]);
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    await bater(s, bia, ativa.sala.porta);
    expect(portas(bia)).toHaveLength(1);
    expect(batidasDe(ana)).toHaveLength(1);
  });

  it('quem bateu cai e não volta em 10 s, ou entra numa sala: a batida sai e o cartão do dono some', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const outra = await criarSala(s, 'duda');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    s.g.caiu(bia);
    // ainda não: ela tem 10 s para voltar
    await s.avancar(9000);
    expect(saidas(ana)).toEqual([]);
    await s.avancar(2000);
    expect(saidas(ana).map((m) => m.id)).toEqual([batidasDe(ana)[0].id]);
    const caio = await olhar(s, 'caio');
    await bater(s, caio, ativa.sala.porta);
    // o cartão dele chega 3 s depois do anterior
    await s.avancar(4000);
    expect(batidasDe(ana)).toHaveLength(2);
    await s.g.receber(caio, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('caio'), codigo: outra.codigo }));
    // entrar numa sala tira a batida na hora
    expect(saidas(ana).map((m) => m.id)).toEqual(batidasDe(ana).map((m) => m.id));
    expect(s.g.noSaguao).toBe(0);
  });

  it('o dono fecha o mundo, sai dele ou o devolve: "agora não" para quem espera, e o cartão some', async () => {
    const s = servidor();
    const fecha = await criarSala(s, 'ana');
    const sai = await criarSala(s, 'caio');
    const devolve = await criarSala(s, 'duda');
    const visitas = [];
    for (const [i, alvo] of [fecha, sai, devolve].entries()) {
      const v = await olhar(s, `visita${i}`);
      await bater(s, v, alvo.ativa.sala.porta);
      expect(portas(v).map((p) => p.estado)).toEqual(['esperando']);
      visitas.push(v);
    }
    // uma segunda batida no mundo do caio, na fila (o cartão dela nunca aparece com ele fora):
    // o "agora não" dela é por ele ter saído, não pelos 30 s do cartão (B15 da revisão)
    const atras = await olhar(s, 'atras');
    await bater(s, atras, sai.ativa.sala.porta);
    expect(estados(atras)).toEqual(['esperando']);
    await s.g.receber(fecha.c, JSON.stringify({ t: 'dono', acao: 'fechar', fechado: true }));
    await s.g.receber(devolve.c, JSON.stringify({ t: 'dono', acao: 'devolver' }));
    // o caio sai do mundo de vez (a queda passa da tolerância)
    s.g.caiu(sai.c);
    await s.avancar(1000);
    expect(portas(visitas[0]).map((p) => p.estado)).toEqual(['esperando', 'agoraNao']);
    expect(portas(visitas[2]).map((p) => p.estado)).toEqual(['esperando', 'agoraNao']);
    expect(saidas(fecha.c)).toHaveLength(1);
    // com o dono só caído, as batidas continuam
    expect(portas(visitas[1]).map((p) => p.estado)).toEqual(['esperando']);
    await s.avancar(20_000);
    expect(estados(atras)).toEqual(['esperando']);
    // aos 40 s ele já saiu de vez (30 s de tolerância): a de trás ouve "agora não" bem antes
    // dos 60 s de espera, e sem cartão aberto
    await s.avancar(20_000);
    expect(portas(visitas[1]).map((p) => p.estado)).toEqual(['esperando', 'agoraNao']);
    expect(estados(atras)).toEqual(['esperando', 'agoraNao']);
  });
});

const estados = (c: ReturnType<typeof canal>) => portas(c).map((p) => p.estado);

describe('o relógio próprio do saguão (spec 041, M1 da revisão)', () => {
  it('com o Storage lento (gravar a sala esperando), o próximo cartão chega aos 3 s mesmo assim', async () => {
    const armazem = armazemMemoria();
    let lento = false;
    const presos: (() => void)[] = [];
    const gravarSala = armazem.gravarSala.bind(armazem);
    armazem.gravarSala = async (sala) => {
      if (lento) await new Promise<void>((r) => presos.push(r));
      return gravarSala(sala);
    };
    const s = servidor(armazem);
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    const bia = await olhar(s, 'bia');
    const caio = await olhar(s, 'caio');
    await bater(s, bia, porta);
    await bater(s, caio, porta);
    // o Storage fica lento: a volta da manutenção (a gravação de 5 s da sala) não termina
    lento = true;
    s.andarRelogio(6000);
    let terminou = false;
    const volta = s.g.manutencao().then(() => (terminou = true));
    await new Promise((r) => setTimeout(r, 0));
    expect(presos.length, 'a manutenção ficou presa no Storage').toBeGreaterThan(0);
    await responder(s, ana, batidasDe(ana)[0].id, false);
    // o relógio do saguão segue sozinho: aos 2 s ainda não, aos 3 s o cartão do caio
    for (let i = 0; i < 2; i++) {
      s.andarRelogio(1000);
      s.g.manterSaguao();
    }
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia']);
    s.andarRelogio(1000);
    s.g.manterSaguao();
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia', 'caio']);
    expect(terminou).toBe(false);
    // o Storage volta
    lento = false;
    for (const r of presos) r();
    await volta;
    expect(estados(caio)).toEqual(['esperando']);
  });
});

describe('a fila e os prazos da batida (spec 041, T03a)', () => {
  it('um cartão na tela e até 2 esperando atrás; a quarta ouve "agora não" na hora', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const [bia, caio, duda, eva] = [
      await olhar(s, 'bia'),
      await olhar(s, 'caio'),
      await olhar(s, 'duda'),
      await olhar(s, 'eva'),
    ];
    for (const v of [bia, caio, duda, eva]) await bater(s, v, ativa.sala.porta);
    expect(estados(bia)).toEqual(['esperando']);
    expect(estados(caio)).toEqual(['esperando']);
    expect(estados(duda)).toEqual(['esperando']);
    expect(estados(eva)).toEqual(['agoraNao']);
    // o dono vê só o primeiro cartão, mesmo com o tempo passando
    await s.avancar(10_000);
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia']);
    // a bia vence aos 30 s, o caio entra aos 33 e vence aos 60 (a espera total); a duda, que
    // ficou muito atrás, também é cortada pelos 60 s, sem chegar a ver o cartão
    await s.avancar(52_000);
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia', 'caio']);
    expect(estados(caio)).toEqual(['esperando', 'agoraNao']);
    expect(estados(duda)).toEqual(['esperando', 'agoraNao']);
  });

  it('o prazo de 30 s conta de quando o cartão chega; o próximo vem 3 s depois', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    const caio = await olhar(s, 'caio');
    await bater(s, bia, ativa.sala.porta);
    await bater(s, caio, ativa.sala.porta);
    await s.avancar(29_000);
    // 29 s: o cartão da bia ainda está com o dono
    expect(estados(bia)).toEqual(['esperando']);
    await s.avancar(2000);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
    expect(saidas(ana).map((m) => m.id)).toEqual([batidasDe(ana)[0].id]);
    // o do caio ainda não: 3 s entre um cartão e o outro
    expect(batidasDe(ana)).toHaveLength(1);
    await s.avancar(3000);
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia', 'caio']);
    // o cartão do caio chegou perto dos 33 s, mas a espera total dele é de 60 s desde que bateu
    await s.avancar(25_000);
    expect(estados(caio)).toEqual(['esperando']);
    await s.avancar(2000);
    expect(estados(caio)).toEqual(['esperando', 'agoraNao']);
  });

  it('o prazo do cartão conta de quando ele chega ao dono, não de quando bateram', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    const caio = await olhar(s, 'caio');
    await bater(s, bia, ativa.sala.porta);
    await s.avancar(20_000);
    // o caio bate aos 20 s; o cartão dele só chega depois do da bia (30 s) e dos 3 s
    await bater(s, caio, ativa.sala.porta);
    await s.avancar(14_000);
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia', 'caio']);
    // aos 60 s (27 s de cartão), ainda esperando; aos 65 s, o prazo de 30 s do cartão venceu
    await s.avancar(26_000);
    expect(estados(caio)).toEqual(['esperando']);
    await s.avancar(5000);
    expect(estados(caio)).toEqual(['esperando', 'agoraNao']);
  });

  it('com o dono caído, o mundo sai da lista e quem bate agora ouve "agora não"', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    // um amigo fica no mundo (a sala não dorme) enquanto o dono está fora
    await convidarEEntrarNa(s, ana, codigo, 'gil');
    const bia = await olhar(s, 'bia');
    s.g.caiu(ana);
    await bater(s, bia, ativa.sala.porta);
    expect(estados(bia)).toEqual(['agoraNao']);
    await s.avancar(1000);
    expect(ultima(bia)).toEqual([]);
  });

  it('o dono cai com o cartão aberto: volta e recebe de novo o mesmo cartão, sem recomeçar o prazo', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    const [cartao] = batidasDe(ana);
    await s.avancar(5000);
    s.g.caiu(ana);
    await s.avancar(5000);
    const anaDeNovo = await donoPeloCodigo(s, 'ana', codigo);
    expect(batidasDe(anaDeNovo)).toEqual([cartao]);
    // o prazo continuou: 30 s desde o primeiro cartão (já passaram 10)
    await s.avancar(19_000);
    expect(estados(bia)).toEqual(['esperando']);
    await s.avancar(2000);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
    expect(saidas(anaDeNovo).map((m) => m.id)).toEqual([cartao.id]);
  });

  it('quem bateu e caiu volta em até 10 s para o mesmo lugar da fila, sem outro cartão', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    const caio = await olhar(s, 'caio');
    await bater(s, bia, ativa.sala.porta);
    await bater(s, caio, ativa.sala.porta);
    // o caio (o segundo da fila) cai e volta por outra conexão em 6 s
    s.g.caiu(caio);
    await s.avancar(6000);
    const caioDeNovo = await olhar(s, 'caio');
    await bater(s, caioDeNovo, ativa.sala.porta);
    expect(estados(caioDeNovo)).toEqual(['esperando']);
    // ainda é o segundo: quando o cartão da bia vence, o dele vem 3 s depois
    await s.avancar(30_000);
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia', 'caio']);
    // e a resposta dele chega na conexão nova
    await s.avancar(30_000);
    expect(estados(caioDeNovo)).toEqual(['esperando', 'agoraNao']);
    expect(estados(caio)).toEqual(['esperando']);
  });

  it('outra criança não toma o lugar de quem caiu; e quem passa dos 10 s bate de novo do fim', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    s.g.caiu(bia);
    // o mesmo id com outra chave não é a mesma criança (e outro apelido, para o cartão dizer
    // qual é qual: B16 da revisão)
    const impostora = canal();
    await s.g.receber(
      impostora,
      JSON.stringify({
        t: 'olhar',
        versao: VERSAO_REDE,
        jogador: { ...ident('bia', 'Impostora'), chave: 'outra-chave-qualquer-123' },
      }),
    );
    await bater(s, impostora, ativa.sala.porta);
    expect(estados(impostora)).toEqual(['esperando']);
    // o cartão da bia continua o mesmo; a impostora entra na fila atrás, não no lugar
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia']);
    expect(saidas(ana)).toEqual([]);
    await s.avancar(12_000);
    // passados os 10 s, a batida da bia sai; a bia de volta bate do fim
    expect(saidas(ana)).toHaveLength(1);
    const biaDepois = await olhar(s, 'bia');
    await bater(s, biaDepois, ativa.sala.porta);
    expect(estados(biaDepois)).toEqual(['esperando']);
    // o cartão seguinte é o da impostora (o dela, com o apelido dela); a bia espera atrás
    await s.avancar(4000);
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia', 'Impostora']);
    await responder(s, ana, batidasDe(ana).at(-1)!.id, false);
    await s.avancar(4000);
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia', 'Impostora', 'bia']);
    const ids = batidasDe(ana).map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

const responder = (s: Servidor, dono: ReturnType<typeof canal>, id: unknown, abrir: unknown) =>
  s.g.receber(dono, JSON.stringify({ t: 'dono', acao: 'porta', id, abrir }));

describe('a resposta do dono (spec 041, T03b)', () => {
  it('verde: quem bateu ouve "aceito" e entra nos convidados, gravados com a sala', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    await responder(s, ana, batidasDe(ana)[0].id, true);
    expect(estados(bia)).toEqual(['esperando', 'aceito']);
    // o dono tocou: o cartão some do lado dele sem o servidor avisar de novo
    expect(saidas(ana)).toEqual([]);
    const convidados = (await s.armazem.lerSala(codigo))!.convidados!;
    expect(convidados).toHaveLength(1);
    expect(convidados[0].id).toBe(resumo('bia'));
    expect(convidados[0].chave).toBe(resumo(ident('bia').chave));
    // nada do id nem da chave de verdade fica guardado
    expect(JSON.stringify(convidados)).not.toContain('bia');
    // o prazo conta do relógio do servidor (o de mentira começa em 1 000 000 e não andou)
    expect(convidados[0].ate).toBe(1_000_000 + PRAZO_CONVITE);
    expect(s.g.ativas.get(codigo)!.sala.convidados).toEqual(convidados);
  });

  it('✗: quem bateu ouve "agora não", e ninguém vira convidado', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    await responder(s, ana, batidasDe(ana)[0].id, false);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
    expect((await s.armazem.lerSala(codigo))!.convidados).toBeUndefined();
  });

  it('o próximo cartão vem 3 s depois da resposta', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    const caio = await olhar(s, 'caio');
    await bater(s, bia, ativa.sala.porta);
    await bater(s, caio, ativa.sala.porta);
    await responder(s, ana, batidasDe(ana)[0].id, false);
    await s.avancar(2000);
    expect(batidasDe(ana)).toHaveLength(1);
    await s.avancar(2000);
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia', 'caio']);
  });

  it('só o dono responde, só ao cartão que está com ele, e só uma vez', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const gil = await convidarEEntrarNa(s, ana, codigo, 'gil');
    // (o cartão do gil acabou de passar: o próximo espera os 3 s entre cartões)
    await s.avancar(3000);
    const bia = await olhar(s, 'bia');
    const caio = await olhar(s, 'caio');
    await bater(s, bia, ativa.sala.porta);
    await bater(s, caio, ativa.sala.porta);
    const [cartao] = batidasDe(ana).filter((b) => b.apelido !== 'gil');
    expect(cartao.apelido).toBe('bia');
    // quem não é o dono não abre a porta
    await responder(s, gil, cartao.id, true);
    // o id da batida que ainda está na fila (o dono nunca viu) não vale; nem lixo
    await responder(s, ana, 'idQueNaoExiste', true);
    await responder(s, ana, { id: cartao.id }, true);
    expect(estados(bia)).toEqual(['esperando']);
    expect(estados(caio)).toEqual(['esperando']);
    await responder(s, ana, cartao.id, 'sim');
    // "abrir" que não é true é ✗
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
    await responder(s, ana, cartao.id, true);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
    // só o gil (que entrou pela porta antes) está nos convidados
    expect((await s.armazem.lerSala(codigo))!.convidados).toHaveLength(1);
  });

  it('o verde que chega depois do prazo não vale: o servidor já disse "agora não"', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    const [cartao] = batidasDe(ana);
    await s.avancar(31_000);
    expect(saidas(ana).map((m) => m.id)).toEqual([cartao.id]);
    await responder(s, ana, cartao.id, true);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
    expect((await s.armazem.lerSala(codigo))!.convidados).toBeUndefined();
  });

  it('o verde com o mundo fechado ou cheio nesse meio tempo: "agora não", sem convite', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'fechar', fechado: true }));
    await responder(s, ana, batidasDe(ana)[0].id, true);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
    expect((await s.armazem.lerSala(codigo))!.convidados).toBeUndefined();
  });

  /** A ana com 6 amigos (falta 1 para encher), o gil convidado lá fora e a bia batendo. */
  async function quaseCheia() {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    for (let i = 1; i < MAX_JOGADORES - 1; i++) await convidarEEntrarNa(s, ana, codigo, `amigo${i}`);
    const gil = canal();
    await convidarEEntrar(s.g, { dono: ana, codigo, jogador: ident('gil'), canal: gil, avancar: s.avancar, entrar: false });
    await s.avancar(3000);
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    expect(estados(bia)).toEqual(['esperando']);
    const cartao = batidasDe(ana).at(-1)!;
    expect(cartao.apelido).toBe('bia');
    // o gil entra pela porta (convidado, sem cartão): o mundo fica cheio com a bia esperando
    await pelaPorta(s, 'gil', ativa.sala.porta!, gil);
    expect(bemvindoDe(gil)).toBeTruthy();
    expect(ativa.presentes.size).toBe(MAX_JOGADORES);
    return { s, ana, codigo, ativa, bia, cartao };
  }

  it('o mundo enche com a batida esperando: o verde antes do relógio vira "agora não", sem convite (B14)', async () => {
    const { s, ana, codigo, ativa, bia, cartao } = await quaseCheia();
    const convidadosAntes = (await s.armazem.lerSala(codigo))!.convidados?.length ?? 0;
    await responder(s, ana, cartao.id, true);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
    expect(esmaecidos(bia)).toEqual([]);
    await s.avancar(6000);
    expect((await s.armazem.lerSala(codigo))!.convidados?.length ?? 0).toBe(convidadosAntes);
    // e ela não entra pela porta
    expect(recusas(await pelaPorta(s, 'bia', ativa.sala.porta!))).toEqual(['codigo']);
  });

  it('o mundo enche com a batida esperando: no relógio do saguão (até 1 s), "agora não" e o cartão some (B14)', async () => {
    const { s, ana, bia, cartao } = await quaseCheia();
    // como o fechar: o relógio de 1 s tira a batida, sem bloqueio (spec, seção 5)
    await s.avancar(1000);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
    expect(saidas(ana).map((x) => x.id)).toContain(cartao.id);
    expect(esmaecidos(bia)).toEqual([]);
    // o verde que chega depois não vale
    await responder(s, ana, cartao.id, true);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
  });

  it('já convidada (fora do mundo), bater abre na hora, sem cartão; depois de 15 min, bate de novo', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    await responder(s, ana, batidasDe(ana)[0].id, true);
    expect(estados(bia)).toEqual(['esperando', 'aceito']);
    // ela caiu bem na hora do verde: volta, bate e a porta abre sem outro cartão
    s.g.caiu(bia);
    await s.avancar(14 * 60_000);
    const biaDeNovo = await olhar(s, 'bia');
    await bater(s, biaDeNovo, ativa.sala.porta);
    expect(estados(biaDeNovo)).toEqual(['aceito']);
    expect(batidasDe(ana)).toHaveLength(1);
    expect(s.g.ativas.get(codigo)!.sala.convidados).toHaveLength(1);
    s.g.caiu(biaDeNovo);
    // fora do mundo, o convite vale 15 min a partir do verde: depois, sai (e sai do armazém)
    await s.avancar(2 * 60_000);
    expect(s.g.ativas.get(codigo)!.sala.convidados).toBeUndefined();
    expect((await s.armazem.lerSala(codigo))!.convidados).toBeUndefined();
    const biaDepois = await olhar(s, 'bia');
    await bater(s, biaDepois, ativa.sala.porta);
    expect(estados(biaDepois)).toEqual(['esperando']);
    expect(batidasDe(ana)).toHaveLength(2);
  });

  it('o convite tem o prazo de 15 min e não se repete para a mesma criança', async () => {
    expect(PRAZO_CONVITE).toBe(15 * 60_000);
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    await responder(s, ana, batidasDe(ana)[0].id, true);
    // a mesma criança aceita de novo (o convite de antes sumiu da memória e voltou do armazém)
    const sala = s.g.ativas.get(codigo)!.sala;
    sala.convidados = [...sala.convidados!, { ...sala.convidados![0], ate: 0 }];
    s.g.caiu(bia);
    await s.avancar(1000);
    expect(s.g.ativas.get(codigo)!.sala.convidados).toHaveLength(1);
  });

  it('quem é expulso perde o convite da porta', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta);
    await responder(s, ana, batidasDe(ana)[0].id, true);
    expect(s.g.ativas.get(codigo)!.sala.convidados).toHaveLength(1);
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'expulsar', id: 'bia' }));
    expect(s.g.ativas.get(codigo)!.sala.convidados).toBeUndefined();
    const biaDeNovo = await olhar(s, 'bia');
    await bater(s, biaDeNovo, ativa.sala.porta);
    expect(estados(biaDeNovo)).toEqual(['agoraNao']);
  });
});

/** A ana (dona, já no mundo) deixa `quem` entrar: olhar, bater, o cartão e o verde. */
async function convidar(s: Servidor, ana: ReturnType<typeof canal>, porta: string, quem: string) {
  const v = await olhar(s, quem);
  await bater(s, v, porta);
  // o cartão dela pode estar atrás de outro: espera a vez (3 s entre cartões)
  for (let i = 0; i < 10 && !batidasDe(ana).some((b) => b.apelido === quem); i++) await s.avancar(1000);
  const cartao = [...batidasDe(ana)].reverse().find((b) => b.apelido === quem)!;
  await responder(s, ana, cartao.id, true);
  expect(estados(v).at(-1), `${quem} aceita`).toBe('aceito');
  return v;
}
const pelaPorta = async (s: Servidor, quem: string, porta: string, c = canal()) => {
  await s.g.receber(c, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident(quem), porta }));
  return c;
};
const bemvindoDe = (c: ReturnType<typeof canal>) =>
  c.recebidas.find((m) => m.t === 'bemvindo') as Extract<RespostaServidor, { t: 'bemvindo' }> | undefined;
const recusas = (c: ReturnType<typeof canal>) =>
  c.recebidas.filter((m) => m.t === 'recusado').map((m) => (m as { motivo: string }).motivo);

describe('entrar pela porta (spec 041, T03b)', () => {
  it('a convidada entra pela porta e nunca recebe o código, em nada do que chega a ela', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    await convidar(s, ana, porta, 'bia');
    const bia = await pelaPorta(s, 'bia', porta);
    const bv = bemvindoDe(bia)!;
    expect(bv, 'bem-vinda').toBeTruthy();
    expect(Object.keys(bv.sala).sort()).toEqual(['brasao', 'constroem', 'dono', 'fechado']);
    // a dona continua recebendo o código dela
    expect(bemvindoDe(ana)!.sala.codigo).toBe(codigo);
    // tudo o que muda na sala chega à visita sem o código: fechar, construir e trocar o código
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'construir', pode: false }));
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'fechar', fechado: true }));
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'fechar', fechado: false }));
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'trocarCodigo' }));
    const novo = [...s.g.ativas.values()].find((a) => a.mundo.id === ativa.mundo.id)!.sala.codigo;
    expect(novo).not.toBe(codigo);
    // e a queda com a volta pela porta
    s.g.caiu(bia);
    const biaDeNovo = await pelaPorta(s, 'bia', porta);
    expect(bemvindoDe(biaDeNovo), 'voltou').toBeTruthy();
    await s.avancar(2000);
    const daVisita = JSON.stringify([...bia.recebidas, ...biaDeNovo.recebidas]);
    expect(bia.recebidas.filter((m) => m.t === 'sala').length).toBeGreaterThanOrEqual(4);
    expect(daVisita).not.toContain(codigo);
    expect(daVisita).not.toContain(novo);
    // a dona recebe o código novo
    expect(ana.recebidas.some((m) => m.t === 'sala' && m.sala.codigo === novo)).toBe(true);
  });

  it('sem convite, a porta não abre: outra criança, outra chave, porta errada ou mal formada', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    await convidar(s, ana, porta, 'bia');
    expect(recusas(await pelaPorta(s, 'caio', porta))).toEqual(['codigo']);
    const impostora = canal();
    await s.g.receber(
      impostora,
      JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: { ...ident('bia'), chave: 'outra-chave-qualquer-123' }, porta }),
    );
    expect(recusas(impostora)).toEqual(['codigo']);
    expect(recusas(await pelaPorta(s, 'bia', 'portaQueNaoE'))).toEqual(['codigo']);
    expect(recusas(await pelaPorta(s, 'bia', '../' + porta))).toEqual(['codigo']);
    // nem a dona entra pela porta (ela tem o código dela)
    expect(recusas(await pelaPorta(s, 'ana', porta))).toEqual(['codigo']);
    // e a convidada de verdade entra
    expect(bemvindoDe(await pelaPorta(s, 'bia', porta))).toBeTruthy();
  });

  it('palpites de porta contam como as tentativas de código (e quem não foi convidado nem acorda a sala)', async () => {
    const leituras: string[] = [];
    const armazem = armazemMemoria();
    const lerMundo = armazem.lerMundo.bind(armazem);
    armazem.lerMundo = (id: string) => {
      leituras.push(id);
      return lerMundo(id);
    };
    const s = servidor(armazem);
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    // a sala dorme (todos saíram)
    s.g.caiu(ana);
    await s.avancar(100_000);
    expect(s.g.ativas.has(codigo)).toBe(false);
    leituras.length = 0;
    const c = await pelaPorta(s, 'caio', porta, canal('7.7.7.7'));
    expect(recusas(c)).toEqual(['codigo']);
    expect(leituras, 'a sala que dorme não acorda para quem não foi convidado').toEqual([]);
    let ultimo: ReturnType<typeof canal> = c;
    for (let i = 0; i < 40 && !recusas(ultimo).includes('limite'); i++)
      ultimo = await pelaPorta(s, `palpite${i}`, `p${String(i).padStart(11, '0')}`, canal('7.7.7.7'));
    expect(recusas(ultimo)).toEqual(['limite']);
  });

  it('o convite vale enquanto ela está no mundo e até 15 min depois que ela sai', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    await convidar(s, ana, porta, 'bia');
    const bia = await pelaPorta(s, 'bia', porta);
    // 20 min brincando: o convite é renovado enquanto ela está conectada
    await s.avancar(20 * 60_000);
    expect(s.g.ativas.get(codigo)!.sala.convidados).toHaveLength(1);
    // ela sai (a queda passa da tolerância) e volta 14 min depois: entra
    s.g.caiu(bia);
    await s.avancar(14 * 60_000);
    const volta = await pelaPorta(s, 'bia', porta);
    expect(bemvindoDe(volta), 'voltou em 14 min').toBeTruthy();
    // sai de novo e passa dos 15 min: bate de novo
    s.g.caiu(volta);
    await s.avancar(16 * 60_000);
    expect(recusas(await pelaPorta(s, 'bia', porta))).toEqual(['codigo']);
    expect(s.g.ativas.get(codigo)!.sala.convidados).toBeUndefined();
  });

  it('a porta só abre com a dona no mundo: com a sala dormindo, "agora não"; com ela de volta, entra', async () => {
    const armazem = armazemMemoria();
    const s = servidor(armazem);
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    const mundoNaMemoria = (g: Servidor['g']) =>
      [...g.ativas.values()].some((a) => a.mundo.id === ativa.mundo.id);
    await convidar(s, ana, porta, 'bia');
    const bia = await pelaPorta(s, 'bia', porta);
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'trocarCodigo' }));
    const novo = (ana.recebidas.filter((m) => m.t === 'sala').at(-1) as Extract<RespostaServidor, { t: 'sala' }>)
      .sala.codigo!;
    // todos saem e a sala dorme
    s.g.caiu(ana);
    s.g.caiu(bia);
    await s.avancar(2 * 60_000);
    expect(mundoNaMemoria(s.g)).toBe(false);
    // ela volta pela porta antes da dona: "agora não", e a sala não acorda por ela
    expect(recusas(await pelaPorta(s, 'bia', porta))).toEqual(['semDono']);
    expect(mundoNaMemoria(s.g)).toBe(false);
    // a dona volta pelo código novo; agora a convidada entra (o convite continuou valendo)
    const anaDeNovo = await donoPeloCodigo(s, 'ana', novo);
    const volta = await pelaPorta(s, 'bia', porta);
    expect(bemvindoDe(volta), 'com a dona de volta').toBeTruthy();
    s.g.caiu(volta);
    s.g.caiu(anaDeNovo);
    await s.avancar(2 * 60_000);
    // o servidor reinicia (a memória some): o índice das portas vem do armazém, e de novo a
    // porta espera a dona
    const depois = servidor(armazem);
    expect(recusas(await pelaPorta(depois, 'bia', porta))).toEqual(['semDono']);
    await donoPeloCodigo(depois, 'ana', novo);
    expect(bemvindoDe(await pelaPorta(depois, 'bia', porta)), 'depois do reinício').toBeTruthy();
  });

  it('com a dona só caída: quem chega ouve "agora não"; quem já estava dentro e caiu junto volta', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    await convidar(s, ana, porta, 'bia');
    await convidar(s, ana, porta, 'caio');
    const bia = await pelaPorta(s, 'bia', porta);
    // a internet cai para as duas ao mesmo tempo (dentro da tolerância de 30 s)
    s.g.caiu(ana);
    s.g.caiu(bia);
    await s.avancar(5000);
    expect(bemvindoDe(await pelaPorta(s, 'bia', porta)), 'quem já estava volta').toBeTruthy();
    expect(recusas(await pelaPorta(s, 'caio', porta))).toEqual(['semDono']);
  });

  it('devolver ao aparelho fecha a porta: a convidada não entra mais', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    await convidar(s, ana, porta, 'bia');
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'devolver' }));
    expect(recusas(await pelaPorta(s, 'bia', porta))).toEqual(['codigo']);
  });

  it('na primeira vez, a visita nasce ao lado da dona e fica lá (o servidor de verdade não a puxa de volta)', async () => {
    const s = servidor(armazemMemoria(), Math.random, false);
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const nucleo = () => s.g.ativas.get(codigo)!.nucleo;
    const telDe = (id: string) => nucleo().estado.jogadores.get(id)!.tel;
    let seq = 0;
    const posicao = (c: ReturnType<typeof canal>, p: { x: number; y: number; z: number }) =>
      s.g.receber(
        c,
        JSON.stringify({
          t: 'jogador',
          ...p,
          yaw: 0,
          pitch: 0,
          olhos: p.y + 1.62,
          noChao: true,
          voando: false,
          vel: 0,
          correndo: false,
          submerso: false,
          quedas: [],
          pulos: 0,
          golpes: 0,
          slot: 0,
          seq: ++seq,
        }),
      );
    // a dona anda 30 blocos para longe do nascimento, um bloco por vez
    const nasc = { ...telDe('ana') };
    for (let i = 1; i <= 30; i++) {
      const x = nasc.x + i;
      await posicao(ana, { x, y: alturaTerreno(Math.floor(x), Math.floor(nasc.z), 1337) + 1, z: nasc.z });
      await s.avancar(100);
    }
    const dona = { ...telDe('ana') };
    expect(Math.hypot(dona.x - nasc.x, dona.z - nasc.z)).toBeGreaterThan(25);
    await convidar(s, ana, ativa.sala.porta!, 'bia');
    seq = 0;
    const bia = await pelaPorta(s, 'bia', ativa.sala.porta!);
    const pos = bemvindoDe(bia)!.pos;
    expect(Math.hypot(pos.x - dona.x, pos.z - dona.z), 'ao lado da dona').toBeLessThan(6);
    // e virada para ela (os números vão com 2 casas pela rede)
    expect(pos.yaw).toBeCloseTo(Math.atan2(dona.x - pos.x, dona.z - pos.z), 1);
    // ela carrega devagar (5 s) e só então manda onde está: nada a puxa de volta
    await s.avancar(5000);
    await posicao(bia, pos);
    await s.avancar(1000);
    const teleportes = (bia.recebidas.filter((m) => m.t === 'quadro') as Quadro[]).flatMap((q) =>
      (q.eventos ?? []).filter((e) => e.e === 'teleporte'),
    );
    expect(teleportes).toEqual([]);
    expect(Math.hypot(telDe('bia').x - dona.x, telDe('bia').z - dona.z)).toBeLessThan(6);
  });

  it('quem já esteve no mundo volta para onde estava, não para o lado da dona', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    await convidar(s, ana, porta, 'bia');
    const bia = await pelaPorta(s, 'bia', porta);
    const primeira = bemvindoDe(bia)!.pos;
    // ela sai (gravada) e a dona vai para longe; ela volta: nasce onde estava
    s.g.caiu(bia);
    await s.avancar(40_000);
    const t = s.g.ativas.get(codigo)!.nucleo.estado.jogadores.get('ana')!.tel;
    t.x += 40;
    const volta = await pelaPorta(s, 'bia', porta);
    const pos = bemvindoDe(volta)!.pos;
    expect(Math.hypot(pos.x - primeira.x, pos.z - primeira.z)).toBeLessThan(2);
  });
});

const esmaecidos = (c: ReturnType<typeof canal>) =>
  (listas(c).at(-1) as { esmaecidos?: string[] } | undefined)?.esmaecidos ?? [];
/** Tira a batida desta conexão na hora (ela entra num mundo pelo código: sai do saguão). */
const largar = (s: Servidor, c: ReturnType<typeof canal>, quem: string, codigo: string) =>
  s.g.receber(c, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident(quem), codigo }));

describe('o bloqueio do ✗ e os limites (spec 041, T03c)', () => {
  it('o ✗ bloqueia aquele mundo por 3 min: esmaecido na lista, bater não faz nada; depois volta sozinho', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    const bia = await olhar(s, 'bia');
    expect(esmaecidos(bia)).toEqual([]);
    await bater(s, bia, porta);
    await responder(s, ana, batidasDe(ana)[0].id, false);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao']);
    // na manutenção seguinte, a lista volta com o mundo esmaecido (a lista em si não mudou)
    await s.avancar(1000);
    expect(esmaecidos(bia)).toEqual([porta]);
    expect(ultima(bia).map((m) => m.porta)).toEqual([porta]);
    for (const m of ultima(bia)) expect(Object.keys(m).sort()).toEqual([...CHAVES_MUNDO_ABERTO].sort());
    await bater(s, bia, porta);
    expect(estados(bia)).toEqual(['esperando', 'agoraNao', 'agoraNao']);
    expect(batidasDe(ana)).toHaveLength(1);
    // 3 min depois, sem nada mudar na lista, o mundo deixa de ser esmaecido e a porta atende
    const antes = listas(bia).length;
    await s.avancar(BLOQUEIO_DO_X);
    expect(listas(bia).length).toBe(antes + 1);
    expect(esmaecidos(bia)).toEqual([]);
    await bater(s, bia, porta);
    expect(estados(bia).at(-1)).toBe('esperando');
  });

  it('o bloqueio é da criança (id e chave) naquele mundo (mesmo com o código trocado), e de mais ninguém', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const outro = await criarSala(s, 'duda');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta!);
    await responder(s, ana, batidasDe(ana)[0].id, false);
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'trocarCodigo' }));
    await s.avancar(4000);
    // o mesmo mundo, com o código novo: bloqueado
    await bater(s, bia, ativa.sala.porta!);
    expect(estados(bia).at(-1)).toBe('agoraNao');
    // outro mundo: a porta atende
    await bater(s, bia, outro.ativa.sala.porta!);
    expect(estados(bia).at(-1)).toBe('esperando');
    // outra criança, e o mesmo id com outra chave: não estão bloqueados
    const caio = await olhar(s, 'caio');
    await bater(s, caio, ativa.sala.porta!);
    expect(estados(caio)).toEqual(['esperando']);
    const outraChave = canal();
    await s.g.receber(
      outraChave,
      JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: { ...ident('bia'), chave: 'outra-chave-qualquer-123' } }),
    );
    expect(esmaecidos(outraChave)).toEqual([]);
  });

  it('só o ✗ bloqueia: prazo vencido, fila cheia e mundo fechado não', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    // o prazo vence
    const bia = await olhar(s, 'bia');
    await bater(s, bia, porta);
    await s.avancar(31_000);
    expect(estados(bia).at(-1)).toBe('agoraNao');
    await s.avancar(4000);
    expect(esmaecidos(bia)).toEqual([]);
    await bater(s, bia, porta);
    expect(estados(bia).at(-1)).toBe('esperando');
    // a fila enche (a bia na tela, mais dois atrás): a quarta não fica bloqueada
    const [caio, duda, eva] = [await olhar(s, 'caio'), await olhar(s, 'duda'), await olhar(s, 'eva')];
    await bater(s, caio, porta);
    await bater(s, duda, porta);
    await bater(s, eva, porta);
    expect(estados(eva)).toEqual(['agoraNao']);
    // o mundo fecha e abre: quem ouviu "agora não" bate de novo e espera
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'fechar', fechado: true }));
    await s.avancar(1000);
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'fechar', fechado: false }));
    await s.avancar(4000);
    // (a eva primeiro: ela tinha ouvido "fila cheia"; agora a fila está vazia)
    for (const v of [eva, bia, caio]) {
      expect(esmaecidos(v)).toEqual([]);
      await bater(s, v, porta);
      expect(estados(v).at(-1)).toBe('esperando');
    }
  });

  it('quem foi expulso vê o mundo esmaecido', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    await convidarEEntrarNa(s, ana, codigo, 'caio');
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'expulsar', id: 'caio' }));
    const caio = await olhar(s, 'caio');
    expect(esmaecidos(caio)).toEqual([ativa.sala.porta]);
    expect(esmaecidos(await olhar(s, 'bia'))).toEqual([]);
  });

  it('por criança: uma batida por vez e 6 por minuto (a volta de quem caiu não conta)', async () => {
    const s = servidor();
    const mundos = [];
    for (const dono of ['ana', 'caio', 'duda', 'eva', 'fabio', 'gil', 'hugo', 'ines'])
      mundos.push(await criarSala(s, dono));
    const destino = mundos[7].codigo;
    // uma por vez: a mesma criança, por duas conexões, em dois mundos
    const bia1 = await olhar(s, 'bia');
    const bia2 = await olhar(s, 'bia');
    await bater(s, bia1, mundos[0].ativa.sala.porta!);
    await bater(s, bia2, mundos[1].ativa.sala.porta!);
    expect(estados(bia1)).toEqual(['esperando']);
    expect(estados(bia2)).toEqual(['agoraNao']);
    // cair e voltar não é batida nova (várias vezes)
    let atual = bia1;
    for (let i = 0; i < 6; i++) {
      s.g.caiu(atual);
      atual = await olhar(s, 'bia');
      await bater(s, atual, mundos[0].ativa.sala.porta!);
      expect(estados(atual), `volta ${i}`).toEqual(['esperando']);
    }
    await largar(s, atual, 'bia', destino);
    // 6 batidas novas no minuto (a primeira acima já conta): mais 5 passam, a sétima não
    for (let i = 1; i <= 5; i++) {
      const v = await olhar(s, 'bia');
      await bater(s, v, mundos[i].ativa.sala.porta!);
      expect(estados(v), `batida ${i + 1}`).toEqual(['esperando']);
      await largar(s, v, 'bia', destino);
    }
    const setima = await olhar(s, 'bia');
    await bater(s, setima, mundos[6].ativa.sala.porta!);
    expect(estados(setima)).toEqual(['agoraNao']);
    // um minuto depois, volta (e nada ficou bloqueado)
    await s.avancar(61_000);
    await bater(s, setima, mundos[6].ativa.sala.porta!);
    expect(estados(setima)).toEqual(['agoraNao', 'esperando']);
  });

  it('por endereço: 3 batidas ao mesmo tempo e 30 em 10 min', async () => {
    const s = servidor();
    const mundos = [];
    for (const dono of ['ana', 'caio', 'duda', 'eva']) mundos.push(await criarSala(s, dono));
    const destino = mundos[3].codigo;
    const casa = '9.9.9.9';
    const juntas = [];
    for (let i = 0; i < 3; i++) {
      const v = await olhar(s, `irmao${i}`, canal(casa));
      await bater(s, v, mundos[i].ativa.sala.porta!);
      expect(estados(v)).toEqual(['esperando']);
      juntas.push(v);
    }
    const quarta = await olhar(s, 'irmao3', canal(casa));
    await bater(s, quarta, mundos[0].ativa.sala.porta!);
    expect(estados(quarta)).toEqual(['agoraNao']);
    for (let i = 0; i < 3; i++) await largar(s, juntas[i], `irmao${i}`, destino);
    await largar(s, quarta, 'irmao3', destino);
    // até 30 em 10 min (3 já foram): mais 27 passam, uma por vez
    for (let i = 0; i < 27; i++) {
      const v = await olhar(s, `primo${i}`, canal(casa));
      await bater(s, v, mundos[i % 3].ativa.sala.porta!);
      expect(estados(v), `batida ${i + 4}`).toEqual(['esperando']);
      await largar(s, v, `primo${i}`, destino);
    }
    const demais = await olhar(s, 'tio', canal(casa));
    await bater(s, demais, mundos[0].ativa.sala.porta!);
    expect(estados(demais)).toEqual(['agoraNao']);
    // outro endereço não paga pelo primeiro
    const vizinho = await olhar(s, 'vizinho', canal('8.8.8.8'));
    await bater(s, vizinho, mundos[0].ativa.sala.porta!);
    expect(estados(vizinho)).toEqual(['esperando']);
  });

  // (o teto de 200 pendentes de verdade está em listaGrande.test.ts, com 70 mundos)
});

/** O armazém com uma leitura ou gravação que espera até o teste soltar. */
function armazemPreso() {
  const armazem = armazemMemoria();
  const presos: (() => void)[] = [];
  let prender = false;
  const lerJogador = armazem.lerJogador.bind(armazem);
  armazem.lerJogador = async (m, j) => {
    if (prender) await new Promise<void>((r) => presos.push(r));
    return lerJogador(m, j);
  };
  return {
    armazem,
    prender: () => (prender = true),
    soltar: async () => {
      prender = false;
      for (const r of presos.splice(0)) r();
      await new Promise((r) => setTimeout(r, 0));
    },
    presos,
  };
}

describe('os consertos da revisão de código (spec 041)', () => {
  it('M3: o verde enquanto o dono devolve o mundo não grava convite nem ressuscita a sala', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta!);
    const cartao = batidasDe(ana)[0];
    // o devolver começa (espera a gravação do mundo) e o verde chega nesse meio tempo
    const devolvendo = s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'devolver' }));
    await responder(s, ana, cartao.id, true);
    await devolvendo;
    expect(estados(bia).at(-1)).toBe('agoraNao');
    expect(await s.armazem.lerSala(codigo)).toBeNull();
  });

  it('B2: olhar ou bater com um entrar da mesma conexão em andamento não faz nada', async () => {
    const p = armazemPreso();
    const s = servidor(p.armazem);
    const { codigo } = await criarSala(s, 'ana');
    const caio = canal();
    p.prender();
    const entrando = s.g.receber(caio, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('ana'), codigo }));
    await new Promise((r) => setTimeout(r, 0));
    await s.g.receber(caio, JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: ident('ana') }));
    expect(listas(caio)).toEqual([]);
    expect(s.g.noSaguao).toBe(0);
    await p.soltar();
    await entrando;
  });

  it('B3: o dono que cai enquanto a convidada entra pela porta: "agora não"', async () => {
    const p = armazemPreso();
    const s = servidor(p.armazem);
    const { c: ana, ativa } = await criarSala(s, 'ana');
    await convidar(s, ana, ativa.sala.porta!, 'bia');
    p.prender();
    const bia = canal();
    const entrando = s.g.receber(bia, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: ident('bia'), porta: ativa.sala.porta }));
    await new Promise((r) => setTimeout(r, 0));
    expect(p.presos.length).toBeGreaterThan(0);
    s.g.caiu(ana);
    await p.soltar();
    await entrando;
    expect(recusas(bia)).toEqual(['semDono']);
  });

  it('B4: o verde que chega depois do prazo (antes de a manutenção passar) não vale', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    await bater(s, bia, ativa.sala.porta!);
    const cartao = batidasDe(ana)[0];
    s.andarRelogio(31_000);
    await responder(s, ana, cartao.id, true);
    expect(estados(bia).at(-1)).toBe('agoraNao');
    expect(saidas(ana).map((m) => m.id)).toEqual([cartao.id]);
    expect(s.g.ativas.get(codigo)!.sala.convidados).toBeUndefined();
  });

  it('B5: quem só sabe o id da criança não descobre qual mundo é dela nem de onde ela foi expulsa', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const outro = await criarSala(s, 'duda');
    // a dona olhando (id e chave dela): o mundo dela fica fora da lista
    expect(ultima(await olhar(s, 'ana')).map((m) => m.porta)).not.toContain(ativa.sala.porta);
    // alguém com o id dela e outra chave: vê a lista como qualquer um (o mundo dela aparece)
    const estranho = canal();
    await s.g.receber(
      estranho,
      JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: { ...ident('ana'), chave: 'outra-chave-qualquer-123' } }),
    );
    expect(ultima(estranho).map((m) => m.porta).sort()).toEqual([ativa.sala.porta, outro.ativa.sala.porta].sort());
    // a expulsão: só a criança expulsa (id e chave) vê o mundo esmaecido
    await convidarEEntrarNa(s, ana, codigo, 'caio');
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'expulsar', id: 'caio' }));
    expect(esmaecidos(await olhar(s, 'caio'))).toEqual([ativa.sala.porta]);
    const comIdDoCaio = canal();
    await s.g.receber(
      comIdDoCaio,
      JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: { ...ident('caio'), chave: 'outra-chave-qualquer-123' } }),
    );
    expect(esmaecidos(comIdDoCaio)).toEqual([]);
  });

  it('M4: um endereço tem uma batida por vez em cada mundo, e o ✗ bloqueia o endereço naquele mundo', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const outro = await criarSala(s, 'duda');
    const casa = '9.9.9.9';
    // duas "crianças" (ids inventados) do mesmo endereço no mesmo mundo: a segunda não
    const bia = await olhar(s, 'bia', canal(casa));
    const caio = await olhar(s, 'caio', canal(casa));
    await bater(s, bia, ativa.sala.porta!);
    await bater(s, caio, ativa.sala.porta!);
    expect(estados(bia)).toEqual(['esperando']);
    expect(estados(caio)).toEqual(['agoraNao']);
    // em outro mundo, pode
    await bater(s, caio, outro.ativa.sala.porta!);
    expect(estados(caio).at(-1)).toBe('esperando');
    // o ✗ da ana para a bia bloqueia aquele endereço naquele mundo por 3 min
    await responder(s, ana, batidasDe(ana)[0].id, false);
    await s.avancar(4000);
    const eva = await olhar(s, 'eva', canal(casa));
    expect(esmaecidos(eva)).toContain(ativa.sala.porta);
    await bater(s, eva, ativa.sala.porta!);
    expect(estados(eva)).toEqual(['agoraNao']);
    // de outro endereço, a porta atende
    const vizinha = await olhar(s, 'lia', canal('8.8.8.8'));
    await bater(s, vizinha, ativa.sala.porta!);
    expect(estados(vizinha)).toEqual(['esperando']);
    // 3 min depois, o endereço volta a poder
    await s.g.receber(eva, JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: ident('eva') }));
    await responder(s, ana, batidasDe(ana).at(-1)!.id, false);
    await s.avancar(BLOQUEIO_DO_X + 2000);
    const depois = await olhar(s, 'teo', canal(casa));
    await bater(s, depois, ativa.sala.porta!);
    expect(estados(depois)).toEqual(['esperando']);
  });

  it('B8 e B9: com o dono desmaiado, a visita nasce no nascimento; e renasce sempre no nascimento', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const nucleo = () => s.g.ativas.get(codigo)!.nucleo;
    const nasc = { ...nucleo().estado.jogadores.get('ana')!.spawn };
    await convidar(s, ana, ativa.sala.porta!, 'bia');
    const bia = await pelaPorta(s, 'bia', ativa.sala.porta!);
    expect(bemvindoDe(bia)).toBeTruthy();
    // chegou ao lado da dona, mas o lugar de renascer é o nascimento
    expect(nucleo().estado.jogadores.get('bia')!.spawn).toEqual(nasc);
    // a dona desmaia: o caio (convidado) nasce no nascimento, não no lugar dela
    const t = nucleo().estado.jogadores.get('ana')!.tel;
    t.x += 30;
    nucleo().estado.jogadores.get('ana')!.sobrevivencia.estado.morto = true;
    await convidar(s, ana, ativa.sala.porta!, 'caio');
    const caio = await pelaPorta(s, 'caio', ativa.sala.porta!);
    const pos = bemvindoDe(caio)!.pos;
    expect(Math.hypot(pos.x - t.x, pos.z - t.z)).toBeGreaterThan(10);
    expect(Math.hypot(pos.x - nasc.x, pos.z - nasc.z)).toBeLessThan(3);
  });
});

const peloCodigo = async (s: Servidor, jogador: object, codigo: string, c = canal()) => {
  await s.g.receber(c, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador, codigo }));
  return c;
};

describe('a trava do código (spec 041, M2 da revisão)', () => {
  it('o código é só do dono e de quem volta de uma queda; a convidada que não entrou não passa por ele', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = await convidarEEntrarNa(s, ana, codigo, 'bia');
    await convidarEEntrar(s.g, { dono: ana, codigo, jogador: ident('caio'), canal: canal(), avancar: s.avancar, entrar: false });
    // convidado e fora do mundo: pelo código, não (pela porta, sim)
    expect(recusas(await peloCodigo(s, ident('caio'), codigo))).toEqual(['codigo']);
    expect(ativa.presentes.has('caio')).toBe(false);
    // a bia cai e volta pelo código dentro da tolerância (30 s)
    s.g.caiu(bia);
    await s.avancar(5000);
    const biaVolta = await peloCodigo(s, ident('bia'), codigo);
    expect(bemvindoDe(biaVolta)).toBeTruthy();
    // a visita continua sem o código, mesmo voltando por ele
    expect(JSON.stringify(biaVolta.recebidas)).not.toContain(codigo);
    // passada a tolerância, ela saiu da sala: pelo código, não
    s.g.caiu(biaVolta);
    await s.avancar(35_000);
    expect(ativa.presentes.has('bia')).toBe(false);
    expect(recusas(await peloCodigo(s, ident('bia'), codigo))).toEqual(['codigo']);
    // o dono, de outro aparelho (mesmo id e chave), entra pelo código
    expect(bemvindoDe(await peloCodigo(s, ident('ana'), codigo))).toBeTruthy();
  });

  it('quem não é o dono não acorda a sala que dorme pelo código, nem faz ler o mundo', async () => {
    const armazem = armazemMemoria();
    const s = servidor(armazem);
    const { c: ana, codigo } = await criarSala(s, 'ana');
    s.g.caiu(ana);
    await s.avancar(100_000);
    expect(s.g.ativas.has(codigo)).toBe(false);
    let leituras = 0;
    const lerMundo = armazem.lerMundo.bind(armazem);
    armazem.lerMundo = async (id) => {
      leituras++;
      return lerMundo(id);
    };
    // o mesmo id da dona com outra chave, e outra criança: as duas ouvem "código"
    expect(recusas(await peloCodigo(s, { ...ident('ana'), chave: 'outra-chave-qualquer-123' }, codigo))).toEqual(['codigo']);
    expect(recusas(await peloCodigo(s, ident('bia'), codigo))).toEqual(['codigo']);
    expect(leituras).toBe(0);
    expect(s.g.ativas.has(codigo)).toBe(false);
    // a dona acorda a sala
    expect(bemvindoDe(await peloCodigo(s, ident('ana'), codigo))).toBeTruthy();
    expect(leituras).toBeGreaterThan(0);
  });

  it('as mensagens do saguão e a trava entram na versão 22 do protocolo (B13 da revisão)', () => {
    expect(VERSAO_REDE).toBeGreaterThanOrEqual(22);
  });
});

describe('desistir de esperar (spec 041)', () => {
  const desistir = (s: Servidor, c: ReturnType<typeof canal>) => s.g.receber(c, JSON.stringify({ t: 'desistir' }));

  it('a visita toca em voltar: a batida sai na hora, o cartão some do dono e o próximo vem depois', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    const caio = await olhar(s, 'caio');
    await bater(s, bia, ativa.sala.porta);
    await bater(s, caio, ativa.sala.porta);
    const [cartao] = batidasDe(ana);
    expect(cartao.apelido).toBe('bia');
    // na hora, sem esperar o relógio
    await desistir(s, bia);
    expect(saidas(ana)).toEqual([{ t: 'batidaSaiu', id: cartao.id }]);
    // o próximo cartão vem depois dos 3 s entre cartões
    await s.avancar(4000);
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia', 'caio']);
    // a bia pode bater de novo na mesma conexão (do fim da fila)
    await bater(s, bia, ativa.sala.porta);
    expect(estados(bia).at(-1)).toBe('esperando');
    // o verde ao cartão que saiu não vale
    await responder(s, ana, cartao.id, true);
    expect(estados(bia).at(-1)).toBe('esperando');
    expect((await s.armazem.lerSala(ativa.sala.codigo))!.convidados).toBeUndefined();
  });

  it('a batida que ainda está na fila sai sem o dono ver nada; sem batida, desistir não faz nada', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const bia = await olhar(s, 'bia');
    const caio = await olhar(s, 'caio');
    await bater(s, bia, ativa.sala.porta);
    await bater(s, caio, ativa.sala.porta);
    await desistir(s, caio);
    expect(saidas(ana)).toEqual([]);
    // o caio nunca aparece: depois do ✗ da bia, nenhum cartão novo
    await responder(s, ana, batidasDe(ana)[0].id, false);
    await s.avancar(6000);
    expect(batidasDe(ana).map((b) => b.apelido)).toEqual(['bia']);
    // quem não bateu, ou já está num mundo: nada muda, nada quebra
    const duda = await olhar(s, 'duda');
    await desistir(s, duda);
    await desistir(s, ana);
    await desistir(s, canal());
    expect(s.g.ativas.get(ativa.sala.codigo)!.presentes.has('ana')).toBe(true);
    expect(saidas(ana)).toEqual([]);
  });
});

describe('a porta ecoa na resposta (spec 041, M1 da revisão do cliente)', () => {
  /** Cada resposta `porta`, com o estado e a porta que ela ecoa. */
  const ecos = (c: ReturnType<typeof canal>) => portas(c).map((p) => [p.estado, p.porta]);

  it('esperando, aceito no verde e agora não no ✗ e no prazo: todas com a porta em que bateu', async () => {
    const s = servidor();
    const { c: ana, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    const bia = await olhar(s, 'bia');
    await bater(s, bia, porta);
    await responder(s, ana, batidasDe(ana)[0].id, true);
    expect(ecos(bia)).toEqual([
      ['esperando', porta],
      ['aceito', porta],
    ]);
    // o ✗
    const caio = await olhar(s, 'caio');
    await s.avancar(3000);
    await bater(s, caio, porta);
    await responder(s, ana, batidasDe(ana).at(-1)!.id, false);
    expect(ecos(caio)).toEqual([
      ['esperando', porta],
      ['agoraNao', porta],
    ]);
    // o prazo de 30 s do cartão
    const duda = await olhar(s, 'duda');
    await s.avancar(3000);
    await bater(s, duda, porta);
    await s.avancar(31_000);
    expect(ecos(duda)).toEqual([
      ['esperando', porta],
      ['agoraNao', porta],
    ]);
  });

  it('o "agora não" na hora e o aceito sem cartão também ecoam; a porta sem formato volta vazia', async () => {
    const s = servidor();
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    const bia = await olhar(s, 'bia');
    // fora do formato: vazia (nada do que a visita mandou volta a ela)
    await bater(s, bia, '<b>lixo</b>');
    // no formato, mas fora da lista: a mesma que ela pediu
    await bater(s, bia, 'portaQueNaoE');
    expect(ecos(bia)).toEqual([
      ['agoraNao', ''],
      ['agoraNao', 'portaQueNaoE'],
    ]);
    // já convidada (fora do mundo): aceito na hora, sem cartão
    await convidarEEntrar(s.g, { dono: ana, codigo, jogador: ident('caio'), canal: canal(), avancar: s.avancar, entrar: false });
    const caio = await olhar(s, 'caio');
    await bater(s, caio, porta);
    expect(ecos(caio)).toEqual([['aceito', porta]]);
    // a sala fecha com a batida esperando (o relógio de 1 s)
    const duda = await olhar(s, 'duda');
    await s.avancar(3000);
    await bater(s, duda, porta);
    await s.g.receber(ana, JSON.stringify({ t: 'dono', acao: 'fechar', fechado: true }));
    await s.avancar(1000);
    expect(ecos(duda)).toEqual([
      ['esperando', porta],
      ['agoraNao', porta],
    ]);
  });

  it('quem caiu e volta em 10 s recebe o esperando com a porta de novo', async () => {
    const s = servidor();
    const { ativa } = await criarSala(s, 'ana');
    const porta = ativa.sala.porta!;
    const bia = await olhar(s, 'bia');
    await bater(s, bia, porta);
    s.g.caiu(bia);
    await s.avancar(3000);
    const volta = await olhar(s, 'bia');
    await bater(s, volta, porta);
    expect(ecos(volta)).toEqual([['esperando', porta]]);
  });
});

describe('o nome livre do personagem no olhar (spec 041, B3 da revisão do cliente)', () => {
  it('é descartado: não vai no cartão nem vira o apelido sugerido, e não fica guardado', async () => {
    const armazem = armazemMemoria();
    const s = servidor(armazem);
    const { c: ana, codigo, ativa } = await criarSala(s, 'ana');
    const bia = canal();
    await s.g.receber(
      bia,
      JSON.stringify({
        t: 'olhar',
        versao: VERSAO_REDE,
        // sem apelido: o servidor usa o sugerido do boneco, nunca o nome livre
        jogador: { ...ident('bia', ''), aparencia: { nome: 'NOME_LIVRE_DA_BIA', modelo: 1 } },
      }),
    );
    await bater(s, bia, ativa.sala.porta);
    const [cartao] = batidasDe(ana);
    expect(JSON.stringify(cartao)).not.toContain('NOME_LIVRE_DA_BIA');
    expect(cartao.aparencia.nome).toBeUndefined();
    expect(cartao.apelido.length).toBeGreaterThan(0);
    await responder(s, ana, cartao.id, true);
    await s.avancar(6000);
    // nada do nome no armazém (a sala com o convite gravado)
    expect(JSON.stringify(await armazem.lerSala(codigo))).not.toContain('NOME_LIVRE_DA_BIA');
    expect(JSON.stringify(await armazem.listarSalas())).not.toContain('NOME_LIVRE_DA_BIA');
  });
});
