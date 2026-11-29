/**
 * Esboço da 027, parte 2 (T25, a folha para o dono; só com `?esboco=027b`): a Casa da Vovó
 * Zuleica, a Loja de Fantasias e o Castelinho do Vampirinho por dentro, no mundo de verdade da
 * Noite das Fantasias. O `main.ts` importa este arquivo sob demanda (o jogo nunca o baixa).
 *
 * As três casas da parte 1 já são ocas (o chão, as paredes e o teto de blocos; só a porta é
 * fechada). O esboço acha cada sala andando da porta para dentro (as células com ar nos pés e teto
 * em cima) e mobília com peças de brinquedo, no jeito das peças do jogo (`render/vila/ref.ts`, as
 * abóboras e as bolinhas da festa) e com o que já existe:
 * - o sofá da Vovó é o sofá da 039 (`render/moveis/pecas.ts`) nas cores do tema, com a estampa;
 * - o Tufinho no sofá é o mesmo da varanda (`render/baile/bichos.ts`);
 * - os quadros do castelinho são os moradores de verdade, fotografados pelo `render/fotoBoneco.ts`;
 * - de noite, os lampiões de abóbora (o bloco de luz do tema) acendem cada sala: nunca escuro.
 *
 * O que é de mentirinha: nada é bloco novo nem toque; o castelinho ganha a passagem para a torre,
 * e as salas os lampiões, pelo lote da tela (só nesta página). As versões de cada lugar (a
 * recomendada primeiro) trocam pela API `window.__dentro027b`, que as fotos usam.
 */
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Bloco } from '../world/blocks';
import type { PlanoBaile } from '../world/noiteFantasias';
import type { PecaVila } from '../world/vilaNeon';
import { criarPlasticos } from '../render/formas';
import { criarPaletaLuz } from '../render/vila/luzes';
import { Pecas, type V3 } from '../render/solidos';
import { perfilEstrela, Ref, type Desenho } from '../render/vila/ref';
import { abobora, bolinha, CORES } from '../render/baile/pecas';
import { desenhoTufinho, montar as montarBicho } from '../render/baile/bichos';
import { montarModeloMovel, perfilCrescente } from '../render/moveis/pecas';
import { fotografarBoneco } from '../render/fotoBoneco';
import { aparenciaPadrao, type Aparencia } from '../personagem/aparencia';

const C = CORES;
/** A paleta fixa do tema (sempre em duas cores alternadas, nunca na ordem do arco-íris). */
const PALETA = { roxo: C.roxo, laranja: C.laranja, oliva: C.oliva, dourado: C.dourado } as const;

export type Lugar = 'vovo' | 'loja' | 'castelo';
/** As versões de cada lugar (0 é a recomendada). */
export type Versoes = Record<Lugar, 0 | 1 | 2>;

/** Uma sala: o meio (no chão de dentro), para dentro (da porta ao fundo), a largura e a fundura. */
export interface Sala {
  /** O meio da sala, na altura dos pés. */
  meio: V3;
  /** Da porta para o fundo (um eixo: (1,0), (-1,0), (0,1) ou (0,-1)). */
  F: [number, number];
  /** A largura (de lado a lado, olhando para o fundo) e a fundura (da porta ao fundo), em blocos. */
  W: number;
  D: number;
  /** A altura de dentro (do chão ao teto) e a porta (largura, altura). */
  pe: number;
  porta: [number, number];
  /** A célula de fora, na frente da porta. */
  fora: [number, number];
}

export interface Esboco027b {
  pronto: boolean;
  salas: Partial<Record<Lugar, Sala>>;
  /**
   * Acha a sala do lugar e a mobília (depois de a criança chegar perto: os pedaços do mundo
   * precisam estar carregados). Devolve a sala, ou null se ainda não deu.
   */
  preparar(l: Lugar): Sala | null;
  versoes: Versoes;
  /** Troca a versão de um lugar (redesenha só ele). */
  versao(l: Lugar, n: 0 | 1 | 2): void;
  /** As malhas e os triângulos do que o esboço desenha em cada lugar (a medida do custo). */
  custo(): Record<Lugar, { malhas: number; triangulos: number }>;
}

declare global {
  interface Window {
    __dentro027b?: Esboco027b;
  }
}

export function prepararEsboco027b(): void {
  const esperar = () => {
    const e = window.__brumaluz;
    const plano = e?.baile?.();
    if (e?.ready && e.cenaBabylon && plano) ligar(e.cenaBabylon() as Scene, plano);
    else setTimeout(esperar, 250);
  };
  esperar();
}

// ------------------------------------------------------------------ o desenho de cada sala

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
/** A direção da peça (`Ref`) que leva o +z local para o vetor (vx, vz): +z, +x, -z, -x. */
function dirDe(vx: number, vz: number): number {
  if (Math.abs(vz) >= Math.abs(vx)) return vz > 0 ? 0 : 2;
  return vx > 0 ? 1 : 3;
}

/** Os pontos da sala: (r, f) a partir do meio (r para a direita de quem olha o fundo). */
class Planta {
  readonly R: [number, number];
  constructor(
    readonly s: Sala,
    readonly d: Desenho,
  ) {
    // olhando o fundo (F), a direita: no Babylon (mão esquerda), olhando +z, +x é a direita
    this.R = [s.F[1], -s.F[0]];
  }
  /** O mundo do ponto (r, f) da sala, a `y` do chão. */
  ponto(r: number, f: number, y = 0): V3 {
    const [fx, fz] = this.s.F;
    const [rx, rz] = this.R;
    return [this.s.meio[0] + rx * r + fx * f, this.s.meio[1] + y, this.s.meio[2] + rz * r + fz * f];
  }
  /** A frente da peça: 'porta' (olha para a porta), 'fundo', 'dir' (para a direita) ou 'esq'. */
  vetor(olha: 'porta' | 'fundo' | 'dir' | 'esq'): [number, number] {
    const [fx, fz] = this.s.F;
    const [rx, rz] = this.R;
    return olha === 'porta' ? [-fx, -fz] : olha === 'fundo' ? [fx, fz] : olha === 'dir' ? [rx, rz] : [-rx, -rz];
  }
  /** O `Ref` de uma peça no ponto (r, f), com a frente olhando para `olha`. */
  ref(r: number, f: number, olha: 'porta' | 'fundo' | 'dir' | 'esq', y = 0, escala = 1): Ref {
    const [x, yy, z] = this.ponto(r, f, y);
    const [vx, vz] = this.vetor(olha);
    const p: PecaVila = { tipo: 'banco', x, y: yy, z, dir: dirDe(vx, vz) };
    return new Ref(this.d, p, escala);
  }
}

// ------------------------------------------------------------------ as peças

/** O pote de potinho (o vidrinho com tampa e o rótulo de bolinha). */
function potinho(r: Ref, x: number, y: number, z: number, cor: string, tampa: string, alto = 0.22): void {
  r.prisma(8, 0.075, alto, x, y + alto / 2, z, cor, 'y');
  r.prisma(8, 0.082, 0.05, x, y + alto + 0.02, z, tampa, 'y');
  r.prisma(8, 0.03, 0.03, x, y + alto + 0.06, z, tampa, 'y');
}

/** Os tijolinhos de uma parede de lareira (fileiras desencontradas, dois tons, o rejunte atrás). */
function tijolinhos(r: Ref, x0: number, x1: number, y0: number, y1: number, z: number): void {
  r.caixa(x1 - x0, y1 - y0, 0.06, (x0 + x1) / 2, y0, z - 0.03, '#efdcc0', 0.01);
  const T = 0.3;
  const A = 0.15;
  let k = 0;
  for (let y = y0 + 0.01; y + A <= y1 + 0.001; y += A + 0.02, k++) {
    const desl = k % 2 ? T / 2 : 0;
    for (let x = x0 - desl; x < x1 - 0.02; x += T + 0.02) {
      const a = Math.max(x0, x);
      const b = Math.min(x1, x + T);
      if (b - a < 0.06) continue;
      const cor = (Math.round(x * 7) + k) % 3 === 0 ? '#b4552c' : '#c96a3a';
      r.caixa(b - a, A, 0.05, (a + b) / 2, y, z + 0.02, cor, 0.015);
    }
  }
}

/**
 * A lareira de tijolinho (com relevo, a cornija de madeira e a chaminé até o forro) e o caldeirão
 * grande no fogo manso de brinquedo (as chaminhas redondas e as lenhas; nada queima).
 */
