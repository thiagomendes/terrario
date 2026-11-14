import { describe, expect, it } from 'vitest';
import { medirLinha, pontoNaLinha } from '../src/esboco/vooVagalume';
import { wav } from '../src/esboco/somVagalume';

describe('esboço 030, rodada 3: o voo do vaga-lume pela trilha', () => {
  const linha = [
    [0, 0, 0],
    [3, 0, 0],
    [3, 0, 4],
  ];
  it('anda pela linha (nunca corta a quina)', () => {
    expect(pontoNaLinha(linha, 0)).toEqual([0, 0, 0]);
    expect(pontoNaLinha(linha, 3)).toEqual([3, 0, 0]);
    expect(pontoNaLinha(linha, 5)).toEqual([3, 0, 2]);
    expect(pontoNaLinha(linha, 99)).toEqual([3, 0, 4]);
    expect(pontoNaLinha(linha, -1)).toEqual([0, 0, 0]);
  });
  it('mede o comprimento e acha onde ele está na linha', () => {
    const m = medirLinha(linha, [3.4, 0, 1]);
    expect(m.total).toBeCloseTo(7);
    expect(m.perto).toBeCloseTo(4);
    expect(medirLinha(linha, [-2, 0, 0]).perto).toBe(0);
  });
});

describe('esboço 030, rodada 3: o WAV do som do vídeo', () => {
  it('cabeçalho de WAV 16 bits mono e amostras com teto', () => {
    const b = wav(new Float32Array([0, 1, -1, 2]), 44100);
    const d = new DataView(b.buffer);
    expect(String.fromCharCode(...b.subarray(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...b.subarray(8, 12))).toBe('WAVE');
    expect(d.getUint32(24, true)).toBe(44100);
    expect(d.getUint32(40, true)).toBe(8);
    expect(d.getInt16(46, true)).toBe(32767);
    expect(d.getInt16(48, true)).toBe(-32767);
    expect(d.getInt16(50, true)).toBe(32767);
  });
});
