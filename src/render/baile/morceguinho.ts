/**
 * Spec 027, parte 3: o morceguinho de montar do carrossel, na alternativa `A` que o dono escolheu
 * em 8 dez (as fotos em `capturas-027/parte3/alternativas/`; o de antes lia como um gatinho roxo
 * de asa de pá):
 * - **as orelhonas** largas de morcego, abrindo para o lado (largas e baixas: a fina e alta lia como
 *   chifrinho no portão da T24), com o miolo claro dos dois lados;
 * - **a carinha** com os olhos dos bonecos do jogo, o focinho clarinho com o narizinho, o sorriso
 *   aberto com a linguinha e as bochechas (sem presa: nada assusta);
 * - **as asas de membrana** com o braço, três dedos e a beira recortada em arcos entre as pontas
 *   (as pontas são redondas), dobradas no pulso: o braço baixo, por baixo da saia de quem monta, e
 *   a mão da asa levantada para o lado e para cima (`ASA_MORCEGO`).
 *
 * A origem é a sela (os pés de quem monta), a frente é +z. A cabeça, o pescoço, o varão e o
 * guidão ficam onde estavam (`brinquedos.ts`: as medidas do varão e do guidão valem). O corpo é
 * fino em cima, entre as pernas abertas de quem monta (`JUNTAS_PASSEIO.carrossel`), e as pernas
 * passam por fora dele. `tests/render/morceguinhoMontado.test.ts` mede as pernas e as asas contra
 * o catálogo inteiro.
 */
import { CreateCylinderVertexData } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { dadosPlaca } from '../formas';
import { COR, type Kit } from './trem';

type V3 = [number, number, number];

/**
 * Um tubo liso pelos pontos (o meio e o raio de cada um), sem tampas: os anéis seguem a curva e
 * as normais são as do tubo, sem quina nas juntas. Para curvas no plano y-z (x = 0), como o
 * pescoço do morceguinho: o lado de cada anel é o eixo x. Com `ry`, o anel é achatado: `r` para o
 * lado (x) e `ry` no plano da curva (o tronco do morceguinho, fino entre as pernas e alto).
 */
export function tuboLiso(k: Kit, pontos: readonly { c: readonly number[]; r: number; ry?: number }[], cor: string, lados = 10): void {
  const pos: number[] = [];
  const nor: number[] = [];
  const ind: number[] = [];
  const n = pontos.length;
  pontos.forEach((p, i) => {
    const a = pontos[Math.max(0, i - 1)].c;
    const b = pontos[Math.min(n - 1, i + 1)].c;
    const ty = b[1] - a[1];
    const tz = b[2] - a[2];
    const tl = Math.hypot(ty, tz) || 1;
    // (a normal no plano da curva: a tangente virada um quarto de volta em torno de x)
    const ny = -tz / tl;
    const nz = ty / tl;
    const ry = p.ry ?? p.r;
    for (let j = 0; j <= lados; j++) {
      const t = (j / lados) * Math.PI * 2;
      const [cx, cs] = [Math.cos(t), Math.sin(t)];
      pos.push(p.c[0] + cx * p.r, p.c[1] + cs * ny * ry, p.c[2] + cs * nz * ry);
      // (a normal da elipse: o rumo dividido pelo raio de cada eixo)
      const [a, b] = [cx / p.r, cs / ry];
      const l = Math.hypot(a, b) || 1;
      nor.push(a / l, (b * ny) / l, (b * nz) / l);
    }
  });
  const anel = lados + 1;
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < lados; j++) {
      const a = i * anel + j;
      const b = a + anel;
      // (a volta dos triângulos para fora: na de antes, o pescoço mostrava a parede de dentro, do
      // lado de lá, e saía de um lilás acinzentado, de outro material que a cabeça)
      ind.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const vd = new VertexData();
  vd.positions = pos;
  vd.normals = nor;
  vd.indices = ind;
  k.dados(vd, Matrix.Identity(), cor);
}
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

