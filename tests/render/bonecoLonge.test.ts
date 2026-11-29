import { describe, expect, it } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { criarBoneco } from '../../src/render/boneco';
import { normalizarAparencia } from '../../src/personagem/aparencia';
import { planoBoneco, type Peca } from '../../src/personagem/boneco';
import '../../src/temas/todos';

/**
 * Spec 027 (T22, desempenho): o boneco de longe dos moradores (as mesmas peças com menos gomos,
 * nos mesmos ossos).
 *
 * (29 nov: o monstrinho de tufos, o pior caso de antes, foi redesenhado por decisão do dono, sem
 * os tufos. O teste do boneco de longe passou a olhar o morador mais pesado de hoje, o de cabelo
 * de cachinhos (o estilo 4, feito de bolinhas), com o mesmo limite de 40%; e o teste dos tufos
 * virou o do desenho novo do monstrinho: o capuz existe, o rosto fica à mostra e não há tufo. O
 * mesmo teste do `feat/027-parte-2`, trazido junto com o desenho para as imagens da marca.)
 */
const triangulos = (ms: Mesh[]) =>
  ms.filter((m) => m.isEnabled(false)).reduce((s, m) => s + (m.getTotalIndices() / 3), 0);

/** A meia-medida de uma peça (a esfera guarda o raio; a caixa, a medida inteira). */
const meia = (p: Peca): [number, number, number] =>
  p.forma === 'esfera' ? [p.tamanho[0], p.tamanho[1], p.tamanho[2]] : [p.tamanho[0] / 2, p.tamanho[1] / 2, p.tamanho[2] / 2];

describe('spec 027 (T22): o boneco de longe', () => {
  // o morador mais pesado de hoje: o cabelo de cachinhos, de bolinhas
  const aparencia = normalizarAparencia({ cabeloEstilo: 4 });

  it('o monstrinho redesenhado: o capuz existe, o rosto fica à mostra e não há tufo', () => {
    const monstrinho = normalizarAparencia({ fantasia: { id: 'monstrinho-peludo', cor: 0 } });
    const pecas = planoBoneco(monstrinho).pecas;
    expect(pecas.filter((p) => p.nome.startsWith('peludo-tufo'))).toEqual([]);
    const nomes = new Set(pecas.map((p) => p.nome));
    for (const n of ['monstro-capuz', 'monstro-nuca', 'monstro-lado-1', 'monstro-lado1', 'monstro-barriga']) expect(nomes.has(n), n).toBe(true);
    // nenhuma peça do capuz na frente dos olhos do boneco: o rosto à mostra
    const olhos = pecas.filter((p) => p.junta === 'cabeca' && /^olho/.test(p.nome));
    expect(olhos.length).toBeGreaterThan(0);
    for (const o of olhos)
      for (const p of pecas.filter((q) => q.junta === 'cabeca' && q.nome.startsWith('monstro-'))) {
        const [mx, my, mz] = meia(p);
        const cobre =
          Math.abs(o.pos[0] - p.pos[0]) < mx && Math.abs(o.pos[1] - p.pos[1]) < my && p.pos[2] + mz > o.pos[2];
        expect(cobre, `${p.nome} na frente de ${o.nome}`).toBe(false);
      }
  });

  it('com esqueleto: de longe, as mesmas malhas com menos de 40% dos triângulos, e volta', () => {
    const scene = new Scene(new NullEngine());
    const b = criarBoneco(scene, aparencia, 'm', undefined, true, true, true);
    const malhas = () => b.raiz.getChildMeshes() as Mesh[];
    const perto = triangulos(malhas());
    const nPerto = malhas().filter((m) => m.isEnabled(false)).length;
    expect(b.deLonge?.()).toBe(false);
    expect(b.definirLonge?.(true)).toBe(true);
    expect(b.deLonge?.()).toBe(true);
    const longe = triangulos(malhas());
    expect(longe).toBeGreaterThan(0);
    expect(longe).toBeLessThan(perto * 0.4);
    // a mesma quantidade de malhas acesas (um material por malha, como perto), no mesmo esqueleto
    const acesas = malhas().filter((m) => m.isEnabled(false));
    expect(acesas).toHaveLength(nPerto);
    for (const m of acesas) {
      expect(m.name.endsWith('-fundida-longe')).toBe(true);
      expect(m.skeleton).toBe(malhas().find((q) => q.name.endsWith('-fundida'))!.skeleton);
    }
    // escondido, nada aparece; de volta, só as de perto
    b.definirVisivel(false);
    expect(malhas().filter((m) => m.isEnabled(false))).toHaveLength(0);
    b.definirVisivel(true);
    b.definirLonge?.(false);
    expect(triangulos(malhas())).toBe(perto);
    // trocar de roupa refaz tudo (o de longe sai junto)
    b.aplicarAparencia(normalizarAparencia({}));
    expect(malhas().some((m) => m.name.endsWith('-fundida-longe'))).toBe(false);
    scene.dispose();
  });

  it('sem esqueleto (o boneco da criança) não há boneco de longe', () => {
    const scene = new Scene(new NullEngine());
    const b = criarBoneco(scene, aparencia, 'p', undefined, true, true);
    expect(b.definirLonge?.(true)).toBe(false);
    expect(b.deLonge?.()).toBe(false);
    scene.dispose();
  });
});