function lareiraECaldeirao(r: Ref, alto = 4): void {
  // a pedra do chão da lareira
  r.caixa(2.6, 0.16, 1.2, 0, 0, 0.1, '#d8cdbd', 0.04);
  // as duas colunas, a verga de cima e a chaminé até o forro, tudo de tijolinho
  for (const s of [-1, 1]) {
    r.caixa(0.5, 1.5, 0.62, s * 1.0, 0.16, -0.2, '#c96a3a', 0.02);
    tijolinhos(r, s * 1.0 - 0.25, s * 1.0 + 0.25, 0.16, 1.66, 0.11);
  }
  r.caixa(2.5, 0.42, 0.62, 0, 1.66, -0.2, '#c96a3a', 0.02);
  tijolinhos(r, -1.25, 1.25, 1.66, 2.08, 0.11);
  r.caixa(1.6, alto - 2.3, 0.5, 0, 2.3, -0.3, '#c96a3a', 0.02);
  tijolinhos(r, -0.8, 0.8, 2.3, alto - 0.02, -0.05);
  // a cornija de madeira (a prateleira de cima), com os enfeites: a velinha e o potinho
  r.caixa(2.8, 0.12, 0.8, 0, 2.08, -0.12, C.madeira, 0.03);
  r.caixa(2.9, 0.05, 0.85, 0, 2.2, -0.12, C.madeiraEscura, 0.02);
  potinho(r, -1.05, 2.25, 0.05, PALETA.roxo, C.dourado, 0.2);
  r.prisma(8, 0.05, 0.22, 1.05, 2.36, 0.05, C.creme, 'y');
  bolinha(r, 1.05, 2.53, 0.05, 0.04, C.luz, [1, 1.5, 1], undefined, 0, 6);
  // a boca da lareira: o fundo de tijolo escuro manso (nunca preto)
  r.caixa(1.5, 1.5, 0.06, 0, 0.16, -0.48, '#7a4a3a', 0.02);
  // as lenhas e o fogo manso de brinquedo (gotas laranja e amarelas; nada de fumaça)
  for (const [x, z, giro] of [
    [-0.2, -0.05, 0.3],
    [0.2, -0.05, -0.3],
  ] as const)
    r.barra([x - Math.cos(giro) * 0.3, 0.24, z - Math.sin(giro) * 0.2], [x + Math.cos(giro) * 0.3, 0.24, z + Math.sin(giro) * 0.2], 0.12, C.madeiraEscura);
  for (const [x, z, k, cor] of [
    [-0.18, 0.0, 0.16, '#ff9a2a'],
    [0.16, -0.02, 0.14, '#ff9a2a'],
    [0.0, 0.04, 0.12, '#ffd24a'],
    [-0.06, -0.06, 0.1, '#ffe27a'],
  ] as const)
    bolinha(r, x, 0.34 + k, z, k, cor, [0.8, 1.6, 0.8], undefined, 0, 8);
  // o tripé de ferro onde o caldeirão descansa
  for (const s of [-1, 1]) r.barra([s * 0.45, 0.16, 0.05], [s * 0.35, 0.62, 0.05], 0.06, C.ferro);
  // o caldeirão: o bojo redondo, a borda, as três perninhas e a alça
  bolinha(r, 0, 0.98, 0.05, 0.5, C.ferro, [1, 0.82, 1], undefined, 0, 14);
  r.prisma(16, 0.46, 0.1, 0, 1.34, 0.05, C.roxoEscuro, 'y');
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.3;
    r.barra([Math.cos(a) * 0.3, 0.72, 0.05 + Math.sin(a) * 0.3], [Math.cos(a) * 0.36, 0.6, 0.05 + Math.sin(a) * 0.36], 0.07, C.roxoEscuro);
  }
  // a poção de suco (lilás) e as bolhas na paleta fixa (roxo e dourado, alternados)
  r.prisma(16, 0.4, 0.04, 0, 1.35, 0.05, '#b895e0', 'y');
  const bolhas: Array<[number, number, number, string]> = [
    [-0.16, 1.41, 0.12, PALETA.dourado],
    [0.14, 1.44, -0.05, PALETA.roxo],
    [0.02, 1.48, 0.2, PALETA.dourado],
    [-0.05, 1.59, -0.02, PALETA.roxo],
    [0.1, 1.72, 0.12, PALETA.dourado],
  ];
  for (const [x, y, z, cor] of bolhas) bolinha(r, x, y, z + 0.05, 0.07, cor, [1, 1, 1], undefined, 0, 6);
  // a colher de pau encostada
  r.barra([0.28, 1.32, 0.1], [0.5, 1.9, -0.1], 0.06, C.madeira);
}

/** As prateleiras de potinhos (três tábuas; cada uma em duas cores da paleta, alternadas). */
function prateleiras(r: Ref): void {
  for (const s of [-1, 1]) r.caixa(0.08, 2.1, 0.4, s * 0.8, 0, 0, C.madeiraEscura, 0.02);
  const pares: Array<[string, string]> = [
    [PALETA.roxo, PALETA.dourado],
    [PALETA.laranja, PALETA.oliva],
    [PALETA.roxo, PALETA.laranja],
  ];
  [0.55, 1.15, 1.75].forEach((y, k) => {
    r.caixa(1.7, 0.06, 0.4, 0, y, 0, C.madeira, 0.02);
    const [a, b] = pares[k];
    for (let i = 0; i < 5; i++) potinho(r, -0.6 + i * 0.3, y + 0.06, 0.02, i % 2 ? b : a, C.creme, 0.18 + (i % 3) * 0.04);
  });
  // o livrinho de receitas deitado no alto (sem letra)
  r.caixa(0.5, 0.08, 0.32, 0.4, 2.1, 0, C.oliva, 0.02);
  r.caixa(0.46, 0.02, 0.3, 0.4, 2.18, 0, C.creme, 0);
}

/** O relógio de lua (de pé, de madeira): o mostrador com a lua crescente e o pêndulo de estrela. */
function relogioDeLua(r: Ref): void {
  r.caixa(0.62, 0.12, 0.42, 0, 0, 0, C.madeiraEscura, 0.03);
  r.caixa(0.52, 1.7, 0.36, 0, 0.12, 0, C.madeira, 0.04);
  r.caixa(0.62, 0.12, 0.42, 0, 1.82, 0, C.madeiraEscura, 0.03);
  // o mostrador: o círculo creme, a lua dourada e os pontinhos das horas
  r.prisma(16, 0.22, 0.04, 0, 1.55, 0.2, C.creme, 'z');
  r.placa(perfilCrescente(0.13), 0.03, 0.03, 1.54, 0.23, C.dourado);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    r.prisma(6, 0.022, 0.02, Math.cos(a) * 0.17, 1.55 + Math.sin(a) * 0.17, 0.225, C.roxo, 'z');
  }
  // a janelinha do pêndulo e o pêndulo de estrela
  r.caixa(0.32, 0.8, 0.02, 0, 0.45, 0.185, C.roxoEscuro, 0.02);
  r.barra([0, 1.18, 0.2], [0, 0.72, 0.2], 0.02, C.dourado);
  r.placa(perfilEstrela(0.09), 0.03, 0, 0.66, 0.2, C.dourado);
  // a lua de enfeite no alto
  r.placa(perfilCrescente(0.12), 0.05, 0, 2.08, 0, C.dourado);
}

/** A vassoura pendurada na parede, nos dois ganchinhos (o cabo torto e a palha com o laço). */
function vassouraNaParede(r: Ref): void {
  for (const x of [-0.45, 0.45]) {
    r.caixa(0.1, 0.1, 0.12, x, 1.45, -0.04, C.madeiraEscura, 0.02);
    r.barra([x, 1.5, 0.02], [x, 1.62, 0.1], 0.03, C.dourado);
  }
  r.barra([-0.75, 1.55, 0.12], [0.45, 1.62, 0.12], 0.06, C.madeira);
  r.barra([0.45, 1.62, 0.12], [0.75, 1.58, 0.12], 0.06, C.madeira);
  // a palha (dourada) presa com o laço laranja
  for (let i = 0; i < 5; i++) r.barra([0.72, 1.6, 0.12], [1.1, 1.32 + i * 0.07, 0.08 + (i % 2) * 0.06], 0.055, C.dourado);
  r.caixa(0.08, 0.14, 0.16, 0.74, 1.52, 0.12, C.laranja, 0.03);
  // o chapéu de bruxa pendurado no gancho do lado (o da Vovó)
  chapeuDeBruxa(r, -0.45, 1.62, 0.18, C.roxo, C.dourado, 0.8);
}

/** O chapéu de bruxa (o cone em degraus de prisma, a aba e a fita). */
function chapeuDeBruxa(r: Ref, x: number, y: number, z: number, cor: string, fita: string, k = 1): void {
  r.prisma(14, 0.3 * k, 0.04 * k, x, y, z, cor, 'y');
  for (let i = 0; i < 5; i++) r.prisma(12, (0.17 - i * 0.032) * k, 0.1 * k, x + i * 0.012 * k, y + (0.07 + i * 0.09) * k, z, cor, 'y');
  r.prisma(14, 0.175 * k, 0.05 * k, x, y + 0.06 * k, z, fita, 'y');
}

/** A mesinha redonda com a chaleira dourada (o chá da Vovó). */
function mesinhaDoCha(r: Ref): void {
  r.prisma(12, 0.32, 0.06, 0, 0.62, 0, C.madeira, 'y');
  r.barra([0, 0.06, 0], [0, 0.6, 0], 0.08, C.madeiraEscura);
  r.prisma(10, 0.2, 0.05, 0, 0.03, 0, C.madeiraEscura, 'y');
  bolinha(r, 0, 0.77, 0, 0.12, C.dourado, [1, 0.8, 1], undefined, 0, 8);
  r.barra([0.1, 0.76, 0], [0.2, 0.84, 0], 0.035, C.dourado);
  r.barra([-0.12, 0.8, 0], [-0.17, 0.76, 0], 0.04, C.dourado);
  r.prisma(8, 0.03, 0.03, 0, 0.88, 0, C.roxo, 'y');
  // a xícara
  r.prisma(8, 0.05, 0.07, -0.18, 0.69, 0.12, C.creme, 'y');
}

/** O tapete redondo da sala (laranja, o miolo roxo e a borda dourada). */
function tapeteRedondo(r: Ref, raio: number, a: string, b: string): void {
  // (por cima do assoalho, que tem 0,03)
  const y = 0.035;
  r.prisma(18, raio, 0.02, 0, y + 0.01, 0, C.dourado, 'y');
  r.prisma(18, raio - 0.1, 0.025, 0, y + 0.012, 0, a, 'y');
  r.prisma(18, raio * 0.55, 0.03, 0, y + 0.014, 0, b, 'y');
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3;
    r.placa(perfilEstrela(0.08), 0.01, Math.cos(t) * raio * 0.75, y + 0.035, Math.sin(t) * raio * 0.75, C.dourado);
  }
}

/** A abóbora pendurada do teto (a luminária da sala): a corrente e a carinha acesa. */
function luminariaAbobora(r: Ref, alto: number): void {
  r.barra([0, alto, 0], [0, alto - 0.6, 0], 0.03, C.ferro);
  abobora(r, 0, alto - 1.0, 0, 0.45, 8, true);
  r.luz(0.16, 0.06, 0.02, -0.07, alto - 0.78, 0.2, C.luz);
  r.luz(0.16, 0.06, 0.02, 0.07, alto - 0.78, 0.2, C.luz);
  r.luz(0.18, 0.04, 0.02, 0, alto - 0.86, 0.2, C.luz);
}

// --- a loja

