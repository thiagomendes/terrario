/**
 * O lado de dentro dos três lugares da Noite das Fantasias (spec 027, parte 2, T26 a T28): o
 * acabamento de cada sala (o papel de parede de desenho miúdo, a meia-parede de madeira com o
 * friso, o assoalho de outro tom, o forro com as vigas e a moldura do alto), as cortininhas e a
 * vista da festa pintada no vidro das janelas, e os retratos dos moradores no castelinho. Os
 * móveis são peças do plano (`dentroPecas.ts`, desenhadas por chunk como as outras da festa).
 *
 * Cada sala nasce inteira quando todo o chão dela está desenhado e sai quando qualquer pedaço sai
 * (como a abóbora gigante). O que se vê é a folha aprovada (o esboço da T25, versão A):
 * - o papel e a vista do vidro são texturas pintadas uma vez por sala, com a cor emissiva preta:
 *   no mapa do brilho a vista entra preta e tapa o vidro aceso da parte 1 que fica atrás dela (de
 *   noite ele borrava a sala inteira de brilho);
 * - a luz delas acompanha a do plástico das peças (de noite, a sala fica morna, nunca escura).
 */
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Bloco } from '../../world/blocks';
import type { PlanoBaile } from '../../world/noiteFantasias';
import type { PecaVila } from '../../world/vilaNeon';
import { Pecas, type V3 } from '../solidos';
import { criarPlasticos } from '../formas';
import { Ref, type Desenho } from '../vila/ref';
import { fotografarBoneco } from '../fotoBoneco';
import { moradorDeBrinquedo } from '../moradorBoneco';
import { POVOADO_FANTASIAS } from '../../temas/noite-das-fantasias/povoado';
import { N_BAILE } from '../../jogo/baile';
import { CORES } from './pecas';
import { type DentroDoPlano, type SalaNoPlano } from './dentroPecas';

const C = CORES;
type Lugar = 'vovo' | 'loja' | 'castelo';
const LUGARES: Lugar[] = ['vovo', 'loja', 'castelo'];

export interface OpcoesDentro {
  temMalha(cx: number, cz: number): boolean;
  /** O bloco do mundo da tela (as janelas: a cortina e a vista). */
  bloco?(x: number, y: number, z: number): number;
  /** O plástico das peças (a cor nos vértices). */
  mat: StandardMaterial;
  /** A malha não brilha mas tapa o brilho do que fica atrás. */
  tapaOGlow?(m: Mesh): void;
  /** A malha fica fora do mapa do brilho. */
  semBrilho?(m: Mesh): void;
}

export interface DentroBaile {
  quadro(t: number, x: number, z: number, noite: number): void;
  /**
   * O corte de quando a criança está lá dentro (`dentroNaCena.ts`): o forro some com o telhado
   * (`teto` > 0,5) e o que fica em cada parede some com ela (`paredes`, sul, norte, oeste, leste).
   */
  corte(lugar: string | null, teto: number, paredes: readonly number[]): void;
  /**
   * A peça de parede de fora em (x, y, z) está numa parede que sumiu (ou no telhado que sumiu) do
   * lugar onde a criança está? (a vitrine, as janelinhas, a teia: somem junto)
   */
  cortada(x: number, y: number, z: number, dir?: number): boolean;
  /** O toque no quadro `i` do castelinho: um pulinho e um brilho, só na tela de quem tocou. */
  piscarQuadro(i: number): void;
  /** Testes e medidas: as salas montadas e o custo delas. */
  contagem(): { salas: Lugar[]; malhas: number; triangulos: number };
  descartar(): void;
}

