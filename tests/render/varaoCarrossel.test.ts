import { describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { GESTOS, TEMA_DO_GESTO, aplicarGesto, aplicarJuntas } from '../../src/personagem/gestos';
import { calcularPose, type Pose } from '../../src/personagem/poses';
import { FRACAO_CABECA, LIMITE_CABECA } from '../../src/personagem/vida';
import { CABECA_MORCEGO, GUIDAO_MORCEGO, PESCOCO_MORCEGO, VARAO_MORCEGO } from '../../src/render/baile/brinquedos';
import { JUNTAS_PASSEIO, semOsBracos } from '../../src/render/baile/passeios';
import { pontosDasOrelhonas } from '../../src/render/baile/morceguinho';
import { atravessado, cabecas, corpos, medirSentado, type MedidaSentado } from '../jogo/passageiroTrem';

/**
 * Spec 027, parte 3 (revisão de 8 dez): o varão do morceguinho, a haste do guidão e a cabeça do
 * morceguinho contra quem monta no carrossel. A 0,48, o varão atravessava os chapéus de aba, o
 * capacete de astronauta e, na reverência, a cabeça de todo mundo; a barra da saia de princesa e o
 * lençol do fantasminha entravam na cabeça do morceguinho.
 *
 * - **O varão e a haste** (decisão do orquestrador: longe do pior enfeite, com folga): nenhuma
 *   peça encosta, no catálogo inteiro parado (cabeças e o que vai no corpo) e, nos 12 enfeites que
 *   mais chegam perto, com a cabeça virando e balançando e em cada gesto da roda (os braços ficam
 *   de fora: as mãos seguram o guidão). O medidor conta a peça furada inteira (`atravessado`).
 * - **A cabeça, o pescoço e as orelhinhas do morceguinho** (bolas): os pontos finos de cada peça
 *   de quem monta (24 por volta) não entram neles mais que o teto do pano (6 cm), e o corpo e o
 *   rosto ficam longe.
 */
type V3 = [number, number, number];
const semBracos = (p: { junta: string }) => !['bracoD', 'bracoE', 'maoD', 'maoE'].includes(p.junta);
const g = GUIDAO_MORCEGO;

/** O que é fino e reto no morceguinho: o eixo, de ponta a ponta, e o raio. */
const EIXOS: { nome: string; a: V3; c: V3; raio: number }[] = [
  { nome: 'varão', a: [0, -0.6, VARAO_MORCEGO], c: [0, 3.2, VARAO_MORCEGO], raio: 0.045 },
  { nome: 'haste do guidão', a: [0, g.y, g.z], c: [0, g.y, VARAO_MORCEGO], raio: 0.026 },
];
/** As bolas do morceguinho perto de quem monta (o meio e os raios). */
const BOLAS: { nome: string; c: V3; r: V3 }[] = [
  { nome: 'cabeça', c: [0, CABECA_MORCEGO.y, CABECA_MORCEGO.z], r: [0.28, 0.25, 0.25] },
  { nome: 'pescoço', c: [...PESCOCO_MORCEGO.c] as V3, r: [...PESCOCO_MORCEGO.r] as V3 },
  ...[-1, 1].map((s) => orelhona(s)),
];
/**
 * A orelhona de um lado (parte 3: a alternativa `A`, larga e aberta para o lado), como a bola
 * achatada da caixa dos pontos do contorno dela.
 */
function orelhona(s: number): { nome: string; c: V3; r: V3 } {
  const ps = pontosDasOrelhonas(CABECA_MORCEGO).filter((p) => Math.sign(p[0]) === s);
  const c = [0, 1, 2].map((e) => (Math.min(...ps.map((p) => p[e])) + Math.max(...ps.map((p) => p[e]))) / 2) as V3;
  const r = [0, 1, 2].map((e) => (Math.max(...ps.map((p) => p[e])) - Math.min(...ps.map((p) => p[e]))) / 2) as V3;
  return { nome: 'orelha', c, r };
}
/** Quanto um ponto entra numa bola achatada (blocos; negativo: fora). */
function entra(p: V3, b: { c: V3; r: V3 }): number {
  const a = [(p[0] - b.c[0]) / b.r[0], (p[1] - b.c[1]) / b.r[1], (p[2] - b.c[2]) / b.r[2]];
  const q = [(p[0] - b.c[0]) / b.r[0] ** 2, (p[1] - b.c[1]) / b.r[1] ** 2, (p[2] - b.c[2]) / b.r[2] ** 2];
  const k0 = Math.hypot(a[0], a[1], a[2]);
  const k1 = Math.hypot(q[0], q[1], q[2]);
  return k1 > 0 ? -(k0 * (k0 - 1)) / k1 : Math.min(...b.r);
}

function posesDoCarrossel(): { nome: string; pose: Pose; gesto: boolean }[] {
  const base = (tempo: number) =>
    calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo });
  const lista: { nome: string; pose: Pose; gesto: boolean }[] = [];
  const virada = LIMITE_CABECA * FRACAO_CABECA;
  for (let t = 0; t < 2; t += 0.5)
    for (const giro of [0, -virada, virada])
      lista.push({
        nome: `montada ${t}${giro ? ` olhando ${giro > 0 ? 'para um lado' : 'para o outro'}` : ''}`,
        pose: aplicarJuntas({ ...base(t), cabecaGiro: giro }, JUNTAS_PASSEIO.carrossel, 1),
        gesto: false,
      });
  for (const gg of GESTOS.filter((x) => (TEMA_DO_GESTO[x.id] ?? 'noite-das-fantasias') === 'noite-das-fantasias')) {
    const dur = Number.isFinite(gg.duracao) ? gg.duracao : 1.5;
    for (let f = 0.1; f <= dur; f += 0.1)
      lista.push({
        nome: `${gg.id} ${f.toFixed(1)}`,
        pose: aplicarJuntas(aplicarGesto(base(f), gg.id, f), semOsBracos(JUNTAS_PASSEIO.carrossel), 1),
        gesto: true,
      });
  }
  return lista;
}

