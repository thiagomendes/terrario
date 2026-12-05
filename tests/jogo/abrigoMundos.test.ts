import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import {
  baileDoMundo,
  cidadeDoMundo,
  definirEstiloMundo,
  estiloMundo,
  gerarChunk,
  indice,
  vilaDoMundo,
  ALTURA,
} from '../../src/world/chunk';
import { Bloco } from '../../src/world/blocks';
import { dentroDoBaile } from '../../src/world/noiteFantasias';
import { dentroDaCasa as mioloDoLote, frenteDaPorta, limparPovoados } from '../../src/world/povoado';
import { povoadosPerto } from '../../src/jogo/povoados';
import { classeDoSom, medirAbrigo, REGRA_ABRIGO, type LeitorAbrigo } from '../../src/jogo/abrigo';
import { lugaresProntos } from '../../src/jogo/abrigoProntos';
import { dentroDaCasa as dentroDaCasaVila } from '../../src/jogo/casa';

/**
 * Spec 040 (T02): o abrigo nos lugares prontos de verdade, gerados pela semente, com os planos de
 * gabarito. Os lugares prontos de cada mundo e a porta de cada um:
 *
 * | Tema | Lugar | Porta |
 * |---|---|---|
 * | Vila Neon | Casa anos 80 | vão (D1: aberto) |
 * | Vila Neon | casinhas da rua | de bloco (fecha) |
 * | Noite das Fantasias | Casa da Vovó, Loja, Castelinho | enfeite, sempre aberta (D1) |
 * | Cidade Grande | prédios | de bloco (fecha) |
 * | Rancho Alegre, Doce Reino, Exploração Lunar | casas, oficinas e depósitos dos povoados | passagem (D1) |
 */
const SEMENTES = [1337, 42, 7];
const passa = (b: number) => classeDoSom(b) === 'passa';

/** O mundo de verdade, gerado chunk a chunk; `troca` põe blocos por cima (a porta aberta). */
function mundo(semente: number) {
  const cache = new Map<string, Uint8Array>();
  const troca = new Map<string, number>();
  const ler: LeitorAbrigo = (x, y, z) => {
    const t = troca.get(`${x},${y},${z}`);
    if (t !== undefined) return t;
    if (y < 0 || y >= ALTURA) return Bloco.AR;
    const cx = Math.floor(x / 16);
    const cz = Math.floor(z / 16);
    const k = `${cx},${cz}`;
    let c = cache.get(k);
    if (!c) {
      c = gerarChunk(cx, cz, semente);
      cache.set(k, c);
    }
    return c[indice(x - cx * 16, y, z - cz * 16)];
  };
  return { ler, troca, chunk: (cx: number, cz: number) => (ler(cx * 16, 0, cz * 16), cache.get(`${cx},${cz}`)!) };
}

let antes: ReturnType<typeof estiloMundo>;
beforeAll(() => {
  antes = estiloMundo();
});
afterAll(() => definirEstiloMundo(antes));
const tema = (id: string) => {
  definirEstiloMundo(obterTema(id).mundo);
  limparPovoados();
};

describe('spec 040: a Noite das Fantasias (gabarito dentroDoBaile)', () => {
  it.each(SEMENTES)('semente %i: as três salas são aberto; a praça é fora', (s) => {
    tema('noite-das-fantasias');
    const p = baileDoMundo(s)!;
    const w = mundo(s);
    const pronto = lugaresProntos({ baile: p });
    let pontos = 0;
    for (const lugar of ['vovo', 'loja', 'castelo'] as const) {
      const sala = p.dentro.salas[lugar];
      for (let x = sala.x0; x <= sala.x1; x++)
        for (let z = sala.z0; z <= sala.z1; z++) {
          if (!dentroDoBaile(p, x + 0.5, sala.y, z + 0.5)) continue;
          if (!passa(w.ler(x, sala.y, z)) || !passa(w.ler(x, sala.y + 1, z))) continue;
          if (Math.abs(x - sala.porta[0]) <= 1.5 && Math.abs(z - sala.porta[1]) <= 1.5) continue;
          const m = medirAbrigo(w.ler, { x: x + 0.5, y: sala.y, z: z + 0.5 }, REGRA_ABRIGO, pronto);
          expect(m.estado, `${lugar} ${x},${z}`).toBe('aberto');
          expect(m.leituras).toBeLessThanOrEqual(REGRA_ABRIGO.maxLeituras);
          pontos++;
        }
    }
    expect(pontos).toBeGreaterThan(250);
    const n = p.nascimento;
    expect(medirAbrigo(w.ler, { x: n.x, y: p.h + 1, z: n.z }, REGRA_ABRIGO, pronto).estado).toBe('fora');
  });
});