/** Uma haste (cilindro) de `a` até `b`, no kit; com `rb`, afinando ou engrossando até `b`. */
export function haste(k: Kit, a: V3, b: V3, r: number, cor: string, lados = 8, rb = r): void {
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
  k.dados(
    CreateCylinderVertexData({ height: h, diameterBottom: r * 2, diameterTop: rb * 2, tessellation: lados }),
    Matrix.Compose(Vector3.One(), q, meio),
    cor,
  );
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

/** Um anel do tronco: o meio (no plano y-z), a meia largura (`r`, em x) e a meia altura (`ry`). */
export interface AnelTronco {
  c: V3;
  r: number;
  ry: number;
}

/**
 * O corpo de antes, a bola achatada entre as pernas de quem monta (as pernas abertas passam rente a
 * ela, medidas contra o catálogo inteiro): no meio, os anéis do tronco ficam em cima dela, e o
 * tronco liso passa por dentro.
 */
const CORPO_DO_MEIO: BolaMorcego = { nome: 'corpo', c: [0, -0.24, 0.02], r: [0.122, 0.2, 0.36] };
/** Os limites (em z) do trecho do tronco que segue o corpo de antes. */
const MEIO_DO_TRONCO = [-0.12, 0.3] as const;
/** O anel do corpo de antes na altura `z` (o corte da bola achatada). */
function anelDoMeio(z: number): AnelTronco {
  const { c, r } = CORPO_DO_MEIO;
  const f = Math.sqrt(Math.max(0, 1 - ((z - c[2]) / r[2]) ** 2));
  return { c: [0, c[1], z], r: r[0] * f, ry: r[1] * f };
}

/**
 * O tronco do morceguinho, do rabinho ao peito (acerto do dono, 9 dez: o corpo era uma bolha à
 * parte, o pescoço saía dela comprido e as asas pareciam soltas; ele tem de ler como um bicho só).
 * Um tubo liso de anéis achatados, que segue sem emenda no pescoço (`brinquedos.ts`) até a cabeça:
 * - **no meio** (entre as pernas de quem monta, de z −0,12 a 0,3), o corpo de antes, anel por anel
 *   (as pernas abertas passam rente a ele: `morceguinhoMontado.test.ts`);
 * - **atrás**, a anca funda e baixa, onde as asas saem (antes a raiz da asa ficava na ponta de
 *   baixo do corpo, quase no vazio), descendo até o rabinho (baixo: a capa do vampirinho cai atrás
 *   da sela);
 * - **na frente**, o peito, fino entre os pés de quem monta, que vira o pescoço.
 *
 * Os pontos de controle (o tubo passa por eles, numa curva lisa: `anéisDoTronco`).
 */
const TRONCO_MORCEGO: readonly AnelTronco[] = [
  { c: [0, -0.345, -0.47], r: 0.035, ry: 0.035 },
  { c: [0, -0.325, -0.4], r: 0.072, ry: 0.088 },
  { c: [0, -0.3, -0.3], r: 0.1, ry: 0.165 },
  { c: [0, -0.27, -0.2], r: 0.108, ry: 0.19 },
  // (no meio, os anéis do corpo de antes: `CORPO_DO_MEIO`)
  ...[-0.12, -0.05, 0.02, 0.09, 0.16, 0.23, 0.3].map((z) => anelDoMeio(z)),
  { c: [0, -0.255, 0.38], r: 0.068, ry: 0.118 },
  { c: [0, -0.27, 0.45], r: 0.095, ry: 0.132 },
];

/**
 * Os anéis do tronco, do rabinho ao peito, numa curva lisa pelos pontos de controle (Catmull-Rom,
 * `por` anéis entre dois pontos).
 */
export function aneisDoTronco(por = 2): AnelTronco[] {
  const P = TRONCO_MORCEGO;
  const out: AnelTronco[] = [];
  const cr = (a: number, b: number, c: number, d: number, t: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  for (let i = 0; i < P.length - 1; i++) {
    // (no meio, os pontos já vêm a cada 7 cm: um anel em cada um basta, e o orçamento de
    // triângulos dos oito morceguinhos agradece)
    const n = Math.hypot(P[i + 1].c[1] - P[i].c[1], P[i + 1].c[2] - P[i].c[2]) > 0.08 ? por : 1;
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
      out.push({
        c: [0, cr(a.c[1], b.c[1], c.c[1], d.c[1], t), cr(a.c[2], b.c[2], c.c[2], d.c[2], t)],
        r: cr(a.r, b.r, c.r, d.r, t),
        ry: cr(a.ry, b.ry, c.ry, d.ry, t),
      });
    }
  }
  out.push({ ...P[P.length - 1], c: [...P[P.length - 1].c] });
  return out;
}

/**
 * A barriga creme por baixo e os pezinhos encolhidos (bolas achatadas, no espaço da sela).
 */
const BARRIGA_E_PES: readonly BolaMorcego[] = [
  // (rente ao tronco, a faixa creme de baixo: maior e mais baixa, ela saía como um ovo branco
  // embaixo do tronco)
  { nome: 'barriga', c: [0, -0.345, 0.07], r: [0.108, 0.105, 0.28] },
  { nome: 'pe', c: [-0.08, -0.46, -0.14], r: [0.06, 0.042, 0.078] },
  { nome: 'pe', c: [0.08, -0.46, -0.14], r: [0.06, 0.042, 0.078] },
];

/**
 * O corpo do morceguinho para as medidas dos testes (no espaço da sela), sem a cabeça e o pescoço
 * (que são os de `brinquedos.ts`): no meio, o corpo de antes (o tronco passa por dentro dele); na
 * anca, no rabinho e no peito, cada anel do tronco como uma bola achatada que vai além dos anéis
 * vizinhos (uma vez e meia o passo: no meio do caminho entre dois anéis, a união fica a uns 6% do
 * raio do tubo); a barriga e os pezinhos.
 */
export const CORPO_MORCEGO: readonly BolaMorcego[] = (() => {
  const an = aneisDoTronco();
  const bolas: BolaMorcego[] = [];
  an.forEach((a, i) => {
    if (a.c[2] > MEIO_DO_TRONCO[0] + 1e-6 && a.c[2] < MEIO_DO_TRONCO[1] - 1e-6) return;
    const passo = Math.max(
      Math.hypot(...([1, 2].map((e) => a.c[e] - an[Math.max(0, i - 1)].c[e]) as [number, number])),
      Math.hypot(...([1, 2].map((e) => a.c[e] - an[Math.min(an.length - 1, i + 1)].c[e]) as [number, number])),
    );
    bolas.push({ nome: 'corpo', c: a.c, r: [a.r, a.ry, 1.5 * passo] });
  });
  return [CORPO_DO_MEIO, ...bolas, ...BARRIGA_E_PES];
})();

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
 * `diedro` (o quanto o braço sobe para fora, rad), `recua` (o quanto vira para trás, rad),
 * `dobra` (o quanto a mão da asa, do pulso para fora, sobe a mais, rad), `escala` (para fora) e
 * `corda` (de frente para trás: a asa larga e não funda, para a barra de trás passar longe da cara
 * do morceguinho de trás).
 *
 * Portão visual da parte 3 (8 dez): a asa inteira levantada cortava a saia de quem monta, e a asa
 * inteira baixa ficava deitada no chão do carrossel, como um tapete. A asa é dobrada no pulso, como
 * a de morcego de verdade: o braço sai da barriga, quase deitado, por baixo da barra da saia, até
 * fora dela; dali, a mão da asa (a membrana entre os dedos) sobe aberta para o lado e para cima, à
 * vista, longe da saia, da capa e da cara do morceguinho de trás. `morceguinhoMontado.test.ts` mede
 * contra o catálogo inteiro e contra os vizinhos do carrossel. A dobra de 1 rad (e não 1,1): mais
 * em pé, a ponta do dedo de cima encostava no passarinho do ombro e a barra de trás, nas asas de
 * borboleta.
 */
export const ASA_MORCEGO = { raiz: [0.06, -0.4, -0.19] as V3, diedro: 0.15, recua: 0.12, dobra: 1.0, escala: 1.15, corda: 0.85 };

/** Os arcos da barra de trás, da ponta `i` à `i + 1` (sem o primeiro ponto). */
function arcoDaBarra(i: number): P2[] {
  const a = ASA.pontas[i];
  const b = ASA.pontas[i + 1];
  // (o arco puxa para dentro, na direção do pulso: a barra em ondas, com as pontas)
  const meio: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const c: P2 = [meio[0] + (ASA.pulso[0] - meio[0]) * 0.32, meio[1] + (ASA.pulso[1] - meio[1]) * 0.32];
  return arco(a, c, b, 5);
}

/**
 * Os dois pedaços da asa, dobrados na linha do pulso à terceira ponta (o dedinho de dentro, que
 * fica em cima da dobra): o braço (da raiz ao pulso, para dentro) e a mão (os dois dedos de fora).
 */
function pedacosDaAsa(): { mao: boolean; perfil: P2[]; centros: P2[] }[] {
  return [
    { mao: false, perfil: [ASA.raiz, ASA.pulso, ASA.pontas[2], ...arcoDaBarra(2)], centros: [ASA.raiz, ASA.pulso] },
    { mao: true, perfil: [ASA.pulso, ASA.pontas[0], ...arcoDaBarra(0), ...arcoDaBarra(1)], centros: [ASA.pulso, ASA.pontas[2]] },
  ];
}

/**
 * O lugar de um pedaço da asa de um lado (`s`: 1 a direita, -1 a esquerda): a matriz da placa.
 * A mão gira em volta da linha da dobra (u = o do pulso), para cima.
 */
function matrizDaAsa(s: number, mao = false): Matrix {
  const { raiz, diedro, recua, dobra, escala } = ASA_MORCEGO;
  const braco = Matrix.RotationX(Math.PI / 2)
    .multiply(Matrix.RotationZ(s * diedro))
    .multiply(Matrix.RotationY(s * recua))
    .multiply(Matrix.Translation(s * raiz[0], raiz[1], raiz[2]));
  if (!mao) return braco;
  const u = s * ASA.pulso[0] * escala;
  return Matrix.Translation(-u, 0, 0)
    .multiply(Matrix.RotationY(s * dobra))
    .multiply(Matrix.Translation(u, 0, 0))
    .multiply(braco);
}

/** Um ponto da asa (u, v da placa; `sobe`, para cima da membrana), no espaço da sela. */
function pontoDaAsa(s: number, p: P2, sobe = 0, mao = false): V3 {
  const { escala, corda } = ASA_MORCEGO;
  return transformar(matrizDaAsa(s, mao), [s * p[0] * escala, p[1] * corda, -sobe]);
}

/**
 * As peças finas de uma asa (no espaço da sela), para os testes: o contorno e os ossos da asa de
 * um lado, cada um uma reta de `a` a `c` com o `raio`. A membrana entra como retas que a varrem de
 * ponta a ponta (de dois pontos de dentro até cada ponto da beira, e a beira), com a meia grossura
 * dela, em cada pedaço.
 */
export function pecasFinasDaAsa(s: number): { nome: string; a: V3; c: V3; raio: number }[] {
  const out: { nome: string; a: V3; c: V3; raio: number }[] = [];
  const r = OSSOS_ASA.membrana / 2;
  for (const { mao, perfil, centros } of pedacosDaAsa()) {
    const em = (p: P2, sobe = 0) => pontoDaAsa(s, p, sobe, mao);
    for (let i = 0; i < perfil.length; i++) {
      const p = perfil[i];
      const q = perfil[(i + 1) % perfil.length];
      out.push({ nome: 'membrana', a: em(p), c: em(q), raio: r });
      // (mais retas entre um ponto e outro da beira: a varredura não deixa buraco)
      for (const de of centros) {
        out.push({ nome: 'membrana', a: em(de), c: em(p), raio: r });
        out.push({ nome: 'membrana', a: em(de), c: em([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]), raio: r });
      }
    }
  }
  out.push({ nome: 'braço', a: pontoDaAsa(s, ASA.raiz, 0.022), c: pontoDaAsa(s, ASA.pulso, 0.022), raio: OSSOS_ASA.braco });
  out.push({ nome: 'dedo', a: pontoDaAsa(s, ASA.pulso, 0.022, true), c: pontoDaAsa(s, ASA.pontas[0], 0.018, true), raio: OSSOS_ASA.dedo });
  out.push({ nome: 'dedo', a: pontoDaAsa(s, ASA.pulso, 0.022, true), c: pontoDaAsa(s, ASA.pontas[1], 0.018, true), raio: OSSOS_ASA.dedinho });
  out.push({ nome: 'dedo', a: pontoDaAsa(s, ASA.pulso, 0.022), c: pontoDaAsa(s, ASA.pontas[2], 0.018), raio: OSSOS_ASA.dedinho });
  const pulso = pontoDaAsa(s, ASA.pulso, 0.03);
  out.push({ nome: 'pulso', a: pulso, c: pulso, raio: OSSOS_ASA.pulso });
  const ombro = ombroDaAsa(s);
  out.push({ nome: 'ombro', a: ombro, c: ombro, raio: OMBRO_ASA });
  return out;
}

/** O raio do ombro da asa, a bolinha onde o braço sai do tronco. */
const OMBRO_ASA = 0.05;
/**
 * O ombro da asa (acerto do dono, 9 dez: as asas pareciam soltas, flutuando ao lado): a bolinha na
 * raiz do braço, meio dentro do tronco, que mostra de onde a asa sai.
 */
function ombroDaAsa(s: number): V3 {
  const p = pontoDaAsa(s, ASA.raiz, 0.022);
  return [p[0] + s * 0.012, p[1] + 0.012, p[2]];
}

/**
 * As duas asas: a membrana em dois pedaços (o braço e a mão, dobrada para cima no pulso), o braço
 * no bordo da frente e os três dedos, do pulso às pontas (o de dentro em cima da dobra).
 */
function asasDeMembrana(k: Kit): void {
  const { escala, corda } = ASA_MORCEGO;
  for (const s of [-1, 1])
    for (const { mao, perfil } of pedacosDaAsa()) {
      const pe = perfil.map(([u, v]) => [u * escala, v * corda] as P2);
      const pf = s > 0 ? pe : pe.map(([u, v]) => [-u, v] as P2).reverse();
      k.dados(dadosPlaca(pf, OSSOS_ASA.membrana), matrizDaAsa(s, mao), MC.membrana);
    }
  for (const s of [-1, 1]) {
    // (poucos lados: oito morceguinhos na mesma vista)
    haste(k, pontoDaAsa(s, ASA.raiz, 0.022), pontoDaAsa(s, ASA.pulso, 0.022), OSSOS_ASA.braco, MC.dedo, 5);
    haste(k, pontoDaAsa(s, ASA.pulso, 0.022, true), pontoDaAsa(s, ASA.pontas[0], 0.018, true), OSSOS_ASA.dedo, MC.dedo, 4);
    haste(k, pontoDaAsa(s, ASA.pulso, 0.022, true), pontoDaAsa(s, ASA.pontas[1], 0.018, true), OSSOS_ASA.dedinho, MC.dedo, 4);
    haste(k, pontoDaAsa(s, ASA.pulso, 0.022), pontoDaAsa(s, ASA.pontas[2], 0.018), OSSOS_ASA.dedinho, MC.dedo, 4);
    // o dedinho do pulso (a garrinha redonda, sem ponta)
    k.bola(OSSOS_ASA.pulso, pontoDaAsa(s, ASA.pulso, 0.03), MC.dedo, [1, 1, 1], undefined, 4);
    // o ombro, da cor do tronco
    k.bola(OMBRO_ASA, ombroDaAsa(s), MC.corpo, [1, 1, 1], undefined, 4);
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
  /** Os pontos do pescoço, do peito à cabeça (o meio e o raio de cada um). */
  pescoco: readonly { c: readonly number[]; r: number }[];
  guidao: { y: number; z: number; meia: number; pegador: number };
  varao: number;
}

/** O morceguinho de montar inteiro, no kit (as oito instâncias do carrossel usam esta malha). */
export function morceguinhoDeMontar(k: Kit, m: MedidasMontar): void {
  // (oito morceguinhos na mesma vista: as formas pequenas e as achatadas levam poucos gomos, para
  // o carrossel caber no orçamento de triângulos; a cabeça, de frente para quem olha, leva todos)
  // o tronco e o pescoço num tubo só, do rabinho à cabeça (acerto do dono, 9 dez: um bicho só, sem
  // o corpo de bolha e o pescoço de mangueira). Os primeiros anéis do pescoço afinam do peito
  // achatado para o redondo
  const tronco = aneisDoTronco();
  const peito = tronco[tronco.length - 1];
  const pd = m.pescoco;
  const pescoco = pd.map((p, i) => {
    const t = Math.min(1, i / 3);
    return { c: p.c, r: peito.r + (p.r - peito.r) * t, ry: peito.ry + (p.r - peito.ry) * t };
  });
  tuboLiso(k, [...tronco, ...pescoco], MC.corpo, 12);
  // a pontinha do rabinho e a bolinha de cima, na cabeça (o tubo não tem tampa)
  const rabo = tronco[0];
  k.bola(rabo.r, rabo.c, MC.corpo, [1, 1, 1], undefined, 5);
  const topo = pd[pd.length - 1];
  k.bola(topo.r, [topo.c[0], topo.c[1], topo.c[2]], MC.corpo, [1, 1, 1], undefined, 7);
  const [barriga, ...pes] = BARRIGA_E_PES;
  k.bola(1, barriga.c, COR.creme, barriga.r, undefined, 7);
  for (const b of pes) k.bola(1, b.c, MC.dedo, b.r, undefined, 4);
  // a sela laranja, presa por uma cinta creme em volta do corpo
  // (portão visual da parte 3, 2ª rodada: com a beirada creme por baixo, a sela vazia, de cima,
  // era uma capa laranja sobre as folhas creme, um livro. A cinta, descendo dos lados da sela até a
  // barriga, é o que diz "sela" de longe)
  const sl = SELA_MORCEGO;
  k.caixa(sl.t, sl.c, COR.laranja, 0.03);
  const cinta = tronco.reduce((a, b) => (Math.abs(b.c[2] - sl.c[2]) < Math.abs(a.c[2] - sl.c[2]) ? b : a));
  k.bola(1, [0, cinta.c[1], sl.c[2]], COR.creme, [cinta.r + 0.008, cinta.ry + 0.006, 0.03], undefined, 8);
  // (o pescoço: com uma bolinha de 10 gomos em cada junta, os oito pescoços somavam 32 mil
  // triângulos e o laço com o trem passando ia a 456 mil, acima do teto de 450 mil; com pedaços de
  // tubo cruzados nas juntas, cada junta ficava um anel, como uma minhoca: por isso o tubo liso)
  // a cabeça (lá na frente, erguida, na frente do varão), as orelhonas e a carinha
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