/**
 * A superfície do espelho: lilás-prata clarinho, no plástico de sempre (a malha das luzes, meio
 * transparente, apagava a criança que parava na frente dele).
 */
const ESPELHO = '#e4dbf6';
/** O espelho mágico (moldura dourada; a superfície lilás-prata e as estrelinhas). */
function espelhoMagico(r: Ref, forma: 0 | 1 | 2): void {
  // o tablado redondo na frente, onde a criança para
  r.prisma(18, 0.9, 0.14, 0, 0, 1.0, C.roxo, 'y');
  r.prisma(18, 0.95, 0.04, 0, 0.12, 1.0, C.dourado, 'y');
  const meio = 1.5;
  if (forma === 0) {
    // o arco com a lua no alto (recomendado)
    const arco = (raio: number, n = 14): Array<[number, number]> => {
      const p: Array<[number, number]> = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI;
        p.push([Math.cos(a) * raio, Math.sin(a) * raio]);
      }
      p.push([-raio, -1.1], [raio, -1.1]);
      return p;
    };
    r.placa(arco(0.75), 0.1, 0, meio + 0.4, 0, C.dourado);
    r.placa(arco(0.6), 0.02, 0, meio + 0.4, 0.06, ESPELHO);
    r.placa(perfilCrescente(0.22), 0.08, 0, meio + 1.38, 0.02, C.dourado);
    for (const [x, y] of [
      [-0.55, meio + 1.25],
      [0.55, meio + 1.25],
    ] as const)
      r.placa(perfilEstrela(0.1), 0.06, x, y, 0.02, C.dourado);
    r.caixa(1.6, 0.16, 0.3, 0, meio - 0.86, 0, C.dourado, 0.05);
  } else if (forma === 1) {
    // o oval
    bolinha(r, 0, meio + 0.1, 0, 0.75, C.dourado, [1, 1.45, 0.08], undefined, 0, 16);
    bolinha(r, 0, meio + 0.1, 0.05, 0.62, ESPELHO, [1, 1.45, 0.04], undefined, 0, 16);
    r.caixa(0.5, 0.2, 0.3, 0, meio - 1.0, 0, C.dourado, 0.05);
  } else {
    // o retangular com as estrelinhas na moldura
    r.caixa(1.3, 2.3, 0.1, 0, meio - 0.95, 0, C.dourado, 0.06);
    r.caixa(1.06, 2.05, 0.02, 0, meio - 0.83, 0.06, ESPELHO, 0);
    for (let i = 0; i < 6; i++) r.placa(perfilEstrela(0.08), 0.04, i % 2 ? 0.6 : -0.6, meio - 0.7 + Math.floor(i / 2) * 0.8, 0.07, C.dourado);
  }
  // as estrelinhas do brilho em volta (acesas, pequenas; nada pisca na foto)
  for (const [x, y] of [
    [-0.95, meio + 0.6],
    [0.95, meio + 0.2],
    [-0.85, meio - 0.5],
    [0.9, meio - 0.7],
  ] as const)
    r.placa(perfilEstrela(0.06), 0.02, x, y, 0.1, C.luz);
}

/** O provador: a caixa roxa, a cortina laranja franzida (meio aberta) e a estrelinha em cima. */
function provador(r: Ref): void {
  for (const x of [-0.8, 0.8]) r.caixa(0.1, 2.4, 1.3, x, 0, -0.1, C.roxo, 0.03);
  r.caixa(1.7, 0.1, 1.3, 0, 2.4, -0.1, C.roxo, 0.03);
  r.caixa(1.6, 2.4, 0.08, 0, 0, -0.72, C.roxoEscuro, 0.02);
  r.caixa(1.8, 0.14, 0.12, 0, 2.38, 0.56, C.dourado, 0.03);
  r.barra([-0.75, 2.3, 0.5], [0.75, 2.3, 0.5], 0.04, C.dourado);
  // a cortina: as pregas na paleta (laranja e o laranja escuro), puxada para um lado
  for (let i = 0; i < 6; i++) r.caixa(0.13, 2.15, 0.06, -0.65 + i * 0.13, 0.12, 0.5 + (i % 2) * 0.03, i % 2 ? C.laranjaEscuro : C.laranja, 0.02);
  r.barra([-0.08, 1.2, 0.56], [0.08, 1.2, 0.56], 0.04, C.dourado);
  // o banquinho de dentro e o gancho com a capa
  r.prisma(10, 0.22, 0.4, 0.4, 0.2, -0.3, C.oliva, 'y');
  r.placa(perfilEstrela(0.12), 0.05, 0, 2.7, 0.56, C.dourado);
}

/** A arara: os dois pés, a barra de cima e as `n` peças penduradas (cabide e roupa). */
function arara(r: Ref, comp: number): void {
  for (const x of [-comp / 2, comp / 2]) {
    r.barra([x, 0, -0.25], [x, 0, 0.25], 0.06, C.madeiraEscura);
    r.barra([x, 0.02, 0], [x, 1.9, 0], 0.06, C.madeira);
  }
  r.barra([-comp / 2, 1.9, 0], [comp / 2, 1.9, 0], 0.05, C.dourado);
}
function cabide(r: Ref, x: number): void {
  r.barra([x, 1.92, 0], [x, 1.8, 0], 0.02, C.dourado);
  r.barra([x - 0.22, 1.72, 0], [x, 1.8, 0], 0.03, C.madeira);
  r.barra([x + 0.22, 1.72, 0], [x, 1.8, 0], 0.03, C.madeira);
}
/** As capas (a gola dourada e o corpo que se abre embaixo). */
function araraDeCapas(r: Ref): void {
  arara(r, 2.2);
  const cores = [PALETA.roxo, PALETA.laranja, PALETA.roxo, PALETA.oliva];
  cores.forEach((cor, i) => {
    const x = -0.75 + i * 0.5;
    cabide(r, x);
    r.caixa(0.42, 0.1, 0.12, x, 1.62, 0, C.dourado, 0.03);
    r.caixa(0.4, 0.5, 0.08, x, 1.12, 0, cor, 0.03);
    r.caixa(0.48, 0.5, 0.08, x, 0.64, 0, cor, 0.03);
  });
}
/** Os lençóis de fantasminha (o capuz redondo, o rostinho sorrindo e a barra em ondinha). */
function araraDeLencois(r: Ref): void {
  arara(r, 1.7);
  for (let i = 0; i < 3; i++) {
    const x = -0.5 + i * 0.5;
    cabide(r, x);
    bolinha(r, x, 1.5, 0, 0.22, C.creme, [1, 1, 0.5], undefined, 0, 10);
    r.caixa(0.42, 0.7, 0.1, x, 0.72, 0, C.creme, 0.05);
    for (let k = 0; k < 3; k++) r.prisma(8, 0.07, 0.1, x - 0.14 + k * 0.14, 0.72, 0, C.creme, 'z');
    // os olhinhos e o sorriso (sempre sorrindo, nada de buraco escuro)
    for (const s of [-1, 1]) r.prisma(8, 0.03, 0.02, x + s * 0.07, 1.52, 0.11, C.roxoEscuro, 'z');
    r.barra([x - 0.06, 1.42, 0.11], [x, 1.39, 0.11], 0.02, C.laranja);
    r.barra([x, 1.39, 0.11], [x + 0.06, 1.42, 0.11], 0.02, C.laranja);
  }
}
/** A estante dos chapéus (três degraus redondos, cada chapéu no seu). */
function estanteDeChapeus(r: Ref): void {
  r.prisma(10, 0.5, 0.1, 0, 0, 0, C.madeiraEscura, 'y');
  r.barra([0, 0.1, 0], [0, 1.9, 0], 0.09, C.madeira);
  chapeuDeBruxa(r, 0, 1.92, 0, PALETA.roxo, PALETA.dourado, 0.9);
  for (const [a, y, cor, fita] of [
    [0, 0.8, PALETA.laranja, PALETA.roxo],
    [Math.PI, 1.3, PALETA.oliva, PALETA.laranja],
  ] as const) {
    const x = Math.cos(a) * 0.38;
    const z = Math.sin(a) * 0.38;
    r.barra([0, y, 0], [x, y, z], 0.05, C.madeira);
    r.prisma(10, 0.16, 0.04, x, y, z, C.dourado, 'y');
    chapeuDeBruxa(r, x, y + 0.03, z, cor, fita, 0.7);
  }
  // o gorrinho de abóbora
  r.barra([0, 1.0, 0], [0, 1.0, 0.42], 0.05, C.madeira);
  abobora(r, 0, 1.03, 0.42, 0.3, 8, true);
}
/** O painel das máscaras de bichinho (o gatinho, o morceguinho, a corujinha e o sapinho). */
function mascaras(r: Ref): void {
  r.caixa(2.2, 1.3, 0.06, 0, 0.9, -0.05, C.madeira, 0.03);
  r.caixa(2.3, 0.08, 0.1, 0, 2.2, -0.04, C.dourado, 0.02);
  const mascara = (x: number, y: number, cor: string, tipo: number) => {
    bolinha(r, x, y, 0.04, 0.2, cor, [1, 0.9, 0.35], undefined, 0, 10);
    // os olhos de máscara (redondos, com o brilhinho) e o sorriso
    for (const s of [-1, 1]) {
      r.prisma(10, tipo === 2 ? 0.07 : 0.045, 0.02, x + s * 0.08, y + 0.03, 0.12, C.creme, 'z');
      r.prisma(8, 0.025, 0.02, x + s * 0.08, y + 0.03, 0.135, C.roxoEscuro, 'z');
    }
    r.barra([x - 0.05, y - 0.08, 0.11], [x, y - 0.1, 0.11], 0.02, C.roxoEscuro);
    r.barra([x, y - 0.1, 0.11], [x + 0.05, y - 0.08, 0.11], 0.02, C.roxoEscuro);
    // as orelhas (gatinho: redondinhas), as asinhas (morceguinho), os tufos (corujinha), os olhos
    // de cima (sapinho)
    for (const s of [-1, 1]) {
      if (tipo === 0) bolinha(r, x + s * 0.13, y + 0.18, 0.04, 0.07, cor, [1, 1, 0.5], undefined, 0, 6);
      if (tipo === 1) r.barra([x + s * 0.17, y + 0.02, 0.04], [x + s * 0.34, y + 0.1, 0.04], 0.08, cor);
      if (tipo === 2) bolinha(r, x + s * 0.12, y + 0.2, 0.04, 0.05, cor, [1, 1.3, 0.5], undefined, 0, 6);
      if (tipo === 3) bolinha(r, x + s * 0.1, y + 0.17, 0.06, 0.07, cor, [1, 1, 0.8], undefined, 0, 6);
    }
    r.barra([x, y + 0.2, 0.02], [x, y + 0.3, 0.0], 0.02, C.dourado);
  };
  mascara(-0.75, 1.75, PALETA.laranja, 0);
  mascara(0.25, 1.75, PALETA.roxo, 1);
  mascara(-0.25, 1.15, PALETA.dourado, 2);
  mascara(0.75, 1.15, PALETA.oliva, 3);
}
/**
 * O balcão da entrada: de madeira com o tampo roxo, as capas dobradas, a sacolinha da loja (de
 * papel lilás com a estrelinha, sem letra) e o sininho dourado.
 */
