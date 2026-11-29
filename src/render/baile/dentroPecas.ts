/**
 * As peças de dentro dos três lugares da Noite das Fantasias (spec 027, parte 2, T26 a T28): a
 * sala da Vovó, a Loja de Fantasias e o Castelinho. São as mesmas da folha aprovada (o esboço da
 * T25, versão A), no jeito das peças da festa (`render/vila/ref.ts`, as bolinhas e as abóboras de
 * `./pecas`), em duas cores da paleta fixa alternadas (nunca na ordem do arco-íris).
 *
 * Cada função desenha na origem do `Ref` (y = o chão da sala; +z local = a frente da peça).
 */
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { V3 } from '../solidos';
import { dadosPlaca } from '../formas';
import { perfilEstrela, type Desenho, type Ref } from '../vila/ref';
import { perfilCrescente } from '../moveis/pecas';
import { VOLTAS_ESCADA } from '../../jogo/torreBaile';
import type { PecaBaile } from '../../world/noiteFantasias';
import { abobora, bolinha, CORES, refDaPeca } from './pecas';

const C = CORES;
/** A paleta fixa do tema (sempre em duas cores alternadas). */
export const PALETA = { roxo: C.roxo, laranja: C.laranja, oliva: C.oliva, dourado: C.dourado } as const;

// ------------------------------------------------------------------ a casa da Vovó

/** O potinho (o vidrinho com tampa). */
export function potinho(r: Ref, x: number, y: number, z: number, cor: string, tampa: string, alto = 0.22): void {
  r.prisma(8, 0.075, alto, x, y + alto / 2, z, cor, 'y');
  r.prisma(8, 0.082, 0.05, x, y + alto + 0.02, z, tampa, 'y');
  r.prisma(8, 0.03, 0.03, x, y + alto + 0.06, z, tampa, 'y');
}

/** Os tijolinhos de uma parede de lareira (fileiras desencontradas, dois tons, o rejunte atrás). */
function tijolinhos(r: Ref, x0: number, x1: number, y0: number, y1: number, z: number): void {
  r.caixa(x1 - x0, y1 - y0, 0.06, (x0 + x1) / 2, y0, z - 0.03, '#efdcc0', 0.01);
  const T = 0.3;
  const A = 0.15;
  // (5ª rodada do portão: cada fileira vai de ponta a ponta, sem o pedacinho de rejunte claro na
  // beira (o tijolo curto da ponta se junta ao vizinho), e a última fileira chega ao alto: as
  // pontas de rejunte desencontradas viravam uma borda branca serrilhada na quina da chaminé)
  let k = 0;
  for (let y = y0 + 0.01; y + 0.06 <= y1; y += A + 0.02, k++) {
    const h = Math.min(A, y1 - y);
    const desl = k % 2 ? T / 2 : 0;
    const fila: Array<[number, number, number]> = [];
    for (let x = x0 - desl; x < x1; x += T + 0.02) {
      const a = Math.max(x0, x);
      const b = Math.min(x1, x + T);
      if (b > a) fila.push([a, b, x]);
    }
    // a pontinha curta (ou o vão de rejunte) de cada ponta vai para o tijolo vizinho
    if (fila.length > 1 && fila[0][1] - fila[0][0] < 0.06) fila.splice(0, 1);
    if (fila.length > 1 && fila[fila.length - 1][1] - fila[fila.length - 1][0] < 0.06) fila.pop();
    if (fila.length) {
      fila[0][0] = x0;
      fila[fila.length - 1][1] = x1;
    }
    for (const [a, b, x] of fila) {
      const cor = (Math.round(x * 7) + k) % 3 === 0 ? '#b4552c' : '#c96a3a';
      r.caixa(b - a, h, 0.05, (a + b) / 2, y, z + 0.02, cor, 0.015);
    }
  }
}

/**
 * A lareira de tijolinho (com relevo, a cornija de madeira e a chaminé até o forro) e o caldeirão
 * grande no fogo manso de brinquedo (as chaminhas redondas e as lenhas; nada queima). As chaminhas
 * vão no `luz` (acesas de dia e de noite, sem halo: a malha das luzes não espalha luz).
 */
export function lareiraECaldeirao(r: Ref, alto = 4): void {
  r.caixa(2.6, 0.16, 1.2, 0, 0, 0.1, '#d8cdbd', 0.04);
  for (const s of [-1, 1]) {
    r.caixa(0.5, 1.5, 0.62, s * 1.0, 0.16, -0.2, '#c96a3a', 0.02);
    tijolinhos(r, s * 1.0 - 0.25, s * 1.0 + 0.25, 0.16, 1.66, 0.11);
  }
  r.caixa(2.5, 0.42, 0.62, 0, 1.66, -0.2, '#c96a3a', 0.02);
  tijolinhos(r, -1.25, 1.25, 1.66, 2.08, 0.11);
  r.caixa(1.6, alto - 2.3, 0.5, 0, 2.3, -0.3, '#c96a3a', 0.02);
  tijolinhos(r, -0.8, 0.8, 2.3, alto - 0.02, -0.05);
  // a cornija de madeira, com a velinha e o potinho
  r.caixa(2.8, 0.12, 0.8, 0, 2.08, -0.12, C.madeira, 0.03);
  r.caixa(2.9, 0.05, 0.85, 0, 2.2, -0.12, C.madeiraEscura, 0.02);
  potinho(r, -1.05, 2.25, 0.05, PALETA.roxo, C.dourado, 0.2);
  r.prisma(8, 0.05, 0.22, 1.05, 2.36, 0.05, C.creme, 'y');
  bolinha(r, 1.05, 2.53, 0.05, 0.04, C.luz, [1, 1.5, 1], r.d.luz, 0, 6);
  // a boca da lareira: o fundo de tijolo escuro manso (nunca preto)
  r.caixa(1.5, 1.5, 0.06, 0, 0.16, -0.48, '#7a4a3a', 0.02);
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
    bolinha(r, x, 0.34 + k, z, k, cor, [0.8, 1.6, 0.8], r.d.luz, 0, 8);
  for (const s of [-1, 1]) r.barra([s * 0.45, 0.16, 0.05], [s * 0.35, 0.62, 0.05], 0.06, C.ferro);
  // o caldeirão: o bojo, a borda e as perninhas
  bolinha(r, 0, 0.98, 0.05, 0.5, C.ferro, [1, 0.82, 1], undefined, 0, 14);
  r.prisma(16, 0.46, 0.1, 0, 1.34, 0.05, C.roxoEscuro, 'y');
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.3;
    r.barra([Math.cos(a) * 0.3, 0.72, 0.05 + Math.sin(a) * 0.3], [Math.cos(a) * 0.36, 0.6, 0.05 + Math.sin(a) * 0.36], 0.07, C.roxoEscuro);
  }
  // a poção de suco (lilás) e as bolhas (roxo e dourado, alternados)
  r.prisma(16, 0.4, 0.04, 0, 1.35, 0.05, '#b895e0', 'y');
  const bolhas: Array<[number, number, number, string]> = [
    [-0.16, 1.41, 0.12, PALETA.dourado],
    [0.14, 1.44, -0.05, PALETA.roxo],
    [0.02, 1.48, 0.2, PALETA.dourado],
    [-0.05, 1.59, -0.02, PALETA.roxo],
    [0.1, 1.72, 0.12, PALETA.dourado],
  ];
  for (const [x, y, z, cor] of bolhas) bolinha(r, x, y, z + 0.05, 0.07, cor, [1, 1, 1], undefined, 0, 6);
  r.barra([0.28, 1.32, 0.1], [0.5, 1.9, -0.1], 0.06, C.madeira);
}

