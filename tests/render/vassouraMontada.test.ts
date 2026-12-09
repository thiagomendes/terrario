import { describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { calcularPose } from '../../src/personagem/poses';
import { CORPOS, IDS_MODELOS, aparenciaPadrao, aplicarCorpo, type Aparencia } from '../../src/personagem/aparencia';
import { FANTASIAS, FANTASIAS_DE_MORADOR, FANTASIAS_PREMIUM } from '../../src/personagem/fantasias';
import { planoBoneco, type Peca } from '../../src/personagem/boneco';
import { PREMIUM } from '../../src/jogo/alma';
import type { EstadoAndar } from '../../src/personagem/brinquedoAndar';
import {
  comprimentoDaCapa,
  levantaCapaNaVassoura,
  pedacosDoCabo,
  poseNaVassoura,
  varetasDaVassoura,
  VASSOURA,
} from '../../src/personagem/vassouraBoneco';
import { atravessado, medirSentado, type MedidaSentado } from '../jogo/passageiroTrem';

/**
 * Spec 027, parte 3 (portão visual): montada na vassoura nova (a alternativa `A` do dono, 8 dez:
 * sentada no cabo, as pernas para a frente e abertas dos dois lados dele, voando baixinho), com
 * cada fantasia, medido com `atravessado` (a grossura inteira atravessada):
 *
 * - **As pernas** ficam de um lado e do outro do cabo: o cabo e a palha não atravessam nenhuma, e
 *   no máximo a coxa encosta no cabo (`ENCOSTA`), parada e no balanço das pernas andando.
 * - **A capa e o chapéu** (e o cabelo, os enfeites e a cabeça) não encostam no cabo nem na palha.
 * - **A saia e o lençol:** o cabo passa por baixo do pano, como uma vassoura de verdade debaixo do
 *   vestido: entra pela barra de trás e sai pela da frente (o pano é casca, sem miolo). O que não
 *   pode é a palha ficar dentro do pano: as varetas não atravessam a saia nem o lençol mais que a
 *   beirada da barra (`BARRA`).
 *
 * Os braços ficam de fora (as mãos fecham no cabo) e o tronco também (ela senta nele).
 *
 * **De propósito, não medido:** o cabo contra o quadril, o tronco e a saia. Sentada no cabo, ele
 * passa por baixo do quadril e por dentro da saia (medido com `atravessado`, de 15 a 30 cm, porque
 * o quadril e o pano contam como cheios): é o lugar onde ela senta, e nas fotos do portão visual
 * (`capturas-027/parte3/desenhos/`) o cabo sai debaixo do vestido, entre os joelhos, sem
 * atravessar nada à vista. O orquestrador conferiu e aceitou (8 dez).
 */
type V3 = [number, number, number];

/** O quanto a coxa pode afundar no cabo (blocos). */
const ENCOSTA = 0.03;
/** O quanto a ponta da palha pode passar por dentro da barra do pano (blocos). */
const BARRA = 0.06;

function vestidos(): { rotulo: string; a: Aparencia }[] {
  const lista: { rotulo: string; a: Aparencia }[] = [];
  const vestiveis = PREMIUM.filter((p) => !['andar', 'fantasia'].includes(p.categoria));
  for (const modelo of IDS_MODELOS)
    for (const corpo of CORPOS) {
      const base = aplicarCorpo(aparenciaPadrao(modelo), corpo);
      const rot = `${modelo} ${corpo}`;
      lista.push({ rotulo: `${rot} sem fantasia`, a: base });
      for (const f of [...FANTASIAS, ...FANTASIAS_DE_MORADOR])
        lista.push({ rotulo: `${rot} fantasia ${f.id}`, a: { ...base, fantasia: { id: f.id, cor: 0 } } });
      for (const f of FANTASIAS_PREMIUM) lista.push({ rotulo: `${rot} premium ${f.id}`, a: { ...base, premium: { fantasia: f.id } } });
      for (const p of vestiveis) lista.push({ rotulo: `${rot} ${p.id}`, a: { ...base, premium: { [p.categoria]: p.id } } });
    }
  return lista;
}

/** A vassoura no espaço medido do boneco (a prancha fica nos pés, com a escala do boneco). */
function pecasDaVassoura(k: number): { cabo: { nome: string; a: V3; c: V3; raio: number }[]; palha: { nome: string; a: V3; c: V3; raio: number }[] } {
  const em = (q: V3): V3 => [q[0] * k, q[1] * k, q[2] * k];
  return {
    cabo: pedacosDoCabo().map(([a, c], i) => ({ nome: `cabo ${i}`, a: em(a), c: em(c), raio: 0.034 * k })),
    palha: varetasDaVassoura().map((v, i) => ({ nome: `vareta ${i}`, a: em(v.a), c: em(v.c), raio: v.raio * k })),
  };
}

/** A pose montada: parada, e andando nos dois extremos do balanço das pernas. */
const ESTADOS: { nome: string; e: EstadoAndar }[] = [
  { nome: 'parada', e: { t: 0, roda: 0, pedal: 0, andando: 0, vel: 0 } as EstadoAndar },
  ...[1, -1].map((s) => ({
    nome: `andando ${s > 0 ? 'uma perna' : 'a outra'} na frente`,
    e: { t: (s * Math.PI) / 2 / VASSOURA.balanca.ritmo, roda: 0, pedal: 0, andando: 1, vel: 3 } as EstadoAndar,
  })),
];
const POSE = calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo: 0 });

