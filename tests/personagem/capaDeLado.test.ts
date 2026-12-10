import { describe, expect, it } from 'vitest';
import { CORPOS, IDS_MODELOS, aparenciaPadrao, aplicarCorpo, vestirFantasia, type Aparencia } from '../../src/personagem/aparencia';
import { planoBoneco, type Peca } from '../../src/personagem/boneco';
import { FANTASIAS_DE_MORADOR } from '../../src/personagem/fantasias';
import { conferirBalanco, escalasDaPose, girosDaPose, posesDeTeste } from './encaixe';

/**
 * Lista de depois da 027 (10 dez): as capas vistas de lado viravam uma vara ou uma tábua dura nas
 * costas, como uma espada (no vampiro, no herói, na capa de estrelas da lojinha, na bruxinha e no
 * príncipe). O pano agora é uma malha curva (`FormaDaCapa`, bonecoFesta.ts): cai em curva, as
 * beiras abraçam o corpo embaixo e o pano abre em dobras, com a bainha em rolinho.
 *
 * - **De lado, tem volume:** a sombra do pano no plano do lado (o fundo dele, em z) é larga, e não
 *   a grossura de uma placa.
 * - **Nada atravessa:** a capa de estrelas da lojinha e as capas dos moradores da festa passam
 *   pela mesma régua do balanço das fantasias da criança (`conferirBalanco`), em todo modelo.
 */

const CAPAS: Array<{ quem: string; a: (base: Aparencia) => Aparencia; fundo: number; corpos?: readonly ('feminino' | 'masculino')[] }> = [
  { quem: 'herói', a: (b) => vestirFantasia(b, 'heroi-relampago'), fundo: 0.15 },
  { quem: 'vampirinho', a: (b) => vestirFantasia(b, 'vampirinho-festa'), fundo: 0.15 },
  { quem: 'capa de estrelas', a: (b) => ({ ...b, premium: { costas: 'capa-estrelas' } }), fundo: 0.15 },
  { quem: 'bruxinha', a: (b) => vestirFantasia(b, 'bruxinha-festa'), fundo: 0.08 },
  // (a capa da realeza é só do príncipe: a princesa não tem capa)
  { quem: 'príncipe', a: (b) => vestirFantasia(b, 'realeza-estrelas'), fundo: 0.08, corpos: ['masculino'] },
];

/**
 * As estrelas, os pontinhos e a lua da capa de estrelas: vão por fora do veludo (nas costas), mais
 * longe do corpo que ele; a régua mede o pano.
 */
const NO_PANO = /^capa-(estrela|poeira|lua)/;

const EH_PANO = /^capa-(pano|veludo)$/;

/** O fundo do pano (em z, no espaço dele), com a bainha. */
function fundoDoPano(pano: Peca): number {
  const P = pano.malha?.pos ?? [];
  let z0 = Infinity;
  let z1 = -Infinity;
  for (let i = 2; i < P.length; i += 3) {
    z0 = Math.min(z0, P[i]);
    z1 = Math.max(z1, P[i]);
  }
  return z1 - z0 + pano.tamanho[2];
}

describe('as capas de lado são pano, e não uma vara (lista de depois da 027)', () => {
  for (const c of CAPAS)
    for (const corpo of c.corpos ?? CORPOS)
      it(`${c.quem} (${corpo}): de lado, o pano tem pelo menos ${c.fundo * 100} cm de fundo`, () => {
        const plano = planoBoneco(c.a(aplicarCorpo(aparenciaPadrao(), corpo)));
        const panos = plano.pecas.filter((p) => p.junta === 'capa' && EH_PANO.test(p.nome));
        expect(panos.map((p) => p.forma)).toEqual(['malha']);
        // (a bainha em rolinho vai junto, na mesma junta)
        expect(plano.pecas.some((p) => p.nome === `${panos[0].nome}-bainha` && p.junta === 'capa')).toBe(true);
        expect(fundoDoPano(panos[0])).toBeGreaterThanOrEqual(c.fundo);
      });

  it('a capa de estrelas e as capas dos moradores não atravessam pernas, braços nem corpo, em todo modelo', () => {
    const poses = posesDeTeste().filter((_, i) => i % 2 === 0 || i < 30);
    const vestir: Array<{ rotulo: string; a: (b: Aparencia) => Aparencia }> = [
      { rotulo: 'capa de estrelas', a: (b) => ({ ...b, premium: { costas: 'capa-estrelas' } }) },
      ...FANTASIAS_DE_MORADOR.map((f) => ({ rotulo: f.id, a: (b: Aparencia) => vestirFantasia(b, f.id) })),
    ];
    const falhas: string[] = [];
    let capas = 0;
    for (const v of vestir)
      for (const modelo of IDS_MODELOS)
        for (const corpo of CORPOS) {
          const plano = planoBoneco(v.a({ ...aplicarCorpo(aparenciaPadrao(modelo), corpo), cabeloEstilo: 2 }));
          if (!plano.pecas.some((p) => p.junta === 'capa')) continue;
          capas++;
          const pior = new Map<string, { medida: number; pose: string }>();
          for (const p of poses)
            for (const x of conferirBalanco(plano, girosDaPose(p), escalasDaPose(p))) {
              if (x.tipo !== 'capa' || NO_PANO.test(x.outra)) continue;
              const k = `${x.peca}/${x.outra}`;
              if ((pior.get(k)?.medida ?? 0) < x.medida) pior.set(k, { medida: x.medida, pose: p.nome });
            }
          for (const [k, x] of pior) falhas.push(`${v.rotulo} ${modelo} ${corpo}: ${k} ${x.medida.toFixed(3)} (${x.pose})`);
        }
    expect(capas).toBeGreaterThan(0);
    expect(falhas.slice(0, 30)).toEqual([]);
  }, 600_000);

  it('com capa, o cachecol vai por cima dela: a volta de trás fica atrás do pano, sem cortá-lo', () => {
    // (lista de depois da 027, 10 dez, decisão do orquestrador: a criança escolheu os dois, e o
    // cachecol não some; antes, a capa de estrelas levantada cortava a volta de trás dele, 9 cm)
    let vistos = 0;
    for (const modelo of IDS_MODELOS)
      for (const corpo of CORPOS) {
        const base = { ...aplicarCorpo(aparenciaPadrao(modelo), corpo), acessorio: 'cachecol' as const };
        const sem = planoBoneco(base).pecas.find((p) => p.nome === 'cachecol')!;
        const plano = planoBoneco({ ...base, premium: { costas: 'capa-estrelas' } });
        const com = plano.pecas.find((p) => p.nome === 'cachecol')!;
        // (fica no pescoço, só que para trás)
        expect(com.pos[2]).toBeLessThan(sem.pos[2]);
        vistos++;
        for (const p of posesDeTeste())
          for (const x of conferirBalanco(plano, girosDaPose(p), escalasDaPose(p)))
            expect(x.tipo === 'capa' && x.peca === 'cachecol' ? `${modelo} ${corpo} ${p.nome}: ${x.medida.toFixed(3)}` : '').toBe('');
      }
    expect(vistos).toBeGreaterThan(0);
  }, 600_000);
});