/** As prateleiras de potinhos (três tábuas; cada uma em duas cores da paleta, alternadas). */
export function prateleiras(r: Ref): void {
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
  r.caixa(0.5, 0.08, 0.32, 0.4, 2.1, 0, C.oliva, 0.02);
  r.caixa(0.46, 0.02, 0.3, 0.4, 2.18, 0, C.creme, 0);
}

/** O relógio de lua (de pé): o mostrador com a lua crescente e o pêndulo de estrela. */
export function relogioDeLua(r: Ref): void {
  r.caixa(0.62, 0.12, 0.42, 0, 0, 0, C.madeiraEscura, 0.03);
  r.caixa(0.52, 1.7, 0.36, 0, 0.12, 0, C.madeira, 0.04);
  r.caixa(0.62, 0.12, 0.42, 0, 1.82, 0, C.madeiraEscura, 0.03);
  r.prisma(16, 0.22, 0.04, 0, 1.55, 0.2, C.creme, 'z');
  r.placa(perfilCrescente(0.13), 0.03, 0.03, 1.54, 0.23, C.dourado);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    r.prisma(6, 0.022, 0.02, Math.cos(a) * 0.17, 1.55 + Math.sin(a) * 0.17, 0.225, C.roxo, 'z');
  }
  r.caixa(0.32, 0.8, 0.02, 0, 0.45, 0.185, C.roxoEscuro, 0.02);
  r.barra([0, 1.18, 0.2], [0, 0.72, 0.2], 0.02, C.dourado);
  r.placa(perfilEstrela(0.09), 0.03, 0, 0.66, 0.2, C.dourado);
  r.placa(perfilCrescente(0.12), 0.05, 0, 2.08, 0, C.dourado);
}

/** O chapéu de bruxa (o cone em degraus, a aba e a fita). */
export function chapeuDeBruxa(r: Ref, x: number, y: number, z: number, cor: string, fita: string, k = 1): void {
  r.prisma(14, 0.3 * k, 0.04 * k, x, y, z, cor, 'y');
  for (let i = 0; i < 5; i++) r.prisma(12, (0.17 - i * 0.032) * k, 0.1 * k, x + i * 0.012 * k, y + (0.07 + i * 0.09) * k, z, cor, 'y');
  r.prisma(14, 0.175 * k, 0.05 * k, x, y + 0.06 * k, z, fita, 'y');
}

/** A vassoura pendurada na parede nos dois ganchinhos, e o chapéu da Vovó no gancho do lado. */
export function vassouraNaParede(r: Ref): void {
  for (const x of [-0.45, 0.45]) {
    r.caixa(0.1, 0.1, 0.12, x, 1.45, -0.04, C.madeiraEscura, 0.02);
    r.barra([x, 1.5, 0.02], [x, 1.62, 0.1], 0.03, C.dourado);
  }
  r.barra([-0.75, 1.55, 0.12], [0.45, 1.62, 0.12], 0.06, C.madeira);
  r.barra([0.45, 1.62, 0.12], [0.75, 1.58, 0.12], 0.06, C.madeira);
  for (let i = 0; i < 5; i++) r.barra([0.72, 1.6, 0.12], [1.1, 1.32 + i * 0.07, 0.08 + (i % 2) * 0.06], 0.055, C.dourado);
  r.caixa(0.08, 0.14, 0.16, 0.74, 1.52, 0.12, C.laranja, 0.03);
  chapeuDeBruxa(r, -0.45, 1.62, 0.18, C.roxo, C.dourado, 0.8);
}

/** A mesinha redonda com a chaleira dourada e a xícara. */
export function mesinhaDoCha(r: Ref): void {
  r.prisma(12, 0.32, 0.06, 0, 0.62, 0, C.madeira, 'y');
  r.barra([0, 0.06, 0], [0, 0.6, 0], 0.08, C.madeiraEscura);
  r.prisma(10, 0.2, 0.05, 0, 0.03, 0, C.madeiraEscura, 'y');
  bolinha(r, 0, 0.77, 0, 0.12, C.dourado, [1, 0.8, 1], undefined, 0, 8);
  r.barra([0.1, 0.76, 0], [0.2, 0.84, 0], 0.035, C.dourado);
  r.barra([-0.12, 0.8, 0], [-0.17, 0.76, 0], 0.04, C.dourado);
  r.prisma(8, 0.03, 0.03, 0, 0.88, 0, C.roxo, 'y');
  r.prisma(8, 0.05, 0.07, -0.18, 0.69, 0.12, C.creme, 'y');
}

/** O tapete redondo (a borda dourada, o anel e o miolo; as estrelinhas). */
export function tapeteRedondo(r: Ref, raio: number, a: string, b: string): void {
  const y = 0.035;
  r.prisma(18, raio, 0.02, 0, y + 0.01, 0, C.dourado, 'y');
  r.prisma(18, raio - 0.1, 0.025, 0, y + 0.012, 0, a, 'y');
  r.prisma(18, raio * 0.55, 0.03, 0, y + 0.014, 0, b, 'y');
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3;
    r.placa(perfilEstrela(0.08), 0.01, Math.cos(t) * raio * 0.75, y + 0.035, Math.sin(t) * raio * 0.75, C.dourado);
  }
}

/** A abóbora pendurada do teto: a corrente e a carinha acesa (no `luz`). */
export function luminariaAbobora(r: Ref, alto: number): void {
  r.barra([0, alto, 0], [0, alto - 0.6, 0], 0.03, C.ferro);
  abobora(r, 0, alto - 1.0, 0, 0.45, 8, true);
  r.luz(0.16, 0.06, 0.02, -0.07, alto - 0.78, 0.2, C.luz);
  r.luz(0.16, 0.06, 0.02, 0.07, alto - 0.78, 0.2, C.luz);
  r.luz(0.18, 0.04, 0.02, 0, alto - 0.86, 0.2, C.luz);
}

