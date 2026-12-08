/**
 * Spec 027, parte 3: o morceguinho de montar do carrossel, na alternativa `A` que o dono escolheu
 * em 8 dez (as fotos em `capturas-027/parte3/alternativas/`; o de antes lia como um gatinho roxo
 * de asa de pá):
 * - **as orelhonas** largas de morcego, abrindo para o lado (largas e baixas: a fina e alta lia como
 *   chifrinho no portão da T24), com o miolo claro dos dois lados;
 * - **a carinha** com os olhos dos bonecos do jogo, o focinho clarinho com o narizinho, o sorriso
 *   aberto com a linguinha e as bochechas (sem presa: nada assusta);
 * - **as asas de membrana** com o braço, três dedos e a beira recortada em arcos entre as pontas
 *   (as pontas são redondas), baixas e para trás de quem monta: nenhuma passa na cintura dela.
 *
 * A origem é a sela (os pés de quem monta), a frente é +z. A cabeça, o pescoço, o varão e o
 * guidão ficam onde estavam (`brinquedos.ts`: as medidas do varão e do guidão valem). O corpo é
 * fino em cima, entre as pernas abertas de quem monta (`JUNTAS_PASSEIO.carrossel`), e as pernas
 * passam por fora dele. `tests/render/morceguinhoMontado.test.ts` mede as pernas e as asas contra
 * o catálogo inteiro.
 */
import { CreateCylinderVertexData } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { dadosPlaca } from '../formas';
import { COR, type Kit } from './trem';

type V3 = [number, number, number];
type P2 = [number, number];

/** As cores do morceguinho (os roxos, o creme da barriga e os da carinha). */
export const CORES_MORCEGO = {
  corpo: '#9b80d6',
  claro: '#b49ce6',
  membrana: '#8466c8',
  dedo: '#5b4296',
  orelhaDentro: '#e3cef8',
  olho: '#231a28',
  boca: '#4a2347',
  lingua: '#f08aa6',
  bochecha: '#f2a0c0',
} as const;
const MC = CORES_MORCEGO;

/** Uma haste (cilindro) de `a` até `b`, no kit. */
export function haste(k: Kit, a: V3, b: V3, r: number, cor: string, lados = 8): void {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const h = d.length();
  if (h < 1e-6) return;
  d.scaleInPlace(1 / h);
  const y = Vector3.Up();
  const eixo = Vector3.Cross(y, d);
  const q =
    eixo.length() < 1e-6
      ? d.y > 0
        ? Quaternion.Identity()
        : Quaternion.RotationAxis(Vector3.Right(), Math.PI)
      : Quaternion.RotationAxis(eixo.normalize(), Math.acos(Math.max(-1, Math.min(1, Vector3.Dot(y, d)))));
  const meio = new Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  k.dados(CreateCylinderVertexData({ height: h, diameter: r * 2, tessellation: lados }), Matrix.Compose(Vector3.One(), q, meio), cor);
}

