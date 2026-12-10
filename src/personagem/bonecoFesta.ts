/**
 * Spec 027 (T09): as peças novas das fantasias da Noite das Fantasias, só onde nenhuma das que
 * existem serve. Só dados, como o resto do plano (personagem/boneco.ts), presas às juntas do
 * boneco e marcadas com o apoio (o teste de encaixe mede o vão):
 * - o chapéu de bruxa (a aba mole, a fita e a copa em gomos que entorta até a ponta caída, com a
 *   bolinha na ponta);
 * - o lençol de capuz da fantasminha: a cúpula de pano com o furo do rosto (o rosto do boneco à
 *   mostra, sem aro em volta), a beirinha macia em ondinhas por cima da testa, a carinha de
 *   fantasma no alto do capuz, o lençol em sino até os joelhos com a
 *   barra em pontas arredondadas e as mãozinhas de pano;
 * - a gola alta do vampirinho (a variação da `capa`): o pano curvo fechado atrás da cabeça, que
 *   abre dos dois lados do rosto, com o forro laranja por dentro;
 * - as orelhinhas de bichinho da `mascara` (de gatinho e de morceguinho).
 * O macacão de tufos do Bento está em bonecoPeludo.ts. Formas do esboço aprovado (20 nov).
 */
import type { MedidasBoneco } from './bonecoFantasia';
import type { Junta, Peca } from './boneco';

type V3 = [number, number, number];
type P2 = [number, number];

function por(
  pecas: Peca[],
  nome: string,
  junta: Junta,
  apoio: Peca['apoio'],
  forma: Peca['forma'],
  tamanho: V3,
  pos: V3,
  cor: string,
  extra: Partial<Peca> = {},
): void {
  pecas.push({ nome, junta, apoio, forma, tamanho, pos, cor, ...extra });
}

// ------------------------------------------------------------------ o chapéu de bruxa

/** O chapéu de bruxa: aba mole, fita, a copa em gomos entortando e a bolinha na ponta. */
export function chapeuDeBruxa(pecas: Peca[], m: MedidasBoneco, cor: string, fita: string, ponta: string): void {
  const b = m.baseChapeu;
  por(pecas, 'bruxa-aba', 'cabeca', 'cabeca', 'cilindro', [0.05, 0.66, 0.58], [0, b + 0.075, 0], cor, {
    rot: [0.05, 0, -0.05],
  });
  por(pecas, 'bruxa-fita', 'cabeca', 'cabeca', 'cilindro', [0.075, 0.372, 0.36], [0, b + 0.14, 0], fita);
  const gomos: Array<[number, number, number, number]> = [
    // altura, raio de baixo, raio de cima, giro (z)
    [0.2, 0.36, 0.3, 0],
    [0.17, 0.3, 0.22, 0.12],
    [0.15, 0.22, 0.15, 0.42],
    [0.13, 0.15, 0.085, 0.85],
    [0.1, 0.085, 0.05, 1.35],
  ];
  let base: V3 = [0, b + 0.1, 0];
  gomos.forEach(([h, rb, rc, g], i) => {
    const d: V3 = [-Math.sin(g), Math.cos(g), 0];
    const c: V3 = [base[0] + (d[0] * h) / 2, base[1] + (d[1] * h) / 2, base[2]];
    por(pecas, `bruxa-copa${i}`, 'cabeca', 'cabeca', 'cilindro', [h, rb, rc], c, cor, { rot: [0, 0, g] });
    // a junta entre dois gomos fica redonda (a copa entorta sem quina)
    if (i > 0) {
      const r = rb * 0.98;
      por(pecas, `bruxa-dobra${i}`, 'cabeca', 'cabeca', 'esfera', [r, r, r], [c[0] - (d[0] * h) / 2, c[1] - (d[1] * h) / 2, 0], cor);
    }
    base = [base[0] + d[0] * h * 0.92, base[1] + d[1] * h * 0.92, base[2]];
  });
  por(pecas, 'bruxa-ponta', 'cabeca', 'cabeca', 'esfera', [0.065, 0.065, 0.065], base, ponta);
}

// ------------------------------------------------------------------ o lençol de capuz

/**
 * A forma da cúpula de pano (no espaço da cabeça): o meio, os raios e o furo do rosto (os raios da
 * oval e o quanto o eixo do rosto olha para baixo).
 */
// (um tico mais estreita que a de antes, 0,55: sem o aro em volta do rosto, que encostava na
// cabeça, o pano encosta nas têmporas, a 1 cm; `encaixeFantasiasFesta.test.ts` mede)
const CUPULA = { c: [0, 0.08, -0.02] as V3, R: [0.515, 0.58, 0.5] as V3, furo: { ax: 0.66, ay: 0.6, oy: 0.3 } };

/**
 * A beira do furo do rosto (o ângulo dela a partir do eixo do rosto, em volta dele), na
 * alternativa `A` que o dono escolheu em 8 dez (de frente, o aro inteiro em volta do rosto lia
 * como o capacete do astronauta): em cima, a beira desce em três ondinhas de pano sobre a testa
 * (lê como pano, e não como a viseira lisa de um capacete); embaixo, o furo abre até o pescoço, e o
 * queixo fica livre, sem a volta do aro.
 */
function beiraDoFuro(th: number): number {
  const { ax, ay } = CUPULA.furo;
  const base = 1 / Math.sqrt((Math.cos(th) / ax) ** 2 + (Math.sin(th) / ay) ** 2);
  const s = Math.sin(th);
  if (s <= 0) return base * (1 - 0.65 * s);
  const onda = 0.5 - 0.5 * Math.cos(6 * th);
  return base * (1 - 0.15 * s * s * (1 - onda));
}

/**
 * A cúpula de pano em volta da cabeça: um ovo sem o fundo (o pescoço), a frente um tico achatada
 * (a beira do furo rente ao rosto), o furo do rosto (`beiraDoFuro`) e o alto do pano puxado e caído
 * de lado. A malha é feita em anéis em volta do eixo do rosto: o primeiro anel é a beira do furo,
 * exata e lisa. Devolve a malha e a beira de cima do furo (um caminho aberto, da têmpora de um lado
 * à do outro, por cima da testa).
 */
