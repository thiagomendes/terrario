/**
 * Esboço da 027, parte 3 (só com `?esboco=027alt`): as alternativas das três peças que o portão
 * visual de 8 dez achou com a cara errada, para o dono escolher, no mundo de verdade da Noite das
 * Fantasias. O `main.ts` importa este arquivo sob demanda (o jogo nunca o baixa), e o jogo normal
 * continua com o desenho de hoje.
 *
 * - **M2, o morceguinho do carrossel** (lia como gatinho roxo, asa de pá):
 *   - `A` (recomendada): o mesmo corpo, com as orelhonas largas de morcego, os olhos dos bonecos do
 *     jogo, o focinho e o sorriso aberto, e as asas de membrana com três dedos e pontas;
 *   - `B`: de bloquinhos, a cabeça de cubo como a dos bonecos, as orelhas e as asas em degraus;
 *   - `C`: a `A` com as asas levantadas em V, para ler de lado e de longe.
 * - **M4, a vassoura** (lia como patinete):
 *   - `A` (recomendada): montada, voando baixinho numa vassoura de cabo comprido e palha cheia;
 *   - `B`: o cavalinho de vassoura, a pé, com a palha arrastando atrás (como a criança brinca);
 *   - `C`: montada, como a `A`, com a selinha e as pernas para trás, a pose de voo.
 * - **M5, o fantasminha** (o aro do capuz lia como o capacete do astronauta):
 *   - `A` (recomendada): o capuz sem o aro, com a beira em ondinhas de pano, o queixo livre e a
 *     carinha de fantasma no alto do capuz;
 *   - `B`: a touquinha de pano (o alto e a nuca, nada em volta do rosto) e a carinha de fantasma
 *     no peito.
 *
 * Cada peça troca pela API `window.__alt027` (as fotos usam) ou pelo endereço, para o dono ver no
 * aparelho: `?esboco=027alt&morcego=A&vassoura=A&fantasminha=A` (`hoje` é o desenho de hoje). O
 * morceguinho troca na hora (a malha dele, a mesma nos oito); a vassoura e o lençol valem para o
 * próximo boneco montado (pegar a vassoura de novo, vestir a fantasia de novo).
 */
import { EngineStore } from '@babylonjs/core/Engines/engineStore';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { CreateCylinderVertexData } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { dadosPlaca } from '../render/formas';
import { COR, Kit } from '../render/baile/trem';
import { CABECA_MORCEGO, GUIDAO_MORCEGO, PESCOCO_MORCEGO, VARAO_MORCEGO } from '../render/baile/brinquedos';
import type { Junta, Peca, RotacoesPose } from '../personagem/boneco';
import type { Pose } from '../personagem/poses';
import type { MedidasBoneco } from '../personagem/bonecoFantasia';
import { Pecas } from '../personagem/bonecoPremium';
import type { EstadoAndar } from '../personagem/brinquedoAndar';
import { DESENHO_VASSOURA, VASSOURA, pecasDaVassoura, poseNaVassoura } from '../personagem/vassouraBoneco';
import { DESENHO_LENCOL, lencolDeCapuz } from '../personagem/bonecoFesta';

type V3 = [number, number, number];
type P2 = [number, number];
export type PecaAlt = 'morcego' | 'vassoura' | 'fantasminha';
export type VersaoAlt = 'hoje' | 'A' | 'B' | 'C';

const VERSOES: Record<PecaAlt, VersaoAlt[]> = {
  morcego: ['hoje', 'A', 'B', 'C'],
  vassoura: ['hoje', 'A', 'B', 'C'],
  fantasminha: ['hoje', 'A', 'B'],
};

export interface Esboco027alt {
  versoes: Record<PecaAlt, VersaoAlt>;
  /** Troca a versão de uma peça (o morceguinho na hora; a vassoura e o lençol no próximo boneco). */
  usar(p: PecaAlt, v: VersaoAlt): void;
  /**
   * Os triângulos de um morceguinho em cada versão (o carrossel tem oito). A vassoura e o lençol
   * se medem no boneco montado (as malhas dele), nas fotos.
   */
  triangulos(): Record<'morcego', Partial<Record<VersaoAlt, number>>>;
}

declare global {
  interface Window {
    __alt027?: Esboco027alt;
  }
}

// =================================================================== ajudantes