// ------------------------------------------------------------------ a loja

/** A superfície do espelho: lilás-prata clarinho (no plástico; o brilho são as estrelinhas). */
export const ESPELHO = '#e4dbf6';

/**
 * O espelho mágico em arco, com a lua no alto, e o tablado redondo onde a criança para. `parte`:
 * só a moldura (com o tablado e a lua) ou só o vidro (com o brilho dele), para o vidro sumir
 * sozinho na câmera do espelho (portão da parte 2: sem a moldura, o espelho virava um buraco).
 */
export function espelhoMagico(r: Ref, parte: 'tudo' | 'moldura' | 'vidro' = 'tudo'): void {
  if (parte !== 'vidro') molduraDoEspelho(r);
  if (parte !== 'moldura') vidroDoEspelho(r);
}

function vidroDoEspelho(r: Ref): void {
  const meio = 1.5;
  const arco = (raio: number, n = 14): Array<[number, number]> => {
    const p: Array<[number, number]> = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI;
      p.push([Math.cos(a) * raio, Math.sin(a) * raio]);
    }
    p.push([-raio, -1.1], [raio, -1.1]);
    return p;
  };
  r.placa(arco(0.6), 0.02, 0, meio + 0.4, 0.06, ESPELHO);
  // os riscos claros do brilho, chatos e rentes ao vidro (5ª rodada do portão: as barras grossas
  // de antes, vistas de lado, mostravam as faces de sombra e viravam riscos cinza no vidro)
  const risco = (a: [number, number], b: [number, number], w: number) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const L = Math.hypot(dx, dy);
    const [nx, ny] = [(-dy / L) * (w / 2), (dx / L) * (w / 2)];
    const p: Array<[number, number]> = [
      [a[0] - nx, a[1] - ny],
      [b[0] - nx, b[1] - ny],
      [b[0] + nx, b[1] + ny],
      [a[0] + nx, a[1] + ny],
    ];
    r.placa(p, 0.006, 0, 0, 0.074, '#f7f3ff');
  };
  risco([-0.35, meio + 0.55], [-0.1, meio + 0.95], 0.05);
  risco([-0.3, meio + 0.2], [-0.18, meio + 0.4], 0.035);
}

function molduraDoEspelho(r: Ref): void {
  r.prisma(18, 0.9, 0.14, 0, 0, 1.0, C.roxo, 'y');
  r.prisma(18, 0.95, 0.04, 0, 0.12, 1.0, C.dourado, 'y');
  const meio = 1.5;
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
  r.placa(perfilCrescente(0.22), 0.08, 0, meio + 1.38, 0.02, C.dourado);
  for (const [x, y] of [
    [-0.55, meio + 1.25],
    [0.55, meio + 1.25],
  ] as const)
    r.placa(perfilEstrela(0.1), 0.06, x, y, 0.02, C.dourado);
  r.caixa(1.6, 0.16, 0.3, 0, meio - 0.86, 0, C.dourado, 0.05);
  // o brilho do espelho: as estrelinhas acesas em volta e um risco claro no vidro
  for (const [x, y] of [
    [-0.95, meio + 0.6],
    [0.95, meio + 0.2],
    [-0.85, meio - 0.5],
    [0.9, meio - 0.7],
  ] as const)
    r.placa(perfilEstrela(0.06), 0.02, x, y, 0.1, C.luz);
}

/** O provador: a caixa roxa, a cortina laranja franzida e a estrelinha em cima. */
export function provador(r: Ref): void {
  for (const x of [-0.8, 0.8]) r.caixa(0.1, 2.4, 1.3, x, 0, -0.1, C.roxo, 0.03);
  r.caixa(1.7, 0.1, 1.3, 0, 2.4, -0.1, C.roxo, 0.03);
  r.caixa(1.6, 2.4, 0.08, 0, 0, -0.72, C.roxoEscuro, 0.02);
  r.caixa(1.8, 0.14, 0.12, 0, 2.38, 0.56, C.dourado, 0.03);
  r.barra([-0.75, 2.3, 0.5], [0.75, 2.3, 0.5], 0.04, C.dourado);
  for (let i = 0; i < 6; i++) r.caixa(0.13, 2.15, 0.06, -0.65 + i * 0.13, 0.12, 0.5 + (i % 2) * 0.03, i % 2 ? C.laranjaEscuro : C.laranja, 0.02);
  r.barra([-0.08, 1.2, 0.56], [0.08, 1.2, 0.56], 0.04, C.dourado);
  r.prisma(10, 0.22, 0.4, 0.4, 0.2, -0.3, C.oliva, 'y');
  r.placa(perfilEstrela(0.12), 0.05, 0, 2.7, 0.56, C.dourado);
}

