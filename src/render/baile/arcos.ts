/**
 * Os três arcos de lanternas da n9 na tela (spec 027, parte 3, T36). Onde ficam e o que segura o
 * boneco são de `src/jogo/arcosBaile.ts` (os mesmos postes e a mesma trave do núcleo); aceso ou
 * não, é do mundo (a vista `ar` da festa).
 *
 * Cada arco: dois postes de ferro roxo com as faixas laranja, a trave roxo-escura com o friso
 * laranja, uma abobrinha no meio de cima, uma lanterninha em cima de cada poste e cinco penduradas
 * debaixo da trave, da família das lanternas do bosque (a caixinha de ferro e o vidro). Apagado, o
 * vidro lilás claro com a velinha apagada; aceso (de dia e de noite), a luz morna de vela, que brilha. Quando
 * alguém passa de vassoura por um arco já aceso, ou acende ele, as lanterninhas pulsam (o vidro
 * cresce e volta, três vezes).
 *
 * Um número fixo de malhas, criadas no começo; cada arco só com o chão de baixo dele desenhado.
 */
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { criarPlasticos } from '../formas';
import { criarPaletaLuz } from '../vila/luzes';
import { COR, Kit } from './trem';
import type { PlanoBaile } from '../../world/noiteFantasias';
import { ALTO_ARCO_BAILE, GROSSURA_TRAVE, postesDoArco } from '../../jogo/arcosBaile';

type V3 = [number, number, number];

export interface OpcoesArcosNaTela {
  /** A malha do chunk está desenhada? */
  temMalha(cx: number, cz: number): boolean;
  /** A malha brilha no glow (as lanterninhas acesas). */
  brilha?(m: Mesh): void;
  /** A malha não brilha mas tapa o brilho do que fica atrás. */
  tapaOGlow?(m: Mesh): void;
}

export interface QuadroArcos {
  /** O relógio da tela (s): a piscadinha. */
  t: number;
  /** Os arcos acesos (a vista `ar`; ausente: todos apagados). */
  acesos: readonly boolean[] | undefined;
  /** 0 de dia, 1 de noite. */
  noite: number;
}

export interface EstadoArcos {
  arcos: { visivel: boolean; aceso: boolean; pulsando: boolean; x: number; y: number; z: number }[];
  malhas: number;
}

export interface ArcosNaTela {
  quadro(q: QuadroArcos): void;
  /** O arco `i` pulsa (passaram por ele de vassoura); `t`: o relógio da tela. */
  piscar(i: number, t: number): void;
  /** Testes e fotos. */
  estado(): EstadoArcos;
  descartar(): void;
}

/** Quanto dura a piscadinha (s) e quantas vezes o vidro cresce nela. */
const PISCADA = 0.9;
const PULSOS = 3;
/** Onde ficam as lanterninhas penduradas (do meio do vão, ao longo da trave). */
const PENDURADAS = [-2, -1, 0, 1, 2];
const FERRO = '#5e4698';
/**
 * O vidro apagado (portão visual da parte 3, 2ª rodada: o lilás-acinzentado, de dia, parecia uma
 * caixa cinza vazia). Agora o lilás claro do vidro, com a velinha creme apagada desenhada em cada
 * face (o pavio escuro em cima): diz "lanterna esperando acender". Acesa, a luz cobre tudo.
 */
const VIDRO_APAGADO = '#b8a8dc';
const VELA = '#fff3dc';
const PAVIO = '#4a3a5a';
const LUZ_MORNA = '#ffc45a';

/**
 * Uma lanterninha (a caixinha de ferro com o vidro) com o meio do vidro em `c`: o corpo no kit
 * `k`, o vidro aceso em `luz` e o vidro crescido (a piscadinha) em `pulso`.
 */
function lanterninha(k: Kit, luz: Kit, pulso: Kit, c: V3, comGancho: boolean): void {
  const [x, y, z] = c;
  if (comGancho) k.caixa([0.05, 0.26, 0.05], [x, y + 0.36, z], FERRO, 0.015);
  k.caixa([0.32, 0.06, 0.32], [x, y + 0.2, z], COR.roxoEscuro, 0.02);
  k.caixa([0.2, 0.06, 0.2], [x, y + 0.26, z], COR.roxoEscuro, 0.02);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.caixa([0.05, 0.36, 0.05], [x + sx * 0.12, y, z + sz * 0.12], FERRO, 0.012);
  k.caixa([0.24, 0.32, 0.24], [x, y, z], VIDRO_APAGADO, 0.02);
  // (a velinha de cada face, rente ao vidro: por dentro da luz acesa, que é maior)
  for (const [fx, fz] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]) {
    const largo = (l: number): V3 => (fx ? [0.01, 0, l] : [l, 0, 0.01]);
    const vela = largo(0.075);
    const pav = largo(0.018);
    k.caixa([vela[0], 0.15, vela[2]], [x + fx * 0.122, y - 0.055, z + fz * 0.122], VELA, 0);
    k.caixa([pav[0], 0.045, pav[2]], [x + fx * 0.122, y + 0.04, z + fz * 0.122], PAVIO, 0);
  }
  k.caixa([0.3, 0.05, 0.3], [x, y - 0.2, z], COR.roxoEscuro, 0.015);
  luz.caixa([0.26, 0.3, 0.26], [x, y, z], LUZ_MORNA, 0.02);
  pulso.caixa([0.36, 0.4, 0.36], [x, y, z], LUZ_MORNA, 0.03);
}