/** O papel de parede de cada lugar (a versão A da folha): o fundo, o desenho e a cor dele. */
const PAPEL: Record<Lugar, { fundo: string; risco: string; desenho: 'luas' | 'listras' | 'losangos' }> = {
  vovo: { fundo: '#c9b6e4', risco: '#f3e6b8', desenho: 'luas' },
  // (portão da parte 2: o creme mais quente, puxado para o pêssego: de noite, o creme frio ficava
  // cinza)
  loja: { fundo: '#f6dcb2', risco: '#b997dc', desenho: 'listras' },
  // (um tom acima da folha: de noite, o roxo da folha deixava a sala escura)
  castelo: { fundo: '#6e539c', risco: '#efbf4c', desenho: 'losangos' },
};
/** O assoalho (dois tons alternados), a meia-parede, o forro e as vigas de cada lugar. */
const MADEIRAS: Record<Lugar, { assoalho: [string, string]; meia: string; forro: string; viga: string; sanca: string }> = {
  vovo: { assoalho: ['#b98a52', '#a87a46'], meia: C.madeira, forro: C.madeiraEscura, viga: C.madeira, sanca: C.madeiraEscura },
  loja: { assoalho: ['#c9a06a', '#b8905c'], meia: C.madeira, forro: '#8a6ab8', viga: C.madeira, sanca: C.madeiraEscura },
  // (o forro do castelinho em roxo médio, mais claro que o da folha: o roxo-escuro sumia de noite)
  castelo: { assoalho: ['#a06c46', '#93623f'], meia: C.madeira, forro: '#7a5ca6', viga: C.madeiraEscura, sanca: C.dourado },
};
const JANELAS = new Set<number>([Bloco.JANELA_TORTA, Bloco.JANELA_TORTA_ACESA, Bloco.VIDRO]);

/** Uma estrela de 5 pontas no canvas. */
function estrela(g: CanvasRenderingContext2D, x: number, y: number, R: number, r: number): void {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r : R;
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.fill();
}

/** Pinta o papel de parede de um lugar (um bloco de parede = a textura inteira). */
function pintarPapel(g: CanvasRenderingContext2D, l: Lugar): void {
  const p = PAPEL[l];
  g.fillStyle = p.fundo;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = p.risco;
  g.strokeStyle = p.risco;
  if (p.desenho === 'luas') {
    for (const [x, y, lua] of [
      [32, 32, true],
      [96, 96, true],
      [96, 32, false],
      [32, 96, false],
    ] as const) {
      if (!lua) {
        estrela(g, x, y, 8, 3.5);
        continue;
      }
      // a luazinha crescente: o círculo menos o círculo do lado
      g.beginPath();
      g.arc(x, y, 10, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = p.fundo;
      g.beginPath();
      g.arc(x + 5, y - 3, 9, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = p.risco;
    }
  } else if (p.desenho === 'listras') {
    for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 10, 128);
    estrela(g, 21, 30, 7, 3);
    estrela(g, 85, 94, 7, 3);
  } else {
    // os losangos dourados finos, quatro por bloco
    g.lineWidth = 2;
    for (const [cx, cy] of [
      [32, 32],
      [96, 32],
      [32, 96],
      [96, 96],
    ]) {
      g.beginPath();
      g.moveTo(cx, cy - 28);
      g.lineTo(cx + 28, cy);
      g.lineTo(cx, cy + 28);
      g.lineTo(cx - 28, cy);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, 4, 0, Math.PI * 2);
      g.fill();
    }
  }
}

/**
 * Pinta a vista da festa pela janela: o céu, os morrinhos, as abóboras e o varal de lampiões; de
 * noite, o céu azul fundo (nunca preto) com a lua e as estrelinhas. O caixilho de madeira por cima.
 */