function medir(a: Aparencia, e: EstadoAndar, so: (p: Peca) => boolean): MedidaSentado {
  return medirSentado(a, POSE, false, {
    so,
    volta: 8,
    ajustar: (r, plano) => poseNaVassoura(r, POSE, e, plano.juntas.pernaE.pos[1], comprimentoDaCapa(plano.pecas)),
  });
}

function folga(med: MedidaSentado, retas: { nome: string; a: V3; c: V3; raio: number }[]): { f: number; onde: string } {
  let m = { f: Infinity, onde: '' };
  for (const r of retas) {
    const f = atravessado(med, r.a, r.c, r.raio);
    if (f < m.f) m = { f, onde: r.nome };
  }
  return m;
}

const BRACOS = ['bracoD', 'bracoE', 'maoD', 'maoE'];
const EH_PANO = /^(saia|lencol|vestido)|-saia|tronco-pano/;
const pernas = (p: Peca) => p.junta === 'pernaD' || p.junta === 'pernaE';
const pano = (p: Peca) => !BRACOS.includes(p.junta) && !pernas(p) && (EH_PANO.test(p.nome) || p.junta === 'saia');
const capaECabeca = (p: Peca) => p.junta === 'capa' || p.junta === 'cabeca' || p.junta === 'topete' || /^(capa|asa)/.test(p.nome);

describe('spec 027 (parte 3): montada na vassoura, nada atravessa a vassoura', () => {
  const lista = vestidos();

  function pior(so: (p: Peca) => boolean, qual: 'cabo' | 'palha' | 'tudo', rotulo: string) {
    let p = { f: Infinity, quem: '' };
    for (const c of lista) {
      const v = pecasDaVassoura(planoBoneco(c.a).escala);
      const retas = qual === 'tudo' ? [...v.cabo, ...v.palha] : v[qual];
      for (const { nome, e } of ESTADOS) {
        const med = medir(c.a, e, so);
        if (!med.pontos.length) continue;
        const r = folga(med, retas);
        if (r.f < p.f) p = { f: r.f, quem: `${c.rotulo} (${nome}, ${r.onde})` };
      }
    }
    console.log(`VASSOURA ${rotulo}: ${p.f.toFixed(3)} (${p.quem})`);
    return p;
  }

  it(
    'as pernas: de um lado e do outro do cabo, sem atravessar o cabo nem a palha',
    () => {
      const p = pior(pernas, 'tudo', 'pernas');
      expect(p.f, p.quem).toBeGreaterThan(-ENCOSTA);
    },
    900_000,
  );

  it(
    'a capa, o chapéu e a cabeça não encostam na vassoura',
    () => {
      const p = pior(capaECabeca, 'tudo', 'capa e cabeça');
      expect(p.f, p.quem).toBeGreaterThan(0);
    },
    900_000,
  );

  it(
    'a saia e o lençol: a palha não fica por dentro do pano',
    () => {
      const p = pior(pano, 'palha', 'pano e palha');
      expect(p.f, p.quem).toBeGreaterThan(-BARRA);
    },
    900_000,
  );

  it('portão visual (3ª rodada): cada capa levanta pelo comprimento dela; a curta da bruxinha cai, e a comprida de estrelas voa longe da palha', () => {
    const base = aparenciaPadrao(IDS_MODELOS[0]);
    const capa = (a: Aparencia) => comprimentoDaCapa(planoBoneco(a).pecas);
    const bruxinha = capa({ ...base, fantasia: { id: 'bruxinha-festa', cor: 0 } });
    const vampiro = capa({ ...base, fantasia: { id: 'vampirinho-festa', cor: 0 } });
    const estrelas = capa({ ...base, premium: { costas: 'capa-estrelas' } });
    console.log(`CAPA na vassoura: bruxinha ${bruxinha.toFixed(3)} (${levantaCapaNaVassoura(bruxinha).toFixed(2)}), vampiro ${vampiro.toFixed(3)} (${levantaCapaNaVassoura(vampiro).toFixed(2)}), estrelas ${estrelas.toFixed(3)} (${levantaCapaNaVassoura(estrelas).toFixed(2)})`);
    expect(bruxinha).toBeLessThan(vampiro);
    expect(vampiro).toBeLessThan(estrelas);
    // (sem capa, nada; a curta quase nada: cai, e as dobras ficam à vista)
    expect(comprimentoDaCapa(planoBoneco(base).pecas)).toBe(0);
    expect(levantaCapaNaVassoura(bruxinha)).toBeLessThanOrEqual(VASSOURA.capaSentada.curta + 1e-9);
    expect(levantaCapaNaVassoura(estrelas)).toBeCloseTo(VASSOURA.capaSentada.longa, 1);
  });
});