function cupula(): { pos: number[]; ind: number[]; beira: V3[] } {
  const { c, R, furo } = CUPULA;
  const corte = 0.74;
  const ci = Math.cos(furo.oy);
  const si = Math.sin(furo.oy);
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
    // (portão da T24: o alto do pano era puxado para cima numa ponta; de lado, o capuz branco
    // pontudo com o furo do rosto lembrava o capuz de um grupo de ódio. Agora o alto é redondo,
    // a cabeça de fantasminha de desenho, com só um tico de pano caído de lado)
    if (d[1] > 0.5) {
      const s = (d[1] - 0.5) / 0.5;
      y += 0.03 * s * s;
      x -= 0.06 * s * s * s;
      z -= 0.02 * s * s;
    }
    return [x, y, z];
  };
  // (o furo do pescoço: o ponto abaixo do corte vai para a beira dele, que fica redonda e lisa, e
  // não em escadinha)
  const noCorte = (d: V3): V3 => {
    if (d[1] >= -corte) return d;
    const h = Math.hypot(d[0], d[2]) || 1;
    const r = Math.sqrt(1 - corte * corte);
    return [(d[0] / h) * r, -corte, (d[2] / h) * r];
  };
  const NA = 22;
  const NB = 56;
  const pos: number[] = [];
  const ind: number[] = [];
  const baixos: boolean[] = [];
  for (let i = 0; i <= NA; i++)
    for (let j = 0; j <= NB; j++) {
      const th = (j / NB) * Math.PI * 2;
      const r0 = beiraDoFuro(th);
      const d = dirDe(r0 + (Math.PI - r0) * (i / NA), th);
      pos.push(...sup(noCorte(d)));
      baixos.push(d[1] < -corte - 0.08);
    }
  // (portão visual da parte 3, 2ª rodada: o último gomo de cada anel e o polo de trás eram
  // vértices repetidos, cada um com a sua normal, e de costas o pano mostrava uma costura do lado
  // até o meio da nuca. Os triângulos usam o primeiro gomo no lugar do último e um vértice só no
  // polo: a normal fica lisa ali)
  const idx = (i: number, j: number) => (i === NA ? NA * (NB + 1) : i * (NB + 1) + (j % NB));
  for (let i = 0; i < NA; i++)
    for (let j = 0; j < NB; j++) {
      const q = [idx(i, j), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)];
      // (o pescoço fica aberto: a cúpula para um tico abaixo do queixo)
      if (q.every((v) => baixos[v])) continue;
      ind.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  // a beira de cima do furo, em ordem (só onde o pano é de cima: dos lados ele vira para dentro)
  const beira: V3[] = [];
  for (let j = 0; j <= NB; j++) {
    const th = (j / NB) * Math.PI * 2;
    if (Math.sin(th) <= 0) continue;
    const p = sup(dirDe(beiraDoFuro(th), th));
    if (p[1] > 0.06) beira.push(p);
  }
  return { pos, ind, beira };
}

/**
 * Um tubo fino ao longo de um caminho (a beirinha macia de cima do furo do capuz), aberto, ou
 * fechado com `fechado`.
 */