function balcao(r: Ref): void {
  r.caixa(2.0, 0.95, 0.7, 0, 0, 0, C.madeira, 0.05);
  r.caixa(2.1, 0.08, 0.8, 0, 0.95, 0, C.roxo, 0.03);
  for (let i = 0; i < 3; i++) r.caixa(1.8, 0.04, 0.02, 0, 0.25 + i * 0.25, 0.355, C.madeiraEscura, 0);
  for (const [x, cor] of [
    [-0.6, PALETA.laranja],
    [-0.6, PALETA.roxo],
  ] as const)
    r.caixa(0.45, 0.06, 0.35, x, cor === PALETA.laranja ? 1.03 : 1.09, 0, cor, 0.02);
  r.caixa(0.35, 0.4, 0.18, 0.15, 1.03, 0.05, C.lilas, 0.03);
  r.barra([0.05, 1.43, 0.05], [0.25, 1.43, 0.05], 0.03, C.roxo);
  r.placa(perfilEstrela(0.08), 0.02, 0.15, 1.22, 0.15, C.dourado);
  bolinha(r, 0.7, 1.1, 0.1, 0.09, C.dourado, [1, 0.8, 1], undefined, 0, 8);
  r.prisma(8, 0.03, 0.06, 0.7, 1.2, 0.1, C.dourado, 'y');
}

/** O pufe redondo do meio da loja (para sentar e esperar a vez). */
/** As prateleiras de parede com os chapéus em fila (de um lado e do outro do espelho). */
function paredeDeChapeus(r: Ref, espelhado: boolean): void {
  const cores: Array<[string, string]> = [
    [PALETA.roxo, PALETA.dourado],
    [PALETA.laranja, PALETA.roxo],
    [PALETA.oliva, PALETA.laranja],
  ];
  [0.95, 1.65, 2.35].forEach((y, k) => {
    r.caixa(2.0, 0.07, 0.42, 0, y, 0.21, C.madeira, 0.02);
    for (const s of [-1, 1]) r.barra([s * 0.85, y - 0.02, 0.05], [s * 0.85, y - 0.28, 0.05], 0.05, C.madeiraEscura);
    for (let i = 0; i < 3; i++) {
      const [cor, fita] = cores[(i + k + (espelhado ? 1 : 0)) % 3];
      chapeuDeBruxa(r, -0.62 + i * 0.62, y + 0.07, 0.22, cor, fita, 0.62);
    }
  });
}

function pufe(r: Ref): void {
  r.prisma(14, 0.42, 0.38, 0, 0.19, 0, C.roxo, 'y');
  r.prisma(14, 0.44, 0.06, 0, 0.38, 0, C.dourado, 'y');
  r.prisma(14, 0.36, 0.06, 0, 0.42, 0, C.lilas, 'y');
}

// --- o castelinho

/** O órgão de canos: o console de madeira, o teclado, o banquinho e os canos na paleta. */
function orgao(r: Ref, cores: [string, string]): void {
  r.caixa(2.6, 1.0, 0.9, 0, 0, -0.2, C.roxoEscuro, 0.06);
  r.caixa(2.7, 0.1, 1.0, 0, 1.0, -0.2, C.dourado, 0.03);
  // o teclado (as teclas creme e as roxas), sempre de brinquedo
  r.caixa(2.2, 0.08, 0.32, 0, 0.92, 0.3, C.creme, 0.02);
  for (let i = 0; i < 10; i++) if (i % 7 !== 2 && i % 7 !== 6) r.caixa(0.1, 0.05, 0.18, -0.95 + i * 0.21, 0.99, 0.24, C.roxo, 0.01);
  // o banquinho
  r.caixa(1.4, 0.12, 0.45, 0, 0.5, 1.0, C.roxo, 0.04);
  for (const x of [-0.6, 0.6]) r.caixa(0.1, 0.5, 0.35, x, 0, 1.0, C.madeiraEscura, 0.02);
  // os canos: o mais alto no meio, em duas cores alternadas, com a boquinha e o anel dourado
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x = -1.2 + i * 0.3;
    const meio = Math.abs(i - (n - 1) / 2);
    const alto = 3.6 - meio * 0.42;
    const cor = cores[i % 2];
    const raio = 0.12 - meio * 0.005;
    r.prisma(10, raio, alto, x, 1.1 + alto / 2, -0.4, cor, 'y');
    r.prisma(10, raio + 0.02, 0.06, x, 1.1 + alto, -0.4, C.dourado, 'y');
    r.caixa(raio * 1.1, 0.1, 0.03, x, 1.45, -0.28, C.roxoEscuro, 0.01);
  }
  // a estrela em cima do cano do meio
  r.placa(perfilEstrela(0.18), 0.06, 0, 1.1 + 3.6 + 0.35, -0.4, C.dourado);
}

/** O lustre de velinhas (de brinquedo: a chaminha é uma gota de luz, nada queima). */
function lustre(r: Ref, alto: number): void {
  r.barra([0, alto, 0], [0, alto - 0.8, 0], 0.04, C.dourado);
  r.prisma(16, 0.7, 0.08, 0, alto - 0.85, 0, C.dourado, 'y');
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const x = Math.cos(a) * 0.62;
    const z = Math.sin(a) * 0.62;
    r.prisma(8, 0.05, 0.2, x, alto - 0.72, z, C.creme, 'y');
    bolinha(r, x, alto - 0.56, z, 0.05, C.luz, [1, 1.5, 1], r.d.luz, 0, 6);
  }
}

/** O tapete comprido da porta ao órgão (roxo com a barrinha dourada). */
function passadeira(r: Ref, comp: number): void {
  // (por cima do assoalho, que tem 0,03)
  const y = 0.035;
  r.caixa(1.6, 0.02, comp, 0, y, 0, C.dourado, 0.01);
  r.caixa(1.4, 0.025, comp - 0.2, 0, y + 0.002, 0, C.roxo, 0.01);
  for (let i = 0; i < Math.floor(comp / 1.2); i++) r.placa(perfilEstrela(0.12), 0.01, 0, y + 0.03, -comp / 2 + 0.6 + i * 1.2, C.dourado);
}

/** A moldura do quadro (oval ou retangular), sem o retrato (o retrato é uma malha com a foto). */
function moldura(r: Ref, oval: boolean): void {
  if (oval) bolinha(r, 0, 0, 0, 0.62, C.dourado, [0.85, 1.12, 0.1], undefined, 0, 14);
  else {
    r.caixa(1.1, 1.36, 0.08, 0, -0.68, -0.02, C.dourado, 0.05);
    for (const [x, y] of [
      [-0.55, 0.68],
      [0.55, 0.68],
      [-0.55, -0.68],
      [0.55, -0.68],
    ] as const)
      r.placa(perfilEstrela(0.08), 0.04, x, y, 0.03, C.dourado);
  }
}

/** Onde fica a escada de amostra: do lado de fora da torre, para o lado contrário da sala. */
export const AMOSTRA_ESCADA = (tc: [number, number], F: [number, number]): [number, number] => [tc[0] - F[0] * 6 + 5, tc[1] - F[1] * 6];

/** A escada em caracol da torre: os degraus em volta do poste do meio, até o alto. */
function escadaCaracol(r: Ref, alto: number): void {
  r.barra([0, 0, 0], [0, alto + 0.6, 0], 0.18, C.madeira);
  const passos = Math.round(alto / 0.34);
  for (let i = 0; i < passos; i++) {
    const a = i * 0.62;
    const y = 0.34 + i * 0.34;
    // o degrau: três ripas finas lado a lado (uma tábua, não uma viga), em duas cores alternadas
    const [c, s] = [Math.cos(a), Math.sin(a)];
    for (const k of [-0.13, 0, 0.13]) r.barra([-s * k, y, c * k], [c * 1.15 - s * k, y, s * 1.15 + c * k], 0.1, i % 2 ? C.roxo : C.madeira);
    r.barra([c * 1.12, y, s * 1.12], [c * 1.12, y + 0.7, s * 1.12], 0.035, C.dourado);
  }
}

/**
 * O escorregador em espiral por fora da torre: da janela do alto até o gramado, uma volta e meia
 * em volta da torre (o leito largo dourado e as bordas roxas), com os postes até o chão.
 */