/** Uma haste (cilindro) de `a` até `b`, no kit (como a do carrossel). */
function haste(k: Kit, a: V3, b: V3, r: number, cor: string, lados = 6): void {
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
function arco(a: P2, c: P2, b: P2, n: number): P2[] {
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

// =================================================================== M2, o morceguinho

const MC = {
  corpo: '#9b80d6',
  claro: '#b49ce6',
  membrana: '#8466c8',
  dedo: '#5b4296',
  orelhaDentro: '#e3cef8',
  olho: '#231a28',
  boca: '#4a2347',
  lingua: '#f08aa6',
  bochecha: '#f2a0c0',
};

/** O corpo de hoje (o mesmo lugar da sela, do pescoço e da cabeça: as medidas dos testes valem). */
function corpoDeMontar(k: Kit): void {
  k.bola(0.3, [0, -0.2, 0.06], MC.corpo, [0.85, 0.72, 1.35], undefined, 8);
  k.bola(0.24, [0, -0.3, 0.12], COR.creme, [0.8, 0.55, 1.2], undefined, 7);
  k.caixa([0.36, 0.06, 0.4], [0, 0.0, -0.04], COR.laranja, 0.03);
  k.caixa([0.4, 0.035, 0.44], [0, -0.03, -0.04], COR.creme, 0.015);
  for (const s of [-1, 1]) k.bola(0.06, [s * 0.1, -0.44, -0.12], MC.dedo, [1, 0.7, 1.3], undefined, 4);
  k.bola(0.07, [0, -0.18, -0.42], MC.corpo, [1, 0.8, 1.2], undefined, 4);
  const p = PESCOCO_MORCEGO;
  k.bola(0.2, [p.c[0], p.c[1], p.c[2]], MC.corpo, [p.r[0] / 0.2, p.r[1] / 0.2, p.r[2] / 0.2], undefined, 8);
}

/** O guidão dourado de hoje (as mãos de quem monta fecham nele). */
function guidao(k: Kit): void {
  const g = GUIDAO_MORCEGO;
  haste(k, [0, g.y, g.z], [0, g.y, VARAO_MORCEGO], 0.026, COR.ouro, 6);
  k.bola(0.065, [0, g.y, VARAO_MORCEGO], COR.ouro, [1, 0.8, 1], undefined, 6);
  haste(k, [-g.meia, g.y, g.z], [g.meia, g.y, g.z], 0.026, COR.ouro, 6);
  for (const s of [-1, 1]) {
    haste(k, [s * g.pegador, g.y, g.z], [s * (g.meia - 0.01), g.y, g.z], 0.04, COR.laranja, 8);
    k.bola(0.048, [s * g.meia, g.y, g.z], COR.ouro, [1, 1, 1], undefined, 5);
  }
}

/**
 * A orelhona de morcego (de frente): larga em baixo, os lados curvos e a ponta arredondada, um
 * tico virada para fora. Larga e baixa o bastante para não virar chifrinho (o portão da T24 com a
 * máscara: a fina e alta lia como chifre de costas).
 */
function perfilOrelhona(): P2[] {
  // (a base bem larga e a ponta para fora: orelha de morcego abre para o lado; a de gato é um
  // triângulo em pé no alto da cabeça)
  const pts: P2[] = [[-0.16, 0], [0.17, 0]];
  pts.push(...arco([0.17, 0], [0.2, 0.2], [0.1, 0.31], 6));
  pts.push(...arco([0.1, 0.31], [0.06, 0.35], [0.01, 0.31], 3));
  pts.push(...arco([0.01, 0.31], [-0.1, 0.2], [-0.16, 0], 5).slice(0, -1));
  return pts;
}

/** Os olhos dos bonecos do jogo (a bolinha escura e o brilho), no rosto em `z`. */
function olhosDeBoneco(k: Kit, cy: number, z: (x: number, y: number) => number, x = 0.1, r = 0.068): void {
  for (const s of [-1, 1]) {
    const y = cy + 0.035;
    k.bola(r, [s * x, y, z(s * x, y) - 0.008], MC.olho, [0.85, 1.12, 0.42], undefined, 7);
    k.bola(r * 0.34, [s * x + 0.022, y + 0.04, z(s * x + 0.022, y + 0.04) + 0.018], '#ffffff', [1, 1, 0.4], undefined, 4);
  }
}

/** A carinha redonda da `A` e da `C`: olhos, focinho, nariz, sorriso aberto e bochechas. */
function carinhaRedonda(k: Kit): void {
  const cz = CABECA_MORCEGO.z;
  const cy = CABECA_MORCEGO.y;
  // (a superfície da cabeça: a bola de raio 0,25, um tico mais larga)
  const sup = (x: number, y: number) => cz + Math.sqrt(Math.max(0, 0.0625 - (x / 1.12) ** 2 - (y - cy) ** 2));
  olhosDeBoneco(k, cy, sup);
  // o focinho clarinho, pequeno, e o narizinho (uma bolinha só: duas, no focinho, liam porquinho)
  k.bola(0.06, [0, cy - 0.04, cz + 0.21], MC.claro, [1.3, 0.8, 0.7], undefined, 7);
  k.bola(0.022, [0, cy - 0.025, cz + 0.252], MC.boca, [1.5, 0.9, 0.6], undefined, 5);
  // o sorriso aberto (a meia lua escura com a linguinha), embaixo do focinho, rente ao rosto
  const yb = cy - 0.12;
  const zb = sup(0, yb);
  const inclina = Math.atan2(yb - cy, zb - cz) * -1;
  const boca: P2[] = [[-0.065, 0], ...arco([-0.065, 0], [0, -0.085], [0.065, 0], 8)];
  k.dados(dadosPlaca(boca, 0.02), Matrix.RotationX(inclina).multiply(Matrix.Translation(0, yb, zb + 0.004)), MC.boca);
  k.bola(0.026, [0, yb - 0.03, sup(0, yb - 0.03) + 0.004], MC.lingua, [1.2, 0.6, 0.45], undefined, 4);
  for (const s of [-1, 1]) k.bola(0.045, [s * 0.175, cy - 0.06, sup(s * 0.175, cy - 0.06) - 0.012], MC.bochecha, [1.3, 0.75, 0.35], [0, s * 0.6, 0], 4);
}

/** As orelhonas (de frente, viradas um tico para fora), com o miolo claro. */
function orelhonas(k: Kit, base: V3, escala = 1, giro = 0.72): void {
  const direita = perfilOrelhona().map(([x, y]) => [x * escala, y * escala] as P2);
  for (const s of [-1, 1]) {
    // (a ponta vai para fora dos dois lados: a da esquerda é a da direita espelhada)
    const perfil = s > 0 ? direita : direita.map(([x, y]) => [-x, y] as P2).reverse();
    const miolo = perfil.map(([x, y]) => [x * 0.6 + s * 0.01, y * 0.68 + 0.025 * escala] as P2);
    // (a ponta para fora e a concha virada um tico para o lado)
    const m = Matrix.RotationZ(-s * giro)
      .multiply(Matrix.RotationY(s * 0.38))
      .multiply(Matrix.Translation(s * base[0], base[1], base[2]));
    k.dados(dadosPlaca(perfil, 0.06), m, MC.corpo);
    const mm = Matrix.Translation(0, 0, 0.034).multiply(m);
    k.dados(dadosPlaca(miolo, 0.02), mm, MC.orelhaDentro);
    // de costas, a orelha tem o mesmo miolo (não vira um palito roxo)
    k.dados(dadosPlaca(miolo, 0.02), Matrix.Translation(0, 0, -0.034).multiply(m), MC.claro);
  }
}

/**
 * A asa de membrana, plana (u para fora, v para a frente): o bordo da frente reto até o pulso,
 * a ponta e a barra de trás em três arcos entre as pontas dos dedos.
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

/** As duas asas: a membrana, o braço no bordo da frente e os três dedos, do pulso às pontas. */
function asasDeMembrana(k: Kit, raiz: V3, diedro: number, recua = 0.16, escala = 1): void {
  const perfil = perfilAsa().map(([u, v]) => [u * escala, v * escala] as P2);
  for (const s of [-1, 1]) {
    const pf = s > 0 ? perfil : perfil.map(([u, v]) => [-u, v] as P2).reverse();
    // a placa deitada (v para a frente), levantada no diedro e um tico recuada para trás
    const m = Matrix.RotationX(Math.PI / 2)
      .multiply(Matrix.RotationZ(s * diedro))
      .multiply(Matrix.RotationY(s * recua))
      .multiply(Matrix.Translation(s * raiz[0], raiz[1], raiz[2]));
    k.dados(dadosPlaca(pf, 0.035), m, MC.membrana);
    const em = (p: P2, sobe = 0.022): V3 => transformar(m, [s * p[0] * escala, p[1] * escala, -sobe]);
    haste(k, em(ASA.raiz), em(ASA.pulso), 0.03, MC.dedo, 6);
    haste(k, em(ASA.pulso), em(ASA.pontas[0], 0.018), 0.022, MC.dedo, 5);
    for (const p of ASA.pontas.slice(1, 3)) haste(k, em(ASA.pulso), em(p, 0.018), 0.018, MC.dedo, 5);
    // o dedinho do pulso (a garrinha redonda, sem ponta)
    k.bola(0.04, em(ASA.pulso, 0.03), MC.dedo, [1, 1, 1], undefined, 5);
  }
}

/** M2-A: as orelhonas, a carinha do jogo e as asas de membrana com dedos. */
function morcegoA(k: Kit): void {
  corpoDeMontar(k);
  const cz = CABECA_MORCEGO.z;
  const cy = CABECA_MORCEGO.y;
  k.bola(0.25, [0, cy, cz], MC.corpo, [1.12, 1, 1]);
  orelhonas(k, [0.16, cy + 0.13, cz - 0.04]);
  carinhaRedonda(k);
  asasDeMembrana(k, [0.22, -0.1, -0.12], 0.42);
  guidao(k);
}

/** M2-C: a `A`, com as asas levantadas em V (de lado e de longe, a silhueta de morcego). */
function morcegoC(k: Kit): void {
  corpoDeMontar(k);
  const cz = CABECA_MORCEGO.z;
  const cy = CABECA_MORCEGO.y;
  k.bola(0.25, [0, cy, cz], MC.corpo, [1.12, 1, 1]);
  orelhonas(k, [0.16, cy + 0.13, cz - 0.04]);
  carinhaRedonda(k);
  // (levantadas e mais para trás: o braço de quem monta fica na frente delas)
  asasDeMembrana(k, [0.2, -0.08, -0.3], 0.95, 0.3, 0.95);
  guidao(k);
}

/** Um bloquinho de canto redondo num kit plano (para depois deitar a asa inteira de uma vez). */
function bloco(k: Kit, t: V3, c: V3, cor: string, b = 0.03): void {
  k.caixa(t, c, cor, b);
}

/** M2-B: de bloquinhos (a cabeça de cubo, as orelhas e as asas em degraus). */
function morcegoB(k: Kit): void {
  const cz = CABECA_MORCEGO.z;
  const cy = CABECA_MORCEGO.y;
  // o corpo de bloco, a barriga creme e a sela
  k.caixa([0.46, 0.36, 0.78], [0, -0.22, 0.04], MC.corpo, 0.12);
  k.caixa([0.36, 0.2, 0.6], [0, -0.33, 0.1], COR.creme, 0.08);
  k.caixa([0.36, 0.06, 0.4], [0, 0.0, -0.04], COR.laranja, 0.03);
  k.caixa([0.4, 0.035, 0.44], [0, -0.03, -0.04], COR.creme, 0.015);
  for (const s of [-1, 1]) k.caixa([0.1, 0.08, 0.14], [s * 0.1, -0.43, -0.14], MC.dedo, 0.03);
  k.caixa([0.12, 0.1, 0.14], [0, -0.18, -0.4], MC.corpo, 0.04);
  k.caixa([0.28, 0.24, 0.42], [0, -0.27, 0.62], MC.corpo, 0.08);
  // a cabeça de cubo, como a dos bonecos (o varão passa por ela, como no cavalinho)
  const W = 0.5;
  const H = 0.44;
  const D = 0.44;
  k.caixa([W, H, D], [0, cy, cz], MC.corpo, 0.12);
  const zf = cz + D / 2;
  olhosDeBoneco(k, cy, () => zf + 0.004);
  // o focinho de bloquinho, o nariz e o sorriso aberto
  k.caixa([0.16, 0.09, 0.06], [0, cy - 0.06, zf + 0.02], MC.claro, 0.03);
  k.caixa([0.05, 0.025, 0.02], [0, cy - 0.035, zf + 0.055], MC.boca, 0.008);
  k.caixa([0.1, 0.045, 0.02], [0, cy - 0.135, zf + 0.004], MC.boca, 0.015);
  k.caixa([0.05, 0.02, 0.02], [0, cy - 0.148, zf + 0.012], MC.lingua, 0.008);
  for (const s of [-1, 1]) k.caixa([0.09, 0.045, 0.02], [s * 0.17, cy - 0.07, zf + 0.002], MC.bochecha, 0.015);
  // as orelhas em degraus: três bloquinhos, cada um menor, puxando para fora
  for (const s of [-1, 1]) {
    const degraus: [number, number, number][] = [
      [0.22, 0.12, 0.0],
      [0.16, 0.11, 0.03],
      [0.09, 0.1, 0.06],
    ];
    let y = cy + H / 2 + 0.04;
    for (const [w, h, sai] of degraus) {
      const x = s * (0.14 + sai);
      k.caixa([w, h, 0.09], [x, y + h / 2 - 0.04, cz - 0.04], MC.corpo, 0.025);
      k.caixa([w * 0.55, h * 0.8, 0.02], [x, y + h / 2 - 0.04, cz + 0.006], MC.orelhaDentro, 0.008);
      y += h - 0.02;
    }
  }
  // as asas em degraus: o braço (a barra da frente) e a membrana em fatias, com a barra de trás
  // em dentes (as pontas dos dedos), montadas planas e deitadas de uma vez no diedro
  const fatias = [0.56, 0.42, 0.52, 0.34, 0.44, 0.2];
  const larg = 0.16;
  const plana = new Kit();
  for (let i = 0; i < fatias.length; i++) {
    const u = 0.08 + larg * (i + 0.5);
    const c = fatias[i];
    bloco(plana, [larg + 0.004, 0.035, c], [u, 0, 0.16 - c / 2], MC.membrana, 0.012);
  }
  bloco(plana, [larg * fatias.length + 0.08, 0.06, 0.07], [0.08 + (larg * fatias.length) / 2, 0.02, 0.17], MC.dedo, 0.025);
  for (const i of [2, 4]) bloco(plana, [0.04, 0.05, fatias[i] - 0.08], [0.08 + larg * (i + 0.5), 0.02, 0.16 - fatias[i] / 2], MC.dedo, 0.015);
  const asa = plana.p.juntar();
  for (const s of [-1, 1]) {
    const vd = new VertexData();
    vd.positions = asa.positions!.slice();
    vd.indices = asa.indices!.slice();
    vd.normals = asa.normals!.slice();
    vd.colors = asa.colors!.slice();
    let m = Matrix.RotationZ(s * 0.42)
      .multiply(Matrix.RotationY(s * 0.16))
      .multiply(Matrix.Translation(s * 0.2, -0.1, -0.12));
    if (s < 0) m = Matrix.Scaling(-1, 1, 1).multiply(m);
    if (s < 0) {
      // (espelhada, a ordem dos triângulos vira: volta a frente para fora)
      for (let i = 0; i < vd.indices.length; i += 3) {
        const t = vd.indices[i + 1];
        vd.indices[i + 1] = vd.indices[i + 2];
        vd.indices[i + 2] = t;
      }
    }
    k.dados(vd, m);
  }
  guidao(k);
}

const DESENHOS_MORCEGO: Partial<Record<VersaoAlt, (k: Kit) => void>> = { A: morcegoA, B: morcegoB, C: morcegoC };

// =================================================================== M4, a vassoura

const J: Junta = 'prancha';
const VC = {
  palha: '#e6bd52',
  palhaEsc: '#cf9f38',
  palhaClara: '#f0cf72',
  madeira: '#9a6a3a',
  madeiraEsc: '#7d5430',
  roxo: '#6a3e9c',
  laranja: '#ef8a2c',
  laranjaEsc: '#c8621a',
  lilas: '#b9a0e0',
};

/** Um tubo (cilindro) de `a` até `b`, como as peças da 036 (o mesmo da vassoura de hoje). */
function tubo(P: Pecas, nome: string, a: V3, b: V3, r1: number, r2: number, cor: string, lados?: number): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  const n: V3 = [d[0] / l, d[1] / l, d[2] / l];
  const rz = -Math.asin(Math.max(-1, Math.min(1, n[0])));
  const rx = Math.atan2(n[2], n[1]);
  P.cone(nome, J, undefined, l, r1, r2, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], cor, { rot: [rx, 0, rz], ...(lados ? { lados } : {}) });
}