function tubo(caminho: V3[], raio: number, lados = 6, fechado = false): { pos: number[]; ind: number[] } {
  const pos: number[] = [];
  const ind: number[] = [];
  const n = caminho.length;
  for (let i = 0; i < n; i++) {
    const a = fechado ? caminho[(i - 1 + n) % n] : caminho[Math.max(0, i - 1)];
    const b = fechado ? caminho[(i + 1) % n] : caminho[Math.min(n - 1, i + 1)];
    const t: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const lt = Math.hypot(...t) || 1;
    const tt: V3 = [t[0] / lt, t[1] / lt, t[2] / lt];
    // uma normal qualquer perpendicular à tangente, e a outra pelo produto vetorial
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
  for (let i = 0; i < (fechado ? n : n - 1); i++)
    for (let k = 0; k < lados; k++) {
      const a = i * lados + k;
      const b = i * lados + ((k + 1) % lados);
      const c = ((i + 1) % n) * lados + k;
      const d = ((i + 1) % n) * lados + ((k + 1) % lados);
      ind.push(a, c, b, b, c, d);
    }
  return { pos, ind };
}

/**
 * A carinha de fantasma do capuz (os olhos ovais escuros com o brilho, as bochechas e a boquinha de
 * "oh"), na cabeça em `c`, num plano deitado para trás em `giro` (segue a curva do capuz: as peças
 * vão um tico para fora do pano, mais longe do meio, onde a curva foge).
 */
function carinhaDeFantasma(pecas: Peca[], c: V3, giro: number): void {
  // (3ª rodada do portão: de perfil, os olhos saltavam do pano como dois chifrinhos; agora ficam
  // mais rentes e mais finos)
  const ponto = (x: number, y: number, z0 = 0): V3 => {
    const z = z0 + 0.005 + 0.12 * (x * x + y * y);
    const yy = y * Math.cos(giro) + z * Math.sin(giro);
    const zz = -y * Math.sin(giro) + z * Math.cos(giro);
    return [c[0] + x, c[1] + yy, c[2] + zz - Math.abs(x) * 0.08];
  };
  // (bolinhas pequenas: poucos gomos)
  const extra = (rot: V3, brilho: number): Partial<Peca> => ({ rot, brilho, gomos: 8 });
  for (const s of [-1, 1]) {
    por(pecas, `lencol-cara-olho${s}`, 'cabeca', 'cabeca', 'esfera', [0.052, 0.078, 0.016], ponto(s * 0.1, 0.02), '#2a2240', extra([-giro, s * 0.25, 0], 0.4));
    por(pecas, `lencol-cara-brilho${s}`, 'cabeca', 'cabeca', 'esfera', [0.016, 0.016, 0.008], ponto(s * 0.1 + 0.016, 0.05, 0.012), '#ffffff', extra([-giro, s * 0.25, 0], 0.2));
    por(pecas, `lencol-cara-bochecha${s}`, 'cabeca', 'cabeca', 'esfera', [0.04, 0.022, 0.012], ponto(s * 0.17, -0.06), '#f6b3c8', extra([-giro, s * 0.35, 0], 0));
  }
  por(pecas, 'lencol-cara-boca', 'cabeca', 'cabeca', 'esfera', [0.03, 0.038, 0.016], ponto(0, -0.09), '#5a3a7a', extra([-giro, 0, 0], 0.2));
}

/**
 * Quanto o lençol pega o luar (`Peca.luar`): de noite a luz do lugar no boneco é 0,45 da do dia;
 * no lençol, 0,54 (com 0,72 ficava igual ao dia, sem a noite nele; com 0,65, na placa, o branco
 * ainda batia no teto da tela e saía com o mesmo brilho do dia, aceso: 3ª rodada do portão).
 */
export const LUAR_DO_LENCOL = 1.2;

/**
 * O lençol de fantasminha: a cúpula do capuz com o furo do rosto, a beirinha de cima e a carinha
 * de fantasma no alto (a alternativa `A` do dono, 8 dez), o sino até os
 * joelhos com a barra em pontas arredondadas e as mãozinhas de pano. O cabelo fica guardado.
 *
 * O pano pega o luar (`LUAR_DO_LENCOL`, portão visual da parte 3): de noite, branco e morno, e
 * não cinza de pedra.
 */
export function lencolDeCapuz(pecas: Peca[], m: MedidasBoneco, cor: string): void {
  for (let i = pecas.length - 1; i >= 0; i--) {
    const q = pecas[i];
    if (
      (q.junta === 'cabeca' || q.junta === 'topete') &&
      /^(cabelo|nuca|topete|franja|lado|costas|cacho|rabo|coque|tranca|chanel|mecha)/.test(q.nome)
    )
      pecas.splice(i, 1);
  }
  const cup = cupula();
  por(pecas, 'lencol-capuz', 'cabeca', 'cabeca', 'malha', [1.1, 1.3, 1], [0, 0, 0], cor, {
    malha: { pos: cup.pos, ind: cup.ind },
    brilho: 0.05,
    luar: LUAR_DO_LENCOL,
  });
  // a barra macia só em cima do furo, onde o pano é de cima (dos lados ele vira para dentro, sem
  // aro, e embaixo o queixo fica livre)
  const beira = tubo(cup.beira, 0.016, 5);
  por(pecas, 'lencol-beira', 'cabeca', 'cabeca', 'malha', [1, 1, 0.1], [0, 0, 0], cor, {
    malha: beira,
    brilho: 0.05,
    luar: LUAR_DO_LENCOL,
  });
  // a carinha de fantasma no alto do capuz, de frente: de frente, diz "fantasminha" antes do rosto
  carinhaDeFantasma(pecas, [0, 0.43, 0.345], 0.62);
  // o sino: dos ombros (debaixo da beira da cúpula) até os joelhos
  // (a tampinha encosta nos ombros: mais alta, o sino ficava solto do corpo)
  const yTopo = m.troncoH - 0.005;
  const yBaixo = -m.quadril + 0.17;
  const NV = 14;
  const NU = 56;
  const pos: number[] = [];
  const ind: number[] = [];
  for (let i = 0; i <= NV; i++) {
    const t = i / NV;
    for (let j = 0; j <= NU; j++) {
      const u = (j / NU) * Math.PI * 2;
      // as pontas da barra: arredondadas, descendo (7 pontas em volta)
      const onda = (0.5 + 0.5 * Math.cos(7 * u)) ** 0.55;
      const k = t ** 0.75;
      const rx = 0.31 + 0.27 * k;
      const rz = 0.27 + 0.21 * k;
      const dobra = 1 + 0.035 * t * Math.cos(7 * u);
      const y = yTopo + (yBaixo - yTopo) * t - 0.11 * onda * t ** 5;
      pos.push(Math.sin(u) * rx * dobra, y, Math.cos(u) * rz * dobra);
    }
  }
  for (let i = 0; i < NV; i++)
    for (let j = 0; j < NU; j++) {
      const a0 = i * (NU + 1) + j;
      const b0 = (i + 1) * (NU + 1) + j;
      ind.push(a0, b0, b0 + 1, a0, b0 + 1, a0 + 1);
    }
  // a tampinha de cima (os ombros), fechando o sino debaixo da cúpula
  const meio = pos.length / 3;
  pos.push(0, yTopo + 0.01, 0);
  for (let j = 0; j < NU; j++) ind.push(meio, j + 1, j);
  por(pecas, 'lencol-sino', 'tronco', 'tronco', 'malha', [1.2, 1.2, 1], [0, 0, 0], cor, {
    malha: { pos, ind },
    brilho: 0.05,
    luar: LUAR_DO_LENCOL,
  });
  // as mãozinhas cobertas pelo lençol: tocos redondos de pano no fim das mangas de fantasma
  // (do mesmo pano: pegam o luar junto)
  for (const q of pecas) {
    if (/^braco[ED]-(punho|manga)$/.test(q.nome)) {
      q.cor = cor;
      q.luar = LUAR_DO_LENCOL;
    }
    if (/^braco[ED]-mao$/.test(q.nome)) {
      q.cor = cor;
      q.tamanho = [0.1, 0.105, 0.1];
      q.luar = LUAR_DO_LENCOL;
    }
  }
}

// ------------------------------------------------------------------ a gola alta

/**
 * A gola alta de vampirinho (a variação da `capa`): fechada atrás da cabeça, abrindo dos dois
 * lados do rosto (bem por fora do cabelo), do alto dos ombros até a altura dos olhos, as pontas
 * de cima redondas; o forro por dentro, um tico menor.
 */
export function golaAlta(pecas: Peca[], m: MedidasBoneco, cor: string, forro: string): void {
  const { troncoH } = m;
  const fazer = (dr: number, baixa: number) => {
    const NV = 12;
    const NU = 28;
    const pos: number[] = [];
    const ind: number[] = [];
    for (let i = 0; i <= NV; i++)
      for (let j = 0; j <= NU; j++) pos.push(...pontoDaGola(troncoH, i / NV, -1 + (2 * j) / NU, dr, baixa));
    for (let i = 0; i < NV; i++)
      for (let j = 0; j < NU; j++) {
        const a0 = i * (NU + 1) + j;
        const b0 = (i + 1) * (NU + 1) + j;
        ind.push(a0, b0 + 1, b0, a0, a0 + 1, b0 + 1);
      }
    return { pos, ind };
  };
  // a gola e a pala vão presas no tronco (acerto do dono, 9 dez: na junta da capa, que levanta
  // para trás andando, o alto da gola, acima do ombro de trás, girava para a frente, e a cabeça
  // atravessava a gola. Presas na cabeça, a pala e a beira de baixo, abaixo do meio dela, iam para
  // a frente, no alto dos braços, quando a cabeça deita para trás). O pano da capa sai do ombro de
  // trás, logo abaixo da gola
  por(pecas, 'gola-alta', 'tronco', 'tronco', 'malha', [1, 0.5, 1], [0, 0, 0], cor, { malha: fazer(0, 0) });
  por(pecas, 'gola-alta-forro', 'tronco', 'tronco', 'malha', [1, 0.5, 1], [0, 0, 0], forro, {
    malha: fazer(GOLA_FORRO.dr, GOLA_FORRO.baixa),
  });
  por(pecas, 'gola-beira', 'tronco', 'tronco', 'malha', [1, 0.5, 1], [0, 0, 0], cor, { malha: beiraDaGola(troncoH, 0.022) });
  // a pala que liga a gola aos ombros (debaixo da nuca, sem entrar na cabeça), funda o bastante
  // para chegar no pano da gola atrás (nos modelos de tronco mais fino, a gola ficava solta). Rente
  // à beira de baixo da gola, uns 5 cm abaixo do alto do tronco, e só atrás da nuca, mais estreita que
  // o tronco: mais alta, a nuca entrava nela quando a cabeça deita para trás; mais larga, o cabelo
  // comprido dos lados e a trança, dançando, e a mão que vai para trás correndo.
  // Lista de depois da 027 (10 dez): reta, de lado ela saía do ombro como uma prateleira, com o pano
  // da capa pendurado embaixo dela, em L. Agora ela desce dos ombros para trás até a beira de baixo
  // da gola na nuca (`DESCE_GOLA`), e o pano da capa cai de lá (`pivoDaCapaNaGola`)
  const { frente, tras } = palaDaGola(m);
  const comp = Math.hypot(tras[1] - frente[1], tras[2] - frente[2]);
  por(
    pecas,
    'gola-pala',
    'tronco',
    'tronco',
    'caixa',
    [m.larg - 0.1, 0.06, comp],
    [0, (frente[1] + tras[1]) / 2, (frente[2] + tras[2]) / 2],
    cor,
    { raio: 0.03, rot: [-Math.atan2(frente[1] - tras[1], frente[2] - tras[2]), 0, 0] },
  );
}
/**
 * O quanto a beira de baixo da gola desce na nuca (blocos; dos lados do rosto, nada). Com ela, a
 * pala desce dos ombros para trás, e o pano da capa cai da beira de baixo da gola.
 */
export const DESCE_GOLA = 0.08;
/** E o quanto ela abre a mais lá (blocos): o cabelo comprido dos lados, no roqueiro, chegava lá. */
const ABRE_GOLA = 0.09;
/** O meio da ponta da frente (rente aos ombros) e da de trás (na gola) da pala, no tronco. */
function palaDaGola(m: { troncoH: number; prof: number }): { frente: V3; tras: V3 } {
  const y = m.troncoH - BASE_DA_GOLA - 0.036;
  return { frente: [0, y, -m.prof / 2 + 0.04], tras: [0, y - DESCE_GOLA, -m.prof / 2 - 0.44 - ABRE_GOLA] };
}
/**
 * Onde o pano da capa fica preso com a gola alta (a junta `capa`, no tronco): debaixo da ponta de
 * trás da pala, na beira de baixo da gola, e não atrás dos ombros. O pano cai de lá, e a pala e a
 * capa fazem, de lado, uma linha só descendo dos ombros.
 */
export function pivoDaCapaNaGola(m: { troncoH: number; prof: number }): V3 {
  const { tras } = palaDaGola(m);
  return [0, tras[1] - 0.03, tras[2] + 0.05];
}
/**
 * Até onde a gola dá a volta, de cada lado (rad, a partir da nuca), na altura `t`. Embaixo, ela
 * começa mais atrás dos ombros (0,7, e não 1,22): a ponta de baixo, em cima do ombro, entrava no
 * braço na passada larga e na mão levantada dançando.
 *
 * Lista de depois da 027 (10 dez): em cima, ela ia até 1,52 (quase o lado da cabeça), e a frente
 * de cada lado ficava do lado da orelha. De perfil parecia um tapa-orelha, e montada, vista de três
 * quartos por trás, a aba de perto cruzava a bochecha. Agora o leque abre só até 1,15: a frente de
 * cada lado fica na linha da nuca, atrás da orelha, e de frente a gola ainda sai dos dois lados da
 * cabeça. (Mais para trás, ou deitando o alto para trás, ela subia acima da cabeça quando o corpo
 * deita para a frente, na reverência e na vassoura.)
 */
export function aberturaDaGola(t: number): number {
  return 0.7 + 0.45 * t;
}
/**
 * O quanto as pontas de baixo da gola sobem dos ombros (blocos): na passada larga correndo, o
 * braço que vai para trás passava na ponta de baixo.
 */
const ERGUE_GOLA = 0.14;
/** O quanto a beira de baixo da gola fica abaixo do alto do tronco, nas costas (blocos). */
export const BASE_DA_GOLA = 0.05;
/**
 * O quanto o pano da capa fica mais abaixo com a gola alta (`pivoDaCapaNaGola`) que atrás dos
 * ombros (blocos): o pano é mais curto este tanto, e a barra fica onde ficava.
 */
export const QUEDA_DA_CAPA_NA_GOLA = BASE_DA_GOLA + 0.036 + DESCE_GOLA;
/** O forro da gola: um tico para dentro (`dr`) e mais baixo (`baixa`) que o pano. */
export const GOLA_FORRO = { dr: 0.016, baixa: 0.02 } as const;
/**
 * Um ponto da gola alta, no espaço do tronco: `t` de baixo (0) para cima (1), `u` de um lado do
 * rosto (-1) ao outro (1), passando por trás da cabeça.
 *
 * T10 (decisão do orquestrador): bem mais alta e mais aberta que a do esboço. Na cabeça grande do
 * boneco, a gola do esboço sumia atrás dela vista de frente; agora o pano sobe até a altura do alto
 * da cabeça e abre em leque dos dois lados, com as duas pontas de cima levantadas: de frente, o
 * vampirinho se reconhece pela gola atrás da cabeça.
 */
export function pontoDaGola(troncoH: number, t: number, u: number, dr = 0, baixa = 0): V3 {
  // (acerto do dono, 9 dez: mais larga embaixo, 0,59 e não 0,46, para o cabelo comprido, o chanel
  // e os cachos caberem dentro do forro, também com a cabeça batendo no gesto do roqueiro; em cima,
  // como antes)
  // (lista de depois da 027, 10 dez: embaixo, na nuca, ela desce até a pala, `DESCE_GOLA`, e abre
  // um tico mais, `ABRE_GOLA`; dos lados do rosto, como antes)
  const nuca = (1 - t) ** 2 * (1 - u * u) ** 2;
  const r = 0.59 + 0.09 * t ** 1.4 + ABRE_GOLA * nuca - dr;
  const th = u * aberturaDaGola(t);
  const h = alturaDaGola(u);
  const y =
    troncoH -
    BASE_DA_GOLA +
    (ALTO_DA_GOLA - baixa) * t * h +
    PONTA_DA_GOLA * t ** 2 * Math.abs(u) ** 2.2 * h +
    ERGUE_GOLA * (1 - t) ** 2 * u * u -
    DESCE_GOLA * nuca;
  return [r * Math.sin(th), y, -r * Math.cos(th)];
}
/**
 * A altura da gola dos lados do rosto, acima da beira de baixo (blocos), e o quanto as pontas
 * sobem a mais. Acabamento de 9 dez (2ª revisão): até o alto da cabeça, com as pontas levantadas,
 * a gola passava 12 cm acima dela, e montada no carrossel, com a câmera do jogo na altura dela, as
 * duas pontas saíam por cima do cabelo como chifres. Agora ela vai até a altura dos olhos: a
 * cabeça fica sempre acima dela (`golaAcompanhaCorpo.test.ts`). Lista de depois da 027 (10 dez):
 * com a frente de cada lado mais para trás (`aberturaDaGola`), o alto dela sobe mais quando o corpo
 * deita para a frente (na vassoura); 2,5 cm mais baixa, a cabeça segue acima dela.
 */
const ALTO_DA_GOLA = 0.555;
const PONTA_DA_GOLA = 0.04;
/**
 * O quanto a gola sobe em cada ponto da volta (1 dos lados do rosto, `NUCA_DA_GOLA` atrás da nuca).
 * Acabamento de 9 dez: presa no tronco, a gola alta inteira atrás da cabeça, vista de costas (como
 * a criança vê o próprio boneco), era um balde roxo tapando a cabeça; ela desce atrás e fica alta
 * só dos lados, emoldurando o rosto. Na 2ª revisão: baixa em toda a volta de trás (em V, a beira
 * subindo atrás da cabeça cruzava o cabelo como uma faixa escura) e subindo só dos lados; e a
 * frente de cada lado redonda (`ARREDONDA`), sem a ponta afiada em cima.
 */
export const NUCA_DA_GOLA = 0.3;
/** De onde (|u|) a frente de cada lado começa a descer, redonda, e o quanto ela desce na beira. */
const ARREDONDA = { de: 0.78, desce: 0.6 } as const;
export function alturaDaGola(u: number): number {
  const w = Math.abs(u);
  const s = Math.max(0, Math.min(1, (w - 0.4) / 0.42));
  const sobe = NUCA_DA_GOLA + (1 - NUCA_DA_GOLA) * s * s * (3 - 2 * s);
  const q = Math.max(0, (w - ARREDONDA.de) / (1 - ARREDONDA.de));
  return sobe * Math.sqrt(1 - ARREDONDA.desce * q * q);
}
/**
 * A beira da gola, um rolinho do pano (`raio`) pela volta toda, de baixo de um lado, por cima e de
 * baixo do outro: de lado, a gola era uma folha fina; com o rolinho ela tem grossura de pano.
 */
export function beiraDaGola(troncoH: number, raio: number): { pos: number[]; ind: number[] } {
  const linha: V3[] = [];
  const NL = 8;
  const NC = 24;
  // (um tico para dentro, entre o pano e o forro)
  const dr = GOLA_FORRO.dr / 2;
  for (let i = 0; i <= NL; i++) linha.push(pontoDaGola(troncoH, i / NL, -1, dr));
  for (let j = 1; j <= NC; j++) linha.push(pontoDaGola(troncoH, 1, -1 + (2 * j) / NC, dr));
  for (let i = NL - 1; i >= 0; i--) linha.push(pontoDaGola(troncoH, i / NL, 1, dr));
  // (o rumo para fora, no chão)
  return tuboPelaLinha(linha, raio, 6, (p) => {
    const lr = Math.hypot(p[0], p[2]) || 1;
    return [p[0] / lr, 0, p[2] / lr];
  });
}

/**
 * Um rolinho de pano (`raio`, com `lados` gomos na volta) pela `linha`: a beira da gola e a bainha
 * da capa. `fora` dá, em cada ponto, um rumo que não vai pela linha (o anel fica perpendicular a
 * ela, com um eixo nesse rumo).
 */
export function tuboPelaLinha(
  linha: V3[],
  raio: number,
  lados: number,
  fora: (p: V3) => V3,
): { pos: number[]; ind: number[] } {
  const pos: number[] = [];
  const ind: number[] = [];
  linha.forEach((p, i) => {
    const a = linha[Math.max(0, i - 1)];
    const b = linha[Math.min(linha.length - 1, i + 1)];
    const tg = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const lt = Math.hypot(tg[0], tg[1], tg[2]) || 1;
    const T = tg.map((v) => v / lt);
    // (o outro eixo do anel, perpendicular aos dois)
    const f = fora(p);
    const d = f[0] * T[0] + f[1] * T[1] + f[2] * T[2];
    const R = [f[0] - d * T[0], f[1] - d * T[1], f[2] - d * T[2]];
    const lR = Math.hypot(R[0], R[1], R[2]) || 1;
    const N = R.map((v) => v / lR);
    const B = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]];
    for (let k = 0; k < lados; k++) {
      const g = (k / lados) * Math.PI * 2;
      const [c, s] = [Math.cos(g) * raio, Math.sin(g) * raio];
      pos.push(p[0] + N[0] * c + B[0] * s, p[1] + N[1] * c + B[1] * s, p[2] + N[2] * c + B[2] * s);
    }
  });
  for (let i = 0; i < linha.length - 1; i++)
    for (let k = 0; k < lados; k++) {
      const a = i * lados + k;
      const b = i * lados + ((k + 1) % lados);
      ind.push(a, b, a + lados, b, b + lados, a + lados);
    }
  return { pos, ind };
}

