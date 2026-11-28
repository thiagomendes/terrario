import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { baileDoMundo, definirEstiloMundo, estiloMundo } from '../../src/world/chunk';
import { Bloco, obterBloco } from '../../src/world/blocks';
import { construirBaile, dentroDoBaile, type PlanoBaile } from '../../src/world/noiteFantasias';
import { metaDoMovel, movelEm, assentosDoMovel } from '../../src/jogo/moveis';
import { tufinhoNoBraco } from '../../src/jogo/baile';
import { caixasDaPecaBaile } from '../../src/world/baileSolidos';
import { naoQuebra, Protecao, protecaoDoMundo } from '../../src/world/protecao';
import {
  caminhoDaTorre,
  caixasDoCorpo,
  celulasDoTubo,
  lugarNaTorre,
  DESCIDA_TORRE,
  SUBIDA_TORRE,
} from '../../src/jogo/torreBaile';

/**
 * Spec 027, parte 2 (T26 a T28): o lado de dentro da Casa da Vovó, da Loja e do Castelinho no
 * plano, e a torre num toque (o caminho da subida e do escorregador contra os blocos do plano).
 */
const SEMENTES = [1337, 42, 7];
let antes: ReturnType<typeof estiloMundo>;
beforeAll(() => {
  antes = estiloMundo();
  definirEstiloMundo(obterTema('noite-das-fantasias').mundo);
});
afterAll(() => definirEstiloMundo(antes));

/** Os blocos que o plano põe (a última escrita vale, como na geração). */
function blocosDoPlano(p: PlanoBaile): Map<string, number> {
  const m = new Map<string, number>();
  for (let cx = Math.floor(p.plana.x0 / 16); cx <= Math.floor(p.plana.x1 / 16); cx++)
    for (let cz = Math.floor(p.plana.z0 / 16); cz <= Math.floor(p.plana.z1 / 16); cz++)
      construirBaile(p, cx, cz, (x, y, z, id, meta) => m.set(`${x},${y},${z}`, id | ((meta ?? 0) << 8)));
  return m;
}

/** Sólido no plano (o chão da vila em y ≤ h conta como sólido). */
function solidoEm(p: PlanoBaile, m: Map<string, number>, x: number, y: number, z: number): boolean {
  const v = m.get(`${x},${y},${z}`);
  if (v === undefined) return y <= p.h;
  const id = v & 255;
  if (id === Bloco.AR) return false;
  const b = obterBloco(id);
  return !!b && !b.planta;
}

const noLote = (r: { x0: number; z0: number; x1: number; z1: number }, x: number, z: number) =>
  Math.floor(x) >= r.x0 && Math.floor(x) <= r.x1 && Math.floor(z) >= r.z0 && Math.floor(z) <= r.z1;