/**
 * Uma vassoura de bruxa de verdade, de cabo comprido e palha cheia: `tras` é onde a palha amarra,
 * `frente` a ponta do cabo (a palha sai na reta das duas, para trás, por `palha` blocos). Com
 * `curva`, o cabo passa por esses pontos (a ponta entortada para cima, como nas vassouras dos
 * livros), e não na reta. Os fiapos são varetas de bloquinho em três voltas em volta do eixo,
 * abrindo como um leque redondo.
 */
function vassouraDeBruxa(P: Pecas, tras: V3, frente: V3, palha: number, abre = 0.2, curva: V3[] = []): void {
  const d: V3 = [frente[0] - tras[0], frente[1] - tras[1], frente[2] - tras[2]];
  const L = Math.hypot(...d);
  if (curva.length) {
    // o cabo torto: os pedaços retos com a bolinha em cada dobra, e a ponta no último ponto
    const pts = [tras, ...curva];
    for (let k = 0; k < pts.length - 1; k++) {
      tubo(P, `vassoura-cabo${k}`, pts[k], pts[k + 1], 0.034, 0.032, VC.madeira);
      if (k > 0) P.bola(`vassoura-dobra${k}`, J, undefined, 0.035, pts[k], VC.madeira);
    }
    const ponta = pts[pts.length - 1];
    const antes = pts[pts.length - 2];
    P.bola('vassoura-ponta', J, undefined, 0.044, ponta, VC.madeiraEsc);
    const u = 0.35;
    const laco: V3 = [0, antes[1] + (ponta[1] - antes[1]) * u + 0.035, antes[2] + (ponta[2] - antes[2]) * u];
    for (const s of [-1, 1]) P.bola(`vassoura-laco${s}`, J, undefined, 0.045, [laco[0] + s * 0.045, laco[1], laco[2]], VC.laranja, [1.2, 0.8, 0.5], { rot: [0, Math.PI / 2, s * 0.35] });
    P.bola('vassoura-laco-no', J, undefined, 0.024, laco, VC.laranjaEsc);
  }
  const n: V3 = [d[0] / L, d[1] / L, d[2] / L];
  // dois lados perpendiculares ao cabo (o x do mundo e o "para cima" do cabo)
  const lx: V3 = [1, 0, 0];
  const ly: V3 = [n[1] * lx[2] - n[2] * lx[1], n[2] * lx[0] - n[0] * lx[2], n[0] * lx[1] - n[1] * lx[0]];
  const em = (t: number, a: number, b: number): V3 => [
    tras[0] + n[0] * t + lx[0] * a + ly[0] * b,
    tras[1] + n[1] * t + lx[1] * a + ly[1] * b,
    tras[2] + n[2] * t + lx[2] * a + ly[2] * b,
  ];
  // o cabo de madeira, do meio da palha até a ponta, com a bolinha na ponta (na reta)
  tubo(P, 'vassoura-cabo', em(-0.12, 0, 0), curva.length ? tras : frente, 0.034, 0.03, VC.madeira);
  if (!curva.length) {
    P.bola('vassoura-ponta', J, undefined, 0.042, frente, VC.madeiraEsc);
    // o lacinho laranja perto da ponta (dos dois lados do cabo)
    const laco = em(L - 0.16, 0, 0.035);
    for (const s of [-1, 1]) P.bola(`vassoura-laco${s}`, J, undefined, 0.045, [laco[0] + s * 0.045, laco[1], laco[2]], VC.laranja, [1.2, 0.8, 0.5], { rot: [0, Math.PI / 2, s * 0.35] });
    P.bola('vassoura-laco-no', J, undefined, 0.024, laco, VC.laranjaEsc);
  }
  // a palha: o miolo e três voltas de varetas abrindo para trás
  const voltas: [number, number, number][] = [
    // (quantas, raio na amarra, o quanto abre)
    [5, 0.0, 0.45],
    [9, 0.05, 0.8],
    [13, 0.085, 1],
  ];
  let i = 0;
  for (const [q, r0, fator] of voltas)
    for (let j = 0; j < q; j++) {
      const a = (j / q) * Math.PI * 2 + (q === 9 ? 0.3 : 0);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const r1 = r0 + abre * fator;
      const comp = palha * (0.92 + 0.08 * Math.cos(a * 3 + q));
      const ini = em(0.02, ca * r0, sa * r0 * 0.85);
      const fim = em(-comp, ca * r1, sa * r1 * 0.85);
      const cor = (i++ % 3 === 0 ? VC.palhaEsc : i % 3 === 1 ? VC.palha : VC.palhaClara);
      tubo(P, `vassoura-fiapo${i}`, ini, fim, 0.04, 0.03, cor, 4);
    }
  // as duas amarras roxas
  for (const [t, r] of [
    [-0.02, 0.105],
    [-0.12, 0.13],
  ] as const) {
    const c = em(t, 0, 0);
    P.cone(`vassoura-amarra${t}`, J, undefined, 0.045, r, r, c, VC.roxo, {
      rot: [Math.atan2(n[2], n[1]), 0, -Math.asin(Math.max(-1, Math.min(1, n[0])))],
      lados: 10,
    });
  }
}

