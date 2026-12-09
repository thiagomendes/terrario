import { describe, expect, it } from 'vitest';
import { BAIXO_DA_MAO, CAIXA_DA_MAO, MARGEM_DA_MAO, boaParaDica, maoBoaParaDica } from '../../src/ui/alma/dicaToque';

describe('spec 027, parte 3 (n10): a mãozinha sozinha do tchau cabe inteira na tela', () => {
  // (o celular em pé, sem os controles de toque à vista)
  const [L, A] = [390, 844];
  it('perto da beira esquerda, onde o fantasminha fica à vista em pé, a mão inteira ainda cabe', () => {
    const x = CAIXA_DA_MAO.esq + 8 + MARGEM_DA_MAO + 2;
    expect(x).toBeLessThan(70);
    expect(maoBoaParaDica({ x, y: 400 }, L, A)).toBe(true);
    // (o balão, mais largo, continua pedindo os 70 px)
    expect(boaParaDica({ x, y: 400 }, L, A)).toBe(false);
  });
  it('com a mão cortada pela beira, não', () => {
    expect(maoBoaParaDica({ x: CAIXA_DA_MAO.esq + 8 + MARGEM_DA_MAO - 2, y: 400 }, L, A)).toBe(false);
    expect(maoBoaParaDica({ x: L - CAIXA_DA_MAO.dir - 8 - MARGEM_DA_MAO + 2, y: 400 }, L, A)).toBe(false);
    expect(maoBoaParaDica({ x: 200, y: 100 }, L, A)).toBe(false);
    expect(maoBoaParaDica({ x: 200, y: A * BAIXO_DA_MAO + 1 }, L, A)).toBe(false);
    // (embaixo, deitado, sem a barra nem os controles à vista, até `BAIXO_DA_MAO` da altura)
    expect(maoBoaParaDica({ x: 400, y: 390 * BAIXO_DA_MAO - 1 }, 844, 390)).toBe(true);
  });
});