describe('spec 027 (parte 2): o lado de dentro no plano', () => {
  it.each(SEMENTES)('semente %i: tudo de dentro cai nos lotes, e as salas são de ar', (s) => {
    const p = baileDoMundo(s)!;
    const m = blocosDoPlano(p);
    const d = p.dentro;
    const lotes = [p.zonas.vovo, p.zonas.loja, p.zonas.castelo];
    const pontos: [number, number][] = [
      [d.sofa.x, d.sofa.z],
      [d.tufinho[0], d.tufinho[2]],
      [d.caldeirao[0], d.caldeirao[2]],
      [d.macieira[0], d.macieira[2]],
      [d.espelho.x, d.espelho.z],
      [d.orgao.x, d.orgao.z],
      [d.torre.pe[0], d.torre.pe[2]],
      [d.torre.saida[0], d.torre.saida[2]],
      ...d.araras.map((a) => [a.x, a.z] as [number, number]),
      ...d.quadros.map((q) => [q.x, q.z] as [number, number]),
      [p.pontos.postos.vovo[0], p.pontos.postos.vovo[2]],
    ];
    for (const [x, z] of pontos) expect(lotes.some((r) => noLote(r, x, z)), `${x},${z}`).toBe(true);
    for (const l of ['vovo', 'loja', 'castelo'] as const) {
      const sala = d.salas[l];
      expect(noLote(p.zonas[l], sala.x0, sala.z0) && noLote(p.zonas[l], sala.x1, sala.z1), l).toBe(true);
      // o forro (ou o teto) por cima de toda a sala, e a sala de pé direito de pelo menos 4
      expect(sala.teto - sala.y, l).toBeGreaterThanOrEqual(4);
      for (let x = sala.x0; x <= sala.x1; x++)
        for (let z = sala.z0; z <= sala.z1; z++) expect(solidoEm(p, m, x, sala.teto, z), `${l} teto ${x},${z}`).toBe(true);
      // o vão da porta: ar até 3 de altura
      const [px, pz] = sala.porta;
      for (let y = sala.y; y < sala.y + 3; y++) expect(solidoEm(p, m, px, y, pz), `${l} porta y ${y}`).toBe(false);
    }
    // as peças novas ficam todas dentro dos lotes
    const novas = new Set(['lareira', 'prateleiras', 'relogio-lua', 'mesinha-cha', 'vassoura-parede', 'tapete-redondo', 'luminaria', 'arara', 'estante-chapeus', 'espelho', 'provador', 'balcao-loja', 'pufe', 'parede-chapeus', 'mesa-fantasias', 'orgao', 'quadro', 'lustre', 'passadeira', 'escada-caracol', 'escorregador']);
    const pecas = p.pecas.filter((q) => novas.has(q.tipo));
    // (a Vovó 7; a Loja: 6 araras e 13 de cenário; o Castelinho: 4 quadros e 5)
    expect(pecas.length).toBe(7 + 6 + 13 + 4 + 5);
    // as araras de chão: 0,8 de folga entre as da mesma parede (2,5 de comprido), dentro da sala
    const lojaSala = p.dentro.salas.loja;
    const chao4 = p.dentro.araras.slice(0, 4);
    for (const [i, a] of chao4.entries()) {
      expect(a.x - 1.25 >= lojaSala.x0 && a.x + 1.25 <= lojaSala.x1 + 1, `arara ${i}`).toBe(true);
      for (const b of chao4.slice(i + 1)) if (Math.abs(a.z - b.z) < 1) expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(2.5 + 0.8 - 1e-9);
    }
    // na Loja, o caminho reto da porta ao espelho fica livre (nada que segure nele)
    const loja = p.dentro.salas.loja;
    const [, pz] = loja.porta;
    for (let x = loja.x0; x < p.dentro.espelho.x - 1; x += 0.5)
      for (const dz of [-0.4, 0, 0.4]) {
        const q = p.pecas.find((c) => caixasDaPecaBaile(c).some(([x0, y0, z0, x1, , z1]) => y0 < p.h + 2 && x >= x0 && x <= x1 && pz + 0.5 + dz >= z0 && pz + 0.5 + dz <= z1));
        expect(q?.tipo, `${x},${pz + 0.5 + dz}`).toBeUndefined();
      }
    for (const q of pecas) expect(lotes.some((r) => noLote(r, q.x, q.z)), q.tipo).toBe(true);
    expect(d.araras.map((a) => a.fantasia)).toEqual(['bruxinha-festa', 'vampirinho-festa', 'fantasminha-festa', 'monstrinho-peludo', 'gatinho-festa', 'morceguinho-festa']);
    // a macieira é a árvore do quintal da Vovó (o tronco)
    expect(m.get(`${Math.floor(d.macieira[0])},${p.h + 1},${Math.floor(d.macieira[2])}`)! & 255).toBe(Bloco.MADEIRA_RETORCIDA);
  });

  it('o sofá da Vovó é o da 039: duas células, a frente para o meio da sala, dois assentos', () => {
    const p = baileDoMundo(1337)!;
    const m = blocosDoPlano(p);
    const leitor = {
      bloco: (x: number, y: number, z: number) => (m.get(`${x},${y},${z}`) ?? 0) & 255,
      meta: (x: number, y: number, z: number) => ((m.get(`${x},${y},${z}`) ?? 0) >> 8) & 255,
      dono: () => null,
    };
    const { x, y, z, dir } = p.dentro.sofa;
    const [ax, ay, az] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    expect(leitor.bloco(ax, ay, az)).toBe(Bloco.SOFA);
    expect(leitor.meta(ax, ay, az)).toBe(metaDoMovel(dir, 0));
    const mv = movelEm(leitor, ax, ay, az + 1)!;
    expect(mv).not.toBeNull();
    expect(mv.ancora).toEqual({ x: ax, y: ay, z: az });
    expect(assentosDoMovel(mv).length).toBe(2);
    // a frente olha para o meio da sala (+x), e a frente está livre
    const sala = p.dentro.salas.vovo;
    expect(dir).toBe(3);
    for (const c of mv.celulas) expect(solidoEm(p, m, c.x + 1, c.y, c.z)).toBe(false);
    // o Tufinho dorme no assento da âncora
    expect([Math.floor(p.dentro.tufinho[0]), Math.floor(p.dentro.tufinho[2])]).toEqual([ax, az]);
    // a Vovó fica na sala, fora dos assentos e da frente do sofá
    const [vx, , vz] = p.pontos.postos.vovo;
    expect(dentroDoBaile(p, vx, sala.y, vz)?.lugar).toBe('vovo');
    for (const c of mv.celulas) expect(Math.hypot(vx - (c.x + 1.5), vz - (c.z + 0.5))).toBeGreaterThan(1.5);
  });

  it('o Tufinho pula para o braço quando alguém senta no assento dele ou deita no sofá', () => {
    const p = baileDoMundo(1337)!;
    const { x, y, z } = p.dentro.sofa;
    const [ax, ay, az] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    expect(tufinhoNoBraco(p, [])).toBe(false);
    expect(tufinhoNoBraco(p, [null, undefined])).toBe(false);
    // sentada no outro assento: ele fica
    expect(tufinhoNoBraco(p, [{ movel: 'sofa', x: ax, y: ay, z: az + 1 }])).toBe(false);
    // sentada no assento dele, ou deitada no sofá: o braço
    expect(tufinhoNoBraco(p, [{ movel: 'sofa', x: ax, y: ay, z: az }])).toBe(true);
    expect(tufinhoNoBraco(p, [{ movel: 'sofa', x: ax, y: ay, z: az, deitado: true }])).toBe(true);
    // outro móvel na mesma célula não conta (e outro sofá também não)
    expect(tufinhoNoBraco(p, [{ movel: 'cadeira', x: ax, y: ay, z: az }])).toBe(false);
    expect(tufinhoNoBraco(p, [{ movel: 'sofa', x: ax + 3, y: ay, z: az }])).toBe(false);
  });

  it('dentroDoBaile: as três salas e o poço da torre; fora, null', () => {
    const p = baileDoMundo(1337)!;
    const d = p.dentro;
    expect(dentroDoBaile(p, d.sofa.x + 1, d.sofa.y, d.sofa.z)?.lugar).toBe('vovo');
    expect(dentroDoBaile(p, d.espelho.x - 1, d.espelho.y, d.espelho.z)?.lugar).toBe('loja');
    expect(dentroDoBaile(p, d.orgao.x, d.orgao.y, d.orgao.z - 1)?.lugar).toBe('castelo');
    const [cx, cz] = d.torre.centro;
    const t = dentroDoBaile(p, cx, d.torre.alto, cz);
    expect(t?.lugar).toBe('castelo');
    expect(t!.sala.teto).toBeGreaterThan(d.torre.alto + 2);
    // na varanda, na praça e em cima do telhado da Vovó: fora
    const [vx, vy, vz] = p.pontos.varanda;
    expect(dentroDoBaile(p, vx, vy, vz)).toBeNull();
    expect(dentroDoBaile(p, p.nascimento.x, p.h + 1, p.nascimento.z)).toBeNull();
    expect(dentroDoBaile(p, d.sofa.x + 1, d.salas.vovo.teto + 1, d.sofa.z)).toBeNull();
  });
});

