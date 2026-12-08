/**
 * O carrossel de morcegos e o balanço de teia na tela (spec 027, parte 3, T35). A conta de onde
 * está cada lugar é de `src/jogo/brinquedosBaile.ts`, no relógio do núcleo: todo mundo vê o
 * morceguinho e o balanço no mesmo lugar, e quem está sentado vai junto (`passeios.ts`).
 *
 * - **O carrossel de morcegos:** a plataforma roxa redonda com as luzinhas na beira, o mastro de
 *   listras com a abobrinha no alto, o toldo de gomos roxos e laranja com o babado e as lâmpadas,
 *   e oito morceguinhos de montar (lilás de barriga creme, asa aberta e redonda de borda clara,
 *   orelhinhas rosadas e sorriso), cada um no seu varão dourado, subindo e descendo, com o
 *   guidão dourado onde a criança montada segura.
 * - **O balanço de teia:** o pórtico de tábua em A, com a viga pintada e as lanterninhas nas
 *   pontas, o balanço redondo de corda trançada (a teia creme sobre o fundo roxo, sem aranha),
 *   indo e vindo devagar, e as cordas creme: duas para cada criança segurar, até o aro de corda
 *   acima das cabeças, pendurado nos ganchos da viga (`CORDAS_BALANCO`).
 *
 * Um número fixo de malhas, criadas no começo; só com o chão de baixo deles desenhado.
 */
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateCylinderVertexData } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { criarPlasticos } from '../formas';
import { criarPaletaLuz } from '../vila/luzes';
import { COR, Kit } from './trem';
import type { PlanoBaile } from '../../world/noiteFantasias';
import {
  LUGARES_BALANCO,
  MORCEGOS_CARROSSEL,
  NA_BEIRADA,
  PE_DO_PORTICO,
  PLATAFORMA_CARROSSEL,
  TOLDO_CARROSSEL,
  anguloDoBalanco,
  anguloDoMorcego,
  lugarNoCarrossel,
  vaiEVem,
} from '../../jogo/brinquedosBaile';

type V3 = [number, number, number];

export interface OpcoesBrinquedosNaTela {
  /** A malha do chunk está desenhada? */
  temMalha(cx: number, cz: number): boolean;
  /** A malha brilha no glow (as lâmpadas do toldo, as lanterninhas do pórtico). */
  brilha?(m: Mesh): void;
  /** A malha não brilha mas tapa o brilho do que fica atrás. */
  tapaOGlow?(m: Mesh): void;
}

export interface QuadroBrinquedos {
  /** O relógio do núcleo agora (null: sem quadro da festa ainda; parados no começo). */
  tNucleo: number | null;
  /** 0 de dia, 1 de noite. */
  noite: number;
}

export interface EstadoBrinquedos {
  carrossel: { visivel: boolean; giro: number; morcegos: V3[] };
  balanco: { visivel: boolean; angulo: number; assento: V3; lugares: V3[] };
  malhas: number;
}

export interface BrinquedosNaTela {
  quadro(q: QuadroBrinquedos): void;
  /** Testes, fotos e o toque: o que está desenhado e onde (no mundo). */
  estado(): EstadoBrinquedos;
  descartar(): void;
}