/**
 * A altura do cabo debaixo de quem monta (no espaço da prancha): voando baixinho, os pés longe do
 * chão.
 */
const ASSENTO_VOO = 0.6;
/**
 * O cabo: quase deitado debaixo dela (a palha voa reta atrás, longe do chão) e, na frente da
 * barriga, entortado para cima até as mãos e a ponta. O braço do boneco não dobra e alcança uns
 * 0,33 do ombro: reto, o cabo teria que subir uns 35 graus para chegar nas mãos.
 */
const CABO_VOO = {
  tras: [0, ASSENTO_VOO - 0.07, -0.22] as V3,
  dobra: [0, ASSENTO_VOO - 0.034, 0.05] as V3,
  maos: [0, ASSENTO_VOO + 0.12, 0.24] as V3,
  ponta: [0, ASSENTO_VOO + 0.23, 0.43] as V3,
};

function pecasMontada(selinha: boolean): Peca[] {
  const lista: Peca[] = [];
  const P = new Pecas(lista);
  // (ela senta logo na frente da palha, como as bruxinhas dos livros)
  const c = CABO_VOO;
  vassouraDeBruxa(P, c.tras, c.dobra, 0.5, 0.18, [c.dobra, c.maos, c.ponta]);
  if (selinha) {
    // a selinha roxa de almofada, com a beirada laranja, debaixo dela
    const inclina = Math.atan2(c.dobra[1] - c.tras[1], c.dobra[2] - c.tras[2]);
    const y = (c.tras[1] + c.dobra[1]) / 2 + 0.03;
    P.caixa('vassoura-sela', J, undefined, [0.24, 0.06, 0.3], [0, y + 0.012, -0.06], VC.roxo, 0.028, { rot: [-inclina, 0, 0] });
    P.caixa('vassoura-sela-beira', J, undefined, [0.27, 0.03, 0.33], [0, y - 0.01, -0.06], VC.laranja, 0.014, { rot: [-inclina, 0, 0] });
  }
  for (const p of lista) p.brilho = 0.45;
  return lista;
}

