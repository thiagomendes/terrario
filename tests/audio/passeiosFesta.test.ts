import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { DURA_RANGIDO, ESCALA_FESTA, REALEJO_FESTA, rangido } from '../../src/audio/passeiosFesta';
import {
  ALVO_RMS_DB,
  PICO_MAXIMO,
  REALEJO,
  TAXA_PARQUE,
  emDb,
  picoDe,
  renderizarRealejo,
  renderizarRealejoAosPoucos,
  rmsSoando,
  type MusicaRealejo,
} from '../../src/audio/realejo';

/**
 * Spec 027 (parte 3, T37): os sons dos passeios da festa, feitos em código. O realejo do carrossel
 * de morcegos é uma valsinha da festa (não a da Vila), em escala maior; o rangido do balanço é
 * curto, macio e na régua.
 */
const TAXA = TAXA_PARQUE;
const FESTA = renderizarRealejo(TAXA, REALEJO_FESTA);
const media = (x: Float32Array) => x.reduce((s, v) => s + v, 0) / x.length;
function maiorSalto(x: Float32Array): number {
  let m = 0;
  for (let i = 1; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - x[i - 1]));
  return m;
}
/** A parte da energia acima de ~4 kHz (pela diferença de 1ª ordem, um passa-altas simples). */
function brilho(x: Float32Array): number {
  let s = 0;
  let d = 0;
  for (let i = 1; i < x.length; i++) {
    s += x[i] * x[i];
    d += (x[i] - x[i - 1]) ** 2;
  }
  return Math.sqrt(d / s);
}

describe('o realejo do carrossel de morcegos', () => {
  it('valsinha de 16 compassos de 3/4, cada compasso soma 3, o pum-pá-pá em todos', () => {
    expect(REALEJO_FESTA.compassos).toBe(16);
    expect(REALEJO_FESTA.duracao).toBeCloseTo((16 * 3 * 60) / REALEJO_FESTA.bpm, 9);
    expect(REALEJO_FESTA.duracao).toBeGreaterThanOrEqual(16);
    expect(REALEJO_FESTA.duracao).toBeLessThanOrEqual(24);
    const mel = REALEJO_FESTA.notas.filter((n) => n.voz === 'melodia');
    for (let c = 0; c < 16; c++) {
      const soma = mel.filter((n) => n.t >= c * 3 && n.t < c * 3 + 3).reduce((s, n) => s + n.d, 0);
      expect(soma, `compasso ${c + 1}`).toBeCloseTo(3, 9);
      expect(REALEJO_FESTA.notas.some((n) => n.voz === 'baixo' && n.t === c * 3)).toBe(true);
      for (const b of [1, 2])
        expect(REALEJO_FESTA.notas.filter((n) => n.voz === 'acorde' && n.t === c * 3 + b)).toHaveLength(3);
    }
    for (const n of REALEJO_FESTA.notas) expect(n.t + n.d).toBeLessThanOrEqual(48 + 1e-9);
  });

  it('em Fá maior: a melodia e os acordes nunca saem da escala (nada de menor nem de suspense)', () => {
    for (const n of REALEJO_FESTA.notas) expect(ESCALA_FESTA, `${n.voz} ${n.p}`).toContain(n.p % 12);
    const mel = REALEJO_FESTA.notas.filter((n) => n.voz === 'melodia');
    // começa e pousa no Fá (a tônica) no fim da frase A; o registro de brinquedo, sem gritar
    expect(mel.find((n) => n.t === 21)?.p).toBe(77);
    for (const n of mel) {
      expect(n.p).toBeGreaterThanOrEqual(72);
      expect(n.p).toBeLessThanOrEqual(89);
    }
  });

  it('é outra música, não a valsinha da Vila (cada tema com o seu conteúdo)', () => {
    const melodia = (m: MusicaRealejo) =>
      m.notas.filter((n) => n.voz === 'melodia').map((n) => `${n.t}:${n.p}`);
    const vila = new Set(melodia(REALEJO));
    const festa = melodia(REALEJO_FESTA);
    const iguais = festa.filter((k) => vila.has(k)).length;
    expect(iguais / festa.length).toBeLessThan(0.25);
    expect(REALEJO_FESTA.bpm).not.toBe(REALEJO.bpm);
  });

  it('o laço: dura a música, na régua de -23 dB, pico até 0,9, sem desvio e sem estalo na emenda', () => {
    expect(FESTA.length).toBe(Math.round(REALEJO_FESTA.duracao * TAXA));
    expect(FESTA.every(Number.isFinite)).toBe(true);
    expect(Math.abs(media(FESTA))).toBeLessThan(1e-4);
    expect(picoDe(FESTA)).toBeLessThanOrEqual(PICO_MAXIMO);
    expect(Math.abs(emDb(rmsSoando(FESTA, TAXA)) - ALVO_RMS_DB)).toBeLessThan(1.5);
    const emenda = Math.abs(FESTA[FESTA.length - 1] - FESTA[0]);
    expect(emenda).toBeLessThan(0.05);
    expect(emenda).toBeLessThanOrEqual(maiorSalto(FESTA));
  });

  it('o mesmo toda vez; o feito aos poucos é igual; o da Vila continua o mesmo de antes', () => {
    expect(renderizarRealejo(TAXA, REALEJO_FESTA)).toEqual(FESTA);
    const g = renderizarRealejoAosPoucos(TAXA, 4, REALEJO_FESTA);
    let passos = 0;
    let r = g.next();
    while (!r.done) {
      passos++;
      r = g.next();
    }
    expect(passos).toBeGreaterThan(20);
    expect(r.value).toEqual(FESTA);
    // (a Vila: a semente do soprinho é o andamento, 135, a de sempre; o resumo é o do realejo da
    // `main`, 7367327d, conferido amostra por amostra a 22050 Hz)
    const vila = renderizarRealejo(TAXA);
    expect(renderizarRealejo(TAXA, REALEJO)).toEqual(vila);
    expect(vila.length).toBe(470400);
    expect(createHash('sha256').update(new Uint8Array(vila.buffer, vila.byteOffset, vila.byteLength)).digest('hex')).toBe(
      '862d95de1f66d521203b5b513d114c7d34358e726fddfb77b70357221888e438',
    );
  });
});

describe('o rangido do balanço de teia', () => {
  it.each([0, 1] as const)('rangido %i: curto, sem NaN, sem estalo, sem desvio, na régua', (n) => {
    const x = rangido(n, TAXA);
    expect(x.length / TAXA).toBeCloseTo(DURA_RANGIDO, 2);
    expect(x.every(Number.isFinite)).toBe(true);
    expect(Math.abs(x[0])).toBeLessThan(1e-3);
    expect(Math.abs(x[x.length - 1])).toBeLessThan(1e-3);
    expect(Math.abs(media(x))).toBeLessThan(2e-3);
    expect(picoDe(x)).toBeLessThanOrEqual(PICO_MAXIMO);
    expect(Math.abs(emDb(rmsSoando(x, TAXA)) - ALVO_RMS_DB)).toBeLessThan(1.5);
    expect(rangido(n, TAXA)).toEqual(x);
  });

  it('a ida e a volta são diferentes; os dois macios (sem chiado: pouco brilho acima de ~4 kHz)', () => {
    const ida = rangido(0, TAXA);
    const volta = rangido(1, TAXA);
    expect(ida).not.toEqual(volta);
    // a razão da diferença de 1ª ordem: um seno de f Hz dá 2·sen(π f / taxa); 0,5 fica perto de 1,8 kHz
    for (const x of [ida, volta]) expect(brilho(x)).toBeLessThan(0.5);
  });
});
