import { describe, expect, it } from 'vitest';
import { aparenciaPadrao, vestirFantasia } from '../../src/personagem/aparencia';
import { planoBoneco } from '../../src/personagem/boneco';

/**
 * Spec 027: o monstrinho (o Bento e a fantasia de Monstrinho Peludo da criança), redesenhado em
 * 28 nov (decisão do dono, 4ª rodada do portão da parte 2): o macacão fofinho e o capuz de rosto
 * à mostra, como o do dragãozinho, com os olhinhos de monstro e as orelhinhas. Nada de tufos (de
 * perto, em volta do rosto, liam como cachos de cabelo), nada de franja e nada que leia como
 * chifre. (O mesmo teste do `feat/027-parte-2`, trazido junto com o desenho para as imagens da
 * marca.)
 */
const plano = (id: 'bento-peludo' | 'monstrinho-peludo', cabeloEstilo = 0) =>
  planoBoneco(vestirFantasia({ ...aparenciaPadrao(), cabeloEstilo }, id));

describe('o monstrinho redesenhado (28 nov)', () => {
  for (const id of ['bento-peludo', 'monstrinho-peludo'] as const) {
    it(`${id}: sem tufos, sem chifrinhos e sem franja`, () => {
      const p = plano(id);
      expect(p.pecas.filter((q) => q.nome.startsWith('peludo-tufo'))).toEqual([]);
      expect(p.pecas.filter((q) => /chifre|franja/.test(q.nome))).toEqual([]);
    });

    it(`${id}: o capuz, os olhinhos e as orelhinhas de monstro em cima`, () => {
      const p = plano(id);
      const nomes = new Set(p.pecas.map((q) => q.nome));
      for (const n of ['monstro-capuz', 'monstro-nuca', 'monstro-barriga', 'monstro-olho-1', 'monstro-olho1', 'monstro-orelha-1', 'monstro-orelha1'])
        expect(nomes.has(n), n).toBe(true);
      // os olhinhos de monstro ficam acima dos olhos do boneco (no capuz)
      const olhos = p.pecas.filter((q) => q.junta === 'cabeca' && /^olho/.test(q.nome));
      expect(olhos.length).toBeGreaterThan(0);
      const altoDosOlhos = Math.max(...olhos.map((q) => q.pos[1] + q.tamanho[1]));
      for (const q of p.pecas.filter((x) => /^monstro-olho/.test(x.nome))) expect(q.pos[1]).toBeGreaterThan(altoDosOlhos);
    });
  }

  it('o cabelo fica guardado dentro do capuz (nada de faixa de cabelo em cima dos olhos)', () => {
    for (let c = 0; c < 8; c++) {
      const p = plano('bento-peludo', c);
      const cabelo = p.pecas.filter(
        (q) => (q.junta === 'cabeca' || q.junta === 'topete') && /^(cabelo|topete|franja)/.test(q.nome),
      );
      expect(cabelo.map((q) => q.nome), `cabelo ${c}`).toEqual([]);
    }
  });

  it('o capuz é de pelúcia fosca, no verde vivo', () => {
    const p = plano('bento-peludo');
    const capuz = p.pecas.find((q) => q.nome === 'monstro-capuz')!;
    expect(capuz.cor.toLowerCase()).toBe('#5cb84a');
    expect(capuz.viva).toBe(false);
  });
});
