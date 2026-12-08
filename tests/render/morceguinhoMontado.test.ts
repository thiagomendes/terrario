import { describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { GESTOS, TEMA_DO_GESTO, aplicarGesto, aplicarJuntas } from '../../src/personagem/gestos';
import { calcularPose, type Pose } from '../../src/personagem/poses';
import { FRACAO_CABECA, LIMITE_CABECA } from '../../src/personagem/vida';
import { CORPOS, IDS_MODELOS, aparenciaPadrao, aplicarCorpo, type Aparencia } from '../../src/personagem/aparencia';
import { FANTASIAS, FANTASIAS_DE_MORADOR, FANTASIAS_PREMIUM } from '../../src/personagem/fantasias';
import type { Peca } from '../../src/personagem/boneco';
import { PREMIUM } from '../../src/jogo/alma';
import { PESCOCO_MORCEGO } from '../../src/render/baile/brinquedos';
import { CORPO_MORCEGO, SELA_MORCEGO, pecasFinasDaAsa } from '../../src/render/baile/morceguinho';
import { JUNTAS_PASSEIO, semOsBracos } from '../../src/render/baile/passeios';
import { atravessado, medirSentado, type MedidaSentado } from '../jogo/passageiroTrem';

/**
 * Spec 027, parte 3 (M1, portão visual): quem monta no morceguinho do carrossel (a alternativa `A`
 * do dono, 8 dez) contra o corpo e as asas dele, com cada fantasia, medido com `atravessado` (conta
 * a grossura inteira atravessada, e não só até o meio da peça). Antes, as pernas juntas entravam
 * inteiras no corpo do morceguinho, e a asa nova, na raiz de antes, cortava a cintura.
 *
 * - **As pernas** (abertas: `JUNTAS_PASSEIO.carrossel.pernasAbre`) passam por fora do corpo, da
 *   barriga, do pescoço e da sela: o corpo do morceguinho, varrido de lado a lado em retas de 2 em
 *   2 cm, não atravessa perna nenhuma; no máximo a coxa encosta, afundando um dedinho no pelúcia
 *   (`ENCOSTA`).
 * - **As asas** (a membrana, varrida de ponta a ponta, o braço, os dedos e a garrinha do pulso)
 *   não encostam em nada de quem monta: nem na perna, na saia, na capa, no lençol, nas asas do
 *   dragão, nem na cintura.
 *
 * Quem: cada modelo e corpo, sem fantasia, com cada fantasia (dos temas, dos moradores e as
 * premium) e com cada premium vestível que não é chapéu (a roupa, as costas, a mão e o ombro).
 * Como: parada (o respirar), olhando para os lados, e os 12 piores em cada gesto da roda, quadro a
 * quadro (as pernas e o corpo são do carrossel; os braços, do gesto).
 */
type V3 = [number, number, number];

/** O quanto a coxa pode afundar no corpo de pelúcia do morceguinho (blocos). */
const ENCOSTA = 0.03;

function vestidos(): { rotulo: string; a: Aparencia }[] {
  const lista: { rotulo: string; a: Aparencia }[] = [];
  const vestiveis = PREMIUM.filter((p) => !['andar', 'fantasia', 'chapeu'].includes(p.categoria));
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

/**
 * O corpo do morceguinho varrido de lado a lado: retas em x, de 2 em 2 cm em y e z, cada uma de
 * uma beira à outra da bola achatada (ou da sela), por dentro dela.
 */
function retasDoCorpo(): { nome: string; a: V3; c: V3 }[] {
  const out: { nome: string; a: V3; c: V3 }[] = [];
  const bolas = [...CORPO_MORCEGO, { nome: 'pescoço', c: [...PESCOCO_MORCEGO.c] as V3, r: [...PESCOCO_MORCEGO.r] as V3 }];
  const passo = 0.02;
  for (const b of bolas)
    for (let y = b.c[1] - b.r[1]; y <= b.c[1] + b.r[1]; y += passo)
      for (let z = b.c[2] - b.r[2]; z <= b.c[2] + b.r[2]; z += passo) {
        const u = 1 - ((y - b.c[1]) / b.r[1]) ** 2 - ((z - b.c[2]) / b.r[2]) ** 2;
        if (u <= 0) continue;
        const w = b.r[0] * Math.sqrt(u);
        out.push({ nome: b.nome, a: [b.c[0] - w, y, z], c: [b.c[0] + w, y, z] });
      }
  const s = SELA_MORCEGO;
  for (let y = s.c[1] - s.t[1] / 2; y <= s.c[1] + s.t[1] / 2 + 1e-9; y += passo / 2)
    for (let z = s.c[2] - s.t[2] / 2; z <= s.c[2] + s.t[2] / 2 + 1e-9; z += passo)
      out.push({ nome: 'sela', a: [s.c[0] - s.t[0] / 2, y, z], c: [s.c[0] + s.t[0] / 2, y, z] });
  return out;
}
const RETAS = retasDoCorpo();
const ASAS = [...pecasFinasDaAsa(-1), ...pecasFinasDaAsa(1)];

/** A menor folga (negativa: atravessa) de um conjunto de retas contra quem monta, e de qual. */
function folga(med: MedidaSentado, retas: { nome: string; a: V3; c: V3; raio?: number }[]): { f: number; onde: string } {
  const { min, max } = med.caixa;
  let m = { f: Infinity, onde: '' };
  for (const r of retas) {
    const raio = r.raio ?? 0;
    // (longe da caixa de quem monta: nem chega perto)
    let fora = 0;
    for (let e = 0; e < 3; e++) fora = Math.max(fora, Math.min(r.a[e], r.c[e]) - raio - max[e], min[e] - Math.max(r.a[e], r.c[e]) - raio);
    if (fora > m.f) continue;
    const f = atravessado(med, r.a, r.c, raio);
    if (f < m.f) m = { f, onde: r.nome };
  }
  return m;
}

const pernas = (p: Peca) => p.junta === 'pernaD' || p.junta === 'pernaE';
const todos = () => true;

describe('spec 027 (parte 3, M1): montada no morceguinho, as pernas por fora do corpo dele e as asas longe dela', () => {
  const poses = posesDoCarrossel();
  const lista = vestidos();

  function medir(so: (p: Peca) => boolean, retas: typeof RETAS | typeof ASAS, rotulo: string) {
    const medidos = lista
      .map((c) => ({ c, ...folga(medirSentado(c.a, poses[0].pose, false, { so, volta: 6 }), retas) }))
      .sort((x, y) => x.f - y.f);
    console.log(`${rotulo} parada: ${medidos.length}; a menor folga ${medidos[0].f.toFixed(3)} (${medidos[0].c.rotulo}, ${medidos[0].onde})`);
    let pior = { f: medidos[0].f, quem: `${medidos[0].c.rotulo} (parada, ${medidos[0].onde})` };
    for (const m of medidos.slice(0, 12)) {
      let f = m.f;
      let quem = `${m.c.rotulo} (parada, ${m.onde})`;
      for (const p of poses) {
        const r = folga(medirSentado(m.c.a, p.pose, p.gesto, { so, volta: 6 }), retas);
        if (r.f < f) {
          f = r.f;
          quem = `${m.c.rotulo} (${p.nome}, ${r.onde})`;
        }
      }
      console.log(`${rotulo}: ${f.toFixed(3)} (${quem})`);
      if (f < pior.f) pior = { f, quem };
    }
    return pior;
  }

  it(
    'as pernas: o corpo, a barriga, o pescoço e a sela do morceguinho não atravessam perna nenhuma (a coxa só encosta)',
    () => {
      const pior = medir(pernas, RETAS, 'PERNAS');
      expect(pior.f, pior.quem).toBeGreaterThan(-ENCOSTA);
    },
    900_000,
  );

  it(
    'as asas: nada de quem monta encosta nelas (a perna, a saia, a capa, o lençol, a cintura)',
    () => {
      const pior = medir(todos, ASAS, 'ASAS');
      expect(pior.f, pior.quem).toBeGreaterThan(0);
    },
    900_000,
  );

  it('as pernas abertas só no carrossel: nas outras poses de sentar, nada muda', () => {
    for (const [nome, j] of Object.entries(JUNTAS_PASSEIO))
      if (nome !== 'carrossel') expect(j.pernasAbre, nome).toBeUndefined();
    expect(JUNTAS_PASSEIO.carrossel.pernasAbre).toBeGreaterThan(0);
    // (natural, e não arreganhado: menos de 20 graus para cada lado)
    expect(JUNTAS_PASSEIO.carrossel.pernasAbre).toBeLessThan(0.35);
  });
});