/** A menor folga do varão e da haste (blocos, sem a grossura deles), e de qual. */
function folgaDosEixos(med: MedidaSentado): { f: number; onde: string } {
  let m = { f: Infinity, onde: '' };
  for (const e of EIXOS) {
    const f = atravessado(med, e.a, e.c, e.raio);
    if (f < m.f) m = { f, onde: e.nome };
  }
  return m;
}
/** O quanto os pontos de quem monta entram nas bolas do morceguinho, e onde. */
function entraNasBolas(med: MedidaSentado): { f: number; onde: string } {
  let m = { f: -Infinity, onde: '' };
  for (const p of med.pontos as V3[])
    for (const b of BOLAS) {
      const f = entra(p, b);
      if (f > m.f) m = { f, onde: b.nome };
    }
  return m;
}

describe('spec 027 (parte 3, revisão de 8 dez): o varão e a cabeça do morceguinho longe de quem monta', () => {
  const poses = posesDoCarrossel();
  const lista = [...cabecas(), ...corpos()];
  const vistos = new Set<string>();
  const enfeite = (rotulo: string) => rotulo.replace(/^.* cabelo \d+ /, '');

  it(
    'o varão e a haste do guidão: nenhuma peça de quem monta encosta neles, parada, olhando para os lados e em cada gesto',
    () => {
      const medidos = lista
        .map((c) => ({ c, ...folgaDosEixos(medirSentado(c.a, poses[0].pose, false, { so: semBracos })) }))
        .sort((x, y) => x.f - y.f);
      console.log(`VARAO parada: ${medidos.length}; a menor folga ${medidos[0].f.toFixed(3)} (${medidos[0].c.rotulo}, ${medidos[0].onde})`);
      vistos.clear();
      const piores = medidos.filter((m) => !vistos.has(enfeite(m.c.rotulo)) && vistos.add(enfeite(m.c.rotulo)));
      let pior = { f: medidos[0].f, quem: `${medidos[0].c.rotulo} (parada, ${medidos[0].onde})` };
      for (const m of piores.slice(0, 12)) {
        let f = m.f;
        let quem = `${m.c.rotulo} (parada, ${m.onde})`;
        for (const p of poses) {
          const r = folgaDosEixos(medirSentado(m.c.a, p.pose, p.gesto, { so: semBracos }));
          if (r.f < f) {
            f = r.f;
            quem = `${m.c.rotulo} (${p.nome}, ${r.onde})`;
          }
        }
        console.log(`VARAO: ${f.toFixed(3)} (${quem})`);
        if (f < pior.f) pior = { f, quem };
      }
      expect(pior.f, pior.quem).toBeGreaterThan(0);
    },
    900_000,
  );

  it(
    'a cabeça, o pescoço e as orelhinhas do morceguinho: o pano entra no máximo um dedinho, e o corpo e o rosto ficam longe',
    () => {
      const EH_PANO = /^(saia|lencol)/;
      let pano = { f: -Infinity, quem: '' };
      let resto = { f: -Infinity, quem: '' };
      const medidos: { c: (typeof lista)[number]; f: number }[] = [];
      for (const c of lista) {
        const p = entraNasBolas(medirSentado(c.a, poses[0].pose, false, { so: (q) => semBracos(q) && EH_PANO.test(q.nome), volta: 12 }));
        const r = entraNasBolas(medirSentado(c.a, poses[0].pose, false, { so: (q) => semBracos(q) && !EH_PANO.test(q.nome), volta: 12 }));
        if (p.f > pano.f) pano = { f: p.f, quem: `${c.rotulo} (parada, ${p.onde})` };
        if (r.f > resto.f) resto = { f: r.f, quem: `${c.rotulo} (parada, ${r.onde})` };
        medidos.push({ c, f: Math.max(p.f, r.f) });
      }
      // (os 12 enfeites que mais chegam perto, com todas as poses)
      medidos.sort((x, y) => y.f - x.f);
      vistos.clear();
      for (const m of medidos.filter((x) => !vistos.has(enfeite(x.c.rotulo)) && vistos.add(enfeite(x.c.rotulo))).slice(0, 12))
        for (const p of poses) {
          const a = entraNasBolas(medirSentado(m.c.a, p.pose, p.gesto, { so: (q) => semBracos(q) && EH_PANO.test(q.nome), volta: 12 }));
          const b = entraNasBolas(medirSentado(m.c.a, p.pose, p.gesto, { so: (q) => semBracos(q) && !EH_PANO.test(q.nome), volta: 12 }));
          if (a.f > pano.f) pano = { f: a.f, quem: `${m.c.rotulo} (${p.nome}, ${a.onde})` };
          if (b.f > resto.f) resto = { f: b.f, quem: `${m.c.rotulo} (${p.nome}, ${b.onde})` };
        }
      console.log(`CABECA pano: entra ${pano.f.toFixed(3)} (${pano.quem}); o resto: ${resto.f.toFixed(3)} (${resto.quem})`);
      expect(pano.f, pano.quem).toBeLessThan(0.06);
      expect(resto.f, resto.quem).toBeLessThan(-0.02);
    },
    900_000,
  );
});
