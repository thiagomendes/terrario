import { afterAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { criarNucleo, type Nucleo } from '../../src/nucleo/nucleo';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { Bloco } from '../../src/world/blocks';
import { sanear } from '../../src/nucleo/saneamento';
import type { Comando, EventoNucleo } from '../../src/nucleo/protocolo';
import { VERSAO_REDE } from '../../src/rede/protocolo';
import { almaMundoVazia } from '../../src/jogo/alma';
import { ALTURA_JOGADOR, MEIA_LARGURA, type CaixaSolida } from '../../src/player/fisica';
import { caixasDaPecaBaile } from '../../src/world/baileSolidos';
import { celulaTomadaPeloBaile } from '../../src/world/vilaSolidos';
import { Protecao, protecaoDoMundo } from '../../src/world/protecao';
import { celulasDaConversao } from '../../src/nucleo/baileDentro';
import { caixasDoTrem, lugarNoTrem, naJanelaDoTunel, VOLTA_TREM } from '../../src/jogo/tremBaile';
import { caixasDosBrinquedos } from '../../src/jogo/brinquedosBaile';
import { lugarNoPasseio, noPasseioDaVista, PASSEIOS_BAILE } from '../../src/jogo/passeiosBaile';
import { dentroDoArco } from '../../src/jogo/rinque';
import {
  ALTO_ARCO_BAILE,
  CHAVE_ARCO_BAILE,
  CHAVE_TCHAU,
  FOLGA_TUNEL,
  caixasDosArcos,
  celulasDosArcos,
  foraDosArcos,
  postesDoArco,
} from '../../src/jogo/arcosBaile';

/**
 * Spec 027, parte 3 (T36): as missões dos passeios no núcleo. A n9 (os três arcos de lanternas,
 * de vassoura: a regra das lanternas da n2, acesos para todos e contados por criança) e a n10 (o
 * tchau aos fantasminhas, sentada no trem, na janela do túnel pelo relógio, uma vez por
 * embarque). No aparelho e na nuvem (`confiar: false`), sozinha e com amigos; e o lugar dos arcos
 * na rua e na praça, nas 3 sementes do hash.
 */
const BAILE = obterTema('noite-das-fantasias').mundo;
const SEMENTE = 1337;
const SEMENTES = [1337, 42, 7] as const;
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
/** Abre a festa; `vassoura`: quem já chega na vassoura-patinete. */
function abrir(confiar = true, quem: string[] = ['ana', 'bia'], vassoura: string[] = [], extras?: Record<string, unknown>): Nucleo {
  definirEstiloMundo(BAILE);
  limparPovoados();
  const n = criarNucleo({
    semente: SEMENTE,
    modo: 'criativo',
    versaoMundo: 2,
    confiarNoCliente: confiar,
    depuracao: true,
    dono: quem[0],
    ...(extras ? { dados: { extras } as never } : {}),
  });
  for (const q of quem)
    n.conectar(q, { perfil: { apelido: q, aparencia: vassoura.includes(q) ? { nome: q, vassoura: true } : { nome: q } } });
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
const juntar = (a: Map<string, Ev[]>, b: Map<string, Ev[]>) => {
  for (const [q, l] of b) a.set(q, [...(a.get(q) ?? []), ...l]);
  return a;
};
const plano = (s: number = SEMENTE) => {
  definirEstiloMundo(BAILE);
  return baileDoMundo(s)!;
};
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
const ATE_N8 = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8'];
const cmd = (a: string, extra: Record<string, unknown> = {}) => ({ t: 'baile', a, ...extra }) as unknown as Comando;
const de = (evs: Map<string, Ev[]>, q: string) => evs.get(q) ?? [];
const vista = (n: Nucleo, q: string) => n.estado.baile!.vistaDe(q);
const moedas = (evs: Ev[]) => evs.reduce((s, e) => s + (e.e === 'alma' ? e.ganho.moedas : 0), 0);
const arcosDe = (evs: Ev[]) => evs.filter((e): e is Extract<Ev, { e: 'baileArco' }> => e.e === 'baileArco');
const tchausDe = (evs: Ev[]) => evs.filter((e): e is Extract<Ev, { e: 'baileTchau' }> => e.e === 'baileTchau');
/** A chave que a alma de `quem` contou (o progresso da missão). */
const progresso = (n: Nucleo, quem: string, m: string) => alma(n, quem).progresso[m] ?? 0;

/** Passa pelo arco `i`: de um lado, dentro do vão, do outro lado (em `dx` do meio). */
function passar(n: Nucleo, quem: string, i: number, dx = 0): Map<string, Ev[]> {
  const a = plano().passeios.arcos[i];
  const r = new Map<string, Ev[]>();
  for (const dz of [-2, 0, 2]) {
    ir(n, quem, a.x + dx, a.z + dz);
    juntar(r, passos(n, 2));
  }
  return r;
}

/** O boneco em pé em (x, y, z) entra na caixa? */
const bate = (c: CaixaSolida, x: number, y: number, z: number) =>
  x + MEIA_LARGURA > c[0] && x - MEIA_LARGURA < c[3] && y + ALTURA_JOGADOR > c[1] && y < c[4] && z + MEIA_LARGURA > c[2] && z - MEIA_LARGURA < c[5];
/** As caixas se tocam, com `folga` de cada lado? */
const tocam = (a: CaixaSolida, b: CaixaSolida, folga: number) =>
  a[0] - folga < b[3] && a[3] + folga > b[0] && a[1] < b[4] && a[4] > b[1] && a[2] - folga < b[5] && a[5] + folga > b[2];

describe('spec 027 (T36): os três arcos de lanternas na rua e na praça (3 sementes)', () => {
  for (const s of SEMENTES)
    it(`semente ${s}: só peças, no chão livre, longe das outras peças, o vão livre para passar`, () => {
      const p = plano(s);
      limparPovoados();
      const n = criarNucleo({ semente: s, modo: 'criativo', versaoMundo: 2, confiarNoCliente: true, dono: 'ana' });
      const bloco = (x: number, y: number, z: number) => n.estado.mundo.bloco(x, y, z);
      const arcos = p.passeios.arcos;
      expect(arcos).toHaveLength(3);
      // um na rua e dois na praça (a ordem do caminho de quem desce a rua)
      const dentroDe = (r: { x0: number; z0: number; x1: number; z1: number }, x: number, z: number) =>
        x >= r.x0 && x <= r.x1 + 1 && z >= r.z0 && z <= r.z1 + 1;
      expect(dentroDe(p.zonas.rua, arcos[0].x, arcos[0].z)).toBe(true);
      for (const a of arcos.slice(1)) expect(dentroDe(p.zonas.praca, a.x, a.z)).toBe(true);
      // nenhum bloco: o volume inteiro dos postes, da trave e do vão é ar, em cima da pedrinha lilás
      for (const [x, y, z] of celulasDosArcos(arcos)) expect(bloco(x, y, z), `${x},${y},${z}`).toBe(Bloco.AR);
      for (const a of arcos) {
        for (const [px, pz] of postesDoArco(a)) expect(bloco(Math.floor(px), a.y - 1, Math.floor(pz))).toBe(Bloco.PEDRINHA_LILAS);
        expect(bloco(Math.floor(a.x), a.y - 1, Math.floor(a.z))).toBe(Bloco.PEDRINHA_LILAS);
      }
      // a um bloco (pelo menos) de toda peça da festa, do trem e dos brinquedos
      const outras = [
        ...p.pecas.flatMap((q) => caixasDaPecaBaile(q)),
        ...caixasDoTrem(p.passeios.trem),
        ...caixasDosBrinquedos(p.passeios.carrossel, p.passeios.balanco),
      ];
      const deles = caixasDosArcos(arcos);
      for (const d of deles) for (const o of outras) expect(tocam(d, o, 0.95), `peça ${o} perto do arco ${d}`).toBe(false);
      // e dos moradores no posto (ninguém fica espremido entre o poste e uma parede)
      const postos = [...Object.values(p.pontos.postos), ...p.pontos.vizinhos.map((v) => [v.x, v.y, v.z] as const)];
      for (const a of arcos)
        for (const [px, pz] of postesDoArco(a))
          for (const q of postos) expect(Math.hypot(q[0] - px, q[2] - pz), `morador perto do poste ${px},${pz}`).toBeGreaterThan(1.5);
      // o vão: a criança passa de um lado ao outro, em qualquer ponto do meio, sem bater em nada
      for (const a of arcos)
        for (let dx = -(a.meia - 1.2); dx <= a.meia - 1.2 + 1e-9; dx += 0.4)
          for (let dz = -1.6; dz <= 1.6 + 1e-9; dz += 0.2) {
            const [x, z] = [a.x + dx, a.z + dz];
            for (const k of [...outras, ...deles]) expect(bate(k, x, a.y, z), `${x},${z} bate em ${k}`).toBe(false);
            for (const yy of [a.y, a.y + 1]) expect(bloco(Math.floor(x), yy, Math.floor(z)), `${x},${z}`).toBe(Bloco.AR);
          }
      // (o meio do vão conta como dentro do arco; do lado de fora, não)
      for (const a of arcos) {
        expect(dentroDoArco(a, a.x, a.y, a.z)).toBe(true);
        expect(dentroDoArco(a, a.x, a.y, a.z + 1.5)).toBe(false);
      }
    });

  it('ninguém constrói neles (PASSAGEM), os mundos salvos passam pela conversão 3, os postes seguram', () => {
    const p = plano();
    const arcos = p.passeios.arcos;
    const cels = celulasDosArcos(arcos);
    // (os postes, o vão e a trave, e um bloco de cada lado do vão: 7 de largura, 3 de fundo, 5 de alto)
    expect(cels.length).toBe(3 * 7 * 3 * 5);
    for (const [x, y, z] of cels) expect(protecaoDoMundo(x, y, z, SEMENTE), `${x},${y},${z}`).toBe(Protecao.PASSAGEM);
    // (a rua de fora do arco continua como sempre)
    expect(protecaoDoMundo(Math.floor(arcos[0].x), arcos[0].y, Math.floor(arcos[0].z) + 3, SEMENTE)).toBe(Protecao.LIVRE);
    const chave = ([x, y, z]: readonly number[]) => `${x},${y},${z}`;
    const conv2 = new Set(celulasDaConversao(p, 2).map(chave));
    const conv3 = new Set(celulasDaConversao(p, 3).map(chave));
    for (const k of cels) {
      expect(conv2.has(chave(k)), chave(k)).toBe(true);
      expect(conv3.has(chave(k))).toBe(false);
    }
    for (const a of arcos) {
      for (const [px, pz] of postesDoArco(a)) {
        expect(celulaTomadaPeloBaile(p, Math.floor(px), a.y, Math.floor(pz))).toBe(true);
        expect(celulaTomadaPeloBaile(p, Math.floor(px), a.y + 3, Math.floor(pz))).toBe(true);
      }
      // a trave em cima, o vão embaixo
      expect(celulaTomadaPeloBaile(p, Math.floor(a.x), a.y + Math.floor(ALTO_ARCO_BAILE - 0.5), Math.floor(a.z))).toBe(true);
      for (let yy = a.y; yy < a.y + 3; yy++) expect(celulaTomadaPeloBaile(p, Math.floor(a.x), yy, Math.floor(a.z))).toBe(false);
    }
  });

  it('quem estava salvo dentro de um poste sai para a frente ou para trás do arco, do lado dela', () => {
    const p = plano();
    const a = p.passeios.arcos[0];
    const [[px, pz]] = postesDoArco(a);
    for (const dz of [-0.2, 0.2]) {
      const f = foraDosArcos(p.passeios.arcos, px, a.y, pz + dz)!;
      expect(f).not.toBeNull();
      expect(Math.sign(f[2] - a.z)).toBe(Math.sign(dz));
      for (const k of caixasDosArcos(p.passeios.arcos)) expect(bate(k, f[0], f[1], f[2])).toBe(false);
    }
    expect(foraDosArcos(p.passeios.arcos, a.x, a.y, a.z)).toBeNull();
    // (o núcleo usa a mesma conta na entrada e no salvo)
    const n = abrir(true, ['ana']);
    expect(n.estado.baile!.presoNoPasseio(px, a.y, pz + 0.2)).not.toBeNull();
  });
});

describe('spec 027 (T36): o protocolo', () => {
  it('a rede continua a 23; o tchau passa a limpo, sem nada a mais', () => {
    expect(VERSAO_REDE).toBe(23);
    expect(sanear({ t: 'baile', a: 'tchau', i: 3, x: 1 })).toEqual({ t: 'baile', a: 'tchau' });
  });
});

for (const confiar of [true, false])
  describe(`spec 027 (T36): n9, a volta de vassoura (${confiar ? 'no aparelho' : 'na nuvem'})`, () => {
    it('de vassoura, os três arcos acendem e contam uma vez cada; a pé, nada; 4 moedinhas no fim', () => {
      const n = abrir(confiar, ['ana', 'bia'], ['ana']);
      fez(n, 'ana', ...ATE_N8);
      fez(n, 'bia', ...ATE_N8);
      passos(n, 12);
      // a pé (a Bia), o arco não acende
      let evs = passar(n, 'bia', 0);
      expect(arcosDe(de(evs, 'bia'))).toEqual([]);
      expect(vista(n, 'bia').ar).toBeUndefined();
      // de vassoura (a Ana): acende para todos e conta para ela
      evs = passar(n, 'ana', 0);
      expect(arcosDe(de(evs, 'bia'))).toEqual([{ e: 'baileArco', i: 0, quem: 'ana', acendeu: true, conta: true }]);
      expect(vista(n, 'bia').ar).toEqual([true, false, false]);
      expect(vista(n, 'ana').am).toEqual([0]);
      expect(vista(n, 'bia').am).toBeUndefined();
      expect(progresso(n, 'ana', 'n9')).toBe(1);
      // voltar ao vão pisca uma vez (não conta); parada e andando dentro dele, nada mais
      ir(n, 'ana', plano().passeios.arcos[0].x, plano().passeios.arcos[0].z);
      evs = passos(n, 3);
      expect(arcosDe(de(evs, 'ana'))).toEqual([{ e: 'baileArco', i: 0, quem: 'ana' }]);
      evs = passos(n, 3);
      ir(n, 'ana', plano().passeios.arcos[0].x + 0.5, plano().passeios.arcos[0].z + 0.2);
      juntar(evs, passos(n, 3));
      expect(arcosDe(de(evs, 'ana'))).toEqual([]);
      ir(n, 'ana', plano().passeios.arcos[0].x, plano().passeios.arcos[0].z + 2);
      passos(n, 2);
      evs = passar(n, 'ana', 0, 1);
      expect(arcosDe(de(evs, 'ana'))).toEqual([{ e: 'baileArco', i: 0, quem: 'ana' }]);
      expect(progresso(n, 'ana', 'n9')).toBe(1);
      // os outros dois: a missão acaba e as moedinhas vêm no fim
      evs = passar(n, 'ana', 1);
      juntar(evs, passar(n, 'ana', 2));
      juntar(evs, passos(n, 5));
      expect(arcosDe(de(evs, 'ana')).map((e) => [e.i, !!e.conta])).toEqual([
        [1, true],
        [2, true],
      ]);
      expect(alma(n, 'ana').feitas).toContain('n9');
      expect(moedas(de(evs, 'ana'))).toBe(4);
      expect(vista(n, 'ana').ar).toEqual([true, true, true]);
    });

    it('o arco aceso por um conta para o outro e pisca; cada um com a rodada dele', () => {
      const n = abrir(confiar, ['ana', 'bia'], ['ana', 'bia']);
      fez(n, 'ana', ...ATE_N8);
      fez(n, 'bia', ...ATE_N8);
      passos(n, 12);
      passar(n, 'ana', 0);
      passar(n, 'ana', 1);
      // a Bia passa no arco 0, já aceso pela Ana: conta para ela e pisca (sem acender de novo)
      const evs = passar(n, 'bia', 0);
      expect(arcosDe(de(evs, 'ana'))).toEqual([{ e: 'baileArco', i: 0, quem: 'bia', conta: true }]);
      expect(vista(n, 'bia').am).toEqual([0]);
      expect(vista(n, 'ana').am).toEqual([0, 1]);
      expect(progresso(n, 'bia', 'n9')).toBe(1);
      expect(progresso(n, 'ana', 'n9')).toBe(2);
    });

    it('sem a n9 aberta, a vassoura acende o arco e não conta (nada de XP por passar)', () => {
      const n = abrir(confiar, ['ana'], ['ana']);
      passos(n, 12);
      const xp = alma(n, 'ana').livro.xp;
      const evs = passar(n, 'ana', 2);
      expect(arcosDe(de(evs, 'ana'))).toEqual([{ e: 'baileArco', i: 2, quem: 'ana', acendeu: true }]);
      expect(progresso(n, 'ana', 'n9')).toBe(0);
      expect(alma(n, 'ana').livro.xp).toBe(xp);
      expect(vista(n, 'ana').am).toBeUndefined();
    });

    it('sentada no carrossel ou no trem, ninguém passa por arco; o mundo salvo guarda os arcos acesos', () => {
      const n = abrir(confiar, ['ana'], ['ana']);
      fez(n, 'ana', ...ATE_N8);
      passos(n, 12);
      passar(n, 'ana', 0);
      passar(n, 'ana', 1);
      const salvo = n.estado.baile!.salvar() as { n9?: { a?: boolean[]; c?: Record<string, number[]> } };
      expect(salvo.n9).toEqual({ a: [true, true, false], c: { ana: [0, 1] } });
      const m = abrir(confiar, ['ana'], ['ana'], { baile: salvo });
      fez(m, 'ana', ...ATE_N8);
      passos(m, 2);
      expect(vista(m, 'ana').ar).toEqual([true, true, false]);
      expect(vista(m, 'ana').am).toEqual([0, 1]);
      // (um salvo mexido não cria arco nem criança)
      const mexido = abrir(confiar, ['ana'], [], { baile: { n9: { a: [true, 'x', true, true], c: { ana: [0, 9, -1, 1.5, 0], ['x'.repeat(80)]: [1] } } } });
      expect(vista(mexido, 'ana').ar).toEqual([true, false, true]);
      expect(vista(mexido, 'ana').am).toEqual([0]);
    });

    it('n9 escolhida de novo: com a amiga no meio nada se apaga; sozinha, os arcos se apagam e a rodada recomeça', () => {
      const n = abrir(confiar, ['ana', 'bia'], ['ana', 'bia']);
      // a Ana acabou a lista: a n9 é o bis dela (volta aberta); a Bia está no meio da n9
      fez(n, 'ana', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n10');
      fez(n, 'bia', ...ATE_N8);
      alma(n, 'ana').progresso['n9'] = 0;
      // (o bis anda em roda: n2, n7, n9, n10; a vez dela é a n9)
      alma(n, 'ana').bis = 2;
      passos(n, 12);
      for (const i of [0, 1, 2]) passar(n, 'ana', i);
      passar(n, 'bia', 0);
      expect(vista(n, 'ana').am).toEqual([0, 1, 2]);
      n.comando('ana', { t: 'almaFixar', missao: 'n9' } as Comando);
      passos(n, 2);
      expect(vista(n, 'ana').am).toBeUndefined();
      expect(vista(n, 'bia').ar).toEqual([true, true, true]);
      // a Bia, no meio da rodada, escolhe de novo: nada muda para ela
      n.comando('bia', { t: 'almaFixar', missao: 'n9' } as Comando);
      passos(n, 2);
      expect(vista(n, 'bia').am).toEqual([0]);
      // a Ana sozinha na sala, de novo do zero: os arcos se apagam para o recomeço
      n.desconectar('bia');
      n.comando('ana', { t: 'almaFixar', missao: null } as Comando);
      passos(n, 2);
      n.comando('ana', { t: 'almaFixar', missao: 'n9' } as Comando);
      passos(n, 2);
      expect(vista(n, 'ana').ar).toBeUndefined();
      const evs = passar(n, 'ana', 1);
      expect(arcosDe(de(evs, 'ana'))).toEqual([{ e: 'baileArco', i: 1, quem: 'ana', acendeu: true, conta: true }]);
    });
  });

// ------------------------------------------------------------------ n10: o tchau no túnel
const trem = () => plano().passeios.trem;
const tempo = (n: Nucleo) => n.estado.baile!.vistaDe('ana').t;
const lugar = (n: Nucleo, q: string) => noPasseioDaVista(n.estado.baile!.vistaDe(q).pa, q);
function naEstacao(n: Nucleo, quem: string, k = 0): void {
  const [x, y, z] = trem().saida;
  ir(n, quem, x - 2 + k, z, y);
}
/** Os passos, com a tela de cada um seguindo o lugar dela (como o aparelho faz). */
function andar(n: Nucleo, k: number, quem: string[] = ['ana', 'bia']): Map<string, Ev[]> {
  const r = new Map<string, Ev[]>();
  for (let i = 0; i < k; i++) {
    const t = tempo(n);
    for (const q of quem) {
      if (!n.estado.jogadores.has(q)) continue;
      const s = lugar(n, q);
      const l = s ? lugarNoPasseio(plano(), s, t) : null;
      if (l) n.comando(q, tel(l.x, l.y, l.z));
    }
    n.passo();
    for (const [q, f] of n.quadros()) {
      const evs = f.eventos ?? [];
      r.set(q, [...(r.get(q) ?? []), ...evs]);
      for (const e of evs) if (e.e === 'baileDesceu' && e.quem === q) n.comando(q, tel(e.x, e.y, e.z));
    }
  }
  return r;
}
const segundos = (s: number) => Math.max(0, Math.ceil(s / 0.05));
/** Quando o lugar `i` da volta `vez` entra e sai da janela do túnel (o relógio do núcleo). */
function janela(i: number, vez: number): [number, number] {
  let a = Infinity;
  let b = -Infinity;
  for (let t = vez; t <= vez + VOLTA_TREM; t += 0.01) {
    const l = lugarNoTrem(trem(), i, t, vez);
    if (!naJanelaDoTunel(trem(), l.x, l.z)) continue;
    a = Math.min(a, t);
    b = Math.max(b, t);
  }
  return [a, b];
}
/** Senta no trem da estação e anda até `antes` s antes de o lugar dela entrar na janela. */
function embarcar(n: Nucleo, quem: string[]): { vez: number; janelas: Map<string, [number, number]> } {
  quem.forEach((q, k) => naEstacao(n, q, k));
  andar(n, 2, quem);
  for (const q of quem) n.comando(q, cmd('sentar', { b: 0 }));
  andar(n, 1, quem);
  const vez = lugar(n, quem[0])!.vez;
  return { vez, janelas: new Map(quem.map((q) => [q, janela(lugar(n, q)!.i, vez)])) };
}
/** Anda até o relógio do núcleo chegar em `t`. */
const ate = (n: Nucleo, t: number, quem: string[] = ['ana', 'bia']) => andar(n, segundos(t - tempo(n)), quem);
/** Manda o tchau e espera o limite de toques passar. */
function tchau(n: Nucleo, quem: string, todos: string[] = ['ana', 'bia']): Map<string, Ev[]> {
  n.comando(quem, cmd('tchau'));
  return andar(n, 1, todos);
}

for (const confiar of [true, false])
  describe(`spec 027 (T36): n10, o tchau aos fantasminhas (${confiar ? 'no aparelho' : 'na nuvem'})`, () => {
    it('três embarques: na janela do túnel o tchau conta uma vez por volta; fora dela, nada; 4 moedinhas no fim', () => {
      const n = abrir(confiar, ['ana']);
      fez(n, 'ana', ...ATE_N8);
      andar(n, 12, ['ana']);
      let total = 0;
      for (let volta = 0; volta < 3; volta++) {
        const { vez, janelas } = embarcar(n, ['ana']);
        const [a, b] = janelas.get('ana')!;
        // a janela dura pelo menos 4 s
        expect(b - a).toBeGreaterThanOrEqual(4);
        // antes da janela, o tchau não vale (nem o fantasminha acena)
        ate(n, a - 1.5, ['ana']);
        let evs = tchau(n, 'ana', ['ana']);
        expect(tchausDe(de(evs, 'ana'))).toEqual([]);
        // na janela: o fantasminha acena e conta
        ate(n, (a + b) / 2, ['ana']);
        evs = tchau(n, 'ana', ['ana']);
        total += moedas(de(evs, 'ana'));
        expect(tchausDe(de(evs, 'ana'))).toEqual([{ e: 'baileTchau', quem: 'ana', conta: true }]);
        expect(vista(n, 'ana').tv).toBe(vez);
        // (as moedinhas só no fim, na terceira volta)
        expect(total).toBe(volta < 2 ? 0 : 4);
        // o segundo tchau da mesma volta: acena de novo, e não conta
        andar(n, 22, ['ana']);
        evs = tchau(n, 'ana', ['ana']);
        expect(tchausDe(de(evs, 'ana'))).toEqual([{ e: 'baileTchau', quem: 'ana' }]);
        // o resto da volta, até descer na estação
        evs = ate(n, vez + VOLTA_TREM + 0.5, ['ana']);
        total += moedas(de(evs, 'ana'));
        expect(lugar(n, 'ana')).toBeNull();
        if (volta < 2) expect(progresso(n, 'ana', 'n10')).toBe(volta + 1);
      }
      total += moedas(de(andar(n, 5, ['ana']), 'ana'));
      expect(alma(n, 'ana').feitas).toContain('n10');
      expect(total).toBe(4);
    });

    it('o "acenar" da roda vale o mesmo, sentada no trem, na janela', () => {
      const n = abrir(confiar, ['ana']);
      fez(n, 'ana', ...ATE_N8);
      andar(n, 12, ['ana']);
      const { vez, janelas } = embarcar(n, ['ana']);
      const [a, b] = janelas.get('ana')!;
      ate(n, (a + b) / 2, ['ana']);
      n.comando('ana', sanear({ t: 'gesto', id: 7, gesto: 'acenar' }) as Comando);
      const evs = andar(n, 1, ['ana']);
      expect(tchausDe(de(evs, 'ana'))).toEqual([{ e: 'baileTchau', quem: 'ana', conta: true }]);
      expect(progresso(n, 'ana', 'n10')).toBe(1);
      expect(vista(n, 'ana').tv).toBe(vez);
      // (outro gesto, não)
      andar(n, 20, ['ana']);
      n.comando('ana', sanear({ t: 'gesto', id: 8, gesto: 'pular' }) as Comando);
      expect(tchausDe(de(andar(n, 1, ['ana']), 'ana'))).toEqual([]);
    });

    it('dois no mesmo trem: cada um com a volta dele (o tchau de um não conta para o outro)', () => {
      const n = abrir(confiar, ['ana', 'bia']);
      fez(n, 'ana', ...ATE_N8);
      fez(n, 'bia', ...ATE_N8);
      andar(n, 12);
      const { janelas } = embarcar(n, ['ana', 'bia']);
      const [a, b] = janelas.get('ana')!;
      const [c, d] = janelas.get('bia')!;
      ate(n, Math.max(a, c) + 0.5);
      expect(Math.max(a, c) + 0.5).toBeLessThan(Math.min(b, d));
      let evs = tchau(n, 'ana');
      // a Bia vê o fantasminha acenar para a Ana; a volta dela não andou
      expect(tchausDe(de(evs, 'bia'))).toEqual([{ e: 'baileTchau', quem: 'ana', conta: true }]);
      expect(progresso(n, 'bia', 'n10')).toBe(0);
      andar(n, 22);
      evs = tchau(n, 'bia');
      expect(tchausDe(de(evs, 'ana'))).toEqual([{ e: 'baileTchau', quem: 'bia', conta: true }]);
      expect(progresso(n, 'ana', 'n10')).toBe(1);
      expect(progresso(n, 'bia', 'n10')).toBe(1);
    });

    it('em pé, na fila do trem, ou no carrossel, o tchau não vale; sem a n10, o fantasminha acena e não conta', () => {
      const n = abrir(confiar, ['ana', 'bia']);
      fez(n, 'ana', ...ATE_N8);
      andar(n, 12);
      // em pé, perto do túnel (fora da cerca, do lado de fora)
      const tun = trem().tunel;
      ir(n, 'ana', (tun.x0 + tun.x1) / 2, trem().trilho.cz + trem().trilho.raio + 3);
      andar(n, 2);
      expect(tchausDe(de(tchau(n, 'ana'), 'ana'))).toEqual([]);
      // sentada no carrossel (o trem andando, mas ela não está nele): nada
      const c = plano().passeios.carrossel;
      ir(n, 'ana', c.x, c.z + c.beira + 1.2, c.y);
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: PASSEIOS_BAILE.indexOf('carrossel') }));
      andar(n, 2);
      expect(lugar(n, 'ana')).toMatchObject({ b: 'carrossel' });
      andar(n, segundos(6));
      expect(tchausDe(de(tchau(n, 'ana'), 'ana'))).toEqual([]);
      n.comando('ana', cmd('sair'));
      andar(n, 2);
      expect(lugar(n, 'ana')).toBeNull();
      // a Bia (sem a n10 aberta) no trem: o fantasminha acena e nada conta
      const { janelas } = embarcar(n, ['bia']);
      const [a, b] = janelas.get('bia')!;
      // a Ana chega com o trem fora: fica na fila da estação; o tchau dela não vale
      ate(n, a - 3);
      naEstacao(n, 'ana', 2);
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: 0 }));
      andar(n, 22);
      expect(lugar(n, 'ana')).not.toBeNull();
      ate(n, (a + b) / 2);
      expect(tchausDe(de(tchau(n, 'ana'), 'ana'))).toEqual([]);
      andar(n, 22);
      const evs = tchau(n, 'bia');
      expect(tchausDe(de(evs, 'bia'))).toEqual([{ e: 'baileTchau', quem: 'bia' }]);
      expect(progresso(n, 'bia', 'n10')).toBe(0);
      expect(vista(n, 'bia').tv).toBeUndefined();
    });

    it('a folga do pedido que viaja: até 0,8 s depois de sair da janela ainda conta; 1,5 s depois, não', () => {
      for (const [depois, conta] of [
        [FOLGA_TUNEL.atraso - 0.15, true],
        [1.5, false],
      ] as const) {
        const n = abrir(confiar, ['ana']);
        fez(n, 'ana', ...ATE_N8);
        andar(n, 12, ['ana']);
        const { janelas } = embarcar(n, ['ana']);
        const [, b] = janelas.get('ana')!;
        ate(n, b + depois, ['ana']);
        const evs = tchau(n, 'ana', ['ana']);
        expect(tchausDe(de(evs, 'ana')).length, `${depois}`).toBe(conta ? 1 : 0);
        expect(progresso(n, 'ana', 'n10')).toBe(conta ? 1 : 0);
      }
    });
  });

describe('spec 027 (T36): as chaves', () => {
  it('a n9 e a n10 contam pelas chaves do núcleo', () => {
    expect(CHAVE_ARCO_BAILE).toBe('vassoura:arco');
    expect(CHAVE_TCHAU).toBe('tchau:fantasminha');
  });
});
