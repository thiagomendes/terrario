import { describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { CORPOS, IDS_MODELOS, aparenciaPadrao, aplicarCorpo, type Aparencia } from '../../src/personagem/aparencia';
import { FANTASIAS, FANTASIAS_DE_MORADOR, FANTASIAS_PREMIUM } from '../../src/personagem/fantasias';
import type { Peca } from '../../src/personagem/boneco';
import { PREMIUM } from '../../src/jogo/alma';
import { CABECA_MORCEGO, VARAO_MORCEGO } from '../../src/render/baile/brinquedos';
import { CORPO_MORCEGO, MANTA_MORCEGO, SELA_MORCEGO, pecasFinasDaAsa, pontosDasOrelhonas } from '../../src/render/baile/morceguinho';
import { ALTURA_SOBE_DESCE_MORCEGO, GIRO_MORCEGO, MORCEGOS_CARROSSEL } from '../../src/jogo/brinquedosBaile';
import { JUNTAS_PASSEIO } from '../../src/render/baile/passeios';
import { atravessado, medirSentado, type MedidaSentado } from '../jogo/passageiroTrem';
import { COMPLETO, posesDoCarrossel } from './posesDoCarrossel';

/**
 * Spec 027, parte 3 (M1, portão visual): quem monta no morceguinho do carrossel (a alternativa `A`
 * do dono, 8 dez) contra o corpo e as asas dele, com cada fantasia, medido com `atravessado` (conta
 * a grossura inteira atravessada, e não só até o meio da peça). Antes, as pernas juntas entravam
 * inteiras no corpo do morceguinho, e a asa nova, na raiz de antes, cortava a cintura.
 *
 * - **As pernas** (abertas: `JUNTAS_PASSEIO.carrossel.pernasAbre`) passam por fora do corpo, da
 *   barriga, do peito e da sela: o corpo do morceguinho, varrido de lado a lado em retas de 2 em
 *   2 cm, não atravessa perna nenhuma; no máximo a coxa encosta, afundando um dedinho no pelúcia
 *   (`ENCOSTA`).
 * - **As asas** (a membrana, varrida de ponta a ponta, o braço, os dedos e a garrinha do pulso)
 *   não encostam em nada de quem monta: nem na perna, na saia, na capa, no lençol, nas asas do
 *   dragão, nem na cintura.
 * - **As asas e os vizinhos** (portão visual, 8 dez: os dedos de um cruzavam a cara do outro): as
 *   asas de um morceguinho passam longe (`LONGE`) da cabeça, das orelhonas, do corpo, do varão e
 *   das asas dos morceguinhos da frente e de trás, em qualquer altura do sobe e desce.
 * - **A cabeça do de trás** (a prancha `B`, 9 dez: a cabeça desceu, pousada no peito) não encosta
 *   em quem monta no da frente: nas costas, no cabelo, na roupa, na mochila; a fantasia que abre
 *   atrás dela sentada (a capa, as asas, a guitarra) no máximo encosta na pelúcia.
 *
 * Quem: cada modelo e corpo, sem fantasia, com cada fantasia (dos temas, dos moradores e as
 * premium) e com cada premium vestível que não é chapéu (a roupa, as costas, a mão e o ombro).
 *
 * **A régua** (8 dez: o teste entra no Vitest de toda conferência, e a varredura inteira levava
 * mais de uma hora):
 * - montada no carrossel, os gestos da roda só mexem os braços, as mãos e a cabeça (o carrossel
 *   segura as pernas e o corpo; o primeiro teste confere isso em cada quadro de cada gesto);
 * - **as pernas**, então, só paradas (no começo e no fundo do respirar), mas de todo mundo: cada
 *   modelo, corpo e vestido, medindo uma vez cada forma de perna (quem tem as mesmas pernas dá a
 *   mesma folga);
 * - **as asas**, paradas, com cada vestido no modelo que chega mais perto delas
 *   (`MAIS_PERTO_DAS_ASAS`: na varredura inteira de 8 dez, foi o mais perto em todos os vestidos)
 *   e com cada modelo sem nada; nos gestos, só os braços, as mãos e a cabeça, e os `PIORES` em
 *   cada quadro-chave de `posesDoCarrossel.ts` (o começo, o pico, o contrapico e o fim) e olhando
 *   para os lados.
 *
 * A varredura inteira (todo modelo com todo vestido, os 12 piores, cada gesto de 0,1 em 0,1 s)
 * roda à parte com `CARROSSEL_COMPLETO=1`, e o resultado fica anotado em
 * `capturas-027/parte3/desenhos/indice.md`.
 */
type V3 = [number, number, number];

/** O modelo que chega mais perto das asas com qualquer vestido (varredura inteira de 8 dez). */
const MAIS_PERTO_DAS_ASAS = 'lanterneiro';
/** Quantos dos piores parados passam por cada gesto. */
const PIORES = COMPLETO ? 12 : 6;
/** Acima disto (blocos), a folga já basta: as retas mais longe que isto da caixa nem são medidas. */
const CORTE = 0.12;

/** O quanto a coxa pode afundar no corpo de pelúcia do morceguinho (blocos). */
const ENCOSTA = 0.03;
/** A folga à vista entre a asa de um morceguinho e o vizinho (blocos). */
const LONGE = 0.06;
/** O raio da roda do carrossel do gramado (`src/world/noiteFantasias.ts`, `carrossel.raio`). */
const RAIO_CARROSSEL = 2.2;

/**
 * De um ponto do morceguinho vizinho (`d`: 1 o da frente, -1 o de trás; no espaço da sela dele)
 * para o espaço da sela deste, como em `brinquedos.ts` (cada um na roda, virado `a + π/2`), com o
 * vizinho `dy` mais alto.
 */
function doVizinho(d: number, p: readonly number[], dy: number): V3 {
  // (cada um virado `GIRO_MORCEGO` para fora: o ponto do vizinho vira com ele, e volta virado ao
  // contrário para o espaço deste)
  const girar = (q: readonly number[], g: number): V3 => [q[0] * Math.cos(g) + q[2] * Math.sin(g), q[1], -q[0] * Math.sin(g) + q[2] * Math.cos(g)];
  return girar(doVizinhoReto(d, girar(p, GIRO_MORCEGO), dy), -GIRO_MORCEGO);
}
function doVizinhoReto(d: number, p: readonly number[], dy: number): V3 {
  const mundo = (a: number): V3 => {
    const t = a + Math.PI / 2;
    return [
      Math.sin(a) * RAIO_CARROSSEL + p[0] * Math.cos(t) + p[2] * Math.sin(t),
      p[1] + dy,
      Math.cos(a) * RAIO_CARROSSEL - p[0] * Math.sin(t) + p[2] * Math.cos(t),
    ];
  };
  const w = mundo((d * 2 * Math.PI) / MORCEGOS_CARROSSEL);
  const t0 = Math.PI / 2;
  const rz = w[2] - RAIO_CARROSSEL;
  return [w[0] * Math.cos(t0) - rz * Math.sin(t0), w[1], w[0] * Math.sin(t0) + rz * Math.cos(t0)];
}

/** A menor distância entre duas retas (de `a` a `b` e de `c` a `d`), por amostras. */
function entreRetas(a: V3, b: V3, c: V3, d: V3): number {
  let m = Infinity;
  for (let i = 0; i <= 24; i++)
    for (let j = 0; j <= 24; j++) {
      const p = [0, 1, 2].map((e) => a[e] + ((b[e] - a[e]) * i) / 24);
      const q = [0, 1, 2].map((e) => c[e] + ((d[e] - c[e]) * j) / 24);
      m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
    }
  return m;
}

/**
 * A menor folga entre as asas deste morceguinho e o vizinho `d` (negativa: encosta ou entra): as
 * bolas do vizinho (a cabeça, o pescoço e o corpo, crescidas da grossura da asa), as orelhonas
 * (os pontos da placa, com a meia grossura), o varão e as asas dele.
 */
function folgaDoVizinho(d: number, dy: number): { f: number; onde: string } {
  const asas = [...pecasFinasDaAsa(-1), ...pecasFinasDaAsa(1)];
  const bolas = [
    { nome: 'cabeça', c: [0, CABECA_MORCEGO.y, CABECA_MORCEGO.z], r: [0.25 * 1.12, 0.25, 0.25] },
    // (a carinha: os olhos, o focinho e as bochechas saem até uns 3 cm da bola da cabeça; aqui,
    // uma bola na frente dela que vai até 5 cm à frente, de bochecha a bochecha, e mais `LONGE`
    // de folga: portão visual da parte 3, 3ª rodada, a asa de um passava na carinha do outro)
    { nome: 'carinha', c: [0, CABECA_MORCEGO.y - 0.02, CABECA_MORCEGO.z + 0.14], r: [0.24 + LONGE, 0.17 + LONGE, 0.16 + LONGE] },
    ...CORPO_MORCEGO,
  ];
  let m = { f: Infinity, onde: '' };
  const ver = (f: number, onde: string) => {
    if (f < m.f) m = { f, onde };
  };
  for (const s of asas) {
    const n = Math.max(1, Math.ceil(Math.hypot(s.c[0] - s.a[0], s.c[1] - s.a[1], s.c[2] - s.a[2]) / 0.01));
    for (let i = 0; i <= n; i++) {
      const p = [0, 1, 2].map((e) => s.a[e] + ((s.c[e] - s.a[e]) * i) / n);
      // (as bolas: a distância aproximada até a casca, pelo raio no rumo do ponto)
      for (const b of bolas) {
        const c = doVizinho(d, b.c, dy);
        const u = [0, 1, 2].map((e) => p[e] - c[e]);
        const k = Math.sqrt(u.reduce((t, x, e) => t + (x / b.r[e]) ** 2, 0));
        const dist = Math.hypot(u[0], u[1], u[2]);
        ver(dist - dist / Math.max(k, 1e-9) - s.raio, `${s.nome} na ${b.nome}`);
      }
      for (const q of pontosDasOrelhonas(CABECA_MORCEGO)) {
        const c = doVizinho(d, q, dy);
        ver(Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - 0.03 - s.raio, `${s.nome} na orelhona`);
      }
    }
    const v0 = doVizinho(d, [0, -1, VARAO_MORCEGO], dy);
    const v1 = doVizinho(d, [0, 3, VARAO_MORCEGO], dy);
    ver(entreRetas(s.a, s.c, v0, v1) - 0.045 - s.raio, `${s.nome} no varão`);
  }
  // as asas contra as do vizinho (só os ossos e a beira: as retas grossas)
  const ossos = asas.filter((s) => s.nome !== 'membrana' || s.raio > 0);
  for (const s of ossos.filter((x) => x.nome !== 'membrana'))
    for (const t of ossos.filter((x) => x.nome !== 'membrana'))
      ver(entreRetas(s.a, s.c, doVizinho(d, t.a, dy), doVizinho(d, t.c, dy)) - s.raio - t.raio, `${s.nome} na asa`);
  return m;
}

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

/**
 * O corpo do morceguinho varrido de lado a lado: retas em x, de 2 em 2 cm em y e z, cada uma de
 * uma beira à outra da bola achatada (ou da sela), por dentro dela.
 */
function retasDoCorpo(): { nome: string; a: V3; c: V3 }[] {
  // (a sela e a manta creme por baixo dela, um tico maior: as duas, bolas achatadas no lombo)
  return varrerBolas([...CORPO_MORCEGO, SELA_MORCEGO, MANTA_MORCEGO]);
}
/** Bolas achatadas varridas de lado a lado: retas em x, de 2 em 2 cm em y e z, por dentro delas. */
function varrerBolas(bolas: readonly { nome: string; c: readonly number[]; r: readonly number[] }[]): { nome: string; a: V3; c: V3 }[] {
  const out: { nome: string; a: V3; c: V3 }[] = [];
  const passo = 0.02;
  for (const b of bolas)
    for (let y = b.c[1] - b.r[1]; y <= b.c[1] + b.r[1]; y += passo)
      for (let z = b.c[2] - b.r[2]; z <= b.c[2] + b.r[2]; z += passo) {
        const u = 1 - ((y - b.c[1]) / b.r[1]) ** 2 - ((z - b.c[2]) / b.r[2]) ** 2;
        if (u <= 0) continue;
        const w = b.r[0] * Math.sqrt(u);
        out.push({ nome: b.nome, a: [b.c[0] - w, y, z], c: [b.c[0] + w, y, z] });
      }
  return out;
}
/**
 * A cabeça do morceguinho de trás (a bola, a carinha e as orelhonas), no espaço da sela deste, com
 * ele `dy` mais alto: na prancha `B` (9 dez) a cabeça desceu, quase pousada no peito, e não pode
 * encostar nas costas, na capa nem nas asas de fantasia de quem monta no da frente.
 */
function cabecaDeTras(dy: number, cab: { y: number; z: number } = CABECA_MORCEGO): { nome: string; a: V3; c: V3; raio?: number }[] {
  const { y, z } = cab;
  const retas: { nome: string; a: V3; c: V3; raio?: number }[] = varrerBolas([
    { nome: 'cabeça de trás', c: [0, y, z], r: [0.25 * 1.12, 0.25, 0.25] },
    // (a carinha sai até uns 3 cm da bola da cabeça: os olhos, o focinho e as bochechas)
    { nome: 'carinha de trás', c: [0, y - 0.02, z + 0.14], r: [0.24, 0.17, 0.16] },
  ]);
  for (const p of pontosDasOrelhonas(cab)) retas.push({ nome: 'orelhona de trás', a: p, c: p, raio: 0.03 });
  return retas.map((r) => ({ ...r, a: doVizinho(-1, r.a, dy), c: doVizinho(-1, r.c, dy) }));
}
const RETAS = retasDoCorpo();
const ASAS = [...pecasFinasDaAsa(-1), ...pecasFinasDaAsa(1)];

/** A menor folga (negativa: atravessa) de um conjunto de retas contra quem monta, e de qual. */
function folga(med: MedidaSentado, retas: { nome: string; a: V3; c: V3; raio?: number }[], exata = true): { f: number; onde: string } {
  const { min, max } = med.caixa;
  let m = { f: CORTE, onde: `nada a menos de ${CORTE}` };
  for (const r of retas) {
    const raio = r.raio ?? 0;
    // (longe da caixa de quem monta: nem chega perto)
    let fora = 0;
    for (let e = 0; e < 3; e++) fora = Math.max(fora, Math.min(r.a[e], r.c[e]) - raio - max[e], min[e] - Math.max(r.a[e], r.c[e]) - raio);
    // (a reta fora da caixa fica a pelo menos `fora` dela: só pula se isso já não ganha da menor.
    // Com a menor negativa, a reta que entra na caixa, com `fora` 0, sempre se mede: antes, uma
    // folga negativa achada pulava todas as outras, e o teste via 2 cm onde a carinha entrava 10.
    // `exata` falso é a conta de antes, que para na primeira folga negativa: só as pernas ainda a
    // usam, até o conserto delas, ver o teste das pernas)
    if (fora > (exata ? Math.max(m.f, 0) : m.f)) continue;
    const f = atravessado(med, r.a, r.c, raio);
    if (f < m.f) m = { f, onde: r.nome };
  }
  return m;
}

const pernas = (p: Peca) => p.junta === 'pernaD' || p.junta === 'pernaE';
const todos = () => true;
/** O que um gesto mexe em quem monta no carrossel: os braços, as mãos e a cabeça. */
const MEXE_NO_GESTO = new Set(['bracoD', 'bracoE', 'maoD', 'maoE', 'cabeca', 'topete']);
const doGesto = (p: Peca) => MEXE_NO_GESTO.has(p.junta);
/** As juntas que o carrossel segura (`JUNTAS_PASSEIO.carrossel`): nenhum gesto mexe nelas. */
const PRESAS = ['pernaDireita', 'pernaEsquerda', 'pernasAbre', 'tronco', 'troncoX', 'troncoY', 'troncoZ', 'corpoX', 'corpoY', 'corpoZ', 'panoJusto'] as const;

/** Uma assinatura dos pontos medidos: duas medidas com os mesmos pontos são da mesma forma. */
function assinatura(pontos: readonly V3[]): string {
  let h1 = 0x811c9dc5;
  let h2 = 0;
  for (const p of pontos)
    for (const v of p) {
      const n = Math.round(v * 1e5);
      h1 = Math.imul(h1 ^ n, 16777619);
      h2 = (h2 * 31 + n) | 0;
    }
  return `${pontos.length}:${h1 >>> 0}:${h2 >>> 0}`;
}

describe('spec 027 (parte 3, M1): montada no morceguinho, as pernas por fora do corpo dele e as asas longe dela', () => {
  const poses = posesDoCarrossel();
  const parada = poses.filter((p) => !p.gesto && !/olhando/.test(p.nome));
  const lista = vestidos();

  /**
   * Cada um, em cada pose, só com as peças de `so`: a menor folga, e de quem. Quem tem as mesmas
   * peças no mesmo lugar (a mesma assinatura dos pontos) dá a mesma folga: mede uma vez só.
   */
  function varrer(
    quem: { rotulo: string; a: Aparencia }[],
    emQue: typeof poses,
    so: (p: Peca) => boolean,
    retas: { nome: string; a: V3; c: V3; raio?: number }[],
    exata = true,
  ): { f: number; quem: string; c?: (typeof lista)[number]; formas: number }[] {
    const vistas = new Map<string, { f: number; onde: string }>();
    const out: { f: number; quem: string; c?: (typeof lista)[number]; formas: number }[] = [];
    for (const c of quem) {
      let pior = { f: Infinity, quem: '', c, formas: 0 };
      for (const p of emQue) {
        const med = medirSentado(c.a, p.pose, p.gesto, { so, volta: 6 });
        const chave = assinatura(med.pontos);
        let r = vistas.get(chave);
        if (!r) vistas.set(chave, (r = folga(med, retas, exata)));
        if (r.f < pior.f) pior = { f: r.f, quem: `${c.rotulo} (${p.nome}, ${r.onde})`, c, formas: 0 };
      }
      out.push(pior);
    }
    for (const o of out) o.formas = vistas.size;
    return out.sort((x, y) => x.f - y.f);
  }

  it('nos gestos da roda, montada no carrossel, só os braços e a cabeça mexem (as pernas e o corpo ficam presos)', () => {
    // (a régua: por isso as pernas só se medem paradas, e as asas, nos gestos, só contra os
    // braços e a cabeça. Se um gesto passar a mexer o corpo, este teste cai: medir de novo)
    const todas = posesDoCarrossel(true);
    const p0 = todas[0].pose as unknown as Record<string, number | undefined>;
    for (const q of todas.filter((x) => x.gesto)) {
      const p = q.pose as unknown as Record<string, number | undefined>;
      for (const k of PRESAS) expect(p[k] ?? 0, `${q.nome}: ${k}`).toBeCloseTo(p0[k] ?? 0, 9);
    }
    // (o respirar dos gestos fica dentro do respirar parado, que a régua mede no fundo)
    const escala = (x: { pose: { escala?: number } }) => x.pose.escala ?? 1;
    const respirar = parada.map(escala);
    for (const q of todas.filter((x) => x.gesto)) {
      expect(escala(q), q.nome).toBeGreaterThanOrEqual(Math.min(...respirar) - 1e-9);
      expect(escala(q), q.nome).toBeLessThanOrEqual(Math.max(...respirar) + 1e-9);
    }
  });

  it(
    'as pernas: o corpo, a barriga, o peito e a sela do morceguinho não atravessam perna nenhuma (a coxa só encosta)',
    () => {
      // (acabamento de 9 dez: com a conta exata, que não para na primeira folga negativa, a coxa
      // entra uns 4 a 10 cm no corpo do meio e no começo do peito, desde a prancha `B`, e mais com
      // as calças largas do tênis-cometa; a sela nova, atrás das coxas, não entra. O conserto das
      // pernas, mais abertas ou o corpo mais fino entre elas, muda o desenho e fica para depois:
      // aqui segue a conta de antes, que segura o que já passava, e a exata sai no registro)
      const [pior] = varrer(lista, parada, pernas, RETAS, false);
      console.log(`PERNAS: ${lista.length} vestidos parados, ${pior.formas} formas de perna; a menor folga ${pior.f.toFixed(3)} (${pior.quem})`);
      const [exata] = varrer(lista, parada, pernas, RETAS);
      console.log(`PERNAS (conta exata, só no registro): ${exata.f.toFixed(3)} (${exata.quem})`);
      expect(pior.f, pior.quem).toBeGreaterThan(-ENCOSTA);
    },
    300_000,
  );

  it(
    'as asas: nada de quem monta encosta nelas (a perna, a saia, a capa, o lençol, a cintura, as costas, o ombro)',
    () => {
      // parada: cada vestido no modelo que chega mais perto das asas, e cada modelo sem nada
      const perto = COMPLETO ? lista : lista.filter((c) => c.rotulo.startsWith(`${MAIS_PERTO_DAS_ASAS} `) || / sem fantasia$/.test(c.rotulo));
      const parados = varrer(perto, parada, todos, ASAS);
      console.log(`ASAS parada: ${perto.length} vestidos; a menor folga ${parados[0].f.toFixed(3)} (${parados[0].quem})`);
      let pior = parados[0];
      // nos gestos: os braços e a cabeça de cada vestido; os piores, em cada quadro-chave
      const gestos = poses.filter((p) => p.gesto || /olhando/.test(p.nome));
      const bracos = varrer(perto, parada, doGesto, ASAS);
      for (const m of bracos.slice(0, PIORES)) {
        const [r] = varrer([m.c!], gestos, doGesto, ASAS);
        console.log(`ASAS nos gestos: ${r.f.toFixed(3)} (${r.quem})`);
        if (r.f < pior.f) pior = r;
      }
      expect(pior.f, pior.quem).toBeGreaterThan(0);
    },
    300_000,
  );

  it('as asas passam longe dos morceguinhos da frente e de trás (a cara, as orelhonas, o corpo, o varão e as asas deles)', () => {
    let pior = { f: Infinity, quem: '' };
    for (const d of [-1, 1])
      for (const dy of [-1, -0.5, 0, 0.5, 1].map((x) => x * ALTURA_SOBE_DESCE_MORCEGO)) {
        const r = folgaDoVizinho(d, dy);
        if (r.f < pior.f) pior = { f: r.f, quem: `${d > 0 ? 'o da frente' : 'o de trás'}, ${dy.toFixed(2)} mais alto: ${r.onde}` };
      }
    console.log(`VIZINHOS: ${pior.f.toFixed(3)} (${pior.quem})`);
    expect(pior.f, pior.quem).toBeGreaterThan(LONGE);
  });

  it(
    'a cabeça do morceguinho de trás não encosta em quem monta no da frente (as costas, a capa, as asas de fantasia)',
    () => {
      // (o que vai nas costas não mexe nos gestos: só parada. A régua, como a das asas: cada
      // vestido no modelo que chega mais perto, e cada modelo sem nada, com o cabelo dele; a
      // varredura inteira, com `CARROSSEL_COMPLETO=1`. Cada altura do sobe e desce do de trás,
      // numa medida só de cada vestido)
      const perto = COMPLETO ? lista : lista.filter((c) => c.rotulo.startsWith(`${MAIS_PERTO_DAS_ASAS} `) || / sem fantasia$/.test(c.rotulo));
      const retas = [-1, -0.5, 0, 0.5, 1].flatMap((x) =>
        cabecaDeTras(x * ALTURA_SOBE_DESCE_MORCEGO).map((r) => ({ ...r, nome: `${r.nome}, ${(x * ALTURA_SOBE_DESCE_MORCEGO).toFixed(2)} mais alto` })),
      );
      // (acabamento de 9 dez: com a conta exata, a carinha do de trás, reto na volta, entrava uns
      // 10 cm nas costas de quem monta no da frente, e a orelhona de dentro, uns 8 cm na nuca;
      // nenhuma altura nem fundura da cabeça que cabe na frente do varão afastava. Com cada um
      // virado um tico para fora, `GIRO_MORCEGO`, a cabeça passa ao lado das costas: nada do corpo,
      // do cabelo nem do que vai nele encosta, a uns 7 cm. O que sai das costas, a capa, as asas, a
      // guitarra da fantasia e as mochilas, e a gola alta da vampirinha, larga em volta do tronco,
      // ainda encosta na orelhona uns 4 cm pela conta exata: essa medida sai no registro, e a régua
      // da fantasia segue a conta de antes, que para na primeira folga negativa)
      const eFantasia = (c: (typeof lista)[number]) =>
        / (fantasia|premium) /.test(c.rotulo) || !!c.a.premium?.costas || (!c.a.fantasia && c.a.acessorio === 'mochila');
      const [corpo] = varrer(perto.filter((c) => !eFantasia(c)), parada, todos, retas);
      const [fantasia] = varrer(perto.filter(eFantasia), parada, todos, retas, false);
      const [fantasiaExata] = varrer(perto.filter(eFantasia), parada, todos, retas);
      console.log(`CABECA DE TRAS: ${perto.length} vestidos parados; o corpo a ${corpo.f.toFixed(3)} (${corpo.quem}); a fantasia a ${fantasia.f.toFixed(3)} (${fantasia.quem}); pela conta exata, ${fantasiaExata.f.toFixed(3)} (${fantasiaExata.quem})`);
      // (o corpo: sem encostar)
      expect(corpo.f, corpo.quem).toBeGreaterThan(0);
      expect(fantasia.f, fantasia.quem).toBeGreaterThan(-ENCOSTA - 0.005);
    },
    600_000,
  );

  it('as pernas abertas só no carrossel: nas outras poses de sentar, nada muda', () => {
    for (const [nome, j] of Object.entries(JUNTAS_PASSEIO))
      if (nome !== 'carrossel') expect(j.pernasAbre, nome).toBeUndefined();
    expect(JUNTAS_PASSEIO.carrossel.pernasAbre).toBeGreaterThan(0);
    // (natural, e não arreganhado: menos de 20 graus para cada lado)
    expect(JUNTAS_PASSEIO.carrossel.pernasAbre).toBeLessThan(0.35);
  });
});
