import { describe, expect, it } from 'vitest';
import { lerModoTeste, modoTesteDaPagina } from '../../src/render/modoTeste';

/** Spec 042: o modo de teste só liga com a chave certa; sem ela, o jogo da criança. */
describe('o modo de teste (spec 042)', () => {
  it('sem a chave, ou com lixo, nada muda', () => {
    const nenhum = { escala: 0, leve: false, desenhoMs: 0 };
    expect(lerModoTeste(null)).toEqual(nenhum);
    expect(lerModoTeste('')).toEqual(nenhum);
    expect(lerModoTeste('{')).toEqual(nenhum);
    expect(lerModoTeste('3')).toEqual(nenhum);
    expect(lerModoTeste('{"escala":-1,"leve":"sim","desenhoMs":"x"}')).toEqual(nenhum);
    // fora do navegador (sem armazenamento)
    expect(modoTesteDaPagina()).toEqual(nenhum);
  });

  it('lê a escala, o leve e o desenho espaçado, com teto', () => {
    expect(lerModoTeste('{"escala":2.5,"leve":true}')).toEqual({ escala: 2.5, leve: true, desenhoMs: 0 });
    expect(lerModoTeste('{"escala":99,"desenhoMs":1000}')).toEqual({ escala: 8, leve: false, desenhoMs: 1000 });
  });
});
