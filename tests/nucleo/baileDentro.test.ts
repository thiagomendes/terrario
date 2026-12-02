import { afterAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { criarNucleo, type Nucleo } from '../../src/nucleo/nucleo';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO, indice, TAM_X, TAM_Z } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { Bloco } from '../../src/world/blocks';
import { empacotar } from '../../src/world/edicoes';
import { sanear } from '../../src/nucleo/saneamento';
import type { Comando, EventoNucleo } from '../../src/nucleo/protocolo';
import { VERSAO_REDE } from '../../src/rede/protocolo';
import { idDoBloco } from '../../src/jogo/itens';
import { metaDoMovel } from '../../src/jogo/moveis';
import { DESCIDA_TORRE, ESPACO_TORRE, SUBIDA_TORRE, celulasDoTubo, lugarNaTorreDe } from '../../src/jogo/torreBaile';
import { VERSAO_DENTRO_BAILE } from '../../src/nucleo/baileDentro';
import { MAX_DEVOLVER } from '../../src/nucleo/baile';

/**
 * Spec 027, parte 2 (T26 a T28) no núcleo: o cabide da Loja (a fantasia inteira pela arara, e
 * tocar de novo volta a de antes), a torre num toque (a vez de cada um, quem vai para longe solta,
 * a queda não machuca, quem sai no meio volta ao pé da escada) e a conversão dos mundos da parte 1
 * (o que estava no caminho volta para a mochila do dono, também do dono que não está na sala). No
 * aparelho e na nuvem (`confiar: false`).
 */
const BAILE = obterTema('noite-das-fantasias').mundo;
const SEMENTE = 1337;
afterAll(() => {
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
});