// ------------------------------------------------------------------ o pano da capa

/**
 * A forma do pano de uma capa (lista de depois da 027, 10 dez). A placa reta de antes, vista de
 * lado, virava uma vara ou uma tábua nas costas, como uma espada. Agora o pano é uma malha curva:
 * - `cima`, `baixo` e `comp`: a largura nos ombros, a largura na barra e o comprimento no meio;
 * - `sobe(u)`: o quanto a barra sobe em cada ponto da largura (`u` de −1 a 1): as pontas redondas,
 *   os gomos da capa curta, as ondinhas do veludo;
 * - `volta`: o quanto as beiras dos lados vêm para a frente na barra (o pano abraça o corpo: de
 *   lado, aparece a beira do pano, e não o fio dele);
 * - `barriga`: o quanto a barra se afasta das costas (o pano cai em curva, e não reto);
 * - `dobras` e `fundo`: as dobras que abrem em leque do ombro até a barra (para trás, longe do
 *   corpo), e a fundura delas na barra.
 * No espaço do pano: y = 0 no ombro, descendo; o corpo fica para +z.
 */
export interface FormaDaCapa {
  cima: number;
  baixo: number;
  comp: number;
  sobe: (u: number) => number;
  volta: number;
  /** De que fração do comprimento a volta começa (sem nada, do ombro). */
  abraca?: number;
  /** O quanto o pano fica mais longe das costas que o de sempre (sem nada, encostado). */
  recuo?: number;
  barriga: number;
  dobras: number;
  fundo: number;
}

