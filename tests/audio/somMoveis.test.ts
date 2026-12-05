import { describe, expect, it } from 'vitest';
import {
  TAXA_MOVEIS,
  TOCAM_DE_CADA_VEZ,
  criarSomMoveis,
  maisPertos,
  musicaDoSom,
} from '../../src/audio/somMoveis';
import type { MotorAudio } from '../../src/audio/motor';
import { FonteFalsa, NoFalso } from './falso';
import { ALVO_RMS_DB, picoDe, rmsSoando } from '../../src/audio/realejo';
import { DURA_MUSICA } from '../../src/jogo/ligados';

describe('spec 039b (T04): a musiquinha do aparelho de som', () => {
  const x = musicaDoSom(TAXA_MOVEIS);

  it('tem uns 20 s, na régua da 019 (-23 dBFS enquanto soa), sem pico alto', () => {
    expect(x.length / TAXA_MOVEIS).toBeCloseTo(DURA_MUSICA, 1);
    const db = 20 * Math.log10(rmsSoando(x, TAXA_MOVEIS));
    expect(Math.abs(db - ALVO_RMS_DB)).toBeLessThan(1.5);
    expect(picoDe(x)).toBeLessThanOrEqual(0.9);
  });

  it('começa e acaba macia (nada de estalo), e é sempre a mesma', () => {
    expect(Math.abs(x[0])).toBeLessThan(0.01);
    expect(Math.abs(x[x.length - 1])).toBeLessThan(0.01);
    const y = musicaDoSom(TAXA_MOVEIS);
    expect(y.slice(0, 5000)).toEqual(x.slice(0, 5000));
  });

  it('só os dois sons mais perto tocam (os outros ficam calados)', () => {
    const lista = [
      { tipo: 'som', x: 30, z: 0 },
      { tipo: 'tv', x: 1, z: 0 },
      { tipo: 'som', x: 5, z: 0 },
      { tipo: 'som', x: 2, z: 0 },
      { tipo: 'som', x: 12, z: 0 },
    ];
    const r = maisPertos(lista, 'som', { x: 0, z: 0 });
    expect(TOCAM_DE_CADA_VEZ).toBe(2);
    expect(r.map((e) => e.x)).toEqual([2, 5]);
    expect(maisPertos(lista, 'tv', { x: 0, z: 0 }).map((e) => e.x)).toEqual([1]);
  });
});

describe('spec 040: o aparelho de som soa dele', () => {
  it('a musiquinha vai com o lugar do aparelho (o meio do bloco, pela coluna)', () => {
    const ctx = {
      currentTime: 0,
      createBuffer: (_c: number, n: number) => {
        const d = new Float32Array(n);
        return { getChannelData: () => d, duration: n / TAXA_MOVEIS };
      },
      createBufferSource: () => new FonteFalsa(),
      createGain: () => new NoFalso(),
    };
    const lugares: unknown[] = [];
    const motor = {
      estado: 'ativo',
      mudo: false,
      contexto: ctx,
      tocar(d: (c: unknown, destino: unknown) => unknown, op?: { lugar?: unknown }) {
        lugares.push(op?.lugar);
        d(ctx, new NoFalso());
        return true;
      },
    } as unknown as MotorAudio;
    const som = criarSomMoveis({ motor });
    som.quadro({ x: 0, z: 0 }, 10, [{ tipo: 'som', x: 3, z: -2, desde: 9 }]);
    expect(lugares).toEqual([{ x: 3.5, z: -1.5 }]);
  });
});