function tel(x: number, y: number, z: number, quedas: number[] = []): Comando {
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
    quedas,
    pulos: 0,
    golpes: 0,
    slot: 0,
  };
}
interface Abrir {
  confiar?: boolean;
  quem?: string[];
  modo?: 'criativo' | 'sobrevivencia';
  dados?: Record<string, unknown>;
  salvos?: Record<string, { pos: { x: number; y: number; z: number; yaw: number; pitch: number } }>;
}
function abrir({ confiar = true, quem = ['ana', 'bia'], modo = 'criativo', dados, salvos }: Abrir = {}): Nucleo {
  definirEstiloMundo(BAILE);
  limparPovoados();
  const n = criarNucleo({
    semente: SEMENTE,
    modo,
    versaoMundo: 2,
    confiarNoCliente: confiar,
    depuracao: true,
    dono: 'ana',
    ...(dados ? { dados: dados as never } : {}),
  });
  for (const q of quem)
    n.conectar(q, { perfil: { apelido: q, aparencia: {} }, ...(salvos?.[q] ? { salvo: salvos[q] as never } : {}) });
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
function ir(n: Nucleo, quem: string, x: number, z: number, y = plano().h + 1, quedas: number[] = []): void {
  n.estado.jogadores.get(quem)!.saltoPermitido = true;
  n.comando(quem, tel(x, y, z, quedas));
}
const cmd = (a: string, extra: Record<string, unknown> = {}) => ({ t: 'baile', a, ...extra }) as unknown as Comando;
function tocar(n: Nucleo, quem: string, a: string, extra: Record<string, unknown> = {}): Map<string, Ev[]> {
  n.comando(quem, cmd(a, extra));
  return passos(n, 22);
}
const de = (evs: Map<string, Ev[]>, q: string) => evs.get(q) ?? [];
const cabides = (evs: Ev[]) => evs.filter((e) => e.e === 'baileCabide');
/** O aparelho veste (a aparência como sempre; o núcleo aceita uma a cada 0,5 s). */
const vestir = (n: Nucleo, quem: string, fantasia: { id: string; cor: number } | null) => {
  n.comando(quem, { t: 'aparencia', aparencia: fantasia ? { fantasia } : {} } as unknown as Comando);
  passos(n, 14);
};
const tempo = (n: Nucleo) => n.estado.baile!.vistaDe('ana').t;

describe('spec 027 (parte 2): o protocolo', () => {
  it('a rede é a 21 ou mais nova (a 041 subiu para a 22), e o cabide e a torre passam a limpo', () => {
    expect(VERSAO_REDE).toBeGreaterThanOrEqual(21);
    for (let i = 0; i <= 5; i++) expect(sanear({ t: 'baile', a: 'cabide', i, x: 1 })).toEqual({ t: 'baile', a: 'cabide', i });
    expect(sanear({ t: 'baile', a: 'cabide', i: 6 })).toBeNull();
    expect(sanear({ t: 'baile', a: 'cabide', i: 1.5 })).toBeNull();
    expect(sanear({ t: 'baile', a: 'cabide' })).toBeNull();
    expect(sanear({ t: 'baile', a: 'torre', desde: 0, x: 3 })).toEqual({ t: 'baile', a: 'torre' });
  });
});

describe('spec 027 (parte 2): o órgão do castelinho', () => {
  for (const confiar of [true, false])
    it(`a nota de perto toca para todos; de longe, nada (${confiar ? 'aparelho' : 'nuvem'})`, () => {
      expect(sanear({ t: 'baile', a: 'orgao', i: 7, x: 1 })).toEqual({ t: 'baile', a: 'orgao', i: 7 });
      expect(sanear({ t: 'baile', a: 'orgao', i: 8 })).toBeNull();
      expect(sanear({ t: 'baile', a: 'orgao', i: -1 })).toBeNull();
      const n = abrir({ confiar });
      const o = plano().dentro.orgao;
      // de longe (da porta do castelinho) não toca
      ir(n, 'ana', o.x, o.z - 9);
      passos(n, 2);
      expect(de(tocar(n, 'ana', 'orgao', { i: 2 }), 'ana').some((e) => e.e === 'baileOrgao')).toBe(false);
      // de perto: a Ana toca e a Bia (longe dali) também recebe a nota
      ir(n, 'ana', o.x, o.z - 1.5);
      passos(n, 2);
      const evs = tocar(n, 'ana', 'orgao', { i: 4 });
      for (const q of ['ana', 'bia'])
        expect(de(evs, q).filter((e) => e.e === 'baileOrgao')).toEqual([{ e: 'baileOrgao', quem: 'ana', i: 4 }]);
    });
});

describe('spec 027 (parte 2): o cabide da Loja', () => {
  for (const confiar of [true, false])
    it(`cada arara veste a fantasia inteira, e tocar de novo volta a de antes (${confiar ? 'aparelho' : 'nuvem'})`, () => {
      const n = abrir({ confiar });
      const araras = plano().dentro.araras;
      const a0 = araras[0];
      const a1 = araras[1];
      // de longe (da porta da loja) não veste
      const [lx, , lz] = plano().pontos.loja;
      ir(n, 'ana', lx - 2, lz);
      passos(n, 2);
      expect(cabides(de(tocar(n, 'ana', 'cabide', { i: 0 }), 'ana'))).toEqual([]);
      // ela vinha de princesa: a arara dos chapéus veste a Bruxinha, só para ela
      vestir(n, 'ana', { id: 'astronauta', cor: 1 });
      ir(n, 'ana', a0.x - 1.5, a0.z);
      passos(n, 2);
      let evs = tocar(n, 'ana', 'cabide', { i: 0 });
      expect(cabides(de(evs, 'ana'))).toEqual([{ e: 'baileCabide', quem: 'ana', i: 0, f: { id: 'bruxinha-festa', cor: 0 } }]);
      // (a amiga recebe o mesmo evento, mas só a dona aplica)
      expect(cabides(de(evs, 'bia'))[0]).toMatchObject({ quem: 'ana' });
      vestir(n, 'ana', { id: 'bruxinha-festa', cor: 0 });
      // de uma arara para outra (a das capas): o "antes" continua a princesa
      ir(n, 'ana', a1.x, a1.z + 1.5);
      passos(n, 2);
      evs = tocar(n, 'ana', 'cabide', { i: 1 });
      expect(cabides(de(evs, 'ana'))[0]).toMatchObject({ i: 1, f: { id: 'vampirinho-festa', cor: 0 } });
      vestir(n, 'ana', { id: 'vampirinho-festa', cor: 0 });
      // a mesma arara de novo: tira, e volta a princesa
      evs = tocar(n, 'ana', 'cabide', { i: 1 });
      expect(cabides(de(evs, 'ana'))).toEqual([{ e: 'baileCabide', quem: 'ana', i: 1, f: { id: 'astronauta', cor: 1 }, tirou: true }]);
      vestir(n, 'ana', { id: 'astronauta', cor: 1 });
      // sem fantasia antes: tirar volta a nenhuma
      vestir(n, 'ana', null);
      evs = tocar(n, 'ana', 'cabide', { i: 1 });
      expect(cabides(de(evs, 'ana'))[0]).toMatchObject({ f: { id: 'vampirinho-festa' } });
      vestir(n, 'ana', { id: 'vampirinho-festa', cor: 0 });
      evs = tocar(n, 'ana', 'cabide', { i: 1 });
      expect(cabides(de(evs, 'ana'))[0]).toMatchObject({ f: null, tirou: true });
    });

  it('o "antes" do cabide vai salvo com o mundo: recarregado, tocar de novo volta a fantasia de antes', () => {
    const n = abrir({ confiar: false, quem: ['ana'] });
    const a0 = plano().dentro.araras[0];
    vestir(n, 'ana', { id: 'astronauta', cor: 2 });
    ir(n, 'ana', a0.x, a0.z + 1.5);
    passos(n, 2);
    expect(cabides(de(tocar(n, 'ana', 'cabide', { i: 0 }), 'ana'))[0]).toMatchObject({ f: { id: 'bruxinha-festa' } });
    const salvo = n.salvar();
    expect((salvo.extras['baile'] as { ac: unknown }).ac).toEqual({ ana: { id: 'astronauta', cor: 2 } });
    // a página recarregou (o aparelho gravou a Bruxinha): o mesmo mundo, outro núcleo
    const m = abrir({ confiar: false, quem: ['ana'], dados: { versao: 1, hora: 0.3, edicoes: salvo.edicoes, extras: salvo.extras } });
    vestir(m, 'ana', { id: 'bruxinha-festa', cor: 0 });
    ir(m, 'ana', a0.x, a0.z + 1.5);
    passos(m, 2);
    expect(cabides(de(tocar(m, 'ana', 'cabide', { i: 0 }), 'ana'))[0]).toMatchObject({ f: { id: 'astronauta', cor: 2 }, tirou: true });
  });

  it('as seis araras são as fantasias do tema que existem (a Gatinha e o Morceguinho também)', () => {
    const n = abrir();
    const araras = plano().dentro.araras;
    for (const [i, a] of araras.entries()) {
      ir(n, 'ana', a.x + (a.dir === 3 ? -1.5 : 0), a.z + (a.dir === 0 ? 1.5 : a.dir === 2 ? -1.5 : 0));
      passos(n, 2);
      vestir(n, 'ana', null);
      const e = cabides(de(tocar(n, 'ana', 'cabide', { i }), 'ana'))[0];
      expect(e, `arara ${i}`).toMatchObject({ f: { id: a.fantasia } });
      // e o núcleo aceita a fantasia na aparência
      vestir(n, 'ana', e.e === 'baileCabide' ? e.f : null);
      expect((n.estado.jogadores.get('ana')!.perfil.aparencia as { fantasia?: { id: string } }).fantasia?.id).toBe(a.fantasia);
    }
  });
});

describe('spec 027 (parte 2): a torre num toque', () => {
  for (const confiar of [true, false])
    it(`o pé da escada põe no passeio; a amiga espera 1,5 s; no fim, solta (${confiar ? 'aparelho' : 'nuvem'})`, () => {
      const n = abrir({ confiar });
      const p = plano();
      const [px, , pz] = p.dentro.torre.pe;
      // de longe não sobe
      ir(n, 'ana', px - 6, pz);
      passos(n, 2);
      tocar(n, 'ana', 'torre');
      expect(n.estado.baile!.torre().size).toBe(0);
      // a Ana sobe; a Bia, logo depois, começa 1,5 s depois dela
      ir(n, 'ana', px, pz);
      ir(n, 'bia', px - 0.5, pz + 0.5);
      passos(n, 2);
      n.comando('ana', cmd('torre'));
      n.comando('bia', cmd('torre'));
      passos(n, 1);
      const tr = n.estado.baile!.vistaDe('bia').tr!;
      expect(Object.keys(tr).sort()).toEqual(['ana', 'bia']);
      expect(tr.bia - tr.ana).toBeCloseTo(ESPACO_TORRE, 5);
      // tocar de novo no meio não recomeça
      const desdeAna = tr.ana;
      tocar(n, 'ana', 'torre');
      expect(n.estado.baile!.torre().get('ana')).toBe(desdeAna);
      // as duas vão no caminho (a tela manda a posição do trilho); no fim, soltam
      const anda = () => {
        const t = tempo(n);
        const v = n.estado.baile!.vistaDe('ana').tr;
        for (const q of ['ana', 'bia']) {
          const l = lugarNaTorreDe(p, v, q, t);
          if (l) n.comando(q, tel(l.x, l.y, l.z));
        }
        passos(n, 1);
      };
      const dura = SUBIDA_TORRE + DESCIDA_TORRE;
      while (tempo(n) < desdeAna + dura - 0.2) anda();
      expect(n.estado.baile!.torre().has('ana')).toBe(true);
      while (tempo(n) < desdeAna + dura + ESPACO_TORRE + 0.3) anda();
      expect(n.estado.baile!.torre().size).toBe(0);
      expect(n.estado.baile!.vistaDe('ana').tr).toBeUndefined();
    });

  it('quem espera a vez não tem a folga da queda; saiu de perto do pé, sai da fila e devolve a vez', () => {
    const n = abrir({ confiar: false, modo: 'sobrevivencia', quem: ['ana', 'bia', 'caio'] });
    const p = plano();
    const [px, , pz] = p.dentro.torre.pe;
    for (const q of ['ana', 'bia', 'caio']) ir(n, q, px, pz);
    passos(n, 2);
    n.comando('ana', cmd('torre'));
    n.comando('bia', cmd('torre'));
    n.comando('caio', cmd('torre'));
    passos(n, 1);
    const fila = n.estado.baile!.torre();
    const [ana, bia, caio] = [fila.get('ana')!, fila.get('bia')!, fila.get('caio')!];
    expect(caio - ana).toBeCloseTo(2 * ESPACO_TORRE, 5);
    // a Bia, esperando a vez, não está no passeio: uma queda ali machuca
    expect(n.estado.baile!.naTorre('ana')).toBe(true);
    expect(n.estado.baile!.naTorre('bia')).toBe(false);
    // ela sai de perto do pé antes da vez: sai da fila (sem folga) e o Caio anda para a frente
    const nas = p.nascimento;
    const vidaBia = n.estado.jogadores.get('bia')!.sobrevivencia.estado.vida;
    ir(n, 'bia', nas.x, nas.z);
    passos(n, 2);
    const depois = n.estado.baile!.torre();
    expect(depois.has('bia')).toBe(false);
    expect(n.estado.baile!.naTorre('bia')).toBe(false);
    expect(depois.get('caio')).toBeCloseTo(Math.max(tempo(n), ana + ESPACO_TORRE), 1);
    expect(depois.get('caio')!).toBeLessThan(caio);
    expect(depois.get('caio')!).toBeLessThanOrEqual(Math.max(tempo(n), bia));
    // longe, a queda de quem saiu da fila machuca como sempre
    passos(n, Math.ceil(2 / 0.05));
    n.comando('bia', tel(nas.x, p.h + 1, nas.z, [12]));
    passos(n, 2);
    expect(n.estado.jogadores.get('bia')!.sobrevivencia.estado.vida).toBeLessThan(vidaBia);
    // quem chega agora entra depois do Caio
    ir(n, 'bia', px, pz);
    passos(n, 2);
    tocar(n, 'bia', 'torre');
    const fim = n.estado.baile!.torre();
    expect(fim.get('bia')! - fim.get('caio')!).toBeCloseTo(ESPACO_TORRE, 5);
  });

  it('quem vai para longe por outro caminho solta o passeio', () => {
    const n = abrir({ confiar: false });
    const [px, , pz] = plano().dentro.torre.pe;
    ir(n, 'ana', px, pz);
    passos(n, 2);
    tocar(n, 'ana', 'torre');
    expect(n.estado.baile!.torre().has('ana')).toBe(true);
    // (pulou para perto da praça)
    const nas = plano().nascimento;
    ir(n, 'ana', nas.x, nas.z);
    passos(n, 4);
    expect(n.estado.baile!.torre().has('ana')).toBe(false);
  });

  it('na sobrevivência, a queda no passeio não machuca; fora dele, machuca', () => {
    const n = abrir({ confiar: false, modo: 'sobrevivencia', quem: ['ana'] });
    const p = plano();
    const [px, , pz] = p.dentro.torre.pe;
    const vida = () => n.estado.jogadores.get('ana')!.sobrevivencia.estado.vida;
    ir(n, 'ana', px, pz);
    passos(n, 2);
    tocar(n, 'ana', 'torre');
    const antes = vida();
    const v = n.estado.baile!.vistaDe('ana').tr;
    const l = lugarNaTorreDe(p, v, 'ana', tempo(n))!;
    n.comando('ana', tel(l.x, l.y, l.z, [12]));
    passos(n, 2);
    expect(vida()).toBe(antes);
    // longe do passeio (fora da torre), a mesma queda machuca
    const nas = p.nascimento;
    ir(n, 'ana', nas.x, nas.z);
    passos(n, 4);
    expect(n.estado.baile!.torre().has('ana')).toBe(false);
    passos(n, Math.ceil(2 / 0.05));
    n.comando('ana', tel(nas.x, p.h + 1, nas.z, [12]));
    passos(n, 2);
    expect(vida()).toBeLessThan(antes);
  });

  it('quem sai do mundo no meio do passeio volta ao pé da escada (e quem estava salva no ar também)', () => {
    const n = abrir({ confiar: false });
    const p = plano();
    const pe = p.dentro.torre.pe;
    ir(n, 'ana', pe[0], pe[2]);
    passos(n, 2);
    tocar(n, 'ana', 'torre');
    // já lá no alto
    while (tempo(n) < n.estado.baile!.torre().get('ana')! + SUBIDA_TORRE + 0.5) {
      const l = lugarNaTorreDe(p, n.estado.baile!.vistaDe('ana').tr, 'ana', tempo(n))!;
      n.comando('ana', tel(l.x, l.y, l.z));
      passos(n, 1);
    }
    expect(n.estado.jogadores.get('ana')!.tel.y).toBeGreaterThan(pe[1] + 5);
    const d = n.desconectar('ana')!;
    expect([d.pos!.x, d.pos!.y, d.pos!.z]).toEqual(pe);
    expect(n.estado.baile!.torre().has('ana')).toBe(false);
    // um salvamento com a posição no ar, no caminho da torre (uma aba fechada no meio)
    const [tx, ty, tz] = celulasDoTubo(p).find(([, y]) => y > pe[1] + 4)!;
    const m = abrir({ confiar: false, quem: ['ana'], salvos: { ana: { pos: { x: tx + 0.5, y: ty + 0.1, z: tz + 0.5, yaw: 0, pitch: 0 } } } });
    const j = m.estado.jogadores.get('ana')!;
    expect([j.tel.x, j.tel.z]).toEqual([pe[0], pe[2]]);
    expect(j.tel.y).toBeLessThan(pe[1] + 1.5);
    // no chão da sala, fica onde estava
    const s = p.dentro.salas.castelo;
    const k = abrir({ confiar: false, quem: ['ana'], salvos: { ana: { pos: { x: s.x0 + 2.5, y: s.y, z: s.z0 + 2.5, yaw: 0, pitch: 0 } } } });
    expect(k.estado.jogadores.get('ana')!.tel.x).toBe(s.x0 + 2.5);
  });

  it('no aparelho, quem estava salva no ar da torre recebe no primeiro quadro a ida ao pé da escada', () => {
    // (no aparelho a tela põe a criança onde estava gravada; sem o teleporte ela ficaria no ar e
    // cairia, e o núcleo confia na posição que a tela manda)
    const p = plano();
    const pe = p.dentro.torre.pe;
    const [tx, ty, tz] = celulasDoTubo(p).find(([, y]) => y > pe[1] + 4)!;
    const salvos = { ana: { pos: { x: tx + 0.5, y: ty + 0.1, z: tz + 0.5, yaw: 0, pitch: 0 } } };
    const m = abrir({ confiar: true, quem: ['ana'], salvos });
    const primeiro = de(passos(m, 1), 'ana').filter((e) => e.e === 'teleporte');
    expect(primeiro).toEqual([{ e: 'teleporte', x: pe[0], z: pe[2], y: pe[1] }]);
    // a tela foi: a posição que ela manda dali em diante é a do pé da escada
    m.comando('ana', tel(pe[0], pe[1], pe[2]));
    passos(m, 2);
    expect(m.estado.jogadores.get('ana')!.tel.y).toBeLessThan(pe[1] + 1.5);
    // no chão da sala, nada de teleporte
    const s = p.dentro.salas.castelo;
    const k = abrir({ confiar: true, quem: ['ana'], salvos: { ana: { pos: { x: s.x0 + 2.5, y: s.y, z: s.z0 + 2.5, yaw: 0, pitch: 0 } } } });
    expect(de(passos(k, 1), 'ana').filter((e) => e.e === 'teleporte')).toEqual([]);
  });
});

describe('spec 027 (parte 2): a conversão dos mundos da parte 1', () => {
  /** Uma edição no formato salvo (o chunk e o índice da célula). */
  function edicoesCom(celulas: [number, number, number, number][]): Record<string, [number, number][]> {
    const out: Record<string, [number, number][]> = {};
    for (const [x, y, z, v] of celulas) {
      const cx = Math.floor(x / TAM_X);
      const cz = Math.floor(z / TAM_Z);
      (out[`${cx},${cz}`] ??= []).push([indice(x - cx * TAM_X, y, z - cz * TAM_Z), v]);
    }
    return out;
  }

  it('o que estava no caminho volta à mochila do dono, também de quem não está na sala; uma vez só', () => {
    const p = plano();
    // dois blocos de pedra da Bia no tubo do escorregador (no gramado do castelinho) e um tijolo da
    // Ana (a dona do mundo); e um bloco da Bia fora do caminho, que fica
    const tubo = celulasDoTubo(p).filter(([, y]) => y === p.h + 1);
    const [a, b, c] = [tubo[tubo.length - 1], tubo[tubo.length - 3], tubo[tubo.length - 6]];
    const fora: [number, number, number] = [p.nascimento.x | 0, p.h + 1, (p.nascimento.z | 0) + 3];
    const dados = {
      versao: 1,
      hora: 0.3,
      edicoes: edicoesCom([
        [...a, empacotar(Bloco.PEDREGULHO, 0, 1)],
        [...b, empacotar(Bloco.PEDREGULHO, 0, 1)],
        [...c, empacotar(Bloco.TIJOLOS, 0, 0)],
        [...fora, empacotar(Bloco.PEDREGULHO, 0, 1)],
      ]),
      extras: { donos: [['bia', 'bia']], camas: 2 },
    };
    // só a Ana entra: o tijolo dela volta, a pedra da Bia espera
    const n = abrir({ confiar: false, quem: ['ana'], dados });
    expect(n.estado.edicoes.obter(...a)).toBeUndefined();
    expect(n.estado.edicoes.obter(...c)).toBeUndefined();
    expect(n.estado.edicoes.obter(...fora)).toBe(Bloco.PEDREGULHO);
    const inv = (q: string) => n.estado.jogadores.get(q)!.inventario;
    expect(inv('ana').contar(idDoBloco(Bloco.TIJOLOS))).toBe(1);
    expect(inv('ana').contar(idDoBloco(Bloco.PEDREGULHO))).toBe(0);
    const salvo = n.salvar().extras['baile'] as { v: number; dv: Record<string, [string, number][]> };
    expect(salvo.v).toBe(VERSAO_DENTRO_BAILE);
    expect(salvo.dv).toEqual({ bia: [[idDoBloco(Bloco.PEDREGULHO), 2]] });
    // a Bia entra depois (no mesmo núcleo): recebe as duas pedras
    n.conectar('bia', { perfil: { apelido: 'bia', aparencia: {} } });
    expect(inv('bia').contar(idDoBloco(Bloco.PEDREGULHO))).toBe(2);
    expect(n.salvar().extras['baile']).toEqual({ v: VERSAO_DENTRO_BAILE });
    // o mundo salvo com a espera reabre noutro núcleo (a sala da nuvem que trocou): ela continua,
    // e a conversão não roda de novo (a pedra posta depois, no caminho, fica)
    const m = abrir({
      confiar: false,
      quem: ['ana'],
      dados: { ...dados, edicoes: edicoesCom([[...a, empacotar(Bloco.PEDREGULHO, 0, 1)]]), extras: { ...dados.extras, baile: salvo } },
    });
    expect(m.estado.edicoes.obter(...a)).toBe(Bloco.PEDREGULHO);
    m.conectar('bia', { perfil: { apelido: 'bia', aparencia: {} } });
    expect(m.estado.jogadores.get('bia')!.inventario.contar(idDoBloco(Bloco.PEDREGULHO))).toBe(2);
  });

  it('o sofá da criança cruzando a beira do caminho sai inteiro e volta uma vez para o dono', () => {
    const p = plano();
    const tubo = new Set(celulasDoTubo(p).map((c) => c.join()));
    // uma célula do tubo, no chão do gramado, com a da esquerda (-x) fora dele: a âncora fora e a
    // segunda parte (à direita, +x, olhando para +z) dentro do caminho
    const [x, y, z] = celulasDoTubo(p).find(([cx, cy, cz]) => cy === p.h + 1 && !tubo.has([cx - 1, cy, cz].join()) && cx - 1 > p.dentro.salas.castelo.x1 + 1)!;
    const dados = {
      versao: 1,
      hora: 0.3,
      edicoes: edicoesCom([
        [x - 1, y, z, empacotar(Bloco.SOFA, metaDoMovel(0, 0), 1)],
        [x, y, z, empacotar(Bloco.SOFA, metaDoMovel(0, 1), 1)],
      ]),
      extras: { donos: [['bia', 'bia']], camas: 2 },
    };
    const n = abrir({ confiar: false, quem: ['ana'], dados });
    expect(n.estado.edicoes.obter(x - 1, y, z)).toBeUndefined();
    expect(n.estado.edicoes.obter(x, y, z)).toBeUndefined();
    expect((n.salvar().extras['baile'] as { dv: unknown }).dv).toEqual({ bia: [[idDoBloco(Bloco.SOFA), 1]] });
    n.conectar('bia', { perfil: { apelido: 'bia', aparencia: {} } });
    expect(n.estado.jogadores.get('bia')!.inventario.contar(idDoBloco(Bloco.SOFA))).toBe(1);
  });

  it('o baú cheio no tubo sai com tudo o que tinha dentro: nada some (também a ferramenta gasta)', () => {
    const p = plano();
    const tubo = celulasDoTubo(p).filter(([, y]) => y === p.h + 1);
    const a = tubo[tubo.length - 2];
    // 26 pilhas de pedra (1664, mais que um limite pequeno) e a picareta gasta
    const cheio = [
      { item: 'picareta_ferro', qtd: 1, dur: 37 },
      ...Array.from({ length: 26 }, () => ({ item: idDoBloco(Bloco.PEDREGULHO), qtd: 64 })),
    ];
    const dados = {
      versao: 1,
      hora: 0.3,
      edicoes: edicoesCom([[...a, empacotar(Bloco.BAU, 0, 1)]]),
      extras: { donos: [['bia', 'bia']], camas: 2, conteineres: { baus: { [a.join(',')]: cheio } } },
    };
    // a Bia não está: o baú e o que tinha dentro esperam por ela, salvos com o mundo
    const n = abrir({ confiar: false, quem: ['ana'], dados });
    expect(n.estado.edicoes.obter(...a)).toBeUndefined();
    const salvo = n.salvar();
    const baus = (salvo.extras['conteineres'] as { baus?: Record<string, unknown> }).baus ?? {};
    expect(baus[a.join(',')]).toBeUndefined();
    // a sala da nuvem trocou antes de ela entrar: a espera reabre noutro núcleo
    const m = abrir({ confiar: false, quem: ['ana'], dados: { ...dados, edicoes: {}, extras: salvo.extras } });
    m.conectar('bia', { perfil: { apelido: 'bia', aparencia: {} } });
    const inv = m.estado.jogadores.get('bia')!.inventario;
    expect(inv.contar(idDoBloco(Bloco.BAU))).toBe(1);
    expect(inv.contar(idDoBloco(Bloco.PEDREGULHO))).toBe(26 * 64);
    expect(inv.slots.filter((s) => s?.item === 'picareta_ferro')).toEqual([{ item: 'picareta_ferro', qtd: 1, dur: 37 }]);
    expect(m.salvar().extras['baile']).toEqual({ v: VERSAO_DENTRO_BAILE });
  });

  it('um salvamento mexido não cria item (só o que existe e é deste tema, e com limite)', () => {
    const n = abrir({
      confiar: false,
      quem: ['ana', 'bia'],
      dados: {
        versao: 1,
        hora: 0.3,
        edicoes: {},
        extras: {
          baile: {
            v: VERSAO_DENTRO_BAILE,
            dv: {
              bia: [
                // a ferramenta gasta do baú passa, com o desgaste (antes da pedra, que enche a mochila)
                ['picareta_ferro', 1, 12],
                ['moedinha', 99],
                ['bloco:1', 1e9],
                ['bloco:x', 1],
                // o bloco que não vira item, o de outro tema e o que não existe
                [idDoBloco(Bloco.ROCHA_MATRIZ), 3],
                ['colher_pedreiro', 1],
                [idDoBloco(250), 2],
              ],
            },
          },
        },
      },
    });
    const inv = n.estado.jogadores.get('bia')!.inventario;
    expect(inv.contar('moedinha')).toBe(0);
    expect(inv.contar('bloco:1')).toBeGreaterThan(0);
    expect(inv.contar('bloco:1')).toBeLessThanOrEqual(MAX_DEVOLVER);
    expect(inv.contar(idDoBloco(Bloco.ROCHA_MATRIZ))).toBe(0);
    expect(inv.contar('colher_pedreiro')).toBe(0);
    expect(inv.contar(idDoBloco(250))).toBe(0);
    expect(inv.slots.filter((s) => s?.item === 'picareta_ferro')).toEqual([{ item: 'picareta_ferro', qtd: 1, dur: 12 }]);
  });
});