function pintarJanela(g: CanvasRenderingContext2D, noite: boolean): void {
  const ceu = g.createLinearGradient(0, 0, 0, 90);
  ceu.addColorStop(0, noite ? '#2a2f6e' : '#9fc8ee');
  ceu.addColorStop(1, noite ? '#5a4a96' : '#f4dcb0');
  g.fillStyle = ceu;
  g.fillRect(0, 0, 128, 128);
  if (noite) {
    g.fillStyle = '#f6e6a8';
    g.beginPath();
    g.arc(96, 26, 12, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2a2f6e';
    g.beginPath();
    g.arc(102, 22, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f6e6a8';
    for (const [x, y] of [
      [20, 18],
      [44, 34],
      [70, 14],
      [30, 50],
    ])
      g.fillRect(x, y, 3, 3);
  } else {
    g.fillStyle = '#ffffff';
    for (const [x, y, r] of [
      [30, 28, 9],
      [42, 24, 11],
      [54, 29, 8],
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillStyle = noite ? '#35502e' : '#7aa84e';
  g.beginPath();
  g.moveTo(0, 96);
  g.quadraticCurveTo(40, 80, 70, 94);
  g.quadraticCurveTo(100, 84, 128, 92);
  g.lineTo(128, 128);
  g.lineTo(0, 128);
  g.fill();
  for (const [x, y, r] of [
    [28, 104, 9],
    [86, 108, 7],
    [104, 100, 6],
  ]) {
    g.fillStyle = noite ? '#ff9a3a' : '#e8892e';
    g.beginPath();
    g.ellipse(x, y, r * 1.2, r, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#4a7a2e';
    g.fillRect(x - 1, y - r - 3, 3, 4);
  }
  g.strokeStyle = noite ? '#a88ad0' : '#6a4a8a';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 56);
  g.quadraticCurveTo(64, 78, 128, 56);
  g.stroke();
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    g.fillStyle = i % 2 ? '#ffb347' : '#ffd86a';
    g.beginPath();
    g.arc(t * 128, 60 + 88 * t * (1 - t), 5, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#7a4e2a';
  for (const [x, y, w, h] of [
    [0, 0, 128, 7],
    [0, 121, 128, 7],
    [0, 0, 7, 128],
    [121, 0, 7, 128],
    [61, 0, 6, 128],
    [0, 61, 128, 6],
  ])
    g.fillRect(x, y, w, h);
}

/** Uma lista de quadrados texturizados (o papel, os vidros) que vira uma malha. */
class Quadros {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly uv: number[] = [];
  readonly idx: number[] = [];
  /** Um quadrado de a a d (no sentido da textura: a embaixo à esquerda), com a normal `n`. */
  quad(a: V3, b: V3, c: V3, d: V3, n: V3): void {
    const k = this.pos.length / 3;
    this.pos.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) this.nor.push(...n);
    // (a textura de canvas vem de cabeça para baixo: o v cresce para baixo)
    this.uv.push(0, 1, 1, 1, 1, 0, 0, 0);
    this.idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  malha(nome: string, scene: Scene): Mesh | null {
    if (!this.pos.length) return null;
    const m = new Mesh(nome, scene);
    const vd = new VertexData();
    vd.positions = this.pos;
    vd.normals = this.nor;
    vd.uvs = this.uv;
    vd.indices = this.idx;
    vd.applyToMesh(m);
    m.isPickable = false;
    return m;
  }
}

/** O material de cor pintada (a textura acesa, sem luz da cena; a cor emissiva preta). */
function matPintado(nome: string, tex: DynamicTexture, scene: Scene): StandardMaterial {
  const m = new StandardMaterial(nome, scene);
  m.disableLighting = true;
  m.emissiveTexture = tex;
  m.emissiveColor = Color3.Black();
  m.diffuseColor = Color3.Black();
  m.specularColor = Color3.Black();
  return m;
}

/** As quatro paredes de uma sala: o lado, a direção da peça olhando para dentro e as células. */
function paredes(s: SalaNoPlano): Array<{ dir: number; celulas: Array<{ fora: [number, number]; meio: [number, number] }> }> {
  const out: Array<{ dir: number; celulas: Array<{ fora: [number, number]; meio: [number, number] }> }> = [];
  const E = 0.03;
  const xs = [] as number[];
  for (let x = s.x0; x <= s.x1; x++) xs.push(x);
  const zs = [] as number[];
  for (let z = s.z0; z <= s.z1; z++) zs.push(z);
  // (o meio da face de dentro, um tico para dentro: o papel cobre a parede de blocos)
  out.push({ dir: 0, celulas: xs.map((x) => ({ fora: [x, s.z0 - 1], meio: [x + 0.5, s.z0 + E] })) });
  out.push({ dir: 2, celulas: xs.map((x) => ({ fora: [x, s.z1 + 1], meio: [x + 0.5, s.z1 + 1 - E] })) });
  out.push({ dir: 1, celulas: zs.map((z) => ({ fora: [s.x0 - 1, z], meio: [s.x0 + E, z + 0.5] })) });
  out.push({ dir: 3, celulas: zs.map((z) => ({ fora: [s.x1 + 1, z], meio: [s.x1 + 1 - E, z + 0.5] })) });
  return out;
}

const pecaEm = (x: number, y: number, z: number, dir: number): PecaVila => ({ tipo: 'banco', x, y, z, dir });

function desenhoNovo(): Desenho {
  return {
    corpo: new Pecas(),
    luz: new Pecas(),
    noite: new Pecas(),
    vidro: new Pecas(),
    quadros: [],
    ox: 0,
    oz: 0,
    chao: 0,
    recorte: { x0: -Infinity, z0: -Infinity, x1: Infinity, z1: Infinity },
  };
}

interface SalaViva {
  malhas: Mesh[];
  /** As texturas da sala (a luz delas segue a do plástico). */
  texturas: DynamicTexture[];
  chunks: Array<[number, number]>;
  /** O forro e as vigas (somem com o telhado). */
  teto: Mesh[];
  /** O que fica em cada parede (sul, norte, oeste, leste: somem com ela). */
  lados: Mesh[][];
}

/** A parede (0 sul/z0, 1 norte/z1, 2 oeste/x0, 3 leste/x1) mais perto do ponto, ou -1. */
function ladoDoPonto(s: SalaNoPlano, x: number, z: number): number {
  const ds = [Math.abs(z - s.z0), Math.abs(z - (s.z1 + 1)), Math.abs(x - s.x0), Math.abs(x - (s.x1 + 1))];
  const m = Math.min(...ds);
  return m < 1.2 ? ds.indexOf(m) : -1;
}

export function criarDentroBaile(scene: Scene, plano: PlanoBaile, op: OpcoesDentro): DentroBaile {
  const dentro = (plano as { dentro?: DentroDoPlano }).dentro;
  const salas = dentro?.salas ?? {};
  const vivas = new Map<Lugar, SalaViva>();
  // a vista da janela (uma textura para todas as salas; repintada no anoitecer e no amanhecer)
  const texJanela = new DynamicTexture('baile-dentro-janela', { width: 128, height: 128 }, scene, true);
  let janelaNoite: boolean | null = null;
  const matJanela = matPintado('baile-dentro-janela-mat', texJanela, scene);
  const papeis = new Map<Lugar, { tex: DynamicTexture; mat: StandardMaterial }>();
  // o plástico da sala (o assoalho, a meia-parede, o forro): de noite, mais claro que o das
  // peças de fora (a sala é morna, dos lampiões; o chão é a maior parte da tela lá dentro)
  const pl = criarPlasticos(scene, 'baile-dentro');
  const matSala = pl.corVertice(0.3) ?? op.mat;
  let luz = 1;

  function papelDe(l: Lugar) {
    let p = papeis.get(l);
    if (!p) {
      const tex = new DynamicTexture(`baile-dentro-papel-${l}`, { width: 128, height: 128 }, scene, true);
      pintarPapel(tex.getContext() as unknown as CanvasRenderingContext2D, l);
      tex.update(false);
      p = { tex, mat: matPintado(`baile-dentro-papel-mat-${l}`, tex, scene) };
      papeis.set(l, p);
    }
    return p;
  }

  /** Os chunks que a sala (e as paredes dela) ocupam. */
  function chunksDe(s: SalaNoPlano): Array<[number, number]> {
    const out: Array<[number, number]> = [];
    for (let cx = Math.floor((s.x0 - 1) / 16); cx <= Math.floor((s.x1 + 1) / 16); cx++)
      for (let cz = Math.floor((s.z0 - 1) / 16); cz <= Math.floor((s.z1 + 1) / 16); cz++) out.push([cx, cz]);
    return out;
  }

  function montar(l: Lugar, s: SalaNoPlano): SalaViva {
    const M = MADEIRAS[l];
    const pe = s.teto - s.y;
    const d = desenhoNovo();
    const W = s.x1 - s.x0 + 1;
    const D = s.z1 - s.z0 + 1;
    const meio = pecaEm((s.x0 + s.x1 + 1) / 2, s.y, (s.z0 + s.z1 + 1) / 2, 0);
    const rm = new Ref(d, meio);
    // o assoalho: as tábuas de lado a lado, em dois tons, sem fresta (a fresta mostrava o chão)
    const tabuas = Math.max(2, Math.round(D / 0.45));
    for (let i = 0; i < tabuas; i++) {
      const f = -D / 2 + (i + 0.5) * (D / tabuas);
      rm.caixa(W, 0.03, D / tabuas + 0.002, 0, 0, f, M.assoalho[i % 2], 0.01);
    }
    // o forro e as vigas (numa malha à parte: somem com o telhado quando a criança entra)
    const dt = desenhoNovo();
    const rt = new Ref(dt, meio);
    rt.caixa(W, 0.04, D, 0, pe - 0.04, 0, M.forro, 0.01);
    const vigas = Math.max(2, Math.round(D / 1.6));
    for (let i = 0; i < vigas; i++) rt.caixa(W, 0.16, 0.18, 0, pe - 0.2, -D / 2 + ((i + 0.5) * D) / vigas, M.viga, 0.03);
    // as paredes, célula a célula: o papel (de 1 para cima), a meia-parede com o friso (embaixo),
    // a moldura do alto; nas janelas, a cortininha e a vista; no vão (a porta), nada. Cada parede
    // numa malha à parte (o papel, os vidros, as cortinas e a moldura): a parede entre a câmera e
    // a criança some junto com os blocos dela (a meia-parede fica, como a fileira de baixo)
    const lados: Array<{ d: Desenho; papel: Quadros; vidros: Quadros }> = [];
    for (const lado of paredes(s)) {
      const dl = desenhoNovo();
      const papel = new Quadros();
      const vidros = new Quadros();
      lados.push({ d: dl, papel, vidros });
      const a = (lado.dir * Math.PI) / 2;
      const n: V3 = [Math.sin(a), 0, Math.cos(a)];
      for (const c of lado.celulas) {
        const r0 = new Ref(d, pecaEm(c.meio[0], s.y, c.meio[1], lado.dir));
        const r = new Ref(dl, pecaEm(c.meio[0], s.y, c.meio[1], lado.dir));
        let alguma = false;
        for (let y = 0; y < pe; y++) {
          const b = op.bloco?.(c.fora[0], s.y + y, c.fora[1]) ?? 1;
          if (!b) continue;
          alguma = true;
          if (JANELAS.has(b)) {
            for (const sx of [-1, 1]) r.caixa(0.16, 0.9, 0.04, sx * 0.44, y + 0.05, 0.04, l === 'castelo' ? C.dourado : C.laranja, 0.02);
            r.caixa(1.0, 0.14, 0.06, 0, y + 0.92, 0.05, l === 'vovo' ? C.roxo : C.oliva, 0.02);
            vidros.quad(r.mundo(-0.5, y, 0.015), r.mundo(0.5, y, 0.015), r.mundo(0.5, y + 1, 0.015), r.mundo(-0.5, y + 1, 0.015), n);
            continue;
          }
          if (y === 0) {
            r0.caixa(1.0, 0.95, 0.04, 0, 0, 0, M.meia, 0.01);
            r0.caixa(1.0, 0.06, 0.07, 0, 0.92, 0.01, C.madeiraEscura, 0.02);
            r0.caixa(1.0, 0.1, 0.06, 0, 0, 0.01, C.madeiraEscura, 0.01);
            continue;
          }
          papel.quad(r.mundo(-0.5, y, 0), r.mundo(0.5, y, 0), r.mundo(0.5, y + 1, 0), r.mundo(-0.5, y + 1, 0), n);
        }
        // a moldura do alto (o encontro da parede com o forro), onde há parede
        if (alguma) {
          r.caixa(1.0, 0.34, 0.3, 0, pe - 0.34, 0.15, M.sanca, 0.03);
          r.caixa(1.0, 0.06, 0.36, 0, pe - 0.4, 0.18, C.madeira, 0.02);
        }
      }
    }
    // (as folhas da porta aberta, encostadas na parede de dentro, saíram: com a parede da frente
    // cortada, de cima, elas ficavam soltas no ar; a porta aberta é o batente com o vão livre)
    const viva: SalaViva = { malhas: [], texturas: [], chunks: chunksDe(s), teto: [], lados: [[], [], [], []] };
    const plastico = (dd: Desenho, nome: string): Mesh | null => {
      if (!dd.corpo.partes.length) return null;
      const m = new Mesh(nome, scene);
      dd.corpo.juntar().applyToMesh(m);
      m.material = matSala;
      m.isPickable = false;
      m.receiveShadows = true;
      op.tapaOGlow?.(m);
      m.freezeWorldMatrix();
      viva.malhas.push(m);
      return m;
    };
    plastico(d, `baile-dentro-${l}`);
    const teto = plastico(dt, `baile-dentro-forro-${l}`);
    if (teto) viva.teto.push(teto);
    lados.forEach((ld, i) => {
      const mc = plastico(ld.d, `baile-dentro-parede${i}-${l}`);
      if (mc) viva.lados[i].push(mc);
      const mp = ld.papel.malha(`baile-dentro-papel${i}-${l}`, scene);
      if (mp) {
        mp.material = papelDe(l).mat;
        op.semBrilho?.(mp);
        mp.freezeWorldMatrix();
        viva.malhas.push(mp);
        viva.lados[i].push(mp);
      }
      const mv = ld.vidros.malha(`baile-dentro-janelas${i}-${l}`, scene);
      if (mv) {
        // (fica no mapa do brilho, preta: tapa o vidro aceso que fica atrás)
        mv.material = matJanela;
        op.tapaOGlow?.(mv);
        mv.freezeWorldMatrix();
        viva.malhas.push(mv);
        viva.lados[i].push(mv);
      }
    });
    if (l === 'castelo')
      for (const [i, q] of (dentro?.quadros ?? []).entries()) {
        // (o retrato some com a parede dele)
        const m = retrato(viva, i, q);
        const lado = ladoDoPonto(s, q.x, q.z);
        if (m && lado >= 0) viva.lados[lado].push(m);
        if (m) {
          // (o pulinho do toque cresce em volta do meio do quadro)
          m.setPivotPoint(new Vector3(q.x, q.y, q.z));
          retratos.set(i, m);
        }
      }
    return viva;
  }

  /**
   * O retrato de um morador de verdade (o boneco fotografado pelo `fotoBoneco`), sorrindo, no
   * fundo creme, no feitio oval da moldura (um leque de triângulos, sem transparência). O rosto
   * fica parado: não segue a criança com o olho.
   */
  function retrato(viva: SalaViva, i: number, q: NonNullable<DentroDoPlano['quadros']>[number]): Mesh | null {
    const n = N_BAILE[q.quem as keyof typeof N_BAILE];
    const fixo = typeof n === 'number' ? POVOADO_FANTASIAS.porMorador?.[`baile:${n}`] : undefined;
    if (!fixo) return null;
    const ap = moradorDeBrinquedo(fixo.pecas ?? [], -1000 - i, fixo.genero, fixo.acessorio, fixo.fantasia, fixo.cabelo, fixo.rosto).aparencia;
    const foto = document.createElement('canvas');
    // (portão da parte 2: o recorte de retrato, a mesma faixa em todos: o busto e o rosto no meio,
    // sem crescer com o chapéu ou o capuz)
    fotografarBoneco(foto, ap, 'retrato', 320);
    const quadro = document.createElement('canvas');
    quadro.width = 256;
    quadro.height = 320;
    const tex = new DynamicTexture(`baile-dentro-retrato-${i}`, quadro, scene, false);
    // (4ª rodada do portão: o retrato pintado, com a luz dele mesmo, claro e quente também de
    // noite; com a luz da sala, de noite, ficava vermelho-vinho)
    const mat = new StandardMaterial(`baile-dentro-retrato-mat-${i}`, scene);
    mat.emissiveTexture = tex;
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.disableLighting = true;
    const r = new Ref(desenhoNovo(), pecaEm(q.x, q.y, q.z, q.dir), 1.45);
    // (um tico menor que o miolo da moldura: o retrato inteiro dentro dela, sem passar da beira)
    const w = 0.41;
    const h = 0.56;
    const contorno = Array.from({ length: 28 }, (_, k) => [Math.cos((k / 28) * Math.PI * 2), Math.sin((k / 28) * Math.PI * 2)] as [number, number]);
    const pts: Array<[number, number]> = [[0, 0], ...contorno];
    const vd = new VertexData();
    vd.positions = pts.flatMap(([u, v]) => r.mundo(u * w, v * h, 0.08));
    const a = (q.dir * Math.PI) / 2;
    vd.normals = pts.flatMap(() => [Math.sin(a), 0, Math.cos(a)]);
    vd.uvs = pts.flatMap(([u, v]) => [0.5 + u / 2, 0.5 - v / 2]);
    const idx: number[] = [];
    // (as duas voltas: o lado que olha para a sala depende do giro da parede)
    for (let k = 1; k <= contorno.length; k++) idx.push(0, k, (k % contorno.length) + 1, 0, (k % contorno.length) + 1, k);
    vd.indices = idx;
    const m = new Mesh(`baile-dentro-retrato-${i}`, scene);
    vd.applyToMesh(m);
    m.material = mat;
    m.isPickable = false;
    op.semBrilho?.(m);
    m.freezeWorldMatrix();
    viva.malhas.push(m);
    // a foto chega depois (o estúdio desenha na fila): repinta algumas vezes
    let vezes = 0;
    const pintar = () => {
      if (m.isDisposed()) return;
      const g = quadro.getContext('2d');
      if (g) {
        const fundo = g.createLinearGradient(0, 0, 0, quadro.height);
        fundo.addColorStop(0, '#f8e8c4');
        fundo.addColorStop(1, '#dccbef');
        g.fillStyle = fundo;
        g.fillRect(0, 0, quadro.width, quadro.height);
        if (foto.width > 1) {
          // (a foto do retrato já tem o formato do quadro: enche ele todo, o rosto no meio)
          // (4ª rodada do portão: como pintura, as cores um tico mais macias e o pé do busto
          // sumindo no fundo, sem o corte seco no pescoço)
          // (5ª rodada do portão: a foto um tanto menor, assentada no pé do quadro, para a cabeça
          // inteira, com o chapéu, caber no oval; enchendo o quadro, a moldura cortava o rosto)
          const k = Math.max(quadro.width / foto.width, quadro.height / foto.height) * 0.76;
          g.filter = 'saturate(1.08) contrast(0.92) brightness(1.06)';
          g.drawImage(foto, (quadro.width - foto.width * k) / 2, quadro.height - foto.height * k, foto.width * k, foto.height * k);
          g.filter = 'none';
          const pe = g.createLinearGradient(0, quadro.height * 0.72, 0, quadro.height);
          pe.addColorStop(0, 'rgba(220, 203, 239, 0)');
          pe.addColorStop(1, 'rgba(220, 203, 239, 1)');
          g.fillStyle = pe;
          g.fillRect(0, quadro.height * 0.72, quadro.width, quadro.height * 0.28);
        }
      }
      tex.update(false);
      if (++vezes < 10) setTimeout(pintar, 400);
    };
    pintar();
    viva.texturas.push(tex);
    return m;
  }

  /** Os retratos do castelinho (o número do quadro) e quando cada um piscou (o toque). */
  const retratos = new Map<number, Mesh>();
  const piscou = new Map<number, number>();
  let relogio = 0;

  /** O corte de agora (o lugar onde a criança está, o telhado e as paredes). */
  let corteAgora: { lugar: string | null; teto: number; paredes: number[] } = { lugar: null, teto: 0, paredes: [0, 0, 0, 0] };
  function aplicarCorte(): void {
    for (const [l, v] of vivas) {
      const aqui = corteAgora.lugar === l;
      for (const m of v.teto) m.setEnabled(!(aqui && corteAgora.teto > 0.5));
      v.lados.forEach((ms, i) => {
        const some = aqui && (corteAgora.paredes[i] ?? 0) > 0.5;
        for (const m of ms) m.setEnabled(!some);
      });
    }
  }

  function soltar(l: Lugar): void {
    const v = vivas.get(l);
    if (!v) return;
    if (l === 'castelo') retratos.clear();
    for (const m of v.malhas) {
      const mat = m.material;
      m.dispose();
      // (os retratos têm material próprio)
      if (mat && mat.name.startsWith('baile-dentro-retrato')) mat.dispose();
    }
    for (const t of v.texturas) t.dispose();
    vivas.delete(l);
  }

  return {
    piscarQuadro(i) {
      piscou.set(i, relogio);
      retratos.get(i)?.unfreezeWorldMatrix();
    },
    quadro(t, x, z, noite) {
      relogio = t;
      // o quadro tocado dá um pulinho e um brilho (0,7 s), só nesta tela; o rosto não se mexe
      for (const [i, t0] of piscou) {
        const m = retratos.get(i);
        const b = (t - t0) / 0.7;
        if (!m || m.isDisposed() || b >= 1) {
          if (m && !m.isDisposed()) {
            m.scaling.set(1, 1, 1);
            (m.material as StandardMaterial).emissiveColor.set(0.35, 0.3, 0.4);
            m.freezeWorldMatrix();
          }
          piscou.delete(i);
          continue;
        }
        const k = 1 + 0.12 * Math.sin(b * Math.PI) * (1 - 0.4 * b);
        m.scaling.set(k, k, k);
        const brilho = 0.35 + 0.4 * Math.sin(b * Math.PI);
        (m.material as StandardMaterial).emissiveColor.set(brilho, brilho * 0.9, brilho * 0.8);
      }
      // a vista da janela troca no anoitecer (com folga: sem pisca)
      const ehNoite = janelaNoite ? noite > 0.3 : noite > 0.42;
      if (ehNoite !== janelaNoite) {
        janelaNoite = ehNoite;
        pintarJanela(texJanela.getContext() as unknown as CanvasRenderingContext2D, ehNoite);
        texJanela.update(false);
      }
      // a luz do papel e da vista: a mesma do plástico das peças (`index.ts`)
      // (de noite um tico acima do plástico: o papel é a maior parte da sala na tela)
      // (3ª rodada do portão da parte 2: com a criança lá dentro, a luz de lugar fechado, quase a
      // do dia, um tico morna no papel: de noite, a loja e o castelinho ficavam cinzentos)
      const aqui = LUGARES.some((lg) => {
        const s = salas[lg];
        return !!s && x >= s.x0 && x <= s.x1 + 1 && z >= s.z0 && z <= s.z1 + 1;
      });
      const l = (1 - (aqui ? 0.06 : 0.36) * noite) * 0.94;
      if (Math.abs(l - luz) > 0.005) {
        luz = l;
        texJanela.level = l;
        for (const p of papeis.values()) p.tex.level = l;
        pl.definirLuz(1 - (aqui ? 0.06 : 0.3) * noite);
      }
      for (const lugar of LUGARES) {
        const s = salas[lugar];
        if (!s) continue;
        const v = vivas.get(lugar);
        const perto = Math.hypot((s.x0 + s.x1) / 2 - x, (s.z0 + s.z1) / 2 - z) < 72;
        const pronta = perto && chunksDe(s).every(([cx, cz]) => op.temMalha(cx, cz));
        if (pronta && !v) {
          vivas.set(lugar, montar(lugar, s));
          aplicarCorte();
        } else if (!pronta && v) soltar(lugar);
      }
      if (texJanela.level !== luz) texJanela.level = luz;
    },
    corte(lugar, teto, kParedes) {
      corteAgora = { lugar, teto, paredes: [...kParedes] };
      aplicarCorte();
    },
    cortada(x, y, z, dir) {
      const l = corteAgora.lugar as Lugar | null;
      const s = l ? salas[l] : undefined;
      if (!s || corteAgora.teto <= 0.5) return false;
      const perto = x >= s.x0 - 1.6 && x <= s.x1 + 2.6 && z >= s.z0 - 1.6 && z <= s.z1 + 2.6;
      if (!perto) return false;
      if (y >= s.teto - 0.2) return true;
      // (a parede é a do lado para onde a peça olha: na quina, a janelinha da frente ficava presa
      // à parede do lado, a mais perto, e aparecia caída no gramado com a parede da frente sumida)
      let i: number;
      if (dir !== undefined) i = [1, 3, 0, 2][dir & 3];
      else {
        const ds = [Math.abs(z - s.z0), Math.abs(z - (s.z1 + 1)), Math.abs(x - s.x0), Math.abs(x - (s.x1 + 1))];
        i = ds.indexOf(Math.min(...ds));
      }
      return (corteAgora.paredes[i] ?? 0) > 0.5;
    },
    contagem() {
      let malhas = 0;
      let triangulos = 0;
      for (const v of vivas.values())
        for (const m of v.malhas) {
          malhas++;
          triangulos += (m.getTotalIndices() / 3) | 0;
        }
      return { salas: [...vivas.keys()], malhas, triangulos };
    },
    descartar() {
      for (const l of [...vivas.keys()]) soltar(l);
      for (const p of papeis.values()) {
        p.mat.dispose();
        p.tex.dispose();
      }
      matJanela.dispose();
      texJanela.dispose();
      pl.descartar();
    },
  };
}