describe('spec 027 (parte 2): a torre num toque', () => {
  it.each(SEMENTES)('semente %i: a subida e o escorregador passam sem tocar em bloco, dentro do lote', (s) => {
    const p = baileDoMundo(s)!;
    const m = blocosDoPlano(p);
    const lote = p.zonas.castelo;
    const caixas = caixasDoCorpo(p);
    expect(caixas.length).toBeGreaterThan(100);
    for (const [x0, y0, z0, x1, y1, z1] of caixas) {
      expect(noLote(lote, x0, z0) && noLote(lote, x1 - 1e-6, z1 - 1e-6), `fora do lote em ${x0},${z0}`).toBe(true);
      for (let x = Math.floor(x0); x <= Math.floor(x1 - 1e-6); x++)
        for (let y = Math.floor(y0); y <= Math.floor(y1 - 1e-6); y++)
          for (let z = Math.floor(z0); z <= Math.floor(z1 - 1e-6); z++)
            expect(
              solidoEm(p, m, x, y, z),
              `bate no bloco ${m.get(`${x},${y},${z}`) ?? 'chão'} em u ${x - p.ox}, y ${y - p.h}, v ${z - p.oz} (pés em ${(x0 + 0.3 - p.ox).toFixed(2)}, ${(y0 - p.h).toFixed(2)}, ${(z0 + 0.3 - p.oz).toFixed(2)})`,
            ).toBe(false);
    }
    // o tubo é o mesmo das caixas, e todo ele é ar no plano
    for (const [x, y, z] of celulasDoTubo(p)) expect(solidoEm(p, m, x, y, z)).toBe(false);
  });

  it('a proteção: o tubo da torre e as salas ficam livres (PASSAGEM); o sofá e o vão não quebram', () => {
    const p = baileDoMundo(1337)!;
    const tubo = celulasDoTubo(p);
    expect(tubo.length).toBeGreaterThan(50);
    for (const [x, y, z] of tubo) expect(protecaoDoMundo(x, y, z, 1337), `${x},${y},${z}`).toBe(Protecao.PASSAGEM);
    for (const l of ['vovo', 'loja', 'castelo'] as const) {
      const s = p.dentro.salas[l];
      const [cx, cz] = [(s.x0 + s.x1) >> 1, (s.z0 + s.z1) >> 1];
      expect(protecaoDoMundo(cx, s.y + 1, cz, 1337), l).toBe(Protecao.PASSAGEM);
      expect(naoQuebra(protecaoDoMundo(cx, s.teto, cz, 1337)), `${l} teto`).toBe(true);
    }
    const { x, y, z } = p.dentro.sofa;
    expect(naoQuebra(protecaoDoMundo(Math.floor(x), Math.floor(y), Math.floor(z), 1337))).toBe(true);
    expect(naoQuebra(protecaoDoMundo(Math.floor(x), Math.floor(y), Math.floor(z) + 1, 1337))).toBe(true);
  });

  it('uns 4 s para subir e uns 4 s para descer, nunca mais rápido que a régua da nuvem', () => {
    const p = baileDoMundo(1337)!;
    const c = caminhoDaTorre(p);
    expect(c.fimSubida).toBe(SUBIDA_TORRE);
    expect(c.duracao).toBe(SUBIDA_TORRE + DESCIDA_TORRE);
    expect(DESCIDA_TORRE).toBeGreaterThanOrEqual(3);
    expect(DESCIDA_TORRE).toBeLessThanOrEqual(5);
    // a velocidade em cada trecho (blocos por segundo): abaixo dos 14 da nuvem, com folga
    let max = 0;
    for (let i = 1; i < c.pontos.length; i++) {
      const [a, b] = [c.pontos[i - 1], c.pontos[i]];
      const dt = b.t - a.t;
      if (dt <= 0) continue;
      max = Math.max(max, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / dt);
    }
    expect(max).toBeLessThan(9);
    // começa no pé, chega ao alto no fim da subida e acaba no chão, na saída
    const [px, py, pz] = p.dentro.torre.pe;
    const l0 = lugarNaTorre(c, 0);
    expect([l0.x, l0.y, l0.z]).toEqual([px, py, pz]);
    expect(lugarNaTorre(c, SUBIDA_TORRE - 0.001).y).toBeCloseTo(p.dentro.torre.alto, 1);
    const fim = lugarNaTorre(c, c.duracao + 5);
    expect([fim.x, fim.y, fim.z]).toEqual(p.dentro.torre.saida);
    expect(lugarNaTorre(c, 1).fase).toBe('sobe');
    expect(lugarNaTorre(c, SUBIDA_TORRE + 1).fase).toBe('desce');
    // a descida só desce (nunca volta para cima)
    const desce = c.pontos.filter((q) => q.fase === 'desce');
    for (let i = 1; i < desce.length; i++) expect(desce[i].y).toBeLessThanOrEqual(desce[i - 1].y + 1e-9);
  });
});