/** A arara: os dois pés e a barra de cima. */
export function arara(r: Ref, comp: number): void {
  for (const x of [-comp / 2, comp / 2]) {
    r.barra([x, 0, -0.25], [x, 0, 0.25], 0.06, C.madeiraEscura);
    r.barra([x, 0.02, 0], [x, 1.9, 0], 0.06, C.madeira);
  }
  r.barra([-comp / 2, 1.9, 0], [comp / 2, 1.9, 0], 0.05, C.dourado);
}
/** O cabide (o gancho e os dois ombros). */
export function cabide(r: Ref, x: number): void {
  r.barra([x, 1.92, 0], [x, 1.8, 0], 0.02, C.dourado);
  r.barra([x - 0.22, 1.72, 0], [x, 1.8, 0], 0.03, C.madeira);
  r.barra([x + 0.22, 1.72, 0], [x, 1.8, 0], 0.03, C.madeira);
}
/** As capas (a gola dourada e o corpo que se abre embaixo), a do Vampirinho. */
export function araraDeCapas(r: Ref): void {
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
/**
 * Os lençóis de fantasminha, pendurados pelo cabide como roupa: o pano creme dos ombros do cabide
 * para baixo, a fitinha laranja na gola e a barra em ondinha. (Portão da parte 2: com a cabecinha
 * redonda de olhos escuros no alto, de longe e de noite, lembravam caveiras penduradas.)
 */
export function araraDeLencois(r: Ref): void {
  arara(r, 1.7);
  for (let i = 0; i < 3; i++) {
    const x = -0.5 + i * 0.5;
    cabide(r, x);
    r.caixa(0.4, 0.1, 0.1, x, 1.64, 0, C.creme, 0.04);
    r.caixa(0.46, 1.0, 0.1, x, 0.66, 0, C.creme, 0.05);
    for (let k = 0; k < 3; k++) r.prisma(8, 0.08, 0.1, x - 0.15 + k * 0.15, 0.68, 0, C.creme, 'z');
    r.caixa(0.26, 0.05, 0.11, x, 1.58, 0, C.laranja, 0.02);
  }
}
/** A arara do Monstrinho (o macacão de pelúcia pendurado e o capuz com olhinhos e dentinhos). */
export function araraDeTufos(r: Ref): void {
  arara(r, 2.0);
  // (redesenho do monstrinho, 28 nov: o macacão fofinho de pelúcia lisa no cabide, com a barriga
  // clara, e o capuz pendurado em cima, com os olhinhos e as orelhinhas redondas; sem tufos)
  const cores = ['#5cb84a', PALETA.laranja, '#5cb84a'];
  cores.forEach((cor, i) => {
    const x = -0.6 + i * 0.6;
    cabide(r, x);
    r.caixa(0.46, 0.86, 0.12, x, 0.62, 0, cor, 0.06);
    bolinha(r, x, 1.0, 0.06, 0.13, '#f4ecc8', [1, 1.3, 0.3], undefined, 0, 8);
    // o capuz pendurado no gancho, como o vestido (5ª rodada do portão): os olhinhos bordados na
    // frente, os dentinhos de feltro na beira e as orelhinhas redondas em cima
    r.caixa(0.36, 0.26, 0.14, x, 1.5, 0, cor, 0.1);
    for (const s of [-1, 1]) {
      bolinha(r, x + s * 0.075, 1.67, 0.07, 0.05, '#ffffff', [1, 1.05, 0.35], undefined, 0, 8);
      bolinha(r, x + s * 0.079, 1.663, 0.085, 0.029, '#22163a', [1, 1.1, 0.35], undefined, 0, 6);
      bolinha(r, x + s * 0.14, 1.77, -0.01, 0.05, cor, [1, 1, 0.6], undefined, 0, 6);
    }
    for (const dx of [-0.12, -0.04, 0.04, 0.12]) bolinha(r, x + dx, 1.56, 0.07, 0.028, '#fffaf0', [1, 1.2, 0.4], undefined, 0, 6);
  });
}
/**
 * A arara da Gatinha (0) ou do Morceguinho (1), as fantasias de bichinho da criança: o vestidinho
 * no cabide e, pendurada em cima, a tiara de orelhas (de gato em triângulo, com o rosinha de
 * dentro; pontudinhas do morceguinho, com a capinha de asa). Nada de máscara nos olhos.
 */
export function araraDeOrelhas(r: Ref, tipo: 0 | 1): void {
  arara(r, 1.9);
  const cores = tipo === 0 ? ['#d8d4de', C.laranja, C.creme] : ['#6a4a9a', '#4e3470', C.oliva];
  cores.forEach((cor, i) => {
    const x = -0.6 + i * 0.6;
    cabide(r, x);
    r.caixa(0.44, 0.8, 0.1, x, 0.85, 0, cor, 0.04);
    if (tipo === 1) for (const s of [-1, 1]) r.barra([x + s * 0.2, 1.6, -0.04], [x + s * 0.34, 1.0, -0.04], 0.12, '#4e3470');
    // a tiara pendurada no gancho: o arco e as duas orelhas
    r.barra([x - 0.14, 1.52, 0.1], [x, 1.62, 0.1], 0.04, C.roxoEscuro);
    r.barra([x, 1.62, 0.1], [x + 0.14, 1.52, 0.1], 0.04, C.roxoEscuro);
    for (const s of [-1, 1]) {
      if (tipo === 0) {
        // (portão da parte 2: as orelhas de gato em triângulo, com o rosinha de dentro, iguais às
        // da fantasia vestida; as redondinhas lembravam as de um ratinho famoso)
        const ox = x + s * 0.1;
        r.placa(
          [
            [ox - 0.09, 1.58],
            [ox + 0.09, 1.58],
            [ox + s * 0.03, 1.8],
          ],
          0.05,
          0,
          0,
          0.1,
          cor,
        );
        r.placa(
          [
            [ox - 0.05, 1.61],
            [ox + 0.05, 1.61],
            [ox + s * 0.017, 1.73],
          ],
          0.02,
          0,
          0,
          0.135,
          '#f4b6c8',
        );
      } else r.barra([x + s * 0.09, 1.58, 0.1], [x + s * 0.16, 1.8, 0.1], 0.07, cor);
    }
  });
}
/** A arara dos chapéus da Bruxinha: os chapéus pendurados nos ganchos e o vestidinho embaixo. */
export function araraDeChapeus(r: Ref): void {
  arara(r, 2.0);
  const cores: Array<[string, string]> = [
    [PALETA.roxo, PALETA.dourado],
    [PALETA.oliva, PALETA.laranja],
    [PALETA.roxo, PALETA.laranja],
  ];
  cores.forEach(([cor, fita], i) => {
    const x = -0.6 + i * 0.6;
    cabide(r, x);
    r.caixa(0.42, 0.75, 0.1, x, 0.92, 0, cor, 0.04);
    r.caixa(0.5, 0.12, 0.12, x, 0.92, 0, fita, 0.03);
    chapeuDeBruxa(r, x, 1.66, 0.12, cor, fita, 0.55);
  });
}

/** A estante dos chapéus (o poste com os chapéus nos galhos e o gorrinho de abóbora). */
export function estanteDeChapeus(r: Ref): void {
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
  r.barra([0, 1.0, 0], [0, 1.0, 0.42], 0.05, C.madeira);
  abobora(r, 0, 1.03, 0.42, 0.3, 8, true);
}
/**
 * O balcão da entrada (o tampo roxo, as capas dobradas e o sininho). O meio do tampo fica livre:
 * é onde o chocalho da n8 descansa (a sacolinha que ficava ali tapava ele).
 */
export function balcao(r: Ref): void {
  r.caixa(2.0, 0.95, 0.7, 0, 0, 0, C.madeira, 0.05);
  r.caixa(2.1, 0.08, 0.8, 0, 0.95, 0, C.roxo, 0.03);
  for (let i = 0; i < 3; i++) r.caixa(1.8, 0.04, 0.02, 0, 0.25 + i * 0.25, 0.355, C.madeiraEscura, 0);
  r.caixa(0.45, 0.06, 0.35, -0.7, 1.03, 0, PALETA.laranja, 0.02);
  r.caixa(0.45, 0.06, 0.35, -0.7, 1.09, 0, PALETA.roxo, 0.02);
  bolinha(r, 0.75, 1.1, 0.1, 0.09, C.dourado, [1, 0.8, 1], undefined, 0, 8);
  r.prisma(8, 0.03, 0.06, 0.75, 1.2, 0.1, C.dourado, 'y');
}
/** As prateleiras de parede com os chapéus em fila. */
export function paredeDeChapeus(r: Ref, espelhado: boolean): void {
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
/**
 * A mesa redonda do meio da loja: as capas dobradas em pilha (duas cores), os chapéus pequenos,
 * a cestinha de abóbora com as tiaras de orelha e a placa de estrela (sem letra).
 */
export function mesaDeFantasias(r: Ref): void {
  r.prisma(16, 0.15, 0.08, 0, 0.04, 0, C.madeiraEscura, 'y');
  r.prisma(10, 0.1, 0.72, 0, 0.42, 0, C.madeira, 'y');
  r.prisma(18, 0.85, 0.08, 0, 0.8, 0, C.madeira, 'y');
  r.prisma(18, 0.88, 0.03, 0, 0.85, 0, C.roxo, 'y');
  // as capas dobradas (as camadas em duas cores alternadas)
  for (let i = 0; i < 4; i++) r.caixa(0.5, 0.07, 0.36, -0.35, 0.87 + i * 0.075, -0.15, i % 2 ? PALETA.roxo : PALETA.laranja, 0.02);
  // os chapéus pequenos
  chapeuDeBruxa(r, 0.35, 0.87, -0.3, PALETA.oliva, PALETA.laranja, 0.55);
  chapeuDeBruxa(r, 0.4, 0.87, 0.3, PALETA.roxo, PALETA.dourado, 0.55);
  // a cestinha de abóbora com as tiaras de orelha saindo
  abobora(r, -0.15, 0.87, 0.35, 0.36, 8, false);
  for (const [x, cor] of [
    [-0.25, '#d8d4de'],
    [-0.05, '#6a4a9a'],
  ] as const) {
    r.barra([x - 0.06, 1.22, 0.35], [x, 1.3, 0.35], 0.03, C.roxoEscuro);
    r.barra([x, 1.3, 0.35], [x + 0.06, 1.22, 0.35], 0.03, C.roxoEscuro);
    bolinha(r, x, 1.34, 0.35, 0.045, cor, [1, 1, 0.5], undefined, 0, 6);
  }
  // a estrela de pé no meio (a loja diz o que é pelo desenho)
  r.barra([0.05, 0.87, 0], [0.05, 1.35, 0], 0.03, C.dourado);
  r.placa(perfilEstrela(0.14), 0.04, 0.05, 1.42, 0, C.dourado);
}

/** O pufe redondo. */
export function pufe(r: Ref): void {
  r.prisma(14, 0.42, 0.38, 0, 0.19, 0, C.roxo, 'y');
  r.prisma(14, 0.44, 0.06, 0, 0.38, 0, C.dourado, 'y');
  r.prisma(14, 0.36, 0.06, 0, 0.42, 0, C.lilas, 'y');
}

// ------------------------------------------------------------------ o castelinho

/** O órgão de canos (roxos e dourados): o console, o teclado, o banquinho e a estrela. */
export function orgao(r: Ref, cores: [string, string] = [PALETA.roxo, PALETA.dourado]): void {
  r.caixa(2.6, 1.0, 0.9, 0, 0, -0.2, C.roxoEscuro, 0.06);
  r.caixa(2.7, 0.1, 1.0, 0, 1.0, -0.2, C.dourado, 0.03);
  r.caixa(2.2, 0.08, 0.32, 0, 0.92, 0.3, C.creme, 0.02);
  for (let i = 0; i < 10; i++) if (i % 7 !== 2 && i % 7 !== 6) r.caixa(0.1, 0.05, 0.18, -0.95 + i * 0.21, 0.99, 0.24, C.roxo, 0.01);
  r.caixa(1.4, 0.12, 0.45, 0, 0.5, 1.0, C.roxo, 0.04);
  for (const x of [-0.6, 0.6]) r.caixa(0.1, 0.5, 0.35, x, 0, 1.0, C.madeiraEscura, 0.02);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x = -1.2 + i * 0.3;
    const meio = Math.abs(i - (n - 1) / 2);
    const alto = 3.6 - meio * 0.42;
    const raio = 0.12 - meio * 0.005;
    r.prisma(10, raio, alto, x, 1.1 + alto / 2, -0.4, cores[i % 2], 'y');
    r.prisma(10, raio + 0.02, 0.06, x, 1.1 + alto, -0.4, C.dourado, 'y');
    r.caixa(raio * 1.1, 0.1, 0.03, x, 1.45, -0.28, C.roxoEscuro, 0.01);
  }
  r.placa(perfilEstrela(0.18), 0.06, 0, 1.1 + 3.6 + 0.35, -0.4, C.dourado);
}

/** O lustre de velinhas (a chaminha é uma gota de luz, no `luz`). */
export function lustre(r: Ref, alto: number): void {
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

/** O tapete comprido da porta ao órgão (roxo, a barrinha dourada e as estrelas). */
export function passadeira(r: Ref, comp: number): void {
  const y = 0.035;
  r.caixa(1.6, 0.02, comp, 0, y, 0, C.dourado, 0.01);
  r.caixa(1.4, 0.025, comp - 0.2, 0, y + 0.002, 0, C.roxo, 0.01);
  for (let i = 0; i < Math.floor(comp / 1.2); i++) r.placa(perfilEstrela(0.12), 0.01, 0, y + 0.03, -comp / 2 + 0.6 + i * 1.2, C.dourado);
}

/** A moldura oval do quadro (o retrato é uma malha à parte, com a foto). */
export function moldura(r: Ref): void {
  bolinha(r, 0, 0, 0, 0.62, C.dourado, [0.85, 1.12, 0.1], undefined, 0, 14);
}

/**
 * A escada em caracol dentro do poço da torre, desenhada sobre a mesma conta do trilho da subida
 * (`caminhoDaTorre`: o raio, as voltas, o sentido e a altura de cada ponto): o poste do meio, os
 * degraus de tábua em duas cores, cada um com o tampo na altura dos pés no meio dele, o patamar
 * do alto, até a janela, e o corrimão dourado por fora. `r` na origem do mundo.
 *
 * (Portão da parte 2: a escada de antes tinha o passo, o sentido e o raio dela, e a criança subia
 * flutuando no meio do poço.)
 */
export function escadaDaTorre(
  r: Ref,
  tr: { centro: readonly [number, number]; piso: number; alto: number; janela: readonly [number, number, number] },
): void {
  const [cx, cz] = tr.centro;
  const de = tr.piso + 0.05;
  const sobe = tr.alto - de;
  const a0 = Math.PI;
  const volta = VOLTAS_ESCADA * Math.PI * 2;
  const passos = Math.max(8, Math.round(sobe / 0.25));
  /** Por fora, até perto da parede do poço (3 × 3); por dentro, encostado no poste. */
  const FORA = 1.2;
  const DENTRO = 0.16;
  const ESP = 0.09;
  /** O ponto do ângulo `a` no raio `R` e na altura `y` (o mesmo sentido do trilho: cosseno em x, seno em z). */
  const em = (a: number, R: number, y: number): V3 => [cx + Math.cos(a) * R, y, cz + Math.sin(a) * R];
  // o poste do meio (fino: grosso, ele tapava a criança do outro lado) e o pé redondo
  const altoPoste = tr.alto + 0.9 - tr.piso;
  r.prisma(12, 0.13, altoPoste, cx, tr.piso + altoPoste / 2, cz, C.madeiraEscura, 'y');
  r.prisma(14, 0.34, 0.12, cx, tr.piso + 0.06, cz, C.madeiraEscura, 'y');
  /** A cunha deitada de `a` a `b`, com o tampo em `topo` (a placa gira de pé para deitada sem espelhar). */
  const cunha = (a: number, b: number, topo: number, cor: string) => {
    const perfil: Array<[number, number]> = [];
    for (let k = 0; k <= 6; k++) {
      const t = a + ((b - a) * k) / 6;
      perfil.push([Math.cos(t) * FORA, Math.sin(t) * FORA]);
    }
    for (const t of [b, a]) perfil.push([Math.cos(t) * DENTRO, Math.sin(t) * DENTRO]);
    const vd = dadosPlaca(perfil, ESP);
    const P = vd.positions as number[];
    const N = vd.normals as number[];
    // (x fica, o y da placa vira o z do mundo e o z dela vira o -y: uma rotação, sem espelho)
    for (let j = 0; j < P.length; j += 3) {
      const [x, y, z] = [P[j], P[j + 1], P[j + 2]];
      P[j] = cx + x;
      P[j + 1] = topo - ESP / 2 - z;
      P[j + 2] = cz + y;
      const [nx, ny, nz] = [N[j], N[j + 1], N[j + 2]];
      N[j] = nx;
      N[j + 1] = -nz;
      N[j + 2] = ny;
    }
    vd.uvs = null;
    r.por(vd, false, cor);
  };
  let ant: V3 | null = null;
  for (let i = 0; i < passos; i++) {
    const a = a0 + (volta * i) / passos;
    const b = a0 + (volta * (i + 1)) / passos;
    // (o tampo na altura dos pés no meio do degrau: meio passo acima no começo, meio abaixo no fim)
    const topo = de + (sobe * (i + 0.5)) / passos;
    cunha(a, b + 0.03, topo, i % 2 ? C.madeira : '#c08a54');
    // o corrimão por fora: um pilarzinho por degrau e a barra dourada ligando os topos
    const meio = (a + b) / 2;
    const alto = em(meio, FORA - 0.06, topo + 0.8);
    r.barra(em(meio, FORA - 0.06, topo), alto, 0.04, C.roxoEscuro);
    if (ant) r.barra(ant, alto, 0.06, C.dourado);
    ant = alto;
  }
  // o patamar do alto, do fim da escada até a janela (por onde ela sai para o escorregador); na
  // subida, o corte de altura da escada o esconde até os pés da criança chegarem nele
  const [jx, , jz] = tr.janela;
  // (4ª rodada do portão: só a faixa do fim da escada até a janela, na madeira escura dos
  // degraus de baixo; o tablado claro, largo, visto de fora com a parede cortada, virava uma
  // mancha bege no meio da torre)
  const x0 = Math.max(cx - 1.45, Math.min(cx - 0.35, jx - 0.5));
  const x1 = Math.min(cx + 1.45, Math.max(cx + 0.5, jx + 0.5));
  const z0 = cz + 0.6;
  const z1 = Math.min(jz - 0.5, cz + 1.45);
  r.caixa(x1 - x0, ESP, z1 - z0, (x0 + x1) / 2, tr.alto - ESP, (z0 + z1) / 2, '#c08a54', 0.02);
}

/**
 * 4ª rodada do portão da parte 2: as duas janelinhas acesas da torre (na parede norte, nas alturas
 * 5 e 9 do plano, `world/noiteFantasias.ts`), vistas de dentro do poço, desenhadas por cima da face
 * de dentro do bloco: a moldura de madeira, a cruz do caixilho e o vidro claro e liso. De perto,
 * na subida, o bloco da janela acesa virava um borrão pixelado e brilhante. `r` na origem do mundo;
 * fora do brilho (o vidro claro no plástico, sem acender o mapa do brilho).
 */
export function janelasDaTorre(r: Ref, tr: { centro: readonly [number, number]; piso: number }): void {
  const [cx, cz] = tr.centro;
  // (a face de dentro da parede norte do poço, um fio para dentro)
  const z = cz - 1.5 + 0.03;
  for (const alto of [5, 9]) {
    // (o bloco da altura `alto` do plano fica dois abaixo do piso do poço mais `alto`)
    const y = tr.piso - 2 + alto;
    r.caixa(0.8, 0.8, 0.02, cx, y + 0.1, z, '#ffe6a0', 0.01);
    // a moldura
    r.caixa(0.96, 0.1, 0.06, cx, y + 0.02, z + 0.02, C.madeiraEscura, 0.02);
    r.caixa(0.96, 0.1, 0.06, cx, y + 0.88, z + 0.02, C.madeiraEscura, 0.02);
    for (const s of [-1, 1]) r.caixa(0.1, 0.96, 0.06, cx + s * 0.43, y + 0.02, z + 0.02, C.madeiraEscura, 0.02);
    // a cruz do caixilho
    r.caixa(0.05, 0.8, 0.04, cx, y + 0.1, z + 0.02, C.madeira, 0.01);
    r.caixa(0.8, 0.05, 0.04, cx, y + 0.475, z + 0.02, C.madeira, 0.01);
  }
}

/**
 * Varre o corte fechado `corte` (lado, altura) pelos anéis (o meio `m` e o lado `l`, no chão): a
 * fita lisa ao longo do caminho, com a quina viva em cada lado do corte (a normal de cada lado,
 * como as peças de blocos) e as duas pontas tampadas.
 */
function varrerCorte(aneis: ReadonlyArray<{ m: V3; l: [number, number] }>, corte: ReadonlyArray<[number, number]>): VertexData {
  const P: number[] = [];
  const N: number[] = [];
  const I: number[] = [];
  const n = corte.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [corte[i], corte[(i + 1) % n]];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const fora = area >= 0 ? 1 : -1;
  const ponto = (q: { m: V3; l: [number, number] }, [s, u]: [number, number]): V3 => [q.m[0] + q.l[0] * s, q.m[1] + u, q.m[2] + q.l[1] * s];
  /** O triângulo (a, b, c) virado para a normal `nn`. */
  const tri = (a: V3, b: V3, c: V3, nn: V3) => {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    // (o Babylon desenha a face no sentido horário: a normal da conta tem de apontar para dentro)
    const ok = g[0] * nn[0] + g[1] * nn[1] + g[2] * nn[2] < 0;
    const base = P.length / 3;
    for (const v of ok ? [a, b, c] : [a, c, b]) {
      P.push(v[0], v[1], v[2]);
      N.push(nn[0], nn[1], nn[2]);
    }
    I.push(base, base + 1, base + 2);
  };
  for (let k = 0; k < aneis.length - 1; k++) {
    const [q0, q1] = [aneis[k], aneis[k + 1]];
    for (let i = 0; i < n; i++) {
      const [a, b] = [corte[i], corte[(i + 1) % n]];
      // (a normal do lado, no corte, levada para o mundo pelo lado do anel: a média dos dois)
      const ns = (b[1] - a[1]) * fora;
      const nu = -(b[0] - a[0]) * fora;
      const lx = (q0.l[0] + q1.l[0]) / 2;
      const lz = (q0.l[1] + q1.l[1]) / 2;
      const nl = Math.hypot(ns * lx, nu, ns * lz) || 1;
      const nn: V3 = [(ns * lx) / nl, nu / nl, (ns * lz) / nl];
      const [p00, p01, p10, p11] = [ponto(q0, a), ponto(q0, b), ponto(q1, a), ponto(q1, b)];
      tri(p00, p01, p11, nn);
      tri(p00, p11, p10, nn);
    }
  }
  // as tampas das pontas (um leque do meio do corte, que vê todos os lados)
  const [ms, mu] = [corte.reduce((s, c) => s + c[0], 0) / n, corte.reduce((s, c) => s + c[1], 0) / n];
  for (const [q, outro] of [
    [aneis[0], aneis[1]],
    [aneis[aneis.length - 1], aneis[aneis.length - 2]],
  ] as const) {
    const t = [q.m[0] - outro.m[0], q.m[1] - outro.m[1], q.m[2] - outro.m[2]];
    const L = Math.hypot(t[0], t[1], t[2]) || 1;
    const nn: V3 = [t[0] / L, t[1] / L, t[2] / L];
    const c = ponto(q, [ms, mu]);
    for (let i = 0; i < n; i++) tri(c, ponto(q, corte[i]), ponto(q, corte[(i + 1) % n]), nn);
  }
  const vd = new VertexData();
  vd.positions = P;
  vd.normals = N;
  vd.indices = I;
  return vd;
}

/**
 * O escorregador em espiral da torre, desenhado sobre as mesmas amostras do trilho do núcleo
 * (`caminhoDaTorre`, a fase `desce`): a calha fica 0,3 abaixo dos pés, com o leito largo em duas
 * cores, as bordas roxas e os postes até o chão. `r` na origem do mundo (as amostras já vêm nele).
 */
export function escorregadorNaTorre(r: Ref, pontos: ReadonlyArray<{ x: number; y: number; z: number; fase: string }>, chao: number): void {
  const ps = pontos.filter((q) => q.fase === 'desce');
  if (ps.length < 2) return;
  // (portão da parte 2: a calha lisa, uma fita só varrida pelo caminho, em vez das barras retas
  // emendadas, que de perto viravam um serrote)
  /** O meio do leito (0,2 abaixo dos pés) e o lado (perpendicular ao caminho, no chão) de cada amostra. */
  const aneis = ps.map((q, i) => {
    const prox = ps[Math.min(ps.length - 1, i + 2)];
    const ante = ps[Math.max(0, i - 2)];
    let tx = prox.x - ante.x;
    let tz = prox.z - ante.z;
    const L = Math.hypot(tx, tz) || 1;
    tx /= L;
    tz /= L;
    return { m: [q.x, q.y - 0.2, q.z] as V3, l: [-tz, tx] as [number, number] };
  });
  /** O leito em U raso (as abas sobem até a borda) e cada borda roxa, no corte (lado, altura). */
  const LEITO: Array<[number, number]> = [
    [-0.36, 0.12],
    [-0.27, 0],
    [0.27, 0],
    [0.36, 0.12],
    [0.36, -0.1],
    [-0.36, -0.1],
  ];
  const borda = (s: number): Array<[number, number]> => [
    [s * 0.36, -0.1],
    [s * 0.36, 0.3],
    [s * 0.48, 0.3],
    [s * 0.48, -0.1],
  ];
  // o leito em faixas de duas cores (seis amostras cada) e as bordas inteiras
  const FAIXA = 6;
  for (let a = 0, n = 0; a < aneis.length - 1; a += FAIXA, n++)
    r.por(varrerCorte(aneis.slice(a, Math.min(aneis.length, a + FAIXA + 1)), LEITO), false, n % 2 ? C.laranja : C.dourado);
  for (const s of [-1, 1]) r.por(varrerCorte(aneis, borda(s)), false, C.roxo);
  // os postes até o chão, embaixo da borda de fora
  // (4ª rodada do portão da parte 2: menos postes, mais grossos e no dourado claro: os roxo-
  // escuros, juntinhos, de noite, pareciam grade de jaula)
  for (let i = 0; i < aneis.length; i += 18) {
    const { m, l } = aneis[i];
    const y = m[1] - 0.1;
    if (y - chao > 0.7) r.barra([m[0] + l[0] * 0.42, chao, m[2] + l[1] * 0.42], [m[0] + l[0] * 0.42, y, m[2] + l[1] * 0.42], 0.14, C.dourado);
  }
  // a saída: o tapetinho redondo de pousar no gramado
  const f = ps[ps.length - 1];
  if (f) r.prisma(14, 0.6, 0.06, f.x, chao + 0.03, f.z, C.laranja, 'y');
}

// ------------------------------------------------------------------ as portas abertas

/** As cores da porta de cada lugar: o batente, a folha (ou as duas) e o friso. */
export const PORTA_ABERTA: Record<'porta-vovo' | 'porta-loja' | 'porta-castelo', { batente: string; folhas: string[]; largura: number; friso: string }> = {
  'porta-vovo': { batente: '#4a3020', folhas: ['#7a4aae'], largura: 2.0, friso: '#5e3488' },
  'porta-loja': { batente: '#5e3e28', folhas: [C.roxo, C.oliva], largura: 1.3, friso: C.dourado },
  'porta-castelo': { batente: '#5e4476', folhas: ['#7c58ae', '#8a68ba'], largura: 1.3, friso: C.ferro },
};

/**
 * O batente da porta aberta (parte 2: o vão de 3 × 3 fica livre; as folhas estão encostadas na
 * parede de dentro, desenhadas com a sala, em `dentro.ts`): os dois pés, a verga e o enfeite de
 * cima de cada lugar. A frente da parede em z = 0.
 */
export function batenteAberto(r: Ref, tipo: keyof typeof PORTA_ABERTA): void {
  const P = PORTA_ABERTA[tipo];
  for (const s of [-1, 1]) r.caixa(0.2, 3.0, 0.16, s * 1.5, 0, 0.04, P.batente, 0.03);
  r.caixa(3.2, 0.22, 0.16, 0, 2.86, 0.04, P.batente, 0.03);
  if (tipo === 'porta-vovo') {
    // a meia-lua de vidro aceso em cima do vão (a janelinha de leque da porta de antes)
    r.placa(
      Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * Math.PI) * 0.55, 2.86 + Math.sin((i / 12) * Math.PI) * 0.4] as [number, number]),
      0.06,
      0,
      0,
      0.1,
      C.dourado,
    );
  } else if (tipo === 'porta-loja') {
    // o desenho do chapéu de bruxa em cima da porta (a loja diz o que é pelo desenho)
    r.placa(
      [
        [-0.55, 3.1],
        [0.55, 3.1],
        [0.18, 3.2],
        [0.05, 3.75],
        [-0.18, 3.2],
      ],
      0.06,
      0,
      0,
      0.12,
      C.roxoEscuro,
    );
    r.caixa(0.5, 0.08, 0.04, 0, 3.18, 0.16, C.laranja, 0.02);
  } else {
    for (const x of [-1.5, 1.5]) for (const y of [0.6, 1.5, 2.4]) r.prisma(8, 0.06, 0.06, x, y, 0.14, C.dourado, 'z');
  }
}