/** Um arco de Bézier (quadrático) de `a` a `b`, puxado por `c`, sem o primeiro ponto. */
export function arco(a: P2, c: P2, b: P2, n: number): P2[] {
  const out: P2[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}

const transformar = (m: Matrix, p: V3): V3 => {
  const v = Vector3.TransformCoordinates(new Vector3(...p), m);
  return [v.x, v.y, v.z];
};

/** Uma bola achatada do morceguinho: o meio e os raios. */
export interface BolaMorcego {
  nome: string;
  c: V3;
  r: V3;
}

/**
 * O corpo do morceguinho (as bolas achatadas, no espaço da sela), sem a cabeça e o pescoço (que
 * são os de `brinquedos.ts`): o corpo fino em cima (entre as pernas de quem monta), a barriga
 * creme por baixo, os pezinhos encolhidos e o rabinho. Os testes medem por estas.
 */
export const CORPO_MORCEGO: readonly BolaMorcego[] = [
  { nome: 'corpo', c: [0, -0.24, 0.02], r: [0.122, 0.2, 0.36] },
  { nome: 'barriga', c: [0, -0.33, 0.08], r: [0.12, 0.12, 0.28] },
  { nome: 'pe', c: [-0.08, -0.46, -0.14], r: [0.06, 0.042, 0.078] },
  { nome: 'pe', c: [0.08, -0.46, -0.14], r: [0.06, 0.042, 0.078] },
  // (o rabinho baixo: a capa do vampirinho cai atrás da sela)
  { nome: 'rabo', c: [0, -0.28, -0.39], r: [0.07, 0.056, 0.084] },
];

/** A sela laranja de beirada creme (a caixa: o meio e os tamanhos). */
export const SELA_MORCEGO = { c: [0, 0.0, -0.04] as V3, t: [0.3, 0.06, 0.4] as V3 };

/**
 * A asa (plana, u para fora, v para a frente): o bordo da frente reto até o pulso, a ponta e a
 * barra de trás em três arcos entre as pontas dos dedos.
 */
const ASA = {
  raiz: [0, 0.16] as P2,
  pulso: [0.44, 0.25] as P2,
  pontas: [
    [0.96, 0.03],
    [0.76, -0.3],
    [0.44, -0.42],
    [0.06, -0.28],
  ] as P2[],
};
/** A grossura da membrana e o raio dos ossos (o braço, os dedos). */
export const OSSOS_ASA = { membrana: 0.035, braco: 0.03, dedo: 0.022, dedinho: 0.018, pulso: 0.04 } as const;

/**
 * Onde a asa sai do corpo e como ela fica: `raiz` (do lado direito; a esquerda é espelhada),
 * `diedro` (o quanto sobe para fora, rad), `recua` (o quanto vira para trás, rad) e `escala`.
 * Baixa, quase deitada, um pouco para trás (o morceguinho planando), saindo da barriga, rente ao
 * corpo: por baixo da barra da saia, do lençol e da capa de quem monta, que caem em volta da sela
 * (no esboço, a raiz alta cortava a cintura). `morceguinhoMontado.test.ts` mede contra o catálogo
 * inteiro.
 */
export const ASA_MORCEGO = { raiz: [0.06, -0.42, -0.28] as V3, diedro: 0.25, recua: 0.2, escala: 0.95 };

function perfilAsa(): P2[] {
  const pts: P2[] = [ASA.raiz, ASA.pulso, ASA.pontas[0]];
  for (let i = 0; i < ASA.pontas.length - 1; i++) {
    const a = ASA.pontas[i];
    const b = ASA.pontas[i + 1];
    // (o arco puxa para dentro, na direção do pulso: a barra em ondas, com as pontas)
    const meio: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const c: P2 = [meio[0] + (ASA.pulso[0] - meio[0]) * 0.32, meio[1] + (ASA.pulso[1] - meio[1]) * 0.32];
    pts.push(...arco(a, c, b, 5));
  }
  return pts;
}

/** O lugar da asa de um lado (`s`: 1 a direita, -1 a esquerda): a matriz da placa deitada. */
function matrizDaAsa(s: number): Matrix {
  const { raiz, diedro, recua } = ASA_MORCEGO;
  return Matrix.RotationX(Math.PI / 2)
    .multiply(Matrix.RotationZ(s * diedro))
    .multiply(Matrix.RotationY(s * recua))
    .multiply(Matrix.Translation(s * raiz[0], raiz[1], raiz[2]));
}

/**
 * As peças finas de uma asa (no espaço da sela), para os testes: o contorno e os ossos da asa de
 * um lado, cada um uma reta de `a` a `c` com o `raio`. A membrana entra como retas que a varrem de
 * ponta a ponta (do pulso e da raiz até cada ponto da beira, e a beira), com a meia grossura dela.
 */
export function pecasFinasDaAsa(s: number): { nome: string; a: V3; c: V3; raio: number }[] {
  const m = matrizDaAsa(s);
  const e = ASA_MORCEGO.escala;
  const em = (p: P2, sobe = 0): V3 => transformar(m, [s * p[0] * e, p[1] * e, -sobe]);
  const out: { nome: string; a: V3; c: V3; raio: number }[] = [];
  const beira = perfilAsa();
  const r = OSSOS_ASA.membrana / 2;
  for (let i = 0; i < beira.length; i++) {
    const p = beira[i];
    const q = beira[(i + 1) % beira.length];
    out.push({ nome: 'membrana', a: em(p), c: em(q), raio: r });
    // (mais retas entre um ponto e outro da beira: a varredura não deixa buraco)
    for (const de of [ASA.raiz, ASA.pulso]) {
      out.push({ nome: 'membrana', a: em(de), c: em(p), raio: r });
      out.push({ nome: 'membrana', a: em(de), c: em([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]), raio: r });
    }
  }
  out.push({ nome: 'braço', a: em(ASA.raiz, 0.022), c: em(ASA.pulso, 0.022), raio: OSSOS_ASA.braco });
  out.push({ nome: 'dedo', a: em(ASA.pulso, 0.022), c: em(ASA.pontas[0], 0.018), raio: OSSOS_ASA.dedo });
  for (const p of ASA.pontas.slice(1, 3)) out.push({ nome: 'dedo', a: em(ASA.pulso, 0.022), c: em(p, 0.018), raio: OSSOS_ASA.dedinho });
  const pulso = em(ASA.pulso, 0.03);
  out.push({ nome: 'pulso', a: pulso, c: pulso, raio: OSSOS_ASA.pulso });
  return out;
}

/** As duas asas: a membrana, o braço no bordo da frente e os três dedos, do pulso às pontas. */
function asasDeMembrana(k: Kit): void {
  const e = ASA_MORCEGO.escala;
  const perfil = perfilAsa().map(([u, v]) => [u * e, v * e] as P2);
  for (const s of [-1, 1]) {
    const pf = s > 0 ? perfil : perfil.map(([u, v]) => [-u, v] as P2).reverse();
    const m = matrizDaAsa(s);
    k.dados(dadosPlaca(pf, OSSOS_ASA.membrana), m, MC.membrana);
    const em = (p: P2, sobe = 0.022): V3 => transformar(m, [s * p[0] * e, p[1] * e, -sobe]);
    haste(k, em(ASA.raiz), em(ASA.pulso), OSSOS_ASA.braco, MC.dedo, 6);
    haste(k, em(ASA.pulso), em(ASA.pontas[0], 0.018), OSSOS_ASA.dedo, MC.dedo, 5);
    for (const p of ASA.pontas.slice(1, 3)) haste(k, em(ASA.pulso), em(p, 0.018), OSSOS_ASA.dedinho, MC.dedo, 5);
    // o dedinho do pulso (a garrinha redonda, sem ponta)
    k.bola(OSSOS_ASA.pulso, em(ASA.pulso, 0.03), MC.dedo, [1, 1, 1], undefined, 5);
  }
}

/**
 * A orelhona de morcego (de frente): a base bem larga e a ponta arredondada, para fora (orelha de
 * morcego abre para o lado; a de gato é um triângulo em pé no alto da cabeça).
 */
export function perfilOrelhona(): P2[] {
  const pts: P2[] = [
    [-0.16, 0],
    [0.17, 0],
  ];
  pts.push(...arco([0.17, 0], [0.2, 0.2], [0.1, 0.31], 6));
  pts.push(...arco([0.1, 0.31], [0.06, 0.35], [0.01, 0.31], 3));
  pts.push(...arco([0.01, 0.31], [-0.1, 0.2], [-0.16, 0], 5).slice(0, -1));
  return pts;
}

/** O lugar de uma orelhona (`s`: 1 a direita, -1 a esquerda): a matriz da placa dela. */
function matrizDaOrelha(s: number, base: V3, giro: number): Matrix {
  return Matrix.RotationZ(-s * giro)
    .multiply(Matrix.RotationY(s * 0.38))
    .multiply(Matrix.Translation(s * base[0], base[1], base[2]));
}

/** O pé da orelhona direita do morceguinho de montar, na cabeça `cab` (no espaço da sela). */
export const peDaOrelhona = (cab: { y: number; z: number }): V3 => [0.16, cab.y + 0.13, cab.z - 0.04];

/**
 * Os pontos do contorno das duas orelhonas do morceguinho de montar (no espaço da sela), na
 * frente e atrás da placa: os testes medem por eles.
 */
export function pontosDasOrelhonas(cab: { y: number; z: number }): V3[] {
  const out: V3[] = [];
  for (const s of [-1, 1]) {
    const m = matrizDaOrelha(s, peDaOrelhona(cab), 0.72);
    for (const [x, y] of perfilOrelhona()) for (const z of [-0.03, 0.03]) out.push(transformar(m, [s * x, y, z]));
  }
  return out;
}

/**
 * As orelhonas (de frente, a ponta para fora e a concha virada um tico para o lado), com o miolo
 * claro na frente e atrás (de costas não vira um palito roxo). `base` é o pé da orelha direita.
 */
export function orelhonas(k: Kit, base: V3, escala = 1, giro = 0.72, cores = { fora: MC.corpo, dentro: MC.orelhaDentro, costas: MC.claro }): void {
  const direita = perfilOrelhona().map(([x, y]) => [x * escala, y * escala] as P2);
  for (const s of [-1, 1]) {
    const perfil = s > 0 ? direita : direita.map(([x, y]) => [-x, y] as P2).reverse();
    const miolo = perfil.map(([x, y]) => [x * 0.6 + s * 0.01 * escala, y * 0.68 + 0.025 * escala] as P2);
    const m = matrizDaOrelha(s, base, giro);
    const esp = 0.06 * escala;
    k.dados(dadosPlaca(perfil, esp), m, cores.fora);
    k.dados(dadosPlaca(miolo, esp / 3), Matrix.Translation(0, 0, esp * 0.57).multiply(m), cores.dentro);
    k.dados(dadosPlaca(miolo, esp / 3), Matrix.Translation(0, 0, -esp * 0.57).multiply(m), cores.costas);
  }
}

/** A cabeça do morceguinho (o meio, no espaço da sela) e o raio da bola dela. */
export interface CabecaMorcego {
  y: number;
  z: number;
  r: number;
}

/**
 * A carinha: os olhos dos bonecos do jogo (a bolinha escura e o brilho), o focinho clarinho com o
 * narizinho (uma bolinha só: duas, no focinho, liam porquinho), o sorriso aberto com a linguinha,
 * rente ao rosto, e as bochechas. `cab` é a cabeça (a bola dela, 12% mais larga).
 */
export function carinhaDeMorcego(k: Kit, cab: CabecaMorcego): void {
  const { y: cy, z: cz } = cab;
  const e = cab.r / 0.25;
  const r2 = cab.r * cab.r;
  const sup = (x: number, y: number) => cz + Math.sqrt(Math.max(0, r2 - (x / 1.12) ** 2 - (y - cy) ** 2));
  for (const s of [-1, 1]) {
    const x = s * 0.1 * e;
    const y = cy + 0.035 * e;
    k.bola(0.068 * e, [x, y, sup(x, y) - 0.008 * e], MC.olho, [0.85, 1.12, 0.42], undefined, 7);
    const xb = x + 0.022 * e;
    const yb = y + 0.04 * e;
    k.bola(0.023 * e, [xb, yb, sup(xb, yb) + 0.018 * e], '#ffffff', [1, 1, 0.4], undefined, 4);
  }
  k.bola(0.06 * e, [0, cy - 0.04 * e, cz + 0.21 * e], MC.claro, [1.3, 0.8, 0.7], undefined, 7);
  k.bola(0.022 * e, [0, cy - 0.025 * e, cz + 0.252 * e], MC.boca, [1.5, 0.9, 0.6], undefined, 5);
  const yb = cy - 0.12 * e;
  const zb = sup(0, yb);
  const inclina = -Math.atan2(yb - cy, zb - cz);
  const boca: P2[] = [[-0.065 * e, 0], ...arco([-0.065 * e, 0], [0, -0.085 * e], [0.065 * e, 0], 8)];
  k.dados(dadosPlaca(boca, 0.02 * e), Matrix.RotationX(inclina).multiply(Matrix.Translation(0, yb, zb + 0.004 * e)), MC.boca);
  k.bola(0.026 * e, [0, yb - 0.03 * e, sup(0, yb - 0.03 * e) + 0.004 * e], MC.lingua, [1.2, 0.6, 0.45], undefined, 4);
  for (const s of [-1, 1]) {
    const x = s * 0.175 * e;
    const y = cy - 0.06 * e;
    k.bola(0.045 * e, [x, y, sup(x, y) - 0.012 * e], MC.bochecha, [1.3, 0.75, 0.35], [0, s * 0.6, 0], 4);
  }
}

/** O lugar do guidão e do varão (de `brinquedos.ts`, para não importar de volta). */
export interface MedidasMontar {
  cabeca: { y: number; z: number };
  pescoco: { c: readonly number[]; r: readonly number[] };
  guidao: { y: number; z: number; meia: number; pegador: number };
  varao: number;
}

/** O morceguinho de montar inteiro, no kit (as oito instâncias do carrossel usam esta malha). */
export function morceguinhoDeMontar(k: Kit, m: MedidasMontar): void {
  // (oito morceguinhos na mesma vista: as formas pequenas e as achatadas levam poucos gomos, para
  // o carrossel caber no orçamento de triângulos; a cabeça, de frente para quem olha, leva todos)
  const [corpo, barriga, ...resto] = CORPO_MORCEGO;
  k.bola(1, corpo.c, MC.corpo, corpo.r, undefined, 8);
  k.bola(1, barriga.c, COR.creme, barriga.r, undefined, 7);
  for (const b of resto) k.bola(1, b.c, b.nome === 'pe' ? MC.dedo : MC.corpo, b.r, undefined, 4);
  // a sela laranja de beirada creme
  const sl = SELA_MORCEGO;
  k.caixa(sl.t, sl.c, COR.laranja, 0.03);
  k.caixa([sl.t[0] + 0.04, 0.035, sl.t[2] + 0.04], [sl.c[0], sl.c[1] - 0.03, sl.c[2]], COR.creme, 0.015);
  // o pescoço que liga a cabeça ao corpo, por baixo dos pés de quem monta
  const p = m.pescoco;
  k.bola(1, [p.c[0], p.c[1], p.c[2]], MC.corpo, [p.r[0], p.r[1], p.r[2]], undefined, 8);
  // a cabeça (lá na frente, no varão), as orelhonas e a carinha
  const { y: cy, z: cz } = m.cabeca;
  k.bola(0.25, [0, cy, cz], MC.corpo, [1.12, 1, 1]);
  orelhonas(k, peDaOrelhona(m.cabeca));
  carinhaDeMorcego(k, { y: cy, z: cz, r: 0.25 });
  asasDeMembrana(k);
  // o guidão dourado: a haste do varão até a barra, para trás e reta (a argolinha corre no varão,
  // acima da cabeça), a barra e os pegadores laranja nas pontas, com a bolinha de cada ponta
  const g = m.guidao;
  haste(k, [0, g.y, g.z], [0, g.y, m.varao], 0.026, COR.ouro, 6);
  k.bola(0.065, [0, g.y, m.varao], COR.ouro, [1, 0.8, 1], undefined, 6);
  haste(k, [-g.meia, g.y, g.z], [g.meia, g.y, g.z], 0.026, COR.ouro, 6);
  for (const s of [-1, 1]) {
    haste(k, [s * g.pegador, g.y, g.z], [s * (g.meia - 0.01), g.y, g.z], 0.04, COR.laranja, 8);
    k.bola(0.048, [s * g.meia, g.y, g.z], COR.ouro, [1, 1, 1], undefined, 5);
  }
}