/** Um ponto do pano da capa: `u` de um lado (−1) ao outro (1), `v` do ombro (0) à barra (1). */
export function pontoDaCapa(f: FormaDaCapa, u: number, v: number): V3 {
  const d = v * (f.comp - f.sobe(u));
  const k = d / f.comp;
  const x = u * (f.cima / 2 + ((f.baixo - f.cima) / 2) * k);
  const dobra = 0.5 - 0.5 * Math.cos(Math.PI * f.dobras * (u + 1));
  // (a volta só começa abaixo de `f.abraca`, da fração do comprimento: lá em cima, as beiras ficam
  // atrás das costas, do colete e das mãos, que vão para trás andando)
  const a = f.abraca ?? 0;
  const s = Math.max(0, Math.min(1, (k - a) / (1 - a)));
  const z = f.volta * u * u * s * s * (3 - 2 * s) - f.barriga * k * k - f.fundo * k * dobra;
  return [x, -d, z];
}

/**
 * A normal do pano (para fora, nas costas: −z) num ponto, e o giro (x, y) que leva o +z de uma
 * placa para ela (as estrelas da capa de estrelas assentam no pano, rentes às dobras).
 */
export function giroNoPano(f: FormaDaCapa, u: number, v: number): [number, number] {
  const e = 0.01;
  const a = pontoDaCapa(f, u - e, v);
  const b = pontoDaCapa(f, u + e, v);
  const c = pontoDaCapa(f, u, Math.max(0, v - e));
  const d = pontoDaCapa(f, u, Math.min(1, v + e));
  const du = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const dv = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
  // (du × dv aponta para +z ou −z conforme o sentido; a de fora é a de z negativo)
  let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
  if (n[2] > 0) n = n.map((q) => -q);
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  n = n.map((q) => q / l);
  return [Math.asin(-n[1]), Math.atan2(n[0], n[2])];
}

const NU_CAPA = 18;
const NV_CAPA = 8;

/** A malha do pano da capa (a grade de `u` e `v`). */
export function malhaDaCapa(f: FormaDaCapa): { pos: number[]; ind: number[] } {
  const pos: number[] = [];
  const ind: number[] = [];
  for (let i = 0; i <= NV_CAPA; i++)
    for (let j = 0; j <= NU_CAPA; j++) pos.push(...pontoDaCapa(f, -1 + (2 * j) / NU_CAPA, i / NV_CAPA));
  for (let i = 0; i < NV_CAPA; i++)
    for (let j = 0; j < NU_CAPA; j++) {
      const a0 = i * (NU_CAPA + 1) + j;
      const b0 = (i + 1) * (NU_CAPA + 1) + j;
      ind.push(a0, b0, b0 + 1, a0, b0 + 1, a0 + 1);
    }
  return { pos, ind };
}

