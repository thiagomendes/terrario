import { afterAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { criarNucleo, type Nucleo } from '../../src/nucleo/nucleo';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { sanear } from '../../src/nucleo/saneamento';
import type { Comando, EventoNucleo } from '../../src/nucleo/protocolo';
import { almaMundoVazia } from '../../src/jogo/alma';
import { INSTRUMENTOS_BANDA, POCAO_UVA } from '../../src/jogo/exclusivos';
import { DURA_FESTA, USOS_BANDA, USOS_POCAO } from '../../src/jogo/baile';

/**
 * Spec 027, parte 2 (T29): as missões n6 a n8 da Noite das Fantasias no núcleo, com o progresso de
 * cada criança, no aparelho e na nuvem (`confiar: false`): a poção (as frutas de cada uma e o
 * caldeirão), o desfile (o cabide, o espelho e o palco para todos no último passo) e a banda (o
 * instrumento de uma não some para a outra; o show de quem está no palco com os três). Uma festa
 * por vez no palco; moedinhas só no fim.
 */
const BAILE = obterTema('noite-das-fantasias').mundo;
const SEMENTE = 1337;
afterAll(() => {
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
});

function tel(x: number, y: number, z: number): Comando {
  return {
    t: 'jogador',
    x,
    y,
    z,
    yaw: 0,
    pitch: 0,
    olhos: y + 1.62,
    noChao: true,
    voando: false,
    vel: 0,
    correndo: false,
    submerso: false,
    quedas: [],
    pulos: 0,
    golpes: 0,
    slot: 0,
  };
}
function abrir(confiar: boolean, quem: string[] = ['ana', 'bia']): Nucleo {
  definirEstiloMundo(BAILE);
  limparPovoados();
  const n = criarNucleo({ semente: SEMENTE, modo: 'criativo', versaoMundo: 2, confiarNoCliente: confiar, depuracao: true, dono: quem[0] });
  for (const q of quem) n.conectar(q, { perfil: { apelido: q, aparencia: {} } });
  return n;
}
type Ev = EventoNucleo;
function passos(n: Nucleo, k = 1): Map<string, Ev[]> {
  const r = new Map<string, Ev[]>();
  for (let i = 0; i < k; i++) {
    n.passo();
    for (const [q, f] of n.quadros()) r.set(q, [...(r.get(q) ?? []), ...(f.eventos ?? [])]);
  }
  return r;
}
const plano = () => baileDoMundo(SEMENTE)!;
const Y = () => plano().h + 1;
function ir(n: Nucleo, quem: string, x: number, z: number, y = Y()): void {
  n.estado.jogadores.get(quem)!.saltoPermitido = true;
  n.comando(quem, tel(x, y, z));
}
const alma = (n: Nucleo, quem: string) => {
  let e = n.estado.almas.get(quem);
  if (!e) n.estado.almas.set(quem, (e = almaMundoVazia()));
  return e;
};
const fez = (n: Nucleo, quem: string, ...ids: string[]) => alma(n, quem).feitas.push(...ids);
const cmd = (a: string, extra: Record<string, unknown> = {}) => ({ t: 'baile', a, ...extra }) as unknown as Comando;
function tocar(n: Nucleo, quem: string, a: string, extra: Record<string, unknown> = {}): Map<string, Ev[]> {
  n.comando(quem, cmd(a, extra));
  return passos(n, 22);
}
const de = (evs: Map<string, Ev[]>, q: string) => evs.get(q) ?? [];
const moedas = (evs: Ev[]) => evs.reduce((s, e) => s + (e.e === 'alma' ? e.ganho.moedas : 0), 0);
const lugares = (n: Nucleo, q: string) => alma(n, q).lugares;
const vestir = (n: Nucleo, quem: string, fantasia: { id: string; cor: number } | null) => {
  n.comando(quem, { t: 'aparencia', aparencia: fantasia ? { fantasia } : {} } as unknown as Comando);
  passos(n, 14);
};
/** Os pés na ponta do palco (a beira da frente, no meio) e no fundo dele. */
const palco = () => {
  const pl = plano().pontos.palco;
  const meio = (pl.x0 + pl.x1 + 1) / 2;
  return { ponta: [meio, pl.z1 + 0.5] as const, fundo: [meio + 3, pl.z0 + 0.5] as const, y: pl.y + 1 };
};

describe('spec 027 (parte 2, T29): o protocolo', () => {
  it('os comandos novos passam a limpo', () => {
    for (const a of ['hortela', 'maca', 'caldeirao', 'espelho']) expect(sanear({ t: 'baile', a, i: 3, x: 1 })).toEqual({ t: 'baile', a });
    expect(sanear({ t: 'baile', a: 'instrumento', i: 2 })).toEqual({ t: 'baile', a: 'instrumento', i: 2 });
    expect(sanear({ t: 'baile', a: 'instrumento', i: 3 })).toBeNull();
    expect(sanear({ t: 'baile', a: 'instrumento' })).toBeNull();
  });
});

describe('spec 027 (parte 2, T29): n6 a poção da Vovó', () => {
  for (const confiar of [true, false])
    it(`as frutas de cada uma, em qualquer ordem; com as três, o caldeirão dá o copo (${confiar ? 'aparelho' : 'nuvem'})`, () => {
      const n = abrir(confiar);
      const p = plano();
      const d = p.dentro;
      // sem a n6 aberta, a hortelã não acende nada
      ir(n, 'ana', p.pontos.hortela[0], p.pontos.hortela[2] + 1.5);
      passos(n, 2);
      tocar(n, 'ana', 'hortela');
      expect(lugares(n, 'ana')).not.toContain(USOS_POCAO[1]);
      for (const q of ['ana', 'bia']) fez(n, q, 'n1', 'n2', 'n3', 'n4', 'n5');
      // a maçã primeiro, depois a hortelã (qualquer ordem)
      ir(n, 'ana', d.macieira[0] + 1.6, d.macieira[2]);
      passos(n, 2);
      let evs = tocar(n, 'ana', 'maca');
      expect(de(evs, 'ana').find((e) => e.e === 'baileFruta')).toEqual({ e: 'baileFruta', quem: 'ana', f: 'maca' });
      ir(n, 'ana', p.pontos.hortela[0], p.pontos.hortela[2] + 1.5);
      passos(n, 2);
      tocar(n, 'ana', 'hortela');
      // no caldeirão sem a uva: só as bolhas (nenhum passo)
      const [cx, , cz] = d.caldeirao;
      ir(n, 'ana', cx, cz + 1.5);
      passos(n, 2);
      evs = tocar(n, 'ana', 'caldeirao');
      expect(de(evs, 'ana').find((e) => e.e === 'baileCaldeirao')).toEqual({ e: 'baileCaldeirao', quem: 'ana' });
      expect(lugares(n, 'ana')).not.toContain(USOS_POCAO[3]);
      // a uva da parreirinha (o toque de sempre) acende a bolinha dela também
      const [px, , pz] = p.pontos.parreira;
      ir(n, 'ana', px, pz + 1.5);
      passos(n, 2);
      tocar(n, 'ana', 'uva');
      expect(lugares(n, 'ana')).toEqual(expect.arrayContaining([...USOS_POCAO.slice(0, 3)]));
      // as frutas são de cada uma: a Bia não tem nenhuma
      expect(lugares(n, 'bia').filter((u) => u.startsWith('pocao:'))).toEqual([]);
      // agora o caldeirão: o copo de poção na mão, e as moedinhas no fim
      ir(n, 'ana', cx, cz + 1.5);
      passos(n, 2);
      evs = tocar(n, 'ana', 'caldeirao');
      expect(de(evs, 'ana').find((e) => e.e === 'baileCaldeirao')).toEqual({ e: 'baileCaldeirao', quem: 'ana', fim: true });
      expect(n.estado.jogadores.get('ana')!.inventario.contar(POCAO_UVA)).toBeGreaterThan(0);
      expect(moedas(de(evs, 'ana'))).toBe(5);
      expect(alma(n, 'ana').feitas).toContain('n6');
      expect(alma(n, 'bia').feitas).not.toContain('n6');
    });
});

describe('spec 027 (parte 2, T29): n7 o desfile', () => {
  for (const confiar of [true, false])
    it(`o cabide, o espelho e a ponta do palco; com amigas, o palco conta para todas no último passo (${confiar ? 'aparelho' : 'nuvem'})`, () => {
      const n = abrir(confiar, ['ana', 'bia', 'cris']);
      const p = plano();
      const d = p.dentro;
      for (const q of ['ana', 'bia', 'cris']) fez(n, q, 'n1', 'n2', 'n3', 'n4', 'n5');
      const passo = (q: string) => alma(n, q).progresso['n7'] ?? 0;
      // vestir pela aparência (a aba) não conta: só o cabide
      vestir(n, 'ana', { id: 'astronauta', cor: 0 });
      expect(passo('ana')).toBe(0);
      vestir(n, 'ana', null);
      // a Ana veste no cabide e se vê no espelho
      const a0 = d.araras[0];
      ir(n, 'ana', a0.x, a0.z + 1.5);
      passos(n, 2);
      tocar(n, 'ana', 'cabide', { i: 0 });
      expect(passo('ana')).toBe(1);
      vestir(n, 'ana', { id: a0.fantasia, cor: 0 });
      ir(n, 'ana', d.espelho.x - 1.6, d.espelho.z);
      passos(n, 2);
      tocar(n, 'ana', 'espelho');
      expect(passo('ana')).toBe(2);
      // a Bia já chegou fantasiada: o espelho conta o vestir e o espelho de uma vez
      vestir(n, 'bia', { id: 'vampirinho-festa', cor: 0 });
      ir(n, 'bia', d.espelho.x - 1.6, d.espelho.z + 0.5);
      passos(n, 2);
      tocar(n, 'bia', 'espelho');
      expect(passo('bia')).toBe(2);
      // a Cris, fantasiada mas sem o espelho, vai ao palco também (num passo antes)
      vestir(n, 'cris', { id: 'bruxinha-festa', cor: 0 });
      const pc = palco();
      // as três no fundo do palco: ainda não é a ponta, nada acontece
      ir(n, 'ana', pc.fundo[0], pc.fundo[1], pc.y);
      ir(n, 'bia', pc.fundo[0] - 1, pc.fundo[1], pc.y);
      ir(n, 'cris', pc.fundo[0] - 2, pc.fundo[1], pc.y);
      let evs = passos(n, 10);
      expect(de(evs, 'ana').some((e) => e.e === 'baileFesta')).toBe(false);
      // a Ana chega à ponta: o desfile começa e conta para as duas no último passo
      ir(n, 'ana', pc.ponta[0], pc.ponta[1], pc.y);
      evs = passos(n, 10);
      const festa = de(evs, 'cris').find((e) => e.e === 'baileFesta');
      expect(festa).toMatchObject({ e: 'baileFesta', tipo: 'desfile' });
      expect(festa?.e === 'baileFesta' && [...festa.quem].sort()).toEqual(['ana', 'bia']);
      expect(moedas(de(evs, 'ana'))).toBe(5);
      expect(moedas(de(evs, 'bia'))).toBe(5);
      expect(moedas(de(evs, 'cris'))).toBe(0);
      expect(n.estado.baile!.vistaDe('cris').fs).toMatchObject({ tipo: 'desfile', quem: ['ana', 'bia'] });
      // a festa acaba sozinha
      passos(n, Math.ceil((DURA_FESTA.desfile + 1) / 0.05));
      expect(n.estado.baile!.vistaDe('ana').fs).toBeUndefined();
    });
});

describe('spec 027 (parte 2, T29): n8 a banda da festa', () => {
  for (const confiar of [true, false])
    it(`o instrumento de uma não some para a outra; o show de quem está no palco com os três (${confiar ? 'aparelho' : 'nuvem'})`, () => {
      const n = abrir(confiar);
      const d = plano().dentro;
      for (const q of ['ana', 'bia']) fez(n, q, 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7');
      const pega = (q: string, i: number) => {
        const it = d.instrumentos[i];
        ir(n, q, it.x, it.z + (i === 2 ? -1.4 : 1.4));
        passos(n, 2);
        return tocar(n, q, 'instrumento', { i });
      };
      // de longe, nada
      ir(n, 'ana', d.instrumentos[0].x + 9, d.instrumentos[0].z);
      passos(n, 2);
      expect(de(tocar(n, 'ana', 'instrumento', { i: 0 }), 'ana').some((e) => e.e === 'baileInstrumento')).toBe(false);
      // a Ana pega o pandeiro: a Bia pega o dela do mesmo lugar (é uma cópia de cada uma)
      expect(de(pega('ana', 0), 'ana').find((e) => e.e === 'baileInstrumento')).toEqual({ e: 'baileInstrumento', quem: 'ana', i: 0 });
      expect(de(pega('bia', 0), 'bia').find((e) => e.e === 'baileInstrumento')).toEqual({ e: 'baileInstrumento', quem: 'bia', i: 0 });
      const inv = (q: string) => n.estado.jogadores.get(q)!.inventario;
      expect(inv('ana').contar(INSTRUMENTOS_BANDA[0])).toBe(1);
      expect(inv('bia').contar(INSTRUMENTOS_BANDA[0])).toBe(1);
      // a Ana pega os outros dois; a Bia, só o pandeiro
      pega('ana', 1);
      let evs = pega('ana', 2);
      expect(moedas(de(evs, 'ana'))).toBe(0);
      const pc = palco();
      ir(n, 'ana', pc.fundo[0], pc.fundo[1], pc.y);
      ir(n, 'bia', pc.fundo[0] - 1, pc.fundo[1], pc.y);
      evs = passos(n, 10);
      expect(de(evs, 'bia').find((e) => e.e === 'baileFesta')).toMatchObject({ tipo: 'show', quem: ['ana'] });
      expect(moedas(de(evs, 'ana'))).toBe(5);
      expect(moedas(de(evs, 'bia'))).toBe(0);
      expect(alma(n, 'ana').feitas).toContain('n8');
      // a banda levou os instrumentos da Ana; a Bia continua com o pandeiro dela
      for (const item of INSTRUMENTOS_BANDA) expect(inv('ana').contar(item)).toBe(0);
      expect(inv('bia').contar(INSTRUMENTOS_BANDA[0])).toBe(1);
      expect(lugares(n, 'bia')).not.toContain(USOS_BANDA[3]);
      // a Bia pega os outros dois e volta ao palco no meio do show: entra nele, sem recomeçar
      const desde = n.estado.baile!.vistaDe('bia').fs!.desde;
      pega('bia', 1);
      pega('bia', 2);
      expect(n.estado.baile!.vistaDe('bia').t - desde).toBeLessThan(DURA_FESTA.show - 1);
      ir(n, 'bia', pc.fundo[0] - 1, pc.fundo[1], pc.y);
      evs = passos(n, 10);
      expect(de(evs, 'bia').find((e) => e.e === 'baileFesta')).toMatchObject({ tipo: 'show', quem: ['bia'], desde, junta: true });
      expect(moedas(de(evs, 'bia'))).toBe(5);
    });
});