/** Onde as mãos fecham, no cabo na frente da barriga (a dobra de cima). */
const MAOS_VOO = (() => {
  const c = CABO_VOO.maos;
  return { E: [-0.055, c[1] + 0.03, c[2]] as V3, D: [0.055, c[1] + 0.03, c[2] + 0.02] as V3, folga: 0.05 };
})();

/** A pose montada: sentada no cabo, as pernas (`perna`) e o tronco um tico para a frente. */
function poseMontada(perna: number, troncoX: number) {
  return (alvo: RotacoesPose, pose: Pose, e: EstadoAndar, quadril: number): void => {
    // (o fundo do quadril em cima do cabo: a altura do corpo pela perna deste modelo)
    alvo.corpoY = ASSENTO_VOO + 0.12 - quadril;
    alvo.escala = 1;
    // (andando, as pernas balançam devagar, como quem voa; parada, ficam quietas)
    const vai = Math.sin(e.t * 2.4) * 0.06 * e.andando;
    alvo.pernaD = [perna + vai, 0, 0];
    alvo.pernaE = [perna - vai, 0, 0];
    alvo.tronco = [troncoX, 0, 0];
    alvo.corpo = [0, 0, 0];
    // (a cabeça desfaz quase todo o inclinar do tronco: ela olha para a frente, e não para o chão)
    alvo.cabeca = [-troncoX * 0.85, alvo.cabeca[1], alvo.cabeca[2]];
    const w = 1 - Math.min(1, Math.max(0, (pose.pesoGesto ?? 0) / 0.3));
    if (w <= 0) return;
    const mistura = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
    alvo.bracoD = mistura(alvo.bracoD, [-0.9, 0, 0.05]);
    alvo.bracoE = mistura(alvo.bracoE, [-0.9, 0, -0.05]);
  };
}