// ------------------------------------------------------------------ o despacho

/** A sala de um lugar no plano (`p.dentro.salas`), no que o desenho precisa. */
export interface SalaNoPlano {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** Os pés. */
  y: number;
  /** O y do primeiro bloco de cima (o forro). */
  teto: number;
}

/**
 * O que a tela lê de `p.dentro` (o campo do plano da parte 2): as salas, o sofá, o assento do
 * Tufinho e os retratos. (A leitura é tolerante: sem o campo, nada de dentro aparece.)
 */
export interface DentroDoPlano {
  salas?: Partial<Record<'vovo' | 'loja' | 'castelo', SalaNoPlano & { porta?: [number, number]; fundo?: [number, number] }>>;
  sofa?: { x: number; y: number; z: number; dir: number };
  tufinho?: [number, number, number];
  quadros?: Array<{ x: number; y: number; z: number; dir: number; quem: string }>;
  espelho?: { x: number; y: number; z: number; dir: number };
}

/** A sala que contém o ponto (x, z), ou null. */
export function salaDe(salas: Readonly<Record<string, SalaNoPlano>> | undefined, x: number, z: number, folga = 0.5): SalaNoPlano | null {
  for (const s of Object.values(salas ?? {})) if (x >= s.x0 - folga && x <= s.x1 + 1 + folga && z >= s.z0 - folga && z <= s.z1 + 1 + folga) return s;
  return null;
}