export function criarArcosNaTela(scene: Scene, plano: PlanoBaile, opcoes: OpcoesArcosNaTela): ArcosNaTela {
  const arcos = plano.passeios.arcos;
  const pl = criarPlasticos(scene, 'baile-arcos');
  const matCorpo = pl.corVertice(0.3) ?? pl.cor('#ffffff', 0.3);
  const paleta = criarPaletaLuz(scene, 'baile-arcos-luz');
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

  const vivos = arcos.map((a, i) => {
    const raiz = new TransformNode(`baile-arco${i}`, scene);
    raiz.position.set(a.x, a.y, a.z);
    // (os desenhos são feitos com o vão ao longo de x; o arco de eixo z gira um quarto de volta)
    if (a.eixo === 'z') raiz.rotation.y = Math.PI / 2;
    const k = new Kit();
    const luz = new Kit();
    const pulso = new Kit();
    const H = ALTO_ARCO_BAILE;
    const yT = H - GROSSURA_TRAVE / 2;
    for (const s of [-1, 1]) {
      const x = s * a.meia;
      // o pé, o poste de ferro e as duas faixas laranja
      k.caixa([0.8, 0.3, 0.84], [x, 0.15, 0], COR.roxoEscuro, 0.05);
      k.caixa([0.56, H - GROSSURA_TRAVE - 0.3, 0.6], [x, 0.3 + (H - GROSSURA_TRAVE - 0.3) / 2, 0], FERRO, 0.05);
      for (const yy of [1.1, 2.5]) k.caixa([0.64, 0.14, 0.68], [x, yy, 0], COR.laranja, 0.04);
      // a lanterninha em cima do poste
      lanterninha(k, luz, pulso, [x, H + 0.26, 0], false);
    }
    // a trave e o friso laranja embaixo dela, de um lado e do outro
    const largo = 2 * a.meia + 0.7;
    k.caixa([largo, GROSSURA_TRAVE - 0.1, 0.62], [0, yT + 0.05, 0], COR.roxoEscuro, 0.06);
    for (const sz of [-1, 1]) k.caixa([largo - 0.2, 0.1, 0.06], [0, H - GROSSURA_TRAVE + 0.08, sz * 0.32], COR.laranja, 0.02);
    // a abobrinha no meio de cima, com o cabinho e a folhinha
    k.bola(0.3, [0, H + 0.2, 0], COR.laranja, [1.2, 0.82, 1.2], undefined, 10);
    k.cil(0.16, 0.05, 0.04, [0, H + 0.48, 0], COR.musgo, undefined, 6);
    k.bola(0.1, [0.1, H + 0.47, 0.02], COR.musgoClaro, [1.4, 0.35, 0.8], [0, 0, -0.4], 5);
    // as cinco lanterninhas penduradas debaixo da trave
    for (const x of PENDURADAS) lanterninha(k, luz, pulso, [x, H - GROSSURA_TRAVE - 0.4, 0], true);
    corpo(k, `baile-arco${i}-corpo`, raiz);
    const mLuz = luzes(luz, `baile-arco${i}-luz`, raiz);
    const mPulso = luzes(pulso, `baile-arco${i}-pulso`, raiz);
    mLuz.setEnabled(false);
    mPulso.setEnabled(false);
    // só com o chão de baixo dele desenhado
    const pedacos: [number, number][] = [];
    const [[x0, z0], [x1, z1]] = postesDoArco(a);
    for (let cx = Math.floor((Math.min(x0, x1) - 1) / 16); cx <= Math.floor((Math.max(x0, x1) + 1) / 16); cx++)
      for (let cz = Math.floor((Math.min(z0, z1) - 1) / 16); cz <= Math.floor((Math.max(z0, z1) + 1) / 16); cz++)
        if (!pedacos.some(([p, q]) => p === cx && q === cz)) pedacos.push([cx, cz]);
    raiz.setEnabled(false);
    return { raiz, mLuz, mPulso, pedacos, visivel: false, aceso: false, pulsando: false, piscou: -Infinity };
  });
  let luzAtual = -1;

  return {
    quadro({ t, acesos, noite }) {
      let algum = false;
      vivos.forEach((v, i) => {
        const ver = v.pedacos.every(([a, b]) => opcoes.temMalha(a, b));
        if (ver !== v.visivel) v.raiz.setEnabled((v.visivel = ver));
        if (!ver) return;
        algum = true;
        const aceso = acesos?.[i] === true;
        if (v.mLuz.isEnabled(false) !== aceso) v.mLuz.setEnabled(aceso);
        v.aceso = aceso;
        // a piscadinha: o vidro crescido acende e apaga, três vezes
        const b = (t - v.piscou) / PISCADA;
        const pulsa = b >= 0 && b < 1 && Math.floor(b * PULSOS * 2) % 2 === 0;
        if (v.mPulso.isEnabled(false) !== pulsa) v.mPulso.setEnabled(pulsa);
        v.pulsando = pulsa;
      });
      if (!algum) return;
      const luzPecas = 1 - 0.38 * noite;
      if (Math.abs(luzPecas - luzAtual) > 0.01) {
        luzAtual = luzPecas;
        pl.definirLuz(luzPecas);
      }
    },
    piscar(i, t) {
      if (vivos[i]) vivos[i].piscou = t;
    },
    estado() {
      return {
        arcos: vivos.map((v, i) => ({
          visivel: v.visivel,
          aceso: v.aceso,
          pulsando: v.pulsando,
          x: arcos[i].x,
          y: arcos[i].y,
          z: arcos[i].z,
        })),
        malhas: todas.length,
      };
    },
    descartar() {
      for (const m of todas) m.dispose();
      for (const v of vivos) v.raiz.dispose();
      paleta.descartar();
      pl.descartar();
    },
  };
}