describe('spec 040: a Casa anos 80 (gabarito dentroDaCasa)', () => {
  it.each(SEMENTES)('semente %i: dentro é aberto; na calçada, fora', (s) => {
    tema('vila-neon');
    const c = vilaDoMundo(s)!.pontos.casa;
    const w = mundo(s);
    const pronto = lugaresProntos({ casa: c });
    let pontos = 0;
    for (let x = c.dentro.x0; x <= c.dentro.x1; x++)
      for (let z = c.dentro.z0; z <= c.dentro.z1; z++) {
        if (!passa(w.ler(x, c.y, z)) || !passa(w.ler(x, c.y + 1, z))) continue;
        if (c.vaos.some((r) => x >= r.x0 - 1 && x <= r.x1 + 1 && z >= r.z0 - 1 && z <= r.z1 + 1)) continue;
        const m = medirAbrigo(w.ler, { x: x + 0.5, y: c.y, z: z + 0.5 }, REGRA_ABRIGO, pronto);
        expect(m.estado, `${x},${z}`).toBe('aberto');
        expect(m.leituras).toBeLessThanOrEqual(REGRA_ABRIGO.maxLeituras);
        pontos++;
      }
    expect(pontos).toBeGreaterThan(200);
    // (a porta é o lado de fora dela, no caminho do quintal; três blocos adiante, a calçada)
    const [qx, , qz] = c.porta;
    expect(dentroDaCasaVila(c, qx, qz + 3)).toBe(false);
    expect(medirAbrigo(w.ler, { x: qx, y: c.y, z: qz + 3 }, REGRA_ABRIGO, pronto).estado).toBe('fora');
  });
});

describe('spec 040: as casas dos povoados', () => {
  it.each(['rancho-alegre', 'doce-reino', 'exploracao-lunar'])('%s: o miolo é aberto, a frente da porta é fora', (id) => {
    tema(id);
    const s = 1337;
    const w = mundo(s);
    const lotes = (x: number, z: number) => povoadosPerto(x, z, 120, s).flatMap((p) => p.lotes);
    const pronto = lugaresProntos({ lotes });
    const perto = povoadosPerto(-600, 0, 900, s).slice(0, 2);
    expect(perto.length).toBeGreaterThan(0);
    let casas = 0;
    for (const p of perto)
      for (const l of p.lotes) {
        if (l.tipo !== 'casa' && l.tipo !== 'oficina' && l.tipo !== 'deposito') continue;
        const [mx, mz] = mioloDoLote(l);
        const m = medirAbrigo(w.ler, { x: mx + 0.5, y: l.h + 1, z: mz + 0.5 }, REGRA_ABRIGO, pronto);
        expect(m.estado, `${l.tipo} ${mx},${mz}`).toBe('aberto');
        // (as casas pequenas medem barato)
        expect(m.leituras).toBeLessThanOrEqual(4000);
        const [fx, fz] = frenteDaPorta(l);
        expect(medirAbrigo(w.ler, { x: fx + 0.5, y: l.h + 1, z: fz + 0.5 }, REGRA_ABRIGO, pronto).estado).toBe('fora');
        casas++;
      }
    expect(casas).toBeGreaterThan(3);
  });
});

describe('spec 040: as portas de bloco (casinhas da Vila Neon e prédios da Cidade Grande)', () => {
  /** A primeira porta de bloco do plano que tem um lado `fechado`: fecha e abre. */
  function portaQueFecha(id: string, plana: { x0: number; z0: number; x1: number; z1: number }) {
    const w = mundo(1337);
    for (let cx = Math.floor(plana.x0 / 16); cx <= Math.floor(plana.x1 / 16); cx++)
      for (let cz = Math.floor(plana.z0 / 16); cz <= Math.floor(plana.z1 / 16); cz++) {
        const c = w.chunk(cx, cz);
        for (let x = 0; x < 16; x++)
          for (let z = 0; z < 16; z++)
            for (let y = 1; y < ALTURA - 2; y++) {
              if (c[indice(x, y, z)] !== Bloco.PORTA || c[indice(x, y - 1, z)] === Bloco.PORTA) continue;
              const wx = cx * 16 + x;
              const wz = cz * 16 + z;
              for (const [dx, dz] of [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ]) {
                const pes = { x: wx + dx + 0.5, y, z: wz + dz + 0.5 };
                if (medirAbrigo(w.ler, pes).estado !== 'fechado') continue;
                w.troca.set(`${wx},${y},${wz}`, Bloco.PORTA_ABERTA);
                w.troca.set(`${wx},${y + 1},${wz}`, Bloco.PORTA_ABERTA);
                const aberta = medirAbrigo(w.ler, pes).estado;
                const fora = medirAbrigo(w.ler, { x: wx - dx + 0.5, y, z: wz - dz + 0.5 }).estado;
                return { aberta, fora };
              }
            }
      }
    throw new Error(`${id}: nenhuma porta de bloco com um lado fechado`);
  }
  it('Vila Neon: fechada, fechado; aberta, aberto; do outro lado, fora', () => {
    tema('vila-neon');
    const r = portaQueFecha('vila-neon', vilaDoMundo(1337)!.plana);
    expect(r).toEqual({ aberta: 'aberto', fora: 'fora' });
  });
  it('Cidade Grande: fechada, fechado; aberta, aberto; do outro lado, fora', () => {
    tema('cidade-grande');
    const r = portaQueFecha('cidade-grande', cidadeDoMundo(1337)!.plana);
    expect(r).toEqual({ aberta: 'aberto', fora: 'fora' });
  });
});