/**
 * A bainha da capa: um rolinho pelos dois lados e pela barra (em cima, a gola cobre). De lado, a
 * beira do pano tem grossura de pano, e a barra ondula com as dobras.
 */
export function bainhaDaCapa(f: FormaDaCapa, raio: number): { pos: number[]; ind: number[] } {
  const linha: V3[] = [];
  for (let i = 0; i <= NV_CAPA; i++) linha.push(pontoDaCapa(f, -1, i / NV_CAPA));
  for (let j = 1; j <= NU_CAPA; j++) linha.push(pontoDaCapa(f, -1 + (2 * j) / NU_CAPA, 1));
  for (let i = NV_CAPA - 1; i >= 0; i--) linha.push(pontoDaCapa(f, 1, i / NV_CAPA));
  // (o rolinho fica rente à frente do pano, do lado do corpo, e cresce para fora, nas costas)
  const atras = Math.max(0, raio - FOLHA_DA_CAPA);
  return tuboPelaLinha(
    linha.map(([x, y, z]) => [x, y, z - atras] as V3),
    raio,
    6,
    () => [0, 0, 1],
  );
}

/**
 * Meia grossura do pano da capa (blocos): a malha é uma folha, e a régua do encaixe conta 8 mm de
 * cada lado de toda malha de pano (`encaixe.ts`).
 */
export const FOLHA_DA_CAPA = 0.008;

/**
 * O pano da capa na junta da capa (atrás dos ombros), com a bainha: a frente do pano encosta nas
 * costas (2 cm atrás da junta), como a placa de antes. `nome` é o do pano; a bainha vai com
 * `-bainha` (na cor `corBainha`, ou na do pano), rente à frente dele e grossa para fora.
 * `tamanho[2]` é a grossura da folha, que a régua do balanço usa (`conferirBalanco`).
 */
export function panoDaCapa(
  pecas: Peca[],
  nome: string,
  f: FormaDaCapa,
  raio: number,
  cor: string,
  extra: Partial<Peca> = {},
  corBainha = cor,
  extraBainha: Partial<Peca> = {},
): V3 {
  const pos: V3 = [0, -0.005, -0.025 - (f.recuo ?? 0) - FOLHA_DA_CAPA];
  const t: V3 = [f.baixo, f.comp, 2 * FOLHA_DA_CAPA];
  por(pecas, nome, 'capa', 'tronco', 'malha', t, pos, cor, { malha: malhaDaCapa(f), ...extra });
  por(pecas, `${nome}-bainha`, 'capa', 'tronco', 'malha', t, pos, corBainha, {
    malha: bainhaDaCapa(f, raio),
    ...extraBainha,
  });
  return pos;
}

/** A barra com as pontas redondas (a capa comprida): sobe só nos cantos. */
export function pontasRedondas(canto = 0.2, r = 0.06): (u: number) => number {
  return (u) => {
    const q = (Math.abs(u) - (1 - canto)) / canto;
    return q <= 0 ? 0 : r * (1 - Math.sqrt(Math.max(0, 1 - q * q)));
  };
}

// ------------------------------------------------------------------ as orelhinhas

/** Orelha de gatinho: o triângulo de pontas redondas. */
function perfilOrelhaGato(): P2[] {
  const pts: P2[] = [];
  const cantos: P2[] = [
    [-0.09, -0.07],
    [0.09, -0.07],
    [0.0, 0.1],
  ];
  for (let k = 0; k < 3; k++) {
    const [ax, ay] = cantos[k];
    const [bx, by] = cantos[(k + 1) % 3];
    for (let i = 0; i < 6; i++) {
      const t = i / 6;
      pts.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
    }
  }
  return pts;
}

/**
 * Orelha de morceguinho: alta e pontuda, de lados um tico curvos para dentro (portão da T24: a
 * redonda de antes parecia de rato ou de coelho).
 */
function perfilOrelhaMorcego(): P2[] {
  // (3ª rodada do portão da parte 2: a ponta arredondada e a orelha mais larga; a ponta fina, de
  // costas, virava chifrinho)
  // (4ª rodada: mais baixa e mais redonda, quase um meio-círculo largo: de lado, a alta virava
  // crista, e de costas, de noite, com as asas, lembrava diabinho)
  return [
    [-0.092, -0.08],
    [0.092, -0.08],
    [0.096, -0.01],
    [0.086, 0.04],
    [0.066, 0.08],
    [0.036, 0.106],
    [0.0, 0.116],
    [-0.036, 0.106],
    [-0.066, 0.08],
    [-0.086, 0.04],
    [-0.096, -0.01],
  ];
}

/**
 * A capinha de asa de morcego do vizinho Nestor (portão da T24): o pano preso nos ombros que
 * abre em asa dos dois lados, com a barra em três arcos de cada lado (as pontas da asa
 * arredondadas). Contorno no plano da capa: y = 0 na junta, descendo.
 */
export function perfilAsaDeMorcego(): P2[] {
  // (larga: de frente, as pontas da asa aparecem dos dois lados, por fora dos braços)
  const pts: P2[] = [
    [0.17, 0],
    [-0.17, 0],
    [-0.36, -0.06],
  ];
  // as pontas da barra, de fora para dentro, e os arcos que sobem entre elas
  const pontas: P2[] = [
    [-0.58, -0.2],
    [-0.3, -0.38],
    [0, -0.46],
    [0.3, -0.38],
    [0.58, -0.2],
  ];
  pts.push(pontas[0]);
  for (let k = 0; k < pontas.length - 1; k++) {
    const [ax, ay] = pontas[k];
    const [bx, by] = pontas[k + 1];
    const cx = (ax + bx) / 2;
    const cy = (ay + by) / 2 + 0.09;
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const u = 1 - t;
      pts.push([u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]);
    }
    pts.push(pontas[k + 1]);
  }
  pts.push([0.36, -0.06]);
  return pts;
}