function escorregador(r: Ref, raio: number, alto: number, a0: number): void {
  const n = 54;
  const voltas = 1.5;
  let ant: { p: V3; q: V3; m: V3 } | null = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = a0 + t * voltas * Math.PI * 2;
    const y = alto * (1 - t) + 0.35 * t;
    const em = (rr: number, dy = 0): V3 => [Math.cos(a) * rr, y + dy, Math.sin(a) * rr];
    const atual = { p: em(raio - 0.42, 0.22), q: em(raio + 0.42, 0.22), m: em(raio) };
    if (ant) {
      // o leito (três tiras) e as bordas
      for (const k of [-0.25, 0, 0.25]) {
        const e0: V3 = [Math.cos(a0 + ((i - 1) / n) * voltas * Math.PI * 2) * (raio + k), ant.m[1], Math.sin(a0 + ((i - 1) / n) * voltas * Math.PI * 2) * (raio + k)];
        r.barra(e0, em(raio + k), 0.2, i % 6 < 3 ? C.dourado : C.laranja);
      }
      r.barra(ant.p, atual.p, 0.08, C.roxo);
      r.barra(ant.q, atual.q, 0.08, C.roxo);
    }
    if (i % 9 === 0 && y > 0.6) r.barra(em(raio + 0.5, 0), [Math.cos(a) * (raio + 0.5), 0, Math.sin(a) * (raio + 0.5)], 0.1, C.roxoEscuro);
    ant = atual;
  }
  // a saída: o tapetinho redondo de pousar no gramado
  const af = a0 + voltas * Math.PI * 2 + 0.35;
  r.prisma(14, 0.6, 0.06, Math.cos(af) * (raio + 0.6), 0.03, Math.sin(af) * (raio + 0.6), C.laranja, 'y');
}

// ------------------------------------------------------------------ ligar