/** M4-B: o cavalinho de vassoura (a pé): a ponta do cabo nas mãos, a palha arrastando atrás. */
const CAVALINHO = { mao: [0, 0.45, 0.2] as V3, chao: [0, 0.07, -0.62] as V3 };
function pecasCavalinho(): Peca[] {
  const lista: Peca[] = [];
  const P = new Pecas(lista);
  // (a reta das mãos até o chão atrás: o cabo passa entre as pernas, e a palha deita no chão)
  const { mao, chao } = CAVALINHO;
  const d: V3 = [mao[0] - chao[0], mao[1] - chao[1], mao[2] - chao[2]];
  const L = Math.hypot(...d);
  // (a ponta passa das mãos, com o lacinho, como a cabeça de um cavalinho de pau)
  const frente: V3 = [mao[0] + (d[0] / L) * 0.32, mao[1] + (d[1] / L) * 0.32, mao[2] + (d[2] / L) * 0.32];
  vassouraDeBruxa(P, chao, frente, 0.46, 0.19);
  for (const p of lista) p.brilho = 0.45;
  return lista;
}
function poseCavalinho(alvo: RotacoesPose, pose: Pose): void {
  // (as pernas, o corpo e o tronco ficam os de andar: só as mãos vão na ponta do cabo)
  const w = 1 - Math.min(1, Math.max(0, (pose.pesoGesto ?? 0) / 0.3));
  if (w <= 0) return;
  const mistura = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
  alvo.bracoD = mistura(alvo.bracoD, [-0.7, 0, 0.1]);
  alvo.bracoE = mistura(alvo.bracoE, [-0.7, 0, -0.1]);
}
const MAOS_CAVALINHO = {
  E: [-0.055, CAVALINHO.mao[1], CAVALINHO.mao[2]] as V3,
  D: [0.055, CAVALINHO.mao[1] + 0.03, CAVALINHO.mao[2] + 0.025] as V3,
  folga: 0.05,
};

type DesenhoVassoura = typeof DESENHO_VASSOURA;
const DESENHOS_VASSOURA: Record<'hoje' | 'A' | 'B' | 'C', DesenhoVassoura> = {
  hoje: { pecas: pecasDaVassoura, pose: poseNaVassoura, guidao: VASSOURA.guidao },
  A: { pecas: () => pecasMontada(false), pose: poseMontada(-0.72, 0.36), guidao: MAOS_VOO },
  B: { pecas: pecasCavalinho, pose: poseCavalinho, guidao: MAOS_CAVALINHO },
  C: { pecas: () => pecasMontada(true), pose: poseMontada(0.95, 0.45), guidao: MAOS_VOO },
};

// =================================================================== M5, o fantasminha

function por(pecas: Peca[], nome: string, junta: Junta, forma: Peca['forma'], tamanho: V3, pos: V3, cor: string, extra: Partial<Peca> = {}): void {
  // (as bolinhas da carinha com poucos gomos: são pequenas)
  pecas.push({ nome, junta, apoio: junta === 'cabeca' ? 'cabeca' : 'tronco', forma, tamanho, pos, cor, ...(forma === 'esfera' ? { gomos: 8 } : {}), ...extra });
}

/**
 * A cúpula de pano em volta da cabeça (como a de hoje: um ovo sem o fundo, o alto redondo), com o
 * furo do rosto de beira `beira(th)` (o ângulo da beira a partir do eixo do rosto, em volta dele).
 */
function cupulaDePano(beira: (th: number) => number, R: V3 = [0.55, 0.58, 0.5], oy = 0.3): { pos: number[]; ind: number[]; borda: V3[]; sup: (d: V3) => V3 } {
  const c: V3 = [0, 0.08, -0.02];
  const corte = 0.74;
  const ci = Math.cos(oy);
  const si = Math.sin(oy);
  const dirDe = (rho: number, th: number): V3 => {
    const x = Math.sin(rho) * Math.cos(th);
    const y = Math.sin(rho) * Math.sin(th);
    const z = Math.cos(rho);
    return [x, y * ci - z * si, y * si + z * ci];
  };
  const sup = (d: V3): V3 => {
    let x = c[0] + R[0] * d[0];
    let y = c[1] + R[1] * d[1];
    let z = c[2] + R[2] * d[2];
    if (z > c[2]) z = c[2] + (z - c[2]) * 0.9;
    if (d[1] > 0.5) {
      const s = (d[1] - 0.5) / 0.5;
      y += 0.03 * s * s;
      x -= 0.06 * s * s * s;
      z -= 0.02 * s * s;
    }
    return [x, y, z];
  };
  const NA = 22;
  const NB = 56;
  const pos: number[] = [];
  const ind: number[] = [];
  const baixos: boolean[] = [];
  // (o furo do pescoço: o ponto abaixo do corte vai para a beira dele, que fica redonda e lisa; a
  // de hoje pula os quadradinhos de baixo, e a beira sai em escadinha)
  const noCorte = (d: V3): V3 => {
    if (d[1] >= -corte) return d;
    const h = Math.hypot(d[0], d[2]) || 1;
    const r = Math.sqrt(1 - corte * corte);
    return [(d[0] / h) * r, -corte, (d[2] / h) * r];
  };
  for (let i = 0; i <= NA; i++)
    for (let j = 0; j <= NB; j++) {
      const th = (j / NB) * Math.PI * 2;
      const r0 = beira(th);
      const d = dirDe(r0 + (Math.PI - r0) * (i / NA), th);
      pos.push(...sup(noCorte(d)));
      baixos.push(d[1] < -corte - 0.08);
    }
  const idx = (i: number, j: number) => i * (NB + 1) + j;
  for (let i = 0; i < NA; i++)
    for (let j = 0; j < NB; j++) {
      const q = [idx(i, j), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)];
      if (q.every((v) => baixos[v])) continue;
      ind.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  // a beira do furo do rosto, em ordem, começando logo depois do pescoço (um caminho só)
  const borda: V3[] = [];
  let pula = 0;
  let viu = false;
  for (let j = 0; j < NB; j++) {
    const th = (j / NB) * Math.PI * 2;
    const d = dirDe(beira(th), th);
    if (d[1] >= -corte) {
      if (viu && pula === 0) pula = borda.length;
      borda.push(sup(d));
    } else viu = true;
  }
  return { pos, ind, borda: [...borda.slice(pula), ...borda.slice(0, pula)], sup: (d) => sup(d) };
}