/** As orelhinhas de bichinho em cima da cabeça (vão com a `mascara` de gatinho ou de morceguinho). */
export function orelhasDeBichinho(pecas: Peca[], m: MedidasBoneco, tipo: 'gatinho' | 'morceguinho', cor: string, dentro: string): void {
  // T10 (decisão do orquestrador): as orelhinhas um tanto maiores (de longe, na cabeça grande
  // do boneco, sumiam); a base continua assentada no alto do cabelo, sem entrar nele
  const g = tipo === 'gatinho' ? 1.35 : 1.3;
  const y = m.topoTampa + (tipo === 'gatinho' ? 0.066 : 0.078) * g;
  const perfil = (tipo === 'gatinho' ? perfilOrelhaGato() : perfilOrelhaMorcego()).map(
    ([px, py]) => [px * g, py * g] as P2,
  );
  const k = tipo === 'gatinho' ? 0.6 : 0.62;
  for (const s of [-1, 1]) {
    // (bem nos cantos de cima da cabeça: o coque e o topete no meio ficam livres entre elas)
    // (maiores, ficam um tico mais para os cantos: o coque do meio continua livre entre elas)
    // (3ª rodada do portão da parte 2: a de morceguinho grossa, com o miolo dos dois lados: de
    // lado, a placa fina virava um palito, e de costas, sem o miolo, chifrinhos)
    // (4ª rodada: a de morceguinho mais para o lado e mais deitada para fora, como orelha de
    // bichinho, e um tico mais baixa)
    const morcego = tipo === 'morceguinho';
    const x = s * (m.cab.w / 2 - (morcego ? 0.03 : 0.07));
    const yy = morcego ? y - 0.03 : y;
    const giro = -s * (tipo === 'gatinho' ? 0.22 : 0.55);
    const grossa = morcego ? 0.1 : 0.05;
    // (5ª rodada: a de morceguinho também virada um tanto para fora, como concha: de costas e de
    // lado, as duas de quina, uma atrás da outra, viravam um palito roxo, como antena; viradas,
    // mostram a orelha inteira de qualquer lado)
    const vira = morcego ? s * 0.62 : 0;
    por(pecas, `orelha-${tipo}${s}`, 'cabeca', 'cabeca', 'placa', [0.2 * g, 0.3 * g, grossa], [x, yy, -0.02], cor, {
      perfil,
      rot: [0, vira, giro],
    });
    for (const lado of morcego ? [1, -1] : [1]) {
      // (o miolo encostado nas duas faces da orelha virada)
      const f = morcego ? lado * 0.058 : 0.04;
      por(pecas, `orelha-${tipo}-dentro${lado < 0 ? '-costas' : ''}${s}`, 'cabeca', 'cabeca', 'placa', [0.12 * g, 0.18 * g, 0.02], [x + f * Math.sin(vira), yy - 0.005, -0.02 + f * Math.cos(vira)], dentro, {
        perfil: perfil.map(([px, py]) => [px * k, py * k] as P2),
        rot: [0, vira, giro],
      });
    }
  }
}

/**
 * Parte 2 (portão visual): o rabinho e o bigodinho da Gatinha, para ela ser lida de longe. O rabo
 * de gomos que sai do pé das costas, vai para trás e sobe (na junta do rabo, que balança sozinha,
 * como o do dragãozinho), com a ponta clara; e dois risquinhos de cada lado do nariz, por cima
 * das bochechas, sem chegar nos olhos.
 */
export function rabinhoEBigodeDeGatinho(pecas: Peca[], m: MedidasBoneco, cor: string, ponta: string): void {
  const gomos = 6;
  for (let i = 0; i < gomos; i++) {
    const u = i / (gomos - 1);
    const r = 0.06 - u * 0.016;
    const z = -0.04 - Math.sin(u * 1.4) * 0.2;
    const y = -0.16 + u * 0.36;
    por(pecas, `gatinha-rabo${i}`, 'rabo', 'tronco', 'esfera', [r, r, r], [0, y, z], i === gomos - 1 ? ponta : cor, { brilho: 0.25 });
  }
  const escuro = '#4e3a5e';
  for (const s of [-1, 1])
    for (const [dy, inc] of [
      [-0.085, 0.14],
      [-0.115, -0.06],
    ] as const)
      por(pecas, `gatinha-bigode${s}${dy}`, 'cabeca', 'cabeca', 'caixa', [0.13, 0.014, 0.014], [s * 0.27, dy, m.zRosto + 0.008], escuro, {
        raio: 0.006,
        rot: [0, 0, s * inc],
      });
}

// ------------------------------------------------------------------ os moradores (T10)

/** O contorno de uma placa (a largura e a altura que o plano guarda só como informação). */
function placa(pecas: Peca[], nome: string, junta: Junta, apoio: Peca['apoio'], perfil: P2[], esp: number, pos: V3, cor: string, extra: Partial<Peca> = {}): void {
  let w = 0;
  let h = 0;
  for (const [x, y] of perfil) {
    w = Math.max(w, Math.abs(x) * 2);
    h = Math.max(h, Math.abs(y) * 2);
  }
  por(pecas, nome, junta, apoio, 'placa', [w, h, esp], pos, cor, { perfil, ...extra });
}

/**
 * O xale da Vovó Zuleica (do esboço aprovado): o triângulo nas costas, o pano por cima de cada
 * ombro e as duas pontas caindo na frente, dos lados do peito, com a franjinha clara na beira.
 * O pescoço fica livre (nada perto do queixo).
 */
export function xale(pecas: Peca[], m: MedidasBoneco, cor: string, franja: string): void {
  const { troncoH, prof, frente, larg } = m;
  const bT = troncoH * 0.72;
  placa(
    pecas,
    'xale-costas',
    'tronco',
    'tronco',
    [
      [-(larg / 2 + 0.02), bT / 2],
      [larg / 2 + 0.02, bT / 2],
      [0.04, -bT / 2],
      [-0.04, -bT / 2],
    ],
    0.03,
    [0, troncoH - 0.03 - bT / 2, -prof / 2 - 0.016],
    cor,
  );
  for (let k = 0; k <= 6; k++) {
    const t = k / 6;
    for (const s of [-1, 1])
      por(pecas, `xale-franja-costas${s}${k}`, 'tronco', 'tronco', 'esfera', [0.018, 0.027, 0.0144], [s * ((larg / 2 + 0.02) * (1 - t) + 0.04 * t), troncoH - 0.03 - bT * t - 0.012, -prof / 2 - 0.024], franja);
  }
  for (const s of [-1, 1]) {
    const x = s * (larg / 2 - 0.075);
    por(pecas, `xale-ombro${s}`, 'tronco', 'tronco', 'caixa', [0.12, 0.05, prof + 0.05], [x, troncoH - 0.035, 0], cor, { raio: 0.022 });
    por(pecas, `xale-ponta${s}`, 'tronco', 'tronco', 'caixa', [0.11, troncoH * 0.62, 0.035], [x, troncoH * 0.67, frente + 0.016], cor, { raio: 0.02 });
    for (const dx of [-0.035, 0, 0.035])
      por(pecas, `xale-franja${s}${dx}`, 'tronco', 'tronco', 'esfera', [0.018, 0.0288, 0.0144], [x + dx, troncoH * 0.36 - 0.012, frente + 0.016], franja);
  }
}

/** Os óculos redondos de vovó (a armação dourada, como no esboço), na frente dos olhos. */
export function oculosRedondos(pecas: Peca[], m: MedidasBoneco, cor: string): void {
  const z = m.zRosto + 0.03;
  for (const x of [-0.15, 0.15])
    por(pecas, `oculos-r${x}`, 'cabeca', 'cabeca', 'anel', [0.18, 0.022, 0], [x, -0.04, z], cor, {
      rot: [Math.PI / 2, 0, 0],
    });
  por(pecas, 'oculos-r-ponte', 'cabeca', 'cabeca', 'caixa', [0.12, 0.022, 0.022], [0, -0.03, z], cor, { raio: 0.008 });
}