function ligar(scene: Scene, plano: PlanoBaile): void {
  const e = window.__brumaluz!;
  const pl = criarPlasticos(scene, 'esboco027b');
  const matCorpo = pl.corVertice(0.3) ?? pl.cor('#ffffff', 0.3);
  const paleta = criarPaletaLuz(scene, 'esboco027b-luz');
  const versoes: Versoes = { vovo: 0, loja: 0, castelo: 0 };
  const salas: Partial<Record<Lugar, Sala>> = {};
  const malhas: Record<Lugar, Mesh[]> = { vovo: [], loja: [], castelo: [] };
  const nos: Record<Lugar, TransformNode[]> = { vovo: [], loja: [], castelo: [] };
  const pes = plano.h + 1;
  /** Fora da camada de brilho da cena (como os móveis da 039): de noite, o plástico borrava. */
  const foraDoBrilho = (m: Mesh) => {
    for (const camada of scene.effectLayers ?? []) (camada as unknown as { addExcludedMesh?(m: Mesh): void }).addExcludedMesh?.(m);
  };
  const bloco = (x: number, y: number, z: number) => e.bloco!(x, y, z);
  const ar = (x: number, y: number, z: number) => !bloco(x, y, z);
  const comTeto = (x: number, z: number) => {
    for (let y = pes + 2; y < pes + 16; y++) if (!ar(x, y, z)) return true;
    return false;
  };

  /**
   * Acha a sala da porta: da célula de fora, `F` para dentro (a frente da porta é o contrário),
   * anda pelas células com ar nos pés e na cabeça e teto em cima, na zona, sem voltar pela parede
   * da porta (nem pelo vão dela).
   */
  function acharSala(fora: [number, number], F: [number, number], zona: { x0: number; z0: number; x1: number; z1: number }): Sala | null {
    const ini: [number, number] = [fora[0] + F[0] * 2, fora[1] + F[1] * 2];
    if (!ar(ini[0], pes, ini[1]) || !comTeto(ini[0], ini[1])) return null;
    const vistos = new Set<string>();
    const fila: Array<[number, number]> = [ini];
    const celulas: Array<[number, number]> = [];
    // a fundura de cada célula a partir da de fora (no eixo de F): a parede da porta fica em 1
    const fundura = (x: number, z: number) => (x - fora[0]) * F[0] + (z - fora[1]) * F[1];
    while (fila.length && celulas.length < 600) {
      const [x, z] = fila.pop()!;
      const k = `${x},${z}`;
      if (vistos.has(k)) continue;
      vistos.add(k);
      if (x < zona.x0 || x > zona.x1 || z < zona.z0 || z > zona.z1) continue;
      if (fundura(x, z) < 2) continue;
      if (!ar(x, pes, z) || !ar(x, pes + 1, z) || !comTeto(x, z)) continue;
      celulas.push([x, z]);
      fila.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
    }
    const melhor = { F, celulas };
    if (melhor.celulas.length < 6) return null;
    const xs = melhor.celulas.map((c) => c[0]);
    const zs = melhor.celulas.map((c) => c[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const z0 = Math.min(...zs);
    const z1 = Math.max(...zs);
    const meio: V3 = [(x0 + x1 + 1) / 2, pes, (z0 + z1 + 1) / 2];
    const W = F[0] !== 0 ? z1 - z0 + 1 : x1 - x0 + 1;
    const D = F[0] !== 0 ? x1 - x0 + 1 : z1 - z0 + 1;
    // a altura de dentro (no meio) e a porta (o vão de ar na parede da frente, contado em cima)
    let pe = 0;
    while (pe < 16 && ar(Math.floor(meio[0]), pes + pe, Math.floor(meio[2]))) pe++;
    let largura = 0;
    let altura = 0;
    const [px, pz] = [fora[0] + F[0], fora[1] + F[1]];
    for (let k = -3; k <= 3; k++) {
      const x = px + (F[0] === 0 ? k : 0);
      const z = pz + (F[0] === 0 ? 0 : k);
      if (ar(x, pes, z)) {
        largura++;
        let h = 0;
        while (h < 8 && ar(x, pes + h, z)) h++;
        altura = Math.max(altura, h);
      }
    }
    return { meio, F, W, D, pe, porta: [largura, altura], fora };
  }

  const zonaW = (l: Lugar) => plano.zonas[l];
  const torre = plano.pontos.torre;
  const tc: [number, number] = [torre[0], torre[2]];
  /** Acha a sala do lugar (e, no castelinho, abre antes a passagem para a torre). */
  /** Para dentro de uma porta cuja frente olha para `dir` (o giro das peças: +z, +x, -z, -x). */
  const paraDentro = (dir: number): [number, number] => {
    const v: Array<[number, number]> = [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ];
    const [x, z] = v[dir & 3];
    return [-x, -z];
  };
  function acharLugar(l: Lugar): Sala | null {
    if (l === 'vovo') {
      const porta = plano.pontos.portas.find((p) => p.vovo);
      return porta ? acharSala([Math.floor(porta.x), Math.floor(porta.z)], paraDentro(porta.dir), zonaW('vovo')) : null;
    }
    if (l === 'loja') {
      // (a loja olha para a praça, a oeste: -x)
      const [x, , z] = plano.pontos.loja;
      return acharSala([Math.floor(x), Math.floor(z)], paraDentro(3), zonaW('loja'));
    }
    // o castelinho: o lampião de abóbora no pé da escada da torre (de noite a torre não fica
    // escura). O vão da sala para a torre fica para a T28: as paredes da parte 1 são protegidas,
    // e o esboço não abre parede nenhuma
    const tx = Math.floor(tc[0]);
    const tz = Math.floor(tc[1]);
    e.editarLote!([{ x: tx + 1, y: pes, z: tz - 1, v: Bloco.LAMPIAO_ABOBORA }]);
    const [x, , z] = plano.pontos.castelo;
    // (o castelinho olha para o bosque, ao norte: -z)
    return acharSala([Math.floor(x), Math.floor(z)], paraDentro(2), zonaW('castelo'));
  }
  /** Os lampiões de abóbora da sala (o bloco de luz do tema): de noite, nunca escuro. */
  function lampioes(l: Lugar, s: Sala): void {
    const lote: Array<{ x: number; y: number; z: number; v: number }> = [];
    const pt = new Planta(s, desenhoNovo());
    const cantos: Array<[number, number]> =
      l === 'vovo'
        ? [
            [-s.W / 2 + 0.5, s.D / 2 - 0.5],
            [-s.W / 2 + 0.5, -s.D / 2 + 0.5],
          ]
        : [
            [-s.W / 2 + 0.5, s.D / 2 - 0.5],
            [s.W / 2 - 0.5, s.D / 2 - 0.5],
            [-s.W / 2 + 0.5, -s.D / 2 + 0.5],
            [s.W / 2 - 0.5, -s.D / 2 + 1.5],
          ];
    for (const [r, f] of cantos) {
      const [x, y, z] = pt.ponto(r, f);
      lote.push({ x: Math.floor(x), y, z: Math.floor(z), v: Bloco.LAMPIAO_ABOBORA });
    }
    // o forro de tábua (a casa da Vovó e a loja não têm: por dentro via-se o oco do telhado); no
    // alto da parede (o pé-direito é a altura da parede); e a fresta entre a parede e o telhado
    // torto, acima da porta, fechada com o tijolo da casa (de dentro via-se a folha de fora)
    if (l !== 'castelo') {
      const alto = l === 'vovo' ? 4 : 5;
      s.pe = alto;
      for (let r = -s.W / 2 - 0.5; r <= s.W / 2 + 0.5; r++)
        for (let f = -s.D / 2 - 0.5; f <= s.D / 2 + 0.5; f++) {
          const [x, , z] = pt.ponto(r, f);
          const borda = Math.abs(r) > s.W / 2 || Math.abs(f) > s.D / 2;
          // (o forro mais escuro que o papel: pinho na casa da Vovó, a tábua roxa na loja)
          if (!borda) lote.push({ x: Math.floor(x), y: pes + alto, z: Math.floor(z), v: l === 'vovo' ? Bloco.TABUAS_PINHO : Bloco.TABUA_ROXA });
          else
            for (let y = pes + 3; y <= pes + alto; y++)
              // (a folhagem da árvore de fora que entrou na parede também: a folha é fofa, passa do
              // bloco, e aparecia na sala como um triângulo verde por cima do papel)
              if (ar(Math.floor(x), y, Math.floor(z)) || bloco(Math.floor(x), y, Math.floor(z)) === Bloco.FOLHAGEM)
                lote.push({ x: Math.floor(x), y, z: Math.floor(z), v: l === 'vovo' ? Bloco.TIJOLO_TORTO : Bloco.TABUA_MUSGO });
        }
    }
    e.editarLote!(lote);
  }

  const malhaDe = (nome: string, d: Pecas, luz: boolean, mat?: StandardMaterial): Mesh | null => {
    if (!d.partes.length) return null;
    const m = new Mesh(nome, scene);
    const vd = d.juntar();
    if (luz) paleta.aplicar(vd);
    vd.applyToMesh(m);
    m.material = mat ?? (luz ? paleta.material : matCorpo);
    m.isPickable = false;
    m.hasVertexAlpha = false;
    foraDoBrilho(m);
    return m;
  };
  const fechar = (l: Lugar, d: Desenho) => {
    for (const [m, luz] of [
      [d.corpo, false],
      [d.luz, true],
    ] as const) {
      const mm = malhaDe(`esboco027b-${l}${luz ? '-luz' : ''}`, m, luz);
      if (mm) malhas[l].push(mm);
    }
  };
  const limpar = (l: Lugar) => {
    for (const m of malhas[l]) m.dispose();
    for (const n of nos[l]) n.dispose();
    malhas[l] = [];
    nos[l] = [];
  };

  // ---------------------------------------------------------------- a luz e o acabamento
  /**
   * A luz do plástico (a mesma conta dos móveis da 039): de dia, cheia; de noite, baixa, como
   * tudo debaixo de teto perto de um lampião aceso. Sem ela, de noite os móveis acendiam como
   * fantasma no escuro da sala.
   */
  let luzAgora = -1;
  const papeis: Array<{ tex: DynamicTexture }> = [];

  /**
   * A vista da festa pela janela (pintada, por dentro do vidro): o céu, o gramado, as abóboras e o
   * varal de lampiões; de noite, o céu azul fundo (nunca preto) com a lua e as estrelinhas. Ela
   * cobre o vidro aceso da parte 1, que de noite borrava de brilho a sala inteira.
   */
  const texJanela = new DynamicTexture('esboco027b-janela', { width: 128, height: 128 }, scene, true);
  let janelaNoite: boolean | null = null;
  function desenharJanela(noite: boolean): void {
    janelaNoite = noite;
    const g = texJanela.getContext() as unknown as CanvasRenderingContext2D;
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
    // o gramado (os morrinhos) e as abóboras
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
    // o varal de lampiões de uma ponta à outra
    g.strokeStyle = noite ? '#a88ad0' : '#6a4a8a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 56);
    g.quadraticCurveTo(64, 78, 128, 56);
    g.stroke();
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const x = t * 128;
      const y = 56 + 4 * 22 * t * (1 - t) + 4;
      g.fillStyle = i % 2 ? '#ffb347' : '#ffd86a';
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
    }
    // o caixilho de madeira (a cruz e a moldura)
    g.fillStyle = '#7a4e2a';
    g.fillRect(0, 0, 128, 7);
    g.fillRect(0, 121, 128, 7);
    g.fillRect(0, 0, 7, 128);
    g.fillRect(121, 0, 7, 128);
    g.fillRect(61, 0, 6, 128);
    g.fillRect(0, 61, 128, 6);
    texJanela.update(false);
  }
  desenharJanela(false);
  // (a cor só pela textura acesa, e a cor emissiva preta: no mapa do brilho ela entra preta e tapa
  // o vidro aceso que fica atrás; com o plástico, a vista brilhava ela mesma)
  const matJanela = new StandardMaterial('esboco027b-janela-mat', scene);
  matJanela.disableLighting = true;
  matJanela.emissiveTexture = texJanela;
  matJanela.emissiveColor = Color3.Black();
  matJanela.diffuseColor = Color3.Black();
  matJanela.specularColor = Color3.Black();
  papeis.push({ tex: texJanela });
  scene.onBeforeRenderObservable.add(() => {
    const h = e.hora ?? 0.42;
    const longe = Math.abs(((h % 1) + 1) % 1 - 0.5);
    const noite = Math.max(0, Math.min(1, (longe - 0.22) / 0.12));
    // (de noite fica em 0,55: a sala morna dos lampiões, nunca escura)
    const luz = (0.55 + 0.45 * (1 - noite)) * 0.92;
    if ((noite > 0.5) !== janelaNoite) desenharJanela(noite > 0.5);
    if (Math.abs(luz - luzAgora) < 0.005) return;
    luzAgora = luz;
    pl.definirLuz(luz);
    for (const p of papeis) p.tex.level = luz;
  });

  /**
   * O papel de parede de cada lugar em cada versão (a recomendada primeiro): o fundo, o desenho
   * miúdo e a cor dele. A versão muda a cara da sala junto com a peça principal.
   */
  type Papel = { fundo: string; risco: string; desenho: 'luas' | 'listras' | 'losangos' };
  const PAPEL: Record<Lugar, [Papel, Papel, Papel]> = {
    vovo: [
      { fundo: '#c9b6e4', risco: '#f3e6b8', desenho: 'luas' },
      { fundo: '#c9d6a6', risco: '#f6ead0', desenho: 'luas' },
      { fundo: '#f2d6b6', risco: '#9a74c4', desenho: 'luas' },
    ],
    loja: [
      { fundo: '#efe2c6', risco: '#b997dc', desenho: 'listras' },
      { fundo: '#cdb8e8', risco: '#f4e6c4', desenho: 'listras' },
      { fundo: '#d4dcb4', risco: '#f0a860', desenho: 'listras' },
    ],
    castelo: [
      { fundo: '#5d4386', risco: '#e8b23a', desenho: 'losangos' },
      { fundo: '#4e6a34', risco: '#f0b04a', desenho: 'losangos' },
      { fundo: '#7a5a3a', risco: '#e8b23a', desenho: 'losangos' },
    ],
  };
  const papelDe: Record<Lugar, { tex: DynamicTexture; mat: StandardMaterial } | null> = { vovo: null, loja: null, castelo: null };
  function texturaDePapel(l: Lugar): DynamicTexture {
    const t = new DynamicTexture(`esboco027b-papel-${l}`, { width: 128, height: 128 }, scene, true);
    const g = t.getContext() as unknown as CanvasRenderingContext2D;
    const p = PAPEL[l][versoes[l]];
    g.fillStyle = p.fundo;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = p.risco;
    g.strokeStyle = p.risco;
    if (p.desenho === 'luas') {
      // as luazinhas e as estrelinhas miúdas, em quincôncio
      for (const [x, y, lua] of [
        [32, 32, true],
        [96, 96, true],
        [96, 32, false],
        [32, 96, false],
      ] as const) {
        if (lua) {
          g.beginPath();
          g.arc(x, y, 10, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = p.fundo;
          g.beginPath();
          g.arc(x + 5, y - 3, 9, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = p.risco;
        } else {
          g.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const r = i % 2 ? 3.5 : 8;
            g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          }
          g.fill();
        }
      }
    } else if (p.desenho === 'listras') {
      // as listras lilás finas e uma estrelinha entre elas
      for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 10, 128);
      for (const [x, y] of [
        [21, 30],
        [85, 94],
      ]) {
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 ? 3 : 7;
          g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        g.fill();
      }
    } else {
      // os losangos dourados finos (o papel do castelinho)
      // (quatro por bloco: miúdos, como papel de parede; um losango por bloco parecia azulejo)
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
    t.update(false);
    t.wrapU = 1;
    t.wrapV = 1;
    return t;
  }

  /**
   * O acabamento da sala (as paredes da parte 1 são protegidas: nada é trocado, as peças vão na
   * frente delas): em cada célula de parede, o papel de parede (de 1 para cima) e a meia-parede de
   * madeira com o friso (embaixo); as janelas ficam à mostra, com a cortininha; os vãos (a porta)
   * ficam abertos. E o assoalho de outro tom por cima do chão.
   */
  function acabamento(l: Lugar, s: Sala, pt: Planta, d: Desenho): void {
    const madeira = l === 'castelo' ? C.madeiraEscura : C.madeira;
    const assoalho: [string, string] = l === 'vovo' ? ['#b98a52', '#a87a46'] : l === 'loja' ? ['#c9a06a', '#b8905c'] : ['#8a5a3a', '#7c5034'];
    // o assoalho: as tábuas de lado a lado, em dois tons alternados
    const tabuas = Math.round(s.D / 0.45);
    for (let i = 0; i < tabuas; i++) {
      const f = -s.D / 2 + (i + 0.5) * (s.D / tabuas);
      // (sem fresta entre as tábuas: de noite a fresta mostrava o chão claro de baixo, em risco aceso)
      pt.ref(0, f, 'porta').caixa(s.W, 0.03, s.D / tabuas + 0.002, 0, 0, 0, assoalho[i % 2], 0.01);
    }
    // o forro de madeira escura com as vigas (cobre o que houver em cima: a folha de uma árvore
    // que entra no telhado não aparece mais)
    // (o forro sempre mais escuro que o papel: madeira escura na Vovó, lilás fundo na loja)
    // (o do castelinho, roxo médio: o roxo-escuro, de noite, ficava quase preto)
    const forro = l === 'castelo' ? '#6a4c94' : l === 'loja' ? '#8a6ab8' : C.madeiraEscura;
    pt.ref(0, 0, 'porta').caixa(s.W, 0.04, s.D, 0, s.pe - 0.04, 0, forro, 0.01);
    // a moldura de madeira no encontro da parede com o forro, em volta da sala (o acabamento, e
    // tapa as folhinhas pontudas da árvore de fora que passam do bloco)
    const sanca = l === 'castelo' ? C.dourado : C.madeiraEscura;
    for (const [r, f, olha, n] of [
      [0, s.D / 2, 'porta', s.W],
      [0, -s.D / 2, 'fundo', s.W],
      [s.W / 2, 0, 'esq', s.D],
      [-s.W / 2, 0, 'dir', s.D],
    ] as const) {
      pt.ref(r, f, olha).caixa(n, 0.34, 0.3, 0, s.pe - 0.34, 0.15, sanca, 0.03);
      pt.ref(r, f, olha).caixa(n, 0.06, 0.36, 0, s.pe - 0.4, 0.18, C.madeira, 0.02);
    }
    const vigas = Math.max(2, Math.round(s.D / 1.6));
    for (let i = 0; i < vigas; i++) {
      const f = -s.D / 2 + ((i + 0.5) * s.D) / vigas;
      pt.ref(0, f, 'porta').caixa(s.W, 0.16, 0.18, 0, s.pe - 0.2, 0, l === 'castelo' ? C.madeiraEscura : C.madeira, 0.03);
    }
    // as paredes: célula a célula, do lado de fora do retângulo da sala
    type Grupo = { pos: number[]; nor: number[]; uv: number[]; idx: number[] };
    const papel: Grupo = { pos: [], nor: [], uv: [], idx: [] };
    const vidros: Grupo = { pos: [], nor: [], uv: [], idx: [] };
    const quad = (g: Grupo, a: V3, b: V3, c: V3, dd: V3, n: [number, number]) => {
      const k = g.pos.length / 3;
      g.pos.push(...a, ...b, ...c, ...dd);
      for (let i = 0; i < 4; i++) g.nor.push(n[0], 0, n[1]);
      // (a textura de canvas vem de cabeça para baixo: o v cresce para baixo)
      g.uv.push(0, 1, 1, 1, 1, 0, 0, 0);
      g.idx.push(k, k + 2, k + 1, k, k + 3, k + 2, k, k + 1, k + 2, k, k + 2, k + 3);
    };
    const malhaDe = (g: Grupo, nome: string): Mesh => {
      const m = new Mesh(nome, scene);
      const vd = new VertexData();
      vd.positions = g.pos;
      vd.normals = g.nor;
      vd.uvs = g.uv;
      vd.indices = g.idx;
      vd.applyToMesh(m);
      m.isPickable = false;
      malhas[l].push(m);
      return m;
    };
    const { pos } = papel;
    const lados: Array<{ olha: 'porta' | 'fundo' | 'dir' | 'esq'; fixo: number; eixo: 'r' | 'f'; n: number }> = [
      { olha: 'porta', fixo: s.D / 2, eixo: 'r', n: s.W },
      { olha: 'fundo', fixo: -s.D / 2, eixo: 'r', n: s.W },
      { olha: 'esq', fixo: s.W / 2, eixo: 'f', n: s.D },
      { olha: 'dir', fixo: -s.W / 2, eixo: 'f', n: s.D },
    ];
    const janelas = new Set<number>([Bloco.JANELA_TORTA, Bloco.JANELA_TORTA_ACESA, Bloco.VIDRO]);
    for (const L of lados) {
      for (let i = 0; i < L.n; i++) {
        const c = -L.n / 2 + i + 0.5;
        const [r, f] = L.eixo === 'r' ? [c, L.fixo] : [L.fixo, c];
        // a célula da parede (meio bloco para fora da sala)
        const fora = 0.5;
        const [rp, fp] = L.eixo === 'r' ? [r, f + Math.sign(f) * fora] : [r + Math.sign(r) * fora, f];
        const [wx, , wz] = pt.ponto(rp, fp);
        const [nx, nz] = pt.vetor(L.olha);
        const ref = pt.ref(r - (L.eixo === 'f' ? Math.sign(r) * 0.03 : 0), f - (L.eixo === 'r' ? Math.sign(f) * 0.03 : 0), L.olha);
        for (let y = 0; y < s.pe; y++) {
          const b = bloco(Math.floor(wx), pes + y, Math.floor(wz));
          if (!b) continue;
          if (janelas.has(b)) {
            // a cortininha da janela (as duas folhas franzidas e a sanefa), na paleta
            for (const sx of [-1, 1]) ref.caixa(0.16, 0.9, 0.04, sx * 0.44, y + 0.05, 0.04, l === 'castelo' ? C.dourado : C.laranja, 0.02);
            ref.caixa(1.0, 0.14, 0.06, 0, y + 0.92, 0.05, l === 'vovo' ? C.roxo : C.oliva, 0.02);
            // a vista da festa no vidro (cobre o vidro aceso, sem borrão de brilho)
            quad(vidros, ref.mundo(-0.5, y, 0.015), ref.mundo(0.5, y, 0.015), ref.mundo(0.5, y + 1, 0.015), ref.mundo(-0.5, y + 1, 0.015), [nx, nz]);
            continue;
          }
          if (y === 0) {
            // a meia-parede de madeira e o friso
            ref.caixa(1.0, 0.95, 0.04, 0, 0, 0.0, madeira, 0.01);
            ref.caixa(1.0, 0.06, 0.07, 0, 0.92, 0.01, C.madeiraEscura, 0.02);
            ref.caixa(1.0, 0.1, 0.06, 0, 0, 0.01, C.madeiraEscura, 0.01);
            continue;
          }
          // o papel: de y a y+1 (da meia-parede para cima), o desenho repetindo a cada bloco
          const a = ref.mundo(-0.5, y, 0.0);
          const bb = ref.mundo(0.5, y, 0.0);
          const cc = ref.mundo(0.5, y + 1, 0.0);
          const dd = ref.mundo(-0.5, y + 1, 0.0);
          quad(papel, a, bb, cc, dd, [nx, nz]);
        }
      }
    }
    if (vidros.pos.length) {
      // (fica na camada do brilho, de material apagado: tapa o vidro aceso que está atrás)
      const m = malhaDe(vidros, `esboco027b-janelas-${l}`);
      m.material = matJanela;
    }
    if (pos.length) {
      const m = malhaDe(papel, `esboco027b-papel-${l}`);
      const tex = texturaDePapel(l);
      const mat = new StandardMaterial(`esboco027b-papel-mat-${l}`, scene);
      mat.disableLighting = true;
      mat.emissiveTexture = tex;
      mat.emissiveColor = Color3.Black();
      mat.diffuseColor = Color3.Black();
      mat.specularColor = Color3.Black();
      tex.level = luzAgora > 0 ? luzAgora : 0.92;
      // (o papel de antes sai junto: a versão trocou)
      const antes = papelDe[l];
      if (antes) {
        antes.mat.dispose();
        antes.tex.dispose();
        const k = papeis.findIndex((p) => p.tex === antes.tex);
        if (k >= 0) papeis.splice(k, 1);
      }
      papelDe[l] = { tex, mat };
      papeis.push({ tex });
      m.material = mat;
      foraDoBrilho(m);
    }
    void d;
  }

  // ---------------------------------------------------------------- a casa da vovó
  /** O sofá da 039 nas cores do tema (as do sofá coral trocadas) e a estampa por cima. */
  const SOFAS: Array<{ cor: string; escuro: string; almofada: string; estampa: 'estrela' | 'lua' | 'bolinha'; enfeite: string }> = [
    { cor: '#8a5cc4', escuro: '#6a4596', almofada: C.laranja, estampa: 'estrela', enfeite: C.dourado },
    { cor: '#6f8c3a', escuro: '#56702c', almofada: C.roxo, estampa: 'lua', enfeite: C.laranja },
    { cor: '#e8893a', escuro: '#c86c22', almofada: C.roxo, estampa: 'bolinha', enfeite: C.roxo },
  ];
  function sofaDoTema(r: Ref, v: 0 | 1 | 2): void {
    const s = SOFAS[v];
    const vd = montarModeloMovel(Bloco.SOFA).corpo!;
    const c = new VertexData();
    c.positions = Array.from(vd.positions!);
    c.normals = Array.from(vd.normals!);
    c.indices = Array.from(vd.indices!);
    const cor = Array.from(vd.colors!);
    const troca = (de: string, para: string) => {
      const a = Color3.FromHexString(de);
      const b = Color3.FromHexString(para);
      for (let i = 0; i < cor.length; i += 4)
        if (Math.abs(cor[i] - a.r) + Math.abs(cor[i + 1] - a.g) + Math.abs(cor[i + 2] - a.b) < 0.06) {
          cor[i] = b.r;
          cor[i + 1] = b.g;
          cor[i + 2] = b.b;
        }
    };
    troca('#ef7b63', s.cor);
    troca('#cf5c47', s.escuro);
    troca('#f5d06a', s.almofada);
    c.colors = cor;
    r.por(c);
    // a estampa nas almofadas do encosto (e na frente do assento)
    for (const x of [-0.42, 0.42])
      for (const [dx, dy] of [
        [-0.18, 0.95],
        [0.18, 0.95],
        [0, 0.75],
      ] as const) {
        const px = x + dx;
        const z = (-0.18 + 0.115) * 1.1 + 0.01;
        const y = dy * 1.3;
        if (s.estampa === 'estrela') r.placa(perfilEstrela(0.065), 0.02, px, y, z, s.enfeite);
        else if (s.estampa === 'lua') r.placa(perfilCrescente(0.07), 0.02, px, y, z, s.enfeite);
        else r.prisma(10, 0.05, 0.02, px, y, z, s.enfeite, 'z');
      }
  }

  function vovo(): void {
    const s = salas.vovo;
    if (!s) return;
    limpar('vovo');
    const d = desenhoNovo();
    const pt = new Planta(s, d);
    const fundo = s.D / 2;
    const lado = s.W / 2;
    acabamento('vovo', s, pt, d);
    lareiraECaldeirao(pt.ref(0, fundo - 0.55, 'porta'), s.pe);
    prateleiras(pt.ref(-lado + 1.4, fundo - 0.25, 'porta'));
    relogioDeLua(pt.ref(lado - 1.0, fundo - 0.3, 'porta'));
    vassouraNaParede(pt.ref(-lado + 0.05, 0.45, 'dir'));
    // o sofá encostado na parede da direita, olhando para o meio da sala
    const rSofa = pt.ref(lado - 0.62, -0.25, 'esq');
    sofaDoTema(rSofa, versoes.vovo);
    tapeteRedondo(pt.ref(0.2, -0.3, 'porta'), 1.2, C.laranja, C.roxo);
    mesinhaDoCha(pt.ref(lado - 0.7, -s.D / 2 + 0.75, 'esq'));
    luminariaAbobora(pt.ref(0, 0, 'porta'), s.pe - 0.05);
    fechar('vovo', d);
    // o Tufinho dormindo enroladinho no assento de lá do sofá (o mesmo gatinho da varanda)
    const tuf = montarBicho(scene, 'esboco027b-tufinho', desenhoTufinho(), matCorpo);
    const [x, y, z] = pt.ponto(lado - 0.62, -0.25 + 0.42 * 1.0, 0.64 * 1.0);
    tuf.raiz.position.set(x, y, z);
    const [vx, vz] = pt.vetor('esq');
    tuf.raiz.rotation.y = Math.atan2(vx, vz) + 0.5;
    nos.vovo.push(tuf.raiz);
    malhas.vovo.push(...tuf.malhas);
    tuf.malhas.forEach(foraDoBrilho);
  }

  // ---------------------------------------------------------------- a loja de fantasias
  function loja(): void {
    const s = salas.loja;
    if (!s) return;
    limpar('loja');
    const d = desenhoNovo();
    const pt = new Planta(s, d);
    acabamento('loja', s, pt, d);
    const fundo = s.D / 2;
    const lado = s.W / 2;
    // (a loja é grande, 13 × 13: as peças um tico maiores que o natural e mais perto do meio, como
    // os brinquedos da Vila; nada no caminho da porta ao espelho)
    espelhoMagico(pt.ref(0, fundo - 0.3, 'porta', 0, 1.3), versoes.loja);
    paredeDeChapeus(pt.ref(-2.8, fundo - 0.05, 'porta'), false);
    paredeDeChapeus(pt.ref(2.8, fundo - 0.05, 'porta'), true);
    provador(pt.ref(-lado + 1.0, fundo - 2.3, 'dir', 0, 1.2));
    mascaras(pt.ref(-lado + 0.06, -1.2, 'dir', 0, 1.3));
    araraDeCapas(pt.ref(lado - 1.2, -1.6, 'esq', 0, 1.25));
    araraDeLencois(pt.ref(lado - 1.2, 2.2, 'esq', 0, 1.25));
    estanteDeChapeus(pt.ref(-2.8, -2.4, 'porta', 0, 1.3));
    estanteDeChapeus(pt.ref(-2.6, 2.2, 'porta', 0, 1.2));
    balcao(pt.ref(lado - 2.4, -lado + 1.6, 'esq', 0, 1.2));
    pufe(pt.ref(1.0, 0.2, 'porta', 0, 1.15));
    pufe(pt.ref(-0.8, 1.0, 'porta', 0, 1.15));
    tapeteRedondo(pt.ref(0, 0.6, 'porta'), 2.0, C.roxo, C.laranja);
    fechar('loja', d);
  }

  // ---------------------------------------------------------------- o castelinho
  const MORADORES: Array<{ id: string; pele: number; cabelo: number; cor: number }> = [
    { id: 'conde-dudu', pele: 1, cabelo: 1, cor: 0 },
    { id: 'vovo-zuleica', pele: 1, cabelo: 6, cor: 0 },
    { id: 'lulu-fantasma', pele: 3, cabelo: 4, cor: 0 },
    { id: 'bento-peludo', pele: 4, cabelo: 0, cor: 0 },
  ];
  function retrato(l: Lugar, i: number, r: Ref, oval: boolean): void {
    const m = MORADORES[i];
    const canvas = document.createElement('canvas');
    const ap: Aparencia = { ...aparenciaPadrao(), pele: m.pele, cabeloEstilo: m.cabelo, fantasia: { id: m.id, cor: m.cor } };
    // (o rosto e o chapéu: no busto, o morador ficava pequeno no meio do quadro)
    fotografarBoneco(canvas, ap, 'cabeca', 256);
    // o quadro pintado: o fundo creme no feitio da moldura (o oval com o dourado em volta, que
    // emenda na moldura) e o morador por cima
    const quadro = document.createElement('canvas');
    quadro.width = 256;
    quadro.height = 320;
    const tex = new DynamicTexture(`esboco027b-retrato-${i}`, quadro, scene, false);
    const mat = new StandardMaterial(`esboco027b-retrato-mat-${i}`, scene);
    mat.diffuseTexture = tex;
    mat.emissiveColor = new Color3(0.35, 0.3, 0.4);
    mat.specularColor = Color3.Black();
    mat.diffuseColor = new Color3(1, 1, 1);
    tex.hasAlpha = false;
    const malha = new Mesh(`esboco027b-retrato-${i}`, scene);
    const vd = new VertexData();
    // (por dentro da moldura: o oval tem ±0,53 × ±0,69; o retangular, ±0,55 × ±0,68). O oval é
    // um leque de triângulos no feitio do oval, deixando um aro dourado à mostra; o retângulo,
    // dois triângulos
    const w = oval ? 0.45 : 0.5;
    const h = oval ? 0.61 : 0.63;
    const contorno: Array<[number, number]> = oval
      ? Array.from({ length: 28 }, (_, k) => [Math.cos((k / 28) * Math.PI * 2), Math.sin((k / 28) * Math.PI * 2)] as [number, number])
      : [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ];
    const pts: Array<[number, number]> = [[0, 0], ...contorno];
    vd.positions = pts.flatMap(([u, v]) => r.mundo(u * w, v * h, 0.08));
    const [nx, , nz] = r.mundo(0, 0, 1);
    const [cx, , cz] = r.mundo(0, 0, 0);
    vd.normals = pts.flatMap(() => [nx - cx, 0, nz - cz]);
    // (o canvas vem de cabeça para baixo: o v cresce para baixo; antes o morador ficava de ponta-cabeça)
    vd.uvs = pts.flatMap(([u, v]) => [0.5 + u / 2, 0.5 - v / 2]);
    const idx: number[] = [];
    for (let k = 1; k <= contorno.length; k++) {
      const k2 = (k % contorno.length) + 1;
      idx.push(0, k, k2, 0, k2, k);
    }
    vd.indices = idx;
    vd.applyToMesh(malha);
    malha.material = mat;
    malha.isPickable = false;
    foraDoBrilho(malha);
    malhas[l].push(malha);
    // a foto chega depois (o estúdio desenha na fila): atualiza a textura algumas vezes
    let n = 0;
    const atualizar = () => {
      const g = quadro.getContext('2d');
      if (g) {
        const [W, H] = [quadro.width, quadro.height];
        // o fundo do quadro: o creme morno, com um degradê manso para o lilás embaixo (o feitio
        // do oval quem dá é a malha)
        const fundo = g.createLinearGradient(0, 0, 0, H);
        fundo.addColorStop(0, '#f8e8c4');
        fundo.addColorStop(1, '#dccbef');
        g.fillStyle = fundo;
        g.fillRect(0, 0, W, H);
        if (canvas.width > 1) {
          const k = Math.min((W * 0.86) / canvas.width, (H * 0.78) / canvas.height);
          const [cw, ch] = [canvas.width * k, canvas.height * k];
          g.drawImage(canvas, (W - cw) / 2, H - ch - H * 0.08, cw, ch);
        }
      }
      tex.update(false);
      if (++n < 12) setTimeout(atualizar, 400);
    };
    setTimeout(atualizar, 400);
  }

  function castelo(): void {
    const s = salas.castelo;
    if (!s) return;
    limpar('castelo');
    const d = desenhoNovo();
    const pt = new Planta(s, d);
    acabamento('castelo', s, pt, d);
    const fundo = s.D / 2;
    const lado = s.W / 2;
    const v = versoes.castelo;
    const cores: [string, string] = v === 1 ? [PALETA.oliva, PALETA.laranja] : v === 2 ? [PALETA.dourado, PALETA.roxo] : [PALETA.roxo, PALETA.dourado];
    orgao(pt.ref(0, fundo - 0.7, 'porta'), cores);
    passadeira(pt.ref(0, -0.6, 'porta'), s.D - 2.4);
    lustre(pt.ref(0, -0.5, 'porta'), s.pe - 0.05);
    // os quadros dos moradores nas paredes do lado (dois de cada lado), na altura dos olhos
    const oval = v !== 2;
    const quadros: Array<[number, number, 'dir' | 'esq']> = [
      [-lado + 0.06, -1.6, 'dir'],
      [-lado + 0.06, 1.8, 'dir'],
      [lado - 0.06, -0.2, 'esq'],
      [lado - 0.06, 2.6, 'esq'],
    ];
    quadros.forEach(([r, f, olha], i) => {
      // (os quadros grandes, de ver da porta: o castelinho tem as paredes altas)
      const rr = pt.ref(r, f, olha, 2.1, 1.45);
      moldura(rr, oval);
      retrato('castelo', i, rr, oval);
    });
    fechar('castelo', d);
    // a torre: a escada em caracol por dentro e o escorregador em espiral por fora (no mundo)
    const dt = desenhoNovo();
    const pTorre: PecaVila = { tipo: 'banco', x: tc[0], y: pes, z: tc[1], dir: 0 };
    escadaCaracol(new Ref(dt, pTorre), 10.5);
    // a mesma escada, de amostra, no gramado do lado do castelinho (por dentro da torre, de 3 × 3,
    // ela não se vê: a foto é desta)
    const [ax, az] = AMOSTRA_ESCADA(tc, s.F);
    escadaCaracol(new Ref(dt, { tipo: 'banco', x: ax, y: pes, z: az, dir: 0 }), 4.2);
    // a saída do escorregador sai do lado de fora da torre (o raio dela é ~2,5)
    escorregador(new Ref(dt, pTorre), 3.3, 11.4, Math.atan2(s.F[1], s.F[0]) + Math.PI);
    fechar('castelo', dt);
  }

  const api: Esboco027b = {
    pronto: true,
    salas,
    preparar(l) {
      if (!salas[l]) {
        const s = acharLugar(l);
        if (!s) return null;
        salas[l] = s;
        lampioes(l, s);
      }
      if (l === 'vovo') vovo();
      else if (l === 'loja') loja();
      else castelo();
      return salas[l] ?? null;
    },
    versoes,
    versao(l, n) {
      versoes[l] = n;
      if (l === 'vovo') vovo();
      else if (l === 'loja') loja();
      else castelo();
    },
    custo() {
      const out = {} as Record<Lugar, { malhas: number; triangulos: number }>;
      for (const l of ['vovo', 'loja', 'castelo'] as const)
        out[l] = { malhas: malhas[l].length, triangulos: malhas[l].reduce((s, m) => s + m.getTotalIndices() / 3, 0) };
      return out;
    },
  };
  window.__dentro027b = api;
}