/** Um tubo fino ao longo de um caminho aberto (a barra de pano, macia). */
function cordao(caminho: V3[], raio: number, lados = 5): { pos: number[]; ind: number[] } {
  const pos: number[] = [];
  const ind: number[] = [];
  const n = caminho.length;
  for (let i = 0; i < n; i++) {
    const a = caminho[Math.max(0, i - 1)];
    const b = caminho[Math.min(n - 1, i + 1)];
    const t: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const lt = Math.hypot(...t) || 1;
    const tt: V3 = [t[0] / lt, t[1] / lt, t[2] / lt];
    const ref: V3 = Math.abs(tt[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u0: V3 = [tt[1] * ref[2] - tt[2] * ref[1], tt[2] * ref[0] - tt[0] * ref[2], tt[0] * ref[1] - tt[1] * ref[0]];
    const lu = Math.hypot(...u0) || 1;
    const u: V3 = [u0[0] / lu, u0[1] / lu, u0[2] / lu];
    const v: V3 = [tt[1] * u[2] - tt[2] * u[1], tt[2] * u[0] - tt[0] * u[2], tt[0] * u[1] - tt[1] * u[0]];
    for (let k = 0; k < lados; k++) {
      const ang = (k / lados) * Math.PI * 2;
      const cs = Math.cos(ang) * raio;
      const sn = Math.sin(ang) * raio;
      const p = caminho[i];
      pos.push(p[0] + u[0] * cs + v[0] * sn, p[1] + u[1] * cs + v[1] * sn, p[2] + u[2] * cs + v[2] * sn);
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < lados; k++) {
      const a = i * lados + k;
      const b = i * lados + ((k + 1) % lados);
      const c = (i + 1) * lados + k;
      const d = (i + 1) * lados + ((k + 1) % lados);
      ind.push(a, c, b, b, c, d);
    }
  return { pos, ind };
}

/** A carinha de fantasma (os olhos ovais pretos, o brilho e a boquinha de "oh"), de frente em `z`. */
function carinhaDeFantasma(pecas: Peca[], junta: Junta, c: V3, giro: number, escala: number, prefixo: string): void {
  const rot: V3 = [-giro, 0, 0];
  // (a carinha segue a curva: as peças vão para trás um tico a cada lado)
  // (o plano da carinha deitado para trás em `giro`: o "para cima" dela sobe e recua)
  const ponto = (x: number, y: number, z0 = 0): V3 => {
    // (um tico para fora do pano em toda a carinha, mais longe do meio, onde a curva foge)
    const z = z0 + 0.012 + 0.12 * (x * x + y * y);
    const yy = y * Math.cos(giro) + z * Math.sin(giro);
    const zz = -y * Math.sin(giro) + z * Math.cos(giro);
    return [c[0] + x * escala, c[1] + yy * escala, c[2] + zz * escala - Math.abs(x) * escala * 0.08];
  };
  for (const s of [-1, 1]) {
    por(pecas, `${prefixo}-olho${s}`, junta, 'esfera', [0.052 * escala, 0.078 * escala, 0.025 * escala], ponto(s * 0.1, 0.02), '#2a2240', { rot: [rot[0], s * 0.25, 0], brilho: 0.4 });
    por(pecas, `${prefixo}-brilho${s}`, junta, 'esfera', [0.016 * escala, 0.016 * escala, 0.008 * escala], ponto(s * 0.1 + 0.016, 0.05, 0.02), '#ffffff', { rot: [rot[0], s * 0.25, 0], brilho: 0.2 });
    por(pecas, `${prefixo}-bochecha${s}`, junta, 'esfera', [0.04 * escala, 0.022 * escala, 0.012 * escala], ponto(s * 0.17, -0.06), '#f6b3c8', { rot: [rot[0], s * 0.35, 0], brilho: 0 });
  }
  por(pecas, `${prefixo}-boca`, junta, 'esfera', [0.03 * escala, 0.038 * escala, 0.016 * escala], ponto(0, -0.09), '#5a3a7a', { rot, brilho: 0.2 });
}

/** O lençol de hoje sem o capuz e a beira (o sino, as mãozinhas e o cabelo guardado ficam). */
function lencolSemCapuz(pecas: Peca[], m: MedidasBoneco, cor: string): void {
  lencolDeCapuz(pecas, m, cor);
  for (let i = pecas.length - 1; i >= 0; i--) if (pecas[i].nome === 'lencol-capuz' || pecas[i].nome === 'lencol-beira') pecas.splice(i, 1);
}

/**
 * M5-A: o capuz sem o aro. A beira de cima do furo desce em três ondinhas de pano sobre a testa
 * (lê como pano, e não como a viseira lisa de um capacete), com o cordãozinho macio só nela, e a
 * carinha de fantasma no alto do capuz, que de frente diz "fantasminha" antes do rosto.
 */
function capuzA(pecas: Peca[], m: MedidasBoneco, cor: string): void {
  lencolSemCapuz(pecas, m, cor);
  const ax = 0.66;
  const ay = 0.6;
  const beira = (th: number) => {
    const base = 1 / Math.sqrt((Math.cos(th) / ax) ** 2 + (Math.sin(th) / ay) ** 2);
    // (as ondinhas só em cima: três arcos descendo na testa, as pontas arredondadas)
    const s = Math.sin(th);
    // (embaixo, o furo abre até o pescoço: o queixo fica livre, sem a volta inteira do aro)
    if (s <= 0) return base * (1 - 0.65 * s);
    const onda = 0.5 - 0.5 * Math.cos(6 * th);
    return base * (1 - 0.15 * s * s * (1 - onda));
  };
  const cup = cupulaDePano(beira);
  por(pecas, 'lencol-capuz', 'cabeca', 'malha', [1.1, 1.3, 1], [0, 0, 0], cor, { malha: { pos: cup.pos, ind: cup.ind }, brilho: 0.05 });
  // (a barra macia só onde o pano é de cima: dos lados o pano vira para dentro, sem aro)
  const cima = cup.borda.filter((p) => p[1] > 0.06);
  const barra = cordao(cima, 0.016);
  por(pecas, 'lencol-beira', 'cabeca', 'malha', [1, 1, 0.1], [0, 0, 0], cor, { malha: barra, brilho: 0.05 });
  // a carinha de fantasma no alto do capuz, de frente
  carinhaDeFantasma(pecas, 'cabeca', [0, 0.43, 0.345], 0.62, 1, 'lencol-cara');
}

/**
 * M5-B: a touquinha de pano. O lençol cobre o alto e a nuca, como uma touca de bebê, com a beira em
 * ondinhas na testa e atrás das orelhas (de frente, nada em volta das bochechas e do queixo), e a
 * carinha de fantasma vai no peito do lençol.
 */
function capuzB(pecas: Peca[], m: MedidasBoneco, cor: string): void {
  lencolSemCapuz(pecas, m, cor);
  const beira = (th: number) => {
    // (em cima, a testa um tico coberta; dos lados, a beira passa atrás das orelhas; embaixo, aberto)
    const s = Math.sin(th);
    const base = s > 0 ? 0.72 + 0.8 * (1 - s) : 1.52 - 0.6 * s;
    const onda = 0.045 * Math.cos(8 * th) * Math.max(0, s + 0.3);
    return base + onda;
  };
  const cup = cupulaDePano(beira, [0.56, 0.6, 0.52]);
  por(pecas, 'lencol-capuz', 'cabeca', 'malha', [1.1, 1.3, 1], [0, 0, 0], cor, { malha: { pos: cup.pos, ind: cup.ind }, brilho: 0.05 });
  const barra = cordao(cup.borda, 0.02);
  por(pecas, 'lencol-beira', 'cabeca', 'malha', [1, 1, 0.1], [0, 0, 0], cor, { malha: barra, brilho: 0.05 });
  // a carinha no peito do lençol (na frente do sino, logo abaixo da gola)
  const y = m.troncoH - 0.17;
  carinhaDeFantasma(pecas, 'tronco', [0, y, 0.345], 0.12, 1.15, 'lencol-peito');
}

const DESENHOS_LENCOL: Record<'hoje' | 'A' | 'B', (pecas: Peca[], m: MedidasBoneco, cor: string) => void> = {
  hoje: lencolDeCapuz,
  A: capuzA,
  B: capuzB,
};

// =================================================================== a API

export function prepararEsboco027alt(params: URLSearchParams): void {
  const versoes: Record<PecaAlt, VersaoAlt> = { morcego: 'hoje', vassoura: 'hoje', fantasminha: 'hoje' };
  let original: VertexData | null = null;
  let malhaMorcego: Mesh | null = null;
  const acharMorcego = (): Mesh | null => {
    if (malhaMorcego && !malhaMorcego.isDisposed()) return malhaMorcego;
    // (há mais de uma cena: a do mundo, a do mapinha e a dos retratos; o carrossel é da do mundo)
    let m: Mesh | null = null;
    for (const motor of EngineStore.Instances)
      for (const scene of motor.scenes) m ??= (scene.getMeshByName('baile-carrossel-morcego') as Mesh | null) ?? null;
    if (m && m !== malhaMorcego) {
      malhaMorcego = m;
      original = VertexData.ExtractFromMesh(m, true, true);
    }
    return malhaMorcego;
  };
  const kitMorcego = (v: VersaoAlt): VertexData | null => {
    const f = DESENHOS_MORCEGO[v];
    if (!f) return null;
    const k = new Kit();
    f(k);
    return k.p.juntar();
  };
  const aplicarMorcego = (): boolean => {
    const m = acharMorcego();
    if (!m || !original) return false;
    const vd = kitMorcego(versoes.morcego) ?? original;
    vd.applyToMesh(m, true);
    m.refreshBoundingInfo();
    return true;
  };
  const usar = (p: PecaAlt, v: VersaoAlt) => {
    if (!VERSOES[p].includes(v)) return;
    versoes[p] = v;
    if (p === 'morcego') aplicarMorcego();
    if (p === 'vassoura') Object.assign(DESENHO_VASSOURA, DESENHOS_VASSOURA[v as 'hoje']);
    if (p === 'fantasminha') DESENHO_LENCOL.capuz = DESENHOS_LENCOL[v as 'hoje'];
  };
  for (const p of Object.keys(VERSOES) as PecaAlt[]) {
    const v = params.get(p) as VersaoAlt | null;
    if (v) usar(p, v);
  }
  // o carrossel aparece quando o chão dele fica desenhado: troca assim que existir
  if (versoes.morcego !== 'hoje') {
    const espera = setInterval(() => {
      if (aplicarMorcego()) clearInterval(espera);
    }, 500);
  }
  window.__alt027 = {
    versoes,
    usar,
    triangulos() {
      const out: Record<'morcego', Partial<Record<VersaoAlt, number>>> = { morcego: {} };
      for (const v of VERSOES.morcego) {
        const vd = v === 'hoje' ? (acharMorcego(), original) : kitMorcego(v);
        if (vd) out.morcego[v] = vd.indices!.length / 3;
      }
      return out;
    },
  };
}