/**
 * As sobrancelhas grisalhas de quem é mais velho (a Vovó, o Seu Jerônimo): dois risquinhos
 * macios acima dos olhos, um tico caídos para fora (o jeito bonzinho).
 */
export function sobrancelhas(pecas: Peca[], m: MedidasBoneco, cor: string): void {
  for (const s of [-1, 1])
    // (3ª rodada do portão da parte 2: a ponta de fora mais baixa que a de dentro, e um tico mais
    // alto na testa; o giro de antes subia a ponta de fora, e a Vovó lia como brava)
    por(pecas, `sobrancelha${s}`, 'cabeca', 'cabeca', 'caixa', [0.12, 0.034, 0.03], [s * 0.15, 0.095, m.zRosto - 0.004], cor, {
      raio: 0.014,
      rot: [0, 0, -s * 0.14],
    });
}

/**
 * A lanterninha do Conde Dudu, pendurada na mão esquerda: a alça, a tampinha de telhado, o
 * vidro aceso de luz própria (brilha sem espalhar luz na roupa: nenhuma luz da cena, e fora do
 * brilho que borra) e as quatro grades roxas.
 */
export function lanterninha(pecas: Peca[], cor: string): void {
  const z = 0.04;
  por(pecas, 'lanterninha-alca', 'maoE', 'mao', 'anel', [0.12, 0.022, 0], [0, -0.06, z], cor, { rot: [0, Math.PI / 2, 0] });
  por(pecas, 'lanterninha-telhado', 'maoE', 'mao', 'cilindro', [0.06, 0.1, 0.03], [0, -0.105, z], cor);
  por(pecas, 'lanterninha-tampa', 'maoE', 'mao', 'caixa', [0.15, 0.04, 0.15], [0, -0.15, z], cor, { raio: 0.018 });
  por(pecas, 'lanterninha-vidro', 'maoE', 'mao', 'caixa', [0.118, 0.15, 0.118], [0, -0.245, z], '#ffd27a', {
    raio: 0.02,
    luz: 'vela',
  });
  por(pecas, 'lanterninha-fundo', 'maoE', 'mao', 'caixa', [0.15, 0.04, 0.15], [0, -0.34, z], cor, { raio: 0.018 });
  for (const [gx, gz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    por(pecas, `lanterninha-grade${gx}${gz}`, 'maoE', 'mao', 'caixa', [0.022, 0.17, 0.022], [gx * 0.062, -0.245, z + gz * 0.062], cor, { raio: 0.008 });
}

/**
 * O detalhe de festa do Seu Jerônimo, que o separa do fazendeiro do Rancho: o lenço roxo de
 * festa no pescoço (por cima das alças do macacão), o broche de abóbora sorridente no peito e a
 * fita do chapéu de palha em roxo e laranja.
 */
export function lencoEBroche(pecas: Peca[], m: MedidasBoneco, roxo: string, laranja: string): void {
  const { troncoH, frente } = m;
  const z = frente + 0.03;
  placa(
    pecas,
    'lenco-festa',
    'tronco',
    'tronco',
    [
      [-0.085, 0.07],
      [0, -0.08],
      [0.085, 0.07],
    ],
    0.026,
    [0, troncoH - 0.09, z],
    roxo,
  );
  por(pecas, 'lenco-festa-no', 'tronco', 'tronco', 'esfera', [0.046, 0.04, 0.034], [0, troncoH - 0.025, z - 0.004], roxo);
  // o broche: a abóbora redondinha de gomos, o cabinho verde e os olhinhos e o sorriso
  const bx = -0.075;
  const by = 0.2;
  const bz = frente + 0.045;
  por(pecas, 'broche', 'tronco', 'tronco', 'esfera', [0.05, 0.043, 0.026], [bx, by, bz], laranja);
  por(pecas, 'broche-cabo', 'tronco', 'tronco', 'caixa', [0.014, 0.024, 0.012], [bx, by + 0.048, bz], '#5f7d34', { raio: 0.005 });
  for (const s of [-1, 1])
    por(pecas, `broche-olho${s}`, 'tronco', 'tronco', 'esfera', [0.008, 0.009, 0.004], [bx + s * 0.017, by + 0.008, bz + 0.024], '#3a2418');
  por(pecas, 'broche-boca', 'tronco', 'tronco', 'caixa', [0.026, 0.007, 0.004], [bx, by - 0.015, bz + 0.024], '#3a2418', { raio: 0.003 });
  for (const q of pecas) if (q.nome === 'palha-fita') q.cor = roxo;
  // a listrinha laranja na fita roxa (duas cores, nunca na ordem do arco-íris)
  const fita = pecas.find((q) => q.nome === 'palha-fita');
  if (fita)
    por(pecas, 'palha-fita-listra', 'cabeca', 'cabeca', 'cilindro', [0.022, fita.tamanho[1] + 0.004, fita.tamanho[2] + 0.004], fita.pos, laranja);
}

/**
 * O cabelo grisalho do Seu Jerônimo debaixo do chapéu de palha: mechas dos lados e na nuca,
 * nunca uma faixa contínua em volta da cabeça (a tampa de cabelo, que aparecia como uma faixa
 * branca debaixo da aba, sai), e o chapéu assentado um pouco mais baixo, rente à cabeça.
 */
export function mechasGrisalhas(pecas: Peca[], m: MedidasBoneco, cor: string): void {
  for (let i = pecas.length - 1; i >= 0; i--) {
    const q = pecas[i];
    if (
      (q.junta === 'cabeca' || q.junta === 'topete') &&
      !q.apoio &&
      /^(cabelo|nuca|topete|franja|lado|costas|cacho|rabo|coque|tranca|chanel|mecha)/.test(q.nome)
    )
      pecas.splice(i, 1);
  }
  // o chapéu desce o que a tampa de cabelo tinha de altura (a aba encosta no alto da cabeça)
  const desce = m.baseChapeu + 0.06 - m.topo;
  for (const q of pecas)
    if (q.junta === 'cabeca' && /^palha-/.test(q.nome)) q.pos = [q.pos[0], q.pos[1] - desce, q.pos[2]];
  const { cab, topo } = m;
  for (const s of [-1, 1]) {
    // dos lados, atrás de onde ficaria a orelha: duas mechas, a de cima maior
    por(pecas, `mecha-lado${s}`, 'cabeca', 'cabeca', 'esfera', [0.06, 0.1, 0.1], [s * (cab.w / 2 - 0.005), topo - 0.12, -0.08], cor);
    por(pecas, `mecha-lado-baixo${s}`, 'cabeca', 'cabeca', 'esfera', [0.05, 0.075, 0.08], [s * (cab.w / 2 - 0.008), topo - 0.25, -0.13], cor);
    // na nuca: dois tufinhos de cada lado, com o vão no meio (nada de faixa)
    por(pecas, `mecha-nuca${s}`, 'cabeca', 'cabeca', 'esfera', [0.1, 0.09, 0.06], [s * 0.15, topo - 0.13, -cab.d / 2 - 0.005], cor);
  }
  por(pecas, 'mecha-nuca-baixo', 'cabeca', 'cabeca', 'esfera', [0.1, 0.07, 0.05], [0, topo - 0.26, -cab.d / 2 - 0.004], cor);
}