/**
 * Desenha uma peça de dentro (as da parte 2), se for uma. Lê o tipo como texto: o despacho vale
 * antes e depois de o plano ganhar os tipos. `salas`: as do plano, para a chaminé e a corrente da
 * luminária chegarem ao forro.
 */
export function desenharPecaDentro(
  p: PecaBaile,
  d: Desenho,
  salas?: Readonly<Record<string, SalaNoPlano>>,
  /** Do espelho mágico, só uma parte (a moldura ou o vidro). */
  parteDoEspelho: 'tudo' | 'moldura' | 'vidro' = 'tudo',
): boolean {
  const tipo = p.tipo as string;
  const n = p.n ?? 0;
  const teto = () => {
    const s = salaDe(salas, p.x, p.z);
    return s ? s.teto - p.y : 4;
  };
  const r = (escala = 1) => refDaPeca(d, p, escala);
  switch (tipo) {
    // as portas abertas dos três lugares (só o batente; as folhas vão com a sala)
    case 'porta-vovo':
    case 'porta-loja':
    case 'porta-castelo':
      batenteAberto(r(), tipo);
      return true;
    // a casa da Vovó
    case 'lareira':
      lareiraECaldeirao(r(), teto());
      return true;
    case 'prateleiras':
      prateleiras(r());
      return true;
    case 'relogio-lua':
      relogioDeLua(r());
      return true;
    case 'mesinha-cha':
      mesinhaDoCha(r());
      return true;
    case 'vassoura-parede':
      vassouraNaParede(r());
      return true;
    case 'tapete-redondo': {
      const loja = salaDe(salas, p.x, p.z) === salas?.loja;
      tapeteRedondo(r(), (n || 24) / 20, loja ? C.roxo : C.laranja, loja ? C.laranja : C.roxo);
      return true;
    }
    case 'luminaria':
      // (o y da peça é o forro: a abóbora pende dele)
      luminariaAbobora(r(), 0);
      return true;
    // a loja (as peças um tico maiores que o natural: a sala é grande)
    case 'arara': {
      const rr = r(1.25);
      if (n === 0) araraDeChapeus(rr);
      else if (n === 1) araraDeCapas(rr);
      else if (n === 2) araraDeLencois(rr);
      else if (n === 3) araraDeTufos(rr);
      else araraDeOrelhas(rr, n === 4 ? 0 : 1);
      return true;
    }
    case 'estante-chapeus':
      estanteDeChapeus(r(1.3));
      return true;
    case 'espelho':
      espelhoMagico(r(1.3), parteDoEspelho);
      return true;
    case 'provador':
      provador(r(1.2));
      return true;
    case 'balcao-loja':
      balcao(r(1.2));
      return true;
    case 'pufe':
      pufe(r(1.15));
      return true;
    case 'parede-chapeus':
      paredeDeChapeus(r(), n === 1);
      return true;
    case 'mesa-fantasias':
      mesaDeFantasias(r(1.2));
      return true;
    // o castelinho
    case 'orgao':
      orgao(r());
      return true;
    case 'quadro':
      // (o y da peça é o meio do quadro; o retrato é uma malha à parte, em `dentro.ts`)
      moldura(r(1.45));
      return true;
    case 'lustre':
      lustre(r(), teto());
      return true;
    case 'passadeira':
      passadeira(r(), (n || 80) / 10);
      return true;
    case 'escada-caracol':
      // (desenhada à parte, sobre a conta do trilho da torre: `escadaDaTorre`, em `index.ts`)
      return true;
  }
  return false;
}
