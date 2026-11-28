/**
 * As peças de dentro dos três lugares da Noite das Fantasias (spec 027, parte 2, T26 a T28): a
 * sala da Vovó, a Loja de Fantasias e o Castelinho. São as mesmas da folha aprovada (o esboço da
 * T25, versão A), no jeito das peças da festa (`render/vila/ref.ts`, as bolinhas e as abóboras de
 * `./pecas`), em duas cores da paleta fixa alternadas (nunca na ordem do arco-íris).
 *
 * Cada função desenha na origem do `Ref` (y = o chão da sala; +z local = a frente da peça).
 */
import type { V3 } from '../solidos';
import { dadosPlaca } from '../formas';
import { perfilEstrela, type Desenho, type Ref } from '../vila/ref';
import { perfilCrescente } from '../moveis/pecas';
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

/** O espelho mágico em arco, com a lua no alto, e o tablado redondo onde a criança para. */
export function espelhoMagico(r: Ref): void {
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
  r.placa(arco(0.6), 0.02, 0, meio + 0.4, 0.06, ESPELHO);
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
  r.barra([-0.35, meio + 0.55, 0.085], [-0.1, meio + 0.95, 0.085], 0.05, '#f7f3ff');
  r.barra([-0.3, meio + 0.2, 0.085], [-0.18, meio + 0.4, 0.085], 0.035, '#f7f3ff');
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
/** Os lençóis de fantasminha (o capuz redondo, o rostinho sorrindo e a barra em ondinha). */
export function araraDeLencois(r: Ref): void {
  arara(r, 1.7);
  for (let i = 0; i < 3; i++) {
    const x = -0.5 + i * 0.5;
    cabide(r, x);
    bolinha(r, x, 1.5, 0, 0.22, C.creme, [1, 1, 0.5], undefined, 0, 10);
    r.caixa(0.42, 0.7, 0.1, x, 0.72, 0, C.creme, 0.05);
    for (let k = 0; k < 3; k++) r.prisma(8, 0.07, 0.1, x - 0.14 + k * 0.14, 0.72, 0, C.creme, 'z');
    for (const s of [-1, 1]) r.prisma(8, 0.03, 0.02, x + s * 0.07, 1.52, 0.11, C.roxoEscuro, 'z');
    r.barra([x - 0.06, 1.42, 0.11], [x, 1.39, 0.11], 0.02, C.laranja);
    r.barra([x, 1.39, 0.11], [x + 0.06, 1.42, 0.11], 0.02, C.laranja);
  }
}
/** Os tufos do Monstrinho (o macacão de pelúcia pendurado: o corpo de bolinhas e os chifrinhos). */
export function araraDeTufos(r: Ref): void {
  arara(r, 2.0);
  const cores = [PALETA.oliva, PALETA.laranja, PALETA.oliva];
  cores.forEach((cor, i) => {
    const x = -0.6 + i * 0.6;
    cabide(r, x);
    for (let k = 0; k < 6; k++) bolinha(r, x + ((k % 2) - 0.5) * 0.2, 0.75 + Math.floor(k / 2) * 0.32, 0, 0.17, cor, [1, 1, 0.55], undefined, 0, 8);
    for (const s of [-1, 1]) bolinha(r, x + s * 0.12, 1.72, 0, 0.06, C.creme, [1, 1.4, 1], undefined, 0, 6);
  });
}
/**
 * A arara da Gatinha (0) ou do Morceguinho (1), as fantasias de bichinho da criança: o vestidinho
 * no cabide e, pendurada em cima, a tiara de orelhas (redondinhas da gatinha; pontudinhas do
 * morceguinho, com a capinha de asa). Nada de máscara nos olhos: o rosto fica à mostra.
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
      if (tipo === 0) bolinha(r, x + s * 0.11, 1.68, 0.1, 0.07, cor, [1, 1, 0.5], undefined, 0, 6);
      else r.barra([x + s * 0.09, 1.58, 0.1], [x + s * 0.16, 1.8, 0.1], 0.07, cor);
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
/** O balcão da entrada (o tampo roxo, as capas dobradas, a sacolinha sem letra e o sininho). */
export function balcao(r: Ref): void {
  r.caixa(2.0, 0.95, 0.7, 0, 0, 0, C.madeira, 0.05);
  r.caixa(2.1, 0.08, 0.8, 0, 0.95, 0, C.roxo, 0.03);
  for (let i = 0; i < 3; i++) r.caixa(1.8, 0.04, 0.02, 0, 0.25 + i * 0.25, 0.355, C.madeiraEscura, 0);
  r.caixa(0.45, 0.06, 0.35, -0.6, 1.03, 0, PALETA.laranja, 0.02);
  r.caixa(0.45, 0.06, 0.35, -0.6, 1.09, 0, PALETA.roxo, 0.02);
  r.caixa(0.35, 0.4, 0.18, 0.15, 1.03, 0.05, C.lilas, 0.03);
  r.barra([0.05, 1.43, 0.05], [0.25, 1.43, 0.05], 0.03, C.roxo);
  r.placa(perfilEstrela(0.08), 0.02, 0.15, 1.22, 0.15, C.dourado);
  bolinha(r, 0.7, 1.1, 0.1, 0.09, C.dourado, [1, 0.8, 1], undefined, 0, 8);
  r.prisma(8, 0.03, 0.06, 0.7, 1.2, 0.1, C.dourado, 'y');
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
 * A escada em caracol (cenário do vão da sala para a torre): o poste do meio, os degraus de tábua
 * em volta, em duas cores, e o corrimão dourado ligando os pilarzinhos.
 */
export function escadaCaracol(r: Ref, alto: number, raio = 1.15): void {
  // o mastro do meio (grosso, uma cor só) e o pé redondo
  // (fino: grosso, ele tapava a criança que sobe do outro lado)
  r.prisma(12, 0.13, alto + 0.6, 0, (alto + 0.6) / 2, 0, C.madeiraEscura, 'y');
  r.prisma(14, 0.34, 0.12, 0, 0.06, 0, C.madeiraEscura, 'y');
  const passos = Math.round(alto / 0.34);
  const PASSO = 0.62;
  /** O ponto da volta: o ângulo `t` no raio `R` (do mesmo jeito que a cunha deitada). */
  const em = (t: number, R: number, y: number): V3 => [Math.cos(t) * R, y, -Math.sin(t) * R];
  let ant: V3 | null = null;
  for (let i = 0; i < passos; i++) {
    const a = i * PASSO;
    const y = 0.34 + i * 0.34;
    // o degrau: uma cunha inteira de uma cor só (duas madeiras, alternadas), do mastro até a ponta,
    // com a beira de fora redonda
    const perfil: Array<[number, number]> = [];
    for (let k = 0; k <= 6; k++) {
      const t = a + (k / 6) * (PASSO + 0.04);
      perfil.push([Math.cos(t) * raio, Math.sin(t) * raio]);
    }
    for (const t of [a + PASSO + 0.04, a]) perfil.push([Math.cos(t) * 0.18, Math.sin(t) * 0.18]);
    const vd = dadosPlaca(perfil, 0.09);
    const P = vd.positions as number[];
    const N = vd.normals as number[];
    // (deita a cunha: o z da placa vira o y, e o y vira o -z)
    for (let j = 0; j < P.length; j += 3) {
      const [x, yy, z] = [P[j], P[j + 1], P[j + 2]];
      P[j] = x;
      P[j + 1] = y + z;
      P[j + 2] = -yy;
      const [nx, ny, nz] = [N[j], N[j + 1], N[j + 2]];
      N[j] = nx;
      N[j + 1] = nz;
      N[j + 2] = -ny;
    }
    vd.uvs = null;
    r.por(vd, false, i % 2 ? C.madeira : '#c08a54');
    // o corrimão simples por fora: um pilarzinho por degrau e a barra dourada ligando os topos
    const meio = a + PASSO / 2;
    const topo = em(meio, raio - 0.06, y + 0.8);
    r.barra(em(meio, raio - 0.06, y + 0.04), topo, 0.04, C.roxoEscuro);
    if (ant) r.barra(ant, topo, 0.06, C.dourado);
    ant = topo;
  }
}

/**
 * O escorregador em espiral da torre, desenhado sobre as mesmas amostras do trilho do núcleo
 * (`caminhoDaTorre`, a fase `desce`): a calha fica 0,3 abaixo dos pés, com o leito largo em duas
 * cores, as bordas roxas e os postes até o chão. `r` na origem do mundo (as amostras já vêm nele).
 */
export function escorregadorNaTorre(r: Ref, pontos: ReadonlyArray<{ x: number; y: number; z: number; fase: string }>, chao: number): void {
  const ps = pontos.filter((q) => q.fase === 'desce');
  let ant: { m: V3; e: V3; d: V3 } | null = null;
  for (let i = 0; i < ps.length; i += 2) {
    const q = ps[i];
    const prox = ps[Math.min(ps.length - 1, i + 2)];
    const ante = ps[Math.max(0, i - 2)];
    // o lado (perpendicular ao caminho, no chão)
    let tx = prox.x - ante.x;
    let tz = prox.z - ante.z;
    const L = Math.hypot(tx, tz) || 1;
    tx /= L;
    tz /= L;
    const [lx, lz] = [-tz, tx];
    const y = q.y - 0.3;
    const m: V3 = [q.x, y, q.z];
    const e: V3 = [q.x + lx * 0.45, y + 0.2, q.z + lz * 0.45];
    const dd: V3 = [q.x - lx * 0.45, y + 0.2, q.z - lz * 0.45];
    if (ant) {
      for (const k of [-0.27, 0, 0.27]) r.barra([ant.m[0] + lx * k, ant.m[1], ant.m[2] + lz * k], [m[0] + lx * k, m[1], m[2] + lz * k], 0.2, (i >> 1) % 6 < 3 ? C.dourado : C.laranja);
      r.barra(ant.e, e, 0.08, C.roxo);
      r.barra(ant.d, dd, 0.08, C.roxo);
    }
    if ((i >> 1) % 5 === 0 && y - chao > 0.7) r.barra([q.x + lx * 0.55, chao, q.z + lz * 0.55], [q.x + lx * 0.55, y, q.z + lz * 0.55], 0.1, C.roxoEscuro);
    ant = { m, e, d: dd };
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

/**
 * As folhas da porta aberta, encostadas na parede de dentro dos dois lados do vão (a Vovó tem
 * uma folha só, a loja e o castelinho duas). O `Ref` fica no meio do vão, na face de dentro da
 * parede, olhando para a sala.
 */
export function folhasAbertas(r: Ref, tipo: keyof typeof PORTA_ABERTA): void {
  const P = PORTA_ABERTA[tipo];
  const w = P.largura;
  P.folhas.forEach((cor, i) => {
    const s = P.folhas.length === 1 ? 1 : i === 0 ? -1 : 1;
    const x = s * (1.5 + w / 2);
    r.caixa(w, 2.85, 0.1, x, 0.02, 0.06, cor, 0.04);
    // o friso, o puxador dourado e, na da Vovó, o topo arredondado
    for (const k of [-0.3, 0.3]) r.caixa(0.04, 2.5, 0.03, x + k * w, 0.15, 0.12, P.friso, 0);
    r.prisma(10, 0.08, 0.07, x - s * (w / 2 - 0.25), 1.2, 0.14, C.dourado, 'z');
  });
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
export function desenharPecaDentro(p: PecaBaile, d: Desenho, salas?: Readonly<Record<string, SalaNoPlano>>): boolean {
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
      espelhoMagico(r(1.3));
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
      escadaCaracol(r(), (n || 100) / 10);
      return true;
  }
  return false;
}