/** Uma haste (cilindro) de `a` até `b`, no kit. */
function haste(k: Kit, a: V3, b: V3, r: number, cor: string, lados = 8): void {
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

/**
 * O morceguinho de montar (o desenho do morceguinho da festa, crescido para a criança montar): a
 * origem é a sela (os pés de quem monta), a frente é +z. O varão passa na cabeça dele, na frente
 * da sela, longe na frente de quem monta: a aba mais larga do catálogo (o chapéu caipira, com a
 * cabeça balançando) só fica livre dele a partir de 0,89 (revisão de 8 dez: a 0,48, o varão
 * atravessava os chapéus de aba, o capacete de astronauta e, na reverência, a cabeça).
 */
export const VARAO_MORCEGO = 0.94;
/**
 * A cabeça do morceguinho (o meio da bola): baixa, na altura do corpo, com o varão um pouco atrás
 * do meio dela, por baixo e na frente da barra da saia de princesa e do lençol do fantasminha
 * (sentada, o pano fica justo: `PANO_SENTADO`, de `passeios.ts`). `varaoCarrossel.test.ts` mede.
 */
export const CABECA_MORCEGO = { y: -0.24, z: 0.98 } as const;
/** O pescoço que liga a cabeça ao corpo (o meio e os raios), por baixo dos pés de quem monta. */
export const PESCOCO_MORCEGO = { c: [0, -0.27, 0.65], r: [0.14, 0.12, 0.2] } as const;
/**
 * O guidão dourado do morceguinho (acerto do dono: montada, a criança segura com as duas mãos):
 * uma barra de lado a lado na frente do peito, abaixo do queixo, presa no varão por uma haste
 * reta que vem dele para trás, com os pegadores nas pontas. O braço do boneco (0,31) não chega no
 * varão, que passa longe na frente; a barra fica onde as mãos chegam. Ela é do morceguinho: sobe
 * e desce com ele, correndo no varão. `y` e `z` são o meio da barra (do espaço do morceguinho),
 * `meia` a meia largura e `pegador` onde o pegador começa (para o lado).
 */
export const GUIDAO_MORCEGO = { y: 0.38, z: 0.3, meia: 0.34, pegador: 0.22 } as const;
/**
 * As cordas do balanço de teia. Portão visual da parte 3 (decisão do orquestrador, 8 dez): as
 * cordas passam por fora de tudo, e as mãos seguram a beirada da teia (`BEIRADA_BALANCO`). São três,
 * uma entre cada dois lugares (a 60 graus de cada criança, nunca na frente do peito, do braço, da
 * aba nem do capacete), retas da beirada de corda grossa (`pe`, do raio do balanço) até o aro de
 * corda acima das cabeças (`topo`, do raio do balanço), abrindo para fora subindo; o aro se
 * pendura nos dois ganchos da viga. Quem senta inclina junto com o balanço (`passeios.ts`), então
 * a corda fica sempre no mesmo lugar em volta dela. `aro` é a altura do aro acima do assento, logo
 * abaixo da viga (a cabeça vai até 1,47 parada e o chapéu de bruxa até uns 2,2); `raio`, a
 * grossura da corda. A medida contra o catálogo: `tests/render/cordasBalanco.test.ts` (nenhuma
 * peça encosta). (Portão visual da parte 3: a 2,35, no alto do vaivém a beira do aro subia até a
 * altura da viga e parecia entrar nela; a 2,05 ela fica abaixo da viga no balanço inteiro.)
 */
export const CORDAS_BALANCO = { pe: 0.95, topo: 1.24, aro: 2.05, raio: 0.035 } as const;
/** O chão da plataforma do carrossel (o lilás clarinho do barbante da festa). */
export const CHAO_CARROSSEL = '#e4d8ee';
/** O assento: onde as cordas do balanço começam, acima do fundo (no espaço do lugar). */
export const PE_DA_CORDA = 0.04;
/**
 * As três cordas do balanço, no espaço do pêndulo (o pivô na viga): do pé, na beirada, ao alto,
 * no aro. A corda `k` fica entre o lugar `k` e o `k + 1`.
 */
export function cordasDoBalanco(b: { raio: number; corda: number }): [V3, V3][] {
  const c = CORDAS_BALANCO;
  const yA = -b.corda;
  const out: [V3, V3][] = [];
  for (let k = 0; k < LUGARES_BALANCO; k++) {
    const a = ((k + 0.5) * Math.PI * 2) / LUGARES_BALANCO;
    const em = (r: number, y: number): V3 => [Math.sin(a) * r * b.raio, y, Math.cos(a) * r * b.raio];
    out.push([em(c.pe, yA + PE_DA_CORDA), em(c.topo, yA + c.aro)]);
  }
  return out;
}
/**
 * A beirada de corda grossa da teia (portão visual da parte 3): o raio do meio dela (do raio do
 * balanço), a grossura e a altura do meio (do assento). Quem senta fica a `NA_BEIRADA` do meio,
 * olhando para fora: do lado do quadril, a beirada passa um pouco à frente.
 */
export const BEIRADA_BALANCO = { raio: 0.97, grossura: 0.075, y: -0.02 } as const;
/**
 * Um ponto do alto da beirada do balanço no espaço de quem senta (os pés no lugar, olhando para
 * +z), a `x` para o lado.
 */
export function naBeiradaDoBalanco(b: { raio: number }, x: number): V3 {
  const R = BEIRADA_BALANCO.raio * b.raio;
  return [x, BEIRADA_BALANCO.y + BEIRADA_BALANCO.grossura * 0.6, Math.sqrt(Math.max(0, R * R - x * x)) - b.raio * NA_BEIRADA];
}
/**
 * As alças da beirada, onde as mãos seguram (portão visual da parte 3): sentada, o ombro fica a
 * uns 0,49 do assento e o braço tem 0,27, então a mão não chega na beirada, que fica no assento.
 * Por isso cada lugar tem duas alças de corda, uma do lado de cada quadril, amarradas na beirada
 * (`de` e `ate`, para o lado) e levantando até a altura da mão (`alto`), com o alto um pouco para
 * dentro, para perto dela (`dentro`, para o lado, e `frente`, para a frente, de cada ponta do alto).
 */
export const ALCA_BALANCO = { de: 0.46, ate: 0.74, alto: 0.34, dentro: [0.53, 0.63], frente: [0.12, 0.06] } as const;
/**
 * A alça do lado `s` (-1 a esquerda de quem senta, +1 a direita) no espaço de quem senta: o pé de
 * trás, as duas pontas do alto (onde a mão fecha) e o pé da frente.
 */
export function alcaDoBalanco(b: { raio: number }, s: number): [V3, V3, V3, V3] {
  const a = ALCA_BALANCO;
  return [
    naBeiradaDoBalanco(b, s * a.de),
    [s * a.dentro[0], a.alto, a.frente[0]],
    [s * a.dentro[1], a.alto, a.frente[1]],
    naBeiradaDoBalanco(b, s * a.ate),
  ];
}
/**
 * O aro do balanço, no espaço do pêndulo (o pivô na viga): a altura `y`, o raio `r` (passa pelo
 * alto das cordas) e as quatro alças que o penduram nos dois ganchos da viga (`gancho`, o x de
 * cada um). As alças saem do aro perto da viga, a `ALCA_ARO` dela para cada lado, longe dos três
 * lugares: no meio do balanço elas passavam por cima da cabeça de quem senta atrás, e o chapéu de
 * bruxa alto, no pulo-estrela, chegava nelas.
 */
export function aroDoBalanco(b: { raio: number; corda: number }): { y: number; r: number; gancho: number; alcas: [V3, V3][] } {
  const y = -b.corda + CORDAS_BALANCO.aro;
  const r = b.raio * CORDAS_BALANCO.topo;
  const gancho = r * Math.cos(ALCA_ARO);
  const alcas: [V3, V3][] = [];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      alcas.push([
        [sx * gancho, -0.1, 0],
        [sx * gancho, y, sz * r * Math.sin(ALCA_ARO)],
      ]);
  return { y, r, gancho, alcas };
}
/** O ângulo (rad) de cada alça do aro do balanço, contado da viga. */
export const ALCA_ARO = 0.35;
function morcegoDeMontar(k: Kit): void {
  const corpo = '#9b80d6';
  const asa = '#8a6dc9';
  const borda = '#ece2ff';
  const osso = '#6b52a8';
  // (oito morceguinhos na mesma vista: as formas pequenas e as achatadas levam poucos gomos, para
  // o carrossel caber no orçamento de triângulos; a cabeça, de frente para quem olha, leva todos)
  // o corpo gordinho (deitado, de comprido) e a barriga creme por baixo
  k.bola(0.3, [0, -0.2, 0.06], corpo, [0.85, 0.72, 1.35], undefined, 8);
  k.bola(0.24, [0, -0.3, 0.12], COR_CREME, [0.8, 0.55, 1.2], undefined, 7);
  // a sela laranja de beirada creme
  k.caixa([0.36, 0.06, 0.4], [0, 0.0, -0.04], COR.laranja, 0.03);
  k.caixa([0.4, 0.035, 0.44], [0, -0.03, -0.04], COR_CREME, 0.015);
  // os pezinhos encolhidos e o rabinho
  for (const s of [-1, 1]) k.bola(0.06, [s * 0.1, -0.44, -0.12], osso, [1, 0.7, 1.3], undefined, 4);
  k.bola(0.07, [0, -0.18, -0.42], corpo, [1, 0.8, 1.2], undefined, 4);
  // a cabeça (lá na frente, no varão), o pescoço que liga ela ao corpo, a carinha e as
  // orelhinhas de ponta redonda com o rosado por dentro
  const cz = CABECA_MORCEGO.z;
  const cy = CABECA_MORCEGO.y;
  k.bola(0.25, [0, cy, cz], corpo, [1.12, 1, 1]);
  k.bola(0.2, [PESCOCO_MORCEGO.c[0], PESCOCO_MORCEGO.c[1], PESCOCO_MORCEGO.c[2]], corpo, [PESCOCO_MORCEGO.r[0] / 0.2, PESCOCO_MORCEGO.r[1] / 0.2, PESCOCO_MORCEGO.r[2] / 0.2], undefined, 8);
  for (const s of [-1, 1]) {
    k.caixa([0.2, 0.2, 0.08], [s * 0.16, cy + 0.2, cz - 0.02], corpo, 0.03, [0, 0, Math.PI / 4 - s * 0.2]);
    k.caixa([0.1, 0.1, 0.045], [s * 0.16, cy + 0.22, cz + 0.03], '#ffb3c1', 0.02, [0, 0, Math.PI / 4 - s * 0.2]);
    // os olhinhos claros (o disco creme atrás da bolinha escura, com o brilhinho)
    k.bola(0.085, [s * 0.1, cy + 0.03, cz + 0.2], COR_CREME, [1, 1.05, 0.4]);
    k.bola(0.05, [s * 0.1, cy + 0.03, cz + 0.235], '#2a1f3d', [1, 1.1, 0.5]);
    k.bola(0.017, [s * 0.1 + 0.018, cy + 0.06, cz + 0.262], '#ffffff', [1, 1, 0.5], undefined, 3);
    k.bola(0.045, [s * 0.17, cy - 0.07, cz + 0.18], '#ffb0c4', [1.3, 0.75, 0.35], [0, s * 0.5, 0], 4);
  }
  for (let i = 0; i <= 4; i++) {
    const u = -1 + i / 2;
    k.bola(0.018, [u * 0.06, cy - 0.08 - 0.025 * (1 - u * u), cz + 0.235], '#4a2a5a', [1.3, 1, 0.5], undefined, 3);
  }
  // as asas abertas e redondas (a borda clara que sobra em volta), levantadas para trás de quem
  // monta: as pernas dela ficam por baixo delas
  for (const s of [-1, 1]) {
    const rot: V3 = [0.12, 0, s * 0.42];
    k.bola(0.5, [s * 0.62, 0.05, -0.02], borda, [1.04, 0.1, 0.7], rot, 6);
    k.bola(0.46, [s * 0.6, 0.075, -0.0], asa, [1, 0.11, 0.64], rot, 6);
    // o bracinho por cima da asa, da costa até a ponta
    k.caixa([0.84, 0.05, 0.05], [s * 0.6, 0.14, 0.24], osso, 0.02, [0, s * 0.25, s * 0.42]);
  }
  // o guidão dourado: a haste do varão até a barra, para trás e reta (a argolinha corre no
  // varão, acima da cabeça), a barra e os pegadores laranja nas pontas, com a bolinha de cada ponta
  const g = GUIDAO_MORCEGO;
  haste(k, [0, g.y, g.z], [0, g.y, VARAO_MORCEGO], 0.026, COR.ouro, 6);
  k.bola(0.065, [0, g.y, VARAO_MORCEGO], COR.ouro, [1, 0.8, 1], undefined, 6);
  haste(k, [-g.meia, g.y, g.z], [g.meia, g.y, g.z], 0.026, COR.ouro, 6);
  for (const s of [-1, 1]) {
    haste(k, [s * g.pegador, g.y, g.z], [s * (g.meia - 0.01), g.y, g.z], 0.04, COR.laranja, 8);
    k.bola(0.048, [s * g.meia, g.y, g.z], COR.ouro, [1, 1, 1], undefined, 5);
  }
}
const COR_CREME = COR.creme;
/**
 * Quanto o balanço de teia escurece de noite (as outras peças escurecem 0,38): as duas
 * lanterninhas da viga alumiam ele, e a teia e as cordas creme não ficam cinza (portão visual da
 * parte 3).
 */
export const LUZ_NO_BALANCO = 0.12;

export function criarBrinquedosNaTela(scene: Scene, plano: PlanoBaile, opcoes: OpcoesBrinquedosNaTela): BrinquedosNaTela {
  const { carrossel: c, balanco: b } = plano.passeios;
  const pl = criarPlasticos(scene, 'baile-brinquedos');
  const matCorpo = pl.corVertice(0.3) ?? pl.cor('#ffffff', 0.3);
  /** O balanço e as cordas, alumiados pelas lanterninhas da viga (escurecem menos de noite). */
  const plNinho = criarPlasticos(scene, 'baile-balanco-ninho');
  const paleta = criarPaletaLuz(scene, 'baile-brinquedos-luz');
  const todas: Mesh[] = [];
  const corpo = (k: Kit, nome: string, pai: TransformNode): Mesh => {
    const m = new Mesh(nome, scene);
    k.p.juntar().applyToMesh(m);
    m.material = matCorpo;
    m.isPickable = false;
    m.receiveShadows = true;
    m.parent = pai;
    opcoes.tapaOGlow?.(m);
    todas.push(m);
    return m;
  };
  const luzes = (k: Kit, nome: string, pai: TransformNode): Mesh => {
    const m = new Mesh(nome, scene);
    const vd = k.p.juntar();
    paleta.aplicar(vd);
    vd.applyToMesh(m);
    m.material = paleta.material;
    m.isPickable = false;
    m.parent = pai;
    opcoes.brilha?.(m);
    todas.push(m);
    return m;
  };

  // ================================================================ o carrossel de morcegos
  const raizCarrossel = new TransformNode('baile-carrossel', scene);
  raizCarrossel.position.set(c.x, c.y, c.z);
  /** O que gira: a plataforma, o mastro, o toldo, os varões e os morceguinhos. */
  const roda = new TransformNode('baile-carrossel-roda', scene);
  roda.parent = raizCarrossel;
  const morcegos: TransformNode[] = [];
  const selas: TransformNode[] = [];
  {
    const k = new Kit();
    const luz = new Kit();
    const P = PLATAFORMA_CARROSSEL;
    const R = c.beira;
    // o pé (parado, mas junto: a roda inteira gira sobre ele) e a plataforma roxa com a faixa
    // laranja e as luzinhas na beira
    k.cil(P * 0.55, R - 0.12, R - 0.08, [0, P * 0.27, 0], COR.roxoEscuro, undefined, 28);
    k.cil(P * 0.45, R, R, [0, P * 0.775, 0], COR.roxo, undefined, 28);
    k.anel(2 * R, 0.07, [0, P - 0.02, 0], COR.laranja);
    // (portão visual da parte 3: o chão da plataforma no lilás clarinho do barbante da festa, e não
    // no roxo: de noite os morceguinhos lilás sumiam nele)
    k.cil(0.03, R - 0.12, R - 0.12, [0, P + 0.01, 0], CHAO_CARROSSEL, undefined, 28);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      // (as luzinhas e as bolinhas são pequenas: poucos gomos, para caber no orçamento de triângulos)
      luz.bola(0.05, [Math.sin(a) * (R + 0.01), P * 0.62, Math.cos(a) * (R + 0.01)], '#ffcf4a', undefined, undefined, 4);
      // as bolinhas laranja no chão da plataforma, em roda
      if (i % 2 === 0) k.bola(0.06, [Math.sin(a) * (R - 0.45), P + 0.02, Math.cos(a) * (R - 0.45)], COR.laranja, [1, 0.25, 1], undefined, 4);
    }
    // o mastro do meio de listras roxas e laranja, até o toldo
    const yT = TOLDO_CARROSSEL - 0.6;
    const listras = 6;
    for (let i = 0; i < listras; i++) {
      const h = (yT - P) / listras;
      k.cil(h, 0.3, 0.3, [0, P + h * (i + 0.5), 0], i % 2 ? COR.laranja : COR.roxo, undefined, 16);
    }
    k.cil(0.12, 0.42, 0.42, [0, P + 0.06, 0], COR.creme, undefined, 16);
    // o toldo: oito gomos roxos e laranja num cone baixo, o babado e as lâmpadas da beira
    const RT = R + 0.15;
    const hT = TOLDO_CARROSSEL - yT;
    for (let i = 0; i < 8; i++) {
      const vd = CreateCylinderVertexData({ height: hT, diameterTop: 0, diameterBottom: 2 * RT, tessellation: 4, arc: 1 / 8 });
      k.dados(vd, Matrix.RotationY((i * Math.PI * 2) / 8).multiply(Matrix.Translation(0, yT + hT / 2, 0)), i % 2 ? COR.laranja : COR.roxo);
    }
    k.cil(0.08, RT, RT, [0, yT - 0.02, 0], COR.roxoEscuro, undefined, 28);
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * Math.PI * 2;
      k.bola(0.24, [Math.sin(a) * RT, yT - 0.1, Math.cos(a) * RT], i % 2 ? COR.creme : COR.laranja, [1, 0.75, 0.3], [0, a, 0], 6);
      const a2 = (i / 16) * Math.PI * 2;
      luz.bola(0.06, [Math.sin(a2) * (RT + 0.02), yT - 0.05, Math.cos(a2) * (RT + 0.02)], '#ffcf4a', undefined, undefined, 4);
    }
    // no alto, a abobrinha com o cabinho e a bolinha dourada
    k.bola(0.3, [0, TOLDO_CARROSSEL + 0.12, 0], COR.laranja, [1, 0.78, 1]);
    k.cil(0.16, 0.05, 0.04, [0, TOLDO_CARROSSEL + 0.42, 0], COR.musgo);
    k.bola(0.07, [0, TOLDO_CARROSSEL + 0.52, 0], COR.ouro);
    // os varões dourados (um por morceguinho, no pescoço dele) e a bolinha em cada ponta
    for (let i = 0; i < MORCEGOS_CARROSSEL; i++) {
      const a = (i * Math.PI * 2) / MORCEGOS_CARROSSEL;
      const x = Math.sin(a) * c.raio + Math.cos(a) * VARAO_MORCEGO;
      const z = Math.cos(a) * c.raio - Math.sin(a) * VARAO_MORCEGO;
      haste(k, [x, P, z], [x, yT - 0.06, z], 0.045, COR.ouro);
      k.bola(0.07, [x, yT - 0.06, z], COR.ouro);
      k.bola(0.07, [x, P + 0.03, z], COR.ouro);
    }
    corpo(k, 'baile-carrossel-corpo', roda);
    luzes(luz, 'baile-carrossel-luz', roda);
    // os morceguinhos (uma malha só para o desenho de todos: cada um é uma instância dela)
    const km = new Kit();
    morcegoDeMontar(km);
    const base = corpo(km, 'baile-carrossel-morcego', roda);
    base.isVisible = false;
    for (let i = 0; i < MORCEGOS_CARROSSEL; i++) {
      const a = (i * Math.PI * 2) / MORCEGOS_CARROSSEL;
      const no = new TransformNode(`baile-carrossel-morcego${i}`, scene);
      no.parent = roda;
      no.position.set(Math.sin(a) * c.raio, 0, Math.cos(a) * c.raio);
      no.rotation.y = a + Math.PI / 2;
      const m = base.createInstance(`baile-carrossel-morcego${i}-m`);
      m.parent = no;
      m.isPickable = false;
      const sela = new TransformNode(`baile-carrossel-sela${i}`, scene);
      sela.parent = no;
      morcegos.push(no);
      selas.push(sela);
    }
  }

  // ================================================================ o balanço de teia
  const raizBalanco = new TransformNode('baile-balanco', scene);
  raizBalanco.position.set(b.x, b.y, b.z);
  /** O que balança: as cordas e o balanço, girando em volta da viga. */
  const pendulo = new TransformNode('baile-balanco-pendulo', scene);
  pendulo.parent = raizBalanco;
  pendulo.position.set(0, b.alto, 0);
  const assento = new TransformNode('baile-balanco-assento', scene);
  assento.parent = pendulo;
  assento.position.set(0, -b.corda, 0);
  const lugaresBalanco: TransformNode[] = [];
  for (let i = 0; i < LUGARES_BALANCO; i++) {
    const a = (i * Math.PI * 2) / LUGARES_BALANCO;
    const no = new TransformNode(`baile-balanco-lugar${i}`, scene);
    no.parent = assento;
    no.position.set(Math.sin(a) * b.raio * NA_BEIRADA, 0, Math.cos(a) * b.raio * NA_BEIRADA);
    lugaresBalanco.push(no);
  }
  {
    const k = new Kit();
    const luz = new Kit();
    const madeira = COR.madeira;
    const escura = COR.madeiraEscura;
    const pe = vaiEVem(b) + b.raio * 0.4;
    const xv = b.meiaViga + 0.15;
    // os dois pés em A, com a travessa, e as sapatas de pedra
    for (const s of [-1, 1]) {
      const x = s * xv;
      for (const lado of [-1, 1]) {
        haste(k, [x, 0, lado * pe], [x, b.alto - 0.05, lado * 0.06], 0.09, madeira, 6);
        k.caixa([0.3, 0.1, 0.3], [x, 0.05, lado * pe], COR.roxoEscuro, 0.03);
      }
      const yTr = 1.05;
      const zTr = pe * (1 - yTr / b.alto);
      k.caixa([0.12, 0.12, 2 * zTr + 0.1], [x, yTr, 0], escura, 0.03);
    }
    // a viga de tábua, pintada de roxo nas pontas, com as bolinhas laranja e as lanterninhas
    k.caixa([2 * xv + 0.4, 0.24, 0.26], [0, b.alto + 0.04, 0], madeira, 0.05);
    for (const s of [-1, 1]) {
      k.caixa([0.34, 0.26, 0.28], [s * (xv - 0.05), b.alto + 0.04, 0], COR.roxo, 0.05);
      k.bola(0.13, [s * (xv + 0.28), b.alto + 0.04, 0], COR.laranja, [1, 1, 1]);
      k.cil(0.08, 0.03, 0.03, [s * (xv + 0.28), b.alto + 0.19, 0], COR.musgo);
      // a lanterninha pendurada (a gaiolinha escura e a luz morna)
      haste(k, [s * (xv - 0.3), b.alto - 0.08, 0.2], [s * (xv - 0.3), b.alto - 0.3, 0.2], 0.015, escura, 4);
      k.caixa([0.16, 0.04, 0.16], [s * (xv - 0.3), b.alto - 0.32, 0.2], COR.roxoEscuro, 0.015);
      k.caixa([0.16, 0.04, 0.16], [s * (xv - 0.3), b.alto - 0.56, 0.2], COR.roxoEscuro, 0.015);
      luz.bola(0.085, [s * (xv - 0.3), b.alto - 0.44, 0.2], '#ffcf4a', [1, 1.3, 1]);
    }
    // os ganchos das cordas
    for (const s of [-1, 1]) k.anel(0.12, 0.03, [s * aroDoBalanco(b).gancho, b.alto - 0.1, 0], '#3e3a48', [Math.PI / 2, 0, 0]);
    corpo(k, 'baile-balanco-portico', raizBalanco);
    luzes(luz, 'baile-balanco-luz', raizBalanco);
  }
  {
    // as cordas e o balanço (no referencial da viga: o assento a `corda` para baixo). Portão
    // visual da parte 3: três cordas, uma entre cada dois lugares, retas da beirada até o aro
    // acima das cabeças, abrindo para fora subindo, e o aro pendurado nos dois ganchos da viga por
    // quatro cordas
    const k = new Kit();
    const corda = '#efe3c8';
    const yA = -b.corda;
    const r = b.raio;
    const cb = CORDAS_BALANCO;
    const yAro = yA + cb.aro;
    const aro = aroDoBalanco(b);
    for (const [pe, alto] of cordasDoBalanco(b)) {
      haste(k, pe, alto, cb.raio, corda, 6);
      k.bola(0.06, pe, corda, [1, 1, 1], undefined, 5);
      k.bola(0.055, alto, corda, [1, 1, 1], undefined, 5);
    }
    k.anel(2 * aro.r, 0.07, [0, yAro, 0], corda);
    for (const [g, ponta] of aro.alcas) haste(k, g, ponta, cb.raio, corda, 6);
    // as duas alças de cada lugar, amarradas na beirada (as mãos seguram nelas)
    for (let i = 0; i < LUGARES_BALANCO; i++) {
      const a = (i * Math.PI * 2) / LUGARES_BALANCO;
      const rs = r * NA_BEIRADA;
      const doLugar = (p: V3): V3 => [
        rs * Math.sin(a) + p[0] * Math.cos(a) + p[2] * Math.sin(a),
        yA + p[1],
        rs * Math.cos(a) - p[0] * Math.sin(a) + p[2] * Math.cos(a),
      ];
      for (const s of [-1, 1]) {
        const q = alcaDoBalanco(b, s).map(doLugar);
        for (let j = 0; j < 3; j++) haste(k, q[j], q[j + 1], cb.raio, corda, 6);
        k.bola(0.04, q[1], corda, [1, 1, 1], undefined, 5);
        k.bola(0.04, q[2], corda, [1, 1, 1], undefined, 5);
      }
    }
    // o fundo roxo, a beirada de corda grossa e a teia creme em cima (oito raios e duas voltas)
    const bb = BEIRADA_BALANCO;
    k.cil(0.1, r, r - 0.04, [0, yA - 0.055, 0], COR.roxoEscuro, undefined, 24);
    k.anel(2 * bb.raio * r, 2 * bb.grossura, [0, yA + bb.y, 0], corda);
    for (let i = 0; i < 4; i++) k.caixa([0.045, 0.03, 2 * r - 0.12], [0, yA + 0.005, 0], corda, 0.012, [0, (i * Math.PI) / 4, 0]);
    k.anel(1.3 * r, 0.04, [0, yA + 0.01, 0], corda);
    k.anel(0.66 * r, 0.04, [0, yA + 0.01, 0], corda);
    k.bola(0.07, [0, yA + 0.01, 0], corda, [1, 0.5, 1]);
    // (portão visual da parte 3: de noite, com a luz das peças, a teia e as cordas creme ficavam
    // cinza. As duas lanterninhas da viga alumiam o balanço: ele escurece menos que o resto, num
    // material só dele, na mesma malha, sem desenho a mais)
    corpo(k, 'baile-balanco-ninho', pendulo).material = plNinho.corVertice(0.3) ?? matCorpo;
  }

  // ---------------------------------------------------------------- só com o chão desenhado
  const pedacosDe = (x0: number, z0: number, x1: number, z1: number): [number, number][] => {
    const out: [number, number][] = [];
    for (let a = Math.floor(x0 / 16); a <= Math.floor(x1 / 16); a++)
      for (let q = Math.floor(z0 / 16); q <= Math.floor(z1 / 16); q++) out.push([a, q]);
    return out;
  };
  const pedacosCarrossel = pedacosDe(c.x - c.beira, c.z - c.beira, c.x + c.beira, c.z + c.beira);
  const fz = vaiEVem(b) + b.raio;
  const xp = b.meiaViga + PE_DO_PORTICO;
  const pedacosBalanco = pedacosDe(b.x - xp, b.z - fz, b.x + xp, b.z + fz);
  let verCarrossel = false;
  let verBalanco = false;
  raizCarrossel.setEnabled(false);
  raizBalanco.setEnabled(false);
  let luzAtual = -1;
  let giro = 0;
  let angulo = 0;

  const mundo = (n: TransformNode): V3 => {
    n.computeWorldMatrix(true);
    const p = n.getAbsolutePosition();
    return [p.x, p.y, p.z];
  };

  return {
    quadro({ tNucleo, noite }) {
      const vc = pedacosCarrossel.every(([a, q]) => opcoes.temMalha(a, q));
      if (vc !== verCarrossel) raizCarrossel.setEnabled((verCarrossel = vc));
      const vb = pedacosBalanco.every(([a, q]) => opcoes.temMalha(a, q));
      if (vb !== verBalanco) raizBalanco.setEnabled((verBalanco = vb));
      if (!vc && !vb) return;
      const luzPecas = 1 - 0.38 * noite;
      if (Math.abs(luzPecas - luzAtual) > 0.01) {
        luzAtual = luzPecas;
        pl.definirLuz(luzPecas);
        plNinho.definirLuz(1 - LUZ_NO_BALANCO * noite);
      }
      const tn = tNucleo ?? 0;
      // a roda gira pelo relógio do mundo; cada morceguinho sobe e desce no varão dele (a mesma
      // conta do lugar de quem monta)
      giro = anguloDoMorcego(0, tn);
      roda.rotation.y = giro;
      for (let i = 0; i < MORCEGOS_CARROSSEL; i++) morcegos[i].position.y = lugarNoCarrossel(c, i, tn).y - c.y;
      angulo = anguloDoBalanco(tn);
      pendulo.rotation.x = angulo;
    },
    estado() {
      return {
        carrossel: { visivel: verCarrossel, giro, morcegos: selas.map(mundo) },
        balanco: { visivel: verBalanco, angulo, assento: mundo(assento), lugares: lugaresBalanco.map(mundo) },
        malhas: todas.length,
      };
    },
    descartar() {
      for (const m of todas) m.dispose();
      raizCarrossel.dispose();
      raizBalanco.dispose();
      paleta.descartar();
      pl.descartar();
      plNinho.descartar();
    },
  };
}
